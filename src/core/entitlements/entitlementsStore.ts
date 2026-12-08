import { create } from 'zustand';
import {
  BASIC_LIMITS,
  getFallbackPricing,
  type ProFeatureKey,
  type ProPlanType,
} from './products';

const ENTITLEMENT_STORAGE_KEY = 'moonwalker_entitlement_v1';
const DAILY_USAGE_STORAGE_KEY = 'moonwalker_daily_usage_v1';

export interface StoreProductOffer {
  readonly productIdentifier: string;
  readonly priceString: string;
  /** Android subscriptions: base plan id (`Product.identifier` devuelto por getProducts) */
  readonly basePlanId?: string;
  /** Android: offer token requerido al comprar una oferta concreta */
  readonly offerToken?: string;
}

interface PersistedEntitlement {
  planType: ProPlanType;
  updatedAtUtcMs: number;
}

interface PersistedDailyUsage {
  usageDateIso: string;
  nightVisionUsedSeconds: number;
  compass3dSessionsUsed: number;
  compass3dActiveUntilUtcMs: number | null;
  monthTabSessionsUsed: number;
  monthTabActiveUntilUtcMs: number | null;
}

export function getLocalDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadPersistedEntitlement(): ProPlanType {
  if (typeof window === 'undefined') return 'free';
  try {
    const raw = window.localStorage.getItem(ENTITLEMENT_STORAGE_KEY);
    if (!raw) return 'free';
    const parsed = JSON.parse(raw) as Partial<PersistedEntitlement>;
    if (parsed.planType === 'annual' || parsed.planType === 'lifetime') {
      return parsed.planType;
    }
    return 'free';
  } catch {
    return 'free';
  }
}

function savePersistedEntitlement(planType: ProPlanType): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedEntitlement = {
      planType,
      updatedAtUtcMs: Date.now(),
    };
    window.localStorage.setItem(ENTITLEMENT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignorar en entornos sin localStorage
  }
}

function loadPersistedDailyUsage(nowMs = Date.now()): PersistedDailyUsage {
  const today = getLocalDateKey(nowMs);
  const fresh: PersistedDailyUsage = {
    usageDateIso: today,
    nightVisionUsedSeconds: 0,
    compass3dSessionsUsed: 0,
    compass3dActiveUntilUtcMs: null,
    monthTabSessionsUsed: 0,
    monthTabActiveUntilUtcMs: null,
  };
  if (typeof window === 'undefined') return fresh;
  try {
    const raw = window.localStorage.getItem(DAILY_USAGE_STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<PersistedDailyUsage>;
    if (parsed.usageDateIso !== today) return fresh;
    return {
      usageDateIso: today,
      nightVisionUsedSeconds: Math.max(
        0,
        Math.min(BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY, Number(parsed.nightVisionUsedSeconds) || 0),
      ),
      compass3dSessionsUsed: Math.max(0, Number(parsed.compass3dSessionsUsed) || 0),
      compass3dActiveUntilUtcMs:
        typeof parsed.compass3dActiveUntilUtcMs === 'number' ? parsed.compass3dActiveUntilUtcMs : null,
      monthTabSessionsUsed: Math.max(0, Number(parsed.monthTabSessionsUsed) || 0),
      monthTabActiveUntilUtcMs:
        typeof parsed.monthTabActiveUntilUtcMs === 'number' ? parsed.monthTabActiveUntilUtcMs : null,
    };
  } catch {
    return fresh;
  }
}

function savePersistedDailyUsage(usage: PersistedDailyUsage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_USAGE_STORAGE_KEY, JSON.stringify(usage));
  } catch {
    // Ignorar en entornos sin localStorage
  }
}

