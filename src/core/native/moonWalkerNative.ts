import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';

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

export interface MoonWalkerEphemerisNotificationPayload {
  readonly enabled: boolean;
  readonly title: string;
  readonly body: string;
  readonly signature: string;
}

export interface NativeWalkReminderItem {
  readonly triggerAtUtcMs: number;
  readonly title: string;
  readonly body: string;
}

export interface NativeLocationResult {
  readonly ok: boolean;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly city?: string;
  readonly region?: string;
  readonly reason?: string;
}

interface MoonWalkerNativePluginAPI {
  getBuildInfo(): Promise<{ isDebuggable: boolean; platform: string }>;
  setNightVisionImmersive(options: { enabled: boolean }): Promise<{ immersive: boolean }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  syncLiveSurface(payload: MoonWalkerLiveSurfacePayload): Promise<{ synced: boolean }>;
  syncEphemerisNotification(payload: MoonWalkerEphemerisNotificationPayload): Promise<{ synced: boolean }>;
  syncScoreAlertNotification(payload: MoonWalkerEphemerisNotificationPayload): Promise<{ synced: boolean }>;
  openBatterySettings(): Promise<{ opened: boolean }>;
  pinWidget(options: { type: 'compact' | 'card' }): Promise<{ supported: boolean; requested: boolean }>;
  saveAppConfig(options: { json: string }): Promise<{ saved: boolean }>;
  loadAppConfig(): Promise<{ json: string }>;
  shareCard(options: { title: string; text: string; imageBase64?: string }): Promise<{ shared: boolean }>;
  shareFile(options: {
    fileName: string;
    content: string;
    mimeType?: string;
    title?: string;
    text?: string;
  }): Promise<{ shared: boolean }>;
  openCalendarEvent(options: {
    title: string;
    description: string;
    location: string;
    startUtcMs: number;
    endUtcMs: number;
    chooserTitle?: string;
  }): Promise<{ opened: boolean }>;
  openIcsFile(options: {
    fileName: string;
    icsContent: string;
    chooserTitle?: string;
  }): Promise<{ opened: boolean }>;
  scheduleWalkReminders(options: {
    reminders: readonly NativeWalkReminderItem[];
  }): Promise<{ scheduled: number }>;
  setTorchGestureEnabled(options: {
    enabled: boolean;
    brightnessPercent?: number;
    onlyDuringActivity?: boolean;
    activityActive?: boolean;
  }): Promise<{ active: boolean; maxStrengthLevel?: number }>;
  setTorchBrightness(options: { brightnessPercent: number }): Promise<{ maxStrengthLevel?: number }>;
  toggleTorch(options?: { brightnessPercent?: number }): Promise<{ on: boolean; maxStrengthLevel?: number }>;
  getCurrentLocation(): Promise<NativeLocationResult>;
  startCompassAccuracyMonitor(): Promise<{ started: boolean }>;
  stopCompassAccuracyMonitor(): Promise<{ stopped: boolean }>;
  startActivityTracking(options?: {
    title?: string;
    body?: string;
    stopLabel?: string;
  }): Promise<{ active: boolean; reason?: string }>;
  stopActivityTracking(): Promise<{ active: boolean }>;
  showActivityHazardAlert(options: {
    title: string;
    subtitle: string;
    kind: string;
    isDanger: boolean;
    relBearingDeg: number;
    wedgeSpanDeg: number;
    vibratePattern: 'danger' | 'terrain' | 'light';
    torchLabel?: string;
    muteLabel?: string;
  }): Promise<{ shown: boolean }>;
  dismissActivityHazardAlert(): Promise<{ dismissed: boolean }>;
  moveAppToBackground(): Promise<{ moved: boolean }>;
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

/**
 * En Modo Rojo OLED oculta la barra de estado blanca superior (hora/batería) para evitar
 * deslumbramiento en la oscuridad. Al deslizar desde el borde superior aparece temporalmente.
 */
export async function syncNativeNightVisionImmersive(enabled: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (Capacitor.getPlatform() === 'ios') {
      if (enabled) {
        await StatusBar.hide();
      } else {
        await StatusBar.show();
      }
      return;
    }
    await MoonWalkerNative.setNightVisionImmersive({ enabled });
  } catch {
    // Silencioso en plataformas sin soporte nativo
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

const WEB_EPHEMERIS_SIG_KEY = 'mw_web_ephemeris_sig_v1';
const WEB_SCORE_ALERT_SIG_KEY = 'mw_web_score_alert_sig_v1';

export async function syncNativeScoreAlertNotification(
  payload: MoonWalkerEphemerisNotificationPayload,
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await MoonWalkerNative.syncScoreAlertNotification(payload);
    } catch {
      // Silencioso si no hay soporte nativo
    }
    return;
  }

