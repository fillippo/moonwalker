import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CELESTIAL_PREFS,
  getCelestialEventsForNight,
  getLunarEclipseStateAt,
  getSolarEclipseStateAt,
  getTodayAndTomorrowEphemerides,
  searchUpcomingEphemerides,
  toSimulatorEphemerisMarkers,
} from '@/core/utils/celestialEvents';

describe('CelestialEvents (Eclipses solares y lunares a largo plazo + Efemérides Sol–Luna)', () => {
  it('detecta el eclipse solar del 2 de agosto de 2027 en Barcelona (parcial ~82%) y Málaga (total 100%)', () => {
    const bcnEvents = getCelestialEventsForNight({
      dateIso: '2027-08-02',
      midNightUtcMs: Date.UTC(2027, 7, 2, 12, 0, 0),
      latitude: 41.3874,
      longitude: 2.1686,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
    });
    const bcnSolar = bcnEvents.find((e) => e.kind === 'solar_eclipse');
    expect(bcnSolar).toBeDefined();
    expect(bcnSolar!.label).toContain('Eclipse solar parcial');
    expect(bcnSolar!.detail).toContain('82%');
    expect(bcnSolar!.jumpUtcMs).toBeGreaterThan(Date.UTC(2027, 7, 2, 8, 30, 0));

    const malagaEvents = getCelestialEventsForNight({
      dateIso: '2027-08-02',
      midNightUtcMs: Date.UTC(2027, 7, 2, 12, 0, 0),
      latitude: 36.7213,
      longitude: -4.4214,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
    });
    const malagaSolar = malagaEvents.find((e) => e.kind === 'solar_eclipse');
    expect(malagaSolar).toBeDefined();
    expect(malagaSolar!.label).toContain('Eclipse solar total');
    expect(malagaSolar!.detail).toContain('100%');
  });

  it('calcula el estado visual topocéntrico exacto de totalidad del 2 de agosto de 2027 en Málaga', () => {
    const peakMs = Date.UTC(2027, 7, 2, 8, 48, 58);
    const state = getSolarEclipseStateAt(peakMs, 36.7213, -4.4214);
    expect(state.stage).toBe('total');
    expect(state.isNearSun).toBe(true);
    expect(state.obscuration).toBeGreaterThan(0.99);
    expect(state.angularSeparationDeg).toBeLessThan(0.08);
    expect(Math.hypot(state.sunOffsetXMoonRadii, state.sunOffsetYMoonRadii)).toBeLessThan(0.3);
  });

  it('detecta eclipses lunares a largo plazo (incluso más allá de 2030) y equinoccios/solsticios', () => {
    // Eclipse lunar parcial del 28 de agosto de 2026
    const lunar2026 = getLunarEclipseStateAt(Date.UTC(2026, 7, 28, 4, 12, 50));
    expect(lunar2026.stage).toBe('partial');
    expect(lunar2026.umbraCoverage).toBeGreaterThan(0.8);

    // Eclipse lunar total de abril de 2033 (fuera de la antigua tabla 2025-2030)
    const lunar2033 = getLunarEclipseStateAt(Date.UTC(2033, 3, 14, 19, 12, 0));
    expect(lunar2033.stage).toBe('total');
    expect(lunar2033.isBloodMoon).toBe(true);

    // Solsticio de verano de 2027 (21 de junio)
    const solsticeEvents = getCelestialEventsForNight({
      dateIso: '2027-06-21',
      midNightUtcMs: Date.UTC(2027, 5, 21, 14, 0, 0),
      latitude: 41.3874,
      longitude: 2.1686,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
    });
    expect(solsticeEvents.some((e) => e.kind === 'season')).toBe(true);
  });

  it('recopila efemérides de hoy y mañana cuando existen', () => {
    // 1 de agosto de 2027 -> mañana (2 ago 2027) tiene el eclipse solar
    const res = getTodayAndTomorrowEphemerides({
      latitude: 36.7213,
      longitude: -4.4214,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
      nowMs: Date.UTC(2027, 7, 1, 10, 0, 0),
    });
    expect(res.tomorrowEvents.some((e) => e.kind === 'solar_eclipse')).toBe(true);
  });

  it('busca próximas efemérides plurianuales ordenadas cronológicamente sin filtrar fecha en etiquetas bloqueadas', () => {
    const solarHits = searchUpcomingEphemerides({
      latitude: 36.7213,
      longitude: -4.4214,
      filter: 'solar_eclipse',
      horizonYears: 5,
      lang: 'es',
      nowMs: Date.UTC(2026, 11, 10, 12, 0, 0),
    });
    expect(solarHits.length).toBeGreaterThanOrEqual(2);
    // Debe incluir el eclipse solar total del 2 de agosto de 2027
    expect(solarHits.some((h) => h.dateIso === '2027-08-02' && h.label.includes('total'))).toBe(true);
    // Orden cronológico estricto y etiqueta bloqueada sin fechas ni horas
    for (let i = 1; i < solarHits.length; i += 1) {
      expect(solarHits[i].utcMs).toBeGreaterThanOrEqual(solarHits[i - 1].utcMs);
    }
    for (const hit of solarHits) {
      expect(hit.lockedCategoryLabel).not.toMatch(/\d{4}/);
      expect(hit.lockedCategoryLabel).not.toMatch(/\d{1,2}:\d{2}/);
    }
  });

  it('usa colores distintos al azul de AHORA para meteoros (#F472B6) y Luna Azul (#818CF8) y prioriza marcadores', () => {
    // Perseidas (agosto) no debe usar #7DD3FC/#38BDF8
    const perseids = getCelestialEventsForNight({
      dateIso: '2026-08-12',
      midNightUtcMs: Date.UTC(2026, 7, 12, 23, 0, 0),
      latitude: 41.3874,
      longitude: 2.1686,
      prefs: DEFAULT_CELESTIAL_PREFS,
      lang: 'es',
    }).find((e) => e.kind === 'meteor');
    expect(perseids).toBeDefined();
    expect(perseids!.color).toBe('#F472B6');

    const blueMoonHits = searchUpcomingEphemerides({
      latitude: 41.3874,
      longitude: 2.1686,
      filter: 'supermoon',
      horizonYears: 5,
      lang: 'es',
      nowMs: Date.UTC(2026, 0, 1, 12, 0, 0),
    }).filter((h) => h.kind === 'blue_moon');
    expect(blueMoonHits.length).toBeGreaterThanOrEqual(1);
    expect(blueMoonHits[0].color).toBe('#818CF8');

    const markers = toSimulatorEphemerisMarkers([
      {
        kind: 'meteor',
        label: 'Perseidas',
        detail: '~100/h',
        color: '#F472B6',
        jumpUtcMs: Date.UTC(2026, 7, 12, 23, 0, 0),
      },
      {
        kind: 'solar_eclipse',
        label: 'Eclipse solar total',
        detail: '100% · 10:48',
        color: '#FBBF24',
        jumpUtcMs: Date.UTC(2026, 7, 12, 18, 30, 0),
      },
    ]);
    expect(markers[0].kind).toBe('solar_eclipse');
    expect(markers[0].label).toBe('Eclipse');
  });
});
