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
import {
  evaluateGpxTrackProgress,
  type ActiveGpxTrack,
  type GpxTrackEvaluation,
} from '@/core/utils/gpxTrackFollower';

export type ActivityRunMode = 'full' | 'companion';

const ACTIVITY_STORAGE_KEY = 'moonwalker_active_session_v1';
const HAZARD_BUBBLE_STORAGE_KEY = 'moonwalker_hazard_bubble_v1';
const MIN_BREADCRUMB_STEP_M = 16;
const MAX_BREADCRUMBS = 1500;
const MAX_PERSISTED_HAZARDS = 140;

interface PersistedHazardBubble {
  hazards: readonly HazardFeature[];
  canopyPoints: readonly CanopySamplePoint[];
  center: readonly [number, number] | null;
  offline: boolean;
}

function loadPersistedHazardBubble(): PersistedHazardBubble {
  const empty: PersistedHazardBubble = {
    hazards: [],
    canopyPoints: [],
    center: null,
    offline: false,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(HAZARD_BUBBLE_STORAGE_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<PersistedHazardBubble>;
    return {
      hazards: Array.isArray(p.hazards) ? p.hazards.slice(0, MAX_PERSISTED_HAZARDS) : [],
      canopyPoints: Array.isArray(p.canopyPoints) ? p.canopyPoints.slice(0, 40) : [],
      center: Array.isArray(p.center) && p.center.length === 2 ? [p.center[0], p.center[1]] : null,
      offline: Boolean(p.offline),
    };
  } catch {
    return empty;
  }
}

function savePersistedHazardBubble(bubble: PersistedHazardBubble | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!bubble) {
      window.localStorage.removeItem(HAZARD_BUBBLE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        HAZARD_BUBBLE_STORAGE_KEY,
        JSON.stringify({
          hazards: bubble.hazards.slice(0, MAX_PERSISTED_HAZARDS),
          canopyPoints: bubble.canopyPoints.slice(0, 40),
          center: bubble.center,
          offline: bubble.offline,
        }),
      );
    }
  } catch {
    // ignore quota errors
  }
}

interface PersistedActivitySlice {
  active: boolean;
  mode: ActivityRunMode;
  startedAtUtcMs: number | null;
  breadcrumbs: ActivityBreadcrumb[];
  returningHome: boolean;
  activeGpxTrack: ActiveGpxTrack | null;
}

