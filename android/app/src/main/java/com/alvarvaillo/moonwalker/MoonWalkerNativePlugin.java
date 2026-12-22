package com.alvarvaillo.moonwalker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.provider.CalendarContract;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "MoonWalkerNative",
    permissions = {
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION,
            }
        ),
        @Permission(
            alias = "notifications",
            strings = {
                Manifest.permission.POST_NOTIFICATIONS,
            }
        ),
    }
)
public class MoonWalkerNativePlugin extends Plugin {

    private static final String CONFIG_PREFS_NAME = "moonwalker_config_backup";
    private static final String KEY_APP_STATE_JSON = "app_state_v1";
    private SensorManager compassSensorManager;
    private SensorEventListener compassAccuracyListener;
    private volatile int lastReportedMagAccuracy = -1;

    @PluginMethod
    public void startCompassAccuracyMonitor(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        try {
            if (compassSensorManager == null) {
                compassSensorManager = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
            }
            Sensor mag = compassSensorManager != null
                ? compassSensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
                : null;
            if (compassSensorManager != null && mag != null) {
                if (compassAccuracyListener != null) {
                    compassSensorManager.unregisterListener(compassAccuracyListener);
                }
                lastReportedMagAccuracy = -1;
                compassAccuracyListener = new SensorEventListener() {
                    @Override
                    public void onSensorChanged(SensorEvent event) {
                        if (event != null && event.accuracy != lastReportedMagAccuracy) {
                            lastReportedMagAccuracy = event.accuracy;
                            MainActivity.dispatchCompassAccuracy(event.accuracy);
                        }
                    }

                    @Override
                    public void onAccuracyChanged(Sensor sensor, int accuracy) {
                        if (accuracy != lastReportedMagAccuracy) {
                            lastReportedMagAccuracy = accuracy;
                            MainActivity.dispatchCompassAccuracy(accuracy);
                        }
                    }
                };
                compassSensorManager.registerListener(
                    compassAccuracyListener,
                    mag,
                    SensorManager.SENSOR_DELAY_NORMAL
                );
                ret.put("started", true);
            } else {
                ret.put("started", false);
            }
        } catch (Exception e) {
            ret.put("started", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCompassAccuracyMonitor(PluginCall call) {
        try {
            if (compassSensorManager != null && compassAccuracyListener != null) {
                compassSensorManager.unregisterListener(compassAccuracyListener);
                compassAccuracyListener = null;
            }
        } catch (Exception ignored) {
            // ignore
        }
        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void startActivityTracking(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("active", false);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "activityLocationPermCallback");
            return;
        }
        launchActivityService(ctx, call);
    }

    @PermissionCallback
    private void activityLocationPermCallback(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null && getPermissionState("location") == PermissionState.GRANTED) {
            launchActivityService(ctx, call);
        } else {
            JSObject ret = new JSObject();
            ret.put("active", false);
            ret.put("reason", "denied");
            call.resolve(ret);
        }
    }

    private void launchActivityService(Context ctx, PluginCall call) {
        JSObject ret = new JSObject();
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(
                MoonWalkerWidgetHelper.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            prefs.edit().putBoolean("mw_activity_active", true).apply();
            Intent svc = new Intent(ctx, MoonWalkerActivityService.class);
            svc.putExtra(
                MoonWalkerActivityService.EXTRA_NOTIF_TITLE,
                call.getString("title", "MoonWalker · Actividad en curso")
            );
            svc.putExtra(
                MoonWalkerActivityService.EXTRA_NOTIF_BODY,
                call.getString("body", "Seguimiento lunar y regreso activos")
            );
            svc.putExtra(
                MoonWalkerActivityService.EXTRA_STOP_LABEL,
                call.getString("stopLabel", "Detener")
            );
            ContextCompat.startForegroundService(ctx, svc);
            ret.put("active", true);
        } catch (Exception e) {
            ret.put("active", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void stopActivityTracking(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            try {
                SharedPreferences prefs = ctx.getSharedPreferences(
                    MoonWalkerWidgetHelper.PREFS_NAME,
                    Context.MODE_PRIVATE
                );
                prefs.edit().putBoolean("mw_activity_active", false).apply();
                if (prefs.getBoolean("mw_torch_only_during_activity", false)) {
                    ctx.stopService(new Intent(ctx, MoonWalkerTorchGestureService.class));
                }
                MoonWalkerActivityService.dismissHazardAlert(ctx);
                ctx.stopService(new Intent(ctx, MoonWalkerActivityService.class));
            } catch (Exception ignored) {
                // ignore
            }
        }
        JSObject ret = new JSObject();
        ret.put("active", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void showActivityHazardAlert(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            String title = call.getString("title", "MoonWalker");
            String subtitle = call.getString("subtitle", "");
            String kind = call.getString("kind", "cliff");
            boolean isDanger = Boolean.TRUE.equals(call.getBoolean("isDanger", true));
            Double relBearing = call.getDouble("relBearingDeg", 0.0);
            Double wedgeSpan = call.getDouble("wedgeSpanDeg", 44.0);
            String vibratePattern = call.getString("vibratePattern", isDanger ? "danger" : "light");
            String torchLabel = call.getString("torchLabel", "Linterna");
            String muteLabel = call.getString("muteLabel", "Silenciar");
            MoonWalkerActivityService.showHazardAlert(
                ctx,
                title,
                subtitle,
                kind,
                isDanger,
                relBearing != null ? relBearing.floatValue() : 0f,
                wedgeSpan != null ? wedgeSpan.floatValue() : 44f,
                vibratePattern,
                torchLabel,
                muteLabel
            );
        }
        JSObject ret = new JSObject();
        ret.put("shown", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void dismissActivityHazardAlert(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            MoonWalkerActivityService.dismissHazardAlert(ctx);
        }
        JSObject ret = new JSObject();
        ret.put("dismissed", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void moveAppToBackground(PluginCall call) {
        JSObject ret = new JSObject();
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).moveAppToBackground();
            ret.put("moved", true);
        } else {
            ret.put("moved", false);
        }
        call.resolve(ret);
    }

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
    public void setNightVisionImmersive(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).applyNightVisionImmersive(enabled);
        }
        JSObject ret = new JSObject();
        ret.put("immersive", enabled);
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
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsPermissionCallback");
    }

    @PermissionCallback
    private void notificationsPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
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
    public void syncEphemerisNotification(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
            String title = call.getString("title", "MoonWalker");
            String body = call.getString("body", "");
            String signature = call.getString("signature", "");
            MoonWalkerWidgetHelper.syncEphemerisNotification(ctx, enabled, title, body, signature);
        }
        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncScoreAlertNotification(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
            String title = call.getString("title", "MoonWalker");
            String body = call.getString("body", "");
            String signature = call.getString("signature", "");
            MoonWalkerWidgetHelper.syncScoreAlertNotification(ctx, enabled, title, body, signature);
        }
        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("opened", false);
            call.resolve(ret);
            return;
        }
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", ctx.getPackageName(), null));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            ret.put("opened", true);
        } catch (Exception e) {
            ret.put("opened", false);
        }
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
    public void shareFile(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("shared", false);
            call.resolve(ret);
            return;
        }

        String rawName = call.getString("fileName", "moonwalker_route.gpx");
        String content = call.getString("content", "");
        String mimeType = call.getString("mimeType", "application/gpx+xml");
        String title = call.getString("title", rawName);
        String text = call.getString("text", "");
        if (content == null || content.trim().isEmpty()) {
            ret.put("shared", false);
            call.resolve(ret);
            return;
        }

        String safeName = (rawName != null ? rawName : "moonwalker_route.gpx")
            .replaceAll("[^a-zA-Z0-9._-]", "_");
        if (safeName.isEmpty()) safeName = "moonwalker_route.gpx";

        try {
            File outFile = new File(ctx.getCacheDir(), safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
            }
            Uri contentUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                outFile
            );
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType != null && !mimeType.isEmpty() ? mimeType : "application/gpx+xml");
            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            if (text != null && !text.isEmpty()) {
                shareIntent.putExtra(Intent.EXTRA_TEXT, text);
            }
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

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
    public void openCalendarEvent(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("opened", false);
            call.resolve(ret);
            return;
        }

