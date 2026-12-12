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

    /** Ventana de 10 s tras encender la linterna (o pulsar Vol +/-) para graduar intensidad con botones de volumen */
    private static final long VOLUME_DIMMER_WINDOW_MS = 10_000L;
    private static final int[] BRIGHTNESS_STEPS = new int[] { 15, 35, 60, 85, 100 };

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
    private static volatile boolean volumeDimmerActive = false;
    private static volatile long volumeDimmerExpiresAtMs = 0L;
    private static volatile MoonWalkerTorchGestureService activeInstance = null;

    private MediaSession volumeMediaSession;
    private VolumeProvider volumeProvider;

    public static boolean isServiceActive() {
        return serviceRunning;
    }

    public static boolean isVolumeDimmerActive() {
        return volumeDimmerActive && torchEnabledState && System.currentTimeMillis() < volumeDimmerExpiresAtMs;
    }

    public static int getTorchBrightnessPercent() {
        return torchBrightnessPercent;
    }

    /**
     * Permite a MainActivity delegar pulsaciones de Volumen +/- cuando la app está en primer plano
     * durante la ventana activa de 10 s de graduación de linterna.
     */
    public static boolean handleForegroundVolumeKey(Context context, int direction) {
        if (!isVolumeDimmerActive()) return false;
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
     * Activa durante 10 segundos una MediaSession remota silenciosa para recibir pulsaciones
     * físicas de Volumen (+ / -) incluso con la pantalla apagada y graduar el LED en 5 niveles.
     * Solo se activa en Android 13+ con hardware regulable y se libera automáticamente tras 10 s.
     */
    private void activateVolumeDimmerWindow() {
        if (!torchEnabledState || getTorchMaxStrengthLevel(this) <= 1) {
            refreshNotification();
            return;
        }
        try {
            if (volumeMediaSession == null) {
                volumeMediaSession = new MediaSession(this, "MoonWalkerTorchDimmer");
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
            volumeDimmerActive = true;
            volumeDimmerExpiresAtMs = System.currentTimeMillis() + VOLUME_DIMMER_WINDOW_MS;

            // Pequeño pulso silencioso de 20 ms solo si no hay música reproduciéndose, para que
            // Android 13-16 enrute los botones de Volumen con pantalla apagada a esta sesión.
            playSilentRoutingNudgeIfIdle();

            mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
            mainHandler.postDelayed(volumeDimmerTimeoutTask, VOLUME_DIMMER_WINDOW_MS);
            refreshNotification();
        } catch (Exception ignored) {
            volumeDimmerActive = false;
            refreshNotification();
        }
    }

    private void deactivateVolumeDimmerWindow() {
        mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
        volumeDimmerActive = false;
        volumeDimmerExpiresAtMs = 0L;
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
        setTorchSafe(cameraManager, rearFlashCameraId, true, torchBrightnessPercent);
        if (volumeProvider != null) {
            try {
                volumeProvider.setCurrentVolume(nextIdx);
            } catch (Exception ignored) {
                // ignore
            }
        }
        vibrateStep(this, hitBoundary);

        // Reiniciar ventana de 10 s con cada pulsación de volumen
        if (volumeDimmerActive) {
            volumeDimmerExpiresAtMs = System.currentTimeMillis() + VOLUME_DIMMER_WINDOW_MS;
            mainHandler.removeCallbacks(volumeDimmerTimeoutTask);
            mainHandler.postDelayed(volumeDimmerTimeoutTask, VOLUME_DIMMER_WINDOW_MS);
        }
        refreshNotification();
    }

    private void playSilentRoutingNudgeIfIdle() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.isMusicActive()) return;
        } catch (Exception ignored) {
            // continuar sin interferir
        }
        new Thread(() -> {
            AudioTrack track = null;
            try {
                int sampleRate = 8000;
                int numSamples = 160; // 20 ms de silencio absoluto (ceros)
                byte[] silence = new byte[numSamples * 2];
                int minBuf = AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                );
                int bufSize = Math.max(minBuf, silence.length);
                track = new AudioTrack.Builder()
                    .setAudioAttributes(
                        new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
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
                track.play();
                Thread.sleep(30L);
            } catch (Exception ignored) {
                // Silencioso en caso de restricción de audio del fabricante
            } finally {
                if (track != null) {
                    try {
                        track.stop();
                        track.release();
                    } catch (Exception ignored2) {
                        // ignore
                    }
                }
            }
        }).start();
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
                : "Gira la muñeca para apagar · usa − / + para ajustar intensidad")
            : "Gira la muñeca dos veces (izq. ↔ der.) incluso con pantalla apagada";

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
