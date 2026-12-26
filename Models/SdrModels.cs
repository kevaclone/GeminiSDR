using System;
using System.Collections.Generic;

namespace RtlSdrStudio.Models;

public enum DemodMode
{
    WBFM,
    DabPlus,
    NBFM,
    AM,
    USB,
    LSB,
    CW
}

public enum WaterfallColorMap
{
    Turbo,
    ClassicSdr,
    Viridis,
    Plasma,
    Fire
}

public enum DabLockState
{
    Standby,
    Scanning,
    Syncing,
    Locked
}

public sealed class DabService
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public int SubchannelId { get; set; }
    public int BitrateKbps { get; set; }
    public string Codec { get; set; } = "HE-AAC v2";
    public string ProtectionLevel { get; set; } = "EEP-3A";
    public string DlsText { get; set; } = string.Empty;
    public string Genre { get; set; } = string.Empty;
    public string ServiceType { get; set; } = "commercial";
    public bool IsExclusive { get; set; }
}

public sealed class DabEnsemble
{
    public string Id { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string ChannelBlock { get; set; } = string.Empty;
    public long FreqHz { get; set; }
    public string Eid { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public List<DabService> Services { get; set; } = new();
}

public sealed class MemoryChannel
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string BankId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public long FreqHz { get; set; }
    public DemodMode Mode { get; set; } = DemodMode.NBFM;
    public int BandwidthHz { get; set; } = 12500;
    public string LocationOrService { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = new();
    public bool IsCustom { get; set; }

    public string FreqMhzDisplay => string.Format("{0:F4}", FreqHz / 1_000_000.0);
    public string ModeDisplay => Mode == DemodMode.DabPlus ? "DAB+" : Mode.ToString();
    public string BandwidthDisplay => BandwidthHz >= 1_000_000
        ? string.Format("{0:F3} MHz", BandwidthHz / 1_000_000.0)
        : string.Format("{0:F1} kHz", BandwidthHz / 1_000.0);
    public string TagsDisplay => Tags.Count > 0 ? string.Join(" · ", Tags) : string.Empty;
}

public sealed class MemoryBank
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string IconName { get; set; } = "Radio";
    public List<MemoryChannel> Channels { get; set; } = new();
}

public sealed class FrequencyBand
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public long FreqHz { get; set; }
    public DemodMode Mode { get; set; } = DemodMode.WBFM;
    public int BandwidthHz { get; set; } = 180000;
    public string Description { get; set; } = string.Empty;

    public string ModeDisplay => Mode == DemodMode.DabPlus ? "DAB+" : Mode.ToString();
}

public sealed class HardwareConfig
{
    public int SampleRateHz { get; set; } = 2_048_000;
    public bool AutoGain { get; set; } = true;
    public double ManualGainDb { get; set; } = 32.8;
    public bool RtlAgc { get; set; }
    public int DirectSamplingMode { get; set; } // 0=Off, 1=I, 2=Q
    public int PpmCorrection { get; set; }
    public bool BiasTee { get; set; }
    public int AudioOutputDeviceId { get; set; } = -1; // -1 = Windows Default (Wave Mapper)
    public string AbracaDabraPath { get; set; } = string.Empty;
}

public readonly struct ComplexSample
{
    public readonly float I;
    public readonly float Q;

    public ComplexSample(float i, float q)
    {
        I = i;
        Q = q;
    }

    public float MagnitudeSquared => I * I + Q * Q;
}

public sealed class SpectrumFrame
{
    public float[] PowerDb { get; init; } = Array.Empty<float>();
    public float[] PeakDb { get; init; } = Array.Empty<float>();
    public double RssiDbfs { get; init; }
    public double SnrDb { get; init; }
    public bool IsLiveHardware { get; init; }
}

public sealed class DabStatusSnapshot
{
    public DabLockState LockState { get; init; } = DabLockState.Standby;
    public double SnrDb { get; init; }
    public double PeakToNullRatioDb { get; init; }
    public double BandFlatness { get; init; }
    public double FicQualityPercent { get; init; }
    public bool IsSyncLocked => LockState == DabLockState.Locked;
    public string EnsembleLabel { get; init; } = string.Empty;
    public string ChannelBlock { get; init; } = string.Empty;
    public long EnsembleFreqHz { get; init; }
    public string Eid { get; init; } = string.Empty;
    public ComplexSample[] Constellation { get; init; } = Array.Empty<ComplexSample>();
}
