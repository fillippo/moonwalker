/**
 * Física de precipitación en torno a 0 °C y desagregación progresiva de bloques de 6 horas.
 *
 * 1. Temperatura de bulbo húmedo (Stull 2011) a partir de T (°C) y humedad relativa (%) para
 *    separar con rigor lluvia fría, aguanieve (sleet), nieve y lluvia helada (hielo negro).
 * 2. Desagregación conservativa de masa para bloques `next_6_hours` (días +3..+9 de MET Norway):
 *    reconstruye una curva horaria progresiva sin desfase temporal de 3 h y modulada suavemente
 *    por la evolución de nubosidad, conservando exactamente el acumulado de 6 horas.
 */

import type { PrecipitationType, WeatherData, WeatherSeverity } from '@/domain/models';

export type PrecipitationIntensityTier = 'none' | 'light' | 'moderate' | 'heavy';

/**
 * Estima la temperatura de bulbo húmedo (°C) mediante la aproximación empírica de Stull (2011).
 * Precisión típica ±0.3 °C para T ∈ [-20 °C, 50 °C] y RH ∈ [5 %, 99 %].
 */
export function calculateWetBulbC(temperatureC: number, relativeHumidityPercent = 80): number {
  const T = temperatureC;
  const RH = Math.max(5, Math.min(100, relativeHumidityPercent));
  const tw =
    T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) +
    Math.atan(T + RH) -
    Math.atan(RH - 1.676331) +
    0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
    4.686035;
  return Number(tw.toFixed(2));
}

export interface PrecipitationPhaseResult {
  readonly precipitationType: PrecipitationType;
  readonly severityHint: 'none' | 'rain' | 'sleet' | 'snow';
  readonly wetBulbC: number;
  readonly isIcyRisk: boolean;
}

/**
 * Clasifica la fase física de la precipitación combinando:
 * - Símbolo meteorológico explícito (MET Norway `symbol_code`) o código WMO (Open-Meteo)
 * - Temperatura del aire y temperatura de bulbo húmedo (T_w) en la banda crítica [-1 °C .. +2.8 °C]
 */
export function resolvePrecipitationPhase(params: {
  temperatureC: number;
  relativeHumidityPercent?: number;
  symbolCode?: string;
  wmoCode?: number;
  precipitationMm: number;
  precipitationProbabilityPercent: number;
  severity?: WeatherSeverity;
}): PrecipitationPhaseResult {
  const {
    temperatureC,
    relativeHumidityPercent = 82,
    symbolCode = '',
    wmoCode,
    precipitationMm,
    precipitationProbabilityPercent,
    severity,
  } = params;

  const sym = symbolCode.toLowerCase();
  const tw = calculateWetBulbC(temperatureC, relativeHumidityPercent);

  const symHasSnow = sym.includes('snow');
  const symHasSleet = sym.includes('sleet');
  const symHasRain = sym.includes('rain');
  const wmoFreezing = wmoCode === 56 || wmoCode === 57 || wmoCode === 66 || wmoCode === 67;
  const wmoSleet = wmoCode === 68 || wmoCode === 69;
  const wmoSnow =
    typeof wmoCode === 'number' && ((wmoCode >= 71 && wmoCode <= 77) || wmoCode === 85 || wmoCode === 86);
  const wmoRain =
    typeof wmoCode === 'number' &&
    ((wmoCode >= 51 && wmoCode <= 65) || (wmoCode >= 80 && wmoCode <= 82));

  const hasPrecipSignal =
    symHasSnow ||
    symHasSleet ||
    symHasRain ||
    wmoFreezing ||
    wmoSleet ||
    wmoSnow ||
    wmoRain ||
    severity === 'rain' ||
    severity === 'sleet' ||
    severity === 'snow' ||
    severity === 'storm' ||
    precipitationMm >= 0.05 ||
    precipitationProbabilityPercent >= 45;

  if (!hasPrecipSignal) {
    return {
      precipitationType: 'none',
      severityHint: 'none',
      wetBulbC: tw,
      isIcyRisk: false,
    };
  }

  // 1. Lluvia helada explícita (WMO 56/57/66/67): gotas líquidas que congelan al contacto (hielo negro)
  if (wmoFreezing) {
    return {
      precipitationType: 'freezing_rain',
      severityHint: 'sleet',
      wetBulbC: tw,
      isIcyRisk: true,
    };
  }

  // 2. Aguanieve explícita del modelo (MET Norway `sleet` o WMO 68/69)
  if (symHasSleet || wmoSleet || severity === 'sleet') {
    // Si la temperatura de bulbo húmedo cae claramente bajo cero (<= -1.2 °C), ya cuaja como nieve
    if (temperatureC <= -1.2 && tw <= -1.5) {
      return {
        precipitationType: 'snow',
        severityHint: 'snow',
        wetBulbC: tw,
        isIcyRisk: true,
      };
    }
    return {
      precipitationType: 'sleet',
      severityHint: 'sleet',
      wetBulbC: tw,
      isIcyRisk: temperatureC <= 1.2,
    };
  }

  // 3. Nieve declarada por el modelo, afinada en la franja real de transición cercana a 0 °C (+1.4 .. +3.5 °C)
  if (symHasSnow || wmoSnow || severity === 'snow') {
    if (temperatureC >= 1.4 && temperatureC <= 3.5 && tw >= 0.35) {
      return {
        precipitationType: 'sleet',
        severityHint: 'sleet',
        wetBulbC: tw,
        isIcyRisk: temperatureC <= 1.8,
      };
    }
    return {
      precipitationType: 'snow',
      severityHint: 'snow',
      wetBulbC: tw,
      isIcyRisk: true,
    };
  }

  // 4. Lluvia o señal genérica evaluada con la física de bulbo húmedo cerca de 0 °C
  if (temperatureC <= -0.5 && tw <= -0.8) {
    return {
      precipitationType: 'snow',
      severityHint: 'snow',
      wetBulbC: tw,
      isIcyRisk: true,
    };
  }
  if (temperatureC <= 0.0) {
    // Entre -0.5 °C y 0.0 °C con símbolo de lluvia: riesgo de lluvia helada / aguanieve muy fría
    return {
      precipitationType: symHasRain || wmoRain ? 'freezing_rain' : 'snow',
      severityHint: symHasRain || wmoRain ? 'sleet' : 'snow',
      wetBulbC: tw,
      isIcyRisk: true,
    };
  }
  if (temperatureC <= 2.2 && tw <= 1.0) {
    // Banda clásica de transición lluvia-nieve (aguanieve) cuando el aire húmedo ronda 0..+2 °C
    return {
      precipitationType: 'sleet',
      severityHint: 'sleet',
      wetBulbC: tw,
      isIcyRisk: temperatureC <= 1.2,
    };
  }

  return {
    precipitationType: 'rain',
    severityHint: 'rain',
    wetBulbC: tw,
    isIcyRisk: false,
  };
}

