import { REWARD_CONFIG } from '../game/monetizationConfig';
import { AdLifecycleState, RewardedAdTrack } from '../game/types';

export type AdPlacement =
  | 'rewarded_coins'
  | 'rewarded_hint'
  | 'rewarded_key'
  | 'rewarded_extra_moves'
  | 'interstitial';

export interface AdUnitConfig {
  androidAppId: string;
  rewardedUnitId: string;
  interstitialUnitId: string;
  bannerUnitId: string;
  interstitialCooldownMs: number;
  interstitialEveryNLevels: number;
  usingOfficialTestIds: boolean;
}

const OFFICIAL_TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const OFFICIAL_TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const OFFICIAL_TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';
const OFFICIAL_TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';

function readPublicEnv(key: string): string | undefined {
  try {
    const meta = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    const val = meta?.[key]?.trim();
    return val ? val : undefined;
  } catch {
    return undefined;
  }
}

const configuredAppId = readPublicEnv('VITE_ADMOB_ANDROID_APP_ID');
const configuredRewardedId = readPublicEnv('VITE_ADMOB_REWARDED_UNIT_ID');
const configuredInterstitialId = readPublicEnv('VITE_ADMOB_INTERSTITIAL_UNIT_ID');
const configuredBannerId = readPublicEnv('VITE_ADMOB_BANNER_UNIT_ID');

/**
 * Official Google AdMob configuration.
 * Defaults strictly to Google's official AdMob Test IDs until production IDs
 * are injected for Android release builds.
 */
export const DEFAULT_ADMOB_TEST_CONFIG: AdUnitConfig = {
  androidAppId: configuredAppId || OFFICIAL_TEST_APP_ID,
  rewardedUnitId: configuredRewardedId || OFFICIAL_TEST_REWARDED_ID,
  interstitialUnitId: configuredInterstitialId || OFFICIAL_TEST_INTERSTITIAL_ID,
  bannerUnitId: configuredBannerId || OFFICIAL_TEST_BANNER_ID,
  interstitialCooldownMs: REWARD_CONFIG.interstitialCooldownMs,
  interstitialEveryNLevels: REWARD_CONFIG.interstitialEveryNLevels,
  usingOfficialTestIds: !configuredAppId && !configuredRewardedId,
};

/**
 * Native Android AdMob WebView/Capacitor bridge interface.
 * Injected by the Android wrapper (`RubiAdMobBridge`) when running inside the
 * native Android app with Google Mobile Ads SDK initialized.
 */
export interface NativeAndroidAdMobBridge {
  isAvailable(): boolean;
  loadRewardedAd(adUnitId: string): Promise<{ loaded: boolean; error?: string }>;
  showRewardedAd(placement: AdPlacement): Promise<{
    earnedReward: boolean;
    rewardTxId?: string;
    dismissed?: boolean;
    error?: string;
  }>;
  showInterstitialAd(adUnitId: string): Promise<{ shown: boolean; error?: string }>;
}

declare global {
  interface Window {
    RubiAndroidAdMob?: NativeAndroidAdMobBridge;
  }
}

export interface RewardedAdExecutionResult {
  state: AdLifecycleState;
  earnedReward: boolean;
  rewardTxId?: string;
  reason?:
    | 'offline'
    | 'web_bridge_unavailable'
    | 'load_failed'
    | 'dismissed_early'
    | 'show_failed'
    | 'sdk_error';
  errorMessage?: string;
}

export function trackToPlacement(track: RewardedAdTrack): AdPlacement {
  switch (track) {
    case 'coins':
      return 'rewarded_coins';
    case 'hint':
      return 'rewarded_hint';
    case 'key':
      return 'rewarded_key';
    case 'extra_moves':
      return 'rewarded_extra_moves';
  }
}

export interface AdService {
  isOnline(): boolean;
  isNativeAdMobAvailable(): boolean;
  canShowInterstitial(completedCountSinceLastAd: number, isAdFree?: boolean): boolean;
  recordInterstitialShown(): void;
  requestRewardedAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult>;
  requestInterstitialAd(isAdFree?: boolean): Promise<{ shown: boolean; state: AdLifecycleState }>;
}

