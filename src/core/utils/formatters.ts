import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import {
  openNativeCalendarEvent,
  openNativeIcsFile,
  requestNativeNotificationPermission,
  scheduleNativeWalkReminders,
  type NativeWalkReminderItem,
} from '@/core/native/moonWalkerNative';
import { azimuthToCardinal, formatDurationMinutes, formatLocalTime } from '@/core/utils/timeUtils';
import type { OptimalWindow, SavedLocation, UserSettings } from '@/domain/models';

/**
 * Calcula la sensación térmica (°C) de forma 100 % continua (sin saltos bruscos en 4,8 km/h ni en 10/20 °C):
 * - En frío (≤ 10 °C): Wind Chill WMO con rampa suave entre 0 y 4,8 km/h (evita saltos de 2 °C al cruzar 4,8 km/h).
 * - En calor (≥ 18 °C): temperatura aparente de Steadman (combina humedad y viento).
 * - Entre 10 °C y 18 °C: transición lineal continua entre ambos regímenes.
 */
export function calculateFeelsLikeC(
  tempC: number,
  windSpeedMs: number,
  humidityPercent = 60,
): number {
  const safeWindMs = Math.max(0, windSpeedMs);
  const windKmh = safeWindMs * 3.6;
  const rh = Math.max(0, Math.min(100, humidityPercent));

  const windChillSmooth = (t: number): number => {
    if (windKmh <= 0.1) return t;
    const effWindKmh = Math.max(4.8, windKmh);
    const v016 = Math.pow(effWindKmh, 0.16);
    const wcFull = 13.12 + 0.6215 * t - 11.37 * v016 + 0.3965 * t * v016;
    if (windKmh >= 4.8) return wcFull;
    // Rampa lineal continua 0..4,8 km/h: en calma total ST = T, y crece suavemente hasta enlazar con WMO en 4,8 km/h
    const ramp = windKmh / 4.8;
    return t + ramp * (wcFull - t);
  };

  const steadmanApparent = (t: number): number => {
    const vaporPressure = (rh / 100) * 6.105 * Math.exp((17.27 * t) / (237.7 + t));
    return t + 0.33 * vaporPressure - 0.7 * safeWindMs - 4.0;
  };

  if (tempC <= 10) {
    return Number(windChillSmooth(tempC).toFixed(1));
  }
  if (tempC >= 18) {
    return Number(steadmanApparent(tempC).toFixed(1));
  }
  // Transición suave entre Wind Chill (10 °C) y Steadman (18 °C) sin escalones
  const blend = (tempC - 10) / 8;
  const wcVal = windChillSmooth(tempC);
  const stVal = steadmanApparent(tempC);
  return Number((wcVal * (1 - blend) + stVal * blend).toFixed(1));
}

/**
 * Flecha Unicode que indica el sentido real del viento soplando DESDE `windFromDeg`:
 * 0° (Norte) → ↓ (sopla de Norte a Sur), 90° (Este) → ←, 180° (Sur) → ↑, 270° (Oeste) → →.
 */
export function windDirectionArrowChar(windFromDeg?: number): string {
  if (typeof windFromDeg !== 'number' || !Number.isFinite(windFromDeg)) return '';
  const norm = ((windFromDeg % 360) + 360) % 360;
  const arrows = ['↓', '↙', '←', '↖', '↑', '↗', '→', '↘'] as const;
  return arrows[Math.round(norm / 45) % 8];
}

/** Formatea velocidad + flecha de dirección + cardinal de procedencia (ej. "14 km/h ↙ NE") */
export function formatWindWithDirection(
  windMs: number,
  unit: UserSettings['windUnit'],
  windFromDeg?: number,
  lang: AppLanguage = getActiveLanguage(),
): string {
  const base = formatWindSpeed(windMs, unit);
  if (typeof windFromDeg !== 'number' || !Number.isFinite(windFromDeg)) {
    return base;
  }
  const arrow = windDirectionArrowChar(windFromDeg);
  const cardinal = azimuthToCardinal(windFromDeg, 8, lang);
  return `${base} ${arrow} ${cardinal}`;
}

