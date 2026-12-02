export type CompletionPhase =
  | 'idle'
  | 'fusion'
  | 'blast'
  | 'fly_coins'
  | 'stars'
  | 'panel';

export interface CompletionPhaseDurations {
  fusionMs: number;
  blastMs: number;
  flyCoinsMs: number;
  starsMs: number;
  panelRevealMs: number;
}

export const STANDARD_COMPLETION_TIMINGS: CompletionPhaseDurations = {
  fusionMs: 850,
  blastMs: 480,
  flyCoinsMs: 960,
  starsMs: 820,
  panelRevealMs: 360,
};

export const REDUCED_COMPLETION_TIMINGS: CompletionPhaseDurations = {
  fusionMs: 140,
  blastMs: 100,
  flyCoinsMs: 180,
  starsMs: 180,
  panelRevealMs: 150,
};

export function getCompletionTimings(reducedMotion: boolean): CompletionPhaseDurations {
  return reducedMotion ? REDUCED_COMPLETION_TIMINGS : STANDARD_COMPLETION_TIMINGS;
}

export interface PhaseOffsets {
  fusionStart: number;
  blastStart: number;
  flyStart: number;
  starsStart: number;
  panelStart: number;
  totalBeforePanel: number;
}

export function getPhaseOffsets(timings: CompletionPhaseDurations): PhaseOffsets {
  const fusionStart = 0;
  const blastStart = fusionStart + timings.fusionMs;
  const flyStart = blastStart + timings.blastMs;
  const starsStart = flyStart + timings.flyCoinsMs;
  const panelStart = starsStart + timings.starsMs;
  return {
    fusionStart,
    blastStart,
    flyStart,
    starsStart,
    panelStart,
    totalBeforePanel: panelStart,
  };
}

export function getPhaseAtElapsed(
  elapsedMs: number,
  timings: CompletionPhaseDurations
): CompletionPhase {
  const o = getPhaseOffsets(timings);
  if (elapsedMs < 0) return 'idle';
  if (elapsedMs < o.blastStart) return 'fusion';
  if (elapsedMs < o.flyStart) return 'blast';
  if (elapsedMs < o.starsStart) return 'fly_coins';
  if (elapsedMs < o.panelStart) return 'stars';
  return 'panel';
}

export interface FlyingGemSpec {
  id: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  delayMs: number;
  durationMs: number;
  rotationDeg: number;
  scale: number;
}

export function createFlyingGemArcs(params: {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  totalCoinsEarned: number;
  totalFlyWindowMs: number;
}): FlyingGemSpec[] {
  const { originX, originY, targetX, targetY, totalCoinsEarned, totalFlyWindowMs } = params;
  if (totalCoinsEarned <= 0) return [];

  // Spawn 8..14 staggered ruby gems regardless of large bonus counts so performance stays buttery at 60 FPS
  const count = Math.max(6, Math.min(14, totalCoinsEarned));
  const specs: FlyingGemSpec[] = [];

  for (let i = 0; i < count; i++) {
    const spreadRatio = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1 .. +1
    const jitterAngle = ((i * 137.5) % 360) * (Math.PI / 180);
    const launchRadius = 18 + (i % 4) * 11;

    const startX = originX + Math.cos(jitterAngle) * launchRadius;
    const startY = originY + Math.sin(jitterAngle) * launchRadius;

    // Distinct graceful upward/outward Bezier arcs converging on the top coin counter
    const midX = (startX + targetX) * 0.5 + spreadRatio * 105 + Math.sin(i * 1.9) * 28;
    const midY = Math.min(startY, targetY) + Math.abs(startY - targetY) * 0.32 - 35 - (i % 3) * 22;

    const maxStagger = Math.max(120, Math.floor(totalFlyWindowMs * 0.42));
    const delayMs = Math.round((i / Math.max(1, count - 1)) * maxStagger);
    const durationMs = Math.max(260, totalFlyWindowMs - delayMs);

    specs.push({
      id: i,
      startX,
      startY,
      ctrlX: midX,
      ctrlY: midY,
      endX: targetX,
      endY: targetY,
      delayMs,
      durationMs,
      rotationDeg: spreadRatio * 180 + (i % 2 === 0 ? 120 : -120),
      scale: 0.85 + (i % 3) * 0.14,
    });
  }

  return specs;
}

export function evaluateQuadraticBezier(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number
): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const inv = 1 - clamped;
  return {
    x: inv * inv * p0x + 2 * inv * clamped * cx + clamped * clamped * p1x,
    y: inv * inv * p0y + 2 * inv * clamped * cy + clamped * clamped * p1y,
  };
}

/**
 * Computes the animated HUD coin counter balance from the number of flying gems landed so far.
 * Guarantees exact synchronization: 0 landed = startCoins, all landed = startCoins + earnedCoins.
 */
export function computeSyncedCoinDisplay(
  startCoins: number,
  earnedCoins: number,
  landedGems: number,
  totalGems: number
): number {
  if (earnedCoins <= 0 || totalGems <= 0) return startCoins + Math.max(0, earnedCoins);
  const clampedLanded = Math.max(0, Math.min(totalGems, landedGems));
  if (clampedLanded >= totalGems) return startCoins + earnedCoins;
  return startCoins + Math.round((clampedLanded / totalGems) * earnedCoins);
}

/**
 * Generates normalized tile displacement vectors pointing smoothly toward the puzzle board center.
 */
export function computeTileFusionDelta(
  row: number,
  col: number,
  totalRows: number,
  totalCols: number
): { deltaPercentX: number; deltaPercentY: number; distanceNorm: number } {
  const centerRow = (totalRows - 1) / 2;
  const centerCol = (totalCols - 1) / 2;
  const dCol = centerCol - col;
  const dRow = centerRow - row;
  const maxDist = Math.max(1, Math.hypot(centerCol, centerRow));
  const dist = Math.hypot(dCol, dRow);
  return {
    deltaPercentX: dCol * 100,
    deltaPercentY: dRow * 100,
    distanceNorm: Math.min(1, dist / maxDist),
  };
}

export interface RewardCalculationSnapshot {
  baseCoins: number;
  threeStarCoins: number;
  bonusCoins: number;
  totalCoinsEarned: number;
  previousBestMoves?: number;
  newBestMoves: number;
}

export function buildCompletionRewardSnapshot(params: {
  coinReward: number;
  threeStarBonus: number;
  stars: 1 | 2 | 3;
  existingStars: number;
  isFirstCompletion: boolean;
  bonusCoins: number;
  movesUsed: number;
  previousBestMoves?: number;
}): RewardCalculationSnapshot {
  const baseCoins = params.isFirstCompletion ? params.coinReward : 2;
  const threeStarCoins =
    params.stars === 3 && params.existingStars < 3 ? params.threeStarBonus : 0;
  const totalCoinsEarned = baseCoins + threeStarCoins + params.bonusCoins;
  const newBestMoves =
    typeof params.previousBestMoves === 'number'
      ? Math.min(params.previousBestMoves, params.movesUsed)
      : params.movesUsed;

  return {
    baseCoins,
    threeStarCoins,
    bonusCoins: params.bonusCoins,
    totalCoinsEarned,
    previousBestMoves: params.previousBestMoves,
    newBestMoves,
  };
}
