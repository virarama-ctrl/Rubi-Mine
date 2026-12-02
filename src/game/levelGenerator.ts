import { CHAPTERS } from './chapters';
import { getChapterTheme } from './chapterThemes';
import { LEVELS_PER_CHAPTER, REWARD_CONFIG } from './monetizationConfig';
import { coordKey, getDirectionBetween, validateLevelDefinition } from './rules';
import {
  ChainLock,
  CrystalCage,
  CrystalColor,
  CrystalPair,
  DifficultyTier,
  GridCoord,
  LavaBlock,
  LevelDefinition,
  LevelMechanic,
  LockedTile,
  MagicKeyGate,
  OneWayTile,
  PortalPair,
  ShiftingObstacle,
  SpiralFrozenGem,
  TreasureChest,
} from './types';

const ALL_COLORS: CrystalColor[] = [
  'ruby',
  'emerald',
  'amethyst',
  'gold',
  'sapphire',
  'amber',
  'rose',
  'cyan',
];

const PORTAL_COLORS = ['#38BDF8', '#A855F7', '#F59E0B'];

class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 1;
  }

  next(): number {
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000;
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }

  shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function areAdjacent(a: GridCoord, b: GridCoord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

function manhattan(a: GridCoord, b: GridCoord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

/**
 * Generates a randomized Hamiltonian path on a rows x cols grid using
 * serpentine initialization + backbite path reversals.
 */
function buildHamiltonianPath(rows: number, cols: number, rng: SeededRng): GridCoord[] {
  const path: GridCoord[] = [];
  for (let r = 0; r < rows; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < cols; c++) path.push({ row: r, col: c });
    } else {
      for (let c = cols - 1; c >= 0; c--) path.push({ row: r, col: c });
    }
  }

  // Flip horizontal/vertical orientation or transpose for rich board variety
  if (rng.next() < 0.5) {
    for (let i = 0; i < path.length; i++) {
      path[i] = { row: path[i].row, col: cols - 1 - path[i].col };
    }
  }
  if (rng.next() < 0.5) {
    for (let i = 0; i < path.length; i++) {
      path[i] = { row: rows - 1 - path[i].row, col: path[i].col };
    }
  }
  if (rng.next() < 0.5 && rows === cols) {
    for (let i = 0; i < path.length; i++) {
      path[i] = { row: path[i].col, col: path[i].row };
    }
  }

  const total = path.length;
  const iterations = Math.max(96, total * 7);

  for (let iter = 0; iter < iterations; iter++) {
    const flipFromStart = rng.next() < 0.5;
    if (flipFromStart) {
      const head = path[0];
      const candidates: number[] = [];
      for (let idx = 2; idx < total; idx++) {
        if (areAdjacent(head, path[idx])) {
          candidates.push(idx);
        }
      }
      if (candidates.length > 0) {
        const k = rng.pick(candidates);
        let l = 0;
        let r = k - 1;
        while (l < r) {
          [path[l], path[r]] = [path[r], path[l]];
          l++;
          r--;
        }
      }
    } else {
      const tail = path[total - 1];
      const candidates: number[] = [];
      for (let idx = 0; idx < total - 2; idx++) {
        if (areAdjacent(tail, path[idx])) {
          candidates.push(idx);
        }
      }
      if (candidates.length > 0) {
        const k = rng.pick(candidates);
        let l = k + 1;
        let r = total - 1;
        while (l < r) {
          [path[l], path[r]] = [path[r], path[l]];
          l++;
          r--;
        }
      }
    }
  }

  return path;
}

function splitIntoSegments(
  cells: GridCoord[],
  targetParts: number,
  minLen: number,
  rng: SeededRng
): GridCoord[][] {
  const n = cells.length;
  const maxParts = Math.floor(n / minLen);
  const k = Math.max(2, Math.min(targetParts, maxParts));

  const extra = n - k * minLen;
  const lengths = new Array(k).fill(minLen);
  for (let i = 0; i < extra; i++) {
    const idx = rng.int(0, k - 1);
    lengths[idx]++;
  }

  const segments: GridCoord[][] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    segments.push(cells.slice(cursor, cursor + lengths[i]));
    cursor += lengths[i];
  }
  return segments;
}

/**
 * Exact 1,000-level commercial difficulty curve:
 * 1–100 Beginner | 101–250 Easy | 251–450 Medium | 451–650 Hard | 651–850 Expert | 851–1000 Master
 */
export function getDifficultyForLevel(levelId: number): DifficultyTier {
  if (levelId <= 100) return 'Beginner';
  if (levelId <= 250) return 'Easy';
  if (levelId <= 450) return 'Medium';
  if (levelId <= 650) return 'Hard';
  if (levelId <= 850) return 'Expert';
  return 'Master';
}

