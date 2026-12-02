import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gift,
  KeyRound,
  Lock,
  Play,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { CHAPTERS } from '../game/chapters';
import { getChapterTheme } from '../game/chapterThemes';
import { getAllBonusVaultLevels, getLevelsForChapter } from '../game/levels';
import {
  DIFFICULTY_RANGES,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_CHAPTERS,
} from '../game/monetizationConfig';
import { DifficultyTier, Language, PlayerSaveData } from '../game/types';
import { Translations } from '../services/i18n';
import { CrystalGemSvg } from './CrystalVisuals';
import { RubiCoinIcon } from './LogoEmblem';

interface LevelMapScreenProps {
  t: Translations;
  language: Language;
  save: PlayerSaveData;
  onSelectLevel: (levelId: number) => void;
  onUnlockCampaignShortcut: (levelId: number) => void;
  onUnlockBonusLevel: (bonusIndex: number) => void;
  onNotifyLocked: () => void;
  onClaimChapterReward: (chapterId: number, rewardCoins: number) => void;
  onBack: () => void;
}

const TIER_ORDER: DifficultyTier[] = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert', 'Master'];

function tierForChapter(chapterId: number): DifficultyTier {
  if (chapterId <= 10) return 'Beginner';
  if (chapterId <= 25) return 'Easy';
  if (chapterId <= 45) return 'Medium';
  if (chapterId <= 65) return 'Hard';
  if (chapterId <= 85) return 'Expert';
  return 'Master';
}