function loadPersistedActivity(): PersistedActivitySlice {
  const empty: PersistedActivitySlice = {
    active: false,
    mode: 'full',
    startedAtUtcMs: null,
    breadcrumbs: [],
    returningHome: false,
    activeGpxTrack: null,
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
      activeGpxTrack: p.activeGpxTrack && Array.isArray(p.activeGpxTrack.points) ? p.activeGpxTrack : null,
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
  gpxEvaluation: GpxTrackEvaluation | null;
  mutedUntilByKind: Partial<Record<HazardCategory, number>>;
  lastNotifiedAlertKey: string | null;
  lastNotifiedAtUtcMs: number;
  torchActive: boolean;

  startActivity: (
    mode: ActivityRunMode,
    openRadarImmediately?: boolean,
    startNoticeKind?: 'day_trial' | 'day_discover' | 'night_caution' | null,
    gpxTrack?: ActiveGpxTrack | null,
  ) => void;
  stopActivity: () => void;
  toggleReturningHome: () => void;
  toggleGpxTrackDirection: (fromSuggestion?: boolean) => void;
  dismissReverseSuggestion: () => void;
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
const initialBubble = initialPersisted.active
  ? loadPersistedHazardBubble()
  : {
      hazards: [] as readonly HazardFeature[],
      canopyPoints: [] as readonly CanopySamplePoint[],
      center: null as readonly [number, number] | null,
      offline: false,
    };

export const useActivitySessionStore = create<ActivitySessionState>((set, get) => {
  const persist = () => {
    const s = get();
    savePersistedActivity({
      active: s.active,
      mode: s.mode,
      startedAtUtcMs: s.startedAtUtcMs,
      breadcrumbs: s.breadcrumbs,
      returningHome: s.returningHome,
      activeGpxTrack: s.activeGpxTrack,
    });
  };

  return {
    ...initialPersisted,
    radarOpen: false,
    openedFromAlert: false,
    returnFloorIdx: null,
    startNoticeKind: null,
    latestGps: null,
    hazards: initialBubble.hazards,
    canopyPoints: initialBubble.canopyPoints,
    hazardsBubbleCenter: initialBubble.center,
    hazardsOffline: initialBubble.offline,
    evaluation: null,
    gpxEvaluation: null,
    mutedUntilByKind: {},
    lastNotifiedAlertKey: null,
    lastNotifiedAtUtcMs: 0,
    torchActive: false,

    startActivity: (mode, openRadarImmediately = false, startNoticeKind = null, gpxTrack = null) => {
      // Al iniciar una nueva actividad siempre se limpian las migas de pan anteriores
      set({
        active: true,
        mode,
        startedAtUtcMs: Date.now(),
        breadcrumbs: [],
        returningHome: false,
        returnFloorIdx: null,
        startNoticeKind,
        activeGpxTrack: gpxTrack ?? null,
        gpxEvaluation: null,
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
      savePersistedHazardBubble(null);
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
        activeGpxTrack: null,
        gpxEvaluation: null,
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
      savePersistedHazardBubble(null);
      persist();
    },

    toggleGpxTrackDirection: (fromSuggestion = false) => {
      const s = get();
      if (!s.activeGpxTrack) return;
      const nextTrack: ActiveGpxTrack = {
        ...s.activeGpxTrack,
        reversed: !s.activeGpxTrack.reversed,
        manualDirectionLock: !fromSuggestion,
        hasJoinedTrack: false,
        startedNearEnd: null,
        lastProgressM: null,
        reverseEvidenceM: 0,
        reverseEvidenceCount: 0,
        dismissedReverseAtM: null,
        anchorProgressM: null,
      };
      const nextEval = s.latestGps
        ? evaluateGpxTrackProgress(nextTrack, s.latestGps.lat, s.latestGps.lon, {
            gpsAccuracyM: s.latestGps.accuracyM,
            returningHome: s.returningHome,
          })
        : null;
      if (nextEval) {
        set({
          activeGpxTrack: {
            ...nextTrack,
            hasJoinedTrack: nextEval.nextHasJoinedTrack,
            startedNearEnd: nextEval.nextStartedNearEnd,
            lastProgressM: nextEval.nextLastProgressM,
            reverseEvidenceM: nextEval.nextReverseEvidenceM,
            reverseEvidenceCount: nextEval.nextReverseEvidenceCount,
          },
          gpxEvaluation: nextEval,
        });
      } else {
        set({ activeGpxTrack: nextTrack, gpxEvaluation: null });
      }
      persist();
    },

    dismissReverseSuggestion: () => {
      const s = get();
      if (!s.activeGpxTrack) return;
      const curM = s.gpxEvaluation?.progressM ?? s.activeGpxTrack.lastProgressM ?? 0;
      const nextTrack: ActiveGpxTrack = {
        ...s.activeGpxTrack,
        dismissedReverseAtM: curM,
        reverseEvidenceM: 0,
        reverseEvidenceCount: 0,
      };
      set({
        activeGpxTrack: nextTrack,
        gpxEvaluation: s.gpxEvaluation
          ? { ...s.gpxEvaluation, suggestReverse: false, suggestReverseReason: null }
          : null,
      });
      persist();
    },

    toggleReturningHome: () => {
      const s = get();
      if (!s.active || s.mode !== 'full') return;
      const nextReturning = !s.returningHome;
      const nextGpxEval =
        s.activeGpxTrack && s.latestGps
          ? evaluateGpxTrackProgress(s.activeGpxTrack, s.latestGps.lat, s.latestGps.lon, {
              gpsAccuracyM: s.latestGps.accuracyM,
              returningHome: nextReturning,
            })
          : s.gpxEvaluation;
      set({
        returningHome: nextReturning,
        returnFloorIdx: null,
        gpxEvaluation: nextGpxEval,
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
          const eleVal =
            typeof fix.ele === 'number' && Number.isFinite(fix.ele)
              ? Number(fix.ele.toFixed(1))
              : undefined;
          // Decimación progresiva: preserva SIEMPRE el punto 0 (inicio) y la cola reciente en rutas largas (> 24 km)
          const appended = [
            ...s.breadcrumbs,
            {
              lat: fix.lat,
              lon: fix.lon,
              tsUtcMs: fix.tsUtcMs,
              ...(eleVal !== undefined ? { ele: eleVal } : {}),
            },
          ];
          if (appended.length > MAX_BREADCRUMBS) {
            const keepRecent = 300;
            const older = appended.slice(0, appended.length - keepRecent);
            const recent = appended.slice(appended.length - keepRecent);
            const decimatedOlder = older.filter((_pt, idx) => idx === 0 || idx % 2 === 0);
            nextBreadcrumbs = [...decimatedOlder, ...recent];
          } else {
            nextBreadcrumbs = appended;
          }
        }
      }

      const breadcrumbsChanged = nextBreadcrumbs !== s.breadcrumbs;

      // Seguimiento offline del track .gpx en paralelo a las migas de pan propias
      let nextGpxTrack = s.activeGpxTrack;
      let nextGpxEval = s.gpxEvaluation;
      let gpxTrackChanged = false;
      if (nextGpxTrack && nextGpxTrack.points.length >= 2) {
        const evalRes = evaluateGpxTrackProgress(nextGpxTrack, fix.lat, fix.lon, {
          gpsAccuracyM: fix.accuracyM,
          returningHome: s.returningHome,
        });
        if (evalRes) {
          const prevLast = nextGpxTrack.lastProgressM;
          const prevJoined = Boolean(nextGpxTrack.hasJoinedTrack);
          const prevStartedNearEnd =
            typeof nextGpxTrack.startedNearEnd === 'boolean' ? nextGpxTrack.startedNearEnd : null;
          const prevEvM = nextGpxTrack.reverseEvidenceM ?? 0;
          const prevEvC = nextGpxTrack.reverseEvidenceCount ?? 0;
          const lastChanged =
            evalRes.nextLastProgressM !== null &&
            (prevLast === undefined ||
              prevLast === null ||
              Math.abs(evalRes.nextLastProgressM - prevLast) >= 8);
          if (
            lastChanged ||
            evalRes.nextHasJoinedTrack !== prevJoined ||
            evalRes.nextStartedNearEnd !== prevStartedNearEnd ||
            evalRes.nextReverseEvidenceM !== prevEvM ||
            evalRes.nextReverseEvidenceCount !== prevEvC
          ) {
            nextGpxTrack = {
              ...nextGpxTrack,
              hasJoinedTrack: evalRes.nextHasJoinedTrack,
              startedNearEnd: evalRes.nextStartedNearEnd,
              lastProgressM: evalRes.nextLastProgressM,
              reverseEvidenceM: evalRes.nextReverseEvidenceM,
              reverseEvidenceCount: evalRes.nextReverseEvidenceCount,
            };
            gpxTrackChanged = true;
          }
        }
        nextGpxEval = evalRes;
      }

      set({
        latestGps: fix,
        breadcrumbs: nextBreadcrumbs,
        activeGpxTrack: nextGpxTrack,
        gpxEvaluation: nextGpxEval,
      });
      if (breadcrumbsChanged || gpxTrackChanged) {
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
      savePersistedHazardBubble({ hazards, canopyPoints, center, offline });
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
