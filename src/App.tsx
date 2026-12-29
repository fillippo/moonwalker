import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CalendarDays, MapPin, Moon, Settings, Sparkles, X, type LucideIcon } from 'lucide-react';
import {
  initializeBilling,
  syncExistingPurchases,
  useEntitlementsStore,
} from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getRouteFlowStrings } from '@/core/i18n/routeFlowStrings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import type { ActiveGpxTrack } from '@/core/utils/gpxTrackFollower';
import {
  detectApproximateGeoLocation,
  detectDebugBuild,
  dismissNativeActivityHazardAlert,
  getDeviceCurrentLocation,
  phaseToMoonEmoji,
  requestNativeNotificationPermission,
  showNativeActivityHazardAlert,
  startNativeActivityTracking,
  stopNativeActivityTracking,
  syncNativeEphemerisNotification,
  syncNativeNightVisionImmersive,
  syncNativeScoreAlertNotification,
  syncNativeTorchGesture,
  syncNativeWidgetsAndStatusBar,
} from '@/core/native/moonWalkerNative';
import {
  useActivitySessionStore,
  type ActivityRunMode,
} from '@/core/state/useActivitySessionStore';
import {
  evaluateActivityRadar,
  fetchActivityHazardBubble,
  fetchCorridorHazardBubbles,
  haversineMeters,
  type HazardCategory,
  type LiveGpsFix,
} from '@/core/utils/activityRadarEngine';
import {
  moonNightRepository,
  type WeatherSeriesResult,
} from '@/core/network';
import {
  DEFAULT_ROUTE_DURATION_MINUTES,
  getSelectedLocation,
  hydrateStateFromNativeBackup,
  isTodayIso,
  parseLocalDateIso,
  registerMoonWalkerPersistListener,
  useMoonWalkerStore,
  type AppTab,
} from '@/core/state/useMoonWalkerStore';
import { useCloudSyncStore } from '@/core/state/useCloudSyncStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { getSunAltitudeDeg } from '@/core/utils/astronomyEngine';
import { calculateNaturalNightLight } from '@/core/utils/naturalNightLight';
import { getTodayAndTomorrowEphemerides } from '@/core/utils/celestialEvents';
import { parseMoonWalkerDeepLink } from '@/core/utils/deepLink';
import { resolveSharedExternalRoute } from '@/core/utils/externalRouteResolver';
import { fetchAuroraSnapshot, type AuroraSnapshot } from '@/core/network/auroraClient';
import { fetchTimeZoneForCoords, reverseGeocodeLocation } from '@/core/network/openMeteoClient';
import { calculateFeelsLikeC, formatTemperature } from '@/core/utils/formatters';
import {
  computeSnowAdjustedLightPct,
  evaluateCanineThermalAdvisory,
  evaluateTrailRunningAdvisory,
  findBestDarkSkyWindow,
  NIGHT_ACTIVITY_PROFILES,
} from '@/core/utils/nightActivityProfiles';
import { computeEffectiveRisk } from '@/core/utils/activityRiskMatrix';
import { getLocalDateKey, resolveLocationTimeZone, setActiveTimeZone } from '@/core/utils/timeUtils';
import {
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import {
  aggregateAreaCanopyAnalysis,
  aggregateGpxCanopyAnalysis,
  buildAreaSampleCoords,
  fetchCanopySamples,
} from '@/core/utils/routeTerrainAnalyzer';
import {
  applyTerrainCorrection,
  fetchTerrainHorizonProfile,
  getCachedHorizonProfile,
  type TerrainHorizonProfile,
} from '@/core/utils/horizonProfile';
import { formatLocalTime } from '@/core/utils/timeUtils';
import {
  ActivityMiniPill,
  ActivityRadarModal,
  LinkedRouteBanner,
  ProPaywallModal,
  SAFETY_DISCLAIMER_VERSION,
  SafetyDisclaimerModal,
  SaveCalendarModal,
  StartActivityModal,
  WelcomeTourOverlay,
} from '@/design_system';
import { EphemeridesScreen } from '@/features/ephemerides';
import { FavoritesScreen } from '@/features/favorites';
import { ForecastScreen } from '@/features/forecast';
import { HomeScreen } from '@/features/home';
import { OnboardingView } from '@/features/onboarding/OnboardingView';
import { PlannerScreen } from '@/features/planner';
import { SettingsScreen } from '@/features/settings';

const INITIAL_WEATHER: WeatherSeriesResult = {
  hourly: [],
  source: 'offline_fallback',
  updatedAtUtcMs: null,
};

/** Evita reabrir el tour al cambiar de pestaña dentro de la misma sesión si el usuario aún no marcó "no mostrar al inicio" */
let tourAutoPromptedThisSession = false;

const NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  key: 'home' | 'forecast' | 'ephemerides' | 'favorites' | 'settings';
  Icon: LucideIcon;
}> = [
  { id: 'home', key: 'home', Icon: Moon },
  { id: 'forecast', key: 'forecast', Icon: CalendarDays },
  { id: 'ephemerides', key: 'ephemerides', Icon: Sparkles },
  { id: 'favorites', key: 'favorites', Icon: MapPin },
  { id: 'settings', key: 'settings', Icon: Settings },
];

