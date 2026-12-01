import { describe, expect, it } from 'vitest';
import {
  calculateOptimalWindow,
  findBestWindowForDuration,
} from '@/core/utils/optimalWindowCalculator';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import type { HourlyMoonEvaluation } from '@/domain/models';

const BASE_UTC = Date.UTC(2024, 10, 15, 12, 0, 0);
const STEP_MS = 15 * 60_000;

function makeEvalSeries(scores: number[]): HourlyMoonEvaluation[] {
  return scores.map((score, i) => {
    const timestampUtcMs = BASE_UTC + i * STEP_MS;
    return {
      timestampUtcMs,
      score,
      category: getScoreVisualMeta(score).category,
      moon: {
        timestampUtcMs,
        illuminationFraction: 0.9,
        illuminationPercent: 90,
        phase: 0.46,
        ageDays: 13.6,
        phaseName: 'Gibosa Creciente',
        isWaxing: true,
        position: {
          timestampUtcMs,
          altitudeDeg: score > 0 ? 40 : -10,
          azimuthDeg: 180,
          distanceKm: 384400,
          parallacticAngleRad: 0,
          brightLimbAngleRad: 0,
          visualTiltRad: 0,
          trend: 'rising',
        },
        moonriseUtcMs: null,
        moonsetUtcMs: null,
        sunAltitudeDeg: score > 0 ? -25 : 15,
        nauticalDuskUtcMs: null,
        nauticalDawnUtcMs: null,
      },
      weather: {
        timestampUtcMs,
        cloudsPercent: 15,
        visibilityMeters: 12000,
        temperatureC: 9,
        windSpeedMs: 2,
        precipitationProbabilityPercent: 5,
        precipitationMm: 0,
        weatherCode: 1,
        severity: 'clear',
        isSevereWeather: false,
        isInterpolated: false,
      },
      breakdown: {
        illuminationComponent: 40.5,
        clearSkyComponent: 25.5,
        visibilityComponent: 15,
        altitudeComponent: 6.7,
        weatherPenalty: 0,
        vetoReason: score > 0 ? 'none' : 'daylight_twilight',
      },
    };
  });
}

describe('OptimalWindowCalculator (Ventana Óptima Lunar™ & Planificador)', () => {
  it('selecciona el bloque continuo más largo con Score >= 65', () => {
    // Bloque A (índices 2..4 -> 30 min, scores 80,82,80)
    // Bloque B (índices 7..12 -> 75 min, scores 70,74,78,76,72,68) -> más largo
    const series = makeEvalSeries([0, 40, 80, 82, 80, 50, 60, 70, 74, 78, 76, 72, 68, 40, 0]);
    const win = calculateOptimalWindow(series);

    expect(win).not.toBeNull();
    expect(win!.meetsIdealThreshold).toBe(true);
    expect(win!.startUtcMs).toBe(BASE_UTC + 7 * STEP_MS);
    expect(win!.endUtcMs).toBe(BASE_UTC + 12 * STEP_MS);
    expect(win!.durationMinutes).toBe(75);
    expect(win!.peakScore).toBe(78);
  });

  it('desempata bloques de igual duración eligiendo el de mayor Score medio', () => {
    const series = makeEvalSeries([0, 70, 72, 70, 20, 88, 92, 90, 0]);
    const win = calculateOptimalWindow(series);

    expect(win).not.toBeNull();
    expect(win!.startUtcMs).toBe(BASE_UTC + 5 * STEP_MS);
    expect(win!.endUtcMs).toBe(BASE_UTC + 7 * STEP_MS);
    expect(win!.averageScore).toBe(90);
  });

  it('usa fallback de al menos 60 minutos con mayor promedio si ningún punto llega a 65', () => {
    // Ningún tramo llega a 65; mejor tramo de 60 min (5 puntos = 4 intervalos) es índices 4..8
    const series = makeEvalSeries([0, 10, 20, 35, 52, 58, 60, 56, 50, 30, 15, 0]);
    const win = calculateOptimalWindow(series);

    expect(win).not.toBeNull();
    expect(win!.meetsIdealThreshold).toBe(false);
    expect(win!.durationMinutes).toBe(60);
    expect(win!.startUtcMs).toBe(BASE_UTC + 4 * STEP_MS);
    expect(win!.endUtcMs).toBe(BASE_UTC + 8 * STEP_MS);
    expect(win!.averageScore).toBe(55);
  });

  it('maneja noches con Score 0 continuo sin errores', () => {
    const series = makeEvalSeries([0, 0, 0, 0, 0, 0, 0]);
    const win = calculateOptimalWindow(series);

    expect(win).not.toBeNull();
    expect(win!.averageScore).toBe(0);
    expect(win!.meetsIdealThreshold).toBe(false);
  });

  it('findBestWindowForDuration localiza el mejor tramo exacto para una caminata de 2 horas (120 min)', () => {
    // 120 min = 8 intervalos = 9 puntos
    const scores = [
      0, 0, 30, 50, 65, 70, 80, 85, 92, 95, 94, 90, 86, 82, 75, 60, 40, 0,
    ];
    const series = makeEvalSeries(scores);
    const plan = findBestWindowForDuration(series, 120);

    expect(plan).not.toBeNull();
    expect(plan!.durationMinutes).toBe(120);
    // El tramo de 9 puntos con suma máxima es índices 6..14 (80..75)
    expect(plan!.startUtcMs).toBe(BASE_UTC + 6 * STEP_MS);
    expect(plan!.endUtcMs).toBe(BASE_UTC + 14 * STEP_MS);
    expect(plan!.peakScore).toBe(95);
  });
});
