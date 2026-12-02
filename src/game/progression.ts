import {
  REWARD_CONFIG,
  TOTAL_BONUS_VAULT_LEVELS,
  TOTAL_CAMPAIGN_LEVELS,
} from './monetizationConfig';
import { applyCoinTransaction, ECONOMY_CONFIG } from './rules';
import { LevelDefinition, LevelProgress, PlayerSaveData } from './types';

export interface LevelCompletionRewardBreakdown {
  mode: 'campaign' | 'daily' | 'weekly' | 'bonus';
  baseCoins: number;
  threeStarCoins: number;
  bonusCrystalCoins: number;
  totalCoins: number;
  newBestMoves?: number;
  isFirstCompletion: boolean;
}

/**
 * Single source of truth for level completion rewards across Campaign (1..1000),
 * Daily Challenge (-1), Weekly Challenge (-2), and Bonus Vault (-101..-120).
 * Used by both GameplayScreen (celebration display) and App (state persistence)
 * so displayed coins and credited coins can never diverge.
 */
export function computeLevelCompletionReward(
  save: PlayerSaveData,
  level: LevelDefinition,
  stars: 1 | 2 | 3,
  movesUsed: number,
  bonusCrystalCoins: number,
  todayKey: string,
  weekKey: string
): LevelCompletionRewardBreakdown {
  const safeBonus = Math.max(0, Math.floor(bonusCrystalCoins));

  if (level.id === -1) {
    const key = `daily_challenge_${todayKey}`;
    const alreadyClaimed =
      save.claimedRewardKeys.includes(key) || save.completedDailyDates.includes(todayKey);
    const baseCoins = alreadyClaimed ? 0 : ECONOMY_CONFIG.DAILY_CHALLENGE_COINS;
    const bonusCoins = alreadyClaimed ? 0 : safeBonus;
    return {
      mode: 'daily',
      baseCoins,
      threeStarCoins: 0,
      bonusCrystalCoins: bonusCoins,
      totalCoins: baseCoins + bonusCoins,
      newBestMoves: movesUsed,
      isFirstCompletion: !alreadyClaimed,
    };
  }

  if (level.id === -2) {
    const key = `weekly_challenge_${weekKey}`;
    const alreadyClaimed =
      save.claimedRewardKeys.includes(key) || save.completedWeeklyKeys.includes(weekKey);
    const baseCoins = alreadyClaimed ? 0 : ECONOMY_CONFIG.WEEKLY_CHALLENGE_COINS;
    const bonusCoins = alreadyClaimed ? 0 : safeBonus;
    return {
      mode: 'weekly',
      baseCoins,
      threeStarCoins: 0,
      bonusCrystalCoins: bonusCoins,
      totalCoins: baseCoins + bonusCoins,
      newBestMoves: movesUsed,
      isFirstCompletion: !alreadyClaimed,
    };
  }

  if (level.id <= -101 && level.id >= -(100 + TOTAL_BONUS_VAULT_LEVELS)) {
    const bonusIdx = Math.abs(level.id) - 100;
    const firstBonusClear = !save.completedBonusLevels.includes(bonusIdx);
    const baseCoins = firstBonusClear ? ECONOMY_CONFIG.BONUS_VAULT_COINS : 5;
    return {
      mode: 'bonus',
      baseCoins,
      threeStarCoins: 0,
      bonusCrystalCoins: safeBonus,
      totalCoins: baseCoins + safeBonus,
      newBestMoves: movesUsed,
      isFirstCompletion: firstBonusClear,
    };
  }

  // Standard campaign level (1..1000)
  const existing = save.levelProgress[level.id];
  const prevStars = existing?.stars ?? 0;
  const isFirst = !existing?.completed;
  const baseCoins = isFirst
    ? ECONOMY_CONFIG.LEVEL_COMPLETE_COINS
    : REWARD_CONFIG.levelReplayCoins;
  const threeStarCoins =
    stars === 3 && prevStars < 3 ? ECONOMY_CONFIG.THREE_STAR_BONUS_COINS : 0;
  const safeMoves = Math.max(1, Math.floor(movesUsed || 1));
  const newBestMoves =
    typeof existing?.bestMoves === 'number' && existing.bestMoves > 0
      ? Math.min(existing.bestMoves, safeMoves)
      : safeMoves;

  return {
    mode: 'campaign',
    baseCoins,
    threeStarCoins,
    bonusCrystalCoins: safeBonus,
    totalCoins: baseCoins + threeStarCoins + safeBonus,
    newBestMoves,
    isFirstCompletion: isFirst,
  };
}

