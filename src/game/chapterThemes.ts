import { CHAPTERS } from './chapters';
import { ChapterThemeConfig, GemMaterialId, GemShapeId, ObstacleVisualStyle, CompletionAnimStyle, BiomeArchetype } from './types';

interface ArchetypeBlueprint {
  archetype: BiomeArchetype;
  gemShape: GemShapeId;
  gemMaterial: GemMaterialId;
  obstacleStyle: ObstacleVisualStyle;
  completionStyle: CompletionAnimStyle;
  particleStyle: ChapterThemeConfig['particleStyle'];
  bgDeep: string;
  bgMid: string;
  bgHorizon: string;
  ambientGlow: string;
  boardSurface: string;
  boardCell: string;
  boardBorder: string;
  frameTrim: string;
  accent: string;
  accentSoft: string;
  obstaclePrimary: string;
  obstacleEdge: string;
  particleColors: string[];
  audioRootHz: number;
  labelEn: string;
  labelTa: string;
}

const ARCHETYPES: Record<BiomeArchetype, ArchetypeBlueprint> = {
  forest: {
    archetype: 'forest',
    gemShape: 'emerald_cut',
    gemMaterial: 'crystalline',
    obstacleStyle: 'moss_stone',
    completionStyle: 'emerald_bloom',
    particleStyle: 'fireflies',
    bgDeep: '#071510',
    bgMid: '#0D261C',
    bgHorizon: '#163D2D',
    ambientGlow: 'rgba(16, 185, 129, 0.24)',
    boardSurface: '#0B1D16',
    boardCell: '#122A21',
    boardBorder: '#1E4D3B',
    frameTrim: '#34D399',
    accent: '#10B981',
    accentSoft: '#A7F3D0',
    obstaclePrimary: '#1E332A',
    obstacleEdge: '#3D6B55',
    particleColors: ['#6EE7B7', '#FDE68A', '#34D399'],
    audioRootHz: 523.25,
    labelEn: 'Emerald Cut · Moss Crystalline',
    labelTa: 'மரகத வெட்டு · வனப் படிகம்',
  },
  valley: {
    archetype: 'valley',
    gemShape: 'royal_crown',
    gemMaterial: 'royal_foil',
    obstacleStyle: 'basalt_crag',
    completionStyle: 'magma_supernova',
    particleStyle: 'sparks',
    bgDeep: '#180910',
    bgMid: '#2B101B',
    bgHorizon: '#47182B',
    ambientGlow: 'rgba(225, 29, 72, 0.24)',
    boardSurface: '#1E0D15',
    boardCell: '#2B1520',
    boardBorder: '#5C2238',
    frameTrim: '#FB7185',
    accent: '#E11D48',
    accentSoft: '#FECDD3',
    obstaclePrimary: '#361B26',
    obstacleEdge: '#7A354E',
    particleColors: ['#FB7185', '#FDE68A', '#F43F5E'],
    audioRootHz: 554.37,
    labelEn: 'Crimson Facet · Ruby Vein',
    labelTa: 'ரூபி வெட்டு · மாணிக்கப் பாறை',
  },
  temple: {
    archetype: 'temple',
    gemShape: 'temple_carved',
    gemMaterial: 'carved_relic',
    obstacleStyle: 'carved_monolith',
    completionStyle: 'rune_ascension',
    particleStyle: 'runes',
    bgDeep: '#091513',
    bgMid: '#122823',
    bgHorizon: '#1D3E34',
    ambientGlow: 'rgba(5, 150, 105, 0.24)',
    boardSurface: '#0F201C',
    boardCell: '#18302A',
    boardBorder: '#3B6E5C',
    frameTrim: '#D4AF37',
    accent: '#059669',
    accentSoft: '#A7F3D0',
    obstaclePrimary: '#243630',
    obstacleEdge: '#9E8242',
    particleColors: ['#34D399', '#FBBF24', '#6EE7B7'],
    audioRootHz: 493.88,
    labelEn: 'Carved Relic · Jade Sanctuary',
    labelTa: 'செதுக்கிய கல் · கோயில் ரத்தினம்',
  },
  glacier: {
    archetype: 'glacier',
    gemShape: 'ice_diamond',
    gemMaterial: 'frosted_ice',
    obstacleStyle: 'glacier_block',
    completionStyle: 'frost_shatter',
    particleStyle: 'snow',
    bgDeep: '#07121E',
    bgMid: '#0E243B',
    bgHorizon: '#193B5C',
    ambientGlow: 'rgba(56, 189, 248, 0.25)',
    boardSurface: '#0A1A2B',
    boardCell: '#132B44',
    boardBorder: '#2E628E',
    frameTrim: '#7DD3FC',
    accent: '#38BDF8',
    accentSoft: '#E0F2FE',
    obstaclePrimary: '#1D3E5E',
    obstacleEdge: '#7DD3FC',
    particleColors: ['#E0F2FE', '#7DD3FC', '#BAE6FD'],
    audioRootHz: 659.25,
    labelEn: 'Ice Diamond · Frosted Prism',
    labelTa: 'பனி வைரம் · உறைபனிப் படிகம்',
  },
  desert: {
    archetype: 'desert',
    gemShape: 'desert_pyramid',
    gemMaterial: 'burnished_amber',
    obstacleStyle: 'sandstone_pillar',
    completionStyle: 'solar_eclipse',
    particleStyle: 'dust',
    bgDeep: '#1A1107',
    bgMid: '#2E1E0C',
    bgHorizon: '#4A3114',
    ambientGlow: 'rgba(245, 158, 11, 0.24)',
    boardSurface: '#21160A',
    boardCell: '#302110',
    boardBorder: '#6B491E',
    frameTrim: '#FBBF24',
    accent: '#F59E0B',
    accentSoft: '#FEF3C7',
    obstaclePrimary: '#422D17',
    obstacleEdge: '#B47B33',
    particleColors: ['#FDE68A', '#F59E0B', '#FCD34D'],
    audioRootHz: 440.0,
    labelEn: 'Sun Pyramid · Burnished Amber',
    labelTa: 'சூரிய பிரமிடு · தங்க அம்பர்',
  },
  cyber: {
    archetype: 'cyber',
    gemShape: 'star_prism',
    gemMaterial: 'crystalline',
    obstacleStyle: 'circuit_core',
    completionStyle: 'prism_burst',
    particleStyle: 'sparks',
    bgDeep: '#0D0B1D',
    bgMid: '#181436',
    bgHorizon: '#272054',
    ambientGlow: 'rgba(139, 92, 246, 0.22)',
    boardSurface: '#121028',
    boardCell: '#1C183D',
    boardBorder: '#433880',
    frameTrim: '#A78BFA',
    accent: '#8B5CF6',
    accentSoft: '#DDD6FE',
    obstaclePrimary: '#241F4A',
    obstacleEdge: '#6D5BD0',
    particleColors: ['#C4B5FD', '#7DD3FC', '#A78BFA'],
    audioRootHz: 587.33,
    labelEn: 'Prism Node · Precision Glass',
    labelTa: 'பிரிசம் படிகம் · ஒளிக் கண்ணாடி',
  },
  cavern: {
    archetype: 'cavern',
    gemShape: 'emerald_cut',
    gemMaterial: 'carved_relic',
    obstacleStyle: 'basalt_crag',
    completionStyle: 'aurora_cascade',
    particleStyle: 'dust',
    bgDeep: '#0B0D1C',
    bgMid: '#151934',
    bgHorizon: '#232952',
    ambientGlow: 'rgba(99, 102, 241, 0.24)',
    boardSurface: '#101429',
    boardCell: '#19203E',
    boardBorder: '#37427A',
    frameTrim: '#818CF8',
    accent: '#6366F1',
    accentSoft: '#C7D2FE',
    obstaclePrimary: '#212747',
    obstacleEdge: '#5661A3',
    particleColors: ['#A5B4FC', '#818CF8', '#E0E7FF'],
    audioRootHz: 466.16,
    labelEn: 'Cavern Geode · Deep Mineral',
    labelTa: 'குகை ரத்தினம் · ஆழ்கல் படிகம்',
  },
  ocean: {
    archetype: 'ocean',
    gemShape: 'sapphire_drop',
    gemMaterial: 'liquid_glass',
    obstacleStyle: 'coral_reef',
    completionStyle: 'tidal_vortex',
    particleStyle: 'bubbles',
    bgDeep: '#05141C',
    bgMid: '#0A2533',
    bgHorizon: '#103D52',
    ambientGlow: 'rgba(6, 182, 212, 0.25)',
    boardSurface: '#081C27',
    boardCell: '#102F3F',
    boardBorder: '#1E5B75',
    frameTrim: '#22D3EE',
    accent: '#06B6D4',
    accentSoft: '#CFFAFE',
    obstaclePrimary: '#14384A',
    obstacleEdge: '#2E8AA8',
    particleColors: ['#67E8F9', '#A5F3FC', '#38BDF8'],
    audioRootHz: 523.25,
    labelEn: 'Sapphire Drop · Liquid Glass',
    labelTa: 'நீலத் துளி · கடல் கண்ணாடி',
  },
  shadow: {
    archetype: 'shadow',
    gemShape: 'obsidian_shard',
    gemMaterial: 'obsidian_sheen',
    obstacleStyle: 'void_crystal',
    completionStyle: 'void_implosion',
    particleStyle: 'runes',
    bgDeep: '#0E0916',
    bgMid: '#1B112B',
    bgHorizon: '#2D1D47',
    ambientGlow: 'rgba(168, 85, 247, 0.22)',
    boardSurface: '#140D20',
    boardCell: '#201633',
    boardBorder: '#48316E',
    frameTrim: '#C084FC',
    accent: '#A855F7',
    accentSoft: '#E9D5FF',
    obstaclePrimary: '#241838',
    obstacleEdge: '#6E499E',
    particleColors: ['#D8B4FE', '#A855F7', '#F0ABFC'],
    audioRootHz: 415.3,
    labelEn: 'Obsidian Shard · Dark Mirror',
    labelTa: 'ஆப்சிடியன் கூர்மை · நிழல் படிகம்',
  },
  cosmos: {
    archetype: 'cosmos',
    gemShape: 'star_prism',
    gemMaterial: 'royal_foil',
    obstacleStyle: 'void_crystal',
    completionStyle: 'aurora_cascade',
    particleStyle: 'stars',
    bgDeep: '#0A0817',
    bgMid: '#181133',
    bgHorizon: '#2B1B52',
    ambientGlow: 'rgba(236, 72, 153, 0.22)',
    boardSurface: '#120E26',
    boardCell: '#1C163B',
    boardBorder: '#4F2D75',
    frameTrim: '#F472B6',
    accent: '#EC4899',
    accentSoft: '#FCE7F3',
    obstaclePrimary: '#241845',
    obstacleEdge: '#9C4287',
    particleColors: ['#F9A8D4', '#C4B5FD', '#FDE68A'],
    audioRootHz: 622.25,
    labelEn: 'Celestial Star · Astral Prism',
    labelTa: 'விண்மீன் படிகம் · நட்சத்திர ஒளி',
  },
  volcano: {
    archetype: 'volcano',
    gemShape: 'magma_hex',
    gemMaterial: 'molten_core',
    obstacleStyle: 'basalt_crag',
    completionStyle: 'magma_supernova',
    particleStyle: 'embers',
    bgDeep: '#1A0A06',
    bgMid: '#30130A',
    bgHorizon: '#4D1F10',
    ambientGlow: 'rgba(249, 115, 22, 0.26)',
    boardSurface: '#210F09',
    boardCell: '#30170E',
    boardBorder: '#753318',
    frameTrim: '#FB923C',
    accent: '#F97316',
    accentSoft: '#FFEDD5',
    obstaclePrimary: '#361B12',
    obstacleEdge: '#C2511B',
    particleColors: ['#FDBA74', '#F97316', '#FDE047'],
    audioRootHz: 392.0,
    labelEn: 'Magma Hex · Molten Core',
    labelTa: 'எரிமலை அறுகோணம் · நெருப்பு மையம்',
  },
  diamond: {
    archetype: 'diamond',
    gemShape: 'ice_diamond',
    gemMaterial: 'crystalline',
    obstacleStyle: 'glacier_block',
    completionStyle: 'prism_burst',
    particleStyle: 'stars',
    bgDeep: '#08131A',
    bgMid: '#102533',
    bgHorizon: '#193C52',
    ambientGlow: 'rgba(34, 211, 238, 0.24)',
    boardSurface: '#0D1E29',
    boardCell: '#163040',
    boardBorder: '#2D6885',
    frameTrim: '#67E8F9',
    accent: '#22D3EE',
    accentSoft: '#ECFEFF',
    obstaclePrimary: '#1C394A',
    obstacleEdge: '#56B5D4',
    particleColors: ['#ECFEFF', '#67E8F9', '#BAE6FD'],
    audioRootHz: 698.46,
    labelEn: 'Brilliant Cut · Pure Diamond',
    labelTa: 'வைர வெட்டு · தூய படிகம்',
  },
  ruins: {
    archetype: 'ruins',
    gemShape: 'temple_carved',
    gemMaterial: 'burnished_amber',
    obstacleStyle: 'carved_monolith',
    completionStyle: 'rune_ascension',
    particleStyle: 'dust',
    bgDeep: '#171109',
    bgMid: '#2A1F10',
    bgHorizon: '#42311A',
    ambientGlow: 'rgba(217, 119, 6, 0.24)',
    boardSurface: '#1E170D',
    boardCell: '#2C2214',
    boardBorder: '#664C26',
    frameTrim: '#F59E0B',
    accent: '#D97706',
    accentSoft: '#FEF3C7',
    obstaclePrimary: '#3B2F1D',
    obstacleEdge: '#A67C3E',
    particleColors: ['#FCD34D', '#D97706', '#FDE68A'],
    audioRootHz: 440.0,
    labelEn: 'Ancient Glyph · Carved Relic',
    labelTa: 'பழங்கால சிற்பம் · கல் ரத்தினம்',
  },
  sky: {
    archetype: 'sky',
    gemShape: 'sapphire_drop',
    gemMaterial: 'frosted_ice',
    obstacleStyle: 'gilded_marble',
    completionStyle: 'aurora_cascade',
    particleStyle: 'stars',
    bgDeep: '#0A1324',
    bgMid: '#132545',
    bgHorizon: '#1E3C6E',
    ambientGlow: 'rgba(96, 165, 250, 0.24)',
    boardSurface: '#0F1C34',
    boardCell: '#182C50',
    boardBorder: '#355B99',
    frameTrim: '#93C5FD',
    accent: '#60A5FA',
    accentSoft: '#DBEAFE',
    obstaclePrimary: '#243B63',
    obstacleEdge: '#80AEEB',
    particleColors: ['#DBEAFE', '#93C5FD', '#FDE68A'],
    audioRootHz: 587.33,
    labelEn: 'Sky Teardrop · Cloud Quartz',
    labelTa: 'வான் துளி · மேகப் படிகம்',
  },
  garden: {
    archetype: 'garden',
    gemShape: 'botanical_leaf',
    gemMaterial: 'liquid_glass',
    obstacleStyle: 'moss_stone',
    completionStyle: 'emerald_bloom',
    particleStyle: 'petals',
    bgDeep: '#081712',
    bgMid: '#112D23',
    bgHorizon: '#1B4737',
    ambientGlow: 'rgba(52, 211, 153, 0.24)',
    boardSurface: '#0E211A',
    boardCell: '#163329',
    boardBorder: '#2C6952',
    frameTrim: '#6EE7B7',
    accent: '#34D399',
    accentSoft: '#D1FAE5',
    obstaclePrimary: '#1E3D31',
    obstacleEdge: '#4EA681',
    particleColors: ['#6EE7B7', '#F9A8D4', '#FDE68A'],
    audioRootHz: 523.25,
    labelEn: 'Botanical Petal · Dew Glass',
    labelTa: 'மலர் இதழ் · பனிப் படிகம்',
  },
  dragon: {
    archetype: 'dragon',
    gemShape: 'magma_hex',
    gemMaterial: 'molten_core',
    obstacleStyle: 'obsidian_spike',
    completionStyle: 'magma_supernova',
    particleStyle: 'embers',
    bgDeep: '#1A080A',
    bgMid: '#300F13',
    bgHorizon: '#4D181E',
    ambientGlow: 'rgba(239, 68, 68, 0.26)',
    boardSurface: '#210C0F',
    boardCell: '#301317',
    boardBorder: '#7A2932',
    frameTrim: '#F87171',
    accent: '#EF4444',
    accentSoft: '#FEE2E2',
    obstaclePrimary: '#36161A',
    obstacleEdge: '#B83D47',
    particleColors: ['#FCA5A5', '#FB923C', '#FDE047'],
    audioRootHz: 369.99,
    labelEn: 'Dragon Scale · Ember Core',
    labelTa: 'டிராகன் செதில் · நெருப்பு ரத்தினம்',
  },
  palace: {
    archetype: 'palace',
    gemShape: 'royal_crown',
    gemMaterial: 'royal_foil',
    obstacleStyle: 'gilded_marble',
    completionStyle: 'royal_coronation',
    particleStyle: 'stars',
    bgDeep: '#17110A',
    bgMid: '#291E11',
    bgHorizon: '#402F1A',
    ambientGlow: 'rgba(251, 191, 36, 0.26)',
    boardSurface: '#1E170E',
    boardCell: '#2B2114',
    boardBorder: '#735828',
    frameTrim: '#FCD34D',
    accent: '#FBBF24',
    accentSoft: '#FEF9C3',
    obstaclePrimary: '#362B1C',
    obstacleEdge: '#D4A843',
    particleColors: ['#FEF08A', '#FBBF24', '#FDE68A'],
    audioRootHz: 554.37,
    labelEn: 'Royal Crown · Gilded Jewel',
    labelTa: 'அரச கிரீடம் · தங்க ரத்தினம்',
  },
  foundry: {
    archetype: 'foundry',
    gemShape: 'desert_pyramid',
    gemMaterial: 'molten_core',
    obstacleStyle: 'basalt_crag',
    completionStyle: 'solar_eclipse',
    particleStyle: 'embers',
    bgDeep: '#180E08',
    bgMid: '#2C190E',
    bgHorizon: '#472816',
    ambientGlow: 'rgba(245, 158, 11, 0.25)',
    boardSurface: '#20130B',
    boardCell: '#2F1D11',
    boardBorder: '#734624',
    frameTrim: '#F59E0B',
    accent: '#F59E0B',
    accentSoft: '#FEF3C7',
    obstaclePrimary: '#382215',
    obstacleEdge: '#BA6F34',
    particleColors: ['#FDE68A', '#FB923C', '#F59E0B'],
    audioRootHz: 415.3,
    labelEn: 'Forged Ingot · Amber Relay',
    labelTa: 'உலைப் படிகம் · பொன் ரத்தினம்',
  },
  obsidian: {
    archetype: 'obsidian',
    gemShape: 'obsidian_shard',
    gemMaterial: 'obsidian_sheen',
    obstacleStyle: 'obsidian_spike',
    completionStyle: 'void_implosion',
    particleStyle: 'sparks',
    bgDeep: '#110A10',
    bgMid: '#21121F',
    bgHorizon: '#361D32',
    ambientGlow: 'rgba(225, 29, 72, 0.23)',
    boardSurface: '#170E16',
    boardCell: '#241622',
    boardBorder: '#57314E',
    frameTrim: '#FB7185',
    accent: '#E11D48',
    accentSoft: '#FFE4E6',
    obstaclePrimary: '#291A26',
    obstacleEdge: '#8A3B5E',
    particleColors: ['#FDA4AF', '#E11D48', '#FDE68A'],
    audioRootHz: 392.0,
    labelEn: 'Volcanic Glass · Obsidian Cut',
    labelTa: 'கருங்கண்ணாடி · ஆப்சிடியன் வெட்டு',
  },
  apex: {
    archetype: 'apex',
    gemShape: 'royal_crown',
    gemMaterial: 'royal_foil',
    obstacleStyle: 'gilded_marble',
    completionStyle: 'royal_coronation',
    particleStyle: 'stars',
    bgDeep: '#160910',
    bgMid: '#29101E',
    bgHorizon: '#421930',
    ambientGlow: 'rgba(225, 29, 72, 0.28)',
    boardSurface: '#1D0D16',
    boardCell: '#2B1321',
    boardBorder: '#7D3554',
    frameTrim: '#FBBF24',
    accent: '#E11D48',
    accentSoft: '#FEF3C7',
    obstaclePrimary: '#361928',
    obstacleEdge: '#E0A83A',
    particleColors: ['#FDE68A', '#FB7185', '#34D399'],
    audioRootHz: 587.33,
    labelEn: 'Imperial Crown · Apex Ruby',
    labelTa: 'பேரரசு கிரீடம் · உச்ச ரூபி',
  },
};

