/**
 * Cliente Open-Meteo (Meteorología horaria 7-8 días + Geocoding) — 100% gratis, sin API key.
 *
 * Privacidad / GDPR:
 * - Las coordenadas enviadas al servicio meteorológico siempre se redondean a 2 decimales (~1.1 km).
 * - Todas las marcas de tiempo se solicitan y procesan estrictamente en UTC (`timezone=UTC`).
 */

import { DefaultPresetLocations } from '@/core/constants/appConstants';
import { WeatherServiceFailure } from '@/core/errors/failures';
import { getActiveLanguage } from '@/core/i18n/activeLanguage';
import { fetchJsonWithRetry, type FetchJsonOptions } from '@/core/network/httpClient';
import { resolvePrecipitationPhase } from '@/core/utils/precipitationPhysics';
import type { PrecipitationType, SavedLocation, WeatherData, WeatherSeverity } from '@/domain/models';

const OPEN_METEO_FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';

interface OpenMeteoHourlyResponse {
  hourly?: {
    time: string[];
    cloud_cover?: (number | null)[];
    visibility?: (number | null)[];
    temperature_2m?: (number | null)[];
    wind_speed_10m?: (number | null)[];
    precipitation_probability?: (number | null)[];
    precipitation?: (number | null)[];
    weather_code?: (number | null)[];
  };
}

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    admin1?: string;
    country_code?: string;
    latitude: number;
    longitude: number;
    elevation?: number;
    timezone?: string;
  }>;
}

/**
 * Clasifica los códigos meteorológicos WMO estándar de Open-Meteo en severidad
 * y detecta clima severo (tormentas, nieve intensa, lluvia helada o chubascos violentos).
 */
export function classifyWmoWeatherCode(
  code: number,
  cloudsPercent: number,
  temperatureC = 10,
): { severity: WeatherSeverity; precipitationType: PrecipitationType; isSevereWeather: boolean } {
  const phase = resolvePrecipitationPhase({
    temperatureC,
    wmoCode: code,
    precipitationMm: code >= 51 ? 0.5 : 0,
    precipitationProbabilityPercent: code >= 51 ? 60 : 0,
  });

  // Tormentas eléctricas (95, 96, 99)
  if (code >= 95) {
    return {
      severity: 'storm',
      precipitationType: phase.precipitationType === 'none' ? 'rain' : phase.precipitationType,
      isSevereWeather: true,
    };
  }
  // Nieve intensa o ventisca (75, 86)
  if (code === 75 || code === 86) {
    return {
      severity: phase.precipitationType === 'sleet' ? 'sleet' : 'snow',
      precipitationType: phase.precipitationType === 'sleet' ? 'sleet' : 'snow',
      isSevereWeather: true,
    };
  }
  // Nieve ligera/moderada (71-77, 85)
  if ((code >= 71 && code <= 77) || code === 85) {
    const isSleet = phase.precipitationType === 'sleet';
    return {
      severity: isSleet ? 'sleet' : 'snow',
      precipitationType: isSleet ? 'sleet' : 'snow',
      isSevereWeather: false,
    };
  }
  // Aguanieve (68, 69)
  if (code === 68 || code === 69) {
    return {
      severity: phase.precipitationType === 'snow' ? 'snow' : 'sleet',
      precipitationType: phase.precipitationType === 'snow' ? 'snow' : 'sleet',
      isSevereWeather: code === 69,
    };
  }
  // Lluvia helada / llovizna helada (56, 57, 66, 67) -> alto riesgo de hielo negro
  if (code === 56 || code === 57 || code === 66 || code === 67) {
    return {
      severity: 'sleet',
      precipitationType: 'freezing_rain',
      isSevereWeather: true,
    };
  }
  // Lluvia intensa o chubascos violentos (65, 82)
  if (code === 65 || code === 82) {
    const pt = phase.precipitationType === 'none' ? 'rain' : phase.precipitationType;
    const sev: WeatherSeverity = pt === 'snow' ? 'snow' : pt === 'sleet' || pt === 'freezing_rain' ? 'sleet' : 'rain';
    return { severity: sev, precipitationType: pt, isSevereWeather: true };
  }
  // Llovizna o lluvia ligera/moderada (51-64, 80-81)
  if ((code >= 51 && code <= 64) || code === 80 || code === 81) {
    const pt = phase.precipitationType === 'none' ? 'rain' : phase.precipitationType;
    const sev: WeatherSeverity = pt === 'snow' ? 'snow' : pt === 'sleet' || pt === 'freezing_rain' ? 'sleet' : 'rain';
    return { severity: sev, precipitationType: pt, isSevereWeather: pt === 'freezing_rain' };
  }
  // Niebla (45, 48)
  if (code === 45 || code === 48) {
    return { severity: 'fog', precipitationType: 'none', isSevereWeather: false };
  }
  // Cielo cubierto / parcialmente nublado / despejado (0-3)
  if (code === 3 || cloudsPercent >= 75) {
    return { severity: 'overcast', precipitationType: 'none', isSevereWeather: false };
  }
  if (code === 2 || cloudsPercent >= 30) {
    return { severity: 'partly_cloudy', precipitationType: 'none', isSevereWeather: false };
  }
  return { severity: 'clear', precipitationType: 'none', isSevereWeather: false };
}

