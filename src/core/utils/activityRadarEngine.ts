/**
 * Motor puro y testeable de Actividad Nocturna ("Iniciar actividad"):
 * - Migas de pan locales (grabación + inversión paso a paso para "Regresar").
 * - Radar de avisos de apoyo en entorno (barrancos/cortados, carreteras, vías, cauces,
 *   desvío de track .gpx y sombra de bosque denso).
 * - Umbral dinámico basado en el margen de error real del GPS (`baseM + gpsAccuracyM`),
 *   con filtro anti-basura cuando la precisión supera 60 m.
 */

import { fetchCanopySamples } from '@/core/utils/routeTerrainAnalyzer';
import { normalizeDegrees } from '@/core/utils/timeUtils';

export type HazardCategory =
  | 'cliff'
  | 'road'
  | 'rail'
  | 'water'
  | 'off_track'
  | 'forest';

export type HazardSeverity = 'danger' | 'caution';

export interface HazardFeature {
  readonly id: string;
  readonly kind: 'cliff' | 'road' | 'rail' | 'water';
  readonly points: readonly (readonly [number, number])[];
  readonly name?: string;
}

export interface CanopySamplePoint {
  readonly lat: number;
  readonly lon: number;
  readonly isForest: boolean;
}

export interface ActivityBreadcrumb {
  readonly lat: number;
  readonly lon: number;
  readonly tsUtcMs: number;
  readonly ele?: number;
}

export interface LiveGpsFix {
  readonly lat: number;
  readonly lon: number;
  readonly accuracyM: number;
  readonly ele?: number | null;
  readonly bearingDeg: number | null;
  readonly speedMs: number | null;
  readonly tsUtcMs: number;
}

export interface ActiveHazardHit {
  readonly id: string;
  readonly kind: HazardCategory;
  readonly severity: HazardSeverity;
  readonly distanceM: number;
  readonly triggerDistanceM: number;
  readonly gpsAccuracyM: number;
  /** Rumbo geográfico absoluto (0° = N, 90° = E) desde el usuario hacia el punto más cercano */
  readonly bearingDeg: number;
  /** Anchura angular del "quesito" en grados (se ensancha al empeorar el error GPS) */
  readonly wedgeSpanDeg: number;
  readonly labelHint?: string;
}

export interface ReturnBreadcrumbGuidance {
  /** Índice objetivo en el array de migas de pan (0 = punto de inicio) */
  readonly targetIndex: number;
  /** Siguiente miga de pan objetivo hacia atrás */
  readonly targetLat: number;
  readonly targetLon: number;
  readonly bearingDeg: number;
  readonly distanceToNextM: number;
  readonly remainingPathM: number;
  readonly remainingCount: number;
  readonly arrivedAtStart: boolean;
}

export interface CanopyShadowStatus {
  readonly inOrNearForest: boolean;
  readonly nearestForestDistanceM: number | null;
  readonly nearestForestBearingDeg: number | null;
  /** Distancia estimada del tramo arbolado cercano (informativo en pantalla) */
  readonly estimatedShadowMeters: number;
}

export interface ActivityRadarEvaluation {
  readonly gpsWeak: boolean;
  readonly gpsAccuracyM: number;
  readonly primaryAlert: ActiveHazardHit | null;
  readonly secondaryAlerts: readonly ActiveHazardHit[];
  readonly canopyInfo: CanopyShadowStatus;
  readonly returnGuidance: ReturnBreadcrumbGuidance | null;
}

const EARTH_RADIUS_M = 6_371_000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export const MAX_RELIABLE_GPS_ACCURACY_M = 60;
export const PHYSICAL_HAZARD_BASE_M = 20;
export const FOREST_ALERT_BASE_M = 60;
export const OFF_TRACK_THRESHOLD_M = 50;

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function bearingDegrees(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return normalizeDegrees(Math.atan2(y, x) * RAD_TO_DEG);
}

/**
 * Distancia real (en metros) y punto más cercano sobre un segmento [A, B] en proyección local equirectangular.
 */
