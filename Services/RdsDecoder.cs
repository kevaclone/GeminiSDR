using System;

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