/**
 * Computes the next sequential frontier `currentLevel` after beating `completedLevelId`.
 * Prevents Level Key shortcuts from skipping unplayed levels while seamlessly rolling
 * forward across any contiguous levels already completed via earlier shortcut unlocks.
 */
export function computeNextCampaignLevel(
  currentLevel: number,
  completedLevelId: number,
  updatedProgress: Record<number, LevelProgress>
): number {
  const clampedCurrent = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(currentLevel || 1)));

  // Replaying an earlier level or beating a future shortcut level must NOT skip unplayed levels
  if (completedLevelId !== clampedCurrent) {
    return clampedCurrent;
  }

  let nextLevel = clampedCurrent;
  while (
    nextLevel < TOTAL_CAMPAIGN_LEVELS &&
    Boolean(updatedProgress[nextLevel]?.completed)
  ) {
    nextLevel += 1;
  }

  return Math.min(TOTAL_CAMPAIGN_LEVELS, nextLevel);
}

/**
 * Pure state transition for completing any Campaign, Daily, Weekly, or Bonus Vault level.
 */
export function applyLevelCompletionToSave(
  prev: PlayerSaveData,
  level: LevelDefinition,
  stars: 1 | 2 | 3,
  movesUsed: number,
  bonusCrystalCoins: number,
  todayKey: string,
  weekKey: string,
  runId?: string
): { save: PlayerSaveData; reward: LevelCompletionRewardBreakdown } {
  const reward = computeLevelCompletionReward(
    prev,
    level,
    stars,
    movesUsed,
    bonusCrystalCoins,
    todayKey,
    weekKey
  );

  let next = prev;

  if (reward.mode === 'daily') {
    const key = `daily_challenge_${todayKey}`;
    if (reward.totalCoins > 0) {
      const tx = applyCoinTransaction(next, reward.totalCoins, 'daily_challenge', key, 'daily');
      next = tx.save;
    }
    if (!next.completedDailyDates.includes(todayKey)) {
      next = {
        ...next,
        completedDailyDates: [...next.completedDailyDates, todayKey],
        updatedAt: Date.now(),
      };
    }
    return { save: next, reward };
  }

  if (reward.mode === 'weekly') {
    const key = `weekly_challenge_${weekKey}`;
    if (reward.totalCoins > 0) {
      const tx = applyCoinTransaction(next, reward.totalCoins, 'weekly_challenge', key, 'daily');
      next = tx.save;
    }
    if (!next.completedWeeklyKeys.includes(weekKey)) {
      next = {
        ...next,
        completedWeeklyKeys: [...next.completedWeeklyKeys, weekKey],
        updatedAt: Date.now(),
      };
    }
    return { save: next, reward };
  }

  if (reward.mode === 'bonus') {
    const bonusIdx = Math.abs(level.id) - 100;
    const tx = applyCoinTransaction(
      next,
      reward.totalCoins,
      `bonus_vault_${bonusIdx}`,
      runId,
      'bonus'
    );
    next = tx.save;
    const firstBonusClear = !next.completedBonusLevels.includes(bonusIdx);
    return {
      save: {
        ...next,
        completedBonusLevels: firstBonusClear
          ? [...next.completedBonusLevels, bonusIdx]
          : next.completedBonusLevels,
        updatedAt: Date.now(),
      },
      reward,
    };
  }

  // Standard campaign level (1..1000)
  const existing = next.levelProgress[level.id];
  const prevStars = existing?.stars ?? 0;
  const safeMoves = Math.max(1, Math.floor(movesUsed || 1));
  const bestMoves =
    typeof existing?.bestMoves === 'number' && existing.bestMoves > 0
      ? Math.min(existing.bestMoves, safeMoves)
      : safeMoves;

  const tx = applyCoinTransaction(
    next,
    reward.totalCoins,
    `level_clear_${level.id}`,
    runId,
    'gameplay'
  );
  next = tx.save;

  const updatedProgress: Record<number, LevelProgress> = {
    ...next.levelProgress,
    [level.id]: {
      completed: true,
      stars: Math.max(prevStars, stars) as 0 | 1 | 2 | 3,
      bestMoves,
    },
  };

  const nextCurrentLevel = computeNextCampaignLevel(
    next.currentLevel,
    level.id,
    updatedProgress
  );

  return {
    save: {
      ...next,
      currentLevel: nextCurrentLevel,
      levelProgress: updatedProgress,
      updatedAt: Date.now(),
    },
    reward,
  };
}
