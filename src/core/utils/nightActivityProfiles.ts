/**
 * Perfiles unificados de actividad nocturna en MoonWalker.
 * Cada perfil modifica comportamiento real (escala del radar, física de luz,
 * puntuación Luna vs. Estrellas/Aurora y alertas térmicas/terreno), no solo la etiqueta.
 */

import { calculateFeelsLikeC } from '@/core/utils/formatters';
import type { HourlyMoonEvaluation, OptimalWindow } from '@/domain/models';

export type NightActivityId = 'hiking' | 'trail_running' | 'mushing_snow' | 'stars_aurora';

export function isNightActivityId(value: string | null | undefined): value is NightActivityId {
  return (
    value === 'hiking' ||
    value === 'trail_running' ||
    value === 'mushing_snow' ||
    value === 'stars_aurora'
  );
}

export interface NightActivityProfileSpec {
  readonly id: NightActivityId;
  readonly typicalSpeedMs: number;
  readonly hazardReactionSeconds: number;
  /** Velocidad conservadora mínima si el GPS omite temporalmente `speedMs` (perfiles rápidos) */
  readonly fallbackSpeedMs: number;
  readonly scoreMode: 'moonlight' | 'dark_sky_aurora';
  readonly thermalProfile: 'human' | 'sled_dog';
}

export const NIGHT_ACTIVITY_PROFILES: Record<NightActivityId, NightActivityProfileSpec> = {
  hiking: {
    id: 'hiking',
    typicalSpeedMs: 1.2, // ~4.3 km/h
    hazardReactionSeconds: 0, // Mantiene umbrales clásicos 20m / 60m
    fallbackSpeedMs: 0,
    scoreMode: 'moonlight',
    thermalProfile: 'human',
  },
  trail_running: {
    id: 'trail_running',
    typicalSpeedMs: 3.0, // ~10.8 km/h
    hazardReactionSeconds: 6, // Margen ágil ante peligros y giros bruscos en bajada
    fallbackSpeedMs: 2.8, // Evita caer a 20m si el GPS omite velocidad un instante
    scoreMode: 'moonlight',
    thermalProfile: 'human',
  },
  mushing_snow: {
    id: 'mushing_snow',
    typicalSpeedMs: 5.0, // ~18 km/h (trineos / esquí descenso)
    hazardReactionSeconds: 9, // ~45 m de margen a 18 km/h
    fallbackSpeedMs: 4.0, // Mantiene >= 36m de margen si el GPS pierde velocidad momentáneamente
    scoreMode: 'moonlight',
    thermalProfile: 'sled_dog',
  },
  stars_aurora: {
    id: 'stars_aurora',
    typicalSpeedMs: 0.9,
    hazardReactionSeconds: 0,
    fallbackSpeedMs: 0,
    scoreMode: 'dark_sky_aurora',
    thermalProfile: 'human',
  },
};

export interface TrailRunningAdvisory {
  readonly level: 'ok' | 'caution' | 'danger';
  readonly kind: 'ok' | 'wet_slip' | 'ice_risk';
}

/**
 * Evaluador de firme rápido para trail running nocturno:
 * resalta riesgo de hielo o terreno resbaladizo en descensos rápidos.
 */
export function evaluateTrailRunningAdvisory(params: {
  readonly tempC?: number | null;
  readonly humidityPct?: number | null;
  readonly precipMm?: number | null;
}): TrailRunningAdvisory {
  const temp = typeof params.tempC === 'number' && Number.isFinite(params.tempC) ? params.tempC : null;
  const hum = typeof params.humidityPct === 'number' && Number.isFinite(params.humidityPct) ? params.humidityPct : null;
  const precip = typeof params.precipMm === 'number' && Number.isFinite(params.precipMm) ? params.precipMm : 0;

  if (temp !== null && temp <= 1.0 && ((hum !== null && hum >= 80) || precip >= 0.3)) {
    return { level: 'danger', kind: 'ice_risk' };
  }
  if (precip >= 1.0 || (hum !== null && hum >= 88)) {
    return { level: 'caution', kind: 'wet_slip' };
  }
  return { level: 'ok', kind: 'ok' };
}

/**
 * Calcula sensación térmica con viento aparente combinando viento meteorológico
 * y velocidad propia de desplazamiento (`speedMs`).
 */