        String title = call.getString("title", "MoonWalker");
        String description = call.getString("description", "");
        String location = call.getString("location", "");
        String chooserTitle = call.getString("chooserTitle", title);
        Double startD = call.getDouble("startUtcMs");
        Double endD = call.getDouble("endUtcMs");
        long startMs = startD != null ? startD.longValue() : System.currentTimeMillis();
        long endMs = endD != null ? endD.longValue() : (startMs + 2L * 60L * 60L * 1000L);

        try {
            Intent insertIntent = new Intent(Intent.ACTION_INSERT)
                .setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, startMs)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, endMs)
                .putExtra(CalendarContract.Events.TITLE, title)
                .putExtra(CalendarContract.Events.DESCRIPTION, description)
                .putExtra(CalendarContract.Events.EVENT_LOCATION, location);

            Intent chooser = Intent.createChooser(insertIntent, chooserTitle);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(chooser);
            ret.put("opened", true);
        } catch (Exception e) {
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    /**
     * Escribe un archivo .ics en caché y lo abre con FileProvider (text/calendar) para que
     * Android ofrezca importarlo directamente en la app de calendario del usuario (Google Calendar,
     * Samsung Calendar, Outlook, etc.) sin depender de descargas blob: ignoradas por WebView.
     */
    @PluginMethod
    public void openIcsFile(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("opened", false);
            call.resolve(ret);
            return;
        }

        String rawName = call.getString("fileName", "moonwalker-calendar.ics");
        String icsContent = call.getString("icsContent", "");
        String chooserTitle = call.getString("chooserTitle", "MoonWalker");
        if (icsContent == null || icsContent.trim().isEmpty()) {
            ret.put("opened", false);
            call.resolve(ret);
            return;
        }

        String safeName = (rawName != null ? rawName : "moonwalker-calendar.ics")
            .replaceAll("[^a-zA-Z0-9._-]", "-");
        if (!safeName.toLowerCase(Locale.US).endsWith(".ics")) {
            safeName = safeName + ".ics";
        }

        try {
            File outFile = new File(ctx.getCacheDir(), safeName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(icsContent.getBytes(StandardCharsets.UTF_8));
            }
            Uri contentUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                outFile
            );

            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
            viewIntent.setDataAndType(contentUri, "text/calendar");
            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

            if (viewIntent.resolveActivity(ctx.getPackageManager()) != null) {
                Intent chooser = Intent.createChooser(viewIntent, chooserTitle);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(chooser);
            } else {
                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.setType("text/calendar");
                sendIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, chooserTitle);
                sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(sendIntent, chooserTitle);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(chooser);
            }

            ret.put("opened", true);
        } catch (Exception e) {
            ret.put("opened", false);
        }
        call.resolve(ret);
    }

    /**
     * Programa uno o varios avisos locales nativos (día anterior + mismo día) con AlarmManager
     * sin requerir SCHEDULE_EXACT_ALARM, garantizando que los recordatorios del modal de calendario
     * suenen en Android aunque Intent.ACTION_INSERT no soporte alarmas personalizadas.
     */
    @PluginMethod
    public void scheduleWalkReminders(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("scheduled", 0);
            call.resolve(ret);
            return;
        }

        AlarmManager alarmManager = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            ret.put("scheduled", 0);
            call.resolve(ret);
            return;
        }

        JSArray reminders = call.getArray("reminders");
        if (reminders == null || reminders.length() == 0) {
            ret.put("scheduled", 0);
            call.resolve(ret);
            return;
        }

        int scheduled = 0;
        long nowMs = System.currentTimeMillis();
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        for (int i = 0; i < reminders.length(); i++) {
            try {
                JSONObject item = reminders.getJSONObject(i);
                long triggerAtMs = item.optLong("triggerAtUtcMs", 0L);
                if (triggerAtMs <= nowMs + 15_000L) continue;

                String title = item.optString("title", "MoonWalker");
                String body = item.optString("body", "");
                int reqCode = 4200 + (((title + "|" + triggerAtMs).hashCode() & 0x7fffffff) % 50000);

                Intent intent = new Intent(ctx, MoonWalkerWalkReminderReceiver.class);
                intent.putExtra(MoonWalkerWalkReminderReceiver.EXTRA_TITLE, title);
                intent.putExtra(MoonWalkerWalkReminderReceiver.EXTRA_BODY, body);
                intent.putExtra(MoonWalkerWalkReminderReceiver.EXTRA_NOTIF_ID, reqCode);

                PendingIntent pi = PendingIntent.getBroadcast(ctx, reqCode, intent, piFlags);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
                scheduled += 1;
            } catch (Exception ignored) {
                // Ignorar elementos malformados sin abortar el resto
            }
        }

        ret.put("scheduled", scheduled);
        call.resolve(ret);
    }

    @PluginMethod
    public void setTorchGestureEnabled(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        int brightness = call.getInt("brightnessPercent", 100);
        Boolean onlyDuringOpt = call.getBoolean("onlyDuringActivity");
        Boolean activityActiveOpt = call.getBoolean("activityActive");
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("active", false);
            ret.put("maxStrengthLevel", 1);
            call.resolve(ret);
            return;
        }
        MoonWalkerTorchGestureService.setTorchBrightness(ctx, brightness);
        SharedPreferences prefs = ctx.getSharedPreferences(
            MoonWalkerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        SharedPreferences.Editor editor = prefs.edit();
        if (onlyDuringOpt != null) {
            editor.putBoolean("mw_torch_only_during_activity", Boolean.TRUE.equals(onlyDuringOpt));
        }
        if (activityActiveOpt != null) {
            editor.putBoolean("mw_activity_active", Boolean.TRUE.equals(activityActiveOpt));
        }
        if (enabled) {
            editor.putBoolean(MoonWalkerTorchTileService.PREF_KEY_TORCH_PRO_UNLOCKED, true);
        }
        editor.apply();
        boolean onlyDuring = prefs.getBoolean("mw_torch_only_during_activity", false);
        boolean actActive = prefs.getBoolean("mw_activity_active", false);
        boolean effectiveEnabled = enabled && (!onlyDuring || actActive);
        Intent serviceIntent = new Intent(ctx, MoonWalkerTorchGestureService.class);
        try {
            if (effectiveEnabled) {
                ContextCompat.startForegroundService(ctx, serviceIntent);
            } else {
                ctx.stopService(serviceIntent);
            }
            ret.put("active", effectiveEnabled);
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

    @PluginMethod
    public void getCurrentLocation(PluginCall call) {
        if (getContext() == null) {
            resolveLocationError(call, "unavailable");
            return;
        }
        if (hasAnyLocationPermission()) {
            fetchNativeLocation(call);
            return;
        }
        requestPermissionForAlias("location", call, "locationPermsCallback");
    }

    @PermissionCallback
    private void locationPermsCallback(PluginCall call) {
        if (hasAnyLocationPermission()) {
            fetchNativeLocation(call);
        } else {
            resolveLocationError(call, "denied");
        }
    }

    private boolean hasAnyLocationPermission() {
        Context ctx = getContext();
        if (ctx == null) return false;
        boolean coarse =
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED;
        boolean fine =
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED;
        return coarse || fine || getPermissionState("location") == PermissionState.GRANTED;
    }

    @SuppressLint("MissingPermission")
    private void fetchNativeLocation(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            resolveLocationError(call, "unavailable");
            return;
        }
        LocationManager lm = (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) {
            resolveLocationError(call, "unavailable");
            return;
        }

        List<String> providers = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            providers.add(LocationManager.FUSED_PROVIDER);
        }
        providers.add(LocationManager.NETWORK_PROVIDER);
        providers.add(LocationManager.GPS_PROVIDER);

        Location bestLast = null;
        long nowMs = System.currentTimeMillis();
        for (String provider : providers) {
            try {
                if (!lm.isProviderEnabled(provider)) continue;
                Location loc = lm.getLastKnownLocation(provider);
                if (loc != null) {
                    if (bestLast == null || loc.getTime() > bestLast.getTime()) {
                        bestLast = loc;
                    }
                }
            } catch (Exception ignored) {
                // Provider unavailable on device
            }
        }

        // Si existe una ubicación reciente (< 20 min), responder al instante con ciudad real
        if (bestLast != null && (nowMs - bestLast.getTime()) < 20 * 60 * 1000L) {
            resolveLocationWithGeocode(ctx, call, bestLast);
            return;
        }

        String activeProvider = null;
        for (String provider : providers) {
            try {
                if (lm.isProviderEnabled(provider)) {
                    activeProvider = provider;
                    break;
                }
            } catch (Exception ignored) {
                // ignore
            }
        }

        if (activeProvider == null) {
            if (bestLast != null) {
                resolveLocationWithGeocode(ctx, call, bestLast);
            } else {
                resolveLocationError(call, "unavailable");
            }
            return;
        }

        final AtomicBoolean completed = new AtomicBoolean(false);
        final Location fallbackLast = bestLast;
        final Handler mainHandler = new Handler(Looper.getMainLooper());

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            final CancellationSignal cancelSignal = new CancellationSignal();
            mainHandler.postDelayed(() -> {
                if (completed.compareAndSet(false, true)) {
                    cancelSignal.cancel();
                    if (fallbackLast != null) {
                        resolveLocationWithGeocode(ctx, call, fallbackLast);
                    } else {
                        resolveLocationError(call, "timeout");
                    }
                }
            }, 5500L);

            try {
                lm.getCurrentLocation(
                    activeProvider,
                    cancelSignal,
                    ContextCompat.getMainExecutor(ctx),
                    location -> {
                        if (completed.compareAndSet(false, true)) {
                            if (location != null) {
                                resolveLocationWithGeocode(ctx, call, location);
                            } else if (fallbackLast != null) {
                                resolveLocationWithGeocode(ctx, call, fallbackLast);
                            } else {
                                resolveLocationError(call, "unavailable");
                            }
                        }
                    }
                );
            } catch (Exception e) {
                if (completed.compareAndSet(false, true)) {
                    if (fallbackLast != null) {
                        resolveLocationWithGeocode(ctx, call, fallbackLast);
                    } else {
                        resolveLocationError(call, "unavailable");
                    }
                }
            }
            return;
        }

        final LocationListener listener = new LocationListener() {
            @Override
            public void onLocationChanged(Location location) {
                if (completed.compareAndSet(false, true)) {
                    try {
                        lm.removeUpdates(this);
                    } catch (Exception ignored) {}
                    resolveLocationWithGeocode(ctx, call, location);
                }
            }

            @Override
            public void onStatusChanged(String provider, int status, Bundle extras) {}

            @Override
            public void onProviderEnabled(String provider) {}

            @Override
            public void onProviderDisabled(String provider) {}
        };

        mainHandler.postDelayed(() -> {
            if (completed.compareAndSet(false, true)) {
                try {
                    lm.removeUpdates(listener);
                } catch (Exception ignored) {}
                if (fallbackLast != null) {
                    resolveLocationWithGeocode(ctx, call, fallbackLast);
                } else {
                    resolveLocationError(call, "timeout");
                }
            }
        }, 5500L);

        try {
            lm.requestSingleUpdate(activeProvider, listener, Looper.getMainLooper());
        } catch (Exception e) {
            if (completed.compareAndSet(false, true)) {
                if (fallbackLast != null) {
                    resolveLocationWithGeocode(ctx, call, fallbackLast);
                } else {
                    resolveLocationError(call, "unavailable");
                }
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void resolveLocationWithGeocode(Context ctx, PluginCall call, Location location) {
        final double lat = location.getLatitude();
        final double lon = location.getLongitude();
        new Thread(() -> {
            String city = "";
            String region = "";
            try {
                if (Geocoder.isPresent()) {
                    Geocoder geocoder = new Geocoder(ctx, Locale.getDefault());
                    List<Address> list = geocoder.getFromLocation(lat, lon, 1);
                    if (list != null && !list.isEmpty()) {
                        Address addr = list.get(0);
                        String locality = addr.getLocality();
                        if (locality == null || locality.isEmpty()) {
                            locality = addr.getSubAdminArea();
                        }
                        if (locality == null || locality.isEmpty()) {
                            locality = addr.getAdminArea();
                        }
                        if (locality != null) city = locality.trim();

                        String admin = addr.getAdminArea();
                        String cc = addr.getCountryCode();
                        StringBuilder reg = new StringBuilder();
                        if (admin != null && !admin.isEmpty() && !admin.equalsIgnoreCase(city)) {
                            reg.append(admin.trim());
                        }
                        if (cc != null && !cc.isEmpty()) {
                            if (reg.length() > 0) reg.append(", ");
                            reg.append(cc.trim().toUpperCase(Locale.US));
                        }
                        region = reg.toString();
                    }
                }
            } catch (Exception ignored) {
                // Geocoder opcional: devolver siempre las coordenadas válidas
            }

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("latitude", lat);
            ret.put("longitude", lon);
            if (!city.isEmpty()) ret.put("city", city);
            if (!region.isEmpty()) ret.put("region", region);
            call.resolve(ret);
        }).start();
    }

    private void resolveLocationError(PluginCall call, String reason) {
        JSObject ret = new JSObject();
        ret.put("ok", false);
        ret.put("reason", reason);
        call.resolve(ret);
    }
}
