import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ChevronDown,
  Compass,
  ExternalLink,
  Flashlight,
  MapPin,
  Moon,
  RotateCcw,
  Save,
  Share2,
  Square,
  Star,
  Trees,
  VolumeX,
  X,
} from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { getPhase2Strings } from '@/core/i18n/phase2Strings';
import { getRiskGaugeStrings } from '@/core/i18n/riskGaugeStrings';
import { getRouteFlowStrings } from '@/core/i18n/routeFlowStrings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import { fetchAvalancheBulletin, reverseGeocodeLocation, type AvalancheBulletinSnapshot } from '@/core/network';
import { fetchAuroraSnapshot, type AuroraSnapshot } from '@/core/network/auroraClient';
import {
  computeAvalancheSlopeWarning,
  computeDarkSkyAuroraScore,
  computeFlatLightSnowRisk,
  computeSnowAdjustedLightPct,
  evaluateCanineThermalAdvisory,
  evaluateTrailRunningAdvisory,
} from '@/core/utils/nightActivityProfiles';
import { getMoonIlluminationInfo, getMoonPosition, getSunAltitudeDeg } from '@/core/utils/astronomyEngine';
import { shareSafetyGpsPosition } from '@/core/utils/deepLink';
import {
  buildExternalDirectionsUrl,
  buildRadar2DGeometry,
  computeTrackCenter,
  type Radar2DZoom,
} from '@/core/utils/gpxTrackFollower';
import {
  buildGpxFromBreadcrumbs,
  exportBreadcrumbGpx,
} from '@/core/utils/breadcrumbGpxExporter';
import { shareCompletedRouteCard } from '@/core/utils/completedRouteCard';
import { calculateNaturalNightLight } from '@/core/utils/naturalNightLight';
import type { OperationalNightForecast } from '@/core/network';
import {
  computeRouteShape,
  computeSeasonForDate,
  findFarthestOrHighestPoint,
  MW_NIGHT_NAMESPACE,
  MW_NIGHT_VERSION,
  suggestNightRouteName,
  type MwDarknessSensitivity,
  type MwDaylightContext,
  type MwHeadlampUsage,
  type MwNameResolution,
  type MwNightProfile,
  type MwOptimalPotential,
  type MwRiskLevel,
  type MwSurfaceTag,
} from '@/core/utils/gpxNightProfile';
import type { MoonPhaseName } from '@/domain/models';
import { useSavedGpxStore } from '@/core/state/useSavedGpxStore';
import { CompassCalibrationModal } from './CompassCalibrationModal';
import { NightAdvisoryStrip } from './NightAdvisoryStrip';
import { buildWorstCaseWindowForecast } from '@/core/utils/activityRiskMatrix';
import { NightVisionToggle } from './NightVisionToggle';
import {
  dismissNativeActivityHazardAlert,
  moveNativeAppToBackground,
  toggleNativeTorch,
} from '@/core/native/moonWalkerNative';
import { useActivitySessionStore } from '@/core/state/useActivitySessionStore';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  computeBreadcrumbsLengthM,
  evaluateNorthHorizonForestBlock,
  evaluateOverflowWaterRisk,
  FOREST_ALERT_BASE_M,
  haversineMeters,
  PHYSICAL_HAZARD_BASE_M,
} from '@/core/utils/activityRadarEngine';
import {
  saveLowBatteryGpxDraft,
  shouldTriggerLowBatteryAutosave,
  useBatteryStatus,
} from '@/core/utils/batteryMonitor';
import { formatTemperature, triggerSubtleHaptic } from '@/core/utils/formatters';
import { formatDurationMinutes } from '@/core/utils/timeUtils';
import { useDeviceCompass } from '@/core/utils/useDeviceCompass';

export interface ActivityRadarModalProps {
  /** Minutos restantes hasta que la Luna baje del horizonte (o null si ya está bajo el horizonte) */
  readonly moonlightRemainingMinutes: number | null;
  readonly currentIlluminationPercent: number;
  readonly onFinishActivity: () => void;
  /** Previsión activa para enriquecer automáticamente `mw:observed` al finalizar (opcional) */
  readonly activeForecast?: OperationalNightForecast | null;
}

