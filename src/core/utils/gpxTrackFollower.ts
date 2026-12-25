/**
 * Motor puro 100 % offline de seguimiento de rutas .GPX (en paralelo a las migas de pan propias).
 * - Proyección exacta punto→segmento con ventana de continuidad (evita saltos en U / ida y vuelta / bucles).
 * - Distingue estados claros: `approaching_start` (aún lejos del inicio), `on_track`, `off_track`,
 *   `near_finish` y `returning_home` (pausa avisos inversos mientras regresas sobre tus migas).
 * - Detección robusta de sentido inverso con histéresis (~80 m netos en ≥ 2 lecturas) y `near_end`
 *   persistente hasta que el usuario pulsa «Cambiar» o «Ignorar».
 * - Proyección 2D vectorial exacta (ruta hecha + por delante + migas propias + peligros reales + bosque).
 */

import {
  bearingDegrees,
  haversineMeters,
  pointToSegmentNearest,
  type CanopySamplePoint,
  type HazardFeature,
} from '@/core/utils/activityRadarEngine';
import type { GpxTrackPoint } from '@/core/utils/gpxParser';

export const OFF_TRACK_THRESHOLD_M = 50;
export const FAR_FROM_START_THRESHOLD_M = 500;
export const REVERSE_SUGGEST_NET_M = 80;
export const REVERSE_SUGGEST_MIN_FIXES = 2;
export const REVERSE_REDISMISS_M = 120;
export const CIRCULAR_GAP_THRESHOLD_M = 250;
export const NEAR_END_MARGIN_M = 180;
export const NEAR_FINISH_DISTANCE_M = 120;
const CONTINUITY_WINDOW_M = 260;
const CONTINUITY_MAX_PENALTY_M = 28;
const DEG_TO_RAD = Math.PI / 180;

export type ReverseSuggestionReason = 'moving_backward' | 'near_end';
export type GpxRoutePhase =
  | 'approaching_start'
  | 'on_track'
  | 'off_track'
  | 'near_finish'
  | 'returning_home';

export interface ActiveGpxTrack {
  readonly id: string;
  readonly name: string;
  readonly points: readonly GpxTrackPoint[];
  readonly totalDistanceKm: number;
  readonly elevationGainM: number;
  readonly reversed: boolean;
  /** Si el usuario pulsó manualmente Invertir sentido, exige >= 120 m en contra para volver a sugerir */
  readonly manualDirectionLock?: boolean;
  /** true una vez que el usuario ha tocado el track (<= 50 m con GPS fiable <= 45 m) */
  readonly hasJoinedTrack?: boolean;
  /** true si el primer fix fiable de la sesión se registró junto al FINAL del track (para distinguir arranque inverso de llegada real) */
  readonly startedNearEnd?: boolean | null;
  /** Última distancia acumulada (m) válida sobre la ruta para ventana de continuidad */
  readonly lastProgressM?: number | null;
  /** Acumulado neto de retroceso (m) en lecturas consecutivas */
  readonly reverseEvidenceM?: number;
  /** Número de lecturas consecutivas retrocediendo */
  readonly reverseEvidenceCount?: number;
  /** Punto (m) donde el usuario descartó una sugerencia (para no repetirla sin nuevo avance en contra) */
  readonly dismissedReverseAtM?: number | null;
  /** @deprecated Conservado solo por compatibilidad con sesiones persistidas v1.2.7 */
  readonly anchorProgressM?: number | null;
}

export interface UpcomingTurnInfo {
  readonly direction: 'left' | 'right';
  readonly angleDeg: number;
  readonly distanceM: number;
}