export function pointToSegmentNearest(
  lat: number,
  lon: number,
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): { distanceM: number; nearestLat: number; nearestLon: number } {
  const cosLat = Math.cos(lat * DEG_TO_RAD);
  const ax = (aLon - lon) * cosLat;
  const ay = aLat - lat;
  const bx = (bLon - lon) * cosLat;
  const by = bLat - lat;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 1e-14) {
    t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  }
  const nearestLat = aLat + t * (bLat - aLat);
  const nearestLon = aLon + t * (bLon - aLon);
  return {
    distanceM: haversineMeters(lat, lon, nearestLat, nearestLon),
    nearestLat,
    nearestLon,
  };
}

export function nearestPointOnPolyline(
  lat: number,
  lon: number,
  points: readonly (readonly [number, number])[],
): { distanceM: number; nearestLat: number; nearestLon: number } | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    const [pLat, pLon] = points[0];
    return {
      distanceM: haversineMeters(lat, lon, pLat, pLon),
      nearestLat: pLat,
      nearestLon: pLon,
    };
  }
  let best: { distanceM: number; nearestLat: number; nearestLon: number } | null = null;
  for (let i = 0; i < points.length - 1; i += 1) {
    const res = pointToSegmentNearest(
      lat,
      lon,
      points[i][0],
      points[i][1],
      points[i + 1][0],
      points[i + 1][1],
    );
    if (!best || res.distanceM < best.distanceM) {
      best = res;
    }
  }
  return best;
}

/**
 * Umbral dinámico de disparo: suma la distancia de seguridad al margen de error GPS actual.
 * Ejemplo: base 20 m + error GPS 25 m = avisa a 45 m.
 */
export function computeDynamicTriggerDistance(
  baseMeters: number,
  gpsAccuracyM: number,
): number {
  const safeAcc = Math.max(0, Math.min(MAX_RELIABLE_GPS_ACCURACY_M, Math.round(gpsAccuracyM)));
  return Math.round(baseMeters + safeAcc);
}

/**
 * Anchura angular del "quesito" en el radar (entre 26° y 86°) proporcional a arcsin(error / distancia).
 */
export function computeDynamicWedgeSpanDeg(
  gpsAccuracyM: number,
  distanceM: number,
): number {
  const safeDist = Math.max(8, distanceM);
  const ratio = Math.min(0.92, Math.max(0, gpsAccuracyM) / safeDist);
  const halfDeg = Math.asin(ratio) * RAD_TO_DEG;
  return Math.max(26, Math.min(86, Math.round(halfDeg * 2 + 10)));
}

const HAZARD_PRIORITY: Record<HazardCategory, number> = {
  cliff: 100,
  rail: 95,
  road: 90,
  water: 85,
  off_track: 70,
  forest: 40,
};

/**
 * Evalúa en un solo paso las alertas activas del radar, el estado de sombra de bosque
 * (siempre informativo en pantalla) y la guía invertida de migas de pan para "Regresar".
 */