class GameAdManager implements AdService {
  private lastInterstitialAt = 0;

  private getNativeBridge(): NativeAndroidAdMobBridge | null {
    if (typeof window === 'undefined') return null;
    const bridge = window.RubiAndroidAdMob;
    if (!bridge || typeof bridge.isAvailable !== 'function') return null;
    try {
      return bridge.isAvailable() ? bridge : null;
    } catch {
      return null;
    }
  }

  isOnline(): boolean {
    if (typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean') {
      return true;
    }
    return navigator.onLine;
  }

  isNativeAdMobAvailable(): boolean {
    return this.getNativeBridge() !== null;
  }

  canShowInterstitial(completedCountSinceLastAd: number, isAdFree = false): boolean {
    if (isAdFree) return false;
    if (!this.isOnline()) return false;
    if (!this.isNativeAdMobAvailable()) return false;
    if (completedCountSinceLastAd < DEFAULT_ADMOB_TEST_CONFIG.interstitialEveryNLevels) {
      return false;
    }
    return Date.now() - this.lastInterstitialAt >= DEFAULT_ADMOB_TEST_CONFIG.interstitialCooldownMs;
  }

  recordInterstitialShown(): void {
    this.lastInterstitialAt = Date.now();
  }

  /**
   * Executes a compliant Google AdMob Rewarded Ad flow through the Android native bridge.
   * On standard web browsers where the native AdMob SDK is not available, returns
   * `state: 'unavailable'` honestly and NEVER simulates an ad or grants fake rewards.
   */
  async requestRewardedAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult> {
    if (!this.isOnline()) {
      onStateChange?.('failed');
      return { state: 'failed', earnedReward: false, reason: 'offline' };
    }

    const bridge = this.getNativeBridge();
    if (!bridge) {
      onStateChange?.('unavailable');
      return {
        state: 'unavailable',
        earnedReward: false,
        reason: 'web_bridge_unavailable',
      };
    }

    try {
      onStateChange?.('loading');
      const loadRes = await bridge.loadRewardedAd(DEFAULT_ADMOB_TEST_CONFIG.rewardedUnitId);
      if (!loadRes.loaded) {
        onStateChange?.('failed');
        return {
          state: 'failed',
          earnedReward: false,
          reason: 'load_failed',
          errorMessage: loadRes.error,
        };
      }

      onStateChange?.('loaded');
      onStateChange?.('displayed');
      const showRes = await bridge.showRewardedAd(trackToPlacement(track));

      if (showRes.earnedReward && showRes.rewardTxId) {
        onStateChange?.('earned_reward');
        return {
          state: 'earned_reward',
          earnedReward: true,
          rewardTxId: showRes.rewardTxId,
        };
      }

      if (showRes.dismissed) {
        onStateChange?.('dismissed');
        return {
          state: 'dismissed',
          earnedReward: false,
          reason: 'dismissed_early',
        };
      }

      onStateChange?.('failed');
      return {
        state: 'failed',
        earnedReward: false,
        reason: 'show_failed',
        errorMessage: showRes.error,
      };
    } catch (err) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        earnedReward: false,
        reason: 'sdk_error',
        errorMessage: err instanceof Error ? err.message : 'AdMob SDK error',
      };
    }
  }

  async requestInterstitialAd(
    isAdFree = false
  ): Promise<{ shown: boolean; state: AdLifecycleState }> {
    if (isAdFree || !this.isOnline()) {
      return { shown: false, state: 'idle' };
    }
    const bridge = this.getNativeBridge();
    if (!bridge) {
      return { shown: false, state: 'unavailable' };
    }
    try {
      const result = await bridge.showInterstitialAd(DEFAULT_ADMOB_TEST_CONFIG.interstitialUnitId);
      if (result.shown) {
        this.recordInterstitialShown();
        return { shown: true, state: 'displayed' };
      }
      return { shown: false, state: 'failed' };
    } catch {
      return { shown: false, state: 'failed' };
    }
  }
}

export const adService = new GameAdManager();
