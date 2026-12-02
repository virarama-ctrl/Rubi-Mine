import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Check,
  Crown,
  Eye,
  KeyRound,
  Lightbulb,
  Palette,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tv,
  Undo2,
  Wallet,
} from 'lucide-react';
import {
  BOARD_THEMES,
  CURRENCY_POLICY,
  PLAY_BILLING_CATALOG,
  REWARD_CONFIG,
  SUBSCRIPTION_ARCHITECTURE,
  getRemainingDailyAds,
} from '../game/monetizationConfig';
import { ECONOMY_CONFIG } from '../game/rules';
import {
  BoardThemeId,
  BoosterType,
  Language,
  PlayerSaveData,
  RewardedAdTrack,
  ValidationPopupRequest,
} from '../game/types';
import { PlayProductDetails } from '../services/billingService';
import { Translations } from '../services/i18n';
import { ACHIEVEMENTS, getAchievementProgress } from '../services/storage';
import { RubiCoinIcon } from './LogoEmblem';

export type RewardsHubTab = 'rewards' | 'wallet' | 'store';

interface RewardsShopScreenProps {
  t: Translations;
  language: Language;
  save: PlayerSaveData;
  todayKey: string;
  initialTab?: RewardsHubTab;
  nativeBillingAvailable: boolean;
  livePrices: Record<string, PlayProductDetails>;
  billingBusyProductId: string | null;
  restoringPurchases: boolean;
  onWatchRewardedTrack: (track: RewardedAdTrack) => void;
  onBuyBooster: (booster: BoosterType, price: number) => boolean;
  onBuyLevelKeyWithCoins: () => boolean;
  onPurchasePlayProduct: (productId: string) => void;
  onRestorePurchases: () => void;
  onSelectTheme: (themeId: BoardThemeId) => void;
  onClaimAchievement: (achievementId: string, rewardCoins: number, rewardKeys?: number) => void;
  onNotifyPopup: (req: ValidationPopupRequest) => void;
  onBack: () => void;
}

