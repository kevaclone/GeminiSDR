import { CSharpProjectFile } from '../../types';

export const DATA_DECODER_SERVICE_FILES: CSharpProjectFile[] = [
  {
    path: 'Services/RdsDecoder.cs',
    title: 'Services/RdsDecoder.cs (IEC 62106 / RBDS 57 kHz FM-RDS Decoder)',
    category: 'source',
    description: 'High-performance lock-free-batch 57 kHz BPF + Costas loop + 3-stage LPF + IEC 62106 CRC-10 decoder (PI/PTY/PS/RT/TP/TA/CT).',
    content: `using System;

namespace RtlSdrStudio.Services;

public sealed class RdsSnapshot
{
    public bool PilotDetected { get; init; }
    public bool IsLocked { get; init; }
    public string PiCode { get; init; } = "----";
    public string ProgramService { get; init; } = string.Empty;
    public string RadioText { get; init; } = string.Empty;
    public string ProgramType { get; init; } = string.Empty;
    public bool TrafficProgram { get; init; }
    public bool TrafficAnnouncement { get; init; }
    public string ClockTimeUtc { get; init; } = string.Empty;
    public long ValidBlocks { get; init; }
    public long TotalBlocks { get; init; }
    public double SignalQualityPercent { get; init; }
}

/// <summary>
/// Real IEC 62106 / RBDS FM-RDS decoder operating on batched 192 kHz FM discriminator MPX samples.
///   - 19 kHz sharp biquad BPF (Q=18) for accurate stereo pilot detection
///   - 57 kHz sharp biquad BPF (Q=10) to reject L+R mono &amp; L-R stereo audio before mixing
///   - Fast phasor Costas loop (zero per-sample Math.Cos/Math.Sin!)
///   - 3-stage cascaded 2.4 kHz baseband LPF (18 dB/oct)
///   - Matched Manchester bi-phase integrator &amp; strict consecutive-block CRC-10 sync
///   - Batch-locked once per USB buffer instead of 192,000 locks/sec
/// </summary>
public sealed class RdsDecoder
{
    private const double SampleRate = 192_000.0;
    private const double PilotFreq = 19_000.0;
    private const double RdsSubcarrierFreq = 57_000.0;
    private const double BitRate = 1_187.5; // 57000 / 48
    private const double SamplesPerBit = SampleRate / BitRate; // ~161.6842

    // IEC 62106 Annex B offset words (match remainder of unshifted mod g(x)=0x5B9 division)
    private const ushort SynA = 0x0FC;
    private const ushort SynB = 0x198;
    private const ushort SynC = 0x168;
    private const ushort SynCPrime = 0x350;
    private const ushort SynD = 0x1B4;

    private static readonly string[] PtyNames =
    {
        "None", "News", "Current Affairs", "Information", "Sport", "Education",
        "Drama", "Culture", "Science", "Varied", "Pop Music", "Rock Music",
        "Easy Listening", "Light Classical", "Serious Classical", "Other Music",
        "Weather", "Finance", "Children's", "Social Affairs", "Religion",
        "Phone-In", "Travel", "Leisure", "Jazz Music", "Country Music",
        "National Music", "Oldies Music", "Folk Music", "Documentary",
        "Alarm Test", "Alarm"
    };

    private struct BiquadBpf
    {
        private readonly double _b0, _b2, _a1, _a2;
        private double _z1, _z2;

        public BiquadBpf(double fs, double f0, double q)
        {
            double w = 2.0 * Math.PI * f0 / fs;
            double sinW = Math.Sin(w);
            double cosW = Math.Cos(w);
            double alpha = sinW / (2.0 * q);
            double a0 = 1.0 + alpha;
            _b0 = alpha / a0;
            _b2 = -alpha / a0;
            _a1 = (-2.0 * cosW) / a0;
            _a2 = (1.0 - alpha) / a0;
            _z1 = 0;
            _z2 = 0;
        }

        public double Process(double x)
        {
            double y = _b0 * x + _z1;
            _z1 = -_a1 * y + _z2;
            _z2 = _b2 * x - _a2 * y;
            return y;
        }

        public void Reset()
        {
            _z1 = 0;
            _z2 = 0;
        }
    }

    private readonly object _lock = new();

    // Filters
    private BiquadBpf _pilotBpf = new(SampleRate, PilotFreq, 18.0);
    private BiquadBpf _rdsBpf = new(SampleRate, RdsSubcarrierFreq, 10.0);

    // 19 kHz pilot power tracker
    private double _pilotPow;
    private double _mpxPow;
    private bool _pilotDetected;

    // 57 kHz fast phasor Costas loop
    private double _subPhase;
    private double _subFreq = 2.0 * Math.PI * RdsSubcarrierFreq / SampleRate;
    private readonly double _subFreqBase = 2.0 * Math.PI * RdsSubcarrierFreq / SampleRate;
    private double _phasorRe = 1.0;
    private double _phasorIm;
    private double _stepRe = Math.Cos(2.0 * Math.PI * RdsSubcarrierFreq / SampleRate);
    private double _stepIm = Math.Sin(2.0 * Math.PI * RdsSubcarrierFreq / SampleRate);
    private int _stepRefresh;

    // 3-stage cascaded baseband LPF (~2.4 kHz cutoff at 192 kHz)
    private double _i1, _i2, _i3;
    private double _q1, _q2, _q3;
    private double _dcRds;

    // Bi-phase (Manchester) symbol integrator & clock tracker
    private double _bitPhase;
    private double _firstHalfSum;
    private double _secondHalfSum;
    private int _prevDiffSym;
    private int _prevBasebandSign;

    // Strict consecutive-block sync & 26-bit block framing
    private uint _shiftReg;
    private int _bitsSinceBlock;
    private int _lastCandBlock = -1;
    private int _bitsSinceCand;
    private bool _synced;
    private int _expectedBlock; // 0=A, 1=B, 2=C/C', 3=D
    private int _badBlocksRun;
    private readonly ushort[] _groupBlocks = new ushort[4];
    private readonly bool[] _groupValid = new bool[4];

    // Decoded station metadata
    private ushort _piCode;
    private bool _hasPi;
    private int _pty;
    private bool _tp;
    private bool _ta;
    private readonly char[] _psChars = new char[8];
    private readonly char[] _rtChars = new char[64];
    private int _rtAbFlag = -1;
    private string _clockTimeUtc = string.Empty;
    private long _validBlocks;
    private long _totalBlocks;
    private long _recentGood;
    private long _recentTotal;

    public RdsDecoder()
    {
        Reset();
    }

    public void Reset()
    {
        lock (_lock)
        {
            _pilotBpf.Reset();
            _rdsBpf.Reset();
            _pilotPow = 0;
            _mpxPow = 1e-6;
            _pilotDetected = false;

            _subPhase = 0;
            _subFreq = _subFreqBase;
            _phasorRe = 1.0;
            _phasorIm = 0.0;
            _stepRe = Math.Cos(_subFreqBase);
            _stepIm = Math.Sin(_subFreqBase);
            _stepRefresh = 0;

            _i1 = _i2 = _i3 = 0;
            _q1 = _q2 = _q3 = 0;
            _dcRds = 0;

            _bitPhase = 0;
            _firstHalfSum = 0;
            _secondHalfSum = 0;
            _prevDiffSym = 0;
            _prevBasebandSign = 0;

            _shiftReg = 0;
            _bitsSinceBlock = 0;
            _lastCandBlock = -1;
            _bitsSinceCand = 0;
            _synced = false;
            _expectedBlock = 0;
            _badBlocksRun = 0;
            Array.Clear(_groupValid, 0, _groupValid.Length);

            _piCode = 0;
            _hasPi = false;
            _pty = 0;
            _tp = false;
            _ta = false;
            Array.Fill(_psChars, ' ');
            Array.Fill(_rtChars, ' ');
            _rtAbFlag = -1;
            _clockTimeUtc = string.Empty;
            _validBlocks = 0;
            _totalBlocks = 0;
            _recentGood = 0;
            _recentTotal = 0;
        }
    }

    public void ProcessMpxBlock(float[] mpxSamples, int count)
    {
        if (count <= 0) return;

        // Lock ONCE per USB buffer (~60 Hz) instead of 192,000 locks/sec!
        lock (_lock)
        {
            const double lpfAlpha = 0.078;
            double maxFreqOff = 2.0 * Math.PI * 18.0 / SampleRate;
            double halfBit = SamplesPerBit * 0.5;

            for (int n = 0; n < count; n++)
            {
                double mpx = mpxSamples[n];

                // 1. Sharp 19 kHz pilot tone energy ratio (zero trig calls!)
                double p = _pilotBpf.Process(mpx);
                _pilotPow += (p * p - _pilotPow) * 0.0012;
                _mpxPow += (mpx * mpx - _mpxPow) * 0.0005;

                // 2. Sharp 57 kHz BPF rejects L+R mono and L-R stereo before mixing
                double rdsRf = _rdsBpf.Process(mpx);

                // Advance fast phasor oscillator
                double nr = _phasorRe * _stepRe - _phasorIm * _stepIm;
                double ni = _phasorRe * _stepIm + _phasorIm * _stepRe;
                _phasorRe = nr;
                _phasorIm = ni;

                double mixI = rdsRf * nr * 2.0;
                double mixQ = -rdsRf * ni * 2.0;

                // 3-stage cascaded baseband LPF (~2.4 kHz, 18 dB/oct)
                _i1 += (mixI - _i1) * lpfAlpha;
                _i2 += (_i1 - _i2) * lpfAlpha;
                _i3 += (_i2 - _i3) * lpfAlpha;

                _q1 += (mixQ - _q1) * lpfAlpha;
                _q2 += (_q1 - _q2) * lpfAlpha;
                _q3 += (_q2 - _q3) * lpfAlpha;

                // Costas phase & frequency tracking (updated every 8 samples for ultra-low CPU)
                if ((++_stepRefresh & 7) == 0)
                {
                    double norm = _i3 * _i3 + _q3 * _q3 + 1e-6;
                    double phaseErr = Math.Clamp((_i3 * _q3) / norm, -1.0, 1.0);
                    _subFreq = Math.Clamp(_subFreq + phaseErr * 0.000004, _subFreqBase - maxFreqOff, _subFreqBase + maxFreqOff);
                    // Rotate phasor slightly to track phase without re-calling cos/sin every sample
                    double corr = phaseErr * 0.018;
                    double cr = _phasorRe - _phasorIm * corr;
                    double ci = _phasorIm + _phasorRe * corr;
                    double magInv = 1.0 / Math.Sqrt(cr * cr + ci * ci + 1e-12);
                    _phasorRe = cr * magInv;
                    _phasorIm = ci * magInv;

                    if ((_stepRefresh & 63) == 0)
                    {
                        _stepRe = Math.Cos(_subFreq);
                        _stepIm = Math.Sin(_subFreq);
                    }
                }

                double bb = _i3 - _dcRds;
                _dcRds += (_i3 - _dcRds) * 0.0006;

                // 3. Soft zero-crossing symbol clock alignment toward half-bit boundaries
                int curSign = bb >= 0 ? 1 : -1;
                if (curSign != _prevBasebandSign)
                {
                    _prevBasebandSign = curSign;
                    double modHalf = _bitPhase % halfBit;
                    if (modHalf > halfBit * 0.5)
                        _bitPhase += (halfBit - modHalf) * 0.035;
                    else
                        _bitPhase -= modHalf * 0.035;
                }

                // 4. Matched Manchester bi-phase integration
                if (_bitPhase < halfBit)
                    _firstHalfSum += bb;
                else
                    _secondHalfSum += bb;

                _bitPhase += 1.0;
                if (_bitPhase >= SamplesPerBit)
                {
                    _bitPhase -= SamplesPerBit;
                    double symVal = _firstHalfSum - _secondHalfSum;
                    _firstHalfSum = 0;
                    _secondHalfSum = 0;

                    int rawSym = symVal >= 0 ? 1 : 0;
                    int diffBit = rawSym ^ _prevDiffSym;
                    _prevDiffSym = rawSym;
                    PushBit(diffBit);
                }
            }

            _pilotDetected = _pilotPow > _mpxPow * 0.0022 && _mpxPow > 1e-5;
            _subPhase = Math.Atan2(_phasorIm, _phasorRe);
        }
    }

    private void PushBit(int bit)
    {
        _shiftReg = ((_shiftReg << 1) | (uint)(bit & 1)) & 0x03FFFFFFu;
        _bitsSinceBlock++;
        _bitsSinceCand++;

        if (!_synced)
        {
            int found = MatchSyndrome(CalcSyndrome(_shiftReg));
            if (found >= 0)
            {
                // Strict IEC 62106 lock: require 2 consecutive blocks spaced EXACTLY 26 bits apart
                if (_lastCandBlock >= 0 && _bitsSinceCand == 26 && found == ((_lastCandBlock + 1) & 3))
                {
                    _synced = true;
                    _bitsSinceBlock = 0;
                    _badBlocksRun = 0;
                    _expectedBlock = (found + 1) & 3;
                    AcceptBlock(found, (ushort)(_shiftReg >> 10));
                    _lastCandBlock = -1;
                }
                else
                {
                    _lastCandBlock = found;
                    _bitsSinceCand = 0;
                    AcceptBlockCandidate(found, (ushort)(_shiftReg >> 10));
                }
            }
            else if (_bitsSinceCand > 26)
            {
                _lastCandBlock = -1;
            }
            return;
        }

        if (_bitsSinceBlock < 26) return;
        _bitsSinceBlock = 0;

        _totalBlocks++;
        _recentTotal++;
        ushort syn = CalcSyndrome(_shiftReg);
        bool ok = (_expectedBlock == 0 && syn == SynA) ||
                  (_expectedBlock == 1 && syn == SynB) ||
                  (_expectedBlock == 2 && (syn == SynC || syn == SynCPrime)) ||
                  (_expectedBlock == 3 && syn == SynD);

        if (ok)
        {
            _validBlocks++;
            _recentGood++;
            _badBlocksRun = 0;
            AcceptBlock(_expectedBlock, (ushort)(_shiftReg >> 10));
        }
        else
        {
            _groupValid[_expectedBlock] = false;
            _badBlocksRun++;
            if (_badBlocksRun >= 20)
            {
                _synced = false;
                _lastCandBlock = -1;
                _badBlocksRun = 0;
                Array.Clear(_groupValid, 0, _groupValid.Length);
            }
        }

        _expectedBlock = (_expectedBlock + 1) & 3;
        if (_recentTotal > 200)
        {
            _recentGood /= 2;
            _recentTotal /= 2;
        }
    }

    private void AcceptBlockCandidate(int idx, ushort data)
    {
        _groupBlocks[idx] = data;
        _groupValid[idx] = true;
    }

    private void AcceptBlock(int idx, ushort data)
    {
        _groupBlocks[idx] = data;
        _groupValid[idx] = true;

        if (idx == 0)
        {
            if (!_hasPi || _piCode != data)
            {
                if (_hasPi && _piCode != data)
                {
                    Array.Fill(_psChars, ' ');
                    Array.Fill(_rtChars, ' ');
                    _rtAbFlag = -1;
                    _clockTimeUtc = string.Empty;
                }
                _piCode = data;
                _hasPi = true;
            }
        }

        if (idx == 3 && _groupValid[1])
            DecodeGroup();
    }

    private void DecodeGroup()
    {
        ushort b = _groupBlocks[1];
        int groupType = (b >> 12) & 0xF;
        bool versionB = ((b >> 11) & 1) == 1;
        _tp = ((b >> 10) & 1) == 1;
        _pty = (b >> 5) & 0x1F;

        if (groupType == 0 && _groupValid[3])
        {
            _ta = ((b >> 4) & 1) == 1;
            int addr = (b & 0x3) * 2;
            _psChars[addr] = CleanRdsChar((_groupBlocks[3] >> 8) & 0xFF);
            _psChars[addr + 1] = CleanRdsChar(_groupBlocks[3] & 0xFF);
        }
        else if (groupType == 2 && !versionB && _groupValid[2] && _groupValid[3])
        {
            int ab = (b >> 4) & 1;
            if (_rtAbFlag != -1 && _rtAbFlag != ab)
                Array.Fill(_rtChars, ' ');
            _rtAbFlag = ab;

            int addr = (b & 0xF) * 4;
            _rtChars[addr] = CleanRdsChar((_groupBlocks[2] >> 8) & 0xFF);
            _rtChars[addr + 1] = CleanRdsChar(_groupBlocks[2] & 0xFF);
            _rtChars[addr + 2] = CleanRdsChar((_groupBlocks[3] >> 8) & 0xFF);
            _rtChars[addr + 3] = CleanRdsChar(_groupBlocks[3] & 0xFF);
        }
        else if (groupType == 2 && versionB && _groupValid[3])
        {
            int ab = (b >> 4) & 1;
            if (_rtAbFlag != -1 && _rtAbFlag != ab)
                Array.Fill(_rtChars, ' ');
            _rtAbFlag = ab;

            int addr = (b & 0xF) * 2;
            _rtChars[addr] = CleanRdsChar((_groupBlocks[3] >> 8) & 0xFF);
            _rtChars[addr + 1] = CleanRdsChar(_groupBlocks[3] & 0xFF);
        }
        else if (groupType == 4 && !versionB && _groupValid[2] && _groupValid[3])
        {
            int mjd = ((b & 0x3) << 15) | (_groupBlocks[2] >> 1);
            int hour = ((_groupBlocks[2] & 1) << 4) | ((_groupBlocks[3] >> 12) & 0xF);
            int minute = (_groupBlocks[3] >> 6) & 0x3F;
            if (mjd >= 50000 && hour < 24 && minute < 60)
                _clockTimeUtc = string.Format("{0:D2}:{1:D2} UTC", hour, minute);
        }
    }

    private static char CleanRdsChar(int v)
    {
        if (v == 0x0D) return ' ';
        if (v >= 0x20 && v <= 0x7E) return (char)v;
        return ' ';
    }

    private static int MatchSyndrome(ushort syn) => syn switch
    {
        SynA => 0,
        SynB => 1,
        SynC or SynCPrime => 2,
        SynD => 3,
        _ => -1
    };

    public static ushort CalcSyndrome(uint block26)
    {
        uint reg = 0;
        for (int i = 25; i >= 0; i--)
        {
            uint msb = (reg >> 9) & 1u;
            reg = ((reg << 1) | ((block26 >> i) & 1u)) & 0x3FFu;
            if (msb != 0) reg ^= 0x1B9u;
        }
        return (ushort)reg;
    }

    public RdsSnapshot GetSnapshot()
    {
        lock (_lock)
        {
            var ps = new string(_psChars).TrimEnd();
            var rt = new string(_rtChars).Trim();
            double qual = _recentTotal > 0 ? Math.Clamp(_recentGood * 100.0 / _recentTotal, 0, 100) : 0;
            return new RdsSnapshot
            {
                PilotDetected = _pilotDetected,
                IsLocked = _synced && _hasPi,
                PiCode = _hasPi ? _piCode.ToString("X4") : "----",
                ProgramService = ps,
                RadioText = rt,
                ProgramType = _hasPi ? PtyNames[_pty] : string.Empty,
                TrafficProgram = _tp,
                TrafficAnnouncement = _ta,
                ClockTimeUtc = _clockTimeUtc,
                ValidBlocks = _validBlocks,
                TotalBlocks = _totalBlocks,
                SignalQualityPercent = qual
            };
        }
    }
}
`,
  },
  {
    path: 'Services/AdsbDecoder.cs',
    title: 'Services/AdsbDecoder.cs (1090 MHz Mode-S DF17/DF18 + CPR Decoder)',
    category: 'source',
    description: 'Real 1090 MHz ADS-B decoder: 8 us preamble detection, Manchester PPM, ICAO CRC-24 (0xFFF409), callsigns, baro/GNSS alt, CPR lat/lon, and velocity.',
    content: `using System;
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
`,
  },
  {
    path: 'Services/AisDecoder.cs',
    title: 'Services/AisDecoder.cs (Dual-Channel 161.975 / 162.025 MHz Marine AIS Decoder)',
    category: 'source',
    description: 'Real dual-channel 9600 bps GMSK demodulator, NRZI, HDLC 0x7E bit-unstuffing, CRC-16/X-25 (0x8408), and ITU-R M.1371 Msg 1/2/3/4/5/18/19/21/24 parser.',
    content: `using System;
using System.Collections.Generic;
using System.Linq;

namespace RtlSdrStudio.Services;

public sealed class AisVessel
{
    public uint Mmsi { get; init; }
    public string Name { get; set; } = string.Empty;
    public string Callsign { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public int ShipType { get; set; }
    public string ShipTypeName { get; set; } = "Unknown";
    public double? Lat { get; set; }
    public double? Lon { get; set; }
    public double? SogKt { get; set; }
    public double? CogDeg { get; set; }
    public int? HeadingDeg { get; set; }
    public string LastChannel { get; set; } = "A";
    public long Messages { get; set; }
    public DateTime LastSeenUtc { get; set; } = DateTime.UtcNow;
    public List<(double Lat, double Lon)> Trail { get; } = new();
}

public sealed class AisSnapshot
{
    public bool IsActive { get; init; }
    public bool ChannelsInSpan { get; init; }
    public long BurstsA { get; init; }
    public long BurstsB { get; init; }
    public double PeakSnrDbA { get; init; }
    public double PeakSnrDbB { get; init; }
    public double LastBurstMsA { get; init; }
    public double LastBurstMsB { get; init; }
    public double LastBurstOffHzA { get; init; }
    public double LastBurstOffHzB { get; init; }
    public long HdlcFlags { get; init; }
    public long ValidFramesA { get; init; }
    public long ValidFramesB { get; init; }
    public long CrcRejected { get; init; }
    public List<AisVessel> Vessels { get; init; } = new();
}

/// <summary>
/// Real dual-channel Marine AIS decoder (161.975 MHz Ch A &amp; 162.025 MHz Ch B).
/// Uses fast complex phasor NCO rotators, 4th-order Butterworth 8.0 kHz channel LPF,
/// 5-sample (1-bit) boxcar matched filter, 15 parallel DC-offset slicer banks (-7..+7 kHz, +/-43 ppm),
/// 5 parallel polyphase timing lanes at 48 kHz (decodes down to ~8-10 dB in-channel SNR),
/// NRZI decoding, HDLC 0x7E bit-unstuffing, CRC-16/X-25 (0x8408), and ITU-R M.1371 parsing.
/// </summary>
public sealed class AisDecoder
{
    public const long CenterFreqHz = 162_000_000L;
    public const long ChannelAFreqHz = 161_975_000L;
    public const long ChannelBFreqHz = 162_025_000L;

    private const double DecimRate = 48_000.0; // exact 5 samples/bit at 9600 bps
    private const double BaudRate = 9_600.0;
    private const double SamplesPerBit = DecimRate / BaudRate; // 5.0
    private const string AisSixBitChars = "@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\\\]^_ !\\"#$%&'()*+,-./0123456789:;<=>?";

    private struct BiquadLpf
    {
        private readonly float _b0, _b1, _b2, _a1, _a2;
        private float _z1, _z2;

        public BiquadLpf(double fs, double fc, double q)
        {
            double w = 2.0 * Math.PI * fc / fs;
            double sinW = Math.Sin(w);
            double cosW = Math.Cos(w);
            double alpha = sinW / (2.0 * q);
            double a0 = 1.0 + alpha;
            _b0 = (float)((1.0 - cosW) * 0.5 / a0);
            _b1 = (float)((1.0 - cosW) / a0);
            _b2 = (float)((1.0 - cosW) * 0.5 / a0);
            _a1 = (float)((-2.0 * cosW) / a0);
            _a2 = (float)((1.0 - alpha) / a0);
            _z1 = 0f;
            _z2 = 0f;
        }

        public float Process(float x)
        {
            float y = _b0 * x + _z1;
            _z1 = _b1 * x - _a1 * y + _z2;
            _z2 = _b2 * x - _a2 * y;
            return y;
        }

        public void Reset()
        {
            _z1 = 0f;
            _z2 = 0f;
        }
    }

    private sealed class HdlcLane
    {
        public int PrevNrziLevel;
        public int FlagShift;
        public bool InFrame;
        public int OnesRun;
        public int BitLen;
        public readonly byte[] Bits = new byte[512];

        public void Reset()
        {
            PrevNrziLevel = 0;
            FlagShift = 0;
            InFrame = false;
            OnesRun = 0;
            BitLen = 0;
        }
    }

    private sealed class ChannelDemod
    {
        private const int MatchedLen = 5; // exact 1-bit boxcar matched filter @ 48 kHz (9600 bps)
        private const int OffsetBankCount = 15; // -7 kHz .. +7 kHz step 1 kHz (+/-43 ppm)
        private const int CenterBankIdx = 7;
        private static readonly float[] DcThresholds = BuildDcThresholds();
        public readonly string Label;

        private static float[] BuildDcThresholds()
        {
            const float radPerHz = (float)(2.0 * Math.PI / DecimRate);
            var arr = new float[OffsetBankCount];
            for (int i = 0; i < OffsetBankCount; i++)
                arr[i] = (i - CenterBankIdx) * 1000f * radPerHz;
            return arr;
        }

        private double _cachedOffsetHz = double.NaN;
        private double _cachedRate;
        private double _stepRe = 1.0;
        private double _stepIm;
        private double _rotRe = 1.0;
        private double _rotIm;
        private int _renormCounter;

        private double _decimAccum;
        private float _accI;
        private float _accQ;
        private int _accCount;

        // 4th-order Butterworth 8.0 kHz channel LPF @ 48 kHz (crushes noise & +/-25 kHz blockers)
        private BiquadLpf _biI1 = new(DecimRate, 8000.0, 0.5411961);
        private BiquadLpf _biQ1 = new(DecimRate, 8000.0, 0.5411961);
        private BiquadLpf _biI2 = new(DecimRate, 8000.0, 1.3065630);
        private BiquadLpf _biQ2 = new(DecimRate, 8000.0, 1.3065630);

        private float _prevI;
        private float _prevQ;
        private readonly float[] _fmBox = new float[MatchedLen];
        private int _fmBoxIdx;
        private float _fmBoxSum;

        // Burst power / noise floor / duration / carrier-offset diagnostics
        private int _warmupCount;
        private float _noiseFloor;
        private float _pwrAvg;
        private bool _inBurst;
        private int _burstTrig;
        private int _burstHold;
        private int _burstActiveSamples;
        private int _burstTotalSamples;
        private double _burstFmSum;

        // 15 offset banks x 5 polyphase timing lanes (exact 5 samples/bit at 48 kHz)
        private readonly HdlcLane[][] _bankLanes = BuildLanes();
        private long _sampleIdx;
        private int _lastValidSig = -1;
        private long _lastValidSample = -999_999;

        private static HdlcLane[][] BuildLanes()
        {
            var bank = new HdlcLane[OffsetBankCount][];
            for (int d = 0; d < OffsetBankCount; d++)
            {
                bank[d] = new HdlcLane[5];
                for (int p = 0; p < 5; p++) bank[d][p] = new HdlcLane();
            }
            return bank;
        }

        public long Bursts;
        public double PeakSnrDb;
        public double LastBurstMs;
        public double LastBurstOffHz;
        public long HdlcFlags;
        public long ValidFrames;
        public long CrcRejected;

        public ChannelDemod(string label) { Label = label; }

        public void Reset()
        {
            _rotRe = 1.0; _rotIm = 0.0; _renormCounter = 0;
            _decimAccum = 0;
            _accI = 0; _accQ = 0; _accCount = 0;
            _biI1.Reset(); _biQ1.Reset(); _biI2.Reset(); _biQ2.Reset();
            _prevI = 0; _prevQ = 0;
            Array.Clear(_fmBox, 0, _fmBox.Length);
            _fmBoxIdx = 0; _fmBoxSum = 0f;
            _warmupCount = 0; _noiseFloor = 0f; _pwrAvg = 0f; _inBurst = false; _burstTrig = 0; _burstHold = 0;
            _burstActiveSamples = 0; _burstTotalSamples = 0; _burstFmSum = 0;
            for (int d = 0; d < OffsetBankCount; d++)
                for (int p = 0; p < 5; p++) _bankLanes[d][p].Reset();
            _sampleIdx = 0;
            _lastValidSig = -1;
            _lastValidSample = -999_999;
        }

        public void Process(byte[] rawIq, int sampleCount, double offsetHz, double sampleRate, Func<string, byte[], int, bool> onFrame)
        {
            if (double.IsNaN(_cachedOffsetHz) || Math.Abs(offsetHz - _cachedOffsetHz) > 0.5 || Math.Abs(sampleRate - _cachedRate) > 0.5)
            {
                _cachedOffsetHz = offsetHz;
                _cachedRate = sampleRate;
                double phaseStep = -2.0 * Math.PI * offsetHz / sampleRate;
                _stepRe = Math.Cos(phaseStep);
                _stepIm = Math.Sin(phaseStep);
            }

            double rateRatio = DecimRate / sampleRate;
            double rotRe = _rotRe, rotIm = _rotIm;
            double stepRe = _stepRe, stepIm = _stepIm;

            for (int i = 0; i < sampleCount; i++)
            {
                float ri = (rawIq[i * 2] - 127.5f) * (1f / 127.5f);
                float rq = (rawIq[i * 2 + 1] - 127.5f) * (1f / 127.5f);

                // Fast complex phasor rotator (zero Math.Cos/Math.Sin per sample)
                double nr = rotRe * stepRe - rotIm * stepIm;
                double ni = rotRe * stepIm + rotIm * stepRe;
                rotRe = nr;
                rotIm = ni;

                if ((++_renormCounter & 1023) == 0)
                {
                    double invMag = 1.0 / Math.Sqrt(rotRe * rotRe + rotIm * rotIm);
                    rotRe *= invMag;
                    rotIm *= invMag;
                }

                _accI += (float)(ri * rotRe - rq * rotIm);
                _accQ += (float)(ri * rotIm + rq * rotRe);
                _accCount++;
                _decimAccum += rateRatio;

                if (_decimAccum < 1.0) continue;
                _decimAccum -= 1.0;

                float inv = _accCount > 0 ? 1f / _accCount : 1f;
                float rawSi = _accI * inv;
                float rawSq = _accQ * inv;
                _accI = 0; _accQ = 0; _accCount = 0;

                float si = _biI2.Process(_biI1.Process(rawSi));
                float sq = _biQ2.Process(_biQ1.Process(rawSq));

                // Quadrature FM discriminator
                float re = si * _prevI + sq * _prevQ;
                float im = sq * _prevI - si * _prevQ;
                _prevI = si;
                _prevQ = sq;
                float fm = MathF.Atan2(im, re);

                // Two-speed noise floor tracker + 180 ms anti-lockout watchdog (never freezes on gain changes)
                float pwr = si * si + sq * sq;
                _pwrAvg += (pwr - _pwrAvg) * 0.08f;
                if (_warmupCount < 200)
                {
                    if (pwr > 1e-8f)
                    {
                        _noiseFloor = (_noiseFloor * _warmupCount + pwr) / (_warmupCount + 1);
                        _warmupCount++;
                    }
                }
                else
                {
                    float trackRate = _inBurst ? 0.00015f : 0.002f;
                    _noiseFloor += (pwr - _noiseFloor) * trackRate;

                    float snrLin = _pwrAvg / (_noiseFloor + 1e-8f);
                    if (snrLin > 4.5f) // ~6.5 dB smoothed burst over noise floor
                    {
                        if (_burstTrig < 6) _burstTrig++;
                        if (_burstTrig >= 6)
                        {
                            double snrDb = 10.0 * Math.Log10(snrLin);
                            if (snrDb > PeakSnrDb) PeakSnrDb = snrDb;
                            _burstHold = 40;
                            if (!_inBurst)
                            {
                                _inBurst = true;
                                Bursts++;
                                _burstActiveSamples = 0;
                                _burstTotalSamples = 0;
                                _burstFmSum = 0;
                            }
                        }
                    }
                    else
                    {
                        _burstTrig = 0;
                        if (_burstHold > 0)
                        {
                            _burstHold--;
                            if (_burstHold == 0)
                            {
                                if (_burstActiveSamples >= 12)
                                {
                                    double burstMs = (_burstActiveSamples + 6) * 1000.0 / DecimRate;
                                    // Keep the longest burst seen so 1 ms glitches never hide a real 26 ms AIS packet
                                    if (burstMs >= LastBurstMs)
                                    {
                                        LastBurstMs = burstMs;
                                        LastBurstOffHz = (_burstFmSum / _burstActiveSamples) * (DecimRate / (2.0 * Math.PI));
                                    }
                                }
                                _inBurst = false;
                                _burstTotalSamples = 0;
                            }
                        }
                    }

                    if (_inBurst)
                    {
                        _burstTotalSamples++;
                        if (snrLin > 3.5f)
                        {
                            _burstActiveSamples++;
                            _burstFmSum += fm;
                        }
                        // Safety watchdog: longest AIS 5-slot frame is ~133 ms; if stuck > 180 ms, re-level noise floor
                        if (_burstTotalSamples > 8640)
                        {
                            _noiseFloor = _pwrAvg;
                            _inBurst = false;
                            _burstHold = 0;
                            _burstTrig = 0;
                            _burstTotalSamples = 0;
                        }
                    }
                }

                // Exact 5-sample (1-bit) boxcar matched filter eliminates high-frequency FM noise
                _fmBoxSum -= _fmBox[_fmBoxIdx];
                _fmBox[_fmBoxIdx] = fm;
                _fmBoxSum += fm;
                if (++_fmBoxIdx >= MatchedLen) _fmBoxIdx = 0;
                float fmf = _fmBoxSum * (1f / MatchedLen);

                // Feed all 15 DC-offset slicer banks (-7..+7 kHz) on the active polyphase timing lane
                int phaseIdx = (int)(_sampleIdx % 5);
                _sampleIdx++;

                for (int d = 0; d < OffsetBankCount; d++)
                {
                    var lane = _bankLanes[d][phaseIdx];
                    int nrziLevel = fmf >= DcThresholds[d] ? 1 : 0;
                    int bit = (nrziLevel == lane.PrevNrziLevel) ? 1 : 0; // transition = 0, same = 1
                    lane.PrevNrziLevel = nrziLevel;

                    PushHdlcBit(lane, bit, countStats: d == CenterBankIdx, onFrame);
                }
            }

            _rotRe = rotRe;
            _rotIm = rotIm;
        }

        private void PushHdlcBit(HdlcLane lane, int bit, bool countStats, Func<string, byte[], int, bool> onFrame)
        {
            lane.FlagShift = ((lane.FlagShift << 1) | (bit & 1)) & 0xFF;

            if (lane.FlagShift == 0x7E) // HDLC flag 01111110
            {
                if (countStats && _inBurst) HdlcFlags++;
                if (lane.InFrame && lane.BitLen >= 160) // min AIS frame with 16-bit CRC
                {
                    int payloadBits = lane.BitLen - 7; // remove trailing 0111111 already pushed
                    if (payloadBits >= 120)
                    {
                        int byteCount = payloadBits / 8;
                        var frame = new byte[byteCount];
                        for (int b = 0; b < byteCount * 8; b++)
                        {
                            // HDLC transmits LSB first within each byte
                            if (lane.Bits[b] != 0)
                                frame[b >> 3] |= (byte)(1 << (b & 7));
                        }

                        if (CheckCrc16X25(frame, byteCount))
                        {
                            int sig = (byteCount << 16) | (frame[byteCount - 2] << 8) | frame[byteCount - 1];
                            // Deduplicate identical frames decoded by adjacent banks/polyphase lanes
                            if (sig != _lastValidSig || _sampleIdx - _lastValidSample > 5760)
                            {
                                if (onFrame(Label, frame, byteCount - 2))
                                {
                                    _lastValidSig = sig;
                                    _lastValidSample = _sampleIdx;
                                    ValidFrames++;
                                }
                                else if (countStats && _inBurst)
                                {
                                    CrcRejected++;
                                }
                            }
                        }
                        else if (countStats && _inBurst)
                        {
                            CrcRejected++;
                        }
                    }
                }
                lane.InFrame = true;
                lane.BitLen = 0;
                lane.OnesRun = 0;
                return;
            }

            if (!lane.InFrame) return;

            if (bit == 1)
            {
                lane.OnesRun++;
                if (lane.OnesRun >= 7) // HDLC abort
                {
                    lane.InFrame = false;
                    lane.BitLen = 0;
                    lane.OnesRun = 0;
                    return;
                }
            }
            else
            {
                if (lane.OnesRun == 5)
                {
                    // Drop stuffed zero bit
                    lane.OnesRun = 0;
                    return;
                }
                lane.OnesRun = 0;
            }

            if (lane.BitLen < lane.Bits.Length)
                lane.Bits[lane.BitLen++] = (byte)bit;
            else
            {
                lane.InFrame = false;
                lane.BitLen = 0;
            }
        }
    }

    private readonly object _lock = new();
    private readonly ChannelDemod _chA = new("A");
    private readonly ChannelDemod _chB = new("B");
    private readonly Dictionary<uint, AisVessel> _vessels = new();
    private volatile bool _isEnabled;
    private volatile bool _channelsInSpan;

    public bool IsEnabled
    {
        get => _isEnabled;
        set
        {
            _isEnabled = value;
            if (value) { _chA.Reset(); _chB.Reset(); }
        }
    }

    public void ClearVessels()
    {
        lock (_lock)
        {
            _vessels.Clear();
            _chA.Bursts = 0;
            _chA.PeakSnrDb = 0;
            _chA.LastBurstMs = 0;
            _chA.LastBurstOffHz = 0;
            _chA.HdlcFlags = 0;
            _chA.ValidFrames = 0;
            _chA.CrcRejected = 0;
            _chB.Bursts = 0;
            _chB.PeakSnrDb = 0;
            _chB.LastBurstMs = 0;
            _chB.LastBurstOffHz = 0;
            _chB.HdlcFlags = 0;
            _chB.ValidFrames = 0;
            _chB.CrcRejected = 0;
        }
    }

    public void ProcessRawIq(byte[] rawIq, int sampleCount, long centerFreqHz, int sampleRateHz)
    {
        if (!_isEnabled || sampleCount < 64 || sampleRateHz < 96_000) return;

        double halfSpan = sampleRateHz * 0.48;
        double offA = ChannelAFreqHz - centerFreqHz;
        double offB = ChannelBFreqHz - centerFreqHz;
        bool inA = Math.Abs(offA) <= halfSpan;
        bool inB = Math.Abs(offB) <= halfSpan;
        _channelsInSpan = inA || inB;

        if (inA) _chA.Process(rawIq, sampleCount, offA, sampleRateHz, DecodeAisFrame);
        if (inB) _chB.Process(rawIq, sampleCount, offB, sampleRateHz, DecodeAisFrame);
    }

    public static bool CheckCrc16X25(byte[] frame, int len)
    {
        if (len < 3) return false;
        ushort crc = 0xFFFF;
        for (int i = 0; i < len; i++)
        {
            crc ^= frame[i];
            for (int b = 0; b < 8; b++)
            {
                if ((crc & 1) != 0) crc = (ushort)((crc >> 1) ^ 0x8408);
                else crc >>= 1;
            }
        }
        return crc == 0xF0B8;
    }

    private static bool IsValidLatLon(double lat, double lon) =>
        (lat >= -90.0 && lat <= 90.0 && lon >= -180.0 && lon <= 180.0) ||
        Math.Abs(lat - 91.0) < 0.01 || Math.Abs(lon - 181.0) < 0.01;

    private bool DecodeAisFrame(string channel, byte[] frame, int payloadBytes)
    {
        if (payloadBytes < 20) return false;
        int totalBits = payloadBytes * 8;
        int msgType = (int)GetBitsMsb(frame, 0, 6);
        uint mmsi = GetBitsMsb(frame, 8, 30);

        // Strict ITU-R M.1371 message-type + length + MMSI validation eliminates random 16-bit CRC collisions
        bool validLen = msgType switch
        {
            1 or 2 or 3 or 4 or 18 => totalBits >= 168 && totalBits <= 176,
            5 => totalBits >= 424 && totalBits <= 432,
            19 => totalBits >= 312 && totalBits <= 320,
            21 => totalBits >= 272 && totalBits <= 368,
            24 => totalBits >= 160 && totalBits <= 176,
            _ => false
        };
        if (!validLen) return false;
        if (mmsi > 999_999_999u || (msgType != 4 && mmsi < 100_000_000u) || (msgType == 4 && mmsi < 1_000_000u))
            return false;

        // Pre-validate coordinates before inserting into vessel table
        if (msgType == 1 || msgType == 2 || msgType == 3)
        {
            double lon = GetSignedBits(frame, 61, 28) / 600_000.0;
            double lat = GetSignedBits(frame, 89, 27) / 600_000.0;
            if (!IsValidLatLon(lat, lon)) return false;
        }
        else if (msgType == 4)
        {
            double lon = GetSignedBits(frame, 79, 28) / 600_000.0;
            double lat = GetSignedBits(frame, 107, 27) / 600_000.0;
            if (!IsValidLatLon(lat, lon)) return false;
        }
        else if (msgType == 18 || msgType == 19)
        {
            double lon = GetSignedBits(frame, 57, 28) / 600_000.0;
            double lat = GetSignedBits(frame, 85, 27) / 600_000.0;
            if (!IsValidLatLon(lat, lon)) return false;
        }
        else if (msgType == 21)
        {
            double lon = GetSignedBits(frame, 164, 28) / 600_000.0;
            double lat = GetSignedBits(frame, 192, 27) / 600_000.0;
            if (!IsValidLatLon(lat, lon)) return false;
        }

        var now = DateTime.UtcNow;
        lock (_lock)
        {
            if (!_vessels.TryGetValue(mmsi, out var v))
            {
                v = new AisVessel { Mmsi = mmsi };
                _vessels[mmsi] = v;
            }
            v.Messages++;
            v.LastChannel = channel;
            v.LastSeenUtc = now;

            if (msgType == 1 || msgType == 2 || msgType == 3)
            {
                double sog = GetBitsMsb(frame, 50, 10) / 10.0;
                int lonRaw = GetSignedBits(frame, 61, 28);
                int latRaw = GetSignedBits(frame, 89, 27);
                double cog = GetBitsMsb(frame, 116, 12) / 10.0;
                int hdg = (int)GetBitsMsb(frame, 128, 9);

                if (sog < 102.2) v.SogKt = sog;
                if (cog < 360.0) v.CogDeg = cog;
                if (hdg < 360) v.HeadingDeg = hdg;
                UpdatePosition(v, latRaw / 600_000.0, lonRaw / 600_000.0);
            }
            else if (msgType == 4)
            {
                int lonRaw = GetSignedBits(frame, 79, 28);
                int latRaw = GetSignedBits(frame, 107, 27);
                v.ShipTypeName = "Base Station";
                UpdatePosition(v, latRaw / 600_000.0, lonRaw / 600_000.0);
            }
            else if (msgType == 5)
            {
                v.Callsign = GetAisString(frame, 70, 42);
                v.Name = GetAisString(frame, 112, 120);
                v.ShipType = (int)GetBitsMsb(frame, 232, 8);
                v.ShipTypeName = MapShipType(v.ShipType);
                v.Destination = GetAisString(frame, 302, 120);
            }
            else if (msgType == 18)
            {
                double sog = GetBitsMsb(frame, 46, 10) / 10.0;
                int lonRaw = GetSignedBits(frame, 57, 28);
                int latRaw = GetSignedBits(frame, 85, 27);
                double cog = GetBitsMsb(frame, 112, 12) / 10.0;
                int hdg = (int)GetBitsMsb(frame, 124, 9);

                if (sog < 102.2) v.SogKt = sog;
                if (cog < 360.0) v.CogDeg = cog;
                if (hdg < 360) v.HeadingDeg = hdg;
                UpdatePosition(v, latRaw / 600_000.0, lonRaw / 600_000.0);
            }
            else if (msgType == 19)
            {
                // Extended Class B CS Position Report (position + name + ship type in one frame)
                double sog = GetBitsMsb(frame, 46, 10) / 10.0;
                int lonRaw = GetSignedBits(frame, 57, 28);
                int latRaw = GetSignedBits(frame, 85, 27);
                double cog = GetBitsMsb(frame, 112, 12) / 10.0;
                int hdg = (int)GetBitsMsb(frame, 124, 9);
                string name = GetAisString(frame, 143, 120);
                int shipType = (int)GetBitsMsb(frame, 263, 8);

                if (sog < 102.2) v.SogKt = sog;
                if (cog < 360.0) v.CogDeg = cog;
                if (hdg < 360) v.HeadingDeg = hdg;
                if (!string.IsNullOrWhiteSpace(name)) v.Name = name;
                if (shipType > 0)
                {
                    v.ShipType = shipType;
                    v.ShipTypeName = MapShipType(shipType);
                }
                UpdatePosition(v, latRaw / 600_000.0, lonRaw / 600_000.0);
            }
            else if (msgType == 21)
            {
                // Aid-to-Navigation (AtoN) Report: channel markers, buoys, beacons
                string name = GetAisString(frame, 43, 120);
                int lonRaw = GetSignedBits(frame, 164, 28);
                int latRaw = GetSignedBits(frame, 192, 27);
                if (totalBits >= 278)
                {
                    int extBits = Math.Min(84, ((totalBits - 272) / 6) * 6);
                    string ext = GetAisString(frame, 272, extBits);
                    if (!string.IsNullOrWhiteSpace(ext))
                        name = (name + ext).Trim();
                }

                if (!string.IsNullOrWhiteSpace(name)) v.Name = name;
                v.ShipTypeName = "AtoN / Buoy";
                UpdatePosition(v, latRaw / 600_000.0, lonRaw / 600_000.0);
            }
            else if (msgType == 24)
            {
                int part = (int)GetBitsMsb(frame, 38, 2);
                if (part == 0)
                {
                    v.Name = GetAisString(frame, 40, 120);
                }
                else if (part == 1 && totalBits >= 168)
                {
                    v.ShipType = (int)GetBitsMsb(frame, 40, 8);
                    v.ShipTypeName = MapShipType(v.ShipType);
                    v.Callsign = GetAisString(frame, 90, 42);
                }
            }
        }
        return true;
    }

    private static void UpdatePosition(AisVessel v, double lat, double lon)
    {
        if (lat < -90.0 || lat > 90.0 || lon < -180.0 || lon > 180.0) return;
        if (Math.Abs(lat - 91.0) < 0.01 || Math.Abs(lon - 181.0) < 0.01) return;
        v.Lat = lat;
        v.Lon = lon;
        if (v.Trail.Count == 0 ||
            Math.Abs(v.Trail[^1].Lat - lat) > 0.0005 ||
            Math.Abs(v.Trail[^1].Lon - lon) > 0.0005)
        {
            v.Trail.Add((lat, lon));
            if (v.Trail.Count > 45) v.Trail.RemoveAt(0);
        }
    }

    private static uint GetBitsMsb(byte[] data, int startBit, int count)
    {
        uint val = 0;
        for (int i = 0; i < count; i++)
        {
            int idx = startBit + i;
            int byteIdx = idx >> 3;
            if (byteIdx >= data.Length) break;
            // After HDLC LSB-first byte unpacking, AIS message payload bits are MSB-first within each byte
            int bit = (data[byteIdx] >> (7 - (idx & 7))) & 1;
            val = (val << 1) | (uint)bit;
        }
        return val;
    }

    private static int GetSignedBits(byte[] data, int startBit, int count)
    {
        uint u = GetBitsMsb(data, startBit, count);
        uint signMask = 1u << (count - 1);
        if ((u & signMask) != 0)
            return (int)(u | ~(signMask - 1u));
        return (int)u;
    }

    private static string GetAisString(byte[] data, int startBit, int bitCount)
    {
        int chars = bitCount / 6;
        var arr = new char[chars];
        for (int i = 0; i < chars; i++)
        {
            int code = (int)GetBitsMsb(data, startBit + i * 6, 6);
            arr[i] = (code >= 0 && code < AisSixBitChars.Length) ? AisSixBitChars[code] : ' ';
        }
        return new string(arr).Replace('@', ' ').Trim();
    }

    private static string MapShipType(int code) => code switch
    {
        30 => "Fishing",
        31 or 32 or 52 => "Tug / Towing",
        33 => "Dredging",
        34 => "Diving Ops",
        35 => "Military",
        36 or 37 => "Pleasure / Sail",
        50 => "Pilot Vessel",
        51 => "SAR",
        55 => "Law Enforcement",
        >= 60 and <= 69 => "Passenger",
        >= 70 and <= 79 => "Cargo",
        >= 80 and <= 89 => "Tanker",
        _ => "Vessel"
    };

    public AisSnapshot GetSnapshot()
    {
        var cutoff = DateTime.UtcNow.AddMinutes(-15);
        lock (_lock)
        {
            var stale = _vessels.Where(kv => kv.Value.LastSeenUtc < cutoff).Select(kv => kv.Key).ToList();
            foreach (var k in stale) _vessels.Remove(k);

            var list = _vessels.Values
                .OrderByDescending(v => v.LastSeenUtc)
                .Select(v =>
                {
                    var c = new AisVessel
                    {
                        Mmsi = v.Mmsi,
                        Name = v.Name,
                        Callsign = v.Callsign,
                        Destination = v.Destination,
                        ShipType = v.ShipType,
                        ShipTypeName = v.ShipTypeName,
                        Lat = v.Lat,
                        Lon = v.Lon,
                        SogKt = v.SogKt,
                        CogDeg = v.CogDeg,
                        HeadingDeg = v.HeadingDeg,
                        LastChannel = v.LastChannel,
                        Messages = v.Messages,
                        LastSeenUtc = v.LastSeenUtc
                    };
                    c.Trail.AddRange(v.Trail);
                    return c;
                })
                .ToList();

            return new AisSnapshot
            {
                IsActive = _isEnabled,
                ChannelsInSpan = _channelsInSpan,
                BurstsA = _chA.Bursts,
                BurstsB = _chB.Bursts,
                PeakSnrDbA = _chA.PeakSnrDb,
                PeakSnrDbB = _chB.PeakSnrDb,
                LastBurstMsA = _chA.LastBurstMs,
                LastBurstMsB = _chB.LastBurstMs,
                LastBurstOffHzA = _chA.LastBurstOffHz,
                LastBurstOffHzB = _chB.LastBurstOffHz,
                HdlcFlags = _chA.HdlcFlags + _chB.HdlcFlags,
                ValidFramesA = _chA.ValidFrames,
                ValidFramesB = _chB.ValidFrames,
                CrcRejected = _chA.CrcRejected + _chB.CrcRejected,
                Vessels = list
            };
        }
    }
}
`,
  },
  {
    path: 'Services/HfdlDecoder.cs',
    title: 'Services/HfdlDecoder.cs (HFDL Carrier Monitor + dumphfdl UDP JSON Receiver)',
    category: 'source',
    description: 'Official ARINC 635-3 HF channels, real 1440 Hz carrier energy/SNR monitor, and local UDP JSON-lines receiver for real dumphfdl decoded aircraft.',
    content: `using System;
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

                foreach (var rawLine in text.Split('\\n', StringSplitOptions.RemoveEmptyEntries))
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
                    ac.LastMessage = summary.Replace("\\r", " ").Replace("\\n", " ").Trim();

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
`,
  },
];
