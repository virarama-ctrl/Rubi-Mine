import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Flame,
  Gift,
  KeyRound,
  Map,
  Play,
  Settings,
  Sparkles,
  Star,
} from 'lucide-react';
import { CHAPTERS } from '../game/chapters';
import {
  REWARD_CONFIG,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from '../game/monetizationConfig';
import { Language, PlayerSaveData } from '../game/types';
import { Translations } from '../services/i18n';
import { computePlayerStats } from '../services/storage';
import { RubiCoinIcon, RubiLogoLockup } from './LogoEmblem';

interface MainMenuHubProps {
  t: Translations;
  save: PlayerSaveData;
  language: Language;
  dailyCompletedToday: boolean;
  dailyClaimedToday: boolean;
  unreadNotificationsCount: number;
  onPlayCurrent: () => void;
  onPlayDaily: () => void;
  onPlayWeekly: () => void;
  onOpenHowToPlay: () => void;
  onNavigate: (
    screen: 'map' | 'daily' | 'rewards' | 'profile' | 'settings' | 'inbox'
  ) => void;
}

export const MainMenuHub: React.FC<MainMenuHubProps> = ({
  t,
  save,
  language,
  dailyCompletedToday,
  dailyClaimedToday,
  unreadNotificationsCount,
  onPlayCurrent,
  onPlayDaily,
  onPlayWeekly,
  onOpenHowToPlay,
  onNavigate,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const stats = computePlayerStats(save);
  const currentChapter =
    CHAPTERS[Math.min(TOTAL_CHAPTERS - 1, Math.max(0, Math.floor((save.currentLevel - 1) / 10)))];
  const initials = (save.nickname || 'C').slice(0, 1).toUpperCase();
  const maxStars = TOTAL_CAMPAIGN_LEVELS * 3;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#090A12] text-slate-100 flex flex-col">
      {/* Subtle animated crystal ambiance */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-rose-600/12 blur-3xl animate-pulse-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-violet-600/12 blur-3xl animate-pulse-glow"
      />

      {/* Top Gaming Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3.5 pb-3 flex items-center justify-between gap-1.5 sm:gap-3 border-b border-slate-800/80">
        <RubiLogoLockup compact />

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Player Avatar + Nickname */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label={t.profile}
            className="min-h-[40px] sm:min-h-[44px] p-1 md:pl-1.5 md:pr-3 rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 transition-colors flex items-center gap-2 cursor-pointer"
          >
            {save.photoUrl && !avatarFailed ? (
              <img
                src={save.photoUrl}
                alt={save.nickname}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-amber-400/40"
              />
            ) : (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-rose-600 to-violet-700 flex items-center justify-center font-display font-bold text-xs sm:text-sm text-white">
                {initials}
              </div>
            )}
            <span className="hidden md:inline text-xs font-semibold text-slate-100 max-w-[110px] truncate">
              {save.nickname}
            </span>
          </button>

          {/* Level Keys */}
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            aria-label={t.levelKeys}
            className="hidden sm:flex min-h-[44px] px-2.5 rounded-xl bg-[#151829] border border-violet-500/35 hover:border-violet-400 transition-colors items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-violet-400" />
            <span className="font-mono-num font-bold text-violet-300 text-sm">
              {save.levelKeys}
            </span>
          </button>

          {/* RUBI COINS */}
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            aria-label={t.rubiCoins}
            className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 rounded-xl bg-[#151829] border border-amber-500/40 hover:border-amber-400 transition-colors flex items-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <RubiCoinIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="font-mono-num font-bold text-amber-300 text-xs sm:text-base">
              {save.coins}
            </span>
          </button>

          {/* Notification Inbox Bell Icon */}
          <button
            type="button"
            onClick={() => onNavigate('inbox')}
            aria-label={t.notificationInbox}
            className="relative min-h-[40px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-amber-400/60 flex items-center justify-center text-amber-300 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-mono-num text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Achievements / Rewards Icon */}
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            aria-label={t.achievements}
            className="min-h-[40px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-rose-400/60 flex items-center justify-center text-rose-400 transition-colors cursor-pointer"
          >
            <Award className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Settings Icon */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label={t.settings}
            className="min-h-[40px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Hero Quest Card */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#181C34] via-[#131628] to-[#0D0F1C] border border-amber-400/25 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {t.chapter} {currentChapter.id}/{TOTAL_CHAPTERS} ·{' '}
                {language === 'ta' ? currentChapter.nameTa : currentChapter.nameEn}
              </span>
              <span className="font-semibold text-amber-300">
                {t.difficultyLabels[currentChapter.difficulty]}
              </span>
            </div>

            <h1 className="mt-3 font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
              {t.level} {save.currentLevel}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              {language === 'ta' ? currentChapter.subtitleTa : currentChapter.subtitleEn}
            </p>

            {/* 1,000-Level & 3,000-Star Progress */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-mono-num">
                <span>
                  {t.completedLevels}: {stats.completedLevels}/{TOTAL_CAMPAIGN_LEVELS}
                </span>
                <span className="flex items-center gap-1 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {stats.totalStars}/{maxStars}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#090A12] overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      2,
                      (stats.completedLevels / TOTAL_CAMPAIGN_LEVELS) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onPlayCurrent}
                className="flex-1 min-h-[56px] px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 active:scale-[0.98] text-white font-display font-extrabold text-lg tracking-wide shadow-[0_12px_34px_rgba(225,29,72,0.45)] border border-rose-300/30 flex items-center justify-center gap-3 whitespace-nowrap transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {stats.completedLevels > 0
                    ? `${t.continueBtn} · ${t.level} ${save.currentLevel}`
                    : `${t.play} · ${t.level} 1`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="min-h-[56px] px-5 py-3 rounded-2xl bg-[#1D223C] hover:bg-[#252C4C] border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
              >
                <Map className="w-4 h-4 text-emerald-400" />
                <span>{t.levelMap}</span>
              </button>
            </div>
          </div>

          {/* Daily & Weekly Challenges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={onPlayDaily}
              className="text-left rounded-2xl p-5 bg-[#141728] hover:bg-[#191D33] border border-slate-800 hover:border-amber-500/45 transition-colors flex flex-col justify-between min-h-[116px] cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {t.dailyChallenge}
                </span>
                <span className="text-xs font-mono-num text-slate-400">
                  {dailyCompletedToday ? t.completed : `+${REWARD_CONFIG.dailyChallengeCoins}`}
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-bold text-lg text-white">
                  {dailyCompletedToday ? t.completed : t.play}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  6×6 · +{REWARD_CONFIG.dailyChallengeCoins} {t.coins}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayWeekly}
              className="text-left rounded-2xl p-5 bg-[#141728] hover:bg-[#191D33] border border-slate-800 hover:border-violet-500/45 transition-colors flex flex-col justify-between min-h-[116px] cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  {t.weeklyChallenge}
                </span>
                <span className="text-xs font-mono-num text-slate-400">
                  +{REWARD_CONFIG.weeklyChallengeCoins}
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-bold text-lg text-white">{t.play}</div>
                <p className="text-xs text-slate-400 mt-0.5">
                  7×7 Portals · +{REWARD_CONFIG.weeklyChallengeCoins} {t.coins}
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Secondary Column: Daily Reward, Rewards/Wallet/Store Hub & How to Play */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          <button
            type="button"
            onClick={() => onNavigate('daily')}
            className="rounded-3xl p-6 bg-gradient-to-br from-[#161B32] to-[#111526] hover:from-[#1B213E] border border-emerald-500/35 text-left transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 shrink-0">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-bold text-lg text-white">{t.dailyRewards}</div>
                <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                  {save.dailyStreak} {t.dayStreak}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-300 shrink-0">
              {dailyClaimedToday ? t.claimed : t.claim}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            className="rounded-3xl p-6 bg-gradient-to-br from-[#1B1732] to-[#121526] hover:from-[#221D40] border border-amber-500/35 text-left transition-all flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-bold text-lg text-white">{t.rewardsShop}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  +{REWARD_CONFIG.rewardedAdCoins} {t.coins} · {t.wallet} · {t.storeTitle}
                </div>
              </div>
            </div>
            <RubiCoinIcon className="w-6 h-6 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="rounded-2xl p-4 bg-[#121526] hover:bg-[#171B30] border border-slate-800 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">{t.howToPlay}</div>
                <div className="text-xs text-slate-400">{t.allChapters}</div>
              </div>
            </div>
            <span className="text-xs font-semibold text-sky-300">{t.openAction}</span>
          </button>
        </aside>
      </main>
    </div>
  );
};
