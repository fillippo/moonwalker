import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SIMPLIFIED_HOME_CARDS,
  getSelectedLocation,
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
});
