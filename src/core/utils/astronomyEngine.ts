/**
 * Motor Astronómico 100% Local en TypeScript (Jean Meeus / SunCalc)
 *
 * - Procesamiento interno estricto en UTC (epoch ms).
 * - Sin llamadas a APIs externas: respuesta instantánea (<1ms) a 60/120fps al mover el Time Scrubber
 *   y funcionamiento 100% offline en montaña.
 * - Incluye corrección de paralaje lunar topocéntrico, refracción atmosférica,
 *   ángulo paraláctico (q) y ángulo de posición del limbo brillante (chi) para
 *   una orientación visual exacta del terminador en cualquier latitud y hora.
 */

import { AstronomyConstants } from '@/core/constants/appConstants';
import type {
  AltitudeTrend,
  MoonData,
  MoonPhaseName,
  MoonPosition,
} from '@/domain/models';
import { getOperationalNightBounds, normalizeDegrees } from '@/core/utils/timeUtils';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const DAY_MS = 86_400_000;
const J1970 = 2_440_588;
const J2000 = 2_451_545;
/** Oblicuidad media de la eclíptica J2000 en radianes */
const OBLIQUITY = 23.4397 * RAD;
/** Distancia media Tierra-Sol en km (1 UA) */
const SUN_DISTANCE_KM = 149_598_000;
/** Radio ecuatorial medio terrestre en km (para paralaje topocéntrico lunar) */
const EARTH_RADIUS_KM = 6_378.14;
/** Mes sinódico medio en días */
const SYNODIC_MONTH_DAYS = 29.53058867;

interface EquatorialCoords {
  ra: number; // Ascensión recta (rad)
  dec: number; // Declinación (rad)
  distKm?: number;
}

/** Días julianos desde época J2000.0 (estrictamente UTC) */
export function toDaysSinceJ2000(utcMs: number): number {
  return utcMs / DAY_MS - 0.5 + J1970 - J2000;
}

function rightAscension(lon: number, lat: number): number {
  return Math.atan2(
    Math.sin(lon) * Math.cos(OBLIQUITY) - Math.tan(lat) * Math.sin(OBLIQUITY),
    Math.cos(lon),
  );
}

function declination(lon: number, lat: number): number {
  return Math.asin(
    Math.sin(lat) * Math.cos(OBLIQUITY) +
      Math.cos(lat) * Math.sin(OBLIQUITY) * Math.sin(lon),
  );
}

/** Tiempo sidéreo local aproximado (rad) para días desde J2000 y longitud oeste positiva */
function siderealTime(d: number, lw: number): number {
  return RAD * (280.16 + 360.9856235 * d) - lw;
}

/**
 * Azimut astronómico medido desde el Sur hacia el Oeste (rad).
 * Sumando PI se obtiene el azimut geográfico estándar (0=N, PI/2=E, PI=S, 3PI/2=O).
 */
function azimuthFromSouthRad(H: number, phi: number, dec: number): number {
  return Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
}

function altitudeRad(H: number, phi: number, dec: number): number {
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
}

/**
 * Corrección de refracción atmosférica (Saemundsson / Meeus Ch. 16) en radianes.
 * Solo se aplica cerca o por encima del horizonte para evitar singularidades.
 */
function astroRefractionRad(hRad: number): number {
  const h = hRad < -0.087 ? -0.087 : hRad; // limitar por debajo de -5°
  return 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179));
}

/** Coordenadas ecuatoriales del Sol (Meeus / SunCalc) */
function getSunEquatorialCoords(d: number): EquatorialCoords {
  const M = RAD * (357.5291 + 0.98560028 * d);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const P = RAD * 102.9372; // perihelio de la Tierra
  const L = M + C + P + Math.PI; // longitud eclíptica solar

  return {
    ra: rightAscension(L, 0),
    dec: declination(L, 0),
  };
}

/**
 * Coordenadas ecuatoriales geocéntricas de la Luna con términos periódicos principales
 * (precisión típica ~0.15° en posición y ~1-2 min en salidas/puestas).
 */
