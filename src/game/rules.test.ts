import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompletionRewardSnapshot,
  computeSyncedCoinDisplay,
  computeTileFusionDelta,
  createFlyingGemArcs,
  evaluateQuadraticBezier,
  getCompletionTimings,
  getPhaseAtElapsed,
  getPhaseOffsets,
} from './completionSequence';
import { getLevelById } from './levels';
import {
  applyVerifiedPurchaseGrant,
  applyVerifiedRewardedAdCompletion,
  CURRENCY_POLICY,
  getRemainingDailyAds,
  PLAY_BILLING_CATALOG,
  REWARD_CONFIG,
  SUBSCRIPTION_ARCHITECTURE,
} from './monetizationConfig';
import {
  applyCoinTransaction,
  calculateStars,
  evaluateLevelCompletion,
  validateStep,
} from './rules';
import { NotificationCampaign, PlayerSaveData } from './types';
import { adService, DEFAULT_ADMOB_TEST_CONFIG } from '../services/adService';
import { billingService } from '../services/billingService';
import { buildSoundtrackWavBytes, clampVolume } from '../services/audio';
import { getTranslations } from '../services/i18n';
import {
  buildInboxEntries,
  DEFAULT_NOTIFICATION_PREFS,
  hasDuplicateCampaign,
  isCampaignEligibleForPlayer,
  NOTIFICATION_TEMPLATES,
} from '../services/notifications';
import { createInitialSaveData, hydratePlayerSave } from '../services/storage';
import {
  createInitialPopupQueueState,
  dismissValidationPopup,
  enqueueValidationPopup,
} from '../services/validation';

function makeDummySave(coins = 50): PlayerSaveData {
  const base = createInitialSaveData();
  return {
    ...base,
    playerId: 'TEST_PLAYER',
    nickname: 'Tester',
    coins,
    boosters: { hint: 1, undo: 1, shuffle: 1, extraMoves: 0 },
  };
}

test('validateStep rejects diagonal moves and path crossing', () => {
  const level1 = getLevelById(1);
  const pair1 = level1.pairs[0];
  const pair2 = level1.pairs[1];
  const sol1 = level1.solutionPaths[pair1.id];

  const diag = { row: pair1.start.row + 1, col: pair1.start.col + 1 };
  if (diag.row < level1.rows && diag.col < level1.cols) {
    const res = validateStep(level1, pair1, [pair1.start], diag, {});
    assert.equal(res.valid, false);
    assert.equal(res.reason, 'not_adjacent');
  }

  const occupiedCell = pair2.start;
  const resCross = validateStep(
    level1,
    pair1,
    [sol1[0]],
    occupiedCell,
    { [pair2.id]: [occupiedCell] }
  );
  if (Math.abs(sol1[0].row - occupiedCell.row) + Math.abs(sol1[0].col - occupiedCell.col) === 1) {
    assert.equal(resCross.valid, false);
  }
});

test('evaluateLevelCompletion detects full completion when solution paths are applied', () => {
  const level5 = getLevelById(5);
  const statusEmpty = evaluateLevelCompletion(level5, {});
  assert.equal(statusEmpty.isComplete, false);

  const statusSolved = evaluateLevelCompletion(level5, level5.solutionPaths);
  assert.equal(statusSolved.isComplete, true);
  assert.equal(statusSolved.allPairsConnected, true);
  assert.equal(statusSolved.fullBoardFilled, true);
});

test('calculateStars awards 3 stars for par moves without hints', () => {
  const level1 = getLevelById(1);
  assert.equal(calculateStars(level1, level1.parMoves, 0), 3);
  assert.equal(calculateStars(level1, level1.parMoves + 4, 0), 2);
  assert.equal(calculateStars(level1, level1.parMoves + 10, 0), 1);
  assert.equal(calculateStars(level1, level1.parMoves, 1), 2);
});

