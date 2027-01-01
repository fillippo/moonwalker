/**
 * MoonWalker Night Trail Profile — Risk Matrix v1.0
 *
 * Modelo abierto y determinista para ponderar el riesgo efectivo de una ruta `.gpx`
 * o de un instante del simulador en función de:
 *   1) Amenaza física base (`<mw:advisory>`, `slopeSummary`, `observed.surface`, sobrehelada, niebla, clima)
 *   2) Actividad que pretende realizar el usuario (`targetActivity` — puede diferir de la grabada)
 *   3) Intensidad prevista (`easy` | `moderate` | `high`)
 *   4) Experiencia en montaña nocturna (`beginner` | `intermediate` | `expert`)
 *
 * NOTA IMPORTANTE:
 * - Estos coeficientes NO se almacenan dentro de cada archivo `.gpx` (solo se guardan
 *   los hechos estables y opcionalmente `<mw:intensity>` / `<mw:experience>`).
 * - Los resultados son ESTIMACIONES orientativas de condiciones físicas: la decisión
 *   final de cómo y si realizar la actividad corresponde siempre al usuario.
 */

import type { MwNightProfile, NightForecastSnapshot } from '@/core/utils/gpxNightProfile';
import type { GpxSlopeSummary } from '@/core/utils/gpxParser';
import {
  computeAvalancheSlopeWarning,
  computeFlatLightSnowRisk,
  computeRefreezeAssessment,
  evaluateCanineThermalAdvisory,
  isNightActivityId,
  type NightActivityId,
} from '@/core/utils/nightActivityProfiles';

export const RISK_MATRIX_VERSION = '1.0';

export type NightIntensity = 'easy' | 'moderate' | 'high';
export type NightExperience = 'beginner' | 'intermediate' | 'expert';

export function isNightIntensity(value: string | null | undefined): value is NightIntensity {
  return value === 'easy' || value === 'moderate' || value === 'high';
}

export function isNightExperience(value: string | null | undefined): value is NightExperience {
  return value === 'beginner' || value === 'intermediate' || value === 'expert';
}

export type RiskFactorKind =
  | 'wet_slip'
  | 'steep_ice'
  | 'low_vis'
  | 'wind_exposure'
  | 'darkness';

export const INTENSITY_FACTORS: Readonly<Record<NightIntensity, number>> = {
  easy: 0.85,
  moderate: 1.0,
  high: 1.25,
};

export const EXPERIENCE_FACTORS: Readonly<Record<NightExperience, number>> = {
  beginner: 1.2,
  intermediate: 1.0,
  expert: 0.88,
};

export const ACTIVITY_RISK_FACTORS: Readonly<
  Record<NightActivityId, Readonly<Record<RiskFactorKind, number>>>
> = {
  hiking: {
    wet_slip: 1.0,
    steep_ice: 1.0,
    low_vis: 1.0,
    wind_exposure: 1.0,
    darkness: 1.0,
  },
  trail_running: {
    wet_slip: 1.4,
    steep_ice: 1.5,
    low_vis: 1.2,
    wind_exposure: 1.15,
    darkness: 1.3,
  },
  mushing_snow: {
    wet_slip: 1.25,
    steep_ice: 1.6,
    low_vis: 1.35,
    wind_exposure: 1.4,
    darkness: 1.25,
  },
  ski_touring: {
    wet_slip: 1.2,
    steep_ice: 1.65,
    low_vis: 1.5,
    wind_exposure: 1.35,
    darkness: 1.3,
  },
  marine_night: {
    wet_slip: 0.8,
    steep_ice: 0.4,
    low_vis: 1.65, // Niebla marina sin referencias visuales es crítica
    wind_exposure: 1.55,
    darkness: 1.2,
  },
  stars_aurora: {
    wet_slip: 0.6,
    steep_ice: 0.7,
    low_vis: 0.8,
    wind_exposure: 1.2,
    darkness: 0.0, // Invertido: la oscuridad lunar es positiva para estrellas y aurora
  },
};

export type RiskAlertLevel = 'none' | 'info' | 'warn' | 'danger';

export function baseSeverityFromRisk(
  risk?: 'low' | 'moderate' | 'high' | 'critical',
): number {
  switch (risk) {
    case 'critical':
      return 4;
    case 'high':
      return 3;
    case 'moderate':
      return 2;
    case 'low':
      return 1;
    default:
      return 0;
  }
}

export function scoreToAlertLevel(score: number): RiskAlertLevel {
  if (score >= 3.6) return 'danger';
  if (score >= 2.8) return 'warn';
  if (score >= 1.8) return 'info';
  return 'none';
}

