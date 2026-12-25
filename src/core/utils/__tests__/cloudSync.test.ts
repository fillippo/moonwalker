import { describe, expect, it } from 'vitest';
import {
  extractSyncPayload,
  formatSyncCode,
  generateSyncCode,
  isValidSyncCode,
  maskSyncCode,
  mergeSyncPayloads,
} from '@/core/utils/cloudSync';
import { DEFAULT_CELESTIAL_PREFS } from '@/core/utils/celestialEvents';
import {
  DEFAULT_COLLAPSED_HOME_BLOCKS,
  DEFAULT_SIMPLIFIED_HOME_CARDS,
  type ExtendedUserSettings,
} from '@/core/state/useMoonWalkerStore';

const makeSettings = (overrides?: Partial<ExtendedUserSettings>): ExtendedUserSettings => ({
  temperatureUnit: 'C',
  windUnit: 'kmh',
  twilightThresholdDeg: -12,
  notificationScoreThreshold: 80,
  notificationsEnabled: false,
  nightVisionMode: true, // NO debe sincronizarse
  autoNightVisionAtDusk: false,
  language: 'es',
  terrainMode: 'flat',
  celestialEvents: DEFAULT_CELESTIAL_PREFS,
  ephemerisNotificationsEnabled: true,
  persistentStatusBarEnabled: false,
  wristTorchGestureEnabled: false,
  wristTorchOnlyDuringActivity: false,
  wristTorchBrightnessPercent: 80,
  forecastViewMode: '7d',
  welcomeTourCompleted: true,
  collapsedHomeBlocks: DEFAULT_COLLAPSED_HOME_BLOCKS,
  simplifiedHomeCards: DEFAULT_SIMPLIFIED_HOME_CARDS,
  safetyDisclaimerAcceptedVersion: '2026-12-01', // NO debe sincronizarse
  safetyDisclaimerAcceptedAtUtcMs: 1234,
  activitySupportRadarEnabled: true,
  activityForestAlertsEnabled: false,
  activityPreferredMode: 'ask',
  activityRadarDisclaimerAcceptedAtUtcMs: null,
  gpxBacktrackCleanupMeters: 150,
  nightActivityId: 'hiking',
  snowCoverEnabled: false,
  ...overrides,
});

describe('cloudSync', () => {
  it('generates, formats, validates and masks MW sync codes', () => {
    const code = generateSyncCode();
    expect(code).toMatch(/^MW-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    expect(isValidSyncCode(code)).toBe(true);
    expect(isValidSyncCode(code.toLowerCase().replace(/-/g, ' '))).toBe(true);
    expect(formatSyncCode(code.toLowerCase().replace(/-/g, ''))).toBe(code);
    expect(isValidSyncCode('MW-1234')).toBe(false);
    expect(maskSyncCode(code)).toMatch(/^MW-••••-••••-[A-HJ-NP-Z2-9]{4}$/);
  });

  it('excludes device-local fields from sync payload', () => {
    const payload = extractSyncPayload({
      savedLocations: [{ id: 'a', name: 'Taradell', region: 'ES', latitude: 41.87, longitude: 2.29 }],
      selectedLocationId: 'a',
      plannedDurationMinutes: 120,
      settings: makeSettings(),
    });
    expect(payload.settings).not.toHaveProperty('nightVisionMode');
    expect(payload.settings).not.toHaveProperty('safetyDisclaimerAcceptedVersion');
    expect(payload.settings).not.toHaveProperty('welcomeTourCompleted');
    expect(payload.settings.activitySupportRadarEnabled).toBe(true);
    expect(payload.settings.gpxBacktrackCleanupMeters).toBe(150);
  });

  it('merges saved locations from both devices without losing additions', () => {
    const local = extractSyncPayload({
      savedLocations: [
        { id: 'loc1', name: 'Taradell', region: 'ES', latitude: 41.87, longitude: 2.29 },
        { id: 'loc2', name: 'Montseny', region: 'ES', latitude: 41.78, longitude: 2.42 },
      ],
      selectedLocationId: 'loc2',
      plannedDurationMinutes: 180,
      settings: makeSettings({ temperatureUnit: 'C' }),
    });
    const remote = extractSyncPayload({
      savedLocations: [
        { id: 'loc1', name: 'Taradell', region: 'ES', latitude: 41.87, longitude: 2.29 },
        { id: 'loc3', name: 'Tromsø', region: 'NO', latitude: 69.65, longitude: 18.96 },
      ],
      selectedLocationId: 'loc3',
      plannedDurationMinutes: 240,
      settings: makeSettings({ temperatureUnit: 'F' }),
    });

    const res = mergeSyncPayloads(local, remote, 1000, 2000);
    expect(res.merged.savedLocations.map((l) => l.name)).toEqual(['Taradell', 'Tromsø', 'Montseny']);
    expect(res.merged.settings.temperatureUnit).toBe('F');
    expect(res.merged.plannedDurationMinutes).toBe(240);
    expect(res.hasLocalAdditions).toBe(true);
  });
});
