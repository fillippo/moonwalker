import { describe, expect, it } from 'vitest';
import {
  classifyMetNorwaySymbol,
  estimateVisibilityMeters,
  parseMetNorwayForecast,
  type MetNorwayForecastResponse,
} from '../metNorwayClient';

describe('metNorwayClient (MET Norway Locationforecast 2.0)', () => {
  it('parsea correctamente series horarias (next_1_hours) y de 6h (next_6_hours)', () => {
    const sample: MetNorwayForecastResponse = {
      properties: {
        meta: { updated_at: '2026-12-02T12:00:00Z' },
        timeseries: [
          {
            time: '2026-12-02T22:00:00Z',
            data: {
              instant: {
                details: {
                  air_temperature: 8.4,
                  cloud_area_fraction: 12.6,
                  fog_area_fraction: 0,
                  relative_humidity: 68,
                  dew_point_temperature: 2.8,
                  air_pressure_at_sea_level: 1018.4,
                  wind_speed: 2.3,
                },
              },
              next_1_hours: {
                summary: { symbol_code: 'clearsky_night' },
                details: {
                  precipitation_amount: 0,
                  probability_of_precipitation: 4,
                },
              },
            },
          },
          {
            time: '2026-12-05T00:00:00Z',
            data: {
              instant: {
                details: {
                  air_temperature: -1.8,
                  cloud_area_fraction: 92,
                  fog_area_fraction: 0,
                  relative_humidity: 88,
                  wind_speed: 6.4,
                },
              },
              next_6_hours: {
                summary: { symbol_code: 'rain' },
                details: {
                  precipitation_amount: 6.0, // 1.0 mm/h normalizado
                  probability_of_precipitation: 78,
                },
              },
            },
          },
        ],
      },
    };

    const parsed = parseMetNorwayForecast(sample);
    expect(parsed).toHaveLength(2);

    // Punto 1: noche despejada
    expect(parsed[0]).toMatchObject({
      cloudsPercent: 13,
      temperatureC: 8.4,
      dewPointC: 2.8,
      pressureHpa: 1018.4,
      windSpeedMs: 2.3,
      precipitationMm: 0,
      precipitationProbabilityPercent: 4,
      severity: 'clear',
      isSevereWeather: false,
    });
    expect(parsed[0].visibilityMeters).toBe(18_000);

    // Punto 2: lluvia bajo cero (-1.8 °C) se convierte en nieve y normaliza 6mm/6h = 1.0 mm/h
    expect(parsed[1]).toMatchObject({
      cloudsPercent: 92,
      temperatureC: -1.8,
      precipitationMm: 1.0,
      precipitationProbabilityPercent: 78,
      severity: 'snow',
      isSevereWeather: false,
    });
  });

  it('clasifica tormentas, nieve intensa y niebla con visibilidad reducida', () => {
    expect(
      classifyMetNorwaySymbol({
        symbolCode: 'heavyrainandthunder',
        cloudsPercent: 100,
        temperatureC: 14,
        precipitationMm: 8,
        precipitationProbabilityPercent: 90,
      }),
    ).toMatchObject({ severity: 'storm', isSevereWeather: true });

    expect(
      classifyMetNorwaySymbol({
        symbolCode: 'heavysnow',
        cloudsPercent: 95,
        temperatureC: -3,
        precipitationMm: 3,
        precipitationProbabilityPercent: 85,
      }),
    ).toMatchObject({ severity: 'snow', isSevereWeather: true });

    expect(
      classifyMetNorwaySymbol({
        symbolCode: 'fog',
        cloudsPercent: 50,
        temperatureC: 5,
        fogAreaFraction: 75,
        precipitationMm: 0,
        precipitationProbabilityPercent: 10,
      }),
    ).toMatchObject({ severity: 'fog', isSevereWeather: false });

    const fogVis = estimateVisibilityMeters({
      fogAreaFraction: 80,
      relativeHumidity: 98,
      precipitationMm: 0,
      symbolCode: 'fog',
    });
    expect(fogVis).toBeLessThanOrEqual(1_000);
  });
});
