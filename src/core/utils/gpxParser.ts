/**
 * Parser universal 100 % offline de archivos GPX (Wikiloc, Komoot, AllTrails, Garmin, OsmAnd, OruxMaps).
 * Extrae nombre de la ruta, coordenadas de inicio y punto medio/cima, distancia real (km),
 * desnivel positivo/negativo acumulado (+D m / -D m) y duración estimada de caminata (regla Naismith/MIDE).
 */

import { parseNightProfileXml, type MwNightProfile } from '@/core/utils/gpxNightProfile';

export interface GpxThirdSlopeStats {
  /** Pendiente máxima sostenida de ascenso en % (positivo, ej. 14) */
  readonly maxClimbPercent: number;
  /** Pendiente máxima sostenida de descenso en % (magnitud positiva, ej. 16 para -16%) */
  readonly maxDescentPercent: number;
  readonly gainM: number;
  readonly lossM: number;
}

export interface GpxSlopeSummary {
  readonly thirds: readonly [GpxThirdSlopeStats, GpxThirdSlopeStats, GpxThirdSlopeStats];
  readonly maxClimbPercent: number;
  readonly maxDescentPercent: number;
  /** Índice de tercio (0, 1 o 2) con subida sostenida >= 12% más exigente, o null */
  readonly steepClimbThirdIndex: 0 | 1 | 2 | null;
  /** Índice de tercio (0, 1 o 2) con descenso sostenido >= 12% más pronunciado, o null */
  readonly steepDescentThirdIndex: 0 | 1 | 2 | null;
}

export interface GpxBacktrackInfo {
  /** Número de retrocesos / idas y vueltas detectados */
  readonly detectedSpurCount: number;
  /** Metros totales en esos retrocesos (ida + vuelta) */
  readonly detectedSpurMeters: number;
  /** Distancia total original sin limpiar (km) */
  readonly originalDistanceKm: number;
  /** true si los retrocesos fueron efectivamente limpiados de los cálculos (Pro) */
  readonly cleaned: boolean;
  /** Umbral aplicado (m, solo ida) */
  readonly thresholdMeters: number;
}

export interface ParseGpxOptions {
  /** Distancia máxima (m, solo ida) para recortar retrocesos en modo Pro. 0 = solo detectar. */
  readonly maxBacktrackCleanupMeters?: number;
  /** Distancia máxima (m, solo ida) para aviso informativo gratuito (def. 1000 m). */
  readonly maxBacktrackDetectMeters?: number;
}

export interface GpxTrackPoint {
  readonly lat: number;
  readonly lon: number;
  readonly ele?: number | null;
}

export interface ParsedGpxRoute {
  readonly name: string;
  readonly startLat: number;
  readonly startLon: number;
  readonly centerLat: number;
  readonly centerLon: number;
  readonly pointCount: number;
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly elevationLossM: number;
  readonly maxElevationM: number | null;
  readonly minElevationM: number | null;
  /** Perfil de elevación muestreado (hasta 64 cotas en metros) para dibujar silueta en tarjetas */
  readonly elevationProfile: readonly number[];
  /** Track simplificado (hasta 300 puntos) para seguimiento 100 % offline en paralelo a las migas */
  readonly trackPoints: readonly GpxTrackPoint[];
  /** 12 coordenadas [lat, lon] repartidas uniformemente (4 por tercio) para análisis satelital de bosque */
  readonly sampledCoords: readonly (readonly [number, number])[];
  /** Derivadas locales de pendiente por tercios (100% offline, suavizadas para filtrar ruido GPS) */
  readonly slopeSummary: GpxSlopeSummary | null;
  /** Duración estimada de marcha nocturna en minutos (redondeada a pasos de 15 min, 30..480) */
  readonly estimatedDurationMinutes: number;
  /** Detección / limpieza opcional de idas y vueltas erróneas (solo planificación) */
  readonly backtrackInfo?: GpxBacktrackInfo | null;
  /** Enlace original embebido en `<link href="https://...">` (Wikiloc, Komoot, AllTrails, etc.) */
  readonly sourceUrl?: string | null;
  /** Perfil nocturno estructurado `mw:night-v1` (si el GPX fue exportado por MoonWalker u otra app compatible) */
  readonly nightProfile?: MwNightProfile | null;
}

