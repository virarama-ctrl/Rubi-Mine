import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CHAPTERS } from './chapters';
import {
  getAllBonusVaultLevels,
  getDailyChallengeLevel,
  getLevelById,
  getWeeklyChallengeLevel,
} from './levels';
import { TOTAL_BONUS_VAULT_LEVELS, TOTAL_CAMPAIGN_LEVELS } from './monetizationConfig';
import {
  applyLevelCompletionToSave,
  computeLevelCompletionReward,
  computeNextCampaignLevel,
} from './progression';
import {
  calculateStars,
  canStartPair,
  coordKey,
  coordsEqual,
  ECONOMY_CONFIG,
  evaluateLevelCompletion,
  getPortalDestination,
  isPairComplete,
  validateStep,
} from './rules';
import { CrystalPair, GridCoord, LevelDefinition } from './types';
import { computePlayerStats, createInitialSaveData, hydratePlayerSave } from '../services/storage';

/**
 * Finds a valid pair-completion order respecting sequence dependencies,
 * locked tile dependencies, and shifting gate parities, then simulates
 * actual cell-by-cell gameplay using `validateStep` (including portal auto-warps).
 */
function simulateFullInteractiveSolve(level: LevelDefinition): {
  solvedOrder: string[];
  totalStepsValidated: number;
  portalWarpsExecuted: number;
  bonusCrystalsCollected: number;
  finalPaths: Record<string, GridCoord[]>;
} {
  const remaining = new Set(level.pairs.map((p) => p.id));
  const paths: Record<string, GridCoord[]> = {};
  const solvedOrder: string[] = [];
  let totalStepsValidated = 0;
  let portalWarpsExecuted = 0;

  // Attempt to solve all pairs in a valid order (max iterations = pairs.length)
  while (remaining.size > 0) {
    let progressed = false;

    for (const pair of level.pairs) {
      if (!remaining.has(pair.id)) continue;

      const seqCheck = canStartPair(level, pair, paths);
      if (!seqCheck.ok) continue;

      const sol = level.solutionPaths[pair.id];
      assert.ok(sol && sol.length >= 2, `Level ${level.id}: pair ${pair.id} missing solutionPath`);

      // Simulate drawing this pair step-by-step from sol[0] -> sol[last]
      const candidatePaths: Record<string, GridCoord[]> = { ...paths, [pair.id]: [sol[0]] };
      let stepIdx = 1;
      let pairValid = true;
      let localSteps = 0;
      let localWarps = 0;

      while (stepIdx < sol.length) {
        const currentPath = candidatePaths[pair.id];
        const nextTarget = sol[stepIdx];
        const res = validateStep(level, pair, currentPath, nextTarget, candidatePaths);
        if (!res.valid) {
          pairValid = false;
          break;
        }
        localSteps++;
        if (res.warpTo) {
          // Next cell in solutionPaths must be the portal exit
          assert.ok(
            stepIdx + 1 < sol.length && coordsEqual(sol[stepIdx + 1], res.warpTo),
            `Level ${level.id} pair ${pair.id}: portal warpTo mismatch at step ${stepIdx}`
          );
          candidatePaths[pair.id] = [...currentPath, nextTarget, res.warpTo];
          stepIdx += 2;
          localWarps++;
        } else {
          candidatePaths[pair.id] = [...currentPath, nextTarget];
          stepIdx += 1;
        }
      }

      if (pairValid && isPairComplete(pair, candidatePaths[pair.id])) {
        paths[pair.id] = candidatePaths[pair.id];
        remaining.delete(pair.id);
        solvedOrder.push(pair.id);
        totalStepsValidated += localSteps;
        portalWarpsExecuted += localWarps;
        progressed = true;
        break;
      }
    }

    assert.ok(
      progressed,
      `Level ${level.id}: stuck with unsolvable remaining pairs [${Array.from(remaining).join(', ')}]`
    );
  }

  // Incomplete check: removing one pair must make level incomplete
  const firstId = solvedOrder[0];
  const incompletePaths = { ...paths };
  delete incompletePaths[firstId];
  assert.equal(
    evaluateLevelCompletion(level, incompletePaths).isComplete,
    false,
    `Level ${level.id}: unexpectedly complete when pair ${firstId} is missing`
  );

  // Full solved check
  const finalStatus = evaluateLevelCompletion(level, paths);
  assert.equal(
    finalStatus.isComplete,
    true,
    `Level ${level.id}: failed final completion evaluation (allPairs=${finalStatus.allPairsConnected}, fullBoard=${finalStatus.fullBoardFilled}, prisms=${finalStatus.prismsActivated})`
  );

  return {
    solvedOrder,
    totalStepsValidated,
    portalWarpsExecuted,
    bonusCrystalsCollected: finalStatus.bonusCollectedCount,
    finalPaths: paths,
  };
}

