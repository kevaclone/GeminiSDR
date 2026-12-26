import { CSharpProjectFile } from '../../types';

export const WINDOWS_AND_MAIN_FILES: CSharpProjectFile[] = [
  {
    path: 'Views/MemoryBankWindow.xaml',
    title: 'Views/MemoryBankWindow.xaml (All 10 Memory Banks Manager)',
    category: 'xaml',
    description: 'Searchable dark-themed manager displaying all 10 memory banks (103 frequencies), custom add/delete, and CSV export.',
    content: `<Window x:Class="RtlSdrStudio.Views.MemoryBankWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Frequency Memory Banks"
        Width="1040"
        Height="640"
        MinWidth="820"
        MinHeight="500"
        WindowStartupLocation="CenterOwner"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="54" />
            <RowDefinition Height="*" />
            <RowDefinition Height="52" />
        </Grid.RowDefinitions>

        <!-- Header Bar -->
        <Border Grid.Row="0" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="16,0">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="280" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="Memory Banks" Foreground="#FBBF24" FontSize="16" FontWeight="Bold" />
                    <TextBlock x:Name="TxtTotals" Text="  ·  10 banks" Foreground="#94A3B8" FontSize="12" VerticalAlignment="Center" />
                </StackPanel>

                <TextBox x:Name="TxtSearch"
                         Grid.Column="1"
                         Height="30"
                         Margin="0,0,10,0"
                         VerticalContentAlignment="Center"
                         TextChanged="TxtSearch_TextChanged" />

                <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                    <Button Content="Export CSV" Height="30" Padding="12,0" Margin="0,0,8,0" Style="{StaticResource DarkButtonStyle}" Click="BtnExportCsv_Click" />
                    <Button Content="Close" Height="30" Padding="14,0" Style="{StaticResource DarkButtonStyle}" Click="BtnClose_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- Main Body: Banks Sidebar + Channels Table -->
        <Grid Grid.Row="1">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="250" />
                <ColumnDefinition Width="*" />
            </Grid.ColumnDefinitions>

            <!-- Bank List -->
            <Border Grid.Column="0" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,1,0" Padding="10">
                <ScrollViewer VerticalScrollBarVisibility="Auto">
                    <StackPanel x:Name="BankListPanel" />
                </ScrollViewer>
            </Border>

            <!-- Channels DataGrid -->
            <Grid Grid.Column="1" Margin="14,12,14,10">
                <Grid.RowDefinitions>
                    <RowDefinition Height="Auto" />
                    <RowDefinition Height="*" />
                </Grid.RowDefinitions>

                <StackPanel Margin="0,0,0,10">
                    <TextBlock x:Name="TxtBankTitle" Text="Brisbane DAB+ Digital Radio" Foreground="#F1F5F9" FontSize="15" FontWeight="Bold" />
                    <TextBlock x:Name="TxtBankDesc" Text="Select any channel and double-click or press Tune." Foreground="#94A3B8" FontSize="11.5" Margin="0,2,0,0" />
                </StackPanel>

                <DataGrid x:Name="ChannelsGrid"
                          Grid.Row="1"
                          AutoGenerateColumns="False"
                          IsReadOnly="True"
                          SelectionMode="Single"
                          HeadersVisibility="Column"
                          GridLinesVisibility="Horizontal"
                          HorizontalGridLinesBrush="#162032"
                          Background="#0A0F1A"
                          RowBackground="#0A0F1A"
                          AlternatingRowBackground="#0D1422"
                          Foreground="#E2E8F0"
                          BorderBrush="#1E293B"
                          BorderThickness="1"
                          RowHeight="30"
                          FontSize="12"
                          MouseDoubleClick="ChannelsGrid_MouseDoubleClick">
                    <DataGrid.ColumnHeaderStyle>
                        <Style TargetType="DataGridColumnHeader">
                            <Setter Property="Background" Value="#111927" />
                            <Setter Property="Foreground" Value="#94A3B8" />
                            <Setter Property="FontWeight" Value="SemiBold" />
                            <Setter Property="Padding" Value="8,6" />
                            <Setter Property="BorderBrush" Value="#1E293B" />
                            <Setter Property="BorderThickness" Value="0,0,0,1" />
                        </Style>
                    </DataGrid.ColumnHeaderStyle>
                    <DataGrid.Columns>
                        <DataGridTextColumn Header="MHz" Binding="{Binding FreqMhzDisplay}" Width="92">
                            <DataGridTextColumn.ElementStyle>
                                <Style TargetType="TextBlock">
                                    <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
                                    <Setter Property="Foreground" Value="#34D399" />
                                    <Setter Property="FontWeight" Value="SemiBold" />
                                    <Setter Property="VerticalAlignment" Value="Center" />
                                    <Setter Property="Padding" Value="6,0" />
                                </Style>
                            </DataGridTextColumn.ElementStyle>
                        </DataGridTextColumn>
                        <DataGridTextColumn Header="Name" Binding="{Binding Name}" Width="240" />
                        <DataGridTextColumn Header="Mode" Binding="{Binding ModeDisplay}" Width="66">
                            <DataGridTextColumn.ElementStyle>
                                <Style TargetType="TextBlock">
                                    <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
                                    <Setter Property="Foreground" Value="#38BDF8" />
                                    <Setter Property="VerticalAlignment" Value="Center" />
                                    <Setter Property="Padding" Value="4,0" />
                                </Style>
                            </DataGridTextColumn.ElementStyle>
                        </DataGridTextColumn>
                        <DataGridTextColumn Header="BW" Binding="{Binding BandwidthDisplay}" Width="86" />
                        <DataGridTextColumn Header="Location / Service" Binding="{Binding LocationOrService}" Width="*" />
                    </DataGrid.Columns>
                </DataGrid>
            </Grid>
        </Grid>

        <!-- Bottom Action Bar -->
        <Border Grid.Row="2" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="14,0">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="Save current frequency:" Foreground="#94A3B8" FontSize="12" VerticalAlignment="Center" Margin="0,0,8,0" />
                    <TextBox x:Name="TxtNewName" Width="210" Height="28" Margin="0,0,8,0" />
                    <Button Content="Add to Bank" Height="28" Padding="12,0" Style="{StaticResource DarkButtonStyle}" Background="#0A1811" BorderBrush="#047857" Foreground="#34D399" Click="BtnAddCurrent_Click" />
                    <Button x:Name="BtnDeleteCustom" Content="Delete Custom" Height="28" Padding="10,0" Margin="8,0,0,0" Style="{StaticResource DarkButtonStyle}" Background="#420E1D" BorderBrush="#9F1239" Foreground="#FDA4AF" Click="BtnDeleteCustom_Click" />
                </StackPanel>

                <Button Grid.Column="1" Content="Tune Selected" Height="30" Padding="18,0" Style="{StaticResource CyanPrimaryButtonStyle}" Click="BtnTuneSelected_Click" />
            </Grid>
        </Border>
    </Grid>
</Window>
`,
  },
  {
    path: 'Views/MemoryBankWindow.xaml.cs',
    title: 'Views/MemoryBankWindow.xaml.cs (Search, Save, Delete & CSV)',
    category: 'source',
    description: 'Backs the Memory Bank Manager window with instant cross-bank search and persistent JSON saves.',
    content: `using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using Microsoft.Win32;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Views;

public partial class MemoryBankWindow : Window
{
    private readonly MemoryStore _store;
    private readonly long _currentFreqHz;
    private readonly DemodMode _currentMode;
    private readonly int _currentBandwidthHz;
    private MemoryBank _selectedBank;

    public event Action<long, DemodMode, int>? TuneRequested;

    public MemoryBankWindow(MemoryStore store, long currentFreqHz, DemodMode currentMode, int currentBandwidthHz)
    {
        InitializeComponent();
        _store = store;
        _currentFreqHz = currentFreqHz;
        _currentMode = currentMode;
        _currentBandwidthHz = currentBandwidthHz;
        _selectedBank = _store.Banks[0];

        TxtNewName.Text = string.Format("Saved {0:F3} MHz", currentFreqHz / 1_000_000.0);
        RefreshBanksList();
        RefreshChannels();
    }

    private void RefreshBanksList()
    {
        BankListPanel.Children.Clear();
        TxtTotals.Text = string.Format("  ·  {0} banks  ·  {1} frequencies", _store.Banks.Count, _store.TotalChannelCount);

        foreach (var bank in _store.Banks)
        {
            var captured = bank;
            bool active = bank.Id == _selectedBank.Id;

            var grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            grid.Children.Add(new TextBlock
            {
                Text = bank.Name,
                Foreground = active ? Brushes.White : new SolidColorBrush(Color.FromRgb(203, 213, 225)),
                FontWeight = active ? FontWeights.SemiBold : FontWeights.Normal,
                FontSize = 12,
                TextTrimming = TextTrimming.CharacterEllipsis
            });

            var countText = new TextBlock
            {
                Text = bank.Channels.Count.ToString(),
                Foreground = active
                    ? new SolidColorBrush(Color.FromRgb(251, 191, 36))
                    : new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 11,
                Margin = new Thickness(8, 0, 0, 0)
            };
            Grid.SetColumn(countText, 1);
            grid.Children.Add(countText);

            var btn = new Button
            {
                Content = grid,
                Margin = new Thickness(0, 0, 0, 4),
                Padding = new Thickness(10, 8, 10, 8),
                HorizontalContentAlignment = HorizontalAlignment.Stretch,
                Background = active
                    ? new SolidColorBrush(Color.FromRgb(24, 34, 52))
                    : Brushes.Transparent,
                BorderBrush = active
                    ? new SolidColorBrush(Color.FromRgb(245, 158, 11))
                    : Brushes.Transparent,
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            btn.Click += (_, _) =>
            {
                _selectedBank = captured;
                TxtSearch.Text = string.Empty;
                RefreshBanksList();
                RefreshChannels();
            };

            BankListPanel.Children.Add(btn);
        }
    }

    private void RefreshChannels()
    {
        string q = TxtSearch.Text.Trim();
        List<MemoryChannel> items;

        if (string.IsNullOrEmpty(q))
        {
            TxtBankTitle.Text = _selectedBank.Name;
            TxtBankDesc.Text = _selectedBank.Description;
            items = _selectedBank.Channels.ToList();
        }
        else
        {
            TxtBankTitle.Text = string.Format("Search results for \\"{0}\\"", q);
            TxtBankDesc.Text = "Searching across all memory banks";
            items = _store.Banks
                .SelectMany(b => b.Channels)
                .Where(c =>
                    c.Name.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    c.FreqMhzDisplay.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    c.LocationOrService.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    c.Notes.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    c.TagsDisplay.Contains(q, StringComparison.OrdinalIgnoreCase))
                .ToList();
        }

        ChannelsGrid.ItemsSource = items;
        if (items.Count > 0) ChannelsGrid.SelectedIndex = 0;
    }

    private void TuneSelected()
    {
        if (ChannelsGrid.SelectedItem is MemoryChannel ch)
        {
            TuneRequested?.Invoke(ch.FreqHz, ch.Mode, ch.BandwidthHz);
            Close();
        }
    }

    private void TxtSearch_TextChanged(object sender, TextChangedEventArgs e) => RefreshChannels();
    private void ChannelsGrid_MouseDoubleClick(object sender, MouseButtonEventArgs e) => TuneSelected();
    private void BtnTuneSelected_Click(object sender, RoutedEventArgs e) => TuneSelected();
    private void BtnClose_Click(object sender, RoutedEventArgs e) => Close();

    private void BtnAddCurrent_Click(object sender, RoutedEventArgs e)
    {
        string name = TxtNewName.Text.Trim();
        if (string.IsNullOrEmpty(name))
            name = string.Format("Saved {0:F3} MHz", _currentFreqHz / 1_000_000.0);

        _store.AddCustomChannel(new MemoryChannel
        {
            BankId = _selectedBank.Id,
            Name = name,
            FreqHz = _currentFreqHz,
            Mode = _currentMode,
            BandwidthHz = _currentBandwidthHz,
            LocationOrService = "User saved",
            Notes = "Added from main VFO"
        });

        RefreshBanksList();
        RefreshChannels();
    }

    private void BtnDeleteCustom_Click(object sender, RoutedEventArgs e)
    {
        if (ChannelsGrid.SelectedItem is MemoryChannel ch)
        {
            if (!_store.DeleteCustomChannel(ch))
            {
                MessageBox.Show("Built-in channels cannot be deleted. Select a user-added channel.", "Memory Banks", MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
            RefreshBanksList();
            RefreshChannels();
        }
    }

    private void BtnExportCsv_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new SaveFileDialog
        {
            Title = "Export Memory Banks CSV",
            FileName = "rtl_sdr_memory_banks.csv",
            Filter = "CSV Files|*.csv"
        };
        if (dlg.ShowDialog() == true)
        {
            _store.ExportCsv(dlg.FileName);
            MessageBox.Show("Memory banks exported successfully.", "Export CSV", MessageBoxButton.OK, MessageBoxImage.Information);
        }
    }
}
`,
  },
  {
    path: 'Views/HardwareSettingsWindow.xaml',
    title: 'Views/HardwareSettingsWindow.xaml (RTL2832U Hardware Dialog)',
    category: 'xaml',
    description: 'Configure sample rate, tuner gain, AGC, direct sampling, PPM correction, Bias-T, and detect WinUSB dongles.',
    content: `<Window x:Class="RtlSdrStudio.Views.HardwareSettingsWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="RTL2832U Hardware &amp; Audio Settings"
        Width="500"
        Height="625"
        ResizeMode="NoResize"
        WindowStartupLocation="CenterOwner"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}">
    <Grid Margin="20">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto" />
            <RowDefinition Height="*" />
            <RowDefinition Height="Auto" />
        </Grid.RowDefinitions>

        <StackPanel Margin="0,0,0,16">
            <TextBlock Text="RTL2832U Hardware Configuration" FontSize="16" FontWeight="Bold" Foreground="#F1F5F9" />
            <TextBlock x:Name="TxtDeviceStatus" Text="Active Device: RF Simulator" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontSize="11.5" Margin="0,4,0,0" />
        </StackPanel>

        <StackPanel Grid.Row="1">
            <TextBlock Text="Sample Rate (MSPS)" Foreground="#94A3B8" FontSize="12" Margin="0,0,0,4" />
            <ComboBox x:Name="CmbSampleRate" Height="30" Margin="0,0,0,12">
                <ComboBoxItem Content="0.250 MSPS (250 kHz)" Tag="250000" />
                <ComboBoxItem Content="1.024 MSPS" Tag="1024000" />
                <ComboBoxItem Content="1.800 MSPS" Tag="1800000" />
                <ComboBoxItem Content="2.048 MSPS (Recommended / DAB+)" Tag="2048000" IsSelected="True" />
                <ComboBoxItem Content="2.400 MSPS" Tag="2400000" />
                <ComboBoxItem Content="2.560 MSPS" Tag="2560000" />
            </ComboBox>

            <CheckBox x:Name="ChkAutoGain" Content="Automatic Tuner Gain" Foreground="#E2E8F0" Margin="0,0,0,8" Checked="ChkAutoGain_Changed" Unchecked="ChkAutoGain_Changed" />

            <Grid Margin="0,0,0,12">
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="64" />
                </Grid.ColumnDefinitions>
                <Slider x:Name="SldGain" Minimum="0" Maximum="49.6" Value="32.8" TickFrequency="0.5" VerticalAlignment="Center" ValueChanged="SldGain_ValueChanged" />
                <TextBlock x:Name="TxtGain" Grid.Column="1" Text="32.8 dB" FontFamily="{StaticResource MonoFont}" Foreground="#FBBF24" HorizontalAlignment="Right" VerticalAlignment="Center" />
            </Grid>

            <CheckBox x:Name="ChkRtlAgc" Content="Enable RTL2832U Digital AGC" Foreground="#E2E8F0" Margin="0,0,0,8" />
            <CheckBox x:Name="ChkBiasT" Content="Enable Bias-T (5V LNA Power)" Foreground="#E2E8F0" Margin="0,0,0,12" />

            <TextBlock Text="Direct Sampling (HF Reception)" Foreground="#94A3B8" FontSize="12" Margin="0,0,0,4" />
            <ComboBox x:Name="CmbDirectSampling" Height="30" Margin="0,0,0,12">
                <ComboBoxItem Content="Disabled (Normal VHF/UHF Tuner)" Tag="0" IsSelected="True" />
                <ComboBoxItem Content="I-Branch Direct Sampling" Tag="1" />
                <ComboBoxItem Content="Q-Branch Direct Sampling (RTL-SDR Blog V3/V4)" Tag="2" />
            </ComboBox>

            <Grid Margin="0,0,0,12">
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="80" />
                </Grid.ColumnDefinitions>
                <TextBlock Text="Frequency Correction (PPM)" Foreground="#94A3B8" FontSize="12" VerticalAlignment="Center" />
                <TextBox x:Name="TxtPpm" Grid.Column="1" Text="0" TextAlignment="Right" FontFamily="{StaticResource MonoFont}" />
            </Grid>

            <TextBlock Text="Audio Output Device (Speakers / Headphones)" Foreground="#94A3B8" FontSize="12" Margin="0,0,0,4" />
            <Grid Margin="0,0,0,6">
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>
                <ComboBox x:Name="CmbAudioDevice" Height="30" Margin="0,0,8,0" />
                <Button x:Name="BtnTestAudio" Grid.Column="1" Content="Test" Width="64" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnTestAudio_Click" />
            </Grid>
            <TextBlock Text="Analog RF modes (WBFM/NBFM/AM/SSB/CW) play live demodulated audio through the selected device above." Foreground="#64748B" FontSize="10.5" TextWrapping="Wrap" Margin="0,0,0,10" />

            <TextBlock Text="External DAB+ Decoder (AbracaDABra.exe)" Foreground="#94A3B8" FontSize="12" Margin="0,0,0,4" />
            <Grid Margin="0,0,0,6">
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>
                <TextBox x:Name="TxtAbracaPath" Height="30" VerticalContentAlignment="Center" Margin="0,0,8,0" FontFamily="{StaticResource MonoFont}" FontSize="10.5" ToolTip="Path to AbracaDABra.exe (leave blank to auto-detect)" />
                <Button x:Name="BtnBrowseAbraca" Grid.Column="1" Content="Browse..." Width="76" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnBrowseAbraca_Click" />
            </Grid>
            <TextBlock Text="Auto-detects AbracaDABra.exe in lib\\AbracaDABra\\, Program Files, Downloads, or Desktop. Closing AbracaDABra returns control to RtlSdrStudio automatically." Foreground="#64748B" FontSize="10.5" TextWrapping="Wrap" Margin="0,0,0,10" />

            <TextBlock Text="Note: Place matching x64 rtlsdr.dll and libusb-1.0.dll in lib\\ (or beside RtlSdrStudio.exe) and install WinUSB via Zadig for live hardware." Foreground="#64748B" FontSize="10.5" TextWrapping="Wrap" />
        </StackPanel>

        <Grid Grid.Row="2" Margin="0,14,0,0">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto" />
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>

            <Button Content="Detect Dongle" Height="32" Padding="14,0" Style="{StaticResource DarkButtonStyle}" Click="BtnDetect_Click" />
            <StackPanel Grid.Column="2" Orientation="Horizontal">
                <Button Content="Cancel" Height="32" Padding="14,0" Margin="0,0,8,0" Style="{StaticResource DarkButtonStyle}" Click="BtnCancel_Click" />
                <Button Content="Apply" Height="32" Padding="18,0" Style="{StaticResource CyanPrimaryButtonStyle}" Click="BtnApply_Click" />
            </StackPanel>
        </Grid>
    </Grid>
</Window>
`,
  },
  {
    path: 'Views/HardwareSettingsWindow.xaml.cs',
    title: 'Views/HardwareSettingsWindow.xaml.cs (Hardware Dialog Logic)',
    category: 'source',
    description: 'Applies sample rate, gain, PPM, direct sampling, Bias-T, and probes live WinUSB RTL2832U devices.',
    content: `using System;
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
                    result.report + "\\n\\nCheck Windows Settings → System → Sound → Volume mixer to verify RtlSdrStudio is not muted or routed to another output.",
                    "Audio Output Test (Error)",
                    MessageBoxButton.OK,
                    MessageBoxImage.Warning);
            }
            else
            {
                var answer = MessageBox.Show(
                    result.report + "\\n\\nDid you hear the 2-note chime?\\nClick 'No' to test the alternate PlaySoundW path.",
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
                        psDetail + "\\n\\nIf you STILL heard no chime, open Windows Settings → System → Sound → Volume mixer (or sndvol.exe) and check that RtlSdrStudio.exe is unmuted and routed to your active speakers.",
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
            ? "Ensure matching x64 rtlsdr.dll + libusb-1.0.dll are in the app folder (or lib\\\\ subfolder) and the WinUSB driver is installed via Zadig."
            : _engine.HardwareStatusDetail;
        MessageBox.Show(
            found
                ? "Live RTL2832U dongle connected successfully!"
                : $"No live RTL2832U dongle detected.\\n\\n{detail}\\n\\nContinuing in RF Simulator mode.",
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
`,
  },
  {
    path: 'MainWindow.xaml',
    title: 'MainWindow.xaml (Smooth Dark Layout Matching Preview)',
    category: 'xaml',
    description: 'Main RTL-SDR Studio shell with header, Direct Entry keypad, step buttons, dual spectrum/waterfall, docked DAB+ panel, and S-meter bar.',
    content: `<Window x:Class="RtlSdrStudio.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:controls="clr-namespace:RtlSdrStudio.Controls"
        Title="RTL-SDR Studio"
        Width="1380"
        Height="840"
        MinWidth="1060"
        MinHeight="680"
        WindowStartupLocation="CenterScreen"
        Background="#070A0F"
        Foreground="#F1F5F9"
        FontFamily="{StaticResource UiFont}"
        Closing="Window_Closing">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="54" />
            <RowDefinition Height="*" />
            <RowDefinition Height="38" />
        </Grid.RowDefinitions>

        <!-- 1. Top Application Header -->
        <Border Grid.Row="0" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="14,0">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="Auto" />
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <!-- Brand Wordmark -->
                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <Border Width="30" Height="30" CornerRadius="7" Margin="0,0,10,0">
                        <Border.Background>
                            <LinearGradientBrush StartPoint="0,1" EndPoint="1,0">
                                <GradientStop Color="#0284C7" Offset="0" />
                                <GradientStop Color="#10B981" Offset="1" />
                            </LinearGradientBrush>
                        </Border.Background>
                        <TextBlock Text="RF" Foreground="White" FontWeight="Bold" FontSize="11" HorizontalAlignment="Center" VerticalAlignment="Center" />
                    </Border>
                    <TextBlock Text="RTL-SDR Studio" Foreground="#F8FAFC" FontSize="14.5" FontWeight="Bold" VerticalAlignment="Center" />
                </StackPanel>

                <!-- Header Quick Actions -->
                <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                    <Button x:Name="BtnAdsb"
                            Content="ADS-B"
                            Height="30"
                            Padding="12,0"
                            Margin="0,0,6,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Foreground="#7DD3FC"
                            BorderBrush="#1E3A5F"
                            ToolTip="Open 1090 MHz ADS-B Live Radar Map popup"
                            Click="BtnAdsb_Click" />

                    <Button x:Name="BtnAis"
                            Content="AIS"
                            Height="30"
                            Padding="12,0"
                            Margin="0,0,6,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Foreground="#34D399"
                            BorderBrush="#065F46"
                            ToolTip="Open Marine AIS (161.975 / 162.025 MHz) Live Chart popup"
                            Click="BtnAis_Click" />

                    <Button x:Name="BtnHfdl"
                            Content="HFDL"
                            Height="30"
                            Padding="12,0"
                            Margin="0,0,6,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Foreground="#FBBF24"
                            BorderBrush="#92400E"
                            ToolTip="Open HFDL Long-Range Aviation Map popup (1440 Hz monitor + dumphfdl UDP)"
                            Click="BtnHfdl_Click" />

                    <Button x:Name="BtnDabToggle"
                            Content="DAB+"
                            Height="30"
                            Padding="14,0"
                            Margin="0,0,8,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Foreground="#67E8F9"
                            BorderBrush="#1E3A5F"
                            Click="BtnDabToggle_Click" />

                    <Button x:Name="BtnMemoryBanks"
                            Content="Memory Banks"
                            Height="30"
                            Padding="14,0"
                            Margin="0,0,8,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Background="#2B1C06"
                            BorderBrush="#92400E"
                            Foreground="#FDE68A"
                            Click="BtnMemoryBanks_Click" />

                    <Button x:Name="BtnHardware"
                            Content="Hardware"
                            Height="30"
                            Padding="14,0"
                            Margin="0,0,8,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Click="BtnHardware_Click" />

                    <Button x:Name="BtnStartStop"
                            Content="Stop SDR"
                            Height="30"
                            Padding="16,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Background="#9F1239"
                            BorderBrush="#F43F5E"
                            Foreground="White"
                            Click="BtnStartStop_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- 2. Main Split Workspace: Left Control Sidebar + Center Spectrum/Waterfall + Docked DAB+ -->
        <Grid Grid.Row="1">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="332" />
                <ColumnDefinition Width="*" />
            </Grid.ColumnDefinitions>

            <!-- Left Control Sidebar -->
            <Border Grid.Column="0" Background="#0A0E17" BorderBrush="#1E293B" BorderThickness="0,0,1,0">
                <ScrollViewer VerticalScrollBarVisibility="Auto" Padding="10">
                    <StackPanel>

                        <!-- VFO Readout -->
                        <Border Background="#070A10" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="8" Padding="10,8" Margin="0,0,0,10">
                            <StackPanel>
                                <Grid Margin="0,0,0,3">
                                    <TextBlock Text="VFO TUNING" Foreground="#94A3B8" FontSize="10.5" FontWeight="Bold" />
                                    <TextBlock x:Name="TxtRxState" Text="RX READY" Foreground="#34D399" FontFamily="{StaticResource MonoFont}" FontSize="10.5" FontWeight="Bold" HorizontalAlignment="Right" />
                                </Grid>
                                <TextBlock x:Name="TxtVfoFreq"
                                           Text="101.100.000 MHz"
                                           Foreground="#34D399"
                                           FontFamily="{StaticResource MonoFont}"
                                           FontSize="22"
                                           FontWeight="Bold"
                                           HorizontalAlignment="Center" />
                            </StackPanel>
                        </Border>

                        <!-- Direct Entry Numeric Keypad (Matches Preview Screenshot!) -->
                        <Border Background="#080C14" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="8" Padding="9" Margin="0,0,0,10">
                            <StackPanel>
                                <Grid Margin="2,0,2,6">
                                    <TextBlock Text="DIRECT ENTRY" Foreground="#CBD5E1" FontSize="11.5" FontWeight="Bold" />
                                    <TextBlock x:Name="TxtEntryStatus" Text="Ready" Foreground="#34D399" FontFamily="{StaticResource MonoFont}" FontSize="11.5" FontWeight="Bold" HorizontalAlignment="Right" />
                                </Grid>

                                <UniformGrid Columns="3">
                                    <Button Content="1" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="1" />
                                    <Button Content="2" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="2" />
                                    <Button Content="3" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="3" />
                                    <Button Content="4" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="4" />
                                    <Button Content="5" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="5" />
                                    <Button Content="6" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="6" />
                                    <Button Content="7" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="7" />
                                    <Button Content="8" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="8" />
                                    <Button Content="9" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="9" />
                                    <Button Content="." Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="." />
                                    <Button Content="0" Style="{StaticResource KeypadDigitStyle}" Click="BtnKey_Click" Tag="0" />
                                    <Button Content="⌫" Style="{StaticResource KeypadRoseStyle}" Click="BtnKey_Click" Tag="BS" />
                                </UniformGrid>

                                <Grid Margin="0,2,0,8">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*" />
                                        <ColumnDefinition Width="2*" />
                                    </Grid.ColumnDefinitions>
                                    <Button Content="CLEAR" Style="{StaticResource KeypadRoseStyle}" Click="BtnKey_Click" Tag="CLR" />
                                    <Button Grid.Column="1" Content="↵  TUNE (ENTER)" Height="42" Margin="2.5" Style="{StaticResource CyanPrimaryButtonStyle}" FontFamily="{StaticResource MonoFont}" FontSize="12" Click="BtnKey_Click" Tag="ENTER" />
                                </Grid>

                                <!-- Quick Step Buttons (Amber Down / Emerald Up) -->
                                <Border BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="0,6,0,0">
                                    <UniformGrid Columns="4">
                                        <Button Content="-1M" Style="{StaticResource StepAmberButtonStyle}" Click="BtnStep_Click" Tag="-1000000" />
                                        <Button Content="+1M" Style="{StaticResource StepEmeraldButtonStyle}" Click="BtnStep_Click" Tag="1000000" />
                                        <Button Content="-100k" Style="{StaticResource StepAmberButtonStyle}" Click="BtnStep_Click" Tag="-100000" />
                                        <Button Content="+100k" Style="{StaticResource StepEmeraldButtonStyle}" Click="BtnStep_Click" Tag="100000" />
                                        <Button Content="-10k" Style="{StaticResource StepAmberButtonStyle}" Click="BtnStep_Click" Tag="-10000" />
                                        <Button Content="+10k" Style="{StaticResource StepEmeraldButtonStyle}" Click="BtnStep_Click" Tag="10000" />
                                        <Button Content="-1k" Style="{StaticResource StepAmberButtonStyle}" Click="BtnStep_Click" Tag="-1000" />
                                        <Button Content="+1k" Style="{StaticResource StepEmeraldButtonStyle}" Click="BtnStep_Click" Tag="1000" />
                                    </UniformGrid>
                                </Border>
                            </StackPanel>
                        </Border>

                        <!-- Demodulation Mode -->
                        <Border Background="#080C14" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="8" Padding="9" Margin="0,0,0,10">
                            <StackPanel>
                                <TextBlock Text="DEMODULATION MODE" Foreground="#94A3B8" FontSize="10.5" FontWeight="Bold" Margin="2,0,0,6" />
                                <UniformGrid x:Name="ModesGrid" Columns="3" Margin="0,0,0,8">
                                    <Button Content="WBFM" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="WBFM" />
                                    <Button Content="DAB+" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="DabPlus" />
                                    <Button Content="NBFM" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="NBFM" />
                                    <Button Content="AM" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="AM" />
                                    <Button Content="USB" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="USB" />
                                    <Button Content="LSB" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="LSB" />
                                    <Button Content="CW" Margin="2" Height="30" Style="{StaticResource DarkButtonStyle}" Click="BtnMode_Click" Tag="CW" />
                                </UniformGrid>

                                <Grid Margin="2,2,2,4">
                                    <TextBlock Text="Filter Bandwidth" Foreground="#94A3B8" FontSize="11.5" />
                                    <TextBlock x:Name="TxtBandwidth" Text="180.0 kHz" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11.5" HorizontalAlignment="Right" />
                                </Grid>
                                <Slider x:Name="SldBandwidth" Minimum="500" Maximum="250000" Value="180000" ValueChanged="SldBandwidth_ValueChanged" />
                            </StackPanel>
                        </Border>

                        <!-- Squelch & Audio Volume -->
                        <Border Background="#080C14" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="8" Padding="9" Margin="0,0,0,10">
                            <StackPanel>
                                <Grid Margin="2,0,2,4">
                                    <TextBlock Text="RF SQUELCH" Foreground="#94A3B8" FontSize="10.5" FontWeight="Bold" />
                                    <TextBlock x:Name="TxtSquelch" Text="-95 dBFS" Foreground="#FBBF24" FontFamily="{StaticResource MonoFont}" FontSize="11" HorizontalAlignment="Right" />
                                </Grid>
                                <Slider x:Name="SldSquelch" Minimum="-110" Maximum="-10" Value="-95" Margin="0,0,0,10" ValueChanged="SldSquelch_ValueChanged" />

                                <Grid Margin="2,0,2,4">
                                    <TextBlock Text="AUDIO OUTPUT" Foreground="#94A3B8" FontSize="10.5" FontWeight="Bold" VerticalAlignment="Center" />
                                    <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
                                        <TextBlock x:Name="TxtVolume" Text="70%" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,8,0" />
                                        <Button x:Name="BtnMute" Content="Mute" Height="22" Padding="8,0" FontSize="10.5" Style="{StaticResource DarkButtonStyle}" Click="BtnMute_Click" />
                                    </StackPanel>
                                </Grid>
                                <Slider x:Name="SldVolume" Minimum="0" Maximum="1" Value="0.7" ValueChanged="SldVolume_ValueChanged" />
                                <TextBlock x:Name="TxtAudioStatus" Text="Audio: starting..." Foreground="#64748B" FontFamily="{StaticResource MonoFont}" FontSize="9.5" Margin="2,5,0,0" TextTrimming="CharacterEllipsis" />
                            </StackPanel>
                        </Border>

                        <!-- Standard Presets -->
                        <TextBlock Text="STANDARD PRESETS" Foreground="#94A3B8" FontSize="10.5" FontWeight="Bold" Margin="2,0,0,6" />
                        <StackPanel x:Name="PresetsListPanel" />
                    </StackPanel>
                </ScrollViewer>
            </Border>

            <!-- Center Display Area: Waterfall + FM-RDS Bar + Docked DAB+ Panel Below -->
            <Grid Grid.Column="1">
                <Grid.RowDefinitions>
                    <RowDefinition Height="*" MinHeight="220" />
                    <RowDefinition Height="Auto" />
                    <RowDefinition Height="Auto" />
                </Grid.RowDefinitions>

                <controls:SpectrumWaterfallControl x:Name="SpectrumDisplay" Grid.Row="0" />

                <!-- Compact Live FM-RDS Bar (shown in WBFM mode) -->
                <Border x:Name="RdsBar" Grid.Row="1" Background="#0A101C" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="12,7" Visibility="Visible">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="*" />
                            <ColumnDefinition Width="Auto" />
                        </Grid.ColumnDefinitions>

                        <Border x:Name="RdsBadge" Background="#172033" BorderBrush="#334155" BorderThickness="1" CornerRadius="4" Padding="6,2" Margin="0,0,10,0" VerticalAlignment="Center">
                            <TextBlock x:Name="TxtRdsState" Text="RDS WAIT" Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="10" FontWeight="Bold" />
                        </Border>

                        <TextBlock x:Name="TxtRdsPs" Grid.Column="1" Text="--------" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontSize="13" FontWeight="Bold" VerticalAlignment="Center" Margin="0,0,12,0" />

                        <TextBlock x:Name="TxtRdsPi" Grid.Column="2" Text="PI: ----" Foreground="#CBD5E1" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,12,0" />

                        <TextBlock x:Name="TxtRdsPty" Grid.Column="3" Text="PTY: --" Foreground="#FBBF24" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,14,0" />

                        <TextBlock x:Name="TxtRdsRt" Grid.Column="4" Text="RT: Waiting for valid IEC 62106 57 kHz blocks..." Foreground="#BAE6FD" FontFamily="{StaticResource MonoFont}" FontSize="11" TextTrimming="CharacterEllipsis" VerticalAlignment="Center" Margin="0,0,12,0" />

                        <TextBlock x:Name="TxtRdsStats" Grid.Column="5" Text="Pilot: --  ·  0 blk" Foreground="#64748B" FontFamily="{StaticResource MonoFont}" FontSize="10" VerticalAlignment="Center" />
                    </Grid>
                </Border>

                <controls:DabDecoderPanel x:Name="DabPanel" Grid.Row="2" Visibility="Collapsed" />
            </Grid>
        </Grid>

        <!-- 3. Bottom Status & Segmented S-Meter Bar -->
        <Border Grid.Row="2" Background="#070A10" BorderBrush="#1E293B" BorderThickness="0,1,0,0" Padding="14,0">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock Text="S-METER:" Foreground="#CBD5E1" FontSize="11.5" FontWeight="SemiBold" VerticalAlignment="Center" Margin="0,0,6,0" />
                    <TextBlock x:Name="TxtSMeter" Text="S9 +27dB" Foreground="#34D399" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11.5" VerticalAlignment="Center" Margin="0,0,10,0" />

                    <!-- 15-Segment LED S-Meter Bar (Matches Screenshot!) -->
                    <Border Background="#0E1420" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="4" Padding="4,3" Margin="0,0,14,0">
                        <StackPanel x:Name="SMeterBarPanel" Orientation="Horizontal" />
                    </Border>

                    <TextBlock Text="RSSI: " Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
                    <TextBlock x:Name="TxtRssi" Text="-46.0 dBFS" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
                    <TextBlock Text="  |  SNR: " Foreground="#64748B" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
                    <TextBlock x:Name="TxtSnr" Text="38.0 dB" Foreground="#FBBF24" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
                </StackPanel>

                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock x:Name="TxtSampling" Text="SAMPLING: 2.048 MSPS (3.9 MB/s)" Foreground="#CBD5E1" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,16,0" />
                    <TextBlock x:Name="TxtFps" Text="GUI: 60.0 FPS" Foreground="#34D399" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,16,0" />
                    <Border Background="#0F172A" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="4" Padding="8,2">
                        <TextBlock x:Name="TxtDeviceBadge" Text="RF SIMULATOR" Foreground="#38BDF8" FontFamily="{StaticResource MonoFont}" FontSize="10.5" FontWeight="SemiBold" />
                    </Border>
                </StackPanel>
            </Grid>
        </Border>
    </Grid>
</Window>
`,
  },
  {
    path: 'MainWindow.xaml.cs',
    title: 'MainWindow.xaml.cs (Tuning, Keypad, Mode Logic & Docked DAB+)',
    category: 'source',
    description: 'Coordinates SdrEngine, MemoryStore, SpectrumWaterfallControl, and docked offline DAB+ DabDecoderPanel.',
    content: `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;
using RtlSdrStudio.Data;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;
using RtlSdrStudio.Views;

namespace RtlSdrStudio;

public partial class MainWindow : Window
{
    private readonly SdrEngine _engine = new();
    private readonly MemoryStore _memoryStore = new();
    private readonly AbracaDabraLauncher _abraca = new();
    private readonly DispatcherTimer _uiTimer;
    private readonly List<Border> _sMeterSegments = new();
    private readonly Stopwatch _fpsWatch = Stopwatch.StartNew();

    private long _centerFreqHz = 101_100_000L;
    private long _tunedFreqHz = 101_100_000L;
    private DemodMode _mode = DemodMode.WBFM;
    private int _bandwidthHz = 180_000;
    private bool _isMuted;
    private string _entryBuffer = string.Empty;
    private SpectrumFrame? _pendingFrame;
    private int _frameCount;
    private int _rdsUiTick;
    private double _displayFps = 60.0;

    private AdsbMapWindow? _adsbWin;
    private AisMapWindow? _aisWin;
    private HfdlMapWindow? _hfdlWin;

    private static readonly int[] SpanRates = { 250_000, 1_024_000, 1_800_000, 2_000_000, 2_048_000, 2_400_000, 2_560_000 };

    public MainWindow()
    {
        InitializeComponent();

        BuildSMeterSegments();
        BuildStandardPresetsList();

        SpectrumDisplay.FrequencyRequested += TuneTo;
        SpectrumDisplay.SpanZoomRequested += AdjustSpan;

        DabPanel.Attach(_engine.DabDecoder);
        DabPanel.SetExternalDabState(false, AbracaDabraLauncher.ResolveExecutable(_engine.Hardware.AbracaDabraPath));
        DabPanel.TuneEnsembleRequested += freq => TuneTo(freq, DemodMode.DabPlus, 1_536_000);
        DabPanel.LaunchAbracaRequested += LaunchAbracaDabra;
        DabPanel.ReturnFromAbracaRequested += ReturnFromAbracaDabra;
        DabPanel.BrowseAbracaRequested += BrowseAbracaDabra;
        DabPanel.CloseRequested += () =>
        {
            if (_abraca.IsRunning)
                ReturnFromAbracaDabra();
            TuneTo(101_100_000L, DemodMode.WBFM, 180_000);
        };
        _abraca.SessionEnded += () => Dispatcher.BeginInvoke(OnAbracaDabraExited);

        _engine.SpectrumReady += frame => _pendingFrame = frame;
        _engine.TryDetectHardware();
        _engine.Start();

        UpdateUiFromTuning();

        _uiTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(33) };
        _uiTimer.Tick += UiTimer_Tick;
        _uiTimer.Start();
    }

    private void BuildSMeterSegments()
    {
        SMeterBarPanel.Children.Clear();
        _sMeterSegments.Clear();
        for (int i = 0; i < 15; i++)
        {
            var seg = new Border
            {
                Width = 6,
                Height = 12,
                CornerRadius = new CornerRadius(1.5),
                Margin = new Thickness(1, 0, 1, 0),
                Background = new SolidColorBrush(Color.FromRgb(30, 41, 59))
            };
            _sMeterSegments.Add(seg);
            SMeterBarPanel.Children.Add(seg);
        }
    }

    private void BuildStandardPresetsList()
    {
        PresetsListPanel.Children.Clear();
        foreach (var band in BandsData.StandardBands)
        {
            var captured = band;
            var grid = new Grid();
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            var left = new StackPanel();
            left.Children.Add(new TextBlock
            {
                Text = band.Name,
                Foreground = new SolidColorBrush(Color.FromRgb(226, 232, 240)),
                FontSize = 11.5,
                FontWeight = FontWeights.SemiBold,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            left.Children.Add(new TextBlock
            {
                Text = band.Category,
                Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontSize = 10
            });
            grid.Children.Add(left);

            var badge = new TextBlock
            {
                Text = band.ModeDisplay,
                Foreground = new SolidColorBrush(Color.FromRgb(56, 189, 248)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10.5,
                FontWeight = FontWeights.Bold,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(8, 0, 0, 0)
            };
            Grid.SetColumn(badge, 1);
            grid.Children.Add(badge);

            var btn = new Button
            {
                Content = grid,
                Margin = new Thickness(0, 0, 0, 5),
                Padding = new Thickness(9, 7, 9, 7),
                HorizontalContentAlignment = HorizontalAlignment.Stretch,
                Style = (Style)FindResource("DarkButtonStyle"),
                Background = new SolidColorBrush(Color.FromRgb(12, 18, 29)),
                BorderBrush = new SolidColorBrush(Color.FromRgb(30, 41, 59))
            };
            btn.Click += (_, _) => TuneTo(captured.FreqHz, captured.Mode, captured.BandwidthHz);
            PresetsListPanel.Children.Add(btn);
        }
    }

    private void TuneTo(long freqHz) => TuneTo(freqHz, _mode, _bandwidthHz);

    private void TuneTo(long freqHz, DemodMode mode, int bandwidthHz)
    {
        if (mode != DemodMode.DabPlus && _abraca.IsRunning)
            ReturnFromAbracaDabra();

        _tunedFreqHz = Math.Clamp(freqHz, 100_000L, 1_800_000_000L);
        _mode = mode;
        _bandwidthHz = Math.Max(200, bandwidthHz);

        long halfSpan = (long)(_engine.Hardware.SampleRateHz * 0.45);
        if (Math.Abs(_tunedFreqHz - _centerFreqHz) > halfSpan)
            _centerFreqHz = _tunedFreqHz;

        // Adjust bandwidth slider range cleanly per mode
        SldBandwidth.Maximum = _mode == DemodMode.DabPlus ? 1_750_000 : _mode == DemodMode.WBFM ? 250_000 : 30_000;
        SldBandwidth.Value = Math.Clamp(_bandwidthHz, SldBandwidth.Minimum, SldBandwidth.Maximum);

        _engine.UpdateTuning(_centerFreqHz, _tunedFreqHz, _mode, _bandwidthHz);
        UpdateUiFromTuning();
    }

    private void UpdateUiFromTuning()
    {
        long mhz = _tunedFreqHz / 1_000_000L;
        long khz = (_tunedFreqHz % 1_000_000L) / 1_000L;
        long hz = _tunedFreqHz % 1_000L;
        TxtVfoFreq.Text = string.Format("{0:D3}.{1:D3}.{2:D3} MHz", mhz, khz, hz);

        TxtBandwidth.Text = _bandwidthHz >= 1_000_000
            ? string.Format("{0:F3} MHz", _bandwidthHz / 1_000_000.0)
            : string.Format("{0:F1} kHz", _bandwidthHz / 1_000.0);

        SpectrumDisplay.UpdateTuningState(_centerFreqHz, _tunedFreqHz, _engine.Hardware.SampleRateHz, _bandwidthHz);

        bool showDab = _mode == DemodMode.DabPlus || (_tunedFreqHz >= 174_000_000L && _tunedFreqHz <= 240_000_000L);
        DabPanel.Visibility = showDab ? Visibility.Visible : Visibility.Collapsed;
        RdsBar.Visibility = _mode == DemodMode.WBFM ? Visibility.Visible : Visibility.Collapsed;

        // Highlight active mode button
        foreach (UIElement el in ModesGrid.Children)
        {
            if (el is Button b && b.Tag is string tag && Enum.TryParse<DemodMode>(tag, out var m))
            {
                bool active = m == _mode;
                b.Background = active
                    ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
                    : new SolidColorBrush(Color.FromRgb(15, 23, 38));
                b.BorderBrush = active
                    ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
                    : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                b.Foreground = active
                    ? Brushes.White
                    : new SolidColorBrush(Color.FromRgb(103, 232, 249));
            }
        }

        // Header DAB+ toggle highlight
        BtnDabToggle.Background = showDab
            ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
            : new SolidColorBrush(Color.FromRgb(19, 27, 44));
        BtnDabToggle.BorderBrush = showDab
            ? new SolidColorBrush(Color.FromRgb(34, 211, 238))
            : new SolidColorBrush(Color.FromRgb(30, 58, 95));
        BtnDabToggle.Foreground = showDab
            ? Brushes.White
            : new SolidColorBrush(Color.FromRgb(103, 232, 249));

    }

    private void UiTimer_Tick(object? sender, EventArgs e)
    {
        var frame = _pendingFrame;
        if (frame != null)
        {
            _pendingFrame = null;
            SpectrumDisplay.PushFrame(frame);

            double rssi = frame.RssiDbfs;
            double snr = frame.SnrDb;
            double norm = Math.Clamp((rssi + 105.0) / 75.0, 0.0, 1.0);
            int sUnits = Math.Clamp((int)(norm * 9.0), 1, 9);
            int overNine = rssi > -73.0 ? (int)Math.Round(rssi - (-73.0)) : 0;

            TxtSMeter.Text = overNine > 0 ? string.Format("S9 +{0}dB", overNine) : string.Format("S{0}", sUnits);
            TxtRssi.Text = string.Format("{0:F1} dBFS", rssi);
            TxtSnr.Text = string.Format("{0:F1} dB", snr);

            for (int i = 0; i < 15; i++)
            {
                if (i < 9)
                {
                    _sMeterSegments[i].Background = (i + 1) <= sUnits
                        ? new SolidColorBrush(Color.FromRgb(16, 185, 129))
                        : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                }
                else
                {
                    int plusLevel = (i - 8) * 10;
                    _sMeterSegments[i].Background = overNine >= plusLevel
                        ? new SolidColorBrush(Color.FromRgb(244, 63, 94))
                        : new SolidColorBrush(Color.FromRgb(30, 41, 59));
                }
            }

            double rateMsps = _engine.Hardware.SampleRateHz / 1_000_000.0;
            double mbps = (_engine.Hardware.SampleRateHz * 2.0) / (1024.0 * 1024.0);
            TxtSampling.Text = string.Format("SAMPLING: {0:F3} MSPS ({1:F1} MB/s)", rateMsps, mbps);
            TxtDeviceBadge.Text = !_engine.IsStreaming ? "STANDBY" : frame.IsLiveHardware ? "LIVE DONGLE" : "RF SIMULATOR";
            TxtDeviceBadge.Foreground = frame.IsLiveHardware
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : new SolidColorBrush(Color.FromRgb(56, 189, 248));
            TxtAudioStatus.Text = _engine.AudioStatusText;
            TxtAudioStatus.Foreground = _engine.AudioStatusText.StartsWith("OUT:")
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : _engine.AudioStatusText.Contains("ERR") || _engine.AudioStatusText == "MUTED"
                    ? new SolidColorBrush(Color.FromRgb(251, 113, 133))
                    : new SolidColorBrush(Color.FromRgb(251, 191, 36));

            _frameCount++;
            if (_fpsWatch.ElapsedMilliseconds >= 1000)
            {
                _displayFps = Math.Min(60.0, _frameCount * 1000.0 / _fpsWatch.ElapsedMilliseconds * 2.0);
                TxtFps.Text = string.Format("GUI: {0:F1} FPS", _displayFps);
                _frameCount = 0;
                _fpsWatch.Restart();
            }
        }

        if (DabPanel.Visibility == Visibility.Visible)
        {
            DabPanel.RefreshAll();
        }

        if (RdsBar.Visibility == Visibility.Visible && (++_rdsUiTick % 8 == 0))
        {
            var rds = _engine.RdsDecoder.GetSnapshot();
            TxtRdsState.Text = rds.IsLocked ? "RDS LOCK" : rds.PilotDetected ? "PILOT" : "NO RDS";
            TxtRdsState.Foreground = rds.IsLocked
                ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
                : rds.PilotDetected
                    ? new SolidColorBrush(Color.FromRgb(251, 191, 36))
                    : new SolidColorBrush(Color.FromRgb(148, 163, 184));
            TxtRdsPs.Text = string.IsNullOrWhiteSpace(rds.ProgramService) ? "--------" : rds.ProgramService;
            TxtRdsPi.Text = "PI: " + rds.PiCode;
            string flags = (rds.TrafficProgram ? " TP" : "") + (rds.TrafficAnnouncement ? " TA" : "");
            TxtRdsPty.Text = (string.IsNullOrEmpty(rds.ProgramType) ? "PTY: --" : rds.ProgramType) + flags;
            TxtRdsRt.Text = string.IsNullOrWhiteSpace(rds.RadioText)
                ? (rds.IsLocked ? "RT: Decoding radio text..." : "RT: Waiting for valid IEC 62106 57 kHz blocks...")
                : "RT: " + rds.RadioText;
            string ct = string.IsNullOrEmpty(rds.ClockTimeUtc) ? "" : "  ·  " + rds.ClockTimeUtc;
            TxtRdsStats.Text = $"Pilot: {(rds.PilotDetected ? "19k" : "--")}  ·  {rds.ValidBlocks:N0} blk ({rds.SignalQualityPercent:0}%){ct}";
        }
    }

    private void BtnAdsb_Click(object sender, RoutedEventArgs e)
    {
        if (_adsbWin != null)
        {
            if (_adsbWin.WindowState == WindowState.Minimized) _adsbWin.WindowState = WindowState.Normal;
            _adsbWin.Activate();
            return;
        }

        long prevFreq = _tunedFreqHz;
        DemodMode prevMode = _mode;
        int prevBw = _bandwidthHz;
        int prevSr = _engine.Hardware.SampleRateHz;

        void Tune1090()
        {
            _engine.Hardware.SampleRateHz = 2_000_000;
            _engine.ApplyHardware();
            TuneTo(1_090_000_000L, DemodMode.AM, 30_000);
        }

        _adsbWin = new AdsbMapWindow(
            _engine,
            Tune1090,
            () =>
            {
                _engine.Hardware.SampleRateHz = prevSr;
                _engine.ApplyHardware();
                TuneTo(prevFreq, prevMode, prevBw);
            })
        { Owner = this };
        _adsbWin.Closed += (_, _) => _adsbWin = null;
        Tune1090();
        _adsbWin.Show();
    }

    private void BtnAis_Click(object sender, RoutedEventArgs e)
    {
        if (_aisWin != null)
        {
            if (_aisWin.WindowState == WindowState.Minimized) _aisWin.WindowState = WindowState.Normal;
            _aisWin.Activate();
            return;
        }

        long prevFreq = _tunedFreqHz;
        DemodMode prevMode = _mode;
        int prevBw = _bandwidthHz;

        void TuneAis() => TuneTo(AisDecoder.CenterFreqHz, DemodMode.NBFM, 25_000);

        _aisWin = new AisMapWindow(
            _engine,
            TuneAis,
            () => TuneTo(prevFreq, prevMode, prevBw))
        { Owner = this };
        _aisWin.Closed += (_, _) => _aisWin = null;
        TuneAis();
        _aisWin.Show();
    }

    private void BtnHfdl_Click(object sender, RoutedEventArgs e)
    {
        if (_hfdlWin != null)
        {
            if (_hfdlWin.WindowState == WindowState.Minimized) _hfdlWin.WindowState = WindowState.Normal;
            _hfdlWin.Activate();
            return;
        }

        _hfdlWin = new HfdlMapWindow(
            _engine,
            freqHz => TuneTo(freqHz, DemodMode.USB, 3_000))
        { Owner = this };
        _hfdlWin.Closed += (_, _) => _hfdlWin = null;
        _hfdlWin.Show();
    }

    private void AdjustSpan(int direction)
    {
        int idx = Array.IndexOf(SpanRates, _engine.Hardware.SampleRateHz);
        if (idx < 0) idx = 3;
        idx = Math.Clamp(idx + direction, 0, SpanRates.Length - 1);
        _engine.Hardware.SampleRateHz = SpanRates[idx];
        _engine.ApplyHardware();
        UpdateUiFromTuning();
    }

    private void BtnKey_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button btn || btn.Tag is not string key) return;

        if (key == "CLR")
        {
            _entryBuffer = string.Empty;
        }
        else if (key == "BS")
        {
            if (_entryBuffer.Length > 0)
                _entryBuffer = _entryBuffer[..^1];
        }
        else if (key == "ENTER")
        {
            if (double.TryParse(_entryBuffer, out double val) && val > 0)
            {
                long hz = val < 2500.0 ? (long)Math.Round(val * 1_000_000.0) : (long)Math.Round(val);
                TuneTo(hz);
            }
            _entryBuffer = string.Empty;
        }
        else if (_entryBuffer.Length < 12)
        {
            _entryBuffer += key;
        }

        TxtEntryStatus.Text = string.IsNullOrEmpty(_entryBuffer) ? "Ready" : _entryBuffer + " MHz";
    }

    private void BtnStep_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && long.TryParse(tag, out long delta))
            TuneTo(_tunedFreqHz + delta);
    }

    private void BtnMode_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && Enum.TryParse<DemodMode>(tag, out var newMode))
        {
            int defaultBw = newMode switch
            {
                DemodMode.DabPlus => 1_536_000,
                DemodMode.WBFM => 180_000,
                DemodMode.NBFM => 12_500,
                DemodMode.AM => 10_000,
                DemodMode.USB or DemodMode.LSB => 2_800,
                DemodMode.CW => 500,
                _ => _bandwidthHz
            };

            long freq = _tunedFreqHz;
            if (newMode == DemodMode.DabPlus && (freq < 202_000_000L || freq > 207_500_000L))
                freq = 202_928_000L; // Brisbane 9A

            TuneTo(freq, newMode, defaultBw);
        }
    }

    private void BtnDabToggle_Click(object sender, RoutedEventArgs e)
    {
        if (_mode == DemodMode.DabPlus)
            TuneTo(101_100_000L, DemodMode.WBFM, 180_000);
        else
            TuneTo(202_928_000L, DemodMode.DabPlus, 1_536_000);
    }

    private void BtnMemoryBanks_Click(object sender, RoutedEventArgs e)
    {
        var win = new MemoryBankWindow(_memoryStore, _tunedFreqHz, _mode, _bandwidthHz) { Owner = this };
        win.TuneRequested += (f, m, bw) => TuneTo(f, m, bw);
        win.ShowDialog();
    }

    private void BtnHardware_Click(object sender, RoutedEventArgs e)
    {
        var win = new HardwareSettingsWindow(_engine) { Owner = this };
        if (win.ShowDialog() == true)
            UpdateUiFromTuning();
    }

    private void BtnStartStop_Click(object sender, RoutedEventArgs e)
    {
        if (_engine.IsStreaming)
        {
            _engine.Stop();
            BtnStartStop.Content = "Start SDR";
            BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(4, 120, 87));
            BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(16, 185, 129));
            TxtRxState.Text = "STANDBY";
            TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(251, 191, 36));
        }
        else
        {
            if (_abraca.IsRunning)
            {
                ReturnFromAbracaDabra();
                return;
            }
            _engine.Start();
            SetRunningButtonState();
        }
    }

    private void SetRunningButtonState()
    {
        BtnStartStop.Content = "Stop SDR";
        BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(159, 18, 57));
        BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(244, 63, 94));
        TxtRxState.Text = "RX READY";
        TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
    }

    private void BrowseAbracaDabra()
    {
        var dlg = new OpenFileDialog
        {
            Title = "Locate AbracaDABra.exe",
            Filter = "AbracaDABra Executable|AbracaDABra.exe|Executables|*.exe"
        };
        if (dlg.ShowDialog(this) == true)
        {
            _engine.Hardware.AbracaDabraPath = dlg.FileName;
            AbracaDabraLauncher.SavePath(dlg.FileName);
            DabPanel.SetExternalDabState(_abraca.IsRunning, dlg.FileName);
        }
    }

    private void LaunchAbracaDabra()
    {
        if (_abraca.IsRunning) return;

        if (!_abraca.Launch(_engine, _engine.Hardware.AbracaDabraPath, out var error))
        {
            var result = MessageBox.Show(
                error + "\\n\\nWould you like to browse for AbracaDABra.exe now?",
                "AbracaDABra DAB+ Receiver",
                MessageBoxButton.YesNo,
                MessageBoxImage.Information);
            if (result == MessageBoxResult.Yes)
                BrowseAbracaDabra();
            return;
        }

        DabPanel.SetExternalDabState(true, _abraca.ActiveExePath);
        BtnStartStop.Content = "Resume SDR";
        BtnStartStop.Background = new SolidColorBrush(Color.FromRgb(4, 120, 87));
        BtnStartStop.BorderBrush = new SolidColorBrush(Color.FromRgb(16, 185, 129));
        TxtRxState.Text = "DAB+ HANDOFF";
        TxtRxState.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
        TxtDeviceBadge.Text = "IN ABRACADABRA";
        TxtDeviceBadge.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
    }

    private void ReturnFromAbracaDabra()
    {
        _abraca.StopAndReturn(_engine);
        RestoreUiAfterAbraca();
    }

    private void OnAbracaDabraExited()
    {
        if (!_engine.IsReleasedForExternalApp && _engine.IsStreaming) return;
        _engine.ReclaimHardwareAfterExternalApp();
        RestoreUiAfterAbraca();
        if (IsVisible)
        {
            if (WindowState == WindowState.Minimized)
                WindowState = WindowState.Normal;
            Activate();
        }
    }

    private void RestoreUiAfterAbraca()
    {
        var resolved = AbracaDabraLauncher.ResolveExecutable(_engine.Hardware.AbracaDabraPath);
        DabPanel.SetExternalDabState(false, resolved);
        SetRunningButtonState();
        TxtDeviceBadge.Text = _engine.IsLiveHardware ? "LIVE DONGLE" : "RF SIMULATOR";
        TxtDeviceBadge.Foreground = _engine.IsLiveHardware
            ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
            : new SolidColorBrush(Color.FromRgb(56, 189, 248));
    }

    private void SldBandwidth_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (!_engine.IsStreaming && TxtBandwidth == null) return;
        _bandwidthHz = (int)e.NewValue;
        _engine.UpdateTuning(_centerFreqHz, _tunedFreqHz, _mode, _bandwidthHz);
        if (TxtBandwidth != null)
        {
            TxtBandwidth.Text = _bandwidthHz >= 1_000_000
                ? string.Format("{0:F3} MHz", _bandwidthHz / 1_000_000.0)
                : string.Format("{0:F1} kHz", _bandwidthHz / 1_000.0);
        }
        SpectrumDisplay?.UpdateTuningState(_centerFreqHz, _tunedFreqHz, _engine.Hardware.SampleRateHz, _bandwidthHz);
    }

    private void SldSquelch_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (TxtSquelch != null) TxtSquelch.Text = string.Format("{0:F0} dBFS", e.NewValue);
        _engine.UpdateAudio(e.NewValue, (float)(SldVolume?.Value ?? 0.7), _isMuted);
    }

    private void SldVolume_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
    {
        if (TxtVolume != null) TxtVolume.Text = string.Format("{0:F0}%", e.NewValue * 100.0);
        _engine.UpdateAudio(SldSquelch?.Value ?? -65.0, (float)e.NewValue, _isMuted);
    }

    private void BtnMute_Click(object sender, RoutedEventArgs e)
    {
        _isMuted = !_isMuted;
        BtnMute.Content = _isMuted ? "Muted" : "Mute";
        BtnMute.Foreground = _isMuted
            ? new SolidColorBrush(Color.FromRgb(251, 113, 133))
            : new SolidColorBrush(Color.FromRgb(241, 245, 249));
        _engine.UpdateAudio(SldSquelch.Value, (float)SldVolume.Value, _isMuted);
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        _uiTimer.Stop();
        try { _adsbWin?.Close(); } catch { }
        try { _aisWin?.Close(); } catch { }
        try { _hfdlWin?.Close(); } catch { }
        _abraca.Detach();
        _engine.Dispose();
    }
}
`,
  },
];