test('applyCoinTransaction prevents negative balances and duplicate claims', () => {
  const save = makeDummySave(25);
  const failSpend = applyCoinTransaction(save, -30, 'extra_moves');
  assert.equal(failSpend.ok, false);
  assert.equal(failSpend.error, 'insufficient_coins');
  assert.equal(failSpend.save.coins, 25);

  const earnOnce = applyCoinTransaction(save, 20, 'daily_login', 'daily_2026-11-13');
  assert.equal(earnOnce.ok, true);
  assert.equal(earnOnce.save.coins, 45);
  assert.equal(earnOnce.save.transactions[0]?.balanceAfter, 45);

  const earnTwice = applyCoinTransaction(earnOnce.save, 20, 'daily_login', 'daily_2026-11-13');
  assert.equal(earnTwice.ok, false);
  assert.equal(earnTwice.error, 'duplicate_claim');
  assert.equal(earnTwice.save.coins, 45);
});

test('rewarded ad economy config and verified transitions enforce 10 coins/ad, 2 ads/hint, 3 ads/key, replay protection, and daily cap', () => {
  assert.equal(REWARD_CONFIG.rewardedAdCoins, 10);
  assert.equal(REWARD_CONFIG.adsRequiredForHint, 2);
  assert.equal(REWARD_CONFIG.adsRequiredForKey, 3);
  assert.equal(REWARD_CONFIG.dailyRewardedAdLimit, 15);
  assert.equal(CURRENCY_POLICY.transferable, false);
  assert.equal(CURRENCY_POLICY.cashRedeemable, false);

  const today = '2026-11-21';
  let save = makeDummySave(50);

  // 1 ad -> +10 coins
  const coinRes = applyVerifiedRewardedAdCompletion(save, 'coins', today, 'tx_ad_1');
  assert.equal(coinRes.ok, true);
  assert.equal(coinRes.grantedCoins, 10);
  assert.equal(coinRes.save.coins, 60);
  assert.equal(getRemainingDailyAds(coinRes.save, today), 14);

  // Duplicate txId must be rejected
  const dupRes = applyVerifiedRewardedAdCompletion(coinRes.save, 'coins', today, 'tx_ad_1');
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.error, 'duplicate_tx');
  assert.equal(dupRes.save.coins, 60);

  // 2 ads -> 1 hint
  save = coinRes.save;
  const hint1 = applyVerifiedRewardedAdCompletion(save, 'hint', today, 'tx_ad_2');
  assert.equal(hint1.ok, true);
  assert.equal(hint1.grantedHints, 0);
  assert.equal(hint1.progressCurrent, 1);
  assert.equal(hint1.save.adHintProgress, 1);

  const hint2 = applyVerifiedRewardedAdCompletion(hint1.save, 'hint', today, 'tx_ad_3');
  assert.equal(hint2.ok, true);
  assert.equal(hint2.grantedHints, 1);
  assert.equal(hint2.save.boosters.hint, save.boosters.hint + 1);
  assert.equal(hint2.save.adHintProgress, 0);

  // 3 ads -> 1 key
  const key1 = applyVerifiedRewardedAdCompletion(hint2.save, 'key', today, 'tx_ad_4');
  assert.equal(key1.grantedKeys, 0);
  assert.equal(key1.save.adKeyProgress, 1);
  const key2 = applyVerifiedRewardedAdCompletion(key1.save, 'key', today, 'tx_ad_5');
  assert.equal(key2.grantedKeys, 0);
  assert.equal(key2.save.adKeyProgress, 2);
  const key3 = applyVerifiedRewardedAdCompletion(key2.save, 'key', today, 'tx_ad_6');
  assert.equal(key3.grantedKeys, 1);
  assert.equal(key3.save.levelKeys, hint2.save.levelKeys + 1);
  assert.equal(key3.save.adKeyProgress, 0);

  // Daily cap enforcement
  const cappedSave: PlayerSaveData = {
    ...key3.save,
    adDailyDate: today,
    adDailyCount: REWARD_CONFIG.dailyRewardedAdLimit,
  };
  const capRes = applyVerifiedRewardedAdCompletion(cappedSave, 'coins', today, 'tx_ad_cap');
  assert.equal(capRes.ok, false);
  assert.equal(capRes.error, 'daily_limit_reached');
});

