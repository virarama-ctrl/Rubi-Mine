# RUBI MINE — Commercial Android, Google AdMob & Google Play Billing Deployment Guide

**Developer:** RUBI TECH PARK  
**Tagline:** DIG. MATCH. WIN.  
**Bundle / Package ID:** `com.rubitechpark.rubimine`  
**Campaign Scope:** 1,000 Campaign Levels (100 Chapters) + 20 Optional Bonus Vault Puzzles  
**Firebase Project ID:** `possible-coral-nkx2q`  
**Firestore Named Database ID:** `ai-studio-rubipuzzlequest-fda5e3cc-fd69-43b0-aeeb-0a150264e2a2`

---

## 1. Environment Secrets & Credentials Checklist

Before enabling live Push Notifications (FCM), Production Google AdMob, and Google Play Billing verification, configure these secrets outside source control:

| Variable / File | Where to Configure | Purpose |
|---|---|---|
| `VITE_FIREBASE_VAPID_KEY` | Build `.env` | Web Push VAPID public key (Firebase Console → Cloud Messaging) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server runtime secret (`.env` / Cloud Run) | Firebase Admin SDK for `/api/admin/send-notification`, `/api/rewards/verify-ad`, and `/api/billing/verify-purchase` |
| `GOOGLE_PLAY_PACKAGE_NAME` | Server runtime secret | Android package ID (`com.rubitechpark.rubimine`) |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Server runtime secret | Google Play Developer API (Android Publisher v3) service account JSON for real receipt/token verification |
| `VITE_ADMOB_ANDROID_APP_ID` / `VITE_ADMOB_*_UNIT_ID` | Release build `.env` | Production AdMob IDs (defaults strictly to Google official Test IDs when unset) |
| `google-services.json` | `android/app/google-services.json` | Native Android Firebase Auth & FCM config |

> **Security Guarantee:** Private service account JSON credentials (`FIREBASE_SERVICE_ACCOUNT_JSON`, `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`) are read exclusively by `server.ts` on Node.js and are never bundled into `src/`. Firestore rules prevent clients from modifying paid `entitlements` or `verifiedPurchaseTokens`.

---

## 2. Google Play Billing Setup (Billing Library v7)

All 1,000 campaign levels are 100% playable free without any purchase. Optional digital items MUST use **Google Play Billing** on Android (never substitute Razorpay/third-party web payment gateways for in-game digital items).

### Configured Product IDs (`src/game/monetizationConfig.ts`)

| Product ID | Type | Grant |
|---|---|---|
| `com.rubitechpark.rubimine.coins_small` | Consumable | +150 RUBI COINS |
| `com.rubitechpark.rubimine.coins_medium` | Consumable | +500 RUBI COINS |
| `com.rubitechpark.rubimine.coins_large` | Consumable | +1,400 RUBI COINS |
| `com.rubitechpark.rubimine.hints_5` | Consumable | +5 Path Hints |
| `com.rubitechpark.rubimine.hints_15` | Consumable | +15 Path Hints |
| `com.rubitechpark.rubimine.hints_30` | Consumable | +30 Path Hints |
| `com.rubitechpark.rubimine.keys_3` | Consumable | +3 Level Keys |
| `com.rubitechpark.rubimine.keys_10` | Consumable | +10 Level Keys |
| `com.rubitechpark.rubimine.keys_25` | Consumable | +25 Level Keys |
| `com.rubitechpark.rubimine.ad_free_permanent` | Non-Consumable | Permanent Ad-Free (`entitlements.adFree = true`) |
| `com.rubitechpark.rubimine.bonus_level_pack` | Non-Consumable | Unlocks all 20 Bonus Vault puzzles (`entitlements.bonusPack = true`) |
| `com.rubitechpark.rubimine.theme_pack_permanent` | Non-Consumable | Unlocks Royal Amethyst, Emerald Vault & Solar Gold themes (`entitlements.themePack = true`) |

