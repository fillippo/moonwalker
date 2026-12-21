/**
 * Algoritmo: Ventana Óptima Lunar™ y Planificador de Ruta por Duración
 *
 * Especificación oficial (MVP v1.0):
 * 1. Analizar la serie temporal (intervalos de 15 min) de la Noche Operativa.
 * 2. Identificar el bloque continuo más largo donde Score_h >= 65.
 *    (En caso de empate en duración, priorizar el mayor promedio de Score).
 * 3. Si ningún tramo alcanza 65, seleccionar el bloque continuo de al menos 60 minutos
 *    con el promedio de Score más alto.
 * 4. Devolver: hora_inicio, hora_fin, duracion_total, score_medio_ventana,
 *    iluminacion_media, nubosidad_media y recomendación en lenguaje natural.
 */

import { AstronomyConstants } from '@/core/constants/appConstants';
import { getActiveLanguage, getTranslations } from '@/core/i18n/activeLanguage';
import { getV12Strings } from '@/core/i18n/v12Strings';
import type { AppLanguage } from '@/core/i18n/translations';
import {
  formatDurationMinutes,
  formatLocalTime,
  getOperationalNightBounds,
} from '@/core/utils/timeUtils';
import type { HourlyMoonEvaluation, OptimalWindow } from '@/domain/models';

export function buildWindowSummary(
  startUtcMs: number,
  endUtcMs: number,
  durationMinutes: number,
  averageScore: number,
  averageIlluminationPercent: number,
  averageCloudsPercent: number,
  meetsIdealThreshold: boolean,
  lang: AppLanguage = getActiveLanguage(),
  hasRealWeather = true,
): string {
  const ow = getTranslations(lang).optimalWindow;
  const range = `${formatLocalTime(startUtcMs, lang)}–${formatLocalTime(endUtcMs, lang)}`;
  const dur = formatDurationMinutes(durationMinutes);

  if (averageScore === 0) {
    return ow.summaryZero;
  }
  if (!hasRealWeather) {
    const v12 = getV12Strings(lang);
    const t = getTranslations(lang);
    return `${dur} (${range}) · ${averageIlluminationPercent}% ${t.common.lightShort}. ${v12.astroOnlyNote}`;
  }
  if (averageScore >= 81) {
    return ow.summaryExcellent(dur, range, averageIlluminationPercent, averageCloudsPercent);
  }
  if (meetsIdealThreshold || averageScore >= 61) {
    return ow.summaryGood(dur, range, averageIlluminationPercent, averageCloudsPercent);
  }
  if (averageScore >= 41) {
    return ow.summaryAcceptable(dur, range, averageIlluminationPercent, averageCloudsPercent);
  }
  return ow.summaryPoor(range, averageCloudsPercent, averageIlluminationPercent);
}

function buildOptimalWindowFromSlice(
  evaluations: readonly HourlyMoonEvaluation[],
  startIdx: number,
  endIdx: number,
  meetsIdealThreshold: boolean,
): OptimalWindow {
  const slice = evaluations.slice(startIdx, endIdx + 1);
  const startUtcMs = slice[0].timestampUtcMs;
  const endUtcMs = slice[slice.length - 1].timestampUtcMs;

  // Si un bloque tiene 1 solo punto (>=65), representa al menos 1 intervalo de 15 min
  const rawMinutes = Math.round((endUtcMs - startUtcMs) / 60_000);
  const durationMinutes = Math.max(AstronomyConstants.TIME_STEP_MINUTES, rawMinutes);

  let scoreSum = 0;
  let illumSum = 0;
  let cloudsSum = 0;
  let peak = slice[0];

  for (const ev of slice) {
    scoreSum += ev.score;
    illumSum += ev.moon.illuminationPercent;
    cloudsSum += ev.weather.cloudsPercent;
    if (ev.score > peak.score) {
      peak = ev;
    }
  }

  const count = slice.length;
  const averageScore = Math.round(scoreSum / count);
  const averageIlluminationPercent = Math.round(illumSum / count);
  const averageCloudsPercent = Math.round(cloudsSum / count);
  const hasRealWeather = slice.some((ev) => ev.weather.hasRealWeather !== false);

  return {
    startUtcMs,
    endUtcMs: rawMinutes === 0 ? startUtcMs + AstronomyConstants.TIME_STEP_MINUTES * 60_000 : endUtcMs,
    durationMinutes,
    averageScore,
    peakScore: peak.score,
    peakUtcMs: peak.timestampUtcMs,
    averageIlluminationPercent,
    averageCloudsPercent,
    meetsIdealThreshold,
    summaryText: buildWindowSummary(
      startUtcMs,
      rawMinutes === 0 ? startUtcMs + AstronomyConstants.TIME_STEP_MINUTES * 60_000 : endUtcMs,
      durationMinutes,
      averageScore,
      averageIlluminationPercent,
      averageCloudsPercent,
      meetsIdealThreshold,
      getActiveLanguage(),
      hasRealWeather,
    ),
  };
}

