/**
 * Perfil de Relieve / Horizonte Real (DEM 30m automático + presets manuales).
 *
 * Permite saber si una montaña, valle o bosque tapa físicamente la Luna aunque
 * astronómicamente esté sobre el horizonte teórico (0°), recalculando el Score
 * y la Ventana Óptima Lunar™ de forma realista sobre el terreno.
 */

import { fetchJsonWithRetry } from '@/core/network/httpClient';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { calculateOptimalWindow } from '@/core/utils/optimalWindowCalculator';
import type { HourlyMoonEvaluation, OptimalWindow } from '@/domain/models';

export type TerrainMode = 'auto' | 'flat' | 'valley' | 'forest';

export interface TerrainHorizonProfile {
  readonly lat: number;
  readonly lon: number;
  readonly centerElevationM: number;
  /** 16 sectores cada 22.5° desde el Norte (0°, 22.5°, ..., 337.5°) */
  readonly sectorsDeg: readonly number[];
  readonly maxHorizonDeg: number;
  readonly avgHorizonDeg: number;
  readonly source: string;
  readonly fetchedAtUtcMs?: number;
}

const HORIZON_CACHE_PREFIX = 'mw_horizon_v1::';
const HORIZON_TTL_MS = 30 * 24 * 3_600_000; // 30 días
const PROD_HORIZON_ENDPOINT = 'https://moonwalker.alvarvaillo.workers.dev/api/horizon';

function resolveHorizonEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if ((protocol === 'https:' || protocol === 'http:') && hostname.endsWith('.workers.dev')) {
      return '/api/horizon';
    }
  }
  return PROD_HORIZON_ENDPOINT;
}

function cacheKeyFor(lat: number, lon: number): string {
  return `${HORIZON_CACHE_PREFIX}${lat.toFixed(2)}_${lon.toFixed(2)}`;
}

export function getCachedHorizonProfile(
  latitude: number,
  longitude: number,
): TerrainHorizonProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(cacheKeyFor(latitude, longitude));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TerrainHorizonProfile;
    if (
      !Array.isArray(parsed.sectorsDeg) ||
      parsed.sectorsDeg.length !== 16 ||
      (parsed.fetchedAtUtcMs && Date.now() - parsed.fetchedAtUtcMs > HORIZON_TTL_MS)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchTerrainHorizonProfile(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<TerrainHorizonProfile | null> {
  const cached = getCachedHorizonProfile(latitude, longitude);
  if (cached) return cached;

  try {
    const lat = latitude.toFixed(2);
    const lon = longitude.toFixed(2);
    const url = `${resolveHorizonEndpoint()}?lat=${lat}&lon=${lon}`;
    const data = await fetchJsonWithRetry<TerrainHorizonProfile>(url, {
      retries: 1,
      timeoutMs: 8_000,
      signal,
    });
    if (!Array.isArray(data.sectorsDeg) || data.sectorsDeg.length !== 16) {
      return null;
    }
    const stamped: TerrainHorizonProfile = { ...data, fetchedAtUtcMs: Date.now() };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(cacheKeyFor(latitude, longitude), JSON.stringify(stamped));
      } catch {
        // Ignorar cuota de almacenamiento
      }
    }
    return stamped;
  } catch {
    return null;
  }
}

/**
 * Devuelve el ángulo de obstrucción del horizonte (en grados) en un azimut concreto.
 */
export function getHorizonMaskDeg(
  azimuthDeg: number,
  mode: TerrainMode,
  profile: TerrainHorizonProfile | null,
): number {
  if (mode === 'flat') return 0;
  if (mode === 'valley') return 10;
  if (mode === 'forest') return 20;

  // Modo automático con relieve real DEM (16 sectores cada 22.5°)
  if (!profile || profile.sectorsDeg.length !== 16) return 0;
  const norm = ((azimuthDeg % 360) + 360) % 360;
  const exactSector = norm / 22.5;
  const idx0 = Math.floor(exactSector) % 16;
  const idx1 = (idx0 + 1) % 16;
  const frac = exactSector - Math.floor(exactSector);
  const a0 = profile.sectorsDeg[idx0] ?? 0;
  const a1 = profile.sectorsDeg[idx1] ?? 0;
  return Number((a0 + (a1 - a0) * frac).toFixed(1));
}

/**
 * Aplica la corrección de relieve sobre una serie de evaluaciones y recalcula la Ventana Óptima.
 * Si la Luna está por debajo del ángulo de relieve local, penaliza el Score (sombra de montaña).
 */
export function applyTerrainCorrection(
  evaluations: readonly HourlyMoonEvaluation[],
  mode: TerrainMode,
  profile: TerrainHorizonProfile | null,
  minStartUtcMs?: number,
): { evaluations: HourlyMoonEvaluation[]; optimalWindow: OptimalWindow | null } {
  const isNoOp = mode === 'flat' || (mode === 'auto' && (!profile || profile.maxHorizonDeg < 0.8));
  if (isNoOp) {
    return {
      evaluations: [...evaluations],
      optimalWindow: calculateOptimalWindow(evaluations, undefined, minStartUtcMs),
    };
  }

  const adjusted: HourlyMoonEvaluation[] = evaluations.map((ev) => {
    const maskDeg = getHorizonMaskDeg(ev.moon.position.azimuthDeg, mode, profile);
    const altDeg = ev.moon.position.altitudeDeg;

    if (maskDeg <= 0.5 || ev.score === 0 || altDeg <= 0) {
      return ev;
    }

    const clearanceDeg = altDeg - maskDeg;
    if (clearanceDeg >= 4) {
      return ev;
    }

    // Luna tapada tras el relieve (clearance <= 0) o rozando cresta (0..4°)
    const factor = clearanceDeg <= 0 ? 0.12 : 0.12 + (clearanceDeg / 4) * 0.88;
    const nextScore = Math.max(0, Math.round(ev.score * factor));
    return {
      ...ev,
      score: nextScore,
      category: getScoreVisualMeta(nextScore).category,
    };
  });

  return {
    evaluations: adjusted,
    optimalWindow: calculateOptimalWindow(adjusted, undefined, minStartUtcMs),
  };
}
