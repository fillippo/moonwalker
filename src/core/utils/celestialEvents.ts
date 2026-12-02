/**
 * Motor local de Eventos Celestes (0 € · 100% offline):
 * - Superlunas (Luna Llena cerca del perigeo, distancia Tierra-Luna <= 363.500 km)
 * - Eclipses lunares totales/parciales (2025–2030)
 * - Lluvias de estrellas principales (Cuadrántidas, Líridas, Perseidas, Oriónidas, Leónidas, Gemínidas)
 * - Hora Dorada (+6° a 0°) y Hora Azul (0° a -6°) calculadas con el motor solar exacto
 */

import type { AppLanguage } from '@/core/i18n/translations';
import {
  getMoonIlluminationInfo,
  getMoonPosition,
  getSunAltitudeDeg,
} from '@/core/utils/astronomyEngine';
import { formatLocalTime } from '@/core/utils/timeUtils';

export type CelestialEventKind = 'supermoon' | 'eclipse' | 'meteor';

export interface CelestialEvent {
  readonly kind: CelestialEventKind;
  readonly label: string;
  readonly detail: string;
  readonly color: string;
}

export interface CelestialEventPrefs {
  readonly supermoons: boolean;
  readonly eclipses: boolean;
  readonly meteorShowers: boolean;
  readonly goldenBlueHour: boolean;
}

export const DEFAULT_CELESTIAL_PREFS: CelestialEventPrefs = {
  supermoons: true,
  eclipses: true,
  meteorShowers: true,
  goldenBlueHour: true,
};

interface MeteorShowerPeak {
  readonly id: string;
  readonly month: number; // 1..12
  readonly dayStart: number;
  readonly dayEnd: number;
  readonly zhr: number;
  readonly names: Record<AppLanguage, string>;
}

const METEOR_SHOWERS: readonly MeteorShowerPeak[] = [
  {
    id: 'quadrantids',
    month: 1,
    dayStart: 3,
    dayEnd: 4,
    zhr: 110,
    names: {
      es: 'Cuadrántidas',
      ca: 'Quadràntids',
      en: 'Quadrantids',
      fr: 'Quadrantides',
      de: 'Quadrantiden',
      no: 'Kvadrantidene',
      zh: '象限仪座流星雨',
      ja: 'しぶんぎ座流星群',
    },
  },
  {
    id: 'lyrids',
    month: 4,
    dayStart: 22,
    dayEnd: 23,
    zhr: 18,
    names: {
      es: 'Líridas',
      ca: 'Lírids',
      en: 'Lyrids',
      fr: 'Lyrides',
      de: 'Lyriden',
      no: 'Lyridene',
      zh: '天琴座流星雨',
      ja: 'こと座流星群',
    },
  },
  {
    id: 'eta_aquariids',
    month: 5,
    dayStart: 5,
    dayEnd: 6,
    zhr: 50,
    names: {
      es: 'Eta Acuáridas',
      ca: 'Eta Aquàrids',
      en: 'Eta Aquariids',
      fr: 'Êta Aquarides',
      de: 'Eta-Aquariiden',
      no: 'Eta-akvaridene',
      zh: '宝瓶座η流星雨',
      ja: 'みずがめ座η流星群',
    },
  },
  {
    id: 'perseids',
    month: 8,
    dayStart: 11,
    dayEnd: 13,
    zhr: 100,
    names: {
      es: 'Perseidas',
      ca: 'Perseids',
      en: 'Perseids',
      fr: 'Perséides',
      de: 'Perseiden',
      no: 'Perseidene',
      zh: '英仙座流星雨',
      ja: 'ペルセウス座流星群',
    },
  },
  {
    id: 'orionids',
    month: 10,
    dayStart: 21,
    dayEnd: 22,
    zhr: 20,
    names: {
      es: 'Oriónidas',
      ca: 'Oriònids',
      en: 'Orionids',
      fr: 'Orionides',
      de: 'Orioniden',
      no: 'Orionidene',
      zh: '猎户座流星雨',
      ja: 'オリオン座流星群',
    },
  },
  {
    id: 'leonids',
    month: 11,
    dayStart: 17,
    dayEnd: 18,
    zhr: 15,
    names: {
      es: 'Leónidas',
      ca: 'Leònids',
      en: 'Leonids',
      fr: 'Léonides',
      de: 'Leoniden',
      no: 'Leonidene',
      zh: '狮子座流星雨',
      ja: 'しし座流星群',
    },
  },
  {
    id: 'geminids',
    month: 12,
    dayStart: 13,
    dayEnd: 14,
    zhr: 120,
    names: {
      es: 'Gemínidas',
      ca: 'Gemínids',
      en: 'Geminids',
      fr: 'Géminides',
      de: 'Geminiden',
      no: 'Geminidene',
      zh: '双子座流星雨',
      ja: 'ふたご座流星群',
    },
  },
];

/** Catálogo astronómico de eclipses lunares totales y parciales (2025–2030, fechas ISO) */
const LUNAR_ECLIPSES: ReadonlyArray<{ dateIso: string; kind: 'total' | 'partial' }> = [
  { dateIso: '2025-03-14', kind: 'total' },
  { dateIso: '2025-09-07', kind: 'total' },
  { dateIso: '2026-03-03', kind: 'total' },
  { dateIso: '2026-08-28', kind: 'partial' },
  { dateIso: '2028-01-12', kind: 'partial' },
  { dateIso: '2028-07-06', kind: 'partial' },
  { dateIso: '2028-12-31', kind: 'total' },
  { dateIso: '2029-06-26', kind: 'total' },
  { dateIso: '2029-12-20', kind: 'total' },
  { dateIso: '2030-06-15', kind: 'partial' },
];

