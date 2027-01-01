/**
 * Interpolador Lineal de Variables Meteorológicas (horas enteras -> intervalos de 15 min)
 *
 * Permite mover el Time Scrubber a 60fps con transiciones suaves de nubosidad,
 * visibilidad, temperatura, viento y probabilidad de precipitación, preservando
 * las alertas de clima severo entre horas adyacentes.
 */

import { calculateFeelsLikeC } from '@/core/utils/formatters';
import { resolvePrecipitationPhase } from '@/core/utils/precipitationPhysics';
import type { WeatherData } from '@/domain/models';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Interpolación angular por arco más corto (0..360°) para dirección del viento */
function lerpAngleDeg(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return Math.round((((a + diff * t) % 360) + 360) % 360);
}

/**
 * Fallback meteorológico neutro cuando el usuario consulta una fecha fuera
 * del horizonte meteorológico de 7-8 días (ej. calendario mensual futuro)
 * o está en modo 100% offline sin caché previa.
 */
export function createAstronomicalReferenceWeather(timestampUtcMs: number): WeatherData {
  return {
    timestampUtcMs,
    cloudsPercent: 20,
    visibilityMeters: 12_000,
    temperatureC: 10.0,
    windSpeedMs: 2.0,
    precipitationProbabilityPercent: 0,
    precipitationMm: 0,
    weatherCode: 1,
    severity: 'clear',
    precipitationType: 'none',
    isSevereWeather: false,
    isInterpolated: true,
    hasRealWeather: false,
  };
}

/**
 * Interpola linealmente un registro `WeatherData` para `targetUtcMs` a partir de
 * una serie horaria ordenada ascendentemente por `timestampUtcMs`.
 *
 * Complejidad: O(log n) mediante búsqueda binaria.
 */
