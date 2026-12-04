package com.rubitechpark.rubimine

import android.content.Intent
import android.graphics.Bitmap
import android.os.Bundle
import android.util.Log
import android.webkit.WebView
import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebViewClient
import com.getcapacitor.PluginHandle
import com.rubitechpark.rubimine.admob.RubiAdMobWebBridge
import com.rubitechpark.rubimine.admob.RubiRewardedInterstitialManager
import ee.forgr.capacitor.social.login.GoogleProvider
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin
import ee.forgr.capacitor.social.login.SocialLoginPlugin

/**
 * RUBI MINE Android entry Activity (Capacitor WebView wrapper).
 *
 * - Initializes the native Google Mobile Ads SDK Rewarded Interstitial manager and
 *   attaches `window.RubiAndroidAdMob` to the WebView.
 * - Implements `ModifiedMainActivityForSocialLoginPlugin` and forwards Google OAuth
 *   authorization results to `@capgo/capacitor-social-login` so native Google Sign-In
 *   works reliably on Android.
 */
class MainActivity : BridgeActivity(), ModifiedMainActivityForSocialLoginPlugin {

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

    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN &&
            requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX
        ) {
            val pluginHandle: PluginHandle? = bridge?.getPlugin("SocialLogin")
            if (pluginHandle == null) {
                Log.i("Google Activity Result", "SocialLogin plugin handle is null")
                return
            }
            val plugin = pluginHandle.instance as? SocialLoginPlugin
            if (plugin == null) {
                Log.i("Google Activity Result", "SocialLogin plugin instance is null")
                return
            }
            plugin.handleGoogleLoginIntent(requestCode, data)
        }
    }

    override fun IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {
        // Required marker method for @capgo/capacitor-social-login Google authorization forwarding
    }

    override fun onDestroy() {
        adManager?.destroy()
        adManager = null
        adBridge = null
        super.onDestroy()
    }
}
