import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  DoorClosed,
  DoorOpen,
  Flame,
  Gem,
  KeyRound,
  Lock,
  LockOpen,
  Scissors,
  Snowflake,
  Sparkles,
  Triangle,
  Waves,
} from 'lucide-react';
import {
  canStartPair,
  coordKey,
  coordsEqual,
  getCompletedPairIds,
  getCrystalCageRemaining,
  getOrderedRouteProgress,
  getPairLockState,
  getPortalDestination,
  isCellLavaBlocked,
  isCellLocked,
  isCellMagicDoorLocked,
  isCellObstacle,
  isCellShiftingBlocked,
  isChainLockBroken,
  isMagicKeyCollected,
  isPairComplete,
  isSpiralFrozenUnlocked,
  isTreasureChestOpened,
  validateStep,
} from '../game/rules';
import {
  CompletionPhase,
  computeTileFusionDelta,
} from '../game/completionSequence';
import { getThemeForLevel } from '../game/chapterThemes';
import { BOARD_THEMES } from '../game/monetizationConfig';
import {
  BoardThemeId,
  ChapterThemeConfig,
  CrystalPair,
  GridCoord,
  LevelDefinition,
} from '../game/types';
import { CRYSTAL_THEMES, CrystalGemSvg } from './CrystalVisuals';
import { ThemedObstacleTile } from './ChapterEnvironment';
import { Translations } from '../services/i18n';
import { soundEngine } from '../services/audio';

interface PuzzleBoardProps {
  level: LevelDefinition;
  paths: Record<string, GridCoord[]>;
  hintPaths: Record<string, GridCoord[]>;
  t: Translations;
  activeTheme?: BoardThemeId;
  chapterTheme?: ChapterThemeConfig;
  disabled?: boolean;
  completionPhase?: CompletionPhase;
  onBoardMount?: (el: HTMLDivElement | null) => void;
  onPathsChange: (nextPaths: Record<string, GridCoord[]>, countMove: boolean, completedPairId?: string) => void;
  onFeedback: (msg: string, kind: 'info' | 'error' | 'bonus') => void;
}

interface BurstEffect {
  id: number;
  row: number;
  col: number;
  color: string;
  kind?: 'pair' | 'ice' | 'chain' | 'lava' | 'chest';
}

