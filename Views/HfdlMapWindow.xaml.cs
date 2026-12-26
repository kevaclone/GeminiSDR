using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using RtlSdrStudio.Controls;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Views;

public partial class HfdlMapWindow : Window
{
    private sealed class HfdlRow
    {
        public string IcaoHex { get; init; } = string.Empty;
        public string DisplayId { get; init; } = string.Empty;
        public string AltText { get; init; } = "--";
        public string GroundStation { get; init; } = string.Empty;
        public string FreqText { get; init; } = "--";
    }

    private readonly SdrEngine _engine;
    private readonly DispatcherTimer _timer;
    private readonly Action<long> _tuneFreqAction;
    private string? _selectedId;

    public HfdlMapWindow(SdrEngine engine, Action<long> tuneFreqAction)
    {
        InitializeComponent();
        _engine = engine;
        _tuneFreqAction = tuneFreqAction;

        HfdlMap.MapStyle = GeoMapStyle.HfdlGlobal;
        HfdlMap.SetHome(-27.3842, 153.1175, recenter: true);
        HfdlMap.TargetSelected += id => _selectedId = id;

        BuildChannelButtons();
        _engine.HfdlDecoder.IsEnabled = true;
        StartUdp();

        _timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(750) };
        _timer.Tick += (_, _) => Refresh();
        _timer.Start();
        Refresh();
    }

    private void BuildChannelButtons()
    {
        ChannelsPanel.Children.Clear();
        foreach (var ch in HfdlDecoder.Channels)
        {
            var captured = ch;
            var btn = new Button
            {
                Content = ch.Label,
                ToolTip = ch.Region,
                Height = 24,
                Padding = new Thickness(8, 0, 8, 0),
                Margin = new Thickness(0, 0, 5, 0),
                FontSize = 10.5,
                FontFamily = new FontFamily("Consolas"),
                Style = TryFindResource("DarkButtonStyle") as Style
            };
            btn.Click += (_, _) => _tuneFreqAction(captured.FreqHz);
            ChannelsPanel.Children.Add(btn);
        }
    }

    private void StartUdp()
    {
        int port = int.TryParse(TxtUdpPort.Text.Trim(), out int p) ? Math.Clamp(p, 1024, 65535) : 5555;
        TxtUdpPort.Text = port.ToString();
        bool ok = _engine.HfdlDecoder.StartUdpListener(port);
        BtnUdpToggle.Content = ok ? "Stop UDP" : "Start UDP";
    }

    private void Refresh()
    {
        var snap = _engine.HfdlDecoder.GetSnapshot();
        var targets = new List<MapTarget>();
        var rows = new List<HfdlRow>();
        int withPos = 0;

        foreach (var ac in snap.Aircraft)
        {
            string disp = !string.IsNullOrWhiteSpace(ac.Flight) ? ac.Flight : (!string.IsNullOrWhiteSpace(ac.Reg) ? ac.Reg : ac.IcaoHex);
            if (ac.Lat.HasValue && ac.Lon.HasValue)
            {
                withPos++;
                targets.Add(new MapTarget
                {
                    Id = ac.IcaoHex,
                    Label = disp,
                    SubLabel = ac.AltitudeFt.HasValue ? $"FL{ac.AltitudeFt.Value / 100}" : ac.GroundStation,
                    Lat = ac.Lat.Value,
                    Lon = ac.Lon.Value,
                    HeadingDeg = 0,
                    IsShip = false,
                    AccentColor = Color.FromRgb(251, 191, 36),
                    Trail = ac.Trail
                });
            }
            rows.Add(new HfdlRow
            {
                IcaoHex = ac.IcaoHex,
                DisplayId = disp,
                AltText = ac.AltitudeFt.HasValue ? ac.AltitudeFt.Value.ToString("N0") : "--",
                GroundStation = ac.GroundStation,
                FreqText = ac.FreqKhz > 0 ? $"{ac.FreqKhz:0}" : "--"
            });
        }

        HfdlMap.SetTargets(targets, _selectedId);
        HfdlGrid.ItemsSource = rows;
        LogList.ItemsSource = snap.RecentLogs;
        TxtAircraftCount.Text = $"HFDL Aircraft: {rows.Count} ({withPos} plotted)";
        TxtStats.Text = $"Carrier 1440 Hz SNR: {snap.CarrierSnrDb:F1} dB ({(snap.CarrierDetected ? "CARRIER PRESENT" : "NO CARRIER")})  ·  " +
                        $"UDP: {(snap.IsUdpListening ? $"Listening :{snap.UdpPort}" : "Stopped")}  ·  Packets: {snap.UdpPackets:N0}  ·  Decoded Frames: {snap.ParsedFrames:N0}";
    }

    private void BtnUdpToggle_Click(object sender, RoutedEventArgs e)
    {
        if (_engine.HfdlDecoder.IsUdpListening)
        {
            _engine.HfdlDecoder.StopUdpListener();
            BtnUdpToggle.Content = "Start UDP";
        }
        else
        {
            StartUdp();
        }
        Refresh();
    }

    private void BtnCenter_Click(object sender, RoutedEventArgs e) => HfdlMap.CenterOnHome();

    private void BtnClear_Click(object sender, RoutedEventArgs e)
    {
        _engine.HfdlDecoder.ClearData();
        Refresh();
    }

    private void HfdlGrid_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (HfdlGrid.SelectedItem is HfdlRow row)
        {
            _selectedId = row.IcaoHex;
            Refresh();
        }
    }

    private void CmbBasemap_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (HfdlMap == null) return;
        if (CmbBasemap.SelectedItem is ComboBoxItem item && item.Tag is string tag &&
            Enum.TryParse<MapTileLayer>(tag, out var layer))
        {
            HfdlMap.TileLayer = layer;
        }
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        _timer.Stop();
        _engine.HfdlDecoder.IsEnabled = false;
        _engine.HfdlDecoder.StopUdpListener();
    }
}
