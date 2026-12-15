import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Footprints, MapPin, Moon, Settings, Sparkles, type LucideIcon } from 'lucide-react';
import {
  initializeBilling,
  syncExistingPurchases,
  useEntitlementsStore,
} from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getV17Strings } from '@/core/i18n/v17Strings';
import {
  detectDebugBuild,
  phaseToMoonEmoji,
  syncNativeEphemerisNotification,
  syncNativeNightVisionImmersive,
  syncNativeScoreAlertNotification,
  syncNativeTorchGesture,
  syncNativeWidgetsAndStatusBar,
} from '@/core/native/moonWalkerNative';
import {
  moonNightRepository,
  type WeatherSeriesResult,
} from '@/core/network';
import {
  getSelectedLocation,
  hydrateStateFromNativeBackup,
  isTodayIso,
  parseLocalDateIso,
  useMoonWalkerStore,
  type AppTab,
} from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { getSunAltitudeDeg } from '@/core/utils/astronomyEngine';
import { getTodayAndTomorrowEphemerides } from '@/core/utils/celestialEvents';
import { parseMoonWalkerDeepLink } from '@/core/utils/deepLink';
import { resolveSharedExternalRoute } from '@/core/utils/externalRouteResolver';
import { fetchTimeZoneForCoords } from '@/core/network/openMeteoClient';
import { calculateFeelsLikeC, formatTemperature } from '@/core/utils/formatters';
import { resolveLocationTimeZone, setActiveTimeZone } from '@/core/utils/timeUtils';
import {
  calculateOptimalWindow,
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import { AstronomyConstants } from '@/core/constants/appConstants';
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
  LinkedRouteBanner,
  ProPaywallModal,
  SAFETY_DISCLAIMER_VERSION,
  SafetyDisclaimerModal,
  SaveCalendarModal,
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
  key: 'home' | 'planner' | 'forecast' | 'ephemerides' | 'favorites' | 'settings';
  Icon: LucideIcon;
}> = [
  { id: 'home', key: 'home', Icon: Moon },
  { id: 'planner', key: 'planner', Icon: Footprints },
  { id: 'forecast', key: 'forecast', Icon: CalendarDays },
  { id: 'ephemerides', key: 'ephemerides', Icon: Sparkles },
  { id: 'favorites', key: 'favorites', Icon: MapPin },
  { id: 'settings', key: 'settings', Icon: Settings },
];

