using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace RtlSdrStudio.Services;

public sealed class HfdlChannelPreset
{
    public string Label { get; init; } = string.Empty;
    public long FreqHz { get; init; }
    public string Region { get; init; } = string.Empty;
}

public sealed class HfdlAircraft
{
    public string IcaoHex { get; init; } = string.Empty;
    public string Flight { get; set; } = string.Empty;
    public string Reg { get; set; } = string.Empty;
    public double? Lat { get; set; }
    public double? Lon { get; set; }
    public int? AltitudeFt { get; set; }
    public string GroundStation { get; set; } = string.Empty;
    public double FreqKhz { get; set; }
    public double SnrDb { get; set; }
    public string LastMessage { get; set; } = string.Empty;
    public long Messages { get; set; }
    public DateTime LastSeenUtc { get; set; } = DateTime.UtcNow;
    public List<(double Lat, double Lon)> Trail { get; } = new();
}

public sealed class HfdlSnapshot
{
    public bool IsUdpListening { get; init; }
    public int UdpPort { get; init; }
    public string UdpError { get; init; } = string.Empty;
    public double CarrierSnrDb { get; init; }
    public bool CarrierDetected { get; init; }
    public long UdpPackets { get; init; }
    public long ParsedFrames { get; init; }
    public List<HfdlAircraft> Aircraft { get; init; } = new();
    public List<string> RecentLogs { get; init; } = new();
}

/// <summary>
/// HFDL aviation tracker combining:
///   1) Real 1440 Hz HFDL carrier energy / SNR estimation from live USB audio.
///   2) Local UDP JSON-lines listener (default 127.0.0.1:5555) for real dumphfdl output:
///      dumphfdl --output decoded:json:udp:address=127.0.0.1,port=5555
/// Zero fake aircraft — plots only real decoded position reports received over UDP.
/// </summary>
public sealed class HfdlDecoder : IDisposable
{
    public static readonly HfdlChannelPreset[] Channels =
    {
        new() { Label = "5.529 MHz", FreqHz = 5_529_000L, Region = "Pacific Night" },
        new() { Label = "6.535 MHz", FreqHz = 6_535_000L, Region = "San Francisco / AU" },
        new() { Label = "8.927 MHz", FreqHz = 8_927_000L, Region = "Al Muharraq / AU" },
        new() { Label = "10.081 MHz", FreqHz = 10_081_000L, Region = "Molokai / Auckland" },
        new() { Label = "11.384 MHz", FreqHz = 11_384_000L, Region = "Riverhead / Pacific" },
        new() { Label = "13.306 MHz", FreqHz = 13_306_000L, Region = "Agana / SE Asia" },
        new() { Label = "17.928 MHz", FreqHz = 17_928_000L, Region = "Daylight Long-Range" },
        new() { Label = "21.982 MHz", FreqHz = 21_982_000L, Region = "Solar Max Day" },
    };

    private readonly object _lock = new();
    private readonly Dictionary<string, HfdlAircraft> _aircraft = new();
    private readonly Queue<string> _logs = new();

    private UdpClient? _udp;
    private CancellationTokenSource? _udpCts;
    private int _udpPort = 5555;
    private string _udpError = string.Empty;
    private volatile bool _isEnabled;
    private long _udpPackets;
    private long _parsedFrames;
    private double _carrierSnrDb;
    private bool _carrierDetected;

    public bool IsEnabled
    {
        get => _isEnabled;
        set => _isEnabled = value;
    }

    public bool IsUdpListening => _udp != null;

    public void ClearData()
    {
        lock (_lock)
        {
            _aircraft.Clear();
            _logs.Clear();
            _udpPackets = 0;
            _parsedFrames = 0;
        }
    }

    public bool StartUdpListener(int port = 5555)
    {
        StopUdpListener();
        _udpPort = Math.Clamp(port, 1024, 65535);
        _udpError = string.Empty;

        try
        {
            var client = new UdpClient(new IPEndPoint(IPAddress.Loopback, _udpPort));
            _udp = client;
            _udpCts = new CancellationTokenSource();
            var token = _udpCts.Token;
            Task.Run(() => UdpLoopAsync(client, token), token);
            AddLog($"Listening for dumphfdl JSON on UDP 127.0.0.1:{_udpPort}");
            return true;
        }
        catch (Exception ex)
        {
            _udpError = ex.Message;
            AddLog($"UDP bind failed on port {_udpPort}: {ex.Message}");
            return false;
        }
    }

