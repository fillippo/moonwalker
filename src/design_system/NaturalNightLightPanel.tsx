import React from 'react';
import { Flashlight, Moon, Sparkles } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV19Strings } from '@/core/i18n/v19Strings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  formatNightIlluminance,
  formatOptimalLightPercent,
  type HeadlampSupportLevel,
  type NaturalNightLightBreakdown,
} from '@/core/utils/naturalNightLight';

export interface NaturalNightLightPanelProps {
  readonly light: NaturalNightLightBreakdown;
  readonly moonBelowHorizon: boolean;
}

function getHeadlampColors(
  level: HeadlampSupportLevel,
  nightVision: boolean,
): { bg: string; border: string; text: string } {
  if (nightVision) {
    const isUrgent = level === 'essential_dark' || level === 'mandatory_starlight';
    return {
      bg: isUrgent ? 'rgba(130, 16, 16, 0.34)' : 'rgba(90, 12, 12, 0.24)',
      border: isUrgent ? 'rgba(239, 68, 68, 0.58)' : 'rgba(224, 72, 62, 0.36)',
      text: '#FCA5A5',
    };
  }
  switch (level) {
    case 'essential_dark':
      return {
        bg: 'rgba(239, 68, 68, 0.16)',
        border: 'rgba(248, 113, 113, 0.45)',
        text: '#FCA5A5',
      };
    case 'mandatory_starlight':
      return {
        bg: 'rgba(245, 158, 11, 0.15)',
        border: 'rgba(251, 191, 36, 0.42)',
        text: '#FDE68A',
      };
    case 'recommended_support':
      return {
        bg: 'rgba(56, 189, 248, 0.14)',
        border: 'rgba(125, 211, 252, 0.38)',
        text: '#BAE6FD',
      };
    case 'optional_open_terrain':
      return {
        bg: 'rgba(52, 211, 153, 0.14)',
        border: 'rgba(52, 211, 153, 0.38)',
        text: '#A7F3D0',
      };
    case 'minimal_open_terrain':
      return {
        bg: 'rgba(247, 210, 106, 0.15)',
        border: 'rgba(247, 210, 106, 0.42)',
        text: '#FDE68A',
      };
  }
}

/**
 * Panel compacto de fotometría nocturna natural y apoyo de luz auxiliar (frontal).
 * Se muestra dentro del modal de detalle de Score/Luminosidad (no recarga la pantalla principal).
 */
