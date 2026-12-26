using System;
using System.Collections.Generic;
using System.Linq;

namespace RtlSdrStudio.Services;

public sealed class AdsbAircraft
{
    public string IcaoHex { get; init; } = string.Empty;
    public string Callsign { get; set; } = string.Empty;
    public int? AltitudeFt { get; set; }
    public double? SpeedKt { get; set; }
    public double? HeadingDeg { get; set; }
    public int? VerticalRateFpm { get; set; }
    public double? Lat { get; set; }
    public double? Lon { get; set; }
    public long Messages { get; set; }
    public DateTime LastSeenUtc { get; set; } = DateTime.UtcNow;

    // CPR state for even/odd global pairing
    internal int EvenLatCpr;
    internal int EvenLonCpr;
    internal DateTime EvenTimeUtc;
    internal int OddLatCpr;
    internal int OddLonCpr;
    internal DateTime OddTimeUtc;

    public List<(double Lat, double Lon)> Trail { get; } = new();
}

public sealed class AdsbSnapshot
{
    public bool IsActive { get; init; }
    public long PreambleHits { get; init; }
    public long ValidFrames { get; init; }
    public long CrcRejected { get; init; }
    public List<AdsbAircraft> Aircraft { get; init; } = new();
}

/// <summary>
/// Real 1090 MHz Mode-S Extended Squitter (DF17 / DF18) ADS-B decoder.
/// Optimized for 2.0 MSPS (0.5 us/sample) RTL2832U raw unsigned 8-bit IQ data.
/// Uses the official ICAO 24-bit CRC polynomial (0xFFF409) and RTCA DO-260B CPR math.
/// </summary>
public sealed class AdsbDecoder
{
    private const uint ModeSPoly = 0xFFF409u;
    private const string Charset = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ#####_###############0123456789######";
    private static readonly int[] MagLut = BuildMagLut();

    private readonly object _lock = new();
    private readonly Dictionary<string, AdsbAircraft> _aircraft = new();
    private readonly byte[] _frameBuf = new byte[14]; // 112 bits
    private readonly byte[] _tailCarry = new byte[512]; // carry samples across USB reads
    private int _tailLen;

    private volatile bool _isEnabled;
    private double _homeLat = -27.3842; // Brisbane Airport YBBN
    private double _homeLon = 153.1175;
    private long _preambleHits;
    private long _validFrames;
    private long _crcRejected;

    public bool IsEnabled
    {
        get => _isEnabled;
        set => _isEnabled = value;
    }

    public void SetHomeLocation(double lat, double lon)
    {
        lock (_lock)
        {
            _homeLat = Math.Clamp(lat, -89.9, 89.9);
            _homeLon = Math.Clamp(lon, -180.0, 180.0);
        }
    }

    public void ClearTracks()
    {
        lock (_lock)
        {
            _aircraft.Clear();
            _preambleHits = 0;
            _validFrames = 0;
            _crcRejected = 0;
        }
    }

    private static int[] BuildMagLut()
    {
        var lut = new int[256 * 256];
        for (int i = 0; i < 256; i++)
        {
            double di = i - 127.5;
            for (int q = 0; q < 256; q++)
            {
                double dq = q - 127.5;
                lut[(i << 8) | q] = (int)Math.Round(Math.Sqrt(di * di + dq * dq));
            }
        }
        return lut;
    }