function getMoonEquatorialCoords(d: number): EquatorialCoords & { distKm: number } {
  const L = RAD * (218.3164477 + 13.17639648 * d); // longitud media
  const M = RAD * (134.9633964 + 13.06499295 * d); // anomalía media lunar
  const Ms = RAD * (357.5291092 + 0.98560028 * d); // anomalía media solar
  const F = RAD * (93.272095 + 13.22935024 * d); // argumento de latitud
  const D = RAD * (297.8501921 + 12.19074912 * d); // elongación media

  // Principales perturbaciones eclípticas (evection, variation, annual equation)
  const lon =
    L +
    RAD *
      (6.288774 * Math.sin(M) +
        1.274027 * Math.sin(2 * D - M) +
        0.658314 * Math.sin(2 * D) +
        0.213618 * Math.sin(2 * M) -
        0.185116 * Math.sin(Ms) -
        0.114332 * Math.sin(2 * F));

  const lat =
    RAD *
    (5.128122 * Math.sin(F) +
      0.280602 * Math.sin(M + F) +
      0.277693 * Math.sin(M - F) +
      0.173237 * Math.sin(2 * D - F));

  const distKm =
    385000.56 -
    20905.355 * Math.cos(M) -
    3699.111 * Math.cos(2 * D - M) -
    2955.968 * Math.cos(2 * D) -
    569.925 * Math.cos(2 * M);

  return {
    ra: rightAscension(lon, lat),
    dec: declination(lon, lat),
    distKm,
  };
}

/** Posición solar topocéntrica aparente (altitud con refracción + azimut geográfico 0=N, 90=E, 180=S, 270=O) */
export function getSunPosition(
  utcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
): {
  altitudeDeg: number;
  azimuthDeg: number;
} {
  const d = toDaysSinceJ2000(utcMs);
  const lw = -longitudeDeg * RAD;
  const phi = latitudeDeg * RAD;
  const sun = getSunEquatorialCoords(d);
  const H = siderealTime(d, lw) - sun.ra;
  const hGeo = altitudeRad(H, phi, sun.dec);
  const hApparent = hGeo > -2 * RAD ? hGeo + astroRefractionRad(hGeo) : hGeo;
  const azRad = azimuthFromSouthRad(H, phi, sun.dec) + Math.PI;
  return {
    altitudeDeg: hApparent * DEG,
    azimuthDeg: normalizeDegrees(azRad * DEG),
  };
}

/** Altitud solar topocéntrica en grados (UTC strict) */
export function getSunAltitudeDeg(
  utcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
): number {
  const d = toDaysSinceJ2000(utcMs);
  const lw = -longitudeDeg * RAD;
  const phi = latitudeDeg * RAD;
  const sun = getSunEquatorialCoords(d);
  const H = siderealTime(d, lw) - sun.ra;
  const h = altitudeRad(H, phi, sun.dec);
  return h * DEG;
}

/**
 * Iluminación, fase normalizada [0, 1), edad en días y ángulo de posición del limbo brillante (chi).
 */
export function getMoonIlluminationInfo(utcMs: number): {
  illuminationFraction: number;
  illuminationPercent: number;
  phase: number;
  ageDays: number;
  phaseName: MoonPhaseName;
  isWaxing: boolean;
  brightLimbAngleRad: number;
} {
  const d = toDaysSinceJ2000(utcMs);
  const s = getSunEquatorialCoords(d);
  const m = getMoonEquatorialCoords(d);

  // Elongación geocéntrica (psi)
  const cosPhi = Math.max(
    -1,
    Math.min(
      1,
      Math.sin(s.dec) * Math.sin(m.dec) +
        Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra),
    ),
  );
  const psi = Math.acos(cosPhi);

  // Ángulo de fase (i)
  const inc = Math.atan2(
    SUN_DISTANCE_KM * Math.sin(psi),
    m.distKm - SUN_DISTANCE_KM * Math.cos(psi),
  );

  // Ángulo de posición del limbo brillante (chi) medido hacia el Este desde el Norte celeste
  const brightLimbAngleRad = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) -
      Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra),
  );

  const illuminationFraction = (1 + Math.cos(inc)) / 2;
  const illuminationPercent = Math.round(illuminationFraction * 100);

  // brightLimbAngleRad < 0 indica limbo Oeste iluminado (Luna creciente, phase en [0, 0.5))
  const rawPhase = 0.5 + (0.5 * inc * (brightLimbAngleRad < 0 ? -1 : 1)) / Math.PI;
  const phase = ((rawPhase % 1) + 1) % 1;
  const ageDays = Number((phase * SYNODIC_MONTH_DAYS).toFixed(1));
  const isWaxing = phase < 0.5;

  return {
    illuminationFraction,
    illuminationPercent,
    phase,
    ageDays,
    phaseName: getPhaseName(phase),
    isWaxing,
    brightLimbAngleRad,
  };
}