export const NaturalNightLightPanel: React.FC<NaturalNightLightPanelProps> = ({
  light,
  moonBelowHorizon,
}) => {
  const { lang } = useI18n();
  const v19 = getV19Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const moonBarColor = nightVision ? '#E0483E' : '#F7D26A';
  const starBarColor = nightVision ? '#8A2622' : '#818CF8';
  const twilightBarColor = nightVision ? '#B8332A' : '#FB923C';
  const headlampStyle = getHeadlampColors(light.headlampLevel, nightVision);

  return (
    <div
      style={{
        padding: '13px 13px 11px',
        borderRadius: '16px',
        background: nightVision ? 'rgba(20, 3, 4, 0.94)' : 'rgba(255, 255, 255, 0.04)',
        border: `1px solid ${nightVision ? 'rgba(224, 72, 62, 0.36)' : 'rgba(148, 163, 184, 0.22)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {/* Cabecera + iluminancia total en suelo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: 800,
            color: 'var(--mw-text-primary)',
          }}
        >
          <Sparkles size={14} color={moonBarColor} />
          <span>{v19.nightLightSectionTitle}</span>
        </div>
        <span
          className="mw-tabular"
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            color: moonBarColor,
            background: nightVision ? 'rgba(120, 18, 18, 0.28)' : 'rgba(247, 210, 106, 0.12)',
            border: `1px solid ${nightVision ? 'rgba(224, 72, 62, 0.36)' : 'rgba(247, 210, 106, 0.28)'}`,
            borderRadius: '9999px',
            padding: '2px 8px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {light.isTwilight && light.totalOptimalRefPercent > 100
            ? '>100%'
            : formatOptimalLightPercent(light.totalOptimalRefPercent)}{' '}
          · ~{formatNightIlluminance(light.totalMlx)}
        </span>
      </div>

      {/* Referencia explícita de la escala unificada 100 % = Luna llena óptima */}
      <div style={{ fontSize: '11px', color: 'var(--mw-text-muted)', marginTop: '-5px' }}>
        {v19.nightLightFullMoonScaleNote}
      </div>

      {/* Barra apilada de reparto físico por fuente */}
      <div
        aria-label={v19.nightLightSectionTitle}
        style={{
          height: '9px',
          width: '100%',
          borderRadius: '9999px',
          overflow: 'hidden',
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.08)',
        }}
      >
        {light.moonSharePercent > 0 && (
          <div
            style={{
              width: `${light.moonSharePercent}%`,
              background: moonBarColor,
              transition: 'width 200ms ease',
            }}
          />
        )}
        {light.starlightSharePercent > 0 && (
          <div
            style={{
              width: `${light.starlightSharePercent}%`,
              background: starBarColor,
              transition: 'width 200ms ease',
            }}
          />
        )}
        {light.twilightSharePercent > 0 && (
          <div
            style={{
              width: `${light.twilightSharePercent}%`,
              background: twilightBarColor,
              transition: 'width 200ms ease',
            }}
          />
        )}
      </div>

      {/* Desglose por fuente y efecto meteorológico */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {/* Luna */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12.5px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mw-text-secondary)' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '9999px',
                background: moonBarColor,
                flexShrink: 0,
              }}
            />
            <Moon size={12} color={moonBarColor} />
            <span>{v19.nightLightMoonSource}</span>
          </span>
          <span className="mw-tabular" style={{ fontWeight: 700, color: 'var(--mw-text-primary)', textAlign: 'right' }}>
            {moonBelowHorizon ? '0%' : formatOptimalLightPercent(light.moonOptimalRefPercent)}{' '}
            <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
              ·{' '}
              {moonBelowHorizon
                ? v19.nightLightMoonBelowShort
                : light.isAstroOnly
                  ? formatNightIlluminance(light.moonMlx)
                  : `${formatNightIlluminance(light.moonMlx)} · ${v19.nightLightWeatherPass(light.moonWeatherTransmissionPercent)}`}
            </span>
          </span>
        </div>

        {/* Estrellas y cielo nocturno */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12.5px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mw-text-secondary)' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '9999px',
                background: starBarColor,
                flexShrink: 0,
              }}
            />
            <span>{v19.nightLightStarSource}</span>
          </span>
          <span className="mw-tabular" style={{ fontWeight: 700, color: 'var(--mw-text-primary)', textAlign: 'right' }}>
            +{formatOptimalLightPercent(light.starlightOptimalRefPercent)}{' '}
            <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
              ·{' '}
              {light.isAstroOnly
                ? formatNightIlluminance(light.starlightMlx)
                : `${formatNightIlluminance(light.starlightMlx)} · ${v19.nightLightWeatherPass(light.starlightWeatherTransmissionPercent)}`}
            </span>
          </span>
        </div>

        {/* Crepúsculo astronómico residual (-18°..-12°) solo cuando aporta */}
        {light.twilightSharePercent > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: '12.5px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mw-text-secondary)' }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '9999px',
                  background: twilightBarColor,
                  flexShrink: 0,
                }}
              />
              <span>{v19.nightLightTwilightSource}</span>
            </span>
            <span className="mw-tabular" style={{ fontWeight: 700, color: 'var(--mw-text-primary)', textAlign: 'right' }}>
              {light.isTwilight && light.twilightOptimalRefPercent > 100
                ? '>100%'
                : `+${formatOptimalLightPercent(light.twilightOptimalRefPercent)}`}{' '}
              <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
                · {formatNightIlluminance(light.twilightMlx)}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Brillo percibido (escala logarítmica ojo humano) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '11.5px',
            color: 'var(--mw-text-secondary)',
          }}
        >
          <span>{v19.nightLightPerceivedLabel}</span>
          <strong className="mw-tabular" style={{ color: 'var(--mw-text-primary)' }}>
            {light.perceivedBrightnessPercent}%
          </strong>
        </div>
        <div
          style={{
            height: '5px',
            width: '100%',
            borderRadius: '9999px',
            background: 'rgba(255, 255, 255, 0.08)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.max(3, light.perceivedBrightnessPercent)}%`,
              height: '100%',
              borderRadius: '9999px',
              background: nightVision
                ? 'linear-gradient(90deg, #7F1D1D, #E0483E)'
                : 'linear-gradient(90deg, #6366F1, #38BDF8, #F7D26A)',
            }}
          />
        </div>
      </div>

      {/* Bloque práctico de luz auxiliar / frontal */}
      <div
        style={{
          padding: '9px 10px',
          borderRadius: '12px',
          background: headlampStyle.bg,
          border: `1px solid ${headlampStyle.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--mw-text-secondary)',
            }}
          >
            <Flashlight size={13} color={headlampStyle.text} />
            {v19.nightLightAuxTitle}
          </span>
          <strong style={{ fontSize: '12px', fontWeight: 800, color: headlampStyle.text }}>
            {v19.headlampBadges[light.headlampLevel]}
          </strong>
        </div>
        <div style={{ fontSize: '12px', lineHeight: 1.4, color: 'var(--mw-text-primary)' }}>
          {v19.headlampGuidance[light.headlampLevel]}
        </div>
      </div>

      {/* Nota honesta de alcance (solo luz natural + aviso astro-only si aplica) */}
      <div style={{ fontSize: '10.5px', lineHeight: 1.35, color: 'var(--mw-text-muted)' }}>
        {light.isAstroOnly ? `${v19.nightLightAstroClearNote}. ` : ''}
        {v19.nightLightNoPollutionNote}
      </div>
    </div>
  );
};