export function evaluateActivityRadar(params: {
  readonly gps: LiveGpsFix;
  readonly hazards: readonly HazardFeature[];
  readonly canopyPoints: readonly CanopySamplePoint[];
  readonly gpxTrackCoords?: readonly (readonly [number, number])[];
  readonly breadcrumbs: readonly ActivityBreadcrumb[];
  readonly returningHome: boolean;
  /** Índice máximo permitido en modo Regresar (monótono decreciente hacia 0 para nunca retroceder) */
  readonly returnFloorIdx?: number | null;
  readonly radarEnabled: boolean;
  readonly forestAlertsEnabled: boolean;
  readonly mutedUntilByKind?: Readonly<Partial<Record<HazardCategory, number>>>;
  readonly nowUtcMs?: number;
  /** Margen de reacción en segundos para escalar avisos según velocidad (running / mushing / esquí) */
  readonly hazardReactionSeconds?: number;
  /** Velocidad conservadora mínima si el GPS omite `speedMs` temporalmente */
  readonly fallbackSpeedMs?: number;
}): ActivityRadarEvaluation {
  const {
    gps,
    hazards,
    canopyPoints,
    gpxTrackCoords,
    breadcrumbs,
    returningHome,
    hazardReactionSeconds = 0,
    fallbackSpeedMs = 0,
    returnFloorIdx = null,
    radarEnabled,
    forestAlertsEnabled,
    mutedUntilByKind = {},
    nowUtcMs = Date.now(),
  } = params;

  const accuracyM = Math.max(0, Math.round(gps.accuracyM));
  const gpsWeak = accuracyM > MAX_RELIABLE_GPS_ACCURACY_M;

  // 1) Guía invertida de migas de pan ("Regresar"):
  //    - Entre todas las migas cercanas (≤ 45 m), elige siempre el índice MÁS BAJO (más próximo al inicio 0),
  //      ignorando automáticamente cualquier bucle que el usuario ya hubiera desandado antes de pulsar "Regresar".
  //    - Respeta `returnFloorIdx` para avanzar siempre hacia el origen sin retroceder.
  let returnGuidance: ReturnBreadcrumbGuidance | null = null;
  if (returningHome && breadcrumbs.length > 0) {
    const searchMaxIdx =
      typeof returnFloorIdx === 'number'
        ? Math.max(0, Math.min(returnFloorIdx, breadcrumbs.length - 1))
        : breadcrumbs.length - 1;

    const NEAR_SNAP_RADIUS_M = Math.max(45, Math.min(70, accuracyM + 30));
    let earliestNearIdx: number | null = null;
    let closestIdx = searchMaxIdx;
    let closestDist = Infinity;

    for (let i = 0; i <= searchMaxIdx; i += 1) {
      const d = haversineMeters(gps.lat, gps.lon, breadcrumbs[i].lat, breadcrumbs[i].lon);
      if (d <= NEAR_SNAP_RADIUS_M && earliestNearIdx === null) {
        earliestNearIdx = i;
      }
      if (d < closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }

    let targetIdx = earliestNearIdx !== null ? earliestNearIdx : closestIdx;
    const distToSelected = haversineMeters(
      gps.lat,
      gps.lon,
      breadcrumbs[targetIdx].lat,
      breadcrumbs[targetIdx].lon,
    );
    // Si ya estamos prácticamente encima (< 22 m) de esa miga y no es el origen, apuntar a la anterior hacia casa
    if (distToSelected < 22 && targetIdx > 0) {
      targetIdx -= 1;
    }

    const target = breadcrumbs[targetIdx];
    const distToNext = Math.round(haversineMeters(gps.lat, gps.lon, target.lat, target.lon));
    let remainingPath = distToNext;
    for (let i = targetIdx; i > 0; i -= 1) {
      remainingPath += haversineMeters(
        breadcrumbs[i].lat,
        breadcrumbs[i].lon,
        breadcrumbs[i - 1].lat,
        breadcrumbs[i - 1].lon,
      );
    }
    const distToStart = haversineMeters(gps.lat, gps.lon, breadcrumbs[0].lat, breadcrumbs[0].lon);
    returnGuidance = {
      targetIndex: targetIdx,
      targetLat: target.lat,
      targetLon: target.lon,
      bearingDeg: bearingDegrees(gps.lat, gps.lon, target.lat, target.lon),
      distanceToNextM: distToNext,
      remainingPathM: Math.round(remainingPath),
      remainingCount: targetIdx + 1,
      arrivedAtStart: distToStart <= 25 && targetIdx === 0,
    };
  }

  // 2) Información de sombra de bosque (siempre calculada para mostrar en pantalla aunque no vibre)
  let nearestForestDist: number | null = null;
  let nearestForestBearing: number | null = null;
  let nearbyForestHits = 0;
  for (const pt of canopyPoints) {
    if (!pt.isForest) continue;
    const d = haversineMeters(gps.lat, gps.lon, pt.lat, pt.lon);
    if (d <= 350) nearbyForestHits += 1;
    if (nearestForestDist === null || d < nearestForestDist) {
      nearestForestDist = d;
      nearestForestBearing = bearingDegrees(gps.lat, gps.lon, pt.lat, pt.lon);
    }
  }
  const estimatedShadowMeters =
    nearbyForestHits === 0 ? 0 : Math.min(1200, Math.round(nearbyForestHits * 160));
  const canopyInfo: CanopyShadowStatus = {
    inOrNearForest: nearestForestDist !== null && nearestForestDist <= 180,
    nearestForestDistanceM: nearestForestDist !== null ? Math.round(nearestForestDist) : null,
    nearestForestBearingDeg: nearestForestBearing,
    estimatedShadowMeters,
  };

  if (!radarEnabled || gpsWeak) {
    return {
      gpsWeak,
      gpsAccuracyM: accuracyM,
      primaryAlert: null,
      secondaryAlerts: [],
      canopyInfo,
      returnGuidance,
    };
  }

  const hits: ActiveHazardHit[] = [];
  const isMuted = (kind: HazardCategory) => (mutedUntilByKind[kind] ?? 0) > nowUtcMs;

  // 3) Peligros físicos cartografiados (Rojo: barranco/cortado, carretera, vía férrea, cauce/agua)
  const scaledPhysBase = computeDynamicHazardRadiusM(
    PHYSICAL_HAZARD_BASE_M,
    gps.speedMs,
    hazardReactionSeconds,
    fallbackSpeedMs,
  );
  const physicalTriggerM = computeDynamicTriggerDistance(scaledPhysBase, accuracyM);
  const bestByKind = new Map<HazardFeature['kind'], ActiveHazardHit>();

  for (const f of hazards) {
    if (isMuted(f.kind)) continue;
    const nearest = nearestPointOnPolyline(gps.lat, gps.lon, f.points);
    if (!nearest || nearest.distanceM > physicalTriggerM) continue;
    const distM = Math.round(nearest.distanceM);
    const existing = bestByKind.get(f.kind);
    if (!existing || distM < existing.distanceM) {
      bestByKind.set(f.kind, {
        id: f.id,
        kind: f.kind,
        severity: 'danger',
        distanceM: distM,
        triggerDistanceM: physicalTriggerM,
        gpsAccuracyM: accuracyM,
        bearingDeg: bearingDegrees(gps.lat, gps.lon, nearest.nearestLat, nearest.nearestLon),
        wedgeSpanDeg: computeDynamicWedgeSpanDeg(accuracyM, Math.max(distM, 10)),
        labelHint: f.name,
      });
    }
  }
  hits.push(...bestByKind.values());

  // 4) Desvío del track .gpx (> 50 m + margen GPS)
  if (gpxTrackCoords && gpxTrackCoords.length >= 2 && !isMuted('off_track')) {
    const trackNearest = nearestPointOnPolyline(gps.lat, gps.lon, gpxTrackCoords);
    const offTrackTriggerM = computeDynamicTriggerDistance(OFF_TRACK_THRESHOLD_M, accuracyM);
    if (trackNearest && trackNearest.distanceM > offTrackTriggerM) {
      const distM = Math.round(trackNearest.distanceM);
      hits.push({
        id: 'gpx_off_track',
        kind: 'off_track',
        severity: 'caution',
        distanceM: distM,
        triggerDistanceM: offTrackTriggerM,
        gpsAccuracyM: accuracyM,
        bearingDeg: bearingDegrees(
          gps.lat,
          gps.lon,
          trackNearest.nearestLat,
          trackNearest.nearestLon,
        ),
        wedgeSpanDeg: computeDynamicWedgeSpanDeg(accuracyM, distM),
      });
    }
  }

  // 5) Entrada en bosque denso (solo genera alerta si el usuario activó el sub-interruptor de bosque)
  if (
    forestAlertsEnabled &&
    !isMuted('forest') &&
    nearestForestDist !== null &&
    nearestForestBearing !== null
  ) {
    const scaledForestBase = computeDynamicHazardRadiusM(
      FOREST_ALERT_BASE_M,
      gps.speedMs,
      hazardReactionSeconds,
      fallbackSpeedMs,
    );
    const forestTriggerM = computeDynamicTriggerDistance(scaledForestBase, accuracyM);
    if (nearestForestDist <= forestTriggerM) {
      const distM = Math.round(nearestForestDist);
      hits.push({
        id: 'canopy_forest',
        kind: 'forest',
        severity: 'caution',
        distanceM: distM,
        triggerDistanceM: forestTriggerM,
        gpsAccuracyM: accuracyM,
        bearingDeg: nearestForestBearing,
        wedgeSpanDeg: computeDynamicWedgeSpanDeg(accuracyM, Math.max(distM, 20)),
      });
    }
  }

  // Ordenar por prioridad y luego cercanía
  hits.sort((a, b) => {
    const pDiff = HAZARD_PRIORITY[b.kind] - HAZARD_PRIORITY[a.kind];
    if (pDiff !== 0) return pDiff;
    return a.distanceM - b.distanceM;
  });

  return {
    gpsWeak: false,
    gpsAccuracyM: accuracyM,
    primaryAlert: hits[0] ?? null,
    secondaryAlerts: hits.slice(1, 3),
    canopyInfo,
    returnGuidance,
  };
}

/**
 * Calcula distancia total acumulada de un rastro de migas de pan (en metros).
 */
export function computeBreadcrumbsLengthM(breadcrumbs: readonly ActivityBreadcrumb[]): number {
  let total = 0;
  for (let i = 1; i < breadcrumbs.length; i += 1) {
    total += haversineMeters(
      breadcrumbs[i - 1].lat,
      breadcrumbs[i - 1].lon,
      breadcrumbs[i].lat,
      breadcrumbs[i].lon,
    );
  }
  return Math.round(total);
}

function resolveHazardsEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname } = window.location;
    if ((protocol === 'https:' || protocol === 'http:') && hostname.endsWith('.workers.dev')) {
      return '/api/hazards';
    }
  }
  return 'https://moonwalker.alvarvaillo.workers.dev/api/hazards';
}

