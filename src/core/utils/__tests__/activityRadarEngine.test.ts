import { describe, expect, it } from 'vitest';
import { V21_STRINGS } from '@/core/i18n/v21Strings';
import { useActivitySessionStore } from '@/core/state/useActivitySessionStore';
import {
  computeBreadcrumbsLengthM,
  computeDynamicTriggerDistance,
  computeDynamicWedgeSpanDeg,
  evaluateActivityRadar,
  type HazardFeature,
} from '@/core/utils/activityRadarEngine';

describe('Activity Radar Engine & Breadcrumbs (v1.2.0)', () => {
  it('calcula umbral dinámico (20 m + error GPS) y anchura angular proporcional al margen de error', () => {
    expect(computeDynamicTriggerDistance(20, 5)).toBe(25);
    expect(computeDynamicTriggerDistance(20, 25)).toBe(45);
    expect(computeDynamicTriggerDistance(60, 20)).toBe(80);

    const narrow = computeDynamicWedgeSpanDeg(5, 35);
    const wide = computeDynamicWedgeSpanDeg(25, 45);
    expect(wide).toBeGreaterThan(narrow);
    expect(narrow).toBeGreaterThanOrEqual(26);
    expect(wide).toBeLessThanOrEqual(86);
  });

  it('filtra alertas falsas si el error GPS supera 60 m (gpsWeak = true)', () => {
    const cliff: HazardFeature = {
      id: 'w1',
      kind: 'cliff',
      points: [[41.8702, 2.2800]],
    };
    const ev = evaluateActivityRadar({
      gps: { lat: 41.8700, lon: 2.2800, accuracyM: 85, bearingDeg: 0, speedMs: 1, tsUtcMs: 1000 },
      hazards: [cliff],
      canopyPoints: [],
      breadcrumbs: [],
      returningHome: false,
      radarEnabled: true,
      forestAlertsEnabled: true,
    });
    expect(ev.gpsWeak).toBe(true);
    expect(ev.primaryAlert).toBeNull();
  });

  it('prioriza BARRANCO/CORTADO sobre bosque, y respeta el sub-interruptor independiente de bosque manteniendo la sombra informativa en pantalla', () => {
    const cliffAt32m: HazardFeature = {
      id: 'w_cliff',
      kind: 'cliff',
      points: [[41.8700, 2.28038]], // ~32 m al Este
    };
    const canopyAt40m = [
      { lat: 41.87036, lon: 2.2800, isForest: true },
      { lat: 41.8708, lon: 2.2800, isForest: true },
    ];

    // Con error GPS 20 m -> umbral físico = 40 m -> detecta cortado (~32 m) + bosque secundario
    const withBoth = evaluateActivityRadar({
      gps: { lat: 41.8700, lon: 2.2800, accuracyM: 20, bearingDeg: 0, speedMs: 1, tsUtcMs: 1000 },
      hazards: [cliffAt32m],
      canopyPoints: canopyAt40m,
      breadcrumbs: [],
      returningHome: false,
      radarEnabled: true,
      forestAlertsEnabled: true,
    });
    expect(withBoth.primaryAlert?.kind).toBe('cliff');
    expect(withBoth.primaryAlert?.severity).toBe('danger');
    expect(withBoth.secondaryAlerts.some((a) => a.kind === 'forest')).toBe(true);
    expect(withBoth.canopyInfo.inOrNearForest).toBe(true);
    expect(withBoth.canopyInfo.estimatedShadowMeters).toBeGreaterThan(0);

    // Con sub-interruptor de bosque APAGADO y sin cortado -> NO dispara alerta de bosque, pero SÍ informa de sombra en pantalla
    const silentForest = evaluateActivityRadar({
      gps: { lat: 41.8700, lon: 2.2800, accuracyM: 12, bearingDeg: 0, speedMs: 1, tsUtcMs: 1000 },
      hazards: [],
      canopyPoints: canopyAt40m,
      breadcrumbs: [],
      returningHome: false,
      radarEnabled: true,
      forestAlertsEnabled: false,
    });
    expect(silentForest.primaryAlert).toBeNull();
    expect(silentForest.canopyInfo.inOrNearForest).toBe(true);
    expect(silentForest.canopyInfo.estimatedShadowMeters).toBeGreaterThan(0);
  });

  it('detecta desvío de track .gpx (> 50 m + error) y guía de vuelta por migas de pan al pulsar Regresar', () => {
    const gpxTrack: readonly (readonly [number, number])[] = [
      [41.8700, 2.2800],
      [41.8720, 2.2800],
    ];
    const breadcrumbs = [
      { lat: 41.8700, lon: 2.2800, tsUtcMs: 1000 },
      { lat: 41.8705, lon: 2.2800, tsUtcMs: 2000 },
      { lat: 41.8710, lon: 2.2800, tsUtcMs: 3000 },
    ];
    expect(computeBreadcrumbsLengthM(breadcrumbs)).toBeGreaterThan(95);

    // Usuario desviado ~95 m al Este del track con GPS ±10 m (umbral desvío = 60 m)
    const ev = evaluateActivityRadar({
      gps: { lat: 41.8710, lon: 2.28115, accuracyM: 10, bearingDeg: 90, speedMs: 1.1, tsUtcMs: 4000 },
      hazards: [],
      canopyPoints: [],
      gpxTrackCoords: gpxTrack,
      breadcrumbs,
      returningHome: true,
      radarEnabled: true,
      forestAlertsEnabled: false,
    });
    expect(ev.primaryAlert?.kind).toBe('off_track');
    expect(ev.returnGuidance).not.toBeNull();
    expect(ev.returnGuidance!.arrivedAtStart).toBe(false);
    expect(ev.returnGuidance!.remainingPathM).toBeGreaterThan(100);
  });

  it('borra las migas de pan al finalizar o al iniciar una nueva actividad y dispone de textos en los 8 idiomas', () => {
    const store = useActivitySessionStore.getState();
    store.startActivity('full', false);
    store.recordGpsFix({ lat: 41.8700, lon: 2.2800, accuracyM: 10, bearingDeg: 0, speedMs: 1, tsUtcMs: 1000 });
    store.recordGpsFix({ lat: 41.8703, lon: 2.2800, accuracyM: 10, bearingDeg: 0, speedMs: 1, tsUtcMs: 5000 });
    expect(useActivitySessionStore.getState().breadcrumbs.length).toBe(2);

    // Al iniciar nueva actividad se limpian las migas anteriores
    useActivitySessionStore.getState().startActivity('full', false);
    expect(useActivitySessionStore.getState().breadcrumbs.length).toBe(0);

    // Al finalizar también se limpian
    useActivitySessionStore.getState().recordGpsFix({
      lat: 41.8700,
      lon: 2.2800,
      accuracyM: 10,
      bearingDeg: 0,
      speedMs: 1,
      tsUtcMs: 1000,
    });
    useActivitySessionStore.getState().stopActivity();
    expect(useActivitySessionStore.getState().active).toBe(false);
    expect(useActivitySessionStore.getState().breadcrumbs.length).toBe(0);

    // Cobertura de los 8 idiomas en V21_STRINGS
    expect(Object.keys(V21_STRINGS).sort()).toEqual(['ca', 'de', 'en', 'es', 'fr', 'ja', 'no', 'zh']);
    for (const lang of Object.keys(V21_STRINGS) as Array<keyof typeof V21_STRINGS>) {
      expect(V21_STRINGS[lang].hazardLabel('cliff').length).toBeGreaterThan(2);
      expect(V21_STRINGS[lang].compassNeedsCal.length).toBeGreaterThan(5);
      expect(V21_STRINGS[lang].startNoticeDayTrial.length).toBeGreaterThan(10);
      expect(V21_STRINGS[lang].startNoticeNightCaution.length).toBeGreaterThan(10);
    }
  });

  it('al pulsar Regresar después de haber desandado un tramo, ignora el bucle desandado y apunta hacia el inicio', () => {
    // Ruta lineal hacia el Norte: A(0) -> B(1) -> C(2) -> D(3) -> E(4)
    // Luego el usuario da la vuelta SIN pulsar Regresar aún y graba F(5) encima de D y G(6) encima de C:
    const breadcrumbs = [
      { lat: 41.8700, lon: 2.2800, tsUtcMs: 1000 }, // 0: inicio (Sur)
      { lat: 41.8706, lon: 2.2800, tsUtcMs: 2000 }, // 1: B (~66m N)
      { lat: 41.8712, lon: 2.2800, tsUtcMs: 3000 }, // 2: C (~133m N)
      { lat: 41.8718, lon: 2.2800, tsUtcMs: 4000 }, // 3: D (~200m N)
      { lat: 41.8724, lon: 2.2800, tsUtcMs: 5000 }, // 4: E extremo (~266m N)
      { lat: 41.8718, lon: 2.28005, tsUtcMs: 6000 }, // 5: F desandado en D
      { lat: 41.8712, lon: 2.28005, tsUtcMs: 7000 }, // 6: G desandado en C
    ];

    // El usuario pulsa Regresar estando en C/G (41.8712):
    // Debe engancharse al índice 2 (C) y apuntar al índice 1 (B, hacia el Sur ~180°), JAMÁS hacia F/E (Norte)!
    const ev = evaluateActivityRadar({
      gps: { lat: 41.8712, lon: 2.28005, accuracyM: 10, bearingDeg: 180, speedMs: 1, tsUtcMs: 8000 },
      hazards: [],
      canopyPoints: [],
      breadcrumbs,
      returningHome: true,
      radarEnabled: false,
      forestAlertsEnabled: false,
    });

    expect(ev.returnGuidance).not.toBeNull();
    expect(ev.returnGuidance!.targetIndex).toBe(1); // B (hacia inicio 0), descartando D-E-F-G
    expect(ev.returnGuidance!.bearingDeg).toBeGreaterThan(165);
    expect(ev.returnGuidance!.bearingDeg).toBeLessThan(195); // ~180° Sur hacia casa
  });
});
