import React, { useEffect, useRef, useState } from 'react';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type { LunarEclipseVisualState } from '@/core/utils/celestialEvents';
import type { WeatherSeverity } from '@/domain/models';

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
  /** Altitud lunar actual en grados (si <= 0°, se atenúa ligeramente indicando bajo horizonte) */
  altitudeDeg?: number;
  /** Altitud solar actual en grados (para simular cielo nocturno estrellado, crepúsculo o cielo diurno azul/gris) */
  sunAltitudeDeg?: number;
  /** Porcentaje de nubosidad actual (0 a 100 %) */
  cloudsPercent?: number;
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
  /** Condición meteorológica simplificada (rain, storm, snow, fog, etc.) */
  weatherSeverity?: WeatherSeverity;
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
  /** Estado instantáneo de eclipse lunar (umbra terrestre + Luna de Sangre en tiempo real) */
  eclipseState?: LunarEclipseVisualState | null;
  /** Etiqueta accesible opcional */
  ariaLabel?: string;
}

const TEXTURE_RES = 256;
const CLOUD_W = 256;
const CLOUD_H = 128;

let cachedProceduralAlbedo: Uint8ClampedArray | null = null;
let cachedCloudDensity: Float32Array | null = null;

/** Semillas deterministas de partículas de lluvia/nieve (cero allocs por frame) */
interface PrecipParticle {
  readonly x0: number; // [0, 1)
  readonly y0: number; // [0, 1)
  readonly speed: number; // multiplicador de velocidad
  readonly length: number; // longitud relativa de gota o radio de copo
  readonly alpha: number; // opacidad base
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

/** Semillas deterministas de estrellas para cielo despejado/poco nuboso y crepúsculo */
interface SkyStar {
  readonly fx: number; // [0, 1] posición horizontal en el lienzo celeste
  readonly fy: number; // [0, 1] posición vertical en el lienzo celeste
  readonly radius: number;
  readonly brightness: number; // 0.35..1.0
  readonly twinkleSpeed: number;
  readonly twinklePhase: number;
  readonly tint: 'white' | 'blue' | 'warm';
  readonly hasGlint: boolean;
}

const SKY_STARS: readonly SkyStar[] = Array.from({ length: 62 }, (_, i) => {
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
 * Aplica un difuminado suave y simétrico en los 4 bordes de un rectángulo (Propuesta A)
 * para integrar el cielo atmosférico y las nubes en la tarjeta sin cortes rectos ni forma circular.
 */
function applySoftRectFeatherMask(
  targetCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  featherXRatio = 0.145,
  featherYRatio = 0.16,
): void {
  targetCtx.globalCompositeOperation = 'destination-in';

  const maskX = targetCtx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0, 'rgba(0, 0, 0, 0)');
  maskX.addColorStop(featherXRatio, 'rgba(0, 0, 0, 1)');
  maskX.addColorStop(1 - featherXRatio, 'rgba(0, 0, 0, 1)');
  maskX.addColorStop(1, 'rgba(0, 0, 0, 0)');
  targetCtx.fillStyle = maskX;
  targetCtx.fillRect(0, 0, w, h);

  const maskY = targetCtx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0, 'rgba(0, 0, 0, 0)');
  maskY.addColorStop(featherYRatio, 'rgba(0, 0, 0, 1)');
  maskY.addColorStop(1 - featherYRatio, 'rgba(0, 0, 0, 1)');
  maskY.addColorStop(1, 'rgba(0, 0, 0, 0)');
  targetCtx.fillStyle = maskY;
  targetCtx.fillRect(0, 0, w, h);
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

/**
 * Calcula la paleta cenit / centro / horizonte del cielo según altitud solar, nubosidad y tormenta.
 * Respeta estrictamente el modo Visión Nocturna Rojo OLED (#000 / carmesí tenue).
 */
function resolveSkyPalette(
  sunAltitudeDeg: number,
  cloudsPercent: number,
  isStorm: boolean,
  nightVision: boolean,
): {
  top: [number, number, number];
  mid: [number, number, number];
  bottom: [number, number, number];
  alpha: number;
} {
  const cov = clamp01(cloudsPercent / 100);

  if (nightVision) {
    if (sunAltitudeDeg <= -12) {
      return { top: [0, 0, 0], mid: [4, 0, 1], bottom: [8, 1, 2], alpha: 0.78 };
    }
    const dayAmt = clamp01((sunAltitudeDeg + 12) / 30);
    const top: [number, number, number] = [Math.round(lerp(6, 36, dayAmt)), Math.round(lerp(1, 5, dayAmt)), Math.round(lerp(1, 6, dayAmt))];
    const bottom: [number, number, number] = [Math.round(lerp(12, 54, dayAmt)), Math.round(lerp(2, 8, dayAmt)), Math.round(lerp(3, 9, dayAmt))];
    return { top, mid: mixRgb(top, bottom, 0.5), bottom, alpha: lerp(0.82, 0.90, dayAmt) };
  }

  // Paletas base despejadas según fase solar
  let clearTop: [number, number, number];
  let clearMid: [number, number, number];
  let clearBot: [number, number, number];

  if (sunAltitudeDeg <= -12) {
    // Noche cerrada despejada: índigo cósmico profundo
    clearTop = [4, 10, 26];
    clearMid = [8, 18, 42];
    clearBot = [13, 27, 58];
  } else if (sunAltitudeDeg <= -4) {
    // Crepúsculo náutico / astronómico: índigo profundo arriba + halo cobalto y rubor tenue abajo
    const t = clamp01((sunAltitudeDeg + 12) / 8);
    clearTop = mixRgb([4, 10, 26], [16, 40, 92], t);
    clearMid = mixRgb([8, 18, 42], [44, 68, 128], t);
    clearBot = mixRgb([13, 27, 58], [148, 86, 98], t);
  } else if (sunAltitudeDeg <= 6) {
    // Crepúsculo civil / Hora Azul y Hora Dorada: azul zafiro arriba + violeta/dorado al horizonte
    const t = clamp01((sunAltitudeDeg + 4) / 10);
    clearTop = mixRgb([16, 40, 92], [38, 118, 206], t);
    clearMid = mixRgb([44, 68, 128], [106, 152, 212], t);
    clearBot = mixRgb([148, 86, 98], [234, 174, 118], t);
  } else {
    // Día solar pleno: azul celeste luminoso proporcional a la altura del Sol
    const t = clamp01((sunAltitudeDeg - 6) / 34);
    clearTop = mixRgb([38, 118, 206], [42, 134, 226], t);
    clearMid = mixRgb([106, 152, 212], [86, 166, 238], t);
    clearBot = mixRgb([234, 174, 118], [156, 208, 248], Math.min(1, t * 2.2));
  }

  // Paleta encapotada/gris (más gris luminosa de día, pizarra oscura en tormenta o de noche)
  const dayWeight = smoothstep(-5, 8, sunAltitudeDeg);
  const overcastTop: [number, number, number] = isStorm
    ? mixRgb([12, 18, 30], [72, 82, 96], dayWeight)
    : mixRgb([14, 22, 38], [116, 128, 142], dayWeight);
  const overcastMid: [number, number, number] = isStorm
    ? mixRgb([18, 26, 40], [90, 100, 114], dayWeight)
    : mixRgb([20, 30, 48], [140, 151, 165], dayWeight);
  const overcastBot: [number, number, number] = isStorm
    ? mixRgb([24, 34, 50], [108, 118, 132], dayWeight)
    : mixRgb([26, 38, 58], [162, 172, 184], dayWeight);

  // De día con pocas nubes (<45%), el cielo sigue azul vivo y son las nubes blancas las que flotan encima;
  // al pasar de ~55% hacia 100% nubosidad, el fondo del cielo se vuelve progresivamente gris encapotado.
  const skyGreyMix = smoothstep(0.42, 0.96, cov) * (isStorm ? 1.0 : 0.92);

  return {
    top: mixRgb(clearTop, overcastTop, skyGreyMix),
    mid: mixRgb(clearMid, overcastMid, skyGreyMix),
    bottom: mixRgb(clearBot, overcastBot, skyGreyMix),
    alpha: lerp(0.88, 0.97, dayWeight),
  };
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
    const vertFade = Math.sin(ny * Math.PI);

    for (let x = 0; x < CLOUD_W; x += 1) {
      const nx = x / CLOUD_W;
      const n1 = tileableNoiseX(nx * 4, ny * 6.5 + 1.3, 4);
      const n2 = tileableNoiseX(nx * 8 + 1.7, ny * 13.0 + 4.1, 8);
      const n3 = tileableNoiseX(nx * 16 + 3.1, ny * 26.0 + 8.7, 16);
      const n4 = tileableNoiseX(nx * 32 + 5.9, ny * 48.0 + 2.4, 32);

      const raw = n1 * 0.5 + n2 * 0.28 + n3 * 0.14 + n4 * 0.08;
      field[y * CLOUD_W + x] = Math.max(0, Math.min(1, raw * (0.45 + 0.55 * vertFade)));
    }
  }

  cachedCloudDensity = field;
  return field;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getProceduralLunarAlbedo(): Uint8ClampedArray {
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

function buildCloudLayerCanvas(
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
  const threshold = 0.78 - cov * 0.64;
  const softness = 0.24 + (1 - cov) * 0.08;
  const maxOpacity = Math.min(0.95, 0.34 + cov * 0.62 + (isStorm ? 0.08 : 0));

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
        // Color nocturno de nube (azul marino profundo + bordes plateados por la Luna)
        const stormDark = isStorm ? 0.72 : 1;
        const nightR = (11 + (1 - coreThickness) * 26) * stormDark + backlit * 185;
        const nightG = (21 + (1 - coreThickness) * 38) * stormDark + backlit * 188;
        const nightB = (45 + (1 - coreThickness) * 56) * stormDark + backlit * 192;

        // Color diurno de nube: blanco luminoso en día parcial, gris encapotado en día cubierto/tormenta
        const overcastMix = smoothstep(0.60, 0.96, cov);
        const dayBrightCore = isStorm ? 96 : lerp(214, 146, overcastMix);
        const dayBrightEdge = isStorm ? 148 : lerp(252, 186, overcastMix);
        const dayShade = lerp(dayBrightEdge, dayBrightCore, coreThickness);
        const dayR = dayShade * (isStorm ? 0.94 : 0.99);
        const dayG = dayShade * (isStorm ? 0.97 : 1.0);
        const dayB = Math.min(255, dayShade * (isStorm ? 1.04 : 1.02));

        // Color crepuscular: nube pizarra-violeta con destellos dorados/rosados en bordes finos
        const twiR = lerp(42, 128, 1 - coreThickness) + thinEdge * 112;
        const twiG = lerp(46, 98, 1 - coreThickness) + thinEdge * 74;
        const twiB = lerp(74, 122, 1 - coreThickness) + thinEdge * 48;

        // Mezcla suave Noche -> Crepúsculo -> Día
        const baseR = lerp(nightR, dayR, daylightFactor);
        const baseG = lerp(nightG, dayG, daylightFactor);
        const baseB = lerp(nightB, dayB, daylightFactor);

        r = lerp(baseR, twiR, twilightFactor * 0.78);
        g = lerp(baseG, twiG, twilightFactor * 0.78);
        b = lerp(baseB, twiB, twilightFactor * 0.78);
      }

      out[idx] = Math.max(0, Math.min(255, Math.round(r)));
      out[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      out[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      out[idx + 3] = Math.round(Math.min(1, alphaMask * maxOpacity) * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
}

/**
 * Calcula la intensidad visual de precipitación (0.0 a 1.0) y tipo ('none' | 'rain' | 'snow')
 * combinando mm/h, probabilidad de precipitación (%) y código WMO (`weatherSeverity`).
 */
function resolvePrecipitationVisual(
  precipitationMm: number,
  precipitationProbabilityPercent: number,
  severity: WeatherSeverity,
  temperatureC = 10,
): { kind: 'none' | 'rain' | 'snow'; intensity: number; isStorm: boolean } {
  const isStorm = severity === 'storm';
  const hasAnyPrecip =
    severity === 'rain' ||
    severity === 'snow' ||
    isStorm ||
    precipitationMm >= 0.05 ||
    precipitationProbabilityPercent >= 45;

  if (severity === 'snow' || (temperatureC < 0 && hasAnyPrecip && !isStorm)) {
    const mmFactor = Math.min(1, precipitationMm / 2.2);
    const popFactor = Math.max(0, (precipitationProbabilityPercent - 20) / 80);
    return {
      kind: 'snow',
      intensity: Math.max(0.28, Math.min(1, Math.max(mmFactor, popFactor * 0.75))),
      isStorm: false,
    };
  }

  if (hasAnyPrecip) {
    const mmFactor = Math.min(1, Math.sqrt(Math.max(0, precipitationMm) / 3.5));
    const popFactor = Math.max(0, (precipitationProbabilityPercent - 35) / 65);
    const base = isStorm ? 0.78 : severity === 'rain' ? 0.38 : 0.16;
    return {
      kind: temperatureC < 0 ? 'snow' : 'rain',
      intensity: Math.max(base, Math.min(1, Math.max(mmFactor, popFactor * 0.72))),
      isStorm,
    };
  }

  return { kind: 'none', intensity: 0, isStorm: false };
}

export const RealisticMoonWidget: React.FC<RealisticMoonWidgetProps> = ({
  phase,
  visualTiltRad = 0,
  altitudeDeg = 30,
  sunAltitudeDeg = -25,
  cloudsPercent = 0,
  precipitationProbabilityPercent = 0,
  precipitationMm = 0,
  windSpeedMs = 2,
  temperatureC = 10,
  visibilityMeters = 12_000,
  weatherSeverity = 'clear',
  animateAtmosphere = true,
  size = 136,
  textureUrl = '/images/moon_full_hd.png',
  earthshineOpacity = 0.075,
  showGlow = true,
  eclipseState = null,
  ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadedSphereRef = useRef<HTMLCanvasElement | null>(null);
  const cloudLayerRef = useRef<HTMLCanvasElement | null>(null);
  const skyBufferRef = useRef<HTMLCanvasElement | null>(null);
  const atmosphereBufferRef = useRef<HTMLCanvasElement | null>(null);

  const lastShadedKeyRef = useRef<string>('');
  const lastCloudKeyRef = useRef<string>('');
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
    );
    // Niebla/bruma atmosférica cuando hay código fog o visibilidad < 6 km
    const fogFactor =
      weatherSeverity === 'fog'
        ? Math.max(0.45, Math.min(0.88, 1 - visibilityMeters / 6_000))
        : visibilityMeters < 5_000
          ? Math.max(0, Math.min(0.55, (5_000 - visibilityMeters) / 5_000 * 0.55))
          : 0;

    if (canvas.width !== Math.round(totalW * dpr) || canvas.height !== Math.round(totalH * dpr)) {
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
    }

    const normPhase = ((phase % 1) + 1) % 1;
    const illumination = (1 - Math.cos(2 * Math.PI * normPhase)) / 2;
    const daylightFactor = smoothstep(-4, 9, sunAltitudeDeg);
    const twilightFactor =
      sunAltitudeDeg > -13 && sunAltitudeDeg < 7
        ? Math.sin(clamp01((sunAltitudeDeg + 13) / 20) * Math.PI)
        : 0;
    const starSkyFactor = smoothstep(-2, -13, sunAltitudeDeg);

    // 1. Esfera lunar sombreada
    const shadedKey = `${Math.round(normPhase * 360)}_${photoAlbedo ? 'photo' : 'proc'}_${Math.round(earthshineOpacity * 1000)}_${nightVision ? 'nv' : 'std'}`;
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
            const darkFactor = (1 - litFactor) * earthshineOpacity;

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
              outR = baseR * (litFactor * 1.04 + darkFactor * 0.78);
              outG = baseG * (litFactor * 1.01 + darkFactor * 0.88);
              outB = baseB * (litFactor * 0.94 + darkFactor * 1.28);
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

    // 2. Capa de nubes + búfer atmosférico (nubes + niebla + lluvia/nieve con máscara radial suave)
    const effectiveClouds =
      precip.kind !== 'none' ? Math.max(clampedClouds, 38) : clampedClouds;
    const hasClouds = effectiveClouds >= 5;
    const hasAtmosphereOverlay = hasClouds || precip.kind !== 'none' || fogFactor > 0.05;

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

    // Velocidad de deriva de nubes acoplada al viento real (m/s)
    const cloudDriftSpeed = 4.2 + Math.min(16, Math.max(0, windSpeedMs)) * 1.15;
    // Inclinación horizontal de la lluvia/nieve según el viento real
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

      // 0. Fondo atmosférico cuadrado/rectangular con bordes difuminados suaves (Propuesta A)
      if (showSkyBackdrop && skyBufferRef.current) {
        const sCtx = skyBufferRef.current.getContext('2d');
        if (sCtx) {
          const sky = resolveSkyPalette(sunAltitudeDeg, effectiveClouds, precip.isStorm, nightVision);
          sCtx.save();
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sCtx.clearRect(0, 0, totalW, totalH);

          const skyGrad = sCtx.createLinearGradient(0, 0, 0, totalH);
          skyGrad.addColorStop(0, `rgba(${sky.top[0]}, ${sky.top[1]}, ${sky.top[2]}, ${sky.alpha})`);
          skyGrad.addColorStop(0.56, `rgba(${sky.mid[0]}, ${sky.mid[1]}, ${sky.mid[2]}, ${sky.alpha})`);
          skyGrad.addColorStop(1, `rgba(${sky.bottom[0]}, ${sky.bottom[1]}, ${sky.bottom[2]}, ${sky.alpha})`);
          sCtx.fillStyle = skyGrad;
          sCtx.beginPath();
          sCtx.roundRect(0, 0, totalW, totalH, 16);
          sCtx.fill();

          // Campo estelar realista detrás de la Luna (nítido en noche despejada, atenuado por nubes/niebla/crepúsculo)
          const clearStarWeight = starSkyFactor * (1 - fogFactor * 0.85) * (1 - Math.pow(cov, 1.35) * 0.86);
          if (clearStarWeight > 0.04) {
            const moonGlareDim = 1 - illumination * 0.16;
            for (let i = 0; i < SKY_STARS.length; i += 1) {
              const st = SKY_STARS[i];
              // En crepúsculo temprano solo asoman las estrellas más brillantes en la zona alta del cielo
              if (starSkyFactor < 0.45 && (!st.hasGlint || st.fy > 0.62) && i > 22) continue;
              const sx = st.fx * totalW;
              const sy = st.fy * totalH;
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

              // Destello sutil en cruz para las estrellas de primera magnitud en noches claras
              if (st.hasGlint && clearStarWeight > 0.45 && !nightVision && size >= 84) {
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

          // Difuminado elegante en los 4 lados del cuadro atmosférico
          applySoftRectFeatherMask(sCtx, totalW, totalH, 0.14, 0.155);
          sCtx.restore();

          ctx.drawImage(skyBufferRef.current, 0, 0, totalW, totalH);
        }
      }

      // Relámpago sutil interno en nubes de tormenta (desactivado en modo Visión Nocturna)
      let stormPulse = 0;
      if (precip.isStorm && !nightVision) {
        const cycle = tSec % 5.4;
        if (cycle > 4.8 && cycle < 5.05) {
          stormPulse = Math.sin(((cycle - 4.8) / 0.25) * Math.PI) * 0.42;
        }
      }

      // Halo / corona atmosférica lunar (se atenúa de día porque el cielo azul domina el resplandor)
      if (showGlow) {
        const dayHaloFade = nightVision ? 1 : 1 - daylightFactor * 0.88;
        const cloudHaloMod = cov > 0.75 ? 1 - (cov - 0.75) * 2.1 : 1 + cov * 0.25;
        const glowStrength =
          (0.08 + illumination * 0.34 + fogFactor * 0.16) *
          (isBelowHorizon ? 0.32 : 1) *
          (nightVision ? 0.42 : 1) *
          dayHaloFade *
          Math.max(0.25, cloudHaloMod);
        if (glowStrength > 0.015) {
          const haloRadius = radius * (1.28 + illumination * 0.2 + cov * 0.14 + fogFactor * 0.16);
          const grad = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, haloRadius);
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

      // Disco lunar sombreado con rotación topocéntrica
      // De día, la cara oscura de la Luna se funde ópticamente con el cielo azul/gris (compositing 'screen')
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(visualTiltRad);
      const cloudMoonDim = cov > 0.65 ? 1 - (cov - 0.65) * 0.96 : 1;
      const fogMoonDim = 1 - fogFactor * 0.38;
      const baseMoonAlpha =
        (isBelowHorizon ? 0.44 : 1.0) * Math.max(0.28, cloudMoonDim * fogMoonDim);

      if (shadedSphereRef.current) {
        if (!nightVision && daylightFactor > 0.05 && showSkyBackdrop) {
          // Porción nocturna (desaparece al 100% en pleno día para que no haya disco negro sobre cielo azul)
          const nightPassAlpha = baseMoonAlpha * (1 - daylightFactor);
          if (nightPassAlpha > 0.02) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = nightPassAlpha;
            ctx.drawImage(shadedSphereRef.current, -radius, -radius, size, size);
          }

          // Porción diurna realista: luz reflejada lunar sumada sobre la atmósfera diurna (contraste según fase y sol)
          const sunWashout = clamp01(sunAltitudeDeg / 55) * 0.28 * (1 - illumination * 0.72);
          const dayVisibilityFactor = clamp01(
            (0.45 + 0.55 * Math.pow(illumination, 0.45)) * (1 - sunWashout),
          );
          const dayPassAlpha = baseMoonAlpha * daylightFactor * dayVisibilityFactor;
          if (dayPassAlpha > 0.02) {
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = dayPassAlpha;
            ctx.drawImage(shadedSphereRef.current, -radius, -radius, size, size);
          }
          ctx.globalCompositeOperation = 'source-over';
        } else {
          ctx.globalAlpha = baseMoonAlpha;
          ctx.drawImage(shadedSphereRef.current, -radius, -radius, size, size);
        }
      }

      // 2B. Simulación física en tiempo real de Eclipse Lunar (Penumbra + Umbra curva + Luna de Sangre)
      if (eclipseState && eclipseState.stage !== 'none') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, radius - 0.3, 0, Math.PI * 2);
        ctx.clip();

        // Oscurecimiento penumbral suave (coloración té/cobriza)
        if (eclipseState.penumbraIntensity > 0.02) {
          const penAlpha = eclipseState.penumbraIntensity * (eclipseState.stage === 'penumbral' ? 0.34 : 0.24);
          ctx.fillStyle = nightVision
            ? `rgba(48, 6, 6, ${penAlpha})`
            : `rgba(116, 46, 22, ${penAlpha})`;
          ctx.fillRect(-radius, -radius, size, size);
        }

        // Cono de umbra terrestre real (radio ~2.65× radio lunar) cruzando el disco en tiempo real
        if (eclipseState.umbraCoverage > 0.005) {
          const umbraR = radius * 2.65;
          const entryDist = umbraR + radius;
          const mag = Math.max(0.08, eclipseState.maxUmbraMagnitude || 1.15);
          const minDist = Math.max(0, entryDist - mag * 2 * radius);
          const halfChord = Math.sqrt(Math.max(0, entryDist * entryDist - minDist * minDist));
          const ux = -eclipseState.sweepProgress * halfChord;
          const uy = -minDist;

          // Capa de atenuación oscura + tono rojo cobrizo (refracción atmosférica terrestre)
          const umbraGrad = ctx.createRadialGradient(
            ux,
            uy,
            umbraR * 0.12,
            ux,
            uy,
            umbraR * 1.06,
          );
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

          ctx.globalCompositeOperation = 'multiply';
          ctx.fillStyle = umbraGrad;
          ctx.beginPath();
          ctx.arc(ux, uy, umbraR * 1.06, 0, Math.PI * 2);
          ctx.fill();

          // Resplandor cobrizo atmosférico (escala de Danjon) visible durante parcial profundo y totalidad
          const bloodGlowGrad = ctx.createRadialGradient(
            ux,
            uy,
            umbraR * 0.1,
            ux,
            uy,
            umbraR * 1.02,
          );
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

          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = bloodGlowGrad;
          ctx.beginPath();
          ctx.arc(ux, uy, umbraR * 1.02, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (daylightFactor < 0.72 || nightVision) {
        ctx.strokeStyle = nightVision
          ? 'rgba(153, 52, 52, 0.28)'
          : eclipseState && eclipseState.stage !== 'none'
            ? 'rgba(232, 98, 44, 0.36)'
            : isBelowHorizon
              ? `rgba(164, 176, 192, ${(0.22 * (1 - daylightFactor)).toFixed(2)})`
              : `rgba(221, 229, 242, ${(0.14 * (1 - daylightFactor)).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, radius - 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Atmósfera compuesta (Nubes + Bruma/Niebla + Lluvia/Nieve) con difuminado rectangular suave
      if (hasAtmosphereOverlay && atmosphereBufferRef.current) {
        const aCtx = atmosphereBufferRef.current.getContext('2d');
        if (aCtx) {
          aCtx.save();
          aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          aCtx.clearRect(0, 0, totalW, totalH);

          // 3A. Nubes volumétricas con deriva acoplada al viento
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

            if (effectiveClouds >= 28) {
              const y2 = cy - tileH * 0.62;
              aCtx.globalAlpha = Math.min(0.76, (cov - 0.22) * 0.95);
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

          // 3B. Bruma / Niebla realista en montaña (baja visibilidad)
          if (fogFactor > 0.05) {
            const mistGrad = aCtx.createLinearGradient(0, 0, 0, totalH);
            if (nightVision) {
              mistGrad.addColorStop(0, `rgba(60, 12, 14, ${fogFactor * 0.16})`);
              mistGrad.addColorStop(1, `rgba(92, 18, 22, ${fogFactor * 0.45})`);
            } else {
              mistGrad.addColorStop(0, `rgba(176, 196, 224, ${fogFactor * 0.14})`);
              mistGrad.addColorStop(0.65, `rgba(148, 174, 210, ${fogFactor * 0.36})`);
              mistGrad.addColorStop(1, `rgba(120, 148, 188, ${fogFactor * 0.50})`);
            }
            aCtx.globalAlpha = 1;
            aCtx.fillStyle = mistGrad;
            aCtx.fillRect(0, 0, totalW, totalH);
          }

          // 3C. Destello interno sutil en tormentas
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

          // 3D. Precipitación realista: Lluvia inclinada por el viento o Nieve flotante
          if (precip.kind === 'rain') {
            const activeCount = Math.max(8, Math.round(PRECIP_PARTICLES.length * precip.intensity));
            const fallSpeed = 145 + precip.intensity * 115; // px/s
            const dropLenBase = Math.max(7, size * (0.095 + precip.intensity * 0.06));
            const dxPerPx = -windSlantFactor; // el viento inclina los hilos de lluvia

            aCtx.lineCap = 'round';
            for (let i = 0; i < activeCount; i += 1) {
              const p = PRECIP_PARTICLES[i];
              const yProgress = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 24)) - 12;
              const xShift = (yProgress * dxPerPx) % totalW;
              const xPos = ((p.x0 * totalW + xShift) % totalW + totalW) % totalW;

              const len = dropLenBase * p.length;
              const xEnd = xPos + len * dxPerPx;
              const yEnd = yProgress + len;

              const dropAlpha = p.alpha * (0.38 + precip.intensity * 0.55);
              aCtx.strokeStyle = nightVision
                ? `rgba(195, 58, 52, ${dropAlpha * 0.72})`
                : `rgba(186, 218, 252, ${dropAlpha})`;
              aCtx.lineWidth = precip.intensity > 0.65 ? 1.25 : 1.0;

              aCtx.beginPath();
              aCtx.moveTo(xPos, yProgress);
              aCtx.lineTo(xEnd, yEnd);
              aCtx.stroke();
            }
          } else if (precip.kind === 'snow') {
            const activeCount = Math.max(10, Math.round(PRECIP_PARTICLES.length * precip.intensity));
            const fallSpeed = 24 + precip.intensity * 26; // caída lenta de nieve

            for (let i = 0; i < activeCount; i += 1) {
              const p = PRECIP_PARTICLES[i];
              const yPos = ((p.y0 * totalH + tSec * fallSpeed * p.speed) % (totalH + 12)) - 6;
              const sway = Math.sin(tSec * 1.8 + p.swayPhase) * 6;
              const windDrift = -tSec * (6 + windSpeedMs * 2.5) * p.speed;
              const xPos = (((p.x0 * totalW + sway + windDrift) % totalW) + totalW) % totalW;
              const flakeR = 1.2 + p.length * 1.4;
              const flakeAlpha = p.alpha * (0.55 + precip.intensity * 0.42);

              aCtx.fillStyle = nightVision
                ? `rgba(216, 74, 74, ${flakeAlpha * 0.75})`
                : `rgba(236, 244, 255, ${flakeAlpha})`;
              aCtx.beginPath();
              aCtx.arc(xPos, yPos, flakeR, 0, Math.PI * 2);
              aCtx.fill();
            }
          }

          // Máscara suave en los 4 bordes (coherente con el marco cuadrado/rectangular del cielo)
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

      ctx.restore();
    };

    drawFrame(animTimeRef.current);

    const shouldAnimate =
      animateAtmosphere &&
      size >= 80 &&
      (hasClouds || precip.kind !== 'none' || (starSkyFactor > 0.2 && effectiveClouds < 65));
    if (!shouldAnimate) return;

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      animTimeRef.current += dt;
      drawFrame(animTimeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === 0 && document.visibilityState !== 'hidden') {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    startLoop();
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, [
    phase,
    visualTiltRad,
    altitudeDeg,
    sunAltitudeDeg,
    cloudsPercent,
    precipitationProbabilityPercent,
    precipitationMm,
    windSpeedMs,
    temperatureC,
    visibilityMeters,
    weatherSeverity,
    animateAtmosphere,
    size,
    earthshineOpacity,
    showGlow,
    eclipseState,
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
