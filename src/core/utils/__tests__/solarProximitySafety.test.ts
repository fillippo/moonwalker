import { describe, expect, it } from 'vitest';
import { evaluateSolarProximitySafety } from '../solarProximitySafety';
import type { SolarEclipseVisualState } from '../celestialEvents';

const PARTIAL_ECLIPSE: SolarEclipseVisualState = {
  stage: 'partial',
  kind: 'partial',
  obscuration: 0.48,
  peakObscuration: 0.65,
  isNearSun: true,
  sunOffsetXMoonRadii: 0.9,
  sunOffsetYMoonRadii: -0.4,
  sunRadiusRatio: 1.0,
  angularSeparationDeg: 0.25,
  sunAltitudeDeg: 38,
  peakUtcMs: 1_800_000_000_000,
  partialBeginUtcMs: 1_799_996_000_000,
  partialEndUtcMs: 1_800_004_000_000,
  totalBeginUtcMs: null,
  totalEndUtcMs: null,
};

const TOTAL_ECLIPSE: SolarEclipseVisualState = {
  ...PARTIAL_ECLIPSE,
  stage: 'total',
  kind: 'total',
  obscuration: 1,
  peakObscuration: 1,
  angularSeparationDeg: 0.01,
  sunOffsetXMoonRadii: 0.01,
  sunOffsetYMoonRadii: 0,
};

describe('evaluateSolarProximitySafety', () => {
  it('es seguro cuando el Sol está bajo el horizonte aunque la Luna esté a 3°', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: -2.0,
      sunAzimuthDeg: 250,
      moonAltitudeDeg: 1.0,
      moonAzimuthDeg: 250,
    });
    expect(res.level).toBe('safe');
    expect(res.showOffFrameGlow).toBe(false);
  });

  it('marca PELIGRO ROJO cuando el Sol está sobre el horizonte a <= 5° de la Luna y activa resplandor de borde fuera del marco', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 28,
      sunAzimuthDeg: 140,
      moonAltitudeDeg: 31,
      moonAzimuthDeg: 143,
    });
    expect(res.level).toBe('danger');
    expect(res.separationDeg).toBeLessThanOrEqual(5);
    expect(res.showOffFrameGlow).toBe(true);
    expect(res.offFrameGlowIntensity).toBeGreaterThan(0.6);
    // Sol más bajo (28 < 31 => +Y abajo) y menor azimut (140 < 143 => -X izquierda)
    expect(res.relativeDirection).toBe('bottom_left');
  });

  it('NUNCA oculta el peligro rojo aunque haya 100% nubes o niebla densa, y activa nota atmosférica', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 32,
      sunAzimuthDeg: 180,
      moonAltitudeDeg: 35,
      moonAzimuthDeg: 181,
      hasRealWeather: true,
      cloudsPercent: 100,
      fogPercent: 95,
      visibilityMeters: 600,
    });
    expect(res.level).toBe('danger');
    expect(res.hasAtmosphericMaskingNote).toBe(true);
  });

  it('marca PRECAUCIÓN NARANJA entre 5° y 15° con Sol sobre el horizonte', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 20,
      sunAzimuthDeg: 210,
      moonAltitudeDeg: 20,
      moonAzimuthDeg: 200,
    });
    expect(res.level).toBe('caution');
    expect(res.separationDeg).toBeGreaterThan(5);
    expect(res.separationDeg).toBeLessThanOrEqual(15);
    expect(res.showOffFrameGlow).toBe(true);
    // Sol a mayor azimut (210 > 200) y misma altitud => derecha
    expect(res.relativeDirection).toBe('right');
  });

  it('modera de rojo a naranja si el Sol está rasante (<= 2°) y a > 3° de la Luna', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 1.0,
      sunAzimuthDeg: 260,
      moonAltitudeDeg: 5.0,
      moonAzimuthDeg: 260,
    });
    expect(res.level).toBe('caution');
    expect(res.lowSunAttenuated).toBe(true);
  });

  it('mantiene PELIGRO ROJO si el Sol rasante está a <= 3° de la Luna', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 1.0,
      sunAzimuthDeg: 260,
      moonAltitudeDeg: 3.2,
      moonAzimuthDeg: 260,
    });
    expect(res.level).toBe('danger');
  });

  it('es seguro cuando la separación supera 15°', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 40,
      sunAzimuthDeg: 150,
      moonAltitudeDeg: 40,
      moonAzimuthDeg: 185,
    });
    expect(res.level).toBe('safe');
    expect(res.showOffFrameGlow).toBe(false);
  });

  it('distingue eclipse solar parcial (peligro rojo, sin resplandor de borde) de totalidad (aviso ámbar)', () => {
    const partial = evaluateSolarProximitySafety({
      sunAltitudeDeg: 38,
      sunAzimuthDeg: 160,
      moonAltitudeDeg: 38,
      moonAzimuthDeg: 160,
      solarEclipseState: PARTIAL_ECLIPSE,
    });
    expect(partial.level).toBe('danger');
    expect(partial.isSolarEclipse).toBe(true);
    expect(partial.showOffFrameGlow).toBe(false);

    const total = evaluateSolarProximitySafety({
      sunAltitudeDeg: 38,
      sunAzimuthDeg: 160,
      moonAltitudeDeg: 38,
      moonAzimuthDeg: 160,
      solarEclipseState: TOTAL_ECLIPSE,
    });
    expect(total.level).toBe('eclipse_totality');
    expect(total.isSolarEclipse).toBe(true);
    expect(total.showOffFrameGlow).toBe(false);
  });
});