    public void ProcessRawIq(byte[] rawIq, int sampleCount, int sampleRateHz)
    {
        if (!_isEnabled || sampleCount < 260) return;

        // Works best at 2.0 MSPS (0.5 us/sample => 16 samples preamble + 224 samples = 240 samples)
        // Still runs cleanly near 2.0 MSPS (1.9 - 2.15 MSPS)
        if (sampleRateHz < 1_900_000 || sampleRateHz > 2_150_000) return;

        int totalSamples = _tailLen + sampleCount;
        var mag = new int[totalSamples];

        // Copy carry-over tail magnitudes
        for (int i = 0; i < _tailLen; i++)
            mag[i] = MagLut[(_tailCarry[i * 2] << 8) | _tailCarry[i * 2 + 1]];

        for (int i = 0; i < sampleCount; i++)
            mag[_tailLen + i] = MagLut[(rawIq[i * 2] << 8) | rawIq[i * 2 + 1]];

        int lastStart = totalSamples - 242;
        int hits = 0;
        int good = 0;
        int bad = 0;

        for (int j = 0; j < lastStart; j++)
        {
            // Mode-S 8 us preamble at 2.0 MSPS:
            // high: j+0, j+2, j+7, j+9; low: j+1, j+3, j+4, j+5, j+6, j+8, j+10..j+15
            int m0 = mag[j];
            int m1 = mag[j + 1];
            int m2 = mag[j + 2];
            int m3 = mag[j + 3];
            int m7 = mag[j + 7];
            int m8 = mag[j + 8];
            int m9 = mag[j + 9];

            if (!(m0 > m1 && m1 < m2 && m2 > m3 && m3 < m0 &&
                  m7 > mag[j + 6] && m7 > m8 && m8 < m9 && m9 > mag[j + 10]))
                continue;

            int highAvg = (m0 + m2 + m7 + m9) / 6;
            if (highAvg < 12) continue;

            if (mag[j + 4] >= highAvg || mag[j + 5] >= highAvg ||
                mag[j + 11] >= highAvg || mag[j + 12] >= highAvg ||
                mag[j + 13] >= highAvg || mag[j + 14] >= highAvg)
                continue;

            hits++;

            // Decode 112-bit extended squitter payload starting at j + 16
            Array.Clear(_frameBuf, 0, _frameBuf.Length);
            int bitPos = j + 16;
            for (int b = 0; b < 112; b++)
            {
                int a = mag[bitPos + b * 2];
                int c = mag[bitPos + b * 2 + 1];
                if (a > c)
                    _frameBuf[b >> 3] |= (byte)(1 << (7 - (b & 7)));
            }

            int df = (_frameBuf[0] >> 3) & 0x1F;
            if (df != 17 && df != 18) continue;

            uint crc = ComputeCrc24(_frameBuf, 14);
            if (crc != 0)
            {
                bad++;
                continue;
            }

            good++;
            DecodeExtendedSquitter(_frameBuf);
            j += 239; // skip past decoded frame
        }

        // Save last 250 samples for frame-boundary continuity
        int carrySamples = Math.Min(250, sampleCount);
        int srcOffset = (sampleCount - carrySamples) * 2;
        Array.Copy(rawIq, srcOffset, _tailCarry, 0, carrySamples * 2);
        _tailLen = carrySamples;

        if (hits > 0 || good > 0 || bad > 0)
        {
            lock (_lock)
            {
                _preambleHits += hits;
                _validFrames += good;
                _crcRejected += bad;
            }
        }
    }

    public static uint ComputeCrc24(byte[] msg, int lenBytes)
    {
        uint rem = 0;
        for (int i = 0; i < lenBytes; i++)
        {
            rem ^= (uint)msg[i] << 16;
            for (int bit = 0; bit < 8; bit++)
            {
                if ((rem & 0x800000u) != 0)
                    rem = (rem << 1) ^ ModeSPoly;
                else
                    rem <<= 1;
            }
        }
        return rem & 0xFFFFFFu;
    }

