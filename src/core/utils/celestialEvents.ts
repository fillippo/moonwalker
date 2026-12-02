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

export type LunarEclipseStage = 'none' | 'penumbral' | 'partial' | 'total';

export interface LunarEclipseVisualState {
  readonly stage: LunarEclipseStage;
  readonly kind: 'total' | 'partial' | 'penumbral' | null;
  /** Cobertura umbral instantánea sobre el disco lunar (0.0 a 1.0) */
  readonly umbraCoverage: number;
  /** Intensidad de oscurecimiento penumbral (0.0 a 1.0) */
  readonly penumbraIntensity: number;
  /** Progreso del barrido de la sombra terrestre en [-1, +1] (0 = máximo del eclipse) */
  readonly sweepProgress: number;
  /** Magnitud umbral máxima del eclipse (ej. 1.15 total, 0.93 parcial profundo) */
  readonly maxUmbraMagnitude: number;
  readonly isBloodMoon: boolean;
  readonly peakUtcMs: number | null;
}

interface LunarEclipseEphemeris {
  readonly dateIso: string;
  readonly kind: 'total' | 'partial' | 'penumbral';
  /** Máximo del eclipse en UTC (NASA Five Millennium Catalog) */
  readonly peakIsoUtc: string;
  /** Semiduración de la fase penumbral en minutos */
  readonly penumbraHalfMin: number;
  /** Semiduración de la fase umbral (parcial + total) en minutos */
  readonly umbraHalfMin: number;
  /** Semiduración de la totalidad en minutos (0 si es parcial o penumbral) */
  readonly totalHalfMin: number;
  /** Magnitud umbral (0 para penumbral, 0..1 parcial, >=1 total) */
  readonly umbraMagnitude: number;
}

/** Catálogo astronómico exacto de eclipses lunares (2025–2030, efemérides NASA UTC) */
const LUNAR_ECLIPSES: readonly LunarEclipseEphemeris[] = [
  {
    dateIso: '2025-03-14',
    kind: 'total',
    peakIsoUtc: '2025-03-14T06:58:43Z',
    penumbraHalfMin: 182,
    umbraHalfMin: 109,
    totalHalfMin: 33,
    umbraMagnitude: 1.18,
  },
  {
    dateIso: '2025-09-07',
    kind: 'total',
    peakIsoUtc: '2025-09-07T18:11:43Z',
    penumbraHalfMin: 164,
    umbraHalfMin: 105,
    totalHalfMin: 41,
    umbraMagnitude: 1.36,
  },
  {
    dateIso: '2026-03-03',
    kind: 'total',
    peakIsoUtc: '2026-03-03T11:33:46Z',
    penumbraHalfMin: 169,
    umbraHalfMin: 104,
    totalHalfMin: 29,
    umbraMagnitude: 1.15,
  },
  {
    dateIso: '2026-08-28',
    kind: 'partial',
    peakIsoUtc: '2026-08-28T04:12:50Z',
    penumbraHalfMin: 171,
    umbraHalfMin: 99,
    totalHalfMin: 0,
    umbraMagnitude: 0.93,
  },
  {
    dateIso: '2027-02-20',
    kind: 'penumbral',
    peakIsoUtc: '2027-02-20T23:12:53Z',
    penumbraHalfMin: 121,
    umbraHalfMin: 0,
    totalHalfMin: 0,
    umbraMagnitude: 0,
  },
  {
    dateIso: '2027-08-17',
    kind: 'penumbral',
    peakIsoUtc: '2027-08-17T07:13:45Z',
    penumbraHalfMin: 110,
    umbraHalfMin: 0,
    totalHalfMin: 0,
    umbraMagnitude: 0,
  },
  {
    dateIso: '2028-01-12',
    kind: 'partial',
    peakIsoUtc: '2028-01-12T04:13:02Z',
    penumbraHalfMin: 129,
    umbraHalfMin: 28,
    totalHalfMin: 0,
    umbraMagnitude: 0.07,
  },
  {
    dateIso: '2028-07-06',
    kind: 'partial',
    peakIsoUtc: '2028-07-06T18:19:40Z',
    penumbraHalfMin: 157,
    umbraHalfMin: 70,
    totalHalfMin: 0,
    umbraMagnitude: 0.39,
  },
  {
    dateIso: '2028-12-31',
    kind: 'total',
    peakIsoUtc: '2028-12-31T16:52:05Z',
    penumbraHalfMin: 168,
    umbraHalfMin: 108,
    totalHalfMin: 36,
    umbraMagnitude: 1.25,
  },
  {
    dateIso: '2029-06-26',
    kind: 'total',
    peakIsoUtc: '2029-06-26T03:22:21Z',
    penumbraHalfMin: 177,
    umbraHalfMin: 119,
    totalHalfMin: 51,
    umbraMagnitude: 1.84,
  },
  {
    dateIso: '2029-12-20',
    kind: 'total',
    peakIsoUtc: '2029-12-20T22:42:10Z',
    penumbraHalfMin: 170,
    umbraHalfMin: 106,
    totalHalfMin: 27,
    umbraMagnitude: 1.12,
  },
  {
    dateIso: '2030-06-15',
    kind: 'partial',
    peakIsoUtc: '2030-06-15T18:33:28Z',
    penumbraHalfMin: 151,
    umbraHalfMin: 76,
    totalHalfMin: 0,
    umbraMagnitude: 0.5,
  },
];

