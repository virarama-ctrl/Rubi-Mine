import { REWARD_CONFIG } from '../game/monetizationConfig';
import { AdLifecycleState, RewardedAdTrack } from '../game/types';

export type AdFormat = 'rewarded_interstitial' | 'rewarded' | 'interstitial';

export type AdPlacement =
  | 'rewarded_coins'
  | 'rewarded_hint'
  | 'rewarded_key'
  | 'rewarded_extra_moves'
  | 'rewarded_interstitial_transition'
  | 'interstitial';

export interface AdUnitConfig {
  androidAppId: string;
  rewardedInterstitialUnitId: string;
  rewardedUnitId: string;
  interstitialUnitId: string;
  bannerUnitId: string;
  interstitialCooldownMs: number;
  interstitialEveryNLevels: number;
  usingOfficialTestIds: boolean;
}

/**
 * Official Google AdMob Android Test IDs.
 * ALWAYS used in development, preview, automated tests, and Android debug builds.
 * Source: https://developers.google.com/admob/android/test-ads
 */
export const OFFICIAL_TEST_ADMOB_IDS = {
  androidAppId: 'ca-app-pub-3940256099942544~3347511713',
  rewardedInterstitialUnitId: 'ca-app-pub-3940256099942544/5354046379',
  rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
} as const;

/**
 * Production RUBI MINE Google AdMob Android Release IDs.
 * NEVER activated during local development or debug builds.
 * Used exclusively in signed Android release builds (`BuildConfig.DEBUG == false` /
 * Vite production build with `VITE_ADMOB_USE_PRODUCTION_IDS=true`).
 */
export const PRODUCTION_ADMOB_RELEASE_IDS = {
  androidAppId: 'ca-app-pub-4456377501557773~9246734275',
  rewardedInterstitialUnitId: 'ca-app-pub-4456377501557773/3423561954',
} as const;

interface AdMobEnvInput {
  isProd?: boolean;
  VITE_ADMOB_USE_PRODUCTION_IDS?: string;
  VITE_ADMOB_ANDROID_APP_ID?: string;
  VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID?: string;
  VITE_ADMOB_REWARDED_UNIT_ID?: string;
  VITE_ADMOB_INTERSTITIAL_UNIT_ID?: string;
  VITE_ADMOB_BANNER_UNIT_ID?: string;
}

function readRuntimeEnv(): AdMobEnvInput {
  try {
    const meta = (
      import.meta as unknown as {
        env?: Record<string, string | boolean | undefined>;
      }
    )?.env;
    return {
      isProd: Boolean(meta?.PROD),
      VITE_ADMOB_USE_PRODUCTION_IDS:
        typeof meta?.VITE_ADMOB_USE_PRODUCTION_IDS === 'string'
          ? meta.VITE_ADMOB_USE_PRODUCTION_IDS.trim()
          : undefined,
      VITE_ADMOB_ANDROID_APP_ID:
        typeof meta?.VITE_ADMOB_ANDROID_APP_ID === 'string'
          ? meta.VITE_ADMOB_ANDROID_APP_ID.trim()
          : undefined,
      VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID:
        typeof meta?.VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID === 'string'
          ? meta.VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID.trim()
          : undefined,
      VITE_ADMOB_REWARDED_UNIT_ID:
        typeof meta?.VITE_ADMOB_REWARDED_UNIT_ID === 'string'
          ? meta.VITE_ADMOB_REWARDED_UNIT_ID.trim()
          : undefined,
      VITE_ADMOB_INTERSTITIAL_UNIT_ID:
        typeof meta?.VITE_ADMOB_INTERSTITIAL_UNIT_ID === 'string'
          ? meta.VITE_ADMOB_INTERSTITIAL_UNIT_ID.trim()
          : undefined,
      VITE_ADMOB_BANNER_UNIT_ID:
        typeof meta?.VITE_ADMOB_BANNER_UNIT_ID === 'string'
          ? meta.VITE_ADMOB_BANNER_UNIT_ID.trim()
          : undefined,
    };
  } catch {
    return { isProd: false };
  }
}

