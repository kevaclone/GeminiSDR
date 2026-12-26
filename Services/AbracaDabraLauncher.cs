using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.Json;

namespace RtlSdrStudio.Services;

public sealed class AbracaDabraLauncher
{
    public const string ReleasesUrl = "https://github.com/KejPi/AbracaDABra/releases";

    private sealed class ExternalDabSettings
    {
        public string AbracaDabraPath { get; set; } = string.Empty;
    }

    private readonly object _lock = new();
    private Process? _process;
    private string? _activeExePath;

    public event Action? SessionEnded;

    public bool IsRunning
    {
        get
        {
            lock (_lock)
            {
                return _process != null && !_process.HasExited;
            }
        }
    }

    public string? ActiveExePath
    {
        get
        {
            lock (_lock)
            {
                return _activeExePath;
            }
        }
    }

    private static string SettingsFilePath
    {
        get
        {
            var dir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                "RtlSdrStudio");
            return Path.Combine(dir, "external_dab.json");
        }
    }

    public static string LoadSavedPath()
    {
        try
        {
            var path = SettingsFilePath;
            if (!File.Exists(path)) return string.Empty;
            var json = File.ReadAllText(path);
            var settings = JsonSerializer.Deserialize<ExternalDabSettings>(json);
            return settings?.AbracaDabraPath?.Trim() ?? string.Empty;
        }
        catch
        {
            return string.Empty;
        }
    }

    public static void SavePath(string? exePath)
    {
        try
        {
            var file = SettingsFilePath;
            var dir = Path.GetDirectoryName(file);
            if (!string.IsNullOrEmpty(dir))
                Directory.CreateDirectory(dir);
            var json = JsonSerializer.Serialize(new ExternalDabSettings
            {
                AbracaDabraPath = exePath?.Trim() ?? string.Empty
            }, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(file, json);
        }
        catch
        {
            // Non-fatal persistence error
        }
    }

    public static string? ResolveExecutable(string? customPath = null)
    {
        if (!string.IsNullOrWhiteSpace(customPath) && File.Exists(customPath))
            return Path.GetFullPath(customPath);

        var saved = LoadSavedPath();
        if (!string.IsNullOrWhiteSpace(saved) && File.Exists(saved))
            return Path.GetFullPath(saved);

        var appDir = Path.GetDirectoryName(Environment.ProcessPath) ?? AppContext.BaseDirectory;
        var baseDir = AppContext.BaseDirectory;
        var localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var userProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        var pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        var pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);

        var candidates = new List<string>
        {
            Path.Combine(appDir, "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(appDir, "lib", "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(appDir, "AbracaDABra.exe"),
            Path.Combine(appDir, "lib", "AbracaDABra.exe"),
            Path.Combine(baseDir, "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(baseDir, "lib", "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(baseDir, "AbracaDABra.exe"),
            Path.Combine(pf, "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(pf86, "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(localApp, "Programs", "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(localApp, "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(userProfile, "Desktop", "AbracaDABra", "AbracaDABra.exe"),
            Path.Combine(userProfile, "Downloads", "AbracaDABra", "AbracaDABra.exe"),
        };

        foreach (var candidate in candidates)
        {
            try
            {
                if (File.Exists(candidate))
                    return Path.GetFullPath(candidate);
            }
            catch { }
        }

        // Probe extracted AbracaDABra* folders directly under Downloads and Desktop
        foreach (var root in new[] { Path.Combine(userProfile, "Downloads"), Path.Combine(userProfile, "Desktop") })
        {
            try
            {
                if (!Directory.Exists(root)) continue;
                foreach (var dir in Directory.EnumerateDirectories(root, "AbracaDABra*"))
                {
                    var exe = Path.Combine(dir, "AbracaDABra.exe");
                    if (File.Exists(exe))
                        return Path.GetFullPath(exe);
                }
            }
            catch { }
        }

        return null;
    }

    public bool Launch(SdrEngine engine, string? customPath, out string error)
    {
        error = string.Empty;

        lock (_lock)
        {
            if (_process != null && !_process.HasExited)
                return true;
        }

        var exePath = ResolveExecutable(customPath);
        if (string.IsNullOrEmpty(exePath))
        {
            error = $"AbracaDABra.exe was not found.\n\nDownload the Windows release from:\n{ReleasesUrl}\n\nExtract it (e.g. into lib\\AbracaDABra\\ or Program Files), or click Locate... to browse directly to AbracaDABra.exe.";
            return false;
        }

        SavePath(exePath);
        engine.Hardware.AbracaDabraPath = exePath;

        // Release RTL-SDR WinUSB handle before launching AbracaDABra
        engine.ReleaseHardwareForExternalApp();

        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = exePath,
                WorkingDirectory = Path.GetDirectoryName(exePath) ?? AppContext.BaseDirectory,
                UseShellExecute = true
            };

            var proc = Process.Start(psi);
            if (proc == null)
            {
                engine.ReclaimHardwareAfterExternalApp();
                error = "Windows did not return a process handle for AbracaDABra.exe.";
                return false;
            }

            proc.EnableRaisingEvents = true;
            proc.Exited += OnProcessExited;

            lock (_lock)
            {
                _process = proc;
                _activeExePath = exePath;
            }

            // Handle extremely fast exit race
            if (proc.HasExited)
            {
                OnProcessExited(proc, EventArgs.Empty);
            }

            return true;
        }
        catch (Exception ex)
        {
            engine.ReclaimHardwareAfterExternalApp();
            error = $"Failed to start AbracaDABra.exe: {ex.Message}";
            return false;
        }
    }

    public void StopAndReturn(SdrEngine engine)
    {
        Process? proc;
        lock (_lock)
        {
            proc = _process;
            _process = null;
            _activeExePath = null;
        }

        if (proc != null)
        {
            try
            {
                proc.Exited -= OnProcessExited;
                if (!proc.HasExited)
                {
                    try { proc.CloseMainWindow(); } catch { }
                    if (!proc.WaitForExit(2500))
                    {
                        try
                        {
                            proc.Kill(entireProcessTree: true);
                            proc.WaitForExit(1500);
                        }
                        catch { }
                    }
                }
            }
            catch { }
            finally
            {
                proc.Dispose();
            }
        }

        engine.ReclaimHardwareAfterExternalApp();
    }

    public void Detach()
    {
        Process? proc;
        lock (_lock)
        {
            proc = _process;
            _process = null;
            _activeExePath = null;
        }

        if (proc != null)
        {
            try { proc.Exited -= OnProcessExited; } catch { }
            try { proc.Dispose(); } catch { }
        }
    }

    private void OnProcessExited(object? sender, EventArgs e)
    {
        bool shouldNotify = false;
        Process? procToDispose = null;

        lock (_lock)
        {
            if (_process != null && ReferenceEquals(sender, _process))
            {
                procToDispose = _process;
                _process = null;
                _activeExePath = null;
                shouldNotify = true;
            }
        }

        if (procToDispose != null)
        {
            try { procToDispose.Exited -= OnProcessExited; } catch { }
            try { procToDispose.Dispose(); } catch { }
        }

        if (shouldNotify)
        {
            SessionEnded?.Invoke();
        }
    }
}
