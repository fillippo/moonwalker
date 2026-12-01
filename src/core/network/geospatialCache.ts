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

export interface CachedWeatherEntry {
  readonly cacheKey: string;
  readonly fetchedAtUtcMs: number;
  readonly hourly: readonly WeatherData[];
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
    const entry: CachedWeatherEntry = {
      cacheKey,
      fetchedAtUtcMs,
      hourly,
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
