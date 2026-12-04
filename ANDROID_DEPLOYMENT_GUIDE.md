# RUBI MINE — Commercial Android, Google AdMob & Google Play Billing Deployment Guide

**Developer:** RUBI TECH PARK  
**Tagline:** DIG. MATCH. WIN.  
**Bundle / Package ID:** `com.rubitechpark.rubimine`  
**Campaign Scope:** 1,000 Campaign Levels (100 Chapters) + 20 Optional Bonus Vault Puzzles  
**Firebase Project ID:** `possible-coral-nkx2q`  
**Firestore Named Database ID:** `ai-studio-rubipuzzlequest-fda5e3cc-fd69-43b0-aeeb-0a150264e2a2`

---

## 1. Architecture Decision: PWABuilder TWA vs. Capacitor Native Android Wrapper

> **Important Technical Finding:** A **PWABuilder Trusted Web Activity (TWA)** runs your web app inside Chrome Custom Tabs in Chrome's browser process. Because a TWA does **not** use an app-hosted `WebView`, it **cannot** attach `@JavascriptInterface` (`window.RubiAndroidAdMob` / `window.RubiAndroidBilling`) or present native **Google Mobile Ads SDK (`RewardedInterstitialAd`)** ads directly from gameplay transitions.

Therefore, to ship **native Google AdMob Rewarded Interstitial Ads** (and Google Play Billing v7), Android packaging must use the **Capacitor Android WebView wrapper** (`capacitor.config.json` + `android/` in this repository) rather than a PWABuilder TWA.

### Preserving Existing Play Store Package Identity & App Signing
If RUBI MINE was previously uploaded to Google Play Console (e.g., via a PWABuilder `.aab`):
1. **Keep the exact same `applicationId`** in `android/app/build.gradle` and `appId` in `capacitor.config.json` (currently `com.rubitechpark.rubimine` — if your existing Play Console listing uses a different package name, update both files to match your existing Play Console package name verbatim).
2. **Keep the exact same Google Play App Signing upload keystore** (`RUBI_UPLOAD_STORE_FILE`, `RUBI_UPLOAD_KEY_ALIAS`, `RUBI_UPLOAD_STORE_PASSWORD`, `RUBI_UPLOAD_KEY_PASSWORD`) so Google Play treats the Capacitor release `.aab` as an in-place update for existing users.
3. **Bump `versionCode`** in `android/app/build.gradle` to be strictly higher than the highest `versionCode` already uploaded to Play Console.

---

## 2. Google AdMob Native Android Integration (Rewarded Interstitial)

RUBI MINE implements a **dedicated Rewarded Interstitial Ad** (`com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd`) — distinct from ordinary Interstitial Ads and ordinary Rewarded Ads.

### Debug vs. Release AdMob IDs (Automatic Gradle & Vite Gating)

| Build Type | Android App ID | Rewarded Interstitial Ad Unit ID |
|---|---|---|
| **Debug / Dev / Preview** (default) | `ca-app-pub-3940256099942544~3347511713` *(Official Google Test App ID)* | `ca-app-pub-3940256099942544/5354046379` *(Official Google Test Rewarded Interstitial ID)* |
| **Signed Release Only** (`assembleRelease` / `bundleRelease`) | `ca-app-pub-4456377501557773~9246734275` | `ca-app-pub-4456377501557773/3423561954` |

