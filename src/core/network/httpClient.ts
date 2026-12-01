/**
 * Cliente HTTP resiliente (equivalente a Dio con interceptores de timeout, reintento y manejo offline).
 */

import { NetworkFailure, WeatherServiceFailure } from '@/core/errors/failures';

export interface FetchJsonOptions {
  /** Timeout por intento en ms (defecto 8000ms) */
  readonly timeoutMs?: number;
  /** Número de reintentos adicionales en fallos transitorios de red o 5xx (defecto 2) */
  readonly retries?: number;
  /** Backoff inicial en ms (defecto 450ms) */
  readonly retryDelayMs?: number;
  /** Señal externa opcional para cancelar peticiones obsoletas */
  readonly signal?: AbortSignal;
  /** Implementación de fetch inyectable para tests unitarios */
  readonly fetchImpl?: typeof fetch;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isNavigatorOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export async function fetchJsonWithRetry<T>(
  url: string,
  options: FetchJsonOptions = {},
): Promise<T> {
  const {
    timeoutMs = 8_000,
    retries = 2,
    retryDelayMs = 450,
    signal,
    fetchImpl = globalThis.fetch,
  } = options;

  if (isNavigatorOffline()) {
    throw new NetworkFailure();
  }

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        throw new NetworkFailure('Petición cancelada.');
      }
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);

      if (!response.ok) {
        // No reintentar errores 4xx (petición inválida)
        if (response.status >= 400 && response.status < 500) {
          throw new WeatherServiceFailure(
            `Error del servicio meteorológico (HTTP ${response.status}).`,
          );
        }
        throw new WeatherServiceFailure(
          `Servicio temporalmente no disponible (HTTP ${response.status}).`,
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
      lastError = error;

      // Si fue cancelado por caller o es error 4xx ya tipado no recuperable en reintento inmediato
      if (signal?.aborted) {
        throw new NetworkFailure('Petición cancelada.', error);
      }
      if (
        error instanceof WeatherServiceFailure &&
        error.message.includes('HTTP 4')
      ) {
        throw error;
      }

      if (attempt < retries) {
        await delay(retryDelayMs * Math.pow(2, attempt));
      }
    }
  }

  if (lastError instanceof WeatherServiceFailure || lastError instanceof NetworkFailure) {
    throw lastError;
  }

  throw new NetworkFailure(
    'No se pudo contactar con Open-Meteo. Usando caché local o modo offline.',
    lastError,
  );
}
