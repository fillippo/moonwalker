import React, { useEffect, useRef, useState } from 'react';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type {
  LunarEclipseVisualState,
  SolarEclipseVisualState,
} from '@/core/utils/celestialEvents';
import type { SolarProximityAssessment } from '@/core/utils/solarProximitySafety';
import type { PrecipitationType, WeatherSeverity } from '@/domain/models';

export interface RealisticMoonWidgetProps {
  /**
   * Ciclo sinódico normalizado (0.0 a 1.0):
   * 0.0 = Luna Nueva, 0.25 = Cuarto Creciente, 0.5 = Luna Llena, 0.75 = Cuarto Menguante
   */
  phase: number;
  /**
   * Rotación topocéntrica neta del disco lunar en radianes (brightLimbAngle - parallacticAngle).
   * Hace que la inclinación de la luna en pantalla coincida con su orientación real en el cielo.
   */
  visualTiltRad?: number;
  /** Altitud lunar actual en grados (si <= 0°, se atenúa indicando bajo horizonte) */
  altitudeDeg?: number;
  /** Altitud solar actual en grados (para simular cielo nocturno estrellado, crepúsculo o cielo diurno azul/gris) */
  sunAltitudeDeg?: number;
  /** Porcentaje de nubosidad total (0 a 100 %) */
  cloudsPercent?: number;
  /** Capas atmosféricas simultáneas (MET Norway complete) para render realista sin duplicar niebla en nubes */
  cloudLowPercent?: number;
  cloudMediumPercent?: number;
  cloudHighPercent?: number;
  fogPercent?: number;
  /** Probabilidad de precipitación (0 a 100 %) */
  precipitationProbabilityPercent?: number;
  /** Precipitación en mm/h */
  precipitationMm?: number;
  /** Velocidad del viento en m/s (modula deriva de nubes e inclinación de gotas/nieve) */
  windSpeedMs?: number;
  /** Temperatura del aire en °C (si es < 0°C, cualquier precipitación se renderiza como nieve) */
  temperatureC?: number;
  /** Visibilidad horizontal en metros (baja visibilidad añade bruma/niebla realista) */
  visibilityMeters?: number;
  /** Condición meteorológica simplificada (rain, sleet, storm, snow, fog, etc.) */
  weatherSeverity?: WeatherSeverity;
  /** Fase física exacta de precipitación (rain, sleet, snow, freezing_rain, none) */
  precipitationType?: PrecipitationType;
  /** Anima suavemente nubes, lluvia y nieve en el visor principal */
  animateAtmosphere?: boolean;
  /** Diámetro visual del disco lunar en px (el aura ocupa un pequeño margen adicional) */
  size?: number;
  /** Ruta opcional de textura fotográfica HD de Luna Llena sobre fondo transparente */
  textureUrl?: string;
  /** Opacidad de la luz cenicienta (Earthshine) en la cara oscura (defecto ~0.075) */
  earthshineOpacity?: number;
  /** Muestra un sutil halo atmosférico proporcional a la iluminación */
  showGlow?: boolean;
  /** Dibuja un sutil arco interno punteado (terminador) cuando nubes densas (>= 60%) tapan miniaturas */
  showCloudyPhaseContour?: boolean;
  /** Estado instantáneo de eclipse lunar (umbra terrestre + Luna de Sangre en tiempo real) */
  eclipseState?: LunarEclipseVisualState | null;
  /** Estado instantáneo de eclipse solar / proximidad Sol–Luna (Sol dibujado detrás de la Luna opaca) */
  solarEclipseState?: SolarEclipseVisualState | null;
  /** Evaluación de proximidad solar fuera de plano (pinta resplandor direccional en el borde del visor) */
  solarProximity?: SolarProximityAssessment | null;
  /** Etiqueta accesible opcional */
  ariaLabel?: string;
}

const TEXTURE_RES = 256;
export const MOON_CLOUD_W = 256;
export const MOON_CLOUD_H = 128;
const CLOUD_W = MOON_CLOUD_W;
const CLOUD_H = MOON_CLOUD_H;

let cachedProceduralAlbedo: Uint8ClampedArray | null = null;
let cachedCloudDensity: Float32Array | null = null;
let cachedCirrusDensity: Float32Array | null = null;

/** Semillas deterministas de partículas de lluvia/nieve (cero allocs por frame) */
interface PrecipParticle {
  readonly x0: number;
  readonly y0: number;
  readonly speed: number;
  readonly length: number;
  readonly alpha: number;
  readonly swayPhase: number;
}

const PRECIP_PARTICLES: readonly PrecipParticle[] = Array.from({ length: 44 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 4.56) * 24634.6345;
  const s3 = Math.sin(i * 39.425 + 7.89) * 19384.2134;
  const s4 = Math.sin(i * 93.117 + 2.34) * 31823.7321;
  const f = (v: number) => v - Math.floor(v);
  return {
    x0: f(s1),
    y0: f(s2),
    speed: 0.78 + f(s3) * 0.55,
    length: 0.72 + f(s4) * 0.65,
    alpha: 0.35 + f(s1 + s3) * 0.5,
    swayPhase: f(s2 + s4) * Math.PI * 2,
  };
});

/** Semillas deterministas de estrellas (siempre renderizadas DETRÁS de la Luna opaca) */
interface SkyStar {
  readonly fx: number;
  readonly fy: number;
  readonly radius: number;
  readonly brightness: number;
  readonly twinkleSpeed: number;
  readonly twinklePhase: number;
  readonly tint: 'white' | 'blue' | 'warm';
  readonly hasGlint: boolean;
}

const SKY_STARS: readonly SkyStar[] = Array.from({ length: 64 }, (_, i) => {
  const f = (v: number) => v - Math.floor(v);
  const a1 = f(Math.sin(i * 41.231 + 0.77) * 43758.5453);
  const a2 = f(Math.sin(i * 97.419 + 2.13) * 29431.8321);
  const a3 = f(Math.sin(i * 19.837 + 5.41) * 18392.4192);
  const a4 = f(Math.sin(i * 63.109 + 8.92) * 36281.9183);
  const isBright = i < 10;
  const isMed = i >= 10 && i < 28;
  return {
    fx: 0.07 + a1 * 0.86,
    fy: 0.08 + a2 * 0.84,
    radius: isBright ? 1.35 + a3 * 0.55 : isMed ? 0.85 + a3 * 0.45 : 0.55 + a3 * 0.3,
    brightness: isBright ? 0.84 + a4 * 0.16 : isMed ? 0.52 + a4 * 0.32 : 0.28 + a4 * 0.28,
    twinkleSpeed: 1.1 + a3 * 1.9,
    twinklePhase: a4 * Math.PI * 2,
    tint: a3 > 0.72 ? 'warm' : a3 < 0.32 ? 'blue' : 'white',
    hasGlint: isBright,
  };
});

/**
 * Aplica un difuminado elíptico suave y sin esquinas visibles para integrar el cielo
 * atmosférico, los cirros y las nubes en la tarjeta sin bordes rectangulares ni cortes bruscos.
 */
