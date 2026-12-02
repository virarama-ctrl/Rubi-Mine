package com.rubitechpark.rubimine

import android.graphics.Bitmap
import android.os.Bundle
import android.webkit.WebView
import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebViewClient
import com.rubitechpark.rubimine.admob.RubiAdMobWebBridge
import com.rubitechpark.rubimine.admob.RubiRewardedInterstitialManager

/**
 * RUBI MINE Android entry Activity (Capacitor WebView wrapper).
 *
 * Initializes the native Google Mobile Ads SDK Rewarded Interstitial manager and
 * attaches `window.RubiAndroidAdMob` to the WebView without altering Firebase Auth,
 * Firestore, game progression, or Google Play Billing integrations.
 */
class MainActivity : BridgeActivity() {

    private var adManager: RubiRewardedInterstitialManager? = null
    private var adBridge: RubiAdMobWebBridge? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val currentBridge = this.bridge ?: return
        val webView = currentBridge.webView ?: return

        val manager = RubiRewardedInterstitialManager(this)
        val jsBridge = RubiAdMobWebBridge(this, webView, manager)

        adManager = manager
        adBridge = jsBridge

        webView.addJavascriptInterface(jsBridge, RubiAdMobWebBridge.NATIVE_INTERFACE_NAME)

        // Preserve Capacitor's BridgeWebViewClient while ensuring window.RubiAndroidAdMob
        // is injected immediately on every page load/navigation.
        webView.webViewClient = object : BridgeWebViewClient(currentBridge) {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                jsBridge.injectBridgeScript()
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                jsBridge.injectBridgeScript()
            }
        }

        jsBridge.injectBridgeScript()
        manager.initialize {
            // Non-blocking startup initialization & initial Rewarded Interstitial preload
        }
    }

    override fun onDestroy() {
        adManager?.destroy()
        adManager = null
        adBridge = null
        super.onDestroy()
    }
}
