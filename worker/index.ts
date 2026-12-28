/**
 * Cloudflare Worker de MoonWalker:
 * - Proxy perimetral con caché para MET Norway Locationforecast 2.0 (CC BY 4.0 · uso comercial 0 €/mes)
 * - Inyecta el User-Agent obligatorio de MET Norway y redondea coordenadas a 2 decimales (~1,1 km)
 * - Sirve los assets estáticos de la PWA en cualquier otra ruta
 */

import * as Astronomy from 'astronomy-engine';

interface FetcherBinding {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface Env {
  ASSETS: FetcherBinding;
  /** Binding opcional de Cloudflare D1 (`moonwalker-sync`) para sincronización de preferencias Pro */
  SYNC_DB?: D1DatabaseLike;
  /** API key gratuita opcional de AEMET OpenData para boletín nivológico de Pirineos (secret) */
  AEMET_API_KEY?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

const MET_NORWAY_BASE = 'https://api.met.no/weatherapi/locationforecast/2.0/complete';
const OPEN_TOPO_DATA_BASE = 'https://api.opentopodata.org/v1/aster30m';
const MET_NORWAY_USER_AGENT =
  'MoonWalker/1.2 (+https://moonwalker.alvarvaillo.workers.dev; alvarvaillo@gmail.com)';

const MIN_CACHE_SECONDS = 1800; // 30 min
const DEFAULT_CACHE_SECONDS = 3600; // 1 hora
const MAX_CACHE_SECONDS = 21600; // 6 horas
const HORIZON_CACHE_SECONDS = 2592000; // 30 días (el relieve no cambia)

const CORS_ALLOWED_ORIGINS = new Set<string>([
  'https://moonwalker.alvarvaillo.workers.dev',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
  'http://127.0.0.1',
]);

function isAllowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  if (CORS_ALLOWED_ORIGINS.has(origin)) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  return null;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const SYNC_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
  'Access-Control-Max-Age': '86400',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function applyResponseSecurityHeaders(
  response: Response,
  request: Request,
  isSync: boolean,
): Response {
  const headers = new Headers(response.headers);
  const allowedOrigin = isAllowedOrigin(request.headers.get('Origin'));
  headers.delete('Access-Control-Allow-Origin');
  if (allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.append('Vary', 'Origin');
  }
  const base = isSync ? SYNC_CORS_HEADERS : CORS_HEADERS;
  for (const [k, v] of Object.entries(base)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function parseFiniteParam(params: URLSearchParams, key: string): number | null {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

async function fetchWithTimeout(
  input: string | URL,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readTextWithLimit(
  response: Response | Request,
  maxBytes: number,
): Promise<{ text: string; truncated: boolean }> {
  const body = response.body;
  if (!body) return { text: '', truncated: false };
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (total + value.byteLength > maxBytes) {
        const remaining = maxBytes - total;
        if (remaining > 0) chunks.push(value.subarray(0, remaining));
        total = maxBytes;
        truncated = true;
        await reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return { text: new TextDecoder('utf-8', { fatal: false }).decode(merged), truncated };
}

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function computeCacheMaxAgeSeconds(expiresHeader: string | null): number {
  if (!expiresHeader) return DEFAULT_CACHE_SECONDS;
  const expMs = Date.parse(expiresHeader);
  if (!Number.isFinite(expMs)) return DEFAULT_CACHE_SECONDS;
  const deltaSec = Math.floor((expMs - Date.now()) / 1000);
  if (deltaSec <= 0) return MIN_CACHE_SECONDS;
  return Math.max(MIN_CACHE_SECONDS, Math.min(MAX_CACHE_SECONDS, deltaSec));
}

async function handleWeatherProxy(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = parseFiniteParam(url.searchParams, 'lat');
  const rawLon = parseFiniteParam(url.searchParams, 'lon');

  if (
    rawLat === null ||
    rawLon === null ||
    rawLat < -90 ||
    rawLat > 90 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  // Privacidad GDPR + máxima tasa de aciertos en caché: redondeo estricto a 2 decimales (~1.1 km)
  const lat = rawLat.toFixed(2);
  const lon = rawLon.toFixed(2);
  const upstreamUrl = `${MET_NORWAY_BASE}?lat=${lat}&lon=${lon}`;

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(`https://moonwalker-cache.internal/api/weather?lat=${lat}&lon=${lon}`, {
    method: 'GET',
  });

  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-MoonWalker-Cache', 'HIT');
    for (const [k, v] of Object.entries(CORS_HEADERS)) {
      hitHeaders.set(k, v);
    }
    return new Response(cached.body, {
      status: cached.status,
      headers: hitHeaders,
    });
  }

  try {
    const upstream = await fetchWithTimeout(
      upstreamUrl,
      {
        method: 'GET',
        headers: {
          'User-Agent': MET_NORWAY_USER_AGENT,
          Accept: 'application/json',
        },
      },
      8000,
    );

    if (!upstream.ok) {
      console.error(
        JSON.stringify({
          event: 'met_norway_upstream_error',
          status: upstream.status,
          lat,
          lon,
        }),
      );
      return jsonError(502, `MET Norway upstream HTTP ${upstream.status}`);
    }

    const maxAgeSec = computeCacheMaxAgeSeconds(upstream.headers.get('Expires'));
    const responseHeaders = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${maxAgeSec}`,
      'X-Weather-Provider': 'MET-Norway-Locationforecast-2.0',
      'X-Weather-Attribution': 'Data from MET Norway (CC BY 4.0)',
      'X-MoonWalker-Cache': 'MISS',
      ...CORS_HEADERS,
    });

    const expires = upstream.headers.get('Expires');
    if (expires) responseHeaders.set('Expires', expires);
    const lastMod = upstream.headers.get('Last-Modified');
    if (lastMod) responseHeaders.set('Last-Modified', lastMod);

    const response = new Response(upstream.body, {
      status: 200,
      headers: responseHeaders,
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'met_norway_fetch_exception',
        lat,
        lon,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return jsonError(502, 'Failed to reach MET Norway weather API');
  }
}

function offsetCoord(latDeg: number, lonDeg: number, azimuthDeg: number, distMeters: number): [number, number] {
  const R = 6_371_000;
  const latRad = (latDeg * Math.PI) / 180;
  const azRad = (azimuthDeg * Math.PI) / 180;
  const dLat = (distMeters * Math.cos(azRad)) / R;
  const dLon = (distMeters * Math.sin(azRad)) / (R * Math.max(0.1, Math.cos(latRad)));
  const outLat = Math.max(-85, Math.min(85, latDeg + (dLat * 180) / Math.PI));
  let outLon = lonDeg + (dLon * 180) / Math.PI;
  if (outLon > 180) outLon -= 360;
  if (outLon < -180) outLon += 360;
  return [Number(outLat.toFixed(4)), Number(outLon.toFixed(4))];
}

/**
 * Calcula un perfil real de horizonte en 16 direcciones (cada 22.5°) usando ASTER 30m DEM
 * en 3 anillos (650m, 2.2km y 5.5km) y lo cachea 30 días en el borde de Cloudflare.
 */
async function handleHorizonProxy(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = Number(url.searchParams.get('lat'));
  const rawLon = Number(url.searchParams.get('lon'));
  if (
    !Number.isFinite(rawLat) ||
    !Number.isFinite(rawLon) ||
    rawLat < -85 ||
    rawLat > 85 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const latNum = Number(rawLat.toFixed(2));
  const lonNum = Number(rawLon.toFixed(2));
  const latStr = latNum.toFixed(2);
  const lonStr = lonNum.toFixed(2);

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/horizon?lat=${latStr}&lon=${lonStr}`,
    { method: 'GET' },
  );

  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-MoonWalker-Cache', 'HIT');
    for (const [k, v] of Object.entries(CORS_HEADERS)) {
      hitHeaders.set(k, v);
    }
    return new Response(cached.body, { status: cached.status, headers: hitHeaders });
  }

  // 1 centro + 16 direcciones × 3 distancias = 49 puntos en una sola llamada
  const distances = [650, 2200, 5500];
  const coords: Array<[number, number]> = [[latNum, lonNum]];
  for (let s = 0; s < 16; s += 1) {
    const az = s * 22.5;
    for (const dist of distances) {
      coords.push(offsetCoord(latNum, lonNum, az, dist));
    }
  }

  const locationsParam = coords.map(([la, lo]) => `${la},${lo}`).join('|');

  try {
    const upstream = await fetch(`${OPEN_TOPO_DATA_BASE}?locations=${locationsParam}`, {
      method: 'GET',
      headers: {
        'User-Agent': MET_NORWAY_USER_AGENT,
        Accept: 'application/json',
      },
    });

    if (!upstream.ok) {
      return jsonError(502, `DEM upstream HTTP ${upstream.status}`);
    }

    const data = (await upstream.json()) as {
      results?: Array<{ elevation?: number | null }>;
    };
    const results = data.results ?? [];
    if (results.length < 1 + 16 * distances.length) {
      return jsonError(502, 'Incomplete DEM response');
    }

    const centerElev = Number(results[0]?.elevation ?? 0);
    const sectorsDeg: number[] = [];

    for (let s = 0; s < 16; s += 1) {
      let maxAngle = 0;
      for (let dIdx = 0; dIdx < distances.length; dIdx += 1) {
        const dist = distances[dIdx];
        const idx = 1 + s * distances.length + dIdx;
        const elev = Number(results[idx]?.elevation ?? centerElev);
        const curvatureDrop = (dist * dist) / (2 * 6_371_000);
        const deltaH = elev - centerElev - curvatureDrop;
        const angle = (Math.atan2(deltaH, dist) * 180) / Math.PI;
        if (angle > maxAngle) maxAngle = angle;
      }
      sectorsDeg.push(Number(Math.max(0, Math.min(45, maxAngle)).toFixed(1)));
    }

    const maxHorizonDeg = Number(Math.max(...sectorsDeg).toFixed(1));
    const avgHorizonDeg = Number(
      (sectorsDeg.reduce((a, b) => a + b, 0) / sectorsDeg.length).toFixed(1),
    );

    const payload = {
      lat: latNum,
      lon: lonNum,
      centerElevationM: Math.round(centerElev),
      sectorsDeg,
      maxHorizonDeg,
      avgHorizonDeg,
      source: 'aster30m',
    };

    const response = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${HORIZON_CACHE_SECONDS}`,
        'X-MoonWalker-Cache': 'MISS',
        ...CORS_HEADERS,
      },
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'horizon_dem_fetch_error',
        lat: latStr,
        lon: lonStr,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return jsonError(502, 'Failed to compute terrain horizon profile');
  }
}

interface CloudflareGeoProperties {
  latitude?: string | number;
  longitude?: string | number;
  city?: string;
  region?: string;
  country?: string;
}

/**
 * Devuelve la ubicación aproximada (ciudad / país / coordenadas redondeadas a 2 decimales)
 * usando los metadatos perimetrales de Cloudflare sin almacenar ni registrar ninguna IP.
 * Sirve para inicializar automáticamente la ubicación real del usuario en cualquier país del mundo.
 */
function handleGeoLookup(request: Request): Response {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const cf = (request as Request & { cf?: CloudflareGeoProperties }).cf;
  const lat = cf?.latitude !== undefined ? Number(cf.latitude) : NaN;
  const lon = cf?.longitude !== undefined ? Number(cf.longitude) : NaN;

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) {
    return jsonError(404, 'Approximate geolocation unavailable');
  }

  const city = typeof cf?.city === 'string' ? cf.city.trim() : '';
  const region = typeof cf?.region === 'string' ? cf.region.trim() : '';
  const country = typeof cf?.country === 'string' ? cf.country.trim() : '';

  const payload = {
    latitude: Number(lat.toFixed(2)),
    longitude: Number(lon.toFixed(2)),
    city: city || region || country || 'My location',
    region: [region && region !== city ? region : '', country].filter(Boolean).join(', '),
    country,
    source: 'cloudflare-edge-approx',
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      ...CORS_HEADERS,
    },
  });
}

function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(s: string): string {
  return s
    // eslint-disable-next-line no-control-regex
    .replace(/[\r\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Calendario vivo RFC 5545 (`webcal://moonwalker.alvarvaillo.workers.dev/api/ephemerides.ics`)
 * Genera automáticamente los próximos 2 años de eclipses solares locales, eclipses lunares,
 * superlunas, equinoccios/solsticios y lluvias de estrellas (0 €/mes · cacheado 24h en edge).
 */
async function handleEphemeridesIcs(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = parseFiniteParam(url.searchParams, 'lat');
  const rawLon = parseFiniteParam(url.searchParams, 'lon');
  if (
    rawLat === null ||
    rawLon === null ||
    rawLat < -85 ||
    rawLat > 85 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const lat = Number(rawLat.toFixed(2));
  const lon = Number(rawLon.toFixed(2));
  const rawLang = (url.searchParams.get('lang') ?? 'es').slice(0, 2).toLowerCase();
  const lang = /^(es|ca|en|fr|de)$/.test(rawLang) ? rawLang : 'es';
  const rawName = (url.searchParams.get('name') ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\r\n\x00-\x1f\x7f]/g, ' ')
    .trim()
    .slice(0, 50);
  const placeName = rawName || `${lat}, ${lon}`;
  const isCustomName = rawName.length > 0;

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/ephemerides.ics?lat=${lat}&lon=${lon}&lang=${lang}`,
    { method: 'GET' },
  );
  if (!isCustomName) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const isEn = lang === 'en';
  const isCa = lang === 'ca';
  const isFr = lang === 'fr';
  const isDe = lang === 'de';
  const now = new Date();
  const endMs = now.getTime() + 730 * 86_400_000;
  const observer = new Astronomy.Observer(lat, lon, 0);
  const vevents: string[] = [];
  const stamp = toIcsUtc(now);
  const generatedBy = isEn
    ? 'MoonWalker · Astronomy & Night Hiking'
    : isCa
      ? 'MoonWalker · Astronomia i caminades lunars'
      : isFr
        ? 'MoonWalker · Astronomie et randonnées lunaires'
        : isDe
          ? 'MoonWalker · Astronomie & Mondwanderungen'
          : 'MoonWalker · Astronomía y caminatas lunares';

  const pushEvent = (uid: string, start: Date, durationMin: number, summary: string, desc: string) => {
    const end = new Date(start.getTime() + durationMin * 60_000);
    vevents.push(
      [
        'BEGIN:VEVENT',
        `UID:${uid}@moonwalker.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${toIcsUtc(start)}`,
        `DTEND:${toIcsUtc(end)}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `DESCRIPTION:${escapeIcsText(desc)}`,
        `LOCATION:${escapeIcsText(placeName)}`,
        'END:VEVENT',
      ].join('\r\n'),
    );
  };

  let hadIcsError = false;
  try {
    // 1. Eclipses solares locales (sin URLs internas de desarrollo)
    let se = Astronomy.SearchLocalSolarEclipse(now, observer);
    for (let i = 0; i < 8 && se && se.peak.time.date.getTime() <= endMs; i += 1) {
      if (se.peak.altitude > -1 && se.obscuration > 0.005) {
        const pct = Math.round(se.obscuration * 100);
        const kindLabel = isEn
          ? se.kind
          : isFr
            ? se.kind === 'total'
              ? 'totale'
              : se.kind === 'annular'
                ? 'annulaire'
                : 'partielle'
            : isDe
              ? se.kind === 'total'
                ? 'total'
                : se.kind === 'annular'
                  ? 'ringförmig'
                  : 'partiell'
              : se.kind === 'total'
                ? 'total'
                : se.kind === 'annular'
                  ? isCa
                    ? 'anul·lar'
                    : 'anular'
                  : 'parcial';
        const title = isEn
          ? `Solar Eclipse (${kindLabel} · ${pct}%)`
          : isFr
            ? `Éclipse solaire (${kindLabel} · ${pct}%)`
            : isDe
              ? `Sonnenfinsternis (${kindLabel} · ${pct}%)`
              : isCa
                ? `Eclipsi solar (${kindLabel} · ${pct}%)`
                : `Eclipse solar (${kindLabel} · ${pct}%)`;
        pushEvent(
          `se-${se.peak.time.date.getTime()}`,
          se.partial_begin.time.date,
          Math.max(30, Math.round((se.partial_end.time.date.getTime() - se.partial_begin.time.date.getTime()) / 60_000)),
          `☀️ ${title} — MoonWalker`,
          `${title} · ${placeName}\n${generatedBy}`,
        );
      }
      se = Astronomy.NextLocalSolarEclipse(se.peak.time, observer);
    }

    // 2. Eclipses lunares
    let le = Astronomy.SearchLunarEclipse(now);
    for (let i = 0; i < 8 && le && le.peak.date.getTime() <= endMs; i += 1) {
      const title = isEn
        ? `Lunar Eclipse (${le.kind})`
        : isFr
          ? `Éclipse lunaire (${le.kind})`
          : isDe
            ? `Mondfinsternis (${le.kind})`
            : isCa
              ? `Eclipsi lunar (${le.kind})`
              : `Eclipse lunar (${le.kind})`;
      pushEvent(
        `le-${le.peak.date.getTime()}`,
        new Date(le.peak.date.getTime() - 60 * 60_000),
        120,
        `🌑 ${title} — MoonWalker`,
        `${title} · ${placeName}\n${generatedBy}`,
      );
      le = Astronomy.NextLunarEclipse(le.peak);
    }

    // 3. Superlunas (distancia <= 363.500 km)
    let cursor = new Date(now.getTime());
    for (let i = 0; i < 28 && cursor.getTime() <= endMs; i += 1) {
      const full = Astronomy.SearchMoonPhase(180, cursor, 40);
      if (!full || full.date.getTime() > endMs) break;
      const vec = Astronomy.GeoVector(Astronomy.Body.Moon, full.date, true);
      const distKm = vec.Length() * Astronomy.KM_PER_AU;
      if (distKm <= 363_500) {
        const kmStr = `${Math.round(distKm)} km`;
        const title = isEn
          ? `Supermoon (${kmStr})`
          : isFr
            ? `Super Lune (${kmStr})`
            : isDe
              ? `Supermond (${kmStr})`
              : isCa
                ? `Superlluna (${kmStr})`
                : `Superluna (${kmStr})`;
        pushEvent(
          `sm-${full.date.getTime()}`,
          full.date,
          90,
          `🌕 ${title} — MoonWalker`,
          `${title} · ${placeName}\n${generatedBy}`,
        );
      }
      cursor = new Date(full.date.getTime() + 25 * 86_400_000);
    }

    // 4. Principales lluvias de estrellas anuales
    const meteorShowers: ReadonlyArray<{
      id: string;
      month: number;
      day: number;
      zhr: number;
      names: { es: string; ca: string; en: string; fr: string; de: string };
    }> = [
      { id: 'qua', month: 0, day: 3, zhr: 110, names: { es: 'Cuadrántidas', ca: 'Quadràntids', en: 'Quadrantids', fr: 'Quadrantides', de: 'Quadrantiden' } },
      { id: 'lyr', month: 3, day: 22, zhr: 18, names: { es: 'Líridas', ca: 'Lírids', en: 'Lyrids', fr: 'Lyrides', de: 'Lyriden' } },
      { id: 'eta', month: 4, day: 5, zhr: 50, names: { es: 'Eta Acuáridas', ca: 'Eta Aquàrids', en: 'Eta Aquariids', fr: 'Êta Aquarides', de: 'Eta-Aquariiden' } },
      { id: 'per', month: 7, day: 12, zhr: 100, names: { es: 'Perseidas', ca: 'Perseids', en: 'Perseids', fr: 'Perséides', de: 'Perseiden' } },
      { id: 'ori', month: 9, day: 21, zhr: 20, names: { es: 'Oriónidas', ca: 'Oriònids', en: 'Orionids', fr: 'Orionides', de: 'Orioniden' } },
      { id: 'leo', month: 10, day: 17, zhr: 15, names: { es: 'Leónidas', ca: 'Leònids', en: 'Leonids', fr: 'Léonides', de: 'Leoniden' } },
      { id: 'gem', month: 11, day: 13, zhr: 120, names: { es: 'Gemínidas', ca: 'Gemínids', en: 'Geminids', fr: 'Géminides', de: 'Geminiden' } },
    ];
    const startYear = now.getUTCFullYear();
    for (let y = startYear; y <= startYear + 2; y += 1) {
      for (const sh of meteorShowers) {
        const dt = new Date(Date.UTC(y, sh.month, sh.day, 22, 0, 0));
        if (dt.getTime() >= now.getTime() && dt.getTime() <= endMs) {
          const shName = isEn
            ? sh.names.en
            : isCa
              ? sh.names.ca
              : isFr
                ? sh.names.fr
                : isDe
                  ? sh.names.de
                  : sh.names.es;
          const title = `${shName} (~${sh.zhr}/h)`;
          pushEvent(
            `met-${sh.id}-${y}`,
            dt,
            240,
            `☄️ ${title} — MoonWalker`,
            `${title} · ${placeName}\n${generatedBy}`,
          );
        }
      }
    }

    // 5. Equinoccios y Solsticios
    for (let y = startYear; y <= startYear + 2; y += 1) {
      const s = Astronomy.Seasons(y);
      const list: Array<[Date, string]> = [
        [s.mar_equinox.date, isEn ? 'March Equinox' : isCa ? 'Equinocci de març' : isFr ? 'Équinoxe de mars' : isDe ? 'März-Tagundnachtgleiche' : 'Equinoccio de marzo'],
        [s.jun_solstice.date, isEn ? 'June Solstice' : isCa ? 'Solstici de juny' : isFr ? 'Solstice de juin' : isDe ? 'Junisonnenwende' : 'Solsticio de junio'],
        [s.sep_equinox.date, isEn ? 'September Equinox' : isCa ? 'Equinocci de setembre' : isFr ? 'Équinoxe de septembre' : isDe ? 'September-Tagundnachtgleiche' : 'Equinoccio de septiembre'],
        [s.dec_solstice.date, isEn ? 'December Solstice' : isCa ? 'Solstici de desembre' : isFr ? 'Solstice de décembre' : isDe ? 'Dezembersonnenwende' : 'Solsticio de diciembre'],
      ];
      for (const [dt, label] of list) {
        if (dt.getTime() >= now.getTime() && dt.getTime() <= endMs) {
          pushEvent(
            `sea-${dt.getTime()}`,
            dt,
            60,
            `✨ ${label} — MoonWalker`,
            `${label} · ${placeName}\n${generatedBy}`,
          );
        }
      }
    }
  } catch {
    hadIcsError = true;
    // Continuar con los eventos ya calculados
  }

  const calName = `MoonWalker · ${placeName}`;
  const icsBody = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MoonWalker//Ephemerides Live Feed//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
    ...vevents,
    'END:VCALENDAR',
    '',
  ].join('\r\n');

  const response = new Response(icsBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="moonwalker-ephemerides.ics"',
      'Cache-Control': 'public, max-age=86400',
      ...CORS_HEADERS,
    },
  });

  if (!isCustomName && !hadIcsError) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}

function isSafePublicHttpUrl(raw: string): URL | null {
  try {
    if (!raw || raw.length > 2048) return null;
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') return null;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost') ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      host.includes(':') ||
      /^\[.*\]$/.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractCoordsFromUrlString(urlStr: string): { lat: number; lon: number } | null {
  // Google Maps @lat,lon o !3dLAT!4dLON o ?q=lat,lon o ll=lat,lon
  const patterns = [
    /@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
    /!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/,
    /[?&](?:q|ll|center|destination)=(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/,
    /geo:(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
  ];
  for (const re of patterns) {
    const m = urlStr.match(re);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        return { lat: Number(lat.toFixed(5)), lon: Number(lon.toFixed(5)) };
      }
    }
  }
  return null;
}

const REVERSE_GEO_CACHE_SECONDS = 2592000; // 30 días (los nombres de localidades apenas cambian)

function decodeHtmlText(s: string): string {
  return s
    .replace(/&#(\d{1,7});/g, (_, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      if (!Number.isFinite(cp) || cp < 32 || cp > 0x10ffff) return '';
      try {
        return String.fromCodePoint(cp);
      } catch {
        return '';
      }
    })
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      if (!Number.isFinite(cp) || cp < 32 || cp > 0x10ffff) return '';
      try {
        return String.fromCodePoint(cp);
      } catch {
        return '';
      }
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&hellip;/gi, '…')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&(?:#x?[0-9a-fA-F]{0,6}|[a-zA-Z]{1,10})?$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

interface ReverseGeoResult {
  readonly name: string;
  readonly region: string;
  readonly countryCode?: string;
  readonly source: 'bigdatacloud' | 'nominatim';
}

/**
 * Geocodificación inversa gratuita (0 €/mes) con caché de 30 días en el borde de Cloudflare
 * y coordenadas redondeadas a 2 decimales (~1,1 km) para privacidad GDPR:
 * 1) BigDataCloud (localizado al idioma del usuario, sin clave ni límites estrictos)
 * 2) Respaldo OSM Nominatim (zoom=12, accept-language del usuario)
 */
async function reverseGeocodeCoords(
  rawLat: number,
  rawLon: number,
  rawLang: string,
  ctx?: WorkerExecutionContext,
): Promise<ReverseGeoResult | null> {
  const lat = rawLat.toFixed(2);
  const lon = rawLon.toFixed(2);
  const lang = /^(es|ca|en|fr|de|no|zh|ja)$/i.test(rawLang) ? rawLang.toLowerCase() : 'es';

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/reverse-geo?lat=${lat}&lon=${lon}&lang=${lang}`,
    { method: 'GET' },
  );
  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return (await cached.json()) as ReverseGeoResult;
    }
  } catch {
    // continuar sin caché
  }

  let result: ReverseGeoResult | null = null;

  // Nivel 1: BigDataCloud Reverse Geocode (rápido, localizado, gratis)
  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(bdcUrl, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': MET_NORWAY_USER_AGENT },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
        countryCode?: string;
      };
      const primary = (data.city || data.locality || data.principalSubdivision || '').trim();
      if (primary.length >= 2) {
        const sub =
          data.principalSubdivision && data.principalSubdivision.trim() !== primary
            ? data.principalSubdivision.trim()
            : '';
        const cc = (data.countryCode || '').trim().toUpperCase();
        const region = [sub, cc || (data.countryName || '').trim()].filter(Boolean).join(', ');
        result = {
          name: primary.slice(0, 64),
          region: region.slice(0, 80),
          countryCode: cc || undefined,
          source: 'bigdatacloud',
        };
      }
    }
  } catch {
    // intentar respaldo Nominatim
  }

  // Nivel 2: OpenStreetMap Nominatim (zoom=12 -> localidad/municipio relevante)
  if (!result) {
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=12&accept-language=${lang}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(nomUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': MET_NORWAY_USER_AGENT,
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          name?: string;
          address?: {
            city?: string;
            town?: string;
            village?: string;
            municipality?: string;
            county?: string;
            state?: string;
            country?: string;
            country_code?: string;
          };
        };
        const a = data.address;
        const primary = (
          a?.city ||
          a?.town ||
          a?.village ||
          a?.municipality ||
          data.name ||
          a?.county ||
          a?.state ||
          ''
        ).trim();
        if (primary.length >= 2) {
          const state = a?.state && a.state.trim() !== primary ? a.state.trim() : '';
          const cc = (a?.country_code || '').trim().toUpperCase();
          const region = [state, cc || (a?.country || '').trim()].filter(Boolean).join(', ');
          result = {
            name: primary.slice(0, 64),
            region: region.slice(0, 80),
            countryCode: cc || undefined,
            source: 'nominatim',
          };
        }
      }
    } catch {
      // fallback limpio -> null
    }
  }

  if (result && ctx) {
    const cacheResp = new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${REVERSE_GEO_CACHE_SECONDS}`,
        ...CORS_HEADERS,
      },
    });
    ctx.waitUntil(cache.put(cacheKey, cacheResp));
  }

  return result;
}

