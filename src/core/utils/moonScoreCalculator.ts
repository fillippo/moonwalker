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
import {
  getEffectivePrecipitationType,
  getPrecipitationIntensityTier,
} from '@/core/utils/precipitationPhysics';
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

export interface AtmosphereObstructionBreakdown {
  /** Niebla superficial real (0..100 %), desacoplada de las nubes */
  readonly fogPercent: number;
  /** Cirros / nubes altas translúcidas (0..100 %) */
  readonly cirrusPercent: number;
  /** Nubes medias (0..100 %) */
  readonly mediumCloudsPercent: number;
  /** Nubes bajas reales descontando la niebla (0..100 %) */
  readonly lowCloudsWithoutFogPercent: number;
  /** Nubes densas combinadas (bajas sin niebla + medias, 0..100 %) */
  readonly denseCloudsPercent: number;
  /** Cobertura nubosa real sin contar la niebla (0..100 %) */
  readonly nonFogCloudsPercent: number;
  /** Obstrucción óptica efectiva sobre la claridad lunar (cirros pesan ~40 %, nubes bajas ~95 %, niebla ~90 %) */
  readonly effectiveOpticalObstructionPercent: number;
  /** true si los cirros altos son la capa nubosa principal sin nubes densas ni niebla */
  readonly isCirrusDominant: boolean;
  /** true si la niebla domina claramente la obstrucción */
  readonly isFogDominant: boolean;
  /** true si existen datos detallados por capas (MET Norway complete) */
  readonly hasLayerData: boolean;
}

/**
 * Desglosa los fenómenos atmosféricos en capas simultáneas sin contar dos veces
 * la niebla dentro de la nubosidad baja (en MET Norway/ECMWF `cloud_low` incluye `fog`).
 */
