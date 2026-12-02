import assert from 'node:assert/strict';
import test from 'node:test';
import { CHAPTERS } from './chapters';
import { CHAPTER_THEMES, getChapterTheme } from './chapterThemes';
import { getLevelSignature } from './levelGenerator';
import {
  getAllBonusVaultLevels,
  getDailyChallengeLevel,
  getLevelById,
  getWeeklyChallengeLevel,
} from './levels';
import { TOTAL_CAMPAIGN_LEVELS, TOTAL_CHAPTERS } from './monetizationConfig';
import {
  canStartPair,
  coordKey,
  coordsEqual,
  evaluateLevelCompletion,
  getCompletedPairIds,
  getCrystalCageRemaining,
  getOrderedRouteProgress,
  isCellLavaBlocked,
  isCellMagicDoorLocked,
  isChainLockBroken,
  isMagicKeyCollected,
  isSpiralFrozenUnlocked,
  isTreasureChestOpened,
  validateLevelDefinition,
} from './rules';
import { GridCoord, LevelDefinition } from './types';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

test('Overhaul Audit 1: All 100 chapters have unique, valid visual themes preserving existing chapter names', () => {
  assert.equal(CHAPTER_THEMES.length, TOTAL_CHAPTERS);

  const uniqueFingerprints = new Set<string>();
  const shapesSeen = new Set<string>();
  const materialsSeen = new Set<string>();
  const obstacleStylesSeen = new Set<string>();
  const completionStylesSeen = new Set<string>();

  for (let i = 0; i < TOTAL_CHAPTERS; i++) {
    const ch = CHAPTERS[i];
    const theme = getChapterTheme(ch.id);

    assert.equal(theme.chapterId, ch.id);
    assert.equal(theme.chapterNameEn, ch.nameEn, `Chapter ${ch.id} nameEn changed unexpectedly`);
    assert.equal(theme.chapterNameTa, ch.nameTa, `Chapter ${ch.id} nameTa changed unexpectedly`);

    // Validate all palette hex values
    for (const hex of [
      theme.palette.bgDeep,
      theme.palette.bgMid,
      theme.palette.bgHorizon,
      theme.palette.boardSurface,
      theme.palette.boardCell,
      theme.palette.boardBorder,
      theme.palette.frameTrim,
      theme.palette.accent,
      theme.palette.accentSoft,
      theme.palette.obstaclePrimary,
      theme.palette.obstacleEdge,
      ...theme.palette.particleColors,
    ]) {
      assert.match(hex, HEX_RE, `Chapter ${ch.id} has invalid hex color: ${hex}`);
    }

    assert.ok(theme.audioRootHz >= 220 && theme.audioRootHz <= 900);
    shapesSeen.add(theme.gemShape);
    materialsSeen.add(theme.gemMaterial);
    obstacleStylesSeen.add(theme.obstacleStyle);
    completionStylesSeen.add(theme.completionStyle);

    // Every chapter must have a distinct visual identity signature
    const fp = `${theme.archetype}|${theme.palette.bgDeep}|${theme.palette.bgMid}|${theme.palette.accent}|${theme.gemShape}|${theme.gemMaterial}`;
    uniqueFingerprints.add(fp);
  }

  assert.equal(
    uniqueFingerprints.size,
    TOTAL_CHAPTERS,
    `Expected 100 unique chapter theme identities, got ${uniqueFingerprints.size}`
  );
  assert.ok(shapesSeen.size >= 10, `Expected 10 distinct gem shapes, got ${shapesSeen.size}`);
  assert.ok(materialsSeen.size >= 8, `Expected 8 distinct gem materials, got ${materialsSeen.size}`);
  assert.ok(obstacleStylesSeen.size >= 9, `Expected >=9 obstacle visual styles, got ${obstacleStylesSeen.size}`);
  assert.ok(completionStylesSeen.size >= 9, `Expected >=9 completion animation styles, got ${completionStylesSeen.size}`);

  console.log(
    `[OVERHAUL-THEMES] 100/100 unique themes verified | gemShapes=${shapesSeen.size} | materials=${materialsSeen.size} | obstacleStyles=${obstacleStylesSeen.size} | completionStyles=${completionStylesSeen.size}`
  );
});

