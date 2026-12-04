# Keep @JavascriptInterface methods on RUBI MINE native AdMob WebView bridge
-keepclassmembers class com.rubimine.admob.RubiAdMobWebBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
