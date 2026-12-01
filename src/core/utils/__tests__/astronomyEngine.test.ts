import { describe, expect, it } from 'vitest';
import {
  computeOperationalNightAstronomySeries,
  getMoonIlluminationInfo,
  getMoonPosition,
  getOperationalNightEvents,
  getSunAltitudeDeg,
} from '@/core/utils/astronomyEngine';
import {
  computeBackCameraElevationDeg,
  computeSignedAngleDelta,
} from '@/core/utils/useDeviceCompass';

const MONTSENY = { lat: 41.7731, lon: 2.3822 };

describe('AstronomyEngine (Jean Meeus / SunCalc local)', () => {
  it('calcula correctamente Luna Llena de referencia (15 Nov 2024 21:29 UTC)', () => {
    const fullMoonUtc = Date.UTC(2024, 10, 15, 21, 29, 0);
    const info = getMoonIlluminationInfo(fullMoonUtc);

    expect(info.illuminationPercent).toBeGreaterThanOrEqual(99);
    expect(info.phase).toBeGreaterThan(0.47);
    expect(info.phase).toBeLessThan(0.53);
    expect(info.phaseName).toBe('Luna Llena');
  });

  it('calcula correctamente Luna Nueva de referencia (1 Dic 2024 06:21 UTC)', () => {
    const newMoonUtc = Date.UTC(2024, 11, 1, 6, 21, 0);
    const info = getMoonIlluminationInfo(newMoonUtc);

    expect(info.illuminationPercent).toBeLessThanOrEqual(2);
    expect(info.phaseName).toBe('Luna Nueva');
  });

  it('calcula correctamente Cuarto Creciente (8 Dic 2024 15:27 UTC)', () => {
    const firstQuarterUtc = Date.UTC(2024, 11, 8, 15, 27, 0);
    const info = getMoonIlluminationInfo(firstQuarterUtc);

    expect(info.illuminationPercent).toBeGreaterThanOrEqual(45);
    expect(info.illuminationPercent).toBeLessThanOrEqual(55);
    expect(info.isWaxing).toBe(true);
    expect(info.phaseName).toBe('Cuarto Creciente');
  });

  it('calcula correctamente altitud solar de día vs noche en Montseny', () => {
    const noonSummerUtc = Date.UTC(2025, 5, 21, 12, 0, 0);
    const midnightWinterUtc = Date.UTC(2025, 11, 21, 0, 0, 0);

    expect(getSunAltitudeDeg(noonSummerUtc, MONTSENY.lat, MONTSENY.lon)).toBeGreaterThan(65);
    expect(getSunAltitudeDeg(midnightWinterUtc, MONTSENY.lat, MONTSENY.lon)).toBeLessThan(-60);
  });

  it('detecta salida por el cuadrante Este y puesta por el cuadrante Oeste en Montseny', () => {
    // Noche de Luna Llena del 15 Nov 2024 (12:00 UTC -> 12:00 UTC siguiente)
    const startUtc = Date.UTC(2024, 10, 15, 11, 0, 0);
    const endUtc = startUtc + 24 * 60 * 60 * 1000;

    const events = getOperationalNightEvents(startUtc, endUtc, MONTSENY.lat, MONTSENY.lon);
    expect(events.moonriseUtcMs).not.toBeNull();
    expect(events.moonsetUtcMs).not.toBeNull();
    expect(events.sunriseUtcMs).not.toBeNull();
    expect(events.sunsetUtcMs).not.toBeNull();
    expect(events.nauticalDuskUtcMs).not.toBeNull();
    expect(events.nauticalDawnUtcMs).not.toBeNull();
    // En una noche operativa (12:00 -> 12:00), la puesta de sol ocurre antes que el amanecer siguiente
    expect(events.sunsetUtcMs!).toBeLessThan(events.sunriseUtcMs!);
    expect(Math.abs(getSunAltitudeDeg(events.sunsetUtcMs!, MONTSENY.lat, MONTSENY.lon) + 0.833)).toBeLessThan(0.15);
    expect(Math.abs(getSunAltitudeDeg(events.sunriseUtcMs!, MONTSENY.lat, MONTSENY.lon) + 0.833)).toBeLessThan(0.15);

    const risePos = getMoonPosition(events.moonriseUtcMs!, MONTSENY.lat, MONTSENY.lon);
    const setPos = getMoonPosition(events.moonsetUtcMs!, MONTSENY.lat, MONTSENY.lon);

    // Salida cerca del horizonte por el Este (azimut entre 40° y 140°) y tendencia subiendo
    expect(Math.abs(risePos.altitudeDeg)).toBeLessThan(1.0);
    expect(risePos.azimuthDeg).toBeGreaterThan(40);
    expect(risePos.azimuthDeg).toBeLessThan(140);
    expect(risePos.trend).toBe('rising');

    // Puesta cerca del horizonte por el Oeste (azimut entre 220° y 320°) y tendencia bajando
    expect(Math.abs(setPos.altitudeDeg)).toBeLessThan(1.0);
    expect(setPos.azimuthDeg).toBeGreaterThan(220);
    expect(setPos.azimuthDeg).toBeLessThan(320);
    expect(setPos.trend).toBe('setting');
  });

  it('invierte la inclinación visual topocéntrica (~180°) entre Hemisferio Norte y Sur en tránsito', () => {
    // Cuarto Creciente cercano a tránsito meridiano sobre longitud 0° (~18:00 UTC)
    const transitUtc = Date.UTC(2024, 11, 8, 18, 0, 0);
    const north = getMoonPosition(transitUtc, 42.0, 0.0);
    const south = getMoonPosition(transitUtc, -42.0, 0.0);

    // Diferencia angular mínima entre ambas orientaciones cercana a PI (180°)
    const rawDiff = Math.abs(north.visualTiltRad - south.visualTiltRad) % (2 * Math.PI);
    const minAngleDiff = Math.min(rawDiff, 2 * Math.PI - rawDiff);
    expect(minAngleDiff).toBeGreaterThan(2.3);
  });

  it('genera una serie completa de 97 muestras (cada 15 min) para una Noche Operativa de 24h', () => {
    const startUtc = Date.UTC(2024, 10, 15, 11, 0, 0);
    const endUtc = startUtc + 24 * 60 * 60 * 1000;

    const { series } = computeOperationalNightAstronomySeries(
      startUtc,
      endUtc,
      MONTSENY.lat,
      MONTSENY.lon,
    );

    expect(series).toHaveLength(97);
    expect(series[0].timestampUtcMs).toBe(startUtc);
    expect(series[series.length - 1].timestampUtcMs).toBe(endUtc);
  });

  it('calcula la diferencia angular más corta de brújula al cruzar el Norte (350° <-> 10°)', () => {
    expect(computeSignedAngleDelta(350, 10)).toBe(20); // girar 20° a la derecha
    expect(computeSignedAngleDelta(10, 350)).toBe(-20); // girar 20° a la izquierda
    expect(computeSignedAngleDelta(120, 120)).toBe(0);
  });

  it('calcula correctamente la elevación 3D del móvil apuntando al cielo (horizonte=0°, cielo=+45°, suelo=-45°)', () => {
    expect(computeBackCameraElevationDeg(0, 0)).toBeCloseTo(-90, 1); // plano boca arriba -> suelo
    expect(computeBackCameraElevationDeg(45, 0)).toBeCloseTo(-45, 1); // inclinado hacia el suelo
    expect(computeBackCameraElevationDeg(90, 0)).toBeCloseTo(0, 1); // vertical -> horizonte
    expect(computeBackCameraElevationDeg(135, 0)).toBeCloseTo(45, 1); // elevado hacia el cielo +45°
    expect(computeBackCameraElevationDeg(180, 0)).toBeCloseTo(90, 1); // cenit +90°
  });
});
