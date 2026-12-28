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

export {
  fetchSnowConditionsSeries,
  lookupSnowConditionsAt,
} from './snowConditionsClient';
export type { SnowConditionsSeries, SnowHourlyPoint } from './snowConditionsClient';

export { fetchAvalancheBulletin } from './avalancheClient';
export type { AvalancheBulletinSnapshot, AvalancheDangerLevel } from './avalancheClient';

export {
  fetchMarineConditionsSeries,
  lookupMarineConditionsAt,
} from './marineConditionsClient';
export type {
  MarineConditionsSeries,
  MarineDataStatus,
  MarineHourlyPoint,
} from './marineConditionsClient';

export { MoonNightRepository, moonNightRepository } from './moonNightRepository';
export type {
  DailyNightSummary,
  MoonNightRepositoryDeps,
  OperationalNightForecast,
  WeatherDataSource,
  WeatherSeriesResult,
} from './moonNightRepository';