const LEVEL_TITLES_EN = [
  'First Spark',
  'Twin Shards',
  'Forest Crossing',
  'Mossy Trail',
  'Dewdrop Link',
  'Canopy Bridge',
  'Root Network',
  'Sunlit Vein',
  'Elder Grove',
  'Forest Heart',
];

const LEVEL_TITLES_TA = [
  'முதல் ஒளி',
  'இரட்டைப் படிகம்',
  'வனப் பாதை',
  'பாசி வழி',
  'பனித்துளி இணைப்பு',
  'மரக்கிளை பாலம்',
  'வேர் வலை',
  'சூரியக் கீற்று',
  'பழைய சோலை',
  'காட்டின் இதயம்',
];

/**
 * Canonical structural signature for uniqueness checks across all 1,000 levels.
 * Two levels with the same grid geometry, crystal endpoints, obstacles, and special tiles produce the same signature.
 */
export function getLevelSignature(level: LevelDefinition): string {
  const pairSigs = level.pairs
    .map((p) => {
      const a = `${p.start.row},${p.start.col}`;
      const b = `${p.end.row},${p.end.col}`;
      const ordered = a < b ? `${a}-${b}` : `${b}-${a}`;
      return `${ordered}:${p.sequenceOrder ?? 0}`;
    })
    .sort()
    .join('|');
  const obsSig = level.obstacles
    .map((o) => `${o.row},${o.col}`)
    .sort()
    .join('|');
  const portalSig = level.portals
    .map((p) => `${p.a.row},${p.a.col}=${p.b.row},${p.b.col}`)
    .sort()
    .join('|');
  const oneWaySig = level.oneWayTiles
    .map((t) => `${t.coord.row},${t.coord.col}:${t.direction}`)
    .sort()
    .join('|');
  const lockSig = level.lockedTiles
    .map((l) => `${l.coord.row},${l.coord.col}`)
    .sort()
    .join('|');
  const shiftSig = level.shiftingObstacles
    .map((s) => `${s.coord.row},${s.coord.col}:${s.activeOnParity}`)
    .sort()
    .join('|');
  const spiralSig = (level.spiralFrozenGems ?? [])
    .map((s) => `${s.frozenCoord.row},${s.frozenCoord.col}:${s.requiredRoute.length}`)
    .sort()
    .join('|');
  const chainSig = (level.chainLocks ?? [])
    .map((c) => `${c.lockedCoord.row},${c.lockedCoord.col}/${c.cutterCoord.row},${c.cutterCoord.col}`)
    .sort()
    .join('|');
  const lavaSig = (level.lavaBlocks ?? [])
    .map((l) => `${l.coord.row},${l.coord.col}`)
    .sort()
    .join('|');
  const keySig = (level.magicKeyGates ?? [])
    .map((k) => `${k.keyCoord.row},${k.keyCoord.col}>${k.doorCoord.row},${k.doorCoord.col}`)
    .sort()
    .join('|');
  const cageSig = (level.crystalCages ?? [])
    .map((c) => `${c.cagedCoord.row},${c.cagedCoord.col}:${c.requiredPairIds.length}`)
    .sort()
    .join('|');
  const chestSig = (level.treasureChests ?? [])
    .map((t) => `${t.coord.row},${t.coord.col}`)
    .sort()
    .join('|');
  return `${level.rows}x${level.cols}#P[${pairSigs}]#O[${obsSig}]#W[${portalSig}]#A[${oneWaySig}]#L[${lockSig}]#S[${shiftSig}]#SF[${spiralSig}]#CL[${chainSig}]#LV[${lavaSig}]#MK[${keySig}]#CG[${cageSig}]#TC[${chestSig}]`;
}

