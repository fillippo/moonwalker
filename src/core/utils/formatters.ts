import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import { formatLocalTime } from '@/core/utils/timeUtils';
import type { OptimalWindow, SavedLocation, UserSettings } from '@/domain/models';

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

/**
 * Genera y descarga un evento de calendario `.ics` con alarma automática
 * 1 hora antes del inicio de la Ventana Óptima Lunar™ (compatible con iOS, Android y PC).
 */
export function downloadOptimalWindowIcs(
  location: SavedLocation,
  windowData: OptimalWindow,
  lang: AppLanguage = getActiveLanguage(),
): void {
  const t = getTranslations(lang);
  const uid = `moonwalker-${windowData.startUtcMs}@moonwalker.app`;
  const summary = `MoonWalker · ${location.name} (${t.optimalWindow.avgScore(windowData.averageScore)})`;
  const description = `${windowData.summaryText}\\n${t.planner.avgLight(windowData.averageIlluminationPercent)} · ${t.planner.clouds(windowData.averageCloudsPercent)}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//MoonWalker//Optimal Moon Window//${lang.toUpperCase()}`,
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcStamp(Date.now())}`,
    `DTSTART:${toIcsUtcStamp(windowData.startUtcMs)}`,
    `DTEND:${toIcsUtcStamp(windowData.endUtcMs)}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location.name}${location.region ? `, ${location.region}` : ''}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${t.optimalWindow.title} · ${location.name} (${formatLocalTime(windowData.startUtcMs, lang)}).`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moonwalker-${location.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
