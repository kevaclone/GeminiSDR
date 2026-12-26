import { CSharpProjectFile } from '../../types';

export const MAP_WINDOW_FILES: CSharpProjectFile[] = [
  {
    path: 'Controls/GeoRadarCanvas.cs',
    title: 'Controls/GeoRadarCanvas.cs (OpenStreetMap Slippy Tiles + Offline Vector Fallback)',
    category: 'source',
    description: 'Zero-NuGet interactive Web Mercator map control supporting OpenStreetMap, Carto Voyager/Dark, OpenSeaMap seamark buoys overlay, local disk tile cache, and offline vector coastline fallback.',
    content: `using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace RtlSdrStudio.Controls;

public enum GeoMapStyle
{
    Aviation,
    Maritime,
    HfdlGlobal
}

public enum MapTileLayer
{
    OpenStreetMap,
    CartoVoyager,
    CartoDark,
    OfflineVector
}

public sealed class MapTarget
{
    public string Id { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public string SubLabel { get; init; } = string.Empty;
    public double Lat { get; init; }
    public double Lon { get; init; }
    public double HeadingDeg { get; init; }
    public bool IsShip { get; init; }
    public Color AccentColor { get; init; } = Color.FromRgb(56, 189, 248);
    public IReadOnlyList<(double Lat, double Lon)> Trail { get; init; } = Array.Empty<(double, double)>();
}

internal static class MapTileStore
{
    private const int MaxMemoryTiles = 420;
    private static readonly string CacheRoot = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "RtlSdrStudio",
        "MapTiles");

    private static readonly HttpClient Http = CreateClient();
    private static readonly SemaphoreSlim DownloadGate = new(4, 4);
    private static readonly ConcurrentDictionary<string, BitmapImage> MemCache = new();
    private static readonly ConcurrentDictionary<string, DateTime> NegativeCache = new();
    private static readonly ConcurrentDictionary<string, byte> InFlight = new();

    private static HttpClient CreateClient()
    {
        var handler = new HttpClientHandler
        {
            AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate
        };
        var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(10) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("RtlSdrStudio/1.0 (Desktop SDR chart viewer)");
        client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "image/png,image/*;q=0.8,*/*;q=0.5");
        return client;
    }

    public static string LayerKey(MapTileLayer layer) => layer switch
    {
        MapTileLayer.OpenStreetMap => "osm",
        MapTileLayer.CartoVoyager => "voyager",
        MapTileLayer.CartoDark => "dark",
        _ => "offline"
    };

    private static string BuildUrl(string layerKey, int z, int x, int y) => layerKey switch
    {
        "osm" => $"https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        "voyager" => $"https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png",
        "dark" => $"https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        "seamark" => $"https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png",
        _ => string.Empty
    };

    public static BitmapImage? TryGetCached(string layerKey, int z, int x, int y)
    {
        string key = $"{layerKey}/{z}/{x}/{y}";
        return MemCache.TryGetValue(key, out var bmp) ? bmp : null;
    }

    public static void RequestTile(string layerKey, int z, int x, int y, Action onReady)
    {
        string key = $"{layerKey}/{z}/{x}/{y}";
        if (MemCache.ContainsKey(key)) return;
        if (NegativeCache.TryGetValue(key, out var retryAfter) && DateTime.UtcNow < retryAfter) return;
        if (!InFlight.TryAdd(key, 0)) return;

        Task.Run(async () =>
        {
            try
            {
                string diskPath = Path.Combine(CacheRoot, layerKey, z.ToString(CultureInfo.InvariantCulture),
                    x.ToString(CultureInfo.InvariantCulture), $"{y}.png");

                if (File.Exists(diskPath))
                {
                    var cached = DecodeFrozen(File.ReadAllBytes(diskPath));
                    if (cached != null)
                    {
                        StoreMemory(key, cached);
                        onReady();
                        return;
                    }
                    try { File.Delete(diskPath); } catch { }
                }

                string url = BuildUrl(layerKey, z, x, y);
                if (string.IsNullOrEmpty(url)) return;

                await DownloadGate.WaitAsync().ConfigureAwait(false);
                try
                {
                    using var resp = await Http.GetAsync(url).ConfigureAwait(false);
                    if (resp.StatusCode == HttpStatusCode.NotFound)
                    {
                        NegativeCache[key] = DateTime.UtcNow.AddHours(layerKey == "seamark" ? 24 : 1);
                        return;
                    }
                    if (!resp.IsSuccessStatusCode)
                    {
                        NegativeCache[key] = DateTime.UtcNow.AddMinutes(5);
                        return;
                    }

                    byte[] data = await resp.Content.ReadAsByteArrayAsync().ConfigureAwait(false);
                    if (data.Length < 67)
                    {
                        NegativeCache[key] = DateTime.UtcNow.AddMinutes(10);
                        return;
                    }

                    var bmp = DecodeFrozen(data);
                    if (bmp == null)
                    {
                        NegativeCache[key] = DateTime.UtcNow.AddMinutes(10);
                        return;
                    }

                    try
                    {
                        string? dir = Path.GetDirectoryName(diskPath);
                        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                        string tmp = diskPath + ".tmp";
                        await File.WriteAllBytesAsync(tmp, data).ConfigureAwait(false);
                        File.Move(tmp, diskPath, overwrite: true);
                    }
                    catch { }

                    StoreMemory(key, bmp);
                    onReady();
                }
                finally
                {
                    DownloadGate.Release();
                }
            }
            catch
            {
                NegativeCache[key] = DateTime.UtcNow.AddMinutes(3);
            }
            finally
            {
                InFlight.TryRemove(key, out _);
            }
        });
    }

    private static BitmapImage? DecodeFrozen(byte[] data)
    {
        if (data.Length < 67) return null;
        try
        {
            using var ms = new MemoryStream(data, writable: false);
            var bmp = new BitmapImage();
            bmp.BeginInit();
            bmp.CacheOption = BitmapCacheOption.OnLoad;
            bmp.StreamSource = ms;
            bmp.EndInit();
            bmp.Freeze();
            return bmp;
        }
        catch
        {
            return null;
        }
    }

    private static void StoreMemory(string key, BitmapImage bmp)
    {
        if (MemCache.Count >= MaxMemoryTiles)
        {
            int removed = 0;
            foreach (var k in MemCache.Keys)
            {
                if (MemCache.TryRemove(k, out _) && ++removed >= MaxMemoryTiles / 3)
                    break;
            }
        }
        MemCache[key] = bmp;
    }
}

public sealed class GeoRadarCanvas : FrameworkElement
{
    private double _centerLat = -27.3842;
    private double _centerLon = 153.1175;
    private double _homeLat = -27.3842;
    private double _homeLon = 153.1175;
    private double _zoomLevel = 8.2; // Web Mercator zoom (1.8..17.5)
    private GeoMapStyle _mapStyle = GeoMapStyle.Aviation;
    private MapTileLayer _tileLayer = MapTileLayer.CartoDark;
    private bool _showSeamarks;
    private List<MapTarget> _targets = new();
    private string? _selectedId;
    private int _repaintPending;

    private bool _isDragging;
    private Point _dragStart;
    private double _dragStartLat;
    private double _dragStartLon;

    private static readonly Typeface MonoType = new("Consolas");
    private static readonly Typeface UiType = new("Segoe UI");

    // Simplified offline coastline polygons (Lat, Lon) — used as offline fallback underneath tiles
    private static readonly (double Lat, double Lon)[][] LandPolygons =
    {
        // Australia mainland (extra detail along SE Queensland / Moreton Bay coast)
        new[]
        {
            (-10.8, 142.5), (-12.5, 143.4), (-14.8, 145.3), (-16.9, 145.8), (-19.3, 146.9),
            (-21.1, 149.2), (-23.4, 150.9), (-24.9, 152.4), (-25.5, 153.1), (-26.7, 153.13),
            (-27.08, 153.16), (-27.37, 153.17), (-27.45, 153.19), (-27.58, 153.30), (-27.80, 153.40),
            (-28.05, 153.44), (-28.65, 153.63), (-30.3, 153.15), (-32.9, 151.8), (-33.86, 151.28),
            (-35.1, 150.7), (-37.5, 149.9), (-38.2, 146.0), (-37.9, 144.9), (-38.3, 141.6),
            (-37.0, 139.7), (-35.6, 138.6), (-34.9, 138.5), (-34.9, 135.7), (-32.1, 133.6),
            (-31.5, 129.0), (-33.9, 121.9), (-35.0, 117.9), (-34.3, 115.1), (-31.9, 115.8),
            (-28.8, 114.6), (-25.9, 113.5), (-21.9, 114.1), (-20.3, 118.6), (-17.9, 122.2),
            (-14.5, 126.2), (-12.4, 130.8), (-11.3, 133.0), (-12.1, 136.9), (-15.7, 136.8),
            (-17.6, 140.8), (-13.5, 141.5), (-10.8, 142.5)
        },
        // Moreton Island & North Stradbroke Island (SE QLD detail)
        new[] { (-27.03, 153.42), (-27.18, 153.47), (-27.34, 153.44), (-27.20, 153.36), (-27.03, 153.42) },
        new[] { (-27.41, 153.50), (-27.58, 153.48), (-27.72, 153.44), (-27.62, 153.38), (-27.43, 153.42), (-27.41, 153.50) },
        // Tasmania
        new[] { (-40.7, 144.8), (-40.9, 148.2), (-42.9, 147.9), (-43.6, 146.1), (-42.1, 145.2), (-40.7, 144.8) },
        // New Zealand North Island
        new[] { (-34.5, 173.0), (-36.9, 174.8), (-37.7, 178.4), (-39.5, 177.0), (-41.3, 174.8), (-39.3, 173.8), (-34.5, 173.0) },
        // New Zealand South Island
        new[] { (-40.9, 172.7), (-41.9, 174.1), (-43.6, 172.9), (-46.5, 168.4), (-45.1, 166.9), (-42.5, 170.8), (-40.9, 172.7) },
        // Papua New Guinea
        new[] { (-1.0, 131.0), (-2.6, 141.0), (-6.3, 147.7), (-10.4, 150.7), (-9.4, 147.1), (-8.5, 143.0), (-4.0, 134.0), (-1.0, 131.0) },
        // Java / Indonesia arc
        new[] { (-6.1, 105.9), (-6.9, 110.4), (-8.3, 114.6), (-8.8, 114.5), (-7.9, 110.0), (-6.8, 105.5), (-6.1, 105.9) },
        // Sumatra
        new[] { (5.6, 95.3), (1.0, 101.8), (-5.9, 105.8), (-5.7, 104.3), (0.0, 99.1), (5.2, 95.0), (5.6, 95.3) },
        // Borneo
        new[] { (6.8, 116.8), (1.0, 118.9), (-3.5, 116.0), (-2.8, 110.2), (1.6, 109.7), (4.5, 114.0), (6.8, 116.8) },
        // Japan (Honshu rough)
        new[] { (31.5, 130.5), (34.0, 136.0), (35.7, 140.8), (41.3, 141.2), (40.0, 139.7), (35.5, 135.5), (33.5, 130.2), (31.5, 130.5) },
        // Eurasia (simplified for global HFDL view)
        new[] { (1.3, 103.8), (13.7, 100.5), (22.3, 114.2), (31.2, 121.5), (39.9, 119.5), (43.0, 132.0), (60.0, 165.0), (69.0, 175.0), (70.0, 60.0), (68.0, 30.0), (60.0, 5.0), (43.0, -9.0), (36.0, -5.0), (37.0, 15.0), (36.0, 36.0), (13.0, 44.0), (25.0, 55.0), (22.0, 70.0), (8.0, 77.5), (17.0, 82.0), (22.0, 91.0), (1.3, 103.8) },
        // Africa
        new[] { (35.8, -5.5), (32.0, 15.0), (31.2, 32.3), (11.8, 51.2), (-2.0, 41.0), (-26.0, 35.0), (-34.4, 18.5), (-15.0, 12.0), (5.0, 9.0), (5.5, -4.0), (14.7, -17.5), (35.8, -5.5) },
        // North America
        new[] { (70.0, -162.0), (60.0, -140.0), (49.0, -124.0), (32.5, -117.0), (15.0, -93.0), (9.0, -79.5), (25.0, -80.2), (40.7, -74.0), (47.0, -53.0), (63.0, -64.0), (70.0, -100.0), (70.0, -162.0) },
        // South America
        new[] { (11.0, -74.0), (5.0, -52.0), (-5.0, -35.0), (-23.0, -43.0), (-34.8, -58.0), (-54.8, -68.0), (-41.0, -74.0), (-12.0, -77.0), (0.0, -80.0), (11.0, -74.0) },
    };

    private static readonly (string Name, double Lat, double Lon, bool MaritimeOnly, bool AviationOnly)[] ReferencePoints =
    {
        ("YBBN", -27.3842, 153.1175, false, true),
        ("YBCG", -28.1644, 153.5047, false, true),
        ("YSSY", -33.9461, 151.1772, false, true),
        ("YMML", -37.6733, 144.8433, false, true),
        ("YPAD", -34.9450, 138.5306, false, true),
        ("YPPH", -31.9403, 115.9672, false, true),
        ("YBCS", -16.8858, 145.7553, false, true),
        ("YPDN", -12.4147, 130.8767, false, true),
        ("NZAA", -37.0081, 174.7917, false, true),
        ("WSSS", 1.3644, 103.9915, false, true),
        ("Port of Brisbane", -27.383, 153.175, true, false),
        ("Moreton Bay", -27.22, 153.25, true, false),
        ("Gold Coast Seaway", -27.934, 153.433, true, false),
        ("Sydney Harbour", -33.852, 151.240, true, false),
        ("Gladstone Port", -23.83, 151.26, true, false),
    };

    public event Action<string>? TargetSelected;

    public GeoRadarCanvas()
    {
        ClipToBounds = true;
        Focusable = true;
        Cursor = Cursors.Hand;
    }

    public GeoMapStyle MapStyle
    {
        get => _mapStyle;
        set
        {
            _mapStyle = value;
            if (value == GeoMapStyle.HfdlGlobal) _zoomLevel = 3.2;
            else if (value == GeoMapStyle.Maritime) _zoomLevel = 10.2;
            else _zoomLevel = 8.2;
            InvalidateVisual();
        }
    }

    public MapTileLayer TileLayer
    {
        get => _tileLayer;
        set
        {
            _tileLayer = value;
            InvalidateVisual();
        }
    }

    public bool ShowSeamarks
    {
        get => _showSeamarks;
        set
        {
            _showSeamarks = value;
            InvalidateVisual();
        }
    }

    public void SetHome(double lat, double lon, bool recenter = true)
    {
        _homeLat = Math.Clamp(lat, -85, 85);
        _homeLon = Math.Clamp(lon, -180, 180);
        if (recenter)
        {
            _centerLat = _homeLat;
            _centerLon = _homeLon;
        }
        InvalidateVisual();
    }

    public void CenterOnHome()
    {
        _centerLat = _homeLat;
        _centerLon = _homeLon;
        InvalidateVisual();
    }

    public void SetZoom(double zoom)
    {
        _zoomLevel = Math.Clamp(zoom, 1.8, 17.5);
        InvalidateVisual();
    }

    public void SetTargets(List<MapTarget> targets, string? selectedId = null)
    {
        _targets = targets;
        _selectedId = selectedId;
        InvalidateVisual();
    }

    public static double DistanceNm(double lat1, double lon1, double lat2, double lon2)
    {
        const double rNm = 3440.065;
        double dLat = (lat2 - lat1) * Math.PI / 180.0;
        double dLon = (lon2 - lon1) * Math.PI / 180.0;
        double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                   Math.Cos(lat1 * Math.PI / 180.0) * Math.Cos(lat2 * Math.PI / 180.0) *
                   Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        return 2 * rNm * Math.Asin(Math.Min(1.0, Math.Sqrt(a)));
    }

    private void ScheduleRepaint()
    {
        if (Interlocked.Exchange(ref _repaintPending, 1) != 0) return;
        if (Dispatcher.HasShutdownStarted || Dispatcher.HasShutdownFinished) return;
        Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(() =>
        {
            Interlocked.Exchange(ref _repaintPending, 0);
            InvalidateVisual();
        }));
    }

    private double WorldScale => 256.0 * Math.Pow(2.0, _zoomLevel);

    private static double LatToMercY(double lat)
    {
        lat = Math.Clamp(lat, -85.0511, 85.0511);
        double rad = lat * Math.PI / 180.0;
        return (1.0 - Math.Log(Math.Tan(rad) + 1.0 / Math.Cos(rad)) / Math.PI) * 0.5;
    }

    private static double MercYToLat(double y)
    {
        double n = Math.PI - 2.0 * Math.PI * y;
        return 180.0 / Math.PI * Math.Atan(0.5 * (Math.Exp(n) - Math.Exp(-n)));
    }

    private Point LatLonToScreen(double lat, double lon, double w, double h)
    {
        double scale = WorldScale;
        double cy = LatToMercY(_centerLat) * scale;

        double dx = lon - _centerLon;
        while (dx > 180.0) dx -= 360.0;
        while (dx < -180.0) dx += 360.0;
        double px = (w * 0.5) + (dx / 360.0) * scale;
        double py = (h * 0.5) + (LatToMercY(lat) * scale - cy);
        return new Point(px, py);
    }

    private static int FloorDiv(int a, int b)
    {
        int q = a / b;
        int r = a % b;
        if (r != 0 && ((r < 0) != (b < 0))) q--;
        return q;
    }

    protected override void OnMouseWheel(MouseWheelEventArgs e)
    {
        base.OnMouseWheel(e);
        Point mouse = e.GetPosition(this);
        double w = ActualWidth, h = ActualHeight;

        if (w > 1 && h > 1)
        {
            double oldScale = WorldScale;
            double oldCenterX = ((_centerLon + 180.0) / 360.0) * oldScale;
            double oldCenterY = LatToMercY(_centerLat) * oldScale;
            double mouseNormX = (oldCenterX + (mouse.X - w * 0.5)) / oldScale;
            double mouseNormY = (oldCenterY + (mouse.Y - h * 0.5)) / oldScale;

            _zoomLevel = Math.Clamp(_zoomLevel + (e.Delta > 0 ? 0.55 : -0.55), 1.8, 17.5);

            double newScale = WorldScale;
            double newCenterX = mouseNormX * newScale - (mouse.X - w * 0.5);
            double newCenterY = mouseNormY * newScale - (mouse.Y - h * 0.5);
            double lon = (newCenterX / newScale) * 360.0 - 180.0;
            while (lon > 180.0) lon -= 360.0;
            while (lon < -180.0) lon += 360.0;
            _centerLon = lon;
            _centerLat = Math.Clamp(MercYToLat(Math.Clamp(newCenterY / newScale, 0.01, 0.99)), -82.0, 82.0);
        }
        else
        {
            _zoomLevel = Math.Clamp(_zoomLevel + (e.Delta > 0 ? 0.55 : -0.55), 1.8, 17.5);
        }
        InvalidateVisual();
    }

    protected override void OnMouseLeftButtonDown(MouseButtonEventArgs e)
    {
        base.OnMouseLeftButtonDown(e);
        if (e.ClickCount == 2)
        {
            CenterOnHome();
            return;
        }

        Point pos = e.GetPosition(this);
        double w = ActualWidth, h = ActualHeight;

        // Check if user clicked on a target icon
        string? hitId = null;
        double bestDist = 16.0;
        foreach (var t in _targets)
        {
            Point p = LatLonToScreen(t.Lat, t.Lon, w, h);
            double d = (p - pos).Length;
            if (d < bestDist)
            {
                bestDist = d;
                hitId = t.Id;
            }
        }
        if (hitId != null)
        {
            _selectedId = hitId;
            TargetSelected?.Invoke(hitId);
            InvalidateVisual();
            return;
        }

        _isDragging = true;
        _dragStart = pos;
        _dragStartLat = _centerLat;
        _dragStartLon = _centerLon;
        CaptureMouse();
    }

    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        if (!_isDragging) return;

        Point cur = e.GetPosition(this);
        double dx = cur.X - _dragStart.X;
        double dy = cur.Y - _dragStart.Y;
        double scale = WorldScale;

        _centerLon = _dragStartLon - (dx / scale) * 360.0;
        while (_centerLon > 180.0) _centerLon -= 360.0;
        while (_centerLon < -180.0) _centerLon += 360.0;

        double newMercY = LatToMercY(_dragStartLat) - (dy / scale);
        _centerLat = Math.Clamp(MercYToLat(Math.Clamp(newMercY, 0.01, 0.99)), -82.0, 82.0);
        InvalidateVisual();
    }

    protected override void OnMouseLeftButtonUp(MouseButtonEventArgs e)
    {
        base.OnMouseLeftButtonUp(e);
        if (_isDragging)
        {
            _isDragging = false;
            ReleaseMouseCapture();
        }
    }

    private void DrawTileLayer(DrawingContext dc, string layerKey, double w, double h, int minZ, int maxZ, bool drawParentFallback, bool requestMissing)
    {
        int z = Math.Clamp((int)Math.Round(_zoomLevel), minZ, maxZ);
        int numTiles = 1 << z;
        double scale = WorldScale;
        double tileScreenSize = scale / numTiles;
        double worldOriginX = ((_centerLon + 180.0) / 360.0) * scale - w * 0.5;
        double worldOriginY = LatToMercY(_centerLat) * scale - h * 0.5;

        int minTx = (int)Math.Floor(worldOriginX / tileScreenSize);
        int maxTx = (int)Math.Floor((worldOriginX + w) / tileScreenSize);
        int minTy = Math.Max(0, (int)Math.Floor(worldOriginY / tileScreenSize));
        int maxTy = Math.Min(numTiles - 1, (int)Math.Floor((worldOriginY + h) / tileScreenSize));

        for (int ty = minTy; ty <= maxTy; ty++)
        {
            double destY = ty * tileScreenSize - worldOriginY;
            for (int tx = minTx; tx <= maxTx; tx++)
            {
                int wrappedX = ((tx % numTiles) + numTiles) % numTiles;
                double destX = tx * tileScreenSize - worldOriginX;
                var destRect = new Rect(destX, destY, tileScreenSize + 0.6, tileScreenSize + 0.6);

                var bmp = MapTileStore.TryGetCached(layerKey, z, wrappedX, ty);
                if (bmp != null)
                {
                    dc.DrawImage(bmp, destRect);
                    continue;
                }

                if (drawParentFallback)
                {
                    for (int diff = 1; diff <= 3 && z - diff >= 1; diff++)
                    {
                        int pz = z - diff;
                        int factor = 1 << diff;
                        int pNum = 1 << pz;
                        int pxRaw = FloorDiv(tx, factor);
                        int pWrappedX = ((pxRaw % pNum) + pNum) % pNum;
                        int py = ty / factor;

                        var pBmp = MapTileStore.TryGetCached(layerKey, pz, pWrappedX, py);
                        if (pBmp != null)
                        {
                            int subX = tx - pxRaw * factor;
                            int subY = ty - py * factor;
                            var parentRect = new Rect(
                                destX - subX * tileScreenSize,
                                destY - subY * tileScreenSize,
                                tileScreenSize * factor + 0.6,
                                tileScreenSize * factor + 0.6);
                            dc.PushClip(new RectangleGeometry(new Rect(destX, destY, tileScreenSize + 0.5, tileScreenSize + 0.5)));
                            dc.DrawImage(pBmp, parentRect);
                            dc.Pop();
                            break;
                        }
                    }
                }

                if (requestMissing)
                    MapTileStore.RequestTile(layerKey, z, wrappedX, ty, ScheduleRepaint);
            }
        }
    }

    protected override void OnRender(DrawingContext dc)
    {
        double w = ActualWidth;
        double h = ActualHeight;
        if (w < 10 || h < 10) return;

        double dpi = VisualTreeHelper.GetDpi(this).PixelsPerDip;
        bool useTiles = _tileLayer != MapTileLayer.OfflineVector;
        bool isLightMap = _tileLayer is MapTileLayer.OpenStreetMap or MapTileLayer.CartoVoyager;

        // 1. Background ocean / radar canvas
        Color bgCol = isLightMap
            ? Color.FromRgb(170, 211, 223) // matches OSM ocean color while tiles load
            : _mapStyle == GeoMapStyle.Maritime
                ? Color.FromRgb(7, 17, 29)
                : Color.FromRgb(7, 12, 20);
        dc.DrawRectangle(new SolidColorBrush(bgCol), null, new Rect(0, 0, w, h));

        // 2. Offline Coastline Land Polygons (drawn underneath tiles as instant offline fallback)
        if (!isLightMap || _tileLayer == MapTileLayer.OfflineVector)
        {
            var landBrush = new SolidColorBrush(_mapStyle == GeoMapStyle.Maritime
                ? Color.FromRgb(22, 34, 48)
                : Color.FromRgb(16, 26, 39));
            var coastPen = new Pen(new SolidColorBrush(_mapStyle == GeoMapStyle.Maritime
                ? Color.FromRgb(56, 114, 140)
                : Color.FromRgb(51, 82, 112)), 1.2);

            foreach (var poly in LandPolygons)
            {
                var geom = new StreamGeometry();
                using (var ctx = geom.Open())
                {
                    bool started = false;
                    for (int i = 0; i < poly.Length; i++)
                    {
                        Point p = LatLonToScreen(poly[i].Lat, poly[i].Lon, w, h);
                        if (!started)
                        {
                            ctx.BeginFigure(p, isFilled: true, isClosed: true);
                            started = true;
                        }
                        else
                        {
                            ctx.LineTo(p, isStroked: true, isSmoothJoin: false);
                        }
                    }
                }
                geom.Freeze();
                dc.DrawGeometry(landBrush, coastPen, geom);
            }
        }

        // 2b. Raster Slippy Map Tiles (OpenStreetMap / Carto Voyager / Carto Dark + optional OpenSeaMap seamarks)
        if (useTiles)
        {
            string baseKey = MapTileStore.LayerKey(_tileLayer);
            DrawTileLayer(dc, baseKey, w, h, minZ: 1, maxZ: 18, drawParentFallback: true, requestMissing: true);

            if (_showSeamarks && _mapStyle == GeoMapStyle.Maritime && _zoomLevel >= 8.5)
            {
                DrawTileLayer(dc, "seamark", w, h, minZ: 9, maxZ: 18, drawParentFallback: false, requestMissing: true);
            }
        }

        // 3. Subtle Lat/Lon graticule (very faint over detailed raster tiles)
        byte gridAlpha = useTiles ? (isLightMap ? (byte)28 : (byte)26) : (byte)40;
        var gridPen = new Pen(new SolidColorBrush(isLightMap
            ? Color.FromArgb(gridAlpha, 15, 23, 42)
            : Color.FromArgb(gridAlpha, 56, 189, 248)), 1);
        double stepDeg = _zoomLevel < 4 ? 15
            : _zoomLevel < 6 ? 5
            : _zoomLevel < 8.5 ? 2
            : _zoomLevel < 11 ? 0.5
            : _zoomLevel < 13 ? 0.1
            : _zoomLevel < 15 ? 0.05
            : 0.01;
        var gridTextBrush = new SolidColorBrush(isLightMap
            ? Color.FromArgb(145, 15, 23, 42)
            : Color.FromArgb(120, 148, 163, 184));

        string coordFmt = stepDeg < 0.1 ? "{0:0.00}°" : "{0:0.#}°";
        double lonSpanHalf = Math.Min(180.0, (w / WorldScale) * 360.0 * 0.6 + stepDeg);
        for (double lon = Math.Floor((_centerLon - lonSpanHalf) / stepDeg) * stepDeg; lon <= _centerLon + lonSpanHalf; lon += stepDeg)
        {
            if (lon < -180 || lon > 180) continue;
            double x = LatLonToScreen(_centerLat, lon, w, h).X;
            if (x < -10 || x > w + 10) continue;
            dc.DrawLine(gridPen, new Point(x, 0), new Point(x, h));
            var ft = new FormattedText(string.Format(CultureInfo.InvariantCulture, coordFmt, lon),
                CultureInfo.InvariantCulture, FlowDirection.LeftToRight, MonoType, 9.5, gridTextBrush, dpi);
            dc.DrawText(ft, new Point(x + 3, 4));
        }

        double latMin = Math.Max(-80.0, _centerLat - lonSpanHalf);
        double latMax = Math.Min(80.0, _centerLat + lonSpanHalf);
        for (double lat = Math.Floor(latMin / stepDeg) * stepDeg; lat <= latMax; lat += stepDeg)
        {
            double y = LatLonToScreen(lat, _centerLon, w, h).Y;
            if (y < -10 || y > h + 10) continue;
            dc.DrawLine(gridPen, new Point(0, y), new Point(w, y));
            var ft = new FormattedText(string.Format(CultureInfo.InvariantCulture, coordFmt, lat),
                CultureInfo.InvariantCulture, FlowDirection.LeftToRight, MonoType, 9.5, gridTextBrush, dpi);
            dc.DrawText(ft, new Point(4, y + 2));
        }

        // 4. Range rings centered on Home (NM — includes 0.5/1/2 nm when zoomed into bays/rivers)
        Point homePt = LatLonToScreen(_homeLat, _homeLon, w, h);
        double[] ringsNm = _mapStyle == GeoMapStyle.HfdlGlobal
            ? new[] { 500.0, 1000.0, 2000.0 }
            : _mapStyle == GeoMapStyle.Maritime
                ? new[] { 0.5, 1.0, 2.0, 5.0, 15.0, 30.0, 60.0 }
                : new[] { 5.0, 15.0, 25.0, 50.0, 100.0, 200.0 };

        var ringPen = new Pen(new SolidColorBrush(isLightMap
            ? Color.FromArgb(145, 13, 148, 136)
            : Color.FromArgb(80, 16, 185, 129)), 1.2) { DashStyle = DashStyles.Dash };
        var ringTextBrush = new SolidColorBrush(isLightMap
            ? Color.FromArgb(225, 15, 118, 110)
            : Color.FromArgb(165, 52, 211, 153));
        foreach (double nm in ringsNm)
        {
            double degLat = nm / 60.0;
            Point edge = LatLonToScreen(_homeLat + degLat, _homeLon, w, h);
            double r = Math.Abs(edge.Y - homePt.Y);
            if (r < 22 || r > Math.Max(w, h) * 1.6) continue;
            dc.DrawEllipse(null, ringPen, homePt, r, r);
            string nmLabel = nm < 1.0 ? $"{nm:0.0} nm" : $"{nm:0} nm";
            var ft = new FormattedText(nmLabel, CultureInfo.InvariantCulture,
                FlowDirection.LeftToRight, MonoType, 9.5, ringTextBrush, dpi);
            if (isLightMap)
            {
                var bg = new Rect(homePt.X + 4, homePt.Y - r + 1, ft.Width + 4, ft.Height);
                dc.DrawRoundedRectangle(new SolidColorBrush(Color.FromArgb(175, 255, 255, 255)), null, bg, 2, 2);
            }
            dc.DrawText(ft, new Point(homePt.X + 6, homePt.Y - r + 1));
        }

        // Home RX marker
        dc.DrawEllipse(new SolidColorBrush(Color.FromRgb(16, 185, 129)),
            new Pen(isLightMap ? Brushes.White : Brushes.Black, 1.5), homePt, 5.0, 5.0);

        // 5. Reference airports / ports (shown on offline vector or zoomed-out dark map to avoid double-labeling OSM)
        if (!isLightMap && (_tileLayer == MapTileLayer.OfflineVector || _zoomLevel < 9.5))
        {
            var refBrush = new SolidColorBrush(Color.FromArgb(175, 148, 163, 184));
            foreach (var rp in ReferencePoints)
            {
                if (_mapStyle == GeoMapStyle.Maritime && rp.AviationOnly) continue;
                if (_mapStyle != GeoMapStyle.Maritime && rp.MaritimeOnly) continue;
                Point p = LatLonToScreen(rp.Lat, rp.Lon, w, h);
                if (p.X < -20 || p.X > w + 20 || p.Y < -20 || p.Y > h + 20) continue;
                dc.DrawRectangle(new SolidColorBrush(Color.FromArgb(140, 148, 163, 184)), null, new Rect(p.X - 2, p.Y - 2, 4, 4));
                var ft = new FormattedText(rp.Name, CultureInfo.InvariantCulture,
                    FlowDirection.LeftToRight, UiType, 9.5, refBrush, dpi);
                dc.DrawText(ft, new Point(p.X + 5, p.Y - 6));
            }
        }

        // 6. Plot live decoded targets (trails + rotated icons + labels)
        foreach (var t in _targets)
        {
            bool selected = t.Id == _selectedId;
            var accent = selected ? Color.FromRgb(251, 191, 36) : t.AccentColor;
            var accentBrush = new SolidColorBrush(accent);

            // Breadcrumb trail
            if (t.Trail.Count > 1)
            {
                var trailPen = new Pen(new SolidColorBrush(Color.FromArgb(selected ? (byte)220 : (byte)150, accent.R, accent.G, accent.B)), selected ? 2.4 : 1.6);
                for (int i = 1; i < t.Trail.Count; i++)
                {
                    Point p1 = LatLonToScreen(t.Trail[i - 1].Lat, t.Trail[i - 1].Lon, w, h);
                    Point p2 = LatLonToScreen(t.Trail[i].Lat, t.Trail[i].Lon, w, h);
                    if ((p2 - p1).Length < w * 0.6)
                        dc.DrawLine(trailPen, p1, p2);
                }
            }

            Point pos = LatLonToScreen(t.Lat, t.Lon, w, h);
            if (pos.X < -40 || pos.X > w + 40 || pos.Y < -40 || pos.Y > h + 40) continue;

            // Heading leader line
            double rad = (t.HeadingDeg - 90.0) * Math.PI / 180.0;
            dc.DrawLine(new Pen(accentBrush, 1.5), pos, new Point(pos.X + Math.Cos(rad) * 18, pos.Y + Math.Sin(rad) * 18));

            // Rotated Aircraft or Ship chevron icon
            var iconGeom = new StreamGeometry();
            using (var ctx = iconGeom.Open())
            {
                if (t.IsShip)
                {
                    ctx.BeginFigure(new Point(0, -9), true, true);
                    ctx.LineTo(new Point(5, 7), true, false);
                    ctx.LineTo(new Point(0, 4), true, false);
                    ctx.LineTo(new Point(-5, 7), true, false);
                }
                else
                {
                    ctx.BeginFigure(new Point(0, -9), true, true);
                    ctx.LineTo(new Point(2, -2), true, false);
                    ctx.LineTo(new Point(9, 2), true, false);
                    ctx.LineTo(new Point(9, 4), true, false);
                    ctx.LineTo(new Point(2, 2), true, false);
                    ctx.LineTo(new Point(1.5, 6.5), true, false);
                    ctx.LineTo(new Point(4.5, 9), true, false);
                    ctx.LineTo(new Point(0, 8), true, false);
                    ctx.LineTo(new Point(-4.5, 9), true, false);
                    ctx.LineTo(new Point(-1.5, 6.5), true, false);
                    ctx.LineTo(new Point(-2, 2), true, false);
                    ctx.LineTo(new Point(-9, 4), true, false);
                    ctx.LineTo(new Point(-9, 2), true, false);
                    ctx.LineTo(new Point(-2, -2), true, false);
                }
            }
            iconGeom.Freeze();

            dc.PushTransform(new TranslateTransform(pos.X, pos.Y));
            dc.PushTransform(new RotateTransform(t.HeadingDeg));
            dc.DrawGeometry(accentBrush, new Pen(Brushes.Black, 1.0), iconGeom);
            dc.Pop();
            dc.Pop();

            // High-contrast label pill (readable over both light OSM and dark radar maps)
            string text = string.IsNullOrEmpty(t.SubLabel) ? t.Label : $"{t.Label}\\n{t.SubLabel}";
            var ft = new FormattedText(text, CultureInfo.InvariantCulture, FlowDirection.LeftToRight,
                MonoType, 9.8, new SolidColorBrush(selected ? Colors.White : Color.FromRgb(241, 245, 249)), dpi);
            var box = new Rect(pos.X + 11, pos.Y - 10, ft.Width + 6, ft.Height + 2);
            dc.DrawRoundedRectangle(new SolidColorBrush(Color.FromArgb(215, 10, 14, 23)),
                new Pen(new SolidColorBrush(Color.FromArgb(selected ? (byte)235 : (byte)150, accent.R, accent.G, accent.B)), 0.9),
                box, 3, 3);
            dc.DrawText(ft, new Point(pos.X + 14, pos.Y - 9));
        }

        // 7. Attribution + zoom readout in bottom-right corner
        string attr = _tileLayer switch
        {
            MapTileLayer.OpenStreetMap => "© OpenStreetMap contributors",
            MapTileLayer.CartoVoyager or MapTileLayer.CartoDark => "© OpenStreetMap contributors · © CARTO",
            _ => "Offline vector basemap"
        };
        if (_showSeamarks && _mapStyle == GeoMapStyle.Maritime && useTiles)
            attr += " · © OpenSeaMap";
        string cornerText = $"z{_zoomLevel:0.0}  ·  {attr}";
        var attrFt = new FormattedText(cornerText, CultureInfo.InvariantCulture,
            FlowDirection.LeftToRight, UiType, 9.2,
            new SolidColorBrush(isLightMap ? Color.FromRgb(30, 41, 59) : Color.FromRgb(203, 213, 225)), dpi);
        var attrBox = new Rect(w - attrFt.Width - 12, h - attrFt.Height - 6, attrFt.Width + 8, attrFt.Height + 3);
        dc.DrawRoundedRectangle(
            new SolidColorBrush(isLightMap ? Color.FromArgb(200, 255, 255, 255) : Color.FromArgb(180, 10, 14, 23)),
            null, attrBox, 3, 3);
        dc.DrawText(attrFt, new Point(attrBox.X + 4, attrBox.Y + 1.5));
    }
}
`,
  },
  {
    path: 'Views/AdsbMapWindow.xaml',
    title: 'Views/AdsbMapWindow.xaml (1090 MHz ADS-B Radar Map Popup)',
    category: 'xaml',
    description: 'Dedicated popup radar map window for plotting live CRC-verified 1090 MHz Mode-S DF17/DF18 aircraft.',
    content: `<Window x:Class="RtlSdrStudio.Views.AdsbMapWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:controls="clr-namespace:RtlSdrStudio.Controls"
        Title="ADS-B 1090 MHz Live Radar Map"
        Width="1140"
        Height="720"
        MinWidth="940"
        MinHeight="560"
        WindowStartupLocation="CenterOwner"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}"
        Closing="Window_Closing">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="28" />
        </Grid.RowDefinitions>

        <!-- Header Controls -->
        <Border Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="12,8">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="ADS-B 1090 MHz Radar" Foreground="#38BDF8" FontSize="14.5" FontWeight="Bold" VerticalAlignment="Center" Margin="0,0,14,0" />
                    <TextBlock Text="Home:" Foreground="#94A3B8" FontSize="11.5" VerticalAlignment="Center" Margin="0,0,5,0" />
                    <TextBox x:Name="TxtHomeLat" Text="-27.3842" Width="80" Height="28" Padding="5,2" VerticalContentAlignment="Center" FontFamily="{StaticResource MonoFont}" FontSize="11" Margin="0,0,4,0" />
                    <TextBox x:Name="TxtHomeLon" Text="153.1175" Width="84" Height="28" Padding="5,2" VerticalContentAlignment="Center" FontFamily="{StaticResource MonoFont}" FontSize="11" Margin="0,0,6,0" />
                    <Button Content="Set Home" Height="26" Padding="10,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnSetHome_Click" />
                </StackPanel>

                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <ComboBox x:Name="CmbBasemap" Width="122" Height="28" Margin="0,0,6,0" FontSize="11" VerticalContentAlignment="Center" SelectionChanged="CmbBasemap_SelectionChanged">
                        <ComboBoxItem Content="Carto Dark" Tag="CartoDark" IsSelected="True" />
                        <ComboBoxItem Content="OpenStreetMap" Tag="OpenStreetMap" />
                        <ComboBoxItem Content="Carto Voyager" Tag="CartoVoyager" />
                        <ComboBoxItem Content="Offline Vector" Tag="OfflineVector" />
                    </ComboBox>
                    <Button Content="Tune 1090 MHz (2.0M)" Height="28" Padding="12,0" Margin="0,0,6,0" FontSize="11" Style="{StaticResource CyanPrimaryButtonStyle}" Click="BtnTune1090_Click" />
                    <Button Content="Center Map" Height="28" Padding="10,0" Margin="0,0,6,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnCenter_Click" />
                    <Button Content="Clear" Height="28" Padding="10,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnClear_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- Split Map + Aircraft Table -->
        <Grid Grid.Row="1">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" MinWidth="460" />
                <ColumnDefinition Width="380" />
            </Grid.ColumnDefinitions>

            <controls:GeoRadarCanvas x:Name="RadarMap" Grid.Column="0" />

            <Border Grid.Column="1" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="1,0,0,0">
                <Grid>
                    <Grid.RowDefinitions>
                        <RowDefinition Height="Auto" />
                        <RowDefinition Height="*" />
                        <RowDefinition Height="Auto" />
                    </Grid.RowDefinitions>

                    <Border Padding="10,8" BorderBrush="#1E293B" BorderThickness="0,0,0,1">
                        <TextBlock x:Name="TxtAircraftCount" Text="Live Aircraft: 0 (0 with position)" Foreground="#CBD5E1" FontFamily="{StaticResource MonoFont}" FontSize="11.5" FontWeight="Bold" />
                    </Border>

                    <DataGrid x:Name="AircraftGrid"
                              Grid.Row="1"
                              AutoGenerateColumns="False"
                              IsReadOnly="True"
                              Background="#070A0F"
                              Foreground="#E2E8F0"
                              RowBackground="#0B111D"
                              AlternatingRowBackground="#0E1626"
                              GridLinesVisibility="Horizontal"
                              HorizontalGridLinesBrush="#1E293B"
                              HeadersVisibility="Column"
                              BorderThickness="0"
                              FontFamily="{StaticResource MonoFont}"
                              FontSize="10.5"
                              SelectionChanged="AircraftGrid_SelectionChanged">
                        <DataGrid.ColumnHeaderStyle>
                            <Style TargetType="DataGridColumnHeader">
                                <Setter Property="Background" Value="#0F172A" />
                                <Setter Property="Foreground" Value="#94A3B8" />
                                <Setter Property="BorderBrush" Value="#1E293B" />
                                <Setter Property="BorderThickness" Value="0,0,0,1" />
                                <Setter Property="Padding" Value="6,5" />
                                <Setter Property="FontWeight" Value="SemiBold" />
                            </Style>
                        </DataGrid.ColumnHeaderStyle>
                        <DataGrid.Columns>
                            <DataGridTextColumn Header="ICAO" Binding="{Binding IcaoHex}" Width="62" />
                            <DataGridTextColumn Header="Callsign" Binding="{Binding Callsign}" Width="74" />
                            <DataGridTextColumn Header="Alt ft" Binding="{Binding AltitudeText}" Width="62" />
                            <DataGridTextColumn Header="Spd" Binding="{Binding SpeedText}" Width="44" />
                            <DataGridTextColumn Header="Hdg" Binding="{Binding HeadingText}" Width="42" />
                            <DataGridTextColumn Header="Dist" Binding="{Binding DistanceText}" Width="50" />
                            <DataGridTextColumn Header="Msg" Binding="{Binding Messages}" Width="40" />
                        </DataGrid.Columns>
                    </DataGrid>

                    <Border Grid.Row="2" Padding="10,7" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0">
                        <TextBlock Text="Mode-S DF17/DF18 decoder (CRC-24 verified). Drag to pan, scroll to zoom, double-click to center. Zero fake aircraft." Foreground="#64748B" FontSize="10" TextWrapping="Wrap" />
                    </Border>
                </Grid>
            </Border>
        </Grid>

        <!-- Footer Status Bar -->
        <Border Grid.Row="2" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="12,0">
            <TextBlock x:Name="TxtStats" Text="Preambles: 0  ·  Valid CRC-24 Frames: 0  ·  Rejected: 0  ·  Waiting for live 1090 MHz packets..." Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="10.5" VerticalAlignment="Center" />
        </Border>
    </Grid>
</Window>
`,
  },
  {
    path: 'Views/AdsbMapWindow.xaml.cs',
    title: 'Views/AdsbMapWindow.xaml.cs (ADS-B Radar Window Logic)',
    category: 'source',
    description: 'Drives live ADS-B aircraft table updates and offline radar plotting.',
    content: `using System;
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
`,
  },
  {
    path: 'Views/AisMapWindow.xaml',
    title: 'Views/AisMapWindow.xaml (Marine AIS 161.975 / 162.025 MHz Chart Popup)',
    category: 'xaml',
    description: 'Dedicated popup maritime chart window for plotting live CRC-16 verified Marine AIS vessels on Ch A & Ch B.',
    content: `<Window x:Class="RtlSdrStudio.Views.AisMapWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:controls="clr-namespace:RtlSdrStudio.Controls"
        Title="Marine AIS Live Maritime Chart (161.975 / 162.025 MHz)"
        Width="1200"
        Height="740"
        MinWidth="980"
        MinHeight="560"
        WindowStartupLocation="CenterOwner"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}"
        Closing="Window_Closing">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="28" />
        </Grid.RowDefinitions>

        <Border Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="12,8">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="Marine AIS Chart" Foreground="#34D399" FontSize="14.5" FontWeight="Bold" VerticalAlignment="Center" Margin="0,0,14,0" />
                    <TextBlock Text="Home:" Foreground="#94A3B8" FontSize="11.5" VerticalAlignment="Center" Margin="0,0,5,0" />
                    <TextBox x:Name="TxtHomeLat" Text="-27.383" Width="80" Height="28" Padding="5,2" VerticalContentAlignment="Center" FontFamily="{StaticResource MonoFont}" FontSize="11" Margin="0,0,4,0" />
                    <TextBox x:Name="TxtHomeLon" Text="153.175" Width="84" Height="28" Padding="5,2" VerticalContentAlignment="Center" FontFamily="{StaticResource MonoFont}" FontSize="11" Margin="0,0,6,0" />
                    <Button Content="Set Home" Height="26" Padding="10,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnSetHome_Click" />
                </StackPanel>

                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <ComboBox x:Name="CmbBasemap" Width="122" Height="28" Margin="0,0,8,0" FontSize="11" VerticalContentAlignment="Center" SelectionChanged="CmbBasemap_SelectionChanged">
                        <ComboBoxItem Content="OpenStreetMap" Tag="OpenStreetMap" IsSelected="True" />
                        <ComboBoxItem Content="Carto Voyager" Tag="CartoVoyager" />
                        <ComboBoxItem Content="Carto Dark" Tag="CartoDark" />
                        <ComboBoxItem Content="Offline Vector" Tag="OfflineVector" />
                    </ComboBox>
                    <CheckBox x:Name="ChkSeamarks" Content="Seamarks" IsChecked="True" Foreground="#CBD5E1" FontSize="11" VerticalAlignment="Center" Margin="0,0,10,0" ToolTip="Overlay OpenSeaMap channel buoys, beacons, and lighthouses (z9+)" Checked="ChkSeamarks_Changed" Unchecked="ChkSeamarks_Changed" />
                    <Button Content="Tune 162.000 MHz (Ch A+B)" Height="28" Padding="12,0" Margin="0,0,6,0" FontSize="11" Style="{StaticResource CyanPrimaryButtonStyle}" Click="BtnTuneAis_Click" />
                    <Button Content="Center Map" Height="28" Padding="10,0" Margin="0,0,6,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnCenter_Click" />
                    <Button Content="Clear" Height="28" Padding="10,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnClear_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <Grid Grid.Row="1">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" MinWidth="460" />
                <ColumnDefinition Width="432" />
            </Grid.ColumnDefinitions>

            <controls:GeoRadarCanvas x:Name="SeaMap" Grid.Column="0" />

            <Border Grid.Column="1" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="1,0,0,0">
                <Grid>
                    <Grid.RowDefinitions>
                        <RowDefinition Height="Auto" />
                        <RowDefinition Height="*" />
                        <RowDefinition Height="Auto" />
                    </Grid.RowDefinitions>

                    <Border Padding="10,8" BorderBrush="#1E293B" BorderThickness="0,0,0,1">
                        <TextBlock x:Name="TxtVesselCount" Text="Live Vessels: 0 (0 plotted)" Foreground="#CBD5E1" FontFamily="{StaticResource MonoFont}" FontSize="11.5" FontWeight="Bold" />
                    </Border>

                    <DataGrid x:Name="VesselsGrid"
                              Grid.Row="1"
                              AutoGenerateColumns="False"
                              IsReadOnly="True"
                              Background="#070A0F"
                              Foreground="#E2E8F0"
                              RowBackground="#0B111D"
                              AlternatingRowBackground="#0E1626"
                              GridLinesVisibility="Horizontal"
                              HorizontalGridLinesBrush="#1E293B"
                              HeadersVisibility="Column"
                              BorderThickness="0"
                              FontFamily="{StaticResource MonoFont}"
                              FontSize="10.5"
                              SelectionChanged="VesselsGrid_SelectionChanged">
                        <DataGrid.ColumnHeaderStyle>
                            <Style TargetType="DataGridColumnHeader">
                                <Setter Property="Background" Value="#0F172A" />
                                <Setter Property="Foreground" Value="#94A3B8" />
                                <Setter Property="BorderBrush" Value="#1E293B" />
                                <Setter Property="BorderThickness" Value="0,0,0,1" />
                                <Setter Property="Padding" Value="6,5" />
                                <Setter Property="FontWeight" Value="SemiBold" />
                            </Style>
                        </DataGrid.ColumnHeaderStyle>
                        <DataGrid.Columns>
                            <DataGridTextColumn Header="MMSI" Binding="{Binding Mmsi}" Width="76" />
                            <DataGridTextColumn Header="Name" Binding="{Binding DisplayName}" Width="108" />
                            <DataGridTextColumn Header="Type" Binding="{Binding ShipTypeName}" Width="68" />
                            <DataGridTextColumn Header="SOG" Binding="{Binding SogText}" Width="44" />
                            <DataGridTextColumn Header="COG" Binding="{Binding CogText}" Width="44" />
                            <DataGridTextColumn Header="Ch" Binding="{Binding LastChannel}" Width="28" />
                            <DataGridTextColumn Header="Msg" Binding="{Binding Messages}" Width="40" />
                        </DataGrid.Columns>
                    </DataGrid>

                    <Border Grid.Row="2" Padding="10,7" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0">
                        <TextBlock Text="Matched-filter 1-bit boxcar + 15-offset slicer bank (-7..+7 kHz, Msg 1–5/18/19/21/24). Footer shows longest burst (ms) and offset (kHz). Zero fake vessels." Foreground="#64748B" FontSize="10" TextWrapping="Wrap" />
                    </Border>
                </Grid>
            </Border>
        </Grid>

        <Border Grid.Row="2" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="12,0">
            <TextBlock x:Name="TxtStats" Text="Ch A: 0 (0 bursts)  ·  Ch B: 0 (0 bursts)  ·  0x7E Flags: 0  ·  Rej: 0  ·  Waiting for live AIS bursts..." Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="10.5" VerticalAlignment="Center" />
        </Border>
    </Grid>
</Window>
`,
  },
  {
    path: 'Views/AisMapWindow.xaml.cs',
    title: 'Views/AisMapWindow.xaml.cs (Marine AIS Chart Window Logic)',
    category: 'source',
    description: 'Plots live decoded Marine AIS vessels with type-based coloring and vessel table.',
    content: `using System;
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
`,
  },
  {
    path: 'Views/HfdlMapWindow.xaml',
    title: 'Views/HfdlMapWindow.xaml (HFDL Aviation Map & UDP Receiver Popup)',
    category: 'xaml',
    description: 'Popup HFDL long-range aviation map with ARINC 635-3 channel buttons, 1440 Hz carrier monitor, and local dumphfdl UDP JSON input.',
    content: `<Window x:Class="RtlSdrStudio.Views.HfdlMapWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:controls="clr-namespace:RtlSdrStudio.Controls"
        Title="HFDL HF Aviation Data Link Map"
        Width="1140"
        Height="740"
        MinWidth="940"
        MinHeight="560"
        WindowStartupLocation="CenterOwner"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}"
        Closing="Window_Closing">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="28" />
        </Grid.RowDefinitions>

        <!-- Header -->
        <Border Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="12,8">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="HFDL Long-Range Map" Foreground="#FBBF24" FontSize="14.5" FontWeight="Bold" VerticalAlignment="Center" Margin="0,0,14,0" />
                    <TextBlock Text="dumphfdl UDP Port:" Foreground="#94A3B8" FontSize="11.5" VerticalAlignment="Center" Margin="0,0,6,0" />
                    <TextBox x:Name="TxtUdpPort" Text="5555" Width="62" Height="26" FontFamily="{StaticResource MonoFont}" FontSize="11" TextAlignment="Center" Margin="0,0,6,0" />
                    <Button x:Name="BtnUdpToggle" Content="Start UDP" Height="26" Padding="10,0" FontSize="11" Style="{StaticResource CyanPrimaryButtonStyle}" Click="BtnUdpToggle_Click" />
                </StackPanel>

                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <ComboBox x:Name="CmbBasemap" Width="122" Height="26" Margin="0,0,6,0" FontSize="11" VerticalContentAlignment="Center" SelectionChanged="CmbBasemap_SelectionChanged">
                        <ComboBoxItem Content="Carto Dark" Tag="CartoDark" IsSelected="True" />
                        <ComboBoxItem Content="OpenStreetMap" Tag="OpenStreetMap" />
                        <ComboBoxItem Content="Carto Voyager" Tag="CartoVoyager" />
                        <ComboBoxItem Content="Offline Vector" Tag="OfflineVector" />
                    </ComboBox>
                    <Button Content="Center AU" Height="26" Padding="10,0" Margin="0,0,6,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnCenter_Click" />
                    <Button Content="Clear" Height="26" Padding="10,0" FontSize="11" Style="{StaticResource DarkButtonStyle}" Click="BtnClear_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- Quick HF Channel Bar -->
        <Border Grid.Row="1" Background="#0D131F" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="12,6">
            <StackPanel Orientation="Horizontal">
                <TextBlock Text="HF Channels (USB):" Foreground="#94A3B8" FontSize="11" FontWeight="SemiBold" VerticalAlignment="Center" Margin="0,0,8,0" />
                <WrapPanel x:Name="ChannelsPanel" />
            </StackPanel>
        </Border>

        <!-- Split Map + Aircraft/Log Panel -->
        <Grid Grid.Row="2">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" MinWidth="460" />
                <ColumnDefinition Width="400" />
            </Grid.ColumnDefinitions>

            <controls:GeoRadarCanvas x:Name="HfdlMap" Grid.Column="0" />

            <Border Grid.Column="1" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="1,0,0,0">
                <Grid>
                    <Grid.RowDefinitions>
                        <RowDefinition Height="Auto" />
                        <RowDefinition Height="*" />
                        <RowDefinition Height="Auto" />
                        <RowDefinition Height="150" />
                        <RowDefinition Height="Auto" />
                    </Grid.RowDefinitions>

                    <Border Padding="10,7" BorderBrush="#1E293B" BorderThickness="0,0,0,1">
                        <TextBlock x:Name="TxtAircraftCount" Text="HFDL Aircraft: 0 (0 plotted)" Foreground="#CBD5E1" FontFamily="{StaticResource MonoFont}" FontSize="11.5" FontWeight="Bold" />
                    </Border>

                    <DataGrid x:Name="HfdlGrid"
                              Grid.Row="1"
                              AutoGenerateColumns="False"
                              IsReadOnly="True"
                              Background="#070A0F"
                              Foreground="#E2E8F0"
                              RowBackground="#0B111D"
                              AlternatingRowBackground="#0E1626"
                              GridLinesVisibility="Horizontal"
                              HorizontalGridLinesBrush="#1E293B"
                              HeadersVisibility="Column"
                              BorderThickness="0"
                              FontFamily="{StaticResource MonoFont}"
                              FontSize="10.5"
                              SelectionChanged="HfdlGrid_SelectionChanged">
                        <DataGrid.ColumnHeaderStyle>
                            <Style TargetType="DataGridColumnHeader">
                                <Setter Property="Background" Value="#0F172A" />
                                <Setter Property="Foreground" Value="#94A3B8" />
                                <Setter Property="BorderBrush" Value="#1E293B" />
                                <Setter Property="BorderThickness" Value="0,0,0,1" />
                                <Setter Property="Padding" Value="6,5" />
                                <Setter Property="FontWeight" Value="SemiBold" />
                            </Style>
                        </DataGrid.ColumnHeaderStyle>
                        <DataGrid.Columns>
                            <DataGridTextColumn Header="Flight/ID" Binding="{Binding DisplayId}" Width="78" />
                            <DataGridTextColumn Header="ICAO" Binding="{Binding IcaoHex}" Width="62" />
                            <DataGridTextColumn Header="Alt ft" Binding="{Binding AltText}" Width="58" />
                            <DataGridTextColumn Header="Ground Stn" Binding="{Binding GroundStation}" Width="105" />
                            <DataGridTextColumn Header="Freq" Binding="{Binding FreqText}" Width="60" />
                        </DataGrid.Columns>
                    </DataGrid>

                    <Border Grid.Row="2" Padding="10,5" Background="#0D131F" BorderBrush="#1E293B" BorderThickness="0,1,0,1">
                        <TextBlock Text="RECENT HFDL LOG" Foreground="#94A3B8" FontSize="10" FontWeight="Bold" />
                    </Border>

                    <ListBox x:Name="LogList" Grid.Row="3" Background="#070A0F" Foreground="#7DD3FC" BorderThickness="0" FontFamily="{StaticResource MonoFont}" FontSize="10" />

                    <Border Grid.Row="4" Padding="10,7" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0">
                        <TextBlock Text="Built-in 1440 Hz carrier monitor. For full ARINC 635-3 position decoding, pipe real dumphfdl JSON to UDP 127.0.0.1:5555:  dumphfdl --output decoded:json:udp:address=127.0.0.1,port=5555 (RTL-SDR requires Q-Branch Direct Sampling or HF upconverter below 24 MHz)." Foreground="#64748B" FontSize="9.8" TextWrapping="Wrap" />
                    </Border>
                </Grid>
            </Border>
        </Grid>

        <Border Grid.Row="3" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="12,0">
            <TextBlock x:Name="TxtStats" Text="Carrier 1440 Hz SNR: 0.0 dB  ·  UDP: Stopped  ·  Packets: 0  ·  Decoded Frames: 0" Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="10.5" VerticalAlignment="Center" />
        </Border>
    </Grid>
</Window>
`,
  },
  {
    path: 'Views/HfdlMapWindow.xaml.cs',
    title: 'Views/HfdlMapWindow.xaml.cs (HFDL Map & UDP Control Logic)',
    category: 'source',
    description: 'Controls HF channel quick-tuning, live 1440 Hz carrier readout, and dumphfdl UDP JSON aircraft plotting.',
    content: `using System;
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
`,
  },
];