/**
 * Verifies collision detection & interactive object enforcement rules on a level.
 */
function verifyCollisionsAndMechanics(level: LevelDefinition) {
  const firstPair: CrystalPair = level.pairs.find((p) => !p.sequenceOrder || p.sequenceOrder === 1) || level.pairs[0];
  const basePath = [firstPair.start];
  const basePaths: Record<string, GridCoord[]> = { [firstPair.id]: basePath };

  // 1. Out-of-bounds collision must always fail
  assert.equal(
    validateStep(level, firstPair, basePath, { row: -1, col: 0 }, basePaths).reason,
    'out_of_bounds',
    `Level ${level.id}: negative row should be out_of_bounds`
  );
  assert.equal(
    validateStep(level, firstPair, basePath, { row: level.rows, col: 0 }, basePaths).reason,
    'out_of_bounds',
    `Level ${level.id}: row >= rows should be out_of_bounds`
  );

  // 2. Diagonal step must always fail with not_adjacent
  const diagRow = firstPair.start.row + 1 < level.rows ? firstPair.start.row + 1 : firstPair.start.row - 1;
  const diagCol = firstPair.start.col + 1 < level.cols ? firstPair.start.col + 1 : firstPair.start.col - 1;
  const portalDest = getPortalDestination(level, firstPair.start);
  if (!portalDest || !coordsEqual(portalDest, { row: diagRow, col: diagCol })) {
    const diagRes = validateStep(level, firstPair, basePath, { row: diagRow, col: diagCol }, basePaths);
    assert.equal(diagRes.valid, false, `Level ${level.id}: diagonal step must be rejected`);
  }

  // 3. Obstacle collision check (if level has obstacles)
  for (const obs of level.obstacles) {
    // Pick an in-bounds orthogonal neighbor of obs and simulate stepping into obs
    const neighbors: GridCoord[] = [
      { row: obs.row - 1, col: obs.col },
      { row: obs.row + 1, col: obs.col },
      { row: obs.row, col: obs.col - 1 },
      { row: obs.row, col: obs.col + 1 },
    ].filter((c) => c.row >= 0 && c.row < level.rows && c.col >= 0 && c.col < level.cols);
    const nonEndNeighbor = neighbors.find((n) => !coordsEqual(n, firstPair.end));
    if (nonEndNeighbor) {
      const testPath = [nonEndNeighbor];
      const obsRes = validateStep(level, firstPair, testPath, obs, { [firstPair.id]: testPath });
      assert.equal(obsRes.valid, false, `Level ${level.id}: obstacle at (${obs.row},${obs.col}) must block step`);
      assert.equal(obsRes.reason, 'obstacle', `Level ${level.id}: obstacle should return reason 'obstacle'`);
      break;
    }
  }

  // 4. Other-crystal endpoint collision check
  if (level.pairs.length >= 2) {
    const secondPair = level.pairs.find((p) => p.id !== firstPair.id)!;
    const neighbors: GridCoord[] = [
      { row: secondPair.start.row - 1, col: secondPair.start.col },
      { row: secondPair.start.row + 1, col: secondPair.start.col },
      { row: secondPair.start.row, col: secondPair.start.col - 1 },
      { row: secondPair.start.row, col: secondPair.start.col + 1 },
    ].filter((c) => c.row >= 0 && c.row < level.rows && c.col >= 0 && c.col < level.cols);
    const n = neighbors.find((c) => !coordsEqual(c, firstPair.end));
    if (n) {
      const res = validateStep(level, firstPair, [n], secondPair.start, { [firstPair.id]: [n] });
      assert.equal(res.valid, false, `Level ${level.id}: stepping onto another pair's crystal must fail`);
      assert.equal(res.reason, 'other_crystal');
    }
  }

  // 5. Path crossing collision check (active pair cannot step onto another pair's path)
  if (level.pairs.length >= 2) {
    const pA = firstPair;
    const pB = level.pairs.find((p) => p.id !== pA.id)!;
    const solA = level.solutionPaths[pA.id];
    if (solA && solA.length >= 3) {
      const blockedCell = solA[1];
      const res = validateStep(level, pA, [solA[0]], blockedCell, {
        [pA.id]: [solA[0]],
        [pB.id]: [pB.start, blockedCell],
      });
      assert.equal(res.valid, false, `Level ${level.id}: path crossing must be rejected`);
      assert.equal(res.reason, 'occupied');
    }
  }

  // 6. Locked tile blocks before unlockByPairId is complete
  for (const lt of level.lockedTiles) {
    const ownerPair = level.pairs.find((p) =>
      level.solutionPaths[p.id]?.some((c) => coordsEqual(c, lt.coord))
    );
    if (!ownerPair) continue;
    const sol = level.solutionPaths[ownerPair.id];
    const idx = sol.findIndex((c) => coordsEqual(c, lt.coord));
    if (idx > 0 && (!ownerPair.sequenceOrder || ownerPair.sequenceOrder === 1)) {
      const prev = sol[idx - 1];
      if (Math.abs(prev.row - lt.coord.row) + Math.abs(prev.col - lt.coord.col) === 1) {
        const res = validateStep(level, ownerPair, [prev], lt.coord, { [ownerPair.id]: [prev] });
        assert.equal(res.valid, false, `Level ${level.id}: locked tile must block before unlock`);
        assert.equal(res.reason, 'locked');
        break;
      }
    }
  }

  // 7. Shifting gate blocks on active parity (activeOnParity === 0 blocks when 0 pairs completed)
  for (const sg of level.shiftingObstacles) {
    if (sg.activeOnParity === 0) {
      const ownerPair = level.pairs.find((p) =>
        level.solutionPaths[p.id]?.some((c) => coordsEqual(c, sg.coord))
      );
      if (!ownerPair || (ownerPair.sequenceOrder && ownerPair.sequenceOrder > 1)) continue;
      const sol = level.solutionPaths[ownerPair.id];
      const idx = sol.findIndex((c) => coordsEqual(c, sg.coord));
      if (idx > 0) {
        const prev = sol[idx - 1];
        if (Math.abs(prev.row - sg.coord.row) + Math.abs(prev.col - sg.coord.col) === 1) {
          // 0 pairs completed -> parity 0 === activeOnParity -> gate MUST block
          const res = validateStep(level, ownerPair, [prev], sg.coord, { [ownerPair.id]: [prev] });
          assert.equal(res.valid, false, `Level ${level.id}: shifting gate must block on active parity`);
          assert.equal(res.reason, 'shifting_gate');
          break;
        }
      }
    }
  }

  // 8. One-way arrow blocks entry from opposite direction
  for (const ow of level.oneWayTiles) {
    const oppositeFrom: GridCoord =
      ow.direction === 'right'
        ? { row: ow.coord.row, col: ow.coord.col + 1 }
        : ow.direction === 'left'
        ? { row: ow.coord.row, col: ow.coord.col - 1 }
        : ow.direction === 'down'
        ? { row: ow.coord.row + 1, col: ow.coord.col }
        : { row: ow.coord.row - 1, col: ow.coord.col };

    if (
      oppositeFrom.row >= 0 &&
      oppositeFrom.row < level.rows &&
      oppositeFrom.col >= 0 &&
      oppositeFrom.col < level.cols &&
      !coordsEqual(oppositeFrom, firstPair.end)
    ) {
      const res = validateStep(level, firstPair, [oppositeFrom], ow.coord, {
        [firstPair.id]: [oppositeFrom],
      });
      // Must fail (either one_way, locked, shifting_gate, or other_crystal — never valid!)
      assert.equal(res.valid, false, `Level ${level.id}: reverse entry into one-way tile must fail`);
      break;
    }
  }

  // 9. Sequence order blocks pair #2 before pair #1 completes
  const seqPair2 = level.pairs.find((p) => p.sequenceOrder === 2);
  if (seqPair2) {
    const startCheck = canStartPair(level, seqPair2, {});
    assert.equal(startCheck.ok, false, `Level ${level.id}: sequence pair 2 must be blocked before pair 1`);
  }
}

