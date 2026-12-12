/**
 * Cliente meteorológico oficial MET Norway Locationforecast 2.0 (CC BY 4.0 · uso comercial 0 €/mes).
 *
 * Consume el proxy perimetral `/api/weather` de MoonWalker en Cloudflare Workers, que inyecta
 * el User-Agent obligatorio, aplica caché perimetral respetando `Expires` y redondea coordenadas
 * a 2 decimales (~1,1 km) por privacidad GDPR.
 */

import { WeatherServiceFailure } from '@/core/errors/failures';
import { fetchJsonWithRetry, type FetchJsonOptions } from '@/core/network/httpClient';
import { calculateFeelsLikeC } from '@/core/utils/formatters';
import type { WeatherData, WeatherSeverity } from '@/domain/models';

const PRODUCTION_WEATHER_PROXY_URL = 'https://moonwalker.alvarvaillo.workers.dev/api/weather';

export interface MetNorwayInstantDetails {
  air_temperature?: number;
  cloud_area_fraction?: number;
  cloud_area_fraction_low?: number;
  cloud_area_fraction_medium?: number;
  cloud_area_fraction_high?: number;
  fog_area_fraction?: number;
  relative_humidity?: number;
  wind_speed?: number;
  wind_from_direction?: number;
}

export interface MetNorwayIntervalBlock {
  summary?: {
    symbol_code?: string;
  };
  details?: {
    precipitation_amount?: number;
    probability_of_precipitation?: number;
  };
}

export interface MetNorwayTimeseriesEntry {
  time: string;
  data?: {
    instant?: {
      details?: MetNorwayInstantDetails;
    };
    next_1_hours?: MetNorwayIntervalBlock;
    next_6_hours?: MetNorwayIntervalBlock;
    next_12_hours?: MetNorwayIntervalBlock;
  };
}

export interface MetNorwayForecastResponse {
  properties?: {
    meta?: {
      updated_at?: string;
    };
    timeseries?: MetNorwayTimeseriesEntry[];
  };
}

/**
 * Resuelve la URL del proxy `/api/weather`:
 * - En la PWA desplegada en `moonwalker.alvarvaillo.workers.dev`, usa ruta relativa `/api/weather`.
 * - En app nativa Capacitor (`capacitor://localhost` / `https://localhost`) o desarrollo local,
 *   apunta directamente al proxy perimetral en Cloudflare Workers.
 */
export function resolveWeatherProxyEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if (
      (protocol === 'https:' || protocol === 'http:') &&
      hostname.endsWith('.workers.dev')
    ) {
      return '/api/weather';
    }
  }
  return PRODUCTION_WEATHER_PROXY_URL;
}

/**
 * Estima la visibilidad horizontal en metros a partir de niebla, humedad y precipitación
 * (Locationforecast 2.0 ofrece `fog_area_fraction` y `relative_humidity` en lugar de visibilidad directa).
 */
export function estimateVisibilityMeters(params: {
  fogAreaFraction?: number;
  relativeHumidity?: number;
  precipitationMm: number;
  symbolCode: string;
}): number {
  const fog = Math.max(0, Math.min(100, params.fogAreaFraction ?? 0));
  const humidity = Math.max(0, Math.min(100, params.relativeHumidity ?? 65));
  const sym = params.symbolCode.toLowerCase();

  if (sym.startsWith('fog') || fog >= 50) {
    return Math.round(Math.max(300, 1500 - Math.max(0, fog - 50) * 20));
  }
  if (fog >= 15) {
    return Math.round(Math.max(1800, 6000 - fog * 70));
  }
  if (params.precipitationMm >= 4) {
    return 3_500;
  }
  if (params.precipitationMm >= 1) {
    return 7_000;
  }
  if (humidity >= 92) {
    return 9_500;
  }
  if (humidity >= 85) {
    return 13_000;
  }
  return 18_000;
}

/**
 * Clasifica el `symbol_code` oficial de MET Norway en severidad MoonWalker + código WMO equivalente.
 * Aplica la regla física de nieve bajo cero (`temperatureC < 0`).
 */