  if (!payload.enabled || !payload.body.trim() || typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') return;
  try {
    const prev = window.localStorage.getItem(WEB_SCORE_ALERT_SIG_KEY);
    if (prev === payload.signature) return;
    new Notification(payload.title, { body: payload.body });
    window.localStorage.setItem(WEB_SCORE_ALERT_SIG_KEY, payload.signature);
  } catch {
    // ignore
  }
}

export async function syncNativeEphemerisNotification(
  payload: MoonWalkerEphemerisNotificationPayload,
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await MoonWalkerNative.syncEphemerisNotification(payload);
    } catch {
      // Silencioso si no hay soporte nativo
    }
    return;
  }

  if (!payload.enabled || !payload.body.trim() || typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') return;
  try {
    const prev = window.localStorage.getItem(WEB_EPHEMERIS_SIG_KEY);
    if (prev === payload.signature) return;
    new Notification(payload.title, { body: payload.body, silent: true });
    window.localStorage.setItem(WEB_EPHEMERIS_SIG_KEY, payload.signature);
  } catch {
    // ignore
  }
}

export async function openNativeBatterySettings(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.openBatterySettings();
    return Boolean(res?.opened);
  } catch {
    return false;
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

export async function shareNativeFile(options: {
  fileName: string;
  content: string;
  mimeType?: string;
  title?: string;
  text?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.shareFile(options);
    return Boolean(res?.shared);
  } catch {
    return false;
  }
}

export async function openNativeCalendarEvent(options: {
  title: string;
  description: string;
  location: string;
  startUtcMs: number;
  endUtcMs: number;
  chooserTitle?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.openCalendarEvent(options);
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function openNativeIcsFile(options: {
  fileName: string;
  icsContent: string;
  chooserTitle?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.openIcsFile(options);
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function scheduleNativeWalkReminders(
  reminders: readonly NativeWalkReminderItem[],
): Promise<number> {
  if (!Capacitor.isNativePlatform() || reminders.length === 0) return 0;
  try {
    const res = await MoonWalkerNative.scheduleWalkReminders({ reminders });
    return typeof res?.scheduled === 'number' ? res.scheduled : 0;
  } catch {
    return 0;
  }
}

export async function syncNativeTorchGesture(
  enabled: boolean,
  brightnessPercent = 100,
  options?: { onlyDuringActivity?: boolean; activityActive?: boolean },
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.setTorchGestureEnabled({
      enabled,
      brightnessPercent,
      onlyDuringActivity: options?.onlyDuringActivity,
      activityActive: options?.activityActive,
    });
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

export async function getNativeCurrentLocation(): Promise<NativeLocationResult | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await MoonWalkerNative.getCurrentLocation();
  } catch {
    return null;
  }
}

export async function startNativeCompassAccuracyMonitor(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.startCompassAccuracyMonitor();
    return Boolean(res?.started);
  } catch {
    return false;
  }
}

export async function stopNativeCompassAccuracyMonitor(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.stopCompassAccuracyMonitor();
  } catch {
    // ignore
  }
}

export async function startNativeActivityTracking(options?: {
  title?: string;
  body?: string;
  stopLabel?: string;
}): Promise<{ active: boolean; reason?: string }> {
  if (!Capacitor.isNativePlatform()) return { active: false, reason: 'web' };
  try {
    return await MoonWalkerNative.startActivityTracking(options);
  } catch {
    return { active: false };
  }
}

export async function stopNativeActivityTracking(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.stopActivityTracking();
  } catch {
    // ignore
  }
}

export async function showNativeActivityHazardAlert(options: {
  title: string;
  subtitle: string;
  kind: string;
  isDanger: boolean;
  relBearingDeg: number;
  wedgeSpanDeg: number;
  vibratePattern: 'danger' | 'terrain' | 'light';
  torchLabel?: string;
  muteLabel?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.showActivityHazardAlert(options);
    return Boolean(res?.shown);
  } catch {
    return false;
  }
}

export async function dismissNativeActivityHazardAlert(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await MoonWalkerNative.dismissActivityHazardAlert();
  } catch {
    // ignore
  }
}