async function handleReverseGeo(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = Number(url.searchParams.get('lat'));
  const rawLon = Number(url.searchParams.get('lon'));
  if (
    !Number.isFinite(rawLat) ||
    !Number.isFinite(rawLon) ||
    rawLat < -90 ||
    rawLat > 90 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const lang = (url.searchParams.get('lang') ?? 'es').slice(0, 2).toLowerCase();
  const resolved = await reverseGeocodeCoords(rawLat, rawLon, lang, ctx);
  if (!resolved) {
    return jsonError(404, 'No locality found for coordinates');
  }

  return new Response(JSON.stringify(resolved), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${REVERSE_GEO_CACHE_SECONDS}`,
      ...CORS_HEADERS,
    },
  });
}

async function handleResolveRoute(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const targetRaw = url.searchParams.get('url') ?? '';
  const lang = (url.searchParams.get('lang') ?? 'es').slice(0, 2).toLowerCase();
  const safeTarget = isSafePublicHttpUrl(targetRaw);
  if (!safeTarget) {
    return jsonError(400, 'Invalid or disallowed route URL');
  }

  let finalUrl = safeTarget.toString();
  let coords = extractCoordsFromUrlString(finalUrl);
  let title: string | null = null;
  let description: string | null = null;
  let distanceKm: number | null = null;
  let elevationGainM: number | null = null;
  let durationMinutes: number | null = null;

  let resolveHadError = false;
  try {
    let currentUrl = finalUrl;
    let res: Response | null = null;
    for (let hop = 0; hop < 5; hop++) {
      const checkedHop = isSafePublicHttpUrl(currentUrl);
      if (!checkedHop) {
        resolveHadError = true;
        break;
      }
      const hopRes = await fetchWithTimeout(
        checkedHop.toString(),
        {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
            'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          },
        },
        4000,
      );
      if (hopRes.status >= 300 && hopRes.status < 400) {
        const loc = hopRes.headers.get('location');
        if (!loc) break;
        const nextUrl = new URL(loc, checkedHop.toString()).toString();
        if (!isSafePublicHttpUrl(nextUrl)) {
          resolveHadError = true;
          break;
        }
        currentUrl = nextUrl;
        coords = coords ?? extractCoordsFromUrlString(currentUrl);
        continue;
      }
      res = hopRes;
      break;
    }

    finalUrl = currentUrl;
    coords = coords ?? extractCoordsFromUrlString(finalUrl);

    if (res && res.ok) {
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        const { text: html } = await readTextWithLimit(res, 120_000);

        const ogTitle =
          html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1] ??
          html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
        if (ogTitle) title = decodeHtmlText(ogTitle).slice(0, 96);

        const ogDesc =
          html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
          html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1];
        if (ogDesc) description = decodeHtmlText(ogDesc).slice(0, 260);

        if (!coords) {
          const latMeta =
            html.match(/<meta[^>]+(?:property|name)=["'](?:place:location:latitude|og:latitude|geo\.position)["'][^>]+content=["']([^"']+)["']/i)?.[1];
          const lonMeta =
            html.match(/<meta[^>]+(?:property|name)=["'](?:place:location:longitude|og:longitude)["'][^>]+content=["']([^"']+)["']/i)?.[1];
          if (latMeta && lonMeta) {
            const la = Number(latMeta);
            const lo = Number(lonMeta);
            if (Number.isFinite(la) && Number.isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180) {
              coords = { lat: Number(la.toFixed(5)), lon: Number(lo.toFixed(5)) };
            }
          }
        }

        if (!coords) {
          const jsonLat = html.match(/"latitude"\s*:\s*"?(-?\d{1,2}\.\d{3,})"?/i)?.[1];
          const jsonLon = html.match(/"longitude"\s*:\s*"?(-?\d{1,3}\.\d{3,})"?/i)?.[1];
          if (jsonLat && jsonLon) {
            const la = Number(jsonLat);
            const lo = Number(jsonLon);
            if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) {
              coords = { lat: Number(la.toFixed(5)), lon: Number(lo.toFixed(5)) };
            }
          }
        }

        const metaText = `${title ?? ''} ${description ?? ''}`;
        const kmMatch = metaText.match(/(\d+(?:[.,]\d+)?)\s*km\b/i);
        if (kmMatch) {
          const km = Number(kmMatch[1].replace(',', '.'));
          if (Number.isFinite(km) && km > 0 && km < 500) distanceKm = Number(km.toFixed(1));
        }
        const gainMatch = metaText.match(/(?:\+|desnivel\s*(?:positivo)?\s*:?\s*|elevation\s*(?:gain)?\s*:?\s*)(\d{2,4})\s*m\b/i);
        if (gainMatch) {
          const g = Number(gainMatch[1]);
          if (Number.isFinite(g) && g > 0 && g < 9000) elevationGainM = Math.round(g);
        }

        // Extraer duración explícita desde JSON-LD o metadatos (ISO-8601 PT2H45M, "2 h 35 min", "03:15 h", "145 min")
        const isoDur = html.match(/"(?:duration|totalTime|movingTime)"\s*:\s*"PT(?:(\d{1,2})H)?(?:(\d{1,3})M)?/i);
        if (isoDur && (isoDur[1] || isoDur[2])) {
          const mins = Number(isoDur[1] ?? 0) * 60 + Number(isoDur[2] ?? 0);
          if (mins >= 15 && mins <= 720) durationMinutes = Math.max(30, Math.min(480, Math.round(mins / 15) * 15));
        }
        if (durationMinutes === null) {
          const hm = metaText.match(/\b(\d{1,2})\s*(?:horas?|hrs?|h)\s*(?:y\s*)?(\d{1,2})\s*(?:minutos?|mins?|m)?\b/i);
          const clock =
            metaText.match(/\b(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*(?:horas?|hrs?|h)\b/i) ??
            metaText.match(/(?:duraci[oó]n|tiempo|duration|time)[^0-9]{0,16}(\d{1,2}):([0-5]\d)\b/i);
          const hOnly = metaText.match(/\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:horas?|hrs?|h)\b/i);
          const mOnly = metaText.match(/\b(\d{2,3})\s*(?:minutos?|mins?|min)\b/i);
          let rawMins: number | null = null;
          if (hm && Number(hm[1]) <= 12 && Number(hm[2]) < 60) {
            rawMins = Number(hm[1]) * 60 + Number(hm[2]);
          } else if (clock && Number(clock[1]) <= 12) {
            rawMins = Number(clock[1]) * 60 + Number(clock[2]);
          } else if (hOnly) {
            const hrs = Number(hOnly[1].replace(',', '.'));
            if (Number.isFinite(hrs) && hrs >= 0.4 && hrs <= 12) rawMins = hrs * 60;
          } else if (mOnly) {
            const m = Number(mOnly[1]);
            if (Number.isFinite(m) && m >= 20 && m <= 720) rawMins = m;
          }
          if (rawMins !== null && rawMins >= 15 && rawMins <= 720) {
            durationMinutes = Math.max(30, Math.min(480, Math.round(rawMins / 15) * 15));
          }
        }
      }
    }
  } catch {
    // Fallback limpio: devolvemos al menos la URL final y las coordenadas si ya estaban en la URL
  }

  const reverseGeo = coords
    ? await reverseGeocodeCoords(coords.lat, coords.lon, lang, ctx)
    : null;

  return new Response(
    JSON.stringify({
      finalUrl,
      title,
      description,
      lat: coords?.lat ?? null,
      lon: coords?.lon ?? null,
      locationName: reverseGeo?.name ?? null,
      locationRegion: reverseGeo?.region ?? null,
      distanceKm,
      elevationGainM,
      durationMinutes,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': resolveHadError ? 'no-store' : 'public, max-age=3600',
        ...CORS_HEADERS,
      },
    },
  );
}

async function queryEsaWorldCoverSingle(
  lat: number,
  lon: number,
  ctx?: WorkerExecutionContext,
): Promise<{ isForest: boolean | null; landClass?: number }> {
  const latKey = lat.toFixed(3);
  const lonKey = lon.toFixed(3);
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/canopy-pt?lat=${latKey}&lon=${lonKey}`,
    { method: 'GET' },
  );
  try {
    const hit = await cache.match(cacheKey);
    if (hit) {
      return (await hit.json()) as { isForest: boolean | null; landClass?: number };
    }
  } catch {
    // continuar sin caché
  }

  const d = 0.00018;
  const bbox = `${(lat - d).toFixed(5)},${(lon - d).toFixed(5)},${(lat + d).toFixed(5)},${(lon + d).toFixed(5)}`;
  const wmsUrl =
    'https://services.terrascope.be/wms/v2?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo' +
    '&LAYERS=WORLDCOVER_2021_MAP&QUERY_LAYERS=WORLDCOVER_2021_MAP&INFO_FORMAT=application/json' +
    `&CRS=EPSG:4326&BBOX=${bbox}&WIDTH=3&HEIGHT=3&I=1&J=1`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(wmsUrl, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': MET_NORWAY_USER_AGENT },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        features?: Array<{ properties?: Record<string, unknown> }>;
      };
      const props = data.features?.[0]?.properties;
      if (props) {
        const rawVal = Object.values(props).find(
          (v) => typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v)),
        );
        const cls = rawVal !== undefined ? Number(rawVal) : NaN;
        if (Number.isFinite(cls) && cls > 0) {
          const out = { isForest: cls === 10, landClass: cls };
          if (ctx) {
            ctx.waitUntil(
              cache.put(
                cacheKey,
                new Response(JSON.stringify(out), {
                  status: 200,
                  headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': `public, max-age=${REVERSE_GEO_CACHE_SECONDS}`,
                  },
                }),
              ),
            );
          }
          return out;
        }
      }
    }
  } catch {
    // fallback null
  }
  return { isForest: null };
}

