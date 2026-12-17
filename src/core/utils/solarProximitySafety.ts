/**
 * Evaluación física de riesgo ocular por proximidad solar al observar la Luna.
 *
 * Fundamentación óptica y oftalmológica:
 * - Si el Sol está bajo el horizonte aparente (<= -0.8°), la Tierra bloquea el disco solar: riesgo 0.
 * - Separación angular <= 8° (o eclipse solar parcial/anular): PELIGRO OCULAR (Rojo).
 *   La región macular anatómica abarca ~8°–9° alrededor del eje visual y los prismáticos estándar
 *   (FOV 6°–8°) pueden meter el Sol en el ocular con un mínimo temblor de mano.
 * - Separación angular 8°–20° (ampliada hasta 25° con atmósfera despejada <35% nubes y Sol >12°):
 *   PRECAUCIÓN (Naranja). Cono de deslumbramiento incapacitante (Stiles-Holladay), fatiga visual y
 *   riesgo elevado al barrer el cielo con prismáticos o teleobjetivo.
 * - Regla de seguridad atmosférica: nubes o niebla NUNCA suprimen una alerta ocular (pueden abrirse
 *   claros instantáneos y la radiación IR/UV atraviesa velos nubosos sin activar el reflejo palpebral).
 */

import { getSunPosition } from '@/core/utils/astronomyEngine';
import type { SolarEclipseVisualState } from '@/core/utils/celestialEvents';
import type { HourlyMoonEvaluation } from '@/domain/models';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export type SolarSafetyLevel = 'safe' | 'caution' | 'danger' | 'eclipse_totality';

export type SolarRelativeDirection =
  | 'behind'
  | 'top'
  | 'top_right'
  | 'right'
  | 'bottom_right'
  | 'bottom'
  | 'bottom_left'
  | 'left'
  | 'top_left';

export interface SolarProximityAssessment {
  readonly level: SolarSafetyLevel;
  /** Separación angular topocéntrica centro-a-centro Sol–Luna en grados */
  readonly separationDeg: number;
  /** Altitud solar aparente en grados */
  readonly sunAltitudeDeg: number;
  /** Altitud lunar aparente en grados */
  readonly moonAltitudeDeg: number;
  /** Vector unitario en plano visual (+X derecha, +Y abajo) desde la Luna hacia el Sol */
  readonly directionX: number;
  readonly directionY: number;
  /** Dirección visual legible respecto a la Luna en el cielo */
  readonly relativeDirection: SolarRelativeDirection;
  /** true cuando conviene pintar resplandor direccional en el borde del visor lunar */
  readonly showOffFrameGlow: boolean;
  /** Intensidad visual del resplandor de borde [0..1] */
  readonly offFrameGlowIntensity: number;
  /** true si el Sol está rasante (<= 2°) y el nivel se moderó de rojo a naranja (> 5°) */
  readonly lowSunAttenuated: boolean;
  /** true si el umbral naranja se amplió a 25° por atmósfera despejada y Sol alto */
  readonly clearSkyExtendedCaution: boolean;
  /** Umbral máximo naranja activo (20° base o 25° con cielo despejado y Sol > 12°) */
  readonly activeCautionLimitDeg: number;
  /** true si hay nubes/niebla significativas (solo para añadir la nota de que NO protegen la vista) */
  readonly hasAtmosphericMaskingNote: boolean;
  /** true si hay eclipse solar activo (parcial, anular o total) */
  readonly isSolarEclipse: boolean;
}

