import { ChapterDefinition, DifficultyTier } from './types';
import { TOTAL_CHAPTERS } from './monetizationConfig';

const ORIGINAL_TWENTY_CHAPTERS: Omit<ChapterDefinition, 'difficulty'>[] = [
  {
    id: 1,
    nameEn: 'Crystal Forest',
    nameTa: 'படிகக் காடு',
    subtitleEn: 'Awaken the first shards',
    subtitleTa: 'முதல் படிகங்களை இணைக்கவும்',
    accentHex: '#10B981',
    mechanicSummaryEn: 'Crystal Pair Linking & Full-Board Flow',
    mechanicSummaryTa: 'படிக இணைப்பு & முழுப் பலகை நிரப்புதல்',
    rewardCoins: 40,
  },
  {
    id: 2,
    nameEn: 'Ruby Valley',
    nameTa: 'ரூபி பள்ளத்தாக்கு',
    subtitleEn: 'Carved stone passages',
    subtitleTa: 'கல் தடைகளைத் தாண்டும் பாதைகள்',
    accentHex: '#E11D48',
    mechanicSummaryEn: 'Stone Obstacles & Tight Corridors',
    mechanicSummaryTa: 'கல் தடைகள் & குறுகிய பாதைகள்',
    rewardCoins: 45,
  },
  {
    id: 3,
    nameEn: 'Emerald Temple',
    nameTa: 'மரகதக் கோயில்',
    subtitleEn: 'Unseal ancient gates',
    subtitleTa: 'பூட்டிய கதவுகளைத் திறக்கவும்',
    accentHex: '#059669',
    mechanicSummaryEn: 'Locked Gates opened by Primary Pair',
    mechanicSummaryTa: 'முதல் இணைப்பால் திறக்கும் பூட்டிய கட்டங்கள்',
    rewardCoins: 50,
  },
  {
    id: 4,
    nameEn: 'Frozen Kingdom',
    nameTa: 'உறைந்த இராச்சியம்',
    subtitleEn: 'Step across crystalline rifts',
    subtitleTa: 'பனி நுழைவாயில்கள் வழியே பயணம்',
    accentHex: '#38BDF8',
    mechanicSummaryEn: 'Dimensional Portals',
    mechanicSummaryTa: 'மாய நுழைவாயில்கள் (Portals)',
    rewardCoins: 55,
  },
  {
    id: 5,
    nameEn: 'Golden Desert',
    nameTa: 'தங்கப் பாலைவனம்',
    subtitleEn: 'Uncover buried relics',
    subtitleTa: 'புதைந்த போனஸ் படிகங்கள்',
    accentHex: '#F59E0B',
    mechanicSummaryEn: 'Hidden Bonus Crystals & Sequence Locks',
    mechanicSummaryTa: 'மறைந்த போனஸ் படிகங்கள் & வரிசை இணைப்பு',
    rewardCoins: 60,
  },
  {
    id: 6,
    nameEn: 'Neon City',
    nameTa: 'நியான் நகரம்',
    subtitleEn: 'Follow the directional grid',
    subtitleTa: 'ஒருவழிப் பாதை சவால்கள்',
    accentHex: '#8B5CF6',
    mechanicSummaryEn: 'One-Way Directional Conduits',
    mechanicSummaryTa: 'ஒருவழித் திசைப் பாதைகள்',
    rewardCoins: 65,
  },
  {
    id: 7,
    nameEn: 'Mystic Cave',
    nameTa: 'மாயக் குகை',
    subtitleEn: 'Every move counts',
    subtitleTa: 'குறைந்த நகர்வுகளில் தீர்க்கவும்',
    accentHex: '#6366F1',
    mechanicSummaryEn: 'Move-Budget Efficiency Boards',
    mechanicSummaryTa: 'நகர்வு வரம்பு பலகைகள்',
    rewardCoins: 70,
  },
  {
    id: 8,
    nameEn: 'Ocean World',
    nameTa: 'கடல் உலகம்',
    subtitleEn: 'Tides shift the gates',
    subtitleTa: 'அலைகளால் மாறும் கதவுகள்',
    accentHex: '#06B6D4',
    mechanicSummaryEn: 'Shifting Tide Gates & Timed Trials',
    mechanicSummaryTa: 'மாறும் கதவுகள் & நேரச் சவால்கள்',
    rewardCoins: 75,
  },
  {
    id: 9,
    nameEn: 'Shadow Castle',
    nameTa: 'நிழல் கோட்டை',
    subtitleEn: 'Master sealed vaults',
    subtitleTa: 'இருண்ட கோட்டையின் ரகசியங்கள்',
    accentHex: '#A855F7',
    mechanicSummaryEn: 'Portals + Locked Gates + Sequence',
    mechanicSummaryTa: 'நுழைவாயில்கள் + பூட்டுகள் + வரிசை',
    rewardCoins: 80,
  },
  {
    id: 10,
    nameEn: 'Galaxy Portal',
    nameTa: 'விண்மீன் வாயில்',
    subtitleEn: 'Refract starlight prisms',
    subtitleTa: 'நட்சத்திர ஒளிப் பிரிசம் இணைப்பு',
    accentHex: '#EC4899',
    mechanicSummaryEn: 'Prism Switch Nodes & Dual Portals',
    mechanicSummaryTa: 'பிரிசம் சுவிட்சுகள் & இரட்டை வாயில்கள்',
    rewardCoins: 85,
  },
  {
    id: 11,
    nameEn: 'Lava Kingdom',
    nameTa: 'எரிமலை இராச்சியம்',
    subtitleEn: 'Navigate molten fissures',
    subtitleTa: 'நெருப்புப் பிளவுகளைக் கடக்கவும்',
    accentHex: '#F97316',
    mechanicSummaryEn: 'Dense Obstacles & One-Way Bridges',
    mechanicSummaryTa: 'அடர்ந்த தடைகள் & ஒருவழிப் பாலங்கள்',
    rewardCoins: 90,
  },
  {
    id: 12,
    nameEn: 'Diamond Mines',
    nameTa: 'வைரச் சுரங்கம்',
    subtitleEn: 'Deep subterranean veins',
    subtitleTa: 'ஆழமான வைரப் பாதைகள்',
    accentHex: '#22D3EE',
    mechanicSummaryEn: 'Hidden Gems & Tight Move Limits',
    mechanicSummaryTa: 'மறைந்த ரத்தினங்கள் & நகர்வு வரம்பு',
    rewardCoins: 95,
  },
  {
    id: 13,
    nameEn: 'Ancient Ruins',
    nameTa: 'பழங்கால இடிபாடுகள்',
    subtitleEn: 'Decipher stone sequences',
    subtitleTa: 'பழமையான கல் வரிசைகள்',
    accentHex: '#D97706',
    mechanicSummaryEn: 'Multi-Stage Sequence & Locked Ruins',
    mechanicSummaryTa: 'பல கட்ட வரிசை & பூட்டிய இடிபாடுகள்',
    rewardCoins: 100,
  },
  {
    id: 14,
    nameEn: 'Sky Islands',
    nameTa: 'வான் தீவுகள்',
    subtitleEn: 'Bridge floating sanctuaries',
    subtitleTa: 'மிதக்கும் தீவுகளை இணைக்கவும்',
    accentHex: '#60A5FA',
    mechanicSummaryEn: 'Sky Portals & Shifting Wind Gates',
    mechanicSummaryTa: 'வான் வாயில்கள் & மாறும் காற்று கதவுகள்',
    rewardCoins: 105,
  },
  {
    id: 15,
    nameEn: 'Cyber World',
    nameTa: 'சைபர் உலகம்',
    subtitleEn: 'High-speed circuit routing',
    subtitleTa: 'அதிவேக மின்சுற்றுப் பாதைகள்',
    accentHex: '#8B5CF6',
    mechanicSummaryEn: 'One-Way Circuits, Prisms & Timed Runs',
    mechanicSummaryTa: 'ஒருவழிச் சுற்றுகள் & நேர ஓட்டம்',
    rewardCoins: 110,
  },
  {
    id: 16,
    nameEn: 'Magic Garden',
    nameTa: 'மந்திரத் தோட்டம்',
    subtitleEn: 'Intertwined botanical paths',
    subtitleTa: 'மந்திர மலர் இணைப்புப் பாதைகள்',
    accentHex: '#34D399',
    mechanicSummaryEn: 'Intertwined Obstacles & Bonus Gems',
    mechanicSummaryTa: 'சிக்கல் பலகை & மறைந்த ரத்தினம்',
    rewardCoins: 115,
  },
  {
    id: 17,
    nameEn: 'Dragon Valley',
    nameTa: 'டிராகன் பள்ளத்தாக்கு',
    subtitleEn: 'Trial of flame and crystal',
    subtitleTa: 'நெருப்பு மற்றும் படிகப் பரீட்சை',
    accentHex: '#EF4444',
    mechanicSummaryEn: 'Portals, Gates & Sequence Trials',
    mechanicSummaryTa: 'வாயில்கள் & வரிசை சவால்',
    rewardCoins: 120,
  },
  {
    id: 18,
    nameEn: 'Royal Palace',
    nameTa: 'அரச மாளிகை',
    subtitleEn: 'Crown chamber mosaics',
    subtitleTa: 'மன்னர் மண்டபப் படிக அமைப்பு',
    accentHex: '#FBBF24',
    mechanicSummaryEn: 'Royal Vaults & Move Mastery',
    mechanicSummaryTa: 'அரச பெட்டகம் & நகர்வுத் திறன்',
    rewardCoins: 125,
  },
  {
    id: 19,
    nameEn: 'Cosmic Universe',
    nameTa: 'பிரபஞ்ச வெளி',
    subtitleEn: 'Align celestial constellations',
    subtitleTa: 'விண்மீன் மண்டல இணைப்பு',
    accentHex: '#C084FC',
    mechanicSummaryEn: 'Deep Space Crystal Networks',
    mechanicSummaryTa: 'ஆழ்விண்வெளி படிக வலைப்பின்னல்',
    rewardCoins: 130,
  },
  {
    id: 20,
    nameEn: 'RUBI Vanguard Sanctum',
    nameTa: 'ரூபி முன்னோடி சன்னதி',
    subtitleEn: 'Gateway to deeper expeditions',
    subtitleTa: 'ஆழமான சுரங்கப் பயணத்தின் வாயில்',
    accentHex: '#E11D48',
    mechanicSummaryEn: 'Combined Mechanics Checkpoint',
    mechanicSummaryTa: 'அனைத்து சவால்களின் சோதனை நிலை',
    rewardCoins: 140,
  },
];

