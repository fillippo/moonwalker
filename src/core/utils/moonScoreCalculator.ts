/**
 * Algoritmo Exacto: Moon Walking Score 2.0 (Escala 0 - 100)
 * + Estimador de Visibilidad Diurna / Crepuscular de la Luna (contraste cielo diurno)
 *
 * Fórmula Ponderada (MVP v1.0):
 *   Score_h = (0.45 * I) + (0.30 * (100 - C)) + (0.15 * V_norm) + (0.10 * A_norm)
 *
 * Condiciones de Veto (Hard Caps):
 *   1. Día solar / crepúsculo: Sol por encima de umbral (por defecto -12° náutico) -> Score = 0
 *   2. Luna bajo el horizonte (altitud <= 0°) -> Score = 0
 *   3. Probabilidad de precipitación > 60% o clima severo (tormenta/nieve intensa) -> Score máximo = 20
 */

import { AstronomyConstants } from '@/core/constants/appConstants';
import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import type {
  DaytimeVisibilityInfo,
  HourlyMoonEvaluation,
  MoonData,
  ScoreBreakdown,
  WeatherData,
} from '@/domain/models';

export interface ScoreCalculationOptions {
  /** Umbral solar de oscuridad en grados (por defecto -12° crepúsculo náutico; opcional -6° civil) */
  readonly twilightThresholdDeg?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Normaliza la visibilidad horizontal en metros a escala 0 - 100 (>= 10 km = 100, 0 km = 0).
 */
export function normalizeVisibility(visibilityMeters: number): number {
  return clamp((visibilityMeters / AstronomyConstants.MAX_VISIBILITY_METERS) * 100, 0, 100);
}

/**
 * Normaliza la altitud lunar en grados a escala 0 - 100: min(100, (altitud / 60) * 100).
 */
export function normalizeAltitude(altitudeDeg: number): number {
  return clamp((altitudeDeg / AstronomyConstants.MAX_ALTITUDE_NORM_DEG) * 100, 0, 100);
}

/**
 * Calcula la visibilidad visual de la Luna a simple vista durante el día o el crepúsculo.
 * Considera: elongación angular respecto al Sol, iluminación lunar, brillo del cielo
 * según altura solar, extinción atmosférica cerca del horizonte, nubosidad y transparencia.
 */
export function calculateDaytimeMoonVisibility(
  moon: MoonData,
  weather: WeatherData,
  lang: AppLanguage = getActiveLanguage(),
): DaytimeVisibilityInfo {
  const isTwilight = moon.sunAltitudeDeg <= 0;
  const dt = getTranslations(lang).daytime;

  if (moon.position.altitudeDeg <= 0) {
    return {
      visibilityPercent: 0,
      isTwilight,
      label: isTwilight ? dt.belowHorizonTwilightLabel : dt.belowHorizonLabel,
      description: dt.belowHorizonDesc,
    };
  }

  // Elongación angular aproximada respecto al Sol (0° = Nueva, 90° = Cuarto, 180° = Llena)
  const cosElong = clamp(1 - 2 * moon.illuminationFraction, -1, 1);
  const elongationDeg = (Math.acos(cosElong) * 180) / Math.PI;

  // Factor de elongación solar calibrado:
  // - De día pleno (Sol >= +5°), el resplandor solar oculta crecientes por debajo de ~18° (óptimo >= 110°).
  // - En crepúsculo (Sol <= 0°), el Sol ya está bajo el horizonte y crecientes finas de 10°–20° son
  //   claramente visibles a simple vista (límite de Danjon ~7°, óptimo crepuscular ~65°).
  const dayGlareBlend = clamp((moon.sunAltitudeDeg + 4) / 9, 0, 1);
  const minElongDeg = 7 + dayGlareBlend * 11; // 7° en crepúsculo -> 18° de día
  const optElongDeg = isTwilight ? 65 : 110;
  const elongationFactor = clamp(
    (elongationDeg - minElongDeg) / Math.max(1, optElongDeg - minElongDeg),
    0,
    1,
  );

  // Factor perceptual de brillo superficial del disco lunar (respuesta logarítmica ocular más sensible en crepúsculo)
  const illumGamma = isTwilight ? 0.48 : 0.68;
  const illumFactor = Math.pow(clamp(moon.illuminationFraction, 0, 1), illumGamma);

  // Factor de contraste frente al cielo diurno:
  // - En crepúsculo (<= 0°) el cielo se oscurece progresivamente (1.0).
  // - De día, las fases finas o medias pierden contraste por la dispersión Rayleigh, mientras que una
  //   Luna llena (100%) en día completamente despejado alcanza el 100% de visibilidad diurna (referencia máxima),
  //   manteniendo siempre Walking Score = 0 para no recomendarla como ruta nocturna.
  const sunGlare = moon.sunAltitudeDeg <= 0 ? 0 : clamp(moon.sunAltitudeDeg / 60, 0, 1);
  const skyContrastFactor = 1.0 - sunGlare * 0.36 * (1 - illumFactor * illumFactor);

  // Transmisión atmosférica / masa de aire cerca del horizonte (0°..15°):
  // A +2° la extinción reduce la señal aprox. a la mitad (no a ~13%), alcanzando 100% a partir de 15°.
  const altNorm = clamp(moon.position.altitudeDeg / 15, 0, 1);
  const altitudeAirmassFactor =
    moon.position.altitudeDeg <= 0 ? 0 : 0.26 + 0.74 * Math.pow(altNorm, 0.55);

  // Transparencia atmosférica y nubosidad
  const clearSkyFrac = 1 - clamp(weather.cloudsPercent, 0, 100) / 100;
  const visFrac = normalizeVisibility(weather.visibilityMeters) / 100;
  const weatherFactor = clearSkyFrac * 0.78 + visFrac * 0.22;

  const baseWeight = isTwilight
    ? 0.58 * illumFactor + 0.42 * elongationFactor
    : 0.55 * illumFactor + 0.45 * elongationFactor;

  let raw =
    100 *
    baseWeight *
    skyContrastFactor *
    altitudeAirmassFactor *
    weatherFactor;

  let cappedReason: 'severe_weather' | 'overcast' | null = null;
  // Lluvia intensa o cielo prácticamente cubierto impiden verla de día
  if (
    weather.isSevereWeather ||
    weather.precipitationProbabilityPercent > AstronomyConstants.SEVERE_POP_THRESHOLD_PERCENT
  ) {
    raw = Math.min(raw, 15);
    cappedReason = 'severe_weather';
  } else if (weather.cloudsPercent >= 88) {
    raw = Math.min(raw, 12);
    cappedReason = 'overcast';
  }

  const visibilityPercent = Math.round(clamp(raw, 0, 100));
  const factors = {
    skyContrastPercent: Math.round(skyContrastFactor * 100),
    solarElongationDeg: Math.round(elongationDeg),
    atmosphericTransmissionPercent: Math.round(altitudeAirmassFactor * 100),
    weatherClarityPercent: Math.round(weatherFactor * 100),
    cappedReason,
  };

  if (visibilityPercent >= 70) {
    return {
      visibilityPercent,
      isTwilight,
      label: isTwilight ? dt.highTwilightLabel : dt.highDayLabel,
      description: isTwilight ? dt.highTwilightDesc : dt.highDayDesc,
      factors,
    };
  }
  if (visibilityPercent >= 40) {
    return {
      visibilityPercent,
      isTwilight,
      label: isTwilight ? dt.modTwilightLabel : dt.modDayLabel,
      description: isTwilight ? dt.modTwilightDesc : dt.modDayDesc,
      factors,
    };
  }
  if (visibilityPercent >= 15) {
    return {
      visibilityPercent,
      isTwilight,
      label: isTwilight ? dt.lowTwilightLabel : dt.lowDayLabel,
      description: dt.lowDesc,
      factors,
    };
  }
  return {
    visibilityPercent,
    isTwilight,
    label: isTwilight ? dt.veryLowTwilightLabel : dt.veryLowDayLabel,
    description: dt.veryLowDesc,
    factors,
  };
}

/**
 * Evalúa el Moon Walking Score 2.0 para un instante concreto de la Noche Operativa.
 */
export function calculateMoonWalkingScore(
  moon: MoonData,
  weather: WeatherData,
  options?: ScoreCalculationOptions,
): HourlyMoonEvaluation {
  const twilightThreshold =
    options?.twilightThresholdDeg ?? AstronomyConstants.NAUTICAL_TWILIGHT_DEG;

  const I = clamp(moon.illuminationPercent, 0, 100);
  const C = clamp(weather.cloudsPercent, 0, 100);
  const vNorm = normalizeVisibility(weather.visibilityMeters);
  const aNorm = normalizeAltitude(moon.position.altitudeDeg);

  const w = AstronomyConstants.SCORE_WEIGHTS;
  const illuminationComponent = Number((w.ILLUMINATION * I).toFixed(2));
  const clearSkyComponent = Number((w.CLEAR_SKY * (100 - C)).toFixed(2));
  const visibilityComponent = Number((w.VISIBILITY * vNorm).toFixed(2));
  const altitudeComponent = Number((w.ALTITUDE * aNorm).toFixed(2));

  // Penalización progresiva de confort/seguridad en caminata nocturna:
  // 1) Lluvia moderada (PoP 30%..60% hasta -12 pts) o precipitación real (>0.1 mm/h hasta -25 pts)
  const popPenalty =
    weather.precipitationProbabilityPercent > 30
      ? Math.min(12, ((weather.precipitationProbabilityPercent - 30) / 30) * 12)
      : 0;
  const rainMmPenalty =
    weather.precipitationMm >= 0.1
      ? Math.min(25, weather.precipitationMm * 18)
      : 0;
  const rainPenalty = Math.max(popPenalty, rainMmPenalty);

  // 2) Viento fuerte en ruta (>= 32 km/h hasta -22 pts a 65 km/h; hasta -30 pts en vendaval)
  const windKmh = weather.windSpeedMs * 3.6;
  const windPenalty =
    windKmh > 65
      ? Math.min(30, 22 + ((windKmh - 65) / 25) * 8)
      : windKmh > 32
        ? ((windKmh - 32) / 33) * 22
        : 0;

  const weatherPenalty = Number((rainPenalty + windPenalty).toFixed(2));

  let rawScore =
    illuminationComponent +
    clearSkyComponent +
    visibilityComponent +
    altitudeComponent -
    weatherPenalty;
  let vetoReason: ScoreBreakdown['vetoReason'] = 'none';
  let daytimeVisibility: DaytimeVisibilityInfo | null = null;

  // Veto 1: Día solar / crepúsculo (Sol por encima del umbral configurado)
  if (moon.sunAltitudeDeg > twilightThreshold) {
    rawScore = 0;
    vetoReason = 'daylight_twilight';
    daytimeVisibility = calculateDaytimeMoonVisibility(moon, weather);
  }
  // Veto 2: Luna bajo el horizonte
  else if (moon.position.altitudeDeg <= 0) {
    rawScore = 0;
    vetoReason = 'moon_below_horizon';
  }
  // Veto 3 (Hard Cap): Probabilidad de precipitación > 60% o clima severo
  else if (
    weather.precipitationProbabilityPercent > AstronomyConstants.SEVERE_POP_THRESHOLD_PERCENT ||
    weather.isSevereWeather
  ) {
    rawScore = Math.min(rawScore, AstronomyConstants.SEVERE_WEATHER_SCORE_CAP);
    vetoReason = 'severe_precipitation_or_weather';
  }

  const finalScore = Math.round(clamp(rawScore, 0, 100));
  const meta = getScoreVisualMeta(finalScore);

  return {
    timestampUtcMs: moon.timestampUtcMs,
    moon,
    weather,
    score: finalScore,
    category: meta.category,
    breakdown: {
      illuminationComponent,
      clearSkyComponent,
      visibilityComponent,
      altitudeComponent,
      weatherPenalty,
      vetoReason,
    },
    daytimeVisibility,
  };
}
