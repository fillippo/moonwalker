import React from 'react';
import { useI18n } from '@/core/i18n';
import { getRiskGaugeStrings } from '@/core/i18n/riskGaugeStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type { InstantRiskLevel } from '@/core/utils/activityRiskMatrix';

export interface ActivityRiskBarProps {
  readonly percent: number;
  readonly level: InstantRiskLevel;
  readonly height?: number;
  readonly onClick?: () => void;
}

/**
 * Indicador vertical compacto de riesgo físico estimado (0–100 %) ubicado junto al `ScoreRing`.
 * - Separa totalmente el riesgo de la luminosidad astronómica.
 * - Combina altura + color (verde → ámbar → naranja → rojo, o gris/discontinuo en `partial` sin meteo)
 *   + marcas horizontales y etiqueta corta para seguir siendo claro en Modo Rojo OLED.
 */
export const ActivityRiskBar: React.FC<ActivityRiskBarProps> = ({
  percent,
  level,
  height = 84,
  onClick,
}) => {
  const { lang } = useI18n();
  const rg = getRiskGaugeStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const clamped = Math.max(6, Math.min(100, Math.round(percent)));

  const color = nightVision
    ? level === 'critical'
      ? '#FF5C52'
      : level === 'high'
        ? '#E0483E'
        : level === 'partial'
          ? '#B86A65'
          : level === 'caution'
            ? '#C95A52'
            : '#8F3E3B'
    : level === 'critical'
      ? '#EF4444'
      : level === 'high'
        ? '#F97316'
        : level === 'partial'
          ? '#94A3B8'
          : level === 'caution'
            ? '#F59E0B'
            : '#22C55E';

  const trackBorder =
    level === 'partial'
      ? `1px dashed ${color}99`
      : `1px solid ${color}55`;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      aria-label={`${rg.zoomTitle}: ${rg.levelLongLabels[level]} (${clamped}%)`}
      title={`${rg.zoomTitle}: ${rg.levelLongLabels[level]}`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '4px',
        padding: '2px 2px',
        minWidth: '40px',
        border: 'none',
        background: 'transparent',
        color: 'inherit',
        cursor: onClick ? 'pointer' : 'default',
        flexShrink: 0,
      }}
    >
      <span
        className="mw-display"
        style={{
          fontSize: '8.5px',
          fontWeight: 800,
          letterSpacing: '0.06em',
          color: 'var(--mw-text-secondary)',
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {rg.barTitle}
      </span>

      <div
        style={{
          position: 'relative',
          width: '13px',
          height: `${height}px`,
          borderRadius: '9999px',
          border: trackBorder,
          background: nightVision ? 'rgba(0,0,0,0.68)' : 'rgba(8, 18, 41, 0.62)',
          overflow: 'hidden',
        }}
      >
        {/* Marcas horizontales de nivel (25% / 50% / 75%) útiles en Rojo OLED */}
        {[25, 50, 75].map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${tick}%`,
              height: '1px',
              background: 'rgba(255,255,255,0.16)',
              zIndex: 2,
              pointerEvents: 'none',
            }}
          />
        ))}

        {/* Relleno inferior → superior */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: `${clamped}%`,
            borderRadius: '9999px',
            background:
              level === 'partial'
                ? `repeating-linear-gradient(135deg, ${color}88, ${color}88 4px, transparent 4px, transparent 8px)`
                : color,
            boxShadow: nightVision || level === 'partial' ? 'none' : `0 0 8px ${color}66`,
            transition: 'height 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease',
          }}
        />
      </div>

      <span
        className="mw-display mw-tabular"
        style={{
          fontSize: '9px',
          fontWeight: 800,
          color,
          lineHeight: 1.05,
          whiteSpace: 'nowrap',
        }}
      >
        {rg.levelLabels[level]}
      </span>
    </button>
  );
};
