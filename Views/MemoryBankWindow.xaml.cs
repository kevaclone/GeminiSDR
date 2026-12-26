using System;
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
            TxtBankTitle.Text = string.Format("Search results for \"{0}\"", q);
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
