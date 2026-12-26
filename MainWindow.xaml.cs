using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;
using RtlSdrStudio.Data;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;
using RtlSdrStudio.Views;

namespace RtlSdrStudio;

public partial class MainWindow : Window
{
    private readonly SdrEngine _engine = new();
    private readonly MemoryStore _memoryStore = new();
    private readonly AbracaDabraLauncher _abraca = new();
    private readonly DispatcherTimer _uiTimer;
    private readonly List<Border> _sMeterSegments = new();
    private readonly Stopwatch _fpsWatch = Stopwatch.StartNew();

    private long _centerFreqHz = 101_100_000L;
    private long _tunedFreqHz = 101_100_000L;
    private DemodMode _mode = DemodMode.WBFM;
    private int _bandwidthHz = 180_000;
    private bool _isMuted;
    private string _entryBuffer = string.Empty;
    private SpectrumFrame? _pendingFrame;
    private int _frameCount;
    private int _rdsUiTick;
    private double _displayFps = 60.0;

    private AdsbMapWindow? _adsbWin;
    private AisMapWindow? _aisWin;
    private HfdlMapWindow? _hfdlWin;

    private static readonly int[] SpanRates = { 250_000, 1_024_000, 1_800_000, 2_000_000, 2_048_000, 2_400_000, 2_560_000 };