function pointInRing(lat: number, lon: number, ring: ReadonlyArray<{ lat: number; lon: number }>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].lon;
    const yi = ring[i].lat;
    const xj = ring[j].lon;
    const yj = ring[j].lat;
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

async function queryOsmForestFallback(
  pts: ReadonlyArray<readonly [number, number]>,
): Promise<Array<{ isForest: boolean | null }> | null> {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;
  for (const [la, lo] of pts) {
    if (la < minLat) minLat = la;
    if (la > maxLat) maxLat = la;
    if (lo < minLon) minLon = lo;
    if (lo > maxLon) maxLon = lo;
  }
  const pad = 0.008;
  const bbox = `${(minLat - pad).toFixed(4)},${(minLon - pad).toFixed(4)},${(maxLat + pad).toFixed(4)},${(maxLon + pad).toFixed(4)}`;
  const query = `[out:json][timeout:4];(way["landuse"="forest"](${bbox});way["natural"="wood"](${bbox}););out geom;`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': MET_NORWAY_USER_AGENT,
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      elements?: Array<{ geometry?: Array<{ lat: number; lon: number }> }>;
    };
    const polys = (data.elements ?? [])
      .map((el) => el.geometry)
      .filter((g): g is Array<{ lat: number; lon: number }> => Array.isArray(g) && g.length >= 3);
    if (polys.length === 0) return null;
    return pts.map(([la, lo]) => ({
      isForest: polys.some((ring) => pointInRing(la, lo, ring)),
    }));
  } catch {
    return null;
  }
}

