/**
 * Cliente ligero para `/api/avalanche` (boletines oficiales regionales de aludes, 0 €/mes).
 * - Coordenadas redondeadas a 2 decimales (~1,1 km) por privacidad GDPR.
 * - Cache local de 3 horas + degradación silenciosa offline (nunca bloquea la app).
 */

export type AvalancheDangerLevel = 1 | 2 | 3 | 4 | 5;

export interface AvalancheBulletinSnapshot {
  readonly status: 'active' | 'link_only' | 'no_coverage' | 'unavailable';
  readonly provider: string | null;
  readonly attribution: string | null;
  readonly dangerLevel: AvalancheDangerLevel | null;
  readonly regionalMaxLevel?: AvalancheDangerLevel | null;
  readonly regionName: string | null;
  readonly summary: string | null;
  readonly validFrom: string | null;
  readonly validTo: string | null;
  readonly sourceUrl: string;
}

const CLIENT_CACHE_TTL_MS = 3 * 3_600_000;
const CACHE_PREFIX = 'mw_avy_v1_';
const memoryCache = new Map<string, { ts: number; data: AvalancheBulletinSnapshot }>();

function resolveAvalancheEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if ((protocol === 'https:' || protocol === 'http:') && hostname.endsWith('.workers.dev')) {
      return '/api/avalanche';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/avalanche';
}

function cacheKey(lat: number, lon: number, lang: string): string {
  return `${CACHE_PREFIX}${lat.toFixed(2)}_${lon.toFixed(2)}_${lang.slice(0, 2).toLowerCase()}`;
}

function loadCached(key: string): AvalancheBulletinSnapshot | null {
  const m = memoryCache.get(key);
  if (m && Date.now() - m.ts < CLIENT_CACHE_TTL_MS) return m.data;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: AvalancheBulletinSnapshot };
    if (parsed && typeof parsed.ts === 'number' && parsed.data && Date.now() - parsed.ts < CLIENT_CACHE_TTL_MS) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveCached(key: string, data: AvalancheBulletinSnapshot): void {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
}

export async function fetchAvalancheBulletin(
  lat: number,
  lon: number,
  lang: string,
): Promise<AvalancheBulletinSnapshot> {
  const key = cacheKey(lat, lon, lang);
  const cached = loadCached(key);
  if (cached) return cached;

  const fallback: AvalancheBulletinSnapshot = {
    status: 'unavailable',
    provider: null,
    attribution: null,
    dangerLevel: null,
    regionName: null,
    summary: null,
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://www.avalanches.org/',
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `${resolveAvalancheEndpoint()}?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&lang=${encodeURIComponent(lang.slice(0, 2))}`,
      { method: 'GET', headers: { Accept: 'application/json' }, signal: controller.signal },
    );
    if (!res.ok) return fallback;
    const raw = (await res.json()) as Partial<AvalancheBulletinSnapshot>;
    const validDl = (v: unknown): AvalancheDangerLevel | null =>
      typeof v === 'number' && v >= 1 && v <= 5 ? (Math.round(v) as AvalancheDangerLevel) : null;
    const snap: AvalancheBulletinSnapshot = {
      status:
        raw.status === 'active' || raw.status === 'link_only' || raw.status === 'no_coverage'
          ? raw.status
          : 'unavailable',
      provider: typeof raw.provider === 'string' ? raw.provider : null,
      attribution: typeof raw.attribution === 'string' ? raw.attribution : null,
      dangerLevel: validDl(raw.dangerLevel),
      regionalMaxLevel: validDl(raw.regionalMaxLevel),
      regionName: typeof raw.regionName === 'string' ? raw.regionName : null,
      summary: typeof raw.summary === 'string' ? raw.summary : null,
      validFrom: typeof raw.validFrom === 'string' ? raw.validFrom : null,
      validTo: typeof raw.validTo === 'string' ? raw.validTo : null,
      sourceUrl:
        typeof raw.sourceUrl === 'string' && raw.sourceUrl.startsWith('https://')
          ? raw.sourceUrl
          : 'https://www.avalanches.org/',
    };
    if (snap.status !== 'unavailable') {
      saveCached(key, snap);
    }
    return snap;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