    private void DecodeExtendedSquitter(byte[] msg)
    {
        string icao = string.Format("{0:X2}{1:X2}{2:X2}", msg[1], msg[2], msg[3]);
        int tc = (msg[4] >> 3) & 0x1F;
        var now = DateTime.UtcNow;

        lock (_lock)
        {
            if (!_aircraft.TryGetValue(icao, out var ac))
            {
                ac = new AdsbAircraft { IcaoHex = icao };
                _aircraft[icao] = ac;
            }
            ac.Messages++;
            ac.LastSeenUtc = now;

            if (tc >= 1 && tc <= 4)
            {
                // Aircraft Identification / Callsign
                var chars = new char[8];
                chars[0] = Charset[(msg[5] >> 2) & 0x3F];
                chars[1] = Charset[((msg[5] & 0x03) << 4) | ((msg[6] >> 4) & 0x0F)];
                chars[2] = Charset[((msg[6] & 0x0F) << 2) | ((msg[7] >> 6) & 0x03)];
                chars[3] = Charset[msg[7] & 0x3F];
                chars[4] = Charset[(msg[8] >> 2) & 0x3F];
                chars[5] = Charset[((msg[8] & 0x03) << 4) | ((msg[9] >> 4) & 0x0F)];
                chars[6] = Charset[((msg[9] & 0x0F) << 2) | ((msg[10] >> 6) & 0x03)];
                chars[7] = Charset[msg[10] & 0x3F];
                ac.Callsign = new string(chars).Replace('_', ' ').Replace('#', ' ').Trim();
            }
            else if ((tc >= 9 && tc <= 18) || (tc >= 20 && tc <= 22))
            {
                // Airborne Position (Baro or GNSS)
                int altCode = ((msg[5] << 4) | (msg[6] >> 4)) & 0x0FFF;
                if (tc <= 18)
                {
                    bool qBit = (altCode & 0x10) != 0;
                    if (qBit)
                    {
                        int n = ((altCode >> 1) & 0x7F0) | (altCode & 0x0F);
                        ac.AltitudeFt = n * 25 - 1000;
                    }
                }
                else
                {
                    ac.AltitudeFt = altCode; // meters-ish GNSS fallback ignored unless baro
                }

                bool oddFlag = ((msg[6] >> 2) & 1) == 1;
                int latCpr = ((msg[6] & 0x03) << 15) | (msg[7] << 7) | (msg[8] >> 1);
                int lonCpr = ((msg[8] & 0x01) << 16) | (msg[9] << 8) | msg[10];

                if (oddFlag)
                {
                    ac.OddLatCpr = latCpr;
                    ac.OddLonCpr = lonCpr;
                    ac.OddTimeUtc = now;
                }
                else
                {
                    ac.EvenLatCpr = latCpr;
                    ac.EvenLonCpr = lonCpr;
                    ac.EvenTimeUtc = now;
                }

                bool decoded = false;
                double dLat = 0, dLon = 0;

                // Try global even/odd pairing if both arrived within 10 seconds
                if (ac.EvenTimeUtc != default && ac.OddTimeUtc != default &&
                    Math.Abs((ac.EvenTimeUtc - ac.OddTimeUtc).TotalSeconds) <= 10.0)
                {
                    decoded = DecodeCprGlobal(ac.EvenLatCpr, ac.EvenLonCpr, ac.OddLatCpr, ac.OddLonCpr, oddFlag, out dLat, out dLon);
                }

                // Fallback to local CPR around home lat/lon
                if (!decoded)
                {
                    double refLat = ac.Lat ?? _homeLat;
                    double refLon = ac.Lon ?? _homeLon;
                    decoded = DecodeCprLocal(latCpr, lonCpr, oddFlag, refLat, refLon, out dLat, out dLon);
                }

                if (decoded && dLat >= -90 && dLat <= 90 && dLon >= -180 && dLon <= 180)
                {
                    ac.Lat = dLat;
                    ac.Lon = dLon;
                    if (ac.Trail.Count == 0 ||
                        Math.Abs(ac.Trail[^1].Lat - dLat) > 0.002 ||
                        Math.Abs(ac.Trail[^1].Lon - dLon) > 0.002)
                    {
                        ac.Trail.Add((dLat, dLon));
                        if (ac.Trail.Count > 45) ac.Trail.RemoveAt(0);
                    }
                }
            }
            else if (tc == 19)
            {
                // Airborne Velocity
                int subtype = msg[4] & 0x07;
                if (subtype == 1 || subtype == 2)
                {
                    int ewDir = (msg[5] >> 2) & 1;
                    int ewVel = ((msg[5] & 0x03) << 8) | msg[6];
                    int nsDir = (msg[7] >> 7) & 1;
                    int nsVel = ((msg[7] & 0x7F) << 3) | ((msg[8] >> 5) & 0x07);
                    if (ewVel > 0 && nsVel > 0)
                    {
                        double vx = (ewVel - 1) * (ewDir == 1 ? -1.0 : 1.0);
                        double vy = (nsVel - 1) * (nsDir == 1 ? -1.0 : 1.0);
                        if (subtype == 2) { vx *= 4.0; vy *= 4.0; }
                        ac.SpeedKt = Math.Sqrt(vx * vx + vy * vy);
                        double hdg = Math.Atan2(vx, vy) * 180.0 / Math.PI;
                        ac.HeadingDeg = hdg < 0 ? hdg + 360.0 : hdg;
                    }
                    int vrSign = (msg[8] >> 3) & 1;
                    int vr = ((msg[8] & 0x07) << 6) | ((msg[9] >> 2) & 0x3F);
                    if (vr > 0)
                        ac.VerticalRateFpm = (vr - 1) * 64 * (vrSign == 1 ? -1 : 1);
                }
            }
        }
    }

