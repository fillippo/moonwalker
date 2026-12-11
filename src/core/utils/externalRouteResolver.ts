/**
 * Resolvedor universal de rutas compartidas desde apps externas (Wikiloc, Komoot, AllTrails,
 * Google Maps, Strava, WhatsApp) sin necesidad de manipular archivos .gpx.
 *
 * Estrategia en 2 niveles (cero fallos):
 * 1. Analiza el texto y la URL compartidos; consulta `/api/resolve-route` para seguir redirecciones
 *    y extraer coordenadas, título y distancia/desnivel si la página pública los expone.
 * 2. Si el portal (ej. Wikiloc) bloquea consultas automáticas, extrae el título limpio del texto
 *    compartido y lo geocodifica con `searchLocationsByName` para ubicar la montaña/zona al instante.
 */

import { searchLocationsByName } from '@/core/network/openMeteoClient';
import type {
  ExternalRouteSourceApp,
  LinkedRouteSession,
} from '@/core/state/useMoonWalkerStore';
import type { SavedLocation } from '@/domain/models';

const RESOLVE_ROUTE_PROD = 'https://moonwalker.alvarvaillo.workers.dev/api/resolve-route';

export interface ParsedSharedRouteText {
  readonly url?: string;
  readonly sourceApp: ExternalRouteSourceApp;
  readonly sourceLabel: string;
  readonly cleanTitle: string;
  readonly inlineCoords?: { lat: number; lon: number };
}

function detectSourceApp(url?: string, rawText = ''): {
  app: ExternalRouteSourceApp;
  label: string;
} {
  const haystack = `${url ?? ''} ${rawText}`.toLowerCase();
  if (haystack.includes('wikiloc')) return { app: 'wikiloc', label: 'Wikiloc' };
  if (haystack.includes('komoot')) return { app: 'komoot', label: 'Komoot' };
  if (haystack.includes('alltrails')) return { app: 'alltrails', label: 'AllTrails' };
  if (haystack.includes('strava')) return { app: 'strava', label: 'Strava' };
  if (
    haystack.includes('maps.app.goo.gl') ||
    haystack.includes('google.com/maps') ||
    haystack.includes('goo.gl/maps') ||
    haystack.includes('maps.apple.com')
  ) {
    return { app: 'maps', label: 'Maps' };
  }
  return { app: 'external', label: 'Ruta' };
}

function extractInlineCoords(input: string): { lat: number; lon: number } | undefined {
  const patterns = [
    /@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
    /[?&](?:q|ll|center|destination)=(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/,
    /geo:(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
    /\b(-?\d{1,2}\.\d{4,})\s*,\s*(-?\d{1,3}\.\d{4,})\b/,
  ];
  for (const re of patterns) {
    const m = input.match(re);
    if (m) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        return { lat: Number(lat.toFixed(5)), lon: Number(lon.toFixed(5)) };
      }
    }
  }
  return undefined;
}

function cleanRouteTitle(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/¡?mira esta ruta en wikiloc!?/gi, ' ')
    .replace(/check out this trail on (?:wikiloc|alltrails|komoot)!?/gi, ' ')
    .replace(/ruta en wikiloc\s*[:-]?/gi, ' ')
    .replace(/\s*[-–|·]\s*(?:wikiloc|komoot|alltrails|strava|google maps).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
}

function titleFromUrlSlug(urlStr?: string): string {
  if (!urlStr) return '';
  try {
    const u = new URL(urlStr);
    const segments = u.pathname
      .split('/')
      .filter((s) => s.length > 2 && !/^(rutas|trail|tour|maps|place|es|en|fr|de)$/i.test(s));
    const slug = segments[segments.length - 1] ?? '';
    return decodeURIComponent(slug)
      .replace(/-\d{5,}$/, '')
      .replace(/[-_]+/g, ' ')
      .trim()
      .slice(0, 64);
  } catch {
    return '';
  }
}

