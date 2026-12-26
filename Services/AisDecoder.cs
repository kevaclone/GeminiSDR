using System;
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
    private const string AisSixBitChars = "@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_ !\"#$%&'()*+,-./0123456789:;<=>?";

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
