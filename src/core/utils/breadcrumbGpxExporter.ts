/**
 * Simplificación Douglas-Peucker y exportación GPX 1.1 para las migas de pan
 * grabadas durante una actividad en MoonWalker.
 * Mantiene los archivos ligeros (≤ 400 puntos, ~25–45 KB) para guardar en
 * localStorage o compartir con Wikiloc, Komoot, Strava, AllTrails, Gaia, OsmAnd, OruxMaps, etc.
 */

import { Capacitor } from '@capacitor/core';
import { shareNativeFile } from '@/core/native/moonWalkerNative';
import { haversineMeters, type ActivityBreadcrumb } from '@/core/utils/activityRadarEngine';
import {
  buildNightProfileDescription,
  MW_NIGHT_NAMESPACE,
  serializeNightProfileXml,
  type MwNightProfile,
} from '@/core/utils/gpxNightProfile';

const EARTH_RADIUS_M = 6_371_000;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function perpendicularDistanceMeters(
  p: ActivityBreadcrumb,
  a: ActivityBreadcrumb,
  b: ActivityBreadcrumb,
): number {
  const refLatRad = ((a.lat + b.lat) * 0.5 * Math.PI) / 180;
  const cosLat = Math.cos(refLatRad);
  const toX = (lon: number) => ((lon - a.lon) * Math.PI) / 180 * EARTH_RADIUS_M * cosLat;
  const toY = (lat: number) => ((lat - a.lat) * Math.PI) / 180 * EARTH_RADIUS_M;

  const px = toX(p.lon);
  const py = toY(p.lat);
  const bx = toX(b.lon);
  const by = toY(b.lat);
  const dx = bx;
  const dy = by;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    return Math.hypot(px, py);
  }
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
  return Math.hypot(px - t * dx, py - t * dy);
}

