using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace RtlSdrStudio.Services;

public sealed class RtlSdrNative : IDisposable
{
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate uint GetDeviceCountDelegate();
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int OpenDelegate(out IntPtr dev, uint index);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int CloseDelegate(IntPtr dev);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate IntPtr GetDeviceNameDelegate(uint index);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetCenterFreqDelegate(IntPtr dev, uint freq);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetSampleRateDelegate(IntPtr dev, uint rate);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetTunerGainModeDelegate(IntPtr dev, int manual);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetTunerGainDelegate(IntPtr dev, int gainTenthsDb);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetAgcModeDelegate(IntPtr dev, int on);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetFreqCorrectionDelegate(IntPtr dev, int ppm);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetDirectSamplingDelegate(IntPtr dev, int on);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int SetBiasTeeDelegate(IntPtr dev, int on);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int ResetBufferDelegate(IntPtr dev);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int ReadSyncDelegate(IntPtr dev, byte[] buf, int len, out int nRead);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate void ReadAsyncCallbackDelegate(IntPtr buf, uint len, IntPtr ctx);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int ReadAsyncDelegate(IntPtr dev, ReadAsyncCallbackDelegate cb, IntPtr ctx, uint bufNum, uint bufLen);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)]
    private delegate int CancelAsyncDelegate(IntPtr dev);

    private const int RingCapacity = 4 * 1024 * 1024; // 4 MB (~1.0 s @ 2.048 MSPS)
    private const uint AsyncBufCount = 16;          // 16 x 64 KB = 1 MB queued USB URBs (~256 ms headroom)
    private const uint AsyncBufLen = 65536;

    private IntPtr _libraryHandle = IntPtr.Zero;
    private IntPtr _deviceHandle = IntPtr.Zero;

    private GetDeviceCountDelegate? _getDeviceCount;
    private OpenDelegate? _open;
    private CloseDelegate? _close;
    private GetDeviceNameDelegate? _getDeviceName;
    private SetCenterFreqDelegate? _setCenterFreq;
    private SetSampleRateDelegate? _setSampleRate;
    private SetTunerGainModeDelegate? _setTunerGainMode;
    private SetTunerGainDelegate? _setTunerGain;
    private SetAgcModeDelegate? _setAgcMode;
    private SetFreqCorrectionDelegate? _setFreqCorrection;
    private SetDirectSamplingDelegate? _setDirectSampling;
    private SetBiasTeeDelegate? _setBiasTee;
    private ResetBufferDelegate? _resetBuffer;
    private ReadSyncDelegate? _readSync;
    private ReadAsyncDelegate? _readAsync;
    private CancelAsyncDelegate? _cancelAsync;
    private ReadAsyncCallbackDelegate? _asyncCallback; // pinned on instance so GC never collects while C calls back

    private readonly object _ringLock = new();
    private readonly object _asyncLifecycleLock = new();
    private readonly byte[] _ring = new byte[RingCapacity];
    private readonly byte[] _asyncScratch = new byte[262144];
    private int _ringHead;
    private int _ringTail;
    private int _ringCount;
    private long _droppedBytes;
    private Thread? _asyncThread;
    private volatile bool _asyncRunning;

    private const uint SEM_FAILCRITICALERRORS = 0x0001;
    private const uint SEM_NOOPENFILEERRORBOX = 0x8000;
    private const uint LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR = 0x00000100;
    private const uint LOAD_LIBRARY_SEARCH_DEFAULT_DIRS = 0x00001000;

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetThreadErrorMode(uint dwNewMode, out uint lpOldMode);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr LoadLibraryEx(string lpLibFileName, IntPtr hFile, uint dwFlags);

    public bool IsLibraryLoaded => _libraryHandle != IntPtr.Zero;
    public bool IsOpen => _deviceHandle != IntPtr.Zero;
    public bool SupportsAsync => _readAsync != null && _cancelAsync != null;
    public bool IsAsyncActive => _asyncRunning && _asyncThread != null && _asyncThread.IsAlive;
    public long DroppedBytes => Interlocked.Read(ref _droppedBytes);
    public int BufferedBytes { get { lock (_ringLock) return _ringCount; } }
    public string DeviceName { get; private set; } = "No Hardware Detected";
    public string LastLoadError { get; private set; } = string.Empty;
    public string LoadedLibraryPath { get; private set; } = string.Empty;

    public bool TryLoadLibrary()
    {
        if (IsLibraryLoaded) return true;
        LastLoadError = string.Empty;

        var baseDir = AppContext.BaseDirectory;
        var exeDir = Path.GetDirectoryName(Environment.ProcessPath) ?? baseDir;
        // Intentionally load ONLY from the app's own folder (never bare PATH names),
        // preventing collisions with unrelated installs such as SatDump\bin\rtlsdr.dll.
        var candidates = new System.Collections.Generic.List<string>
        {
            Path.Combine(exeDir, "rtlsdr.dll"),
            Path.Combine(exeDir, "librtlsdr.dll"),
            Path.Combine(exeDir, "lib", "rtlsdr.dll"),
            Path.Combine(exeDir, "lib", "librtlsdr.dll")
        };
        if (!string.Equals(Path.GetFullPath(baseDir), Path.GetFullPath(exeDir), StringComparison.OrdinalIgnoreCase))
        {
            candidates.Add(Path.Combine(baseDir, "rtlsdr.dll"));
            candidates.Add(Path.Combine(baseDir, "librtlsdr.dll"));
            candidates.Add(Path.Combine(baseDir, "lib", "rtlsdr.dll"));
            candidates.Add(Path.Combine(baseDir, "lib", "librtlsdr.dll"));
        }

        foreach (var path in candidates)
        {
            if (!File.Exists(path)) continue;

            var handle = LoadLibraryIsolated(path, out var errCode);
            if (handle == IntPtr.Zero)
            {
                LastLoadError = errCode switch
                {
                    127 => $"Failed to load {path} (Error 127: missing entry point — ensure matching x64 libusb-1.0.dll is in the same folder).",
                    126 => $"Failed to load {path} (Error 126: missing dependency — copy matching x64 libusb-1.0.dll into the same folder).",
                    193 => $"Failed to load {path} (Error 193: wrong architecture — use 64-bit x64 rtlsdr.dll and libusb-1.0.dll).",
                    _ => $"Failed to load {path} (Win32 error {errCode})."
                };
                continue;
            }

            _libraryHandle = handle;
            _getDeviceCount = Load<GetDeviceCountDelegate>("rtlsdr_get_device_count");
            _open = Load<OpenDelegate>("rtlsdr_open");
            _close = Load<CloseDelegate>("rtlsdr_close");
            _getDeviceName = Load<GetDeviceNameDelegate>("rtlsdr_get_device_name");
            _setCenterFreq = Load<SetCenterFreqDelegate>("rtlsdr_set_center_freq");
            _setSampleRate = Load<SetSampleRateDelegate>("rtlsdr_set_sample_rate");
            _setTunerGainMode = Load<SetTunerGainModeDelegate>("rtlsdr_set_tuner_gain_mode");
            _setTunerGain = Load<SetTunerGainDelegate>("rtlsdr_set_tuner_gain");
            _setAgcMode = Load<SetAgcModeDelegate>("rtlsdr_set_agc_mode");
            _setFreqCorrection = Load<SetFreqCorrectionDelegate>("rtlsdr_set_freq_correction");
            _setDirectSampling = Load<SetDirectSamplingDelegate>("rtlsdr_set_direct_sampling");
            _setBiasTee = Load<SetBiasTeeDelegate>("rtlsdr_set_bias_tee");
            _resetBuffer = Load<ResetBufferDelegate>("rtlsdr_reset_buffer");
            _readSync = Load<ReadSyncDelegate>("rtlsdr_read_sync");
            _readAsync = Load<ReadAsyncDelegate>("rtlsdr_read_async");
            _cancelAsync = Load<CancelAsyncDelegate>("rtlsdr_cancel_async");

            if (_getDeviceCount != null && _open != null && _readSync != null)
            {
                LoadedLibraryPath = path;
                return true;
            }

            LastLoadError = $"Loaded {path}, but required RTL-SDR exports were missing.";
            NativeLibrary.Free(handle);
            _libraryHandle = IntPtr.Zero;
            ClearDelegates();
        }

        if (string.IsNullOrEmpty(LastLoadError))
            LastLoadError = $"No rtlsdr.dll found in:\n{exeDir}\nor:\n{Path.Combine(exeDir, "lib")}\nCopy x64 rtlsdr.dll, libusb-1.0.dll (and any companion DLLs from Release.zip\\x64) into that folder.";

        return false;
    }

    private static IntPtr LoadLibraryIsolated(string fullPath, out int win32Error)
    {
        win32Error = 0;
        var hasOldMode = SetThreadErrorMode(SEM_FAILCRITICALERRORS | SEM_NOOPENFILEERRORBOX, out var oldMode);
        try
        {
            var flags = LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR | LOAD_LIBRARY_SEARCH_DEFAULT_DIRS;
            var handle = LoadLibraryEx(fullPath, IntPtr.Zero, flags);
            if (handle == IntPtr.Zero)
                win32Error = Marshal.GetLastWin32Error();
            return handle;
        }
        finally
        {
            if (hasOldMode)
                SetThreadErrorMode(oldMode, out _);
        }
    }

    private void ClearDelegates()
    {
        _getDeviceCount = null;
        _open = null;
        _close = null;
        _getDeviceName = null;
        _setCenterFreq = null;
        _setSampleRate = null;
        _setTunerGainMode = null;
        _setTunerGain = null;
        _setAgcMode = null;
        _setFreqCorrection = null;
        _setDirectSampling = null;
        _setBiasTee = null;
        _resetBuffer = null;
        _readSync = null;
        _readAsync = null;
        _cancelAsync = null;
    }

    public int GetDeviceCount()
    {
        if (!TryLoadLibrary() || _getDeviceCount == null) return 0;
        try
        {
            return (int)_getDeviceCount();
        }
        catch
        {
            return 0;
        }
    }

    public bool TryOpen(uint index = 0)
    {
        Close();
        if (!TryLoadLibrary() || _open == null || _getDeviceCount == null) return false;

        uint count;
        try
        {
            count = _getDeviceCount();
        }
        catch (Exception ex)
        {
            LastLoadError = $"Loaded {LoadedLibraryPath}, but rtlsdr_get_device_count threw an error: {ex.Message}";
            return false;
        }

        if (count <= index)
        {
            LastLoadError = $"Loaded {LoadedLibraryPath} OK, but {count} RTL-SDR device(s) were detected.\nCheck that the dongle is plugged in and has the WinUSB driver installed via Zadig (select Bulk-In, Interface (Interface 0)).";
            return false;
        }

        try
        {
            int rc = _open(out var dev, index);
            if (rc != 0 || dev == IntPtr.Zero)
            {
                LastLoadError = $"Found {count} device(s) via {LoadedLibraryPath}, but rtlsdr_open returned error {rc}. Close any other SDR app (like SatDump/SDR#) using the dongle, or reinstall WinUSB via Zadig.";
                return false;
            }
            _deviceHandle = dev;

            var namePtr = _getDeviceName?.Invoke(index) ?? IntPtr.Zero;
            var name = namePtr != IntPtr.Zero ? Marshal.PtrToStringAnsi(namePtr) : null;
            DeviceName = !string.IsNullOrWhiteSpace(name) ? name : "RTL2832U USB Dongle";
            LastLoadError = string.Empty;

            _resetBuffer?.Invoke(_deviceHandle);
            return true;
        }
        catch (Exception ex)
        {
            _deviceHandle = IntPtr.Zero;
            LastLoadError = $"Error opening RTL-SDR device: {ex.Message}";
            return false;
        }
    }

    public void SetCenterFrequency(long freqHz)
    {
        if (!IsOpen) return;
        _setCenterFreq?.Invoke(_deviceHandle, (uint)Math.Clamp(freqHz, 100_000L, 1_800_000_000L));
    }

    public void SetSampleRate(int rateHz)
    {
        if (!IsOpen) return;
        _setSampleRate?.Invoke(_deviceHandle, (uint)Math.Clamp(rateHz, 225_001, 3_200_000));
    }

    public void SetGain(bool autoGain, double manualGainDb)
    {
        if (!IsOpen) return;
        _setTunerGainMode?.Invoke(_deviceHandle, autoGain ? 0 : 1);
        if (!autoGain)
        {
            _setTunerGain?.Invoke(_deviceHandle, (int)Math.Round(manualGainDb * 10.0));
        }
    }

    public void SetAgc(bool enabled) => _setAgcMode?.Invoke(_deviceHandle, enabled ? 1 : 0);
    public void SetPpm(int ppm) => _setFreqCorrection?.Invoke(_deviceHandle, ppm);
    public void SetDirectSampling(int mode) => _setDirectSampling?.Invoke(_deviceHandle, Math.Clamp(mode, 0, 2));
    public void SetBiasTee(bool enabled) => _setBiasTee?.Invoke(_deviceHandle, enabled ? 1 : 0);

    public bool StartAsync()
    {
        lock (_asyncLifecycleLock)
        {
            if (!IsOpen || !SupportsAsync) return false;
            if (IsAsyncActive) return true;

            lock (_ringLock)
            {
                _ringHead = 0;
                _ringTail = 0;
                _ringCount = 0;
            }
            Interlocked.Exchange(ref _droppedBytes, 0);

            _resetBuffer?.Invoke(_deviceHandle);
            _asyncCallback ??= OnAsyncData;

            var dev = _deviceHandle;
            var readAsync = _readAsync!;
            var cb = _asyncCallback;
            _asyncRunning = true;

            _asyncThread = new Thread(() =>
            {
                try
                {
                    readAsync(dev, cb, IntPtr.Zero, AsyncBufCount, AsyncBufLen);
                }
                catch
                {
                    // Device closed or cancelled
                }
                finally
                {
                    _asyncRunning = false;
                }
            })
            {
                IsBackground = true,
                Priority = ThreadPriority.Highest,
                Name = "RtlSdrUsbAsync"
            };
            _asyncThread.Start();
            return true;
        }
    }

    public void StopAsync()
    {
        lock (_asyncLifecycleLock)
        {
            var thread = _asyncThread;
            var dev = _deviceHandle;
            _asyncRunning = false;

            if (dev != IntPtr.Zero && _cancelAsync != null)
            {
                try { _cancelAsync(dev); } catch { }
            }

            if (thread != null && thread.IsAlive && thread != Thread.CurrentThread)
            {
                thread.Join(2000);
            }
            _asyncThread = null;
        }
    }

    private void OnAsyncData(IntPtr buf, uint len, IntPtr ctx)
    {
        if (!_asyncRunning || buf == IntPtr.Zero || len < 2) return;

        int remaining = (int)Math.Min(len, int.MaxValue) & ~1;
        int offset = 0;

        while (remaining > 0 && _asyncRunning)
        {
            int chunk = Math.Min(remaining, _asyncScratch.Length) & ~1;
            if (chunk <= 0) break;

            Marshal.Copy(IntPtr.Add(buf, offset), _asyncScratch, 0, chunk);
            offset += chunk;
            remaining -= chunk;

            lock (_ringLock)
            {
                int free = RingCapacity - _ringCount;
                if (chunk > free)
                {
                    // Drop oldest even-aligned bytes so I/Q pairs never swap and newest packets remain contiguous
                    int drop = (chunk - free + 1) & ~1;
                    if (drop > _ringCount) drop = _ringCount & ~1;
                    _ringHead = (_ringHead + drop) % RingCapacity;
                    _ringCount -= drop;
                    Interlocked.Add(ref _droppedBytes, drop);
                }

                int firstPart = Math.Min(chunk, RingCapacity - _ringTail);
                Buffer.BlockCopy(_asyncScratch, 0, _ring, _ringTail, firstPart);
                int secondPart = chunk - firstPart;
                if (secondPart > 0)
                    Buffer.BlockCopy(_asyncScratch, firstPart, _ring, 0, secondPart);

                _ringTail = (_ringTail + chunk) % RingCapacity;
                _ringCount += chunk;
            }
        }
    }

    public int ReadBufferedSamples(byte[] dest, int minBytes, int maxBytes)
    {
        int alignedMax = Math.Min(maxBytes, dest.Length) & ~1;
        int alignedMin = (minBytes + 1) & ~1;
        if (alignedMax <= 0) return 0;

        lock (_ringLock)
        {
            int avail = _ringCount & ~1;
            if (avail < alignedMin) return 0;

            int toRead = Math.Min(alignedMax, avail);
            int firstPart = Math.Min(toRead, RingCapacity - _ringHead);
            Buffer.BlockCopy(_ring, _ringHead, dest, 0, firstPart);
            int secondPart = toRead - firstPart;
            if (secondPart > 0)
                Buffer.BlockCopy(_ring, 0, dest, firstPart, secondPart);

            _ringHead = (_ringHead + toRead) % RingCapacity;
            _ringCount -= toRead;
            return toRead;
        }
    }

    public int ReadSamples(byte[] buffer, int length)
    {
        if (IsAsyncActive)
            return ReadBufferedSamples(buffer, 0, length);
        if (!IsOpen || _readSync == null) return 0;
        var status = _readSync(_deviceHandle, buffer, length, out var read);
        return status == 0 ? (read & ~1) : -1;
    }

    public void Close()
    {
        StopAsync();
        if (_deviceHandle != IntPtr.Zero)
        {
            try { _close?.Invoke(_deviceHandle); } catch { }
            _deviceHandle = IntPtr.Zero;
        }
    }

    public void Dispose()
    {
        Close();
    }

    private T? Load<T>(string name) where T : Delegate
    {
        if (_libraryHandle == IntPtr.Zero) return null;
        if (NativeLibrary.TryGetExport(_libraryHandle, name, out var ptr))
            return Marshal.GetDelegateForFunctionPointer<T>(ptr);
        return null;
    }
}
