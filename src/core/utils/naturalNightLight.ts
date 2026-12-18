/**
 * Motor físico de fotometría nocturna natural (escala real en mililux `mlx`).
 *
 * Modela de forma independiente y aditiva las fuentes de luz natural en el suelo
 * (sin contaminación lumínica artificial):
 *   1. Luz lunar directa y dispersada (curva de fase con efecto de oposición de
 *      Krisciunas & Schaefer 1991, distancia Tierra-Luna, altura lunar + masa de aire
 *      de Kasten-Young y transmitancia atmosférica por capas).
 *   2. Luz estelar + fondo natural del cielo (estrellas, Vía Láctea, airglow y luz
 *      zodiacal ≈ 1,0 mlx en cielo despejado), atenuada hemisféricamente por nubes,
 *      cirros, niebla y precipitación.
 *   3. Crepúsculo astronómico residual (cuando el Sol está entre -18° y -12°).
 *
 * Mantiene el Moon Walking Score (0–100) intacto y aporta un desglose transparente
 * de la luz natural disponible y del grado de necesidad de iluminación auxiliar (frontal).
 */

import { decomposeAtmosphereObstruction } from '@/core/utils/moonScoreCalculator';
import { getEffectivePrecipitationType } from '@/core/utils/precipitationPhysics';
import type { MoonData, WeatherData } from '@/domain/models';

export type HeadlampSupportLevel =
  | 'essential_dark'
  | 'mandatory_starlight'
  | 'recommended_support'
  | 'optional_open_terrain'
  | 'minimal_open_terrain';

export interface NaturalNightLightBreakdown {
  /** true cuando el Sol está por encima de -12° (crepúsculo náutico/civil o día) */
  readonly isDayOrBrightTwilight: boolean;
  /** true durante el crepúsculo náutico/civil (-12° < Sol <= 0°, transición amanecer/anochecer) */
  readonly isTwilight: boolean;
  /** true cuando el Sol ya está sobre el horizonte (Sol > 0°, luz diurna) */
  readonly isDaytime: boolean;
  /** true cuando no hay previsión meteo real (>9 días); se asume cielo despejado teórico */
  readonly isAstroOnly: boolean;

  /** Iluminancia lunar real en el suelo en mililux (mlx; 1000 mlx = 1 lx) */
  readonly moonMlx: number;
  /** Iluminancia lunar teórica en cielo despejado a la altura/fase actual (mlx) */
  readonly moonClearSkyMlx: number;
  /** Iluminancia de estrellas + airglow en el suelo (mlx; máx ~1.0 mlx despejado) */
  readonly starlightMlx: number;
  /** Iluminancia residual de crepúsculo astronómico (-18°..-12°) en mlx */
  readonly twilightMlx: number;
  /** Iluminancia natural total en el suelo (mlx) */
  readonly totalMlx: number;

  /**
   * Luminosidad expresada en la escala unificada donde 100 % = 1 Luna Llena óptima (250 mlx).
   * - Luna llena óptima despejada + estrellas despejadas ≈ 100,4 % (100 % luna + 0,4 % ★)
   * - Luna bajo el horizonte despejada = 0,4 % (0 % luna + 0,4 % ★)
   * - Luna bajo el horizonte cubierta/niebla ≈ 0,1 %
   */
  readonly moonOptimalRefPercent: number;
  readonly starlightOptimalRefPercent: number;
  readonly twilightOptimalRefPercent: number;
  readonly totalOptimalRefPercent: number;

  /** Porcentaje físico de aporte de cada fuente sobre el total natural (suman 100 %) */
  readonly moonSharePercent: number;
  readonly starlightSharePercent: number;
  readonly twilightSharePercent: number;

  /** Porcentaje de luz estelar que atraviesa la atmósfera actual (8–100 %) */
  readonly starlightWeatherTransmissionPercent: number;
  /** Porcentaje de luz lunar que atraviesa las nubes/niebla actuales (5–100 %) */
  readonly moonWeatherTransmissionPercent: number;

  /** Índice logarítmico de brillo percibido por el ojo adaptado a la oscuridad (0–100 %) */
  readonly perceivedBrightnessPercent: number;
  /** Nivel orientativo de apoyo requerido de linterna / luz auxiliar */
  readonly headlampLevel: HeadlampSupportLevel;
}

