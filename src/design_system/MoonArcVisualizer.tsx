import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppColors, NightVisionColors } from '@/core/constants/appConstants';
import { useI18n } from '@/core/i18n';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { calculateFeelsLikeC } from '@/core/utils/formatters';
import {
  formatLocalTime,
  formatShortDateWithOffset,
  getLocalDateKey,
} from '@/core/utils/timeUtils';
import type { HourlyMoonEvaluation, OptimalWindow, UserSettings } from '@/domain/models';

export interface MoonArcVisualizerProps {
  /** Serie temporal completa (24h estándar o buffer extendido ej. 72h para scroll horizontal) */
  evaluations: readonly HourlyMoonEvaluation[];
  /** Índice global actualmente seleccionado por el Time Scrubber */
  selectedIndex: number;
  /** Ventana Óptima Lunar™ a destacar sobre la trayectoria */
  optimalWindow: OptimalWindow | null;
  /** Índice inicial de la ventana visible (por defecto 0) */
  viewStartIndex?: number;
  /** Número de puntos visibles simultáneamente (por defecto toda la serie) */
  viewCount?: number;
  /** Callback al arrastrar horizontalmente el gráfico para desplazar la ventana temporal */
  onPanViewStart?: (nextViewStartIndex: number) => void;
  /** Callback al tocar (click/tap sin arrastre) un punto del gráfico */
  onSelectIndex?: (globalIndex: number) => void;
  /** Altura del lienzo en px */
  height?: number;
  /** Unidad de temperatura opcional (por defecto toma la configurada por el usuario) */
  temperatureUnit?: UserSettings['temperatureUnit'];
  /** Muestra sensación térmica (ST nº) junto a la temperatura en la burbuja HUD (desactivado en Modo Sencillo) */
  showFeelsLike?: boolean;
}

const PADDING = {
  top: 44,
  right: 14,
  bottom: 30,
  left: 40,
} as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Estrellas sutiles deterministas para los tramos de noche despejada del arco celeste */
const ARC_STARS: readonly { fx: number; fy: number; r: number; a: number }[] = Array.from(
  { length: 42 },
  (_, i) => {
    const f = (v: number) => v - Math.floor(v);
    return {
      fx: f(Math.sin(i * 37.719 + 1.13) * 43758.5453),
      fy: 0.08 + f(Math.sin(i * 81.233 + 4.71) * 29431.8321) * 0.78,
      r: i < 8 ? 1.15 : 0.75,
      a: i < 8 ? 0.85 : 0.48 + f(Math.sin(i * 19.31 + 2.7) * 15731.11) * 0.3,
    };
  },
);

/**
 * Devuelve un color RGBA elegante y realista según la altitud solar y la nubosidad
 * (cielo azul luminoso en día despejado, gris encapotado en día cubierto,
 * crepúsculo dorado/cobalto y oscuridad estrellada nocturna), respetando el filtro rojo OLED.
 */