test('Overhaul Audit 2: Spiral Frozen Gem blocks direct matching, rejects shortcut/wrong-order routes, and unlocks on valid ordered spiral', () => {
  // Check Chapter 4 (Frozen Kingdom: levels 31..40)
  let ch4SpiralCount = 0;
  for (let id = 31; id <= 40; id++) {
    const lvl = getLevelById(id);
    if ((lvl.spiralFrozenGems ?? []).length > 0) ch4SpiralCount++;
  }
  assert.ok(ch4SpiralCount >= 8, `Expected Frozen Kingdom (Ch 4) to feature Spiral Frozen Gems, got ${ch4SpiralCount}/10`);

  // Find a level with a Spiral Frozen Gem and test positive + negative cases
  const lvl = getLevelById(31);
  const spiral = (lvl.spiralFrozenGems ?? [])[0];
  assert.ok(spiral, 'Level 31 (Frozen Kingdom) should have a Spiral Frozen Gem');

  const targetPair = lvl.pairs.find((p) => p.id === spiral.targetPairId)!;
  const activatorPair = lvl.pairs.find((p) => p.id === spiral.activatorPairId)!;
  const actSolution = lvl.solutionPaths[activatorPair.id];
  assert.ok(targetPair && activatorPair && actSolution);

  // 1. Direct attempt to start frozen target gem MUST be blocked
  const blockedStart = canStartPair(lvl, targetPair, {});
  assert.equal(blockedStart.ok, false);
  assert.equal(blockedStart.reason, 'spiral_frozen');
  assert.equal(isSpiralFrozenUnlocked(spiral, lvl, {}), false);

  // 2. Shortcut path connecting activator start -> end directly WITHOUT following spiral waypoints MUST NOT unlock
  const shortcutPaths: Record<string, GridCoord[]> = {
    [activatorPair.id]: [activatorPair.start, activatorPair.end],
  };
  assert.equal(
    isSpiralFrozenUnlocked(spiral, lvl, shortcutPaths),
    false,
    'Shortcut activator path bypassing spiral waypoints must NOT unlock frozen gem'
  );
  assert.equal(canStartPair(lvl, targetPair, shortcutPaths).ok, false);

  // 3. Reversed/out-of-order waypoint sequence MUST NOT unlock
  if (spiral.requiredRoute.length >= 2) {
    const reversedRoute = [activatorPair.start, ...[...spiral.requiredRoute].reverse(), activatorPair.end];
    assert.equal(
      isSpiralFrozenUnlocked(spiral, lvl, { [activatorPair.id]: reversedRoute }),
      false,
      'Reversed spiral route must NOT unlock frozen gem'
    );
  }

  // 4. Partial progress tracks ordered waypoints accurately without unlocking early
  const partialPath = actSolution.slice(0, Math.max(1, actSolution.length - 1));
  const partialProgress = getOrderedRouteProgress(partialPath, spiral.requiredRoute);
  assert.ok(partialProgress <= spiral.requiredRoute.length);
  assert.equal(
    isSpiralFrozenUnlocked(spiral, lvl, { [activatorPair.id]: partialPath }),
    false,
    'Incomplete activator pair must NOT unlock frozen gem before finishing'
  );

  // 5. Completing activator pair via the valid ordered spiral route UNLOCKS the frozen gem
  const solvedActPaths: Record<string, GridCoord[]> = {
    [activatorPair.id]: actSolution,
  };
  assert.equal(isSpiralFrozenUnlocked(spiral, lvl, solvedActPaths), true);
  assert.equal(canStartPair(lvl, targetPair, solvedActPaths).ok, true);
});