/**
 * Pure configuration resolver.
 * Guarantees official Google AdMob Test IDs in development/test builds and
 * activates production IDs strictly when running a release build explicitly
 * configured for production AdMob serving.
 */
export function resolveAdMobConfig(env: AdMobEnvInput = readRuntimeEnv()): AdUnitConfig {
  const allowProductionIds =
    Boolean(env.isProd) && env.VITE_ADMOB_USE_PRODUCTION_IDS === 'true';

  if (!allowProductionIds) {
    return {
      androidAppId: OFFICIAL_TEST_ADMOB_IDS.androidAppId,
      rewardedInterstitialUnitId: OFFICIAL_TEST_ADMOB_IDS.rewardedInterstitialUnitId,
      rewardedUnitId: OFFICIAL_TEST_ADMOB_IDS.rewardedUnitId,
      interstitialUnitId: OFFICIAL_TEST_ADMOB_IDS.interstitialUnitId,
      bannerUnitId: OFFICIAL_TEST_ADMOB_IDS.bannerUnitId,
      interstitialCooldownMs: REWARD_CONFIG.interstitialCooldownMs,
      interstitialEveryNLevels: REWARD_CONFIG.interstitialEveryNLevels,
      usingOfficialTestIds: true,
    };
  }

  const androidAppId =
    env.VITE_ADMOB_ANDROID_APP_ID || PRODUCTION_ADMOB_RELEASE_IDS.androidAppId;
  const rewardedInterstitialUnitId =
    env.VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID ||
    PRODUCTION_ADMOB_RELEASE_IDS.rewardedInterstitialUnitId;
  const rewardedUnitId =
    env.VITE_ADMOB_REWARDED_UNIT_ID || OFFICIAL_TEST_ADMOB_IDS.rewardedUnitId;
  const interstitialUnitId =
    env.VITE_ADMOB_INTERSTITIAL_UNIT_ID || OFFICIAL_TEST_ADMOB_IDS.interstitialUnitId;
  const bannerUnitId =
    env.VITE_ADMOB_BANNER_UNIT_ID || OFFICIAL_TEST_ADMOB_IDS.bannerUnitId;

  const usingOfficialTestIds =
    androidAppId === OFFICIAL_TEST_ADMOB_IDS.androidAppId &&
    rewardedInterstitialUnitId === OFFICIAL_TEST_ADMOB_IDS.rewardedInterstitialUnitId;

  return {
    androidAppId,
    rewardedInterstitialUnitId,
    rewardedUnitId,
    interstitialUnitId,
    bannerUnitId,
    interstitialCooldownMs: REWARD_CONFIG.interstitialCooldownMs,
    interstitialEveryNLevels: REWARD_CONFIG.interstitialEveryNLevels,
    usingOfficialTestIds,
  };
}

/**
 * Active AdMob unit configuration.
 * Defaults strictly to Google's official AdMob Test IDs in development and preview.
 */
export const DEFAULT_ADMOB_TEST_CONFIG: AdUnitConfig = resolveAdMobConfig();

export interface NativeAdMobInitResult {
  initialized: boolean;
  usingTestIds?: boolean;
  error?: string;
}

export interface NativeAdLoadResult {
  loaded: boolean;
  error?: string;
}

export interface NativeRewardedInterstitialShowResult {
  shown: boolean;
  earnedReward: boolean;
  rewardAmount?: number;
  rewardType?: string;
  rewardTxId?: string;
  dismissed?: boolean;
  error?: string;
}

/**
 * Native Android AdMob WebView/Capacitor bridge interface (`window.RubiAndroidAdMob`).
 * Injected by the native Android wrapper (`RubiAdMobWebBridge.kt` +
 * `RubiRewardedInterstitialManager.kt`) when running inside the Android app with
 * Google Mobile Ads SDK (`com.google.android.gms:play-services-ads`) initialized.
 */
