import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface NightVisionToggleProps {
  compact?: boolean;
  /** Callback opcional para que una cabecera con varios botones muestre una única burbuja coordinada */
  onToggleFeedback?: (nextNightVision: boolean) => void;
}

/**
 * Botón táctil rápido (1 toque con el pulgar) para activar el
 * Modo Visión Nocturna (Filtro Rojo OLED anti-deslumbramiento).
 * Libre y sin cortes en plan Básico para proteger la adaptación ocular nocturna en todo momento
 * (el encendido automático al anochecer sigue siendo exclusivo de MoonWalker Pro).
 */
export const NightVisionToggle: React.FC<NightVisionToggleProps> = ({
  compact = false,
  onToggleFeedback,
}) => {
  const { lang, t } = useI18n();
  const s = getSolarSafetyStrings(lang);
  const nightVision = useVisionModeStore((st) => st.nightVision);
  const setNightVision = useVisionModeStore((st) => st.setNightVision);

  const [localToast, setLocalToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const triggerLocalToast = (msg: string) => {
    setLocalToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setLocalToast(null);
      toastTimerRef.current = null;
    }, 2000);
  };

  const handleClick = () => {
    const next = !nightVision;
    setNightVision(next);
    if (onToggleFeedback) onToggleFeedback(next);
    else if (compact) triggerLocalToast(next ? s.toastRedVisionOn : s.toastRedVisionOff);
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={nightVision}
        aria-label={t.settings.redFilterLabel}
        title={t.settings.redFilterLabel}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: compact ? '7px 10px' : '7px 12px',
          minHeight: '36px',
          borderRadius: '9999px',
          border: nightVision
            ? '1px solid rgba(224, 72, 62, 0.55)'
            : '1px solid var(--mw-border)',
          background: nightVision
            ? 'rgba(224, 72, 62, 0.16)'
            : 'rgba(19, 28, 51, 0.72)',
          color: nightVision ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
          fontSize: '12px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'all 180ms ease',
          whiteSpace: 'nowrap',
        }}
      >
        {nightVision ? <EyeOff size={14} /> : <Eye size={14} />}
        {!compact && <span>{nightVision ? t.common.redVisionBtn : t.common.nightModeBtn}</span>}
      </button>
      {localToast && (
        <span
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            zIndex: 48,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            maxWidth: 'calc(100vw - 32px)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            padding: '5px 10px',
            borderRadius: '10px',
            fontSize: '11px',
            fontWeight: 700,
            background: nightVision ? 'rgba(26, 4, 6, 0.96)' : 'rgba(14, 24, 48, 0.96)',
            border: '1px solid var(--mw-border-hero)',
            color: 'var(--mw-gold)',
            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.55)',
            animation: 'mwZoomIn 160ms ease',
          }}
        >
          {localToast}
        </span>
      )}
    </div>
  );
};
