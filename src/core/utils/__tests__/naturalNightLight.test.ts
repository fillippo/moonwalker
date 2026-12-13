import { describe, expect, it } from 'vitest';
import { V19_STRINGS } from '@/core/i18n/v19Strings';
import {
  calculateNaturalNightLight,
  formatNightIlluminance,
  formatOptimalLightPercent,
  formatTwilightLightPercent,
} from '@/core/utils/naturalNightLight';
import type { MoonData, MoonPosition, WeatherData } from '@/domain/models';

const TS = Date.UTC(2026, 11, 15, 22, 0);

function makePosition(overrides: Partial<MoonPosition> = {}): MoonPosition {
  return {
    timestampUtcMs: TS,
    altitudeDeg: 60,
    azimuthDeg: 180,
    distanceKm: 384_400,
    parallacticAngleRad: 0,
    brightLimbAngleRad: 0,
    visualTiltRad: 0,
    trend: 'culminating',
    ...overrides,
  };
}

function makeMoon(overrides: Partial<MoonData> = {}): MoonData {
  return {
    timestampUtcMs: TS,
    illuminationFraction: 1,
    illuminationPercent: 100,
    phase: 0.5,
    ageDays: 14.8,
    phaseName: 'Luna Llena',
    isWaxing: false,
    position: makePosition(),
    sunAltitudeDeg: -25,
    moonriseUtcMs: TS - 4 * 3_600_000,
    moonsetUtcMs: TS + 6 * 3_600_000,
    nauticalDuskUtcMs: TS - 5 * 3_600_000,
    nauticalDawnUtcMs: TS + 8 * 3_600_000,
    ...overrides,
  };
}

function makeWeather(overrides: Partial<WeatherData> = {}): WeatherData {
  return {
    timestampUtcMs: TS,
    cloudsPercent: 0,
    cloudLowPercent: 0,
    cloudMediumPercent: 0,
    cloudHighPercent: 0,
    fogPercent: 0,
    visibilityMeters: 20_000,
    precipitationProbabilityPercent: 0,
    precipitationMm: 0,
    temperatureC: 8,
    feelsLikeC: 7,
    relativeHumidityPercent: 60,
    windSpeedMs: 2,
    windFromDirectionDeg: 180,
    weatherCode: 0,
    severity: 'clear',
    isSevereWeather: false,
    isInterpolated: false,
    hasRealWeather: true,
    ...overrides,
  };
}

