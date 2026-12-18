/**
 * Generador local (HTML5 Canvas) de Tarjeta Visual "Compartir quedada" (1080x1350 PNG)
 * con Luna fotográfica HD real (fase, inclinación, nubes, lluvia/nieve, niebla y eclipse)
 * + Mini Arco Lunar que destaca exactamente la franja elegida (Óptima o Propuesta).
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { getTranslations } from '@/core/i18n/activeLanguage';
import { getV12Strings } from '@/core/i18n/v12Strings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { shareNativeWalkCard } from '@/core/native/moonWalkerNative';
import type { LinkedRouteSession } from '@/core/state/useMoonWalkerStore';
import { decodeHtmlEntities } from '@/core/utils/externalRouteResolver';
import { getLunarEclipseStateAt } from '@/core/utils/celestialEvents';
import { buildRouteTerrainNarrative } from '@/core/utils/routeTerrainAnalyzer';
import {
  calculateFeelsLikeC,
  formatTemperature,
  formatWindSpeed,
  formatWindWithDirection,
} from '@/core/utils/formatters';
import { buildMomentNarrative } from '@/core/utils/momentNarrativeBuilder';
import { decomposeAtmosphereObstruction } from '@/core/utils/moonScoreCalculator';
import type { ProRouteReport } from '@/core/utils/routeReportBuilder';
import {
  azimuthToCardinal,
  formatAltitudeDeg,
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import {
  buildCloudLayerCanvas,
  getProceduralLunarAlbedo,
  MOON_CLOUD_H,
  MOON_CLOUD_W,
} from '@/design_system/RealisticMoonWidget';
import type {
  HourlyMoonEvaluation,
  OptimalWindow,
  SavedLocation,
  UserSettings,
  WeatherSeverity,
} from '@/domain/models';

export interface ShareWalkCardParams {
  readonly location: SavedLocation;
  readonly windowData: OptimalWindow;
  readonly phase: number;
  readonly phaseName: string;
  readonly temperatureC: number;
  readonly temperatureUnit: UserSettings['temperatureUnit'];
  readonly windUnit?: UserSettings['windUnit'];
  readonly lang: AppLanguage;
  /** Título personalizado en la tarjeta (ej. "PROPUESTA DE SALIDA" vs "VENTANA ÓPTIMA LUNAR") */
  readonly cardHeading?: string;
  /** Texto personalizado que acompaña a la tarjeta al compartir */
  readonly customMessage?: string;
  /** Es propuesta personalizada del usuario (cambia acento visual del tramo en el mini arco) */
  readonly isCustomProposal?: boolean;
  /** Evaluación representativa del tramo elegido (inclinación, altitud, clima, eclipse) */
  readonly representativeEval?: HourlyMoonEvaluation | null;
  /** Serie de evaluaciones (~24h) para dibujar el Mini Arco Lunar destacando la franja elegida */
  readonly arcEvaluations?: readonly HourlyMoonEvaluation[];
  /** Relación de aspecto de la tarjeta PNG: '4:5' (Feed/WhatsApp) o '9:16' (Stories · Pro) */
  readonly aspectRatio?: '4:5' | '9:16';
  /** Ruta externa vinculada activa (Wikiloc/Komoot/GPX) para enriquecer tarjeta con perfil y enlace */
  readonly linkedRoute?: LinkedRouteSession | null;
  /** Informe breve por 3 tercios + experiencia media ponderada (exclusivo Pro) */
  readonly proRouteReport?: ProRouteReport | null;
}

const MOON_TEX_RES = 256;
let cachedMoonImgPromise: Promise<Uint8ClampedArray | null> | null = null;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function loadMoonAlbedoCached(): Promise<Uint8ClampedArray | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  if (cachedMoonImgPromise) return cachedMoonImgPromise;

  cachedMoonImgPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const off = document.createElement('canvas');
        off.width = MOON_TEX_RES;
        off.height = MOON_TEX_RES;
        const octx = off.getContext('2d');
        if (!octx) {
          resolve(null);
          return;
        }
        octx.drawImage(img, 0, 0, MOON_TEX_RES, MOON_TEX_RES);
        resolve(octx.getImageData(0, 0, MOON_TEX_RES, MOON_TEX_RES).data);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/images/moon_full_hd.png';
  });

  return cachedMoonImgPromise;
}