/**
 * Devuelve el umbral mínimo (UTC ms) para considerar una ventana como vigente/futura:
 * redondea hacia abajo al bloque de 15 min actual para permitir una ventana que arranca
 * justo en el cuarto de hora en curso, descartando cualquier inicio ya pasado.
 */
export function getFutureMinStartUtcMs(nowUtcMs: number = Date.now()): number {
  const stepMs = AstronomyConstants.TIME_STEP_MINUTES * 60_000;
  return Math.floor(nowUtcMs / stepMs) * stepMs;
}

/**
 * Calcula la Ventana Óptima Lunar™ de la Noche Operativa.
 * Si se indica `minStartUtcMs`, descarta todos los tramos ya pasados para no
 * recomendar nunca una ventana obsoleta.
 */
export function calculateOptimalWindow(
  evaluations: readonly HourlyMoonEvaluation[],
  minIdealScore: number = AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
  minStartUtcMs?: number,
): OptimalWindow | null {
  if (evaluations.length === 0) return null;

  const candidates =
    typeof minStartUtcMs === 'number'
      ? evaluations.filter((e) => e.timestampUtcMs >= minStartUtcMs)
      : evaluations;
  if (candidates.length === 0) return null;

  // Paso 1: Buscar todos los bloques continuos donde Score_h >= 65
  let bestIdeal: { startIdx: number; endIdx: number; length: number; avgScore: number } | null =
    null;

  let runStart: number | null = null;
  let runSum = 0;

  for (let i = 0; i <= candidates.length; i += 1) {
    const inRun = i < candidates.length && candidates[i].score >= minIdealScore;
    if (inRun) {
      if (runStart === null) {
        runStart = i;
        runSum = 0;
      }
      runSum += candidates[i].score;
    } else if (runStart !== null) {
      const endIdx = i - 1;
      const length = endIdx - runStart + 1;
      const avgScore = runSum / length;

      if (
        bestIdeal === null ||
        length > bestIdeal.length ||
        (length === bestIdeal.length && avgScore > bestIdeal.avgScore)
      ) {
        bestIdeal = { startIdx: runStart, endIdx, length, avgScore };
      }
      runStart = null;
      runSum = 0;
    }
  }

  if (bestIdeal !== null) {
    return buildOptimalWindowFromSlice(
      candidates,
      bestIdeal.startIdx,
      bestIdeal.endIdx,
      true,
    );
  }

  // Paso 2 (Fallback): Bloque continuo de al menos 60 minutos con el mayor promedio de Score
  return findBestWindowForDuration(
    candidates,
    AstronomyConstants.OPTIMAL_WINDOW_FALLBACK_MINUTES,
    false,
  );
}

/**
 * Planificador de Ruta: localiza el tramo horario exacto de duración `desiredDurationMinutes`
 * (ej. 30 min a 6h) con el mayor Score acumulado/medio dentro de la Noche Operativa.
 * Si se indica `minStartUtcMs`, descarta inicios ya transcurridos.
 */
export function findBestWindowForDuration(
  evaluations: readonly HourlyMoonEvaluation[],
  desiredDurationMinutes: number,
  markIdealIfThresholdMet = true,
  minStartUtcMs?: number,
): OptimalWindow | null {
  if (evaluations.length === 0) return null;

  const candidates =
    typeof minStartUtcMs === 'number'
      ? evaluations.filter((e) => e.timestampUtcMs >= minStartUtcMs)
      : evaluations;
  if (candidates.length === 0) return null;

  const stepMinutes =
    candidates.length >= 2
      ? Math.max(
          1,
          Math.round((candidates[1].timestampUtcMs - candidates[0].timestampUtcMs) / 60_000),
        )
      : AstronomyConstants.TIME_STEP_MINUTES;

  const intervalsNeeded = Math.max(1, Math.round(desiredDurationMinutes / stepMinutes));
  const pointsPerWindow = Math.min(candidates.length, intervalsNeeded + 1);

  if (candidates.length <= pointsPerWindow) {
    const avg =
      candidates.reduce((acc, e) => acc + e.score, 0) / candidates.length;
    return buildOptimalWindowFromSlice(
      candidates,
      0,
      candidates.length - 1,
      markIdealIfThresholdMet && avg >= AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
    );
  }

  // Ventana deslizante O(n) con suma de prefijos
  let windowSum = 0;
  for (let i = 0; i < pointsPerWindow; i += 1) {
    windowSum += candidates[i].score;
  }

  let bestStart = 0;
  let bestSum = windowSum;
  // Preferir bloques nocturnos reales (con al menos algún punto > 0 o sol bajo) en caso de empate en 0
  let bestNightPoints = candidates
    .slice(0, pointsPerWindow)
    .filter((e) => e.moon.sunAltitudeDeg <= AstronomyConstants.NAUTICAL_TWILIGHT_DEG).length;

  for (let start = 1; start <= candidates.length - pointsPerWindow; start += 1) {
    windowSum = windowSum - candidates[start - 1].score + candidates[start + pointsPerWindow - 1].score;

    const nightPoints =
      windowSum === 0 && bestSum === 0
        ? candidates
            .slice(start, start + pointsPerWindow)
            .filter((e) => e.moon.sunAltitudeDeg <= AstronomyConstants.NAUTICAL_TWILIGHT_DEG).length
        : bestNightPoints;

    if (windowSum > bestSum || (windowSum === 0 && bestSum === 0 && nightPoints > bestNightPoints)) {
      bestSum = windowSum;
      bestStart = start;
      bestNightPoints = nightPoints;
    }
  }

  const endIdx = bestStart + pointsPerWindow - 1;
  const avg = bestSum / pointsPerWindow;
  return buildOptimalWindowFromSlice(
    candidates,
    bestStart,
    endIdx,
    markIdealIfThresholdMet && avg >= AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
  );
}

