import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ChevronLeft, ChevronRight, Crown, Sparkles, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { triggerSubtleHaptic } from '@/core/utils/formatters';

interface TourStepMeta {
  readonly target: string | null;
  /** Selector exacto opcional para centrar la pulsación en un botón concreto dentro del spotlight */
  readonly rippleTarget?: string;
  readonly act: 'home' | 'tabs';
  readonly scrollMode: 'none' | 'top' | 'block1' | 'block2' | 'center' | 'target-top';
  readonly tapVisual: 'none' | 'center' | 'right' | 'dual-zoom' | 'slider' | 'graph-pan';
  readonly demoScrub?: boolean;
  readonly demoPan?: boolean;
}

const TOUR_STEPS_META: readonly TourStepMeta[] = [
  { target: null, act: 'home', scrollMode: 'block1', tapVisual: 'none' },
  { target: 'header', rippleTarget: 'simple-mode-btn', act: 'home', scrollMode: 'top', tapVisual: 'right' },
  { target: 'optimal-window', act: 'home', scrollMode: 'top', tapVisual: 'center' },
  { target: 'moon-score', act: 'home', scrollMode: 'block1', tapVisual: 'none' },
  { target: 'moon-score', act: 'home', scrollMode: 'block1', tapVisual: 'dual-zoom' },
  { target: 'simulator', act: 'home', scrollMode: 'block1', tapVisual: 'slider', demoScrub: true },
  { target: 'simulator', act: 'home', scrollMode: 'target-top', tapVisual: 'graph-pan', demoPan: true },
  { target: 'compass-block', act: 'home', scrollMode: 'target-top', tapVisual: 'none' },
  { target: 'nav-forecast', act: 'tabs', scrollMode: 'none', tapVisual: 'center' },
  { target: 'nav-ephemerides', act: 'tabs', scrollMode: 'none', tapVisual: 'center' },
  { target: 'nav-favorites', act: 'tabs', scrollMode: 'none', tapVisual: 'center' },
  { target: 'nav-settings', act: 'tabs', scrollMode: 'none', tapVisual: 'center' },
];

interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const TapRipple: React.FC<{
  x: number;
  y: number;
  color: string;
  delayMs?: number;
}> = ({ x, y, color, delayMs = 0 }) => (
  <div
    aria-hidden="true"
    style={{
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      pointerEvents: 'none',
      zIndex: 102,
    }}
  >
    <span
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '34px',
        height: '34px',
        borderRadius: '9999px',
        border: `2.5px solid ${color}`,
        animation: `mwTourRipple 1.65s ease-out ${delayMs}ms infinite`,
      }}
    />
    <span
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '12px',
        height: '12px',
        borderRadius: '9999px',
        background: color,
        boxShadow: `0 0 12px ${color}`,
        animation: `mwTourDotPulse 1.65s ease-in-out ${delayMs}ms infinite`,
      }}
    />
  </div>
);

/**
 * Tour interactivo multiidioma de 12 pasos con spotlight real transparente,
 * pulsaciones simuladas, demo reversible de slider (00:00) y arrastre del gráfico (5 días),
 * auto-posicionamiento inteligente anti-solapamiento y distinción nativa Android / Apple iOS.
 */
