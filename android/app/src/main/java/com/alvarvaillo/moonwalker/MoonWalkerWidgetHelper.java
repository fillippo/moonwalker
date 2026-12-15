package com.alvarvaillo.moonwalker;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

public final class MoonWalkerWidgetHelper {

    public static final String PREFS_NAME = "moonwalker_widget_prefs";
    public static final String KEY_LINE1 = "line1";
    public static final String KEY_LINE2 = "line2";
    public static final String KEY_LOCATION = "location";
    public static final String KEY_MOON_EMOJI = "moon_emoji";
    public static final String KEY_WINDOW_RANGE = "window_range";
    public static final String KEY_RISE_SET = "rise_set";
    public static final String KEY_SCORE = "score";
    public static final String KEY_PERSISTENT_ENABLED = "persistent_enabled";

    private static final String CHANNEL_ID = "moonwalker_live_bar";
    private static final int NOTIFICATION_ID = 4107;
    private static final String EPHEMERIS_CHANNEL_ID = "moonwalker_ephemeris";
    private static final int EPHEMERIS_NOTIFICATION_ID = 4109;
    public static final String KEY_LAST_EPHEMERIS_SIG = "last_ephemeris_sig";
    private static final String SCORE_ALERT_CHANNEL_ID = "moonwalker_score_alerts";
    private static final int SCORE_ALERT_NOTIFICATION_ID = 4110;
    public static final String KEY_LAST_SCORE_ALERT_SIG = "last_score_alert_sig";

    private MoonWalkerWidgetHelper() {}

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;

        ComponentName compactComp = new ComponentName(context, MoonWalkerCompactWidgetProvider.class);
        int[] compactIds = manager.getAppWidgetIds(compactComp);
        if (compactIds != null && compactIds.length > 0) {
            for (int id : compactIds) {
                updateCompactWidget(context, manager, id);
            }
        }

