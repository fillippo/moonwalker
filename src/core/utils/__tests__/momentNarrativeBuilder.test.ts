import { describe, expect, it } from 'vitest';
import { buildMomentNarrative } from '@/core/utils/momentNarrativeBuilder';
import { calculateMoonWalkingScore } from '@/core/utils/moonScoreCalculator';
import type { MoonData, WeatherData } from '@/domain/models';

function makeMoon(overrides: Partial<MoonData> & { altitudeDeg?: number; azimuthDeg?: number } = {}): MoonData {
  const { altitudeDeg = 42, azimuthDeg = 140, ...rest } = overrides;
  return {
    timestampUtcMs: Date.UTC(2025, 4, 12, 22, 30, 0),
    illuminationFraction: 0.92,
    illuminationPercent: 92,
    phase: 0.48,
    ageDays: 14.2,
    phaseName: 'Luna Llena',
    isWaxing: true,
    position: {
      timestampUtcMs: Date.UTC(2025, 4, 12, 22, 30, 0),
      altitudeDeg,
      azimuthDeg,
      distanceKm: 384400,
      parallacticAngleRad: 0,
      brightLimbAngleRad: 0,
      visualTiltRad: 0,
      trend: 'rising',
    },
    moonriseUtcMs: null,
    moonsetUtcMs: null,
    sunAltitudeDeg: -26,
    nauticalDuskUtcMs: null,
    nauticalDawnUtcMs: null,
    ...rest,
  };
}

function makeWeather(overrides: Partial<WeatherData> = {}): WeatherData {
  return {
    timestampUtcMs: Date.UTC(2025, 4, 12, 22, 30, 0),
    cloudsPercent: 8,
    visibilityMeters: 18_000,
    temperatureC: 10,
    windSpeedMs: 2.2,
    precipitationProbabilityPercent: 5,
    precipitationMm: 0,
    weatherCode: 0,
    severity: 'clear',
    isSevereWeather: false,
    isInterpolated: false,
    ...overrides,
  };
}

const units = { temperatureUnit: 'C' as const, windUnit: 'kmh' as const };

describe('MomentNarrativeBuilder (condiciones textuales autónomas sin IA)', () => {
  it('genera un resumen positivo con frontal opcional en noche excelente despejada y en calma', () => {
    const ev = calculateMoonWalkingScore(makeMoon(), makeWeather());
    const out = buildMomentNarrative(ev, units, 'es');

    expect(out.tone).toBe('good');
    expect(out.badge).toBe('Ideal para caminar');
    expect(out.summary).toContain('Cielo despejado');
    expect(out.gearChips).toContain('Frontal opcional');
  });

  it('alerta de viento fuerte, frío y luna baja en los 4 idiomas (ES / EN / FR / DE)', () => {
    const ev = calculateMoonWalkingScore(
      makeMoon({ altitudeDeg: 9, illuminationPercent: 72, illuminationFraction: 0.72 }),
      makeWeather({ temperatureC: 2, windSpeedMs: 13.5, cloudsPercent: 20 }), // ~49 km/h
    );

    const es = buildMomentNarrative(ev, units, 'es');
    const en = buildMomentNarrative(ev, units, 'en');
    const fr = buildMomentNarrative(ev, units, 'fr');
    const de = buildMomentNarrative(ev, units, 'de');

    expect(es.tone).toBe('alert');
    expect(es.gearChips).toContain('Evitar crestas');
    expect(en.badge).toBe('Strong wind');
    expect(en.gearChips).toContain('Avoid ridges');
    expect(fr.badge).toBe('Vent fort');
    expect(de.badge).toBe('Starker Wind');
  });

  it('prioriza alerta de lluvia activa e impermeable sobre la luz lunar', () => {
    const ev = calculateMoonWalkingScore(
      makeMoon(),
      makeWeather({
        cloudsPercent: 82,
        precipitationProbabilityPercent: 75,
        precipitationMm: 1.4,
        severity: 'rain',
      }),
    );
    const out = buildMomentNarrative(ev, units, 'es');

    expect(out.tone).toBe('alert');
    expect(out.badge).toBe('Lluvia activa');
    expect(out.gearChips).toContain('Impermeable');
    expect(out.gearChips).toContain('Frontal imprescindible');
  });

  it('convierte automáticamente la previsión de lluvia con temperatura < 0°C en nieve', () => {
    const subZeroRain = calculateMoonWalkingScore(
      makeMoon(),
      makeWeather({
        cloudsPercent: 85,
        temperatureC: -2.5,
        precipitationProbabilityPercent: 70,
        precipitationMm: 1.1,
        severity: 'rain',
      }),
    );
    const outEs = buildMomentNarrative(subZeroRain, units, 'es');
    const outEn = buildMomentNarrative(subZeroRain, units, 'en');

    expect(outEs.badge).toBe('Nieve en ruta');
    expect(outEs.summary).toContain('Nieve activa');
    expect(outEn.badge).toBe('Snowfall');

    // Incluso con riesgo moderado (sin mm todavía) bajo cero, indica riesgo de nieve
    const subZeroRisk = calculateMoonWalkingScore(
      makeMoon(),
      makeWeather({
        cloudsPercent: 55,
        temperatureC: -1.0,
        precipitationProbabilityPercent: 45,
        precipitationMm: 0,
        severity: 'partly_cloudy',
      }),
    );
    const riskEs = buildMomentNarrative(subZeroRisk, units, 'es');
    expect(riskEs.summary).toContain('Riesgo de nieve');
  });

  it('nunca recomienda frontal durante el día solar ni con lluvia o Luna bajo el horizonte', () => {
    const dayRain = calculateMoonWalkingScore(
      makeMoon({ sunAltitudeDeg: 28, altitudeDeg: -15 }),
      makeWeather({
        cloudsPercent: 95,
        precipitationProbabilityPercent: 90,
        precipitationMm: 2.5,
        severity: 'rain',
      }),
    );
    const outEs = buildMomentNarrative(dayRain, units, 'es');
    const outEn = buildMomentNarrative(dayRain, units, 'en');

    expect(outEs.summary.toLowerCase()).not.toContain('frontal');
    expect(outEs.gearChips.some((c) => c.toLowerCase().includes('frontal'))).toBe(false);
    expect(outEs.gearChips).toContain('Impermeable');
    expect(outEn.summary.toLowerCase()).not.toContain('headlamp');
    expect(outEn.gearChips.some((c) => c.toLowerCase().includes('headlamp'))).toBe(false);
  });

  it('añade matices de barro/hielo y avisa si de noche cuesta ver zonas resbaladizas', () => {
    const ev = calculateMoonWalkingScore(
      makeMoon({ altitudeDeg: 10, illuminationPercent: 25, illuminationFraction: 0.25 }),
      makeWeather({ cloudsPercent: 60, relativeHumidityPercent: 86 }),
    );
    const mudNight = buildMomentNarrative(ev, units, 'es', {
      surfaceHint: 'mud_patchy',
      lowLightSlipCaveat: true,
    });
    expect(mudNight.summary).toContain('barro puntual');
    expect(mudNight.summary).toContain('poca luz');

    const iceDay = buildMomentNarrative(ev, units, 'es', {
      surfaceHint: 'ice_patchy',
      lowLightSlipCaveat: false,
    });
    expect(iceDay.summary).toContain('Hielo puntual');
    expect(iceDay.summary).not.toContain('poca luz');
  });
});
