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
const OPEN_TOPO_DATA_BASE = 'https://api.opentopodata.org/v1/aster30m';
const MET_NORWAY_USER_AGENT =
  'MoonWalker/1.2 (+https://moonwalker.alvarvaillo.workers.dev; alvarvaillo@gmail.com)';

const MIN_CACHE_SECONDS = 1800; // 30 min
const DEFAULT_CACHE_SECONDS = 3600; // 1 hora
const MAX_CACHE_SECONDS = 21600; // 6 horas
const HORIZON_CACHE_SECONDS = 2592000; // 30 días (el relieve no cambia)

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

export default {
  async fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/weather') {
      return handleWeatherProxy(request, url, ctx);
    }
    if (url.pathname === '/api/horizon') {
      return handleHorizonProxy(request, url, ctx);
    }
    if (url.pathname === '/api/geo') {
      return handleGeoLookup(request);
    }

    return env.ASSETS.fetch(request);
  },
};
