import { describe, expect, it } from 'vitest';
import {
  lookupMarineConditionsAt,
  type MarineConditionsSeries,
} from '@/core/network/marineConditionsClient';
import { computeMarineMoonPathBonusPct } from '@/core/utils/nightActivityProfiles';
import { evaluateInstantActivityRisk } from '@/core/utils/activityRiskMatrix';

describe('marine_night physics & API interpolation', () => {
  it('computes directional moon path bonus only on calm confirmed water with low-mid Moon', () => {
    const calm = computeMarineMoonPathBonusPct({
      marineConfirmed: true,
      moonAltitudeDeg: 18,
      baseLightPct: 65,
      waveHeightM: 0.25,
      cloudsPct: 10,
      fogPercent: 0,
      visibilityM: 12_000,
    });
    expect(calm).toBeGreaterThanOrEqual(12);
    expect(calm).toBeLessThanOrEqual(20);

    // No bonus inland, high waves, heavy fog, or Moon too high/low
    expect(
      computeMarineMoonPathBonusPct({
        marineConfirmed: false,
        moonAltitudeDeg: 18,
        baseLightPct: 65,
        waveHeightM: 0.2,
        cloudsPct: 0,
        visibilityM: 12_000,
      }),
    ).toBe(0);
    expect(
      computeMarineMoonPathBonusPct({
        marineConfirmed: true,
        moonAltitudeDeg: 18,
        baseLightPct: 65,
        waveHeightM: 1.6,
        cloudsPct: 0,
        visibilityM: 12_000,
      }),
    ).toBe(0);
  });

  it('interpolates marine series and flags inland / offline honestly', () => {
    expect(lookupMarineConditionsAt(null, Date.now()).status).toBe('unknown');
    expect(
      lookupMarineConditionsAt(
        { status: 'no_marine_data', provider: null, attribution: null, fetchedAtUtcMs: Date.now(), points: [] },
        Date.now(),
      ).status,
    ).toBe('no_marine_data');

    const t0 = Date.UTC(2026, 11, 28, 20, 0, 0);
    const series: MarineConditionsSeries = {
      status: 'active',
      provider: 'met_norway_ocean',
      attribution: 'MET Norway Oceanforecast 2.0 (CC BY 4.0)',
      fetchedAtUtcMs: t0,
      points: [
        { timestampUtcMs: t0, waveHeightM: 0.6, wavePeriodS: 7, seaSurfaceTempC: 10 },
        { timestampUtcMs: t0 + 3_600_000, waveHeightM: 1.4, wavePeriodS: 5, seaSurfaceTempC: 10 },
      ],
    };
    const mid = lookupMarineConditionsAt(series, t0 + 1_800_000);
    expect(mid.status).toBe('active');
    expect(mid.waveHeightM).toBe(1);
    expect(mid.seaSurfaceTempC).toBe(10);
  });

  it('evaluates wave height, cold water and current risks for marine_night', () => {
    const r = evaluateInstantActivityRisk({
      targetActivity: 'marine_night',
      snowActive: false,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: 8,
      feelsLikeC: 5,
      windMs: 6,
      visibilityM: 9000,
      cloudsPct: 25,
      precipMm: 0,
      groundLightPct: 60,
      marineWaveHeightM: 1.6,
      marineWavePeriodS: 5,
      marineSeaTempC: 9,
      marineCurrentMs: 1.0,
    });
    expect(['high', 'critical']).toContain(r.level);
    expect(r.percent).toBeGreaterThanOrEqual(65);
    expect(r.factors.some((f) => f.id === 'marine_waves' && f.severity === 'danger')).toBe(true);
    expect(r.factors.some((f) => f.id === 'cold_water' && f.severity === 'danger')).toBe(true);
    expect(r.factors.some((f) => f.id === 'marine_current')).toBe(true);
  });
});