export function formatTemperature(tempC: number, unit: UserSettings['temperatureUnit']): string {
  if (unit === 'F') {
    const f = (tempC * 9) / 5 + 32;
    return `${f.toFixed(1)}°F`;
  }
  return `${tempC.toFixed(1)}°C`;
}

export function formatWindSpeed(windMs: number, unit: UserSettings['windUnit']): string {
  if (unit === 'ms') {
    return `${windMs.toFixed(1)} m/s`;
  }
  if (unit === 'mph') {
    return `${Math.round(windMs * 2.23694)} mph`;
  }
  return `${Math.round(windMs * 3.6)} km/h`;
}

/** Feedback háptico sutil en móviles compatibles al deslizar el Time Scrubber */
export function triggerSubtleHaptic(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(6);
    } catch {
      // Ignorar navegadores que restringen vibración
    }
  }
}

function toIcsUtcStamp(utcMs: number): string {
  const d = new Date(utcMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}

export interface CustomWalkIcsOptions {
  readonly location: SavedLocation;
  readonly startUtcMs: number;
  readonly durationMinutes: number;
  readonly averageScore?: number;
  readonly illuminationPercent?: number;
  readonly cloudsPercent?: number | null;
  readonly lang?: AppLanguage;
  readonly alarmDayBefore?: boolean;
  readonly alarmSameDayMinutes?: number | null;
  readonly routeName?: string;
  readonly routeSourceLabel?: string;
  readonly routeUrl?: string;
  readonly distanceKm?: number;
  readonly elevationGainM?: number;
}

function escapeIcsValue(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export interface CalendarEventPayload {
  readonly title: string;
  readonly description: string;
  readonly locationText: string;
  readonly startUtcMs: number;
  readonly endUtcMs: number;
  readonly icsContent: string;
}

/**
 * Construye los datos limpios de calendario (y su versión RFC 5545 .ics) sin exponer
 * nunca URLs técnicas de workers.dev: solo incluye el enlace original de la ruta (Wikiloc/Komoot) si existe.
 */
export function buildCustomWalkCalendarPayload(options: CustomWalkIcsOptions): CalendarEventPayload {
  const lang = options.lang ?? getActiveLanguage();
  const t = getTranslations(lang);
  const startUtcMs = options.startUtcMs;
  const endUtcMs = startUtcMs + Math.max(15, options.durationMinutes) * 60_000;
  const uid = `moonwalker-${startUtcMs}-${Math.round(options.location.latitude * 100)}@moonwalker.app`;

  const displayName = options.routeName?.trim() || options.location.name;
  const sourceSuffix = options.routeSourceLabel ? ` (${options.routeSourceLabel})` : '';
  const scorePart =
    typeof options.averageScore === 'number'
      ? ` · ${t.home.scoreBreakdown} ${options.averageScore}/100`
      : '';
  const title = `🥾 ${displayName}${sourceSuffix} — MoonWalker${scorePart}`;
  const locationText = `${displayName} (${options.location.latitude.toFixed(4)}, ${options.location.longitude.toFixed(4)})`;

  const descLines: string[] = [];
  if (typeof options.averageScore === 'number') {
    const lightPart =
      typeof options.illuminationPercent === 'number'
        ? ` · ${options.illuminationPercent}% ${t.common.lightShort}`
        : '';
    const cloudsPart =
      typeof options.cloudsPercent === 'number'
        ? ` · ${options.cloudsPercent}% ${t.common.cloudsShort}`
        : '';
    descLines.push(
      `🌙 MoonWalker · ${t.home.scoreBreakdown} ${options.averageScore}/100${lightPart}${cloudsPart}`,
    );
  }
  if (typeof options.distanceKm === 'number' && options.distanceKm > 0) {
    const gainPart = typeof options.elevationGainM === 'number' ? ` · +${options.elevationGainM} m` : '';
    descLines.push(`🥾 ${options.distanceKm} km${gainPart}`);
  }
  if (options.routeUrl) {
    descLines.push(`🔗 ${options.routeSourceLabel ?? 'Ruta'}: ${options.routeUrl}`);
  }
  const reminderNotes: string[] = [];
  if (options.alarmDayBefore) reminderNotes.push('24 h');
  if (typeof options.alarmSameDayMinutes === 'number' && options.alarmSameDayMinutes > 0) {
    reminderNotes.push(formatDurationMinutes(options.alarmSameDayMinutes));
  }
  if (reminderNotes.length > 0) {
    descLines.push(`⏰ ${reminderNotes.join(' + ')}`);
  }

  const description = descLines.join('\n');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//MoonWalker//Optimal Moon Window//${lang.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcStamp(Date.now())}`,
    `DTSTART:${toIcsUtcStamp(startUtcMs)}`,
    `DTEND:${toIcsUtcStamp(endUtcMs)}`,
    `SUMMARY:${escapeIcsValue(title)}`,
    `LOCATION:${escapeIcsValue(locationText)}`,
    `DESCRIPTION:${escapeIcsValue(description)}`,
  ];

  if (options.routeUrl) {
    lines.push(`URL:${options.routeUrl}`);
  }

  if (options.alarmDayBefore) {
    lines.push(
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsValue(`🌙 ${displayName} (${formatLocalTime(startUtcMs, lang)})`)}`,
      'END:VALARM',
    );
  }

  if (typeof options.alarmSameDayMinutes === 'number' && options.alarmSameDayMinutes > 0) {
    lines.push(
      'BEGIN:VALARM',
      `TRIGGER:-PT${Math.round(options.alarmSameDayMinutes)}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsValue(`🥾 ${displayName} · ${formatLocalTime(startUtcMs, lang)}`)}`,
      'END:VALARM',
    );
  }

  lines.push('END:VEVENT', 'END:VCALENDAR', '');
  return {
    title,
    description,
    locationText,
    startUtcMs,
    endUtcMs,
    icsContent: lines.join('\r\n'),
  };
}

export function buildCustomWalkIcsContent(options: CustomWalkIcsOptions): string {
  return buildCustomWalkCalendarPayload(options).icsContent;
}

/**
 * En Android abre directamente el selector nativo de calendarios del sistema (Google Calendar,
 * Mi Calendar, Samsung, Outlook...) con el evento pre-relleno. En Web/PC descarga el archivo .ics.
 */
export async function saveWalkToCalendar(
  options: CustomWalkIcsOptions,
): Promise<'native' | 'downloaded'> {
  const payload = buildCustomWalkCalendarPayload(options);
  const lang = options.lang ?? getActiveLanguage();
  const displayName = options.routeName?.trim() || options.location.name;
  const startTimeStr = formatLocalTime(payload.startUtcMs, lang);
  const nowMs = Date.now();

  // En Android, Intent.ACTION_INSERT de CalendarContract no admite recordatorios personalizados;
  // programamos además ambos avisos (día anterior + mismo día) como notificaciones nativas reales.
  const nativeReminders: NativeWalkReminderItem[] = [];
  if (options.alarmDayBefore) {
    const trigger24h = payload.startUtcMs - 24 * 60 * 60_000;
    if (trigger24h > nowMs + 15_000) {
      nativeReminders.push({
        triggerAtUtcMs: trigger24h,
        title: `🌙 ${displayName} · 24h`,
        body: `${displayName} · ${startTimeStr}${payload.description ? `\n${payload.description}` : ''}`,
      });
    }
  }
  if (typeof options.alarmSameDayMinutes === 'number' && options.alarmSameDayMinutes > 0) {
    const triggerSameDay = payload.startUtcMs - Math.round(options.alarmSameDayMinutes) * 60_000;
    if (triggerSameDay > nowMs + 15_000) {
      nativeReminders.push({
        triggerAtUtcMs: triggerSameDay,
        title: `🥾 ${displayName} · ${formatDurationMinutes(options.alarmSameDayMinutes)}`,
        body: `${displayName} · ${startTimeStr}${payload.description ? `\n${payload.description}` : ''}`,
      });
    }
  }
  if (nativeReminders.length > 0) {
    await requestNativeNotificationPermission();
    await scheduleNativeWalkReminders(nativeReminders);
  }

  const openedNative = await openNativeCalendarEvent({
    title: payload.title,
    description: payload.description,
    location: payload.locationText,
    startUtcMs: payload.startUtcMs,
    endUtcMs: payload.endUtcMs,
    chooserTitle: payload.title,
  });
  if (openedNative) {
    return 'native';
  }

  const blob = new Blob([payload.icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = (options.routeName || options.location.id || 'salida')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  a.download = `moonwalker-${slug || 'ruta'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}

export function downloadCustomWalkIcs(options: CustomWalkIcsOptions): void {
  void saveWalkToCalendar(options);
}

/**
 * Genera y descarga un evento de calendario `.ics` con alarma automática
 * 1 hora antes del inicio de la Ventana Óptima Lunar™ (compatible con iOS, Android y PC).
 */
export function downloadOptimalWindowIcs(
  location: SavedLocation,
  windowData: OptimalWindow,
  lang: AppLanguage = getActiveLanguage(),
): void {
  downloadCustomWalkIcs({
    location,
    startUtcMs: windowData.startUtcMs,
    durationMinutes: windowData.durationMinutes,
    averageScore: windowData.averageScore,
    illuminationPercent: windowData.averageIlluminationPercent,
    cloudsPercent: windowData.averageCloudsPercent,
    lang,
    alarmDayBefore: false,
    alarmSameDayMinutes: 60,
  });
}

export interface EphemerisIcsItem {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly utcMs: number;
  readonly durationMinutes?: number;
}

/**
 * Construye un calendario RFC 5545 `.ics` 100 % offline con los próximos 2 años de efemérides
 * astronómicas (eclipses solares y lunares, superlunas, lluvias de estrellas y estaciones)
 * sin exponer ninguna URL interna de servidor.
 */
export function buildEphemeridesTwoYearIcsContent(
  location: SavedLocation,
  items: readonly EphemerisIcsItem[],
): string {
  const toUtcIcs = (ms: number): string => {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, '0');
    return (
      d.getUTCFullYear() +
      pad(d.getUTCMonth() + 1) +
      pad(d.getUTCDate()) +
      'T' +
      pad(d.getUTCHours()) +
      pad(d.getUTCMinutes()) +
      pad(d.getUTCSeconds()) +
      'Z'
    );
  };
  const esc = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const stamp = toUtcIcs(Date.now());
  const calName = `MoonWalker · ${location.name}`;
  const vevents = items.map((it) => {
    const durMin = it.durationMinutes ?? 90;
    const endMs = it.utcMs + durMin * 60_000;
    const summary = `${it.label} — MoonWalker`;
    const desc = `${it.label} (${it.detail}) · ${location.name}`;
    return [
      'BEGIN:VEVENT',
      `UID:mw-ephem-${it.id.replace(/[^a-zA-Z0-9_-]/g, '')}@moonwalker.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toUtcIcs(it.utcMs)}`,
      `DTEND:${toUtcIcs(endMs)}`,
      `SUMMARY:${esc(summary)}`,
      `DESCRIPTION:${esc(desc)}`,
      `LOCATION:${esc(location.name)}`,
      'END:VEVENT',
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MoonWalker//Ephemerides//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(calName)}`,
    ...vevents,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export async function downloadEphemeridesTwoYearIcs(
  location: SavedLocation,
  items: readonly EphemerisIcsItem[],
): Promise<'native' | 'downloaded' | 'empty'> {
  if (items.length === 0) return 'empty';
  const ics = buildEphemeridesTwoYearIcsContent(location, items);
  const slug = location.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const fileName = `moonwalker-efemerides-2a-${slug || 'local'}.ics`;

  const openedNative = await openNativeIcsFile({
    fileName,
    icsContent: ics,
    chooserTitle: `MoonWalker · ${location.name}`,
  });
  if (openedNative) {
    return 'native';
  }

  if (typeof document === 'undefined') return 'empty';
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
