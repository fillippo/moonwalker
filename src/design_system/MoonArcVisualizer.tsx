import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppColors, NightVisionColors } from '@/core/constants/appConstants';
import { useI18n } from '@/core/i18n';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type {
  SimulatorEphemerisMarker,
  SolarEclipseVisualState,
} from '@/core/utils/celestialEvents';
import { calculateFeelsLikeC } from '@/core/utils/formatters';
import {
  getSolarProximitySafetyForEvaluation,
  type SolarProximityAssessment,
} from '@/core/utils/solarProximitySafety';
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
  /** Lista opcional de ventanas óptimas futuras a destacar simultáneamente al hacer scroll horizontal */
  optimalWindows?: readonly OptimalWindow[];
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
  /** Muestra sensación térmica (ST nº) junto a la temperatura en la burbuja HUD (también en Modo Sencillo) */
  showFeelsLike?: boolean;
  /** En Modo Sencillo oculta los grados del eje Y (+60°/+30°/-30°) y etiqueta el horizonte con texto */
  simpleAxis?: boolean;
  horizonLabel?: string;
  /** Coordenadas del observador para evaluar proximidad solar sobre la curva diurna */
  latitudeDeg?: number;
  longitudeDeg?: number;
  /** Estado de eclipse solar exacto para el instante seleccionado (opcional) */
  selectedSolarEclipseState?: SolarEclipseVisualState | null;
  /** Marcadores priorizados de efemérides celestes para dibujar su línea y burbuja en el simulador */
  ephemerisMarkers?: readonly SimulatorEphemerisMarker[];
  /** Callback al pulsar directamente la burbuja inferior de la efeméride en el gráfico */
  onPressEphemeris?: (marker: SimulatorEphemerisMarker) => void;
}