const FULL_MOON_ZENITH_MLX = 267; // ~0.267 lx en Luna llena media al cenit y cielo despejado
const FULL_MOON_OPTIMAL_REF_MLX = 250; // Referencia 100 % lunar (Luna llena óptima en cielo despejado ≈ 0,25 lx)
const MEAN_MOON_DISTANCE_KM = 384_400;
const CLEAR_SKY_STARLIGHT_MLX = 1.0; // Estrellas + Vía Láctea + airglow + luz zodiacal (~0.001 lx)
const EXTINCTION_MAG_PER_AIRMASS = 0.172;
const MIN_PERCEIVED_MLX = 0.08; // Noche sin Luna totalmente cubierta (~0.00008 lx)
const MAX_PERCEIVED_MLX = 250; // Luna llena alta en cielo despejado (~0.25 lx)

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Reparte porcentajes enteros que suman exactamente 100 mediante el método de restos mayores.
 */
function normalizeThreeShares(a: number, b: number, c: number): [number, number, number] {
  const sum = a + b + c;
  if (sum <= 0) return [0, 100, 0];

  const exact = [(a / sum) * 100, (b / sum) * 100, (c / sum) * 100];
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - (floors[0] + floors[1] + floors[2]);

  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((x, y) => y.frac - x.frac);

  for (let k = 0; k < order.length && remainder > 0; k++) {
    floors[order[k].i] += 1;
    remainder -= 1;
  }

  return [floors[0], floors[1], floors[2]];
}

/**
 * Calcula la transmitancia atmosférica para luz estelar (hemisférica) y luz lunar (direccional)
 * a partir de las capas meteorológicas desglosadas sin contabilizar dos veces la niebla.
 */
function computeWeatherTransmissions(weather: WeatherData): {
  starT: number;
  moonT: number;
} {
  if (weather.hasRealWeather === false) {
    return { starT: 1, moonT: 1 };
  }

  const atm = decomposeAtmosphereObstruction(weather);
  const precipType = getEffectivePrecipitationType(weather);
  const isSolidOrMixed =
    precipType === 'snow' || precipType === 'sleet' || precipType === 'freezing_rain';
  const precipFactor =
    weather.precipitationMm >= 0.08
      ? isSolidOrMixed
        ? clamp(1 - 0.14 - weather.precipitationMm * 0.16, 0.44, 0.88)
        : clamp(1 - 0.07 - weather.precipitationMm * 0.11, 0.52, 0.93)
      : weather.precipitationProbabilityPercent >= 75
        ? 0.85
        : 1;

  if (!atm.hasLayerData) {
    const cloudFrac = clamp(atm.nonFogCloudsPercent / 100, 0, 1);
    const fogFrac = clamp(atm.fogPercent / 100, 0, 1);
    const starRaw = (1 - cloudFrac * 0.86) * (1 - fogFrac * 0.85) * precipFactor;
    const moonRaw = (1 - cloudFrac * 0.91) * (1 - fogFrac * 0.88) * precipFactor;
    return {
      starT: clamp(0.08 + 0.92 * starRaw, 0.08, 1),
      moonT: clamp(0.05 + 0.95 * moonRaw, 0.05, 1),
    };
  }

  const high = clamp(atm.cirrusPercent / 100, 0, 1);
  const med = clamp(atm.mediumCloudsPercent / 100, 0, 1);
  const low = clamp(atm.lowCloudsWithoutFogPercent / 100, 0, 1);
  const fog = clamp(atm.fogPercent / 100, 0, 1);

  // Calima/bruma moderada reduce ligeramente el contraste lunar aunque no haya niebla declarada
  const hazeFactor =
    atm.fogPercent < 30 && weather.visibilityMeters < 10_000
      ? clamp(0.84 + 0.16 * (weather.visibilityMeters / 10_000), 0.84, 1)
      : 1;

  // Transmitancia hemisférica para estrellas + airglow
  const starRaw =
    (1 - high * 0.38) *
    (1 - med * 0.72) *
    (1 - low * 0.90) *
    (1 - fog * 0.90) *
    precipFactor;

  // Transmitancia direccional + difusa para luz lunar
  const moonRaw =
    (1 - high * 0.40) *
    (1 - med * 0.78) *
    (1 - low * 0.94) *
    (1 - fog * 0.90) *
    hazeFactor *
    precipFactor;

  return {
    starT: clamp(0.08 + 0.92 * starRaw, 0.08, 1),
    moonT: clamp(0.05 + 0.95 * moonRaw, 0.05, 1),
  };
}

