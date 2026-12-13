import { describe, expect, it } from 'vitest';
import { AstronomyConstants } from '@/core/constants/appConstants';
import { V18_STRINGS } from '@/core/i18n/v18Strings';
import { parseMetNorwayForecast } from '@/core/network/metNorwayClient';
import {
  calculateMoonWalkingScore,
  decomposeAtmosphereObstruction,
} from '@/core/utils/moonScoreCalculator';
import { buildProRouteReport } from '@/core/utils/routeReportBuilder';
import type { HourlyMoonEvaluation, MoonData, WeatherData } from '@/domain/models';

function makeMoon(overrides?: Partial<MoonData>): MoonData {
  const ts = Date.UTC(2026, 11, 15, 22, 0, 0);
  return {
    timestampUtcMs: ts,
    illuminationFraction: 0.9,
    illuminationPercent: 90,
    phase: 0.45,
    ageDays: 13.3,
    phaseName: 'Gibosa Creciente',
    isWaxing: true,
    position: {
      timestampUtcMs: ts,
      altitudeDeg: 45,
      azimuthDeg: 180,
      distanceKm: 380_000,
      parallacticAngleRad: 0,
      brightLimbAngleRad: 0,
      visualTiltRad: 0,
      trend: 'culminating',
    },
    moonriseUtcMs: ts - 3 * 3_600_000,
    moonsetUtcMs: ts + 6 * 3_600_000,
    sunAltitudeDeg: -30,
    nauticalDuskUtcMs: ts - 4 * 3_600_000,
    nauticalDawnUtcMs: ts + 8 * 3_600_000,
    ...overrides,
  };
}

function makeWeather(overrides?: Partial<WeatherData>): WeatherData {
  return {
    timestampUtcMs: Date.UTC(2026, 11, 15, 22, 0, 0),
    cloudsPercent: 10,
    visibilityMeters: 18_000,
    temperatureC: 8,
    feelsLikeC: 7,
    relativeHumidityPercent: 60,
    windSpeedMs: 2,
    windFromDirectionDeg: 180,
    precipitationProbabilityPercent: 0,
    precipitationMm: 0,
    weatherCode: 0,
    severity: 'clear',
    isSevereWeather: false,
    isInterpolated: false,
    hasRealWeather: true,
    ...overrides,
  };
}