export function computeEffectiveRisk(params: {
  readonly baseSeverity: number;
  readonly kind: RiskFactorKind;
  readonly targetActivity: NightActivityId;
  readonly intensity?: NightIntensity;
  readonly experience?: NightExperience;
  /** Garantiza que ser experto/ritmo suave nunca silencie peligros críticos físicos */
  readonly enforceSafetyFloor?: boolean;
}): { score: number; level: RiskAlertLevel } {
  const {
    baseSeverity,
    kind,
    targetActivity,
    intensity = 'moderate',
    experience = 'intermediate',
    enforceSafetyFloor = false,
  } = params;
  if (baseSeverity <= 0) return { score: 0, level: 'none' };

  const fAct = ACTIVITY_RISK_FACTORS[targetActivity][kind];
  if (fAct <= 0) return { score: 0, level: 'none' };

  const fInt = INTENSITY_FACTORS[intensity];
  const fExp = EXPERIENCE_FACTORS[experience];
  const score = Number((baseSeverity * fAct * fInt * fExp).toFixed(2));
  let level = scoreToAlertLevel(score);

  // Suelo de seguridad: peligros críticos físicos (B >= 4 o forceSafetyFloor) jamás bajan de 'warn'
  if ((enforceSafetyFloor || baseSeverity >= 4) && (level === 'none' || level === 'info')) {
    level = 'warn';
  }
  return { score, level };
}

/**
 * Acumula lluvia/nieve real (mm) en las últimas 24 h hasta `targetUtcMs`,
 * ajustando por el paso temporal real (15 min o 1 h) para no multiplicar ×4.
 */
export function computePrecipAccum24h(
  series: readonly {
    readonly timestampUtcMs: number;
    readonly weather: { readonly precipitationMm: number; readonly hasRealWeather?: boolean };
  }[],
  targetUtcMs: number,
): number {
  const startMs = targetUtcMs - 24 * 3_600_000;
  const inRange = series.filter(
    (e) =>
      e.timestampUtcMs >= startMs &&
      e.timestampUtcMs <= targetUtcMs &&
      e.weather.hasRealWeather !== false,
  );
  if (inRange.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < inRange.length; i += 1) {
    let stepHours = 1;
    if (i > 0) {
      const dtMs = Math.max(60_000, inRange[i].timestampUtcMs - inRange[i - 1].timestampUtcMs);
      stepHours = Math.min(1, dtMs / 3_600_000);
    } else if (inRange.length >= 2) {
      const dtMs = Math.max(60_000, inRange[1].timestampUtcMs - inRange[0].timestampUtcMs);
      stepHours = Math.min(1, dtMs / 3_600_000);
    }
    total += Math.max(0, inRange[i].weather.precipitationMm) * stepHours;
  }
  return Number(total.toFixed(1));
}

export interface ExtendedForecastSnapshot extends NightForecastSnapshot {
  readonly precipMm24h?: number;
  /** Altitud solar (°) para omitir avisos puramente nocturnos si se evalúa de día */
  readonly sunAltitudeDeg?: number;
}

/**
 * Construye el peor caso representativo dentro de una ventana temporal `[startUtcMs, endUtcMs]`
 * para no evaluar una salida nocturna contra el tiempo templado de las 14:00.
 */
export function buildWorstCaseWindowForecast(
  series: readonly {
    readonly timestampUtcMs: number;
    readonly moon: {
      readonly position: { readonly altitudeDeg: number };
      readonly illuminationPercent: number;
    };
    readonly weather: {
      readonly cloudsPercent: number;
      readonly temperatureC: number;
      readonly windSpeedMs: number;
      readonly relativeHumidityPercent?: number;
      readonly visibilityMeters: number;
      readonly precipitationMm: number;
      readonly hasRealWeather?: boolean;
    };
  }[],
  startUtcMs: number,
  endUtcMs: number,
  groundLightPct?: number,
): ExtendedForecastSnapshot {
  const slice = series.filter(
    (e) => e.timestampUtcMs >= startUtcMs && e.timestampUtcMs <= endUtcMs,
  );
  const src = slice.length > 0 ? slice : series;
  if (src.length === 0) return { groundLightPct };

  const realSrc = src.filter((e) => e.weather.hasRealWeather !== false);
  const wSrc = realSrc.length > 0 ? realSrc : src;

  let minTempC = Infinity;
  let maxWindMs = 0;
  let maxHum = 0;
  let hasHum = false;
  let minVisM = Infinity;
  let maxClouds = 0;
  let maxPrecipMm = 0;

  for (const e of wSrc) {
    if (e.weather.temperatureC < minTempC) minTempC = e.weather.temperatureC;
    if (e.weather.windSpeedMs > maxWindMs) maxWindMs = e.weather.windSpeedMs;
    if (typeof e.weather.relativeHumidityPercent === 'number') {
      hasHum = true;
      if (e.weather.relativeHumidityPercent > maxHum) maxHum = e.weather.relativeHumidityPercent;
    }
    if (e.weather.visibilityMeters < minVisM) minVisM = e.weather.visibilityMeters;
    if (e.weather.cloudsPercent > maxClouds) maxClouds = e.weather.cloudsPercent;
    if (e.weather.precipitationMm > maxPrecipMm) maxPrecipMm = e.weather.precipitationMm;
  }

  return {
    groundLightPct,
    cloudsPct: Math.round(maxClouds),
    tempC: Number.isFinite(minTempC) ? Number(minTempC.toFixed(1)) : undefined,
    windKmh: Number((maxWindMs * 3.6).toFixed(1)),
    humidityPct: hasHum ? Math.round(maxHum) : undefined,
    visibilityM: Number.isFinite(minVisM) ? Math.round(minVisM) : undefined,
    precipMm: Number(maxPrecipMm.toFixed(2)),
    precipMm24h: computePrecipAccum24h(series, endUtcMs),
    hasFog: Number.isFinite(minVisM) && minVisM < 4000,
  };
}