export function classifyMetNorwaySymbol(params: {
  symbolCode: string;
  cloudsPercent: number;
  temperatureC: number;
  fogAreaFraction?: number;
  precipitationMm: number;
  precipitationProbabilityPercent: number;
}): { severity: WeatherSeverity; isSevereWeather: boolean; weatherCode: number } {
  const sym = params.symbolCode.toLowerCase();
  const isSubZero = params.temperatureC < 0;
  const fog = params.fogAreaFraction ?? 0;

  if (sym.includes('thunder')) {
    return { severity: 'storm', isSevereWeather: true, weatherCode: 95 };
  }
  if (sym.includes('heavysnow') || sym.includes('heavysleet')) {
    return { severity: 'snow', isSevereWeather: true, weatherCode: 75 };
  }
  if (sym.includes('snow') || sym.includes('sleet')) {
    return {
      severity: 'snow',
      isSevereWeather: params.precipitationMm >= 4,
      weatherCode: 71,
    };
  }
  if (sym.includes('heavyrain')) {
    return {
      severity: isSubZero ? 'snow' : 'rain',
      isSevereWeather: true,
      weatherCode: isSubZero ? 75 : 65,
    };
  }
  if (sym.includes('rain')) {
    return {
      severity: isSubZero ? 'snow' : 'rain',
      isSevereWeather: params.precipitationMm >= 4,
      weatherCode: isSubZero ? 71 : 61,
    };
  }
  if (sym.startsWith('fog') || fog >= 40) {
    return { severity: 'fog', isSevereWeather: false, weatherCode: 45 };
  }

  // Si no viene símbolo explícito pero hay precipitación real o probabilidad alta bajo cero
  if (isSubZero && (params.precipitationMm >= 0.1 || params.precipitationProbabilityPercent >= 45)) {
    return {
      severity: 'snow',
      isSevereWeather: params.precipitationMm >= 4,
      weatherCode: 71,
    };
  }
  if (params.precipitationMm >= 0.1) {
    return {
      severity: 'rain',
      isSevereWeather: params.precipitationMm >= 4,
      weatherCode: 61,
    };
  }

  if (params.cloudsPercent >= 75 || (sym.includes('cloudy') && !sym.includes('partly'))) {
    return { severity: 'overcast', isSevereWeather: false, weatherCode: 3 };
  }
  if (params.cloudsPercent >= 30 || sym.includes('partly') || sym.includes('fair')) {
    return { severity: 'partly_cloudy', isSevereWeather: false, weatherCode: 2 };
  }
  return { severity: 'clear', isSevereWeather: false, weatherCode: 0 };
}

function derivePrecipitationProbability(params: {
  explicitPop?: number;
  precipitationMm: number;
  symbolCode: string;
}): number {
  if (typeof params.explicitPop === 'number' && Number.isFinite(params.explicitPop)) {
    return Math.max(0, Math.min(100, Math.round(params.explicitPop)));
  }
  const sym = params.symbolCode.toLowerCase();
  if (params.precipitationMm >= 2.0 || sym.includes('heavy') || sym.includes('thunder')) {
    return 85;
  }
  if (params.precipitationMm >= 0.5) {
    return 65;
  }
  if (params.precipitationMm >= 0.1) {
    return 45;
  }
  if (sym.includes('rain') || sym.includes('snow') || sym.includes('sleet')) {
    return 50;
  }
  return 5;
}

/**
 * Convierte la respuesta GeoJSON de MET Norway Locationforecast 2.0 (`complete`)
 * en una serie `WeatherData[]` ordenada cronológicamente en UTC (~9 días).
 */