/**
 * Calcula todas las Ventanas Óptimas Lunares™ futuras dentro de una serie extendida
 * (p. ej. el buffer horizontal del simulador).
 * - Excluye noches ya pasadas (`endUtcMs < minStartUtcMs`).
 * - Reutiliza exactamente `primaryWindow` para la noche operativa seleccionada si sigue vigente.
 * - Para el resto de noches operativas futuras (12:00 → 12:00 local, a prueba de DST),
 *   solo evalúa tramos con previsión meteorológica real (`hasRealWeather !== false`) y
 *   descarta resultados con puntuación media 0.
 */
export function computeFutureOptimalWindows(
  extendedEvaluations: readonly HourlyMoonEvaluation[],
  primaryWindow: OptimalWindow | null,
  options: {
    baseStartUtcMs: number;
    plannedDurationMinutes: number | null;
    nowUtcMs: number;
    minIdealScore?: number;
  },
): OptimalWindow[] {
  if (extendedEvaluations.length === 0) return [];

  const minStartUtcMs = getFutureMinStartUtcMs(options.nowUtcMs);
  const minIdealScore = options.minIdealScore ?? AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE;
  const firstTs = extendedEvaluations[0].timestampUtcMs;
  const lastTs = extendedEvaluations[extendedEvaluations.length - 1].timestampUtcMs;

  const baseBounds = getOperationalNightBounds(
    new Date(options.baseStartUtcMs + 6 * 3_600_000),
    false,
  );
  const windows: OptimalWindow[] = [];

  // Reutilizar la ventana principal si es vigente/futura para mantener 100% de coherencia con la tarjeta Hero
  if (primaryWindow && primaryWindow.endUtcMs >= minStartUtcMs) {
    windows.push(primaryWindow);
  }

  // Recopilar límites de noches operativas (12:00 → 12:00) que se solapen con el buffer futuro
  const nightBoundsList: Array<{ startUtcMs: number; endUtcMs: number; nightDateKey: string }> = [];
  const seenKeys = new Set<string>([baseBounds.nightDateKey]);

  const stepNight = (direction: -1 | 1) => {
    let cursor = baseBounds;
    // Máximo 14 noches por sentido para garantizar acotación
    for (let step = 0; step < 14; step += 1) {
      const probeMs = cursor.startUtcMs + 6 * 3_600_000 + direction * 24 * 3_600_000;
      const next = getOperationalNightBounds(new Date(probeMs), false);
      if (next.nightDateKey === cursor.nightDateKey) break;
      cursor = next;

      if (direction === 1 && cursor.startUtcMs > lastTs) break;
      if (direction === -1 && cursor.endUtcMs <= Math.max(firstTs, minStartUtcMs)) break;

      if (!seenKeys.has(cursor.nightDateKey) && cursor.endUtcMs > minStartUtcMs) {
        seenKeys.add(cursor.nightDateKey);
        nightBoundsList.push(cursor);
      }
    }
  };

  stepNight(-1);
  stepNight(1);

  for (const bounds of nightBoundsList) {
    const slice = extendedEvaluations.filter(
      (ev) =>
        ev.timestampUtcMs >= bounds.startUtcMs &&
        ev.timestampUtcMs < bounds.endUtcMs &&
        ev.timestampUtcMs >= minStartUtcMs &&
        ev.weather.hasRealWeather !== false,
    );
    if (slice.length < 4) continue;

    const win =
      options.plannedDurationMinutes !== null
        ? findBestWindowForDuration(slice, options.plannedDurationMinutes, true, minStartUtcMs)
        : calculateOptimalWindow(slice, minIdealScore, minStartUtcMs);

    if (win && win.averageScore > 0) {
      windows.push(win);
    }
  }

  return windows.sort((a, b) => a.startUtcMs - b.startUtcMs);
}