- **Native Enforcement:** `android/app/build.gradle` injects `${admobAppId}` into `AndroidManifest.xml` and sets `BuildConfig.ADMOB_USE_TEST_IDS = true` in `debug` (forcing Google's official test unit ID inside `RubiRewardedInterstitialManager.kt`) and `BuildConfig.ADMOB_USE_TEST_IDS = false` ONLY in `release`.
- **Web Enforcement:** `src/services/adService.ts` strictly defaults to official Google Test IDs unless compiled for production with `VITE_ADMOB_USE_PRODUCTION_IDS=true`.

### Native Android Files Added
- `capacitor.config.json` — Capacitor app config (`com.rubitechpark.rubimine`, `webDir: "dist"`).
- `android/app/build.gradle` — Google Mobile Ads SDK (`play-services-ads:23.6.0`), UMP SDK (`user-messaging-platform:3.1.0`), debug vs. release AdMob manifest placeholders & `BuildConfig` fields.
- `android/app/src/main/AndroidManifest.xml` — `com.google.android.gms.ads.APPLICATION_ID` meta-data, `AD_ID` & network permissions, portrait lock, FCM channel.
- `android/app/src/main/java/com/rubitechpark/rubimine/admob/RubiRewardedInterstitialManager.kt` — `MobileAds.initialize`, `RewardedInterstitialAd.load`, background preloading, `FullScreenContentCallback`, and verified `OnUserEarnedRewardListener` reward token minting.
- `android/app/src/main/java/com/rubitechpark/rubimine/admob/RubiAdMobWebBridge.kt` — `@JavascriptInterface` bridge + injected Promise facade `window.RubiAndroidAdMob` (`isAvailable`, `initialize`, `isRewardedInterstitialReady`, `preloadRewardedInterstitialAd`, `loadRewardedInterstitialAd`, `showRewardedInterstitialAd`).
- `android/app/src/main/java/com/rubitechpark/rubimine/MainActivity.kt` — Capacitor `BridgeActivity` wiring `RubiRewardedInterstitialManager` and `RubiAdMobWebBridge`.
- `android/app/proguard-rules.pro` — Keeps `@JavascriptInterface` methods intact under R8/ProGuard.

### Gameplay, Economy & Ad-Free Safeguards
- **Never shown during active puzzle gameplay:** Transition Rewarded Interstitials run ONLY when clicking Next Level from the victory screen (`isActiveGameplay = false`) and respect the 5-level interval + 90-second cooldown.
- **Permanent Ad-Free respected:** When `save.entitlements.adFree === true`, automatic transition ads are permanently suppressed.
- **Verified Reward Granting Only:** Rewards (`+10 RUBI COINS`, 2 ads/hint, 3 ads/key, 15/day cap, duplicate `rewardTxId` protection) are granted ONLY after `OnUserEarnedRewardListener` returns `earnedReward: true` with a non-empty `rewardTxId`. Early dismissal, load errors, show errors, and offline states grant zero rewards and fail safely.

---

## 3. Environment Secrets & Credentials Checklist

| Variable / File | Where to Configure | Purpose |
|---|---|---|
| `VITE_FIREBASE_VAPID_KEY` | Build `.env` | Web Push VAPID public key (Firebase Console → Cloud Messaging) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server runtime secret (`.env` / Cloud Run) | Firebase Admin SDK for `/api/admin/send-notification`, `/api/rewards/verify-ad`, and `/api/billing/verify-purchase` |
| `GOOGLE_PLAY_PACKAGE_NAME` | Server runtime secret | Android package ID (`com.rubitechpark.rubimine`) |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Server runtime secret | Google Play Developer API (Android Publisher v3) service account JSON for real receipt/token verification |
| `VITE_ADMOB_USE_PRODUCTION_IDS` | Release build `.env` ONLY | Set `"true"` only for signed release builds (keep `"false"` in dev/debug) |
| `google-services.json` | `android/app/google-services.json` | Native Android Firebase Auth & FCM config |

---

## 4. Google Play Billing Setup (Billing Library v7)

All 1,000 campaign levels are 100% playable free without any purchase. Optional digital items use **Google Play Billing** (`window.RubiAndroidBilling` + `src/game/monetizationConfig.ts`):
- Consumables: `coins_small`, `coins_medium`, `coins_large`, `hints_5`, `hints_15`, `hints_30`, `keys_3`, `keys_10`, `keys_25`
- Non-Consumables: `ad_free_permanent`, `bonus_level_pack`, `theme_pack_permanent`

---

## 5. Cloud Android Builds (No Android Studio Required — GitHub Actions)

You do **not** need Android Studio or local Android coding to build your Android packages. Two ready-to-run cloud workflows are included in `.github/workflows/`:

### A. Build & Download Debug APK (Official Google Test Ads Only)
1. Push/sync this project from Google AI Studio to your GitHub repository (`virarama-ctrl/Rubi-Mine`).
2. Open your repository on **GitHub** → click the **Actions** tab.
3. Select **RUBI MINE — Cloud Build Debug APK (Test Ads)** → click **Run workflow** → **Run workflow**.
4. Wait ~3–5 minutes for the green checkmark, open the completed run, scroll to **Artifacts**, and download **`RUBI-MINE-debug-apk`** (`RUBI-MINE-debug-test-ads.apk`).
5. Transfer the `.apk` to your Android phone, allow *Install unknown apps*, install **RUBI MINE**, and verify Google's **Test Ad** badge appears on Rewarded Interstitials and grants rewards only on completion.

### B. Build Signed Play Store Release AAB (Production AdMob IDs — Manual Upload)
1. In GitHub → **Settings → Secrets and variables → Actions → New repository secret**, add:
   - `RUBI_UPLOAD_KEYSTORE_BASE64` *(base64 text of your existing Play App Signing `.jks` / `.keystore` file)*
   - `RUBI_UPLOAD_STORE_PASSWORD`
   - `RUBI_UPLOAD_KEY_ALIAS`
   - `RUBI_UPLOAD_KEY_PASSWORD`
   - `GOOGLE_SERVICES_JSON_BASE64` *(optional: base64 of Firebase `google-services.json`)*
2. Open **Actions** → **RUBI MINE — Cloud Build Signed Release AAB (Play Store)** → **Run workflow**, enter a `version_code` higher than your previous Play Console upload and a `version_name`, and run.
3. Download **`RUBI-MINE-signed-release-aab`** from **Artifacts** and manually upload it to **Google Play Console → Testing → Internal testing**. Nothing is uploaded automatically.

### Real-Device Verification Checklist (Required Before Live Release)
1. **Debug APK on real Android device:** Confirm Google AdMob displays the official **Test Ad** badge on Rewarded Interstitials, `OnUserEarnedRewardListener` grants `+10 coins` / hint / key progress, early dismissal grants zero rewards, and Ad-Free entitlement suppresses transition ads.
2. **Signed Release AAB on Internal Testing Track:** Upload the signed `.aab` manually to Google Play **Internal Testing** and verify production AdMob serving, Firebase sign-in (with Play App Signing SHA-1/SHA-256 registered in Firebase Console), and `app-ads.txt` before promoting to Production.
