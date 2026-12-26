using System;
using System.Threading;
using RtlSdrStudio.Data;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Services;

public sealed class SdrEngine : IDisposable
{
    private const int FftSize = 1024;
    private const int IqBlockSize = 2048;
    private const int UsbReadSamples = 32768; // ~16 ms continuous IQ at 2.048 MSPS

    private readonly RtlSdrNative _native = new();
    private readonly FftProcessor _fft = new(FftSize);
    private readonly WaveOutAudioPlayer _waveOut = new();
    private readonly ComplexSample[] _iqBuffer = new ComplexSample[IqBlockSize];
    private readonly byte[] _rawUsbBuffer = new byte[UsbReadSamples * 2];
    private readonly float[] _audioBuffer = new float[2048 * 2];
    private readonly Random _rng = new();

    private Thread? _worker;
    private CancellationTokenSource? _cts;

    private volatile bool _isStreaming;
    private volatile bool _releasedForExternalApp;
    private long _centerFreqHz = 101_100_000L;
    private long _tunedFreqHz = 101_100_000L;
    private DemodMode _mode = DemodMode.WBFM;
    private int _bandwidthHz = 180_000;
    private double _squelchDb = -95.0;
    private float _volume = 0.70f;
    private bool _isMuted;
    private HardwareConfig _hw = new() { AbracaDabraPath = AbracaDabraLauncher.LoadSavedPath() };
    private double _simPhase;
    private double _audioPhase;
    private double _ncoCachedOffsetHz = double.NaN;
    private double _ncoCachedRate = double.NaN;
    private double _ncoStepRe = 1.0;
    private double _ncoStepIm;
    private double _ncoRotRe = 1.0;
    private double _ncoRotIm;
    private int _ncoRenorm;
    private readonly float[] _mpxBatch = new float[4096];
    private int _mpxBatchCount;
    private double _decimAccum;
    private float _decimI;
    private float _decimQ;
    private int _decimCount;
    private float _prevI;
    private float _prevQ;
    private float _deemph;
    private float _dcPrev;

    public DabDecoder DabDecoder { get; } = new();
    public RdsDecoder RdsDecoder { get; } = new();
    public AdsbDecoder AdsbDecoder { get; } = new();
    public AisDecoder AisDecoder { get; } = new();
    public HfdlDecoder HfdlDecoder { get; } = new();
    public bool IsStreaming => _isStreaming;
    public bool IsLiveHardware => _native.IsOpen;
    public bool IsAsyncStreaming => _native.IsAsyncActive;
    public long DroppedUsbBytes => _native.DroppedBytes;
    public bool IsReleasedForExternalApp => _releasedForExternalApp;
    public string DeviceName => _releasedForExternalApp
        ? "Handed off to AbracaDABra"
        : _native.IsOpen ? _native.DeviceName : "RTL2832U (RF Simulator)";
    public string HardwareStatusDetail => _native.LastLoadError;
    public string AudioStatusText { get; private set; } = "Audio: initializing...";
    public HardwareConfig Hardware => _hw;

    public event Action<SpectrumFrame>? SpectrumReady;

    public bool TryDetectHardware()
    {
        if (_native.TryOpen(0))
        {
            ApplyHardware();
            if (_isStreaming && _native.SupportsAsync)
                _native.StartAsync();
            return true;
        }
        return false;
    }

    public void UpdateTuning(long centerFreqHz, long tunedFreqHz, DemodMode mode, int bandwidthHz)
    {
        bool freqChanged = _tunedFreqHz != Math.Clamp(tunedFreqHz, 100_000L, 1_800_000_000L) || _mode != mode;
        _centerFreqHz = Math.Clamp(centerFreqHz, 100_000L, 1_800_000_000L);
        _tunedFreqHz = Math.Clamp(tunedFreqHz, 100_000L, 1_800_000_000L);
        _mode = mode;
        _bandwidthHz = Math.Max(200, bandwidthHz);

        if (freqChanged)
        {
            RdsDecoder.Reset();
            _prevI = 0f;
            _prevQ = 0f;
            _deemph = 0f;
            _dcPrev = 0f;
            _ncoCachedOffsetHz = double.NaN;
        }

        if (_native.IsOpen)
            _native.SetCenterFrequency(_centerFreqHz);

        var matched = DabPresetsData.FindByFrequency(_tunedFreqHz);
        if (matched != null)
            DabDecoder.SelectEnsemble(matched);
    }

