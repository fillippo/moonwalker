package com.alvarvaillo.moonwalker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Servicio en primer plano silencioso (MoonWalker Pro):
 * Detecta un doble giro rápido de muñeca (izquierda <-> derecha en eje longitudinal Y)
 * para encender o apagar la linterna LED incluso con la app en segundo plano o pantalla apagada.
 * Mantiene un PARTIAL_WAKE_LOCK acotado y re-registra el sensor al apagar la pantalla para evitar
 * que Android Doze / HyperOS / MIUI detengan la lectura del giroscopio tras varios minutos.
 */
public class MoonWalkerTorchGestureService extends Service implements SensorEventListener {

    private static final String CHANNEL_ID = "moonwalker_torch_gesture";
    private static final int NOTIFICATION_ID = 4108;
    public static final String ACTION_STOP_SERVICE = "com.alvarvaillo.moonwalker.ACTION_STOP_TORCH_GESTURE";

    private static final float GYRO_TWIST_THRESHOLD_RAD_S = 4.8f;
    private static final float ACCEL_FALLBACK_THRESHOLD_MS2 = 13.5f;
    private static final long MIN_REVERSAL_GAP_MS = 75L;
    private static final long MAX_REVERSAL_GAP_MS = 550L;
    private static final long TOGGLE_COOLDOWN_MS = 1150L;
    /** Frecuencia optimizada (~28,5 Hz = 35 ms): detecta el giro igual de rápido con ~40% menos despertares CPU */
    private static final int SENSOR_SAMPLING_PERIOD_US = 35_000;
    /** Auto-apagado de seguridad tras 6 horas sin usar el gesto (evita drenaje de batería por despiste) */
    private static final long IDLE_AUTO_STOP_MS = 6L * 60L * 60L * 1000L;
    private static final long WAKELOCK_TIMEOUT_MS = IDLE_AUTO_STOP_MS + 60_000L;

    private SensorManager sensorManager;
    private Sensor activeSensor;
    private boolean usingGyroscope = false;
    private float gravityX = 0f;

    private PowerManager.WakeLock partialWakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean screenReceiverRegistered = false;

    private int lastPeakSign = 0;
    private long lastPeakTimeMs = 0L;
    private int reversalCount = 0;
    private long cooldownUntilMs = 0L;

    private CameraManager cameraManager;
    private String rearFlashCameraId;
    private static volatile boolean torchEnabledState = false;
    private static volatile boolean serviceRunning = false;
    private static volatile int torchBrightnessPercent = 100;

    public static boolean isServiceActive() {
        return serviceRunning;
    }

    private final CameraManager.TorchCallback torchCallback = new CameraManager.TorchCallback() {
        @Override
        public void onTorchModeChanged(String cameraId, boolean enabled) {
            if (cameraId != null && cameraId.equals(rearFlashCameraId)) {
                torchEnabledState = enabled;
            }
        }
    };

