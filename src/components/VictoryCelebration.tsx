import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Home, RotateCcw, Star, Trophy, Tv } from 'lucide-react';
import {
  CompletionPhase,
  computeSyncedCoinDisplay,
  createFlyingGemArcs,
  evaluateQuadraticBezier,
  FlyingGemSpec,
  getCompletionTimings,
  getPhaseOffsets,
} from '../game/completionSequence';
import { computeTripleCoinOffer } from '../game/monetizationConfig';
import { ChapterThemeConfig } from '../game/types';
import { soundEngine } from '../services/audio';
import { Translations } from '../services/i18n';
import { CrystalGemSvg } from './CrystalVisuals';
import { RubiCoinIcon } from './LogoEmblem';

interface VictoryCelebrationProps {
  t: Translations;
  levelNumber: number;
  levelLabel?: string;
  stars: 1 | 2 | 3;
  movesUsed: number;
  bestMoves?: number;
  startingCoins: number;
  coinsEarned: number;
  bonusCrystalCoins: number;
  hasNextLevel: boolean;
  boardElement: HTMLDivElement | null;
  coinCounterElement: HTMLDivElement | null;
  phase: CompletionPhase;
  chapterTheme?: ChapterThemeConfig;
  isChapterComplete?: boolean;
  nextChapterNumber?: number;
  nextChapterName?: string;
  nextChapterTheme?: ChapterThemeConfig;
  tripleClaimed?: boolean;
  tripleBonusGranted?: number;
  onWatchTripleCoins?: () => void;
  onPhaseChange: (phase: CompletionPhase) => void;
  onCoinProgress: (displayedCoins: number, isCoinBump: boolean) => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onHome: () => void;
}

interface BlastParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  vRot: number;
}

const RUBY_BLAST_COLORS = ['#E11D48', '#FB7185', '#FDE68A', '#F59E0B', '#10B981', '#FFF1F2'];

const FlyingRubyGemIcon: React.FC = () => (
  <svg viewBox="0 0 28 28" className="w-7 h-7 drop-shadow-[0_0_10px_rgba(244,63,94,0.9)]" aria-hidden="true">
    <polygon points="14,2 25,9 21,24 14,27 7,24 3,9" fill="#E11D48" stroke="#FDE68A" strokeWidth="1.6" />
    <polygon points="14,5 20,10 14,19 8,10" fill="#FB7185" opacity="0.7" />
    <polygon points="14,7 17,10 14,14 11,10" fill="#FFF1F2" opacity="0.8" />
  </svg>
);

