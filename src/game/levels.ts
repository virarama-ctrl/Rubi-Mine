import { generateLevel, getLevelSignature, hashString } from './levelGenerator';
import {
  LEVELS_PER_CHAPTER,
  TOTAL_BONUS_VAULT_LEVELS,
  TOTAL_CAMPAIGN_LEVELS,
} from './monetizationConfig';
import { LevelDefinition } from './types';

const levelCache = new Map<number, LevelDefinition>();
const bonusVaultCache = new Map<number, LevelDefinition>();

/**
 * Lazily generates and caches a single campaign level (1..1000) in <1ms
 * so startup time and mobile memory stay fast.
 */
export function getLevelById(id: number): LevelDefinition {
  if (id <= -101 && id >= -100 - TOTAL_BONUS_VAULT_LEVELS) {
    return getBonusVaultLevel(Math.abs(id + 100));
  }
  const safeId = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(id || 1)));
  let cached = levelCache.get(safeId);
  if (!cached) {
    cached = generateLevel(safeId);
    levelCache.set(safeId, cached);
  }
  return cached;
}

/**
 * Generates and caches all 1,000 campaign levels (primarily for full QA validation & stats).
 */
export function getAllLevels(): LevelDefinition[] {
  const list: LevelDefinition[] = [];
  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    list.push(getLevelById(id));
  }
  return list;
}

/**
 * Lazily loads only the 10 levels belonging to a specific chapter (1..100).
 */
export function getLevelsForChapter(chapterId: number): LevelDefinition[] {
  const safeChapter = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS / LEVELS_PER_CHAPTER, chapterId));
  const startId = (safeChapter - 1) * LEVELS_PER_CHAPTER + 1;
  const list: LevelDefinition[] = [];
  for (let id = startId; id < startId + LEVELS_PER_CHAPTER; id++) {
    list.push(getLevelById(id));
  }
  return list;
}

export function getBonusVaultLevel(bonusIndex: number): LevelDefinition {
  const safeIndex = Math.max(1, Math.min(TOTAL_BONUS_VAULT_LEVELS, Math.floor(bonusIndex || 1)));
  let cached = bonusVaultCache.get(safeIndex);
  if (!cached) {
    cached = generateLevel(-100 - safeIndex);
    bonusVaultCache.set(safeIndex, cached);
  }
  return cached;
}

export function getAllBonusVaultLevels(): LevelDefinition[] {
  const list: LevelDefinition[] = [];
  for (let i = 1; i <= TOTAL_BONUS_VAULT_LEVELS; i++) {
    list.push(getBonusVaultLevel(i));
  }
  return list;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentWeekKey(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  const week = Math.ceil((days + start.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function getDailyChallengeLevel(dateKey = getTodayDateKey()): LevelDefinition {
  return generateLevel(-1, hashString(`daily:${dateKey}`));
}

export function getWeeklyChallengeLevel(weekKey = getCurrentWeekKey()): LevelDefinition {
  return generateLevel(-2, hashString(`weekly:${weekKey}`));
}

export { getLevelSignature };
