import { describe, expect, it } from 'vitest';
import { useEntitlementsStore } from '@/core/entitlements';
import {
  computeGoldenAndBlueHours,
  DEFAULT_CELESTIAL_PREFS,
  getCelestialEventsForNight,
} from '@/core/utils/celestialEvents';
import { getHorizonMaskDeg, type TerrainHorizonProfile } from '@/core/utils/horizonProfile';
import { findNextMagicNight } from '@/core/utils/magicNightFinder';

describe('MoonWalker v1.2 Pro & Outdoor Features', () => {
  it('interpola el ángulo de relieve real (16 sectores) y respeta presets manuales', () => {
    const profile: TerrainHorizonProfile = {
      lat: 41.77,
      lon: 2.38,
      centerElevationM: 449,
      sectorsDeg: [0, 2, 4, 8, 12, 16, 12, 8, 4, 2, 0, 0, 0, 0, 0, 0],
      maxHorizonDeg: 16,
      avgHorizonDeg: 4.3,
      source: 'aster30m',
    };

    expect(getHorizonMaskDeg(90, 'flat', profile)).toBe(0);
    expect(getHorizonMaskDeg(90, 'valley', profile)).toBe(10);
    expect(getHorizonMaskDeg(90, 'forest', profile)).toBe(20);
    // Azimut 90° = sector 4 (12°); azimut 112.5° = sector 5 (16°); punto medio 101.25° = 14°
    expect(getHorizonMaskDeg(90, 'auto', profile)).toBe(12);
    expect(getHorizonMaskDeg(101.25, 'auto', profile)).toBe(14);
  });

  it('detecta eclipses, lluvias de estrellas y calcula Hora Dorada y Azul', () => {
    const perseids = getCelestialEventsForNight({
      dateIso: '2026-08-12',
      midNightUtcMs: Date.UTC(2026, 7, 13, 1, 0, 0),
      latitude: 41.77,
      longitude: 2.38,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
    });
    expect(perseids.some((e) => e.kind === 'meteor' && e.label === 'Perseidas')).toBe(true);

    const eclipse = getCelestialEventsForNight({
      dateIso: '2026-03-03',
      midNightUtcMs: Date.UTC(2026, 2, 3, 23, 0, 0),
      latitude: 41.77,
      longitude: 2.38,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'ca',
    });
    expect(eclipse.some((e) => e.kind === 'eclipse' && e.label.includes('Eclipsi'))).toBe(true);

    const goldenBlue = computeGoldenAndBlueHours(
      Date.UTC(2026, 5, 20, 12, 0, 0),
      Date.UTC(2026, 5, 21, 12, 0, 0),
      41.77,
      2.38,
      'es',
    );
    expect(goldenBlue.eveningGoldenStart).not.toBeNull();
    expect(goldenBlue.eveningBlueStart).not.toBeNull();
  });

  it('Radar Próxima Noche Mágica respeta el filtro de fines de semana (Vie-Sáb)', () => {
    const match = findNextMagicNight({
      latitude: 41.77,
      longitude: 2.38,
      twilightThresholdDeg: -12,
      weatherResult: { hourly: [], source: 'offline_fallback', updatedAtUtcMs: null },
      minScore: 65,
      weekendsOnly: true,
      maxDays: 35,
      startDate: new Date(2026, 11, 2, 15, 0, 0),
    });
    expect(match).not.toBeNull();
    expect(match!.isWeekend).toBe(true);
  });

  it('bloquea el override Debug Pro cuando isDebugBuild es false (producción)', () => {
    const store = useEntitlementsStore.getState();
    store.resetDailyUsageForTests();
    store.setDebugBuild(false);
    store.setDebugProOverride(true);
    expect(useEntitlementsStore.getState().isPro).toBe(false);

    // En compilación Debug sí permite alternar Pro <-> Básico
    store.setDebugBuild(true);
    store.setDebugProOverride(true);
    expect(useEntitlementsStore.getState().isPro).toBe(true);
    store.setDebugProOverride(false);
    expect(useEntitlementsStore.getState().isPro).toBe(false);
    store.setDebugBuild(false);
  });
});