export function computeApparentWindChillC(
  tempC: number,
  ambientWindMs: number,
  gpsSpeedMs?: number | null,
): number {
  const travelMs =
    typeof gpsSpeedMs === 'number' && Number.isFinite(gpsSpeedMs) && gpsSpeedMs > 0.5
      ? gpsSpeedMs
      : 0;
  const effectiveWindMs = Math.max(0, ambientWindMs) + travelMs * 0.65;
  return calculateFeelsLikeC(tempC, effectiveWindMs);
}

/**
 * Multiplicador conservador de albedo de nieve (manual, 0 €/mes, global).
 * Nunca sustituye frontal de respaldo.
 */
export function computeSnowAdjustedLightPct(baseLightPct: number, snowCover: boolean): number {
  if (!snowCover) return Math.max(0, Math.min(100, Math.round(baseLightPct)));
  return Math.max(0, Math.min(100, Math.round(baseLightPct * 1.32)));
}

export type CanineThermalLevel = 'ok' | 'caution' | 'danger';
export type CanineThermalKind =
  | 'ok'
  | 'heat_ifss'
  | 'heat_f_hum'
  | 'cold_ifss'
  | 'cold_extreme'
  | 'overflow_risk';

export interface CanineThermalAdvisory {
  readonly level: CanineThermalLevel;
  readonly kind: CanineThermalKind;
  readonly apparentChillC: number;
  readonly heatIndexFPlusH?: number;
}

/**
 * Alertas térmicas orientativas para perros de tiro / mushing (IFSS + regla práctica °F + %H).
 * No sustituye criterio veterinario ni normativa oficial de carrera.
 */
export function evaluateCanineThermalAdvisory(params: {
  readonly tempC: number;
  readonly humidityPct?: number;
  readonly ambientWindMs: number;
  readonly gpsSpeedMs?: number | null;
  readonly snowCover: boolean;
}): CanineThermalAdvisory {
  const chillC = computeApparentWindChillC(
    params.tempC,
    params.ambientWindMs,
    params.gpsSpeedMs,
  );
  const tempF = params.tempC * 1.8 + 32;
  const hum = typeof params.humidityPct === 'number' ? params.humidityPct : 50;
  const fPlusH = Math.round(tempF + hum);

  if (!params.snowCover) {
    if (params.tempC >= 18 || fPlusH >= 120) {
      return {
        level: 'danger',
        kind: params.tempC >= 18 ? 'heat_ifss' : 'heat_f_hum',
        apparentChillC: chillC,
        heatIndexFPlusH: fPlusH,
      };
    }
    if (params.tempC >= 15 || fPlusH >= 100) {
      return {
        level: 'caution',
        kind: params.tempC >= 15 ? 'heat_ifss' : 'heat_f_hum',
        apparentChillC: chillC,
        heatIndexFPlusH: fPlusH,
      };
    }
    return { level: 'ok', kind: 'ok', apparentChillC: chillC, heatIndexFPlusH: fPlusH };
  }

  if (chillC <= -30) {
    return { level: 'danger', kind: 'cold_extreme', apparentChillC: chillC };
  }
  if (chillC <= -18) {
    return { level: 'caution', kind: 'cold_ifss', apparentChillC: chillC };
  }
  if (params.tempC >= -1 && params.tempC <= 1.5) {
    return { level: 'caution', kind: 'overflow_risk', apparentChillC: chillC };
  }
  return { level: 'ok', kind: 'ok', apparentChillC: chillC };
}

/**
 * Puntuación independiente para **Estrellas y Aurora**:
 * - SIN veto `moon_below_horizon` (al contrario: la Luna bajo el horizonte es ideal).
 * - Usa crepúsculo astronómico (-18°) para oscuridad profunda.
 * - Penaliza `iluminación × altitud lunar` y premia cielo despejado + probabilidad Aurora/Kp.
 */