export interface EntitlementsState {
  isPro: boolean;
  planType: ProPlanType;
  /** true SOLO en compilaciones Debug (`app-debug.apk` / `vite dev`). Nunca true en producción. */
  isDebugBuild: boolean;
  debugProOverride: boolean;
  storeBillingAvailable: boolean;
  catalogLoaded: boolean;
  annualOffer: StoreProductOffer;
  lifetimeOffer: StoreProductOffer;
  isBusy: boolean;
  billingFeedbackKey:
    | 'purchaseSuccess'
    | 'restoredSuccess'
    | 'nothingToRestore'
    | 'storeNotReady'
    | 'webOnlyNotice'
    | 'purchaseError'
    | null;

  paywallOpen: boolean;
  paywallFeature: ProFeatureKey;

  usageDateIso: string;
  nightVisionUsedSeconds: number;
  compass3dSessionsUsed: number;
  compass3dActiveUntilUtcMs: number | null;
  monthTabSessionsUsed: number;
  monthTabActiveUntilUtcMs: number | null;

  syncDayRollover: (nowMs?: number) => void;
  getNightVisionRemainingSeconds: (nowMs?: number) => number;
  consumeNightVisionSeconds: (deltaSeconds: number, nowMs?: number) => boolean;

  isCompass3dTrialActive: (nowMs?: number) => boolean;
  canStartCompass3dTrial: (nowMs?: number) => boolean;
  startCompass3dTrial: (nowMs?: number) => boolean;
  getCompass3dRemainingSeconds: (nowMs?: number) => number;

  isMonthTrialActive: (nowMs?: number) => boolean;
  canStartMonthTrial: (nowMs?: number) => boolean;
  startMonthTrial: (nowMs?: number) => boolean;
  getMonthTrialRemainingSeconds: (nowMs?: number) => number;

  openPaywall: (feature?: ProFeatureKey) => void;
  closePaywall: () => void;
  setPlanType: (planType: ProPlanType) => void;
  setDebugBuild: (isDebugBuild: boolean) => void;
  setDebugProOverride: (enabled: boolean) => void;
  setBillingMetadata: (patch: {
    storeBillingAvailable?: boolean;
    catalogLoaded?: boolean;
    annualOffer?: StoreProductOffer;
    lifetimeOffer?: StoreProductOffer;
    isBusy?: boolean;
    billingFeedbackKey?: EntitlementsState['billingFeedbackKey'];
  }) => void;
  resetDailyUsageForTests: (nowMs?: number) => void;
}

const initialPlan = loadPersistedEntitlement();
const initialUsage = loadPersistedDailyUsage();
const initialFallbackPricing = getFallbackPricing();