const ORIGINAL_20_ARCHETYPES: BiomeArchetype[] = [
  'forest',   // 1: Crystal Forest
  'valley',   // 2: Ruby Valley
  'temple',   // 3: Emerald Temple
  'glacier',  // 4: Frozen Kingdom
  'desert',   // 5: Golden Desert
  'cyber',    // 6: Neon City
  'cavern',   // 7: Mystic Cave
  'ocean',    // 8: Ocean World
  'shadow',   // 9: Shadow Castle
  'cosmos',   // 10: Galaxy Portal
  'volcano',  // 11: Lava Kingdom
  'diamond',  // 12: Diamond Mines
  'ruins',    // 13: Ancient Ruins
  'sky',      // 14: Sky Islands
  'cyber',    // 15: Cyber World
  'garden',   // 16: Magic Garden
  'dragon',   // 17: Dragon Valley
  'palace',   // 18: Royal Palace
  'cosmos',   // 19: Cosmic Universe
  'apex',     // 20: RUBI Vanguard Sanctum
];

const BIOME_REALM_ARCHETYPES: BiomeArchetype[] = [
  'diamond',  // Quartz Cavern
  'obsidian', // Obsidian Spire
  'ocean',    // Sapphire Reef
  'foundry',  // Amber Foundry
  'temple',   // Jade Labyrinth
  'cosmos',   // Amethyst Observatory
  'glacier',  // Crimson Glacier
  'palace',   // Solar Citadel
  'cyber',    // Starforge Nexus
  'apex',     // Imperial Ruby Core
];

