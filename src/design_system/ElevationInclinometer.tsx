import React, { useEffect, useRef } from 'react';
import { AppColors, NightVisionColors } from '@/core/constants/appConstants';
import { useI18n } from '@/core/i18n';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface ElevationInclinometerProps {
  /** Altitud objetivo de la Luna en grados (-90 a +90) */
  targetAltitudeDeg: number;
  /** Elevación actual del borde superior del móvil en grados (0° horizonte a +90° cenit) */
  devicePitchDeg: number | null;
  /** Altura total de la barra vertical en px */
  height?: number;
}

export const ELEVATION_TOLERANCE_DEG = 6;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function triggerLockHaptic(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([10, 35, 16]);
    } catch {
      // Ignorar navegadores sin vibración
    }
  }
}

/**
 * Barra vertical de elevación (inclinómetro astronómico) que aparece junto a la brújula
 * cuando el móvil está orientado al azimut lunar. Compara en tiempo real la inclinación
 * del móvil (barra cian) con la altitud de la Luna (marca dorada), iluminándose en verde
 * esmeralda con aviso háptico cuando ambas coinciden (±6°).
 */
export const ElevationInclinometer: React.FC<ElevationInclinometerProps> = ({
  targetAltitudeDeg,
  devicePitchDeg,
  height = 114,
}) => {
  const { t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const palette = nightVision ? NightVisionColors : AppColors;

  const aboveHorizon = targetAltitudeDeg > 0;
  const clampedTarget = clamp(targetAltitudeDeg, 0, 90);
  const rawPitch = devicePitchDeg ?? 0;
  const currentPitch = clamp(rawPitch, 0, 90);
  const hasPitch = devicePitchDeg !== null;

  // Usar rawPitch real (sin recortar negativos) para que apuntar hacia el suelo (-45°) NUNCA coincida con la Luna
  const pitchDelta = hasPitch ? clampedTarget - rawPitch : 0;
  const isElevationLocked =
    hasPitch && aboveHorizon && Math.abs(pitchDelta) <= ELEVATION_TOLERANCE_DEG;

  // Doble pulsación háptica suave una sola vez al clavar la elevación exacta
  const wasLockedRef = useRef(false);
  useEffect(() => {
    if (isElevationLocked && !wasLockedRef.current) {
      triggerLockHaptic();
    }
    wasLockedRef.current = isElevationLocked;
  }, [isElevationLocked]);

  const svgWidth = 54;
  const tubeX = 24;
  const tubeW = 18;
  const padTop = 8;
  const padBottom = 8;
  const trackH = height - padTop - padBottom;

  const yOfDeg = (deg: number) => padTop + ((90 - clamp(deg, 0, 90)) / 90) * trackH;

  const targetY = yOfDeg(clampedTarget);
  const pitchY = yOfDeg(currentPitch);
  const fillH = Math.max(0, padTop + trackH - pitchY);

  // Zona dulce de ±6° alrededor de la altitud lunar objetivo
  const sweetTop = yOfDeg(clampedTarget + ELEVATION_TOLERANCE_DEG);
  const sweetBottom = yOfDeg(clampedTarget - ELEVATION_TOLERANCE_DEG);
  const sweetH = Math.max(4, sweetBottom - sweetTop);

  const lockedColor = nightVision ? '#F05A50' : AppColors.scoreExcellent;
  const barColor = isElevationLocked
    ? lockedColor
    : nightVision
      ? '#B83939'
      : '#38BDF8';
  const targetColor = isElevationLocked
    ? lockedColor
    : aboveHorizon
      ? palette.accentGold
      : palette.mutedSlate;

  const directionArrow = !hasPitch || !aboveHorizon
    ? null
    : isElevationLocked
      ? '✓'
      : pitchDelta > 0
        ? '▲'
        : '▼';

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '5px',
        userSelect: 'none',
        flexShrink: 0,
        animation: 'mwFadeSlideIn 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <svg
        width={svgWidth}
        height={height}
        viewBox={`0 0 ${svgWidth} ${height}`}
        aria-label={`Inclinómetro de elevación: móvil a ${Math.round(currentPitch)} grados, Luna a ${Math.round(targetAltitudeDeg)} grados`}
      >
        <defs>
          <linearGradient id="mwElevFillGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={barColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={barColor} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Etiquetas de escala 90°, 45°, 0° a la izquierda */}
        {[90, 45, 0].map((deg) => {
          const y = yOfDeg(deg);
          return (
            <g key={deg}>
              <text
                x={tubeX - 4}
                y={y + 3}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="600"
                fill={deg === 0 ? palette.moonSilver : palette.mutedSlate}
              >
                {deg}°
              </text>
              <line
                x1={tubeX - 2}
                y1={y}
                x2={tubeX}
                y2={y}
                stroke={palette.surfaceBorderActive}
                strokeWidth={1}
              />
            </g>
          );
        })}

        {/* Contenedor vertical de cristal */}
        <rect
          x={tubeX}
          y={padTop}
          width={tubeW}
          height={trackH}
          rx={9}
          fill={nightVision ? '#060102' : 'rgba(6, 15, 36, 0.88)'}
          stroke={isElevationLocked ? lockedColor : palette.surfaceBorderActive}
          strokeWidth={isElevationLocked ? 1.8 : 1.1}
        />

        {/* Franja dulce (±6°) alrededor de la altitud objetivo de la Luna */}
        {aboveHorizon && (
          <rect
            x={tubeX + 1.5}
            y={sweetTop}
            width={tubeW - 3}
            height={sweetH}
            rx={3}
            fill={targetColor}
            opacity={isElevationLocked ? 0.28 : 0.16}
          />
        )}

        {/* Barra de relleno de la elevación actual del móvil */}
        {hasPitch && fillH > 0 && (
          <g>
            <rect
              x={tubeX + 2}
              y={pitchY}
              width={tubeW - 4}
              height={Math.max(2, fillH - 1)}
              rx={6}
              fill="url(#mwElevFillGrad)"
            />
            {/* Línea brillante superior de nivel actual del móvil */}
            <line
              x1={tubeX + 2}
              y1={pitchY}
              x2={tubeX + tubeW - 2}
              y2={pitchY}
              stroke={barColor}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Marca objetivo de la altitud lunar (línea dorada + pequeño orbe a la derecha) */}
        <line
          x1={tubeX - 1.5}
          y1={targetY}
          x2={tubeX + tubeW + 3}
          y2={targetY}
          stroke={targetColor}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <circle
          cx={tubeX + tubeW + 6.5}
          cy={targetY}
          r={3.5}
          fill={targetColor}
          stroke={palette.midnightBlue}
          strokeWidth={1.1}
        />

        {/* Indicador sutil de dirección (subir / bajar / bloqueado) arriba del tubo */}
        {directionArrow && (
          <text
            x={tubeX + tubeW / 2}
            y={padTop - 1.5}
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="800"
            fill={isElevationLocked ? lockedColor : targetColor}
          >
            {directionArrow}
          </text>
        )}
      </svg>

      {/* Lectura compacta inferior alineada con la leyenda de la brújula */}
      <div
        className="mw-tabular"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '2px',
          lineHeight: 1.2,
        }}
      >
        <span style={{ fontSize: '10.5px', fontWeight: 700, color: targetColor }}>
          {t.common.altShort}: {aboveHorizon ? `+${Math.round(clampedTarget)}°` : `${Math.round(targetAltitudeDeg)}°`}
        </span>
        <span style={{ fontSize: '10.5px', fontWeight: 600, color: barColor }}>
          {hasPitch
            ? `${t.common.phoneWord}: ${rawPitch >= 0 ? '+' : ''}${Math.round(rawPitch)}°`
            : `${t.common.phoneWord}: --`}
        </span>
      </div>
    </div>
  );
};
