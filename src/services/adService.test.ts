import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  ADMOB_READY_EVENT,
  createGameAdManager,
  DEFAULT_ADMOB_TEST_CONFIG,
  NativeAndroidAdMobBridge,
  OFFICIAL_TEST_ADMOB_IDS,
  PRODUCTION_ADMOB_RELEASE_IDS,
  resolveAdMobConfig,
  subscribeToNativeAdMobAvailability,
} from './adService';
import {
  applyVerifiedRewardedAdCompletion,
  getRemainingDailyAds,
  REWARD_CONFIG,
} from '../game/monetizationConfig';
import { createInitialSaveData } from '../services/storage';
import { AdLifecycleState } from '../game/types';

function withMockBrowserEnv(
  options: {
    online?: boolean;
    bridge?: NativeAndroidAdMobBridge;
  },
  fn: () => Promise<void> | void
): Promise<void> {
  const g = globalThis as unknown as {
    window?: { RubiAndroidAdMob?: NativeAndroidAdMobBridge };
    navigator?: { onLine?: boolean };
  };
  const prevWindow = g.window;
  const prevNavigator = g.navigator;

  g.window = options.bridge ? { RubiAndroidAdMob: options.bridge } : {};
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: options.online ?? true },
    configurable: true,
    writable: true,
  });

  const restore = () => {
    if (prevWindow === undefined) {
      delete g.window;
    } else {
      g.window = prevWindow;
    }
    if (prevNavigator === undefined) {
      delete g.navigator;
    } else {
      Object.defineProperty(globalThis, 'navigator', {
        value: prevNavigator,
        configurable: true,
        writable: true,
      });
    }
  };

  return Promise.resolve()
    .then(() => fn())
    .finally(restore);
}

test('AdMob config strictly defaults to official Google Test IDs in dev/test and gates production IDs to release', () => {
  // Default test/dev runtime MUST use official Google Test IDs
  assert.equal(DEFAULT_ADMOB_TEST_CONFIG.usingOfficialTestIds, true);
  assert.equal(DEFAULT_ADMOB_TEST_CONFIG.androidAppId, OFFICIAL_TEST_ADMOB_IDS.androidAppId);
  assert.equal(
    DEFAULT_ADMOB_TEST_CONFIG.rewardedInterstitialUnitId,
    OFFICIAL_TEST_ADMOB_IDS.rewardedInterstitialUnitId
  );

  // Even if VITE_ADMOB_USE_PRODUCTION_IDS='true' is accidentally set during dev (`isProd: false`), keep Test IDs
  const devGuard = resolveAdMobConfig({
    isProd: false,
    VITE_ADMOB_USE_PRODUCTION_IDS: 'true',
    VITE_ADMOB_ANDROID_APP_ID: PRODUCTION_ADMOB_RELEASE_IDS.androidAppId,
    VITE_ADMOB_REWARDED_INTERSTITIAL_UNIT_ID:
      PRODUCTION_ADMOB_RELEASE_IDS.rewardedInterstitialUnitId,
  });
  assert.equal(devGuard.usingOfficialTestIds, true);
  assert.equal(devGuard.androidAppId, OFFICIAL_TEST_ADMOB_IDS.androidAppId);
  assert.equal(
    devGuard.rewardedInterstitialUnitId,
    OFFICIAL_TEST_ADMOB_IDS.rewardedInterstitialUnitId
  );

  // Release build (`isProd: true` + `VITE_ADMOB_USE_PRODUCTION_IDS: 'true'`) enables production IDs
  const releaseConfig = resolveAdMobConfig({
    isProd: true,
    VITE_ADMOB_USE_PRODUCTION_IDS: 'true',
  });
  assert.equal(releaseConfig.usingOfficialTestIds, false);
  assert.equal(releaseConfig.androidAppId, 'ca-app-pub-4456377501557773~9246734275');
  assert.equal(
    releaseConfig.rewardedInterstitialUnitId,
    'ca-app-pub-4456377501557773/3423561954'
  );
});

test('Web browser environment without native bridge reports unavailable and grants zero fake rewards', async () => {
  await withMockBrowserEnv({ online: true }, async () => {
    const manager = createGameAdManager();
    assert.equal(manager.isNativeAdMobAvailable(), false);
    assert.equal(manager.isRewardedInterstitialSupported(), false);

    const states: AdLifecycleState[] = [];
    const res = await manager.requestRewardedInterstitialAd('coins', (s) => states.push(s));
    assert.equal(res.format, 'rewarded_interstitial');
    assert.equal(res.state, 'unavailable');
    assert.equal(res.earnedReward, false);
    assert.equal(res.rewardTxId, undefined);
    assert.equal(res.reason, 'web_bridge_unavailable');
    assert.deepEqual(states, ['unavailable']);
  });
});

