import { create } from 'zustand';
import { DefaultPresetLocations } from '@/core/constants/appConstants';
import {
  applyLanguageToDocument,
  isSupportedLanguage,
  setActiveLanguage,
} from '@/core/i18n/activeLanguage';
import { detectBrowserLanguage, type AppLanguage } from '@/core/i18n/translations';
import {
  DEFAULT_CELESTIAL_PREFS,
  type CelestialEventPrefs,
} from '@/core/utils/celestialEvents';
import {
  loadNativeAppConfigBackup,
  saveNativeAppConfigBackup,
} from '@/core/native/moonWalkerNative';
import {
  extractSyncPayload,
  type CloudSyncPayload,
  type SyncableSettings,
} from '@/core/utils/cloudSync';
import type { GpxSlopeSummary, GpxTrackPoint } from '@/core/utils/gpxParser';
import type { MwNightProfile } from '@/core/utils/gpxNightProfile';
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';
import type { NightExperience, NightIntensity } from '@/core/utils/activityRiskMatrix';
import type { RouteTerrainAnalysis } from '@/core/utils/routeTerrainAnalyzer';
import type { TerrainMode } from '@/core/utils/horizonProfile';
import {
  getLocalDateKey,
  parseDateIsoAtNoon,
  resolveLocationTimeZone,
  setActiveTimeZone,
} from '@/core/utils/timeUtils';
import type { SavedLocation, UserSettings } from '@/domain/models';

export type AppTab = 'home' | 'planner' | 'forecast' | 'ephemerides' | 'favorites' | 'settings';

export type ExternalRouteSourceApp =
  | 'wikiloc'
  | 'komoot'
  | 'alltrails'
  | 'maps'
  | 'strava'
  | 'gpx'
  | 'external';

/**
 * Sesión activa de "Modo Ruta vinculada" (al compartir una ruta desde Wikiloc, Komoot,
 * AllTrails, Google Maps o cargar un .gpx). Muestra la píldora roja viva hasta que el usuario pulsa ✕.
 */
export interface LinkedRouteSession {
  readonly id: string;
  readonly name: string;
  /** Nombre legible de la localidad de partida (obtenido por geocodificación inversa) */
  readonly locationName?: string;
  /** Región/país legible del punto de partida (ej. "Sajá, RU") */
  readonly locationRegion?: string;
  /** Zona horaria IANA si se conoce */
  readonly timeZone?: string;
  readonly sourceApp: ExternalRouteSourceApp;
  readonly sourceLabel: string;
  readonly sourceUrl?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly distanceKm?: number;
  readonly elevationGainM?: number;
  readonly maxElevationM?: number | null;
  readonly minElevationM?: number | null;
  readonly estimatedDurationMinutes?: number;
  readonly elevationProfile?: readonly number[];
  /** Track simplificado (hasta 300 puntos) para seguimiento 100 % offline en paralelo a las migas */
  readonly trackPoints?: readonly GpxTrackPoint[];
  /** 12 puntos [lat, lon] del track .gpx para análisis satelital de bosque por tercios */
  readonly sampledCoords?: readonly (readonly [number, number])[];
  /** Derivadas locales de pendiente del .gpx (100% offline) */
  readonly slopeSummary?: GpxSlopeSummary | null;
  /** Análisis de bosque/zonas frondosas + pendientes (en vivo para Pro) */
  readonly terrainAnalysis?: RouteTerrainAnalysis | null;
  /** true si las coordenadas se infirieron por geocodificación del título y conviene ofrecer ajuste rápido */
  readonly locationNeedsConfirm?: boolean;
  /** Perfil nocturno `mw:night-v1` para mostrar insignias y avisos cruzados en Inicio y Ruta */
  readonly nightProfile?: MwNightProfile | null;
}

export interface HomeCollapsedBlocks {
  readonly optimal: boolean;
  readonly compassWeather: boolean;
  readonly metricsGrid: boolean;
}

export interface HomeSimplifiedCards {
  readonly simulator: boolean;
  readonly optimal: boolean;
  readonly compassWeather: boolean;
  readonly metricsGrid: boolean;
}

export const DEFAULT_COLLAPSED_HOME_BLOCKS: HomeCollapsedBlocks = {
  optimal: false,
  compassWeather: false,
  metricsGrid: false,
};

export const DEFAULT_SIMPLIFIED_HOME_CARDS: HomeSimplifiedCards = {
  simulator: true,
  optimal: true,
  compassWeather: true,
  metricsGrid: true,
};