export const App: React.FC = () => {
  const { lang, t, v12 } = useI18n();
  const onboardingCompleted = useMoonWalkerStore((s) => s.onboardingCompleted);
  const activeTab = useMoonWalkerStore((s) => s.activeTab);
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
  setActiveTimeZone(activeLocationTz);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarModalOpenedAtMs, setCalendarModalOpenedAtMs] = useState<number>(() => Date.now());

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
  const setNightVision = useVisionModeStore((s) => s.setNightVision);
  const clearManualOffOverride = useVisionModeStore((s) => s.clearManualOffOverride);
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
          const d = new Date(parsed.utcMs);
          const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          mw.openDateInSimulator(iso, parsed.utcMs);
        }
        if (parsed.activateRedMode) {
          const ent = useEntitlementsStore.getState();
          if (ent.isPro || ent.getNightVisionRemainingSeconds() > 0) {
            useVisionModeStore.getState().setNightVision(true);
          }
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
      const ent = useEntitlementsStore.getState();
      if (ent.isPro || ent.getNightVisionRemainingSeconds() > 0) {
        useVisionModeStore.getState().setNightVision(true);
      } else {
        ent.openPaywall('night_vision');
      }
    };
    const handleIncomingGpx = (payload: { name?: string; xml?: string } | null | undefined) => {
      if (!payload || typeof payload.xml !== 'string' || !payload.xml.trim()) return;
      const mw = useMoonWalkerStore.getState();
      if (!mw.onboardingCompleted) {
        mw.completeOnboarding();
      }
      mw.setPendingExternalGpx({ name: payload.name || 'ruta.gpx', xml: payload.xml });
      mw.setActiveTab('planner');
    };
    const onNativeOpenGpx = (ev: Event) => {
      const detail = (ev as CustomEvent<{ name?: string; xml?: string }>).detail;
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
      __mwPendingGpx?: { name?: string; xml?: string };
      __mwPendingSharedRoute?: { text?: string; subject?: string };
    };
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
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('mw-open-red-mode', onNativeRedTile);
      window.removeEventListener('mw-open-gpx', onNativeOpenGpx);
      window.removeEventListener('mw-open-shared-route', onNativeSharedRoute);
    };
  }, [syncDayRollover]);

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

  // Análisis automático en segundo plano de bosque (ESA WorldCover 10m) + pendientes para rutas vinculadas (Pro)
  useEffect(() => {
    if (!isPro || !linkedRoute || linkedRoute.terrainAnalysis) return;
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

  // Cuota de 15 min/día de Modo Visión Nocturna en plan Básico (ilimitado en MoonWalker Pro)
  useEffect(() => {
    if (!nightVision || isPro) return;

    if (getNightVisionRemainingSeconds() <= 0) {
      setNightVision(false);
      return;
    }

    const timer = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const limitReached = consumeNightVisionSeconds(1);
      if (limitReached) {
        setNightVision(false);
        openPaywall('night_vision');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [
    nightVision,
    isPro,
    getNightVisionRemainingSeconds,
    consumeNightVisionSeconds,
    setNightVision,
    openPaywall,
  ]);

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

  // Activación automática del filtro rojo OLED al anochecer (solo MoonWalker Pro)
  // Respeta siempre si el usuario apagó el filtro manualmente durante esta noche (evita bloqueos)
  useEffect(() => {
    if (!settings.autoNightVisionAtDusk || !isPro) return;
    const evaluateDusk = () => {
      if (document.visibilityState === 'hidden') return;
      const sunAlt = getSunAltitudeDeg(Date.now(), location.latitude, location.longitude);
      if (sunAlt > -2) {
        clearManualOffOverride();
      } else if (sunAlt <= -6) {
        setNightVision(true, { isAuto: true });
      }
    };
    evaluateDusk();
    const interval = setInterval(evaluateDusk, 5 * 60_000);
    return () => clearInterval(interval);
  }, [
    settings.autoNightVisionAtDusk,
    isPro,
    location.latitude,
    location.longitude,
    setNightVision,
    clearManualOffOverride,
  ]);

  // Servicio nativo Android de linterna por doble giro de muñeca + intensidad (solo MoonWalker Pro)
  useEffect(() => {
    if (!onboardingCompleted) return;
    void syncNativeTorchGesture(
      isPro && settings.wristTorchGestureEnabled,
      settings.wristTorchBrightnessPercent ?? 100,
    );
  }, [
    onboardingCompleted,
    isPro,
    settings.wristTorchGestureEnabled,
    settings.wristTorchBrightnessPercent,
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

    if (isPro && plannedDurationMinutes !== null) {
      return findBestWindowForDuration(
        forecast.evaluations,
        plannedDurationMinutes,
        true,
        futureCutoffUtcMs,
      );
    }
    if (
      typeof futureCutoffUtcMs === 'number' &&
      forecast.optimalWindow &&
      forecast.optimalWindow.startUtcMs < futureCutoffUtcMs
    ) {
      return calculateOptimalWindow(
        forecast.evaluations,
        AstronomyConstants.OPTIMAL_WINDOW_MIN_SCORE,
        futureCutoffUtcMs,
      );
    }
    return forecast.optimalWindow;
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
  // Siempre refleja HOY de la ubicación habitual guardada y jamás exhibe clima sintético sin datos reales.
  useEffect(() => {
    if (!onboardingCompleted) return;
    const widgetMinStartUtcMs = getFutureMinStartUtcMs(Date.now());
    const opt =
      isPro && plannedDurationMinutes !== null
        ? findBestWindowForDuration(
            todayWidgetForecast.evaluations,
            plannedDurationMinutes,
            true,
            widgetMinStartUtcMs,
          )
        : todayWidgetForecast.optimalWindow;
    const mid =
      (opt
        ? todayWidgetForecast.evaluations.find(
            (e) => e.timestampUtcMs >= (opt.startUtcMs + opt.endUtcMs) / 2,
          )
        : null) ??
      todayWidgetForecast.evaluations[Math.floor(todayWidgetForecast.evaluations.length / 2)] ??
      todayWidgetForecast.evaluations[0];
    if (!mid) return;

    const emoji = phaseToMoonEmoji(mid.moon.phase);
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
    const riseSet = `↑ ${riseStr} ↓ ${setStr}`;
    const v17Widget = getV17Strings(lang);
    const line1 = `${emoji} ${score}/100 · ${winRange} · ${riseSet}`;
    let line2 = `${primarySavedLocation.name} · ${mid.moon.illuminationPercent}% ${t.common.lightShort}`;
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
      locationName: primarySavedLocation.name,
      moonEmoji: emoji,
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
  ]);

  // Alertas reales de Noche Mágica (Pro) conectadas al umbral configurado en Ajustes (hoy y mañana)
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

    const threshold = settings.notificationScoreThreshold;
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

    const todayScore = todayWidgetForecast.optimalWindow?.averageScore ?? 0;
    const tomorrowScore = tomorrowForecast.optimalWindow?.averageScore ?? 0;

    const matchingLines: string[] = [];
    if (todayScore >= threshold && todayWidgetForecast.optimalWindow) {
      const w = todayWidgetForecast.optimalWindow;
      matchingLines.push(
        `${v12.todayWord}: ${todayScore}/100 · ${formatLocalTime(w.startUtcMs, lang, primarySavedTz)}–${formatLocalTime(w.endUtcMs, lang, primarySavedTz)}`,
      );
    }
    if (tomorrowScore >= threshold && tomorrowForecast.optimalWindow) {
      const w = tomorrowForecast.optimalWindow;
      matchingLines.push(
        `${v12.tomorrowWord}: ${tomorrowScore}/100 · ${formatLocalTime(w.startUtcMs, lang, primarySavedTz)}–${formatLocalTime(w.endUtcMs, lang, primarySavedTz)}`,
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

    const signature = `${todayWidgetForecast.bounds.nightDateKey}|${primarySavedLocation.id}|${threshold}|${matchingLines.join('|')}`;
    void syncNativeScoreAlertNotification({
      enabled: true,
      title: `🌙 ${t.settings.alertsTitle} · ${primarySavedLocation.name}`,
      body: matchingLines.join('\n'),
      signature,
    });
  }, [
    onboardingCompleted,
    isPro,
    settings.notificationsEnabled,
    settings.notificationScoreThreshold,
    settings.twilightThresholdDeg,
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
        {activeTab === 'home' && (
          <HomeScreen
            location={location}
            forecast={forecast}
            weatherResult={weatherResult}
            horizonProfile={horizonProfile}
            isRefreshing={isRefreshing}
            onRefresh={() => void loadWeather(true)}
            onOpenCalendarModal={handleOpenCalendarModal}
          />
        )}
        {activeTab === 'planner' && (
          <PlannerScreen
            location={location}
            forecast={forecast}
            onOpenCalendarModal={handleOpenCalendarModal}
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
        defaultDurationMinutes={plannedDurationMinutes}
        hasRealWeather={forecast.hasRealWeatherForNight}
        linkedRoute={linkedRoute}
        onClose={() => setCalendarModalOpen(false)}
      />

      {/* Modal global de suscripción / compra única MoonWalker Pro */}
      <ProPaywallModal />

      {/* Tour interactivo multiidioma de bienvenida */}
      <WelcomeTourOverlay />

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
