/**
 * MoonWalker Night Trail Profile (`mw:night-v1`)
 * Especificación pública: https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1
 * Copyright © 2026 MoonWalker (Alvar Vaillo). Esquema bajo CC BY 4.0.
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { haversineMeters, type ActivityBreadcrumb } from '@/core/utils/activityRadarEngine';
import type { NightExperience, NightIntensity } from '@/core/utils/activityRiskMatrix';

export const MW_NIGHT_NAMESPACE = 'https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1';
export const MW_NIGHT_VERSION = '1.1';

export type MwRouteShape = 'circular' | 'linear' | 'out_and_back';
export type MwWeatherSource = 'live' | 'cached' | 'offline';
export type MwNameResolution =
  | 'tracked_route'
  | 'online_geocoded'
  | 'active_location'
  | 'custom_user'
  | 'fallback_date';
export type MwHeadlampUsage = 'none' | 'minimal' | 'partial' | 'full';
export type MwRiskLevel = 'low' | 'moderate' | 'high' | 'critical';
export type MwWindRiskLevel = 'low' | 'moderate' | 'high';
export type MwDarknessSensitivity = 'open_friendly' | 'mixed' | 'headlamp_required';
export type MwOptimalPotential = 'poor' | 'decent' | 'great' | 'exceptional';
export type MwFogLevel = 'none' | 'light' | 'dense';
export type MwSurfaceTag = 'dry' | 'damp' | 'slippery' | 'mud' | 'ice_snow' | 'loose_rock';

export type MwDaylightContext = 'day' | 'twilight' | 'night';
export type MwSeason = 'winter' | 'spring' | 'summer' | 'autumn';

export interface MwNightMeta {
  readonly routeShape: MwRouteShape;
  readonly weatherSource: MwWeatherSource;
  readonly nameResolution?: MwNameResolution;
  readonly recordedStartUtc: string;
  readonly recordedEndUtc: string;
  /** Perfil de actividad (aditivo en v1.1: hiking | trail_running | mushing_snow | ski_touring | marine_night | stars_aurora) */
  readonly activity?: string;
  /** Intensidad prevista/grabada (aditivo en v1.1: easy | moderate | high) */
  readonly intensity?: NightIntensity;
  /** Experiencia nocturna del autor (aditivo en v1.1: beginner | intermediate | expert) */
  readonly experience?: NightExperience;
  /** Contexto solar real durante la grabación (aditivo: day | twilight | night) */
  readonly daylightContext?: MwDaylightContext;
  /** Estación meteorológica del hemisferio correspondiente en la fecha grabada */
  readonly season?: MwSeason;
}

export function computeSeasonForDate(utcMs: number, latitude = 45): MwSeason {
  const month = new Date(utcMs).getUTCMonth() + 1; // 1..12
  const south = latitude < 0;
  if (month === 12 || month <= 2) return south ? 'summer' : 'winter';
  if (month >= 3 && month <= 5) return south ? 'autumn' : 'spring';
  if (month >= 6 && month <= 8) return south ? 'winter' : 'summer';
  return south ? 'spring' : 'autumn';
}

export interface MwNightObserved {
  readonly moonPhase?: string;
  readonly moonIlluminationPct?: number;
  readonly groundLightPct?: number;
  readonly avgMoonAltDeg?: number;
  readonly events?: readonly string[];
  readonly moonScore?: number;
  readonly cloudsPct?: number;
  readonly tempC?: number;
  readonly feelsLikeC?: number;
  readonly apparentWindChillC?: number;
  readonly windKmh?: number;
  readonly humidityPct?: number;
  readonly visibilityM?: number;
  readonly precipMm24h?: number;
  readonly fogLevel?: MwFogLevel;
  readonly snowCover?: boolean;
  readonly kpIndex?: number;
  readonly headlampUsage?: MwHeadlampUsage;
  readonly surface?: readonly MwSurfaceTag[];
  readonly rating?: number;
  readonly note?: string;
}

export interface MwNightAdvisory {
  readonly wetSlipRisk?: MwRiskLevel;
  readonly lowVisRisk?: MwRiskLevel;
  readonly darknessSensitivity?: MwDarknessSensitivity;
  readonly windExposureRisk?: MwWindRiskLevel;
  readonly optimalPotential?: MwOptimalPotential;
  readonly recommendedMinGroundLightPct?: number;
  readonly note?: string;
}

export interface MwNightProfile {
  readonly version: string;
  readonly meta: MwNightMeta;
  readonly observed: MwNightObserved;
  readonly advisory?: MwNightAdvisory;
}