export function interpolateWeatherAt(
  hourlySorted: readonly WeatherData[],
  targetUtcMs: number,
): { weather: WeatherData; withinForecastRange: boolean } {
  if (hourlySorted.length === 0) {
    return {
      weather: createAstronomicalReferenceWeather(targetUtcMs),
      withinForecastRange: false,
    };
  }

  const first = hourlySorted[0];
  const last = hourlySorted[hourlySorted.length - 1];

  // Fuera del rango horario disponible (con tolerancia de 1 hora en bordes)
  const EDGE_TOLERANCE_MS = 60 * 60_000;
  if (targetUtcMs < first.timestampUtcMs - EDGE_TOLERANCE_MS || targetUtcMs > last.timestampUtcMs + EDGE_TOLERANCE_MS) {
    return {
      weather: createAstronomicalReferenceWeather(targetUtcMs),
      withinForecastRange: false,
    };
  }

  if (targetUtcMs <= first.timestampUtcMs) {
    return {
      weather: {
        ...first,
        timestampUtcMs: targetUtcMs,
        feelsLikeC: calculateFeelsLikeC(
          first.temperatureC,
          first.windSpeedMs,
          first.relativeHumidityPercent,
        ),
        isInterpolated: targetUtcMs !== first.timestampUtcMs,
        hasRealWeather: true,
      },
      withinForecastRange: true,
    };
  }
  if (targetUtcMs >= last.timestampUtcMs) {
    return {
      weather: {
        ...last,
        timestampUtcMs: targetUtcMs,
        feelsLikeC: calculateFeelsLikeC(
          last.temperatureC,
          last.windSpeedMs,
          last.relativeHumidityPercent,
        ),
        isInterpolated: targetUtcMs !== last.timestampUtcMs,
        hasRealWeather: true,
      },
      withinForecastRange: true,
    };
  }

  // Búsqueda binaria del mayor índice `lo` tal que hourlySorted[lo].timestampUtcMs <= targetUtcMs
  let lo = 0;
  let hi = hourlySorted.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (hourlySorted[mid].timestampUtcMs <= targetUtcMs) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const p0 = hourlySorted[lo];
  const p1 = hourlySorted[hi];

  if (p0.timestampUtcMs === targetUtcMs) {
    return {
      weather: {
        ...p0,
        feelsLikeC: calculateFeelsLikeC(p0.temperatureC, p0.windSpeedMs, p0.relativeHumidityPercent),
        hasRealWeather: true,
      },
      withinForecastRange: true,
    };
  }
  if (p1.timestampUtcMs === targetUtcMs) {
    return {
      weather: {
        ...p1,
        feelsLikeC: calculateFeelsLikeC(p1.temperatureC, p1.windSpeedMs, p1.relativeHumidityPercent),
        hasRealWeather: true,
      },
      withinForecastRange: true,
    };
  }

  const span = Math.max(1, p1.timestampUtcMs - p0.timestampUtcMs);
  const alpha = Math.max(0, Math.min(1, (targetUtcMs - p0.timestampUtcMs) / span));
  const nearest = alpha < 0.5 ? p0 : p1;

  const lerpOptPercent = (a: number | undefined, b: number | undefined): number | undefined =>
    typeof a === 'number' && typeof b === 'number'
      ? Math.max(0, Math.min(100, Math.round(lerp(a, b, alpha))))
      : a ?? b;

  const temperatureC = Number(lerp(p0.temperatureC, p1.temperatureC, alpha).toFixed(1));
  const windSpeedMs = Number(lerp(p0.windSpeedMs, p1.windSpeedMs, alpha).toFixed(1));
  const relativeHumidityPercent = lerpOptPercent(p0.relativeHumidityPercent, p1.relativeHumidityPercent);
  const dewPointC =
    typeof p0.dewPointC === 'number' && typeof p1.dewPointC === 'number'
      ? Number(lerp(p0.dewPointC, p1.dewPointC, alpha).toFixed(1))
      : p0.dewPointC ?? p1.dewPointC;
  const pressureHpa =
    typeof p0.pressureHpa === 'number' && typeof p1.pressureHpa === 'number'
      ? Number(lerp(p0.pressureHpa, p1.pressureHpa, alpha).toFixed(1))
      : p0.pressureHpa ?? p1.pressureHpa;
  const cloudLowPercent = lerpOptPercent(p0.cloudLowPercent, p1.cloudLowPercent);
  const cloudMediumPercent = lerpOptPercent(p0.cloudMediumPercent, p1.cloudMediumPercent);
  const cloudHighPercent = lerpOptPercent(p0.cloudHighPercent, p1.cloudHighPercent);
  const fogPercent = lerpOptPercent(p0.fogPercent, p1.fogPercent);
  const windFromDirectionDeg =
    typeof p0.windFromDirectionDeg === 'number' && typeof p1.windFromDirectionDeg === 'number'
      ? lerpAngleDeg(p0.windFromDirectionDeg, p1.windFromDirectionDeg, alpha)
      : p0.windFromDirectionDeg ?? p1.windFromDirectionDeg;
  const feelsLikeC = calculateFeelsLikeC(temperatureC, windSpeedMs, relativeHumidityPercent);
  const precipitationProbabilityPercent = Math.round(
    lerp(p0.precipitationProbabilityPercent, p1.precipitationProbabilityPercent, alpha),
  );
  const precipitationMm = Number(lerp(p0.precipitationMm, p1.precipitationMm, alpha).toFixed(2));
  const nearestPrecipType = nearest.precipitationType;
  const resolvedPhase = resolvePrecipitationPhase({
    temperatureC,
    relativeHumidityPercent,
    wmoCode: nearest.weatherCode,
    precipitationMm,
    precipitationProbabilityPercent,
    severity: nearest.severity,
  });
  const precipitationType =
    nearestPrecipType && nearestPrecipType !== 'none'
      ? nearestPrecipType === 'freezing_rain'
        ? 'freezing_rain'
        : resolvedPhase.precipitationType !== 'none'
          ? resolvedPhase.precipitationType
          : nearestPrecipType
      : resolvedPhase.precipitationType;

  return {
    withinForecastRange: true,
    weather: {
      timestampUtcMs: targetUtcMs,
      cloudsPercent: Math.round(lerp(p0.cloudsPercent, p1.cloudsPercent, alpha)),
      cloudLowPercent,
      cloudMediumPercent,
      cloudHighPercent,
      fogPercent,
      visibilityMeters: Math.round(lerp(p0.visibilityMeters, p1.visibilityMeters, alpha)),
      temperatureC,
      feelsLikeC,
      relativeHumidityPercent,
      ...(typeof dewPointC === 'number' ? { dewPointC } : {}),
      ...(typeof pressureHpa === 'number' ? { pressureHpa } : {}),
      windSpeedMs,
      windFromDirectionDeg,
      precipitationProbabilityPercent,
      precipitationMm,
      weatherCode: nearest.weatherCode,
      severity: nearest.severity,
      precipitationType,
      // Seguridad en montaña: si cualquiera de las horas adyacentes tiene clima severo, mantener alerta
      isSevereWeather: p0.isSevereWeather || p1.isSevereWeather,
      isInterpolated: true,
      hasRealWeather: true,
      ...(typeof p0.freezingLevelHeightM === 'number' && typeof p1.freezingLevelHeightM === 'number'
        ? { freezingLevelHeightM: Math.round(lerp(p0.freezingLevelHeightM, p1.freezingLevelHeightM, alpha)) }
        : p0.freezingLevelHeightM !== undefined || p1.freezingLevelHeightM !== undefined
          ? { freezingLevelHeightM: p0.freezingLevelHeightM ?? p1.freezingLevelHeightM }
          : {}),
      ...(typeof p0.snowDepthM === 'number' && typeof p1.snowDepthM === 'number'
        ? { snowDepthM: Number(lerp(p0.snowDepthM, p1.snowDepthM, alpha).toFixed(2)) }
        : p0.snowDepthM !== undefined || p1.snowDepthM !== undefined
          ? { snowDepthM: p0.snowDepthM ?? p1.snowDepthM }
          : {}),
      ...(typeof p0.soilTemperature0cmC === 'number' && typeof p1.soilTemperature0cmC === 'number'
        ? { soilTemperature0cmC: Number(lerp(p0.soilTemperature0cmC, p1.soilTemperature0cmC, alpha).toFixed(1)) }
        : p0.soilTemperature0cmC !== undefined || p1.soilTemperature0cmC !== undefined
          ? { soilTemperature0cmC: p0.soilTemperature0cmC ?? p1.soilTemperature0cmC }
          : {}),
    },
  };
}

