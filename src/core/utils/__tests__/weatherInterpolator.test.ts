import { describe, expect, it } from 'vitest';
import { interpolateWeatherAt } from '@/core/utils/weatherInterpolator';
import type { WeatherData } from '@/domain/models';

const HOUR_0 = Date.UTC(2025, 0, 15, 20, 0, 0);
const HOUR_MS = 60 * 60_000;

function makeHourlySample(): WeatherData[] {
  return [
    {
      timestampUtcMs: HOUR_0,
      cloudsPercent: 20,
      visibilityMeters: 10_000,
      temperatureC: 10.0,
      windSpeedMs: 2.0,
      precipitationProbabilityPercent: 10,
      precipitationMm: 0,
      weatherCode: 1,
      severity: 'clear',
      isSevereWeather: false,
      isInterpolated: false,
    },
    {
      timestampUtcMs: HOUR_0 + HOUR_MS,
      cloudsPercent: 60,
      visibilityMeters: 6_000,
      temperatureC: 8.0,
      windSpeedMs: 6.0,
      precipitationProbabilityPercent: 50,
      precipitationMm: 1.2,
      weatherCode: 95,
      severity: 'storm',
      isSevereWeather: true,
      isInterpolated: false,
    },
  ];
}

describe('WeatherInterpolator (interpolación lineal a 15 minutos)', () => {
  it('devuelve el punto exacto sin interpolar cuando coincide con hora entera', () => {
    const sample = makeHourlySample();
    const res = interpolateWeatherAt(sample, HOUR_0);

    expect(res.withinForecastRange).toBe(true);
    expect(res.weather.isInterpolated).toBe(false);
    expect(res.weather.cloudsPercent).toBe(20);
    expect(res.weather.temperatureC).toBe(10.0);
  });

  it('interpola linealmente en el punto medio (30 min) y preserva alerta de clima severo', () => {
    const sample = makeHourlySample();
    const res = interpolateWeatherAt(sample, HOUR_0 + 30 * 60_000);

    expect(res.withinForecastRange).toBe(true);
    expect(res.weather.isInterpolated).toBe(true);
    expect(res.weather.cloudsPercent).toBe(40);
    expect(res.weather.visibilityMeters).toBe(8_000);
    expect(res.weather.temperatureC).toBe(9.0);
    expect(res.weather.windSpeedMs).toBe(4.0);
    expect(res.weather.precipitationProbabilityPercent).toBe(30);
    // Seguridad: preserva clima severo si una de las dos horas adyacentes tiene tormenta
    expect(res.weather.isSevereWeather).toBe(true);
  });

  it('interpola correctamente en cuartos de hora (15 min -> 25%)', () => {
    const sample = makeHourlySample();
    const res = interpolateWeatherAt(sample, HOUR_0 + 15 * 60_000);

    expect(res.weather.cloudsPercent).toBe(30);
    expect(res.weather.visibilityMeters).toBe(9_000);
    expect(res.weather.temperatureC).toBe(9.5);
  });

  it('devuelve referencia astronómica neutra marcada con hasRealWeather=false fuera del horizonte de previsión', () => {
    const sample = makeHourlySample();
    const farFuture = HOUR_0 + 15 * 24 * HOUR_MS;
    const res = interpolateWeatherAt(sample, farFuture);

    expect(res.withinForecastRange).toBe(false);
    expect(res.weather.isInterpolated).toBe(true);
    expect(res.weather.hasRealWeather).toBe(false);
    expect(res.weather.cloudsPercent).toBe(20);

    const inRange = interpolateWeatherAt(sample, HOUR_0 + 30 * 60_000);
    expect(inRange.weather.hasRealWeather).toBe(true);
  });
});