function escapeXml(value: string): string {
  return value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function cleanSingleLine(value: string, maxLen = 280): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function clampInt(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function computeRouteShape(points: readonly ActivityBreadcrumb[]): MwRouteShape {
  if (points.length < 2) return 'linear';
  const first = points[0];
  const last = points[points.length - 1];
  const endDistM = haversineMeters(first.lat, first.lon, last.lat, last.lon);
  if (endDistM >= 300) return 'linear';

  // Distinguir ruta circular de ida y vuelta (out_and_back):
  // Si el >= 60 % de la segunda mitad pasa a <= 80 m de la primera mitad, es ida y vuelta.
  const midIdx = Math.floor(points.length / 2);
  if (points.length >= 6) {
    let farthestM = 0;
    for (let i = 1; i < points.length; i += 1) {
      const d = haversineMeters(first.lat, first.lon, points[i].lat, points[i].lon);
      if (d > farthestM) farthestM = d;
    }
    if (farthestM >= 250) {
      let overlapCount = 0;
      let checked = 0;
      for (let i = midIdx; i < points.length; i += 1) {
        checked += 1;
        for (let j = 0; j < midIdx; j += 1) {
          if (haversineMeters(points[i].lat, points[i].lon, points[j].lat, points[j].lon) <= 80) {
            overlapCount += 1;
            break;
          }
        }
      }
      if (checked > 0 && overlapCount / checked >= 0.6) {
        return 'out_and_back';
      }
    }
  }
  return 'circular';
}

export function findFarthestOrHighestPoint(
  points: readonly ActivityBreadcrumb[],
): ActivityBreadcrumb | null {
  if (points.length < 2) return null;
  const start = points[0];
  let best = points[1];
  let bestScore = -1;
  for (let i = 1; i < points.length; i += 1) {
    const pt = points[i];
    const dist = haversineMeters(start.lat, start.lon, pt.lat, pt.lon);
    if (dist > bestScore) {
      bestScore = dist;
      best = pt;
    }
  }
  return bestScore >= 250 ? best : null;
}

export function suggestNightRouteName(options: {
  readonly shape: MwRouteShape;
  readonly dateUtcMs: number;
  readonly lang: AppLanguage;
  readonly trackedRouteName?: string | null;
  readonly startPlace?: string | null;
  readonly endOrPeakPlace?: string | null;
  readonly fallbackLocationName?: string | null;
  readonly daylightContext?: MwDaylightContext;
}): { name: string; resolution: MwNameResolution } {
  const dateObj = new Date(options.dateUtcMs);
  const locale =
    options.lang === 'ca'
      ? 'ca-ES'
      : options.lang === 'fr'
        ? 'fr-FR'
        : options.lang === 'de'
          ? 'de-DE'
          : options.lang === 'no'
            ? 'nb-NO'
            : options.lang === 'zh'
              ? 'zh-CN'
              : options.lang === 'ja'
                ? 'ja-JP'
                : options.lang === 'en'
                  ? 'en-GB'
                  : 'es-ES';
  const shortDate = dateObj.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const isDayScout = options.daylightContext === 'day';
  const nightWord = isDayScout
    ? options.lang === 'en'
      ? 'Day scout'
      : options.lang === 'ca'
        ? 'Reconeixement'
        : options.lang === 'fr'
          ? 'Repérage'
          : options.lang === 'de'
            ? 'Tagestest'
            : options.lang === 'no'
              ? 'Dagsrekognosering'
              : options.lang === 'zh'
                ? '日间踩点'
                : options.lang === 'ja'
                  ? '日中下見'
                  : 'Reconocimiento'
    : options.lang === 'en'
      ? 'Night'
      : options.lang === 'fr'
        ? 'Nocturne'
        : options.lang === 'de'
          ? 'Nacht'
          : options.lang === 'no'
            ? 'Natt'
            : options.lang === 'zh'
              ? '夜行'
              : options.lang === 'ja'
                ? 'ナイト'
                : 'Nocturna';
  const loopWord =
    options.lang === 'en'
      ? 'loop'
      : options.lang === 'fr'
        ? 'boucle'
        : options.lang === 'de'
          ? 'Rundtour'
          : options.lang === 'no'
            ? 'runde'
            : options.lang === 'zh'
              ? '环线'
              : options.lang === 'ja'
                ? '周回'
                : 'circular';

  if (options.trackedRouteName?.trim()) {
    return {
      name: `${options.trackedRouteName.trim()} · ${shortDate}`,
      resolution: 'tracked_route',
    };
  }

  const start = options.startPlace?.trim();
  const dest = options.endOrPeakPlace?.trim();

  if (start) {
    if (options.shape === 'circular') {
      return {
        name:
          dest && dest.toLowerCase() !== start.toLowerCase()
            ? `${nightWord} ${loopWord} · ${start} (${dest})`
            : `${nightWord} ${loopWord} · ${start}`,
        resolution: 'online_geocoded',
      };
    }
    if (dest && dest.toLowerCase() !== start.toLowerCase()) {
      return {
        name: `${start} → ${dest} (${nightWord.toLowerCase()})`,
        resolution: 'online_geocoded',
      };
    }
    return {
      name: `${nightWord} · ${start}`,
      resolution: 'online_geocoded',
    };
  }

  if (options.fallbackLocationName?.trim()) {
    return {
      name:
        options.shape === 'circular'
          ? `${nightWord} ${loopWord} · ${options.fallbackLocationName.trim()}`
          : `${nightWord} · ${options.fallbackLocationName.trim()}`,
      resolution: 'active_location',
    };
  }

  return {
    name: `MoonWalker ${nightWord} · ${shortDate}`,
    resolution: 'fallback_date',
  };
}

export function serializeNightProfileXml(profile: MwNightProfile): string {
  const lines: string[] = [];
  lines.push(`      <mw:nightProfile version="${escapeXml(profile.version || MW_NIGHT_VERSION)}">`);

  lines.push('        <mw:meta>');
  lines.push(`          <mw:routeShape>${escapeXml(profile.meta.routeShape)}</mw:routeShape>`);
  lines.push(`          <mw:weatherSource>${escapeXml(profile.meta.weatherSource)}</mw:weatherSource>`);
  if (profile.meta.nameResolution) {
    lines.push(`          <mw:nameResolution>${escapeXml(profile.meta.nameResolution)}</mw:nameResolution>`);
  }
  lines.push(`          <mw:recordedStartUtc>${escapeXml(profile.meta.recordedStartUtc)}</mw:recordedStartUtc>`);
  lines.push(`          <mw:recordedEndUtc>${escapeXml(profile.meta.recordedEndUtc)}</mw:recordedEndUtc>`);
  if (profile.meta.activity) {
    lines.push(`          <mw:activity>${escapeXml(profile.meta.activity)}</mw:activity>`);
  }
  if (profile.meta.intensity) {
    lines.push(`          <mw:intensity>${escapeXml(profile.meta.intensity)}</mw:intensity>`);
  }
  if (profile.meta.experience) {
    lines.push(`          <mw:experience>${escapeXml(profile.meta.experience)}</mw:experience>`);
  }
  if (profile.meta.daylightContext) {
    lines.push(`          <mw:daylightContext>${escapeXml(profile.meta.daylightContext)}</mw:daylightContext>`);
  }
  if (profile.meta.season) {
    lines.push(`          <mw:season>${escapeXml(profile.meta.season)}</mw:season>`);
  }
  lines.push('        </mw:meta>');

  const obs = profile.observed;
  lines.push('        <mw:observed>');
  if (obs.moonPhase) lines.push(`          <mw:moonPhase>${escapeXml(obs.moonPhase)}</mw:moonPhase>`);
  if (typeof obs.moonIlluminationPct === 'number' && Number.isFinite(obs.moonIlluminationPct)) {
    lines.push(`          <mw:moonIlluminationPct>${clampInt(obs.moonIlluminationPct, 0, 100)}</mw:moonIlluminationPct>`);
  }
  if (typeof obs.groundLightPct === 'number' && Number.isFinite(obs.groundLightPct)) {
    lines.push(`          <mw:groundLightPct>${clampInt(obs.groundLightPct, 0, 100)}</mw:groundLightPct>`);
  }
  if (typeof obs.avgMoonAltDeg === 'number' && Number.isFinite(obs.avgMoonAltDeg)) {
    lines.push(`          <mw:avgMoonAltDeg>${Math.max(-90, Math.min(90, obs.avgMoonAltDeg)).toFixed(1)}</mw:avgMoonAltDeg>`);
  }
  if (obs.events && obs.events.length > 0) {
    lines.push(`          <mw:events>${escapeXml(obs.events.join(','))}</mw:events>`);
  }
  if (typeof obs.moonScore === 'number' && Number.isFinite(obs.moonScore)) {
    lines.push(`          <mw:moonScore>${clampInt(obs.moonScore, 0, 100)}</mw:moonScore>`);
  }
  if (typeof obs.cloudsPct === 'number' && Number.isFinite(obs.cloudsPct)) {
    lines.push(`          <mw:cloudsPct>${clampInt(obs.cloudsPct, 0, 100)}</mw:cloudsPct>`);
  }
  if (typeof obs.tempC === 'number' && Number.isFinite(obs.tempC)) {
    lines.push(`          <mw:tempC>${obs.tempC.toFixed(1)}</mw:tempC>`);
  }
  if (typeof obs.feelsLikeC === 'number' && Number.isFinite(obs.feelsLikeC)) {
    lines.push(`          <mw:feelsLikeC>${obs.feelsLikeC.toFixed(1)}</mw:feelsLikeC>`);
  }
  if (typeof obs.apparentWindChillC === 'number' && Number.isFinite(obs.apparentWindChillC)) {
    lines.push(`          <mw:apparentWindChillC>${obs.apparentWindChillC.toFixed(1)}</mw:apparentWindChillC>`);
  }
  if (typeof obs.windKmh === 'number' && Number.isFinite(obs.windKmh)) {
    lines.push(`          <mw:windKmh>${Math.max(0, obs.windKmh).toFixed(1)}</mw:windKmh>`);
  }
  if (typeof obs.humidityPct === 'number' && Number.isFinite(obs.humidityPct)) {
    lines.push(`          <mw:humidityPct>${clampInt(obs.humidityPct, 0, 100)}</mw:humidityPct>`);
  }
  if (typeof obs.visibilityM === 'number' && Number.isFinite(obs.visibilityM)) {
    lines.push(`          <mw:visibilityM>${Math.max(0, Math.round(obs.visibilityM))}</mw:visibilityM>`);
  }
  if (typeof obs.precipMm24h === 'number' && Number.isFinite(obs.precipMm24h)) {
    lines.push(`          <mw:precipMm24h>${Math.max(0, obs.precipMm24h).toFixed(1)}</mw:precipMm24h>`);
  }
  if (obs.fogLevel) lines.push(`          <mw:fogLevel>${escapeXml(obs.fogLevel)}</mw:fogLevel>`);
  if (obs.snowCover === true) lines.push('          <mw:snowCover>true</mw:snowCover>');
  if (typeof obs.kpIndex === 'number' && Number.isFinite(obs.kpIndex)) {
    lines.push(`          <mw:kpIndex>${Math.max(0, Math.min(9, obs.kpIndex)).toFixed(1)}</mw:kpIndex>`);
  }
  if (obs.headlampUsage) {
    lines.push(`          <mw:headlampUsage>${escapeXml(obs.headlampUsage)}</mw:headlampUsage>`);
  }
  if (obs.surface && obs.surface.length > 0) {
    lines.push(`          <mw:surface>${escapeXml(obs.surface.join(','))}</mw:surface>`);
  }
  if (typeof obs.rating === 'number' && Number.isFinite(obs.rating)) {
    lines.push(`          <mw:rating>${clampInt(obs.rating, 1, 5)}</mw:rating>`);
  }
  if (obs.note?.trim()) {
    lines.push(`          <mw:note>${escapeXml(cleanSingleLine(obs.note))}</mw:note>`);
  }
  lines.push('        </mw:observed>');

  const adv = profile.advisory;
  const hasAdv =
    adv &&
    Boolean(
      adv.wetSlipRisk ||
        adv.lowVisRisk ||
        adv.darknessSensitivity ||
        adv.windExposureRisk ||
        adv.optimalPotential ||
        typeof adv.recommendedMinGroundLightPct === 'number' ||
        adv.note?.trim(),
    );

  if (hasAdv && adv) {
    lines.push('        <mw:advisory>');
    if (adv.wetSlipRisk) lines.push(`          <mw:wetSlipRisk>${escapeXml(adv.wetSlipRisk)}</mw:wetSlipRisk>`);
    if (adv.lowVisRisk) lines.push(`          <mw:lowVisRisk>${escapeXml(adv.lowVisRisk)}</mw:lowVisRisk>`);
    if (adv.darknessSensitivity) {
      lines.push(`          <mw:darknessSensitivity>${escapeXml(adv.darknessSensitivity)}</mw:darknessSensitivity>`);
    }
    if (adv.windExposureRisk) {
      lines.push(`          <mw:windExposureRisk>${escapeXml(adv.windExposureRisk)}</mw:windExposureRisk>`);
    }
    if (adv.optimalPotential) {
      lines.push(`          <mw:optimalPotential>${escapeXml(adv.optimalPotential)}</mw:optimalPotential>`);
    }
    if (typeof adv.recommendedMinGroundLightPct === 'number' && Number.isFinite(adv.recommendedMinGroundLightPct)) {
      lines.push(`          <mw:recommendedMinGroundLightPct>${clampInt(adv.recommendedMinGroundLightPct, 0, 100)}</mw:recommendedMinGroundLightPct>`);
    }
    if (adv.note?.trim()) {
      lines.push(`          <mw:note>${escapeXml(cleanSingleLine(adv.note))}</mw:note>`);
    }
    lines.push('        </mw:advisory>');
  }

  lines.push('      </mw:nightProfile>');
  return lines.join('\n');
}

function readTag(block: string, tagName: string): string | undefined {
  const re = new RegExp(`<(?:mw:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:mw:)?${tagName}>`, 'i');
  const m = block.match(re);
  return m?.[1] !== undefined ? decodeXml(m[1]) : undefined;
}

function readNum(block: string, tagName: string): number | undefined {
  const raw = readTag(block, tagName);
  if (raw === undefined || raw === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function readCsv(block: string, tagName: string): string[] | undefined {
  const raw = readTag(block, tagName);
  if (!raw) return undefined;
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length > 0 ? list : undefined;
}

export function parseNightProfileXml(xmlText: string): MwNightProfile | null {
  if (!xmlText || !xmlText.includes('nightProfile')) return null;
  const rootMatch = xmlText.match(
    /<(?:mw:)?nightProfile(?:\s+[^>]*version=["']([^"']+)["'])?[^>]*>([\s\S]*?)<\/(?:mw:)?nightProfile>/i,
  );
  if (!rootMatch) return null;
  const version = rootMatch[1] || MW_NIGHT_VERSION;
  const body = rootMatch[2];

  const metaBlock = readTag(body, 'meta') ?? '';
  const obsBlock = readTag(body, 'observed') ?? '';
  const advBlock = readTag(body, 'advisory') ?? '';

  const routeShapeRaw = readTag(metaBlock, 'routeShape');
  const routeShape: MwRouteShape =
    routeShapeRaw === 'circular' || routeShapeRaw === 'out_and_back' ? routeShapeRaw : 'linear';
  const weatherSourceRaw = readTag(metaBlock, 'weatherSource');
  const weatherSource: MwWeatherSource =
    weatherSourceRaw === 'live' || weatherSourceRaw === 'cached' ? weatherSourceRaw : 'offline';
  const nameResolution = readTag(metaBlock, 'nameResolution') as MwNameResolution | undefined;

  const observed: MwNightObserved = {
    moonPhase: readTag(obsBlock, 'moonPhase'),
    moonIlluminationPct: readNum(obsBlock, 'moonIlluminationPct'),
    groundLightPct: readNum(obsBlock, 'groundLightPct'),
    avgMoonAltDeg: readNum(obsBlock, 'avgMoonAltDeg'),
    events: readCsv(obsBlock, 'events'),
    moonScore: readNum(obsBlock, 'moonScore'),
    cloudsPct: readNum(obsBlock, 'cloudsPct'),
    tempC: readNum(obsBlock, 'tempC'),
    feelsLikeC: readNum(obsBlock, 'feelsLikeC'),
    apparentWindChillC: readNum(obsBlock, 'apparentWindChillC'),
    windKmh: readNum(obsBlock, 'windKmh'),
    humidityPct: readNum(obsBlock, 'humidityPct'),
    visibilityM: readNum(obsBlock, 'visibilityM'),
    precipMm24h: readNum(obsBlock, 'precipMm24h'),
    fogLevel: readTag(obsBlock, 'fogLevel') as MwFogLevel | undefined,
    snowCover: readTag(obsBlock, 'snowCover') === 'true' ? true : undefined,
    kpIndex: readNum(obsBlock, 'kpIndex'),
    headlampUsage: readTag(obsBlock, 'headlampUsage') as MwHeadlampUsage | undefined,
    surface: readCsv(obsBlock, 'surface') as MwSurfaceTag[] | undefined,
    rating: readNum(obsBlock, 'rating'),
    note: readTag(obsBlock, 'note'),
  };

  const advisory: MwNightAdvisory | undefined = advBlock
    ? {
        wetSlipRisk: readTag(advBlock, 'wetSlipRisk') as MwRiskLevel | undefined,
        lowVisRisk: readTag(advBlock, 'lowVisRisk') as MwRiskLevel | undefined,
        darknessSensitivity: readTag(advBlock, 'darknessSensitivity') as
          | MwDarknessSensitivity
          | undefined,
        windExposureRisk: readTag(advBlock, 'windExposureRisk') as MwWindRiskLevel | undefined,
        optimalPotential: readTag(advBlock, 'optimalPotential') as MwOptimalPotential | undefined,
        recommendedMinGroundLightPct: readNum(advBlock, 'recommendedMinGroundLightPct'),
        note: readTag(advBlock, 'note'),
      }
    : undefined;

  const intensityRaw = readTag(metaBlock, 'intensity');
  const intensity: NightIntensity | undefined =
    intensityRaw === 'easy' || intensityRaw === 'moderate' || intensityRaw === 'high'
      ? intensityRaw
      : undefined;
  const experienceRaw = readTag(metaBlock, 'experience');
  const experience: NightExperience | undefined =
    experienceRaw === 'beginner' || experienceRaw === 'intermediate' || experienceRaw === 'expert'
      ? experienceRaw
      : undefined;
  const daylightRaw = readTag(metaBlock, 'daylightContext');
  const daylightContext: MwDaylightContext | undefined =
    daylightRaw === 'day' || daylightRaw === 'twilight' || daylightRaw === 'night'
      ? daylightRaw
      : undefined;
  const seasonRaw = readTag(metaBlock, 'season');
  const season: MwSeason | undefined =
    seasonRaw === 'winter' || seasonRaw === 'spring' || seasonRaw === 'summer' || seasonRaw === 'autumn'
      ? seasonRaw
      : undefined;

  return {
    version,
    meta: {
      routeShape,
      weatherSource,
      nameResolution,
      recordedStartUtc: readTag(metaBlock, 'recordedStartUtc') ?? '',
      recordedEndUtc: readTag(metaBlock, 'recordedEndUtc') ?? '',
      activity: readTag(metaBlock, 'activity'),
      ...(intensity ? { intensity } : {}),
      ...(experience ? { experience } : {}),
      ...(daylightContext ? { daylightContext } : {}),
      ...(season ? { season } : {}),
    },
    observed,
    advisory,
  };
}

export function buildNightProfileDescription(
  profile: MwNightProfile,
  summary: { distanceKm: number; elevationGainM: number; durationMin: number },
): { desc: string; keywords: string } {
  const obs = profile.observed;
  const adv = profile.advisory;
  const realParts: string[] = [];
  if (typeof obs.moonIlluminationPct === 'number') {
    realParts.push(`Luna ${Math.round(obs.moonIlluminationPct)}%`);
  }
  if (typeof obs.groundLightPct === 'number') {
    realParts.push(`luz suelo ${Math.round(obs.groundLightPct)}%`);
  }
  if (typeof obs.moonScore === 'number') {
    realParts.push(`Score ${Math.round(obs.moonScore)}/100`);
  }
  if (typeof obs.cloudsPct === 'number') {
    realParts.push(`${Math.round(obs.cloudsPct)}% nubes`);
  }
  if (typeof obs.tempC === 'number') {
    realParts.push(`${obs.tempC.toFixed(1)} °C`);
  }
  if (obs.headlampUsage) {
    realParts.push(`Frontal: ${obs.headlampUsage}`);
  }
  if (obs.surface && obs.surface.length > 0) {
    realParts.push(`Suelo: ${obs.surface.join('/')}`);
  }
  if (typeof obs.rating === 'number') {
    realParts.push(`${Math.round(obs.rating)}/5`);
  }

  const advParts: string[] = [];
  if (adv?.wetSlipRisk && adv.wetSlipRisk !== 'low') {
    advParts.push(`Humedad/lluvia: ${adv.wetSlipRisk}`);
  }
  if (adv?.lowVisRisk && adv.lowVisRisk !== 'low') {
    advParts.push(`Niebla/orientación: ${adv.lowVisRisk}`);
  }
  if (adv?.darknessSensitivity === 'headlamp_required') {
    advParts.push('Requiere frontal incluso en luna llena');
  }
  if (adv?.optimalPotential) {
    advParts.push(`Potencial óptimo: ${adv.optimalPotential}`);
  }

  const h = Math.floor(summary.durationMin / 60);
  const m = summary.durationMin % 60;
  const durStr = h > 0 ? `${h}h ${m}m` : `${m}m`;

  const modeLabel =
    profile.meta.daylightContext === 'day'
      ? 'Reconocimiento diurno'
      : profile.meta.daylightContext === 'twilight'
        ? 'Crepuscular'
        : 'Nocturna';
  const activityLabel =
    profile.meta.activity === 'mushing_snow'
      ? 'Trineos de perros'
      : profile.meta.activity === 'ski_touring'
        ? 'Esquí / Raquetas'
        : profile.meta.activity === 'marine_night'
          ? 'Náutica / Kayak'
          : profile.meta.activity === 'trail_running'
            ? 'Running / Trail'
            : profile.meta.activity === 'stars_aurora'
              ? 'Estrellas y Aurora'
              : profile.meta.activity === 'hiking'
                ? 'Caminata'
                : undefined;
  const lines = [
    `MoonWalker ${modeLabel}${activityLabel ? ` (${activityLabel})` : ''} · ${summary.distanceKm.toFixed(2)} km · +${summary.elevationGainM} m · ${durStr}`,
  ];
  if (realParts.length > 0) lines.push(`[REAL] ${realParts.join(' · ')}`);
  if (advParts.length > 0) lines.push(`[AVISOS] ${advParts.join(' · ')}`);
  if (adv?.note?.trim()) lines.push(`Consejo: ${cleanSingleLine(adv.note)}`);
  else if (obs.note?.trim()) lines.push(`Nota: ${cleanSingleLine(obs.note)}`);

  const kw = ['nocturna', profile.meta.routeShape, 'moonwalker'];
  if (profile.meta.activity) kw.push(profile.meta.activity);
  if (adv?.wetSlipRisk === 'high' || adv?.wetSlipRisk === 'critical') kw.push('wet-slip-high');
  if (adv?.lowVisRisk === 'high' || adv?.lowVisRisk === 'critical') kw.push('low-vis-risk');
  if (adv?.optimalPotential === 'exceptional') kw.push('optimal-exceptional');

  return {
    desc: lines.join('\n'),
    keywords: kw.join(', '),
  };
}

export interface NightForecastSnapshot {
  readonly groundLightPct?: number;
  readonly cloudsPct?: number;
  readonly tempC?: number;
  readonly windKmh?: number;
  readonly humidityPct?: number;
  readonly visibilityM?: number;
  readonly precipMm?: number;
  readonly hasFog?: boolean;
}

export type NightAdvisoryKind =
  | 'wet_slip'
  | 'low_vis'
  | 'headlamp_required'
  | 'wind_exposure'
  | 'optimal_upside'
  | 'below_min_light';

export interface EvaluatedNightAdvisory {
  readonly kind: NightAdvisoryKind;
  readonly severity: 'danger' | 'warn' | 'info' | 'positive';
  readonly value?: number;
  readonly target?: number;
}

/**
 * Cruza `<mw:advisory>` contra la previsión de la noche elegida siguiendo
 * las reglas IF → THEN oficiales publicadas en `/gpx/night-v1`.
 */
export function evaluateNightProfileAdvisories(
  profile: MwNightProfile | null | undefined,
  forecast: NightForecastSnapshot,
): EvaluatedNightAdvisory[] {
  if (!profile) return [];
  const adv = profile.advisory;
  const obs = profile.observed;
  const out: EvaluatedNightAdvisory[] = [];

  if (adv?.wetSlipRisk === 'high' || adv?.wetSlipRisk === 'critical') {
    const wetNow =
      (typeof forecast.precipMm === 'number' && forecast.precipMm >= 1.0) ||
      (typeof forecast.humidityPct === 'number' && forecast.humidityPct >= 85) ||
      (typeof forecast.tempC === 'number' && forecast.tempC <= 1.0);
    if (wetNow) {
      out.push({
        kind: 'wet_slip',
        severity: adv.wetSlipRisk === 'critical' ? 'danger' : 'warn',
        value: forecast.humidityPct,
      });
    }
  }

  if (adv?.lowVisRisk === 'high' || adv?.lowVisRisk === 'critical') {
    const badVisNow =
      Boolean(forecast.hasFog) ||
      (typeof forecast.visibilityM === 'number' && forecast.visibilityM < 4000) ||
      (typeof forecast.cloudsPct === 'number' && forecast.cloudsPct >= 85);
    if (badVisNow) {
      out.push({
        kind: 'low_vis',
        severity: adv.lowVisRisk === 'critical' ? 'danger' : 'warn',
        value: forecast.visibilityM,
      });
    }
  }

  if (adv?.darknessSensitivity === 'headlamp_required') {
    out.push({ kind: 'headlamp_required', severity: 'info' });
  }

  if (adv?.windExposureRisk === 'high') {
    if (typeof forecast.windKmh === 'number' && forecast.windKmh >= 30) {
      out.push({
        kind: 'wind_exposure',
        severity: 'warn',
        value: Math.round(forecast.windKmh),
      });
    }
  }

  if (adv?.optimalPotential === 'great' || adv?.optimalPotential === 'exceptional') {
    const recordedPoor =
      (typeof obs.groundLightPct === 'number' && obs.groundLightPct < 30) ||
      (typeof obs.cloudsPct === 'number' && obs.cloudsPct > 70) ||
      (typeof obs.rating === 'number' && obs.rating <= 2);
    if (recordedPoor) {
      out.push({ kind: 'optimal_upside', severity: 'positive' });
    }
  }

  if (
    typeof adv?.recommendedMinGroundLightPct === 'number' &&
    typeof forecast.groundLightPct === 'number' &&
    forecast.groundLightPct < adv.recommendedMinGroundLightPct
  ) {
    out.push({
      kind: 'below_min_light',
      severity: 'info',
      value: Math.round(forecast.groundLightPct),
      target: Math.round(adv.recommendedMinGroundLightPct),
    });
  }

  return out;
}

/**
 * Actualiza o inserta `<metadata>` (`name`, `desc`, `keywords`, `<extensions><mw:nightProfile>`)
 * y el `<trk><name>` de un XML GPX preservando intactos todos los `<trkpt>` (lat, lon, ele, time).
 */
export function upsertNightProfileInGpxXml(
  xml: string,
  params: {
    readonly name: string;
    readonly profile: MwNightProfile;
    readonly distanceKm: number;
    readonly elevationGainM: number;
    readonly durationMinutes: number;
  },
): string {
  const safeName = escapeXml(cleanSingleLine(params.name, 100) || 'Ruta GPX');
  const { desc, keywords } = buildNightProfileDescription(params.profile, {
    distanceKm: params.distanceKm,
    elevationGainM: params.elevationGainM,
    durationMin: params.durationMinutes,
  });
  const profileXml = serializeNightProfileXml(params.profile);
  let out = xml.replace(/^\uFEFF/, '');

  // Asegurar namespace xmlns:mw en la etiqueta raíz <gpx ...>
  out = out.replace(/<gpx\b([^>]*)>/i, (full, attrs: string) => {
    if (/xmlns:mw\s*=/.test(attrs)) return full;
    return `<gpx${attrs} xmlns:mw="${MW_NIGHT_NAMESPACE}">`;
  });

  const newExtensions = `<extensions>\n${profileXml}\n    </extensions>`;

  if (/<metadata\b[^>]*>[\s\S]*?<\/metadata>/i.test(out)) {
    out = out.replace(/<metadata\b[^>]*>([\s\S]*?)<\/metadata>/i, (_full, inner: string) => {
      let body = inner;
      if (/<name>[\s\S]*?<\/name>/i.test(body)) {
        body = body.replace(/<name>[\s\S]*?<\/name>/i, `<name>${safeName}</name>`);
      } else {
        body = `\n    <name>${safeName}</name>${body}`;
      }
      if (/<desc>[\s\S]*?<\/desc>/i.test(body)) {
        body = body.replace(/<desc>[\s\S]*?<\/desc>/i, `<desc>${escapeXml(desc)}</desc>`);
      } else {
        body += `\n    <desc>${escapeXml(desc)}</desc>`;
      }
      if (/<keywords>[\s\S]*?<\/keywords>/i.test(body)) {
        body = body.replace(/<keywords>[\s\S]*?<\/keywords>/i, `<keywords>${escapeXml(keywords)}</keywords>`);
      } else {
        body += `\n    <keywords>${escapeXml(keywords)}</keywords>`;
      }
      if (/<extensions\b[^>]*>[\s\S]*?<\/extensions>/i.test(body)) {
        body = body.replace(/<extensions\b[^>]*>([\s\S]*?)<\/extensions>/i, (_ef, extInner: string) => {
          if (/<(?:mw:)?nightProfile\b[\s\S]*?<\/(?:mw:)?nightProfile>/i.test(extInner)) {
            return `<extensions>${extInner.replace(
              /<(?:mw:)?nightProfile\b[\s\S]*?<\/(?:mw:)?nightProfile>/i,
              profileXml,
            )}</extensions>`;
          }
          return `<extensions>${extInner}\n${profileXml}\n    </extensions>`;
        });
      } else {
        body += `\n    ${newExtensions}`;
      }
      return `<metadata>${body}\n  </metadata>`;
    });
  } else {
    const metadataBlock =
      `  <metadata>\n` +
      `    <name>${safeName}</name>\n` +
      `    <desc>${escapeXml(desc)}</desc>\n` +
      `    <keywords>${escapeXml(keywords)}</keywords>\n` +
      `    ${newExtensions}\n` +
      `  </metadata>\n`;
    if (/<gpx\b[^>]*>/i.test(out)) {
      out = out.replace(/<gpx\b[^>]*>/i, (openTag) => `${openTag}\n${metadataBlock}`);
    }
  }

  // Sincronizar también el primer <trk><name> si existe
  out = out.replace(/(<trk\b[^>]*>\s*)<name>[\s\S]*?<\/name>/i, `$1<name>${safeName}</name>`);
  return out;
}

