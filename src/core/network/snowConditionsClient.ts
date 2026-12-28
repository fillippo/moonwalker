/**
 * Cliente ligero opcional de condiciones de nieve e isoterma 0 °C (Open-Meteo gratuito, sin API key).
 *
 * - Coordenadas redondeadas a 2 decimales (~1,1 km) por privacidad GDPR.
 * - Timestamps estrictamente en UTC.
 * - Cache local de 3 horas + degradación silenciosa offline (nunca bloquea ni rompe la previsión principal).
 */

import { fetchJsonWithRetry, type FetchJsonOptions } from '@/core/network/httpClient';

const OPEN_METEO_FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const CACHE_PREFIX = 'mw_snow_cond_v1_';
const CACHE_TTL_MS = 3 * 3_600_000;

export interface SnowHourlyPoint {
  readonly timestampUtcMs: number;
  readonly freezingLevelHeightM?: number;
  readonly snowDepthM?: number;
  readonly snowfallCm?: number;
  readonly rainMm?: number;
  readonly soilTemperature0cmC?: number;
}

export interface SnowConditionsSeries {
  readonly fetchedAtUtcMs: number;
  readonly elevationM?: number;
  readonly points: readonly SnowHourlyPoint[];
}

interface OpenMeteoSnowResponse {
  elevation?: number;
  hourly?: {
    time?: string[];
    freezing_level_height?: Array<number | null>;
    snow_depth?: Array<number | null>;
    snowfall?: Array<number | null>;
    rain?: Array<number | null>;
    soil_temperature_0cm?: Array<number | null>;
  };
}