/**
 * Calcula el desglose físico de luminosidad nocturna natural en el suelo (mlx)
 * y el grado de apoyo necesario de luz auxiliar (frontal).
 */
export function calculateNaturalNightLight(
  moon: MoonData,
  weather: WeatherData,
  twilightThresholdDeg = -12,
): NaturalNightLightBreakdown {
  const isAstroOnly = weather.hasRealWeather === false;
  const isDaytime = moon.sunAltitudeDeg > 0;
  const isTwilight = moon.sunAltitudeDeg > twilightThresholdDeg && !isDaytime;
  const isDayOrBrightTwilight = moon.sunAltitudeDeg > twilightThresholdDeg;
  const { starT, moonT } = computeWeatherTransmissions(weather);

  // 1. Luz lunar en cielo despejado (Krisciunas & Schaefer 1991 + Kasten-Young airmass)
  let moonClearSkyMlx = 0;
  if (moon.position.altitudeDeg > 0 && moon.illuminationFraction > 0.001) {
    const k = clamp(moon.illuminationFraction, 0, 1);
    const alphaDeg = (Math.acos(clamp(2 * k - 1, -1, 1)) * 180) / Math.PI;
    const deltaMag = 0.026 * alphaDeg + 4.0e-9 * Math.pow(alphaDeg, 4);
    const phaseFactor = Math.pow(10, -0.4 * deltaMag);

    const distKm = moon.position.distanceKm > 200_000 ? moon.position.distanceKm : MEAN_MOON_DISTANCE_KM;
    const distanceFactor = Math.pow(MEAN_MOON_DISTANCE_KM / distKm, 2);

    const h = clamp(moon.position.altitudeDeg, 0.05, 90);
    const sinH = Math.sin((h * Math.PI) / 180);
    const airmass = 1 / (sinH + 0.50572 * Math.pow(h + 6.07995, -1.6364));
    const extinctionFactor = Math.pow(10, -0.4 * EXTINCTION_MAG_PER_AIRMASS * (airmass - 1));
    // Proyección horizontal directa + pequeña fracción de luz lunar dispersada en cielo cercano al horizonte
    const geomFactor = 0.88 * sinH + 0.12 * Math.pow(sinH, 0.45);

    moonClearSkyMlx =
      FULL_MOON_ZENITH_MLX * phaseFactor * distanceFactor * extinctionFactor * geomFactor;
  }

  const moonMlx = moonClearSkyMlx * moonT;

  // 2. Luz estelar + fondo natural del cielo (estrellas, Vía Láctea, airglow)
  const starlightMlx = CLEAR_SKY_STARLIGHT_MLX * starT;

  // 3. Crepúsculo astronómico (-18°..-12°), náutico (-12°..-6°) y civil (-6°..0°):
  // Curva fotométrica continua sin saltos al cruzar -12° (~0,06 mlx en -18°, 8 mlx en -12°,
  // ~90 mlx en -9°, ~250 mlx = 1 Luna llena hacia -7.7°, ~1.000 mlx en -6°), atenuada por
  // la transmitancia hemisférica real (nubes, niebla y precipitación).
  let twilightMlx = 0;
  if (moon.sunAltitudeDeg > -18 && moon.sunAltitudeDeg <= 0) {
    const clearTwilight = clamp(
      8.0 * Math.pow(10, (moon.sunAltitudeDeg + 12) * 0.35),
      0.05,
      150_000,
    );
    twilightMlx = clearTwilight * starT;
  }

  const totalMlx = moonMlx + starlightMlx + twilightMlx;
  const moonOptimalRefPercent = roundTo((moonMlx / FULL_MOON_OPTIMAL_REF_MLX) * 100, 1);
  const starlightOptimalRefPercent = roundTo(
    (starlightMlx / FULL_MOON_OPTIMAL_REF_MLX) * 100,
    2,
  );
  const twilightOptimalRefPercent = roundTo(
    (twilightMlx / FULL_MOON_OPTIMAL_REF_MLX) * 100,
    1,
  );
  const totalOptimalRefPercent = roundTo((totalMlx / FULL_MOON_OPTIMAL_REF_MLX) * 100, 1);

  const [moonSharePercent, starlightSharePercent, twilightSharePercent] = normalizeThreeShares(
    moonMlx,
    starlightMlx,
    twilightMlx,
  );

  // Escala logarítmica adaptada a la respuesta escotópica del ojo humano (0–100 %)
  const perceivedRaw =
    ((Math.log10(Math.max(MIN_PERCEIVED_MLX, totalMlx)) - Math.log10(MIN_PERCEIVED_MLX)) /
      (Math.log10(MAX_PERCEIVED_MLX) - Math.log10(MIN_PERCEIVED_MLX))) *
    100;
  const perceivedBrightnessPercent = Math.round(clamp(perceivedRaw, 0, 100));

  let headlampLevel: HeadlampSupportLevel;
  if (totalMlx < 0.45) {
    headlampLevel = 'essential_dark';
  } else if (totalMlx < 3.0) {
    headlampLevel = 'mandatory_starlight';
  } else if (totalMlx < 20) {
    headlampLevel = 'recommended_support';
  } else if (totalMlx < 80) {
    headlampLevel = 'optional_open_terrain';
  } else {
    headlampLevel = 'minimal_open_terrain';
  }

  return {
    isDayOrBrightTwilight,
    isTwilight,
    isDaytime,
    isAstroOnly,
    moonMlx: roundTo(moonMlx, moonMlx >= 10 ? 1 : 2),
    moonClearSkyMlx: roundTo(moonClearSkyMlx, moonClearSkyMlx >= 10 ? 1 : 2),
    starlightMlx: roundTo(starlightMlx, 2),
    twilightMlx: roundTo(twilightMlx, 2),
    totalMlx: roundTo(totalMlx, totalMlx >= 10 ? 1 : 2),
    moonOptimalRefPercent,
    starlightOptimalRefPercent,
    twilightOptimalRefPercent,
    totalOptimalRefPercent,
    moonSharePercent,
    starlightSharePercent,
    twilightSharePercent,
    starlightWeatherTransmissionPercent: Math.round(starT * 100),
    moonWeatherTransmissionPercent: Math.round(moonT * 100),
    perceivedBrightnessPercent,
    headlampLevel,
  };
}