/**
 * Analiza la cubierta arbórea (bosque/zonas frondosas) hasta 15 puntos de una ruta
 * usando ESA WorldCover 10m (satélite oficial gratuito, cacheado 30 días en Cloudflare Edge)
 * con respaldo automático en OpenStreetMap Overpass.
 */
async function handleCanopyLookup(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const ptsParam = url.searchParams.get('pts') ?? '';
  const pts: Array<readonly [number, number]> = [];
  for (const seg of ptsParam.split('|').slice(0, 15)) {
    const [laStr, loStr] = seg.split(',');
    const la = Number(laStr);
    const lo = Number(loStr);
    if (
      Number.isFinite(la) &&
      Number.isFinite(lo) &&
      la >= -85 &&
      la <= 85 &&
      lo >= -180 &&
      lo <= 180
    ) {
      pts.push([Number(la.toFixed(4)), Number(lo.toFixed(4))]);
    }
  }
  if (pts.length === 0) {
    return jsonError(400, 'Missing or invalid pts parameter');
  }

  const esaResults = await Promise.all(pts.map(([la, lo]) => queryEsaWorldCoverSingle(la, lo, ctx)));
  if (esaResults.some((r) => r.isForest !== null)) {
    return new Response(
      JSON.stringify({ results: esaResults, source: 'esa_worldcover_10m' }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${REVERSE_GEO_CACHE_SECONDS}`,
          ...CORS_HEADERS,
        },
      },
    );
  }

  const osmFallback = await queryOsmForestFallback(pts);
  if (osmFallback) {
    return new Response(
      JSON.stringify({ results: osmFallback, source: 'osm_overpass' }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${REVERSE_GEO_CACHE_SECONDS}`,
          ...CORS_HEADERS,
        },
      },
    );
  }

  return new Response(
    JSON.stringify({
      results: pts.map(() => ({ isForest: null })),
      source: 'unavailable',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        ...CORS_HEADERS,
      },
    },
  );
}