export function parseMetNorwayForecast(raw: MetNorwayForecastResponse): WeatherData[] {
  const timeseries = raw.properties?.timeseries;
  if (!Array.isArray(timeseries) || timeseries.length === 0) {
    throw new WeatherServiceFailure('MET Norway devolvió una serie meteorológica vacía.');
  }

  const points: WeatherData[] = [];

  for (const entry of timeseries) {
    const timestampUtcMs = Date.parse(entry.time);
    if (Number.isNaN(timestampUtcMs)) continue;

    const instant = entry.data?.instant?.details;
    if (!instant) continue;

    const next1 = entry.data?.next_1_hours;
    const next6 = entry.data?.next_6_hours;
    const next12 = entry.data?.next_12_hours;

    const symbolCode =
      next1?.summary?.symbol_code ??
      next6?.summary?.symbol_code ??
      next12?.summary?.symbol_code ??
      '';

    const cloudsPercent = Math.max(
      0,
      Math.min(100, Math.round(instant.cloud_area_fraction ?? 20)),
    );
    const clampLayer = (val: number | undefined): number | undefined =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(0, Math.min(100, Math.round(val)))
        : undefined;
    const cloudLowPercent = clampLayer(instant.cloud_area_fraction_low);
    const cloudMediumPercent = clampLayer(instant.cloud_area_fraction_medium);
    const cloudHighPercent = clampLayer(instant.cloud_area_fraction_high);
    const fogPercent = clampLayer(instant.fog_area_fraction);
    const temperatureC = Number((instant.air_temperature ?? 10).toFixed(1));
    const windSpeedMs = Number(Math.max(0, instant.wind_speed ?? 0).toFixed(1));
    const relativeHumidityPercent =
      typeof instant.relative_humidity === 'number' && Number.isFinite(instant.relative_humidity)
        ? Math.max(0, Math.min(100, Math.round(instant.relative_humidity)))
        : undefined;
    const windFromDirectionDeg =
      typeof instant.wind_from_direction === 'number' && Number.isFinite(instant.wind_from_direction)
        ? Math.round(((instant.wind_from_direction % 360) + 360) % 360)
        : undefined;
    const feelsLikeC = calculateFeelsLikeC(temperatureC, windSpeedMs, relativeHumidityPercent);

    // Tasa horaria de precipitación (mm/h): si solo hay bloque de 6h (días 3–9), normalizar dividiendo por 6
    let rawPrecipMm = 0;
    if (typeof next1?.details?.precipitation_amount === 'number') {
      rawPrecipMm = next1.details.precipitation_amount;
    } else if (typeof next6?.details?.precipitation_amount === 'number') {
      rawPrecipMm = next6.details.precipitation_amount / 6;
    }
    const precipitationMm = Number(Math.max(0, rawPrecipMm).toFixed(2));

    const explicitPop =
      next1?.details?.probability_of_precipitation ??
      next6?.details?.probability_of_precipitation ??
      next12?.details?.probability_of_precipitation;

    const precipitationProbabilityPercent = derivePrecipitationProbability({
      explicitPop,
      precipitationMm,
      symbolCode,
    });

    const visibilityMeters = estimateVisibilityMeters({
      fogAreaFraction: instant.fog_area_fraction,
      relativeHumidity: instant.relative_humidity,
      precipitationMm,
      symbolCode,
    });

    const { severity, isSevereWeather, weatherCode } = classifyMetNorwaySymbol({
      symbolCode,
      cloudsPercent,
      temperatureC,
      fogAreaFraction: instant.fog_area_fraction,
      precipitationMm,
      precipitationProbabilityPercent,
    });

    points.push({
      timestampUtcMs,
      cloudsPercent,
      cloudLowPercent,
      cloudMediumPercent,
      cloudHighPercent,
      fogPercent,
      visibilityMeters,
      temperatureC,
      feelsLikeC,
      relativeHumidityPercent,
      windSpeedMs,
      windFromDirectionDeg,
      precipitationProbabilityPercent,
      precipitationMm,
      weatherCode,
      severity,
      isSevereWeather,
      isInterpolated: false,
      hasRealWeather: true,
    });
  }

  return points.sort((a, b) => a.timestampUtcMs - b.timestampUtcMs);
}

/**
 * Consulta la previsión meteorológica de MET Norway (vía proxy Cloudflare Worker)
 * para coordenadas redondeadas a 2 decimales (~1,1 km).
 */
export async function fetchMetNorwayHourlyForecast(
  latitude: number,
  longitude: number,
  options?: FetchJsonOptions,
): Promise<WeatherData[]> {
  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);
  const endpoint = resolveWeatherProxyEndpoint();
  const url = `${endpoint}?lat=${lat}&lon=${lon}`;

  const raw = await fetchJsonWithRetry<MetNorwayForecastResponse>(url, options);
  return parseMetNorwayForecast(raw);
}
