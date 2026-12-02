import React from 'react';
import { Crown } from 'lucide-react';
import { useI18n } from '@/core/i18n';

export interface ProBadgeProps {
  readonly compact?: boolean;
}

/**
 * Etiqueta discreta "PRO" (dorado lunar / rojo en Visión Nocturna OLED).
 */
export const ProBadge: React.FC<ProBadgeProps> = ({ compact = false }) => {
  const { t } = useI18n();
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '3px',
        padding: compact ? '1px 5px' : '2px 7px',
        borderRadius: '9999px',
        background: 'var(--mw-gold-soft)',
        border: '1px solid var(--mw-border-hero)',
        color: 'var(--mw-gold)',
        fontSize: compact ? '9px' : '10px',
        fontWeight: 800,
        letterSpacing: '0.06em',
        lineHeight: 1.3,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      <Crown size={compact ? 9 : 10} />
      {t.pro.badge}
    </span>
  );
};