    private static bool DecodeCprGlobal(int evenLat, int evenLon, int oddLat, int oddLon, bool useOdd, out double lat, out double lon)
    {
        const double dLat0 = 360.0 / 60.0;
        const double dLat1 = 360.0 / 59.0;
        const double inv = 1.0 / 131072.0;

        double rLat0 = evenLat * inv;
        double rLat1 = oddLat * inv;
        int j = (int)Math.Floor(59.0 * rLat0 - 60.0 * rLat1 + 0.5);

        double lat0 = dLat0 * (Mod(j, 60) + rLat0);
        double lat1 = dLat1 * (Mod(j, 59) + rLat1);
        if (lat0 >= 270.0) lat0 -= 360.0;
        if (lat1 >= 270.0) lat1 -= 360.0;

        int nl0 = CprNl(lat0);
        int nl1 = CprNl(lat1);
        if (nl0 != nl1)
        {
            lat = 0; lon = 0;
            return false;
        }

        lat = useOdd ? lat1 : lat0;
        int n = Math.Max(nl0 - (useOdd ? 1 : 0), 1);
        double dLon = 360.0 / n;
        double rLon = (useOdd ? oddLon : evenLon) * inv;
        int m = (int)Math.Floor(evenLon * inv * (nl0 - 1) - oddLon * inv * nl0 + 0.5);
        lon = dLon * (Mod(m, n) + rLon);
        if (lon >= 180.0) lon -= 360.0;
        return true;
    }

    private static bool DecodeCprLocal(int latCpr, int lonCpr, bool odd, double refLat, double refLon, out double lat, out double lon)
    {
        const double inv = 1.0 / 131072.0;
        double dLat = 360.0 / (odd ? 59.0 : 60.0);
        double rLat = latCpr * inv;
        double j = Math.Floor(refLat / dLat) + Math.Floor(0.5 + Mod(refLat, dLat) / dLat - rLat);
        lat = dLat * (j + rLat);

        int nl = Math.Max(CprNl(lat) - (odd ? 1 : 0), 1);
        double dLon = 360.0 / nl;
        double rLon = lonCpr * inv;
        double m = Math.Floor(refLon / dLon) + Math.Floor(0.5 + Mod(refLon, dLon) / dLon - rLon);
        lon = dLon * (m + rLon);
        if (lon >= 180.0) lon -= 360.0;
        return Math.Abs(lat - refLat) < 3.2 && Math.Abs(lon - refLon) < 3.5;
    }

    private static double Mod(double a, double b)
    {
        double r = a % b;
        return r < 0 ? r + b : r;
    }

    private static int CprNl(double lat)
    {
        double absLat = Math.Abs(lat);
        if (absLat >= 87.0) return 1;
        if (absLat == 0.0) return 59;
        double nz = 15.0;
        double a = 1.0 - Math.Cos(Math.PI / (2.0 * nz));
        double cosLat = Math.Cos(Math.PI * absLat / 180.0);
        double b = cosLat * cosLat;
        double v = 1.0 - a / b;
        if (v < -1.0 || v > 1.0) return 1;
        double nl = 2.0 * Math.PI / Math.Acos(v);
        return Math.Clamp((int)Math.Floor(nl), 1, 59);
    }

    public AdsbSnapshot GetSnapshot()
    {
        var cutoff = DateTime.UtcNow.AddSeconds(-120);
        lock (_lock)
        {
            var stale = _aircraft.Where(kv => kv.Value.LastSeenUtc < cutoff).Select(kv => kv.Key).ToList();
            foreach (var k in stale) _aircraft.Remove(k);

            var list = _aircraft.Values
                .OrderByDescending(a => a.LastSeenUtc)
                .Select(a =>
                {
                    var copy = new AdsbAircraft
                    {
                        IcaoHex = a.IcaoHex,
                        Callsign = a.Callsign,
                        AltitudeFt = a.AltitudeFt,
                        SpeedKt = a.SpeedKt,
                        HeadingDeg = a.HeadingDeg,
                        VerticalRateFpm = a.VerticalRateFpm,
                        Lat = a.Lat,
                        Lon = a.Lon,
                        Messages = a.Messages,
                        LastSeenUtc = a.LastSeenUtc
                    };
                    copy.Trail.AddRange(a.Trail);
                    return copy;
                })
                .ToList();

            return new AdsbSnapshot
            {
                IsActive = _isEnabled,
                PreambleHits = _preambleHits,
                ValidFrames = _validFrames,
                CrcRejected = _crcRejected,
                Aircraft = list
            };
        }
    }
}
