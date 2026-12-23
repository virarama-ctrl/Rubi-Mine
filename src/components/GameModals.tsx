import React from 'react';
import {
  AlertCircle,
  BookOpen,
  Coins,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Tv,
  X,
} from 'lucide-react';
import { REWARD_CONFIG } from '../game/monetizationConfig';
import { AdLifecycleState } from '../game/types';
import { Translations } from '../services/i18n';

interface GameOverModalProps {
  t: Translations;
  reason: 'moves' | 'time';
  coins: number;
  onBuyExtraMoves: () => void;
  onWatchAdExtraMoves: () => void;
  onRetry: () => void;
  onMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  t,
  reason,
  coins,
  onBuyExtraMoves,
  onWatchAdExtraMoves,
  onRetry,
  onMenu,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={t.levelFailed}
    className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
  >
    <div className="w-full max-w-md rounded-3xl p-6 sm:p-7 bg-[#151829] border border-rose-500/40 shadow-2xl text-center">
      <h2 className="font-display font-extrabold text-2xl text-white">{t.levelFailed}</h2>
      <p className="text-sm text-rose-300 mt-1">
        {reason === 'moves' ? t.outOfMoves : t.timeExpired}
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {reason === 'moves' && (
          <>
            <button
              type="button"
              onClick={onWatchAdExtraMoves}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Tv className="w-4 h-4" />
              <span>
                {t.watchAd} ({t.extraMoves})
              </span>
            </button>

            <button
              type="button"
              disabled={coins < REWARD_CONFIG.boosterCoinPrices.extraMoves}
              onClick={onBuyExtraMoves}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-amber-600/90 hover:bg-amber-500 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              <span>
                {t.extraMoves} · {REWARD_CONFIG.boosterCoinPrices.extraMoves} {t.coins}
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          data-start="true"
          onClick={onRetry}
          className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t.tryAgain}</span>
        </button>

        <button
          type="button"
          onClick={onMenu}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] text-slate-200 text-sm font-medium cursor-pointer"
        >
          {t.home}
        </button>
      </div>
    </div>
  </div>
);

interface PauseModalProps {
  t: Translations;
  onResume: () => void;
  onRestart: () => void;
  onMap: () => void;
  onMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  t,
  onResume,
  onRestart,
  onMap,
  onMenu,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={t.pause}
    className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
  >
    <div className="w-full max-w-sm rounded-3xl p-6 bg-[#151829] border border-slate-700 shadow-2xl text-center">
      <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-amber-300 mb-3">
        <Pause className="w-6 h-6" />
      </div>
      <h2 className="font-display font-bold text-2xl text-white">{t.pause}</h2>

      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onResume}
          className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{t.resume}</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] text-slate-100 font-semibold cursor-pointer"
        >
          {t.restart}
        </button>
        <button
          type="button"
          onClick={onMap}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] text-slate-100 font-semibold cursor-pointer"
        >
          {t.levelMap}
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="w-full min-h-[44px] px-5 py-2 rounded-xl bg-transparent hover:bg-white/5 text-slate-300 text-sm cursor-pointer"
        >
          {t.home}
        </button>
      </div>
    </div>
  </div>
);

interface RewardedAdDisclosureModalProps {
  t: Translations;
  rewardLabel: string;
  rewardDetail: string;
  remainingDailyAds: number;
  dailyLimit: number;
  adState: AdLifecycleState;
  nativeAvailable: boolean;
  errorMessage?: string | null;
  onStartAd: () => void;
  onClose: () => void;
}

/**
 * Compliant Google AdMob Rewarded Ad Opt-In & Lifecycle Disclosure Modal.
 * Explicitly discloses exact reward, daily cap, and native Android SDK status.
 * NEVER simulates fake ad playback or grants fake rewards on web preview.
 */