export function generateLevel(levelId: number, customSeed?: number): LevelDefinition {
  const isBonusVault = levelId <= -101 && levelId >= -120;
  const bonusVaultIndex = isBonusVault ? Math.abs(levelId + 100) : undefined;
  const chapterId = levelId > 0 ? Math.ceil(levelId / LEVELS_PER_CHAPTER) : 1;
  const levelInChapter = levelId > 0 ? ((levelId - 1) % LEVELS_PER_CHAPTER) + 1 : 1;
  const chapter = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, chapterId - 1))];
  const difficulty: DifficultyTier =
    levelId > 0
      ? getDifficultyForLevel(levelId)
      : isBonusVault
      ? bonusVaultIndex! <= 7
        ? 'Medium'
        : bonusVaultIndex! <= 14
        ? 'Hard'
        : 'Expert'
      : 'Medium';

  const baseSeed =
    customSeed ??
    hashString(
      isBonusVault
        ? `rubi_mine_bonus_vault_v2_${bonusVaultIndex}`
        : `rubi_mine_level_v2_${levelId}_ch_${chapterId}`
    );
  const rng = new SeededRng(baseSeed);

  // Determine grid size, pair count, and obstacle budget along the 1,000-level progression curve
  let rows = 5;
  let cols = 5;
  let targetPairs = 4;
  let obstacleBudget = 0;

  if (levelId >= 1 && levelId <= 5) {
    // Gentle onboarding levels
    rows = levelId <= 3 ? 4 : 5;
    cols = levelId <= 3 ? 4 : 5;
    targetPairs = levelId === 1 ? 2 : 3;
    obstacleBudget = levelId === 3 ? 1 : 0;
  } else if (levelId <= 100) {
    // Beginner (1..100)
    const phase = (levelId - 1) % 3;
    if (levelId <= 40) {
      rows = 5;
      cols = 5;
      targetPairs = rng.int(3, 4);
      obstacleBudget = rng.int(0, 2);
    } else if (levelId <= 75) {
      rows = phase === 0 ? 5 : 6;
      cols = 5;
      targetPairs = rng.int(4, 5);
      obstacleBudget = rng.int(1, 3);
    } else {
      rows = 6;
      cols = 6;
      targetPairs = rng.int(4, 5);
      obstacleBudget = rng.int(1, 3);
    }
  } else if (levelId <= 250) {
    // Easy (101..250)
    const wide = levelId % 4 === 0;
    rows = wide ? 5 : 6;
    cols = 6;
    targetPairs = rng.int(4, 5);
    obstacleBudget = rng.int(1, 4);
  } else if (levelId <= 450) {
    // Medium (251..450)
    const rect = levelId % 3 === 0;
    rows = rect ? 6 : 7;
    cols = levelId <= 340 ? 6 : 7;
    targetPairs = rng.int(5, 6);
    obstacleBudget = rng.int(2, 5);
  } else if (levelId <= 650) {
    // Hard (451..650)
    const rect = levelId % 3 === 0;
    rows = 7;
    cols = rect ? 8 : 7;
    targetPairs = rng.int(5, 7);
    obstacleBudget = rng.int(2, 6);
  } else if (levelId <= 850) {
    // Expert (651..850)
    const rect = levelId % 4 === 0;
    rows = 8;
    cols = rect ? 9 : 8;
    targetPairs = rng.int(6, 7);
    obstacleBudget = rng.int(3, 7);
  } else {
    // Master (851..1000)
    rows = 9;
    cols = 9;
    targetPairs = rng.int(7, 8);
    obstacleBudget = rng.int(4, 8);
  }

  // Daily, Weekly, and Bonus Vault overrides
  if (levelId === -1) {
    rows = 6;
    cols = 6;
    targetPairs = 5;
    obstacleBudget = 3;
  } else if (levelId === -2) {
    rows = 7;
    cols = 7;
    targetPairs = 6;
    obstacleBudget = 3;
  } else if (isBonusVault && bonusVaultIndex) {
    rows = bonusVaultIndex <= 8 ? 7 : 8;
    cols = rows;
    targetPairs = bonusVaultIndex <= 8 ? 6 : 7;
    obstacleBudget = rng.int(3, 5);
  }

  const chapterTheme = getChapterTheme(chapterId);
  const arch = chapterTheme.archetype;
  const isBossLevel = levelId >= 801 && levelInChapter === 10;

  // Mechanics progression (10-band curve + thematic chapter biome alignment across 100 chapters)
  const mechanics: LevelMechanic[] = [];
  const requireFullBoard = levelId > 3 || levelId < 0;
  if (requireFullBoard) mechanics.push('full_board');
  else mechanics.push('basic');

  const allowObstacles = obstacleBudget > 0;
  if (allowObstacles) mechanics.push('obstacles');

  const modCh = ((chapterId - 1) % 10) + 1; // 1..10 biome cadence
  const allowLocked =
    (levelId > 20 && (modCh === 3 || modCh === 9)) ||
    (levelId > 450 && levelInChapter % 4 === 0) ||
    isBonusVault;
  const allowPortals =
    (levelId > 35 && (modCh === 4 || modCh === 9 || modCh === 10)) ||
    (levelId > 650 && levelInChapter % 3 === 0) ||
    levelId === -2 ||
    isBonusVault;
  const allowBonus =
    (levelId > 40 && (modCh === 5 || modCh === 8 || levelInChapter === 7)) ||
    levelId < 0;
  const allowSequence =
    (levelId > 45 && (modCh === 5 || modCh === 9)) ||
    (levelId > 500 && levelInChapter % 5 === 0) ||
    (isBonusVault && (bonusVaultIndex ?? 0) >= 8);
  const allowOneWay =
    (levelId > 50 && (modCh === 6 || modCh === 1)) ||
    (levelId > 450 && levelInChapter % 3 === 1);
  const allowMoveLimit =
    (levelId > 120 && (modCh === 7 || levelInChapter === 9)) ||
    (levelId > 700 && levelInChapter % 4 === 2);
  const allowShifting =
    (levelId > 150 && (modCh === 8 || modCh === 4)) ||
    (levelId > 750 && levelInChapter % 5 === 3);
  const allowPrism =
    (levelId > 180 && (modCh === 10 || modCh === 2)) ||
    (isBonusVault && (bonusVaultIndex ?? 0) >= 5);
  const allowTimed =
    (levelId >= 250 && levelInChapter === 10) ||
    (levelId >= 650 && levelInChapter === 5);

  // New signature overhaul obstacles across the 10-band progression curve
  const isIceTheme = arch === 'glacier' || arch === 'diamond';
  const isFireTheme = arch === 'volcano' || arch === 'dragon' || arch === 'foundry';
  const isAncientTheme =
    arch === 'temple' ||
    arch === 'desert' ||
    arch === 'ruins' ||
    arch === 'palace';
  const isShadowOrStormTheme =
    arch === 'obsidian' || arch === 'shadow' || arch === 'cyber';
  const isCrystalOrCosmicTheme =
    arch === 'cavern' || arch === 'cosmos' || arch === 'apex' || arch === 'sky';

  // 1. Spiral Frozen Gem: debuts in Ch 4 (Frozen Kingdom, Lv 31-40), then ice/route/combo/boss bands
  const allowSpiralFrozen =
    (chapterId === 4 && levelInChapter >= 1) ||
    (levelId >= 60 && isIceTheme && levelInChapter % 2 === 1) ||
    (levelId >= 201 && levelId <= 300 && levelInChapter % 4 === 1) ||
    (levelId >= 401 && levelId <= 500 && (isIceTheme || levelInChapter === 4)) ||
    (levelId >= 501 && levelInChapter % 3 === 1) ||
    isBossLevel ||
    (isBonusVault && (bonusVaultIndex ?? 0) % 3 === 1) ||
    levelId === -1;

  // 2. Chain Lock + Chain Cutter: debuts in Lv 51-100 (Ch 6 Storm Peaks), then shadow/volcanic/combo/boss bands
  const allowChainLock =
    (chapterId === 6 && levelInChapter >= 1) ||
    (levelId >= 61 && levelId <= 100 && levelInChapter % 3 === 0) ||
    (levelId >= 101 && levelId <= 200 && (isFireTheme || isShadowOrStormTheme || levelInChapter % 4 === 2)) ||
    (levelId >= 201 && levelId <= 400 && levelInChapter % 3 === 2) ||
    (levelId >= 401 && (isShadowOrStormTheme || isFireTheme || levelInChapter % 3 === 0)) ||
    isBossLevel ||
    (isBonusVault && (bonusVaultIndex ?? 0) % 3 === 2) ||
    levelId === -2;

  // 3. Lava Block: debuts in Ch 11 (Lava Kingdom, Lv 101-110), then fire/combo/advanced bands
  const allowLavaBlock =
    (chapterId === 11 && levelInChapter >= 1) ||
    (levelId >= 111 && isFireTheme && levelInChapter % 2 === 0) ||
    (levelId >= 151 && levelId <= 300 && levelInChapter % 5 === 2) ||
    (levelId >= 401 && (isFireTheme || levelInChapter % 4 === 3)) ||
    (levelId >= 601 && levelInChapter % 3 === 2) ||
    (isBossLevel && chapterId % 2 === 1);

  // 4. Magic Key + Key Door: debuts in Lv 46-50 (Ch 5), then ancient/route/combo bands
  const allowMagicKey =
    (chapterId === 5 && levelInChapter >= 6) ||
    (levelId >= 71 && isAncientTheme && levelInChapter % 2 === 1) ||
    (levelId >= 201 && levelId <= 400 && levelInChapter % 4 === 3) ||
    (levelId >= 401 && (isAncientTheme || levelInChapter % 5 === 4)) ||
    (levelId >= 701 && levelInChapter % 3 === 1) ||
    (isBossLevel && chapterId % 2 === 0);

  // 5. Crystal Cage (multi-seal requiring 2 earlier pairs): debuts in Lv 301-400 (multi-stage band)
  const allowCrystalCage =
    (levelId >= 301 && levelId <= 400 && levelInChapter % 3 === 0) ||
    (levelId >= 401 && isCrystalOrCosmicTheme && levelInChapter % 2 === 0) ||
    (levelId >= 501 && levelInChapter % 4 === 0) ||
    (levelId >= 801 && levelInChapter >= 8);

  // 6. Treasure Chest (bonus coins when opened along route): sprinkled cleanly from Ch 3 onward
  const allowTreasureChest =
    (levelId >= 25 && (levelInChapter === 5 || levelInChapter === 10)) ||
    (levelId >= 101 && isAncientTheme && levelInChapter === 3) ||
    (isBonusVault && (bonusVaultIndex ?? 0) % 2 === 0);

  // Build Hamiltonian path
  const hamPath = buildHamiltonianPath(rows, cols, rng);

  // Carve obstacles from ends of Hamiltonian path so remaining cells stay a connected Hamiltonian path
  const maxSafeObstacles = Math.max(0, hamPath.length - targetPairs * 3 - 4);
  const safeObstacles = Math.min(obstacleBudget, maxSafeObstacles);
  const startSkip = safeObstacles > 0 ? rng.int(0, safeObstacles) : 0;
  const endSkip = safeObstacles - startSkip;
  const obstacles: GridCoord[] = [
    ...hamPath.slice(0, startSkip),
    ...hamPath.slice(hamPath.length - endSkip),
  ];
  const walkablePath = hamPath.slice(startSkip, hamPath.length - endSkip);

  // Portal bridge segment merging
  const portalBridgeMode = allowPortals && walkablePath.length >= 20 && targetPairs >= 3;
  const rawSegmentCount = portalBridgeMode ? targetPairs + 1 : targetPairs;
  let segments = splitIntoSegments(walkablePath, rawSegmentCount, 3, rng);

  const portals: PortalPair[] = [];
  if (portalBridgeMode && segments.length >= 4) {
    const segA = segments[0];
    const segMid = segments[1];
    const segB = segments[2];
    const pA = segA[segA.length - 1];
    const pB = segB[0];

    if (manhattan(pA, pB) >= 2 && segA.length >= 2 && segB.length >= 2) {
      const merged = [...segA, ...segB];
      segments = [merged, segMid, ...segments.slice(3)];
      portals.push({
        id: 'portal_1',
        a: pA,
        b: pB,
        color: PORTAL_COLORS[0],
      });
      mechanics.push('portals');
    }
  }

  // Assign colors (ensure 'ruby' is available for iconic Frozen Ruby targets when Spiral Frozen is active)
  const palette = rng.shuffle(ALL_COLORS);
  const pairs: CrystalPair[] = [];
  const solutionPaths: Record<string, GridCoord[]> = {};

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const pairId = `pair_${i + 1}`;
    const color = palette[i % palette.length];
    const pair: CrystalPair = {
      id: pairId,
      color,
      start: seg[0],
      end: seg[seg.length - 1],
    };
    if (allowSequence && i < 2) {
      pair.sequenceOrder = i + 1;
    }
    pairs.push(pair);
    solutionPaths[pairId] = seg;
  }

  if (allowSequence && pairs.length >= 2) {
    mechanics.push('sequence');
  }

  const occupiedSpecialKeys = new Set<string>();
  for (const p of portals) {
    occupiedSpecialKeys.add(coordKey(p.a));
    occupiedSpecialKeys.add(coordKey(p.b));
  }

  // Locked Tiles: place on internal cell of segment 1 (unlocked by pair_1)
  const lockedTiles: LockedTile[] = [];
  if (allowLocked && segments.length >= 2) {
    const seg2 = segments[1];
    for (let idx = 1; idx < seg2.length - 1; idx++) {
      const cell = seg2[idx];
      const key = coordKey(cell);
      if (!occupiedSpecialKeys.has(key)) {
        lockedTiles.push({
          coord: cell,
          unlockedByPairId: pairs[0].id,
        });
        occupiedSpecialKeys.add(key);
        mechanics.push('locked_tiles');
        break;
      }
    }
  }

  // Shifting Obstacles: open when pair_1 is complete
  const shiftingObstacles: ShiftingObstacle[] = [];
  if (allowShifting && segments.length >= 3) {
    const targetSegIdx = 1;
    const seg = segments[targetSegIdx];
    for (let idx = 1; idx < seg.length - 1; idx++) {
      const cell = seg[idx];
      const key = coordKey(cell);
      if (!occupiedSpecialKeys.has(key)) {
        shiftingObstacles.push({
          coord: cell,
          activeOnParity: 0,
        });
        occupiedSpecialKeys.add(key);
        mechanics.push('shifting_gates');
        break;
      }
    }
  }

  // One-Way Tiles: align strictly with solution step direction
  const oneWayTiles: OneWayTile[] = [];
  if (allowOneWay) {
    let added = 0;
    const maxArrows = levelId >= 450 ? 2 : 1;
    for (let sIdx = 0; sIdx < segments.length && added < maxArrows; sIdx++) {
      const seg = segments[sIdx];
      for (let i = 1; i < seg.length - 1 && added < maxArrows; i++) {
        const prev = seg[i - 1];
        const curr = seg[i];
        const dir = getDirectionBetween(prev, curr);
        const key = coordKey(curr);
        if (dir && !occupiedSpecialKeys.has(key)) {
          oneWayTiles.push({ coord: curr, direction: dir });
          occupiedSpecialKeys.add(key);
          added++;
          break;
        }
      }
    }
    if (oneWayTiles.length > 0) mechanics.push('one_way');
  }

  // Hidden Bonus Crystals
  const bonusCrystals: GridCoord[] = [];
  if (allowBonus && segments.length >= 2) {
    const seg = segments[segments.length - 1];
    for (let i = 1; i < seg.length - 1; i++) {
      const c = seg[i];
      const key = coordKey(c);
      if (!occupiedSpecialKeys.has(key)) {
        bonusCrystals.push(c);
        occupiedSpecialKeys.add(key);
        mechanics.push('bonus_crystal');
        break;
      }
    }
  }

  // Prism Switch Nodes
  const prismSwitches: GridCoord[] = [];
  if (allowPrism && segments.length >= 2) {
    const seg = segments[0];
    for (let i = 1; i < seg.length - 1; i++) {
      const c = seg[i];
      const key = coordKey(c);
      if (!occupiedSpecialKeys.has(key)) {
        prismSwitches.push(c);
        occupiedSpecialKeys.add(key);
        mechanics.push('prism_switch');
        break;
      }
    }
  }

  // Track pairs locked by pair-level mechanisms (strict DAG: activators always have index < targetIdx)
  // Avoid double-locking segment 1 if it already carries a lockedTile or shiftingObstacle when >= 3 segments exist
  const lockedTargetPairIndices = new Set<number>();
  if (segments.length >= 3 && (lockedTiles.length > 0 || shiftingObstacles.length > 0)) {
    lockedTargetPairIndices.add(1);
  }

  // Helper: Chebyshev distance <= 1 (8-neighborhood surrounding a frozen gem)
  const isSurrounding = (a: GridCoord, b: GridCoord): boolean =>
    Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col)) <= 1;

  // 1. SPIRAL FROZEN GEM
  const spiralFrozenGems: SpiralFrozenGem[] = [];
  if (allowSpiralFrozen && segments.length >= 2) {
    let bestChoice: {
      targetIdx: number;
      actIdx: number;
      frozenCoord: GridCoord;
      route: GridCoord[];
      score: number;
    } | null = null;

    for (let targetIdx = 1; targetIdx < segments.length; targetIdx++) {
      if (lockedTargetPairIndices.has(targetIdx)) continue;
      const targetPair = pairs[targetIdx];
      const endpoints = [targetPair.start, targetPair.end];

      for (let actIdx = 0; actIdx < targetIdx; actIdx++) {
        const actSeg = segments[actIdx];
        if (actSeg.length < 3) continue;

        for (const ep of endpoints) {
          // Find cells of activator solution path surrounding this endpoint in exact path order
          const nearIndices: number[] = [];
          for (let k = 0; k < actSeg.length; k++) {
            if (isSurrounding(actSeg[k], ep)) {
              nearIndices.push(k);
            }
          }
          if (nearIndices.length === 0) continue;

          // Build a 3-to-4 step ordered spiral route around the frozen gem
          let routeIndices = [...nearIndices];
          if (routeIndices.length < 3) {
            const first = routeIndices[0];
            const last = routeIndices[routeIndices.length - 1];
            if (first > 0) routeIndices.unshift(first - 1);
            if (routeIndices.length < 3 && last < actSeg.length - 1) routeIndices.push(last + 1);
            if (routeIndices.length < 3 && routeIndices[0] > 0) routeIndices.unshift(routeIndices[0] - 1);
          }
          // Dedupe & cap at 4 waypoints while preserving strict path order
          routeIndices = Array.from(new Set(routeIndices)).sort((a, b) => a - b);
          if (routeIndices.length > 4) {
            routeIndices = routeIndices.slice(0, 4);
          }
          if (routeIndices.length < 2) continue;

          const route = routeIndices.map((idx) => actSeg[idx]);
          // Prefer ruby pair as the iconic Frozen Ruby + more surrounding cells + unlocked activator (index 0)
          const rubyBonus = targetPair.color === 'ruby' ? 3 : 0;
          const actBonus = actIdx === 0 ? 2 : 0;
          const score = nearIndices.length * 4 + route.length + rubyBonus + actBonus;

          if (!bestChoice || score > bestChoice.score) {
            bestChoice = {
              targetIdx,
              actIdx,
              frozenCoord: ep,
              route,
              score,
            };
          }
        }
      }
    }

    if (bestChoice) {
      spiralFrozenGems.push({
        id: 'spiral_1',
        targetPairId: pairs[bestChoice.targetIdx].id,
        frozenCoord: bestChoice.frozenCoord,
        activatorPairId: pairs[bestChoice.actIdx].id,
        requiredRoute: bestChoice.route,
      });
      lockedTargetPairIndices.add(bestChoice.targetIdx);
      mechanics.push('spiral_frozen');
    }
  }

  // 2. CHAIN LOCK + CHAIN CUTTER
  const chainLocks: ChainLock[] = [];
  if (allowChainLock && segments.length >= 2) {
    let placed = false;
    // Prefer locking a later pair (>= 2 if available, else 1) not already pair-locked
    const candidateTargets: number[] = [];
    for (let t = segments.length - 1; t >= 1; t--) {
      if (!lockedTargetPairIndices.has(t)) candidateTargets.push(t);
    }

    for (const targetIdx of candidateTargets) {
      for (let actIdx = 0; actIdx < targetIdx && !placed; actIdx++) {
        const actSeg = segments[actIdx];
        if (actSeg.length < 3) continue;
        for (let k = 1; k < actSeg.length - 1; k++) {
          const cutterCoord = actSeg[k];
          const cKey = coordKey(cutterCoord);
          if (occupiedSpecialKeys.has(cKey)) continue;

          const requiredRoute: GridCoord[] = [actSeg[k - 1], cutterCoord];
          if (k + 1 < actSeg.length - 1) {
            requiredRoute.push(actSeg[k + 1]);
          }

          chainLocks.push({
            id: 'chain_1',
            targetPairId: pairs[targetIdx].id,
            lockedCoord: pairs[targetIdx].start,
            cutterCoord,
            activatorPairId: pairs[actIdx].id,
            requiredRoute,
          });
          occupiedSpecialKeys.add(cKey);
          lockedTargetPairIndices.add(targetIdx);
          mechanics.push('chain_lock');
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  // 3. LAVA BLOCK (cooled by completing an earlier pair)
  const lavaBlocks: LavaBlock[] = [];
  if (allowLavaBlock && segments.length >= 2) {
    for (let targetIdx = 1; targetIdx < segments.length; targetIdx++) {
      const seg = segments[targetIdx];
      let found = false;
      for (let k = 1; k < seg.length - 1; k++) {
        const cell = seg[k];
        const key = coordKey(cell);
        if (!occupiedSpecialKeys.has(key)) {
          lavaBlocks.push({
            id: 'lava_1',
            coord: cell,
            cooledByPairId: pairs[0].id,
          });
          occupiedSpecialKeys.add(key);
          mechanics.push('lava_block');
          found = true;
          break;
        }
      }
      if (found) break;
    }
  }

  // 4. MAGIC KEY + KEY DOOR
  const magicKeyGates: MagicKeyGate[] = [];
  if (allowMagicKey && segments.length >= 2) {
    let keyCoord: GridCoord | null = null;
    const keyPairIdx = 0;
    const keySeg = segments[keyPairIdx];
    for (let k = 1; k < keySeg.length - 1; k++) {
      const c = keySeg[k];
      if (!occupiedSpecialKeys.has(coordKey(c))) {
        keyCoord = c;
        break;
      }
    }

    if (keyCoord) {
      let doorCoord: GridCoord | null = null;
      for (let dIdx = segments.length - 1; dIdx >= 1 && !doorCoord; dIdx--) {
        const dSeg = segments[dIdx];
        for (let k = 1; k < dSeg.length - 1; k++) {
          const c = dSeg[k];
          if (!occupiedSpecialKeys.has(coordKey(c))) {
            doorCoord = c;
            break;
          }
        }
      }
      if (doorCoord) {
        magicKeyGates.push({
          id: 'key_1',
          keyCoord,
          doorCoord,
          keyPairId: pairs[keyPairIdx].id,
        });
        occupiedSpecialKeys.add(coordKey(keyCoord));
        occupiedSpecialKeys.add(coordKey(doorCoord));
        mechanics.push('magic_key');
      }
    }
  }

  // 5. CRYSTAL CAGE (multi-seal cage requiring 2 earlier pairs)
  const crystalCages: CrystalCage[] = [];
  if (allowCrystalCage && segments.length >= 4) {
    for (let targetIdx = segments.length - 1; targetIdx >= 2; targetIdx--) {
      if (lockedTargetPairIndices.has(targetIdx)) continue;
      crystalCages.push({
        id: 'cage_1',
        targetPairId: pairs[targetIdx].id,
        cagedCoord: pairs[targetIdx].start,
        requiredPairIds: [pairs[0].id, pairs[1].id],
      });
      lockedTargetPairIndices.add(targetIdx);
      mechanics.push('crystal_cage');
      break;
    }
  }

  // 6. TREASURE CHEST (opens when its pair connects through the chest, awarding bonus coins)
  const treasureChests: TreasureChest[] = [];
  if (allowTreasureChest && segments.length >= 2) {
    for (let sIdx = segments.length - 1; sIdx >= 0; sIdx--) {
      const seg = segments[sIdx];
      let placed = false;
      for (let k = 1; k < seg.length - 1; k++) {
        const c = seg[k];
        const key = coordKey(c);
        if (!occupiedSpecialKeys.has(key)) {
          treasureChests.push({
            id: 'chest_1',
            coord: c,
            requiredPairId: pairs[sIdx].id,
            bonusCoins: 10,
          });
          occupiedSpecialKeys.add(key);
          mechanics.push('treasure_chest');
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  const parMoves = pairs.length;
  let maxMoves: number | undefined;
  if (allowMoveLimit) {
    maxMoves = parMoves + (difficulty === 'Master' ? 2 : 3);
    mechanics.push('move_limit');
  }

  let timeLimitSec: number | undefined;
  if (allowTimed) {
    timeLimitSec = Math.max(50, rows * 11);
    mechanics.push('timed');
  }

  const titleIdx = (levelInChapter - 1) % LEVEL_TITLES_EN.length;
  const titleEn =
    levelId === -1
      ? 'Daily Crystal Trial'
      : levelId === -2
      ? 'Weekly Grand Nexus'
      : isBonusVault
      ? `Bonus Vault #${bonusVaultIndex}`
      : levelId <= 10
      ? LEVEL_TITLES_EN[titleIdx]
      : `${chapter.nameEn} ${levelInChapter}`;

  const titleTa =
    levelId === -1
      ? 'தினசரி படிகச் சவால்'
      : levelId === -2
      ? 'வாராந்திர மாபெரும் புதிர்'
      : isBonusVault
      ? `சிறப்புப் பெட்டகம் #${bonusVaultIndex}`
      : levelId <= 10
      ? LEVEL_TITLES_TA[titleIdx]
      : `${chapter.nameTa} ${levelInChapter}`;

  const level: LevelDefinition = {
    id: levelId,
    chapterId,
    levelInChapter,
    titleEn,
    titleTa,
    difficulty,
    rows,
    cols,
    pairs,
    obstacles,
    portals,
    oneWayTiles,
    lockedTiles,
    shiftingObstacles,
    bonusCrystals,
    prismSwitches,
    spiralFrozenGems,
    chainLocks,
    lavaBlocks,
    magicKeyGates,
    crystalCages,
    treasureChests,
    requireFullBoard,
    maxMoves,
    timeLimitSec,
    mechanics: Array.from(new Set(mechanics)),
    coinReward: isBonusVault ? REWARD_CONFIG.bonusVaultCoins : REWARD_CONFIG.levelCompleteCoins,
    threeStarBonus: REWARD_CONFIG.threeStarBonusCoins,
    parMoves,
    solutionPaths,
    isBonusVault,
    bonusVaultIndex,
  };

  // Deterministic solvability safety validation
  const check = validateLevelDefinition(level);
  if (!check.valid) {
    level.lockedTiles = [];
    level.shiftingObstacles = [];
    level.oneWayTiles = [];
    level.spiralFrozenGems = [];
    level.chainLocks = [];
    level.lavaBlocks = [];
    level.magicKeyGates = [];
    level.crystalCages = [];
    level.treasureChests = [];
    level.mechanics = level.mechanics.filter(
      (m) =>
        m !== 'locked_tiles' &&
        m !== 'shifting_gates' &&
        m !== 'one_way' &&
        m !== 'spiral_frozen' &&
        m !== 'chain_lock' &&
        m !== 'lava_block' &&
        m !== 'magic_key' &&
        m !== 'crystal_cage' &&
        m !== 'treasure_chest'
    );
  }

  return level;
}