test('Overhaul Audit 3: Chain Lock + Chain Cutter blocks direct matching, rejects cutter-bypassing paths, and severs chains through the cutter', () => {
  // Find a Chapter 6 (Storm Peaks: levels 51..60) level with Chain Lock
  let chainLevel: LevelDefinition | null = null;
  for (let id = 51; id <= 60; id++) {
    const candidate = getLevelById(id);
    if ((candidate.chainLocks ?? []).length > 0) {
      chainLevel = candidate;
      break;
    }
  }
  assert.ok(chainLevel, 'Chapter 6 should contain Chain Lock + Chain Cutter levels');

  const chain = chainLevel.chainLocks![0];
  const targetPair = chainLevel.pairs.find((p) => p.id === chain.targetPairId)!;
  const activatorPair = chainLevel.pairs.find((p) => p.id === chain.activatorPairId)!;
  const actSolution = chainLevel.solutionPaths[activatorPair.id];

  // 1. Direct matching on chained gem MUST be blocked
  const blocked = canStartPair(chainLevel, targetPair, {});
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'chain_locked');
  assert.equal(isChainLockBroken(chain, chainLevel, {}), false);

  // 2. Completing activator pair while omitting the Chain Cutter tile MUST NOT cut the chain
  const bypassPath = actSolution.filter((c) => !coordsEqual(c, chain.cutterCoord));
  assert.equal(
    isChainLockBroken(chain, chainLevel, { [activatorPair.id]: bypassPath }),
    false,
    'Path bypassing Chain Cutter must NOT sever chains'
  );
  assert.equal(canStartPair(chainLevel, targetPair, { [activatorPair.id]: bypassPath }).ok, false);

  // 3. Completing activator pair along the valid route through Chain Cutter cuts the chains & unlocks target gem
  const solvedActPaths = { [activatorPair.id]: actSolution };
  assert.equal(isChainLockBroken(chain, chainLevel, solvedActPaths), true);
  assert.equal(canStartPair(chainLevel, targetPair, solvedActPaths).ok, true);
});