test('Rewarded Interstitial SDK initialization, preloading, display, and verified reward callback flow', async () => {
  let initCalls = 0;
  let loadCalls = 0;
  let ready = false;
  const loadedUnits: string[] = [];
  const shownPlacements: string[] = [];

  const bridge: NativeAndroidAdMobBridge = {
    isAvailable: () => true,
    initialize: async () => {
      initCalls += 1;
      return { initialized: true, usingTestIds: true };
    },
    isRewardedInterstitialReady: () => ready,
    preloadRewardedInterstitialAd: async (unitId: string) => {
      loadCalls += 1;
      loadedUnits.push(unitId);
      ready = true;
      return { loaded: true };
    },
    loadRewardedInterstitialAd: async (unitId: string) => {
      loadCalls += 1;
      loadedUnits.push(unitId);
      ready = true;
      return { loaded: true };
    },
    showRewardedInterstitialAd: async (placement) => {
      shownPlacements.push(placement);
      ready = false;
      return {
        shown: true,
        earnedReward: true,
        rewardAmount: 10,
        rewardType: 'coins',
        rewardTxId: 'admob_ri_tx_001',
        dismissed: false,
      };
    },
  };

  await withMockBrowserEnv({ online: true, bridge }, async () => {
    const manager = createGameAdManager();
    const init = await manager.initializeAdMob();
    assert.equal(init.initialized, true);
    assert.equal(initCalls, 1);

    // Explicit preload should succeed and reuse Official Test Rewarded Interstitial ID
    const preload = await manager.preloadRewardedInterstitial();
    assert.equal(preload.loaded, true);
    assert.equal(manager.isRewardedInterstitialReady(), true);
    assert.equal(loadedUnits[0], OFFICIAL_TEST_ADMOB_IDS.rewardedInterstitialUnitId);

    const states: AdLifecycleState[] = [];
    const res = await manager.requestRewardedInterstitialAd('coins', (s) => states.push(s));
    assert.equal(res.format, 'rewarded_interstitial');
    assert.equal(res.state, 'earned_reward');
    assert.equal(res.earnedReward, true);
    assert.equal(res.rewardTxId, 'admob_ri_tx_001');
    assert.equal(res.rewardAmount, 10);
    assert.deepEqual(shownPlacements, ['rewarded_coins']);
    // Because ad was preloaded, lifecycle moves straight to loaded -> displayed -> earned_reward
    assert.deepEqual(states, ['loaded', 'displayed', 'earned_reward']);

    // Verify existing economy rewards (coins, hints, keys, daily limit, replay protection) remain intact
    const today = '2026-12-02';
    let save = createInitialSaveData();
    const coinGrant = applyVerifiedRewardedAdCompletion(save, 'coins', today, res.rewardTxId!);
    assert.equal(coinGrant.ok, true);
    assert.equal(coinGrant.grantedCoins, REWARD_CONFIG.rewardedAdCoins);
    save = coinGrant.save;

    // Duplicate txId MUST be rejected
    const replayGrant = applyVerifiedRewardedAdCompletion(save, 'coins', today, res.rewardTxId!);
    assert.equal(replayGrant.ok, false);
    assert.equal(replayGrant.error, 'duplicate_tx');

    // Hint requires 2 verified completions
    const h1 = applyVerifiedRewardedAdCompletion(save, 'hint', today, 'admob_ri_h1');
    assert.equal(h1.ok, true);
    assert.equal(h1.grantedHints, 0);
    const h2 = applyVerifiedRewardedAdCompletion(h1.save, 'hint', today, 'admob_ri_h2');
    assert.equal(h2.ok, true);
    assert.equal(h2.grantedHints, 1);

    // Key requires 3 verified completions
    const k1 = applyVerifiedRewardedAdCompletion(h2.save, 'key', today, 'admob_ri_k1');
    const k2 = applyVerifiedRewardedAdCompletion(k1.save, 'key', today, 'admob_ri_k2');
    const k3 = applyVerifiedRewardedAdCompletion(k2.save, 'key', today, 'admob_ri_k3');
    assert.equal(k3.grantedKeys, 1);
    assert.equal(getRemainingDailyAds(k3.save, today), REWARD_CONFIG.dailyRewardedAdLimit - 6);
    assert.ok(loadCalls >= 1);
  });
});

