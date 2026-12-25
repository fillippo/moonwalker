package com.alvarvaillo.moonwalker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import java.util.ArrayList;
import java.util.List;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

/**
 * Servicio ligero en primer plano (type="location", sin ACCESS_BACKGROUND_LOCATION):
 * Mantiene lecturas GPS suaves (cada ~5 s / 10 m) durante "Iniciar actividad" para grabar
 * migas de pan y evaluar el radar de apoyo con la pantalla apagada o con otra app de tracking
 * (Wikiloc, Strava, Komoot) en primer plano. Se detiene automáticamente tras 8 horas.
 */
public class MoonWalkerActivityService extends Service implements LocationListener {

    private static final String LIVE_CHANNEL_ID = "moonwalker_activity_live";
    private static final int LIVE_NOTIFICATION_ID = 4120;
    private static final String ALERT_CHANNEL_ID = "moonwalker_activity_alert";
    private static final int ALERT_NOTIFICATION_ID = 4121;

    public static final String ACTION_STOP = "com.alvarvaillo.moonwalker.ACTION_STOP_ACTIVITY";
    public static final String ACTION_TOGGLE_TORCH = "com.alvarvaillo.moonwalker.ACTION_ACTIVITY_TORCH";
    public static final String ACTION_MUTE_ALERT = "com.alvarvaillo.moonwalker.ACTION_ACTIVITY_MUTE";
    public static final String EXTRA_MUTE_KIND = "mw_mute_kind";
    public static final String EXTRA_NOTIF_TITLE = "mw_act_title";
    public static final String EXTRA_NOTIF_BODY = "mw_act_body";
    public static final String EXTRA_STOP_LABEL = "mw_act_stop_label";

    /** Auto-apagado de seguridad tras 8 horas para evitar drenaje si el usuario olvida finalizar */
    private static final long MAX_ACTIVITY_DURATION_MS = 8L * 60L * 60L * 1000L;
    private static final int MAX_BUFFERED_GPS_FIXES = 240;
    private static final List<String> pendingGpsJsonQueue = new ArrayList<>();
    private static volatile long lastGpsFixAtMs = 0L;

    private LocationManager locationManager;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private static volatile boolean running = false;
    private String notifTitle = "MoonWalker · Actividad en curso";
    private String notifBody = "Seguimiento lunar y regreso activos";
    private String stopLabel = "Detener";

    private final Runnable autoStopTask = new Runnable() {
        @Override
        public void run() {
            stopSelf();
        }
    };

