import { useEffect, useState } from 'react';

export interface BatteryStatus {
  readonly levelPct: number | null;
  readonly charging: boolean | null;
}

export const LOW_BATTERY_THRESHOLD_PCT = 20;
export const LOW_BATTERY_AUTOSAVE_KEY = 'moonwalker_low_battery_autosave_v1';

export function shouldTriggerLowBatteryAutosave(
  levelPct: number | null,
  charging: boolean | null,
  alreadyTriggered: boolean,
  breadcrumbCount: number,
): boolean {
  if (alreadyTriggered || breadcrumbCount < 2) return false;
  if (typeof levelPct !== 'number' || !Number.isFinite(levelPct)) return false;
  if (charging === true) return false;
  return levelPct <= LOW_BATTERY_THRESHOLD_PCT;
}

export function saveLowBatteryGpxDraft(xml: string, name: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      LOW_BATTERY_AUTOSAVE_KEY,
      JSON.stringify({ name, xml, savedAtUtcMs: Date.now() }),
    );
    return true;
  } catch {
    return false;
  }
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  }>;
}

/**
 * Monitor de batería multiplataforma:
 * - Android / Chrome WebView: `navigator.getBattery()` + evento nativo `mw-battery-level`.
 * - iOS WKWebView: escucha `mw-battery-level` cuando el bridge nativo Swift (`UIDevice`) está conectado.
 */
export function useBatteryStatus(active: boolean): BatteryStatus {
  const [status, setStatus] = useState<BatteryStatus>({ levelPct: null, charging: null });

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const onNativeBattery = (ev: Event) => {
      const detail = (ev as CustomEvent<{ levelPct?: number; charging?: boolean }>).detail;
      if (typeof detail?.levelPct === 'number' && Number.isFinite(detail.levelPct)) {
        setStatus({
          levelPct: Math.max(0, Math.min(100, Math.round(detail.levelPct))),
          charging: typeof detail.charging === 'boolean' ? detail.charging : null,
        });
      }
    };
    window.addEventListener('mw-battery-level', onNativeBattery);

    let cancelled = false;
    let cleanupWebBattery: (() => void) | null = null;
    const nav = navigator as NavigatorWithBattery;
    if (typeof nav.getBattery === 'function') {
      void nav
        .getBattery()
        .then((bat) => {
          if (cancelled) return;
          const update = () => {
            if (cancelled) return;
            setStatus({
              levelPct: Math.max(0, Math.min(100, Math.round(bat.level * 100))),
              charging: Boolean(bat.charging),
            });
          };
          update();
          bat.addEventListener?.('levelchange', update);
          bat.addEventListener?.('chargingchange', update);
          cleanupWebBattery = () => {
            bat.removeEventListener?.('levelchange', update);
            bat.removeEventListener?.('chargingchange', update);
          };
        })
        .catch(() => {
          // Entorno sin Battery Status API (p. ej. iOS Safari)
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('mw-battery-level', onNativeBattery);
      cleanupWebBattery?.();
    };
  }, [active]);

  return status;
}
