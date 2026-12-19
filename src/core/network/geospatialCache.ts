/**
 * Caché Geoespacial Persistida (equivalente web a Hive con TTL de 6 horas).
 *
 * - Clave indexada por coordenadas redondeadas a 2 decimales (~1.1 km):
 *   `weather_${lat.toFixed(2)}_${lon.toFixed(2)}`
 * - Espejo en memoria para lecturas instantáneas (0ms) al arrastrar el Time Scrubber.
 * - Conserva entradas expiradas como respaldo offline si no hay red en montaña.
 */

import { AstronomyConstants } from '@/core/constants/appConstants';
import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import { buildGeospatialCacheKey } from '@/core/utils/timeUtils';
import type { WeatherData } from '@/domain/models';

const STORAGE_PREFIX = 'mw_geo_cache::';
const MAX_CACHED_LOCATIONS = 20;
/** Retención de histórico meteorológico acumulado para poder retroceder 3 días (+margen de huso) */
export const WEATHER_HISTORY_RETENTION_MS = 4 * 24 * 60 * 60 * 1000;
/** Radio máximo (km) para aprovechar el histórico reciente de una ubicación cercana */
export const NEARBY_HISTORY_MAX_KM = 15;

export interface CachedWeatherEntry {
  readonly cacheKey: string;
  readonly fetchedAtUtcMs: number;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly hourly: readonly WeatherData[];
}

function parseCoordsFromCacheKey(cacheKey: string): { lat: number; lon: number } | null {
  const m = /^weather_(-?\d+(?:\.\d+)?)_(-?\d+(?:\.\d+)?)$/.exec(cacheKey);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon };
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Fusiona el histórico local previo con la nueva previsión descargada:
 * - Conserva horas pasadas dentro de los últimos 4 días (para poder retroceder 3 días en Pro).
 * - Sobrescribe cualquier hora solapada o futura con los datos frescos recién descargados.
 */
export function mergeWeatherHistory(
  previous: readonly WeatherData[],
  incoming: readonly WeatherData[],
  nowUtcMs: number = Date.now(),
): WeatherData[] {
  const cutoffUtcMs = nowUtcMs - WEATHER_HISTORY_RETENTION_MS;
  const byTime = new Map<number, WeatherData>();
  for (const item of previous) {
    if (item && Number.isFinite(item.timestampUtcMs) && item.timestampUtcMs >= cutoffUtcMs) {
      byTime.set(item.timestampUtcMs, item);
    }
  }
  for (const item of incoming) {
    if (item && Number.isFinite(item.timestampUtcMs) && item.timestampUtcMs >= cutoffUtcMs) {
      byTime.set(item.timestampUtcMs, item);
    }
  }
  return Array.from(byTime.values()).sort((a, b) => a.timestampUtcMs - b.timestampUtcMs);
}

export interface CacheLookupResult {
  readonly entry: CachedWeatherEntry;
  readonly isFresh: boolean;
  readonly ageMs: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

export class GeospatialWeatherCache {
  private readonly memory = new Map<string, CachedWeatherEntry>();
  private readonly ttlMs: number;
  private readonly storage: StorageLike | null;

  constructor(options?: { ttlMs?: number; storage?: StorageLike | null }) {
    this.ttlMs = options?.ttlMs ?? AstronomyConstants.WEATHER_CACHE_TTL_MS;
    this.storage =
      options?.storage !== undefined
        ? options.storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;
  }

  public getKey(latitude: number, longitude: number): string {
    return buildGeospatialCacheKey(latitude, longitude);
  }

  public get(
    latitude: number,
    longitude: number,
    nowUtcMs: number = Date.now(),
  ): CacheLookupResult | null {
    const cacheKey = this.getKey(latitude, longitude);
    let entry = this.memory.get(cacheKey);

    if (!entry && this.storage) {
      try {
        const raw = this.storage.getItem(`${STORAGE_PREFIX}${cacheKey}`);
        if (raw) {
          const parsed = JSON.parse(raw) as CachedWeatherEntry;
          if (
            parsed &&
            typeof parsed.fetchedAtUtcMs === 'number' &&
            Array.isArray(parsed.hourly) &&
            parsed.hourly.length > 0
          ) {
            entry = parsed;
            this.memory.set(cacheKey, entry);
          }
        }
      } catch {
        // Ignorar entrada corrupta en almacenamiento local
      }
    }

    if (!entry) return null;

    const ageMs = Math.max(0, nowUtcMs - entry.fetchedAtUtcMs);
    return {
      entry,
      isFresh: ageMs < this.ttlMs,
      ageMs,
    };
  }

  public set(
    latitude: number,
    longitude: number,
    hourly: readonly WeatherData[],
    fetchedAtUtcMs: number = Date.now(),
  ): CachedWeatherEntry {
    const cacheKey = this.getKey(latitude, longitude);
    const existing = this.get(latitude, longitude, fetchedAtUtcMs)?.entry;
    const mergedHourly = existing
      ? mergeWeatherHistory(existing.hourly, hourly, fetchedAtUtcMs)
      : mergeWeatherHistory([], hourly, fetchedAtUtcMs);
    const entry: CachedWeatherEntry = {
      cacheKey,
      fetchedAtUtcMs,
      latitude,
      longitude,
      hourly: mergedHourly.length > 0 ? mergedHourly : hourly,
    };

    this.memory.set(cacheKey, entry);

    if (this.storage) {
      try {
        this.storage.setItem(`${STORAGE_PREFIX}${cacheKey}`, JSON.stringify(entry));
        this.pruneOldEntries();
      } catch {
        // Si cuota llena, limpiar entradas antiguas e intentar una vez más
        this.pruneOldEntries(4);
        try {
          this.storage.setItem(`${STORAGE_PREFIX}${cacheKey}`, JSON.stringify(entry));
        } catch {
          // Mantener al menos en memoria
        }
      }
    }

    return entry;
  }

