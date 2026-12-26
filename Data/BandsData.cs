using System.Collections.Generic;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class BandsData
{
    public static readonly List<FrequencyBand> StandardBands = new()
    {
        new FrequencyBand
        {
            Id = "dab_bne_9a",
            Name = "DAB+ Brisbane 1 (9A - 202.928 MHz)",
            Category = "Broadcast",
            FreqHz = 202928000L,
            Mode = DemodMode.DabPlus,
            BandwidthHz = 1536000,
            Description = "VHF Band III Block 9A: 4KQ Classic Hits, 4KQ Plus, 4TAB, 973 Feel Good, Nova1069, Edge Digital, Koffee, NovaNation"
        },
        new FrequencyBand
        {
            Id = "dab_bne_9b",
            Name = "DAB+ Brisbane 2 (9B - 204.640 MHz)",
            Category = "Broadcast",
            FreqHz = 204640000L,
            Mode = DemodMode.DabPlus,
            BandwidthHz = 1536000,
            Description = "VHF Band III Block 9B: B105, Triple M, 4BC News, 4BH882, Radar, The Buckle, Stardust, Chemist Warehouse, Radio Tab"
        },
        new FrequencyBand
        {
            Id = "dab_bne_9c",
            Name = "DAB+ Brisbane 3 BR ABC&sbs (9C - 206.352 MHz)",
            Category = "Broadcast",
            FreqHz = 206352000L,
            Mode = DemodMode.DabPlus,
            BandwidthHz = 1536000,
            Description = "VHF Band III Block 9C: 612 ABC Brisbane, triple j, ABC Classic, ABC Country, ABC Dig Music, ABC Grandstand, SBS Chill, SBS PopAsia"
        },
        new FrequencyBand
        {
            Id = "fm_commercial",
            Name = "FM Broadcast (101.1 MHz)",
            Category = "Broadcast",
            FreqHz = 101100000L,
            Mode = DemodMode.WBFM,
            BandwidthHz = 180000,
            Description = "Commercial FM stereo radio broadcast with RDS carrier"
        },
        new FrequencyBand
        {
            Id = "noaa_wx",
            Name = "NOAA Weather Radio (162.55 MHz)",
            Category = "Public Safety",
            FreqHz = 162550000L,
            Mode = DemodMode.NBFM,
            BandwidthHz = 15000,
            Description = "National Weather Service 24/7 continuous emergency & weather broadcast"
        },
        new FrequencyBand
        {
            Id = "airband_tower",
            Name = "Airband Tower (119.10 MHz)",
            Category = "Aviation",
            FreqHz = 119100000L,
            Mode = DemodMode.AM,
            BandwidthHz = 10000,
            Description = "Civil aviation VHF control tower communications"
        },
        new FrequencyBand
        {
            Id = "ham_2m_calling",
            Name = "2 Meter Ham Simplex (146.52 MHz)",
            Category = "Amateur",
            FreqHz = 146520000L,
            Mode = DemodMode.NBFM,
            BandwidthHz = 12500,
            Description = "National 2m FM amateur radio simplex calling frequency"
        },
        new FrequencyBand
        {
            Id = "ham_70cm_repeater",
            Name = "70cm Repeater Output (444.00 MHz)",
            Category = "Amateur",
            FreqHz = 444000000L,
            Mode = DemodMode.NBFM,
            BandwidthHz = 12500,
            Description = "UHF FM amateur repeater downlink with CTCSS tone"
        },
        new FrequencyBand
        {
            Id = "marine_ch16",
            Name = "Marine VHF Distress Ch 16 (156.80 MHz)",
            Category = "Marine",
            FreqHz = 156800000L,
            Mode = DemodMode.NBFM,
            BandwidthHz = 15000,
            Description = "International maritime calling and emergency channel"
        },
        new FrequencyBand
        {
            Id = "adsb_transponder",
            Name = "ADS-B Aircraft Transponders (1090 MHz)",
            Category = "Aviation",
            FreqHz = 1090000000L,
            Mode = DemodMode.AM,
            BandwidthHz = 2000000,
            Description = "1090 MHz Mode-S Extended Squitter flight tracking beacons"
        },
        new FrequencyBand
        {
            Id = "ham_40m_cw",
            Name = "40m CW Telegraphy (7.030 MHz)",
            Category = "Amateur",
            FreqHz = 7030000L,
            Mode = DemodMode.CW,
            BandwidthHz = 500,
            Description = "HF Morse code telegraphy with direct sampling"
        },
        new FrequencyBand
        {
            Id = "ham_20m_ssb",
            Name = "20m USB Voice (14.225 MHz)",
            Category = "Amateur",
            FreqHz = 14225000L,
            Mode = DemodMode.USB,
            BandwidthHz = 2800,
            Description = "Upper Sideband amateur radio voice communication"
        }
    };
}
