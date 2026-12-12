/**
 * Utilidades de tiempo (UTC Strict -> Local solo en UI), Noche Operativa
 * y formateo localizado de azimut/altitud/duración.
 */

import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import { getLocaleTag, type AppLanguage } from '@/core/i18n/translations';

export interface OperationalNightBounds {
  /** 12:00 PM local del día seleccionado (almacenado como epoch UTC ms) */
  readonly startUtcMs: number;
  /** 12:00 PM local del día siguiente (almacenado como epoch UTC ms) */
  readonly endUtcMs: number;
  /** Clave de fecha local YYYY-MM-DD de inicio de la noche */
  readonly nightDateKey: string;
}

/**
 * Calcula los límites de la "Noche Operativa" para una fecha dada:
 * Bloque continuo de 12:00 PM local del día seleccionado a 12:00 PM local del día siguiente.
 * Si la fecha de referencia es anterior a las 12:00 PM local y `autoAlignToActiveNight` es true,
 * pertenece a la Noche Operativa que comenzó el día anterior.
 */
export function getOperationalNightBounds(
  referenceDate: Date = new Date(),
  autoAlignToActiveNight = true,
): OperationalNightBounds {
  const localYear = referenceDate.getFullYear();
  const localMonth = referenceDate.getMonth();
  const localDay = referenceDate.getDate();
  const localHour = referenceDate.getHours();

  // Antes de las 07:00 de la madrugada la noche en curso aún corresponde a la Noche Operativa
  // que comenzó ayer; a partir de las 07:00 ya planificamos la noche que viene hoy.
  const dayOffset = autoAlignToActiveNight && localHour < 7 ? -1 : 0;

  const startLocal = new Date(localYear, localMonth, localDay + dayOffset, 12, 0, 0, 0);
  const endLocal = new Date(localYear, localMonth, localDay + dayOffset + 1, 12, 0, 0, 0);

  const y = startLocal.getFullYear();
  const m = String(startLocal.getMonth() + 1).padStart(2, '0');
  const d = String(startLocal.getDate()).padStart(2, '0');

  return {
    startUtcMs: startLocal.getTime(),
    endUtcMs: endLocal.getTime(),
    nightDateKey: `${y}-${m}-${d}`,
  };
}

/** Formatea un instante UTC (ms) en hora local HH:mm */
export function formatLocalTime(utcMs: number, lang: AppLanguage = getActiveLanguage()): string {
  const date = new Date(utcMs);
  return date.toLocaleTimeString(getLocaleTag(lang), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** Formatea un instante UTC (ms) en fecha legible corta, ej. "Lun 30 Nov" */
export function formatLocalShortDate(
  utcMs: number,
  lang: AppLanguage = getActiveLanguage(),
): string {
  const date = new Date(utcMs);
  const formatted = date.toLocaleDateString(getLocaleTag(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Diferencia en días naturales locales respecto a hoy (0 = hoy, +1 = mañana, -1 = ayer) */
export function getCalendarDayOffsetFromToday(utcMs: number, nowMs = Date.now()): number {
  const target = new Date(utcMs);
  const now = new Date(nowMs);
  const targetMidnightUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const nowMidnightUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetMidnightUtc - nowMidnightUtc) / 86_400_000);
}

/**
 * Formatea fecha corta con diferencia entre paréntesis cuando NO es hoy:
 * - Hoy -> `{ label: "Mar, 8 dic", dayOffset: 0, isToday: true }`
 * - Mañana -> `{ label: "Mié, 9 dic (+1)", dayOffset: 1, isToday: false }`
 */
export function formatShortDateWithOffset(
  utcMs: number,
  lang: AppLanguage = getActiveLanguage(),
  nowMs = Date.now(),
): { readonly label: string; readonly dayOffset: number; readonly isToday: boolean } {
  const base = formatLocalShortDate(utcMs, lang);
  const dayOffset = getCalendarDayOffsetFromToday(utcMs, nowMs);
  const isToday = dayOffset === 0;
  const label = isToday ? base : `${base} (${dayOffset > 0 ? `+${dayOffset}` : dayOffset})`;
  return { label, dayOffset, isToday };
}

/** Formatea una duración en minutos como "3h 25m" o "45m" */
export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

const CARDINAL_DIRECTIONS_16_BY_LANG: Record<AppLanguage, readonly string[]> = {
  es: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
  ca: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
  en: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
  fr: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'],
  de: ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
  no: ['N', 'NNØ', 'NØ', 'ØNØ', 'Ø', 'ØSØ', 'SØ', 'SSØ', 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV'],
  zh: ['北', '北东北', '东北', '东东北', '东', '东东南', '东南', '南东南', '南', '南西南', '西南', '西西南', '西', '西西北', '西北', '北西北'],
  ja: ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'],
};

/** Normaliza un ángulo en grados al rango [0, 360) */
export function normalizeDegrees(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/** Convierte un azimut en grados (0° = N, 90° = E, 180° = S, 270° = O/W) a punto cardinal */
export function azimuthToCardinal(
  azimuthDeg: number,
  precision: 8 | 16 = 8,
  lang: AppLanguage = getActiveLanguage(),
): string {
  const normalized = normalizeDegrees(azimuthDeg);
  if (precision === 16) {
    const idx = Math.round(normalized / 22.5) % 16;
    return CARDINAL_DIRECTIONS_16_BY_LANG[lang][idx];
  }
  const idx = Math.round(normalized / 45) % 8;
  return getTranslations(lang).cardinals8[idx];
}

/** Formatea altitud con signo explícito, ej. "+42.5°" o "-14.2°" */
export function formatAltitudeDeg(altitudeDeg: number): string {
  const rounded = Number(altitudeDeg.toFixed(1));
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1)}°`;
}

/** Formatea azimut completo, ej. "138° SE" */
export function formatAzimuth(azimuthDeg: number, lang: AppLanguage = getActiveLanguage()): string {
  const norm = Math.round(normalizeDegrees(azimuthDeg)) % 360;
  return `${norm}° ${azimuthToCardinal(norm, 8, lang)}`;
}

/** Clave de caché geoespacial redondeada a 2 decimales (~1.1 km) */
export function buildGeospatialCacheKey(latitude: number, longitude: number): string {
  return `weather_${latitude.toFixed(2)}_${longitude.toFixed(2)}`;
}
