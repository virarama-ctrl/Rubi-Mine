import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AdminNotificationConsole } from './components/AdminNotificationConsole';
import { DailyRewardsScreen } from './components/DailyRewardsScreen';
import { FeedbackModal } from './components/FeedbackModal';
import {
  CoinSpendAdUnlockModal,
  HowToPlayModal,
  RewardedAdDisclosureModal,
} from './components/GameModals';
import { GameplayScreen } from './components/GameplayScreen';
import { GoogleSignInScreen } from './components/GoogleSignInScreen';
import { LevelMapScreen } from './components/LevelMapScreen';
import { RubiLogoLockup } from './components/LogoEmblem';
import { MainMenuHub } from './components/MainMenuHub';
import { NotificationInboxScreen } from './components/NotificationInboxScreen';
import { ProfileLeaderboardScreen } from './components/ProfileLeaderboardScreen';
import { RewardsHubTab, RewardsShopScreen } from './components/RewardsShopScreen';
import { SettingsScreen } from './components/SettingsScreen';
import {
  NotificationPermissionModal,
  ValidationPopupModal,
} from './components/ValidationPopup';
import {
  getBonusVaultLevel,
  getCurrentWeekKey,
  getDailyChallengeLevel,
  getLevelById,
  getTodayDateKey,
  getWeeklyChallengeLevel,
} from './game/levels';
import {
  applyVerifiedPurchaseGrant,
  applyVerifiedRewardedAdCompletion,
  applyVerifiedTripleCoinReward,
  BOARD_THEMES,
  CoinSpendFeatureId,
  computeTripleCoinOffer,
  createSingleUseAdUnlockToken,
  executeAdUnlockedCoinTransaction,
  getRemainingDailyAds,
  hasClaimedTripleReward,
  REWARD_CONFIG,
  TOTAL_BONUS_VAULT_LEVELS,
  TOTAL_CAMPAIGN_LEVELS,
} from './game/monetizationConfig';
import { applyLevelCompletionToSave } from './game/progression';
import { applyCoinTransaction } from './game/rules';
import {
  AdLifecycleState,
  BoardThemeId,
  BoosterType,
  GameScreen,
  InboxNotificationItem,
  Language,
  LevelDefinition,
  NotificationCampaign,
  NotificationCategory,
  PlayerSaveData,
  RewardedAdTrack,
  ValidationPopupRequest,
} from './game/types';
import { adService, subscribeToNativeAdMobAvailability } from './services/adService';
import { analytics } from './services/analytics';
import { clampVolume, soundEngine } from './services/audio';
import { billingService, PlayProductDetails } from './services/billingService';
import { mapFirebaseAuthError } from './services/authErrors';
import {
  attachForegroundPushListener,
  getBrowserNotificationPermission,
  registerDevicePushToken,
  syncExistingPushTokenPrefs,
} from './services/fcmService';
import {
  auth,
  loadOrCreateCloudPlayer,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutPlayer,
  submitPlayerFeedback,
  subscribePublishedCampaigns,
  syncPlayerSaveToCloud,
} from './services/firebase';
import { getTranslations } from './services/i18n';
import { buildInboxEntries } from './services/notifications';
import {
  clearLegacySharedSave,
  computePlayerStats,
  createInitialSaveData,
  savePlayerData,
} from './services/storage';
import {
  createInitialPopupQueueState,
  dismissValidationPopup,
  enqueueValidationPopup,
  PopupQueueState,
} from './services/validation';

interface ActiveAdSession {
  kind: 'track' | 'triple_coins';
  track: RewardedAdTrack;
  rewardLabel: string;
  rewardDetail: string;
  onGranted?: () => void;
  levelId?: number;
  normalRewardCoins?: number;
  onTripleGranted?: (bonusCoins: number) => void;
}

interface ActiveCoinSpendUnlockSession {
  featureId: CoinSpendFeatureId;
  featureName: string;
  coinCost: number;
  reason: string;
  onExecute?: () => void;
  grantType?: 'booster' | 'key';
  boosterKey?: BoosterType;
}

function detectAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return path.startsWith('/admin') || params.get('admin') === '1';
}