test('Early dismissal and missing rewardTxId grant ZERO rewards safely', async () => {
  let mode: 'dismissed' | 'missing_tx' = 'dismissed';

  const bridge: NativeAndroidAdMobBridge = {
    isAvailable: () => true,
    initialize: async () => ({ initialized: true, usingTestIds: true }),
    loadRewardedInterstitialAd: async () => ({ loaded: true }),
    showRewardedInterstitialAd: async () => {
      if (mode === 'dismissed') {
        return { shown: true, earnedReward: false, dismissed: true };
      }
      return { shown: true, earnedReward: true, rewardTxId: '   ', dismissed: false };
    },
  };

  await withMockBrowserEnv({ online: true, bridge }, async () => {
    const manager = createGameAdManager();

    // Case 1: Early dismissal
    mode = 'dismissed';
    const dismissedStates: AdLifecycleState[] = [];
    const dismissed = await manager.requestRewardedInterstitialAd('key', (s) =>
      dismissedStates.push(s)
    );
    assert.equal(dismissed.state, 'dismissed');
    assert.equal(dismissed.earnedReward, false);
    assert.equal(dismissed.reason, 'dismissed_early');
    assert.equal(dismissed.rewardTxId, undefined);
    assert.equal(dismissedStates.at(-1), 'dismissed');

    // Case 2: Unverified reward without non-empty rewardTxId
    mode = 'missing_tx';
    const unverified = await manager.requestRewardedInterstitialAd('coins');
    assert.equal(unverified.state, 'failed');
    assert.equal(unverified.earnedReward, false);
    assert.equal(unverified.reason, 'unverified_reward');
  });
});

test('Load failure, show failure, SDK exception, and offline state fail safely with zero rewards', async () => {
  let behavior: 'load_fail' | 'show_fail' | 'throw' = 'load_fail';

  const bridge: NativeAndroidAdMobBridge = {
    isAvailable: () => true,
    initialize: async () => ({ initialized: true, usingTestIds: true }),
    loadRewardedInterstitialAd: async () => {
      if (behavior === 'load_fail') {
        return { loaded: false, error: '3: No fill' };
      }
      return { loaded: true };
    },
    showRewardedInterstitialAd: async () => {
      if (behavior === 'throw') {
        throw new Error('Native AdMob activity crashed');
      }
      return { shown: false, earnedReward: false, error: 'Display failed' };
    },
  };

  // Offline check
  await withMockBrowserEnv({ online: false, bridge }, async () => {
    const manager = createGameAdManager();
    const preload = await manager.preloadRewardedInterstitial();
    assert.equal(preload.loaded, false);

    const res = await manager.requestRewardedInterstitialAd('coins');
    assert.equal(res.state, 'failed');
    assert.equal(res.earnedReward, false);
    assert.equal(res.reason, 'offline');
  });

  // Online failures
  await withMockBrowserEnv({ online: true, bridge }, async () => {
    const manager = createGameAdManager();

    behavior = 'load_fail';
    const loadFail = await manager.requestRewardedInterstitialAd('coins');
    assert.equal(loadFail.state, 'failed');
    assert.equal(loadFail.earnedReward, false);
    assert.equal(loadFail.reason, 'load_failed');

    behavior = 'show_fail';
    const showFail = await manager.requestRewardedInterstitialAd('coins');
    assert.equal(showFail.state, 'failed');
    assert.equal(showFail.earnedReward, false);
    assert.equal(showFail.reason, 'show_failed');

    behavior = 'throw';
    const sdkErr = await manager.requestRewardedInterstitialAd('coins');
    assert.equal(sdkErr.state, 'failed');
    assert.equal(sdkErr.earnedReward, false);
    assert.equal(sdkErr.reason, 'sdk_error');
  });
});

