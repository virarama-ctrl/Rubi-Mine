import React, { useState } from 'react';
import { ArrowLeft, Check, KeyRound, Layers, Star } from 'lucide-react';
import {
  DIFFICULTY_RANGES,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from '../game/monetizationConfig';
import { DifficultyTier, PlayerSaveData } from '../game/types';
import { Translations } from '../services/i18n';
import { computePlayerStats } from '../services/storage';
import { RubiCoinIcon } from './LogoEmblem';

interface ProfileLeaderboardScreenProps {
  t: Translations;
  save: PlayerSaveData;
  onUpdateNickname: (nickname: string) => void;
  onBack: () => void;
}

const TIERS: DifficultyTier[] = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Master'];

export const ProfileLeaderboardScreen: React.FC<ProfileLeaderboardScreenProps> = ({
  t,
  save,
  onUpdateNickname,
  onBack,
}) => {
  const [nickname, setNickname] = useState(save.nickname);
  const [savedNotice, setSavedNotice] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const stats = computePlayerStats(save);
  const initials = (save.nickname || 'C').slice(0, 1).toUpperCase();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickname.trim().slice(0, 24) || 'Crystal Miner';
    setNickname(cleaned);
    onUpdateNickname(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const tierProgress = TIERS.map((tier) => {
    const { start, end } = DIFFICULTY_RANGES[tier];
    const total = end - start + 1;
    let cleared = 0;
    let stars = 0;
    for (let id = start; id <= end; id++) {
      const p = save.levelProgress[id];
      if (p?.completed) {
        cleared++;
        stars += p.stars || 0;
      }
    }
    return { tier, start, end, total, cleared, stars };
  });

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
          <h1 className="font-display font-bold text-lg sm:text-xl text-white">
            {t.profile}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-2 rounded-xl bg-[#151829] border border-violet-500/35 flex items-center gap-1.5 font-mono-num text-sm font-bold text-violet-300">
            <KeyRound className="w-4 h-4 text-violet-400" />
            <span>{save.levelKeys}</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#151829] border border-amber-500/35 flex items-center gap-2 font-mono-num text-sm font-bold text-amber-300">
            <RubiCoinIcon className="w-4 h-4" />
            <span>{save.coins}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-3xl p-6 bg-[#121526] border border-slate-800 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            {save.photoUrl && !avatarFailed ? (
              <img
                src={save.photoUrl}
                alt={save.nickname}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-14 h-14 rounded-2xl object-cover border border-amber-400/40"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-600 to-violet-700 flex items-center justify-center font-display font-bold text-xl text-white">
                {initials}
              </div>
            )}
            <div>
              <h2 className="font-display font-bold text-xl text-white">{save.nickname}</h2>
              <div className="text-xs text-emerald-400 mt-0.5 font-mono-num">
                {t.level} {save.currentLevel} / {TOTAL_CAMPAIGN_LEVELS}
              </div>
            </div>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-2">
            <label htmlFor="player-nickname" className="text-xs font-medium text-slate-300">
              {t.playerNickname}
            </label>
            <div className="flex gap-2">
              <input
                id="player-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={24}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0B0D18] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {savedNotice && <Check className="w-4 h-4" />}
                <span>{t.saveChanges}</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl p-3.5 bg-[#0B0D18] border border-slate-800">
              <div className="text-xs text-slate-400">{t.completedLevels}</div>
              <div className="font-mono-num font-bold text-lg text-white mt-1">
                {stats.completedLevels}/{TOTAL_CAMPAIGN_LEVELS}
              </div>
            </div>
            <div className="rounded-2xl p-3.5 bg-[#0B0D18] border border-slate-800">
              <div className="text-xs text-slate-400">{t.totalStars}</div>
              <div className="font-mono-num font-bold text-lg text-amber-300 mt-1">
                {stats.totalStars}
              </div>
            </div>
            <div className="rounded-2xl p-3.5 bg-[#0B0D18] border border-slate-800">
              <div className="text-xs text-slate-400">{t.chapter}</div>
              <div className="font-mono-num font-bold text-lg text-emerald-400 mt-1">
                {stats.completedChapters}/{TOTAL_CHAPTERS}
              </div>
            </div>
          </div>
        </section>

        {/* Authentic 6-Tier Mastery Breakdown (zero fabricated leaderboard rows) */}
        <section className="lg:col-span-6 rounded-3xl p-6 bg-[#121526] border border-slate-800">
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-amber-400" />
            <span>{t.allChapters}</span>
          </h2>

          <div className="flex flex-col gap-3">
            {tierProgress.map((row) => {
              const pct = Math.round((row.cleared / row.total) * 100);
              return (
                <div
                  key={row.tier}
                  className="rounded-2xl p-3.5 bg-[#0B0D18] border border-slate-800/80"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-bold text-white">
                      {t.difficultyLabels[row.tier]}{' '}
                      <span className="text-slate-500 font-mono-num">
                        ({row.start}–{row.end})
                      </span>
                    </span>
                    <div className="flex items-center gap-3 font-mono-num">
                      <span className="text-slate-300">
                        {row.cleared}/{row.total}
                      </span>
                      <span className="text-amber-300 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {row.stars}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
