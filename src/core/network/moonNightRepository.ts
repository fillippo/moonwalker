/**
 * Repositorio Offline-First de MoonWalker (Repository Pattern)
 *
 * Estrategia Híbrida:
 * 1. Astronomía 100% local (Meeus/SunCalc) -> 0 latencia, siempre disponible offline.
 * 2. Meteorología (Open-Meteo 8d horario UTC) + Caché Geoespacial 6h (`weather_lat_lon`).
 * 3. Interpolación lineal a pasos de 15 minutos para mover el Time Scrubber a 60fps.
 * 4. Si no hay red: usa caché expirada si existe, o modo astronómico puro offline con aviso claro.
 */

import { AstronomyConstants } from '@/core/constants/appConstants';
import {
  GeospatialWeatherCache,
  geospatialWeatherCache,
} from '@/core/network/geospatialCache';
import { fetchMetNorwayHourlyForecast } from '@/core/network/metNorwayClient';
import {
  computeOperationalNightAstronomySeries,
  type OperationalNightEvents,
} from '@/core/utils/astronomyEngine';
import { calculateMoonWalkingScore } from '@/core/utils/moonScoreCalculator';
import {
  calculateOptimalWindow,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import {
  getOperationalNightBounds,
  type OperationalNightBounds,
} from '@/core/utils/timeUtils';
import { interpolateWeatherAt } from '@/core/utils/weatherInterpolator';
import type {
  HourlyMoonEvaluation,
  MoonPhaseName,
  OptimalWindow,
  WeatherData,
} from '@/domain/models';

export type WeatherDataSource = 'live' | 'cache' | 'stale_cache' | 'offline_fallback';

export interface WeatherSeriesResult {
  readonly hourly: readonly WeatherData[];
  readonly source: WeatherDataSource;
  readonly updatedAtUtcMs: number | null;
  readonly errorMessage?: string;
}

export interface OperationalNightForecast {
  readonly bounds: OperationalNightBounds;
  readonly events: OperationalNightEvents;
  readonly evaluations: readonly HourlyMoonEvaluation[];
  readonly optimalWindow: OptimalWindow | null;
  readonly dataSource: WeatherDataSource;
  readonly updatedAtUtcMs: number | null;
  /** true si la noche consultada cae dentro del horizonte meteorológico real de 7-8 días */
  readonly hasRealWeatherForNight: boolean;
  readonly errorMessage?: string;
}

export interface DailyNightSummary {
  readonly dayOffset: number;
  readonly bounds: OperationalNightBounds;
  readonly peakScore: number;
  readonly averageWindowScore: number;
  readonly illuminationPercent: number;
  readonly phase: number;
  readonly phaseName: MoonPhaseName;
  readonly averageCloudsPercent: number;
  readonly optimalWindow: OptimalWindow | null;
  readonly hasRealWeather: boolean;
}

export interface MoonNightRepositoryDeps {
  readonly cache?: GeospatialWeatherCache;
  readonly fetchHourly?: (
    latitude: number,
    longitude: number,
    options?: { signal?: AbortSignal },
  ) => Promise<WeatherData[]>;
}

export class MoonNightRepository {
  private readonly cache: GeospatialWeatherCache;
  private readonly fetchHourly: (
    latitude: number,
    longitude: number,
    options?: { signal?: AbortSignal },
  ) => Promise<WeatherData[]>;

  constructor(deps?: MoonNightRepositoryDeps) {
    this.cache = deps?.cache ?? geospatialWeatherCache;
    this.fetchHourly = deps?.fetchHourly ?? fetchMetNorwayHourlyForecast;
  }

  /**
   * Obtiene la serie horaria meteorológica (8 días UTC) siguiendo política Offline-First con TTL 6h.
   */
  public async getWeatherHourlySeries(
    latitude: number,
    longitude: number,
    options?: { forceRefresh?: boolean; signal?: AbortSignal; nowUtcMs?: number },
  ): Promise<WeatherSeriesResult> {
    const nowUtcMs = options?.nowUtcMs ?? Date.now();
    const cached = this.cache.get(latitude, longitude, nowUtcMs);

    if (cached && cached.isFresh && !options?.forceRefresh) {
      return {
        hourly: this.cache.getHourlyWithNearbyHistory(
          latitude,
          longitude,
          cached.entry.hourly,
          nowUtcMs,
        ),
        source: 'cache',
        updatedAtUtcMs: cached.entry.fetchedAtUtcMs,
      };
    }

    try {
      const hourly = await this.fetchHourly(latitude, longitude, {
        signal: options?.signal,
      });
      const stored = this.cache.set(latitude, longitude, hourly, nowUtcMs);
      return {
        hourly: this.cache.getHourlyWithNearbyHistory(
          latitude,
          longitude,
          stored.hourly,
          nowUtcMs,
        ),
        source: 'live',
        updatedAtUtcMs: stored.fetchedAtUtcMs,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Sin conexión. Mostrando datos locales disponibles.';

      if (cached) {
        return {
          hourly: this.cache.getHourlyWithNearbyHistory(
            latitude,
            longitude,
            cached.entry.hourly,
            nowUtcMs,
          ),
          source: 'stale_cache',
          updatedAtUtcMs: cached.entry.fetchedAtUtcMs,
          errorMessage: message,
        };
      }

      return {
        hourly: [],
        source: 'offline_fallback',
        updatedAtUtcMs: null,
        errorMessage: message,
      };
    }
  }

  /**
   * Ensamblado síncrono (<3ms) de una Noche Operativa combinando astronomía local
   * e interpolación meteorológica cada 15 minutos.
   */
  public buildOperationalNightForecast(params: {
    latitude: number;
    longitude: number;
    referenceDate?: Date;
    autoAlignToActiveNight?: boolean;
    twilightThresholdDeg?: number;
    timeZone?: string;
    weatherResult: WeatherSeriesResult;
  }): OperationalNightForecast {
    const {
      latitude,
      longitude,
      referenceDate = new Date(),
      autoAlignToActiveNight = true,
      twilightThresholdDeg = AstronomyConstants.NAUTICAL_TWILIGHT_DEG,
      timeZone,
      weatherResult,
    } = params;

    const bounds = getOperationalNightBounds(referenceDate, autoAlignToActiveNight, timeZone);
    const { events, series } = computeOperationalNightAstronomySeries(
      bounds.startUtcMs,
      bounds.endUtcMs,
      latitude,
      longitude,
      AstronomyConstants.TIME_STEP_MINUTES,
      twilightThresholdDeg,
    );

    let realWeatherHits = 0;
    const evaluations: HourlyMoonEvaluation[] = series.map((moon) => {
      const { weather, withinForecastRange } = interpolateWeatherAt(
        weatherResult.hourly,
        moon.timestampUtcMs,
      );
      if (withinForecastRange) realWeatherHits += 1;

      return calculateMoonWalkingScore(moon, weather, { twilightThresholdDeg });
    });

    const minStartUtcMs = autoAlignToActiveNight
      ? getFutureMinStartUtcMs(referenceDate.getTime())
      : undefined;
    const optimalWindow = calculateOptimalWindow(
      evaluations,
      AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
      minStartUtcMs,
    );

    return {
      bounds,
      events,
      evaluations,
      optimalWindow,
      dataSource: weatherResult.source,
      updatedAtUtcMs: weatherResult.updatedAtUtcMs,
      hasRealWeatherForNight:
        weatherResult.source !== 'offline_fallback' && realWeatherHits >= evaluations.length * 0.5,
      errorMessage: weatherResult.errorMessage,
    };
  }

  /**
   * Consulta completa de una Noche Operativa (carga meteo con caché + cálculo astronómico y Score).
   */
  public async getOperationalNightForecast(params: {
    latitude: number;
    longitude: number;
    referenceDate?: Date;
    autoAlignToActiveNight?: boolean;
    twilightThresholdDeg?: number;
    timeZone?: string;
    forceRefresh?: boolean;
    signal?: AbortSignal;
  }): Promise<OperationalNightForecast> {
    const weatherResult = await this.getWeatherHourlySeries(
      params.latitude,
      params.longitude,
      {
        forceRefresh: params.forceRefresh,
        signal: params.signal,
      },
    );

    return this.buildOperationalNightForecast({
      latitude: params.latitude,
      longitude: params.longitude,
      referenceDate: params.referenceDate,
      autoAlignToActiveNight: params.autoAlignToActiveNight,
      twilightThresholdDeg: params.twilightThresholdDeg,
      timeZone: params.timeZone,
      weatherResult,
    });
  }

  /**
   * Genera los resúmenes de 7 días (o N días para el calendario mensual) reutilizando
   * una única serie meteorológica en memoria/caché sin peticiones adicionales.
   */
  public buildMultiDaySummaries(params: {
    latitude: number;
    longitude: number;
    startDate?: Date;
    daysCount?: number;
    twilightThresholdDeg?: number;
    timeZone?: string;
    weatherResult: WeatherSeriesResult;
  }): DailyNightSummary[] {
    const {
      latitude,
      longitude,
      startDate = new Date(),
      daysCount = 7,
      twilightThresholdDeg = AstronomyConstants.NAUTICAL_TWILIGHT_DEG,
      timeZone,
      weatherResult,
    } = params;

    const summaries: DailyNightSummary[] = [];
    const baseBounds = timeZone ? getOperationalNightBounds(startDate, true, timeZone) : null;

    for (let offset = 0; offset < daysCount; offset += 1) {
      const ref = baseBounds
        ? offset === 0
          ? startDate
          : new Date(baseBounds.startUtcMs + offset * 86_400_000 + 3 * 3_600_000)
        : new Date(
            startDate.getFullYear(),
            startDate.getMonth(),
            startDate.getDate() + offset,
            15,
            0,
            0,
          );

      const night = this.buildOperationalNightForecast({
        latitude,
        longitude,
        referenceDate: ref,
        autoAlignToActiveNight: baseBounds ? offset === 0 : offset === 0 && startDate.getHours() < 12,
        twilightThresholdDeg,
        timeZone,
        weatherResult,
      });

      const midNightEval = night.evaluations[Math.floor(night.evaluations.length / 2)];
      const peakScore = night.optimalWindow?.peakScore ?? 0;
      const averageWindowScore = night.optimalWindow?.averageScore ?? 0;
      const averageCloudsPercent =
        night.optimalWindow?.averageCloudsPercent ?? midNightEval.weather.cloudsPercent;

      summaries.push({
        dayOffset: offset,
        bounds: night.bounds,
        peakScore,
        averageWindowScore,
        illuminationPercent: midNightEval.moon.illuminationPercent,
        phase: midNightEval.moon.phase,
        phaseName: midNightEval.moon.phaseName,
        averageCloudsPercent,
        optimalWindow: night.optimalWindow,
        hasRealWeather: night.hasRealWeatherForNight,
      });
    }

    return summaries;
  }
}

/** Instancia singleton del repositorio Offline-First */
export const moonNightRepository = new MoonNightRepository();