export type WeightedAdvisoryKind =
  | 'wet_slip'
  | 'steep_ice'
  | 'low_vis'
  | 'headlamp_required'
  | 'wind_exposure'
  | 'optimal_upside'
  | 'below_min_light'
  | 'historical_surface';

export interface WeightedAdvisoryItem {
  readonly kind: WeightedAdvisoryKind;
  readonly severity: 'danger' | 'warn' | 'info' | 'positive';
  readonly score?: number;
  readonly value?: number;
  readonly target?: number;
  readonly thirdIndex?: 0 | 1 | 2 | null;
  readonly surfaceTags?: readonly string[];
}

export interface WeightedGpxRiskReport {
  readonly items: readonly WeightedAdvisoryItem[];
  readonly rescaledFromActivity: NightActivityId | null;
  readonly hasCriticalOrWarn: boolean;
}

const RANK: Readonly<Record<WeightedAdvisoryItem['severity'], number>> = {
  danger: 4,
  warn: 3,
  info: 2,
  positive: 1,
};

/**
 * Evalúa un `.gpx` (tanto con `<mw:nightProfile>` como externo sin metadatos tipo Wikiloc)
 * combinando `<mw:advisory>`, `<mw:observed.surface>`, `slopeSummary` (≥ 12 %), lluvia 24 h
 * y el triángulo del usuario (`targetActivity × intensity × experience`).
 */
export function evaluateWeightedGpxRisks(params: {
  readonly profile: MwNightProfile | null | undefined;
  readonly slopeSummary?: GpxSlopeSummary | null;
  readonly forecast: ExtendedForecastSnapshot;
  readonly targetActivity: NightActivityId;
  readonly intensity?: NightIntensity;
  readonly experience?: NightExperience;
}): WeightedGpxRiskReport {
  const {
    profile,
    slopeSummary = null,
    forecast,
    targetActivity,
    intensity = 'moderate',
    experience = 'intermediate',
  } = params;

  const adv = profile?.advisory;
  const obs = profile?.observed;
  const items: WeightedAdvisoryItem[] = [];

  const recordedActRaw = profile?.meta.activity;
  const recordedActivity: NightActivityId | null = isNightActivityId(recordedActRaw)
    ? recordedActRaw
    : null;
  const rescaledFromActivity =
    recordedActivity && recordedActivity !== targetActivity ? recordedActivity : null;

  const precipEffective = Math.max(forecast.precipMm ?? 0, forecast.precipMm24h ?? 0);
  const isWet =
    precipEffective >= 1.0 ||
    (typeof forecast.humidityPct === 'number' && forecast.humidityPct >= 85);
  const isFreezing = typeof forecast.tempC === 'number' && forecast.tempC <= 1.0;
  const isHardFreeze = typeof forecast.tempC === 'number' && forecast.tempC <= 0;

  // 1) Riesgo por humedad/lluvia/helada del autor (<mw:advisory.wetSlipRisk>)
  if (adv?.wetSlipRisk && adv.wetSlipRisk !== 'low' && (isWet || isFreezing)) {
    const { score, level } = computeEffectiveRisk({
      baseSeverity: baseSeverityFromRisk(adv.wetSlipRisk),
      kind: 'wet_slip',
      targetActivity,
      intensity,
      experience,
      enforceSafetyFloor: adv.wetSlipRisk === 'critical',
    });
    if (level !== 'none') {
      items.push({
        kind: 'wet_slip',
        severity: level,
        score,
        value: forecast.humidityPct,
      });
    }
  }

  // 2) Cruce físico directo: pendiente pronunciada del GPX (>=12 %) + lluvia 24h / humedad / hielo
  //    Funciona INCLUSO en archivos .gpx externos de Wikiloc sin <mw:nightProfile>!
  const steepSlopePct = slopeSummary
    ? Math.max(slopeSummary.maxDescentPercent, slopeSummary.maxClimbPercent)
    : 0;
  if (steepSlopePct >= 12 && (isWet || isFreezing)) {
    const isDescent = (slopeSummary?.maxDescentPercent ?? 0) >= (slopeSummary?.maxClimbPercent ?? 0);
    const thirdIndex = isDescent
      ? (slopeSummary?.steepDescentThirdIndex ?? slopeSummary?.steepClimbThirdIndex ?? null)
      : (slopeSummary?.steepClimbThirdIndex ?? slopeSummary?.steepDescentThirdIndex ?? null);
    const baseSlope = isFreezing && isWet
      ? steepSlopePct >= 18
        ? 3.5
        : 3.0
      : steepSlopePct >= 18
        ? 2.8
        : 2.3;
    const { score, level } = computeEffectiveRisk({
      baseSeverity: baseSlope,
      kind: 'steep_ice',
      targetActivity,
      intensity,
      experience,
      enforceSafetyFloor: isHardFreeze && isWet && steepSlopePct >= 15,
    });
    if (level !== 'none') {
      items.push({
        kind: 'steep_ice',
        severity: level,
        score,
        value: Math.round(steepSlopePct),
        thirdIndex,
      });
    }
  }

  // 3) Baja visibilidad / niebla (<mw:advisory.lowVisRisk>)
  const badVis =
    Boolean(forecast.hasFog) ||
    (typeof forecast.visibilityM === 'number' && forecast.visibilityM < 4000) ||
    (typeof forecast.cloudsPct === 'number' && forecast.cloudsPct >= 85);
  if (adv?.lowVisRisk && adv.lowVisRisk !== 'low' && badVis) {
    const { score, level } = computeEffectiveRisk({
      baseSeverity: baseSeverityFromRisk(adv.lowVisRisk),
      kind: 'low_vis',
      targetActivity,
      intensity,
      experience,
      enforceSafetyFloor: adv.lowVisRisk === 'critical',
    });
    if (level !== 'none') {
      items.push({
        kind: 'low_vis',
        severity: level,
        score,
        value: forecast.visibilityM,
      });
    }
  }

  // 4) Dependencia de frontal (solo de noche/crepúsculo; en Estrellas/Aurora o pleno día no aplica)
  const isDayForecast =
    typeof forecast.sunAltitudeDeg === 'number' && forecast.sunAltitudeDeg > 0;
  if (
    !isDayForecast &&
    adv?.darknessSensitivity === 'headlamp_required' &&
    targetActivity !== 'stars_aurora'
  ) {
    items.push({ kind: 'headlamp_required', severity: 'info' });
  }

  // 5) Exposición al viento
  if (adv?.windExposureRisk && adv.windExposureRisk !== 'low') {
    const windThreshold = adv.windExposureRisk === 'high' ? 28 : 38;
    if (typeof forecast.windKmh === 'number' && forecast.windKmh >= windThreshold) {
      const { score, level } = computeEffectiveRisk({
        baseSeverity: baseSeverityFromRisk(adv.windExposureRisk),
        kind: 'wind_exposure',
        targetActivity,
        intensity,
        experience,
      });
      if (level !== 'none') {
        items.push({
          kind: 'wind_exposure',
          severity: level,
          score,
          value: Math.round(forecast.windKmh),
        });
      }
    }
  }

  // 6) Recordatorio histórico de superficie difícil en <mw:observed.surface>
  const riskySurfaces = (obs?.surface ?? []).filter(
    (s) => s === 'ice_snow' || s === 'slippery' || s === 'mud',
  );
  if (riskySurfaces.length > 0 && targetActivity !== 'stars_aurora') {
    items.push({
      kind: 'historical_surface',
      severity: 'info',
      surfaceTags: riskySurfaces,
    });
  }

  // 7) Potencial óptimo si se grabó en mala noche
  if (adv?.optimalPotential === 'great' || adv?.optimalPotential === 'exceptional') {
    const recordedPoor =
      (typeof obs?.groundLightPct === 'number' && obs.groundLightPct < 30) ||
      (typeof obs?.cloudsPct === 'number' && obs.cloudsPct > 70) ||
      (typeof obs?.rating === 'number' && obs.rating <= 2);
    if (recordedPoor) {
      items.push({ kind: 'optimal_upside', severity: 'positive' });
    }
  }

  // 8) Luz mínima recomendada (no aplica invertido en stars_aurora ni de pleno día)
  if (
    !isDayForecast &&
    targetActivity !== 'stars_aurora' &&
    typeof adv?.recommendedMinGroundLightPct === 'number' &&
    typeof forecast.groundLightPct === 'number' &&
    forecast.groundLightPct < adv.recommendedMinGroundLightPct
  ) {
    items.push({
      kind: 'below_min_light',
      severity: 'info',
      value: Math.round(forecast.groundLightPct),
      target: Math.round(adv.recommendedMinGroundLightPct),
    });
  }

  items.sort((a, b) => RANK[b.severity] - RANK[a.severity] || (b.score ?? 0) - (a.score ?? 0));

  return {
    items,
    rescaledFromActivity,
    hasCriticalOrWarn: items.some((i) => i.severity === 'danger' || i.severity === 'warn'),
  };
}

