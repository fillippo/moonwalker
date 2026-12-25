import { create } from 'zustand';
import { useEntitlementsStore } from '@/core/entitlements';
import {
  extractSyncPayload,
  formatSyncCode,
  generateSyncCode,
  isValidSyncCode,
  mergeSyncPayloads,
  resolveSyncEndpoint,
  type CloudSyncPayload,
} from '@/core/utils/cloudSync';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';

const SYNC_STORAGE_KEY = 'moonwalker_cloud_sync_v1';

export type CloudSyncErrorKey = 'invalid_code' | 'not_configured' | 'network' | null;

interface PersistedSyncState {
  enabled: boolean;
  syncCode: string | null;
  lastSyncedAtUtcMs: number | null;
  localUpdatedAtMs: number;
}

function loadPersistedSync(): PersistedSyncState {
  const empty: PersistedSyncState = {
    enabled: false,
    syncCode: null,
    lastSyncedAtUtcMs: null,
    localUpdatedAtMs: 0,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PersistedSyncState>;
    const validCode =
      typeof parsed.syncCode === 'string' && isValidSyncCode(parsed.syncCode)
        ? formatSyncCode(parsed.syncCode)
        : null;
    return {
      enabled: Boolean(parsed.enabled && validCode),
      syncCode: validCode,
      lastSyncedAtUtcMs:
        typeof parsed.lastSyncedAtUtcMs === 'number' ? parsed.lastSyncedAtUtcMs : null,
      localUpdatedAtMs:
        typeof parsed.localUpdatedAtMs === 'number' ? parsed.localUpdatedAtMs : 0,
    };
  } catch {
    return empty;
  }
}

function savePersistedSync(slice: PersistedSyncState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // ignore
  }
}

interface CloudSyncState extends PersistedSyncState {
  isSyncing: boolean;
  errorKey: CloudSyncErrorKey;
  deletedNotice: boolean;

  enableWithNewCode: () => Promise<boolean>;
  linkExistingCode: (rawCode: string) => Promise<boolean>;
  pushNow: (overrideCode?: string) => Promise<boolean>;
  pullAndMerge: (overrideCode?: string) => Promise<boolean>;
  scheduleAutoPush: () => void;
  unlinkLocal: () => void;
  deleteCloudData: () => Promise<boolean>;
  clearMessages: () => void;
}

let pushDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let applyingRemoteGuard = false;

export function isApplyingRemoteCloudSync(): boolean {
  return applyingRemoteGuard;
}

const initial = loadPersistedSync();

