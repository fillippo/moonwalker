import { describe, expect, it } from 'vitest';
import {
  classifyMetNorwaySymbol,
  parseMetNorwayForecast,
  type MetNorwayForecastResponse,
} from '@/core/network/metNorwayClient';
import { buildMomentNarrative } from '@/core/utils/momentNarrativeBuilder';
import { calculateMoonWalkingScore } from '@/core/utils/moonScoreCalculator';
import {
  calculateWetBulbC,
  disaggregateSixHourPrecipitation,
  resolvePrecipitationPhase,
} from '@/core/utils/precipitationPhysics';
import type { MoonData, WeatherData } from '@/domain/models';

function makeMoon(): MoonData {
  return {
    timestampUtcMs: Date.UTC(2026, 11, 26, 1, 0, 0),
    illuminationFraction: 0.94,
    illuminationPercent: 94,
    phase: 0.56,
    ageDays: 16.5,
    phaseName: 'Gibosa Menguante',
    isWaxing: false,
    position: {
      timestampUtcMs: Date.UTC(2026, 11, 26, 1, 0, 0),
      altitudeDeg: 66.2,
      azimuthDeg: 147,
      distanceKm: 370_000,
      parallacticAngleRad: 0,
      brightLimbAngleRad: 0,
      visualTiltRad: 0,
      trend: 'rising',
    },
    moonriseUtcMs: null,
    moonsetUtcMs: null,
    sunAltitudeDeg: -60,
    nauticalDuskUtcMs: null,
    nauticalDawnUtcMs: null,
  };
}