const SUPERMOON_LABEL: Record<AppLanguage, string> = {
  es: 'Superluna',
  ca: 'Superlluna',
  en: 'Supermoon',
  fr: 'Super Lune',
  de: 'Supermond',
  no: 'Supermåne',
  zh: '超级月亮',
  ja: 'スーパームーン',
};

const ECLIPSE_LABEL: Record<AppLanguage, { total: string; partial: string }> = {
  es: { total: 'Eclipse lunar total', partial: 'Eclipse lunar parcial' },
  ca: { total: 'Eclipsi lunar total', partial: 'Eclipsi lunar parcial' },
  en: { total: 'Total lunar eclipse', partial: 'Partial lunar eclipse' },
  fr: { total: 'Éclipse lunaire totale', partial: 'Éclipse lunaire partielle' },
  de: { total: 'Totale Mondfinsternis', partial: 'Partielle Mondfinsternis' },
  no: { total: 'Total måneformørkelse', partial: 'Delvis måneformørkelse' },
  zh: { total: '月全食', partial: '月偏食' },
  ja: { total: '皆既月食', partial: '部分月食' },
};

/**
 * Detecta todos los eventos celestes activos para una noche operativa (`dateIso` = YYYY-MM-DD).
 */
export function getCelestialEventsForNight(params: {
  dateIso: string;
  midNightUtcMs: number;
  latitude: number;
  longitude: number;
  prefs: CelestialEventPrefs;
  lang: AppLanguage;
}): CelestialEvent[] {
  const { dateIso, midNightUtcMs, latitude, longitude, prefs, lang } = params;
  const events: CelestialEvent[] = [];

  // 1. Eclipses lunares
  if (prefs.eclipses) {
    const eclipse = LUNAR_ECLIPSES.find((e) => e.dateIso === dateIso);
    if (eclipse) {
      const label = ECLIPSE_LABEL[lang]?.[eclipse.kind] ?? ECLIPSE_LABEL.en[eclipse.kind];
      events.push({
        kind: 'eclipse',
        label,
        detail: dateIso,
        color: '#F97316',
      });
    }
  }

  // 2. Superlunas (iluminación >= 97% y distancia lunar <= 363.500 km)
  if (prefs.supermoons) {
    const illum = getMoonIlluminationInfo(midNightUtcMs);
    if (illum.illuminationPercent >= 97) {
      const pos = getMoonPosition(midNightUtcMs, latitude, longitude);
      if (pos.distanceKm <= 363_500) {
        events.push({
          kind: 'supermoon',
          label: SUPERMOON_LABEL[lang] ?? 'Supermoon',
          detail: `${Math.round(pos.distanceKm).toLocaleString()} km`,
          color: '#F7D26A',
        });
      }
    }
  }

  // 3. Lluvias de estrellas
  if (prefs.meteorShowers) {
    const parts = dateIso.split('-').map(Number);
    const month = parts[1] || 0;
    const day = parts[2] || 0;
    for (const shower of METEOR_SHOWERS) {
      if (shower.month === month && day >= shower.dayStart && day <= shower.dayEnd) {
        events.push({
          kind: 'meteor',
          label: shower.names[lang] ?? shower.names.en,
          detail: `~${shower.zhr}/h`,
          color: '#7DD3FC',
        });
      }
    }
  }

  return events;
}

export interface GoldenBlueHourInfo {
  readonly eveningGoldenStart: string | null;
  readonly eveningBlueStart: string | null;
  readonly eveningBlueEnd: string | null;
  readonly morningBlueStart: string | null;
  readonly morningGoldenEnd: string | null;
}

/**
 * Calcula los horarios locales exactos de Hora Dorada (Sol 0°..+6°) y Hora Azul (Sol -6°..0°)
 * dentro de la Noche Operativa [startUtcMs, endUtcMs].
 */
export function computeGoldenAndBlueHours(
  startUtcMs: number,
  endUtcMs: number,
  latitude: number,
  longitude: number,
  lang: AppLanguage,
): GoldenBlueHourInfo {
  const stepMs = 5 * 60_000;
  let prevAlt = getSunAltitudeDeg(startUtcMs, latitude, longitude);
  let evGoldenStart: number | null = null;
  let evBlueStart: number | null = null;
  let evBlueEnd: number | null = null;
  let moBlueStart: number | null = null;
  let moGoldenEnd: number | null = null;

  for (let ts = startUtcMs + stepMs; ts <= endUtcMs; ts += stepMs) {
    const alt = getSunAltitudeDeg(ts, latitude, longitude);
    if (prevAlt > 6 && alt <= 6 && evGoldenStart === null) evGoldenStart = ts;
    if (prevAlt > 0 && alt <= 0 && evBlueStart === null) evBlueStart = ts;
    if (prevAlt > -6 && alt <= -6 && evBlueEnd === null) evBlueEnd = ts;
    if (prevAlt <= -6 && alt > -6 && moBlueStart === null) moBlueStart = ts;
    if (prevAlt <= 6 && alt > 6 && moGoldenEnd === null) moGoldenEnd = ts;
    prevAlt = alt;
  }

  return {
    eveningGoldenStart: evGoldenStart ? formatLocalTime(evGoldenStart, lang) : null,
    eveningBlueStart: evBlueStart ? formatLocalTime(evBlueStart, lang) : null,
    eveningBlueEnd: evBlueEnd ? formatLocalTime(evBlueEnd, lang) : null,
    morningBlueStart: moBlueStart ? formatLocalTime(moBlueStart, lang) : null,
    morningGoldenEnd: moGoldenEnd ? formatLocalTime(moGoldenEnd, lang) : null,
  };
}
