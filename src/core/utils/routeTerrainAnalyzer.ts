/**
 * Analizador de cubierta forestal (bosque/zonas frondosas vía ESA WorldCover 10m / OSM)
 * y derivadas de pendiente por 3 tercios para rutas .gpx y rutas externas (Wikiloc/Komoot).
 *
 * - Con .gpx: analiza los 3 tercios exactos (Inicio · Tramo central · Final) en bosque y pendientes.
 * - Solo con enlace externo (sin .gpx): estima la densidad arbórea del entorno (~1,2 km de radio)
 *   y la pendiente media a partir de distancia + desnivel acumulado.
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { getV20Strings } from '@/core/i18n/v20Strings';
import type { GpxSlopeSummary } from '@/core/utils/gpxParser';

export type CanopyThirdCategory = 'dense' | 'mixed' | 'open' | 'unknown';

export interface RouteTerrainAnalysis {
  readonly mode: 'gpx_thirds' | 'area_estimate';
  /** Clasificación por tercios (solo en modo gpx_thirds) */
  readonly canopyThirds?: readonly [CanopyThirdCategory, CanopyThirdCategory, CanopyThirdCategory];
  /** % estimado de cubierta arbórea en cada tercio (0..100) o global en modo area_estimate */
  readonly canopyThirdPercents?: readonly [number, number, number];
  readonly overallCanopyPercent: number | null;
  readonly slopeSummary?: GpxSlopeSummary | null;
  readonly distanceKm?: number;
  readonly elevationGainM?: number;
  readonly source: 'esa_worldcover_10m' | 'osm_overpass' | 'slope_only';
}

export interface RouteTerrainNarrative {
  readonly headline: string;
  readonly details: readonly string[];
  readonly cardBriefLine: string;
  readonly hasCanopyData: boolean;
  readonly hasSlopeAlert: boolean;
}

const CANOPY_API_PROD = 'https://moonwalker.alvarvaillo.workers.dev/api/canopy';
const sessionCanopyCache = new Map<string, { results: Array<boolean | null>; source: 'esa_worldcover_10m' | 'osm_overpass' }>();

function resolveCanopyApiBase(): string {
  if (typeof window !== 'undefined' && window.location?.hostname?.endsWith('.workers.dev')) {
    return '/api/canopy';
  }
  return CANOPY_API_PROD;
}

/**
 * Genera 9 puntos (centro + anillo de 8 direcciones a ~1,1 km) para evaluar el entorno forestal
 * de una ruta compartida sin archivo .gpx.
 */
export function buildAreaSampleCoords(lat: number, lon: number, radiusKm = 1.1): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [[Number(lat.toFixed(4)), Number(lon.toFixed(4))]];
  const dLatDeg = radiusKm / 111.32;
  const dLonDeg = radiusKm / Math.max(18, 111.32 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i < 8; i += 1) {
    const ang = (i * Math.PI) / 4;
    pts.push([
      Number((lat + Math.cos(ang) * dLatDeg).toFixed(4)),
      Number((lon + Math.sin(ang) * dLonDeg).toFixed(4)),
    ]);
  }
  return pts;
}

/**
 * Consulta directa de respaldo a ESA WorldCover 2021 WMS (10m satelital gratuito) para un punto
 * por si el Worker perimetral aún no está desplegado con `/api/canopy`.
 */
async function queryEsaWorldCoverPoint(
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<boolean | null> {
  const d = 0.00018;
  const bbox = `${(lat - d).toFixed(5)},${(lon - d).toFixed(5)},${(lat + d).toFixed(5)},${(lon + d).toFixed(5)}`;
  const url =
    'https://services.terrascope.be/wms/v2?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo' +
    '&LAYERS=WORLDCOVER_2021_MAP&QUERY_LAYERS=WORLDCOVER_2021_MAP&INFO_FORMAT=application/json' +
    `&CRS=EPSG:4326&BBOX=${bbox}&WIDTH=3&HEIGHT=3&I=1&J=1`;
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: Array<{ properties?: Record<string, unknown> }>;
    };
    const props = data.features?.[0]?.properties;
    if (!props) return null;
    const rawVal = Object.values(props).find((v) => typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v)));
    if (rawVal === undefined) return null;
    const cls = Number(rawVal);
    if (!Number.isFinite(cls) || cls <= 0) return null;
    // Clase 10 = Tree cover en ESA WorldCover 10m
    return cls === 10;
  } catch {
    return null;
  }
}