/** Parsea cadenas ISO UTC sin sufijo "Z" devueltas por Open-Meteo (`YYYY-MM-DDTHH:mm`) */
function parseOpenMeteoUtcTime(isoWithoutZ: string): number {
  const normalized = isoWithoutZ.endsWith('Z') ? isoWithoutZ : `${isoWithoutZ}:00Z`;
  // Si ya incluía segundos (`YYYY-MM-DDTHH:mm:ss`), evitar doble `:00`
  const fixed =
    isoWithoutZ.length === 19 && !isoWithoutZ.endsWith('Z')
      ? `${isoWithoutZ}Z`
      : normalized;
  return Date.parse(fixed);
}

/**
 * Consulta la previsión horaria de 8 días en UTC para coordenadas redondeadas a 2 decimales.
 */
export async function fetchOpenMeteoHourlyForecast(
  latitude: number,
  longitude: number,
  options?: FetchJsonOptions,
): Promise<WeatherData[]> {
  // Privacidad: redondear a 2 decimales (~1.1 km) antes de salir del dispositivo
  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    hourly:
      'cloud_cover,visibility,temperature_2m,wind_speed_10m,precipitation_probability,precipitation,weather_code',
    wind_speed_unit: 'ms',
    timezone: 'UTC',
    forecast_days: '8',
  });

  const url = `${OPEN_METEO_FORECAST_BASE}?${params.toString()}`;
  const raw = await fetchJsonWithRetry<OpenMeteoHourlyResponse>(url, options);

  const hourly = raw.hourly;
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) {
    throw new WeatherServiceFailure('Open-Meteo devolvió una respuesta horaria vacía.');
  }

  const points: WeatherData[] = [];

  for (let i = 0; i < hourly.time.length; i += 1) {
    const timestampUtcMs = parseOpenMeteoUtcTime(hourly.time[i]);
    if (Number.isNaN(timestampUtcMs)) continue;

    const cloudsPercent = Math.max(0, Math.min(100, Math.round(hourly.cloud_cover?.[i] ?? 20)));
    const visibilityMeters = Math.max(0, Math.round(hourly.visibility?.[i] ?? 12_000));
    const temperatureC = Number((hourly.temperature_2m?.[i] ?? 10).toFixed(1));
    const windSpeedMs = Number(Math.max(0, hourly.wind_speed_10m?.[i] ?? 0).toFixed(1));
    const precipitationProbabilityPercent = Math.max(
      0,
      Math.min(100, Math.round(hourly.precipitation_probability?.[i] ?? 0)),
    );
    const precipitationMm = Number(Math.max(0, hourly.precipitation?.[i] ?? 0).toFixed(2));
    const weatherCode = hourly.weather_code?.[i] ?? (cloudsPercent < 25 ? 0 : 2);
    const {
      severity: rawSeverity,
      precipitationType: rawPrecipType,
      isSevereWeather,
    } = classifyWmoWeatherCode(
      weatherCode,
      cloudsPercent,
      temperatureC,
    );
    const refined = resolvePrecipitationPhase({
      temperatureC,
      wmoCode: weatherCode,
      precipitationMm,
      precipitationProbabilityPercent,
      severity: rawSeverity,
    });
    const precipitationType: PrecipitationType =
      rawPrecipType !== 'none' ? rawPrecipType : refined.precipitationType;
    const severity: WeatherSeverity =
      rawSeverity === 'storm'
        ? 'storm'
        : precipitationType === 'snow' && (precipitationMm >= 0.08 || precipitationProbabilityPercent >= 45)
          ? 'snow'
          : (precipitationType === 'sleet' || precipitationType === 'freezing_rain') &&
              (precipitationMm >= 0.08 || precipitationProbabilityPercent >= 45)
            ? 'sleet'
            : rawSeverity;

    points.push({
      timestampUtcMs,
      cloudsPercent,
      visibilityMeters,
      temperatureC,
      windSpeedMs,
      precipitationProbabilityPercent,
      precipitationMm,
      weatherCode,
      severity,
      precipitationType,
      isSevereWeather,
      isInterpolated: false,
    });
  }

  return points.sort((a, b) => a.timestampUtcMs - b.timestampUtcMs);
}