export const useEntitlementsStore = create<EntitlementsState>((set, get) => ({
  isPro: initialPlan !== 'free',
  planType: initialPlan,
  isDebugBuild: false,
  debugProOverride: false,
  storeBillingAvailable: false,
  catalogLoaded: false,
  annualOffer: {
    productIdentifier: 'moonwalker_pro_annual',
    priceString: initialFallbackPricing.annualPriceString,
  },
  lifetimeOffer: {
    productIdentifier: 'moonwalker_pro_lifetime',
    priceString: initialFallbackPricing.lifetimePriceString,
  },
  isBusy: false,
  billingFeedbackKey: null,

  paywallOpen: false,
  paywallFeature: 'general',

  usageDateIso: initialUsage.usageDateIso,
  nightVisionUsedSeconds: initialUsage.nightVisionUsedSeconds,
  compass3dSessionsUsed: initialUsage.compass3dSessionsUsed,
  compass3dActiveUntilUtcMs: initialUsage.compass3dActiveUntilUtcMs,
  monthTabSessionsUsed: initialUsage.monthTabSessionsUsed,
  monthTabActiveUntilUtcMs: initialUsage.monthTabActiveUntilUtcMs,

  syncDayRollover: (nowMs = Date.now()) => {
    const today = getLocalDateKey(nowMs);
    const state = get();
    if (state.usageDateIso !== today) {
      const fresh: PersistedDailyUsage = {
        usageDateIso: today,
        nightVisionUsedSeconds: 0,
        compass3dSessionsUsed: 0,
        compass3dActiveUntilUtcMs: null,
        monthTabSessionsUsed: 0,
        monthTabActiveUntilUtcMs: null,
      };
      savePersistedDailyUsage(fresh);
      set(fresh);
    }
  },

  getNightVisionRemainingSeconds: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return Infinity;
    const today = getLocalDateKey(nowMs);
    const used = state.usageDateIso === today ? state.nightVisionUsedSeconds : 0;
    return Math.max(0, BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY - used);
  },

  consumeNightVisionSeconds: (deltaSeconds, nowMs = Date.now()) => {
    const state = get();
    if (state.isPro || deltaSeconds <= 0) return false;
    const today = getLocalDateKey(nowMs);
    const baseUsed = state.usageDateIso === today ? state.nightVisionUsedSeconds : 0;
    const nextUsed = Math.min(
      BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY,
      baseUsed + deltaSeconds,
    );
    const nextUsage: PersistedDailyUsage = {
      usageDateIso: today,
      nightVisionUsedSeconds: nextUsed,
      compass3dSessionsUsed: state.usageDateIso === today ? state.compass3dSessionsUsed : 0,
      compass3dActiveUntilUtcMs:
        state.usageDateIso === today ? state.compass3dActiveUntilUtcMs : null,
      monthTabSessionsUsed: state.usageDateIso === today ? state.monthTabSessionsUsed : 0,
      monthTabActiveUntilUtcMs:
        state.usageDateIso === today ? state.monthTabActiveUntilUtcMs : null,
    };
    savePersistedDailyUsage(nextUsage);
    set(nextUsage);
    return nextUsed >= BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY;
  },

  isCompass3dTrialActive: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    if (state.usageDateIso !== today) return false;
    return (
      state.compass3dActiveUntilUtcMs !== null && nowMs < state.compass3dActiveUntilUtcMs
    );
  },

  canStartCompass3dTrial: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    const used = state.usageDateIso === today ? state.compass3dSessionsUsed : 0;
    return used < BASIC_LIMITS.COMPASS_3D_SESSIONS_PER_DAY;
  },

  startCompass3dTrial: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    const prevSessions = state.usageDateIso === today ? state.compass3dSessionsUsed : 0;
    const prevActiveUntil = state.usageDateIso === today ? state.compass3dActiveUntilUtcMs : null;

    if (prevActiveUntil !== null && nowMs < prevActiveUntil) {
      return true;
    }
    if (prevSessions >= BASIC_LIMITS.COMPASS_3D_SESSIONS_PER_DAY) {
      return false;
    }

    const nextUsage: PersistedDailyUsage = {
      usageDateIso: today,
      nightVisionUsedSeconds: state.usageDateIso === today ? state.nightVisionUsedSeconds : 0,
      compass3dSessionsUsed: prevSessions + 1,
      compass3dActiveUntilUtcMs: nowMs + BASIC_LIMITS.COMPASS_3D_SESSION_SECONDS * 1000,
      monthTabSessionsUsed: state.usageDateIso === today ? state.monthTabSessionsUsed : 0,
      monthTabActiveUntilUtcMs:
        state.usageDateIso === today ? state.monthTabActiveUntilUtcMs : null,
    };
    savePersistedDailyUsage(nextUsage);
    set(nextUsage);
    return true;
  },

  getCompass3dRemainingSeconds: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return Infinity;
    const today = getLocalDateKey(nowMs);
    if (state.usageDateIso !== today || state.compass3dActiveUntilUtcMs === null) {
      return 0;
    }
    return Math.max(0, Math.ceil((state.compass3dActiveUntilUtcMs - nowMs) / 1000));
  },

  isMonthTrialActive: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    if (state.usageDateIso !== today) return false;
    return (
      state.monthTabActiveUntilUtcMs !== null && nowMs < state.monthTabActiveUntilUtcMs
    );
  },

  canStartMonthTrial: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    const used = state.usageDateIso === today ? state.monthTabSessionsUsed : 0;
    return used < 1;
  },

  startMonthTrial: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return true;
    const today = getLocalDateKey(nowMs);
    const prevSessions = state.usageDateIso === today ? state.monthTabSessionsUsed : 0;
    const prevActiveUntil = state.usageDateIso === today ? state.monthTabActiveUntilUtcMs : null;

    if (prevActiveUntil !== null && nowMs < prevActiveUntil) {
      return true;
    }
    if (prevSessions >= 1) {
      return false;
    }

    const nextUsage: PersistedDailyUsage = {
      usageDateIso: today,
      nightVisionUsedSeconds: state.usageDateIso === today ? state.nightVisionUsedSeconds : 0,
      compass3dSessionsUsed: state.usageDateIso === today ? state.compass3dSessionsUsed : 0,
      compass3dActiveUntilUtcMs:
        state.usageDateIso === today ? state.compass3dActiveUntilUtcMs : null,
      monthTabSessionsUsed: prevSessions + 1,
      monthTabActiveUntilUtcMs: nowMs + BASIC_LIMITS.MONTH_TAB_SECONDS_PER_DAY * 1000,
    };
    savePersistedDailyUsage(nextUsage);
    set(nextUsage);
    return true;
  },

  getMonthTrialRemainingSeconds: (nowMs = Date.now()) => {
    const state = get();
    if (state.isPro) return Infinity;
    const today = getLocalDateKey(nowMs);
    if (state.usageDateIso !== today || state.monthTabActiveUntilUtcMs === null) {
      return 0;
    }
    return Math.max(0, Math.ceil((state.monthTabActiveUntilUtcMs - nowMs) / 1000));
  },

  openPaywall: (feature = 'general') =>
    set({
      paywallOpen: true,
      paywallFeature: feature,
      billingFeedbackKey: null,
    }),

  closePaywall: () =>
    set({
      paywallOpen: false,
      billingFeedbackKey: null,
    }),

  setPlanType: (planType) => {
    savePersistedEntitlement(planType);
    const { isDebugBuild, debugProOverride } = get();
    set({
      planType,
      isPro: planType !== 'free' || (isDebugBuild && debugProOverride),
    });
  },

  setDebugBuild: (isDebugBuild) => {
    if (!isDebugBuild) {
      set((state) => ({
        isDebugBuild: false,
        debugProOverride: false,
        isPro: state.planType !== 'free',
      }));
      return;
    }
    let savedOverride = false;
    try {
      savedOverride = window.localStorage.getItem('moonwalker_debug_pro_override') === 'true';
    } catch {
      savedOverride = false;
    }
    set((state) => ({
      isDebugBuild: true,
      debugProOverride: savedOverride,
      isPro: state.planType !== 'free' || savedOverride,
    }));
  },

  setDebugProOverride: (enabled) => {
    const state = get();
    if (!state.isDebugBuild) return;
    try {
      window.localStorage.setItem('moonwalker_debug_pro_override', String(enabled));
    } catch {
      // Ignorar
    }
    set({
      debugProOverride: enabled,
      isPro: state.planType !== 'free' || enabled,
    });
  },

  setBillingMetadata: (patch) => set((state) => ({ ...state, ...patch })),

  resetDailyUsageForTests: (nowMs = Date.now()) => {
    const fresh: PersistedDailyUsage = {
      usageDateIso: getLocalDateKey(nowMs),
      nightVisionUsedSeconds: 0,
      compass3dSessionsUsed: 0,
      compass3dActiveUntilUtcMs: null,
      monthTabSessionsUsed: 0,
      monthTabActiveUntilUtcMs: null,
    };
    savePersistedDailyUsage(fresh);
    set({
      ...fresh,
      planType: 'free',
      isPro: false,
      paywallOpen: false,
      billingFeedbackKey: null,
    });
  },
}));
