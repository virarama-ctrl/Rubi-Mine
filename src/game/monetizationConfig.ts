import {
  BoardThemeId,
  BoosterType,
  PlayerSaveData,
  RewardedAdTrack,
} from './types';

export const TOTAL_CAMPAIGN_LEVELS = 1000;
export const LEVELS_PER_CHAPTER = 10;
export const TOTAL_CHAPTERS = TOTAL_CAMPAIGN_LEVELS / LEVELS_PER_CHAPTER; // 100
export const TOTAL_BONUS_VAULT_LEVELS = 20;

export const DIFFICULTY_RANGES = {
  Beginner: { start: 1, end: 100, startChapter: 1, endChapter: 10 },
  Easy: { start: 101, end: 250, startChapter: 11, endChapter: 25 },
  Medium: { start: 251, end: 450, startChapter: 26, endChapter: 45 },
  Hard: { start: 451, end: 650, startChapter: 46, endChapter: 65 },
  Expert: { start: 651, end: 850, startChapter: 66, endChapter: 85 },
  Master: { start: 851, end: 1000, startChapter: 86, endChapter: 100 },
} as const;

/**
 * Central, single-source-of-truth reward & economy configuration.
 * Avoid hardcoding reward or limit numbers in UI components.
 */
export const REWARD_CONFIG = {
  // Gameplay & progression rewards
  levelCompleteCoins: 10,
  levelReplayCoins: 2,
  threeStarBonusCoins: 10,
  dailyLoginCoins: 20,
  dailyChallengeCoins: 30,
  weeklyChallengeCoins: 60,
  bonusVaultCoins: 45,
  bonusCrystalCoins: 5,

  // Rewarded ad economy (Phase 4 & 5)
  rewardedAdCoins: 10, // 1 completed rewarded ad = 10 RUBI COINS
  adsRequiredForCoins: 1,
  adsRequiredForHint: 2, // 2 completed rewarded ads = 1 Hint
  adsRequiredForKey: 3, // 3 completed rewarded ads = 1 Level Key
  adsRequiredForExtraMoves: 1,
  dailyRewardedAdLimit: 15, // Configurable daily cap per player

  // Interstitial fairness controls
  interstitialEveryNLevels: 5,
  interstitialCooldownMs: 90_000,

  // Optional coin spending for boosters & keys (non-transferable virtual currency)
  boosterCoinPrices: {
    hint: 20,
    undo: 10,
    shuffle: 15,
    extraMoves: 30,
  } satisfies Record<BoosterType, number>,
  levelKeyCoinPrice: 80,
} as const;

export const CURRENCY_POLICY = {
  name: 'RUBI COINS',
  transferable: false,
  cashRedeemable: false,
  noticeEn:
    'RUBI COINS are non-transferable in-game virtual currency with no real-world monetary value and cannot be exchanged for cash.',
  noticeTa:
    'ரூபி காயின்கள் விளையாட்டிற்குள் மட்டுமே பயன்படுத்தப்படும் மெய்நிகர் நாணயம். இதை பிறருக்கு மாற்றவோ பணமாக மாற்றவோ முடியாது.',
} as const;

export interface BillingProductDefinition {
  productId: string;
  skuCategory: 'coins' | 'hints' | 'keys' | 'non_consumable';
  productType: 'inapp_consumable' | 'inapp_non_consumable';
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  referencePriceLabel: string;
  grant: {
    coins?: number;
    hints?: number;
    keys?: number;
    entitlement?: 'adFree' | 'bonusPack' | 'themePack';
  };
  /** Must be created & activated in Google Play Console before live release */
  playConsoleConfigured: boolean;
}

/**
 * Configurable Google Play Billing product catalog (Phase 6).
 * Product IDs are templates aligned with bundle `com.rubimine`.
 * Real prices are fetched dynamically from Google Play Billing `queryProductDetails()` on Android.
 */