test('Overhaul Audit 4: Lava Block, Magic Key + Door, Crystal Cage, and Treasure Chest enforce all rules accurately', () => {
  // 1. Lava Block (Chapter 11: Lava Kingdom, levels 101..110)
  const lavaLvl = getLevelById(101);
  const lava = (lavaLvl.lavaBlocks ?? [])[0];
  assert.ok(lava, 'Level 101 (Lava Kingdom) should contain a Lava Block');
  assert.equal(isCellLavaBlocked(lavaLvl, lava.coord, new Set()), true);
  assert.equal(isCellLavaBlocked(lavaLvl, lava.coord, new Set([lava.cooledByPairId])), false);

  // 2. Magic Key + Key Door
  let keyLvl: LevelDefinition | null = null;
  for (let id = 46; id <= 120; id++) {
    const candidate = getLevelById(id);
    if ((candidate.magicKeyGates ?? []).length > 0) {
      keyLvl = candidate;
      break;
    }
  }
  assert.ok(keyLvl, 'Expected Magic Key + Key Door levels in early-mid campaign');
  const gate = keyLvl.magicKeyGates![0];
  const keySol = keyLvl.solutionPaths[gate.keyPairId];
  assert.equal(isMagicKeyCollected(gate, keyLvl, {}), false);
  assert.equal(isCellMagicDoorLocked(keyLvl, gate.doorCoord, {}), true);
  // Bypassing keyCoord keeps door locked
  const bypassKeyPath = keySol.filter((c) => !coordsEqual(c, gate.keyCoord));
  assert.equal(isMagicKeyCollected(gate, keyLvl, { [gate.keyPairId]: bypassKeyPath }), false);
  assert.equal(isCellMagicDoorLocked(keyLvl, gate.doorCoord, { [gate.keyPairId]: bypassKeyPath }), true);
  // Passing through keyCoord and finishing keyPair unlocks door
  assert.equal(isMagicKeyCollected(gate, keyLvl, { [gate.keyPairId]: keySol }), true);
  assert.equal(isCellMagicDoorLocked(keyLvl, gate.doorCoord, { [gate.keyPairId]: keySol }), false);

  // 3. Crystal Cage (multi-seal requiring 2 earlier pairs, debuts Lv 301+)
  let cageLvl: LevelDefinition | null = null;
  for (let id = 301; id <= 330; id++) {
    const candidate = getLevelById(id);
    if ((candidate.crystalCages ?? []).length > 0) {
      cageLvl = candidate;
      break;
    }
  }
  assert.ok(cageLvl, 'Expected Crystal Cage levels starting in 301-400 multi-stage band');
  const cage = cageLvl.crystalCages![0];
  const cagedPair = cageLvl.pairs.find((p) => p.id === cage.targetPairId)!;
  assert.equal(getCrystalCageRemaining(cage, new Set()), cage.requiredPairIds.length);
  assert.equal(canStartPair(cageLvl, cagedPair, {}).reason, 'crystal_caged');
  // Completing only 1 of 2 prerequisite pairs keeps cage sealed
  const oneReqSolved: Record<string, GridCoord[]> = {
    [cage.requiredPairIds[0]]: cageLvl.solutionPaths[cage.requiredPairIds[0]],
  };
  assert.equal(getCrystalCageRemaining(cage, getCompletedPairIds(cageLvl, oneReqSolved)), 1);
  assert.equal(canStartPair(cageLvl, cagedPair, oneReqSolved).ok, false);
  // Completing both prerequisite pairs breaks the Crystal Cage
  const bothReqSolved: Record<string, GridCoord[]> = {
    [cage.requiredPairIds[0]]: cageLvl.solutionPaths[cage.requiredPairIds[0]],
    [cage.requiredPairIds[1]]: cageLvl.solutionPaths[cage.requiredPairIds[1]],
  };
  assert.equal(getCrystalCageRemaining(cage, getCompletedPairIds(cageLvl, bothReqSolved)), 0);
  assert.equal(canStartPair(cageLvl, cagedPair, bothReqSolved).ok, true);

  // 4. Treasure Chest
  let chestLvl: LevelDefinition | null = null;
  for (let id = 25; id <= 60; id++) {
    const candidate = getLevelById(id);
    if ((candidate.treasureChests ?? []).length > 0) {
      chestLvl = candidate;
      break;
    }
  }
  assert.ok(chestLvl, 'Expected Treasure Chest levels starting in early chapters');
  const chest = chestLvl.treasureChests![0];
  assert.equal(isTreasureChestOpened(chest, chestLvl, {}), false);
  const fullStatus = evaluateLevelCompletion(chestLvl, chestLvl.solutionPaths);
  assert.equal(fullStatus.isComplete, true);
  assert.ok(fullStatus.openedChestsCount >= 1);
  assert.ok(fullStatus.chestBonusCoins >= chest.bonusCoins);
});

