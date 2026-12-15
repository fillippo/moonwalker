package com.alvarvaillo.moonwalker;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

/**
 * Dispara los recordatorios nativos (día anterior y mismo día) programados desde el modal
 * "Guardar en calendario" para que ambos avisos funcionen con fiabilidad en Android,
 * donde Intent.ACTION_INSERT de CalendarContract no admite recordatorios personalizados.
 */
public class MoonWalkerWalkReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL_ID = "moonwalker_walk_reminders";
    public static final String EXTRA_TITLE = "mw_reminder_title";
    public static final String EXTRA_BODY = "mw_reminder_body";
    public static final String EXTRA_NOTIF_ID = "mw_reminder_notif_id";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }

        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        int notifId = intent.getIntExtra(EXTRA_NOTIF_ID, 4200);
        if (title == null || title.trim().isEmpty()) {
            title = "MoonWalker";
        }
        if (body == null) {
            body = "";
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager sysNm = context.getSystemService(NotificationManager.class);
            if (sysNm != null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "MoonWalker Walk Reminders",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Scheduled reminders for planned lunar walks");
                channel.setShowBadge(true);
                sysNm.createNotificationChannel(channel);
            }
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(context, notifId, launchIntent, piFlags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(contentIntent);

        try {
            NotificationManagerCompat.from(context).notify(notifId, builder.build());
        } catch (SecurityException ignored) {
            // Permiso denegado por el usuario
        }
    }
}