    public void StopUdpListener()
    {
        try { _udpCts?.Cancel(); } catch { }
        try { _udp?.Close(); _udp?.Dispose(); } catch { }
        _udpCts?.Dispose();
        _udpCts = null;
        _udp = null;
    }

    public void ProcessAudioBlock(float[] stereoInterleaved, int frames, int sampleRate = 48_000)
    {
        if (!_isEnabled || frames < 128) return;

        // Goertzel energy check at 1440 Hz (HFDL audio center) vs 2600 Hz reference noise
        double eSig = GoertzelPower(stereoInterleaved, frames, 1440.0, sampleRate);
        double eNoise = GoertzelPower(stereoInterleaved, frames, 2600.0, sampleRate) + 1e-10;
        double snr = Math.Clamp(10.0 * Math.Log10((eSig + 1e-10) / eNoise), -10.0, 40.0);

        lock (_lock)
        {
            _carrierSnrDb = _carrierSnrDb * 0.8 + snr * 0.2;
            _carrierDetected = _carrierSnrDb > 6.5 && eSig > 1e-4;
        }
    }

    private static double GoertzelPower(float[] stereo, int frames, double targetFreq, int sampleRate)
    {
        double k = Math.Round(frames * targetFreq / sampleRate);
        double omega = 2.0 * Math.PI * k / frames;
        double coeff = 2.0 * Math.Cos(omega);
        double s0 = 0, s1 = 0, s2 = 0;
        for (int i = 0; i < frames; i++)
        {
            s0 = stereo[i * 2] + coeff * s1 - s2;
            s2 = s1;
            s1 = s0;
        }
        return (s1 * s1 + s2 * s2 - coeff * s1 * s2) / (frames * frames);
    }

    private async Task UdpLoopAsync(UdpClient client, CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            try
            {
                var res = await client.ReceiveAsync(token);
                string text = Encoding.UTF8.GetString(res.Buffer);
                lock (_lock) _udpPackets++;

                foreach (var rawLine in text.Split('\n', StringSplitOptions.RemoveEmptyEntries))
                {
                    var line = rawLine.Trim();
                    if (line.StartsWith("{"))
                        ParseDumpHfdlJson(line);
                }
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (ObjectDisposedException)
            {
                break;
            }
            catch
            {
                // Ignore transient malformed UDP packets
            }
        }
    }

    private void ParseDumpHfdlJson(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (!root.TryGetProperty("hfdl", out var hfdl)) return;

            double freqHz = hfdl.TryGetProperty("freq", out var fq) ? fq.GetDouble() : 0;
            double snr = hfdl.TryGetProperty("noise_level", out var nl) && hfdl.TryGetProperty("sig_level", out var sl)
                ? sl.GetDouble() - nl.GetDouble()
                : 0;

            string gs = string.Empty;
            string icao = string.Empty;
            string flight = string.Empty;
            string reg = string.Empty;
            double? lat = null;
            double? lon = null;
            int? alt = null;
            string summary = string.Empty;

            if (hfdl.TryGetProperty("spdu", out var spdu) && spdu.TryGetProperty("src", out var spduSrc))
            {
                if (spduSrc.TryGetProperty("name", out var gsn)) gs = gsn.GetString() ?? "";
            }

            if (hfdl.TryGetProperty("lpdu", out var lpdu))
            {
                if (lpdu.TryGetProperty("src", out var src) && src.TryGetProperty("addr", out var addr))
                    icao = addr.GetString() ?? "";
                if (lpdu.TryGetProperty("ac_info", out var aci))
                {
                    if (aci.TryGetProperty("icao", out var i2)) icao = i2.GetString() ?? icao;
                }
                if (lpdu.TryGetProperty("hfnpdu", out var hfn))
                {
                    if (hfn.TryGetProperty("pos", out var pos))
                    {
                        if (pos.TryGetProperty("lat", out var la)) lat = la.GetDouble();
                        if (pos.TryGetProperty("lon", out var lo)) lon = lo.GetDouble();
                    }
                    if (hfn.TryGetProperty("acars", out var acars))
                    {
                        if (acars.TryGetProperty("flight", out var fl)) flight = fl.GetString() ?? "";
                        if (acars.TryGetProperty("reg", out var rg)) reg = rg.GetString() ?? "";
                        if (acars.TryGetProperty("msg_text", out var mt)) summary = mt.GetString() ?? "";
                    }
                    if (hfn.TryGetProperty("arinc622", out var a622) &&
                        a622.TryGetProperty("adsc", out var adsc) &&
                        adsc.TryGetProperty("tags", out var tags) &&
                        tags.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var t in tags.EnumerateArray())
                        {
                            if (t.TryGetProperty("basic_report", out var br))
                            {
                                if (br.TryGetProperty("lat", out var bla)) lat = bla.GetDouble();
                                if (br.TryGetProperty("lon", out var blo)) lon = blo.GetDouble();
                                if (br.TryGetProperty("alt", out var balt)) alt = (int)balt.GetDouble();
                            }
                        }
                    }
                }
            }

