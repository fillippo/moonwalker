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

import { getActiveLanguage } from '@/core/i18n/activeLanguage';
import {
  reverseGeocodeLocation,
  searchLocationsByName,
} from '@/core/network/openMeteoClient';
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
  /** Duración explícita detectada en el texto compartido (redondeada a pasos de 15 min, 30..480) */
  readonly inlineDurationMinutes?: number;
}

/**
 * Redondea cualquier duración de excursión a bloques prácticos de 15 min (rango 30 min – 8 h).
 */
export function roundActivityDurationMinutes(rawMinutes: number): number {
  return Math.max(30, Math.min(480, Math.round(rawMinutes / 15) * 15));
}

/**
 * Extrae una duración explícita (Wikiloc, Komoot, AllTrails, Strava, JSON-LD ISO-8601)
 * y la redondea a pasos de 15 min para preconfigurar la actividad nocturna.
 */
export function extractDurationMinutesFromText(input: string): number | undefined {
  if (!input) return undefined;

  // 1) ISO-8601 duration (ej. PT2H35M, PT3H, PT95M)
  const isoMatch = input.match(/\bPT(?:(\d{1,2})H)?(?:(\d{1,3})M)?(?:\d{1,2}S)?\b/i);
  if (isoMatch && (isoMatch[1] || isoMatch[2])) {
    const mins = (Number(isoMatch[1] ?? 0) * 60) + Number(isoMatch[2] ?? 0);
    if (mins >= 15 && mins <= 720) return roundActivityDurationMinutes(mins);
  }

  // 2) Horas + minutos ("2 h 35 min", "2h 45m", "3 horas 15 minutos", "2h30")
  const hmMatch = input.match(
    /\b(\d{1,2})\s*(?:horas?|hrs?|h)\s*(?:y\s*)?(\d{1,2})\s*(?:minutos?|mins?|m)?\b/i,
  );
  if (hmMatch) {
    const h = Number(hmMatch[1]);
    const m = Number(hmMatch[2]);
    if (h <= 12 && m < 60) {
      const total = h * 60 + m;
      if (total >= 15 && total <= 720) return roundActivityDurationMinutes(total);
    }
  }

  // 3) Formato reloj con unidad de duración ("03:20 h", "2:45 hrs", "02:30:00")
  const clockMatch =
    input.match(/\b(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*(?:horas?|hrs?|h)\b/i) ??
    input.match(/(?:duraci[oó]n|tiempo|duration|time|moving\s*time)[^0-9]{0,16}(\d{1,2}):([0-5]\d)\b/i);
  if (clockMatch) {
    const h = Number(clockMatch[1]);
    const m = Number(clockMatch[2]);
    if (h <= 12) {
      const total = h * 60 + m;
      if (total >= 15 && total <= 720) return roundActivityDurationMinutes(total);
    }
  }

  // 4) Horas decimales o enteras ("2,5 h", "3.5 horas", "2 h")
  const hoursOnlyMatch = input.match(/\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:horas?|hrs?|h)\b/i);
  if (hoursOnlyMatch) {
    const hours = Number(hoursOnlyMatch[1].replace(',', '.'));
    if (Number.isFinite(hours) && hours >= 0.4 && hours <= 12) {
      return roundActivityDurationMinutes(hours * 60);
    }
  }

  // 5) Solo minutos ("145 min", "90 minutos")
  const minsOnlyMatch = input.match(/\b(\d{2,3})\s*(?:minutos?|mins?|min)\b/i);
  if (minsOnlyMatch) {
    const mins = Number(minsOnlyMatch[1]);
    if (Number.isFinite(mins) && mins >= 20 && mins <= 720) {
      return roundActivityDurationMinutes(mins);
    }
  }

  return undefined;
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
  if (haystack.includes('gaia')) return { app: 'external', label: 'Gaia GPS' };
  if (haystack.includes('outdooractive')) return { app: 'external', label: 'Outdooractive' };
  if (haystack.includes('gurumaps') || haystack.includes('guru maps')) return { app: 'external', label: 'Guru Maps' };
  if (haystack.includes('footpath')) return { app: 'external', label: 'Footpath' };
  if (haystack.includes('garmin')) return { app: 'external', label: 'Garmin' };
  if (haystack.includes('suunto')) return { app: 'external', label: 'Suunto' };
  if (haystack.includes('coros')) return { app: 'external', label: 'COROS' };
  if (haystack.includes('polar')) return { app: 'external', label: 'Polar' };
  if (haystack.includes('twonav')) return { app: 'external', label: 'TwoNav' };
  if (haystack.includes('osmand')) return { app: 'external', label: 'OsmAnd' };
  if (haystack.includes('orux')) return { app: 'external', label: 'OruxMaps' };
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

/**
 * Decodifica entidades HTML numéricas decimales (`&#1071;` -> `Я`), hexadecimales (`&#x42F;`)
 * y nombradas (`&amp;`, `&quot;`, `&nbsp;`, etc.) para evitar textos rotos procedentes de portales externos.
 */
export function decodeHtmlEntities(raw: string): string {
  if (!raw || !raw.includes('&')) return raw;
  return raw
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
    // Eliminar fragmentos de entidad HTML truncados al final (ej. "&#", "&#10", "&am" por corte en origen)
    .replace(/&(?:#x?[0-9a-fA-F]{0,6}|[a-zA-Z]{1,10})?$/g, '')
    .trim();
}

function cleanRouteTitle(raw: string): string {
  return decodeHtmlEntities(raw)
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
  const inlineDurationMinutes = extractDurationMinutesFromText(combined);
  const cleaned = cleanRouteTitle(subject || text) || cleanRouteTitle(text) || titleFromUrlSlug(url) || label;

  return {
    url,
    sourceApp: app,
    sourceLabel: label,
    cleanTitle: cleaned,
    inlineCoords,
    inlineDurationMinutes,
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
  description?: string | null;
  lat?: number | null;
  lon?: number | null;
  locationName?: string | null;
  locationRegion?: string | null;
  distanceKm?: number | null;
  elevationGainM?: number | null;
  durationMinutes?: number | null;
}

/**
 * Resuelve un texto/URL compartido desde Wikiloc/Komoot/AllTrails/Maps en una `LinkedRouteSession`
 * lista para activar el Modo Ruta vinculada en MoonWalker.
 */
export async function resolveSharedExternalRoute(
  text: string,
  subject: string | undefined,
  fallbackLocation: SavedLocation,
  savedLocations: readonly SavedLocation[] = [],
): Promise<LinkedRouteSession> {
  const parsed = parseSharedRouteText(text, subject);
  const activeLang = getActiveLanguage();
  let name = parsed.cleanTitle;
  let sourceUrl = parsed.url;
  let lat: number | null = parsed.inlineCoords?.lat ?? null;
  let lon: number | null = parsed.inlineCoords?.lon ?? null;
  let locationName: string | undefined;
  let locationRegion: string | undefined;
  let locationTimeZone: string | undefined;
  let distanceKm: number | undefined;
  let elevationGainM: number | undefined;
  let remoteDurationMinutes: number | undefined;
  let locationNeedsConfirm = false;

  // Nivel 1: resolver URL vía Cloudflare Worker (/api/resolve-route)
  if (parsed.url) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        `${resolveRouteApiBase()}?url=${encodeURIComponent(parsed.url)}&lang=${encodeURIComponent(activeLang)}`,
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
        if (typeof data.locationName === 'string' && data.locationName.trim().length >= 2) {
          locationName = decodeHtmlEntities(data.locationName).trim();
        }
        if (typeof data.locationRegion === 'string' && data.locationRegion.trim().length >= 2) {
          locationRegion = decodeHtmlEntities(data.locationRegion).trim();
        }
        if (typeof data.distanceKm === 'number' && data.distanceKm > 0) {
          distanceKm = data.distanceKm;
        }
        if (typeof data.elevationGainM === 'number' && data.elevationGainM > 0) {
          elevationGainM = data.elevationGainM;
        }
        if (typeof data.durationMinutes === 'number' && data.durationMinutes >= 15) {
          remoteDurationMinutes = roundActivityDurationMinutes(data.durationMinutes);
        } else if (data.description) {
          remoteDurationMinutes = extractDurationMinutesFromText(decodeHtmlEntities(data.description));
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
      titleFromUrlSlug(sourceUrl),
    ].filter((q) => q.length >= 3);

    for (const q of queryCandidates) {
      try {
        const hits = await searchLocationsByName(q);
        if (hits.length > 0) {
          lat = hits[0].latitude;
          lon = hits[0].longitude;
          locationName = hits[0].name;
          locationRegion = hits[0].region;
          locationTimeZone = hits[0].timeZone;
          break;
        }
      } catch {
        // probar siguiente candidato
      }
    }
  }

  const finalLat = lat ?? fallbackLocation.latitude;
  const finalLon = lon ?? fallbackLocation.longitude;

  // Nivel 3: si ya existe una ubicación guardada muy cercana (< ~12 km), reutilizar su nombre limpio y zona horaria
  const nearbySaved = savedLocations.find(
    (loc) =>
      Math.abs(loc.latitude - finalLat) < 0.11 &&
      Math.abs(loc.longitude - finalLon) < 0.11 &&
      !loc.name.includes('&#'),
  );
  if (nearbySaved) {
    locationName = nearbySaved.name;
    locationRegion = nearbySaved.region;
    locationTimeZone = nearbySaved.timeZone;
  } else if (!locationName && lat !== null && lon !== null) {
    // Geocodificación inversa gratuita en el idioma del usuario (coordenadas -> localidad comprensible)
    const rev = await reverseGeocodeLocation(finalLat, finalLon, activeLang);
    if (rev) {
      locationName = rev.name;
      locationRegion = rev.region;
    }
  }

  if (!locationName) {
    locationName =
      lat === null || lon === null
        ? fallbackLocation.name
        : name || parsed.sourceLabel;
  }
  if (!locationRegion) {
    locationRegion =
      lat === null || lon === null ? fallbackLocation.region : parsed.sourceLabel;
  }

  let estimatedDurationMinutes: number | undefined =
    parsed.inlineDurationMinutes ?? remoteDurationMinutes;
  if (estimatedDurationMinutes === undefined && distanceKm !== undefined) {
    const rawHours = distanceKm / 3.8 + (elevationGainM ?? 0) / 500;
    estimatedDurationMinutes = roundActivityDurationMinutes(rawHours * 60);
  }

  return {
    id: `ext_${Date.now()}`,
    name: name || locationName || parsed.sourceLabel,
    locationName,
    locationRegion,
    timeZone: locationTimeZone,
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
