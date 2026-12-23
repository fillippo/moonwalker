/**
 * Perfiles unificados de actividad nocturna en MoonWalker.
 * Cada perfil modifica comportamiento real (escala del radar, física de luz,
 * puntuación Luna vs. Estrellas/Aurora y alertas térmicas), no solo la etiqueta.
 */

import { calculateFeelsLikeC } from '@/core/utils/formatters';

export type NightActivityId = 'hiking' | 'mushing_snow' | 'stars_aurora';

export interface NightActivityProfileSpec {
  readonly id: NightActivityId;
  readonly typicalSpeedMs: number;
  readonly hazardReactionSeconds: number;
  readonly scoreMode: 'moonlight' | 'dark_sky_aurora';
  readonly thermalProfile: 'human' | 'sled_dog';
}

export const NIGHT_ACTIVITY_PROFILES: Record<NightActivityId, NightActivityProfileSpec> = {
  hiking: {
    id: 'hiking',
    typicalSpeedMs: 1.2, // ~4.3 km/h
    hazardReactionSeconds: 0, // Mantiene umbrales clásicos 20m / 60m
    scoreMode: 'moonlight',
    thermalProfile: 'human',
  },
  mushing_snow: {
    id: 'mushing_snow',
    typicalSpeedMs: 5.0, // ~18 km/h (trineos / esquí descenso)
    hazardReactionSeconds: 9, // ~45 m de margen a 18 km/h
    scoreMode: 'moonlight',
    thermalProfile: 'sled_dog',
  },
  stars_aurora: {
    id: 'stars_aurora',
    typicalSpeedMs: 0.9,
    hazardReactionSeconds: 0,
    scoreMode: 'dark_sky_aurora',
    thermalProfile: 'human',
  },
};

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
