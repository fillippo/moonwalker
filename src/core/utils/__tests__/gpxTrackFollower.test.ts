import { describe, expect, it } from 'vitest';
import {
  buildExternalDirectionsUrl,
  buildRadar2DGeometry,
  computeTrackCenter,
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
    expect(res!.routePhase).toBe('on_track');
    expect(res!.progressPercent).toBeGreaterThan(40);
    expect(res!.progressPercent).toBeLessThan(55);
    expect(res!.bearingToGuideDeg).toBeLessThan(15); // apuntando al Norte (~0°)
    // Una vez unido al track (< 50 m), NO debe pedir «abrir en Maps hacia el inicio»
    expect(res!.hasJoinedTrack).toBe(true);
    expect(res!.farFromStart).toBe(false);
    expect(res!.suggestReverse).toBe(false);
  });

  it('orienta hacia el inicio real cuando aún no te has unido y estás lejos del track', () => {
    const res = evaluateGpxTrackProgress(
      {
        id: 'far1',
        name: 'U lejana',
        points: U_LOOP_POINTS,
        totalDistanceKm: 1.3,
        elevationGainM: 40,
        reversed: false,
      },
      41.8720,
      2.2846, // ~620 m al sur del inicio real
    );
    expect(res!.routePhase).toBe('approaching_start');
    expect(res!.farFromStart).toBe(true);
    expect(res!.bearingToGuideDeg).toBeLessThan(15); // apunta al Norte hacia startPoint
  });

  it('mantiene persistente la sugerencia near_end en lecturas sucesivas y la pausa en modo Regresar', () => {
    let track: ActiveGpxTrack = {
      id: 'ne1',
      name: 'U final',
      points: U_LOOP_POINTS,
      totalDistanceKm: 1.3,
      elevationGainM: 40,
      reversed: false,
    };
    const f1 = evaluateGpxTrackProgress(track, 41.87635, 2.28315, { gpsAccuracyM: 8 });
    expect(f1!.suggestReverse).toBe(true);
    expect(f1!.suggestReverseReason).toBe('near_end');

    // Simular 2.º fix con lastProgressM, hasJoinedTrack y startedNearEnd ya guardados → debe SEGUIR visible
    track = {
      ...track,
      hasJoinedTrack: f1!.nextHasJoinedTrack,
      startedNearEnd: f1!.nextStartedNearEnd,
      lastProgressM: f1!.nextLastProgressM,
      reverseEvidenceM: f1!.nextReverseEvidenceM,
      reverseEvidenceCount: f1!.nextReverseEvidenceCount,
    };
    const f2 = evaluateGpxTrackProgress(track, 41.87638, 2.28318, { gpsAccuracyM: 8 });
    expect(f2!.suggestReverse).toBe(true);
    expect(f2!.suggestReverseReason).toBe('near_end');

    // Al activar «Regresar», se pausa cualquier sugerencia inversa
    const ret = evaluateGpxTrackProgress(track, 41.87638, 2.28318, {
      gpsAccuracyM: 8,
      returningHome: true,
    });
    expect(ret!.routePhase).toBe('returning_home');
    expect(ret!.suggestReverse).toBe(false);
  });

  it('no marca hasJoinedTrack ni near_end con GPS muy impreciso (> 45 m)', () => {
    const res = evaluateGpxTrackProgress(
      {
        id: 'noisy',
        name: 'Ruido GPS',
        points: U_LOOP_POINTS,
        totalDistanceKm: 1.3,
        elevationGainM: 40,
        reversed: false,
      },
      41.87635,
      2.28315,
      { gpsAccuracyM: 72 },
    );
    expect(res!.hasJoinedTrack).toBe(false);
    expect(res!.suggestReverse).toBe(false);
  });

  it('detecta meta cercana al final de la ruta tras haberse unido', () => {
    const res = evaluateGpxTrackProgress(
      {
        id: 'fin1',
        name: 'Meta',
        points: LINEAR_POINTS,
        totalDistanceKm: 1.22,
        elevationGainM: 220,
        reversed: false,
        hasJoinedTrack: true,
        startedNearEnd: false,
        lastProgressM: 1120,
      },
      41.8106,
      2.3,
    );
    expect(res!.routePhase).toBe('near_finish');
    expect(res!.suggestReverse).toBe(false);
  });

  it('detecta desvío fuera del track (> 50 m) cuando ya estabas en ruta', () => {
    const track: ActiveGpxTrack = {
      id: 't2',
      name: 'Test desvío',
      points: LINEAR_POINTS,
      totalDistanceKm: 1.22,
      elevationGainM: 220,
      reversed: false,
      hasJoinedTrack: true,
    };
    const res = evaluateGpxTrackProgress(track, 41.805, 2.302); // ~166 m al este
    expect(res!.offTrack).toBe(true);
    expect(res!.routePhase).toBe('off_track');
    expect(res!.farFromStart).toBe(false);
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

  it('proyecta la ruta 2D con peligros reales, bosque y vista previa sin GPS', () => {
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
      hazards: [
        {
          id: 'cliff-1',
          kind: 'cliff',
          points: [
            [41.8045, 2.3005],
            [41.8052, 2.3008],
          ],
        },
        {
          id: 'far-road',
          kind: 'road',
          points: [
            [42.0, 2.5],
            [42.01, 2.51],
          ],
        },
      ],
      activeHazardIds: ['cliff-1'],
      canopyPoints: [
        { lat: 41.8043, lon: 2.3002, isForest: true },
        { lat: 41.8043, lon: 2.3003, isForest: false },
      ],
    });
    expect(geom.walkedPoints.length).toBeGreaterThan(0);
    expect(geom.aheadPoints.length).toBeGreaterThan(0);
    expect(geom.breadcrumbPoints.length).toBeGreaterThan(0);
    expect(geom.hazardLines).toHaveLength(1);
    expect(geom.hazardLines[0].isActive).toBe(true);
    expect(geom.forestDots).toHaveLength(1);
    expect(geom.hasHazardsInView).toBe(true);
    expect(geom.hasForestInView).toBe(true);
    expect(geom.startMarker).not.toBeNull();
    expect(geom.endMarker).not.toBeNull();
    expect(geom.effectiveRadiusM).toBe(600);

    const center = computeTrackCenter(LINEAR_POINTS);
    expect(center.lat).toBeCloseTo(41.8055, 3);
    expect(center.lon).toBeCloseTo(2.3, 3);
  });

  it('detecta giros bruscos próximos (>= 70°) en los siguientes 20–75 m', () => {
    const cornerTrack = [
      { lat: 41.8000, lon: 2.3000, ele: 500 },
      { lat: 41.8004, lon: 2.3000, ele: 505 }, // ~44 m al norte
      { lat: 41.8004, lon: 2.3008, ele: 508 }, // giro cerrado 90° a la derecha
    ];
    const res = evaluateGpxTrackProgress(
      {
        id: 'turn1',
        name: 'Esquina',
        points: cornerTrack,
        totalDistanceKm: 0.11,
        elevationGainM: 8,
        reversed: false,
      },
      41.80005,
      2.3000,
    );
    expect(res!.upcomingTurn).not.toBeNull();
    expect(res!.upcomingTurn!.direction).toBe('right');
    expect(res!.upcomingTurn!.angleDeg).toBeGreaterThanOrEqual(70);
  });

  it('proyecta migas propias, peligros reales y bosque en 2D incluso SIN .gpx cargado', () => {
    const geom = buildRadar2DGeometry({
      points: [],
      reversed: false,
      progressM: 0,
      userLat: 41.804,
      userLon: 2.3,
      headingDeg: 0,
      zoom: 250,
      breadcrumbs: [
        { lat: 41.8025, lon: 2.3 },
        { lat: 41.8035, lon: 2.3 },
        { lat: 41.804, lon: 2.3 },
      ],
      hazards: [
        {
          id: 'road-free',
          kind: 'road',
          points: [
            [41.8044, 2.299],
            [41.8044, 2.301],
          ],
        },
      ],
      canopyPoints: [{ lat: 41.8042, lon: 2.3003, isForest: true }],
    });
    expect(geom.walkedPoints).toBe('');
    expect(geom.aheadPoints).toBe('');
    expect(geom.breadcrumbPoints.length).toBeGreaterThan(0);
    expect(geom.startMarker).not.toBeNull();
    expect(geom.endMarker).toBeNull();
    expect(geom.hazardLines).toHaveLength(1);
    expect(geom.forestDots).toHaveLength(1);
    expect(geom.hasHazardsInView).toBe(true);
    expect(geom.hasForestInView).toBe(true);
  });

  it('genera URL de direcciones nativa según plataforma (Apple Maps en iOS, Google Maps en Android)', () => {
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'ios')).toContain('maps.apple.com');
    expect(buildExternalDirectionsUrl(41.8, 2.3, 'android')).toContain('google.com/maps/dir');
  });
});
