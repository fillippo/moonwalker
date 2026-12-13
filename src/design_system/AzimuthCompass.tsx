import React, { useEffect, useRef } from 'react';
import { AppColors, NightVisionColors } from '@/core/constants/appConstants';
import { useI18n } from '@/core/i18n';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { triggerSubtleHaptic } from '@/core/utils/formatters';
import { azimuthToCardinal, normalizeDegrees } from '@/core/utils/timeUtils';
import { computeSignedAngleDelta } from '@/core/utils/useDeviceCompass';

export interface AzimuthCompassProps {
  /** Azimut actual de la luna en grados (0°=N, 90°=E, 180°=S, 270°=O) */
  azimuthDeg: number;
  /** Altitud actual en grados (atenúa ligeramente el puntero lunar si <= 0°) */
  altitudeDeg: number;
  /** Rumbo real al que apunta la parte superior del móvil (0°=N), o null si modo Norte fijo */
  deviceHeadingDeg?: number | null;
  /** Azimut de salida lunar opcional (marca en el dial) */
  moonriseAzimuthDeg?: number | null;
  /** Azimut de puesta lunar opcional (marca en el dial) */
  moonsetAzimuthDeg?: number | null;
  /** Tamaño en px */
  size?: number;
  /** Muestra la leyenda inferior bajo la esfera (por defecto true; false si ya se lista junto al dial) */
  showCaption?: boolean;
}

const ALIGNMENT_TOLERANCE_DEG = 10;

/**
 * Brújula de Azimut Lunar en tiempo real (60fps) con alto contraste entre
 * la orientación real del móvil (mira fija superior en cian) y la posición de la Luna
 * en la hora seleccionada (aguja + orbe dorado), unidas por un arco de desviación que se
 * cierra en verde esmeralda al coincidir (±10°).
 */