export type InstantRiskLevel = 'low' | 'caution' | 'high' | 'critical' | 'partial';

export type InstantRiskFactorId =
  | 'avalanche_bulletin'
  | 'avalanche_slope'
  | 'rain_on_snow'
  | 'marine_waves'
  | 'cold_water'
  | 'marine_current'
  | 'refreeze'
  | 'summit_freeze'
  | 'iso_cross'
  | 'flat_light'
  | 'canine_thermal'
  | 'wet_slip'
  | 'low_vis'
  | 'wind_cold'
  | 'pressure_drop'
  | 'darkness'
  | 'severe_weather'
  | 'no_weather';

export interface InstantRiskFactor {
  readonly id: InstantRiskFactorId;
  readonly points: number;
  readonly severity: 'info' | 'warn' | 'danger';
  readonly value?: number;
}

export type SurfaceSlipHint =
  | 'dew'
  | 'mud_patchy'
  | 'mud_widespread'
  | 'rain_active'
  | 'ice_patchy'
  | 'ice_widespread';

export interface InstantActivityRiskAssessment {
  /** 0..100 (en `partial` representa nivel mínimo prudencial orientativo, nunca verde seguro) */
  readonly percent: number;
  readonly level: InstantRiskLevel;
  /** Régimen solar usado para separar evaluación diurna (solo terreno/meteo/mar) de nocturna */
  readonly lightRegime: 'day' | 'twilight' | 'night';
  /** Matiz físico del firme (rocío vs barro puntual/generalizado vs lluvia vs hielo puntual/generalizado) */
  readonly surfaceHint?: SurfaceSlipHint;
  /** True si de noche con poca luz cuesta más distinguir charcos, barro o placas de hielo */
  readonly lowLightSlipCaveat?: boolean;
  readonly noWeatherData: boolean;
  readonly centerForecastCaveat: boolean;
  readonly summitTempC?: number;
  readonly freezingLevelHeightM?: number;
  readonly snowDepthM?: number;
  readonly snowfall24hCm?: number;
  readonly snowDepthDelta24hCm?: number;
  readonly rainOnSnowRisk?: boolean;
  readonly modelElevationM?: number;
  readonly soilTemp0cmC?: number;
  readonly avalancheSlopeDeg?: number;
  readonly marineWaveHeightM?: number;
  readonly marineSeaTempC?: number;
  readonly primaryFactor: InstantRiskFactor | null;
  readonly factors: readonly InstantRiskFactor[];
}

