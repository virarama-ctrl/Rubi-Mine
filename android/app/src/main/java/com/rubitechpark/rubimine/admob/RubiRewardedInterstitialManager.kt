package com.rubitechpark.rubimine.admob

import android.app.Activity
import android.util.Log
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback
import com.rubitechpark.rubimine.BuildConfig
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean

data class AdInitOutcome(
    val initialized: Boolean,
    val usingTestIds: Boolean,
    val error: String? = null
)

data class AdLoadOutcome(
    val loaded: Boolean,
    val error: String? = null
)

data class RewardedInterstitialShowOutcome(
    val shown: Boolean,
    val earnedReward: Boolean,
    val rewardAmount: Int? = null,
    val rewardType: String? = null,
    val rewardTxId: String? = null,
    val dismissed: Boolean = false,
    val error: String? = null
)

/**
 * Dedicated Google Mobile Ads SDK manager for RUBI MINE Rewarded Interstitial Ads.
 *
 * Strictly uses `RewardedInterstitialAd` (never ordinary `InterstitialAd` or `RewardedAd`),
 * enforces official Google Test IDs in debug builds (`BuildConfig.ADMOB_USE_TEST_IDS == true`),
 * and emits a verified `rewardTxId` ONLY when Google's `OnUserEarnedRewardListener` fires.
 */
