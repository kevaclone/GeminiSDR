using System;
using System.Collections.Generic;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using RtlSdrStudio.Controls;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Views;

public partial class AisMapWindow : Window
{
    private sealed class VesselRow
    {
        public string Mmsi { get; init; } = string.Empty;
        public string DisplayName { get; init; } = string.Empty;
        public string ShipTypeName { get; init; } = string.Empty;
        public string SogText { get; init; } = "--";
        public string CogText { get; init; } = "--";
        public string LastChannel { get; init; } = "A";
        public long Messages { get; init; }
    }

    private readonly SdrEngine _engine;
    private readonly DispatcherTimer _timer;
    private readonly Action _tuneAisAction;
    private readonly Action _restorePrevAction;
    private double _homeLat = -27.383;
    private double _homeLon = 153.175;
    private string? _selectedMmsi;

    public AisMapWindow(SdrEngine engine, Action tuneAisAction, Action restorePrevAction)
    {
        InitializeComponent();
        _engine = engine;
        _tuneAisAction = tuneAisAction;
        _restorePrevAction = restorePrevAction;

        SeaMap.MapStyle = GeoMapStyle.Maritime;
        SeaMap.TileLayer = MapTileLayer.OpenStreetMap;
        SeaMap.ShowSeamarks = true;
        SeaMap.SetHome(_homeLat, _homeLon, recenter: true);
        SeaMap.TargetSelected += id => _selectedMmsi = id;

        _engine.AisDecoder.IsEnabled = true;

        _timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(750) };
        _timer.Tick += (_, _) => Refresh();
        _timer.Start();
        Refresh();
    }

    private static Color ColorForType(string type) => type switch
    {
        "Cargo" => Color.FromRgb(16, 185, 129),
        "Tanker" => Color.FromRgb(245, 158, 11),
        "Passenger" => Color.FromRgb(56, 189, 248),
        "Fishing" => Color.FromRgb(251, 191, 36),
        "Tug / Towing" or "Pilot Vessel" => Color.FromRgb(167, 139, 250),
        "Dredging" => Color.FromRgb(251, 146, 60),
        "AtoN / Buoy" => Color.FromRgb(34, 211, 238),
        "Base Station" => Color.FromRgb(244, 63, 94),
        _ => Color.FromRgb(148, 163, 184)
    };

    private void Refresh()
    {
        var snap = _engine.AisDecoder.GetSnapshot();
        var targets = new List<MapTarget>();
        var rows = new List<VesselRow>();
        int withPos = 0;

        foreach (var v in snap.Vessels)
        {
            string mmsiStr = v.Mmsi.ToString();
            string name = string.IsNullOrWhiteSpace(v.Name) ? mmsiStr : v.Name;
            if (v.Lat.HasValue && v.Lon.HasValue)
            {
                withPos++;
                targets.Add(new MapTarget
                {
                    Id = mmsiStr,
                    Label = name,
                    SubLabel = v.SogKt.HasValue ? $"{v.SogKt.Value:0.0} kt" : v.ShipTypeName,
                    Lat = v.Lat.Value,
                    Lon = v.Lon.Value,
                    HeadingDeg = v.HeadingDeg ?? v.CogDeg ?? 0,
                    IsShip = true,
                    AccentColor = ColorForType(v.ShipTypeName),
                    Trail = v.Trail
                });
            }

            rows.Add(new VesselRow
            {
                Mmsi = mmsiStr,
                DisplayName = name,
                ShipTypeName = v.ShipTypeName,
                SogText = v.SogKt.HasValue ? $"{v.SogKt.Value:0.0}" : "--",
                CogText = v.CogDeg.HasValue ? $"{v.CogDeg.Value:0}°" : "--",
                LastChannel = v.LastChannel,
                Messages = v.Messages
            });
        }

        SeaMap.SetTargets(targets, _selectedMmsi);
        VesselsGrid.ItemsSource = rows;
        TxtVesselCount.Text = $"Live Vessels: {rows.Count} ({withPos} plotted)";
        static string FmtCh(long valid, long bursts, double pk, double ms, double offHz)
        {
            if (bursts == 0) return $"{valid:N0} (0 burst)";
            string pkStr = pk > 0 ? $"{pk:0}dB" : "--";
            string extra = ms > 0 ? $", {ms:0}ms, {(offHz >= 0 ? "+" : "")}{offHz / 1000.0:0.0}k" : "";
            return $"{valid:N0} ({bursts:N0}b, {pkStr}{extra})";
        }
        long dropped = _engine.DroppedUsbBytes;
        string dropStr = dropped == 0 ? "Drop: 0" : $"Drop: {dropped / 1024.0:0.0}K";
        TxtStats.Text = $"Ch A: {FmtCh(snap.ValidFramesA, snap.BurstsA, snap.PeakSnrDbA, snap.LastBurstMsA, snap.LastBurstOffHzA)}  ·  " +
                        $"Ch B: {FmtCh(snap.ValidFramesB, snap.BurstsB, snap.PeakSnrDbB, snap.LastBurstMsB, snap.LastBurstOffHzB)}  ·  " +
                        $"0x7E: {snap.HdlcFlags:N0}  ·  Rej: {snap.CrcRejected:N0}  ·  {dropStr}  ·  " +
                        (snap.ChannelsInSpan ? "IN SPAN" : "Tune 162.000 MHz") +
                        (_engine.IsLiveHardware ? "" : "  ·  SIMULATOR");
    }

    private void BtnSetHome_Click(object sender, RoutedEventArgs e)
    {
        if (double.TryParse(TxtHomeLat.Text, NumberStyles.Float, CultureInfo.InvariantCulture, out double lat) &&
            double.TryParse(TxtHomeLon.Text, NumberStyles.Float, CultureInfo.InvariantCulture, out double lon))
        {
            _homeLat = Math.Clamp(lat, -85, 85);
            _homeLon = Math.Clamp(lon, -180, 180);
            SeaMap.SetHome(_homeLat, _homeLon, recenter: true);
        }
    }

    private void BtnTuneAis_Click(object sender, RoutedEventArgs e) => _tuneAisAction();
    private void BtnCenter_Click(object sender, RoutedEventArgs e) => SeaMap.CenterOnHome();
    private void BtnClear_Click(object sender, RoutedEventArgs e)
    {
        _engine.AisDecoder.ClearVessels();
        Refresh();
    }

    private void VesselsGrid_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (VesselsGrid.SelectedItem is VesselRow row)
        {
            _selectedMmsi = row.Mmsi;
            Refresh();
        }
    }

    private void CmbBasemap_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (SeaMap == null) return;
        if (CmbBasemap.SelectedItem is ComboBoxItem item && item.Tag is string tag &&
            Enum.TryParse<MapTileLayer>(tag, out var layer))
        {
            SeaMap.TileLayer = layer;
        }
    }

    private void ChkSeamarks_Changed(object sender, RoutedEventArgs e)
    {
        if (SeaMap == null) return;
        SeaMap.ShowSeamarks = ChkSeamarks.IsChecked == true;
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        _timer.Stop();
        _engine.AisDecoder.IsEnabled = false;
        _restorePrevAction();
    }
}
