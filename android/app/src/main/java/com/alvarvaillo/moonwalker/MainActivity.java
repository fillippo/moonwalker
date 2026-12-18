package com.alvarvaillo.moonwalker;

import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    public static final String EXTRA_OPEN_RED_MODE = "mw_open_red_mode";
    public static final String EXTRA_OPEN_ACTIVITY_RADAR = "mw_open_activity_radar";
    private static final int MAX_GPX_BYTES = 4 * 1024 * 1024; // 4 MB max
    private volatile boolean nightVisionImmersive = false;
    private static volatile WeakReference<MainActivity> activeInstance = new WeakReference<>(null);

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MoonWalkerNativePlugin.class);
        super.onCreate(savedInstanceState);
        activeInstance = new WeakReference<>(this);
        applySafeSystemBarInsets();
        setupAndroidBackNavigation();
        dispatchRedModeIfRequested(getIntent());
        dispatchActivityRadarIfRequested(getIntent());
        dispatchIncomingGpxIfPresent(getIntent());
        dispatchIncomingSharedTextIfPresent(getIntent());
    }

    @Override
    public void onDestroy() {
        MainActivity current = activeInstance.get();
        if (current == this) {
            activeInstance = new WeakReference<>(null);
        }
        super.onDestroy();
    }

    /**
     * En Android 15+ (targetSdk 35/36) el modo edge-to-edge es obligatorio y la barra de estado
     * se vuelve transparente sobre el WebView. Aplicamos padding real de statusBars/cutout y
     * navigationBars al contenedor raíz para que el contenido al hacer scroll nunca pise la
     * hora ni los iconos del sistema.
     */
    private void applySafeSystemBarInsets() {
        try {
            View decorView = getWindow().getDecorView();
            decorView.setBackgroundColor(Color.parseColor("#081229"));
            WindowInsetsControllerCompat controller =
                new WindowInsetsControllerCompat(getWindow(), decorView);
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);

            View content = findViewById(android.R.id.content);
            if (content != null) {
                content.setBackgroundColor(Color.parseColor("#081229"));
                ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
                    Insets bars = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars()
                            | WindowInsetsCompat.Type.displayCutout()
                    );
                    Insets navAndCutout = windowInsets.getInsets(
                        WindowInsetsCompat.Type.navigationBars()
                            | WindowInsetsCompat.Type.displayCutout()
                    );
                    int topPad = nightVisionImmersive ? navAndCutout.top : bars.top;
                    v.setPadding(bars.left, topPad, bars.right, bars.bottom);
                    return WindowInsetsCompat.CONSUMED;
                });
                ViewCompat.requestApplyInsets(content);
            }
        } catch (Exception ignored) {
            // Mantener arranque estable en cualquier versión de Android
        }
    }

    /**
     * En Modo Rojo OLED oculta la barra de estado superior (hora/batería en blanco deslumbrante)
     * y tiñe toda la ventana de negro puro (#000000). Deslizando desde el borde superior hacia abajo
     * aparece de forma temporal si el usuario necesita consultarla.
     */
    public void applyNightVisionImmersive(boolean enabled) {
        this.nightVisionImmersive = enabled;
        runOnUiThread(() -> {
            try {
                int bgColor = enabled ? Color.BLACK : Color.parseColor("#081229");
                View decorView = getWindow().getDecorView();
                decorView.setBackgroundColor(bgColor);
                View content = findViewById(android.R.id.content);
                if (content != null) {
                    content.setBackgroundColor(bgColor);
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    WindowManager.LayoutParams lp = getWindow().getAttributes();
                    lp.layoutInDisplayCutoutMode = enabled
                        ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                        : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
                    getWindow().setAttributes(lp);
                }

                WindowInsetsControllerCompat controller =
                    new WindowInsetsControllerCompat(getWindow(), decorView);
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
                if (enabled) {
                    controller.setSystemBarsBehavior(
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    );
                    controller.hide(WindowInsetsCompat.Type.statusBars());
                } else {
                    controller.show(WindowInsetsCompat.Type.statusBars());
                }
                if (content != null) {
                    ViewCompat.requestApplyInsets(content);
                }
            } catch (Exception ignored) {
                // Evitar cualquier excepción en dispositivos OEM restringidos
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && nightVisionImmersive) {
            applyNightVisionImmersive(true);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        activeInstance = new WeakReference<>(this);
        dispatchRedModeIfRequested(intent);
        dispatchActivityRadarIfRequested(intent);
        dispatchIncomingGpxIfPresent(intent);
        dispatchIncomingSharedTextIfPresent(intent);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event != null) {
            int keyCode = event.getKeyCode();
            if (
                (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN)
                    && MoonWalkerTorchGestureService.isVolumeDimmerActive()
            ) {
                if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
                    MoonWalkerTorchGestureService.handleForegroundVolumeKey(
                        this,
                        keyCode == KeyEvent.KEYCODE_VOLUME_UP ? 1 : -1
                    );
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private void dispatchRedModeIfRequested(Intent intent) {
        if (intent == null || !intent.getBooleanExtra(EXTRA_OPEN_RED_MODE, false)) return;
        intent.removeExtra(EXTRA_OPEN_RED_MODE);
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('mw-open-red-mode'));",
                    null
                );
            }
        }, 450L);
    }

    private void dispatchActivityRadarIfRequested(Intent intent) {
        if (intent == null || !intent.getBooleanExtra(EXTRA_OPEN_ACTIVITY_RADAR, false)) return;
        intent.removeExtra(EXTRA_OPEN_ACTIVITY_RADAR);
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().evaluateJavascript(
                    "(function(){window.__mwPendingOpenRadar=true;window.dispatchEvent(new CustomEvent('mw-open-activity-radar',{detail:{fromAlert:true}}));})();",
                    null
                );
            }
        }, 250L);
    }

    public void moveAppToBackground() {
        runOnUiThread(() -> {
            try {
                moveTaskToBack(true);
            } catch (Exception ignored) {
                // ignore
            }
        });
    }

    /**
     * Intercepta el gesto/botón físico Atrás de Android para delegarlo a la interfaz web:
     * 1) Cierra cualquier modal, zoom, tour o radar abierto.
     * 2) Si está en una pestaña secundaria, regresa a Inicio.
     * 3) Solo si ya está en Inicio sin ventanas abiertas, minimiza la aplicación de forma natural.
     */
    private void setupAndroidBackNavigation() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge == null || bridge.getWebView() == null) {
                    moveAppToBackground();
                    return;
                }
                try {
                    bridge.getWebView().evaluateJavascript(
                        "(function(){return typeof window.__mwHandleAndroidBack==='function'?Boolean(window.__mwHandleAndroidBack()):false;})();",
                        result -> {
                            final boolean handled = "true".equals(result);
                            if (!handled) {
                                moveAppToBackground();
                            }
                        }
                    );
                } catch (Exception e) {
                    moveAppToBackground();
                }
            }
        });
    }

    public static void dispatchActivityGps(
        final double lat,
        final double lon,
        final float accuracy,
        final boolean hasBearing,
        final float bearing,
        final boolean hasSpeed,
        final float speed,
        final long tsUtcMs
    ) {
        final MainActivity act = activeInstance.get();
        if (act == null) return;
        final String bearingJs = hasBearing ? String.format(Locale.US, "%.1f", bearing) : "null";
        final String speedJs = hasSpeed ? String.format(Locale.US, "%.2f", speed) : "null";
        final String js = String.format(
            Locale.US,
            "window.dispatchEvent(new CustomEvent('mw-activity-gps',{detail:{lat:%.6f,lon:%.6f,accuracyM:%.1f,bearingDeg:%s,speedMs:%s,tsUtcMs:%d}}));",
            lat,
            lon,
            accuracy,
            bearingJs,
            speedJs,
            tsUtcMs
        );
        act.runOnUiThread(() -> {
            if (act.bridge != null && act.bridge.getWebView() != null) {
                act.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    public static void dispatchActivityMuteAlert(final String kind) {
        final MainActivity act = activeInstance.get();
        if (act == null) return;
        final String safeKind = (kind != null ? kind : "all").replaceAll("[^a-zA-Z0-9_-]", "");
        final String js =
            "window.dispatchEvent(new CustomEvent('mw-activity-mute-alert',{detail:{kind:'" +
            safeKind +
            "'}}));";
        act.runOnUiThread(() -> {
            if (act.bridge != null && act.bridge.getWebView() != null) {
                act.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    public static void dispatchCompassAccuracy(final int accuracy) {
        final MainActivity act = activeInstance.get();
        if (act == null) return;
        final String js =
            "window.dispatchEvent(new CustomEvent('mw-compass-accuracy',{detail:{accuracy:" +
            accuracy +
            "}}));";
        act.runOnUiThread(() -> {
            if (act.bridge != null && act.bridge.getWebView() != null) {
                act.bridge.getWebView().evaluateJavascript(js, null);
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void dispatchIncomingGpxIfPresent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
            if (uri != null) {
                // Evitar reprocesar el mismo intent al rotar pantalla
                intent.setData(null);
            }
        } else if (Intent.ACTION_SEND.equals(action)) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                uri = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
            } else {
                uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            }
            if (uri != null) {
                intent.removeExtra(Intent.EXTRA_STREAM);
            }
        }
        if (uri == null) return;
        String scheme = uri.getScheme();
        if (!"content".equalsIgnoreCase(scheme) && !"file".equalsIgnoreCase(scheme)) return;

        final Uri gpxUri = uri;
        final String fileName = resolveDisplayName(gpxUri);
        new Thread(() -> {
            try (InputStream is = getContentResolver().openInputStream(gpxUri)) {
                if (is == null) return;
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int read;
                int total = 0;
                while ((read = is.read(buf)) != -1) {
                    total += read;
                    if (total > MAX_GPX_BYTES) return;
                    bos.write(buf, 0, read);
                }
                byte[] xmlBytes = bos.toByteArray();
                String preview = new String(xmlBytes, 0, Math.min(xmlBytes.length, 4096), StandardCharsets.UTF_8)
                    .toLowerCase();
                if (!preview.contains("<gpx")) return;

                String nameB64 = Base64.encodeToString(
                    fileName.getBytes(StandardCharsets.UTF_8),
                    Base64.NO_WRAP
                );
                String xmlB64 = Base64.encodeToString(xmlBytes, Base64.NO_WRAP);

                String js =
                    "(function(){"
                        + "try{"
                        + "var dec=function(b){var bin=atob(b);var a=new Uint8Array(bin.length);"
                        + "for(var i=0;i<bin.length;i++){a[i]=bin.charCodeAt(i);}"
                        + "return new TextDecoder('utf-8').decode(a);};"
                        + "var p={name:dec('" + nameB64 + "'),xml:dec('" + xmlB64 + "')};"
                        + "window.__mwPendingGpx=p;"
                        + "window.dispatchEvent(new CustomEvent('mw-open-gpx',{detail:p}));"
                        + "}catch(e){}"
                        + "})();";

                new Handler(Looper.getMainLooper()).postDelayed(() -> {
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().evaluateJavascript(js, null);
                    }
                }, 650L);
            } catch (Exception ignored) {
                // Ignorar ficheros inaccesibles o inválidos
            }
        }).start();
    }

    private void dispatchIncomingSharedTextIfPresent(Intent intent) {
        if (intent == null) return;
        if (!Intent.ACTION_SEND.equals(intent.getAction())) return;
        String mime = intent.getType();
        if (mime == null || !mime.startsWith("text/")) return;

        String sharedText = intent.getStringExtra(Intent.EXTRA_TEXT);
        String sharedSubject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        if (sharedText == null || sharedText.trim().isEmpty()) return;

        intent.removeExtra(Intent.EXTRA_TEXT);
        intent.removeExtra(Intent.EXTRA_SUBJECT);

        String textB64 = Base64.encodeToString(
            sharedText.trim().getBytes(StandardCharsets.UTF_8),
            Base64.NO_WRAP
        );
        String subjB64 = Base64.encodeToString(
            (sharedSubject != null ? sharedSubject.trim() : "").getBytes(StandardCharsets.UTF_8),
            Base64.NO_WRAP
        );

        String js =
            "(function(){"
                + "try{"
                + "var dec=function(b){var bin=atob(b);var a=new Uint8Array(bin.length);"
                + "for(var i=0;i<bin.length;i++){a[i]=bin.charCodeAt(i);}"
                + "return new TextDecoder('utf-8').decode(a);};"
                + "var p={text:dec('" + textB64 + "'),subject:dec('" + subjB64 + "')};"
                + "window.__mwPendingSharedRoute=p;"
                + "window.dispatchEvent(new CustomEvent('mw-open-shared-route',{detail:p}));"
                + "}catch(e){}"
                + "})();";

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().evaluateJavascript(js, null);
            }
        }, 650L);
    }

    private String resolveDisplayName(Uri uri) {
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = cursor.getString(idx);
                    if (name != null && !name.trim().isEmpty()) {
                        return name.trim();
                    }
                }
            }
        } catch (Exception ignored) {
            // fallback
        }
        String seg = uri.getLastPathSegment();
        return (seg != null && !seg.trim().isEmpty()) ? seg.trim() : "ruta.gpx";
    }
}