    private final BroadcastReceiver screenOffReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || !Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) return;
            // Algunos fabricantes (Xiaomi HyperOS/MIUI, Samsung) pausan los sensores al apagar pantalla:
            // renovamos el wake lock parcial y re-registramos el listener con latencia 0 tras 250ms.
            acquireWakeLockSafe();
            mainHandler.removeCallbacks(reRegisterSensorTask);
            mainHandler.postDelayed(reRegisterSensorTask, 250L);
        }
    };

    private final Runnable reRegisterSensorTask = new Runnable() {
        @Override
        public void run() {
            registerActiveSensorListener();
        }
    };

    private final Runnable idleStopTask = new Runnable() {
        @Override
        public void run() {
            if (torchEnabledState) {
                setTorchSafe(cameraManager, rearFlashCameraId, false, torchBrightnessPercent);
            }
            releaseWakeLockSafe();
            stopSelf();
        }
    };

    private void scheduleIdleAutoStop() {
        mainHandler.removeCallbacks(idleStopTask);
        mainHandler.postDelayed(idleStopTask, IDLE_AUTO_STOP_MS);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        cameraManager = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
        rearFlashCameraId = findRearFlashCameraId(cameraManager);
        if (cameraManager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                cameraManager.registerTorchCallback(torchCallback, null);
            } catch (Exception ignored) {
                // Dispositivo sin soporte de callback
            }
        }

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            partialWakeLock = pm.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "MoonWalker:TorchGestureWakeLock"
            );
            partialWakeLock.setReferenceCounted(false);
        }
        acquireWakeLockSafe();

        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            Sensor gyro = sensorManager.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
            if (gyro != null) {
                activeSensor = gyro;
                usingGyroscope = true;
            } else {
                activeSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
                usingGyroscope = false;
            }
            registerActiveSensorListener();
        }

        try {
            IntentFilter filter = new IntentFilter(Intent.ACTION_SCREEN_OFF);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(screenOffReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(screenOffReceiver, filter);
            }
            screenReceiverRegistered = true;
        } catch (Exception ignored) {
            screenReceiverRegistered = false;
        }
    }

    private void registerActiveSensorListener() {
        if (sensorManager == null || activeSensor == null) return;
        try {
            sensorManager.unregisterListener(this);
            // ~28,5 Hz con maxReportLatencyUs = 0: latencia mínima sin despertar la CPU a 50 Hz
            sensorManager.registerListener(this, activeSensor, SENSOR_SAMPLING_PERIOD_US, 0);
        } catch (Exception ignored) {
            // Fallback estándar
            try {
                sensorManager.registerListener(this, activeSensor, SENSOR_SAMPLING_PERIOD_US);
            } catch (Exception ignored2) {
                // ignore
            }
        }
    }

    private void acquireWakeLockSafe() {
        if (partialWakeLock == null) return;
        try {
            partialWakeLock.acquire(WAKELOCK_TIMEOUT_MS);
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void releaseWakeLockSafe() {
        if (partialWakeLock == null) return;
        try {
            if (partialWakeLock.isHeld()) {
                partialWakeLock.release();
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP_SERVICE.equals(intent.getAction())) {
            if (torchEnabledState) {
                setTorchSafe(cameraManager, rearFlashCameraId, false, torchBrightnessPercent);
            }
            stopSelf();
            return START_NOT_STICKY;
        }

        acquireWakeLockSafe();
        registerActiveSensorListener();
        scheduleIdleAutoStop();
        serviceRunning = true;

        Notification notification = buildSilentNotification();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // Al cerrar la app completamente desde recientes, apagar linterna y liberar sensores y wake lock
        if (torchEnabledState) {
            setTorchSafe(cameraManager, rearFlashCameraId, false, torchBrightnessPercent);
        }
        releaseWakeLockSafe();
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        mainHandler.removeCallbacks(reRegisterSensorTask);
        mainHandler.removeCallbacks(idleStopTask);
        if (screenReceiverRegistered) {
            try {
                unregisterReceiver(screenOffReceiver);
            } catch (Exception ignored) {
                // ignore
            }
            screenReceiverRegistered = false;
        }
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        if (cameraManager != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                cameraManager.unregisterTorchCallback(torchCallback);
            } catch (Exception ignored) {
                // ignore
            }
        }
        releaseWakeLockSafe();
        serviceRunning = false;
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length < 3) return;
        long now = System.currentTimeMillis();
        if (now < cooldownUntilMs) return;

        float signal;
        float threshold;
        if (usingGyroscope && event.sensor.getType() == Sensor.TYPE_GYROSCOPE) {
            signal = event.values[1];
            threshold = GYRO_TWIST_THRESHOLD_RAD_S;
        } else if (!usingGyroscope && event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            gravityX = 0.8f * gravityX + 0.2f * event.values[0];
            signal = event.values[0] - gravityX;
            threshold = ACCEL_FALLBACK_THRESHOLD_MS2;
        } else {
            return;
        }

        if (Math.abs(signal) < threshold) return;

        int sign = signal > 0f ? 1 : -1;
        long deltaMs = now - lastPeakTimeMs;

        if (lastPeakSign == 0 || deltaMs > MAX_REVERSAL_GAP_MS) {
            lastPeakSign = sign;
            lastPeakTimeMs = now;
            reversalCount = 1;
            return;
        }

        if (sign != lastPeakSign && deltaMs >= MIN_REVERSAL_GAP_MS) {
            lastPeakSign = sign;
            lastPeakTimeMs = now;
            reversalCount += 1;

            if (reversalCount >= 3) {
                lastPeakSign = 0;
                reversalCount = 0;
                cooldownUntilMs = now + TOGGLE_COOLDOWN_MS;
                acquireWakeLockSafe();
                scheduleIdleAutoStop();
                boolean nextState = !torchEnabledState;
                if (setTorchSafe(cameraManager, rearFlashCameraId, nextState, torchBrightnessPercent)) {
                    torchEnabledState = nextState;
                    vibrateConfirmation(this, nextState);
                }
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // No requerido
    }

    public static boolean toggleTorchOnce(Context context, int brightnessPercent) {
        torchBrightnessPercent = Math.max(10, Math.min(100, brightnessPercent));
        CameraManager cm = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
        String camId = findRearFlashCameraId(cm);
        boolean next = !torchEnabledState;
        if (setTorchSafe(cm, camId, next, torchBrightnessPercent)) {
            torchEnabledState = next;
            vibrateConfirmation(context, next);
            return next;
        }
        return torchEnabledState;
    }

    public static void setTorchBrightness(Context context, int brightnessPercent) {
        torchBrightnessPercent = Math.max(10, Math.min(100, brightnessPercent));
        if (torchEnabledState) {
            CameraManager cm = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
            String camId = findRearFlashCameraId(cm);
            setTorchSafe(cm, camId, true, torchBrightnessPercent);
        }
    }

    public static int getTorchMaxStrengthLevel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return 1;
        CameraManager cm = (CameraManager) context.getSystemService(Context.CAMERA_SERVICE);
        String camId = findRearFlashCameraId(cm);
        if (cm == null || camId == null) return 1;
        try {
            CameraCharacteristics chars = cm.getCameraCharacteristics(camId);
            Integer maxLevel = chars.get(CameraCharacteristics.FLASH_INFO_STRENGTH_MAXIMUM_LEVEL);
            return maxLevel != null ? maxLevel : 1;
        } catch (Exception e) {
            return 1;
        }
    }

    @Nullable
    private static String findRearFlashCameraId(@Nullable CameraManager cm) {
        if (cm == null) return null;
        try {
            String fallbackId = null;
            for (String id : cm.getCameraIdList()) {
                CameraCharacteristics chars = cm.getCameraCharacteristics(id);
                Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (!Boolean.TRUE.equals(hasFlash)) continue;
                Integer facing = chars.get(CameraCharacteristics.LENS_FACING);
                if (facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) {
                    return id;
                }
                if (fallbackId == null) fallbackId = id;
            }
            return fallbackId;
        } catch (Exception e) {
            return null;
        }
    }

    private static boolean setTorchSafe(
        @Nullable CameraManager cm,
        @Nullable String cameraId,
        boolean enabled,
        int brightnessPercent
    ) {
        if (cm == null || cameraId == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return false;
        }
        try {
            if (enabled && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                CameraCharacteristics chars = cm.getCameraCharacteristics(cameraId);
                Integer maxLevel = chars.get(CameraCharacteristics.FLASH_INFO_STRENGTH_MAXIMUM_LEVEL);
                if (maxLevel != null && maxLevel > 1) {
                    int clampedPct = Math.max(10, Math.min(100, brightnessPercent));
                    int level = Math.max(1, Math.min(maxLevel, Math.round((clampedPct / 100f) * maxLevel)));
                    cm.turnOnTorchWithStrengthLevel(cameraId, level);
                    return true;
                }
            }
            cm.setTorchMode(cameraId, enabled);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static void vibrateConfirmation(Context context, boolean turnedOn) {
        try {
            Vibrator vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (turnedOn) {
                    vibrator.vibrate(
                        VibrationEffect.createWaveform(new long[] { 0, 45, 45, 45 }, -1)
                    );
                } else {
                    vibrator.vibrate(
                        VibrationEffect.createOneShot(45, VibrationEffect.DEFAULT_AMPLITUDE)
                    );
                }
            } else {
                vibrator.vibrate(45);
            }
        } catch (Exception ignored) {
            // Silencioso si el dispositivo no permite vibración
        }
    }

    private Notification buildSilentNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "MoonWalker Flashlight Gesture",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("Double wrist-twist flashlight shortcut");
                channel.setShowBadge(false);
                channel.enableVibration(false);
                channel.setSound(null, null);
                nm.createNotificationChannel(channel);
            }
        }

        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 1, launchIntent, pendingFlags);

        Intent stopIntent = new Intent(this, MoonWalkerTorchGestureService.class);
        stopIntent.setAction(ACTION_STOP_SERVICE);
        PendingIntent stopPi = PendingIntent.getService(this, 2, stopIntent, pendingFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle("MoonWalker · Linterna por giro activa")
            .setContentText("Gira la muñeca dos veces (izq. ↔ der.) incluso con pantalla apagada")
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pi)
            .addAction(0, "Detener", stopPi)
            .build();
    }
}