function buildLocalForestGrid(lat: number, lon: number): Array<readonly [number, number]> {
  // 13 puntos: centro + anillo 220 m (4 dirs) + anillo 650 m (8 dirs) -> 1 consulta rápida a /api/canopy
  const dLat1 = 220 / 111_320;
  const dLon1 = 220 / (111_320 * Math.max(0.25, Math.cos(lat * DEG_TO_RAD)));
  const dLat2 = 650 / 111_320;
  const dLon2 = 650 / (111_320 * Math.max(0.25, Math.cos(lat * DEG_TO_RAD)));
  const pts: Array<readonly [number, number]> = [[lat, lon]];
  for (let i = 0; i < 4; i += 1) {
    const rad = (i * 90) * DEG_TO_RAD;
    pts.push([lat + Math.cos(rad) * dLat1, lon + Math.sin(rad) * dLon1]);
  }
  for (let i = 0; i < 8; i += 1) {
    const rad = (i * 45) * DEG_TO_RAD;
    pts.push([lat + Math.cos(rad) * dLat2, lon + Math.sin(rad) * dLon2]);
  }
  return pts;
}

/**
 * Pre-descarga en ~1 segundo la burbuja offline de 2,8 km (OSM barrancos/carreteras/vías/agua + bosque ESA 10m).
 * Si no hay cobertura, devuelve `offline: true` sin lanzar errores ni bloquear la actividad.
 */