    public static boolean isRunning() {
        return running;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        locationManager = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                dismissHazardAlert(this);
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_TOGGLE_TORCH.equals(action)) {
                MoonWalkerTorchGestureService.toggleTorchOnce(
                    this,
                    MoonWalkerTorchGestureService.getTorchBrightnessPercent()
                );
                return START_STICKY;
            }
            if (ACTION_MUTE_ALERT.equals(action)) {
                String kind = intent.getStringExtra(EXTRA_MUTE_KIND);
                dismissHazardAlert(this);
                MainActivity.dispatchActivityMuteAlert(kind != null ? kind : "all");
                return START_STICKY;
            }
            String t = intent.getStringExtra(EXTRA_NOTIF_TITLE);
            String b = intent.getStringExtra(EXTRA_NOTIF_BODY);
            String s = intent.getStringExtra(EXTRA_STOP_LABEL);
            if (t != null && !t.isEmpty()) notifTitle = t;
            if (b != null && !b.isEmpty()) notifBody = b;
            if (s != null && !s.isEmpty()) stopLabel = s;
        }

        Notification notif = buildOngoingNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    LIVE_NOTIFICATION_ID,
                    notif,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
                );
            } else {
                startForeground(LIVE_NOTIFICATION_ID, notif);
            }
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }

        running = true;
        startLocationUpdatesSafe();
        mainHandler.removeCallbacks(autoStopTask);
        mainHandler.postDelayed(autoStopTask, MAX_ACTIVITY_DURATION_MS);
        return START_STICKY;
    }

    @SuppressLint("MissingPermission")
    private void startLocationUpdatesSafe() {
        if (locationManager == null) return;
        boolean fine =
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED;
        boolean coarse =
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED;
        if (!fine && !coarse) return;

        try {
            locationManager.removeUpdates(this);
        } catch (Exception ignored) {
            // ignore
        }

        try {
            if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    5_000L,
                    8f,
                    this,
                    Looper.getMainLooper()
                );
            }
        } catch (Exception ignored) {
            // ignore
        }

        try {
            if (locationManager.isProviderEnabled(LocationManager.PASSIVE_PROVIDER)) {
                locationManager.requestLocationUpdates(
                    LocationManager.PASSIVE_PROVIDER,
                    4_000L,
                    5f,
                    this,
                    Looper.getMainLooper()
                );
            }
        } catch (Exception ignored) {
            // ignore
        }

        try {
            if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                locationManager.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER,
                    12_000L,
                    25f,
                    this,
                    Looper.getMainLooper()
                );
            }
        } catch (Exception ignored) {
            // ignore
        }

        // Emitir última lectura conocida si es reciente (< 3 min) para respuesta inmediata
        try {
            Location last = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if (last == null) {
                last = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            }
            if (last != null && (System.currentTimeMillis() - last.getTime()) < 180_000L) {
                onLocationChanged(last);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void enqueuePendingGpsJson(String json) {
        synchronized (pendingGpsJsonQueue) {
            if (pendingGpsJsonQueue.size() >= MAX_BUFFERED_GPS_FIXES) {
                pendingGpsJsonQueue.remove(0);
            }
            pendingGpsJsonQueue.add(json);
        }
    }

    public static List<String> drainPendingGpsJson() {
        synchronized (pendingGpsJsonQueue) {
            if (pendingGpsJsonQueue.isEmpty()) {
                return new ArrayList<>();
            }
            List<String> copy = new ArrayList<>(pendingGpsJsonQueue);
            pendingGpsJsonQueue.clear();
            return copy;
        }
    }

    @Override
    public void onLocationChanged(@NonNull Location location) {
        long nowMs = System.currentTimeMillis();
        String provider = location.getProvider();
        float acc = location.hasAccuracy() ? location.getAccuracy() : 25f;
        // Evita saltos de red/Wi-Fi imprecisos mientras el chip GPS está activo y entregando posiciones recientes
        if (LocationManager.NETWORK_PROVIDER.equals(provider) && (acc > 45f || (nowMs - lastGpsFixAtMs) < 25_000L)) {
            return;
        }
        if (LocationManager.GPS_PROVIDER.equals(provider)) {
            lastGpsFixAtMs = nowMs;
        }
        MainActivity.dispatchActivityGps(
            location.getLatitude(),
            location.getLongitude(),
            acc,
            location.hasAltitude(),
            location.getAltitude(),
            location.hasBearing(),
            location.getBearing(),
            location.hasSpeed(),
            location.getSpeed(),
            location.getTime() > 0 ? location.getTime() : nowMs
        );
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onStatusChanged(String provider, int status, Bundle extras) {
        // Requerido en APIs anteriores
    }

    @Override
    public void onProviderEnabled(@NonNull String provider) {
        // No requerido
    }

    @Override
    public void onProviderDisabled(@NonNull String provider) {
        // No requerido
    }

    @Override
    public void onDestroy() {
        mainHandler.removeCallbacks(autoStopTask);
        if (locationManager != null) {
            try {
                locationManager.removeUpdates(this);
            } catch (Exception ignored) {
                // ignore
            }
        }
        dismissHazardAlert(this);
        try {
            SharedPreferences prefs = getSharedPreferences(
                MoonWalkerWidgetHelper.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            prefs.edit().putBoolean("mw_activity_active", false).apply();
            if (prefs.getBoolean("mw_torch_only_during_activity", false)) {
                stopService(new Intent(this, MoonWalkerTorchGestureService.class));
            }
        } catch (Exception ignored) {
            // ignore
        }
        running = false;
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification buildOngoingNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                NotificationChannel channel = new NotificationChannel(
                    LIVE_CHANNEL_ID,
                    "MoonWalker Active Walk",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("Ongoing nocturnal activity and breadcrumb return");
                channel.setShowBadge(false);
                channel.enableVibration(false);
                channel.setSound(null, null);
                nm.createNotificationChannel(channel);
            }
        }

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openIntent.putExtra(MainActivity.EXTRA_OPEN_ACTIVITY_RADAR, true);
        PendingIntent openPi = PendingIntent.getActivity(this, 4120, openIntent, piFlags);

        Intent stopIntent = new Intent(this, MoonWalkerActivityService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 4122, stopIntent, piFlags);

        return new NotificationCompat.Builder(this, LIVE_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(notifTitle)
            .setContentText(notifBody)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(openPi)
            .addAction(0, stopLabel, stopPi)
            .build();
    }

    /**
     * Lanza una notificación emergente superior (Heads-Up) encima de cualquier app de tracking
     * (Wikiloc, Strava...) con el mini-radar del "quesito" dibujado dinámicamente en Bitmap,
     * vibración diferenciada y botones rápidos de Linterna / Silenciar. Al tocarla abre el radar.
     */
    public static void showHazardAlert(
        Context ctx,
        String title,
        String subtitle,
        String kind,
        boolean isDanger,
        float relBearingDeg,
        float wedgeSpanDeg,
        String vibratePattern,
        String torchLabel,
        String muteLabel
    ) {
        if (ctx == null) return;
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager sysNm = ctx.getSystemService(NotificationManager.class);
            if (sysNm != null) {
                NotificationChannel channel = new NotificationChannel(
                    ALERT_CHANNEL_ID,
                    "MoonWalker Environment Alerts",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Proximity heads-up alerts during nocturnal activity");
                channel.setShowBadge(true);
                channel.enableVibration(false); // Vibración controlada con patrones diferenciados
                sysNm.createNotificationChannel(channel);
            }
        }

        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        Intent openRadarIntent = new Intent(ctx, MainActivity.class);
        openRadarIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openRadarIntent.putExtra(MainActivity.EXTRA_OPEN_ACTIVITY_RADAR, true);
        PendingIntent openPi = PendingIntent.getActivity(ctx, 4125, openRadarIntent, piFlags);

        Intent torchIntent = new Intent(ctx, MoonWalkerActivityService.class);
        torchIntent.setAction(ACTION_TOGGLE_TORCH);
        PendingIntent torchPi = PendingIntent.getService(ctx, 4126, torchIntent, piFlags);

        Intent muteIntent = new Intent(ctx, MoonWalkerActivityService.class);
        muteIntent.setAction(ACTION_MUTE_ALERT);
        muteIntent.putExtra(EXTRA_MUTE_KIND, kind != null ? kind : "all");
        PendingIntent mutePi = PendingIntent.getService(ctx, 4127, muteIntent, piFlags);

        Bitmap miniRadar = renderMiniWedgeBitmap(relBearingDeg, wedgeSpanDeg, isDanger);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, ALERT_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setLargeIcon(miniRadar)
            .setContentTitle(title != null && !title.isEmpty() ? title : "MoonWalker")
            .setContentText(subtitle != null ? subtitle : "")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(openPi)
            .addAction(0, torchLabel != null && !torchLabel.isEmpty() ? torchLabel : "Linterna", torchPi)
            .addAction(0, muteLabel != null && !muteLabel.isEmpty() ? muteLabel : "Silenciar", mutePi);

        try {
            NotificationManagerCompat.from(ctx).notify(ALERT_NOTIFICATION_ID, builder.build());
            triggerDifferentiatedVibration(ctx, vibratePattern);
        } catch (SecurityException ignored) {
            // Permiso denegado
        }
    }

    public static void dismissHazardAlert(Context ctx) {
        if (ctx == null) return;
        try {
            NotificationManagerCompat.from(ctx).cancel(ALERT_NOTIFICATION_ID);
        } catch (Exception ignored) {
            // ignore
        }
    }

    private static Bitmap renderMiniWedgeBitmap(float relBearingDeg, float wedgeSpanDeg, boolean isDanger) {
        int size = 128;
        float cx = size / 2f;
        float cy = size / 2f;
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);

        // Fondo oscuro circular
        Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        bgPaint.setColor(Color.parseColor("#091124"));
        canvas.drawCircle(cx, cy, 58f, bgPaint);

        // Anillo exterior sutil
        Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        ringPaint.setStyle(Paint.Style.STROKE);
        ringPaint.setStrokeWidth(3f);
        ringPaint.setColor(Color.argb(65, 255, 255, 255));
        canvas.drawCircle(cx, cy, 56f, ringPaint);

        // Quesito orientado (Android drawArc: 0° = 3 en punto -> restamos 90°)
        float clampedSpan = Math.max(24f, Math.min(92f, wedgeSpanDeg));
        float startAngle = relBearingDeg - 90f - (clampedSpan / 2f);
        Paint wedgePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        wedgePaint.setStyle(Paint.Style.FILL);
        wedgePaint.setColor(isDanger ? Color.argb(215, 239, 68, 68) : Color.argb(205, 245, 158, 11));
        RectF outerRect = new RectF(cx - 54f, cy - 54f, cx + 54f, cy + 54f);
        canvas.drawArc(outerRect, startAngle, clampedSpan, true, wedgePaint);

        // Centro oscuro para efecto de anillo limpio
        Paint innerPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        innerPaint.setColor(Color.parseColor("#0D172F"));
        canvas.drawCircle(cx, cy, 22f, innerPaint);

        // Punto usuario en el centro
        Paint dotPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        dotPaint.setColor(Color.WHITE);
        canvas.drawCircle(cx, cy, 6f, dotPaint);

        // Triángulo dorado arriba (tu frente)
        Paint topPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        topPaint.setColor(Color.parseColor("#F7D26A"));
        Path tri = new Path();
        tri.moveTo(cx, 8f);
        tri.lineTo(cx - 8f, 20f);
        tri.lineTo(cx + 8f, 20f);
        tri.close();
        canvas.drawPath(tri, topPaint);

        return bmp;
    }

    private static void triggerDifferentiatedVibration(Context ctx, @Nullable String pattern) {
        try {
            Vibrator vibrator = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            long[] timings;
            if ("danger".equals(pattern)) {
                // 3 pulsos rápidos firmes (peligro físico / barranco / carretera)
                timings = new long[] { 0, 110, 75, 110, 75, 150 };
            } else if ("terrain".equals(pattern)) {
                // 1 largo + 1 corto (desvío .gpx / terreno)
                timings = new long[] { 0, 180, 90, 90 };
            } else {
                // 2 pulsos cortos suaves (bosque / luz)
                timings = new long[] { 0, 80, 90, 80 };
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(timings, -1));
            } else {
                vibrator.vibrate(timings, -1);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }
}