export function getPhaseName(phase: number): MoonPhaseName {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.03 || p >= 0.97) return 'Luna Nueva';
  if (p < 0.22) return 'Creciente Iluminante';
  if (p < 0.28) return 'Cuarto Creciente';
  if (p < 0.47) return 'Gibosa Creciente';
  if (p < 0.53) return 'Luna Llena';
  if (p < 0.72) return 'Gibosa Menguante';
  if (p < 0.78) return 'Cuarto Menguante';
  return 'Menguante';
}

/**
 * Calcula la posición topocéntrica lunar instantánea (con corrección de paralaje y refracción).
 */
function computeInstantMoonAltitudeAzimuth(
  utcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
): {
  altitudeDeg: number;
  azimuthDeg: number;
  distanceKm: number;
  parallacticAngleRad: number;
} {
  const d = toDaysSinceJ2000(utcMs);
  const lw = -longitudeDeg * RAD;
  const phi = latitudeDeg * RAD;
  const m = getMoonEquatorialCoords(d);
  const H = siderealTime(d, lw) - m.ra;

  // Altitud geocéntrica
  const hGeo = altitudeRad(H, phi, m.dec);

  // Corrección por paralaje horizontal lunar (~0.95° en el horizonte)
  const horizontalParallax = Math.asin(Math.min(1, EARTH_RADIUS_KM / m.distKm));
  const hTopo = hGeo - horizontalParallax * Math.cos(hGeo);

  // Corrección por refracción atmosférica (relevante cerca del horizonte)
  const hApparent = hTopo > -2 * RAD ? hTopo + astroRefractionRad(hTopo) : hTopo;

  // Ángulo paraláctico (q) — Meeus Ch. 14
  const parallacticAngleRad = Math.atan2(
    Math.sin(H),
    Math.tan(phi) * Math.cos(m.dec) - Math.sin(m.dec) * Math.cos(H),
  );

  // Azimut geográfico [0, 360) con 0° = Norte, 90° = Este, 180° = Sur, 270° = Oeste
  const azRad = azimuthFromSouthRad(H, phi, m.dec) + Math.PI;
  const azimuthDeg = normalizeDegrees(azRad * DEG);

  return {
    altitudeDeg: hApparent * DEG,
    azimuthDeg,
    distanceKm: Math.round(m.distKm),
    parallacticAngleRad,
  };
}

/**
 * Posición lunar completa incluyendo tendencia (subiendo / culminando / bajando)
 * y ángulo de inclinación visual topocéntrica exacta para `RealisticMoonWidget`.
 */