    public void UpdateAudio(double squelchDb, float volume, bool muted)
    {
        _squelchDb = squelchDb;
        _volume = Math.Clamp(volume, 0f, 1f);
        _isMuted = muted;
    }

    public void ApplyHardware(HardwareConfig? config = null)
    {
        if (config != null) _hw = config;
        _waveOut.SetDevice(_hw.AudioOutputDeviceId);
        if (_native.IsOpen)
        {
            _native.SetSampleRate(_hw.SampleRateHz);
            _native.SetGain(_hw.AutoGain, _hw.ManualGainDb);
            _native.SetAgc(_hw.RtlAgc);
            _native.SetDirectSampling(_hw.DirectSamplingMode);
            _native.SetPpm(_hw.PpmCorrection);
            _native.SetBiasTee(_hw.BiasTee);
            _native.SetCenterFrequency(_centerFreqHz);
        }
    }

    public void ResetPeakHold() => _fft.Reset();

    public void Start()
    {
        if (_isStreaming) return;
        _isStreaming = true;
        _waveOut.Open(_hw.AudioOutputDeviceId);
        if (_native.IsOpen && _native.SupportsAsync)
            _native.StartAsync();
        _cts = new CancellationTokenSource();
        var token = _cts.Token;

        _worker = new Thread(() => WorkerLoop(token))
        {
            IsBackground = true,
            Priority = ThreadPriority.AboveNormal,
            Name = "RtlSdrDspLoop"
        };
        _worker.Start();
    }

    public void ReleaseHardwareForExternalApp()
    {
        _releasedForExternalApp = true;
        Stop();
        _native.Close();
        // Give Windows WinUSB a brief moment to release the interface handle before AbracaDABra opens it
        Thread.Sleep(150);
    }

    public bool ReclaimHardwareAfterExternalApp()
    {
        if (!_releasedForExternalApp && _isStreaming)
            return _native.IsOpen;

        _releasedForExternalApp = false;
        bool opened = TryDetectHardware();
        if (!opened)
        {
            // WinUSB sometimes needs a short moment after the external process exits to free the handle
            Thread.Sleep(250);
            opened = TryDetectHardware();
        }
        Start();
        return opened;
    }

    public void Stop()
    {
        if (!_isStreaming) return;
        _isStreaming = false;
        _cts?.Cancel();
        _worker?.Join(1000);
        _worker = null;
        _native.StopAsync();
        _waveOut.Close();
        DabDecoder.Reset();
    }