### Native Android Bridge Contract (`window.RubiAndroidBilling`)
In your Capacitor Android plugin (`com.android.billingclient:billing-ktx:7.1.1`), expose `window.RubiAndroidBilling` implementing:
- `isAvailable(): boolean`
- `queryProductDetails(productIds: string[])`
- `launchPurchaseFlow(productId: string)` → returns `{ status: 'purchased' | 'pending' | 'cancelled' | 'failed', purchaseToken?, orderId? }`
- `queryOwnedPurchases()` → used by **Restore Purchases**
- `acknowledgeOrConsume(productId, purchaseToken, consumable)` → called strictly after `/api/billing/verify-purchase` returns `{ verified: true }`

### Play Console Steps
1. Upload a signed internal testing `.aab` first to unlock Play Console Monetize → Products.
2. Create each SKU above in **Monetize → Products → In-app products** and activate them.
3. Link your Google Cloud service account under **Play Console → Setup → API access** with **View financial data, orders, and cancellation survey responses** and **Manage orders and subscriptions**.
4. Add license tester Gmail accounts under **Play Console → Setup → License testing** and validate Purchase, Cancel, Pending, and Restore Purchases on a physical Android device.

---

## 3. Google AdMob Setup & Compliance

- **Official Test IDs (default in `src/services/adService.ts`):**
  - App ID: `ca-app-pub-3940256099942544~3347511713`
  - Rewarded Unit: `ca-app-pub-3940256099942544/5224354917`
  - Interstitial Unit: `ca-app-pub-3940256099942544/1033173712`
  - Banner Unit: `ca-app-pub-3940256099942544/6300978111`
- **Rewarded Ad Economy (`REWARD_CONFIG`):**
  - `1` completed rewarded ad = `+10 RUBI COINS`
  - `2` completed rewarded ads = `1 Path Hint`
  - `3` completed rewarded ads = `1 Level Key`
  - Configurable daily limit: `15` rewarded ads/day
- **Native Bridge (`window.RubiAndroidAdMob`):**
  - Wrap Google Mobile Ads SDK (`com.google.android.gms:play-services-ads`) and Google UMP SDK consent flow (EEA/UK) in Android, exposing `isAvailable`, `loadRewardedAd`, `showRewardedAd`, and `showInterstitialAd`.
  - Interstitials are strictly suppressed when `entitlements.adFree === true` and never appear mid-puzzle.

---

## 4. Android Wrapper (Capacitor) & Signed AAB Build

> **Important:** This repository contains the React/Vite/Express application and Firebase rules. Native Android Gradle builds must be run on a workstation or CI runner with **Node.js 20+, JDK 17, Android SDK, and Android Studio**.

```bash
# 1. Build verified production web assets
npm run build

# 2. Initialize Capacitor Android wrapper
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/push-notifications
npx cap init "RUBI MINE" "com.rubitechpark.rubimine" --web-dir=dist
npx cap add android

# 3. Copy Firebase Android config
cp /path/to/google-services.json android/app/google-services.json

# 4. Sync web bundle & open Android Studio
npx cap sync android
npx cap open android
```

### Required `AndroidManifest.xml` Entries
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<application ...>
  <meta-data
    android:name="com.google.firebase.messaging.default_notification_channel_id"
    android:value="rubi_mine_alerts" />
  <meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="@string/admob_app_id" />
</application>
```

### Final Release Checklist
1. Register release keystore SHA-1 & SHA-256 in Firebase Console for Google Sign-In.
2. Replace AdMob Test IDs with production AdMob App ID & Ad Unit IDs.
3. Verify Play Store **Data Safety**, **Ads declaration**, **In-app purchases declaration**, and **Privacy Policy URL**.
4. Generate a signed **Android App Bundle (`.aab`)** via Android Studio (`Build → Generate Signed Bundle / APK`).
5. Validate on **Internal Testing track** before promoting to Production.