describe('precipitationPhysics (fase cerca de 0 °C + desagregación progresiva 6h)', () => {
  it('distingue nieve, aguanieve, lluvia helada y lluvia mediante temperatura + bulbo húmedo', () => {
    expect(calculateWetBulbC(1.7, 86)).toBeGreaterThan(0.35);
    expect(calculateWetBulbC(-2.0, 85)).toBeLessThan(-2.0);

    // Símbolo MET Norway `lightsleet` a +1.7 °C -> aguanieve (NO nieve)
    const sleetRes = classifyMetNorwaySymbol({
      symbolCode: 'lightsleet',
      cloudsPercent: 33,
      temperatureC: 1.7,
      relativeHumidityPercent: 84,
      precipitationMm: 0.1,
      precipitationProbabilityPercent: 45,
    });
    expect(sleetRes.severity).toBe('sleet');
    expect(sleetRes.precipitationType).toBe('sleet');

    // Nieve reportada a +1.8 °C con aire húmedo -> aguanieve
    const warmSnowToSleet = resolvePrecipitationPhase({
      temperatureC: 1.8,
      relativeHumidityPercent: 88,
      symbolCode: 'lightsnow',
      precipitationMm: 0.2,
      precipitationProbabilityPercent: 50,
    });
    expect(warmSnowToSleet.precipitationType).toBe('sleet');

    // Nieve auténtica a -1.5 °C -> snow
    const trueSnow = resolvePrecipitationPhase({
      temperatureC: -1.5,
      relativeHumidityPercent: 85,
      symbolCode: 'lightsnow',
      precipitationMm: 0.4,
      precipitationProbabilityPercent: 65,
    });
    expect(trueSnow.precipitationType).toBe('snow');

    // Lluvia helada WMO 66 -> freezing_rain con riesgo de hielo
    const freezing = resolvePrecipitationPhase({
      temperatureC: -0.4,
      relativeHumidityPercent: 95,
      wmoCode: 66,
      precipitationMm: 0.5,
      precipitationProbabilityPercent: 70,
    });
    expect(freezing.precipitationType).toBe('freezing_rain');
    expect(freezing.isIcyRisk).toBe(true);
  });

  it('desagrega bloques de 6h conservando exactamente el volumen y creando una curva progresiva', () => {
    const rates = disaggregateSixHourPrecipitation({
      total6hMm: 0.6,
      prevBlockMeanMmH: 0,
      nextBlockMeanMmH: 0,
      cloudsStartPercent: 30,
      cloudsEndPercent: 35,
    });
    expect(rates).toHaveLength(6);
    const sum = rates.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(0.6, 1);
    // Progresivo: bordes menores que el pico central (sin escalón plano 0.10 constante)
    expect(rates[0]).toBeLessThan(rates[2]);
    expect(rates[5]).toBeLessThan(rates[3]);

    // Con aumento de nubosidad al final, desplaza el peso hacia la segunda mitad
    const tilted = disaggregateSixHourPrecipitation({
      total6hMm: 1.2,
      prevBlockMeanMmH: 0,
      nextBlockMeanMmH: 0.2,
      cloudsStartPercent: 15,
      cloudsEndPercent: 95,
    });
    expect(tilted[4] + tilted[5]).toBeGreaterThan(tilted[0] + tilted[1]);
  });

  it('expande bloques consecutivos de 6h de MET Norway en horas progresivas sin desfase hacia atrás', () => {
    const sample: MetNorwayForecastResponse = {
      properties: {
        timeseries: [
          {
            time: '2026-12-25T18:00:00Z',
            data: {
              instant: { details: { air_temperature: 2.5, cloud_area_fraction: 20, relative_humidity: 78, wind_speed: 3 } },
              next_6_hours: { summary: { symbol_code: 'fair_night' }, details: { precipitation_amount: 0 } },
            },
          },
          {
            time: '2026-12-26T00:00:00Z',
            data: {
              instant: { details: { air_temperature: 1.7, cloud_area_fraction: 33, relative_humidity: 85, wind_speed: 3.9 } },
              next_6_hours: { summary: { symbol_code: 'lightsleet' }, details: { precipitation_amount: 0.6 } },
            },
          },
          {
            time: '2026-12-26T06:00:00Z',
            data: {
              instant: { details: { air_temperature: 1.1, cloud_area_fraction: 45, relative_humidity: 88, wind_speed: 3.2 } },
              next_6_hours: { summary: { symbol_code: 'partlycloudy_day' }, details: { precipitation_amount: 0 } },
            },
          },
        ],
      },
    };

    const parsed = parseMetNorwayForecast(sample);
    // 6 horas del bloque 18..00 + 6 horas del bloque 00..06 + 1 punto final 06:00 = 13 puntos
    expect(parsed).toHaveLength(13);

    // El bloque seco previo (18:00..23:00) permanece 100 % seco (sin fuga hacia atrás)
    for (let i = 0; i < 6; i += 1) {
      expect(parsed[i].precipitationMm).toBe(0);
    }
    // El bloque 00:00..05:00 conserva ~0.6 mm y clasifica como aguanieve (`sleet`), no nieve seca
    const wetSlice = parsed.slice(6, 12);
    const wetSum = wetSlice.reduce((acc, p) => acc + p.precipitationMm, 0);
    expect(wetSum).toBeCloseTo(0.6, 1);
    const peakHour = wetSlice.reduce((best, p) => (p.precipitationMm > best.precipitationMm ? p : best), wetSlice[0]);
    expect(peakHour.precipitationType).toBe('sleet');
    expect(peakHour.severity).toBe('sleet');
  });

  it('aplica límite moderado (<= 40) y narrativa de aguanieve débil en 0.1 mm/h con claros, y <= 20 en lluvia helada', () => {
    const lightSleetWeather: WeatherData = {
      timestampUtcMs: Date.UTC(2026, 11, 26, 1, 0, 0),
      cloudsPercent: 33,
      visibilityMeters: 15_000,
      temperatureC: 1.7,
      relativeHumidityPercent: 85,
      windSpeedMs: 3.9,
      precipitationProbabilityPercent: 45,
      precipitationMm: 0.1,
      weatherCode: 68,
      severity: 'sleet',
      precipitationType: 'sleet',
      isSevereWeather: false,
      isInterpolated: false,
      hasRealWeather: true,
    };

    const evalLight = calculateMoonWalkingScore(makeMoon(), lightSleetWeather);
    expect(evalLight.score).toBe(40);
    expect(evalLight.breakdown.vetoReason).toBe('light_precipitation');

    const narrativeLight = buildMomentNarrative(
      evalLight,
      { temperatureUnit: 'C', windUnit: 'kmh' },
      'es',
    );
    expect(narrativeLight.badge).toBe('Aguanieve débil');
    expect(narrativeLight.summary).toContain('Aguanieve débil (0.1 mm/h)');

    // Lluvia helada sí aplica veto duro <= 20 y chip de riesgo de hielo
    const freezingEval = calculateMoonWalkingScore(makeMoon(), {
      ...lightSleetWeather,
      temperatureC: -0.4,
      precipitationMm: 0.4,
      weatherCode: 66,
      precipitationType: 'freezing_rain',
      isSevereWeather: true,
    });
    expect(freezingEval.score).toBeLessThanOrEqual(20);
    expect(freezingEval.breakdown.vetoReason).toBe('severe_precipitation_or_weather');
    const narrativeIce = buildMomentNarrative(
      freezingEval,
      { temperatureUnit: 'C', windUnit: 'kmh' },
      'es',
    );
    expect(narrativeIce.badge).toContain('Lluvia helada');
    expect(narrativeIce.gearChips).toContain('Riesgo de hielo');
  });
});