export async function moveNativeAppToBackground(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await MoonWalkerNative.moveAppToBackground();
    return Boolean(res?.moved);
  } catch {
    return false;
  }
}

export interface ApproximateGeoLocation {
  readonly latitude: number;
  readonly longitude: number;
  readonly city: string;
  readonly region: string;
  readonly country?: string;
}

function resolveGeoEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if (
      (protocol === 'https:' || protocol === 'http:') &&
      hostname.endsWith('.workers.dev')
    ) {
      return '/api/geo';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/geo';
}

/**
 * Detecta la ciudad y coordenadas aproximadas (~1,1 km) del usuario en cualquier país del mundo
 * mediante el borde de Cloudflare (`/api/geo`), sin requerir permisos ni almacenar IP.
 */
export async function detectApproximateGeoLocation(): Promise<ApproximateGeoLocation | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(resolveGeoEndpoint(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ApproximateGeoLocation>;
    if (
      typeof data.latitude === 'number' &&
      Number.isFinite(data.latitude) &&
      typeof data.longitude === 'number' &&
      Number.isFinite(data.longitude)
    ) {
      return {
        latitude: Number(data.latitude.toFixed(4)),
        longitude: Number(data.longitude.toFixed(4)),
        city: typeof data.city === 'string' && data.city.trim() ? data.city.trim() : '',
        region: typeof data.region === 'string' ? data.region.trim() : '',
        country: typeof data.country === 'string' ? data.country.trim() : undefined,
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Obtiene la ubicación actual del dispositivo de forma fiable en Android nativo, iOS y Web:
 * 1) En Android nativo pide permisos reales del sistema y usa LocationManager + Geocoder (ciudad real).
 * 2) En Web/iOS usa `navigator.geolocation` enriquecido con el nombre de ciudad cercano si coincide.
 */
export async function getDeviceCurrentLocation(fallbackName: string): Promise<{
  ok: true;
  latitude: number;
  longitude: number;
  name: string;
  region: string;
} | {
  ok: false;
  reason: 'denied' | 'unavailable';
}> {
  if (Capacitor.isNativePlatform()) {
    const nativeRes = await getNativeCurrentLocation();
    if (
      nativeRes?.ok &&
      typeof nativeRes.latitude === 'number' &&
      typeof nativeRes.longitude === 'number'
    ) {
      const lat = Number(nativeRes.latitude.toFixed(4));
      const lon = Number(nativeRes.longitude.toFixed(4));
      const approx =
        !nativeRes.city
          ? await detectApproximateGeoLocation()
          : null;
      const approxMatches =
        approx !== null &&
        Math.abs(approx.latitude - lat) < 0.7 &&
        Math.abs(approx.longitude - lon) < 0.7;
      const name = nativeRes.city || (approxMatches && approx.city ? approx.city : fallbackName);
      const region =
        nativeRes.region ||
        (approxMatches && approx.region ? approx.region : `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`);
      return { ok: true, latitude: lat, longitude: lon, name, region };
    }
    if (nativeRes && nativeRes.reason === 'denied') {
      return { ok: false, reason: 'denied' };
    }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { ok: false, reason: 'unavailable' };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const approx = await detectApproximateGeoLocation();
        const approxMatches =
          approx !== null &&
          Math.abs(approx.latitude - lat) < 0.7 &&
          Math.abs(approx.longitude - lon) < 0.7;
        resolve({
          ok: true,
          latitude: lat,
          longitude: lon,
          name: approxMatches && approx.city ? approx.city : fallbackName,
          region:
            approxMatches && approx.region
              ? approx.region
              : `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
        });
      },
      (err) => {
        resolve({ ok: false, reason: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable' });
      },
      { enableHighAccuracy: false, timeout: 8_000, maximumAge: 600_000 },
    );
  });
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
