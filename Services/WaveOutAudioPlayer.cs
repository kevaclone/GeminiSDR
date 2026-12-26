using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;

namespace RtlSdrStudio.Services;

public sealed class AudioOutputDevice
{
    public int DeviceId { get; init; }
    public string Name { get; init; } = string.Empty;
    public override string ToString() => Name;
}

public sealed class WaveOutAudioPlayer : IDisposable
{
    private const int WAVE_MAPPER = -1;
    private const int WAVE_FORMAT_PCM = 1;
    private const int SampleRate = 48_000;
    private const int Channels = 2;
    private const int BufferCount = 8;
    private const int BufferSamples = 2048; // stereo frames per buffer
    private const uint WHDR_DONE = 0x00000001;
    private const uint WHDR_PREPARED = 0x00000002;
    private const uint WHDR_INQUEUE = 0x00000010;

    [StructLayout(LayoutKind.Sequential, Pack = 2)]
    private struct WAVEFORMATEX
    {
        public ushort wFormatTag;
        public ushort nChannels;
        public uint nSamplesPerSec;
        public uint nAvgBytesPerSec;
        public ushort nBlockAlign;
        public ushort wBitsPerSample;
        public ushort cbSize;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct WAVEHDR
    {
        public IntPtr lpData;
        public uint dwBufferLength;
        public uint dwBytesRecorded;
        public IntPtr dwUser;
        public uint dwFlags;
        public uint dwLoops;
        public IntPtr lpNext;
        public IntPtr reserved;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode, Pack = 4)]
    private struct WAVEOUTCAPS
    {
        public ushort wMid;
        public ushort wPid;
        public uint vDriverVersion;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
        public string szPname;
        public uint dwFormats;
        public ushort wChannels;
        public ushort wReserved1;
        public uint dwSupport;
    }

    private const uint SND_SYNC = 0x0000;
    private const uint SND_NODEFAULT = 0x0002;
    private const uint SND_MEMORY = 0x0004;