/** Catálogo local de respaldo para búsqueda offline en montaña */
const OFFLINE_CURATED_LOCATIONS: readonly SavedLocation[] = [
  ...DefaultPresetLocations,
  {
    id: 'montserrat',
    name: 'Muntanya de Montserrat',
    region: 'Bages / Anoia, ES',
    latitude: 41.5933,
    longitude: 1.8378,
    elevationMeters: 725,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'pedraforca',
    name: 'Pedraforca · Saldes',
    region: 'Berguedà, ES',
    latitude: 42.2397,
    longitude: 1.7031,
    elevationMeters: 1620,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'collserola',
    name: 'Serra de Collserola',
    region: 'Barcelona, ES',
    latitude: 41.4225,
    longitude: 2.1189,
    elevationMeters: 440,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'guadarrama',
    name: 'Sierra de Guadarrama',
    region: 'Madrid / Segovia, ES',
    latitude: 40.7833,
    longitude: -3.9667,
    elevationMeters: 1850,
    timeZone: 'Europe/Madrid',
  },
  {
    id: 'teide',
    name: 'Parque Nacional del Teide',
    region: 'Tenerife, ES',
    latitude: 28.2723,
    longitude: -16.6425,
    elevationMeters: 2350,
    timeZone: 'Atlantic/Canary',
  },
];

/**
 * Busca ubicaciones por nombre mediante Open-Meteo Geocoding API con fallback local offline.
 */
export async function searchLocationsByName(
  query: string,
  options?: FetchJsonOptions,
): Promise<SavedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [...OFFLINE_CURATED_LOCATIONS];
  }

  const normalized = trimmed.toLowerCase();
  const localMatches = OFFLINE_CURATED_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(normalized) ||
      loc.region.toLowerCase().includes(normalized),
  );

  try {
    const params = new URLSearchParams({
      name: trimmed,
      count: '8',
      language: getActiveLanguage(),
      format: 'json',
    });
    const url = `${OPEN_METEO_GEOCODING_BASE}?${params.toString()}`;
    const raw = await fetchJsonWithRetry<OpenMeteoGeocodingResponse>(url, {
      retries: 1,
      timeoutMs: 6_000,
      ...options,
    });

    const remoteLocations: SavedLocation[] = (raw.results ?? []).map((item) => ({
      id: `om_${item.id}`,
      name: item.name,
      region: [item.admin1, item.country_code].filter(Boolean).join(', '),
      latitude: Number(item.latitude.toFixed(4)),
      longitude: Number(item.longitude.toFixed(4)),
      elevationMeters: item.elevation !== undefined ? Math.round(item.elevation) : undefined,
      timeZone: typeof item.timezone === 'string' && item.timezone.length > 0 ? item.timezone : undefined,
    }));

    // Combinar coincidencias locales curadas primero si no están duplicadas cerca
    const merged: SavedLocation[] = [...localMatches];
    for (const remote of remoteLocations) {
      const duplicate = merged.some(
        (existing) =>
          Math.abs(existing.latitude - remote.latitude) < 0.04 &&
          Math.abs(existing.longitude - remote.longitude) < 0.04,
      );
      if (!duplicate) merged.push(remote);
    }
    return merged;
  } catch {
    // Offline: devolver coincidencias locales sin bloquear la app
    return localMatches;
  }
}