const HAZARDS_CACHE_SECONDS = 86400; // 24 horas (elementos físicos OSM)

type WorkerHazardKind = 'cliff' | 'road' | 'rail' | 'water';

interface WorkerHazardFeature {
  readonly id: string;
  readonly kind: WorkerHazardKind;
  /** Puntos simplificados [lat, lon] del segmento o punto */
  readonly points: readonly (readonly [number, number])[];
  readonly name?: string;
}

function classifyOsmHazardTags(tags: Record<string, string> | undefined): WorkerHazardKind | null {
  if (!tags) return null;
  const nat = tags.natural;
  if (nat === 'cliff' || nat === 'gorge' || nat === 'ravine' || nat === 'earth_bank' || tags.man_made === 'embankment') {
    return 'cliff';
  }
  const hw = tags.highway;
  if (hw === 'motorway' || hw === 'trunk' || hw === 'primary' || hw === 'secondary') {
    return 'road';
  }
  if (tags.railway === 'rail') {
    return 'rail';
  }
  if (tags.waterway === 'river' || tags.waterway === 'canal' || tags.waterway === 'stream' || nat === 'water') {
    return 'water';
  }
  return null;
}

async function handleHazardsLookup(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = Number(url.searchParams.get('lat'));
  const rawLon = Number(url.searchParams.get('lon'));
  const rawRadius = Number(url.searchParams.get('radius') ?? '2800');
  if (
    !Number.isFinite(rawLat) ||
    !Number.isFinite(rawLon) ||
    rawLat < -85 ||
    rawLat > 85 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const radiusM = Math.max(800, Math.min(3500, Math.round(Number.isFinite(rawRadius) ? rawRadius : 2800)));
  // Cuadrícula de ~1.1 km para maximizar caché perimetral y privacidad
  const latKey = rawLat.toFixed(2);
  const lonKey = rawLon.toFixed(2);

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/hazards?lat=${latKey}&lon=${lonKey}&r=${radiusM}`,
    { method: 'GET' },
  );
  const cached = await cache.match(cacheKey);
  if (cached) {
    const headers = new Headers(cached.headers);
    headers.set('X-MoonWalker-Cache', 'HIT');
    for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
    return new Response(cached.body, { status: cached.status, headers });
  }

  const overpassQuery =
    `[out:json][timeout:8];(` +
    `way["natural"~"^(cliff|gorge|ravine|earth_bank)$"](around:${radiusM},${latKey},${lonKey});` +
    `way["man_made"="embankment"](around:${radiusM},${latKey},${lonKey});` +
    `node["natural"~"^(cliff|gorge|ravine)$"](around:${radiusM},${latKey},${lonKey});` +
    `way["highway"~"^(motorway|trunk|primary|secondary)$"](around:${radiusM},${latKey},${lonKey});` +
    `way["railway"="rail"](around:${radiusM},${latKey},${lonKey});` +
    `way["waterway"~"^(river|canal|stream)$"](around:${radiusM},${latKey},${lonKey});` +
    `way["natural"="water"](around:${Math.min(radiusM, 2000)},${latKey},${lonKey});` +
    `);out geom 180;`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': MET_NORWAY_USER_AGENT,
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return new Response(
        JSON.stringify({ features: [], source: 'unavailable', radiusM }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
            ...CORS_HEADERS,
          },
        },
      );
    }

    const data = (await res.json()) as {
      elements?: Array<{
        id: number;
        type: string;
        lat?: number;
        lon?: number;
        tags?: Record<string, string>;
        geometry?: Array<{ lat: number; lon: number }>;
      }>;
    };

    const features: WorkerHazardFeature[] = [];
    for (const el of data.elements ?? []) {
      const kind = classifyOsmHazardTags(el.tags);
      if (!kind) continue;

      let pts: Array<readonly [number, number]> = [];
      if (Array.isArray(el.geometry) && el.geometry.length > 0) {
        // Diezmar geometría a máximo 16 vértices por elemento para mantener el paquete ligero (< 25 KB)
        const g = el.geometry;
        const step = Math.max(1, Math.floor(g.length / 15));
        for (let i = 0; i < g.length; i += step) {
          pts.push([Number(g[i].lat.toFixed(5)), Number(g[i].lon.toFixed(5))]);
        }
        const last = g[g.length - 1];
        const prev = pts[pts.length - 1];
        if (!prev || prev[0] !== Number(last.lat.toFixed(5)) || prev[1] !== Number(last.lon.toFixed(5))) {
          pts.push([Number(last.lat.toFixed(5)), Number(last.lon.toFixed(5))]);
        }
      } else if (typeof el.lat === 'number' && typeof el.lon === 'number') {
        pts = [[Number(el.lat.toFixed(5)), Number(el.lon.toFixed(5))]];
      }

      if (pts.length === 0) continue;
      features.push({
        id: `${el.type[0]}${el.id}`,
        kind,
        points: pts,
        ...(el.tags?.name ? { name: el.tags.name.slice(0, 48) } : {}),
      });
      if (features.length >= 160) break;
    }

    const body = JSON.stringify({
      features,
      source: 'osm_overpass',
      centerLat: Number(latKey),
      centerLon: Number(lonKey),
      radiusM,
    });
    const out = new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${HAZARDS_CACHE_SECONDS}`,
        'X-MoonWalker-Cache': 'MISS',
        ...CORS_HEADERS,
      },
    });
    ctx.waitUntil(cache.put(cacheKey, out.clone()));
    return out;
  } catch {
    return new Response(
      JSON.stringify({ features: [], source: 'unavailable', radiusM }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=180',
          ...CORS_HEADERS,
        },
      },
    );
  }
}

const AURORA_CACHE_SECONDS = 900; // 15 min