class RubiRewardedInterstitialManager(
    private val activity: Activity
) {
    companion object {
        private const val TAG = "RubiRewardedInterstitial"
    }

    @Volatile
    private var isInitialized = false

    @Volatile
    private var isInitializing = false

    @Volatile
    private var isLoading = false

    @Volatile
    private var loadedAd: RewardedInterstitialAd? = null

    private val pendingInitCallbacks = CopyOnWriteArrayList<(AdInitOutcome) -> Unit>()
    private val pendingLoadCallbacks = CopyOnWriteArrayList<(AdLoadOutcome) -> Unit>()

    fun isReady(): Boolean = loadedAd != null

    fun resolveAdUnitId(requestedUnitId: String?): String {
        // Safety guard: debug builds ALWAYS use Google's official Rewarded Interstitial test unit ID.
        if (BuildConfig.ADMOB_USE_TEST_IDS) {
            return BuildConfig.ADMOB_REWARDED_INTERSTITIAL_UNIT_ID
        }
        val trimmed = requestedUnitId?.trim().orEmpty()
        return if (trimmed.startsWith("ca-app-pub-")) {
            trimmed
        } else {
            BuildConfig.ADMOB_REWARDED_INTERSTITIAL_UNIT_ID
        }
    }

    fun initialize(onComplete: (AdInitOutcome) -> Unit) {
        if (isInitialized) {
            onComplete(AdInitOutcome(initialized = true, usingTestIds = BuildConfig.ADMOB_USE_TEST_IDS))
            return
        }

        pendingInitCallbacks.add(onComplete)
        if (isInitializing) return
        isInitializing = true

        activity.runOnUiThread {
            if (activity.isFinishing || activity.isDestroyed) {
                isInitializing = false
                drainInitCallbacks(
                    AdInitOutcome(
                        initialized = false,
                        usingTestIds = BuildConfig.ADMOB_USE_TEST_IDS,
                        error = "Activity unavailable during AdMob initialization"
                    )
                )
                return@runOnUiThread
            }

            try {
                MobileAds.initialize(activity.applicationContext) {
                    isInitialized = true
                    isInitializing = false
                    Log.d(
                        TAG,
                        "Google Mobile Ads SDK initialized (usingTestIds=${BuildConfig.ADMOB_USE_TEST_IDS})"
                    )
                    drainInitCallbacks(
                        AdInitOutcome(
                            initialized = true,
                            usingTestIds = BuildConfig.ADMOB_USE_TEST_IDS
                        )
                    )
                    // Preload the first Rewarded Interstitial in the background
                    preloadAd(null)
                }
            } catch (err: Throwable) {
                isInitializing = false
                Log.e(TAG, "Google Mobile Ads SDK initialization failed", err)
                drainInitCallbacks(
                    AdInitOutcome(
                        initialized = false,
                        usingTestIds = BuildConfig.ADMOB_USE_TEST_IDS,
                        error = err.message ?: "MobileAds.initialize failed"
                    )
                )
            }
        }
    }

    fun preloadAd(requestedUnitId: String?, onComplete: ((AdLoadOutcome) -> Unit)? = null) {
        loadAd(requestedUnitId) { outcome ->
            onComplete?.invoke(outcome)
        }
    }

    fun loadAd(requestedUnitId: String?, onComplete: (AdLoadOutcome) -> Unit) {
        if (loadedAd != null) {
            onComplete(AdLoadOutcome(loaded = true))
            return
        }

        pendingLoadCallbacks.add(onComplete)
        if (isLoading) return
        isLoading = true

        val unitId = resolveAdUnitId(requestedUnitId)

        activity.runOnUiThread {
            if (activity.isFinishing || activity.isDestroyed) {
                isLoading = false
                drainLoadCallbacks(AdLoadOutcome(loaded = false, error = "Activity unavailable"))
                return@runOnUiThread
            }

            try {
                val request = AdRequest.Builder().build()
                RewardedInterstitialAd.load(
                    activity.applicationContext,
                    unitId,
                    request,
                    object : RewardedInterstitialAdLoadCallback() {
                        override fun onAdLoaded(ad: RewardedInterstitialAd) {
                            loadedAd = ad
                            isLoading = false
                            Log.d(TAG, "RewardedInterstitialAd loaded successfully")
                            drainLoadCallbacks(AdLoadOutcome(loaded = true))
                        }

                        override fun onAdFailedToLoad(loadAdError: LoadAdError) {
                            loadedAd = null
                            isLoading = false
                            Log.w(TAG, "RewardedInterstitialAd failed to load: ${loadAdError.message}")
                            drainLoadCallbacks(
                                AdLoadOutcome(
                                    loaded = false,
                                    error = "${loadAdError.code}: ${loadAdError.message}"
                                )
                            )
                        }
                    }
                )
            } catch (err: Throwable) {
                loadedAd = null
                isLoading = false
                Log.e(TAG, "Exception loading RewardedInterstitialAd", err)
                drainLoadCallbacks(
                    AdLoadOutcome(
                        loaded = false,
                        error = err.message ?: "RewardedInterstitialAd.load exception"
                    )
                )
            }
        }
    }

    fun showAd(
        placement: String,
        onComplete: (RewardedInterstitialShowOutcome) -> Unit
    ) {
        activity.runOnUiThread {
            val ad = loadedAd
            if (ad == null) {
                onComplete(
                    RewardedInterstitialShowOutcome(
                        shown = false,
                        earnedReward = false,
                        error = "No Rewarded Interstitial ad is currently loaded"
                    )
                )
                return@runOnUiThread
            }

            if (activity.isFinishing || activity.isDestroyed) {
                onComplete(
                    RewardedInterstitialShowOutcome(
                        shown = false,
                        earnedReward = false,
                        error = "Activity is not active"
                    )
                )
                return@runOnUiThread
            }

            // Consume current reference so the same RewardedInterstitialAd instance is never reused
            loadedAd = null

            val settled = AtomicBoolean(false)
            var adShown = false
            var earnedReward = false
            var rewardAmount: Int? = null
            var rewardType: String? = null
            var rewardTxId: String? = null

            fun finishOnce(outcome: RewardedInterstitialShowOutcome) {
                if (settled.compareAndSet(false, true)) {
                    onComplete(outcome)
                    // Preload the next Rewarded Interstitial for future transitions
                    preloadAd(null)
                }
            }

            ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                override fun onAdShowedFullScreenContent() {
                    adShown = true
                    Log.d(TAG, "RewardedInterstitialAd displayed for placement=$placement")
                }

                override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                    Log.w(TAG, "RewardedInterstitialAd failed to show: ${adError.message}")
                    finishOnce(
                        RewardedInterstitialShowOutcome(
                            shown = false,
                            earnedReward = false,
                            error = "${adError.code}: ${adError.message}"
                        )
                    )
                }

                override fun onAdDismissedFullScreenContent() {
                    Log.d(
                        TAG,
                        "RewardedInterstitialAd dismissed (placement=$placement, earnedReward=$earnedReward)"
                    )
                    finishOnce(
                        RewardedInterstitialShowOutcome(
                            shown = adShown,
                            earnedReward = earnedReward,
                            rewardAmount = rewardAmount,
                            rewardType = rewardType,
                            rewardTxId = rewardTxId,
                            dismissed = !earnedReward
                        )
                    )
                }
            }

            try {
                ad.show(activity) { rewardItem ->
                    // Verified Google Mobile Ads SDK completion callback
                    earnedReward = true
                    rewardAmount = rewardItem.amount
                    rewardType = rewardItem.type
                    rewardTxId = "admob_ri_${UUID.randomUUID()}"
                    Log.d(
                        TAG,
                        "Verified OnUserEarnedRewardListener fired: amount=${rewardItem.amount}, type=${rewardItem.type}"
                    )
                }
            } catch (err: Throwable) {
                Log.e(TAG, "Exception displaying RewardedInterstitialAd", err)
                finishOnce(
                    RewardedInterstitialShowOutcome(
                        shown = false,
                        earnedReward = false,
                        error = err.message ?: "RewardedInterstitialAd.show exception"
                    )
                )
            }
        }
    }

    fun destroy() {
        loadedAd = null
        pendingInitCallbacks.clear()
        pendingLoadCallbacks.clear()
    }

    private fun drainInitCallbacks(outcome: AdInitOutcome) {
        val callbacks = ArrayList(pendingInitCallbacks)
        pendingInitCallbacks.clear()
        callbacks.forEach { it(outcome) }
    }

    private fun drainLoadCallbacks(outcome: AdLoadOutcome) {
        val callbacks = ArrayList(pendingLoadCallbacks)
        pendingLoadCallbacks.clear()
        callbacks.forEach { it(outcome) }
    }
}