export const VictoryCelebration: React.FC<VictoryCelebrationProps> = ({
  t,
  levelNumber,
  levelLabel,
  stars,
  movesUsed,
  bestMoves,
  startingCoins,
  coinsEarned,
  bonusCrystalCoins,
  hasNextLevel,
  boardElement,
  coinCounterElement,
  phase,
  chapterTheme,
  isChapterComplete = false,
  nextChapterNumber,
  nextChapterName,
  nextChapterTheme,
  tripleClaimed = false,
  tripleBonusGranted = 0,
  onWatchTripleCoins,
  onPhaseChange,
  onCoinProgress,
  onNextLevel,
  onReplay,
  onHome,
}) => {
  const totalCoinsEarned = coinsEarned + bonusCrystalCoins;
  const tripleOffer = useMemo(
    () => computeTripleCoinOffer(totalCoinsEarned),
    [totalCoinsEarned]
  );
  const blastPalette = useMemo(
    () =>
      chapterTheme
        ? [...chapterTheme.palette.particleColors, chapterTheme.palette.accent, '#FFF1F2']
        : RUBY_BLAST_COLORS,
    [chapterTheme]
  );
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    []
  );
  const timings = useMemo(() => getCompletionTimings(reducedMotion), [reducedMotion]);
  const offsets = useMemo(() => getPhaseOffsets(timings), [timings]);

  const [revealedStars, setRevealedStars] = useState(0);
  const [coinTargetGlow, setCoinTargetGlow] = useState(false);
  const [animatedLevelCoins, setAnimatedLevelCoins] = useState(totalCoinsEarned);
  const [showTripleBurst, setShowTripleBurst] = useState(false);
  const burstSoundPlayedRef = useRef(false);

  // Sync displayed level coins when level changes or animate count-up after 3X reward grant
  useEffect(() => {
    if (tripleBonusGranted <= 0) {
      setAnimatedLevelCoins(totalCoinsEarned);
      setShowTripleBurst(false);
      burstSoundPlayedRef.current = false;
      return;
    }

    const target = totalCoinsEarned + tripleBonusGranted;
    if (!burstSoundPlayedRef.current) {
      burstSoundPlayedRef.current = true;
      soundEngine.playRewardCollect();
    }
    setShowTripleBurst(true);

    if (reducedMotion) {
      setAnimatedLevelCoins(target);
      return;
    }

    const start = performance.now();
    const duration = 680;
    let rafId = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedLevelCoins(Math.round(totalCoinsEarned + tripleBonusGranted * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);

    const hideTimer = window.setTimeout(() => setShowTripleBurst(false), 1600);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(hideTimer);
    };
  }, [reducedMotion, totalCoinsEarned, tripleBonusGranted]);

  const blastCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const coinTargetGlowTimerRef = useRef<number | null>(null);
  const gemNodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const originPointRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 200,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.45 : 320,
  });
  const targetPointRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth - 130 : 280,
    y: 36,
  });

  // Measure live anchor coordinates of board center & top-right RUBI COINS counter
  useEffect(() => {
    const measure = () => {
      if (boardElement) {
        const br = boardElement.getBoundingClientRect();
        originPointRef.current = {
          x: br.left + br.width / 2,
          y: br.top + br.height / 2,
        };
      }
      if (coinCounterElement) {
        const cr = coinCounterElement.getBoundingClientRect();
        targetPointRef.current = {
          x: cr.left + cr.width / 2,
          y: cr.top + cr.height / 2,
        };
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [boardElement, coinCounterElement]);

  const flyingGems: FlyingGemSpec[] = useMemo(() => {
    if (reducedMotion || totalCoinsEarned <= 0) return [];
    return createFlyingGemArcs({
      originX: originPointRef.current.x,
      originY: originPointRef.current.y,
      targetX: targetPointRef.current.x,
      targetY: targetPointRef.current.y,
      totalCoinsEarned,
      totalFlyWindowMs: timings.flyCoinsMs,
    });
  }, [reducedMotion, timings.flyCoinsMs, totalCoinsEarned, phase === 'fly_coins']);

  const onPhaseChangeRef = useRef(onPhaseChange);
  const onCoinProgressRef = useRef(onCoinProgress);
  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);
  useEffect(() => {
    onCoinProgressRef.current = onCoinProgress;
  }, [onCoinProgress]);

  // Master 5-stage deterministic timeline scheduler
  useEffect(() => {
    const timers: number[] = [];

    onPhaseChangeRef.current('fusion');
    onCoinProgressRef.current(startingCoins, false);
    soundEngine.playCrystalFusion();

    timers.push(
      window.setTimeout(() => {
        onPhaseChangeRef.current('blast');
        soundEngine.playRubyBlast();
      }, offsets.blastStart)
    );

    timers.push(
      window.setTimeout(() => {
        onPhaseChangeRef.current('fly_coins');
        if (reducedMotion && totalCoinsEarned > 0) {
          soundEngine.playCoinCollect();
          onCoinProgressRef.current(startingCoins + totalCoinsEarned, true);
        }
      }, offsets.flyStart)
    );

    timers.push(
      window.setTimeout(() => {
        onCoinProgressRef.current(startingCoins + totalCoinsEarned, false);
        onPhaseChangeRef.current('stars');
      }, offsets.starsStart)
    );

    // Sequence ONLY the actual earned stars (1, 2, or 3)
    const starStepMs = Math.max(70, Math.floor((timings.starsMs - 100) / Math.max(1, stars)));
    for (let s = 1; s <= stars; s++) {
      timers.push(
        window.setTimeout(() => {
          setRevealedStars(s);
          soundEngine.playStarUnlock(s as 1 | 2 | 3);
        }, offsets.starsStart + (s - 1) * starStepMs + 60)
      );
    }

    timers.push(
      window.setTimeout(() => {
        onPhaseChangeRef.current('panel');
        if (isChapterComplete && nextChapterTheme) {
          soundEngine.playChapterUnlock(nextChapterTheme.audioRootHz);
        } else {
          soundEngine.playLevelComplete();
        }
      }, offsets.panelStart)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [
    isChapterComplete,
    nextChapterTheme,
    offsets,
    reducedMotion,
    stars,
    startingCoins,
    timings.starsMs,
    totalCoinsEarned,
  ]);

  // Stage 2: Circular Shockwave & Ruby Crystal Blast on Canvas2D
  useEffect(() => {
    if (phase !== 'blast' || reducedMotion) return;
    const canvas = blastCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const { x: cx, y: cy } = originPointRef.current;
    const particles: BlastParticle[] = Array.from({ length: 42 }).map((_, idx) => {
      const angle = (Math.PI * 2 * idx) / 42 + (Math.random() - 0.5) * 0.22;
      const speed = 3.5 + Math.random() * 8.5;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 7,
        color: blastPalette[idx % blastPalette.length],
        alpha: 1,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.26,
      };
    });

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let anyAlive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.alpha -= 0.025;
        p.rotation += p.vRot;

        if (p.alpha > 0.02) {
          anyAlive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.68, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.68, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      if (anyAlive) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [blastPalette, phase, reducedMotion]);

  // Stage 3: GPU Bezier-curved Ruby Gems flying directly into the top RUBI COINS counter
  useEffect(() => {
    if (phase !== 'fly_coins' || flyingGems.length === 0) return;

    const startTime = performance.now();
    let landedCount = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      let nextLanded = 0;
      let anyMoving = false;

      for (let i = 0; i < flyingGems.length; i++) {
        const gem = flyingGems[i];
        const node = gemNodeRefs.current[i];
        const localT = (elapsed - gem.delayMs) / gem.durationMs;

        if (localT < 0) {
          anyMoving = true;
          if (node) {
            node.style.opacity = '0';
            node.style.transform = `translate3d(${gem.startX - 14}px, ${gem.startY - 14}px, 0) scale(0.4)`;
          }
          continue;
        }

        if (localT >= 1) {
          nextLanded++;
          if (node) {
            node.style.opacity = '0';
            node.style.transform = `translate3d(${gem.endX - 14}px, ${gem.endY - 14}px, 0) scale(0.35)`;
          }
          continue;
        }

        anyMoving = true;
        // Ease-in-out cubic for magnetic snap into the coin counter
        const eased =
          localT < 0.5
            ? 2 * localT * localT
            : 1 - Math.pow(-2 * localT + 2, 2) / 2;

        const pt = evaluateQuadraticBezier(
          gem.startX,
          gem.startY,
          gem.ctrlX,
          gem.ctrlY,
          gem.endX,
          gem.endY,
          eased
        );

        const scaleNow = gem.scale * (1.15 - eased * 0.45);
        const rotNow = gem.rotationDeg * eased;
        const opacityNow = localT > 0.88 ? Math.max(0, (1 - localT) / 0.12) : 1;

        if (node) {
          node.style.opacity = String(opacityNow);
          node.style.transform = `translate3d(${pt.x - 14}px, ${pt.y - 14}px, 0) scale(${scaleNow}) rotate(${rotNow}deg)`;
        }
      }

      if (nextLanded > landedCount) {
        landedCount = nextLanded;
        const nextDisplay = computeSyncedCoinDisplay(
          startingCoins,
          totalCoinsEarned,
          landedCount,
          flyingGems.length
        );
        soundEngine.playCoinCollect();
        onCoinProgressRef.current(nextDisplay, true);
        setCoinTargetGlow(true);
        if (coinTargetGlowTimerRef.current !== null) {
          window.clearTimeout(coinTargetGlowTimerRef.current);
        }
        coinTargetGlowTimerRef.current = window.setTimeout(() => {
          setCoinTargetGlow(false);
          coinTargetGlowTimerRef.current = null;
        }, 160);
      }

      if (anyMoving) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (coinTargetGlowTimerRef.current !== null) {
        window.clearTimeout(coinTargetGlowTimerRef.current);
        coinTargetGlowTimerRef.current = null;
      }
    };
  }, [flyingGems, phase, startingCoins, totalCoinsEarned]);

  const showStarsStage = phase === 'stars' || phase === 'panel';
  const showFinalPanel = phase === 'panel';

  return (
    <div
      data-testid="victory-celebration"
      data-phase={phase}
      className={`fixed inset-0 z-50 ${
        showStarsStage ? 'pointer-events-auto bg-[#070810]/90' : 'pointer-events-none bg-transparent'
      } flex items-center justify-center p-4 transition-colors duration-300`}
    >
      {/* Stage 2: Shockwave Ring & Blast Canvas */}
      {phase === 'blast' && (
        <>
          <canvas
            ref={blastCanvasRef}
            aria-hidden="true"
            className="fixed inset-0 w-full h-full pointer-events-none"
          />
          <div
            aria-hidden="true"
            data-testid="ruby-blast-shockwave"
            className="fixed w-36 h-36 -ml-18 -mt-18 rounded-full border-4 animate-rubi-shockwave pointer-events-none"
            style={{
              left: `${originPointRef.current.x}px`,
              top: `${originPointRef.current.y}px`,
              borderColor: chapterTheme?.palette.accent || '#FB7185',
              boxShadow: `0 0 40px ${chapterTheme?.palette.ambientGlow || 'rgba(244,63,94,0.85)'}`,
            }}
          />
          <div
            aria-hidden="true"
            className="fixed w-28 h-28 -ml-14 -mt-14 rounded-full bg-radial from-amber-200/80 via-rose-500/50 to-transparent animate-ping pointer-events-none"
            style={{
              left: `${originPointRef.current.x}px`,
              top: `${originPointRef.current.y}px`,
            }}
          />
        </>
      )}

      {/* Stage 3: Flying Ruby Gems & Coin Counter Impact Halo */}
      {phase === 'fly_coins' && (
        <>
          {flyingGems.map((gem, idx) => (
            <div
              key={gem.id}
              ref={(el) => {
                gemNodeRefs.current[idx] = el;
              }}
              aria-hidden="true"
              className="fixed top-0 left-0 pointer-events-none will-change-transform opacity-0"
            >
              <FlyingRubyGemIcon />
            </div>
          ))}
          {coinTargetGlow && (
            <div
              aria-hidden="true"
              className="fixed w-16 h-10 -ml-8 -mt-5 rounded-xl bg-amber-400/35 blur-sm pointer-events-none"
              style={{
                left: `${targetPointRef.current.x}px`,
                top: `${targetPointRef.current.y}px`,
              }}
            />
          )}
        </>
      )}

      {/* Stage 4: Centered Floating Earned Stars Showcase (no half-empty modal jump) */}
      {phase === 'stars' && (
        <div
          role="status"
          aria-live="polite"
          aria-label={`${revealedStars} / 3 ${t.stars}`}
          className="relative z-10 flex flex-col items-center justify-center px-6 py-8 text-center"
        >
          <div className="absolute w-72 h-40 rounded-full bg-radial from-amber-400/25 via-rose-500/15 to-transparent blur-2xl pointer-events-none" />
          <div
            data-testid="victory-stars-row"
            className="relative flex items-center justify-center gap-5 min-h-[84px]"
          >
            {[1, 2, 3].map((idx) => {
              const isEarnedSlot = idx <= stars;
              const isLit = idx <= revealedStars && isEarnedSlot;
              const isThirdGoldGlow = idx === 3 && isLit;

              return (
                <div key={idx} className="relative flex items-center justify-center">
                  {isThirdGoldGlow && (
                    <span
                      aria-hidden="true"
                      className="absolute -inset-3 rounded-full bg-amber-400/40 blur-lg animate-pulse-glow"
                    />
                  )}
                  <Star
                    data-testid={isLit ? `star-lit-${idx}` : `star-empty-${idx}`}
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 transition-opacity duration-200 ${
                      isLit
                        ? 'text-amber-400 fill-amber-400 animate-rubi-star-pop drop-shadow-[0_0_24px_rgba(251,191,36,0.95)]'
                        : 'text-slate-700/70 opacity-30'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <p className="relative mt-2 text-sm font-bold text-amber-300 font-mono-num tracking-wider">
            {revealedStars} / 3 {t.stars}
          </p>
        </div>
      )}

      {/* Stage 5: Final LEVEL COMPLETED! Summary Panel */}
      {showFinalPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.congratsHeadline}
          data-testid="victory-final-panel"
          className="relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8 bg-gradient-to-b from-[#1B1F38] via-[#13172B] to-[#0D1020] border border-amber-400/50 shadow-[0_24px_80px_rgba(225,29,72,0.28)] text-center animate-rubi-panel-reveal"
        >
          <div
            data-testid="victory-stars-row"
            className="flex items-center justify-center gap-4 min-h-[64px]"
          >
            {[1, 2, 3].map((idx) => {
              const isLit = idx <= stars;
              const isThirdGoldGlow = idx === 3 && isLit;

              return (
                <div key={idx} className="relative flex items-center justify-center">
                  {isThirdGoldGlow && (
                    <span
                      aria-hidden="true"
                      className="absolute -inset-2 rounded-full bg-amber-400/30 blur-md animate-pulse-glow"
                    />
                  )}
                  <Star
                    data-testid={isLit ? `star-lit-${idx}` : `star-empty-${idx}`}
                    className={`relative w-12 h-12 sm:w-14 sm:h-14 ${
                      isLit
                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_18px_rgba(251,191,36,0.85)]'
                        : 'text-slate-700/70 opacity-35'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <p className="mt-1 text-xs font-semibold text-amber-300/90 font-mono-num">
            {stars} / 3 {t.stars}
          </p>

          <h2 className="mt-3 font-display font-extrabold text-2xl sm:text-3xl text-amber-300 tracking-wide">
            {isChapterComplete ? t.chapterCompleteTitle : t.congratsHeadline}
          </h2>
          <p className="mt-1 font-display font-bold text-xs sm:text-sm text-emerald-300 tracking-wider uppercase">
            {levelLabel || (levelNumber > 0 ? `${t.level} ${levelNumber}` : t.dailyChallenge)} · {t.congratsSubline}
          </p>

          {/* Reward & Performance Summary Cards */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-left">
            <div
              className={`relative rounded-2xl p-3.5 bg-[#0A0C16] border transition-colors ${
                tripleBonusGranted > 0
                  ? 'border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                  : 'border-amber-500/35'
              }`}
            >
              <div className="text-[11px] text-slate-400 flex items-center justify-between gap-1">
                <span>{t.coinsCollectedLabel}</span>
                {tripleBonusGranted > 0 && (
                  <span className="text-[10px] font-extrabold text-emerald-300 tracking-wide">
                    3X
                  </span>
                )}
              </div>
              <div
                data-testid="victory-coins-total"
                className={`font-mono-num font-bold text-2xl text-amber-300 mt-0.5 flex items-center gap-1.5 ${
                  tripleBonusGranted > 0 && !reducedMotion ? 'animate-coin-multiply-pop' : ''
                }`}
              >
                <RubiCoinIcon className="w-5 h-5" />
                <span>+{animatedLevelCoins}</span>
              </div>
              {showTripleBurst && tripleBonusGranted > 0 && (
                <div
                  aria-live="polite"
                  className={`pointer-events-none absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-mono-num font-extrabold text-[11px] shadow-lg ${
                    reducedMotion ? '' : 'animate-coin-bonus-float'
                  }`}
                >
                  +{tripleBonusGranted}
                </div>
              )}
            </div>

            <div className="rounded-2xl p-3.5 bg-[#0A0C16] border border-slate-800">
              <div className="text-[11px] text-slate-400">{t.moves}</div>
              <div className="font-mono-num font-bold text-2xl text-white mt-0.5">{movesUsed}</div>
              {typeof bestMoves === 'number' && (
                <div className="mt-0.5 text-[11px] text-emerald-400 font-mono-num flex items-center gap-1">
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span>
                    {t.bestMovesLabel}: {bestMoves}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Chapter Completion: Next World & Signature Gem Preview Showcase */}
          {isChapterComplete && nextChapterTheme && nextChapterNumber && nextChapterName && (
            <div
              data-testid="next-chapter-preview"
              className="mt-4 rounded-2xl p-4 border text-left relative overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${nextChapterTheme.palette.bgDeep} 0%, ${nextChapterTheme.palette.bgMid} 55%, ${nextChapterTheme.palette.bgHorizon} 100%)`,
                borderColor: `${nextChapterTheme.palette.frameTrim}99`,
                boxShadow: `inset 0 0 28px ${nextChapterTheme.palette.ambientGlow}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div
                    className="text-[10px] font-extrabold uppercase tracking-[0.2em] flex items-center gap-1.5"
                    style={{ color: nextChapterTheme.palette.accentSoft }}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t.nextWorldUnlocked}</span>
                  </div>
                  <div className="font-display font-extrabold text-lg text-white mt-0.5">
                    {t.chapter} {nextChapterNumber} · {nextChapterName}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  {t.signatureGemsLabel}
                </span>
                <div className="flex items-center gap-2">
                  {(['ruby', 'emerald', 'sapphire', 'gold'] as const).map((gemColor) => (
                    <div key={gemColor} className="w-8 h-8">
                      <CrystalGemSvg
                        color={gemColor}
                        connected
                        shape={nextChapterTheme.gemShape}
                        material={nextChapterTheme.gemMaterial}
                        sizeClass="w-full h-full"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FEATURE 1: Optional 3X Coin Reward Offer */}
          {tripleOffer.eligible && (onWatchTripleCoins || tripleClaimed) && (
            <div
              data-testid="triple-coins-offer"
              className={`mt-4 rounded-2xl p-3.5 border text-left transition-colors ${
                tripleClaimed
                  ? 'bg-emerald-950/35 border-emerald-500/40'
                  : 'bg-gradient-to-br from-amber-500/15 via-[#181529] to-emerald-500/10 border-amber-400/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-extrabold text-sm text-amber-300 tracking-wide">
                    {tripleClaimed ? t.tripleCoinsSuccessTitle : t.tripleCoinsTitle}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {tripleClaimed ? t.tripleCoinsAlreadyClaimed : t.tripleCoinsSubtitle}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 font-mono-num font-extrabold text-[11px] text-amber-300 shrink-0">
                  3X
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center font-mono-num">
                <div className="rounded-xl py-1.5 px-1 bg-[#0A0C16]/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400">{t.tripleCoinsNormalLabel}</div>
                  <div className="text-xs font-bold text-slate-100">+{tripleOffer.normalCoins}</div>
                </div>
                <div className="rounded-xl py-1.5 px-1 bg-[#0A0C16]/80 border border-amber-500/30">
                  <div className="text-[10px] text-amber-300/80">{t.tripleCoinsBonusLabel}</div>
                  <div className="text-xs font-bold text-amber-300">+{tripleOffer.bonusCoins}</div>
                </div>
                <div className="rounded-xl py-1.5 px-1 bg-[#0A0C16]/80 border border-emerald-500/35">
                  <div className="text-[10px] text-emerald-300/80">{t.tripleCoinsTotalLabel}</div>
                  <div className="text-xs font-extrabold text-emerald-300">
                    +{tripleOffer.tripleTotalCoins}
                  </div>
                </div>
              </div>

              {tripleClaimed ? (
                <div
                  data-testid="triple-coins-claimed-badge"
                  className="mt-3 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-400/40 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{t.tripleCoinsClaimed}</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="watch-ad-triple-coins-btn"
                  onClick={onWatchTripleCoins}
                  className={`relative overflow-hidden mt-3 w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 hover:brightness-110 active:scale-[0.98] text-slate-950 font-display font-extrabold text-xs sm:text-sm tracking-wide shadow-[0_8px_24px_rgba(245,158,11,0.35)] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    reducedMotion ? '' : 'animate-triple-shine'
                  }`}
                >
                  <Tv className="w-4 h-4 shrink-0" />
                  <span>{t.watchAdTripleCoins}</span>
                </button>
              )}
            </div>
          )}

          {/* Action Buttons: NEXT LEVEL / ENTER NEXT CHAPTER, REPLAY, HOME */}
          <div className="mt-4 flex flex-col gap-3">
            {hasNextLevel && (
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 active:scale-[0.98] text-white font-display font-bold text-base tracking-wide shadow-[0_10px_28px_rgba(16,185,129,0.38)] border border-emerald-300/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>{isChapterComplete ? t.enterNextChapter : t.nextLevel}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onReplay}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] border border-rose-500/30 text-slate-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-rose-400" />
                <span>{t.replay}</span>
              </button>
              <button
                type="button"
                onClick={onHome}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] border border-slate-700 text-slate-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4 text-amber-300" />
                <span>{t.home}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
