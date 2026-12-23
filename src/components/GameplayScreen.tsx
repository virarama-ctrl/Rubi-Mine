import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Eraser,
  Eye,
  Lightbulb,
  Pause,
  RotateCcw,
  Tv,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAPTERS } from '../game/chapters';
import { getChapterTheme, getThemeForLevel } from '../game/chapterThemes';
import { CompletionPhase } from '../game/completionSequence';
import {
  CoinSpendFeatureId,
  hasClaimedTripleReward,
} from '../game/monetizationConfig';
import { computeLevelCompletionReward } from '../game/progression';
import {
  calculateStars,
  canStartPair,
  ECONOMY_CONFIG,
  evaluateLevelCompletion,
  getCompletedPairIds,
  isPairComplete,
} from '../game/rules';
import {
  GridCoord,
  Language,
  LevelDefinition,
  PlayerSaveData,
  RewardedAdTrack,
  ValidationPopupRequest,
} from '../game/types';
import { analytics } from '../services/analytics';
import { soundEngine } from '../services/audio';
import { Translations } from '../services/i18n';
import { ChapterEntranceBanner, ChapterEnvironmentBackdrop } from './ChapterEnvironment';
import { GameOverModal, PauseModal } from './GameModals';
import { RubiCoinIcon } from './LogoEmblem';
import { PuzzleBoard } from './PuzzleBoard';
import { VictoryCelebration } from './VictoryCelebration';