export interface GpxTrackEvaluation {
  readonly nearestIdx: number;
  readonly targetIdx: number;
  readonly progressM: number;
  readonly totalTrackM: number;
  readonly distanceToTrackM: number;
  readonly offTrack: boolean;
  readonly routePhase: GpxRoutePhase;
  readonly hasJoinedTrack: boolean;
  readonly bearingToGuideDeg: number;
  readonly upcomingTurn: UpcomingTurnInfo | null;
  readonly progressPercent: number;
  readonly walkedTrackKm: number;
  readonly remainingKm: number;
  readonly totalKm: number;
  readonly distanceToStartM: number;
  readonly distanceToEndM: number;
  /** true solo si aún no se ha unido al track y el inicio queda a > 500 m */
  readonly farFromStart: boolean;
  readonly isCircular: boolean;
  readonly reversed: boolean;
  /** Sugerencia no destructiva para mostrar banner «Cambiar sentido» en lugar de invertir a ciegas */
  readonly suggestReverse: boolean;
  readonly suggestReverseReason: ReverseSuggestionReason | null;
  /** Metadatos actualizados de continuidad/histéresis para persistir en la sesión */
  readonly nextHasJoinedTrack: boolean;
  readonly nextStartedNearEnd: boolean | null;
  readonly nextLastProgressM: number | null;
  readonly nextReverseEvidenceM: number;
  readonly nextReverseEvidenceCount: number;
  readonly currentElevationM: number | null;
  readonly profileSampled: readonly number[];
  readonly startPoint: GpxTrackPoint;
  readonly nearestPoint: { readonly lat: number; readonly lon: number };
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
  const raw = points
    .map((p) => p.ele)
    .filter((e): e is number => typeof e === 'number' && Number.isFinite(e));
  if (raw.length < 2) return [];
  if (raw.length <= maxSamples) return raw.map((e) => Math.round(e));
  const out: number[] = [];
  for (let i = 0; i < maxSamples; i += 1) {
    const idx = Math.min(raw.length - 1, Math.round((i / (maxSamples - 1)) * (raw.length - 1)));
    out.push(Math.round(raw[idx]));
  }
  return out;
}

interface SegmentProjection {
  readonly segIdx: number;
  readonly t: number;
  readonly distanceM: number;
  readonly nearestLat: number;
  readonly nearestLon: number;
  readonly progressM: number;
}

function projectOntoSegment(
  lat: number,
  lon: number,
  a: GpxTrackPoint,
  b: GpxTrackPoint,
  cumA: number,
  cumB: number,
  segIdx: number,
): SegmentProjection {
  const res = pointToSegmentNearest(lat, lon, a.lat, a.lon, b.lat, b.lon);
  const segLen = Math.max(0, cumB - cumA);
  let t = 0;
  if (segLen > 0.01) {
    const cosLat = Math.cos(lat * DEG_TO_RAD);
    const dx = (b.lon - a.lon) * cosLat;
    const dy = b.lat - a.lat;
    const lenSq = dx * dx + dy * dy;
    if (lenSq > 1e-14) {
      const px = (res.nearestLon - a.lon) * cosLat;
      const py = res.nearestLat - a.lat;
      t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
    }
  }
  return {
    segIdx,
    t,
    distanceM: res.distanceM,
    nearestLat: res.nearestLat,
    nearestLon: res.nearestLon,
    progressM: cumA + t * segLen,
  };
}

function interpolatePointAtProgress(
  pts: readonly GpxTrackPoint[],
  cumM: readonly number[],
  targetProgressM: number,
): { lat: number; lon: number; idx: number } {
  const lastIdx = pts.length - 1;
  const totalM = cumM[lastIdx] ?? 0;
  if (targetProgressM <= 0) return { lat: pts[0].lat, lon: pts[0].lon, idx: 0 };
  if (targetProgressM >= totalM) return { lat: pts[lastIdx].lat, lon: pts[lastIdx].lon, idx: lastIdx };

  for (let i = 0; i < lastIdx; i += 1) {
    const aM = cumM[i] ?? 0;
    const bM = cumM[i + 1] ?? 0;
    if (targetProgressM >= aM && targetProgressM <= bM) {
      const span = bM - aM;
      const frac = span > 0.01 ? (targetProgressM - aM) / span : 0;
      return {
        lat: pts[i].lat + frac * (pts[i + 1].lat - pts[i].lat),
        lon: pts[i].lon + frac * (pts[i + 1].lon - pts[i].lon),
        idx: frac >= 0.5 ? i + 1 : i,
      };
    }
  }
  return { lat: pts[lastIdx].lat, lon: pts[lastIdx].lon, idx: lastIdx };
}

