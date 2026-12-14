export { fetchJsonWithRetry, isNavigatorOffline } from './httpClient';
export type { FetchJsonOptions } from './httpClient';

export {
  classifyMetNorwaySymbol,
  estimateVisibilityMeters,
  fetchMetNorwayHourlyForecast,
  parseMetNorwayForecast,
  resolveWeatherProxyEndpoint,
} from './metNorwayClient';

export {
  classifyWmoWeatherCode,
  fetchOpenMeteoHourlyForecast,
  fetchTimeZoneForCoords,
  reverseGeocodeLocation,
  searchLocationsByName,
} from './openMeteoClient';
export type { ReverseGeocodedPlace } from './openMeteoClient';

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
