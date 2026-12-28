import { create } from 'zustand';
import type { MwNightProfile } from '@/core/utils/gpxNightProfile';

export interface SavedGpxRoute {
  readonly id: string;
  readonly name: string;
  readonly fileName: string;
  /** Aplicación de origen si se recibió mediante Compartir (ej. "Wikiloc", "Komoot", "WhatsApp"). */
  readonly sourceApp: string;
  /** Fecha y hora exacta (UTC ms) en que se compartió o importó la ruta. */
  readonly receivedAtUtcMs: number;
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly estimatedDurationMinutes: number;
  readonly startLat: number;
  readonly startLon: number;
  readonly centerLat: number;
  readonly centerLon: number;
  /** XML GPX compactado guardado en local para poder reanalizar offline con cualquier ajuste. */
  readonly xml: string;
  readonly detectedSpurCount?: number;
  readonly detectedSpurMeters?: number;
  /** Enlace original opcional (Wikiloc, Komoot, Strava, etc.) extraído del GPX si existía. */
  readonly sourceUrl?: string;
  /** Perfil nocturno estructurado `mw:night-v1` para mostrar insignias y avisos cruzados offline. */
  readonly nightProfile?: MwNightProfile | null;
}

export const SAVED_GPX_STORAGE_KEY = 'moonwalker_saved_gpx_v1';
export const MAX_SAVED_GPX_ROUTES = 20;
export const MAX_TOTAL_GPX_XML_CHARS = 2_200_000;
export const MAX_SINGLE_GPX_XML_CHARS = 900_000;

/**
 * Compacta un XML GPX sin pérdida de coordenadas ni elevación:
 * elimina comentarios XML y espacios/saltos de línea entre etiquetas (~30–50% menos tamaño).
 */
export function compactGpxXmlForStorage(xml: string): string {
  return xml
    .replace(/^\uFEFF/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .trim();
}

/**
 * Deduplica por nombre (insensible a mayúsculas) y distancia cercana (±0.05 km),
 * y aplica límite de cantidad y presupuesto total de almacenamiento local.
 */
export function pruneSavedGpxEntries(entries: readonly SavedGpxRoute[]): SavedGpxRoute[] {
  const sliced = entries.slice(0, MAX_SAVED_GPX_ROUTES);
  const kept: SavedGpxRoute[] = [];
  let totalChars = 0;

  for (const item of sliced) {
    const len = item.xml.length;
    if (len > MAX_SINGLE_GPX_XML_CHARS) {
      continue;
    }
    if (kept.length > 0 && totalChars + len > MAX_TOTAL_GPX_XML_CHARS) {
      break;
    }
    kept.push(item);
    totalChars += len;
  }

  return kept;
}

/**
 * Deduce un nombre de app origen legible si no vino del intent nativo (p. ej. por nombre de archivo).
 */
export function inferGpxSourceApp(sourceApp?: string, fileName?: string): string {
  const clean = (sourceApp ?? '').trim();
  if (clean) return clean;
  const f = (fileName ?? '').toLowerCase();
  if (f.includes('wikiloc')) return 'Wikiloc';
  if (f.includes('komoot')) return 'Komoot';
  if (f.includes('strava')) return 'Strava';
  if (f.includes('alltrails')) return 'AllTrails';
  if (f.includes('gaia')) return 'Gaia GPS';
  if (f.includes('outdooractive')) return 'Outdooractive';
  if (f.includes('gurumaps') || f.includes('guru_maps')) return 'Guru Maps';
  if (f.includes('footpath')) return 'Footpath';
  if (f.includes('garmin')) return 'Garmin';
  if (f.includes('suunto')) return 'Suunto';
  if (f.includes('polar')) return 'Polar';
  if (f.includes('coros')) return 'COROS';
  if (f.includes('twonav')) return 'TwoNav';
  if (f.includes('alpinequest')) return 'AlpineQuest';
  if (f.includes('osmand')) return 'OsmAnd';
  if (f.includes('orux')) return 'OruxMaps';
  return '';
}

function loadEntries(): SavedGpxRoute[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_GPX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedGpxRoute =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SavedGpxRoute).id === 'string' &&
        typeof (item as SavedGpxRoute).name === 'string' &&
        typeof (item as SavedGpxRoute).xml === 'string',
    );
  } catch {
    return [];
  }
}

function purgeRegenerableCaches(): void {
  try {
    const prefixes = ['mw_snow_cond_v1_', 'mw_marine_v1_', 'mw_avy_v1_', 'mw_horizon_v1::', 'mw_geo_cache::'];
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && prefixes.some((p) => k.startsWith(p))) {
        keys.push(k);
      }
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    // ignore
  }
}

