using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using RtlSdrStudio.Controls;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Views;

public partial class AdsbMapWindow : Window
{
    private sealed class AircraftRow
    {
        public string IcaoHex { get; init; } = string.Empty;
        public string Callsign { get; init; } = string.Empty;
        public string AltitudeText { get; init; } = "--";
        public string SpeedText { get; init; } = "--";
        public string HeadingText { get; init; } = "--";
        public string DistanceText { get; init; } = "--";
        public long Messages { get; init; }
    }

    private readonly SdrEngine _engine;
    private readonly DispatcherTimer _timer;
    private double _homeLat = -27.3842;
    private double _homeLon = 153.1175;
    private string? _selectedIcao;
    private readonly Action _tune1090Action;
    private readonly Action _restorePrevAction;

    public AdsbMapWindow(SdrEngine engine, Action tune1090Action, Action restorePrevAction)
    {
        InitializeComponent();
        _engine = engine;
        _tune1090Action = tune1090Action;
        _restorePrevAction = restorePrevAction;

        RadarMap.MapStyle = GeoMapStyle.Aviation;
        RadarMap.SetHome(_homeLat, _homeLon, recenter: true);
        RadarMap.TargetSelected += id => _selectedIcao = id;

        _engine.AdsbDecoder.SetHomeLocation(_homeLat, _homeLon);
        _engine.AdsbDecoder.IsEnabled = true;

        _timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(500) };
        _timer.Tick += (_, _) => Refresh();
        _timer.Start();
        Refresh();
    }

    private void Refresh()
    {
        var snap = _engine.AdsbDecoder.GetSnapshot();
        var targets = new List<MapTarget>();
        var rows = new List<AircraftRow>();
        int withPos = 0;

        foreach (var ac in snap.Aircraft)
        {
            string distStr = "--";
            if (ac.Lat.HasValue && ac.Lon.HasValue)
            {
                withPos++;
                double dist = GeoRadarCanvas.DistanceNm(_homeLat, _homeLon, ac.Lat.Value, ac.Lon.Value);
                distStr = $"{dist:0.0}";
                string label = string.IsNullOrWhiteSpace(ac.Callsign) ? ac.IcaoHex : ac.Callsign;
                string sub = ac.AltitudeFt.HasValue ? $"{ac.AltitudeFt.Value / 100:D3} {(ac.SpeedKt.HasValue ? $"{ac.SpeedKt:0}kt" : "")}".Trim() : string.Empty;
                targets.Add(new MapTarget
                {
                    Id = ac.IcaoHex,
                    Label = label,
                    SubLabel = sub,
                    Lat = ac.Lat.Value,
                    Lon = ac.Lon.Value,
                    HeadingDeg = ac.HeadingDeg ?? 0,
                    IsShip = false,
                    AccentColor = Color.FromRgb(56, 189, 248),
                    Trail = ac.Trail
                });
            }

            rows.Add(new AircraftRow
            {
                IcaoHex = ac.IcaoHex,
                Callsign = string.IsNullOrWhiteSpace(ac.Callsign) ? "-" : ac.Callsign,
                AltitudeText = ac.AltitudeFt.HasValue ? ac.AltitudeFt.Value.ToString("N0") : "--",
                SpeedText = ac.SpeedKt.HasValue ? $"{ac.SpeedKt.Value:0}" : "--",
                HeadingText = ac.HeadingDeg.HasValue ? $"{ac.HeadingDeg.Value:0}°" : "--",
                DistanceText = distStr,
                Messages = ac.Messages
            });
        }

        RadarMap.SetTargets(targets, _selectedIcao);
        AircraftGrid.ItemsSource = rows;
        TxtAircraftCount.Text = $"Live Aircraft: {rows.Count} ({withPos} plotted)";
        TxtStats.Text = $"Preambles: {snap.PreambleHits:N0}  ·  Valid CRC-24 Frames: {snap.ValidFrames:N0}  ·  Rejected: {snap.CrcRejected:N0}  ·  SR: {_engine.Hardware.SampleRateHz / 1_000_000.0:F3} MSPS" +
                        (_engine.IsLiveHardware ? "" : "  ·  SIMULATOR (no live dongle)");
    }

    private void BtnSetHome_Click(object sender, RoutedEventArgs e)
    {
        if (double.TryParse(TxtHomeLat.Text, NumberStyles.Float, CultureInfo.InvariantCulture, out double lat) &&
            double.TryParse(TxtHomeLon.Text, NumberStyles.Float, CultureInfo.InvariantCulture, out double lon))
        {
            _homeLat = Math.Clamp(lat, -85, 85);
            _homeLon = Math.Clamp(lon, -180, 180);
            _engine.AdsbDecoder.SetHomeLocation(_homeLat, _homeLon);
            RadarMap.SetHome(_homeLat, _homeLon, recenter: true);
        }
    }

    private void BtnTune1090_Click(object sender, RoutedEventArgs e) => _tune1090Action();
    private void BtnCenter_Click(object sender, RoutedEventArgs e) => RadarMap.CenterOnHome();
    private void BtnClear_Click(object sender, RoutedEventArgs e)
    {
        _engine.AdsbDecoder.ClearTracks();
        Refresh();
    }

    private void AircraftGrid_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (AircraftGrid.SelectedItem is AircraftRow row)
        {
            _selectedIcao = row.IcaoHex;
            Refresh();
        }
    }

    private void CmbBasemap_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (RadarMap == null) return;
        if (CmbBasemap.SelectedItem is ComboBoxItem item && item.Tag is string tag &&
            Enum.TryParse<MapTileLayer>(tag, out var layer))
        {
            RadarMap.TileLayer = layer;
        }
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        _timer.Stop();
        _engine.AdsbDecoder.IsEnabled = false;
        _restorePrevAction();
    }
}
