export type Language = 'en' | 'ta';

export type CrystalColor =
  | 'ruby'
  | 'emerald'
  | 'amethyst'
  | 'gold'
  | 'sapphire'
  | 'amber'
  | 'rose'
  | 'cyan';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface GridCoord {
  row: number;
  col: number;
}

export interface CrystalPair {
  id: string;
  color: CrystalColor;
  start: GridCoord;
  end: GridCoord;
  sequenceOrder?: number; // 1, 2, ... if level enforces sequence
}

export interface PortalPair {
  id: string;
  a: GridCoord;
  b: GridCoord;
  color: string;
}

export interface OneWayTile {
  coord: GridCoord;
  direction: Direction;
}

export interface LockedTile {
  coord: GridCoord;
  unlockedByPairId: string;
}

export interface ShiftingObstacle {
  coord: GridCoord;
  activeOnParity: 0 | 1; // 0 = blocked when completedPairs % 2 === 0, 1 = blocked when === 1
}

export interface SpiralFrozenGem {
  id: string;
  targetPairId: string; // Pair whose gem is frozen inside ice until unlocked
  frozenCoord: GridCoord; // Exact endpoint coord encased in ice
  activatorPairId: string; // Pair that must trace the ordered spiral route
  requiredRoute: GridCoord[]; // Ordered waypoints winding around frozenCoord
}

export interface ChainLock {
  id: string;
  targetPairId: string; // Pair locked in metallic chains until cut
  lockedCoord: GridCoord; // Exact endpoint coord locked with chains
  activatorPairId: string; // Pair that activates the Chain Cutter
  cutterCoord: GridCoord; // Position of the Chain Cutter tile
  requiredRoute: GridCoord[]; // Ordered approach/cutter waypoints that must be traced
}

export interface LavaBlock {
  id: string;
  coord: GridCoord;
  cooledByPairId: string; // Completing this cooling pair cools the lava tile into walkable basalt
}

export interface MagicKeyGate {
  id: string;
  keyCoord: GridCoord; // Key collected when activatorPairId routes through this cell
  doorCoord: GridCoord; // Sealed tile opened once the key is collected
  keyPairId: string;
}

export interface CrystalCage {
  id: string;
  targetPairId: string; // Pair trapped inside multi-seal crystal cage
  cagedCoord: GridCoord;
  requiredPairIds: string[]; // All listed pairs must complete to shatter the cage
}

export interface TreasureChest {
  id: string;
  coord: GridCoord;
  requiredPairId: string; // Chest opens when this pair completes and routes through/adjacent to it
  bonusCoins: number;
}

export type BiomeArchetype =
  | 'forest'
  | 'valley'
  | 'temple'
  | 'glacier'
  | 'desert'
  | 'cyber'
  | 'cavern'
  | 'ocean'
  | 'shadow'
  | 'cosmos'
  | 'volcano'
  | 'diamond'
  | 'ruins'
  | 'sky'
  | 'garden'
  | 'dragon'
  | 'palace'
  | 'foundry'
  | 'obsidian'
  | 'apex';

export type GemShapeId =
  | 'emerald_cut'
  | 'ice_diamond'
  | 'magma_hex'
  | 'sapphire_drop'
  | 'desert_pyramid'
  | 'temple_carved'
  | 'obsidian_shard'
  | 'royal_crown'
  | 'star_prism'
  | 'botanical_leaf';

export type GemMaterialId =
  | 'crystalline'
  | 'frosted_ice'
  | 'molten_core'
  | 'liquid_glass'
  | 'burnished_amber'
  | 'carved_relic'
  | 'obsidian_sheen'
  | 'royal_foil';

export type ObstacleVisualStyle =
  | 'moss_stone'
  | 'glacier_block'
  | 'basalt_crag'
  | 'coral_reef'
  | 'sandstone_pillar'
  | 'carved_monolith'
  | 'obsidian_spike'
  | 'gilded_marble'
  | 'circuit_core'
  | 'void_crystal';

export type CompletionAnimStyle =
  | 'emerald_bloom'
  | 'frost_shatter'
  | 'magma_supernova'
  | 'tidal_vortex'
  | 'solar_eclipse'
  | 'rune_ascension'
  | 'void_implosion'
  | 'royal_coronation'
  | 'aurora_cascade'
  | 'prism_burst';

