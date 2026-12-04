import { Capacitor, registerPlugin } from '@capacitor/core';

export interface MoonWalkerLiveSurfacePayload {
  readonly line1: string;
  readonly line2: string;
  readonly locationName: string;
  readonly moonEmoji: string;
  readonly windowRange: string;
  readonly riseSet: string;
  readonly score: number;
  readonly persistentEnabled: boolean;
}

interface MoonWalkerNativePluginAPI {
  getBuildInfo(): Promise<{ isDebuggable: boolean; platform: string }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  syncLiveSurface(payload: MoonWalkerLiveSurfacePayload): Promise<{ synced: boolean }>;
  pinWidget(options: { type: 'compact' | 'card' }): Promise<{ supported: boolean; requested: boolean }>;
  saveAppConfig(options: { json: string }): Promise<{ saved: boolean }>;
  loadAppConfig(): Promise<{ json: string }>;
  shareCard(options: { title: string; text: string; imageBase64?: string }): Promise<{ shared: boolean }>;
  setTorchGestureEnabled(options: { enabled: boolean; brightnessPercent?: number }): Promise<{ active: boolean; maxStrengthLevel?: number }>;
  setTorchBrightness(options: { brightnessPercent: number }): Promise<{ maxStrengthLevel?: number }>;
  toggleTorch(options?: { brightnessPercent?: number }): Promise<{ on: boolean; maxStrengthLevel?: number }>;
}

const MoonWalkerNative = registerPlugin<MoonWalkerNativePluginAPI>('MoonWalkerNative');

/**
 * Devuelve `true` ÚNICAMENTE en compilaciones Debug (`app-debug.apk` en Android o `vite dev` en local).
 * En producción (`app-release.aab`, `app-release.apk` o `workers.dev`) SIEMPRE devuelve `false`.
 */
export async function detectDebugBuild(): Promise<boolean> {
  if (import.meta.env.DEV) {
    return true;
  }
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  try {
    const info = await MoonWalkerNative.getBuildInfo();
    return Boolean(info?.isDebuggable);
  } catch {
    return false;
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        return res === 'granted';
      } catch {
        return false;
      }
    }
    return false;
  }
  try {
    const res = await MoonWalkerNative.requestNotificationPermission();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function syncNativeWidgetsAndStatusBar(
  payload: MoonWalkerLiveSurfacePayload,
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.syncLiveSurface(payload);
  } catch {
    // Silencioso en plataformas sin soporte nativo de widget/notificación persistente
  }
}

export async function requestPinAndroidWidget(
  type: 'compact' | 'card',
): Promise<'requested' | 'unsupported' | 'web'> {
  if (!Capacitor.isNativePlatform()) return 'web';
  try {
    const res = await MoonWalkerNative.pinWidget({ type });
    return res?.requested ? 'requested' : 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export async function saveNativeAppConfigBackup(json: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.saveAppConfig({ json });
  } catch {
    // Silencioso en plataformas sin soporte
  }
}

export async function loadNativeAppConfigBackup(): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const res = await MoonWalkerNative.loadAppConfig();
    return res?.json && res.json.length > 2 ? res.json : null;
  } catch {
    return null;
  }
}

export async function shareNativeWalkCard(options: {
  title: string;
  text: string;
  imageBase64?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.shareCard(options);
    return Boolean(res?.shared);
  } catch {
    return false;
  }
}

export async function syncNativeTorchGesture(
  enabled: boolean,
  brightnessPercent = 100,
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.setTorchGestureEnabled({ enabled, brightnessPercent });
    return Boolean(res?.active);
  } catch {
    return false;
  }
}

export async function setNativeTorchBrightness(brightnessPercent: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.setTorchBrightness({ brightnessPercent });
  } catch {
    // ignore
  }
}

export async function toggleNativeTorch(brightnessPercent = 100): Promise<boolean | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const res = await MoonWalkerNative.toggleTorch({ brightnessPercent });
    return Boolean(res?.on);
  } catch {
    return null;
  }
}

/** Devuelve el emoji lunar más fiel a la fase sinódica (0..1) */
export function phaseToMoonEmoji(phase: number): string {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.06 || p >= 0.94) return '🌑';
  if (p < 0.22) return '🌒';
  if (p < 0.28) return '🌓';
  if (p < 0.44) return '🌔';
  if (p < 0.56) return '🌕';
  if (p < 0.72) return '🌖';
  if (p < 0.78) return '🌗';
  return '🌘';
}
