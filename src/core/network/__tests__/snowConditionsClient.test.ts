import { describe, expect, it } from 'vitest';
import { lookupSnowConditionsAt, type SnowConditionsSeries } from '@/core/network/snowConditionsClient';
import { assessSnowPresence } from '@/core/utils/nightActivityProfiles';

describe('lookupSnowConditionsAt', () => {
  it('computes 24h snowfall accumulation, depth delta and rain-on-snow risk', () => {
    const t0 = Date.UTC(2026, 11, 28, 0, 0, 0);
    const series: SnowConditionsSeries = {
      fetchedAtUtcMs: t0 + 24 * 3_600_000,
      elevationM: 1620,
      points: [
        {
          timestampUtcMs: t0,
          snowDepthM: 0.3,
          snowfallCm: 0,
          rainMm: 0,
          freezingLevelHeightM: 1500,
          soilTemperature0cmC: -1.2,
        },
        {
          timestampUtcMs: t0 + 14 * 3_600_000,
          snowDepthM: 0.42,
          snowfallCm: 6.5,
          rainMm: 0,
          freezingLevelHeightM: 1600,
          soilTemperature0cmC: -0.4,
        },
        {
          timestampUtcMs: t0 + 20 * 3_600_000,
          snowDepthM: 0.46,
          snowfallCm: 5.5,
          rainMm: 1.2,
          freezingLevelHeightM: 2100,
          soilTemperature0cmC: 0.2,
        },
        {
          timestampUtcMs: t0 + 24 * 3_600_000,
          snowDepthM: 0.44,
          snowfallCm: 0,
          rainMm: 0.8,
          freezingLevelHeightM: 1900,
          soilTemperature0cmC: -0.1,
        },
      ],
    };

    const res = lookupSnowConditionsAt(series, t0 + 24 * 3_600_000);
    expect(res.snowDepthM).toBe(0.44);
    expect(res.modelElevationM).toBe(1620);
    expect(res.snowfall24hCm).toBe(12);
    expect(res.snowDepthDelta24hCm).toBe(14);
    expect(res.rainOnSnowRisk).toBe(true);
  });

  it('does not flag rain-on-snow when snow depth is below 5 cm', () => {
    const t0 = Date.UTC(2026, 11, 28, 0, 0, 0);
    const series: SnowConditionsSeries = {
      fetchedAtUtcMs: t0,
      points: [
        { timestampUtcMs: t0, snowDepthM: 0.02, rainMm: 3.0 },
        { timestampUtcMs: t0 + 3_600_000, snowDepthM: 0.02, rainMm: 2.0 },
      ],
    };
    const res = lookupSnowConditionsAt(series, t0 + 3_600_000);
    expect(res.rainOnSnowRisk).toBeUndefined();
  });

  it('classifies snow presence honestly (confirmed / absent / high-peak / unknown)', () => {
    expect(assessSnowPresence({ snowDepthM: undefined }).status).toBe('unknown');
    expect(assessSnowPresence({ snowDepthM: 0.12 }).status).toBe('confirmed');
    expect(assessSnowPresence({ snowDepthM: 0.01, snowfall24hCm: 3 }).status).toBe('confirmed');

    const dryCoast = assessSnowPresence({ snowDepthM: 0, snowfall24hCm: 0, modelElevationM: 120 });
    expect(dryCoast.status).toBe('absent');
    expect(dryCoast.possibleHighAltitudeSnow).toBe(false);

    const valleyPeak = assessSnowPresence({
      snowDepthM: 0,
      snowfall24hCm: 0,
      modelElevationM: 1100,
      freezingLevelHeightM: 2100,
      routeMaxElevationM: 2200,
    });
    expect(valleyPeak.status).toBe('absent');
    expect(valleyPeak.possibleHighAltitudeSnow).toBe(true);
  });
});
