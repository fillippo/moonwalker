/**
 * Cliente ligero para `/api/aurora` (NOAA SWPC recortado en Cloudflare Worker).
 * Cachea en local 20 min y degrada silenciosamente en modo offline.
 */

export interface AuroraSnapshot {
  readonly kpIndex: number | null;
  readonly auroraProbPct: number | null;
  readonly obsTime: string | null;
  readonly source: 'noaa_swpc' | 'unavailable';
}

const CLIENT_CACHE_TTL_MS = 20 * 60_000;
const memoryCache = new Map<string, { ts: number; data: AuroraSnapshot }>();

function resolveAuroraEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if ((protocol === 'https:' || protocol === 'http:') && hostname.endsWith('.workers.dev')) {
      return '/api/aurora';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/aurora';
}

export async function fetchAuroraSnapshot(
  lat: number,
  lon: number,
): Promise<AuroraSnapshot> {
  const key = `${Math.round(lat)}_${Math.round(lon)}`;
  const cached = memoryCache.get(key);
  if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) {
    return cached.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `${resolveAuroraEndpoint()}?lat=${lat.toFixed(1)}&lon=${lon.toFixed(1)}`,
      { method: 'GET', headers: { Accept: 'application/json' }, signal: controller.signal },
    );
    if (!res.ok) {
      return { kpIndex: null, auroraProbPct: null, obsTime: null, source: 'unavailable' };
    }
    const data = (await res.json()) as Partial<AuroraSnapshot>;
    const snap: AuroraSnapshot = {
      kpIndex: typeof data.kpIndex === 'number' && Number.isFinite(data.kpIndex) ? data.kpIndex : null,
      auroraProbPct:
        typeof data.auroraProbPct === 'number' && Number.isFinite(data.auroraProbPct)
          ? data.auroraProbPct
          : null,
      obsTime: typeof data.obsTime === 'string' ? data.obsTime : null,
      source: data.source === 'noaa_swpc' ? 'noaa_swpc' : 'unavailable',
    };
    if (snap.source === 'noaa_swpc') {
      memoryCache.set(key, { ts: Date.now(), data: snap });
    }
    return snap;
  } catch {
    return { kpIndex: null, auroraProbPct: null, obsTime: null, source: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}
