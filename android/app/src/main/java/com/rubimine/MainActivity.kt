package com.rubimine

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Bundle
import android.util.Log
import android.view.View
import android.webkit.WebView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebViewClient
import com.getcapacitor.PluginHandle
import com.getcapacitor.android.R as CapacitorR
import com.rubimine.admob.RubiAdMobWebBridge
import com.rubimine.admob.RubiRewardedInterstitialManager
import ee.forgr.capacitor.social.login.GoogleProvider
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin
import ee.forgr.capacitor.social.login.SocialLoginPlugin

/**
 * RUBI MINE Android entry Activity (Capacitor WebView wrapper).
 *
 * - Configures Android 16 (API 36) edge-to-edge WindowInsetsCompat padding and dark
 *   system bar appearance so WebView headers, puzzle boards, and bottom actions never
 *   overlap the status bar, camera cutout, gesture navigation bar, or soft keyboard.
 * - Initializes the native Google Mobile Ads SDK Rewarded Interstitial manager and
 *   attaches `window.RubiAndroidAdMob` to the WebView.
 * - Implements `ModifiedMainActivityForSocialLoginPlugin` and forwards Google OAuth
 *   authorization results to `@capgo/capacitor-social-login` so native Google Sign-In
 *   works reliably on Android.
 */
class MainActivity : BridgeActivity(), ModifiedMainActivityForSocialLoginPlugin {

    private var adManager: RubiRewardedInterstitialManager? = null
    private var adBridge: RubiAdMobWebBridge? = null
    private var boundWebView: WebView? = null
    private var nativeInterfaceAttached = false
    private var adWebViewClientAttached = false

    /**
     * Capacitor's BridgeActivity.onCreate() inflates R.id.webview and calls load()
     * immediately before Bridge.loadWebView() triggers webView.loadUrl(appUrl).
     * Registering `_RubiNativeAdMob` here guarantees the native interface exists on
     * the very first cold-launch page load without reloading the WebView.
     */
    override fun load() {
        attachNativeAdMobInterface(findViewById(CapacitorR.id.webview))
        super.load()
        configureAdMobBridgeAfterLoad()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureAndroid16EdgeToEdge()
        configureAdMobBridgeAfterLoad()
    }

    override fun onResume() {
        super.onResume()
        adBridge?.injectBridgeScript()
    }

    private fun attachNativeAdMobInterface(webView: WebView?) {
        if (webView == null) return
        if (boundWebView === webView && nativeInterfaceAttached) return

        val manager = adManager ?: RubiRewardedInterstitialManager(this)
        val jsBridge = if (boundWebView === webView && adBridge != null) {
            adBridge!!
        } else {
            RubiAdMobWebBridge(this, webView, manager)
        }

        adManager = manager
        adBridge = jsBridge
        boundWebView = webView

        webView.addJavascriptInterface(jsBridge, RubiAdMobWebBridge.NATIVE_INTERFACE_NAME)
        nativeInterfaceAttached = true
    }

    private fun configureAdMobBridgeAfterLoad() {
        val currentBridge = this.bridge ?: return
        val webView = currentBridge.webView ?: return

        attachNativeAdMobInterface(webView)
        val manager = adManager ?: return
        val jsBridge = adBridge ?: return

        // Register via Capacitor's Bridge.setWebViewClient so Bridge keeps its internal reference
        if (!adWebViewClientAttached) {
            currentBridge.setWebViewClient(object : BridgeWebViewClient(currentBridge) {
                override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    jsBridge.injectBridgeScript()
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    jsBridge.injectBridgeScript()
                }
            })
            adWebViewClientAttached = true
        }

        jsBridge.injectBridgeScript()
        manager.initialize {
            // Non-blocking startup initialization & initial Rewarded Interstitial preload
        }
    }

    /**
     * Android 16 (API 36) enforces edge-to-edge rendering with no opt-out.
     * Applies safe WindowInsetsCompat padding (system bars, display cutouts, and IME)
     * to the root content container while keeping RUBI MINE's obsidian dark backdrop
     * behind transparent system bars.
     */
    private fun configureAndroid16EdgeToEdge() {
        val obsidianColor = Color.parseColor("#090A12")
        window.decorView.setBackgroundColor(obsidianColor)

        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.isAppearanceLightStatusBars = false
        insetsController.isAppearanceLightNavigationBars = false

        val contentView: View? = findViewById(android.R.id.content)
        if (contentView != null) {
            contentView.setBackgroundColor(obsidianColor)
            ViewCompat.setOnApplyWindowInsetsListener(contentView) { view, windowInsets ->
                val safeInsets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or
                        WindowInsetsCompat.Type.displayCutout() or
                        WindowInsetsCompat.Type.ime()
                )
                view.setPadding(
                    safeInsets.left,
                    safeInsets.top,
                    safeInsets.right,
                    safeInsets.bottom
                )
                WindowInsetsCompat.CONSUMED
            }
            ViewCompat.requestApplyInsets(contentView)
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
        boundWebView = null
        nativeInterfaceAttached = false
        adWebViewClientAttached = false
        super.onDestroy()
    }
}