function persistEntries(entries: readonly SavedGpxRoute[]): SavedGpxRoute[] {
  if (typeof window === 'undefined') return [...entries];
  let candidate = pruneSavedGpxEntries(entries);
  let cachesPurged = false;
  while (candidate.length > 0) {
    try {
      window.localStorage.setItem(SAVED_GPX_STORAGE_KEY, JSON.stringify(candidate));
      return candidate;
    } catch {
      // En el primer QuotaExceededError, purgar cachés regenerables antes de descartar rutas GPX
      if (!cachesPurged) {
        cachesPurged = true;
        purgeRegenerableCaches();
        continue;
      }
      candidate = candidate.slice(0, -1);
    }
  }
  if (entries.length === 0) {
    try {
      window.localStorage.removeItem(SAVED_GPX_STORAGE_KEY);
    } catch {
      // ignore
    }
    return [];
  }
  // Preservar las rutas previamente almacenadas en lugar de vaciar la biblioteca
  return loadEntries();
}

export interface SaveGpxRouteInput {
  readonly name: string;
  readonly fileName: string;
  readonly sourceApp?: string;
  readonly receivedAtUtcMs?: number;
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly estimatedDurationMinutes: number;
  readonly startLat: number;
  readonly startLon: number;
  readonly centerLat: number;
  readonly centerLon: number;
  readonly xml: string;
  readonly detectedSpurCount?: number;
  readonly detectedSpurMeters?: number;
  /** Enlace original opcional (Wikiloc, Komoot, Strava, etc.) extraído del GPX si existía. */
  readonly sourceUrl?: string;
  /** Perfil nocturno estructurado `mw:night-v1` para mostrar insignias y avisos cruzados offline. */
  readonly nightProfile?: MwNightProfile | null;
}

interface SavedGpxState {
  routes: SavedGpxRoute[];
  saveRoute: (input: SaveGpxRouteInput) => SavedGpxRoute | null;
  updateRouteMetadata: (params: {
    readonly id?: string;
    readonly matchName?: string;
    readonly matchDistanceKm?: number;
    readonly name: string;
    readonly xml: string;
    readonly nightProfile: MwNightProfile | null;
  }) => SavedGpxRoute | null;
  removeRoute: (id: string) => void;
  clearAllRoutes: () => void;
}

export const useSavedGpxStore = create<SavedGpxState>((set, get) => ({
  routes: loadEntries(),

  saveRoute: (input) => {
    const compactedXml = compactGpxXmlForStorage(input.xml);
    if (!compactedXml) return null;

    const normalizedName = input.name.trim().toLowerCase();
    const existing = get().routes;
    const matchIndex = existing.findIndex(
      (r) =>
        r.name.trim().toLowerCase() === normalizedName &&
        Math.abs(r.distanceKm - input.distanceKm) <= 0.05,
    );

    const prev = matchIndex >= 0 ? existing[matchIndex] : undefined;
    const resolvedSource =
      inferGpxSourceApp(input.sourceApp, input.fileName) || prev?.sourceApp || '';

    const entry: SavedGpxRoute = {
      id: prev?.id ?? `gpx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: input.name.trim() || prev?.name || 'Ruta GPX',
      fileName: input.fileName.trim() || prev?.fileName || 'ruta.gpx',
      sourceApp: resolvedSource,
      receivedAtUtcMs: input.receivedAtUtcMs ?? Date.now(),
      distanceKm: input.distanceKm,
      elevationGainM: input.elevationGainM,
      estimatedDurationMinutes: input.estimatedDurationMinutes,
      startLat: input.startLat,
      startLon: input.startLon,
      centerLat: input.centerLat,
      centerLon: input.centerLon,
      xml: compactedXml,
      detectedSpurCount: input.detectedSpurCount,
      detectedSpurMeters: input.detectedSpurMeters,
      ...(input.sourceUrl || prev?.sourceUrl
        ? { sourceUrl: input.sourceUrl || prev?.sourceUrl }
        : {}),
      ...(input.nightProfile !== undefined
        ? { nightProfile: input.nightProfile }
        : prev?.nightProfile
          ? { nightProfile: prev.nightProfile }
          : {}),
    };

    const withoutMatch =
      matchIndex >= 0 ? existing.filter((_, idx) => idx !== matchIndex) : existing;
    const persisted = persistEntries([entry, ...withoutMatch]);
    set({ routes: persisted });
    return entry;
  },

  updateRouteMetadata: ({ id, matchName, matchDistanceKm, name, xml, nightProfile }) => {
    const compactedXml = compactGpxXmlForStorage(xml);
    if (!compactedXml) return null;
    const existing = get().routes;
    const normName = (matchName ?? name).trim().toLowerCase();
    const matchIndex = existing.findIndex((r) => {
      if (id && r.id === id) return true;
      return (
        r.name.trim().toLowerCase() === normName &&
        typeof matchDistanceKm === 'number' &&
        Math.abs(r.distanceKm - matchDistanceKm) <= 0.05
      );
    });
    if (matchIndex < 0) return null;
    const prev = existing[matchIndex];
    const updated: SavedGpxRoute = {
      ...prev,
      name: name.trim() || prev.name,
      xml: compactedXml,
      nightProfile,
    };
    const next = existing.map((r, idx) => (idx === matchIndex ? updated : r));
    const persisted = persistEntries(next);
    set({ routes: persisted });
    return updated;
  },

  removeRoute: (id) => {
    const next = get().routes.filter((r) => r.id !== id);
    const persisted = persistEntries(next);
    set({ routes: persisted });
  },

  clearAllRoutes: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(SAVED_GPX_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    set({ routes: [] });
  },
}));