function drawRealisticMoonForCard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  options: {
    phase: number;
    visualTiltRad: number;
    altitudeDeg: number;
    sunAltitudeDeg: number;
    cloudsPercent: number;
    precipitationProbabilityPercent: number;
    precipitationMm: number;
    temperatureC: number;
    visibilityMeters: number;
    severity: WeatherSeverity;
    midUtcMs: number;
    photoAlbedo: Uint8ClampedArray | null;
  },
): void {
  const {
    phase,
    visualTiltRad,
    altitudeDeg,
    sunAltitudeDeg,
    cloudsPercent,
    precipitationProbabilityPercent,
    precipitationMm,
    temperatureC,
    visibilityMeters,
    severity,
    midUtcMs,
    photoAlbedo,
  } = options;

  const effectiveAlbedo = photoAlbedo ?? getProceduralLunarAlbedo();
  const normPhase = ((phase % 1) + 1) % 1;
  const illum = 0.5 * (1 - Math.cos(normPhase * Math.PI * 2));
  const cov = Math.max(0, Math.min(1, cloudsPercent / 100));
  const daylightFactor = smoothstep(-4, 10, sunAltitudeDeg);
  const twilightFactor = Math.max(
    0,
    Math.min(1, smoothstep(-15, -3, sunAltitudeDeg) * (1 - smoothstep(0, 8, sunAltitudeDeg))),
  );
  const isBelowHorizon = altitudeDeg <= 0;
  const eclipse = getLunarEclipseStateAt(midUtcMs);
  const isBloodHalo = eclipse.stage === 'total' || eclipse.umbraCoverage >= 0.45;

  // 1. Halo atmosférico fiel a la iluminación, nubes y eclipse
  const haloR = r * (1.58 + illum * 0.25);
  const haloAlpha = Math.max(0.08, (0.14 + illum * 0.30) * (isBelowHorizon ? 0.35 : 1) * (1 - cov * 0.55));
  const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, haloR);
  if (isBloodHalo) {
    halo.addColorStop(0, `rgba(218, 72, 28, ${haloAlpha * 1.15})`);
    halo.addColorStop(0.55, `rgba(160, 36, 18, ${haloAlpha * 0.5})`);
    halo.addColorStop(1, 'rgba(8, 18, 41, 0)');
  } else if (isBelowHorizon) {
    halo.addColorStop(0, `rgba(148, 163, 184, ${haloAlpha})`);
    halo.addColorStop(1, 'rgba(8, 18, 41, 0)');
  } else {
    halo.addColorStop(0, `rgba(247, 210, 106, ${haloAlpha})`);
    halo.addColorStop(0.6, `rgba(221, 229, 242, ${haloAlpha * 0.42})`);
    halo.addColorStop(1, 'rgba(8, 18, 41, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Esfera lunar 3D sombreada con textura HD real (o procedimental si no cargó)
  const sphereCanvas = document.createElement('canvas');
  sphereCanvas.width = MOON_TEX_RES;
  sphereCanvas.height = MOON_TEX_RES;
  const sCtx = sphereCanvas.getContext('2d');
  if (sCtx) {
    const outImg = sCtx.createImageData(MOON_TEX_RES, MOON_TEX_RES);
    const out = outImg.data;
    const half = MOON_TEX_RES / 2;
    const phi = 2 * Math.PI * normPhase;
    const sx = Math.sin(phi);
    const sz = -Math.cos(phi);

    for (let py = 0; py < MOON_TEX_RES; py += 1) {
      for (let px = 0; px < MOON_TEX_RES; px += 1) {
        const idx = (py * MOON_TEX_RES + px) * 4;
        const nx = (px + 0.5 - half) / (half - 1.5);
        const ny = (py + 0.5 - half) / (half - 1.5);
        const r2 = nx * nx + ny * ny;
        if (r2 >= 1.0) {
          out[idx + 3] = 0;
          continue;
        }
        const rad = Math.sqrt(r2);
        const nz = Math.sqrt(Math.max(0, 1 - r2));
        const edgeAlpha = 1 - smoothstep(0.975, 1.0, rad);
        const srcAlpha = effectiveAlbedo[idx + 3] / 255;
        const dot = nx * sx + nz * sz;
        const penumbra = smoothstep(-0.075, 0.11, dot);
        const diffuse = dot > 0 ? Math.pow(dot, 0.42) : 0;
        const litFactor = penumbra * (0.28 + 0.72 * diffuse);
        const darkFactor = (1 - litFactor) * 0.085;

        const baseR = effectiveAlbedo[idx];
        const baseG = effectiveAlbedo[idx + 1];
        const baseB = effectiveAlbedo[idx + 2];

        out[idx] = Math.min(255, Math.round(baseR * (litFactor * 1.04 + darkFactor * 0.8)));
        out[idx + 1] = Math.min(255, Math.round(baseG * (litFactor * 1.01 + darkFactor * 0.9)));
        out[idx + 2] = Math.min(255, Math.round(baseB * (litFactor * 0.94 + darkFactor * 1.25)));
        out[idx + 3] = Math.round(edgeAlpha * srcAlpha * 255);
      }
    }
    sCtx.putImageData(outImg, 0, 0);
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(visualTiltRad);
  const cloudDim = cov > 0.65 ? 1 - (cov - 0.65) * 0.85 : 1;
  ctx.globalAlpha = (isBelowHorizon ? 0.45 : 1) * Math.max(0.42, cloudDim);
  ctx.drawImage(sphereCanvas, -r, -r, r * 2, r * 2);

  // 2B. Eclipse lunar en el momento de la franja (si coincide)
  if (eclipse.stage !== 'none') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
    ctx.clip();
    if (eclipse.penumbraIntensity > 0.02) {
      ctx.fillStyle = `rgba(116, 46, 22, ${eclipse.penumbraIntensity * 0.28})`;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    if (eclipse.umbraCoverage > 0.005) {
      const umbraR = r * 2.65;
      const entryDist = umbraR + r;
      const mag = Math.max(0.08, eclipse.maxUmbraMagnitude || 1.15);
      const minDist = Math.max(0, entryDist - mag * 2 * r);
      const halfChord = Math.sqrt(Math.max(0, entryDist * entryDist - minDist * minDist));
      const ux = -eclipse.sweepProgress * halfChord;
      const uy = -minDist;
      const uGrad = ctx.createRadialGradient(ux, uy, umbraR * 0.12, ux, uy, umbraR * 1.05);
      uGrad.addColorStop(0, 'rgba(84, 16, 10, 0.88)');
      uGrad.addColorStop(0.6, 'rgba(136, 28, 14, 0.82)');
      uGrad.addColorStop(0.88, 'rgba(202, 66, 22, 0.68)');
      uGrad.addColorStop(1, 'rgba(202, 66, 22, 0)');
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = uGrad;
      ctx.beginPath();
      ctx.arc(ux, uy, umbraR * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  ctx.strokeStyle = isBloodHalo
    ? 'rgba(232, 98, 44, 0.45)'
    : isBelowHorizon
      ? 'rgba(148, 163, 184, 0.30)'
      : 'rgba(247, 210, 106, 0.30)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Capa atmosférica real volumétrica (mismo motor de nubes orgánicas que RealisticMoonWidget)
  const hasClouds = cloudsPercent >= 12;
  const isSleet = severity === 'sleet';
  const isSnow =
    severity === 'snow' ||
    isSleet ||
    (temperatureC < 0 && (precipitationMm >= 0.08 || precipitationProbabilityPercent >= 45));
  const hasRain =
    isSleet ||
    (!isSnow && (severity === 'rain' || severity === 'storm' || precipitationMm >= 0.08 || precipitationProbabilityPercent >= 45));
  const isFog = severity === 'fog' || visibilityMeters < 4_500;

  if (hasClouds || hasRain || isSnow || isFog) {
    // Nubes volumétricas reales en un lienzo temporal suavemente difuminado en bordes (cero óvalos planos)
    if (hasClouds) {
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = MOON_CLOUD_W;
      cloudCanvas.height = MOON_CLOUD_H;
      buildCloudLayerCanvas(
        cloudCanvas,
        cloudsPercent,
        illum,
        severity === 'storm',
        false,
        daylightFactor,
        twilightFactor,
      );

      const boxW = Math.round(r * 3.1);
      const boxH = Math.round(r * 2.5);
      const veilCanvas = document.createElement('canvas');
      veilCanvas.width = boxW;
      veilCanvas.height = boxH;
      const vCtx = veilCanvas.getContext('2d');
      if (vCtx) {
        vCtx.globalAlpha = Math.min(0.88, 0.40 + cov * 0.46);
        vCtx.drawImage(cloudCanvas, -boxW * 0.12, boxH * 0.04, boxW * 1.24, boxH * 0.88);
        if (cloudsPercent >= 30) {
          vCtx.globalAlpha = Math.min(0.62, cov * 0.56);
          vCtx.drawImage(cloudCanvas, boxW * 0.04, boxH * 0.16, boxW * 1.12, boxH * 0.78);
        }
        // Máscara radial suave para que las nubes se fundan con el cielo nocturno sin ningún corte duro
        vCtx.globalCompositeOperation = 'destination-in';
        const feather = vCtx.createRadialGradient(
          boxW / 2,
          boxH / 2,
          r * 0.45,
          boxW / 2,
          boxH / 2,
          boxW * 0.48,
        );
        feather.addColorStop(0, 'rgba(0,0,0,1)');
        feather.addColorStop(0.68, 'rgba(0,0,0,0.85)');
        feather.addColorStop(1, 'rgba(0,0,0,0)');
        vCtx.fillStyle = feather;
        vCtx.fillRect(0, 0, boxW, boxH);

        ctx.drawImage(veilCanvas, cx - boxW / 2, cy - boxH / 2);
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.42, 0, Math.PI * 2);
    ctx.clip();

    // Niebla/bruma baja
    if (isFog) {
      const fGrad = ctx.createLinearGradient(cx, cy - r * 0.4, cx, cy + r * 1.25);
      fGrad.addColorStop(0, 'rgba(176, 198, 224, 0.04)');
      fGrad.addColorStop(0.6, 'rgba(154, 178, 210, 0.28)');
      fGrad.addColorStop(1, 'rgba(122, 150, 188, 0.46)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
    }

    // Lluvia o nieve
    if (hasRain) {
      ctx.strokeStyle = 'rgba(186, 220, 255, 0.58)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 24; i += 1) {
        const rx = cx + (((i * 83) % 280) - 140) * (r / 115);
        const ry = cy + (((i * 59) % 260) - 130) * (r / 115);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 26);
        ctx.stroke();
      }
    } else if (isSnow) {
      ctx.fillStyle = 'rgba(236, 244, 255, 0.78)';
      for (let i = 0; i < 28; i += 1) {
        const sx = cx + (((i * 71) % 280) - 140) * (r / 115);
        const sy = cy + (((i * 47) % 260) - 130) * (r / 115);
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function drawMiniArcStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  arcEvaluations: readonly HourlyMoonEvaluation[],
  windowData: OptimalWindow,
  isCustomProposal: boolean,
  lang: AppLanguage,
): void {
  if (arcEvaluations.length < 2) return;

  const padX = 20;
  const padTop = 18;
  const padBottom = 30;
  const plotX = x + padX;
  const plotW = w - padX * 2;
  const plotY = y + padTop;
  const plotH = h - padTop - padBottom;

  // Fondo del mini arco
  drawRoundedRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(6, 13, 30, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(221, 229, 242, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  let maxAlt = 55;
  let minAlt = -28;
  for (const ev of arcEvaluations) {
    if (ev.moon.position.altitudeDeg + 8 > maxAlt) maxAlt = Math.min(90, ev.moon.position.altitudeDeg + 8);
    if (ev.moon.position.altitudeDeg - 8 < minAlt) minAlt = Math.max(-70, ev.moon.position.altitudeDeg - 8);
  }

  const xOf = (idx: number) => plotX + (idx / (arcEvaluations.length - 1)) * plotW;
  const yOf = (alt: number) => plotY + ((maxAlt - alt) / Math.max(1, maxAlt - minAlt)) * plotH;
  const horizonY = yOf(0);

  // Franja vertical destacada del intervalo elegido
  const firstIdx = arcEvaluations.findIndex((e) => e.timestampUtcMs >= windowData.startUtcMs);
  let lastIdx = arcEvaluations.length - 1;
  for (let i = arcEvaluations.length - 1; i >= 0; i -= 1) {
    if (arcEvaluations[i].timestampUtcMs <= windowData.endUtcMs) {
      lastIdx = i;
      break;
    }
  }

  const accentStroke = isCustomProposal ? '#38BDF8' : '#F7D26A';
  const accentFillTop = isCustomProposal ? 'rgba(56, 189, 248, 0.36)' : 'rgba(247, 210, 106, 0.36)';
  const accentFillBottom = isCustomProposal ? 'rgba(56, 189, 248, 0.06)' : 'rgba(247, 210, 106, 0.06)';

  if (firstIdx >= 0 && lastIdx >= firstIdx) {
    const x1 = xOf(firstIdx);
    const x2 = Math.max(x1 + 8, xOf(lastIdx));
    const selGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
    selGrad.addColorStop(0, accentFillTop);
    selGrad.addColorStop(1, accentFillBottom);
    ctx.fillStyle = selGrad;
    ctx.fillRect(x1, plotY, x2 - x1, plotH);

    // Bordes laterales de inicio/fin de franja
    ctx.strokeStyle = accentStroke;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, plotY);
    ctx.lineTo(x1, plotY + plotH);
    ctx.moveTo(x2, plotY);
    ctx.lineTo(x2, plotY + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Línea del horizonte 0°
  ctx.strokeStyle = 'rgba(221, 229, 242, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(plotX, horizonY);
  ctx.lineTo(plotX + plotW, horizonY);
  ctx.stroke();

  // Curva completa de altitud lunar
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  arcEvaluations.forEach((ev, idx) => {
    const px = xOf(idx);
    const py = yOf(ev.moon.position.altitudeDeg);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Tramo de la curva perteneciente exactamente a la franja seleccionada
  if (firstIdx >= 0 && lastIdx >= firstIdx) {
    ctx.strokeStyle = accentStroke;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    for (let i = firstIdx; i <= lastIdx; i += 1) {
      const px = xOf(i);
      const py = yOf(arcEvaluations[i].moon.position.altitudeDeg);
      if (i === firstIdx) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Punto central de la franja
    const midIdx = Math.floor((firstIdx + lastIdx) / 2);
    ctx.fillStyle = accentStroke;
    ctx.beginPath();
    ctx.arc(xOf(midIdx), yOf(arcEvaluations[midIdx].moon.position.altitudeDeg), 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horas del eje inferior (inicio, centro y fin de la noche)
  ctx.fillStyle = '#B4C2D8';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'bottom';
  const marks = [0, Math.floor(arcEvaluations.length / 2), arcEvaluations.length - 1];
  marks.forEach((idx, pos) => {
    ctx.textAlign = pos === 0 ? 'left' : pos === 2 ? 'right' : 'center';
    ctx.fillText(formatLocalTime(arcEvaluations[idx].timestampUtcMs, lang), xOf(idx), y + h - 7);
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareWalkCardBlob(params: ShareWalkCardParams): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const {
    location,
    windowData,
    phase,
    phaseName,
    temperatureC,
    temperatureUnit,
    lang,
    isCustomProposal = false,
    representativeEval = null,
    arcEvaluations,
  } = params;
  const t = getTranslations(lang);
  const photoAlbedo = await loadMoonAlbedoCached();

  const isStory = params.aspectRatio === '9:16';
  const W = 1080;
  const H = isStory ? 1920 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo nocturno degradado (adaptado si la franja elegida es diurna/crepuscular)
  const sunAlt = representativeEval?.moon.sunAltitudeDeg ?? -20;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  if (sunAlt > 0) {
    bg.addColorStop(0, '#1B3A6B');
    bg.addColorStop(0.5, '#0F2246');
    bg.addColorStop(1, '#071126');
  } else if (sunAlt > -12) {
    bg.addColorStop(0, '#1C2854');
    bg.addColorStop(0.5, '#0D1938');
    bg.addColorStop(1, '#050A18');
  } else {
    bg.addColorStop(0, '#0D1C3D');
    bg.addColorStop(0.5, '#081229');
    bg.addColorStop(1, '#040915');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Estrellas discretas (más tenues de día)
  const starAlpha = sunAlt > 0 ? 0.12 : 0.46;
  ctx.fillStyle = `rgba(255, 255, 255, ${starAlpha})`;
  const starSpanY = isStory ? H - 120 : 520;
  for (let i = 0; i < (isStory ? 72 : 48); i += 1) {
    const sx = ((i * 217) % (W - 80)) + 40;
    const sy = ((i * 173) % starSpanY) + 40;
    const sr = i % 4 === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isStory) {
    ctx.save();
    ctx.translate(0, 265);
  }

  // Cabecera marca
  ctx.fillStyle = '#F7D26A';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOONWALKER', W / 2, 74);

  // Luna fotorrealista HD con inclinación, nubes volumétricas, lluvia/nieve, niebla y eclipse
  const hasRealWeather = representativeEval ? representativeEval.weather.hasRealWeather !== false : true;
  const midUtcMs = (windowData.startUtcMs + windowData.endUtcMs) / 2;
  drawRealisticMoonForCard(ctx, W / 2, 232, 118, {
    phase: representativeEval?.moon.phase ?? phase,
    visualTiltRad: representativeEval?.moon.position.visualTiltRad ?? 0,
    altitudeDeg: representativeEval?.moon.position.altitudeDeg ?? 30,
    sunAltitudeDeg: sunAlt,
    cloudsPercent: hasRealWeather ? windowData.averageCloudsPercent : 0,
    precipitationProbabilityPercent: hasRealWeather ? (representativeEval?.weather.precipitationProbabilityPercent ?? 0) : 0,
    precipitationMm: hasRealWeather ? (representativeEval?.weather.precipitationMm ?? 0) : 0,
    temperatureC,
    visibilityMeters: hasRealWeather ? (representativeEval?.weather.visibilityMeters ?? 16_000) : 18_000,
    severity: hasRealWeather ? (representativeEval?.weather.severity ?? 'clear') : 'clear',
    midUtcMs,
    photoAlbedo,
  });

  // Fase y altitud representativa
  const altTag = representativeEval
    ? ` · ${formatAltitudeDeg(representativeEval.moon.position.altitudeDeg)}`
    : '';
  ctx.fillStyle = '#F6F8FC';
  ctx.font = '700 31px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${phaseName}${altTag}`, W / 2, 394);

  // Píldora destacada de Fecha + Ubicación (muy visible de un vistazo)
  const cleanLocationLabel = decodeHtmlEntities(location.name);
  const dateStr = formatLocalShortDate(windowData.startUtcMs, lang).toUpperCase();
  const locDateLabel = `${dateStr}   ·   ${cleanLocationLabel}`;
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  const locPillW = Math.min(W - 140, Math.max(440, ctx.measureText(locDateLabel).width + 64));
  drawRoundedRect(ctx, W / 2 - locPillW / 2, 418, locPillW, 54, 27);
  ctx.fillStyle = 'rgba(247, 210, 106, 0.15)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 210, 106, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#F7D26A';
  ctx.textBaseline = 'middle';
  ctx.fillText(locDateLabel.slice(0, 44), W / 2, 445);
  ctx.textBaseline = 'alphabetic';

  // Tarjeta principal de la franja seleccionada (Ventana Óptima o Propuesta del usuario)
  const accentColor = isCustomProposal ? '#7DD3FC' : '#F7D26A';
  const borderAccent = isCustomProposal ? 'rgba(56, 189, 248, 0.50)' : 'rgba(247, 210, 106, 0.45)';
  const badgeBg = isCustomProposal ? 'rgba(56, 189, 248, 0.16)' : 'rgba(247, 210, 106, 0.16)';

  drawRoundedRect(ctx, 70, 494, W - 140, 728, 36);
  ctx.fillStyle = 'rgba(14, 25, 48, 0.94)';
  ctx.fill();
  ctx.strokeStyle = borderAccent;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = '800 23px system-ui, -apple-system, sans-serif';
  ctx.fillText((params.cardHeading ?? t.optimalWindow.title).toUpperCase(), W / 2, 542);

  // Rango horario protagonista
  const rangeText = `${formatLocalTime(windowData.startUtcMs, lang)} – ${formatLocalTime(windowData.endUtcMs, lang)}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(rangeText, W / 2, 634);

  // Píldora de Score, duración y condiciones reales
  const v12 = getV12Strings(lang);
  const v17 = getV17Strings(lang);
  const v18 = getV18Strings(lang);
  const windUnit = params.windUnit ?? 'kmh';
  const narrativeBadge = representativeEval
    ? buildMomentNarrative(representativeEval, { temperatureUnit, windUnit }, lang).badge
    : '';
  const scoreBadge = narrativeBadge
    ? `★ ${windowData.averageScore}/100  ·  ${formatDurationMinutes(windowData.durationMinutes)}  ·  ${narrativeBadge}`
    : `★ ${windowData.averageScore}/100  ·  ${formatDurationMinutes(windowData.durationMinutes)}`;
  ctx.font = '700 25px system-ui, -apple-system, sans-serif';
  const sbW = Math.min(W - 210, Math.max(460, ctx.measureText(scoreBadge).width + 58));
  drawRoundedRect(ctx, W / 2 - sbW / 2, 662, sbW, 52, 26);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.strokeStyle = borderAccent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accentColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(scoreBadge.slice(0, 56), W / 2, 688);
  ctx.textBaseline = 'alphabetic';

  // Matriz 2x2 de métricas reales detalladas (Luz/Nubes, Temp+ST, Viento+Flecha, Humedad)
  const gridX = 108;
  const gridY = 736;
  const gridGap = 16;
  const tileW = (W - 216 - gridGap) / 2;
  const tileH = 74;

  const repWeather = representativeEval?.weather;
  const feelsC =
    repWeather?.feelsLikeC ??
    calculateFeelsLikeC(
      temperatureC,
      repWeather?.windSpeedMs ?? 0,
      repWeather?.relativeHumidityPercent,
    );
  const tempStr = formatTemperature(temperatureC, temperatureUnit);
  const feelsStr = formatTemperature(feelsC, temperatureUnit);
  const windSpeedStr = repWeather ? formatWindSpeed(repWeather.windSpeedMs, windUnit) : '—';
  const windDirDeg = repWeather?.windFromDirectionDeg;
  const windCardinal =
    typeof windDirDeg === 'number' ? azimuthToCardinal(windDirDeg, 8, lang) : '';
  const humidityStr =
    typeof repWeather?.relativeHumidityPercent === 'number'
      ? `${repWeather.relativeHumidityPercent}%`
      : '—';

  const drawStatTile = (
    x: number,
    y: number,
    label: string,
    value: string,
    arrowDeg?: number,
  ) => {
    drawRoundedRect(ctx, x, y, tileW, tileH, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9BA9C2';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 18, y + 26);

    ctx.fillStyle = '#F6F8FC';
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(value, x + 18, y + 57);

    // Flecha vectorial real de procedencia del viento (rotada exactamente a windFromDirectionDeg)
    if (typeof arrowDeg === 'number' && Number.isFinite(arrowDeg)) {
      const ax = x + tileW - 36;
      const ay = y + tileH / 2 + 2;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate((arrowDeg * Math.PI) / 180);
      // Círculo suave + flecha apuntando hacia donde sopla el viento (0°=N -> apunta Sur)
      ctx.fillStyle = 'rgba(247, 210, 106, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F7D26A';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.fillStyle = '#F7D26A';
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.lineTo(-7, 3);
      ctx.lineTo(7, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.textAlign = 'center';
  };

  if (hasRealWeather) {
    const repAtm = repWeather ? decomposeAtmosphereObstruction(repWeather) : null;
    const obsLabel =
      repAtm && repAtm.isFogDominant
        ? `${t.common.lightShort} / ${v18.obsFog}`
        : repAtm && repAtm.isCirrusDominant
          ? `${t.common.lightShort} / ${v18.obsCirrus}`
          : `${t.common.lightShort} / ${t.common.cloudsShort}`;
    const obsValue =
      repAtm && repAtm.fogPercent >= 25 && repAtm.nonFogCloudsPercent >= 10
        ? `${windowData.averageIlluminationPercent}% · ☁${repAtm.nonFogCloudsPercent}% 🌫${repAtm.fogPercent}%`
        : repAtm && repAtm.isFogDominant
          ? `${windowData.averageIlluminationPercent}%  ·  🌫 ${repAtm.fogPercent}%`
          : `${windowData.averageIlluminationPercent}%  ·  ${repAtm ? repAtm.nonFogCloudsPercent : windowData.averageCloudsPercent}%`;
    drawStatTile(gridX, gridY, obsLabel, obsValue);
    drawStatTile(
      gridX + tileW + gridGap,
      gridY,
      `${t.settings.temperature} · ${v17.feelsLikeShort}`,
      `${tempStr} (${v17.feelsLikeShort} ${feelsStr})`,
    );
    drawStatTile(
      gridX,
      gridY + tileH + 12,
      t.settings.wind,
      windCardinal ? `${windSpeedStr} · ${windCardinal}` : windSpeedStr,
      windDirDeg,
    );
    drawStatTile(
      gridX + tileW + gridGap,
      gridY + tileH + 12,
      v17.humidityLabel,
      `${humidityStr}${
        repWeather && repWeather.precipitationProbabilityPercent >= 20
          ? `  ·  💧 ${repWeather.precipitationProbabilityPercent}%`
          : ''
      }`,
    );
  } else {
    drawStatTile(
      gridX,
      gridY,
      t.common.lightShort,
      `${windowData.averageIlluminationPercent}%`,
    );
    drawStatTile(
      gridX + tileW + gridGap,
      gridY,
      t.home.cloudsRain,
      v12.noWeatherDataShort,
    );
  }

  const linkedRoute = params.linkedRoute ?? null;
  const proReport = params.proRouteReport ?? null;
  const terrainNarrative = linkedRoute?.terrainAnalysis
    ? buildRouteTerrainNarrative(linkedRoute.terrainAnalysis, lang)
    : null;
  const hasTerrainNote = Boolean(terrainNarrative && terrainNarrative.cardBriefLine);
  const hasElevationProfile = Boolean(linkedRoute?.elevationProfile && linkedRoute.elevationProfile.length >= 4);
  const arcTopY = hasRealWeather ? 912 : 836;
  const reportBlockH = proReport ? 86 : 0;
  const routeBlockH = linkedRoute
    ? (hasElevationProfile ? 102 : 68) + (hasTerrainNote ? 28 : 0)
    : 0;
  const bottomLimitY = 1204;
  const gapsH = (proReport ? 12 : 0) + (linkedRoute ? 12 : 0);
  const arcAvailableH = Math.max(
    118,
    Math.min(hasRealWeather ? 282 : 344, bottomLimitY - arcTopY - reportBlockH - routeBlockH - gapsH),
  );

  // Mini Arco Lunar destacando exactamente la franja elegida dentro de la noche
  if (arcEvaluations && arcEvaluations.length >= 2) {
    drawMiniArcStrip(
      ctx,
      108,
      arcTopY,
      W - 216,
      arcAvailableH,
      arcEvaluations,
      windowData,
      isCustomProposal,
      lang,
    );
  }

  let nextStripY = arcTopY + arcAvailableH + 12;

  // Bloque Pro: Mini-informe por 3 tercios + Experiencia media ponderada
  if (proReport) {
    const repX = 108;
    const repW = W - 216;
    drawRoundedRect(ctx, repX, nextStripY, repW, reportBlockH, 18);
    ctx.fillStyle = 'rgba(247, 210, 106, 0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 210, 106, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#F7D26A';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    const headerStr = `★ ${v18.reportExpLabel.toUpperCase()}: ${proReport.experienceScore}/100 (${proReport.stabilityLabel.toUpperCase()})`;
    ctx.fillText(headerStr, repX + 18, nextStripY + 26);

    // Envolver el texto breve en máximo 2 líneas limpias
    ctx.fillStyle = '#E8EEF8';
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    const maxLineW = repW - 36;
    const words = proReport.briefText.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxLineW) {
        currentLine = candidate;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
        if (lines.length === 1) break;
      }
    }
    if (currentLine && lines.length < 2) lines.push(currentLine);
    lines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, repX + 18, nextStripY + 52 + idx * 23);
    });

    ctx.textAlign = 'center';
    nextStripY += reportBlockH + 12;
  }

  // Bloque enriquecido de Ruta vinculada (Wikiloc/Komoot/GPX) + perfil topográfico real
  if (linkedRoute) {
    const stripY = nextStripY;
    const stripH = routeBlockH;
    const stripX = 108;
    const stripW = W - 216;

    drawRoundedRect(ctx, stripX, stripY, stripW, stripH, 20);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sello origen (WIKILOC / KOMOOT / GPX)
    const srcTag = linkedRoute.sourceLabel.toUpperCase();
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    const tagW = Math.max(96, ctx.measureText(srcTag).width + 26);
    drawRoundedRect(ctx, stripX + 16, stripY + 14, tagW, 32, 16);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(srcTag, stripX + 16 + tagW / 2, stripY + 30);

    // Nombre y métricas de la ruta
    const statsParts = [
      linkedRoute.distanceKm !== undefined ? `${linkedRoute.distanceKm} km` : null,
      linkedRoute.elevationGainM !== undefined ? `+${linkedRoute.elevationGainM} m` : null,
      linkedRoute.maxElevationM ? `▲ ${linkedRoute.maxElevationM} m` : null,
    ].filter(Boolean);
    const cleanRouteName = decodeHtmlEntities(linkedRoute.name);
    const routeText = statsParts.length > 0
      ? `${cleanRouteName}  ·  ${statsParts.join(' · ')}`
      : cleanRouteName;

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(routeText.slice(0, 52), stripX + 28 + tagW, stripY + 30);

    // Línea de bosque/cubierta arbórea y pendientes clave (si está disponible)
    if (hasTerrainNote && terrainNarrative) {
      ctx.fillStyle = '#86EFAC';
      ctx.font = '600 17px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🌲 ${terrainNarrative.cardBriefLine}`.slice(0, 76), stripX + 18, stripY + 62);
    }

    // Silueta topográfica real si hay perfil de elevación .gpx
    if (hasElevationProfile && linkedRoute.elevationProfile) {
      const pts = linkedRoute.elevationProfile;
      const minE = Math.min(...pts);
      const maxE = Math.max(...pts);
      const spanE = Math.max(10, maxE - minE);
      const px0 = stripX + 18;
      const pw = stripW - 36;
      const pyBottom = stripY + stripH - 10;
      const ph = 34;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px0, pyBottom);
      pts.forEach((ele, idx) => {
        const x = px0 + (idx / (pts.length - 1)) * pw;
        const y = pyBottom - ((ele - minE) / spanE) * ph;
        ctx.lineTo(x, y);
      });
      ctx.lineTo(px0 + pw, pyBottom);
      ctx.closePath();
      const profGrad = ctx.createLinearGradient(0, pyBottom - ph, 0, pyBottom);
      profGrad.addColorStop(0, 'rgba(247, 210, 106, 0.42)');
      profGrad.addColorStop(1, 'rgba(247, 210, 106, 0.03)');
      ctx.fillStyle = profGrad;
      ctx.fill();

      ctx.beginPath();
      pts.forEach((ele, idx) => {
        const x = px0 + (idx / (pts.length - 1)) * pw;
        const y = pyBottom - ((ele - minE) / spanE) * ph;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#F7D26A';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  }

  // Pie de marca elegante (sin enlaces de desarrollo ni repositorios)
  const CARD_SIGNATURE: Record<AppLanguage, string> = {
    es: 'MoonWalker · Caminatas bajo la Luna',
    ca: 'MoonWalker · Caminades sota la Lluna',
    en: 'MoonWalker · Moonlit Walks & Astronomy',
    fr: 'MoonWalker · Randonnées sous la Lune',
    de: 'MoonWalker · Mondwanderungen',
    no: 'MoonWalker · Måneskinnsturer',
    zh: 'MoonWalker · 月光徒步指南',
    ja: 'MoonWalker · 月見ハイクガイド',
  };
  ctx.fillStyle = '#9BA9C2';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(CARD_SIGNATURE[lang] ?? CARD_SIGNATURE.en, W / 2, 1266);
  ctx.fillStyle = 'rgba(155, 169, 194, 0.72)';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(v18.reportMicroFooter, W / 2, 1300);
  if (isStory) {
    ctx.restore();
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('base64_error'));
    reader.readAsDataURL(blob);
  });
}

export async function shareMoonWalkInvite(params: ShareWalkCardParams): Promise<'shared' | 'downloaded'> {
  const { location, windowData, lang } = params;
  const t = getTranslations(lang);
  const dateStr = formatLocalShortDate(windowData.startUtcMs, lang);
  const rangeText = `${formatLocalTime(windowData.startUtcMs, lang)}–${formatLocalTime(windowData.endUtcMs, lang)}`;
  const cleanLocName = decodeHtmlEntities(location.name);
  const cleanRouteName = params.linkedRoute?.name ? decodeHtmlEntities(params.linkedRoute.name) : '';
  const shareTitle = `MoonWalker · ${cleanLocName}`;
  const repW = params.representativeEval?.weather;
  const hasRealW = repW ? repW.hasRealWeather !== false : true;
  const v17 = getV17Strings(lang);
  const weatherLine = hasRealW && repW
    ? ` · ${windowData.averageCloudsPercent}% ${t.common.cloudsShort} · ${formatTemperature(params.temperatureC, params.temperatureUnit)} (${v17.feelsLikeShort} ${formatTemperature(
        repW.feelsLikeC ?? calculateFeelsLikeC(params.temperatureC, repW.windSpeedMs, repW.relativeHumidityPercent),
        params.temperatureUnit,
      )}) · ${formatWindWithDirection(repW.windSpeedMs, params.windUnit ?? 'kmh', repW.windFromDirectionDeg, lang)}`
    : '';
  const defaultText = `🌕 MoonWalker · ${cleanLocName} (${dateStr})\n✨ ${params.cardHeading ?? t.optimalWindow.title}: ${rangeText} (${formatDurationMinutes(windowData.durationMinutes)})\n★ ${t.home.scoreBreakdown} ${windowData.averageScore}/100 · ${windowData.averageIlluminationPercent}% ${t.common.lightShort}${weatherLine}`;
  const baseText = params.customMessage?.trim()
    ? decodeHtmlEntities(params.customMessage.trim())
    : defaultText;
  // Nunca incluir enlaces web internos (workers.dev): solo adjuntar el enlace original de Wikiloc/Komoot si hay ruta vinculada
  const routeLinkLine =
    params.linkedRoute?.sourceUrl && !baseText.includes(params.linkedRoute.sourceUrl)
      ? `\n🥾 ${params.linkedRoute.sourceLabel}${cleanRouteName && cleanRouteName.toLowerCase() !== cleanLocName.toLowerCase() ? ` (${cleanRouteName})` : ''}: ${params.linkedRoute.sourceUrl}`
      : '';
  const shareText = `${baseText}${routeLinkLine}`;

  const blob = await renderShareWalkCardBlob(params);

  // 1. Ruta nativa Android/iOS (Capacitor): abre el menú Compartir del sistema con la tarjeta PNG adjunta
  if (blob) {
    try {
      const imageBase64 = await blobToBase64(blob);
      const sharedNative = await shareNativeWalkCard({
        title: shareTitle,
        text: shareText,
        imageBase64,
      });
      if (sharedNative) return 'shared';
    } catch {
      // Continuar a Web Share API
    }
  }

  // 2. Navegador móvil moderno (Web Share API con archivo PNG)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    if (blob) {
      const file = new File([blob], `moonwalker-${location.id}.png`, { type: 'image/png' });
      try {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [file],
          });
          return 'shared';
        }
      } catch {
        // Reintentar compartir solo texto si la plataforma no admite ficheros
      }
    }

    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
      });
      return 'shared';
    } catch {
      // Usuario canceló o navegador no soportó share
    }
  }

  // 3. Fallback escritorio: descargar tarjeta PNG + copiar texto al portapapeles
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(shareText).catch(() => {});
  }
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moonwalker-${location.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return 'downloaded';
}