const BIOME_REALMS: {
  en: string;
  ta: string;
  subEn: string;
  subTa: string;
  accent: string;
  mechEn: string;
  mechTa: string;
}[] = [
  {
    en: 'Quartz Cavern',
    ta: 'குவார்ட்ஸ் குகை',
    subEn: 'Clear crystal veins below the valley',
    subTa: 'பள்ளத்தாக்கின் கீழ் உள்ள படிக நரம்புகள்',
    accent: '#38BDF8',
    mechEn: 'Precision Obstacles & Locked Conduits',
    mechTa: 'துல்லியத் தடைகள் & பூட்டிய பாதைகள்',
  },
  {
    en: 'Obsidian Spire',
    ta: 'ஆப்சிடியன் கோபுரம்',
    subEn: 'Volcanic glass corridors',
    subTa: 'எரிமலைக் கண்ணாடிப் பாதைகள்',
    accent: '#E11D48',
    mechEn: 'Directional Conduits & Move Limits',
    mechTa: 'ஒருவழிப் பாதைகள் & நகர்வு வரம்பு',
  },
  {
    en: 'Sapphire Reef',
    ta: 'நீலக்கடல் பாறை',
    subEn: 'Submerged crystal arches',
    subTa: 'நீருக்கடியில் உள்ள படிக வளைவுகள்',
    accent: '#06B6D4',
    mechEn: 'Warp Portals & Shifting Tide Gates',
    mechTa: 'மாய வாயில்கள் & மாறும் அலை கதவுகள்',
  },
  {
    en: 'Amber Foundry',
    ta: 'அம்பர் உலைக்கூடம்',
    subEn: 'Molten gold and ancient relays',
    subTa: 'உருகிய தங்கம் & பழமையான இணைப்புகள்',
    accent: '#F59E0B',
    mechEn: 'Prism Relays & Bonus Relics',
    mechTa: 'பிரிசம் சுவிட்சுகள் & போனஸ் ரத்தினங்கள்',
  },
  {
    en: 'Jade Labyrinth',
    ta: 'பச்சைக்கல் தளம்',
    subEn: 'Interlocking emerald mazes',
    subTa: 'பின்னப்பட்ட மரகதச் சிக்கல்கள்',
    accent: '#10B981',
    mechEn: 'Sequence Orders & Locked Vaults',
    mechTa: 'வரிசை இணைப்பு & பூட்டிய பெட்டகங்கள்',
  },
  {
    en: 'Amethyst Observatory',
    ta: 'அமெதிஸ்ட் வான்கூடம்',
    subEn: 'Refracted starlight chambers',
    subTa: 'நட்சத்திர ஒளிப் பிரதிபலிப்பு அறைகள்',
    accent: '#A855F7',
    mechEn: 'Portals, Prisms & Timed Runs',
    mechTa: 'வாயில்கள், பிரிசம் & நேரச் சவால்கள்',
  },
  {
    en: 'Crimson Glacier',
    ta: 'செந்நிறப் பனிமலை',
    subEn: 'Frozen ruby fractures',
    subTa: 'உறைந்த ரூபி பிளவுகள்',
    accent: '#FB7185',
    mechEn: 'Dense Obstacles & Shifting Gates',
    mechTa: 'அடர்ந்த தடைகள் & மாறும் கதவுகள்',
  },
  {
    en: 'Solar Citadel',
    ta: 'சூரியக் கோட்டை',
    subEn: 'Radiant golden corridors',
    subTa: 'ஒளிரும் தங்கப் பாதைகள்',
    accent: '#FBBF24',
    mechEn: 'High-Efficiency Move Budgets',
    mechTa: 'குறைந்த நகர்வுத் திறன் சவால்கள்',
  },
  {
    en: 'Starforge Nexus',
    ta: 'விண்மீன் உலை மையம்',
    subEn: 'Deep-core crystal circuits',
    subTa: 'ஆழ்மையப் படிக மின்சுற்றுகள்',
    accent: '#818CF6',
    mechEn: 'Full Multi-Mechanic Mastery',
    mechTa: 'அனைத்து புதிர் விதிகளின் இணைப்பு',
  },
  {
    en: 'Imperial Ruby Core',
    ta: 'பேரரசு ரூபி மையம்',
    subEn: 'The heart of RUBI MINE',
    subTa: 'ரூபி மைனின் இதயப் பகுதி',
    accent: '#E11D48',
    mechEn: 'Grandmaster Crystal Synthesis',
    mechTa: 'கிராண்ட்மாஸ்டர் படிக இணைப்பு',
  },
];