function douglasPeucker(
  points: readonly ActivityBreadcrumb[],
  toleranceM: number,
): ActivityBreadcrumb[] {
  if (points.length <= 2) return [...points];

  let maxDist = 0;
  let splitIdx = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i += 1) {
    const d = perpendicularDistanceMeters(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      splitIdx = i;
    }
  }

  if (maxDist > toleranceM) {
    const left = douglasPeucker(points.slice(0, splitIdx + 1), toleranceM);
    const right = douglasPeucker(points.slice(splitIdx), toleranceM);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/**
 * Simplifica un recorrido aumentando la tolerancia si supera `maxPoints`.
 */
export function simplifyBreadcrumbs(
  points: readonly ActivityBreadcrumb[],
  toleranceMeters = 10,
  maxPoints = 400,
): ActivityBreadcrumb[] {
  if (points.length <= 2) return [...points];
  let tol = toleranceMeters;
  let out = douglasPeucker(points, tol);
  let attempts = 0;
  while (out.length > maxPoints && attempts < 6) {
    tol *= 1.6;
    out = douglasPeucker(points, tol);
    attempts += 1;
  }
  if (out.length > maxPoints) {
    // Muestreo uniforme conservando inicio y final
    const step = (out.length - 1) / (maxPoints - 1);
    const sampled: ActivityBreadcrumb[] = [];
    for (let i = 0; i < maxPoints - 1; i += 1) {
      sampled.push(out[Math.round(i * step)]);
    }
    sampled.push(out[out.length - 1]);
    return sampled;
  }
  return out;
}

export function computeBreadcrumbsDistanceKm(points: readonly ActivityBreadcrumb[]): number {
  if (points.length < 2) return 0;
  let totalM = 0;
  for (let i = 1; i < points.length; i += 1) {
    totalM += haversineMeters(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
  }
  return Number((totalM / 1000).toFixed(2));
}

export function computeBreadcrumbsElevationGainM(points: readonly ActivityBreadcrumb[]): number {
  let gain = 0;
  let lastAccepted: number | null = null;
  for (const pt of points) {
    if (typeof pt.ele !== 'number' || !Number.isFinite(pt.ele)) continue;
    if (lastAccepted === null) {
      lastAccepted = pt.ele;
      continue;
    }
    const delta = pt.ele - lastAccepted;
    if (Math.abs(delta) >= 3) {
      if (delta > 0) gain += delta;
      lastAccepted = pt.ele;
    }
  }
  return Math.round(gain);
}

export function buildGpxFileName(name: string, dateUtcMs: number): string {
  const d = new Date(dateUtcMs);
  const stamp = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return `moonwalker_${stamp}_${slug || 'ruta'}.gpx`;
}

export interface BuiltBreadcrumbGpx {
  readonly xml: string;
  readonly fileName: string;
  readonly name: string;
  readonly points: readonly ActivityBreadcrumb[];
  readonly distanceKm: number;
  readonly elevationGainM: number;
  readonly estimatedDurationMinutes: number;
}

export function buildGpxFromBreadcrumbs(
  rawPoints: readonly ActivityBreadcrumb[],
  options: {
    name?: string;
    toleranceMeters?: number;
    maxPoints?: number;
    nightProfile?: MwNightProfile | null;
    creator?: string;
  } = {},
): BuiltBreadcrumbGpx | null {
  if (rawPoints.length < 2) return null;
  const simplified = simplifyBreadcrumbs(
    rawPoints,
    options.toleranceMeters ?? 10,
    options.maxPoints ?? 400,
  );
  const distanceKm = computeBreadcrumbsDistanceKm(rawPoints);
  const elevationGainM = computeBreadcrumbsElevationGainM(rawPoints);
  const startMs = simplified[0].tsUtcMs;
  const endMs = simplified[simplified.length - 1].tsUtcMs;
  const elapsedMin = Math.max(15, Math.round((endMs - startMs) / 60_000));
  const dateLabel = new Date(startMs).toISOString().slice(0, 10);
  const name = (options.name ?? `MoonWalker ${dateLabel}`).trim();
  const fileName = buildGpxFileName(name, startMs);

  const trkpts = simplified
    .map((pt) => {
      const eleLine =
        typeof pt.ele === 'number' && Number.isFinite(pt.ele)
          ? `<ele>${pt.ele.toFixed(1)}</ele>`
          : '';
      const timeLine = `<time>${new Date(pt.tsUtcMs).toISOString()}</time>`;
      return `      <trkpt lat="${pt.lat.toFixed(6)}" lon="${pt.lon.toFixed(6)}">${eleLine}${timeLine}</trkpt>`;
    })
    .join('\n');

  const creator = options.creator ?? 'MoonWalker';
  const profile = options.nightProfile ?? null;
  const descAndKw = profile
    ? buildNightProfileDescription(profile, {
        distanceKm,
        elevationGainM,
        durationMin: elapsedMin,
      })
    : null;

  const gpxOpenTag = profile
    ? `<gpx version="1.1" creator="${escapeXml(creator)}" xmlns="http://www.topografix.com/GPX/1/1" xmlns:mw="${MW_NIGHT_NAMESPACE}">`
    : `<gpx version="1.1" creator="${escapeXml(creator)}" xmlns="http://www.topografix.com/GPX/1/1">`;

  const metadataLines = [
    '  <metadata>',
    `    <name>${escapeXml(name)}</name>`,
    ...(descAndKw ? [`    <desc>${escapeXml(descAndKw.desc)}</desc>`] : []),
    ...(descAndKw ? [`    <keywords>${escapeXml(descAndKw.keywords)}</keywords>`] : []),
    `    <time>${new Date(startMs).toISOString()}</time>`,
    ...(profile
      ? [
          '    <extensions>',
          serializeNightProfileXml(profile),
          '    </extensions>',
        ]
      : []),
    '  </metadata>',
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    gpxOpenTag,
    ...metadataLines,
    '  <trk>',
    `    <name>${escapeXml(name)}</name>`,
    '    <trkseg>',
    trkpts,
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
  ].join('\n');

  return {
    xml,
    fileName,
    name,
    points: simplified,
    distanceKm,
    elevationGainM,
    estimatedDurationMinutes: elapsedMin,
  };
}

export async function shareGpxXmlFile(options: {
  readonly fileName: string;
  readonly xml: string;
  readonly title: string;
  readonly text?: string;
}): Promise<boolean> {
  const safeName = options.fileName.toLowerCase().endsWith('.gpx')
    ? options.fileName
    : `${options.fileName}.gpx`;
  if (Capacitor.isNativePlatform()) {
    return shareNativeFile({
      fileName: safeName,
      content: options.xml,
      mimeType: 'application/gpx+xml',
      title: options.title,
      text: options.text ?? options.title,
    });
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([options.xml], safeName, { type: 'application/gpx+xml' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: options.title,
          ...(options.text ? { text: options.text } : {}),
        });
        return true;
      }
    } catch {
      // Fallback a descarga directa
    }
  }
  if (typeof document !== 'undefined') {
    const blob = new Blob([options.xml], { type: 'application/gpx+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  }
  return false;
}

export async function exportBreadcrumbGpx(built: BuiltBreadcrumbGpx): Promise<boolean> {
  return shareGpxXmlFile({
    fileName: built.fileName,
    xml: built.xml,
    title: built.name,
    text: `${built.name} · ${built.distanceKm.toFixed(2)} km`,
  });
}