            if (string.IsNullOrWhiteSpace(icao) && !string.IsNullOrWhiteSpace(reg))
                icao = reg;
            if (string.IsNullOrWhiteSpace(icao))
                icao = "UNKNOWN";

            var now = DateTime.UtcNow;
            lock (_lock)
            {
                _parsedFrames++;
                if (!_aircraft.TryGetValue(icao, out var ac))
                {
                    ac = new HfdlAircraft { IcaoHex = icao.ToUpperInvariant() };
                    _aircraft[icao] = ac;
                }

                ac.Messages++;
                ac.LastSeenUtc = now;
                if (!string.IsNullOrWhiteSpace(flight)) ac.Flight = flight.Trim();
                if (!string.IsNullOrWhiteSpace(reg)) ac.Reg = reg.Trim();
                if (!string.IsNullOrWhiteSpace(gs)) ac.GroundStation = gs;
                if (freqHz > 0) ac.FreqKhz = freqHz / 1000.0;
                if (snr != 0) ac.SnrDb = snr;
                if (alt.HasValue) ac.AltitudeFt = alt.Value;
                if (!string.IsNullOrWhiteSpace(summary))
                    ac.LastMessage = summary.Replace("\r", " ").Replace("\n", " ").Trim();

                if (lat.HasValue && lon.HasValue && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)
                {
                    ac.Lat = lat;
                    ac.Lon = lon;
                    if (ac.Trail.Count == 0 ||
                        Math.Abs(ac.Trail[^1].Lat - lat.Value) > 0.02 ||
                        Math.Abs(ac.Trail[^1].Lon - lon.Value) > 0.02)
                    {
                        ac.Trail.Add((lat.Value, lon.Value));
                        if (ac.Trail.Count > 40) ac.Trail.RemoveAt(0);
                    }
                }

                string posStr = (lat.HasValue && lon.HasValue)
                    ? string.Format("{0:F2},{1:F2}", lat.Value, lon.Value)
                    : "no pos";
                AddLog(string.Format("{0:HH:mm:ss} {1} {2} {3:F1}kHz ({4})",
                    now, ac.Flight != "" ? ac.Flight : ac.IcaoHex, gs, ac.FreqKhz, posStr));
            }
        }
        catch
        {
            // Ignore unrecognized JSON schema packets
        }
    }

    private void AddLog(string line)
    {
        lock (_lock)
        {
            _logs.Enqueue(line);
            while (_logs.Count > 60) _logs.Dequeue();
        }
    }

    public HfdlSnapshot GetSnapshot()
    {
        var cutoff = DateTime.UtcNow.AddMinutes(-30);
        lock (_lock)
        {
            var stale = _aircraft.Where(kv => kv.Value.LastSeenUtc < cutoff).Select(kv => kv.Key).ToList();
            foreach (var k in stale) _aircraft.Remove(k);

            var list = _aircraft.Values
                .OrderByDescending(a => a.LastSeenUtc)
                .Select(a =>
                {
                    var c = new HfdlAircraft
                    {
                        IcaoHex = a.IcaoHex,
                        Flight = a.Flight,
                        Reg = a.Reg,
                        Lat = a.Lat,
                        Lon = a.Lon,
                        AltitudeFt = a.AltitudeFt,
                        GroundStation = a.GroundStation,
                        FreqKhz = a.FreqKhz,
                        SnrDb = a.SnrDb,
                        LastMessage = a.LastMessage,
                        Messages = a.Messages,
                        LastSeenUtc = a.LastSeenUtc
                    };
                    c.Trail.AddRange(a.Trail);
                    return c;
                })
                .ToList();

            return new HfdlSnapshot
            {
                IsUdpListening = _udp != null,
                UdpPort = _udpPort,
                UdpError = _udpError,
                CarrierSnrDb = _carrierSnrDb,
                CarrierDetected = _carrierDetected,
                UdpPackets = _udpPackets,
                ParsedFrames = _parsedFrames,
                Aircraft = list,
                RecentLogs = _logs.Reverse().Take(25).ToList()
            };
        }
    }

    public void Dispose() => StopUdpListener();
}