    private void WorkerLoop(CancellationToken token)
    {
        int frameCounter = 0;
        long lastSpectrumTick = 0;
        int asyncWaitMs = 0;
        double rssiDb = -95.0;
        double snrDb = 0.0;

        while (!token.IsCancellationRequested)
        {
            bool gotHardwareIq = false;
            int samplesRead = 0;
            bool useAsync = false;

            if (_native.IsOpen)
            {
                if (!_native.IsAsyncActive && _native.SupportsAsync)
                    _native.StartAsync();

                if (_native.IsAsyncActive)
                {
                    useAsync = true;
                    int read = _native.ReadBufferedSamples(_rawUsbBuffer, IqBlockSize * 2, _rawUsbBuffer.Length);
                    if (read >= IqBlockSize * 2)
                    {
                        samplesRead = read / 2;
                        gotHardwareIq = true;
                        asyncWaitMs = 0;
                    }
                    else if (asyncWaitMs < 250)
                    {
                        Thread.Sleep(2);
                        asyncWaitMs += 2;
                        continue;
                    }
                }
                else
                {
                    int read = _native.ReadSamples(_rawUsbBuffer, _rawUsbBuffer.Length);
                    if (read >= IqBlockSize * 2)
                    {
                        samplesRead = read / 2;
                        gotHardwareIq = true;
                    }
                }
            }

            // 1. Feed real live hardware data decoders FIRST with zero-gap contiguous IQ blocks
            if (gotHardwareIq && samplesRead > 0)
            {
                if (AdsbDecoder.IsEnabled)
                    AdsbDecoder.ProcessRawIq(_rawUsbBuffer, samplesRead, _hw.SampleRateHz);
                if (AisDecoder.IsEnabled)
                    AisDecoder.ProcessRawIq(_rawUsbBuffer, samplesRead, _centerFreqHz, _hw.SampleRateHz);
            }

            long nowTick = Environment.TickCount64;
            bool updateSpectrum = !gotHardwareIq || !useAsync || (nowTick - lastSpectrumTick >= 22);

            if (updateSpectrum)
            {
                lastSpectrumTick = nowTick;
                if (gotHardwareIq)
                {
                    for (int i = 0; i < IqBlockSize; i++)
                    {
                        float fi = (_rawUsbBuffer[i * 2] - 127.5f) / 127.5f;
                        float fq = (_rawUsbBuffer[i * 2 + 1] - 127.5f) / 127.5f;
                        _iqBuffer[i] = new ComplexSample(fi, fq);
                    }
                }
                else
                {
                    GenerateSimulatedIq(_iqBuffer);
                }

                // 2. FFT Spectrum
                _fft.ProcessSpectrum(_iqBuffer, 0, smoothing: 0.60f, peakDecay: 0.14f);

                // 3. Measure RSSI & SNR around the tuned VFO offset
                double spanMeas = _hw.SampleRateHz;
                double offsetMeas = _tunedFreqHz - _centerFreqHz;
                int tunedBin = (int)Math.Clamp(((offsetMeas + spanMeas * 0.5) / spanMeas) * FftSize, 0, FftSize - 1);
                int halfBwBins = Math.Max(2, (int)((_bandwidthHz * 0.5 / spanMeas) * FftSize));

                float peak = -120f;
                double noiseSum = 0;
                int noiseCount = 0;
                for (int i = 0; i < FftSize; i++)
                {
                    float v = _fft.SmoothedDb[i];
                    if (Math.Abs(i - tunedBin) <= halfBwBins)
                    {
                        if (v > peak) peak = v;
                    }
                    else
                    {
                        noiseSum += v;
                        noiseCount++;
                    }
                }
                double noiseFloor = noiseCount > 0 ? noiseSum / noiseCount : -98.0;
                snrDb = Math.Clamp(peak - noiseFloor, 0.0, 48.0);
                rssiDb = Math.Clamp(peak - 14.0, -118.0, -12.0);

                // 3b. Feed DAB+ Decoder when active or tuned inside Band III (174 - 240 MHz)
                bool isDabBand = _mode == DemodMode.DabPlus || (_tunedFreqHz >= 174_000_000L && _tunedFreqHz <= 240_000_000L);
                if (isDabBand)
                {
                    DabDecoder.ProcessIq(_iqBuffer, IqBlockSize, _tunedFreqHz, isDabActive: true, isStreaming: true);
                }
                else if (frameCounter % 4 == 0)
                {
                    DabDecoder.ProcessIq(_iqBuffer, IqBlockSize, _tunedFreqHz, isDabActive: false, isStreaming: true);
                }
            }

            double span = _hw.SampleRateHz;
            double offset = _tunedFreqHz - _centerFreqHz;

            // 4. Live Analog RF Audio Output + FM-RDS (192 kHz MPX) + HFDL 1440 Hz carrier monitor
            if (_mode != DemodMode.DabPlus)
            {
                bool squelchOpen = rssiDb >= _squelchDb;
                float outVol = (!_isMuted && squelchOpen) ? _volume : 0f;
                if (gotHardwareIq && samplesRead > 0)
                {
                    int audioFrames = DemodulateLiveAudio(samplesRead, offset, span);
                    if (audioFrames > 0)
                    {
                        if (HfdlDecoder.IsEnabled)
                            HfdlDecoder.ProcessAudioBlock(_audioBuffer, audioFrames);
                        if (!_isMuted)
                            _waveOut.WriteStereoPcm(_audioBuffer, audioFrames, outVol);
                    }
                }
                else if (!_isMuted && frameCounter % 2 == 0)
                {
                    int frames = 512;
                    for (int i = 0; i < frames; i++)
                    {
                        float sample = 0f;
                        if (outVol > 0.001f)
                        {
                            float noise = (float)((_rng.NextDouble() - 0.5) * 0.14);
                            if (_mode == DemodMode.CW && snrDb > 10)
                            {
                                _audioPhase += 2.0 * Math.PI * 700.0 / 48_000.0;
                                sample = (float)Math.Sin(_audioPhase) * 0.25f;
                            }
                            else
                            {
                                sample = noise * (float)Math.Clamp(1.0 - snrDb / 45.0, 0.08, 0.65);
                            }
                        }
                        _audioBuffer[i * 2] = sample;
                        _audioBuffer[i * 2 + 1] = sample;
                    }
                    _waveOut.WriteStereoPcm(_audioBuffer, frames, outVol * 0.35f);
                }

                if (_isMuted)
                    AudioStatusText = "MUTED";
                else if (!_waveOut.IsOpen)
                    AudioStatusText = string.IsNullOrEmpty(_waveOut.LastError) ? "Audio device closed" : _waveOut.LastError;
                else if (!string.IsNullOrEmpty(_waveOut.LastError))
                    AudioStatusText = _waveOut.LastError;
                else if (!squelchOpen)
                    AudioStatusText = $"SQUELCHED ({rssiDb:F0} < {_squelchDb:F0} dB)";
                else
                {
                    string pk = _waveOut.LastPeak > 0.0001f ? $"{20.0 * Math.Log10(_waveOut.LastPeak):F0} dB" : "0";
                    AudioStatusText = $"OUT: {(gotHardwareIq ? "LIVE" : "SIM")} · {_waveOut.BuffersWritten:N0} buf · pk {pk}";
                }
            }
            else
            {
                AudioStatusText = "DAB+ mode (use AbracaDABra)";
            }

            // 5. Emit spectrum frame at ~30-45 Hz to keep WPF silky smooth
            if (updateSpectrum)
            {
                var powerCopy = new float[FftSize];
                var peakCopy = new float[FftSize];
                Array.Copy(_fft.SmoothedDb, powerCopy, FftSize);
                Array.Copy(_fft.PeakDb, peakCopy, FftSize);

                SpectrumReady?.Invoke(new SpectrumFrame
                {
                    PowerDb = powerCopy,
                    PeakDb = peakCopy,
                    RssiDbfs = rssiDb,
                    SnrDb = snrDb,
                    IsLiveHardware = gotHardwareIq
                });
            }

            frameCounter++;
            if (gotHardwareIq && useAsync)
            {
                if (_native.BufferedBytes < IqBlockSize * 2)
                    Thread.Sleep(1);
            }
            else
            {
                Thread.Sleep(gotHardwareIq ? 0 : 22);
            }
        }
    }

