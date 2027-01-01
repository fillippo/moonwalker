import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Compass,
  Crown,
  Eye,
  FileText,
  Focus,
  Footprints,
  HelpCircle,
  LocateFixed,
  MapPin,
  Moon,
  Mountain,
  Navigation,
  Radio,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Sun,
  Sunrise,
  Thermometer,
  WifiOff,
  ZoomIn,
} from 'lucide-react';
import { AstronomyConstants } from '@/core/constants/appConstants';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getRouteFlowStrings } from '@/core/i18n/routeFlowStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV19Strings } from '@/core/i18n/v19Strings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import { getV22Strings } from '@/core/i18n/v22Strings';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getEphemerisDetailStrings } from '@/core/i18n/ephemerisDetailStrings';
import { getRiskGaugeStrings } from '@/core/i18n/riskGaugeStrings';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { useActivitySessionStore } from '@/core/state/useActivitySessionStore';
import {
  fetchAvalancheBulletin,
  fetchMarineConditionsSeries,
  fetchSnowConditionsSeries,
  formatCacheAgeBadge,
  lookupMarineConditionsAt,
  lookupSnowConditionsAt,
  moonNightRepository,
  type AvalancheBulletinSnapshot,
  type MarineConditionsSeries,
  type OperationalNightForecast,
  type SnowConditionsSeries,
  type WeatherSeriesResult,
} from '@/core/network';
import { fetchAuroraSnapshot, type AuroraSnapshot } from '@/core/network/auroraClient';
import {
  DEFAULT_ROUTE_DURATION_MINUTES,
  isTodayIso,
  useMoonWalkerStore,
} from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  computeOperationalNightAstronomySeries,
  getMoonDataAt,
  getMoonPosition,
} from '@/core/utils/astronomyEngine';
import {
  computeGoldenAndBlueHours,
  getCelestialEventsForNight,
  getLunarEclipseStateAt,
  getSolarEclipseStateAt,
  toSimulatorEphemerisMarkers,
  type SimulatorEphemerisMarker,
} from '@/core/utils/celestialEvents';
import {
  calculateFeelsLikeC,
  downloadOptimalWindowIcs,
  formatTemperature,
  formatWindSpeed,
  formatWindWithDirection,
  triggerSubtleHaptic,
  windDirectionArrowChar,
} from '@/core/utils/formatters';
import {
  applyTerrainCorrection,
  getHorizonMaskDeg,
  type TerrainHorizonProfile,
} from '@/core/utils/horizonProfile';
import { buildMomentNarrative } from '@/core/utils/momentNarrativeBuilder';
import {
  calculateMoonWalkingScore,
  decomposeAtmosphereObstruction,
} from '@/core/utils/moonScoreCalculator';
import {
  calculateNaturalNightLight,
  formatOptimalLightPercent,
  formatTwilightLightPercent,
} from '@/core/utils/naturalNightLight';
import {
  computeFutureOptimalWindows,
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import { getSolarProximitySafetyForEvaluation } from '@/core/utils/solarProximitySafety';
import {
  formatAltitudeDeg,
  formatAzimuth,
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
  formatShortDateWithOffset,
  getLocalDateKey,
  getOperationalNightBounds,
  getTimeZoneOffsetLabel,
  isDifferentFromDeviceTimeZone,
  parseDateIsoAtNoon,
  resolveLocationTimeZone,
} from '@/core/utils/timeUtils';
import {
  computeSignedAngleDelta,
  useDeviceCompass,
} from '@/core/utils/useDeviceCompass';
import {
  computePressureTrend3hHpa,
  createAstronomicalReferenceWeather,
  getPressureTrendArrow,
  interpolateWeatherAt,
} from '@/core/utils/weatherInterpolator';
import { getEffectivePrecipitationType } from '@/core/utils/precipitationPhysics';
import {
  buildWorstCaseWindowForecast,
  computePrecipAccum24h,
  evaluateInstantActivityRisk,
  type NightExperience,
  type NightIntensity,
} from '@/core/utils/activityRiskMatrix';
import {
  assessSnowPresence,
  computeMarineMoonPathBonusPct,
  computeSnowAdjustedLightPct,
  evaluateCanineThermalAdvisory,
  evaluateTrailRunningAdvisory,
  findBestDarkSkyWindow,
  msToKnots,
} from '@/core/utils/nightActivityProfiles';
import {
  ActivityProfilePickerModal,
  ActivityRiskBar,
  AzimuthCompass,
  CompassCalibrationModal,
  ELEVATION_TOLERANCE_DEG,
  ElevationInclinometer,
  GlassCard,
  MoonArcVisualizer,
  MoonHeroZoomModal,
  NaturalNightLightPanel,
  NightActivityIcon,
  NightVisionToggle,
  PrecipIcon,
  RealisticMoonWidget,
  ScoreRing,
  ShareWalkModal,
  ZoomDetailModal,
  type ZoomDetailData,
} from '@/design_system';
import { NightAdvisoryStrip } from '@/design_system/NightAdvisoryStrip';
import type { HourlyMoonEvaluation, SavedLocation } from '@/domain/models';

export interface HomeScreenProps {
  location: SavedLocation;
  forecast: OperationalNightForecast;
  weatherResult: WeatherSeriesResult;
  horizonProfile?: TerrainHorizonProfile | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenCalendarModal?: () => void;
  onRequestStartActivity?: () => void;
}

/** Ventana visible simultánea en el gráfico: 24h = 96 intervalos = 97 puntos */
const VISIBLE_STEPS = 96;
const VISIBLE_COUNT = VISIBLE_STEPS + 1;
/** Margen scrollable hacia el pasado (Básico: 12h = 48 pasos; Pro: 72h / 3 días = 288 pasos) y futuro (84h = 336 pasos) */
const PAST_BUFFER_STEPS = 48;
const PAST_BUFFER_STEPS_PRO = 288;
const FUTURE_BUFFER_STEPS = 336;
const STEP_MS = AstronomyConstants.TIME_STEP_MINUTES * 60_000;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  location,
  forecast,
  weatherResult,
  horizonProfile = null,
  isRefreshing,
  onRefresh,
  onOpenCalendarModal,
  onRequestStartActivity,
}) => {
  const { lang, t, v12, tour } = useI18n();
  const v17 = getV17Strings(lang);
  const routeFlow = getRouteFlowStrings(lang);
  const v18 = getV18Strings(lang);
  const v19 = getV19Strings(lang);
  const v21 = getV21Strings(lang);
  const v22 = getV22Strings(lang);
  const solarSafety = getSolarSafetyStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  const rg = getRiskGaugeStrings(lang);
  const ephemerisDetailStrings = getEphemerisDetailStrings(lang);
  const activityActive = useActivitySessionStore((s) => s.active);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const setSimulatorSelectedUtcMs = useMoonWalkerStore((s) => s.setSimulatorSelectedUtcMs);
  const jumpToUtcMs = useMoonWalkerStore((s) => s.jumpToUtcMs);
  const clearJumpToUtcMs = useMoonWalkerStore((s) => s.clearJumpToUtcMs);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const resetToToday = useMoonWalkerStore((s) => s.resetToToday);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const openPlannerModal = useMoonWalkerStore((s) => s.openPlannerModal);
  const startWelcomeTour = useMoonWalkerStore((s) => s.startWelcomeTour);
  const welcomeTourOpen = useMoonWalkerStore((s) => s.welcomeTourOpen);
  const toggleHomeBlockCollapsed = useMoonWalkerStore((s) => s.toggleHomeBlockCollapsed);
  const setAllHomeCardsSimplified = useMoonWalkerStore((s) => s.setAllHomeCardsSimplified);
  const followCurrentLocation = useMoonWalkerStore((s) => s.followCurrentLocation);
  const ephemeralRouteLocation = useMoonWalkerStore((s) => s.ephemeralRouteLocation);
  const plannedDurationMinutes = useMoonWalkerStore((s) => s.plannedDurationMinutes);
  const setPlannedDurationMinutes = useMoonWalkerStore((s) => s.setPlannedDurationMinutes);
  const settings = useMoonWalkerStore((s) => s.settings);
  const nightActivityId = settings.nightActivityId ?? 'hiking';
  const nightIntensity: NightIntensity = settings.nightIntensity ?? 'moderate';
  const nightExperience: NightExperience = settings.nightExperience ?? 'intermediate';
  const snowCoverEnabled = Boolean(settings.snowCoverEnabled);
  const snowActivityPrefOn = Boolean(
    settings.snowCoverEnabled &&
      (nightActivityId === 'mushing_snow' || nightActivityId === 'ski_touring'),
  );
  const [forceSnowOverride, setForceSnowOverride] = useState(false);
  useEffect(() => {
    setForceSnowOverride(false);
  }, [location.id, location.latitude, location.longitude, settings.snowCoverEnabled]);
  const [activityPickerOpen, setActivityPickerOpen] = useState(false);
  const [auroraSnap, setAuroraSnap] = useState<AuroraSnapshot | null>(null);
  const [snowSeries, setSnowSeries] = useState<SnowConditionsSeries | null>(null);
  const [marineSeries, setMarineSeries] = useState<MarineConditionsSeries | null>(null);
  const [avalancheSnap, setAvalancheSnap] = useState<AvalancheBulletinSnapshot | null>(null);
  useEffect(() => {
    if (nightActivityId !== 'stars_aurora') return;
    let alive = true;
    void fetchAuroraSnapshot(location.latitude, location.longitude).then((snap) => {
      if (alive) setAuroraSnap(snap);
    });
    return () => {
      alive = false;
    };
  }, [nightActivityId, location.latitude, location.longitude]);
  useEffect(() => {
    if (nightActivityId === 'marine_night') {
      setSnowSeries(null);
      return;
    }
    setSnowSeries(null);
    let alive = true;
    void fetchSnowConditionsSeries(location.latitude, location.longitude).then((series) => {
      if (alive) setSnowSeries(series);
    });
    return () => {
      alive = false;
    };
  }, [nightActivityId, location.latitude, location.longitude]);
  useEffect(() => {
    if (nightActivityId !== 'ski_touring' && !snowActivityPrefOn) {
      setAvalancheSnap(null);
      return;
    }
    setAvalancheSnap(null);
    let alive = true;
    void fetchAvalancheBulletin(location.latitude, location.longitude, lang).then((snap) => {
      if (alive) setAvalancheSnap(snap);
    });
    return () => {
      alive = false;
    };
  }, [nightActivityId, snowActivityPrefOn, location.latitude, location.longitude, lang]);
  useEffect(() => {
    if (nightActivityId !== 'marine_night') {
      setMarineSeries(null);
      return;
    }
    setMarineSeries(null);
    let alive = true;
    void fetchMarineConditionsSeries(location.latitude, location.longitude).then((series) => {
      if (alive) setMarineSeries(series);
    });
    return () => {
      alive = false;
    };
  }, [nightActivityId, location.latitude, location.longitude]);
  const activeActivityName =
    nightActivityId === 'mushing_snow'
      ? ap.mushingTitle
      : nightActivityId === 'ski_touring'
        ? ap.skiTitle
        : nightActivityId === 'marine_night'
          ? ap.marineTitle
          : nightActivityId === 'trail_running'
            ? ap.runningTitle
            : nightActivityId === 'stars_aurora'
              ? ap.auroraTitle
              : ap.hikingTitle;
  const collapsedOptimal = !welcomeTourOpen && Boolean(settings.collapsedHomeBlocks?.optimal);
  const collapsedCompass = !welcomeTourOpen && Boolean(settings.collapsedHomeBlocks?.compassWeather);
  const collapsedMetrics = !welcomeTourOpen && Boolean(settings.collapsedHomeBlocks?.metricsGrid);
  const simpleOptimal = Boolean(settings.simplifiedHomeCards?.optimal);
  const simpleSimulator = Boolean(settings.simplifiedHomeCards?.simulator);
  const simpleCompass = Boolean(settings.simplifiedHomeCards?.compassWeather);
  const simpleMetrics = Boolean(settings.simplifiedHomeCards?.metricsGrid);
  const allSimple = simpleOptimal && simpleSimulator && simpleCompass && simpleMetrics;
  const anySimple = simpleOptimal || simpleSimulator || simpleCompass || simpleMetrics;
  const [shareFeedback, setShareFeedback] = useState(false);
  const [headerToast, setHeaderToast] = useState<string | null>(null);
  const headerToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showHeaderToast = (message: string) => {
    setHeaderToast(message);
    if (headerToastTimerRef.current) clearTimeout(headerToastTimerRef.current);
    headerToastTimerRef.current = setTimeout(() => {
      setHeaderToast(null);
      headerToastTimerRef.current = null;
    }, 2000);
  };
  useEffect(() => {
    return () => {
      if (headerToastTimerRef.current) clearTimeout(headerToastTimerRef.current);
    };
  }, []);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [simpleModeHintOpen, setSimpleModeHintOpen] = useState(false);
  const prevActivityActiveRef = useRef(activityActive);
  useEffect(() => {
    const startedNow = activityActive && !prevActivityActiveRef.current;
    prevActivityActiveRef.current = activityActive;
    if (!startedNow || allSimple) return;
    try {
      if (window.localStorage.getItem('mw_simple_mode_hint_shown_v1') === '1') return;
      window.localStorage.setItem('mw_simple_mode_hint_shown_v1', '1');
    } catch {
      // ignore storage errors
    }
    setSimpleModeHintOpen(true);
    const timer = window.setTimeout(() => setSimpleModeHintOpen(false), 10_000);
    return () => window.clearTimeout(timer);
  }, [activityActive, allSimple]);
  const [refreshHighlight, setRefreshHighlight] = useState(false);
  const prevRefreshingRef = useRef(isRefreshing);
  const refreshHighlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRefreshHighlight = () => {
    setRefreshHighlight(true);
    if (refreshHighlightTimerRef.current) clearTimeout(refreshHighlightTimerRef.current);
    refreshHighlightTimerRef.current = setTimeout(() => {
      setRefreshHighlight(false);
      refreshHighlightTimerRef.current = null;
    }, 2000);
  };
  useEffect(() => {
    if (isRefreshing) {
      setRefreshHighlight(true);
      if (refreshHighlightTimerRef.current) {
        clearTimeout(refreshHighlightTimerRef.current);
        refreshHighlightTimerRef.current = null;
      }
    } else if (prevRefreshingRef.current && !isRefreshing) {
      if (refreshHighlightTimerRef.current) clearTimeout(refreshHighlightTimerRef.current);
      refreshHighlightTimerRef.current = setTimeout(() => {
        setRefreshHighlight(false);
        refreshHighlightTimerRef.current = null;
      }, 2000);
    }
    prevRefreshingRef.current = isRefreshing;
  }, [isRefreshing]);
  useEffect(() => {
    return () => {
      if (refreshHighlightTimerRef.current) clearTimeout(refreshHighlightTimerRef.current);
    };
  }, []);
  const refreshAccentActive = isRefreshing || refreshHighlight;
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const viewingToday = isTodayIso(selectedDateIso);
  const [liveNowUtcMs, setLiveNowUtcMs] = useState<number>(() => Date.now());
  const [isLiveTracking, setIsLiveTracking] = useState<boolean>(false);
  const [exactMomentUtcMs, setExactMomentUtcMs] = useState<number | null>(null);
  const [zoomDetail, setZoomDetail] = useState<ZoomDetailData | null>(null);
  const [moonHeroZoomOpen, setMoonHeroZoomOpen] = useState<boolean>(false);
  const [compassCalOpen, setCompassCalOpen] = useState<boolean>(false);
  const calPromptShownForRunRef = useRef<boolean>(false);
  const prevCompassStatusRef = useRef<string>('idle');

  // Brújula 3D + Inclinómetro 100 % gratuitos e ilimitados en plan Básico y Pro (seguridad nocturna)
  const compass3dRemainingSec = Infinity;
  const compass3dUnlocked = true;
  const compass3dCanTryToday = false;

  // Buffer continuo: Básico (-12h .. fin de la 3.ª noche gratis), Pro (-72h / 3 días .. +84h) + corrección de relieve
  const pastBufferSteps = isPro ? PAST_BUFFER_STEPS_PRO : PAST_BUFFER_STEPS;
  const effectiveTerrainMode =
    settings.terrainMode === 'auto' && !isPro ? 'flat' : settings.terrainMode;

  const todayDateKey = getLocalDateKey(liveNowUtcMs);
  const locationTimeZone = resolveLocationTimeZone(location);
  const freeCeilingKey = `${todayDateKey}-${new Date(liveNowUtcMs).getHours() < 7 ? 'pre7' : 'post7'}`;
  const freeCeilingUtcMs = useMemo(
    () =>
      getOperationalNightBounds(new Date(liveNowUtcMs), true, locationTimeZone).endUtcMs +
      (BASIC_LIMITS.FORECAST_FREE_DAYS - 1) * 86_400_000,
    [freeCeilingKey, locationTimeZone],
  );

  const extendedEvaluations = useMemo<HourlyMoonEvaluation[]>(() => {
    const extStartUtcMs = forecast.bounds.startUtcMs - pastBufferSteps * STEP_MS;
    const rawEndUtcMs = forecast.bounds.endUtcMs + FUTURE_BUFFER_STEPS * STEP_MS;
    const extEndUtcMs = isPro
      ? rawEndUtcMs
      : Math.max(forecast.bounds.endUtcMs, Math.min(rawEndUtcMs, freeCeilingUtcMs));
    const { series } = computeOperationalNightAstronomySeries(
      extStartUtcMs,
      extEndUtcMs,
      location.latitude,
      location.longitude,
      AstronomyConstants.TIME_STEP_MINUTES,
      settings.twilightThresholdDeg,
    );

    const rawSeries = series.map((moon) => {
      const isProWeatherGated = !isPro && moon.timestampUtcMs > freeCeilingUtcMs;
      const weather = isProWeatherGated
        ? createAstronomicalReferenceWeather(moon.timestampUtcMs)
        : interpolateWeatherAt(weatherResult.hourly, moon.timestampUtcMs).weather;
      return calculateMoonWalkingScore(moon, weather, {
        twilightThresholdDeg: settings.twilightThresholdDeg,
      });
    });

    if (effectiveTerrainMode === 'flat') return rawSeries;
    return applyTerrainCorrection(rawSeries, effectiveTerrainMode, horizonProfile).evaluations;
  }, [
    forecast.bounds.startUtcMs,
    forecast.bounds.endUtcMs,
    pastBufferSteps,
    freeCeilingUtcMs,
    location.latitude,
    location.longitude,
    settings.twilightThresholdDeg,
    effectiveTerrainMode,
    horizonProfile,
    weatherResult.hourly,
    isPro,
    todayDateKey,
  ]);

  const defaultViewStart = pastBufferSteps;
  const maxViewStart = Math.max(0, extendedEvaluations.length - VISIBLE_COUNT);

  // Si el usuario Pro fijó una duración en la pestaña Ruta, toda la Home (tarjeta, arco dorado, alerta) se adapta a ella.
  // En plan Básico o instalaciones nuevas siempre parte de 2 h (120 min) en lugar de "Auto" (7h 30m).
  // Para la noche de hoy, jamás se aconsejan ventanas cuyo inicio ya haya pasado.
  const effectivePlannedDuration = isPro
    ? (plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES)
    : DEFAULT_ROUTE_DURATION_MINUTES;
  const futureSlotCutoffUtcMs = viewingToday ? getFutureMinStartUtcMs(liveNowUtcMs) : undefined;
  const activeWindow = useMemo(
    () =>
      findBestWindowForDuration(
        forecast.evaluations,
        effectivePlannedDuration,
        true,
        futureSlotCutoffUtcMs,
      ),
    [
      forecast.evaluations,
      effectivePlannedDuration,
      futureSlotCutoffUtcMs,
      lang,
    ],
  );

  // Ventana adaptada para Estrellas y Aurora (prioriza oscuridad real + cielos despejados + Kp solo en hoy)
  const starsAuroraWindow = useMemo(() => {
    if (nightActivityId !== 'stars_aurora') return null;
    return findBestDarkSkyWindow({
      evaluations: forecast.evaluations,
      durationMinutes: effectivePlannedDuration,
      stepMinutes: AstronomyConstants.TIME_STEP_MINUTES,
      minStartUtcMs: futureSlotCutoffUtcMs,
      kpIndex: viewingToday ? auroraSnap?.kpIndex : null,
      auroraProbPct: viewingToday ? auroraSnap?.auroraProbPct : null,
      summaryTextBuilder: ap.auroraWindowSummary,
    });
  }, [
    nightActivityId,
    forecast.evaluations,
    effectivePlannedDuration,
    futureSlotCutoffUtcMs,
    viewingToday,
    auroraSnap,
    ap,
  ]);

  const cardWindow =
    nightActivityId === 'stars_aurora' && starsAuroraWindow ? starsAuroraWindow : activeWindow;

  const simulatorOptimalWindows = useMemo(
    () =>
      computeFutureOptimalWindows(extendedEvaluations, cardWindow, {
        baseStartUtcMs: forecast.bounds.startUtcMs,
        plannedDurationMinutes: effectivePlannedDuration,
        nowUtcMs: liveNowUtcMs,
      }),
    [
      extendedEvaluations,
      cardWindow,
      forecast.bounds.startUtcMs,
      effectivePlannedDuration,
      liveNowUtcMs,
    ],
  );

  const optimalStartIndex = useMemo(() => {
    if (!cardWindow) return defaultViewStart + Math.floor(VISIBLE_STEPS * 0.42);
    const idx = extendedEvaluations.findIndex(
      (e) => e.timestampUtcMs >= cardWindow.startUtcMs,
    );
    return idx >= 0 ? idx : defaultViewStart + Math.floor(VISIBLE_STEPS * 0.42);
  }, [extendedEvaluations, cardWindow, defaultViewStart]);

  const nowIndex = useMemo(() => {
    if (extendedEvaluations.length === 0) return null;
    const first = extendedEvaluations[0].timestampUtcMs;
    const last = extendedEvaluations[extendedEvaluations.length - 1].timestampUtcMs;
    if (liveNowUtcMs < first || liveNowUtcMs > last) return null;
    let bestIdx = 0;
    let minDiff = Infinity;
    extendedEvaluations.forEach((e, idx) => {
      const d = Math.abs(e.timestampUtcMs - liveNowUtcMs);
      if (d < minDiff) {
        minDiff = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [extendedEvaluations, liveNowUtcMs]);

  const computeNowViewStart = (targetNowIdx: number): number => {
    if (
      targetNowIdx < defaultViewStart + 4 ||
      targetNowIdx > defaultViewStart + VISIBLE_STEPS - 12
    ) {
      return Math.max(0, Math.min(maxViewStart, targetNowIdx - Math.floor(VISIBLE_STEPS * 0.45)));
    }
    return defaultViewStart;
  };

  const initialAnchorIndex =
    viewingToday && nowIndex !== null ? nowIndex : optimalStartIndex;
  const initialViewStart =
    viewingToday && nowIndex !== null ? computeNowViewStart(nowIndex) : defaultViewStart;

  const [viewStartIndex, setViewStartIndex] = useState<number>(initialViewStart);
  const [selectedIndex, setSelectedIndex] = useState<number>(initialAnchorIndex);
  const prevPastBufferRef = useRef<number>(pastBufferSteps);
  useEffect(() => {
    const delta = pastBufferSteps - prevPastBufferRef.current;
    if (delta === 0) return;
    prevPastBufferRef.current = pastBufferSteps;
    setViewStartIndex((prev) => Math.max(0, Math.min(maxViewStart, prev + delta)));
    setSelectedIndex((prev) =>
      Math.max(0, Math.min(Math.max(0, extendedEvaluations.length - 1), prev + delta)),
    );
  }, [pastBufferSteps, maxViewStart, extendedEvaluations.length]);
  const lastHapticIdxRef = useRef<number>(initialAnchorIndex);
  const optimalStartIndexRef = useRef<number>(optimalStartIndex);
  optimalStartIndexRef.current = optimalStartIndex;
  const nowIndexRef = useRef<number | null>(nowIndex);
  nowIndexRef.current = nowIndex;
  const compass = useDeviceCompass({ autoStart: isPro });

  // Al activar la brújula, abrir automáticamente el popup de calibración (∞) una sola vez si se detecta baja precisión
  useEffect(() => {
    const prev = prevCompassStatusRef.current;
    prevCompassStatusRef.current = compass.status;
    if (prev !== 'active' && compass.status === 'active') {
      calPromptShownForRunRef.current = false;
    } else if (compass.status !== 'active') {
      calPromptShownForRunRef.current = false;
    }
    if (
      compass.status === 'active' &&
      compass.needsCalibration &&
      !calPromptShownForRunRef.current &&
      !welcomeTourOpen &&
      compass3dUnlocked
    ) {
      calPromptShownForRunRef.current = true;
      setCompassCalOpen(true);
    }
  }, [compass.status, compass.needsCalibration, welcomeTourOpen, compass3dUnlocked]);

  // Referencias a los 3 bloques verticales limpios (sin cortes al hacer scroll):
  // 0 = Cabecera + Ventana Óptima | 1 = Luna + Score + Simulador Horario | 2 = Brújula + Condiciones + Métricas
  const blockTopRef = useRef<HTMLElement | null>(null);
  const blockSeamTopRef = useRef<HTMLDivElement | null>(null);
  const blockSeamBottomRef = useRef<HTMLDivElement | null>(null);
  const blockSimRef = useRef<HTMLElement | null>(null);
  const blockCompassRef = useRef<HTMLElement | null>(null);
  const [activeBlock, setActiveBlock] = useState<0 | 1 | 2>(1);

  const getSafeTopOffset = () => {
    if (typeof document === 'undefined') return 0;
    const shield = document.querySelector('.mw-top-safe-shield');
    return shield ? Math.max(0, shield.getBoundingClientRect().height) : 0;
  };

  const getSeamScrollTop = (
    seamEl: HTMLElement | null,
    fallbackEl: HTMLElement | null,
    fallbackGap: number,
  ) => {
    const safeTop = getSafeTopOffset();
    if (seamEl) {
      return Math.max(0, seamEl.getBoundingClientRect().top + window.scrollY - safeTop - 4);
    }
    if (fallbackEl) {
      return Math.max(
        0,
        fallbackEl.getBoundingClientRect().top + window.scrollY - safeTop - fallbackGap,
      );
    }
    return 0;
  };

  const getBlock1ScrollTop = () => getSeamScrollTop(blockSeamTopRef.current, blockSimRef.current, 40);

  const getBlock2ScrollTop = () =>
    getSeamScrollTop(blockSeamBottomRef.current, blockCompassRef.current, 40);

  const computeActiveBlock = (): 0 | 1 | 2 => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    if (maxScroll <= 16 || y <= 24) return 0;
    if (y >= maxScroll - 28) return 2;
    const seam1 = Math.min(getBlock1ScrollTop(), maxScroll);
    const seam2 = Math.min(getBlock2ScrollTop(), maxScroll);
    const topThreshold = Math.max(24, seam1 * 0.5);
    const bottomThreshold = seam1 + Math.max(40, (seam2 - seam1) * 0.5);
    if (y < topThreshold) return 0;
    if (y < bottomThreshold) return 1;
    return 2;
  };

  const scrollToBlock = (blockIndex: 0 | 1 | 2, behavior: ScrollBehavior = 'smooth') => {
    if (blockIndex === 0) {
      window.scrollTo({ top: 0, behavior });
      setActiveBlock(0);
      return;
    }
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (blockIndex === 1) {
      const clamped = Math.min(getBlock1ScrollTop(), maxScroll);
      const topOffset = activeBlock === 2 && clamped >= window.scrollY - 28 ? 0 : clamped;
      window.scrollTo({ top: topOffset, behavior });
      setActiveBlock(topOffset <= 24 ? 0 : 1);
      return;
    }
    const topOffset = Math.min(getBlock2ScrollTop(), maxScroll);
    window.scrollTo({ top: topOffset, behavior });
    setActiveBlock(2);
  };

  // Ocultar flechas flotantes automáticamente si al minimizar bloques todo cabe ya en pantalla sin scroll
  // y resincronizar activeBlock cuando cambia la altura de la página (Sencillo ↔ Detallado, plegar/desplegar, resize)
  const [pageNeedsScroll, setPageNeedsScroll] = useState<boolean>(true);
  useEffect(() => {
    const syncLayoutAndBlock = () => {
      const overflow = document.documentElement.scrollHeight - window.innerHeight;
      setPageNeedsScroll(overflow > 56);
      setActiveBlock(computeActiveBlock());
    };
    const raf = requestAnimationFrame(syncLayoutAndBlock);
    const timer = setTimeout(syncLayoutAndBlock, 180);
    window.addEventListener('resize', syncLayoutAndBlock);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('resize', syncLayoutAndBlock);
    };
  }, [
    collapsedOptimal,
    collapsedCompass,
    collapsedMetrics,
    simpleOptimal,
    simpleSimulator,
    simpleCompass,
    simpleMetrics,
    welcomeTourOpen,
    nightActivityId,
  ]);

  // Al iniciar la pantalla de Inicio, encuadrar automáticamente la junta 0↔1 (flecha ↑ visible arriba) + Bloque 1
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (window.scrollY < 16 && blockSimRef.current) {
          const rect = blockSimRef.current.getBoundingClientRect();
          if (!settings.collapsedHomeBlocks?.optimal && rect.bottom > window.innerHeight - 64) {
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            const topOffset = Math.min(getBlock1ScrollTop(), maxScroll);
            window.scrollTo({ top: topOffset, behavior: 'auto' });
            setActiveBlock(1);
          } else {
            setActiveBlock(0);
          }
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  // Detectar en qué bloque está el usuario al hacer scroll manual para actualizar las flechas ↑ / ↓
  useEffect(() => {
    const onScroll = () => {
      if (!blockSimRef.current && !blockCompassRef.current) return;
      setActiveBlock(computeActiveBlock());
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Reloj en tiempo real: actualiza cada 15s (solo en primer plano) y al desbloquear la pantalla
  useEffect(() => {
    const syncNow = () => {
      if (document.visibilityState === 'hidden') return;
      setLiveNowUtcMs(Date.now());
    };
    const interval = setInterval(syncNow, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') setLiveNowUtcMs(Date.now());
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Cuando está activo el modo "En Vivo", mantener el cursor enganchado al reloj real y dentro de la vista
  useEffect(() => {
    if (isLiveTracking && nowIndex !== null) {
      setSelectedIndex(nowIndex);
      setViewStartIndex((prev) => {
        if (nowIndex < prev || nowIndex > prev + VISIBLE_STEPS) {
          return Math.max(0, Math.min(maxViewStart, nowIndex - Math.floor(VISIBLE_STEPS * 0.5)));
        }
        return prev;
      });
    } else if (isLiveTracking && nowIndex === null) {
      setIsLiveTracking(false);
    }
  }, [isLiveTracking, nowIndex, maxViewStart]);

  // Al iniciar, cambiar de fecha/ubicación o saltar desde Planificador/Calendario/Deep Link:
  // - Si hay salto explícito (jumpToUtcMs), ir a esa hora exacta y NO resetear al limpiarse jumpToUtcMs.
  // - Si cambia la fecha o ubicación sin salto explícito, orientar en "Ahora" (hoy) o Ventana Óptima (futuro).
  const lastJumpContextKeyRef = useRef<string>('');
  useEffect(() => {
    const contextKey = `${selectedDateIso}|${location.id}|${viewingToday}`;
    if (jumpToUtcMs !== null) {
      let closest = defaultViewStart;
      let bestDiff = Infinity;
      extendedEvaluations.forEach((e, idx) => {
        const diff = Math.abs(e.timestampUtcMs - jumpToUtcMs);
        if (diff < bestDiff) {
          bestDiff = diff;
          closest = idx;
        }
      });
      setIsLiveTracking(false);
      const targetViewStart =
        closest < defaultViewStart || closest > defaultViewStart + VISIBLE_STEPS
          ? Math.max(0, Math.min(maxViewStart, closest - Math.floor(VISIBLE_STEPS * 0.45)))
          : defaultViewStart;
      setViewStartIndex(targetViewStart);
      setSelectedIndex(closest);
      setExactMomentUtcMs(jumpToUtcMs);
      lastJumpContextKeyRef.current = contextKey;
      clearJumpToUtcMs();
      return;
    }

    if (lastJumpContextKeyRef.current === contextKey) {
      return;
    }
    lastJumpContextKeyRef.current = contextKey;

    setIsLiveTracking(false);
    setExactMomentUtcMs(null);
    const currentNowIdx = nowIndexRef.current;
    if (viewingToday && currentNowIdx !== null) {
      const nextViewStart =
        currentNowIdx < defaultViewStart + 4 ||
        currentNowIdx > defaultViewStart + VISIBLE_STEPS - 12
          ? Math.max(0, Math.min(maxViewStart, currentNowIdx - Math.floor(VISIBLE_STEPS * 0.45)))
          : defaultViewStart;
      setViewStartIndex(nextViewStart);
      setSelectedIndex(currentNowIdx);
    } else {
      setViewStartIndex(defaultViewStart);
      setSelectedIndex(optimalStartIndexRef.current);
    }
  }, [
    selectedDateIso,
    location.id,
    viewingToday,
    jumpToUtcMs,
    clearJumpToUtcMs,
    defaultViewStart,
    maxViewStart,
  ]);

  // Scroll acotado al rango real de extendedEvaluations (Básico: hasta fin de la 3.ª noche; Pro: libre).
  const handlePanViewStart = (nextStart: number) => {
    const clampedStart = Math.max(0, Math.min(maxViewStart, nextStart));
    setViewStartIndex(clampedStart);
    setSelectedIndex((prev) => {
      const clampedSel = Math.max(clampedStart, Math.min(clampedStart + VISIBLE_STEPS, prev));
      if (clampedSel !== prev && isLiveTracking) {
        setIsLiveTracking(false);
      }
      return clampedSel;
    });
  };

  const handleManualScrub = (nextGlobalIdx: number) => {
    if (isLiveTracking) setIsLiveTracking(false);
    if (exactMomentUtcMs !== null) setExactMomentUtcMs(null);
    const clamped = Math.max(0, Math.min(extendedEvaluations.length - 1, nextGlobalIdx));
    setSelectedIndex(clamped);
    if (clamped !== lastHapticIdxRef.current) {
      lastHapticIdxRef.current = clamped;
      triggerSubtleHaptic();
    }
  };

  // Al pulsar "Iniciar actividad", forzar el simulador al modo "Ahora" (en vivo) incluso en plan gratuito
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLockNow = () => {
      if (nowIndex === null) return;
      const now = Date.now();
      setExactMomentUtcMs(null);
      setLiveNowUtcMs(now);
      setIsLiveTracking(true);
      setSelectedIndex(nowIndex);
      setViewStartIndex((prev) => {
        if (nowIndex < prev + 4 || nowIndex > prev + VISIBLE_STEPS - 24) {
          return Math.max(0, Math.min(maxViewStart, nowIndex - Math.floor(VISIBLE_STEPS * 0.55)));
        }
        return prev;
      });
    };
    window.addEventListener('mw-lock-simulator-now', onLockNow);
    return () => window.removeEventListener('mw-lock-simulator-now', onLockNow);
  }, [nowIndex, maxViewStart]);

  const handleToggleLiveNow = () => {
    if (nowIndex === null) return;
    const now = Date.now();
    setExactMomentUtcMs(null);
    setLiveNowUtcMs(now);
    // En plan Básico, volver al botón "Ahora" SIEMPRE funciona gratis sin muro de pago;
    // en Pro además mantiene el enganche en vivo cada 15 s.
    setIsLiveTracking(isPro);
    setSelectedIndex(nowIndex);
    // Si "Ahora" está muy pegado al borde derecho (ej. 11:00h), dar al menos 6h de margen visible hacia el día
    setViewStartIndex((prev) => {
      if (nowIndex < prev + 4 || nowIndex > prev + VISIBLE_STEPS - 24) {
        return Math.max(0, Math.min(maxViewStart, nowIndex - Math.floor(VISIBLE_STEPS * 0.55)));
      }
      return prev;
    });
    triggerSubtleHaptic();
  };

  // Cerrar modales locales de Inicio al pulsar el botón/gesto Atrás de Android
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onAndroidBack = (e: Event) => {
      if (shareModalOpen) {
        e.preventDefault();
        setShareModalOpen(false);
        return;
      }
      if (moonHeroZoomOpen) {
        e.preventDefault();
        setMoonHeroZoomOpen(false);
        return;
      }
      if (zoomDetail) {
        e.preventDefault();
        setZoomDetail(null);
      }
    };
    window.addEventListener('mw-android-back', onAndroidBack);
    return () => window.removeEventListener('mw-android-back', onAndroidBack);
  }, [shareModalOpen, moonHeroZoomOpen, zoomDetail]);

  // Sincronización con el Tour Interactivo de Bienvenida (scroll limpio + demo reversible de slider y pan del arco)
  const tourSavedIdxRef = useRef<number | null>(null);
  const tourSavedViewStartRef = useRef<number | null>(null);
  const selectedIndexRef = useRef<number>(selectedIndex);
  selectedIndexRef.current = selectedIndex;
  const viewStartIndexRef = useRef<number>(viewStartIndex);
  viewStartIndexRef.current = viewStartIndex;

  useEffect(() => {
    let demoInterval: ReturnType<typeof setInterval> | null = null;
    let panInterval: ReturnType<typeof setInterval> | null = null;

    const onTourScrollBlock = (evt: Event) => {
      const detail = (evt as CustomEvent<{ block?: 0 | 1 | 2 }>).detail;
      if (detail?.block === 0 || detail?.block === 1 || detail?.block === 2) {
        scrollToBlock(detail.block, 'smooth');
      }
    };

    const onTourScrollTarget = (evt: Event) => {
      const target = (evt as CustomEvent<{ target?: string }>).detail?.target;
      if (!target) return;
      const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
      if (!el) return;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const safeTop = getSafeTopOffset();
      const topOffset = Math.max(0, Math.min(maxScroll, el.getBoundingClientRect().top + window.scrollY - safeTop - 10));
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
      if (target === 'simulator') setActiveBlock(1);
      else if (target === 'compass-block') setActiveBlock(2);
    };

    const onTourDemoScrub = (evt: Event) => {
      const active = Boolean((evt as CustomEvent<{ active?: boolean }>).detail?.active);
      if (demoInterval) {
        clearInterval(demoInterval);
        demoInterval = null;
      }
      if (active) {
        if (tourSavedIdxRef.current === null) {
          tourSavedIdxRef.current = selectedIndexRef.current;
        }
        const baseIdx = tourSavedIdxRef.current;
        const maxAllowed = Math.min(
          extendedEvaluations.length - 1,
          defaultViewStart + VISIBLE_STEPS,
        );
        const minAllowed = defaultViewStart;
        const spanForward = maxAllowed - baseIdx >= 20;
        const dir = spanForward ? 1 : -1;
        let step = 0;
        const maxSteps = 20;
        demoInterval = setInterval(() => {
          step += 1;
          const phase = step <= maxSteps ? step : Math.max(0, maxSteps * 2 - step);
          const next = Math.max(minAllowed, Math.min(maxAllowed, baseIdx + dir * phase));
          setSelectedIndex(next);
          if (step >= maxSteps * 2) {
            step = 0;
          }
        }, 120);
      } else if (tourSavedIdxRef.current !== null) {
        setSelectedIndex(tourSavedIdxRef.current);
        tourSavedIdxRef.current = null;
      }
    };

    const onTourDemoPan = (evt: Event) => {
      const active = Boolean((evt as CustomEvent<{ active?: boolean }>).detail?.active);
      if (panInterval) {
        clearInterval(panInterval);
        panInterval = null;
      }
      if (active) {
        if (tourSavedViewStartRef.current === null) {
          tourSavedViewStartRef.current = viewStartIndexRef.current;
        }
        if (tourSavedIdxRef.current === null) {
          tourSavedIdxRef.current = selectedIndexRef.current;
        }
        const baseStart = tourSavedViewStartRef.current;
        const baseSel = tourSavedIdxRef.current;
        let step = 0;
        const maxPan = 40; // ~10h hacia adelante y vuelta suave para ver cambiar el día
        panInterval = setInterval(() => {
          step += 2;
          const phase = step <= maxPan ? step : Math.max(0, maxPan * 2 - step);
          const nextStart = Math.max(0, Math.min(maxViewStart, baseStart + phase));
          setViewStartIndex(nextStart);
          setSelectedIndex(Math.max(nextStart, Math.min(nextStart + VISIBLE_STEPS, baseSel + phase)));
          if (step >= maxPan * 2) {
            step = 0;
          }
        }, 130);
      } else {
        if (tourSavedViewStartRef.current !== null) {
          setViewStartIndex(tourSavedViewStartRef.current);
          tourSavedViewStartRef.current = null;
        }
        if (tourSavedIdxRef.current !== null) {
          setSelectedIndex(tourSavedIdxRef.current);
          tourSavedIdxRef.current = null;
        }
      }
    };

    window.addEventListener('mw-tour-scroll-block', onTourScrollBlock);
    window.addEventListener('mw-tour-scroll-target', onTourScrollTarget);
    window.addEventListener('mw-tour-demo-scrub', onTourDemoScrub);
    window.addEventListener('mw-tour-demo-pan', onTourDemoPan);
    return () => {
      if (demoInterval) clearInterval(demoInterval);
      if (panInterval) clearInterval(panInterval);
      window.removeEventListener('mw-tour-scroll-block', onTourScrollBlock);
      window.removeEventListener('mw-tour-scroll-target', onTourScrollTarget);
      window.removeEventListener('mw-tour-demo-scrub', onTourDemoScrub);
      window.removeEventListener('mw-tour-demo-pan', onTourDemoPan);
      if (tourSavedViewStartRef.current !== null) {
        setViewStartIndex(tourSavedViewStartRef.current);
        tourSavedViewStartRef.current = null;
      }
      if (tourSavedIdxRef.current !== null) {
        setSelectedIndex(tourSavedIdxRef.current);
        tourSavedIdxRef.current = null;
      }
    };
  }, [defaultViewStart, maxViewStart, extendedEvaluations.length]);

  const handleJumpToOptimalStart = () => {
    setIsLiveTracking(false);
    setExactMomentUtcMs(null);
    setViewStartIndex(defaultViewStart);
    setSelectedIndex(optimalStartIndex);
    triggerSubtleHaptic();
  };

  const handleJumpToNowFree = () => {
    if (nowIndex === null) return;
    setIsLiveTracking(false);
    setExactMomentUtcMs(null);
    setViewStartIndex(computeNowViewStart(nowIndex));
    setSelectedIndex(nowIndex);
    triggerSubtleHaptic();
  };

  const handleJumpToExactEventUtc = (utcMs: number) => {
    let closest = defaultViewStart;
    let bestDiff = Infinity;
    extendedEvaluations.forEach((e, idx) => {
      const diff = Math.abs(e.timestampUtcMs - utcMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = idx;
      }
    });
    const targetViewStart =
      closest < defaultViewStart || closest > defaultViewStart + VISIBLE_STEPS
        ? Math.max(0, Math.min(maxViewStart, closest - Math.floor(VISIBLE_STEPS * 0.45)))
        : defaultViewStart;
    setIsLiveTracking(false);
    setViewStartIndex(targetViewStart);
    setSelectedIndex(closest);
    setExactMomentUtcMs(utcMs);
    triggerSubtleHaptic();
    scrollToBlock(1, 'smooth');
  };

  const safeViewStart = Math.max(0, Math.min(maxViewStart, viewStartIndex));
  const viewEndIndex = Math.min(extendedEvaluations.length - 1, safeViewStart + VISIBLE_STEPS);
  const safeIdx = Math.max(safeViewStart, Math.min(viewEndIndex, selectedIndex));
  const isPannedAway = safeViewStart !== defaultViewStart;
  const isAtOptimalStart =
    Boolean(activeWindow) && Math.abs(safeIdx - optimalStartIndex) <= 1 && !isLiveTracking;

  const handleToggleOptimalVsNow = (scrollToSim = false) => {
    if (isAtOptimalStart && nowIndex !== null) {
      handleJumpToNowFree();
    } else {
      handleJumpToOptimalStart();
    }
    if (scrollToSim) {
      scrollToBlock(1, 'smooth');
    }
  };

  // En modo "En Vivo" o al saltar a un instante exacto de efeméride (ej. máximo de eclipse solar/lunar),
  // calcular posición lunar y meteo para el minuto exacto sin perder el grid de 15 min del slider.
  const current: HourlyMoonEvaluation = useMemo(() => {
    const exactTs =
      isLiveTracking && nowIndex !== null
        ? liveNowUtcMs
        : exactMomentUtcMs;
    if (exactTs !== null) {
      const exactMoon = getMoonDataAt(
        exactTs,
        location.latitude,
        location.longitude,
        forecast.events,
        settings.twilightThresholdDeg,
      );
      const { weather } = interpolateWeatherAt(weatherResult.hourly, exactTs);
      return calculateMoonWalkingScore(exactMoon, weather, {
        twilightThresholdDeg: settings.twilightThresholdDeg,
      });
    }
    return extendedEvaluations[safeIdx] ?? forecast.evaluations[0];
  }, [
    isLiveTracking,
    nowIndex,
    liveNowUtcMs,
    exactMomentUtcMs,
    location.latitude,
    location.longitude,
    forecast.events,
    forecast.evaluations,
    extendedEvaluations,
    settings.twilightThresholdDeg,
    lang,
    weatherResult.hourly,
    safeIdx,
  ]);

  // Sincronizar instante actual del simulador en el store global (para el modal inteligente de calendario)
  useEffect(() => {
    setSimulatorSelectedUtcMs(current.timestampUtcMs);
  }, [current.timestampUtcMs, setSimulatorSelectedUtcMs]);

  // Azimut exacto de salida y puesta para los marcadores del borde de la brújula
  const { riseAzimuth, setAzimuth } = useMemo(() => {
    const riseAz = forecast.events.moonriseUtcMs
      ? getMoonPosition(forecast.events.moonriseUtcMs, location.latitude, location.longitude).azimuthDeg
      : null;
    const setAz = forecast.events.moonsetUtcMs
      ? getMoonPosition(forecast.events.moonsetUtcMs, location.latitude, location.longitude).azimuthDeg
      : null;
    return { riseAzimuth: riseAz, setAzimuth: setAz };
  }, [forecast.events.moonriseUtcMs, forecast.events.moonsetUtcMs, location.latitude, location.longitude]);

  const cacheBadge = formatCacheAgeBadge(
    forecast.dataSource,
    forecast.updatedAtUtcMs,
    Date.now(),
    lang,
  );
  const vetoMessage =
    current.breakdown.vetoReason === 'none' ? null : t.vetos[current.breakdown.vetoReason];

  const trendText = t.trends[current.moon.position.trend];

  // 1.1 Mejor noche alternativa de la semana si hoy es floja (< 65)
  const betterWeekNight = useMemo(() => {
    const todayScore = activeWindow?.averageScore ?? 0;
    if (!viewingToday || todayScore >= 65) return null;
    const week = moonNightRepository.buildMultiDaySummaries({
      latitude: location.latitude,
      longitude: location.longitude,
      daysCount: 7,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      weatherResult,
    });
    let best = null;
    for (const day of week) {
      if (day.dayOffset === 0) continue;
      if (!best || day.averageWindowScore > best.averageWindowScore) {
        best = day;
      }
    }
    if (!best || best.averageWindowScore < todayScore + 10) return null;
    return best;
  }, [
    viewingToday,
    activeWindow?.averageScore,
    location.latitude,
    location.longitude,
    settings.twilightThresholdDeg,
    weatherResult,
  ]);

  // 2.3 Eventos celestes y Hora Dorada / Azul para la noche activa
  const simulatorEphemerisMarkers = useMemo(() => {
    if (extendedEvaluations.length === 0) return [];
    const seenDates = new Set<string>();
    const allEvents = [];
    for (let i = 0; i < extendedEvaluations.length; i += 4) {
      const ts = extendedEvaluations[i].timestampUtcMs;
      const dateIso = getLocalDateKey(ts);
      if (seenDates.has(dateIso)) continue;
      seenDates.add(dateIso);
      const dayEvents = getCelestialEventsForNight({
        dateIso,
        midNightUtcMs: parseDateIsoAtNoon(dateIso).getTime() + 11 * 3_600_000,
        latitude: location.latitude,
        longitude: location.longitude,
        prefs: settings.celestialEvents,
        lang,
      });
      allEvents.push(...dayEvents);
    }
    return toSimulatorEphemerisMarkers(allEvents);
  }, [
    extendedEvaluations,
    location.latitude,
    location.longitude,
    settings.celestialEvents,
    lang,
  ]);

  const nightCelestialEvents = useMemo(() => {
    const fallbackMidUtcMs = (forecast.bounds.startUtcMs + forecast.bounds.endUtcMs) / 2;
    const activeTs = current?.timestampUtcMs ?? fallbackMidUtcMs;
    const activeDateIso = getLocalDateKey(activeTs);
    return getCelestialEventsForNight({
      dateIso: activeDateIso,
      midNightUtcMs:
        activeDateIso === forecast.bounds.nightDateKey
          ? fallbackMidUtcMs
          : parseDateIsoAtNoon(activeDateIso).getTime() + 11 * 3_600_000,
      latitude: location.latitude,
      longitude: location.longitude,
      prefs: settings.celestialEvents,
      lang,
    });
  }, [
    current?.timestampUtcMs,
    forecast.bounds.nightDateKey,
    forecast.bounds.startUtcMs,
    forecast.bounds.endUtcMs,
    location.latitude,
    location.longitude,
    settings.celestialEvents,
    lang,
  ]);

  const activeWindowEphemeris = useMemo<SimulatorEphemerisMarker | null>(() => {
    if (extendedEvaluations.length === 0 || simulatorEphemerisMarkers.length === 0) return null;
    const startTs = extendedEvaluations[safeViewStart]?.timestampUtcMs ?? -Infinity;
    const endIdx = Math.min(extendedEvaluations.length - 1, safeViewStart + VISIBLE_STEPS);
    const endTs = extendedEvaluations[endIdx]?.timestampUtcMs ?? Infinity;
    for (const mk of simulatorEphemerisMarkers) {
      if (mk.timestampUtcMs >= startTs && mk.timestampUtcMs <= endTs) {
        return mk;
      }
    }
    return null;
  }, [extendedEvaluations, simulatorEphemerisMarkers, safeViewStart]);

  const openEphemerisZoom = (marker: SimulatorEphemerisMarker) => {
    const eventTimeStr = formatLocalTime(marker.timestampUtcMs, lang);
    const eventDateStr = formatLocalShortDate(marker.timestampUtcMs, lang);
    setZoomDetail({
      title: marker.fullLabel,
      badge: eventDateStr,
      accentColor: marker.color,
      primaryValue: eventTimeStr,
      rows: [
        {
          label: ephemerisDetailStrings.dateTimeLabel,
          value: `${eventDateStr} · ${eventTimeStr}`,
        },
        ...(marker.detail
          ? [
              {
                label: ephemerisDetailStrings.detailsLabel,
                value: marker.detail,
                highlight: true,
              },
            ]
          : []),
      ],
      bodyText: ephemerisDetailStrings.kindDescriptions[marker.kind],
    });
  };

  const goldenBlueHours = useMemo(() => {
    if (!settings.celestialEvents.goldenBlueHour) return null;
    return computeGoldenAndBlueHours(
      forecast.bounds.startUtcMs,
      forecast.bounds.endUtcMs,
      location.latitude,
      location.longitude,
      lang,
    );
  }, [
    settings.celestialEvents.goldenBlueHour,
    forecast.bounds.startUtcMs,
    forecast.bounds.endUtcMs,
    location.latitude,
    location.longitude,
    lang,
  ]);

  // 2.1 Máscara de relieve local en el azimut actual de la Luna
  const currentTerrainMaskDeg = getHorizonMaskDeg(
    current.moon.position.azimuthDeg,
    effectiveTerrainMode,
    horizonProfile,
  );
  const isMoonBehindTerrain =
    currentTerrainMaskDeg >= 1 &&
    current.moon.position.altitudeDeg > 0 &&
    current.moon.position.altitudeDeg < currentTerrainMaskDeg;

  // Simulación de eclipse lunar y eclipse solar en tiempo real para el instante actual del simulador
  const currentEclipseState = useMemo(
    () => getLunarEclipseStateAt(current.timestampUtcMs),
    [current.timestampUtcMs],
  );
  const currentSolarEclipseState = useMemo(
    () =>
      getSolarEclipseStateAt(
        current.timestampUtcMs,
        location.latitude,
        location.longitude,
      ),
    [current.timestampUtcMs, location.latitude, location.longitude],
  );
  const isSolarEclipseVisibleNow =
    currentSolarEclipseState.obscuration >= 0.01 &&
    (currentSolarEclipseState.stage === 'partial' ||
      currentSolarEclipseState.stage === 'annular' ||
      currentSolarEclipseState.stage === 'total');
  const currentSolarProximity = useMemo(
    () =>
      getSolarProximitySafetyForEvaluation(
        current,
        location.latitude,
        location.longitude,
        currentSolarEclipseState,
      ),
    [current, location.latitude, location.longitude, currentSolarEclipseState],
  );

  // Fotometría natural continua (Luna + estrellas + crepúsculo) y dirección solar (amanecer vs anochecer)
  const currentNaturalLight = calculateNaturalNightLight(
    current.moon,
    current.weather,
    settings.twilightThresholdDeg,
  );
  const nextSunAlt = extendedEvaluations[selectedIndex + 1]?.moon.sunAltitudeDeg;
  const prevSunAlt = extendedEvaluations[selectedIndex - 1]?.moon.sunAltitudeDeg;
  const isSunRisingNow =
    typeof nextSunAlt === 'number'
      ? nextSunAlt >= current.moon.sunAltitudeDeg
      : typeof prevSunAlt === 'number'
        ? current.moon.sunAltitudeDeg >= prevSunAlt
        : true;
  const isTwilightNoMoonNow =
    current.moon.position.altitudeDeg <= 0 && currentNaturalLight.isTwilight;
  const isDaytimeNoMoonNow =
    current.moon.position.altitudeDeg <= 0 && currentNaturalLight.isDaytime;

  // Condiciones de nieve e isoterma 0 °C (Open-Meteo opcional, 0 €/mes, cache 3h) + presencia honesta de nieve
  const snowAtCurrent = useMemo(
    () => lookupSnowConditionsAt(snowSeries, current.timestampUtcMs),
    [snowSeries, current.timestampUtcMs],
  );
  const snowPresence = useMemo(
    () =>
      assessSnowPresence({
        snowDepthM: snowAtCurrent.snowDepthM,
        snowfall24hCm: snowAtCurrent.snowfall24hCm,
        modelElevationM: snowAtCurrent.modelElevationM,
        freezingLevelHeightM: snowAtCurrent.freezingLevelHeightM,
        routeMaxElevationM: linkedRoute?.maxElevationM ?? null,
      }),
    [snowAtCurrent, linkedRoute?.maxElevationM],
  );
  const snowCoverEffective =
    snowActivityPrefOn && (snowPresence.status !== 'absent' || forceSnowOverride);

  const marineAtCurrent = useMemo(
    () => lookupMarineConditionsAt(marineSeries, current.timestampUtcMs),
    [marineSeries, current.timestampUtcMs],
  );
  const marineBonusPct =
    nightActivityId === 'marine_night' &&
    !isSolarEclipseVisibleNow &&
    !current.daytimeVisibility &&
    !currentNaturalLight.isDaytime &&
    !current.weather.isSevereWeather
      ? computeMarineMoonPathBonusPct({
          marineConfirmed: marineAtCurrent.status === 'active',
          moonAltitudeDeg: current.moon.position.altitudeDeg,
          baseLightPct: currentNaturalLight.totalOptimalRefPercent,
          waveHeightM: marineAtCurrent.waveHeightM,
          cloudsPct: current.weather.cloudsPercent,
          fogPercent: current.weather.fogPercent,
          visibilityM: current.weather.visibilityMeters,
        })
      : 0;

  // Sobreiluminación refleja por nieve sobre la luz natural real (arranca donde acaba el arco base;
  // desactivada en eclipse, día, estrellas, tormenta severa o cuando no consta nieve real)
  const overIllumPct =
    snowCoverEffective &&
    current.moon.position.altitudeDeg > 0 &&
    !isSolarEclipseVisibleNow &&
    !current.daytimeVisibility &&
    !currentNaturalLight.isDaytime &&
    !current.weather.isSevereWeather &&
    nightActivityId !== 'stars_aurora'
      ? (() => {
          const basePct = Math.round(currentNaturalLight.totalOptimalRefPercent);
          return Math.min(
            40,
            Math.max(0, Math.round(computeSnowAdjustedLightPct(basePct, true, false) - basePct)),
          );
        })()
      : 0;
  const ringBonusPct = nightActivityId === 'marine_night' ? marineBonusPct : overIllumPct;
  const ringBonusTone: 'snow' | 'water' =
    nightActivityId === 'marine_night' ? 'water' : 'snow';
  const past24hStats = useMemo(() => {
    const startMs = current.timestampUtcMs - 24 * 3_600_000;
    let maxTemp: number | null = null;
    for (const ev of extendedEvaluations) {
      if (ev.timestampUtcMs < startMs || ev.timestampUtcMs > current.timestampUtcMs) continue;
      if (ev.weather.hasRealWeather === false) continue;
      if (maxTemp === null || ev.weather.temperatureC > maxTemp) {
        maxTemp = ev.weather.temperatureC;
      }
    }
    return {
      past24hMaxTempC: maxTemp,
      past24hPrecipMm: computePrecipAccum24h(extendedEvaluations, current.timestampUtcMs),
    };
  }, [extendedEvaluations, current.timestampUtcMs]);

  const pressureTrend3hHpa = useMemo(
    () =>
      computePressureTrend3hHpa(
        extendedEvaluations,
        current.timestampUtcMs,
        current.weather.pressureHpa,
      ),
    [extendedEvaluations, current.timestampUtcMs, current.weather.pressureHpa],
  );

  const instantRisk = useMemo(
    () =>
      evaluateInstantActivityRisk({
        targetActivity: nightActivityId,
        intensity: nightIntensity,
        experience: nightExperience,
        snowActive: snowCoverEffective,
        hasRealWeather: current.weather.hasRealWeather !== false,
        isSevereWeather: Boolean(current.weather.isSevereWeather),
        tempC: current.weather.temperatureC,
        feelsLikeC:
          current.weather.feelsLikeC ??
          calculateFeelsLikeC(
            current.weather.temperatureC,
            current.weather.windSpeedMs,
            current.weather.relativeHumidityPercent,
          ),
        windMs: current.weather.windSpeedMs,
        humidityPct: current.weather.relativeHumidityPercent,
        visibilityM: current.weather.visibilityMeters,
        cloudsPct: current.weather.cloudsPercent,
        fogPercent: current.weather.fogPercent,
        precipMm: current.weather.precipitationMm,
        past24hMaxTempC: past24hStats.past24hMaxTempC,
        past24hPrecipMm: past24hStats.past24hPrecipMm,
        groundLightPct: currentNaturalLight.totalOptimalRefPercent,
        sunAltitudeDeg: current.moon.sunAltitudeDeg,
        freezingLevelHeightM: snowAtCurrent.freezingLevelHeightM ?? null,
        snowDepthM: snowAtCurrent.snowDepthM ?? null,
        snowfall24hCm: snowAtCurrent.snowfall24hCm ?? null,
        snowDepthDelta24hCm: snowAtCurrent.snowDepthDelta24hCm ?? null,
        rainOnSnowRisk: snowAtCurrent.rainOnSnowRisk,
        soilTemp0cmC: snowAtCurrent.soilTemperature0cmC ?? null,
        modelElevationM: snowAtCurrent.modelElevationM ?? null,
        routeDistanceKm: linkedRoute?.distanceKm ?? null,
        routeMinElevationM: linkedRoute?.minElevationM ?? null,
        routeMaxElevationM: linkedRoute?.maxElevationM ?? null,
        slopeSummary: linkedRoute?.slopeSummary ?? null,
        avalancheDangerLevel:
          avalancheSnap?.status === 'active' ? avalancheSnap.dangerLevel : null,
        pressureTrend3hHpa,
        marineWaveHeightM: marineAtCurrent.status === 'active' ? (marineAtCurrent.waveHeightM ?? null) : null,
        marineWavePeriodS: marineAtCurrent.status === 'active' ? (marineAtCurrent.wavePeriodS ?? null) : null,
        marineSeaTempC: marineAtCurrent.status === 'active' ? (marineAtCurrent.seaSurfaceTempC ?? null) : null,
        marineCurrentMs: marineAtCurrent.status === 'active' ? (marineAtCurrent.oceanCurrentMs ?? null) : null,
      }),
    [
      nightActivityId,
      nightIntensity,
      nightExperience,
      snowCoverEffective,
      current,
      past24hStats,
      currentNaturalLight.totalOptimalRefPercent,
      snowAtCurrent,
      linkedRoute,
      avalancheSnap,
      pressureTrend3hHpa,
      marineAtCurrent,
    ],
  );

  const momentNarrative = useMemo(
    () =>
      buildMomentNarrative(
        current,
        {
          temperatureUnit: settings.temperatureUnit,
          windUnit: settings.windUnit,
        },
        lang,
        {
          surfaceHint: instantRisk.surfaceHint,
          lowLightSlipCaveat: instantRisk.lowLightSlipCaveat,
        },
      ),
    [
      current,
      settings.temperatureUnit,
      settings.windUnit,
      lang,
      instantRisk.surfaceHint,
      instantRisk.lowLightSlipCaveat,
    ],
  );

  const openRiskZoom = () => {
    const accent =
      instantRisk.level === 'critical'
        ? '#EF4444'
        : instantRisk.level === 'high'
          ? '#F97316'
          : instantRisk.level === 'partial'
            ? '#94A3B8'
            : instantRisk.level === 'caution'
              ? '#F59E0B'
              : '#22C55E';
    const summitTempFmt =
      instantRisk.summitTempC !== undefined
        ? formatTemperature(instantRisk.summitTempC, settings.temperatureUnit)
        : undefined;
    const rows: { label?: string; value: string; highlight?: boolean }[] = [];
    if (instantRisk.freezingLevelHeightM !== undefined) {
      rows.push({
        label: rg.freezingLevelLabel,
        value: `${instantRisk.freezingLevelHeightM} m`,
      });
    }
    if (instantRisk.snowDepthM !== undefined && instantRisk.snowDepthM > 0) {
      const cm = Math.round(instantRisk.snowDepthM * 100);
      const refElev =
        instantRisk.modelElevationM !== undefined
          ? ` (${rg.snowRefElevationLabel(instantRisk.modelElevationM)})`
          : '';
      rows.push({
        label: rg.snowDepthLabel,
        value: `${cm} cm${refElev}`,
      });
    }
    if (instantRisk.snowfall24hCm !== undefined && instantRisk.snowfall24hCm >= 1) {
      rows.push({
        label: rg.snowFresh24hLabel,
        value: `+${instantRisk.snowfall24hCm} cm`,
        highlight: instantRisk.snowfall24hCm >= 15,
      });
    }
    if (instantRisk.snowDepthDelta24hCm !== undefined && instantRisk.snowDepthDelta24hCm !== 0) {
      const sign = instantRisk.snowDepthDelta24hCm > 0 ? '+' : '';
      rows.push({
        label: rg.snowDelta24hLabel,
        value: `${sign}${instantRisk.snowDepthDelta24hCm} cm`,
      });
    }
    if (instantRisk.soilTemp0cmC !== undefined) {
      rows.push({
        label: rg.soilTempLabel,
        value: formatTemperature(instantRisk.soilTemp0cmC, settings.temperatureUnit),
      });
    }
    if (instantRisk.summitTempC !== undefined) {
      rows.push({
        label: rg.summitTempLabel,
        value: summitTempFmt ?? '—',
        highlight: instantRisk.summitTempC <= 0,
      });
    }
    if (nightActivityId === 'marine_night' && marineAtCurrent.status === 'active') {
      if (marineAtCurrent.waveHeightM !== undefined) {
        const periodStr =
          marineAtCurrent.wavePeriodS !== undefined ? ` · ${marineAtCurrent.wavePeriodS} s` : '';
        rows.push({
          label: rg.marineWaveLabel,
          value: `${marineAtCurrent.waveHeightM.toFixed(1)} m${periodStr}`,
          highlight: marineAtCurrent.waveHeightM >= 1.2,
        });
      }
      if (marineAtCurrent.seaSurfaceTempC !== undefined) {
        rows.push({
          label: rg.marineSeaTempLabel,
          value: formatTemperature(marineAtCurrent.seaSurfaceTempC, settings.temperatureUnit),
          highlight: marineAtCurrent.seaSurfaceTempC <= 12,
        });
      }
      if (marineAtCurrent.oceanCurrentMs !== undefined) {
        rows.push({
          label: rg.marineCurrentLabel,
          value: `${msToKnots(marineAtCurrent.oceanCurrentMs)} kn`,
          highlight: marineAtCurrent.oceanCurrentMs >= 0.75,
        });
      }
    }
    if (avalancheSnap?.status === 'active' && avalancheSnap.dangerLevel) {
      const dl = avalancheSnap.dangerLevel;
      rows.push({
        label: rg.avalancheBulletinLabel,
        value: `${dl}/5 ${rg.avalancheDangerNames[dl]}${avalancheSnap.regionName ? ` · ${avalancheSnap.regionName}` : ''}`,
        highlight: dl >= 3,
      });
    }
    for (const f of instantRisk.factors) {
      const fTemp = f.id === 'summit_freeze' ? summitTempFmt : undefined;
      rows.push({
        value: rg.factorDetail(f.id, f.value, fTemp),
        highlight: f.severity === 'danger',
      });
    }
    const notes: string[] = [];
    if (instantRisk.lightRegime === 'day') {
      notes.push(rg.daylightRiskNote);
    } else if (instantRisk.lightRegime === 'twilight') {
      notes.push(rg.twilightRiskNote);
    }
    if (instantRisk.surfaceHint) {
      notes.push(rg.surfaceHintNote(instantRisk.surfaceHint, instantRisk.lowLightSlipCaveat));
    }
    if (instantRisk.noWeatherData) notes.push(rg.noWeatherBody);
    if (instantRisk.centerForecastCaveat) notes.push(rg.centerCaveatLine);
    if (nightActivityId === 'ski_touring' || instantRisk.avalancheSlopeDeg !== undefined) {
      notes.push(
        avalancheSnap?.status === 'active'
          ? rg.avalancheNoticeWithBulletin
          : rg.avalancheNotice,
      );
    }
    if (overIllumPct > 0 && instantRisk.lightRegime !== 'day') {
      const baseLightPct = Math.round(currentNaturalLight.totalOptimalRefPercent);
      notes.push(rg.snowZoomNote(baseLightPct, baseLightPct + overIllumPct));
    }
    if (snowActivityPrefOn && snowPresence.status === 'absent') {
      notes.push(
        forceSnowOverride
          ? rg.snowForcedNote
          : snowPresence.possibleHighAltitudeSnow &&
              snowPresence.modelElevationM !== undefined &&
              snowPresence.routeMaxElevationM !== undefined
            ? rg.noSnowBaseHighPeakChip(snowPresence.modelElevationM, snowPresence.routeMaxElevationM)
            : rg.noSnowHereChip(snowPresence.modelElevationM),
      );
    } else if (snowActivityPrefOn && snowPresence.status === 'unknown') {
      notes.push(rg.noSnowOfflineNote);
    }
    if (nightActivityId === 'marine_night') {
      if (marineBonusPct > 0) notes.push(rg.marineMoonPathNote(marineBonusPct));
      if (marineAtCurrent.status === 'no_marine_data') notes.push(rg.marineNoDataChip);
      else if (marineAtCurrent.status === 'unknown') notes.push(rg.marineOfflineNote);
      notes.push(ap.marineSafetyNotice);
    }
    notes.push(rg.zoomDisclaimer);

    const snowOverrideSection =
      snowActivityPrefOn && snowPresence.status === 'absent' ? (
        <button
          type="button"
          onClick={() => {
            setForceSnowOverride((prev) => !prev);
            setZoomDetail(null);
          }}
          style={{
            width: '100%',
            padding: '9px 12px',
            borderRadius: '11px',
            border: '1px solid var(--mw-border-hero)',
            background: 'var(--mw-surface-subtle)',
            color: 'var(--mw-gold)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {forceSnowOverride ? rg.snowForceDisableBtn : rg.snowForceEnableBtn}
        </button>
      ) : undefined;

    const bulletinSection =
      avalancheSnap && (avalancheSnap.status === 'active' || avalancheSnap.status === 'link_only') ? (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border-hero)',
            background: 'var(--mw-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            fontSize: '12px',
          }}
        >
          <div style={{ fontWeight: 800, color: 'var(--mw-gold)' }}>
            🏔 {rg.avalancheBulletinLabel}
            {avalancheSnap.attribution ? ` · ${avalancheSnap.attribution}` : ''}
          </div>
          {avalancheSnap.regionName && (
            <div style={{ color: 'var(--mw-text-secondary)', fontSize: '11.5px' }}>
              {avalancheSnap.regionName}
              {avalancheSnap.status === 'active' && avalancheSnap.dangerLevel
                ? ` — ${avalancheSnap.dangerLevel}/5 (${rg.avalancheDangerNames[avalancheSnap.dangerLevel]})`
                : avalancheSnap.regionalMaxLevel
                  ? ` — max ${avalancheSnap.regionalMaxLevel}/5`
                  : ''}
            </div>
          )}
          {avalancheSnap.summary && (
            <div style={{ color: 'var(--mw-text-secondary)', fontSize: '11px', lineHeight: 1.32 }}>
              {avalancheSnap.summary}
            </div>
          )}
          <a
            href={avalancheSnap.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--mw-gold)', fontWeight: 700, fontSize: '11.5px', textDecoration: 'underline', marginTop: '2px' }}
          >
            {rg.avalancheOpenOfficial} ↗
          </a>
        </div>
      ) : undefined;

    const riskCustomSection =
      bulletinSection || snowOverrideSection ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {bulletinSection}
          {snowOverrideSection}
        </div>
      ) : undefined;

    openZoom({
      title: rg.zoomTitle,
      badge: `${activeActivityName} · ${rg.levelLongLabels[instantRisk.level]}`,
      accentColor: accent,
      primaryValue: `${instantRisk.percent}%`,
      rows,
      customSection: riskCustomSection,
      customSectionPosition: 'bottom',
      bodyText: notes.join(' '),
    });
  };

  // Línea única fija (sin salto de altura) para el pie de la tarjeta Luna + Score
  const fixedStatusLine =
    isSolarEclipseVisibleNow
      ? currentSolarEclipseState.stage === 'total'
        ? `☀️ ${v12.solarEclipseTotal}`
        : currentSolarEclipseState.stage === 'annular'
          ? `☀️ ${v12.solarEclipseAnnular}`
          : `☀️ ${v12.solarEclipsePartial(Math.round(currentSolarEclipseState.obscuration * 100))}`
      : currentEclipseState.stage === 'total'
        ? `🌑 ${v12.eclipseBloodMoon}`
        : currentEclipseState.stage === 'partial'
          ? `🌑 ${v12.eclipsePartial(Math.round(currentEclipseState.umbraCoverage * 100))}`
          : currentEclipseState.stage === 'penumbral'
            ? `🌑 ${v12.eclipsePenumbral}`
            : current.daytimeVisibility && current.moon.position.altitudeDeg > 0
              ? `${current.daytimeVisibility.label} (${current.daytimeVisibility.visibilityPercent}%)`
              : isTwilightNoMoonNow
                ? isSunRisingNow
                  ? v19.statusDawnRising
                  : v19.statusDuskFalling
                : isDaytimeNoMoonNow
                  ? v19.statusDaytimeNoMoon
                  : isMoonBehindTerrain
                    ? v12.terrainBehindRidge(currentTerrainMaskDeg)
                    : vetoMessage ?? momentNarrative.badge;

  const handleShareInvite = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerSubtleHaptic();
    setShareModalOpen(true);
  };

  const capitalizeWord = (s: string) => (s.length > 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  const openZoom = (detail: ZoomDetailData) => {
    triggerSubtleHaptic();
    setZoomDetail(detail);
  };

  const openOptimalWindowZoom = () => {
    if (!cardWindow) return;
    openZoom({
      title:
        nightActivityId === 'stars_aurora' && starsAuroraWindow
          ? ap.auroraWindowTitle(formatDurationMinutes(effectivePlannedDuration))
          : effectivePlannedDuration !== null
            ? t.optimalWindow.routeTitle(formatDurationMinutes(effectivePlannedDuration))
            : t.optimalWindow.title,
      badge: `${t.optimalWindow.avgScore(cardWindow.averageScore)} · ${formatDurationMinutes(cardWindow.durationMinutes)}`,
      primaryValue: `${formatLocalTime(cardWindow.startUtcMs, lang)} – ${formatLocalTime(cardWindow.endUtcMs, lang)}`,
      rows: [
        {
          label: capitalizeWord(t.common.lightShort),
          value: `${Math.round(cardWindow.averageIlluminationPercent)}%`,
          highlight: true,
        },
        {
          label: capitalizeWord(t.common.cloudsShort),
          value: `${Math.round(cardWindow.averageCloudsPercent)}%`,
        },
      ],
      bodyText: cardWindow.summaryText,
    });
  };

  const openStatusLineZoom = () => {
    if (current.daytimeVisibility && current.moon.position.altitudeDeg > 0) {
      openZoom({
        title: current.daytimeVisibility.isTwilight
          ? t.daytime.twilightPill
          : t.daytime.daytimePill,
        badge: `${current.daytimeVisibility.visibilityPercent}% ${t.daytime.visibleUnit}`,
        accentColor: '#7DD3FC',
        primaryValue: current.daytimeVisibility.label,
        bodyText: current.daytimeVisibility.description,
      });
      return;
    }
    openZoom({
      title: momentNarrative.sectionTitle,
      badge: momentNarrative.badge,
      bodyText: vetoMessage ? `${vetoMessage}. ${momentNarrative.summary}` : momentNarrative.summary,
      chips: momentNarrative.gearChips,
    });
  };

  const openRiseSetZoom = () => {
    const moonRiseStr = current.moon.moonriseUtcMs
      ? formatLocalTime(current.moon.moonriseUtcMs, lang)
      : '--:--';
    const moonSetStr = current.moon.moonsetUtcMs
      ? formatLocalTime(current.moon.moonsetUtcMs, lang)
      : '--:--';
    const sunRiseStr = forecast.events.sunriseUtcMs
      ? formatLocalTime(forecast.events.sunriseUtcMs, lang)
      : '--:--';
    const sunSetStr = forecast.events.sunsetUtcMs
      ? formatLocalTime(forecast.events.sunsetUtcMs, lang)
      : '--:--';
    const darknessText =
      forecast.events.nauticalDuskUtcMs && forecast.events.nauticalDawnUtcMs
        ? t.home.darknessRange(
            formatLocalTime(forecast.events.nauticalDuskUtcMs, lang),
            formatLocalTime(forecast.events.nauticalDawnUtcMs, lang),
          )
        : t.home.operationalNight;

    openZoom({
      title: t.home.riseSet,
      badge: `${t.common.nightOf} ${formatLocalShortDate(forecast.bounds.startUtcMs, lang)}`,
      rows: [
        {
          label: t.common.moonWord,
          value: `↑ ${moonRiseStr}  ·  ↓ ${moonSetStr}`,
          highlight: true,
        },
        {
          label: t.common.sunWord,
          value: `↑ ${sunRiseStr}  ·  ↓ ${sunSetStr}`,
        },
        {
          value: darknessText,
        },
      ],
    });
  };

  const openVisibilitySunZoom = () => {
    const hasRealWeatherNow = current.weather.hasRealWeather !== false;
    const sunAlt = current.moon.sunAltitudeDeg;
    const skyLabel =
      sunAlt > 0
        ? v12.skyStateDay
        : sunAlt > settings.twilightThresholdDeg
          ? v12.skyStateTwilight
          : v12.skyStateNight;
    const visKm = `${(current.weather.visibilityMeters / 1000).toFixed(1)} km`;
    const airClarityValue = !hasRealWeatherNow
      ? `— (${v12.noWeatherDataShort})`
      : current.weather.visibilityMeters < 4000
        ? `${v12.airClarityFog} (~${visKm})`
        : current.weather.visibilityMeters < 10_000
          ? `${v12.airClarityHaze} (~${visKm})`
          : `${v12.airClarityClear} (~${visKm})`;

    openZoom({
      title: v12.visibilityCardTitle,
      badge: `${skyLabel} · ${formatLocalTime(current.timestampUtcMs, lang)}`,
      primaryValue:
        hasRealWeatherNow && current.weather.visibilityMeters < 4000
          ? v12.airClarityFog
          : skyLabel,
      rows: [
        {
          label: t.common.sunWord,
          value: `${skyLabel} (${formatAltitudeDeg(sunAlt)})`,
          highlight: true,
        },
        {
          label: v12.airClarityLabel,
          value: airClarityValue,
        },
        ...(hasRealWeatherNow && typeof current.weather.pressureHpa === 'number'
          ? [
              {
                label: v22.pressureLabel,
                value: (() => {
                  const pRounded = Math.round(current.weather.pressureHpa);
                  const arrow = getPressureTrendArrow(pressureTrend3hHpa);
                  if (pressureTrend3hHpa === null) return `${pRounded} hPa`;
                  const trendText =
                    pressureTrend3hHpa <= -3.5
                      ? v22.pressureTrendRapidDrop
                      : pressureTrend3hHpa <= -2.0
                        ? v22.pressureTrendFalling
                        : pressureTrend3hHpa >= 2.0
                          ? v22.pressureTrendRising
                          : v22.pressureTrendSteady;
                  const deltaStr = `${pressureTrend3hHpa > 0 ? '+' : ''}${pressureTrend3hHpa.toFixed(1)}`;
                  return `${pRounded} hPa ${arrow} (${deltaStr}) · ${trendText}`;
                })(),
              },
            ]
          : []),
        {
          label: capitalizeWord(t.common.lightShort),
          value: `${current.moon.illuminationPercent}%`,
        },
        ...(current.daytimeVisibility && current.moon.position.altitudeDeg > 0
          ? [
              {
                label: v12.scoreZoomDayTitle,
                value: `${current.daytimeVisibility.visibilityPercent}% ${t.daytime.visibleUnit}`,
              },
            ]
          : [
              {
                label: t.home.scoreBreakdown,
                value: t.home.breakdownLine(
                  Math.round(current.breakdown.illuminationComponent),
                  Math.round(current.breakdown.clearSkyComponent),
                  Math.round(current.breakdown.visibilityComponent),
                  Math.round(current.breakdown.altitudeComponent),
                ),
              },
            ]),
      ],
      bodyText: hasRealWeatherNow ? undefined : v12.astroOnlyNote,
    });
  };

  const openCloudsRainZoom = () => {
    const hasRealWeatherNow = current.weather.hasRealWeather !== false;
    const precipTypeNow = hasRealWeatherNow ? getEffectivePrecipitationType(current.weather) : 'none';
    const precipLabel =
      precipTypeNow === 'freezing_rain'
        ? v18.obsFreezingRain
        : precipTypeNow === 'sleet'
          ? v18.obsSleet
          : precipTypeNow === 'snow' || (hasRealWeatherNow && current.weather.temperatureC < 0)
            ? t.common.snowWord
            : t.common.rainWord;
    const pop = current.weather.precipitationProbabilityPercent;
    const mm = current.weather.precipitationMm;
    const atm = decomposeAtmosphereObstruction(current.weather);
    const cloudLabel = atm.isCirrusDominant ? v18.obsCirrus : v18.obsClouds;
    const fogKm = (current.weather.visibilityMeters / 1000).toFixed(1);
    const zoomRows: Array<{ label: string; value: string; highlight?: boolean }> = [
      {
        label: cloudLabel,
        value: hasRealWeatherNow ? `${atm.nonFogCloudsPercent}%` : '—',
        highlight: !atm.isFogDominant,
      },
    ];
    if (hasRealWeatherNow && (atm.fogPercent >= 10 || current.weather.visibilityMeters < 4000)) {
      zoomRows.push({
        label: v18.obsFog,
        value: `${atm.fogPercent}% (~${fogKm} km)`,
        highlight: atm.isFogDominant,
      });
    }
    if (hasRealWeatherNow && atm.cirrusPercent >= 15 && !atm.isCirrusDominant) {
      zoomRows.push({
        label: v18.obsCirrus,
        value: `${atm.cirrusPercent}%`,
      });
    }
    zoomRows.push(
      {
        label: precipLabel,
        value: !hasRealWeatherNow ? '—' : mm >= 0.1 ? `${pop}% · ${mm.toFixed(1)} mm/h` : `${pop}%`,
      },
      {
        label: v12.airClarityLabel,
        value: !hasRealWeatherNow
          ? '—'
          : current.weather.visibilityMeters < 4000
            ? `${v12.airClarityFog} (~${fogKm} km)`
            : current.weather.visibilityMeters < 10_000
              ? `${v12.airClarityHaze} (~${fogKm} km)`
              : `${v12.airClarityClear} (~${fogKm} km)`,
      },
    );
    const primaryParts: string[] = [];
    if (hasRealWeatherNow) {
      if (atm.nonFogCloudsPercent >= 10 || atm.fogPercent < 20) {
        primaryParts.push(`${atm.nonFogCloudsPercent}% ${cloudLabel.toLowerCase()}`);
      }
      if (atm.fogPercent >= 15) {
        primaryParts.push(`${atm.fogPercent}% ${v18.obsFog.toLowerCase()}`);
      }
      if (pop >= 25 || mm >= 0.1) {
        primaryParts.push(`${pop}% ${precipLabel.toLowerCase()}`);
      }
    }
    openZoom({
      title: t.home.cloudsRain,
      badge: hasRealWeatherNow ? t.home.interpolatedOpenMeteo : v12.noWeatherDataShort,
      primaryValue: hasRealWeatherNow ? primaryParts.join(' · ') || `0% ${v18.obsClouds.toLowerCase()}` : '—',
      rows: zoomRows,
      bodyText: hasRealWeatherNow ? undefined : v12.astroOnlyNote,
    });
  };

  const openTempWindZoom = () => {
    const hasRealWeatherNow = current.weather.hasRealWeather !== false;
    const feelsC =
      current.weather.feelsLikeC ??
      calculateFeelsLikeC(
        current.weather.temperatureC,
        current.weather.windSpeedMs,
        current.weather.relativeHumidityPercent,
      );
    const windStr = formatWindWithDirection(
      current.weather.windSpeedMs,
      settings.windUnit,
      current.weather.windFromDirectionDeg,
      lang,
    );
    const windWithDeg =
      typeof current.weather.windFromDirectionDeg === 'number'
        ? `${windStr} (${current.weather.windFromDirectionDeg}°)`
        : windStr;

    openZoom({
      title: t.home.tempWind,
      badge: hasRealWeatherNow ? formatLocalTime(current.timestampUtcMs, lang) : v12.noWeatherDataShort,
      primaryValue: hasRealWeatherNow
        ? `${formatTemperature(current.weather.temperatureC, settings.temperatureUnit)} · ${windStr}`
        : '— · —',
      rows: [
        {
          label: t.settings.temperature,
          value: hasRealWeatherNow
            ? formatTemperature(current.weather.temperatureC, settings.temperatureUnit)
            : '—',
          highlight: true,
        },
        {
          label: v17.feelsLikeLabel,
          value: hasRealWeatherNow ? formatTemperature(feelsC, settings.temperatureUnit) : '—',
        },
        {
          label: t.settings.wind,
          value: hasRealWeatherNow ? windWithDeg : '—',
        },
        ...(hasRealWeatherNow && typeof current.weather.relativeHumidityPercent === 'number'
          ? [
              {
                label: v17.humidityLabel,
                value: `${current.weather.relativeHumidityPercent}%`,
              },
            ]
          : []),
        ...(hasRealWeatherNow && typeof current.weather.dewPointC === 'number'
          ? [
              {
                label: v22.dewPointLabel,
                value: formatTemperature(current.weather.dewPointC, settings.temperatureUnit),
              },
            ]
          : []),
      ],
      bodyText: !hasRealWeatherNow
        ? v12.astroOnlyNote
        : typeof current.weather.dewPointC === 'number' &&
            current.weather.temperatureC - current.weather.dewPointC <= 2.0
          ? v22.dewPointCondensationNote
          : undefined,
    });
  };

  const openScoreExplanationZoom = () => {
    if (isSolarEclipseVisibleNow) {
      const se = currentSolarEclipseState;
      const pct = Math.round(se.obscuration * 100);
      const peakPct = Math.round(se.peakObscuration * 100);
      openZoom({
        title: v12.solarEclipseZoomTitle,
        badge:
          se.stage === 'total'
            ? v12.solarEclipseTotal
            : se.stage === 'annular'
              ? v12.solarEclipseAnnular
              : v12.solarEclipsePartial(pct),
        accentColor: '#FBBF24',
        primaryValue: `${pct}% ${v12.solarEclipseObscUnit}`,
        rows: [
          ...(se.peakUtcMs
            ? [
                {
                  label: v12.eclipsePeakAt(formatLocalTime(se.peakUtcMs, lang)),
                  value: `${peakPct}%`,
                  highlight: true,
                },
              ]
            : []),
          ...(se.partialBeginUtcMs && se.partialEndUtcMs
            ? [
                {
                  label: v12.solarEclipsePill,
                  value: `${formatLocalTime(se.partialBeginUtcMs, lang)} – ${formatLocalTime(se.partialEndUtcMs, lang)}`,
                },
              ]
            : []),
          {
            label: v12.scoreZoomSolarElong,
            value: `${se.angularSeparationDeg.toFixed(2)}°`,
          },
          {
            label: t.common.sunWord,
            value: formatAltitudeDeg(se.sunAltitudeDeg),
          },
        ],
        bodyText: v12.solarEclipseZoomNote,
      });
      return;
    }

    const isDayVis = Boolean(current.daytimeVisibility && current.moon.position.altitudeDeg > 0);
    if (isDayVis && current.daytimeVisibility) {
      const dv = current.daytimeVisibility;
      const f = dv.factors;
      openZoom({
        title: v12.scoreZoomDayTitle,
        badge: `${dv.isTwilight ? t.daytime.twilightPill : t.daytime.daytimePill} · ${dv.label}`,
        accentColor: '#38BDF8',
        primaryValue: `${dv.visibilityPercent}% ${t.daytime.visibleUnit}`,
        rows: [
          {
            label: v12.scoreZoomDaySkyContrast,
            value: f
              ? `${f.skyContrastPercent}% (${t.common.sunWord} ${formatAltitudeDeg(current.moon.sunAltitudeDeg)})`
              : t.home.sunAt(formatAltitudeDeg(current.moon.sunAltitudeDeg)),
            highlight: true,
          },
          {
            label: capitalizeWord(t.common.lightShort),
            value: `${current.moon.illuminationPercent}%${f ? ` · ${v12.scoreZoomSolarElong}: ${f.solarElongationDeg}°` : ''}`,
          },
          ...(f
            ? [
                {
                  label: v12.scoreZoomAirmass,
                  value: `${f.atmosphericTransmissionPercent}% (${formatAltitudeDeg(current.moon.position.altitudeDeg)})`,
                },
                {
                  label: v12.scoreZoomWeatherClarity,
                  value:
                    current.weather.hasRealWeather === false
                      ? `— (${v12.noWeatherDataShort})`
                      : `${f.weatherClarityPercent}% (${current.weather.cloudsPercent}% ${t.common.cloudsShort})`,
                },
              ]
            : []),
        ],
        customSection: dv.isTwilight ? (
          <NaturalNightLightPanel light={currentNaturalLight} moonBelowHorizon={false} />
        ) : undefined,
        customSectionPosition: dv.isTwilight ? 'top' : 'bottom',
        bodyText: `${dv.description} ${v12.scoreZoomDayPhysicsNote}`,
      });
      return;
    }

    const hasRealWeatherNow = current.weather.hasRealWeather !== false;
    const atmNow = decomposeAtmosphereObstruction(current.weather);
    const naturalLight = currentNaturalLight;
    const bd = current.breakdown;
    const skyObsLabel =
      atmNow.fogPercent >= 20 && atmNow.nonFogCloudsPercent >= 10
        ? `${atmNow.nonFogCloudsPercent}% ${atmNow.isCirrusDominant ? v18.obsCirrus.toLowerCase() : v18.obsClouds.toLowerCase()} · ${atmNow.fogPercent}% ${v18.obsFog.toLowerCase()}`
        : atmNow.fogPercent >= 20
          ? `${atmNow.fogPercent}% ${v18.obsFog.toLowerCase()}`
          : `${atmNow.nonFogCloudsPercent}% ${atmNow.isCirrusDominant ? v18.obsCirrus.toLowerCase() : t.common.cloudsShort}`;
    const rows = [
      {
        label: v12.scoreZoomLight,
        value: `+${Math.round(bd.illuminationComponent)} / 45 (${current.moon.illuminationPercent}%)`,
        highlight: true,
      },
      {
        label: v12.scoreZoomClearSky,
        value: hasRealWeatherNow
          ? `+${Math.round(bd.clearSkyComponent)} / 30 (${skyObsLabel})`
          : `+${Math.round(bd.clearSkyComponent)} / 30 (${v12.noWeatherDataShort})`,
      },
      {
        label: v12.scoreZoomAtmosphere,
        value: hasRealWeatherNow
          ? `+${Math.round(bd.visibilityComponent)} / 15 (${current.weather.visibilityMeters < 4000 ? v12.airClarityFog : current.weather.visibilityMeters < 10_000 ? v12.airClarityHaze : v12.airClarityClear})`
          : `+${Math.round(bd.visibilityComponent)} / 15 (${v12.noWeatherDataShort})`,
      },
      {
        label: v12.scoreZoomAltitude,
        value: `+${Math.round(bd.altitudeComponent)} / 10 (${formatAltitudeDeg(current.moon.position.altitudeDeg)})`,
      },
      ...(hasRealWeatherNow && bd.weatherPenalty > 0
        ? [
            {
              label: v12.scoreZoomPenalty,
              value: `-${Math.round(bd.weatherPenalty)} pts`,
            },
          ]
        : []),
    ];

    const isBelowMoonNight = current.moon.position.altitudeDeg <= 0 && !naturalLight.isDayOrBrightTwilight;
    const contextRows = isDaytimeNoMoonNow
      ? [
          {
            label: t.common.sunWord,
            value: formatAltitudeDeg(current.moon.sunAltitudeDeg),
            highlight: true,
          },
          {
            label: v12.scoreZoomAltitude,
            value: formatAltitudeDeg(current.moon.position.altitudeDeg),
          },
          {
            label: v12.scoreZoomClearSky,
            value: hasRealWeatherNow ? skyObsLabel : v12.noWeatherDataShort,
          },
        ]
      : isTwilightNoMoonNow
        ? [
            {
              label: t.common.sunWord,
              value: formatAltitudeDeg(current.moon.sunAltitudeDeg),
              highlight: true,
            },
            {
              label: v12.scoreZoomClearSky,
              value: hasRealWeatherNow ? skyObsLabel : v12.noWeatherDataShort,
            },
            {
              label: v12.scoreZoomAtmosphere,
              value: hasRealWeatherNow
                ? current.weather.visibilityMeters < 4000
                  ? v12.airClarityFog
                  : current.weather.visibilityMeters < 10_000
                    ? v12.airClarityHaze
                    : v12.airClarityClear
                : v12.noWeatherDataShort,
            },
          ]
        : rows;

    openZoom({
      title: isDaytimeNoMoonNow ? v12.scoreZoomDayTitle : v12.scoreZoomNightTitle,
      badge: isTwilightNoMoonNow
        ? `${isSunRisingNow ? v19.ringDawnPill : v19.ringDuskPill} · ${t.common.sunWord} ${formatAltitudeDeg(current.moon.sunAltitudeDeg)}`
        : isDaytimeNoMoonNow
          ? `${t.daytime.daytimePill} · ${v19.ringBelowHorizonPill}`
          : vetoMessage ?? momentNarrative.badge,
      accentColor: isTwilightNoMoonNow
        ? '#FB923C'
        : isDaytimeNoMoonNow
          ? '#94A3B8'
          : isBelowMoonNight
            ? '#38BDF8'
            : undefined,
      primaryValue: isTwilightNoMoonNow
        ? `${formatTwilightLightPercent(naturalLight.totalOptimalRefPercent)} ${v19.ringTwilightUnit}`
        : isDaytimeNoMoonNow
          ? '—'
          : isBelowMoonNight
            ? `${formatOptimalLightPercent(naturalLight.totalOptimalRefPercent)} ${v19.ringStarlightUnit}`
            : `${current.score} / 100`,
      rows: contextRows,
      customSection: isDaytimeNoMoonNow ? undefined : (
        <NaturalNightLightPanel
          light={naturalLight}
          moonBelowHorizon={current.moon.position.altitudeDeg <= 0}
        />
      ),
      customSectionPosition: 'top',
      bodyText: isDaytimeNoMoonNow
        ? v19.ringDashExplainer
        : `${vetoMessage ? `${vetoMessage}. ` : ''}${
            hasRealWeatherNow ? v12.scoreZoomNightPhysicsNote : v12.astroOnlyNote
          }${
            marineBonusPct > 0
              ? ` ${rg.marineMoonPathNote(marineBonusPct)}`
              : overIllumPct > 0
                ? ` ${rg.snowZoomNote(
                    Math.round(currentNaturalLight.totalOptimalRefPercent),
                    Math.round(currentNaturalLight.totalOptimalRefPercent) + overIllumPct,
                  )}`
                : ''
          }`,
    });
  };

  return (
    <div className="mw-home-grid">
      {/* BLOQUE 0: Cabecera + Estado + Ventana Óptima Lunar™ */}
      <section
        ref={blockTopRef}
        className="mw-home-top"
      >
      {/* Header: Selector de ubicación + Tour (?) + Actualizar + Toggle Visión Nocturna */}
      <header
        data-tour="header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            minWidth: 0,
            padding: '7px 12px',
            borderRadius: '14px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface)',
            cursor: 'pointer',
            textAlign: 'left',
          }}
          aria-label="Cambiar ubicación"
        >
          {followCurrentLocation && !ephemeralRouteLocation ? (
            <LocateFixed size={15} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
          ) : (
            <MapPin size={15} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
          )}
          <div style={{ minWidth: 0 }}>
            <div
              className="mw-display"
              style={{
                fontSize: '15px',
                fontWeight: 700,
                lineHeight: 1.15,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--mw-text-primary)',
              }}
            >
              {location.name}
            </div>
            <div
              style={{
                fontSize: '11px',
                color: 'var(--mw-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {location.region}
            </div>
          </div>
          <ChevronDown size={14} color="var(--mw-text-secondary)" style={{ flexShrink: 0 }} />
        </button>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
          <button
            type="button"
            data-tour="simple-mode-btn"
            onClick={() => {
              triggerSubtleHaptic();
              setSimpleModeHintOpen(false);
              const nextSimple = !allSimple;
              setAllHomeCardsSimplified(nextSimple);
              showHeaderToast(nextSimple ? solarSafety.toastSimpleOn : solarSafety.toastSimpleOff);
            }}
            aria-pressed={anySimple}
            aria-label={v12.simpleModeBtnTitle}
            title={v12.simpleModeBtnTitle}
            style={{
              height: 32,
              padding: '0 8px',
              borderRadius: '9999px',
              border: anySimple ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
              background: anySimple ? 'var(--mw-gold-soft)' : 'var(--mw-surface)',
              color: anySimple ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10.5px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            <Focus size={13} style={{ flexShrink: 0 }} />
            <span>{anySimple ? v22.modeSimplePill : v22.modeDetailedPill}</span>
          </button>
          {simpleModeHintOpen && (
            <div
              role="tooltip"
              onClick={() => setSimpleModeHintOpen(false)}
              style={{
                position: 'absolute',
                top: '42px',
                right: 0,
                zIndex: 55,
                width: '220px',
                padding: '9px 11px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-surface-solid)',
                boxShadow: nightVision ? 'none' : '0 12px 28px rgba(0, 0, 0, 0.55)',
                color: 'var(--mw-text-primary)',
                fontSize: '11.5px',
                lineHeight: 1.38,
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '-6px',
                  right: '124px',
                  width: '10px',
                  height: '10px',
                  background: 'var(--mw-surface-solid)',
                  borderLeft: '1px solid var(--mw-border-hero)',
                  borderTop: '1px solid var(--mw-border-hero)',
                  transform: 'rotate(45deg)',
                }}
              />
              <div style={{ fontWeight: 600 }}>{v22.simpleModeHintText}</div>
              <div style={{ marginTop: '4px', fontSize: '10.5px', fontWeight: 700, color: 'var(--mw-gold)', textAlign: 'right' }}>
                {v22.simpleModeHintDismiss}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              showHeaderToast(solarSafety.toastTourOpened);
              startWelcomeTour();
            }}
            aria-label={tour.helpBtnAria}
            title={tour.helpBtnAria}
            style={{
              width: 32,
              height: 32,
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface)',
              color: 'var(--mw-gold)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <HelpCircle size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              triggerRefreshHighlight();
              showHeaderToast(solarSafety.toastRefreshing);
              onRefresh();
            }}
            disabled={isRefreshing}
            aria-label={t.common.refreshWeather}
            title={cacheBadge}
            style={{
              width: 32,
              height: 32,
              borderRadius: '9999px',
              border: refreshAccentActive
                ? `1px solid ${nightVision ? '#ff6b6b' : '#ef4444'}`
                : '1px solid var(--mw-border)',
              background: refreshAccentActive
                ? nightVision
                  ? 'rgba(224, 72, 62, 0.28)'
                  : 'rgba(239, 68, 68, 0.16)'
                : 'var(--mw-surface)',
              color: refreshAccentActive
                ? nightVision
                  ? '#ff7b72'
                  : '#f87171'
                : 'var(--mw-text-secondary)',
              display: 'grid',
              placeItems: 'center',
              cursor: isRefreshing ? 'wait' : 'pointer',
              transition: 'color 220ms ease, border-color 220ms ease, background 220ms ease',
            }}
          >
            <RefreshCw
              size={14}
              style={{ animation: isRefreshing ? 'spin 1s linear infinite' : undefined }}
            />
          </button>
          <NightVisionToggle
            compact
            onToggleFeedback={(nextNv) =>
              showHeaderToast(nextNv ? solarSafety.toastRedVisionOn : solarSafety.toastRedVisionOff)
            }
          />
          {headerToast && (
            <span
              role="status"
              aria-live="polite"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                right: 0,
                zIndex: 48,
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                maxWidth: 'calc(100vw - 32px)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                padding: '5px 10px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 700,
                background: nightVision ? 'rgba(26, 4, 6, 0.96)' : 'rgba(14, 24, 48, 0.96)',
                border: '1px solid var(--mw-border-hero)',
                color: 'var(--mw-gold)',
                boxShadow: '0 8px 22px rgba(0, 0, 0, 0.55)',
                animation: 'mwZoomIn 160ms ease',
              }}
            >
              {headerToast}
            </span>
          )}
        </div>
      </header>

      {/* Fila de estado offline / fecha seleccionada (en Modo Sencillo solo aparece si no es hoy, sin red o actualizando) */}
      {(!anySimple || !viewingToday || refreshAccentActive || forecast.dataSource === 'offline_fallback' || forecast.dataSource === 'stale_cache') && (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '11.5px',
          color: 'var(--mw-text-secondary)',
          padding: '0 2px',
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            color: refreshAccentActive
              ? nightVision
                ? '#ff7b72'
                : '#f87171'
              : 'var(--mw-text-secondary)',
            fontWeight: refreshAccentActive ? 700 : 400,
            transition: 'color 220ms ease',
          }}
        >
          {(forecast.dataSource === 'offline_fallback' || forecast.dataSource === 'stale_cache') && (
            <WifiOff size={12} color="var(--mw-gold)" />
          )}
          {cacheBadge}
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span
            className="mw-tabular"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              color: viewingToday ? 'var(--mw-text-secondary)' : 'var(--mw-gold)',
              fontWeight: viewingToday ? 500 : 600,
            }}
          >
            <CalendarDays size={12} />
            {t.common.nightOf} {formatLocalShortDate(forecast.bounds.startUtcMs, lang)}
          </span>
          {isDifferentFromDeviceTimeZone(liveNowUtcMs) && (
            <span
              className="mw-tabular"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: '9999px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
                color: 'var(--mw-gold)',
                whiteSpace: 'nowrap',
              }}
            >
              {getTimeZoneOffsetLabel(liveNowUtcMs)}
            </span>
          )}
          {!viewingToday && (
            <button
              type="button"
              onClick={resetToToday}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '2px 8px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={10} />
              {t.common.today}
            </button>
          )}
        </div>
      </div>
      )}

      {/* 1. TARJETA PROTAGONISTA ARRIBA (< 3 SEGUNDOS): Ventana Óptima Lunar™ o Ruta personalizada (minimizable + simplificable) */}
      {activeWindow && (
        <div data-tour="optimal-window">
        {collapsedOptimal ? (
          <GlassCard
            variant="hero"
            padding="sm"
            onClick={() => {
              triggerSubtleHaptic();
              toggleHomeBlockCollapsed('optimal');
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                minHeight: '24px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <NightActivityIcon activity={nightActivityId} size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: 'var(--mw-gold)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {nightActivityId === 'stars_aurora' && starsAuroraWindow
                    ? ap.auroraWindowTitle(formatDurationMinutes(effectivePlannedDuration))
                    : effectivePlannedDuration !== null
                      ? t.optimalWindow.routeTitle(formatDurationMinutes(effectivePlannedDuration))
                      : v12.collapsedOptimalTitle}
                </span>
              </div>
              <span
                aria-label={v12.expandBlockAria}
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 26,
                  height: 26,
                  borderRadius: '9999px',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  flexShrink: 0,
                }}
              >
                <ChevronDown size={14} />
              </span>
            </div>
          </GlassCard>
        ) : (
        <GlassCard variant="hero" padding="md" onClick={openOptimalWindowZoom}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '6px',
              flexWrap: 'nowrap',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'var(--mw-gold)',
              }}
            >
              <Sparkles size={13} style={{ flexShrink: 0 }} />
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {nightActivityId === 'stars_aurora' && starsAuroraWindow
                  ? ap.auroraWindowTitle(formatDurationMinutes(effectivePlannedDuration))
                  : effectivePlannedDuration !== null
                    ? t.optimalWindow.routeTitle(formatDurationMinutes(effectivePlannedDuration))
                    : t.optimalWindow.title}
              </span>
              <ZoomIn size={11} style={{ opacity: 0.6, flexShrink: 0 }} />
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0, marginLeft: 'auto' }}>
              <span
                className="mw-tabular"
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--mw-text-primary)',
                  background: 'var(--mw-gold-soft)',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  whiteSpace: 'nowrap',
                }}
              >
                {formatDurationMinutes(activeWindow.durationMinutes)}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSubtleHaptic();
                  toggleHomeBlockCollapsed('optimal');
                }}
                aria-label={v12.collapseBlockAria}
                title={v12.collapseBlockAria}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-secondary)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <ChevronUp size={14} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginTop: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              {!simpleOptimal ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSubtleHaptic();
                    setActivityPickerOpen(true);
                  }}
                  aria-label={ap.changeActivityAria(activeActivityName)}
                  title={ap.changeActivityAria(activeActivityName)}
                  style={{
                    position: 'relative',
                    width: 48,
                    height: 48,
                    borderRadius: '14px',
                    border: '1.5px solid var(--mw-border-hero)',
                    background: 'var(--mw-gold-soft)',
                    color: 'var(--mw-gold)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <NightActivityIcon activity={nightActivityId} size={26} />
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      right: -3,
                      bottom: -3,
                      width: 16,
                      height: 16,
                      borderRadius: '9999px',
                      border: '1px solid var(--mw-border-hero)',
                      background: nightVision ? '#160204' : '#0f1b38',
                      color: 'var(--mw-gold)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <ChevronDown size={10} />
                  </span>
                </button>
              ) : nightActivityId !== 'hiking' ? (
                <span
                  role="img"
                  aria-label={activeActivityName}
                  title={activeActivityName}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '12px',
                    border: '1px solid var(--mw-border-hero)',
                    background: 'var(--mw-gold-soft)',
                    color: 'var(--mw-gold)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <NightActivityIcon activity={nightActivityId} size={22} />
                </span>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  minWidth: 0,
                }}
              >
                <div
                  className="mw-display mw-tabular"
                  style={{
                    fontSize: simpleOptimal ? 'clamp(20px, 5.6vw, 26px)' : 'clamp(19px, 5.3vw, 24px)',
                    fontWeight: 700,
                    color: 'var(--mw-text-primary)',
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatLocalTime((cardWindow ?? activeWindow).startUtcMs, lang)} –{' '}
                  {formatLocalTime((cardWindow ?? activeWindow).endUtcMs, lang)}
                </div>
                <span
                  className="mw-tabular"
                  style={{
                    fontSize: simpleOptimal ? '13px' : '11.5px',
                    fontWeight: 700,
                    color: 'var(--mw-gold)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.optimalWindow.avgScore((cardWindow ?? activeWindow).averageScore)}
                </span>
              </div>
            </div>

            {!activityActive && !simpleOptimal && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSubtleHaptic();
                  openPlannerModal();
                }}
                title={`${t.nav.planner} · .gpx`}
                style={{
                  marginTop: '2px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '6px 10px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                <Footprints size={12} color="var(--mw-gold)" />
                <span>{t.nav.planner} .gpx</span>
              </button>
            )}
          </div>

          {!simpleOptimal && (
          <>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '12.5px',
              lineHeight: 1.4,
              color: 'var(--mw-text-secondary)',
            }}
          >
            {(cardWindow ?? activeWindow).summaryText}
          </p>
          {nightActivityId === 'mushing_snow' && (() => {
            const targetMs = ((cardWindow ?? activeWindow).startUtcMs + (cardWindow ?? activeWindow).endUtcMs) / 2;
            const winEv =
              forecast.evaluations.find((e) => e.timestampUtcMs >= targetMs) ??
              forecast.evaluations[Math.floor(forecast.evaluations.length / 2)];
            if (!winEv) return null;
            const adv = evaluateCanineThermalAdvisory({
              tempC: winEv.weather.temperatureC,
              humidityPct: winEv.weather.relativeHumidityPercent,
              ambientWindMs: winEv.weather.windSpeedMs,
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
            const snowPct = snowCoverEnabled
              ? computeSnowAdjustedLightPct(
                  Math.round(calculateNaturalNightLight(winEv.moon, winEv.weather).totalOptimalRefPercent),
                  true,
                )
              : null;
            return (
              <div
                style={{
                  marginTop: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '6px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    border:
                      adv.level === 'danger'
                        ? '1px solid rgba(248, 113, 113, 0.55)'
                        : '1px solid rgba(125, 211, 252, 0.35)',
                    background:
                      adv.level === 'danger'
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(56, 189, 248, 0.08)',
                    color:
                      nightVision
                        ? 'var(--mw-gold)'
                        : adv.level === 'danger'
                          ? '#fecaca'
                          : '#bae6fd',
                  }}
                >
                  🐾 {msg}
                </span>
                {snowPct !== null && (
                  <span
                    className="mw-tabular"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '9999px',
                      border: '1px solid var(--mw-border-hero)',
                      background: 'var(--mw-gold-soft)',
                      color: 'var(--mw-gold)',
                    }}
                  >
                    ❄ {ap.snowLightBoostBadge(snowPct)}
                  </span>
                )}
                <div style={{ width: '100%', fontSize: '9.5px', fontWeight: 500, color: 'var(--mw-text-muted)' }}>
                  {ap.canineVetDisclaimer}
                </div>
              </div>
            );
          })()}
          {nightActivityId === 'ski_touring' && (() => {
            const targetMs = ((cardWindow ?? activeWindow).startUtcMs + (cardWindow ?? activeWindow).endUtcMs) / 2;
            const winEv =
              forecast.evaluations.find((e) => e.timestampUtcMs >= targetMs) ??
              forecast.evaluations[Math.floor(forecast.evaluations.length / 2)];
            const snowPct =
              snowCoverEffective && winEv
                ? computeSnowAdjustedLightPct(
                    Math.round(calculateNaturalNightLight(winEv.moon, winEv.weather).totalOptimalRefPercent),
                    true,
                    false,
                  )
                : null;
            return (
              <div
                style={{
                  marginTop: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '6px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                }}
              >
                {snowPct !== null && (
                  <span
                    className="mw-tabular"
                    style={{
                      padding: '3px 8px',
                      borderRadius: '9999px',
                      border: '1px solid var(--mw-border-hero)',
                      background: 'var(--mw-gold-soft)',
                      color: 'var(--mw-gold)',
                    }}
                  >
                    ❄ {ap.snowLightBoostBadge(snowPct)}
                  </span>
                )}
                <div style={{ width: '100%', fontSize: '9.5px', fontWeight: 500, color: 'var(--mw-text-muted)' }}>
                  ⛷ {ap.skiArvaNotice}
                </div>
              </div>
            );
          })()}
          {nightActivityId === 'trail_running' && (() => {
            const targetMs = ((cardWindow ?? activeWindow).startUtcMs + (cardWindow ?? activeWindow).endUtcMs) / 2;
            const winEv =
              forecast.evaluations.find((e) => e.timestampUtcMs >= targetMs) ??
              forecast.evaluations[Math.floor(forecast.evaluations.length / 2)];
            if (!winEv) return null;
            const runAdv = evaluateTrailRunningAdvisory({
              tempC: winEv.weather.temperatureC,
              humidityPct: winEv.weather.relativeHumidityPercent,
              precipMm: winEv.weather.precipitationMm,
            });
            if (runAdv.kind === 'ok') return null;
            return (
              <div style={{ marginTop: '6px', fontSize: '10.5px', fontWeight: 700 }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    border:
                      runAdv.level === 'danger'
                        ? '1px solid rgba(248, 113, 113, 0.55)'
                        : '1px solid rgba(251, 191, 36, 0.45)',
                    background:
                      runAdv.level === 'danger'
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(245, 158, 11, 0.12)',
                    color: nightVision
                      ? 'var(--mw-gold)'
                      : runAdv.level === 'danger'
                        ? '#fecaca'
                        : '#fde68a',
                  }}
                >
                  {runAdv.kind === 'ice_risk' ? `🧊 ${ap.runningIceWarn}` : `💧 ${ap.runningSlipWarn}`}
                </span>
              </div>
            );
          })()}
          </>
          )}

          {/* Acciones rápidas: durante actividad en curso solo se muestra acceso directo al Radar */}
          <div
            style={{
              marginTop: '10px',
              paddingTop: '9px',
              borderTop: '1px solid var(--mw-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {activityActive ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSubtleHaptic();
                    useActivitySessionStore.getState().openRadar(false);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px',
                    width: '100%',
                    minHeight: '42px',
                    padding: '8px 16px',
                    borderRadius: '9999px',
                    border: '1px solid var(--mw-border-hero)',
                    background: 'var(--mw-gold-soft)',
                    color: 'var(--mw-gold)',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <Radio size={15} />
                  <span>{routeFlow.radarOpenBtn}</span>
                </button>
              </div>
            ) : (
            <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleOptimalVsNow(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border-hero)',
                  background: isAtOptimalStart ? 'var(--mw-surface-subtle)' : 'var(--mw-gold-soft)',
                  color: isAtOptimalStart ? 'var(--mw-text-primary)' : 'var(--mw-gold)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isAtOptimalStart && nowIndex !== null ? (
                  <>
                    <Clock size={12} />
                    <span>{tour.cardToNow}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={12} />
                    <span>{tour.cardToOptimal}</span>
                  </>
                )}
              </button>

              {onRequestStartActivity && (
                <button
                  type="button"
                  className={linkedRoute && !activityActive ? 'mw-activity-pulse' : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSubtleHaptic();
                    onRequestStartActivity();
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 13px',
                    borderRadius: '9999px',
                    border: nightVision
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid rgba(74, 222, 128, 0.48)',
                    background: nightVision
                      ? 'var(--mw-gold-soft)'
                      : 'rgba(34, 197, 94, 0.16)',
                    color: nightVision ? 'var(--mw-gold)' : '#86efac',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <Radio size={12} />
                  <span>{v21.startActivityBtn}</span>
                </button>
              )}
            </div>

            {!simpleOptimal && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isPro) {
                      openPaywall('alerts');
                      return;
                    }
                    if (onOpenCalendarModal) {
                      onOpenCalendarModal();
                    } else {
                      downloadOptimalWindowIcs(location, cardWindow ?? activeWindow, lang);
                    }
                  }}
                  title={routeFlow.scheduleBtn}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 11px',
                    borderRadius: '9999px',
                    border: '1px solid var(--mw-border)',
                    background: 'var(--mw-surface-subtle)',
                    color: 'var(--mw-text-primary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <CalendarPlus size={12} color="var(--mw-gold)" />
                  <span>{routeFlow.scheduleBtn}</span>
                  {!isPro && <Crown size={10} color="var(--mw-gold)" />}
                </button>

                <button
                  type="button"
                  onClick={(e) => void handleShareInvite(e)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 11px',
                    borderRadius: '9999px',
                    border: '1px solid var(--mw-border)',
                    background: 'var(--mw-surface-subtle)',
                    color: 'var(--mw-text-primary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={12} color="var(--mw-gold)" />
                  <span>{shareFeedback ? v12.sharedOk : v12.shareBtn}</span>
                </button>
              </div>

              {effectiveTerrainMode !== 'flat' && (
                <span
                  className="mw-tabular"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '10.5px',
                    color: 'var(--mw-text-muted)',
                  }}
                >
                  <Mountain size={11} color="var(--mw-gold)" />
                  {effectiveTerrainMode === 'auto' && horizonProfile
                    ? `+${horizonProfile.maxHorizonDeg}°`
                    : effectiveTerrainMode === 'valley'
                      ? '+10°'
                      : '+20°'}
                </span>
              )}
            </div>
            )}
            </>
            )}
          </div>

          {!activityActive && linkedRoute && (linkedRoute.nightProfile || linkedRoute.slopeSummary) && (
            <NightAdvisoryStrip
              profile={linkedRoute.nightProfile}
              slopeSummary={linkedRoute.slopeSummary}
              targetActivity={nightActivityId}
              intensity={nightIntensity}
              experience={nightExperience}
              criticalOnly={simpleOptimal}
              forecast={buildWorstCaseWindowForecast(
                extendedEvaluations,
                (cardWindow ?? activeWindow).startUtcMs,
                (cardWindow ?? activeWindow).endUtcMs,
                Math.round(currentNaturalLight.totalOptimalRefPercent),
              )}
            />
          )}

          {!simpleOptimal && !activityActive && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                marginTop: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--mw-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--mw-text-secondary)' }}>
                  {t.planner.howLong}
                </span>
                <span className="mw-tabular" style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--mw-gold)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {!isPro && <Crown size={10} />}
                  {formatDurationMinutes(effectivePlannedDuration)}
                </span>
              </div>

              <input
                type="range"
                className="mw-scrubber"
                min={30}
                max={480}
                step={15}
                value={Math.max(
                  30,
                  Math.min(480, Math.round(effectivePlannedDuration / 15) * 15),
                )}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!isPro) {
                    openPaywall('planner');
                    return;
                  }
                  setPlannedDurationMinutes(val);
                  triggerSubtleHaptic();
                }}
                aria-label={t.planner.howLong}
                style={{ width: '100%' }}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {[60, 120, 240, 360, 480].map((preset) => {
                  const active = effectivePlannedDuration === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        if (!isPro) {
                          openPaywall('planner');
                          return;
                        }
                        setPlannedDurationMinutes(preset);
                        triggerSubtleHaptic();
                      }}
                      style={{
                        padding: '2px 7px',
                        borderRadius: '9999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        border: active ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                        background: active ? 'var(--mw-gold-soft)' : 'transparent',
                        color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      {formatDurationMinutes(preset)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </GlassCard>
        )}
        </div>
      )}

      {/* 1.1 Píldora clickable "Mejor noche esta semana" cuando hoy es floja -> salta directo al simulador */}
      {betterWeekNight && (
        <button
          type="button"
          onClick={() => {
            if (!isPro && betterWeekNight.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS) {
              openPaywall('forecast_7d');
              return;
            }
            openDateInSimulator(
              betterWeekNight.bounds.nightDateKey,
              betterWeekNight.optimalWindow?.startUtcMs ?? null,
            );
            triggerSubtleHaptic();
          }}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: '14px',
            border: '1px solid var(--mw-border-hero)',
            background: 'var(--mw-gold-soft)',
            color: 'var(--mw-gold)',
            fontSize: '12px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Sparkles size={13} />
          <span>
            {v12.bestNightPill(
              formatLocalShortDate(betterWeekNight.bounds.startUtcMs, lang),
              betterWeekNight.averageWindowScore,
            )}
          </span>
          {!isPro && betterWeekNight.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS && (
            <Crown size={11} />
          )}
        </button>
      )}

      {/* Acceso garantizado a "Iniciar actividad" aunque no haya ventana óptima o esté colapsada */}
      {!activityActive && onRequestStartActivity && (!activeWindow || collapsedOptimal) && (
        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <button
            type="button"
            className={linkedRoute ? 'mw-activity-pulse' : undefined}
            onClick={() => {
              triggerSubtleHaptic();
              onRequestStartActivity();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 11px',
              borderRadius: '9999px',
              border: nightVision
                ? '1px solid var(--mw-border-hero)'
                : '1px solid rgba(74, 222, 128, 0.48)',
              background: nightVision ? 'var(--mw-gold-soft)' : 'rgba(34, 197, 94, 0.16)',
              color: nightVision ? 'var(--mw-gold)' : '#86efac',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Radio size={12} />
            <span>{v21.startActivityBtn}</span>
          </button>
        </div>
      )}
      </section>

      {/* JUNTA 0↔1: Eventos celestes + Hora Dorada/Azul en 1 sola línea + flecha contextual Opción A */}
      {(() => {
        const showEvents =
          !anySimple &&
          (nightCelestialEvents.length > 0 ||
            Boolean(
              goldenBlueHours &&
                (goldenBlueHours.eveningGoldenStart || goldenBlueHours.eveningBlueStart),
            ));
        if (!showEvents && !pageNeedsScroll) return null;
        return (
          <div ref={blockSeamTopRef} className="mw-block-seam mw-block-seam-top">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                minWidth: 0,
                flex: '1 1 auto',
                flexWrap: 'nowrap',
                overflow: 'hidden',
              }}
            >
              {!showEvents && pageNeedsScroll && (
                <span
                  className="mw-block-seam-mobile-only"
                  style={{
                    fontSize: '10.5px',
                    color: 'var(--mw-text-muted)',
                    paddingLeft: '4px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {activeBlock === 0 ? v22.scrollSimHint : v22.scrollToTopBtn}
                </span>
              )}
              {showEvents &&
                nightCelestialEvents.map((ev) =>
                  ev.jumpUtcMs ? (
                    <button
                      key={`${ev.kind}-${ev.label}`}
                      type="button"
                      onClick={() => handleJumpToExactEventUtc(ev.jumpUtcMs!)}
                      title={`${ev.label} (${ev.detail})`}
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        color: nightVision ? 'var(--mw-gold)' : ev.color,
                        background: 'var(--mw-surface)',
                        border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${ev.color}66`}`,
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        minWidth: 0,
                        maxWidth: '100%',
                      }}
                    >
                      {ev.kind === 'solar_eclipse' ? '☀️ ' : '★ '}
                      {ev.label} →
                    </button>
                  ) : (
                    <span
                      key={`${ev.kind}-${ev.label}`}
                      title={`${ev.label} (${ev.detail})`}
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        color: nightVision ? 'var(--mw-gold)' : ev.color,
                        background: 'var(--mw-surface)',
                        border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${ev.color}55`}`,
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        minWidth: 0,
                        maxWidth: '100%',
                      }}
                    >
                      ★ {ev.label}
                    </span>
                  ),
                )}
              {showEvents && goldenBlueHours?.eveningGoldenStart && (
                <span
                  className="mw-tabular"
                  title={`${v12.goldenHourShort} ${goldenBlueHours.eveningGoldenStart}${goldenBlueHours.eveningBlueStart ? ` · ${v12.blueHourShort} ${goldenBlueHours.eveningBlueStart}` : ''}`}
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 600,
                    color: 'var(--mw-text-secondary)',
                    background: 'var(--mw-surface-subtle)',
                    border: '1px solid var(--mw-border)',
                    padding: '3px 8px',
                    borderRadius: '9999px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  ☀ {goldenBlueHours.eveningGoldenStart}
                  {goldenBlueHours.eveningBlueStart ? ` · ${goldenBlueHours.eveningBlueStart}` : ''}
                </span>
              )}
            </div>
            {pageNeedsScroll && (
              <button
                type="button"
                className="mw-block-seam-arrow"
                onClick={() => scrollToBlock(activeBlock === 0 ? 1 : 0)}
                aria-label={activeBlock === 0 ? v22.scrollToSimBlockAria : v22.scrollToTopBlockAria}
                title={activeBlock === 0 ? v22.scrollToSimBlockAria : v22.scrollToTopBlockAria}
              >
                {activeBlock === 0 ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
              </button>
            )}
          </div>
        );
      })()}

      {/* BLOQUE 1 (VISTA INICIAL): Luna + Score + Simulador Horario equilibrados para encajar con Brújula sin cortes */}
      <section
        ref={blockSimRef}
        style={{ display: 'flex', flexDirection: 'column', gap: '8px', scrollMarginTop: '6px' }}
      >
      {/* 2. MARCO DE LA LUNA + SCORE RING (geometría bloqueada para 0 saltos al mover el slider) */}
      <div data-tour="moon-score">
      <GlassCard padding="sm" style={{ padding: '10px 12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'nowrap',
            gap: '6px',
            height: '24px',
            overflow: 'hidden',
            marginBottom: '4px',
            color: 'var(--mw-text-secondary)',
          }}
        >
          {(() => {
            const curDateMeta = formatShortDateWithOffset(current.timestampUtcMs, lang, liveNowUtcMs);
            const isTodayBlue = !nightVision && curDateMeta.isToday;
            return (
              <span
                className="mw-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap',
                  flex: '1 1 auto',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--mw-text-secondary)',
                    flexShrink: 0,
                  }}
                >
                  <Moon size={12} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                  {t.common.moonWord}
                </span>
                <span style={{ opacity: 0.35, fontSize: '11px', flexShrink: 0 }}>·</span>
                <span
                  style={{
                    fontSize: 'clamp(11px, 3vw, 13px)',
                    fontWeight: 700,
                    color: isTodayBlue ? '#7DD3FC' : 'var(--mw-text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    minWidth: 0,
                  }}
                >
                  {isLiveTracking ? t.common.live : curDateMeta.label}
                </span>
                <strong
                  className="mw-display"
                  style={{
                    fontSize: 'clamp(13px, 3.6vw, 15px)',
                    fontWeight: 800,
                    color: isTodayBlue ? '#7DD3FC' : 'var(--mw-gold)',
                    background: isTodayBlue ? 'rgba(56, 189, 248, 0.16)' : 'var(--mw-gold-soft)',
                    border: isTodayBlue
                      ? '1px solid rgba(56, 189, 248, 0.52)'
                      : '1px solid var(--mw-border-hero)',
                    padding: '1px 6px',
                    borderRadius: '9999px',
                    lineHeight: 1.2,
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatLocalTime(current.timestampUtcMs, lang)}
                </strong>
              </span>
            );
          })()}
          {!simpleSimulator && (
          <span
            className="mw-tabular"
            style={{
              fontSize: 'clamp(10px, 2.75vw, 11.5px)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              flexShrink: 0,
              marginLeft: '4px',
            }}
          >
            {formatAltitudeDeg(current.moon.position.altitudeDeg)} ·{' '}
            {formatAzimuth(current.moon.position.azimuthDeg, lang)}
          </span>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              setMoonHeroZoomOpen(true);
            }}
            title={v12.moonZoomTapHint}
            aria-label={`${t.phases[current.moon.phaseName]} — ${v12.moonZoomTapHint}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              minWidth: 0,
              padding: 0,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            <div
              style={{
                position: 'relative',
                marginTop: '-2px',
                marginBottom: '2px',
                maxWidth: '100%',
                display: 'inline-flex',
                justifyContent: 'center',
              }}
            >
              <RealisticMoonWidget
                phase={current.moon.phase}
                visualTiltRad={current.moon.position.visualTiltRad}
                altitudeDeg={current.moon.position.altitudeDeg}
                sunAltitudeDeg={current.moon.sunAltitudeDeg}
                cloudsPercent={current.weather.hasRealWeather === false ? 0 : current.weather.cloudsPercent}
                cloudLowPercent={current.weather.hasRealWeather === false ? 0 : current.weather.cloudLowPercent}
                cloudMediumPercent={current.weather.hasRealWeather === false ? 0 : current.weather.cloudMediumPercent}
                cloudHighPercent={current.weather.hasRealWeather === false ? 0 : current.weather.cloudHighPercent}
                fogPercent={current.weather.hasRealWeather === false ? 0 : current.weather.fogPercent}
                precipitationProbabilityPercent={current.weather.hasRealWeather === false ? 0 : current.weather.precipitationProbabilityPercent}
                precipitationMm={current.weather.hasRealWeather === false ? 0 : current.weather.precipitationMm}
                windSpeedMs={current.weather.hasRealWeather === false ? 0 : current.weather.windSpeedMs}
                temperatureC={current.weather.temperatureC}
                visibilityMeters={current.weather.hasRealWeather === false ? 18_000 : current.weather.visibilityMeters}
                weatherSeverity={current.weather.hasRealWeather === false ? 'clear' : current.weather.severity}
                precipitationType={current.weather.hasRealWeather === false ? 'none' : current.weather.precipitationType}
                eclipseState={currentEclipseState}
                solarEclipseState={currentSolarEclipseState}
                solarProximity={currentSolarProximity}
                size={88}
              />
              {currentSolarProximity.level !== 'safe' && (() => {
                const isDanger = currentSolarProximity.level === 'danger';
                const isTotality = currentSolarProximity.level === 'eclipse_totality';
                const sepLabel =
                  currentSolarProximity.separationDeg < 1
                    ? '<1°'
                    : currentSolarProximity.separationDeg < 10
                      ? `${currentSolarProximity.separationDeg.toFixed(1)}°`
                      : `${Math.round(currentSolarProximity.separationDeg)}°`;
                const badgeTitle = isDanger
                  ? solarSafety.badgeDangerTitle
                  : isTotality
                    ? solarSafety.badgeTotalityTitle
                    : solarSafety.badgeCautionTitle;
                return (
                  <span
                    className={isDanger ? 'mw-tabular mw-solar-danger-pulse' : 'mw-tabular'}
                    title={badgeTitle}
                    aria-label={badgeTitle}
                    style={{
                      position: 'absolute',
                      top: '5px',
                      right: '6px',
                      pointerEvents: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: '2px 5px',
                      borderRadius: '6px',
                      fontSize: '9.5px',
                      fontWeight: 800,
                      lineHeight: 1.1,
                      letterSpacing: '0.01em',
                      background: isDanger
                        ? nightVision
                          ? 'rgba(176, 26, 26, 0.94)'
                          : 'rgba(220, 38, 38, 0.92)'
                        : isTotality
                          ? nightVision
                            ? 'rgba(136, 36, 24, 0.90)'
                            : 'rgba(180, 120, 18, 0.90)'
                          : nightVision
                            ? 'rgba(128, 32, 22, 0.90)'
                            : 'rgba(217, 119, 6, 0.88)',
                      border: isDanger
                        ? nightVision
                          ? '1px solid rgba(248, 113, 113, 0.72)'
                          : '1px solid rgba(254, 202, 202, 0.72)'
                        : nightVision
                          ? '1px solid rgba(224, 72, 62, 0.55)'
                          : '1px solid rgba(253, 230, 138, 0.6)',
                      color: nightVision ? '#FCA5A5' : '#FFFDF7',
                    }}
                  >
                    {isDanger && <AlertTriangle size={9} strokeWidth={2.6} />}
                    <span>{isTotality ? '☀ 100%' : `☀ ${sepLabel}`}</span>
                  </span>
                );
              })()}
            </div>
            <span
              className="mw-tabular"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: simpleSimulator ? '13.5px' : '12px',
                fontWeight: simpleSimulator ? 700 : 600,
                color: 'var(--mw-text-primary)',
                maxWidth: '100%',
              }}
            >
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {t.phases[current.moon.phaseName]}
              </span>
              <ZoomIn size={11} style={{ opacity: 0.55, flexShrink: 0 }} />
            </span>
            {(() => {
              const atm = decomposeAtmosphereObstruction(current.weather);
              const hasRealNow = current.weather.hasRealWeather !== false;
              const moonBelowNow = current.moon.position.altitudeDeg <= 0;
              const showGroundLightNow = !currentNaturalLight.isDayOrBrightTwilight;
              const lightDisplayStr = showGroundLightNow
                ? formatOptimalLightPercent(currentNaturalLight.totalOptimalRefPercent)
                : isTwilightNoMoonNow
                  ? formatTwilightLightPercent(currentNaturalLight.totalOptimalRefPercent)
                  : moonBelowNow
                    ? '0%'
                    : `${current.moon.illuminationPercent}%`;
              const lightLabelNow = showGroundLightNow
                ? routeFlow.groundLightShort
                : t.common.lightShort;
              const discLitPrefix =
                showGroundLightNow && !moonBelowNow
                  ? `${current.moon.illuminationPercent}% ${routeFlow.discLitShort}`
                  : null;
              const precipTypeNow = hasRealNow
                ? getEffectivePrecipitationType(current.weather)
                : 'none';
              const hasPrecipNow =
                hasRealNow &&
                (current.weather.precipitationMm >= 0.08 ||
                  current.weather.precipitationProbabilityPercent >= 45 ||
                  current.weather.severity === 'rain' ||
                  current.weather.severity === 'sleet' ||
                  current.weather.severity === 'snow' ||
                  current.weather.severity === 'storm');
              const precipIconType: 'rain' | 'sleet' | 'snow' | 'freezing_rain' | 'storm' =
                current.weather.severity === 'storm'
                  ? 'storm'
                  : precipTypeNow !== 'none'
                    ? precipTypeNow
                    : current.weather.temperatureC < 0
                      ? 'snow'
                      : 'rain';
              const precipShortLabel =
                precipIconType === 'storm'
                  ? v18.obsStorm
                  : precipIconType === 'freezing_rain'
                    ? v18.obsFreezingRain
                    : precipIconType === 'sleet'
                      ? v18.obsSleet
                      : precipIconType === 'snow'
                        ? v18.obsSnow
                        : v18.obsRain;
              const hasFogHighlight =
                hasRealNow && (atm.fogPercent >= 25 || current.weather.visibilityMeters < 4000);
              const obsParts: string[] = [];
              if (hasRealNow) {
                if (atm.nonFogCloudsPercent >= 10 || (!hasFogHighlight && !hasPrecipNow)) {
                  const lbl = atm.isCirrusDominant
                    ? v18.obsCirrus.toLowerCase()
                    : t.common.cloudsShort;
                  obsParts.push(`${atm.nonFogCloudsPercent}% ${lbl}`);
                }
                if (hasFogHighlight && !hasPrecipNow) {
                  obsParts.push(
                    atm.fogPercent >= 15
                      ? `${atm.fogPercent}% ${v18.obsFog.toLowerCase()}`
                      : v18.obsFog,
                  );
                }
              }
              return (
                <>
                  <span
                    className="mw-tabular"
                    style={{
                      fontSize: simpleSimulator ? '12.5px' : '11px',
                      fontWeight: simpleSimulator ? 600 : 400,
                      color: 'var(--mw-text-secondary)',
                      marginTop: '1px',
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {simpleSimulator ? (
                      <>
                        {discLitPrefix || `${current.moon.illuminationPercent}%`}
                        {' · '}
                        {!hasRealNow
                          ? '—'
                          : atm.isFogDominant
                            ? `🌫 ${atm.fogPercent}%`
                            : `☁ ${atm.nonFogCloudsPercent}%`}
                      </>
                    ) : !hasRealNow ? (
                      <>
                        {discLitPrefix ? `${discLitPrefix} · ` : ''}
                        {lightDisplayStr} {lightLabelNow} ·{' '}
                        {v12.noWeatherDataShort}
                      </>
                    ) : (
                      <>
                        {discLitPrefix ? `${discLitPrefix} · ` : ''}
                        {lightDisplayStr} {lightLabelNow}
                        {obsParts.length > 0 ? ` · ${obsParts.join(' · ')}` : ''}
                      </>
                    )}
                  </span>
                  {/* Espacio fijo reservado (22px) para píldora de precipitación/niebla: 0px de salto al arrastrar el simulador */}
                  {!simpleSimulator && (
                    <div
                      style={{
                        height: '22px',
                        marginTop: '3px',
                        width: '100%',
                        maxWidth: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {hasPrecipNow ? (
                        <span
                          className="mw-tabular"
                          style={{
                            padding: '1.5px 7px',
                            borderRadius: '9999px',
                            fontSize: '10px',
                            fontWeight: 700,
                            lineHeight: 1.25,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: nightVision
                              ? 'rgba(224, 72, 62, 0.16)'
                              : precipIconType === 'freezing_rain' || precipIconType === 'storm'
                                ? 'rgba(245, 158, 11, 0.18)'
                                : precipIconType === 'sleet'
                                  ? 'rgba(56, 189, 248, 0.16)'
                                  : 'rgba(148, 163, 184, 0.18)',
                            border: nightVision
                              ? '1px solid rgba(224, 72, 62, 0.36)'
                              : precipIconType === 'freezing_rain' || precipIconType === 'storm'
                                ? '1px solid rgba(251, 191, 36, 0.38)'
                                : precipIconType === 'sleet'
                                  ? '1px solid rgba(125, 211, 252, 0.38)'
                                  : '1px solid rgba(186, 230, 253, 0.32)',
                            color: nightVision
                              ? 'var(--mw-gold)'
                              : precipIconType === 'freezing_rain' || precipIconType === 'storm'
                                ? '#FDE68A'
                                : '#E0F2FE',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <PrecipIcon type={precipIconType} size={11} nightVision={nightVision} />
                          <span>
                            {precipShortLabel}
                            {current.weather.precipitationMm >= 0.08
                              ? ` · ${current.weather.precipitationMm.toFixed(1)} mm/h`
                              : ` · ${current.weather.precipitationProbabilityPercent}%`}
                          </span>
                        </span>
                      ) : hasFogHighlight ? (
                        <span
                          className="mw-tabular"
                          style={{
                            padding: '1.5px 7px',
                            borderRadius: '9999px',
                            fontSize: '10px',
                            fontWeight: 700,
                            lineHeight: 1.25,
                            background: nightVision
                              ? 'rgba(224, 72, 62, 0.16)'
                              : 'rgba(148, 163, 184, 0.18)',
                            border: nightVision
                              ? '1px solid rgba(224, 72, 62, 0.35)'
                              : '1px solid rgba(148, 163, 184, 0.32)',
                            color: nightVision ? 'var(--mw-gold)' : '#CBD5E1',
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          🌫 {v18.obsFog} · ~{(current.weather.visibilityMeters / 1000).toFixed(1)} km
                        </span>
                      ) : null}
                    </div>
                  )}
                </>
              );
            })()}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              minWidth: 0,
            }}
          >
          <button
            type="button"
            onClick={openScoreExplanationZoom}
            aria-label={
              current.daytimeVisibility && current.moon.position.altitudeDeg > 0
                ? v12.scoreZoomDayTitle
                : v12.scoreZoomNightTitle
            }
            title={
              current.daytimeVisibility && current.moon.position.altitudeDeg > 0
                ? v12.scoreZoomDayTitle
                : v12.scoreZoomNightTitle
            }
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              position: 'relative',
              minWidth: 0,
              padding: 0,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            {isSolarEclipseVisibleNow ? (
              <ScoreRing
                score={Math.round(currentSolarEclipseState.obscuration * 100)}
                mode="solar_eclipse"
                unitLabel={v12.solarEclipseObscUnit}
                customLabel={v12.solarEclipsePill}
                size={94}
                strokeWidth={8}
              />
            ) : current.daytimeVisibility && current.moon.position.altitudeDeg > 0 ? (
              <ScoreRing
                score={current.daytimeVisibility.visibilityPercent}
                mode="daytime_visibility"
                customLabel={
                  current.daytimeVisibility.isTwilight
                    ? t.daytime.twilightPill
                    : t.daytime.daytimePill
                }
                size={94}
                strokeWidth={8}
              />
            ) : current.moon.position.altitudeDeg <= 0 ? (
              currentNaturalLight.isDaytime ? (
                <ScoreRing
                  score={0}
                  mode="below_horizon"
                  customLabel={t.daytime.daytimePill}
                  size={94}
                  strokeWidth={8}
                />
              ) : currentNaturalLight.isTwilight ? (
                <ScoreRing
                  score={Math.min(100, Math.round(currentNaturalLight.totalOptimalRefPercent))}
                  mode="twilight_natural"
                  customValue={formatTwilightLightPercent(currentNaturalLight.totalOptimalRefPercent)}
                  unitLabel={v19.ringTwilightUnit}
                  customLabel={isSunRisingNow ? v19.ringDawnPill : v19.ringDuskPill}
                  size={94}
                  strokeWidth={8}
                />
              ) : (
                <ScoreRing
                  score={currentNaturalLight.starlightWeatherTransmissionPercent}
                  mode="starlight"
                  customValue={formatOptimalLightPercent(currentNaturalLight.totalOptimalRefPercent)}
                  unitLabel={v19.ringStarlightUnit}
                  customLabel={v19.ringStarlightPill}
                  size={94}
                  strokeWidth={8}
                />
              )
            ) : (
              <ScoreRing
                score={current.score}
                size={94}
                strokeWidth={8}
                overIlluminationPercent={simpleSimulator ? 0 : ringBonusPct}
                overIlluminationTone={ringBonusTone}
                overIlluminationLabel={
                  !simpleSimulator && ringBonusPct > 0
                    ? ringBonusTone === 'water'
                      ? rg.marineBonusShort(ringBonusPct)
                      : rg.snowBonusShort(ringBonusPct)
                    : undefined
                }
              />
            )}
            <ZoomIn
              size={11}
              style={{
                position: 'absolute',
                top: '2px',
                right: '4px',
                opacity: 0.5,
                pointerEvents: 'none',
              }}
            />
          </button>

          {!simpleSimulator && (
            <ActivityRiskBar
              percent={instantRisk.percent}
              level={instantRisk.level}
              height={74}
              onClick={openRiskZoom}
            />
          )}
          </div>
        </div>

        {/* Chip compacto de precaución o estado real de nieve/mar (1 línea visible SIN abrir el zoom) */}
        {(() => {
          const isMarineNow = nightActivityId === 'marine_night';
          const depthCm = Math.round((instantRisk.snowDepthM ?? 0) * 100);
          const freshCm = instantRisk.snowfall24hCm ?? 0;
          const showSnowChip = !simpleSimulator && !isMarineNow && (depthCm >= 5 || freshCm >= 2);
          const showNoSnowChip =
            !simpleSimulator && !isMarineNow && snowActivityPrefOn && snowPresence.status === 'absent';
          const showNoMarineChip =
            !simpleSimulator && isMarineNow && marineAtCurrent.status === 'no_marine_data';
          const noSnowText = forceSnowOverride
            ? rg.snowForcedNote
            : snowPresence.possibleHighAltitudeSnow &&
                snowPresence.modelElevationM !== undefined &&
                snowPresence.routeMaxElevationM !== undefined
              ? rg.noSnowBaseHighPeakChip(
                  snowPresence.modelElevationM,
                  snowPresence.routeMaxElevationM,
                )
              : rg.noSnowHereChip(snowPresence.modelElevationM);
          const showRiskChip = simpleSimulator
            ? instantRisk.noWeatherData ||
              instantRisk.level === 'high' ||
              instantRisk.level === 'critical'
            : instantRisk.noWeatherData ||
              instantRisk.level === 'high' ||
              instantRisk.level === 'critical' ||
              instantRisk.centerForecastCaveat;
          if (!showRiskChip && !showSnowChip && !showNoSnowChip && !showNoMarineChip) return null;

          const isHighRisk = instantRisk.level === 'high' || instantRisk.level === 'critical';
          return (
            <button
              type="button"
              onClick={openRiskZoom}
              style={{
                marginTop: '4px',
                width: '100%',
                padding: '3px 8px',
                borderRadius: '8px',
                border: showRiskChip
                  ? isHighRisk
                    ? nightVision
                      ? '1px solid rgba(224,72,62,0.55)'
                      : '1px solid rgba(249,115,22,0.48)'
                    : '1px dashed var(--mw-border)'
                  : showNoSnowChip
                    ? '1px dashed var(--mw-border)'
                    : nightVision
                      ? '1px solid rgba(224,72,62,0.36)'
                      : '1px solid rgba(125,211,252,0.38)',
                background: showRiskChip
                  ? instantRisk.level === 'critical'
                    ? nightVision
                      ? 'rgba(224,72,62,0.18)'
                      : 'rgba(239,68,68,0.14)'
                    : instantRisk.level === 'high'
                      ? nightVision
                        ? 'rgba(224,72,62,0.12)'
                        : 'rgba(249,115,22,0.12)'
                      : 'var(--mw-surface-subtle)'
                  : showNoSnowChip
                    ? 'var(--mw-surface-subtle)'
                    : nightVision
                      ? 'rgba(224,72,62,0.10)'
                      : 'rgba(125,211,252,0.10)',
                color: nightVision
                  ? 'var(--mw-text-primary)'
                  : showRiskChip
                    ? instantRisk.level === 'critical'
                      ? '#fecaca'
                      : instantRisk.level === 'high'
                        ? '#fed7aa'
                        : 'var(--mw-text-secondary)'
                    : showNoSnowChip
                      ? 'var(--mw-text-secondary)'
                      : '#bae6fd',
                fontSize: '10.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                cursor: 'pointer',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {showRiskChip && <AlertTriangle size={11} style={{ flexShrink: 0 }} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {showRiskChip
                  ? instantRisk.noWeatherData
                    ? rg.noWeatherChip
                    : isHighRisk && instantRisk.primaryFactor
                      ? rg.chipLabel(
                          instantRisk.primaryFactor.id,
                          instantRisk.primaryFactor.value,
                          instantRisk.primaryFactor.id === 'summit_freeze' &&
                            instantRisk.summitTempC !== undefined
                            ? formatTemperature(instantRisk.summitTempC, settings.temperatureUnit)
                            : undefined,
                        )
                      : rg.centerCaveatLine
                  : showNoSnowChip
                    ? noSnowText
                    : showNoMarineChip
                      ? rg.marineNoDataChip
                      : rg.snowDepthChip(depthCm, freshCm)}
                {showRiskChip && showSnowChip
                  ? ` · ${rg.snowDepthChip(depthCm, freshCm)}`
                  : showRiskChip && showNoSnowChip
                    ? ` · ${noSnowText}`
                    : showRiskChip && showNoMarineChip
                      ? ` · ${rg.marineNoDataChip}`
                      : ''}
              </span>
            </button>
          );
        })()}

        {/* Franja de estado fija de 1 sola línea + botón conmutador rápido Óptima ↔ Ahora (0px de salto) */}
        <div
          style={{
            marginTop: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            height: '26px',
          }}
        >
          <button
            type="button"
            onClick={openStatusLineZoom}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '0 10px',
              height: '27px',
              borderRadius: '9999px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border)',
              fontSize: '11px',
              fontWeight: 500,
              color: 'var(--mw-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
            title={fixedStatusLine}
          >
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {fixedStatusLine}
            </span>
            <ZoomIn size={11} style={{ opacity: 0.55, flexShrink: 0 }} />
          </button>

          {activeWindow && (
            <button
              type="button"
              onClick={() => handleToggleOptimalVsNow(false)}
              style={{
                flexShrink: 0,
                height: '27px',
                padding: '0 10px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border-hero)',
                background:
                  isAtOptimalStart && nowIndex !== null
                    ? 'var(--mw-surface-subtle)'
                    : 'var(--mw-gold-soft)',
                color:
                  isAtOptimalStart && nowIndex !== null
                    ? 'var(--mw-text-primary)'
                    : 'var(--mw-gold)',
                fontSize: '11px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isAtOptimalStart && nowIndex !== null ? (
                <>
                  <Clock size={11} />
                  <span>{tour.pillToNow}</span>
                </>
              ) : (
                <>
                  <Sparkles size={11} />
                  <span>{tour.pillToOptimal}</span>
                </>
              )}
            </button>
          )}
        </div>
      </GlassCard>
      </div>

      {/* 3. SIMULADOR HORARIO + ARCO CELESTE DESLIZABLE (bloque compacto limpio sin cortes) */}
      <div data-tour="simulator">
      <GlassCard padding="sm" style={{ padding: '9px 12px 10px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'nowrap',
            gap: '6px',
            height: '26px',
            overflow: 'hidden',
            marginBottom: '4px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0, flex: '1 1 auto' }}>
            <Compass size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
            <span
              className="mw-display"
              style={{
                fontSize: '13.5px',
                fontWeight: 600,
                flex: '0 1 auto',
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {t.home.simulatorTitle}
            </span>
            {!isPro &&
              (viewEndIndex >= extendedEvaluations.length - 1 ||
                current.timestampUtcMs > freeCeilingUtcMs) && (
                <button
                  type="button"
                  onClick={() => openPaywall('forecast_7d')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    flexShrink: 0,
                    padding: '2px 7px',
                    borderRadius: '9999px',
                    fontSize: '10px',
                    fontWeight: 700,
                    lineHeight: 1.2,
                    color: 'var(--mw-gold)',
                    background: 'var(--mw-gold-soft)',
                    border: '1px solid var(--mw-border-hero)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Crown size={9} style={{ flexShrink: 0 }} />
                  <span>{v12.proWeather7dPill}</span>
                </button>
              )}
            {activeWindowEphemeris && (
              <button
                type="button"
                onClick={() => openEphemerisZoom(activeWindowEphemeris)}
                title={activeWindowEphemeris.fullLabel}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  flexShrink: 0,
                  maxWidth: '108px',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  fontSize: '10px',
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: nightVision ? 'var(--mw-gold)' : activeWindowEphemeris.color,
                  background: nightVision ? 'rgba(224, 72, 62, 0.14)' : `${activeWindowEphemeris.color}1F`,
                  border: `1px solid ${nightVision ? 'rgba(224, 72, 62, 0.45)' : `${activeWindowEphemeris.color}66`}`,
                  cursor: 'pointer',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                }}
              >
                <span aria-hidden="true" style={{ flexShrink: 0 }}>
                  {activeWindowEphemeris.kind === 'solar_eclipse' ? '☀' : '★'}
                </span>
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeWindowEphemeris.label}
                </span>
              </button>
            )}
          </div>

          <div style={{ display: 'inline-flex', gap: '5px', flexShrink: 0, marginLeft: 'auto', maxWidth: '100%' }}>
            {nowIndex !== null && (
              <button
                type="button"
                onClick={handleToggleLiveNow}
                aria-pressed={isLiveTracking}
                title={t.home.scrubLiveHint}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: isLiveTracking
                    ? nightVision
                      ? 'var(--mw-gold-soft)'
                      : 'rgba(56, 189, 248, 0.18)'
                    : 'var(--mw-surface-subtle)',
                  border: isLiveTracking
                    ? nightVision
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid rgba(56, 189, 248, 0.65)'
                    : '1px solid var(--mw-border)',
                  color: isLiveTracking
                    ? nightVision
                      ? 'var(--mw-gold)'
                      : '#7DD3FC'
                    : 'var(--mw-text-primary)',
                  fontSize: 'clamp(10px, 2.7vw, 10.5px)',
                  fontWeight: 700,
                  padding: '3px 7px',
                  borderRadius: '9999px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Radio size={10} style={{ flexShrink: 0 }} />
                <span>{isLiveTracking ? t.common.live : t.common.now}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleJumpToOptimalStart}
              style={{
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                color: 'var(--mw-gold)',
                fontSize: 'clamp(10px, 2.7vw, 10.5px)',
                fontWeight: 600,
                padding: '3px 7px',
                borderRadius: '9999px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isPannedAway ? t.home.centerWindowBtn : t.home.windowStartBtn}
            </button>
          </div>
        </div>

        <MoonArcVisualizer
          evaluations={extendedEvaluations}
          selectedIndex={safeIdx}
          optimalWindow={cardWindow}
          optimalWindows={simulatorOptimalWindows}
          viewStartIndex={safeViewStart}
          viewCount={VISIBLE_COUNT}
          onPanViewStart={handlePanViewStart}
          onSelectIndex={handleManualScrub}
          height={200}
          temperatureUnit={settings.temperatureUnit}
          showFeelsLike={true}
          simpleAxis={simpleSimulator}
          horizonLabel={v22.horizonWord}
          latitudeDeg={location.latitude}
          longitudeDeg={location.longitude}
          selectedSolarEclipseState={currentSolarEclipseState}
          ephemerisMarkers={simulatorEphemerisMarkers}
          onPressEphemeris={openEphemerisZoom}
        />

        <div style={{ marginTop: '3px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: simpleSimulator ? 'center' : 'space-between',
              alignItems: 'center',
              gap: '8px',
              minHeight: '16px',
              fontSize: '10.5px',
              color: 'var(--mw-text-secondary)',
              marginBottom: '0px',
            }}
          >
            {!simpleSimulator && (
            <span
              style={{
                flex: '1 1 auto',
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {isLiveTracking ? t.home.scrubLiveHint : t.home.scrubExploreHint}
            </span>
            )}
            {(() => {
              const curDateMeta = formatShortDateWithOffset(current.timestampUtcMs, lang, liveNowUtcMs);
              return (
                <strong
                  className="mw-tabular"
                  style={{
                    flexShrink: 0,
                    fontSize: simpleSimulator
                      ? 'clamp(13px, 3.8vw, 14.5px)'
                      : 'clamp(11.5px, 3.3vw, 13px)',
                    fontWeight: 800,
                    color: !nightVision && curDateMeta.isToday ? '#7DD3FC' : 'var(--mw-gold)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {curDateMeta.label} · {formatLocalTime(current.timestampUtcMs, lang)}
                </strong>
              );
            })()}
          </div>
          {(() => {
            const span = Math.max(1, viewEndIndex - safeViewStart);
            const pct = Math.max(0, Math.min(100, ((safeIdx - safeViewStart) / span) * 100));
            const sunAlt = current.moon.sunAltitudeDeg;
            const isDay = sunAlt > 0;
            const isTwilight = !isDay && sunAlt > settings.twilightThresholdDeg;

            const thumbBg = nightVision
              ? '#240406'
              : isDay
                ? 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 100%)'
                : isTwilight
                  ? 'linear-gradient(135deg, #FDBA74 0%, #EA580C 100%)'
                  : 'linear-gradient(135deg, #FFFBEB 0%, #CBD5E1 100%)';

            const thumbHalo = nightVision
              ? 'rgba(224, 72, 62, 0.28)'
              : isDay
                ? 'rgba(251, 191, 36, 0.34)'
                : isTwilight
                  ? 'rgba(249, 115, 22, 0.32)'
                  : 'rgba(226, 232, 240, 0.28)';

            const thumbBorder = nightVision
              ? '#E0483E'
              : isDay
                ? '#FEF9C3'
                : isTwilight
                  ? '#FFEDD5'
                  : '#081229';

            const iconColor = nightVision
              ? '#FF6B61'
              : isDay
                ? '#78350F'
                : isTwilight
                  ? '#FFF7ED'
                  : '#0F172A';

            const fillBg = nightVision
              ? 'rgba(224, 72, 62, 0.55)'
              : isDay
                ? 'linear-gradient(90deg, rgba(251, 191, 36, 0.25), rgba(245, 158, 11, 0.78))'
                : isTwilight
                  ? 'linear-gradient(90deg, rgba(99, 102, 241, 0.35), rgba(249, 115, 22, 0.75))'
                  : 'linear-gradient(90deg, rgba(56, 189, 248, 0.25), rgba(247, 210, 106, 0.70))';

            // Punto exacto de cambio de día local (00:00) en el huso horario de la ubicación
            const startDayKey = getLocalDateKey(extendedEvaluations[safeViewStart].timestampUtcMs);
            let daySplitIdx: number | null = null;
            for (let i = safeViewStart + 1; i <= viewEndIndex; i += 1) {
              if (getLocalDateKey(extendedEvaluations[i].timestampUtcMs) !== startDayKey) {
                daySplitIdx = i;
                break;
              }
            }
            const daySplitPct =
              daySplitIdx !== null
                ? Math.max(0, Math.min(100, ((daySplitIdx - safeViewStart) / span) * 100))
                : null;

            return (
              <div>
              <div
                style={{
                  position: 'relative',
                  height: '30px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {/* Pista visual del deslizador con rayita discreta en el cambio de día (00:00) */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '6px',
                    borderRadius: '9999px',
                    background: 'var(--mw-scrubber-track)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    overflow: 'visible',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      width: `calc(${pct}% + ${14 - pct * 0.28}px)`,
                      height: '100%',
                      borderRadius: '9999px',
                      background: fillBg,
                    }}
                  />
                  {daySplitPct !== null && (
                    <span
                      style={{
                        position: 'absolute',
                        left: `calc(${daySplitPct}% + ${14 - daySplitPct * 0.28}px)`,
                        top: '-3px',
                        transform: 'translateX(-50%)',
                        width: '2px',
                        height: '10px',
                        borderRadius: '9999px',
                        background: nightVision ? 'rgba(224, 72, 62, 0.78)' : 'rgba(255, 255, 255, 0.62)',
                      }}
                    />
                  )}
                </div>

                {/* Tirador celeste dinámico (Sol de día · Crepúsculo · Luna de noche) */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: `calc(${pct}% + ${14 - pct * 0.28}px)`,
                    transform: 'translate(-50%, -50%)',
                    width: '28px',
                    height: '28px',
                    borderRadius: '9999px',
                    background: thumbBg,
                    border: `2px solid ${thumbBorder}`,
                    boxShadow: `0 0 0 4px ${thumbHalo}, 0 4px 14px rgba(0, 0, 0, 0.55)`,
                    display: 'grid',
                    placeItems: 'center',
                    pointerEvents: 'none',
                    transition: 'background 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
                  }}
                >
                  {isDay ? (
                    <Sun size={15} strokeWidth={2.5} color={iconColor} />
                  ) : isTwilight ? (
                    <Sunrise size={14} strokeWidth={2.4} color={iconColor} />
                  ) : (
                    <Moon size={14} strokeWidth={2.4} color={iconColor} />
                  )}
                </div>

                {/* Input nativo transparente encima para arrastre táctil y accesibilidad 100% fluida */}
                <input
                  type="range"
                  min={safeViewStart}
                  max={viewEndIndex}
                  step={1}
                  value={safeIdx}
                  onChange={(e) => handleManualScrub(Number(e.target.value))}
                  aria-label={t.home.simulatorTitle}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    margin: 0,
                    opacity: 0,
                    cursor: 'pointer',
                    touchAction: 'pan-y',
                    zIndex: 2,
                  }}
                />
              </div>

              {!simpleSimulator && (() => {
                const leftDate = formatShortDateWithOffset(
                  extendedEvaluations[safeViewStart].timestampUtcMs,
                  lang,
                  liveNowUtcMs,
                );
                const rightDate = formatShortDateWithOffset(
                  extendedEvaluations[viewEndIndex].timestampUtcMs,
                  lang,
                  liveNowUtcMs,
                );
                return (
                  <div
                    className="mw-tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: 'clamp(10px, 2.8vw, 11px)',
                      fontWeight: 700,
                      marginTop: '2px',
                    }}
                  >
                    <span
                      style={{
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: nightVision
                          ? 'var(--mw-text-primary)'
                          : leftDate.isToday
                            ? '#7DD3FC'
                            : '#FFFFFF',
                      }}
                    >
                      {leftDate.label}{' '}
                      {formatLocalTime(extendedEvaluations[safeViewStart].timestampUtcMs, lang)}
                    </span>
                    <span
                      style={{
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        textAlign: 'right',
                        color: nightVision
                          ? 'var(--mw-text-primary)'
                          : rightDate.isToday
                            ? '#7DD3FC'
                            : '#FFFFFF',
                      }}
                    >
                      {rightDate.label}{' '}
                      {formatLocalTime(extendedEvaluations[viewEndIndex].timestampUtcMs, lang)}
                    </span>
                  </div>
                );
              })()}
              </div>
            );
          })()}
        </div>
      </GlassCard>
      </div>
      </section>

      {/* JUNTA 1↔2: flecha contextual Opción A (solo móvil) */}
      {pageNeedsScroll && (
        <div ref={blockSeamBottomRef} className="mw-block-seam mw-block-seam-mobile-only">
          <span
            style={{
              fontSize: '10.5px',
              color: 'var(--mw-text-muted)',
              paddingLeft: '4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeBlock === 2 ? v22.scrollSimHint : v22.scrollCompassHint}
          </span>
          <button
            type="button"
            className="mw-block-seam-arrow"
            onClick={() => scrollToBlock(activeBlock === 2 ? 1 : 2)}
            aria-label={activeBlock === 2 ? v22.scrollToSimBlockAria : v22.scrollToCompassAria}
            title={activeBlock === 2 ? v22.scrollToSimBlockAria : v22.scrollToCompassAria}
          >
            {activeBlock === 2 ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      )}

      {/* BLOQUE 2: Brújula 3D + Condiciones Textuales (minimizable + simplificable) + Grid de 4 Métricas (minimizable + simplificable) */}
      <section
        ref={blockCompassRef}
        data-tour="compass-block"
        style={{ display: 'flex', flexDirection: 'column', gap: '8px', scrollMarginTop: '6px' }}
      >
      {collapsedCompass ? (
        <GlassCard
          padding="sm"
          onClick={() => {
            triggerSubtleHaptic();
            toggleHomeBlockCollapsed('compassWeather');
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              minHeight: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0,
                overflow: 'hidden',
              }}
            >
              <Compass size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: 'var(--mw-text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {v12.collapsedCompassTitle}
              </span>
            </div>
            <span
              aria-label={v12.expandBlockAria}
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 26,
                height: 26,
                borderRadius: '9999px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
                color: 'var(--mw-text-secondary)',
                flexShrink: 0,
              }}
            >
              <ChevronDown size={14} />
            </span>
          </div>
        </GlassCard>
      ) : (
      <GlassCard padding="sm" style={{ padding: '10px 12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '4px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <Compass size={13} color="var(--mw-gold)" />
            {v12.simpleCardCompass}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerSubtleHaptic();
              toggleHomeBlockCollapsed('compassWeather');
            }}
            aria-label={v12.collapseBlockAria}
            title={v12.collapseBlockAria}
            style={{
              width: 26,
              height: 26,
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-secondary)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <ChevronUp size={14} />
          </button>
        </div>
        {/* Brújula de Azimut + Barra de Elevación (1 sesión de 5 min/día en Básico · ilimitada en Pro) */}
        {(() => {
          const effectiveHeadingDeg = compass3dUnlocked ? compass.headingDeg : null;
          const effectivePitchDeg = compass3dUnlocked ? compass.pitchDeg : null;
          const isCompassActive =
            compass3dUnlocked && compass.status === 'active' && effectiveHeadingDeg !== null;
          const azDelta = isCompassActive
            ? computeSignedAngleDelta(effectiveHeadingDeg!, current.moon.position.azimuthDeg)
            : null;
          const isAzimuthAligned = azDelta !== null && Math.abs(azDelta) <= 10;

          const moonAlt = current.moon.position.altitudeDeg;
          const aboveHorizon = moonAlt > 0;
          const hasPitch = effectivePitchDeg !== null;
          const pitchDelta = hasPitch ? Math.max(0, moonAlt) - effectivePitchDeg! : null;
          const isElevationLocked =
            isAzimuthAligned &&
            aboveHorizon &&
            pitchDelta !== null &&
            Math.abs(pitchDelta) <= ELEVATION_TOLERANCE_DEG;

          const trialMin = Math.floor(compass3dRemainingSec / 60);
          const trialSec = Math.max(0, compass3dRemainingSec % 60);
          const trialCountdownText = `${String(trialMin).padStart(2, '0')}:${String(trialSec).padStart(2, '0')}`;

          let guidanceText: string;
          if (!compass3dUnlocked) {
            guidanceText = compass3dCanTryToday
              ? t.home.compassFixedNorth
              : t.pro.compassTrialEnded;
          } else if (isCompassActive && azDelta !== null) {
            if (isAzimuthAligned) {
              if (!aboveHorizon) {
                guidanceText = t.home.compassAlignedBelow(formatAltitudeDeg(moonAlt));
              } else if (isElevationLocked) {
                guidanceText = t.home.compassExactLock(formatAltitudeDeg(moonAlt));
              } else if (pitchDelta !== null) {
                const absPitch = Math.round(Math.abs(pitchDelta));
                guidanceText =
                  pitchDelta > 0
                    ? t.home.compassTiltUp(absPitch)
                    : t.home.compassTiltDown(absPitch);
              } else {
                guidanceText = t.home.compassAlignedSimple(formatAltitudeDeg(moonAlt));
              }
            } else {
              const absDeg = Math.round(Math.abs(azDelta));
              guidanceText =
                azDelta > 0 ? t.home.compassTurnRight(absDeg) : t.home.compassTurnLeft(absDeg);
            }
          } else if (compass.status === 'requesting') {
            guidanceText = t.home.compassCalibrating;
          } else if (compass.status === 'needs_permission') {
            guidanceText = t.home.compassNeedsTap;
          } else if (compass.status === 'denied') {
            guidanceText = t.home.compassBlockedFallback;
          } else {
            guidanceText = t.home.compassFixedNorth;
          }

          const showSensorRetryButton =
            compass3dUnlocked &&
            (compass.status === 'needs_permission' || compass.status === 'denied');

          const handleStartCompassTrial = () => {
            void compass.start();
            triggerSubtleHaptic();
          };

          const showBelowGuidance =
            isCompassActive ||
            compass.status === 'requesting' ||
            compass.status === 'denied' ||
            (!compass3dUnlocked && !compass3dCanTryToday);

          return (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {/* Diseño compacto en 1 fila: dial a la izquierda, métricas + botón a la derecha */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <AzimuthCompass
                  azimuthDeg={current.moon.position.azimuthDeg}
                  altitudeDeg={moonAlt}
                  deviceHeadingDeg={effectiveHeadingDeg}
                  moonriseAzimuthDeg={riseAzimuth}
                  moonsetAzimuthDeg={setAzimuth}
                  size={isAzimuthAligned ? 78 : 82}
                  showCaption={false}
                />

                {isAzimuthAligned && (
                  <ElevationInclinometer
                    targetAltitudeDeg={moonAlt}
                    devicePitchDeg={effectivePitchDeg}
                    height={78}
                  />
                )}

                <div
                  className="mw-compass-metrics"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', fontSize: simpleCompass ? 'clamp(12px, 3.3vw, 13.5px)' : 'clamp(11px, 3vw, 12px)' }}>
                    <span style={{ color: 'var(--mw-text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.home.moonAltitude}</span>
                    <strong className="mw-tabular" style={{ color: 'var(--mw-text-primary)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {simpleCompass
                        ? moonAlt <= 0
                          ? v22.moonAltSimpleBelow
                          : moonAlt < 20
                            ? v22.moonAltSimpleLow
                            : moonAlt < 45
                              ? v22.moonAltSimpleMid
                              : v22.moonAltSimpleHigh
                        : `${formatAltitudeDeg(moonAlt)} · ${trendText}`}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', fontSize: simpleCompass ? 'clamp(12px, 3.3vw, 13.5px)' : 'clamp(11px, 3vw, 12px)' }}>
                    <span style={{ color: 'var(--mw-text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.home.moonAzimuth}</span>
                    <strong className="mw-tabular" style={{ color: 'var(--mw-gold)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                      {simpleCompass
                        ? v22.cardinalsFull[
                            Math.round((((current.moon.position.azimuthDeg % 360) + 360) % 360) / 45) % 8
                          ]
                        : formatAzimuth(current.moon.position.azimuthDeg, lang)}
                    </strong>
                  </div>
                  {effectiveHeadingDeg !== null && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', fontSize: simpleCompass ? 'clamp(11.5px, 3.2vw, 13px)' : 'clamp(11px, 3vw, 12px)' }}>
                      <span style={{ color: 'var(--mw-text-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.home.phoneHeading}</span>
                      <strong className="mw-tabular" style={{ color: nightVision ? 'var(--mw-gold)' : '#38BDF8', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {simpleCompass
                          ? v22.cardinalsFull[
                              Math.round((((effectiveHeadingDeg % 360) + 360) % 360) / 45) % 8
                            ]
                          : formatAzimuth(effectiveHeadingDeg, lang)}
                      </strong>
                    </div>
                  )}

                  {/* Acciones compactas integradas a la derecha del dial (sin obligar a hacer scroll) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', marginTop: '2px' }}>
                    {!compass3dUnlocked && compass3dCanTryToday && (
                      <button
                        type="button"
                        onClick={handleStartCompassTrial}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          minHeight: '30px',
                          padding: '4px 10px',
                          borderRadius: '9999px',
                          border: '1px solid var(--mw-border-hero)',
                          background: 'var(--mw-gold-soft)',
                          color: 'var(--mw-gold)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Navigation size={11} />
                        <span>{t.pro.compassTrialBtn}</span>
                      </button>
                    )}

                    {!compass3dUnlocked && !compass3dCanTryToday && (
                      <button
                        type="button"
                        onClick={() => openPaywall('compass_3d')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          minHeight: '30px',
                          padding: '4px 10px',
                          borderRadius: '9999px',
                          border: '1px solid var(--mw-border-hero)',
                          background: 'var(--mw-gold)',
                          color: '#081229',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Crown size={11} />
                        <span>{t.pro.compassUnlockProBtn}</span>
                      </button>
                    )}

                    {showSensorRetryButton && (
                      <button
                        type="button"
                        onClick={() => compass.start()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          minHeight: '30px',
                          padding: '4px 11px',
                          borderRadius: '9999px',
                          border: '1px solid var(--mw-border-hero)',
                          background: 'var(--mw-gold-soft)',
                          color: 'var(--mw-gold)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Navigation size={11} />
                        <span>
                          {compass.status === 'denied' ? t.common.retry : t.home.compassActivateBtn}
                        </span>
                      </button>
                    )}

                    {isCompassActive && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            triggerSubtleHaptic();
                            setCompassCalOpen(true);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            minHeight: '28px',
                            padding: '4px 9px',
                            borderRadius: '9999px',
                            border: '1px solid var(--mw-border-hero)',
                            background: 'var(--mw-gold-soft)',
                            color: 'var(--mw-gold)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span>{routeFlow.compassCalBtn}</span>
                        </button>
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
                            minHeight: '28px',
                            padding: '4px 9px',
                            borderRadius: '9999px',
                            border: '1px solid var(--mw-border)',
                            background: 'var(--mw-surface-subtle)',
                            color: 'var(--mw-text-secondary)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span>{routeFlow.compassOffBtn}</span>
                        </button>
                      </>
                    )}

                    {!isPro && compass3dUnlocked && (
                      <span
                        className="mw-tabular"
                        style={{ fontSize: '10px', fontWeight: 600, color: 'var(--mw-gold)', whiteSpace: 'nowrap' }}
                      >
                        {t.pro.compassTrialActive(trialCountdownText)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {compass.needsCalibration && (
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    setCompassCalOpen(true);
                  }}
                  style={{
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: nightVision ? 'var(--mw-gold)' : '#fbbf24',
                    background: nightVision ? 'rgba(224,72,62,0.12)' : 'rgba(245,158,11,0.12)',
                    border: nightVision
                      ? '1px solid rgba(224,72,62,0.34)'
                      : '1px solid rgba(245,158,11,0.32)',
                    borderRadius: '10px',
                    padding: '5px 9px',
                    cursor: 'pointer',
                  }}
                >
                  <span>⚠ {v21.compassNeedsCal}</span>
                  <span style={{ textDecoration: 'underline', fontWeight: 800 }}>
                    {routeFlow.compassCalBtn}
                  </span>
                </button>
              )}

              {isCompassActive && currentSolarProximity.level === 'danger' && (
                <div
                  className="mw-tabular mw-solar-danger-pulse"
                  role="alert"
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: nightVision ? '#FCA5A5' : '#FEE2E2',
                    background: nightVision
                      ? 'rgba(180, 28, 28, 0.24)'
                      : 'rgba(220, 38, 38, 0.18)',
                    border: nightVision
                      ? '1px solid rgba(239, 68, 68, 0.52)'
                      : '1px solid rgba(248, 113, 113, 0.48)',
                    borderRadius: '10px',
                    padding: '5px 9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    textAlign: 'center',
                  }}
                >
                  <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                  <span>
                    {solarSafety.compassDangerBanner(
                      currentSolarProximity.separationDeg < 1
                        ? '<1'
                        : currentSolarProximity.separationDeg.toFixed(1),
                    )}
                  </span>
                </div>
              )}

              {showBelowGuidance && (
                <div
                  style={{
                    padding: '6px 10px',
                    borderRadius: '10px',
                    background: isElevationLocked
                      ? nightVision
                        ? 'var(--mw-gold-soft)'
                        : 'rgba(38, 173, 124, 0.14)'
                      : isAzimuthAligned
                        ? 'var(--mw-gold-soft)'
                        : 'var(--mw-surface-subtle)',
                    border: isElevationLocked
                      ? nightVision
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid rgba(38, 173, 124, 0.46)'
                      : isAzimuthAligned
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
                  }}
                >
                  <div
                    className="mw-tabular"
                    style={{
                      fontSize: '11.5px',
                      fontWeight: isAzimuthAligned ? 700 : 500,
                      lineHeight: 1.35,
                      color: isElevationLocked
                        ? nightVision
                          ? 'var(--mw-gold)'
                          : '#26AD7C'
                        : isAzimuthAligned
                          ? 'var(--mw-gold)'
                          : 'var(--mw-text-primary)',
                    }}
                  >
                    {guidanceText}
                  </div>
                  {isCompassActive && !compass.isAbsolute && (
                    <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '2px', lineHeight: 1.3 }}>
                      {t.home.compassRelativeHint}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Condiciones textuales autónomas DEBAJO de la brújula (altura acotada y limpia) */}
        {(() => {
          const toneAccent = nightVision
            ? momentNarrative.tone === 'alert'
              ? '#E0483E'
              : 'var(--mw-gold)'
            : momentNarrative.tone === 'good'
              ? '#26AD7C'
              : momentNarrative.tone === 'alert'
                ? '#F97316'
                : momentNarrative.tone === 'caution'
                  ? '#FBBF24'
                  : '#7DD3FC';
          const toneBg = nightVision
            ? 'rgba(18, 3, 5, 0.92)'
            : momentNarrative.tone === 'good'
              ? 'rgba(38, 173, 124, 0.08)'
              : momentNarrative.tone === 'alert'
                ? 'rgba(249, 115, 22, 0.09)'
                : 'var(--mw-surface-subtle)';
          const toneBorder = nightVision
            ? 'var(--mw-border)'
            : momentNarrative.tone === 'good'
              ? 'rgba(38, 173, 124, 0.30)'
              : momentNarrative.tone === 'alert'
                ? 'rgba(249, 115, 22, 0.34)'
                : 'var(--mw-border)';

          const openNarrativeZoom = () =>
            openZoom({
              title: momentNarrative.sectionTitle,
              badge: momentNarrative.badge,
              accentColor: toneAccent,
              bodyText: momentNarrative.summary,
              chips: momentNarrative.gearChips,
            });

          return (
            <div
              role="button"
              tabIndex={0}
              onClick={openNarrativeZoom}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openNarrativeZoom();
                }
              }}
              style={{
                marginTop: '8px',
                padding: '8px 10px',
                borderRadius: '12px',
                background: toneBg,
                border: `1px solid ${toneBorder}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'nowrap',
                }}
              >
                <span
                  className="mw-tabular"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    flex: '1 1 auto',
                    minWidth: 0,
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--mw-text-primary)',
                  }}
                >
                  <FileText size={12} color={toneAccent} style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      minWidth: 0,
                    }}
                  >
                    {momentNarrative.sectionTitle}
                  </span>
                  <ZoomIn size={11} style={{ opacity: 0.5, flexShrink: 0 }} />
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: toneAccent,
                    background: nightVision ? 'var(--mw-gold-soft)' : `${toneAccent}1A`,
                    border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${toneAccent}44`}`,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    whiteSpace: 'nowrap',
                    maxWidth: '48%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    flexShrink: 0,
                  }}
                >
                  {momentNarrative.badge}
                </span>
              </div>

              {!simpleCompass && (
              <p
                style={{
                  margin: 0,
                  fontSize: '11.5px',
                  lineHeight: 1.4,
                  color: 'var(--mw-text-secondary)',
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                }}
              >
                {momentNarrative.summary}
              </p>
              )}

              {momentNarrative.gearChips.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {momentNarrative.gearChips.map((chip) => (
                    <span
                      key={chip}
                      style={{
                        fontSize: simpleCompass ? '11px' : '10px',
                        fontWeight: 600,
                        color: 'var(--mw-text-primary)',
                        background: 'var(--mw-bg-deep)',
                        border: '1px solid var(--mw-border)',
                        padding: '2px 7px',
                        borderRadius: '9999px',
                      }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </GlassCard>
      )}

      {/* 4. GRID DE 4 MÉTRICAS (minimizable + simplificable · cada tarjeta abre ventana emergente ampliada) */}
      {collapsedMetrics ? (
        <GlassCard
          padding="sm"
          onClick={() => {
            triggerSubtleHaptic();
            toggleHomeBlockCollapsed('metricsGrid');
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              minHeight: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0,
                overflow: 'hidden',
              }}
            >
              <Sunrise size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: 'var(--mw-text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {v12.metricsGroupTitle}
              </span>
            </div>
            <span
              aria-label={v12.expandBlockAria}
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 26,
                height: 26,
                borderRadius: '9999px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
                color: 'var(--mw-text-secondary)',
                flexShrink: 0,
              }}
            >
              <ChevronDown size={14} />
            </span>
          </div>
        </GlassCard>
      ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 4px',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'var(--mw-text-secondary)',
            }}
          >
            {v12.metricsGroupTitle}
          </span>
          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              toggleHomeBlockCollapsed('metricsGrid');
            }}
            aria-label={v12.collapseBlockAria}
            title={v12.collapseBlockAria}
            style={{
              width: 26,
              height: 26,
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-secondary)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronUp size={14} />
          </button>
        </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '10px',
        }}
      >
        <GlassCard padding="sm" onClick={openRiseSetZoom}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '4px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <Sunrise size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {t.home.riseSet}
              </span>
            </span>
            {!simpleMetrics && <ZoomIn size={11} style={{ opacity: 0.45, flexShrink: 0 }} />}
          </div>
          <div
            className="mw-display mw-tabular"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              marginTop: '6px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: simpleMetrics
                  ? 'clamp(13px, 3.7vw, 15.5px)'
                  : 'clamp(12px, 3.4vw, 13.5px)',
                fontWeight: 700,
                color: 'var(--mw-text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
              title={t.common.moonWord}
            >
              <Moon size={simpleMetrics ? 13 : 12} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ↑{current.moon.moonriseUtcMs ? formatLocalTime(current.moon.moonriseUtcMs, lang) : '--:--'}{' '}
                ↓{current.moon.moonsetUtcMs ? formatLocalTime(current.moon.moonsetUtcMs, lang) : '--:--'}
              </span>
            </div>
            {!simpleMetrics && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: 'clamp(11.5px, 3.2vw, 12.5px)',
                fontWeight: 600,
                color: 'var(--mw-text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
            >
              <Sun size={12} color="var(--mw-silver)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ↑{forecast.events.sunriseUtcMs ? formatLocalTime(forecast.events.sunriseUtcMs, lang) : '--:--'}{' '}
                ↓{forecast.events.sunsetUtcMs ? formatLocalTime(forecast.events.sunsetUtcMs, lang) : '--:--'}
              </span>
            </div>
            )}
          </div>
          {!simpleMetrics && (
          <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '3px' }}>
            {forecast.events.nauticalDuskUtcMs && forecast.events.nauticalDawnUtcMs
              ? t.home.darknessRange(
                  formatLocalTime(forecast.events.nauticalDuskUtcMs, lang),
                  formatLocalTime(forecast.events.nauticalDawnUtcMs, lang),
                )
              : t.home.operationalNight}
          </div>
          )}
        </GlassCard>

        <GlassCard padding="sm" onClick={openVisibilitySunZoom}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '4px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <Eye size={13} color="var(--mw-silver)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {v12.visibilityCardTitle}
              </span>
            </span>
            {!simpleMetrics && <ZoomIn size={11} style={{ opacity: 0.45, flexShrink: 0 }} />}
          </div>
          <div
            className="mw-display mw-tabular"
            style={{
              fontSize: simpleMetrics
                ? 'clamp(14px, 4vw, 18px)'
                : 'clamp(13.5px, 3.8vw, 16px)',
              fontWeight: 700,
              marginTop: '6px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {current.weather.hasRealWeather !== false && current.weather.visibilityMeters < 4000
              ? v12.airClarityFog
              : current.moon.sunAltitudeDeg > 0
                ? v12.skyStateDay
                : current.moon.sunAltitudeDeg > settings.twilightThresholdDeg
                  ? v12.skyStateTwilight
                  : v12.skyStateNight}
          </div>
          {!simpleMetrics && (
          <div
            className="mw-tabular"
            style={{
              fontSize: '11px',
              color: 'var(--mw-text-muted)',
              marginTop: '2px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {current.weather.hasRealWeather !== false &&
            typeof current.weather.pressureHpa === 'number'
              ? (() => {
                  const pVal = Math.round(current.weather.pressureHpa);
                  const arrow = getPressureTrendArrow(pressureTrend3hHpa);
                  const delta =
                    pressureTrend3hHpa !== null && Math.abs(pressureTrend3hHpa) >= 2
                      ? ` (${pressureTrend3hHpa > 0 ? '+' : ''}${Math.round(pressureTrend3hHpa)})`
                      : '';
                  return `${pVal} hPa${arrow ? ` ${arrow}` : ''}${delta}`;
                })()
              : current.weather.hasRealWeather !== false
                ? current.weather.visibilityMeters < 4000
                  ? `${(current.weather.visibilityMeters / 1000).toFixed(1)} km`
                  : current.weather.visibilityMeters < 10_000
                    ? v12.airClarityHaze
                    : v12.airClarityClear
                : t.home.sunAt(formatAltitudeDeg(current.moon.sunAltitudeDeg))}
          </div>
          )}
        </GlassCard>

        <GlassCard padding="sm" onClick={openCloudsRainZoom}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '4px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <Cloud size={13} color="var(--mw-silver)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {t.home.cloudsRain}
              </span>
            </span>
            {!simpleMetrics && <ZoomIn size={11} style={{ opacity: 0.45, flexShrink: 0 }} />}
          </div>
          {(() => {
            const hasReal = current.weather.hasRealWeather !== false;
            const atm = decomposeAtmosphereObstruction(current.weather);
            const pop = current.weather.precipitationProbabilityPercent;
            const obsSub: string[] = [];
            if (hasReal) {
              if (atm.nonFogCloudsPercent >= 10 || atm.fogPercent < 20) {
                obsSub.push(
                  `${atm.isCirrusDominant ? v18.obsCirrus : v18.obsClouds} ${atm.nonFogCloudsPercent}%`,
                );
              }
              if (atm.fogPercent >= 15) {
                obsSub.push(`${v18.obsFog} ${atm.fogPercent}%`);
              }
            }
            return (
              <>
                <div
                  className="mw-display mw-tabular"
                  style={{
                    fontSize: simpleMetrics
                      ? 'clamp(14px, 4vw, 18px)'
                      : 'clamp(13.5px, 3.8vw, 16px)',
                    fontWeight: 700,
                    marginTop: '6px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {!hasReal
                    ? '—'
                    : atm.isFogDominant
                      ? `🌫 ${atm.fogPercent}% · 💧 ${pop}%`
                      : simpleMetrics
                        ? `☁ ${atm.nonFogCloudsPercent}% · 💧 ${pop}%`
                        : `${atm.nonFogCloudsPercent}% · ${pop}%`}
                </div>
                {!simpleMetrics && (
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--mw-text-muted)',
                      marginTop: '2px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {!hasReal ? v12.noWeatherDataShort : obsSub.join(' · ') || t.home.interpolatedOpenMeteo}
                  </div>
                )}
              </>
            );
          })()}
        </GlassCard>

        <GlassCard padding="sm" onClick={openTempWindZoom}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '4px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
              <Thermometer size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {t.home.tempWind}
              </span>
            </span>
            {!simpleMetrics && <ZoomIn size={11} style={{ opacity: 0.45, flexShrink: 0 }} />}
          </div>
          <div
            className="mw-display mw-tabular"
            style={{
              fontSize: simpleMetrics
                ? 'clamp(13.5px, 3.8vw, 17px)'
                : 'clamp(12.5px, 3.5vw, 15.5px)',
              fontWeight: 700,
              marginTop: '6px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {current.weather.hasRealWeather === false
              ? '— · —'
              : `${formatTemperature(current.weather.temperatureC, settings.temperatureUnit)} · ${formatWindSpeed(current.weather.windSpeedMs, settings.windUnit)}${
                  typeof current.weather.windFromDirectionDeg === 'number'
                    ? ` ${windDirectionArrowChar(current.weather.windFromDirectionDeg)}`
                    : ''
                }`}
          </div>
          {!simpleMetrics && (
          <div
            className="mw-tabular"
            style={{
              fontSize: '11px',
              color: 'var(--mw-text-muted)',
              marginTop: '2px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {current.weather.hasRealWeather === false
              ? v12.noWeatherDataShort
              : [
                  `${v17.feelsLikeShort} ${formatTemperature(
                    current.weather.feelsLikeC ??
                      calculateFeelsLikeC(
                        current.weather.temperatureC,
                        current.weather.windSpeedMs,
                        current.weather.relativeHumidityPercent,
                      ),
                    settings.temperatureUnit,
                  )}`,
                  typeof current.weather.relativeHumidityPercent === 'number'
                    ? `${current.weather.relativeHumidityPercent}% ${v17.humidityShort}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
          </div>
          )}
        </GlassCard>
      </div>
      </div>
      )}
      </section>

      {/* Ventana emergente de lectura ampliada (accesibilidad / baja visión) */}
      <ZoomDetailModal
        detail={zoomDetail}
        closeHint={t.common.tapOutsideToClose}
        onClose={() => setZoomDetail(null)}
      />

      {/* Zoom protagonista de la Luna (tocar el astro en la tarjeta principal) */}
      <MoonHeroZoomModal
        open={moonHeroZoomOpen}
        evaluation={current}
        eclipseState={currentEclipseState}
        solarEclipseState={currentSolarEclipseState}
        solarProximity={currentSolarProximity}
        locationName={location.name}
        temperatureUnit={settings.temperatureUnit}
        windUnit={settings.windUnit}
        isLiveTracking={isLiveTracking}
        onClose={() => setMoonHeroZoomOpen(false)}
      />

      {/* Vista previa interactiva de Compartir (Ventana Óptima vs Mi selección 1h–4h) */}
      <ShareWalkModal
        open={shareModalOpen}
        location={location}
        optimalWindow={cardWindow}
        evaluations={extendedEvaluations}
        selectedIndex={safeIdx}
        temperatureUnit={settings.temperatureUnit}
        onClose={() => setShareModalOpen(false)}
        onShared={() => {
          setShareFeedback(true);
          setTimeout(() => setShareFeedback(false), 2200);
        }}
      />

      {/* Popup guiado de calibración de brújula (figura en 8 / ∞) */}
      <CompassCalibrationModal
        open={compassCalOpen}
        needsCalibration={compass.needsCalibration}
        isCalibrated={compass.status === 'active' && compass.calibrationState === 'calibrated'}
        onClose={() => setCompassCalOpen(false)}
      />

      {/* Selector de actividad nocturna por defecto (icono grande en «Ventana Ruta») */}
      <ActivityProfilePickerModal
        open={activityPickerOpen}
        onClose={() => setActivityPickerOpen(false)}
        onSelected={(nextAct) => {
          const label =
            nextAct === 'mushing_snow'
              ? ap.mushingTitle
              : nextAct === 'ski_touring'
                ? ap.skiTitle
                : nextAct === 'marine_night'
                  ? ap.marineTitle
                  : nextAct === 'trail_running'
                    ? ap.runningTitle
                    : nextAct === 'stars_aurora'
                      ? ap.auroraTitle
                      : ap.hikingTitle;
          showHeaderToast(label);
        }}
      />
    </div>
  );
};
