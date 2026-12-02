import {
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from '../game/monetizationConfig';
import { AchievementDefinition, BoardThemeId, PlayerSaveData } from '../game/types';
import { clampVolume } from './audio';
import { DEFAULT_NOTIFICATION_PREFS } from './notifications';

const STORAGE_KEY = 'rubi_puzzle_quest_save_v1';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_first_spark',
    titleEn: 'First Crystal Linked',
    titleTa: 'முதல் படிக இணைப்பு',
    descriptionEn: 'Complete Level 1 in Crystal Forest.',
    descriptionTa: 'படிகக் காட்டில் நிலை 1-ஐ முடிக்கவும்.',
    rewardCoins: 15,
    target: 1,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_chapter_one',
    titleEn: 'Forest Explorer',
    titleTa: 'வன ஆய்வாளர்',
    descriptionEn: 'Complete 10 levels.',
    descriptionTa: '10 நிலைகளை முடிக்கவும்.',
    rewardCoins: 30,
    target: 10,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_star_collector',
    titleEn: 'Starlight Collector',
    titleTa: 'நட்சத்திர சேகரிப்பாளர்',
    descriptionEn: 'Earn 30 total stars.',
    descriptionTa: 'மொத்தம் 30 நட்சத்திரங்கள் பெறவும்.',
    rewardCoins: 40,
    target: 30,
    metric: 'totalStars',
  },
  {
    id: 'ach_fifty_solver',
    titleEn: 'Master Pathfinder',
    titleTa: 'பாதை வல்லுநர்',
    descriptionEn: 'Complete 50 levels.',
    descriptionTa: '50 நிலைகளை முடிக்கவும்.',
    rewardCoins: 75,
    rewardKeys: 1,
    target: 50,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_century_quest',
    titleEn: 'Beginner Tier Conqueror',
    titleTa: 'தொடக்க நிலை வெற்றியாளர்',
    descriptionEn: 'Complete 100 levels.',
    descriptionTa: '100 நிலைகளை முடிக்கவும்.',
    rewardCoins: 120,
    rewardKeys: 1,
    target: 100,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_easy_tier',
    titleEn: 'Emerald Expeditionist',
    titleTa: 'மரகதப் பயண நாயகன்',
    descriptionEn: 'Complete 250 levels.',
    descriptionTa: '250 நிலைகளை முடிக்கவும்.',
    rewardCoins: 200,
    rewardKeys: 2,
    target: 250,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_halfway_miner',
    titleEn: 'Deep Core Architect',
    titleTa: 'ஆழ்சுரங்க சிற்பி',
    descriptionEn: 'Complete 500 levels.',
    descriptionTa: '500 நிலைகளை முடிக்கவும்.',
    rewardCoins: 350,
    rewardKeys: 3,
    target: 500,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_grand_champion',
    titleEn: 'RUBI MINE Sovereign',
    titleTa: 'ரூபி மைன் சக்கரவர்த்தி',
    descriptionEn: 'Complete all 1,000 campaign levels.',
    descriptionTa: 'அனைத்து 1,000 நிலைகளையும் முடிக்கவும்.',
    rewardCoins: 1000,
    rewardKeys: 5,
    target: TOTAL_CAMPAIGN_LEVELS,
    metric: 'levelsCompleted',
  },
  {
    id: 'ach_star_nova',
    titleEn: 'Constellation Keeper',
    titleTa: 'நட்சத்திர மண்டல காவலர்',
    descriptionEn: 'Earn 300 total stars.',
    descriptionTa: 'மொத்தம் 300 நட்சத்திரங்கள் பெறவும்.',
    rewardCoins: 150,
    rewardKeys: 1,
    target: 300,
    metric: 'totalStars',
  },
  {
    id: 'ach_daily_habit',
    titleEn: 'Daily Devotee',
    titleTa: 'தினசரி சாதனையாளர்',
    descriptionEn: 'Reach a 3-day login streak.',
    descriptionTa: '3 நாட்கள் தொடர்ந்து உள்நுழையவும்.',
    rewardCoins: 25,
    target: 3,
    metric: 'streak',
  },
  {
    id: 'ach_weekly_habit',
    titleEn: 'Weekly Crystal Guardian',
    titleTa: 'வாராந்திர படிக காவலர்',
    descriptionEn: 'Reach a 7-day login streak.',
    descriptionTa: '7 நாட்கள் தொடர்ந்து உள்நுழையவும்.',
    rewardCoins: 60,
    rewardKeys: 1,
    target: 7,
    metric: 'streak',
  },
  {
    id: 'ach_daily_puzzle',
    titleEn: 'Oracle of the Day',
    titleTa: 'தினசரி புதிர் வெற்றியாளர்',
    descriptionEn: 'Solve a Daily Puzzle challenge.',
    descriptionTa: 'தினசரி புதிர் சவாலைத் தீர்க்கவும்.',
    rewardCoins: 25,
    target: 1,
    metric: 'dailyChallenges',
  },
];