export const RewardedAdDisclosureModal: React.FC<RewardedAdDisclosureModalProps> = ({
  t,
  rewardLabel,
  rewardDetail,
  remainingDailyAds,
  dailyLimit,
  adState,
  nativeAvailable,
  errorMessage,
  onStartAd,
  onClose,
}) => {
  const isBusy = adState === 'loading' || adState === 'loaded' || adState === 'displayed';
  const isCapReached = remainingDailyAds <= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.adDisclosureTitle}
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl p-6 bg-[#141728] border border-violet-500/40 shadow-2xl">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span className="font-semibold text-violet-300">{t.adDisclosureTitle}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl p-5 bg-[#0B0D18] border border-slate-800 text-center">
          <Tv className="w-9 h-9 text-violet-400 mx-auto mb-2.5" />
          <h3 className="font-display font-bold text-lg text-white">{rewardLabel}</h3>
          <p className="text-xs text-amber-300 mt-1">{rewardDetail}</p>
          <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
            {t.adDisclosureOptInNote}
          </p>
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono-num text-slate-300">
            <span>{t.adDailyRemaining}</span>
            <strong className={isCapReached ? 'text-rose-400' : 'text-emerald-400'}>
              {remainingDailyAds}/{dailyLimit}
            </strong>
          </div>
        </div>

        {!nativeAvailable && (
          <div className="mt-4 rounded-xl p-3.5 bg-amber-950/35 border border-amber-500/40 text-left flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-amber-200">{t.adUnavailableWebTitle}</div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                {t.adUnavailableWebBody}
              </p>
            </div>
          </div>
        )}

        {errorMessage && nativeAvailable && (
          <div className="mt-3 rounded-xl p-3 bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {nativeAvailable && !isCapReached && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onStartAd}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.adLoading}</span>
                </>
              ) : (
                <>
                  <Tv className="w-4 h-4" />
                  <span>{t.adStartWatch}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};

interface CoinSpendAdUnlockModalProps {
  t: Translations;
  featureName: string;
  coinCost: number;
  currentBalance: number;
  remainingDailyAds: number;
  dailyLimit: number;
  adState: AdLifecycleState;
  nativeAvailable: boolean;
  errorMessage?: string | null;
  onWatchAdUnlock: () => void;
  onCancel: () => void;
}

/**
 * Single-use Rewarded Ad Unlock confirmation modal shown before any coin-spending
 * feature or gated gameplay utility executes. Never deducts coins prior to
 * verified ad completion and never simulates ads on web preview.
 */
export const CoinSpendAdUnlockModal: React.FC<CoinSpendAdUnlockModalProps> = ({
  t,
  featureName,
  coinCost,
  currentBalance,
  remainingDailyAds,
  dailyLimit,
  adState,
  nativeAvailable,
  errorMessage,
  onWatchAdUnlock,
  onCancel,
}) => {
  const isBusy = adState === 'loading' || adState === 'loaded' || adState === 'displayed';
  const isCapReached = remainingDailyAds <= 0;
  const insufficientCoins = coinCost > 0 && currentBalance < coinCost;
  const canStartAd = nativeAvailable && !isCapReached && !insufficientCoins;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.unlockSpendTitle}
      data-testid="coin-spend-ad-unlock-modal"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl p-6 bg-[#141728] border border-amber-500/45 shadow-2xl">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span className="font-semibold text-amber-300">{t.unlockSpendTitle}</span>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.cancel}
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl p-5 bg-[#0B0D18] border border-slate-800 text-center">
          <Tv className="w-9 h-9 text-amber-400 mx-auto mb-2.5" />
          <h3 className="font-display font-bold text-lg text-white">{featureName}</h3>
          <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
            {t.unlockSpendSubtitle}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-left font-mono-num">
            <div className="rounded-xl p-3 bg-[#121629] border border-amber-500/30">
              <div className="text-[10px] text-slate-400">{t.unlockSpendCostLabel}</div>
              <div className="mt-0.5 text-sm font-bold text-amber-300 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>{coinCost > 0 ? `${coinCost} ${t.coins}` : t.unlockSpendFreeNote}</span>
              </div>
            </div>
            <div className="rounded-xl p-3 bg-[#121629] border border-slate-700/80">
              <div className="text-[10px] text-slate-400">{t.unlockSpendBalanceLabel}</div>
              <div
                className={`mt-0.5 text-sm font-bold ${
                  insufficientCoins ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {currentBalance} {t.coins}
              </div>
            </div>
          </div>

          <p className="text-[10px] text-slate-400 mt-3">{t.unlockSpendOneTimeNote}</p>

          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono-num text-slate-300">
            <span>{t.adDailyRemaining}</span>
            <strong className={isCapReached ? 'text-rose-400' : 'text-emerald-400'}>
              {remainingDailyAds}/{dailyLimit}
            </strong>
          </div>
        </div>

        {insufficientCoins && (
          <div className="mt-3 rounded-xl p-3 bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{t.unlockSpendInsufficient}</span>
          </div>
        )}

        {!nativeAvailable && !insufficientCoins && (
          <div className="mt-3 rounded-xl p-3.5 bg-amber-950/35 border border-amber-500/40 text-left flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-amber-200">{t.adUnavailableWebTitle}</div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                {t.adUnavailableWebBody}
              </p>
            </div>
          </div>
        )}

        {errorMessage && nativeAvailable && (
          <div className="mt-3 rounded-xl p-3 bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {canStartAd && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onWatchAdUnlock}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.adLoading}</span>
                </>
              ) : (
                <>
                  <Tv className="w-4 h-4" />
                  <span>{t.watchAdUnlockBtn}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface HowToPlayModalProps {
  t: Translations;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ t, onClose }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={t.howToPlayTitle}
    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
  >
    <div className="w-full max-w-lg rounded-3xl p-6 bg-[#141728] border border-emerald-500/35 shadow-2xl">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-emerald-400" />
          <h2 className="font-display font-bold text-lg text-white">{t.howToPlayTitle}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <ol className="mt-4 space-y-3">
        {t.howToPlaySteps.map((step, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 rounded-xl p-3 bg-[#0D101D] border border-slate-800/80 text-xs sm:text-sm text-slate-200 leading-relaxed"
          >
            <span className="w-6 h-6 rounded-lg bg-rose-600/25 border border-rose-500/40 text-rose-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 rounded-xl p-3 bg-emerald-950/35 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-200">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{t.freeToPlayBanner}</span>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-bold text-sm cursor-pointer"
      >
        {t.ok}
      </button>
    </div>
  </div>
);
