import { Capacitor } from '@capacitor/core';

/**
 * Definición de productos comerciales de MoonWalker Pro (Google Play Billing + App Store StoreKit 2)
 * y cuotas diarias gratuitas del plan Básico.
 */

export const PRO_PRODUCT_IDS = {
  /** Suscripción anual auto-renovable (crear en Play Console / App Store Connect con este ID) */
  ANNUAL: 'moonwalker_pro_annual',
  /** Pago único vitalicio no consumible (crear en Play Console / App Store Connect con este ID) */
  LIFETIME: 'moonwalker_pro_lifetime',
} as const;

/** ID de plan base recomendado en Google Play Console para la suscripción anual */
export const PLAY_ANNUAL_BASE_PLAN_ID = 'annual-base';

/** Límites diarios / de plan Básico (Gratis) */
export const BASIC_LIMITS = {
  /** 15 minutos diarios de Modo Visión Nocturna Roja OLED en plan Básico */
  NIGHT_VISION_SECONDS_PER_DAY: 15 * 60,
  /** 1 sesión diaria de 5 minutos de guiado Brújula 3D + Inclinómetro en plan Básico */
  COMPASS_3D_SESSIONS_PER_DAY: 1,
  COMPASS_3D_SESSION_SECONDS: 5 * 60,
  /** Máximo de ubicaciones guardadas simultáneamente en plan Básico */
  MAX_SAVED_LOCATIONS: 2,
  /** Noches gratuitas con pronóstico meteorológico completo (Hoy + 2 días = 3 días) */
  FORECAST_FREE_DAYS: 3,
  /** Primeras efemérides visibles gratuitamente en el buscador celeste */
  FREE_EPHEMERIDES_COUNT: 2,
  /** 3 minutos diarios gratuitos en la pestaña Calendario Mensual (plan Básico) */
  MONTH_TAB_SECONDS_PER_DAY: 3 * 60,
} as const;

export interface PlatformFallbackPricing {
  readonly annualPriceString: string;
  readonly lifetimePriceString: string;
}

/** Precios de referencia en Google Play / Web */
export const ANDROID_FALLBACK_PRICING: PlatformFallbackPricing = {
  annualPriceString: '3,99 €',
  lifetimePriceString: '11,99 €',
} as const;

/** Precios de referencia recomendados para Apple App Store (ratio 3:1, tier .99 iOS) */
export const IOS_FALLBACK_PRICING: PlatformFallbackPricing = {
  annualPriceString: '4,99 €',
  lifetimePriceString: '14,99 €',
} as const;

export function getFallbackPricing(platform?: string): PlatformFallbackPricing {
  const activePlatform =
    platform ?? (typeof Capacitor?.getPlatform === 'function' ? Capacitor.getPlatform() : 'web');
  return activePlatform === 'ios' ? IOS_FALLBACK_PRICING : ANDROID_FALLBACK_PRICING;
}

/** Alias compatible hacia atrás (resuelve Android/Web por defecto) */
export const FALLBACK_PRICING = ANDROID_FALLBACK_PRICING;

export type ProPlanType = 'free' | 'annual' | 'lifetime';

export type ProFeatureKey =
  | 'night_vision'
  | 'auto_dusk'
  | 'compass_3d'
  | 'planner'
  | 'forecast_7d'
  | 'calendar'
  | 'favorites'
  | 'alerts'
  | 'live_tracking'
  | 'arc_72h'
  | 'cloud_sync'
  | 'general';