export interface ExtendedUserSettings extends UserSettings {
  /** Activa automáticamente el filtro rojo OLED cuando el Sol baja de -6° (legado, retirado en v1.2.7) */
  readonly autoNightVisionAtDusk: boolean;
  /** Idioma activo de la app (detectado del navegador por defecto y editable en Ajustes) */
  readonly language: AppLanguage;
  /** Corrección de relieve: auto (DEM 30m real en Pro) o presets manuales */
  readonly terrainMode: TerrainMode;
  /** Preferencias de eventos celestes en calendario e Inicio */
  readonly celestialEvents: CelestialEventPrefs;
  /** Mostrar notificación diaria cuando hoy o mañana haya efemérides astronómicas */
  readonly ephemerisNotificationsEnabled: boolean;
  /** Notificación silenciosa fija de 1 línea en la barra de estado (Android · Pro) */
  readonly persistentStatusBarEnabled: boolean;
  /** Encender/apagar linterna con doble giro de muñeca izq.↔der. incluso en segundo plano (Android · Pro) */
  readonly wristTorchGestureEnabled: boolean;
  /** Armar el gesto de linterna únicamente cuando hay una actividad nocturna iniciada */
  readonly wristTorchOnlyDuringActivity: boolean;
  /** Intensidad de linterna LED (10 a 100%, compatible con Android 13+) */
  readonly wristTorchBrightnessPercent: number;
  /** Última vista recordada en la pestaña Pronóstico ('7d' o 'month') */
  readonly forecastViewMode: '7d' | 'month';
  /** Si el usuario ya completó o saltó el tour interactivo de bienvenida */
  readonly welcomeTourCompleted: boolean;
  /** Bloques minimizados en Inicio (estado recordado entre sesiones) */
  readonly collapsedHomeBlocks: HomeCollapsedBlocks;
  /** Modo simplificado (lectura rápida nocturna) configurable por tarjeta de Inicio */
  readonly simplifiedHomeCards: HomeSimplifiedCards;
  /** Versión del aviso legal y de seguridad nocturna aceptada explícitamente por el usuario */
  readonly safetyDisclaimerAcceptedVersion?: string | null;
  /** Timestamp UTC en que el usuario aceptó el aviso legal y de seguridad */
  readonly safetyDisclaimerAcceptedAtUtcMs?: number | null;
  /** Opt-in explícito (desactivado por defecto) para el radar de avisos de apoyo en entorno */
  readonly activitySupportRadarEnabled: boolean;
  /** Sub-interruptor independiente: vibrar/avisar al entrar en bosque denso (si no, solo info en pantalla) */
  readonly activityForestAlertsEnabled: boolean;
  /** Preferencia al pulsar "Iniciar actividad": preguntar, actividad completa o modo compañero */
  readonly activityPreferredMode: 'ask' | 'full' | 'companion';
  /** Timestamp UTC en que el usuario aceptó el aviso de responsabilidad de herramientas de apoyo */
  readonly activityRadarDisclaimerAcceptedAtUtcMs?: number | null;
  /** Distancia máx. (m, solo ida) para limpiar idas y vueltas erróneas en .gpx (Pro). 0 = desactivado */
  readonly gpxBacktrackCleanupMeters?: number;
  /** Perfil de actividad nocturna activo ('hiking' | 'trail_running' | 'mushing_snow' | 'stars_aurora') */
  readonly nightActivityId?: NightActivityId;
  /** Intensidad prevista para ponderar riesgos ('easy' | 'moderate' | 'high') */
  readonly nightIntensity?: NightIntensity;
  /** Experiencia nocturna del usuario ('beginner' | 'intermediate' | 'expert') */
  readonly nightExperience?: NightExperience;
  /** Toggle manual de terreno nevado (multiplicador conservador de albedo, 0 €/mes) */
  readonly snowCoverEnabled?: boolean;
}

const STORAGE_KEY = 'moonwalker_app_state_v1';

let localChangeListener: (() => void) | null = null;

/** Permite suscribir la sincronización en la nube sin crear dependencias circulares */
export function registerMoonWalkerPersistListener(fn: (() => void) | null): void {
  localChangeListener = fn;
}

/** Duración inicial estándar (2 h) para la Ventana Óptima en plan Básico e instalaciones nuevas */
export const DEFAULT_ROUTE_DURATION_MINUTES = 120;

interface PersistedSlice {
  onboardingCompleted: boolean;
  savedLocations: SavedLocation[];
  selectedLocationId: string;
  /** Duración personalizada elegida en Planificador de Ruta (en min), o null para modo automático */
  plannedDurationMinutes: number | null;
  settings: ExtendedUserSettings;
}

function getDefaultLanguage(): AppLanguage {
  return typeof window === 'undefined' ? 'es' : detectBrowserLanguage();
}