export function decomposeAtmosphereObstruction(
  weather: WeatherData,
): AtmosphereObstructionBreakdown {
  // Exigir al menos una capa nubosa explícita (low/med/high); si solo llega `fog_area_fraction = 0`
  // (p. ej. MET Norway a partir del día +3), usar `cloudsPercent` total para no anular la nubosidad real.
  const hasCloudLayers =
    typeof weather.cloudLowPercent === 'number' ||
    typeof weather.cloudMediumPercent === 'number' ||
    typeof weather.cloudHighPercent === 'number';
  const hasLayerData = hasCloudLayers;

  const inferredFog =
    weather.severity === 'fog' || weather.visibilityMeters < 3_500
      ? Math.round(clamp((1 - weather.visibilityMeters / 4_000) * 100, 15, 100))
      : 0;
  const fogPercent = Math.round(clamp(weather.fogPercent ?? inferredFog, 0, 100));

  if (!hasLayerData) {
    const total = Math.round(clamp(weather.cloudsPercent, 0, 100));
    const nonFog = Math.max(0, total - Math.round(fogPercent * 0.85));
    return {
      fogPercent,
      cirrusPercent: 0,
      mediumCloudsPercent: 0,
      lowCloudsWithoutFogPercent: nonFog,
      denseCloudsPercent: nonFog,
      nonFogCloudsPercent: nonFog,
      effectiveOpticalObstructionPercent: total,
      isCirrusDominant: false,
      isFogDominant: fogPercent >= 35 && nonFog < 25,
      hasLayerData: false,
    };
  }

  const rawLow = clamp(weather.cloudLowPercent ?? 0, 0, 100);
  const med = Math.round(clamp(weather.cloudMediumPercent ?? 0, 0, 100));
  const high = Math.round(clamp(weather.cloudHighPercent ?? 0, 0, 100));

  // Descontar la fracción de niebla de la nube baja para no contabilizar el mismo estrato dos veces
  const lowWithoutFog = Math.round(Math.max(0, rawLow - fogPercent));
  const rawDense = Math.round(
    clamp(100 * (1 - (1 - lowWithoutFog / 100) * (1 - med / 100)), 0, 100),
  );
  const combinedLayers = Math.round(
    clamp(
      100 * (1 - (1 - lowWithoutFog / 100) * (1 - med / 100) * (1 - high / 100)),
      0,
      100,
    ),
  );
  // Si el modelo devuelve `cloudsPercent` total alto pero capas parciales incompletas (> 15 pts de desfase),
  // compensar la fracción no explicada como nube media/baja para mantener coherencia física y visual.
  const unexplainedTotal = Math.max(
    0,
    Math.round(weather.cloudsPercent - Math.max(combinedLayers, fogPercent)),
  );
  const denseCloudsPercent =
    unexplainedTotal >= 15
      ? Math.round(clamp(Math.max(rawDense, unexplainedTotal), 0, 100))
      : rawDense;
  const nonFogCloudsPercent = Math.round(
    clamp(Math.max(combinedLayers, denseCloudsPercent), 0, 100),
  );

  // Transmitancia óptica combinada para luz lunar:
  // - Cirros altos (high): ~40 % opacidad óptica (dejan pasar buena parte de la luz)
  // - Nubes medias (med): ~78 % opacidad
  // - Nubes bajas sin niebla (lowWithoutFog): ~95 % opacidad
  // - Niebla (fog): ~90 % opacidad
  const tHigh = 1 - (high / 100) * 0.4;
  const tMed = 1 - (med / 100) * 0.78;
  const tLow = 1 - (lowWithoutFog / 100) * 0.95;
  const tFog = 1 - (fogPercent / 100) * 0.9;
  const tExtra = unexplainedTotal >= 15 ? 1 - (unexplainedTotal / 100) * 0.85 : 1;
  const opticalRaw = Math.round(clamp(100 * (1 - tHigh * tMed * tLow * tFog * tExtra), 0, 100));
  // Respetar el máximo razonable respecto al total del modelo salvo si hay niebla densa
  const effectiveOpticalObstructionPercent = Math.round(
    clamp(
      fogPercent >= 35
        ? Math.max(opticalRaw, Math.round(fogPercent * 0.85))
        : Math.min(Math.max(weather.cloudsPercent, opticalRaw), opticalRaw),
      0,
      100,
    ),
  );

  const isCirrusDominant =
    high >= 30 && denseCloudsPercent < 20 && fogPercent < 25;
  const isFogDominant = fogPercent >= 35 && denseCloudsPercent < 25;

  return {
    fogPercent,
    cirrusPercent: high,
    mediumCloudsPercent: med,
    lowCloudsWithoutFogPercent: lowWithoutFog,
    denseCloudsPercent,
    nonFogCloudsPercent,
    effectiveOpticalObstructionPercent,
    isCirrusDominant,
    isFogDominant,
    hasLayerData: true,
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
  const atm = decomposeAtmosphereObstruction(weather);
  const C = clamp(
    atm.hasLayerData ? atm.effectiveOpticalObstructionPercent : weather.cloudsPercent,
    0,
    100,
  );
  const vNorm = normalizeVisibility(weather.visibilityMeters);
  const aNorm = normalizeAltitude(moon.position.altitudeDeg);

  // Acoplamiento físico con la transparencia real del cielo:
  // Si nubes densas o niebla tapan el cielo (C -> 100 %), la fase lunar, la altura y la visibilidad
  // horizontal no pueden seguir sumando puntos completos como si el cielo estuviera despejado.
  // Los cirros altos translúcidos ya entran ponderados (~40 %) dentro de `C`.
  const cloudFrac = clamp(C / 100, 0, 1);
  const skyTransmittanceGate = 1 - 0.9 * Math.pow(cloudFrac, 1.35);
  const visibilitySkyGate = 0.25 + 0.75 * skyTransmittanceGate;

  const w = AstronomyConstants.SCORE_WEIGHTS;
  const illuminationComponent = Number((w.ILLUMINATION * I * skyTransmittanceGate).toFixed(2));
  const clearSkyComponent = Number((w.CLEAR_SKY * (100 - C)).toFixed(2));
  const visibilityComponent = Number((w.VISIBILITY * vNorm * visibilitySkyGate).toFixed(2));
  const altitudeComponent = Number((w.ALTITUDE * aNorm * skyTransmittanceGate).toFixed(2));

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
  // Veto 3: Diferenciar precipitación fuerte/activa o hielo (Hard Cap <= 20 / <= 10)
  // frente a trazas débiles (0.08..0.24 mm/h con PoP <= 60 %, Soft Cap <= 42) para evitar
  // hundir a "MUY MALA (20)" una noche con claros y aguanieve/llovizna muy débil.
  else {
    const precipType = getEffectivePrecipitationType(weather);
    const precipTier = getPrecipitationIntensityTier(weather.precipitationMm, precipType);
    const isFreezingRain = precipType === 'freezing_rain';
    const isHardPrecipVeto =
      weather.precipitationProbabilityPercent > AstronomyConstants.SEVERE_POP_THRESHOLD_PERCENT ||
      weather.isSevereWeather ||
      weather.severity === 'storm' ||
      isFreezingRain ||
      weather.precipitationMm >= 0.25;
    const isLightPrecipSoftCap =
      !isHardPrecipVeto &&
      (precipTier === 'light' ||
        weather.severity === 'rain' ||
        weather.severity === 'sleet' ||
        weather.severity === 'snow');

    if (isHardPrecipVeto) {
      const cap =
        weather.severity === 'storm' || weather.precipitationMm >= 4
          ? 10
          : AstronomyConstants.SEVERE_WEATHER_SCORE_CAP;
      rawScore = Math.min(rawScore, cap);
      vetoReason = 'severe_precipitation_or_weather';
    } else if (isLightPrecipSoftCap) {
      const softCap = precipType === 'snow' || precipType === 'sleet' ? 40 : 44;
      rawScore = Math.min(rawScore, softCap);
      vetoReason = 'light_precipitation';
    }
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
