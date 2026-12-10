import { describe, expect, it } from 'vitest';
import {
  calculateDaytimeMoonVisibility,
  calculateMoonWalkingScore,
  normalizeAltitude,
  normalizeVisibility,
} from '@/core/utils/moonScoreCalculator';
import type { MoonData, WeatherData } from '@/domain/models';

function makeMoon(overrides: Partial<MoonData> & { altitudeDeg?: number } = {}): MoonData {
  const { altitudeDeg = 45, ...rest } = overrides;
  return {
    timestampUtcMs: Date.UTC(2024, 10, 15, 22, 0, 0),
    illuminationFraction: 1,
    illuminationPercent: 100,
    phase: 0.5,
    ageDays: 14.8,
    phaseName: 'Luna Llena',
    isWaxing: false,
    position: {
      timestampUtcMs: Date.UTC(2024, 10, 15, 22, 0, 0),
      altitudeDeg,
      azimuthDeg: 180,
      distanceKm: 384400,
      parallacticAngleRad: 0,
      brightLimbAngleRad: 0,
      visualTiltRad: 0,
      trend: 'culminating',
    },
    moonriseUtcMs: null,
    moonsetUtcMs: null,
    sunAltitudeDeg: -30,
    nauticalDuskUtcMs: null,
    nauticalDawnUtcMs: null,
    ...rest,
  };
}

function makeWeather(overrides: Partial<WeatherData> = {}): WeatherData {
  return {
    timestampUtcMs: Date.UTC(2024, 10, 15, 22, 0, 0),
    cloudsPercent: 0,
    visibilityMeters: 12_000,
    temperatureC: 10,
    windSpeedMs: 2,
    precipitationProbabilityPercent: 0,
    precipitationMm: 0,
    weatherCode: 0,
    severity: 'clear',
    isSevereWeather: false,
    isInterpolated: false,
    ...overrides,
  };
}