test('Permanent Ad-Free entitlement and active gameplay guard strictly suppress transition Rewarded Interstitials', async () => {
  let showCalls = 0;

  const bridge: NativeAndroidAdMobBridge = {
    isAvailable: () => true,
    initialize: async () => ({ initialized: true, usingTestIds: true }),
    loadRewardedInterstitialAd: async () => ({ loaded: true }),
    showRewardedInterstitialAd: async () => {
      showCalls += 1;
      return {
        shown: true,
        earnedReward: true,
        rewardTxId: `admob_ri_transition_${showCalls}`,
      };
    },
  };

  await withMockBrowserEnv({ online: true, bridge }, async () => {
    const manager = createGameAdManager();

    // Ad-Free user MUST NEVER see transition Rewarded Interstitials
    assert.equal(manager.canShowRewardedInterstitialTransition(10, true, false), false);
    const adFreeRes = await manager.requestTransitionRewardedInterstitial(true, false);
    assert.equal(adFreeRes.shown, false);
    assert.equal(adFreeRes.earnedReward, false);
    assert.equal(adFreeRes.reason, 'ad_free_suppressed');
    assert.equal(showCalls, 0);

    // Active puzzle gameplay MUST NEVER show transition ads
    assert.equal(manager.canShowRewardedInterstitialTransition(10, false, true), false);
    const midPuzzleRes = await manager.requestTransitionRewardedInterstitial(false, true);
    assert.equal(midPuzzleRes.shown, false);
    assert.equal(midPuzzleRes.reason, 'active_gameplay_blocked');
    assert.equal(showCalls, 0);

    // Below threshold (4 < 5) suppressed
    assert.equal(manager.canShowRewardedInterstitialTransition(4, false, false), false);

    // Eligible post-level transition for non-Ad-Free user succeeds & activates cooldown
    assert.equal(manager.canShowRewardedInterstitialTransition(5, false, false), true);
    const okRes = await manager.requestTransitionRewardedInterstitial(false, false);
    assert.equal(okRes.shown, true);
    assert.equal(okRes.earnedReward, true);
    assert.equal(okRes.rewardTxId, 'admob_ri_transition_1');
    assert.equal(showCalls, 1);

    // Immediately after showing, cooldown suppresses back-to-back transitions
    assert.equal(manager.canShowRewardedInterstitialTransition(5, false, false), false);
  });
});