const DEFAULT_SETTINGS: ExtendedUserSettings = {
  temperatureUnit: 'C',
  windUnit: 'kmh',
  twilightThresholdDeg: -12,
  notificationScoreThreshold: 80,
  notificationsEnabled: false,
  nightVisionMode: false,
  autoNightVisionAtDusk: false,
  language: getDefaultLanguage(),
  terrainMode: 'flat',
  celestialEvents: DEFAULT_CELESTIAL_PREFS,
  ephemerisNotificationsEnabled: true,
  persistentStatusBarEnabled: false,
  wristTorchGestureEnabled: false,
  wristTorchOnlyDuringActivity: false,
  wristTorchBrightnessPercent: 100,
  forecastViewMode: '7d',
  welcomeTourCompleted: false,
  collapsedHomeBlocks: DEFAULT_COLLAPSED_HOME_BLOCKS,
  simplifiedHomeCards: DEFAULT_SIMPLIFIED_HOME_CARDS,
  safetyDisclaimerAcceptedVersion: null,
  safetyDisclaimerAcceptedAtUtcMs: null,
  activitySupportRadarEnabled: false,
  activityForestAlertsEnabled: false,
  activityPreferredMode: 'ask',
  activityRadarDisclaimerAcceptedAtUtcMs: null,
  gpxBacktrackCleanupMeters: 0,
  nightActivityId: 'hiking',
  nightIntensity: 'moderate',
  nightExperience: 'intermediate',
  snowCoverEnabled: false,
};

function getTodayIsoLocal(): string {
  return getLocalDateKey(Date.now());
}

function sanitizeStoredEntityText(s: string): string {
  if (!s || !s.includes('&')) return s;
  return s
    .replace(/&#(\d{1,7});/g, (_, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      if (!Number.isFinite(cp) || cp < 32 || cp > 0x10ffff) return '';
      try {
        return String.fromCodePoint(cp);
      } catch {
        return '';
      }
    })
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      if (!Number.isFinite(cp) || cp < 32 || cp > 0x10ffff) return '';
      try {
        return String.fromCodePoint(cp);
      } catch {
        return '';
      }
    })
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&(?:#x?[0-9a-fA-F]{0,6}|[a-zA-Z]{1,10})?$/g, '')
    .trim();
}

function parsePersistedJson(raw: string, defaults: PersistedSlice): PersistedSlice {
  const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
  const savedLocations =
    Array.isArray(parsed.savedLocations) && parsed.savedLocations.length > 0
      ? parsed.savedLocations.map((loc) => ({
          ...loc,
          name: sanitizeStoredEntityText(loc.name),
          region: sanitizeStoredEntityText(loc.region),
        }))
      : defaults.savedLocations;
  const selectedLocationId = savedLocations.some((l) => l.id === parsed.selectedLocationId)
    ? (parsed.selectedLocationId as string)
    : savedLocations[0].id;
  const plannedDurationMinutes =
    typeof parsed.plannedDurationMinutes === 'number' &&
    parsed.plannedDurationMinutes >= 30 &&
    parsed.plannedDurationMinutes <= 480
      ? parsed.plannedDurationMinutes
      : DEFAULT_ROUTE_DURATION_MINUTES;

  const mergedLanguage = isSupportedLanguage(parsed.settings?.language)
    ? parsed.settings.language
    : defaults.settings.language;

  return {
    onboardingCompleted: Boolean(parsed.onboardingCompleted),
    savedLocations,
    selectedLocationId,
    plannedDurationMinutes,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      celestialEvents: {
        ...DEFAULT_CELESTIAL_PREFS,
        ...(parsed.settings?.celestialEvents ?? {}),
      },
      collapsedHomeBlocks: {
        ...DEFAULT_COLLAPSED_HOME_BLOCKS,
        ...(parsed.settings?.collapsedHomeBlocks ?? {}),
      },
      simplifiedHomeCards: {
        ...DEFAULT_SIMPLIFIED_HOME_CARDS,
        ...(parsed.settings?.simplifiedHomeCards ?? {}),
      },
      language: mergedLanguage,
    },
  };
}