test('Google Play Billing catalog, verified grants, duplicate token guard, and inactive subscriptions architecture', () => {
  assert.equal(PLAY_BILLING_CATALOG.length, 12);
  assert.equal(SUBSCRIPTION_ARCHITECTURE.enabled, false);

  const save = makeDummySave(100);
  const unknownRes = applyVerifiedPurchaseGrant(save, 'com.fake.sku', 'tok_0');
  assert.equal(unknownRes.ok, false);
  assert.equal(unknownRes.error, 'unknown_product');

  const coinPack = applyVerifiedPurchaseGrant(
    save,
    'com.rubitechpark.rubimine.coins_medium',
    'play_tok_1'
  );
  assert.equal(coinPack.ok, true);
  assert.equal(coinPack.save.coins, 600);

  const dupPack = applyVerifiedPurchaseGrant(
    coinPack.save,
    'com.rubitechpark.rubimine.coins_medium',
    'play_tok_1'
  );
  assert.equal(dupPack.ok, false);
  assert.equal(dupPack.error, 'duplicate_purchase');

  const adFree = applyVerifiedPurchaseGrant(
    coinPack.save,
    'com.rubitechpark.rubimine.ad_free_permanent',
    'play_tok_2'
  );
  assert.equal(adFree.ok, true);
  assert.equal(adFree.save.entitlements.adFree, true);
});

