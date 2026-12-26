using System;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Views;

public partial class HardwareSettingsWindow : Window
{
    private readonly SdrEngine _engine;

    public HardwareSettingsWindow(SdrEngine engine)
    {
        InitializeComponent();
        _engine = engine;
        LoadFromConfig(_engine.Hardware);
        TxtDeviceStatus.Text = "Active Device: " + _engine.DeviceName;
    }

    private void LoadFromConfig(HardwareConfig cfg)
    {
        foreach (ComboBoxItem item in CmbSampleRate.Items)
        {
            if (item.Tag is string tag && int.TryParse(tag, out int rate) && rate == cfg.SampleRateHz)
            {
                CmbSampleRate.SelectedItem = item;
                break;
            }
        }
        ChkAutoGain.IsChecked = cfg.AutoGain;
        SldGain.Value = cfg.ManualGainDb;
        SldGain.IsEnabled = !cfg.AutoGain;
        TxtGain.Text = string.Format("{0:F1} dB", cfg.ManualGainDb);
        ChkRtlAgc.IsChecked = cfg.RtlAgc;
        ChkBiasT.IsChecked = cfg.BiasTee;
        CmbDirectSampling.SelectedIndex = Math.Clamp(cfg.DirectSamplingMode, 0, 2);
        TxtPpm.Text = cfg.PpmCorrection.ToString();

        var devices = WaveOutAudioPlayer.GetOutputDevices();
        CmbAudioDevice.ItemsSource = devices;
        var selected = devices.Find(d => d.DeviceId == cfg.AudioOutputDeviceId) ?? devices[0];
        CmbAudioDevice.SelectedItem = selected;

        TxtAbracaPath.Text = !string.IsNullOrWhiteSpace(cfg.AbracaDabraPath)
            ? cfg.AbracaDabraPath
            : (AbracaDabraLauncher.ResolveExecutable() ?? string.Empty);
    }

    private void BtnBrowseAbraca_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new OpenFileDialog
        {
            Title = "Locate AbracaDABra.exe",
            Filter = "AbracaDABra Executable|AbracaDABra.exe|Executables|*.exe"
        };
        if (dlg.ShowDialog() == true)
        {
            TxtAbracaPath.Text = dlg.FileName;
        }
    }

    private async void BtnTestAudio_Click(object sender, RoutedEventArgs e)
    {
        int devId = (CmbAudioDevice.SelectedItem as AudioOutputDevice)?.DeviceId ?? -1;
        BtnTestAudio.IsEnabled = false;
        BtnTestAudio.Content = "...";
        try
        {
            var result = await System.Threading.Tasks.Task.Run(() =>
            {
                bool ok = WaveOutAudioPlayer.PlayTestChime(devId, out var report);
                return (ok, report);
            });

            if (!result.ok)
            {
                MessageBox.Show(
                    result.report + "\n\nCheck Windows Settings → System → Sound → Volume mixer to verify RtlSdrStudio is not muted or routed to another output.",
                    "Audio Output Test (Error)",
                    MessageBoxButton.OK,
                    MessageBoxImage.Warning);
            }
            else
            {
                var answer = MessageBox.Show(
                    result.report + "\n\nDid you hear the 2-note chime?\nClick 'No' to test the alternate PlaySoundW path.",
                    "Audio Output Test",
                    MessageBoxButton.YesNo,
                    MessageBoxImage.Question);

                if (answer == MessageBoxResult.No)
                {
                    var psDetail = await System.Threading.Tasks.Task.Run(() =>
                    {
                        WaveOutAudioPlayer.PlayPlaySoundChime(out var d);
                        return d;
                    });

                    MessageBox.Show(
                        psDetail + "\n\nIf you STILL heard no chime, open Windows Settings → System → Sound → Volume mixer (or sndvol.exe) and check that RtlSdrStudio.exe is unmuted and routed to your active speakers.",
                        "PlaySoundW Fallback Test",
                        MessageBoxButton.OK,
                        MessageBoxImage.Information);
                }
            }
        }
        finally
        {
            BtnTestAudio.Content = "Test";
            BtnTestAudio.IsEnabled = true;
        }
    }

    private void ChkAutoGain_Changed(object sender, RoutedEventArgs e)
    {
        if (SldGain != null) SldGain.IsEnabled = ChkAutoGain.IsChecked != true;
    }

    private void SldGain_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (TxtGain != null) TxtGain.Text = string.Format("{0:F1} dB", e.NewValue);
    }

    private void BtnDetect_Click(object sender, RoutedEventArgs e)
    {
        bool found = _engine.TryDetectHardware();
        TxtDeviceStatus.Text = "Active Device: " + _engine.DeviceName;
        var detail = string.IsNullOrWhiteSpace(_engine.HardwareStatusDetail)
            ? "Ensure matching x64 rtlsdr.dll + libusb-1.0.dll are in the app folder (or lib\\ subfolder) and the WinUSB driver is installed via Zadig."
            : _engine.HardwareStatusDetail;
        MessageBox.Show(
            found
                ? "Live RTL2832U dongle connected successfully!"
                : $"No live RTL2832U dongle detected.\n\n{detail}\n\nContinuing in RF Simulator mode.",
            "Hardware Detection",
            MessageBoxButton.OK,
            found ? MessageBoxImage.Information : MessageBoxImage.Warning);
    }

    private void BtnApply_Click(object sender, RoutedEventArgs e)
    {
        int sampleRate = 2_048_000;
        if (CmbSampleRate.SelectedItem is ComboBoxItem srItem && srItem.Tag is string tag && int.TryParse(tag, out int parsed))
            sampleRate = parsed;

        int.TryParse(TxtPpm.Text.Trim(), out int ppm);

        int audioDevId = (CmbAudioDevice.SelectedItem as AudioOutputDevice)?.DeviceId ?? -1;

        string abracaPath = TxtAbracaPath.Text.Trim();
        AbracaDabraLauncher.SavePath(abracaPath);

        _engine.ApplyHardware(new HardwareConfig
        {
            SampleRateHz = sampleRate,
            AutoGain = ChkAutoGain.IsChecked == true,
            ManualGainDb = SldGain.Value,
            RtlAgc = ChkRtlAgc.IsChecked == true,
            BiasTee = ChkBiasT.IsChecked == true,
            DirectSamplingMode = Math.Clamp(CmbDirectSampling.SelectedIndex, 0, 2),
            PpmCorrection = Math.Clamp(ppm, -200, 200),
            AudioOutputDeviceId = audioDevId,
            AbracaDabraPath = abracaPath
        });

        DialogResult = true;
        Close();
    }

    private void BtnCancel_Click(object sender, RoutedEventArgs e) => Close();
}