    public MainWindow()
    {
        InitializeComponent();

        BuildSMeterSegments();
        BuildStandardPresetsList();

        SpectrumDisplay.FrequencyRequested += TuneTo;
        SpectrumDisplay.SpanZoomRequested += AdjustSpan;

        DabPanel.Attach(_engine.DabDecoder);
        DabPanel.SetExternalDabState(false, AbracaDabraLauncher.ResolveExecutable(_engine.Hardware.AbracaDabraPath));
        DabPanel.TuneEnsembleRequested += freq => TuneTo(freq, DemodMode.DabPlus, 1_536_000);
        DabPanel.LaunchAbracaRequested += LaunchAbracaDabra;
        DabPanel.ReturnFromAbracaRequested += ReturnFromAbracaDabra;
        DabPanel.BrowseAbracaRequested += BrowseAbracaDabra;
        DabPanel.CloseRequested += () =>
        {
            if (_abraca.IsRunning)
                ReturnFromAbracaDabra();
            TuneTo(101_100_000L, DemodMode.WBFM, 180_000);
        };
        _abraca.SessionEnded += () => Dispatcher.BeginInvoke(OnAbracaDabraExited);

        _engine.SpectrumReady += frame => _pendingFrame = frame;
        _engine.TryDetectHardware();
        _engine.Start();

        UpdateUiFromTuning();

        _uiTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(33) };
        _uiTimer.Tick += UiTimer_Tick;
        _uiTimer.Start();
    }

    private void BuildSMeterSegments()
    {
        SMeterBarPanel.Children.Clear();
        _sMeterSegments.Clear();
        for (int i = 0; i < 15; i++)
        {
            var seg = new Border
            {
                Width = 6,
                Height = 12,
                CornerRadius = new CornerRadius(1.5),
                Margin = new Thickness(1, 0, 1, 0),
                Background = new SolidColorBrush(Color.FromRgb(30, 41, 59))
            };
            _sMeterSegments.Add(seg);
            SMeterBarPanel.Children.Add(seg);
        }
    }

    private void BuildStandardPresetsList()
    {
        PresetsListPanel.Children.Clear();
        foreach (var band in BandsData.StandardBands)
        {
            var captured = band;
            var grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            var left = new StackPanel();
            left.Children.Add(new TextBlock
            {
                Text = band.Name,
                Foreground = new SolidColorBrush(Color.FromRgb(226, 232, 240)),
                FontSize = 11.5,
                FontWeight = FontWeights.SemiBold,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            left.Children.Add(new TextBlock
            {
                Text = band.Category,
                Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontSize = 10
            });
            grid.Children.Add(left);

            var badge = new TextBlock
            {
                Text = band.ModeDisplay,
                Foreground = new SolidColorBrush(Color.FromRgb(56, 189, 248)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10.5,
                FontWeight = FontWeights.Bold,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(8, 0, 0, 0)
            };
            Grid.SetColumn(badge, 1);
            grid.Children.Add(badge);

            var btn = new Button
            {
                Content = grid,
                Margin = new Thickness(0, 0, 0, 5),
                Padding = new Thickness(9, 7, 9, 7),
                HorizontalContentAlignment = HorizontalAlignment.Stretch,
                Style = (Style)FindResource("DarkButtonStyle"),
                Background = new SolidColorBrush(Color.FromRgb(12, 18, 29)),
                BorderBrush = new SolidColorBrush(Color.FromRgb(30, 41, 59))
            };
            btn.Click += (_, _) => TuneTo(captured.FreqHz, captured.Mode, captured.BandwidthHz);
            PresetsListPanel.Children.Add(btn);
        }
    }

    private void TuneTo(long freqHz) => TuneTo(freqHz, _mode, _bandwidthHz);

    private void TuneTo(long freqHz, DemodMode mode, int bandwidthHz)
    {
        if (mode != DemodMode.DabPlus && _abraca.IsRunning)
            ReturnFromAbracaDabra();

        _tunedFreqHz = Math.Clamp(freqHz, 100_000L, 1_800_000_000L);
        _mode = mode;
        _bandwidthHz = Math.Max(200, bandwidthHz);

        long halfSpan = (long)(_engine.Hardware.SampleRateHz * 0.45);
        if (Math.Abs(_tunedFreqHz - _centerFreqHz) > halfSpan)
            _centerFreqHz = _tunedFreqHz;

        // Adjust bandwidth slider range cleanly per mode
        SldBandwidth.Maximum = _mode == DemodMode.DabPlus ? 1_750_000 : _mode == DemodMode.WBFM ? 250_000 : 30_000;
        SldBandwidth.Value = Math.Clamp(_bandwidthHz, SldBandwidth.Minimum, SldBandwidth.Maximum);

        _engine.UpdateTuning(_centerFreqHz, _tunedFreqHz, _mode, _bandwidthHz);
        UpdateUiFromTuning();
    }

    private void UpdateUiFromTuning()
    {
        long mhz = _tunedFreqHz / 1_000_000L;
        long khz = (_tunedFreqHz % 1_000_000L) / 1_000L;
        long hz = _tunedFreqHz % 1_000L;
        TxtVfoFreq.Text = string.Format("{0:D3}.{1:D3}.{2:D3} MHz", mhz, khz, hz);

        TxtBandwidth.Text = _bandwidthHz >= 1_000_000
            ? string.Format("{0:F3} MHz", _bandwidthHz / 1_000_000.0)
            : string.Format("{0:F1} kHz", _bandwidthHz / 1_000.0);

        SpectrumDisplay.UpdateTuningState(_centerFreqHz, _tunedFreqHz, _engine.Hardware.SampleRateHz, _bandwidthHz);

        bool showDab = _mode == DemodMode.DabPlus || (_tunedFreqHz >= 174_000_000L && _tunedFreqHz <= 240_000_000L);
        DabPanel.Visibility = showDab ? Visibility.Visible : Visibility.Collapsed;
        RdsBar.Visibility = _mode == DemodMode.WBFM ? Visibility.Visible : Visibility.Collapsed;

        // Highlight active mode button
        foreach (UIElement el in ModesGrid.Children)
        {
            if (el is Button b && b.Tag is string tag && Enum.TryParse<DemodMode>(tag, out var m))
            {
                bool active = m == _mode;
                b.Background = active
                    ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
                    : new SolidColorBrush(Color.FromRgb(15, 23, 38));
                b.BorderBrush = active
                    ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
                    : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                b.Foreground = active
                    ? Brushes.White
                    : new SolidColorBrush(Color.FromRgb(103, 232, 249));
            }
        }

        // Header DAB+ toggle highlight
        BtnDabToggle.Background = showDab
            ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
            : new SolidColorBrush(Color.FromRgb(19, 27, 44));
        BtnDabToggle.BorderBrush = showDab
            ? new SolidColorBrush(Color.FromRgb(34, 211, 238))
            : new SolidColorBrush(Color.FromRgb(30, 58, 95));
        BtnDabToggle.Foreground = showDab
            ? Brushes.White
            : new SolidColorBrush(Color.FromRgb(103, 232, 249));

    }

    private void UiTimer_Tick(object? sender, EventArgs e)
    {
        var frame = _pendingFrame;
        if (frame != null)
        {
            _pendingFrame = null;
            SpectrumDisplay.PushFrame(frame);

            double rssi = frame.RssiDbfs;
            double snr = frame.SnrDb;
            double norm = Math.Clamp((rssi + 105.0) / 75.0, 0.0, 1.0);
            int sUnits = Math.Clamp((int)(norm * 9.0), 1, 9);
            int overNine = rssi > -73.0 ? (int)Math.Round(rssi - (-73.0)) : 0;

            TxtSMeter.Text = overNine > 0 ? string.Format("S9 +{0}dB", overNine) : string.Format("S{0}", sUnits);
            TxtRssi.Text = string.Format("{0:F1} dBFS", rssi);
            TxtSnr.Text = string.Format("{0:F1} dB", snr);

            for (int i = 0; i < 15; i++)
            {
                if (i < 9)
                {
                    _sMeterSegments[i].Background = (i + 1) <= sUnits
                        ? new SolidColorBrush(Color.FromRgb(16, 185, 129))
                        : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                }
                else
                {
                    int plusLevel = (i - 8) * 10;
                    _sMeterSegments[i].Background = overNine >= plusLevel
                        ? new SolidColorBrush(Color.FromRgb(244, 63, 94))
                        : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                }
            }

            double rateMsps = _engine.Hardware.SampleRateHz / 1_000_000.0;
            double mbps = (_engine.Hardware.SampleRateHz * 2.0) / (1024.0 * 1024.0);
            TxtSampling.Text = string.Format("SAMPLING: {0:F3} MSPS ({1:F1} MB/s)", rateMsps, mbps);
            TxtDeviceBadge.Text = !_engine.IsStreaming ? "STANDBY" : frame.IsLiveHardware ? "LIVE DONGLE" : "RF SIMULATOR";
            TxtDeviceBadge.Foreground = frame.IsLiveHardware
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : new SolidColorBrush(Color.FromRgb(56, 189, 248));
            TxtAudioStatus.Text = _engine.AudioStatusText;
            TxtAudioStatus.Foreground = _engine.AudioStatusText.StartsWith("OUT:")
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : _engine.AudioStatusText.Contains("ERR") || _engine.AudioStatusText == "MUTED"
                    ? new SolidColorBrush(Color.FromRgb(251, 113, 133))
                    : new SolidColorBrush(Color.FromRgb(251, 191, 36));

            _frameCount++;
            if (_fpsWatch.ElapsedMilliseconds >= 1000)
            {
                _displayFps = Math.Min(60.0, _frameCount * 1000.0 / _fpsWatch.ElapsedMilliseconds * 2.0);
                TxtFps.Text = string.Format("GUI: {0:F1} FPS", _displayFps);
                _frameCount = 0;
                _fpsWatch.Restart();
            }
        }

        if (DabPanel.Visibility == Visibility.Visible)
        {
            DabPanel.RefreshAll();
        }

        if (RdsBar.Visibility == Visibility.Visible && (++_rdsUiTick % 8 == 0))
        {
            var rds = _engine.RdsDecoder.GetSnapshot();
            TxtRdsState.Text = rds.IsLocked ? "RDS LOCK" : rds.PilotDetected ? "PILOT" : "NO RDS";
            TxtRdsState.Foreground = rds.IsLocked
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : rds.PilotDetected
                    ? new SolidColorBrush(Color.FromRgb(251, 191, 36))
                    : new SolidColorBrush(Color.FromRgb(148, 163, 184));
            TxtRdsPs.Text = string.IsNullOrWhiteSpace(rds.ProgramService) ? "--------" : rds.ProgramService;
            TxtRdsPi.Text = "PI: " + rds.PiCode;
            string flags = (rds.TrafficProgram ? " TP" : "") + (rds.TrafficAnnouncement ? " TA" : "");
            TxtRdsPty.Text = (string.IsNullOrEmpty(rds.ProgramType) ? "PTY: --" : rds.ProgramType) + flags;
            TxtRdsRt.Text = string.IsNullOrWhiteSpace(rds.RadioText)
                ? (rds.IsLocked ? "RT: Decoding radio text..." : "RT: Waiting for valid IEC 62106 57 kHz blocks...")
                : "RT: " + rds.RadioText;
            string ct = string.IsNullOrEmpty(rds.ClockTimeUtc) ? "" : "  ·  " + rds.ClockTimeUtc;
            TxtRdsStats.Text = $"Pilot: {(rds.PilotDetected ? "19k" : "--")}  ·  {rds.ValidBlocks:N0} blk ({rds.SignalQualityPercent:0}%){ct}";
        }
    }

    private void BtnAdsb_Click(object sender, RoutedEventArgs e)
    {
        if (_adsbWin != null)
        {
            if (_adsbWin.WindowState == WindowState.Minimized) _adsbWin.WindowState = WindowState.Normal;
            _adsbWin.Activate();
            return;
        }

        long prevFreq = _tunedFreqHz;
        DemodMode prevMode = _mode;
        int prevBw = _bandwidthHz;
        int prevSr = _engine.Hardware.SampleRateHz;

        void Tune1090()
        {
            _engine.Hardware.SampleRateHz = 2_000_000;
            _engine.ApplyHardware();
            TuneTo(1_090_000_000L, DemodMode.AM, 30_000);
        }

        _adsbWin = new AdsbMapWindow(
            _engine,
            Tune1090,
            () =>
            {
                _engine.Hardware.SampleRateHz = prevSr;
                _engine.ApplyHardware();
                TuneTo(prevFreq, prevMode, prevBw);
            })
        { Owner = this };
        _adsbWin.Closed += (_, _) => _adsbWin = null;
        Tune1090();
        _adsbWin.Show();
    }

    private void BtnAis_Click(object sender, RoutedEventArgs e)
    {
        if (_aisWin != null)
        {
            if (_aisWin.WindowState == WindowState.Minimized) _aisWin.WindowState = WindowState.Normal;
            _aisWin.Activate();
            return;
        }

        long prevFreq = _tunedFreqHz;
        DemodMode prevMode = _mode;
        int prevBw = _bandwidthHz;

        void TuneAis() => TuneTo(AisDecoder.CenterFreqHz, DemodMode.NBFM, 25_000);

        _aisWin = new AisMapWindow(
            _engine,
            TuneAis,
            () => TuneTo(prevFreq, prevMode, prevBw))
        { Owner = this };
        _aisWin.Closed += (_, _) => _aisWin = null;
        TuneAis();
        _aisWin.Show();
    }

    private void BtnHfdl_Click(object sender, RoutedEventArgs e)
    {
        if (_hfdlWin != null)
        {
            if (_hfdlWin.WindowState == WindowState.Minimized) _hfdlWin.WindowState = WindowState.Normal;
            _hfdlWin.Activate();
            return;
        }

        _hfdlWin = new HfdlMapWindow(
            _engine,
            freqHz => TuneTo(freqHz, DemodMode.USB, 3_000))
        { Owner = this };
        _hfdlWin.Closed += (_, _) => _hfdlWin = null;
        _hfdlWin.Show();
    }

    private void AdjustSpan(int direction)
    {
        int idx = Array.IndexOf(SpanRates, _engine.Hardware.SampleRateHz);
        if (idx < 0) idx = 3;
        idx = Math.Clamp(idx + direction, 0, SpanRates.Length - 1);
        _engine.Hardware.SampleRateHz = SpanRates[idx];
        _engine.ApplyHardware();
        UpdateUiFromTuning();
    }

    private void BtnKey_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button btn || btn.Tag is not string key) return;

        if (key == "CLR")
        {
            _entryBuffer = string.Empty;
        }
        else if (key == "BS")
        {
            if (_entryBuffer.Length > 0)
                _entryBuffer = _entryBuffer[..^1];
        }
        else if (key == "ENTER")
        {
            if (double.TryParse(_entryBuffer, out double val) && val > 0)
            {
                long hz = val < 2500.0 ? (long)Math.Round(val * 1_000_000.0) : (long)Math.Round(val);
                TuneTo(hz);
            }
            _entryBuffer = string.Empty;
        }
        else if (_entryBuffer.Length < 12)
        {
            _entryBuffer += key;
        }

        TxtEntryStatus.Text = string.IsNullOrEmpty(_entryBuffer) ? "Ready" : _entryBuffer + " MHz";
    }

    private void BtnStep_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && long.TryParse(tag, out long delta))
            TuneTo(_tunedFreqHz + delta);
    }

    private void BtnMode_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && Enum.TryParse<DemodMode>(tag, out var newMode))
        {
            int defaultBw = newMode switch
            {
                DemodMode.DabPlus => 1_536_000,
                DemodMode.WBFM => 180_000,
                DemodMode.NBFM => 12_500,
                DemodMode.AM => 10_000,
                DemodMode.USB or DemodMode.LSB => 2_800,
                DemodMode.CW => 500,
                _ => _bandwidthHz
            };

            long freq = _tunedFreqHz;
            if (newMode == DemodMode.DabPlus && (freq < 202_000_000L || freq > 207_500_000L))
                freq = 202_928_000L; // Brisbane 9A

            TuneTo(freq, newMode, defaultBw);
        }
    }

    private void BtnDabToggle_Click(object sender, RoutedEventArgs e)
    {
        if (_mode == DemodMode.DabPlus)
            TuneTo(101_100_000L, DemodMode.WBFM, 180_000);
        else
            TuneTo(202_928_000L, DemodMode.DabPlus, 1_536_000);
    }

    private void BtnMemoryBanks_Click(object sender, RoutedEventArgs e)
    {
        var win = new MemoryBankWindow(_memoryStore, _tunedFreqHz, _mode, _bandwidthHz) { Owner = this };
        win.TuneRequested += (f, m, bw) => TuneTo(f, m, bw);
        win.ShowDialog();
    }

    private void BtnHardware_Click(object sender, RoutedEventArgs e)
    {
        var win = new HardwareSettingsWindow(_engine) { Owner = this };
        if (win.ShowDialog() == true)
            UpdateUiFromTuning();
    }

    private void BtnStartStop_Click(object sender, RoutedEventArgs e)
    {
        if (_engine.IsStreaming)
        {
            _engine.Stop();
            BtnStartStop.Content = "Start SDR";
            BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(4, 120, 87));
            BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(16, 185, 129));
            TxtRxState.Text = "STANDBY";
            TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(251, 191, 36));
        }
        else
        {
            if (_abraca.IsRunning)
            {
                ReturnFromAbracaDabra();
                return;
            }
            _engine.Start();
            SetRunningButtonState();
        }
    }

    private void SetRunningButtonState()
    {
        BtnStartStop.Content = "Stop SDR";
        BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(159, 18, 57));
        BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(244, 63, 94));
        TxtRxState.Text = "RX READY";
        TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
    }

    private void BrowseAbracaDabra()
    {
        var dlg = new OpenFileDialog
        {
            Title = "Locate AbracaDABra.exe",
            Filter = "AbracaDABra Executable|AbracaDABra.exe|Executables|*.exe"
        };
        if (dlg.ShowDialog(this) == true)
        {
            _engine.Hardware.AbracaDabraPath = dlg.FileName;
            AbracaDabraLauncher.SavePath(dlg.FileName);
            DabPanel.SetExternalDabState(_abraca.IsRunning, dlg.FileName);
        }
    }

    private void LaunchAbracaDabra()
    {
        if (_abraca.IsRunning) return;

        if (!_abraca.Launch(_engine, _engine.Hardware.AbracaDabraPath, out var error))
        {
            var result = MessageBox.Show(
                error + "\n\nWould you like to browse for AbracaDABra.exe now?",
                "AbracaDABra DAB+ Receiver",
                MessageBoxButton.YesNo,
                MessageBoxImage.Information);
            if (result == MessageBoxResult.Yes)
                BrowseAbracaDabra();
            return;
        }

        DabPanel.SetExternalDabState(true, _abraca.ActiveExePath);
        BtnStartStop.Content = "Resume SDR";
        BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(4, 120, 87));
        BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(16, 185, 129));
        TxtRxState.Text = "DAB+ HANDOFF";
        TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
        TxtDeviceBadge.Text = "IN ABRACADABRA";
        TxtDeviceBadge.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
    }

    private void ReturnFromAbracaDabra()
    {
        _abraca.StopAndReturn(_engine);
        RestoreUiAfterAbraca();
    }

    private void OnAbracaDabraExited()
    {
        if (!_engine.IsReleasedForExternalApp && _engine.IsStreaming) return;
        _engine.ReclaimHardwareAfterExternalApp();
        RestoreUiAfterAbraca();
        if (IsVisible)
        {
            if (WindowState == WindowState.Minimized)
                WindowState = WindowState.Normal;
            Activate();
        }
    }

    private void RestoreUiAfterAbraca()
    {
        var resolved = AbracaDabraLauncher.ResolveExecutable(_engine.Hardware.AbracaDabraPath);
        DabPanel.SetExternalDabState(false, resolved);
        SetRunningButtonState();
        TxtDeviceBadge.Text = _engine.IsLiveHardware ? "LIVE DONGLE" : "RF SIMULATOR";
        TxtDeviceBadge.Foreground = _engine.IsLiveHardware
            ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
            : new SolidColorBrush(Color.FromRgb(56, 189, 248));
    }

    private void SldBandwidth_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (!_engine.IsStreaming && TxtBandwidth == null) return;
        _bandwidthHz = (int)e.NewValue;
        _engine.UpdateTuning(_centerFreqHz, _tunedFreqHz, _mode, _bandwidthHz);
        if (TxtBandwidth != null)
        {
            TxtBandwidth.Text = _bandwidthHz >= 1_000_000
                ? string.Format("{0:F3} MHz", _bandwidthHz / 1_000_000.0)
                : string.Format("{0:F1} kHz", _bandwidthHz / 1_000.0);
        }
        SpectrumDisplay?.UpdateTuningState(_centerFreqHz, _tunedFreqHz, _engine.Hardware.SampleRateHz, _bandwidthHz);
    }

    private void SldSquelch_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (TxtSquelch != null) TxtSquelch.Text = string.Format("{0:F0} dBFS", e.NewValue);
        _engine.UpdateAudio(e.NewValue, (float)(SldVolume?.Value ?? 0.7), _isMuted);
    }

    private void SldVolume_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (TxtVolume != null) TxtVolume.Text = string.Format("{0:F0}%", e.NewValue * 100.0);
        _engine.UpdateAudio(SldSquelch?.Value ?? -65.0, (float)e.NewValue, _isMuted);
    }

    private void BtnMute_Click(object sender, RoutedEventArgs e)
    {
        _isMuted = !_isMuted;
        BtnMute.Content = _isMuted ? "Muted" : "Mute";
        BtnMute.Foreground = _isMuted
            ? new SolidColorBrush(Color.FromRgb(251, 113, 133))
            : new SolidColorBrush(Color.FromRgb(241, 245, 249));
        _engine.UpdateAudio(SldSquelch.Value, (float)SldVolume.Value, _isMuted);
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        _uiTimer.Stop();
        try { _adsbWin?.Close(); } catch { }
        try { _aisWin?.Close(); } catch { }
        try { _hfdlWin?.Close(); } catch { }
        _abraca.Detach();
        _engine.Dispose();
    }
}