export interface NativeAndroidAdMobBridge {
  isAvailable(): boolean;
  initialize?(): Promise<NativeAdMobInitResult>;
  isRewardedInterstitialReady?(): boolean;
  preloadRewardedInterstitialAd?(adUnitId: string): Promise<NativeAdLoadResult>;
  loadRewardedInterstitialAd?(adUnitId: string): Promise<NativeAdLoadResult>;
  showRewardedInterstitialAd?(
    placement: AdPlacement
  ): Promise<NativeRewardedInterstitialShowResult>;
  loadRewardedAd?(adUnitId: string): Promise<NativeAdLoadResult>;
  showRewardedAd?(placement: AdPlacement): Promise<{
    earnedReward: boolean;
    rewardTxId?: string;
    dismissed?: boolean;
    error?: string;
  }>;
  showInterstitialAd?(adUnitId: string): Promise<{ shown: boolean; error?: string }>;
}

declare global {
  interface Window {
    RubiAndroidAdMob?: NativeAndroidAdMobBridge;
  }
}

export type AdFailureReason =
  | 'offline'
  | 'web_bridge_unavailable'
  | 'format_unsupported'
  | 'ad_free_suppressed'
  | 'active_gameplay_blocked'
  | 'load_failed'
  | 'dismissed_early'
  | 'unverified_reward'
  | 'show_failed'
  | 'sdk_error';

export interface RewardedAdExecutionResult {
  format: AdFormat;
  state: AdLifecycleState;
  earnedReward: boolean;
  rewardAmount?: number;
  rewardType?: string;
  rewardTxId?: string;
  reason?: AdFailureReason;
  errorMessage?: string;
}

export interface TransitionRewardedInterstitialResult extends RewardedAdExecutionResult {
  shown: boolean;
  dismissed: boolean;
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
  getConfig(): AdUnitConfig;
  isOnline(): boolean;
  isNativeAdMobAvailable(): boolean;
  isRewardedInterstitialSupported(): boolean;
  isRewardedInterstitialReady(): boolean;
  initializeAdMob(): Promise<NativeAdMobInitResult>;
  preloadRewardedInterstitial(): Promise<NativeAdLoadResult>;
  canShowRewardedInterstitialTransition(
    completedCountSinceLastAd: number,
    isAdFree?: boolean,
    isActiveGameplay?: boolean
  ): boolean;
  canShowInterstitial(
    completedCountSinceLastAd: number,
    isAdFree?: boolean,
    isActiveGameplay?: boolean
  ): boolean;
  recordInterstitialShown(): void;
  requestRewardedInterstitialAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult>;
  requestTransitionRewardedInterstitial(
    isAdFree?: boolean,
    isActiveGameplay?: boolean,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<TransitionRewardedInterstitialResult>;
  requestRewardedAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult>;
  requestInterstitialAd(
    isAdFree?: boolean,
    isActiveGameplay?: boolean
  ): Promise<{ shown: boolean; state: AdLifecycleState }>;
}

function isValidRewardTxId(txId: unknown): txId is string {
  return typeof txId === 'string' && txId.trim().length > 0;
}

export class GameAdManager implements AdService {
  private readonly config: AdUnitConfig;
  private lastInterstitialAt = 0;
  private sdkInitialized = false;
  private initPromise: Promise<NativeAdMobInitResult> | null = null;
  private preloadPromise: Promise<NativeAdLoadResult> | null = null;
  private rewardedInterstitialPreloaded = false;

  constructor(config: AdUnitConfig = DEFAULT_ADMOB_TEST_CONFIG) {
    this.config = config;
  }

  getConfig(): AdUnitConfig {
    return this.config;
  }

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

  isRewardedInterstitialSupported(): boolean {
    const bridge = this.getNativeBridge();
    if (!bridge) return false;
    return (
      typeof bridge.loadRewardedInterstitialAd === 'function' &&
      typeof bridge.showRewardedInterstitialAd === 'function'
    );
  }