test('AdMob and Google Play Billing adapters honestly report unavailable on web and enforce Ad-Free + cooldown when native bridge exists', async () => {
  assert.equal(DEFAULT_ADMOB_TEST_CONFIG.interstitialEveryNLevels, 5);
  assert.equal(adService.isNativeAdMobAvailable(), false);
  assert.equal(billingService.isNativePlayBillingAvailable(), false);

  // On web without native bridge, no fake ads or fake purchases are granted
  const webAd = await adService.requestRewardedAd('coins');
  assert.equal(webAd.state, 'unavailable');
  assert.equal(webAd.earnedReward, false);

  const webBuy = await billingService.purchaseProduct(
    'com.rubitechpark.rubimine.coins_small',
    'dummy_token'
  );
  assert.equal(webBuy.state, 'unavailable_web');
  assert.equal(webBuy.verified, false);

  const webRestore = await billingService.restorePurchases('dummy_token');
  assert.equal(webRestore.state, 'unavailable_web');
  assert.equal(webRestore.restoredProducts.length, 0);

  // Interstitial gating without native bridge is false
  assert.equal(adService.canShowInterstitial(5, false), false);

  // Simulate native Android bridge attached to global window to verify interstitial frequency & Ad-Free suppression
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    RubiAndroidAdMob: {
      isAvailable: () => true,
      loadRewardedAd: async () => ({ loaded: true }),
      showRewardedAd: async () => ({ earnedReward: true, rewardTxId: 'native_tx_1' }),
      showInterstitialAd: async () => ({ shown: true }),
    },
  };
  try {
    assert.equal(adService.isNativeAdMobAvailable(), true);
    assert.equal(adService.canShowInterstitial(4, false), false);
    assert.equal(adService.canShowInterstitial(5, true), false); // Ad-Free permanently suppresses interstitials
    assert.equal(adService.canShowInterstitial(5, false), true);
    adService.recordInterstitialShown();
    assert.equal(adService.canShowInterstitial(5, false), false); // Cooldown active
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('English and Tamil localizations contain RUBI MINE branding, 6 tiers, monetization, and feedback copy', () => {
  const en = getTranslations('en');
  const ta = getTranslations('ta');
  assert.equal(en.brandName, 'RUBI MINE');
  assert.equal(en.tagline, 'DIG. MATCH. WIN.');
  assert.equal(en.congratsHeadline, 'LEVEL COMPLETED!');
  assert.equal(ta.congratsHeadline, 'நிலை முடிந்தது!');
  assert.equal(en.feedbackQuestion, 'Enjoying RUBI MINE?');
  assert.equal(ta.feedbackQuestion, 'நம்ம RUBI MINE விளையாட்டு உங்களுக்கு பிடித்திருக்கிறதா?');
  assert.ok(en.continueWithGoogle.length > 0);
  assert.ok(ta.continueWithGoogle.length > 0);
  assert.ok(en.difficultyLabels.Beginner && ta.difficultyLabels.Beginner);
  assert.ok(en.difficultyLabels.Easy && ta.difficultyLabels.Easy);
  assert.ok(en.difficultyLabels.Medium && ta.difficultyLabels.Medium);
  assert.ok(en.difficultyLabels.Hard && ta.difficultyLabels.Hard);
  assert.ok(en.difficultyLabels.Expert && ta.difficultyLabels.Expert);
  assert.ok(en.difficultyLabels.Master && ta.difficultyLabels.Master);
  assert.ok(en.wallet && ta.wallet);
  assert.ok(en.restorePurchases && ta.restorePurchases);
  assert.ok(en.howToPlay && ta.howToPlay);
  assert.equal(en.howToPlaySteps.length, ta.howToPlaySteps.length);
});

test('validation popup queue suppresses duplicate stacking and drains cleanly', () => {
  let state = createInitialPopupQueueState();
  state = enqueueValidationPopup(
    state,
    { code: 'invalid_move', type: 'warning', title: 'Invalid', message: 'Blocked' },
    1000
  );
  assert.equal(state.active?.code, 'invalid_move');
  assert.equal(state.queue.length, 0);

  state = enqueueValidationPopup(
    state,
    { code: 'invalid_move', type: 'warning', title: 'Invalid', message: 'Blocked' },
    1200
  );
  assert.equal(state.queue.length, 0);

  state = enqueueValidationPopup(
    state,
    { code: 'network_error', type: 'error', title: 'Offline', message: 'Check internet' },
    1300
  );
  assert.equal(state.queue.length, 1);

  state = dismissValidationPopup(state);
  assert.equal(state.active?.code, 'network_error');
  assert.equal(state.queue.length, 0);

  state = dismissValidationPopup(state);
  assert.equal(state.active, null);
});

test('audio WAV synthesizer produces valid RIFF/WAVE soundtrack buffer and clamps volumes', () => {
  assert.equal(clampVolume(-10), 0);
  assert.equal(clampVolume(150), 100);
  assert.equal(clampVolume(undefined, 70), 70);

  const wav = buildSoundtrackWavBytes(2, 8000);
  const asciiHeader = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
  const waveTag = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
  assert.equal(asciiHeader, 'RIFF');
  assert.equal(waveTag, 'WAVE');
  assert.equal(wav.length, 44 + 2 * 8000 * 2);
});

test('notification campaign eligibility, duplicate guard, and inbox filtering work accurately', () => {
  assert.equal(NOTIFICATION_TEMPLATES.length, 4);

  const campOffer: NotificationCampaign = {
    id: 'c1',
    titleEn: 'Offer',
    titleTa: 'சலுகை',
    bodyEn: 'Get coins',
    bodyTa: 'காயின் பெறுக',
    category: 'offers',
    targetAudience: 'offers',
    languageTarget: 'ta',
    status: 'sent',
    dedupeKey: 'offer-nov',
    scheduledAt: null,
    sentAt: 5000,
    createdByUid: 'admin1',
    deliveryStats: { targeted: 0, sent: 0, failed: 0, opened: 0 },
    createdAt: 4000,
    updatedAt: 5000,
  };

  const optedOutPrefs = { ...DEFAULT_NOTIFICATION_PREFS, masterEnabled: false };
  assert.equal(isCampaignEligibleForPlayer(campOffer, optedOutPrefs, 'ta'), false);

  const optedInPrefs = {
    ...DEFAULT_NOTIFICATION_PREFS,
    masterEnabled: true,
    categories: { ...DEFAULT_NOTIFICATION_PREFS.categories, offers: true },
  };
  assert.equal(isCampaignEligibleForPlayer(campOffer, optedInPrefs, 'ta'), true);
  assert.equal(isCampaignEligibleForPlayer(campOffer, optedInPrefs, 'en'), false);
  assert.equal(hasDuplicateCampaign([campOffer], 'OFFER-NOV'), true);
  assert.equal(hasDuplicateCampaign([campOffer], 'offer-nov', 'c1'), false);

  const inbox = buildInboxEntries([campOffer], optedInPrefs, 'ta', [], 1000);
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].title, 'சலுகை');
  assert.equal(inbox[0].read, false);

  const clearedInbox = buildInboxEntries([campOffer], optedInPrefs, 'ta', [], 6000);
  assert.equal(clearedInbox.length, 0);
});

