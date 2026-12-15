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
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {

    public static final String EXTRA_OPEN_RED_MODE = "mw_open_red_mode";
    private static final int MAX_GPX_BYTES = 4 * 1024 * 1024; // 4 MB max
    private volatile boolean nightVisionImmersive = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MoonWalkerNativePlugin.class);
        super.onCreate(savedInstanceState);
        applySafeSystemBarInsets();
        dispatchRedModeIfRequested(getIntent());
        dispatchIncomingGpxIfPresent(getIntent());
        dispatchIncomingSharedTextIfPresent(getIntent());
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
        dispatchRedModeIfRequested(intent);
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