interface GpxSpurSpan {
  readonly startIdx: number;
  readonly endIdx: number;
  readonly loopMeters: number;
  readonly durationMs: number;
}

function computeOverlapRatio(points: readonly GpxPoint[], startIdx: number, endIdx: number): number {
  const count = endIdx - startIdx;
  if (count < 4) return 0;
  const midIdx = startIdx + Math.floor(count / 2);
  let nearCount = 0;
  let totalChecked = 0;
  const RETURN_MATCH_M = 35;

  for (let r = midIdx + 1; r < endIdx; r += 1) {
    totalChecked += 1;
    let minDistM = Infinity;
    for (let o = startIdx; o <= midIdx; o += 1) {
      const dM = haversineKm(points[r].lat, points[r].lon, points[o].lat, points[o].lon) * 1000;
      if (dM < minDistM) {
        minDistM = dM;
        if (minDistM <= RETURN_MATCH_M) break;
      }
    }
    if (minDistM <= RETURN_MATCH_M) nearCount += 1;
  }
  return totalChecked > 0 ? nearCount / totalChecked : 0;
}

/**
 * Detecta tramos de ida y vuelta sobre el mismo sendero (despistes nocturnos o bifurcaciones erróneas)
 * sin tocar zetas de subida (|Δele| > 15 m), bucles circulares distintos ni rutas > 40 % del track.
 */
export function detectBacktrackingSpurs(
  points: readonly GpxPoint[],
  maxOneWayMeters: number,
): GpxSpurSpan[] {
  if (points.length < 5 || maxOneWayMeters <= 0) return [];
  const maxLoopM = maxOneWayMeters * 2;
  const MIN_LOOP_M = 60;
  const MAX_RETURN_GAP_M = 35;
  const MAX_ELE_DIFF_M = 15;
  const MIN_OVERLAP_RATIO = 0.55;

  const cumDistM: number[] = new Array(points.length).fill(0);
  for (let i = 1; i < points.length; i += 1) {
    cumDistM[i] =
      cumDistM[i - 1] +
      haversineKm(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon) * 1000;
  }
  const totalDistM = cumDistM[cumDistM.length - 1];
  if (totalDistM < 120) return [];
  const maxAllowedSingleLoopM = Math.min(maxLoopM, totalDistM * 0.4);

  // Proteger el punto más lejano (cima / retorno real en rutas de ida y vuelta)
  const origin = points[0];
  let globalMaxDistFromOriginM = 0;
  const distFromOriginM: number[] = new Array(points.length).fill(0);
  for (let k = 0; k < points.length; k += 1) {
    const d = haversineKm(origin.lat, origin.lon, points[k].lat, points[k].lon) * 1000;
    distFromOriginM[k] = d;
    if (d > globalMaxDistFromOriginM) globalMaxDistFromOriginM = d;
  }

  const spans: GpxSpurSpan[] = [];
  let i = 0;
  while (i < points.length - 3) {
    let bestJ = -1;
    let bestLoopM = 0;
    const pI = points[i];

    for (let j = i + 3; j < points.length; j += 1) {
      const loopM = cumDistM[j] - cumDistM[i];
      if (loopM > maxAllowedSingleLoopM) break;
      if (loopM < MIN_LOOP_M) continue;

      const pJ = points[j];
      const gapM = haversineKm(pI.lat, pI.lon, pJ.lat, pJ.lon) * 1000;
      if (gapM > MAX_RETURN_GAP_M) continue;

      if (pI.ele !== null && pJ.ele !== null && Math.abs(pJ.ele - pI.ele) > MAX_ELE_DIFF_M) {
        continue;
      }

      const overlap = computeOverlapRatio(points, i, j);
      if (overlap >= MIN_OVERLAP_RATIO) {
        bestJ = j;
        bestLoopM = loopM;
      }
    }

    if (bestJ > i) {
      // No recortar el giro de cima / punto más alejado de una ruta de ida y vuelta real
      let spanMaxDistFromOriginM = 0;
      for (let k = i; k <= bestJ; k += 1) {
        if (distFromOriginM[k] > spanMaxDistFromOriginM) {
          spanMaxDistFromOriginM = distFromOriginM[k];
        }
      }
      if (spanMaxDistFromOriginM >= globalMaxDistFromOriginM - 30) {
        i += 1;
        continue;
      }

      const tStart = points[i].timeMs;
      const tEnd = points[bestJ].timeMs;
      spans.push({
        startIdx: i,
        endIdx: bestJ,
        loopMeters: bestLoopM,
        durationMs: tStart !== null && tEnd !== null && tEnd > tStart ? tEnd - tStart : 0,
      });
      i = bestJ;
    } else {
      i += 1;
    }
  }
  return spans;
}