const PADDING = {
  top: 44,
  right: 14,
  bottom: 30,
  left: 14,
} as const;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(247, 210, 106, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return `rgba(247, 210, 106, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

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
  optimalWindows,
  viewStartIndex = 0,
  viewCount,
  onPanViewStart,
  onSelectIndex,
  height = 224,
  temperatureUnit: temperatureUnitProp,
  showFeelsLike = true,
  simpleAxis = false,
  horizonLabel,
  latitudeDeg: latitudeDegProp,
  longitudeDeg: longitudeDegProp,
  selectedSolarEclipseState = null,
  ephemerisMarkers = [],
  onPressEphemeris,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const storeTempUnit = useMoonWalkerStore((s) => s.settings.temperatureUnit);
  const fallbackLocation = useMoonWalkerStore(
    (s) => s.savedLocations.find((l) => l.id === s.selectedLocationId) ?? s.savedLocations[0],
  );
  const temperatureUnit = temperatureUnitProp ?? storeTempUnit;
  const effLatitude = latitudeDegProp ?? fallbackLocation?.latitude;
  const effLongitude = longitudeDegProp ?? fallbackLocation?.longitude;

  const isDraggingRef = useRef(false);
  const didPanRef = useRef(false);
  const dragAxisRef = useRef<'undecided' | 'horizontal' | 'vertical'>('undecided');
  const dragStartClientXRef = useRef(0);
  const dragStartClientYRef = useRef(0);
  const dragStartViewIdxRef = useRef(0);
  const lastPanViewIdxRef = useRef(viewStartIndex);
  const panIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const eventPillRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const activeEventMarkerRef = useRef<SimulatorEphemerisMarker | null>(null);
  const [isGrabbing, setIsGrabbing] = useState(false);
  const [panDirection, setPanDirection] = useState<'left' | 'right' | null>(null);

  const [width, setWidth] = useState(340);
  const [nowUtcMs, setNowUtcMs] = useState(() => Date.now());
  const { lang, t } = useI18n();
  const v17 = getV17Strings(lang);
  const solarSafety = getSolarSafetyStrings(lang);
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

  const hitTestEphemerisPill = useCallback(
    (clientX: number, clientY: number): SimulatorEphemerisMarker | null => {
      if (!onPressEphemeris) return null;
      const canvas = canvasRef.current;
      const rectPx = eventPillRectRef.current;
      const marker = activeEventMarkerRef.current;
      if (!canvas || !rectPx || !marker) return null;
      const bounds = canvas.getBoundingClientRect();
      const x = clientX - bounds.left;
      const y = clientY - bounds.top;
      const pad = 8;
      if (
        x >= rectPx.x - pad &&
        x <= rectPx.x + rectPx.w + pad &&
        y >= rectPx.y - pad &&
        y <= rectPx.y + rectPx.h + pad
      ) {
        return marker;
      }
      return null;
    },
    [onPressEphemeris],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPan && !onSelectIndex && !onPressEphemeris) return;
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
    if (!isCancel && wasDragging && !wasVertical && !wasDidPan) {
      const hitMarker = hitTestEphemerisPill(e.clientX, e.clientY);
      if (hitMarker && onPressEphemeris) {
        onPressEphemeris(hitMarker);
        return;
      }
      if (onSelectIndex) {
        onSelectIndex(globalIndexFromClientX(e.clientX));
      }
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

    const localSelForSolar = selectedIndex - safeViewStart;
    const hasGeoForSolar =
      typeof effLatitude === 'number' &&
      Number.isFinite(effLatitude) &&
      typeof effLongitude === 'number' &&
      Number.isFinite(effLongitude);
    const solarRisks: (SolarProximityAssessment | null)[] = hasGeoForSolar
      ? visible.map((ev, idx) =>
          getSolarProximitySafetyForEvaluation(
            ev,
            effLatitude,
            effLongitude,
            idx === localSelForSolar ? selectedSolarEclipseState : null,
          ),
        )
      : visible.map(() => null);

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
        const dayLabelX = mx < plotLeft + 34 ? plotLeft + 36 : mx + 4;
        ctx.fillText(dayInfo.label, dayLabelX, plotTop + 4);
      }
    }

    // 3. Franjas doradas de las Ventanas Óptimas Lunares™ bajo la curva (si son visibles en este tramo)
    const windowsToDraw: readonly OptimalWindow[] =
      optimalWindows && optimalWindows.length > 0
        ? optimalWindows
        : optimalWindow
          ? [optimalWindow]
          : [];

    for (const win of windowsToDraw) {
      const winIndices: number[] = [];
      for (let i = 0; i < visible.length; i += 1) {
        const ts = visible[i].timestampUtcMs;
        if (ts >= win.startUtcMs && ts <= win.endUtcMs) {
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

    // 3B. Velo atmosférico suave (Propuesta A) bajo los tramos diurnos con proximidad solar (naranja 5°–15° / rojo <=5°)
    if (hasGeoForSolar) {
      for (let i = 0; i < visible.length - 1; i += 1) {
        const r1 = solarRisks[i];
        const r2 = solarRisks[i + 1];
        const hasRisk1 = Boolean(r1 && r1.level !== 'safe');
        const hasRisk2 = Boolean(r2 && r2.level !== 'safe');
        if (!hasRisk1 && !hasRisk2) continue;

        const alt1 = Math.max(0, visible[i].moon.position.altitudeDeg);
        const alt2 = Math.max(0, visible[i + 1].moon.position.altitudeDeg);
        if (alt1 <= 0 && alt2 <= 0) continue;

        const isDangerSeg = r1?.level === 'danger' || r2?.level === 'danger';
        const veilGrad = ctx.createLinearGradient(0, plotTop + 4, 0, horizonY);
        if (nightVision) {
          veilGrad.addColorStop(
            0,
            isDangerSeg ? 'rgba(232, 54, 54, 0.34)' : 'rgba(175, 48, 36, 0.20)',
          );
          veilGrad.addColorStop(1, 'rgba(180, 30, 30, 0.02)');
        } else {
          veilGrad.addColorStop(
            0,
            isDangerSeg ? 'rgba(239, 68, 68, 0.32)' : 'rgba(245, 158, 11, 0.22)',
          );
          veilGrad.addColorStop(
            1,
            isDangerSeg ? 'rgba(239, 68, 68, 0.03)' : 'rgba(245, 158, 11, 0.02)',
          );
        }

        ctx.beginPath();
        ctx.moveTo(xOf(i), horizonY);
        ctx.lineTo(xOf(i), yOf(alt1));
        ctx.lineTo(xOf(i + 1), yOf(alt2));
        ctx.lineTo(xOf(i + 1), horizonY);
        ctx.closePath();
        ctx.fillStyle = veilGrad;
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

    // 4B. Franja y línea discontinua de la efeméride principal visible en la ventana
    let activeEventMarker: SimulatorEphemerisMarker | null = null;
    let eventX: number | null = null;
    if (ephemerisMarkers.length > 0) {
      for (const mk of ephemerisMarkers) {
        if (mk.timestampUtcMs >= startTs && mk.timestampUtcMs <= endTs) {
          activeEventMarker = mk;
          break;
        }
      }
      if (activeEventMarker) {
        const evRatio =
          (activeEventMarker.timestampUtcMs - startTs) / Math.max(1, endTs - startTs);
        eventX = plotLeft + evRatio * plotW;
        const evColor = nightVision ? '#E0483E' : activeEventMarker.color;

        const evBandW = 10;
        const evBandGrad = ctx.createLinearGradient(eventX - evBandW / 2, 0, eventX + evBandW / 2, 0);
        evBandGrad.addColorStop(0, hexToRgba(evColor, 0));
        evBandGrad.addColorStop(0.5, hexToRgba(evColor, nightVision ? 0.16 : 0.14));
        evBandGrad.addColorStop(1, hexToRgba(evColor, 0));
        ctx.fillStyle = evBandGrad;
        ctx.fillRect(eventX - evBandW / 2, plotTop, evBandW, plotH);

        ctx.save();
        ctx.strokeStyle = hexToRgba(evColor, nightVision ? 0.72 : 0.88);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(eventX, plotTop);
        ctx.lineTo(eventX, plotBottom);
        ctx.stroke();
        ctx.restore();

        // Rombo discreto en el horizonte (distinto al punto circular de "AHORA")
        ctx.fillStyle = evColor;
        ctx.beginPath();
        ctx.moveTo(eventX, horizonY - 3.5);
        ctx.lineTo(eventX + 3.5, horizonY);
        ctx.lineTo(eventX, horizonY + 3.5);
        ctx.lineTo(eventX - 3.5, horizonY);
        ctx.closePath();
        ctx.fill();
      }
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

    if (windowsToDraw.length > 0) {
      ctx.strokeStyle = palette.accentGold;
      ctx.lineWidth = 3.2;
      ctx.shadowColor = nightVision
        ? 'rgba(224, 72, 62, 0.35)'
        : 'rgba(247, 210, 106, 0.65)';
      ctx.shadowBlur = nightVision ? 5 : 10;
      for (const win of windowsToDraw) {
        ctx.beginPath();
        let started = false;
        let drawnCount = 0;
        visible.forEach((ev, idx) => {
          if (ev.timestampUtcMs >= win.startUtcMs && ev.timestampUtcMs <= win.endUtcMs) {
            const x = xOf(idx);
            const y = yOf(ev.moon.position.altitudeDeg);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
            drawnCount += 1;
          }
        });
        if (drawnCount >= 2) {
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 0;
    }

    // 6B. Tinte de la propia línea lunar en tramos diurnos con proximidad solar (ámbar 5°–15°, rojo <= 5°)
    if (hasGeoForSolar) {
      ctx.lineCap = 'round';
      // Pasada 1: tramo ámbar continuo (precaución + base del tramo rojo para transición limpia)
      ctx.strokeStyle = nightVision ? '#C74336' : '#F59E0B';
      ctx.lineWidth = 3.0;
      ctx.shadowColor = nightVision
        ? 'rgba(199, 67, 54, 0.45)'
        : 'rgba(245, 158, 11, 0.52)';
      ctx.shadowBlur = nightVision ? 4 : 6;
      ctx.beginPath();
      let inCautionSeg = false;
      visible.forEach((ev, idx) => {
        const risk = solarRisks[idx];
        const isWarn = Boolean(risk && risk.level !== 'safe' && ev.moon.position.altitudeDeg > 0);
        if (isWarn) {
          const x = xOf(idx);
          const y = yOf(ev.moon.position.altitudeDeg);
          if (!inCautionSeg) {
            ctx.moveTo(x, y);
            inCautionSeg = true;
          } else {
            ctx.lineTo(x, y);
          }
        } else {
          inCautionSeg = false;
        }
      });
      ctx.stroke();

      // Pasada 2: tramo rojo intenso (peligro ocular <= 5° o eclipse parcial/anular)
      ctx.strokeStyle = nightVision ? '#FF4D4D' : '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = nightVision
        ? 'rgba(255, 60, 60, 0.72)'
        : 'rgba(239, 68, 68, 0.80)';
      ctx.shadowBlur = nightVision ? 6 : 9;
      ctx.beginPath();
      let inDangerSeg = false;
      visible.forEach((ev, idx) => {
        const risk = solarRisks[idx];
        const isDanger = Boolean(risk && risk.level === 'danger' && ev.moon.position.altitudeDeg > 0);
        if (isDanger) {
          const x = xOf(idx);
          const y = yOf(ev.moon.position.altitudeDeg);
          if (!inDangerSeg) {
            ctx.moveTo(x, y);
            inDangerSeg = true;
          } else {
            ctx.lineTo(x, y);
          }
        } else {
          inDangerSeg = false;
        }
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // 7. Burbujas "AHORA" y Efeméride (apiladas solo si coinciden horizontalmente: AHORA arriba, efeméride abajo)
    eventPillRectRef.current = null;
    activeEventMarkerRef.current = null;
    if (nowX !== null || (eventX !== null && activeEventMarker !== null)) {
      const labelH = 14;
      const baseLy = plotBottom - labelH - 4;
      ctx.font = '700 8.5px Inter, sans-serif';

      const nowLabel = t.home.nowBadge;
      const nowW = nowX !== null ? Math.max(40, ctx.measureText(nowLabel).width + 12) : 0;
      const nowLx =
        nowX !== null
          ? Math.max(plotLeft + 4, Math.min(plotRight - nowW - 4, nowX - nowW / 2))
          : 0;

      const evLabel = activeEventMarker ? activeEventMarker.label : '';
      const evW =
        eventX !== null && activeEventMarker !== null
          ? Math.max(42, Math.min(104, ctx.measureText(evLabel).width + 12))
          : 0;
      const evLx =
        eventX !== null && activeEventMarker !== null
          ? Math.max(plotLeft + 4, Math.min(plotRight - evW - 4, eventX - evW / 2))
          : 0;

      const pillsOverlap =
        nowX !== null &&
        eventX !== null &&
        activeEventMarker !== null &&
        !(nowLx + nowW + 6 <= evLx || evLx + evW + 6 <= nowLx);

      const nowLy = pillsOverlap ? baseLy - labelH - 2 : baseLy;
      const evLy = baseLy;

      if (eventX !== null && activeEventMarker !== null) {
        eventPillRectRef.current = { x: evLx, y: evLy, w: evW, h: labelH };
        activeEventMarkerRef.current = activeEventMarker;
        const evColor = nightVision ? '#E0483E' : activeEventMarker.color;
        ctx.fillStyle = nightVision
          ? 'rgba(28, 5, 8, 0.94)'
          : 'rgba(10, 16, 32, 0.92)';
        ctx.strokeStyle = hexToRgba(evColor, nightVision ? 0.65 : 0.78);
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(evLx, evLy, evW, labelH, 999);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 8.5px Inter, sans-serif';
        ctx.fillStyle = evColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(evLabel, evLx + evW / 2, evLy + labelH / 2 + 0.5, evW - 6);
      }

      if (nowX !== null) {
        ctx.fillStyle = nightVision
          ? 'rgba(28, 5, 8, 0.94)'
          : 'rgba(8, 25, 48, 0.90)';
        ctx.strokeStyle = nightVision
          ? 'rgba(216, 74, 74, 0.55)'
          : 'rgba(56, 189, 248, 0.60)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(nowLx, nowLy, nowW, labelH, 999);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 8.5px Inter, sans-serif';
        ctx.fillStyle = nightVision ? '#D84A4A' : '#7DD3FC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nowLabel, nowLx + nowW / 2, nowLy + labelH / 2 + 0.5);
      }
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

    // Eje Y integrado dentro del borde izquierdo del gráfico (gana +26px y alinea 1:1 con el slider)
    ctx.save();
    ctx.font = '600 9.5px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.shadowColor = nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(5, 11, 26, 0.88)';
    ctx.shadowBlur = 4;
    for (const alt of guideAlts) {
      if (simpleAxis) continue;
      const gy = yOf(alt);
      const nearTop = gy - plotTop < 12;
      ctx.textBaseline = nearTop ? 'top' : 'bottom';
      ctx.fillStyle = nightVision
        ? 'rgba(196, 78, 78, 0.78)'
        : 'rgba(203, 213, 225, 0.72)';
      ctx.fillText(`${alt > 0 ? '+' : ''}${alt}°`, plotLeft + 5, nearTop ? gy + 2 : gy - 2);
    }
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = nightVision ? 'rgba(224, 96, 96, 0.88)' : 'rgba(241, 245, 249, 0.86)';
    ctx.fillText(simpleAxis && horizonLabel ? horizonLabel : '0°', plotLeft + 5, horizonY - 2);
    ctx.restore();

    ctx.strokeStyle = nightVision
      ? 'rgba(52, 10, 16, 0.7)'
      : 'rgba(221, 229, 242, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(plotLeft, plotTop, plotW, plotH, 10);
    ctx.stroke();

    ctx.restore(); // Fin clip interior

    // Indicadores discretos en los márgenes simétricos exteriores (14px) al hacer scroll horizontal
    if (canPan) {
      const arrowY = plotTop + plotH / 2;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const normalArrowColor = nightVision ? 'rgba(184, 57, 57, 0.55)' : 'rgba(221, 229, 242, 0.45)';
      const activeArrowColor = nightVision ? '#E0483E' : '#F7D26A';

      if (safeViewStart > 0 || panDirection === 'left') {
        const isLeftActive = panDirection === 'left';
        ctx.font = isLeftActive ? '800 17px Inter, sans-serif' : '700 13px Inter, sans-serif';
        ctx.fillStyle = isLeftActive ? activeArrowColor : normalArrowColor;
        ctx.shadowColor = isLeftActive
          ? nightVision
            ? 'rgba(224, 72, 62, 0.35)'
            : 'rgba(247, 210, 106, 0.42)'
          : 'transparent';
        ctx.shadowBlur = isLeftActive ? 6 : 0;
        ctx.fillText('‹', Math.max(5, plotLeft / 2), arrowY);
      }
      if (safeViewStart < maxStart || panDirection === 'right') {
        const isRightActive = panDirection === 'right';
        ctx.font = isRightActive ? '800 17px Inter, sans-serif' : '700 13px Inter, sans-serif';
        ctx.fillStyle = isRightActive ? activeArrowColor : normalArrowColor;
        ctx.shadowColor = isRightActive
          ? nightVision
            ? 'rgba(224, 72, 62, 0.35)'
            : 'rgba(247, 210, 106, 0.42)'
          : 'transparent';
        ctx.shadowBlur = isRightActive ? 6 : 0;
        ctx.fillText('›', width - Math.max(5, PADDING.right / 2), arrowY);
      }
      ctx.shadowBlur = 0;
    }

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
      const selRisk = solarRisks[localSel] ?? null;
      const hasSelSolarWarn = Boolean(selRisk && selRisk.level !== 'safe');
      const isSelSolarDanger = selRisk?.level === 'danger';

      ctx.strokeStyle = isSelSolarDanger
        ? nightVision
          ? 'rgba(255, 77, 77, 0.58)'
          : 'rgba(239, 68, 68, 0.62)'
        : hasSelSolarWarn
          ? nightVision
            ? 'rgba(224, 72, 62, 0.52)'
            : 'rgba(245, 158, 11, 0.58)'
          : aboveHorizon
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
        if (isSelSolarDanger) {
          orbGlow.addColorStop(0, 'rgba(239, 68, 68, 0.78)');
          orbGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        } else if (hasSelSolarWarn) {
          orbGlow.addColorStop(0, 'rgba(245, 158, 11, 0.72)');
          orbGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else {
          orbGlow.addColorStop(0, 'rgba(247, 210, 106, 0.68)');
          orbGlow.addColorStop(1, 'rgba(247, 210, 106, 0)');
        }
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(curX, curY, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isSelSolarDanger
        ? nightVision
          ? '#FF4D4D'
          : '#EF4444'
        : hasSelSolarWarn
          ? nightVision
            ? '#E0483E'
            : '#F59E0B'
          : aboveHorizon
            ? palette.accentGold
            : palette.mutedSlate;
      ctx.strokeStyle = palette.midnightBlue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Micro-burbuja dinámica anclada al cursor SOLO cuando el slider está en zona naranja/rojo/totalidad
      if (selRisk && selRisk.level !== 'safe') {
        const isDanger = selRisk.level === 'danger';
        const isTotality = selRisk.level === 'eclipse_totality';
        const degStr =
          selRisk.separationDeg < 1
            ? '<1'
            : selRisk.separationDeg < 10
              ? selRisk.separationDeg.toFixed(1)
              : String(Math.round(selRisk.separationDeg));
        const topLine = solarSafety.arcBubbleContext;
        const mainLine = isTotality
          ? solarSafety.arcBubbleTotality
          : isDanger
            ? selRisk.isSolarEclipse
              ? solarSafety.arcBubbleEclipse
              : solarSafety.arcBubbleDanger(degStr)
            : solarSafety.arcBubbleCaution(degStr);

        const topFont = '600 8.5px Inter, sans-serif';
        const mainFont = '700 10px Inter, sans-serif';
        ctx.font = topFont;
        const topW = ctx.measureText(topLine).width;
        ctx.font = mainFont;
        const mainW = ctx.measureText(mainLine).width;

        const bubbleW = Math.min(plotW - 8, Math.max(topW, mainW) + 18);
        const bubbleH = 29;
        const pointerH = 4.5;
        const pointerHalfW = 4.5;

        const aboveY = curY - 9 - pointerH - bubbleH;
        const placeAbove = aboveY >= plotTop + 2;
        const bubbleY = placeAbove
          ? aboveY
          : Math.min(plotBottom - bubbleH - 3, curY + 9 + pointerH);
        const bubbleX = Math.max(
          plotLeft + 4,
          Math.min(plotRight - bubbleW - 4, curX - bubbleW / 2),
        );
        const tipX = Math.max(bubbleX + 10, Math.min(bubbleX + bubbleW - 10, curX));

        ctx.save();
        ctx.shadowColor = 'rgba(2, 6, 18, 0.58)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;

        const bgFill = isDanger
          ? nightVision
            ? 'rgba(42, 6, 8, 0.96)'
            : 'rgba(42, 10, 14, 0.95)'
          : nightVision
            ? 'rgba(34, 8, 8, 0.95)'
            : 'rgba(38, 22, 8, 0.95)';
        const borderCol = isDanger
          ? nightVision
            ? 'rgba(248, 113, 113, 0.78)'
            : 'rgba(239, 68, 68, 0.88)'
          : nightVision
            ? 'rgba(224, 72, 62, 0.68)'
            : 'rgba(245, 158, 11, 0.85)';

        ctx.fillStyle = bgFill;
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.roundRect(bubbleX, bubbleY, bubbleW, bubbleH, 8);
        ctx.fill();
        ctx.stroke();

        // Puntero triangular orientado hacia el punto del slider en la curva (sin costura interior)
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.beginPath();
        if (placeAbove) {
          const baseY = bubbleY + bubbleH - 0.8;
          ctx.moveTo(tipX - pointerHalfW, baseY);
          ctx.lineTo(tipX, baseY + pointerH);
          ctx.lineTo(tipX + pointerHalfW, baseY);
        } else {
          const baseY = bubbleY + 0.8;
          ctx.moveTo(tipX - pointerHalfW, baseY);
          ctx.lineTo(tipX, baseY - pointerH);
          ctx.lineTo(tipX + pointerHalfW, baseY);
        }
        ctx.fillStyle = bgFill;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        // Texto de contexto (arriba) + factor de riesgo (abajo)
        const textCenterX = bubbleX + bubbleW / 2;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = topFont;
        ctx.fillStyle = isDanger
          ? nightVision
            ? 'rgba(248, 165, 165, 0.82)'
            : 'rgba(254, 202, 202, 0.86)'
          : nightVision
            ? 'rgba(232, 130, 120, 0.84)'
            : 'rgba(253, 230, 138, 0.86)';
        ctx.fillText(topLine, textCenterX, bubbleY + 8.5, bubbleW - 10);

        ctx.font = mainFont;
        ctx.fillStyle = isDanger
          ? nightVision
            ? '#FCA5A5'
            : '#FEF2F2'
          : nightVision
            ? '#F87171'
            : '#FFFBEB';
        ctx.fillText(mainLine, textCenterX, bubbleY + 20.5, bubbleW - 10);
        ctx.restore();
      }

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
      // Ajuste en 2 niveles para pantallas estrechas o idiomas largos (ej. alemán/japonés/inglés "Feels") sin desbordar jamás el borde
      const maxPillW = width - 8;
      const measureHudPill = (compactLevel: 0 | 1) => {
        const isCompact = compactLevel === 1 || width < 360;
        const tSize = compactLevel === 1 ? 13.5 : isCompact ? 15.5 : 17;
        const dSize = compactLevel === 1 ? 10.5 : isCompact ? 11 : 12.5;
        const mSize = compactLevel === 1 ? 10 : isCompact ? 10.5 : 11.5;
        const tf = `800 ${tSize}px Inter, sans-serif`;
        const df = `700 ${dSize}px Inter, sans-serif`;
        const mf = `600 ${mSize}px Inter, sans-serif`;
        const gAfter = compactLevel === 1 ? 5 : 7;

        ctx.font = tf;
        const tw = ctx.measureText(timeStr).width;
        const tpw = ctx.measureText(tempStr).width;
        const fw = feelsStr ? ctx.measureText(feelsStr).width : 0;
        ctx.font = df;
        const dw = ctx.measureText(dateStr).width;
        ctx.font = mf;
        const sw = ctx.measureText(sepStr).width;
        return {
          timeFont: tf,
          dateFont: df,
          metaFont: mf,
          gapAfterTime: gAfter,
          timeW: tw,
          dateW: dw,
          sepW: sw,
          tempW: tpw,
          feelsW: fw,
          fullW: tw + gAfter + dw + sw + tpw + fw,
          noDateW: tw + sw + tpw + fw,
        };
      };

      const baseHud = measureHudPill(0);
      const hud =
        baseHud.fullW + 22 <= maxPillW
          ? baseHud
          : measureHudPill(1);

      const showDateInPill = hud.fullW + 20 <= maxPillW;
      const contentW = showDateInPill ? hud.fullW : hud.noDateW;
      const pillPadX = showDateInPill ? 20 : 18;
      const pillW = Math.min(maxPillW, contentW + pillPadX);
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
      const availTextW = Math.max(1, pillW - 14);
      const fitScale = contentW > availTextW ? availTextW / contentW : 1;

      ctx.save();
      ctx.translate(pillX + pillW / 2, centerY);
      if (fitScale < 1) {
        ctx.scale(fitScale, fitScale);
      }
      let cursorX = -contentW / 2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // 1) Hora destacada en negrita grande
      ctx.font = hud.timeFont;
      ctx.fillStyle = nightVision
        ? palette.accentGold
        : aboveHorizon
          ? '#FFFFFF'
          : palette.starlight;
      ctx.fillText(timeStr, cursorX, 0);
      cursorX += hud.timeW;

      // 2) Fecha: HOY en el mismo azul celeste de "Ahora / En Vivo", otros días en dorado/plata con (+N)
      if (showDateInPill) {
        cursorX += hud.gapAfterTime;
        ctx.font = hud.dateFont;
        ctx.fillStyle = nightVision
          ? palette.starlight
          : dateMeta.isToday
            ? '#7DD3FC'
            : aboveHorizon
              ? palette.accentGold
              : palette.moonSilver;
        ctx.fillText(dateStr, cursorX, 0.5);
        cursorX += hud.dateW;
      }

      // 3) Separador discreto (sin grados de altitud para mantener la burbuja despejada)
      ctx.font = hud.metaFont;
      ctx.fillStyle = palette.cloudGray;
      ctx.fillText(sepStr, cursorX, 0.5);
      cursorX += hud.sepW;

      // 4) Temperatura destacada con el mismo cuerpo y peso que la hora
      ctx.font = hud.timeFont;
      ctx.fillStyle = !hasRealWeatherNow
        ? palette.cloudGray
        : nightVision
          ? palette.accentGold
          : aboveHorizon
            ? '#FFFFFF'
            : palette.starlight;
      ctx.fillText(tempStr, cursorX, 0);
      cursorX += hud.tempW;

      // 5) Sensación térmica (ST nº) en el mismo tamaño, en azul celeste (rojo OLED en visión nocturna)
      if (feelsStr) {
        ctx.font = hud.timeFont;
        ctx.fillStyle = nightVision ? '#C43B35' : '#7DD3FC';
        ctx.fillText(feelsStr, cursorX, 0);
      }
      ctx.restore();
    }

    ctx.restore();
  }, [
    evaluations,
    selectedIndex,
    optimalWindow,
    optimalWindows,
    safeViewStart,
    effectiveCount,
    maxStart,
    canPan,
    width,
    temperatureUnit,
    showFeelsLike,
    simpleAxis,
    horizonLabel,
    effLatitude,
    effLongitude,
    selectedSolarEclipseState,
    ephemerisMarkers,
    v17.feelsLikeShort,
    solarSafety,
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
