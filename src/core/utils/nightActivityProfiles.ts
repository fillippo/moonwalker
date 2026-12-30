/**
 * Perfiles unificados de actividad nocturna en MoonWalker.
 * Cada perfil modifica comportamiento real (escala del radar, física de luz,
 * puntuación Luna vs. Estrellas/Aurora y alertas térmicas/terreno), no solo la etiqueta.
 */

import { calculateFeelsLikeC } from '@/core/utils/formatters';
import type { GpxSlopeSummary } from '@/core/utils/gpxParser';
import type { HourlyMoonEvaluation, OptimalWindow } from '@/domain/models';

export type NightActivityId =
  | 'hiking'
  | 'trail_running'
  | 'mushing_snow'
  | 'ski_touring'
  | 'marine_night'
  | 'stars_aurora';

export function isNightActivityId(value: string | null | undefined): value is NightActivityId {
  return (
    value === 'hiking' ||
    value === 'trail_running' ||
    value === 'mushing_snow' ||
    value === 'ski_touring' ||
    value === 'marine_night' ||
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
  /** true si este perfil asume habitualmente terreno nevado salvo que el usuario lo desactive */
  readonly defaultSnowCover?: boolean;
  /** true si este perfil consulta condiciones marítimas (oleaje, SST, corriente, moon path) */
  readonly defaultMarine?: boolean;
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
    typicalSpeedMs: 5.0, // ~18 km/h (trineos de perros)
    hazardReactionSeconds: 9, // ~45 m de margen a 18 km/h
    fallbackSpeedMs: 4.0, // Mantiene >= 36m de margen si el GPS pierde velocidad momentáneamente
    scoreMode: 'moonlight',
    thermalProfile: 'sled_dog',
  },
  ski_touring: {
    id: 'ski_touring',
    typicalSpeedMs: 4.5, // Mixto subida lenta / bajada rápida en esquís o raquetas
    hazardReactionSeconds: 8, // Amplio margen en bajada nocturna
    fallbackSpeedMs: 4.5, // Mantiene >= 36m si el GPS omite velocidad un instante
    scoreMode: 'moonlight',
    thermalProfile: 'human',
    defaultSnowCover: true,
  },
  marine_night: {
    id: 'marine_night',
    typicalSpeedMs: 3.0, // ~5,8 kn (kayak / vela costera mixta)
    hazardReactionSeconds: 8,
    fallbackSpeedMs: 2.5,
    scoreMode: 'moonlight',
    thermalProfile: 'human',
    defaultMarine: true,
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
 * Convierte la pendiente máxima (%) de un GPX en grados y clasifica exposición orientativa a aludes.
 * Nota: NO sustituye el boletín oficial de aludes (BPA/EAWS).
 */
export function computeAvalancheSlopeWarning(
  slopeSummary: GpxSlopeSummary | null | undefined,
): { readonly maxDeg: number; readonly level: 'none' | 'caution' | 'danger'; readonly thirdIndex: 0 | 1 | 2 | null } {
  if (!slopeSummary) return { maxDeg: 0, level: 'none', thirdIndex: null };
  const isDescent = slopeSummary.maxDescentPercent >= slopeSummary.maxClimbPercent;
  const maxPct = Math.max(slopeSummary.maxClimbPercent, slopeSummary.maxDescentPercent);
  const deg = Math.round((Math.atan(maxPct / 100) * 180) / Math.PI);
  const thirdIndex = isDescent
    ? (slopeSummary.steepDescentThirdIndex ?? slopeSummary.steepClimbThirdIndex ?? null)
    : (slopeSummary.steepClimbThirdIndex ?? slopeSummary.steepDescentThirdIndex ?? null);
  if (deg >= 30) return { maxDeg: deg, level: 'danger', thirdIndex };
  if (deg >= 25) return { maxDeg: deg, level: 'caution', thirdIndex };
  return { maxDeg: deg, level: 'none', thirdIndex: null };
}

export interface RefreezeAssessment {
  readonly kind: 'none' | 'refreeze' | 'summit_freeze' | 'iso_cross';
  readonly level: 'none' | 'caution' | 'danger';
  readonly summitTempC?: number;
  readonly freezingLevelHeightM?: number;
}

/**
 * Estima riesgo de sobrehelada / costra / hielo azul combinando:
 * - deshielo o lluvia en las últimas 24 h seguido de bajada <= 0 °C,
 * - cruce de la isoterma 0 °C (`freezingLevelHeightM`) con la cota del GPX,
 * - y gradiente adiabático (-0,65 °C / 100 m) hacia la cota máxima del GPX.
 */
export function computeRefreezeAssessment(params: {
  readonly currentTempC: number;
  readonly currentHumidityPct?: number | null;
  readonly past24hMaxTempC?: number | null;
  readonly past24hPrecipMm?: number | null;
  readonly soilTemp0cmC?: number | null;
  readonly snowDepthM?: number | null;
  readonly freezingLevelHeightM?: number | null;
  readonly modelElevationM?: number | null;
  readonly routeMinElevationM?: number | null;
  readonly routeMaxElevationM?: number | null;
}): RefreezeAssessment {
  const {
    currentTempC,
    currentHumidityPct = null,
    past24hMaxTempC = null,
    past24hPrecipMm = 0,
    soilTemp0cmC = null,
    snowDepthM = null,
    freezingLevelHeightM = null,
    modelElevationM = null,
    routeMinElevationM = null,
    routeMaxElevationM = null,
  } = params;

  const hasSpan =
    typeof routeMinElevationM === 'number' &&
    typeof routeMaxElevationM === 'number' &&
    routeMaxElevationM - routeMinElevationM >= 400;

  // Estimación de temperatura en cima mediante gradiente térmico estándar (-0,65 °C / 100 m)
  let summitTempC: number | undefined;
  if (typeof routeMaxElevationM === 'number' && Number.isFinite(routeMaxElevationM)) {
    const refElev =
      typeof modelElevationM === 'number' && Number.isFinite(modelElevationM)
        ? modelElevationM
        : typeof routeMinElevationM === 'number' && Number.isFinite(routeMinElevationM)
          ? (routeMinElevationM + routeMaxElevationM) / 2
          : null;
    if (refElev !== null && routeMaxElevationM - refElev >= 150) {
      summitTempC = Number((currentTempC - ((routeMaxElevationM - refElev) / 100) * 0.65).toFixed(1));
    }
  }

  // 1) Re-helado clásico: exige humedad real (lluvia previa, nieve, humedad alta o suelo húmedo)
  //    Evita disparar «peligro de hielo azul» en noches de invierno secas sin agua ni nieve.
  const hasRealMoisture =
    (typeof past24hPrecipMm === 'number' && past24hPrecipMm >= 0.8) ||
    (typeof snowDepthM === 'number' && snowDepthM >= 0.03) ||
    (typeof currentHumidityPct === 'number' && currentHumidityPct >= 80);
  const hadThawWithMoisture =
    typeof past24hMaxTempC === 'number' &&
    past24hMaxTempC >= 1.5 &&
    ((typeof currentHumidityPct === 'number' && currentHumidityPct >= 70) ||
      (typeof soilTemp0cmC === 'number' && soilTemp0cmC > 0.2));
  const hadThawOrWet = hasRealMoisture || hadThawWithMoisture;

  if (currentTempC <= 0 && hadThawOrWet) {
    const heavyMoisture =
      (past24hPrecipMm ?? 0) >= 1.5 || (snowDepthM ?? 0) >= 0.05;
    return {
      kind: 'refreeze',
      level: currentTempC <= -2 && heavyMoisture ? 'danger' : 'caution',
      summitTempC,
      freezingLevelHeightM: freezingLevelHeightM ?? undefined,
    };
  }

  // 2) Isoterma 0 °C cruzando el rango de altitud del track .gpx
  if (
    typeof freezingLevelHeightM === 'number' &&
    typeof routeMinElevationM === 'number' &&
    typeof routeMaxElevationM === 'number' &&
    freezingLevelHeightM >= routeMinElevationM - 100 &&
    freezingLevelHeightM <= routeMaxElevationM + 100
  ) {
    return {
      kind: 'iso_cross',
      level: hadThawOrWet ? 'danger' : 'caution',
      summitTempC,
      freezingLevelHeightM: Math.round(freezingLevelHeightM),
    };
  }

  // 3) Helada en la parte alta aunque abajo parezca templado (solo rutas con >= 400 m desnivel)
  if (hasSpan && summitTempC !== undefined && summitTempC <= 0 && currentTempC > 0.5) {
    return {
      kind: 'summit_freeze',
      level: hadThawOrWet ? 'caution' : 'caution',
      summitTempC,
      freezingLevelHeightM: freezingLevelHeightM ?? undefined,
    };
  }

  return {
    kind: 'none',
    level: 'none',
    summitTempC,
    freezingLevelHeightM: freezingLevelHeightM ?? undefined,
  };
}

/** Detecta luz plana / whiteout nocturno sobre nieve (nubes bajas o niebla borran el relieve). */
export function computeFlatLightSnowRisk(params: {
  readonly snowActive: boolean;
  readonly visibilityM?: number | null;
  readonly cloudsPct?: number | null;
  readonly fogPercent?: number | null;
}): 'none' | 'caution' | 'danger' {
  if (!params.snowActive) return 'none';
  if ((params.visibilityM ?? 20_000) < 1500 || (params.fogPercent ?? 0) >= 60) {
    return 'danger';
  }
  if ((params.visibilityM ?? 20_000) < 4000 || (params.cloudsPct ?? 0) >= 85) {
    return 'caution';
  }
  return 'none';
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
 * Multiplicador conservador de albedo de nieve (manual o implícito en `ski_touring`, 0 €/mes).
 * `capAt100 = false` permite devolver la claridad relativa real (> 100 %, p. ej. 125–132 %)
 * para el sobre-anillo continuo de sobreiluminación y el panel físico de Luz Natural.
 */
export function computeSnowAdjustedLightPct(
  baseLightPct: number,
  snowCover: boolean,
  capAt100 = true,
): number {
  const raw = snowCover ? Math.round(baseLightPct * 1.32) : Math.round(baseLightPct);
  const clampedLow = Math.max(0, raw);
  return capAt100 ? Math.min(100, clampedLow) : Math.min(140, clampedLow);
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

export type SnowPresenceStatus = 'confirmed' | 'absent' | 'unknown';

export interface SnowPresenceAssessment {
  readonly status: SnowPresenceStatus;
  /** true cuando el modelo marca ausencia de nieve en base pero la cima GPX está ≥400 m más arriba y cerca/bajo 0 °C */
  readonly possibleHighAltitudeSnow: boolean;
  readonly modelElevationM?: number;
  readonly routeMaxElevationM?: number;
}

/**
 * Clasifica con honestidad si consta nieve acumulada real en la ubicación actual:
 * - `confirmed`: espesor ≥ 5 cm o nieve nueva ≥ 2 cm en 24 h.
 * - `absent`: el modelo sí devolvió dato y no consta manto suficiente.
 * - `unknown`: offline / sin dato de espesor (no afirmar ausencia de nieve).
 */
export function assessSnowPresence(params: {
  readonly snowDepthM?: number;
  readonly snowfall24hCm?: number;
  readonly modelElevationM?: number;
  readonly freezingLevelHeightM?: number;
  readonly routeMaxElevationM?: number | null;
}): SnowPresenceAssessment {
  const {
    snowDepthM,
    snowfall24hCm,
    modelElevationM,
    freezingLevelHeightM,
    routeMaxElevationM,
  } = params;

  if (typeof snowDepthM !== 'number' || !Number.isFinite(snowDepthM)) {
    return {
      status: 'unknown',
      possibleHighAltitudeSnow: false,
      modelElevationM,
      ...(typeof routeMaxElevationM === 'number' ? { routeMaxElevationM } : {}),
    };
  }

  if (snowDepthM >= 0.05 || (typeof snowfall24hCm === 'number' && snowfall24hCm >= 2)) {
    return {
      status: 'confirmed',
      possibleHighAltitudeSnow: false,
      modelElevationM,
      ...(typeof routeMaxElevationM === 'number' ? { routeMaxElevationM } : {}),
    };
  }

  const possibleHighAltitudeSnow =
    typeof routeMaxElevationM === 'number' &&
    typeof modelElevationM === 'number' &&
    routeMaxElevationM - modelElevationM >= 400 &&
    (typeof freezingLevelHeightM !== 'number' || routeMaxElevationM >= freezingLevelHeightM - 300);

  return {
    status: 'absent',
    possibleHighAltitudeSnow,
    modelElevationM,
    ...(typeof routeMaxElevationM === 'number' ? { routeMaxElevationM } : {}),
  };
}

/**
 * Calcula el bonus de reflejo especular lunar sobre el agua («camino de plata» / moon path).
 * A diferencia de la nieve (difuso hasta +40 %), en el mar es direccional (+8..+20 % máx.)
 * y solo aparece con Luna baja–media (5°–38°), visibilidad limpia y mar en calma/rizado suave.
 */
export function computeMarineMoonPathBonusPct(params: {
  readonly marineConfirmed: boolean;
  readonly moonAltitudeDeg: number;
  readonly baseLightPct: number;
  readonly waveHeightM?: number;
  readonly cloudsPct: number;
  readonly fogPercent?: number;
  readonly visibilityM: number;
}): number {
  const {
    marineConfirmed,
    moonAltitudeDeg,
    baseLightPct,
    waveHeightM,
    cloudsPct,
    fogPercent = 0,
    visibilityM,
  } = params;
  if (!marineConfirmed) return 0;
  if (moonAltitudeDeg < 5 || moonAltitudeDeg > 38) return 0;
  if (baseLightPct < 10) return 0;
  if (fogPercent >= 35 || visibilityM < 4000 || cloudsPct >= 70) return 0;
  if (typeof waveHeightM === 'number' && waveHeightM >= 1.2) return 0;

  const altFactor = Math.max(0, 1 - Math.abs(moonAltitudeDeg - 19) / 20);
  const seaFactor =
    typeof waveHeightM === 'number'
      ? waveHeightM <= 0.35
        ? 1.0
        : Math.max(0.35, 1 - (waveHeightM - 0.35) / 0.95)
      : 0.7;
  const skyFactor = Math.max(0.3, 1 - cloudsPct / 95);
  const bonus = Math.round(20 * altFactor * seaFactor * skyFactor);
  return Math.max(0, Math.min(20, bonus));
}

export function msToKnots(ms: number): number {
  return Number((ms * 1.94384).toFixed(1));
}