const TIER_SUFFIX_EN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export function getDifficultyForChapter(chapterId: number): DifficultyTier {
  if (chapterId <= 10) return 'Beginner';
  if (chapterId <= 25) return 'Easy';
  if (chapterId <= 45) return 'Medium';
  if (chapterId <= 65) return 'Hard';
  if (chapterId <= 85) return 'Expert';
  return 'Master';
}

export const CHAPTERS: ChapterDefinition[] = Array.from({ length: TOTAL_CHAPTERS }, (_, index) => {
  const id = index + 1;
  const difficulty = getDifficultyForChapter(id);

  if (id <= ORIGINAL_TWENTY_CHAPTERS.length) {
    return {
      ...ORIGINAL_TWENTY_CHAPTERS[index],
      difficulty,
    };
  }

  if (id === TOTAL_CHAPTERS) {
    return {
      id: 100,
      nameEn: 'RUBI Ultimate Apex',
      nameTa: 'ரூபி இறுதி உச்சம்',
      subtitleEn: 'Conquer Level 1000 and crown the Ruby Vault',
      subtitleTa: 'நிலை 1000-ஐ வென்று ரூபி கிரீடத்தைச் சூடுங்கள்',
      accentHex: '#E11D48',
      difficulty: 'Master',
      mechanicSummaryEn: '9×9 Grand Finale · All Mechanics Combined',
      mechanicSummaryTa: '9×9 இறுதிச் சவால் · அனைத்து விதிகளும் இணைந்தவை',
      rewardCoins: 300,
    };
  }

  const offset = id - ORIGINAL_TWENTY_CHAPTERS.length - 1;
  const biome = BIOME_REALMS[offset % BIOME_REALMS.length];
  const cycleIndex = Math.floor(offset / BIOME_REALMS.length);
  const roman = TIER_SUFFIX_EN[cycleIndex % TIER_SUFFIX_EN.length];

  return {
    id,
    nameEn: `${biome.en} ${roman}`,
    nameTa: `${biome.ta} ${roman}`,
    subtitleEn: biome.subEn,
    subtitleTa: biome.subTa,
    accentHex: biome.accent,
    difficulty,
    mechanicSummaryEn: biome.mechEn,
    mechanicSummaryTa: biome.mechTa,
    rewardCoins: Math.min(240, 60 + Math.floor(id / 5) * 8),
  };
});