export interface SolarProximityInput {
  readonly sunAltitudeDeg: number;
  readonly sunAzimuthDeg: number;
  readonly moonAltitudeDeg: number;
  readonly moonAzimuthDeg: number;
  readonly solarEclipseState?: SolarEclipseVisualState | null;
  readonly hasRealWeather?: boolean;
  readonly cloudsPercent?: number;
  readonly fogPercent?: number;
  readonly visibilityMeters?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function classifyDirection(dx: number, dy: number, separationDeg: number): SolarRelativeDirection {
  if (separationDeg < 0.6 || (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6)) {
    return 'behind';
  }
  // atan2(dy, dx): 0 = derecha, +PI/2 = abajo, ±PI = izquierda, -PI/2 = arriba
  const angleDeg = Math.atan2(dy, dx) * DEG;
  if (angleDeg >= -22.5 && angleDeg < 22.5) return 'right';
  if (angleDeg >= 22.5 && angleDeg < 67.5) return 'bottom_right';
  if (angleDeg >= 67.5 && angleDeg < 112.5) return 'bottom';
  if (angleDeg >= 112.5 && angleDeg < 157.5) return 'bottom_left';
  if (angleDeg >= 157.5 || angleDeg < -157.5) return 'left';
  if (angleDeg >= -157.5 && angleDeg < -112.5) return 'top_left';
  if (angleDeg >= -112.5 && angleDeg < -67.5) return 'top';
  return 'top_right';
}

/**
 * Núcleo puro de evaluación solar-lunar (fácil de testear con cualquier geometría y clima).
 */
export function evaluateSolarProximitySafety(
  input: SolarProximityInput,
): SolarProximityAssessment {
  const se = input.solarEclipseState ?? null;
  const hasActiveSolarEclipse = Boolean(
    se &&
      (se.stage === 'total' || se.stage === 'annular' || se.stage === 'partial') &&
      se.obscuration >= 0.002,
  );

  // Separación topocéntrica y dirección visual en pantalla (+X derecha, +Y abajo)
  let separationDeg: number;
  let sunAltDeg: number;
  let dxRaw: number;
  let dyRaw: number;

  if (se && (se.isNearSun || hasActiveSolarEclipse)) {
    separationDeg = se.angularSeparationDeg;
    sunAltDeg = se.sunAltitudeDeg;
    dxRaw = se.sunOffsetXMoonRadii;
    dyRaw = se.sunOffsetYMoonRadii;
  } else {
    sunAltDeg = input.sunAltitudeDeg;
    let dAz = input.sunAzimuthDeg - input.moonAzimuthDeg;
    if (dAz > 180) dAz -= 360;
    if (dAz < -180) dAz += 360;

    const hSunRad = sunAltDeg * RAD;
    const hMoonRad = input.moonAltitudeDeg * RAD;
    const dAzRad = dAz * RAD;
    const cosSep = clamp(
      Math.sin(hSunRad) * Math.sin(hMoonRad) +
        Math.cos(hSunRad) * Math.cos(hMoonRad) * Math.cos(dAzRad),
      -1,
      1,
    );
    separationDeg = Math.acos(cosSep) * DEG;
    dxRaw = dAz * Math.cos(hMoonRad);
    dyRaw = -(sunAltDeg - input.moonAltitudeDeg);
  }

  const len = Math.hypot(dxRaw, dyRaw);
  const directionX = len > 1e-6 ? dxRaw / len : 0;
  const directionY = len > 1e-6 ? dyRaw / len : 0;
  const relativeDirection = classifyDirection(directionX, directionY, separationDeg);
  const roundedSep = Number(separationDeg.toFixed(1));

  // Precondición 1: Sol bajo el horizonte aparente → la Tierra oculta completamente el Sol
  if (sunAltDeg <= -0.8) {
    return {
      level: 'safe',
      separationDeg: roundedSep,
      sunAltitudeDeg: Number(sunAltDeg.toFixed(1)),
      moonAltitudeDeg: Number(input.moonAltitudeDeg.toFixed(1)),
      directionX,
      directionY,
      relativeDirection,
      showOffFrameGlow: false,
      offFrameGlowIntensity: 0,
      lowSunAttenuated: false,
      clearSkyExtendedCaution: false,
      activeCautionLimitDeg: 20,
      hasAtmosphericMaskingNote: false,
      isSolarEclipse: false,
    };
  }

  // Precondición 2: Luna bajo el horizonte (sin eclipse solar activo) → el usuario no apuntará al cielo
  if (input.moonAltitudeDeg <= -1.0 && !hasActiveSolarEclipse) {
    return {
      level: 'safe',
      separationDeg: roundedSep,
      sunAltitudeDeg: Number(sunAltDeg.toFixed(1)),
      moonAltitudeDeg: Number(input.moonAltitudeDeg.toFixed(1)),
      directionX,
      directionY,
      relativeDirection,
      showOffFrameGlow: false,
      offFrameGlowIntensity: 0,
      lowSunAttenuated: false,
      clearSkyExtendedCaution: false,
      activeCautionLimitDeg: 20,
      hasAtmosphericMaskingNote: false,
      isSolarEclipse: false,
    };
  }

  const hasWeather = input.hasRealWeather !== false;
  const clouds = input.cloudsPercent ?? 0;
  const fog = input.fogPercent ?? 0;
  const vis = input.visibilityMeters ?? 18_000;

  // Con atmósfera muy despejada (<35% nubes, sin niebla) y Sol alto (>12°), el flujo UV/azul y el
  // deslumbramiento circumsolar son máximos → ampliamos el margen naranja de 20° a 25°.
  const clearSkyExtendedCaution =
    sunAltDeg > 12.0 && (!hasWeather || (clouds < 35 && fog < 20 && vis >= 8000));
  const activeCautionLimitDeg = clearSkyExtendedCaution ? 25.0 : 20.0;

  let level: SolarSafetyLevel = 'safe';
  let lowSunAttenuated = false;

  if (hasActiveSolarEclipse && se) {
    level = se.stage === 'total' || se.obscuration >= 0.999 ? 'eclipse_totality' : 'danger';
  } else if (separationDeg <= 8.0) {
    // Sol rasante (<= 2°) y > 5° de separación: gran masa de aire atenúa el deslumbramiento directo,
    // pero hasta 5° se mantiene en rojo y de 5° a 8° pasa a naranja por riesgo con prismáticos/óptica.
    if (sunAltDeg <= 2.0 && separationDeg > 5.0) {
      level = 'caution';
      lowSunAttenuated = true;
    } else {
      level = 'danger';
    }
  } else if (separationDeg <= activeCautionLimitDeg) {
    level = 'caution';
  }

  const hasAtmosphericMaskingNote =
    (level === 'danger' || level === 'caution') &&
    hasWeather &&
    (clouds >= 40 || fog >= 25 || vis < 6000);

  // Resplandor direccional en el borde del visor solo cuando el Sol está fuera del disco ya dibujado
  const sunAlreadyInsideFrame = Boolean(se?.isNearSun && separationDeg <= 2.2);
  const showOffFrameGlow =
    (level === 'danger' || level === 'caution') && !sunAlreadyInsideFrame && len > 1e-6;

  let offFrameGlowIntensity = 0;
  if (showOffFrameGlow) {
    // Máxima cercanía (~2.2°) -> 1.0, borde exterior (20° o 25°) -> 0.25
    const proximityT = clamp(
      (activeCautionLimitDeg - separationDeg) / Math.max(1, activeCautionLimitDeg - 2.2),
      0,
      1,
    );
    let intensity = 0.25 + Math.pow(proximityT, 1.15) * 0.75;
    if (sunAltDeg <= 2.0) intensity *= 0.8;
    if (hasWeather && clouds >= 85) intensity *= 0.72;
    offFrameGlowIntensity = Number(clamp(intensity, 0.2, 1).toFixed(2));
  }

  return {
    level,
    separationDeg: roundedSep,
    sunAltitudeDeg: Number(sunAltDeg.toFixed(1)),
    moonAltitudeDeg: Number(input.moonAltitudeDeg.toFixed(1)),
    directionX,
    directionY,
    relativeDirection,
    showOffFrameGlow,
    offFrameGlowIntensity,
    lowSunAttenuated,
    clearSkyExtendedCaution,
    activeCautionLimitDeg,
    hasAtmosphericMaskingNote,
    isSolarEclipse: hasActiveSolarEclipse,
  };
}

/**
 * Helper directo a partir de una evaluación horaria/instantánea y coordenadas del observador.
 */
export function getSolarProximitySafetyForEvaluation(
  evaluation: HourlyMoonEvaluation,
  latitudeDeg: number,
  longitudeDeg: number,
  solarEclipseState?: SolarEclipseVisualState | null,
): SolarProximityAssessment {
  const sunPos = getSunPosition(evaluation.timestampUtcMs, latitudeDeg, longitudeDeg);
  return evaluateSolarProximitySafety({
    sunAltitudeDeg: sunPos.altitudeDeg,
    sunAzimuthDeg: sunPos.azimuthDeg,
    moonAltitudeDeg: evaluation.moon.position.altitudeDeg,
    moonAzimuthDeg: evaluation.moon.position.azimuthDeg,
    solarEclipseState,
    hasRealWeather: evaluation.weather.hasRealWeather,
    cloudsPercent: evaluation.weather.cloudsPercent,
    fogPercent: evaluation.weather.fogPercent,
    visibilityMeters: evaluation.weather.visibilityMeters,
  });
}
