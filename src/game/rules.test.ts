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
  applyVerifiedTripleCoinReward,
  computeTripleCoinOffer,
  createSingleUseAdUnlockToken,
  CURRENCY_POLICY,
  executeAdUnlockedCoinTransaction,
  getRemainingDailyAds,
  getTripleRewardClaimKey,
  hasClaimedTripleReward,
  PLAY_BILLING_CATALOG,
  REWARD_CONFIG,
  SUBSCRIPTION_ARCHITECTURE,
} from './monetizationConfig';
import { applyLevelCompletionToSave } from './progression';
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
    'com.rubimine.coins_medium',
    'play_tok_1'
  );
  assert.equal(coinPack.ok, true);
  assert.equal(coinPack.save.coins, 600);

  const dupPack = applyVerifiedPurchaseGrant(
    coinPack.save,
    'com.rubimine.coins_medium',
    'play_tok_1'
  );
  assert.equal(dupPack.ok, false);
  assert.equal(dupPack.error, 'duplicate_purchase');

  const adFree = applyVerifiedPurchaseGrant(
    coinPack.save,
    'com.rubimine.ad_free_permanent',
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
    'com.rubimine.coins_small',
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

test('Feature 1 (3X Coin Reward): normal reward, exact 3X math, wallet protection, next level without ad, duplicate prevention, and restart persistence', () => {
  const today = '2026-12-23';
  const week = '2026-W52';
  const level1 = getLevelById(1);
  const baseSave: PlayerSaveData = {
    ...createInitialSaveData(),
    coins: 500, // Existing wallet balance MUST NEVER be multiplied
    claimedRewardKeys: [],
    levelProgress: {},
    transactions: [],
  };

  // 1. Normal coin reward after level completion (1-star clear = 10 coins)
  const normalCompletion = applyLevelCompletionToSave(
    baseSave,
    level1,
    1,
    14,
    0,
    today,
    week,
    'run_l1_normal'
  );
  const normalEarned = normalCompletion.reward.totalCoins;
  assert.equal(normalEarned, level1.coinReward);
  assert.equal(normalEarned, 10);
  assert.equal(normalCompletion.save.coins, 510);

  // 3. Next level progression without watching an ad (frontier advances, normal reward preserved)
  assert.ok(normalCompletion.save.currentLevel >= 2);
  assert.equal(hasClaimedTripleReward(normalCompletion.save, 1, today, week), false);

  // 2. Successful 3X coin reward (10 normal -> +20 bonus = 30 total for level; wallet = 500 + 30 = 530)
  const offer = computeTripleCoinOffer(normalEarned);
  assert.equal(offer.eligible, true);
  assert.equal(offer.normalCoins, 10);
  assert.equal(offer.bonusCoins, 20);
  assert.equal(offer.tripleTotalCoins, 30);

  const tripleResult = applyVerifiedTripleCoinReward(normalCompletion.save, {
    levelId: 1,
    normalRewardCoins: normalEarned,
    todayKey: today,
    weekKey: week,
    rewardTxId: 'admob_3x_tx_1',
  });
  assert.equal(tripleResult.ok, true);
  assert.equal(tripleResult.bonusCoinsGranted, 20);
  assert.equal(tripleResult.tripleTotalCoins, 30);
  assert.equal(tripleResult.save.coins, 530); // Never 510 * 3 = 1530!
  assert.equal(tripleResult.save.adsWatchedCount, 1);
  assert.equal(tripleResult.save.adDailyCount, 1);
  assert.equal(tripleResult.save.transactions[0].delta, 20);
  assert.equal(tripleResult.save.transactions[0].balanceAfter, 530);
  assert.equal(tripleResult.save.transactions[0].category, 'ad_reward');
  assert.equal(hasClaimedTripleReward(tripleResult.save, 1, today, week), true);

  // Verify 3-star bonus example: 10 base + 10 3-star = 20 normal -> +40 bonus = 60 total
  const threeStarOffer = computeTripleCoinOffer(20);
  assert.equal(threeStarOffer.bonusCoins, 40);
  assert.equal(threeStarOffer.tripleTotalCoins, 60);

  // 4. Duplicate 3X reward prevention (same levelId, different txId)
  const dupLevel = applyVerifiedTripleCoinReward(tripleResult.save, {
    levelId: 1,
    normalRewardCoins: 10,
    todayKey: today,
    weekKey: week,
    rewardTxId: 'admob_3x_tx_2_attempt',
  });
  assert.equal(dupLevel.ok, false);
  assert.equal(dupLevel.error, 'already_claimed_level');
  assert.equal(dupLevel.save.coins, 530);

  // Duplicate txId prevention on another level
  const dupTx = applyVerifiedTripleCoinReward(tripleResult.save, {
    levelId: 2,
    normalRewardCoins: 10,
    todayKey: today,
    weekKey: week,
    rewardTxId: 'admob_3x_tx_1',
  });
  assert.equal(dupTx.ok, false);
  assert.equal(dupTx.error, 'duplicate_tx');
  assert.equal(dupTx.save.coins, 530);

  // Daily cap enforcement
  const cappedSave = {
    ...tripleResult.save,
    adDailyDate: today,
    adDailyCount: REWARD_CONFIG.dailyRewardedAdLimit,
  };
  const cappedRes = applyVerifiedTripleCoinReward(cappedSave, {
    levelId: 3,
    normalRewardCoins: 10,
    todayKey: today,
    weekKey: week,
    rewardTxId: 'admob_3x_tx_cap',
  });
  assert.equal(cappedRes.ok, false);
  assert.equal(cappedRes.error, 'daily_limit_reached');

  // Ensure normal reward is NOT credited twice when re-running same runId
  const dupNormalRun = applyLevelCompletionToSave(
    tripleResult.save,
    level1,
    1,
    14,
    0,
    today,
    week,
    'run_l1_normal'
  );
  assert.equal(dupNormalRun.save.coins, 530);

  // 11. Persistence after restart (JSON round-trip -> hydratePlayerSave)
  const rawJson = JSON.stringify(tripleResult.save);
  const restored = hydratePlayerSave(JSON.parse(rawJson) as Partial<PlayerSaveData>);
  assert.equal(restored.coins, 530);
  assert.equal(hasClaimedTripleReward(restored, 1, today, week), true);
  assert.ok(restored.claimedRewardKeys.includes(getTripleRewardClaimKey(1, today, week)));
  assert.equal(restored.transactions[0].balanceAfter, 530);

  const afterRestartAttempt = applyVerifiedTripleCoinReward(restored, {
    levelId: 1,
    normalRewardCoins: 10,
    todayKey: today,
    weekKey: week,
    rewardTxId: 'admob_3x_tx_after_restart',
  });
  assert.equal(afterRestartAttempt.ok, false);
  assert.equal(afterRestartAttempt.error, 'already_claimed_level');
  assert.equal(afterRestartAttempt.save.coins, 530);
});

test('Feature 2 (Rewarded Ad Unlock Before Spending Coins): Hint, Reset, Review, one-time token enforcement, exact deduction, and insufficient balance protection', () => {
  const today = '2026-12-23';
  const usedTokenIds = new Set<string>();
  let save: PlayerSaveData = {
    ...createInitialSaveData(),
    coins: 50,
    claimedRewardKeys: [],
    transactions: [],
  };

  // Without watching an ad (no token), transaction is rejected and balance unchanged
  const missingToken = executeAdUnlockedCoinTransaction(save, {
    token: null,
    expectedFeatureId: 'hint',
    expectedCoinCost: 20,
    reason: 'basic_hint',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(missingToken.ok, false);
  assert.equal(missingToken.error, 'token_missing');
  assert.equal(missingToken.save.coins, 50);

  // 5 & 9. Hint unlock after watching an ad (20 coins exact deduction + ledger)
  const hintToken = createSingleUseAdUnlockToken('hint', 20, 'ad_unlock_tx_hint_1');
  assert.ok(hintToken);
  const hintRes = executeAdUnlockedCoinTransaction(save, {
    token: hintToken,
    expectedFeatureId: 'hint',
    expectedCoinCost: 20,
    reason: 'basic_hint',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(hintRes.ok, true);
  assert.equal(hintRes.deductedCoins, 20);
  assert.equal(hintRes.save.coins, 30);
  assert.equal(hintRes.save.transactions[0].delta, -20);
  assert.equal(hintRes.save.transactions[0].balanceAfter, 30);
  assert.equal(hintRes.save.transactions[0].reason, 'basic_hint');
  save = hintRes.save;

  // 8. One-time unlock enforcement: reusing consumed token fails
  const reused = executeAdUnlockedCoinTransaction(save, {
    token: hintToken,
    expectedFeatureId: 'hint',
    expectedCoinCost: 20,
    reason: 'basic_hint',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(reused.ok, false);
  assert.equal(reused.error, 'token_already_used');
  assert.equal(reused.save.coins, 30);

  // Feature mismatch rejected
  const wrongFeatureToken = createSingleUseAdUnlockToken('reset', 0, 'ad_unlock_tx_mismatch');
  const mismatchRes = executeAdUnlockedCoinTransaction(save, {
    token: wrongFeatureToken,
    expectedFeatureId: 'review',
    expectedCoinCost: 0,
    reason: 'utility_review',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(mismatchRes.ok, false);
  assert.equal(mismatchRes.error, 'feature_mismatch');

  // Cost mismatch rejected
  const wrongCostToken = createSingleUseAdUnlockToken('hint', 10, 'ad_unlock_tx_cost');
  const costMismatchRes = executeAdUnlockedCoinTransaction(save, {
    token: wrongCostToken,
    expectedFeatureId: 'hint',
    expectedCoinCost: 20,
    reason: 'basic_hint',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(costMismatchRes.ok, false);
  assert.equal(costMismatchRes.error, 'cost_mismatch');

  // 6. Reset unlock after watching an ad (0 coins preserved utility)
  const resetToken = createSingleUseAdUnlockToken('reset', 0, 'ad_unlock_tx_reset_1');
  const resetRes = executeAdUnlockedCoinTransaction(save, {
    token: resetToken,
    expectedFeatureId: 'reset',
    expectedCoinCost: 0,
    reason: 'utility_reset',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(resetRes.ok, true);
  assert.equal(resetRes.deductedCoins, 0);
  assert.equal(resetRes.save.coins, 30);
  save = resetRes.save;

  // 7. Review / Clear Errors unlock after watching an ad (0 coins preserved utility)
  const reviewToken = createSingleUseAdUnlockToken('review', 0, 'ad_unlock_tx_review_1');
  const reviewRes = executeAdUnlockedCoinTransaction(save, {
    token: reviewToken,
    expectedFeatureId: 'review',
    expectedCoinCost: 0,
    reason: 'utility_review',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(reviewRes.ok, true);
  assert.equal(reviewRes.deductedCoins, 0);
  assert.equal(reviewRes.save.coins, 30);
  save = reviewRes.save;

  // 10. Insufficient coin balance (balance 30 < level key cost 80 -> rejected, never negative)
  const keyToken = createSingleUseAdUnlockToken('buy_level_key', 80, 'ad_unlock_tx_key_fail');
  const insuffRes = executeAdUnlockedCoinTransaction(save, {
    token: keyToken,
    expectedFeatureId: 'buy_level_key',
    expectedCoinCost: 80,
    reason: 'buy_level_key',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(insuffRes.ok, false);
  assert.equal(insuffRes.error, 'insufficient_coins');
  assert.equal(insuffRes.save.coins, 30);
  assert.ok(insuffRes.save.coins >= 0);

  // Replayed rewardTxId rejected even with a brand-new token object
  const replayedTxToken = createSingleUseAdUnlockToken('hint', 20, 'ad_unlock_tx_hint_1');
  const replayedRes = executeAdUnlockedCoinTransaction(save, {
    token: replayedTxToken,
    expectedFeatureId: 'hint',
    expectedCoinCost: 20,
    reason: 'basic_hint',
    usedTokenIds,
    todayKey: today,
  });
  assert.equal(replayedRes.ok, false);
  assert.equal(replayedRes.error, 'duplicate_tx');
  assert.equal(replayedRes.save.coins, 30);

  // Verify transaction ledger stays accurate after restart
  const restored = hydratePlayerSave(JSON.parse(JSON.stringify(save)) as Partial<PlayerSaveData>);
  assert.equal(restored.coins, 30);
  assert.equal(restored.adsWatchedCount, 3);
  assert.equal(restored.transactions.length, 1);
  assert.equal(restored.transactions[0].balanceAfter, 30);
});

