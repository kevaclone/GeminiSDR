using System;
using System.Collections.Generic;
using System.Linq;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class DabPresetsData
{
    public static readonly List<DabEnsemble> Ensembles = new()
    {
        new DabEnsemble
        {
            Id = "brisbane-1",
            Label = "DAB+ Brisbane 1",
            ChannelBlock = "9A",
            FreqHz = 202928000L,
            Eid = "0x4201",
            Location = "Mount Coot-tha, Brisbane, QLD",
            Services = new List<DabService>
            {
                new DabService
                {
                    Id = 0x1101,
                    Name = "4KQ Classic Hits",
                    ShortName = "4KQ Hits",
                    SubchannelId = 1,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "4KQ Classic Hits - Brisbane's Greatest Memories & Classic Hits",
                    Genre = "Classic Hits",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x1102,
                    Name = "4KQ Plus",
                    ShortName = "4KQ Plus",
                    SubchannelId = 2,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "4KQ Plus - More 60s & 70s Hits Exclusive on DAB+ Digital Radio",
                    Genre = "Classic Hits",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x1103,
                    Name = "4TAB ONE",
                    ShortName = "4TAB ONE",
                    SubchannelId = 3,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "4TAB ONE - Live Thoroughbred, Harness & Greyhound Racing Across QLD",
                    Genre = "Sports / Racing",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x1104,
                    Name = "4TAB TWO",
                    ShortName = "4TAB TWO",
                    SubchannelId = 4,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "4TAB TWO - Live Sport & Extended Racing Coverage for Queensland",
                    Genre = "Sports / Racing",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x1105,
                    Name = "973 Feel Good",
                    ShortName = "973 Feel",
                    SubchannelId = 5,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "973 Feel Good - Brisbane's Best Music Variety That Makes You Feel Good",
                    Genre = "Adult Contemporary",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x1106,
                    Name = "ClassicHits Live",
                    ShortName = "ClassicL",
                    SubchannelId = 6,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ClassicHits Live - Legendary Concerts and Live Performances in Stereo",
                    Genre = "Classic Rock",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x1107,
                    Name = "Edge Digital",
                    ShortName = "Edge Dig",
                    SubchannelId = 7,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Edge Digital - Hip Hop, R&B and Fresh Urban Beats Exclusive on DAB+",
                    Genre = "Urban / Hip Hop",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x1108,
                    Name = "Koffee",
                    ShortName = "Koffee",
                    SubchannelId = 8,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Koffee - Acoustic, Chill & Mellow Grooves Exclusive on DAB+",
                    Genre = "Acoustic / Chill",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x1109,
                    Name = "Nova1069",
                    ShortName = "Nova1069",
                    SubchannelId = 9,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Nova 106.9 - Ash, Luttsy & Susie O'Neill for Breakfast | Fresh Hits",
                    Genre = "Top 40 / Pop",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x110A,
                    Name = "NovaNation",
                    ShortName = "NovaNat",
                    SubchannelId = 10,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "NovaNation - Non-stop Dance, Club & High-Energy Anthems Exclusive on DAB+",
                    Genre = "Dance / Club",
                    ServiceType = "commercial",
                    IsExclusive = true
                }
            }
        },
        new DabEnsemble
        {
            Id = "brisbane-2",
            Label = "DAB+ Brisbane 2",
            ChannelBlock = "9B",
            FreqHz = 204640000L,
            Eid = "0x4202",
            Location = "Mount Coot-tha, Brisbane, QLD",
            Services = new List<DabService>
            {
                new DabService
                {
                    Id = 0x2101,
                    Name = "4BC News Talk",
                    ShortName = "4BC News",
                    SubchannelId = 1,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "4BC News Talk - Brisbane Live with Neil Breen | Traffic & Current Affairs",
                    Genre = "News / Talk",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x2102,
                    Name = "4BH882 - Best Songs",
                    ShortName = "4BH 882",
                    SubchannelId = 2,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "4BH882 - Best Songs of the 60s, 70s & 80s | Brisbane's Greatest Hits",
                    Genre = "Classic Hits",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x2103,
                    Name = "B105",
                    ShortName = "B105",
                    SubchannelId = 3,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "B105 Brisbane - Stav, Abby & Matt for Breakfast | Brisbane's Hit Music",
                    Genre = "Contemporary Hits",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x2104,
                    Name = "Radar New Music",
                    ShortName = "Radar",
                    SubchannelId = 4,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Radar New Music - Emerging Artists & Next Generation Hits Exclusive on DAB+",
                    Genre = "New Music / Indie",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x2105,
                    Name = "The Buckle",
                    ShortName = "Buckle",
                    SubchannelId = 5,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "The Buckle - 100% Modern & Classic Country Hits Exclusive on DAB+",
                    Genre = "Country",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x2106,
                    Name = "Triple M",
                    ShortName = "Triple M",
                    SubchannelId = 6,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Triple M 104.5 - Marto & Margaux for Breakfast | Brisbane's Real Rock & Sport",
                    Genre = "Rock / Sport",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x2107,
                    Name = "Stardust Radio",
                    ShortName = "Stardust",
                    SubchannelId = 7,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Stardust Radio - Timeless Standards, Easy Jazz & Big Band Classics Exclusive on DAB+",
                    Genre = "Standards / Easy",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x2108,
                    Name = "Edge Digital",
                    ShortName = "Edge Dig",
                    SubchannelId = 8,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Edge Digital - Hip Hop and Urban Stream Exclusive on DAB+",
                    Genre = "Urban",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x2109,
                    Name = "Chemist Warehouse Remix",
                    ShortName = "CW Remix",
                    SubchannelId = 9,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Chemist Warehouse Remix - Upbeat Workout Hits & Health Exclusive on DAB+",
                    Genre = "Pop / Variety",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x210A,
                    Name = "Classic Hits",
                    ShortName = "Classic",
                    SubchannelId = 10,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Classic Hits - Golden Memories from the 70s & 80s",
                    Genre = "Classic Hits",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x210B,
                    Name = "Koffee",
                    ShortName = "Koffee",
                    SubchannelId = 11,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Koffee - Relax and Unwind with Acoustic Favorites Exclusive on DAB+",
                    Genre = "Acoustic / Chill",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x210C,
                    Name = "Radio Tab",
                    ShortName = "RadioTab",
                    SubchannelId = 12,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "Radio Tab - Queensland's Racing and Sports Authority",
                    Genre = "Sports",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x210D,
                    Name = "97.3 FM",
                    ShortName = "97.3 FM",
                    SubchannelId = 13,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "97.3 FM Brisbane - Robin, Terry & Kip in the Morning",
                    Genre = "Hot AC",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x210E,
                    Name = "97.3 the 80s mix",
                    ShortName = "973 80s",
                    SubchannelId = 14,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "97.3 the 80s mix - Non-stop 80s Pop and Rock Hits Exclusive on DAB+",
                    Genre = "80s Retro",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x210F,
                    Name = "Nova 106.9",
                    ShortName = "Nova1069",
                    SubchannelId = 15,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Nova 106.9 - Fresh Hits for Brisbane",
                    Genre = "Top 40",
                    ServiceType = "commercial",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x2110,
                    Name = "4 TAB Digital TWO",
                    ShortName = "4TAB 2",
                    SubchannelId = 16,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "4 TAB Digital TWO - Racing Extra & Live Event Commentary Exclusive on DAB+",
                    Genre = "Sports",
                    ServiceType = "commercial",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x2111,
                    Name = "Nova Nation",
                    ShortName = "NovaNat",
                    SubchannelId = 17,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "Nova Nation - Australia's Premier Dance Radio Exclusive on DAB+",
                    Genre = "Dance",
                    ServiceType = "commercial",
                    IsExclusive = true
                }
            }
        },
        new DabEnsemble
        {
            Id = "brisbane-3",
            Label = "BR ABC&sbs Radio",
            ChannelBlock = "9C",
            FreqHz = 206352000L,
            Eid = "0x4203",
            Location = "Mount Coot-tha, Brisbane, QLD",
            Services = new List<DabService>
            {
                new DabService
                {
                    Id = 0x3101,
                    Name = "612 ABC Brisbane",
                    ShortName = "612 ABC",
                    SubchannelId = 1,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "612 ABC Brisbane - Local Stories, News and Conversations for South East Queensland",
                    Genre = "Public / News",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x3102,
                    Name = "ABC Classic FM",
                    ShortName = "Classic",
                    SubchannelId = 2,
                    BitrateKbps = 72,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ABC Classic FM - Classical Music for All Australians in High-Fidelity Stereo",
                    Genre = "Classical",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x3103,
                    Name = "ABC Country",
                    ShortName = "ABCCount",
                    SubchannelId = 3,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ABC Country - The Best of Australian Country Music Exclusive on DAB+",
                    Genre = "Country",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x3104,
                    Name = "ABC Dig Music",
                    ShortName = "ABCDig",
                    SubchannelId = 4,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ABC Dig Music - Eclectic, Roots, Soul and Blues Exclusive on DAB+",
                    Genre = "Roots / Blues",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x3105,
                    Name = "ABC Extra",
                    ShortName = "ABCExtra",
                    SubchannelId = 5,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ABC Extra - Special Events, Festivals and Pop-Up Broadcasts Exclusive on DAB+",
                    Genre = "Special Events",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x3106,
                    Name = "triple j",
                    ShortName = "triple j",
                    SubchannelId = 6,
                    BitrateKbps = 72,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "triple j - We Love Music | New Music from Australia and Beyond",
                    Genre = "Alternative / Indie",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x3107,
                    Name = "ABC Grandstand",
                    ShortName = "Grandst",
                    SubchannelId = 7,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "ABC Grandstand - Live Ball-by-Ball AFL, NRL and The Gabba Cricket Commentary",
                    Genre = "Sports",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x3108,
                    Name = "ABC Jazz",
                    ShortName = "ABC Jazz",
                    SubchannelId = 8,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "ABC Jazz - Australia's National Jazz Station in Digital Stereo Exclusive on DAB+",
                    Genre = "Jazz",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x3109,
                    Name = "ABCNewsRadio",
                    ShortName = "ABC News",
                    SubchannelId = 9,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "ABC NewsRadio - Continuous National and International Breaking News 24/7",
                    Genre = "News",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x310A,
                    Name = "ABCRadioNational",
                    ShortName = "ABC RN",
                    SubchannelId = 10,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "ABC Radio National - Ideas, Debate, Culture, In-depth Current Affairs and Science",
                    Genre = "Talk / Culture",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x310B,
                    Name = "SBS Radio 1",
                    ShortName = "SBSRad1",
                    SubchannelId = 11,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "SBS Radio 1 - Multilingual Community News and Cultural Affairs",
                    Genre = "Multilingual",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x310C,
                    Name = "SBS Radio 2",
                    ShortName = "SBSRad2",
                    SubchannelId = 12,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "SBS Radio 2 - World News and Multicultural Programs for Diverse Communities",
                    Genre = "Multilingual",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x310D,
                    Name = "SBS Radio 6",
                    ShortName = "SBSRad6",
                    SubchannelId = 13,
                    BitrateKbps = 48,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-2A",
                    DlsText = "SBS Radio 6 - Special Broadcasting Service Extra Programming",
                    Genre = "Multilingual",
                    ServiceType = "public",
                    IsExclusive = false
                },
                new DabService
                {
                    Id = 0x310E,
                    Name = "SBS Chill",
                    ShortName = "SBSChill",
                    SubchannelId = 14,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "SBS Chill - Ambient, Downtempo and World Beats Exclusive on DAB+",
                    Genre = "Ambient / Chill",
                    ServiceType = "public",
                    IsExclusive = true
                },
                new DabService
                {
                    Id = 0x310F,
                    Name = "SBS PopAsia",
                    ShortName = "PopAsia",
                    SubchannelId = 15,
                    BitrateKbps = 64,
                    Codec = "HE-AAC v2",
                    ProtectionLevel = "EEP-3A",
                    DlsText = "SBS PopAsia - Non-stop K-Pop, J-Pop and C-Pop Hits Across Australia",
                    Genre = "Asian Pop",
                    ServiceType = "public",
                    IsExclusive = false
                }
            }
        }
    };

    public static DabEnsemble? FindByFrequency(long freqHz)
    {
        return Ensembles.FirstOrDefault(e => Math.Abs(e.FreqHz - freqHz) <= 850_000L);
    }
}
