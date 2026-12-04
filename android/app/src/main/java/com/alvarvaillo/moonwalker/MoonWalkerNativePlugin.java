package com.alvarvaillo.moonwalker;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

@CapacitorPlugin(name = "MoonWalkerNative")
public class MoonWalkerNativePlugin extends Plugin {

    private static final int REQ_POST_NOTIFICATIONS = 9042;
    private static final String CONFIG_PREFS_NAME = "moonwalker_config_backup";
    private static final String KEY_APP_STATE_JSON = "app_state_v1";

    @PluginMethod
    public void getBuildInfo(PluginCall call) {
        Context ctx = getContext();
        boolean isDebuggable =
            ctx != null &&
            (ctx.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        JSObject ret = new JSObject();
        ret.put("isDebuggable", isDebuggable);
        ret.put("platform", "android");
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            JSObject ret = new JSObject();
            ret.put("granted", false);
            call.resolve(ret);
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        boolean granted =
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED;
        if (!granted && getActivity() != null) {
            ActivityCompat.requestPermissions(
                getActivity(),
                new String[] { Manifest.permission.POST_NOTIFICATIONS },
                REQ_POST_NOTIFICATIONS
            );
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncLiveSurface(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }

        String line1 = call.getString("line1", "MoonWalker");
        String line2 = call.getString("line2", "");
        String locationName = call.getString("locationName", "MoonWalker");
        String moonEmoji = call.getString("moonEmoji", "\uD83C\uDF15");
        String windowRange = call.getString("windowRange", "--:--");
        String riseSet = call.getString("riseSet", "");
        int score = call.getInt("score", 0);
        boolean persistentEnabled = Boolean.TRUE.equals(call.getBoolean("persistentEnabled", false));

        SharedPreferences prefs = ctx.getSharedPreferences(
            MoonWalkerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs
            .edit()
            .putString(MoonWalkerWidgetHelper.KEY_LINE1, line1)
            .putString(MoonWalkerWidgetHelper.KEY_LINE2, line2)
            .putString(MoonWalkerWidgetHelper.KEY_LOCATION, locationName)
            .putString(MoonWalkerWidgetHelper.KEY_MOON_EMOJI, moonEmoji)
            .putString(MoonWalkerWidgetHelper.KEY_WINDOW_RANGE, windowRange)
            .putString(MoonWalkerWidgetHelper.KEY_RISE_SET, riseSet)
            .putInt(MoonWalkerWidgetHelper.KEY_SCORE, score)
            .putBoolean(MoonWalkerWidgetHelper.KEY_PERSISTENT_ENABLED, persistentEnabled)
            .apply();

        MoonWalkerWidgetHelper.updateAllWidgets(ctx);
        MoonWalkerWidgetHelper.syncPersistentNotification(ctx, persistentEnabled);

        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void pinWidget(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            ret.put("supported", false);
            ret.put("requested", false);
            call.resolve(ret);
            return;
        }

        String widgetType = call.getString("type", "compact");
        Class<?> providerClass = "card".equals(widgetType)
            ? MoonWalkerCardWidgetProvider.class
            : MoonWalkerCompactWidgetProvider.class;

        AppWidgetManager manager = ctx.getSystemService(AppWidgetManager.class);
        if (manager == null || !manager.isRequestPinAppWidgetSupported()) {
            ret.put("supported", false);
            ret.put("requested", false);
            call.resolve(ret);
            return;
        }

        ComponentName provider = new ComponentName(ctx, providerClass);
        boolean requested = manager.requestPinAppWidget(provider, null, null);
        ret.put("supported", true);
        ret.put("requested", requested);
        call.resolve(ret);
    }

    @PluginMethod
    public void saveAppConfig(PluginCall call) {
        Context ctx = getContext();
        String json = call.getString("json", "");
        if (ctx != null && json != null && !json.isEmpty()) {
            SharedPreferences prefs = ctx.getSharedPreferences(CONFIG_PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_APP_STATE_JSON, json).apply();
        }
        JSObject ret = new JSObject();
        ret.put("saved", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void loadAppConfig(PluginCall call) {
        Context ctx = getContext();
        String json = "";
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(CONFIG_PREFS_NAME, Context.MODE_PRIVATE);
            json = prefs.getString(KEY_APP_STATE_JSON, "");
        }
        JSObject ret = new JSObject();
        ret.put("json", json != null ? json : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void shareCard(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("shared", false);
            call.resolve(ret);
            return;
        }

        String title = call.getString("title", "MoonWalker");
        String text = call.getString("text", "");
        String imageBase64 = call.getString("imageBase64", "");

        try {
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            if (imageBase64 != null && !imageBase64.isEmpty()) {
                byte[] bytes = Base64.decode(imageBase64, Base64.DEFAULT);
                File outFile = new File(ctx.getCacheDir(), "moonwalker-invite.png");
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                Uri contentUri = FileProvider.getUriForFile(
                    ctx,
                    ctx.getPackageName() + ".fileprovider",
                    outFile
                );
                shareIntent.setType("image/png");
                shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                shareIntent.setType("text/plain");
            }
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            shareIntent.putExtra(Intent.EXTRA_TEXT, text);

            Intent chooser = Intent.createChooser(shareIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(chooser);

            ret.put("shared", true);
        } catch (Exception e) {
            ret.put("shared", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setTorchGestureEnabled(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        int brightness = call.getInt("brightnessPercent", 100);
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("active", false);
            ret.put("maxStrengthLevel", 1);
            call.resolve(ret);
            return;
        }
        MoonWalkerTorchGestureService.setTorchBrightness(ctx, brightness);
        Intent serviceIntent = new Intent(ctx, MoonWalkerTorchGestureService.class);
        try {
            if (enabled) {
                ContextCompat.startForegroundService(ctx, serviceIntent);
            } else {
                ctx.stopService(serviceIntent);
            }
            ret.put("active", enabled);
            ret.put("maxStrengthLevel", MoonWalkerTorchGestureService.getTorchMaxStrengthLevel(ctx));
        } catch (Exception e) {
            ret.put("active", false);
            ret.put("maxStrengthLevel", 1);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setTorchBrightness(PluginCall call) {
        Context ctx = getContext();
        int brightness = call.getInt("brightnessPercent", 100);
        JSObject ret = new JSObject();
        if (ctx != null) {
            MoonWalkerTorchGestureService.setTorchBrightness(ctx, brightness);
            ret.put("maxStrengthLevel", MoonWalkerTorchGestureService.getTorchMaxStrengthLevel(ctx));
        } else {
            ret.put("maxStrengthLevel", 1);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void toggleTorch(PluginCall call) {
        Context ctx = getContext();
        int brightness = call.getInt("brightnessPercent", 100);
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("on", false);
            call.resolve(ret);
            return;
        }
        boolean isOn = MoonWalkerTorchGestureService.toggleTorchOnce(ctx, brightness);
        ret.put("on", isOn);
        ret.put("maxStrengthLevel", MoonWalkerTorchGestureService.getTorchMaxStrengthLevel(ctx));
        call.resolve(ret);
    }
}
