/**
 * Utilidades de tiempo (UTC Strict -> Hora local de la ubicación seleccionada en UI),
 * Noche Operativa y formateo localizado de azimut/altitud/duración.
 */

import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import { getLocaleTag, type AppLanguage } from '@/core/i18n/translations';

export interface OperationalNightBounds {
  /** 12:00 PM local de la ubicación en el día seleccionado (epoch UTC ms) */
  readonly startUtcMs: number;
  /** 12:00 PM local de la ubicación en el día siguiente (epoch UTC ms) */
  readonly endUtcMs: number;
  /** Clave de fecha local YYYY-MM-DD de inicio de la noche en la ubicación */
  readonly nightDateKey: string;
}

let activeTimeZone: string | undefined;

export function isValidTimeZone(tz: string | undefined): tz is string {
  if (!tz || typeof tz !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function setActiveTimeZone(tz: string | undefined): void {
  activeTimeZone = isValidTimeZone(tz) ? tz : undefined;
}

export function getActiveTimeZone(): string | undefined {
  return activeTimeZone;
}

/**
 * Resuelve la zona horaria de una ubicación:
 * 1) Si trae IANA explícita (`location.timeZone`, p. ej. "Asia/Yakutsk"), la usa directamente.
 * 2) Si está cerca del huso horario actual del móvil (±1 h longitudinal), usa el huso IANA del móvil
 *    (mantiene horario de verano/invierno exacto).
 * 3) Si está en otro país/huso sin metadato previo, calcula inmediatamente un huso offline exacto
 *    al meridiano (`Etc/GMT±N`, p. ej. Yakutsk 129.7° E -> Etc/GMT-9 = UTC+9) mientras se enriquece.
 */
export function resolveLocationTimeZone(location: {
  readonly latitude?: number;
  readonly longitude: number;
  readonly timeZone?: string;
}): string | undefined {
  if (isValidTimeZone(location.timeZone)) {
    return location.timeZone;
  }
  const approxOffsetHours = Math.max(-12, Math.min(14, Math.round(location.longitude / 15)));
  try {
    const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const deviceOffsetHours = -new Date().getTimezoneOffset() / 60;
    if (isValidTimeZone(deviceTz) && Math.abs(approxOffsetHours - deviceOffsetHours) <= 1) {
      return deviceTz;
    }
  } catch {
    // Continuar con fallback de longitud
  }
  if (approxOffsetHours === 0) return 'UTC';
  // Convención POSIX Etc/GMT: signo invertido (UTC+9 = Etc/GMT-9, UTC-5 = Etc/GMT+5)
  const etcTz = approxOffsetHours > 0
    ? `Etc/GMT-${approxOffsetHours}`
    : `Etc/GMT+${Math.abs(approxOffsetHours)}`;
  return isValidTimeZone(etcTz) ? etcTz : 'UTC';
}

interface ZonedDateParts {
  readonly year: number;
  readonly month: number; // 1..12
  readonly day: number; // 1..31
  readonly hour: number; // 0..23
  readonly minute: number; // 0..59
}

function getZonedParts(utcMs: number, timeZone?: string): ZonedDateParts {
  if (!timeZone) {
    const d = new Date(utcMs);
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
      hour: d.getHours(),
      minute: d.getMinutes(),
    };
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcMs));

  let year = 1970;
  let month = 1;
  let day = 1;
  let hour = 0;
  let minute = 0;
  for (const p of parts) {
    if (p.type === 'year') year = Number(p.value);
    else if (p.type === 'month') month = Number(p.value);
    else if (p.type === 'day') day = Number(p.value);
    else if (p.type === 'hour') hour = Number(p.value) % 24;
    else if (p.type === 'minute') minute = Number(p.value);
  }
  return { year, month, day, hour, minute };
}

function getTimeZoneOffsetMs(utcMs: number, timeZone?: string): number {
  if (!timeZone) return -new Date(utcMs).getTimezoneOffset() * 60_000;
  const p = getZonedParts(utcMs, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
  const roundedInput = Math.floor(utcMs / 60_000) * 60_000;
  return asUtc - roundedInput;
}

function zonedWallClockToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone?: string,
): number {
  if (!timeZone) {
    return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
  }
  const approxUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const off1 = getTimeZoneOffsetMs(approxUtc, timeZone);
  const guess1 = approxUtc - off1;
  const off2 = getTimeZoneOffsetMs(guess1, timeZone);
  return approxUtc - off2;
}

