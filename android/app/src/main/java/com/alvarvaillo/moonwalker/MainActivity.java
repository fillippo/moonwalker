package com.alvarvaillo.moonwalker;

import android.content.ClipData;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Toast;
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
import java.util.List;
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
        if (!dispatchIncomingGpxIfPresent(getIntent())) {
            dispatchIncomingSharedTextIfPresent(getIntent());
        }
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
        if (!dispatchIncomingGpxIfPresent(intent)) {
            dispatchIncomingSharedTextIfPresent(intent);
        }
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

    @Override
    public void onResume() {
        super.onResume();
        activeInstance = new WeakReference<>(this);
        flushBufferedActivityGps();
        dispatchBatteryStatus();
    }

    private void dispatchBatteryStatus() {
        try {
            IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            Intent bat = registerReceiver(null, filter);
            if (bat == null) return;
            int level = bat.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            int scale = bat.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
            int status = bat.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
            if (level < 0 || scale <= 0) return;
            int pct = Math.round((level * 100f) / scale);
            boolean charging =
                status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL;
            final String js =
                "window.dispatchEvent(new CustomEvent('mw-battery-level',{detail:{levelPct:" +
                pct +
                ",charging:" +
                charging +
                "}}));";
            new Handler(Looper.getMainLooper()).postDelayed(() -> {
                if (bridge != null && bridge.getWebView() != null) {
                    bridge.getWebView().evaluateJavascript(js, null);
                }
            }, 600L);
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void flushBufferedActivityGps() {
        final List<String> buffered = MoonWalkerActivityService.drainPendingGpsJson();
        if (buffered.isEmpty()) return;
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (bridge == null || bridge.getWebView() == null) {
                for (String item : buffered) {
                    MoonWalkerActivityService.enqueuePendingGpsJson(item);
                }
                return;
            }
            for (String json : buffered) {
                String js = "window.dispatchEvent(new CustomEvent('mw-activity-gps',{detail:" + json + "}));";
                bridge.getWebView().evaluateJavascript(js, null);
            }
        }, 700L);
    }

    public static void dispatchActivityGps(
        final double lat,
        final double lon,
        final float accuracy,
        final boolean hasAltitude,
        final double altitude,
        final boolean hasBearing,
        final float bearing,
        final boolean hasSpeed,
        final float speed,
        final long tsUtcMs
    ) {
        final String eleJs = hasAltitude ? String.format(Locale.US, "%.1f", altitude) : "null";
        final String bearingJs = hasBearing ? String.format(Locale.US, "%.1f", bearing) : "null";
        final String speedJs = hasSpeed ? String.format(Locale.US, "%.2f", speed) : "null";
        final String json = String.format(
            Locale.US,
            "{lat:%.6f,lon:%.6f,accuracyM:%.1f,ele:%s,bearingDeg:%s,speedMs:%s,tsUtcMs:%d}",
            lat,
            lon,
            accuracy,
            eleJs,
            bearingJs,
            speedJs,
            tsUtcMs
        );
        final MainActivity act = activeInstance.get();
        if (act == null || act.bridge == null || act.bridge.getWebView() == null) {
            MoonWalkerActivityService.enqueuePendingGpsJson(json);
            return;
        }
        final String js = "window.dispatchEvent(new CustomEvent('mw-activity-gps',{detail:" + json + "}));";
        act.runOnUiThread(() -> {
            if (act.bridge != null && act.bridge.getWebView() != null) {
                act.bridge.getWebView().evaluateJavascript(js, null);
            } else {
                MoonWalkerActivityService.enqueuePendingGpsJson(json);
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
    private boolean dispatchIncomingGpxIfPresent(Intent intent) {
        if (intent == null) return false;
        String action = intent.getAction();
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
            if (uri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0) {
                ClipData.Item item = intent.getClipData().getItemAt(0);
                if (item != null) {
                    uri = item.getUri();
                }
            }
            if (uri != null) {
                // Evitar reprocesar el mismo intent al rotar pantalla
                intent.setData(null);
                intent.setClipData(null);
            }
        } else if (Intent.ACTION_SEND.equals(action)) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                uri = intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
            } else {
                uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            }
            if (uri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0) {
                ClipData.Item item = intent.getClipData().getItemAt(0);
                if (item != null) {
                    uri = item.getUri();
                }
            }
            if (uri != null) {
                intent.removeExtra(Intent.EXTRA_STREAM);
                intent.setClipData(null);
            }
        }
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if (!"content".equalsIgnoreCase(scheme) && !"file".equalsIgnoreCase(scheme)) return false;

        final Uri gpxUri = uri;
        final String fileName = resolveDisplayName(gpxUri);
        final String sourceApp = resolveReferrerAppLabel(fileName);
        final long receivedAtUtcMs = System.currentTimeMillis();
        new Thread(() -> {
            try (InputStream is = getContentResolver().openInputStream(gpxUri)) {
                if (is == null) return;
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int read;
                int total = 0;
                while ((read = is.read(buf)) != -1) {
                    total += read;
                    if (total > MAX_GPX_BYTES) {
                        showGpxToast(localizedGpxTooLargeMessage());
                        return;
                    }
                    bos.write(buf, 0, read);
                }
                byte[] xmlBytes = bos.toByteArray();
                String preview = new String(xmlBytes, 0, Math.min(xmlBytes.length, 8192), StandardCharsets.UTF_8)
                    .replace("\uFEFF", "")
                    .toLowerCase(Locale.ROOT);
                if (!preview.contains("<gpx")) {
                    showGpxToast(localizedGpxOnlyMessage());
                    return;
                }

                String nameB64 = Base64.encodeToString(
                    fileName.getBytes(StandardCharsets.UTF_8),
                    Base64.NO_WRAP
                );
                String xmlB64 = Base64.encodeToString(xmlBytes, Base64.NO_WRAP);
                String sourceB64 = Base64.encodeToString(
                    sourceApp.getBytes(StandardCharsets.UTF_8),
                    Base64.NO_WRAP
                );

                String js =
                    "(function(){"
                        + "try{"
                        + "if(location.href==='about:blank')return 'wait';"
                        + "var dec=function(b){var bin=atob(b);var a=new Uint8Array(bin.length);"
                        + "for(var i=0;i<bin.length;i++){a[i]=bin.charCodeAt(i);}"
                        + "return new TextDecoder('utf-8').decode(a);};"
                        + "var p={name:dec('" + nameB64 + "'),xml:dec('" + xmlB64 + "'),"
                        + "sourceApp:dec('" + sourceB64 + "'),receivedAtUtcMs:" + receivedAtUtcMs + "};"
                        + "if(window.__mwGpxBridgeReady===true){"
                        + "window.dispatchEvent(new CustomEvent('mw-open-gpx',{detail:p}));"
                        + "return 'dispatched';"
                        + "}"
                        + "if(!window.__mwPendingGpx){window.__mwPendingGpx=p;}"
                        + "return 'stored';"
                        + "}catch(e){return 'wait';}"
                        + "})();";

                evaluateWhenWebViewReady(js, 450L, 10);
            } catch (Exception ignored) {
                showGpxToast(localizedGpxOnlyMessage());
            }
        }).start();
        return true;
    }

    private void evaluateWhenWebViewReady(final String js, final long delayMs, final int attemptsLeft) {
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                try {
                    bridge.getWebView().evaluateJavascript(js, result -> {
                        if ("\"dispatched\"".equals(result) || "\"stored\"".equals(result)) {
                            return;
                        }
                        if (attemptsLeft > 0) {
                            evaluateWhenWebViewReady(js, 350L, attemptsLeft - 1);
                        }
                    });
                    return;
                } catch (Exception ignored) {
                    // reintentar abajo
                }
            }
            if (attemptsLeft > 0) {
                evaluateWhenWebViewReady(js, 350L, attemptsLeft - 1);
            }
        }, delayMs);
    }

    private String resolveReferrerAppLabel(String fileName) {
        String pkgLower = "";
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
                Uri ref = getReferrer();
                if (ref != null && "android-app".equalsIgnoreCase(ref.getScheme()) && ref.getHost() != null) {
                    pkgLower = ref.getHost().toLowerCase(Locale.ROOT);
                }
            }
        } catch (Exception ignored) {
            // fallback
        }
        String fnLower = fileName != null ? fileName.toLowerCase(Locale.ROOT) : "";
        String hay = pkgLower + " " + fnLower;
        if (hay.contains("wikiloc")) return "Wikiloc";
        if (hay.contains("komoot")) return "Komoot";
        if (hay.contains("strava")) return "Strava";
        if (hay.contains("alltrails")) return "AllTrails";
        if (hay.contains("gaia")) return "Gaia GPS";
        if (hay.contains("outdooractive")) return "Outdooractive";
        if (hay.contains("gurumaps") || hay.contains("guru_maps")) return "Guru Maps";
        if (hay.contains("footpath")) return "Footpath";
        if (hay.contains("orux")) return "OruxMaps";
        if (hay.contains("osmand")) return "OsmAnd";
        if (hay.contains("garmin")) return "Garmin";
        if (hay.contains("suunto")) return "Suunto";
        if (hay.contains("polar")) return "Polar";
        if (hay.contains("coros")) return "COROS";
        if (hay.contains("twonav")) return "TwoNav";
        if (hay.contains("alpinequest")) return "AlpineQuest";
        if (pkgLower.contains("whatsapp")) return "WhatsApp";
        if (pkgLower.contains("telegram")) return "Telegram";
        if (pkgLower.contains("signal")) return "Signal";
        if (pkgLower.contains("google.android.gm")) return "Gmail";
        if (pkgLower.contains("outlook")) return "Outlook";
        if (pkgLower.contains("google.android.apps.docs")) return "Google Drive";
        if (pkgLower.contains("xplore")) return "X-plore";
        if (pkgLower.contains("files") || pkgLower.contains("documentsui")) return "Archivos";
        return "";
    }

    private void showGpxToast(final String message) {
        runOnUiThread(() -> {
            try {
                Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show();
            } catch (Exception ignored) {
                // ignore
            }
        });
    }

    private String localizedGpxOnlyMessage() {
        String lang = Locale.getDefault().getLanguage().toLowerCase(Locale.ROOT);
        if ("es".equals(lang)) return "MoonWalker solo admite archivos de ruta .gpx o enlaces de ruta.";
        if ("ca".equals(lang)) return "MoonWalker només admet fitxers de ruta .gpx o enllaços de ruta.";
        if ("fr".equals(lang)) return "MoonWalker accepte uniquement les fichiers .gpx ou les liens d'itinéraire.";
        if ("de".equals(lang)) return "MoonWalker unterstützt nur .gpx-Dateien oder Routenlinks.";
        if ("nb".equals(lang) || "no".equals(lang)) return "MoonWalker støtter kun .gpx-filer eller rutelenker.";
        if ("zh".equals(lang)) return "MoonWalker 仅支持 .gpx 路线文件或路线链接。";
        if ("ja".equals(lang)) return "MoonWalker は .gpx ファイルまたはルートリンクのみ対応しています。";
        return "MoonWalker only supports .gpx route files or route links.";
    }

    private String localizedGpxTooLargeMessage() {
        String lang = Locale.getDefault().getLanguage().toLowerCase(Locale.ROOT);
        if ("es".equals(lang)) return "El archivo .gpx supera el límite de 4 MB.";
        if ("ca".equals(lang)) return "El fitxer .gpx supera el límit de 4 MB.";
        if ("fr".equals(lang)) return "Le fichier .gpx dépasse la limite de 4 Mo.";
        if ("de".equals(lang)) return "Die .gpx-Datei überschreitet das Limit von 4 MB.";
        if ("nb".equals(lang) || "no".equals(lang)) return ".gpx-filen overskrider grensen på 4 MB.";
        if ("zh".equals(lang)) return ".gpx 文件超过 4 MB 限制。";
        if ("ja".equals(lang)) return ".gpx ファイルが 4 MB の上限を超えています。";
        return "The .gpx file exceeds the 4 MB limit.";
    }

    private void dispatchIncomingSharedTextIfPresent(Intent intent) {
        if (intent == null) return;
        if (!Intent.ACTION_SEND.equals(intent.getAction())) return;
        String mime = intent.getType();
        if (mime != null && !mime.startsWith("text/") && !"*/*".equals(mime)) return;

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
                + "if(location.href==='about:blank')return 'wait';"
                + "var dec=function(b){var bin=atob(b);var a=new Uint8Array(bin.length);"
                + "for(var i=0;i<bin.length;i++){a[i]=bin.charCodeAt(i);}"
                + "return new TextDecoder('utf-8').decode(a);};"
                + "var p={text:dec('" + textB64 + "'),subject:dec('" + subjB64 + "')};"
                + "if(window.__mwGpxBridgeReady===true){"
                + "window.dispatchEvent(new CustomEvent('mw-open-shared-route',{detail:p}));"
                + "return 'dispatched';"
                + "}"
                + "if(!window.__mwPendingSharedRoute){window.__mwPendingSharedRoute=p;}"
                + "return 'stored';"
                + "}catch(e){return 'wait';}"
                + "})();";

        evaluateWhenWebViewReady(js, 450L, 10);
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
