import { describe, expect, it } from 'vitest';
import {
  buildExternalDirectionsUrl,
  evaluateGpxTrackProgress,
  isCircularTrack,
  type ActiveGpxTrack,
} from '../gpxTrackFollower';

// Track lineal ~1.1 km hacia el norte (41.80 -> 41.81)
const LINEAR_POINTS = Array.from({ length: 12 }, (_, i) => ({
  lat: 41.8 + i * 0.001,
  lon: 2.3,
  ele: 500 + i * 20,
}));

// Track circular (~1.2 km, inicio == fin)
const CIRCULAR_POINTS = [
  { lat: 41.800, lon: 2.300, ele: 500 },
  { lat: 41.803, lon: 2.300, ele: 550 },
  { lat: 41.803, lon: 2.304, ele: 620 },
  { lat: 41.800, lon: 2.304, ele: 580 },
  { lat: 41.799, lon: 2.302, ele: 520 },
  { lat: 41.800, lon: 2.300, ele: 500 },
];

describe('gpxTrackFollower', () => {
  it('calcula progreso, desvío y dirección correctamente sobre un track lineal', () => {
    const track: ActiveGpxTrack = {
      id: 't1',
      name: 'Test lineal',
      points: LINEAR_POINTS,
      totalDistanceKm: 1.22,
      elevationGainM: 220,
      reversed: false,
      anchorProgressM: 0,
    };

    const res = evaluateGpxTrackProgress(track, 41.805, 2.3);
    expect(res).not.toBeNull();
    expect(res!.offTrack).toBe(false);
    expect(res!.progressPercent).toBeGreaterThan(40);
    expect(res!.progressPercent).toBeLessThan(55);
    expect(res!.bearingToGuideDeg).toBeLessThan(15); // apuntando al Norte (~0°)
    expect(res!.farFromStart).toBe(true); // ~556 m del inicio
  });

  it('detecta desvío fuera del track (> 50 m)', () => {
    const track: ActiveGpxTrack = {
      id: 't2',
      name: 'Test desvío',
      points: LINEAR_POINTS,
      totalDistanceKm: 1.22,
      elevationGainM: 220,
      reversed: false,
    };
    const res = evaluateGpxTrackProgress(track, 41.805, 2.302); // ~166 m al este
    expect(res!.offTrack).toBe(true);
    expect(res!.distanceToTrackM).toBeGreaterThan(100);
    expect(res!.bearingToGuideDeg).toBeGreaterThan(250);
    expect(res!.bearingToGuideDeg).toBeLessThan(290); // apuntando al Oeste hacia la ruta
  });

  it('reconoce rutas circulares y auto-detecta sentido inverso tras > 50 m atrás', () => {
    expect(isCircularTrack(LINEAR_POINTS)).toBe(false);
    expect(isCircularTrack(CIRCULAR_POINTS)).toBe(true);

    const track: ActiveGpxTrack = {
      id: 't3',
      name: 'Circular',
      points: CIRCULAR_POINTS,
      totalDistanceKm: 1.4,
      elevationGainM: 120,
      reversed: false,
      anchorProgressM: 330,
    };
    const movedBack = evaluateGpxTrackProgress(track, 41.8015, 2.3);
    expect(movedBack!.shouldAutoReverse).toBe(true);
  });

  it('invierte el perfil de elevación cuando reversed = true', () => {
    const fwd = evaluateGpxTrackProgress(
      { id: 't4', name: 'Perfil', points: LINEAR_POINTS, totalDistanceKm: 1.22, elevationGainM: 220, reversed: false },
      41.8,
      2.3,
    );
    const rev = evaluateGpxTrackProgress(
      { id: 't4', name: 'Perfil', points: LINEAR_POINTS, totalDistanceKm: 1.22, elevationGainM: 220, reversed: true },
      41.811,
      2.3,
    );
    expect(fwd!.profileSampled[0]).toBeLessThan(fwd!.profileSampled[fwd!.profileSampled.length - 1]);
    expect(rev!.profileSampled[0]).toBeGreaterThan(rev!.profileSampled[rev!.profileSampled.length - 1]);
  });

  it('genera URL de direcciones nativa según plataforma (Apple Maps en iOS, Google Maps en Android)', () => {
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'ios')).toContain('maps.apple.com');
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'android')).toContain('google.com/maps/dir');
  });
});