export function computeDarkSkyAuroraScore(params: {
  readonly moonIlluminationPct: number;
  readonly moonAltitudeDeg: number;
  readonly sunAltitudeDeg: number;
  readonly cloudsPct: number;
  readonly kpIndex?: number | null;
  readonly auroraProbPct?: number | null;
}): number {
  if (params.sunAltitudeDeg > -6) return 0;

  // Factor solar: pleno entre -18° y -90°, penalizado en crepúsculo civil/náutico
  const sunDarkFactor =
    params.sunAltitudeDeg <= -18
      ? 1
      : params.sunAltitudeDeg <= -12
        ? 0.72
        : 0.35;

  // Penalización lunar: 0 si la Luna está bajo el horizonte
  const moonAltNorm = Math.max(0, Math.min(1, params.moonAltitudeDeg / 65));
  const moonGlare = (Math.max(0, Math.min(100, params.moonIlluminationPct)) / 100) * moonAltNorm;
  const moonDarkScore = (1 - moonGlare * 0.85) * 100;

  const clearSkyScore = Math.max(0, 100 - Math.max(0, Math.min(100, params.cloudsPct)));

  // Bono opcional de aurora cuando llega Kp / OVATION
  let auroraBonus = 0;
  if (typeof params.auroraProbPct === 'number' && Number.isFinite(params.auroraProbPct)) {
    auroraBonus += Math.min(12, Math.max(0, params.auroraProbPct * 0.14));
  } else if (typeof params.kpIndex === 'number' && Number.isFinite(params.kpIndex)) {
    auroraBonus += Math.min(12, Math.max(0, (params.kpIndex - 1) * 2.4));
  }

  const raw = (clearSkyScore * 0.62 + moonDarkScore * 0.38) * sunDarkFactor + auroraBonus;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Encuentra la mejor ventana continua para **Estrellas y Aurora** usando `computeDarkSkyAuroraScore`.
 * Devuelve `null` si ningún tramo supera puntuación > 0 (evita elegir horas diurnas como "oscuras").
 */
export function findBestDarkSkyWindow(params: {
  readonly evaluations: readonly HourlyMoonEvaluation[];
  readonly durationMinutes: number;
  readonly stepMinutes?: number;
  readonly minStartUtcMs?: number;
  readonly kpIndex?: number | null;
  readonly auroraProbPct?: number | null;
  readonly summaryTextBuilder: (score: number, cloudsPct: number, kp?: number | null) => string;
}): OptimalWindow | null {
  const {
    evaluations,
    durationMinutes,
    stepMinutes = 15,
    minStartUtcMs,
    kpIndex = null,
    auroraProbPct = null,
    summaryTextBuilder,
  } = params;
  if (evaluations.length === 0) return null;

  const steps = Math.max(1, Math.round(durationMinutes / stepMinutes));
  let bestStart = -1;
  let bestAvg = 0;
  let bestClouds = 0;
  let bestIllum = 0;
  let bestPeak = -1;
  let bestPeakMs = evaluations[0].timestampUtcMs;

  for (let i = 0; i <= evaluations.length - steps; i += 1) {
    if (minStartUtcMs !== undefined && evaluations[i].timestampUtcMs < minStartUtcMs) {
      continue;
    }
    let scoreSum = 0;
    let cloudsSum = 0;
    let illumSum = 0;
    let localPeak = -1;
    let localPeakMs = evaluations[i].timestampUtcMs;
    for (let j = i; j < i + steps; j += 1) {
      const ev = evaluations[j];
      const s = computeDarkSkyAuroraScore({
        moonIlluminationPct: ev.moon.illuminationPercent,
        moonAltitudeDeg: ev.moon.position.altitudeDeg,
        sunAltitudeDeg: ev.moon.sunAltitudeDeg,
        cloudsPct: ev.weather.cloudsPercent,
        kpIndex,
        auroraProbPct,
      });
      scoreSum += s;
      cloudsSum += ev.weather.cloudsPercent;
      illumSum += ev.moon.illuminationPercent;
      if (s > localPeak) {
        localPeak = s;
        localPeakMs = ev.timestampUtcMs;
      }
    }
    const avg = scoreSum / steps;
    if (avg > bestAvg) {
      bestAvg = avg;
      bestStart = i;
      bestClouds = cloudsSum / steps;
      bestIllum = illumSum / steps;
      bestPeak = localPeak;
      bestPeakMs = localPeakMs;
    }
  }

  if (bestStart < 0 || bestAvg <= 0) return null;
  const endIdx = Math.min(evaluations.length - 1, bestStart + steps - 1);
  const roundedScore = Math.max(0, Math.min(100, Math.round(bestAvg)));
  const roundedClouds = Math.max(0, Math.min(100, Math.round(bestClouds)));
  return {
    startUtcMs: evaluations[bestStart].timestampUtcMs,
    endUtcMs: evaluations[endIdx].timestampUtcMs + stepMinutes * 60_000,
    durationMinutes,
    averageScore: roundedScore,
    peakScore: Math.max(0, Math.min(100, Math.round(bestPeak))),
    peakUtcMs: bestPeakMs,
    averageIlluminationPercent: Math.round(bestIllum),
    averageCloudsPercent: roundedClouds,
    meetsIdealThreshold: roundedScore >= 65,
    summaryText: summaryTextBuilder(roundedScore, roundedClouds, kpIndex),
  };
}