export const PLAY_BILLING_CATALOG: BillingProductDefinition[] = [
  // Consumable: RUBI COINS
  {
    productId: 'com.rubimine.coins_small',
    skuCategory: 'coins',
    productType: 'inapp_consumable',
    titleEn: 'Small Coin Pack',
    titleTa: 'சிறிய காயின் தொகுப்பு',
    descriptionEn: '150 RUBI COINS for optional hints and boosters.',
    descriptionTa: 'குறிப்புகள் மற்றும் பூஸ்டர்களுக்கு 150 ரூபி காயின்கள்.',
    referencePriceLabel: 'Google Play Price',
    grant: { coins: 150 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.coins_medium',
    skuCategory: 'coins',
    productType: 'inapp_consumable',
    titleEn: 'Medium Coin Pack',
    titleTa: 'நடுத்தர காயின் தொகுப்பு',
    descriptionEn: '500 RUBI COINS for extended puzzle sessions.',
    descriptionTa: 'நீண்ட புதிர் பயணத்திற்கு 500 ரூபி காயின்கள்.',
    referencePriceLabel: 'Google Play Price',
    grant: { coins: 500 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.coins_large',
    skuCategory: 'coins',
    productType: 'inapp_consumable',
    titleEn: 'Large Coin Pack',
    titleTa: 'பெரிய காயின் தொகுப்பு',
    descriptionEn: '1,400 RUBI COINS vault bundle.',
    descriptionTa: '1,400 ரூபி காயின்கள் கொண்ட மாபெரும் தொகுப்பு.',
    referencePriceLabel: 'Google Play Price',
    grant: { coins: 1400 },
    playConsoleConfigured: false,
  },

  // Consumable: HINT PACKS
  {
    productId: 'com.rubimine.hints_5',
    skuCategory: 'hints',
    productType: 'inapp_consumable',
    titleEn: '5 Hints Pack',
    titleTa: '5 குறிப்புகள் தொகுப்பு',
    descriptionEn: 'Adds 5 Path Hints directly to your inventory.',
    descriptionTa: '5 பாதை குறிப்புகளை உடனடியாகச் சேர்க்கும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { hints: 5 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.hints_15',
    skuCategory: 'hints',
    productType: 'inapp_consumable',
    titleEn: '15 Hints Pack',
    titleTa: '15 குறிப்புகள் தொகுப்பு',
    descriptionEn: 'Adds 15 Path Hints for Hard & Expert chapters.',
    descriptionTa: 'கடின நிலைகளுக்கு 15 பாதை குறிப்புகள்.',
    referencePriceLabel: 'Google Play Price',
    grant: { hints: 15 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.hints_30',
    skuCategory: 'hints',
    productType: 'inapp_consumable',
    titleEn: '30 Hints Pack',
    titleTa: '30 குறிப்புகள் தொகுப்பு',
    descriptionEn: 'Adds 30 Path Hints for Master tier expeditions.',
    descriptionTa: 'மாஸ்டர் நிலைகளுக்கு 30 பாதை குறிப்புகள்.',
    referencePriceLabel: 'Google Play Price',
    grant: { hints: 30 },
    playConsoleConfigured: false,
  },

  // Consumable: LEVEL KEY PACKS
  {
    productId: 'com.rubimine.keys_3',
    skuCategory: 'keys',
    productType: 'inapp_consumable',
    titleEn: '3 Level Keys',
    titleTa: '3 நிலை சாவிகள்',
    descriptionEn: 'Unlock 3 optional Bonus Vault puzzles or shortcuts.',
    descriptionTa: '3 போனஸ் புதிர்கள் அல்லது குறுக்குவழிகளைத் திறக்கவும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { keys: 3 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.keys_10',
    skuCategory: 'keys',
    productType: 'inapp_consumable',
    titleEn: '10 Level Keys',
    titleTa: '10 நிலை சாவிகள்',
    descriptionEn: 'Unlock 10 optional Bonus Vault puzzles or shortcuts.',
    descriptionTa: '10 போனஸ் புதிர்கள் அல்லது குறுக்குவழிகளைத் திறக்கவும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { keys: 10 },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.keys_25',
    skuCategory: 'keys',
    productType: 'inapp_consumable',
    titleEn: '25 Level Keys',
    titleTa: '25 நிலை சாவிகள்',
    descriptionEn: 'Complete treasury of 25 optional Level Keys.',
    descriptionTa: '25 விருப்ப நிலை சாவிகளின் முழுத் தொகுப்பு.',
    referencePriceLabel: 'Google Play Price',
    grant: { keys: 25 },
    playConsoleConfigured: false,
  },

  // Non-Consumable Permanent Upgrades
  {
    productId: 'com.rubimine.ad_free_permanent',
    skuCategory: 'non_consumable',
    productType: 'inapp_non_consumable',
    titleEn: 'Permanent Ad-Free Upgrade',
    titleTa: 'நிரந்தர விளம்பரமில்லா மேம்பாடு',
    descriptionEn:
      'Permanently removes interstitial & banner ads. Optional rewarded ads remain available if you choose.',
    descriptionTa:
      'இடைநிலை விளம்பரங்களை நிரந்தரமாக நீக்கும். விருப்பப் பரிசு விளம்பரங்கள் தொடரும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { entitlement: 'adFree' },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.bonus_level_pack',
    skuCategory: 'non_consumable',
    productType: 'inapp_non_consumable',
    titleEn: 'Premium Bonus Level Pack',
    titleTa: 'சிறப்பு போனஸ் நிலைத் தொகுப்பு',
    descriptionEn: 'Permanently unlocks all 20 Bonus Vault challenge puzzles without spending keys.',
    descriptionTa: 'சாவிகள் செலவழிக்காமல் 20 சிறப்பு போனஸ் புதிர்களையும் நிரந்தரமாகத் திறக்கும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { entitlement: 'bonusPack' },
    playConsoleConfigured: false,
  },
  {
    productId: 'com.rubimine.theme_pack_permanent',
    skuCategory: 'non_consumable',
    productType: 'inapp_non_consumable',
    titleEn: 'Permanent Special Theme Pack',
    titleTa: 'நிரந்தர சிறப்புத் தீம் தொகுப்பு',
    descriptionEn: 'Unlocks Royal Amethyst, Emerald Vault, and Solar Gold board themes.',
    descriptionTa: 'ராயல் அமெதிஸ்ட், மரகதப் பெட்டகம், சூரியத் தங்க பலகைத் தீம்களைத் திறக்கும்.',
    referencePriceLabel: 'Google Play Price',
    grant: { entitlement: 'themePack' },
    playConsoleConfigured: false,
  },
];

export interface SubscriptionPlanBlueprint {
  subscriptionId: string;
  basePlanId: string;
  titleEn: string;
  titleTa: string;
  benefitsEn: string[];
  benefitsTa: string[];
  active: boolean;
}

/**
 * Phase 7 — Extensible Subscription Architecture (intentionally inactive at launch).
 * Never required to complete any of the 1,000 campaign levels.
 */
export const SUBSCRIPTION_ARCHITECTURE = {
  enabled: false,
  noticeEn:
    'Optional RUBI Pass subscriptions are planned for a future update once Play Console subscription base plans and backend verification are active. All 1,000 levels remain 100% playable for free.',
  noticeTa:
    'விருப்ப RUBI Pass சந்தா எதிர்கால புதுப்பிப்பில் அறிமுகமாகும். அனைத்து 1,000 நிலைகளையும் எப்போதும் இலவசமாக விளையாடலாம்.',
  plans: [
    {
      subscriptionId: 'com.rubimine.rubi_pass',
      basePlanId: 'monthly-standard',
      titleEn: 'RUBI Pass (Monthly — Coming Soon)',
      titleTa: 'RUBI பாஸ் (மாதாந்திரம் — விரைவில்)',
      benefitsEn: [
        'Monthly bonus RUBI COINS grant',
        'Additional monthly Path Hints',
        'Exclusive seasonal bonus challenges',
        'Optional ad-free campaign breaks while active',
      ],
      benefitsTa: [
        'மாதாந்திர போனஸ் ரூபி காயின்கள்',
        'கூடுதல் மாதாந்திர பாதை குறிப்புகள்',
        'சிறப்பு பருவகால போனஸ் சவால்கள்',
        'சந்தா செயல்பாட்டில் இருக்கும்போது இடைநிலை விளம்பரங்கள் இல்லை',
      ],
      active: false,
    },
  ] satisfies SubscriptionPlanBlueprint[],
} as const;

export const BOARD_THEMES: Record<
  BoardThemeId,
  {
    id: BoardThemeId;
    nameEn: string;
    nameTa: string;
    requiresPack: boolean;
    boardBgClass: string;
    borderClass: string;
    accentHex: string;
  }
> = {
  obsidian: {
    id: 'obsidian',
    nameEn: 'Obsidian Mine (Default)',
    nameTa: 'ஆப்சிடியன் சுரங்கம் (இயல்பு)',
    requiresPack: false,
    boardBgClass: 'bg-[#101322]',
    borderClass: 'border-slate-800/90',
    accentHex: '#E11D48',
  },
  royal_amethyst: {
    id: 'royal_amethyst',
    nameEn: 'Royal Amethyst',
    nameTa: 'ராயல் அமெதிஸ்ட்',
    requiresPack: true,
    boardBgClass: 'bg-[#16112B]',
    borderClass: 'border-violet-500/45',
    accentHex: '#A855F7',
  },
  emerald_vault: {
    id: 'emerald_vault',
    nameEn: 'Emerald Vault',
    nameTa: 'மரகதப் பெட்டகம்',
    requiresPack: true,
    boardBgClass: 'bg-[#0C1D1A]',
    borderClass: 'border-emerald-500/45',
    accentHex: '#10B981',
  },
  solar_gold: {
    id: 'solar_gold',
    nameEn: 'Solar Gold Chamber',
    nameTa: 'சூரியத் தங்க அறை',
    requiresPack: true,
    boardBgClass: 'bg-[#1D160B]',
    borderClass: 'border-amber-500/45',
    accentHex: '#F59E0B',
  },
};

export function getProductById(productId: string): BillingProductDefinition | undefined {
  return PLAY_BILLING_CATALOG.find((p) => p.productId === productId);
}

export function getRemainingDailyAds(save: PlayerSaveData, todayKey: string): number {
  const usedToday = save.adDailyDate === todayKey ? save.adDailyCount : 0;
  return Math.max(0, REWARD_CONFIG.dailyRewardedAdLimit - usedToday);
}

export interface RewardedAdGrantResult {
  ok: boolean;
  save: PlayerSaveData;
  error?: 'duplicate_tx' | 'daily_limit_reached';
  grantedCoins: number;
  grantedHints: number;
  grantedKeys: number;
  grantedExtraMoves: boolean;
  progressCurrent: number;
  progressRequired: number;
}

/**
 * Pure, deterministic state transition for verified rewarded ad completion.
 * Prevents duplicate txId replays and enforces daily ad limits cleanly.
 */
export function applyVerifiedRewardedAdCompletion(
  save: PlayerSaveData,
  track: RewardedAdTrack,
  todayKey: string,
  rewardTxId: string
): RewardedAdGrantResult {
  if (!rewardTxId || save.claimedRewardKeys.includes(rewardTxId)) {
    return {
      ok: false,
      save,
      error: 'duplicate_tx',
      grantedCoins: 0,
      grantedHints: 0,
      grantedKeys: 0,
      grantedExtraMoves: false,
      progressCurrent: 0,
      progressRequired: 1,
    };
  }

  const usedToday = save.adDailyDate === todayKey ? save.adDailyCount : 0;
  if (usedToday >= REWARD_CONFIG.dailyRewardedAdLimit) {
    return {
      ok: false,
      save,
      error: 'daily_limit_reached',
      grantedCoins: 0,
      grantedHints: 0,
      grantedKeys: 0,
      grantedExtraMoves: false,
      progressCurrent: 0,
      progressRequired: 1,
    };
  }

  let nextCoins = save.coins;
  let nextHints = save.boosters.hint;
  let nextKeys = save.levelKeys;
  let nextHintProgress = save.adHintProgress;
  let nextKeyProgress = save.adKeyProgress;
  let grantedCoins = 0;
  let grantedHints = 0;
  let grantedKeys = 0;
  let grantedExtraMoves = false;
  let progressCurrent = 1;
  let progressRequired = 1;
  let txReason = 'rewarded_ad';
  let txDelta = 0;

  if (track === 'coins') {
    grantedCoins = REWARD_CONFIG.rewardedAdCoins;
    nextCoins += grantedCoins;
    txDelta = grantedCoins;
    txReason = 'rewarded_ad_coins';
    progressCurrent = 1;
    progressRequired = REWARD_CONFIG.adsRequiredForCoins;
  } else if (track === 'hint') {
    progressRequired = REWARD_CONFIG.adsRequiredForHint;
    const nextProg = save.adHintProgress + 1;
    if (nextProg >= REWARD_CONFIG.adsRequiredForHint) {
      grantedHints = 1;
      nextHints += 1;
      nextHintProgress = 0;
      progressCurrent = REWARD_CONFIG.adsRequiredForHint;
      txReason = 'rewarded_ad_hint_granted';
    } else {
      nextHintProgress = nextProg;
      progressCurrent = nextProg;
      txReason = `rewarded_ad_hint_step_${nextProg}_of_${progressRequired}`;
    }
  } else if (track === 'key') {
    progressRequired = REWARD_CONFIG.adsRequiredForKey;
    const nextProg = save.adKeyProgress + 1;
    if (nextProg >= REWARD_CONFIG.adsRequiredForKey) {
      grantedKeys = 1;
      nextKeys += 1;
      nextKeyProgress = 0;
      progressCurrent = REWARD_CONFIG.adsRequiredForKey;
      txReason = 'rewarded_ad_key_granted';
    } else {
      nextKeyProgress = nextProg;
      progressCurrent = nextProg;
      txReason = `rewarded_ad_key_step_${nextProg}_of_${progressRequired}`;
    }
  } else if (track === 'extra_moves') {
    grantedExtraMoves = true;
    txReason = 'rewarded_ad_extra_moves';
  }

  const nextTransactions =
    txDelta !== 0
      ? [
          {
            id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            delta: txDelta,
            reason: txReason,
            category: 'ad_reward' as const,
            balanceAfter: nextCoins,
            timestamp: Date.now(),
          },
          ...save.transactions,
        ].slice(0, 100)
      : save.transactions;

  return {
    ok: true,
    grantedCoins,
    grantedHints,
    grantedKeys,
    grantedExtraMoves,
    progressCurrent,
    progressRequired,
    save: {
      ...save,
      coins: nextCoins,
      levelKeys: nextKeys,
      boosters: {
        ...save.boosters,
        hint: nextHints,
      },
      adsWatchedCount: save.adsWatchedCount + 1,
      adDailyDate: todayKey,
      adDailyCount: usedToday + 1,
      adHintProgress: nextHintProgress,
      adKeyProgress: nextKeyProgress,
      claimedRewardKeys: [...save.claimedRewardKeys.slice(-299), rewardTxId],
      transactions: nextTransactions,
      updatedAt: Date.now(),
    },
  };
}

/**
 * Pure state transition for verified Google Play Billing product grant.
 * Must ONLY be invoked after backend receipt/token verification succeeds.
 */
export function applyVerifiedPurchaseGrant(
  save: PlayerSaveData,
  productId: string,
  purchaseToken: string
): { ok: boolean; save: PlayerSaveData; error?: 'unknown_product' | 'duplicate_purchase' } {
  const product = getProductById(productId);
  if (!product) {
    return { ok: false, save, error: 'unknown_product' };
  }
  if (!purchaseToken || save.verifiedPurchaseTokens.includes(purchaseToken)) {
    return { ok: false, save, error: 'duplicate_purchase' };
  }

  const nextCoins = save.coins + (product.grant.coins ?? 0);
  const nextHints = save.boosters.hint + (product.grant.hints ?? 0);
  const nextKeys = save.levelKeys + (product.grant.keys ?? 0);
  const nextEntitlements = { ...save.entitlements };

  if (product.grant.entitlement === 'adFree') nextEntitlements.adFree = true;
  if (product.grant.entitlement === 'bonusPack') nextEntitlements.bonusPack = true;
  if (product.grant.entitlement === 'themePack') nextEntitlements.themePack = true;

  const coinDelta = product.grant.coins ?? 0;
  const nextTransactions =
    coinDelta > 0
      ? [
          {
            id: `tx_iap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            delta: coinDelta,
            reason: `purchase_${product.productId}`,
            category: 'purchase' as const,
            balanceAfter: nextCoins,
            timestamp: Date.now(),
          },
          ...save.transactions,
        ].slice(0, 100)
      : save.transactions;

  return {
    ok: true,
    save: {
      ...save,
      coins: nextCoins,
      levelKeys: nextKeys,
      boosters: {
        ...save.boosters,
        hint: nextHints,
      },
      entitlements: nextEntitlements,
      verifiedPurchaseTokens: [...save.verifiedPurchaseTokens.slice(-199), purchaseToken],
      transactions: nextTransactions,
      updatedAt: Date.now(),
    },
  };
}

// ---------------------------------------------------------------------------
// FEATURE 1: Optional 3X Coin Reward (one claim per completed level)
// ---------------------------------------------------------------------------

export interface TripleCoinOfferBreakdown {
  eligible: boolean;
  normalCoins: number;
  tripleTotalCoins: number;
  bonusCoins: number;
}

export function getTripleRewardClaimKey(
  levelId: number,
  todayKey: string,
  weekKey: string
): string {
  if (levelId === -1) return `triple_daily_${todayKey}`;
  if (levelId === -2) return `triple_weekly_${weekKey}`;
  if (levelId <= -101 && levelId >= -(100 + TOTAL_BONUS_VAULT_LEVELS)) {
    return `triple_bonus_${Math.abs(levelId) - 100}`;
  }
  return `triple_level_${Math.max(1, Math.floor(levelId))}`;
}

export function hasClaimedTripleReward(
  save: PlayerSaveData,
  levelId: number,
  todayKey: string,
  weekKey: string
): boolean {
  const claimKey = getTripleRewardClaimKey(levelId, todayKey, weekKey);
  return save.claimedRewardKeys.includes(claimKey);
}

/**
 * Calculates the optional 3X reward breakdown strictly from THIS level's
 * normal reward (never multiplying the player's existing wallet balance).
 * Because the normal 1X reward is already credited on completion, watching the
 * ad grants +2X bonus so total earned for this level equals exactly 3X.
 */
export function computeTripleCoinOffer(normalRewardCoins: number): TripleCoinOfferBreakdown {
  const safeNormal =
    typeof normalRewardCoins === 'number' && Number.isFinite(normalRewardCoins)
      ? Math.max(0, Math.floor(normalRewardCoins))
      : 0;
  return {
    eligible: safeNormal > 0,
    normalCoins: safeNormal,
    tripleTotalCoins: safeNormal * 3,
    bonusCoins: safeNormal * 2,
  };
}

function appendClaimedKeys(existing: string[], ...newKeys: string[]): string[] {
  const clean = newKeys.filter((k) => k && k.trim().length > 0);
  return Array.from(new Set([...existing, ...clean])).slice(-300);
}

export interface TripleCoinGrantResult {
  ok: boolean;
  save: PlayerSaveData;
  error?: 'duplicate_tx' | 'already_claimed_level' | 'no_reward' | 'daily_limit_reached';
  bonusCoinsGranted: number;
  normalCoins: number;
  tripleTotalCoins: number;
  claimKey: string;
}

/**
 * Pure, atomic state transition for verified 3X coin reward after a completed
 * Rewarded Ad. Guarantees:
 *  - Credits exactly 2X bonus on top of already-credited 1X normal reward (3X total)
 *  - Never multiplies existing wallet balance
 *  - Allows at most ONE 3X claim per level (persisted via claimedRewardKeys)
 *  - Rejects replayed rewardTxIds and enforces daily rewarded ad limit
 */
export function applyVerifiedTripleCoinReward(
  save: PlayerSaveData,
  params: {
    levelId: number;
    normalRewardCoins: number;
    todayKey: string;
    weekKey: string;
    rewardTxId: string;
  }
): TripleCoinGrantResult {
  const claimKey = getTripleRewardClaimKey(params.levelId, params.todayKey, params.weekKey);
  const offer = computeTripleCoinOffer(params.normalRewardCoins);

  if (!offer.eligible) {
    return {
      ok: false,
      save,
      error: 'no_reward',
      bonusCoinsGranted: 0,
      normalCoins: offer.normalCoins,
      tripleTotalCoins: 0,
      claimKey,
    };
  }

  if (!params.rewardTxId || !params.rewardTxId.trim()) {
    return {
      ok: false,
      save,
      error: 'duplicate_tx',
      bonusCoinsGranted: 0,
      normalCoins: offer.normalCoins,
      tripleTotalCoins: offer.tripleTotalCoins,
      claimKey,
    };
  }

  if (save.claimedRewardKeys.includes(claimKey)) {
    return {
      ok: false,
      save,
      error: 'already_claimed_level',
      bonusCoinsGranted: 0,
      normalCoins: offer.normalCoins,
      tripleTotalCoins: offer.tripleTotalCoins,
      claimKey,
    };
  }

  const trimmedTx = params.rewardTxId.trim();
  if (save.claimedRewardKeys.includes(trimmedTx)) {
    return {
      ok: false,
      save,
      error: 'duplicate_tx',
      bonusCoinsGranted: 0,
      normalCoins: offer.normalCoins,
      tripleTotalCoins: offer.tripleTotalCoins,
      claimKey,
    };
  }

  const usedToday = save.adDailyDate === params.todayKey ? save.adDailyCount : 0;
  if (usedToday >= REWARD_CONFIG.dailyRewardedAdLimit) {
    return {
      ok: false,
      save,
      error: 'daily_limit_reached',
      bonusCoinsGranted: 0,
      normalCoins: offer.normalCoins,
      tripleTotalCoins: offer.tripleTotalCoins,
      claimKey,
    };
  }

  const nextCoins = save.coins + offer.bonusCoins;
  const tx = {
    id: `tx_3x_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    delta: offer.bonusCoins,
    reason: `triple_coin_bonus_${claimKey.replace(/^triple_/, '')}`,
    category: 'ad_reward' as const,
    balanceAfter: nextCoins,
    timestamp: Date.now(),
  };

  return {
    ok: true,
    bonusCoinsGranted: offer.bonusCoins,
    normalCoins: offer.normalCoins,
    tripleTotalCoins: offer.tripleTotalCoins,
    claimKey,
    save: {
      ...save,
      coins: nextCoins,
      adsWatchedCount: save.adsWatchedCount + 1,
      adDailyDate: params.todayKey,
      adDailyCount: usedToday + 1,
      claimedRewardKeys: appendClaimedKeys(save.claimedRewardKeys, claimKey, trimmedTx),
      transactions: [tx, ...save.transactions].slice(0, 100),
      updatedAt: Date.now(),
    },
  };
}

// ---------------------------------------------------------------------------
// FEATURE 2: One-Time Rewarded Ad Unlock Before Spending Coins / Utilities
// ---------------------------------------------------------------------------

export type CoinSpendFeatureId =
  | 'hint'
  | 'reset'
  | 'review'
  | 'reveal_pair'
  | 'extra_moves'
  | 'buy_booster_hint'
  | 'buy_booster_undo'
  | 'buy_booster_shuffle'
  | 'buy_booster_extraMoves'
  | 'buy_level_key';

export interface CoinSpendUnlockToken {
  tokenId: string;
  featureId: CoinSpendFeatureId;
  coinCost: number;
  rewardTxId: string;
  consumed: boolean;
  createdAt: number;
}

export function createSingleUseAdUnlockToken(
  featureId: CoinSpendFeatureId,
  coinCost: number,
  rewardTxId: string
): CoinSpendUnlockToken | null {
  const cleanTx = rewardTxId?.trim();
  if (!cleanTx) return null;
  if (!Number.isFinite(coinCost) || coinCost < 0 || Math.floor(coinCost) !== coinCost) {
    return null;
  }
  return {
    tokenId: `adunlock_${featureId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    featureId,
    coinCost,
    rewardTxId: cleanTx,
    consumed: false,
    createdAt: Date.now(),
  };
}

export interface AdUnlockedCoinTxResult {
  ok: boolean;
  save: PlayerSaveData;
  deductedCoins: number;
  consumedTokenId?: string;
  error?:
    | 'token_missing'
    | 'token_already_used'
    | 'feature_mismatch'
    | 'cost_mismatch'
    | 'duplicate_tx'
    | 'daily_limit_reached'
    | 'insufficient_coins';
}

/**
 * Atomically verifies a single-use AdMob unlock token, ensures it cannot be
 * reused for another action or transaction, prevents negative balances, deducts
 * the exact preserved coin price (if > 0), logs the wallet transaction, and
 * records the ad completion.
 */
export function executeAdUnlockedCoinTransaction(
  save: PlayerSaveData,
  params: {
    token: CoinSpendUnlockToken | null | undefined;
    expectedFeatureId: CoinSpendFeatureId;
    expectedCoinCost: number;
    reason: string;
    usedTokenIds: Set<string>;
    todayKey: string;
  }
): AdUnlockedCoinTxResult {
  const { token, expectedFeatureId, expectedCoinCost, reason, usedTokenIds, todayKey } = params;

  if (!token) {
    return { ok: false, save, deductedCoins: 0, error: 'token_missing' };
  }
  if (token.consumed || usedTokenIds.has(token.tokenId)) {
    return { ok: false, save, deductedCoins: 0, error: 'token_already_used' };
  }
  if (token.featureId !== expectedFeatureId) {
    return { ok: false, save, deductedCoins: 0, error: 'feature_mismatch' };
  }
  if (token.coinCost !== expectedCoinCost || expectedCoinCost < 0) {
    return { ok: false, save, deductedCoins: 0, error: 'cost_mismatch' };
  }
  if (save.claimedRewardKeys.includes(token.rewardTxId)) {
    return { ok: false, save, deductedCoins: 0, error: 'duplicate_tx' };
  }

  const usedToday = save.adDailyDate === todayKey ? save.adDailyCount : 0;
  if (usedToday >= REWARD_CONFIG.dailyRewardedAdLimit) {
    return { ok: false, save, deductedCoins: 0, error: 'daily_limit_reached' };
  }

  if (expectedCoinCost > 0 && save.coins < expectedCoinCost) {
    return { ok: false, save, deductedCoins: 0, error: 'insufficient_coins' };
  }

  // Mark token consumed immediately before mutating balances to prevent double-spend
  token.consumed = true;
  usedTokenIds.add(token.tokenId);

  const nextCoins = save.coins - expectedCoinCost;
  const nextTransactions =
    expectedCoinCost > 0
      ? [
          {
            id: `tx_spend_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            delta: -expectedCoinCost,
            reason,
            category: 'store' as const,
            balanceAfter: nextCoins,
            timestamp: Date.now(),
          },
          ...save.transactions,
        ].slice(0, 100)
      : save.transactions;

  return {
    ok: true,
    deductedCoins: expectedCoinCost,
    consumedTokenId: token.tokenId,
    save: {
      ...save,
      coins: nextCoins,
      adsWatchedCount: save.adsWatchedCount + 1,
      adDailyDate: todayKey,
      adDailyCount: usedToday + 1,
      claimedRewardKeys: appendClaimedKeys(save.claimedRewardKeys, token.rewardTxId),
      transactions: nextTransactions,
      updatedAt: Date.now(),
    },
  };
}

