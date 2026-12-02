/**
 * Radar "Próxima Noche Mágica" (MoonWalker Pro):
 * Escanea hasta 45 días combinando los primeros 7–9 días de MET Norway + astronomía local
 * para encontrar la próxima noche excelente (Score >= umbral), con filtro opcional de fines de semana.
 */

import {
  moonNightRepository,
  type DailyNightSummary,
  type WeatherSeriesResult,
} from '@/core/network';

export interface MagicNightOptions {
  readonly latitude: number;
  readonly longitude: number;
  readonly twilightThresholdDeg: number;
  readonly weatherResult: WeatherSeriesResult;
  readonly minScore?: number;
  readonly weekendsOnly?: boolean;
  readonly maxDays?: number;
  readonly startDate?: Date;
}

export interface MagicNightMatch {
  readonly summary: DailyNightSummary;
  readonly isWeekend: boolean;
  readonly meetsTargetScore: boolean;
}

/**
 * Busca la próxima noche que cumple `score >= minScore` (o la mejor alternativa si ninguna lo alcanza).
 * En modo `weekendsOnly`, evalúa únicamente noches de viernes (5) y sábado (6).
 */
export function findNextMagicNight(options: MagicNightOptions): MagicNightMatch | null {
  const {
    latitude,
    longitude,
    twilightThresholdDeg,
    weatherResult,
    minScore = 75,
    weekendsOnly = false,
    maxDays = 35,
    startDate = new Date(),
  } = options;

  const summaries = moonNightRepository.buildMultiDaySummaries({
    latitude,
    longitude,
    startDate,
    daysCount: maxDays,
    twilightThresholdDeg,
    weatherResult,
  });

  let fallbackBest: MagicNightMatch | null = null;

  for (const summary of summaries) {
    const startLocal = new Date(summary.bounds.startUtcMs);
    const dow = startLocal.getDay(); // 5 = Viernes, 6 = Sábado
    const isWeekend = dow === 5 || dow === 6;

    if (weekendsOnly && !isWeekend) continue;

    if (summary.averageWindowScore >= minScore && summary.optimalWindow) {
      return {
        summary,
        isWeekend,
        meetsTargetScore: true,
      };
    }

    if (
      !fallbackBest ||
      summary.averageWindowScore > fallbackBest.summary.averageWindowScore
    ) {
      fallbackBest = {
        summary,
        isWeekend,
        meetsTargetScore: false,
      };
    }
  }

  return fallbackBest;
}