function detectInitialDeepLinkScreen(): GameScreen | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const s = params.get('screen');
  if (
    s === 'inbox' ||
    s === 'map' ||
    s === 'rewards' ||
    s === 'daily' ||
    s === 'settings' ||
    s === 'profile' ||
    s === 'play'
  ) {
    return s;
  }
  const path = window.location.pathname.toLowerCase().replace(/^\/+|\/+$/g, '');
  if (
    path === 'inbox' ||
    path === 'map' ||
    path === 'rewards' ||
    path === 'daily' ||
    path === 'settings' ||
    path === 'profile' ||
    path === 'play'
  ) {
    return path;
  }
  return null;
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => detectAdminRoute());
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profileLoadedUid, setProfileLoadedUid] = useState<string | null>(null);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [restoringProfile, setRestoringProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [save, setSave] = useState<PlayerSaveData>(() => createInitialSaveData());
  const [preAuthLanguage, setPreAuthLanguage] = useState<Language>('en');
  const [screen, setScreen] = useState<GameScreen>('signin');
  const [rewardsInitialTab, setRewardsInitialTab] = useState<RewardsHubTab>('rewards');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [activeAd, setActiveAd] = useState<ActiveAdSession | null>(null);
  const [adLifecycleState, setAdLifecycleState] = useState<AdLifecycleState>('idle');
  const [adErrorMessage, setAdErrorMessage] = useState<string | null>(null);
  const [activeUnlockRequest, setActiveUnlockRequest] =
    useState<ActiveCoinSpendUnlockSession | null>(null);
  const [unlockAdState, setUnlockAdState] = useState<AdLifecycleState>('idle');
  const [unlockAdError, setUnlockAdError] = useState<string | null>(null);
  const [livePrices, setLivePrices] = useState<Record<string, PlayProductDetails>>({});
  const [billingBusyProductId, setBillingBusyProductId] = useState<string | null>(null);
  const [restoringPurchases, setRestoringPurchases] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [popupQueue, setPopupQueue] = useState<PopupQueueState>(() =>
    createInitialPopupQueueState()
  );
  const [levelsSinceInterstitial, setLevelsSinceInterstitial] = useState(0);

  const syncTimerRef = useRef<number | null>(null);
  const nextLevelBusyRef = useRef(false);
  const authSubmittingRef = useRef(false);
  const authEpochRef = useRef(0);
  const usedUnlockTokenIdsRef = useRef<Set<string>>(new Set());
  const tripleBusyRef = useRef(false);
  const unlockBusyRef = useRef(false);
  const pendingDeepLinkRef = useRef<GameScreen | null>(detectInitialDeepLinkScreen());
  const saveRef = useRef<PlayerSaveData>(save);
  saveRef.current = save;
  const preAuthLangRef = useRef<Language>(preAuthLanguage);
  preAuthLangRef.current = preAuthLanguage;

  const isAuthenticatedReady = Boolean(
    authUser && profileLoadedUid === authUser.uid && !profileLoadFailed
  );
  const effectiveLang = isAuthenticatedReady ? save.language : preAuthLanguage;
  const t = useMemo(() => getTranslations(effectiveLang), [effectiveLang]);
  const [todayKey, setTodayKey] = useState<string>(() => getTodayDateKey());
  const [weekKey, setWeekKey] = useState<string>(() => getCurrentWeekKey());
  const [nativeAdMobAvailable, setNativeAdMobAvailable] = useState<boolean>(() =>
    adService.isNativeAdMobAvailable()
  );
  const nativeBillingAvailable = billingService.isNativePlayBillingAvailable();

  // Keep daily/weekly keys fresh across midnight boundaries & app resumes
  useEffect(() => {
    const refreshKeys = () => {
      const nextDay = getTodayDateKey();
      const nextWeek = getCurrentWeekKey();
      setTodayKey((prev) => (prev === nextDay ? prev : nextDay));
      setWeekKey((prev) => (prev === nextWeek ? prev : nextWeek));
    };
    const interval = window.setInterval(refreshKeys, 60_000);
    const onVis = () => {
      if (!document.hidden) refreshKeys();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const pushValidationPopup = useCallback((req: ValidationPopupRequest) => {
    setPopupQueue((curr) => enqueueValidationPopup(curr, req));
  }, []);

  const handleDismissPopup = useCallback(() => {
    setPopupQueue((curr) => dismissValidationPopup(curr));
  }, []);

  const navigateTo = useCallback((dest: GameScreen) => {
    setScreen(dest);
    if (dest !== 'signin' && dest !== 'menu') {
      try {
        window.history.pushState({ screen: dest }, '');
      } catch {
        // Ignore history push errors
      }
    }
  }, []);

  const openDestinationTarget = useCallback(
    (rawUrl?: string) => {
      if (!rawUrl) return;
      const trimmed = rawUrl.trim();
      if (!trimmed) return;
      if (trimmed.startsWith('/')) {
        try {
          const parsed = new URL(trimmed, window.location.origin);
          const s = parsed.searchParams.get('screen');
          if (
            s === 'inbox' ||
            s === 'map' ||
            s === 'rewards' ||
            s === 'daily' ||
            s === 'settings' ||
            s === 'menu'
          ) {
            navigateTo(s);
            return;
          }
        } catch {
          // Ignore malformed relative path
        }
      }
      if (/^https?:\/\//i.test(trimmed)) {
        window.location.assign(trimmed);
      }
    },
    [navigateTo]
  );

  // Query live Google Play prices when running inside the Android native billing bridge
  useEffect(() => {
    if (!nativeBillingAvailable) return;
    billingService.queryLivePrices().then((prices) => {
      setLivePrices(prices);
    });
  }, [nativeBillingAvailable]);

  const resetInMemorySessionState = useCallback(() => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const blank = createInitialSaveData();
    saveRef.current = blank;
    setSave(blank);
    setActiveLevelId(1);
    setCampaigns([]);
    setActiveAd(null);
    setAdLifecycleState('idle');
    setAdErrorMessage(null);
    setActiveUnlockRequest(null);
    setUnlockAdState('idle');
    setUnlockAdError(null);
    usedUnlockTokenIdsRef.current.clear();
    tripleBusyRef.current = false;
    unlockBusyRef.current = false;
    setShowFeedbackModal(false);
    setShowPermissionModal(false);
    setShowHowToPlay(false);
    setLevelsSinceInterstitial(0);
    setProfileLoadedUid(null);
    setProfileLoadFailed(false);
    setScreen('signin');
  }, []);

  const hydrateAuthenticatedUser = useCallback(async (user: User) => {
    const epoch = ++authEpochRef.current;
    setRestoringProfile(true);
    setProfileLoadFailed(false);
    setAuthError(null);
    try {
      const cloudSave = await loadOrCreateCloudPlayer(user, preAuthLangRef.current);
      if (authEpochRef.current !== epoch) return;

      clearLegacySharedSave();
      saveRef.current = cloudSave;
      setSave(cloudSave);
      savePlayerData(cloudSave, user.uid);
      setActiveLevelId(cloudSave.currentLevel);
      setProfileLoadedUid(user.uid);
      setProfileLoadFailed(false);
      setAuthError(null);

      const dest = pendingDeepLinkRef.current || 'menu';
      pendingDeepLinkRef.current = null;
      setScreen((curr) => (curr === 'signin' ? dest : curr));
    } catch (err) {
      if (authEpochRef.current !== epoch) return;
      setProfileLoadedUid(null);
      setProfileLoadFailed(true);
      setScreen('signin');
      setAuthError(mapFirebaseAuthError(err, getTranslations(preAuthLangRef.current)));
    } finally {
      if (authEpochRef.current === epoch) {
        setRestoringProfile(false);
        setAuthReady(true);
      }
    }
  }, []);

  // Firebase Auth listener — enforces sign-in before game access & restores progress cleanly
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        authEpochRef.current += 1;
        setAuthUser(null);
        resetInMemorySessionState();
        setRestoringProfile(false);
        setAuthReady(true);
        return;
      }

      setAuthUser(user);
      void hydrateAuthenticatedUser(user);
    });
    return () => unsub();
  }, [hydrateAuthenticatedUser, resetInMemorySessionState]);

  // Subscribe to published campaign feed for in-app notification inbox
  useEffect(() => {
    if (!isAuthenticatedReady || isAdminRoute) return;
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribePublishedCampaigns((list) => {
        setCampaigns(list);
      });
    } catch {
      // Non-fatal if offline
    }
    return () => {
      unsub?.();
    };
  }, [isAuthenticatedReady, isAdminRoute]);

  // Attach foreground FCM push listener & SW navigation messages
  useEffect(() => {
    if (!isAuthenticatedReady || isAdminRoute) return;
    let unsubForeground: (() => void) | undefined;

    attachForegroundPushListener((payload) => {
      if (!saveRef.current.notificationPrefs.masterEnabled) return;
      soundEngine.playRewardCollect();
      pushValidationPopup({
        code: `push_${payload.title}_${Date.now()}`,
        type: 'info',
        title: payload.title,
        message: payload.body,
        confirmLabel: payload.destinationUrl
          ? getTranslations(saveRef.current.language).openAction
          : getTranslations(saveRef.current.language).ok,
        onConfirm: payload.destinationUrl
          ? () => openDestinationTarget(payload.destinationUrl)
          : undefined,
      });
    }).then((unsub) => {
      unsubForeground = unsub;
    });

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'RUBI_NOTIFICATION_NAVIGATE') {
        openDestinationTarget(event.data.url);
      }
    };
    navigator.serviceWorker?.addEventListener('message', onSwMessage);

    return () => {
      unsubForeground?.();
      navigator.serviceWorker?.removeEventListener('message', onSwMessage);
    };
  }, [isAuthenticatedReady, isAdminRoute, openDestinationTarget, pushValidationPopup]);

  // Reactively track native Android AdMob bridge readiness across late injection & foreground resume
  useEffect(() => {
    return subscribeToNativeAdMobAvailability((available) => {
      setNativeAdMobAvailable((prev) => (prev === available ? prev : available));
    });
  }, []);

  // Initialize native Google Mobile Ads SDK & preload Rewarded Interstitial once authenticated and bridge is ready
  useEffect(() => {
    if (!isAuthenticatedReady || isAdminRoute) return;
    if (!nativeAdMobAvailable || !adService.isNativeAdMobAvailable()) return;
    void adService.initializeAdMob();
  }, [isAuthenticatedReady, isAdminRoute, nativeAdMobAvailable]);

  const scheduleCloudSync = useCallback(
    (nextSave: PlayerSaveData) => {
      if (!authUser || profileLoadedUid !== authUser.uid) return;
      if (nextSave.playerId !== authUser.uid) return;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      const targetUid = authUser.uid;
      syncTimerRef.current = window.setTimeout(() => {
        syncTimerRef.current = null;
        if (saveRef.current.playerId !== targetUid) return;
        syncPlayerSaveToCloud(targetUid, nextSave).catch(() => {
          // Will retry on next save mutation
        });
      }, 350);
    },
    [authUser, profileLoadedUid]
  );

  // Flush any pending debounced cloud save before page hide / unload & clean timer on unmount
  useEffect(() => {
    const flushPendingSync = () => {
      if (
        syncTimerRef.current !== null &&
        authUser &&
        profileLoadedUid === authUser.uid &&
        saveRef.current.playerId === authUser.uid
      ) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
        syncPlayerSaveToCloud(authUser.uid, saveRef.current).catch(() => {});
      }
    };
    window.addEventListener('pagehide', flushPendingSync);
    window.addEventListener('beforeunload', flushPendingSync);
    return () => {
      window.removeEventListener('pagehide', flushPendingSync);
      window.removeEventListener('beforeunload', flushPendingSync);
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [authUser, profileLoadedUid]);

  const commitSave = useCallback(
    (next: PlayerSaveData) => {
      saveRef.current = next;
      setSave(next);
      if (authUser && next.playerId === authUser.uid) {
        savePlayerData(next, authUser.uid);
      }
      scheduleCloudSync(next);
    },
    [authUser, scheduleCloudSync]
  );

  const updateSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSave((prev) => {
        const next = updater(prev);
        saveRef.current = next;
        if (authUser && next.playerId === authUser.uid) {
          savePlayerData(next, authUser.uid);
        }
        scheduleCloudSync(next);
        return next;
      });
    },
    [authUser, scheduleCloudSync]
  );

  // Support Android hardware/browser Back navigation cleanly
  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(detectAdminRoute());
      if (!isAuthenticatedReady) {
        setScreen('signin');
        return;
      }
      setScreen((curr) => {
        if (curr === 'play') return 'map';
        if (curr !== 'menu' && curr !== 'signin') return 'menu';
        return curr;
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isAuthenticatedReady]);

  useEffect(() => {
    analytics.track('game_opened', { language: effectiveLang });
  }, []);

  // Configure real audio engine whenever audio preferences or volumes change
  useEffect(() => {
    soundEngine.configure({
      sound: save.soundEnabled,
      soundVolume: save.soundVolume,
      music: save.musicEnabled && !isAdminRoute,
      musicVolume: save.musicVolume,
      haptics: save.hapticsEnabled,
    });
  }, [
    isAdminRoute,
    save.hapticsEnabled,
    save.musicEnabled,
    save.musicVolume,
    save.soundEnabled,
    save.soundVolume,
  ]);

  // Pause music cleanly when app enters background & resume on foreground return
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        soundEngine.pauseAmbientMusic(true);
      } else if (authUser && saveRef.current.musicEnabled && !isAdminRoute) {
        soundEngine.startAmbientMusic();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [authUser, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) document.body.dataset.state = 'admin';
    else if (screen === 'signin') document.body.dataset.state = 'title';
    else if (screen === 'play') document.body.dataset.state = 'playing';
    else document.body.dataset.state = 'menu';
  }, [isAdminRoute, screen]);

  const activeLevel: LevelDefinition = useMemo(() => {
    if (activeLevelId === -1) return getDailyChallengeLevel(todayKey);
    if (activeLevelId === -2) return getWeeklyChallengeLevel(weekKey);
    if (activeLevelId <= -101 && activeLevelId >= -(100 + TOTAL_BONUS_VAULT_LEVELS)) {
      return getBonusVaultLevel(Math.abs(activeLevelId) - 100);
    }
    return getLevelById(activeLevelId);
  }, [activeLevelId, todayKey, weekKey]);

  const stats = useMemo(() => computePlayerStats(save), [save]);

  const inboxItems: InboxNotificationItem[] = useMemo(
    () =>
      buildInboxEntries(
        campaigns,
        save.notificationPrefs,
        save.language,
        save.inboxReadIds,
        save.inboxClearedAt
      ),
    [campaigns, save.inboxClearedAt, save.inboxReadIds, save.language, save.notificationPrefs]
  );

  const unreadNotificationsCount = useMemo(
    () => inboxItems.filter((item) => !item.read).length,
    [inboxItems]
  );

  // Trigger optional rating/feedback prompt once after 15 completed levels
  useEffect(() => {
    if (
      authUser &&
      !isAdminRoute &&
      screen === 'menu' &&
      stats.completedLevels >= 15 &&
      !save.feedbackSubmitted &&
      !save.ratingPromptDismissed
    ) {
      setShowFeedbackModal(true);
    }
  }, [
    authUser,
    isAdminRoute,
    save.feedbackSubmitted,
    save.ratingPromptDismissed,
    screen,
    stats.completedLevels,
  ]);

  const handleEmailSignIn = useCallback(async (email: string, password: string) => {
    if (authSubmittingRef.current) return;
    authSubmittingRef.current = true;
    soundEngine.playButtonClick();
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      const lang = getTranslations(preAuthLangRef.current);
      setAuthError(mapFirebaseAuthError(err, lang));
    } finally {
      setAuthLoading(false);
      authSubmittingRef.current = false;
    }
  }, []);

  const handleEmailRegister = useCallback(
    async (email: string, password: string, nickname: string) => {
      if (authSubmittingRef.current) return;
      authSubmittingRef.current = true;
      soundEngine.playButtonClick();
      setAuthLoading(true);
      setAuthError(null);
      try {
        await registerWithEmail(email, password, nickname);
      } catch (err) {
        const lang = getTranslations(preAuthLangRef.current);
        setAuthError(mapFirebaseAuthError(err, lang));
      } finally {
        setAuthLoading(false);
        authSubmittingRef.current = false;
      }
    },
    []
  );

  const handlePasswordReset = useCallback(async (email: string): Promise<boolean> => {
    if (authSubmittingRef.current) return false;
    authSubmittingRef.current = true;
    soundEngine.playButtonClick();
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordReset(email);
      return true;
    } catch (err) {
      const lang = getTranslations(preAuthLangRef.current);
      setAuthError(mapFirebaseAuthError(err, lang));
      return false;
    } finally {
      setAuthLoading(false);
      authSubmittingRef.current = false;
    }
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    if (authSubmittingRef.current) return;
    authSubmittingRef.current = true;
    soundEngine.playButtonClick();
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const lang = getTranslations(preAuthLangRef.current);
      setAuthError(mapFirebaseAuthError(err, lang));
    } finally {
      setAuthLoading(false);
      authSubmittingRef.current = false;
    }
  }, []);

  const handleRetryRestore = useCallback(async () => {
    if (!authUser || authSubmittingRef.current) return;
    soundEngine.playButtonClick();
    await hydrateAuthenticatedUser(authUser);
  }, [authUser, hydrateAuthenticatedUser]);

  const executeSignOut = useCallback(async () => {
    soundEngine.playButtonClick();
    soundEngine.stopAmbientMusic();
    authEpochRef.current += 1;
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (authUser && profileLoadedUid === authUser.uid && saveRef.current.playerId === authUser.uid) {
      await syncPlayerSaveToCloud(authUser.uid, saveRef.current).catch(() => {});
    }
    try {
      await signOutPlayer();
    } finally {
      clearLegacySharedSave();
      setAuthUser(null);
      setAuthError(null);
      resetInMemorySessionState();
    }
  }, [authUser, profileLoadedUid, resetInMemorySessionState]);

  const handleRequestSignOut = () => {
    soundEngine.playButtonClick();
    pushValidationPopup({
      code: 'confirm_sign_out',
      type: 'confirm',
      title: t.signOutConfirmTitle,
      message: t.signOutConfirmBody,
      confirmLabel: t.signOut,
      cancelLabel: t.cancel,
      onConfirm: () => {
        void executeSignOut();
      },
    });
  };

  const startLevel = useCallback(
    (levelId: number) => {
      const isCampaign = levelId >= 1 && levelId <= TOTAL_CAMPAIGN_LEVELS;
      const isSpecial = levelId === -1 || levelId === -2;
      const isBonus = levelId <= -101 && levelId >= -(100 + TOTAL_BONUS_VAULT_LEVELS);
      if (!Number.isFinite(levelId) || (!isCampaign && !isSpecial && !isBonus)) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'select_level',
          type: 'warning',
          title: t.validationTitles.selectLevel,
          message: t.validationMessages.selectLevel,
        });
        return;
      }
      soundEngine.playButtonClick();
      setActiveLevelId(levelId);
      navigateTo('play');
    },
    [navigateTo, pushValidationPopup, t.validationMessages.selectLevel, t.validationTitles.selectLevel]
  );

  // Open honest AdMob Opt-In Disclosure modal (never fakes ads or grants unverified rewards)
  const handleRequestRewardedTrack = useCallback(
    (track: RewardedAdTrack, onGranted?: () => void) => {
      if (!adService.isOnline()) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_offline',
          type: 'error',
          title: t.validationTitles.networkError,
          message: t.adFailedOffline,
        });
        return;
      }

      const remaining = getRemainingDailyAds(saveRef.current, todayKey);
      if (remaining <= 0) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_daily_limit',
          type: 'warning',
          title: t.validationTitles.warning,
          message: t.adDailyCapReached,
        });
        return;
      }

      const rewardLabel =
        track === 'coins'
          ? t.adTrackCoinsTitle
          : track === 'hint'
          ? t.adTrackHintTitle
          : track === 'key'
          ? t.adTrackKeyTitle
          : t.extraMoves;
      const rewardDetail =
        track === 'coins'
          ? t.adTrackCoinsDesc
          : track === 'hint'
          ? `${t.adTrackHintDesc} (${saveRef.current.adHintProgress}/${REWARD_CONFIG.adsRequiredForHint})`
          : track === 'key'
          ? `${t.adTrackKeyDesc} (${saveRef.current.adKeyProgress}/${REWARD_CONFIG.adsRequiredForKey})`
          : t.extraMoves;

      setAdLifecycleState('idle');
      setAdErrorMessage(null);
      setActiveAd({ kind: 'track', track, rewardLabel, rewardDetail, onGranted });
    },
    [
      pushValidationPopup,
      t.adDailyCapReached,
      t.adFailedOffline,
      t.adTrackCoinsDesc,
      t.adTrackCoinsTitle,
      t.adTrackHintDesc,
      t.adTrackHintTitle,
      t.adTrackKeyDesc,
      t.adTrackKeyTitle,
      t.extraMoves,
      t.validationTitles.networkError,
      t.validationTitles.warning,
      todayKey,
    ]
  );

  // FEATURE 1: Optional 3X Coin Reward opt-in flow (reuses existing AdMob Disclosure modal & adService)
  const handleRequestTripleCoins = useCallback(
    (levelId: number, normalRewardCoins: number, onGranted: (bonusCoins: number) => void) => {
      if (hasClaimedTripleReward(saveRef.current, levelId, todayKey, weekKey)) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'triple_already_claimed',
          type: 'warning',
          title: t.tripleCoinsTitle,
          message: t.tripleCoinsAlreadyClaimed,
        });
        return;
      }

      const offer = computeTripleCoinOffer(normalRewardCoins);
      if (!offer.eligible) return;

      if (!adService.isOnline()) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_offline',
          type: 'error',
          title: t.validationTitles.networkError,
          message: t.adFailedOffline,
        });
        return;
      }

      const remaining = getRemainingDailyAds(saveRef.current, todayKey);
      if (remaining <= 0) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_daily_limit',
          type: 'warning',
          title: t.validationTitles.warning,
          message: t.adDailyCapReached,
        });
        return;
      }

      setAdLifecycleState('idle');
      setAdErrorMessage(null);
      setActiveAd({
        kind: 'triple_coins',
        track: 'coins',
        rewardLabel: t.tripleCoinsTitle,
        rewardDetail: `+${offer.bonusCoins} ${t.coins} (${offer.normalCoins} → ${offer.tripleTotalCoins})`,
        levelId,
        normalRewardCoins: offer.normalCoins,
        onTripleGranted: onGranted,
      });
    },
    [
      pushValidationPopup,
      t.adDailyCapReached,
      t.adFailedOffline,
      t.coins,
      t.tripleCoinsAlreadyClaimed,
      t.tripleCoinsTitle,
      t.validationTitles.networkError,
      t.validationTitles.warning,
      todayKey,
      weekKey,
    ]
  );

  // FEATURE 2: Single-use Rewarded Ad unlock request before coin spends / utilities
  const handleRequestCoinSpendUnlock = useCallback(
    (session: ActiveCoinSpendUnlockSession) => {
      if (!adService.isOnline()) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_offline',
          type: 'error',
          title: t.validationTitles.networkError,
          message: t.adFailedOffline,
        });
        return;
      }
      setUnlockAdState('idle');
      setUnlockAdError(null);
      setActiveUnlockRequest(session);
    },
    [pushValidationPopup, t.adFailedOffline, t.validationTitles.networkError]
  );

  // Execute real native AdMob rewarded ad bridge when available on Android
  const handleStartNativeRewardedAd = useCallback(async () => {
    if (!activeAd || tripleBusyRef.current) return;
    tripleBusyRef.current = true;
    setAdErrorMessage(null);

    try {
      // Prefer dedicated Rewarded Interstitial Ad format when supported by the native Android bridge
      const outcome = adService.isRewardedInterstitialSupported()
        ? await adService.requestRewardedInterstitialAd(activeAd.track, (state) => {
            setAdLifecycleState(state);
          })
        : await adService.requestRewardedAd(activeAd.track, (state) => {
            setAdLifecycleState(state);
          });

      if (outcome.earnedReward && outcome.rewardTxId) {
        if (activeAd.kind === 'triple_coins' && typeof activeAd.levelId === 'number') {
          const tripleGrant = applyVerifiedTripleCoinReward(saveRef.current, {
            levelId: activeAd.levelId,
            normalRewardCoins: activeAd.normalRewardCoins ?? 0,
            todayKey,
            weekKey,
            rewardTxId: outcome.rewardTxId,
          });
          if (tripleGrant.ok) {
            commitSave(tripleGrant.save);
            soundEngine.playRewardCollect();
            analytics.track('rewarded_ad_completed', {
              track: 'triple_coins',
              levelId: activeAd.levelId,
              bonusCoins: tripleGrant.bonusCoinsGranted,
              tripleTotal: tripleGrant.tripleTotalCoins,
            });
            const onTriple = activeAd.onTripleGranted;
            setActiveAd(null);
            setAdLifecycleState('idle');
            onTriple?.(tripleGrant.bonusCoinsGranted);
            pushValidationPopup({
              code: `triple_coins_ok_${activeAd.levelId}`,
              type: 'success',
              title: t.tripleCoinsSuccessTitle,
              message: `+${tripleGrant.bonusCoinsGranted} ${t.coins} (${tripleGrant.normalCoins} → ${tripleGrant.tripleTotalCoins})`,
              force: true,
            });
          } else {
            setActiveAd(null);
            setAdLifecycleState('idle');
            pushValidationPopup({
              code: 'triple_already_claimed',
              type: 'warning',
              title: t.tripleCoinsTitle,
              message:
                tripleGrant.error === 'daily_limit_reached'
                  ? t.adDailyCapReached
                  : t.tripleCoinsAlreadyClaimed,
            });
          }
          return;
        }

        const grant = applyVerifiedRewardedAdCompletion(
          saveRef.current,
          activeAd.track,
          todayKey,
          outcome.rewardTxId
        );

        if (grant.ok) {
          commitSave(grant.save);
          soundEngine.playRewardCollect();
          analytics.track('rewarded_ad_completed', {
            track: activeAd.track,
            coins: grant.grantedCoins,
            hints: grant.grantedHints,
            keys: grant.grantedKeys,
          });
          const cb = activeAd.onGranted;
          setActiveAd(null);
          setAdLifecycleState('idle');
          if (grant.grantedHints > 0 || grant.grantedExtraMoves) {
            cb?.();
          }
          pushValidationPopup({
            code: 'ad_reward_granted',
            type: 'success',
            title: t.validationTitles.rewardGranted,
            message: t.adRewardSuccess,
            force: true,
          });
        }
        return;
      }

      if (outcome.reason === 'dismissed_early') {
        setActiveAd(null);
        setAdLifecycleState('idle');
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_cancelled',
          type: 'warning',
          title: t.validationTitles.warning,
          message: t.adCancelled,
        });
        return;
      }

      setAdErrorMessage(outcome.errorMessage || t.adFailedOffline);
    } finally {
      tripleBusyRef.current = false;
    }
  }, [
    activeAd,
    commitSave,
    pushValidationPopup,
    t.adCancelled,
    t.adDailyCapReached,
    t.adFailedOffline,
    t.adRewardSuccess,
    t.coins,
    t.tripleCoinsAlreadyClaimed,
    t.tripleCoinsSuccessTitle,
    t.tripleCoinsTitle,
    t.validationTitles.rewardGranted,
    t.validationTitles.warning,
    todayKey,
    weekKey,
  ]);

  // Execute real native AdMob rewarded ad to mint a single-use coin-spend unlock token
  const handleStartCoinSpendUnlockAd = useCallback(async () => {
    const req = activeUnlockRequest;
    if (!req || unlockBusyRef.current) return;

    if (!adService.isOnline()) {
      setUnlockAdError(t.adFailedOffline);
      return;
    }
    if (getRemainingDailyAds(saveRef.current, todayKey) <= 0) {
      setUnlockAdError(t.adDailyCapReached);
      return;
    }
    if (req.coinCost > 0 && saveRef.current.coins < req.coinCost) {
      setUnlockAdError(t.unlockSpendInsufficient);
      return;
    }

    unlockBusyRef.current = true;
    setUnlockAdError(null);

    try {
      const trackForAd: RewardedAdTrack =
        req.featureId === 'extra_moves' ? 'extra_moves' : 'hint';
      const outcome = adService.isRewardedInterstitialSupported()
        ? await adService.requestRewardedInterstitialAd(trackForAd, (state) => {
            setUnlockAdState(state);
          })
        : await adService.requestRewardedAd(trackForAd, (state) => {
            setUnlockAdState(state);
          });

      if (outcome.earnedReward && outcome.rewardTxId) {
        const token = createSingleUseAdUnlockToken(
          req.featureId,
          req.coinCost,
          outcome.rewardTxId
        );
        const txResult = executeAdUnlockedCoinTransaction(saveRef.current, {
          token,
          expectedFeatureId: req.featureId,
          expectedCoinCost: req.coinCost,
          reason: req.reason,
          usedTokenIds: usedUnlockTokenIdsRef.current,
          todayKey,
        });

        if (!txResult.ok) {
          setUnlockAdState('idle');
          const msg =
            txResult.error === 'insufficient_coins'
              ? t.unlockSpendInsufficient
              : txResult.error === 'daily_limit_reached'
              ? t.adDailyCapReached
              : t.adFailedOffline;
          setUnlockAdError(msg);
          return;
        }

        // Apply atomic item grant (booster / level key) in the exact same save commit
        let nextSave = txResult.save;
        if (req.grantType === 'booster' && req.boosterKey) {
          nextSave = {
            ...nextSave,
            boosters: {
              ...nextSave.boosters,
              [req.boosterKey]: nextSave.boosters[req.boosterKey] + 1,
            },
          };
        } else if (req.grantType === 'key') {
          nextSave = {
            ...nextSave,
            levelKeys: nextSave.levelKeys + 1,
          };
        }

        commitSave(nextSave);
        if (txResult.deductedCoins > 0) {
          analytics.track('coins_spent', {
            amount: txResult.deductedCoins,
            reason: req.reason,
            unlockedByAd: true,
          });
        }
        analytics.track('rewarded_ad_completed', {
          track: `unlock_${req.featureId}`,
          coinsSpent: txResult.deductedCoins,
        });

        const exec = req.onExecute;
        setActiveUnlockRequest(null);
        setUnlockAdState('idle');
        setUnlockAdError(null);
        soundEngine.playRewardCollect();

        if (exec) {
          exec();
        } else {
          pushValidationPopup({
            code: `unlock_buy_${req.featureId}_ok`,
            type: 'success',
            title: t.unlockSpendSuccess,
            message: `${req.featureName} +1`,
            force: true,
          });
        }
        return;
      }

      if (outcome.reason === 'dismissed_early') {
        setActiveUnlockRequest(null);
        setUnlockAdState('idle');
        setUnlockAdError(null);
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'ad_cancelled',
          type: 'warning',
          title: t.validationTitles.warning,
          message: t.adCancelled,
        });
        return;
      }

      setUnlockAdError(outcome.errorMessage || t.adFailedOffline);
    } finally {
      unlockBusyRef.current = false;
    }
  }, [
    activeUnlockRequest,
    commitSave,
    pushValidationPopup,
    t.adCancelled,
    t.adDailyCapReached,
    t.adFailedOffline,
    t.unlockSpendInsufficient,
    t.unlockSpendSuccess,
    t.validationTitles.warning,
    todayKey,
  ]);

  const handleSpendCoinsOrBooster = useCallback(
    (booster: BoosterType, coinCost: number, reason: string): boolean => {
      const prev = saveRef.current;
      if (prev.boosters[booster] > 0) {
        commitSave({
          ...prev,
          boosters: {
            ...prev.boosters,
            [booster]: prev.boosters[booster] - 1,
          },
          updatedAt: Date.now(),
        });
        return true;
      }
      const tx = applyCoinTransaction(prev, -coinCost, reason, undefined, 'store');
      if (!tx.ok) {
        return false;
      }
      analytics.track('coins_spent', { amount: coinCost, reason });
      commitSave(tx.save);
      return true;
    },
    [commitSave]
  );

  const handleUnlockCampaignShortcut = useCallback(
    (levelId: number) => {
      if (saveRef.current.levelKeys <= 0) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'need_key',
          type: 'warning',
          title: t.levelKeys,
          message: t.needLevelKey,
        });
        return;
      }
      pushValidationPopup({
        code: `unlock_shortcut_${levelId}`,
        type: 'confirm',
        title: `${t.level} ${levelId}`,
        message: t.unlockShortcutConfirm,
        confirmLabel: t.unlockWithKey,
        cancelLabel: t.cancel,
        onConfirm: () => {
          updateSave((prev) => {
            if (prev.levelKeys <= 0 || prev.keyUnlockedLevels.includes(levelId)) return prev;
            return {
              ...prev,
              levelKeys: prev.levelKeys - 1,
              keyUnlockedLevels: [...prev.keyUnlockedLevels, levelId],
              updatedAt: Date.now(),
            };
          });
          soundEngine.playRewardCollect();
          startLevel(levelId);
        },
      });
    },
    [
      pushValidationPopup,
      startLevel,
      t.cancel,
      t.level,
      t.levelKeys,
      t.needLevelKey,
      t.unlockShortcutConfirm,
      t.unlockWithKey,
      updateSave,
    ]
  );

  const handleUnlockBonusLevel = useCallback(
    (bonusIndex: number) => {
      if (saveRef.current.levelKeys <= 0) {
        soundEngine.playInvalid();
        pushValidationPopup({
          code: 'need_key_bonus',
          type: 'warning',
          title: t.levelKeys,
          message: t.needLevelKey,
        });
        return;
      }
      pushValidationPopup({
        code: `unlock_bonus_${bonusIndex}`,
        type: 'confirm',
        title: `${t.bonusVault} #${bonusIndex}`,
        message: t.unlockShortcutConfirm,
        confirmLabel: t.unlockWithKey,
        cancelLabel: t.cancel,
        onConfirm: () => {
          updateSave((prev) => {
            if (prev.levelKeys <= 0 || prev.unlockedBonusLevels.includes(bonusIndex)) return prev;
            return {
              ...prev,
              levelKeys: prev.levelKeys - 1,
              unlockedBonusLevels: [...prev.unlockedBonusLevels, bonusIndex],
              updatedAt: Date.now(),
            };
          });
          soundEngine.playRewardCollect();
          startLevel(-(100 + bonusIndex));
        },
      });
    },
    [
      pushValidationPopup,
      startLevel,
      t.bonusVault,
      t.cancel,
      t.levelKeys,
      t.needLevelKey,
      t.unlockShortcutConfirm,
      t.unlockWithKey,
      updateSave,
    ]
  );

  // Compliant Google Play Billing purchase flow (NEVER fakes purchase approval on web)
  const handlePurchasePlayProduct = useCallback(
    async (productId: string) => {
      setBillingBusyProductId(productId);
      try {
        const idToken = authUser ? await authUser.getIdToken() : null;
        const result = await billingService.purchaseProduct(productId, idToken);

        if (result.verified && result.purchaseToken) {
          const applied = applyVerifiedPurchaseGrant(
            saveRef.current,
            productId,
            result.purchaseToken
          );
          if (applied.ok) {
            commitSave(applied.save);
            soundEngine.playRewardCollect();
            pushValidationPopup({
              code: `iap_granted_${productId}`,
              type: 'success',
              title: t.validationTitles.rewardGranted,
              message: t.adRewardSuccess,
              force: true,
            });
          }
          return;
        }

        if (result.state === 'cancelled') {
          pushValidationPopup({
            code: 'iap_cancelled',
            type: 'info',
            title: t.playBillingSectionTitle,
            message: t.playBillingCancelled,
          });
        } else if (result.state === 'pending') {
          pushValidationPopup({
            code: 'iap_pending',
            type: 'info',
            title: t.playBillingSectionTitle,
            message: t.playBillingPending,
          });
        } else {
          pushValidationPopup({
            code: `iap_${result.state}`,
            type: 'warning',
            title: t.playBillingSectionTitle,
            message: result.message || t.playBillingWebNotice,
            force: true,
          });
        }
      } finally {
        setBillingBusyProductId(null);
      }
    },
    [
      authUser,
      commitSave,
      pushValidationPopup,
      t.adRewardSuccess,
      t.playBillingCancelled,
      t.playBillingPending,
      t.playBillingSectionTitle,
      t.playBillingWebNotice,
      t.validationTitles.rewardGranted,
    ]
  );

  const handleRestorePurchases = useCallback(async () => {
    setRestoringPurchases(true);
    try {
      const idToken = authUser ? await authUser.getIdToken() : null;
      const result = await billingService.restorePurchases(idToken);
      if (result.state === 'unavailable_web') {
        pushValidationPopup({
          code: 'restore_web',
          type: 'info',
          title: t.restorePurchases,
          message: result.message || t.playBillingWebNotice,
          force: true,
        });
        return;
      }

      if (result.restoredProducts.length === 0) {
        pushValidationPopup({
          code: 'restore_empty',
          type: 'info',
          title: t.restorePurchases,
          message: t.restorePurchasesEmpty,
        });
        return;
      }

      let nextSave = saveRef.current;
      for (const item of result.restoredProducts) {
        const applied = applyVerifiedPurchaseGrant(nextSave, item.productId, item.purchaseToken);
        if (applied.ok) nextSave = applied.save;
      }
      commitSave(nextSave);
      soundEngine.playRewardCollect();
      pushValidationPopup({
        code: 'restore_ok',
        type: 'success',
        title: t.restorePurchases,
        message: t.restorePurchasesSuccess,
      });
    } finally {
      setRestoringPurchases(false);
    }
  }, [
    authUser,
    commitSave,
    pushValidationPopup,
    t.playBillingWebNotice,
    t.restorePurchases,
    t.restorePurchasesEmpty,
    t.restorePurchasesSuccess,
  ]);

  const handleSelectTheme = useCallback(
    (themeId: BoardThemeId) => {
      const def = BOARD_THEMES[themeId];
      if (!def) return;
      if (def.requiresPack && !saveRef.current.entitlements.themePack) {
        pushValidationPopup({
          code: 'theme_locked',
          type: 'info',
          title: t.boardThemesTitle,
          message: t.playBillingWebNotice,
        });
        return;
      }
      soundEngine.playButtonClick();
      updateSave((prev) => ({ ...prev, activeTheme: themeId, updatedAt: Date.now() }));
    },
    [pushValidationPopup, t.boardThemesTitle, t.playBillingWebNotice, updateSave]
  );

  const handleLevelComplete = useCallback(
    (stars: 1 | 2 | 3, movesUsed: number, bonusCrystalCoins: number, runId?: string) => {
      updateSave((prev) => {
        const result = applyLevelCompletionToSave(
          prev,
          activeLevel,
          stars,
          movesUsed,
          bonusCrystalCoins,
          todayKey,
          weekKey,
          runId
        );

        if (result.reward.mode === 'campaign') {
          analytics.track('level_completed', {
            levelId: activeLevel.id,
            stars,
            movesUsed,
            coinsEarned: result.reward.totalCoins,
          });
          analytics.track('coins_earned', {
            amount: result.reward.totalCoins,
            source: 'level_complete',
          });
        }

        return result.save;
      });

      setLevelsSinceInterstitial((c) => c + 1);
      if (adService.isRewardedInterstitialSupported() && adService.isOnline()) {
        void adService.preloadRewardedInterstitial();
      }
    },
    [activeLevel, todayKey, updateSave, weekKey]
  );

  const handleNextLevelPress = async () => {
    if (nextLevelBusyRef.current) return;
    if (activeLevel.id < 1 || activeLevel.id >= TOTAL_CAMPAIGN_LEVELS) return;
    nextLevelBusyRef.current = true;
    try {
      const nextId = Math.min(TOTAL_CAMPAIGN_LEVELS, activeLevel.id + 1);
      if (
        stats.completedLevels >= 15 &&
        !save.feedbackSubmitted &&
        !save.ratingPromptDismissed
      ) {
        setShowFeedbackModal(true);
      }

      // Post-level transition only (never mid-puzzle) and strictly suppressed for Ad-Free users
      if (
        adService.canShowRewardedInterstitialTransition(
          levelsSinceInterstitial,
          save.entitlements.adFree,
          false
        )
      ) {
        const transitionAd = await adService.requestTransitionRewardedInterstitial(
          save.entitlements.adFree,
          false
        );
        if (transitionAd.shown) {
          setLevelsSinceInterstitial(0);
        }
        if (
          transitionAd.earnedReward &&
          transitionAd.rewardTxId &&
          getRemainingDailyAds(saveRef.current, todayKey) > 0
        ) {
          const grant = applyVerifiedRewardedAdCompletion(
            saveRef.current,
            'coins',
            todayKey,
            transitionAd.rewardTxId
          );
          if (grant.ok) {
            commitSave(grant.save);
            soundEngine.playRewardCollect();
            analytics.track('rewarded_ad_completed', {
              track: 'coins',
              coins: grant.grantedCoins,
              hints: grant.grantedHints,
              keys: grant.grantedKeys,
            });
          }
        }
      } else if (
        adService.canShowInterstitial(levelsSinceInterstitial, save.entitlements.adFree, false)
      ) {
        await adService.requestInterstitialAd(save.entitlements.adFree, false);
        setLevelsSinceInterstitial(0);
      }

      startLevel(nextId);
    } finally {
      nextLevelBusyRef.current = false;
    }
  };

  const handleClaimDailyLogin = useCallback(
    (_dayIndex: number, rewardCoins: number) => {
      updateSave((prev) => {
        const key = `daily_login_${todayKey}`;
        const tx = applyCoinTransaction(prev, rewardCoins, 'daily_login', key, 'daily');
        if (!tx.ok) return prev;
        soundEngine.playRewardCollect();
        analytics.track('coins_earned', { amount: rewardCoins, source: 'daily_login' });
        return {
          ...tx.save,
          dailyStreak: prev.dailyStreak + 1,
          lastDailyClaimDate: todayKey,
        };
      });
    },
    [todayKey, updateSave]
  );

  const handleClaimChapterReward = useCallback(
    (chapterId: number, rewardCoins: number) => {
      updateSave((prev) => {
        if (prev.claimedChapterRewards.includes(chapterId)) return prev;
        const key = `chapter_reward_${chapterId}`;
        const tx = applyCoinTransaction(
          prev,
          rewardCoins,
          `chapter_${chapterId}_chest`,
          key,
          'gameplay'
        );
        if (!tx.ok) return prev;
        soundEngine.playRewardCollect();
        analytics.track('chapter_completed', { chapterId });
        return {
          ...tx.save,
          claimedChapterRewards: [...tx.save.claimedChapterRewards, chapterId],
        };
      });
    },
    [updateSave]
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string, rewardCoins: number, rewardKeys = 0) => {
      updateSave((prev) => {
        if (prev.claimedAchievements.includes(achievementId)) return prev;
        const key = `achievement_${achievementId}`;
        const tx = applyCoinTransaction(
          prev,
          rewardCoins,
          `achievement_${achievementId}`,
          key,
          'achievement'
        );
        if (!tx.ok) return prev;
        soundEngine.playAchievementUnlock();
        return {
          ...tx.save,
          levelKeys: tx.save.levelKeys + rewardKeys,
          claimedAchievements: [...tx.save.claimedAchievements, achievementId],
        };
      });
    },
    [updateSave]
  );

  const handleChangeLanguage = useCallback(
    (language: Language) => {
      soundEngine.playButtonClick();
      updateSave((prev) => {
        const next = { ...prev, language, updatedAt: Date.now() };
        if (authUser) {
          void syncExistingPushTokenPrefs({
            uid: authUser.uid,
            language,
            prefs: next.notificationPrefs,
          });
        }
        return next;
      });
    },
    [authUser, updateSave]
  );

  const handleChangeVolume = useCallback(
    (key: 'soundVolume' | 'musicVolume', raw: number) => {
      const value = clampVolume(raw, key === 'soundVolume' ? 85 : 70);
      updateSave((prev) => ({
        ...prev,
        [key]: value,
        updatedAt: Date.now(),
      }));
    },
    [updateSave]
  );

  const handleToggleMasterNotifications = useCallback(() => {
    soundEngine.playButtonClick();
    const curr = saveRef.current.notificationPrefs;

    if (curr.masterEnabled) {
      const nextPrefs = { ...curr, masterEnabled: false };
      updateSave((prev) => ({
        ...prev,
        notificationPrefs: nextPrefs,
        updatedAt: Date.now(),
      }));
      if (authUser) {
        void syncExistingPushTokenPrefs({
          uid: authUser.uid,
          language: saveRef.current.language,
          prefs: nextPrefs,
        });
      }
      return;
    }

    const browserPerm = getBrowserNotificationPermission();
    if (browserPerm === 'denied') {
      updateSave((prev) => ({
        ...prev,
        notificationPrefs: {
          ...prev.notificationPrefs,
          permissionAsked: true,
          permissionState: 'denied',
        },
        updatedAt: Date.now(),
      }));
      pushValidationPopup({
        code: 'notifications_blocked',
        type: 'warning',
        title: t.notifications,
        message: t.permissionBlockedNotice,
      });
      return;
    }

    setShowPermissionModal(true);
  }, [authUser, pushValidationPopup, t.notifications, t.permissionBlockedNotice, updateSave]);

  const handleConfirmPermissionModal = useCallback(async () => {
    setShowPermissionModal(false);
    if (!authUser) return;

    const current = saveRef.current;
    const outcome = await registerDevicePushToken({
      uid: authUser.uid,
      language: current.language,
      prefs: {
        ...current.notificationPrefs,
        masterEnabled: true,
        permissionAsked: true,
      },
    });

    const grantedOrDefault = outcome.permission === 'granted';
    const nextPrefs = {
      ...current.notificationPrefs,
      masterEnabled: grantedOrDefault,
      permissionAsked: true,
      permissionState: outcome.permission,
    };

    updateSave((prev) => ({
      ...prev,
      notificationPrefs: nextPrefs,
      updatedAt: Date.now(),
    }));

    if (outcome.permission === 'denied') {
      pushValidationPopup({
        code: 'permission_denied',
        type: 'warning',
        title: t.notifications,
        message: t.permissionBlockedNotice,
      });
    } else if (grantedOrDefault) {
      soundEngine.playRewardCollect();
      pushValidationPopup({
        code: 'permission_granted',
        type: 'success',
        title: t.notifications,
        message: t.permissionBenefitTitle,
      });
    }
  }, [
    authUser,
    pushValidationPopup,
    t.notifications,
    t.permissionBenefitTitle,
    t.permissionBlockedNotice,
    updateSave,
  ]);

  const handleToggleNotificationCategory = useCallback(
    (cat: NotificationCategory) => {
      soundEngine.playButtonClick();
      updateSave((prev) => {
        const nextPrefs = {
          ...prev.notificationPrefs,
          categories: {
            ...prev.notificationPrefs.categories,
            [cat]: !prev.notificationPrefs.categories[cat],
          },
        };
        if (authUser) {
          void syncExistingPushTokenPrefs({
            uid: authUser.uid,
            language: prev.language,
            prefs: nextPrefs,
          });
        }
        return {
          ...prev,
          notificationPrefs: nextPrefs,
          updatedAt: Date.now(),
        };
      });
    },
    [authUser, updateSave]
  );

  const handleMarkInboxRead = useCallback(
    (id: string) => {
      updateSave((prev) => {
        if (prev.inboxReadIds.includes(id)) return prev;
        return {
          ...prev,
          inboxReadIds: [...prev.inboxReadIds.slice(-290), id],
          updatedAt: Date.now(),
        };
      });
    },
    [updateSave]
  );

  const handleMarkAllInboxRead = useCallback(() => {
    soundEngine.playButtonClick();
    updateSave((prev) => {
      const merged = Array.from(
        new Set([...prev.inboxReadIds, ...inboxItems.map((i) => i.id)])
      ).slice(-300);
      return {
        ...prev,
        inboxReadIds: merged,
        updatedAt: Date.now(),
      };
    });
  }, [inboxItems, updateSave]);

  const handleRequestClearHistory = useCallback(() => {
    soundEngine.playButtonClick();
    pushValidationPopup({
      code: 'confirm_clear_history',
      type: 'confirm',
      title: t.clearHistoryConfirmTitle,
      message: t.clearHistoryConfirmBody,
      confirmLabel: t.clearHistory,
      cancelLabel: t.cancel,
      onConfirm: () => {
        updateSave((prev) => ({
          ...prev,
          inboxClearedAt: Date.now(),
          updatedAt: Date.now(),
        }));
      },
    });
  }, [
    pushValidationPopup,
    t.cancel,
    t.clearHistory,
    t.clearHistoryConfirmBody,
    t.clearHistoryConfirmTitle,
    updateSave,
  ]);

  // Separate Admin Notification Console (`/admin` or `?admin=1`)
  if (isAdminRoute) {
    return (
      <>
        <AdminNotificationConsole
          user={authUser}
          onGoogleSignIn={handleGoogleSignIn}
          onBackToGame={() => {
            try {
              window.history.pushState({}, '', '/');
            } catch {
              // Ignore history error
            }
            setIsAdminRoute(false);
          }}
        />
        {popupQueue.active && (
          <ValidationPopupModal
            popup={popupQueue.active}
            t={t}
            onDismiss={handleDismissPopup}
          />
        )}
      </>
    );
  }

  // Boot splash while Firebase Auth resolves session state or restores an authenticated session
  if (!authReady || (authUser && restoringProfile && !profileLoadFailed && profileLoadedUid !== authUser.uid)) {
    return (
      <div className="min-h-screen w-full bg-[#090A12] flex flex-col items-center justify-center gap-5 p-6">
        <RubiLogoLockup />
        <div className="flex items-center gap-2.5 text-sm text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
          <span>{t.restoringProgress}</span>
        </div>
      </div>
    );
  }

  // Strictly enforce authentication & verified cloud profile load before exposing any game screen
  if (!isAuthenticatedReady || screen === 'signin') {
    return (
      <>
        <GoogleSignInScreen
          t={t}
          language={preAuthLanguage}
          loading={authLoading}
          restoring={restoringProfile}
          error={authError}
          profileLoadFailed={profileLoadFailed}
          onEmailSignIn={handleEmailSignIn}
          onEmailRegister={handleEmailRegister}
          onPasswordReset={handlePasswordReset}
          onGoogleSignIn={handleGoogleSignIn}
          onRetryRestore={handleRetryRestore}
          onSwitchAccount={executeSignOut}
          onClearError={() => setAuthError(null)}
          onToggleLanguage={() =>
            setPreAuthLanguage((l) => (l === 'en' ? 'ta' : 'en'))
          }
        />
        {popupQueue.active && (
          <ValidationPopupModal
            popup={popupQueue.active}
            t={t}
            onDismiss={handleDismissPopup}
          />
        )}
      </>
    );
  }

  return (
    <>
      {screen === 'menu' && (
        <MainMenuHub
          t={t}
          save={save}
          language={save.language}
          dailyCompletedToday={save.completedDailyDates.includes(todayKey)}
          dailyClaimedToday={save.lastDailyClaimDate === todayKey}
          unreadNotificationsCount={unreadNotificationsCount}
          onPlayCurrent={() => startLevel(save.currentLevel)}
          onPlayDaily={() => startLevel(-1)}
          onPlayWeekly={() => startLevel(-2)}
          onOpenHowToPlay={() => {
            soundEngine.playButtonClick();
            setShowHowToPlay(true);
          }}
          onNavigate={(dest) => {
            soundEngine.playButtonClick();
            if (dest === 'rewards') setRewardsInitialTab('rewards');
            navigateTo(dest);
          }}
        />
      )}

      {screen === 'map' && (
        <LevelMapScreen
          t={t}
          language={save.language}
          save={save}
          onSelectLevel={(id) => startLevel(id)}
          onUnlockCampaignShortcut={handleUnlockCampaignShortcut}
          onUnlockBonusLevel={handleUnlockBonusLevel}
          onNotifyLocked={() => {
            soundEngine.playInvalid();
            pushValidationPopup({
              code: 'locked_level',
              type: 'warning',
              title: t.validationTitles.selectLevel,
              message: t.validationMessages.selectLevel,
            });
          }}
          onClaimChapterReward={handleClaimChapterReward}
          onBack={() => navigateTo('menu')}
        />
      )}

      {screen === 'play' && (
        <GameplayScreen
          t={t}
          language={save.language}
          level={activeLevel}
          save={save}
          todayKey={todayKey}
          weekKey={weekKey}
          hasNextLevel={activeLevel.id > 0 && activeLevel.id < TOTAL_CAMPAIGN_LEVELS}
          onSpendCoinsOrBooster={handleSpendCoinsOrBooster}
          onLevelComplete={handleLevelComplete}
          onWatchRewardedAd={(track, cb) => handleRequestRewardedTrack(track, cb)}
          onRequestTripleCoins={handleRequestTripleCoins}
          onRequestAdUnlockedAction={handleRequestCoinSpendUnlock}
          onNotifyPopup={pushValidationPopup}
          onNextLevel={() => void handleNextLevelPress()}
          onBackToMap={() => navigateTo('map')}
          onBackToMenu={() => navigateTo('menu')}
          onToggleSound={() =>
            updateSave((prev) => ({
              ...prev,
              soundEnabled: !prev.soundEnabled,
              updatedAt: Date.now(),
            }))
          }
        />
      )}

      {screen === 'daily' && (
        <DailyRewardsScreen
          t={t}
          save={save}
          todayKey={todayKey}
          dailyChallengeDone={save.completedDailyDates.includes(todayKey)}
          weeklyChallengeDone={save.completedWeeklyKeys.includes(weekKey)}
          onClaimDailyLogin={handleClaimDailyLogin}
          onPlayDailyChallenge={() => startLevel(-1)}
          onPlayWeeklyChallenge={() => startLevel(-2)}
          onBack={() => navigateTo('menu')}
        />
      )}

      {screen === 'rewards' && (
        <RewardsShopScreen
          t={t}
          language={save.language}
          save={save}
          todayKey={todayKey}
          initialTab={rewardsInitialTab}
          nativeBillingAvailable={nativeBillingAvailable}
          livePrices={livePrices}
          billingBusyProductId={billingBusyProductId}
          restoringPurchases={restoringPurchases}
          onWatchRewardedTrack={(track) => handleRequestRewardedTrack(track)}
          onRequestAdUnlockedPurchase={handleRequestCoinSpendUnlock}
          onPurchasePlayProduct={(productId) => void handlePurchasePlayProduct(productId)}
          onRestorePurchases={() => void handleRestorePurchases()}
          onSelectTheme={handleSelectTheme}
          onClaimAchievement={handleClaimAchievement}
          onNotifyPopup={pushValidationPopup}
          onBack={() => navigateTo('menu')}
        />
      )}

      {screen === 'profile' && (
        <ProfileLeaderboardScreen
          t={t}
          save={save}
          onUpdateNickname={(nickname) =>
            updateSave((prev) => ({ ...prev, nickname, updatedAt: Date.now() }))
          }
          onBack={() => navigateTo('menu')}
        />
      )}

      {screen === 'inbox' && (
        <NotificationInboxScreen
          t={t}
          items={inboxItems}
          unreadCount={unreadNotificationsCount}
          onMarkRead={handleMarkInboxRead}
          onMarkAllRead={handleMarkAllInboxRead}
          onClearHistory={handleRequestClearHistory}
          onOpenDestination={(item) => {
            handleMarkInboxRead(item.id);
            openDestinationTarget(item.destinationUrl);
          }}
          onBack={() => navigateTo('menu')}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          t={t}
          save={save}
          unreadNotificationsCount={unreadNotificationsCount}
          restoringPurchases={restoringPurchases}
          onChangeLanguage={handleChangeLanguage}
          onToggleSetting={(key) => {
            const nextVal = !saveRef.current[key];
            updateSave((prev) => ({
              ...prev,
              [key]: nextVal,
              updatedAt: Date.now(),
            }));
            if (key === 'soundEnabled' && nextVal) {
              soundEngine.playButtonClick();
            } else if (key === 'hapticsEnabled' && nextVal) {
              soundEngine.vibrate(25);
            }
          }}
          onChangeVolume={handleChangeVolume}
          onToggleMasterNotifications={handleToggleMasterNotifications}
          onToggleNotificationCategory={handleToggleNotificationCategory}
          onOpenInbox={() => {
            soundEngine.playButtonClick();
            navigateTo('inbox');
          }}
          onClearNotificationHistory={handleRequestClearHistory}
          onRestorePurchases={() => void handleRestorePurchases()}
          onOpenHowToPlay={() => {
            soundEngine.playButtonClick();
            setShowHowToPlay(true);
          }}
          onSignOut={handleRequestSignOut}
          onBack={() => navigateTo('menu')}
        />
      )}

      {activeAd && (
        <RewardedAdDisclosureModal
          t={t}
          rewardLabel={activeAd.rewardLabel}
          rewardDetail={activeAd.rewardDetail}
          remainingDailyAds={getRemainingDailyAds(save, todayKey)}
          dailyLimit={REWARD_CONFIG.dailyRewardedAdLimit}
          adState={adLifecycleState}
          nativeAvailable={nativeAdMobAvailable}
          errorMessage={adErrorMessage}
          onStartAd={() => void handleStartNativeRewardedAd()}
          onClose={() => {
            setActiveAd(null);
            setAdLifecycleState('idle');
            setAdErrorMessage(null);
          }}
        />
      )}

      {activeUnlockRequest && (
        <CoinSpendAdUnlockModal
          t={t}
          featureName={activeUnlockRequest.featureName}
          coinCost={activeUnlockRequest.coinCost}
          currentBalance={save.coins}
          remainingDailyAds={getRemainingDailyAds(save, todayKey)}
          dailyLimit={REWARD_CONFIG.dailyRewardedAdLimit}
          adState={unlockAdState}
          nativeAvailable={nativeAdMobAvailable}
          errorMessage={unlockAdError}
          onWatchAdUnlock={() => void handleStartCoinSpendUnlockAd()}
          onCancel={() => {
            setActiveUnlockRequest(null);
            setUnlockAdState('idle');
            setUnlockAdError(null);
          }}
        />
      )}

      {showHowToPlay && (
        <HowToPlayModal
          t={t}
          onClose={() => {
            setShowHowToPlay(false);
            if (!save.tutorialSeen) {
              updateSave((prev) => ({ ...prev, tutorialSeen: true, updatedAt: Date.now() }));
            }
          }}
        />
      )}

      {showFeedbackModal && authUser && (
        <FeedbackModal
          t={t}
          onRateSubmit={async (stars) => {
            await submitPlayerFeedback({
              uid: authUser.uid,
              category: 'rating',
              levelsCompleted: stats.completedLevels,
              rating: stars,
            });
            updateSave((prev) => ({ ...prev, feedbackSubmitted: true }));
          }}
          onFeedbackSubmit={async (message) => {
            await submitPlayerFeedback({
              uid: authUser.uid,
              category: 'feedback',
              levelsCompleted: stats.completedLevels,
              message,
            });
            updateSave((prev) => ({ ...prev, feedbackSubmitted: true }));
          }}
          onDismiss={() => {
            setShowFeedbackModal(false);
            updateSave((prev) => ({ ...prev, ratingPromptDismissed: true }));
          }}
        />
      )}

      {showPermissionModal && (
        <NotificationPermissionModal
          t={t}
          onAllow={() => {
            void handleConfirmPermissionModal();
          }}
          onDecline={() => {
            setShowPermissionModal(false);
          }}
        />
      )}

      {popupQueue.active && (
        <ValidationPopupModal
          popup={popupQueue.active}
          t={t}
          onDismiss={handleDismissPopup}
        />
      )}
    </>
  );
}
