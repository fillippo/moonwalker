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
import { formatDurationMinutes, formatLocalTime } from '@/core/utils/timeUtils';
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
 * Calcula la Ventana Óptima Lunar™ de la Noche Operativa.
 */
export function calculateOptimalWindow(
  evaluations: readonly HourlyMoonEvaluation[],
  minIdealScore: number = AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
): OptimalWindow | null {
  if (evaluations.length === 0) return null;

  // Paso 1: Buscar todos los bloques continuos donde Score_h >= 65
  let bestIdeal: { startIdx: number; endIdx: number; length: number; avgScore: number } | null =
    null;

  let runStart: number | null = null;
  let runSum = 0;

  for (let i = 0; i <= evaluations.length; i += 1) {
    const inRun = i < evaluations.length && evaluations[i].score >= minIdealScore;
    if (inRun) {
      if (runStart === null) {
        runStart = i;
        runSum = 0;
      }
      runSum += evaluations[i].score;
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
      evaluations,
      bestIdeal.startIdx,
      bestIdeal.endIdx,
      true,
    );
  }

  // Paso 2 (Fallback): Bloque continuo de al menos 60 minutos con el mayor promedio de Score
  return findBestWindowForDuration(
    evaluations,
    AstronomyConstants.OPTIMAL_WINDOW_FALLBACK_MINUTES,
    false,
  );
}

/**
 * Planificador de Ruta: localiza el tramo horario exacto de duración `desiredDurationMinutes`
 * (ej. 30 min a 6h) con el mayor Score acumulado/medio dentro de la Noche Operativa.
 */
export function findBestWindowForDuration(
  evaluations: readonly HourlyMoonEvaluation[],
  desiredDurationMinutes: number,
  markIdealIfThresholdMet = true,
): OptimalWindow | null {
  if (evaluations.length === 0) return null;

  const stepMinutes =
    evaluations.length >= 2
      ? Math.max(
          1,
          Math.round((evaluations[1].timestampUtcMs - evaluations[0].timestampUtcMs) / 60_000),
        )
      : AstronomyConstants.TIME_STEP_MINUTES;

  const intervalsNeeded = Math.max(1, Math.round(desiredDurationMinutes / stepMinutes));
  const pointsPerWindow = Math.min(evaluations.length, intervalsNeeded + 1);

  if (evaluations.length <= pointsPerWindow) {
    const avg =
      evaluations.reduce((acc, e) => acc + e.score, 0) / evaluations.length;
    return buildOptimalWindowFromSlice(
      evaluations,
      0,
      evaluations.length - 1,
      markIdealIfThresholdMet && avg >= AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
    );
  }

  // Ventana deslizante O(n) con suma de prefijos
  let windowSum = 0;
  for (let i = 0; i < pointsPerWindow; i += 1) {
    windowSum += evaluations[i].score;
  }

  let bestStart = 0;
  let bestSum = windowSum;
  // Preferir bloques nocturnos reales (con al menos algún punto > 0 o sol bajo) en caso de empate en 0
  let bestNightPoints = evaluations
    .slice(0, pointsPerWindow)
    .filter((e) => e.moon.sunAltitudeDeg <= AstronomyConstants.NAUTICAL_TWILIGHT_DEG).length;

  for (let start = 1; start <= evaluations.length - pointsPerWindow; start += 1) {
    windowSum = windowSum - evaluations[start - 1].score + evaluations[start + pointsPerWindow - 1].score;

    const nightPoints =
      windowSum === 0 && bestSum === 0
        ? evaluations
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
    evaluations,
    bestStart,
    endIdx,
    markIdealIfThresholdMet && avg >= AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
  );
}
