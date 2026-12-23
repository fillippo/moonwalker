/**
 * Generador local (HTML5 Canvas 1080×1350 PNG) de la tarjeta visual
 * «Ruta nocturna completada» compatible con Android, iOS y Web.
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { shareNativeWalkCard } from '@/core/native/moonWalkerNative';
import type { BuiltBreadcrumbGpx } from '@/core/utils/breadcrumbGpxExporter';
import type { MwNightProfile } from '@/core/utils/gpxNightProfile';
import { formatDurationMinutes } from '@/core/utils/timeUtils';

export interface CompletedRouteCardParams {
  readonly builtGpx: BuiltBreadcrumbGpx;
  readonly profile: MwNightProfile | null;
  readonly lang: AppLanguage;
}

function headlampLabel(profile: MwNightProfile | null, np: ReturnType<typeof getNightProfileStrings>): string {
  switch (profile?.observed.headlampUsage) {
    case 'none': return np.hlNone;
    case 'minimal': return np.hlMinimal;
    case 'partial': return np.hlPartial;
    case 'full': return np.hlFull;
    default: return '—';
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderCompletedRouteCardBlob(
  params: CompletedRouteCardParams,
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const np = getNightProfileStrings(params.lang);
  const { builtGpx, profile } = params;

  // Fondo nocturno degradado
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071127');
  bg.addColorStop(0.55, '#0b1836');
  bg.addColorStop(1, '#050b18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Halo lunar superior derecho
  const glow = ctx.createRadialGradient(880, 190, 24, 880, 190, 260);
  glow.addColorStop(0, 'rgba(247, 210, 106, 0.28)');
  glow.addColorStop(1, 'rgba(247, 210, 106, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(580, 0, 500, 480);

  // Estrellas sutiles deterministas
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 42; i += 1) {
    const sx = ((i * 239) % (W - 60)) + 30;
    const sy = ((i * 173) % 520) + 20;
    const sr = i % 5 === 0 ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Marco principal
  drawRoundedRect(ctx, 48, 52, W - 96, H - 104, 40);
  ctx.fillStyle = 'rgba(15, 25, 48, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(247, 210, 106, 0.34)';
  ctx.stroke();

  // Encabezado
  ctx.fillStyle = '#f7d26a';
  ctx.font = '700 28px Inter, -apple-system, sans-serif';
  ctx.fillText(`✦  ${np.completedCardTitle}`, 96, 134);

  // Nombre de ruta (con ajuste de línea básico)
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px Outfit, Inter, -apple-system, sans-serif';
  const titleText = builtGpx.name.slice(0, 46);
  ctx.fillText(titleText, 96, 216, W - 192);

  // Subtítulo fecha
  const startIso = profile?.meta.recordedStartUtc?.slice(0, 10) || new Date().toISOString().slice(0, 10);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 30px Inter, -apple-system, sans-serif';
  const shapeText = profile?.meta.routeShape === 'circular' ? 'Circular' : 'Lineal';
  ctx.fillText(`${startIso} · ${shapeText}`, 96, 270);

  // Silueta del track GPS
  drawRoundedRect(ctx, 96, 326, W - 192, 410, 28);
  ctx.fillStyle = 'rgba(6, 13, 31, 0.85)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.stroke();

  const pts = builtGpx.points;
  if (pts.length >= 2) {
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLon = Infinity;
    let maxLon = -Infinity;
    for (const p of pts) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lon < minLon) minLon = p.lon;
      if (p.lon > maxLon) maxLon = p.lon;
    }
    const spanLat = Math.max(0.0005, maxLat - minLat);
    const spanLon = Math.max(0.0005, maxLon - minLon);
    const boxX = 156;
    const boxY = 380;
    const boxW = W - 312;
    const boxH = 302;
    const scale = Math.min(boxW / spanLon, boxH / spanLat);
    const offsetX = boxX + (boxW - spanLon * scale) / 2;
    const offsetY = boxY + (boxH - spanLat * scale) / 2;

    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = offsetX + (p.lon - minLon) * scale;
      const py = offsetY + (maxLat - p.lat) * scale;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = '#f7d26a';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    const firstX = offsetX + (pts[0].lon - minLon) * scale;
    const firstY = offsetY + (maxLat - pts[0].lat) * scale;
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(firstX, firstY, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tarjetas de métricas 2x2
  const metrics = [
    { label: 'DISTANCIA', value: `${builtGpx.distanceKm.toFixed(2)} km` },
    { label: 'DESNIVEL +', value: `+${builtGpx.elevationGainM} m` },
    { label: 'DURACIÓN', value: formatDurationMinutes(builtGpx.estimatedDurationMinutes) },
    {
      label: 'LUNA · SUELO',
      value:
        typeof profile?.observed.moonIlluminationPct === 'number'
          ? `${profile.observed.moonIlluminationPct}%${
              typeof profile.observed.groundLightPct === 'number'
                ? ` · ${profile.observed.groundLightPct}%`
                : ''
            }`
          : '—',
    },
  ];
  metrics.forEach((m, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const mx = 96 + col * 456;
    const my = 776 + row * 144;
    drawRoundedRect(ctx, mx, my, 432, 122, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 21px Inter, -apple-system, sans-serif';
    ctx.fillText(m.label, mx + 28, my + 44);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px Outfit, Inter, -apple-system, sans-serif';
    ctx.fillText(m.value, mx + 28, my + 96);
  });

  // Banda resumen frontal + estrellas + consejo
  drawRoundedRect(ctx, 96, 1082, W - 192, 118, 22);
  ctx.fillStyle = 'rgba(247, 210, 106, 0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 210, 106, 0.34)';
  ctx.stroke();

  const stars = profile?.observed.rating ? '★'.repeat(profile.observed.rating) : '—';
  ctx.fillStyle = '#f7d26a';
  ctx.font = '700 30px Inter, -apple-system, sans-serif';
  ctx.fillText(`🔦 ${headlampLabel(profile, np)}     ·     ${stars}`, 128, 1134);
  if (profile?.advisory?.note) {
    ctx.fillStyle = '#dde5f2';
    ctx.font = '500 23px Inter, -apple-system, sans-serif';
    ctx.fillText(`“${profile.advisory.note.slice(0, 62)}”`, 128, 1174, W - 260);
  } else if (typeof profile?.observed.moonScore === 'number') {
    ctx.fillStyle = '#dde5f2';
    ctx.font = '600 24px Inter, -apple-system, sans-serif';
    ctx.fillText(`MoonWalker Score medio: ${profile.observed.moonScore}/100`, 128, 1174);
  }

  // Pie de página
  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px Inter, -apple-system, sans-serif';
  ctx.fillText(np.completedCardFooter, 96, 1252);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export async function shareCompletedRouteCard(
  params: CompletedRouteCardParams,
): Promise<'shared' | 'downloaded' | 'error'> {
  const blob = await renderCompletedRouteCardBlob(params);
  if (!blob) return 'error';
  const shareTitle = `MoonWalker · ${params.builtGpx.name}`;
  const shareText = `${params.builtGpx.name} · ${params.builtGpx.distanceKm.toFixed(2)} km · +${params.builtGpx.elevationGainM} m`;

  // 1. Nativo Android / iOS
  try {
    const reader = new FileReader();
    const base64 = await new Promise<string>((resolve, reject) => {
      reader.onloadend = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        resolve(res.includes(',') ? res.split(',')[1] : res);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const ok = await shareNativeWalkCard({ title: shareTitle, text: shareText, imageBase64: base64 });
    if (ok) return 'shared';
  } catch {
    // Continuar a Web Share API
  }

  // 2. Web Share API
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([blob], params.builtGpx.fileName.replace(/\.gpx$/i, '.png'), {
        type: 'image/png',
      });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: shareTitle, text: shareText, files: [file] });
        return 'shared';
      }
    } catch {
      // Fallback descarga
    }
  }

  // 3. Descarga directa
  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = params.builtGpx.fileName.replace(/\.gpx$/i, '.png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return 'downloaded';
  }
  return 'error';
}