export function getMoonPosition(
  utcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
): MoonPosition {
  const curr = computeInstantMoonAltitudeAzimuth(utcMs, latitudeDeg, longitudeDeg);
  const illum = getMoonIlluminationInfo(utcMs);

  // Evaluar derivada temporal (+5 min / -5 min) para detectar tendencia con precisión
  const deltaMs = 5 * 60_000;
  const prevAlt = computeInstantMoonAltitudeAzimuth(utcMs - deltaMs, latitudeDeg, longitudeDeg).altitudeDeg;
  const nextAlt = computeInstantMoonAltitudeAzimuth(utcMs + deltaMs, latitudeDeg, longitudeDeg).altitudeDeg;
  const slope = nextAlt - prevAlt;

  let trend: AltitudeTrend = 'culminating';
  if (slope > 0.08) trend = 'rising';
  else if (slope < -0.08) trend = 'setting';

  // Ángulo neto de rotación para el disco lunar en Canvas (CW positivo):
  // En RealisticMoonWidget, phase<0.5 (creciente) pinta el limbo brillante a la derecha (-90° CCW)
  // y phase>=0.5 (menguante) a la izquierda (+90° CCW).
  // En el cielo real, la dirección del limbo brillante desde el cenit (CCW) es (chi - q).
  const baseBrightLimbCcw = illum.isWaxing ? -Math.PI / 2 : Math.PI / 2;
  const visualTiltRad = baseBrightLimbCcw - (illum.brightLimbAngleRad - curr.parallacticAngleRad);

  return {
    timestampUtcMs: utcMs,
    altitudeDeg: Number(curr.altitudeDeg.toFixed(2)),
    azimuthDeg: Number(curr.azimuthDeg.toFixed(1)),
    distanceKm: curr.distanceKm,
    parallacticAngleRad: curr.parallacticAngleRad,
    brightLimbAngleRad: illum.brightLimbAngleRad,
    visualTiltRad,
    trend,
  };
}

/**
 * Busca el cruce de un umbral de altitud (en grados) mediante muestreo + bisección exacta
 * dentro de un intervalo [startUtcMs, endUtcMs].
 */
function findAltitudeCrossing(
  startUtcMs: number,
  endUtcMs: number,
  targetDeg: number,
  direction: 'rising' | 'setting',
  fn: (utcMs: number) => number,
): number | null {
  const scanStepMs = 10 * 60_000; // pasos de 10 min
  let prevT = startUtcMs;
  let prevVal = fn(prevT) - targetDeg;

  for (let t = startUtcMs + scanStepMs; t <= endUtcMs; t += scanStepMs) {
    const currVal = fn(t) - targetDeg;
    const crossed =
      direction === 'rising'
        ? prevVal <= 0 && currVal > 0
        : prevVal >= 0 && currVal < 0;

    if (crossed) {
      // Refinamiento por bisección (10 iteraciones -> precisión ~0.6 segundos)
      let lo = prevT;
      let hi = t;
      let loVal = prevVal;
      for (let iter = 0; iter < 10; iter += 1) {
        const mid = Math.round((lo + hi) / 2);
        const midVal = fn(mid) - targetDeg;
        const sameSign = (loVal <= 0 && midVal <= 0) || (loVal >= 0 && midVal >= 0);
        if (sameSign) {
          lo = mid;
          loVal = midVal;
        } else {
          hi = mid;
        }
      }
      return Math.round((lo + hi) / 2);
    }

    prevT = t;
    prevVal = currVal;
  }

  return null;
}

export interface OperationalNightEvents {
  readonly startUtcMs: number;
  readonly endUtcMs: number;
  readonly moonriseUtcMs: number | null;
  readonly moonsetUtcMs: number | null;
  readonly sunriseUtcMs: number | null;
  readonly sunsetUtcMs: number | null;
  readonly nauticalDuskUtcMs: number | null;
  readonly nauticalDawnUtcMs: number | null;
}

/**
 * Calcula los eventos astronómicos clave (salida/puesta lunar, salida/puesta solar y crepúsculos)
 * dentro de una Noche Operativa (12:00 PM local -> 12:00 PM local día siguiente).
 */
