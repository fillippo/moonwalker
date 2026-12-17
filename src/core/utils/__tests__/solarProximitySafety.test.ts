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

describe('evaluateSolarProximitySafety (8° rojo / 20°–25° naranja)', () => {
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

  it('marca PELIGRO ROJO cuando el Sol está sobre el horizonte a <= 8° de la Luna (p. ej. 6.5°) y activa resplandor de borde', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 26,
      sunAzimuthDeg: 140,
      moonAltitudeDeg: 31,
      moonAzimuthDeg: 145,
    });
    expect(res.level).toBe('danger');
    expect(res.separationDeg).toBeLessThanOrEqual(8);
    expect(res.showOffFrameGlow).toBe(true);
    expect(res.offFrameGlowIntensity).toBeGreaterThan(0.6);
    expect(res.relativeDirection).toBe('bottom_left');
  });

  it('NUNCA oculta el peligro rojo aunque haya 100% nubes o niebla densa, y activa nota atmosférica', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 32,
      sunAzimuthDeg: 180,
      moonAltitudeDeg: 37,
      moonAzimuthDeg: 182,
      hasRealWeather: true,
      cloudsPercent: 100,
      fogPercent: 95,
      visibilityMeters: 600,
    });
    expect(res.level).toBe('danger');
    expect(res.hasAtmosphericMaskingNote).toBe(true);
  });

  it('marca PRECAUCIÓN NARANJA entre 8° y 20° con cielo nublado', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 20,
      sunAzimuthDeg: 215,
      moonAltitudeDeg: 20,
      moonAzimuthDeg: 200,
      hasRealWeather: true,
      cloudsPercent: 75,
    });
    expect(res.level).toBe('caution');
    expect(res.activeCautionLimitDeg).toBe(20);
    expect(res.separationDeg).toBeGreaterThan(8);
    expect(res.separationDeg).toBeLessThanOrEqual(20);
    expect(res.showOffFrameGlow).toBe(true);
    expect(res.relativeDirection).toBe('right');
  });

  it('amplía PRECAUCIÓN NARANJA hasta 25° cuando el cielo está despejado y el Sol > 12° (pero no con cielo cubierto)', () => {
    const clearRes = evaluateSolarProximitySafety({
      sunAltitudeDeg: 22,
      sunAzimuthDeg: 204,
      moonAltitudeDeg: 22,
      moonAzimuthDeg: 180, // ~22.2° de separación real
      hasRealWeather: true,
      cloudsPercent: 10,
      fogPercent: 0,
      visibilityMeters: 18_000,
    });
    expect(clearRes.clearSkyExtendedCaution).toBe(true);
    expect(clearRes.activeCautionLimitDeg).toBe(25);
    expect(clearRes.level).toBe('caution');

    const cloudyRes = evaluateSolarProximitySafety({
      sunAltitudeDeg: 22,
      sunAzimuthDeg: 204,
      moonAltitudeDeg: 22,
      moonAzimuthDeg: 180,
      hasRealWeather: true,
      cloudsPercent: 80,
    });
    expect(cloudyRes.clearSkyExtendedCaution).toBe(false);
    expect(cloudyRes.activeCautionLimitDeg).toBe(20);
    expect(cloudyRes.level).toBe('safe');
  });

  it('modera de rojo a naranja si el Sol está rasante (<= 2°) y a > 5° de la Luna (p. ej. 6.5°)', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 1.0,
      sunAzimuthDeg: 260,
      moonAltitudeDeg: 7.5,
      moonAzimuthDeg: 260,
    });
    expect(res.level).toBe('caution');
    expect(res.lowSunAttenuated).toBe(true);
  });

  it('mantiene PELIGRO ROJO si el Sol rasante está a <= 5° de la Luna', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 1.0,
      sunAzimuthDeg: 260,
      moonAltitudeDeg: 5.2,
      moonAzimuthDeg: 260,
    });
    expect(res.level).toBe('danger');
  });

  it('es seguro cuando la separación supera 25° incluso en cielo despejado', () => {
    const res = evaluateSolarProximitySafety({
      sunAltitudeDeg: 40,
      sunAzimuthDeg: 150,
      moonAltitudeDeg: 40,
      moonAzimuthDeg: 195,
      hasRealWeather: true,
      cloudsPercent: 0,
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
