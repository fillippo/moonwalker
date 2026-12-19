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
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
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
    public static final String ACTION_BRIGHTNESS_DOWN = "com.alvarvaillo.moonwalker.ACTION_TORCH_BRIGHTNESS_DOWN";
    public static final String ACTION_BRIGHTNESS_UP = "com.alvarvaillo.moonwalker.ACTION_TORCH_BRIGHTNESS_UP";

    private static final String ACTION_VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION";
    private static final String EXTRA_VOLUME_STREAM_TYPE = "android.media.EXTRA_VOLUME_STREAM_TYPE";
    private static final String EXTRA_VOLUME_STREAM_VALUE = "android.media.EXTRA_VOLUME_STREAM_VALUE";

    /** Ventana deslizante de 10 s tras encender la linterna (o desde la última pulsación Vol +/-) */
    private static final long VOLUME_DIMMER_WINDOW_MS = 10_000L;
    private static final int[] BRIGHTNESS_STEPS = new int[] { 15, 35, 60, 85, 100 };

    /**
     * Gesto de 4 movimientos alternos de muñeca (ida-vuelta-ida-vuelta) en < 1,2 s
     * proyectando ~90° cada giro (umbral cómodo de 65°/giro y ≥280° acumulados).
     * Hace innecesario el bloqueo brusco de 22 m/s² que antes anulaba el propio gesto.
     */
    private static final int REQUIRED_HALF_SWINGS = 4;
    private static final long MAX_TOTAL_GESTURE_MS = 1200L;
    private static final long MAX_SWING_IDLE_RESET_MS = 480L;
    private static final float MIN_SWING_START_RAD_S = 2.0f;
    private static final float MIN_SWING_PEAK_RAD_S = 3.6f;
    /** ~65° mínimos por medio giro (permite giros cómodos ~70°–110° apuntando a 90°) */
    private static final float MIN_HALF_SWING_ANGLE_RAD = 1.13f;
    /** Suma mínima en los 4 giros (~260°, coherente con 4 × 65°) para confirmar intención real */
    private static final float MIN_TOTAL_ANGLE_RAD = 4.52f;
    /** Rechaza solo volteretas puramente de cabeceo/guiñada sin dominar el eje longitudinal Y */
    private static final float GYRO_Y_DOMINANCE_RATIO = 1.10f;
    private static final float ACCEL_FALLBACK_THRESHOLD_MS2 = 13.0f;
    /** Guardia anti-caída real sostenida: < 3.0 m/s² durante ≥ 150 ms seguidos bloquea 800 ms */
    private static final float FREEFALL_ACCEL_THRESHOLD_MS2 = 3.0f;
    private static final long FREEFALL_SUSTAIN_MS = 150L;
    private static final long MOTION_GUARD_SUPPRESS_MS = 800L;
    /** Exige que el sensor de proximidad esté cubierto ≥ 250 ms para ignorar roces al girar */
    private static final long PROXIMITY_DEBOUNCE_MS = 250L;
    private static final long MIN_REVERSAL_GAP_MS = 65L;
    private static final long TOGGLE_COOLDOWN_MS = 1150L;
    /** Frecuencia optimizada (~28,5 Hz = 35 ms): detecta el giro igual de rápido con ~40% menos despertares CPU */
    private static final int SENSOR_SAMPLING_PERIOD_US = 35_000;
    private static final int ACCEL_GUARD_SAMPLING_PERIOD_US = 60_000;
    /** Auto-apagado de seguridad tras 6 horas sin usar el gesto (evita drenaje de batería por despiste) */
    private static final long IDLE_AUTO_STOP_MS = 6L * 60L * 60L * 1000L;
    private static final long WAKELOCK_TIMEOUT_MS = IDLE_AUTO_STOP_MS + 60_000L;

    private SensorManager sensorManager;
    private Sensor activeSensor;
    private Sensor proximitySensor;
    private Sensor accelGuardSensor;
    private boolean usingGyroscope = false;
    private float gravityX = 0f;
    private float proximityMaxRange = 5.0f;
    private volatile boolean isProximityNear = false;
    private volatile long proximityNearSinceMs = 0L;
    private volatile long freefallStartMs = 0L;
    private volatile long motionGuardBlockedUntilMs = 0L;

    private PowerManager.WakeLock partialWakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean screenReceiverRegistered = false;

    private long lastGyroTimestampNs = 0L;
    private int activeSwingSign = 0;
    private float activeSwingAngleRad = 0f;
    private float activeSwingPeakRadS = 0f;
    private long lastActiveGyroSampleMs = 0L;

    private int lastPeakSign = 0;
    private long lastPeakTimeMs = 0L;
    private long gestureStartTimeMs = 0L;
    private int reversalCount = 0;
    private float totalGestureAngleRad = 0f;
    private long cooldownUntilMs = 0L;

    private CameraManager cameraManager;
    private String rearFlashCameraId;
    private static volatile boolean torchEnabledState = false;
    private static volatile boolean serviceRunning = false;
    private static volatile int torchBrightnessPercent = 100;
    private static volatile boolean volumeDimmerActive = false;
    private static volatile long volumeDimmerExpiresAtElapsedMs = 0L;
    private static volatile long lastTorchTurnOnElapsedMs = 0L;
    private static volatile long ignoreVolumeBroadcastUntilElapsedMs = 0L;
    private static volatile long lastVolumeStepElapsedMs = 0L;
    private static volatile MoonWalkerTorchGestureService activeInstance = null;

    private MediaSession volumeMediaSession;
    private VolumeProvider volumeProvider;
    private AudioTrack silentLoopTrack;
    private boolean volumeReceiverRegistered = false;
    private int savedMusicVolume = -1;
    private int anchorMusicVolume = -1;

    public static boolean isServiceActive() {
        return serviceRunning;
    }

    public static boolean isVolumeDimmerActive() {
        return volumeDimmerActive
            && torchEnabledState
            && SystemClock.elapsedRealtime() < volumeDimmerExpiresAtElapsedMs;
    }

    public static int getTorchBrightnessPercent() {
        return torchBrightnessPercent;
    }

    /**
     * Permite a MainActivity delegar pulsaciones de Volumen +/- cuando la app está en primer plano
     * durante la ventana deslizante activa de 10 s de graduación de linterna.
     */
    public static boolean handleForegroundVolumeKey(Context context, int direction) {
        if (!isVolumeDimmerActive()) return false;
        ignoreVolumeBroadcastUntilElapsedMs = SystemClock.elapsedRealtime() + 260L;
        MoonWalkerTorchGestureService svc = activeInstance;
        if (svc != null) {
            svc.mainHandler.post(() -> svc.stepTorchBrightness(direction > 0 ? 1 : -1));
            return true;
        }
        return false;
    }

    private final CameraManager.TorchCallback torchCallback = new CameraManager.TorchCallback() {
        @Override
        public void onTorchModeChanged(String cameraId, boolean enabled) {
            if (cameraId != null && cameraId.equals(rearFlashCameraId)) {
                // Evitar que un evento transitorio < 200 ms al cambiar nivel apague la ventana de 10 s
                if (!enabled && (SystemClock.elapsedRealtime() - lastTorchTurnOnElapsedMs) < 220L) {
                    return;
                }
                torchEnabledState = enabled;
                if (!enabled) {
                    mainHandler.post(() -> {
                        deactivateVolumeDimmerWindow();
                        refreshNotification();
                    });
                }
            }
        }
    };

    private final BroadcastReceiver volumeChangeReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || !ACTION_VOLUME_CHANGED.equals(intent.getAction())) return;
            if (!isVolumeDimmerActive()) return;
            int streamType = intent.getIntExtra(EXTRA_VOLUME_STREAM_TYPE, -1);
            if (streamType != AudioManager.STREAM_MUSIC) return;
            long now = SystemClock.elapsedRealtime();
            if (now < ignoreVolumeBroadcastUntilElapsedMs) return;

            int newVol = intent.getIntExtra(EXTRA_VOLUME_STREAM_VALUE, -1);
            if (newVol < 0 || anchorMusicVolume < 0) return;
            if (newVol == anchorMusicVolume) return;

            int delta = newVol > anchorMusicVolume ? 1 : -1;
            restoreMusicVolumeToAnchor();

            if (now - lastVolumeStepElapsedMs < 85L) return;
            lastVolumeStepElapsedMs = now;
            mainHandler.post(() -> stepTorchBrightness(delta));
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
            deactivateVolumeDimmerWindow();
            if (torchEnabledState) {
                setTorchSafe(cameraManager, rearFlashCameraId, false, torchBrightnessPercent);
            }
            releaseWakeLockSafe();
            stopSelf();
        }
    };

    private final Runnable volumeDimmerTimeoutTask = new Runnable() {
        @Override
        public void run() {
            deactivateVolumeDimmerWindow();
            refreshNotification();
        }
    };

    private void scheduleIdleAutoStop() {
        mainHandler.removeCallbacks(idleStopTask);
        mainHandler.postDelayed(idleStopTask, IDLE_AUTO_STOP_MS);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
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
            Sensor accel = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (gyro != null) {
                activeSensor = gyro;
                accelGuardSensor = accel;
                usingGyroscope = true;
            } else {
                activeSensor = accel;
                accelGuardSensor = null;
                usingGyroscope = false;
            }
            proximitySensor = sensorManager.getDefaultSensor(Sensor.TYPE_PROXIMITY);
            if (proximitySensor != null) {
                float maxR = proximitySensor.getMaximumRange();
                proximityMaxRange = maxR > 0f ? maxR : 5.0f;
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
            if (proximitySensor != null) {
                sensorManager.registerListener(this, proximitySensor, SensorManager.SENSOR_DELAY_NORMAL);
            }
            if (accelGuardSensor != null) {
                sensorManager.registerListener(this, accelGuardSensor, ACCEL_GUARD_SAMPLING_PERIOD_US, 0);
            }
        } catch (Exception ignored) {
            // Fallback estándar
            try {
                sensorManager.registerListener(this, activeSensor, SENSOR_SAMPLING_PERIOD_US);
                if (proximitySensor != null) {
                    sensorManager.registerListener(this, proximitySensor, SensorManager.SENSOR_DELAY_NORMAL);
                }
                if (accelGuardSensor != null) {
                    sensorManager.registerListener(this, accelGuardSensor, SensorManager.SENSOR_DELAY_GAME);
                }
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
        activeInstance = this;
        if (intent != null && ACTION_STOP_SERVICE.equals(intent.getAction())) {
            deactivateVolumeDimmerWindow();
            if (torchEnabledState) {
                setTorchSafe(cameraManager, rearFlashCameraId, false, torchBrightnessPercent);
            }
            stopSelf();
            return START_NOT_STICKY;
        }
        if (intent != null && ACTION_BRIGHTNESS_DOWN.equals(intent.getAction())) {
            if (torchEnabledState) {
                stepTorchBrightness(-1);
            }
            return START_STICKY;
        }
        if (intent != null && ACTION_BRIGHTNESS_UP.equals(intent.getAction())) {
            if (torchEnabledState) {
                stepTorchBrightness(1);
            }
            return START_STICKY;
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
        activeInstance = null;
        mainHandler.removeCallbacks(reRegisterSensorTask);
        mainHandler.removeCallbacks(idleStopTask);
        deactivateVolumeDimmerWindow();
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

    private void resetGestureState() {
        activeSwingSign = 0;
        activeSwingAngleRad = 0f;
        activeSwingPeakRadS = 0f;
        lastPeakSign = 0;
        lastPeakTimeMs = 0L;
        gestureStartTimeMs = 0L;
        reversalCount = 0;
        totalGestureAngleRad = 0f;
    }

    private void triggerTorchToggle(long now) {
        resetGestureState();
        cooldownUntilMs = now + TOGGLE_COOLDOWN_MS;
        acquireWakeLockSafe();
        scheduleIdleAutoStop();
        boolean nextState = !torchEnabledState;
        if (setTorchSafe(cameraManager, rearFlashCameraId, nextState, torchBrightnessPercent)) {
            if (nextState) {
                lastTorchTurnOnElapsedMs = SystemClock.elapsedRealtime();
            }
            torchEnabledState = nextState;
            vibrateConfirmation(this, nextState);
            if (nextState) {
                mainHandler.post(this::activateVolumeDimmerWindow);
            } else {
                mainHandler.post(() -> {
                    deactivateVolumeDimmerWindow();
                    refreshNotification();
                });
            }
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length < 1) return;
        int type = event.sensor.getType();
        long now = System.currentTimeMillis();

        // 1. Sensor de proximidad (antipocket / boca abajo) con debounce de 250 ms para ignorar roces al girar
        if (type == Sensor.TYPE_PROXIMITY) {
            float dist = event.values[0];
            boolean nearNow = dist < proximityMaxRange && dist <= 4.0f;
            if (nearNow) {
                if (!isProximityNear) {
                    proximityNearSinceMs = now;
                }
                isProximityNear = true;
            } else {
                isProximityNear = false;
                proximityNearSinceMs = 0L;
            }
            return;
        }

        if (event.values.length < 3) return;

        // 2. Guardia de acelerómetro: solo caída libre sostenida (≥ 150 ms bajo 3.0 m/s², nunca el propio muñequeo)
        if (type == Sensor.TYPE_ACCELEROMETER) {
            float ax = event.values[0];
            float ay = event.values[1];
            float az = event.values[2];
            float mag = (float) Math.sqrt(ax * ax + ay * ay + az * az);
            if (mag < FREEFALL_ACCEL_THRESHOLD_MS2) {
                if (freefallStartMs == 0L) {
                    freefallStartMs = now;
                } else if (now - freefallStartMs >= FREEFALL_SUSTAIN_MS) {
                    motionGuardBlockedUntilMs = now + MOTION_GUARD_SUPPRESS_MS;
                    resetGestureState();
                    freefallStartMs = 0L;
                }
            } else {
                freefallStartMs = 0L;
            }
            if (usingGyroscope) return;
        }

        if (now < cooldownUntilMs || now < motionGuardBlockedUntilMs) return;

        // Si el sensor de proximidad lleva ≥ 250 ms cubierto (bolsillo/mochila), impedir ENCENDER (sí permite apagar)
        boolean blockedByPocket = !torchEnabledState
            && isProximityNear
            && proximityNearSinceMs > 0L
            && (now - proximityNearSinceMs) >= PROXIMITY_DEBOUNCE_MS;
        if (blockedByPocket) {
            resetGestureState();
            return;
        }

        if (usingGyroscope && type == Sensor.TYPE_GYROSCOPE) {
            float dtSec = 0.035f;
            if (lastGyroTimestampNs > 0L && event.timestamp > lastGyroTimestampNs) {
                float rawDt = (event.timestamp - lastGyroTimestampNs) / 1_000_000_000f;
                dtSec = Math.max(0.005f, Math.min(0.12f, rawDt));
            }
            lastGyroTimestampNs = event.timestamp;

            float wx = Math.abs(event.values[0]);
            float wy = event.values[1];
            float wz = Math.abs(event.values[2]);
            float absWy = Math.abs(wy);
            float crossMax = Math.max(wx, wz);

            // Reset si transcurrió demasiado tiempo desde el primer movimiento o en reposo
            if (reversalCount > 0 && (now - gestureStartTimeMs) > MAX_TOTAL_GESTURE_MS) {
                resetGestureState();
            }

            if (absWy < MIN_SWING_START_RAD_S) {
                if (activeSwingSign != 0 && (now - lastActiveGyroSampleMs) > MAX_SWING_IDLE_RESET_MS) {
                    activeSwingSign = 0;
                    activeSwingAngleRad = 0f;
                    activeSwingPeakRadS = 0f;
                }
                return;
            }

            // Descartar solo giros donde otro eje domina claramente (ej. volteretas frontales puras)
            if (crossMax > 2.8f && absWy < crossMax * GYRO_Y_DOMINANCE_RATIO) {
                return;
            }

            lastActiveGyroSampleMs = now;
            int sign = wy > 0f ? 1 : -1;

            if (sign != activeSwingSign) {
                activeSwingSign = sign;
                activeSwingAngleRad = absWy * dtSec;
                activeSwingPeakRadS = absWy;
            } else {
                activeSwingAngleRad += absWy * dtSec;
                if (absWy > activeSwingPeakRadS) {
                    activeSwingPeakRadS = absWy;
                }
            }

            // Validar medio giro actual: ángulo acumulado ≥ ~65° y pico de velocidad angular ≥ 3.6 rad/s
            if (
                activeSwingAngleRad >= MIN_HALF_SWING_ANGLE_RAD
                && activeSwingPeakRadS >= MIN_SWING_PEAK_RAD_S
            ) {
                if (lastPeakSign == 0 || (now - gestureStartTimeMs) > MAX_TOTAL_GESTURE_MS) {
                    lastPeakSign = sign;
                    lastPeakTimeMs = now;
                    gestureStartTimeMs = now;
                    reversalCount = 1;
                    totalGestureAngleRad = activeSwingAngleRad;
                } else if (sign != lastPeakSign && (now - lastPeakTimeMs) >= MIN_REVERSAL_GAP_MS) {
                    lastPeakSign = sign;
                    lastPeakTimeMs = now;
                    reversalCount += 1;
                    totalGestureAngleRad += activeSwingAngleRad;
                } else if (sign == lastPeakSign) {
                    // Ignorar el rebote residual dentro del mismo sentido ya contabilizado
                }

                // Consumir el giro ya contabilizado para evitar doble conteo dentro de la misma fase
                activeSwingAngleRad = 0f;
                activeSwingPeakRadS = 0f;

                if (
                    reversalCount >= REQUIRED_HALF_SWINGS
                    && (now - gestureStartTimeMs) <= MAX_TOTAL_GESTURE_MS
                    && totalGestureAngleRad >= MIN_TOTAL_ANGLE_RAD
                ) {
                    triggerTorchToggle(now);
                }
            }
            return;
        }

        if (!usingGyroscope && type == Sensor.TYPE_ACCELEROMETER) {
            gravityX = 0.8f * gravityX + 0.2f * event.values[0];
            float signal = event.values[0] - gravityX;
            if (Math.abs(signal) < ACCEL_FALLBACK_THRESHOLD_MS2) return;

            int sign = signal > 0f ? 1 : -1;
            if (lastPeakSign == 0 || (now - gestureStartTimeMs) > MAX_TOTAL_GESTURE_MS) {
                lastPeakSign = sign;
                lastPeakTimeMs = now;
                gestureStartTimeMs = now;
                reversalCount = 1;
                return;
            }
            if (sign != lastPeakSign && (now - lastPeakTimeMs) >= MIN_REVERSAL_GAP_MS) {
                lastPeakSign = sign;
                lastPeakTimeMs = now;
                reversalCount += 1;
                if (reversalCount >= REQUIRED_HALF_SWINGS) {
                    triggerTorchToggle(now);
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
            if (next) {
                lastTorchTurnOnElapsedMs = SystemClock.elapsedRealtime();
            }
            torchEnabledState = next;
            vibrateConfirmation(context, next);
            MoonWalkerTorchGestureService svc = activeInstance;
            if (svc != null) {
                if (next) {
                    svc.mainHandler.post(svc::activateVolumeDimmerWindow);
                } else {
                    svc.mainHandler.post(() -> {
                        svc.deactivateVolumeDimmerWindow();
                        svc.refreshNotification();
                    });
                }
            }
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

    private static int nearestStepIndex(int percent) {
        int bestIdx = 0;
        int bestDist = Integer.MAX_VALUE;
        for (int i = 0; i < BRIGHTNESS_STEPS.length; i++) {
            int d = Math.abs(BRIGHTNESS_STEPS[i] - percent);
            if (d < bestDist) {
                bestDist = d;
                bestIdx = i;
            }
        }
        return bestIdx;
    }

    /**
     * Activa una ventana deslizante de 10 segundos (se reinicia con cada pulsación de Volumen +/-)
     * para graduar la intensidad LED en 5 niveles incluso con la pantalla apagada y bloqueada.
     *
     * Estrategia dual fiable en HyperOS / OneUI / AOSP (Android 13-16):
     * - Si no hay música sonando: mantiene un AudioTrack de silencio absoluto (ceros) en bucle
     *   exclusivamente durante esos 10 s + receptor VOLUME_CHANGED_ACTION que lee el salto +/-1
     *   y restaura al instante el volumen original del usuario al expirar los 10 s.
     * - Si ya hay música sonando: respeta el audio del usuario y usa MediaSession remota + botones
     *   de notificación / primer plano sin interrumpir la reproducción.
     */
    private void activateVolumeDimmerWindow() {
        if (!torchEnabledState || getTorchMaxStrengthLevel(this) <= 1) {
            refreshNotification();
            return;
        }

        // Activar ventana deslizante primero (independiente de si el OEM restringe MediaSession)
        volumeDimmerActive = true;
        volumeDimmerExpiresAtElapsedMs = SystemClock.elapsedRealtime() + VOLUME_DIMMER_WINDOW_MS;
        mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
        mainHandler.postDelayed(volumeDimmerTimeoutTask, VOLUME_DIMMER_WINDOW_MS);

        boolean musicPlaying = false;
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            musicPlaying = (am != null && am.isMusicActive());
        } catch (Exception ignored) {
            musicPlaying = false;
        }

        if (!musicPlaying) {
            startSilentLoopAndVolumeReceiver();
        } else {
            startRemoteMediaSessionFallback();
        }

        refreshNotification();
    }

    private void startSilentLoopAndVolumeReceiver() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                if (savedMusicVolume < 0) {
                    savedMusicVolume = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                }
                int maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                if (maxVol >= 2) {
                    int targetAnchor = savedMusicVolume;
                    if (targetAnchor <= 0) targetAnchor = 1;
                    else if (targetAnchor >= maxVol) targetAnchor = maxVol - 1;
                    anchorMusicVolume = targetAnchor;
                    if (am.getStreamVolume(AudioManager.STREAM_MUSIC) != anchorMusicVolume) {
                        ignoreVolumeBroadcastUntilElapsedMs = SystemClock.elapsedRealtime() + 260L;
                        am.setStreamVolume(AudioManager.STREAM_MUSIC, anchorMusicVolume, 0);
                    }
                }
            }

            if (!volumeReceiverRegistered) {
                IntentFilter vf = new IntentFilter(ACTION_VOLUME_CHANGED);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    registerReceiver(volumeChangeReceiver, vf, Context.RECEIVER_EXPORTED);
                } else {
                    registerReceiver(volumeChangeReceiver, vf);
                }
                volumeReceiverRegistered = true;
            }

            if (silentLoopTrack == null) {
                int sampleRate = 8000;
                int numSamples = 1600; // 200 ms de ceros en bucle silencioso durante los 10 s
                byte[] silence = new byte[numSamples * 2];
                int minBuf = AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                );
                int bufSize = Math.max(minBuf, silence.length);
                AudioTrack track = new AudioTrack.Builder()
                    .setAudioAttributes(
                        new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        new AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(bufSize)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build();
                track.write(silence, 0, silence.length);
                track.setLoopPoints(0, numSamples, -1);
                track.play();
                silentLoopTrack = track;
            }
        } catch (Exception ignored) {
            // Si el dispositivo restringe AudioTrack, mantener fallback de MediaSession + primer plano
            startRemoteMediaSessionFallback();
        }
    }

    private void restoreMusicVolumeToAnchor() {
        if (anchorMusicVolume < 0) return;
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.getStreamVolume(AudioManager.STREAM_MUSIC) != anchorMusicVolume) {
                ignoreVolumeBroadcastUntilElapsedMs = SystemClock.elapsedRealtime() + 260L;
                am.setStreamVolume(AudioManager.STREAM_MUSIC, anchorMusicVolume, 0);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void startRemoteMediaSessionFallback() {
        try {
            if (volumeMediaSession == null) {
                volumeMediaSession = new MediaSession(this, "MoonWalkerTorchDimmer");
                volumeMediaSession.setCallback(new MediaSession.Callback() {});
                int initialIdx = nearestStepIndex(torchBrightnessPercent);
                volumeProvider = new VolumeProvider(
                    VolumeProvider.VOLUME_CONTROL_RELATIVE,
                    BRIGHTNESS_STEPS.length - 1,
                    initialIdx
                ) {
                    @Override
                    public void onAdjustVolume(int direction) {
                        if (direction == 0) return;
                        mainHandler.post(() -> stepTorchBrightness(direction > 0 ? 1 : -1));
                    }
                };
                volumeMediaSession.setPlaybackToRemote(volumeProvider);
                PlaybackState playingState = new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_PLAYING, 0L, 1.0f)
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE)
                    .build();
                volumeMediaSession.setPlaybackState(playingState);
            } else if (volumeProvider != null) {
                volumeProvider.setCurrentVolume(nearestStepIndex(torchBrightnessPercent));
            }
            volumeMediaSession.setActive(true);
        } catch (Exception ignored) {
            // No cancelar volumeDimmerActive: primer plano y notificación siguen funcionando
        }
    }

    private void deactivateVolumeDimmerWindow() {
        mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
        volumeDimmerActive = false;
        volumeDimmerExpiresAtElapsedMs = 0L;

        if (volumeReceiverRegistered) {
            try {
                unregisterReceiver(volumeChangeReceiver);
            } catch (Exception ignored) {
                // ignore
            }
            volumeReceiverRegistered = false;
        }

        if (silentLoopTrack != null) {
            try {
                silentLoopTrack.stop();
                silentLoopTrack.release();
            } catch (Exception ignored) {
                // ignore
            }
            silentLoopTrack = null;
        }

        if (savedMusicVolume >= 0) {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am != null && am.getStreamVolume(AudioManager.STREAM_MUSIC) != savedMusicVolume) {
                    ignoreVolumeBroadcastUntilElapsedMs = SystemClock.elapsedRealtime() + 260L;
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, savedMusicVolume, 0);
                }
            } catch (Exception ignored) {
                // ignore
            }
            savedMusicVolume = -1;
            anchorMusicVolume = -1;
        }

        if (volumeMediaSession != null) {
            try {
                volumeMediaSession.setActive(false);
                volumeMediaSession.release();
            } catch (Exception ignored) {
                // ignore
            }
            volumeMediaSession = null;
            volumeProvider = null;
        }
    }

    private void stepTorchBrightness(int delta) {
        if (!torchEnabledState || getTorchMaxStrengthLevel(this) <= 1) return;
        int curIdx = nearestStepIndex(torchBrightnessPercent);
        int nextIdx = Math.max(0, Math.min(BRIGHTNESS_STEPS.length - 1, curIdx + delta));
        boolean hitBoundary = (nextIdx == curIdx);
        torchBrightnessPercent = BRIGHTNESS_STEPS[nextIdx];
        lastTorchTurnOnElapsedMs = SystemClock.elapsedRealtime();
        setTorchSafe(cameraManager, rearFlashCameraId, true, torchBrightnessPercent);
        if (volumeProvider != null) {
            try {
                volumeProvider.setCurrentVolume(nextIdx);
            } catch (Exception ignored) {
                // ignore
            }
        }
        vibrateStep(this, hitBoundary);

        // Reiniciar timeout deslizante de 10 s desde la última pulsación de volumen
        if (volumeDimmerActive) {
            volumeDimmerExpiresAtElapsedMs = SystemClock.elapsedRealtime() + VOLUME_DIMMER_WINDOW_MS;
            mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
            mainHandler.postDelayed(volumeDimmerTimeoutTask, VOLUME_DIMMER_WINDOW_MS);
        }
        refreshNotification();
    }

    private static void vibrateStep(Context context, boolean hitBoundary) {
        try {
            Vibrator vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (hitBoundary) {
                    vibrator.vibrate(
                        VibrationEffect.createWaveform(new long[] { 0, 16, 30, 16 }, -1)
                    );
                } else {
                    vibrator.vibrate(VibrationEffect.createOneShot(20, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } else {
                vibrator.vibrate(20);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void refreshNotification() {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && serviceRunning) {
                nm.notify(NOTIFICATION_ID, buildSilentNotification());
            }
        } catch (Exception ignored) {
            // ignore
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

        boolean canDim = torchEnabledState && getTorchMaxStrengthLevel(this) > 1;
        String title = canDim
            ? "MoonWalker · Linterna (" + torchBrightnessPercent + "%)"
            : "MoonWalker · Linterna por giro activa";
        String body = canDim
            ? (volumeDimmerActive
                ? "Pulsa Volumen + / − para regular intensidad (activo 10 s)"
                : "4 giros de muñeca para apagar · usa − / + para ajustar intensidad")
            : "4 giros rápidos de muñeca (~90° en 1,2 s) incluso con pantalla apagada";

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moonwalker)
            .setContentTitle(title)
            .setContentText(body)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pi);

        if (canDim) {
            Intent downIntent = new Intent(this, MoonWalkerTorchGestureService.class);
            downIntent.setAction(ACTION_BRIGHTNESS_DOWN);
            PendingIntent downPi = PendingIntent.getService(this, 3, downIntent, pendingFlags);

            Intent upIntent = new Intent(this, MoonWalkerTorchGestureService.class);
            upIntent.setAction(ACTION_BRIGHTNESS_UP);
            PendingIntent upPi = PendingIntent.getService(this, 4, upIntent, pendingFlags);

            builder.addAction(0, "− Brillo", downPi);
            builder.addAction(0, "+ Brillo", upPi);
        }

        builder.addAction(0, "Detener", stopPi);
        return builder.build();
    }
}