export async function fetchCanopySamples(
  coords: readonly (readonly [number, number])[],
  signal?: AbortSignal,
): Promise<{ results: Array<boolean | null>; source: 'esa_worldcover_10m' | 'osm_overpass' } | null> {
  if (coords.length === 0) return null;
  const trimmed = coords.slice(0, 15);
  const key = trimmed.map(([la, lo]) => `${la.toFixed(3)},${lo.toFixed(3)}`).join('|');
  const cached = sessionCanopyCache.get(key);
  if (cached) return cached;

  // 1. Intentar el Worker cacheado (/api/canopy)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const res = await fetch(`${resolveCanopyApiBase()}?pts=${encodeURIComponent(key)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    if (res.ok) {
      const payload = (await res.json()) as {
        results?: Array<{ isForest?: boolean | null }>;
        source?: 'esa_worldcover_10m' | 'osm_overpass' | 'unavailable';
      };
      if (Array.isArray(payload.results) && payload.results.length > 0 && payload.source && payload.source !== 'unavailable') {
        const mapped = payload.results.map((r) => (typeof r?.isForest === 'boolean' ? r.isForest : null));
        if (mapped.some((v) => v !== null)) {
          const entry = { results: mapped, source: payload.source };
          sessionCanopyCache.set(key, entry);
          return entry;
        }
      }
    }
  } catch {
    // intentar respaldo directo ESA WorldCover
  }

  // 2. Respaldo directo ESA WorldCover 10m (máx 9 muestras en paralelo)
  if (signal?.aborted) return null;
  try {
    const directResults = await Promise.all(
      trimmed.map(([la, lo]) => queryEsaWorldCoverPoint(la, lo, signal)),
    );
    if (directResults.some((v) => v !== null)) {
      const entry = { results: directResults, source: 'esa_worldcover_10m' as const };
      sessionCanopyCache.set(key, entry);
      return entry;
    }
  } catch {
    // offline o bloqueado
  }

  return null;
}

export function classifyCanopyPercent(pct: number | null): CanopyThirdCategory {
  if (pct === null || !Number.isFinite(pct)) return 'unknown';
  if (pct >= 55) return 'dense';
  if (pct >= 25) return 'mixed';
  return 'open';
}

export function aggregateGpxCanopyAnalysis(params: {
  samples: readonly (boolean | null)[];
  source: 'esa_worldcover_10m' | 'osm_overpass' | 'slope_only';
  slopeSummary?: GpxSlopeSummary | null;
  distanceKm?: number;
  elevationGainM?: number;
}): RouteTerrainAnalysis {
  const { samples, source, slopeSummary = null, distanceKm, elevationGainM } = params;
  const validAll = samples.filter((v): v is boolean => v !== null);
  const overallCanopyPercent =
    validAll.length > 0
      ? Math.round((validAll.filter(Boolean).length / validAll.length) * 100)
      : null;

  const thirdSlices = [0, 1, 2].map((t) => {
    const start = Math.floor((t * samples.length) / 3);
    const end = Math.max(start + 1, Math.floor(((t + 1) * samples.length) / 3));
    const slice = samples.slice(start, end).filter((v): v is boolean => v !== null);
    if (slice.length === 0) return null;
    return Math.round((slice.filter(Boolean).length / slice.length) * 100);
  });

  const canopyThirds: readonly [CanopyThirdCategory, CanopyThirdCategory, CanopyThirdCategory] = [
    classifyCanopyPercent(thirdSlices[0]),
    classifyCanopyPercent(thirdSlices[1]),
    classifyCanopyPercent(thirdSlices[2]),
  ];
  const canopyThirdPercents: readonly [number, number, number] = [
    thirdSlices[0] ?? -1,
    thirdSlices[1] ?? -1,
    thirdSlices[2] ?? -1,
  ];

  return {
    mode: 'gpx_thirds',
    canopyThirds,
    canopyThirdPercents,
    overallCanopyPercent,
    slopeSummary,
    distanceKm,
    elevationGainM,
    source: validAll.length > 0 ? source : 'slope_only',
  };
}