    private int DemodulateLiveAudio(int samplesRead, double offsetHz, double sampleRate)
    {
        if (sampleRate < 48_000) return 0;

        bool isWideFm = _mode == DemodMode.WBFM && sampleRate >= 192_000;
        double ifRate = isWideFm ? 192_000.0 : 48_000.0;
        int audioDecim = isWideFm ? 4 : 1;

        // CRITICAL: check double.IsNaN explicitly — Math.Abs(x - NaN) > 0.5 is ALWAYS false!
        if (double.IsNaN(_ncoCachedOffsetHz) || double.IsNaN(_ncoCachedRate) ||
            Math.Abs(offsetHz - _ncoCachedOffsetHz) > 0.5 || Math.Abs(sampleRate - _ncoCachedRate) > 0.5)
        {
            _ncoCachedOffsetHz = offsetHz;
            _ncoCachedRate = sampleRate;
            double phaseStep = -2.0 * Math.PI * offsetHz / sampleRate;
            _ncoStepRe = Math.Cos(phaseStep);
            _ncoStepIm = Math.Sin(phaseStep);
        }

        double rotRe = _ncoRotRe, rotIm = _ncoRotIm;
        double stepRe = _ncoStepRe, stepIm = _ncoStepIm;
        double rateRatio = ifRate / sampleRate;
        int maxFrames = _audioBuffer.Length / 2;
        int outIdx = 0;
        float audioAccum = 0f;
        int audioAccumCount = 0;
        _mpxBatchCount = 0;

        for (int i = 0; i < samplesRead && outIdx < maxFrames; i++)
        {
            float rawI = (_rawUsbBuffer[i * 2] - 127.5f) * (1f / 127.5f);
            float rawQ = (_rawUsbBuffer[i * 2 + 1] - 127.5f) * (1f / 127.5f);

            // Fast complex phasor rotator (zero per-sample Math.Cos/Math.Sin)
            double nr = rotRe * stepRe - rotIm * stepIm;
            double ni = rotRe * stepIm + rotIm * stepRe;
            rotRe = nr;
            rotIm = ni;

            if ((++_ncoRenorm & 1023) == 0)
            {
                double magSq = rotRe * rotRe + rotIm * rotIm;
                if (magSq > 1e-12 && double.IsFinite(magSq))
                {
                    double invMag = 1.0 / Math.Sqrt(magSq);
                    rotRe *= invMag;
                    rotIm *= invMag;
                }
                else
                {
                    rotRe = 1.0;
                    rotIm = 0.0;
                }
            }

            float rotI = (float)(rawI * rotRe - rawQ * rotIm);
            float rotQ = (float)(rawI * rotIm + rawQ * rotRe);

            _decimI += rotI;
            _decimQ += rotQ;
            _decimCount++;
            _decimAccum += rateRatio;

            if (_decimAccum >= 1.0)
            {
                _decimAccum -= 1.0;
                float inv = _decimCount > 0 ? 1f / _decimCount : 1f;
                float si = _decimI * inv;
                float sq = _decimQ * inv;
                _decimI = 0f;
                _decimQ = 0f;
                _decimCount = 0;

                float audio = _mode switch
                {
                    DemodMode.WBFM => DemodFm(si, sq, gain: 0.75f, deemphasis: true),
                    DemodMode.NBFM => DemodFm(si, sq, gain: 1.8f, deemphasis: false),
                    DemodMode.AM => MathF.Sqrt(si * si + sq * sq) * 2.2f,
                    DemodMode.USB => (si - sq) * 2.5f,
                    DemodMode.LSB => (si + sq) * 2.5f,
                    DemodMode.CW => MathF.Sqrt(si * si + sq * sq) * 2.2f,
                    _ => 0f
                };

                audioAccum += audio;
                audioAccumCount++;
                if (audioAccumCount >= audioDecim)
                {
                    float avg = audioAccum / audioAccumCount;
                    audioAccum = 0f;
                    audioAccumCount = 0;

                    // Simple DC blocker
                    float dcOut = avg - _dcPrev;
                    _dcPrev = avg * 0.02f + _dcPrev * 0.98f;
                    float clamped = Math.Clamp(dcOut, -0.95f, 0.95f);

                    _audioBuffer[outIdx * 2] = clamped;
                    _audioBuffer[outIdx * 2 + 1] = clamped;
                    outIdx++;
                }
            }
        }

        _ncoRotRe = rotRe;
        _ncoRotIm = rotIm;

        // Feed batched 192 kHz discriminator MPX block once per USB read (zero per-sample lock contention!)
        if (isWideFm && _mpxBatchCount > 0)
        {
            RdsDecoder.ProcessMpxBlock(_mpxBatch, _mpxBatchCount);
        }

        return outIdx;
    }