function cacheKey(lat: number, lon: number): string {
  return `${CACHE_PREFIX}${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

const memCache = new Map<string, SnowConditionsSeries>();

function loadCached(key: string): SnowConditionsSeries | null {
  const m = memCache.get(key);
  if (m && Date.now() - m.fetchedAtUtcMs < CACHE_TTL_MS) return m;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SnowConditionsSeries;
    if (
      parsed &&
      typeof parsed.fetchedAtUtcMs === 'number' &&
      Array.isArray(parsed.points) &&
      Date.now() - parsed.fetchedAtUtcMs < CACHE_TTL_MS
    ) {
      memCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function pruneSnowStorage(maxEntries = 20): void {
  if (typeof window === 'undefined') return;
  try {
    const entries: { key: string; ts: number }[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<SnowConditionsSeries>;
        const ts = typeof parsed.fetchedAtUtcMs === 'number' ? parsed.fetchedAtUtcMs : 0;
        if (Date.now() - ts >= CACHE_TTL_MS) {
          window.localStorage.removeItem(k);
        } else {
          entries.push({ key: k, ts });
        }
      } catch {
        window.localStorage.removeItem(k);
      }
    }
    if (entries.length > maxEntries) {
      entries.sort((a, b) => a.ts - b.ts);
      for (const e of entries.slice(0, entries.length - maxEntries)) {
        window.localStorage.removeItem(e.key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function saveCached(key: string, data: SnowConditionsSeries): void {
  if (memCache.size >= 24) {
    const firstKey = memCache.keys().next().value;
    if (firstKey) memCache.delete(firstKey);
  }
  memCache.set(key, data);
  if (typeof window === 'undefined') return;
  try {
    pruneSnowStorage(19);
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export async function fetchSnowConditionsSeries(
  latitude: number,
  longitude: number,
  options?: FetchJsonOptions,
): Promise<SnowConditionsSeries | null> {
  const key = cacheKey(latitude, longitude);
  const cached = loadCached(key);
  if (cached) return cached;

  const params = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    hourly: 'freezing_level_height,snow_depth,snowfall,rain,soil_temperature_0cm',
    models: 'best_match',
    forecast_days: '7',
    past_days: '1',
    timezone: 'UTC',
  });
  const url = `${OPEN_METEO_FORECAST_BASE}?${params.toString()}`;
  try {
    const raw = await fetchJsonWithRetry<OpenMeteoSnowResponse>(url, {
      retries: 0,
      timeoutMs: 5_500,
      ...options,
    });
    const times = raw.hourly?.time ?? [];
    const fl = raw.hourly?.freezing_level_height ?? [];
    const sd = raw.hourly?.snow_depth ?? [];
    const sf = raw.hourly?.snowfall ?? [];
    const rn = raw.hourly?.rain ?? [];
    const st = raw.hourly?.soil_temperature_0cm ?? [];
    const points: SnowHourlyPoint[] = [];
    for (let i = 0; i < times.length; i += 1) {
      const iso = times[i].endsWith('Z') ? times[i] : `${times[i]}Z`;
      const ts = Date.parse(iso);
      if (!Number.isFinite(ts)) continue;
      points.push({
        timestampUtcMs: ts,
        ...(typeof fl[i] === 'number' && Number.isFinite(fl[i]!) ? { freezingLevelHeightM: Math.round(fl[i]!) } : {}),
        ...(typeof sd[i] === 'number' && Number.isFinite(sd[i]!) ? { snowDepthM: Number(sd[i]!.toFixed(2)) } : {}),
        ...(typeof sf[i] === 'number' && Number.isFinite(sf[i]!) ? { snowfallCm: Number(sf[i]!.toFixed(2)) } : {}),
        ...(typeof rn[i] === 'number' && Number.isFinite(rn[i]!) ? { rainMm: Number(rn[i]!.toFixed(2)) } : {}),
        ...(typeof st[i] === 'number' && Number.isFinite(st[i]!) ? { soilTemperature0cmC: Number(st[i]!.toFixed(1)) } : {}),
      });
    }
    if (points.length === 0) return null;
    const series: SnowConditionsSeries = {
      fetchedAtUtcMs: Date.now(),
      ...(typeof raw.elevation === 'number' && Number.isFinite(raw.elevation)
        ? { elevationM: Math.round(raw.elevation) }
        : {}),
      points,
    };
    saveCached(key, series);
    return series;
  } catch {
    return null;
  }
}

/**
 * Interpola linealmente `freezingLevelHeightM`, `snowDepthM` y `soilTemperature0cmC` para un instante UTC,
 * y calcula acumulados 24 h de nieve fresca, variación de espesor y alerta de lluvia sobre nieve.
 */
export function lookupSnowConditionsAt(
  series: SnowConditionsSeries | null | undefined,
  targetUtcMs: number,
): {
  readonly freezingLevelHeightM?: number;
  readonly snowDepthM?: number;
  readonly soilTemperature0cmC?: number;
  readonly modelElevationM?: number;
  readonly snowfall24hCm?: number;
  readonly snowDepthDelta24hCm?: number;
  readonly rainOnSnowRisk?: boolean;
} {
  if (!series || series.points.length === 0) return {};
  const pts = series.points;

  const computeStats = (curDepthM?: number) => {
    const start24h = targetUtcMs - 24 * 3_600_000;
    const start12h = targetUtcMs - 12 * 3_600_000;
    let snowfall24h = 0;
    let hasSnowfall = false;
    let rain12h = 0;
    let depth24hAgo: number | undefined;
    let bestDiff24h = Infinity;

    for (const p of pts) {
      if (p.timestampUtcMs >= start24h && p.timestampUtcMs <= targetUtcMs) {
        if (typeof p.snowfallCm === 'number' && Number.isFinite(p.snowfallCm)) {
          snowfall24h += Math.max(0, p.snowfallCm);
          hasSnowfall = true;
        }
      }
      if (p.timestampUtcMs >= start12h && p.timestampUtcMs <= targetUtcMs) {
        if (typeof p.rainMm === 'number' && Number.isFinite(p.rainMm)) {
          rain12h += Math.max(0, p.rainMm);
        }
      }
      if (typeof p.snowDepthM === 'number' && Number.isFinite(p.snowDepthM)) {
        const diff = Math.abs(p.timestampUtcMs - start24h);
        if (diff <= 3 * 3_600_000 && diff < bestDiff24h) {
          bestDiff24h = diff;
          depth24hAgo = p.snowDepthM;
        }
      }
    }

    const snowfall24hCm = hasSnowfall ? Number(snowfall24h.toFixed(1)) : undefined;
    const snowDepthDelta24hCm =
      typeof curDepthM === 'number' && typeof depth24hAgo === 'number'
        ? Math.round((curDepthM - depth24hAgo) * 100)
        : undefined;
    const rainOnSnowRisk =
      typeof curDepthM === 'number' && curDepthM >= 0.05 && rain12h >= 0.5 ? true : undefined;

    return {
      ...(snowfall24hCm !== undefined ? { snowfall24hCm } : {}),
      ...(snowDepthDelta24hCm !== undefined ? { snowDepthDelta24hCm } : {}),
      ...(rainOnSnowRisk ? { rainOnSnowRisk } : {}),
    };
  };

  if (targetUtcMs <= pts[0].timestampUtcMs) {
    return {
      freezingLevelHeightM: pts[0].freezingLevelHeightM,
      snowDepthM: pts[0].snowDepthM,
      soilTemperature0cmC: pts[0].soilTemperature0cmC,
      modelElevationM: series.elevationM,
      ...computeStats(pts[0].snowDepthM),
    };
  }
  const last = pts[pts.length - 1];
  if (targetUtcMs >= last.timestampUtcMs) {
    return {
      freezingLevelHeightM: last.freezingLevelHeightM,
      snowDepthM: last.snowDepthM,
      soilTemperature0cmC: last.soilTemperature0cmC,
      modelElevationM: series.elevationM,
      ...computeStats(last.snowDepthM),
    };
  }

  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].timestampUtcMs <= targetUtcMs) lo = mid;
    else hi = mid;
  }
  const p0 = pts[lo];
  const p1 = pts[hi];
  const alpha = (targetUtcMs - p0.timestampUtcMs) / Math.max(1, p1.timestampUtcMs - p0.timestampUtcMs);
  const lerpOpt = (a?: number, b?: number, digits = 0): number | undefined => {
    if (typeof a === 'number' && typeof b === 'number') {
      const v = a + (b - a) * alpha;
      return digits === 0 ? Math.round(v) : Number(v.toFixed(digits));
    }
    return a ?? b;
  };
  const snowDepthM = lerpOpt(p0.snowDepthM, p1.snowDepthM, 2);
  return {
    freezingLevelHeightM: lerpOpt(p0.freezingLevelHeightM, p1.freezingLevelHeightM, 0),
    snowDepthM,
    soilTemperature0cmC: lerpOpt(p0.soilTemperature0cmC, p1.soilTemperature0cmC, 1),
    modelElevationM: series.elevationM,
    ...computeStats(snowDepthM),
  };
}
