import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getRouteFlowStrings } from '@/core/i18n/routeFlowStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface CompassCalibrationModalProps {
  open: boolean;
  needsCalibration?: boolean;
  isCalibrated?: boolean;
  onClose: () => void;
}

/**
 * Popup guiado de calibración de brújula (movimiento en figura de 8 / ∞).
 * Muestra el estado de precisión en tiempo real cuando está disponible y aclara
 * que el movimiento funciona en cualquier momento aunque no salte ningún aviso.
 */
export const CompassCalibrationModal: React.FC<CompassCalibrationModalProps> = ({
  open,
  needsCalibration = false,
  isCalibrated = false,
  onClose,
}) => {
  const { lang } = useI18n();
  const routeFlow = getRouteFlowStrings(lang);
  const isRed = useVisionModeStore((s) => s.nightVision);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onAndroidBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mw-android-back', onAndroidBack);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mw-android-back', onAndroidBack);
    };
  }, [open, onClose]);

  if (!open) return null;

  const goldCol = isRed ? '#e0483e' : '#f7d26a';
  const okCol = isRed ? '#f05a50' : '#4ade80';
  const warnCol = isRed ? '#f87171' : '#fbbf24';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={routeFlow.compassCalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 130,
        background: isRed ? 'rgba(0,0,0,0.9)' : 'rgba(3,8,22,0.8)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '356px',
          padding: '18px',
          borderRadius: '18px',
          background: isRed ? '#140305' : '#0f172a',
          border: isRed ? '1.5px solid #e0483e' : '1.5px solid rgba(247,210,106,0.48)',
          boxShadow: isRed ? 'none' : '0 22px 56px rgba(0,0,0,0.72)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          className="mw-display"
          style={{ fontSize: '16px', fontWeight: 800, color: goldCol }}
        >
          ∞ {routeFlow.compassCalTitle}
        </div>

        {(needsCalibration || isCalibrated) && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '10px',
              fontSize: '12px',
              fontWeight: 700,
              color: isCalibrated && !needsCalibration ? okCol : warnCol,
              background:
                isCalibrated && !needsCalibration
                  ? isRed
                    ? 'rgba(224,72,62,0.14)'
                    : 'rgba(34,197,94,0.14)'
                  : isRed
                    ? 'rgba(224,72,62,0.18)'
                    : 'rgba(245,158,11,0.14)',
              border:
                isCalibrated && !needsCalibration
                  ? `1px solid ${isRed ? 'rgba(224,72,62,0.45)' : 'rgba(74,222,128,0.42)'}`
                  : `1px solid ${isRed ? 'rgba(224,72,62,0.45)' : 'rgba(245,158,11,0.38)'}`,
            }}
          >
            {isCalibrated && !needsCalibration ? (
              <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
            ) : (
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            )}
            <span>
              {isCalibrated && !needsCalibration
                ? routeFlow.compassCalStatusOk
                : routeFlow.compassCalStatusLow}
            </span>
          </div>
        )}

        <div style={{ display: 'grid', placeItems: 'center', padding: '6px 0' }}>
          <svg width="160" height="72" viewBox="0 0 130 58" aria-hidden="true">
            <path
              id="mw-cal-fig8"
              d="M32,29 C32,12 52,12 65,29 C78,46 98,46 98,29 C98,12 78,12 65,29 C52,46 32,46 32,29 Z"
              fill="none"
              stroke={goldCol}
              strokeWidth="3"
              strokeDasharray="6 4"
              opacity={0.78}
            />
            <circle r="5" fill={goldCol}>
              <animateMotion
                dur="2.8s"
                repeatCount="indefinite"
                path="M32,29 C32,12 52,12 65,29 C78,46 98,46 98,29 C98,12 78,12 65,29 C52,46 32,46 32,29 Z"
              />
            </circle>
          </svg>
        </div>

        <ol
          style={{
            margin: 0,
            paddingLeft: '18px',
            fontSize: '12.5px',
            lineHeight: 1.45,
            color: isRed ? '#fca5a5' : '#e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          <li>{routeFlow.compassCalStep1}</li>
          <li>{routeFlow.compassCalStep2}</li>
          <li>{routeFlow.compassCalStep3}</li>
        </ol>

        <div
          style={{
            fontSize: '11.5px',
            lineHeight: 1.4,
            color: isRed ? '#fca5a5' : '#cbd5e1',
            background: isRed ? 'rgba(224,72,62,0.1)' : 'rgba(148,163,184,0.1)',
            border: isRed
              ? '1px solid rgba(224,72,62,0.28)'
              : '1px solid rgba(148,163,184,0.24)',
            borderRadius: '10px',
            padding: '7px 10px',
          }}
        >
          {routeFlow.compassCalAlwaysTip}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: '4px',
            padding: '10px',
            borderRadius: '11px',
            border: `1px solid ${goldCol}`,
            background: isRed ? 'rgba(224,72,62,0.18)' : 'rgba(247,210,106,0.16)',
            color: goldCol,
            fontSize: '13px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {routeFlow.compassCalDone}
        </button>
      </div>
    </div>
  );
};
