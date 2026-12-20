/**
 * Motor local de Eventos Celestes y Efemérides Sol–Luna (0 € · 100% offline · largo plazo):
 * - Eclipses solares locales exactos (totales, anulares, parciales) para cualquier año y ubicación (VSOP87/ELP2000)
 * - Eclipses lunares exactos (totales/Luna de Sangre, parciales, penumbrales) para cualquier año
 * - Superlunas (perigeo <= 363.500 km), Microlunas (apogeo >= 404.000 km), Luna Azul y Luna Negra
 * - Equinoccios y Solsticios exactos (estaciones solares)
 * - Lluvias de estrellas principales (Cuadrántidas, Líridas, Eta Acuáridas, Perseidas, Oriónidas, Leónidas, Gemínidas)
 * - Hora Dorada (+6° a 0°) y Hora Azul (0° a -6°)
 */

import * as Astronomy from 'astronomy-engine';
import type { AppLanguage } from '@/core/i18n/translations';
import {
  getMoonIlluminationInfo,
  getMoonPosition,
  getSunAltitudeDeg,
} from '@/core/utils/astronomyEngine';
import { formatLocalTime } from '@/core/utils/timeUtils';

export type CelestialEventKind =
  | 'solar_eclipse'
  | 'eclipse'
  | 'supermoon'
  | 'micromoon'
  | 'blue_moon'
  | 'black_moon'
  | 'season'
  | 'meteor';