export function parseSharedRouteText(text: string, subject = ''): ParsedSharedRouteText {
  const combined = `${subject} ${text}`.trim();
  const urlMatch = combined.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  const url = urlMatch ? urlMatch[0].replace(/[),.;!?]+$/, '') : undefined;
  const { app, label } = detectSourceApp(url, combined);
  const inlineCoords = extractInlineCoords(combined);
  const cleaned = cleanRouteTitle(subject || text) || cleanRouteTitle(text) || titleFromUrlSlug(url) || label;

  return {
    url,
    sourceApp: app,
    sourceLabel: label,
    cleanTitle: cleaned,
    inlineCoords,
  };
}

function resolveRouteApiBase(): string {
  if (typeof window !== 'undefined' && window.location?.hostname?.endsWith('.workers.dev')) {
    return '/api/resolve-route';
  }
  return RESOLVE_ROUTE_PROD;
}

interface WorkerResolvePayload {
  finalUrl?: string;
  title?: string | null;
  lat?: number | null;
  lon?: number | null;
  distanceKm?: number | null;
  elevationGainM?: number | null;
}

/**
 * Resuelve un texto/URL compartido desde Wikiloc/Komoot/AllTrails/Maps en una `LinkedRouteSession`
 * lista para activar el Modo Ruta vinculada en MoonWalker.
 */
export async function resolveSharedExternalRoute(
  text: string,
  subject: string | undefined,
  fallbackLocation: SavedLocation,
): Promise<LinkedRouteSession> {
  const parsed = parseSharedRouteText(text, subject);
  let name = parsed.cleanTitle;
  let sourceUrl = parsed.url;
  let lat: number | null = parsed.inlineCoords?.lat ?? null;
  let lon: number | null = parsed.inlineCoords?.lon ?? null;
  let distanceKm: number | undefined;
  let elevationGainM: number | undefined;
  let locationNeedsConfirm = false;

  // Nivel 1: resolver URL vía Cloudflare Worker (/api/resolve-route)
  if (parsed.url) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        `${resolveRouteApiBase()}?url=${encodeURIComponent(parsed.url)}`,
        { signal: controller.signal },
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as WorkerResolvePayload;
        if (data.finalUrl) sourceUrl = data.finalUrl;
        if (data.title) {
          const cleanedRemote = cleanRouteTitle(data.title);
          if (cleanedRemote.length >= 3) name = cleanedRemote;
        }
        if (typeof data.lat === 'number' && typeof data.lon === 'number') {
          lat = data.lat;
          lon = data.lon;
        }
        if (typeof data.distanceKm === 'number' && data.distanceKm > 0) {
          distanceKm = data.distanceKm;
        }
        if (typeof data.elevationGainM === 'number' && data.elevationGainM > 0) {
          elevationGainM = data.elevationGainM;
        }
      }
    } catch {
      // Continuar al fallback por geocodificación del título
    }
  }

  // Nivel 2: si el portal bloqueó el HTML o no tenía coordenadas, geocodificar el título limpio
  if (lat === null || lon === null) {
    locationNeedsConfirm = true;
    const queryCandidates = [
      name,
      // Últimas 2-3 palabras suelen contener la montaña/municipio ("Subida al Matagalls" -> "Matagalls")
      name.split(/\s+/).slice(-2).join(' '),
    ].filter((q) => q.length >= 3);

    for (const q of queryCandidates) {
      try {
        const hits = await searchLocationsByName(q);
        if (hits.length > 0) {
          lat = hits[0].latitude;
          lon = hits[0].longitude;
          break;
        }
      } catch {
        // probar siguiente candidato
      }
    }
  }

  const finalLat = lat ?? fallbackLocation.latitude;
  const finalLon = lon ?? fallbackLocation.longitude;

  let estimatedDurationMinutes: number | undefined;
  if (distanceKm !== undefined) {
    const rawHours = distanceKm / 3.8 + (elevationGainM ?? 0) / 500;
    estimatedDurationMinutes = Math.max(30, Math.min(480, Math.round((rawHours * 60) / 15) * 15));
  }

  return {
    id: `ext_${Date.now()}`,
    name: name || parsed.sourceLabel,
    sourceApp: parsed.sourceApp,
    sourceLabel: parsed.sourceLabel,
    sourceUrl,
    latitude: Number(finalLat.toFixed(4)),
    longitude: Number(finalLon.toFixed(4)),
    distanceKm,
    elevationGainM,
    estimatedDurationMinutes,
    locationNeedsConfirm,
  };
}