function mapPhaseToMw(name: MoonPhaseName): string {
  switch (name) {
    case 'Luna Nueva': return 'new';
    case 'Creciente Iluminante': return 'waxing_crescent';
    case 'Cuarto Creciente': return 'first_quarter';
    case 'Gibosa Creciente': return 'waxing_gibbous';
    case 'Luna Llena': return 'full';
    case 'Gibosa Menguante': return 'waning_gibbous';
    case 'Cuarto Menguante': return 'last_quarter';
    case 'Menguante': return 'waning_crescent';
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeWedgePath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  centerDeg: number,
  spanDeg: number,
): string {
  const startDeg = centerDeg - spanDeg / 2;
  const endDeg = centerDeg + spanDeg / 2;
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  const largeArc = spanDeg > 180 ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function formatMetersShort(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}

function pickCurrentEvaluation(
  forecast: OperationalNightForecast | null,
  nowMs: number,
) {
  const list = forecast?.evaluations;
  if (!list || list.length === 0) return null;
  let best = list[0];
  let bestDiff = Math.abs(list[0].timestampUtcMs - nowMs);
  for (let i = 1; i < list.length; i += 1) {
    const d = Math.abs(list[i].timestampUtcMs - nowMs);
    if (d < bestDiff) {
      best = list[i];
      bestDiff = d;
    }
  }
  return best;
}

function findNextMoonriseMinutes(lat: number, lon: number, nowMs: number): number | null {
  const curAlt = getMoonPosition(nowMs, lat, lon).altitudeDeg;
  if (curAlt > 0) return 0;
  // Escaneo ligero cada 10 min hasta 18 h adelante
  for (let min = 10; min <= 18 * 60; min += 10) {
    if (getMoonPosition(nowMs + min * 60_000, lat, lon).altitudeDeg > 0) {
      return min;
    }
  }
  return null;
}

/**
 * Pantalla completa de Radar de Actividad Nocturna en vivo:
 * - Anillo-brújula con "quesito" orientado dinámicamente según el error GPS.
 * - Botón "Ver MoonWalker" para minimizar a la mini-píldora y consultar la app sin detener la actividad.
 * - Botón "Entendido / ✕" que devuelve el foco automáticamente a la app de tracking anterior si vino de una alerta.
 * - Vuelta automática con aviso de 3 s si el peligro desaparece tras abrirse desde otra app.
 */
export const ActivityRadarModal: React.FC<ActivityRadarModalProps> = ({
  moonlightRemainingMinutes,
  currentIlluminationPercent,
  onFinishActivity,
  activeForecast = null,
}) => {
  const { lang, t } = useI18n();
  const v21 = getV21Strings(lang);
  const routeFlow = getRouteFlowStrings(lang);
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  const p2 = getPhase2Strings(lang);
  const nightActivityId = useMoonWalkerStore((s) => s.settings.nightActivityId ?? 'hiking');
  const nightIntensity = useMoonWalkerStore((s) => s.settings.nightIntensity ?? 'moderate');
  const nightExperience = useMoonWalkerStore((s) => s.settings.nightExperience ?? 'intermediate');
  const snowCoverEnabled = useMoonWalkerStore((s) => Boolean(s.settings.snowCoverEnabled));
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const [auroraSnap, setAuroraSnap] = useState<AuroraSnapshot | null>(null);
  const [avalancheSnap, setAvalancheSnap] = useState<AvalancheBulletinSnapshot | null>(null);
  const isIosPlatform = Capacitor.getPlatform() === 'ios';
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const setNightVision = useVisionModeStore((s) => s.setNightVision);
  const settings = useMoonWalkerStore((s) => s.settings);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);

  const active = useActivitySessionStore((s) => s.active);
  const mode = useActivitySessionStore((s) => s.mode);
  const radarOpen = useActivitySessionStore((s) => s.radarOpen);
  const openedFromAlert = useActivitySessionStore((s) => s.openedFromAlert);
  const returningHome = useActivitySessionStore((s) => s.returningHome);
  const activeGpxTrack = useActivitySessionStore((s) => s.activeGpxTrack);
  const gpxEvaluation = useActivitySessionStore((s) => s.gpxEvaluation);
  const toggleGpxTrackDirection = useActivitySessionStore((s) => s.toggleGpxTrackDirection);
  const dismissReverseSuggestion = useActivitySessionStore((s) => s.dismissReverseSuggestion);
  const suggestAutoReturn = useActivitySessionStore((s) => s.suggestAutoReturn);
  const dismissAutoReturn = useActivitySessionStore((s) => s.dismissAutoReturn);
  const startNoticeKind = useActivitySessionStore((s) => s.startNoticeKind);
  const dismissStartNotice = useActivitySessionStore((s) => s.dismissStartNotice);
  const breadcrumbs = useActivitySessionStore((s) => s.breadcrumbs);
  const latestGps = useActivitySessionStore((s) => s.latestGps);
  const hazardsOffline = useActivitySessionStore((s) => s.hazardsOffline);
  const hazards = useActivitySessionStore((s) => s.hazards);
  const canopyPoints = useActivitySessionStore((s) => s.canopyPoints);
  const evaluation = useActivitySessionStore((s) => s.evaluation);
  const torchActive = useActivitySessionStore((s) => s.torchActive);
  const setTorchActive = useActivitySessionStore((s) => s.setTorchActive);
  const toggleReturningHome = useActivitySessionStore((s) => s.toggleReturningHome);
  const minimizeRadarToApp = useActivitySessionStore((s) => s.minimizeRadarToApp);
  const closeRadarAfterAck = useActivitySessionStore((s) => s.closeRadarAfterAck);
  const muteHazardKind = useActivitySessionStore((s) => s.muteHazardKind);

  const compass = useDeviceCompass({ autoStart: active && radarOpen });

  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [compassCalOpen, setCompassCalOpen] = useState(false);
  const [sosToast, setSosToast] = useState(false);
  const [gpxSavedToast, setGpxSavedToast] = useState(false);
  const [radarViewMode, setRadarViewMode] = useState<'radar' | '2d'>('radar');
  const [radar2DZoom, setRadar2DZoom] = useState<Radar2DZoom>(250);
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());

  // Tick ligero cada 15 s para detectar GPS congelado y refrescar evaluación horaria real
  useEffect(() => {
    if (!active || !radarOpen) return;
    setClockNowMs(Date.now());
    const id = window.setInterval(() => setClockNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [active, radarOpen]);
  const [autoReturnSec, setAutoReturnSec] = useState<number | null>(null);
  const [stayCancelled, setStayCancelled] = useState(false);
  const [lowBatterySaved, setLowBatterySaved] = useState(false);
  const [starsRedDismissed, setStarsRedDismissed] = useState(false);
  const battery = useBatteryStatus(active);

  // Autoguardado preventivo .gpx cuando la batería baja de ≤ 20 % (Android + bridge nativo iOS)
  useEffect(() => {
    if (!active) {
      setLowBatterySaved(false);
      setStarsRedDismissed(false);
      return;
    }
    if (shouldTriggerLowBatteryAutosave(battery.levelPct, battery.charging, lowBatterySaved, breadcrumbs.length)) {
      const draft = buildGpxFromBreadcrumbs(breadcrumbs, {
        name: activeGpxTrack?.name ?? 'MoonWalker autosave',
      });
      if (draft && saveLowBatteryGpxDraft(draft.xml, draft.fileName)) {
        setLowBatterySaved(true);
      }
    }
  }, [active, battery.levelPct, battery.charging, lowBatterySaved, breadcrumbs, activeGpxTrack?.name]);

  // Estado del perfil nocturno mw:night-v1 (todo opcional al finalizar)
  const [gpxCustomName, setGpxCustomName] = useState('');
  const [gpxNameEdited, setGpxNameEdited] = useState(false);
  const [gpxNameResolution, setGpxNameResolution] = useState<MwNameResolution>('fallback_date');
  const [obsHeadlamp, setObsHeadlamp] = useState<MwHeadlampUsage | undefined>(undefined);
  const [obsSurface, setObsSurface] = useState<MwSurfaceTag[]>([]);
  const [obsRating, setObsRating] = useState<number | undefined>(undefined);
  const [advOpen, setAdvOpen] = useState(false);
  const [advWetSlip, setAdvWetSlip] = useState<MwRiskLevel | undefined>(undefined);
  const [advLowVis, setAdvLowVis] = useState<MwRiskLevel | undefined>(undefined);
  const [advDarkness, setAdvDarkness] = useState<MwDarknessSensitivity | undefined>(undefined);
  const [advPotential, setAdvPotential] = useState<MwOptimalPotential | undefined>(undefined);
  const [advNote, setAdvNote] = useState('');
  const [sharingCard, setSharingCard] = useState(false);

  // Contexto solar real de la salida (día / crepúsculo / noche) para adaptar textos y nombre sugerido
  const finishDaylightContext: MwDaylightContext = (() => {
    if (breadcrumbs.length < 1) return 'night';
    const startPt = breadcrumbs[0];
    const endPt = breadcrumbs[breadcrumbs.length - 1] ?? startPt;
    const midMs = Math.round((startPt.tsUtcMs + endPt.tsUtcMs) / 2);
    const sunAlt = getSunAltitudeDeg(midMs, startPt.lat, startPt.lon);
    if (sunAlt > 0) return 'day';
    if (sunAlt > -12) return 'twilight';
    return 'night';
  })();
  const isDaytimeWalk = finishDaylightContext === 'day';

  // Auto-desplegar "Situaciones que pueden complicar una salida nocturna" cuando se grabó de día
  useEffect(() => {
    if (confirmFinish) {
      setAdvOpen(isDaytimeWalk);
    }
  }, [confirmFinish, isDaytimeWalk]);

  // Pre-rellenar nombre inteligente (instantáneo offline + enriquecimiento geocoding online sin bloquear)
  useEffect(() => {
    if (!confirmFinish || breadcrumbs.length < 2) return;
    const shape = computeRouteShape(breadcrumbs);
    const startPt = breadcrumbs[0];
    const farPt = findFarthestOrHighestPoint(breadcrumbs);
    const base = suggestNightRouteName({
      shape,
      dateUtcMs: startPt.tsUtcMs,
      lang,
      trackedRouteName: activeGpxTrack?.name ?? null,
      daylightContext: finishDaylightContext,
    });
    if (!gpxNameEdited) {
      setGpxCustomName(base.name);
      setGpxNameResolution(base.resolution);
    }
    if (activeGpxTrack?.name || gpxNameEdited) return;

    let cancelled = false;
    void Promise.all([
      reverseGeocodeLocation(startPt.lat, startPt.lon, lang).catch(() => null),
      farPt ? reverseGeocodeLocation(farPt.lat, farPt.lon, lang).catch(() => null) : Promise.resolve(null),
    ]).then(([startPlace, farPlace]) => {
      if (cancelled || !startPlace?.name) return;
      const enriched = suggestNightRouteName({
        shape,
        dateUtcMs: startPt.tsUtcMs,
        lang,
        startPlace: startPlace.name,
        endOrPeakPlace: farPlace?.name ?? null,
        daylightContext: finishDaylightContext,
      });
      setGpxCustomName((prev) => (prev === base.name ? enriched.name : prev));
      setGpxNameResolution(enriched.resolution);
    });
    return () => {
      cancelled = true;
    };
  }, [confirmFinish, breadcrumbs.length, activeGpxTrack?.name, lang, finishDaylightContext]);

  const builtNightProfile: MwNightProfile | null = (() => {
    if (!confirmFinish || breadcrumbs.length < 2) return null;
    const startPt = breadcrumbs[0];
    const endPt = breadcrumbs[breadcrumbs.length - 1];
    const midPt = breadcrumbs[Math.floor(breadcrumbs.length / 2)];
    const midMs = Math.round((startPt.tsUtcMs + endPt.tsUtcMs) / 2);
    const illum = getMoonIlluminationInfo(midMs);
    const pos = getMoonPosition(midMs, midPt.lat, midPt.lon);

    // Extraer datos meteo/score/luz suelo de la previsión activa en el tramo caminado
    const weatherSource: 'live' | 'cached' | 'offline' = !activeForecast
      ? 'offline'
      : activeForecast.dataSource === 'offline_fallback'
        ? 'offline'
        : activeForecast.dataSource === 'stale_cache'
          ? 'cached'
          : 'live';
    const evals = activeForecast?.evaluations ?? [];
    const walkedEvals = evals.filter(
      (e) => e.timestampUtcMs >= startPt.tsUtcMs - 900_000 && e.timestampUtcMs <= endPt.tsUtcMs + 900_000,
    );
    const sampleEvals = walkedEvals.length > 0 ? walkedEvals : evals;
    let avgClouds: number | undefined;
    let avgTemp: number | undefined;
    let avgFeels: number | undefined;
    let avgWindKmh: number | undefined;
    let avgHumidity: number | undefined;
    let avgVisM: number | undefined;
    let avgScore: number | undefined;
    let avgGroundPct: number | undefined;
    let precip24h = 0;
    let fogLevel: 'none' | 'light' | 'dense' | undefined;

    if (sampleEvals.length > 0) {
      const realEvals = sampleEvals.filter((e) => e.weather.hasRealWeather !== false);
      const src = realEvals.length > 0 ? realEvals : [];
      if (src.length > 0) {
        avgClouds = Math.round(src.reduce((a, e) => a + e.weather.cloudsPercent, 0) / src.length);
        avgTemp = Number((src.reduce((a, e) => a + e.weather.temperatureC, 0) / src.length).toFixed(1));
        avgFeels = Number(
          (src.reduce((a, e) => a + (e.weather.feelsLikeC ?? e.weather.temperatureC), 0) / src.length).toFixed(1),
        );
        avgWindKmh = Number(
          ((src.reduce((a, e) => a + e.weather.windSpeedMs, 0) / src.length) * 3.6).toFixed(1),
        );
        const humList = src
          .map((e) => e.weather.relativeHumidityPercent)
          .filter((v): v is number => typeof v === 'number');
        if (humList.length > 0) {
          avgHumidity = Math.round(humList.reduce((a, v) => a + v, 0) / humList.length);
        }
        avgVisM = Math.round(src.reduce((a, e) => a + e.weather.visibilityMeters, 0) / src.length);
        precip24h = Number(
          evals
            .filter((e) => e.timestampUtcMs >= startPt.tsUtcMs - 24 * 3_600_000 && e.timestampUtcMs <= startPt.tsUtcMs)
            .reduce((a, e) => a + e.weather.precipitationMm, 0)
            .toFixed(1),
        );
        fogLevel =
          avgVisM < 1000
            ? 'dense'
            : avgVisM < 4000 || (typeof avgHumidity === 'number' && avgHumidity >= 90)
              ? 'light'
              : 'none';
      }
      avgScore = Math.round(sampleEvals.reduce((a, e) => a + e.score, 0) / sampleEvals.length);
      const midEval = sampleEvals[Math.floor(sampleEvals.length / 2)];
      if (midEval) {
        const nl = calculateNaturalNightLight(midEval.moon, midEval.weather);
        avgGroundPct = Math.round(nl.totalOptimalRefPercent);
      }
    }

    return {
      version: MW_NIGHT_VERSION,
      meta: {
        routeShape: computeRouteShape(breadcrumbs),
        weatherSource: avgClouds !== undefined ? weatherSource : 'offline',
        nameResolution: gpxNameEdited ? 'custom_user' : gpxNameResolution,
        recordedStartUtc: new Date(startPt.tsUtcMs).toISOString(),
        recordedEndUtc: new Date(endPt.tsUtcMs).toISOString(),
        activity: nightActivityId,
        intensity: nightIntensity,
        experience: nightExperience,
        daylightContext: finishDaylightContext,
        season: computeSeasonForDate(startPt.tsUtcMs, startPt.lat),
      },
      observed: {
        moonPhase: mapPhaseToMw(illum.phaseName),
        moonIlluminationPct: Math.round(illum.illuminationPercent),
        groundLightPct:
          avgGroundPct !== undefined
            ? computeSnowAdjustedLightPct(
                avgGroundPct,
                (nightActivityId === 'mushing_snow' || nightActivityId === 'ski_touring') && snowCoverEnabled,
              )
            : undefined,
        avgMoonAltDeg: Number(pos.altitudeDeg.toFixed(1)),
        moonScore: avgScore,
        cloudsPct: avgClouds,
        tempC: avgTemp,
        feelsLikeC: avgFeels,
        apparentWindChillC:
          avgTemp !== undefined && avgWindKmh !== undefined && nightActivityId === 'mushing_snow'
            ? evaluateCanineThermalAdvisory({
                tempC: avgTemp,
                humidityPct: avgHumidity,
                ambientWindMs: avgWindKmh / 3.6,
                gpsSpeedMs: latestGps?.speedMs,
                snowCover: snowCoverEnabled,
              }).apparentChillC
            : undefined,
        windKmh: avgWindKmh,
        humidityPct: avgHumidity,
        visibilityM: avgVisM,
        precipMm24h: avgClouds !== undefined ? precip24h : undefined,
        fogLevel,
        snowCover:
          (nightActivityId === 'mushing_snow' || nightActivityId === 'ski_touring') && snowCoverEnabled
            ? true
            : undefined,
        kpIndex:
          nightActivityId === 'stars_aurora' && auroraSnap?.kpIndex !== null && auroraSnap?.kpIndex !== undefined
            ? auroraSnap.kpIndex
            : undefined,
        headlampUsage: isDaytimeWalk ? undefined : obsHeadlamp,
        surface: obsSurface.length > 0 ? obsSurface : undefined,
        rating: obsRating,
      },
      advisory:
        advWetSlip || advLowVis || advDarkness || advPotential || advNote.trim()
          ? {
              wetSlipRisk: advWetSlip,
              lowVisRisk: advLowVis,
              darknessSensitivity: advDarkness,
              optimalPotential: advPotential,
              note: advNote.trim() || undefined,
            }
          : undefined,
    };
  })();

  const builtBreadcrumbGpx =
    confirmFinish && breadcrumbs.length >= 2
      ? buildGpxFromBreadcrumbs(breadcrumbs, {
          name: gpxCustomName.trim() || undefined,
          nightProfile: builtNightProfile,
        })
      : null;

  const handleSaveBreadcrumbsToLibrary = () => {
    if (!builtBreadcrumbGpx || builtBreadcrumbGpx.points.length < 2) return;
    const first = builtBreadcrumbGpx.points[0];
    let sumLat = 0;
    let sumLon = 0;
    for (const p of builtBreadcrumbGpx.points) {
      sumLat += p.lat;
      sumLon += p.lon;
    }
    useSavedGpxStore.getState().saveRoute({
      name: builtBreadcrumbGpx.name,
      fileName: builtBreadcrumbGpx.fileName,
      sourceApp: 'MoonWalker',
      receivedAtUtcMs: first.tsUtcMs,
      distanceKm: builtBreadcrumbGpx.distanceKm,
      elevationGainM: builtBreadcrumbGpx.elevationGainM,
      estimatedDurationMinutes: builtBreadcrumbGpx.estimatedDurationMinutes,
      startLat: first.lat,
      startLon: first.lon,
      centerLat: sumLat / builtBreadcrumbGpx.points.length,
      centerLon: sumLon / builtBreadcrumbGpx.points.length,
      xml: builtBreadcrumbGpx.xml,
      nightProfile: builtNightProfile,
    });
    setGpxSavedToast(true);
    triggerSubtleHaptic();
  };

  const handleExportBreadcrumbsGpx = async () => {
    if (!builtBreadcrumbGpx) return;
    triggerSubtleHaptic();
    await exportBreadcrumbGpx(builtBreadcrumbGpx);
  };

  const primaryAlert = evaluation?.primaryAlert ?? null;
  const secondaryAlerts = evaluation?.secondaryAlerts ?? [];
  const canopyInfo = evaluation?.canopyInfo ?? null;
  const returnGuidance = evaluation?.returnGuidance ?? null;

  // Consultar boletín regional oficial de aludes (Fase 2, 0 €/mes) solo en esquí/raquetas
  useEffect(() => {
    if (!radarOpen || nightActivityId !== 'ski_touring' || !latestGps) return;
    let alive = true;
    void fetchAvalancheBulletin(latestGps.lat, latestGps.lon, lang).then((snap) => {
      if (alive) setAvalancheSnap(snap);
    });
    return () => {
      alive = false;
    };
  }, [radarOpen, nightActivityId, latestGps?.lat, latestGps?.lon, lang]);

  // Consultar índice Kp / OVATION (NOAA SWPC vía Worker) solo cuando se usa Estrellas y Aurora
  useEffect(() => {
    if (!radarOpen || nightActivityId !== 'stars_aurora' || !latestGps) return;
    let cancelled = false;
    void fetchAuroraSnapshot(latestGps.lat, latestGps.lon).then((snap) => {
      if (!cancelled) setAuroraSnap(snap);
    });
    return () => {
      cancelled = true;
    };
  }, [radarOpen, nightActivityId, latestGps?.lat ? Math.round(latestGps.lat) : null, latestGps?.lon ? Math.round(latestGps.lon) : null]);

  // Reiniciar estado de confirmación al abrir/cerrar
  useEffect(() => {
    if (!radarOpen) {
      setConfirmFinish(false);
      setGpxSavedToast(false);
      setAutoReturnSec(null);
      setStayCancelled(false);
      setGpxNameEdited(false);
      setAdvOpen(false);
      setObsHeadlamp(undefined);
      setObsSurface([]);
      setObsRating(undefined);
      setAdvWetSlip(undefined);
      setAdvLowVis(undefined);
      setAdvDarkness(undefined);
      setAdvPotential(undefined);
      setAdvNote('');
    }
  }, [radarOpen]);

  // Si se abrió desde una alerta sobre otra app (ej. Wikiloc) y el peligro desaparece ~10 s,
  // iniciar cuenta atrás de 3 s y devolver el foco a esa app (salvo que el usuario pulse "Quedarme aquí").
  useEffect(() => {
    if (!active || !radarOpen || !openedFromAlert || stayCancelled) {
      setAutoReturnSec(null);
      return;
    }
    if (primaryAlert !== null) {
      setAutoReturnSec(null);
      return;
    }

    const waitTimer = setTimeout(() => {
      setAutoReturnSec(3);
    }, 9_500);
    return () => clearTimeout(waitTimer);
  }, [active, radarOpen, openedFromAlert, stayCancelled, primaryAlert]);

  useEffect(() => {
    if (autoReturnSec === null) return;
    if (autoReturnSec <= 0) {
      closeRadarAfterAck();
      void dismissNativeActivityHazardAlert();
      void moveNativeAppToBackground();
      return;
    }
    const tick = setTimeout(() => {
      setAutoReturnSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(tick);
  }, [autoReturnSec, closeRadarAfterAck]);

  if (!active || !radarOpen) return null;

  // Rumbo de referencia: brújula calibrada -> rumbo GPS en movimiento -> Norte fijo (0°)
  const hasReliableCompass = compass.status === 'active' && compass.headingDeg !== null && !compass.needsCalibration;
  const headingDeg = hasReliableCompass
    ? compass.headingDeg!
    : typeof latestGps?.bearingDeg === 'number' && (latestGps.speedMs ?? 0) >= 0.7
      ? latestGps.bearingDeg
      : 0;
  const northLockedMode = !hasReliableCompass && !(typeof latestGps?.bearingDeg === 'number' && (latestGps.speedMs ?? 0) >= 0.7);

  const handleToggleTorch = async () => {
    triggerSubtleHaptic();
    setStayCancelled(true);
    const res = await toggleNativeTorch(settings.wristTorchBrightnessPercent ?? 100);
    if (res !== null) {
      setTorchActive(res);
    }
  };

  const handleAcknowledge = () => {
    triggerSubtleHaptic();
    if (primaryAlert) {
      muteHazardKind(primaryAlert.kind, 5 * 60_000);
    }
    void dismissNativeActivityHazardAlert();
    const shouldReturnToPrevApp = openedFromAlert;
    closeRadarAfterAck();
    if (shouldReturnToPrevApp) {
      void moveNativeAppToBackground();
    }
  };

  const handleCloseBtn = () => {
    triggerSubtleHaptic();
    const shouldReturnToPrevApp = openedFromAlert;
    if (shouldReturnToPrevApp) {
      closeRadarAfterAck();
      void dismissNativeActivityHazardAlert();
      void moveNativeAppToBackground();
    } else {
      minimizeRadarToApp();
    }
  };

  const handleViewMoonWalker = () => {
    triggerSubtleHaptic();
    setStayCancelled(true);
    minimizeRadarToApp();
  };

  const isRed = nightVision;
  const bgStyle = isRed
    ? '#000000'
    : 'linear-gradient(175deg, #0b1630 0%, #050a18 100%)';
  const ringStroke = isRed ? 'rgba(224, 72, 62, 0.28)' : 'rgba(255, 255, 255, 0.16)';
  const innerFill = isRed ? '#060001' : '#081229';
  const goldCol = isRed ? '#e0483e' : '#f7d26a';

  const primaryCol = primaryAlert
    ? primaryAlert.severity === 'danger'
      ? isRed
        ? '#e0483e'
        : '#ef4444'
      : isRed
        ? '#c95a32'
        : '#f59e0b'
    : isRed
      ? 'rgba(224, 72, 62, 0.35)'
      : 'rgba(148, 163, 184, 0.35)';

  const handleShareSos = async () => {
    triggerSubtleHaptic();
    const res = await shareSafetyGpsPosition(
      lang,
      latestGps
        ? { id: 'live', name: 'GPS', region: '', latitude: latestGps.lat, longitude: latestGps.lon }
        : undefined,
    );
    if (res !== 'failed') {
      setSosToast(true);
      setTimeout(() => setSosToast(false), 2600);
    }
  };

  const primaryRelBearing = primaryAlert
    ? (primaryAlert.bearingDeg - headingDeg + 360) % 360
    : 0;
  const totalWalkedM = computeBreadcrumbsLengthM(breadcrumbs);

  const cardinals = [
    { lbl: t.cardinals8[0], deg: 0 },
    { lbl: t.cardinals8[2], deg: 90 },
    { lbl: t.cardinals8[4], deg: 180 },
    { lbl: t.cardinals8[6], deg: 270 },
  ];

  const baseForPrimary =
    primaryAlert?.kind === 'forest' ? FOREST_ALERT_BASE_M : PHYSICAL_HAZARD_BASE_M;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={v21.activityActiveBadge}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 96,
        background: bgStyle,
        color: isRed ? '#e05248' : '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
        paddingLeft: '16px',
        paddingRight: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          margin: '0 auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {/* Cabecera: Volver a MoonWalker (minimizar) + Estado + Cerrar (vuelve a app previa si vino de alerta) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <button
            type="button"
            onClick={handleViewMoonWalker}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 11px',
              borderRadius: '9999px',
              border: isRed ? '1px solid rgba(224,72,62,0.42)' : '1px solid rgba(247,210,106,0.34)',
              background: isRed ? 'rgba(224,72,62,0.12)' : 'rgba(247,210,106,0.12)',
              color: goldCol,
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <ArrowDownLeft size={14} />
            <span>{v21.radarViewAppBtn}</span>
          </button>

          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 800,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: goldCol,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {returningHome
              ? v21.activityReturningBadge
              : mode === 'companion'
                ? v21.activityCompanionBadge
                : v21.activityActiveBadge}
          </span>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <NightVisionToggle compact />
            <button
              type="button"
              onClick={handleCloseBtn}
              aria-label="Cerrar"
              style={{
                width: 34,
                height: 34,
                borderRadius: '9999px',
                border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(255,255,255,0.16)',
                background: isRed ? '#140305' : 'rgba(255,255,255,0.08)',
                color: isRed ? '#e05248' : '#e2e8f0',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Franja de luz lunar en vivo (adaptada a Estrellas y Aurora: la ausencia de Luna es positiva) */}
        {(() => {
          const isStars = nightActivityId === 'stars_aurora';
          const moonIsUp = moonlightRemainingMinutes !== null && moonlightRemainingMinutes > 0;
          const nextRiseMin =
            isStars && !moonIsUp && latestGps
              ? findNextMoonriseMinutes(latestGps.lat, latestGps.lon, clockNowMs)
              : null;
          return (
            <div
              className="mw-tabular"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '8px 12px',
                borderRadius: '12px',
                background: isRed ? '#0a0102' : 'rgba(255,255,255,0.05)',
                border: isRed ? '1px solid rgba(224,72,62,0.28)' : '1px solid rgba(255,255,255,0.09)',
                fontSize: '12px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                <Moon size={13} color={goldCol} />
                {isStars
                  ? moonIsUp
                    ? routeFlow.radarStarsMoonUp
                    : nextRiseMin && nextRiseMin > 0
                      ? routeFlow.radarStarsNextRise(formatDurationMinutes(nextRiseMin))
                      : routeFlow.radarStarsMoonDown
                  : moonIsUp
                    ? v21.radarMoonLightLeft(formatDurationMinutes(moonlightRemainingMinutes!))
                    : v21.radarNoMoonNow}
              </span>
              <span style={{ color: goldCol, fontWeight: 700 }}>
                {moonIsUp &&
                (nightActivityId === 'mushing_snow' || nightActivityId === 'ski_touring') &&
                snowCoverEnabled
                  ? `${computeSnowAdjustedLightPct(currentIlluminationPercent, true, false)}% ❄`
                  : `${currentIlluminationPercent}%`}
              </span>
            </div>
          );
        })()}

        {/* Aviso si el GPS lleva ≥ 90 s sin actualizarse (ahorro de batería / pérdida de señal) */}
        {latestGps && clockNowMs - latestGps.tsUtcMs >= 90_000 && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 10px',
              borderRadius: '10px',
              background: isRed ? 'rgba(224,72,62,0.16)' : 'rgba(245,158,11,0.16)',
              border: isRed ? '1px solid rgba(224,72,62,0.52)' : '1px solid rgba(245,158,11,0.48)',
              color: isRed ? '#fca5a5' : '#fde68a',
              fontSize: '11.5px',
              fontWeight: 700,
            }}
          >
            <AlertTriangle size={14} />
            <span>{routeFlow.radarStaleGps(Math.max(1, Math.round((clockNowMs - latestGps.tsUtcMs) / 60_000)))}</span>
          </div>
        )}

        {/* Píldora específica del perfil activo: Trineos / Nieve (térmica canina) o Estrellas y Aurora (Kp/OVATION) */}
        {nightActivityId === 'mushing_snow' && (() => {
          const evNow = pickCurrentEvaluation(activeForecast, clockNowMs);
          if (!evNow) return null;
          const adv = evaluateCanineThermalAdvisory({
            tempC: evNow.weather.temperatureC,
            humidityPct: evNow.weather.relativeHumidityPercent,
            ambientWindMs: evNow.weather.windSpeedMs,
            gpsSpeedMs: latestGps?.speedMs,
            snowCover: snowCoverEnabled,
          });
          const chillStr = formatTemperature(adv.apparentChillC, settings.temperatureUnit);
          const msg =
            adv.kind === 'heat_ifss' || adv.kind === 'heat_f_hum'
              ? adv.level === 'danger'
                ? ap.canineHeatDanger(adv.heatIndexFPlusH)
                : ap.canineHeatCaution(adv.heatIndexFPlusH)
              : adv.kind === 'cold_extreme'
                ? ap.canineColdDanger(chillStr)
                : adv.kind === 'cold_ifss'
                  ? ap.canineColdCaution(chillStr)
                  : adv.kind === 'overflow_risk'
                    ? ap.canineOverflowCaution
                    : ap.canineOkLabel(chillStr);
          return (
            <div
              style={{
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                lineHeight: 1.32,
                border: isRed
                  ? '1px solid rgba(224,72,62,0.34)'
                  : adv.level === 'danger'
                    ? '1px solid rgba(248,113,113,0.5)'
                    : '1px solid rgba(125,211,252,0.3)',
                background: isRed
                  ? '#120204'
                  : adv.level === 'danger'
                    ? 'rgba(239,68,68,0.12)'
                    : 'rgba(56,189,248,0.08)',
                color: isRed ? '#e0645b' : adv.level === 'danger' ? '#fecaca' : '#bae6fd',
              }}
            >
              <div style={{ fontWeight: 700 }}>🐾 {msg}</div>
              <div style={{ opacity: 0.78, fontSize: '9.5px', marginTop: '2px' }}>{ap.canineVetDisclaimer}</div>
            </div>
          );
        })()}

        {nightActivityId === 'ski_touring' && (() => {
          const evNow = pickCurrentEvaluation(activeForecast, clockNowMs);
          const rgRadar = getRiskGaugeStrings(lang);
          const aval = computeAvalancheSlopeWarning(linkedRoute?.slopeSummary);
          const flatLight = evNow
            ? computeFlatLightSnowRisk({
                snowActive: snowCoverEnabled,
                visibilityM: evNow.weather.visibilityMeters,
                cloudsPct: evNow.weather.cloudsPercent,
                fogPercent: evNow.weather.fogPercent,
              })
            : 'none';
          const isDanger = aval.level === 'danger' || flatLight === 'danger';
          const hasActiveSnowRisk =
            aval.level !== 'none' ||
            flatLight !== 'none' ||
            (avalancheSnap?.dangerLevel ?? 0) >= 3;
          return (
            <div
              role={hasActiveSnowRisk ? 'alert' : 'note'}
              style={{
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                lineHeight: 1.32,
                border: isRed
                  ? '1px solid rgba(224,72,62,0.5)'
                  : isDanger
                    ? '1px solid rgba(248,113,113,0.55)'
                    : '1px solid rgba(125,211,252,0.34)',
                background: isRed
                  ? '#120204'
                  : isDanger
                    ? 'rgba(239,68,68,0.14)'
                    : 'rgba(56,189,248,0.08)',
                color: isRed ? '#fca5a5' : isDanger ? '#fecaca' : '#bae6fd',
              }}
            >
              {aval.level !== 'none' && (
                <div style={{ fontWeight: 800 }}>
                  ⚠ {rgRadar.factorDetail('avalanche_slope', aval.maxDeg)}
                </div>
              )}
              {flatLight !== 'none' && (
                <div style={{ fontWeight: 700, marginTop: aval.level !== 'none' ? '2px' : 0 }}>
                  🌫 {rgRadar.factorDetail('flat_light')}
                </div>
              )}
              {avalancheSnap?.status === 'active' && avalancheSnap.dangerLevel && (
                <div style={{ fontWeight: 800, marginTop: aval.level !== 'none' || flatLight !== 'none' ? '2px' : 0 }}>
                  🏔 {rgRadar.avalancheBulletinLabel}: {avalancheSnap.dangerLevel}/5 ({rgRadar.avalancheDangerNames[avalancheSnap.dangerLevel]})
                </div>
              )}
              <div style={{ opacity: 0.9, fontSize: '10px', marginTop: aval.level !== 'none' || flatLight !== 'none' || (avalancheSnap?.status === 'active' && avalancheSnap.dangerLevel) ? '2px' : 0 }}>
                ⛷ {ap.skiArvaNotice}
              </div>
            </div>
          );
        })()}

        {nightActivityId === 'marine_night' && (() => {
          const rgRadar = getRiskGaugeStrings(lang);
          return (
            <div
              role="note"
              style={{
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                lineHeight: 1.32,
                border: isRed
                  ? '1px solid rgba(224,72,62,0.5)'
                  : '1px solid rgba(103,232,249,0.36)',
                background: isRed ? '#120204' : 'rgba(6,182,212,0.09)',
                color: isRed ? '#fca5a5' : '#cffafe',
              }}
            >
              <div style={{ fontWeight: 700 }}>⛵ {rgRadar.marineRadarNotice}</div>
              <div style={{ opacity: 0.88, fontSize: '10px', marginTop: '2px' }}>
                {ap.marineSafetyNotice}
              </div>
            </div>
          );
        })()}

        {nightActivityId === 'trail_running' && (() => {
          const evNow = pickCurrentEvaluation(activeForecast, clockNowMs);
          if (!evNow) return null;
          const runAdv = evaluateTrailRunningAdvisory({
            tempC: evNow.weather.temperatureC,
            humidityPct: evNow.weather.relativeHumidityPercent,
            precipMm: evNow.weather.precipitationMm,
          });
          if (runAdv.kind === 'ok') return null;
          return (
            <div
              role="alert"
              style={{
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 700,
                border: isRed
                  ? '1px solid rgba(224,72,62,0.5)'
                  : runAdv.level === 'danger'
                    ? '1px solid rgba(248,113,113,0.5)'
                    : '1px solid rgba(251,191,36,0.45)',
                background: isRed
                  ? '#120204'
                  : runAdv.level === 'danger'
                    ? 'rgba(239,68,68,0.14)'
                    : 'rgba(245,158,11,0.12)',
                color: isRed ? '#fca5a5' : runAdv.level === 'danger' ? '#fecaca' : '#fde68a',
              }}
            >
              {runAdv.kind === 'ice_risk' ? `🧊 ${ap.runningIceWarn}` : `💧 ${ap.runningSlipWarn}`}
            </div>
          );
        })()}

        {/* Alertas críticas / nota de autor de la ruta .gpx cargada durante la actividad en vivo */}
        {linkedRoute && (linkedRoute.nightProfile || linkedRoute.slopeSummary) && activeForecast && (
          <NightAdvisoryStrip
            profile={linkedRoute.nightProfile}
            slopeSummary={linkedRoute.slopeSummary}
            targetActivity={nightActivityId}
            intensity={nightIntensity}
            experience={nightExperience}
            criticalOnly
            forecast={buildWorstCaseWindowForecast(
              activeForecast.evaluations,
              clockNowMs,
              clockNowMs + 3 * 3_600_000,
              currentIlluminationPercent,
            )}
          />
        )}

        {nightActivityId === 'stars_aurora' && (() => {
          const evNow = pickCurrentEvaluation(activeForecast, clockNowMs);
          const score = computeDarkSkyAuroraScore({
            moonIlluminationPct: currentIlluminationPercent,
            moonAltitudeDeg: evNow?.moon.position.altitudeDeg ?? -10,
            sunAltitudeDeg: evNow?.moon.sunAltitudeDeg ?? -20,
            cloudsPct: evNow?.weather.cloudsPercent ?? 20,
            kpIndex: auroraSnap?.kpIndex,
            auroraProbPct: auroraSnap?.auroraProbPct,
          });
          return (
            <div
              style={{
                padding: '6px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 700,
                border: isRed ? '1px solid rgba(224,72,62,0.34)' : '1px solid rgba(74,222,128,0.35)',
                background: isRed ? '#120204' : 'rgba(34,197,94,0.1)',
                color: isRed ? '#e0645b' : '#86efac',
              }}
            >
              ✨{' '}
              {auroraSnap?.source === 'noaa_swpc'
                ? ap.auroraPillLabel(score, auroraSnap.kpIndex, auroraSnap.auroraProbPct)
                : ap.auroraOfflineLabel(score)}
            </div>
          );
        })()}

        {/* Recordatorio contextual al iniciar (prueba diurna >2h o cautela nocturna) */}
        {startNoticeKind && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 10px',
              borderRadius: '12px',
              background: isRed ? '#120204' : 'rgba(247, 210, 106, 0.1)',
              border: isRed
                ? '1px solid rgba(224, 72, 62, 0.36)'
                : '1px solid rgba(247, 210, 106, 0.32)',
              fontSize: '11.5px',
              lineHeight: 1.38,
            }}
          >
            <span style={{ flex: 1 }}>
              {startNoticeKind === 'night_caution'
                ? `🌙 ${v21.startNoticeNightCaution}`
                : startNoticeKind === 'day_trial'
                  ? `☀️ ${v21.startNoticeDayTrial}`
                  : `💡 ${v21.startNoticeDayDiscover}`}
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
              {startNoticeKind === 'day_discover' && (
                <button
                  type="button"
                  onClick={() => {
                    dismissStartNotice();
                    minimizeRadarToApp();
                    setActiveTab('settings');
                  }}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '9999px',
                    border: 'none',
                    background: goldCol,
                    color: isRed ? '#0b0102' : '#081229',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {v21.openSettingsShort}
                </button>
              )}
              <button
                type="button"
                onClick={dismissStartNotice}
                aria-label="Cerrar"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '9999px',
                  border: 'none',
                  background: isRed ? '#1e0407' : 'rgba(255,255,255,0.1)',
                  color: 'inherit',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Aviso de cuenta atrás al despejarse el peligro si se abrió desde otra app */}
        {autoReturnSec !== null && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 11px',
              borderRadius: '12px',
              background: isRed ? 'rgba(224,72,62,0.16)' : 'rgba(34,197,94,0.14)',
              border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(34,197,94,0.38)',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            <span>{v21.radarReturningToApp(autoReturnSec)}</span>
            <button
              type="button"
              onClick={() => {
                setStayCancelled(true);
                setAutoReturnSec(null);
              }}
              style={{
                padding: '4px 10px',
                borderRadius: '9999px',
                border: 'none',
                background: goldCol,
                color: isRed ? '#0b0102' : '#081229',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {v21.radarStayHereBtn}
            </button>
          </div>
        )}

        {/* Panel compacto de seguimiento .gpx offline (progreso, desvío, perfil invertido y > 500 m Maps) */}
        {activeGpxTrack && (
          <div
            style={{
              padding: '9px 11px',
              borderRadius: '13px',
              background: isRed ? '#140305' : 'rgba(15, 28, 56, 0.88)',
              border: gpxEvaluation?.offTrack
                ? isRed
                  ? '1px solid #e0483e'
                  : '1px solid #f59e0b'
                : isRed
                  ? '1px solid rgba(224,72,62,0.42)'
                  : '1px solid rgba(56,189,248,0.42)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ minWidth: 0 }}>
                <div
                  className="mw-display"
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: isRed ? '#fca5a5' : '#f8fafc',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeGpxTrack.name}
                  {activeGpxTrack.reversed && (
                    <span style={{ marginLeft: '6px', fontSize: '10px', color: goldCol }}>
                      · {routeFlow.radarReversedBadge}
                    </span>
                  )}
                </div>
                {gpxEvaluation && (
                  <div
                    className="mw-tabular"
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: gpxEvaluation.offTrack
                        ? isRed
                          ? '#e0645b'
                          : '#fbbf24'
                        : isRed
                          ? '#e0645b'
                          : '#7dd3fc',
                      marginTop: '1px',
                    }}
                  >
                    {gpxEvaluation.routePhase === 'returning_home'
                      ? routeFlow.radarReturningGpxPaused
                      : gpxEvaluation.routePhase === 'approaching_start'
                        ? routeFlow.radarApproachingStart(formatMetersShort(gpxEvaluation.distanceToStartM))
                        : gpxEvaluation.routePhase === 'near_finish'
                          ? routeFlow.radarNearFinish(gpxEvaluation.distanceToEndM)
                          : gpxEvaluation.offTrack
                            ? routeFlow.radarOffTrack(gpxEvaluation.distanceToTrackM)
                            : routeFlow.radarOnTrack(
                                gpxEvaluation.progressPercent,
                                gpxEvaluation.remainingKm.toFixed(1),
                              )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  toggleGpxTrackDirection(false);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                  borderRadius: '9999px',
                  border: isRed ? '1px solid rgba(224,72,62,0.42)' : '1px solid rgba(255,255,255,0.2)',
                  background: isRed ? 'rgba(224,72,62,0.14)' : 'rgba(255,255,255,0.08)',
                  color: goldCol,
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <ArrowLeftRight size={11} />
                <span>{routeFlow.radarReverseBtn}</span>
              </button>
            </div>

            {/* Aviso no destructivo si el motor detecta sentido inverso (nunca invierte a ciegas) */}
            {gpxEvaluation?.suggestReverse && (
              <div
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '6px 9px',
                  borderRadius: '9px',
                  background: isRed ? 'rgba(224,72,62,0.18)' : 'rgba(247,210,106,0.14)',
                  border: isRed ? '1px solid rgba(224,72,62,0.58)' : '1px solid rgba(247,210,106,0.5)',
                  fontSize: '10.5px',
                  lineHeight: 1.25,
                }}
              >
                <span style={{ color: isRed ? '#fca5a5' : '#fef3c7', fontWeight: 600, flex: 1 }}>
                  {gpxEvaluation.suggestReverseReason === 'near_end'
                    ? routeFlow.reverseSuggestNearEnd
                    : routeFlow.reverseSuggestBackward}
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      toggleGpxTrackDirection(true);
                    }}
                    style={{
                      padding: '6px 11px',
                      borderRadius: '9999px',
                      border: 'none',
                      background: goldCol,
                      color: isRed ? '#0b0102' : '#081229',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {routeFlow.reverseSuggestSwitchBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      dismissReverseSuggestion();
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '9999px',
                      border: isRed ? '1px solid rgba(224,72,62,0.4)' : '1px solid rgba(255,255,255,0.2)',
                      background: 'transparent',
                      color: 'inherit',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {routeFlow.reverseSuggestIgnoreBtn}
                  </button>
                </div>
              </div>
            )}

            {/* Aviso de giro brusco próximo (≥ 70° entre 20 y 75 m adelante) */}
            {gpxEvaluation?.upcomingTurn && (
              <div
                className="mw-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  alignSelf: 'flex-start',
                  padding: '4px 9px',
                  borderRadius: '9999px',
                  background: isRed ? 'rgba(224,72,62,0.16)' : 'rgba(56,189,248,0.15)',
                  border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(56,189,248,0.4)',
                  color: isRed ? '#fca5a5' : '#bae6fd',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                <span>{gpxEvaluation.upcomingTurn.direction === 'left' ? '↰' : '↱'}</span>
                <span>
                  {gpxEvaluation.upcomingTurn.direction === 'left'
                    ? routeFlow.radarSharpTurnLeft(
                        gpxEvaluation.upcomingTurn.angleDeg,
                        gpxEvaluation.upcomingTurn.distanceM,
                      )
                    : routeFlow.radarSharpTurnRight(
                        gpxEvaluation.upcomingTurn.angleDeg,
                        gpxEvaluation.upcomingTurn.distanceM,
                      )}
                </span>
              </div>
            )}

            {/* Mini perfil altimétrico con punto de posición actual (invertido automáticamente si sentido inverso) */}
            {gpxEvaluation && gpxEvaluation.profileSampled.length >= 2 && (() => {
              const prof = gpxEvaluation.profileSampled;
              const minE = Math.min(...prof);
              const maxE = Math.max(...prof);
              const span = Math.max(10, maxE - minE);
              const W = 280;
              const H = 30;
              const pts = prof
                .map((e, i) => {
                  const x = (i / (prof.length - 1)) * W;
                  const y = H - 3 - ((e - minE) / span) * (H - 7);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              const dotIdx = Math.min(
                prof.length - 1,
                Math.round((gpxEvaluation.progressPercent / 100) * (prof.length - 1)),
              );
              const dotX = (dotIdx / (prof.length - 1)) * W;
              const dotY = H - 3 - ((prof[dotIdx] - minE) / span) * (H - 7);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: '30px', display: 'block' }} aria-hidden="true">
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={isRed ? '#e0483e' : '#38bdf8'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r="4"
                      fill={gpxEvaluation.offTrack ? (isRed ? '#e0483e' : '#fbbf24') : goldCol}
                      stroke={isRed ? '#000000' : '#081229'}
                      strokeWidth="1.5"
                    />
                  </svg>
                  {activeGpxTrack.reversed && (
                    <div
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        color: goldCol,
                        textAlign: 'right',
                        opacity: 0.9,
                      }}
                    >
                      {routeFlow.radarReversedProfileHint}
                    </div>
                  )}
                </div>
              );
            })()}

            {gpxEvaluation?.farFromStart && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '10.5px', color: isRed ? '#e0483e' : '#fbbf24', fontWeight: 600 }}>
                  {routeFlow.radarStartFarHint(
                    formatMetersShort(gpxEvaluation.distanceToStartM),
                    isIosPlatform ? 'Apple Maps' : 'Google Maps',
                  )}
                </span>
                <a
                  href={buildExternalDirectionsUrl(
                    gpxEvaluation.startPoint.lat,
                    gpxEvaluation.startPoint.lon,
                    isIosPlatform ? 'ios' : 'android',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    background: isRed ? '#7f1d1d' : 'rgba(247,210,106,0.18)',
                    border: `1px solid ${goldCol}`,
                    color: goldCol,
                    fontSize: '10px',
                    fontWeight: 800,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <ExternalLink size={10} />
                  <span>{routeFlow.radarOpenMapsBtn}</span>
                </a>
              </div>
            )}
          </div>
        )}

        {/* GRAN RADAR CIRCULAR (alternable con vista Ruta 2D cuando hay .gpx cargado) */}
        <div
          style={{
            flex: 1,
            minHeight: '264px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {(activeGpxTrack || latestGps || breadcrumbs.length > 0 || hazards.length > 0) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <div
                role="tablist"
                style={{
                  display: 'inline-flex',
                  padding: '2px',
                  borderRadius: '9999px',
                  background: isRed ? '#140305' : 'rgba(255,255,255,0.08)',
                  border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(255,255,255,0.14)',
                }}
              >
                {(['radar', '2d'] as const).map((m) => {
                  const selected = radarViewMode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        triggerSubtleHaptic();
                        setRadarViewMode(m);
                      }}
                      style={{
                        padding: '6px 13px',
                        borderRadius: '9999px',
                        border: 'none',
                        background: selected ? (isRed ? 'rgba(224,72,62,0.28)' : 'rgba(247,210,106,0.22)') : 'transparent',
                        color: selected ? goldCol : isRed ? '#a84740' : '#94a3b8',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {m === 'radar' ? routeFlow.radarViewModeRadar : routeFlow.radarViewMode2D}
                    </button>
                  );
                })}
              </div>

              {radarViewMode === '2d' && (
                <div style={{ display: 'inline-flex', gap: '4px' }}>
                  {([250, 600, 'fit'] as const).map((z) => {
                    const selected = radar2DZoom === z;
                    return (
                      <button
                        key={String(z)}
                        type="button"
                        onClick={() => {
                          triggerSubtleHaptic();
                          setRadar2DZoom(z);
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '9999px',
                          border: selected
                            ? `1px solid ${goldCol}`
                            : isRed
                              ? '1px solid rgba(224,72,62,0.3)'
                              : '1px solid rgba(255,255,255,0.14)',
                          background: selected ? (isRed ? 'rgba(224,72,62,0.2)' : 'rgba(56,189,248,0.18)') : 'transparent',
                          color: selected ? goldCol : isRed ? '#a84740' : '#cbd5e1',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {z === 'fit' ? routeFlow.radar2DZoomFit : `${z} m`}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(() => {
            const canShow2D = Boolean(
              activeGpxTrack || latestGps || breadcrumbs.length > 0 || hazards.length > 0,
            );
            const show2D = canShow2D && radarViewMode === '2d';
            const isPreview2D = show2D && !latestGps && Boolean(activeGpxTrack);
            const fallbackCenter = isPreview2D && activeGpxTrack
              ? computeTrackCenter(activeGpxTrack.points)
              : null;
            const centerLat = latestGps?.lat ?? fallbackCenter?.lat ?? breadcrumbs[0]?.lat ?? null;
            const centerLon = latestGps?.lon ?? fallbackCenter?.lon ?? breadcrumbs[0]?.lon ?? null;
            const activeHazardIds = [
              ...(primaryAlert ? [primaryAlert.id] : []),
              ...secondaryAlerts.map((a) => a.id),
            ];
            const route2D =
              show2D && centerLat !== null && centerLon !== null
                ? buildRadar2DGeometry({
                    points: activeGpxTrack?.points ?? [],
                    reversed: activeGpxTrack?.reversed ?? false,
                    progressM: gpxEvaluation?.progressM ?? 0,
                    userLat: centerLat,
                    userLon: centerLon,
                    headingDeg: isPreview2D ? 0 : headingDeg,
                    zoom: isPreview2D ? 'fit' : radar2DZoom,
                    breadcrumbs,
                    returningHome,
                    returnTargetIndex: returnGuidance?.targetIndex ?? null,
                    hazards,
                    activeHazardIds,
                    canopyPoints,
                    cx: 130,
                    cy: 130,
                    radiusPx: 108,
                  })
                : null;
            return (
              <>
          <div
            style={{
              position: 'relative',
              width: '256px',
              height: '256px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="256" height="256" viewBox="0 0 260 260" aria-hidden="true">
              {route2D && (
                <defs>
                  <clipPath id="mw-radar-2d-clip">
                    <circle cx="130" cy="130" r="113" />
                  </clipPath>
                </defs>
              )}
              <circle
                cx="130"
                cy="130"
                r="116"
                fill={route2D ? innerFill : 'none'}
                stroke={ringStroke}
                strokeWidth="1.5"
              />
              <circle
                cx="130"
                cy="130"
                r="95"
                fill="none"
                stroke={ringStroke}
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              {route2D && (
                <circle
                  cx="130"
                  cy="130"
                  r="58"
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="0.8"
                  strokeDasharray="2 4"
                />
              )}

              {/* Vista Ruta 2D: bosque + peligros reales + track recorrido + por delante + migas propias */}
              {route2D && (
                <g clipPath="url(#mw-radar-2d-clip)">
                  {/* Puntos de bosque denso (anticipan tramos sin luz lunar) */}
                  {route2D.forestDots.map((dot, idx) => (
                    <circle
                      key={`f-${idx}`}
                      cx={dot.x.toFixed(1)}
                      cy={dot.y.toFixed(1)}
                      r="11"
                      fill={isRed ? 'rgba(185,56,48,0.16)' : 'rgba(34,197,94,0.14)'}
                    />
                  ))}
                  {/* Líneas reales de peligros cartografiados (escala exacta) */}
                  {route2D.hazardLines.map((h) => {
                    const stroke =
                      h.kind === 'cliff'
                        ? isRed
                          ? h.isActive ? '#ff5b50' : 'rgba(224,72,62,0.75)'
                          : h.isActive ? '#ef4444' : 'rgba(248,113,113,0.72)'
                        : h.kind === 'rail'
                          ? isRed
                            ? 'rgba(210,90,50,0.72)'
                            : 'rgba(249,115,22,0.78)'
                          : h.kind === 'road'
                            ? isRed
                              ? 'rgba(190,85,55,0.62)'
                              : 'rgba(251,191,36,0.62)'
                            : isRed
                              ? 'rgba(160,65,65,0.52)'
                              : 'rgba(56,189,248,0.45)';
                    return (
                      <polyline
                        key={h.id}
                        points={h.points}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={h.isActive ? '3.5' : h.kind === 'cliff' ? '2.4' : '1.8'}
                        strokeDasharray={h.kind === 'cliff' ? '5 3' : h.kind === 'rail' ? '2 3' : undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}
                  {route2D.walkedPoints && (
                    <polyline
                      points={route2D.walkedPoints}
                      fill="none"
                      stroke={isRed ? 'rgba(224,72,62,0.42)' : 'rgba(148,163,184,0.6)'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {route2D.aheadPoints && (
                    <polyline
                      points={route2D.aheadPoints}
                      fill="none"
                      stroke={isRed ? '#e0483e' : '#38bdf8'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {route2D.breadcrumbReturnDonePoints && (
                    <polyline
                      points={route2D.breadcrumbReturnDonePoints}
                      fill="none"
                      stroke={isRed ? 'rgba(255,107,107,0.34)' : 'rgba(148,163,184,0.45)'}
                      strokeWidth="1.8"
                      strokeDasharray="2 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {route2D.breadcrumbReturnAheadPoints && (
                    <polyline
                      points={route2D.breadcrumbReturnAheadPoints}
                      fill="none"
                      stroke={isRed ? '#f05a50' : '#34d399'}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {route2D.returnChevrons.map((ch, idx) => (
                    <g
                      key={`ret-ch-${idx}`}
                      transform={`translate(${ch.x.toFixed(1)},${ch.y.toFixed(1)}) rotate(${ch.angleDeg.toFixed(1)})`}
                    >
                      <polyline
                        points="-4,-3.5 2,0 -4,3.5"
                        fill="none"
                        stroke={isRed ? '#000000' : '#052e16'}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="-4,-3.5 2,0 -4,3.5"
                        fill="none"
                        stroke={isRed ? '#fecaca' : '#ecfdf5'}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  ))}
                  {route2D.breadcrumbPoints && (
                    <polyline
                      points={route2D.breadcrumbPoints}
                      fill="none"
                      stroke={isRed ? 'rgba(255,107,107,0.75)' : 'rgba(247,210,106,0.78)'}
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {route2D.startMarker && (
                    <circle
                      cx={route2D.startMarker.x}
                      cy={route2D.startMarker.y}
                      r="4.5"
                      fill={isRed ? '#7f1d1d' : '#22c55e'}
                      stroke={isRed ? '#fca5a5' : '#052e16'}
                      strokeWidth="1.2"
                    />
                  )}
                  {route2D.endMarker && (
                    <circle
                      cx={route2D.endMarker.x}
                      cy={route2D.endMarker.y}
                      r="4.5"
                      fill={isRed ? '#e0483e' : '#f59e0b'}
                      stroke={isRed ? '#000000' : '#451a03'}
                      strokeWidth="1.2"
                    />
                  )}
                  {/* Posición del usuario en el centro (solo con fix GPS real) */}
                  {!isPreview2D && (
                    <polygon
                      points="130,121 124,136 130,132 136,136"
                      fill={goldCol}
                      stroke={isRed ? '#000000' : '#081229'}
                      strokeWidth="1"
                    />
                  )}
                </g>
              )}

              {/* Capas secundarias (ej. bosque mientras hay cortado) */}
              {secondaryAlerts.map((sec) => {
                const secRel = (sec.bearingDeg - headingDeg + 360) % 360;
                const secCol =
                  sec.severity === 'danger'
                    ? isRed
                      ? '#e0483e'
                      : '#ef4444'
                    : isRed
                      ? '#b9482e'
                      : '#f59e0b';
                return (
                  <path
                    key={sec.id}
                    d={describeWedgePath(130, 130, 84, 113, secRel, sec.wedgeSpanDeg)}
                    fill={secCol}
                    fillOpacity="0.32"
                    stroke={secCol}
                    strokeWidth="1.2"
                  />
                );
              })}

              {/* Quesito principal orientado */}
              {primaryAlert && (
                <path
                  d={describeWedgePath(
                    130,
                    130,
                    route2D ? 92 : 74,
                    116,
                    primaryRelBearing,
                    primaryAlert.wedgeSpanDeg,
                  )}
                  fill={primaryCol}
                  fillOpacity="0.52"
                  stroke={primaryCol}
                  strokeWidth="2"
                />
              )}

              {/* Quesito guía de ruta .gpx cuando no estamos regresando sobre las migas propias */}
              {activeGpxTrack && gpxEvaluation && !returningHome && (
                <path
                  d={describeWedgePath(
                    130,
                    130,
                    97,
                    116,
                    (gpxEvaluation.bearingToGuideDeg - headingDeg + 360) % 360,
                    22,
                  )}
                  fill={gpxEvaluation.offTrack ? (isRed ? '#c95a32' : '#f59e0b') : isRed ? '#e0483e' : '#38bdf8'}
                  fillOpacity="0.65"
                  stroke={gpxEvaluation.offTrack ? (isRed ? '#e0645b' : '#fbbf24') : isRed ? '#fca5a5' : '#e0f2fe'}
                  strokeWidth="1.5"
                />
              )}

              {/* Centro del radar (solo en modo Radar clásico, o como velo sutil cuando hay alerta sobre 2D) */}
              {!route2D && (
                <circle
                  cx="130"
                  cy="130"
                  r="73"
                  fill={innerFill}
                  stroke={primaryCol}
                  strokeOpacity="0.72"
                  strokeWidth="1.8"
                />
              )}

              {/* Triángulo fijo arriba: tu frente */}
              <polygon points="130,9 124,20 136,20" fill={goldCol} />

              {/* Flecha verde de regreso (migas de pan) */}
              {returnGuidance && !returnGuidance.arrivedAtStart && (() => {
                const backRel = (returnGuidance.bearingDeg - headingDeg + 360) % 360;
                const tip = polarToCartesian(130, 130, 123, backRel);
                const left = polarToCartesian(130, 130, 108, backRel - 9);
                const right = polarToCartesian(130, 130, 108, backRel + 9);
                return (
                  <polygon
                    points={`${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${left.x.toFixed(1)},${left.y.toFixed(1)} ${right.x.toFixed(1)},${right.y.toFixed(1)}`}
                    fill={isRed ? '#ff6b6b' : '#4ade80'}
                  />
                );
              })()}

              {/* Marcas cardinales */}
              {cardinals.map((c) => {
                const pos = polarToCartesian(130, 130, 124, (c.deg - headingDeg + 360) % 360);
                const col = c.lbl === 'N' ? goldCol : isRed ? '#8f302b' : '#64748b';
                return (
                  <text
                    key={c.lbl}
                    x={pos.x.toFixed(1)}
                    y={(pos.y + 4).toFixed(1)}
                    textAnchor="middle"
                    fill={col}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {c.lbl}
                  </text>
                );
              })}
            </svg>

            {/* Mensaje central: en modo 2D solo se superpone si hay GPS débil o alerta crítica de peligro */}
            {(!route2D || evaluation?.gpsWeak || primaryAlert) && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '0 44px',
                pointerEvents: 'none',
                ...(route2D
                  ? {
                      background: isRed ? 'rgba(0,0,0,0.68)' : 'rgba(5,10,24,0.72)',
                      borderRadius: '9999px',
                      margin: '38px',
                      padding: '0 14px',
                    }
                  : {}),
              }}
            >
              {evaluation?.gpsWeak ? (
                <>
                  <AlertTriangle size={20} color={goldCol} />
                  <div style={{ fontSize: '12px', fontWeight: 700, marginTop: '5px', lineHeight: 1.3 }}>
                    {v21.radarGpsWeak(evaluation.gpsAccuracyM)}
                  </div>
                </>
              ) : primaryAlert ? (
                <>
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 800,
                      letterSpacing: '0.09em',
                      color:
                        primaryAlert.severity === 'danger'
                          ? isRed
                            ? '#d6534b'
                            : '#fca5a5'
                          : isRed
                            ? '#c95a32'
                            : '#fbbf24',
                    }}
                  >
                    {v21.hazardTypeBadge(primaryAlert.severity === 'danger')}
                  </span>
                  <div
                    className="mw-display"
                    style={{ fontSize: '14.5px', fontWeight: 800, lineHeight: 1.15, marginTop: '3px' }}
                  >
                    {v21.hazardLabel(primaryAlert.kind)}
                  </div>
                  <div
                    className="mw-tabular"
                    style={{ fontSize: '12.5px', fontWeight: 800, color: goldCol, marginTop: '3px' }}
                  >
                    ~{primaryAlert.distanceM} m (±{primaryAlert.gpsAccuracyM} m)
                    {(() => {
                      const spd = latestGps?.speedMs ?? 0;
                      const isFastProfile =
                        nightActivityId === 'mushing_snow' ||
                        nightActivityId === 'ski_touring' ||
                        nightActivityId === 'trail_running';
                      const fallbackSpd =
                        nightActivityId === 'mushing_snow'
                          ? 5.0
                          : nightActivityId === 'ski_touring'
                            ? 4.5
                            : nightActivityId === 'trail_running'
                              ? 3.0
                              : 0;
                      const effSpd = spd >= 1.2 ? spd : isFastProfile ? fallbackSpd : 0;
                      const showEta =
                        (isFastProfile || spd >= 2.2) &&
                        effSpd >= 1.2 &&
                        primaryAlert.distanceM <= 250;
                      if (!showEta) return null;
                      const conservativeDistM = Math.max(
                        0,
                        primaryAlert.distanceM - Math.min(primaryAlert.distanceM * 0.75, primaryAlert.gpsAccuracyM),
                      );
                      const sec = Math.max(1, Math.round(conservativeDistM / effSpd));
                      return ` · ~${sec} s`;
                    })()}
                  </div>
                  <div
                    style={{
                      fontSize: '9px',
                      lineHeight: 1.2,
                      color: isRed ? '#9b3a34' : '#94a3b8',
                      marginTop: '3px',
                    }}
                  >
                    {v21.radarDynamicThreshold(baseForPrimary)}
                  </div>
                </>
              ) : (
                <>
                  <Compass size={22} color={goldCol} />
                  <div
                    className="mw-display"
                    style={{ fontSize: '13px', fontWeight: 800, marginTop: '5px', lineHeight: 1.2 }}
                  >
                    {returnGuidance?.arrivedAtStart ? v21.arrivedStartMsg : v21.radarClearZone}
                  </div>
                  <div
                    className="mw-tabular"
                    style={{ fontSize: '11.5px', color: isRed ? '#9b3a34' : '#94a3b8', marginTop: '4px' }}
                  >
                    {returnGuidance
                      ? `${formatMetersShort(returnGuidance.remainingPathM)} · ${v21.returnActiveBtn}`
                      : latestGps
                        ? `GPS ±${Math.round(latestGps.accuracyM)} m`
                        : v21.radarClearSub}
                  </div>
                </>
              )}
            </div>
            )}
          </div>

          {route2D && (
            <div
              className="mw-tabular"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontSize: '10px',
                color: isRed ? '#c9625b' : '#94a3b8',
              }}
            >
              {isPreview2D ? (
                <span style={{ color: goldCol, fontWeight: 600 }}>{routeFlow.radarWaitingGpsPreview}</span>
              ) : (
                <>
                  {activeGpxTrack && (
                    <>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: 10, height: 2.5, borderRadius: 2, background: isRed ? 'rgba(224,72,62,0.42)' : 'rgba(148,163,184,0.6)', display: 'inline-block' }} />
                        {routeFlow.radar2DLegendDone}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ width: 10, height: 2.5, borderRadius: 2, background: isRed ? '#e0483e' : '#38bdf8', display: 'inline-block' }} />
                        {routeFlow.radar2DLegendAhead}
                      </span>
                    </>
                  )}
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: 10, height: 0, borderTop: `2px dashed ${isRed ? 'rgba(255,107,107,0.75)' : 'rgba(247,210,106,0.78)'}`, display: 'inline-block' }} />
                    {routeFlow.radar2DLegendMine}
                  </span>
                  {route2D.hasHazardsInView && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: 10, height: 0, borderTop: `2.5px dashed ${isRed ? '#e0483e' : '#ef4444'}`, display: 'inline-block' }} />
                      {routeFlow.radar2DLegendHazard}
                    </span>
                  )}
                  {route2D.hasForestInView && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: 7, height: 7, borderRadius: 99, background: isRed ? 'rgba(185,56,48,0.45)' : 'rgba(34,197,94,0.45)', display: 'inline-block' }} />
                      {routeFlow.radar2DLegendForest}
                    </span>
                  )}
                  <span>· {formatMetersShort(route2D.effectiveRadiusM)}</span>
                </>
              )}
            </div>
          )}
              </>
            );
          })()}

          {/* Avisos discretos informativos (auto-regreso, radar apagado, sombra de bosque, calibración brújula) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'center', width: '100%' }}>
            {suggestAutoReturn && !returningHome && !activeGpxTrack && (
              <div
                role="status"
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                  padding: '8px 11px',
                  borderRadius: '12px',
                  background: isRed ? 'rgba(224,72,62,0.18)' : 'rgba(16,185,129,0.16)',
                  border: isRed ? '1px solid rgba(224,72,62,0.52)' : '1px solid rgba(52,211,153,0.48)',
                  color: isRed ? '#fca5a5' : '#a7f3d0',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                <span style={{ flex: '1 1 160px', lineHeight: 1.3 }}>{routeFlow.autoReturnSuggest}</span>
                <div style={{ display: 'inline-flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      toggleReturningHome();
                    }}
                    style={{
                      minHeight: '32px',
                      padding: '4px 11px',
                      borderRadius: '9999px',
                      border: 'none',
                      background: isRed ? '#e0483e' : '#34d399',
                      color: isRed ? '#0a0102' : '#052e16',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {routeFlow.autoReturnActivateBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      dismissAutoReturn();
                    }}
                    style={{
                      minHeight: '32px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(255,255,255,0.22)',
                      background: 'transparent',
                      color: isRed ? '#fca5a5' : '#e2e8f0',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {routeFlow.autoReturnDismissBtn}
                  </button>
                </div>
              </div>
            )}

            {!settings.activitySupportRadarEnabled && (
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  minimizeRadarToApp();
                  setActiveTab('settings');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: isRed ? '1px solid rgba(224,72,62,0.34)' : '1px solid rgba(148,163,184,0.32)',
                  background: isRed ? 'rgba(224,72,62,0.08)' : 'rgba(15,23,42,0.55)',
                  color: isRed ? '#e07a73' : '#94a3b8',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span>{routeFlow.radarDisabledHint}</span>
                <span style={{ textDecoration: 'underline', color: goldCol }}>{v21.openSettingsShort}</span>
              </button>
            )}

            {canopyInfo && canopyInfo.inOrNearForest && canopyInfo.estimatedShadowMeters > 0 && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 11px',
                  borderRadius: '9999px',
                  background: isRed ? 'rgba(224,72,62,0.12)' : 'rgba(245,158,11,0.14)',
                  border: isRed ? '1px solid rgba(224,72,62,0.34)' : '1px solid rgba(245,158,11,0.35)',
                  color: isRed ? '#e0645b' : '#fbbf24',
                  fontSize: '11.5px',
                  fontWeight: 600,
                }}
              >
                <Trees size={13} />
                <span>{v21.radarForestInfo(canopyInfo.estimatedShadowMeters)}</span>
              </div>
            )}

            {/* Fase 2: Riesgo de agua bajo hielo (overflow) -1..+1.5 °C cerca de cauce */}
            {(() => {
              if (!latestGps || hazards.length === 0) return null;
              const evNow = pickCurrentEvaluation(activeForecast, clockNowMs);
              const overflowHit = evaluateOverflowWaterRisk({
                gps: latestGps,
                hazards,
                tempC: evNow?.weather.temperatureC,
              });
              if (!overflowHit) return null;
              return (
                <div
                  role="alert"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 11px',
                    borderRadius: '9999px',
                    background: isRed ? 'rgba(224,72,62,0.22)' : 'rgba(239,68,68,0.18)',
                    border: isRed ? '1px solid rgba(224,72,62,0.55)' : '1px solid rgba(248,113,113,0.48)',
                    color: isRed ? '#fca5a5' : '#fecaca',
                    fontSize: '11.5px',
                    fontWeight: 700,
                  }}
                >
                  <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                  <span>{p2.overflowWaterWarn(overflowHit.distanceM)}</span>
                </div>
              );
            })()}

            {/* Fase 2: Bosque bloqueando horizonte NORTE para Estrellas y Aurora */}
            {(() => {
              if (nightActivityId !== 'stars_aurora' || !latestGps || canopyPoints.length === 0) return null;
              const northHit = evaluateNorthHorizonForestBlock(latestGps, canopyPoints);
              if (!northHit) return null;
              return (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 11px',
                    borderRadius: '9999px',
                    background: isRed ? 'rgba(224,72,62,0.12)' : 'rgba(99,102,241,0.18)',
                    border: isRed ? '1px solid rgba(224,72,62,0.34)' : '1px solid rgba(129,140,248,0.42)',
                    color: isRed ? '#e07a73' : '#c7d2fe',
                    fontSize: '11.5px',
                    fontWeight: 600,
                  }}
                >
                  <Trees size={13} style={{ flexShrink: 0 }} />
                  <span>{p2.northForestWarn(northHit.distanceM)}</span>
                </div>
              );
            })()}

            {/* Fase 2: Sugerir Rojo OLED al iniciar Estrellas y Aurora */}
            {nightActivityId === 'stars_aurora' && !nightVision && !starsRedDismissed && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '5px 10px',
                  borderRadius: '9999px',
                  background: 'rgba(127,29,29,0.28)',
                  border: '1px solid rgba(248,113,113,0.45)',
                  color: '#fecaca',
                  fontSize: '11.5px',
                  fontWeight: 600,
                }}
              >
                <span>{p2.starsRedSuggest}</span>
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    setNightVision(true);
                  }}
                  style={{
                    padding: '2px 9px',
                    borderRadius: '9999px',
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {p2.starsRedEnableBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setStarsRedDismissed(true)}
                  aria-label={routeFlow.cancelBtn}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#fca5a5',
                    fontSize: '12px',
                    cursor: 'pointer',
                    padding: '0 2px',
                  }}
                >
                  ×
                </button>
              </div>
            )}

            {/* Fase 2: Batería baja con copia preventiva .gpx */}
            {lowBatterySaved && typeof battery.levelPct === 'number' && battery.levelPct <= 25 && (
              <div
                role="alert"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 11px',
                  borderRadius: '9999px',
                  background: isRed ? 'rgba(224,72,62,0.2)' : 'rgba(245,158,11,0.18)',
                  border: isRed ? '1px solid rgba(224,72,62,0.52)' : '1px solid rgba(251,191,36,0.45)',
                  color: isRed ? '#fca5a5' : '#fde68a',
                  fontSize: '11.5px',
                  fontWeight: 700,
                }}
              >
                <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                <span>{p2.lowBatteryWarn(battery.levelPct)}</span>
              </div>
            )}

            {/* Fase 2: Acceso rápido "Volver al coche" cuando caminas lejos del inicio */}
            {mode === 'full' &&
              !returningHome &&
              latestGps &&
              breadcrumbs.length >= 4 &&
              haversineMeters(latestGps.lat, latestGps.lon, breadcrumbs[0].lat, breadcrumbs[0].lon) >= 200 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    setConfirmReturn(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 11px',
                    borderRadius: '9999px',
                    border: isRed ? '1px solid rgba(224,72,62,0.48)' : '1px solid rgba(52,211,153,0.45)',
                    background: isRed ? 'rgba(224,72,62,0.12)' : 'rgba(16,185,129,0.14)',
                    color: isRed ? '#fca5a5' : '#a7f3d0',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={12} />
                  <span>{p2.returnToCarBtn}</span>
                </button>
              )}

            {(compass.needsCalibration || northLockedMode) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    setCompassCalOpen(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    border: isRed ? '1px solid rgba(201,90,50,0.45)' : '1px solid rgba(251,191,36,0.4)',
                    background: isRed ? 'rgba(201,90,50,0.12)' : 'rgba(251,191,36,0.12)',
                    color: isRed ? '#e0645b' : '#fbbf24',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>⚠ {compass.needsCalibration ? v21.compassNeedsCal : v21.radarNoCompass}</span>
                  <span style={{ textDecoration: 'underline', fontWeight: 800 }}>{routeFlow.compassCalBtn}</span>
                </button>
                {compass.status === 'needs_permission' && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      void compass.start();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      border: isRed ? '1px solid rgba(224,72,62,0.5)' : '1px solid rgba(247,210,106,0.5)',
                      background: isRed ? 'rgba(224,72,62,0.14)' : 'rgba(247,210,106,0.14)',
                      color: goldCol,
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Compass size={12} />
                    <span>OK</span>
                  </button>
                )}
              </div>
            )}
            {compass.status === 'active' && (
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  compass.stop();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 9px',
                  borderRadius: '9999px',
                  border: isRed ? '1px solid rgba(224,72,62,0.32)' : '1px solid rgba(255,255,255,0.16)',
                  background: 'transparent',
                  color: isRed ? '#d96b64' : '#94a3b8',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Compass size={11} />
                <span>{routeFlow.compassOffBtn}</span>
              </button>
            )}

            {hazardsOffline && settings.activitySupportRadarEnabled && (
              <div style={{ fontSize: '11px', color: isRed ? '#8a2f2a' : '#94a3b8', textAlign: 'center' }}>
                {v21.radarOfflineMap}
              </div>
            )}
          </div>
        </div>

        {/* Botones táctiles refinados: icono discreto de linterna + silenciar solo si hay aviso activo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => void handleToggleTorch()}
              aria-label={torchActive ? v21.radarTorchOffBtn : v21.radarTorchOnBtn}
              title={torchActive ? v21.radarTorchOffBtn : v21.radarTorchOnBtn}
              style={{
                width: '44px',
                height: '44px',
                flexShrink: 0,
                borderRadius: '13px',
                border: torchActive
                  ? isRed
                    ? '1px solid #e0483e'
                    : '1px solid #f7d26a'
                  : isRed
                    ? '1px solid rgba(224,72,62,0.38)'
                    : '1px solid rgba(255,255,255,0.18)',
                background: torchActive
                  ? isRed
                    ? 'rgba(224,72,62,0.28)'
                    : 'rgba(247,210,106,0.22)'
                  : isRed
                    ? '#140305'
                    : 'rgba(255,255,255,0.07)',
                color: torchActive ? goldCol : isRed ? '#e0645b' : '#e2e8f0',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Flashlight size={18} />
            </button>

            {primaryAlert && (
              <button
                type="button"
                onClick={handleAcknowledge}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  borderRadius: '13px',
                  border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(255,255,255,0.16)',
                  background: isRed ? '#140305' : 'rgba(255,255,255,0.09)',
                  color: isRed ? '#e0645b' : '#f8fafc',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <VolumeX size={15} />
                <span>{routeFlow.radarMuteAlertBtn}</span>
              </button>
            )}

            {mode === 'full' && (
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  if (!returningHome) {
                    setConfirmReturn(true);
                  } else {
                    toggleReturningHome();
                  }
                }}
                style={{
                  flex: 1,
                  minHeight: '44px',
                  borderRadius: '13px',
                  border: returningHome
                    ? isRed
                      ? '1px solid #e0483e'
                      : '1px solid rgba(74,222,128,0.65)'
                    : isRed
                      ? '1px solid rgba(224,72,62,0.35)'
                      : '1px solid rgba(74,222,128,0.38)',
                  background: returningHome
                    ? isRed
                      ? 'rgba(224,72,62,0.22)'
                      : 'rgba(34,197,94,0.22)'
                    : isRed
                      ? '#100203'
                      : 'rgba(34,197,94,0.12)',
                  color: isRed ? '#fca5a5' : '#86efac',
                  fontSize: '12px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={14} />
                <span>
                  {returningHome ? v21.returnActiveBtn : v21.returnBtn}
                  {totalWalkedM > 0 ? ` (${formatMetersShort(totalWalkedM)})` : ''}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              style={{
                flex: mode === 'full' ? '0 0 auto' : 1,
                minHeight: '44px',
                padding: '0 13px',
                borderRadius: '13px',
                border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(239,68,68,0.38)',
                background: isRed ? '#140305' : 'rgba(239,68,68,0.12)',
                color: isRed ? '#e0645b' : '#fca5a5',
                fontSize: '12px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <Square size={12} />
              <span>{v21.finishActivityBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleShareSos()}
            style={{
              minHeight: '38px',
              borderRadius: '12px',
              border: isRed ? '1px solid rgba(224,72,62,0.4)' : '1px solid rgba(247,210,106,0.34)',
              background: isRed ? '#120204' : 'rgba(247,210,106,0.08)',
              color: sosToast ? (isRed ? '#fca5a5' : '#86efac') : goldCol,
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <MapPin size={13} />
            <span>{sosToast ? routeFlow.radarSosSent : routeFlow.radarSosBtn}</span>
          </button>

          <p
            style={{
              margin: '2px 0 0',
              fontSize: '10.5px',
              lineHeight: 1.35,
              textAlign: 'center',
              color: isRed ? '#7a2824' : '#94a3b8',
            }}
          >
            {v21.radarLegalFoot}
          </p>
        </div>
      </div>

      {/* Modal centrado: Confirmar Finalizar (legible de noche y con objetivos táctiles amplios) */}
      {confirmFinish && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmFinish(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: isRed ? 'rgba(0,0,0,0.9)' : 'rgba(3,8,22,0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding:
              'calc(env(safe-area-inset-top, 0px) + 14px) 14px calc(env(safe-area-inset-bottom, 0px) + 14px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '400px',
              maxHeight: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '18px',
              background: isRed ? '#140305' : '#0f172a',
              border: isRed ? '1px solid #b91c1c' : '1px solid rgba(239,68,68,0.48)',
              overflow: 'hidden',
            }}
          >
            {/* Cabecera fija para que el título nunca se recorte al hacer scroll */}
            <div
              style={{
                padding: '15px 16px 10px',
                borderBottom: isRed
                  ? '1px solid rgba(224,72,62,0.22)'
                  : '1px solid rgba(255,255,255,0.08)',
                flexShrink: 0,
              }}
            >
              <div className="mw-display" style={{ fontSize: '17px', fontWeight: 800, lineHeight: 1.25 }}>
                {builtBreadcrumbGpx ? routeFlow.finishSaveTitle : v21.finishConfirmTitle}
              </div>
              <div style={{ fontSize: '13px', color: isRed ? '#e07a73' : '#cbd5e1', lineHeight: 1.4, marginTop: '3px' }}>
                {builtBreadcrumbGpx
                  ? routeFlow.finishSaveBody(
                      builtBreadcrumbGpx.distanceKm.toFixed(2),
                      builtBreadcrumbGpx.points.length,
                    )
                  : v21.finishConfirmBody}
              </div>
            </div>

            <div
              style={{
                padding: '12px 16px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
            {builtBreadcrumbGpx && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Nombre editable (auto-generado online/offline estilo Wikiloc) */}
                <div>
                  <label
                    htmlFor="mw-gpx-finish-name"
                    style={{ display: 'block', fontSize: '12.5px', color: isRed ? '#e07a73' : '#cbd5e1', marginBottom: '5px', fontWeight: 600 }}
                  >
                    {np.routeNameLabel}
                  </label>
                  <input
                    id="mw-gpx-finish-name"
                    type="text"
                    value={gpxCustomName}
                    onChange={(e) => {
                      setGpxNameEdited(true);
                      setGpxCustomName(e.target.value);
                    }}
                    maxLength={80}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '11px',
                      border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(255,255,255,0.22)',
                      background: isRed ? '#1b0405' : 'rgba(255,255,255,0.07)',
                      color: isRed ? '#fca5a5' : '#f8fafc',
                      fontSize: '14px',
                      fontWeight: 600,
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                {/* Capa 1: Mi salida real (opcional, 1 toque) */}
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '13px',
                    border: isRed ? '1px solid rgba(224,72,62,0.32)' : '1px solid rgba(255,255,255,0.14)',
                    background: isRed ? '#1a0405' : 'rgba(255,255,255,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '11px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: goldCol }}>
                      {isDaytimeWalk ? np.myHikeTitleDay : np.myHikeTitle}
                    </div>
                    <div style={{ fontSize: '11.5px', color: isRed ? '#e07a73' : '#94a3b8', lineHeight: 1.3 }}>
                      {isDaytimeWalk ? np.myHikeSubDay : np.myHikeSubNight}
                    </div>
                  </div>
                  {!isDaytimeWalk && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                      {np.headlampLabel}
                    </span>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {(
                        [
                          { id: 'none', label: np.hlNone },
                          { id: 'minimal', label: np.hlMinimal },
                          { id: 'partial', label: np.hlPartial },
                          { id: 'full', label: np.hlFull },
                        ] as const
                      ).map((opt) => {
                        const on = obsHeadlamp === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setObsHeadlamp(on ? undefined : opt.id)}
                            style={{
                              padding: '7px 12px',
                              borderRadius: '9999px',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: on
                                ? `1.5px solid ${goldCol}`
                                : isRed
                                  ? '1px solid rgba(224,72,62,0.34)'
                                  : '1px solid rgba(255,255,255,0.2)',
                              background: on
                                ? isRed
                                  ? 'rgba(224,72,62,0.25)'
                                  : 'rgba(247,210,106,0.2)'
                                : 'transparent',
                              color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                      {np.surfaceLabel}
                    </span>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {(
                        [
                          { id: 'dry', label: np.surfDry },
                          { id: 'damp', label: np.surfDamp },
                          { id: 'slippery', label: np.surfSlippery },
                          { id: 'mud', label: np.surfMud },
                          { id: 'ice_snow', label: np.surfIce },
                        ] as const
                      ).map((opt) => {
                        const on = obsSurface.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setObsSurface((prev) =>
                                on ? prev.filter((s) => s !== opt.id) : [...prev, opt.id],
                              )
                            }
                            style={{
                              padding: '7px 12px',
                              borderRadius: '9999px',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: on
                                ? `1.5px solid ${goldCol}`
                                : isRed
                                  ? '1px solid rgba(224,72,62,0.34)'
                                  : '1px solid rgba(255,255,255,0.2)',
                              background: on
                                ? isRed
                                  ? 'rgba(224,72,62,0.22)'
                                  : 'rgba(247,210,106,0.18)'
                                : 'transparent',
                              color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                      {np.ratingLabel}
                    </span>
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = (obsRating ?? 0) >= star;
                        return (
                          <button
                            key={star}
                            type="button"
                            aria-label={`${star}/5`}
                            onClick={() => setObsRating(obsRating === star ? undefined : star)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              padding: '4px',
                              cursor: 'pointer',
                              color: active ? goldCol : isRed ? 'rgba(224,72,62,0.4)' : 'rgba(148,163,184,0.55)',
                            }}
                          >
                            <Star size={24} fill={active ? goldCol : 'none'} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Capa 2 desplegable: Avisos para otras condiciones (mw:advisory) */}
                <div
                  style={{
                    borderRadius: '13px',
                    border: isRed ? '1px solid rgba(224,72,62,0.32)' : '1px solid rgba(255,255,255,0.14)',
                    background: isRed ? '#1a0405' : 'rgba(255,255,255,0.04)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setAdvOpen((prev) => !prev)}
                    aria-expanded={advOpen}
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      background: 'transparent',
                      border: 'none',
                      color: isRed ? '#fca5a5' : '#f1f5f9',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                      <span>{np.advisoryToggle}</span>
                      <span style={{ fontSize: '11.5px', fontWeight: 500, color: isRed ? '#e07a73' : '#94a3b8' }}>
                        {np.advisorySub}
                      </span>
                    </div>
                    <ChevronDown
                      size={18}
                      style={{
                        transform: advOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 150ms ease',
                      }}
                    />
                  </button>
                  {advOpen && (
                    <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
                      {(
                        [
                          {
                            label: np.wetSlipLabel,
                            val: advWetSlip,
                            set: setAdvWetSlip,
                          },
                          {
                            label: np.lowVisLabel,
                            val: advLowVis,
                            set: setAdvLowVis,
                          },
                        ] as const
                      ).map((row) => (
                        <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                            {row.label}
                          </span>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {(
                              [
                                { id: 'low', label: np.riskLow },
                                { id: 'moderate', label: np.riskMod },
                                { id: 'high', label: np.riskHigh },
                                { id: 'critical', label: np.riskCrit },
                              ] as const
                            ).map((r) => {
                              const on = row.val === r.id;
                              return (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => row.set(on ? undefined : r.id)}
                                  style={{
                                    padding: '6px 11px',
                                    borderRadius: '9999px',
                                    fontSize: '12.5px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    border: on
                                      ? `1.5px solid ${goldCol}`
                                      : isRed
                                        ? '1px solid rgba(224,72,62,0.34)'
                                        : '1px solid rgba(255,255,255,0.2)',
                                    background: on ? (isRed ? 'rgba(224,72,62,0.24)' : 'rgba(247,210,106,0.18)') : 'transparent',
                                    color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
                                  }}
                                >
                                  {r.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                          {np.darknessLabel}
                        </span>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {(
                            [
                              { id: 'open_friendly', label: np.darkOpen },
                              { id: 'mixed', label: np.darkMixed },
                              { id: 'headlamp_required', label: np.darkHeadlamp },
                            ] as const
                          ).map((d) => {
                            const on = advDarkness === d.id;
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => setAdvDarkness(on ? undefined : d.id)}
                                style={{
                                  padding: '6px 11px',
                                  borderRadius: '9999px',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: on
                                    ? `1.5px solid ${goldCol}`
                                    : isRed
                                      ? '1px solid rgba(224,72,62,0.34)'
                                      : '1px solid rgba(255,255,255,0.2)',
                                  background: on ? (isRed ? 'rgba(224,72,62,0.24)' : 'rgba(247,210,106,0.18)') : 'transparent',
                                  color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
                                }}
                              >
                                {d.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                          {np.potentialLabel}
                        </span>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {(
                            [
                              { id: 'decent', label: np.potDecent },
                              { id: 'great', label: np.potGreat },
                              { id: 'exceptional', label: np.potExceptional },
                            ] as const
                          ).map((p) => {
                            const on = advPotential === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setAdvPotential(on ? undefined : p.id)}
                                style={{
                                  padding: '6px 11px',
                                  borderRadius: '9999px',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: on
                                    ? `1.5px solid ${goldCol}`
                                    : isRed
                                      ? '1px solid rgba(224,72,62,0.34)'
                                      : '1px solid rgba(255,255,255,0.2)',
                                  background: on ? (isRed ? 'rgba(224,72,62,0.24)' : 'rgba(247,210,106,0.18)') : 'transparent',
                                  color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
                                }}
                              >
                                {p.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={advNote}
                        onChange={(e) => setAdvNote(e.target.value)}
                        placeholder={np.advicePlaceholder}
                        maxLength={240}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: isRed ? '1px solid rgba(224,72,62,0.4)' : '1px solid rgba(255,255,255,0.2)',
                          background: isRed ? '#120304' : 'rgba(255,255,255,0.06)',
                          color: isRed ? '#fca5a5' : '#f8fafc',
                          fontSize: '13.5px',
                          fontFamily: 'inherit',
                        }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ fontSize: '11.5px', color: isRed ? '#d4746e' : '#94a3b8', lineHeight: 1.4 }}>
                  {np.standardHint}{' '}
                  <a
                    href={MW_NIGHT_NAMESPACE}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: goldCol, textDecoration: 'underline', fontWeight: 700 }}
                  >
                    {np.specLinkLabel}
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleSaveBreadcrumbsToLibrary}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: isRed ? '1px solid #e0483e' : '1px solid rgba(247,210,106,0.55)',
                    background: isRed ? 'rgba(224,72,62,0.18)' : 'rgba(247,210,106,0.18)',
                    color: goldCol,
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <Save size={16} />
                  <span>{gpxSavedToast ? routeFlow.finishSavedOk : routeFlow.finishSaveToLibrary}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportBreadcrumbsGpx()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(255,255,255,0.22)',
                    background: isRed ? '#1b0405' : 'rgba(255,255,255,0.07)',
                    color: isRed ? '#fca5a5' : '#f1f5f9',
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={16} />
                  <span>{routeFlow.finishExportGpx}</span>
                </button>
                <button
                  type="button"
                  disabled={sharingCard}
                  onClick={() => {
                    if (!builtBreadcrumbGpx) return;
                    setSharingCard(true);
                    triggerSubtleHaptic();
                    void shareCompletedRouteCard({
                      builtGpx: builtBreadcrumbGpx,
                      profile: builtNightProfile,
                      lang,
                    }).finally(() => setSharingCard(false));
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: isRed ? '1px solid rgba(224,72,62,0.36)' : '1px solid rgba(148,163,184,0.3)',
                    background: isRed ? '#140305' : 'rgba(255,255,255,0.05)',
                    color: isRed ? '#e07a73' : '#e2e8f0',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: sharingCard ? 'wait' : 'pointer',
                  }}
                >
                  <Moon size={15} />
                  <span>{np.shareCompletedCardBtn}</span>
                </button>
              </div>
            )}
            </div>

            {/* Pie fijo para que Seguir / Descartar estén siempre accesibles sin scroll */}
            <div
              style={{
                display: 'flex',
                gap: '10px',
                padding: '10px 16px 14px',
                borderTop: isRed
                  ? '1px solid rgba(224,72,62,0.22)'
                  : '1px solid rgba(255,255,255,0.08)',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  border: isRed ? '1px solid rgba(224,72,62,0.4)' : '1px solid rgba(255,255,255,0.24)',
                  background: 'transparent',
                  color: 'inherit',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {v21.finishConfirmCancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  setConfirmFinish(false);
                  setGpxSavedToast(false);
                  onFinishActivity();
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  border: isRed ? '1px solid #e0483e' : 'none',
                  background: isRed ? '#3a0707' : '#dc2626',
                  color: isRed ? '#fca5a5' : '#ffffff',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {builtBreadcrumbGpx && !gpxSavedToast ? routeFlow.finishDiscard : v21.finishConfirmYes}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal centrado: Confirmar iniciar vuelta al inicio */}
      {confirmReturn && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmReturn(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: isRed ? 'rgba(0,0,0,0.88)' : 'rgba(3,8,22,0.78)',
            display: 'grid',
            placeItems: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '340px',
              padding: '18px',
              borderRadius: '16px',
              background: isRed ? '#140305' : '#0f172a',
              border: isRed ? '1px solid #e0483e' : '1px solid rgba(74,222,128,0.5)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div className="mw-display" style={{ fontSize: '15px', fontWeight: 800 }}>
              {routeFlow.returnConfirmTitle}
            </div>
            <div style={{ fontSize: '12px', color: isRed ? '#d96b64' : '#cbd5e1', lineHeight: 1.4 }}>
              {routeFlow.returnConfirmBody}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setConfirmReturn(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '11px',
                  border: isRed ? '1px solid rgba(224,72,62,0.35)' : '1px solid rgba(255,255,255,0.2)',
                  background: 'transparent',
                  color: 'inherit',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {routeFlow.returnConfirmNo}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  setConfirmReturn(false);
                  toggleReturningHome();
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '11px',
                  border: isRed ? '1px solid #e0483e' : 'none',
                  background: isRed ? '#2d0808' : '#16a34a',
                  color: isRed ? '#e0483e' : '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {routeFlow.returnConfirmYes}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal centrado: Guía de calibración de brújula (figura en 8) */}
      <CompassCalibrationModal
        open={compassCalOpen}
        needsCalibration={compass.needsCalibration}
        isCalibrated={compass.status === 'active' && compass.calibrationState === 'calibrated'}
        onClose={() => setCompassCalOpen(false)}
      />
    </div>
  );
};
