import { describe, expect, it } from 'vitest';
import {
  evaluateNorthHorizonForestBlock,
  evaluateOverflowWaterRisk,
  sampleCorridorCenters,
} from '@/core/utils/activityRadarEngine';
import { shouldTriggerLowBatteryAutosave } from '@/core/utils/batteryMonitor';

describe('Phase 2 night safety helpers', () => {
  it('samples spaced corridor centers up to maxBubbles for long GPX tracks', () => {
    // ~10 km north along longitude 2.2
    const coords = Array.from({ length: 11 }, (_, i) => [41.8 + i * 0.009, 2.2] as const);
    const centers = sampleCorridorCenters(coords, 3500, 4);
    expect(centers.length).toBeGreaterThanOrEqual(3);
    expect(centers.length).toBeLessThanOrEqual(4);
    expect(centers[0]).toEqual(coords[0]);
  });

  it('detects overflow/water-under-ice risk only between -1°C and +1.5°C near water', () => {
    const hazards = [
      {
        id: 'w1',
        kind: 'water' as const,
        points: [
          [41.8005, 2.2000],
          [41.8005, 2.2020],
        ] as const,
      },
    ];
    const gps = { lat: 41.8, lon: 2.2 }; // ~55 m south of water
    expect(evaluateOverflowWaterRisk({ gps, hazards, tempC: 0.2 })?.distanceM).toBeLessThan(80);
    expect(evaluateOverflowWaterRisk({ gps, hazards, tempC: 8.0 })).toBeNull();
    expect(evaluateOverflowWaterRisk({ gps, hazards, tempC: -6.0 })).toBeNull();
  });

  it('detects dense forest blocking the northern horizon for aurora viewing', () => {
    const gps = { lat: 41.8, lon: 2.2 };
    const northTree = [{ lat: 41.8012, lon: 2.2, isForest: true }]; // ~133 m N
    const southTree = [{ lat: 41.7988, lon: 2.2, isForest: true }]; // ~133 m S
    expect(evaluateNorthHorizonForestBlock(gps, northTree)?.distanceM).toBeGreaterThan(100);
    expect(evaluateNorthHorizonForestBlock(gps, southTree)).toBeNull();
  });

  it('triggers low battery autosave once when <= 20% and discharging', () => {
    expect(shouldTriggerLowBatteryAutosave(18, false, false, 10)).toBe(true);
    expect(shouldTriggerLowBatteryAutosave(18, true, false, 10)).toBe(false);
    expect(shouldTriggerLowBatteryAutosave(18, false, true, 10)).toBe(false);
    expect(shouldTriggerLowBatteryAutosave(18, false, false, 1)).toBe(false);
    expect(shouldTriggerLowBatteryAutosave(45, false, false, 10)).toBe(false);
  });
});