export const LevelMapScreen: React.FC<LevelMapScreenProps> = ({
  t,
  language,
  save,
  onSelectLevel,
  onUnlockCampaignShortcut,
  onUnlockBonusLevel,
  onNotifyLocked,
  onClaimChapterReward,
  onBack,
}) => {
  const initialChapter = Math.min(TOTAL_CHAPTERS, Math.max(1, Math.ceil(save.currentLevel / 10)));
  const [activeTab, setActiveTab] = useState<DifficultyTier | 'bonus'>(() =>
    tierForChapter(initialChapter)
  );
  const [selectedChapterId, setSelectedChapterId] = useState<number>(initialChapter);
  const [jumpInput, setJumpInput] = useState('');

  const tierChapters = useMemo(() => {
    if (activeTab === 'bonus') return [];
    const range = DIFFICULTY_RANGES[activeTab];
    return CHAPTERS.filter(
      (c) => c.id >= range.startChapter && c.id <= range.endChapter
    );
  }, [activeTab]);

  const activeChapter = useMemo(() => {
    if (activeTab === 'bonus') return null;
    const found = tierChapters.find((c) => c.id === selectedChapterId);
    return found || tierChapters[0] || CHAPTERS[0];
  }, [activeTab, selectedChapterId, tierChapters]);

  const activeChapterTheme = useMemo(
    () => (activeChapter ? getChapterTheme(activeChapter.id) : null),
    [activeChapter]
  );

  const activeChapterLevels = useMemo(
    () => (activeChapter ? getLevelsForChapter(activeChapter.id) : []),
    [activeChapter]
  );

  const bonusLevels = useMemo(
    () => (activeTab === 'bonus' ? getAllBonusVaultLevels() : []),
    [activeTab]
  );

  const handleSelectTier = (tier: DifficultyTier | 'bonus') => {
    setActiveTab(tier);
    if (tier !== 'bonus') {
      const range = DIFFICULTY_RANGES[tier];
      if (selectedChapterId < range.startChapter || selectedChapterId > range.endChapter) {
        setSelectedChapterId(range.startChapter);
      }
    }
  };

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(jumpInput.trim());
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > TOTAL_CAMPAIGN_LEVELS) {
      return;
    }
    const targetLevel = Math.floor(parsed);
    const targetChapter = Math.ceil(targetLevel / 10);
    setActiveTab(tierForChapter(targetChapter));
    setSelectedChapterId(targetChapter);
    setJumpInput('');
  };

  const completedInChapter = activeChapterLevels.filter(
    (l) => save.levelProgress[l.id]?.completed
  ).length;
  const starsInChapter = activeChapterLevels.reduce(
    (acc, l) => acc + (save.levelProgress[l.id]?.stars ?? 0),
    0
  );
  const isChapterComplete = completedInChapter === 10;
  const isRewardClaimed = activeChapter
    ? save.claimedChapterRewards.includes(activeChapter.id)
    : false;

  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#090A12]/95 border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.back}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-200 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-lg sm:text-xl text-white truncate">
              {t.levelMap}
            </h1>
            <p className="text-xs text-slate-400 truncate">{t.allChapters}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            aria-label={t.levelKeys}
            className="px-2.5 sm:px-3 py-2 rounded-xl bg-[#151829] border border-violet-500/35 flex items-center gap-1.5 font-mono-num text-xs sm:text-sm font-bold text-violet-300"
          >
            <KeyRound className="w-4 h-4 text-violet-400" />
            <span>{save.levelKeys}</span>
          </div>
          <div className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#151829] border border-amber-500/35 flex items-center gap-1.5 font-mono-num text-xs sm:text-sm font-bold text-amber-300">
            <RubiCoinIcon className="w-4 h-4" />
            <span>{save.coins}</span>
          </div>
        </div>
      </header>

      {/* Difficulty Tier Bar + Quick Jump */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex flex-col gap-3">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap pb-1">
            {TIER_ORDER.map((tier) => {
              const range = DIFFICULTY_RANGES[tier];
              const isActive = activeTab === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleSelectTier(tier)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-rose-600 text-white shadow-[0_0_16px_rgba(225,29,72,0.35)]'
                      : 'bg-[#151829] text-slate-300 hover:bg-[#1E233C] border border-slate-800'
                  }`}
                >
                  {t.difficultyLabels[tier]}{' '}
                  <span className="font-mono-num opacity-80">
                    ({range.start}–{range.end})
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleSelectTier('bonus')}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'bonus'
                  ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(124,58,237,0.4)]'
                  : 'bg-[#151829] text-violet-300 hover:bg-[#1E233C] border border-violet-500/35'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.bonusVault} (20)</span>
            </button>
          </div>

          <form onSubmit={handleQuickJump} className="flex items-center gap-2 max-w-sm">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={TOTAL_CAMPAIGN_LEVELS}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder={t.quickJumpLabel}
                aria-label={t.quickJumpLabel}
                className="w-full min-h-[40px] pl-8 pr-3 rounded-xl bg-[#121526] border border-slate-700 text-xs font-mono-num text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
            >
              {t.jumpGo}
            </button>
          </form>
        </div>

        {/* Scoped Chapter Selector for Active Tier */}
        {activeTab !== 'bonus' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tierChapters.map((ch) => {
              const isSelected = activeChapter?.id === ch.id;
              const isPlayerCurrent = ch.id === initialChapter;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChapterId(ch.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-mono-num font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950'
                      : isPlayerCurrent
                      ? 'bg-[#1D223A] text-amber-300 border border-amber-500/40'
                      : 'bg-[#151829] text-slate-300 hover:bg-[#1C2038]'
                  }`}
                >
                  {ch.id}. {language === 'ta' ? ch.nameTa : ch.nameEn}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Chapter 10-Level Grid OR Bonus Vault 20-Level Grid */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-5 pb-12">
        {activeTab !== 'bonus' && activeChapter && activeChapterTheme ? (
          <section
            data-testid="chapter-world-card"
            data-chapter-archetype={activeChapterTheme.archetype}
            className="rounded-3xl p-5 sm:p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(155deg, ${activeChapterTheme.palette.bgDeep} 0%, ${activeChapterTheme.palette.bgMid} 48%, #0E1120 100%)`,
              borderColor: `${activeChapterTheme.palette.frameTrim}66`,
              boxShadow: `0 16px 40px rgba(0,0,0,0.45), inset 0 1px 0 ${activeChapterTheme.palette.frameTrim}33`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
                  <span style={{ color: activeChapterTheme.palette.accentSoft }} className="font-bold">
                    {t.chapter} {activeChapter.id} / {TOTAL_CHAPTERS}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t.difficultyLabels[activeChapter.difficulty]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {language === 'ta'
                      ? activeChapter.mechanicSummaryTa
                      : activeChapter.mechanicSummaryEn}
                  </span>
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white mt-1">
                  {language === 'ta' ? activeChapter.nameTa : activeChapter.nameEn}
                </h2>
                <p className="text-xs text-slate-300/85 mt-0.5">
                  {language === 'ta' ? activeChapter.subtitleTa : activeChapter.subtitleEn}
                </p>
              </div>

              {/* Chapter Signature 3D Gem Preview */}
              <div className="flex items-center gap-3">
                <div
                  data-testid="chapter-gem-preview"
                  className="px-3 py-2 rounded-2xl bg-black/35 border border-white/10 flex items-center gap-1.5"
                >
                  {(['ruby', 'emerald', 'sapphire', 'gold'] as const).map((gemColor) => (
                    <div key={gemColor} className="w-7 h-7">
                      <CrystalGemSvg
                        color={gemColor}
                        connected
                        shape={activeChapterTheme.gemShape}
                        material={activeChapterTheme.gemMaterial}
                        sizeClass="w-full h-full"
                      />
                    </div>
                  ))}
                </div>
                <div className="text-xs font-mono-num text-slate-300">
                  {completedInChapter}/10 · {starsInChapter}/30 ★
                </div>

                {isChapterComplete && !isRewardClaimed ? (
                  <button
                    type="button"
                    onClick={() =>
                      onClaimChapterReward(activeChapter.id, activeChapter.rewardCoins)
                    }
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Gift className="w-4 h-4" />
                    <span>
                      {t.claim} +{activeChapter.rewardCoins}
                    </span>
                  </button>
                ) : isRewardClaimed ? (
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    {t.claimed}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 flex items-center gap-1 font-mono-num">
                    <Gift className="w-3.5 h-3.5 text-amber-400/70" />
                    +{activeChapter.rewardCoins}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
              {activeChapterLevels.map((lvl) => {
                const prog = save.levelProgress[lvl.id];
                const unlockedByProgress = lvl.id <= save.currentLevel;
                const unlockedByKey = save.keyUnlockedLevels.includes(lvl.id);
                const unlocked = unlockedByProgress || unlockedByKey;
                const isCurrent = lvl.id === save.currentLevel;
                const stars = prog?.stars ?? 0;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        onSelectLevel(lvl.id);
                      } else if (save.levelKeys > 0) {
                        onUnlockCampaignShortcut(lvl.id);
                      } else {
                        onNotifyLocked();
                      }
                    }}
                    aria-label={`${t.level} ${lvl.id} ${unlocked ? '' : t.locked}`}
                    className={`min-h-[86px] rounded-2xl p-3 flex flex-col items-center justify-between transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-rose-600/20 border-2 border-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.25)]'
                        : unlocked
                        ? 'bg-[#181C32] hover:bg-[#202642] border border-slate-700/80 text-white'
                        : 'bg-[#0D0F1B] hover:bg-[#131729] border border-slate-800/70 text-slate-500'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-mono-num">
                      <span className="text-slate-400">
                        {lvl.rows}×{lvl.cols}
                      </span>
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      ) : isCurrent ? (
                        <Play className="w-3.5 h-3.5 text-rose-400 fill-current" />
                      ) : prog?.completed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : unlockedByKey ? (
                        <KeyRound className="w-3.5 h-3.5 text-violet-400" />
                      ) : null}
                    </div>

                    <div className="font-display font-bold text-lg font-mono-num">
                      {lvl.id}
                    </div>

                    {unlocked ? (
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] font-semibold text-violet-300/80 flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        <span>{t.unlockWithKey}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Chapter Previous / Next Pager */}
            <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={activeChapter.id <= 1}
                onClick={() => {
                  const prevCh = Math.max(1, activeChapter.id - 1);
                  setActiveTab(tierForChapter(prevCh));
                  setSelectedChapterId(prevCh);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#181C32] hover:bg-[#222845] disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                ← {t.chapter} {Math.max(1, activeChapter.id - 1)}
              </button>
              <span className="text-xs text-slate-400 text-center hidden sm:inline">
                {t.freeToPlayBanner}
              </span>
              <button
                type="button"
                disabled={activeChapter.id >= TOTAL_CHAPTERS}
                onClick={() => {
                  const nextCh = Math.min(TOTAL_CHAPTERS, activeChapter.id + 1);
                  setActiveTab(tierForChapter(nextCh));
                  setSelectedChapterId(nextCh);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#181C32] hover:bg-[#222845] disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {t.chapter} {Math.min(TOTAL_CHAPTERS, activeChapter.id + 1)} →
              </button>
            </div>
          </section>
        ) : (
          /* Bonus Vault 20 Optional Masterwork Puzzles */
          <section className="rounded-3xl p-5 sm:p-6 bg-[#121526] border border-violet-500/35">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div>
                <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  <span>{t.bonusVault}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">{t.bonusVaultSubtitle}</p>
              </div>
              <div className="text-xs font-mono-num text-violet-300 font-bold">
                {save.completedBonusLevels.length}/20 {t.completed}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {bonusLevels.map((lvl) => {
                const idx = lvl.bonusVaultIndex || 1;
                const unlocked =
                  save.entitlements.bonusPack || save.unlockedBonusLevels.includes(idx);
                const done = save.completedBonusLevels.includes(idx);

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() =>
                      unlocked ? onSelectLevel(lvl.id) : onUnlockBonusLevel(idx)
                    }
                    className={`min-h-[92px] rounded-2xl p-3 flex flex-col items-center justify-between transition-all cursor-pointer ${
                      unlocked
                        ? 'bg-[#191633] hover:bg-[#231F47] border border-violet-500/45 text-white'
                        : 'bg-[#0D0F1B] hover:bg-[#15182B] border border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-mono-num">
                      <span>
                        {lvl.rows}×{lvl.cols}
                      </span>
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : unlocked ? (
                        <Play className="w-3.5 h-3.5 text-violet-300 fill-current" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </div>
                    <div className="font-display font-bold text-base text-center">
                      #{idx}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-300">
                      {unlocked ? `+${lvl.coinReward} ${t.coins}` : t.unlockWithKey}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