function applySoftRectFeatherMask(
  targetCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  _featherXRatio = 0.145,
  _featherYRatio = 0.16,
): void {
  targetCtx.save();
  targetCtx.globalCompositeOperation = 'destination-in';
  // Máscara radial elíptica centrada que cae suavemente a 0 antes del borde exterior
  targetCtx.translate(w * 0.5, h * 0.5);
  targetCtx.scale(Math.max(1, w * 0.5), Math.max(1, h * 0.5));
  const mask = targetCtx.createRadialGradient(0, 0, 0.34, 0, 0, 1.0);
  mask.addColorStop(0, 'rgba(0, 0, 0, 1)');
  mask.addColorStop(0.55, 'rgba(0, 0, 0, 0.96)');
  mask.addColorStop(0.76, 'rgba(0, 0, 0, 0.62)');
  mask.addColorStop(0.90, 'rgba(0, 0, 0, 0.18)');
  mask.addColorStop(1, 'rgba(0, 0, 0, 0)');
  targetCtx.fillStyle = mask;
  targetCtx.fillRect(-1.05, -1.05, 2.1, 2.1);
  targetCtx.restore();
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function mixRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const k = clamp01(t);
  return [
    Math.round(lerp(a[0], b[0], k)),
    Math.round(lerp(a[1], b[1], k)),
    Math.round(lerp(a[2], b[2], k)),
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Calcula la paleta cenit / centro / horizonte de la atmósfera terrestre entre el observador y la Luna.
 * Incorpora crepúsculo realista (ámbar/melocotón/rosa al horizonte y cobalto arriba), cielo diurno azul o gris
 * y oscurecimiento progresivo durante eclipses solares profundos / totalidad.
 */
function resolveSkyPalette(
  sunAltitudeDeg: number,
  cloudsPercent: number,
  isStorm: boolean,
  nightVision: boolean,
  solarEclipseObscuration = 0,
): {
  top: [number, number, number];
  mid: [number, number, number];
  bottom: [number, number, number];
  alpha: number;
} {
  const cov = clamp01(cloudsPercent / 100);
  // Durante un eclipse solar profundo (>70% ocultación), el cielo diurno cae rápidamente a crepúsculo/noche
  const eclipseDarkening =
    solarEclipseObscuration > 0.65
      ? Math.pow(clamp01((solarEclipseObscuration - 0.65) / 0.35), 1.65)
      : solarEclipseObscuration * 0.14;

  if (nightVision) {
    if (sunAltitudeDeg <= -12) {
      return { top: [0, 0, 0], mid: [4, 0, 1], bottom: [8, 1, 2], alpha: 0.80 };
    }
    const dayAmt = clamp01((sunAltitudeDeg + 12) / 30) * (1 - eclipseDarkening * 0.85);
    const top: [number, number, number] = [
      Math.round(lerp(5, 34, dayAmt)),
      Math.round(lerp(1, 5, dayAmt)),
      Math.round(lerp(1, 6, dayAmt)),
    ];
    const bottom: [number, number, number] = [
      Math.round(lerp(10, 52, dayAmt)),
      Math.round(lerp(2, 8, dayAmt)),
      Math.round(lerp(2, 9, dayAmt)),
    ];
    return { top, mid: mixRgb(top, bottom, 0.5), bottom, alpha: lerp(0.84, 0.92, dayAmt) };
  }

  let clearTop: [number, number, number];
  let clearMid: [number, number, number];
  let clearBot: [number, number, number];

  if (sunAltitudeDeg <= -12) {
    // Noche cerrada despejada: índigo cósmico profundo
    clearTop = [4, 10, 26];
    clearMid = [8, 18, 42];
    clearBot = [13, 27, 56];
  } else if (sunAltitudeDeg <= -6) {
    // Crepúsculo náutico (-12° a -6°): azul cobalto arriba, malva/terracota cálido suave al horizonte
    const t = clamp01((sunAltitudeDeg + 12) / 6);
    clearTop = mixRgb([4, 10, 26], [22, 42, 88], t);
    clearMid = mixRgb([8, 18, 42], [68, 72, 114], t);
    clearBot = mixRgb([13, 27, 56], [156, 86, 86], t);
  } else if (sunAltitudeDeg <= 1) {
    // Crepúsculo civil (-6° a +1°, como la foto real del usuario): transición luminosa gris-dorada / albaricoque / carmín al horizonte
    const t = clamp01((sunAltitudeDeg + 6) / 7);
    clearTop = mixRgb([22, 42, 88], [94, 108, 126], t);
    clearMid = mixRgb([68, 72, 114], [184, 132, 96], t);
    clearBot = mixRgb([156, 86, 86], [218, 128, 78], t);
  } else if (sunAltitudeDeg <= 8) {
    // Hora Dorada temprana (+1° a +8°): cielo azul claro arriba con horizonte dorado
    const t = clamp01((sunAltitudeDeg - 1) / 7);
    clearTop = mixRgb([94, 108, 126], [42, 124, 214], t);
    clearMid = mixRgb([184, 132, 96], [108, 162, 224], t);
    clearBot = mixRgb([218, 128, 78], [218, 196, 172], t);
  } else {
    // Día solar pleno: azul celeste luminoso proporcional a la altura del Sol
    const t = clamp01((sunAltitudeDeg - 8) / 34);
    clearTop = mixRgb([42, 124, 214], [38, 128, 224], t);
    clearMid = mixRgb([108, 162, 224], [84, 166, 238], t);
    clearBot = mixRgb([218, 196, 172], [156, 208, 248], Math.min(1, t * 2.1));
  }

  // En eclipse solar total o muy profundo, el cielo azul cae a un crepúsculo índigo-ámbar sobrecogedor
  if (eclipseDarkening > 0.01) {
    const ecTop: [number, number, number] = [6, 14, 34];
    const ecMid: [number, number, number] = [14, 24, 52];
    const ecBot: [number, number, number] = [56, 44, 62];
    clearTop = mixRgb(clearTop, ecTop, eclipseDarkening * 0.94);
    clearMid = mixRgb(clearMid, ecMid, eclipseDarkening * 0.92);
    clearBot = mixRgb(clearBot, ecBot, eclipseDarkening * 0.88);
  }

  const dayWeight = smoothstep(-6, 8, sunAltitudeDeg) * (1 - eclipseDarkening * 0.85);
  const overcastTop: [number, number, number] = isStorm
    ? mixRgb([12, 18, 30], [72, 82, 96], dayWeight)
    : mixRgb([14, 22, 38], [116, 128, 142], dayWeight);
  const overcastMid: [number, number, number] = isStorm
    ? mixRgb([18, 26, 40], [90, 100, 114], dayWeight)
    : mixRgb([20, 30, 48], [140, 151, 165], dayWeight);
  const overcastBot: [number, number, number] = isStorm
    ? mixRgb([24, 34, 50], [108, 118, 132], dayWeight)
    : mixRgb([26, 38, 58], [162, 172, 184], dayWeight);

  const skyGreyMix = smoothstep(0.42, 0.96, cov) * (isStorm ? 1.0 : 0.92);

  return {
    top: mixRgb(clearTop, overcastTop, skyGreyMix),
    mid: mixRgb(clearMid, overcastMid, skyGreyMix),
    bottom: mixRgb(clearBot, overcastBot, skyGreyMix),
    alpha: lerp(0.90, 0.98, dayWeight),
  };
}

function createSkyLinearGradient(
  targetCtx: CanvasRenderingContext2D,
  totalH: number,
  sky: {
    top: [number, number, number];
    mid: [number, number, number];
    bottom: [number, number, number];
    alpha: number;
  },
  alphaOverride?: number,
): CanvasGradient {
  const a = alphaOverride ?? sky.alpha;
  const g = targetCtx.createLinearGradient(0, 0, 0, totalH);
  g.addColorStop(0, `rgba(${sky.top[0]}, ${sky.top[1]}, ${sky.top[2]}, ${a})`);
  g.addColorStop(0.55, `rgba(${sky.mid[0]}, ${sky.mid[1]}, ${sky.mid[2]}, ${a})`);
  g.addColorStop(1, `rgba(${sky.bottom[0]}, ${sky.bottom[1]}, ${sky.bottom[2]}, ${a})`);
  return g;
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function tileableNoiseX(x: number, y: number, periodX: number): number {
  const ix0 = ((Math.floor(x) % periodX) + periodX) % periodX;
  const ix1 = (ix0 + 1) % periodX;
  const iy = Math.floor(y);
  const fx = x - Math.floor(x);
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix0, iy);
  const b = hash2D(ix1, iy);
  const c = hash2D(ix0, iy + 1);
  const d = hash2D(ix1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

function getSeamlessCloudDensity(): Float32Array {
  if (cachedCloudDensity) return cachedCloudDensity;

  const field = new Float32Array(CLOUD_W * CLOUD_H);
  for (let y = 0; y < CLOUD_H; y += 1) {
    const ny = y / CLOUD_H;
    const vertFade = Math.pow(Math.sin(ny * Math.PI), 0.75);

    for (let x = 0; x < CLOUD_W; x += 1) {
      const nx = x / CLOUD_W;
      // Ligero domain warping periódico en X para romper formas geométricas y dar bordes algodonosos
      const warpX = (tileableNoiseX(nx * 2 + 3.7, ny * 3.1 + 0.9, 2) - 0.5) * 0.14;
      const warpY = (tileableNoiseX(nx * 2 + 9.2, ny * 3.1 + 5.4, 2) - 0.5) * 0.12;
      const wx = ((nx + warpX) % 1 + 1) % 1;
      const wy = Math.max(0, Math.min(1, ny + warpY));

      const n1 = tileableNoiseX(wx * 4, wy * 6.5 + 1.3, 4);
      const n2 = tileableNoiseX(wx * 8 + 1.7, wy * 13.0 + 4.1, 8);
      const n3 = tileableNoiseX(wx * 16 + 3.1, wy * 26.0 + 8.7, 16);
      const n4 = tileableNoiseX(wx * 32 + 5.9, wy * 48.0 + 2.4, 32);

      const raw = n1 * 0.48 + n2 * 0.28 + n3 * 0.15 + n4 * 0.09;
      field[y * CLOUD_W + x] = Math.max(0, Math.min(1, raw * (0.42 + 0.58 * vertFade)));
    }
  }

  cachedCloudDensity = field;
  return field;
}

/**
 * Campo procedural periódico de cirros fibrosos ("mare's tails" / cirrus fibratus):
 * estira el ruido horizontalmente y le aplica domain warping en 2 ejes con crestas finas
 * para producir velos de cristales de hielo orgánicos en lugar de elipses planas.
 */
function getSeamlessCirrusDensity(): Float32Array {
  if (cachedCirrusDensity) return cachedCirrusDensity;

  const field = new Float32Array(CLOUD_W * CLOUD_H);
  for (let y = 0; y < CLOUD_H; y += 1) {
    const ny = y / CLOUD_H;
    const vertFade = Math.pow(Math.sin(ny * Math.PI), 0.9);

    for (let x = 0; x < CLOUD_W; x += 1) {
      const nx = x / CLOUD_W;
      // Dos campos de curvatura lentos para simular cizalladura del viento en altura
      const wx1 = (tileableNoiseX(nx * 2 + 1.3, ny * 2.8 + 2.1, 2) - 0.5) * 0.18;
      const wy1 = (tileableNoiseX(nx * 2 + 7.4, ny * 3.2 + 0.5, 2) - 0.5) * 0.16;
      const shear = ny * 0.14;
      const wx = (((nx + wx1 + shear) % 1) + 1) % 1;
      const wy = Math.max(0, Math.min(1, ny + wy1));

      // Filamentos largos y finos (alta relación de aspecto horizontal)
      const f1 = tileableNoiseX(wx * 3, wy * 11.0 + 1.7, 3);
      const f2 = tileableNoiseX(wx * 6 + 2.9, wy * 22.0 + 5.3, 6);
      const f3 = tileableNoiseX(wx * 12 + 5.1, wy * 38.0 + 9.4, 12);

      // Envolvente de parches amplios para dejar cielos estrellados despejados entre los velos
      const macroMask = smoothstep(
        0.34,
        0.74,
        tileableNoiseX(wx * 2 + 4.8, wy * 4.2 + 3.6, 2),
      );

      // Crestas fibrosas ("ridged noise") suaves + velo translúcido secundario
      const ridge1 = Math.pow(Math.max(0, 1 - Math.abs(f1 * 2 - 1)), 2.4);
      const ridge2 = Math.pow(Math.max(0, 1 - Math.abs(f2 * 2 - 1)), 2.0);
      const wisps = (ridge1 * 0.58 + ridge2 * 0.28 + f3 * 0.14) * macroMask;

      field[y * CLOUD_W + x] = Math.max(0, Math.min(1, wisps * vertFade));
    }
  }

  cachedCirrusDensity = field;
  return field;
}

function buildCirrusLayerCanvas(
  targetCanvas: HTMLCanvasElement,
  cirrusFactor: number,
  illumination: number,
  nightVision: boolean,
  daylightFactor: number,
  twilightFactor: number,
): void {
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  const density = getSeamlessCirrusDensity();
  const img = ctx.createImageData(CLOUD_W, CLOUD_H);
  const out = img.data;

  // Escala suave según cobertura real de cirros (ej. 47% -> velos finos semitransparentes)
  const cf = clamp01(cirrusFactor);
  const threshold = 0.28 - cf * 0.16;
  const maxAlpha = nightVision
    ? 0.16 + cf * 0.22
    : daylightFactor > 0.35
      ? 0.28 + cf * 0.36
      : 0.16 + cf * 0.28;

  for (let y = 0; y < CLOUD_H; y += 1) {
    for (let x = 0; x < CLOUD_W; x += 1) {
      const i = y * CLOUD_W + x;
      const d = density[i];
      const mask = smoothstep(threshold, 0.72, d);
      if (mask <= 0.004) continue;

      const idx = i * 4;
      let r: number;
      let g: number;
      let b: number;
      if (nightVision) {
        r = 152 + mask * 34;
        g = 38 + mask * 10;
        b = 36 + mask * 10;
      } else {
        const lumBoost = 0.35 + 0.65 * Math.max(illumination * 0.75, daylightFactor);
        const nightR = 132 + mask * 58 * lumBoost;
        const nightG = 152 + mask * 62 * lumBoost;
        const nightB = 192 + mask * 54 * lumBoost;
        const dayR = 236 + mask * 18;
        const dayG = 242 + mask * 13;
        const dayB = 252 + mask * 3;
        const twR = 222;
        const twG = 198;
        const twB = 192;
        r = lerp(lerp(nightR, twR, twilightFactor * 0.55), dayR, daylightFactor);
        g = lerp(lerp(nightG, twG, twilightFactor * 0.55), dayG, daylightFactor);
        b = lerp(lerp(nightB, twB, twilightFactor * 0.55), dayB, daylightFactor);
      }

      out[idx] = Math.max(0, Math.min(255, Math.round(r)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      out[idx + 3] = Math.max(0, Math.min(255, Math.round(mask * maxAlpha * 255)));
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function getProceduralLunarAlbedo(): Uint8ClampedArray {
  if (cachedProceduralAlbedo) return cachedProceduralAlbedo;

  const data = new Uint8ClampedArray(TEXTURE_RES * TEXTURE_RES * 4);
  const half = TEXTURE_RES / 2;

  const maria = [
    { x: -0.34, y: -0.14, rx: 0.34, ry: 0.44, depth: 0.30 },
    { x: -0.18, y: -0.36, rx: 0.28, ry: 0.24, depth: 0.34 },
    { x: 0.14, y: -0.30, rx: 0.21, ry: 0.19, depth: 0.31 },
    { x: 0.31, y: -0.08, rx: 0.22, ry: 0.20, depth: 0.33 },
    { x: 0.46, y: 0.10, rx: 0.18, ry: 0.20, depth: 0.27 },
    { x: 0.62, y: -0.18, rx: 0.13, ry: 0.11, depth: 0.32 },
    { x: -0.16, y: 0.25, rx: 0.22, ry: 0.18, depth: 0.24 },
    { x: 0.20, y: 0.22, rx: 0.15, ry: 0.14, depth: 0.21 },
    { x: 0.02, y: -0.62, rx: 0.32, ry: 0.11, depth: 0.24 },
  ];

  const craters = [
    { x: -0.10, y: 0.62, r: 0.085, bright: 0.24, rayReach: 0.62 },
    { x: -0.26, y: -0.06, r: 0.075, bright: 0.20, rayReach: 0.36 },
    { x: -0.49, y: -0.08, r: 0.055, bright: 0.16, rayReach: 0.25 },
    { x: -0.62, y: -0.34, r: 0.048, bright: 0.18, rayReach: 0.18 },
    { x: 0.06, y: -0.02, r: 0.06, bright: 0.09, rayReach: 0.0 },
    { x: 0.34, y: 0.44, r: 0.08, bright: 0.11, rayReach: 0.0 },
    { x: -0.40, y: 0.40, r: 0.07, bright: 0.10, rayReach: 0.0 },
  ];

  for (let py = 0; py < TEXTURE_RES; py += 1) {
    for (let px = 0; px < TEXTURE_RES; px += 1) {
      const idx = (py * TEXTURE_RES + px) * 4;
      const nx = (px + 0.5 - half) / half;
      const ny = (py + 0.5 - half) / half;
      const r2 = nx * nx + ny * ny;

      if (r2 > 1.0) {
        data[idx + 3] = 0;
        continue;
      }

      const nz = Math.sqrt(Math.max(0, 1 - r2));
      const sx = nx / (0.65 + 0.35 * nz);
      const sy = ny / (0.65 + 0.35 * nz);

      const macroNoise = fbm(sx * 3.4 + 4.2, sy * 3.4 + 1.9, 4);
      const microNoise = fbm(sx * 14.0 + 11.3, sy * 14.0 + 7.1, 3);

      let albedo = 0.72 + (macroNoise - 0.5) * 0.24 + (microNoise - 0.5) * 0.13;

      for (const m of maria) {
        const dx = (nx - m.x) / m.rx;
        const dy = (ny - m.y) / m.ry;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const edgeJitter = (macroNoise - 0.5) * 0.42;
        if (dist + edgeJitter < 1.0) {
          const influence = Math.max(0, 1 - (dist + edgeJitter));
          const smooth = influence * influence * (3 - 2 * influence);
          albedo -= m.depth * smooth;
        }
      }

      for (const c of craters) {
        const dx = nx - c.x;
        const dy = ny - c.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < c.r * 1.45) {
          const rim = Math.exp(-Math.pow((d - c.r * 0.78) / (c.r * 0.26), 2));
          const bowl = d < c.r * 0.65 ? -0.07 * (1 - d / (c.r * 0.65)) : 0;
          albedo += rim * c.bright + bowl;
        }
        if (c.rayReach > 0 && d > c.r * 0.5 && d < c.rayReach) {
          const angle = Math.atan2(dy, dx);
          const rayPattern = Math.pow(0.5 + 0.5 * Math.sin(angle * 7 + c.x * 13), 4);
          const fade = 1 - d / c.rayReach;
          albedo += rayPattern * fade * c.bright * 0.48;
        }
      }

      const limb = 0.84 + 0.16 * Math.pow(nz, 0.35);
      albedo = Math.max(0.24, Math.min(0.98, albedo * limb));

      data[idx] = Math.round(Math.min(255, albedo * 246));
      data[idx + 1] = Math.round(Math.min(255, albedo * 241));
      data[idx + 2] = Math.round(Math.min(255, albedo * 230));
      data[idx + 3] = 255;
    }
  }

  cachedProceduralAlbedo = data;
  return data;
}

function extractImageAlbedo(img: HTMLImageElement): Uint8ClampedArray {
  const off = document.createElement('canvas');
  off.width = TEXTURE_RES;
  off.height = TEXTURE_RES;
  const ctx = off.getContext('2d');
  if (!ctx) return getProceduralLunarAlbedo();
  ctx.drawImage(img, 0, 0, TEXTURE_RES, TEXTURE_RES);
  return ctx.getImageData(0, 0, TEXTURE_RES, TEXTURE_RES).data;
}

export function buildCloudLayerCanvas(
  targetCanvas: HTMLCanvasElement,
  cloudsPercent: number,
  illumination: number,
  isStorm: boolean,
  nightVision: boolean,
  daylightFactor: number,
  twilightFactor: number,
): void {
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  const density = getSeamlessCloudDensity();
  const img = ctx.createImageData(CLOUD_W, CLOUD_H);
  const out = img.data;

  const cov = Math.max(0, Math.min(1, cloudsPercent / 100));
  // Umbral recalibrado frente al rango real del ruido fBm (~0.28..0.76):
  // - 25-30 % ya dibuja jirones nubosos visibles cruzando la Luna
  // - 60-70 % cubre de forma inequívoca gran parte del encuadre lunar
  // - 90-100 % forma un manto denso y continuo
  const threshold = 0.67 - cov * 0.50;
  const softness = 0.20 + (1 - cov) * 0.08;
  const maxOpacity = Math.min(0.96, 0.42 + cov * 0.54 + (isStorm ? 0.08 : 0));

  for (let y = 0; y < CLOUD_H; y += 1) {
    for (let x = 0; x < CLOUD_W; x += 1) {
      const i = y * CLOUD_W + x;
      const d = density[i];
      const idx = i * 4;

      const alphaMask = smoothstep(threshold - softness * 0.5, threshold + softness, d);
      if (alphaMask <= 0.004) {
        out[idx + 3] = 0;
        continue;
      }

      const thinEdge = Math.sin(Math.min(1, alphaMask) * Math.PI);
      const coreThickness = alphaMask * alphaMask;
      const backlit =
        thinEdge * (0.28 + 0.72 * illumination) * (1 - cov * 0.35) * (isStorm ? 0.75 : 1);

      let r: number;
      let g: number;
      let b: number;

      if (nightVision) {
        r = 10 + backlit * 82 + (1 - coreThickness) * 14 + daylightFactor * 22;
        g = 2 + backlit * 15 + daylightFactor * 3;
        b = 3 + backlit * 13 + daylightFactor * 3;
      } else {
        const stormDark = isStorm ? 0.72 : 1;
        const nightR = (11 + (1 - coreThickness) * 26) * stormDark + backlit * 185;
        const nightG = (21 + (1 - coreThickness) * 38) * stormDark + backlit * 188;
        const nightB = (45 + (1 - coreThickness) * 56) * stormDark + backlit * 192;

        const overcastMix = smoothstep(0.60, 0.96, cov);
        const dayBrightCore = isStorm ? 96 : lerp(214, 146, overcastMix);
        const dayBrightEdge = isStorm ? 148 : lerp(252, 186, overcastMix);
        const dayShade = lerp(dayBrightEdge, dayBrightCore, coreThickness);
        const dayR = dayShade * (isStorm ? 0.94 : 0.99);
        const dayG = dayShade * (isStorm ? 0.97 : 1.0);
        const dayB = Math.min(255, dayShade * (isStorm ? 1.04 : 1.02));

        // Nubes crepusculares con bordes cálidos dorados/rosados
        const twiR = lerp(48, 148, 1 - coreThickness) + thinEdge * 105;
        const twiG = lerp(44, 102, 1 - coreThickness) + thinEdge * 70;
        const twiB = lerp(66, 108, 1 - coreThickness) + thinEdge * 42;

        const baseR = lerp(nightR, dayR, daylightFactor);
        const baseG = lerp(nightG, dayG, daylightFactor);
        const baseB = lerp(nightB, dayB, daylightFactor);

        r = lerp(baseR, twiR, twilightFactor * 0.80);
        g = lerp(baseG, twiG, twilightFactor * 0.80);
        b = lerp(baseB, twiB, twilightFactor * 0.80);
      }

      out[idx] = Math.max(0, Math.min(255, Math.round(r)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      out[idx + 3] = Math.round(Math.min(1, alphaMask * maxOpacity) * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
}

function resolvePrecipitationVisual(
  precipitationMm: number,
  precipitationProbabilityPercent: number,
  severity: WeatherSeverity,
  temperatureC = 10,
  precipitationType?: PrecipitationType,
): { kind: 'none' | 'rain' | 'sleet' | 'snow' | 'freezing_rain'; intensity: number; isStorm: boolean } {
  const isStorm = severity === 'storm';
  const hasAnyPrecip =
    severity === 'rain' ||
    severity === 'sleet' ||
    severity === 'snow' ||
    isStorm ||
    (precipitationType !== undefined && precipitationType !== 'none') ||
    precipitationMm >= 0.05 ||
    precipitationProbabilityPercent >= 45;

  if (!hasAnyPrecip) {
    return { kind: 'none', intensity: 0, isStorm: false };
  }

  const mmFactor = Math.min(1, Math.sqrt(Math.max(0, precipitationMm) / 2.6));
  const popFactor = Math.max(0, (precipitationProbabilityPercent - 20) / 80);

  if (precipitationType === 'freezing_rain') {
    return {
      kind: 'freezing_rain',
      intensity: Math.max(0.45, Math.min(1, Math.max(mmFactor, popFactor * 0.78))),
      isStorm,
    };
  }

  if (precipitationType === 'sleet' || severity === 'sleet') {
    return {
      kind: 'sleet',
      intensity: Math.max(0.38, Math.min(1, Math.max(mmFactor, popFactor * 0.78))),
      isStorm,
    };
  }

  if (
    precipitationType === 'snow' ||
    severity === 'snow' ||
    (temperatureC < 0 && !isStorm)
  ) {
    return {
      kind: 'snow',
      intensity: Math.max(0.36, Math.min(1, Math.max(mmFactor, popFactor * 0.78))),
      isStorm: false,
    };
  }

  const base = isStorm ? 0.78 : severity === 'rain' ? 0.42 : 0.22;
  return {
    kind: temperatureC < 0 ? 'snow' : 'rain',
    intensity: Math.max(base, Math.min(1, Math.max(mmFactor, popFactor * 0.74))),
    isStorm,
  };
}

/**
 * Dibuja el Sol (y corona solar / anillo de diamantes durante eclipses) en el plano celeste DETRÁS de la Luna.
 */
function drawSunBehindMoon(
  sCtx: CanvasRenderingContext2D,
  sunX: number,
  sunY: number,
  sunR: number,
  obscuration: number,
  stage: SolarEclipseVisualState['stage'],
  nightVision: boolean,
  tSec: number,
): void {
  const isTotalLike = stage === 'total' || obscuration >= 0.985;
  const isDeepPartial = obscuration >= 0.85;

  // 1. Corona solar perlada (visible en totalidad y eclipses parciales muy profundos >90%)
  if (obscuration >= 0.88 || stage === 'total') {
    const coronaStrength = stage === 'total' ? 1.0 : clamp01((obscuration - 0.88) / 0.12);
    const outerR = sunR * (2.55 + 0.12 * Math.sin(tSec * 1.4));
    const coronaGrad = sCtx.createRadialGradient(sunX, sunY, sunR * 0.92, sunX, sunY, outerR);
    if (nightVision) {
      coronaGrad.addColorStop(0, `rgba(235, 78, 66, ${(0.88 * coronaStrength).toFixed(2)})`);
      coronaGrad.addColorStop(0.35, `rgba(186, 44, 40, ${(0.42 * coronaStrength).toFixed(2)})`);
      coronaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      coronaGrad.addColorStop(0, `rgba(255, 252, 242, ${(0.95 * coronaStrength).toFixed(2)})`);
      coronaGrad.addColorStop(0.24, `rgba(220, 236, 255, ${(0.58 * coronaStrength).toFixed(2)})`);
      coronaGrad.addColorStop(0.58, `rgba(168, 204, 248, ${(0.22 * coronaStrength).toFixed(2)})`);
      coronaGrad.addColorStop(1, 'rgba(20, 40, 88, 0)');
    }
    sCtx.fillStyle = coronaGrad;
    sCtx.beginPath();
    sCtx.arc(sunX, sunY, outerR, 0, Math.PI * 2);
    sCtx.fill();

    // Penachos coronales ecuatoriales suaves
    sCtx.save();
    sCtx.translate(sunX, sunY);
    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2 + 0.25;
      sCtx.save();
      sCtx.rotate(ang);
      const len = sunR * (k % 2 === 0 ? 2.45 : 1.85);
      const w = sunR * 0.42;
      const sg = sCtx.createLinearGradient(sunR * 0.9, 0, len, 0);
      if (nightVision) {
        sg.addColorStop(0, `rgba(220, 68, 58, ${(0.36 * coronaStrength).toFixed(2)})`);
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        sg.addColorStop(0, `rgba(244, 248, 255, ${(0.42 * coronaStrength).toFixed(2)})`);
        sg.addColorStop(1, 'rgba(168, 204, 248, 0)');
      }
      sCtx.fillStyle = sg;
      sCtx.beginPath();
      sCtx.moveTo(sunR * 0.85, -w * 0.55);
      sCtx.quadraticCurveTo(len * 0.65, -w * 0.2, len, 0);
      sCtx.quadraticCurveTo(len * 0.65, w * 0.2, sunR * 0.85, w * 0.55);
      sCtx.closePath();
      sCtx.fill();
      sCtx.restore();
    }
    sCtx.restore();

    // Cromosfera rosada sutil en el borde lunar en totalidad
    if (isTotalLike && !nightVision) {
      sCtx.strokeStyle = 'rgba(255, 118, 152, 0.72)';
      sCtx.lineWidth = Math.max(1.2, sunR * 0.045);
      sCtx.beginPath();
      sCtx.arc(sunX, sunY, sunR * 1.02, 0, Math.PI * 2);
      sCtx.stroke();
    }
  }

  // 2. Halo solar atmosférico (se reduce al ocultarse la fotosfera)
  const glareFactor = 1 - Math.pow(obscuration, 2.2) * 0.85;
  const glareR = sunR * (isDeepPartial ? 1.8 : 2.3);
  const glareGrad = sCtx.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, glareR);
  if (nightVision) {
    glareGrad.addColorStop(0, `rgba(235, 82, 68, ${(0.65 * glareFactor).toFixed(2)})`);
    glareGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    glareGrad.addColorStop(0, `rgba(255, 244, 196, ${(0.88 * glareFactor).toFixed(2)})`);
    glareGrad.addColorStop(0.45, `rgba(255, 212, 118, ${(0.38 * glareFactor).toFixed(2)})`);
    glareGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
  }
  sCtx.fillStyle = glareGrad;
  sCtx.beginPath();
  sCtx.arc(sunX, sunY, glareR, 0, Math.PI * 2);
  sCtx.fill();

  // 3. Fotosfera solar con oscurecimiento al limbo realista
  const sunDiscGrad = sCtx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR);
  if (nightVision) {
    sunDiscGrad.addColorStop(0, '#FF7B6B');
    sunDiscGrad.addColorStop(0.75, '#E0483E');
    sunDiscGrad.addColorStop(1, '#9E241E');
  } else {
    sunDiscGrad.addColorStop(0, '#FFFDF5');
    sunDiscGrad.addColorStop(0.72, '#FFF2B8');
    sunDiscGrad.addColorStop(0.94, '#FCD34D');
    sunDiscGrad.addColorStop(1, '#F59E0B');
  }
  sCtx.fillStyle = sunDiscGrad;
  sCtx.beginPath();
  sCtx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  sCtx.fill();
}

export const RealisticMoonWidget: React.FC<RealisticMoonWidgetProps> = ({
  phase,
  visualTiltRad = 0,
  altitudeDeg = 30,
  sunAltitudeDeg = -25,
  cloudsPercent = 0,
  cloudLowPercent,
  cloudMediumPercent,
  cloudHighPercent,
  fogPercent,
  precipitationProbabilityPercent = 0,
  precipitationMm = 0,
  windSpeedMs = 2,
  temperatureC = 10,
  visibilityMeters = 12_000,
  weatherSeverity = 'clear',
  precipitationType,
  animateAtmosphere = true,
  size = 136,
  textureUrl = '/images/moon_full_hd.png',
  earthshineOpacity = 0.075,
  showGlow = true,
  showCloudyPhaseContour = false,
  eclipseState = null,
  solarEclipseState = null,
  solarProximity = null,
  ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadedSphereRef = useRef<HTMLCanvasElement | null>(null);
  const moonCompositeRef = useRef<HTMLCanvasElement | null>(null);
  const cloudLayerRef = useRef<HTMLCanvasElement | null>(null);
  const cirrusLayerRef = useRef<HTMLCanvasElement | null>(null);
  const skyBufferRef = useRef<HTMLCanvasElement | null>(null);
  const atmosphereBufferRef = useRef<HTMLCanvasElement | null>(null);

  const lastShadedKeyRef = useRef<string>('');
  const lastCloudKeyRef = useRef<string>('');
  const lastCirrusKeyRef = useRef<string>('');
  const animTimeRef = useRef<number>(0);

  const [photoAlbedo, setPhotoAlbedo] = useState<Uint8ClampedArray | null>(null);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  useEffect(() => {
    if (!textureUrl) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled && img.naturalWidth > 0) {
        setPhotoAlbedo(extractImageAlbedo(img));
      }
    };
    img.onerror = () => {
      if (!cancelled) setPhotoAlbedo(null);
    };
    img.src = textureUrl;

    return () => {
      cancelled = true;
    };
  }, [textureUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const showSkyBackdrop = showGlow && size >= 64;
    const padX = showSkyBackdrop ? Math.round(size * 0.30) : showGlow ? Math.round(size * 0.24) : 8;
    const padY = showSkyBackdrop ? Math.round(size * 0.17) : showGlow ? Math.round(size * 0.24) : 8;
    const totalW = size + padX * 2;
    const totalH = size + padY * 2;
    const clampedClouds = Math.max(0, Math.min(100, cloudsPercent));
    const precip = resolvePrecipitationVisual(
      precipitationMm,
      precipitationProbabilityPercent,
      weatherSeverity,
      temperatureC,
      precipitationType,
    );
    const hasCloudLayerData =
      typeof cloudLowPercent === 'number' ||
      typeof cloudMediumPercent === 'number' ||
      typeof cloudHighPercent === 'number';
    const rawFogPct = Math.max(0, Math.min(100, fogPercent ?? 0));
    const fogFromVis =
      weatherSeverity === 'fog'
        ? Math.max(0.45, Math.min(0.88, 1 - visibilityMeters / 6_000))
        : visibilityMeters < 5_000
          ? Math.max(0, Math.min(0.55, ((5_000 - visibilityMeters) / 5_000) * 0.55))
          : 0;
    const fogFromProp = rawFogPct >= 10 ? Math.min(0.92, (rawFogPct / 100) * 0.9) : 0;
    const fogFactor = Math.max(fogFromVis, fogFromProp);

    const cirrusPct = Math.max(0, Math.min(100, cloudHighPercent ?? 0));
    const cirrusFactor = cirrusPct >= 12 ? cirrusPct / 100 : 0;

    // Descontar la niebla de la nube baja para que la niebla pura se pinte como velo lechoso + halo.
    // Si solo llegó `fogPercent = 0` sin capas low/med/high (MET Norway días +3..+9) o si el total
    // `cloudsPercent` supera claramente las capas explícitas, usar siempre la nubosidad real para
    // evitar que un 68 % de nubes se dibuje como cielo despejado.
    const denseCloudsPct = hasCloudLayerData
      ? (() => {
          const lowNoFog = Math.max(0, (cloudLowPercent ?? 0) - rawFogPct);
          const med = Math.max(0, Math.min(100, cloudMediumPercent ?? 0));
          const explicitDense = Math.max(
            0,
            Math.min(100, 100 * (1 - (1 - lowNoFog / 100) * (1 - med / 100))),
          );
          const combined = Math.max(
            0,
            Math.min(100, 100 * (1 - (1 - lowNoFog / 100) * (1 - med / 100) * (1 - cirrusPct / 100))),
          );
          const unexplained = Math.max(0, clampedClouds - Math.max(combined, rawFogPct));
          return unexplained >= 15 ? Math.max(explicitDense, unexplained) : explicitDense;
        })()
      : Math.max(0, clampedClouds - Math.round(rawFogPct * 0.85));

    if (canvas.width !== Math.round(totalW * dpr) || canvas.height !== Math.round(totalH * dpr)) {
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
    }

    const normPhase = ((phase % 1) + 1) % 1;
    const illumination = (1 - Math.cos(2 * Math.PI * normPhase)) / 2;
    const solarObscuration = solarEclipseState?.isNearSun ? solarEclipseState.obscuration : 0;
    const isSolarEclipseActive = Boolean(
      solarEclipseState?.isNearSun &&
        (solarEclipseState.stage === 'partial' ||
          solarEclipseState.stage === 'annular' ||
          solarEclipseState.stage === 'total' ||
          solarEclipseState.stage === 'near_conjunction'),
    );

    const daylightFactor =
      smoothstep(-4, 9, sunAltitudeDeg) * (1 - clamp01((solarObscuration - 0.72) / 0.28) * 0.92);
    const twilightFactor =
      sunAltitudeDeg > -13 && sunAltitudeDeg < 7
        ? Math.sin(clamp01((sunAltitudeDeg + 13) / 20) * Math.PI)
        : 0;
    // Las estrellas aparecen de noche, en crepúsculo tardío y durante la totalidad de un eclipse solar
    const eclipseStarBoost =
      solarObscuration > 0.92 ? clamp01((solarObscuration - 0.92) / 0.08) * 0.85 : 0;
    const starSkyFactor = Math.max(smoothstep(-3, -12, sunAltitudeDeg), eclipseStarBoost);

    // Calidez atmosférica cuando la Luna está baja sobre el horizonte (< 14°), típica en salidas/puestas y crepúsculo
    const horizonWarmth =
      altitudeDeg > -2 && altitudeDeg < 14
        ? clamp01(1 - Math.max(0, altitudeDeg) / 14) * (nightVision ? 0 : 1)
        : 0;
    // Luz cenicienta: visible solo cuando el cielo está oscuro; desaparece en crepúsculo luminoso y de día
    const effectiveEarthshine =
      showSkyBackdrop && !nightVision
        ? earthshineOpacity * clamp01(1 - daylightFactor * 1.15 - twilightFactor * 0.78)
        : earthshineOpacity;

    // 1. Esfera lunar sombreada (solo la luz emitida/reflejada por la Luna; la atmósfera se compone físicamente aparte)
    const shadedKey = `${Math.round(normPhase * 360)}_${photoAlbedo ? 'photo' : 'proc'}_${Math.round(effectiveEarthshine * 1000)}_${Math.round(horizonWarmth * 20)}_${nightVision ? 'nv' : 'std'}`;
    if (!shadedSphereRef.current) {
      const off = document.createElement('canvas');
      off.width = TEXTURE_RES;
      off.height = TEXTURE_RES;
      shadedSphereRef.current = off;
    }

    if (lastShadedKeyRef.current !== shadedKey) {
      const offCtx = shadedSphereRef.current.getContext('2d');
      if (offCtx) {
        const albedo = photoAlbedo ?? getProceduralLunarAlbedo();
        const outImg = offCtx.createImageData(TEXTURE_RES, TEXTURE_RES);
        const out = outImg.data;

        const half = TEXTURE_RES / 2;
        const phi = 2 * Math.PI * normPhase;
        const sx = Math.sin(phi);
        const sz = -Math.cos(phi);

        // Extinción atmosférica cerca del horizonte (Rayleigh): atenúa el azul y da tono crema-dorado cálido
        const warmR = lerp(1.04, 1.12, horizonWarmth);
        const warmG = lerp(1.01, 0.95, horizonWarmth);
        const warmB = lerp(0.94, 0.72, horizonWarmth);

        for (let py = 0; py < TEXTURE_RES; py += 1) {
          for (let px = 0; px < TEXTURE_RES; px += 1) {
            const idx = (py * TEXTURE_RES + px) * 4;
            const nx = (px + 0.5 - half) / (half - 1.5);
            const ny = (py + 0.5 - half) / (half - 1.5);
            const r2 = nx * nx + ny * ny;

            if (r2 >= 1.0) {
              out[idx + 3] = 0;
              continue;
            }

            const r = Math.sqrt(r2);
            const nz = Math.sqrt(Math.max(0, 1 - r2));
            const edgeAlpha = 1 - smoothstep(0.975, 1.0, r);
            const srcAlpha = albedo[idx + 3] / 255;
            const finalAlpha = edgeAlpha * srcAlpha;

            const dot = nx * sx + nz * sz;
            const penumbra = smoothstep(-0.075, 0.11, dot);
            const diffuse = dot > 0 ? Math.pow(dot, 0.42) : 0;
            const litFactor = penumbra * (0.28 + 0.72 * diffuse);
            const darkFactor = (1 - litFactor) * effectiveEarthshine;

            const baseR = albedo[idx];
            const baseG = albedo[idx + 1];
            const baseB = albedo[idx + 2];

            let outR: number;
            let outG: number;
            let outB: number;

            if (nightVision) {
              const luma = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
              outR = luma * (litFactor * 0.76 + darkFactor * 0.82);
              outG = luma * (litFactor * 0.15 + darkFactor * 0.14);
              outB = luma * (litFactor * 0.13 + darkFactor * 0.12);
            } else {
              outR = baseR * (litFactor * warmR + darkFactor * 0.78);
              outG = baseG * (litFactor * warmG + darkFactor * 0.88);
              outB = baseB * (litFactor * warmB + darkFactor * 1.24);
            }

            out[idx] = Math.max(0, Math.min(255, Math.round(outR)));
            out[idx + 1] = Math.max(0, Math.min(255, Math.round(outG)));
            out[idx + 2] = Math.max(0, Math.min(255, Math.round(outB)));
            out[idx + 3] = Math.round(finalAlpha * 255);
          }
        }

        offCtx.putImageData(outImg, 0, 0);
        lastShadedKeyRef.current = shadedKey;
      }
    }

    // 2. Capas atmosféricas simultáneas (cirros altos + nubes medias/bajas + niebla + precipitación)
    // Cuando hay precipitación activa (especialmente nieve/aguanieve), garantizar velo nuboso realista
    const precipCloudFloor =
      precip.kind === 'none'
        ? 0
        : precip.kind === 'snow' || precip.kind === 'sleet' || precip.kind === 'freezing_rain'
          ? Math.round(48 + precip.intensity * 26)
          : Math.round(44 + precip.intensity * 24);
    const effectiveClouds =
      precip.kind !== 'none' ? Math.max(denseCloudsPct, precipCloudFloor) : denseCloudsPct;
    const precipHazeFactor =
      precip.kind === 'none'
        ? 0
        : precip.kind === 'snow' || precip.kind === 'sleet' || precip.kind === 'freezing_rain'
          ? Math.min(0.55, 0.22 + precip.intensity * 0.32)
          : Math.min(0.42, 0.14 + precip.intensity * 0.24);
    const hasClouds = effectiveClouds >= 5;
    const hasCirrus = cirrusFactor >= 0.12;
    const hasAtmosphereOverlay =
      hasClouds || hasCirrus || precip.kind !== 'none' || fogFactor > 0.05;

    if (hasClouds) {
      if (!cloudLayerRef.current) {
        const c = document.createElement('canvas');
        c.width = CLOUD_W;
        c.height = CLOUD_H;
        cloudLayerRef.current = c;
      }
      const cloudKey = `${Math.round(effectiveClouds / 2)}_${Math.round(illumination * 20)}_${precip.isStorm ? 's' : 'n'}_${nightVision ? 'nv' : 'std'}_${Math.round(daylightFactor * 6)}_${Math.round(twilightFactor * 4)}`;
      if (lastCloudKeyRef.current !== cloudKey) {
        buildCloudLayerCanvas(
          cloudLayerRef.current,
          effectiveClouds,
          illumination,
          precip.isStorm,
          nightVision,
          daylightFactor,
          twilightFactor,
        );
        lastCloudKeyRef.current = cloudKey;
      }
    }

    if (hasCirrus) {
      if (!cirrusLayerRef.current) {
        const c = document.createElement('canvas');
        c.width = CLOUD_W;
        c.height = CLOUD_H;
        cirrusLayerRef.current = c;
      }
      const cirrusKey = `${Math.round(cirrusFactor * 20)}_${Math.round(illumination * 10)}_${nightVision ? 'nv' : 'std'}_${Math.round(daylightFactor * 6)}_${Math.round(twilightFactor * 4)}`;
      if (lastCirrusKeyRef.current !== cirrusKey) {
        buildCirrusLayerCanvas(
          cirrusLayerRef.current,
          cirrusFactor,
          illumination,
          nightVision,
          daylightFactor,
          twilightFactor,
        );
        lastCirrusKeyRef.current = cirrusKey;
      }
    }

    if (showSkyBackdrop) {
      if (!skyBufferRef.current) {
        skyBufferRef.current = document.createElement('canvas');
      }
      const skyW = Math.round(totalW * dpr);
      const skyH = Math.round(totalH * dpr);
      if (skyBufferRef.current.width !== skyW || skyBufferRef.current.height !== skyH) {
        skyBufferRef.current.width = skyW;
        skyBufferRef.current.height = skyH;
      }
    }

    if (!moonCompositeRef.current) {
      moonCompositeRef.current = document.createElement('canvas');
    }
    const moonBufPx = Math.round(size * dpr);
    if (moonCompositeRef.current.width !== moonBufPx || moonCompositeRef.current.height !== moonBufPx) {
      moonCompositeRef.current.width = moonBufPx;
      moonCompositeRef.current.height = moonBufPx;
    }

    if (hasAtmosphereOverlay) {
      if (!atmosphereBufferRef.current) {
        atmosphereBufferRef.current = document.createElement('canvas');
      }
      const bufW = Math.round(totalW * dpr);
      const bufH = Math.round(totalH * dpr);
      if (
        atmosphereBufferRef.current.width !== bufW ||
        atmosphereBufferRef.current.height !== bufH
      ) {
        atmosphereBufferRef.current.width = bufW;
        atmosphereBufferRef.current.height = bufH;
      }
    }

    const cloudDriftSpeed = 4.2 + Math.min(16, Math.max(0, windSpeedMs)) * 1.15;
    const windSlantFactor = Math.min(0.45, 0.06 + Math.max(0, windSpeedMs) * 0.032);

    const drawFrame = (tSec: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, totalW, totalH);

      const cx = totalW / 2;
      const cy = totalH / 2;
      const radius = size / 2;
      const isBelowHorizon = altitudeDeg <= 0;
      const cov = effectiveClouds / 100;
      const skyCloudsForPalette = Math.max(
        effectiveClouds,
        Math.round(fogFactor * 88),
        Math.round(cirrusFactor * 36),
      );
      const sky = resolveSkyPalette(
        sunAltitudeDeg,
        skyCloudsForPalette,
        precip.isStorm,
        nightVision,
        solarObscuration,
      );

      // 0. PLANO CELESTE LEJANO (Cielo + Estrellas estrictamente DETRÁS de la Luna + Sol si hay eclipse/conjunción)
      if (showSkyBackdrop && skyBufferRef.current) {
        const sCtx = skyBufferRef.current.getContext('2d');
        if (sCtx) {
          sCtx.save();
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sCtx.clearRect(0, 0, totalW, totalH);

          sCtx.fillStyle = createSkyLinearGradient(sCtx, totalH, sky);
          sCtx.beginPath();
          sCtx.roundRect(0, 0, totalW, totalH, 16);
          sCtx.fill();

          // Campo estelar realista: las estrellas están detrás de la Luna y JAMÁS atraviesan el disco lunar opaco.
          // Si hay precipitación activa, atenuar drásticamente el fondo estelar para evitar contradicción visual
          // (estrellas reluciendo como noche despejada mientras nieva o cae aguanieve).
          const precipStarAtten =
            precip.kind === 'none'
              ? 1
              : Math.max(0.08, 1 - (0.48 + precip.intensity * 0.44));
          const clearStarWeight =
            starSkyFactor *
            (1 - fogFactor * 0.85) *
            (1 - Math.pow(cov, 1.35) * 0.86) *
            precipStarAtten;
          if (clearStarWeight > 0.04) {
            const moonGlareDim = 1 - illumination * 0.16;
            const occlusionRadius = radius + 1.5;
            for (let i = 0; i < SKY_STARS.length; i += 1) {
              const st = SKY_STARS[i];
              if (starSkyFactor < 0.45 && (!st.hasGlint || st.fy > 0.62) && i > 22) continue;
              const sx = st.fx * totalW;
              const sy = st.fy * totalH;

              // Oclusión física estricta: la Luna es un cuerpo sólido opaco por delante de todas las estrellas
              const distToMoonCenter = Math.hypot(sx - cx, sy - cy);
              if (distToMoonCenter <= occlusionRadius) continue;

              const twinkle = 0.78 + 0.22 * Math.sin(tSec * st.twinkleSpeed + st.twinklePhase);
              const alpha = clamp01(st.brightness * clearStarWeight * moonGlareDim * twinkle);
              if (alpha <= 0.03) continue;

              const starColor = nightVision
                ? `rgba(216, 74, 74, ${(alpha * 0.62).toFixed(2)})`
                : st.tint === 'blue'
                  ? `rgba(196, 224, 255, ${alpha.toFixed(2)})`
                  : st.tint === 'warm'
                    ? `rgba(255, 234, 198, ${alpha.toFixed(2)})`
                    : `rgba(244, 248, 255, ${alpha.toFixed(2)})`;

              const sr = st.radius * (size / 116);
              sCtx.fillStyle = starColor;
              sCtx.beginPath();
              sCtx.arc(sx, sy, Math.max(0.5, sr), 0, Math.PI * 2);
              sCtx.fill();

              if (
                st.hasGlint &&
                precip.kind === 'none' &&
                clearStarWeight > 0.45 &&
                !nightVision &&
                size >= 84
              ) {
                const arm = sr * (2.3 + twinkle * 0.7);
                sCtx.strokeStyle = `rgba(240, 247, 255, ${(alpha * 0.48).toFixed(2)})`;
                sCtx.lineWidth = 0.65;
                sCtx.beginPath();
                sCtx.moveTo(sx - arm, sy);
                sCtx.lineTo(sx + arm, sy);
                sCtx.moveTo(sx, sy - arm);
                sCtx.lineTo(sx, sy + arm);
                sCtx.stroke();
              }
            }
          }

          // Sol detrás de la Luna durante eclipses solares o conjunciones muy cerradas (< 2.8°)
          if (isSolarEclipseActive && solarEclipseState) {
            const sunX = cx + solarEclipseState.sunOffsetXMoonRadii * radius;
            const sunY = cy + solarEclipseState.sunOffsetYMoonRadii * radius;
            const sunR = radius * Math.max(0.86, Math.min(1.16, solarEclipseState.sunRadiusRatio));
            drawSunBehindMoon(
              sCtx,
              sunX,
              sunY,
              sunR,
              solarEclipseState.obscuration,
              solarEclipseState.stage,
              nightVision,
              tSec,
            );
          } else if (solarProximity && solarProximity.showOffFrameGlow) {
            // Resplandor solar direccional muy sutil en el borde del recuadro apuntando hacia donde
            // se encuentra el Sol justo fuera del marco (2.2°–15° sobre el horizonte)
            const { directionX, directionY, offFrameGlowIntensity, level } = solarProximity;
            const isDanger = level === 'danger';
            const glowCx = cx + directionX * (totalW * 0.49);
            const glowCy = cy + directionY * (totalH * 0.49);
            const glowR = Math.max(totalW, totalH) * (isDanger ? 0.68 : 0.56);
            const strength = clamp01(offFrameGlowIntensity) * (isDanger ? 0.78 : 0.52);

            const edgeGrad = sCtx.createRadialGradient(glowCx, glowCy, 0, glowCx, glowCy, glowR);
            if (nightVision) {
              edgeGrad.addColorStop(0, `rgba(232, 72, 62, ${(strength * 0.65).toFixed(3)})`);
              edgeGrad.addColorStop(0.42, `rgba(185, 38, 34, ${(strength * 0.30).toFixed(3)})`);
              edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            } else if (isDanger) {
              edgeGrad.addColorStop(0, `rgba(255, 240, 196, ${(strength * 0.92).toFixed(3)})`);
              edgeGrad.addColorStop(0.28, `rgba(255, 178, 76, ${(strength * 0.62).toFixed(3)})`);
              edgeGrad.addColorStop(0.62, `rgba(249, 115, 22, ${(strength * 0.24).toFixed(3)})`);
              edgeGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            } else {
              edgeGrad.addColorStop(0, `rgba(255, 232, 172, ${(strength * 0.78).toFixed(3)})`);
              edgeGrad.addColorStop(0.36, `rgba(247, 186, 86, ${(strength * 0.38).toFixed(3)})`);
              edgeGrad.addColorStop(1, 'rgba(247, 186, 86, 0)');
            }
            sCtx.save();
            sCtx.globalCompositeOperation = 'screen';
            sCtx.fillStyle = edgeGrad;
            sCtx.fillRect(0, 0, totalW, totalH);
            sCtx.restore();
          }

          // Difuminado elegante en los 4 lados del cuadro atmosférico (Propuesta A)
          applySoftRectFeatherMask(sCtx, totalW, totalH, 0.14, 0.155);
          sCtx.restore();

          ctx.drawImage(skyBufferRef.current, 0, 0, totalW, totalH);
        }
      }

      // Relámpago sutil interno en tormentas (desactivado en modo Visión Nocturna)
      let stormPulse = 0;
      if (precip.isStorm && !nightVision) {
        const cycle = tSec % 5.4;
        if (cycle > 4.8 && cycle < 5.05) {
          stormPulse = Math.sin(((cycle - 4.8) / 0.25) * Math.PI) * 0.42;
        }
      }

      // 1. Halo / corona atmosférica lunar (atenuada de día y desactivada en eclipse solar)
      if (showGlow && !isSolarEclipseActive) {
        const dayHaloFade = nightVision ? 1 : (1 - daylightFactor * 0.90) * (1 - twilightFactor * 0.45);
        const cloudHaloMod = cov > 0.75 ? 1 - (cov - 0.75) * 2.1 : 1 + cov * 0.25;
        const glowStrength =
          (0.06 + illumination * 0.34 + fogFactor * 0.16) *
          (isBelowHorizon ? 0.25 : 1) *
          (nightVision ? 0.42 : 1) *
          dayHaloFade *
          Math.max(0.25, cloudHaloMod);
        if (glowStrength > 0.015) {
          const haloRadius = radius * (1.26 + illumination * 0.2 + cov * 0.14 + fogFactor * 0.16);
          const grad = ctx.createRadialGradient(cx, cy, radius * 0.68, cx, cy, haloRadius);
          if (nightVision) {
            grad.addColorStop(0, `rgba(180, 38, 34, ${glowStrength})`);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else if (eclipseState && (eclipseState.stage === 'total' || eclipseState.umbraCoverage >= 0.45)) {
            const bloodAlpha = glowStrength * (0.72 + eclipseState.umbraCoverage * 0.42);
            grad.addColorStop(0, `rgba(218, 72, 28, ${bloodAlpha})`);
            grad.addColorStop(0.55, `rgba(162, 36, 18, ${bloodAlpha * 0.55})`);
            grad.addColorStop(1, 'rgba(8, 18, 41, 0)');
          } else if (isBelowHorizon) {
            grad.addColorStop(0, `rgba(164, 176, 192, ${glowStrength})`);
            grad.addColorStop(1, 'rgba(8, 18, 41, 0)');
          } else {
            grad.addColorStop(0, `rgba(247, 210, 106, ${glowStrength})`);
            grad.addColorStop(
              0.55,
              `rgba(221, 229, 242, ${glowStrength * (0.42 + cov * 0.24 + fogFactor * 0.35)})`,
            );
            grad.addColorStop(1, 'rgba(8, 18, 41, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. DISCO LUNAR OPACO + INTEGRACIÓN ATMOSFÉRICA REALISTA (La atmósfera está ENTRE la Luna y la Tierra)
      // - Paso 2A: preparar en búfer offscreen la luz emitida por la Luna (fase + rotación + eclipse lunar)
      if (shadedSphereRef.current && moonCompositeRef.current) {
        const mCtx = moonCompositeRef.current.getContext('2d');
        if (mCtx) {
          mCtx.save();
          mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          mCtx.clearRect(0, 0, size, size);
          mCtx.translate(radius, radius);
          mCtx.rotate(visualTiltRad);
          mCtx.drawImage(shadedSphereRef.current, -radius, -radius, size, size);

          // Simulación física de Eclipse Lunar (Penumbra + Umbra curva + Luna de Sangre) sobre la propia esfera lunar
          if (eclipseState && eclipseState.stage !== 'none') {
            mCtx.save();
            mCtx.beginPath();
            mCtx.arc(0, 0, radius - 0.3, 0, Math.PI * 2);
            mCtx.clip();

            if (eclipseState.penumbraIntensity > 0.02) {
              const penAlpha =
                eclipseState.penumbraIntensity * (eclipseState.stage === 'penumbral' ? 0.34 : 0.24);
              mCtx.fillStyle = nightVision
                ? `rgba(48, 6, 6, ${penAlpha})`
                : `rgba(116, 46, 22, ${penAlpha})`;
              mCtx.fillRect(-radius, -radius, size, size);
            }

            if (eclipseState.umbraCoverage > 0.005) {
              const umbraR = radius * 2.65;
              const entryDist = umbraR + radius;
              const mag = Math.max(0.08, eclipseState.maxUmbraMagnitude || 1.15);
              const minDist = Math.max(0, entryDist - mag * 2 * radius);
              const halfChord = Math.sqrt(Math.max(0, entryDist * entryDist - minDist * minDist));
              const ux = -eclipseState.sweepProgress * halfChord;
              const uy = -minDist;

              const umbraGrad = mCtx.createRadialGradient(ux, uy, umbraR * 0.12, ux, uy, umbraR * 1.06);
              if (nightVision) {
                umbraGrad.addColorStop(0, 'rgba(26, 2, 3, 0.90)');
                umbraGrad.addColorStop(0.75, 'rgba(64, 8, 10, 0.84)');
                umbraGrad.addColorStop(0.95, 'rgba(110, 18, 16, 0.45)');
                umbraGrad.addColorStop(1, 'rgba(110, 18, 16, 0)');
              } else {
                umbraGrad.addColorStop(0, 'rgba(84, 16, 10, 0.88)');
                umbraGrad.addColorStop(0.58, 'rgba(134, 28, 14, 0.84)');
                umbraGrad.addColorStop(0.86, 'rgba(196, 62, 20, 0.72)');
                umbraGrad.addColorStop(0.97, 'rgba(222, 104, 34, 0.28)');
                umbraGrad.addColorStop(1, 'rgba(196, 62, 20, 0)');
              }

              mCtx.globalCompositeOperation = 'multiply';
              mCtx.fillStyle = umbraGrad;
              mCtx.beginPath();
              mCtx.arc(ux, uy, umbraR * 1.06, 0, Math.PI * 2);
              mCtx.fill();

              const bloodGlowGrad = mCtx.createRadialGradient(ux, uy, umbraR * 0.1, ux, uy, umbraR * 1.02);
              const glowBoost = eclipseState.stage === 'total' ? 0.34 : 0.28;
              if (nightVision) {
                bloodGlowGrad.addColorStop(0, `rgba(115, 16, 16, ${glowBoost * 0.45})`);
                bloodGlowGrad.addColorStop(0.85, `rgba(160, 26, 22, ${glowBoost * 0.35})`);
                bloodGlowGrad.addColorStop(1, 'rgba(160, 26, 22, 0)');
              } else {
                bloodGlowGrad.addColorStop(0, `rgba(148, 28, 14, ${glowBoost * 0.72})`);
                bloodGlowGrad.addColorStop(0.76, `rgba(218, 66, 22, ${glowBoost})`);
                bloodGlowGrad.addColorStop(0.95, `rgba(244, 118, 42, ${glowBoost * 0.55})`);
                bloodGlowGrad.addColorStop(1, 'rgba(244, 118, 42, 0)');
              }

              mCtx.globalCompositeOperation = 'source-over';
              mCtx.fillStyle = bloodGlowGrad;
              mCtx.beginPath();
              mCtx.arc(ux, uy, umbraR * 1.02, 0, Math.PI * 2);
              mCtx.fill();
            }

            mCtx.restore();
          }

          mCtx.restore();
        }
      }

      // - Paso 2B: Composición física sobre el lienzo principal
      ctx.save();
      if (showSkyBackdrop) {
        // 1) Oclusión sólida de la Luna con el color exacto de la atmósfera terrestre situada ENTRE la Luna y la Tierra:
        //    - Oculta al 100% el Sol y las estrellas que estén detrás de la Luna (eclipse solar perfecto y 0 estrellas atravesando la Luna)
        //    - En crepúsculo y de día, la cara NO iluminada adopta exactamente la tonalidad del cielo circundante (como la foto real)
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 0.25, 0, Math.PI * 2);
        ctx.clip();

        if (isSolarEclipseActive && solarEclipseState && solarEclipseState.obscuration > 0.01) {
          // En eclipse solar, la silueta lunar bloquea la luz solar directa y aparece oscura frente al disco solar/corona
          const ecDiscAlpha = 1;
          const eclipseDiscSky = resolveSkyPalette(
            Math.min(sunAltitudeDeg, lerp(sunAltitudeDeg, -14, clamp01(0.45 + solarEclipseState.obscuration * 0.55))),
            effectiveClouds,
            precip.isStorm,
            nightVision,
            Math.max(0.72, solarEclipseState.obscuration),
          );
          ctx.fillStyle = createSkyLinearGradient(ctx, totalH, eclipseDiscSky, ecDiscAlpha);
          ctx.fillRect(cx - radius, cy - radius, size, size);
        } else {
          ctx.fillStyle = createSkyLinearGradient(ctx, totalH, sky, 1);
          ctx.fillRect(cx - radius, cy - radius, size, size);
        }

        // 2) Sumar ópticamente ('screen') la luz reflejada por la superficie lunar sobre el velo atmosférico
        //    Así, donde la Luna no recibe luz (0), queda el color puro del cielo crepuscular/diurno/nocturno;
        //    donde sí refleja luz (creciente, gibosa, llena), brilla limpia y realista sobre la atmósfera.
        if (moonCompositeRef.current && !(isSolarEclipseActive && solarEclipseState && solarEclipseState.obscuration > 0.02)) {
          const cloudMoonDim = cov > 0.35 ? 1 - (cov - 0.35) * 0.82 : 1;
          const cirrusMoonDim = 1 - cirrusFactor * 0.24;
          const fogMoonDim = 1 - fogFactor * 0.38;
          const precipMoonDim =
            precip.kind === 'none'
              ? 1
              : precip.kind === 'snow' || precip.kind === 'sleet' || precip.kind === 'freezing_rain'
                ? 1 - (0.18 + precip.intensity * 0.28)
                : 1 - (0.12 + precip.intensity * 0.22);
          const belowDim = isBelowHorizon ? 0.42 : 1.0;
          // En pleno mediodía con fases muy finas, el contraste frente al cielo azul se atenúa suavemente
          const sunWashout =
            !nightVision && daylightFactor > 0.1
              ? clamp01(sunAltitudeDeg / 60) * 0.26 * daylightFactor * (1 - illumination * 0.78)
              : 0;
          const moonLightStrength = clamp01(
            belowDim *
              Math.max(0.22, cloudMoonDim * cirrusMoonDim * fogMoonDim * precipMoonDim) *
              (1 - sunWashout),
          );

          ctx.globalCompositeOperation = nightVision ? 'source-over' : 'screen';
          ctx.globalAlpha = moonLightStrength;
          ctx.drawImage(moonCompositeRef.current, cx - radius, cy - radius, size, size);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Efecto "Anillo de Diamantes" justo antes/después de la totalidad solar (95%–99.8% ocultación)
        if (
          isSolarEclipseActive &&
          solarEclipseState &&
          solarEclipseState.obscuration >= 0.94 &&
          solarEclipseState.obscuration < 0.999 &&
          solarEclipseState.kind !== 'annular'
        ) {
          const ang = Math.atan2(
            solarEclipseState.sunOffsetYMoonRadii,
            solarEclipseState.sunOffsetXMoonRadii,
          );
          const bx = cx + Math.cos(ang) * radius * 0.98;
          const by = cy + Math.sin(ang) * radius * 0.98;
          const flareR = radius * 0.55;
          const diamondGrad = ctx.createRadialGradient(bx, by, 0, bx, by, flareR);
          if (nightVision) {
            diamondGrad.addColorStop(0, 'rgba(255, 130, 118, 0.95)');
            diamondGrad.addColorStop(0.35, 'rgba(224, 72, 62, 0.45)');
            diamondGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else {
            diamondGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
            diamondGrad.addColorStop(0.25, 'rgba(255, 240, 190, 0.72)');
            diamondGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
          }
          ctx.fillStyle = diamondGrad;
          ctx.beginPath();
          ctx.arc(bx, by, flareR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Borde sutil ÚNICAMENTE en noche cerrada o cuando la Luna está bajo el horizonte (nunca en crepúsculo/día ni eclipse solar)
        const showNightRim =
          !isSolarEclipseActive && (nightVision || isBelowHorizon || sunAltitudeDeg <= -10);
        if (showNightRim) {
          ctx.save();
          if (isBelowHorizon) {
            ctx.setLineDash([3, 3]);
          }
          ctx.strokeStyle = nightVision
            ? 'rgba(153, 52, 52, 0.28)'
            : eclipseState && eclipseState.stage !== 'none'
              ? 'rgba(232, 98, 44, 0.36)'
              : isBelowHorizon
                ? 'rgba(164, 176, 192, 0.28)'
                : 'rgba(221, 229, 242, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, radius - 0.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Miniaturas pequeñas sin cuadro atmosférico (lista 7d y calendario mensual): disco opaco nítido
        if (moonCompositeRef.current) {
          ctx.fillStyle = nightVision ? '#0B0203' : '#081229';
          ctx.beginPath();
          ctx.arc(cx, cy, radius - 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(moonCompositeRef.current, cx - radius, cy - radius, size, size);
        }
      }
      ctx.restore();

      // 3. ATMÓSFERA EN PRIMER PLANO (Nubes + Bruma/Niebla + Lluvia/Nieve delante de la Luna, el Sol y las estrellas)
      if (hasAtmosphereOverlay && atmosphereBufferRef.current) {
        const aCtx = atmosphereBufferRef.current.getContext('2d');
        if (aCtx) {
          aCtx.save();
          aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          aCtx.clearRect(0, 0, totalW, totalH);

          // Capa 3A: Cirros altos fibrosos (textura domain-warped periódica con doble parallax)
          if (hasCirrus && cirrusLayerRef.current) {
            const tileW = Math.max(totalW * 1.45, size * 2.1);
            const tileH = Math.max(totalH * 0.96, size * 1.15);
            const cirrusDrift1 = ((tSec * cloudDriftSpeed * 0.32) % tileW + tileW) % tileW;
            const cirrusDrift2 = ((tSec * cloudDriftSpeed * 0.50 + tileW * 0.42) % tileW + tileW) % tileW;
            const cyOff1 = (totalH - tileH) * 0.5 - totalH * 0.04;
            const cyOff2 = (totalH - tileH) * 0.5 + totalH * 0.07;
            aCtx.save();
            aCtx.globalAlpha = 0.88;
            aCtx.drawImage(cirrusLayerRef.current, -cirrusDrift1, cyOff1, tileW, tileH);
            aCtx.drawImage(cirrusLayerRef.current, tileW - cirrusDrift1, cyOff1, tileW, tileH);
            if (cirrusFactor >= 0.25) {
              aCtx.globalAlpha = Math.min(0.62, 0.20 + cirrusFactor * 0.42);
              aCtx.drawImage(cirrusLayerRef.current, -cirrusDrift2, cyOff2, tileW * 1.18, tileH * 0.88);
              aCtx.drawImage(cirrusLayerRef.current, tileW * 1.18 - cirrusDrift2, cyOff2, tileW * 1.18, tileH * 0.88);
            }
            // Sutil halo circular de cirros alrededor de la Luna iluminada
            if (illumination > 0.18 && !isSolarEclipseActive) {
              const haloR = radius * 1.58;
              const haloAlpha = cirrusFactor * illumination * (nightVision ? 0.12 : 0.18);
              const haloGrad = aCtx.createRadialGradient(cx, cy, radius * 1.15, cx, cy, haloR);
              haloGrad.addColorStop(0, 'rgba(255,255,255,0)');
              haloGrad.addColorStop(
                0.62,
                nightVision
                  ? `rgba(195, 58, 52, ${haloAlpha.toFixed(3)})`
                  : `rgba(226, 236, 252, ${haloAlpha.toFixed(3)})`,
              );
              haloGrad.addColorStop(1, 'rgba(255,255,255,0)');
              aCtx.fillStyle = haloGrad;
              aCtx.beginPath();
              aCtx.arc(cx, cy, haloR, 0, Math.PI * 2);
              aCtx.fill();
            }
            aCtx.restore();
          }

          // Capa 3B: Nubes medias y bajas densas
          if (hasClouds && cloudLayerRef.current) {
            const tileW = Math.max(totalW * 1.35, size * 1.9);
            const tileH = Math.max(totalH * 0.92, size * 1.08);
            const driftPx = tSec * cloudDriftSpeed;
            const offset1 = ((driftPx % tileW) + tileW) % tileW;
            const offset2 = (((driftPx * 0.58 + tileW * 0.43) % tileW) + tileW) % tileW;

            const y1 = cy - tileH * 0.44;
            aCtx.globalAlpha = 0.92;
            aCtx.drawImage(cloudLayerRef.current, -offset1, y1, tileW, tileH);
            aCtx.drawImage(cloudLayerRef.current, tileW - offset1, y1, tileW, tileH);

            if (effectiveClouds >= 22) {
              const y2 = cy - tileH * 0.58;
              aCtx.globalAlpha = Math.min(0.84, 0.24 + (cov - 0.18) * 0.82);
              aCtx.drawImage(cloudLayerRef.current, -offset2, y2, tileW * 1.15, tileH * 0.9);
              aCtx.drawImage(
                cloudLayerRef.current,
                tileW * 1.15 - offset2,
                y2,
                tileW * 1.15,
                tileH * 0.9,
              );
            }

            if (effectiveClouds > 80) {
              const veil = ((effectiveClouds - 80) / 20) * (daylightFactor > 0.4 ? 0.46 : 0.36);
              aCtx.globalAlpha = 1;
              if (nightVision) {
                aCtx.fillStyle = `rgba(8, 1, 2, ${veil})`;
              } else {
                const veilRgb = mixRgb(
                  [11, 21, 44],
                  precip.isStorm ? [92, 102, 116] : [142, 152, 166],
                  daylightFactor,
                );
                aCtx.fillStyle = `rgba(${veilRgb[0]}, ${veilRgb[1]}, ${veilRgb[2]}, ${veil})`;
              }
              aCtx.fillRect(0, 0, totalW, totalH);
            }
          }

          // Capa 3C: Niebla / bruma superficial + difusión atmosférica por precipitación (nieve/aguanieve/lluvia)
          const effectiveVeilFactor = Math.max(fogFactor, precipHazeFactor);
          if (effectiveVeilFactor > 0.05) {
            const mistGrad = aCtx.createLinearGradient(0, 0, 0, totalH);
            const isColdPrecipVeil =
              precip.kind === 'snow' || precip.kind === 'sleet' || precip.kind === 'freezing_rain';
            if (nightVision) {
              mistGrad.addColorStop(0, `rgba(62, 12, 14, ${(effectiveVeilFactor * 0.24).toFixed(3)})`);
              mistGrad.addColorStop(0.55, `rgba(78, 15, 18, ${(effectiveVeilFactor * 0.42).toFixed(3)})`);
              mistGrad.addColorStop(1, `rgba(98, 19, 23, ${(effectiveVeilFactor * 0.56).toFixed(3)})`);
            } else {
              const fogTopRgb = mixRgb(
                isColdPrecipVeil ? [126, 152, 190] : [146, 166, 198],
                [198, 206, 216],
                daylightFactor,
              );
              const fogMidRgb = mixRgb(
                isColdPrecipVeil ? [118, 148, 188] : [138, 162, 196],
                [208, 215, 224],
                daylightFactor,
              );
              const fogBotRgb = mixRgb(
                isColdPrecipVeil ? [108, 138, 182] : [124, 150, 188],
                [218, 224, 232],
                daylightFactor,
              );
              mistGrad.addColorStop(
                0,
                `rgba(${fogTopRgb[0]}, ${fogTopRgb[1]}, ${fogTopRgb[2]}, ${(effectiveVeilFactor * (daylightFactor > 0.35 ? 0.40 : 0.24)).toFixed(3)})`,
              );
              mistGrad.addColorStop(
                0.58,
                `rgba(${fogMidRgb[0]}, ${fogMidRgb[1]}, ${fogMidRgb[2]}, ${(effectiveVeilFactor * (daylightFactor > 0.35 ? 0.54 : 0.40)).toFixed(3)})`,
              );
              mistGrad.addColorStop(
                1,
                `rgba(${fogBotRgb[0]}, ${fogBotRgb[1]}, ${fogBotRgb[2]}, ${(effectiveVeilFactor * (daylightFactor > 0.35 ? 0.64 : 0.52)).toFixed(3)})`,
              );
            }
            aCtx.globalAlpha = 1;
            aCtx.fillStyle = mistGrad;
            aCtx.fillRect(0, 0, totalW, totalH);

            // Halo lechoso difuso extra sobre la Luna cuando la niebla o precipitación difuminan el astro
            if (illumination > 0.08 && !isSolarEclipseActive) {
              const fogHaloR = radius * (1.42 + effectiveVeilFactor * 0.45);
              const fogHaloAlpha = effectiveVeilFactor * (0.14 + illumination * 0.24);
              const fhGrad = aCtx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, fogHaloR);
              if (nightVision) {
                fhGrad.addColorStop(0, `rgba(175, 42, 38, ${(fogHaloAlpha * 0.55).toFixed(3)})`);
                fhGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              } else {
                fhGrad.addColorStop(0, `rgba(232, 238, 248, ${fogHaloAlpha.toFixed(3)})`);
                fhGrad.addColorStop(0.55, `rgba(196, 210, 232, ${(fogHaloAlpha * 0.48).toFixed(3)})`);
                fhGrad.addColorStop(1, 'rgba(180, 198, 224, 0)');
              }
              aCtx.fillStyle = fhGrad;
              aCtx.beginPath();
              aCtx.arc(cx, cy, fogHaloR, 0, Math.PI * 2);
              aCtx.fill();
            }
          }

          if (stormPulse > 0.01) {
            const flashGrad = aCtx.createRadialGradient(
              cx - radius * 0.25,
              cy - radius * 0.2,
              4,
              cx,
              cy,
              radius * 1.25,
            );
            flashGrad.addColorStop(0, `rgba(210, 232, 255, ${stormPulse})`);
            flashGrad.addColorStop(1, 'rgba(180, 210, 255, 0)');
            aCtx.globalAlpha = 1;
            aCtx.fillStyle = flashGrad;
            aCtx.fillRect(0, 0, totalW, totalH);
          }

          if (precip.kind === 'rain' || precip.kind === 'freezing_rain') {
            const isFreezing = precip.kind === 'freezing_rain';
            const activeCount = Math.max(12, Math.round(PRECIP_PARTICLES.length * precip.intensity));
            const fallSpeed = (isFreezing ? 165 : 145) + precip.intensity * 115;
            const dropLenBase = Math.max(7, size * (0.095 + precip.intensity * 0.06));
            const dxPerPx = -windSlantFactor;

            aCtx.lineCap = 'round';
            for (let i = 0; i < activeCount; i += 1) {
              const p = PRECIP_PARTICLES[i];
              const yProgress = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 24)) - 12;
              const xShift = (yProgress * dxPerPx) % totalW;
              const xPos = (((p.x0 * totalW + xShift) % totalW) + totalW) % totalW;

              const len = dropLenBase * p.length;
              const xEnd = xPos + len * dxPerPx;
              const yEnd = yProgress + len;

              const dropAlpha = p.alpha * (0.44 + precip.intensity * 0.52);
              aCtx.strokeStyle = nightVision
                ? `rgba(195, 58, 52, ${dropAlpha * 0.72})`
                : isFreezing
                  ? `rgba(165, 243, 252, ${Math.min(0.95, dropAlpha * 1.08)})`
                  : `rgba(186, 218, 252, ${dropAlpha})`;
              aCtx.lineWidth = precip.intensity > 0.65 || isFreezing ? 1.3 : 1.05;

              aCtx.beginPath();
              aCtx.moveTo(xPos, yProgress);
              aCtx.lineTo(xEnd, yEnd);
              aCtx.stroke();
            }
          } else if (precip.kind === 'sleet') {
            // Aguanieve mixta: combina trazos de lluvia fría azulada + copos húmedos blancos
            const activeCount = Math.max(18, Math.round(PRECIP_PARTICLES.length * (0.45 + precip.intensity * 0.55)));
            const dxPerPx = -Math.max(0.14, windSlantFactor);
            const dropLenBase = Math.max(6, size * (0.075 + precip.intensity * 0.045));
            aCtx.lineCap = 'round';

            for (let i = 0; i < activeCount; i += 1) {
              const p = PRECIP_PARTICLES[i];
              if (i % 2 === 0) {
                // Trazo húmedo frío (gota azulada)
                const fallSpeed = 96 + precip.intensity * 78;
                const yPos = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 20)) - 10;
                const xShift = (yPos * dxPerPx) % totalW;
                const xPos = (((p.x0 * totalW + xShift) % totalW) + totalW) % totalW;
                const len = dropLenBase * p.length;
                const alpha = p.alpha * (0.48 + precip.intensity * 0.45);
                aCtx.strokeStyle = nightVision
                  ? `rgba(216, 74, 74, ${alpha * 0.75})`
                  : `rgba(125, 211, 252, ${Math.min(0.92, alpha)})`;
                aCtx.lineWidth = 1.25;
                aCtx.beginPath();
                aCtx.moveTo(xPos, yPos);
                aCtx.lineTo(xPos + len * dxPerPx, yPos + len);
                aCtx.stroke();
              } else {
                // Copo húmedo blanco con halo sutil de contraste sobre la Luna brillante
                const fallSpeed = 38 + precip.intensity * 36;
                const yPos = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 14)) - 7;
                const sway = Math.sin(tSec * 2.1 + p.swayPhase) * 4.5;
                const windDrift = -tSec * (10 + windSpeedMs * 3.0) * p.speed;
                const xPos = (((p.x0 * totalW + sway + windDrift) % totalW) + totalW) % totalW;
                const flakeR = 1.55 + p.length * 1.45;
                const flakeAlpha = Math.min(0.94, p.alpha * (0.68 + precip.intensity * 0.34));

                if (!nightVision) {
                  aCtx.fillStyle = `rgba(15, 32, 62, ${(flakeAlpha * 0.38).toFixed(3)})`;
                  aCtx.beginPath();
                  aCtx.arc(xPos, yPos, flakeR + 0.9, 0, Math.PI * 2);
                  aCtx.fill();
                }
                aCtx.fillStyle = nightVision
                  ? `rgba(228, 84, 80, ${flakeAlpha * 0.82})`
                  : `rgba(240, 248, 255, ${flakeAlpha})`;
                aCtx.beginPath();
                aCtx.arc(xPos, yPos, flakeR, 0, Math.PI * 2);
                aCtx.fill();
              }
            }
          } else if (precip.kind === 'snow') {
            const activeCount = Math.max(18, Math.round(PRECIP_PARTICLES.length * (0.42 + precip.intensity * 0.58)));
            const fallSpeed = 24 + precip.intensity * 26;

            for (let i = 0; i < activeCount; i += 1) {
              const p = PRECIP_PARTICLES[i];
              const yPos = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 12)) - 6;
              const sway = Math.sin(tSec * 1.8 + p.swayPhase) * 6.5;
              const windDrift = -tSec * (6 + windSpeedMs * 2.5) * p.speed;
              const xPos = (((p.x0 * totalW + sway + windDrift) % totalW) + totalW) % totalW;
              const flakeR = 1.45 + p.length * 1.6;
              const flakeAlpha = Math.min(0.96, p.alpha * (0.70 + precip.intensity * 0.34));

              // Sombra fría muy sutil alrededor del copo para que sea legible incluso delante de la Luna llena brillante
              if (!nightVision) {
                aCtx.fillStyle = `rgba(15, 28, 56, ${(flakeAlpha * 0.36).toFixed(3)})`;
                aCtx.beginPath();
                aCtx.arc(xPos, yPos, flakeR + 0.9, 0, Math.PI * 2);
                aCtx.fill();
              }
              aCtx.fillStyle = nightVision
                ? `rgba(226, 82, 78, ${flakeAlpha * 0.80})`
                : `rgba(242, 248, 255, ${flakeAlpha})`;
              aCtx.beginPath();
              aCtx.arc(xPos, yPos, flakeR, 0, Math.PI * 2);
              aCtx.fill();
            }
          }

          if (showSkyBackdrop) {
            applySoftRectFeatherMask(aCtx, totalW, totalH, 0.14, 0.155);
          } else {
            aCtx.globalCompositeOperation = 'destination-in';
            const maskR = showGlow ? radius * 1.35 : radius * 1.04;
            const radMask = aCtx.createRadialGradient(cx, cy, radius * 0.64, cx, cy, maskR);
            radMask.addColorStop(0, 'rgba(0, 0, 0, 1)');
            radMask.addColorStop(0.72, 'rgba(0, 0, 0, 0.88)');
            radMask.addColorStop(1, 'rgba(0, 0, 0, 0)');
            aCtx.fillStyle = radMask;
            aCtx.fillRect(0, 0, totalW, totalH);
          }
          aCtx.restore();

          ctx.drawImage(atmosphereBufferRef.current, 0, 0, totalW, totalH);
        }
      }

      // 4. CONTORNO SUTIL EN MINIATURAS MUY NUBLADAS (>= 60%):
      // Dibuja únicamente el arco interno del terminador (sin circunferencia exterior) para que se
      // aprecie de un vistazo cuánto ha crecido/menguado la Luna detrás de las nubes realistas.
      if (showCloudyPhaseContour && effectiveClouds >= 60) {
        const contourStrength = smoothstep(58, 92, effectiveClouds);
        const normP = ((phase % 1) + 1) % 1;
        const hasInnerTerminator =
          (normP > 0.04 && normP < 0.46) || (normP > 0.54 && normP < 0.96);

        if (contourStrength > 0.02 && hasInnerTerminator) {
          const cr = Math.max(2, radius - 0.6);
          const rx = Math.max(0.001, Math.abs(Math.cos(2 * Math.PI * normP)) * cr);
          const curvesRight = normP < 0.25 || (normP >= 0.5 && normP < 0.75);
          const anticlockwise = !curvesRight;
          const isTiny = size <= 24;
          const lw = isTiny ? 0.75 : size <= 48 ? 0.9 : 1.05;
          const dash = isTiny ? [1.6, 1.9] : size <= 48 ? [2.2, 2.4] : [2.8, 2.8];

          ctx.save();
          ctx.translate(cx, cy);
          if (visualTiltRad) ctx.rotate(visualTiltRad);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, cr, 0, -Math.PI / 2, Math.PI / 2, anticlockwise);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash(dash);

          // Sombra de separación muy ligera para legibilidad sobre nubes claras sin marcar el trazo
          ctx.strokeStyle = `rgba(5, 10, 24, ${(0.24 * contourStrength).toFixed(3)})`;
          ctx.lineWidth = lw + 0.55;
          ctx.stroke();

          // Arco interno fino en amarillo-grisáceo lunar muy sutil (rojo tenue en Modo Visión Nocturna OLED)
          ctx.strokeStyle = nightVision
            ? `rgba(182, 74, 68, ${(0.44 * contourStrength).toFixed(3)})`
            : `rgba(208, 198, 166, ${(0.52 * contourStrength).toFixed(3)})`;
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
    };

    drawFrame(animTimeRef.current);

    const shouldAnimate =
      animateAtmosphere &&
      size >= 80 &&
      (hasClouds ||
        hasCirrus ||
        precip.kind !== 'none' ||
        isSolarEclipseActive ||
        (starSkyFactor > 0.2 && effectiveClouds < 65));
    if (!shouldAnimate) return;

    let rafId = 0;
    let lastTs = performance.now();
    let inViewport = true;
    // Throttle a ~24 FPS (41 ms) + pausa fuera de viewport para ahorrar batería OLED en rutas nocturnas
    const MIN_FRAME_INTERVAL_MS = 41;
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const tick = (now: number) => {
      if (!inViewport || document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }
      const elapsed = now - lastTs;
      if (elapsed < MIN_FRAME_INTERVAL_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, elapsed / 1000);
      lastTs = now;
      animTimeRef.current += dt;
      drawFrame(animTimeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === 0 && inViewport && document.visibilityState !== 'hidden') {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        startLoop();
      }
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && canvasRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          inViewport = entries.some((entry) => entry.isIntersecting);
          if (inViewport) startLoop();
          else stopLoop();
        },
        { threshold: 0.01 },
      );
      observer.observe(canvasRef.current);
    }

    startLoop();
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      observer?.disconnect();
      stopLoop();
    };
  }, [
    phase,
    visualTiltRad,
    altitudeDeg,
    sunAltitudeDeg,
    cloudsPercent,
    cloudLowPercent,
    cloudMediumPercent,
    cloudHighPercent,
    fogPercent,
    precipitationProbabilityPercent,
    precipitationMm,
    windSpeedMs,
    temperatureC,
    visibilityMeters,
    weatherSeverity,
    precipitationType,
    animateAtmosphere,
    size,
    earthshineOpacity,
    showGlow,
    showCloudyPhaseContour,
    eclipseState,
    solarEclipseState,
    solarProximity,
    photoAlbedo,
    nightVision,
  ]);

  const showSkyBackdrop = showGlow && size >= 64;
  const padX = showSkyBackdrop ? Math.round(size * 0.30) : showGlow ? Math.round(size * 0.24) : 8;
  const padY = showSkyBackdrop ? Math.round(size * 0.17) : showGlow ? Math.round(size * 0.24) : 8;
  const totalW = size + padX * 2;
  const totalH = size + padY * 2;

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${totalW}px`,
        height: `${totalH}px`,
        maxWidth: '100%',
        display: 'block',
        flexShrink: 0,
      }}
      role="img"
      aria-label={
        ariaLabel ??
        `Representación lunar en fase ${Math.round(((phase % 1) + 1) % 1 * 100)}%, altitud ${altitudeDeg.toFixed(1)} grados, nubosidad ${Math.round(cloudsPercent)}%, lluvia ${Math.round(precipitationProbabilityPercent)}%`
      }
    />
  );
};
