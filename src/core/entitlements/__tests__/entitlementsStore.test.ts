import { beforeEach, describe, expect, it } from 'vitest';
import { BASIC_LIMITS, useEntitlementsStore } from '../index';

describe('entitlementsStore (Básico vs MoonWalker Pro)', () => {
  const day1Noon = new Date(2026, 11, 2, 12, 0, 0).getTime();
  const day2Noon = new Date(2026, 11, 3, 12, 0, 0).getTime();

  beforeEach(() => {
    useEntitlementsStore.getState().resetDailyUsageForTests(day1Noon);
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
