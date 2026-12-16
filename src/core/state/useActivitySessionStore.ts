import { create } from 'zustand';
import {
  haversineMeters,
  type ActivityBreadcrumb,
  type ActivityRadarEvaluation,
  type CanopySamplePoint,
  type HazardCategory,
  type HazardFeature,
  type LiveGpsFix,
} from '@/core/utils/activityRadarEngine';

export type ActivityRunMode = 'full' | 'companion';

const ACTIVITY_STORAGE_KEY = 'moonwalker_active_session_v1';
const MIN_BREADCRUMB_STEP_M = 16;
const MAX_BREADCRUMBS = 1500;

interface PersistedActivitySlice {
  active: boolean;
  mode: ActivityRunMode;
  startedAtUtcMs: number | null;
  breadcrumbs: ActivityBreadcrumb[];
  returningHome: boolean;
}

function loadPersistedActivity(): PersistedActivitySlice {
  const empty: PersistedActivitySlice = {
    active: false,
    mode: 'full',
    startedAtUtcMs: null,
    breadcrumbs: [],
    returningHome: false,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<PersistedActivitySlice>;
    if (!p.active || typeof p.startedAtUtcMs !== 'number') return empty;
    // Descartar sesiones caducadas (> 9 horas) por seguridad
    if (Date.now() - p.startedAtUtcMs > 9 * 60 * 60_000) {
      window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
      return empty;
    }
    return {
      active: true,
      mode: p.mode === 'companion' ? 'companion' : 'full',
      startedAtUtcMs: p.startedAtUtcMs,
      breadcrumbs: Array.isArray(p.breadcrumbs) ? p.breadcrumbs.slice(0, MAX_BREADCRUMBS) : [],
      returningHome: Boolean(p.returningHome),
    };
  } catch {
    return empty;
  }
}

function savePersistedActivity(slice: PersistedActivitySlice): void {
  if (typeof window === 'undefined') return;
  try {
    if (!slice.active) {
      window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(slice));
    }
  } catch {
    // ignore
  }
}

export interface ActivitySessionState extends PersistedActivitySlice {
  radarOpen: boolean;
  openedFromAlert: boolean;
  /** Índice más bajo alcanzado durante el modo Regresar (evita retroceder hacia el extremo de la ruta) */
  returnFloorIdx: number | null;
  /** Aviso contextual de inicio de actividad ('day_trial' | 'day_discover' | 'night_caution' | null) */
  startNoticeKind: 'day_trial' | 'day_discover' | 'night_caution' | null;
  latestGps: LiveGpsFix | null;
  hazards: readonly HazardFeature[];
  canopyPoints: readonly CanopySamplePoint[];
  hazardsBubbleCenter: readonly [number, number] | null;
  hazardsOffline: boolean;
  evaluation: ActivityRadarEvaluation | null;
  mutedUntilByKind: Partial<Record<HazardCategory, number>>;
  lastNotifiedAlertKey: string | null;
  lastNotifiedAtUtcMs: number;
  torchActive: boolean;

  startActivity: (
    mode: ActivityRunMode,
    openRadarImmediately?: boolean,
    startNoticeKind?: 'day_trial' | 'day_discover' | 'night_caution' | null,
  ) => void;
  stopActivity: () => void;
  toggleReturningHome: () => void;
  setReturnFloorIdx: (idx: number | null) => void;
  dismissStartNotice: () => void;
  openRadar: (fromAlert?: boolean) => void;
  minimizeRadarToApp: () => void;
  closeRadarAfterAck: () => void;
  recordGpsFix: (fix: LiveGpsFix) => void;
  setHazardBubble: (params: {
    hazards: readonly HazardFeature[];
    canopyPoints: readonly CanopySamplePoint[];
    center: readonly [number, number];
    offline: boolean;
  }) => void;
  setEvaluation: (ev: ActivityRadarEvaluation | null) => void;
  muteHazardKind: (kind: HazardCategory | 'all', durationMs?: number) => void;
  markAlertNotified: (alertKey: string, nowUtcMs: number) => void;
  setTorchActive: (on: boolean) => void;
}

const initialPersisted = loadPersistedActivity();