/** Clave YYYY-MM-DD del instante en la zona horaria activa (o indicada) */
export function getLocalDateKey(
  utcMs: number,
  timeZone: string | undefined = activeTimeZone,
): string {
  const p = getZonedParts(utcMs, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Construye un Date que representa las 12:00 locales de `YYYY-MM-DD` en la zona horaria activa */
export function parseDateIsoAtNoon(
  dateIso: string,
  timeZone: string | undefined = activeTimeZone,
): Date {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(zonedWallClockToUtcMs(y || 2026, m || 1, d || 1, 12, 0, timeZone));
}

/** Devuelve una etiqueta corta del huso horario de la ubicación (ej. "UTC+9", "UTC-5") */
export function getTimeZoneOffsetLabel(
  utcMs: number = Date.now(),
  timeZone: string | undefined = activeTimeZone,
): string {
  const offsetMin = Math.round(getTimeZoneOffsetMs(utcMs, timeZone) / 60_000);
  if (offsetMin === 0) return 'UTC';
  const sign = offsetMin > 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const h = Math.floor(absMin / 60);
  const m = absMin % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

/** true si el huso horario de la ubicación difiere del reloj actual del dispositivo */
export function isDifferentFromDeviceTimeZone(
  utcMs: number = Date.now(),
  timeZone: string | undefined = activeTimeZone,
): boolean {
  if (!timeZone) return false;
  const locOffMin = Math.round(getTimeZoneOffsetMs(utcMs, timeZone) / 60_000);
  const devOffMin = -new Date(utcMs).getTimezoneOffset();
  return Math.abs(locOffMin - devOffMin) >= 15;
}

/**
 * Calcula los límites de la "Noche Operativa" para una fecha dada en la zona horaria
 * de la ubicación seleccionada: bloque de 12:00 PM local a 12:00 PM local del día siguiente.
 * Antes de las 07:00 de la madrugada local (cuando `autoAlignToActiveNight` es true),
 * pertenece todavía a la Noche Operativa que comenzó el día anterior.
 */
export function getOperationalNightBounds(
  referenceDate: Date = new Date(),
  autoAlignToActiveNight = true,
  timeZone: string | undefined = activeTimeZone,
): OperationalNightBounds {
  const refMs = referenceDate.getTime();
  const parts = getZonedParts(refMs, timeZone);

  // Antes de las 07:00 de la madrugada local la noche en curso aún corresponde a la Noche Operativa
  // que comenzó ayer; a partir de las 07:00 ya planificamos la noche que viene hoy.
  const dayOffset = autoAlignToActiveNight && parts.hour < 7 ? -1 : 0;

  const startDateUtc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + dayOffset));
  const sy = startDateUtc.getUTCFullYear();
  const sm = startDateUtc.getUTCMonth() + 1;
  const sd = startDateUtc.getUTCDate();

  const endDateUtc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + dayOffset + 1));
  const ey = endDateUtc.getUTCFullYear();
  const em = endDateUtc.getUTCMonth() + 1;
  const ed = endDateUtc.getUTCDate();

  const startUtcMs = zonedWallClockToUtcMs(sy, sm, sd, 12, 0, timeZone);
  const endUtcMs = zonedWallClockToUtcMs(ey, em, ed, 12, 0, timeZone);

  return {
    startUtcMs,
    endUtcMs,
    nightDateKey: `${sy}-${String(sm).padStart(2, '0')}-${String(sd).padStart(2, '0')}`,
  };
}

/** Formatea un instante UTC (ms) en hora local HH:mm de la ubicación seleccionada */
export function formatLocalTime(
  utcMs: number,
  lang: AppLanguage = getActiveLanguage(),
  timeZone: string | undefined = activeTimeZone,
): string {
  const date = new Date(utcMs);
  return date.toLocaleTimeString(getLocaleTag(lang), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  });
}

/** Formatea un instante UTC (ms) en fecha legible corta en la ubicación, ej. "Lun 30 Nov" */
export function formatLocalShortDate(
  utcMs: number,
  lang: AppLanguage = getActiveLanguage(),
  timeZone: string | undefined = activeTimeZone,
): string {
  const date = new Date(utcMs);
  const formatted = date.toLocaleDateString(getLocaleTag(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(timeZone ? { timeZone } : {}),
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Diferencia en días naturales locales (en la ubicación) respecto a hoy (0 = hoy, +1 = mañana, -1 = ayer) */
export function getCalendarDayOffsetFromToday(
  utcMs: number,
  nowMs = Date.now(),
  timeZone: string | undefined = activeTimeZone,
): number {
  const target = getZonedParts(utcMs, timeZone);
  const now = getZonedParts(nowMs, timeZone);
  const targetMidnightUtc = Date.UTC(target.year, target.month - 1, target.day);
  const nowMidnightUtc = Date.UTC(now.year, now.month - 1, now.day);
  return Math.round((targetMidnightUtc - nowMidnightUtc) / 86_400_000);
}

/**
 * Formatea fecha corta con diferencia entre paréntesis cuando NO es hoy (en el huso del lugar):
 * - Hoy -> `{ label: "Mar, 8 dic", dayOffset: 0, isToday: true }`
 * - Mañana -> `{ label: "Mié, 9 dic (+1)", dayOffset: 1, isToday: false }`
 */
export function formatShortDateWithOffset(
  utcMs: number,
  lang: AppLanguage = getActiveLanguage(),
  nowMs = Date.now(),
  timeZone: string | undefined = activeTimeZone,
): { readonly label: string; readonly dayOffset: number; readonly isToday: boolean } {
  const base = formatLocalShortDate(utcMs, lang, timeZone);
  const dayOffset = getCalendarDayOffsetFromToday(utcMs, nowMs, timeZone);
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
