/**
 * Cliente ligero de condiciones marítimas (oleaje, período, swell, temperatura del mar,
 * corriente y nivel relativo) vía Cloudflare Worker (`/api/marine`):
 * - Noruega / Atlántico Norte: MET Norway Oceanforecast 2.0 (CC BY 4.0 comercial 0 €/mes).
 * - Global: Open-Meteo Marine API (CC BY 4.0).
 * - Coordenadas redondeadas a 2 decimales (~1,1 km) por privacidad GDPR + caché local 3 h.
 */

import { Capacitor } from '@capacitor/core';
import { fetchJsonWithRetry, type FetchJsonOptions } from '@/core/network/httpClient';

const CACHE_PREFIX = 'mw_marine_v1_';
const CACHE_TTL_MS = 3 * 3_600_000;
const NO_DATA_TTL_MS = 12 * 3_600_000;

export type MarineDataStatus = 'active' | 'no_marine_data' | 'unavailable';

export interface MarineHourlyPoint {
  readonly timestampUtcMs: number;
  readonly waveHeightM?: number;
  readonly wavePeriodS?: number;
  readonly waveDirectionDeg?: number;
  readonly swellWaveHeightM?: number;
  readonly windWaveHeightM?: number;
  readonly seaSurfaceTempC?: number;
  readonly oceanCurrentMs?: number;
  readonly seaLevelM?: number;
}

export interface MarineConditionsSeries {
  readonly status: MarineDataStatus;
  readonly provider: 'met_norway_ocean' | 'open_meteo_marine' | null;
  readonly attribution: string | null;
  readonly fetchedAtUtcMs: number;
  readonly points: readonly MarineHourlyPoint[];
}

function resolveMarineEndpoint(): string {
  if (!Capacitor.isNativePlatform() && typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h.endsWith('.workers.dev') || h === 'localhost' || h === '127.0.0.1') {
      return '/api/marine';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/marine';
}

function cacheKey(lat: number, lon: number): string {
  return `${CACHE_PREFIX}${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

const memCache = new Map<string, MarineConditionsSeries>();

function isFresh(entry: MarineConditionsSeries): boolean {
  const ttl = entry.status === 'no_marine_data' ? NO_DATA_TTL_MS : CACHE_TTL_MS;
  return Date.now() - entry.fetchedAtUtcMs < ttl;
}

function loadCached(key: string): MarineConditionsSeries | null {
  const m = memCache.get(key);
  if (m && isFresh(m)) return m;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarineConditionsSeries;
    if (
      parsed &&
      typeof parsed.fetchedAtUtcMs === 'number' &&
      Array.isArray(parsed.points) &&
      (parsed.status === 'active' || parsed.status === 'no_marine_data') &&
      isFresh(parsed)
    ) {
      memCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function pruneMarineStorage(maxEntries = 20): void {
  if (typeof window === 'undefined') return;
  try {
    const entries: { key: string; ts: number }[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as MarineConditionsSeries;
        if (!isFresh(parsed)) {
          window.localStorage.removeItem(k);
        } else {
          entries.push({ key: k, ts: parsed.fetchedAtUtcMs });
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

function saveCached(key: string, data: MarineConditionsSeries): void {
  if (data.status === 'unavailable') return;
  if (memCache.size >= 24) {
    const firstKey = memCache.keys().next().value;
    if (firstKey) memCache.delete(firstKey);
  }
  memCache.set(key, data);
  if (typeof window === 'undefined') return;
  try {
    pruneMarineStorage(19);
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export async function fetchMarineConditionsSeries(
  latitude: number,
  longitude: number,
  options?: FetchJsonOptions,
): Promise<MarineConditionsSeries | null> {
  const key = cacheKey(latitude, longitude);
  const cached = loadCached(key);
  if (cached) return cached;

  const url = `${resolveMarineEndpoint()}?lat=${latitude.toFixed(2)}&lon=${longitude.toFixed(2)}`;
  try {
    const raw = await fetchJsonWithRetry<Partial<MarineConditionsSeries>>(url, {
      retries: 0,
      timeoutMs: 6_500,
      ...options,
    });
    const status: MarineDataStatus =
      raw.status === 'active' || raw.status === 'no_marine_data' ? raw.status : 'unavailable';
    const series: MarineConditionsSeries = {
      status,
      provider:
        raw.provider === 'met_norway_ocean' || raw.provider === 'open_meteo_marine'
          ? raw.provider
          : null,
      attribution: typeof raw.attribution === 'string' ? raw.attribution : null,
      fetchedAtUtcMs: Date.now(),
      points: Array.isArray(raw.points) ? raw.points : [],
    };
    saveCached(key, series);
    return series;
  } catch {
    return null;
  }
}

/** Interpola el estado marino para `targetUtcMs` y distingue mar confirmado / tierra interior / offline. */
export function lookupMarineConditionsAt(
  series: MarineConditionsSeries | null | undefined,
  targetUtcMs: number,
): {
  readonly status: 'active' | 'no_marine_data' | 'unknown';
  readonly waveHeightM?: number;
  readonly wavePeriodS?: number;
  readonly waveDirectionDeg?: number;
  readonly swellWaveHeightM?: number;
  readonly windWaveHeightM?: number;
  readonly seaSurfaceTempC?: number;
  readonly oceanCurrentMs?: number;
  readonly seaLevelM?: number;
  readonly attribution?: string | null;
} {
  if (!series || series.status === 'unavailable') {
    return { status: 'unknown' };
  }
  if (series.status === 'no_marine_data' || series.points.length === 0) {
    return { status: 'no_marine_data' };
  }
  const pts = series.points;
  const pick = (p: MarineHourlyPoint) => ({
    status: 'active' as const,
    waveHeightM: p.waveHeightM,
    wavePeriodS: p.wavePeriodS,
    waveDirectionDeg: p.waveDirectionDeg,
    swellWaveHeightM: p.swellWaveHeightM,
    windWaveHeightM: p.windWaveHeightM,
    seaSurfaceTempC: p.seaSurfaceTempC,
    oceanCurrentMs: p.oceanCurrentMs,
    seaLevelM: p.seaLevelM,
    attribution: series.attribution,
  });
  if (targetUtcMs <= pts[0].timestampUtcMs) return pick(pts[0]);
  const last = pts[pts.length - 1];
  if (targetUtcMs >= last.timestampUtcMs) return pick(last);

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
  const lerpOpt = (a?: number, b?: number, digits = 2): number | undefined => {
    if (typeof a === 'number' && typeof b === 'number') {
      const v = a + (b - a) * alpha;
      return digits === 0 ? Math.round(v) : Number(v.toFixed(digits));
    }
    return a ?? b;
  };
  return {
    status: 'active',
    waveHeightM: lerpOpt(p0.waveHeightM, p1.waveHeightM, 2),
    wavePeriodS: lerpOpt(p0.wavePeriodS, p1.wavePeriodS, 1),
    waveDirectionDeg: alpha < 0.5 ? p0.waveDirectionDeg : p1.waveDirectionDeg,
    swellWaveHeightM: lerpOpt(p0.swellWaveHeightM, p1.swellWaveHeightM, 2),
    windWaveHeightM: lerpOpt(p0.windWaveHeightM, p1.windWaveHeightM, 2),
    seaSurfaceTempC: lerpOpt(p0.seaSurfaceTempC, p1.seaSurfaceTempC, 1),
    oceanCurrentMs: lerpOpt(p0.oceanCurrentMs, p1.oceanCurrentMs, 2),
    seaLevelM: lerpOpt(p0.seaLevelM, p1.seaLevelM, 2),
    attribution: series.attribution,
  };
}
