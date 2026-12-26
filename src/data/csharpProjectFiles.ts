import { CSharpProjectFile } from '../types';
import { PROJECT_CONFIG_FILES } from './csharp/projectConfig';
import { MODELS_AND_SERVICES_FILES } from './csharp/modelsAndServices';
import { THEME_AND_CONTROLS_FILES } from './csharp/themeAndControls';
import { WINDOWS_AND_MAIN_FILES } from './csharp/windowsAndMain';
import { DATA_DECODER_SERVICE_FILES } from './csharp/dataDecoders';
import { MAP_WINDOW_FILES } from './csharp/mapWindows';
import {
  generateDabPresetsCs,
  generateMemoryBanksCs,
  generateBandsCs,
} from './csharp/generators';

const GENERATED_DATA_FILES: CSharpProjectFile[] = [
  {
    path: 'Data/DabPresetsData.cs',
    title: 'Data/DabPresetsData.cs (All Brisbane 9A/9B/9C Multiplexes)',
    category: 'data',
    description: 'Auto-generated from dabChannels.ts — all 3 Brisbane Band III multiplexes and 42 services.',
    content: generateDabPresetsCs(),
  },
  {
    path: 'Data/MemoryBanksData.cs',
    title: 'Data/MemoryBanksData.cs (All 10 Memory Banks / 103 Frequencies)',
    category: 'data',
    description: 'Auto-generated from memoryBanks.ts — Brisbane DAB+, Airband, UHF CB, RFDS/HF, Marine/AIS, Amateur, HF Utilities, QLD Rail, Satellites, Broadcast.',
    content: generateMemoryBanksCs(),
  },
  {
    path: 'Data/BandsData.cs',
    title: 'Data/BandsData.cs (Standard Band Presets)',
    category: 'data',
    description: 'Auto-generated from bands.ts — quick-tune band presets for the left control sidebar.',
    content: generateBandsCs(),
  },
];

export const CSHARP_PROJECT_FILES: CSharpProjectFile[] = [
  ...PROJECT_CONFIG_FILES,
  ...GENERATED_DATA_FILES,
  ...MODELS_AND_SERVICES_FILES,
  ...DATA_DECODER_SERVICE_FILES,
  ...THEME_AND_CONTROLS_FILES,
  ...MAP_WINDOW_FILES,
  ...WINDOWS_AND_MAIN_FILES,
];
