/**
 * Jerarquía tipada de errores y fallos de dominio (Clean Architecture)
 */

export type FailureCode =
  | 'NETWORK_OFFLINE'
  | 'NETWORK_TIMEOUT'
  | 'WEATHER_API_ERROR'
  | 'GEOCODING_ERROR'
  | 'CACHE_EXPIRED'
  | 'LOCATION_PERMISSION_DENIED'
  | 'LOCATION_UNAVAILABLE'
  | 'INVALID_COORDINATES'
  | 'UNKNOWN';

export class AppFailure extends Error {
  public readonly code: FailureCode;
  public readonly cause?: unknown;
  public readonly isRecoverable: boolean;

  constructor(
    code: FailureCode,
    message: string,
    options?: { cause?: unknown; isRecoverable?: boolean },
  ) {
    super(message);
    this.name = 'AppFailure';
    this.code = code;
    this.cause = options?.cause;
    this.isRecoverable = options?.isRecoverable ?? true;
  }
}

export class NetworkFailure extends AppFailure {
  constructor(message = 'Sin conexión a internet. Mostrando datos astronómicos locales.', cause?: unknown) {
    super('NETWORK_OFFLINE', message, { cause, isRecoverable: true });
    this.name = 'NetworkFailure';
  }
}

export class WeatherServiceFailure extends AppFailure {
  constructor(message = 'No se pudo actualizar la previsión meteorológica.', cause?: unknown) {
    super('WEATHER_API_ERROR', message, { cause, isRecoverable: true });
    this.name = 'WeatherServiceFailure';
  }
}

export class LocationPermissionFailure extends AppFailure {
  constructor(message = 'Permiso de ubicación denegado. Usa el buscador manual.') {
    super('LOCATION_PERMISSION_DENIED', message, { isRecoverable: true });
    this.name = 'LocationPermissionFailure';
  }
}