function pruneSpurPoints(points: readonly GpxPoint[], spans: readonly GpxSpurSpan[]): GpxPoint[] {
  if (spans.length === 0) return [...points];
  const kept: GpxPoint[] = [];
  let spanIdx = 0;
  for (let i = 0; i < points.length; i += 1) {
    const active = spans[spanIdx];
    if (active && i > active.startIdx && i < active.endIdx) {
      continue;
    }
    kept.push(points[i]);
    if (active && i === active.endIdx) {
      spanIdx += 1;
    }
  }
  return kept.length >= 2 ? kept : [...points];
}

interface GpxPoint {
  readonly lat: number;
  readonly lon: number;
  readonly ele: number | null;
  readonly timeMs: number | null;
}

const EARTH_RADIUS_KM = 6_371;
const RAD = Math.PI / 180;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * RAD;
  const dLon = (lon2 - lon1) * RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

/**
 * Parsea el texto XML de un fichero `.gpx` sin requerir DOMParser (funciona igual en navegador, Capacitor y Vitest Node).
 */
export function parseGpxXml(
  xmlText: string,
  fallbackName = 'Ruta GPX',
  options?: ParseGpxOptions,
): ParsedGpxRoute | null {
  if (!xmlText || !xmlText.includes('<')) return null;

  // Extraer nombre de <trk><name> o <rte><name> o <metadata><name>
  const nameMatch = xmlText.match(/<name>([\s\S]*?)<\/name>/i);
  const rawName = nameMatch ? decodeXmlEntities(nameMatch[1]) : '';
  const name = (rawName || fallbackName.replace(/\.gpx$/i, '')).slice(0, 64);

  // Extraer todos los puntos (<trkpt>, <rtept>, o fallback <wpt>)
  const points: GpxPoint[] = [];
  const ptTagRegex = /<(trkpt|rtept|wpt)\b([^>]*)>([\s\S]*?)<\/\1>|<(trkpt|rtept|wpt)\b([^>]*)\/>/gi;

  const extractByType = (allowed: Set<string>) => {
    ptTagRegex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ptTagRegex.exec(xmlText)) !== null) {
      const tag = (m[1] ?? m[4] ?? '').toLowerCase();
      if (!allowed.has(tag)) continue;
      const attrs = m[2] ?? m[5] ?? '';
      const inner = m[3] ?? '';
      const latMatch = attrs.match(/\blat\s*=\s*["']([^"']+)["']/i);
      const lonMatch = attrs.match(/\blon\s*=\s*["']([^"']+)["']/i);
      if (!latMatch || !lonMatch) continue;
      const lat = Number(latMatch[1]);
      const lon = Number(lonMatch[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        continue;
      }
      const eleMatch = inner.match(/<ele>\s*([-+]?\d+(?:\.\d+)?)\s*<\/ele>/i);
      const ele = eleMatch ? Number(eleMatch[1]) : null;
      const timeMatch = inner.match(/<time>\s*([^<]+?)\s*<\/time>/i);
      const parsedTime = timeMatch ? Date.parse(timeMatch[1]) : NaN;
      points.push({
        lat,
        lon,
        ele: ele !== null && Number.isFinite(ele) ? ele : null,
        timeMs: Number.isFinite(parsedTime) ? parsedTime : null,
      });
    }
  };

  extractByType(new Set(['trkpt', 'rtept']));
  if (points.length === 0) {
    extractByType(new Set(['wpt']));
  }
  if (points.length === 0) return null;

  // Distancia original antes de cualquier limpieza opcional de retrocesos
  let originalDistanceM = 0;
  for (let i = 1; i < points.length; i += 1) {
    originalDistanceM += haversineKm(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon) * 1000;
  }

  const cleanupThresholdM = Math.max(0, Math.round(options?.maxBacktrackCleanupMeters ?? 0));
  const detectThresholdM = Math.max(
    cleanupThresholdM,
    Math.max(100, Math.round(options?.maxBacktrackDetectMeters ?? 1000)),
  );

  const cleanupSpans =
    cleanupThresholdM > 0 ? detectBacktrackingSpurs(points, cleanupThresholdM) : [];
  const shouldClean = cleanupThresholdM > 0 && cleanupSpans.length > 0;
  const detectedSpans = shouldClean
    ? cleanupSpans
    : detectBacktrackingSpurs(points, detectThresholdM);
  const removedDurationMs = shouldClean
    ? cleanupSpans.reduce((acc, s) => acc + s.durationMs, 0)
    : 0;

  const workingPoints = shouldClean ? pruneSpurPoints(points, cleanupSpans) : points;
  const backtrackInfo: GpxBacktrackInfo | null =
    detectedSpans.length > 0
      ? {
          detectedSpurCount: detectedSpans.length,
          detectedSpurMeters: Math.round(detectedSpans.reduce((acc, s) => acc + s.loopMeters, 0)),
          originalDistanceKm: Number((originalDistanceM / 1000).toFixed(2)),
          cleaned: shouldClean,
          thresholdMeters: shouldClean ? cleanupThresholdM : detectThresholdM,
        }
      : null;

  let distanceKm = 0;
  let elevationGainM = 0;
  let elevationLossM = 0;
  let minEle = Infinity;
  let maxEle = -Infinity;
  let sumLat = 0;
  let sumLon = 0;
  let lastSmoothedEle: number | null = null;

  const cumDistKm: number[] = new Array(workingPoints.length).fill(0);
  for (let i = 0; i < workingPoints.length; i += 1) {
    const p = workingPoints[i];
    sumLat += p.lat;
    sumLon += p.lon;

    if (p.ele !== null) {
      if (p.ele < minEle) minEle = p.ele;
      if (p.ele > maxEle) maxEle = p.ele;

      if (lastSmoothedEle === null) {
        lastSmoothedEle = p.ele;
      } else {
        // Histéresis suave de 3 m para filtrar ruido GPS en altura
        const diff = p.ele - lastSmoothedEle;
        if (diff >= 3) {
          elevationGainM += diff;
          lastSmoothedEle = p.ele;
        } else if (diff <= -3) {
          elevationLossM += Math.abs(diff);
          lastSmoothedEle = p.ele;
        }
      }
    }

    if (i > 0) {
      distanceKm += haversineKm(workingPoints[i - 1].lat, workingPoints[i - 1].lon, p.lat, p.lon);
    }
    cumDistKm[i] = distanceKm;
  }

  // Usar `workingPoints` para muestras de bosque, pendientes y perfil cuando hubo limpieza Pro
  const activePoints = workingPoints;

  // 12 muestras [lat, lon] uniformes por distancia (4 por cada tercio del recorrido)
  const sampleCount = Math.min(12, activePoints.length);
  const sampledCoords: Array<readonly [number, number]> = [];
  if (sampleCount >= 1) {
    for (let s = 0; s < sampleCount; s += 1) {
      const frac = sampleCount === 1 ? 0.5 : (s + 0.5) / sampleCount;
      let chosenIdx = Math.min(activePoints.length - 1, Math.floor(frac * activePoints.length));
      if (distanceKm > 0.05) {
        const targetDist = frac * distanceKm;
        let lo = 0;
        let hi = activePoints.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (cumDistKm[mid] < targetDist) lo = mid + 1;
          else hi = mid;
        }
        chosenIdx = lo;
      }
      const pt = activePoints[chosenIdx];
      sampledCoords.push([Number(pt.lat.toFixed(4)), Number(pt.lon.toFixed(4))]);
    }
  }

  // Derivadas de pendiente locales suavizadas por tercios (ventana ~150 m para eliminar ruido barométrico/GPS)
  let slopeSummary: GpxSlopeSummary | null = null;
  if (activePoints.length >= 2 && distanceKm >= 0.15 && Number.isFinite(minEle) && Number.isFinite(maxEle)) {
    const thirdsStats: [
      { maxClimbPercent: number; maxDescentPercent: number; gainM: number; lossM: number },
      { maxClimbPercent: number; maxDescentPercent: number; gainM: number; lossM: number },
      { maxClimbPercent: number; maxDescentPercent: number; gainM: number; lossM: number },
    ] = [
      { maxClimbPercent: 0, maxDescentPercent: 0, gainM: 0, lossM: 0 },
      { maxClimbPercent: 0, maxDescentPercent: 0, gainM: 0, lossM: 0 },
      { maxClimbPercent: 0, maxDescentPercent: 0, gainM: 0, lossM: 0 },
    ];

    const windowKm = Math.max(0.12, Math.min(0.25, distanceKm / 18));
    let prevEleIdx = -1;
    for (let i = 0; i < activePoints.length; i += 1) {
      const eleI = activePoints[i].ele;
      if (eleI === null) continue;
      const tIdx: 0 | 1 | 2 =
        cumDistKm[i] < distanceKm / 3 ? 0 : cumDistKm[i] < (2 * distanceKm) / 3 ? 1 : 2;

      if (prevEleIdx >= 0) {
        const prevEle = activePoints[prevEleIdx].ele!;
        const delta = eleI - prevEle;
        if (delta >= 2) thirdsStats[tIdx].gainM += delta;
        else if (delta <= -2) thirdsStats[tIdx].lossM += Math.abs(delta);
      }
      prevEleIdx = i;

      // Buscar el punto anterior más cercano a ~windowKm de distancia para derivada estable Δh/Δd
      let j = i - 1;
      while (j > 0 && cumDistKm[i] - cumDistKm[j] < windowKm) {
        j -= 1;
      }
      const dKm = cumDistKm[i] - cumDistKm[j];
      const eleJ = activePoints[j]?.ele;
      if (dKm >= 0.08 && eleJ !== null && eleJ !== undefined) {
        const gradePct = ((eleI - eleJ) / (dKm * 1000)) * 100;
        // Permitir hasta ±120 % (~50°) para detectar pendientes compatibles con aludes (≥ 30°).
        const clampedGrade = Math.max(-120, Math.min(120, gradePct));
        if (clampedGrade > thirdsStats[tIdx].maxClimbPercent) {
          thirdsStats[tIdx].maxClimbPercent = clampedGrade;
        }
        if (clampedGrade < 0 && Math.abs(clampedGrade) > thirdsStats[tIdx].maxDescentPercent) {
          thirdsStats[tIdx].maxDescentPercent = Math.abs(clampedGrade);
        }
      }
    }

    const roundedThirds: readonly [GpxThirdSlopeStats, GpxThirdSlopeStats, GpxThirdSlopeStats] = [
      {
        maxClimbPercent: Math.round(thirdsStats[0].maxClimbPercent),
        maxDescentPercent: Math.round(thirdsStats[0].maxDescentPercent),
        gainM: Math.round(thirdsStats[0].gainM),
        lossM: Math.round(thirdsStats[0].lossM),
      },
      {
        maxClimbPercent: Math.round(thirdsStats[1].maxClimbPercent),
        maxDescentPercent: Math.round(thirdsStats[1].maxDescentPercent),
        gainM: Math.round(thirdsStats[1].gainM),
        lossM: Math.round(thirdsStats[1].lossM),
      },
      {
        maxClimbPercent: Math.round(thirdsStats[2].maxClimbPercent),
        maxDescentPercent: Math.round(thirdsStats[2].maxDescentPercent),
        gainM: Math.round(thirdsStats[2].gainM),
        lossM: Math.round(thirdsStats[2].lossM),
      },
    ];

    let maxClimbPercent = 0;
    let maxDescentPercent = 0;
    let steepClimbThirdIndex: 0 | 1 | 2 | null = null;
    let steepDescentThirdIndex: 0 | 1 | 2 | null = null;
    ([0, 1, 2] as const).forEach((idx) => {
      if (roundedThirds[idx].maxClimbPercent > maxClimbPercent) {
        maxClimbPercent = roundedThirds[idx].maxClimbPercent;
        if (maxClimbPercent >= 12) steepClimbThirdIndex = idx;
      }
      if (roundedThirds[idx].maxDescentPercent > maxDescentPercent) {
        maxDescentPercent = roundedThirds[idx].maxDescentPercent;
        if (maxDescentPercent >= 12) steepDescentThirdIndex = idx;
      }
    });

    slopeSummary = {
      thirds: roundedThirds,
      maxClimbPercent,
      maxDescentPercent,
      steepClimbThirdIndex,
      steepDescentThirdIndex,
    };
  }

  // Perfil de elevación muestreado a un máximo de 64 puntos para dibujo fluido en Canvas/SVG
  const rawElevations = activePoints.map((p) => p.ele).filter((e): e is number => e !== null);
  const elevationProfile: number[] = [];
  if (rawElevations.length >= 2) {
    const maxSamples = 64;
    if (rawElevations.length <= maxSamples) {
      rawElevations.forEach((e) => elevationProfile.push(Math.round(e)));
    } else {
      for (let s = 0; s < maxSamples; s += 1) {
        const idx = Math.min(
          rawElevations.length - 1,
          Math.round((s / (maxSamples - 1)) * (rawElevations.length - 1)),
        );
        elevationProfile.push(Math.round(rawElevations[idx]));
      }
    }
  }

  // Si el GPX contiene marcas <time> válidas y coherentes (20 min – 12 h), usar la duración real grabada
  // redondeada a bloques de 15 min; si no, estimar con la regla Naismith nocturna (~3,8 km/h + 500 m+/h).
  let firstTimeMs: number | null = null;
  let lastTimeMs: number | null = null;
  for (let i = 0; i < activePoints.length; i += 1) {
    const tMs = activePoints[i].timeMs;
    if (tMs !== null) {
      if (firstTimeMs === null) firstTimeMs = tMs;
      lastTimeMs = tMs;
    }
  }
  const recordedMinutes =
    firstTimeMs !== null && lastTimeMs !== null && lastTimeMs > firstTimeMs
      ? Math.max(0, lastTimeMs - firstTimeMs - removedDurationMs) / 60_000
      : null;

  const rawHours = distanceKm / 3.8 + elevationGainM / 500;
  const baseMinutes =
    recordedMinutes !== null && recordedMinutes >= 20 && recordedMinutes <= 720
      ? recordedMinutes
      : rawHours * 60;
  const rawMinutes = Math.max(30, Math.min(480, Math.round(baseMinutes / 15) * 15));

  // Track simplificado hasta 300 puntos para guiado offline en vivo (mantiene inicio y fin exactos)
  const MAX_TRACK_POINTS = 300;
  const trackPoints: GpxTrackPoint[] = [];
  if (activePoints.length <= MAX_TRACK_POINTS) {
    for (const p of activePoints) {
      trackPoints.push({
        lat: Number(p.lat.toFixed(5)),
        lon: Number(p.lon.toFixed(5)),
        ele: p.ele !== null ? Math.round(p.ele) : null,
      });
    }
  } else {
    for (let i = 0; i < MAX_TRACK_POINTS; i += 1) {
      const idx = Math.min(
        activePoints.length - 1,
        Math.round((i / (MAX_TRACK_POINTS - 1)) * (activePoints.length - 1)),
      );
      const p = activePoints[idx];
      trackPoints.push({
        lat: Number(p.lat.toFixed(5)),
        lon: Number(p.lon.toFixed(5)),
        ele: p.ele !== null ? Math.round(p.ele) : null,
      });
    }
  }

  const linkMatch =
    xmlText.match(/<link\s+[^>]*href=["'](https?:\/\/[^"']+)["']/i) ??
    xmlText.match(/<(?:metadata|trk|rte)>[\s\S]*?(https?:\/\/[^\s<"']*(?:wikiloc|komoot|strava|alltrails|outdooractive|gaiagps|garmin|suunto|twonav)[^\s<"']*)/i);
  const rawSourceUrl = linkMatch?.[1] ? decodeXmlEntities(linkMatch[1]).trim() : '';
  const sourceUrl = /^https?:\/\//i.test(rawSourceUrl) ? rawSourceUrl : null;

  const start = activePoints[0];
  return {
    name,
    startLat: Number(start.lat.toFixed(4)),
    startLon: Number(start.lon.toFixed(4)),
    centerLat: Number((sumLat / activePoints.length).toFixed(4)),
    centerLon: Number((sumLon / activePoints.length).toFixed(4)),
    pointCount: activePoints.length,
    distanceKm: Number(distanceKm.toFixed(2)),
    elevationGainM: Math.round(elevationGainM),
    elevationLossM: Math.round(elevationLossM),
    maxElevationM: Number.isFinite(maxEle) ? Math.round(maxEle) : null,
    minElevationM: Number.isFinite(minEle) ? Math.round(minEle) : null,
    elevationProfile,
    trackPoints,
    sampledCoords,
    slopeSummary,
    estimatedDurationMinutes: rawMinutes,
    backtrackInfo,
    sourceUrl,
    nightProfile: parseNightProfileXml(xmlText),
  };
}