/**
 * Evaluador continuo de riesgo (0–100 %) para la barra vertical junto al `ScoreRing`.
 * Se actualiza en directo en cada paso del simulador (`current`).
 * - NUNCA devuelve `'low'` (verde) cuando faltan datos meteorológicos reales (`noWeatherData`).
 * - Es completamente independiente de la sobreiluminación por nieve.
 */
export function evaluateInstantActivityRisk(params: {
  readonly targetActivity: NightActivityId;
  readonly intensity?: NightIntensity;
  readonly experience?: NightExperience;
  readonly snowActive: boolean;
  readonly hasRealWeather: boolean;
  readonly isSevereWeather: boolean;
  readonly tempC: number;
  readonly feelsLikeC: number;
  readonly windMs: number;
  readonly humidityPct?: number;
  readonly visibilityM: number;
  readonly cloudsPct: number;
  readonly fogPercent?: number;
  readonly precipMm: number;
  readonly past24hMaxTempC?: number | null;
  readonly past24hPrecipMm?: number | null;
  readonly groundLightPct: number;
  /** Altitud solar (°): > 0 día puro (sin factores nocturnos), -6..0 crepúsculo civil, <= -6 noche */
  readonly sunAltitudeDeg?: number;
  readonly freezingLevelHeightM?: number | null;
  readonly snowDepthM?: number | null;
  readonly snowfall24hCm?: number | null;
  readonly snowDepthDelta24hCm?: number | null;
  readonly rainOnSnowRisk?: boolean;
  readonly soilTemp0cmC?: number | null;
  readonly modelElevationM?: number | null;
  readonly routeDistanceKm?: number | null;
  readonly routeMinElevationM?: number | null;
  readonly routeMaxElevationM?: number | null;
  readonly slopeSummary?: GpxSlopeSummary | null;
  /** Grado oficial de aludes (1..5) si el servicio regional público está disponible */
  readonly avalancheDangerLevel?: 1 | 2 | 3 | 4 | 5 | null;
  /** Tendencia barométrica a 3 h en hPa (negativa = bajada; ≤ -3,5 hPa/3h activa aviso discreto) */
  readonly pressureTrend3hHpa?: number | null;
  /** Datos marinos (solo usados en `marine_night` cuando hay cobertura marítima real) */
  readonly marineWaveHeightM?: number | null;
  readonly marineWavePeriodS?: number | null;
  readonly marineSeaTempC?: number | null;
  readonly marineCurrentMs?: number | null;
}): InstantActivityRiskAssessment {
  const {
    targetActivity,
    intensity = 'moderate',
    experience = 'intermediate',
    snowActive,
    hasRealWeather,
    isSevereWeather,
    tempC,
    feelsLikeC,
    windMs,
    humidityPct,
    visibilityM,
    cloudsPct,
    fogPercent,
    precipMm,
    past24hMaxTempC = null,
    past24hPrecipMm = 0,
    groundLightPct,
    sunAltitudeDeg,
    freezingLevelHeightM = null,
    snowDepthM = null,
    snowfall24hCm = null,
    snowDepthDelta24hCm = null,
    rainOnSnowRisk = false,
    soilTemp0cmC = null,
    modelElevationM = null,
    routeDistanceKm = null,
    routeMinElevationM = null,
    routeMaxElevationM = null,
    slopeSummary = null,
    avalancheDangerLevel = null,
    pressureTrend3hHpa = null,
    marineWaveHeightM = null,
    marineWavePeriodS = null,
    marineSeaTempC = null,
    marineCurrentMs = null,
  } = params;

  const factors: InstantRiskFactor[] = [];
  const mult = INTENSITY_FACTORS[intensity] * EXPERIENCE_FACTORS[experience];
  const fAct = ACTIVITY_RISK_FACTORS[targetActivity];

  const elevSpan =
    typeof routeMinElevationM === 'number' && typeof routeMaxElevationM === 'number'
      ? Math.max(0, routeMaxElevationM - routeMinElevationM)
      : 0;
  const centerForecastCaveat = (routeDistanceKm ?? 0) >= 15 || elevSpan >= 400;

  const hasSnowContext =
    targetActivity === 'ski_touring' || snowActive || (snowDepthM ?? 0) >= 0.05;

  // 0) Boletín oficial regional de aludes (grado 1..5 cuando hay cobertura pública exacta)
  if (hasSnowContext && typeof avalancheDangerLevel === 'number' && avalancheDangerLevel >= 2) {
    const pts =
      avalancheDangerLevel >= 5
        ? 68
        : avalancheDangerLevel === 4
          ? 52
          : avalancheDangerLevel === 3
            ? 28
            : 12;
    factors.push({
      id: 'avalanche_bulletin',
      points: pts,
      severity: avalancheDangerLevel >= 4 ? 'danger' : avalancheDangerLevel === 3 ? 'warn' : 'info',
      value: avalancheDangerLevel,
    });
  }

  // 1) Pendiente compatible con aludes (no depende de meteo; vital en esquí/nieve)
  const aval = computeAvalancheSlopeWarning(slopeSummary);
  if (hasSnowContext && aval.level !== 'none') {
    const base = aval.level === 'danger' ? 42 : 24;
    factors.push({
      id: 'avalanche_slope',
      points: Math.round(base * mult),
      severity: aval.level === 'danger' ? 'danger' : 'warn',
      value: aval.maxDeg,
    });
  }

  const lightRegime: 'day' | 'twilight' | 'night' =
    typeof sunAltitudeDeg === 'number'
      ? sunAltitudeDeg > 0
        ? 'day'
        : sunAltitudeDeg > -6
          ? 'twilight'
          : 'night'
      : 'night';

  // 2) Oscuridad: NUNCA aplica de día (riesgo 100 % terreno/meteo/mar).
  // En crepúsculo civil (-6..0°) solo transición leve si el Sol baja de -3°.
  if (lightRegime === 'night' && fAct.darkness > 0 && groundLightPct < 35) {
    const darkBase = groundLightPct < 8 ? 26 : groundLightPct < 20 ? 18 : 10;
    const pts = Math.round(darkBase * fAct.darkness * mult);
    if (pts >= 8) {
      factors.push({
        id: 'darkness',
        points: pts,
        severity: pts >= 28 ? 'warn' : 'info',
        value: Math.round(groundLightPct),
      });
    }
  } else if (
    lightRegime === 'twilight' &&
    typeof sunAltitudeDeg === 'number' &&
    sunAltitudeDeg <= -3 &&
    fAct.darkness > 0 &&
    groundLightPct < 20
  ) {
    factors.push({
      id: 'darkness',
      points: Math.min(10, Math.round(8 * fAct.darkness)),
      severity: 'info',
      value: Math.round(groundLightPct),
    });
  }

  // Sin meteo real -> devolver nivel 'partial' por precaución (jamás verde seguro),
  // aplicando la misma amortiguación y suelos explícitos de aludes (4→65 %, 5→80 %)
  if (!hasRealWeather) {
    factors.push({ id: 'no_weather', points: 42, severity: 'warn' });
    factors.sort((a, b) => b.points - a.points);
    let weighted = 0;
    for (let i = 0; i < factors.length; i += 1) {
      const w = i === 0 ? 1 : i === 1 ? 0.55 : 0.3;
      weighted += factors[i].points * w;
    }
    let total = Math.min(100, Math.max(42, Math.round(weighted)));
    if (hasSnowContext && aval.level === 'danger') {
      total = Math.max(total, 55);
    }
    if (hasSnowContext && typeof avalancheDangerLevel === 'number') {
      if (avalancheDangerLevel >= 5) total = Math.max(total, 80);
      else if (avalancheDangerLevel === 4) total = Math.max(total, 65);
    }
    return {
      percent: total,
      level: total >= 75 ? 'critical' : total >= 55 ? 'high' : 'partial',
      lightRegime,
      noWeatherData: true,
      centerForecastCaveat,
      avalancheSlopeDeg: aval.level !== 'none' ? aval.maxDeg : undefined,
      primaryFactor: factors[0] ?? null,
      factors,
    };
  }

  // 3) Clima severo (tormenta, nieve intensa, lluvia helada)
  if (isSevereWeather) {
    factors.push({ id: 'severe_weather', points: 55, severity: 'danger' });
  }

  // 4) Sobrehelada / cruce isoterma 0 °C / helada en cima
  const refreeze = computeRefreezeAssessment({
    currentTempC: tempC,
    currentHumidityPct: humidityPct,
    past24hMaxTempC,
    past24hPrecipMm,
    soilTemp0cmC,
    snowDepthM,
    freezingLevelHeightM,
    modelElevationM,
    routeMinElevationM,
    routeMaxElevationM,
  });
  if (refreeze.kind !== 'none') {
    const rfBase =
      refreeze.kind === 'refreeze'
        ? refreeze.level === 'danger'
          ? 34
          : 22
        : refreeze.kind === 'iso_cross'
          ? refreeze.level === 'danger'
            ? 30
            : 20
          : 22;
    const pts = Math.round(rfBase * fAct.steep_ice * mult);
    factors.push({
      id: refreeze.kind,
      points: pts,
      severity: refreeze.level === 'danger' || pts >= 36 ? 'danger' : 'warn',
      value:
        refreeze.kind === 'summit_freeze'
          ? refreeze.summitTempC
          : refreeze.freezingLevelHeightM,
    });
  }

  // 5) Luz plana / whiteout sobre nieve (no aplica en el mar)
  const isMarineActivity = targetActivity === 'marine_night';
  const flatLight = isMarineActivity
    ? 'none'
    : computeFlatLightSnowRisk({
        snowActive: snowActive || (snowDepthM ?? 0) >= 0.05,
        visibilityM,
        cloudsPct,
        fogPercent,
      });
  if (flatLight !== 'none') {
    const flBase = flatLight === 'danger' ? 36 : 20;
    const pts = Math.round(flBase * fAct.low_vis * mult);
    factors.push({
      id: 'flat_light',
      points: pts,
      severity: flatLight === 'danger' ? 'danger' : 'warn',
    });
  } else if (visibilityM < 4000 || (fogPercent ?? 0) >= 50) {
    const visBase = visibilityM < 1000 ? 32 : 18;
    const pts = Math.round(visBase * fAct.low_vis * mult);
    factors.push({
      id: 'low_vis',
      points: pts,
      severity: pts >= 30 ? 'warn' : 'info',
      value: Math.round(visibilityM),
    });
  }

  // 6) Lluvia sobre nieve (manto inestable / placa helada al bajar la temperatura; no aplica en el mar)
  if (rainOnSnowRisk && !isMarineActivity) {
    const isSnowSport = targetActivity === 'ski_touring' || targetActivity === 'mushing_snow';
    factors.push({
      id: 'rain_on_snow',
      points: isSnowSport ? 40 : 30,
      severity: isSnowSport ? 'danger' : 'warn',
      value: typeof snowDepthM === 'number' ? Math.round(snowDepthM * 100) : undefined,
    });
  }

  // 7) Humedad / lluvia reciente / rocío en firme no congelado:
  //    - Diferencia rocío puro (HR >= 90 % sin lluvia -> muy leve) de barro puntual/generalizado o lluvia activa.
  //    - Ajusta por luz real: de día puedes ver y esquivar charcos/barro (0.65×);
  //      de noche con poca luz cuesta más detectarlos a tiempo (1.05×–1.20×).
  const precip24 = past24hPrecipMm ?? 0;
  const isActiveRain = precipMm >= 0.5;
  const isHeavyRain = precipMm >= 1.5;
  const isRecentMudHeavy = !isActiveRain && precip24 >= 5.0;
  const isRecentMudPatchy = !isActiveRain && !isRecentMudHeavy && precip24 >= 1.5;
  const isDewOnly =
    !isActiveRain && !isRecentMudHeavy && !isRecentMudPatchy && (humidityPct ?? 0) >= 90;

  const slipVisFactor =
    lightRegime === 'day'
      ? visibilityM >= 4000
        ? 0.65
        : 0.9
      : lightRegime === 'twilight'
        ? 0.85
        : groundLightPct < 15
          ? 1.2
          : groundLightPct < 30
            ? 1.05
            : 0.95;

  let surfaceHint: SurfaceSlipHint | undefined;
  let lowLightSlipCaveat = false;

  if (refreeze.kind !== 'none') {
    const iceHeavy =
      refreeze.level === 'danger' || precip24 >= 1.5 || (snowDepthM ?? 0) >= 0.05;
    surfaceHint = iceHeavy ? 'ice_widespread' : 'ice_patchy';
    if (lightRegime === 'night' && groundLightPct < 30) {
      lowLightSlipCaveat = true;
    }
  } else if (isActiveRain || isRecentMudHeavy || isRecentMudPatchy || (isDewOnly && lightRegime !== 'day')) {
    const wetBase = isHeavyRain
      ? 24
      : isActiveRain
        ? 16
        : isRecentMudHeavy
          ? 18
          : isRecentMudPatchy
            ? 12
            : 6; // Rocío nocturno puro: riesgo leve (nunca warn/danger por sí solo)
    surfaceHint = isActiveRain
      ? 'rain_active'
      : isRecentMudHeavy
        ? 'mud_widespread'
        : isRecentMudPatchy
          ? 'mud_patchy'
          : 'dew';
    const pts = isDewOnly
      ? Math.min(10, Math.round(wetBase * Math.min(1.2, fAct.wet_slip) * slipVisFactor))
      : Math.round(wetBase * fAct.wet_slip * slipVisFactor * mult);
    if (lightRegime === 'night' && groundLightPct < 30 && !isDewOnly) {
      lowLightSlipCaveat = true;
    } else if (lightRegime === 'night' && groundLightPct < 15 && isDewOnly) {
      lowLightSlipCaveat = true;
    }
    if (pts >= (isDewOnly ? 6 : 8)) {
      factors.push({
        id: 'wet_slip',
        points: pts,
        severity: isDewOnly ? 'info' : pts >= 28 ? 'warn' : 'info',
        value: humidityPct,
      });
    }
  }

  // 7) Riesgos marítimos (solo marine_night con datos reales de mar)
  if (targetActivity === 'marine_night') {
    if (typeof marineWaveHeightM === 'number' && marineWaveHeightM >= 0.7) {
      const shortChop = typeof marineWavePeriodS === 'number' && marineWavePeriodS > 0 && marineWavePeriodS < 6;
      const pts =
        marineWaveHeightM >= 2.0
          ? 60
          : marineWaveHeightM >= 1.2
            ? shortChop
              ? 46
              : 38
            : shortChop
              ? 28
              : 18;
      factors.push({
        id: 'marine_waves',
        points: Math.round(pts * mult),
        severity: marineWaveHeightM >= 1.5 || (marineWaveHeightM >= 1.2 && shortChop) ? 'danger' : 'warn',
        value: Number(marineWaveHeightM.toFixed(1)),
      });
    }
    if (typeof marineSeaTempC === 'number' && marineSeaTempC <= 15) {
      const pts = marineSeaTempC <= 8 ? 50 : marineSeaTempC <= 12 ? 34 : 18;
      factors.push({
        id: 'cold_water',
        points: Math.round(pts * (intensity === 'easy' ? 0.9 : 1.0)),
        severity: marineSeaTempC <= 10 ? 'danger' : 'warn',
        value: Math.round(marineSeaTempC),
      });
    }
    if (typeof marineCurrentMs === 'number' && marineCurrentMs >= 0.75) {
      const kn = Number((marineCurrentMs * 1.94384).toFixed(1));
      const pts = marineCurrentMs >= 1.5 ? 42 : 24;
      factors.push({
        id: 'marine_current',
        points: Math.round(pts * mult),
        severity: marineCurrentMs >= 1.5 ? 'danger' : 'warn',
        value: kn,
      });
    }
  }

  // 8) Térmica canina (solo mushing_snow)
  if (targetActivity === 'mushing_snow') {
    const canine = evaluateCanineThermalAdvisory({
      tempC,
      humidityPct,
      ambientWindMs: windMs,
      snowCover: snowActive,
    });
    if (canine.level === 'danger') {
      factors.push({
        id: 'canine_thermal',
        points: 52,
        severity: 'danger',
        value: canine.heatIndexFPlusH ?? canine.apparentChillC,
      });
    } else if (canine.level === 'caution') {
      factors.push({
        id: 'canine_thermal',
        points: 28,
        severity: 'warn',
        value: canine.heatIndexFPlusH ?? canine.apparentChillC,
      });
    }
  }

  // 8) Viento / frío humano
  const windKmh = windMs * 3.6;
  if (windKmh >= 28 || feelsLikeC <= -5) {
    const wBase = windKmh >= 45 || feelsLikeC <= -15 ? 32 : 18;
    const pts = Math.round(wBase * fAct.wind_exposure * mult);
    factors.push({
      id: 'wind_cold',
      points: pts,
      severity: pts >= 32 ? 'danger' : 'warn',
      value: Math.round(windKmh),
    });
  }

  // 9) Caída barométrica rápida (≤ -3,5 hPa / 3 h): señal temprana de frente o cambio de viento
  if (typeof pressureTrend3hHpa === 'number' && Number.isFinite(pressureTrend3hHpa) && pressureTrend3hHpa <= -3.5) {
    const isExposedSport =
      targetActivity === 'marine_night' ||
      targetActivity === 'ski_touring' ||
      targetActivity === 'mushing_snow';
    const basePts = pressureTrend3hHpa <= -5.5 ? 22 : 14;
    const pts = Math.round(basePts * (isExposedSport ? 1.25 : 1.0) * mult);
    factors.push({
      id: 'pressure_drop',
      points: pts,
      severity: pressureTrend3hHpa <= -5.5 ? 'warn' : 'info',
      value: Number(pressureTrend3hHpa.toFixed(1)),
    });
  }

  factors.sort((a, b) => b.points - a.points);
  // Suma sub-lineal amortiguada para evitar saturar 100 % ante dos factores leves
  const rawSum = factors.reduce((sum, f, idx) => sum + f.points * (idx === 0 ? 1 : idx === 1 ? 0.55 : 0.3), 0);
  let percent = Math.max(0, Math.min(100, Math.round(rawSum)));

  // Suelo de seguridad si existe peligro físico severo, pendiente >= 30° o boletín de aludes >= 4
  const hasDanger = factors.some((f) => f.severity === 'danger');
  if (hasDanger && percent < 55) percent = 55;
  if ((avalancheDangerLevel ?? 0) >= 5 && percent < 80) percent = 80;
  if ((avalancheDangerLevel ?? 0) === 4 && percent < 65) percent = 65;

  const level: InstantRiskLevel =
    percent >= 75
      ? 'critical'
      : percent >= 50
        ? 'high'
        : percent >= 25
          ? 'caution'
          : 'low';

  return {
    percent,
    level,
    lightRegime,
    surfaceHint,
    lowLightSlipCaveat: lowLightSlipCaveat || undefined,
    noWeatherData: false,
    centerForecastCaveat,
    summitTempC: refreeze.summitTempC,
    freezingLevelHeightM: freezingLevelHeightM ?? undefined,
    snowDepthM: snowDepthM ?? undefined,
    snowfall24hCm: snowfall24hCm ?? undefined,
    snowDepthDelta24hCm: snowDepthDelta24hCm ?? undefined,
    rainOnSnowRisk: rainOnSnowRisk || undefined,
    modelElevationM: modelElevationM ?? undefined,
    soilTemp0cmC: soilTemp0cmC ?? undefined,
    avalancheSlopeDeg: aval.level !== 'none' ? aval.maxDeg : undefined,
    marineWaveHeightM: marineWaveHeightM ?? undefined,
    marineSeaTempC: marineSeaTempC ?? undefined,
    primaryFactor: factors[0] ?? null,
    factors,
  };
}
