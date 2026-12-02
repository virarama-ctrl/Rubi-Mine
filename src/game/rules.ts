import { REWARD_CONFIG } from './monetizationConfig';
import {
  BoosterType,
  CrystalPair,
  Direction,
  GridCoord,
  LevelDefinition,
  PlayerSaveData,
  TransactionCategory,
} from './types';

export function coordKey(c: GridCoord): string {
  return `${c.row},${c.col}`;
}

export function coordsEqual(a: GridCoord, b: GridCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isOrthogonalNeighbor(a: GridCoord, b: GridCoord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function getDirectionBetween(from: GridCoord, to: GridCoord): Direction | null {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (dr === -1 && dc === 0) return 'up';
  if (dr === 1 && dc === 0) return 'down';
  if (dr === 0 && dc === -1) return 'left';
  if (dr === 0 && dc === 1) return 'right';
  return null;
}

export function getPortalDestination(level: LevelDefinition, coord: GridCoord): GridCoord | null {
  for (const portal of level.portals) {
    if (coordsEqual(portal.a, coord)) return portal.b;
    if (coordsEqual(portal.b, coord)) return portal.a;
  }
  return null;
}

export function isPairComplete(pair: CrystalPair, path: GridCoord[] | undefined): boolean {
  if (!path || path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  return (
    (coordsEqual(first, pair.start) && coordsEqual(last, pair.end)) ||
    (coordsEqual(first, pair.end) && coordsEqual(last, pair.start))
  );
}

export function getCompletedPairIds(
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): Set<string> {
  const completed = new Set<string>();
  for (const pair of level.pairs) {
    if (isPairComplete(pair, paths[pair.id])) {
      completed.add(pair.id);
    }
  }
  return completed;
}

export function isCellObstacle(level: LevelDefinition, coord: GridCoord): boolean {
  return level.obstacles.some((obs) => coordsEqual(obs, coord));
}

export function isCellLocked(
  level: LevelDefinition,
  coord: GridCoord,
  completedPairIds: Set<string>
): boolean {
  for (const lock of level.lockedTiles) {
    if (coordsEqual(lock.coord, coord)) {
      return !completedPairIds.has(lock.unlockedByPairId);
    }
  }
  return false;
}

export function isCellShiftingBlocked(
  level: LevelDefinition,
  coord: GridCoord,
  completedCount: number
): boolean {
  for (const gate of level.shiftingObstacles) {
    if (coordsEqual(gate.coord, coord)) {
      return completedCount % 2 === gate.activeOnParity;
    }
  }
  return false;
}

/**
 * Counts how many consecutive waypoints of `requiredRoute` appear in exact sequential order
 * inside `path`. Out-of-order or skipped waypoints do NOT advance the counter.
 */
export function getOrderedRouteProgress(
  path: GridCoord[] | undefined,
  requiredRoute: GridCoord[]
): number {
  if (!path || path.length === 0 || requiredRoute.length === 0) return 0;
  let matched = 0;
  for (const cell of path) {
    if (matched < requiredRoute.length && coordsEqual(cell, requiredRoute[matched])) {
      matched++;
    }
  }
  return matched;
}

export function isSpiralFrozenUnlocked(
  spiral: NonNullable<LevelDefinition['spiralFrozenGems']>[number],
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): boolean {
  const activatorPair = level.pairs.find((p) => p.id === spiral.activatorPairId);
  if (!activatorPair) return true;
  const actPath = paths[spiral.activatorPairId];
  if (!isPairComplete(activatorPair, actPath)) return false;
  return getOrderedRouteProgress(actPath, spiral.requiredRoute) === spiral.requiredRoute.length;
}

export function isChainLockBroken(
  lock: NonNullable<LevelDefinition['chainLocks']>[number],
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): boolean {
  const activatorPair = level.pairs.find((p) => p.id === lock.activatorPairId);
  if (!activatorPair) return true;
  const actPath = paths[lock.activatorPairId];
  if (!isPairComplete(activatorPair, actPath)) return false;
  const route = lock.requiredRoute.length > 0 ? lock.requiredRoute : [lock.cutterCoord];
  return (
    getOrderedRouteProgress(actPath, route) === route.length &&
    Boolean(actPath?.some((c) => coordsEqual(c, lock.cutterCoord)))
  );
}

export function isCellLavaBlocked(
  level: LevelDefinition,
  coord: GridCoord,
  completedPairIds: Set<string>
): boolean {
  for (const lava of level.lavaBlocks || []) {
    if (coordsEqual(lava.coord, coord)) {
      return !completedPairIds.has(lava.cooledByPairId);
    }
  }
  return false;
}

export function isMagicKeyCollected(
  gate: NonNullable<LevelDefinition['magicKeyGates']>[number],
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): boolean {
  const keyPair = level.pairs.find((p) => p.id === gate.keyPairId);
  if (!keyPair) return true;
  const keyPath = paths[gate.keyPairId];
  if (!isPairComplete(keyPair, keyPath)) return false;
  return Boolean(keyPath?.some((c) => coordsEqual(c, gate.keyCoord)));
}

export function isCellMagicDoorLocked(
  level: LevelDefinition,
  coord: GridCoord,
  paths: Record<string, GridCoord[]>
): boolean {
  for (const gate of level.magicKeyGates || []) {
    if (coordsEqual(gate.doorCoord, coord)) {
      return !isMagicKeyCollected(gate, level, paths);
    }
  }
  return false;
}

export function getCrystalCageRemaining(
  cage: NonNullable<LevelDefinition['crystalCages']>[number],
  completedPairIds: Set<string>
): number {
  let remaining = 0;
  for (const reqId of cage.requiredPairIds) {
    if (!completedPairIds.has(reqId)) remaining++;
  }
  return remaining;
}

export function isTreasureChestOpened(
  chest: NonNullable<LevelDefinition['treasureChests']>[number],
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): boolean {
  const reqPair = level.pairs.find((p) => p.id === chest.requiredPairId);
  if (!reqPair) return false;
  const reqPath = paths[chest.requiredPairId];
  if (!isPairComplete(reqPair, reqPath)) return false;
  return Boolean(reqPath?.some((c) => coordsEqual(c, chest.coord)));
}

export function getPairLockState(
  level: LevelDefinition,
  pairId: string,
  paths: Record<string, GridCoord[]>
): {
  locked: boolean;
  reason?: 'spiral_frozen' | 'chain_locked' | 'crystal_caged';
  remainingSeals?: number;
} {
  for (const spiral of level.spiralFrozenGems || []) {
    if (spiral.targetPairId === pairId && !isSpiralFrozenUnlocked(spiral, level, paths)) {
      return { locked: true, reason: 'spiral_frozen' };
    }
  }
  for (const chain of level.chainLocks || []) {
    if (chain.targetPairId === pairId && !isChainLockBroken(chain, level, paths)) {
      return { locked: true, reason: 'chain_locked' };
    }
  }
  const completed = getCompletedPairIds(level, paths);
  for (const cage of level.crystalCages || []) {
    if (cage.targetPairId === pairId) {
      const rem = getCrystalCageRemaining(cage, completed);
      if (rem > 0) {
        return { locked: true, reason: 'crystal_caged', remainingSeals: rem };
      }
    }
  }
  return { locked: false };
}

export function getWalkableCellCount(level: LevelDefinition): number {
  return level.rows * level.cols - level.obstacles.length;
}

export function getCoveredCellKeys(paths: Record<string, GridCoord[]>): Set<string> {
  const covered = new Set<string>();
  for (const path of Object.values(paths)) {
    for (const c of path) {
      covered.add(coordKey(c));
    }
  }
  return covered;
}

export function canStartPair(
  level: LevelDefinition,
  pair: CrystalPair,
  paths: Record<string, GridCoord[]>
): { ok: boolean; reason?: 'sequence' | 'spiral_frozen' | 'chain_locked' | 'crystal_caged' } {
  const lockState = getPairLockState(level, pair.id, paths);
  if (lockState.locked) {
    return { ok: false, reason: lockState.reason };
  }
  if (pair.sequenceOrder && pair.sequenceOrder > 1) {
    const completed = getCompletedPairIds(level, paths);
    const prerequisite = level.pairs.find((p) => p.sequenceOrder === pair.sequenceOrder! - 1);
    if (prerequisite && !completed.has(prerequisite.id)) {
      return { ok: false, reason: 'sequence' };
    }
  }
  return { ok: true };
}

export interface StepValidationResult {
  valid: boolean;
  reason?:
    | 'out_of_bounds'
    | 'obstacle'
    | 'locked'
    | 'shifting_gate'
    | 'one_way'
    | 'not_adjacent'
    | 'occupied'
    | 'sequence'
    | 'other_crystal'
    | 'spiral_frozen'
    | 'chain_locked'
    | 'lava_blocked'
    | 'magic_key_locked'
    | 'crystal_caged';
  warpTo?: GridCoord;
}

export function validateStep(
  level: LevelDefinition,
  activePair: CrystalPair,
  currentPath: GridCoord[],
  targetCell: GridCoord,
  allPaths: Record<string, GridCoord[]>
): StepValidationResult {
  if (
    targetCell.row < 0 ||
    targetCell.row >= level.rows ||
    targetCell.col < 0 ||
    targetCell.col >= level.cols
  ) {
    return { valid: false, reason: 'out_of_bounds' };
  }

  const seqCheck = canStartPair(level, activePair, allPaths);
  if (!seqCheck.ok) {
    return { valid: false, reason: seqCheck.reason || 'sequence' };
  }

  if (currentPath.length === 0) {
    return { valid: false, reason: 'not_adjacent' };
  }

  const lastCell = currentPath[currentPath.length - 1];

  // If the current path already reached the partner crystal, prevent extending past it
  if (isPairComplete(activePair, currentPath)) {
    return { valid: false, reason: 'not_adjacent' };
  }

  // Check if stepping from lastCell to targetCell is orthogonal OR via portal jump
  const orthogonal = isOrthogonalNeighbor(lastCell, targetCell);
  const portalPartnerOfLast = getPortalDestination(level, lastCell);
  const isPortalJump = portalPartnerOfLast !== null && coordsEqual(portalPartnerOfLast, targetCell);

  if (!orthogonal && !isPortalJump) {
    return { valid: false, reason: 'not_adjacent' };
  }

  // Check obstacles
  if (isCellObstacle(level, targetCell)) {
    return { valid: false, reason: 'obstacle' };
  }

  // Check other pairs' endpoints
  for (const pair of level.pairs) {
    if (pair.id === activePair.id) continue;
    if (coordsEqual(pair.start, targetCell) || coordsEqual(pair.end, targetCell)) {
      return { valid: false, reason: 'other_crystal' };
    }
  }

  // Check locked tiles, lava blocks, magic doors, & shifting obstacles using completed pairs excluding activePair
  const otherPaths: Record<string, GridCoord[]> = { ...allPaths };
  delete otherPaths[activePair.id];
  const completedIds = getCompletedPairIds(level, otherPaths);

  if (isCellLocked(level, targetCell, completedIds)) {
    return { valid: false, reason: 'locked' };
  }

  if (isCellLavaBlocked(level, targetCell, completedIds)) {
    return { valid: false, reason: 'lava_blocked' };
  }

  if (isCellMagicDoorLocked(level, targetCell, otherPaths)) {
    return { valid: false, reason: 'magic_key_locked' };
  }

  if (isCellShiftingBlocked(level, targetCell, completedIds.size)) {
    return { valid: false, reason: 'shifting_gate' };
  }

  // Check one-way arrow constraints on targetCell (when entered orthogonally)
  if (orthogonal) {
    const moveDir = getDirectionBetween(lastCell, targetCell);
    const oneWay = level.oneWayTiles.find((t) => coordsEqual(t.coord, targetCell));
    if (oneWay && moveDir !== oneWay.direction) {
      return { valid: false, reason: 'one_way' };
    }
  }

  // Check collision with other pairs' paths (cannot cross)
  const targetKey = coordKey(targetCell);
  for (const [pid, path] of Object.entries(allPaths)) {
    if (pid === activePair.id) continue;
    if (path.some((c) => coordKey(c) === targetKey)) {
      return { valid: false, reason: 'occupied' };
    }
  }

  // Check self-intersection
  if (currentPath.some((c) => coordKey(c) === targetKey)) {
    return { valid: false, reason: 'occupied' };
  }

  // If targetCell is a portal entrance, auto-warp destination check
  const warpDest = getPortalDestination(level, targetCell);
  if (warpDest && !isPortalJump) {
    // Verify warp destination is also unobstructed and free
    if (isCellObstacle(level, warpDest)) {
      return { valid: false, reason: 'obstacle' };
    }
    for (const pair of level.pairs) {
      if (pair.id === activePair.id) continue;
      if (coordsEqual(pair.start, warpDest) || coordsEqual(pair.end, warpDest)) {
        return { valid: false, reason: 'other_crystal' };
      }
    }
    const warpKey = coordKey(warpDest);
    for (const [pid, path] of Object.entries(allPaths)) {
      if (pid === activePair.id) continue;
      if (path.some((c) => coordKey(c) === warpKey)) {
        return { valid: false, reason: 'occupied' };
      }
    }
    if (currentPath.some((c) => coordKey(c) === warpKey)) {
      return { valid: false, reason: 'occupied' };
    }
    if (isCellLocked(level, warpDest, completedIds)) {
      return { valid: false, reason: 'locked' };
    }
    if (isCellLavaBlocked(level, warpDest, completedIds)) {
      return { valid: false, reason: 'lava_blocked' };
    }
    if (isCellMagicDoorLocked(level, warpDest, otherPaths)) {
      return { valid: false, reason: 'magic_key_locked' };
    }
    if (isCellShiftingBlocked(level, warpDest, completedIds.size)) {
      return { valid: false, reason: 'shifting_gate' };
    }
    return { valid: true, warpTo: warpDest };
  }

  return { valid: true };
}

export interface LevelCompletionStatus {
  allPairsConnected: boolean;
  fullBoardFilled: boolean;
  prismsActivated: boolean;
  allMechanismsUnlocked: boolean;
  bonusCollectedCount: number;
  openedChestsCount: number;
  chestBonusCoins: number;
  isComplete: boolean;
  boardCoveragePercent: number;
}

export function evaluateLevelCompletion(
  level: LevelDefinition,
  paths: Record<string, GridCoord[]>
): LevelCompletionStatus {
  const completedIds = getCompletedPairIds(level, paths);
  const allPairsConnected = completedIds.size === level.pairs.length;

  const coveredKeys = getCoveredCellKeys(paths);
  const walkableCount = getWalkableCellCount(level);
  const boardCoveragePercent =
    walkableCount > 0 ? Math.min(100, Math.round((coveredKeys.size / walkableCount) * 100)) : 100;

  const fullBoardFilled = !level.requireFullBoard || coveredKeys.size >= walkableCount;

  const prismsActivated = level.prismSwitches.every((p) => coveredKeys.has(coordKey(p)));

  const spiralsUnlocked = (level.spiralFrozenGems || []).every((s) =>
    isSpiralFrozenUnlocked(s, level, paths)
  );
  const chainsCut = (level.chainLocks || []).every((c) =>
    isChainLockBroken(c, level, paths)
  );
  const keysCollected = (level.magicKeyGates || []).every((g) =>
    isMagicKeyCollected(g, level, paths)
  );
  const cagesBroken = (level.crystalCages || []).every(
    (c) => getCrystalCageRemaining(c, completedIds) === 0
  );
  const allMechanismsUnlocked = spiralsUnlocked && chainsCut && keysCollected && cagesBroken;

  const bonusCollectedCount = level.bonusCrystals.filter((b) =>
    coveredKeys.has(coordKey(b))
  ).length;

  const openedChests = (level.treasureChests || []).filter((ch) =>
    isTreasureChestOpened(ch, level, paths)
  );
  const openedChestsCount = openedChests.length;
  const chestBonusCoins = openedChests.reduce((acc, ch) => acc + ch.bonusCoins, 0);

  return {
    allPairsConnected,
    fullBoardFilled,
    prismsActivated,
    allMechanismsUnlocked,
    bonusCollectedCount,
    openedChestsCount,
    chestBonusCoins,
    isComplete: allPairsConnected && fullBoardFilled && prismsActivated && allMechanismsUnlocked,
    boardCoveragePercent,
  };
}

export function calculateStars(
  level: LevelDefinition,
  movesUsed: number,
  hintsUsed: number
): 1 | 2 | 3 {
  if (hintsUsed === 0 && movesUsed <= level.parMoves + 2) {
    return 3;
  }
  if (movesUsed <= level.parMoves + 6) {
    return 2;
  }
  return 1;
}

export const ECONOMY_CONFIG = {
  LEVEL_COMPLETE_COINS: REWARD_CONFIG.levelCompleteCoins,
  THREE_STAR_BONUS_COINS: REWARD_CONFIG.threeStarBonusCoins,
  DAILY_LOGIN_COINS: REWARD_CONFIG.dailyLoginCoins,
  DAILY_CHALLENGE_COINS: REWARD_CONFIG.dailyChallengeCoins,
  WEEKLY_CHALLENGE_COINS: REWARD_CONFIG.weeklyChallengeCoins,
  REWARDED_AD_COINS: REWARD_CONFIG.rewardedAdCoins,
  BONUS_CRYSTAL_COINS: REWARD_CONFIG.bonusCrystalCoins,
  BONUS_VAULT_COINS: REWARD_CONFIG.bonusVaultCoins,
  LEVEL_KEY_PRICE: REWARD_CONFIG.levelKeyCoinPrice,
  BOOSTER_PRICES: {
    hint: REWARD_CONFIG.boosterCoinPrices.hint,
    undo: REWARD_CONFIG.boosterCoinPrices.undo,
    shuffle: REWARD_CONFIG.boosterCoinPrices.shuffle,
    extraMoves: REWARD_CONFIG.boosterCoinPrices.extraMoves,
  } satisfies Record<BoosterType, number>,
};

export function applyCoinTransaction(
  save: PlayerSaveData,
  delta: number,
  reason: string,
  idempotencyKey?: string,
  category?: TransactionCategory
): { ok: boolean; save: PlayerSaveData; error?: string } {
  if (idempotencyKey && save.claimedRewardKeys.includes(idempotencyKey)) {
    return { ok: false, save, error: 'duplicate_claim' };
  }
  if (!Number.isFinite(delta) || Math.round(delta) !== delta) {
    return { ok: false, save, error: 'invalid_amount' };
  }
  const nextCoins = save.coins + delta;
  if (nextCoins < 0) {
    return { ok: false, save, error: 'insufficient_coins' };
  }

  const tx = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    delta,
    reason,
    category,
    balanceAfter: nextCoins,
    timestamp: Date.now(),
  };

  return {
    ok: true,
    save: {
      ...save,
      coins: nextCoins,
      claimedRewardKeys: idempotencyKey
        ? [...save.claimedRewardKeys.slice(-299), idempotencyKey]
        : save.claimedRewardKeys,
      transactions: [tx, ...save.transactions].slice(0, 100),
      updatedAt: Date.now(),
    },
  };
}

function isWithinBounds(coord: GridCoord, rows: number, cols: number): boolean {
  return coord.row >= 0 && coord.row < rows && coord.col >= 0 && coord.col < cols;
}

export function validateLevelDefinition(level: LevelDefinition): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (level.rows < 4 || level.cols < 4) {
    errors.push(`Level ${level.id}: Grid too small`);
  }
  if (level.pairs.length < 2) {
    errors.push(`Level ${level.id}: Needs at least 2 crystal pairs`);
  }

  const pairIds = new Set(level.pairs.map((p) => p.id));
  const obstacleSet = new Set(level.obstacles.map(coordKey));

  // Validate new obstacle definitions
  for (const s of level.spiralFrozenGems ?? []) {
    if (!pairIds.has(s.targetPairId) || !pairIds.has(s.activatorPairId)) {
      errors.push(`Level ${level.id}: Spiral frozen gem ${s.id} references invalid pair`);
    }
    if (s.targetPairId === s.activatorPairId) {
      errors.push(`Level ${level.id}: Spiral frozen gem ${s.id} has circular self-dependency`);
    }
    if (!isWithinBounds(s.frozenCoord, level.rows, level.cols) || s.requiredRoute.length < 2) {
      errors.push(`Level ${level.id}: Spiral frozen gem ${s.id} has invalid geometry`);
    }
  }
  for (const c of level.chainLocks ?? []) {
    if (!pairIds.has(c.targetPairId) || !pairIds.has(c.activatorPairId)) {
      errors.push(`Level ${level.id}: Chain lock ${c.id} references invalid pair`);
    }
    if (c.targetPairId === c.activatorPairId) {
      errors.push(`Level ${level.id}: Chain lock ${c.id} has circular self-dependency`);
    }
    if (
      !isWithinBounds(c.lockedCoord, level.rows, level.cols) ||
      !isWithinBounds(c.cutterCoord, level.rows, level.cols)
    ) {
      errors.push(`Level ${level.id}: Chain lock ${c.id} has out-of-bounds coordinates`);
    }
  }
  for (const l of level.lavaBlocks ?? []) {
    if (!pairIds.has(l.cooledByPairId) || !isWithinBounds(l.coord, level.rows, level.cols)) {
      errors.push(`Level ${level.id}: Lava block ${l.id} has invalid configuration`);
    }
  }
  for (const k of level.magicKeyGates ?? []) {
    if (
      !pairIds.has(k.keyPairId) ||
      !isWithinBounds(k.keyCoord, level.rows, level.cols) ||
      !isWithinBounds(k.doorCoord, level.rows, level.cols)
    ) {
      errors.push(`Level ${level.id}: Magic key gate ${k.id} has invalid configuration`);
    }
  }
  for (const cage of level.crystalCages ?? []) {
    if (
      !pairIds.has(cage.targetPairId) ||
      cage.requiredPairIds.length === 0 ||
      cage.requiredPairIds.some((id) => !pairIds.has(id) || id === cage.targetPairId)
    ) {
      errors.push(`Level ${level.id}: Crystal cage ${cage.id} has invalid pair dependencies`);
    }
  }
  for (const chest of level.treasureChests ?? []) {
    if (!pairIds.has(chest.requiredPairId) || !isWithinBounds(chest.coord, level.rows, level.cols)) {
      errors.push(`Level ${level.id}: Treasure chest ${chest.id} has invalid configuration`);
    }
  }

  const usedCells = new Set<string>();
  const simulatedPaths: Record<string, GridCoord[]> = {};
  const remaining = [...level.pairs];

  // Dependency-aware iterative solve
  let progress = true;
  while (remaining.length > 0 && progress) {
    progress = false;
    for (let idx = 0; idx < remaining.length; idx++) {
      const pair = remaining[idx];
      const startCheck = canStartPair(level, pair, simulatedPaths);
      if (!startCheck.ok) continue;

      remaining.splice(idx, 1);
      idx--;
      progress = true;

      const sol = level.solutionPaths[pair.id];
      if (!sol || sol.length < 2) {
        errors.push(`Level ${level.id}: Missing solution path for ${pair.id}`);
        continue;
      }

      if (!coordsEqual(sol[0], pair.start) || !coordsEqual(sol[sol.length - 1], pair.end)) {
        errors.push(`Level ${level.id}: Solution endpoints mismatch for ${pair.id}`);
      }

      let builtPath: GridCoord[] = [sol[0]];
      if (obstacleSet.has(coordKey(sol[0]))) {
        errors.push(`Level ${level.id}: Pair ${pair.id} starts on obstacle`);
      }
      if (usedCells.has(coordKey(sol[0]))) {
        errors.push(`Level ${level.id}: Cell overlap at start of ${pair.id}`);
      }
      usedCells.add(coordKey(sol[0]));

      for (let i = 1; i < sol.length; i++) {
        const prev = sol[i - 1];
        const next = sol[i];
        const nextKey = coordKey(next);

        if (usedCells.has(nextKey)) {
          errors.push(`Level ${level.id}: Overlapping solution cell ${nextKey}`);
        }
        if (obstacleSet.has(nextKey)) {
          errors.push(`Level ${level.id}: Solution crosses obstacle at ${nextKey}`);
        }

        const stepCheck = validateStep(level, pair, builtPath, next, simulatedPaths);
        if (!stepCheck.valid) {
          errors.push(
            `Level ${level.id}: Invalid solution step ${coordKey(prev)} -> ${nextKey} (${stepCheck.reason})`
          );
        }

        builtPath = [...builtPath, next];
        usedCells.add(nextKey);

        if (stepCheck.warpTo && i + 1 < sol.length && coordsEqual(stepCheck.warpTo, sol[i + 1])) {
          const warpKey = coordKey(stepCheck.warpTo);
          if (usedCells.has(warpKey)) {
            errors.push(`Level ${level.id}: Overlapping warp cell ${warpKey}`);
          }
          builtPath = [...builtPath, stepCheck.warpTo];
          usedCells.add(warpKey);
          i++;
        }
      }

      simulatedPaths[pair.id] = builtPath;
    }
  }

  if (remaining.length > 0) {
    errors.push(
      `Level ${level.id}: Unresolvable pair dependency deadlock for ${remaining.map((p) => p.id).join(', ')}`
    );
  }

  const evalStatus = evaluateLevelCompletion(level, simulatedPaths);
  if (!evalStatus.isComplete) {
    errors.push(
      `Level ${level.id}: Solution does not complete level (pairs=${evalStatus.allPairsConnected}, full=${evalStatus.fullBoardFilled}, prisms=${evalStatus.prismsActivated}, mechanisms=${evalStatus.allMechanismsUnlocked})`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