export const AzimuthCompass: React.FC<AzimuthCompassProps> = ({
  azimuthDeg,
  altitudeDeg,
  deviceHeadingDeg = null,
  moonriseAzimuthDeg = null,
  moonsetAzimuthDeg = null,
  size = 118,
  showCaption = true,
}) => {
  const { lang, t } = useI18n();
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const palette = nightVision ? NightVisionColors : AppColors;

  const normAz = normalizeDegrees(azimuthDeg);
  const aboveHorizon = altitudeDeg > 0;
  const hasLiveHeading = typeof deviceHeadingDeg === 'number' && !Number.isNaN(deviceHeadingDeg);
  const normDevice = hasLiveHeading ? normalizeDegrees(deviceHeadingDeg) : 0;

  const signedDelta = hasLiveHeading ? computeSignedAngleDelta(normDevice, normAz) : null;
  const isAligned = signedDelta !== null && Math.abs(signedDelta) <= ALIGNMENT_TOLERANCE_DEG;

  // Vibración háptica suave una sola vez al entrar en alineación con la Luna
  const wasAlignedRef = useRef(false);
  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      triggerSubtleHaptic();
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 7;
  const pointerR = outerR - 15;

  const polar = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const tip = polar(normAz, pointerR);
  const riseDot = moonriseAzimuthDeg !== null ? polar(moonriseAzimuthDeg, outerR - 2) : null;
  const setDot = moonsetAzimuthDeg !== null ? polar(moonsetAzimuthDeg, outerR - 2) : null;

  const alignedColor = nightVision ? '#F05A50' : AppColors.scoreExcellent;
  const phoneColor = isAligned ? alignedColor : nightVision ? '#B83939' : '#38BDF8';
  const moonColor = isAligned
    ? alignedColor
    : aboveHorizon
      ? palette.accentGold
      : palette.mutedSlate;

  const dialRotationDeg = hasLiveHeading ? -normDevice : 0;

  // Cono de visión fijo arriba (±10°) cuando el magnetómetro está activo
  const coneLeft = polar(-ALIGNMENT_TOLERANCE_DEG, outerR - 2);
  const coneRight = polar(ALIGNMENT_TOLERANCE_DEG, outerR - 2);
  const conePath = `M ${cx} ${cy} L ${coneLeft.x} ${coneLeft.y} A ${outerR - 2} ${outerR - 2} 0 0 1 ${coneRight.x} ${coneRight.y} Z`;

  // Arco perimetral de diferencia angular entre la mira del móvil (0° arriba) y el rumbo relativo de la Luna
  let deltaArcPath: string | null = null;
  if (hasLiveHeading && signedDelta !== null && Math.abs(signedDelta) > 2) {
    const arcR = outerR;
    const startPt = polar(0, arcR);
    const endPt = polar(signedDelta, arcR);
    const sweepFlag = signedDelta > 0 ? 1 : 0;
    const largeArcFlag = Math.abs(signedDelta) > 180 ? 1 : 0;
    deltaArcPath = `M ${startPt.x} ${startPt.y} A ${arcR} ${arcR} 0 ${largeArcFlag} ${sweepFlag} ${endPt.x} ${endPt.y}`;
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '5px',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-label={
          hasLiveHeading
            ? `Brújula en vivo: luna en ${Math.round(normAz)} grados ${azimuthToCardinal(normAz)}, móvil apuntando a ${Math.round(normDevice)} grados`
            : `Brújula lunar: ${Math.round(normAz)} grados ${azimuthToCardinal(normAz)}`
        }
      >
        {/* Fondo del dial */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR}
          fill={nightVision ? '#050101' : 'rgba(6, 15, 36, 0.86)'}
          stroke={isAligned ? alignedColor : palette.surfaceBorderActive}
          strokeWidth={isAligned ? 2.4 : 1.3}
        />

        {/* Anillo interior de referencia */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR * 0.54}
          fill="none"
          stroke={palette.surfaceBorder}
          strokeWidth={0.9}
          strokeDasharray="2 3"
        />

        {/* Cono de orientación fija del móvil arriba (12h) */}
        {hasLiveHeading && (
          <path
            d={conePath}
            fill={phoneColor}
            opacity={isAligned ? 0.28 : 0.16}
          />
        )}

        {/* Grupo rotatorio: marcas de grados, N/E/S/O, salida/puesta y vector lunar */}
        <g transform={`rotate(${dialRotationDeg} ${cx} ${cy})`}>
          {/* Marcas de dial cada 30° para notar de inmediato el giro al mover el móvil */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const deg = idx * 30;
            const isCardinal = deg % 90 === 0;
            const p1 = polar(deg, outerR - (isCardinal ? 5 : 3));
            const p2 = polar(deg, outerR - 0.8);
            return (
              <line
                key={deg}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isCardinal ? palette.moonSilver : palette.surfaceBorderActive}
                strokeWidth={isCardinal ? 1.4 : 0.9}
                opacity={isCardinal ? 0.65 : 0.7}
              />
            );
          })}

          {/* Puntos cardinales N / E / S / O (localizados) */}
          {(
            [
              { key: 'N', label: t.cardinals8[0], x: cx, y: 19, color: palette.accentGold, weight: '800' },
              { key: 'E', label: t.cardinals8[2], x: size - 16, y: cy + 3.5, color: palette.cloudGray, weight: '600' },
              { key: 'S', label: t.cardinals8[4], x: cx, y: size - 12, color: palette.cloudGray, weight: '600' },
              { key: 'W', label: t.cardinals8[6], x: 16, y: cy + 3.5, color: palette.cloudGray, weight: '600' },
            ] as const
          ).map((pt) => (
            <text
              key={pt.key}
              x={pt.x}
              y={pt.y}
              textAnchor="middle"
              fontSize={pt.key === 'N' ? '10.5' : '9'}
              fontWeight={pt.weight}
              fill={pt.color}
              transform={
                hasLiveHeading ? `rotate(${-dialRotationDeg} ${pt.x} ${pt.y - 3})` : undefined
              }
            >
              {pt.label}
            </text>
          ))}

          {/* Marcas de salida y puesta sobre el horizonte */}
          {riseDot && (
            <circle cx={riseDot.x} cy={riseDot.y} r={2.6} fill={palette.accentGold} opacity={0.85} />
          )}
          {setDot && (
            <circle cx={setDot.x} cy={setDot.y} r={2.6} fill={palette.cloudGray} opacity={0.75} />
          )}

          {/* Vector dorado de dirección de LA LUNA */}
          <line
            x1={cx}
            y1={cy}
            x2={tip.x}
            y2={tip.y}
            stroke={moonColor}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeDasharray={aboveHorizon ? undefined : '3 3'}
          />

          {/* Halo + orbe lunar en el extremo del vector */}
          {aboveHorizon && !nightVision && (
            <circle cx={tip.x} cy={tip.y} r={7.5} fill={moonColor} opacity={0.22} />
          )}
          <circle
            cx={tip.x}
            cy={tip.y}
            r={4.8}
            fill={moonColor}
            stroke={palette.midnightBlue}
            strokeWidth={1.4}
          />
        </g>

        {/* Arco perimetral que une TU MÓVIL (arriba) con LA LUNA -> se encoge al girar hasta cerrarse */}
        {deltaArcPath && (
          <path
            d={deltaArcPath}
            fill="none"
            stroke={isAligned ? alignedColor : phoneColor}
            strokeWidth={3.2}
            strokeLinecap="round"
            opacity={isAligned ? 0.95 : 0.8}
          />
        )}

        {/* Mira fija superior: flecha de dirección física de TU MÓVIL */}
        {hasLiveHeading && (
          <g>
            <line
              x1={cx}
              y1={cy - outerR - 1}
              x2={cx}
              y2={cy - outerR + 11}
              stroke={phoneColor}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <polygon
              points={`${cx},1 ${cx - 5.5},8.5 ${cx + 5.5},8.5`}
              fill={phoneColor}
            />
          </g>
        )}

        {/* Pivote central */}
        <circle cx={cx} cy={cy} r={3} fill={palette.moonSilver} />
      </svg>

      {/* Leyenda clara de contraste: Luna vs Tu móvil (solo si no se muestra ya al lado) */}
      {showCaption && (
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
        <span style={{ fontSize: '11px', fontWeight: 700, color: moonColor }}>
          {t.common.moonWord}: {Math.round(normAz)}° {azimuthToCardinal(normAz, 8, lang)}
        </span>
        {hasLiveHeading && (
          <span style={{ fontSize: '10.5px', fontWeight: 600, color: phoneColor }}>
            {t.common.phoneWord}: {Math.round(normDevice)}° {azimuthToCardinal(normDevice, 8, lang)}
          </span>
        )}
      </div>
      )}
    </div>
  );
};