test('hydratePlayerSave preserves legacy 200-level data without resetting player progress', () => {
  const legacySave = {
    playerId: 'LEGACY_UID_123',
    nickname: 'Rama',
    language: 'ta' as const,
    currentLevel: 42,
    coins: 980,
    boosters: { hint: 5, undo: 4, shuffle: 2, extraMoves: 1 },
    levelProgress: { 1: { completed: true, stars: 3 as const, bestMoves: 5 } },
    claimedChapterRewards: [1, 2],
    claimedAchievements: ['ach_first_spark'],
    soundEnabled: true,
    musicEnabled: true,
    hapticsEnabled: false,
  };

  const migrated = hydratePlayerSave(legacySave);
  assert.equal(migrated.playerId, 'LEGACY_UID_123');
  assert.equal(migrated.nickname, 'Rama');
  assert.equal(migrated.language, 'ta');
  assert.equal(migrated.currentLevel, 42);
  assert.equal(migrated.coins, 980);
  assert.equal(migrated.levelProgress[1]?.stars, 3);
  assert.deepEqual(migrated.claimedChapterRewards, [1, 2]);
  assert.equal(migrated.musicEnabled, true);
  assert.equal(migrated.soundVolume, 85);
  assert.equal(migrated.musicVolume, 70);
  assert.equal(migrated.notificationPrefs.masterEnabled, false);
  assert.equal(migrated.levelKeys, 1);
  assert.equal(migrated.entitlements.adFree, false);
  assert.equal(migrated.activeTheme, 'obsidian');
});

test('completion choreography phases, Bezier gem flight, coin count-up, and reward calculation stay synchronized', () => {
  const stdTimings = getCompletionTimings(false);
  const redTimings = getCompletionTimings(true);
  assert.ok(redTimings.fusionMs < stdTimings.fusionMs);

  const offsets = getPhaseOffsets(stdTimings);
  assert.equal(getPhaseAtElapsed(0, stdTimings), 'fusion');
  assert.equal(getPhaseAtElapsed(offsets.blastStart, stdTimings), 'blast');
  assert.equal(getPhaseAtElapsed(offsets.flyStart, stdTimings), 'fly_coins');
  assert.equal(getPhaseAtElapsed(offsets.starsStart, stdTimings), 'stars');
  assert.equal(getPhaseAtElapsed(offsets.panelStart, stdTimings), 'panel');

  const deltaCorner = computeTileFusionDelta(0, 0, 5, 5);
  assert.equal(deltaCorner.deltaPercentX, 200);
  assert.equal(deltaCorner.deltaPercentY, 200);
  assert.equal(deltaCorner.distanceNorm, 1);

  const gems = createFlyingGemArcs({
    originX: 200,
    originY: 420,
    targetX: 320,
    targetY: 40,
    totalCoinsEarned: 20,
    totalFlyWindowMs: stdTimings.flyCoinsMs,
  });
  assert.ok(gems.length >= 6 && gems.length <= 14);
  const firstEnd = evaluateQuadraticBezier(
    gems[0].startX,
    gems[0].startY,
    gems[0].ctrlX,
    gems[0].ctrlY,
    gems[0].endX,
    gems[0].endY,
    1
  );
  assert.equal(Math.round(firstEnd.x), 320);
  assert.equal(Math.round(firstEnd.y), 40);

  assert.equal(computeSyncedCoinDisplay(50, 20, 0, gems.length), 50);
  assert.equal(computeSyncedCoinDisplay(50, 20, gems.length, gems.length), 70);

  const oneStarSnap = buildCompletionRewardSnapshot({
    coinReward: 10,
    threeStarBonus: 10,
    stars: 1,
    existingStars: 0,
    isFirstCompletion: true,
    bonusCoins: 0,
    movesUsed: 18,
  });
  assert.equal(oneStarSnap.totalCoinsEarned, 10);
  assert.equal(oneStarSnap.threeStarCoins, 0);

  const threeStarSnap = buildCompletionRewardSnapshot({
    coinReward: 10,
    threeStarBonus: 10,
    stars: 3,
    existingStars: 1,
    isFirstCompletion: false,
    bonusCoins: 5,
    movesUsed: 6,
    previousBestMoves: 10,
  });
  assert.equal(threeStarSnap.baseCoins, 2);
  assert.equal(threeStarSnap.threeStarCoins, 10);
  assert.equal(threeStarSnap.totalCoinsEarned, 17);
  assert.equal(threeStarSnap.newBestMoves, 6);
});