const VALID_THEMES: BoardThemeId[] = [
  'obsidian',
  'royal_amethyst',
  'emerald_vault',
  'solar_gold',
];

export function createInitialSaveData(): PlayerSaveData {
  const randomSuffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return {
    playerId: `RM-${randomSuffix}`,
    nickname: 'Crystal Miner',
    language: 'en',
    currentLevel: 1,
    levelProgress: {},
    coins: 50,
    levelKeys: 1,
    boosters: {
      hint: 2,
      undo: 3,
      shuffle: 1,
      extraMoves: 1,
    },
    dailyStreak: 0,
    lastDailyClaimDate: null,
    claimedChapterRewards: [],
    claimedAchievements: [],
    completedDailyDates: [],
    completedWeeklyKeys: [],
    keyUnlockedLevels: [],
    unlockedBonusLevels: [],
    completedBonusLevels: [],
    claimedRewardKeys: [],
    verifiedPurchaseTokens: [],
    adsWatchedCount: 0,
    adDailyDate: null,
    adDailyCount: 0,
    adHintProgress: 0,
    adKeyProgress: 0,
    entitlements: {
      adFree: false,
      bonusPack: false,
      themePack: false,
    },
    activeTheme: 'obsidian',
    tutorialSeen: false,
    soundEnabled: true,
    soundVolume: 85,
    musicEnabled: false,
    musicVolume: 70,
    hapticsEnabled: true,
    notificationPrefs: {
      ...DEFAULT_NOTIFICATION_PREFS,
      categories: { ...DEFAULT_NOTIFICATION_PREFS.categories },
    },
    inboxReadIds: [],
    inboxClearedAt: 0,
    transactions: [
      {
        id: 'tx_welcome',
        delta: 50,
        reason: 'welcome_bonus',
        category: 'bonus',
        balanceAfter: 50,
        timestamp: Date.now(),
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Safely migrates legacy 200-level RUBI MINE saves to the 1,000-level commercial schema
 * without resetting existing levels, stars, coins, boosters, or preferences.
 */
export function hydratePlayerSave(partial: Partial<PlayerSaveData>): PlayerSaveData {
  const defaults = createInitialSaveData();
  const np = partial.notificationPrefs;
  const ent = partial.entitlements;

  const safeTheme: BoardThemeId =
    partial.activeTheme && VALID_THEMES.includes(partial.activeTheme)
      ? partial.activeTheme
      : 'obsidian';

  const safeCurrentLevel =
    typeof partial.currentLevel === 'number' && Number.isFinite(partial.currentLevel)
      ? Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(partial.currentLevel)))
      : defaults.currentLevel;

  return {
    ...defaults,
    ...partial,
    currentLevel: safeCurrentLevel,
    coins:
      typeof partial.coins === 'number' && Number.isFinite(partial.coins)
        ? Math.max(0, Math.floor(partial.coins))
        : defaults.coins,
    levelKeys:
      typeof partial.levelKeys === 'number' && Number.isFinite(partial.levelKeys)
        ? Math.max(0, Math.floor(partial.levelKeys))
        : defaults.levelKeys,
    boosters: { ...defaults.boosters, ...(partial.boosters || {}) },
    levelProgress: partial.levelProgress || {},
    claimedChapterRewards: Array.isArray(partial.claimedChapterRewards)
      ? partial.claimedChapterRewards
      : [],
    claimedAchievements: Array.isArray(partial.claimedAchievements)
      ? partial.claimedAchievements
      : [],
    completedDailyDates: Array.isArray(partial.completedDailyDates)
      ? partial.completedDailyDates
      : [],
    completedWeeklyKeys: Array.isArray(partial.completedWeeklyKeys)
      ? partial.completedWeeklyKeys
      : [],
    keyUnlockedLevels: Array.isArray(partial.keyUnlockedLevels) ? partial.keyUnlockedLevels : [],
    unlockedBonusLevels: Array.isArray(partial.unlockedBonusLevels)
      ? partial.unlockedBonusLevels
      : [],
    completedBonusLevels: Array.isArray(partial.completedBonusLevels)
      ? partial.completedBonusLevels
      : [],
    claimedRewardKeys: Array.isArray(partial.claimedRewardKeys)
      ? partial.claimedRewardKeys
      : [],
    verifiedPurchaseTokens: Array.isArray(partial.verifiedPurchaseTokens)
      ? partial.verifiedPurchaseTokens
      : [],
    adDailyDate: typeof partial.adDailyDate === 'string' ? partial.adDailyDate : null,
    adDailyCount:
      typeof partial.adDailyCount === 'number' && Number.isFinite(partial.adDailyCount)
        ? Math.max(0, Math.floor(partial.adDailyCount))
        : 0,
    adHintProgress:
      typeof partial.adHintProgress === 'number' && Number.isFinite(partial.adHintProgress)
        ? Math.max(0, Math.min(10, Math.floor(partial.adHintProgress)))
        : 0,
    adKeyProgress:
      typeof partial.adKeyProgress === 'number' && Number.isFinite(partial.adKeyProgress)
        ? Math.max(0, Math.min(10, Math.floor(partial.adKeyProgress)))
        : 0,
    entitlements: {
      adFree: Boolean(ent?.adFree),
      bonusPack: Boolean(ent?.bonusPack),
      themePack: Boolean(ent?.themePack),
    },
    activeTheme:
      safeTheme !== 'obsidian' && !ent?.themePack ? 'obsidian' : safeTheme,
    tutorialSeen: Boolean(partial.tutorialSeen),
    soundVolume: clampVolume(partial.soundVolume, defaults.soundVolume),
    musicVolume: clampVolume(partial.musicVolume, defaults.musicVolume),
    notificationPrefs: {
      masterEnabled:
        typeof np?.masterEnabled === 'boolean'
          ? np.masterEnabled
          : defaults.notificationPrefs.masterEnabled,
      permissionAsked: Boolean(np?.permissionAsked),
      permissionState:
        np?.permissionState === 'granted' || np?.permissionState === 'denied'
          ? np.permissionState
          : 'default',
      categories: {
        ...defaults.notificationPrefs.categories,
        ...(np?.categories || {}),
      },
    },
    inboxReadIds: Array.isArray(partial.inboxReadIds) ? partial.inboxReadIds : [],
    inboxClearedAt: typeof partial.inboxClearedAt === 'number' ? partial.inboxClearedAt : 0,
    transactions: Array.isArray(partial.transactions) ? partial.transactions : defaults.transactions,
  };
}

const STORAGE_KEY_PREFIX = 'rubi_mine_save_v2_';

function getScopedStorageKey(uid?: string): string {
  if (uid && uid.trim().length > 0) {
    return `${STORAGE_KEY_PREFIX}${uid.trim()}`;
  }
  return STORAGE_KEY;
}

export function loadPlayerSave(uid?: string): PlayerSaveData {
  try {
    const key = getScopedStorageKey(uid);
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const fresh = createInitialSaveData();
      if (uid) fresh.playerId = uid;
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    // Never load a cached save belonging to a different UID
    if (uid && parsed.playerId && parsed.playerId !== uid) {
      const fresh = createInitialSaveData();
      fresh.playerId = uid;
      return fresh;
    }
    return hydratePlayerSave(parsed);
  } catch {
    return createInitialSaveData();
  }
}

export function savePlayerData(data: PlayerSaveData, uid?: string): void {
  try {
    const targetUid = uid || (data.playerId && !data.playerId.startsWith('RM-') ? data.playerId : undefined);
    const key = getScopedStorageKey(targetUid);
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearLegacySharedSave(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors cleanly
  }
}

export function computePlayerStats(save: PlayerSaveData) {
  let completedLevels = 0;
  let totalStars = 0;

  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    const prog = save.levelProgress[id];
    if (prog?.completed) {
      completedLevels++;
      totalStars += prog.stars || 0;
    }
  }

  let completedChapters = 0;
  for (let ch = 1; ch <= TOTAL_CHAPTERS; ch++) {
    const start = (ch - 1) * 10 + 1;
    let allDone = true;
    for (let id = start; id < start + 10; id++) {
      if (!save.levelProgress[id]?.completed) {
        allDone = false;
        break;
      }
    }
    if (allDone) completedChapters++;
  }

  return {
    completedLevels,
    totalStars,
    completedChapters,
    completedBonusLevels: save.completedBonusLevels?.length || 0,
  };
}

export function getAchievementProgress(save: PlayerSaveData, ach: AchievementDefinition): number {
  const stats = computePlayerStats(save);
  switch (ach.metric) {
    case 'levelsCompleted':
      return stats.completedLevels;
    case 'totalStars':
      return stats.totalStars;
    case 'chaptersCompleted':
      return stats.completedChapters;
    case 'dailyChallenges':
      return save.completedDailyDates.length;
    case 'adsWatched':
      return save.adsWatchedCount;
    case 'streak':
      return save.dailyStreak;
  }
}
