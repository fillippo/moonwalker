import { describe, expect, it } from 'vitest';
import {
  buildExternalDirectionsUrl,
  buildRadar2DGeometry,
  evaluateGpxTrackProgress,
  isCircularTrack,
  type ActiveGpxTrack,
} from '../gpxTrackFollower';

// Track lineal ~1.22 km hacia el norte (41.80 -> 41.811)
const LINEAR_POINTS = Array.from({ length: 12 }, (_, i) => ({
  lat: 41.8 + i * 0.001,
  lon: 2.3,
  ele: 500 + i * 20,
}));

// Track en U (inicio y fin separados ~185 m, como Passejada nocturna)
const U_LOOP_POINTS = [
  { lat: 41.8776, lon: 2.2846, ele: 600 },
  { lat: 41.8795, lon: 2.2846, ele: 605 },
  { lat: 41.8820, lon: 2.2846, ele: 620 },
  { lat: 41.8820, lon: 2.2880, ele: 640 },
  { lat: 41.8790, lon: 2.2880, ele: 615 },
  { lat: 41.8770, lon: 2.2862, ele: 602 },
  { lat: 41.8763, lon: 2.2831, ele: 598 },
];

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
  it('calcula progreso por segmento, desvío y dirección correctamente sobre un track lineal', () => {
    const track: ActiveGpxTrack = {
      id: 't1',
      name: 'Test lineal',
      points: LINEAR_POINTS,
      totalDistanceKm: 1.22,
      elevationGainM: 220,
      reversed: false,
    };

    const res = evaluateGpxTrackProgress(track, 41.805, 2.3);
    expect(res).not.toBeNull();
    expect(res!.offTrack).toBe(false);
    expect(res!.progressPercent).toBeGreaterThan(40);
    expect(res!.progressPercent).toBeLessThan(55);
    expect(res!.bearingToGuideDeg).toBeLessThan(15); // apuntando al Norte (~0°)
    expect(res!.farFromStart).toBe(true); // ~556 m del inicio
    expect(res!.suggestReverse).toBe(false);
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

  it('no dispara sentido inverso en un arranque normal cerca del inicio de una ruta en U', () => {
    let track: ActiveGpxTrack = {
      id: 'u1',
      name: 'Passejada U',
      points: U_LOOP_POINTS,
      totalDistanceKm: 1.3,
      elevationGainM: 40,
      reversed: false,
    };

    // Avanza ligeramente desde el inicio
    const f1 = evaluateGpxTrackProgress(track, 41.8777, 2.2846);
    expect(f1!.suggestReverse).toBe(false);
    track = {
      ...track,
      lastProgressM: f1!.nextLastProgressM,
      reverseEvidenceM: f1!.nextReverseEvidenceM,
      reverseEvidenceCount: f1!.nextReverseEvidenceCount,
    };

    const f2 = evaluateGpxTrackProgress(track, 41.8790, 2.2846);
    expect(f2!.suggestReverse).toBe(false);
    expect(f2!.progressPercent).toBeLessThan(25);
  });

  it('sugiere sentido inverso al empezar claramente cerca del final o retroceder ≥ 80 m en ≥ 2 lecturas', () => {
    expect(isCircularTrack(LINEAR_POINTS)).toBe(false);
    expect(isCircularTrack(CIRCULAR_POINTS)).toBe(true);

    // Caso 1: inicio claramente más cerca del final
    const nearEnd = evaluateGpxTrackProgress(
      {
        id: 'u2',
        name: 'U',
        points: U_LOOP_POINTS,
        totalDistanceKm: 1.3,
        elevationGainM: 40,
        reversed: false,
      },
      41.87635,
      2.28315,
    );
    expect(nearEnd!.suggestReverse).toBe(true);
    expect(nearEnd!.suggestReverseReason).toBe('near_end');

    // Caso 2: retroceso sostenido en ≥ 2 fixes consecutivos sumando ≥ 80 m netos
    let track: ActiveGpxTrack = {
      id: 't3',
      name: 'Lineal retroceso',
      points: LINEAR_POINTS,
      totalDistanceKm: 1.22,
      elevationGainM: 220,
      reversed: false,
      lastProgressM: 556,
    };
    // Solo 1 fix atrás de 50 m → NO sugiere todavía
    const step1 = evaluateGpxTrackProgress(track, 41.80455, 2.3);
    expect(step1!.suggestReverse).toBe(false);
    track = {
      ...track,
      lastProgressM: step1!.nextLastProgressM,
      reverseEvidenceM: step1!.nextReverseEvidenceM,
      reverseEvidenceCount: step1!.nextReverseEvidenceCount,
    };
    // Segundo fix atrás acumula >= 80 m netos → SÍ sugiere
    const step2 = evaluateGpxTrackProgress(track, 41.8041, 2.3);
    expect(step2!.suggestReverse).toBe(true);
    expect(step2!.suggestReverseReason).toBe('moving_backward');
  });

  it('usa ventana de continuidad para no saltar al tramo opuesto de una U', () => {
    const narrowU = [
      { lat: 41.8000, lon: 2.3000, ele: 500 },
      { lat: 41.8020, lon: 2.3000, ele: 520 },
      { lat: 41.8020, lon: 2.3005, ele: 525 }, // ~41 m entre brazos de la U
      { lat: 41.8000, lon: 2.3005, ele: 500 },
    ];
    const evalU = evaluateGpxTrackProgress(
      {
        id: 'nu',
        name: 'U estrecha',
        points: narrowU,
        totalDistanceKm: 0.49,
        elevationGainM: 25,
        reversed: false,
        lastProgressM: 110, // primer brazo (subida)
      },
      41.8010,
      2.3004, // ligeramente más cerca del brazo de bajada (~8 m vs ~33 m)
    );
    expect(evalU!.progressPercent).toBeLessThan(40); // se mantiene en el brazo de subida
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

  it('proyecta la ruta 2D dividiendo tramo recorrido y tramo por delante', () => {
    const geom = buildRadar2DGeometry({
      points: LINEAR_POINTS,
      reversed: false,
      progressM: 450,
      userLat: 41.804,
      userLon: 2.3,
      headingDeg: 0,
      zoom: 600,
      breadcrumbs: [
        { lat: 41.800, lon: 2.3 },
        { lat: 41.804, lon: 2.3 },
      ],
    });
    expect(geom.walkedPoints.length).toBeGreaterThan(0);
    expect(geom.aheadPoints.length).toBeGreaterThan(0);
    expect(geom.breadcrumbPoints.length).toBeGreaterThan(0);
    expect(geom.startMarker).not.toBeNull();
    expect(geom.endMarker).not.toBeNull();
    expect(geom.effectiveRadiusM).toBe(600);
  });

  it('genera URL de direcciones nativa según plataforma (Apple Maps en iOS, Google Maps en Android)', () => {
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'ios')).toContain('maps.apple.com');
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'android')).toContain('google.com/maps/dir');
  });
});
