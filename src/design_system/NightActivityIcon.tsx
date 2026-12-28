import React from 'react';
import { Footprints } from 'lucide-react';
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';

export interface NightActivityIconProps {
  readonly activity: NightActivityId;
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
  readonly style?: React.CSSProperties;
}

/**
 * Iconografía monocroma unificada (`currentColor`) para las actividades nocturnas de MoonWalker.
 * Mantiene el mismo trazo que `lucide-react` para verse nítida tanto en modo nocturno azul como
 * en Rojo OLED. Preparada para añadir futuras actividades (BTT, kayak, astrofoto, vivac…).
 */
export const NightActivityIcon: React.FC<NightActivityIconProps> = ({
  activity,
  size = 20,
  color = 'currentColor',
  strokeWidth = 1.9,
  style,
}) => {
  if (activity === 'marine_night') {
    // Olas + casco/vela estilizada (náutica, vela y kayak nocturno)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={style}
      >
        <path d="M12 4v11" />
        <path d="M12 4.5l6.2 8.5H12" />
        <path d="M5 15h14l-2 3.2H7L5 15z" />
        <path d="M3 20.8c1.5-1.1 3-1.1 4.5 0s3 1.1 4.5 0 3-1.1 4.5 0 3 1.1 4.5 0" strokeOpacity="0.6" />
      </svg>
    );
  }

  if (activity === 'ski_touring') {
    // Esquís cruzados con punta curva + línea de bastón (esquí de travesía y raquetas)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={style}
      >
        {/* Esquí 1 diagonal */}
        <path d="M5 19.5L17.8 4.8c.5-.6 1.5-.6 2-.1" />
        {/* Esquí 2 diagonal */}
        <path d="M19 19.5L6.2 4.8c-.5-.6-1.5-.6-2-.1" />
        {/* Detalle nieve/pendiente inferior */}
        <path d="M4.5 21h15" strokeOpacity="0.45" />
      </svg>
    );
  }

  if (activity === 'trail_running') {
    // Corredor en zancada dinámica (trail running nocturno)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={style}
      >
        <circle cx="15.5" cy="4.5" r="2" />
        <path d="M9.5 10.5l3.2-2.2 3.3 2.5 2.5-.8" />
        <path d="M12.7 8.3l-1.5 5.4 3.6 2.1-.6 4.7" />
        <path d="M11.2 13.7l-3.4 2.8-2.6-1" />
        <path d="M3.5 20.5h3.5" strokeOpacity="0.55" />
      </svg>
    );
  }

  if (activity === 'mushing_snow') {
    // Trineo de perros: patín curvado + cesta + manillar trasero + tirante frontal
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={style}
      >
        <path d="M3 18.5h15.2c1.9 0 3.3-1.1 3.3-2.9 0-1-.6-1.9-1.6-2.1" />
        <path d="M6.5 18.5v-4.2M13.5 18.5v-4.2M17.2 18.5l.8-4.2" />
        <path d="M4.2 8.2h2.2l1 6.1h10.8" />
        <path d="M6.6 10.6h9.6l1.8 3.7" />
        <path d="M18.2 12.6L22 10.8" />
      </svg>
    );
  }

  if (activity === 'stars_aurora') {
    // Arco de aurora boreal con 2 ondas suaves y 2 estrellas de 4 puntas (distinto de Sparkles)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={style}
      >
        <path d="M3 19.5c3.5-1.6 6.8-1.6 9.8 0 2.6-1.3 5.4-1.3 8.2 0" />
        <path d="M3.5 14.5c2.2-5 5.4-6.2 8.4-3.8 2.8 2.2 5.9 1.6 8.6-3.2" />
        <path d="M6.5 11.2c1.6-2.6 3.7-3.2 5.9-1.6 1.9 1.4 3.9 1 5.8-1.5" strokeOpacity="0.65" />
        <circle cx="6" cy="5.5" r="0.9" fill={color} stroke="none" />
        <path d="M14.5 3.2v2.6M13.2 4.5h2.6" />
      </svg>
    );
  }

  // 'hiking' (actividad por defecto al instalar)
  return (
    <Footprints
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      style={style}
    />
  );
};
