import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildPortableNativeBackupJson,
  DEFAULT_SIMPLIFIED_HOME_CARDS,
  getSelectedLocation,
  parsePortableNativeBackupJson,
  useMoonWalkerStore,
} from '@/core/state/useMoonWalkerStore';
import type { SavedLocation } from '@/domain/models';

const HOME: SavedLocation = {
  id: 'loc-home',
  name: 'Barcelona',
  region: 'Catalunya',
  latitude: 41.3874,
  longitude: 2.1686,
};

const SECOND: SavedLocation = {
  id: 'loc-second',
  name: 'Puigcerdà',
  region: 'Catalunya',
  latitude: 42.4319,
  longitude: 1.928,
};

const AUTO_TEMP: SavedLocation = {
  id: 'mw-current-auto',
  name: 'Tromsø',
  region: 'Norway',
  latitude: 69.6492,
  longitude: 18.9553,
};

const ROUTE_TEMP: SavedLocation = {
  id: 'mw-route-temp',
  name: 'Vall de Núria',
  region: 'Catalunya',
  latitude: 42.397,
  longitude: 2.153,
};

describe('useMoonWalkerStore ephemeralCurrentLocation', () => {
  beforeEach(() => {
    useMoonWalkerStore.setState({
      savedLocations: [HOME, SECOND],
      selectedLocationId: HOME.id,
      ephemeralCurrentLocation: null,
      ephemeralRouteLocation: null,
      linkedRoute: null,
    });
  });

  it('uses ephemeralCurrentLocation without modifying savedLocations (does not consume Free slots)', () => {
    const st = useMoonWalkerStore.getState();
    st.setEphemeralCurrentLocation(AUTO_TEMP);

    const next = useMoonWalkerStore.getState();
    expect(next.savedLocations).toHaveLength(2);
    expect(getSelectedLocation(next).id).toBe('mw-current-auto');
  });

  it('prioritizes ephemeralRouteLocation over ephemeralCurrentLocation and restores current on clearLinkedRoute', () => {
    const st = useMoonWalkerStore.getState();
    st.setEphemeralCurrentLocation(AUTO_TEMP);
    st.setEphemeralRouteLocation(ROUTE_TEMP);

    expect(getSelectedLocation(useMoonWalkerStore.getState()).id).toBe('mw-route-temp');

    useMoonWalkerStore.getState().clearLinkedRoute();
    expect(getSelectedLocation(useMoonWalkerStore.getState()).id).toBe('mw-current-auto');
  });

  it('clears ephemeralCurrentLocation and followCurrentLocation when user manually selects a saved location', () => {
    const st = useMoonWalkerStore.getState();
    st.setEphemeralCurrentLocation(AUTO_TEMP);
    expect(useMoonWalkerStore.getState().followCurrentLocation).toBe(true);

    st.selectLocation(SECOND.id);

    const next = useMoonWalkerStore.getState();
    expect(next.ephemeralCurrentLocation).toBeNull();
    expect(next.followCurrentLocation).toBe(false);
    expect(getSelectedLocation(next).id).toBe(SECOND.id);
  });

  it('defaults to full Simple Mode on fresh installs and preserves nightActivityId when toggling modes', () => {
    expect(DEFAULT_SIMPLIFIED_HOME_CARDS).toEqual({
      simulator: true,
      optimal: true,
      compassWeather: true,
      metricsGrid: true,
    });

    const st = useMoonWalkerStore.getState();
    st.updateSettings({ nightActivityId: 'ski_touring' });
    st.setAllHomeCardsSimplified(true);
    expect(useMoonWalkerStore.getState().settings.nightActivityId).toBe('ski_touring');
    expect(useMoonWalkerStore.getState().settings.simplifiedHomeCards.optimal).toBe(true);

    st.setAllHomeCardsSimplified(false);
    expect(useMoonWalkerStore.getState().settings.nightActivityId).toBe('ski_touring');
    expect(useMoonWalkerStore.getState().settings.simplifiedHomeCards.optimal).toBe(false);
  });

  it('backs up only portable preferences and strips legal/device/OLED state on restore', () => {
    const base = useMoonWalkerStore.getState();
    const slice = {
      onboardingCompleted: true,
      savedLocations: [HOME, SECOND],
      selectedLocationId: SECOND.id,
      plannedDurationMinutes: 180,
      settings: {
        ...base.settings,
        language: 'ca' as const,
        nightActivityId: 'marine_night' as const,
        temperatureUnit: 'F' as const,
        safetyDisclaimerAcceptedVersion: '2026-12',
        safetyDisclaimerAcceptedAtUtcMs: 123456,
        activityRadarDisclaimerAcceptedAtUtcMs: 789012,
        nightVisionMode: true,
        autoNightVisionAtDusk: true,
        persistentStatusBarEnabled: true,
        wristTorchGestureEnabled: true,
      },
    };

    const json = buildPortableNativeBackupJson(slice);
    expect(json).not.toContain('safetyDisclaimerAcceptedVersion');
    expect(json).not.toContain('nightVisionMode');
    expect(json).not.toContain('persistentStatusBarEnabled');
    expect(json).not.toContain('wristTorchGestureEnabled');

    const restored = parsePortableNativeBackupJson(json, {
      onboardingCompleted: false,
      savedLocations: [HOME],
      selectedLocationId: HOME.id,
      plannedDurationMinutes: 120,
      settings: {
        ...base.settings,
        language: 'es',
        nightActivityId: 'hiking',
        temperatureUnit: 'C',
        safetyDisclaimerAcceptedVersion: null,
        safetyDisclaimerAcceptedAtUtcMs: null,
        activityRadarDisclaimerAcceptedAtUtcMs: null,
        nightVisionMode: false,
        autoNightVisionAtDusk: false,
        persistentStatusBarEnabled: false,
        wristTorchGestureEnabled: false,
      },
    });
    expect(restored).not.toBeNull();
    expect(restored?.onboardingCompleted).toBe(true);
    expect(restored?.selectedLocationId).toBe(SECOND.id);
    expect(restored?.plannedDurationMinutes).toBe(180);
    expect(restored?.settings.language).toBe('ca');
    expect(restored?.settings.nightActivityId).toBe('marine_night');
    expect(restored?.settings.temperatureUnit).toBe('F');
    expect(restored?.settings.welcomeTourCompleted).toBe(true);
    expect(restored?.settings.safetyDisclaimerAcceptedVersion).toBeNull();
    expect(restored?.settings.nightVisionMode).toBe(false);
    expect(restored?.settings.persistentStatusBarEnabled).toBe(false);

    // Even a legacy full-state JSON must have legal/OLED/device fields stripped on restore
    const legacyRestored = parsePortableNativeBackupJson(JSON.stringify(slice), {
      onboardingCompleted: false,
      savedLocations: [HOME],
      selectedLocationId: HOME.id,
      plannedDurationMinutes: 120,
      settings: {
        ...base.settings,
        safetyDisclaimerAcceptedVersion: null,
        safetyDisclaimerAcceptedAtUtcMs: null,
        activityRadarDisclaimerAcceptedAtUtcMs: null,
        nightVisionMode: false,
        autoNightVisionAtDusk: false,
        persistentStatusBarEnabled: false,
        wristTorchGestureEnabled: false,
      },
    });
    expect(legacyRestored?.settings.safetyDisclaimerAcceptedVersion).toBeNull();
    expect(legacyRestored?.settings.nightVisionMode).toBe(false);

    expect(
      parsePortableNativeBackupJson(JSON.stringify({ ...slice, onboardingCompleted: false }), {
        onboardingCompleted: false,
        savedLocations: [HOME],
        selectedLocationId: HOME.id,
        plannedDurationMinutes: 120,
        settings: base.settings,
      }),
    ).toBeNull();
    expect(
      parsePortableNativeBackupJson('{invalid', {
        onboardingCompleted: false,
        savedLocations: [HOME],
        selectedLocationId: HOME.id,
        plannedDurationMinutes: 120,
        settings: base.settings,
      }),
    ).toBeNull();
  });
});