    [DllImport("winmm.dll")]
    private static extern uint waveOutGetNumDevs();
    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern int waveOutGetDevCaps(IntPtr uDeviceID, out WAVEOUTCAPS pwoc, uint cbwoc);
    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern int waveOutGetErrorText(int mmrError, System.Text.StringBuilder pszText, uint cchText);
    [DllImport("winmm.dll")]
    private static extern int waveOutOpen(out IntPtr hWaveOut, uint uDeviceID, ref WAVEFORMATEX lpFormat, IntPtr dwCallback, IntPtr dwInstance, uint dwFlags);
    [DllImport("winmm.dll")]
    private static extern int waveOutPrepareHeader(IntPtr hWaveOut, IntPtr lpWaveOutHdr, int uSize);
    [DllImport("winmm.dll")]
    private static extern int waveOutUnprepareHeader(IntPtr hWaveOut, IntPtr lpWaveOutHdr, int uSize);
    [DllImport("winmm.dll")]
    private static extern int waveOutWrite(IntPtr hWaveOut, IntPtr lpWaveOutHdr, int uSize);
    [DllImport("winmm.dll")]
    private static extern int waveOutGetVolume(IntPtr hWaveOut, out uint lpdwVolume);
    [DllImport("winmm.dll")]
    private static extern int waveOutSetVolume(IntPtr hWaveOut, uint dwVolume);
    [DllImport("winmm.dll")]
    private static extern int waveOutReset(IntPtr hWaveOut);
    [DllImport("winmm.dll")]
    private static extern int waveOutClose(IntPtr hWaveOut);
    [DllImport("winmm.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool PlaySoundW(byte[] pszSound, IntPtr hmod, uint fdwSound);

    private static readonly int HdrSize = Marshal.SizeOf<WAVEHDR>();
    private static readonly int HdrLengthOffset = Marshal.OffsetOf<WAVEHDR>(nameof(WAVEHDR.dwBufferLength)).ToInt32();
    private static readonly int HdrFlagsOffset = Marshal.OffsetOf<WAVEHDR>(nameof(WAVEHDR.dwFlags)).ToInt32();

    private IntPtr _waveOut = IntPtr.Zero;
    private readonly byte[][] _buffers = new byte[BufferCount][];
    private readonly GCHandle[] _dataHandles = new GCHandle[BufferCount];
    // Fixed unmanaged WAVEHDR pointers so .NET GC can NEVER move headers out from under winmm.dll
    private readonly IntPtr[] _headerPtrs = new IntPtr[BufferCount];
    private int _nextBuffer;
    private readonly object _lock = new();

    public bool IsOpen => _waveOut != IntPtr.Zero;
    public int DeviceId { get; private set; } = WAVE_MAPPER;
    public string LastError { get; private set; } = string.Empty;
    public long BuffersWritten { get; private set; }
    public float LastPeak { get; private set; }

    private static string DescribeError(int rc)
    {
        if (rc == 0) return "OK";
        try
        {
            var sb = new System.Text.StringBuilder(256);
            if (waveOutGetErrorText(rc, sb, (uint)sb.Capacity) == 0 && sb.Length > 0)
                return $"{rc} ({sb})";
        }
        catch { }
        return rc.ToString();
    }

    public static List<AudioOutputDevice> GetOutputDevices()
    {
        var list = new List<AudioOutputDevice>
        {
            new() { DeviceId = WAVE_MAPPER, Name = "Windows Default (Wave Mapper)" }
        };

        try
        {
            uint count = waveOutGetNumDevs();
            uint capsSize = (uint)Marshal.SizeOf<WAVEOUTCAPS>();
            for (uint i = 0; i < count; i++)
            {
                if (waveOutGetDevCaps((IntPtr)i, out var caps, capsSize) == 0 && !string.IsNullOrWhiteSpace(caps.szPname))
                {
                    list.Add(new AudioOutputDevice { DeviceId = (int)i, Name = caps.szPname.Trim() });
                }
            }
        }
        catch { }

        return list;
    }

    public bool Open(int deviceId = WAVE_MAPPER)
    {
        lock (_lock)
        {
            if (IsOpen && DeviceId == deviceId) return true;
            if (IsOpen) CloseUnlocked();

            var fmt = new WAVEFORMATEX
            {
                wFormatTag = WAVE_FORMAT_PCM,
                nChannels = Channels,
                nSamplesPerSec = SampleRate,
                wBitsPerSample = 16,
                nBlockAlign = Channels * 2,
                nAvgBytesPerSec = SampleRate * Channels * 2,
                cbSize = 0
            };

            int targetId = deviceId;
            int openResult = waveOutOpen(out _waveOut, unchecked((uint)targetId), ref fmt, IntPtr.Zero, IntPtr.Zero, 0);
            if (openResult != 0 && targetId != WAVE_MAPPER)
            {
                targetId = WAVE_MAPPER;
                openResult = waveOutOpen(out _waveOut, unchecked((uint)targetId), ref fmt, IntPtr.Zero, IntPtr.Zero, 0);
            }

            if (openResult != 0)
            {
                _waveOut = IntPtr.Zero;
                LastError = $"waveOutOpen err {DescribeError(openResult)}";
                return false;
            }

            // Ensure winmm per-device/process volume is unmuted at 100% (main app Volume slider controls gain)
            try { waveOutSetVolume(_waveOut, 0xFFFFFFFFu); } catch { }

            LastError = string.Empty;
            BuffersWritten = 0;
            LastPeak = 0f;
            DeviceId = targetId;
            int byteLen = BufferSamples * Channels * 2;
            for (int i = 0; i < BufferCount; i++)
            {
                _buffers[i] = new byte[byteLen];
                _dataHandles[i] = GCHandle.Alloc(_buffers[i], GCHandleType.Pinned);
                var hdrPtr = Marshal.AllocHGlobal(HdrSize);
                var hdr = new WAVEHDR
                {
                    lpData = _dataHandles[i].AddrOfPinnedObject(),
                    dwBufferLength = (uint)byteLen,
                    dwFlags = WHDR_DONE
                };
                Marshal.StructureToPtr(hdr, hdrPtr, fDeleteOld: false);
                _headerPtrs[i] = hdrPtr;
            }
            _nextBuffer = 0;
            return true;
        }
    }

    public bool SetDevice(int deviceId)
    {
        lock (_lock)
        {
            bool wasOpen = IsOpen;
            if (DeviceId == deviceId && wasOpen) return true;
            CloseUnlocked();
            return Open(deviceId);
        }
    }

    public void WriteStereoPcm(float[] leftRightInterleaved, int frameCount, float volume)
    {
        if (frameCount <= 0) return;

        lock (_lock)
        {
            if (!IsOpen) return;

            int idx = -1;
            for (int attempt = 0; attempt < BufferCount; attempt++)
            {
                int candidate = (_nextBuffer + attempt) % BufferCount;
                IntPtr p = _headerPtrs[candidate];
                if (p == IntPtr.Zero) continue;
                uint flags = (uint)Marshal.ReadInt32(p, HdrFlagsOffset);
                if ((flags & WHDR_INQUEUE) == 0 && ((flags & WHDR_DONE) != 0 || flags == 0))
                {
                    idx = candidate;
                    break;
                }
            }
            if (idx < 0) return; // All buffers currently playing

            IntPtr hdrPtr = _headerPtrs[idx];
            uint curFlags = (uint)Marshal.ReadInt32(hdrPtr, HdrFlagsOffset);
            if ((curFlags & WHDR_PREPARED) != 0)
                waveOutUnprepareHeader(_waveOut, hdrPtr, HdrSize);

            var dest = _buffers[idx];
            int count = Math.Min(frameCount, BufferSamples);
            float peak = 0f;
            for (int i = 0; i < count; i++)
            {
                float lv = leftRightInterleaved[i * 2];
                float rv = leftRightInterleaved[i * 2 + 1];
                if (!float.IsFinite(lv)) lv = 0f;
                if (!float.IsFinite(rv)) rv = 0f;
                float l = Math.Clamp(lv * volume, -0.95f, 0.95f);
                float r = Math.Clamp(rv * volume, -0.95f, 0.95f);
                float al = MathF.Abs(l);
                float ar = MathF.Abs(r);
                if (al > peak) peak = al;
                if (ar > peak) peak = ar;
                short sl = (short)(l * 32767f);
                short sr = (short)(r * 32767f);
                int b = i * 4;
                dest[b] = (byte)(sl & 0xFF);
                dest[b + 1] = (byte)((sl >> 8) & 0xFF);
                dest[b + 2] = (byte)(sr & 0xFF);
                dest[b + 3] = (byte)((sr >> 8) & 0xFF);
            }
            LastPeak = peak;

            Marshal.WriteInt32(hdrPtr, HdrLengthOffset, count * 4);
            Marshal.WriteInt32(hdrPtr, HdrFlagsOffset, 0);

            int prepRc = waveOutPrepareHeader(_waveOut, hdrPtr, HdrSize);
            if (prepRc == 0)
            {
                int writeRc = waveOutWrite(_waveOut, hdrPtr, HdrSize);
                if (writeRc == 0)
                {
                    BuffersWritten++;
                    LastError = string.Empty;
                }
                else
                {
                    LastError = $"waveOutWrite err {DescribeError(writeRc)}";
                    waveOutUnprepareHeader(_waveOut, hdrPtr, HdrSize);
                    Marshal.WriteInt32(hdrPtr, HdrFlagsOffset, (int)WHDR_DONE);
                }
            }
            else
            {
                LastError = $"waveOutPrepareHeader err {DescribeError(prepRc)}";
                Marshal.WriteInt32(hdrPtr, HdrFlagsOffset, (int)WHDR_DONE);
            }

            _nextBuffer = (idx + 1) % BufferCount;
        }
    }

    private static byte[] BuildChimePcm(int sampleRate, double durationSec, double freq1, double freq2, double amplitude)
    {
        int totalFrames = (int)(sampleRate * durationSec);
        var pcm = new byte[totalFrames * 4];
        int half = Math.Max(1, totalFrames / 2);
        for (int i = 0; i < totalFrames; i++)
        {
            double t = i / (double)sampleRate;
            double freq = i < half ? freq1 : freq2;
            double notePos = (i % half) / (double)half;
            double env = Math.Sin(Math.PI * Math.Clamp(notePos, 0.0, 1.0)) * amplitude;
            short s = (short)(Math.Sin(2.0 * Math.PI * freq * t) * env * 32767.0);
            int b = i * 4;
            pcm[b] = (byte)(s & 0xFF);
            pcm[b + 1] = (byte)((s >> 8) & 0xFF);
            pcm[b + 2] = (byte)(s & 0xFF);
            pcm[b + 3] = (byte)((s >> 8) & 0xFF);
        }
        return pcm;
    }

    public static bool PlayPlaySoundChime(out string detail)
    {
        try
        {
            const int rate = 48_000;
            byte[] pcm = BuildChimePcm(rate, 0.45, 587.33, 880.00, 0.38); // D5 -> A5
            byte[] wav = new byte[44 + pcm.Length];
            int byteRate = rate * 4;
            System.Text.Encoding.ASCII.GetBytes("RIFF").CopyTo(wav, 0);
            BitConverter.GetBytes(36 + pcm.Length).CopyTo(wav, 4);
            System.Text.Encoding.ASCII.GetBytes("WAVEfmt ").CopyTo(wav, 8);
            BitConverter.GetBytes(16).CopyTo(wav, 16);        // PCM chunk size
            BitConverter.GetBytes((short)1).CopyTo(wav, 20);  // WAVE_FORMAT_PCM
            BitConverter.GetBytes((short)2).CopyTo(wav, 22);  // Stereo
            BitConverter.GetBytes(rate).CopyTo(wav, 24);
            BitConverter.GetBytes(byteRate).CopyTo(wav, 28);
            BitConverter.GetBytes((short)4).CopyTo(wav, 32);  // Block align
            BitConverter.GetBytes((short)16).CopyTo(wav, 34); // Bits per sample
            System.Text.Encoding.ASCII.GetBytes("data").CopyTo(wav, 36);
            BitConverter.GetBytes(pcm.Length).CopyTo(wav, 40);
            Buffer.BlockCopy(pcm, 0, wav, 44, pcm.Length);

            bool ok = PlaySoundW(wav, IntPtr.Zero, SND_MEMORY | SND_SYNC | SND_NODEFAULT);
            detail = ok ? "PlaySoundW returned OK." : $"PlaySoundW failed (Win32 err {Marshal.GetLastWin32Error()}).";
            return ok;
        }
        catch (Exception ex)
        {
            detail = $"PlaySoundW exception: {ex.Message}";
            return false;
        }
    }

    public static bool PlayTestChime(int deviceId, out string diagnosticReport)
    {
        uint numDevs = 0;
        string devName = deviceId == WAVE_MAPPER ? "Windows Default (Wave Mapper)" : $"Device #{deviceId}";
        try
        {
            numDevs = waveOutGetNumDevs();
            if (deviceId >= 0)
            {
                uint capsSize = (uint)Marshal.SizeOf<WAVEOUTCAPS>();
                if (waveOutGetDevCaps((IntPtr)deviceId, out var caps, capsSize) == 0 && !string.IsNullOrWhiteSpace(caps.szPname))
                    devName = caps.szPname.Trim();
            }
        }
        catch { }

        int usedRate = SampleRate;
        int usedId = deviceId;
        IntPtr handle = IntPtr.Zero;

        int TryOpen(int id, int rate)
        {
            var fmt = new WAVEFORMATEX
            {
                wFormatTag = WAVE_FORMAT_PCM,
                nChannels = Channels,
                nSamplesPerSec = (uint)rate,
                wBitsPerSample = 16,
                nBlockAlign = Channels * 2,
                nAvgBytesPerSec = (uint)(rate * Channels * 2),
                cbSize = 0
            };
            return waveOutOpen(out handle, unchecked((uint)id), ref fmt, IntPtr.Zero, IntPtr.Zero, 0);
        }

        int openRc = TryOpen(usedId, usedRate);
        if (openRc != 0 && usedRate != 44_100)
        {
            usedRate = 44_100;
            openRc = TryOpen(usedId, usedRate);
        }
        if (openRc != 0 && usedId != WAVE_MAPPER)
        {
            usedId = WAVE_MAPPER;
            usedRate = SampleRate;
            openRc = TryOpen(usedId, usedRate);
        }
        if (openRc != 0 && usedRate != 44_100)
        {
            usedRate = 44_100;
            openRc = TryOpen(usedId, usedRate);
        }

        if (openRc != 0)
        {
            PlayPlaySoundChime(out var psDetail);
            diagnosticReport =
                $"Device: {devName} (id={deviceId}, devs={numDevs})\n" +
                $"waveOutOpen: {DescribeError(openRc)}\n" +
                $"Fallback: {psDetail}";
            return false;
        }

        uint volBefore = 0, volAfter = 0;
        int getVolRc = -1, setVolRc = -1;
        int prepRc = -1, writeRc = -1;
        uint finalFlags = 0;
        int elapsedMs = 0;
        bool doneFlag = false;
        Exception? playEx = null;

        byte[] pcm = BuildChimePcm(usedRate, 0.45, 523.25, 659.25, 0.35); // C5 -> E5
        var pin = GCHandle.Alloc(pcm, GCHandleType.Pinned);
        IntPtr hdrPtr = Marshal.AllocHGlobal(HdrSize);
        try
        {
            getVolRc = waveOutGetVolume(handle, out volBefore);
            setVolRc = waveOutSetVolume(handle, 0xFFFFFFFFu);
            waveOutGetVolume(handle, out volAfter);

            var hdr = new WAVEHDR
            {
                lpData = pin.AddrOfPinnedObject(),
                dwBufferLength = (uint)pcm.Length,
                dwFlags = 0
            };
            Marshal.StructureToPtr(hdr, hdrPtr, fDeleteOld: false);

            prepRc = waveOutPrepareHeader(handle, hdrPtr, HdrSize);
            if (prepRc == 0)
            {
                writeRc = waveOutWrite(handle, hdrPtr, HdrSize);
                if (writeRc == 0)
                {
                    var sw = System.Diagnostics.Stopwatch.StartNew();
                    while (sw.ElapsedMilliseconds < 900)
                    {
                        finalFlags = (uint)Marshal.ReadInt32(hdrPtr, HdrFlagsOffset);
                        if ((finalFlags & WHDR_DONE) != 0)
                        {
                            doneFlag = true;
                            break;
                        }
                        Thread.Sleep(25);
                    }
                    elapsedMs = (int)sw.ElapsedMilliseconds;
                }
                waveOutUnprepareHeader(handle, hdrPtr, HdrSize);
            }
        }
        catch (Exception ex)
        {
            playEx = ex;
        }
        finally
        {
            Marshal.FreeHGlobal(hdrPtr);
            pin.Free();
            try { waveOutReset(handle); } catch { }
            try { waveOutClose(handle); } catch { }
        }

        bool ok = playEx == null && prepRc == 0 && writeRc == 0;
        diagnosticReport =
            $"Device: {devName} (req={deviceId}, used={usedId}, devs={numDevs})\n" +
            $"Format: {usedRate} Hz stereo 16-bit PCM (fmtSz={Marshal.SizeOf<WAVEFORMATEX>()}, hdrSz={HdrSize})\n" +
            $"waveOutOpen: {DescribeError(openRc)}\n" +
            $"Volume: 0x{volBefore:X8} (rc={getVolRc}) → 0x{volAfter:X8} (setRc={setVolRc})\n" +
            $"Prepare: {DescribeError(prepRc)} · Write: {DescribeError(writeRc)}\n" +
            $"Playback: done={doneFlag}, flags=0x{finalFlags:X}, {elapsedMs} ms" +
            (playEx != null ? $"\nException: {playEx.Message}" : string.Empty);

        if (!ok)
        {
            PlayPlaySoundChime(out var psDetail);
            diagnosticReport += $"\nFallback: {psDetail}";
        }

        return ok;
    }

    public void Close()
    {
        lock (_lock)
        {
            CloseUnlocked();
        }
    }

    private void CloseUnlocked()
    {
        if (_waveOut == IntPtr.Zero) return;
        try { waveOutReset(_waveOut); } catch { }

        for (int i = 0; i < BufferCount; i++)
        {
            if (_headerPtrs[i] != IntPtr.Zero)
            {
                try { waveOutUnprepareHeader(_waveOut, _headerPtrs[i], HdrSize); } catch { }
                Marshal.FreeHGlobal(_headerPtrs[i]);
                _headerPtrs[i] = IntPtr.Zero;
            }
            if (_dataHandles[i].IsAllocated)
            {
                _dataHandles[i].Free();
            }
        }

        try { waveOutClose(_waveOut); } catch { }
        _waveOut = IntPtr.Zero;
    }

    public void Dispose() => Close();
}
