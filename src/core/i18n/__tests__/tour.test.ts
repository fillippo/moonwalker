import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES, TOUR_STRINGS } from '../index';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';

describe('Welcome Tour i18n & state', () => {
  it('provides all 12 welcome tour steps and controls in all 8 supported languages', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = TOUR_STRINGS[lang.code];
      expect(dict, `Missing tour dictionary for ${lang.code}`).toBeDefined();
      expect(dict.steps).toHaveLength(12);
      expect(dict.pillToOptimal.length).toBeGreaterThan(0);
      expect(dict.pillToNow.length).toBeGreaterThan(0);
      expect(dict.replayBtn.length).toBeGreaterThan(0);

      for (const step of dict.steps) {
        expect(step.title.trim().length).toBeGreaterThan(3);
        expect(step.body.trim().length).toBeGreaterThan(15);
      }
      expect(dict.steps[11].iosBody?.trim().length ?? 0).toBeGreaterThan(15);
    }
  });

  it('starts and finishes welcome tour cleanly and replaces default presets on first location setup', () => {
    const store = useMoonWalkerStore.getState();
    store.completeOnboardingWithLocation({
      id: 'geo_51.51_-0.13',
      name: 'London',
      region: 'England, GB',
      latitude: 51.51,
      longitude: -0.13,
      isPrimary: true,
    });

    const afterLoc = useMoonWalkerStore.getState();
    expect(afterLoc.onboardingCompleted).toBe(true);
    expect(afterLoc.savedLocations).toHaveLength(1);
    expect(afterLoc.savedLocations[0].name).toBe('London');
    expect(afterLoc.selectedLocationId).toBe('geo_51.51_-0.13');

    afterLoc.startWelcomeTour();
    expect(useMoonWalkerStore.getState().welcomeTourOpen).toBe(true);
    expect(useMoonWalkerStore.getState().activeTab).toBe('home');

    // Cerrar sin marcar "no mostrar al inicio" mantiene el autoarranque para el próximo inicio
    useMoonWalkerStore.getState().finishWelcomeTour(false);
    expect(useMoonWalkerStore.getState().welcomeTourOpen).toBe(false);
    expect(useMoonWalkerStore.getState().settings.welcomeTourCompleted).toBe(false);

    // Cerrar marcando "no mostrar al inicio" recuerda la preferencia
    useMoonWalkerStore.getState().startWelcomeTour();
    useMoonWalkerStore.getState().finishWelcomeTour(true);
    expect(useMoonWalkerStore.getState().welcomeTourOpen).toBe(false);
    expect(useMoonWalkerStore.getState().settings.welcomeTourCompleted).toBe(true);
  });

  it('persiste correctamente el plegado de bloques de Inicio y el modo simplificado por tarjeta', () => {
    const store = useMoonWalkerStore.getState();
    store.expandAllHomeBlocks();
    store.setAllHomeCardsSimplified(false);

    store.toggleHomeBlockCollapsed('optimal');
    store.toggleHomeBlockCollapsed('metricsGrid');
    expect(useMoonWalkerStore.getState().settings.collapsedHomeBlocks).toEqual({
      optimal: true,
      compassWeather: false,
      metricsGrid: true,
    });

    store.expandAllHomeBlocks();
    expect(useMoonWalkerStore.getState().settings.collapsedHomeBlocks).toEqual({
      optimal: false,
      compassWeather: false,
      metricsGrid: false,
    });

    store.setAllHomeCardsSimplified(true);
    expect(useMoonWalkerStore.getState().settings.simplifiedHomeCards).toEqual({
      simulator: true,
      optimal: true,
      compassWeather: true,
      metricsGrid: true,
    });

    store.toggleHomeCardSimplified('compassWeather');
    expect(useMoonWalkerStore.getState().settings.simplifiedHomeCards.compassWeather).toBe(false);
    expect(useMoonWalkerStore.getState().settings.simplifiedHomeCards.optimal).toBe(true);
  });
});