test('Audit 1: All 1,000 campaign levels load, initialize objects cleanly, pass interactive step-by-step solve, and enforce collisions', () => {
  const startTime = performance.now();
  let totalStepsValidated = 0;
  let totalPortalWarps = 0;
  let totalBonusCrystals = 0;
  let timedCount = 0;
  let moveLimitedCount = 0;
  let portalLevelsCount = 0;
  let lockedLevelsCount = 0;
  let shiftingLevelsCount = 0;
  let oneWayLevelsCount = 0;
  let sequenceLevelsCount = 0;

  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    const level = getLevelById(id);

    // 1. Metadata & bounds integrity
    assert.equal(level.id, id);
    const expectedChapter = Math.ceil(id / 10);
    assert.equal(level.chapterId, expectedChapter, `Level ${id}: wrong chapterId`);
    assert.ok(CHAPTERS[expectedChapter - 1], `Level ${id}: missing chapter definition`);
    assert.ok(level.titleEn.length > 0 && level.titleTa.length > 0, `Level ${id}: missing bilingual title`);
    assert.ok(level.rows >= 4 && level.rows <= 9, `Level ${id}: rows out of range`);
    assert.ok(level.cols >= 4 && level.cols <= 9, `Level ${id}: cols out of range`);
    assert.ok(level.pairs.length >= 2, `Level ${id}: fewer than 2 crystal pairs`);
    assert.ok(level.coinReward > 0, `Level ${id}: coinReward must be positive`);
    assert.ok(level.parMoves >= level.pairs.length, `Level ${id}: parMoves too low`);
    if (level.timeLimitSec !== undefined) {
      assert.ok(level.timeLimitSec >= 50, `Level ${id}: timeLimitSec too tight (${level.timeLimitSec})`);
      timedCount++;
    }
    if (level.maxMoves !== undefined) {
      assert.ok(level.maxMoves >= level.pairs.length + 2, `Level ${id}: maxMoves impossible`);
      moveLimitedCount++;
    }

    // 2. Verify mechanics tags match actual board objects (no silent fallback mismatch)
    if (level.mechanics.includes('portals')) {
      assert.ok(level.portals.length > 0, `Level ${id}: 'portals' mechanic tag without portals`);
      portalLevelsCount++;
    }
    if (level.mechanics.includes('locked_tiles')) {
      assert.ok(level.lockedTiles.length > 0, `Level ${id}: 'locked_tiles' tag without lockedTiles`);
      lockedLevelsCount++;
    }
    if (level.mechanics.includes('shifting_gates')) {
      assert.ok(level.shiftingObstacles.length > 0, `Level ${id}: 'shifting_gates' tag without shiftingObstacles`);
      shiftingLevelsCount++;
    }
    if (level.mechanics.includes('one_way')) {
      assert.ok(level.oneWayTiles.length > 0, `Level ${id}: 'one_way' tag without oneWayTiles`);
      oneWayLevelsCount++;
    }
    if (level.mechanics.includes('sequence')) {
      assert.ok(
        level.pairs.some((p) => typeof p.sequenceOrder === 'number'),
        `Level ${id}: 'sequence' tag without sequenceOrder`
      );
      sequenceLevelsCount++;
    }

    // 3. Verify all spawn/endpoints & objects are in-bounds and non-overlapping
    const obstacleKeys = new Set(level.obstacles.map(coordKey));
    const endpointKeys = new Set<string>();
    const pairIds = new Set(level.pairs.map((p) => p.id));

    for (const obs of level.obstacles) {
      assert.ok(obs.row >= 0 && obs.row < level.rows && obs.col >= 0 && obs.col < level.cols);
    }
    for (const pair of level.pairs) {
      for (const ep of [pair.start, pair.end]) {
        assert.ok(ep.row >= 0 && ep.row < level.rows && ep.col >= 0 && ep.col < level.cols);
        const k = coordKey(ep);
        assert.equal(obstacleKeys.has(k), false, `Level ${id}: endpoint overlaps obstacle`);
        assert.equal(endpointKeys.has(k), false, `Level ${id}: duplicate endpoint at ${k}`);
        endpointKeys.add(k);
      }
      assert.equal(coordsEqual(pair.start, pair.end), false, `Level ${id}: pair start equals end`);
    }
    for (const portal of level.portals) {
      for (const pad of [portal.a, portal.b]) {
        assert.ok(pad.row >= 0 && pad.row < level.rows && pad.col >= 0 && pad.col < level.cols);
        assert.equal(obstacleKeys.has(coordKey(pad)), false, `Level ${id}: portal on obstacle`);
        assert.equal(endpointKeys.has(coordKey(pad)), false, `Level ${id}: portal on crystal endpoint`);
      }
      assert.equal(coordsEqual(portal.a, portal.b), false, `Level ${id}: portal self-loop`);
    }
    for (const lt of level.lockedTiles) {
      assert.ok(pairIds.has(lt.unlockedByPairId), `Level ${id}: locked tile references unknown pair`);
    }

    // 4. Full step-by-step interactive solve simulation
    const sim = simulateFullInteractiveSolve(level);
    totalStepsValidated += sim.totalStepsValidated;
    totalPortalWarps += sim.portalWarpsExecuted;
    totalBonusCrystals += sim.bonusCrystalsCollected;

    // 5. Collision & negative rule verification
    verifyCollisionsAndMechanics(level);
  }

  const elapsedMs = performance.now() - startTime;
  assert.ok(totalStepsValidated > 20_000, `Expected >20k validated steps, got ${totalStepsValidated}`);
  assert.ok(portalLevelsCount > 50, `Expected >50 portal levels, got ${portalLevelsCount}`);
  assert.ok(lockedLevelsCount > 50, `Expected >50 locked-tile levels, got ${lockedLevelsCount}`);
  assert.ok(shiftingLevelsCount > 20, `Expected >20 shifting-gate levels, got ${shiftingLevelsCount}`);
  assert.ok(oneWayLevelsCount > 20, `Expected >20 one-way levels, got ${oneWayLevelsCount}`);
  assert.ok(sequenceLevelsCount > 10, `Expected >10 sequence levels, got ${sequenceLevelsCount}`);
  assert.ok(timedCount > 10, `Expected >10 timed levels, got ${timedCount}`);
  assert.ok(moveLimitedCount > 50, `Expected >50 move-limited levels, got ${moveLimitedCount}`);
  assert.ok(
    elapsedMs < 15_000,
    `Performance budget exceeded: generating + simulating 1,000 levels took ${elapsedMs.toFixed(1)}ms`
  );

  console.log(
    `[AUDIT-1000] 1,000 campaign levels PASSED interactive solve & collisions in ${elapsedMs.toFixed(
      1
    )}ms | steps=${totalStepsValidated} | portalWarps=${totalPortalWarps} | bonusCrystals=${totalBonusCrystals} | portals=${portalLevelsCount} | locks=${lockedLevelsCount} | gates=${shiftingLevelsCount} | oneWay=${oneWayLevelsCount} | seq=${sequenceLevelsCount} | timed=${timedCount} | moveLimited=${moveLimitedCount}`
  );
});