export interface ChapterThemeConfig {
  chapterId: number;
  chapterNameEn: string;
  chapterNameTa: string;
  archetype: BiomeArchetype;
  gemShape: GemShapeId;
  gemMaterial: GemMaterialId;
  obstacleStyle: ObstacleVisualStyle;
  completionStyle: CompletionAnimStyle;
  particleStyle: 'fireflies' | 'snow' | 'embers' | 'bubbles' | 'dust' | 'petals' | 'runes' | 'stars' | 'sparks';
  motifSeed: number;
  gemTitleEn: string;
  gemTitleTa: string;
  audioRootHz: number;
  palette: {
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
  };
}

export type DifficultyTier =
  | 'Beginner'
  | 'Easy'
  | 'Medium'
  | 'Hard'
  | 'Expert'
  | 'Master';

export type LevelMechanic =
  | 'basic'
  | 'full_board'
  | 'obstacles'
  | 'locked_tiles'
  | 'portals'
  | 'sequence'
  | 'one_way'
  | 'move_limit'
  | 'shifting_gates'
  | 'bonus_crystal'
  | 'prism_switch'
  | 'timed'
  | 'spiral_frozen'
  | 'chain_lock'
  | 'lava_block'
  | 'magic_key'
  | 'crystal_cage'
  | 'treasure_chest';

export interface LevelDefinition {
  id: number; // 1..1000 campaign, -1 daily, -2 weekly, -101..-120 bonus vault
  chapterId: number; // 1..100
  levelInChapter: number; // 1..10
  titleEn: string;
  titleTa: string;
  difficulty: DifficultyTier;
  rows: number;
  cols: number;
  pairs: CrystalPair[];
  obstacles: GridCoord[];
  portals: PortalPair[];
  oneWayTiles: OneWayTile[];
  lockedTiles: LockedTile[];
  shiftingObstacles: ShiftingObstacle[];
  bonusCrystals: GridCoord[];
  prismSwitches: GridCoord[];
  spiralFrozenGems?: SpiralFrozenGem[];
  chainLocks?: ChainLock[];
  lavaBlocks?: LavaBlock[];
  magicKeyGates?: MagicKeyGate[];
  crystalCages?: CrystalCage[];
  treasureChests?: TreasureChest[];
  requireFullBoard: boolean;
  maxMoves?: number;
  timeLimitSec?: number;
  mechanics: LevelMechanic[];
  coinReward: number;
  threeStarBonus: number;
  parMoves: number;
  solutionPaths: Record<string, GridCoord[]>;
  isBonusVault?: boolean;
  bonusVaultIndex?: number; // 1..20
}

export interface ChapterDefinition {
  id: number; // 1..100
  nameEn: string;
  nameTa: string;
  subtitleEn: string;
  subtitleTa: string;
  accentHex: string;
  difficulty: DifficultyTier;
  mechanicSummaryEn: string;
  mechanicSummaryTa: string;
  rewardCoins: number;
}

export interface LevelProgress {
  stars: 0 | 1 | 2 | 3;
  bestMoves?: number;
  completed: boolean;
}

export type BoosterType = 'hint' | 'undo' | 'shuffle' | 'extraMoves';

export interface BoosterInventory {
  hint: number;
  undo: number;
  shuffle: number;
  extraMoves: number;
}

export type BoardThemeId = 'obsidian' | 'royal_amethyst' | 'emerald_vault' | 'solar_gold';

export interface PlayerEntitlements {
  adFree: boolean;
  bonusPack: boolean;
  themePack: boolean;
}

export type RewardedAdTrack = 'coins' | 'hint' | 'key' | 'extra_moves';

export type AdLifecycleState =
  | 'idle'
  | 'loading'
  | 'loaded'
  | 'displayed'
  | 'earned_reward'
  | 'dismissed'
  | 'failed'
  | 'unavailable';

export type BillingPurchaseState =
  | 'idle'
  | 'querying'
  | 'ready'
  | 'purchasing'
  | 'pending'
  | 'verifying'
  | 'granted'
  | 'cancelled'
  | 'failed'
  | 'unavailable_web';

export interface AchievementDefinition {
  id: string;
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  rewardCoins: number;
  rewardKeys?: number;
  target: number;
  metric:
    | 'levelsCompleted'
    | 'totalStars'
    | 'chaptersCompleted'
    | 'dailyChallenges'
    | 'adsWatched'
    | 'streak';
}

