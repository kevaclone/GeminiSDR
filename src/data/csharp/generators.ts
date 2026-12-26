import { DAB_ENSEMBLES } from '../dabChannels';
import { DEFAULT_MEMORY_BANKS } from '../memoryBanks';
import { FREQUENCY_BANDS } from '../bands';
import { DemodMode } from '../../types';

function escapeCs(value: string | undefined): string {
  if (!value) return '""';
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `"${escaped}"`;
}

function mapModeToCsEnum(mode: DemodMode): string {
  if (mode === 'DAB+') return 'DemodMode.DabPlus';
  return `DemodMode.${mode}`;
}

export function generateDabPresetsCs(): string {
  const ensembleBlocks = DAB_ENSEMBLES.map((ens) => {
    const services = ens.services.map((svc) => {
      const hexId = `0x${svc.id.toString(16).toUpperCase()}`;
      return `                new DabService
                {
                    Id = ${hexId},
                    Name = ${escapeCs(svc.name)},
                    ShortName = ${escapeCs(svc.shortName)},
                    SubchannelId = ${svc.subchannelId},
                    BitrateKbps = ${svc.bitrateKbps},
                    Codec = ${escapeCs(svc.codec)},
                    ProtectionLevel = ${escapeCs(svc.protectionLevel)},
                    DlsText = ${escapeCs(svc.dlsText)},
                    Genre = ${escapeCs(svc.genre)},
                    ServiceType = ${escapeCs(svc.serviceType || 'commercial')},
                    IsExclusive = ${svc.isExclusive ? 'true' : 'false'}
                }`;
    });

    return `        new DabEnsemble
        {
            Id = ${escapeCs(ens.id)},
            Label = ${escapeCs(ens.label)},
            ChannelBlock = ${escapeCs(ens.channelBlock)},
            FreqHz = ${ens.freqHz}L,
            Eid = ${escapeCs(ens.eid)},
            Location = ${escapeCs(ens.location)},
            Services = new List<DabService>
            {
${services.join(',\n')}
            }
        }`;
  });

  return `using System;
using System.Collections.Generic;
using System.Linq;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class DabPresetsData
{
    public static readonly List<DabEnsemble> Ensembles = new()
    {
${ensembleBlocks.join(',\n')}
    };

    public static DabEnsemble? FindByFrequency(long freqHz)
    {
        return Ensembles.FirstOrDefault(e => Math.Abs(e.FreqHz - freqHz) <= 850_000L);
    }
}
`;
}

export function generateMemoryBanksCs(): string {
  const bankBlocks = DEFAULT_MEMORY_BANKS.map((bank) => {
    const channelBlocks = bank.channels.map((ch) => {
      const tags = (ch.tags || []).map((t) => escapeCs(t)).join(', ');
      return `                new MemoryChannel
                {
                    Id = ${escapeCs(ch.id)},
                    BankId = ${escapeCs(ch.bankId)},
                    Name = ${escapeCs(ch.name)},
                    FreqHz = ${ch.freqHz}L,
                    Mode = ${mapModeToCsEnum(ch.mode)},
                    BandwidthHz = ${ch.bandwidthHz},
                    LocationOrService = ${escapeCs(ch.locationOrService || '')},
                    Notes = ${escapeCs(ch.notes || '')},
                    Tags = new List<string> { ${tags} },
                    IsCustom = false
                }`;
    });

    return `        new MemoryBank
        {
            Id = ${escapeCs(bank.id)},
            Name = ${escapeCs(bank.name)},
            Description = ${escapeCs(bank.description)},
            IconName = ${escapeCs(bank.iconName || 'Radio')},
            Channels = new List<MemoryChannel>
            {
${channelBlocks.join(',\n')}
            }
        }`;
  });

  return `using System.Collections.Generic;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class MemoryBanksData
{
    public static List<MemoryBank> CreateDefaultBanks() => new()
    {
${bankBlocks.join(',\n')}
    };
}
`;
}

export function generateBandsCs(): string {
  const bandItems = FREQUENCY_BANDS.map((band) => {
    return `        new FrequencyBand
        {
            Id = ${escapeCs(band.id)},
            Name = ${escapeCs(band.name)},
            Category = ${escapeCs(band.category)},
            FreqHz = ${band.freqHz}L,
            Mode = ${mapModeToCsEnum(band.mode)},
            BandwidthHz = ${band.bandwidthHz},
            Description = ${escapeCs(band.description)}
        }`;
  });

  return `using System.Collections.Generic;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Data;

public static class BandsData
{
    public static readonly List<FrequencyBand> StandardBands = new()
    {
${bandItems.join(',\n')}
    };
}
`;
}
