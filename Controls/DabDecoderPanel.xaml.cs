using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Controls;

public partial class DabDecoderPanel : UserControl
{
    private DabDecoder? _decoder;
    private string _renderedEnsembleId = string.Empty;
    private int _renderedServiceIndex = -1;
    private bool _isCompact;
    private bool _isExternalDabRunning;

    public event Action<long>? TuneEnsembleRequested;
    public event Action? LaunchAbracaRequested;
    public event Action? ReturnFromAbracaRequested;
    public event Action? BrowseAbracaRequested;
    public event Action? CloseRequested;

    public DabDecoderPanel()
    {
        InitializeComponent();
    }

    public void Attach(DabDecoder decoder)
    {
        _decoder = decoder;
        RefreshAll();
    }

    public void SetExternalDabState(bool isRunning, string? exePath = null)
    {
        _isExternalDabRunning = isRunning;

        if (isRunning)
        {
            BtnOpenAbraca.Content = "Return & Resume";
            BtnOpenAbraca.Background = new SolidColorBrush(Color.FromRgb(159, 18, 57));
            BtnOpenAbraca.BorderBrush = new SolidColorBrush(Color.FromRgb(244, 63, 94));
            BtnLocateAbraca.IsEnabled = false;
            TxtRfModeStatus.Text = "DONGLE IN ABRACADABRA";
            TxtRfModeStatus.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
            TxtRfModeDetail.Text = "Close AbracaDABra to auto-return";
        }
        else
        {
            BtnOpenAbraca.Content = "Open AbracaDABra";
            BtnOpenAbraca.Background = new SolidColorBrush(Color.FromRgb(8, 145, 178));
            BtnOpenAbraca.BorderBrush = new SolidColorBrush(Color.FromRgb(34, 211, 238));
            BtnLocateAbraca.IsEnabled = true;
            if (!string.IsNullOrWhiteSpace(exePath))
                BtnOpenAbraca.ToolTip = "Launches " + exePath + " (releases dongle and auto-returns on close)";
        }

        RefreshAll();
    }

    public void RefreshAll()
    {
        if (_decoder == null) return;

        var snap = _decoder.GetSnapshot();
        var ensemble = _decoder.ActiveEnsemble;
        var activeSvc = _decoder.ActiveService;

        // Lock status & header info
        TxtLockStatus.Text = snap.LockState switch
        {
            DabLockState.Locked => "SYNC LOCKED · 1,536 CARRIERS",
            DabLockState.Syncing => "ACQUIRING SYNC...",
            DabLockState.Scanning => "SCANNING BAND III",
            _ => "STANDBY"
        };
        TxtLockStatus.Foreground = snap.LockState == DabLockState.Locked
            ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
            : new SolidColorBrush(Color.FromRgb(251, 191, 36));

        TxtEnsembleInfo.Text = string.Format("{0} · {1} ({2:F3} MHz)", ensemble.Label, ensemble.ChannelBlock, ensemble.FreqHz / 1_000_000.0);
        TxtFicStatus.Text = snap.IsSyncLocked ? string.Format("FIC: {0:F0}% OK", snap.FicQualityPercent) : "FIC: --";
        TxtOfdmStats.Text = string.Format("SNR: {0:F1} dB  ·  Flatness: {1:F0}%", snap.SnrDb, snap.BandFlatness * 100.0);

        HighlightBlockButton(Btn9A, ensemble.ChannelBlock == "9A");
        HighlightBlockButton(Btn9B, ensemble.ChannelBlock == "9B");
        HighlightBlockButton(Btn9C, ensemble.ChannelBlock == "9C");

        // Active service banner
        TxtServiceName.Text = activeSvc.Name;
        TxtServiceMeta.Text = string.Format("  ·  {0}  ·  {1} kbps  ·  {2}", activeSvc.Codec, activeSvc.BitrateKbps, activeSvc.ProtectionLevel);
        TxtServiceExclusive.Visibility = activeSvc.IsExclusive ? Visibility.Visible : Visibility.Collapsed;
        TxtDlsText.Text = "DLS: " + activeSvc.DlsText;

        if (_isExternalDabRunning)
        {
            TxtRfModeStatus.Text = "DONGLE IN ABRACADABRA";
            TxtRfModeStatus.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
            TxtRfModeDetail.Text = "Close AbracaDABra to auto-return";
        }
        else
        {
            TxtRfModeStatus.Text = snap.IsSyncLocked ? "CARRIER LOCKED" : "CARRIER SCAN";
            TxtRfModeStatus.Foreground = snap.IsSyncLocked
                ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
                : new SolidColorBrush(Color.FromRgb(251, 191, 36));
            TxtRfModeDetail.Text = "Open AbracaDABra for live DAB+ audio";
        }

        // Update DQPSK Constellation & metrics when Signal Tools drawer is open
        if (SignalToolsDrawer.Visibility == Visibility.Visible)
        {
            TxtNullRatio.Text = string.Format(
                "Peak-to-Null Dip: {0:F1} dB  ·  Carrier SNR: {1:F1} dB  ·  Band Flatness: {2:F0}%  ·  FIC Quality: {3:F0}%",
                snap.PeakToNullRatioDb, snap.SnrDb, snap.BandFlatness * 100.0, snap.FicQualityPercent);
            DrawConstellation(snap.Constellation, snap.IsSyncLocked);
        }

        // Rebuild stations grid only when ensemble or selection changes
        if (_renderedEnsembleId != ensemble.Id || _renderedServiceIndex != _decoder.ActiveServiceIndex)
        {
            BuildStationsGrid(ensemble, _decoder.ActiveServiceIndex);
        }
    }

