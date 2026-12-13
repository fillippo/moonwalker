import React, { useId } from 'react';
import { useI18n } from '@/core/i18n';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface ScoreRingProps {
  /** Puntuación Moon Walking Score 2.0 (0 a 100) o porcentaje de visibilidad / claridad */
  score: number;
  /** Modo de visualización: puntuación nocturna (/100), visibilidad diurna (%), eclipse solar, bajo horizonte (—) o solo estrellas (azul) */
  mode?: 'night_score' | 'daytime_visibility' | 'solar_eclipse' | 'below_horizon' | 'starlight';
  /** Texto central personalizado opcional (ej. "0.4%" en modo estrellas o "—") */
  customValue?: string;
  /** Unidad personalizada opcional debajo del número (ej. "ocultación" o "★ estrellas") */
  unitLabel?: string;
  /** Etiqueta personalizada opcional en la píldora inferior */
  customLabel?: string;
  /** Tamaño exterior en px */
  size?: number;
  /** Grosor del anillo en px */
  strokeWidth?: number;
  /** Muestra etiqueta semántica debajo del número */
  showLabel?: boolean;
  /** Etiqueta compacta opcional */
  compact?: boolean;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
  score,
  mode = 'night_score',
  customValue,
  customLabel,
  unitLabel,
  size = 128,
  strokeWidth = 10,
  showLabel = true,
  compact = false,
}) => {
  const gradId = useId();
  const { lang, t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const isDaytime = mode === 'daytime_visibility';
  const isSolarEclipse = mode === 'solar_eclipse';
  const isBelowHorizon = mode === 'below_horizon';
  const isStarlight = mode === 'starlight';
  const isPercentMode = isDaytime || isSolarEclipse;

  const baseMeta = getScoreVisualMeta(clamped, nightVision, lang);
  const color = isBelowHorizon
    ? nightVision
      ? '#993434'
      : '#94A3B8'
    : isStarlight
      ? nightVision
        ? '#C43B35'
        : '#38BDF8'
      : isSolarEclipse
        ? nightVision
          ? '#E0483E'
          : '#FBBF24'
        : isDaytime
          ? nightVision
            ? '#C43B35'
            : clamped >= 40
              ? '#38BDF8'
              : '#94A3B8'
          : baseMeta.color;
  const accentColor = isBelowHorizon
    ? nightVision
      ? '#7A2525'
      : '#64748B'
    : isStarlight
      ? nightVision
        ? '#DF4840'
        : '#BAE6FD'
      : isSolarEclipse
        ? nightVision
          ? '#FF6B61'
          : '#FEF08A'
        : isDaytime
          ? nightVision
            ? '#DF4840'
            : '#DDE5F2'
          : baseMeta.accentColor;
  const glowColor = isBelowHorizon
    ? nightVision
      ? 'rgba(153, 52, 52, 0.12)'
      : 'rgba(148, 163, 184, 0.14)'
    : isStarlight
      ? nightVision
        ? 'rgba(196, 59, 53, 0.16)'
        : 'rgba(56, 189, 248, 0.22)'
      : isSolarEclipse
        ? nightVision
          ? 'rgba(224, 72, 62, 0.18)'
          : 'rgba(251, 191, 36, 0.24)'
        : isDaytime
          ? nightVision
            ? 'rgba(196, 59, 53, 0.14)'
            : 'rgba(56, 189, 248, 0.20)'
          : baseMeta.glowColor;
  const pillLabel = customLabel ?? (isDaytime ? t.daytime.daytimePill : baseMeta.label);

  const center = size / 2;
  const radius = center - strokeWidth - 2;
  const circumference = 2 * Math.PI * radius;
  const ringFillPercent = isBelowHorizon ? 0 : clamped;
  const progressOffset = circumference * (1 - ringFillPercent / 100);

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: compact ? '4px' : '7px',
        userSelect: 'none',
        maxWidth: '100%',
      }}
    >
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{
            transform: 'rotate(-90deg)',
            filter: nightVision ? 'none' : `drop-shadow(0 0 12px ${glowColor})`,
          }}
          aria-label={
            isDaytime
              ? `${clamped}% ${t.daytime.visibleUnit}`
              : `${t.home.scoreBreakdown} ${clamped}/100, ${baseMeta.shortLabel}`
          }
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={accentColor} />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>

          {/* Pista de fondo */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill={nightVision ? 'rgba(0, 0, 0, 0.7)' : 'rgba(8, 18, 41, 0.55)'}
            stroke={nightVision ? 'rgba(153, 52, 52, 0.24)' : 'rgba(221, 229, 242, 0.1)'}
            strokeWidth={strokeWidth}
          />

          {/* Progreso animado */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={progressOffset}
            style={{
              transition: 'stroke-dashoffset 140ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>

        {/* Valor numérico central */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            className="mw-display mw-tabular"
            style={{
              fontSize: isStarlight
                ? `${Math.round(size * 0.24)}px`
                : compact
                  ? `${Math.round(size * 0.30)}px`
                  : `${Math.round(size * 0.28)}px`,
              fontWeight: 700,
              lineHeight: 1,
              color: isStarlight
                ? color
                : isBelowHorizon
                  ? 'var(--mw-text-secondary)'
                  : 'var(--mw-text-primary)',
            }}
          >
            {customValue ?? (isBelowHorizon ? '—' : isPercentMode ? `${clamped}%` : clamped)}
          </span>
          {!isBelowHorizon && (
            <span
              className="mw-tabular"
              style={{
                fontSize: compact ? '9.5px' : '10.5px',
                fontWeight: 500,
                color: isStarlight ? color : 'var(--mw-text-secondary)',
                marginTop: '3px',
                letterSpacing: '0.04em',
              }}
            >
              {unitLabel ?? (isDaytime ? t.daytime.visibleUnit : '/ 100')}
            </span>
          )}
        </div>
      </div>

      {showLabel && (
        <span
          className="mw-display"
          style={{
            fontSize: compact ? '9.5px' : '10px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            color,
            background: glowColor,
            border: `1px solid ${color}44`,
            padding: compact ? '3px 8px' : '4px 9px',
            borderRadius: '9999px',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'inline-block',
          }}
        >
          {pillLabel}
        </span>
      )}
    </div>
  );
};
