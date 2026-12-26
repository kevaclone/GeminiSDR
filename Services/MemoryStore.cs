using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using RtlSdrStudio.Data;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Services;

public sealed class MemoryStore
{
    private readonly string _storagePath;
    private readonly List<MemoryBank> _banks;

    public IReadOnlyList<MemoryBank> Banks => _banks;

    public MemoryStore()
    {
        var appDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "RtlSdrStudio");
        Directory.CreateDirectory(appDir);
        _storagePath = Path.Combine(appDir, "user_memories.json");

        _banks = MemoryBanksData.CreateDefaultBanks();
        LoadCustomChannels();
    }

    public void AddCustomChannel(MemoryChannel channel)
    {
        channel.IsCustom = true;
        if (string.IsNullOrWhiteSpace(channel.Id))
            channel.Id = Guid.NewGuid().ToString("N");

        var bank = _banks.FirstOrDefault(b => b.Id == channel.BankId);
        if (bank == null)
        {
            bank = new MemoryBank
            {
                Id = "custom",
                Name = "Custom Favorites",
                Description = "User-saved frequencies",
                IconName = "Bookmark"
            };
            _banks.Add(bank);
            channel.BankId = bank.Id;
        }

        bank.Channels.Insert(0, channel);
        SaveCustomChannels();
    }

    public bool DeleteCustomChannel(MemoryChannel channel)
    {
        if (!channel.IsCustom) return false;
        var bank = _banks.FirstOrDefault(b => b.Id == channel.BankId);
        if (bank == null) return false;

        var removed = bank.Channels.Remove(channel);
        if (removed) SaveCustomChannels();
        return removed;
    }

    public void ExportCsv(string filePath)
    {
        var sb = new StringBuilder();
        sb.AppendLine("Bank,Name,FrequencyMHz,FrequencyHz,Mode,BandwidthHz,Location,Notes,Tags");
        foreach (var bank in _banks)
        {
            foreach (var ch in bank.Channels)
            {
                sb.AppendLine(string.Join(",",
                    Csv(bank.Name),
                    Csv(ch.Name),
                    (ch.FreqHz / 1_000_000.0).ToString("F6"),
                    ch.FreqHz,
                    Csv(ch.ModeDisplay),
                    ch.BandwidthHz,
                    Csv(ch.LocationOrService),
                    Csv(ch.Notes),
                    Csv(string.Join(";", ch.Tags))));
            }
        }
        File.WriteAllText(filePath, sb.ToString(), Encoding.UTF8);
    }

    public int TotalChannelCount => _banks.Sum(b => b.Channels.Count);

    private void LoadCustomChannels()
    {
        try
        {
            if (!File.Exists(_storagePath)) return;
            var json = File.ReadAllText(_storagePath);
            var saved = JsonSerializer.Deserialize<List<MemoryChannel>>(json);
            if (saved == null) return;

            foreach (var ch in saved)
            {
                ch.IsCustom = true;
                var bank = _banks.FirstOrDefault(b => b.Id == ch.BankId);
                if (bank == null)
                {
                    bank = new MemoryBank
                    {
                        Id = string.IsNullOrWhiteSpace(ch.BankId) ? "custom" : ch.BankId,
                        Name = "Custom Favorites",
                        Description = "User-saved frequencies",
                        IconName = "Bookmark"
                    };
                    _banks.Add(bank);
                }
                bank.Channels.Insert(0, ch);
            }
        }
        catch
        {
            // Ignore malformed custom memory file and keep built-in banks intact
        }
    }

    private void SaveCustomChannels()
    {
        try
        {
            var custom = _banks
                .SelectMany(b => b.Channels)
                .Where(c => c.IsCustom)
                .ToList();
            var json = JsonSerializer.Serialize(custom, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_storagePath, json);
        }
        catch
        {
            // Ignore storage write errors
        }
    }

    private static string Csv(string value)
    {
        var safe = (value ?? string.Empty).Replace("\"", "\"\"");
        return "\"" + safe + "\"";
    }
}
