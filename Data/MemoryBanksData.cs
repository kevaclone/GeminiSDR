using System.Collections.Generic;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class MemoryBanksData
{
    public static List<MemoryBank> CreateDefaultBanks() => new()
    {
        new MemoryBank
        {
            Id = "brisbane-dab-plus",
            Name = "Brisbane DAB+ Digital Radio",
            Description = "VHF Band III DAB+ Digital Radio Multiplexes in Brisbane QLD (Blocks 9A, 9B, 9C)",
            IconName = "Radio",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "dab-bne-9a",
                    BankId = "brisbane-dab-plus",
                    Name = "DAB+ Brisbane 1 (Block 9A)",
                    FreqHz = 202928000L,
                    Mode = DemodMode.DabPlus,
                    BandwidthHz = 1536000,
                    LocationOrService = "Mount Coot-tha, Brisbane QLD",
                    Notes = "4KQ Classic Hits, 4KQ Plus, 4TAB ONE/TWO, 973 Feel Good, ClassicHits Live, Edge Digital, Koffee, Nova1069, NovaNation",
                    Tags = new List<string> { "DAB+", "Brisbane", "Commercial", "HE-AAC v2" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "dab-bne-9b",
                    BankId = "brisbane-dab-plus",
                    Name = "DAB+ Brisbane 2 (Block 9B)",
                    FreqHz = 204640000L,
                    Mode = DemodMode.DabPlus,
                    BandwidthHz = 1536000,
                    LocationOrService = "Mount Coot-tha, Brisbane QLD",
                    Notes = "4BC News, 4BH882, B105, Radar New Music, The Buckle, Triple M, Stardust, Chemist Warehouse, Radio Tab, 97.3 FM, 80s Mix, Nova 106.9",
                    Tags = new List<string> { "DAB+", "Brisbane", "Commercial", "HE-AAC v2" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "dab-bne-9c",
                    BankId = "brisbane-dab-plus",
                    Name = "BR ABC&sbs Radio (Block 9C)",
                    FreqHz = 206352000L,
                    Mode = DemodMode.DabPlus,
                    BandwidthHz = 1536000,
                    LocationOrService = "Mount Coot-tha, Brisbane QLD",
                    Notes = "612 ABC Brisbane, ABC Classic FM, ABC Country, ABC Dig Music, ABC Extra, triple j, ABC Grandstand, ABC Jazz, SBS Chill, SBS PopAsia",
                    Tags = new List<string> { "DAB+", "Brisbane", "ABC", "SBS", "Public" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "brisbane-air",
            Name = "Brisbane & SE QLD Air",
            Description = "Brisbane International, Archerfield, Gold Coast, Sunshine Coast & RAAF Amberley Airband frequencies (AM)",
            IconName = "Plane",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "ybbn-twr",
                    BankId = "brisbane-air",
                    Name = "Brisbane Tower (YBBN)",
                    FreqHz = 120500000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Intl - Primary Runway 01L/19R & 01R/19L",
                    Notes = "Main tower frequency for Brisbane Airport traffic control",
                    Tags = new List<string> { "Brisbane", "Tower", "Civil Aviation" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybbn-gnd",
                    BankId = "brisbane-air",
                    Name = "Brisbane Ground (YBBN)",
                    FreqHz = 121700000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Intl - Surface Movement Control",
                    Notes = "Ground taxiway clearances and pushback control",
                    Tags = new List<string> { "Brisbane", "Ground", "Taxi" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybbn-atis",
                    BankId = "brisbane-air",
                    Name = "Brisbane ATIS (YBBN)",
                    FreqHz = 125500000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Airport Automated Terminal Information",
                    Notes = "Continuous weather, runway in use, barometric QNH report",
                    Tags = new List<string> { "Brisbane", "ATIS", "Weather" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybbn-app-n",
                    BankId = "brisbane-air",
                    Name = "Brisbane Approach North",
                    FreqHz = 124700000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Terminal Radar Control",
                    Notes = "Inbound flights sequencing from the north/west",
                    Tags = new List<string> { "Brisbane", "Radar", "Approach" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybbn-dep-s",
                    BankId = "brisbane-air",
                    Name = "Brisbane Departures South",
                    FreqHz = 125600000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Terminal Radar Control",
                    Notes = "Climbout vectors and departures to Sydney/Melbourne",
                    Tags = new List<string> { "Brisbane", "Departures" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "bn-centre-1257",
                    BankId = "brisbane-air",
                    Name = "Brisbane Centre (Radar Enroute)",
                    FreqHz = 125700000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Airservices Australia - Brisbane FIR North",
                    Notes = "High altitude and coastal enroute traffic control",
                    Tags = new List<string> { "Brisbane Centre", "FIR", "Enroute" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "bn-centre-1212",
                    BankId = "brisbane-air",
                    Name = "Brisbane Centre (Radar South)",
                    FreqHz = 121200000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Airservices Australia - Gold Coast/NSW Sector",
                    Notes = "Border sector corridor to Sydney FIR",
                    Tags = new List<string> { "Brisbane Centre", "FIR", "Enroute" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybbn-del",
                    BankId = "brisbane-air",
                    Name = "Brisbane Clearance Delivery",
                    FreqHz = 129800000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Brisbane Intl - IFR Clearance Delivery",
                    Notes = "Initial flight plan routing and squawk code assignment",
                    Tags = new List<string> { "Brisbane", "Clearance" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybaf-twr",
                    BankId = "brisbane-air",
                    Name = "Archerfield Tower (YBAF)",
                    FreqHz = 118100000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Archerfield General Aviation Airport",
                    Notes = "Class D tower for general aviation & training flights",
                    Tags = new List<string> { "Archerfield", "General Aviation", "Tower" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybaf-gnd",
                    BankId = "brisbane-air",
                    Name = "Archerfield Ground (YBAF)",
                    FreqHz = 123600000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Archerfield Surface Movement",
                    Notes = "Ground and taxiway control",
                    Tags = new List<string> { "Archerfield", "Ground" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybaf-atis",
                    BankId = "brisbane-air",
                    Name = "Archerfield ATIS (YBAF)",
                    FreqHz = 120900000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Archerfield Airport Terminal Weather Information",
                    Notes = "Automated weather, runways and aerodrome status",
                    Tags = new List<string> { "Archerfield", "ATIS" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybcg-twr",
                    BankId = "brisbane-air",
                    Name = "Gold Coast Tower (YBCG)",
                    FreqHz = 118700000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Coolangatta / Gold Coast Airport",
                    Notes = "Primary tower for passenger jet and general aviation arrivals",
                    Tags = new List<string> { "Gold Coast", "Coolangatta", "Tower" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybcg-atis",
                    BankId = "brisbane-air",
                    Name = "Gold Coast ATIS (YBCG)",
                    FreqHz = 128000000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Gold Coast Terminal Weather Information",
                    Notes = "Local weather report, wind shear, QNH",
                    Tags = new List<string> { "Gold Coast", "ATIS" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybsu-twr",
                    BankId = "brisbane-air",
                    Name = "Sunshine Coast Tower (YBSU)",
                    FreqHz = 124400000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Maroochydore / Sunshine Coast Airport",
                    Notes = "Tower control for Sunshine Coast passenger and charter flights",
                    Tags = new List<string> { "Sunshine Coast", "Maroochydore", "Tower" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ybsu-atis",
                    BankId = "brisbane-air",
                    Name = "Sunshine Coast ATIS (YBSU)",
                    FreqHz = 128600000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Sunshine Coast Aerodrome Information",
                    Notes = "Automated broadcast report",
                    Tags = new List<string> { "Sunshine Coast", "ATIS" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "yamb-twr",
                    BankId = "brisbane-air",
                    Name = "RAAF Amberley Tower (YAMB)",
                    FreqHz = 126200000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "RAAF Base Amberley - Military Airbase",
                    Notes = "Control tower for F/A-18F Super Hornet, EA-18G Growler & C-17 Globemaster",
                    Tags = new List<string> { "Amberley", "RAAF", "Military", "Fighters" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "yamb-app",
                    BankId = "brisbane-air",
                    Name = "RAAF Amberley Approach",
                    FreqHz = 134400000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Amberley Military Airspace Radar Control",
                    Notes = "Military air coordination and approach corridors",
                    Tags = new List<string> { "Amberley", "RAAF", "Radar" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "yamb-atis",
                    BankId = "brisbane-air",
                    Name = "RAAF Amberley ATIS",
                    FreqHz = 131000000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "Amberley Military Airbase Weather Info",
                    Notes = "Military airfield conditions and weather parameters",
                    Tags = new List<string> { "Amberley", "RAAF", "ATIS" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "interplane-fingers",
                    BankId = "brisbane-air",
                    Name = "Air-to-Air Interplane \"Fingers\"",
                    FreqHz = 123450000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "International & Domestic Enroute Chat",
                    Notes = "Casual pilot-to-pilot chat and pilot report crosschecks",
                    Tags = new List<string> { "Air-to-Air", "Chat" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "air-distress",
                    BankId = "brisbane-air",
                    Name = "International Air Emergency Guard",
                    FreqHz = 121500000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "International Aeronautical Distress Channel",
                    Notes = "Monitored constantly by military and commercial aircraft and ATC",
                    Tags = new List<string> { "Emergency", "Distress", "Guard" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "uhf-cb",
            Name = "Australian UHF CB (80-Ch)",
            Description = "Australia 80-channel standard (476.425 - 477.4125 MHz, 12.5 kHz raster, NBFM)",
            IconName = "RadioTower",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "cb-ch05",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 05 - EMERGENCY ONLY",
                    FreqHz = 476525000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Australia-wide Designated Emergency Channel",
                    Notes = "Strictly for emergency & distress only under ACMA Radiocommunications Act. Monitored by Volunteer Rescue Organisations.",
                    Tags = new List<string> { "Emergency", "Distress", "ACMA Law" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch35",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 35 - Emergency Repeater Input",
                    FreqHz = 477275000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Duplex Input to Emergency Channel 5",
                    Notes = "Emergency repeater input frequency (+750 kHz offset from Ch 05)",
                    Tags = new List<string> { "Emergency", "Repeater Input" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch11",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 11 - National Call Channel",
                    FreqHz = 476675000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Australia-wide General Calling Channel",
                    Notes = "Establish communication on Ch 11 then move to another simplex channel",
                    Tags = new List<string> { "Calling", "National" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch18",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 18 - Caravanners & Travellers",
                    FreqHz = 476850000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Holidaymakers, Grey Nomads & Caravanners Convoy",
                    Notes = "Widely used by touring vehicles, grey nomads and holidaymakers",
                    Tags = new List<string> { "Caravan", "Travel", "Convoy" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch40",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 40 - Highway Heavy Transport",
                    FreqHz = 477400000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Heavy Vehicles & Trucking Road Safety",
                    Notes = "Pacific Highway, Bruce Highway, Hume Highway truck driver road safety channel",
                    Tags = new List<string> { "Trucking", "Highway", "Road Safety" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch29",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 29 - Highway Road Safety (NSW/QLD)",
                    FreqHz = 477125000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Pacific Highway & East Coast Road Safety",
                    Notes = "Alternative highway safety channel used in NSW/QLD border regions",
                    Tags = new List<string> { "Highway", "Road Safety" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch10",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 10 - 4WD & National Parks",
                    FreqHz = 476650000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Four-Wheel-Drive Clubs & Forest Tracks",
                    Notes = "Popular convoy and off-road trail channel in national parks",
                    Tags = new List<string> { "4WD", "Outback", "Offroad" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch09",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 09 - General Simplex",
                    FreqHz = 476625000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "General Conversation / Working Channel",
                    Notes = "Chat channel across suburbs and rural districts",
                    Tags = new List<string> { "Chat", "Simplex" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch01",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 01 - Duplex Repeater Output",
                    FreqHz = 476425000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 31 477.175 MHz)",
                    Notes = "Duplex repeater channel for extended mountain-top coverage",
                    Tags = new List<string> { "Repeater", "Duplex" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch02",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 02 - Duplex Repeater Output",
                    FreqHz = 476450000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 32 477.200 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch03",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 03 - Duplex Repeater Output",
                    FreqHz = 476475000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 33 477.225 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch04",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 04 - Duplex Repeater Output",
                    FreqHz = 476500000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 34 477.250 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch06",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 06 - Duplex Repeater Output",
                    FreqHz = 476550000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 36 477.300 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch07",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 07 - Duplex Repeater Output",
                    FreqHz = 476575000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 37 477.325 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch08",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 08 - Duplex Repeater Output",
                    FreqHz = 476600000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Repeater Output (Input: Ch 38 477.350 MHz)",
                    Notes = "Duplex repeater output",
                    Tags = new List<string> { "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "cb-ch22",
                    BankId = "uhf-cb",
                    Name = "UHF CB Ch 22 - Telemetry / Data Only",
                    FreqHz = 476950000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Data telemetry / Packet transmissions",
                    Notes = "Strictly data and telemetry - voice communication not permitted by law",
                    Tags = new List<string> { "Data", "Telemetry" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "outback-rfds",
            Name = "Outback HF & RFDS",
            Description = "Royal Flying Doctor Service, VKS-737 Bush Network & Outback School of the Air (HF USB)",
            IconName = "HeartPulse",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "rfds-5045",
                    BankId = "outback-rfds",
                    Name = "RFDS 5045 kHz (Charleville / Mt Isa / Cairns)",
                    FreqHz = 5045000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Royal Flying Doctor Service QLD Primary Night",
                    Notes = "Primary nocturnal medical consultations and emergency aeromedical dispatch",
                    Tags = new List<string> { "RFDS", "Medical", "Queensland", "Outback" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "rfds-6825",
                    BankId = "outback-rfds",
                    Name = "RFDS 6825 kHz (Broken Hill / Port Augusta)",
                    FreqHz = 6825000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "RFDS Central Operations & South Australia",
                    Notes = "Daytime medical traffic and flight following",
                    Tags = new List<string> { "RFDS", "Medical", "Central Australia" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "rfds-6920",
                    BankId = "outback-rfds",
                    Name = "RFDS 6920 kHz (Alice Springs / Derby / WA)",
                    FreqHz = 6920000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "RFDS Western & Northern Operations",
                    Notes = "Emergency medical link across the Red Centre, Kimberley and Pilbara",
                    Tags = new List<string> { "RFDS", "Alice Springs", "Kimberley" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "rfds-2280",
                    BankId = "outback-rfds",
                    Name = "RFDS 2280 kHz (Emergency Night)",
                    FreqHz = 2280000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "RFDS Short-Range Night Distress",
                    Notes = "Low frequency night medical frequency for stations under 400km",
                    Tags = new List<string> { "RFDS", "Emergency", "Night" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "rfds-5300",
                    BankId = "outback-rfds",
                    Name = "RFDS 5300 kHz (Secondary Calling)",
                    FreqHz = 5300000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Queensland & Northern Territory Bases",
                    Notes = "Alternative tactical channel",
                    Tags = new List<string> { "RFDS" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vks-5455",
                    BankId = "outback-rfds",
                    Name = "VKS-737 Bush Network - Ch 1 (5455 kHz)",
                    FreqHz = 5455000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Australian 4WD & Outback Travellers HF Network",
                    Notes = "Morning and evening skeds for remote travellers, welfare and position reports",
                    Tags = new List<string> { "VKS-737", "Outback", "4WD", "Travellers" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vks-8022",
                    BankId = "outback-rfds",
                    Name = "VKS-737 Bush Network - Ch 2 (8022 kHz)",
                    FreqHz = 8022000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "VKS-737 Primary Daytime Channel",
                    Notes = "Main daytime road conditions, remote outback medical relays & GPS tracking",
                    Tags = new List<string> { "VKS-737", "Outback", "Day Primary" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vks-11612",
                    BankId = "outback-rfds",
                    Name = "VKS-737 Bush Network - Ch 3 (11612 kHz)",
                    FreqHz = 11612000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "VKS-737 Long Distance Trans-Continental",
                    Notes = "Afternoon high-frequency propagation for coast-to-coast travellers",
                    Tags = new List<string> { "VKS-737", "Long Distance" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vks-14977",
                    BankId = "outback-rfds",
                    Name = "VKS-737 Bush Network - Ch 4 (14977 kHz)",
                    FreqHz = 14977000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "VKS-737 High-Sunspot Long Distance DX",
                    Notes = "Summer daytime channel across remote deserts",
                    Tags = new List<string> { "VKS-737", "High Band" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "sota-4010",
                    BankId = "outback-rfds",
                    Name = "School of the Air - 4010 kHz",
                    FreqHz = 4010000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Outback Remote Classroom Broadcasts",
                    Notes = "Historic and backup HF lessons for remote cattle stations",
                    Tags = new List<string> { "School of the Air", "Education" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "sota-6880",
                    BankId = "outback-rfds",
                    Name = "School of the Air - 6880 kHz",
                    FreqHz = 6880000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "School of the Air Daytime Channel",
                    Notes = "Remote classroom broadcast network",
                    Tags = new List<string> { "School of the Air" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "aust-marine",
            Name = "Aust Marine & AIS",
            Description = "VHF Marine distress, Brisbane Port VTS, AIS ship tracking & HF GMDSS maritime safety",
            IconName = "Anchor",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "marine-ch16",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 16 - Distress & Calling",
                    FreqHz = 156800000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "International Maritime Distress, Safety & Calling",
                    Notes = "Monitored 24/7 by Australian Volunteer Coast Guard & Maritime Safety QLD. MAYDAY / PAN-PAN.",
                    Tags = new List<string> { "Distress", "Coast Guard", "Mayday", "International" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-ch67",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 67 - Coast Guard Weather & Working",
                    FreqHz = 156375000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Marine Safety Working & Weather Broadcasts",
                    Notes = "Scheduled coastal weather forecasts and search & rescue working",
                    Tags = new List<string> { "Coast Guard", "Weather", "Safety" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-ch73",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 73 - Coast Guard Moreton Bay",
                    FreqHz = 156675000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Moreton Bay & Redcliffe Coast Guard Working",
                    Notes = "Boat trip logging and vessel safety checks in Moreton Bay",
                    Tags = new List<string> { "Moreton Bay", "Coast Guard", "Brisbane" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-ch12",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 12 - Brisbane Port VTS",
                    FreqHz = 156600000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Port of Brisbane Vessel Traffic Service",
                    Notes = "Container ship movements, tug operations and pilot boarding",
                    Tags = new List<string> { "Port of Brisbane", "VTS", "Ships" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-ch13",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 13 - Bridge-to-Bridge Navigation",
                    FreqHz = 156650000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Inter-Ship Navigational Safety",
                    Notes = "Ship pilots and masters discussing crossing and passing situations",
                    Tags = new List<string> { "Navigation", "Pilots" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-ch88",
                    BankId = "aust-marine",
                    Name = "VHF Marine Ch 88 - Commercial Operations",
                    FreqHz = 157425000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Commercial Port & Marine Contractors",
                    Notes = "Tugboats, bunkering and commercial maritime operations",
                    Tags = new List<string> { "Commercial", "Tugs" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ais-1",
                    BankId = "aust-marine",
                    Name = "AIS 1 (Automatic Identification System)",
                    FreqHz = 161975000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 25000,
                    LocationOrService = "Marine Vessel GPS & Telemetry Broadcasts",
                    Notes = "Digital GMSK bursts carrying ship MMSI, coordinates, speed and heading",
                    Tags = new List<string> { "AIS", "Telemetry", "Ship Tracking" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ais-2",
                    BankId = "aust-marine",
                    Name = "AIS 2 (Automatic Identification System)",
                    FreqHz = 162025000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 25000,
                    LocationOrService = "Marine Vessel GPS & Telemetry Channel 2",
                    Notes = "Secondary frequency for AIS digital ship tracking packets",
                    Tags = new List<string> { "AIS", "Ship Tracking" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "gmdss-4125",
                    BankId = "aust-marine",
                    Name = "HF Marine Distress - 4125 kHz (Voice USB)",
                    FreqHz = 4125000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "AMSA GMDSS Voice Distress & Safety",
                    Notes = "Monitored by Joint Rescue Coordination Centre (JRCC Australia)",
                    Tags = new List<string> { "GMDSS", "HF Distress", "AMSA" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "gmdss-6215",
                    BankId = "aust-marine",
                    Name = "HF Marine Distress - 6215 kHz (Voice USB)",
                    FreqHz = 6215000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "AMSA GMDSS Intermediate Day/Night Distress",
                    Notes = "Coastal and offshore maritime search and rescue",
                    Tags = new List<string> { "GMDSS", "HF Distress", "AMSA" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "gmdss-8291",
                    BankId = "aust-marine",
                    Name = "HF Marine Distress - 8291 kHz (Voice USB)",
                    FreqHz = 8291000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "AMSA GMDSS Primary Daytime Ocean Distress",
                    Notes = "High power ocean distress channel monitored Australia-wide",
                    Tags = new List<string> { "GMDSS", "HF Distress", "Ocean" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "marine-2182",
                    BankId = "aust-marine",
                    Name = "International Maritime - 2182 kHz",
                    FreqHz = 2182000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Medium Frequency International Distress",
                    Notes = "Historic 2182 kHz distress and calling frequency",
                    Tags = new List<string> { "Maritime", "MF" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "amateur-radio",
            Name = "Amateur HF / VHF / UHF",
            Description = "Australian Amateur Radio bands, VK4 Brisbane repeaters, national calling & APRS digital",
            IconName = "Radio",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "ham-2m-call",
                    BankId = "amateur-radio",
                    Name = "2m National FM Simplex (146.500 MHz)",
                    FreqHz = 146500000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Australia-wide VHF Ham Radio Simplex Calling",
                    Notes = "Primary mobile and base calling channel for licensed radio amateurs in Australia",
                    Tags = new List<string> { "Amateur", "2m", "VHF", "National Simplex" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-2m-call2",
                    BankId = "amateur-radio",
                    Name = "2m Secondary FM Simplex (146.525 MHz)",
                    FreqHz = 146525000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "VHF Amateur Radio Simplex Chat",
                    Notes = "Secondary simplex channel widely monitored in Queensland",
                    Tags = new List<string> { "Amateur", "2m", "Simplex" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vk4rbn-cootha",
                    BankId = "amateur-radio",
                    Name = "VK4RBN Mt Coot-tha 2m Repeater",
                    FreqHz = 146700000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Mount Coot-tha, Brisbane (-600 kHz offset, 91.5 Hz CTCSS)",
                    Notes = "Brisbane premier high-elevation VHF repeater covering the entire SE QLD basin",
                    Tags = new List<string> { "Brisbane", "Repeater", "Mt Coot-tha", "VK4RBN" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vk4rbc-redcliffe",
                    BankId = "amateur-radio",
                    Name = "VK4RBC Redcliffe 2m Repeater",
                    FreqHz = 146850000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Redcliffe Peninsula / Moreton Bay (-600 kHz offset)",
                    Notes = "Redcliffe & District Radio Club repeater covering northern Moreton Bay",
                    Tags = new List<string> { "Redcliffe", "Moreton Bay", "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vk4rbb-glorious",
                    BankId = "amateur-radio",
                    Name = "VK4RBB Mt Glorious 2m Repeater",
                    FreqHz = 147000000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Mount Glorious (+600 kHz offset)",
                    Notes = "High-altitude repeater with wide footprint extending to Toowoomba",
                    Tags = new List<string> { "Mt Glorious", "Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "vk4rmc-70cm",
                    BankId = "amateur-radio",
                    Name = "VK4RMC Mt Coot-tha 70cm Repeater",
                    FreqHz = 439825000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Mount Coot-tha UHF (-5.0 MHz offset)",
                    Notes = "Brisbane primary 70cm repeater for cross-town communications",
                    Tags = new List<string> { "Brisbane", "70cm", "UHF Repeater" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-aprs-145175",
                    BankId = "amateur-radio",
                    Name = "APRS Packet Radio Australia (145.175 MHz)",
                    FreqHz = 145175000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "1200 Baud AFSK AX.25 GPS Position Tracking",
                    Notes = "Australian national frequency for amateur radio GPS tracking and weather telemetry packets",
                    Tags = new List<string> { "APRS", "Packet", "Digital", "Telemetry" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-2m-ssb",
                    BankId = "amateur-radio",
                    Name = "2m National SSB Calling (144.200 MHz)",
                    FreqHz = 144200000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "VHF Weak Signal Tropo & DX Calling",
                    Notes = "Horizontal polarisation SSB for tropospheric ducting and DX",
                    Tags = new List<string> { "2m", "SSB", "DX" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-40m-wia",
                    BankId = "amateur-radio",
                    Name = "40m WIA National News / Broadcast (7.090 MHz)",
                    FreqHz = 7090000L,
                    Mode = DemodMode.LSB,
                    BandwidthHz = 2800,
                    LocationOrService = "Wireless Institute of Australia Weekly News Relay",
                    Notes = "Weekly amateur radio news broadcast every Sunday morning",
                    Tags = new List<string> { "40m", "WIA", "News", "HF" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-40m-ft8",
                    BankId = "amateur-radio",
                    Name = "40m FT8 Digital Mode (7.074 MHz)",
                    FreqHz = 7074000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Worldwide FT8 Weak-Signal Digital Transmissions",
                    Notes = "Dense audio frequency shift tone bursts on 15-second cycles",
                    Tags = new List<string> { "40m", "FT8", "Digital" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-20m-ft8",
                    BankId = "amateur-radio",
                    Name = "20m FT8 Digital Mode (14.074 MHz)",
                    FreqHz = 14074000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "20m Band Global Digital Calling",
                    Notes = "Active day and night with global stations",
                    Tags = new List<string> { "20m", "FT8", "Digital" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-20m-voice",
                    BankId = "amateur-radio",
                    Name = "20m Voice Calling (14.200 MHz)",
                    FreqHz = 14200000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "International High Frequency Voice Calling",
                    Notes = "Daytime long-distance inter-continental contacts",
                    Tags = new List<string> { "20m", "Voice", "DX" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "ham-80m-net",
                    BankId = "amateur-radio",
                    Name = "80m Queensland Country Net (3.600 MHz)",
                    FreqHz = 3600000L,
                    Mode = DemodMode.LSB,
                    BandwidthHz = 2800,
                    LocationOrService = "Evening HF Roundtables and Regional Check-in",
                    Notes = "Evening friendly net linking amateurs across Queensland",
                    Tags = new List<string> { "80m", "Net", "Evening" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "wicen-emergency",
                    BankId = "amateur-radio",
                    Name = "WICEN Emergency Operations (7.110 MHz)",
                    FreqHz = 7110000L,
                    Mode = DemodMode.LSB,
                    BandwidthHz = 2800,
                    LocationOrService = "Wireless Institute Civil Emergency Network",
                    Notes = "Disaster and bushfire backup telecommunications",
                    Tags = new List<string> { "WICEN", "Emergency", "Disaster" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "hf-utilities",
            Name = "HF Utilities",
            Description = "Bureau of Meteorology Marine Voice & Weather Fax, VOLMET, Time Signals (VNG/WWV) & JORN Radar",
            IconName = "CloudRain",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "bom-vmc-4426",
                    BankId = "hf-utilities",
                    Name = "BOM Marine Weather Voice - VMC 4426 kHz",
                    FreqHz = 4426000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Bureau of Meteorology VMC Charleville / East Coast",
                    Notes = "Automated synthetic voice coastal marine warnings and high seas forecasts",
                    Tags = new List<string> { "BOM", "Weather", "VMC", "Charleville" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "bom-vmc-8176",
                    BankId = "hf-utilities",
                    Name = "BOM Marine Weather Voice - VMC 8176 kHz",
                    FreqHz = 8176000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "BOM VMC Charleville Daytime Primary",
                    Notes = "Daytime coastal forecasts for Queensland, Coral Sea & Great Barrier Reef",
                    Tags = new List<string> { "BOM", "Weather", "Queensland" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "bom-vmc-12365",
                    BankId = "hf-utilities",
                    Name = "BOM Marine Weather Voice - VMC 12365 kHz",
                    FreqHz = 12365000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "BOM VMC Long Distance High Seas Voice",
                    Notes = "Broadcast covering the South Pacific and Southern Ocean",
                    Tags = new List<string> { "BOM", "High Seas" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "wefax-5100",
                    BankId = "hf-utilities",
                    Name = "BOM Weather Fax (WEFAX) - 5100 kHz",
                    FreqHz = 5100000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Radiofax Weather Charts (Charleville VMC)",
                    Notes = "Weather charts transmitted at 120 RPM / 576 IOC for marine skippers",
                    Tags = new List<string> { "WEFAX", "Fax", "Charts" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "wefax-11030",
                    BankId = "hf-utilities",
                    Name = "BOM Weather Fax (WEFAX) - 11030 kHz",
                    FreqHz = 11030000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Radiofax Daytime Primary (11.030 MHz)",
                    Notes = "Satellite imagery and mean sea level pressure charts",
                    Tags = new List<string> { "WEFAX", "Weather" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "volmet-6676",
                    BankId = "hf-utilities",
                    Name = "Aviation VOLMET Australia - 6676 kHz",
                    FreqHz = 6676000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Sydney / Charleville Aviation Weather Enroute",
                    Notes = "Aeronautical METAR and TAF reports for major Australian capital airports",
                    Tags = new List<string> { "VOLMET", "Aviation", "Weather" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "volmet-11387",
                    BankId = "hf-utilities",
                    Name = "Aviation VOLMET Australia - 11387 kHz",
                    FreqHz = 11387000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 2800,
                    LocationOrService = "Daytime High-Altitude International VOLMET",
                    Notes = "Terminal forecasts for Pacific and Oceanic international flights",
                    Tags = new List<string> { "VOLMET", "Aviation" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "time-wwvh-10000",
                    BankId = "hf-utilities",
                    Name = "Atomic Time Signal - WWVH 10.000 MHz",
                    FreqHz = 10000000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "NIST Hawaii Standard Time & Frequency Station",
                    Notes = "Female voice announcement and precision 1-second ticks",
                    Tags = new List<string> { "Time", "Atomic", "WWVH" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "time-wwvh-15000",
                    BankId = "hf-utilities",
                    Name = "Atomic Time Signal - WWVH 15.000 MHz",
                    FreqHz = 15000000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "NIST Hawaii 15 MHz High Frequency",
                    Notes = "Precision atomic clock calibration standard",
                    Tags = new List<string> { "Time", "WWVH" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "time-vng-8638",
                    BankId = "hf-utilities",
                    Name = "VNG Australia Historical Time Reference - 8638 kHz",
                    FreqHz = 8638000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 6000,
                    LocationOrService = "Telecom Australia VNG Standard Frequency Station",
                    Notes = "Historical Australian time and frequency standard",
                    Tags = new List<string> { "VNG", "Time", "Australia" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "jorn-radar-monitor",
                    BankId = "hf-utilities",
                    Name = "JORN Over-The-Horizon Radar (OTHR) Monitor",
                    FreqHz = 13500000L,
                    Mode = DemodMode.USB,
                    BandwidthHz = 15000,
                    LocationOrService = "Jindalee Operational Radar Network (Longreach QLD)",
                    Notes = "High-power frequency modulated continuous wave (FMCW) ionospheric radar sweeps",
                    Tags = new List<string> { "JORN", "Radar", "Defence" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "qld-transport",
            Name = "QLD Rail & Public Transport",
            Description = "Queensland Rail train control, suburban commuter network & Brisbane CityCat operations",
            IconName = "Train",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "qr-train-ctrl-41815",
                    BankId = "qld-transport",
                    Name = "QR Train Control - City Network (418.150 MHz)",
                    FreqHz = 418150000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Queensland Rail Train Control Centre (Bowen Hills)",
                    Notes = "Suburban Brisbane train drivers communications, signals and station stop updates",
                    Tags = new List<string> { "QLD Rail", "Trains", "Brisbane" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "qr-freight-41840",
                    BankId = "qld-transport",
                    Name = "QR Freight & Intermodal - (418.400 MHz)",
                    FreqHz = 418400000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Acacia Ridge Freight Terminal & Regional Corridors",
                    Notes = "Freight locomotive shunting and regional cargo transit",
                    Tags = new List<string> { "QLD Rail", "Freight" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "qr-track-maint-418575",
                    BankId = "qld-transport",
                    Name = "QR Track Safety & Maintenance - (418.575 MHz)",
                    FreqHz = 418575000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "Permanent Way Track Workers & Maintenance Teams",
                    Notes = "Track possession, track machines and emergency worker safety coordination",
                    Tags = new List<string> { "QLD Rail", "Track Safety" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "brisbane-citycat-15640",
                    BankId = "qld-transport",
                    Name = "Brisbane CityCat / Ferries - (156.400 MHz / Ch 08)",
                    FreqHz = 156400000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 16000,
                    LocationOrService = "Brisbane River Ferry Fleet Operations",
                    Notes = "Council CityCat catamarans and CityHopper ferries maneuvering on Brisbane River",
                    Tags = new List<string> { "CityCat", "Brisbane River", "Ferries" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "satellites-space",
            Name = "Satellites, Space & ADS-B",
            Description = "NOAA Weather Satellites, International Space Station (ISS) & ADS-B Flight Tracking",
            IconName = "Satellite",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "adsb-1090",
                    BankId = "satellites-space",
                    Name = "ADS-B Aircraft Transponders (1090.000 MHz)",
                    FreqHz = 1090000000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 2000000,
                    LocationOrService = "Mode-S 1090ES Commercial Aircraft Tracking",
                    Notes = "Real-time aircraft identification, altitude, squawk and GPS position bursts",
                    Tags = new List<string> { "ADS-B", "Aviation", "Flight Tracking" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "iss-voice-145800",
                    BankId = "satellites-space",
                    Name = "ISS Space Station Voice (145.800 MHz)",
                    FreqHz = 145800000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "International Space Station - ARISS Downlink",
                    Notes = "Astronaut school contacts and space-to-Earth amateur radio passes (subject to Doppler shift)",
                    Tags = new List<string> { "ISS", "Space", "NASA", "Downlink" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "iss-aprs-145825",
                    BankId = "satellites-space",
                    Name = "ISS Space Station Packet/APRS (145.825 MHz)",
                    FreqHz = 145825000L,
                    Mode = DemodMode.NBFM,
                    BandwidthHz = 12500,
                    LocationOrService = "ISS Orbital Packet Digipeater",
                    Notes = "Worldwide amateur packet relaying through the space station orbiting at 400km altitude",
                    Tags = new List<string> { "ISS", "APRS", "Packet" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "noaa-19-137100",
                    BankId = "satellites-space",
                    Name = "NOAA-19 Weather Satellite APT (137.100 MHz)",
                    FreqHz = 137100000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 36000,
                    LocationOrService = "Polar Orbiting Weather Satellite Downlink",
                    Notes = "Analog cloud-cover images transmitted via Automatic Picture Transmission (APT)",
                    Tags = new List<string> { "NOAA", "Weather Satellite", "APT" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "noaa-18-1379125",
                    BankId = "satellites-space",
                    Name = "NOAA-18 Weather Satellite APT (137.9125 MHz)",
                    FreqHz = 137912500L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 36000,
                    LocationOrService = "NOAA-18 Orbiting APT Downlink",
                    Notes = "Direct cloud image transmissions during overhead passes",
                    Tags = new List<string> { "NOAA", "Weather Satellite" },
                    IsCustom = false
                }
            }
        },
        new MemoryBank
        {
            Id = "commercial-broadcast",
            Name = "Commercial Broadcast & Shortwave",
            Description = "Brisbane Commercial FM Radio & International Shortwave stations",
            IconName = "Radio",
            Channels = new List<MemoryChannel>
            {
                new MemoryChannel
                {
                    Id = "fm-1045-triplem",
                    BankId = "commercial-broadcast",
                    Name = "Triple M Brisbane (104.5 MHz)",
                    FreqHz = 104500000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 180000,
                    LocationOrService = "Mount Coot-tha Transmitter (Commercial FM)",
                    Notes = "Rock, comedy & sport broadcast",
                    Tags = new List<string> { "FM Broadcast", "Brisbane", "Rock" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "fm-1053-b105",
                    BankId = "commercial-broadcast",
                    Name = "B105 Brisbane (105.3 MHz)",
                    FreqHz = 105300000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 180000,
                    LocationOrService = "Mount Coot-tha Transmitter (Commercial FM)",
                    Notes = "Hit music and morning shows",
                    Tags = new List<string> { "FM Broadcast", "Brisbane", "Pop" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "fm-1061-nova",
                    BankId = "commercial-broadcast",
                    Name = "Nova 106.9 Brisbane (106.9 MHz)",
                    FreqHz = 106900000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 180000,
                    LocationOrService = "Mount Coot-tha Transmitter (Commercial FM)",
                    Notes = "Commercial FM hit music station",
                    Tags = new List<string> { "FM Broadcast", "Brisbane" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "fm-1077-triplej",
                    BankId = "commercial-broadcast",
                    Name = "triple j Brisbane (107.7 MHz)",
                    FreqHz = 107700000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 180000,
                    LocationOrService = "ABC Mount Coot-tha (National Youth Network)",
                    Notes = "Alternative Australian and international music",
                    Tags = new List<string> { "FM Broadcast", "ABC", "triple j" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "fm-1011-classic",
                    BankId = "commercial-broadcast",
                    Name = "ABC Classic FM (106.1 MHz)",
                    FreqHz = 106100000L,
                    Mode = DemodMode.WBFM,
                    BandwidthHz = 180000,
                    LocationOrService = "ABC Classical Music",
                    Notes = "High fidelity orchestral and classical music",
                    Tags = new List<string> { "FM Broadcast", "ABC" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "sw-9580-radio-aust",
                    BankId = "commercial-broadcast",
                    Name = "Radio Australia Shortwave (9.580 MHz)",
                    FreqHz = 9580000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "ABC Pacific Shortwave Service",
                    Notes = "Broadcast to Papua New Guinea, Vanuatu, Fiji and the Solomon Islands",
                    Tags = new List<string> { "Shortwave", "ABC", "Pacific" },
                    IsCustom = false
                },
                new MemoryChannel
                {
                    Id = "sw-12095-bbc",
                    BankId = "commercial-broadcast",
                    Name = "BBC World Service (12.095 MHz)",
                    FreqHz = 12095000L,
                    Mode = DemodMode.AM,
                    BandwidthHz = 10000,
                    LocationOrService = "BBC International HF Relay",
                    Notes = "Global news and current affairs",
                    Tags = new List<string> { "Shortwave", "BBC", "News" },
                    IsCustom = false
                }
            }
        }
    };
}
