import { describe, expect, it } from 'vitest';
import {
  GeospatialWeatherCache,
  NEARBY_HISTORY_MAX_KM,
  mergeWeatherHistory,
  type StorageLike,
} from '@/core/network/geospatialCache';
import type { WeatherData } from '@/domain/models';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    get length() {
      return map.size;
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
  };
}

function makeWeather(timestampUtcMs: number, cloudsPercent = 20): WeatherData {
  return {
    timestampUtcMs,
    cloudsPercent,
    visibilityMeters: 15_000,
    temperatureC: 10,
    windSpeedMs: 2,
    precipitationProbabilityPercent: 0,
    precipitationMm: 0,
    weatherCode: 1,
    severity: 'clear',
    precipitationType: 'none',
    isSevereWeather: false,
    isInterpolated: false,
    hasRealWeather: true,
  };
}

describe('GeospatialWeatherCache rolling 3-day history', () => {
  const HOUR_MS = 3_600_000;
  const DAY_MS = 24 * HOUR_MS;
  const baseNow = Date.UTC(2026, 11, 19, 12, 0, 0);

  it('merges past hours up to 4 days back and prefers incoming values on overlap', () => {
    const previous = [
      makeWeather(baseNow - 5 * DAY_MS, 99), // expired (>4d)
      makeWeather(baseNow - 2 * DAY_MS, 40),
      makeWeather(baseNow, 80),
    ];
    const incoming = [makeWeather(baseNow, 15), makeWeather(baseNow + HOUR_MS, 10)];
    const merged = mergeWeatherHistory(previous, incoming, baseNow);

    expect(merged).toHaveLength(3);
    expect(merged[0].timestampUtcMs).toBe(baseNow - 2 * DAY_MS);
    expect(merged[0].cloudsPercent).toBe(40);
    expect(merged[1].timestampUtcMs).toBe(baseNow);
    expect(merged[1].cloudsPercent).toBe(15); // overwritten by fresh forecast
  });

  it('borrows older history from the nearest cached location within 15 km only', () => {
    expect(NEARBY_HISTORY_MAX_KM).toBe(15);
    const cache = new GeospatialWeatherCache({ storage: createMemoryStorage() });

    // Taradell (41.874, 2.287) has 3 days of accumulated past hours
    cache.set(
      41.874,
      2.287,
      [makeWeather(baseNow - 3 * DAY_MS, 55), makeWeather(baseNow - 2 * DAY_MS, 30)],
      baseNow,
    );

    // Nearby (~8 km away, Vic) gets past history prepended on read
    const nearBase = [makeWeather(baseNow, 10)];
    const enrichedNear = cache.getHourlyWithNearbyHistory(41.93, 2.255, nearBase, baseNow);
    expect(enrichedNear.length).toBe(3);
    expect(enrichedNear[0].timestampUtcMs).toBe(baseNow - 3 * DAY_MS);
    expect(enrichedNear[2].timestampUtcMs).toBe(baseNow);

    // Far away (~55 km away, Barcelona) does NOT borrow Taradell's history
    const farBase = [makeWeather(baseNow, 5)];
    const enrichedFar = cache.getHourlyWithNearbyHistory(41.387, 2.17, farBase, baseNow);
    expect(enrichedFar).toEqual(farBase);
  });
});