    private float DemodFm(float si, float sq, float gain, bool deemphasis)
    {
        float re = si * _prevI + sq * _prevQ;
        float im = sq * _prevI - si * _prevQ;
        _prevI = si;
        _prevQ = sq;

        float angle = MathF.Atan2(im, re) * gain;
        if (deemphasis)
        {
            if (_mpxBatchCount < _mpxBatch.Length)
                _mpxBatch[_mpxBatchCount++] = angle;
            // ~50 us de-emphasis for Australia/EU WBFM at 192 kHz
            _deemph += (angle - _deemph) * 0.10f;
            return _deemph;
        }
        return angle;
    }

    private void GenerateSimulatedIq(ComplexSample[] buffer)
    {
        double span = _hw.SampleRateHz;
        _simPhase += 0.18;

        // Check whether tuned near a Brisbane DAB+ multiplex
        var dabEns = DabPresetsData.FindByFrequency(_tunedFreqHz);
        bool showOfdmBlock = _mode == DemodMode.DabPlus || dabEns != null;

        // Subtle thermal noise floor
        for (int i = 0; i < buffer.Length; i++)
        {
            float ni = (float)((_rng.NextDouble() - 0.5) * 0.018);
            float nq = (float)((_rng.NextDouble() - 0.5) * 0.018);
            buffer[i] = new ComplexSample(ni, nq);
        }

        if (showOfdmBlock && dabEns != null)
        {
            // Realistic rectangular 1.536 MHz OFDM DAB+ spectral block
            double ensOffset = dabEns.FreqHz - _centerFreqHz;
            double bwNorm = 1_536_000.0 / span;
            int n = buffer.Length;
            double centerRatio = (ensOffset / span);

            // Synthesize 24 multi-carrier pilot tones spread cleanly across the 1.536 MHz band
            for (int c = -12; c <= 12; c++)
            {
                double fNorm = centerRatio + (c / 24.0) * bwNorm * 0.96;
                double w = 2.0 * Math.PI * fNorm;
                double amp = 0.055 + 0.006 * Math.Sin(_simPhase * 1.4 + c * 0.7);
                for (int i = 0; i < n; i++)
                {
                    double ang = w * i + c * 1.13 + _simPhase;
                    buffer[i] = new ComplexSample(
                        buffer[i].I + (float)(Math.Cos(ang) * amp),
                        buffer[i].Q + (float)(Math.Sin(ang) * amp));
                }
            }
            return;
        }

        // Standard analog FM / AM / VHF band simulation (matches screenshot!)
        double tunedOffset = (_tunedFreqHz - _centerFreqHz) / span;
        double leftOffset = -0.255;
        double rightOffset = 0.225;

        for (int i = 0; i < buffer.Length; i++)
        {
            double t = i;
            double mainMod = 1.0 + 0.45 * Math.Sin(_simPhase * 1.7 + t * 0.006);
            double fmDev = 0.018 * Math.Sin(_simPhase * 2.1 + t * 0.013) * mainMod;
            double aMain = 2.0 * Math.PI * (tunedOffset + fmDev) * t;
            double ampMain = 0.26 * (0.88 + 0.12 * Math.Sin(_simPhase + t * 0.003));

            double aLeft = 2.0 * Math.PI * leftOffset * t;
            double aRight = 2.0 * Math.PI * rightOffset * t;
            double ampRight = 0.085 + 0.018 * Math.Sin(_simPhase * 1.9);

            float si = (float)(Math.Cos(aMain) * ampMain + Math.Cos(aLeft) * 0.075 + Math.Cos(aRight) * ampRight);
            float sq = (float)(Math.Sin(aMain) * ampMain + Math.Sin(aLeft) * 0.075 + Math.Sin(aRight) * ampRight);

            // Subtle FM stereo sideband shoulders
            double sideAng = 2.0 * Math.PI * (tunedOffset + 0.025) * t;
            double sideAng2 = 2.0 * Math.PI * (tunedOffset - 0.025) * t;
            si += (float)((Math.Cos(sideAng) + Math.Cos(sideAng2)) * 0.045);
            sq += (float)((Math.Sin(sideAng) + Math.Sin(sideAng2)) * 0.045);

            buffer[i] = new ComplexSample(buffer[i].I + si, buffer[i].Q + sq);
        }
    }

    public void Dispose()
    {
        Stop();
        HfdlDecoder.Dispose();
        _native.Dispose();
        _waveOut.Dispose();
    }
}
