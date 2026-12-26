import React, { useEffect, useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export const SAFETY_DISCLAIMER_VERSION = '2026-12-v2';

export interface SafetyDisclaimerModalProps {
  readonly open: boolean;
  /** 'gate' exige confirmación explícita con casilla (primera vez); 'info' es consulta libre desde Ajustes */
  readonly mode: 'gate' | 'info';
  readonly onAccept?: () => void;
  readonly onClose?: () => void;
}

/**
 * Aviso legal y de seguridad en montaña nocturna (multiidioma, 100 % compatible con Modo Rojo OLED).
 * Deja constancia explícita de que la app es orientativa y de que el usuario debe conocer el terreno,
 * valorar peligros con poca visibilidad (barrancos, pendientes, hielo) y llevar siempre frontal.
 */
export const SafetyDisclaimerModal: React.FC<SafetyDisclaimerModalProps> = ({
  open,
  mode,
  onAccept,
  onClose,
}) => {
  const { lang } = useI18n();
  const solarSafety = getSolarSafetyStrings(lang);
  const riskStrings = getRiskMatrixStrings(lang);
  const v18 = getV18Strings(lang);
  const v21 = getV21Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) return;
    setChecked(false);
    if (mode !== 'info' || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, mode, onClose]);

  if (!open) return null;

  const isGate = mode === 'gate';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={v18.safetyGateTitle}
      onClick={() => {
        if (!isGate && onClose) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 14px',
        background: nightVision ? 'rgba(0, 0, 0, 0.94)' : 'rgba(3, 8, 22, 0.88)',
        backdropFilter: 'blur(9px)',
        WebkitBackdropFilter: 'blur(9px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          maxHeight: '86vh',
          borderRadius: '22px',
          padding: '18px 16px 16px',
          background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.78)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: '11px',
                background: nightVision ? 'rgba(224, 72, 62, 0.22)' : 'rgba(247, 210, 106, 0.16)',
                border: '1px solid var(--mw-border-hero)',
                color: 'var(--mw-gold)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldAlert size={18} />
            </span>
            <h2 className="mw-display" style={{ margin: 0, fontSize: '16.5px', fontWeight: 800, lineHeight: 1.25 }}>
              {v18.safetyGateTitle}
            </h2>
          </div>

          {!isGate && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={v18.safetyCloseBtn}
              style={{
                width: 32,
                height: 32,
                borderRadius: '9999px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-secondary)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.45, color: 'var(--mw-text-secondary)' }}>
          {v18.safetyGateSubtitle}
        </p>

        <div
          style={{
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            paddingRight: '2px',
          }}
        >
          {v18.safetyBullets.map((bullet, idx) => (
            <div
              key={idx}
              style={{
                padding: '9px 11px',
                borderRadius: '12px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
                fontSize: '12.5px',
                lineHeight: 1.45,
                color: 'var(--mw-text-primary)',
              }}
            >
              {bullet}
            </div>
          ))}
          <div
            style={{
              padding: '9px 11px',
              borderRadius: '12px',
              background: nightVision ? 'rgba(136, 18, 18, 0.28)' : 'rgba(217, 119, 6, 0.12)',
              border: nightVision
                ? '1px solid rgba(239, 68, 68, 0.42)'
                : '1px solid rgba(251, 191, 36, 0.36)',
              fontSize: '12px',
              lineHeight: 1.45,
              color: 'var(--mw-text-primary)',
            }}
          >
            {solarSafety.safetySolarBullet}
          </div>
          <div
            style={{
              padding: '9px 11px',
              borderRadius: '12px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border)',
              fontSize: '12px',
              lineHeight: 1.45,
              color: 'var(--mw-text-secondary)',
            }}
          >
            {v21.safetyExtraActivityNote}
          </div>
          <div
            style={{
              padding: '9px 11px',
              borderRadius: '12px',
              background: nightVision ? 'rgba(224, 72, 62, 0.14)' : 'rgba(247, 210, 106, 0.10)',
              border: '1px solid var(--mw-border-hero)',
              fontSize: '12px',
              lineHeight: 1.45,
              color: 'var(--mw-text-primary)',
            }}
          >
            {riskStrings.safetyGateRiskBullet}
          </div>
          <div
            style={{
              padding: '9px 11px',
              borderRadius: '12px',
              background: nightVision ? 'rgba(224, 72, 62, 0.10)' : 'rgba(56, 189, 248, 0.10)',
              border: nightVision
                ? '1px solid rgba(224, 72, 62, 0.32)'
                : '1px solid rgba(56, 189, 248, 0.30)',
              fontSize: '12px',
              fontWeight: 600,
              lineHeight: 1.45,
              color: nightVision ? 'var(--mw-gold)' : '#BAE6FD',
            }}
          >
            {solarSafety.safetyReadDocsHint}
          </div>
        </div>

        {isGate ? (
          <>
            <button
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => setChecked((v) => !v)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '10px 11px',
                borderRadius: '12px',
                border: checked ? '1.5px solid var(--mw-gold)' : '1px solid var(--mw-border)',
                background: checked ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                fontSize: '12.5px',
                fontWeight: 600,
                lineHeight: 1.4,
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  marginTop: '1px',
                  borderRadius: '6px',
                  border: checked ? '1px solid var(--mw-gold)' : '1.5px solid var(--mw-text-secondary)',
                  background: checked ? 'var(--mw-gold)' : 'transparent',
                  color: nightVision ? '#0B0102' : '#081229',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {checked && <Check size={13} strokeWidth={3} />}
              </span>
              <span>{v18.safetyCheckboxLabel}</span>
            </button>

            <button
              type="button"
              disabled={!checked}
              onClick={() => {
                if (!checked) return;
                onAccept?.();
              }}
              style={{
                width: '100%',
                minHeight: '44px',
                borderRadius: '13px',
                border: checked ? 'none' : '1px solid var(--mw-border)',
                background: checked ? 'var(--mw-gold)' : 'var(--mw-surface-subtle)',
                color: checked
                  ? nightVision
                    ? '#0B0102'
                    : '#081229'
                  : 'var(--mw-text-secondary)',
                opacity: checked ? 1 : 0.65,
                fontSize: '14px',
                fontWeight: 800,
                cursor: checked ? 'pointer' : 'not-allowed',
              }}
            >
              {v18.safetyAcceptBtn}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%',
              minHeight: '42px',
              borderRadius: '13px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: nightVision ? '#0B0102' : '#081229',
              fontSize: '13.5px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {v18.safetyCloseBtn}
          </button>
        )}
      </div>
    </div>
  );
};