const ALL_GEM_SHAPES: GemShapeId[] = [
  'emerald_cut',
  'ice_diamond',
  'magma_hex',
  'sapphire_drop',
  'desert_pyramid',
  'temple_carved',
  'obsidian_shard',
  'royal_crown',
  'star_prism',
  'botanical_leaf',
];

const ALL_GEM_MATERIALS: GemMaterialId[] = [
  'crystalline',
  'frosted_ice',
  'molten_core',
  'liquid_glass',
  'burnished_amber',
  'carved_relic',
  'obsidian_sheen',
  'royal_foil',
];

const ALL_COMPLETION_STYLES: CompletionAnimStyle[] = [
  'emerald_bloom',
  'frost_shatter',
  'magma_supernova',
  'tidal_vortex',
  'solar_eclipse',
  'rune_ascension',
  'void_implosion',
  'royal_coronation',
  'aurora_cascade',
  'prism_burst',
];

const ALL_OBSTACLE_STYLES: ObstacleVisualStyle[] = [
  'moss_stone',
  'glacier_block',
  'basalt_crag',
  'coral_reef',
  'sandstone_pillar',
  'carved_monolith',
  'obsidian_spike',
  'gilded_marble',
  'circuit_core',
  'void_crystal',
];

// Color shift utility so every single chapter 1..100 has a genuinely distinct hue/lightness register
function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function shiftColor(hex: string, hueDelta: number, satDelta = 0, lightDelta = 0): string {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(h + hueDelta, Math.min(82, Math.max(12, s + satDelta)), Math.min(72, Math.max(5, l + lightDelta)));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Atmosphere titles per expedition cycle so Chapters 21..99 each have distinct world mood labels
const EXPEDITION_MOOD_EN = [
  'Twilight Basin',
  'Gilded Depths',
  'Sunken Sanctum',
  'Frostfire Ridge',
  'Astral Spire',
  'Verdant Vault',
  'Ember Crown',
  'Sovereign Rift',
];

const EXPEDITION_MOOD_TA = [
  'அந்திப் பள்ளத்தாக்கு',
  'பொன் ஆழம்',
  'மூழ்கிய சன்னதி',
  'பனிநெருப்பு முகடு',
  'விண்மீன் கோபுரம்',
  'பசுமைப் பெட்டகம்',
  'தணல் கிரீடம்',
  'பேரரசு பிளவு',
];

function buildChapterTheme(chapterId: number): ChapterThemeConfig {
  const chapter = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, chapterId - 1))];

  let archetypeKey: BiomeArchetype;
  let cycle = 0;

  if (chapterId <= 20) {
    archetypeKey = ORIGINAL_20_ARCHETYPES[chapterId - 1];
    // Give chapters 15 & 19 distinct subtle tonal variation from chapters 6 & 10
    if (chapterId === 15) cycle = 2;
    if (chapterId === 19) cycle = 3;
  } else if (chapterId === 100) {
    archetypeKey = 'apex';
    cycle = 9;
  } else {
    const offset = chapterId - 21;
    archetypeKey = BIOME_REALM_ARCHETYPES[offset % BIOME_REALM_ARCHETYPES.length];
    cycle = Math.floor(offset / BIOME_REALM_ARCHETYPES.length) + 1; // 1..8
  }

  const base = ARCHETYPES[archetypeKey];

  // Controlled artistic hue/lightness progression across expedition cycles (never clashing neon)
  // Chapters 1..20 stay faithful to their signature world palette (except 15 & 19 slight shift)
  const hueShift =
    chapterId === 100
      ? -11
      : chapterId <= 20 && chapterId !== 15 && chapterId !== 19
      ? 0
      : ((cycle * 17 + (chapterId % 5) * 5) % 44) - 22;
  const lightShift = chapterId === 100 ? 2 : cycle === 0 ? 0 : (cycle % 3) - 1;
  const satShift = chapterId === 100 ? 8 : cycle === 0 ? 0 : ((cycle % 2) === 0 ? -4 : 3);

  // Rotate gem shape/material gently for expedition cycles 21..99 so each chapter feels fresh
  // while keeping Chapters 1..20 & finale Chapter 100 anchored to their exact iconic world gem cuts
  const baseShapeIdx = ALL_GEM_SHAPES.indexOf(base.gemShape);
  const baseMatIdx = ALL_GEM_MATERIALS.indexOf(base.gemMaterial);
  const baseCompIdx = ALL_COMPLETION_STYLES.indexOf(base.completionStyle);
  const baseObsIdx = ALL_OBSTACLE_STYLES.indexOf(base.obstacleStyle);

  const gemShape: GemShapeId =
    chapterId === 100 || (chapterId <= 20 && chapterId !== 15 && chapterId !== 19)
      ? base.gemShape
      : ALL_GEM_SHAPES[(baseShapeIdx + cycle) % ALL_GEM_SHAPES.length];

  const gemMaterial: GemMaterialId =
    chapterId === 100 || (chapterId <= 20 && chapterId !== 15 && chapterId !== 19)
      ? base.gemMaterial
      : ALL_GEM_MATERIALS[(baseMatIdx + Math.floor((cycle + 1) / 2)) % ALL_GEM_MATERIALS.length];

  const completionStyle: CompletionAnimStyle =
    chapterId <= 20 || chapterId === 100
      ? base.completionStyle
      : ALL_COMPLETION_STYLES[(baseCompIdx + cycle) % ALL_COMPLETION_STYLES.length];

  const obstacleStyle: ObstacleVisualStyle =
    chapterId <= 20 || chapterId === 100
      ? base.obstacleStyle
      : ALL_OBSTACLE_STYLES[(baseObsIdx + Math.floor(cycle / 2)) % ALL_OBSTACLE_STYLES.length];

  const bgDeep = shiftColor(base.bgDeep, hueShift, satShift, lightShift);
  const bgMid = shiftColor(base.bgMid, hueShift, satShift, lightShift);
  const bgHorizon = shiftColor(base.bgHorizon, hueShift, satShift, lightShift);
  const boardSurface = shiftColor(base.boardSurface, hueShift, satShift, 0);
  const boardCell = shiftColor(base.boardCell, hueShift, satShift, 0);
  const boardBorder = shiftColor(base.boardBorder, hueShift, satShift, 0);
  const frameTrim = shiftColor(base.frameTrim, hueShift, 0, 0);
  const accent = chapterId <= 20 ? chapter.accentHex : shiftColor(base.accent, hueShift, 0, 0);
  const accentSoft = shiftColor(base.accentSoft, hueShift, -6, 0);
  const obstaclePrimary = shiftColor(base.obstaclePrimary, hueShift, satShift, 0);
  const obstacleEdge = shiftColor(base.obstacleEdge, hueShift, 0, 0);

  const particleColors = base.particleColors.map((c, idx) =>
    idx === 0 ? shiftColor(c, hueShift, 0, 0) : c
  );

  const moodEn =
    chapterId <= 20
      ? base.labelEn
      : `${EXPEDITION_MOOD_EN[(cycle - 1) % EXPEDITION_MOOD_EN.length]} · ${base.labelEn.split('·')[0].trim()}`;
  const moodTa =
    chapterId <= 20
      ? base.labelTa
      : `${EXPEDITION_MOOD_TA[(cycle - 1) % EXPEDITION_MOOD_TA.length]} · ${base.labelTa.split('·')[0].trim()}`;

  return {
    chapterId,
    chapterNameEn: chapter.nameEn,
    chapterNameTa: chapter.nameTa,
    archetype: archetypeKey,
    gemShape,
    gemMaterial,
    obstacleStyle,
    completionStyle,
    particleStyle: base.particleStyle,
    motifSeed: chapterId * 37 + cycle * 13,
    gemTitleEn: moodEn,
    gemTitleTa: moodTa,
    audioRootHz: Math.round(base.audioRootHz * (1 + ((chapterId % 7) - 3) * 0.025) * 100) / 100,
    palette: {
      bgDeep,
      bgMid,
      bgHorizon,
      ambientGlow: hexToRgba(accent, 0.24),
      boardSurface,
      boardCell,
      boardBorder,
      frameTrim,
      accent,
      accentSoft,
      obstaclePrimary,
      obstacleEdge,
      particleColors,
    },
  };
}

