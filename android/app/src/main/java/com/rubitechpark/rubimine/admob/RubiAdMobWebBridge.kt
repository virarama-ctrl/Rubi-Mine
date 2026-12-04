package com.rubitechpark.rubimine.admob

import android.app.Activity
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

/**
 * Native Android WebView JavaScript bridge exposing `window.RubiAndroidAdMob`
 * matching `NativeAndroidAdMobBridge` in `src/services/adService.ts`.
 */
class RubiAdMobWebBridge(
    private val activity: Activity,
    private val webView: WebView,
    private val manager: RubiRewardedInterstitialManager
) {
    companion object {
        const val NATIVE_INTERFACE_NAME = "_RubiNativeAdMob"

        /**
         * Injects the Promise-based `window.RubiAndroidAdMob` facade backed by
         * `_RubiNativeAdMob` `@JavascriptInterface` methods.
         */
        val BRIDGE_BOOTSTRAP_JS: String = """
            (function() {
              if (typeof window._RubiNativeAdMob === 'undefined') return;
              var pending = Object.create(null);
              var seq = 0;

              window.__rubiAdMobCallback = function(callbackId, payloadJson) {
                var resolver = pending[callbackId];
                if (!resolver) return;
                delete pending[callbackId];
                try {
                  resolver(JSON.parse(payloadJson));
                } catch (e) {
                  resolver({ error: 'Malformed native AdMob callback payload' });
                }
              };

              function invokeAsync(methodName, arg) {
                return new Promise(function(resolve) {
                  var id = 'ri_' + (++seq) + '_' + Date.now();
                  pending[id] = resolve;
                  try {
                    if (typeof arg === 'string') {
                      window._RubiNativeAdMob[methodName](id, arg);
                    } else {
                      window._RubiNativeAdMob[methodName](id);
                    }
                  } catch (err) {
                    delete pending[id];
                    resolve({
                      initialized: false,
                      loaded: false,
                      shown: false,
                      earnedReward: false,
                      error: String(err && err.message ? err.message : err)
                    });
                  }
                });
              }

              window.RubiAndroidAdMob = {
                isAvailable: function() {
                  return true;
                },
                initialize: function() {
                  return invokeAsync('initialize');
                },
                isRewardedInterstitialReady: function() {
                  try {
                    return Boolean(window._RubiNativeAdMob.isRewardedInterstitialReady());
                  } catch (e) {
                    return false;
                  }
                },
                preloadRewardedInterstitialAd: function(adUnitId) {
                  return invokeAsync('preloadRewardedInterstitialAd', String(adUnitId || ''));
                },
                loadRewardedInterstitialAd: function(adUnitId) {
                  return invokeAsync('loadRewardedInterstitialAd', String(adUnitId || ''));
                },
                showRewardedInterstitialAd: function(placement) {
                  return invokeAsync('showRewardedInterstitialAd', String(placement || 'rewarded_interstitial_transition'));
                }
              };
            })();
        """.trimIndent()
    }

    fun injectBridgeScript() {
        activity.runOnUiThread {
            if (!activity.isFinishing && !activity.isDestroyed) {
                webView.evaluateJavascript(BRIDGE_BOOTSTRAP_JS, null)
            }
        }
    }

    @JavascriptInterface
    fun isRewardedInterstitialReady(): Boolean {
        return manager.isReady()
    }

    @JavascriptInterface
    fun initialize(callbackId: String) {
        manager.initialize { outcome ->
            val payload = JSONObject().apply {
                put("initialized", outcome.initialized)
                put("usingTestIds", outcome.usingTestIds)
                if (outcome.error != null) put("error", outcome.error)
            }
            dispatchCallback(callbackId, payload)
        }
    }

    @JavascriptInterface
    fun preloadRewardedInterstitialAd(callbackId: String, adUnitId: String) {
        manager.preloadAd(adUnitId) { outcome ->
            val payload = JSONObject().apply {
                put("loaded", outcome.loaded)
                if (outcome.error != null) put("error", outcome.error)
            }
            dispatchCallback(callbackId, payload)
        }
    }

    @JavascriptInterface
    fun loadRewardedInterstitialAd(callbackId: String, adUnitId: String) {
        manager.loadAd(adUnitId) { outcome ->
            val payload = JSONObject().apply {
                put("loaded", outcome.loaded)
                if (outcome.error != null) put("error", outcome.error)
            }
            dispatchCallback(callbackId, payload)
        }
    }

    @JavascriptInterface
    fun showRewardedInterstitialAd(callbackId: String, placement: String) {
        manager.showAd(placement) { outcome ->
            val payload = JSONObject().apply {
                put("shown", outcome.shown)
                put("earnedReward", outcome.earnedReward)
                put("dismissed", outcome.dismissed)
                if (outcome.rewardAmount != null) put("rewardAmount", outcome.rewardAmount)
                if (outcome.rewardType != null) put("rewardType", outcome.rewardType)
                if (outcome.rewardTxId != null) put("rewardTxId", outcome.rewardTxId)
                if (outcome.error != null) put("error", outcome.error)
            }
            dispatchCallback(callbackId, payload)
        }
    }

    private fun dispatchCallback(callbackId: String, payload: JSONObject) {
        val safeId = JSONObject.quote(callbackId)
        val safeJson = JSONObject.quote(payload.toString())
        val script = "window.__rubiAdMobCallback && window.__rubiAdMobCallback($safeId, $safeJson);"
        activity.runOnUiThread {
            if (!activity.isFinishing && !activity.isDestroyed) {
                webView.evaluateJavascript(script, null)
            }
        }
    }
}
