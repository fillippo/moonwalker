import React, { useId } from 'react';
import { useI18n } from '@/core/i18n';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface ScoreRingProps {
  /** Puntuación Moon Walking Score 2.0 (0 a 100) o porcentaje de visibilidad / claridad */
  score: number;
  /** Modo de visualización: puntuación nocturna (/100), visibilidad diurna (%), eclipse solar, bajo horizonte (—), solo estrellas (azul) o crepúsculo natural (naranja) */
  mode?: 'night_score' | 'daytime_visibility' | 'solar_eclipse' | 'below_horizon' | 'starlight' | 'twilight_natural';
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
  /** Porcentaje extra de sobreiluminación refleja (ej. nieve +32 %, futuro mar/olas). Arranca donde acaba el arco base y salta al exterior al pasar de 100 %. Tope visual: +40 %. */
  overIlluminationPercent?: number;
  /** Tono visual de la sobreiluminación (genérico para permitir reflejo marino futuro) */
  overIlluminationTone?: 'snow' | 'water' | 'generic';
  /** Micro-etiqueta opcional junto al anillo (ej. "+30% ❄") */
  overIlluminationLabel?: string;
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
  overIlluminationPercent = 0,
  overIlluminationTone = 'snow',
  overIlluminationLabel,
}) => {
  const gradId = useId();
  const { lang, t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const isDaytime = mode === 'daytime_visibility';
  const isSolarEclipse = mode === 'solar_eclipse';
  const isBelowHorizon = mode === 'below_horizon';
  const isStarlight = mode === 'starlight';
  const isTwilightNatural = mode === 'twilight_natural';
  const isPercentMode = isDaytime || isSolarEclipse || isTwilightNatural;

  const baseMeta = getScoreVisualMeta(clamped, nightVision, lang);
  const color = isBelowHorizon
    ? nightVision
      ? '#993434'
      : '#94A3B8'
    : isTwilightNatural
      ? nightVision
        ? '#E0483E'
        : '#FB923C'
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
    : isTwilightNatural
      ? nightVision
        ? '#FF6B61'
        : '#FED7AA'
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
    : isTwilightNatural
      ? nightVision
        ? 'rgba(224, 72, 62, 0.18)'
        : 'rgba(251, 146, 60, 0.22)'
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
  const ringFillPercent = isBelowHorizon ? 0 : clamped;
  const clampedBonus =
    isBelowHorizon || isSolarEclipse || isDaytime
      ? 0
      : Math.max(0, Math.min(40, Math.round(overIlluminationPercent)));
  const hasOverflow = clampedBonus > 0 && ringFillPercent + clampedBonus > 100;
  const outerPad = hasOverflow ? 4.5 : 0;
  const radius = center - strokeWidth - 2 - outerPad;
  const circumference = 2 * Math.PI * radius;
  const progressOffset = circumference * (1 - ringFillPercent / 100);

  // Arco continuo de sobreiluminación: arranca exactamente donde acaba el anillo base
  const inTrackBonusPct = clampedBonus > 0 ? Math.min(clampedBonus, Math.max(0, 100 - ringFillPercent)) : 0;
  const outerBonusPct = clampedBonus > 0 ? Math.max(0, ringFillPercent + clampedBonus - 100) : 0;
  const outerRadius = radius + Math.max(3, strokeWidth * 0.68);
  const outerCirc = 2 * Math.PI * outerRadius;
  const bonusColor = nightVision
    ? '#FF9B95'
    : overIlluminationTone === 'water'
      ? '#67E8F9'
      : overIlluminationTone === 'generic'
        ? '#E2E8F0'
        : '#BAE6FD';
  const bonusCoreColor = nightVision ? '#FFC2BD' : '#F0F9FF';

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
          role="img"
          style={{
            transform: 'rotate(-90deg)',
            filter: nightVision ? 'none' : `drop-shadow(0 0 12px ${glowColor})`,
          }}
          aria-label={
            isDaytime
              ? `${clamped}% ${t.daytime.visibleUnit}`
              : isBelowHorizon
                ? baseMeta.shortLabel
                : `${t.home.scoreBreakdown} ${clamped}/100, ${baseMeta.shortLabel}${
                    clampedBonus > 0 ? `, +${clampedBonus}%` : ''
                  }`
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

          {/* Sobreiluminación en la misma pista (ej. base 50% + 16% nieve = 66%) */}
          {inTrackBonusPct > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={bonusColor}
              strokeWidth={strokeWidth * 0.92}
              strokeLinecap="round"
              strokeDasharray={`${(inTrackBonusPct / 100) * circumference} ${circumference}`}
              strokeDashoffset={-((ringFillPercent / 100) * circumference)}
              style={{
                transition: 'stroke-dasharray 180ms ease, stroke-dashoffset 180ms ease',
              }}
            />
          )}

          {/* Sobre-arco exterior continuo cuando supera 100% (ej. 95% -> 100% -> 125%) */}
          {outerBonusPct > 0 && (
            <circle
              cx={center}
              cy={center}
              r={outerRadius}
              fill="none"
              stroke={bonusCoreColor}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeDasharray={`${(outerBonusPct / 100) * outerCirc} ${outerCirc}`}
              strokeDashoffset={0}
              style={{
                filter: nightVision ? 'none' : `drop-shadow(0 0 4px ${bonusColor})`,
                transition: 'stroke-dasharray 180ms ease',
              }}
            />
          )}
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
              fontSize: isStarlight || isTwilightNatural
                ? `${Math.round(size * 0.24)}px`
                : compact
                  ? `${Math.round(size * 0.30)}px`
                  : `${Math.round(size * 0.28)}px`,
              fontWeight: 700,
              lineHeight: 1,
              color: isStarlight || isTwilightNatural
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
                color: isStarlight || isTwilightNatural ? color : 'var(--mw-text-secondary)',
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
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '4px',
            maxWidth: '100%',
          }}
        >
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
          {clampedBonus > 0 && overIlluminationLabel && (
            <span
              className="mw-tabular"
              style={{
                flexShrink: 0,
                fontSize: '9px',
                fontWeight: 800,
                color: bonusCoreColor,
                background: nightVision ? 'rgba(224,72,62,0.22)' : 'rgba(125,211,252,0.18)',
                border: `1px solid ${bonusColor}66`,
                padding: '2px 5px',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
              }}
            >
              {overIlluminationLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