export function aggregateAreaCanopyAnalysis(params: {
  samples: readonly (boolean | null)[];
  source: 'esa_worldcover_10m' | 'osm_overpass' | 'slope_only';
  distanceKm?: number;
  elevationGainM?: number;
}): RouteTerrainAnalysis {
  const validAll = params.samples.filter((v): v is boolean => v !== null);
  const overallCanopyPercent =
    validAll.length > 0
      ? Math.round((validAll.filter(Boolean).length / validAll.length) * 100)
      : null;

  return {
    mode: 'area_estimate',
    overallCanopyPercent,
    distanceKm: params.distanceKm,
    elevationGainM: params.elevationGainM,
    source: validAll.length > 0 ? params.source : 'slope_only',
  };
}

export function buildRouteTerrainNarrative(
  analysis: RouteTerrainAnalysis,
  lang: AppLanguage,
): RouteTerrainNarrative {
  const v20 = getV20Strings(lang);
  const catLabel = (c: CanopyThirdCategory): string => {
    if (c === 'dense') return v20.terrainCanopyDense;
    if (c === 'mixed') return v20.terrainCanopyMixed;
    if (c === 'open') return v20.terrainCanopyOpen;
    return v20.terrainCanopyUnknown;
  };

  const details: string[] = [];
  let headline = '';
  let hasCanopyData = false;
  let hasSlopeAlert = false;

  if (analysis.mode === 'gpx_thirds' && analysis.canopyThirds) {
    const [c0, c1, c2] = analysis.canopyThirds;
    const anyKnown = c0 !== 'unknown' || c1 !== 'unknown' || c2 !== 'unknown';
    if (anyKnown) {
      hasCanopyData = true;
      headline = `${v20.terrainThirdsPrefix}: ${v20.terrainThirdNames[0]} ${catLabel(c0)}, ${v20.terrainThirdNames[1]} ${catLabel(c1)}, ${v20.terrainThirdNames[2]} ${catLabel(c2)}.`;
      const denseIdxs = ([0, 1, 2] as const).filter((i) => analysis.canopyThirds![i] === 'dense');
      if (denseIdxs.length > 0) {
        const joiner = lang === 'en' ? ' & ' : lang === 'fr' ? ' et ' : lang === 'de' ? ' & ' : lang === 'ca' ? ' i ' : ' y ';
        const names = denseIdxs.map((i) => v20.terrainThirdNames[i]);
        const joined =
          names.length === 3
            ? `${names[0]}, ${names[1]}${joiner}${names[2]}`
            : names.join(joiner);
        details.push(v20.terrainHeadlampUseAt(joined));
      }
    }
  } else if (analysis.overallCanopyPercent !== null) {
    hasCanopyData = true;
    headline = v20.terrainAreaSummary(analysis.overallCanopyPercent);
  }

  // Derivadas de pendiente del GPX (o pendiente media por desnivel/distancia)
  if (analysis.slopeSummary) {
    const ss = analysis.slopeSummary;
    if (ss.steepDescentThirdIndex !== null) {
      hasSlopeAlert = true;
      details.push(
        v20.terrainSteepDescent(
          ss.thirds[ss.steepDescentThirdIndex].maxDescentPercent,
          v20.terrainThirdNames[ss.steepDescentThirdIndex],
        ),
      );
    }
    if (ss.steepClimbThirdIndex !== null) {
      hasSlopeAlert = true;
      details.push(
        v20.terrainSteepClimb(
          ss.thirds[ss.steepClimbThirdIndex].maxClimbPercent,
          v20.terrainThirdNames[ss.steepClimbThirdIndex],
        ),
      );
    }
  } else if (
    analysis.elevationGainM !== undefined &&
    analysis.elevationGainM >= 180 &&
    analysis.distanceKm !== undefined &&
    analysis.distanceKm >= 1
  ) {
    // Estimación de pendiente media de ascenso (~mitad de la distancia en ida y vuelta)
    const avgPct = Math.min(35, Math.round((analysis.elevationGainM / (analysis.distanceKm * 500)) * 100));
    if (avgPct >= 6) {
      hasSlopeAlert = true;
      details.push(v20.terrainAvgDemand(analysis.elevationGainM, analysis.distanceKm, avgPct));
    }
  }

  if (!headline && details.length > 0) {
    headline = details.shift()!;
  }

  const cardBriefLine = [headline, details[0]].filter(Boolean).join(' ');

  return {
    headline,
    details,
    cardBriefLine,
    hasCanopyData,
    hasSlopeAlert,
  };
}