  isRewardedInterstitialReady(): boolean {
    const bridge = this.getNativeBridge();
    if (!bridge) return false;
    if (typeof bridge.isRewardedInterstitialReady === 'function') {
      try {
        return Boolean(bridge.isRewardedInterstitialReady());
      } catch {
        return false;
      }
    }
    return this.rewardedInterstitialPreloaded;
  }

  /**
   * Initializes the native Google Mobile Ads SDK once per session and triggers
   * an initial non-blocking preload of the Rewarded Interstitial Ad unit.
   */
  async initializeAdMob(): Promise<NativeAdMobInitResult> {
    const bridge = this.getNativeBridge();
    if (!bridge) {
      return {
        initialized: false,
        usingTestIds: this.config.usingOfficialTestIds,
        error: 'Native Android AdMob bridge unavailable in browser preview',
      };
    }

    if (this.sdkInitialized) {
      return { initialized: true, usingTestIds: this.config.usingOfficialTestIds };
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        if (typeof bridge.initialize === 'function') {
          const res = await bridge.initialize();
          this.sdkInitialized = Boolean(res?.initialized);
          if (this.sdkInitialized && this.isOnline()) {
            void this.preloadRewardedInterstitial();
          }
          return {
            initialized: this.sdkInitialized,
            usingTestIds: res?.usingTestIds ?? this.config.usingOfficialTestIds,
            error: res?.error,
          };
        }

        // Legacy native bridge without explicit initialize(): treat as initialized
        this.sdkInitialized = true;
        if (this.isOnline() && this.isRewardedInterstitialSupported()) {
          void this.preloadRewardedInterstitial();
        }
        return {
          initialized: true,
          usingTestIds: this.config.usingOfficialTestIds,
        };
      } catch (err) {
        return {
          initialized: false,
          usingTestIds: this.config.usingOfficialTestIds,
          error: err instanceof Error ? err.message : 'AdMob SDK initialization failed',
        };
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Requests and preloads a dedicated Google AdMob Rewarded Interstitial Ad
   * ahead of natural gameplay transitions. Never throws and skips when offline.
   */
  async preloadRewardedInterstitial(): Promise<NativeAdLoadResult> {
    if (!this.isOnline()) {
      return { loaded: false, error: 'Device offline' };
    }

    const bridge = this.getNativeBridge();
    if (!bridge) {
      return { loaded: false, error: 'Native Android AdMob bridge unavailable' };
    }

    if (this.isRewardedInterstitialReady()) {
      return { loaded: true };
    }

    const loader = bridge.preloadRewardedInterstitialAd ?? bridge.loadRewardedInterstitialAd;
    if (typeof loader !== 'function') {
      return { loaded: false, error: 'Rewarded Interstitial loader not implemented by bridge' };
    }

    if (this.preloadPromise) {
      return this.preloadPromise;
    }

    this.preloadPromise = (async () => {
      try {
        const res = await loader.call(bridge, this.config.rewardedInterstitialUnitId);
        this.rewardedInterstitialPreloaded = Boolean(res?.loaded);
        return {
          loaded: this.rewardedInterstitialPreloaded,
          error: res?.error,
        };
      } catch (err) {
        this.rewardedInterstitialPreloaded = false;
        return {
          loaded: false,
          error: err instanceof Error ? err.message : 'Rewarded Interstitial preload failed',
        };
      } finally {
        this.preloadPromise = null;
      }
    })();

    return this.preloadPromise;
  }

  /**
   * Gate for natural between-level Rewarded Interstitial transitions.
   * Strictly blocked for permanent Ad-Free users and during active puzzle gameplay.
   */
  canShowRewardedInterstitialTransition(
    completedCountSinceLastAd: number,
    isAdFree = false,
    isActiveGameplay = false
  ): boolean {
    if (isAdFree) return false;
    if (isActiveGameplay) return false;
    if (!this.isOnline()) return false;
    if (!this.isRewardedInterstitialSupported()) return false;
    if (completedCountSinceLastAd < this.config.interstitialEveryNLevels) {
      return false;
    }
    return Date.now() - this.lastInterstitialAt >= this.config.interstitialCooldownMs;
  }

  canShowInterstitial(
    completedCountSinceLastAd: number,
    isAdFree = false,
    isActiveGameplay = false
  ): boolean {
    if (isAdFree) return false;
    if (isActiveGameplay) return false;
    if (!this.isOnline()) return false;
    const bridge = this.getNativeBridge();
    if (!bridge || typeof bridge.showInterstitialAd !== 'function') return false;
    if (completedCountSinceLastAd < this.config.interstitialEveryNLevels) {
      return false;
    }
    return Date.now() - this.lastInterstitialAt >= this.config.interstitialCooldownMs;
  }

  recordInterstitialShown(): void {
    this.lastInterstitialAt = Date.now();
  }

  /**
   * Dedicated Google AdMob Rewarded Interstitial Ad flow for player-initiated
   * opt-in reward placements (coins, hints, keys, extra moves) after the player
   * sees the upfront disclosure modal.
   *
   * Grants rewards ONLY when the native Google Mobile Ads SDK fires
   * `OnUserEarnedRewardListener` with a non-empty verification `rewardTxId`.
   */
  async requestRewardedInterstitialAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult> {
    return this.executeRewardedInterstitial(trackToPlacement(track), onStateChange);
  }

  /**
   * Dedicated Google AdMob Rewarded Interstitial Ad flow for natural post-level
   * gameplay transitions (e.g., after clicking Next Level on the victory modal).
   * Strictly respects permanent Ad-Free entitlement and NEVER executes mid-puzzle.
   */
  async requestTransitionRewardedInterstitial(
    isAdFree = false,
    isActiveGameplay = false,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<TransitionRewardedInterstitialResult> {
    if (isAdFree) {
      return {
        format: 'rewarded_interstitial',
        shown: false,
        dismissed: false,
        state: 'idle',
        earnedReward: false,
        reason: 'ad_free_suppressed',
      };
    }

    if (isActiveGameplay) {
      return {
        format: 'rewarded_interstitial',
        shown: false,
        dismissed: false,
        state: 'idle',
        earnedReward: false,
        reason: 'active_gameplay_blocked',
      };
    }

    const res = await this.executeRewardedInterstitial(
      'rewarded_interstitial_transition',
      onStateChange
    );

    const shown =
      res.state === 'earned_reward' ||
      res.state === 'dismissed' ||
      res.state === 'displayed';

    if (shown) {
      this.recordInterstitialShown();
    }

    return {
      ...res,
      shown,
      dismissed: res.state === 'dismissed',
    };
  }

  private async executeRewardedInterstitial(
    placement: AdPlacement,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult> {
    if (!this.isOnline()) {
      onStateChange?.('failed');
      return {
        format: 'rewarded_interstitial',
        state: 'failed',
        earnedReward: false,
        reason: 'offline',
        errorMessage: 'Internet connection required to load AdMob ads.',
      };
    }

    const bridge = this.getNativeBridge();
    if (!bridge) {
      onStateChange?.('unavailable');
      return {
        format: 'rewarded_interstitial',
        state: 'unavailable',
        earnedReward: false,
        reason: 'web_bridge_unavailable',
      };
    }

    if (
      typeof bridge.loadRewardedInterstitialAd !== 'function' ||
      typeof bridge.showRewardedInterstitialAd !== 'function'
    ) {
      onStateChange?.('unavailable');
      return {
        format: 'rewarded_interstitial',
        state: 'unavailable',
        earnedReward: false,
        reason: 'format_unsupported',
        errorMessage: 'Rewarded Interstitial bridge methods are not available.',
      };
    }

    try {
      if (!this.sdkInitialized) {
        const initRes = await this.initializeAdMob();
        if (!initRes.initialized) {
          onStateChange?.('failed');
          return {
            format: 'rewarded_interstitial',
            state: 'failed',
            earnedReward: false,
            reason: 'sdk_error',
            errorMessage: initRes.error || 'Google Mobile Ads SDK failed to initialize.',
          };
        }
      }

      if (!this.isRewardedInterstitialReady()) {
        onStateChange?.('loading');
        const loadRes = await bridge.loadRewardedInterstitialAd(
          this.config.rewardedInterstitialUnitId
        );
        if (!loadRes?.loaded) {
          this.rewardedInterstitialPreloaded = false;
          onStateChange?.('failed');
          return {
            format: 'rewarded_interstitial',
            state: 'failed',
            earnedReward: false,
            reason: 'load_failed',
            errorMessage: loadRes?.error || 'Rewarded Interstitial ad failed to load.',
          };
        }
        this.rewardedInterstitialPreloaded = true;
      }

      onStateChange?.('loaded');
      onStateChange?.('displayed');

      // Showing consumes the currently loaded Rewarded Interstitial object
      this.rewardedInterstitialPreloaded = false;
      const showRes = await bridge.showRewardedInterstitialAd(placement);

      // Schedule non-blocking preload of the next Rewarded Interstitial for future transitions
      if (this.isOnline()) {
        void this.preloadRewardedInterstitial();
      }

      if (showRes?.earnedReward) {
        if (!isValidRewardTxId(showRes.rewardTxId)) {
          onStateChange?.('failed');
          return {
            format: 'rewarded_interstitial',
            state: 'failed',
            earnedReward: false,
            reason: 'unverified_reward',
            errorMessage: 'Ad reward callback missing verification transaction ID.',
          };
        }

        onStateChange?.('earned_reward');
        return {
          format: 'rewarded_interstitial',
          state: 'earned_reward',
          earnedReward: true,
          rewardAmount: showRes.rewardAmount,
          rewardType: showRes.rewardType,
          rewardTxId: showRes.rewardTxId,
        };
      }

      if (showRes?.dismissed) {
        onStateChange?.('dismissed');
        return {
          format: 'rewarded_interstitial',
          state: 'dismissed',
          earnedReward: false,
          reason: 'dismissed_early',
        };
      }

      onStateChange?.('failed');
      return {
        format: 'rewarded_interstitial',
        state: 'failed',
        earnedReward: false,
        reason: 'show_failed',
        errorMessage: showRes?.error || 'Rewarded Interstitial ad could not be displayed.',
      };
    } catch (err) {
      this.rewardedInterstitialPreloaded = false;
      onStateChange?.('failed');
      return {
        format: 'rewarded_interstitial',
        state: 'failed',
        earnedReward: false,
        reason: 'sdk_error',
        errorMessage: err instanceof Error ? err.message : 'AdMob SDK error',
      };
    }
  }

  /**
   * Executes an ordinary Google AdMob Rewarded Ad flow when a native bridge
   * provides `loadRewardedAd` / `showRewardedAd`.
   * On standard web browsers where the native AdMob SDK is not available, returns
   * `state: 'unavailable'` honestly and NEVER simulates an ad or grants fake rewards.
   */
  async requestRewardedAd(
    track: RewardedAdTrack,
    onStateChange?: (state: AdLifecycleState) => void
  ): Promise<RewardedAdExecutionResult> {
    if (!this.isOnline()) {
      onStateChange?.('failed');
      return { format: 'rewarded', state: 'failed', earnedReward: false, reason: 'offline' };
    }

    const bridge = this.getNativeBridge();
    if (!bridge) {
      onStateChange?.('unavailable');
      return {
        format: 'rewarded',
        state: 'unavailable',
        earnedReward: false,
        reason: 'web_bridge_unavailable',
      };
    }

    if (
      typeof bridge.loadRewardedAd !== 'function' ||
      typeof bridge.showRewardedAd !== 'function'
    ) {
      onStateChange?.('unavailable');
      return {
        format: 'rewarded',
        state: 'unavailable',
        earnedReward: false,
        reason: 'format_unsupported',
      };
    }

    try {
      onStateChange?.('loading');
      const loadRes = await bridge.loadRewardedAd(this.config.rewardedUnitId);
      if (!loadRes.loaded) {
        onStateChange?.('failed');
        return {
          format: 'rewarded',
          state: 'failed',
          earnedReward: false,
          reason: 'load_failed',
          errorMessage: loadRes.error,
        };
      }

      onStateChange?.('loaded');
      onStateChange?.('displayed');
      const showRes = await bridge.showRewardedAd(trackToPlacement(track));

      if (showRes.earnedReward && isValidRewardTxId(showRes.rewardTxId)) {
        onStateChange?.('earned_reward');
        return {
          format: 'rewarded',
          state: 'earned_reward',
          earnedReward: true,
          rewardTxId: showRes.rewardTxId,
        };
      }

      if (showRes.dismissed) {
        onStateChange?.('dismissed');
        return {
          format: 'rewarded',
          state: 'dismissed',
          earnedReward: false,
          reason: 'dismissed_early',
        };
      }

      onStateChange?.('failed');
      return {
        format: 'rewarded',
        state: 'failed',
        earnedReward: false,
        reason: 'show_failed',
        errorMessage: showRes.error,
      };
    } catch (err) {
      onStateChange?.('failed');
      return {
        format: 'rewarded',
        state: 'failed',
        earnedReward: false,
        reason: 'sdk_error',
        errorMessage: err instanceof Error ? err.message : 'AdMob SDK error',
      };
    }
  }

  async requestInterstitialAd(
    isAdFree = false,
    isActiveGameplay = false
  ): Promise<{ shown: boolean; state: AdLifecycleState }> {
    if (isAdFree || isActiveGameplay || !this.isOnline()) {
      return { shown: false, state: 'idle' };
    }
    const bridge = this.getNativeBridge();
    if (!bridge || typeof bridge.showInterstitialAd !== 'function') {
      return { shown: false, state: 'unavailable' };
    }
    try {
      const result = await bridge.showInterstitialAd(this.config.interstitialUnitId);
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

export function createGameAdManager(config: AdUnitConfig = DEFAULT_ADMOB_TEST_CONFIG): GameAdManager {
  return new GameAdManager(config);
}

export const adService = new GameAdManager();

export const ADMOB_READY_EVENT = 'rubi-admob-ready';

/**
 * Reactively monitors native Android AdMob bridge availability.
 * Checks immediately on subscription, whenever the native WebView bridge emits
 * `rubi-admob-ready`, and when the app returns to the foreground (`visibilitychange`,
 * `focus`, `pageshow`). Returns a cleanup function that removes all listeners.
 */
export function subscribeToNativeAdMobAvailability(
  onChange: (available: boolean) => void,
  service: Pick<AdService, 'isNativeAdMobAvailable'> = adService
): () => void {
  if (typeof window === 'undefined') {
    onChange(false);
    return () => {};
  }

  let lastKnown = service.isNativeAdMobAvailable();
  onChange(lastKnown);

  const recheck = () => {
    const next = service.isNativeAdMobAvailable();
    if (next !== lastKnown) {
      lastKnown = next;
      onChange(next);
    }
  };

  const onVisibilityChange = () => {
    if (typeof document === 'undefined' || !document.hidden) {
      recheck();
    }
  };

  window.addEventListener(ADMOB_READY_EVENT, recheck);
  window.addEventListener('focus', recheck);
  window.addEventListener('pageshow', recheck);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  return () => {
    window.removeEventListener(ADMOB_READY_EVENT, recheck);
    window.removeEventListener('focus', recheck);
    window.removeEventListener('pageshow', recheck);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