async function handleAuroraLookup(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = Number(url.searchParams.get('lat'));
  const rawLon = Number(url.searchParams.get('lon'));
  if (!Number.isFinite(rawLat) || !Number.isFinite(rawLon) || rawLat < -90 || rawLat > 90 || rawLon < -180 || rawLon > 180) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const cellLat = Math.round(rawLat);
  const cellLon = ((Math.round(rawLon) % 360) + 360) % 360;
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/aurora?lat=${cellLat}&lon=${cellLon}`,
    { method: 'GET' },
  );
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let kpIndex: number | null = null;
  let auroraProbPct: number | null = null;
  let obsTime: string | null = null;

  try {
    const [kpRes, ovRes] = await Promise.all([
      fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json', {
        headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' },
      }).catch(() => null),
      fetch('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json', {
        headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' },
      }).catch(() => null),
    ]);

    if (kpRes && kpRes.ok) {
      const kpData = (await kpRes.json()) as unknown;
      if (Array.isArray(kpData) && kpData.length > 0) {
        const last = kpData[kpData.length - 1] as Record<string, unknown> | unknown[];
        // Soporta formato objeto post-SCN 26-21 y array heredado
        if (Array.isArray(last)) {
          const val = Number(last[1]);
          if (Number.isFinite(val)) kpIndex = Number(val.toFixed(1));
        } else if (last && typeof last === 'object') {
          const val = Number(last.kp_index ?? last.estimated_kp ?? last.Kp);
          if (Number.isFinite(val)) kpIndex = Number(val.toFixed(1));
          if (typeof last.time_tag === 'string') obsTime = last.time_tag;
        }
      }
    }

    if (ovRes && ovRes.ok) {
      const ovData = (await ovRes.json()) as {
        'Observation Time'?: string;
        coordinates?: [number, number, number][];
      };
      if (!obsTime && typeof ovData['Observation Time'] === 'string') {
        obsTime = ovData['Observation Time'];
      }
      if (Array.isArray(ovData.coordinates)) {
        let bestDist = Infinity;
        let bestProb: number | null = null;
        for (const row of ovData.coordinates) {
          if (!Array.isArray(row) || row.length < 3) continue;
          const rLon = ((row[0] % 360) + 360) % 360;
          const rLat = row[1];
          const dLon = Math.min(Math.abs(rLon - cellLon), 360 - Math.abs(rLon - cellLon));
          const dLat = Math.abs(rLat - cellLat);
          const d = dLat + dLon;
          if (d < bestDist) {
            bestDist = d;
            bestProb = Number(row[2]);
            if (d === 0) break;
          }
        }
        if (bestProb !== null && Number.isFinite(bestProb)) {
          auroraProbPct = Math.max(0, Math.min(100, Math.round(bestProb)));
        }
      }
    }
  } catch {
    // Respuesta offline-safe sin lanzar 500
  }

  const hasAuroraData = kpIndex !== null || auroraProbPct !== null;
  const out = new Response(
    JSON.stringify({
      kpIndex,
      auroraProbPct,
      obsTime,
      source: hasAuroraData ? 'noaa_swpc' : 'unavailable',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': hasAuroraData ? `public, max-age=${AURORA_CACHE_SECONDS}` : 'no-store',
        ...CORS_HEADERS,
      },
    },
  );
  if (hasAuroraData) {
    ctx.waitUntil(cache.put(cacheKey, out.clone()));
  }
  return out;
}

const SYNC_MAX_PAYLOAD_BYTES = 65_536;
const SYNC_SCHEMA_VERSION = 1;
const SYNC_CODE_REGEX = /^MW[A-HJ-NP-Z2-9]{12}$/;

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function resolveSyncIdentity(
  request: Request,
): Promise<{ hash: string; provider: 'code' } | { errorStatus: number; errorMessage: string }> {
  const auth = request.headers.get('Authorization') ?? '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { errorStatus: 401, errorMessage: 'Missing Authorization bearer token' };
  }
  const token = match[1].trim();
  if (token.toLowerCase().startsWith('google:') || token.toLowerCase().startsWith('apple:')) {
    // Punto de extensión preparado para verificación JWT de Google / Apple OAuth
    return { errorStatus: 501, errorMessage: 'OAuth provider not yet enabled on this deployment' };
  }
  const rawCode = token.toLowerCase().startsWith('code:') ? token.slice(5) : token;
  const normalized = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!SYNC_CODE_REGEX.test(normalized)) {
    return { errorStatus: 401, errorMessage: 'Invalid sync code format' };
  }
  const hash = await sha256Hex(`code:${normalized}`);
  return { hash, provider: 'code' };
}

async function handleCloudSync(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET' && request.method !== 'PUT' && request.method !== 'DELETE') {
    return jsonError(405, 'Method not allowed');
  }
  if (!env.SYNC_DB) {
    return jsonError(503, 'sync_not_configured');
  }

  const identity = await resolveSyncIdentity(request);
  if ('errorStatus' in identity) {
    return jsonError(identity.errorStatus, identity.errorMessage);
  }

  const jsonHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...CORS_HEADERS,
  };

  try {
    if (request.method === 'GET') {
      const row = await env.SYNC_DB.prepare(
        'SELECT payload_json, schema_version, updated_at_ms FROM user_sync WHERE sync_key_hash = ?',
      )
        .bind(identity.hash)
        .first<{ payload_json: string; schema_version: number; updated_at_ms: number }>();
      if (!row) {
        return new Response(JSON.stringify({ exists: false }), { status: 200, headers: jsonHeaders });
      }
      let payload: unknown = null;
      try {
        payload = JSON.parse(row.payload_json);
      } catch {
        return jsonError(500, 'Corrupted stored sync payload');
      }
      return new Response(
        JSON.stringify({
          exists: true,
          payload,
          schemaVersion: row.schema_version,
          updatedAtMs: row.updated_at_ms,
        }),
        { status: 200, headers: jsonHeaders },
      );
    }

    if (request.method === 'PUT') {
      const declaredLen = Number(request.headers.get('Content-Length') ?? '0');
      if (Number.isFinite(declaredLen) && declaredLen > SYNC_MAX_PAYLOAD_BYTES + 1024) {
        return jsonError(413, 'Sync payload too large');
      }
      const { text: rawBody, truncated } = await readTextWithLimit(
        request,
        SYNC_MAX_PAYLOAD_BYTES + 1024,
      );
      if (truncated || new TextEncoder().encode(rawBody).byteLength > SYNC_MAX_PAYLOAD_BYTES + 1024) {
        return jsonError(413, 'Sync payload too large');
      }
      let parsed: { payload?: unknown; updatedAtMs?: unknown };
      try {
        parsed = JSON.parse(rawBody) as { payload?: unknown; updatedAtMs?: unknown };
      } catch {
        return jsonError(400, 'Invalid JSON body');
      }
      if (
        !parsed ||
        typeof parsed.payload !== 'object' ||
        parsed.payload === null ||
        Array.isArray(parsed.payload)
      ) {
        return jsonError(400, 'Missing payload object');
      }
      const payloadJson = JSON.stringify(parsed.payload);
      if (new TextEncoder().encode(payloadJson).byteLength > SYNC_MAX_PAYLOAD_BYTES) {
        return jsonError(413, 'Sync payload exceeds 64 KB limit');
      }
      const nowMs = Date.now();
      const clientTs =
        typeof parsed.updatedAtMs === 'number' && Number.isFinite(parsed.updatedAtMs)
          ? Math.min(nowMs + 300_000, Math.max(0, Math.round(parsed.updatedAtMs)))
          : nowMs;

      await env.SYNC_DB.prepare(
        `INSERT INTO user_sync (sync_key_hash, auth_provider, payload_json, schema_version, updated_at_ms, created_at_ms)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(sync_key_hash) DO UPDATE SET
           payload_json = excluded.payload_json,
           schema_version = excluded.schema_version,
           updated_at_ms = excluded.updated_at_ms
         WHERE excluded.updated_at_ms >= user_sync.updated_at_ms`,
      )
        .bind(identity.hash, identity.provider, payloadJson, SYNC_SCHEMA_VERSION, clientTs, nowMs)
        .run();

      const current = await env.SYNC_DB.prepare(
        'SELECT updated_at_ms FROM user_sync WHERE sync_key_hash = ?',
      )
        .bind(identity.hash)
        .first<{ updated_at_ms: number }>();

      return new Response(
        JSON.stringify({
          ok: true,
          updatedAtMs: current?.updated_at_ms ?? clientTs,
          schemaVersion: SYNC_SCHEMA_VERSION,
        }),
        { status: 200, headers: jsonHeaders },
      );
    }

    // DELETE: borrado inmediato e irreversible de los datos en la nube (requisito Play/App Store)
    await env.SYNC_DB.prepare('DELETE FROM user_sync WHERE sync_key_hash = ?')
      .bind(identity.hash)
      .run();

    return new Response(JSON.stringify({ ok: true, deleted: true }), {
      status: 200,
      headers: jsonHeaders,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        event: 'cloud_sync_error',
        method: request.method,
        message: err instanceof Error ? err.message : 'unknown',
      }),
    );
    return jsonError(500, 'Sync storage error');
  }
}

const AVALANCHE_CACHE_SECONDS = 10800; // 3 horas
const AVALANCHE_NO_COV_CACHE_SECONDS = 86400; // 24 horas

type AvalancheDangerNum = 1 | 2 | 3 | 4 | 5;

function caamlRatingToNum(val: string | undefined): AvalancheDangerNum | null {
  switch ((val ?? '').toLowerCase()) {
    case 'low':
      return 1;
    case 'moderate':
      return 2;
    case 'considerable':
      return 3;
    case 'high':
      return 4;
    case 'very_high':
      return 5;
    default:
      return null;
  }
}

function parseAemetDangerFromText(text: string): AvalancheDangerNum | null {
  const upper = text.toUpperCase();
  if (/(?:PELIGRO|PERILL|RIESGO)[\s\S]{0,40}MUY FUERTE|\b5\s*[-–/]\s*5\b|\bGRADO\s*5\b/.test(upper)) return 5;
  if (/(?:PELIGRO|PERILL|RIESGO)[\s\S]{0,40}FUERTE|\b4\s*[-–/]\s*5\b|\bGRADO\s*4\b/.test(upper)) return 4;
  if (/(?:PELIGRO|PERILL|RIESGO)[\s\S]{0,40}NOTABLE|\b3\s*[-–/]\s*5\b|\bGRADO\s*3\b/.test(upper)) return 3;
  if (/(?:PELIGRO|PERILL|RIESGO)[\s\S]{0,40}LIMITADO|\b2\s*[-–/]\s*5\b|\bGRADO\s*2\b/.test(upper)) return 2;
  if (/(?:PELIGRO|PERILL|RIESGO)[\s\S]{0,40}D[EÉ]BIL|\b1\s*[-–/]\s*5\b|\bGRADO\s*1\b/.test(upper)) return 1;
  return null;
}

/**
 * Boletines oficiales regionales de aludes (0 €/mes, caché perimetral 3 h):
 * - Noruega (Varsom / NVE v6.3.0 por coordenadas exactas)
 * - EUREGIO Tirol/Alto Adigio/Trentino (Albina CAAML v6 JSON → enlace o máximo conservador)
 * - Pirineos / Val d'Aran (AEMET OpenData si existe secret AEMET_API_KEY + enlaces oficiales Lauegi/ICGC)
 * - Suiza (SLF enlace oficial / CAAML)
 * - Resto del mundo: `no_coverage` (nunca inventa datos ni nivel de peligro)
 */
async function handleAvalancheLookup(
  request: Request,
  url: URL,
  env: Env,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = parseFiniteParam(url.searchParams, 'lat');
  const rawLon = parseFiniteParam(url.searchParams, 'lon');
  const rawLang = (url.searchParams.get('lang') ?? 'en').slice(0, 2).toLowerCase();
  const lang = /^(es|ca|en|fr|de|no|it|oc)$/.test(rawLang) ? rawLang : 'en';

  if (
    rawLat === null ||
    rawLon === null ||
    rawLat < -90 ||
    rawLat > 90 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const lat = rawLat.toFixed(2);
  const lon = rawLon.toFixed(2);
  const latNum = Number(lat);
  const lonNum = Number(lon);

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/avalanche?lat=${lat}&lon=${lon}&lang=${lang}`,
    { method: 'GET' },
  );
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-MoonWalker-Cache', 'HIT');
    for (const [k, v] of Object.entries(CORS_HEADERS)) hitHeaders.set(k, v);
    return new Response(cached.body, { status: cached.status, headers: hitHeaders });
  }

  const replyJson = (
    payload: Record<string, unknown>,
    maxAgeSec: number,
    shouldCache = true,
  ): Response => {
    const res = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': shouldCache ? `public, max-age=${maxAgeSec}` : 'public, max-age=60',
        'X-MoonWalker-Cache': 'MISS',
        ...CORS_HEADERS,
      },
    });
    if (shouldCache) {
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  };

  // 1) Noruega — Varsom / NVE (sin API key, precisión por coordenadas)
  if (latNum >= 57.9 && latNum <= 71.3 && lonNum >= 4.5 && lonNum <= 31.5) {
    const today = new Date().toISOString().slice(0, 10);
    const nveLang = lang === 'no' ? '1' : '2';
    const nveUrl = `https://api01.nve.no/hydrology/forecast/avalanche/v6.3.0/api/AvalancheWarningByCoordinates/Simple/${lat}/${lon}/${nveLang}/${today}/${today}`;
    try {
      const res = await fetchWithTimeout(
        nveUrl,
        { headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' } },
        6000,
      );
      if (res.ok) {
        const list = (await res.json()) as Array<{
          DangerLevel?: string | number;
          RegionName?: string;
          MainText?: string;
          ValidFrom?: string;
          ValidTo?: string;
          PublishTime?: string;
        }>;
        const item = Array.isArray(list) ? list[0] : undefined;
        const dlNum = Number(item?.DangerLevel ?? 0);
        if (item && Number.isFinite(dlNum) && dlNum >= 1 && dlNum <= 5) {
          return replyJson(
            {
              status: 'active',
              provider: 'varsom',
              attribution: 'NVE / Varsom',
              dangerLevel: dlNum as AvalancheDangerNum,
              regionName: item.RegionName ?? null,
              summary: typeof item.MainText === 'string' ? item.MainText.slice(0, 260) : null,
              validFrom: item.ValidFrom ?? null,
              validTo: item.ValidTo ?? null,
              sourceUrl: 'https://www.varsom.no/en/avalanche-bulletins/',
            },
            AVALANCHE_CACHE_SECONDS,
          );
        }
      }
    } catch {
      // cae a link oficial
    }
    return replyJson(
      {
        status: 'link_only',
        provider: 'varsom',
        attribution: 'NVE / Varsom',
        dangerLevel: null,
        regionName: null,
        summary: null,
        validFrom: null,
        validTo: null,
        sourceUrl: 'https://www.varsom.no/en/avalanche-bulletins/',
      },
      60,
      false,
    );
  }

  // 2) EUREGIO (Tirol, Alto Adigio, Trentino) — Albina CAAML v6 JSON
  if (latNum >= 45.65 && latNum <= 47.8 && lonNum >= 10.0 && lonNum <= 12.9) {
    const albLang = ['de', 'it', 'en', 'fr', 'es', 'ca', 'oc'].includes(lang) ? lang : 'en';
    const albUrl = `https://static.avalanche.report/bulletins/latest/EUREGIO_${albLang}_CAAMLv6.json`;
    try {
      const res = await fetchWithTimeout(
        albUrl,
        { headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' } },
        6000,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          bulletins?: Array<{
            dangerRatings?: Array<{ mainValue?: string }>;
            validTime?: { startTime?: string; endTime?: string };
            avalancheActivity?: { highlights?: string };
          }>;
        };
        const bulletins = Array.isArray(data.bulletins) ? data.bulletins : [];
        let maxLevel: AvalancheDangerNum | null = null;
        let validFrom: string | null = null;
        let validTo: string | null = null;
        for (const b of bulletins) {
          for (const dr of b.dangerRatings ?? []) {
            const lvl = caamlRatingToNum(dr.mainValue);
            if (lvl && (!maxLevel || lvl > maxLevel)) maxLevel = lvl;
          }
          if (!validFrom && b.validTime?.startTime) validFrom = b.validTime.startTime;
          if (!validTo && b.validTime?.endTime) validTo = b.validTime.endTime;
        }
        // Como el JSON agrupa varias subregiones sin polígono de corte exacto en edge,
        // devolvemos estado `link_only` si hay duda, o el máximo regional marcado explícitamente.
        return replyJson(
          {
            status: 'link_only',
            provider: 'albina_euregio',
            attribution: 'EAWS / avalanche.report (EUREGIO)',
            dangerLevel: null,
            regionalMaxLevel: maxLevel,
            regionName: 'EUREGIO (Tyrol · South Tyrol · Trentino)',
            summary: null,
            validFrom,
            validTo,
            sourceUrl: 'https://avalanche.report/bulletin/latest',
          },
          AVALANCHE_CACHE_SECONDS,
        );
      }
    } catch {
      // cae a link oficial
    }
    return replyJson(
      {
        status: 'link_only',
        provider: 'albina_euregio',
        attribution: 'EAWS / avalanche.report',
        dangerLevel: null,
        regionName: 'EUREGIO',
        summary: null,
        validFrom: null,
        validTo: null,
        sourceUrl: 'https://avalanche.report/bulletin/latest',
      },
      60,
      false,
    );
  }

  // 3) Val d'Aran (Lauegi) y Pirineos (AEMET OpenData si existe secret AEMET_API_KEY)
  const isValAran = latNum >= 42.6 && latNum <= 42.95 && lonNum >= 0.6 && lonNum <= 1.08;
  const isPyrenees = latNum >= 41.8 && latNum <= 43.3 && lonNum >= -2.0 && lonNum <= 3.3;
  if (isValAran || isPyrenees) {
    if (env.AEMET_API_KEY) {
      const area = lonNum >= 0.6 ? '0' : '1'; // 0: Pirineo Catalán · 1: Navarro/Aragonés
      try {
        const metaRes = await fetchWithTimeout(
          `https://opendata.aemet.es/opendata/api/prediccion/especifica/nivologica/${area}?api_key=${encodeURIComponent(env.AEMET_API_KEY)}`,
          { headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' } },
          6000,
        );
        if (metaRes.ok) {
          const meta = (await metaRes.json()) as { estado?: number; datos?: string };
          let safeAemetDataUrl: string | null = null;
          if (meta.estado === 200 && typeof meta.datos === 'string') {
            try {
              const parsedMetaUrl = new URL(meta.datos);
              if (
                parsedMetaUrl.protocol === 'https:' &&
                (parsedMetaUrl.hostname === 'opendata.aemet.es' ||
                  parsedMetaUrl.hostname.endsWith('.aemet.es'))
              ) {
                safeAemetDataUrl = parsedMetaUrl.toString();
              }
            } catch {
              safeAemetDataUrl = null;
            }
          }
          if (safeAemetDataUrl) {
            const dataRes = await fetchWithTimeout(
              safeAemetDataUrl,
              { headers: { 'User-Agent': MET_NORWAY_USER_AGENT } },
              6000,
            );
            if (dataRes.ok) {
              const { text: rawText } = await readTextWithLimit(dataRes, 256_000);
              const dl = parseAemetDangerFromText(rawText);
              const regionName = isValAran
                ? "Val d'Aran / Pirineo Catalán"
                : area === '0'
                  ? 'Pirineo Catalán'
                  : 'Pirineo Navarro y Aragonés';
              return replyJson(
                {
                  status: dl ? 'active' : 'link_only',
                  provider: 'aemet',
                  attribution: 'AEMET OpenData',
                  dangerLevel: dl,
                  regionName,
                  summary: rawText.replace(/\s+/g, ' ').trim().slice(0, 260) || null,
                  validFrom: new Date().toISOString(),
                  validTo: null,
                  sourceUrl: isValAran
                    ? 'https://www.lauegi.report/'
                    : 'https://www.aemet.es/es/eltiempo/prediccion/montana/nivologica',
                },
                AVALANCHE_CACHE_SECONDS,
              );
            }
          }
        }
      } catch {
        // cae a link oficial
      }
    }

    return replyJson(
      {
        status: 'link_only',
        provider: isValAran ? 'lauegi' : 'icgc_aemet',
        attribution: isValAran ? "Lauegi · Conselh Generau d'Aran" : 'AEMET / ICGC',
        dangerLevel: null,
        regionName: isValAran ? "Val d'Aran" : 'Pirineos',
        summary: null,
        validFrom: null,
        validTo: null,
        sourceUrl: isValAran
          ? 'https://www.lauegi.report/'
          : 'https://www.aemet.es/es/eltiempo/prediccion/montana/nivologica',
      },
      AVALANCHE_CACHE_SECONDS,
    );
  }

  // 4) Suiza — SLF (enlace oficial seguro hasta mapear polígono cantonal)
  if (latNum >= 45.8 && latNum <= 47.85 && lonNum >= 5.95 && lonNum <= 10.5) {
    return replyJson(
      {
        status: 'link_only',
        provider: 'slf',
        attribution: 'SLF (Switzerland)',
        dangerLevel: null,
        regionName: 'Swiss Alps',
        summary: null,
        validFrom: null,
        validTo: null,
        sourceUrl: 'https://www.slf.ch/en/avalanche-bulletin-and-snow-situation.html',
      },
      AVALANCHE_CACHE_SECONDS,
    );
  }

  // 5) Resto del mundo: sin API pública unificada
  return replyJson(
    {
      status: 'no_coverage',
      provider: null,
      attribution: null,
      dangerLevel: null,
      regionName: null,
      summary: null,
      validFrom: null,
      validTo: null,
      sourceUrl: 'https://www.avalanches.org/',
    },
    AVALANCHE_NO_COV_CACHE_SECONDS,
  );
}

const MARINE_CACHE_SECONDS = 10_800; // 3 h (oleaje/corriente cambia de forma suave)
const MARINE_NO_DATA_CACHE_SECONDS = 86_400; // 24 h para zonas claramente de interior

interface WorkerMarinePoint {
  timestampUtcMs: number;
  waveHeightM?: number;
  wavePeriodS?: number;
  waveDirectionDeg?: number;
  swellWaveHeightM?: number;
  windWaveHeightM?: number;
  seaSurfaceTempC?: number;
  oceanCurrentMs?: number;
  seaLevelM?: number;
}

/**
 * Proxy perimetral de condiciones marítimas (0 €/mes):
 * 1) En Atlántico Norte / Mar del Norte / Noruega / Barents consulta primero MET Norway Oceanforecast 2.0 (CC BY 4.0 comercial).
 * 2) Globalmente (y como fallback) consulta Open-Meteo Marine API (olas, período, swell, SST, corriente, nivel).
 * Devuelve `no_marine_data` si el punto es de interior para que la app nunca invente olas en tierra.
 */
async function handleMarineLookup(
  request: Request,
  url: URL,
  ctx: WorkerExecutionContext,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed');
  }

  const rawLat = parseFiniteParam(url.searchParams, 'lat');
  const rawLon = parseFiniteParam(url.searchParams, 'lon');
  if (
    rawLat === null ||
    rawLon === null ||
    rawLat < -90 ||
    rawLat > 90 ||
    rawLon < -180 ||
    rawLon > 180
  ) {
    return jsonError(400, 'Invalid lat/lon coordinates');
  }

  const lat = rawLat.toFixed(2);
  const lon = rawLon.toFixed(2);
  const latNum = Number(lat);
  const lonNum = Number(lon);

  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(
    `https://moonwalker-cache.internal/api/marine?lat=${lat}&lon=${lon}`,
    { method: 'GET' },
  );
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-MoonWalker-Cache', 'HIT');
    return new Response(cached.body, { status: cached.status, headers: hitHeaders });
  }

  const replyJson = (
    payload: Record<string, unknown>,
    maxAgeSec: number,
    shouldCache = true,
  ): Response => {
    const res = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': shouldCache ? `public, max-age=${maxAgeSec}` : 'public, max-age=60',
        'X-MoonWalker-Cache': 'MISS',
        ...CORS_HEADERS,
      },
    });
    if (shouldCache) {
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
    }
    return res;
  };

  let hadUpstreamError = false;

  // 1) Cobertura preferente comercial 0 €/mes: MET Norway Oceanforecast 2.0 (norte de Europa / Noruega)
  const inMetOceanBox = latNum >= 50.0 && latNum <= 78.0 && lonNum >= -15.0 && lonNum <= 45.0;
  if (inMetOceanBox) {
    try {
      const metUrl = `https://api.met.no/weatherapi/oceanforecast/2.0/complete?lat=${lat}&lon=${lon}`;
      const res = await fetchWithTimeout(
        metUrl,
        { headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' } },
        6000,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          properties?: {
            timeseries?: Array<{
              time?: string;
              data?: {
                instant?: {
                  details?: {
                    sea_surface_wave_height?: number;
                    sea_surface_wave_from_direction?: number;
                    sea_water_speed?: number;
                    sea_water_temperature?: number;
                  };
                };
              };
            }>;
          };
        };
        const series = data.properties?.timeseries ?? [];
        const points: WorkerMarinePoint[] = [];
        for (const item of series) {
          if (!item.time) continue;
          const ts = Date.parse(item.time);
          if (!Number.isFinite(ts)) continue;
          const d = item.data?.instant?.details;
          if (!d) continue;
          const pt: WorkerMarinePoint = { timestampUtcMs: ts };
          if (typeof d.sea_surface_wave_height === 'number' && Number.isFinite(d.sea_surface_wave_height)) {
            pt.waveHeightM = Number(d.sea_surface_wave_height.toFixed(2));
          }
          if (typeof d.sea_surface_wave_from_direction === 'number' && Number.isFinite(d.sea_surface_wave_from_direction)) {
            pt.waveDirectionDeg = Math.round(d.sea_surface_wave_from_direction);
          }
          if (typeof d.sea_water_speed === 'number' && Number.isFinite(d.sea_water_speed)) {
            pt.oceanCurrentMs = Number(d.sea_water_speed.toFixed(2));
          }
          if (typeof d.sea_water_temperature === 'number' && Number.isFinite(d.sea_water_temperature)) {
            pt.seaSurfaceTempC = Number(d.sea_water_temperature.toFixed(1));
          }
          if (pt.waveHeightM !== undefined || pt.seaSurfaceTempC !== undefined) {
            points.push(pt);
          }
        }
        if (points.length > 0) {
          return replyJson(
            {
              status: 'active',
              provider: 'met_norway_ocean',
              attribution: 'MET Norway Oceanforecast 2.0 (CC BY 4.0)',
              fetchedAtUtcMs: Date.now(),
              points,
            },
            MARINE_CACHE_SECONDS,
            true,
          );
        }
      } else if (res.status >= 500) {
        hadUpstreamError = true;
      }
    } catch {
      hadUpstreamError = true;
    }
  }

  // 2) Cobertura global: Open-Meteo Marine API (incluye período, swell, ola de viento, SST y nivel del mar)
  try {
    const omUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}` +
      `&hourly=wave_height,wave_period,wave_direction,swell_wave_height,wind_wave_height,sea_surface_temperature,ocean_current_velocity,sea_level_height_msl` +
      `&forecast_days=7&past_days=1&timezone=UTC`;
    const res = await fetchWithTimeout(
      omUrl,
      { headers: { 'User-Agent': MET_NORWAY_USER_AGENT, Accept: 'application/json' } },
      6500,
    );
    if (res.ok) {
      const raw = (await res.json()) as {
        hourly_units?: {
          ocean_current_velocity?: string;
        };
        hourly?: {
          time?: string[];
          wave_height?: Array<number | null>;
          wave_period?: Array<number | null>;
          wave_direction?: Array<number | null>;
          swell_wave_height?: Array<number | null>;
          wind_wave_height?: Array<number | null>;
          sea_surface_temperature?: Array<number | null>;
          ocean_current_velocity?: Array<number | null>;
          sea_level_height_msl?: Array<number | null>;
        };
      };
      const curUnit = (raw.hourly_units?.ocean_current_velocity ?? 'km/h').toLowerCase();
      const curToMs = curUnit.includes('km/h')
        ? 1 / 3.6
        : curUnit.includes('kn')
          ? 1 / 1.94384
          : curUnit.includes('mph')
            ? 0.44704
            : 1;
      const times = raw.hourly?.time ?? [];
      const h = raw.hourly ?? {};
      const points: WorkerMarinePoint[] = [];
      for (let i = 0; i < times.length; i += 1) {
        const iso = times[i].endsWith('Z') ? times[i] : `${times[i]}Z`;
        const ts = Date.parse(iso);
        if (!Number.isFinite(ts)) continue;
        const pt: WorkerMarinePoint = { timestampUtcMs: ts };
        const n = (arr?: Array<number | null>) =>
          typeof arr?.[i] === 'number' && Number.isFinite(arr[i]!) ? arr[i]! : undefined;
        const wh = n(h.wave_height);
        const wp = n(h.wave_period);
        const wd = n(h.wave_direction);
        const sw = n(h.swell_wave_height);
        const ww = n(h.wind_wave_height);
        const sst = n(h.sea_surface_temperature);
        const cur = n(h.ocean_current_velocity);
        const lvl = n(h.sea_level_height_msl);
        if (wh !== undefined) pt.waveHeightM = Number(wh.toFixed(2));
        if (wp !== undefined) pt.wavePeriodS = Number(wp.toFixed(1));
        if (wd !== undefined) pt.waveDirectionDeg = Math.round(wd);
        if (sw !== undefined) pt.swellWaveHeightM = Number(sw.toFixed(2));
        if (ww !== undefined) pt.windWaveHeightM = Number(ww.toFixed(2));
        if (sst !== undefined) pt.seaSurfaceTempC = Number(sst.toFixed(1));
        if (cur !== undefined) pt.oceanCurrentMs = Number((cur * curToMs).toFixed(2));
        if (lvl !== undefined) pt.seaLevelM = Number(lvl.toFixed(2));
        if (pt.waveHeightM !== undefined || pt.seaSurfaceTempC !== undefined) {
          points.push(pt);
        }
      }
      if (points.length > 0) {
        return replyJson(
          {
            status: 'active',
            provider: 'open_meteo_marine',
            attribution: 'Open-Meteo Marine (CC BY 4.0)',
            fetchedAtUtcMs: Date.now(),
            points,
          },
          MARINE_CACHE_SECONDS,
          true,
        );
      }
      return replyJson(
        {
          status: 'no_marine_data',
          provider: null,
          attribution: null,
          fetchedAtUtcMs: Date.now(),
          points: [],
        },
        MARINE_NO_DATA_CACHE_SECONDS,
        true,
      );
    }
    if (res.status === 400 || res.status === 404) {
      return replyJson(
        {
          status: 'no_marine_data',
          provider: null,
          attribution: null,
          fetchedAtUtcMs: Date.now(),
          points: [],
        },
        MARINE_NO_DATA_CACHE_SECONDS,
        true,
      );
    }
    hadUpstreamError = true;
  } catch {
    hadUpstreamError = true;
  }

  return replyJson(
    {
      status: hadUpstreamError ? 'unavailable' : 'no_marine_data',
      provider: null,
      attribution: null,
      fetchedAtUtcMs: Date.now(),
      points: [],
    },
    hadUpstreamError ? 60 : MARINE_NO_DATA_CACHE_SECONDS,
    !hadUpstreamError,
  );
}

export default {
  async fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    const isApi = url.pathname.startsWith('/api/');
    const isSync = url.pathname === '/api/sync';
    let apiRes: Response | null = null;

    if (isSync) {
      apiRes = await handleCloudSync(request, env);
    } else if (url.pathname === '/api/weather') {
      apiRes = await handleWeatherProxy(request, url, ctx);
    } else if (url.pathname === '/api/aurora') {
      apiRes = await handleAuroraLookup(request, url, ctx);
    } else if (url.pathname === '/api/avalanche') {
      apiRes = await handleAvalancheLookup(request, url, env, ctx);
    } else if (url.pathname === '/api/marine') {
      apiRes = await handleMarineLookup(request, url, ctx);
    } else if (url.pathname === '/api/horizon') {
      apiRes = await handleHorizonProxy(request, url, ctx);
    } else if (url.pathname === '/api/geo') {
      apiRes = handleGeoLookup(request);
    } else if (url.pathname === '/api/ephemerides.ics') {
      apiRes = await handleEphemeridesIcs(request, url, ctx);
    } else if (url.pathname === '/api/reverse-geo') {
      apiRes = await handleReverseGeo(request, url, ctx);
    } else if (url.pathname === '/api/canopy') {
      apiRes = await handleCanopyLookup(request, url, ctx);
    } else if (url.pathname === '/api/hazards') {
      apiRes = await handleHazardsLookup(request, url, ctx);
    } else if (url.pathname === '/api/resolve-route') {
      apiRes = await handleResolveRoute(request, url, ctx);
    }

    if (apiRes && isApi) {
      return applyResponseSecurityHeaders(apiRes, request, isSync);
    }

    return env.ASSETS.fetch(request);
  },
};