export const useActivitySessionStore = create<ActivitySessionState>((set, get) => {
  const persist = () => {
    const s = get();
    savePersistedActivity({
      active: s.active,
      mode: s.mode,
      startedAtUtcMs: s.startedAtUtcMs,
      breadcrumbs: s.breadcrumbs,
      returningHome: s.returningHome,
    });
  };

  return {
    ...initialPersisted,
    radarOpen: false,
    openedFromAlert: false,
    returnFloorIdx: null,
    startNoticeKind: null,
    latestGps: null,
    hazards: [],
    canopyPoints: [],
    hazardsBubbleCenter: null,
    hazardsOffline: false,
    evaluation: null,
    mutedUntilByKind: {},
    lastNotifiedAlertKey: null,
    lastNotifiedAtUtcMs: 0,
    torchActive: false,

    startActivity: (mode, openRadarImmediately = false, startNoticeKind = null) => {
      // Al iniciar una nueva actividad siempre se limpian las migas de pan anteriores
      set({
        active: true,
        mode,
        startedAtUtcMs: Date.now(),
        breadcrumbs: [],
        returningHome: false,
        returnFloorIdx: null,
        startNoticeKind,
        radarOpen: openRadarImmediately,
        openedFromAlert: false,
        hazards: [],
        canopyPoints: [],
        hazardsBubbleCenter: null,
        hazardsOffline: false,
        evaluation: null,
        mutedUntilByKind: {},
        lastNotifiedAlertKey: null,
        lastNotifiedAtUtcMs: 0,
      });
      persist();
    },

    stopActivity: () => {
      set({
        active: false,
        startedAtUtcMs: null,
        breadcrumbs: [],
        returningHome: false,
        returnFloorIdx: null,
        startNoticeKind: null,
        radarOpen: false,
        openedFromAlert: false,
        latestGps: null,
        hazards: [],
        canopyPoints: [],
        hazardsBubbleCenter: null,
        hazardsOffline: false,
        evaluation: null,
        mutedUntilByKind: {},
        lastNotifiedAlertKey: null,
        lastNotifiedAtUtcMs: 0,
      });
      persist();
    },

    toggleReturningHome: () => {
      const s = get();
      if (!s.active || s.mode !== 'full') return;
      const nextReturning = !s.returningHome;
      set({
        returningHome: nextReturning,
        returnFloorIdx: null,
        radarOpen: nextReturning ? true : s.radarOpen,
      });
      persist();
    },

    setReturnFloorIdx: (idx) => {
      set((state) => {
        if (idx === null) return { returnFloorIdx: null };
        if (state.returnFloorIdx === null || idx < state.returnFloorIdx) {
          return { returnFloorIdx: idx };
        }
        return state;
      });
    },

    dismissStartNotice: () => set({ startNoticeKind: null }),

    openRadar: (fromAlert = false) => {
      set({
        radarOpen: true,
        openedFromAlert: fromAlert,
      });
    },

    minimizeRadarToApp: () => {
      // Al minimizar para ver MoonWalker se cancela la vuelta automática a otra app
      set({
        radarOpen: false,
        openedFromAlert: false,
      });
    },

    closeRadarAfterAck: () => {
      set({
        radarOpen: false,
        openedFromAlert: false,
      });
    },

    recordGpsFix: (fix) => {
      const s = get();
      if (!s.active) return;

      let nextBreadcrumbs = s.breadcrumbs;
      // Solo grabar migas de pan en modo completo, cuando NO estamos regresando y con GPS razonable (<= 45 m)
      if (s.mode === 'full' && !s.returningHome && fix.accuracyM <= 45) {
        const last = s.breadcrumbs[s.breadcrumbs.length - 1];
        if (!last || haversineMeters(last.lat, last.lon, fix.lat, fix.lon) >= MIN_BREADCRUMB_STEP_M) {
          nextBreadcrumbs = [
            ...s.breadcrumbs.slice(-(MAX_BREADCRUMBS - 1)),
            { lat: fix.lat, lon: fix.lon, tsUtcMs: fix.tsUtcMs },
          ];
        }
      }

      const breadcrumbsChanged = nextBreadcrumbs !== s.breadcrumbs;
      set({
        latestGps: fix,
        breadcrumbs: nextBreadcrumbs,
      });
      if (breadcrumbsChanged) {
        persist();
      }
    },

    setHazardBubble: ({ hazards, canopyPoints, center, offline }) => {
      set({
        hazards,
        canopyPoints,
        hazardsBubbleCenter: center,
        hazardsOffline: offline,
      });
    },

    setEvaluation: (ev) => set({ evaluation: ev }),

    muteHazardKind: (kind, durationMs = 5 * 60_000) => {
      const until = Date.now() + durationMs;
      set((state) => {
        if (kind === 'all') {
          return {
            mutedUntilByKind: {
              cliff: until,
              road: until,
              rail: until,
              water: until,
              off_track: until,
              forest: until,
            },
          };
        }
        return {
          mutedUntilByKind: {
            ...state.mutedUntilByKind,
            [kind]: until,
          },
        };
      });
    },

    markAlertNotified: (alertKey, nowUtcMs) => {
      set({
        lastNotifiedAlertKey: alertKey,
        lastNotifiedAtUtcMs: nowUtcMs,
      });
    },

    setTorchActive: (on) => set({ torchActive: on }),
  };
});