describe('calculateNaturalNightLight (fotometría nocturna natural)', () => {
  it('Luna llena alta y despejada: ~200-260 mlx, domina la Luna (>99 %) y frontal de reserva', () => {
    const res = calculateNaturalNightLight(makeMoon(), makeWeather());
    expect(res.isDayOrBrightTwilight).toBe(false);
    expect(res.moonMlx).toBeGreaterThan(190);
    expect(res.moonMlx).toBeLessThan(270);
    expect(res.starlightMlx).toBeCloseTo(1.0, 2);
    expect(res.moonSharePercent).toBeGreaterThanOrEqual(99);
    expect(res.moonSharePercent + res.starlightSharePercent + res.twilightSharePercent).toBe(100);
    expect(res.headlampLevel).toBe('minimal_open_terrain');
    expect(res.perceivedBrightnessPercent).toBeGreaterThan(95);
    // Escala unificada 100 % = Luna llena óptima (+ 0,4 % estrellas despejadas)
    expect(res.starlightOptimalRefPercent).toBeCloseTo(0.4, 2);
    expect(res.totalOptimalRefPercent).toBeGreaterThan(90);
    // Superluna en cenit despejada supera el 100 % al sumar estrellas (100 + n %)
    const zenithFull = calculateNaturalNightLight(
      makeMoon({ position: makePosition({ altitudeDeg: 90, distanceKm: 384_400 }) }),
      makeWeather(),
    );
    expect(zenithFull.totalOptimalRefPercent).toBeGreaterThan(100);
    expect(formatOptimalLightPercent(zenithFull.totalOptimalRefPercent)).toMatch(/^10\d\.\d%$/);
  });

  it('Cuarto creciente (50 %): la iluminancia cae a ~8-12 % de la llena (no 50 %)', () => {
    const full = calculateNaturalNightLight(
      makeMoon({ illuminationFraction: 1, illuminationPercent: 100 }),
      makeWeather(),
    );
    const quarter = calculateNaturalNightLight(
      makeMoon({
        illuminationFraction: 0.5,
        illuminationPercent: 50,
        position: makePosition({ altitudeDeg: 45, azimuthDeg: 210, trend: 'setting' }),
      }),
      makeWeather(),
    );
    expect(quarter.moonMlx).toBeGreaterThan(12);
    expect(quarter.moonMlx).toBeLessThan(30);
    expect(quarter.moonMlx / full.moonMlx).toBeLessThan(0.15);
    expect(quarter.starlightSharePercent).toBeGreaterThanOrEqual(3);
    expect(quarter.headlampLevel).toBe('recommended_support');
  });

  it('Creciente muy fina (10 %) a 30° despejada: Luna y estrellas aportan en el mismo orden de magnitud', () => {
    const crescent = calculateNaturalNightLight(
      makeMoon({
        illuminationFraction: 0.1,
        illuminationPercent: 10,
        position: makePosition({ altitudeDeg: 30, azimuthDeg: 245, trend: 'setting' }),
      }),
      makeWeather(),
    );
    expect(crescent.moonSharePercent).toBeGreaterThan(25);
    expect(crescent.starlightSharePercent).toBeGreaterThan(35);
    expect(crescent.moonSharePercent + crescent.starlightSharePercent).toBe(100);
    expect(crescent.headlampLevel).toBe('mandatory_starlight');
  });

  it('Luna bajo el horizonte: 100 % estrellas; despejado (~1 mlx) vs niebla densa (~0.25 mlx)', () => {
    const belowMoon = makeMoon({
      position: makePosition({ altitudeDeg: -15, azimuthDeg: 260, trend: 'setting' }),
    });

    const clearNight = calculateNaturalNightLight(belowMoon, makeWeather());
    expect(clearNight.moonMlx).toBe(0);
    expect(clearNight.moonSharePercent).toBe(0);
    expect(clearNight.starlightSharePercent).toBe(100);
    expect(clearNight.starlightMlx).toBeCloseTo(1.0, 2);
    expect(clearNight.starlightWeatherTransmissionPercent).toBe(100);
    expect(clearNight.headlampLevel).toBe('mandatory_starlight');
    // Bajo el horizonte despejado: 0 % luna + 0,4 % estrellas = 0,4 %
    expect(clearNight.moonOptimalRefPercent).toBe(0);
    expect(clearNight.starlightOptimalRefPercent).toBeCloseTo(0.4, 2);
    expect(formatOptimalLightPercent(clearNight.totalOptimalRefPercent)).toBe('0.4%');

    const foggyNight = calculateNaturalNightLight(
      belowMoon,
      makeWeather({
        cloudsPercent: 90,
        cloudLowPercent: 90,
        fogPercent: 90,
        visibilityMeters: 600,
        severity: 'fog',
      }),
    );
    expect(foggyNight.starlightMlx).toBeLessThan(0.3);
    expect(foggyNight.starlightWeatherTransmissionPercent).toBeLessThan(30);
    expect(foggyNight.headlampLevel).toBe('essential_dark');
    expect(foggyNight.perceivedBrightnessPercent).toBeLessThan(clearNight.perceivedBrightnessPercent);
  });

  it('Cirros altos atenúan mucho menos las estrellas que nubes bajas densas', () => {
    const belowMoon = makeMoon({
      position: makePosition({ altitudeDeg: -10, azimuthDeg: 240, trend: 'setting' }),
    });
    const cirrus = calculateNaturalNightLight(
      belowMoon,
      makeWeather({ cloudsPercent: 75, cloudHighPercent: 75 }),
    );
    const lowClouds = calculateNaturalNightLight(
      belowMoon,
      makeWeather({ cloudsPercent: 75, cloudLowPercent: 75 }),
    );
    expect(cirrus.starlightMlx).toBeGreaterThan(lowClouds.starlightMlx * 1.5);
    expect(cirrus.starlightWeatherTransmissionPercent).toBeGreaterThan(65);
    expect(lowClouds.starlightWeatherTransmissionPercent).toBeLessThan(45);
  });

  it('Crepúsculo astronómico (-14°): añade aporte residual de crepúsculo sin romper la suma al 100 %', () => {
    const twilight = calculateNaturalNightLight(
      makeMoon({
        sunAltitudeDeg: -14,
        position: makePosition({ altitudeDeg: -5, azimuthDeg: 250, trend: 'setting' }),
      }),
      makeWeather(),
    );
    expect(twilight.isDayOrBrightTwilight).toBe(false);
    expect(twilight.twilightMlx).toBeGreaterThan(1);
    expect(twilight.twilightSharePercent).toBeGreaterThan(50);
    expect(
      twilight.moonSharePercent + twilight.starlightSharePercent + twilight.twilightSharePercent,
    ).toBe(100);
  });

  it('Transición crepuscular continua (-18° → 0°): sin caída al cruzar -12° y frenada por niebla densa', () => {
    const belowMoon = (sunAltitudeDeg: number) =>
      makeMoon({
        sunAltitudeDeg,
        position: makePosition({ altitudeDeg: -35, azimuthDeg: 85, trend: 'rising' }),
      });

    const angles = [-18, -15, -12, -11.5, -10, -8.5, -6, -1];
    const clearSeries = angles.map((deg) => calculateNaturalNightLight(belowMoon(deg), makeWeather()));
    for (let i = 1; i < clearSeries.length; i++) {
      expect(clearSeries[i].totalMlx).toBeGreaterThan(clearSeries[i - 1].totalMlx);
    }

    // -11.5° ya es crepúsculo (naranja), 0° sigue siendo crepúsculo y +2° es pleno día (gris)
    expect(clearSeries[2].isTwilight).toBe(false); // -12° exacto = borde nocturno
    expect(clearSeries[3].isTwilight).toBe(true); // -11.5° = crepúsculo
    expect(clearSeries[3].isDaytime).toBe(false);
    expect(clearSeries[6].totalOptimalRefPercent).toBeGreaterThan(100); // -6° civil supera Luna llena
    expect(formatTwilightLightPercent(clearSeries[6].totalOptimalRefPercent)).toBe('100%');
    expect(formatNightIlluminance(clearSeries[6].totalMlx)).toMatch(/lx$/);

    const daytime = calculateNaturalNightLight(belowMoon(5), makeWeather());
    expect(daytime.isDaytime).toBe(true);
    expect(daytime.isTwilight).toBe(false);

    // Niebla densa (95%) a -8.5° (Taradell) reduce drásticamente la claridad del alba frente a cielo despejado (Barcelona)
    const clearDawn = calculateNaturalNightLight(belowMoon(-8.5), makeWeather());
    const foggyDawn = calculateNaturalNightLight(
      belowMoon(-8.5),
      makeWeather({
        cloudsPercent: 95,
        cloudLowPercent: 95,
        fogPercent: 95,
        visibilityMeters: 500,
        severity: 'fog',
      }),
    );
    expect(clearDawn.totalOptimalRefPercent).toBeGreaterThan(40);
    expect(foggyDawn.totalOptimalRefPercent).toBeLessThan(clearDawn.totalOptimalRefPercent * 0.25);
    expect(formatTwilightLightPercent(foggyDawn.totalOptimalRefPercent)).toMatch(/^\d+(\.\d)?%$/);
  });

  it('Sin datos meteo reales (>9 días): asume cielo despejado teórico y traducciones completas en 8 idiomas', () => {
    const astro = calculateNaturalNightLight(
      makeMoon(),
      makeWeather({ cloudsPercent: 80, cloudLowPercent: 80, hasRealWeather: false }),
    );
    expect(astro.isAstroOnly).toBe(true);
    expect(astro.starlightWeatherTransmissionPercent).toBe(100);
    expect(astro.moonWeatherTransmissionPercent).toBe(100);
    expect(formatNightIlluminance(astro.totalMlx)).toMatch(/mlx$/);

    const langs = ['es', 'ca', 'en', 'fr', 'de', 'no', 'zh', 'ja'] as const;
    for (const lang of langs) {
      expect(V19_STRINGS[lang].nightLightSectionTitle.length).toBeGreaterThan(2);
      expect(V19_STRINGS[lang].ringDawnPill.length).toBeGreaterThan(1);
      expect(V19_STRINGS[lang].ringDuskPill.length).toBeGreaterThan(1);
      expect(V19_STRINGS[lang].ringTwilightUnit.length).toBeGreaterThan(1);
      expect(V19_STRINGS[lang].statusDawnRising.length).toBeGreaterThan(4);
      expect(V19_STRINGS[lang].statusDuskFalling.length).toBeGreaterThan(4);
      expect(V19_STRINGS[lang].statusDaytimeNoMoon.length).toBeGreaterThan(4);
      expect(V19_STRINGS[lang].ringDashExplainer.length).toBeGreaterThan(10);
      expect(V19_STRINGS[lang].headlampBadges.essential_dark.length).toBeGreaterThan(2);
      expect(V19_STRINGS[lang].headlampGuidance.minimal_open_terrain.length).toBeGreaterThan(5);
    }
  });
});
