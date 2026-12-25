package com.rubimine.admob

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
        const val READY_EVENT_NAME = "rubi-admob-ready"

        /**
         * Injects the Promise-based `window.RubiAndroidAdMob` facade backed by
         * `_RubiNativeAdMob` `@JavascriptInterface` methods.
         *
         * Safe to invoke repeatedly: skips re-registering when already initialized
         * on the current document and emits `rubi-admob-ready` so late listeners sync.
         */
        val BRIDGE_BOOTSTRAP_JS: String = """
            (function() {
              if (typeof window === 'undefined') return;
              if (typeof window._RubiNativeAdMob === 'undefined' || window._RubiNativeAdMob === null) {
                return;
              }

              var READY_EVENT = '$READY_EVENT_NAME';
              function emitReady() {
                try {
                  window.dispatchEvent(new CustomEvent(READY_EVENT, { detail: { available: true } }));
                } catch (e) {
                  try {
                    var evt = document.createEvent('Event');
                    evt.initEvent(READY_EVENT, true, true);
                    window.dispatchEvent(evt);
                  } catch (_) {}
                }
              }

              // Avoid duplicate bridge registration or clobbering in-flight callbacks
              if (window.RubiAndroidAdMob && window.RubiAndroidAdMob.__rubiBridgeInitialized === true) {
                emitReady();
                return;
              }

              var pending = window.__rubiAdMobPendingCallbacks || Object.create(null);
              window.__rubiAdMobPendingCallbacks = pending;
              var seq = window.__rubiAdMobCallbackSeq || 0;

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
                  if (typeof window._RubiNativeAdMob === 'undefined' || window._RubiNativeAdMob === null) {
                    resolve({
                      initialized: false,
                      loaded: false,
                      shown: false,
                      earnedReward: false,
                      error: 'Native Android AdMob interface unavailable'
                    });
                    return;
                  }
                  var id = 'ri_' + (++seq) + '_' + Date.now();
                  window.__rubiAdMobCallbackSeq = seq;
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
                __rubiBridgeInitialized: true,
                isAvailable: function() {
                  return typeof window._RubiNativeAdMob !== 'undefined' && window._RubiNativeAdMob !== null;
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

              emitReady();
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
