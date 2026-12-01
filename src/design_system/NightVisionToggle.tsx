import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface NightVisionToggleProps {
  compact?: boolean;
}

/**
 * Botón táctil rápido (1 toque con el pulgar) para activar el
 * Modo Visión Nocturna (Filtro Rojo OLED anti-deslumbramiento) en plena caminata.
 */
export const NightVisionToggle: React.FC<NightVisionToggleProps> = ({ compact = false }) => {
  const { t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const toggleNightVision = useVisionModeStore((s) => s.toggleNightVision);

  return (
    <button
      type="button"
      onClick={toggleNightVision}
      aria-pressed={nightVision}
      aria-label={t.settings.redFilterLabel}
      title={t.settings.redFilterLabel}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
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
  );
};
