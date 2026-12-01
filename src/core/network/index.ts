export { fetchJsonWithRetry, isNavigatorOffline } from './httpClient';
export type { FetchJsonOptions } from './httpClient';

export {
  classifyWmoWeatherCode,
  fetchOpenMeteoHourlyForecast,
  searchLocationsByName,
} from './openMeteoClient';

export {
  GeospatialWeatherCache,
  geospatialWeatherCache,
  formatCacheAgeBadge,
} from './geospatialCache';
export type {
  CachedWeatherEntry,
  CacheLookupResult,
  StorageLike,
} from './geospatialCache';

export { MoonNightRepository, moonNightRepository } from './moonNightRepository';
export type {
  DailyNightSummary,
  MoonNightRepositoryDeps,
  OperationalNightForecast,
  WeatherDataSource,
  WeatherSeriesResult,
} from './moonNightRepository';