function uniformSampleCoords(
  coords: readonly (readonly [number, number])[],
  maxCount: number,
): readonly (readonly [number, number])[] {
  if (coords.length <= maxCount) return coords;
  const out: (readonly [number, number])[] = [];
  for (let i = 0; i < maxCount; i += 1) {
    const idx = Math.round((i / (maxCount - 1)) * (coords.length - 1));
    out.push(coords[Math.min(coords.length - 1, idx)]);
  }
  return out;
}

/**
 * Escala la distancia de aviso según velocidad de desplazamiento para perfiles rápidos (mushing / esquí / fatbike).
 */
export function computeDynamicHazardRadiusM(
  baseM: number,
  speedMs: number | null | undefined,
  reactionSeconds = 0,
  fallbackSpeedMs = 0,
): number {
  if (reactionSeconds <= 0) {
    return baseM;
  }
  const hasGpsSpeed = typeof speedMs === 'number' && Number.isFinite(speedMs) && speedMs > 0;
  const effectiveSpeed = hasGpsSpeed ? speedMs : Math.max(0, fallbackSpeedMs);
  if (effectiveSpeed <= 0) {
    return baseM;
  }
  return Math.max(baseM, Math.round(effectiveSpeed * reactionSeconds));
}

export async function fetchActivityHazardBubble(
  lat: number,
  lon: number,
  gpxSampledCoords?: readonly (readonly [number, number])[],
  signal?: AbortSignal,
): Promise<{
  readonly hazards: readonly HazardFeature[];
  readonly canopyPoints: readonly CanopySamplePoint[];
  readonly offline: boolean;
}> {
  const forestCoords =
    gpxSampledCoords && gpxSampledCoords.length >= 3
      ? uniformSampleCoords(gpxSampledCoords, 15)
      : buildLocalForestGrid(lat, lon);

  const [hazardsRes, canopyRes] = await Promise.all([
    (async (): Promise<readonly HazardFeature[] | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      const onAbort = () => controller.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        const res = await fetch(
          `${resolveHazardsEndpoint()}?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radius=2800`,
          { method: 'GET', headers: { Accept: 'application/json' }, signal: controller.signal },
        );
        if (!res.ok) return null;
        const data = (await res.json()) as { features?: HazardFeature[]; source?: string };
        if (data.source === 'unavailable') return null;
        return Array.isArray(data.features) ? data.features : [];
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
    })(),
    fetchCanopySamples(forestCoords, signal),
  ]);

  const canopyPoints: CanopySamplePoint[] = [];
  if (canopyRes && canopyRes.results.length === forestCoords.length) {
    forestCoords.forEach(([la, lo], idx) => {
      if (canopyRes.results[idx] === true) {
        canopyPoints.push({ lat: la, lon: lo, isForest: true });
      }
    });
  }

  return {
    hazards: hazardsRes ?? [],
    canopyPoints,
    offline: hazardsRes === null && canopyRes === null,
  };
}