test('Audit 2: All 20 Bonus Vault levels + Daily Challenge + Weekly Challenge pass full interactive simulation', () => {
  const bonusLevels = getAllBonusVaultLevels();
  assert.equal(bonusLevels.length, TOTAL_BONUS_VAULT_LEVELS);

  for (const level of bonusLevels) {
    assert.equal(level.isBonusVault, true);
    simulateFullInteractiveSolve(level);
    verifyCollisionsAndMechanics(level);
  }

  const daily = getDailyChallengeLevel('2026-11-29');
  assert.equal(daily.id, -1);
  simulateFullInteractiveSolve(daily);
  verifyCollisionsAndMechanics(daily);

  const weekly = getWeeklyChallengeLevel('2026-W48');
  assert.equal(weekly.id, -2);
  simulateFullInteractiveSolve(weekly);
  verifyCollisionsAndMechanics(weekly);
});

test('Audit 3: Full 1,000-level sequential progression, exact reward parity, hint star cap, shortcut non-skipping, and save round-trip', () => {
  let save = createInitialSaveData();
  const todayKey = '2026-11-29';
  const weekKey = '2026-W48';
  const initialCoins = save.coins;

  // 1. Sequential 1 -> 1000 campaign progression without skips or locks
  let expectedCoins = initialCoins;
  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    assert.equal(save.currentLevel, id, `Expected currentLevel=${id} before completing level ${id}`);
    const level = getLevelById(id);
    const stars = calculateStars(level, level.parMoves, 0);
    assert.equal(stars, 3, `Level ${id}: parMoves with 0 hints must award 3 stars`);

    // Verify hint caps stars <= 2
    assert.ok(
      calculateStars(level, level.parMoves, 1) <= 2,
      `Level ${id}: using 1 hint must never award 3 stars`
    );

    const bonusCoins = level.bonusCrystals.length * ECONOMY_CONFIG.BONUS_CRYSTAL_COINS;
    const previewReward = computeLevelCompletionReward(
      save,
      level,
      stars,
      level.parMoves,
      bonusCoins,
      todayKey,
      weekKey
    );

    const applied = applyLevelCompletionToSave(
      save,
      level,
      stars,
      level.parMoves,
      bonusCoins,
      todayKey,
      weekKey,
      `sim_run_${id}`
    );

    assert.equal(
      applied.save.coins - save.coins,
      previewReward.totalCoins,
      `Level ${id}: UI reward preview (${previewReward.totalCoins}) diverged from credited coins (${applied.save.coins - save.coins})`
    );
    expectedCoins += previewReward.totalCoins;
    save = applied.save;

    const expectedNext = Math.min(TOTAL_CAMPAIGN_LEVELS, id + 1);
    assert.equal(save.currentLevel, expectedNext, `After beating level ${id}, currentLevel should be ${expectedNext}`);
    assert.equal(save.levelProgress[id]?.completed, true);
    assert.equal(save.levelProgress[id]?.stars, 3);
  }

  assert.equal(save.coins, expectedCoins);
  const stats = computePlayerStats(save);
  assert.equal(stats.completedLevels, TOTAL_CAMPAIGN_LEVELS);
  assert.equal(stats.totalStars, TOTAL_CAMPAIGN_LEVELS * 3);

  // 2. Save / Load JSON serialization round-trip with all 1,000 levels completed
  const serialized = JSON.stringify(save);
  const restored = hydratePlayerSave(JSON.parse(serialized));
  assert.equal(restored.currentLevel, TOTAL_CAMPAIGN_LEVELS);
  assert.equal(restored.coins, expectedCoins);
  assert.equal(Object.keys(restored.levelProgress).length, TOTAL_CAMPAIGN_LEVELS);
  assert.equal(computePlayerStats(restored).totalStars, TOTAL_CAMPAIGN_LEVELS * 3);

  // 3. Shortcut Level Key non-skipping regression test
  let fresh = createInitialSaveData();
  fresh.keyUnlockedLevels = [50, 2];
  // Beat Level 50 via Level Key shortcut -> currentLevel MUST stay 1 (NOT jump to 51!)
  const lvl50 = getLevelById(50);
  const after50 = applyLevelCompletionToSave(fresh, lvl50, 3, lvl50.parMoves, 0, todayKey, weekKey, 'sc_50');
  assert.equal(after50.save.currentLevel, 1, 'Beating key-unlocked Level 50 must not skip levels 2..49');
  assert.equal(after50.save.levelProgress[50]?.completed, true);

  // Also beat Level 2 via shortcut -> currentLevel still 1
  const lvl2 = getLevelById(2);
  const after2 = applyLevelCompletionToSave(after50.save, lvl2, 3, lvl2.parMoves, 0, todayKey, weekKey, 'sc_2');
  assert.equal(after2.save.currentLevel, 1);

  // Now beat Level 1 -> currentLevel must smoothly cascade past already-beaten Level 2 to Level 3!
  const lvl1 = getLevelById(1);
  const after1 = applyLevelCompletionToSave(after2.save, lvl1, 3, lvl1.parMoves, 0, todayKey, weekKey, 'sc_1');
  assert.equal(after1.save.currentLevel, 3, 'Beating Level 1 when Level 2 is already complete should advance to Level 3');
  assert.equal(computeNextCampaignLevel(1000, 1000, after1.save.levelProgress), 1000);

  // 4. Daily, Weekly, and Bonus Vault reward parity & idempotency
  const dailyLvl = getDailyChallengeLevel(todayKey);
  const dailyPrev = computeLevelCompletionReward(fresh, dailyLvl, 3, 10, 5, todayKey, weekKey);
  const daily1 = applyLevelCompletionToSave(fresh, dailyLvl, 3, 10, 5, todayKey, weekKey);
  assert.equal(daily1.save.coins - fresh.coins, dailyPrev.totalCoins);
  assert.equal(dailyPrev.totalCoins, ECONOMY_CONFIG.DAILY_CHALLENGE_COINS + 5);

  // Replay daily same day -> UI preview and actual credit both 0 (idempotent)
  const dailyReplayPrev = computeLevelCompletionReward(daily1.save, dailyLvl, 3, 10, 5, todayKey, weekKey);
  const daily2 = applyLevelCompletionToSave(daily1.save, dailyLvl, 3, 10, 5, todayKey, weekKey);
  assert.equal(dailyReplayPrev.totalCoins, 0);
  assert.equal(daily2.save.coins, daily1.save.coins);

  const weeklyLvl = getWeeklyChallengeLevel(weekKey);
  const weeklyPrev = computeLevelCompletionReward(daily2.save, weeklyLvl, 3, 12, 0, todayKey, weekKey);
  const weekly1 = applyLevelCompletionToSave(daily2.save, weeklyLvl, 3, 12, 0, todayKey, weekKey);
  assert.equal(weekly1.save.coins - daily2.save.coins, weeklyPrev.totalCoins);
  assert.equal(weeklyPrev.totalCoins, ECONOMY_CONFIG.WEEKLY_CHALLENGE_COINS);

  const bonusLvl = getAllBonusVaultLevels()[0];
  const bonusFirstPrev = computeLevelCompletionReward(weekly1.save, bonusLvl, 3, 15, 0, todayKey, weekKey);
  const bonus1 = applyLevelCompletionToSave(weekly1.save, bonusLvl, 3, 15, 0, todayKey, weekKey, 'bv_1');
  assert.equal(bonus1.save.coins - weekly1.save.coins, bonusFirstPrev.totalCoins);
  assert.equal(bonusFirstPrev.totalCoins, ECONOMY_CONFIG.BONUS_VAULT_COINS);

  const bonusReplayPrev = computeLevelCompletionReward(bonus1.save, bonusLvl, 3, 15, 0, todayKey, weekKey);
  const bonus2 = applyLevelCompletionToSave(bonus1.save, bonusLvl, 3, 15, 0, todayKey, weekKey, 'bv_2');
  assert.equal(bonus2.save.coins - bonus1.save.coins, bonusReplayPrev.totalCoins);
  assert.equal(bonusReplayPrev.totalCoins, 5);
});

test('Audit 4: Static asset integrity — zero raw /src/assets/ URL strings remain and all imported assets exist', () => {
  const projectRoot = process.cwd();
  const srcDir = path.join(projectRoot, 'src');

  const files: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|css|html)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
        files.push(full);
      }
    }
  }
  walk(srcDir);
  files.push(path.join(projectRoot, 'index.html'));

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      content.includes("'/src/assets/"),
      false,
      `Found unbundled raw /src/assets/ path in ${path.relative(projectRoot, file)}`
    );
    assert.equal(
      content.includes('"/src/assets/'),
      false,
      `Found unbundled raw /src/assets/ path in ${path.relative(projectRoot, file)}`
    );
  }

  // Verify the actual image assets exist on disk
  assert.ok(fs.existsSync(path.join(projectRoot, 'src/assets/images/rubi_mine_icon_1794602770146.jpg')));
  assert.ok(fs.existsSync(path.join(projectRoot, 'src/assets/images/rubi_title_backdrop_1794600646511.jpg')));
});