  /**
   * Enriquece (solo en lectura, sin contaminar la caché de la ubicación actual) con horas
   * pasadas acumuladas de la ubicación en caché más cercana dentro de `maxDistanceKm` (def. 15 km).
   */
  public getHourlyWithNearbyHistory(
    latitude: number,
    longitude: number,
    baseHourly: readonly WeatherData[],
    nowUtcMs: number = Date.now(),
    maxDistanceKm: number = NEARBY_HISTORY_MAX_KM,
  ): readonly WeatherData[] {
    if (baseHourly.length === 0) return baseHourly;
    const earliestBaseMs = baseHourly[0].timestampUtcMs;
    const cutoffUtcMs = nowUtcMs - WEATHER_HISTORY_RETENTION_MS;
    if (earliestBaseMs <= cutoffUtcMs + 60 * 60_000) return baseHourly;

    const candidates = new Map<string, CachedWeatherEntry>();
    for (const [k, v] of this.memory.entries()) {
      candidates.set(k, v);
    }
    if (this.storage) {
      try {
        for (let i = 0; i < this.storage.length; i += 1) {
          const storageKey = this.storage.key(i);
          if (!storageKey || !storageKey.startsWith(STORAGE_PREFIX)) continue;
          const cacheKey = storageKey.slice(STORAGE_PREFIX.length);
          if (candidates.has(cacheKey)) continue;
          const raw = this.storage.getItem(storageKey);
          if (!raw) continue;
          const parsed = JSON.parse(raw) as CachedWeatherEntry;
          if (parsed && Array.isArray(parsed.hourly) && parsed.hourly.length > 0) {
            candidates.set(cacheKey, parsed);
          }
        }
      } catch {
        // Ignorar errores de almacenamiento
      }
    }

    let bestDistanceKm = Infinity;
    let bestPastHours: WeatherData[] = [];

    for (const entry of candidates.values()) {
      const coords =
        typeof entry.latitude === 'number' && typeof entry.longitude === 'number'
          ? { lat: entry.latitude, lon: entry.longitude }
          : parseCoordsFromCacheKey(entry.cacheKey);
      if (!coords) continue;
      const distKm = haversineDistanceKm(latitude, longitude, coords.lat, coords.lon);
      if (distKm > maxDistanceKm || distKm >= bestDistanceKm) continue;

      const older = entry.hourly.filter(
        (h) =>
          h &&
          Number.isFinite(h.timestampUtcMs) &&
          h.timestampUtcMs >= cutoffUtcMs &&
          h.timestampUtcMs < earliestBaseMs,
      );
      if (older.length > 0) {
        bestDistanceKm = distKm;
        bestPastHours = older;
      }
    }

    if (bestPastHours.length === 0) return baseHourly;
    return mergeWeatherHistory(bestPastHours, baseHourly, nowUtcMs);
  }

  public clearAll(): void {
    this.memory.clear();
    if (!this.storage) return;
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < this.storage.length; i += 1) {
        const k = this.storage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        this.storage.removeItem(k);
      }
    } catch {
      // Ignorar
    }
  }

  private pruneOldEntries(maxKeep: number = MAX_CACHED_LOCATIONS): void {
    if (!this.storage) return;
    try {
      const items: Array<{ storageKey: string; fetchedAtUtcMs: number }> = [];
      for (let i = 0; i < this.storage.length; i += 1) {
        const storageKey = this.storage.key(i);
        if (!storageKey || !storageKey.startsWith(STORAGE_PREFIX)) continue;
        const raw = this.storage.getItem(storageKey);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw) as Partial<CachedWeatherEntry>;
          items.push({
            storageKey,
            fetchedAtUtcMs: typeof parsed.fetchedAtUtcMs === 'number' ? parsed.fetchedAtUtcMs : 0,
          });
        } catch {
          items.push({ storageKey, fetchedAtUtcMs: 0 });
        }
      }

      if (items.length <= maxKeep) return;
      items.sort((a, b) => b.fetchedAtUtcMs - a.fetchedAtUtcMs);
      for (const stale of items.slice(maxKeep)) {
        this.storage.removeItem(stale.storageKey);
      }
    } catch {
      // Ignorar
    }
  }
}

/** Instancia singleton de caché geoespacial para la app */
export const geospatialWeatherCache = new GeospatialWeatherCache();

/** Formatea una etiqueta amigable para el badge de frescura/offline de la HomeScreen */
export function formatCacheAgeBadge(
  source: 'live' | 'cache' | 'stale_cache' | 'offline_fallback',
  updatedAtUtcMs: number | null,
  nowUtcMs: number = Date.now(),
  lang: AppLanguage = getActiveLanguage(),
): string {
  const c = getTranslations(lang).cache;
  if (source === 'offline_fallback' || updatedAtUtcMs === null) {
    return c.offlineLocal;
  }
  const diffMin = Math.max(0, Math.round((nowUtcMs - updatedAtUtcMs) / 60_000));
  if (source === 'stale_cache') {
    const hours = Math.max(1, Math.round(diffMin / 60));
    return c.offlineStale(hours);
  }
  if (diffMin < 2) return c.updatedNow;
  if (diffMin < 60) return c.updatedMin(diffMin);
  const hours = Math.round(diffMin / 60);
  return c.updatedHours(hours);
}