export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  level,
  paths,
  hintPaths,
  t,
  activeTheme = 'obsidian',
  chapterTheme: chapterThemeProp,
  disabled = false,
  completionPhase = 'idle',
  onBoardMount,
  onPathsChange,
  onFeedback,
}) => {
  const chapterTheme = useMemo(
    () => chapterThemeProp ?? getThemeForLevel(level.id, level.chapterId),
    [chapterThemeProp, level.id, level.chapterId]
  );

  const boardRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [draggingPairId, setDraggingPairId] = useState<string | null>(null);
  const [invalidCellKey, setInvalidCellKey] = useState<string | null>(null);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [cursorCell, setCursorCell] = useState<GridCoord | null>(null);
  const lastInvalidTimeRef = useRef(0);
  const movedDuringDragRef = useRef(false);
  const snapshotBeforeDragRef = useRef<Record<string, GridCoord[]> | null>(null);
  const pathsRef = useRef<Record<string, GridCoord[]>>(paths);
  pathsRef.current = paths;
  const draggingPairIdRef = useRef<string | null>(draggingPairId);
  draggingPairIdRef.current = draggingPairId;
  const activePointerIdRef = useRef<number | null>(null);
  const invalidTimerRef = useRef<number | null>(null);
  const burstTimersRef = useRef<Set<number>>(new Set());

  // Track previously unlocked special mechanisms so we fire shatter/cut/cool/chest effects once on transition
  const prevUnlockedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    onBoardMount?.(boardRef.current);
    return () => onBoardMount?.(null);
  }, [onBoardMount]);

  // Reset transient interaction state & timers when switching levels or unmounting
  useEffect(() => {
    setDraggingPairId(null);
    draggingPairIdRef.current = null;
    activePointerIdRef.current = null;
    setInvalidCellKey(null);
    setBursts([]);
    setCursorCell(null);
    movedDuringDragRef.current = false;
    snapshotBeforeDragRef.current = null;
    prevUnlockedRef.current = new Set();
    if (invalidTimerRef.current !== null) {
      window.clearTimeout(invalidTimerRef.current);
      invalidTimerRef.current = null;
    }
    for (const id of burstTimersRef.current) {
      window.clearTimeout(id);
    }
    burstTimersRef.current.clear();
  }, [level.id]);

  useEffect(() => {
    return () => {
      if (invalidTimerRef.current !== null) {
        window.clearTimeout(invalidTimerRef.current);
        invalidTimerRef.current = null;
      }
      for (const id of burstTimersRef.current) {
        window.clearTimeout(id);
      }
      burstTimersRef.current.clear();
    };
  }, []);

  const completedPairIds = useMemo(() => getCompletedPairIds(level, paths), [level, paths]);

  const spawnBurst = useCallback(
    (coord: GridCoord, color: string, kind: BurstEffect['kind'] = 'pair') => {
      const id = Date.now() + Math.random();
      setBursts((prev) => [...prev, { id, row: coord.row, col: coord.col, color, kind }]);
      const timer = window.setTimeout(() => {
        burstTimersRef.current.delete(timer);
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 620);
      burstTimersRef.current.add(timer);
    },
    []
  );

  // Detect mechanism state transitions (locked -> unlocked) and play tailored VFX + SFX + feedback
  useEffect(() => {
    const nextUnlocked = new Set<string>();

    for (const s of level.spiralFrozenGems ?? []) {
      const key = `spiral:${s.id}`;
      if (isSpiralFrozenUnlocked(s, level, paths)) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playIceBreak();
          spawnBurst(s.frozenCoord, '#7DD3FC', 'ice');
          onFeedback(t.spiralIceBroken, 'bonus');
        }
      }
    }

    for (const c of level.chainLocks ?? []) {
      const key = `chain:${c.id}`;
      if (isChainLockBroken(c, level, paths)) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playChainCut();
          spawnBurst(c.cutterCoord, '#FBBF24', 'chain');
          spawnBurst(c.lockedCoord, '#E2E8F0', 'chain');
          onFeedback(t.chainCutSuccess, 'bonus');
        }
      }
    }

    for (const l of level.lavaBlocks ?? []) {
      const key = `lava:${l.id}`;
      if (completedPairIds.has(l.cooledByPairId)) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playLavaCool();
          spawnBurst(l.coord, '#FB923C', 'lava');
          onFeedback(t.lavaCooled, 'bonus');
        }
      }
    }

    for (const k of level.magicKeyGates ?? []) {
      const key = `key:${k.id}`;
      if (isMagicKeyCollected(k, level, paths)) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playCoinCollect();
          spawnBurst(k.doorCoord, '#FDE047', 'chest');
          onFeedback(t.magicKeyCollected, 'bonus');
        }
      }
    }

    for (const cage of level.crystalCages ?? []) {
      const key = `cage:${cage.id}`;
      if (getCrystalCageRemaining(cage, completedPairIds) === 0) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playIceBreak();
          spawnBurst(cage.cagedCoord, '#C4B5FD', 'ice');
          onFeedback(t.crystalCageBroken, 'bonus');
        }
      }
    }

    for (const chest of level.treasureChests ?? []) {
      const key = `chest:${chest.id}`;
      if (isTreasureChestOpened(chest, level, paths)) {
        nextUnlocked.add(key);
        if (!prevUnlockedRef.current.has(key)) {
          soundEngine.playChestOpen();
          spawnBurst(chest.coord, '#F59E0B', 'chest');
          onFeedback(t.treasureChestOpened, 'bonus');
        }
      }
    }

    prevUnlockedRef.current = nextUnlocked;
  }, [completedPairIds, level, onFeedback, paths, spawnBurst, t]);

  const flashInvalid = useCallback(
    (coord: GridCoord, reason?: string) => {
      const now = Date.now();
      setInvalidCellKey(coordKey(coord));
      if (invalidTimerRef.current !== null) {
        window.clearTimeout(invalidTimerRef.current);
      }
      invalidTimerRef.current = window.setTimeout(() => {
        setInvalidCellKey(null);
        invalidTimerRef.current = null;
      }, 280);
      if (now - lastInvalidTimeRef.current > 350) {
        lastInvalidTimeRef.current = now;
        soundEngine.playInvalid();
        if (reason === 'obstacle') onFeedback(t.invalidMoveObstacle, 'error');
        else if (reason === 'locked') onFeedback(t.invalidMoveLocked, 'error');
        else if (reason === 'one_way') onFeedback(t.invalidMoveOneWay, 'error');
        else if (reason === 'occupied') onFeedback(t.invalidMoveCross, 'error');
        else if (reason === 'shifting_gate') onFeedback(t.invalidMoveGate, 'error');
        else if (reason === 'sequence') onFeedback(t.sequenceHint, 'error');
        else if (reason === 'spiral_frozen') onFeedback(t.invalidMoveSpiralFrozen, 'error');
        else if (reason === 'chain_locked') onFeedback(t.invalidMoveChainLocked, 'error');
        else if (reason === 'lava_blocked') onFeedback(t.invalidMoveLava, 'error');
        else if (reason === 'magic_key_locked') onFeedback(t.invalidMoveMagicKey, 'error');
        else if (reason === 'crystal_caged') onFeedback(t.invalidMoveCrystalCage, 'error');
      }
    },
    [onFeedback, t]
  );

  const getCellFromClientPoint = useCallback(
    (clientX: number, clientY: number): GridCoord | null => {
      const el = gridRef.current || boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const col = Math.floor(((clientX - rect.left) / rect.width) * level.cols);
      const row = Math.floor(((clientY - rect.top) / rect.height) * level.rows);
      if (row < 0 || row >= level.rows || col < 0 || col >= level.cols) return null;
      return { row, col };
    },
    [level.cols, level.rows]
  );

  const findPairAtEndpoint = useCallback(
    (coord: GridCoord): CrystalPair | undefined => {
      return level.pairs.find(
        (p) => coordsEqual(p.start, coord) || coordsEqual(p.end, coord)
      );
    },
    [level.pairs]
  );

  const findPairOwningPathCell = useCallback(
    (coord: GridCoord, livePaths: Record<string, GridCoord[]>): { pair: CrystalPair; index: number } | null => {
      for (const pair of level.pairs) {
        const p = livePaths[pair.id];
        if (!p) continue;
        const idx = p.findIndex((c) => coordsEqual(c, coord));
        if (idx !== -1) return { pair, index: idx };
      }
      return null;
    },
    [level.pairs]
  );

  const startOrResumeAtCell = useCallback(
    (cell: GridCoord): boolean => {
      const livePaths = pathsRef.current;
      const endpointPair = findPairAtEndpoint(cell);
      if (endpointPair) {
        const startCheck = canStartPair(level, endpointPair, livePaths);
        if (!startCheck.ok) {
          flashInvalid(cell, startCheck.reason || 'sequence');
          return false;
        }
        snapshotBeforeDragRef.current = livePaths;
        movedDuringDragRef.current = false;
        draggingPairIdRef.current = endpointPair.id;
        setDraggingPairId(endpointPair.id);
        setCursorCell(cell);
        soundEngine.playStep(0, chapterTheme.audioRootHz);
        const next = { ...livePaths, [endpointPair.id]: [cell] };
        pathsRef.current = next;
        onPathsChange(next, false);
        return true;
      }

      const existing = findPairOwningPathCell(cell, livePaths);
      if (existing) {
        const startCheck = canStartPair(level, existing.pair, livePaths);
        if (!startCheck.ok) {
          flashInvalid(cell, startCheck.reason || 'sequence');
          return false;
        }
        snapshotBeforeDragRef.current = livePaths;
        movedDuringDragRef.current = false;
        draggingPairIdRef.current = existing.pair.id;
        setDraggingPairId(existing.pair.id);
        setCursorCell(cell);
        soundEngine.playStep(existing.index, chapterTheme.audioRootHz);
        const trimmed = (livePaths[existing.pair.id] || []).slice(0, existing.index + 1);
        const next = { ...livePaths, [existing.pair.id]: trimmed };
        pathsRef.current = next;
        onPathsChange(next, false);
        return true;
      }
      return false;
    },
    [
      chapterTheme.audioRootHz,
      findPairAtEndpoint,
      findPairOwningPathCell,
      flashInvalid,
      level,
      onPathsChange,
    ]
  );

  const tryAdvanceToCell = useCallback(
    (pairId: string, target: GridCoord, currentPaths: Record<string, GridCoord[]>) => {
      const pair = level.pairs.find((p) => p.id === pairId);
      if (!pair) return;
      const curPath = currentPaths[pairId] || [];
      if (curPath.length === 0) return;

      const last = curPath[curPath.length - 1];
      if (coordsEqual(last, target)) return;

      // Backtrack 1 or 2 (across portal) cells smoothly without leaving orphaned portal pads
      if (curPath.length >= 2 && coordsEqual(curPath[curPath.length - 2], target)) {
        const portalPartner = getPortalDestination(level, target);
        const isUnwrappingPortalPair =
          portalPartner !== null && coordsEqual(portalPartner, last) && curPath.length >= 3;
        const trimmed = isUnwrappingPortalPair ? curPath.slice(0, -2) : curPath.slice(0, -1);
        movedDuringDragRef.current = true;
        soundEngine.playStep(trimmed.length, chapterTheme.audioRootHz);
        const nextPaths = { ...currentPaths, [pairId]: trimmed };
        pathsRef.current = nextPaths;
        onPathsChange(nextPaths, false);
        return;
      }
      if (curPath.length >= 3 && coordsEqual(curPath[curPath.length - 3], target)) {
        const trimmed = curPath.slice(0, -2);
        movedDuringDragRef.current = true;
        soundEngine.playStep(trimmed.length, chapterTheme.audioRootHz);
        const nextPaths = { ...currentPaths, [pairId]: trimmed };
        pathsRef.current = nextPaths;
        onPathsChange(nextPaths, false);
        return;
      }

      // Direct step validation
      const check = validateStep(level, pair, curPath, target, currentPaths);
      if (check.valid) {
        const appended = check.warpTo ? [...curPath, target, check.warpTo] : [...curPath, target];
        movedDuringDragRef.current = true;
        const nextPaths = { ...currentPaths, [pairId]: appended };
        pathsRef.current = nextPaths;

        const hitBonus =
          level.bonusCrystals.some((b) => coordsEqual(b, target)) ||
          Boolean(check.warpTo && level.bonusCrystals.some((b) => coordsEqual(b, check.warpTo!)));
        if (hitBonus) {
          onFeedback(t.bonusCrystalFound, 'bonus');
          soundEngine.playCoinCollect();
        }

        const nowComplete = isPairComplete(pair, appended);
        if (nowComplete) {
          soundEngine.playPairConnected();
          spawnBurst(target, CRYSTAL_THEMES[pair.color].hex);
          draggingPairIdRef.current = null;
          activePointerIdRef.current = null;
          setDraggingPairId(null);
          onPathsChange(nextPaths, true, pair.id);
        } else {
          soundEngine.playStep(appended.length, chapterTheme.audioRootHz);
          onPathsChange(nextPaths, false);
        }
        return;
      }

      // Corner-assist for rapid diagonal finger swipes
      const manhattanDist = Math.abs(last.row - target.row) + Math.abs(last.col - target.col);
      if (manhattanDist === 2 && last.row !== target.row && last.col !== target.col) {
        const bridgeCandidates: GridCoord[] = [
          { row: last.row, col: target.col },
          { row: target.row, col: last.col },
        ];
        for (const mid of bridgeCandidates) {
          const midCheck = validateStep(level, pair, curPath, mid, currentPaths);
          if (midCheck.valid && !midCheck.warpTo) {
            const midPath = [...curPath, mid];
            const finalCheck = validateStep(level, pair, midPath, target, currentPaths);
            if (finalCheck.valid) {
              const appended = finalCheck.warpTo
                ? [...midPath, target, finalCheck.warpTo]
                : [...midPath, target];
              movedDuringDragRef.current = true;
              const nextPaths = { ...currentPaths, [pairId]: appended };
              pathsRef.current = nextPaths;

              const hitBonus =
                level.bonusCrystals.some((b) => coordsEqual(b, mid) || coordsEqual(b, target)) ||
                Boolean(
                  finalCheck.warpTo &&
                    level.bonusCrystals.some((b) => coordsEqual(b, finalCheck.warpTo!))
                );
              if (hitBonus) {
                onFeedback(t.bonusCrystalFound, 'bonus');
                soundEngine.playCoinCollect();
              }

              const nowComplete = isPairComplete(pair, appended);
              if (nowComplete) {
                soundEngine.playPairConnected();
                spawnBurst(target, CRYSTAL_THEMES[pair.color].hex);
                draggingPairIdRef.current = null;
                activePointerIdRef.current = null;
                setDraggingPairId(null);
                onPathsChange(nextPaths, true, pair.id);
              } else {
                soundEngine.playStep(appended.length, chapterTheme.audioRootHz);
                onPathsChange(nextPaths, false);
              }
              return;
            }
          }
        }
      }

      if (check.reason && check.reason !== 'not_adjacent') {
        flashInvalid(target, check.reason);
      }
    },
    [
      chapterTheme.audioRootHz,
      flashInvalid,
      level,
      onFeedback,
      onPathsChange,
      spawnBurst,
      t.bonusCrystalFound,
    ]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;
    if (startOrResumeAtCell(cell)) {
      activePointerIdRef.current = e.pointerId;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const activePairId = draggingPairIdRef.current;
    if (disabled || !activePairId) return;
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }
    const cell = getCellFromClientPoint(e.clientX, e.clientY);
    if (!cell) return;
    setCursorCell(cell);
    tryAdvanceToCell(activePairId, cell, pathsRef.current);
  };

  const finishDrag = useCallback(
    (pointerId?: number) => {
      if (
        typeof pointerId === 'number' &&
        activePointerIdRef.current !== null &&
        activePointerIdRef.current !== pointerId
      ) {
        return;
      }
      const activePairId = draggingPairIdRef.current;
      if (!activePairId) {
        activePointerIdRef.current = null;
        return;
      }
      const livePaths = pathsRef.current;
      const curPath = livePaths[activePairId] || [];
      const pair = level.pairs.find((p) => p.id === activePairId);
      if (pair && movedDuringDragRef.current && !isPairComplete(pair, curPath)) {
        if (curPath.length > 1) {
          onPathsChange(livePaths, true);
        }
      }
      draggingPairIdRef.current = null;
      activePointerIdRef.current = null;
      setDraggingPairId(null);
      snapshotBeforeDragRef.current = null;
    },
    [level.pairs, onPathsChange]
  );

  useEffect(() => {
    const onGlobalUp = (e: PointerEvent) => finishDrag(e.pointerId);
    window.addEventListener('pointerup', onGlobalUp);
    window.addEventListener('pointercancel', onGlobalUp);
    return () => {
      window.removeEventListener('pointerup', onGlobalUp);
      window.removeEventListener('pointercancel', onGlobalUp);
    };
  }, [finishDrag]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const activeCell = cursorCell || level.pairs[0]?.start || { row: 0, col: 0 };
    let next: GridCoord | null = null;
    if (e.key === 'ArrowUp') next = { row: Math.max(0, activeCell.row - 1), col: activeCell.col };
    else if (e.key === 'ArrowDown')
      next = { row: Math.min(level.rows - 1, activeCell.row + 1), col: activeCell.col };
    else if (e.key === 'ArrowLeft')
      next = { row: activeCell.row, col: Math.max(0, activeCell.col - 1) };
    else if (e.key === 'ArrowRight')
      next = { row: activeCell.row, col: Math.min(level.cols - 1, activeCell.col + 1) };

    if (next) {
      e.preventDefault();
      setCursorCell(next);
      const activePairId = draggingPairIdRef.current;
      if (activePairId) {
        tryAdvanceToCell(activePairId, next, pathsRef.current);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (draggingPairIdRef.current) {
        finishDrag();
      } else {
        startOrResumeAtCell(activeCell);
      }
    }
  };

  // Precompute spiral waypoint badges & active progress for locked Spiral Frozen Gems
  const spiralWaypointMap = useMemo(() => {
    const map = new Map<
      string,
      { stepNum: number; lit: boolean; colorHex: string }
    >();
    for (const s of level.spiralFrozenGems ?? []) {
      if (isSpiralFrozenUnlocked(s, level, paths)) continue;
      const actPair = level.pairs.find((p) => p.id === s.activatorPairId);
      const actPath = paths[s.activatorPairId] || [];
      const progress = getOrderedRouteProgress(actPath, s.requiredRoute);
      const colorHex = actPair ? CRYSTAL_THEMES[actPair.color].hex : '#38BDF8';
      s.requiredRoute.forEach((coord, idx) => {
        map.set(coordKey(coord), {
          stepNum: idx + 1,
          lit: idx < progress,
          colorHex,
        });
      });
    }
    return map;
  }, [level, paths]);

  const toSvgPt = useCallback(
    (c: GridCoord) =>
      `${((c.col + 0.5) / level.cols) * 100},${((c.row + 0.5) / level.rows) * 100}`,
    [level.cols, level.rows]
  );

  // Build SVG path polylines (breaking cleanly on portal jumps)
  const buildSvgSegments = (path: GridCoord[]) => {
    const segments: string[] = [];
    if (path.length < 2) return segments;

    let current = [toSvgPt(path[0])];
    for (let i = 1; i < path.length; i++) {
      const prev = path[i - 1];
      const curr = path[i];
      const isAdj = Math.abs(prev.row - curr.row) + Math.abs(prev.col - curr.col) === 1;
      if (isAdj) {
        current.push(toSvgPt(curr));
      } else {
        if (current.length >= 2) segments.push(current.join(' '));
        current = [toSvgPt(curr)];
      }
    }
    if (current.length >= 2) segments.push(current.join(' '));
    return segments;
  };

  const boardSizePx =
    level.cols >= 9
      ? 'max-w-[460px]'
      : level.cols >= 8
      ? 'max-w-[440px]'
      : level.cols >= 7
      ? 'max-w-[420px]'
      : 'max-w-[390px]';
  const useStoreBoardOverride = activeTheme !== 'obsidian';
  const storeTheme = BOARD_THEMES[activeTheme] || BOARD_THEMES.obsidian;

  return (
    <div className="w-full flex flex-col items-center justify-center select-none">
      <div
        ref={boardRef}
        data-testid="puzzle-board"
        data-chapter-theme={chapterTheme.archetype}
        data-gem-shape={chapterTheme.gemShape}
        tabIndex={0}
        role="grid"
        aria-label={`${t.level} ${level.id} ${level.rows}x${level.cols}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
        style={{
          aspectRatio: `${level.cols} / ${level.rows}`,
          ...(useStoreBoardOverride
            ? {}
            : {
                backgroundColor: chapterTheme.palette.boardSurface,
                borderColor: chapterTheme.palette.boardBorder,
                boxShadow: `0 18px 48px rgba(0,0,0,0.68), inset 0 1px 0 ${chapterTheme.palette.frameTrim}44, 0 0 28px ${chapterTheme.palette.ambientGlow}`,
              }),
        }}
        className={`relative w-full ${boardSizePx} rounded-2xl p-2 border-2 ${
          useStoreBoardOverride
            ? `${storeTheme.boardBgClass} ${storeTheme.borderClass} shadow-[0_18px_48px_rgba(0,0,0,0.65)]`
            : ''
        } touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
      >
        {/* Inner grid cells */}
        <div
          ref={gridRef}
          className="relative w-full h-full grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${level.rows}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: level.rows * level.cols }).map((_, idx) => {
            const row = Math.floor(idx / level.cols);
            const col = idx % level.cols;
            const coord: GridCoord = { row, col };
            const key = coordKey(coord);

            const isObs = isCellObstacle(level, coord);
            const locked = isCellLocked(level, coord, completedPairIds);
            const lockDef = level.lockedTiles.find((l) => coordsEqual(l.coord, coord));
            const shiftingBlocked = isCellShiftingBlocked(level, coord, completedPairIds.size);
            const shiftingDef = level.shiftingObstacles.find((g) => coordsEqual(g.coord, coord));
            const portalDef = level.portals.find(
              (p) => coordsEqual(p.a, coord) || coordsEqual(p.b, coord)
            );
            const oneWayDef = level.oneWayTiles.find((o) => coordsEqual(o.coord, coord));
            const hasBonus = level.bonusCrystals.some((b) => coordsEqual(b, coord));
            const hasPrism = level.prismSwitches.some((p) => coordsEqual(p, coord));

            // New overhaul obstacles at this cell
            const lavaDef = (level.lavaBlocks ?? []).find((l) => coordsEqual(l.coord, coord));
            const lavaBlocked = lavaDef ? isCellLavaBlocked(level, coord, completedPairIds) : false;

            const keyGateAtKey = (level.magicKeyGates ?? []).find((k) => coordsEqual(k.keyCoord, coord));
            const keyCollected = keyGateAtKey ? isMagicKeyCollected(keyGateAtKey, level, paths) : false;

            const keyGateAtDoor = (level.magicKeyGates ?? []).find((k) => coordsEqual(k.doorCoord, coord));
            const doorLocked = keyGateAtDoor ? isCellMagicDoorLocked(level, coord, paths) : false;

            const chainCutterDef = (level.chainLocks ?? []).find((c) => coordsEqual(c.cutterCoord, coord));
            const chainCutterUsed = chainCutterDef
              ? isChainLockBroken(chainCutterDef, level, paths)
              : false;

            const chestDef = (level.treasureChests ?? []).find((tc) => coordsEqual(tc.coord, coord));
            const chestOpened = chestDef ? isTreasureChestOpened(chestDef, level, paths) : false;

            const spiralWaypoint = spiralWaypointMap.get(key);

            const endpointPair = findPairAtEndpoint(coord);
            const pairLock = endpointPair
              ? getPairLockState(level, endpointPair.id, paths)
              : { locked: false };
            const cageDef = endpointPair
              ? (level.crystalCages ?? []).find((cg) => cg.targetPairId === endpointPair.id)
              : undefined;
            const cageSeals = cageDef ? getCrystalCageRemaining(cageDef, completedPairIds) : 0;

            const isInvalid = invalidCellKey === key;
            const isCursor = cursorCell && coordsEqual(cursorCell, coord);

            // Check if covered by any path
            let owningColorHex: string | null = null;
            for (const pair of level.pairs) {
              const p = paths[pair.id];
              if (p && p.some((c) => coordsEqual(c, coord))) {
                owningColorHex = CRYSTAL_THEMES[pair.color].hex;
                break;
              }
            }

            const isFusing = completionPhase === 'fusion';
            const isPostFusion =
              completionPhase === 'blast' ||
              completionPhase === 'fly_coins' ||
              completionPhase === 'stars' ||
              completionPhase === 'panel';
            const fusion = isFusing
              ? computeTileFusionDelta(row, col, level.rows, level.cols)
              : null;

            const cellTransformStyle: React.CSSProperties = {};
            if (!isObs && !isInvalid && !useStoreBoardOverride) {
              cellTransformStyle.backgroundColor = chapterTheme.palette.boardCell;
              cellTransformStyle.borderColor = chapterTheme.palette.boardBorder;
            }
            if (owningColorHex && !isObs) {
              cellTransformStyle.backgroundColor = isFusing
                ? `${owningColorHex}44`
                : `${owningColorHex}24`;
              cellTransformStyle.borderColor = isFusing ? '#FDE68A' : `${owningColorHex}66`;
              if (isFusing) {
                cellTransformStyle.boxShadow = `0 0 18px ${owningColorHex}99`;
              }
            }
            if (isFusing && fusion && !isObs) {
              cellTransformStyle.transform = `translate3d(${fusion.deltaPercentX}%, ${fusion.deltaPercentY}%, 0) scale(0.28)`;
              cellTransformStyle.opacity = 0.08;
              cellTransformStyle.transition = `transform 720ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.round(
                fusion.distanceNorm * 140
              )}ms, opacity 700ms ease-in ${Math.round(fusion.distanceNorm * 140)}ms, box-shadow 240ms ease-out`;
              cellTransformStyle.willChange = 'transform, opacity';
            } else if (isPostFusion && !isObs) {
              cellTransformStyle.opacity = 0;
              cellTransformStyle.transform = 'scale(0.2)';
            }

            return (
              <div
                key={key}
                data-cell={key}
                className={`relative rounded-lg flex items-center justify-center transition-colors duration-150 border ${
                  isObs
                    ? 'bg-black/55 border-slate-800/80 shadow-inner'
                    : isInvalid
                    ? 'bg-rose-500/35 border-rose-400'
                    : locked || shiftingBlocked || doorLocked
                    ? 'bg-slate-900/90 border-amber-500/45'
                    : lavaBlocked
                    ? 'bg-orange-950/90 border-orange-500/65'
                    : useStoreBoardOverride
                    ? 'bg-[#181C30] border-slate-800/80'
                    : ''
                } ${isCursor ? 'ring-2 ring-amber-400/75' : ''}`}
                style={cellTransformStyle}
              >
                {/* Chapter-Themed Impassable Obstacle */}
                {isObs && (
                  <ThemedObstacleTile
                    styleId={chapterTheme.obstacleStyle}
                    primaryColor={chapterTheme.palette.obstaclePrimary}
                    edgeColor={chapterTheme.palette.obstacleEdge}
                  />
                )}

                {/* Spiral Frozen Gem Ordered Waypoint Badge (1 -> 2 -> 3) */}
                {spiralWaypoint && !isObs && (
                  <div
                    data-testid={`spiral-waypoint-${spiralWaypoint.stepNum}`}
                    className={`absolute top-0.5 right-0.5 z-20 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black pointer-events-none border transition-all ${
                      spiralWaypoint.lit
                        ? 'bg-cyan-400 text-slate-950 border-white scale-110 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
                        : 'bg-sky-950/90 text-sky-200 border-sky-400/75'
                    }`}
                  >
                    {spiralWaypoint.stepNum}
                  </div>
                )}

                {/* Locked Gate */}
                {lockDef && (
                  <div
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none ${
                      locked
                        ? 'bg-amber-950/50 border border-amber-500/40 text-amber-300'
                        : 'border border-emerald-500/30 text-emerald-400/60'
                    }`}
                  >
                    {locked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-3.5 h-3.5" />}
                  </div>
                )}

                {/* Shifting Tide Gate */}
                {shiftingDef && (
                  <div
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none ${
                      shiftingBlocked
                        ? 'bg-cyan-950/60 border border-cyan-400/50 text-cyan-300'
                        : 'border border-cyan-500/20 text-cyan-400/40'
                    }`}
                  >
                    <Waves className="w-4 h-4" />
                  </div>
                )}

                {/* Lava Block (molten when active -> cooled dark stone when unlocked) */}
                {lavaDef && (
                  <div
                    data-testid={`lava-block-${lavaBlocked ? 'hot' : 'cooled'}`}
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none transition-all ${
                      lavaBlocked
                        ? 'bg-gradient-to-br from-orange-600/75 via-red-700/80 to-amber-950/90 border border-orange-400/75 text-amber-200 shadow-[inset_0_0_12px_rgba(251,146,60,0.65)]'
                        : 'bg-slate-800/45 border border-slate-600/40 text-slate-400/55'
                    }`}
                  >
                    <Flame className={`w-4 h-4 ${lavaBlocked ? 'animate-pulse' : ''}`} />
                  </div>
                )}

                {/* Chain Cutter Blade Tile */}
                {chainCutterDef && !endpointPair && (
                  <div
                    data-testid={`chain-cutter-${chainCutterUsed ? 'used' : 'ready'}`}
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none transition-all ${
                      chainCutterUsed
                        ? 'bg-emerald-950/35 border border-emerald-500/35 text-emerald-300/60'
                        : 'bg-gradient-to-br from-slate-700/90 to-slate-900/95 border border-amber-300/75 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                    }`}
                  >
                    <Scissors className="w-4 h-4" />
                  </div>
                )}

                {/* Magic Key Tile */}
                {keyGateAtKey && !endpointPair && (
                  <div
                    data-testid={`magic-key-${keyCollected ? 'collected' : 'waiting'}`}
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none transition-all ${
                      keyCollected
                        ? 'border border-amber-400/25 text-amber-300/35'
                        : 'bg-amber-950/55 border border-amber-400/70 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                    }`}
                  >
                    <KeyRound className="w-4 h-4" />
                  </div>
                )}

                {/* Magic Key Vault Door Tile */}
                {keyGateAtDoor && !endpointPair && (
                  <div
                    data-testid={`magic-door-${doorLocked ? 'locked' : 'open'}`}
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none transition-all ${
                      doorLocked
                        ? 'bg-amber-950/65 border border-amber-400/65 text-amber-200'
                        : 'bg-emerald-950/25 border border-emerald-400/35 text-emerald-300/60'
                    }`}
                  >
                    {doorLocked ? (
                      <DoorClosed className="w-4 h-4" />
                    ) : (
                      <DoorOpen className="w-4 h-4" />
                    )}
                  </div>
                )}

                {/* Treasure Chest Tile */}
                {chestDef && !endpointPair && (
                  <div
                    data-testid={`treasure-chest-${chestOpened ? 'open' : 'closed'}`}
                    className={`absolute inset-1 rounded-md flex items-center justify-center pointer-events-none transition-all ${
                      chestOpened
                        ? 'bg-amber-500/20 border border-amber-300/60'
                        : 'bg-amber-950/55 border border-amber-500/55'
                    }`}
                  >
                    <svg viewBox="0 0 28 24" className="w-5 h-5" aria-hidden="true">
                      <rect
                        x="3"
                        y={chestOpened ? '10' : '8'}
                        width="22"
                        height={chestOpened ? '11' : '13'}
                        rx="2.5"
                        fill={chestOpened ? '#D97706' : '#92400E'}
                        stroke="#FCD34D"
                        strokeWidth="1.6"
                      />
                      <path
                        d={chestOpened ? 'M3 10 L7 3 L21 3 L25 10 Z' : 'M3 11 L25 11'}
                        fill={chestOpened ? '#F59E0B' : 'none'}
                        stroke="#FDE68A"
                        strokeWidth="1.6"
                      />
                      {chestOpened ? (
                        <circle cx="14" cy="11" r="3" fill="#FEF08A" />
                      ) : (
                        <rect x="12" y="10" width="4" height="5" rx="1" fill="#FDE047" />
                      )}
                    </svg>
                  </div>
                )}

                {/* Portal Ring */}
                {portalDef && (
                  <div
                    className="absolute inset-1 rounded-full border-2 border-dashed animate-pulse-glow pointer-events-none flex items-center justify-center"
                    style={{
                      borderColor: portalDef.color,
                      backgroundColor: `${portalDef.color}18`,
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" style={{ color: portalDef.color }} />
                  </div>
                )}

                {/* One-Way Arrow */}
                {oneWayDef && (
                  <div className="absolute inset-0 flex items-center justify-center text-violet-300/85 pointer-events-none">
                    {oneWayDef.direction === 'up' && <ArrowUp className="w-4 h-4" />}
                    {oneWayDef.direction === 'down' && <ArrowDown className="w-4 h-4" />}
                    {oneWayDef.direction === 'left' && <ArrowLeft className="w-4 h-4" />}
                    {oneWayDef.direction === 'right' && <ArrowRight className="w-4 h-4" />}
                  </div>
                )}

                {/* Hidden Bonus Crystal */}
                {hasBonus && !endpointPair && (
                  <div className="pointer-events-none flex items-center justify-center text-amber-300">
                    <Gem className="w-4 h-4 drop-shadow-[0_0_6px_rgba(251,191,36,0.7)]" />
                  </div>
                )}

                {/* Prism Switch Relay */}
                {hasPrism && !endpointPair && (
                  <div className="pointer-events-none flex items-center justify-center text-pink-300">
                    <Triangle className="w-4 h-4 drop-shadow-[0_0_6px_rgba(244,114,182,0.7)]" />
                  </div>
                )}

                {/* Crystal Pair Endpoint with chapter-themed 3D shape, material & lock overlay */}
                {endpointPair && (
                  <>
                    <CrystalGemSvg
                      color={endpointPair.color}
                      connected={completedPairIds.has(endpointPair.id)}
                      sequenceOrder={endpointPair.sequenceOrder}
                      shape={chapterTheme.gemShape}
                      material={chapterTheme.gemMaterial}
                      lockState={pairLock.locked ? pairLock.reason ?? null : null}
                      cageSealsRemaining={cageSeals}
                    />
                    {pairLock.locked && pairLock.reason === 'spiral_frozen' && (
                      <div
                        data-testid="spiral-frozen-badge"
                        className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-md pointer-events-none"
                      >
                        <Snowflake className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* SVG Path Tubes & Obstacle Tether Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] pointer-events-none"
          aria-hidden="true"
        >
          {/* Spiral Frozen Gem dashed spiral guide connecting required waypoints */}
          {(level.spiralFrozenGems ?? []).map((s) => {
            if (isSpiralFrozenUnlocked(s, level, paths) || s.requiredRoute.length < 2) return null;
            const pts = s.requiredRoute.map(toSvgPt).join(' ');
            return (
              <polyline
                key={`spiral-guide-${s.id}`}
                points={pts}
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="1.6"
                strokeDasharray="2.2 2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.72"
              />
            );
          })}

          {/* Chain Lock subtle metallic tether linking Chain Cutter to Chained Gem */}
          {(level.chainLocks ?? []).map((c) => {
            if (isChainLockBroken(c, level, paths)) return null;
            const p1 = toSvgPt(c.cutterCoord);
            const p2 = toSvgPt(c.lockedCoord);
            return (
              <polyline
                key={`chain-tether-${c.id}`}
                points={`${p1} ${p2}`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.2"
                strokeDasharray="1.8 2.2"
                opacity="0.48"
              />
            );
          })}

          {/* Hint paths underneath active paths */}
          {Object.entries(hintPaths).map(([pairId, hPath]) => {
            const pair = level.pairs.find((p) => p.id === pairId);
            if (!pair) return null;
            const colorHex = CRYSTAL_THEMES[pair.color].hex;
            const segs = buildSvgSegments(hPath);
            return segs.map((pts, idx) => (
              <polyline
                key={`hint-${pairId}-${idx}`}
                points={pts}
                fill="none"
                stroke={colorHex}
                strokeWidth="3.2"
                strokeDasharray="2.5 2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.75"
              />
            ));
          })}

          {/* Player drawn paths (intensify & fade smoothly into central crystal during fusion) */}
          {Object.entries(paths).map(([pairId, path]) => {
            const pair = level.pairs.find((p) => p.id === pairId);
            if (!pair || path.length < 2) return null;
            const theme = CRYSTAL_THEMES[pair.color];
            const segs = buildSvgSegments(path);
            const complete = completedPairIds.has(pairId);
            const isFusing = completionPhase === 'fusion';
            const isHiddenPostFusion =
              completionPhase === 'blast' ||
              completionPhase === 'fly_coins' ||
              completionPhase === 'stars' ||
              completionPhase === 'panel';

            return segs.map((pts, idx) => (
              <g
                key={`path-${pairId}-${idx}`}
                style={{
                  opacity: isHiddenPostFusion ? 0 : isFusing ? 0.95 : 1,
                  transition: isFusing ? 'opacity 680ms ease-in 120ms' : undefined,
                }}
              >
                <polyline
                  points={pts}
                  fill="none"
                  stroke={isFusing ? chapterTheme.palette.accentSoft : theme.hex}
                  strokeWidth={isFusing ? '7.2' : complete ? '5.4' : '4.6'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isFusing ? '0.68' : complete ? '0.45' : '0.32'}
                />
                <polyline
                  points={pts}
                  fill="none"
                  stroke={complete ? theme.light : theme.hex}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ));
          })}
        </svg>

        {/* Stage 2 & 3: Chapter-Tinted Core Afterglow while Blast & Coin Flight stream upward */}
        {(completionPhase === 'blast' || completionPhase === 'fly_coins') && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none flex items-center justify-center rounded-2xl transition-opacity duration-500 ${
              completionPhase === 'blast' ? 'opacity-85' : 'opacity-45'
            }`}
          >
            <div
              className="w-48 h-48 sm:w-56 sm:h-56 rounded-full blur-xl animate-pulse"
              style={{
                background: `radial-gradient(circle, ${chapterTheme.palette.accent}66 0%, ${chapterTheme.palette.ambientGlow} 50%, transparent 75%)`,
              }}
            />
          </div>
        )}

        {/* Stage 1 & 2: Chapter-Themed Central Fused Giant Crystal */}
        {completionPhase === 'fusion' && (
          <div
            data-testid="ruby-fusion-stage"
            className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden rounded-2xl"
          >
            <div
              className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full blur-md animate-pulse-glow"
              style={{
                background: `radial-gradient(circle, ${chapterTheme.palette.accent}70 0%, ${chapterTheme.palette.ambientGlow} 52%, transparent 74%)`,
              }}
            />
            <div
              className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border-2 animate-ping"
              style={{ borderColor: `${chapterTheme.palette.frameTrim}AA` }}
            />
            <div className="relative animate-rubi-crystal-in w-28 h-28 sm:w-32 sm:h-32">
              <CrystalGemSvg
                color="ruby"
                connected
                shape={chapterTheme.gemShape}
                material={chapterTheme.gemMaterial}
                sizeClass="w-full h-full"
              />
            </div>
          </div>
        )}

        {/* Connection & Obstacle Shatter Bursts */}
        {bursts.map((b) => (
          <div
            key={b.id}
            className={`absolute pointer-events-none rounded-full ${
              b.kind === 'ice' || b.kind === 'chain' ? 'animate-obstacle-shatter' : 'animate-ping'
            }`}
            style={{
              width: `${100 / level.cols}%`,
              height: `${100 / level.rows}%`,
              left: `${(b.col / level.cols) * 100}%`,
              top: `${(b.row / level.rows) * 100}%`,
              backgroundColor: `${b.color}66`,
              boxShadow: `0 0 16px ${b.color}`,
            }}
          />
        ))}
      </div>
    </div>
  );
};