export const RewardsShopScreen: React.FC<RewardsShopScreenProps> = ({
  t,
  language,
  save,
  todayKey,
  initialTab = 'rewards',
  nativeBillingAvailable,
  livePrices,
  billingBusyProductId,
  restoringPurchases,
  onWatchRewardedTrack,
  onBuyBooster,
  onBuyLevelKeyWithCoins,
  onPurchasePlayProduct,
  onRestorePurchases,
  onSelectTheme,
  onClaimAchievement,
  onNotifyPopup,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<RewardsHubTab>(initialTab);
  const remainingDailyAds = getRemainingDailyAds(save, todayKey);

  const boosterItems: {
    key: BoosterType;
    name: string;
    price: number;
    owned: number;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'hint',
      name: t.basicHint,
      price: ECONOMY_CONFIG.BOOSTER_PRICES.hint,
      owned: save.boosters.hint,
      icon: <Lightbulb className="w-5 h-5 text-amber-400" />,
    },
    {
      key: 'undo',
      name: t.undo,
      price: ECONOMY_CONFIG.BOOSTER_PRICES.undo,
      owned: save.boosters.undo,
      icon: <Undo2 className="w-5 h-5 text-sky-400" />,
    },
    {
      key: 'shuffle',
      name: t.revealPair,
      price: ECONOMY_CONFIG.BOOSTER_PRICES.shuffle,
      owned: save.boosters.shuffle,
      icon: <Eye className="w-5 h-5 text-emerald-400" />,
    },
    {
      key: 'extraMoves',
      name: t.extraMoves,
      price: ECONOMY_CONFIG.BOOSTER_PRICES.extraMoves,
      owned: save.boosters.extraMoves,
      icon: <PlusCircle className="w-5 h-5 text-rose-400" />,
    },
  ];

  const handleBuyBoosterClick = (key: BoosterType, name: string, price: number) => {
    const ok = onBuyBooster(key, price);
    if (ok) {
      onNotifyPopup({
        code: `buy_${key}_ok`,
        type: 'success',
        title: t.validationTitles.rewardGranted,
        message: `${name} +1`,
        force: true,
      });
    } else {
      onNotifyPopup({
        code: 'insufficient_coins',
        type: 'warning',
        title: t.validationTitles.warning,
        message: t.insufficientCoins,
        force: true,
      });
    }
  };

  const handleBuyKeyClick = () => {
    const ok = onBuyLevelKeyWithCoins();
    if (ok) {
      onNotifyPopup({
        code: 'buy_key_ok',
        type: 'success',
        title: t.validationTitles.rewardGranted,
        message: `${t.levelKeys} +1`,
        force: true,
      });
    } else {
      onNotifyPopup({
        code: 'insufficient_coins',
        type: 'warning',
        title: t.validationTitles.warning,
        message: t.insufficientCoins,
        force: true,
      });
    }
  };

  const formatTxReason = (reason: string) =>
    reason
      .replace(/^level_clear_/, `${t.level} `)
      .replace(/^chapter_(\d+)_chest$/, `${t.chapter} $1`)
      .replace(/^buy_booster_/, `${t.hints}: `)
      .replace(/^achievement_ach_/, `${t.achievements}: `)
      .replace(/_/g, ' ');

  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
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
          <h1 className="font-display font-bold text-lg sm:text-xl text-white truncate">
            {t.rewardsShop}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-2.5 sm:px-3 py-2 rounded-xl bg-[#151829] border border-violet-500/35 flex items-center gap-1.5 font-mono-num text-xs sm:text-sm font-bold text-violet-300">
            <KeyRound className="w-4 h-4 text-violet-400" />
            <span>{save.levelKeys}</span>
          </div>
          <div className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#151829] border border-amber-500/35 flex items-center gap-1.5 font-mono-num text-xs sm:text-sm font-bold text-amber-300">
            <RubiCoinIcon className="w-4 h-4" />
            <span>{save.coins}</span>
          </div>
        </div>
      </header>

      {/* Primary 3-Tab Commercial Bar */}
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#121526] border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('rewards')}
            className={`min-h-[48px] sm:min-h-[44px] px-1.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'rewards'
                ? 'bg-rose-600 text-white'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Tv className="w-4 h-4 shrink-0" />
            <span className="leading-tight text-center">
              {language === 'en' ? (
                <>
                  <span className="sm:hidden">Rewards</span>
                  <span className="hidden sm:inline">{t.rewardCenter}</span>
                </>
              ) : (
                t.rewardCenter
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wallet')}
            className={`min-h-[48px] sm:min-h-[44px] px-1.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'wallet'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span className="leading-tight text-center">
              {language === 'en' ? (
                <>
                  <span className="sm:hidden">Wallet</span>
                  <span className="hidden sm:inline">{t.wallet}</span>
                </>
              ) : (
                t.wallet
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`min-h-[48px] sm:min-h-[44px] px-1.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-sm font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'store'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="leading-tight text-center">
              {language === 'en' ? (
                <>
                  <span className="sm:hidden">Store</span>
                  <span className="hidden sm:inline">{t.storeTitle}</span>
                </>
              ) : (
                t.storeTitle
              )}
            </span>
          </button>
        </div>
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6 pb-12">
        {/* TAB 1: REWARD CENTER (AdMob Rewarded Tracks + Achievements) */}
        {activeTab === 'rewards' && (
          <>
            <section className="rounded-3xl p-5 sm:p-6 bg-[#121526] border border-violet-500/35 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                    <Tv className="w-5 h-5 text-violet-400" />
                    <span>{t.adDisclosureTitle}</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t.adDisclosureOptInNote}</p>
                </div>
                <span className="text-xs font-mono-num text-emerald-300 bg-emerald-950/40 border border-emerald-500/35 px-3 py-1.5 rounded-xl">
                  {t.adDailyRemaining}: {remainingDailyAds}/{REWARD_CONFIG.dailyRewardedAdLimit}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* 1 Ad -> 10 RUBI COINS */}
                <div className="rounded-2xl p-4 bg-[#181C32] border border-amber-500/30 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <RubiCoinIcon className="w-6 h-6" />
                      <span className="text-xs font-mono-num text-amber-300 font-bold">
                        1 Ad → +{REWARD_CONFIG.rewardedAdCoins}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-white mt-2">
                      {t.adTrackCoinsTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{t.adTrackCoinsDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onWatchRewardedTrack('coins')}
                    className="min-h-[44px] w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Tv className="w-4 h-4" />
                    <span>{t.watchAd}</span>
                  </button>
                </div>

                {/* 2 Ads -> 1 Path Hint */}
                <div className="rounded-2xl p-4 bg-[#181C32] border border-emerald-500/30 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <Lightbulb className="w-6 h-6 text-emerald-400" />
                      <span className="text-xs font-mono-num text-emerald-300 font-bold">
                        {save.adHintProgress}/{REWARD_CONFIG.adsRequiredForHint} Ads
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-white mt-2">
                      {t.adTrackHintTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{t.adTrackHintDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onWatchRewardedTrack('hint')}
                    className="min-h-[44px] w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Tv className="w-4 h-4" />
                    <span>{t.watchAd}</span>
                  </button>
                </div>

                {/* 3 Ads -> 1 Level Key */}
                <div className="rounded-2xl p-4 bg-[#181C32] border border-violet-500/35 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <KeyRound className="w-6 h-6 text-violet-400" />
                      <span className="text-xs font-mono-num text-violet-300 font-bold">
                        {save.adKeyProgress}/{REWARD_CONFIG.adsRequiredForKey} Ads
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-white mt-2">
                      {t.adTrackKeyTitle}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{t.adTrackKeyDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onWatchRewardedTrack('key')}
                    className="min-h-[44px] w-full rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Tv className="w-4 h-4" />
                    <span>{t.watchAd}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Expanded 1,000-Level Achievements */}
            <section>
              <h2 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2">
                <Award className="w-5 h-5 text-rose-400" />
                <span>{t.achievements}</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ACHIEVEMENTS.map((ach) => {
                  const progress = getAchievementProgress(save, ach);
                  const unlocked = progress >= ach.target;
                  const isClaimed = save.claimedAchievements.includes(ach.id);
                  const pct = Math.min(100, Math.round((progress / ach.target) * 100));

                  return (
                    <div
                      key={ach.id}
                      className="rounded-2xl p-4 bg-[#121526] border border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-display font-bold text-sm sm:text-base text-white truncate">
                          {language === 'ta' ? ach.titleTa : ach.titleEn}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {language === 'ta' ? ach.descriptionTa : ach.descriptionEn}
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[11px] font-mono-num text-slate-400">
                            {Math.min(progress, ach.target)}/{ach.target}
                          </span>
                        </div>
                      </div>

                      {isClaimed ? (
                        <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 shrink-0">
                          <Check className="w-4 h-4" />
                          {t.claimed}
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() =>
                            onClaimAchievement(ach.id, ach.rewardCoins, ach.rewardKeys)
                          }
                          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {t.claim} +{ach.rewardCoins}
                          {ach.rewardKeys ? ` · +${ach.rewardKeys}🔑` : ''}
                        </button>
                      ) : (
                        <div className="text-right text-xs font-mono-num text-amber-300/85 shrink-0">
                          <div>+{ach.rewardCoins}</div>
                          {ach.rewardKeys && (
                            <div className="text-[11px] text-violet-300">+{ach.rewardKeys} Key</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: RUBI WALLET & TRANSACTION HISTORY */}
        {activeTab === 'wallet' && (
          <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-3xl p-5 bg-gradient-to-br from-[#1C172D] to-[#121526] border border-amber-500/35">
                <div className="text-xs text-slate-400">{t.rubiCoins}</div>
                <div className="mt-2 flex items-center gap-2.5">
                  <RubiCoinIcon className="w-8 h-8" />
                  <span className="font-mono-num font-extrabold text-3xl text-amber-300">
                    {save.coins}
                  </span>
                </div>
              </div>

              <div className="rounded-3xl p-5 bg-[#121526] border border-violet-500/35">
                <div className="text-xs text-slate-400">{t.levelKeys}</div>
                <div className="mt-2 flex items-center gap-2.5">
                  <KeyRound className="w-7 h-7 text-violet-400" />
                  <span className="font-mono-num font-extrabold text-3xl text-white">
                    {save.levelKeys}
                  </span>
                </div>
              </div>

              <div className="rounded-3xl p-5 bg-[#121526] border border-slate-800 flex flex-col justify-between">
                <div className="text-xs text-slate-400">{t.hints}</div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-mono-num text-slate-200">
                  <span>{t.basicHint}: {save.boosters.hint}</span>
                  <span>{t.undo}: {save.boosters.undo}</span>
                  <span>{t.revealPair}: {save.boosters.shuffle}</span>
                  <span>{t.extraMoves}: {save.boosters.extraMoves}</span>
                </div>
              </div>
            </section>

            {/* Non-transferable virtual currency policy */}
            <section className="rounded-2xl p-4 bg-[#121526] border border-slate-800 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-white">{t.currencyPolicyTitle}</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {language === 'ta' ? CURRENCY_POLICY.noticeTa : CURRENCY_POLICY.noticeEn}
                </p>
              </div>
            </section>

            {/* Transaction Ledger */}
            <section className="rounded-3xl p-5 bg-[#121526] border border-slate-800">
              <h2 className="font-display font-bold text-base sm:text-lg text-white mb-4">
                {t.transactionHistory}
              </h2>

              {save.transactions.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">{t.noTransactions}</p>
              ) : (
                <div className="flex flex-col divide-y divide-slate-800/80 max-h-[420px] overflow-y-auto pr-1">
                  {save.transactions.map((tx) => {
                    const isCredit = tx.delta >= 0;
                    return (
                      <div
                        key={tx.id}
                        className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-white capitalize truncate">
                              {formatTxReason(tx.reason)}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              {new Date(tx.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0 font-mono-num">
                          <div
                            className={`font-bold ${
                              isCredit ? 'text-emerald-400' : 'text-rose-300'
                            }`}
                          >
                            {isCredit ? `+${tx.delta}` : tx.delta}
                          </div>
                          {typeof tx.balanceAfter === 'number' && (
                            <div className="text-[10px] text-slate-500">
                              = {tx.balanceAfter}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 3: STORE, BOOSTERS, GOOGLE PLAY BILLING, THEMES & FUTURE SUBSCRIPTIONS */}
        {activeTab === 'store' && (
          <>
            {/* In-Game Coin Store: Boosters + Level Key */}
            <section>
              <h2 className="font-display font-bold text-lg text-white mb-3">
                {t.hints} & {t.levelKeys} ({t.rubiCoins})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {boosterItems.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-2xl p-4 bg-[#121526] border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      {item.icon}
                      <span className="text-xs font-mono-num text-slate-400">{item.owned}×</span>
                    </div>
                    <div className="font-display font-bold text-sm text-white">{item.name}</div>
                    <button
                      type="button"
                      onClick={() => handleBuyBoosterClick(item.key, item.name, item.price)}
                      className={`min-h-[42px] w-full px-3 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        save.coins >= item.price
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      <RubiCoinIcon className="w-4 h-4" />
                      <span>{item.price}</span>
                    </button>
                  </div>
                ))}

                {/* Buy Level Key with RUBI COINS */}
                <div className="rounded-2xl p-4 bg-[#121526] border border-violet-500/35 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <KeyRound className="w-5 h-5 text-violet-400" />
                    <span className="text-xs font-mono-num text-violet-300">
                      {save.levelKeys}×
                    </span>
                  </div>
                  <div className="font-display font-bold text-sm text-white">{t.levelKeys}</div>
                  <button
                    type="button"
                    onClick={handleBuyKeyClick}
                    className={`min-h-[42px] w-full px-3 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                      save.coins >= REWARD_CONFIG.levelKeyCoinPrice
                        ? 'bg-violet-600 hover:bg-violet-500 text-white'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    <RubiCoinIcon className="w-4 h-4" />
                    <span>{REWARD_CONFIG.levelKeyCoinPrice}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Crystal Board Themes */}
            <section className="rounded-3xl p-5 bg-[#121526] border border-slate-800">
              <h2 className="font-display font-bold text-base text-white flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-amber-400" />
                <span>{t.boardThemesTitle}</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((themeId) => {
                  const theme = BOARD_THEMES[themeId];
                  const unlocked = !theme.requiresPack || save.entitlements.themePack;
                  const active = save.activeTheme === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => onSelectTheme(themeId)}
                      className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1C213B] border-amber-400'
                          : 'bg-[#0D101C] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-4 h-4 rounded-full border border-white/25"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        <span className="text-[10px] font-bold text-slate-300">
                          {active
                            ? t.themeActiveLabel
                            : unlocked
                            ? t.ok
                            : t.themeLockedLabel}
                        </span>
                      </div>
                      <div className="font-semibold text-xs text-white mt-2">
                        {language === 'ta' ? theme.nameTa : theme.nameEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Google Play Billing Product Catalog */}
            <section className="rounded-3xl p-5 sm:p-6 bg-[#121526] border border-slate-800 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-400" />
                    <span>{t.playBillingSectionTitle}</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">{t.playBillingWebNotice}</p>
                </div>

                <button
                  type="button"
                  disabled={restoringPurchases}
                  onClick={onRestorePurchases}
                  className="min-h-[42px] px-4 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${restoringPurchases ? 'animate-spin' : ''}`} />
                  <span>{t.restorePurchases}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {PLAY_BILLING_CATALOG.map((product) => {
                  const isOwned =
                    (product.grant.entitlement === 'adFree' && save.entitlements.adFree) ||
                    (product.grant.entitlement === 'bonusPack' && save.entitlements.bonusPack) ||
                    (product.grant.entitlement === 'themePack' && save.entitlements.themePack);
                  const liveDetail = livePrices[product.productId];
                  const isBusy = billingBusyProductId === product.productId;

                  return (
                    <div
                      key={product.productId}
                      className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                        product.productType === 'inapp_non_consumable'
                          ? 'bg-[#17162E] border-amber-500/35'
                          : 'bg-[#0E1120] border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-white">
                            {language === 'ta' ? product.titleTa : product.titleEn}
                          </span>
                          {isOwned && (
                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-md">
                              {t.ownedBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {language === 'ta' ? product.descriptionTa : product.descriptionEn}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isOwned || isBusy}
                        onClick={() => onPurchasePlayProduct(product.productId)}
                        className={`min-h-[42px] w-full px-3 py-2 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                          isOwned
                            ? 'bg-emerald-950/40 text-emerald-300 cursor-default'
                            : nativeBillingAvailable
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-[#1A1F36] hover:bg-[#232A48] text-slate-300 border border-slate-700'
                        }`}
                      >
                        {isOwned
                          ? t.ownedBadge
                          : isBusy
                          ? t.playBillingVerifying
                          : liveDetail?.formattedPrice ||
                            (nativeBillingAvailable
                              ? product.referencePriceLabel
                              : t.playBillingUnavailableBtn)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Phase 7: Future Subscriptions Preview (Explicitly Disabled at Launch) */}
            <section className="rounded-3xl p-5 bg-[#101322] border border-slate-800/90">
              <div className="flex items-center gap-2 text-slate-300 font-display font-bold text-sm">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <span>{t.subscriptionComingSoonTitle}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {language === 'ta'
                  ? SUBSCRIPTION_ARCHITECTURE.noticeTa
                  : SUBSCRIPTION_ARCHITECTURE.noticeEn}
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
