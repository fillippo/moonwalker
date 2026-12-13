# MoonWalker R8 / ProGuard rules (release obfuscation safe for Capacitor + Google Play Billing)

# Keep Capacitor bridge, plugins, and @PluginMethod reflection entrypoints
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
}
-keep class com.getcapacitor.** { *; }
-keep class ee.forgr.capacitor_inappbrowser.** { *; }
-keep class ee.forgr.nativepurchases.** { *; }

# Keep Google Play Billing & AndroidX components invoked by reflection
-keep class com.android.billingclient.** { *; }
-keep class com.google.android.gms.** { *; }

# Keep MoonWalker Android manifest entrypoints (Activity, Services, Widgets, Tiles, Plugin)
-keep class com.alvarvaillo.moonwalker.MainActivity { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerNativePlugin { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerTorchGestureService { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerTorchTileService { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerRedModeTileService { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerCompactWidgetProvider { *; }
-keep class com.alvarvaillo.moonwalker.MoonWalkerCardWidgetProvider { *; }

# Keep WebView JS interface methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Preserve line numbers for Crashlytics / Play Console crash reports without leaking filenames
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