function getSolarSkyColor(
  sunAltitudeDeg: number,
  cloudsPercent: number,
  nightVision: boolean,
): string {
  const cov = clamp01(cloudsPercent / 100);

  if (nightVision) {
    if (sunAltitudeDeg <= -12) return 'rgba(0, 0, 0, 0.96)';
    if (sunAltitudeDeg < 0) {
      const t = clamp01((sunAltitudeDeg + 12) / 12);
      const r = Math.round(lerp(8, 52, t));
      const g = Math.round(lerp(1, 9, t));
      const b = Math.round(lerp(2, 11, t));
      const a = lerp(0.92, 0.52, t);
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
    }
    const t = clamp01(sunAltitudeDeg / 25);
    const r = Math.round(lerp(52, 84, t));
    const g = Math.round(lerp(9, 15, t));
    const b = Math.round(lerp(11, 18, t));
    const a = lerp(0.52, 0.44, t);
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
  }

  let r: number;
  let g: number;
  let b: number;
  let a: number;

  if (sunAltitudeDeg <= -14) {
    r = 5;
    g = 11;
    b = 26;
    a = 0.88;
  } else if (sunAltitudeDeg <= -6) {
    const t = clamp01((sunAltitudeDeg + 14) / 8);
    r = lerp(5, 34, t);
    g = lerp(11, 56, t);
    b = lerp(26, 118, t);
    a = lerp(0.88, 0.62, t);
  } else if (sunAltitudeDeg <= 3) {
    const t = clamp01((sunAltitudeDeg + 6) / 9);
    r = lerp(34, 158, t);
    g = lerp(56, 118, t);
    b = lerp(118, 134, t);
    a = lerp(0.62, 0.48, t);
  } else {
    const t = clamp01((sunAltitudeDeg - 3) / 26);
    r = lerp(158, 56, t);
    g = lerp(118, 146, t);
    b = lerp(134, 232, t);
    a = lerp(0.48, 0.58, t);
  }

  // En horas diurnas o crepusculares, si está muy nublado, el azul/dorado vira hacia gris encapotado
  if (sunAltitudeDeg > -6 && cov > 0.45) {
    const greyMix = clamp01((cov - 0.45) / 0.55) * clamp01((sunAltitudeDeg + 6) / 14) * 0.82;
    r = lerp(r, 122, greyMix);
    g = lerp(g, 132, greyMix);
    b = lerp(b, 145, greyMix);
    a = lerp(a, 0.52, greyMix);
  }

  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(2)})`;
}

export const MoonArcVisualizer: React.FC<MoonArcVisualizerProps> = ({
  evaluations,
  selectedIndex,
  optimalWindow,
  viewStartIndex = 0,
  viewCount,
  onPanViewStart,
  onSelectIndex,
  height = 224,
  temperatureUnit: temperatureUnitProp,
  showFeelsLike = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const storeTempUnit = useMoonWalkerStore((s) => s.settings.temperatureUnit);
  const temperatureUnit = temperatureUnitProp ?? storeTempUnit;

  const isDraggingRef = useRef(false);
  const didPanRef = useRef(false);
  const dragAxisRef = useRef<'undecided' | 'horizontal' | 'vertical'>('undecided');
  const dragStartClientXRef = useRef(0);
  const dragStartClientYRef = useRef(0);
  const dragStartViewIdxRef = useRef(0);
  const lastPanViewIdxRef = useRef(viewStartIndex);
  const panIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isGrabbing, setIsGrabbing] = useState(false);
  const [panDirection, setPanDirection] = useState<'left' | 'right' | null>(null);

  const [width, setWidth] = useState(340);
  const [nowUtcMs, setNowUtcMs] = useState(() => Date.now());
  const { lang, t } = useI18n();
  const v17 = getV17Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const effectiveCount = Math.min(
    evaluations.length,
    Math.max(2, viewCount ?? evaluations.length),
  );
  const maxStart = Math.max(0, evaluations.length - effectiveCount);
  const safeViewStart = Math.max(0, Math.min(maxStart, viewStartIndex));
  const canPan = Boolean(onPanViewStart && maxStart > 0);

  // Actualizar la franja vertical de hora actual cada 60 segundos (solo en primer plano)
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      setNowUtcMs(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (panIdleTimerRef.current) clearTimeout(panIdleTimerRef.current);
    };
  }, []);

  const flashPanDirection = useCallback((dir: 'left' | 'right') => {
    setPanDirection(dir);
    if (panIdleTimerRef.current) clearTimeout(panIdleTimerRef.current);
    panIdleTimerRef.current = setTimeout(() => {
      setPanDirection(null);
      panIdleTimerRef.current = null;
    }, 240);
  }, []);

  // Observar ancho responsivo del contenedor
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const next = Math.max(240, Math.floor(el.getBoundingClientRect().width));
      setWidth(next);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const globalIndexFromClientX = useCallback(
    (clientX: number): number => {
      const canvas = canvasRef.current;
      if (!canvas || effectiveCount < 2) return safeViewStart;
      const rect = canvas.getBoundingClientRect();
      const plotW = rect.width - PADDING.left - PADDING.right;
      const relX = Math.max(0, Math.min(plotW, clientX - rect.left - PADDING.left));
      const ratio = relX / Math.max(1, plotW);
      const localIdx = Math.round(ratio * (effectiveCount - 1));
      return Math.max(0, Math.min(evaluations.length - 1, safeViewStart + localIdx));
    },
    [effectiveCount, evaluations.length, safeViewStart],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPan && !onSelectIndex) return;
    isDraggingRef.current = true;
    didPanRef.current = false;
    dragAxisRef.current = e.pointerType === 'mouse' ? 'horizontal' : 'undecided';
    dragStartClientXRef.current = e.clientX;
    dragStartClientYRef.current = e.clientY;
    dragStartViewIdxRef.current = safeViewStart;
    lastPanViewIdxRef.current = safeViewStart;

    if (e.pointerType === 'mouse') {
      if (canPan) setIsGrabbing(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    // Si no tiene modo pan (ej. PlannerScreen), seleccionar directamente
    if (!canPan && onSelectIndex && e.pointerType === 'mouse') {
      onSelectIndex(globalIndexFromClientX(e.clientX));
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;

    const dx = e.clientX - dragStartClientXRef.current;
    const dy = e.clientY - dragStartClientYRef.current;

    // En táctil, decidir el eje del gesto: si es vertical, soltar para permitir scroll fluido de toda la pantalla
    if (dragAxisRef.current === 'undecided') {
      if (Math.abs(dy) >= 6 && Math.abs(dy) > Math.abs(dx) * 1.05) {
        dragAxisRef.current = 'vertical';
        isDraggingRef.current = false;
        setIsGrabbing(false);
        setPanDirection(null);
        return;
      }
      if (Math.abs(dx) >= 6 && Math.abs(dx) >= Math.abs(dy)) {
        dragAxisRef.current = 'horizontal';
        if (canPan) setIsGrabbing(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      } else {
        return;
      }
    }

    if (dragAxisRef.current === 'vertical') return;

    if (canPan && onPanViewStart) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (Math.abs(dx) >= 5) {
        didPanRef.current = true;
      }
      if (didPanRef.current) {
        const plotW = Math.max(1, canvas.getBoundingClientRect().width - PADDING.left - PADDING.right);
        const pxPerStep = plotW / Math.max(1, effectiveCount - 1);
        // Arrastrar hacia la izquierda (dx < 0) avanza hacia horas posteriores (deltaSteps > 0)
        const deltaSteps = Math.round(-dx / pxPerStep);
        const nextStart = Math.max(0, Math.min(maxStart, dragStartViewIdxRef.current + deltaSteps));
        if (nextStart !== lastPanViewIdxRef.current) {
          flashPanDirection(nextStart < lastPanViewIdxRef.current ? 'left' : 'right');
          lastPanViewIdxRef.current = nextStart;
        } else if (Math.abs(dx) >= 12) {
          // Mostrar dirección roja incluso si se intenta desplazar en el sentido elegido
          flashPanDirection(dx > 0 ? 'left' : 'right');
        }
        onPanViewStart(nextStart);
      }
      return;
    }

    if (onSelectIndex) {
      onSelectIndex(globalIndexFromClientX(e.clientX));
    }
  };

  const resetPointerDrag = (e: React.PointerEvent<HTMLCanvasElement>, isCancel: boolean) => {
    const wasDragging = isDraggingRef.current;
    const wasDidPan = didPanRef.current;
    const wasVertical = dragAxisRef.current === 'vertical';
    isDraggingRef.current = false;
    dragAxisRef.current = 'undecided';
    setIsGrabbing(false);
    setPanDirection(null);
    if (panIdleTimerRef.current) {
      clearTimeout(panIdleTimerRef.current);
      panIdleTimerRef.current = null;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!isCancel && wasDragging && !wasVertical && !wasDidPan && onSelectIndex) {
      onSelectIndex(globalIndexFromClientX(e.clientX));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    resetPointerDrag(e, false);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    resetPointerDrag(e, true);
  };

  // Soporte de scroll horizontal con rueda/trackpad en escritorio
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!canPan || !onPanViewStart) return;
    const dominantDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (dominantDelta === 0) return;
    e.preventDefault();
    const stepDelta = dominantDelta > 0 ? 2 : -2;
    flashPanDirection(stepDelta < 0 ? 'left' : 'right');
    onPanViewStart(Math.max(0, Math.min(maxStart, safeViewStart + stepDelta)));
  };

  // Dibujo del arco lunar visible a 60/120fps
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || evaluations.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const visible = evaluations.slice(safeViewStart, safeViewStart + effectiveCount);
    if (visible.length < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const palette = nightVision ? NightVisionColors : AppColors;

    const plotLeft = PADDING.left;
    const plotRight = width - PADDING.right;
    const plotTop = PADDING.top;
    const plotBottom = height - PADDING.bottom;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Escala vertical estable basada en toda la serie para que al hacer scroll horizontal la curva no "salte" en altura
    let maxAlt = 65;
    let minAlt = -35;
    for (const ev of evaluations) {
      if (ev.moon.position.altitudeDeg + 10 > maxAlt) {
        maxAlt = Math.min(90, Math.ceil((ev.moon.position.altitudeDeg + 10) / 10) * 10);
      }
      if (ev.moon.position.altitudeDeg - 8 < minAlt) {
        minAlt = Math.max(-75, Math.floor((ev.moon.position.altitudeDeg - 8) / 10) * 10);
      }
    }

    const xOf = (localIdx: number) => plotLeft + (localIdx / (visible.length - 1)) * plotW;
    const yOf = (altDeg: number) =>
      plotTop + ((maxAlt - altDeg) / (maxAlt - minAlt)) * plotH;

    const horizonY = yOf(0);
    const skyH = Math.max(0, horizonY - plotTop);

    // 1. Degradado elegante de luminosidad solar sobre el cielo
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(plotLeft, plotTop, plotW, plotH, 10);
    ctx.clip();

    ctx.fillStyle = nightVision ? '#000000' : '#050B1A';
    ctx.fillRect(plotLeft, plotTop, plotW, plotH);

    const solarGrad = ctx.createLinearGradient(plotLeft, 0, plotRight, 0);
    const stopStep = Math.max(1, Math.floor(visible.length / 48));
    for (let i = 0; i < visible.length; i += stopStep) {
      const stop = i / (visible.length - 1);
      solarGrad.addColorStop(
        stop,
        getSolarSkyColor(
          visible[i].moon.sunAltitudeDeg,
          visible[i].weather.cloudsPercent,
          nightVision,
        ),
      );
    }
    solarGrad.addColorStop(
      1,
      getSolarSkyColor(
        visible[visible.length - 1].moon.sunAltitudeDeg,
        visible[visible.length - 1].weather.cloudsPercent,
        nightVision,
      ),
    );

    ctx.fillStyle = solarGrad;
    ctx.fillRect(plotLeft, plotTop, plotW, skyH);

    const zenithShade = ctx.createLinearGradient(0, plotTop, 0, horizonY);
    zenithShade.addColorStop(0, nightVision ? 'rgba(0, 0, 0, 0.45)' : 'rgba(5, 11, 26, 0.34)');
    zenithShade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = zenithShade;
    ctx.fillRect(plotLeft, plotTop, plotW, skyH);

    // 1B. Estrellas sutiles en los tramos nocturnos despejados (ocultadas por nubes y luz solar)
    if (skyH > 20) {
      for (const st of ARC_STARS) {
        const localIdx = Math.min(visible.length - 1, Math.floor(st.fx * visible.length));
        const ev = visible[localIdx];
        const nightClear =
          clamp01((-ev.moon.sunAltitudeDeg - 5) / 9) *
          clamp01(1 - (ev.weather.cloudsPercent / 100) * 1.15);
        if (nightClear <= 0.08) continue;
        const sx = plotLeft + st.fx * plotW;
        const sy = plotTop + st.fy * skyH;
        const alpha = st.a * nightClear * (nightVision ? 0.42 : 0.72);
        ctx.fillStyle = nightVision
          ? `rgba(216, 74, 74, ${alpha.toFixed(2)})`
          : `rgba(232, 242, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = nightVision ? 'rgba(0, 0, 0, 0.96)' : 'rgba(4, 9, 20, 0.78)';
    ctx.fillRect(plotLeft, horizonY, plotW, Math.max(0, plotBottom - horizonY));

    // 2. Líneas de guía de altitud + separador sutil de cambio de día (00:00 local)
    const guideAlts = [60, 30, -30].filter((a) => a < maxAlt - 4 && a > minAlt + 4);
    for (const alt of guideAlts) {
      const y = yOf(alt);
      ctx.strokeStyle = nightVision
        ? 'rgba(153, 52, 52, 0.16)'
        : 'rgba(221, 229, 242, 0.10)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Separadores sutiles de medianoche (00:00) para ubicar qué día estás viendo al hacer scroll
    for (let i = 1; i < visible.length - 1; i += 1) {
      const prevDayKey = getLocalDateKey(visible[i - 1].timestampUtcMs);
      const currDayKey = getLocalDateKey(visible[i].timestampUtcMs);
      if (currDayKey !== prevDayKey) {
        const mx = xOf(i);
        ctx.strokeStyle = nightVision
          ? 'rgba(153, 52, 52, 0.22)'
          : 'rgba(221, 229, 242, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(mx, plotTop);
        ctx.lineTo(mx, plotBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        const dayInfo = formatShortDateWithOffset(visible[i].timestampUtcMs, lang, nowUtcMs);
        ctx.font = '700 9.5px Inter, sans-serif';
        ctx.fillStyle = nightVision
          ? 'rgba(216, 74, 74, 0.82)'
          : dayInfo.isToday
            ? '#7DD3FC'
            : 'rgba(164, 176, 192, 0.78)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(dayInfo.label, mx + 4, plotTop + 4);
      }
    }

    // 3. Franja dorada de la Ventana Óptima Lunar™ bajo la curva (si es visible en este tramo)
    if (optimalWindow) {
      const winIndices: number[] = [];
      for (let i = 0; i < visible.length; i += 1) {
        const ts = visible[i].timestampUtcMs;
        if (ts >= optimalWindow.startUtcMs && ts <= optimalWindow.endUtcMs) {
          winIndices.push(i);
        }
      }

      if (winIndices.length >= 2) {
        const first = winIndices[0];
        const last = winIndices[winIndices.length - 1];

        const areaGrad = ctx.createLinearGradient(0, plotTop, 0, horizonY);
        if (nightVision) {
          areaGrad.addColorStop(0, 'rgba(224, 72, 62, 0.25)');
          areaGrad.addColorStop(1, 'rgba(224, 72, 62, 0.04)');
        } else {
          areaGrad.addColorStop(0, 'rgba(247, 210, 106, 0.32)');
          areaGrad.addColorStop(1, 'rgba(247, 210, 106, 0.05)');
        }

        ctx.beginPath();
        ctx.moveTo(xOf(first), horizonY);
        for (const i of winIndices) {
          const alt = Math.max(0, visible[i].moon.position.altitudeDeg);
          ctx.lineTo(xOf(i), yOf(alt));
        }
        ctx.lineTo(xOf(last), horizonY);
        ctx.closePath();
        ctx.fillStyle = areaGrad;
        ctx.fill();
      }
    }

    // 4. Franja vertical de la HORA ACTUAL ("Ahora") si entra dentro de la ventana visible
    const startTs = visible[0].timestampUtcMs;
    const endTs = visible[visible.length - 1].timestampUtcMs;
    let nowX: number | null = null;
    if (nowUtcMs >= startTs && nowUtcMs <= endTs) {
      const nowRatio = (nowUtcMs - startTs) / Math.max(1, endTs - startTs);
      nowX = plotLeft + nowRatio * plotW;

      const bandW = 14;
      const nowBandGrad = ctx.createLinearGradient(nowX - bandW / 2, 0, nowX + bandW / 2, 0);
      if (nightVision) {
        nowBandGrad.addColorStop(0, 'rgba(216, 74, 74, 0)');
        nowBandGrad.addColorStop(0.5, 'rgba(216, 74, 74, 0.22)');
        nowBandGrad.addColorStop(1, 'rgba(216, 74, 74, 0)');
      } else {
        nowBandGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        nowBandGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.20)');
        nowBandGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      }
      ctx.fillStyle = nowBandGrad;
      ctx.fillRect(nowX - bandW / 2, plotTop, bandW, plotH);

      ctx.strokeStyle = nightVision
        ? 'rgba(216, 74, 74, 0.72)'
        : 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(nowX, plotTop);
      ctx.lineTo(nowX, plotBottom);
      ctx.stroke();

      ctx.fillStyle = nightVision ? '#D84A4A' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(nowX, horizonY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Línea del horizonte (0°)
    ctx.strokeStyle = nightVision
      ? 'rgba(184, 57, 57, 0.44)'
      : 'rgba(221, 229, 242, 0.46)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(plotLeft, horizonY);
    ctx.lineTo(plotRight, horizonY);
    ctx.stroke();

    // 6. Curva de altitud lunar (bajo horizonte atenuado, sobre horizonte brillante)
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotLeft, horizonY, plotW, plotBottom - horizonY);
    ctx.clip();
    ctx.strokeStyle = nightVision
      ? 'rgba(104, 33, 33, 0.56)'
      : 'rgba(128, 144, 172, 0.56)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    visible.forEach((ev, idx) => {
      const x = xOf(idx);
      const y = yOf(ev.moon.position.altitudeDeg);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(plotLeft, plotTop, plotW, skyH);
    ctx.clip();
    ctx.strokeStyle = palette.moonSilver;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    visible.forEach((ev, idx) => {
      const x = xOf(idx);
      const y = yOf(ev.moon.position.altitudeDeg);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (optimalWindow) {
      ctx.strokeStyle = palette.accentGold;
      ctx.lineWidth = 3.2;
      ctx.shadowColor = nightVision
        ? 'rgba(224, 72, 62, 0.35)'
        : 'rgba(247, 210, 106, 0.65)';
      ctx.shadowBlur = nightVision ? 5 : 10;
      ctx.beginPath();
      let started = false;
      visible.forEach((ev, idx) => {
        if (
          ev.timestampUtcMs >= optimalWindow.startUtcMs &&
          ev.timestampUtcMs <= optimalWindow.endUtcMs
        ) {
          const x = xOf(idx);
          const y = yOf(ev.moon.position.altitudeDeg);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // 7. Etiqueta discreta "AHORA" / "NOW" / "MAINT." / "JETZT"
    if (nowX !== null) {
      const nowLabel = t.home.nowBadge;
      const labelW = Math.max(40, nowLabel.length * 6.5 + 10);
      const labelH = 14;
      const lx = Math.max(plotLeft + 4, Math.min(plotRight - labelW - 4, nowX - labelW / 2));
      const ly = plotBottom - labelH - 4;
      ctx.fillStyle = nightVision
        ? 'rgba(28, 5, 8, 0.92)'
        : 'rgba(8, 25, 48, 0.88)';
      ctx.strokeStyle = nightVision
        ? 'rgba(216, 74, 74, 0.5)'
        : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(lx, ly, labelW, labelH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 8.5px Inter, sans-serif';
      ctx.fillStyle = nightVision ? '#D84A4A' : '#7DD3FC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nowLabel, lx + labelW / 2, ly + labelH / 2 + 0.5);
    }

    // 8. Marcadores de Salida y Puesta lunar visibles en el tramo actual
    for (let i = 1; i < visible.length; i += 1) {
      const prevAlt = visible[i - 1].moon.position.altitudeDeg;
      const currAlt = visible[i].moon.position.altitudeDeg;
      if ((prevAlt <= 0 && currAlt > 0) || (prevAlt >= 0 && currAlt < 0)) {
        const frac = Math.abs(prevAlt) / Math.max(0.0001, Math.abs(currAlt - prevAlt));
        const crossIdx = i - 1 + frac;
        const cx = xOf(crossIdx);
        const isRise = currAlt > prevAlt;
        const crossTs =
          visible[i - 1].timestampUtcMs +
          frac * (visible[i].timestampUtcMs - visible[i - 1].timestampUtcMs);

        ctx.fillStyle = isRise ? palette.accentGold : palette.cloudGray;
        ctx.beginPath();
        ctx.arc(cx, horizonY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 10.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isRise ? palette.accentGold : palette.cloudGray;
        ctx.fillText(
          `${isRise ? '↑' : '↓'} ${formatLocalTime(crossTs, lang)}`,
          Math.max(plotLeft + 26, Math.min(plotRight - 26, cx)),
          horizonY + 6,
        );
      }
    }

    // Indicadores en los bordes al hacer scroll horizontal: rojo vivo en el sentido activo
    if (canPan) {
      ctx.textBaseline = 'middle';
      const normalArrowColor = nightVision ? 'rgba(184, 57, 57, 0.55)' : 'rgba(221, 229, 242, 0.45)';
      const activeRedColor = '#FF2A2A';

      if (safeViewStart > 0 || panDirection === 'left') {
        const isLeftActive = panDirection === 'left';
        ctx.font = isLeftActive ? '800 17px Inter, sans-serif' : '700 13px Inter, sans-serif';
        ctx.fillStyle = isLeftActive ? activeRedColor : normalArrowColor;
        ctx.shadowColor = isLeftActive ? 'rgba(255, 42, 42, 0.72)' : 'transparent';
        ctx.shadowBlur = isLeftActive ? 8 : 0;
        ctx.textAlign = 'left';
        ctx.fillText('‹', plotLeft + 5, plotTop + 14);
      }
      if (safeViewStart < maxStart || panDirection === 'right') {
        const isRightActive = panDirection === 'right';
        ctx.font = isRightActive ? '800 17px Inter, sans-serif' : '700 13px Inter, sans-serif';
        ctx.fillStyle = isRightActive ? activeRedColor : normalArrowColor;
        ctx.shadowColor = isRightActive ? 'rgba(255, 42, 42, 0.72)' : 'transparent';
        ctx.shadowBlur = isRightActive ? 8 : 0;
        ctx.textAlign = 'right';
        ctx.fillText('›', plotRight - 5, plotTop + 14);
      }
      ctx.shadowBlur = 0;
    }

    ctx.strokeStyle = nightVision
      ? 'rgba(52, 10, 16, 0.7)'
      : 'rgba(221, 229, 242, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(plotLeft, plotTop, plotW, plotH, 10);
    ctx.stroke();

    ctx.restore(); // Fin clip interior

    // Eje Y (altitud)
    ctx.font = '500 11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const alt of guideAlts) {
      ctx.fillStyle = nightVision
        ? 'rgba(153, 52, 52, 0.78)'
        : 'rgba(164, 176, 192, 0.74)';
      ctx.fillText(`${alt > 0 ? '+' : ''}${alt}°`, plotLeft - 6, yOf(alt));
    }
    ctx.fillStyle = palette.moonSilver;
    ctx.fillText('0°', plotLeft - 6, horizonY);

    // Eje X (5 marcas dinámicas del tramo visible)
    const tickFractions = [0, 0.25, 0.5, 0.75, 1];
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillStyle = nightVision
      ? 'rgba(153, 52, 52, 0.82)'
      : 'rgba(164, 176, 192, 0.80)';
    ctx.textBaseline = 'top';

    tickFractions.forEach((f, idx) => {
      const localIdx = Math.round(f * (visible.length - 1));
      const x = xOf(localIdx);
      ctx.textAlign = idx === 0 ? 'left' : idx === tickFractions.length - 1 ? 'right' : 'center';
      ctx.fillText(formatLocalTime(visible[localIdx].timestampUtcMs, lang), x, plotBottom + 8);
    });

    // 9. Cursor del instante seleccionado + Orbe Lunar + Pill HUD
    const localSel = selectedIndex - safeViewStart;
    if (localSel >= 0 && localSel < visible.length) {
      const current = visible[localSel];
      const curX = xOf(localSel);
      const curAlt = current.moon.position.altitudeDeg;
      const curY = yOf(curAlt);
      const aboveHorizon = curAlt > 0;

      ctx.strokeStyle = aboveHorizon
        ? nightVision
          ? 'rgba(224, 72, 62, 0.48)'
          : 'rgba(247, 210, 106, 0.52)'
        : nightVision
          ? 'rgba(104, 33, 33, 0.38)'
          : 'rgba(164, 176, 192, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, plotTop);
      ctx.lineTo(curX, plotBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      if (aboveHorizon && !nightVision) {
        const orbGlow = ctx.createRadialGradient(curX, curY, 2, curX, curY, 16);
        orbGlow.addColorStop(0, 'rgba(247, 210, 106, 0.68)');
        orbGlow.addColorStop(1, 'rgba(247, 210, 106, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(curX, curY, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = aboveHorizon ? palette.accentGold : palette.mutedSlate;
      ctx.strokeStyle = palette.midnightBlue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const timeStr = formatLocalTime(current.timestampUtcMs, lang);
      const dateMeta = formatShortDateWithOffset(current.timestampUtcMs, lang, nowUtcMs);
      const dateStr = dateMeta.label;
      const hasRealWeatherNow = current.weather.hasRealWeather !== false;
      const toDisplayTemp = (c: number) =>
        temperatureUnit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
      const tempVal = toDisplayTemp(current.weather.temperatureC);
      const rawFeelsC =
        current.weather.feelsLikeC ??
        calculateFeelsLikeC(
          current.weather.temperatureC,
          current.weather.windSpeedMs,
          current.weather.relativeHumidityPercent,
        );
      const feelsVal = toDisplayTemp(rawFeelsC);
      const hasDistinctFeels = showFeelsLike && hasRealWeatherNow && feelsVal !== tempVal;
      const unitSym = temperatureUnit === 'F' ? '°F' : '°C';
      const tempStr = hasRealWeatherNow
        ? hasDistinctFeels
          ? `${tempVal}${unitSym}`
          : `${tempVal} ${unitSym}`
        : '—';
      const feelsStr = hasDistinctFeels ? ` (${v17.feelsLikeShort} ${feelsVal}°)` : '';
      const sepStr = ' · ';

      // Píldora HUD equilibrada (sin grados de altitud): hora + fecha + temperatura + (ST nº) en azul en el mismo cuerpo
      const isNarrow = width < 360;
      const timeFont = `800 ${isNarrow ? 15.5 : 17}px Inter, sans-serif`;
      const dateFont = `700 ${isNarrow ? 11 : 12.5}px Inter, sans-serif`;
      const metaFont = `600 ${isNarrow ? 10.5 : 11.5}px Inter, sans-serif`;

      ctx.font = timeFont;
      const timeW = ctx.measureText(timeStr).width;
      const tempW = ctx.measureText(tempStr).width;
      const feelsW = feelsStr ? ctx.measureText(feelsStr).width : 0;
      const gapAfterTime = 7;
      ctx.font = dateFont;
      const dateW = ctx.measureText(dateStr).width;
      ctx.font = metaFont;
      const sepW = ctx.measureText(sepStr).width;

      const fullContentW = timeW + gapAfterTime + dateW + sepW + tempW + feelsW;
      const showDateInPill = fullContentW + 24 <= width - 8;
      const contentW = showDateInPill
        ? fullContentW
        : timeW + sepW + tempW + feelsW;

      const pillW = Math.min(width - 8, contentW + 22);
      const pillH = 35;
      const pillX = Math.max(4, Math.min(width - pillW - 4, curX - pillW / 2));
      const pillY = 2;

      ctx.fillStyle = nightVision
        ? 'rgba(18, 3, 6, 0.98)'
        : aboveHorizon
          ? 'rgba(16, 25, 48, 0.97)'
          : 'rgba(16, 25, 48, 0.90)';
      ctx.strokeStyle = aboveHorizon
        ? nightVision
          ? 'rgba(224, 72, 62, 0.72)'
          : dateMeta.isToday
            ? 'rgba(56, 189, 248, 0.72)'
            : 'rgba(247, 210, 106, 0.72)'
        : nightVision
          ? 'rgba(130, 38, 38, 0.58)'
          : dateMeta.isToday
            ? 'rgba(56, 189, 248, 0.52)'
            : 'rgba(164, 176, 192, 0.50)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      const centerY = pillY + pillH / 2 + 0.5;
      let cursorX = pillX + (pillW - contentW) / 2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // 1) Hora destacada en negrita grande
      ctx.font = timeFont;
      ctx.fillStyle = nightVision
        ? palette.accentGold
        : aboveHorizon
          ? '#FFFFFF'
          : palette.starlight;
      ctx.fillText(timeStr, cursorX, centerY);
      cursorX += timeW;

      // 2) Fecha: HOY en el mismo azul celeste de "Ahora / En Vivo", otros días en dorado/plata con (+N)
      if (showDateInPill) {
        cursorX += gapAfterTime;
        ctx.font = dateFont;
        ctx.fillStyle = nightVision
          ? palette.starlight
          : dateMeta.isToday
            ? '#7DD3FC'
            : aboveHorizon
              ? palette.accentGold
              : palette.moonSilver;
        ctx.fillText(dateStr, cursorX, centerY + 0.5);
        cursorX += dateW;
      }

      // 3) Separador discreto (sin grados de altitud para mantener la burbuja despejada)
      ctx.font = metaFont;
      ctx.fillStyle = palette.cloudGray;
      ctx.fillText(sepStr, cursorX, centerY + 0.5);
      cursorX += sepW;

      // 4) Temperatura destacada con el mismo cuerpo y peso que la hora
      ctx.font = timeFont;
      ctx.fillStyle = !hasRealWeatherNow
        ? palette.cloudGray
        : nightVision
          ? palette.accentGold
          : aboveHorizon
            ? '#FFFFFF'
            : palette.starlight;
      ctx.fillText(tempStr, cursorX, centerY);
      cursorX += tempW;

      // 5) Sensación térmica (ST nº) en el mismo tamaño, en azul celeste (rojo OLED en visión nocturna)
      if (feelsStr) {
        ctx.font = timeFont;
        ctx.fillStyle = nightVision ? '#C43B35' : '#7DD3FC';
        ctx.fillText(feelsStr, cursorX, centerY);
      }
    }

    ctx.restore();
  }, [
    evaluations,
    selectedIndex,
    optimalWindow,
    safeViewStart,
    effectiveCount,
    maxStart,
    canPan,
    width,
    temperatureUnit,
    showFeelsLike,
    v17.feelsLikeShort,
    height,
    nightVision,
    nowUtcMs,
    panDirection,
    lang,
    t.home.nowBadge,
  ]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        position: 'relative',
        userSelect: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onWheel={handleWheel}
        style={{
          width: '100%',
          height: `${height}px`,
          display: 'block',
          borderRadius: '14px',
          cursor: canPan
            ? isGrabbing
              ? 'grabbing'
              : 'grab'
            : onSelectIndex
              ? 'ew-resize'
              : 'default',
          touchAction: 'pan-y',
        }}
        aria-label="Gráfico interactivo deslizable de trayectoria lunar, luminosidad solar, hora actual y Ventana Óptima Lunar"
      />
    </div>
  );
};