export const WelcomeTourOverlay: React.FC = () => {
  const { tour } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const open = useMoonWalkerStore((s) => s.welcomeTourOpen);
  const welcomeTourCompleted = useMoonWalkerStore((s) => s.settings.welcomeTourCompleted);
  const finishWelcomeTour = useMoonWalkerStore((s) => s.finishWelcomeTour);

  const isIosPlatform = Capacitor.getPlatform() === 'ios';

  const [stepIdx, setStepIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(true);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [ripplePoint, setRipplePoint] = useState<{ x: number; y: number } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardHeight, setCardHeight] = useState<number>(220);
  const [viewportH, setViewportH] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 760,
  );

  // Reiniciar al paso 0 y dejar marcada por defecto "No volver a mostrar" para evitar saltos repetitivos al pulsar X
  useEffect(() => {
    if (open) {
      setStepIdx(0);
      setDontShowAgain(true);
    }
  }, [open, welcomeTourCompleted]);

  const meta = TOUR_STEPS_META[stepIdx] ?? TOUR_STEPS_META[0];
  const rawCopy = tour.steps[stepIdx] ?? tour.steps[0];
  const copy = {
    title: rawCopy.title,
    body: isIosPlatform && rawCopy.iosBody ? rawCopy.iosBody : rawCopy.body,
    proHint: isIosPlatform && rawCopy.iosProHint ? rawCopy.iosProHint : rawCopy.proHint,
  };
  const totalSteps = TOUR_STEPS_META.length;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === totalSteps - 1;

  // Medir altura real de la tarjeta del tour para calcular la posición óptima sin tapar el spotlight
  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const h = Math.round(cardRef.current.getBoundingClientRect().height);
    if (h > 40 && Math.abs(h - cardHeight) > 4) {
      setCardHeight(h);
    }
  }, [open, stepIdx, cardHeight]);

  const measureTarget = useCallback(() => {
    if (!open || !meta.target) {
      setTargetRect(null);
      setRipplePoint(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(`[data-tour="${meta.target}"]`);
    if (!el) {
      setTargetRect(null);
      setRipplePoint(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({
      left: Math.max(4, r.left),
      top: Math.max(4, r.top),
      width: Math.max(24, r.width),
      height: Math.max(24, r.height),
    });

    if (meta.rippleTarget) {
      const rpEl = document.querySelector<HTMLElement>(`[data-tour="${meta.rippleTarget}"]`);
      if (rpEl) {
        const rr = rpEl.getBoundingClientRect();
        setRipplePoint({
          x: rr.left + rr.width / 2,
          y: rr.top + rr.height / 2,
        });
      } else {
        setRipplePoint(null);
      }
    } else {
      setRipplePoint(null);
    }
  }, [open, meta.target, meta.rippleTarget]);

  // Desplazar suavemente al bloque correcto y recalcular rectángulo
  useEffect(() => {
    if (!open) return;

    if (meta.scrollMode === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (meta.scrollMode === 'block1' || meta.scrollMode === 'block2') {
      window.dispatchEvent(
        new CustomEvent('mw-tour-scroll-block', {
          detail: { block: meta.scrollMode === 'block1' ? 1 : 2 },
        }),
      );
    } else if (meta.scrollMode === 'target-top' && meta.target) {
      window.dispatchEvent(
        new CustomEvent('mw-tour-scroll-target', {
          detail: { target: meta.target },
        }),
      );
    } else if (meta.scrollMode === 'center' && meta.target) {
      const el = document.querySelector<HTMLElement>(`[data-tour="${meta.target}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    measureTarget();
    const t1 = setTimeout(measureTarget, 160);
    const t2 = setTimeout(measureTarget, 420);
    const t3 = setTimeout(measureTarget, 720);

    let rafMeasure = 0;
    const scheduleMeasure = () => {
      if (rafMeasure) return;
      rafMeasure = requestAnimationFrame(() => {
        rafMeasure = 0;
        measureTarget();
      });
    };

    const onUpdate = () => {
      setViewportH(window.innerHeight);
      scheduleMeasure();
    };
    window.addEventListener('scroll', onUpdate, { passive: true });
    window.addEventListener('resize', onUpdate);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && meta.target) {
      const targetEl = document.querySelector<HTMLElement>(`[data-tour="${meta.target}"]`);
      if (targetEl) {
        ro = new ResizeObserver(scheduleMeasure);
        ro.observe(targetEl);
        if (targetEl.parentElement) ro.observe(targetEl.parentElement);
      }
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (rafMeasure) cancelAnimationFrame(rafMeasure);
      ro?.disconnect();
      window.removeEventListener('scroll', onUpdate);
      window.removeEventListener('resize', onUpdate);
    };
  }, [open, stepIdx, meta.scrollMode, meta.target, measureTarget]);

  // Demos reversibles del simulador: paso 6A (slider) y paso 6B (arrastre horizontal del arco)
  useEffect(() => {
    if (!open) {
      window.dispatchEvent(new CustomEvent('mw-tour-demo-scrub', { detail: { active: false } }));
      window.dispatchEvent(new CustomEvent('mw-tour-demo-pan', { detail: { active: false } }));
      return;
    }
    window.dispatchEvent(
      new CustomEvent('mw-tour-demo-scrub', { detail: { active: Boolean(meta.demoScrub) } }),
    );
    window.dispatchEvent(
      new CustomEvent('mw-tour-demo-pan', { detail: { active: Boolean(meta.demoPan) } }),
    );
    return () => {
      if (meta.demoScrub) {
        window.dispatchEvent(new CustomEvent('mw-tour-demo-scrub', { detail: { active: false } }));
      }
      if (meta.demoPan) {
        window.dispatchEvent(new CustomEvent('mw-tour-demo-pan', { detail: { active: false } }));
      }
    };
  }, [open, meta.demoScrub, meta.demoPan]);

  const handleClose = useCallback(() => {
    window.dispatchEvent(new CustomEvent('mw-tour-demo-scrub', { detail: { active: false } }));
    window.dispatchEvent(new CustomEvent('mw-tour-demo-pan', { detail: { active: false } }));
    window.dispatchEvent(new CustomEvent('mw-tour-scroll-block', { detail: { block: 1 } }));
    finishWelcomeTour(dontShowAgain);
    triggerSubtleHaptic();
  }, [finishWelcomeTour, dontShowAgain]);

  const handleNext = useCallback(() => {
    triggerSubtleHaptic();
    if (isLast) {
      handleClose();
      return;
    }
    setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
  }, [isLast, totalSteps, handleClose]);

  const handleBack = useCallback(() => {
    triggerSubtleHaptic();
    setStepIdx((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') handleNext();
      else if (e.key === 'ArrowLeft') handleBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, handleClose, handleNext, handleBack]);

  if (!open) return null;

  const accentColor = nightVision ? '#E0483E' : '#F7D26A';
  const scrimColor = nightVision ? 'rgba(0, 0, 0, 0.84)' : 'rgba(3, 8, 22, 0.76)';
  const pad = meta.act === 'tabs' ? 5 : 6;

  // Auto-posicionamiento inteligente anti-solapamiento:
  // Calcula espacio libre real arriba y abajo del elemento destacado y desliza la tarjeta a la zona más limpia.
  let computedCardStyle: React.CSSProperties;
  if (!targetRect) {
    computedCardStyle = {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      width: 'min(calc(100vw - 28px), 420px)',
      zIndex: 105,
    };
  } else {
    const safeTopMargin = 14;
    const safeBottomMargin = 16;
    const gap = 14;
    const spotTop = Math.max(2, targetRect.top - pad);
    const spotBottom = Math.min(viewportH - 2, targetRect.top + targetRect.height + pad);
    const spaceAbove = spotTop - safeTopMargin - gap;
    const spaceBelow = viewportH - spotBottom - safeBottomMargin - gap;

    let chosenTop: number;
    if (spaceBelow >= cardHeight) {
      chosenTop = spotBottom + gap;
    } else if (spaceAbove >= cardHeight) {
      chosenTop = Math.max(safeTopMargin, spotTop - gap - cardHeight);
    } else if (spaceAbove >= spaceBelow) {
      chosenTop = safeTopMargin;
    } else {
      chosenTop = Math.max(safeTopMargin, viewportH - safeBottomMargin - cardHeight);
    }

    computedCardStyle = {
      position: 'fixed',
      left: '50%',
      top: `${Math.round(chosenTop)}px`,
      transform: 'translateX(-50%)',
      width: 'min(calc(100vw - 24px), 430px)',
      zIndex: 105,
      transition: 'top 260ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  }

  // Coordenadas de las pulsaciones simuladas sobre el elemento enfocado
  const ripples: Array<{ x: number; y: number; delayMs?: number }> = [];
  if (targetRect && meta.tapVisual !== 'none') {
    if (meta.tapVisual === 'center') {
      ripples.push({
        x: targetRect.left + targetRect.width / 2,
        y: targetRect.top + targetRect.height / 2,
      });
    } else if (meta.tapVisual === 'right') {
      // Señala con precisión exacta el centro del botón Modo Sencillo (`data-tour="simple-mode-btn"`)
      ripples.push(
        ripplePoint ?? {
          x: targetRect.left + targetRect.width - 134,
          y: targetRect.top + targetRect.height / 2,
        },
      );
    } else if (meta.tapVisual === 'dual-zoom') {
      ripples.push(
        {
          x: targetRect.left + targetRect.width * 0.27,
          y: targetRect.top + targetRect.height * 0.46,
          delayMs: 0,
        },
        {
          x: targetRect.left + targetRect.width * 0.74,
          y: targetRect.top + targetRect.height * 0.46,
          delayMs: 550,
        },
      );
    } else if (meta.tapVisual === 'slider') {
      ripples.push({
        x: targetRect.left + targetRect.width * 0.56,
        y: targetRect.top + targetRect.height - 36,
      });
    } else if (meta.tapVisual === 'graph-pan') {
      ripples.push(
        {
          x: targetRect.left + targetRect.width * 0.35,
          y: targetRect.top + targetRect.height * 0.44,
          delayMs: 0,
        },
        {
          x: targetRect.left + targetRect.width * 0.65,
          y: targetRect.top + targetRect.height * 0.44,
          delayMs: 620,
        },
      );
    }
  }

  const progressPct = ((stepIdx + 1) / totalSteps) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        pointerEvents: 'auto',
      }}
    >
      {!targetRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: scrimColor,
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
          }}
        />
      )}

      {targetRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: `${Math.max(2, targetRect.left - pad)}px`,
            top: `${Math.max(2, targetRect.top - pad)}px`,
            width: `${targetRect.width + pad * 2}px`,
            height: `${targetRect.height + pad * 2}px`,
            borderRadius: meta.act === 'tabs' ? '16px' : '20px',
            border: `2px solid ${accentColor}`,
            boxShadow: `0 0 0 9999px ${scrimColor}, 0 0 22px ${nightVision ? 'rgba(224,72,62,0.45)' : 'rgba(247,210,106,0.38)'}`,
            pointerEvents: 'none',
            transition: 'all 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            zIndex: 101,
          }}
        />
      )}

      {ripples.map((rp, i) => (
        <TapRipple key={`${stepIdx}-${i}`} x={rp.x} y={rp.y} color={accentColor} delayMs={rp.delayMs} />
      ))}

      {/* Tarjeta explicativa compacta auto-posicionada para máxima estética sin tapar contenido */}
      <div
        ref={cardRef}
        style={{
          ...computedCardStyle,
          borderRadius: '20px',
          padding: '14px 16px 13px',
          background: nightVision
            ? 'rgba(14, 2, 4, 0.98)'
            : 'linear-gradient(155deg, rgba(20, 32, 64, 0.97) 0%, rgba(10, 18, 40, 0.98) 100%)',
          border: `1.5px solid ${nightVision ? 'rgba(224, 72, 62, 0.65)' : 'rgba(247, 210, 106, 0.52)'}`,
          boxShadow: nightVision
            ? '0 0 0 1px rgba(224, 72, 62, 0.28)'
            : '0 20px 52px rgba(0, 0, 0, 0.72)',
          animation: 'mwZoomIn 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--mw-gold)',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                padding: '2px 8px',
                borderRadius: '9999px',
              }}
            >
              <Sparkles size={11} />
              {meta.act === 'home' ? tour.actHome : tour.actTabs}
            </span>
            <span
              className="mw-tabular"
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: nightVision ? 'var(--mw-text-primary)' : 'rgba(255, 255, 255, 0.92)',
              }}
            >
              {tour.stepOf(stepIdx + 1, totalSteps)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              padding: '4px 9px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: nightVision ? 'var(--mw-text-primary)' : '#FFFFFF',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <span>{tour.skip}</span>
            <X size={12} />
          </button>
        </div>

        <div
          aria-hidden="true"
          style={{
            width: '100%',
            height: '3px',
            borderRadius: '9999px',
            background: 'var(--mw-border)',
            marginBottom: '10px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: 'var(--mw-gold)',
              borderRadius: '9999px',
              transition: 'width 220ms ease',
            }}
          />
        </div>

        <h3
          className="mw-display"
          style={{
            margin: '0 0 7px',
            fontSize: '17.5px',
            fontWeight: 800,
            color: nightVision ? 'var(--mw-text-primary)' : '#FFFFFF',
            lineHeight: 1.22,
          }}
        >
          {copy.title}
        </h3>

        <p
          style={{
            margin: 0,
            fontSize: '14px',
            fontWeight: 500,
            lineHeight: 1.5,
            color: nightVision ? 'var(--mw-text-primary)' : '#FFFFFF',
          }}
        >
          {copy.body}
        </p>

        {copy.proHint && (
          <div
            style={{
              marginTop: '9px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 10px',
              borderRadius: '10px',
              background: 'var(--mw-gold-soft)',
              border: '1px solid var(--mw-border-hero)',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--mw-gold)',
              lineHeight: 1.38,
            }}
          >
            <Crown size={13} style={{ flexShrink: 0 }} />
            <span>{copy.proHint}</span>
          </div>
        )}

        <label
          style={{
            marginTop: '11px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12.5px',
            fontWeight: 500,
            color: nightVision ? 'var(--mw-text-primary)' : 'rgba(255, 255, 255, 0.94)',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            style={{
              width: '15px',
              height: '15px',
              margin: 0,
              accentColor: nightVision ? '#E0483E' : '#F7D26A',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          />
          <span>{tour.dontShowOnStartup}</span>
        </label>

        <div
          style={{
            marginTop: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <button
            type="button"
            disabled={isFirst}
            onClick={handleBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 12px',
              borderRadius: '12px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: isFirst ? 'var(--mw-text-muted)' : 'var(--mw-text-primary)',
              opacity: isFirst ? 0.45 : 1,
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: isFirst ? 'default' : 'pointer',
            }}
          >
            <ChevronLeft size={14} />
            <span>{tour.back}</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '9px 16px',
              borderRadius: '12px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: nightVision ? '#0B0102' : '#081229',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <span>{isLast ? tour.finish : tour.next}</span>
            {!isLast && <ChevronRight size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
};