describe('MoonScoreCalculator (Moon Walking Score 2.0)', () => {
  it('normaliza correctamente visibilidad y altitud con clamping [0, 100]', () => {
    expect(normalizeVisibility(0)).toBe(0);
    expect(normalizeVisibility(5_000)).toBe(50);
    expect(normalizeVisibility(10_000)).toBe(100);
    expect(normalizeVisibility(24_000)).toBe(100);

    expect(normalizeAltitude(-10)).toBe(0);
    expect(normalizeAltitude(30)).toBe(50);
    expect(normalizeAltitude(60)).toBe(100);
    expect(normalizeAltitude(82)).toBe(100);
  });

  it('devuelve 100 en condiciones ideales (Luna llena 100%, 0% nubes, >=10km vis, >=60° alt, noche cerrada)', () => {
    const result = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 65, sunAltitudeDeg: -25 }),
      makeWeather({ cloudsPercent: 0, visibilityMeters: 15_000, precipitationProbabilityPercent: 0 }),
    );

    expect(result.score).toBe(100);
    expect(result.category).toBe('excellent');
    expect(result.breakdown.vetoReason).toBe('none');
  });

  it('aplica exactamente los pesos (0.45*I + 0.30*(100-C) + 0.15*V_norm + 0.10*A_norm)', () => {
    // 0.45*80 (36) + 0.30*(100-20) (24) + 0.15*50 (7.5) + 0.10*50 (5) = 72.5 -> 73
    const result = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 80, altitudeDeg: 30, sunAltitudeDeg: -20 }),
      makeWeather({ cloudsPercent: 20, visibilityMeters: 5_000 }),
    );

    expect(result.score).toBe(73);
    expect(result.category).toBe('good');
    expect(result.breakdown.illuminationComponent).toBe(36);
    expect(result.breakdown.clearSkyComponent).toBe(24);
    expect(result.breakdown.visibilityComponent).toBe(7.5);
    expect(result.breakdown.altitudeComponent).toBe(5);
  });

  it('veta con Score = 0 durante el día o crepúsculo náutico (Sol > -12°)', () => {
    const result = calculateMoonWalkingScore(
      makeMoon({ sunAltitudeDeg: -9 }),
      makeWeather(),
    );

    expect(result.score).toBe(0);
    expect(result.breakdown.vetoReason).toBe('daylight_twilight');

    // Si el usuario configura crepúsculo civil (-6°), -9° sí es puntuable
    const civilResult = calculateMoonWalkingScore(
      makeMoon({ sunAltitudeDeg: -9 }),
      makeWeather(),
      { twilightThresholdDeg: -6 },
    );
    expect(civilResult.score).toBeGreaterThan(80);
  });

  it('veta con Score = 0 cuando la luna está bajo el horizonte (altitud <= 0°)', () => {
    const atHorizon = calculateMoonWalkingScore(makeMoon({ altitudeDeg: 0 }), makeWeather());
    const below = calculateMoonWalkingScore(makeMoon({ altitudeDeg: -14.2 }), makeWeather());

    expect(atHorizon.score).toBe(0);
    expect(atHorizon.breakdown.vetoReason).toBe('moon_below_horizon');
    expect(below.score).toBe(0);
    expect(below.breakdown.vetoReason).toBe('moon_below_horizon');
  });

  it('aplica hard cap de Score <= 20 si PoP > 60% o clima severo', () => {
    const rainVeto = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ cloudsPercent: 10, precipitationProbabilityPercent: 61 }),
    );
    expect(rainVeto.score).toBe(20);
    expect(rainVeto.breakdown.vetoReason).toBe('severe_precipitation_or_weather');

    // En el límite exacto 60% NO aplica el cap (> 60%)
    const borderNoVeto = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ cloudsPercent: 10, precipitationProbabilityPercent: 60 }),
    );
    expect(borderNoVeto.score).toBeGreaterThan(80);

    // Clima severo (tormenta/nieve intensa) limita a 20 incluso con PoP bajo
    const severeVeto = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ precipitationProbabilityPercent: 25, isSevereWeather: true }),
    );
    expect(severeVeto.score).toBe(20);
    expect(severeVeto.breakdown.vetoReason).toBe('severe_precipitation_or_weather');
  });

  it('calcula visibilidad diurna alta para Luna gibosa en tarde despejada manteniendo Walking Score = 0', () => {
    const evalDay = calculateMoonWalkingScore(
      makeMoon({
        illuminationFraction: 0.85,
        illuminationPercent: 85,
        altitudeDeg: 25,
        sunAltitudeDeg: 15,
      }),
      makeWeather({ cloudsPercent: 10, visibilityMeters: 15_000 }),
    );

    expect(evalDay.score).toBe(0);
    expect(evalDay.daytimeVisibility).not.toBeNull();
    expect(evalDay.daytimeVisibility!.isTwilight).toBe(false);
    expect(evalDay.daytimeVisibility!.visibilityPercent).toBeGreaterThanOrEqual(70);
    expect(evalDay.daytimeVisibility!.label).toContain('Visibilidad diurna');

    // Con cielo muy cubierto o luna fina cerca del Sol, la visibilidad diurna cae drásticamente
    const thinMoonDay = calculateDaytimeMoonVisibility(
      makeMoon({ illuminationFraction: 0.05, illuminationPercent: 5, altitudeDeg: 25, sunAltitudeDeg: 35 }),
      makeWeather({ cloudsPercent: 0 }),
    );
    expect(thinMoonDay.visibilityPercent).toBeLessThan(15);

    // Un día completamente despejado con Luna llena alcanza 100% de visibilidad diurna, pero Score nocturno = 0
    const fullMoonClearDay = calculateMoonWalkingScore(
      makeMoon({
        illuminationFraction: 1,
        illuminationPercent: 100,
        altitudeDeg: 25,
        sunAltitudeDeg: 25,
      }),
      makeWeather({ cloudsPercent: 0, visibilityMeters: 15_000 }),
    );
    expect(fullMoonClearDay.score).toBe(0);
    expect(fullMoonClearDay.breakdown.vetoReason).toBe('daylight_twilight');
    expect(fullMoonClearDay.daytimeVisibility?.visibilityPercent).toBe(100);

    // Con día completamente nublado (95% nubes), la Luna llena diurna apenas es visible
    const fullMoonOvercastDay = calculateDaytimeMoonVisibility(
      makeMoon({ illuminationFraction: 1, illuminationPercent: 100, altitudeDeg: 25, sunAltitudeDeg: 25 }),
      makeWeather({ cloudsPercent: 95, visibilityMeters: 10_000 }),
    );
    expect(fullMoonOvercastDay.visibilityPercent).toBeLessThanOrEqual(12);

    // Creciente fina (3% a +2° en crepúsculo civil/náutico, Sol bajo el horizonte): es perceptible (> 0%), no 0%
    const thinCrescentTwilight = calculateDaytimeMoonVisibility(
      makeMoon({ illuminationFraction: 0.03, illuminationPercent: 3, altitudeDeg: 2, sunAltitudeDeg: -5 }),
      makeWeather({ cloudsPercent: 38, visibilityMeters: 12_000 }),
    );
    expect(thinCrescentTwilight.isTwilight).toBe(true);
    expect(thinCrescentTwilight.visibilityPercent).toBeGreaterThanOrEqual(5);
    expect(thinCrescentTwilight.visibilityPercent).toBeLessThan(30);
  });

  it('penaliza progresivamente lluvia moderada/activa y viento fuerte (>= 32 km/h) en el Score nocturno', () => {
    const calmDry = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ cloudsPercent: 0, windSpeedMs: 3, precipitationProbabilityPercent: 0, precipitationMm: 0 }),
    );
    const drizzle = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ cloudsPercent: 0, windSpeedMs: 3, precipitationProbabilityPercent: 45, precipitationMm: 0.8 }),
    );
    const strongWind = calculateMoonWalkingScore(
      makeMoon({ illuminationPercent: 100, altitudeDeg: 60 }),
      makeWeather({ cloudsPercent: 0, windSpeedMs: 14, precipitationProbabilityPercent: 0, precipitationMm: 0 }), // ~50 km/h
    );

    expect(calmDry.breakdown.weatherPenalty).toBe(0);
    expect(drizzle.breakdown.weatherPenalty).toBeGreaterThan(10);
    expect(drizzle.score).toBeLessThan(calmDry.score - 10);
    expect(strongWind.breakdown.weatherPenalty).toBeGreaterThan(10);
    expect(strongWind.score).toBeLessThan(calmDry.score - 10);
  });
});