        ComponentName cardComp = new ComponentName(context, MoonWalkerCardWidgetProvider.class);
        int[] cardIds = manager.getAppWidgetIds(cardComp);
        if (cardIds != null && cardIds.length > 0) {
            for (int id : cardIds) {
                updateCardWidget(context, manager, id);
            }
        }
    }

    public static void updateCompactWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String line1 = prefs.getString(KEY_LINE1, "MoonWalker · Abre la app para sincronizar");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_moonwalker_compact);
        views.setTextViewText(R.id.mw_compact_line, line1);
        views.setOnClickPendingIntent(R.id.mw_compact_root, buildLaunchPendingIntent(context));

        manager.updateAppWidget(widgetId, views);
    }

    public static void updateCardWidget(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String location = prefs.getString(KEY_LOCATION, "MoonWalker");
        String moonEmoji = prefs.getString(KEY_MOON_EMOJI, "\uD83C\uDF15");
        String windowRange = prefs.getString(KEY_WINDOW_RANGE, "--:--");
        String riseSet = prefs.getString(KEY_RISE_SET, "");
        int score = prefs.getInt(KEY_SCORE, 0);

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_moonwalker_card);
        views.setTextViewText(R.id.mw_card_location, location);
        views.setTextViewText(R.id.mw_card_emoji, moonEmoji);
        views.setTextViewText(R.id.mw_card_score, score + "/100");
        views.setTextViewText(R.id.mw_card_window, windowRange);
        views.setTextViewText(R.id.mw_card_riseset, riseSet);
        views.setOnClickPendingIntent(R.id.mw_card_root, buildLaunchPendingIntent(context));

        manager.updateAppWidget(widgetId, views);
    }

    public static void syncPersistentNotification(Context context, boolean enabled) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(context);
        if (!enabled) {
            nm.cancel(NOTIFICATION_ID);
            return;
        }

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager sysNm = context.getSystemService(NotificationManager.class);
            if (sysNm != null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "MoonWalker Live Bar",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("Persistent 1-line lunar night summary");
                channel.setShowBadge(false);
                channel.enableVibration(false);
                channel.setSound(null, null);
                sysNm.createNotificationChannel(channel);
            }
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String line1 = prefs.getString(KEY_LINE1, "MoonWalker");
        String line2 = prefs.getString(KEY_LINE2, "");
        String emoji = prefs.getString(KEY_MOON_EMOJI, "\uD83C\uDF15");
        String windowRange = prefs.getString(KEY_WINDOW_RANGE, "--:--");
        String riseSet = prefs.getString(KEY_RISE_SET, "");
        int score = prefs.getInt(KEY_SCORE, 0);

        String riseText = "\u2191 --:--";
        String setText = "\u2193 --:--";
        if (riseSet != null && riseSet.contains("\u2193")) {
            int idx = riseSet.indexOf("\u2193");
            riseText = riseSet.substring(0, idx).trim();
            setText = riseSet.substring(idx).trim();
        } else if (riseSet != null && !riseSet.isEmpty()) {
            riseText = riseSet;
        }

        RemoteViews customBar = new RemoteViews(
            context.getPackageName(),
            R.layout.notification_moonwalker_bar
        );
        customBar.setTextViewText(R.id.mw_notif_emoji, emoji);
        customBar.setTextViewText(R.id.mw_notif_score, score + "/100");
        customBar.setTextViewText(R.id.mw_notif_window, windowRange);
        customBar.setTextViewText(R.id.mw_notif_meta, line2.isEmpty() ? line1 : line2);
        customBar.setTextViewText(R.id.mw_notif_rise, riseText);
        customBar.setTextViewText(R.id.mw_notif_set, setText);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(line1)
            .setContentText(line2)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(customBar)
            .setCustomBigContentView(customBar)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(buildLaunchPendingIntent(context));

        try {
            nm.notify(NOTIFICATION_ID, builder.build());
        } catch (SecurityException ignored) {
            // Permiso denegado por el usuario
        }
    }

    /**
     * Muestra o cancela una notificación silenciosa con las efemérides astronómicas de HOY y/o MAÑANA.
     * Deduplica mediante `signature` para no repetir avisos idénticos al reabrir la app el mismo día.
     */
    public static void syncEphemerisNotification(
        Context context,
        boolean enabled,
        String title,
        String body,
        String signature
    ) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(context);
        if (!enabled || body == null || body.trim().isEmpty()) {
            nm.cancel(EPHEMERIS_NOTIFICATION_ID);
            return;
        }

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String prevSig = prefs.getString(KEY_LAST_EPHEMERIS_SIG, "");
        if (signature != null && !signature.isEmpty() && signature.equals(prevSig)) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager sysNm = context.getSystemService(NotificationManager.class);
            if (sysNm != null) {
                NotificationChannel channel = new NotificationChannel(
                    EPHEMERIS_CHANNEL_ID,
                    "MoonWalker Ephemerides",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                channel.setDescription("Daily notifications for today and tomorrow celestial events");
                channel.setShowBadge(false);
                channel.enableVibration(false);
                channel.setSound(null, null);
                sysNm.createNotificationChannel(channel);
            }
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, EPHEMERIS_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(title != null && !title.isEmpty() ? title : "MoonWalker")
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(buildLaunchPendingIntent(context));

        try {
            nm.notify(EPHEMERIS_NOTIFICATION_ID, builder.build());
            if (signature != null && !signature.isEmpty()) {
                prefs.edit().putString(KEY_LAST_EPHEMERIS_SIG, signature).apply();
            }
        } catch (SecurityException ignored) {
            // Permiso denegado por el usuario
        }
    }

    /**
     * Muestra o cancela la alerta Pro cuando la noche de hoy/mañana alcanza el umbral de Score
     * configurado en Ajustes. Deduplica por firma diaria para no repetir avisos idénticos.
     */
    public static void syncScoreAlertNotification(
        Context context,
        boolean enabled,
        String title,
        String body,
        String signature
    ) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(context);
        if (!enabled || body == null || body.trim().isEmpty()) {
            nm.cancel(SCORE_ALERT_NOTIFICATION_ID);
            return;
        }

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String prevSig = prefs.getString(KEY_LAST_SCORE_ALERT_SIG, "");
        if (signature != null && !signature.isEmpty() && signature.equals(prevSig)) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager sysNm = context.getSystemService(NotificationManager.class);
            if (sysNm != null) {
                NotificationChannel channel = new NotificationChannel(
                    SCORE_ALERT_CHANNEL_ID,
                    "MoonWalker Magic Night Alerts",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                channel.setDescription("Alerts when lunar walking score reaches your chosen threshold");
                channel.setShowBadge(true);
                sysNm.createNotificationChannel(channel);
            }
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, SCORE_ALERT_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(title != null && !title.isEmpty() ? title : "MoonWalker")
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(buildLaunchPendingIntent(context));

        try {
            nm.notify(SCORE_ALERT_NOTIFICATION_ID, builder.build());
            if (signature != null && !signature.isEmpty()) {
                prefs.edit().putString(KEY_LAST_SCORE_ALERT_SIG, signature).apply();
            }
        } catch (SecurityException ignored) {
            // Permiso denegado por el usuario
        }
    }

    private static PendingIntent buildLaunchPendingIntent(Context context) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, 0, intent, flags);
    }
}
