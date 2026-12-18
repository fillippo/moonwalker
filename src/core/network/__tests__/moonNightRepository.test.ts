import { describe, expect, it, vi } from 'vitest';
import {
  GeospatialWeatherCache,
  formatCacheAgeBadge,
  type StorageLike,
} from '@/core/network/geospatialCache';
import { MoonNightRepository } from '@/core/network/moonNightRepository';
import { classifyWmoWeatherCode } from '@/core/network/openMeteoClient';
import type { WeatherData } from '@/domain/models';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
    get length() {
      return store.size;
    },
    key: (i) => Array.from(store.keys())[i] ?? null,
  };
}

function makeForecastSeries(startUtcMs: number): WeatherData[] {
  const arr: WeatherData[] = [];
  for (let h = 0; h < 48; h += 1) {
    arr.push({
      timestampUtcMs: startUtcMs + h * 3_600_000,
      cloudsPercent: 10,
      visibilityMeters: 15_000,
      temperatureC: 9.0,
      windSpeedMs: 2.0,
      precipitationProbabilityPercent: 5,
      precipitationMm: 0,
      weatherCode: 0,
      severity: 'clear',
      isSevereWeather: false,
      isInterpolated: false,
    });
  }
  return arr;
}

describe('GeospatialWeatherCache & MoonNightRepository (Offline-First)', () => {
  it('indexa la clave geoespacial redondeada a 2 decimales (~1.1 km)', () => {
    const cache = new GeospatialWeatherCache({ storage: createMemoryStorage() });
    expect(cache.getKey(41.7731, 2.3822)).toBe('weather_41.77_2.38');
    expect(cache.getKey(41.7749, 2.3849)).toBe('weather_41.77_2.38');
  });

  it('respeta el TTL de 6 horas y mantiene entradas expiradas para respaldo offline', () => {
    const storage = createMemoryStorage();
    const ttlMs = 6 * 3_600_000;
    const cache = new GeospatialWeatherCache({ ttlMs, storage });
    const t0 = Date.UTC(2025, 0, 15, 18, 0, 0);

    cache.set(41.7731, 2.3822, makeForecastSeries(t0), t0);

    const fresh = cache.get(41.7731, 2.3822, t0 + 2 * 3_600_000);
    expect(fresh).not.toBeNull();
    expect(fresh!.isFresh).toBe(true);

    const expired = cache.get(41.7731, 2.3822, t0 + 7 * 3_600_000);
    expect(expired).not.toBeNull();
    expect(expired!.isFresh).toBe(false);
  });

  it('MoonNightRepository evita llamadas de red si la caché de 45 min está fresca y refresca al expirar', async () => {
    const storage = createMemoryStorage();
    const cache = new GeospatialWeatherCache({ storage });
    const t0 = Date.UTC(2025, 0, 15, 18, 0, 0);
    const fetchMock = vi.fn(async () => makeForecastSeries(t0));

    const repo = new MoonNightRepository({ cache, fetchHourly: fetchMock });

    const first = await repo.getWeatherHourlySeries(41.7731, 2.3822, { nowUtcMs: t0 });
    expect(first.source).toBe('live');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Segunda consulta a los 25 min -> sirve desde caché sin llamar a red
    const second = await repo.getWeatherHourlySeries(41.7731, 2.3822, {
      nowUtcMs: t0 + 25 * 60_000,
    });
    expect(second.source).toBe('cache');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Tercera consulta a la 1h (tras TTL de 45 min) -> refresca desde red con conexión
    const third = await repo.getWeatherHourlySeries(41.7731, 2.3822, {
      nowUtcMs: t0 + 60 * 60_000,
    });
    expect(third.source).toBe('live');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('cae a stale_cache si falla la red tras expirar el TTL, o a offline_fallback si no hay caché', async () => {
    const storage = createMemoryStorage();
    const cache = new GeospatialWeatherCache({ storage });
    const t0 = Date.UTC(2025, 0, 15, 18, 0, 0);

    // Caso 1: sin caché previa y sin red -> offline_fallback
    const failingFetch = vi.fn(async () => {
      throw new Error('Offline');
    });
    const offlineRepo = new MoonNightRepository({ cache, fetchHourly: failingFetch });
    const fallback = await offlineRepo.getWeatherHourlySeries(41.97, 2.41, { nowUtcMs: t0 });
    expect(fallback.source).toBe('offline_fallback');
    expect(fallback.hourly).toHaveLength(0);

    // Caso 2: con caché expirada y sin red -> stale_cache
    cache.set(41.77, 2.38, makeForecastSeries(t0), t0);
    const stale = await offlineRepo.getWeatherHourlySeries(41.77, 2.38, {
      nowUtcMs: t0 + 8 * 3_600_000,
    });
    expect(stale.source).toBe('stale_cache');
    expect(stale.hourly.length).toBeGreaterThan(0);
  });

  it('clasifica correctamente códigos WMO severos y formatea el badge de frescura', () => {
    expect(classifyWmoWeatherCode(95, 80)).toMatchObject({
      severity: 'storm',
      isSevereWeather: true,
    });
    expect(classifyWmoWeatherCode(75, 90)).toMatchObject({
      severity: 'snow',
      isSevereWeather: true,
    });
    expect(classifyWmoWeatherCode(0, 5)).toMatchObject({
      severity: 'clear',
      isSevereWeather: false,
    });
    expect(classifyWmoWeatherCode(61, 80, -1.5)).toMatchObject({
      severity: 'snow',
      isSevereWeather: false,
    });
    expect(classifyWmoWeatherCode(65, 90, -3.0)).toMatchObject({
      severity: 'snow',
      isSevereWeather: true,
    });

    const t0 = Date.UTC(2025, 0, 15, 20, 0, 0);
    expect(formatCacheAgeBadge('cache', t0 - 2 * 3_600_000, t0)).toBe('Actualizado hace 2h');
    expect(formatCacheAgeBadge('offline_fallback', null, t0)).toBe('Offline · Astronomía local');
  });
});