export const App: React.FC = () => {
  const { lang, t, v12 } = useI18n();
  const onboardingCompleted = useMoonWalkerStore((s) => s.onboardingCompleted);
  const activeTab = useMoonWalkerStore((s) => s.activeTab);
  const plannerModalOpen = useMoonWalkerStore((s) => s.plannerModalOpen);
  const closePlannerModal = useMoonWalkerStore((s) => s.closePlannerModal);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const startWelcomeTour = useMoonWalkerStore((s) => s.startWelcomeTour);
  const welcomeTourOpen = useMoonWalkerStore((s) => s.welcomeTourOpen);
  const acceptSafetyDisclaimer = useMoonWalkerStore((s) => s.acceptSafetyDisclaimer);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const plannedDurationMinutes = useMoonWalkerStore((s) => s.plannedDurationMinutes);
  const settings = useMoonWalkerStore((s) => s.settings);
  const needsSafetyAcceptance =
    settings.safetyDisclaimerAcceptedVersion !== SAFETY_DISCLAIMER_VERSION;
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const ephemeralRouteLocation = useMoonWalkerStore((s) => s.ephemeralRouteLocation);
  const savedLocations = useMoonWalkerStore((s) => s.savedLocations);
  const selectedLocationId = useMoonWalkerStore((s) => s.selectedLocationId);
  const simulatorSelectedUtcMs = useMoonWalkerStore((s) => s.simulatorSelectedUtcMs);
  const updateLocationTimeZone = useMoonWalkerStore((s) => s.updateLocationTimeZone);
  const location = useMoonWalkerStore(getSelectedLocation);
  const primarySavedLocation = useMemo(
    () => savedLocations.find((l) => l.id === selectedLocationId) ?? savedLocations[0],
    [savedLocations, selectedLocationId],
  );
  const primarySavedTz = resolveLocationTimeZone(primarySavedLocation);
  const activeLocationTz = resolveLocationTimeZone(location);
  useEffect(() => {
    setActiveTimeZone(activeLocationTz);
  }, [activeLocationTz]);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarModalOpenedAtMs, setCalendarModalOpenedAtMs] = useState<number>(() => Date.now());
  const [startActivityModalOpen, setStartActivityModalOpen] = useState(false);
  const [gpxStartChoiceOpen, setGpxStartChoiceOpen] = useState(false);
  const v21 = getV21Strings(lang);
  const routeFlow = getRouteFlowStrings(lang);

  const activityActive = useActivitySessionStore((s) => s.active);
  const activityMode = useActivitySessionStore((s) => s.mode);
  const activityLatestGps = useActivitySessionStore((s) => s.latestGps);
  const activityBreadcrumbs = useActivitySessionStore((s) => s.breadcrumbs);
  const activityReturningHome = useActivitySessionStore((s) => s.returningHome);
  const activityHazards = useActivitySessionStore((s) => s.hazards);
  const activityCanopyPoints = useActivitySessionStore((s) => s.canopyPoints);
  const activityBubbleCenter = useActivitySessionStore((s) => s.hazardsBubbleCenter);
  const activityMutedUntilByKind = useActivitySessionStore((s) => s.mutedUntilByKind);
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const resetToToday = useMoonWalkerStore((s) => s.resetToToday);
  const webGeoWatchIdRef = useRef<number | null>(null);
  const bubbleFetchInFlightRef = useRef<boolean>(false);
  const startupGeoCheckedRef = useRef<boolean>(false);
  const lastActivityResyncRef = useRef<{
    lat: number;
    lon: number;
    ele: number | null;
    tsUtcMs: number;
  } | null>(null);
  const activityResyncInFlightRef = useRef<boolean>(false);
  const lastForegroundResyncRef = useRef<{
    lat: number;
    lon: number;
    ele: number | null;
    tsUtcMs: number;
  } | null>(null);
  const foregroundResyncInFlightRef = useRef<boolean>(false);
  const followCurrentLocation = useMoonWalkerStore((s) => s.followCurrentLocation);

  // Aislar la posición de scroll entre pestañas: el scroll de Inicio (Luna→Brújula) nunca desplaza
  // las demás pestañas, que siempre arrancan arriba del todo (o recuerdan solo su propio scroll).
  const tabScrollPosRef = useRef<Partial<Record<AppTab, number>>>({});
  const prevActiveTabRef = useRef<AppTab>(activeTab);
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const prevTab = prevActiveTabRef.current;
    if (prevTab !== activeTab) {
      tabScrollPosRef.current[prevTab] = window.scrollY;
      prevActiveTabRef.current = activeTab;
      // Las pestañas con cabecera fija interna (Ruta, 7d/Mes, Efemérides, Lugares) deben fijar window en top=0;
      // Inicio y Ajustes restauran su propio scroll independiente (0 la primera vez).
      const usesInternalScroll =
        activeTab === 'planner' ||
        activeTab === 'forecast' ||
        activeTab === 'ephemerides' ||
        activeTab === 'favorites';
      const targetY = usesInternalScroll ? 0 : (tabScrollPosRef.current[activeTab] ?? 0);
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    }
  }, [activeTab]);

  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const syncDayRollover = useEntitlementsStore((s) => s.syncDayRollover);
  const getNightVisionRemainingSeconds = useEntitlementsStore(
    (s) => s.getNightVisionRemainingSeconds,
  );
  const consumeNightVisionSeconds = useEntitlementsStore((s) => s.consumeNightVisionSeconds);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const [weatherResult, setWeatherResult] = useState<WeatherSeriesResult>(INITIAL_WEATHER);
  const [primaryWeatherResult, setPrimaryWeatherResult] =
    useState<WeatherSeriesResult>(INITIAL_WEATHER);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [horizonProfile, setHorizonProfile] = useState<TerrainHorizonProfile | null>(() =>
    getCachedHorizonProfile(location.latitude, location.longitude),
  );

  // Inicializar respaldo nativo, enlaces profundos compartidos, facturación, detección de build Debug y reinicio diario
  useEffect(() => {
    void hydrateStateFromNativeBackup();
    syncDayRollover();
    void initializeBilling();
    registerMoonWalkerPersistListener(() => {
      useCloudSyncStore.getState().scheduleAutoPush();
    });
    // Descarga silenciosa automática en segundo plano si el usuario Pro tiene código vinculado
    void useCloudSyncStore.getState().pullAndMerge();
    void detectDebugBuild().then((isDebug) => {
      useEntitlementsStore.getState().setDebugBuild(isDebug);
    });

    // Procesar enlace profundo entrante (?lat=&lon=&name=&date=&t=&red=1) y posible ruta vinculada (?linkedRoute=...)
    if (typeof window !== 'undefined' && window.location.search) {
      const initialSearch = window.location.search;
      const parsed = parseMoonWalkerDeepLink(initialSearch);
      if (parsed) {
        const mw = useMoonWalkerStore.getState();
        if (parsed.location) {
          if (!mw.onboardingCompleted) {
            mw.completeOnboardingWithLocation(parsed.location);
          } else if (useEntitlementsStore.getState().isPro) {
            mw.addLocation(parsed.location, true);
          } else {
            mw.replaceActiveLocation(parsed.location);
          }
        }
        if (parsed.dateIso) {
          mw.openDateInSimulator(parsed.dateIso, parsed.utcMs ?? null);
        } else if (parsed.utcMs) {
          const iso = getLocalDateKey(parsed.utcMs);
          mw.openDateInSimulator(iso, parsed.utcMs);
        }
        if (parsed.activateRedMode) {
          useVisionModeStore.getState().setNightVision(true);
        }
      }

      // Soporte opcional de parámetros de ruta vinculada (?linkedRoute=...&linkedSource=...)
      try {
        const sp = new URLSearchParams(initialSearch);
        const lrName = sp.get('linkedRoute');
        if (lrName) {
          const mw = useMoonWalkerStore.getState();
          const curLoc = getSelectedLocation(mw);
          const km = Number(sp.get('linkedKm'));
          const gain = Number(sp.get('linkedGain'));
          const dur = Number(sp.get('linkedDur'));
          const srcLabel = sp.get('linkedSource') || 'Wikiloc';
          mw.setLinkedRoute({
            id: `url_${Date.now()}`,
            name: lrName.slice(0, 64),
            sourceApp: srcLabel.toLowerCase().includes('komoot')
              ? 'komoot'
              : srcLabel.toLowerCase().includes('gpx')
                ? 'gpx'
                : 'wikiloc',
            sourceLabel: srcLabel.slice(0, 20),
            sourceUrl: sp.get('linkedUrl') || 'https://es.wikiloc.com/',
            latitude: curLoc.latitude,
            longitude: curLoc.longitude,
            distanceKm: Number.isFinite(km) && km > 0 ? km : undefined,
            elevationGainM: Number.isFinite(gain) && gain > 0 ? gain : undefined,
            estimatedDurationMinutes: Number.isFinite(dur) && dur >= 30 ? dur : undefined,
          });
        }
      } catch {
        // ignore
      }

      if (parsed || initialSearch.includes('linkedRoute=')) {
        try {
          window.history.replaceState({}, '', window.location.pathname);
        } catch {
          // ignore
        }
      }
    }

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        useEntitlementsStore.getState().syncDayRollover();
        void syncExistingPurchases();
      }
    };
    const onNativeRedTile = () => {
      // El modo Rojo OLED manual es ilimitado y gratuito desde v1.2.4
      useVisionModeStore.getState().setNightVision(true);
    };
    const handleIncomingGpx = (
      payload:
        | { name?: string; xml?: string; sourceApp?: string; receivedAtUtcMs?: number }
        | null
        | undefined,
    ) => {
      if (!payload || typeof payload.xml !== 'string' || !payload.xml.trim()) return;
      const mw = useMoonWalkerStore.getState();
      if (!mw.onboardingCompleted) {
        mw.completeOnboarding();
      }
      mw.setPendingExternalGpx({
        name: payload.name || 'ruta.gpx',
        xml: payload.xml,
        sourceApp: payload.sourceApp || undefined,
        receivedAtUtcMs:
          typeof payload.receivedAtUtcMs === 'number' && payload.receivedAtUtcMs > 0
            ? payload.receivedAtUtcMs
            : Date.now(),
      });
      mw.setActiveTab('planner');
    };
    const onNativeOpenGpx = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{
          name?: string;
          xml?: string;
          sourceApp?: string;
          receivedAtUtcMs?: number;
        }>
      ).detail;
      handleIncomingGpx(detail);
    };
    const handleIncomingSharedRoute = (payload: { text?: string; subject?: string } | null | undefined) => {
      if (!payload || typeof payload.text !== 'string' || !payload.text.trim()) return;
      const mw = useMoonWalkerStore.getState();
      if (!mw.onboardingCompleted) {
        mw.completeOnboarding();
      }
      const fallbackLoc = getSelectedLocation(mw);
      void resolveSharedExternalRoute(
        payload.text,
        payload.subject,
        fallbackLoc,
        mw.savedLocations,
      ).then((session) => {
        const latestMw = useMoonWalkerStore.getState();
        latestMw.setLinkedRoute(session);
        const nearbySaved = latestMw.savedLocations.find(
          (l) =>
            Math.abs(l.latitude - session.latitude) < 0.11 &&
            Math.abs(l.longitude - session.longitude) < 0.11,
        );
        const routeLoc = {
          id: `route_${session.latitude.toFixed(3)}_${session.longitude.toFixed(3)}`,
          name: session.locationName || session.name,
          region: session.locationRegion || session.sourceLabel,
          latitude: session.latitude,
          longitude: session.longitude,
          timeZone: session.timeZone,
        };
        if (nearbySaved && useEntitlementsStore.getState().isPro) {
          latestMw.selectLocation(nearbySaved.id);
        } else {
          // Ubicación temporal: nunca contamina Mis Lugares ni sobrescribe la ubicación habitual sin preguntar al usuario
          latestMw.setEphemeralRouteLocation(
            nearbySaved
              ? {
                  ...nearbySaved,
                  latitude: session.latitude,
                  longitude: session.longitude,
                }
              : routeLoc,
          );
        }
        if (useEntitlementsStore.getState().isPro && session.estimatedDurationMinutes) {
          latestMw.setPlannedDurationMinutes(session.estimatedDurationMinutes);
        }
        latestMw.setActiveTab('home');
      });
    };
    const onNativeSharedRoute = (ev: Event) => {
      const detail = (ev as CustomEvent<{ text?: string; subject?: string }>).detail;
      handleIncomingSharedRoute(detail);
    };
    const winWithExtras = window as unknown as {
      __mwGpxBridgeReady?: boolean;
      __mwPendingGpx?: {
        name?: string;
        xml?: string;
        sourceApp?: string;
        receivedAtUtcMs?: number;
      };
      __mwPendingSharedRoute?: { text?: string; subject?: string };
    };
    winWithExtras.__mwGpxBridgeReady = true;
    if (winWithExtras.__mwPendingGpx) {
      const pending = winWithExtras.__mwPendingGpx;
      delete winWithExtras.__mwPendingGpx;
      handleIncomingGpx(pending);
    }
    if (winWithExtras.__mwPendingSharedRoute) {
      const pending = winWithExtras.__mwPendingSharedRoute;
      delete winWithExtras.__mwPendingSharedRoute;
      handleIncomingSharedRoute(pending);
    }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('mw-open-red-mode', onNativeRedTile);
    window.addEventListener('mw-open-gpx', onNativeOpenGpx);
    window.addEventListener('mw-open-shared-route', onNativeSharedRoute);
    return () => {
      winWithExtras.__mwGpxBridgeReady = false;
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('mw-open-red-mode', onNativeRedTile);
      window.removeEventListener('mw-open-gpx', onNativeOpenGpx);
      window.removeEventListener('mw-open-shared-route', onNativeSharedRoute);
    };
  }, [syncDayRollover]);

  // Detectar ubicación actual al arrancar si estamos lejos (> 5 km) de la favorita:
  // se activa como ubicación temporal extra SIN guardarla en Mis Lugares y SIN ocupar los 2 slots gratuitos.
  useEffect(() => {
    if (startupGeoCheckedRef.current) return;
    if (!onboardingCompleted || needsSafetyAcceptance || welcomeTourOpen) return;
    const initSt = useMoonWalkerStore.getState();
    if (initSt.ephemeralRouteLocation || initSt.pendingExternalGpx || initSt.pendingSharedRouteText) {
      startupGeoCheckedRef.current = true;
      return;
    }
    startupGeoCheckedRef.current = true;
    let cancelled = false;

    const resolveStartupLocation = async () => {
      try {
        let coords: { lat: number; lon: number; name?: string; region?: string } | null = null;

        // Solo usar GPS real en el arranque si el permiso ya fue concedido (sin popups intrusivos en frío)
        let hasGrantedGeo = false;
        if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
          try {
            const perm = await navigator.permissions.query({
              name: 'geolocation' as PermissionName,
            });
            hasGrantedGeo = perm.state === 'granted';
          } catch {
            hasGrantedGeo = false;
          }
        }

        if (hasGrantedGeo) {
          const gps = await getDeviceCurrentLocation(t.favorites.myGpsLocation);
          if (gps.ok) {
            coords = {
              lat: gps.latitude,
              lon: gps.longitude,
              name: gps.name,
              region: gps.region,
            };
          }
        }

        // Fallback silencioso por IP aproximada (Cloudflare edge /api/geo, 0 permisos)
        if (!coords) {
          const approx = await detectApproximateGeoLocation();
          if (approx) {
            coords = {
              lat: approx.latitude,
              lon: approx.longitude,
              name: approx.city,
              region: approx.region,
            };
          }
        }

        if (cancelled || !coords) return;
        const latest = useMoonWalkerStore.getState();
        if (latest.ephemeralRouteLocation) return;

        const baseLoc =
          latest.savedLocations.find((l) => l.id === latest.selectedLocationId) ??
          latest.savedLocations[0];
        if (!baseLoc) return;

        const distM = haversineMeters(
          baseLoc.latitude,
          baseLoc.longitude,
          coords.lat,
          coords.lon,
        );
        if (distM <= 5_000) {
          if (latest.ephemeralCurrentLocation) {
            latest.setEphemeralCurrentLocation(null);
          }
          return;
        }

        let name = coords.name?.trim() || '';
        let region = coords.region?.trim() || '';
        if (!name || name === t.favorites.myGpsLocation) {
          const rev = await reverseGeocodeLocation(coords.lat, coords.lon, lang);
          if (rev?.name) name = rev.name;
          if (!region && rev?.region) region = rev.region;
        }
        const resolvedName = name || t.favorites.myGpsLocation;
        const resolvedRegion = region || `${coords.lat.toFixed(2)}°, ${coords.lon.toFixed(2)}°`;

        if (cancelled) return;
        const timeZone = await fetchTimeZoneForCoords(coords.lat, coords.lon).catch(() => undefined);
        if (cancelled) return;

        const stillClean = useMoonWalkerStore.getState();
        if (stillClean.ephemeralRouteLocation) return;

        stillClean.setEphemeralCurrentLocation(
          {
            id: `mw-current-auto_${coords.lat.toFixed(2)}_${coords.lon.toFixed(2)}`,
            name: resolvedName,
            region: resolvedRegion,
            latitude: Number(coords.lat.toFixed(4)),
            longitude: Number(coords.lon.toFixed(4)),
            ...(timeZone ? { timeZone } : {}),
          },
          { preserveDate: true },
        );
      } catch {
        // Silencioso si no hay red o el entorno bloquea geolocalización
      }
    };

    void resolveStartupLocation();
    return () => {
      cancelled = true;
    };
  }, [onboardingCompleted, needsSafetyAcceptance, welcomeTourOpen, lang, t.favorites.myGpsLocation]);

  // Autoarranque del tour interactivo al abrir la app (una vez por sesión) mientras el usuario no marque "No volver a mostrar al inicio"
  useEffect(() => {
    if (tourAutoPromptedThisSession) return;
    if (needsSafetyAcceptance) return;
    if (!onboardingCompleted || settings.welcomeTourCompleted || welcomeTourOpen) return;
    if (activeTab !== 'home') return;
    const timer = setTimeout(() => {
      const st = useMoonWalkerStore.getState();
      if (
        !tourAutoPromptedThisSession &&
        st.settings.safetyDisclaimerAcceptedVersion === SAFETY_DISCLAIMER_VERSION &&
        st.onboardingCompleted &&
        !st.settings.welcomeTourCompleted &&
        !st.welcomeTourOpen
      ) {
        tourAutoPromptedThisSession = true;
        st.startWelcomeTour();
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [
    needsSafetyAcceptance,
    onboardingCompleted,
    settings.welcomeTourCompleted,
    welcomeTourOpen,
    activeTab,
    startWelcomeTour,
  ]);

  // Análisis automático en segundo plano de bosque (ESA WorldCover 10m) + pendientes para rutas vinculadas (gratis por seguridad)
  useEffect(() => {
    if (!linkedRoute || linkedRoute.terrainAnalysis) return;
    const routeId = linkedRoute.id;
    const hasGpxCoords = Boolean(linkedRoute.sampledCoords && linkedRoute.sampledCoords.length >= 3);
    const coords = hasGpxCoords
      ? linkedRoute.sampledCoords!
      : buildAreaSampleCoords(linkedRoute.latitude, linkedRoute.longitude);

    const controller = new AbortController();
    void fetchCanopySamples(coords, controller.signal).then((canopyRes) => {
      if (controller.signal.aborted) return;
      const st = useMoonWalkerStore.getState();
      if (!st.linkedRoute || st.linkedRoute.id !== routeId) return;
      const samples = canopyRes?.results ?? [];
      const source = canopyRes?.source ?? 'slope_only';
      const analysis = hasGpxCoords
        ? aggregateGpxCanopyAnalysis({
            samples,
            source,
            slopeSummary: st.linkedRoute.slopeSummary ?? null,
            distanceKm: st.linkedRoute.distanceKm,
            elevationGainM: st.linkedRoute.elevationGainM,
          })
        : aggregateAreaCanopyAnalysis({
            samples,
            source,
            distanceKm: st.linkedRoute.distanceKm,
            elevationGainM: st.linkedRoute.elevationGainM,
          });
      st.setLinkedRoute({
        ...st.linkedRoute,
        terrainAnalysis: analysis,
      });
    });

    return () => controller.abort();
  }, [isPro, linkedRoute]);

  // Cargar perfil real de relieve DEM 30m (caché 30 días) cuando el modo Auto está activo en Pro
  useEffect(() => {
    const cached = getCachedHorizonProfile(location.latitude, location.longitude);
    setHorizonProfile(cached);
    if (!isPro || settings.terrainMode !== 'auto') return;
    const controller = new AbortController();
    void fetchTerrainHorizonProfile(location.latitude, location.longitude, controller.signal).then(
      (prof) => {
        if (!controller.signal.aborted && prof) {
          setHorizonProfile(prof);
        }
      },
    );
    return () => controller.abort();
  }, [location.latitude, location.longitude, isPro, settings.terrainMode]);

  // Ocultar la barra de estado blanca del sistema en Modo Rojo OLED (deslizar arriba para verla)
  useEffect(() => {
    void syncNativeNightVisionImmersive(nightVision);
  }, [nightVision]);

  // Modo Visión Nocturna (Rojo OLED manual): siempre libre y sin apagados bruscos para no deslumbrar
  // al usuario en mitad de una caminata nocturna. (El encendido automático al anochecer sigue siendo Pro.)
  void getNightVisionRemainingSeconds;
  void consumeNightVisionSeconds;

  // Gestor global del botón/gesto Atrás de Android:
  // 1) Cierra modales locales de pantallas hijas ('mw-android-back')
  // 2) Cierra modales globales (Paywall, Tour, Radar, Iniciar actividad, Calendario)
  // 3) Vuelve a Inicio si está en otra pestaña; solo sale de la app si ya está en Inicio sin overlays
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as unknown as { __mwHandleAndroidBack?: () => boolean };
    win.__mwHandleAndroidBack = () => {
      const childEvt = new CustomEvent('mw-android-back', { cancelable: true });
      window.dispatchEvent(childEvt);
      if (childEvt.defaultPrevented) return true;

      const ent = useEntitlementsStore.getState();
      if (ent.paywallOpen) {
        if (!ent.isBusy) ent.closePaywall();
        return true;
      }
      const mw = useMoonWalkerStore.getState();
      if (mw.welcomeTourOpen) {
        mw.finishWelcomeTour(true);
        return true;
      }
      const act = useActivitySessionStore.getState();
      if (act.radarOpen) {
        act.minimizeRadarToApp();
        return true;
      }
      if (startActivityModalOpen) {
        setStartActivityModalOpen(false);
        return true;
      }
      if (calendarModalOpen) {
        setCalendarModalOpen(false);
        return true;
      }
      if (mw.plannerModalOpen) {
        mw.closePlannerModal();
        return true;
      }
      if (mw.activeTab !== 'home') {
        mw.setActiveTab('home');
        return true;
      }
      return false;
    };
    return () => {
      delete win.__mwHandleAndroidBack;
    };
  }, [startActivityModalOpen, calendarModalOpen]);

  // Carga Offline-First de meteorología (caché geoespacial 6h -> Open-Meteo -> fallback)
  const loadWeather = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      setIsRefreshing(true);
      try {
        const res = await moonNightRepository.getWeatherHourlySeries(
          location.latitude,
          location.longitude,
          { forceRefresh, signal },
        );
        if (!signal?.aborted) {
          setWeatherResult(res);
        }
      } finally {
        if (!signal?.aborted) {
          setIsRefreshing(false);
        }
      }
    },
    [location.latitude, location.longitude],
  );

  useEffect(() => {
    if (!onboardingCompleted) return;
    const controller = new AbortController();
    void loadWeather(false, controller.signal);
    return () => controller.abort();
  }, [loadWeather, onboardingCompleted]);

  // Mantener la meteorología de la ubicación habitual guardada sincronizada para widgets y alertas
  // (independiente de si el usuario está explorando temporalmente una ruta externa en otro país).
  useEffect(() => {
    if (!onboardingCompleted) return;
    if (
      !ephemeralRouteLocation ||
      (primarySavedLocation.latitude === location.latitude &&
        primarySavedLocation.longitude === location.longitude)
    ) {
      setPrimaryWeatherResult(weatherResult);
      return;
    }
    const controller = new AbortController();
    void moonNightRepository
      .getWeatherHourlySeries(primarySavedLocation.latitude, primarySavedLocation.longitude, {
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) {
          setPrimaryWeatherResult(res);
        }
      });
    return () => controller.abort();
  }, [
    onboardingCompleted,
    ephemeralRouteLocation,
    primarySavedLocation.latitude,
    primarySavedLocation.longitude,
    location.latitude,
    location.longitude,
    weatherResult,
  ]);

  // Servicio nativo Android/iOS de linterna por doble giro de muñeca + intensidad (gratis por seguridad)
  // Respeta opcionalmente "Solo durante una actividad iniciada" para ahorrar batería en reposo.
  useEffect(() => {
    if (!onboardingCompleted) return;
    const onlyDuring = Boolean(settings.wristTorchOnlyDuringActivity);
    const activeByPref = settings.wristTorchGestureEnabled && (!onlyDuring || activityActive);
    void syncNativeTorchGesture(
      activeByPref,
      settings.wristTorchBrightnessPercent ?? 100,
      { onlyDuringActivity: onlyDuring, activityActive },
    );
  }, [
    onboardingCompleted,
    settings.wristTorchGestureEnabled,
    settings.wristTorchOnlyDuringActivity,
    settings.wristTorchBrightnessPercent,
    activityActive,
  ]);

  // Enriquecer en segundo plano la zona horaria IANA exacta si la ubicación guardada aún no la tiene (ej. Yakutsk)
  useEffect(() => {
    if (location.timeZone) return;
    let cancelled = false;
    void fetchTimeZoneForCoords(location.latitude, location.longitude).then((tz) => {
      if (!cancelled && tz) {
        updateLocationTimeZone(location.id, tz);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [location.id, location.latitude, location.longitude, location.timeZone, updateLocationTimeZone]);

  // Ensamblado instantáneo (<3ms) de la Noche Operativa activa + corrección de relieve
  const effectiveTerrainMode =
    settings.terrainMode === 'auto' && !isPro ? 'flat' : settings.terrainMode;

  const forecast = useMemo(() => {
    const viewingToday = isTodayIso(selectedDateIso);
    const refDate = viewingToday ? new Date() : parseLocalDateIso(selectedDateIso);

    const base = moonNightRepository.buildOperationalNightForecast({
      latitude: location.latitude,
      longitude: location.longitude,
      referenceDate: refDate,
      autoAlignToActiveNight: viewingToday,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      timeZone: activeLocationTz,
      weatherResult,
    });

    if (effectiveTerrainMode === 'flat') return base;
    const minStartUtcMs = viewingToday ? getFutureMinStartUtcMs(refDate.getTime()) : undefined;
    const corrected = applyTerrainCorrection(
      base.evaluations,
      effectiveTerrainMode,
      horizonProfile,
      minStartUtcMs,
    );
    return {
      ...base,
      evaluations: corrected.evaluations,
      optimalWindow: corrected.optimalWindow,
    };
  }, [
    selectedDateIso,
    location.latitude,
    location.longitude,
    activeLocationTz,
    settings.twilightThresholdDeg,
    effectiveTerrainMode,
    horizonProfile,
    lang,
    weatherResult,
  ]);

  // Ventana óptima efectiva sincronizada con Inicio y Ruta (respeta duración personalizada Pro
  // y jamás propone una hora de hoy que ya haya pasado al abrir el modal de calendario).
  const effectiveOptimalWindow = useMemo(() => {
    const viewingToday = isTodayIso(selectedDateIso);
    const futureCutoffUtcMs = viewingToday
      ? getFutureMinStartUtcMs(Math.max(Date.now(), calendarModalOpenedAtMs))
      : undefined;

    const effectiveDuration = isPro
      ? (plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES)
      : DEFAULT_ROUTE_DURATION_MINUTES;
    return findBestWindowForDuration(
      forecast.evaluations,
      effectiveDuration,
      true,
      futureCutoffUtcMs,
    );
  }, [
    selectedDateIso,
    calendarModalOpenedAtMs,
    isPro,
    plannedDurationMinutes,
    forecast.evaluations,
    forecast.optimalWindow,
  ]);

  // Pronóstico dedicado de HOY (y mañana) para la ubicación habitual guardada:
  // alimenta Widgets Android, Barra Fija y Alertas Pro sin contaminarse al curiosear fechas lejanas o rutas temporales.
  const todayWidgetForecast = useMemo(() => {
    const nowDate = new Date();
    const base = moonNightRepository.buildOperationalNightForecast({
      latitude: primarySavedLocation.latitude,
      longitude: primarySavedLocation.longitude,
      referenceDate: nowDate,
      autoAlignToActiveNight: true,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      timeZone: primarySavedTz,
      weatherResult: primaryWeatherResult,
    });
    if (effectiveTerrainMode === 'flat') return base;
    const primaryHorizon =
      primarySavedLocation.latitude === location.latitude &&
      primarySavedLocation.longitude === location.longitude
        ? horizonProfile
        : getCachedHorizonProfile(primarySavedLocation.latitude, primarySavedLocation.longitude);
    const corrected = applyTerrainCorrection(
      base.evaluations,
      effectiveTerrainMode,
      primaryHorizon,
      getFutureMinStartUtcMs(nowDate.getTime()),
    );
    return {
      ...base,
      evaluations: corrected.evaluations,
      optimalWindow: corrected.optimalWindow,
    };
  }, [
    primarySavedLocation.latitude,
    primarySavedLocation.longitude,
    primarySavedTz,
    settings.twilightThresholdDeg,
    effectiveTerrainMode,
    horizonProfile,
    location.latitude,
    location.longitude,
    primaryWeatherResult,
  ]);

  // Sincronización automática de Widgets Android (4x1 y 2x2) y Barra Fija Gráfica
  // Siempre refleja HOY de la ubicación habitual guardada y se adapta a la actividad + intensidad + experiencia.
  const [widgetAuroraSnap, setWidgetAuroraSnap] = useState<AuroraSnapshot | null>(null);
  const activeWidgetActivity = settings.nightActivityId ?? 'hiking';
  const activeWidgetIntensity = settings.nightIntensity ?? 'moderate';
  const activeWidgetExperience = settings.nightExperience ?? 'intermediate';
  const activeSnowCover = Boolean(settings.snowCoverEnabled);

  useEffect(() => {
    if (!onboardingCompleted || activeWidgetActivity !== 'stars_aurora') return;
    let alive = true;
    void fetchAuroraSnapshot(primarySavedLocation.latitude, primarySavedLocation.longitude).then((snap) => {
      if (alive) setWidgetAuroraSnap(snap);
    });
    return () => {
      alive = false;
    };
  }, [onboardingCompleted, activeWidgetActivity, primarySavedLocation.latitude, primarySavedLocation.longitude]);

  useEffect(() => {
    if (!onboardingCompleted) return;
    const apWidget = getActivityProfilesStrings(lang);
    const rmWidget = getRiskMatrixStrings(lang);
    const widgetMinStartUtcMs = getFutureMinStartUtcMs(Date.now());
    const widgetDuration = isPro
      ? (plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES)
      : DEFAULT_ROUTE_DURATION_MINUTES;

    const lunarOpt = findBestWindowForDuration(
      todayWidgetForecast.evaluations,
      widgetDuration,
      true,
      widgetMinStartUtcMs,
    );
    const opt =
      activeWidgetActivity === 'stars_aurora'
        ? (findBestDarkSkyWindow({
            evaluations: todayWidgetForecast.evaluations,
            durationMinutes: widgetDuration,
            minStartUtcMs: widgetMinStartUtcMs,
            kpIndex: widgetAuroraSnap?.kpIndex,
            auroraProbPct: widgetAuroraSnap?.auroraProbPct,
            summaryTextBuilder: apWidget.auroraWindowSummary,
          }) ?? lunarOpt)
        : lunarOpt;

    const mid =
      (opt
        ? todayWidgetForecast.evaluations.find(
            (e) => e.timestampUtcMs >= (opt.startUtcMs + opt.endUtcMs) / 2,
          )
        : null) ??
      todayWidgetForecast.evaluations[Math.floor(todayWidgetForecast.evaluations.length / 2)] ??
      todayWidgetForecast.evaluations[0];
    if (!mid) return;

    const moonEmoji = phaseToMoonEmoji(mid.moon.phase);
    const actEmoji =
      activeWidgetActivity === 'mushing_snow'
        ? '🛷'
        : activeWidgetActivity === 'ski_touring'
          ? '⛷'
          : activeWidgetActivity === 'marine_night'
            ? '⛵'
            : activeWidgetActivity === 'trail_running'
              ? '🏃'
              : activeWidgetActivity === 'stars_aurora'
                ? '🌌'
                : moonEmoji;
    const actLabel =
      activeWidgetActivity === 'mushing_snow'
        ? apWidget.mushingTitle
        : activeWidgetActivity === 'ski_touring'
          ? apWidget.skiTitle
          : activeWidgetActivity === 'marine_night'
            ? apWidget.marineTitle
            : activeWidgetActivity === 'trail_running'
              ? apWidget.runningTitle
              : activeWidgetActivity === 'stars_aurora'
                ? apWidget.auroraTitle
                : apWidget.hikingTitle;
    const intLabel =
      activeWidgetIntensity === 'easy'
        ? rmWidget.intEasy
        : activeWidgetIntensity === 'high'
          ? rmWidget.intHigh
          : rmWidget.intModerate;
    const expLabel =
      activeWidgetExperience === 'beginner'
        ? rmWidget.expBeginner
        : activeWidgetExperience === 'expert'
          ? rmWidget.expExpert
          : rmWidget.expIntermediate;
    const isDefaultProfile =
      activeWidgetActivity === 'hiking' &&
      activeWidgetIntensity === 'moderate' &&
      activeWidgetExperience === 'intermediate';

    const score = opt?.averageScore ?? 0;
    const winRange = opt
      ? `${formatLocalTime(opt.startUtcMs, lang, primarySavedTz)}–${formatLocalTime(opt.endUtcMs, lang, primarySavedTz)}`
      : t.common.noWindow;
    const riseStr = todayWidgetForecast.events.moonriseUtcMs
      ? formatLocalTime(todayWidgetForecast.events.moonriseUtcMs, lang, primarySavedTz)
      : '--:--';
    const setStr = todayWidgetForecast.events.moonsetUtcMs
      ? formatLocalTime(todayWidgetForecast.events.moonsetUtcMs, lang, primarySavedTz)
      : '--:--';

    let shortRiskTag = '';
    if (todayWidgetForecast.hasRealWeatherForNight) {
      if (activeWidgetActivity === 'mushing_snow') {
        const adv = evaluateCanineThermalAdvisory({
          tempC: mid.weather.temperatureC,
          humidityPct: mid.weather.relativeHumidityPercent,
          ambientWindMs: mid.weather.windSpeedMs,
          snowCover: activeSnowCover,
        });
        if (adv.level === 'danger') shortRiskTag = '⚠🐾';
        else if (adv.level === 'caution') shortRiskTag = '🐾';
      } else if (activeWidgetActivity === 'trail_running') {
        const runAdv = evaluateTrailRunningAdvisory({
          tempC: mid.weather.temperatureC,
          humidityPct: mid.weather.relativeHumidityPercent,
          precipMm: mid.weather.precipitationMm,
        });
        const eff = runAdv.kind === 'ice_risk'
          ? computeEffectiveRisk({
              baseSeverity: 3,
              kind: 'steep_ice',
              targetActivity: 'trail_running',
              intensity: activeWidgetIntensity,
              experience: activeWidgetExperience,
            })
          : runAdv.kind === 'wet_slip'
            ? computeEffectiveRisk({
                baseSeverity: 2,
                kind: 'wet_slip',
                targetActivity: 'trail_running',
                intensity: activeWidgetIntensity,
                experience: activeWidgetExperience,
              })
            : { level: 'none' as const };
        if (eff.level === 'danger' || eff.level === 'warn') {
          shortRiskTag = runAdv.kind === 'ice_risk' ? '⚠🧊' : '⚠💧';
        }
      }
    }

    const riseSet =
      activeWidgetActivity === 'stars_aurora'
        ? `${intLabel}${widgetAuroraSnap?.kpIndex != null ? ` · Kp ${widgetAuroraSnap.kpIndex.toFixed(1)}` : ` · ${expLabel}`}`
        : `↑ ${riseStr} ↓ ${setStr}${!isDefaultProfile ? ` · ${intLabel}` : ''}${shortRiskTag ? ` ${shortRiskTag}` : ''}`;

    const widgetLocationTitle = isDefaultProfile
      ? primarySavedLocation.name
      : `${primarySavedLocation.name} · ${actLabel}`;

    const v17Widget = getV17Strings(lang);
    const line1 = `${actEmoji} ${score}/100 · ${winRange} · ${riseSet}`;
    const midNatLight = calculateNaturalNightLight(
      mid.moon,
      mid.weather,
      settings.twilightThresholdDeg,
    );
    const displayLightPct =
      mid.moon.position.altitudeDeg > 0 &&
      (activeWidgetActivity === 'mushing_snow' || activeWidgetActivity === 'ski_touring') &&
      activeSnowCover
        ? `${computeSnowAdjustedLightPct(midNatLight.totalOptimalRefPercent, true, false)}%❄`
        : `${mid.moon.illuminationPercent}%`;
    let line2 = isDefaultProfile
      ? `${primarySavedLocation.name} · ${displayLightPct} ${t.common.lightShort}`
      : `${primarySavedLocation.name} · ${actLabel} (${intLabel}/${expLabel}) · ${displayLightPct}`;

    if (todayWidgetForecast.hasRealWeatherForNight) {
      const midFeelsC =
        mid.weather.feelsLikeC ??
        calculateFeelsLikeC(
          mid.weather.temperatureC,
          mid.weather.windSpeedMs,
          mid.weather.relativeHumidityPercent,
        );
      const toRoundedTemp = (c: number) =>
        settings.temperatureUnit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
      const widgetTempVal = toRoundedTemp(mid.weather.temperatureC);
      const widgetFeelsVal = toRoundedTemp(midFeelsC);
      const widgetTempStr =
        widgetFeelsVal !== widgetTempVal
          ? `${formatTemperature(mid.weather.temperatureC, settings.temperatureUnit)} (${v17Widget.feelsLikeShort} ${widgetFeelsVal}°)`
          : formatTemperature(mid.weather.temperatureC, settings.temperatureUnit);
      line2 += ` · ${mid.weather.cloudsPercent}% ${t.common.cloudsShort} · ${widgetTempStr}`;
    }

    void syncNativeWidgetsAndStatusBar({
      line1,
      line2,
      locationName: widgetLocationTitle,
      moonEmoji: actEmoji,
      windowRange: winRange,
      riseSet,
      score,
      persistentEnabled: isPro && settings.persistentStatusBarEnabled,
    });
  }, [
    onboardingCompleted,
    todayWidgetForecast,
    plannedDurationMinutes,
    primarySavedLocation.name,
    primarySavedTz,
    lang,
    t,
    isPro,
    settings.persistentStatusBarEnabled,
    settings.temperatureUnit,
    activeWidgetActivity,
    activeWidgetIntensity,
    activeWidgetExperience,
    activeSnowCover,
    widgetAuroraSnap,
  ]);

  // Alertas reales de Noche Mágica (Pro) adaptadas a la actividad y nivel seleccionados (hoy y mañana)
  useEffect(() => {
    if (!onboardingCompleted) return;
    if (!isPro || !settings.notificationsEnabled) {
      void syncNativeScoreAlertNotification({
        enabled: false,
        title: '',
        body: '',
        signature: '',
      });
      return;
    }

    const apNotif = getActivityProfilesStrings(lang);
    const rmNotif = getRiskMatrixStrings(lang);
    const threshold = settings.notificationScoreThreshold;
    const notifDuration = plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES;
    const tomorrowRef = new Date(todayWidgetForecast.bounds.startUtcMs + 86_400_000 + 3 * 3_600_000);
    const tomorrowForecast = moonNightRepository.buildOperationalNightForecast({
      latitude: primarySavedLocation.latitude,
      longitude: primarySavedLocation.longitude,
      referenceDate: tomorrowRef,
      autoAlignToActiveNight: false,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      timeZone: primarySavedTz,
      weatherResult: primaryWeatherResult,
    });

    const todayWin =
      activeWidgetActivity === 'stars_aurora'
        ? findBestDarkSkyWindow({
            evaluations: todayWidgetForecast.evaluations,
            durationMinutes: notifDuration,
            kpIndex: widgetAuroraSnap?.kpIndex,
            auroraProbPct: widgetAuroraSnap?.auroraProbPct,
            summaryTextBuilder: apNotif.auroraWindowSummary,
          })
        : todayWidgetForecast.optimalWindow;
    const tomorrowWin =
      activeWidgetActivity === 'stars_aurora'
        ? findBestDarkSkyWindow({
            evaluations: tomorrowForecast.evaluations,
            durationMinutes: notifDuration,
            summaryTextBuilder: apNotif.auroraWindowSummary,
          })
        : tomorrowForecast.optimalWindow;

    const todayScore = todayWin?.averageScore ?? 0;
    const tomorrowScore = tomorrowWin?.averageScore ?? 0;

    const matchingLines: string[] = [];
    if (todayScore >= threshold && todayWin) {
      matchingLines.push(
        `${v12.todayWord}: ${todayScore}/100 · ${formatLocalTime(todayWin.startUtcMs, lang, primarySavedTz)}–${formatLocalTime(todayWin.endUtcMs, lang, primarySavedTz)}`,
      );
      if (todayWidgetForecast.hasRealWeatherForNight) {
        const midEv =
          todayWidgetForecast.evaluations.find(
            (e) => e.timestampUtcMs >= (todayWin.startUtcMs + todayWin.endUtcMs) / 2,
          ) ?? todayWidgetForecast.evaluations[0];
        if (midEv && activeWidgetActivity === 'mushing_snow') {
          const adv = evaluateCanineThermalAdvisory({
            tempC: midEv.weather.temperatureC,
            humidityPct: midEv.weather.relativeHumidityPercent,
            ambientWindMs: midEv.weather.windSpeedMs,
            snowCover: activeSnowCover,
          });
          if (adv.level === 'danger' || adv.level === 'caution') {
            const cStr = formatTemperature(adv.apparentChillC, settings.temperatureUnit);
            matchingLines.push(
              `🐾 ${
                adv.kind === 'heat_ifss' || adv.kind === 'heat_f_hum'
                  ? adv.level === 'danger'
                    ? apNotif.canineHeatDanger(adv.heatIndexFPlusH)
                    : apNotif.canineHeatCaution(adv.heatIndexFPlusH)
                  : adv.kind === 'cold_extreme'
                    ? apNotif.canineColdDanger(cStr)
                    : adv.kind === 'cold_ifss'
                      ? apNotif.canineColdCaution(cStr)
                      : apNotif.canineOverflowCaution
              }`,
            );
          }
        } else if (midEv && activeWidgetActivity === 'trail_running') {
          const runAdv = evaluateTrailRunningAdvisory({
            tempC: midEv.weather.temperatureC,
            humidityPct: midEv.weather.relativeHumidityPercent,
            precipMm: midEv.weather.precipitationMm,
          });
          if (runAdv.kind !== 'ok') {
            matchingLines.push(
              runAdv.kind === 'ice_risk' ? `🧊 ${apNotif.runningIceWarn}` : `💧 ${apNotif.runningSlipWarn}`,
            );
          }
        }
      }
    }
    if (tomorrowScore >= threshold && tomorrowWin) {
      matchingLines.push(
        `${v12.tomorrowWord}: ${tomorrowScore}/100 · ${formatLocalTime(tomorrowWin.startUtcMs, lang, primarySavedTz)}–${formatLocalTime(tomorrowWin.endUtcMs, lang, primarySavedTz)}`,
      );
    }

    if (matchingLines.length === 0) {
      void syncNativeScoreAlertNotification({
        enabled: false,
        title: '',
        body: '',
        signature: '',
      });
      return;
    }

    const notifEmoji =
      activeWidgetActivity === 'mushing_snow'
        ? '🛷'
        : activeWidgetActivity === 'ski_touring'
          ? '⛷'
          : activeWidgetActivity === 'marine_night'
            ? '⛵'
            : activeWidgetActivity === 'trail_running'
              ? '🏃'
              : activeWidgetActivity === 'stars_aurora'
                ? '🌌'
                : '🌙';
    const notifActLabel =
      activeWidgetActivity === 'mushing_snow'
        ? apNotif.mushingTitle
        : activeWidgetActivity === 'ski_touring'
          ? apNotif.skiTitle
          : activeWidgetActivity === 'marine_night'
            ? apNotif.marineTitle
            : activeWidgetActivity === 'trail_running'
              ? apNotif.runningTitle
              : activeWidgetActivity === 'stars_aurora'
                ? apNotif.auroraTitle
                : t.settings.alertsTitle;
    const notifIntLabel =
      activeWidgetIntensity === 'easy'
        ? rmNotif.intEasy
        : activeWidgetIntensity === 'high'
          ? rmNotif.intHigh
          : rmNotif.intModerate;
    const notifExpLabel =
      activeWidgetExperience === 'beginner'
        ? rmNotif.expBeginner
        : activeWidgetExperience === 'expert'
          ? rmNotif.expExpert
          : rmNotif.expIntermediate;
    const isDefaultProfile =
      activeWidgetActivity === 'hiking' &&
      activeWidgetIntensity === 'moderate' &&
      activeWidgetExperience === 'intermediate';

    const titleText = isDefaultProfile
      ? `${notifEmoji} ${notifActLabel} · ${primarySavedLocation.name}`
      : `${notifEmoji} ${notifActLabel} (${notifIntLabel} · ${notifExpLabel}) · ${primarySavedLocation.name}`;

    const signature = `${todayWidgetForecast.bounds.nightDateKey}|${primarySavedLocation.id}|${threshold}|${activeWidgetActivity}|${activeWidgetIntensity}|${activeWidgetExperience}|${activeSnowCover ? 1 : 0}|${matchingLines.join('|')}`;
    void syncNativeScoreAlertNotification({
      enabled: true,
      title: titleText,
      body: matchingLines.join('\n'),
      signature,
    });
  }, [
    onboardingCompleted,
    isPro,
    settings.notificationsEnabled,
    settings.notificationScoreThreshold,
    settings.twilightThresholdDeg,
    settings.temperatureUnit,
    plannedDurationMinutes,
    todayWidgetForecast,
    primarySavedLocation.id,
    primarySavedLocation.name,
    primarySavedLocation.latitude,
    primarySavedLocation.longitude,
    primarySavedTz,
    primaryWeatherResult,
    lang,
    t.settings.alertsTitle,
    v12.todayWord,
    v12.tomorrowWord,
    activeWidgetActivity,
    activeWidgetIntensity,
    activeWidgetExperience,
    activeSnowCover,
    widgetAuroraSnap,
  ]);

  // Notificación diaria silenciosa de efemérides astronómicas de HOY y MAÑANA (si existen)
  useEffect(() => {
    if (!onboardingCompleted) return;
    if (!settings.ephemerisNotificationsEnabled) {
      void syncNativeEphemerisNotification({
        enabled: false,
        title: '',
        body: '',
        signature: '',
      });
      return;
    }

    const ephem = getTodayAndTomorrowEphemerides({
      latitude: location.latitude,
      longitude: location.longitude,
      prefs: settings.celestialEvents,
      lang,
    });

    const lines: string[] = [];
    if (ephem.todayEvents.length > 0) {
      lines.push(
        `${v12.todayWord}: ${ephem.todayEvents.map((e) => `${e.label} (${e.detail})`).join(' · ')}`,
      );
    }
    if (ephem.tomorrowEvents.length > 0) {
      lines.push(
        `${v12.tomorrowWord}: ${ephem.tomorrowEvents.map((e) => `${e.label} (${e.detail})`).join(' · ')}`,
      );
    }

    const body = lines.join('\n');
    const signature =
      lines.length > 0
        ? `${ephem.todayDateIso}|${location.id}|${lines.join('|')}`
        : '';

    void syncNativeEphemerisNotification({
      enabled: lines.length > 0,
      title: `★ ${v12.ephemerisNotifTitle}`,
      body,
      signature,
    });
  }, [
    onboardingCompleted,
    settings.ephemerisNotificationsEnabled,
    settings.celestialEvents,
    location.id,
    location.latitude,
    location.longitude,
    lang,
    v12,
  ]);

  const handleOpenCalendarModal = useCallback(() => {
    if (!isPro) {
      openPaywall('alerts');
      return;
    }
    setCalendarModalOpenedAtMs(Date.now());
    setCalendarModalOpen(true);
  }, [isPro, openPaywall]);

  const launchActivitySession = useCallback(
    async (mode: ActivityRunMode, gpxTrack: ActiveGpxTrack | null = null) => {
      resetToToday();
      const nowMs = Date.now();
      const sunAltNow = getSunAltitudeDeg(nowMs, location.latitude, location.longitude);
      const sunsetUtcMs = todayWidgetForecast.events.sunsetUtcMs;
      const isDayMoreThan2hBeforeSunset =
        sunAltNow > 0 &&
        sunsetUtcMs !== null &&
        sunsetUtcMs - nowMs > 2 * 60 * 60_000;

      const startNoticeKind: 'day_trial' | 'day_discover' | 'night_caution' =
        isDayMoreThan2hBeforeSunset
          ? settings.activitySupportRadarEnabled
            ? 'day_trial'
            : 'day_discover'
          : 'night_caution';

      useActivitySessionStore
        .getState()
        .startActivity(mode, mode === 'companion' || Boolean(gpxTrack), startNoticeKind, gpxTrack);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mw-lock-simulator-now'));
      }
      if (settings.activitySupportRadarEnabled) {
        await requestNativeNotificationPermission();
      }
      if (Capacitor.isNativePlatform()) {
        await startNativeActivityTracking({
          title: v21.notifOngoingTitle,
          body: v21.notifOngoingBody,
          stopLabel: v21.notifStopLabel,
        });
      }
      // Pre-descarga inicial de la burbuja de entorno (sin bloquear si no hay cobertura)
      if (settings.activitySupportRadarEnabled) {
        const initLat = gpxTrack?.points[0]?.lat ?? linkedRoute?.latitude ?? location.latitude;
        const initLon = gpxTrack?.points[0]?.lon ?? linkedRoute?.longitude ?? location.longitude;
        const activeCoords = gpxTrack?.points.map((p) => [p.lat, p.lon] as readonly [number, number]);
        bubbleFetchInFlightRef.current = true;
        const fetchPromise =
          activeCoords && activeCoords.length >= 2
            ? fetchCorridorHazardBubbles(activeCoords, initLat, initLon)
            : fetchActivityHazardBubble(initLat, initLon, activeCoords);
        void fetchPromise
          .then((res) => {
            useActivitySessionStore.getState().setHazardBubble({
              hazards: res.hazards,
              canopyPoints: res.canopyPoints,
              center: [initLat, initLon],
              offline: res.offline,
            });
          })
          .finally(() => {
            bubbleFetchInFlightRef.current = false;
          });
      }
    },
    [
      resetToToday,
      settings.activitySupportRadarEnabled,
      v21.notifOngoingTitle,
      v21.notifOngoingBody,
      v21.notifStopLabel,
      linkedRoute?.latitude,
      linkedRoute?.longitude,
      linkedRoute?.sampledCoords,
      location.latitude,
      location.longitude,
      todayWidgetForecast.events.sunsetUtcMs,
    ],
  );

  const handleRequestStartActivity = useCallback(() => {
    if (linkedRoute?.trackPoints && linkedRoute.trackPoints.length >= 2) {
      setGpxStartChoiceOpen(true);
      return;
    }
    if (settings.activitySupportRadarEnabled && (settings.activityPreferredMode ?? 'ask') === 'ask') {
      setStartActivityModalOpen(true);
      return;
    }
    const chosenMode: ActivityRunMode =
      settings.activitySupportRadarEnabled && settings.activityPreferredMode === 'companion'
        ? 'companion'
        : 'full';
    void launchActivitySession(chosenMode, null);
  }, [
    linkedRoute?.trackPoints,
    settings.activitySupportRadarEnabled,
    settings.activityPreferredMode,
    launchActivitySession,
  ]);

  const handleFinishActivity = useCallback(() => {
    if (webGeoWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(webGeoWatchIdRef.current);
      webGeoWatchIdRef.current = null;
    }
    void stopNativeActivityTracking();
    void dismissNativeActivityHazardAlert();
    useActivitySessionStore.getState().stopActivity();
  }, []);

  // Escuchar eventos nativos de Actividad: GPS en vivo, abrir Radar desde Heads-Up y silenciar 5m
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onGps = (ev: Event) => {
      const d = (ev as CustomEvent<LiveGpsFix>).detail;
      if (!d || typeof d.lat !== 'number' || typeof d.lon !== 'number') return;
      const act = useMoonWalkerStore.getState().settings.nightActivityId ?? 'hiking';
      const maxSpd = act === 'ski_touring' ? 30 : act === 'mushing_snow' ? 20 : 15;
      useActivitySessionStore.getState().recordGpsFix(d, maxSpd);
    };
    const onOpenRadar = (ev: Event) => {
      const d = (ev as CustomEvent<{ fromAlert?: boolean }>).detail;
      const st = useActivitySessionStore.getState();
      if (st.active) {
        st.openRadar(Boolean(d?.fromAlert));
      }
    };
    const onMute = (ev: Event) => {
      const d = (ev as CustomEvent<{ kind?: string }>).detail;
      const kind = (d?.kind as HazardCategory | 'all' | undefined) ?? 'all';
      useActivitySessionStore.getState().muteHazardKind(kind, 5 * 60_000);
    };

    const winExtra = window as unknown as { __mwPendingOpenRadar?: boolean };
    if (winExtra.__mwPendingOpenRadar) {
      delete winExtra.__mwPendingOpenRadar;
      if (useActivitySessionStore.getState().active) {
        useActivitySessionStore.getState().openRadar(true);
      }
    }

    window.addEventListener('mw-activity-gps', onGps);
    window.addEventListener('mw-open-activity-radar', onOpenRadar);
    window.addEventListener('mw-activity-mute-alert', onMute);
    return () => {
      window.removeEventListener('mw-activity-gps', onGps);
      window.removeEventListener('mw-open-activity-radar', onOpenRadar);
      window.removeEventListener('mw-activity-mute-alert', onMute);
    };
  }, []);

  // Seguimiento GPS en Web/iOS (y reactivación nativa si la app se reabrió con actividad persistida)
  useEffect(() => {
    if (!activityActive) return;
    if (Capacitor.isNativePlatform()) {
      void startNativeActivityTracking({
        title: v21.notifOngoingTitle,
        body: v21.notifOngoingBody,
        stopLabel: v21.notifStopLabel,
      });
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const act = useMoonWalkerStore.getState().settings.nightActivityId ?? 'hiking';
        const maxSpd = act === 'ski_touring' ? 30 : act === 'mushing_snow' ? 20 : 15;
        useActivitySessionStore.getState().recordGpsFix(
          {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            accuracyM: pos.coords.accuracy ?? 25,
            ele: typeof pos.coords.altitude === 'number' && Number.isFinite(pos.coords.altitude) ? pos.coords.altitude : null,
            bearingDeg: typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading) ? pos.coords.heading : null,
            speedMs: typeof pos.coords.speed === 'number' && !Number.isNaN(pos.coords.speed) ? pos.coords.speed : null,
            tsUtcMs: pos.timestamp || Date.now(),
          },
          maxSpd,
        );
      },
      () => {
        // Silencioso si el navegador no obtiene señal temporalmente
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
    webGeoWatchIdRef.current = watchId;
    return () => {
      navigator.geolocation.clearWatch(watchId);
      webGeoWatchIdRef.current = null;
    };
  }, [activityActive, v21.notifOngoingTitle, v21.notifOngoingBody, v21.notifStopLabel]);

  // Renovar burbuja de entorno si el usuario se aleja > 2,2 km del centro descargado (cuando haya red)
  // En `marine_night` sin ruta terrestre vinculada no se consultan obstáculos OSM de tierra.
  useEffect(() => {
    if (!activityActive || !settings.activitySupportRadarEnabled || !activityLatestGps) return;
    if (settings.nightActivityId === 'marine_night' && !linkedRoute) return;
    if (bubbleFetchInFlightRef.current) return;
    const needRefresh =
      !activityBubbleCenter ||
      haversineMeters(
        activityLatestGps.lat,
        activityLatestGps.lon,
        activityBubbleCenter[0],
        activityBubbleCenter[1],
      ) > 2200;
    if (!needRefresh) return;

    const activeTrackCoords = useActivitySessionStore
      .getState()
      .activeGpxTrack?.points.map((p) => [p.lat, p.lon] as readonly [number, number]);
    bubbleFetchInFlightRef.current = true;
    void fetchActivityHazardBubble(
      activityLatestGps.lat,
      activityLatestGps.lon,
      activeTrackCoords,
    )
      .then((res) => {
        if (!useActivitySessionStore.getState().active) return;
        useActivitySessionStore.getState().setHazardBubble({
          hazards: res.hazards,
          canopyPoints: res.canopyPoints,
          center: [activityLatestGps.lat, activityLatestGps.lon],
          offline: res.offline,
        });
      })
      .finally(() => {
        bubbleFetchInFlightRef.current = false;
      });
  }, [
    activityActive,
    settings.activitySupportRadarEnabled,
    activityLatestGps,
    activityBubbleCenter,
    linkedRoute?.sampledCoords,
    linkedRoute,
    settings.nightActivityId,
  ]);

  // Resituación automática inteligente durante una actividad en vivo (reutiliza activityLatestGps, 0 batería GPS extra):
  // - >= 3 km y >= 10 min (>= 2 km y >= 8 min en esquí/trineos)
  // - O cambio de cota >= 250 m y >= 10 min
  // - O >= 45 min para refrescar meteo aunque sigas en la misma zona
  // No toca favoritos ni slots Free y no sobrescribe una ruta .gpx vinculada.
  useEffect(() => {
    if (!activityActive) {
      lastActivityResyncRef.current = null;
      return;
    }
    if (!activityLatestGps || activityResyncInFlightRef.current) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const nowMs = Date.now();
    const prev = lastActivityResyncRef.current;
    if (!prev) {
      lastActivityResyncRef.current = {
        lat: location.latitude,
        lon: location.longitude,
        ele: activityLatestGps.ele ?? null,
        tsUtcMs: nowMs,
      };
      return;
    }

    const actId = settings.nightActivityId ?? 'hiking';
    const isFastActivity = actId === 'mushing_snow' || actId === 'ski_touring';
    const distM = haversineMeters(prev.lat, prev.lon, activityLatestGps.lat, activityLatestGps.lon);
    const elapsedMs = nowMs - prev.tsUtcMs;
    const eleDeltaM =
      typeof activityLatestGps.ele === 'number' &&
      Number.isFinite(activityLatestGps.ele) &&
      typeof prev.ele === 'number' &&
      Number.isFinite(prev.ele)
        ? Math.abs(activityLatestGps.ele - prev.ele)
        : 0;

    const shouldMove =
      (distM >= (isFastActivity ? 2_000 : 3_000) &&
        elapsedMs >= (isFastActivity ? 8 : 10) * 60_000) ||
      (eleDeltaM >= 250 && elapsedMs >= 10 * 60_000) ||
      elapsedMs >= 45 * 60_000;
    if (!shouldMove) return;

    const fixLat = activityLatestGps.lat;
    const fixLon = activityLatestGps.lon;
    const fixEle =
      typeof activityLatestGps.ele === 'number' && Number.isFinite(activityLatestGps.ele)
        ? activityLatestGps.ele
        : prev.ele;
    activityResyncInFlightRef.current = true;
    lastActivityResyncRef.current = {
      lat: fixLat,
      lon: fixLon,
      ele: fixEle,
      tsUtcMs: nowMs,
    };

    void (async () => {
      try {
        const mw = useMoonWalkerStore.getState();
        // Si hay ruta .gpx vinculada, no pisar su ubicación principal ni su mapa
        if (mw.ephemeralRouteLocation || mw.linkedRoute) return;

        let name = mw.ephemeralCurrentLocation?.name ?? primarySavedLocation.name;
        let region = mw.ephemeralCurrentLocation?.region ?? primarySavedLocation.region;
        if (distM >= 2_000) {
          const rev = await reverseGeocodeLocation(fixLat, fixLon, lang);
          if (rev?.name) name = rev.name;
          if (rev?.region) region = rev.region;
        }
        const timeZone = await fetchTimeZoneForCoords(fixLat, fixLon).catch(() => undefined);
        if (!useActivitySessionStore.getState().active) return;

        const latestMw = useMoonWalkerStore.getState();
        if (latestMw.ephemeralRouteLocation || latestMw.linkedRoute) return;
        latestMw.setEphemeralCurrentLocation(
          {
            id: `mw-current-auto_${fixLat.toFixed(2)}_${fixLon.toFixed(2)}`,
            name,
            region,
            latitude: Number(fixLat.toFixed(4)),
            longitude: Number(fixLon.toFixed(4)),
            ...(timeZone ? { timeZone } : {}),
          },
          { preserveDate: true },
        );
      } catch {
        // Silencioso en montaña sin cobertura
      } finally {
        activityResyncInFlightRef.current = false;
      }
    })();
  }, [
    activityActive,
    activityLatestGps,
    settings.nightActivityId,
    location.latitude,
    location.longitude,
    primarySavedLocation.name,
    primarySavedLocation.region,
    lang,
  ]);

  // Autorefresco ligero en primer plano («Ahora / En Vivo» + «Aquí donde estoy», gratis para todos):
  // Re-comprueba GPS al volver a primer plano o cada 15 min SOLO si el permiso ya está concedido,
  // aplicando los mismos umbrales que durante actividad (3 km/10m, 2 km/8m rápidos, Δ250m o 45m).
  useEffect(() => {
    if (!followCurrentLocation || activityActive || linkedRoute) {
      lastForegroundResyncRef.current = null;
      return;
    }

    let cancelled = false;
    const maybeForegroundResync = async () => {
      if (cancelled || foregroundResyncInFlightRef.current) return;
      if (document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const mw0 = useMoonWalkerStore.getState();
      if (!mw0.followCurrentLocation || mw0.ephemeralRouteLocation || mw0.linkedRoute) return;
      if (useActivitySessionStore.getState().active) return;

      let hasGrantedGeo = false;
      if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
        try {
          const perm = await navigator.permissions.query({
            name: 'geolocation' as PermissionName,
          });
          hasGrantedGeo = perm.state === 'granted';
        } catch {
          hasGrantedGeo = false;
        }
      }
      if (!hasGrantedGeo || cancelled) return;

      const nowMs = Date.now();
      const prev = lastForegroundResyncRef.current;
      if (!prev) {
        lastForegroundResyncRef.current = {
          lat: location.latitude,
          lon: location.longitude,
          ele: null,
          tsUtcMs: nowMs,
        };
        return;
      }

      const actId = settings.nightActivityId ?? 'hiking';
      const isFastActivity = actId === 'mushing_snow' || actId === 'ski_touring';
      const minElapsedMs = (isFastActivity ? 8 : 10) * 60_000;
      if (nowMs - prev.tsUtcMs < minElapsedMs) return;

      foregroundResyncInFlightRef.current = true;
      try {
        const gps = await getDeviceCurrentLocation(t.favorites.myGpsLocation);
        if (!gps.ok || cancelled) return;

        const distM = haversineMeters(prev.lat, prev.lon, gps.latitude, gps.longitude);
        const elapsedMs = Date.now() - prev.tsUtcMs;
        const shouldUpdate =
          (distM >= (isFastActivity ? 2_000 : 3_000) && elapsedMs >= minElapsedMs) ||
          elapsedMs >= 45 * 60_000;
        if (!shouldUpdate) return;

        lastForegroundResyncRef.current = {
          lat: gps.latitude,
          lon: gps.longitude,
          ele: null,
          tsUtcMs: Date.now(),
        };

        const mw = useMoonWalkerStore.getState();
        if (!mw.followCurrentLocation || mw.ephemeralRouteLocation || mw.linkedRoute) return;

        let name = gps.name?.trim() || mw.ephemeralCurrentLocation?.name || primarySavedLocation.name;
        let region =
          gps.region?.trim() || mw.ephemeralCurrentLocation?.region || primarySavedLocation.region;
        if (distM >= 2_000 || name === t.favorites.myGpsLocation) {
          const rev = await reverseGeocodeLocation(gps.latitude, gps.longitude, lang);
          if (rev?.name) name = rev.name;
          if (rev?.region) region = rev.region;
        }
        const timeZone = await fetchTimeZoneForCoords(gps.latitude, gps.longitude).catch(
          () => undefined,
        );
        if (cancelled) return;

        const latestMw = useMoonWalkerStore.getState();
        if (!latestMw.followCurrentLocation || latestMw.ephemeralRouteLocation || latestMw.linkedRoute) {
          return;
        }
        latestMw.setEphemeralCurrentLocation(
          {
            id: `mw-current-auto_${gps.latitude.toFixed(2)}_${gps.longitude.toFixed(2)}`,
            name,
            region,
            latitude: Number(gps.latitude.toFixed(4)),
            longitude: Number(gps.longitude.toFixed(4)),
            ...(timeZone ? { timeZone } : {}),
          },
          { preserveDate: true, follow: true },
        );
      } catch {
        // Silencioso sin cobertura
      } finally {
        foregroundResyncInFlightRef.current = false;
      }
    };

    void maybeForegroundResync();
    const interval = window.setInterval(() => {
      void maybeForegroundResync();
    }, 15 * 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void maybeForegroundResync();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    followCurrentLocation,
    activityActive,
    linkedRoute,
    location.latitude,
    location.longitude,
    settings.nightActivityId,
    primarySavedLocation.name,
    primarySavedLocation.region,
    lang,
    t.favorites.myGpsLocation,
  ]);

  // Evaluar proximidad del radar en cada fix GPS + disparar tarjeta Heads-Up si estamos en segundo plano
  useEffect(() => {
    if (!activityActive || !activityLatestGps) return;
    const st = useActivitySessionStore.getState();
    const activeGpxCoords = st.activeGpxTrack
      ? st.activeGpxTrack.points.map((p) => [p.lat, p.lon] as readonly [number, number])
      : undefined;
    const ev = evaluateActivityRadar({
      gps: activityLatestGps,
      hazards: activityHazards,
      canopyPoints: activityCanopyPoints,
      gpxTrackCoords: activeGpxCoords,
      breadcrumbs: activityBreadcrumbs,
      returningHome: activityReturningHome,
      returnFloorIdx: st.returnFloorIdx,
      radarEnabled: settings.activitySupportRadarEnabled,
      forestAlertsEnabled: settings.activityForestAlertsEnabled,
      mutedUntilByKind: activityMutedUntilByKind,
      hazardReactionSeconds:
        NIGHT_ACTIVITY_PROFILES[settings.nightActivityId ?? 'hiking'].hazardReactionSeconds,
      fallbackSpeedMs:
        NIGHT_ACTIVITY_PROFILES[settings.nightActivityId ?? 'hiking'].fallbackSpeedMs,
    });
    st.setEvaluation(ev);
    if (ev.returnGuidance) {
      st.setReturnFloorIdx(ev.returnGuidance.targetIndex);
    }

    const alert = ev.primaryAlert;
    if (!alert) {
      if (st.lastNotifiedAlertKey !== null) {
        void dismissNativeActivityHazardAlert();
      }
      return;
    }

    const nowMs = Date.now();
    const alertKey = `${alert.kind}:${alert.id}`;
    const cooledDown =
      st.lastNotifiedAlertKey !== alertKey || nowMs - st.lastNotifiedAtUtcMs > 90_000;
    if (!cooledDown) return;

    st.markAlertNotified(alertKey, nowMs);
    const relBearing =
      typeof activityLatestGps.bearingDeg === 'number'
        ? (alert.bearingDeg - activityLatestGps.bearingDeg + 360) % 360
        : alert.bearingDeg;

    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      void showNativeActivityHazardAlert({
        title: `${v21.hazardLabel(alert.kind)} · ~${alert.distanceM} m (±${alert.gpsAccuracyM} m)`,
        subtitle: v21.headsUpTapHint,
        kind: alert.kind,
        isDanger: alert.severity === 'danger',
        relBearingDeg: relBearing,
        wedgeSpanDeg: alert.wedgeSpanDeg,
        vibratePattern:
          alert.severity === 'danger'
            ? 'danger'
            : alert.kind === 'off_track'
              ? 'terrain'
              : 'light',
        torchLabel: v21.radarTorchOnBtn,
        muteLabel: v21.radarMuteShort,
      });
    } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(alert.severity === 'danger' ? [100, 70, 100, 70, 140] : [80, 80, 80]);
    }
  }, [
    activityActive,
    activityMode,
    activityLatestGps,
    activityHazards,
    activityCanopyPoints,
    activityBreadcrumbs,
    activityReturningHome,
    activityMutedUntilByKind,
    linkedRoute?.sampledCoords,
    settings.activitySupportRadarEnabled,
    settings.activityForestAlertsEnabled,
    settings.nightActivityId,
    v21,
  ]);

  // Calcular minutos de luz lunar restantes en vivo para mostrar en la franja superior del Radar
  const liveMoonRadarInfo = useMemo(() => {
    const nowMs = Date.now();
    const evals = todayWidgetForecast.evaluations;
    if (evals.length === 0) {
      return { remainingMinutes: null as number | null, illuminationPercent: 0 };
    }
    let nowIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < evals.length; i += 1) {
      const d = Math.abs(evals[i].timestampUtcMs - nowMs);
      if (d < bestDiff) {
        bestDiff = d;
        nowIdx = i;
      }
    }
    const cur = evals[nowIdx];
    const illum = cur.moon.illuminationPercent;
    if (cur.moon.position.altitudeDeg <= 0) {
      return { remainingMinutes: null, illuminationPercent: illum };
    }
    let setMs: number | null = null;
    for (let i = nowIdx + 1; i < evals.length; i += 1) {
      if (evals[i].moon.position.altitudeDeg <= 0) {
        setMs = evals[i].timestampUtcMs;
        break;
      }
    }
    const remainingMinutes =
      setMs !== null ? Math.max(0, Math.round((setMs - nowMs) / 60_000)) : null;
    return { remainingMinutes, illuminationPercent: illum };
  }, [todayWidgetForecast.evaluations, activityLatestGps?.tsUtcMs]);

  if (!onboardingCompleted) {
    return (
      <>
        <OnboardingView />
        <SafetyDisclaimerModal
          open={needsSafetyAcceptance}
          mode="gate"
          onAccept={() => acceptSafetyDisclaimer(SAFETY_DISCLAIMER_VERSION)}
        />
      </>
    );
  }

  return (
    <div className="mw-app-shell">
      <div className="mw-top-safe-shield" aria-hidden="true" />
      <main className="mw-app-main">
        <LinkedRouteBanner onOpenCalendarModal={handleOpenCalendarModal} />
        <ActivityMiniPill />
        {activeTab === 'home' && (
          <HomeScreen
            location={location}
            forecast={forecast}
            weatherResult={weatherResult}
            horizonProfile={horizonProfile}
            isRefreshing={isRefreshing}
            onRefresh={() => void loadWeather(true)}
            onOpenCalendarModal={handleOpenCalendarModal}
            onRequestStartActivity={handleRequestStartActivity}
          />
        )}
        {activeTab === 'forecast' && (
          <ForecastScreen location={location} weatherResult={weatherResult} />
        )}
        {activeTab === 'ephemerides' && <EphemeridesScreen location={location} />}
        {activeTab === 'favorites' && <FavoritesScreen />}
        {activeTab === 'settings' && (
          <SettingsScreen
            horizonProfile={horizonProfile}
            forecast={todayWidgetForecast}
            location={primarySavedLocation}
          />
        )}
      </main>

      {/* Barra de navegación fija inferior adaptada a móvil y escritorio */}
      <nav className="mw-bottom-nav" aria-label="Main navigation">
        <div className="mw-bottom-nav-inner">
          {NAV_ITEMS.map(({ id, key, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                data-tour={`nav-${id}`}
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`mw-nav-item ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={19} />
                <span>{t.nav[key]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal global inteligente Guardar en calendario (Inicio Óptima vs Simulador + Doble aviso + Enlace ruta) */}
      <SaveCalendarModal
        open={calendarModalOpen}
        location={location}
        optimalWindow={effectiveOptimalWindow}
        simulatorUtcMs={simulatorSelectedUtcMs}
        defaultDurationMinutes={isPro ? (plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES) : DEFAULT_ROUTE_DURATION_MINUTES}
        hasRealWeather={forecast.hasRealWeatherForNight}
        linkedRoute={linkedRoute}
        onClose={() => setCalendarModalOpen(false)}
      />

      {/* Modal global de suscripción / compra única MoonWalker Pro */}
      <ProPaywallModal />

      {/* Modal de herramientas de Ruta / GPX (informe 3 tercios, bosque/pendientes y GPS de seguridad) */}
      {plannerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.planner}
          onClick={closePlannerModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 82,
            background: nightVision ? 'rgba(0, 0, 0, 0.94)' : 'rgba(3, 8, 22, 0.86)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '580px',
              height: '100%',
              margin: '0 auto',
              background: 'var(--mw-bg)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px 6px',
                borderBottom: '1px solid var(--mw-border)',
                flexShrink: 0,
              }}
            >
              <span className="mw-display" style={{ fontSize: '15.5px', fontWeight: 700 }}>
                {t.nav.planner} · .GPX
              </span>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={closePlannerModal}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 14px 28px' }}>
              <PlannerScreen
                location={location}
                forecast={forecast}
                onOpenCalendarModal={handleOpenCalendarModal}
                embedded
              />
            </div>
          </div>
        </div>
      )}

      {/* Tour interactivo multiidioma de bienvenida */}
      <WelcomeTourOverlay />

      {/* Selector rápido cuando hay una ruta .gpx cargada: seguir track (+ migas) o libre */}
      {gpxStartChoiceOpen && linkedRoute && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setGpxStartChoiceOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 92,
            background: nightVision ? 'rgba(0,0,0,0.92)' : 'rgba(3,8,22,0.82)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            padding: '18px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              borderRadius: '18px',
              border: '1px solid var(--mw-border-hero)',
              background: 'var(--mw-surface)',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div className="mw-display" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--mw-text-primary)' }}>
              {routeFlow.startChoiceTitle}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', lineHeight: 1.4 }}>
              {routeFlow.startChoiceSubtitle}
            </div>
            <button
              type="button"
              onClick={() => {
                setGpxStartChoiceOpen(false);
                void launchActivitySession('full', {
                  id: linkedRoute.id,
                  name: linkedRoute.name,
                  points: linkedRoute.trackPoints ?? [],
                  totalDistanceKm: linkedRoute.distanceKm ?? 0,
                  elevationGainM: linkedRoute.elevationGainM ?? 0,
                  reversed: false,
                });
              }}
              style={{
                textAlign: 'left',
                padding: '11px 13px',
                borderRadius: '13px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 800 }}>{routeFlow.startFollowGpxTitle}</div>
              <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {routeFlow.startFollowGpxDesc}
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setGpxStartChoiceOpen(false);
                void launchActivitySession('full', null);
              }}
              style={{
                textAlign: 'left',
                padding: '11px 13px',
                borderRadius: '13px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 700 }}>{routeFlow.startFreeTitle}</div>
              <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {routeFlow.startFreeDesc}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setGpxStartChoiceOpen(false)}
              style={{
                alignSelf: 'center',
                padding: '6px 14px',
                borderRadius: '9999px',
                border: 'none',
                background: 'transparent',
                color: 'var(--mw-text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {routeFlow.cancelBtn}
            </button>
          </div>
        </div>
      )}

      {/* Modal global de selector al pulsar "Iniciar actividad" */}
      <StartActivityModal
        open={startActivityModalOpen}
        onClose={() => setStartActivityModalOpen(false)}
        onSelect={(chosenMode, remember) => {
          setStartActivityModalOpen(false);
          if (remember) {
            updateSettings({ activityPreferredMode: chosenMode });
          }
          void launchActivitySession(chosenMode);
        }}
      />

      {/* Radar de Actividad Nocturna en vivo (pantalla completa, minimizable a mini-píldora) */}
      <ActivityRadarModal
        moonlightRemainingMinutes={liveMoonRadarInfo.remainingMinutes}
        currentIlluminationPercent={liveMoonRadarInfo.illuminationPercent}
        onFinishActivity={handleFinishActivity}
        activeForecast={todayWidgetForecast}
      />

      {/* Aviso legal y seguridad nocturna obligatorio la primera vez (también para actualizaciones) */}
      <SafetyDisclaimerModal
        open={needsSafetyAcceptance}
        mode="gate"
        onAccept={() => acceptSafetyDisclaimer(SAFETY_DISCLAIMER_VERSION)}
      />
    </div>
  );
};

export default App;