/**
 * Formatea una iluminancia en mililux (mlx) o lux (lx) de forma legible para el usuario.
 */
export function formatNightIlluminance(mlx: number): string {
  if (mlx >= 10_000) return `${Math.round(mlx / 1000)} lx`;
  if (mlx >= 1000) return `${(mlx / 1000).toFixed(1)} lx`;
  if (mlx >= 100) return `${Math.round(mlx)} mlx`;
  if (mlx >= 10) return `${mlx.toFixed(1)} mlx`;
  if (mlx >= 1) return `${mlx.toFixed(1)} mlx`;
  return `${mlx.toFixed(2)} mlx`;
}

/**
 * Formatea el porcentaje de luminosidad natural respecto a 1 Luna Llena óptima (= 100 %).
 * Conserva 1 decimal para que el aporte estelar (+0,4 % despejado) sea siempre visible
 * tanto bajo el horizonte (ej. "0.4%") como sumado en noches de Luna llena (ej. "100.4%").
 */
export function formatOptimalLightPercent(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 0.05) return '<0.1%';
  const rounded = Math.round(pct * 10) / 10;
  return `${rounded.toFixed(1)}%`;
}

/**
 * Formatea el porcentaje de luz natural en el anillo durante la transición crepuscular
 * (misma escala 100 % = 1 Luna llena óptima, con tope visual limpio en 100 %).
 */
export function formatTwilightLightPercent(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct >= 100) return '100%';
  if (pct < 0.05) return '<0.1%';
  if (pct < 10) return `${(Math.round(pct * 10) / 10).toFixed(1)}%`;
  return `${Math.round(pct)}%`;
}