export type TransactionCategory =
  | 'gameplay'
  | 'ad_reward'
  | 'daily'
  | 'achievement'
  | 'store'
  | 'purchase'
  | 'bonus';

export interface CoinTransaction {
  id: string;
  delta: number;
  reason: string;
  category?: TransactionCategory;
  balanceAfter?: number;
  timestamp: number;
}

export type NotificationCategory =
  | 'game_updates'
  | 'new_games'
  | 'new_apps'
  | 'new_websites'
  | 'offers'
  | 'announcements';

export interface NotificationCategoryPrefs {
  game_updates: boolean;
  new_games: boolean;
  new_apps: boolean;
  new_websites: boolean;
  offers: boolean;
  announcements: boolean;
}

export interface NotificationPreferences {
  masterEnabled: boolean;
  categories: NotificationCategoryPrefs;
  permissionAsked: boolean;
  permissionState: 'default' | 'granted' | 'denied';
}

export type CampaignStatus = 'draft' | 'scheduled' | 'sent';
export type CampaignAudience = 'all_opted_in' | NotificationCategory;
export type CampaignLanguageTarget = 'all' | 'en' | 'ta';

export interface NotificationCampaign {
  id: string;
  titleEn: string;
  titleTa: string;
  bodyEn: string;
  bodyTa: string;
  imageUrl?: string;
  destinationUrl?: string;
  category: NotificationCategory;
  targetAudience: CampaignAudience;
  languageTarget: CampaignLanguageTarget;
  status: CampaignStatus;
  dedupeKey: string;
  scheduledAt?: number | null;
  sentAt?: number | null;
  createdByUid: string;
  deliveryStats: {
    targeted: number;
    sent: number;
    failed: number;
    opened: number;
  };
  createdAt: number;
  updatedAt: number;
}

export interface InboxNotificationItem {
  id: string;
  title: string;
  body: string;
  imageUrl?: string;
  destinationUrl?: string;
  category: NotificationCategory;
  timestamp: number;
  read: boolean;
}

export type ValidationPopupType = 'success' | 'warning' | 'error' | 'info' | 'confirm';

export interface ValidationPopupRequest {
  id?: string;
  code: string;
  type: ValidationPopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  force?: boolean;
}

export interface PlayerSaveData {
  playerId: string;
  nickname: string;
  photoUrl?: string;
  language: Language;
  currentLevel: number; // highest unlocked 1..1000
  levelProgress: Record<number, LevelProgress>;
  coins: number;
  levelKeys: number; // optional keys for Bonus Vault & shortcuts
  boosters: BoosterInventory;
  dailyStreak: number;
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  claimedChapterRewards: number[];
  claimedAchievements: string[];
  completedDailyDates: string[];
  completedWeeklyKeys: string[];
  keyUnlockedLevels: number[]; // optional shortcut unlocks within 1..1000
  unlockedBonusLevels: number[]; // 1..20 bonus vault indices unlocked
  completedBonusLevels: number[]; // 1..20 bonus vault indices completed
  claimedRewardKeys: string[]; // idempotency guard against duplicate claims
  verifiedPurchaseTokens: string[]; // replay guard for verified Play Billing tokens
  adsWatchedCount: number;
  adDailyDate: string | null; // YYYY-MM-DD
  adDailyCount: number; // rewarded ads completed today
  adHintProgress: number; // 0..(adsForHint-1)
  adKeyProgress: number; // 0..(adsForKey-1)
  entitlements: PlayerEntitlements;
  activeTheme: BoardThemeId;
  tutorialSeen?: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0..100
  musicEnabled: boolean;
  musicVolume: number; // 0..100
  hapticsEnabled: boolean;
  notificationPrefs: NotificationPreferences;
  inboxReadIds: string[];
  inboxClearedAt: number;
  feedbackSubmitted?: boolean;
  ratingPromptDismissed?: boolean;
  transactions: CoinTransaction[];
  createdAt: number;
  updatedAt: number;
}

export type GameScreen =
  | 'signin'
  | 'menu'
  | 'map'
  | 'play'
  | 'daily'
  | 'rewards'
  | 'profile'
  | 'settings'
  | 'inbox'
  | 'admin';
