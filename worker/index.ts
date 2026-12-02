/**
 * Cloudflare Worker de MoonWalker:
 * - Proxy perimetral con caché para MET Norway Locationforecast 2.0 (CC BY 4.0 · uso comercial 0 €/mes)
 * - Inyecta el User-Agent obligatorio de MET Norway y redondea coordenadas a 2 decimales (~1,1 km)
 * - Sirve los assets estáticos de la PWA en cualquier otra ruta
 */

interface FetcherBinding {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface Env {
  ASSETS: FetcherBinding;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

const MET_NORWAY_BASE = 'https://api.met.no/weatherapi/locationforecast/2.0/complete';
const MET_NORWAY_USER_AGENT =
  'MoonWalker/1.1 (+https://moonwalker.alvarvaillo.workers.dev; alvarvaillo@gmail.com)';

const MIN_CACHE_SECONDS = 1800; // 30 min
const DEFAULT_CACHE_SECONDS = 3600; // 1 hora
const MAX_CACHE_SECONDS = 21600; // 6 horas

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Max-Age': '86400',
};

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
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
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        'User-Agent': MET_NORWAY_USER_AGENT,
        Accept: 'application/json',
      },
    });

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

export default {
  async fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/weather') {
      return handleWeatherProxy(request, url, ctx);
    }

    return env.ASSETS.fetch(request);
  },
};