export interface EvaluateGpxOptions {
  /** Precisión actual del GPS en metros (se ignoran fixes muy ruidosos > 45 m para ancla y sentido inverso) */
  readonly gpsAccuracyM?: number;
  /** true cuando el usuario activó el modo Regresar sobre sus migas propias */
  readonly returningHome?: boolean;
}

export function evaluateGpxTrackProgress(
  track: ActiveGpxTrack,
  lat: number,
  lon: number,
  options?: EvaluateGpxOptions,
): GpxTrackEvaluation | null {
  if (!track.points || track.points.length < 2) return null;

  const isCircular = isCircularTrack(track.points);
  const pts = getDirectedPoints(track.points, track.reversed);
  const cumM = buildCumulativeDistancesM(pts);
  const totalM = Math.max(1, cumM[cumM.length - 1] ?? 1);
  const gpsAccuracyM = options?.gpsAccuracyM;
  const gpsReliable = gpsAccuracyM === undefined || gpsAccuracyM <= 45;
  const returningHome = Boolean(options?.returningHome);

  const prevProgress =
    typeof track.lastProgressM === 'number' && Number.isFinite(track.lastProgressM)
      ? Math.max(0, Math.min(totalM, track.lastProgressM))
      : null;
  const prevJoined = Boolean(track.hasJoinedTrack);

  let globalBest: SegmentProjection | null = null;
  let localBest: SegmentProjection | null = null;

  for (let i = 0; i < pts.length - 1; i += 1) {
    const proj = projectOntoSegment(lat, lon, pts[i], pts[i + 1], cumM[i], cumM[i + 1], i);
    if (!globalBest || proj.distanceM < globalBest.distanceM) {
      globalBest = proj;
    }
    if (prevProgress !== null) {
      const segMidM = (cumM[i] + cumM[i + 1]) * 0.5;
      const distAlong = Math.abs(segMidM - prevProgress);
      if (distAlong <= CONTINUITY_WINDOW_M && (!localBest || proj.distanceM < localBest.distanceM)) {
        localBest = proj;
      }
    }
  }

  if (!globalBest) return null;

  // Ventana de continuidad reforzada para rutas en U / ida y vuelta / cruces en 8:
  // prefiere el tramo continuo hasta (gpsAccuracy + 55 m), salvo que el otro brazo esté encima (< 20 m)
  // y el local esté claramente lejos (> 90 m).
  const localOkRadiusM = Math.max(55, (gpsAccuracyM ?? 15) + 55);
  const clearlySwitchedArm = globalBest.distanceM < 20 && (localBest?.distanceM ?? Infinity) > 90;
  const chosen =
    localBest &&
    !clearlySwitchedArm &&
    (localBest.distanceM <= localOkRadiusM ||
      localBest.distanceM <= globalBest.distanceM + CONTINUITY_MAX_PENALTY_M)
      ? localBest
      : globalBest;

  const nearestIdx = chosen.t >= 0.5 ? chosen.segIdx + 1 : chosen.segIdx;
  const progressM = chosen.progressM;
  const offTrack = chosen.distanceM > OFF_TRACK_THRESHOLD_M;
  const nextHasJoinedTrack = prevJoined || (gpsReliable && !offTrack);

  const startPoint = pts[0];
  const endPoint = pts[pts.length - 1];
  const distanceToStartM = Math.round(haversineMeters(lat, lon, startPoint.lat, startPoint.lon));
  const distanceToEndM = Math.round(haversineMeters(lat, lon, endPoint.lat, endPoint.lon));
  const progressPercent = Math.max(0, Math.min(100, Math.round((progressM / totalM) * 100)));

  // Distinguir con precisión si el usuario ARRANCÓ junto al final (p. ej. hacerla al revés)
  // vs si LLEGÓ al final tras haberla recorrido desde el principio.
  let nextStartedNearEnd: boolean | null =
    typeof track.startedNearEnd === 'boolean' ? track.startedNearEnd : null;
  if (nextStartedNearEnd === null && gpsReliable) {
    nextStartedNearEnd =
      distanceToEndM <= NEAR_END_MARGIN_M && distanceToEndM + 50 < distanceToStartM;
  }

  // Fase explícita para guiar al usuario correctamente en todos los escenarios
  const isNearFinish =
    prevJoined &&
    !nextStartedNearEnd &&
    progressPercent >= 88 &&
    distanceToEndM <= NEAR_FINISH_DISTANCE_M;
  let routePhase: GpxRoutePhase;
  if (returningHome) {
    routePhase = 'returning_home';
  } else if (!nextHasJoinedTrack && offTrack && distanceToStartM > 80) {
    routePhase = 'approaching_start';
  } else if (offTrack) {
    routePhase = 'off_track';
  } else if (isNearFinish) {
    routePhase = 'near_finish';
  } else {
    routePhase = 'on_track';
  }

  // Punto objetivo:
  // - approaching_start → apunta al inicio real del track (no a un tramo intermedio de una U)
  // - off_track (ya unido) → apunta al punto de reincorporación más cercano en ventana continua
  // - on_track / near_finish → ~50 m adelantado por el track dirigido
  let targetLat = chosen.nearestLat;
  let targetLon = chosen.nearestLon;
  let targetIdx = nearestIdx;
  if (routePhase === 'approaching_start') {
    targetLat = startPoint.lat;
    targetLon = startPoint.lon;
    targetIdx = 0;
  } else if (!offTrack) {
    const ahead = interpolatePointAtProgress(pts, cumM, Math.min(totalM, progressM + 50));
    targetLat = ahead.lat;
    targetLon = ahead.lon;
    targetIdx = ahead.idx;
  }
  const bearingToGuideDeg = Math.round(bearingDegrees(lat, lon, targetLat, targetLon));

  // Giro brusco próximo (>= 70° entre 20 y 75 m adelante) para avisar en bifurcaciones nocturnas
  let upcomingTurn: UpcomingTurnInfo | null = null;
  if (!offTrack && !returningHome && progressM + 75 < totalM) {
    const pBack = interpolatePointAtProgress(pts, cumM, Math.max(0, progressM));
    for (let lookM = 20; lookM <= 75; lookM += 10) {
      const pPivot = interpolatePointAtProgress(pts, cumM, Math.min(totalM, progressM + lookM));
      const pAfter = interpolatePointAtProgress(pts, cumM, Math.min(totalM, progressM + lookM + 25));
      const hIn = bearingDegrees(pBack.lat, pBack.lon, pPivot.lat, pPivot.lon);
      const hOut = bearingDegrees(pPivot.lat, pPivot.lon, pAfter.lat, pAfter.lon);
      let delta = ((hOut - hIn + 540) % 360) - 180;
      const absDelta = Math.abs(delta);
      if (absDelta >= 70 && absDelta <= 165) {
        upcomingTurn = {
          direction: delta < 0 ? 'left' : 'right',
          angleDeg: Math.round(absDelta),
          distanceM: lookM,
        };
        break;
      }
    }
  }

  // «Inicio a X — abrir en Maps» solo tiene sentido antes de incorporarse al track
  const farFromStart = !nextHasJoinedTrack && distanceToStartM > FAR_FROM_START_THRESHOLD_M;

  // Histéresis de sentido inverso (nunca invierte a ciegas ni se bloquea permanentemente)
  let nextEvidenceM = track.reverseEvidenceM ?? 0;
  let nextEvidenceCount = track.reverseEvidenceCount ?? 0;
  let nextLastProgressM: number | null = prevProgress;

  if (gpsReliable && !offTrack && !returningHome) {
    if (prevProgress === null) {
      nextLastProgressM = progressM;
      nextEvidenceM = 0;
      nextEvidenceCount = 0;
    } else {
      const stepDeltaM = progressM - prevProgress;
      if (Math.abs(stepDeltaM) <= 250) {
        if (stepDeltaM <= -4) {
          nextEvidenceM = Math.min(500, nextEvidenceM + Math.abs(stepDeltaM));
          nextEvidenceCount += 1;
          nextLastProgressM = progressM;
        } else if (stepDeltaM >= 6) {
          nextEvidenceM = Math.max(0, nextEvidenceM - stepDeltaM * 1.5);
          if (nextEvidenceM < 15) {
            nextEvidenceM = 0;
            nextEvidenceCount = 0;
          }
          nextLastProgressM = progressM;
        }
      } else {
        // Salto grande legítimo: re-anclar sin falso disparo
        nextLastProgressM = progressM;
        nextEvidenceM = 0;
        nextEvidenceCount = 0;
      }
    }
  }

  const dismissedAt =
    typeof track.dismissedReverseAtM === 'number' ? track.dismissedReverseAtM : null;
  const suppressedByDismiss =
    dismissedAt !== null && Math.abs(progressM - dismissedAt) < REVERSE_REDISMISS_M;
  const requiredNetM = track.manualDirectionLock ? REVERSE_REDISMISS_M : REVERSE_SUGGEST_NET_M;

  let suggestReverse = false;
  let suggestReverseReason: ReverseSuggestionReason | null = null;

  if (!returningHome && !isNearFinish && !suppressedByDismiss && gpsReliable) {
    // 1) Evidencia sostenida de marcha atrás en ≥ 2 fixes consecutivos
    if (nextEvidenceCount >= REVERSE_SUGGEST_MIN_FIXES && nextEvidenceM >= requiredNetM) {
      suggestReverse = true;
      suggestReverseReason = 'moving_backward';
    } else if (
      // 2) Si la sesión arrancó claramente más cerca del FINAL que del INICIO, mantener la sugerencia
      //    visible en lecturas sucesivas hasta que el usuario pulse Cambiar o Ignorar.
      !track.manualDirectionLock &&
      nextStartedNearEnd === true &&
      distanceToEndM <= NEAR_END_MARGIN_M &&
      distanceToEndM + 50 < distanceToStartM
    ) {
      suggestReverse = true;
      suggestReverseReason = 'near_end';
    }
  }

  const walkedTrackKm = Number((progressM / 1000).toFixed(2));
  const totalKm = Number(Math.max(track.totalDistanceKm, totalM / 1000).toFixed(2));
  const remainingKm = Number(Math.max(0, totalKm - walkedTrackKm).toFixed(2));
  const currentElevationM =
    typeof pts[nearestIdx]?.ele === 'number' ? Math.round(pts[nearestIdx].ele as number) : null;

  return {
    nearestIdx,
    targetIdx,
    progressM,
    totalTrackM: totalM,
    distanceToTrackM: Math.round(chosen.distanceM),
    offTrack,
    routePhase,
    hasJoinedTrack: nextHasJoinedTrack,
    bearingToGuideDeg,
    upcomingTurn,
    progressPercent,
    walkedTrackKm,
    remainingKm,
    totalKm,
    distanceToStartM,
    distanceToEndM,
    farFromStart,
    isCircular,
    reversed: track.reversed,
    suggestReverse,
    suggestReverseReason,
    nextHasJoinedTrack,
    nextStartedNearEnd,
    nextLastProgressM,
    nextReverseEvidenceM: Math.round(nextEvidenceM),
    nextReverseEvidenceCount: nextEvidenceCount,
    currentElevationM,
    profileSampled: sampleElevationProfile(pts),
    startPoint,
    nearestPoint: { lat: chosen.nearestLat, lon: chosen.nearestLon },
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

export type Radar2DZoom = 250 | 600 | 'fit';

export interface Radar2DPoint {
  readonly x: number;
  readonly y: number;
}

export interface Radar2DHazardLine {
  readonly id: string;
  readonly kind: HazardFeature['kind'];
  readonly points: string;
  readonly isActive: boolean;
}

export interface Radar2DChevron {
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
}

export interface Radar2DGeometry {
  readonly walkedPoints: string;
  readonly aheadPoints: string;
  readonly breadcrumbPoints: string;
  readonly breadcrumbReturnDonePoints: string;
  readonly breadcrumbReturnAheadPoints: string;
  readonly returnChevrons: readonly Radar2DChevron[];
  readonly hazardLines: readonly Radar2DHazardLine[];
  readonly forestDots: readonly Radar2DPoint[];
  readonly startMarker: Radar2DPoint | null;
  readonly endMarker: Radar2DPoint | null;
  readonly effectiveRadiusM: number;
  readonly hasHazardsInView: boolean;
  readonly hasForestInView: boolean;
}

/**
 * Calcula un centro aproximado de la ruta para la vista previa 2D cuando aún no hay señal GPS.
 */
export function computeTrackCenter(points: readonly GpxTrackPoint[]): { lat: number; lon: number } {
  if (points.length === 0) return { lat: 0, lon: 0 };
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lon < minLon) minLon = p.lon;
    if (p.lon > maxLon) maxLon = p.lon;
  }
  return { lat: (minLat + maxLat) * 0.5, lon: (minLon + maxLon) * 0.5 };
}

