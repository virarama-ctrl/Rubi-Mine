import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Calendar, Check, Flame, Gift, Play, Sparkles } from 'lucide-react';
import { PlayerSaveData } from '../game/types';
import { Translations } from '../services/i18n';
import { RubiCoinIcon } from './LogoEmblem';

const STREAK_REWARDS = [20, 25, 30, 40, 50, 60, 100];

interface DailyRewardsScreenProps {
  t: Translations;
  save: PlayerSaveData;
  todayKey: string;
  dailyChallengeDone: boolean;
  weeklyChallengeDone: boolean;
  onClaimDailyLogin: (dayIndex: number, rewardCoins: number) => void;
  onPlayDailyChallenge: () => void;
  onPlayWeeklyChallenge: () => void;
  onBack: () => void;
}

export const DailyRewardsScreen: React.FC<DailyRewardsScreenProps> = ({
  t,
  save,
  todayKey,
  dailyChallengeDone,
  weeklyChallengeDone,
  onClaimDailyLogin,
  onPlayDailyChallenge,
  onPlayWeeklyChallenge,
  onBack,
}) => {
  const [chestOpenAnim, setChestOpenAnim] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const claimTimerRef = useRef<number | null>(null);
  const alreadyClaimedToday = save.lastDailyClaimDate === todayKey;
  const activeDayIndex = alreadyClaimedToday
    ? Math.max(0, (save.dailyStreak - 1) % 7)
    : save.dailyStreak % 7;

  useEffect(() => {
    return () => {
      if (claimTimerRef.current !== null) {
        window.clearTimeout(claimTimerRef.current);
      }
    };
  }, []);

  const handleClaim = () => {
    if (alreadyClaimedToday || claiming) return;
    setClaiming(true);
    setChestOpenAnim(true);
    claimTimerRef.current = window.setTimeout(() => {
      claimTimerRef.current = null;
      onClaimDailyLogin(activeDayIndex, STREAK_REWARDS[activeDayIndex]);
      setClaiming(false);
    }, 350);
  };

  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#090A12]/95 border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.back}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-white">
              {t.dailyRewards}
            </h1>
            <p className="text-xs text-slate-400 font-mono-num">
              {save.dailyStreak} {t.dayStreak}
            </p>
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#151829] border border-amber-500/35 flex items-center gap-2 font-mono-num text-sm font-bold text-amber-300">
          <RubiCoinIcon className="w-4 h-4" />
          <span>{save.coins}</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* 7-Day Streak Grid + Treasure Chest */}
        <section className="rounded-3xl p-5 sm:p-6 bg-[#121526] border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-400" />
                <span>7-{t.day} {t.dayStreak}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {alreadyClaimedToday ? t.claimed : `+${STREAK_REWARDS[activeDayIndex]} ${t.rubiCoins}`}
              </p>
            </div>

            <button
              type="button"
              disabled={alreadyClaimedToday || claiming}
              onClick={handleClaim}
              className={`min-h-[48px] px-5 py-2.5 rounded-2xl font-display font-bold text-sm flex items-center gap-2 transition-transform cursor-pointer ${
                alreadyClaimedToday || claiming
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-[0.97]'
              } ${chestOpenAnim ? 'scale-105' : ''}`}
            >
              <Gift className="w-4 h-4" />
              <span>{alreadyClaimedToday ? t.claimed : t.claimChest}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {STREAK_REWARDS.map((amount, idx) => {
              const isPast = idx < activeDayIndex || (idx === activeDayIndex && alreadyClaimedToday);
              const isCurrent = idx === activeDayIndex && !alreadyClaimedToday;

              return (
                <div
                  key={idx}
                  className={`rounded-2xl p-4 flex flex-col items-center justify-between min-h-[104px] border transition-colors ${
                    isCurrent
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : isPast
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-[#171B30] border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-xs font-semibold">
                    {t.day} {idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono-num font-bold text-base text-amber-300">
                    <RubiCoinIcon className="w-4 h-4" />
                    <span>+{amount}</span>
                  </div>
                  <span className="text-[11px] font-medium">
                    {isPast ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : isCurrent ? (
                      t.claim
                    ) : (
                      '·'
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily & Weekly Special Puzzles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-3xl p-6 bg-[#121526] border border-slate-800 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {t.dailyChallenge}
                </span>
                <span className="font-mono-num">{todayKey}</span>
              </div>
              <h3 className="font-display font-bold text-xl text-white mt-2">
                {t.dailyChallenge}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                6×6 · +30 {t.rubiCoins}
              </p>
            </div>

            <button
              type="button"
              onClick={onPlayDailyChallenge}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{dailyChallengeDone ? t.completed : t.play}</span>
            </button>
          </div>

          <div className="rounded-3xl p-6 bg-[#121526] border border-slate-800 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs text-violet-300 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  {t.weeklyChallenge}
                </span>
                <span className="font-mono-num">+60 {t.coins}</span>
              </div>
              <h3 className="font-display font-bold text-xl text-white mt-2">
                {t.weeklyChallenge}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                7×7 Portals · +60 {t.rubiCoins}
              </p>
            </div>

            <button
              type="button"
              onClick={onPlayWeeklyChallenge}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{weeklyChallengeDone ? t.completed : t.play}</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
