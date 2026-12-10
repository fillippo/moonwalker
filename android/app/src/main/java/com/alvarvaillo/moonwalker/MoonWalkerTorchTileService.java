package com.alvarvaillo.moonwalker;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;
import androidx.annotation.RequiresApi;
import androidx.core.content.ContextCompat;

/**
 * Acceso rápido en la cortina superior de Android (Quick Settings Tile):
 * Activa o detiene la linterna por doble giro de muñeca en 1 toque sin abrir MoonWalker (MoonWalker Pro).
 */
@RequiresApi(api = Build.VERSION_CODES.N)
public class MoonWalkerTorchTileService extends TileService {

    public static final String PREF_KEY_TORCH_PRO_UNLOCKED = "torch_pro_unlocked";

    @Override
    public void onStartListening() {
        super.onStartListening();
        syncTileVisualState();
    }

    @Override
    public void onClick() {
        super.onClick();
        SharedPreferences prefs = getSharedPreferences(
            MoonWalkerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        boolean proUnlocked = prefs.getBoolean(PREF_KEY_TORCH_PRO_UNLOCKED, false);

        if (!proUnlocked) {
            openMainActivity(false);
            return;
        }

        Intent serviceIntent = new Intent(this, MoonWalkerTorchGestureService.class);
        if (MoonWalkerTorchGestureService.isServiceActive()) {
            stopService(serviceIntent);
        } else {
            try {
                ContextCompat.startForegroundService(this, serviceIntent);
            } catch (Exception e) {
                openMainActivity(false);
            }
        }
        syncTileVisualState();
    }

    private void syncTileVisualState() {
        Tile tile = getQsTile();
        if (tile == null) return;
        boolean active = MoonWalkerTorchGestureService.isServiceActive();
        tile.setState(active ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.setSubtitle(active ? "Activa" : "Apagada");
        }
        tile.updateTile();
    }

    @SuppressWarnings("deprecation")
    private void openMainActivity(boolean openRedMode) {
        Intent intent = new Intent(this, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (openRedMode) {
            intent.putExtra(MainActivity.EXTRA_OPEN_RED_MODE, true);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            PendingIntent pi = PendingIntent.getActivity(
                this,
                4110,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            startActivityAndCollapse(pi);
        } else {
            startActivityAndCollapse(intent);
        }
    }
}