export function getOperationalNightEvents(
  startUtcMs: number,
  endUtcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
  twilightThresholdDeg: number = AstronomyConstants.NAUTICAL_TWILIGHT_DEG,
): OperationalNightEvents {
  const moonAlt = (t: number) =>
    computeInstantMoonAltitudeAzimuth(t, latitudeDeg, longitudeDeg).altitudeDeg;
  const sunAlt = (t: number) => getSunAltitudeDeg(t, latitudeDeg, longitudeDeg);

  // El borde superior del disco lunar aparece en el horizonte cuando el centro está a ~ -0.25°
  // (la refracción ya está incluida en computeInstantMoonAltitudeAzimuth)
  const MOON_HORIZON_DEG = -0.25;
  // Horizonte solar estándar (borde superior del Sol + refracción atmosférica: -50' = -0.833°)
  const SUN_HORIZON_DEG = -0.833;

  const moonriseUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    MOON_HORIZON_DEG,
    'rising',
    moonAlt,
  );
  const moonsetUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    MOON_HORIZON_DEG,
    'setting',
    moonAlt,
  );

  const sunriseUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    SUN_HORIZON_DEG,
    'rising',
    sunAlt,
  );
  const sunsetUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    SUN_HORIZON_DEG,
    'setting',
    sunAlt,
  );

  const nauticalDuskUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    twilightThresholdDeg,
    'setting',
    sunAlt,
  );
  const nauticalDawnUtcMs = findAltitudeCrossing(
    startUtcMs,
    endUtcMs,
    twilightThresholdDeg,
    'rising',
    sunAlt,
  );

  return {
    startUtcMs,
    endUtcMs,
    moonriseUtcMs,
    moonsetUtcMs,
    sunriseUtcMs,
    sunsetUtcMs,
    nauticalDuskUtcMs,
    nauticalDawnUtcMs,
  };
}

/**
 * Devuelve el objeto `MoonData` completo para un instante UTC concreto y ubicación.
 * Si se pasan eventos precalculados de la Noche Operativa, se evita recomputarlos en bucles de 96 pasos.
 */
export function getMoonDataAt(
  utcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
  precomputedEvents?: OperationalNightEvents,
  twilightThresholdDeg: number = AstronomyConstants.NAUTICAL_TWILIGHT_DEG,
): MoonData {
  const events =
    precomputedEvents ??
    (() => {
      const bounds = getOperationalNightBounds(new Date(utcMs), true);
      return getOperationalNightEvents(
        bounds.startUtcMs,
        bounds.endUtcMs,
        latitudeDeg,
        longitudeDeg,
        twilightThresholdDeg,
      );
    })();

  const illum = getMoonIlluminationInfo(utcMs);
  const position = getMoonPosition(utcMs, latitudeDeg, longitudeDeg);
  const sunAltitudeDeg = Number(getSunAltitudeDeg(utcMs, latitudeDeg, longitudeDeg).toFixed(2));

  return {
    timestampUtcMs: utcMs,
    illuminationFraction: illum.illuminationFraction,
    illuminationPercent: illum.illuminationPercent,
    phase: illum.phase,
    ageDays: illum.ageDays,
    phaseName: illum.phaseName,
    isWaxing: illum.isWaxing,
    position,
    moonriseUtcMs: events.moonriseUtcMs,
    moonsetUtcMs: events.moonsetUtcMs,
    sunAltitudeDeg,
    nauticalDuskUtcMs: events.nauticalDuskUtcMs,
    nauticalDawnUtcMs: events.nauticalDawnUtcMs,
  };
}

/**
 * Genera la serie astronómica completa (97 puntos, cada 15 min) para toda una Noche Operativa.
 * Se ejecuta en <3ms en dispositivos móviles.
 */
export function computeOperationalNightAstronomySeries(
  startUtcMs: number,
  endUtcMs: number,
  latitudeDeg: number,
  longitudeDeg: number,
  stepMinutes: number = AstronomyConstants.TIME_STEP_MINUTES,
  twilightThresholdDeg: number = AstronomyConstants.NAUTICAL_TWILIGHT_DEG,
): {
  events: OperationalNightEvents;
  series: MoonData[];
} {
  const events = getOperationalNightEvents(
    startUtcMs,
    endUtcMs,
    latitudeDeg,
    longitudeDeg,
    twilightThresholdDeg,
  );

  const stepMs = stepMinutes * 60_000;
  const series: MoonData[] = [];

  for (let t = startUtcMs; t <= endUtcMs; t += stepMs) {
    series.push(getMoonDataAt(t, latitudeDeg, longitudeDeg, events, twilightThresholdDeg));
  }

  return { events, series };
}