/**
 * Resuelve la zona horaria IANA exacta (ej. "Asia/Yakutsk") para cualquier coordenada
 * guardada sin `timeZone` mediante Open-Meteo `timezone=auto` (ligero y sin API key).
 */
export async function fetchTimeZoneForCoords(
  latitude: number,
  longitude: number,
  options?: FetchJsonOptions,
): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      latitude: latitude.toFixed(2),
      longitude: longitude.toFixed(2),
      timezone: 'auto',
      forecast_days: '1',
      current: 'temperature_2m',
    });
    const url = `${OPEN_METEO_FORECAST_BASE}?${params.toString()}`;
    const raw = await fetchJsonWithRetry<{ timezone?: string }>(url, {
      retries: 0,
      timeoutMs: 5_000,
      ...options,
    });
    return typeof raw.timezone === 'string' && raw.timezone.length > 0 ? raw.timezone : null;
  } catch {
    return null;
  }
}

export interface ReverseGeocodedPlace {
  readonly name: string;
  readonly region: string;
  readonly countryCode?: string;
}

function resolveReverseGeoApiBase(): string {
  if (typeof window !== 'undefined' && window.location?.hostname?.endsWith('.workers.dev')) {
    return '/api/reverse-geo';
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/reverse-geo';
}

/**
 * Geocodificación inversa gratuita en el idioma del usuario (coordenadas -> localidad comprensible).
 * 1) Intenta el borde de Cloudflare (`/api/reverse-geo`, cacheado 30 días, 2 decimales GDPR)
 * 2) Respaldo directo a BigDataCloud (gratis, sin API key y localizado) por si el borde aún no responde.
 */
export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number,
  lang?: string,
  options?: FetchJsonOptions,
): Promise<ReverseGeocodedPlace | null> {
  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);
  const activeLang = (lang || getActiveLanguage() || 'es').slice(0, 2).toLowerCase();

  try {
    const workerUrl = `${resolveReverseGeoApiBase()}?lat=${lat}&lon=${lon}&lang=${encodeURIComponent(activeLang)}`;
    const raw = await fetchJsonWithRetry<{
      name?: string;
      region?: string;
      countryCode?: string;
    }>(workerUrl, {
      retries: 0,
      timeoutMs: 3_500,
      ...options,
    });
    if (typeof raw.name === 'string' && raw.name.trim().length >= 2) {
      return {
        name: raw.name.trim(),
        region: typeof raw.region === 'string' ? raw.region.trim() : '',
        countryCode: typeof raw.countryCode === 'string' ? raw.countryCode.trim() : undefined,
      };
    }
  } catch {
    // continuar al respaldo directo
  }

  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${encodeURIComponent(activeLang)}`;
    const raw = await fetchJsonWithRetry<{
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
    }>(bdcUrl, {
      retries: 0,
      timeoutMs: 4_000,
      ...options,
    });
    const primary = (raw.city || raw.locality || raw.principalSubdivision || '').trim();
    if (primary.length >= 2) {
      const sub =
        raw.principalSubdivision && raw.principalSubdivision.trim() !== primary
          ? raw.principalSubdivision.trim()
          : '';
      const cc = (raw.countryCode || '').trim().toUpperCase();
      const region = [sub, cc || (raw.countryName || '').trim()].filter(Boolean).join(', ');
      return {
        name: primary.slice(0, 64),
        region: region.slice(0, 80),
        countryCode: cc || undefined,
      };
    }
  } catch {
    // offline o sin cobertura -> fallback limpio
  }

  return null;
}
