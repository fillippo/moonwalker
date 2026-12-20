import { beforeEach, describe, expect, it } from 'vitest';
import {
  ANDROID_FALLBACK_PRICING,
  BASIC_LIMITS,
  FALLBACK_PRICING,
  IOS_FALLBACK_PRICING,
  getFallbackPricing,
  useEntitlementsStore,
} from '../index';
import { formatShortDateWithOffset } from '@/core/utils/timeUtils';

describe('entitlementsStore (Básico vs MoonWalker Pro)', () => {
  const day1Noon = new Date(2026, 11, 2, 12, 0, 0).getTime();
  const day2Noon = new Date(2026, 11, 3, 12, 0, 0).getTime();

  beforeEach(() => {
    useEntitlementsStore.getState().resetDailyUsageForTests(day1Noon);
  });

  it('mantiene los límites Básico actualizados (3 días clima, 2 efemérides, 2 lugares, 3 min/día Mes) y precios Pro por plataforma (Android vs iOS)', () => {
    expect(BASIC_LIMITS.FORECAST_FREE_DAYS).toBe(3);
    expect(BASIC_LIMITS.FREE_EPHEMERIDES_COUNT).toBe(2);
    expect(BASIC_LIMITS.MAX_SAVED_LOCATIONS).toBe(2);
    expect(BASIC_LIMITS.MONTH_TAB_SECONDS_PER_DAY).toBe(180);
    expect(FALLBACK_PRICING.annualPriceString).toBe('3,99 €');
    expect(FALLBACK_PRICING.lifetimePriceString).toBe('11,99 €');
    expect(getFallbackPricing('android')).toEqual(ANDROID_FALLBACK_PRICING);
    expect(getFallbackPricing('ios')).toEqual(IOS_FALLBACK_PRICING);
    expect(IOS_FALLBACK_PRICING.annualPriceString).toBe('4,99 €');
    expect(IOS_FALLBACK_PRICING.lifetimePriceString).toBe('14,99 €');
  });

  it('permite 3 minutos diarios de vista Mes en Básico y bloquea hasta el día siguiente tras expirar', () => {
    const store = useEntitlementsStore.getState();
    expect(store.canStartMonthTrial(day1Noon)).toBe(true);
    expect(store.isMonthTrialActive(day1Noon)).toBe(false);

    expect(store.startMonthTrial(day1Noon)).toBe(true);
    expect(useEntitlementsStore.getState().isMonthTrialActive(day1Noon + 20_000)).toBe(true);
    expect(useEntitlementsStore.getState().getMonthTrialRemainingSeconds(day1Noon + 20_000)).toBe(160);

    const afterExpiry = day1Noon + 185_000;
    expect(useEntitlementsStore.getState().isMonthTrialActive(afterExpiry)).toBe(false);
    expect(useEntitlementsStore.getState().canStartMonthTrial(afterExpiry)).toBe(false);
    expect(useEntitlementsStore.getState().startMonthTrial(afterExpiry)).toBe(false);

    // Al día siguiente vuelve a tener 3 minutos
    expect(useEntitlementsStore.getState().canStartMonthTrial(day2Noon)).toBe(true);
  });

  it('formatea fechas del simulador diferenciando hoy (sin sufijo) y días futuros/pasados con (+N)/(-N)', () => {
    const nowMs = new Date(2026, 11, 8, 22, 0, 0).getTime();
    const todayRes = formatShortDateWithOffset(new Date(2026, 11, 8, 23, 30, 0).getTime(), 'es', nowMs);
    expect(todayRes.isToday).toBe(true);
    expect(todayRes.dayOffset).toBe(0);
    expect(todayRes.label).not.toContain('(');

    const tomorrowRes = formatShortDateWithOffset(new Date(2026, 11, 9, 1, 0, 0).getTime(), 'es', nowMs);
    expect(tomorrowRes.isToday).toBe(false);
    expect(tomorrowRes.dayOffset).toBe(1);
    expect(tomorrowRes.label).toContain('(+1)');

    const yesterdayRes = formatShortDateWithOffset(new Date(2026, 11, 7, 21, 0, 0).getTime(), 'es', nowMs);
    expect(yesterdayRes.isToday).toBe(false);
    expect(yesterdayRes.dayOffset).toBe(-1);
    expect(yesterdayRes.label).toContain('(-1)');
  });

  it('permite 15 minutos diarios de Visión Nocturna en Básico y reinicia al día siguiente', () => {
    const store = useEntitlementsStore.getState();
    expect(store.getNightVisionRemainingSeconds(day1Noon)).toBe(900);

    const reachedMid = store.consumeNightVisionSeconds(600, day1Noon);
    expect(reachedMid).toBe(false);
    expect(useEntitlementsStore.getState().getNightVisionRemainingSeconds(day1Noon)).toBe(300);

    const reachedEnd = useEntitlementsStore.getState().consumeNightVisionSeconds(300, day1Noon);
    expect(reachedEnd).toBe(true);
    expect(useEntitlementsStore.getState().getNightVisionRemainingSeconds(day1Noon)).toBe(0);

    // Al cambiar de día natural, se recuperan los 15 minutos completos
    expect(useEntitlementsStore.getState().getNightVisionRemainingSeconds(day2Noon)).toBe(900);
  });

  it('permite 1 sesión diaria de Brújula 3D (5 min) en Básico y bloquea la segunda ese día', () => {
    const store = useEntitlementsStore.getState();
    expect(store.canStartCompass3dTrial(day1Noon)).toBe(true);
    expect(store.isCompass3dTrialActive(day1Noon)).toBe(false);

    const started = store.startCompass3dTrial(day1Noon);
    expect(started).toBe(true);
    expect(useEntitlementsStore.getState().isCompass3dTrialActive(day1Noon + 60_000)).toBe(true);
    expect(useEntitlementsStore.getState().getCompass3dRemainingSeconds(day1Noon + 60_000)).toBe(240);

    // Tras expirar los 5 minutos, no se permite otra sesión hoy
    const afterExpiry = day1Noon + (BASIC_LIMITS.COMPASS_3D_SESSION_SECONDS + 10) * 1000;
    expect(useEntitlementsStore.getState().isCompass3dTrialActive(afterExpiry)).toBe(false);
    expect(useEntitlementsStore.getState().canStartCompass3dTrial(afterExpiry)).toBe(false);
    expect(useEntitlementsStore.getState().startCompass3dTrial(afterExpiry)).toBe(false);

    // Al día siguiente vuelve a estar disponible la prueba diaria
    expect(useEntitlementsStore.getState().canStartCompass3dTrial(day2Noon)).toBe(true);
  });

  it('en MoonWalker Pro tanto Visión Nocturna como Brújula 3D son ilimitadas', () => {
    useEntitlementsStore.getState().setPlanType('lifetime');
    const state = useEntitlementsStore.getState();
    expect(state.isPro).toBe(true);
    expect(state.getNightVisionRemainingSeconds(day1Noon)).toBe(Infinity);
    expect(state.isCompass3dTrialActive(day1Noon)).toBe(true);
    expect(state.consumeNightVisionSeconds(9999, day1Noon)).toBe(false);
  });
});