/**
 * Calcula la tendencia barométrica a 3 h (`P(t) - P(t - 3 h)`) en hPa sobre una serie
 * ordenada cronológicamente. Devuelve `null` si no existe muestra real ~3 h antes.
 */
export function computePressureTrend3hHpa(
  series: readonly {
    readonly timestampUtcMs: number;
    readonly weather: { readonly pressureHpa?: number; readonly hasRealWeather?: boolean };
  }[],
  targetUtcMs: number,
  currentPressureHpa: number | undefined,
): number | null {
  if (typeof currentPressureHpa !== 'number' || !Number.isFinite(currentPressureHpa)) {
    return null;
  }
  const THREE_H_MS = 3 * 3_600_000;
  const MIN_LOOKBACK_MS = 2 * 3_600_000;
  const MAX_LOOKBACK_MS = 4 * 3_600_000;
  const idealTs = targetUtcMs - THREE_H_MS;

  let bestDeltaMs = Number.POSITIVE_INFINITY;
  let bestPastPressure: number | null = null;
  for (let i = 0; i < series.length; i += 1) {
    const e = series[i];
    const ageMs = targetUtcMs - e.timestampUtcMs;
    if (ageMs < MIN_LOOKBACK_MS || ageMs > MAX_LOOKBACK_MS) continue;
    if (e.weather.hasRealWeather === false) continue;
    const p = e.weather.pressureHpa;
    if (typeof p !== 'number' || !Number.isFinite(p)) continue;
    const delta = Math.abs(e.timestampUtcMs - idealTs);
    if (delta < bestDeltaMs) {
      bestDeltaMs = delta;
      bestPastPressure = p;
    }
  }
  if (bestPastPressure === null) return null;
  return Number((currentPressureHpa - bestPastPressure).toFixed(1));
}

export function getPressureTrendArrow(trend3hHpa: number | null): '↗' | '→' | '↘' | '' {
  if (typeof trend3hHpa !== 'number' || !Number.isFinite(trend3hHpa)) return '';
  if (trend3hHpa <= -2.0) return '↘';
  if (trend3hHpa >= 2.0) return '↗';
  return '→';
}