export interface CelestialEvent {
  readonly kind: CelestialEventKind;
  readonly label: string;
  readonly detail: string;
  readonly color: string;
  /** Instante UTC recomendado para saltar directamente en el simulador (ej. máximo de un eclipse) */
  readonly jumpUtcMs?: number;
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

const SUN_RADIUS_KM = 696_340;
const MOON_RADIUS_KM = 1_737.4;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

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

export type SolarEclipseStage = 'none' | 'near_conjunction' | 'partial' | 'annular' | 'total';

export interface SolarEclipseVisualState {
  readonly stage: SolarEclipseStage;
  readonly kind: 'partial' | 'annular' | 'total' | null;
  /** Fracción instantánea del área solar ocultada por la Luna (0.0 a 1.0) */
  readonly obscuration: number;
  /** Máxima ocultación local del eclipse (0.0 a 1.0) */
  readonly peakObscuration: number;
  /** true cuando el Sol está lo bastante cerca de la Luna (<2,8°) para aparecer detrás de ella en el visor */
  readonly isNearSun: boolean;
  /** Desplazamiento horizontal del centro del Sol respecto al centro de la Luna, en radios lunares (+derecha) */
  readonly sunOffsetXMoonRadii: number;
  /** Desplazamiento vertical del centro del Sol respecto al centro de la Luna, en radios lunares (+abajo) */
  readonly sunOffsetYMoonRadii: number;
  /** Relación de radio angular aparente Sol / Luna (<1 total posible, >1 anular) */
  readonly sunRadiusRatio: number;
  /** Separación angular topocéntrica centro-a-centro en grados */
  readonly angularSeparationDeg: number;
  readonly sunAltitudeDeg: number;
  readonly peakUtcMs: number | null;
  readonly partialBeginUtcMs: number | null;
  readonly partialEndUtcMs: number | null;
  readonly totalBeginUtcMs: number | null;
  readonly totalEndUtcMs: number | null;
}

interface ComputedLunarEclipse {
  readonly localDateIso: string;
  readonly utcDateIso: string;
  readonly kind: 'total' | 'partial' | 'penumbral';
  readonly peakUtcMs: number;
  readonly penumbraHalfMin: number;
  readonly umbraHalfMin: number;
  readonly totalHalfMin: number;
  readonly obscuration: number;
}

interface ComputedLocalSolarEclipse {
  readonly localDateIso: string;
  readonly utcDateIso: string;
  readonly kind: 'partial' | 'annular' | 'total';
  readonly peakUtcMs: number;
  readonly peakAltitudeDeg: number;
  readonly peakObscuration: number;
  readonly partialBeginUtcMs: number;
  readonly partialEndUtcMs: number;
  readonly totalBeginUtcMs: number | null;
  readonly totalEndUtcMs: number | null;
}

interface ComputedSeasonEvent {
  readonly localDateIso: string;
  readonly utcMs: number;
  readonly seasonKey: 'mar_equinox' | 'jun_solstice' | 'sep_equinox' | 'dec_solstice';
}

export const NO_ECLIPSE_STATE: LunarEclipseVisualState = {
  stage: 'none',
  kind: null,
  umbraCoverage: 0,
  penumbraIntensity: 0,
  sweepProgress: 0,
  maxUmbraMagnitude: 0,
  isBloodMoon: false,
  peakUtcMs: null,
};

export const NO_SOLAR_ECLIPSE_STATE: SolarEclipseVisualState = {
  stage: 'none',
  kind: null,
  obscuration: 0,
  peakObscuration: 0,
  isNearSun: false,
  sunOffsetXMoonRadii: 100,
  sunOffsetYMoonRadii: 0,
  sunRadiusRatio: 1,
  angularSeparationDeg: 180,
  sunAltitudeDeg: -25,
  peakUtcMs: null,
  partialBeginUtcMs: null,
  partialEndUtcMs: null,
  totalBeginUtcMs: null,
  totalEndUtcMs: null,
};

const lunarYearCache = new Map<number, readonly ComputedLunarEclipse[]>();
const solarYearCache = new Map<string, readonly ComputedLocalSolarEclipse[]>();
const seasonYearCache = new Map<number, readonly ComputedSeasonEvent[]>();
const monthDoublePhaseCache = new Map<string, { blueMoonDateIso: string | null; blackMoonDateIso: string | null }>();

function toLocalDateIso(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toUtcDateIso(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeEclipseKind(kind: Astronomy.EclipseKind): 'total' | 'partial' | 'penumbral' {
  if (kind === Astronomy.EclipseKind.Total) return 'total';
  if (kind === Astronomy.EclipseKind.Partial) return 'partial';
  return 'penumbral';
}

function normalizeSolarKind(kind: Astronomy.EclipseKind): 'total' | 'annular' | 'partial' {
  if (kind === Astronomy.EclipseKind.Total) return 'total';
  if (kind === Astronomy.EclipseKind.Annular) return 'annular';
  return 'partial';
}

/** Obtiene todos los eclipses lunares globales de un año (con margen ±5 días para bordes de año), cacheados en memoria */
function getLunarEclipsesForYear(year: number): readonly ComputedLunarEclipse[] {
  const cached = lunarYearCache.get(year);
  if (cached) return cached;

  const list: ComputedLunarEclipse[] = [];
  const start = new Date(Date.UTC(year, 0, 1) - 5 * 86_400_000);
  const endMs = Date.UTC(year + 1, 0, 1) + 5 * 86_400_000;

  try {
    let ec = Astronomy.SearchLunarEclipse(start);
    let guard = 0;
    while (ec && ec.peak.date.getTime() <= endMs && guard < 12) {
      const peakUtcMs = ec.peak.date.getTime();
      list.push({
        localDateIso: toLocalDateIso(peakUtcMs),
        utcDateIso: toUtcDateIso(peakUtcMs),
        kind: normalizeEclipseKind(ec.kind),
        peakUtcMs,
        penumbraHalfMin: ec.sd_penum,
        umbraHalfMin: ec.sd_partial,
        totalHalfMin: ec.sd_total,
        obscuration: ec.obscuration,
      });
      ec = Astronomy.NextLunarEclipse(ec.peak);
      guard += 1;
    }
  } catch {
    // Fallback silencioso si la fecha está fuera del rango astronómico extremo
  }

  lunarYearCache.set(year, list);
  return list;
}

/** Obtiene todos los eclipses solares visibles localmente en (lat, lon) para un año, cacheados por celda ~10 km */
function getLocalSolarEclipsesForYear(
  year: number,
  latitude: number,
  longitude: number,
): readonly ComputedLocalSolarEclipse[] {
  const latKey = Math.round(latitude * 10) / 10;
  const lonKey = Math.round(longitude * 10) / 10;
  const cacheKey = `${year}:${latKey}:${lonKey}`;
  const cached = solarYearCache.get(cacheKey);
  if (cached) return cached;

  const list: ComputedLocalSolarEclipse[] = [];
  const start = new Date(Date.UTC(year, 0, 1) - 5 * 86_400_000);
  const endMs = Date.UTC(year + 1, 0, 1) + 5 * 86_400_000;
  const observer = new Astronomy.Observer(latitude, longitude, 0);

  try {
    let ec = Astronomy.SearchLocalSolarEclipse(start, observer);
    let guard = 0;
    while (ec && ec.peak.time.date.getTime() <= endMs && guard < 10) {
      const peakUtcMs = ec.peak.time.date.getTime();
      const partialBeginUtcMs = ec.partial_begin.time.date.getTime();
      const partialEndUtcMs = ec.partial_end.time.date.getTime();
      // Solo registrar eclipses donde el Sol esté visible al menos en algún instante (> -1°)
      const maxAlt = Math.max(
        ec.peak.altitude,
        ec.partial_begin.altitude,
        ec.partial_end.altitude,
      );
      if (maxAlt > -1.0 && ec.obscuration > 0.005) {
        list.push({
          localDateIso: toLocalDateIso(peakUtcMs),
          utcDateIso: toUtcDateIso(peakUtcMs),
          kind: normalizeSolarKind(ec.kind),
          peakUtcMs,
          peakAltitudeDeg: ec.peak.altitude,
          peakObscuration: ec.obscuration,
          partialBeginUtcMs,
          partialEndUtcMs,
          totalBeginUtcMs: ec.total_begin ? ec.total_begin.time.date.getTime() : null,
          totalEndUtcMs: ec.total_end ? ec.total_end.time.date.getTime() : null,
        });
      }
      ec = Astronomy.NextLocalSolarEclipse(ec.peak.time, observer);
      guard += 1;
    }
  } catch {
    // Fallback silencioso
  }

  solarYearCache.set(cacheKey, list);
  return list;
}

/** Equinoccios y Solsticios exactos del año (cacheados) */
function getSeasonsForYear(year: number): readonly ComputedSeasonEvent[] {
  const cached = seasonYearCache.get(year);
  if (cached) return cached;

  const list: ComputedSeasonEvent[] = [];
  try {
    const s = Astronomy.Seasons(year);
    const items: Array<{ key: ComputedSeasonEvent['seasonKey']; date: Date }> = [
      { key: 'mar_equinox', date: s.mar_equinox.date },
      { key: 'jun_solstice', date: s.jun_solstice.date },
      { key: 'sep_equinox', date: s.sep_equinox.date },
      { key: 'dec_solstice', date: s.dec_solstice.date },
    ];
    for (const item of items) {
      const utcMs = item.date.getTime();
      list.push({
        localDateIso: toLocalDateIso(utcMs),
        utcMs,
        seasonKey: item.key,
      });
    }
  } catch {
    // ignore
  }

  seasonYearCache.set(year, list);
  return list;
}

/** Detecta Luna Azul (2.ª Luna Llena del mes) y Luna Negra (2.ª Luna Nueva del mes) */
function getMonthDoublePhaseDates(year: number, monthIndex0: number): {
  blueMoonDateIso: string | null;
  blackMoonDateIso: string | null;
} {
  const key = `${year}-${monthIndex0}`;
  const cached = monthDoublePhaseCache.get(key);
  if (cached) return cached;

  const monthStart = new Date(year, monthIndex0, 1, 0, 0, 0);
  const nextMonthStart = new Date(year, monthIndex0 + 1, 1, 0, 0, 0);
  const spanDays = Math.ceil((nextMonthStart.getTime() - monthStart.getTime()) / 86_400_000) + 1;

  const findPhaseDatesInMonth = (targetLon: number): string[] => {
    const dates: string[] = [];
    try {
      let cursor = new Date(monthStart.getTime() - 12 * 3_600_000);
      for (let i = 0; i < 3; i += 1) {
        const hit = Astronomy.SearchMoonPhase(targetLon, cursor, spanDays);
        if (!hit) break;
        const ms = hit.date.getTime();
        if (ms >= monthStart.getTime() && ms < nextMonthStart.getTime()) {
          dates.push(toLocalDateIso(ms));
        }
        if (ms >= nextMonthStart.getTime()) break;
        cursor = new Date(ms + 2 * 86_400_000);
      }
    } catch {
      // ignore
    }
    return dates;
  };

  const fullDates = findPhaseDatesInMonth(180);
  const newDates = findPhaseDatesInMonth(0);
  const result = {
    blueMoonDateIso: fullDates.length >= 2 ? fullDates[1] : null,
    blackMoonDateIso: newDates.length >= 2 ? newDates[1] : null,
  };
  monthDoublePhaseCache.set(key, result);
  return result;
}

/**
 * Calcula en tiempo real la fase visual exacta de un eclipse lunar para cualquier instante UTC y año.
 * Permite que el Simulador Horario muestre el avance real de la sombra terrestre y la Luna de Sangre.
 */
export function getLunarEclipseStateAt(utcMs: number): LunarEclipseVisualState {
  const year = new Date(utcMs).getUTCFullYear();
  const eclipses = getLunarEclipsesForYear(year);

  for (const ec of eclipses) {
    const diffMin = (utcMs - ec.peakUtcMs) / 60_000;
    const absMin = Math.abs(diffMin);

    if (absMin > ec.penumbraHalfMin) continue;

    const penumbraIntensity = Math.max(
      0,
      Math.min(1, 1 - absMin / Math.max(1, ec.penumbraHalfMin)),
    );

    const maxUmbraMagnitude =
      ec.kind === 'total' ? Math.max(1.05, 1 + ec.totalHalfMin / 60) : ec.obscuration;

    // Eclipse penumbral puro o fuera del contacto umbral U1–U4
    if (ec.umbraHalfMin <= 0 || absMin > ec.umbraHalfMin) {
      const sweep = Math.max(-1, Math.min(1, diffMin / Math.max(1, ec.penumbraHalfMin)));
      return {
        stage: 'penumbral',
        kind: ec.kind,
        umbraCoverage: 0,
        penumbraIntensity,
        sweepProgress: sweep,
        maxUmbraMagnitude,
        isBloodMoon: false,
        peakUtcMs: ec.peakUtcMs,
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
        maxUmbraMagnitude,
        isBloodMoon: true,
        peakUtcMs: ec.peakUtcMs,
      };
    }

    // Fase parcial (U1–U2 o U3–U4): cobertura umbral geométrica precisa
    let umbraCoverage: number;
    if (ec.totalHalfMin > 0) {
      const partialSpan = Math.max(1, ec.umbraHalfMin - ec.totalHalfMin);
      umbraCoverage = Math.max(0.02, Math.min(0.99, 1 - (absMin - ec.totalHalfMin) / partialSpan));
    } else {
      const chordProgress = Math.sqrt(Math.max(0, 1 - sweep * sweep));
      umbraCoverage = Math.max(0.02, Math.min(0.98, Math.max(0.1, ec.obscuration) * chordProgress));
    }

    return {
      stage: 'partial',
      kind: ec.kind,
      umbraCoverage,
      penumbraIntensity: 0.7 + 0.3 * penumbraIntensity,
      sweepProgress: sweep,
      maxUmbraMagnitude,
      isBloodMoon: false,
      peakUtcMs: ec.peakUtcMs,
    };
  }

  return NO_ECLIPSE_STATE;
}

/** Fracción del área del disco solar (radio R) cubierta por el disco lunar (radio r) a distancia d */
function computeCircleObscuration(sunR: number, moonR: number, dist: number): number {
  if (dist >= sunR + moonR) return 0;
  if (dist <= Math.abs(sunR - moonR)) {
    return moonR >= sunR ? 1 : Math.min(1, (moonR * moonR) / (sunR * sunR));
  }
  const d2 = dist * dist;
  const R2 = sunR * sunR;
  const r2 = moonR * moonR;
  const cosA = Math.max(-1, Math.min(1, (d2 + R2 - r2) / (2 * dist * sunR)));
  const cosB = Math.max(-1, Math.min(1, (d2 + r2 - R2) / (2 * dist * moonR)));
  const part1 = R2 * Math.acos(cosA);
  const part2 = r2 * Math.acos(cosB);
  const disc = Math.max(0, (-dist + sunR + moonR) * (dist + sunR - moonR) * (dist - sunR + moonR) * (dist + sunR + moonR));
  const part3 = 0.5 * Math.sqrt(disc);
  return Math.max(0, Math.min(1, (part1 + part2 - part3) / (Math.PI * R2)));
}

/**
 * Calcula en tiempo real el estado topocéntrico de un eclipse solar (o proximidad visual Sol–Luna)
 * para cualquier instante UTC y ubicación.
 * Permite dibujar el Sol detrás de la Luna opaca en RealisticMoonWidget con desplazamiento y tamaño reales.
 */
export function getSolarEclipseStateAt(
  utcMs: number,
  latitude: number,
  longitude: number,
): SolarEclipseVisualState {
  const year = new Date(utcMs).getUTCFullYear();
  const localEclipses = getLocalSolarEclipsesForYear(year, latitude, longitude);

  // Buscar si estamos dentro de ±5h de un eclipse solar local (coste O(1) en días normales)
  let matched: ComputedLocalSolarEclipse | null = null;
  for (const ec of localEclipses) {
    if (Math.abs(utcMs - ec.peakUtcMs) <= 5 * 3_600_000) {
      matched = ec;
      break;
    }
  }

  // Si no hay eclipse local cerca, evitar cálculos pesados fuera de conjunción estricta
  if (!matched) {
    const illum = getMoonIlluminationInfo(utcMs);
    if (illum.illuminationFraction > 0.008) {
      return NO_SOLAR_ECLIPSE_STATE;
    }
  }

  const date = new Date(utcMs);
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const eqSun = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const eqMoon = Astronomy.Equator(Astronomy.Body.Moon, date, observer, true, true);
  const hSun = Astronomy.Horizon(date, observer, eqSun.ra, eqSun.dec, 'normal');
  const hMoon = Astronomy.Horizon(date, observer, eqMoon.ra, eqMoon.dec, 'normal');

  let dAz = hSun.azimuth - hMoon.azimuth;
  if (dAz > 180) dAz -= 360;
  if (dAz < -180) dAz += 360;

  const dXDeg = dAz * Math.cos(hMoon.altitude * RAD);
  const dYDeg = -(hSun.altitude - hMoon.altitude); // +Y hacia abajo en Canvas
  const sepDeg = Math.hypot(dXDeg, dYDeg);

  const sunDistKm = eqSun.dist * Astronomy.KM_PER_AU;
  const moonDistKm = eqMoon.dist * Astronomy.KM_PER_AU;
  const sunAngularRadiusDeg = Math.asin(Math.min(1, SUN_RADIUS_KM / sunDistKm)) * DEG;
  const moonAngularRadiusDeg = Math.asin(Math.min(1, MOON_RADIUS_KM / moonDistKm)) * DEG;

  const sunRadiusRatio = sunAngularRadiusDeg / Math.max(0.05, moonAngularRadiusDeg);
  const sunOffsetXMoonRadii = dXDeg / Math.max(0.05, moonAngularRadiusDeg);
  const sunOffsetYMoonRadii = dYDeg / Math.max(0.05, moonAngularRadiusDeg);

  // Si el Sol está bajo el horizonte profundo o lejos de la Luna (> 2.8°), no mostrar
  const isNearSun = sepDeg <= 2.8 && hSun.altitude > -2.0;
  if (!isNearSun && !matched) {
    return NO_SOLAR_ECLIPSE_STATE;
  }

  const obscuration =
    hSun.altitude > -1.2
      ? computeCircleObscuration(sunAngularRadiusDeg, moonAngularRadiusDeg, sepDeg)
      : 0;

  let stage: SolarEclipseStage = 'none';
  if (obscuration > 0.002) {
    if (
      obscuration >= 0.999 ||
      (matched?.kind === 'total' &&
        matched.totalBeginUtcMs !== null &&
        matched.totalEndUtcMs !== null &&
        utcMs >= matched.totalBeginUtcMs &&
        utcMs <= matched.totalEndUtcMs)
    ) {
      stage = 'total';
    } else if (
      matched?.kind === 'annular' &&
      matched.totalBeginUtcMs !== null &&
      matched.totalEndUtcMs !== null &&
      utcMs >= matched.totalBeginUtcMs &&
      utcMs <= matched.totalEndUtcMs
    ) {
      stage = 'annular';
    } else {
      stage = 'partial';
    }
  } else if (isNearSun) {
    stage = 'near_conjunction';
  }

  return {
    stage,
    kind: matched?.kind ?? (stage === 'partial' || stage === 'total' || stage === 'annular' ? stage : null),
    obscuration,
    peakObscuration: matched?.peakObscuration ?? obscuration,
    isNearSun,
    sunOffsetXMoonRadii,
    sunOffsetYMoonRadii,
    sunRadiusRatio,
    angularSeparationDeg: Number(sepDeg.toFixed(3)),
    sunAltitudeDeg: Number(hSun.altitude.toFixed(2)),
    peakUtcMs: matched?.peakUtcMs ?? null,
    partialBeginUtcMs: matched?.partialBeginUtcMs ?? null,
    partialEndUtcMs: matched?.partialEndUtcMs ?? null,
    totalBeginUtcMs: matched?.totalBeginUtcMs ?? null,
    totalEndUtcMs: matched?.totalEndUtcMs ?? null,
  };
}

/** Devuelve el eclipse solar local de un día concreto (YYYY-MM-DD), si existe */
export function getLocalSolarEclipseForDate(
  dateIso: string,
  latitude: number,
  longitude: number,
): ComputedLocalSolarEclipse | null {
  const year = Number(dateIso.slice(0, 4)) || new Date().getFullYear();
  const list = getLocalSolarEclipsesForYear(year, latitude, longitude);
  return list.find((e) => e.localDateIso === dateIso || e.utcDateIso === dateIso) ?? null;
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

const MICROMOON_LABEL: Record<AppLanguage, string> = {
  es: 'Microluna',
  ca: 'Microlluna',
  en: 'Micromoon',
  fr: 'Micro Lune',
  de: 'Mikromond',
  no: 'Mikromåne',
  zh: '微月亮',
  ja: 'マイクロムーン',
};

const BLUE_MOON_LABEL: Record<AppLanguage, string> = {
  es: 'Luna Azul',
  ca: 'Lluna Blava',
  en: 'Blue Moon',
  fr: 'Lune Bleue',
  de: 'Blauer Mond',
  no: 'Blåmåne',
  zh: '蓝月亮',
  ja: 'ブルームーン',
};

const BLACK_MOON_LABEL: Record<AppLanguage, string> = {
  es: 'Luna Negra',
  ca: 'Lluna Negra',
  en: 'Black Moon',
  fr: 'Lune Noire',
  de: 'Schwarzer Mond',
  no: 'Svartmåne',
  zh: '黑月亮',
  ja: 'ブラックムーン',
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

const SOLAR_ECLIPSE_LABEL: Record<AppLanguage, { total: string; annular: string; partial: string }> = {
  es: { total: 'Eclipse solar total', annular: 'Eclipse solar anular', partial: 'Eclipse solar parcial' },
  ca: { total: 'Eclipsi solar total', annular: 'Eclipsi solar anular', partial: 'Eclipsi solar parcial' },
  en: { total: 'Total solar eclipse', annular: 'Annular solar eclipse', partial: 'Partial solar eclipse' },
  fr: { total: 'Éclipse solaire totale', annular: 'Éclipse solaire annulaire', partial: 'Éclipse solaire partielle' },
  de: { total: 'Totale Sonnenfinsternis', annular: 'Ringförmige Sonnenfinsternis', partial: 'Partielle Sonnenfinsternis' },
  no: { total: 'Total solformørkelse', annular: 'Ringformet solformørkelse', partial: 'Delvis solformørkelse' },
  zh: { total: '日全食', annular: '日环食', partial: '日偏食' },
  ja: { total: '皆既日食', annular: '金環日食', partial: '部分日食' },
};

const SEASON_LABELS: Record<
  AppLanguage,
  {
    mar_equinox_n: string;
    jun_solstice_n: string;
    sep_equinox_n: string;
    dec_solstice_n: string;
    mar_equinox_s: string;
    jun_solstice_s: string;
    sep_equinox_s: string;
    dec_solstice_s: string;
  }
> = {
  es: {
    mar_equinox_n: 'Equinoccio de Primavera',
    jun_solstice_n: 'Solsticio de Verano',
    sep_equinox_n: 'Equinoccio de Otoño',
    dec_solstice_n: 'Solsticio de Invierno',
    mar_equinox_s: 'Equinoccio de Otoño',
    jun_solstice_s: 'Solsticio de Invierno',
    sep_equinox_s: 'Equinoccio de Primavera',
    dec_solstice_s: 'Solsticio de Verano',
  },
  ca: {
    mar_equinox_n: 'Equinocci de Primavera',
    jun_solstice_n: 'Solstici d’Estiu',
    sep_equinox_n: 'Equinocci de Tardor',
    dec_solstice_n: 'Solstici d’Hivern',
    mar_equinox_s: 'Equinocci de Tardor',
    jun_solstice_s: 'Solstici d’Hivern',
    sep_equinox_s: 'Equinocci de Primavera',
    dec_solstice_s: 'Solstici d’Estiu',
  },
  en: {
    mar_equinox_n: 'Spring Equinox',
    jun_solstice_n: 'Summer Solstice',
    sep_equinox_n: 'Autumn Equinox',
    dec_solstice_n: 'Winter Solstice',
    mar_equinox_s: 'Autumn Equinox',
    jun_solstice_s: 'Winter Solstice',
    sep_equinox_s: 'Spring Equinox',
    dec_solstice_s: 'Summer Solstice',
  },
  fr: {
    mar_equinox_n: 'Équinoxe de printemps',
    jun_solstice_n: 'Solstice d’été',
    sep_equinox_n: 'Équinoxe d’automne',
    dec_solstice_n: 'Solstice d’hiver',
    mar_equinox_s: 'Équinoxe d’automne',
    jun_solstice_s: 'Solstice d’hiver',
    sep_equinox_s: 'Équinoxe de printemps',
    dec_solstice_s: 'Solstice d’été',
  },
  de: {
    mar_equinox_n: 'Frühlings-Tagundnachtgleiche',
    jun_solstice_n: 'Sommersonnenwende',
    sep_equinox_n: 'Herbst-Tagundnachtgleiche',
    dec_solstice_n: 'Wintersonnenwende',
    mar_equinox_s: 'Herbst-Tagundnachtgleiche',
    jun_solstice_s: 'Wintersonnenwende',
    sep_equinox_s: 'Frühlings-Tagundnachtgleiche',
    dec_solstice_s: 'Sommersonnenwende',
  },
  no: {
    mar_equinox_n: 'Vårjevndøgn',
    jun_solstice_n: 'Sommersolverv',
    sep_equinox_n: 'Høstjevndøgn',
    dec_solstice_n: 'Vintersolverv',
    mar_equinox_s: 'Høstjevndøgn',
    jun_solstice_s: 'Vintersolverv',
    sep_equinox_s: 'Vårjevndøgn',
    dec_solstice_s: 'Sommersolverv',
  },
  zh: {
    mar_equinox_n: '春分',
    jun_solstice_n: '夏至',
    sep_equinox_n: '秋分',
    dec_solstice_n: '冬至',
    mar_equinox_s: '秋分',
    jun_solstice_s: '冬至',
    sep_equinox_s: '春分',
    dec_solstice_s: '夏至',
  },
  ja: {
    mar_equinox_n: '春分',
    jun_solstice_n: '夏至',
    sep_equinox_n: '秋分',
    dec_solstice_n: '冬至',
    mar_equinox_s: '秋分',
    jun_solstice_s: '冬至',
    sep_equinox_s: '春分',
    dec_solstice_s: '夏至',
  },
};

/**
 * Detecta todos los eventos celestes y efemérides Sol–Luna activos para un día (`dateIso` = YYYY-MM-DD).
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
  const parts = dateIso.split('-').map(Number);
  const year = parts[0] || new Date(midNightUtcMs).getFullYear();
  const month = parts[1] || 1;
  const day = parts[2] || 1;

  // 1. Eclipses solares locales exactos (cualquier año, visibilidad real en lat/lon)
  if (prefs.eclipses) {
    const solarEclipses = getLocalSolarEclipsesForYear(year, latitude, longitude);
    for (const sec of solarEclipses) {
      if (sec.localDateIso !== dateIso) continue;
      const label = SOLAR_ECLIPSE_LABEL[lang]?.[sec.kind] ?? SOLAR_ECLIPSE_LABEL.en[sec.kind];
      const peakStr = formatLocalTime(sec.peakUtcMs, lang);
      const pct = Math.round(sec.peakObscuration * 100);
      events.push({
        kind: 'solar_eclipse',
        label,
        detail: `${pct}% · ${peakStr}`,
        color: '#FBBF24',
        jumpUtcMs: sec.peakUtcMs,
      });
    }

    // 2. Eclipses lunares (cualquier año)
    const lunarEclipses = getLunarEclipsesForYear(year);
    for (const lec of lunarEclipses) {
      if (lec.localDateIso !== dateIso && lec.utcDateIso !== dateIso) continue;
      // Evitar duplicados si localDateIso difiere de utcDateIso por cambio de huso
      if (lec.localDateIso !== dateIso) continue;
      const label = ECLIPSE_LABEL[lang]?.[lec.kind] ?? ECLIPSE_LABEL.en[lec.kind];
      const peakStr = formatLocalTime(lec.peakUtcMs, lang);
      events.push({
        kind: 'eclipse',
        label,
        detail: peakStr,
        color: '#F97316',
        jumpUtcMs: lec.peakUtcMs,
      });
    }
  }

  // 3. Superlunas, Microlunas, Luna Azul y Luna Negra
  if (prefs.supermoons) {
    const illum = getMoonIlluminationInfo(midNightUtcMs);
    let exactFullMoonUtcMs: number | undefined;
    const findExactPhaseNear = (phaseDeg: 0 | 180): number | undefined => {
      try {
        const hit = Astronomy.SearchMoonPhase(
          phaseDeg,
          new Date(midNightUtcMs - 36 * 3600_000),
          4,
        );
        if (hit) {
          const ms = hit.date.getTime();
          if (Math.abs(ms - midNightUtcMs) <= 24 * 3600_000) return ms;
        }
      } catch {
        // ignore
      }
      return undefined;
    };

    if (illum.illuminationPercent >= 97) {
      const pos = getMoonPosition(midNightUtcMs, latitude, longitude);
      if (pos.distanceKm <= 363_500) {
        exactFullMoonUtcMs = exactFullMoonUtcMs ?? findExactPhaseNear(180);
        events.push({
          kind: 'supermoon',
          label: SUPERMOON_LABEL[lang] ?? 'Supermoon',
          detail: `${Math.round(pos.distanceKm).toLocaleString()} km`,
          color: '#F7D26A',
          jumpUtcMs: exactFullMoonUtcMs ?? midNightUtcMs,
        });
      } else if (pos.distanceKm >= 404_000) {
        exactFullMoonUtcMs = exactFullMoonUtcMs ?? findExactPhaseNear(180);
        events.push({
          kind: 'micromoon',
          label: MICROMOON_LABEL[lang] ?? 'Micromoon',
          detail: `${Math.round(pos.distanceKm).toLocaleString()} km`,
          color: '#CBD5E1',
          jumpUtcMs: exactFullMoonUtcMs ?? midNightUtcMs,
        });
      }
    }

    const doublePhases = getMonthDoublePhaseDates(year, month - 1);
    if (doublePhases.blueMoonDateIso === dateIso) {
      exactFullMoonUtcMs = exactFullMoonUtcMs ?? findExactPhaseNear(180);
      events.push({
        kind: 'blue_moon',
        label: BLUE_MOON_LABEL[lang] ?? 'Blue Moon',
        detail: '2.ª 🌕',
        color: '#818CF8',
        jumpUtcMs: exactFullMoonUtcMs ?? midNightUtcMs,
      });
    }
    if (doublePhases.blackMoonDateIso === dateIso) {
      events.push({
        kind: 'black_moon',
        label: BLACK_MOON_LABEL[lang] ?? 'Black Moon',
        detail: '2.ª 🌑',
        color: '#A78BFA',
        jumpUtcMs: findExactPhaseNear(0) ?? midNightUtcMs,
      });
    }
  }

  // 4. Equinoccios y Solsticios (efemérides Sol–Tierra clave para duración de la noche)
  if (prefs.goldenBlueHour || prefs.eclipses) {
    const seasons = getSeasonsForYear(year);
    const north = latitude >= 0;
    const seasonDict = SEASON_LABELS[lang] ?? SEASON_LABELS.en;
    for (const se of seasons) {
      if (se.localDateIso !== dateIso) continue;
      const key = `${se.seasonKey}_${north ? 'n' : 's'}` as keyof typeof seasonDict;
      events.push({
        kind: 'season',
        label: seasonDict[key],
        detail: formatLocalTime(se.utcMs, lang),
        color: '#34D399',
        jumpUtcMs: se.utcMs,
      });
    }
  }

  // 5. Lluvias de estrellas
  if (prefs.meteorShowers) {
    for (const shower of METEOR_SHOWERS) {
      if (shower.month === month && day >= shower.dayStart && day <= shower.dayEnd) {
        events.push({
          kind: 'meteor',
          label: shower.names[lang] ?? shower.names.en,
          detail: `~${shower.zhr}/h`,
          color: '#F472B6',
          jumpUtcMs: midNightUtcMs,
        });
      }
    }
  }

  return events;
}

const CELESTIAL_KIND_PRIORITY: Record<CelestialEventKind, number> = {
  solar_eclipse: 100,
  eclipse: 90,
  supermoon: 75,
  blue_moon: 70,
  black_moon: 68,
  micromoon: 60,
  season: 50,
  meteor: 40,
};

export interface SimulatorEphemerisMarker {
  readonly timestampUtcMs: number;
  readonly label: string;
  readonly fullLabel: string;
  readonly detail: string;
  readonly color: string;
  readonly kind: CelestialEventKind;
  readonly priority: number;
}

/**
 * Acorta la etiqueta de una efeméride para la micro-burbuja del simulador (≤ 12 caracteres aprox.).
 */
export function compactEphemerisBadgeLabel(label: string, maxChars = 12): string {
  const cleaned = label.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= maxChars) return cleaned;
  // Intentar conservar palabras significativas completas (ej. "Eclipse solar total" -> "Eclipse")
  const firstWord = cleaned.split(' ')[0];
  if (firstWord.length >= 4 && firstWord.length <= maxChars) return firstWord;
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Convierte eventos celestes en marcadores priorizados para la línea/burbuja del simulador.
 */
export function toSimulatorEphemerisMarkers(
  events: readonly CelestialEvent[],
): SimulatorEphemerisMarker[] {
  const seen = new Set<string>();
  const markers: SimulatorEphemerisMarker[] = [];
  for (const ev of events) {
    if (typeof ev.jumpUtcMs !== 'number' || !Number.isFinite(ev.jumpUtcMs)) continue;
    const key = `${ev.kind}|${Math.round(ev.jumpUtcMs / 60_000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    markers.push({
      timestampUtcMs: ev.jumpUtcMs,
      label: compactEphemerisBadgeLabel(ev.label),
      fullLabel: ev.label,
      detail: ev.detail,
      color: ev.color,
      kind: ev.kind,
      priority: CELESTIAL_KIND_PRIORITY[ev.kind] ?? 10,
    });
  }
  markers.sort((a, b) => b.priority - a.priority || a.timestampUtcMs - b.timestampUtcMs);
  return markers;
}

const EPHEMERIS_JUMP_PRIORITY: readonly CelestialEventKind[] = [
  'solar_eclipse',
  'eclipse',
  'season',
  'supermoon',
  'micromoon',
  'blue_moon',
  'black_moon',
  'meteor',
];

/**
 * Devuelve el instante UTC recomendado para posicionar el simulador al seleccionar
 * un día con efemérides desde el calendario semanal o mensual (priorizando eclipses,
 * solsticios/equinoccios, superlunas y lluvias de estrellas).
 */
export function getPrimaryEphemerisJumpUtcMs(
  events: readonly CelestialEvent[],
): number | null {
  if (!events || events.length === 0) return null;
  for (const kind of EPHEMERIS_JUMP_PRIORITY) {
    const match = events.find((e) => e.kind === kind && typeof e.jumpUtcMs === 'number');
    if (match && typeof match.jumpUtcMs === 'number') {
      return match.jumpUtcMs;
    }
  }
  const fallback = events.find((e) => typeof e.jumpUtcMs === 'number');
  return typeof fallback?.jumpUtcMs === 'number' ? fallback.jumpUtcMs : null;
}

/**
 * Recopila las efemérides activas para HOY y MAÑANA (si existen), listas para notificación diaria.
 */
export function getTodayAndTomorrowEphemerides(params: {
  latitude: number;
  longitude: number;
  prefs: CelestialEventPrefs;
  lang: AppLanguage;
  nowMs?: number;
}): {
  readonly todayDateIso: string;
  readonly tomorrowDateIso: string;
  readonly todayEvents: readonly CelestialEvent[];
  readonly tomorrowEvents: readonly CelestialEvent[];
} {
  const { latitude, longitude, prefs, lang, nowMs = Date.now() } = params;
  const now = new Date(nowMs);
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 0, 0).getTime();
  const tomorrowMid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 0, 0).getTime();
  const todayDateIso = toLocalDateIso(todayMid);
  const tomorrowDateIso = toLocalDateIso(tomorrowMid);

  const todayEvents = getCelestialEventsForNight({
    dateIso: todayDateIso,
    midNightUtcMs: todayMid,
    latitude,
    longitude,
    prefs,
    lang,
  });
  const tomorrowEvents = getCelestialEventsForNight({
    dateIso: tomorrowDateIso,
    midNightUtcMs: tomorrowMid,
    latitude,
    longitude,
    prefs,
    lang,
  });

  return { todayDateIso, tomorrowDateIso, todayEvents, tomorrowEvents };
}

export type EphemerisFilterKind =
  | 'all'
  | 'solar_eclipse'
  | 'lunar_eclipse'
  | 'supermoon'
  | 'meteor'
  | 'season';

export interface UpcomingEphemerisHit {
  readonly id: string;
  readonly kind: CelestialEventKind;
  readonly category: Exclude<EphemerisFilterKind, 'all'>;
  readonly dateIso: string;
  readonly utcMs: number;
  readonly label: string;
  readonly detail: string;
  readonly color: string;
  readonly daysFromNow: number;
  /** Etiqueta genérica segura para mostrar en resultados bloqueados del plan Básico (sin revelar fecha ni hora) */
  readonly lockedCategoryLabel: string;
  /** Indica si el astro está por encima del horizonte en el máximo (relevante en eclipses lunares) */
  readonly visibleLocally?: boolean;
}

const ephemerisSearchCache = new Map<string, readonly UpcomingEphemerisHit[]>();

/**
 * Buscador plurianual ultrarrápido (100% offline) de próximas efemérides para una ubicación (lat, lon).
 * Salta directamente de evento en evento con astronomy-engine sin iterar día a día.
 */
export function searchUpcomingEphemerides(params: {
  latitude: number;
  longitude: number;
  filter: EphemerisFilterKind;
  horizonYears: 2 | 5 | 10;
  lang: AppLanguage;
  nowMs?: number;
  maxResults?: number;
}): readonly UpcomingEphemerisHit[] {
  const {
    latitude,
    longitude,
    filter,
    horizonYears,
    lang,
    nowMs = Date.now(),
    maxResults = 16,
  } = params;

  const startMs = nowMs - 2 * 3_600_000; // incluir eventos que acaben de comenzar hoy
  const endMs = nowMs + horizonYears * 365.25 * 86_400_000;
  const latKey = Math.round(latitude * 10) / 10;
  const lonKey = Math.round(longitude * 10) / 10;
  const todayIso = toLocalDateIso(nowMs);
  const cacheKey = `${todayIso}|${latKey}|${lonKey}|${filter}|${horizonYears}|${lang}|${maxResults}`;
  const cached = ephemerisSearchCache.get(cacheKey);
  if (cached) return cached;

  const hits: UpcomingEphemerisHit[] = [];
  const startYear = new Date(startMs).getFullYear();
  const endYear = new Date(endMs).getFullYear();

  const daysFrom = (utcMs: number) => Math.max(0, Math.round((utcMs - nowMs) / 86_400_000));

  // 1. Eclipses solares visibles localmente
  if (filter === 'all' || filter === 'solar_eclipse') {
    for (let y = startYear; y <= endYear; y += 1) {
      const solarList = getLocalSolarEclipsesForYear(y, latitude, longitude);
      for (const sec of solarList) {
        if (sec.peakUtcMs < startMs || sec.peakUtcMs > endMs) continue;
        const label = SOLAR_ECLIPSE_LABEL[lang]?.[sec.kind] ?? SOLAR_ECLIPSE_LABEL.en[sec.kind];
        const pct = Math.round(sec.peakObscuration * 100);
        hits.push({
          id: `se-${sec.localDateIso}-${Math.round(sec.peakUtcMs / 60_000)}`,
          kind: 'solar_eclipse',
          category: 'solar_eclipse',
          dateIso: sec.localDateIso,
          utcMs: sec.peakUtcMs,
          label,
          detail: `${pct}% · ${formatLocalTime(sec.peakUtcMs, lang)}`,
          color: '#FBBF24',
          daysFromNow: daysFrom(sec.peakUtcMs),
          lockedCategoryLabel: SOLAR_ECLIPSE_LABEL[lang]?.partial ?? 'Solar eclipse',
          visibleLocally: true,
        });
      }
    }
  }

  // 2. Eclipses lunares
  if (filter === 'all' || filter === 'lunar_eclipse') {
    for (let y = startYear; y <= endYear; y += 1) {
      const lunarList = getLunarEclipsesForYear(y);
      for (const lec of lunarList) {
        if (lec.peakUtcMs < startMs || lec.peakUtcMs > endMs) continue;
        const moonPos = getMoonPosition(lec.peakUtcMs, latitude, longitude);
        const visibleLocally = moonPos.altitudeDeg > -2;
        const label = ECLIPSE_LABEL[lang]?.[lec.kind] ?? ECLIPSE_LABEL.en[lec.kind];
        hits.push({
          id: `le-${lec.localDateIso}-${Math.round(lec.peakUtcMs / 60_000)}`,
          kind: 'eclipse',
          category: 'lunar_eclipse',
          dateIso: lec.localDateIso,
          utcMs: lec.peakUtcMs,
          label,
          detail: formatLocalTime(lec.peakUtcMs, lang),
          color: '#F97316',
          daysFromNow: daysFrom(lec.peakUtcMs),
          lockedCategoryLabel: ECLIPSE_LABEL[lang]?.partial ?? 'Lunar eclipse',
          visibleLocally,
        });
      }
    }
  }

  // 3. Superlunas, Microlunas y Luna Azul (salto directo entre Lunas Llenas)
  if (filter === 'all' || filter === 'supermoon') {
    try {
      let cursor = new Date(startMs);
      let prevMonthKey = '';
      let guard = 0;
      const maxSteps = horizonYears * 14 + 4;
      while (cursor.getTime() <= endMs && guard < maxSteps) {
        const full = Astronomy.SearchMoonPhase(180, cursor, 40);
        if (!full) break;
        const ms = full.date.getTime();
        if (ms > endMs) break;
        const dateIso = toLocalDateIso(ms);
        const monthKey = dateIso.slice(0, 7);
        const pos = getMoonPosition(ms, latitude, longitude);

        if (pos.distanceKm <= 363_500) {
          hits.push({
            id: `sm-${dateIso}`,
            kind: 'supermoon',
            category: 'supermoon',
            dateIso,
            utcMs: ms,
            label: SUPERMOON_LABEL[lang] ?? 'Supermoon',
            detail: `${Math.round(pos.distanceKm).toLocaleString()} km`,
            color: '#F7D26A',
            daysFromNow: daysFrom(ms),
            lockedCategoryLabel: SUPERMOON_LABEL[lang] ?? 'Supermoon',
            visibleLocally: true,
          });
        } else if (filter === 'supermoon' && pos.distanceKm >= 404_000) {
          hits.push({
            id: `mm-${dateIso}`,
            kind: 'micromoon',
            category: 'supermoon',
            dateIso,
            utcMs: ms,
            label: MICROMOON_LABEL[lang] ?? 'Micromoon',
            detail: `${Math.round(pos.distanceKm).toLocaleString()} km`,
            color: '#CBD5E1',
            daysFromNow: daysFrom(ms),
            lockedCategoryLabel: MICROMOON_LABEL[lang] ?? 'Micromoon',
            visibleLocally: true,
          });
        }

        if (monthKey === prevMonthKey) {
          hits.push({
            id: `bm-${dateIso}`,
            kind: 'blue_moon',
            category: 'supermoon',
            dateIso,
            utcMs: ms,
            label: BLUE_MOON_LABEL[lang] ?? 'Blue Moon',
            detail: '2.ª 🌕',
            color: '#818CF8',
            daysFromNow: daysFrom(ms),
            lockedCategoryLabel: BLUE_MOON_LABEL[lang] ?? 'Blue Moon',
            visibleLocally: true,
          });
        }
        prevMonthKey = monthKey;
        cursor = new Date(ms + 25 * 86_400_000);
        guard += 1;
      }
    } catch {
      // ignore
    }
  }

  // 4. Equinoccios y Solsticios
  if (filter === 'all' || filter === 'season') {
    const north = latitude >= 0;
    const seasonDict = SEASON_LABELS[lang] ?? SEASON_LABELS.en;
    for (let y = startYear; y <= endYear; y += 1) {
      const seasons = getSeasonsForYear(y);
      for (const se of seasons) {
        if (se.utcMs < startMs || se.utcMs > endMs) continue;
        const key = `${se.seasonKey}_${north ? 'n' : 's'}` as keyof typeof seasonDict;
        hits.push({
          id: `sea-${se.localDateIso}-${se.seasonKey}`,
          kind: 'season',
          category: 'season',
          dateIso: se.localDateIso,
          utcMs: se.utcMs,
          label: seasonDict[key],
          detail: formatLocalTime(se.utcMs, lang),
          color: '#34D399',
          daysFromNow: daysFrom(se.utcMs),
          lockedCategoryLabel: seasonDict.jun_solstice_n,
          visibleLocally: true,
        });
      }
    }
  }

  // 5. Lluvias de estrellas principales
  if (filter === 'all' || filter === 'meteor') {
    for (let y = startYear; y <= endYear; y += 1) {
      for (const shower of METEOR_SHOWERS) {
        const peakDate = new Date(y, shower.month - 1, shower.dayStart, 23, 30, 0);
        const ms = peakDate.getTime();
        if (ms < startMs || ms > endMs) continue;
        const dateIso = toLocalDateIso(ms);
        hits.push({
          id: `met-${y}-${shower.id}`,
          kind: 'meteor',
          category: 'meteor',
          dateIso,
          utcMs: ms,
          label: shower.names[lang] ?? shower.names.en,
          detail: `~${shower.zhr}/h`,
          color: '#F472B6',
          daysFromNow: daysFrom(ms),
          lockedCategoryLabel: METEOR_SHOWERS[3].names[lang] ?? 'Meteor shower',
          visibleLocally: true,
        });
      }
    }
  }

  // Deduplicar por id y ordenar cronológicamente
  const seen = new Set<string>();
  const unique = hits.filter((h) => {
    if (seen.has(h.id)) return false;
    seen.add(h.id);
    return true;
  });
  unique.sort((a, b) => a.utcMs - b.utcMs);
  const sliced = unique.slice(0, maxResults);

  if (ephemerisSearchCache.size > 48) {
    ephemerisSearchCache.clear();
  }
  ephemerisSearchCache.set(cacheKey, sliced);
  return sliced;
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