/**
 * Proyecta el track .gpx dirigido, las migas de pan propias, los peligros cartografiados reales
 * (barranco/carretera/vía/agua) y los puntos de bosque denso al espacio SVG del radar con una
 * ÚNICA escala exacta (`radiusPx / effectiveRadiusM`) y rotación `-headingDeg`.
 */
export function buildRadar2DGeometry(params: {
  readonly points: readonly GpxTrackPoint[];
  readonly reversed: boolean;
  readonly progressM: number;
  readonly userLat: number;
  readonly userLon: number;
  readonly headingDeg: number;
  readonly zoom: Radar2DZoom;
  readonly breadcrumbs?: readonly { readonly lat: number; readonly lon: number }[];
  readonly returningHome?: boolean;
  readonly returnTargetIndex?: number | null;
  readonly hazards?: readonly HazardFeature[];
  readonly activeHazardIds?: readonly string[];
  readonly canopyPoints?: readonly CanopySamplePoint[];
  readonly cx?: number;
  readonly cy?: number;
  readonly radiusPx?: number;
}): Radar2DGeometry {
  const {
    points,
    reversed,
    progressM,
    userLat,
    userLon,
    headingDeg,
    zoom,
    breadcrumbs = [],
    returningHome = false,
    returnTargetIndex = null,
    hazards = [],
    activeHazardIds = [],
    canopyPoints = [],
    cx = 130,
    cy = 130,
    radiusPx = 108,
  } = params;

  const hasTrack = points.length >= 2;
  const directed = hasTrack ? getDirectedPoints(points, reversed) : [];
  const cumM = hasTrack ? buildCumulativeDistancesM(directed) : [];
  const cosLat = Math.cos(userLat * DEG_TO_RAD);
  const metersPerLat = 111_320;
  const metersPerLon = 111_320 * cosLat;
  const rad = (-headingDeg * Math.PI) / 180;
  const cosH = Math.cos(rad);
  const sinH = Math.sin(rad);

  const toLocalMeters = (lat: number, lon: number): { rx: number; ry: number } => {
    const eastM = (lon - userLon) * metersPerLon;
    const northM = (lat - userLat) * metersPerLat;
    return {
      rx: eastM * cosH + northM * sinH,
      ry: -eastM * sinH + northM * cosH,
    };
  };

  let effectiveRadiusM = typeof zoom === 'number' ? zoom : 250;
  if (zoom === 'fit') {
    let maxDist = 120;
    const fitPts = hasTrack ? directed : breadcrumbs;
    for (const p of fitPts) {
      const m = toLocalMeters(p.lat, p.lon);
      const d = Math.hypot(m.rx, m.ry);
      if (d > maxDist) maxDist = d;
    }
    effectiveRadiusM = maxDist * 1.12;
  }

  const scale = radiusPx / Math.max(50, effectiveRadiusM);
  const toSvg = (lat: number, lon: number): Radar2DPoint => {
    const m = toLocalMeters(lat, lon);
    return {
      x: cx + m.rx * scale,
      y: cy - m.ry * scale,
    };
  };

  const walked: string[] = [];
  const ahead: string[] = [];
  let aheadWithStart: string[] = [];
  if (hasTrack) {
    const split = interpolatePointAtProgress(directed, cumM, progressM);
    const splitSvg = toSvg(split.lat, split.lon);
    for (let i = 0; i < directed.length; i += 1) {
      const pt = toSvg(directed[i].lat, directed[i].lon);
      const s = `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      const ptM = cumM[i] ?? 0;
      if (ptM <= progressM) {
        walked.push(s);
      } else {
        ahead.push(s);
      }
    }
    const splitStr = `${splitSvg.x.toFixed(1)},${splitSvg.y.toFixed(1)}`;
    if (walked.length > 0) walked.push(splitStr);
    aheadWithStart = ahead.length > 0 ? [splitStr, ...ahead] : [];
  }

  const crumbPts: string[] = [];
  const crumbDonePts: string[] = [];
  const crumbAheadPts: string[] = [];
  const returnChevrons: Radar2DChevron[] = [];

  if (breadcrumbs.length >= 2) {
    const step = breadcrumbs.length > 180 ? Math.ceil(breadcrumbs.length / 180) : 1;
    if (returningHome && typeof returnTargetIndex === 'number') {
      const clampedTarget = Math.max(0, Math.min(breadcrumbs.length - 1, returnTargetIndex));
      const aheadSvgPts: Radar2DPoint[] = [];
      for (let i = 0; i <= clampedTarget; i += step) {
        const p = toSvg(breadcrumbs[i].lat, breadcrumbs[i].lon);
        aheadSvgPts.push(p);
        crumbAheadPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      const targetPt = toSvg(breadcrumbs[clampedTarget].lat, breadcrumbs[clampedTarget].lon);
      if (aheadSvgPts.length === 0 || Math.hypot(aheadSvgPts[aheadSvgPts.length - 1].x - targetPt.x, aheadSvgPts[aheadSvgPts.length - 1].y - targetPt.y) > 0.5) {
        aheadSvgPts.push(targetPt);
        crumbAheadPts.push(`${targetPt.x.toFixed(1)},${targetPt.y.toFixed(1)}`);
      }
      // Unir visualmente desde el usuario (centro cx,cy) hasta el siguiente punto objetivo
      crumbAheadPts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);

      // Colocar micro-flechas (chevrones) a lo largo de la vuelta apuntando hacia el inicio (índice 0)
      let distAccum = 0;
      for (let i = aheadSvgPts.length - 1; i > 0; i -= 1) {
        const from = aheadSvgPts[i];
        const to = aheadSvgPts[i - 1];
        const segLen = Math.hypot(to.x - from.x, to.y - from.y);
        distAccum += segLen;
        if (distAccum >= 46 && segLen >= 8 && returnChevrons.length < 5) {
          distAccum = 0;
          const mx = (from.x + to.x) * 0.5;
          const my = (from.y + to.y) * 0.5;
          const angleDeg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
          returnChevrons.push({ x: mx, y: my, angleDeg });
        }
      }

      // Tramo ya desandado (clampedTarget -> último punto registrado)
      for (let i = clampedTarget; i < breadcrumbs.length; i += step) {
        const p = toSvg(breadcrumbs[i].lat, breadcrumbs[i].lon);
        crumbDonePts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      const last = breadcrumbs[breadcrumbs.length - 1];
      const lp = toSvg(last.lat, last.lon);
      crumbDonePts.push(`${lp.x.toFixed(1)},${lp.y.toFixed(1)}`);
    } else {
      for (let i = 0; i < breadcrumbs.length; i += step) {
        const p = toSvg(breadcrumbs[i].lat, breadcrumbs[i].lon);
        crumbPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      const last = breadcrumbs[breadcrumbs.length - 1];
      const lp = toSvg(last.lat, last.lon);
      crumbPts.push(`${lp.x.toFixed(1)},${lp.y.toFixed(1)}`);
    }
  }

  // Peligros reales (barranco, carretera, vía, agua) proyectados a la MISMA escala exacta
  const cullRadiusM = effectiveRadiusM * 1.45;
  const activeSet = new Set(activeHazardIds);
  const hazardLines: Radar2DHazardLine[] = [];
  for (const h of hazards) {
    if (h.points.length < 2) continue;
    let inView = false;
    const svgPts: string[] = [];
    for (const [hLat, hLon] of h.points) {
      const lm = toLocalMeters(hLat, hLon);
      if (Math.hypot(lm.rx, lm.ry) <= cullRadiusM) {
        inView = true;
      }
      svgPts.push(`${(cx + lm.rx * scale).toFixed(1)},${(cy - lm.ry * scale).toFixed(1)}`);
    }
    if (inView) {
      hazardLines.push({
        id: h.id,
        kind: h.kind,
        points: svgPts.join(' '),
        isActive: activeSet.has(h.id),
      });
    }
  }

  // Bosque denso proyectado con la misma escala exacta
  const forestDots: Radar2DPoint[] = [];
  for (const cp of canopyPoints) {
    if (!cp.isForest) continue;
    const lm = toLocalMeters(cp.lat, cp.lon);
    if (Math.hypot(lm.rx, lm.ry) <= effectiveRadiusM * 1.15) {
      forestDots.push({
        x: cx + lm.rx * scale,
        y: cy - lm.ry * scale,
      });
    }
  }

  const startMarker = hasTrack
    ? toSvg(directed[0].lat, directed[0].lon)
    : breadcrumbs.length > 0
      ? toSvg(breadcrumbs[0].lat, breadcrumbs[0].lon)
      : null;
  const endMarker = hasTrack
    ? toSvg(directed[directed.length - 1].lat, directed[directed.length - 1].lon)
    : null;

  return {
    walkedPoints: walked.length >= 2 ? walked.join(' ') : '',
    aheadPoints: aheadWithStart.length >= 2 ? aheadWithStart.join(' ') : '',
    breadcrumbPoints: crumbPts.length >= 2 ? crumbPts.join(' ') : '',
    breadcrumbReturnDonePoints: crumbDonePts.length >= 2 ? crumbDonePts.join(' ') : '',
    breadcrumbReturnAheadPoints: crumbAheadPts.length >= 2 ? crumbAheadPts.join(' ') : '',
    returnChevrons,
    hazardLines,
    forestDots,
    startMarker,
    endMarker,
    effectiveRadiusM: Math.round(effectiveRadiusM),
    hasHazardsInView: hazardLines.length > 0,
    hasForestInView: forestDots.length > 0,
  };
}