    private void BuildStationsGrid(DabEnsemble ensemble, int selectedIdx)
    {
        _renderedEnsembleId = ensemble.Id;
        _renderedServiceIndex = selectedIdx;
        StationsGrid.Children.Clear();

        for (int i = 0; i < ensemble.Services.Count; i++)
        {
            int idx = i;
            var svc = ensemble.Services[i];
            bool selected = (i == selectedIdx);

            var row = new Grid();
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            var left = new StackPanel();
            left.Children.Add(new TextBlock
            {
                Text = svc.Name,
                Foreground = selected ? Brushes.White : new SolidColorBrush(Color.FromRgb(226, 232, 240)),
                FontWeight = FontWeights.SemiBold,
                FontSize = 11.5,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            string subMeta = svc.IsExclusive ? string.Format("{0} · DAB+ Exclusive", svc.Genre) : svc.Genre;
            left.Children.Add(new TextBlock
            {
                Text = subMeta,
                Foreground = svc.IsExclusive
                    ? new SolidColorBrush(Color.FromRgb(251, 191, 36))
                    : new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontSize = 10,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            row.Children.Add(left);

            var right = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(6, 0, 0, 0) };
            right.Children.Add(new TextBlock
            {
                Text = string.Format("{0}k", svc.BitrateKbps),
                Foreground = new SolidColorBrush(Color.FromRgb(56, 189, 248)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10.5,
                FontWeight = FontWeights.Bold,
                HorizontalAlignment = HorizontalAlignment.Right
            });
            right.Children.Add(new TextBlock
            {
                Text = string.Format("Sub {0}", svc.SubchannelId),
                Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 9.5,
                HorizontalAlignment = HorizontalAlignment.Right
            });
            Grid.SetColumn(right, 1);
            row.Children.Add(right);

            var btn = new Button
            {
                Style = TryFindResource("StationCardButtonStyle") as Style,
                Content = row,
                Margin = new Thickness(2.5),
                Padding = new Thickness(8, 6, 8, 6),
                HorizontalContentAlignment = HorizontalAlignment.Stretch,
                Background = selected
                    ? new SolidColorBrush(Color.FromRgb(8, 51, 68))
                    : new SolidColorBrush(Color.FromRgb(15, 23, 38)),
                BorderBrush = selected
                    ? new SolidColorBrush(Color.FromRgb(6, 182, 212))
                    : new SolidColorBrush(Color.FromRgb(30, 41, 59)),
                BorderThickness = new Thickness(1),
                Cursor = System.Windows.Input.Cursors.Hand
            };
            btn.Click += (_, _) =>
            {
                if (_decoder == null) return;
                _decoder.SelectService(idx);
                RefreshAll();
            };

            StationsGrid.Children.Add(btn);
        }
    }

    private void DrawConstellation(ComplexSample[] pts, bool locked)
    {
        ConstellationCanvas.Children.Clear();
        double w = ConstellationCanvas.Width;
        double h = ConstellationCanvas.Height;
        double cx = w * 0.5;
        double cy = h * 0.5;

        var axisBrush = new SolidColorBrush(Color.FromRgb(30, 41, 59));
        ConstellationCanvas.Children.Add(new Line { X1 = 0, Y1 = cy, X2 = w, Y2 = cy, Stroke = axisBrush });
        ConstellationCanvas.Children.Add(new Line { X1 = cx, Y1 = 0, X2 = cx, Y2 = h, Stroke = axisBrush });

        var dotBrush = locked
            ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
            : new SolidColorBrush(Color.FromRgb(251, 191, 36));
        foreach (var p in pts)
        {
            var dot = new Ellipse { Width = 2.5, Height = 2.5, Fill = dotBrush };
            Canvas.SetLeft(dot, cx + p.I * (cx - 4) - 1.25);
            Canvas.SetTop(dot, cy - p.Q * (cy - 4) - 1.25);
            ConstellationCanvas.Children.Add(dot);
        }
    }

    private static void HighlightBlockButton(Button btn, bool active)
    {
        btn.Background = active
            ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
            : new SolidColorBrush(Color.FromRgb(15, 23, 38));
        btn.BorderBrush = active
            ? new SolidColorBrush(Color.FromRgb(34, 211, 238))
            : new SolidColorBrush(Color.FromRgb(30, 41, 59));
        btn.Foreground = active
            ? Brushes.White
            : new SolidColorBrush(Color.FromRgb(203, 213, 225));
    }

    private void BtnBlock_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && long.TryParse(tag, out long freqHz))
        {
            TuneEnsembleRequested?.Invoke(freqHz);
        }
    }

    private void BtnSignalTools_Click(object sender, RoutedEventArgs e)
    {
        bool show = SignalToolsDrawer.Visibility != Visibility.Visible;
        SignalToolsDrawer.Visibility = show ? Visibility.Visible : Visibility.Collapsed;
        BtnSignalTools.Foreground = show
            ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
            : new SolidColorBrush(Color.FromRgb(241, 245, 249));
    }

    private void BtnCompactToggle_Click(object sender, RoutedEventArgs e)
    {
        _isCompact = !_isCompact;
        StationsScroller.Visibility = _isCompact ? Visibility.Collapsed : Visibility.Visible;
        BtnCompactToggle.Content = _isCompact ? "Stations" : "Compact";
    }

    private void BtnOpenAbraca_Click(object sender, RoutedEventArgs e)
    {
        if (_isExternalDabRunning)
            ReturnFromAbracaRequested?.Invoke();
        else
            LaunchAbracaRequested?.Invoke();
    }

    private void BtnLocateAbraca_Click(object sender, RoutedEventArgs e) => BrowseAbracaRequested?.Invoke();

    private void BtnCloseDab_Click(object sender, RoutedEventArgs e) => CloseRequested?.Invoke();
}