/**
 * Selecciona hasta `maxBubbles` centros equidistantes a lo largo de un track .gpx largo
 * (ej. mushing / esquí > 3.5 km) para pre-descargar su corredor de peligros offline.
 */
export function sampleCorridorCenters(
  coords: readonly (readonly [number, number])[],
  spacingM = 3500,
  maxBubbles = 4,
): Array<readonly [number, number]> {
  if (coords.length === 0) return [];
  const centers: Array<readonly [number, number]> = [coords[0]];
  let accumM = 0;
  for (let i = 1; i < coords.length && centers.length < maxBubbles; i += 1) {
    accumM += haversineMeters(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
    if (accumM >= spacingM) {
      centers.push(coords[i]);
      accumM = 0;
    }
  }
  const last = coords[coords.length - 1];
  const prev = centers[centers.length - 1];
  if (centers.length < maxBubbles && haversineMeters(prev[0], prev[1], last[0], last[1]) >= 1800) {
    centers.push(last);
  }
  return centers;
}

/**
 * Pre-descarga y deduplica múltiples burbujas de peligros a lo largo de un corredor .gpx
 * para rutas rápidas o extensas (sin bloquear si falta cobertura).
 */
export async function fetchCorridorHazardBubbles(
  trackCoords: readonly (readonly [number, number])[],
  fallbackLat: number,
  fallbackLon: number,
  signal?: AbortSignal,
): Promise<{
  readonly hazards: readonly HazardFeature[];
  readonly canopyPoints: readonly CanopySamplePoint[];
  readonly offline: boolean;
}> {
  if (trackCoords.length < 2) {
    return fetchActivityHazardBubble(fallbackLat, fallbackLon, undefined, signal);
  }
  const centers = sampleCorridorCenters(trackCoords, 3500, 4);
  if (centers.length <= 1) {
    return fetchActivityHazardBubble(centers[0][0], centers[0][1], trackCoords, signal);
  }
  const results = await Promise.all(
    centers.map(([la, lo], idx) =>
      fetchActivityHazardBubble(la, lo, idx === 0 ? trackCoords : undefined, signal),
    ),
  );
  const hazardMap = new Map<string, HazardFeature>();
  const canopyList: CanopySamplePoint[] = [];
  const canopyKeys = new Set<string>();
  let anyOnline = false;
  for (const r of results) {
    if (!r.offline) anyOnline = true;
    for (const h of r.hazards) {
      if (!hazardMap.has(h.id)) hazardMap.set(h.id, h);
    }
    for (const c of r.canopyPoints) {
      const k = `${c.lat.toFixed(4)},${c.lon.toFixed(4)}`;
      if (!canopyKeys.has(k)) {
        canopyKeys.add(k);
        canopyList.push(c);
      }
    }
  }
  return {
    hazards: Array.from(hazardMap.values()),
    canopyPoints: canopyList,
    offline: !anyOnline,
  };
}

/**
 * Cruza riesgo de overflow/agua bajo hielo (-1 °C a +1.5 °C) con proximidad real a cauces/lagos (`water`).
 */
export function evaluateOverflowWaterRisk(params: {
  readonly gps: Pick<LiveGpsFix, 'lat' | 'lon'>;
  readonly hazards: readonly HazardFeature[];
  readonly tempC: number | null | undefined;
  readonly maxDistanceM?: number;
}): { readonly distanceM: number; readonly bearingDeg: number } | null {
  const { gps, hazards, tempC, maxDistanceM = 180 } = params;
  if (typeof tempC !== 'number' || !Number.isFinite(tempC) || tempC < -1 || tempC > 1.5) {
    return null;
  }
  let best: { distanceM: number; bearingDeg: number } | null = null;
  for (const h of hazards) {
    if (h.kind !== 'water') continue;
    const nearest = nearestPointOnPolyline(gps.lat, gps.lon, h.points);
    if (!nearest || nearest.distanceM > maxDistanceM) continue;
    const d = Math.round(nearest.distanceM);
    if (!best || d < best.distanceM) {
      best = {
        distanceM: d,
        bearingDeg: bearingDegrees(gps.lat, gps.lon, nearest.nearestLat, nearest.nearestLon),
      };
    }
  }
  return best;
}

/**
 * Detecta si existe bosque denso bloqueando el horizonte NORTE (315°..45°), clave para Estrellas y Aurora.
 */
export function evaluateNorthHorizonForestBlock(
  gps: Pick<LiveGpsFix, 'lat' | 'lon'>,
  canopyPoints: readonly CanopySamplePoint[],
  maxDistanceM = 220,
): { readonly distanceM: number; readonly bearingDeg: number } | null {
  let best: { distanceM: number; bearingDeg: number } | null = null;
  for (const pt of canopyPoints) {
    if (!pt.isForest) continue;
    const d = haversineMeters(gps.lat, gps.lon, pt.lat, pt.lon);
    if (d > maxDistanceM) continue;
    const b = bearingDegrees(gps.lat, gps.lon, pt.lat, pt.lon);
    if (b >= 315 || b <= 45) {
      const distM = Math.round(d);
      if (!best || distM < best.distanceM) {
        best = { distanceM: distM, bearingDeg: b };
      }
    }
  }
  return best;
}
