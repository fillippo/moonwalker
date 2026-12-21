/**
 * Motor puro 100 % offline de seguimiento de rutas .GPX (en paralelo a las migas de pan propias).
 * - Calcula el punto más cercano del track, desvío (> 50 m), progreso (%) y distancia restante.
 * - Detecta rutas circulares y auto-invierte sentido/perfil tras ~50 m reales en dirección contraria.
 * - Comprueba si el usuario está a > 500 m del inicio para ofrecer navegación externa (Maps).
 */

import { bearingDegrees, haversineMeters } from '@/core/utils/activityRadarEngine';
import type { GpxTrackPoint } from '@/core/utils/gpxParser';

export const OFF_TRACK_THRESHOLD_M = 50;
export const FAR_FROM_START_THRESHOLD_M = 500;
export const AUTO_REVERSE_TRIGGER_M = 50;
export const CIRCULAR_GAP_THRESHOLD_M = 250;

export interface ActiveGpxTrack {
  readonly id: string;
  readonly name: string;
  readonly points: readonly GpxTrackPoint[];
  readonly totalDistanceKm: number;
  readonly elevationGainM: number;
  readonly reversed: boolean;
  /** Si el usuario pulsó manualmente Invertir sentido, no sobrescribir automáticamente */
  readonly manualDirectionLock?: boolean;
  /** Distancia acumulada inicial (m) al empezar la sesión para detectar avance inverso real */
  readonly anchorProgressM?: number | null;
}

export interface GpxTrackEvaluation {
  readonly nearestIdx: number;
  readonly targetIdx: number;
  readonly distanceToTrackM: number;
  readonly offTrack: boolean;
  readonly bearingToGuideDeg: number;
  readonly progressPercent: number;
  readonly walkedTrackKm: number;
  readonly remainingKm: number;
  readonly totalKm: number;
  readonly distanceToStartM: number;
  readonly farFromStart: boolean;
  readonly isCircular: boolean;
  readonly reversed: boolean;
  readonly shouldAutoReverse: boolean;
  readonly currentElevationM: number | null;
  readonly profileSampled: readonly number[];
  readonly startPoint: GpxTrackPoint;
}

export function buildCumulativeDistancesM(points: readonly GpxTrackPoint[]): number[] {
  const cum: number[] = new Array(points.length);
  if (points.length === 0) return cum;
  cum[0] = 0;
  for (let i = 1; i < points.length; i += 1) {
    cum[i] =
      cum[i - 1] +
      haversineMeters(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
  }
  return cum;
}

export function isCircularTrack(points: readonly GpxTrackPoint[]): boolean {
  if (points.length < 6) return false;
  const cum = buildCumulativeDistancesM(points);
  const totalM = cum[cum.length - 1] ?? 0;
  if (totalM < 600) return false;
  const gapM = haversineMeters(
    points[0].lat,
    points[0].lon,
    points[points.length - 1].lat,
    points[points.length - 1].lon,
  );
  return gapM <= CIRCULAR_GAP_THRESHOLD_M;
}

export function getDirectedPoints(
  points: readonly GpxTrackPoint[],
  reversed: boolean,
): readonly GpxTrackPoint[] {
  if (!reversed) return points;
  return [...points].reverse();
}

export function sampleElevationProfile(
  points: readonly GpxTrackPoint[],
  maxSamples = 48,
): number[] {
  const raw = points.map((p) => p.ele).filter((e): e is number => typeof e === 'number' && Number.isFinite(e));
  if (raw.length < 2) return [];
  if (raw.length <= maxSamples) return raw.map((e) => Math.round(e));
  const out: number[] = [];
  for (let i = 0; i < maxSamples; i += 1) {
    const idx = Math.min(raw.length - 1, Math.round((i / (maxSamples - 1)) * (raw.length - 1)));
    out.push(Math.round(raw[idx]));
  }
  return out;
}

export function evaluateGpxTrackProgress(
  track: ActiveGpxTrack,
  lat: number,
  lon: number,
): GpxTrackEvaluation | null {
  if (!track.points || track.points.length < 2) return null;

  const isCircular = isCircularTrack(track.points);
  const pts = getDirectedPoints(track.points, track.reversed);
  const cumM = buildCumulativeDistancesM(pts);
  const totalM = Math.max(1, cumM[cumM.length - 1] ?? 1);

  let nearestIdx = 0;
  let minDistM = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const d = haversineMeters(lat, lon, pts[i].lat, pts[i].lon);
    if (d < minDistM) {
      minDistM = d;
      nearestIdx = i;
    }
  }

  const progressM = cumM[nearestIdx] ?? 0;
  const offTrack = minDistM > OFF_TRACK_THRESHOLD_M;

  // Buscar un punto objetivo adelantado ~40–60 m para estabilizar la flecha de dirección
  let targetIdx = nearestIdx;
  if (!offTrack) {
    for (let i = nearestIdx + 1; i < pts.length; i += 1) {
      targetIdx = i;
      if ((cumM[i] ?? 0) - progressM >= 45) break;
    }
  }

  const target = pts[targetIdx] ?? pts[nearestIdx];
  const bearingToGuideDeg = Math.round(bearingDegrees(lat, lon, target.lat, target.lon));

  const startPoint = pts[0];
  const distanceToStartM = Math.round(haversineMeters(lat, lon, startPoint.lat, startPoint.lon));
  const farFromStart = distanceToStartM > FAR_FROM_START_THRESHOLD_M;

  // Auto-inversión inteligente: si el usuario empezó cerca del final/inicio y ha avanzado >= 50 m hacia atrás
  let shouldAutoReverse = false;
  if (!track.manualDirectionLock && typeof track.anchorProgressM === 'number') {
    const deltaM = progressM - track.anchorProgressM;
    if (deltaM <= -AUTO_REVERSE_TRIGGER_M) {
      shouldAutoReverse = true;
    } else if (isCircular && track.anchorProgressM < 120 && progressM > totalM - 120 && progressM < totalM - AUTO_REVERSE_TRIGGER_M) {
      shouldAutoReverse = true;
    }
  }

  const walkedTrackKm = Number((progressM / 1000).toFixed(2));
  const totalKm = Number(Math.max(track.totalDistanceKm, totalM / 1000).toFixed(2));
  const remainingKm = Number(Math.max(0, totalKm - walkedTrackKm).toFixed(2));
  const progressPercent = Math.max(0, Math.min(100, Math.round((progressM / totalM) * 100)));
  const currentElevationM =
    typeof pts[nearestIdx]?.ele === 'number' ? Math.round(pts[nearestIdx].ele as number) : null;

  return {
    nearestIdx,
    targetIdx,
    distanceToTrackM: Math.round(minDistM),
    offTrack,
    bearingToGuideDeg,
    progressPercent,
    walkedTrackKm,
    remainingKm,
    totalKm,
    distanceToStartM,
    farFromStart,
    isCircular,
    reversed: track.reversed,
    shouldAutoReverse,
    currentElevationM,
    profileSampled: sampleElevationProfile(pts),
    startPoint,
  };
}

/**
 * URL nativa de navegación al punto de inicio del .gpx:
 * - iOS: Apple Maps (filosofía nativa de Apple)
 * - Android / Web: Google Maps
 */
export function buildExternalDirectionsUrl(lat: number, lon: number, platform: string): string {
  const cLat = lat.toFixed(5);
  const cLon = lon.toFixed(5);
  if (platform === 'ios') {
    return `https://maps.apple.com/?daddr=${cLat},${cLon}&dirflg=w`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${cLat},${cLon}&travelmode=walking`;
}