describe('Atmosphere decomposition, cache TTL, Pro 3-segment report & legal i18n', () => {
  it('keeps connected cache TTL between 30 min and 60 min (45 min)', () => {
    expect(AstronomyConstants.WEATHER_CACHE_TTL_MS).toBeGreaterThanOrEqual(30 * 60 * 1000);
    expect(AstronomyConstants.WEATHER_CACHE_TTL_MS).toBeLessThanOrEqual(60 * 60 * 1000);
  });

  it('decouples valley fog from low clouds without double-counting (Taradell scenario)', () => {
    const parsed = parseMetNorwayForecast({
      properties: {
        timeseries: [
          {
            time: '2026-12-12T08:00:00Z',
            data: {
              instant: {
                details: {
                  air_temperature: 2.7,
                  cloud_area_fraction: 99.2,
                  cloud_area_fraction_low: 99.2,
                  cloud_area_fraction_medium: 0,
                  cloud_area_fraction_high: 0,
                  fog_area_fraction: 100,
                  relative_humidity: 99.6,
                  wind_speed: 1.2,
                },
              },
              next_1_hours: { summary: { symbol_code: 'fog' }, details: { precipitation_amount: 0 } },
            },
          },
        ],
      },
    });
    expect(parsed).toHaveLength(1);
    const atm = decomposeAtmosphereObstruction(parsed[0]);
    expect(atm.fogPercent).toBe(100);
    expect(atm.nonFogCloudsPercent).toBe(0);
    expect(atm.isFogDominant).toBe(true);
  });

  it('separates simultaneous clouds and fog (30% clouds + 50% fog)', () => {
    const atm = decomposeAtmosphereObstruction(
      makeWeather({
        cloudsPercent: 80,
        cloudLowPercent: 80,
        cloudMediumPercent: 0,
        cloudHighPercent: 0,
        fogPercent: 50,
        visibilityMeters: 1_500,
        severity: 'fog',
      }),
    );
    expect(atm.fogPercent).toBe(50);
    expect(atm.lowCloudsWithoutFogPercent).toBe(30);
    expect(atm.nonFogCloudsPercent).toBe(30);
  });

  it('weights high translucent cirrus lighter than dense low clouds', () => {
    const cirrusW = makeWeather({
      cloudsPercent: 80,
      cloudLowPercent: 0,
      cloudMediumPercent: 0,
      cloudHighPercent: 80,
      fogPercent: 0,
    });
    const lowW = makeWeather({
      cloudsPercent: 80,
      cloudLowPercent: 80,
      cloudMediumPercent: 0,
      cloudHighPercent: 0,
      fogPercent: 0,
    });
    const atmCirrus = decomposeAtmosphereObstruction(cirrusW);
    const atmLow = decomposeAtmosphereObstruction(lowW);
    expect(atmCirrus.isCirrusDominant).toBe(true);
    expect(atmCirrus.effectiveOpticalObstructionPercent).toBeLessThan(
      atmLow.effectiveOpticalObstructionPercent - 30,
    );

    const scoreCirrus = calculateMoonWalkingScore(makeMoon(), cirrusW).score;
    const scoreLow = calculateMoonWalkingScore(makeMoon(), lowW).score;
    expect(scoreCirrus).toBeGreaterThan(scoreLow);
  });

  it('builds a weighted Pro 3-segment report capturing clear -> cloudy -> clear variability', () => {
    const baseMs = Date.UTC(2026, 11, 15, 21, 0, 0);
    const cloudsPattern = [10, 10, 15, 85, 90, 80, 15, 10, 10];
    const evals: HourlyMoonEvaluation[] = cloudsPattern.map((c, idx) => {
      const ts = baseMs + idx * 15 * 60_000;
      const moon = makeMoon({
        timestampUtcMs: ts,
        position: { ...makeMoon().position, timestampUtcMs: ts },
      });
      const weather = makeWeather({
        timestampUtcMs: ts,
        cloudsPercent: c,
        cloudLowPercent: c,
        cloudMediumPercent: 0,
        cloudHighPercent: 0,
        fogPercent: 0,
      });
      return calculateMoonWalkingScore(moon, weather);
    });

    const report = buildProRouteReport({
      evaluations: evals,
      startUtcMs: baseMs,
      endUtcMs: baseMs + 8 * 15 * 60_000,
      temperatureUnit: 'C',
      windUnit: 'kmh',
      lang: 'es',
    });

    expect(report).not.toBeNull();
    expect(report!.hasRealWeather).toBe(true);
    expect(report!.segments).toHaveLength(3);
    expect(report!.briefText.toLowerCase()).toContain('tramo central');
    expect(report!.experienceScore).toBe(
      Math.round(0.7 * report!.rawAverageScore + 0.3 * report!.worstSegmentScore),
    );
  });

  it('falls back honestly to astro-only report beyond weather forecast horizon', () => {
    const baseMs = Date.UTC(2027, 5, 15, 22, 0, 0);
    const evals: HourlyMoonEvaluation[] = Array.from({ length: 9 }, (_, idx) => {
      const ts = baseMs + idx * 15 * 60_000;
      const alt = idx < 5 ? 18 - idx * 3 : -2 - (idx - 5) * 3;
      const moon = makeMoon({
        timestampUtcMs: ts,
        position: { ...makeMoon().position, timestampUtcMs: ts, altitudeDeg: alt },
      });
      return calculateMoonWalkingScore(moon, makeWeather({ timestampUtcMs: ts, hasRealWeather: false }));
    });

    const report = buildProRouteReport({
      evaluations: evals,
      startUtcMs: baseMs,
      endUtcMs: baseMs + 8 * 15 * 60_000,
      temperatureUnit: 'C',
      windUnit: 'kmh',
      lang: 'es',
    });

    expect(report).not.toBeNull();
    expect(report!.hasRealWeather).toBe(false);
    expect(report!.briefText.toLowerCase()).toContain('frontal');
  });

  it('provides complete safety disclaimer translations across all 8 languages', () => {
    const langs = Object.keys(V18_STRINGS) as Array<keyof typeof V18_STRINGS>;
    expect(langs).toHaveLength(8);
    for (const lang of langs) {
      const s = V18_STRINGS[lang];
      expect(s.safetyGateTitle.length).toBeGreaterThan(5);
      expect(s.safetyBullets).toHaveLength(4);
      expect(s.safetyCheckboxLabel.length).toBeGreaterThan(10);
      expect(s.reportMicroFooter.length).toBeGreaterThan(10);
    }
  });

  it('conserva la nubosidad real (68%) cuando solo llega fogPercent=0 sin capas low/med/high (días +3..+9)', () => {
    const atm = decomposeAtmosphereObstruction(
      makeWeather({
        cloudsPercent: 68,
        fogPercent: 0,
        cloudLowPercent: undefined,
        cloudMediumPercent: undefined,
        cloudHighPercent: undefined,
      }),
    );
    expect(atm.hasLayerData).toBe(false);
    expect(atm.denseCloudsPercent).toBe(68);
    expect(atm.nonFogCloudsPercent).toBe(68);
    expect(atm.effectiveOpticalObstructionPercent).toBe(68);
  });
});