const NO_ECLIPSE_STATE: LunarEclipseVisualState = {
  stage: 'none',
  kind: null,
  umbraCoverage: 0,
  penumbraIntensity: 0,
  sweepProgress: 0,
  maxUmbraMagnitude: 0,
  isBloodMoon: false,
  peakUtcMs: null,
};

/**
 * Calcula en tiempo real la fase visual exacta de un eclipse lunar para cualquier instante UTC.
 * Permite que el Simulador Horario muestre el avance real de la sombra terrestre y la Luna de Sangre.
 */
export function getLunarEclipseStateAt(utcMs: number): LunarEclipseVisualState {
  for (const ec of LUNAR_ECLIPSES) {
    const peakMs = Date.parse(ec.peakIsoUtc);
    const diffMin = (utcMs - peakMs) / 60_000;
    const absMin = Math.abs(diffMin);

    if (absMin > ec.penumbraHalfMin) continue;

    const penumbraIntensity = Math.max(
      0,
      Math.min(1, 1 - absMin / Math.max(1, ec.penumbraHalfMin)),
    );

    // Eclipse penumbral puro o fuera del contacto umbral U1–U4
    if (ec.umbraHalfMin <= 0 || absMin > ec.umbraHalfMin) {
      const sweep = Math.max(-1, Math.min(1, diffMin / Math.max(1, ec.penumbraHalfMin)));
      return {
        stage: 'penumbral',
        kind: ec.kind,
        umbraCoverage: 0,
        penumbraIntensity,
        sweepProgress: sweep,
        maxUmbraMagnitude: ec.umbraMagnitude,
        isBloodMoon: false,
        peakUtcMs: peakMs,
      };
    }

    const sweep = Math.max(-1, Math.min(1, diffMin / Math.max(1, ec.umbraHalfMin)));

    // Totalidad (U2–U3): Luna de Sangre completa
    if (ec.totalHalfMin > 0 && absMin <= ec.totalHalfMin) {
      return {
        stage: 'total',
        kind: ec.kind,
        umbraCoverage: 1,
        penumbraIntensity: 1,
        sweepProgress: sweep,
        maxUmbraMagnitude: ec.umbraMagnitude,
        isBloodMoon: true,
        peakUtcMs: peakMs,
      };
    }

    // Fase parcial (U1–U2 o U3–U4): cobertura umbral geométrica precisa
    let umbraCoverage: number;
    if (ec.totalHalfMin > 0) {
      const partialSpan = Math.max(1, ec.umbraHalfMin - ec.totalHalfMin);
      umbraCoverage = Math.max(0.02, Math.min(0.99, 1 - (absMin - ec.totalHalfMin) / partialSpan));
    } else {
      const chordProgress = Math.sqrt(Math.max(0, 1 - sweep * sweep));
      umbraCoverage = Math.max(0.02, Math.min(0.98, ec.umbraMagnitude * chordProgress));
    }

    return {
      stage: 'partial',
      kind: ec.kind,
      umbraCoverage,
      penumbraIntensity: 0.7 + 0.3 * penumbraIntensity,
      sweepProgress: sweep,
      maxUmbraMagnitude: ec.umbraMagnitude,
      isBloodMoon: false,
      peakUtcMs: peakMs,
    };
  }

  return NO_ECLIPSE_STATE;
}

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

const ECLIPSE_LABEL: Record<AppLanguage, { total: string; partial: string; penumbral: string }> = {
  es: { total: 'Eclipse lunar total', partial: 'Eclipse lunar parcial', penumbral: 'Eclipse penumbral' },
  ca: { total: 'Eclipsi lunar total', partial: 'Eclipsi lunar parcial', penumbral: 'Eclipsi penombral' },
  en: { total: 'Total lunar eclipse', partial: 'Partial lunar eclipse', penumbral: 'Penumbral eclipse' },
  fr: { total: 'Éclipse lunaire totale', partial: 'Éclipse lunaire partielle', penumbral: 'Éclipse pénombrale' },
  de: { total: 'Totale Mondfinsternis', partial: 'Partielle Mondfinsternis', penumbral: 'Halbschattenfinsternis' },
  no: { total: 'Total måneformørkelse', partial: 'Delvis måneformørkelse', penumbral: 'Halvskyggeformørkelse' },
  zh: { total: '月全食', partial: '月偏食', penumbral: '半影月食' },
  ja: { total: '皆既月食', partial: '部分月食', penumbral: '半影月食' },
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