function getDefaultPersistedSlice(): PersistedSlice {
  return {
    onboardingCompleted: false,
    savedLocations: DefaultPresetLocations.map((l) => ({ ...l })),
    selectedLocationId: DefaultPresetLocations[0].id,
    plannedDurationMinutes: DEFAULT_ROUTE_DURATION_MINUTES,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function loadPersisted(): PersistedSlice {
  const defaults = getDefaultPersistedSlice();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return parsePersistedJson(raw, defaults);
  } catch {
    return defaults;
  }
}

const PORTABLE_SETTINGS_KEYS: readonly (keyof SyncableSettings)[] = [
  'language',
  'temperatureUnit',
  'windUnit',
  'twilightThresholdDeg',
  'terrainMode',
  'nightActivityId',
  'nightIntensity',
  'nightExperience',
  'snowCoverEnabled',
  'celestialEvents',
  'notificationsEnabled',
  'notificationScoreThreshold',
  'ephemerisNotificationsEnabled',
  'forecastViewMode',
  'collapsedHomeBlocks',
  'simplifiedHomeCards',
  'gpxBacktrackCleanupMeters',
  'activitySupportRadarEnabled',
  'activityForestAlertsEnabled',
  'activityPreferredMode',
  'wristTorchBrightnessPercent',
  'wristTorchOnlyDuringActivity',
];

/**
 * Serializa únicamente preferencias portables y ubicaciones guardadas para el respaldo
 * automático del SO (Android Auto Backup / iOS iCloud KVS), excluyendo estado legal,
 * permisos del SO, compras Pro y modo rojo OLED temporal.
 */
export function buildPortableNativeBackupJson(slice: PersistedSlice): string {
  return JSON.stringify(extractSyncPayload(slice));
}

/**
 * Restaura una copia nativa (formato portable v1 o JSON heredado) aplicando una lista blanca
 * estricta para no reintroducir aceptaciones legales, permisos del SO ni estado OLED previo.
 */
export function parsePortableNativeBackupJson(
  raw: string,
  defaults: PersistedSlice,
): PersistedSlice | null {
  try {
    const parsed = JSON.parse(raw) as Partial<CloudSyncPayload & PersistedSlice>;
    if (!parsed || typeof parsed !== 'object') return null;
    const isPortableV1 = parsed.schemaVersion === 1;
    if (!isPortableV1 && !parsed.onboardingCompleted) return null;

    const savedLocations =
      Array.isArray(parsed.savedLocations) && parsed.savedLocations.length > 0
        ? parsed.savedLocations.map((loc) => ({
            ...loc,
            name: sanitizeStoredEntityText(loc.name),
            region: sanitizeStoredEntityText(loc.region),
          }))
        : defaults.savedLocations;
    const selectedLocationId = savedLocations.some((l) => l.id === parsed.selectedLocationId)
      ? (parsed.selectedLocationId as string)
      : savedLocations[0].id;
    const plannedDurationMinutes =
      typeof parsed.plannedDurationMinutes === 'number' &&
      parsed.plannedDurationMinutes >= 30 &&
      parsed.plannedDurationMinutes <= 480
        ? parsed.plannedDurationMinutes
        : DEFAULT_ROUTE_DURATION_MINUTES;

    const safeSettings: Record<string, unknown> = {};
    const rawSettings = parsed.settings as Record<string, unknown> | undefined;
    if (rawSettings && typeof rawSettings === 'object') {
      for (const key of PORTABLE_SETTINGS_KEYS) {
        if (rawSettings[key] !== undefined) {
          safeSettings[key] = rawSettings[key];
        }
      }
    }

    const mergedLanguage = isSupportedLanguage(safeSettings.language)
      ? safeSettings.language
      : defaults.settings.language;

    return {
      onboardingCompleted: true,
      savedLocations,
      selectedLocationId,
      plannedDurationMinutes,
      settings: {
        ...defaults.settings,
        ...(safeSettings as Partial<SyncableSettings>),
        celestialEvents: {
          ...DEFAULT_CELESTIAL_PREFS,
          ...((safeSettings.celestialEvents as Partial<CelestialEventPrefs> | undefined) ?? {}),
        },
        collapsedHomeBlocks: {
          ...DEFAULT_COLLAPSED_HOME_BLOCKS,
          ...((safeSettings.collapsedHomeBlocks as Partial<HomeCollapsedBlocks> | undefined) ?? {}),
        },
        simplifiedHomeCards: {
          ...DEFAULT_SIMPLIFIED_HOME_CARDS,
          ...((safeSettings.simplifiedHomeCards as Partial<HomeSimplifiedCards> | undefined) ?? {}),
        },
        language: mergedLanguage,
        // Estado propio de cada instalación/dispositivo: nunca restaurado desde backup
        welcomeTourCompleted: true,
        safetyDisclaimerAcceptedVersion: null,
        safetyDisclaimerAcceptedAtUtcMs: null,
        activityRadarDisclaimerAcceptedAtUtcMs: null,
        nightVisionMode: false,
        autoNightVisionAtDusk: false,
        persistentStatusBarEnabled: false,
        wristTorchGestureEnabled: false,
      },
    };
  } catch {
    return null;
  }
}

function persistState(slice: PersistedSlice): void {
  if (typeof window === 'undefined') return;
  try {
    const json = JSON.stringify(slice);
    window.localStorage.setItem(STORAGE_KEY, json);
    // Evita sobrescribir una copia restaurada por el SO antes de completar la hidratación inicial
    if (slice.onboardingCompleted) {
      void saveNativeAppConfigBackup(buildPortableNativeBackupJson(slice));
    }
    localChangeListener?.();
  } catch {
    // Ignorar si localStorage está restringido
  }
}

export interface PendingExternalGpxPayload {
  readonly name: string;
  readonly xml: string;
  readonly sourceApp?: string;
  readonly receivedAtUtcMs?: number;
}

interface MoonWalkerState extends PersistedSlice {
  activeTab: AppTab;
  /** Fecha local seleccionada YYYY-MM-DD (por defecto hoy) */
  selectedDateIso: string;
  /** Hora opcional a la que saltar al abrir Home (ej. desde el Planificador) */
  jumpToUtcMs: number | null;
  /** Estado abierto/cerrado del Tour Interactivo de Bienvenida */
  welcomeTourOpen: boolean;
  /** Archivo .gpx recibido desde un intent externo de Android ("Abrir con MoonWalker") */
  pendingExternalGpx: PendingExternalGpxPayload | null;
  /** Texto/URL compartido desde otra app (Wikiloc, Komoot, Maps -> "Compartir con MoonWalker") */
  pendingSharedRouteText: { text: string; subject?: string } | null;
  /** Modo Ruta vinculada activo (muestra la píldora roja viva y permite programar fechas + calendario) */
  linkedRoute: LinkedRouteSession | null;
  /** Ubicación temporal de una ruta externa/GPX (NO se guarda en Mis Lugares hasta que el usuario lo confirme) */
  ephemeralRouteLocation: SavedLocation | null;
  /** Ubicación actual detectada automáticamente al arrancar si difiere de la favorita (NO ocupa espacio en Free ni en Mis Lugares) */
  ephemeralCurrentLocation: SavedLocation | null;
  /** true cuando el usuario quiere seguir su ubicación GPS actual («Aquí donde estoy») con autorefresco inteligente */
  followCurrentLocation: boolean;
  /** Instante UTC actualmente seleccionado en el simulador de Inicio (para el modal de calendario) */
  simulatorSelectedUtcMs: number | null;
  /** Modal de herramientas de Ruta / GPX (3 tercios, bosque/pendientes y GPS de seguridad) */
  plannerModalOpen: boolean;

  setActiveTab: (tab: AppTab) => void;
  openPlannerModal: () => void;
  closePlannerModal: () => void;
  setPendingExternalGpx: (payload: PendingExternalGpxPayload | null) => void;
  setPendingSharedRouteText: (payload: { text: string; subject?: string } | null) => void;
  setLinkedRoute: (route: LinkedRouteSession | null) => void;
  setEphemeralRouteLocation: (location: SavedLocation | null) => void;
  setEphemeralCurrentLocation: (
    location: SavedLocation | null,
    options?: { preserveDate?: boolean; follow?: boolean },
  ) => void;
  setFollowCurrentLocation: (enabled: boolean) => void;
  clearLinkedRoute: () => void;
  setSimulatorSelectedUtcMs: (utcMs: number | null) => void;
  startWelcomeTour: () => void;
  finishWelcomeTour: (dontShowOnStartup?: boolean) => void;
  acceptSafetyDisclaimer: (version: string) => void;
  completeOnboarding: () => void;
  completeOnboardingWithLocation: (location: SavedLocation) => void;
  selectLocation: (locationId: string) => void;
  updateLocationTimeZone: (locationId: string, timeZone: string) => void;
  addLocation: (location: SavedLocation, selectImmediately?: boolean) => void;
  replaceActiveLocation: (location: SavedLocation) => void;
  removeLocation: (locationId: string) => void;
  openDateInSimulator: (dateIso: string, jumpToUtcMs?: number | null) => void;
  resetToToday: () => void;
  clearJumpToUtcMs: () => void;
  setPlannedDurationMinutes: (minutes: number | null) => void;
  updateSettings: (partial: Partial<ExtendedUserSettings>) => void;
  toggleHomeBlockCollapsed: (block: keyof HomeCollapsedBlocks) => void;
  expandAllHomeBlocks: () => void;
  setAllHomeCardsSimplified: (enabled: boolean) => void;
  toggleHomeCardSimplified: (card: keyof HomeSimplifiedCards) => void;
}

const initial = loadPersisted();
setActiveLanguage(initial.settings.language);
applyLanguageToDocument(initial.settings.language);
const initialSelectedLoc =
  initial.savedLocations.find((l) => l.id === initial.selectedLocationId) ??
  initial.savedLocations[0];
if (initialSelectedLoc) {
  setActiveTimeZone(resolveLocationTimeZone(initialSelectedLoc));
}

export const useMoonWalkerStore = create<MoonWalkerState>((set, get) => {
  const save = () => {
    const s = get();
    persistState({
      onboardingCompleted: s.onboardingCompleted,
      savedLocations: s.savedLocations,
      selectedLocationId: s.selectedLocationId,
      plannedDurationMinutes: s.plannedDurationMinutes,
      settings: s.settings,
    });
  };

  return {
    ...initial,
    activeTab: 'home',
    selectedDateIso: getTodayIsoLocal(),
    jumpToUtcMs: null,
    welcomeTourOpen: false,
    pendingExternalGpx: null,
    pendingSharedRouteText: null,
    linkedRoute: null,
    ephemeralRouteLocation: null,
    ephemeralCurrentLocation: null,
    followCurrentLocation: false,
    simulatorSelectedUtcMs: null,
    plannerModalOpen: false,

    openPlannerModal: () => set({ plannerModalOpen: true }),
    closePlannerModal: () => set({ plannerModalOpen: false }),
    setActiveTab: (tab) => {
      if (tab === 'planner') {
        set({ activeTab: 'home', plannerModalOpen: true });
        return;
      }
      set({ activeTab: tab, plannerModalOpen: false });
    },
    setPendingExternalGpx: (payload) => set({ pendingExternalGpx: payload }),
    setPendingSharedRouteText: (payload) => set({ pendingSharedRouteText: payload }),
    setLinkedRoute: (route) => set({ linkedRoute: route }),
    setEphemeralRouteLocation: (location) => {
      if (location) {
        setActiveTimeZone(resolveLocationTimeZone(location));
        set({
          ephemeralRouteLocation: location,
          selectedDateIso: getTodayIsoLocal(),
          jumpToUtcMs: null,
        });
      } else {
        const fallback =
          get().ephemeralCurrentLocation ??
          get().savedLocations.find((l) => l.id === get().selectedLocationId) ??
          get().savedLocations[0];
        if (fallback) {
          setActiveTimeZone(resolveLocationTimeZone(fallback));
        }
        set({ ephemeralRouteLocation: null });
      }
    },
    setEphemeralCurrentLocation: (location, options) => {
      const preserveDate = Boolean(options?.preserveDate);
      const shouldFollow = options?.follow !== undefined ? options.follow : Boolean(location);
      if (location) {
        // Si hay una ruta externa/GPX activa, mantenerla como prioridad visual sin pisar su zona horaria
        if (!get().ephemeralRouteLocation) {
          setActiveTimeZone(resolveLocationTimeZone(location));
          set({
            ephemeralCurrentLocation: location,
            followCurrentLocation: shouldFollow,
            ...(preserveDate
              ? {}
              : {
                  selectedDateIso: getTodayIsoLocal(),
                  jumpToUtcMs: null,
                }),
          });
        } else {
          set({ ephemeralCurrentLocation: location, followCurrentLocation: shouldFollow });
        }
      } else {
        if (!get().ephemeralRouteLocation) {
          const fallback =
            get().savedLocations.find((l) => l.id === get().selectedLocationId) ??
            get().savedLocations[0];
          if (fallback) {
            setActiveTimeZone(resolveLocationTimeZone(fallback));
          }
        }
        set({ ephemeralCurrentLocation: null, followCurrentLocation: false });
      }
    },
    setFollowCurrentLocation: (enabled) => set({ followCurrentLocation: enabled }),
    clearLinkedRoute: () => {
      const fallback =
        get().ephemeralCurrentLocation ??
        get().savedLocations.find((l) => l.id === get().selectedLocationId) ??
        get().savedLocations[0];
      if (fallback) {
        setActiveTimeZone(resolveLocationTimeZone(fallback));
      }
      set({ linkedRoute: null, ephemeralRouteLocation: null });
    },
    setSimulatorSelectedUtcMs: (utcMs) => set({ simulatorSelectedUtcMs: utcMs }),

    startWelcomeTour: () => {
      set({ activeTab: 'home', welcomeTourOpen: true });
    },

    finishWelcomeTour: (dontShowOnStartup = false) => {
      set((state) => ({
        welcomeTourOpen: false,
        settings: {
          ...state.settings,
          welcomeTourCompleted: Boolean(dontShowOnStartup),
        },
      }));
      save();
    },

    completeOnboarding: () => {
      set({ onboardingCompleted: true });
      save();
    },

    completeOnboardingWithLocation: (location) => {
      const stamped: SavedLocation = {
        ...location,
        isPrimary: true,
        createdAtUtcMs: Date.now(),
      };
      set({
        onboardingCompleted: true,
        savedLocations: [stamped],
        selectedLocationId: stamped.id,
        jumpToUtcMs: null,
      });
      save();
    },

    selectLocation: (locationId) => {
      const target = get().savedLocations.find((l) => l.id === locationId);
      if (!target) return;
      setActiveTimeZone(resolveLocationTimeZone(target));
      set({
        selectedLocationId: locationId,
        ephemeralRouteLocation: null,
        ephemeralCurrentLocation: null,
        followCurrentLocation: false,
        selectedDateIso: getTodayIsoLocal(),
        jumpToUtcMs: null,
      });
      save();
    },

    updateLocationTimeZone: (locationId, timeZone) => {
      set((state) => {
        if (state.ephemeralRouteLocation?.id === locationId) {
          setActiveTimeZone(timeZone);
          return {
            ephemeralRouteLocation: { ...state.ephemeralRouteLocation, timeZone },
          };
        }
        if (state.ephemeralCurrentLocation?.id === locationId) {
          if (!state.ephemeralRouteLocation) {
            setActiveTimeZone(timeZone);
          }
          return {
            ephemeralCurrentLocation: { ...state.ephemeralCurrentLocation, timeZone },
          };
        }
        const nextLocations = state.savedLocations.map((loc) =>
          loc.id === locationId ? { ...loc, timeZone } : loc,
        );
        if (
          state.selectedLocationId === locationId &&
          !state.ephemeralRouteLocation &&
          !state.ephemeralCurrentLocation
        ) {
          setActiveTimeZone(timeZone);
        }
        return { savedLocations: nextLocations };
      });
      save();
    },

    addLocation: (location, selectImmediately = true) => {
      const existing = get().savedLocations;
      const already = existing.find(
        (l) =>
          l.id === location.id ||
          (Math.abs(l.latitude - location.latitude) < 0.01 &&
            Math.abs(l.longitude - location.longitude) < 0.01),
      );

      if (already) {
        if (selectImmediately) {
          const tzToUse = already.timeZone ?? location.timeZone;
          setActiveTimeZone(resolveLocationTimeZone({ ...already, timeZone: tzToUse }));
          set((state) => ({
            savedLocations:
              !already.timeZone && location.timeZone
                ? state.savedLocations.map((l) =>
                    l.id === already.id ? { ...l, timeZone: location.timeZone } : l,
                  )
                : state.savedLocations,
            selectedLocationId: already.id,
            ephemeralRouteLocation: null,
            ephemeralCurrentLocation: null,
            followCurrentLocation: false,
            selectedDateIso: getTodayIsoLocal(),
            jumpToUtcMs: null,
          }));
          save();
        }
        return;
      }

      const nextList: SavedLocation[] = [
        ...existing,
        { ...location, createdAtUtcMs: Date.now() },
      ];
      if (selectImmediately) {
        setActiveTimeZone(resolveLocationTimeZone(location));
      }
      set({
        savedLocations: nextList,
        selectedLocationId: selectImmediately ? location.id : get().selectedLocationId,
        ephemeralRouteLocation: selectImmediately ? null : get().ephemeralRouteLocation,
        ephemeralCurrentLocation: selectImmediately ? null : get().ephemeralCurrentLocation,
        followCurrentLocation: selectImmediately ? false : get().followCurrentLocation,
        selectedDateIso: selectImmediately ? getTodayIsoLocal() : get().selectedDateIso,
        jumpToUtcMs: null,
      });
      save();
    },

    replaceActiveLocation: (location) => {
      const existing = get().savedLocations;
      const activeId = get().selectedLocationId;
      const stamped: SavedLocation = { ...location, createdAtUtcMs: Date.now() };
      const already = existing.find((l) => l.id === location.id);
      if (already) {
        setActiveTimeZone(resolveLocationTimeZone(already));
        set({
          selectedLocationId: already.id,
          ephemeralRouteLocation: null,
          ephemeralCurrentLocation: null,
          followCurrentLocation: false,
          selectedDateIso: getTodayIsoLocal(),
          jumpToUtcMs: null,
        });
        save();
        return;
      }
      setActiveTimeZone(resolveLocationTimeZone(stamped));
      const nextList = existing.map((l) => (l.id === activeId ? stamped : l));
      set({
        savedLocations: nextList.length > 0 ? nextList : [stamped],
        selectedLocationId: stamped.id,
        ephemeralRouteLocation: null,
        ephemeralCurrentLocation: null,
        followCurrentLocation: false,
        selectedDateIso: getTodayIsoLocal(),
        jumpToUtcMs: null,
      });
      save();
    },

    removeLocation: (locationId) => {
      const current = get().savedLocations;
      if (current.length <= 1) return; // Mantener siempre al menos 1 ubicación
      const filtered = current.filter((l) => l.id !== locationId);
      const nextSelected =
        get().selectedLocationId === locationId ? filtered[0].id : get().selectedLocationId;
      set({ savedLocations: filtered, selectedLocationId: nextSelected });
      save();
    },

    openDateInSimulator: (dateIso, jumpToUtcMs = null) => {
      set({
        selectedDateIso: dateIso,
        jumpToUtcMs,
        activeTab: 'home',
      });
    },

    resetToToday: () => {
      set({ selectedDateIso: getTodayIsoLocal(), jumpToUtcMs: null });
    },

    clearJumpToUtcMs: () => set({ jumpToUtcMs: null }),

    setPlannedDurationMinutes: (minutes) => {
      const sanitized =
        minutes === null ? null : Math.max(30, Math.min(480, Math.round(minutes / 15) * 15));
      set({ plannedDurationMinutes: sanitized });
      save();
    },

    updateSettings: (partial) => {
      const nextSettings = { ...get().settings, ...partial };
      if (partial.language && isSupportedLanguage(partial.language)) {
        setActiveLanguage(partial.language);
        applyLanguageToDocument(partial.language);
      }
      set({ settings: nextSettings });
      save();
    },

    toggleHomeBlockCollapsed: (block) => {
      const prev = get().settings.collapsedHomeBlocks ?? DEFAULT_COLLAPSED_HOME_BLOCKS;
      set((state) => ({
        settings: {
          ...state.settings,
          collapsedHomeBlocks: {
            ...prev,
            [block]: !prev[block],
          },
        },
      }));
      save();
    },

    expandAllHomeBlocks: () => {
      set((state) => ({
        settings: {
          ...state.settings,
          collapsedHomeBlocks: { ...DEFAULT_COLLAPSED_HOME_BLOCKS },
        },
      }));
      save();
    },

    setAllHomeCardsSimplified: (enabled) => {
      set((state) => ({
        settings: {
          ...state.settings,
          simplifiedHomeCards: {
            simulator: enabled,
            optimal: enabled,
            compassWeather: enabled,
            metricsGrid: enabled,
          },
        },
      }));
      save();
    },

    toggleHomeCardSimplified: (card) => {
      const prev = get().settings.simplifiedHomeCards ?? DEFAULT_SIMPLIFIED_HOME_CARDS;
      set((state) => ({
        settings: {
          ...state.settings,
          simplifiedHomeCards: {
            ...prev,
            [card]: !prev[card],
          },
        },
      }));
      save();
    },

    acceptSafetyDisclaimer: (version) => {
      set((state) => ({
        settings: {
          ...state.settings,
          safetyDisclaimerAcceptedVersion: version,
          safetyDisclaimerAcceptedAtUtcMs: Date.now(),
        },
      }));
      save();
    },
  };
});

export function getSelectedLocation(state: MoonWalkerState): SavedLocation {
  if (state.ephemeralRouteLocation) {
    return state.ephemeralRouteLocation;
  }
  if (state.ephemeralCurrentLocation) {
    return state.ephemeralCurrentLocation;
  }
  return (
    state.savedLocations.find((l) => l.id === state.selectedLocationId) ??
    state.savedLocations[0]
  );
}

export function parseLocalDateIso(dateIso: string): Date {
  return parseDateIsoAtNoon(dateIso);
}

export function isTodayIso(dateIso: string): boolean {
  return dateIso === getTodayIsoLocal();
}

/**
 * Restaura ubicación y preferencias portables desde el respaldo nativo del SO
 * (Android Auto Backup SharedPreferences / iOS iCloud KVS o UserDefaults) cuando
 * localStorage está vacío tras reinstalar o cambiar de dispositivo en el mismo ecosistema.
 */
export async function hydrateStateFromNativeBackup(): Promise<void> {
  const current = useMoonWalkerStore.getState();
  if (current.onboardingCompleted) return;
  const raw = await loadNativeAppConfigBackup();
  if (!raw) return;
  const restored = parsePortableNativeBackupJson(raw, getDefaultPersistedSlice());
  if (!restored) return;
  setActiveLanguage(restored.settings.language);
  applyLanguageToDocument(restored.settings.language);
  useMoonWalkerStore.setState({
    onboardingCompleted: restored.onboardingCompleted,
    savedLocations: restored.savedLocations,
    selectedLocationId: restored.selectedLocationId,
    plannedDurationMinutes: restored.plannedDurationMinutes,
    settings: restored.settings,
  });
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
    } catch {
      // ignore
    }
  }
}