test('Native Android Gradle, Manifest, and Kotlin wrapper preserve package ID, separate debug test IDs from release IDs, and use RewardedInterstitialAd', () => {
  const root = process.cwd();
  const buildGradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
  const manifest = fs.readFileSync(
    path.join(root, 'android/app/src/main/AndroidManifest.xml'),
    'utf8'
  );
  const managerKt = fs.readFileSync(
    path.join(
      root,
      'android/app/src/main/java/com/rubimine/admob/RubiRewardedInterstitialManager.kt'
    ),
    'utf8'
  );
  const bridgeKt = fs.readFileSync(
    path.join(
      root,
      'android/app/src/main/java/com/rubimine/admob/RubiAdMobWebBridge.kt'
    ),
    'utf8'
  );
  const stringsXml = fs.readFileSync(
    path.join(root, 'android/app/src/main/res/values/strings.xml'),
    'utf8'
  );
  const rootBuildGradle = fs.readFileSync(path.join(root, 'android/build.gradle'), 'utf8');
  const gradleWrapper = fs.readFileSync(
    path.join(root, 'android/gradle/wrapper/gradle-wrapper.properties'),
    'utf8'
  );
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  // Google Play API 36 (Android 16) toolchain compatibility
  assert.match(rootBuildGradle, /compileSdkVersion = 36/);
  assert.match(rootBuildGradle, /targetSdkVersion = 36/);
  assert.match(rootBuildGradle, /com\.android\.tools\.build:gradle:8\.9\.1/);
  assert.match(rootBuildGradle, /kotlinVersion = '2\.0\.21'/);
  assert.match(gradleWrapper, /gradle-8\.11\.1-all\.zip/);

  // Package ID and app display name preserved consistently
  assert.match(buildGradle, /namespace "com\.rubimine"/);
  assert.match(buildGradle, /applicationId "com\.rubimine"/);
  assert.match(stringsXml, /<string name="app_name">RUBI MINE<\/string>/);
  assert.match(stringsXml, /<string name="package_name">com\.rubimine<\/string>/);
  assert.match(indexHtml, /viewport-fit=cover/);

  // Google Mobile Ads SDK integrated
  assert.match(buildGradle, /com\.google\.android\.gms:play-services-ads:/);

  // Official Google Test IDs configured in debug buildType
  assert.match(buildGradle, /ca-app-pub-3940256099942544~3347511713/);
  assert.match(buildGradle, /ca-app-pub-3940256099942544\/5354046379/);

  // Production RUBI MINE AdMob IDs configured in release buildType
  assert.match(buildGradle, /ca-app-pub-4456377501557773~9246734275/);
  assert.match(buildGradle, /ca-app-pub-4456377501557773\/3423561954/);

  // Manifest injects buildType placeholder for APPLICATION_ID and supports Android 16 config changes
  assert.match(manifest, /com\.google\.android\.gms\.ads\.APPLICATION_ID/);
  assert.match(manifest, /\$\{admobAppId\}/);
  assert.match(manifest, /density/);

  // Dedicated RewardedInterstitialAd SDK API used (never conflated with InterstitialAd)
  assert.match(
    managerKt,
    /import com\.google\.android\.gms\.ads\.rewardedinterstitial\.RewardedInterstitialAd/
  );
  assert.match(managerKt, /RewardedInterstitialAd\.load\(/);
  assert.match(managerKt, /MobileAds\.initialize\(/);
  assert.match(managerKt, /FullScreenContentCallback/);

  // Native WebView bridge exposes window.RubiAndroidAdMob contract
  assert.match(bridgeKt, /window\.RubiAndroidAdMob\s*=/);
  assert.match(bridgeKt, /showRewardedInterstitialAd/);
  assert.match(bridgeKt, /preloadRewardedInterstitialAd/);
});

test('GitHub Actions cloud Android workflows enforce JDK 21, Android SDK 36, Gradle 8.11.1, debug Test IDs, and secret-safe AAB builds', () => {
  const root = process.cwd();
  const debugWorkflow = fs.readFileSync(
    path.join(root, '.github/workflows/android-debug-apk.yml'),
    'utf8'
  );
  const releaseWorkflow = fs.readFileSync(
    path.join(root, '.github/workflows/android-release-aab.yml'),
    'utf8'
  );

  // Neither workflow may use invalid GitHub Actions `if: ... secrets.` expressions
  assert.doesNotMatch(debugWorkflow, /if:\s*.*secrets\./);
  assert.doesNotMatch(releaseWorkflow, /if:\s*.*secrets\./);

  // Required Android cloud toolchain versions (API 36)
  for (const wf of [debugWorkflow, releaseWorkflow]) {
    assert.match(wf, /java-version:\s*'21'/);
    assert.match(wf, /platforms;android-36/);
    assert.match(wf, /build-tools;36\.0\.0/);
    assert.match(wf, /gradle-version:\s*'8\.11\.1'/);
    assert.match(wf, /com\.rubimine/);
    assert.match(wf, /compileSdkVersion = 36/);
    assert.match(wf, /targetSdkVersion = 36/);
    // Never auto-upload to Google Play
    assert.doesNotMatch(wf, /upload-google-play|play-publisher/i);
  }

  // Debug workflow strictly enforces test AdMob IDs and never uses production AdMob IDs
  assert.match(debugWorkflow, /VITE_ADMOB_USE_PRODUCTION_IDS:\s*'false'/);
  assert.match(debugWorkflow, /ca-app-pub-3940256099942544~3347511713/);
  assert.match(debugWorkflow, /ca-app-pub-3940256099942544\/5354046379/);
  assert.doesNotMatch(debugWorkflow, /ca-app-pub-4456377501557773/);
  assert.match(debugWorkflow, /gradle :app:assembleDebug/);

  // Release workflow reads signing credentials exclusively from GitHub Secrets, defaults to versionCode 3, and packages mapping.txt when present
  assert.match(releaseWorkflow, /default:\s*'3'/);
  assert.match(releaseWorkflow, /secrets\.RUBI_UPLOAD_KEYSTORE_BASE64/);
  assert.match(releaseWorkflow, /secrets\.RUBI_UPLOAD_STORE_PASSWORD/);
  assert.match(releaseWorkflow, /secrets\.RUBI_UPLOAD_KEY_ALIAS/);
  assert.match(releaseWorkflow, /secrets\.RUBI_UPLOAD_KEY_PASSWORD/);
  assert.match(releaseWorkflow, /gradle :app:bundleRelease/);
  assert.match(releaseWorkflow, /mapping\/release\/mapping\.txt/);

  // Launcher icons exist for APK packaging
  assert.equal(
    fs.existsSync(path.join(root, 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png')),
    true
  );

  // Firebase Android google-services.json matches web project & Google Services Gradle plugin guards package com.rubimine
  const googleServicesPath = path.join(root, 'android/app/google-services.json');
  assert.equal(fs.existsSync(googleServicesPath), true);
  const googleServices = JSON.parse(fs.readFileSync(googleServicesPath, 'utf8'));
  const webFirebaseConfig = JSON.parse(
    fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8')
  );
  assert.equal(googleServices.project_info.project_id, webFirebaseConfig.projectId);
  assert.equal(googleServices.project_info.project_number, webFirebaseConfig.messagingSenderId);
  const rootGradle = fs.readFileSync(path.join(root, 'android/build.gradle'), 'utf8');
  const appGradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
  const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.match(rootGradle, /com\.google\.gms:google-services:/);
  assert.match(appGradle, /apply plugin: 'com\.google\.gms\.google-services'/);
  assert.match(appGradle, /"package_name": "com\.rubimine"/);

  // Stable Debug Signing configuration & keystore protection (while keeping release signing intact)
  assert.match(appGradle, /RUBI_DEBUG_STORE_FILE/);
  assert.match(appGradle, /RUBI_UPLOAD_STORE_FILE/);
  assert.match(gitignore, /\*\.jks/);
  assert.match(gitignore, /\*\.keystore/);
  assert.match(debugWorkflow, /secrets\.RUBI_DEBUG_KEYSTORE_BASE64/);
  assert.match(debugWorkflow, /secrets\.RUBI_DEBUG_STORE_PASSWORD/);
  assert.match(debugWorkflow, /secrets\.RUBI_DEBUG_KEY_ALIAS/);
  assert.match(debugWorkflow, /secrets\.RUBI_DEBUG_KEY_PASSWORD/);
  assert.match(debugWorkflow, /gradle :app:signingReport/);
  assert.match(debugWorkflow, /rm -f "\$RUNNER_TEMP\/rubi-debug-keystore\.jks"/);
});

test('Native Android Google Sign-In and Android 16 edge-to-edge are configured in MainActivity with matching OAuth clients', () => {
  const root = process.cwd();
  const mainActivity = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/com/rubimine/MainActivity.kt'),
    'utf8'
  );
  const firebaseTs = fs.readFileSync(path.join(root, 'src/services/firebase.ts'), 'utf8');
  const googleServices = JSON.parse(
    fs.readFileSync(path.join(root, 'android/app/google-services.json'), 'utf8')
  );
  const webFirebaseConfig = JSON.parse(
    fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8')
  );

  // MainActivity package, Android 16 edge-to-edge WindowInsetsCompat, and SocialLogin Google authorization forwarding
  assert.match(mainActivity, /^package com\.rubimine/m);
  assert.match(mainActivity, /WindowInsetsCompat\.Type\.systemBars\(\)/);
  assert.match(mainActivity, /WindowInsetsCompat\.Type\.displayCutout\(\)/);
  assert.match(mainActivity, /ViewCompat\.setOnApplyWindowInsetsListener/);
  assert.match(mainActivity, /ModifiedMainActivityForSocialLoginPlugin/);
  assert.match(mainActivity, /fun IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin\(/);
  assert.match(mainActivity, /override fun onActivityResult\(/);
  assert.match(mainActivity, /GoogleProvider\.REQUEST_AUTHORIZE_GOOGLE_MIN/);
  assert.match(mainActivity, /GoogleProvider\.REQUEST_AUTHORIZE_GOOGLE_MAX/);
  assert.match(mainActivity, /handleGoogleLoginIntent\(requestCode,\s*data\)/);

  // Existing AdMob bridge must remain intact in MainActivity
  assert.match(mainActivity, /RubiRewardedInterstitialManager/);
  assert.match(mainActivity, /RubiAdMobWebBridge/);

  // Native Google Sign-In initializes online mode and exchanges ID token via signInWithCredential
  assert.match(firebaseTs, /mode:\s*'online'/);
  assert.match(firebaseTs, /GoogleAuthProvider\.credential\(result\.idToken\)/);
  assert.match(firebaseTs, /signInWithCredential\(auth,\s*credential\)/);

  // google-services.json Web OAuth client (type 3) matches firebase-applet-config.json oAuthClientId
  const oauthClients: Array<{
    client_id: string;
    client_type: number;
    android_info?: { package_name?: string; certificate_hash?: string };
  }> = googleServices.client[0].oauth_client || [];
  const webClient = oauthClients.find(
    (c) => c.client_type === 3 && c.client_id === webFirebaseConfig.oAuthClientId
  );
  assert.ok(
    webClient,
    'Web OAuth client (client_type 3) must match firebase-applet-config.json oAuthClientId'
  );
});

test('Bridge-ready subscription handles late injection, foreground resume, duplicate events, and cleanup', async () => {
  type Listener = () => void;
  const winListeners = new Map<string, Set<Listener>>();
  const docListeners = new Map<string, Set<Listener>>();

  const add = (map: Map<string, Set<Listener>>, type: string, cb: Listener) => {
    let set = map.get(type);
    if (!set) {
      set = new Set();
      map.set(type, set);
    }
    set.add(cb);
  };
  const remove = (map: Map<string, Set<Listener>>, type: string, cb: Listener) => {
    map.get(type)?.delete(cb);
  };
  const emit = (map: Map<string, Set<Listener>>, type: string) => {
    for (const cb of [...(map.get(type) ?? [])]) cb();
  };

  const g = globalThis as unknown as {
    window?: Record<string, unknown>;
    document?: { hidden: boolean; addEventListener: Function; removeEventListener: Function };
    navigator?: { onLine?: boolean };
  };
  const prevWindow = g.window;
  const prevDocument = g.document;
  const prevNavigator = g.navigator;

  const mockWindow: Record<string, unknown> = {
    addEventListener: (type: string, cb: Listener) => add(winListeners, type, cb),
    removeEventListener: (type: string, cb: Listener) => remove(winListeners, type, cb),
  };
  const mockDocument = {
    hidden: false,
    addEventListener: (type: string, cb: Listener) => add(docListeners, type, cb),
    removeEventListener: (type: string, cb: Listener) => remove(docListeners, type, cb),
  };

  g.window = mockWindow;
  g.document = mockDocument;
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true },
    configurable: true,
    writable: true,
  });

  try {
    const manager = createGameAdManager();
    const seen: boolean[] = [];
    let initCalls = 0;

    // 1. Web preview / cold start before native injection reports unavailable
    const unsubscribe = subscribeToNativeAdMobAvailability((available) => {
      seen.push(available);
      if (available) {
        void manager.initializeAdMob();
      }
    }, manager);

    assert.deepEqual(seen, [false]);
    assert.equal(manager.isNativeAdMobAvailable(), false);
    const earlyInit = await manager.initializeAdMob();
    assert.equal(earlyInit.initialized, false);
    assert.equal(initCalls, 0);

    // 2. Native bridge appears later and fires `rubi-admob-ready`
    mockWindow.RubiAndroidAdMob = {
      isAvailable: () => true,
      initialize: async () => {
        initCalls += 1;
        return { initialized: true, usingTestIds: true };
      },
      preloadRewardedInterstitialAd: async () => ({ loaded: true }),
      loadRewardedInterstitialAd: async () => ({ loaded: true }),
      showRewardedInterstitialAd: async () => ({
        shown: true,
        earnedReward: false,
        dismissed: true,
      }),
    } satisfies NativeAndroidAdMobBridge;

    emit(winListeners, ADMOB_READY_EVENT);
    await Promise.resolve();
    await Promise.resolve();

    assert.deepEqual(seen, [false, true]);
    assert.equal(manager.isNativeAdMobAvailable(), true);
    assert.equal(initCalls, 1);

    // 3. Repeated ready / focus / foreground events do not duplicate init or emit redundant changes
    emit(winListeners, ADMOB_READY_EVENT);
    emit(winListeners, 'focus');
    emit(winListeners, 'pageshow');
    mockDocument.hidden = true;
    emit(docListeners, 'visibilitychange');
    mockDocument.hidden = false;
    emit(docListeners, 'visibilitychange');
    await Promise.resolve();

    assert.deepEqual(seen, [false, true]);
    assert.equal(initCalls, 1);

    // 4. Cleanup removes all listeners
    unsubscribe();
    assert.equal(winListeners.get(ADMOB_READY_EVENT)?.size ?? 0, 0);
    assert.equal(winListeners.get('focus')?.size ?? 0, 0);
    assert.equal(winListeners.get('pageshow')?.size ?? 0, 0);
    assert.equal(docListeners.get('visibilitychange')?.size ?? 0, 0);

    // 5. After cleanup, further state changes do not notify
    delete mockWindow.RubiAndroidAdMob;
    emit(winListeners, ADMOB_READY_EVENT);
    assert.deepEqual(seen, [false, true]);

    // 6. Re-subscribing after foreground return detects unavailable again
    const seenAfterReturn: boolean[] = [];
    const unsub2 = subscribeToNativeAdMobAvailability((available) => {
      seenAfterReturn.push(available);
    }, manager);
    assert.deepEqual(seenAfterReturn, [false]);
    mockWindow.RubiAndroidAdMob = { isAvailable: () => true } satisfies NativeAndroidAdMobBridge;
    mockDocument.hidden = false;
    emit(docListeners, 'visibilitychange');
    assert.deepEqual(seenAfterReturn, [false, true]);
    unsub2();
  } finally {
    if (prevWindow === undefined) delete g.window;
    else g.window = prevWindow;
    if (prevDocument === undefined) delete g.document;
    else g.document = prevDocument;
    if (prevNavigator === undefined) delete g.navigator;
    else {
      Object.defineProperty(globalThis, 'navigator', {
        value: prevNavigator,
        configurable: true,
        writable: true,
      });
    }
  }
});

test('MainActivity registers _RubiNativeAdMob before Capacitor loadUrl and RubiAdMobWebBridge bootstrap is idempotent', () => {
  const root = process.cwd();
  const mainActivity = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/com/rubimine/MainActivity.kt'),
    'utf8'
  );
  const bridgeKt = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/com/rubimine/admob/RubiAdMobWebBridge.kt'),
    'utf8'
  );
  const appTsx = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  // MainActivity overrides load(), attaches native interface BEFORE super.load(),
  // uses currentBridge.setWebViewClient(), and never blindly calls webView.reload()
  const attachIdx = mainActivity.indexOf('attachNativeAdMobInterface(findViewById(');
  const superLoadIdx = mainActivity.indexOf('super.load()');
  assert.ok(attachIdx > -1 && superLoadIdx > attachIdx, 'must attach bridge before super.load()');
  assert.match(mainActivity, /override fun load\(\)/);
  assert.match(mainActivity, /currentBridge\.setWebViewClient\(/);
  assert.doesNotMatch(mainActivity, /webView\.webViewClient\s*=/);
  assert.doesNotMatch(mainActivity, /\.reload\(\)/);
  assert.match(mainActivity, /override fun onResume\(\)/);

  // App.tsx uses reactive readiness subscription with initializeAdMob dependency
  assert.match(appTsx, /subscribeToNativeAdMobAvailability\(/);
  assert.match(appTsx, /\[isAuthenticatedReady,\s*isAdminRoute,\s*nativeAdMobAvailable\]/);

  // Extract actual Kotlin BRIDGE_BOOTSTRAP_JS and run it inside node:vm
  const jsMatch = bridgeKt.match(/val BRIDGE_BOOTSTRAP_JS:\s*String\s*=\s*"""([\s\S]*?)"""/);
  assert.ok(jsMatch, 'BRIDGE_BOOTSTRAP_JS must exist in RubiAdMobWebBridge.kt');
  const bootstrapJs = jsMatch[1].replaceAll('$READY_EVENT_NAME', ADMOB_READY_EVENT);

  const createSandbox = (nativeInterface?: Record<string, unknown>) => {
    const dispatched: string[] = [];
    const sandboxWindow: Record<string, unknown> = {
      dispatchEvent: (evt: { type?: string }) => {
        if (evt?.type) dispatched.push(evt.type);
        return true;
      },
    };
    if (nativeInterface) sandboxWindow._RubiNativeAdMob = nativeInterface;
    const context = vm.createContext({
      window: sandboxWindow,
      CustomEvent: class {
        type: string;
        detail: unknown;
        constructor(type: string, init?: { detail?: unknown }) {
          this.type = type;
          this.detail = init?.detail;
        }
      },
    });
    return { context, sandboxWindow, dispatched };
  };

  // Case A: Without native interface, RubiAndroidAdMob MUST NOT be exposed and no ready event fires
  const missingEnv = createSandbox();
  vm.runInContext(bootstrapJs, missingEnv.context);
  assert.equal(missingEnv.sandboxWindow.RubiAndroidAdMob, undefined);
  assert.deepEqual(missingEnv.dispatched, []);

  // Case B: With native interface, bridge is exposed, emits rubi-admob-ready, and handles repeat runs idempotently
  const nativeStub = {
    isRewardedInterstitialReady: () => true,
    initialize: () => {},
    preloadRewardedInterstitialAd: () => {},
    loadRewardedInterstitialAd: () => {},
    showRewardedInterstitialAd: () => {},
  };
  const nativeEnv = createSandbox(nativeStub);
  vm.runInContext(bootstrapJs, nativeEnv.context);
  const firstBridge = nativeEnv.sandboxWindow.RubiAndroidAdMob as NativeAndroidAdMobBridge & {
    __rubiBridgeInitialized?: boolean;
  };
  assert.ok(firstBridge, 'window.RubiAndroidAdMob should be defined');
  assert.equal(firstBridge.__rubiBridgeInitialized, true);
  assert.equal(firstBridge.isAvailable(), true);
  assert.equal(firstBridge.isRewardedInterstitialReady?.(), true);
  assert.deepEqual(nativeEnv.dispatched, [ADMOB_READY_EVENT]);

  // Repeat execution must NOT replace the bridge object or clear pending callbacks
  const pendingMap = nativeEnv.sandboxWindow.__rubiAdMobPendingCallbacks as Record<string, unknown>;
  pendingMap['inflight_1'] = () => {};
  vm.runInContext(bootstrapJs, nativeEnv.context);
  assert.equal(nativeEnv.sandboxWindow.RubiAndroidAdMob, firstBridge);
  assert.ok(pendingMap['inflight_1'], 'pending callback map must be preserved');
  assert.equal(nativeEnv.dispatched.length, 2);

  // If native interface disappears, isAvailable() dynamically returns false
  delete nativeEnv.sandboxWindow._RubiNativeAdMob;
  assert.equal(firstBridge.isAvailable(), false);
});
