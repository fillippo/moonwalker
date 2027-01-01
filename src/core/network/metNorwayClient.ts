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
import {
  disaggregateSixHourPrecipitation,
  resolvePrecipitationPhase,
} from '@/core/utils/precipitationPhysics';
import type { PrecipitationType, WeatherData, WeatherSeverity } from '@/domain/models';

const PRODUCTION_WEATHER_PROXY_URL = 'https://moonwalker.alvarvaillo.workers.dev/api/weather';

export interface MetNorwayInstantDetails {
  air_temperature?: number;
  cloud_area_fraction?: number;
  cloud_area_fraction_low?: number;
  cloud_area_fraction_medium?: number;
  cloud_area_fraction_high?: number;
  fog_area_fraction?: number;
  relative_humidity?: number;
  dew_point_temperature?: number;
  air_pressure_at_sea_level?: number;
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
 * Clasifica el `symbol_code` oficial de MET Norway en severidad MoonWalker, fase física
 * de precipitación (lluvia / aguanieve / nieve / lluvia helada) y código WMO equivalente.
 */
export function classifyMetNorwaySymbol(params: {
  symbolCode: string;
  cloudsPercent: number;
  temperatureC: number;
  relativeHumidityPercent?: number;
  fogAreaFraction?: number;
  precipitationMm: number;
  precipitationProbabilityPercent: number;
}): {
  severity: WeatherSeverity;
  precipitationType: PrecipitationType;
  isSevereWeather: boolean;
  weatherCode: number;
} {
  const sym = params.symbolCode.toLowerCase();
  const fog = params.fogAreaFraction ?? 0;

  const phase = resolvePrecipitationPhase({
    temperatureC: params.temperatureC,
    relativeHumidityPercent: params.relativeHumidityPercent,
    symbolCode: sym,
    precipitationMm: params.precipitationMm,
    precipitationProbabilityPercent: params.precipitationProbabilityPercent,
  });

  if (sym.includes('thunder')) {
    return {
      severity: 'storm',
      precipitationType: phase.precipitationType === 'none' ? 'rain' : phase.precipitationType,
      isSevereWeather: true,
      weatherCode: 95,
    };
  }
  if (sym.includes('heavysnow')) {
    return {
      severity: phase.severityHint === 'sleet' ? 'sleet' : 'snow',
      precipitationType: phase.precipitationType === 'sleet' ? 'sleet' : 'snow',
      isSevereWeather: true,
      weatherCode: phase.precipitationType === 'sleet' ? 69 : 75,
    };
  }
  if (sym.includes('heavysleet')) {
    return {
      severity: phase.severityHint === 'snow' ? 'snow' : 'sleet',
      precipitationType: phase.precipitationType === 'snow' ? 'snow' : 'sleet',
      isSevereWeather: true,
      weatherCode: phase.precipitationType === 'snow' ? 75 : 69,
    };
  }
  if (sym.includes('snow') || sym.includes('sleet')) {
    const isSleet = phase.precipitationType === 'sleet';
    return {
      severity: isSleet ? 'sleet' : 'snow',
      precipitationType: isSleet ? 'sleet' : 'snow',
      isSevereWeather: params.precipitationMm >= (isSleet ? 3.5 : 2.5),
      weatherCode: isSleet ? 68 : 71,
    };
  }
  if (sym.includes('heavyrain')) {
    const pt = phase.precipitationType === 'none' ? 'rain' : phase.precipitationType;
    const sev: WeatherSeverity = pt === 'snow' ? 'snow' : pt === 'sleet' || pt === 'freezing_rain' ? 'sleet' : 'rain';
    const wmo = pt === 'snow' ? 75 : pt === 'freezing_rain' ? 67 : pt === 'sleet' ? 69 : 65;
    return {
      severity: sev,
      precipitationType: pt,
      isSevereWeather: true,
      weatherCode: wmo,
    };
  }
  if (sym.includes('rain')) {
    const pt = phase.precipitationType === 'none' ? 'rain' : phase.precipitationType;
    const sev: WeatherSeverity = pt === 'snow' ? 'snow' : pt === 'sleet' || pt === 'freezing_rain' ? 'sleet' : 'rain';
    const wmo = pt === 'snow' ? 71 : pt === 'freezing_rain' ? 66 : pt === 'sleet' ? 68 : 61;
    return {
      severity: sev,
      precipitationType: pt,
      isSevereWeather: params.precipitationMm >= 4 || pt === 'freezing_rain',
      weatherCode: wmo,
    };
  }
  if (sym.startsWith('fog') || fog >= 40) {
    return { severity: 'fog', precipitationType: 'none', isSevereWeather: false, weatherCode: 45 };
  }

  // Sin símbolo explícito pero con precipitación real o probabilidad alta cerca/bajo 0 °C
  if (
    params.precipitationMm >= 0.08 ||
    (params.temperatureC <= 0 && params.precipitationProbabilityPercent >= 45)
  ) {
    const pt = phase.precipitationType === 'none' ? 'rain' : phase.precipitationType;
    const sev: WeatherSeverity = pt === 'snow' ? 'snow' : pt === 'sleet' || pt === 'freezing_rain' ? 'sleet' : 'rain';
    const wmo = pt === 'snow' ? 71 : pt === 'freezing_rain' ? 66 : pt === 'sleet' ? 68 : 61;
    return {
      severity: sev,
      precipitationType: pt,
      isSevereWeather: params.precipitationMm >= 4 || pt === 'freezing_rain',
      weatherCode: wmo,
    };
  }

  if (params.cloudsPercent >= 75 || (sym.includes('cloudy') && !sym.includes('partly'))) {
    return { severity: 'overcast', precipitationType: 'none', isSevereWeather: false, weatherCode: 3 };
  }
  if (params.cloudsPercent >= 30 || sym.includes('partly') || sym.includes('fair')) {
    return { severity: 'partly_cloudy', precipitationType: 'none', isSevereWeather: false, weatherCode: 2 };
  }
  return { severity: 'clear', precipitationType: 'none', isSevereWeather: false, weatherCode: 0 };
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

function lerpAngleDeg(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return Math.round((((a + diff * t) % 360) + 360) % 360);
}

interface ParsedRawBlock {
  timestampUtcMs: number;
  symbolCode: string;
  hasNext1: boolean;
  hasNext6: boolean;
  precip6hTotal: number;
  meanPrecipMmH: number;
  explicitPop?: number;
  cloudsPercent: number;
  cloudLowPercent?: number;
  cloudMediumPercent?: number;
  cloudHighPercent?: number;
  fogPercent?: number;
  temperatureC: number;
  windSpeedMs: number;
  relativeHumidityPercent?: number;
  dewPointC?: number;
  pressureHpa?: number;
  windFromDirectionDeg?: number;
}

/**
 * Convierte la respuesta GeoJSON de MET Norway Locationforecast 2.0 (`complete`)
 * en una serie `WeatherData[]` ordenada cronológicamente en UTC (~9 días).
 *
 * Para los bloques de 6 horas consecutivos (días +3..+9 donde no existe `next_1_hours`),
 * aplica una desagregación horaria progresiva conservativa de masa que evita escalones
 * planos y elimina el desfase temporal de 3 horas hacia atrás.
 */
export function parseMetNorwayForecast(raw: MetNorwayForecastResponse): WeatherData[] {
  const timeseries = raw.properties?.timeseries;
  if (!Array.isArray(timeseries) || timeseries.length === 0) {
    throw new WeatherServiceFailure('MET Norway devolvió una serie meteorológica vacía.');
  }

  const clampLayer = (val: number | undefined): number | undefined =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(0, Math.min(100, Math.round(val)))
      : undefined;

  const rawBlocks: ParsedRawBlock[] = [];

  for (const entry of timeseries) {
    const timestampUtcMs = Date.parse(entry.time);
    if (Number.isNaN(timestampUtcMs)) continue;

    const instant = entry.data?.instant?.details;
    if (!instant) continue;

    const next1 = entry.data?.next_1_hours;
    const next6 = entry.data?.next_6_hours;
    const next12 = entry.data?.next_12_hours;

    const hasNext1 = typeof next1?.details?.precipitation_amount === 'number' || Boolean(next1?.summary?.symbol_code);
    const hasNext6 = typeof next6?.details?.precipitation_amount === 'number' || Boolean(next6?.summary?.symbol_code);

    const symbolCode =
      next1?.summary?.symbol_code ??
      next6?.summary?.symbol_code ??
      next12?.summary?.symbol_code ??
      '';

    const cloudsPercent = Math.max(
      0,
      Math.min(100, Math.round(instant.cloud_area_fraction ?? 20)),
    );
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
    const dewPointC =
      typeof instant.dew_point_temperature === 'number' &&
      Number.isFinite(instant.dew_point_temperature)
        ? Number(instant.dew_point_temperature.toFixed(1))
        : undefined;
    const pressureHpa =
      typeof instant.air_pressure_at_sea_level === 'number' &&
      Number.isFinite(instant.air_pressure_at_sea_level) &&
      instant.air_pressure_at_sea_level >= 850 &&
      instant.air_pressure_at_sea_level <= 1100
        ? Number(instant.air_pressure_at_sea_level.toFixed(1))
        : undefined;
    const windFromDirectionDeg =
      typeof instant.wind_from_direction === 'number' && Number.isFinite(instant.wind_from_direction)
        ? Math.round(((instant.wind_from_direction % 360) + 360) % 360)
        : undefined;

    let precip6hTotal = 0;
    let meanPrecipMmH = 0;
    if (typeof next1?.details?.precipitation_amount === 'number') {
      meanPrecipMmH = Math.max(0, next1.details.precipitation_amount);
    } else if (typeof next6?.details?.precipitation_amount === 'number') {
      precip6hTotal = Math.max(0, next6.details.precipitation_amount);
      meanPrecipMmH = precip6hTotal / 6;
    }

    const explicitPop =
      next1?.details?.probability_of_precipitation ??
      next6?.details?.probability_of_precipitation ??
      next12?.details?.probability_of_precipitation;

    rawBlocks.push({
      timestampUtcMs,
      symbolCode,
      hasNext1,
      hasNext6,
      precip6hTotal,
      meanPrecipMmH,
      explicitPop,
      cloudsPercent,
      cloudLowPercent,
      cloudMediumPercent,
      cloudHighPercent,
      fogPercent,
      temperatureC,
      windSpeedMs,
      relativeHumidityPercent,
      dewPointC,
      pressureHpa,
      windFromDirectionDeg,
    });
  }

  rawBlocks.sort((a, b) => a.timestampUtcMs - b.timestampUtcMs);

  const buildPoint = (p: {
    timestampUtcMs: number;
    cloudsPercent: number;
    cloudLowPercent?: number;
    cloudMediumPercent?: number;
    cloudHighPercent?: number;
    fogPercent?: number;
    temperatureC: number;
    windSpeedMs: number;
    relativeHumidityPercent?: number;
    dewPointC?: number;
    pressureHpa?: number;
    windFromDirectionDeg?: number;
    precipitationMm: number;
    precipitationProbabilityPercent: number;
    symbolCode: string;
    isInterpolated: boolean;
  }): WeatherData => {
    const feelsLikeC = calculateFeelsLikeC(
      p.temperatureC,
      p.windSpeedMs,
      p.relativeHumidityPercent,
    );
    const visibilityMeters = estimateVisibilityMeters({
      fogAreaFraction: p.fogPercent,
      relativeHumidity: p.relativeHumidityPercent,
      precipitationMm: p.precipitationMm,
      symbolCode: p.symbolCode,
    });
    const { severity, precipitationType, isSevereWeather, weatherCode } = classifyMetNorwaySymbol({
      symbolCode: p.symbolCode,
      cloudsPercent: p.cloudsPercent,
      temperatureC: p.temperatureC,
      relativeHumidityPercent: p.relativeHumidityPercent,
      fogAreaFraction: p.fogPercent,
      precipitationMm: p.precipitationMm,
      precipitationProbabilityPercent: p.precipitationProbabilityPercent,
    });

    return {
      timestampUtcMs: p.timestampUtcMs,
      cloudsPercent: p.cloudsPercent,
      cloudLowPercent: p.cloudLowPercent,
      cloudMediumPercent: p.cloudMediumPercent,
      cloudHighPercent: p.cloudHighPercent,
      fogPercent: p.fogPercent,
      visibilityMeters,
      temperatureC: p.temperatureC,
      feelsLikeC,
      relativeHumidityPercent: p.relativeHumidityPercent,
      dewPointC: p.dewPointC,
      pressureHpa: p.pressureHpa,
      windSpeedMs: p.windSpeedMs,
      windFromDirectionDeg: p.windFromDirectionDeg,
      precipitationProbabilityPercent: p.precipitationProbabilityPercent,
      precipitationMm: Number(Math.max(0, p.precipitationMm).toFixed(2)),
      weatherCode,
      severity,
      precipitationType,
      isSevereWeather,
      isInterpolated: p.isInterpolated,
      hasRealWeather: true,
    };
  };

  const lerpOpt = (a: number | undefined, b: number | undefined, t: number): number | undefined =>
    typeof a === 'number' && typeof b === 'number'
      ? Math.max(0, Math.min(100, Math.round(a + (b - a) * t)))
      : a ?? b;

  const points: WeatherData[] = [];
  const SIX_HOURS_MS = 6 * 3_600_000;

  for (let i = 0; i < rawBlocks.length; i += 1) {
    const curr = rawBlocks[i];
    const prev = i > 0 ? rawBlocks[i - 1] : null;
    const next = i + 1 < rawBlocks.length ? rawBlocks[i + 1] : null;

    const isConsecutiveSixHourBlock =
      !curr.hasNext1 &&
      curr.hasNext6 &&
      next !== null &&
      next.timestampUtcMs - curr.timestampUtcMs === SIX_HOURS_MS;

    if (isConsecutiveSixHourBlock && next) {
      const prevMean =
        prev && curr.timestampUtcMs - prev.timestampUtcMs <= SIX_HOURS_MS ? prev.meanPrecipMmH : 0;
      const hourlyRates = disaggregateSixHourPrecipitation({
        total6hMm: curr.precip6hTotal,
        prevBlockMeanMmH: prevMean,
        nextBlockMeanMmH: next.meanPrecipMmH,
        cloudsStartPercent: curr.cloudsPercent,
        cloudsEndPercent: next.cloudsPercent,
      });

      const basePop = derivePrecipitationProbability({
        explicitPop: curr.explicitPop,
        precipitationMm: curr.meanPrecipMmH,
        symbolCode: curr.symbolCode,
      });

      const currSymLower = curr.symbolCode.toLowerCase();
      const currSymIsPrecip =
        currSymLower.includes('rain') ||
        currSymLower.includes('snow') ||
        currSymLower.includes('sleet') ||
        currSymLower.includes('thunder');

      for (let h = 0; h < 6; h += 1) {
        const frac = h / 6;
        const ts = curr.timestampUtcMs + h * 3_600_000;
        const hourMm = hourlyRates[h];
        const hourClouds = Math.max(
          0,
          Math.min(100, Math.round(curr.cloudsPercent + (next.cloudsPercent - curr.cloudsPercent) * frac)),
        );
        const hourTemp = Number(
          (curr.temperatureC + (next.temperatureC - curr.temperatureC) * frac).toFixed(1),
        );
        const hourWind = Number(
          Math.max(0, curr.windSpeedMs + (next.windSpeedMs - curr.windSpeedMs) * frac).toFixed(1),
        );
        const hourRh = lerpOpt(curr.relativeHumidityPercent, next.relativeHumidityPercent, frac);
        const hourDew =
          typeof curr.dewPointC === 'number' && typeof next.dewPointC === 'number'
            ? Number((curr.dewPointC + (next.dewPointC - curr.dewPointC) * frac).toFixed(1))
            : curr.dewPointC ?? next.dewPointC;
        const hourPressure =
          typeof curr.pressureHpa === 'number' && typeof next.pressureHpa === 'number'
            ? Number((curr.pressureHpa + (next.pressureHpa - curr.pressureHpa) * frac).toFixed(1))
            : curr.pressureHpa ?? next.pressureHpa;
        const hourWindDir =
          typeof curr.windFromDirectionDeg === 'number' && typeof next.windFromDirectionDeg === 'number'
            ? lerpAngleDeg(curr.windFromDirectionDeg, next.windFromDirectionDeg, frac)
            : curr.windFromDirectionDeg ?? next.windFromDirectionDeg;

        // Si este tramo de 6h tiene precipitación pero en esta hora concreta del borde es nula (<0.03 mm/h),
        // no forzar el símbolo de precipitación en el extremo seco para que la entrada/salida sea progresiva.
        const isDryEdgeOfBlock = curr.precip6hTotal > 0 && hourMm < 0.03;
        const symbolForHour = isDryEdgeOfBlock && currSymIsPrecip ? '' : curr.symbolCode;

        let hourPop = basePop;
        if (curr.precip6hTotal > 0 && curr.meanPrecipMmH > 0.01) {
          const ratio = hourMm / curr.meanPrecipMmH;
          hourPop = Math.max(
            isDryEdgeOfBlock ? 10 : 15,
            Math.min(100, Math.round(basePop * Math.min(1.15, Math.max(0.22, Math.sqrt(ratio))))),
          );
        }

        points.push(
          buildPoint({
            timestampUtcMs: ts,
            cloudsPercent: hourClouds,
            cloudLowPercent: lerpOpt(curr.cloudLowPercent, next.cloudLowPercent, frac),
            cloudMediumPercent: lerpOpt(curr.cloudMediumPercent, next.cloudMediumPercent, frac),
            cloudHighPercent: lerpOpt(curr.cloudHighPercent, next.cloudHighPercent, frac),
            fogPercent: lerpOpt(curr.fogPercent, next.fogPercent, frac),
            temperatureC: hourTemp,
            windSpeedMs: hourWind,
            relativeHumidityPercent: hourRh,
            dewPointC: hourDew,
            pressureHpa: hourPressure,
            windFromDirectionDeg: hourWindDir,
            precipitationMm: hourMm,
            precipitationProbabilityPercent: hourPop,
            symbolCode: symbolForHour,
            isInterpolated: h > 0,
          }),
        );
      }
    } else {
      const precipitationMm = Number(Math.max(0, curr.meanPrecipMmH).toFixed(2));
      const precipitationProbabilityPercent = derivePrecipitationProbability({
        explicitPop: curr.explicitPop,
        precipitationMm,
        symbolCode: curr.symbolCode,
      });

      points.push(
        buildPoint({
          timestampUtcMs: curr.timestampUtcMs,
          cloudsPercent: curr.cloudsPercent,
          cloudLowPercent: curr.cloudLowPercent,
          cloudMediumPercent: curr.cloudMediumPercent,
          cloudHighPercent: curr.cloudHighPercent,
          fogPercent: curr.fogPercent,
          temperatureC: curr.temperatureC,
          windSpeedMs: curr.windSpeedMs,
          relativeHumidityPercent: curr.relativeHumidityPercent,
          dewPointC: curr.dewPointC,
          pressureHpa: curr.pressureHpa,
          windFromDirectionDeg: curr.windFromDirectionDeg,
          precipitationMm,
          precipitationProbabilityPercent,
          symbolCode: curr.symbolCode,
          isInterpolated: false,
        }),
      );
    }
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
