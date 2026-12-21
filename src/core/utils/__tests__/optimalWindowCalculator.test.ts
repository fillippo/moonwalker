import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '@/core/i18n/translations';
import {
  calculateOptimalWindow,
  computeFutureOptimalWindows,
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import {
  formatLocalTime,
  getOperationalNightBounds,
  getTimeZoneOffsetLabel,
  resolveLocationTimeZone,
} from '@/core/utils/timeUtils';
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

  it('descarta ventanas ya pasadas cuando se pasa minStartUtcMs (nunca recomienda horas obsoletas)', () => {
    // Bloque pasado (índices 1..5, scores 92..90) y bloque futuro (índices 9..12, scores 72..74)
    const series = makeEvalSeries([0, 92, 94, 95, 92, 90, 20, 30, 40, 72, 75, 76, 74, 20, 0]);
    const cutoff = getFutureMinStartUtcMs(BASE_UTC + 7 * STEP_MS + 5 * 60_000); // redondea a índice 7

    const opt = calculateOptimalWindow(series, 65, cutoff);
    expect(opt).not.toBeNull();
    expect(opt!.startUtcMs).toBeGreaterThanOrEqual(cutoff);
    expect(opt!.startUtcMs).toBe(BASE_UTC + 9 * STEP_MS);
    expect(opt!.endUtcMs).toBe(BASE_UTC + 12 * STEP_MS);

    const durPlan = findBestWindowForDuration(series, 60, true, cutoff);
    expect(durPlan).not.toBeNull();
    expect(durPlan!.startUtcMs).toBeGreaterThanOrEqual(cutoff);
  });

  it('getOperationalNightBounds alinea a esta noche a partir de las 07:00 y mantiene la noche activa de madrugada', () => {
    const lateNight = new Date(2026, 11, 12, 2, 30, 0); // 02:30 -> noche del 11 al 12
    const morning = new Date(2026, 11, 12, 10, 52, 0); // 10:52 -> ya planifica la noche del 12 al 13

    expect(getOperationalNightBounds(lateNight, true).nightDateKey).toBe('2026-12-11');
    expect(getOperationalNightBounds(morning, true).nightDateKey).toBe('2026-12-12');
  });

  it('traduce la palabra Score en todos los idiomas distintos del inglés', () => {
    expect(TRANSLATIONS.en.home.scoreBreakdown).toBe('Score');
    for (const lang of ['es', 'ca', 'fr', 'de', 'no', 'zh', 'ja'] as const) {
      expect(TRANSLATIONS[lang].home.scoreBreakdown).not.toBe('Score');
    }
  });

  it('adapta horas y Noche Operativa al huso horario de la ubicación seleccionada (ej. Yakutsk UTC+9)', () => {
    // Yakutsk (129.73° E) sin timeZone explícito resuelve offline a Etc/GMT-9 (UTC+9)
    const tzOffline = resolveLocationTimeZone({ latitude: 62.0355, longitude: 129.7322 });
    expect(tzOffline).toBe('Etc/GMT-9');

    // 00:30 UTC son las 09:30 en Yakutsk (UTC+9), no las 01:30 de España
    const utcMorningYakutsk = Date.UTC(2026, 11, 14, 0, 30, 0);
    expect(formatLocalTime(utcMorningYakutsk, 'es', 'Asia/Yakutsk')).toBe('09:30');
    expect(formatLocalTime(utcMorningYakutsk, 'es', tzOffline)).toBe('09:30');
    expect(getTimeZoneOffsetLabel(utcMorningYakutsk, 'Asia/Yakutsk')).toBe('UTC+9');

    // La Noche Operativa en Yakutsk arranca a las 12:00 hora local de Yakutsk (03:00 UTC)
    const bounds = getOperationalNightBounds(new Date(utcMorningYakutsk), true, 'Asia/Yakutsk');
    expect(bounds.nightDateKey).toBe('2026-12-14');
    expect(formatLocalTime(bounds.startUtcMs, 'es', 'Asia/Yakutsk')).toBe('12:00');
  });

  it('computeFutureOptimalWindows resalta solo noches futuras con clima real y respeta primaryWindow y duración', () => {
    // 4 noches operativas completas: -1 (pasada), 0 (hoy), +1 (futura real), +2 (futura sin clima real / astronómica)
    const nightMinus1Start = getOperationalNightBounds(new Date(BASE_UTC - 24 * 3_600_000), false).startUtcMs;
    const night0Bounds = getOperationalNightBounds(new Date(BASE_UTC + 6 * 3_600_000), false);
    const night1Start = night0Bounds.endUtcMs;
    const night2Start = night1Start + 24 * 3_600_000;
    const night3Start = night2Start + 24 * 3_600_000;

    const buildNight = (
      startMs: number,
      peakRange: [number, number],
      peakScore: number,
      hasRealWeather: boolean,
    ): HourlyMoonEvaluation[] =>
      Array.from({ length: 96 }, (_, i) => {
        const score = i >= peakRange[0] && i <= peakRange[1] ? peakScore : 10;
        const ts = startMs + i * STEP_MS;
        return {
          timestampUtcMs: ts,
          score,
          category: getScoreVisualMeta(score).category,
          moon: {
            timestampUtcMs: ts,
            illuminationFraction: 0.9,
            illuminationPercent: 90,
            phase: 0.46,
            ageDays: 13.6,
            phaseName: 'Gibosa Creciente',
            isWaxing: true,
            position: {
              timestampUtcMs: ts,
              altitudeDeg: 40,
              azimuthDeg: 180,
              distanceKm: 384400,
              parallacticAngleRad: 0,
              brightLimbAngleRad: 0,
              visualTiltRad: 0,
              trend: 'rising',
            },
            moonriseUtcMs: null,
            moonsetUtcMs: null,
            sunAltitudeDeg: -25,
            nauticalDuskUtcMs: null,
            nauticalDawnUtcMs: null,
          },
          weather: {
            timestampUtcMs: ts,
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
            hasRealWeather,
          },
          breakdown: {
            illuminationComponent: 40,
            clearSkyComponent: 25,
            visibilityComponent: 15,
            altitudeComponent: 6,
            weatherPenalty: 0,
            vetoReason: 'none',
          },
        };
      });

    const nightMinus1 = buildNight(nightMinus1Start, [32, 44], 90, true);
    const night0 = buildNight(night0Bounds.startUtcMs, [36, 48], 82, true);
    const night1 = buildNight(night1Start, [40, 52], 88, true);
    const night2NoWeather = buildNight(night2Start, [40, 56], 95, false);
    const night3Zero = buildNight(night3Start, [0, 0], 0, true).map((ev) => ({ ...ev, score: 0 }));

    const extended = [...nightMinus1, ...night0, ...night1, ...night2NoWeather, ...night3Zero];
    const nowUtcMs = night0Bounds.startUtcMs + 10 * STEP_MS;
    const primary = calculateOptimalWindow(night0, 65, getFutureMinStartUtcMs(nowUtcMs));
    expect(primary).not.toBeNull();

    const autoWindows = computeFutureOptimalWindows(extended, primary, {
      baseStartUtcMs: night0Bounds.startUtcMs,
      plannedDurationMinutes: null,
      nowUtcMs,
    });

    // Solo noche 0 (primary) y noche +1 (futura con clima real): excluye -1 (pasada), +2 (sin clima real) y +3 (score 0)
    expect(autoWindows).toHaveLength(2);
    expect(autoWindows[0]).toBe(primary);
    expect(autoWindows[1].startUtcMs).toBe(night1Start + 40 * STEP_MS);
    expect(autoWindows[1].endUtcMs).toBe(night1Start + 52 * STEP_MS);

    // Con duración fija Pro (120 min = 8 intervalos), la noche +1 respeta esa duración exacta
    const primary2h = findBestWindowForDuration(night0, 120, true, getFutureMinStartUtcMs(nowUtcMs));
    const fixedWindows = computeFutureOptimalWindows(extended, primary2h, {
      baseStartUtcMs: night0Bounds.startUtcMs,
      plannedDurationMinutes: 120,
      nowUtcMs,
    });
    expect(fixedWindows).toHaveLength(2);
    expect(fixedWindows[1].durationMinutes).toBe(120);
  });
});
