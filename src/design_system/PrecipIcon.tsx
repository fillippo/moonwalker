import React from 'react';
import type { PrecipitationType } from '@/domain/models';

export interface PrecipIconProps {
  readonly type: PrecipitationType | 'storm';
  readonly size?: number;
  readonly nightVision?: boolean;
}

/**
 * Icono meteorológico personalizado de aguanieve (mitad superior copo de nieve blanco,
 * mitad inferior gota de agua azul) y variantes coherentes para nieve, lluvia y lluvia helada.
 * En modo Visión Nocturna OLED adapta toda la paleta a rojos suaves sin luz azul.
 */
export const SleetIcon: React.FC<{ size?: number; nightVision?: boolean }> = ({
  size = 13,
  nightVision = false,
}) => {
  const snowStroke = nightVision ? '#FCA5A5' : '#F8FAFC';
  const snowGlow = nightVision ? 'rgba(248, 113, 113, 0.35)' : 'rgba(224, 242, 254, 0.45)';
  const dropTop = nightVision ? '#E0483E' : '#38BDF8';
  const dropBottom = nightVision ? '#991B1B' : '#0284C7';
  const dropGlint = nightVision ? '#FECACA' : '#E0F2FE';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0, verticalAlign: '-0.12em' }}
    >
      {/* Mitad superior: cristal de nieve blanco (brazos superiores y laterales) */}
      <g stroke={snowStroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {/* Eje vertical superior */}
        <line x1="12" y1="2.2" x2="12" y2="11.2" />
        {/* Ramitas superiores */}
        <polyline points="9.7,4.8 12,6.8 14.3,4.8" />
        {/* Brazos diagonales superiores */}
        <line x1="12" y1="10.2" x2="5.4" y2="6.4" />
        <line x1="12" y1="10.2" x2="18.6" y2="6.4" />
        {/* Horquillas laterales */}
        <polyline points="6.1,9.0 7.9,7.8 7.5,5.6" />
        <polyline points="17.9,9.0 16.1,7.8 16.5,5.6" />
        {/* Brazos horizontales medios (transición nieve -> agua) */}
        <line x1="4.4" y1="11.2" x2="19.6" y2="11.2" strokeOpacity="0.88" />
      </g>
      <circle cx="12" cy="10.2" r="2.1" fill={snowGlow} />

      {/* Mitad inferior: gota de agua azul fundiéndose desde el cristal */}
      <path
        d="M12 10.6 C14.6 13.6 17.2 15.8 17.2 18.1 C17.2 20.6 14.9 22.3 12 22.3 C9.1 22.3 6.8 20.6 6.8 18.1 C6.8 15.8 9.4 13.6 12 10.6 Z"
        fill={`url(#mw-sleet-drop-${nightVision ? 'nv' : 'std'})`}
        stroke={nightVision ? '#FCA5A5' : '#BAE6FD'}
        strokeWidth="0.9"
        strokeOpacity="0.72"
      />
      {/* Destello especular limpio en la gota */}
      <path
        d="M10.1 17.8 C10.1 19.2 10.9 20.1 11.9 20.3"
        stroke={dropGlint}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <defs>
        <linearGradient
          id={`mw-sleet-drop-${nightVision ? 'nv' : 'std'}`}
          x1="12"
          y1="10.6"
          x2="12"
          y2="22.3"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={dropTop} />
          <stop offset="100%" stopColor={dropBottom} />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const PrecipIcon: React.FC<PrecipIconProps> = ({
  type,
  size = 13,
  nightVision = false,
}) => {
  if (type === 'sleet') {
    return <SleetIcon size={size} nightVision={nightVision} />;
  }

  if (type === 'snow') {
    const stroke = nightVision ? '#FCA5A5' : '#F1F5F9';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ display: 'inline-block', flexShrink: 0, verticalAlign: '-0.12em' }}
      >
        <g stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="2.5" x2="12" y2="21.5" />
          <line x1="3.8" y1="7.2" x2="20.2" y2="16.8" />
          <line x1="20.2" y1="7.2" x2="3.8" y2="16.8" />
          <polyline points="9.6,5.0 12,7.0 14.4,5.0" />
          <polyline points="9.6,19.0 12,17.0 14.4,19.0" />
          <polyline points="5.2,10.2 7.6,9.4 7.0,7.0" />
          <polyline points="18.8,13.8 16.4,14.6 17.0,17.0" />
          <polyline points="18.8,10.2 16.4,9.4 17.0,7.0" />
          <polyline points="5.2,13.8 7.6,14.6 7.0,17.0" />
        </g>
      </svg>
    );
  }

  if (type === 'freezing_rain') {
    const iceFill = nightVision ? '#DC2626' : '#67E8F9';
    const iceStroke = nightVision ? '#FCA5A5' : '#E0F2FE';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ display: 'inline-block', flexShrink: 0, verticalAlign: '-0.12em' }}
      >
        <path
          d="M12 2.8 C15.2 7.2 18.2 10.6 18.2 14.3 C18.2 18.1 15.4 21.0 12 21.0 C8.6 21.0 5.8 18.1 5.8 14.3 C5.8 10.6 8.8 7.2 12 2.8 Z"
          fill={iceFill}
          fillOpacity="0.88"
          stroke={iceStroke}
          strokeWidth="1.4"
        />
        {/* Estrella de hielo interna indicando congelación al contacto */}
        <g stroke={nightVision ? '#FEE2E2' : '#0C4A6E'} strokeWidth="1.6" strokeLinecap="round">
          <line x1="12" y1="11.2" x2="12" y2="17.8" />
          <line x1="9.2" y1="12.9" x2="14.8" y2="16.1" />
          <line x1="14.8" y1="12.9" x2="9.2" y2="16.1" />
        </g>
      </svg>
    );
  }

  if (type === 'storm') {
    const bolt = nightVision ? '#F87171' : '#FBBF24';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{ display: 'inline-block', flexShrink: 0, verticalAlign: '-0.12em' }}
      >
        <polygon
          points="13.5,2.5 5.5,13.5 11.4,13.5 10.2,21.5 18.5,10.5 12.6,10.5"
          fill={bolt}
          stroke={nightVision ? '#FCA5A5' : '#FEF3C7'}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Lluvia líquida estándar (gota azul limpia)
  const rainFill = nightVision ? '#DC2626' : '#38BDF8';
  const rainStroke = nightVision ? '#FCA5A5' : '#BAE6FD';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0, verticalAlign: '-0.12em' }}
    >
      <path
        d="M12 3.0 C15.2 7.5 18.0 11.0 18.0 14.5 C18.0 18.1 15.3 21.0 12 21.0 C8.7 21.0 6.0 18.1 6.0 14.5 C6.0 11.0 8.8 7.5 12 3.0 Z"
        fill={rainFill}
        stroke={rainStroke}
        strokeWidth="1.2"
      />
      <path
        d="M9.7 14.5 C9.7 16.4 10.6 17.7 12.0 18.0"
        stroke={nightVision ? '#FECACA' : '#E0F2FE'}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
};