/**
 * Obtiene el tipo efectivo de precipitación de un `WeatherData` ya construido (con respaldo
 * automático para datos antiguos en caché que no incluyan `precipitationType`).
 */
export function getEffectivePrecipitationType(weather: WeatherData): PrecipitationType {
  if (weather.hasRealWeather === false) return 'none';
  if (weather.precipitationType) return weather.precipitationType;

  return resolvePrecipitationPhase({
    temperatureC: weather.temperatureC,
    relativeHumidityPercent: weather.relativeHumidityPercent,
    wmoCode: weather.weatherCode,
    precipitationMm: weather.precipitationMm,
    precipitationProbabilityPercent: weather.precipitationProbabilityPercent,
    severity: weather.severity,
  }).precipitationType;
}

/**
 * Clasifica la intensidad horaria (mm/h) para distinguir trazas débiles (0.05..0.24 mm/h)
 * de precipitación activa (>= 0.25 mm/h) o intensa.
 */
export function getPrecipitationIntensityTier(
  precipitationMm: number,
  precipitationType: PrecipitationType,
): PrecipitationIntensityTier {
  if (precipitationMm < 0.05) return 'none';
  if (precipitationMm < 0.25) return 'light';
  const heavyThreshold =
    precipitationType === 'snow' || precipitationType === 'freezing_rain' ? 2.0 : 4.0;
  if (precipitationMm >= heavyThreshold) return 'heavy';
  return 'moderate';
}

/**
 * Desagrega un bloque de 6 horas (`next_6_hours` de MET Norway, días +3..+9) en 6 tasas horarias
 * progresivas `[h0, h1, h2, h3, h4, h5]` (mm/h) que:
 * 1. Conservan exactamente la masa acumulada (`sum(rates) ≈ total6hMm`).
 * 2. Respetan continuidad suave con los bloques anterior y posterior (evita el desfase de 3 h y
 *    evita "derramar" lluvia/nieve hacia atrás en horas secas del bloque previo).
 * 3. Modulan suavemente la distribución hacia el extremo con mayor nubosidad del intervalo.
 */
export function disaggregateSixHourPrecipitation(params: {
  total6hMm: number;
  prevBlockMeanMmH: number;
  nextBlockMeanMmH: number;
  cloudsStartPercent: number;
  cloudsEndPercent: number;
}): number[] {
  const total = Math.max(0, params.total6hMm);
  if (total < 0.02) {
    return [0, 0, 0, 0, 0, 0];
  }

  const meanRate = total / 6;
  const prevR = Math.max(0, params.prevBlockMeanMmH);
  const nextR = Math.max(0, params.nextBlockMeanMmH);

  // Tasas de borde continuas en u=0 y u=1: si el bloque contiguo está seco, el borde entra/sale desde 0
  const r0 = prevR < 0.02 ? 0 : Math.min(meanRate * 1.45, Math.sqrt(prevR * meanRate));
  const r1 = nextR < 0.02 ? 0 : Math.min(meanRate * 1.45, Math.sqrt(meanRate * nextR));

  // Sesgo suave según evolución de la nubosidad dentro de las 6 horas ([-0.35 .. +0.35])
  const cloudDelta = Math.max(-100, Math.min(100, params.cloudsEndPercent - params.cloudsStartPercent));
  const cloudTilt = (cloudDelta / 100) * 0.38;

  // Curva parabólica conservativa evaluada en el centro de cada hora: u = (h + 0.5) / 6
  // r(u) = (1 - u)*r0 + u*r1 + 6*u*(1 - u)*(meanRate - (r0 + r1)/2)
  const rawRates: number[] = [];
  for (let h = 0; h < 6; h += 1) {
    const u = (h + 0.5) / 6;
    const base = (1 - u) * r0 + u * r1 + 6 * u * (1 - u) * (meanRate - 0.5 * (r0 + r1));
    const tiltFactor = Math.max(0.45, 1 + cloudTilt * (u - 0.5) * 2);
    rawRates.push(Math.max(0, base * tiltFactor));
  }

  const rawSum = rawRates.reduce((acc, v) => acc + v, 0);
  if (rawSum <= 1e-6) {
    return Array.from({ length: 6 }, () => Number(meanRate.toFixed(2)));
  }

  // Re-normalizar para conservar exactamente el volumen acumulado del bloque de 6 horas
  const scale = total / rawSum;
  return rawRates.map((v) => Number((v * scale).toFixed(2)));
}
