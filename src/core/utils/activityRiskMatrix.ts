/**
 * MoonWalker Night Trail Profile — Risk Matrix v1.0
 *
 * Modelo abierto y determinista para ponderar el riesgo efectivo de una ruta `.gpx`
 * en función de:
 *   1) Amenaza física base (`<mw:advisory>`, `slopeSummary` o `observed.surface`)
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
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';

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
  let stepHours = 1;
  if (inRange.length >= 2) {
    const dtMs = Math.max(60_000, inRange[1].timestampUtcMs - inRange[0].timestampUtcMs);
    stepHours = Math.min(1, dtMs / 3_600_000);
  }
  const total = inRange.reduce((acc, e) => acc + Math.max(0, e.weather.precipitationMm) * stepHours, 0);
  return Number(total.toFixed(1));
}

export interface ExtendedForecastSnapshot extends NightForecastSnapshot {
  readonly precipMm24h?: number;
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
  const recordedActivity: NightActivityId | null =
    recordedActRaw === 'hiking' ||
    recordedActRaw === 'trail_running' ||
    recordedActRaw === 'mushing_snow' ||
    recordedActRaw === 'stars_aurora'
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

  // 4) Dependencia de frontal (en desplazamiento; en Estrellas/Aurora no tiene sentido pedir luz lunar)
  if (adv?.darknessSensitivity === 'headlamp_required' && targetActivity !== 'stars_aurora') {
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

  // 8) Luz mínima recomendada (no aplica invertido en stars_aurora)
  if (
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
