/**
 * Enlaces profundos interactivos (WhatsApp / Telegram / Web / App Links),
 * navegación «Cómo llegar» (Maps / OsmAnd) y envío de posición GPS de seguridad en montaña.
 */

import { Capacitor } from '@capacitor/core';
import type { AppLanguage } from '@/core/i18n/translations';
import {
  getDeviceCurrentLocation,
  shareNativeWalkCard,
} from '@/core/native/moonWalkerNative';
import type { SavedLocation } from '@/domain/models';

export const MOONWALKER_PUBLIC_ORIGIN = 'https://moonwalker.alvarvaillo.workers.dev';

export interface DeepLinkTarget {
  readonly latitude: number;
  readonly longitude: number;
  readonly name: string;
  readonly region?: string;
  readonly dateIso?: string;
  readonly utcMs?: number;
}

export interface ParsedMoonWalkerDeepLink {
  readonly location?: SavedLocation;
  readonly dateIso?: string;
  readonly utcMs?: number;
  readonly activateRedMode?: boolean;
}

/**
 * Construye una URL compartible que abre MoonWalker exactamente en la ubicación, fecha y hora indicadas.
 */
export function buildMoonWalkerDeepLink(target: DeepLinkTarget): string {
  const url = new URL(MOONWALKER_PUBLIC_ORIGIN);
  url.searchParams.set('lat', target.latitude.toFixed(4));
  url.searchParams.set('lon', target.longitude.toFixed(4));
  if (target.name.trim()) {
    url.searchParams.set('name', target.name.trim().slice(0, 60));
  }
  if (target.region?.trim()) {
    url.searchParams.set('reg', target.region.trim().slice(0, 60));
  }
  if (target.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(target.dateIso)) {
    url.searchParams.set('date', target.dateIso);
  }
  if (typeof target.utcMs === 'number' && Number.isFinite(target.utcMs) && target.utcMs > 0) {
    url.searchParams.set('t', String(Math.round(target.utcMs)));
  }
  return url.toString();
}

/**
 * Parsea los parámetros de un enlace profundo entrante (`?lat=&lon=&name=&date=&t=&red=1`).
 */
export function parseMoonWalkerDeepLink(search: string): ParsedMoonWalkerDeepLink | null {
  if (!search || search.length < 3) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const activateRedMode = params.get('red') === '1' || params.get('red') === 'true';

  const rawLat = params.get('lat');
  const rawLon = params.get('lon');
  let location: SavedLocation | undefined;

  if (rawLat !== null && rawLon !== null) {
    const lat = Number(rawLat);
    const lon = Number(rawLon);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      lat >= -89 &&
      lat <= 89 &&
      lon >= -180 &&
      lon <= 180
    ) {
      const name = (params.get('name') ?? '').trim().slice(0, 60) || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
      const region = (params.get('reg') ?? '').trim().slice(0, 60) || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
      location = {
        id: `link_${lat.toFixed(3)}_${lon.toFixed(3)}`,
        name,
        region,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lon.toFixed(4)),
      };
    }
  }

  const rawDate = params.get('date') ?? undefined;
  const dateIso = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;

  const rawT = params.get('t');
  const parsedT = rawT !== null ? Number(rawT) : NaN;
  const utcMs = Number.isFinite(parsedT) && parsedT > 946_684_800_000 ? parsedT : undefined;

  if (!location && !dateIso && !utcMs && !activateRedMode) {
    return null;
  }

  return { location, dateIso, utcMs, activateRedMode };
}

/**
 * Abre la navegación nativa («Cómo llegar») en Google Maps / Apple Maps / OsmAnd.
 */
export function openExternalDirections(latitude: number, longitude: number, label?: string): void {
  if (typeof window === 'undefined') return;
  const latStr = latitude.toFixed(5);
  const lonStr = longitude.toFixed(5);
  const platform = Capacitor.getPlatform();

  if (platform === 'ios') {
    const q = label ? `&q=${encodeURIComponent(label)}` : '';
    window.open(`https://maps.apple.com/?daddr=${latStr},${lonStr}${q}`, '_blank', 'noopener,noreferrer');
    return;
  }

  // En Android (abre selector/app Google Maps o OsmAnd) y en Web
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latStr},${lonStr}`;
  window.open(mapsUrl, '_blank', 'noopener,noreferrer');
}

const GPS_SAFETY_PREFIX: Record<AppLanguage, string> = {
  es: '📍 Mi posición GPS actual (MoonWalker):',
  ca: '📍 La meva posició GPS actual (MoonWalker):',
  en: '📍 My current GPS location (MoonWalker):',
  fr: '📍 Ma position GPS actuelle (MoonWalker) :',
  de: '📍 Meine aktuelle GPS-Position (MoonWalker):',
  no: '📍 Min nåværende GPS-posisjon (MoonWalker):',
  zh: '📍 我当前的 GPS 位置 (MoonWalker)：',
  ja: '📍 現在のGPS位置情報 (MoonWalker)：',
};

/**
 * Seguridad en montaña (100 % gratis en Base y Pro):
 * Obtiene la posición GPS real del dispositivo y la comparte en 1 toque por WhatsApp / SMS / Share nativo.
 */
export async function shareSafetyGpsPosition(
  lang: AppLanguage,
  fallbackLocation?: SavedLocation,
): Promise<'shared' | 'copied' | 'failed'> {
  const deviceLoc = await getDeviceCurrentLocation('GPS');
  const lat = deviceLoc.ok ? deviceLoc.latitude : fallbackLocation?.latitude;
  const lon = deviceLoc.ok ? deviceLoc.longitude : fallbackLocation?.longitude;
  if (lat === undefined || lon === undefined) return 'failed';

  const coordsText = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  const mapUrl = `https://maps.google.com/?q=${lat.toFixed(5)},${lon.toFixed(5)}`;
  const placeLine = deviceLoc.ok && deviceLoc.name !== 'GPS' ? `\n${deviceLoc.name}` : '';
  const text = `${GPS_SAFETY_PREFIX[lang] ?? GPS_SAFETY_PREFIX.en}${placeLine}\n${coordsText}\n${mapUrl}`;

  if (Capacitor.isNativePlatform()) {
    const ok = await shareNativeWalkCard({ title: 'MoonWalker GPS', text });
    if (ok) return 'shared';
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'MoonWalker GPS', text });
      return 'shared';
    } catch {
      // Usuario canceló o navegador restringido -> continuar a portapapeles
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      // ignore
    }
  }

  if (typeof window !== 'undefined') {
    window.location.href = `sms:?body=${encodeURIComponent(text)}`;
    return 'shared';
  }
  return 'failed';
}

/**
 * Genera la URL de suscripción de calendario vivo (`webcal://` o `https://`) servido por Cloudflare Worker.
 */
export function buildWebcalEphemeridesUrl(
  location: SavedLocation,
  lang: AppLanguage,
  scheme: 'webcal' | 'https' = 'webcal',
): string {
  const url = new URL(`${MOONWALKER_PUBLIC_ORIGIN}/api/ephemerides.ics`);
  url.searchParams.set('lat', location.latitude.toFixed(2));
  url.searchParams.set('lon', location.longitude.toFixed(2));
  url.searchParams.set('lang', lang);
  url.searchParams.set('name', location.name.slice(0, 50));
  return scheme === 'webcal' ? url.toString().replace(/^https:/, 'webcal:') : url.toString();
}