export const CHAPTER_THEMES: ChapterThemeConfig[] = Array.from(
  { length: CHAPTERS.length },
  (_, idx) => buildChapterTheme(idx + 1)
);

export function getChapterTheme(chapterId: number): ChapterThemeConfig {
  const safeIdx = Math.max(0, Math.min(CHAPTER_THEMES.length - 1, Math.floor(chapterId || 1) - 1));
  return CHAPTER_THEMES[safeIdx];
}

export function getThemeForLevel(levelId: number, chapterId: number): ChapterThemeConfig {
  if (levelId === -1) {
    // Daily challenge rotates through iconic fantasy chapters by day-of-year
    const dayIndex = Math.floor(Date.now() / (24 * 60 * 60 * 1000)) % 20;
    return CHAPTER_THEMES[dayIndex];
  }
  if (levelId === -2) {
    // Weekly challenge showcases Cosmic / Royal / Apex realms
    return CHAPTER_THEMES[18];
  }
  if (levelId <= -101 && levelId >= -120) {
    // Bonus Vault levels each showcase a distinct chapter theme across 1..100
    const vaultIdx = Math.abs(levelId + 100) - 1;
    return CHAPTER_THEMES[(vaultIdx * 5) % CHAPTER_THEMES.length];
  }
  return getChapterTheme(chapterId);
}