interface GameplayScreenProps {
  t: Translations;
  language: Language;
  level: LevelDefinition;
  save: PlayerSaveData;
  todayKey: string;
  weekKey: string;
  hasNextLevel: boolean;
  previewAutoWin?: boolean;
  onSpendCoinsOrBooster: (
    booster: 'hint' | 'undo' | 'shuffle' | 'extraMoves',
    coinCost: number,
    reason: string
  ) => boolean;
  onLevelComplete: (
    stars: 1 | 2 | 3,
    movesUsed: number,
    bonusCrystalCoins: number,
    runId?: string
  ) => void;
  onWatchRewardedAd: (track: RewardedAdTrack, onGranted?: () => void) => void;
  onRequestTripleCoins: (
    levelId: number,
    normalRewardCoins: number,
    onGranted: (bonusCoins: number) => void
  ) => void;
  onRequestAdUnlockedAction: (params: {
    featureId: CoinSpendFeatureId;
    featureName: string;
    coinCost: number;
    reason: string;
    onExecute: () => void;
  }) => void;
  onNotifyPopup: (req: ValidationPopupRequest) => void;
  onNextLevel: () => void;
  onBackToMap: () => void;
  onBackToMenu: () => void;
  onToggleSound: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  t,
  language,
  level,
  save,
  todayKey,
  weekKey,
  hasNextLevel,
  previewAutoWin = false,
  onSpendCoinsOrBooster,
  onLevelComplete,
  onWatchRewardedAd,
  onRequestTripleCoins,
  onRequestAdUnlockedAction,
  onNotifyPopup,
  onNextLevel,
  onBackToMap,
  onBackToMenu,
  onToggleSound,
}) => {
  const [paths, setPaths] = useState<Record<string, GridCoord[]>>({});
  const [history, setHistory] = useState<Record<string, GridCoord[]>[]>([]);
  const [hintPaths, setHintPaths] = useState<Record<string, GridCoord[]>>({});
  const [moves, setMoves] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const hintsUsedRef = useRef(0);
  const pathsRef = useRef<Record<string, GridCoord[]>>({});
  pathsRef.current = paths;
  const hintPathsRef = useRef<Record<string, GridCoord[]>>({});
  hintPathsRef.current = hintPaths;
  const [extraMovesAdded, setExtraMovesAdded] = useState(0);
  const [paused, setPaused] = useState(false);
  const [victoryData, setVictoryData] = useState<{
    stars: 1 | 2 | 3;
    moves: number;
    bestMoves: number;
    startingCoins: number;
    coinsEarned: number;
    bonusCoins: number;
  } | null>(null);
  const [tripleBonusGranted, setTripleBonusGranted] = useState(0);
  const [completionPhase, setCompletionPhase] = useState<CompletionPhase>('idle');
  const [hudDisplayedCoins, setHudDisplayedCoins] = useState<number | null>(null);
  const [hudCoinBumping, setHudCoinBumping] = useState(false);
  const [boardContainerEl, setBoardContainerEl] = useState<HTMLDivElement | null>(null);
  const coinCounterRef = useRef<HTMLDivElement | null>(null);
  const [gameOverReason, setGameOverReason] = useState<'moves' | 'time' | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'info' | 'error' | 'bonus' } | null>(
    null
  );
  const [secondsLeft, setSecondsLeft] = useState<number | null>(level.timeLimitSec ?? null);
  const completionFiredRef = useRef(false);
  const attemptRunIdRef = useRef(`run_${level.id}_${Date.now()}`);

  const chapter = CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, level.chapterId - 1))];
  const chapterTheme = useMemo(
    () => getThemeForLevel(level.id, level.chapterId),
    [level.id, level.chapterId]
  );
  const isChapterFinale = level.id > 0 && level.levelInChapter === 10 && level.chapterId < CHAPTERS.length;
  const nextChapter = isChapterFinale ? CHAPTERS[level.chapterId] : undefined;
  const nextChapterTheme = useMemo(
    () => (nextChapter ? getChapterTheme(nextChapter.id) : undefined),
    [nextChapter]
  );

  // Brief non-blocking chapter entrance banner whenever player enters a chapter
  const [showEntranceBanner, setShowEntranceBanner] = useState(false);
  const lastBannerChapterRef = useRef<number | null>(null);
  useEffect(() => {
    if (level.id <= 0) {
      setShowEntranceBanner(false);
      return;
    }
    if (lastBannerChapterRef.current !== level.chapterId) {
      lastBannerChapterRef.current = level.chapterId;
      setShowEntranceBanner(true);
      const timer = window.setTimeout(() => setShowEntranceBanner(false), 2450);
      return () => window.clearTimeout(timer);
    }
  }, [level.chapterId, level.id]);

  const resetBoard = useCallback(() => {
    setPaths({});
    setHistory([]);
    setHintPaths({});
    setMoves(0);
    setHintsUsed(0);
    hintsUsedRef.current = 0;
    setExtraMovesAdded(0);
    setPaused(false);
    setVictoryData(null);
    setTripleBonusGranted(0);
    setCompletionPhase('idle');
    setHudDisplayedCoins(null);
    setHudCoinBumping(false);
    setGameOverReason(null);
    setFeedback(null);
    setSecondsLeft(level.timeLimitSec ?? null);
    completionFiredRef.current = false;
    attemptRunIdRef.current = `run_${level.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    document.body.dataset.state = 'playing';
    analytics.track('level_started', { levelId: level.id });
  }, [level.id, level.timeLimitSec]);

  useEffect(() => {
    resetBoard();
  }, [resetBoard]);

  useEffect(() => {
    if (secondsLeft === null || paused || victoryData || gameOverReason) return;
    if (secondsLeft <= 0) {
      setGameOverReason('time');
      document.body.dataset.state = 'gameover';
      analytics.track('level_failed', { levelId: level.id, reason: 'time' });
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [gameOverReason, level.id, paused, secondsLeft, victoryData]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (!victoryData && !gameOverReason) {
          setPaused((prev) => {
            const next = !prev;
            document.body.dataset.state = next ? 'paused' : 'playing';
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameOverReason, victoryData]);

  // Auto-pause active timed gameplay if player backgrounds the app or switches tabs
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && secondsLeft !== null && !victoryData && !gameOverReason) {
        setPaused(true);
        document.body.dataset.state = 'paused';
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [gameOverReason, secondsLeft, victoryData]);

  const showToast = useCallback(
    (text: string, kind: 'info' | 'error' | 'bonus') => {
      setFeedback({ text, kind });
      if (kind === 'error') {
        onNotifyPopup({
          code: `gameplay_err_${text}`,
          type: 'error',
          title: t.validationTitles.invalidMove,
          message: text,
        });
      }
    },
    [onNotifyPopup, t.validationTitles.invalidMove]
  );

  const completionStatus = useMemo(() => evaluateLevelCompletion(level, paths), [level, paths]);
  const completedPairIds = useMemo(() => getCompletedPairIds(level, paths), [level, paths]);
  const effectiveMaxMoves = level.maxMoves ? level.maxMoves + extraMovesAdded : undefined;

  const handlePathsChange = useCallback(
    (nextPaths: Record<string, GridCoord[]>, countMove: boolean, _completedPairId?: string, overrideHintsUsed?: number) => {
      if (victoryData || gameOverReason || paused) return;

      if (countMove) {
        setHistory((prev) => [...prev.slice(-24), paths]);
      }

      setPaths(nextPaths);

      const nextMoves = countMove ? moves + 1 : moves;
      if (countMove) setMoves(nextMoves);

      const status = evaluateLevelCompletion(level, nextPaths);
      if (status.isComplete && !completionFiredRef.current) {
        completionFiredRef.current = true;
        const effectiveHintsUsed =
          typeof overrideHintsUsed === 'number' ? overrideHintsUsed : Math.max(hintsUsed, hintsUsedRef.current);
        const stars = calculateStars(level, nextMoves, effectiveHintsUsed);
        const rawBonusCoins =
          status.bonusCollectedCount * ECONOMY_CONFIG.BONUS_CRYSTAL_COINS +
          status.chestBonusCoins;
        const rewardBreakdown = computeLevelCompletionReward(
          save,
          level,
          stars,
          nextMoves,
          rawBonusCoins,
          todayKey,
          weekKey
        );

        const startingCoins = save.coins;
        document.body.dataset.state = 'gameover';
        setHudDisplayedCoins(startingCoins);
        setVictoryData({
          stars,
          moves: nextMoves,
          bestMoves: rewardBreakdown.newBestMoves ?? nextMoves,
          startingCoins,
          coinsEarned: rewardBreakdown.baseCoins + rewardBreakdown.threeStarCoins,
          bonusCoins: rewardBreakdown.bonusCrystalCoins,
        });
        // Persist level completion & coins immediately so leaving mid-animation never loses rewards
        onLevelComplete(stars, nextMoves, rawBonusCoins, attemptRunIdRef.current);
        return;
      }

      if (
        status.allPairsConnected &&
        level.requireFullBoard &&
        !status.fullBoardFilled &&
        countMove
      ) {
        showToast(t.fullBoardRequired, 'info');
        onNotifyPopup({
          code: 'complete_empty_spaces',
          type: 'warning',
          title: t.validationTitles.completeSpaces,
          message: t.validationMessages.completeSpaces,
        });
      }

      if (effectiveMaxMoves && nextMoves >= effectiveMaxMoves && !status.isComplete) {
        setGameOverReason('moves');
        document.body.dataset.state = 'gameover';
        analytics.track('level_failed', { levelId: level.id, reason: 'moves' });
      }
    },
    [
      effectiveMaxMoves,
      gameOverReason,
      hintsUsed,
      level,
      moves,
      onLevelComplete,
      onNotifyPopup,
      paths,
      paused,
      save,
      showToast,
      t.fullBoardRequired,
      t.validationMessages.completeSpaces,
      t.validationTitles.completeSpaces,
      todayKey,
      victoryData,
      weekKey,
    ]
  );

  const coinBumpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (coinBumpTimerRef.current !== null) {
        window.clearTimeout(coinBumpTimerRef.current);
      }
    };
  }, []);

  const handleCoinProgress = useCallback((val: number, bump: boolean) => {
    setHudDisplayedCoins(val);
    if (bump) {
      setHudCoinBumping(true);
      if (coinBumpTimerRef.current !== null) {
        window.clearTimeout(coinBumpTimerRef.current);
      }
      coinBumpTimerRef.current = window.setTimeout(() => {
        setHudCoinBumping(false);
        coinBumpTimerRef.current = null;
      }, 180);
    }
  }, []);

  // Supports headless visual verification when launched via ?preview_completion=1
  useEffect(() => {
    if (!previewAutoWin) return;
    const timer = window.setTimeout(() => {
      if (!completionFiredRef.current) {
        handlePathsChange(level.solutionPaths, true);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [handlePathsChange, level.solutionPaths, previewAutoWin]);

  const interactionLocked = paused || Boolean(victoryData) || Boolean(gameOverReason);

  const handleUndo = () => {
    if (interactionLocked || history.length === 0) return;
    soundEngine.playButtonClick();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setPaths(prev);
  };

  const handleReset = () => {
    if (interactionLocked) return;
    if (Object.keys(pathsRef.current).length === 0 && Object.keys(hintPathsRef.current).length === 0) {
      showToast(t.nothingToReset, 'info');
      return;
    }
    onRequestAdUnlockedAction({
      featureId: 'reset',
      featureName: t.resetUtilityLabel,
      coinCost: 0,
      reason: 'utility_reset',
      onExecute: () => {
        soundEngine.playButtonClick();
        setHistory((h) => [...h.slice(-24), pathsRef.current]);
        setPaths({});
        setHintPaths({});
        showToast(t.reset, 'info');
      },
    });
  };

  const findNextHintTargetPair = useCallback(
    (revealFullPair: boolean, currentPaths = pathsRef.current, currentHints = hintPathsRef.current) => {
      const isReady = (p: (typeof level.pairs)[number]) =>
        !isPairComplete(p, currentPaths[p.id]) && Boolean(level.solutionPaths[p.id]);
      const isUnlockedReady = (p: (typeof level.pairs)[number]) =>
        isReady(p) && canStartPair(level, p, currentPaths).ok;

      if (revealFullPair) {
        return level.pairs.find(isUnlockedReady) || level.pairs.find(isReady);
      }
      // Prefer an unlocked uncompleted pair not already shown as a ghost hint
      return (
        level.pairs.find((p) => isUnlockedReady(p) && !currentHints[p.id]) ||
        level.pairs.find(isUnlockedReady) ||
        level.pairs.find((p) => isReady(p) && !currentHints[p.id]) ||
        level.pairs.find(isReady)
      );
    },
    [level]
  );

  const applyNextHintPath = useCallback(
    (revealFullPair: boolean) => {
      const livePaths = pathsRef.current;
      const liveHints = hintPathsRef.current;
      const nextPair = findNextHintTargetPair(revealFullPair, livePaths, liveHints);
      if (!nextPair) return false;
      const sol = level.solutionPaths[nextPair.id];
      if (!sol) return false;

      const nextHintsCount = hintsUsedRef.current + 1;
      hintsUsedRef.current = nextHintsCount;
      setHintsUsed(nextHintsCount);
      analytics.track('hint_used', { levelId: level.id, pairId: nextPair.id });

      if (revealFullPair) {
        const solKeys = new Set(sol.map((c) => `${c.row},${c.col}`));
        const cleaned: Record<string, GridCoord[]> = {};
        for (const [pid, p] of Object.entries(livePaths)) {
          if (pid === nextPair.id) continue;
          const overlaps = p.some((c) => solKeys.has(`${c.row},${c.col}`));
          if (!overlaps) cleaned[pid] = p;
        }
        cleaned[nextPair.id] = sol;
        soundEngine.playPairConnected();
        handlePathsChange(cleaned, true, nextPair.id, nextHintsCount);
      } else {
        soundEngine.playCoinCollect();
        setHintPaths((prev) => ({ ...prev, [nextPair.id]: sol }));
      }
      return true;
    },
    [findNextHintTargetPair, handlePathsChange, level.id, level.solutionPaths]
  );

  const handleBasicHint = () => {
    if (interactionLocked) return;
    if (!findNextHintTargetPair(false)) {
      showToast(t.fullBoardRequired, 'info');
      return;
    }
    // Preserve free usage of owned inventory booster; gate coin spend with rewarded ad unlock
    if (save.boosters.hint > 0) {
      if (onSpendCoinsOrBooster('hint', ECONOMY_CONFIG.BOOSTER_PRICES.hint, 'basic_hint')) {
        applyNextHintPath(false);
      }
      return;
    }
    onRequestAdUnlockedAction({
      featureId: 'hint',
      featureName: t.basicHint,
      coinCost: ECONOMY_CONFIG.BOOSTER_PRICES.hint,
      reason: 'basic_hint',
      onExecute: () => {
        applyNextHintPath(false);
      },
    });
  };

  const handleRevealPair = () => {
    if (interactionLocked) return;
    if (!findNextHintTargetPair(true)) {
      showToast(t.fullBoardRequired, 'info');
      return;
    }
    if (save.boosters.shuffle > 0) {
      if (onSpendCoinsOrBooster('shuffle', ECONOMY_CONFIG.BOOSTER_PRICES.shuffle, 'reveal_pair')) {
        applyNextHintPath(true);
      }
      return;
    }
    onRequestAdUnlockedAction({
      featureId: 'reveal_pair',
      featureName: t.revealPair,
      coinCost: ECONOMY_CONFIG.BOOSTER_PRICES.shuffle,
      reason: 'reveal_pair',
      onExecute: () => {
        applyNextHintPath(true);
      },
    });
  };

  const handleRemoveIncorrect = () => {
    if (interactionLocked) return;
    if (Object.keys(pathsRef.current).length === 0) {
      showToast(t.nothingToReview, 'info');
      return;
    }
    onRequestAdUnlockedAction({
      featureId: 'review',
      featureName: t.reviewUtilityLabel,
      coinCost: 0,
      reason: 'utility_review',
      onExecute: () => {
        let removed = 0;
        const current = pathsRef.current;
        const cleaned: Record<string, GridCoord[]> = {};
        for (const [pid, p] of Object.entries(current)) {
          const sol = level.solutionPaths[pid];
          if (!sol) {
            cleaned[pid] = p;
            continue;
          }
          const solKeys = new Set(sol.map((c) => `${c.row},${c.col}`));
          const allOnSol = p.every((c) => solKeys.has(`${c.row},${c.col}`));
          if (allOnSol) {
            cleaned[pid] = p;
          } else {
            removed++;
          }
        }
        if (removed > 0) {
          soundEngine.playButtonClick();
          setHistory((h) => [...h.slice(-24), current]);
          setPaths(cleaned);
        } else {
          showToast(t.tutorialHint, 'info');
        }
      },
    });
  };

  const handleFreeHintAd = () => {
    if (interactionLocked) return;
    onWatchRewardedAd('hint', () => {
      applyNextHintPath(false);
    });
  };

  const levelDisplayLabel =
    level.id > 0
      ? `${t.level} ${level.id}`
      : level.id === -1
      ? t.dailyChallenge
      : level.id === -2
      ? t.weeklyChallenge
      : language === 'ta'
      ? level.titleTa
      : level.titleEn;

  return (
    <div className="relative min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col justify-between overflow-x-hidden">
      <ChapterEnvironmentBackdrop theme={chapterTheme} />
      <ChapterEntranceBanner
        theme={chapterTheme}
        chapterName={language === 'ta' ? chapter.nameTa : chapter.nameEn}
        chapterLabel={t.chapter}
        visible={showEntranceBanner}
      />

      <header className="relative z-20 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToMap}
            aria-label={t.back}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829]/85 backdrop-blur-md border border-slate-700/80 hover:border-slate-500 flex items-center justify-center text-slate-200 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div
              className="text-[11px] font-semibold truncate"
              style={{ color: chapterTheme.palette.accentSoft }}
            >
              {level.id > 0
                ? `${t.chapter} ${chapter.id} · ${language === 'ta' ? chapter.nameTa : chapter.nameEn}`
                : language === 'ta'
                ? level.titleTa
                : level.titleEn}
            </div>
            <div className="font-display font-bold text-base sm:text-lg text-white leading-tight truncate">
              {level.id > 0
                ? `${t.level} ${level.id}`
                : language === 'ta'
                ? level.titleTa
                : level.titleEn}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative z-[60]">
          <div
            ref={coinCounterRef}
            data-testid="hud-coin-counter"
            className={`px-3 py-2 rounded-xl bg-[#151829]/85 backdrop-blur-md border flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-300 transition-colors ${
              hudCoinBumping
                ? 'border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.65)] animate-rubi-coin-pop'
                : 'border-amber-500/35'
            }`}
          >
            <RubiCoinIcon className="w-4 h-4" />
            <span>
              {victoryData && hudDisplayedCoins !== null && (completionPhase === 'fusion' || completionPhase === 'blast' || completionPhase === 'fly_coins')
                ? hudDisplayedCoins
                : save.coins}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t.soundEffects}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829]/85 backdrop-blur-md border border-slate-700/80 hover:border-slate-500 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            {save.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setPaused(true);
              document.body.dataset.state = 'paused';
            }}
            aria-label={t.pause}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829]/85 backdrop-blur-md border border-slate-700/80 hover:border-slate-500 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 flex flex-col lg:flex-row items-center justify-center gap-5">
        <div className="w-full lg:flex-1 flex flex-col items-center">
          <div className="w-full max-w-[440px] mb-2.5 flex items-center justify-between text-xs sm:text-sm font-mono-num px-2 py-1.5 rounded-xl bg-black/35 backdrop-blur-sm border border-white/10">
            <span className="text-slate-200">
              {t.pairs}: <strong className="text-emerald-400">{completedPairIds.size}/{level.pairs.length}</strong>
            </span>
            <span className="text-slate-200">
              {t.moves}:{' '}
              <strong className={effectiveMaxMoves && moves >= effectiveMaxMoves - 1 ? 'text-rose-400' : 'text-white'}>
                {moves}
                {effectiveMaxMoves ? `/${effectiveMaxMoves}` : ''}
              </strong>
            </span>
            {secondsLeft !== null ? (
              <span className={`flex items-center gap-1 font-bold ${secondsLeft <= 10 ? 'text-rose-400' : 'text-amber-300'}`}>
                <Clock className="w-3.5 h-3.5" />
                {secondsLeft}s
              </span>
            ) : (
              <span className="text-slate-200">
                {t.boardFill}: <strong className="text-sky-300">{completionStatus.boardCoveragePercent}%</strong>
              </span>
            )}
          </div>

          <PuzzleBoard
            level={level}
            paths={paths}
            hintPaths={hintPaths}
            t={t}
            activeTheme={save.activeTheme}
            chapterTheme={chapterTheme}
            disabled={paused || Boolean(victoryData) || Boolean(gameOverReason)}
            completionPhase={completionPhase}
            onBoardMount={setBoardContainerEl}
            onPathsChange={handlePathsChange}
            onFeedback={showToast}
          />

          <p
            aria-live="polite"
            className={`mt-2.5 min-h-[20px] px-3 py-1 rounded-lg bg-black/30 text-xs sm:text-sm text-center font-medium ${
              feedback?.kind === 'error'
                ? 'text-rose-300'
                : feedback?.kind === 'bonus'
                ? 'text-amber-300'
                : 'text-slate-200'
            }`}
          >
            {feedback
              ? feedback.text
              : level.mechanics.includes('spiral_frozen')
              ? t.spiralMechanicHint
              : level.mechanics.includes('chain_lock')
              ? t.chainMechanicHint
              : level.mechanics.includes('sequence')
              ? t.sequenceHint
              : t.tutorialHint}
          </p>
        </div>

        <aside
          className="w-full max-w-[440px] lg:w-80 rounded-2xl p-3.5 backdrop-blur-md border flex flex-col gap-3"
          style={{
            backgroundColor: `${chapterTheme.palette.boardSurface}D9`,
            borderColor: `${chapterTheme.palette.boardBorder}`,
          }}
        >
          <p className="text-xs leading-relaxed text-slate-300">
            <span style={{ color: chapterTheme.palette.accentSoft }} className="font-bold">
              {t.difficultyLabels[level.difficulty]}
            </span>
            <span className="mx-1.5 text-slate-500" aria-hidden="true">
              ·
            </span>
            <span>{level.mechanics.map((m) => t.mechanicLabels[m]).join(' · ')}</span>
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              className="min-h-[46px] px-3 py-2 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700/80 text-xs sm:text-sm font-semibold text-slate-100 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Undo2 className="w-4 h-4 text-sky-400" />
              <span>{t.undo}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[46px] px-3 py-2 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-slate-700/80 text-xs sm:text-sm font-semibold text-slate-100 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-rose-400" />
              <span>{t.reset}</span>
            </button>

            <button
              type="button"
              onClick={handleBasicHint}
              className="min-h-[46px] px-2.5 py-2 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-amber-500/35 text-xs font-semibold text-amber-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {t.basicHint} ({save.boosters.hint > 0 ? `${save.boosters.hint}x` : '20'})
              </span>
            </button>

            <button
              type="button"
              onClick={handleRevealPair}
              className="min-h-[46px] px-2.5 py-2 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-emerald-500/35 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {t.revealPair} ({save.boosters.shuffle > 0 ? `${save.boosters.shuffle}x` : '15'})
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleRemoveIncorrect}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#161A2E] hover:bg-[#1E2440] border border-slate-800 text-[11px] sm:text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span>{t.removeWrong}</span>
            </button>

            <button
              type="button"
              onClick={handleFreeHintAd}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/45 text-[11px] sm:text-xs font-semibold text-violet-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              <span>{t.freeHintAd}</span>
            </button>
          </div>
        </aside>
      </main>

      {victoryData && (
        <VictoryCelebration
          t={t}
          levelNumber={level.id}
          levelLabel={levelDisplayLabel}
          stars={victoryData.stars}
          movesUsed={victoryData.moves}
          bestMoves={victoryData.bestMoves}
          startingCoins={victoryData.startingCoins}
          coinsEarned={victoryData.coinsEarned}
          bonusCrystalCoins={victoryData.bonusCoins}
          hasNextLevel={hasNextLevel}
          boardElement={boardContainerEl}
          coinCounterElement={coinCounterRef.current}
          phase={completionPhase}
          chapterTheme={chapterTheme}
          isChapterComplete={isChapterFinale}
          nextChapterNumber={nextChapter?.id}
          nextChapterName={
            nextChapter ? (language === 'ta' ? nextChapter.nameTa : nextChapter.nameEn) : undefined
          }
          nextChapterTheme={nextChapterTheme}
          tripleClaimed={hasClaimedTripleReward(save, level.id, todayKey, weekKey)}
          tripleBonusGranted={tripleBonusGranted}
          onWatchTripleCoins={() =>
            onRequestTripleCoins(
              level.id,
              victoryData.coinsEarned + victoryData.bonusCoins,
              (bonusCoins) => setTripleBonusGranted(bonusCoins)
            )
          }
          onPhaseChange={setCompletionPhase}
          onCoinProgress={handleCoinProgress}
          onNextLevel={onNextLevel}
          onReplay={resetBoard}
          onHome={onBackToMenu}
        />
      )}

      {gameOverReason && (
        <GameOverModal
          t={t}
          reason={gameOverReason}
          coins={save.coins}
          onBuyExtraMoves={() => {
            if (gameOverReason !== 'moves') return;
            if (save.boosters.extraMoves > 0) {
              if (
                onSpendCoinsOrBooster(
                  'extraMoves',
                  ECONOMY_CONFIG.BOOSTER_PRICES.extraMoves,
                  'extra_moves'
                )
              ) {
                setExtraMovesAdded((m) => m + 5);
                setGameOverReason(null);
                document.body.dataset.state = 'playing';
              }
              return;
            }
            onRequestAdUnlockedAction({
              featureId: 'extra_moves',
              featureName: t.extraMoves,
              coinCost: ECONOMY_CONFIG.BOOSTER_PRICES.extraMoves,
              reason: 'extra_moves',
              onExecute: () => {
                setExtraMovesAdded((m) => m + 5);
                setGameOverReason(null);
                document.body.dataset.state = 'playing';
              },
            });
          }}
          onWatchAdExtraMoves={() => {
            if (gameOverReason !== 'moves') return;
            onWatchRewardedAd('extra_moves', () => {
              setExtraMovesAdded((m) => m + 5);
              setGameOverReason(null);
              document.body.dataset.state = 'playing';
            });
          }}
          onRetry={resetBoard}
          onMenu={onBackToMenu}
        />
      )}

      {paused && (
        <PauseModal
          t={t}
          onResume={() => {
            setPaused(false);
            document.body.dataset.state = 'playing';
          }}
          onRestart={resetBoard}
          onMap={onBackToMap}
          onMenu={onBackToMenu}
        />
      )}
    </div>
  );
};