test('Overhaul Audit 5: All 1,000 campaign levels + 20 Bonus Vault + Daily/Weekly pass deterministic validation with progressive obstacle coverage', () => {
  const signatures = new Set<string>();
  const counts = {
    spiral_frozen: 0,
    chain_lock: 0,
    lava_block: 0,
    magic_key: 0,
    crystal_cage: 0,
    treasure_chest: 0,
    bossMultiObstacle: 0,
  };

  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    const level = getLevelById(id);
    const check = validateLevelDefinition(level);
    assert.equal(
      check.valid,
      true,
      `Level ${id} failed validateLevelDefinition: ${check.errors.join('; ')}`
    );

    const sig = getLevelSignature(level);
    assert.equal(signatures.has(sig), false, `Duplicate level signature at level ${id}`);
    signatures.add(sig);

    // Ensure zero mechanic tag mismatches
    if (level.mechanics.includes('spiral_frozen')) {
      assert.ok((level.spiralFrozenGems ?? []).length > 0);
      counts.spiral_frozen++;
    }
    if (level.mechanics.includes('chain_lock')) {
      assert.ok((level.chainLocks ?? []).length > 0);
      counts.chain_lock++;
    }
    if (level.mechanics.includes('lava_block')) {
      assert.ok((level.lavaBlocks ?? []).length > 0);
      counts.lava_block++;
    }
    if (level.mechanics.includes('magic_key')) {
      assert.ok((level.magicKeyGates ?? []).length > 0);
      counts.magic_key++;
    }
    if (level.mechanics.includes('crystal_cage')) {
      assert.ok((level.crystalCages ?? []).length > 0);
      counts.crystal_cage++;
    }
    if (level.mechanics.includes('treasure_chest')) {
      assert.ok((level.treasureChests ?? []).length > 0);
      counts.treasure_chest++;
    }
    if (id >= 801 && level.levelInChapter === 10) {
      const advancedCount =
        (level.spiralFrozenGems?.length ?? 0) +
        (level.chainLocks?.length ?? 0) +
        (level.lavaBlocks?.length ?? 0) +
        (level.magicKeyGates?.length ?? 0) +
        (level.crystalCages?.length ?? 0);
      if (advancedCount >= 2) counts.bossMultiObstacle++;
    }

    // Check every special tile does not overlap an obstacle
    const obsKeys = new Set(level.obstacles.map(coordKey));
    for (const s of level.spiralFrozenGems ?? []) {
      assert.equal(obsKeys.has(coordKey(s.frozenCoord)), false);
      for (const r of s.requiredRoute) {
        assert.equal(obsKeys.has(coordKey(r)), false);
      }
    }
    for (const c of level.chainLocks ?? []) {
      assert.equal(obsKeys.has(coordKey(c.lockedCoord)), false);
      assert.equal(obsKeys.has(coordKey(c.cutterCoord)), false);
    }
  }

  // Verify 20 Bonus Vault + Daily + Weekly
  for (const bv of getAllBonusVaultLevels()) {
    assert.equal(validateLevelDefinition(bv).valid, true, `Bonus Vault #${bv.bonusVaultIndex} failed validation`);
  }
  assert.equal(validateLevelDefinition(getDailyChallengeLevel('2026-12-02')).valid, true);
  assert.equal(validateLevelDefinition(getWeeklyChallengeLevel('2026-W49')).valid, true);

  assert.equal(signatures.size, TOTAL_CAMPAIGN_LEVELS);
  assert.ok(counts.spiral_frozen >= 150, `Expected >=150 Spiral Frozen Gem levels, got ${counts.spiral_frozen}`);
  assert.ok(counts.chain_lock >= 200, `Expected >=200 Chain Lock levels, got ${counts.chain_lock}`);
  assert.ok(counts.lava_block >= 120, `Expected >=120 Lava Block levels, got ${counts.lava_block}`);
  assert.ok(counts.magic_key >= 100, `Expected >=100 Magic Key levels, got ${counts.magic_key}`);
  assert.ok(counts.crystal_cage >= 100, `Expected >=100 Crystal Cage levels, got ${counts.crystal_cage}`);
  assert.ok(counts.treasure_chest >= 150, `Expected >=150 Treasure Chest levels, got ${counts.treasure_chest}`);
  assert.ok(counts.bossMultiObstacle >= 15, `Expected >=15 multi-obstacle boss levels in 801-1000, got ${counts.bossMultiObstacle}`);

  console.log(
    `[OVERHAUL-1000] 1,000/1,000 unique solvable levels PASSED | spiralFrozen=${counts.spiral_frozen} | chainLock=${counts.chain_lock} | lavaBlock=${counts.lava_block} | magicKey=${counts.magic_key} | crystalCage=${counts.crystal_cage} | treasureChest=${counts.treasure_chest} | bossMulti=${counts.bossMultiObstacle}`
  );
});