export const useCloudSyncStore = create<CloudSyncState>((set, get) => {
  const persist = (patch?: Partial<PersistedSyncState>) => {
    const s = { ...get(), ...patch };
    savePersistedSync({
      enabled: s.enabled,
      syncCode: s.syncCode,
      lastSyncedAtUtcMs: s.lastSyncedAtUtcMs,
      localUpdatedAtMs: s.localUpdatedAtMs,
    });
  };

  const applyRemoteSnapshot = (merged: CloudSyncPayload) => {
    applyingRemoteGuard = true;
    try {
      const mw = useMoonWalkerStore.getState();
      const nextSettings = {
        ...mw.settings,
        ...(merged.settings ?? {}),
        celestialEvents: {
          ...mw.settings.celestialEvents,
          ...(merged.settings?.celestialEvents ?? {}),
        },
        collapsedHomeBlocks: {
          ...mw.settings.collapsedHomeBlocks,
          ...(merged.settings?.collapsedHomeBlocks ?? {}),
        },
        simplifiedHomeCards: {
          ...mw.settings.simplifiedHomeCards,
          ...(merged.settings?.simplifiedHomeCards ?? {}),
        },
      };
      useMoonWalkerStore.setState({
        savedLocations:
          Array.isArray(merged.savedLocations) && merged.savedLocations.length > 0
            ? merged.savedLocations
            : mw.savedLocations,
        selectedLocationId:
          merged.selectedLocationId &&
          merged.savedLocations.some((l) => l.id === merged.selectedLocationId)
            ? merged.selectedLocationId
            : mw.selectedLocationId,
        plannedDurationMinutes:
          typeof merged.plannedDurationMinutes === 'number'
            ? merged.plannedDurationMinutes
            : mw.plannedDurationMinutes,
        settings: nextSettings,
      });
      // Persistir en localStorage + respaldo nativo Android sin disparar un nuevo auto-push
      if (merged.settings?.language) {
        mw.updateSettings({ language: merged.settings.language });
      } else {
        mw.updateSettings({});
      }
    } finally {
      applyingRemoteGuard = false;
    }
  };

  const authHeader = (code: string) => `Bearer code:${code}`;

  return {
    ...initial,
    isSyncing: false,
    errorKey: null,
    deletedNotice: false,

    clearMessages: () => set({ errorKey: null, deletedNotice: false }),

    pushNow: async (overrideCode) => {
      const code = overrideCode ?? get().syncCode;
      if (!code || !isValidSyncCode(code)) {
        set({ errorKey: 'invalid_code' });
        return false;
      }
      if (!useEntitlementsStore.getState().isPro) {
        return false;
      }
      set({ isSyncing: true, errorKey: null, deletedNotice: false });
      const nowMs = Date.now();
      const mw = useMoonWalkerStore.getState();
      const payload = extractSyncPayload(mw);

      try {
        const res = await fetch(resolveSyncEndpoint(), {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader(code),
          },
          body: JSON.stringify({ payload, updatedAtMs: nowMs }),
        });
        if (res.status === 503) {
          set({ isSyncing: false, errorKey: 'not_configured' });
          return false;
        }
        if (!res.ok) {
          set({ isSyncing: false, errorKey: 'network' });
          return false;
        }
        const data = (await res.json()) as { updatedAtMs?: number };
        const confirmedTs = typeof data.updatedAtMs === 'number' ? data.updatedAtMs : nowMs;
        set({
          enabled: true,
          syncCode: formatSyncCode(code),
          lastSyncedAtUtcMs: confirmedTs,
          localUpdatedAtMs: confirmedTs,
          isSyncing: false,
          errorKey: null,
        });
        persist();
        return true;
      } catch {
        set({ isSyncing: false, errorKey: 'network' });
        return false;
      }
    },

    pullAndMerge: async (overrideCode) => {
      const code = overrideCode ?? get().syncCode;
      if (!code || !isValidSyncCode(code)) {
        set({ errorKey: 'invalid_code' });
        return false;
      }
      if (!useEntitlementsStore.getState().isPro) {
        return false;
      }
      set({ isSyncing: true, errorKey: null, deletedNotice: false });
      try {
        const res = await fetch(resolveSyncEndpoint(), {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: authHeader(code),
          },
        });
        if (res.status === 503) {
          set({ isSyncing: false, errorKey: 'not_configured' });
          return false;
        }
        if (!res.ok) {
          set({ isSyncing: false, errorKey: 'network' });
          return false;
        }
        const data = (await res.json()) as {
          exists?: boolean;
          payload?: CloudSyncPayload;
          updatedAtMs?: number;
        };

        if (!data.exists || !data.payload) {
          set({
            enabled: true,
            syncCode: formatSyncCode(code),
            isSyncing: false,
          });
          persist();
          return get().pushNow(formatSyncCode(code));
        }

        const localPayload = extractSyncPayload(useMoonWalkerStore.getState());
        const remoteTs = typeof data.updatedAtMs === 'number' ? data.updatedAtMs : Date.now();
        const { merged, hasLocalAdditions } = mergeSyncPayloads(
          localPayload,
          data.payload,
          get().localUpdatedAtMs,
          remoteTs,
        );
        applyRemoteSnapshot(merged);

        const formatted = formatSyncCode(code);
        set({
          enabled: true,
          syncCode: formatted,
          lastSyncedAtUtcMs: remoteTs,
          localUpdatedAtMs: remoteTs,
          isSyncing: false,
          errorKey: null,
        });
        persist();

        if (hasLocalAdditions) {
          void get().pushNow(formatted);
        }
        return true;
      } catch {
        set({ isSyncing: false, errorKey: 'network' });
        return false;
      }
    },

    enableWithNewCode: async () => {
      if (!useEntitlementsStore.getState().isPro) {
        useEntitlementsStore.getState().openPaywall('cloud_sync');
        return false;
      }
      const newCode = generateSyncCode();
      set({
        enabled: true,
        syncCode: newCode,
        localUpdatedAtMs: Date.now(),
        errorKey: null,
        deletedNotice: false,
      });
      persist();
      return get().pushNow(newCode);
    },

    linkExistingCode: async (rawCode) => {
      if (!useEntitlementsStore.getState().isPro) {
        useEntitlementsStore.getState().openPaywall('cloud_sync');
        return false;
      }
      if (!isValidSyncCode(rawCode)) {
        set({ errorKey: 'invalid_code' });
        return false;
      }
      const formatted = formatSyncCode(rawCode);
      set({ enabled: true, syncCode: formatted, localUpdatedAtMs: 0, errorKey: null });
      persist();
      return get().pullAndMerge(formatted);
    },

    scheduleAutoPush: () => {
      if (applyingRemoteGuard) return;
      const s = get();
      if (!s.enabled || !s.syncCode || !useEntitlementsStore.getState().isPro) return;
      const nowMs = Date.now();
      set({ localUpdatedAtMs: nowMs });
      persist({ localUpdatedAtMs: nowMs });
      if (pushDebounceTimer) clearTimeout(pushDebounceTimer);
      pushDebounceTimer = setTimeout(() => {
        pushDebounceTimer = null;
        void get().pushNow();
      }, 2200);
    },

    unlinkLocal: () => {
      if (pushDebounceTimer) {
        clearTimeout(pushDebounceTimer);
        pushDebounceTimer = null;
      }
      set({
        enabled: false,
        syncCode: null,
        lastSyncedAtUtcMs: null,
        localUpdatedAtMs: 0,
        errorKey: null,
        deletedNotice: false,
      });
      persist();
    },

    // Siempre permitido incluso si la suscripción Pro expiró (requisito Play/App Store)
    deleteCloudData: async () => {
      const code = get().syncCode;
      if (!code || !isValidSyncCode(code)) {
        get().unlinkLocal();
        return true;
      }
      if (pushDebounceTimer) {
        clearTimeout(pushDebounceTimer);
        pushDebounceTimer = null;
      }
      set({ isSyncing: true, errorKey: null });
      try {
        const res = await fetch(resolveSyncEndpoint(), {
          method: 'DELETE',
          headers: { Authorization: authHeader(code) },
        });
        if (res.status === 503) {
          set({ isSyncing: false, errorKey: 'not_configured' });
          return false;
        }
        if (!res.ok) {
          set({ isSyncing: false, errorKey: 'network' });
          return false;
        }
        set({
          enabled: false,
          syncCode: null,
          lastSyncedAtUtcMs: null,
          localUpdatedAtMs: 0,
          isSyncing: false,
          errorKey: null,
          deletedNotice: true,
        });
        persist();
        return true;
      } catch {
        set({ isSyncing: false, errorKey: 'network' });
        return false;
      }
    },
  };
});
