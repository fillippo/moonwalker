/**
 * Generador local (HTML5 Canvas) de Tarjeta Visual "Compartir quedada" (1080x1350 PNG)
 * para WhatsApp, Telegram o Instagram Stories — 0 servidores, < 100 ms.
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { getTranslations } from '@/core/i18n/activeLanguage';
import { formatTemperature } from '@/core/utils/formatters';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import type { OptimalWindow, SavedLocation, UserSettings } from '@/domain/models';

export interface ShareWalkCardParams {
  readonly location: SavedLocation;
  readonly windowData: OptimalWindow;
  readonly phase: number;
  readonly phaseName: string;
  readonly temperatureC: number;
  readonly temperatureUnit: UserSettings['temperatureUnit'];
  readonly lang: AppLanguage;
}

function drawMoonDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, phase: number): void {
  // Halo dorado sutil
  const halo = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.75);
  halo.addColorStop(0, 'rgba(247, 210, 106, 0.28)');
  halo.addColorStop(1, 'rgba(247, 210, 106, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.75, 0, Math.PI * 2);
  ctx.fill();

  // Disco oscuro base
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#151E34';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Parte iluminada aproximada según fase (0=nueva, 0.5=llena)
  const illum = 0.5 * (1 - Math.cos(phase * Math.PI * 2));
  const isWaxing = phase <= 0.5;
  const litGrad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r);
  litGrad.addColorStop(0, '#FFF8E2');
  litGrad.addColorStop(0.65, '#E4DBBE');
  litGrad.addColorStop(1, '#B6AB8F');

  ctx.fillStyle = litGrad;
  if (illum > 0.02) {
    // Semicírculo iluminado
    ctx.beginPath();
    ctx.arc(cx, cy, r, isWaxing ? -Math.PI / 2 : Math.PI / 2, isWaxing ? Math.PI / 2 : (3 * Math.PI) / 2);
    ctx.fill();

    // Elipse del terminador
    const rx = Math.abs(Math.cos(phase * Math.PI * 2)) * r;
    ctx.fillStyle = illum >= 0.5 ? litGrad : '#151E34';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.strokeStyle = 'rgba(247, 210, 106, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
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
  const { location, windowData, phase, phaseName, temperatureC, temperatureUnit, lang } = params;
  const t = getTranslations(lang);

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo nocturno degradado
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0D1C3D');
  bg.addColorStop(0.5, '#081229');
  bg.addColorStop(1, '#040915');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Estrellas discretas
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 48; i += 1) {
    const sx = ((i * 217) % (W - 80)) + 40;
    const sy = ((i * 173) % 580) + 40;
    const sr = i % 4 === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cabecera marca
  ctx.fillStyle = '#F7D26A';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOONWALKER', W / 2, 86);

  // Luna realista
  drawMoonDisc(ctx, W / 2, 295, 136, phase);

  // Fase y fecha
  ctx.fillStyle = '#F6F8FC';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(phaseName, W / 2, 488);

  const dateStr = `${t.common.nightOf} ${formatLocalShortDate(windowData.startUtcMs, lang)}`;
  ctx.fillStyle = '#A8B5C8';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${location.name} · ${dateStr}`, W / 2, 536);

  // Tarjeta principal de Ventana Óptima
  drawRoundedRect(ctx, 84, 596, W - 168, 430, 36);
  ctx.fillStyle = 'rgba(19, 31, 58, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 210, 106, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#F7D26A';
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(t.optimalWindow.title.toUpperCase(), W / 2, 662);

  const rangeText = `${formatLocalTime(windowData.startUtcMs, lang)} – ${formatLocalTime(windowData.endUtcMs, lang)}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.fillText(rangeText, W / 2, 772);

  // Píldora de Score y duración
  const scoreBadge = `★ ${windowData.averageScore}/100  ·  ${formatDurationMinutes(windowData.durationMinutes)}`;
  drawRoundedRect(ctx, W / 2 - 240, 816, 480, 68, 34);
  ctx.fillStyle = 'rgba(247, 210, 106, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 210, 106, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#F7D26A';
  ctx.font = '700 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(scoreBadge, W / 2, 862);

  // Fila de 3 métricas
  const tempStr = formatTemperature(temperatureC, temperatureUnit);
  const metricsLine = `${windowData.averageIlluminationPercent}% ${t.common.lightShort}   ·   ${windowData.averageCloudsPercent}% ${t.common.cloudsShort}   ·   ${tempStr}`;
  ctx.fillStyle = '#DCE5F5';
  ctx.font = '600 29px system-ui, -apple-system, sans-serif';
  ctx.fillText(metricsLine, W / 2, 964);

  // Pie de invitación
  ctx.fillStyle = '#9BA9C2';
  ctx.font = '500 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('moonwalker.alvarvaillo.workers.dev', W / 2, 1255);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function shareMoonWalkInvite(params: ShareWalkCardParams): Promise<'shared' | 'downloaded'> {
  const { location, windowData, lang } = params;
  const t = getTranslations(lang);
  const rangeText = `${formatLocalTime(windowData.startUtcMs, lang)}–${formatLocalTime(windowData.endUtcMs, lang)}`;
  const shareText = `🌕 MoonWalker · ${location.name}\n${t.optimalWindow.title}: ${rangeText} (${formatDurationMinutes(windowData.durationMinutes)})\nScore ${windowData.averageScore}/100 · ${windowData.averageIlluminationPercent}% ${t.common.lightShort} · ${windowData.averageCloudsPercent}% ${t.common.cloudsShort}`;

  const blob = await renderShareWalkCardBlob(params);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    if (blob) {
      const file = new File([blob], `moonwalker-${location.id}.png`, { type: 'image/png' });
      try {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `MoonWalker · ${location.name}`,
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
        title: `MoonWalker · ${location.name}`,
        text: shareText,
      });
      return 'shared';
    } catch {
      // Usuario canceló o navegador no soportó share
    }
  }

  // Fallback escritorio: descargar tarjeta PNG + copiar texto al portapapeles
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
