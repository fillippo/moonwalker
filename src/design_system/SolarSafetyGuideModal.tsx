import React, { useEffect } from 'react';
import { AlertTriangle, CloudOff, Sun, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface SolarSafetyGuideModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * Guía dedicada de seguridad ocular solar (multiidioma, compatible con Modo Rojo OLED).
 * Explica los umbrales naranja (8°–20°, hasta 25° despejado), rojo (≤ 8° o eclipse) y
 * la regla atmosférica de que nubes/niebla nunca protegen la retina.
 */
export const SolarSafetyGuideModal: React.FC<SolarSafetyGuideModalProps> = ({
  open,
  onClose,
}) => {
  const { lang } = useI18n();
  const s = getSolarSafetyStrings(lang);
  const nightVision = useVisionModeStore((st) => st.nightVision);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={s.docModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 112,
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
          maxWidth: '440px',
          maxHeight: '86vh',
          borderRadius: '22px',
          padding: '18px 16px 16px',
          background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.78)',
          display: 'flex',
          flexDirection: 'column',
          gap: '11px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: '11px',
                background: nightVision ? 'rgba(224, 72, 62, 0.22)' : 'rgba(245, 158, 11, 0.18)',
                border: nightVision
                  ? '1px solid rgba(224, 72, 62, 0.45)'
                  : '1px solid rgba(251, 191, 36, 0.45)',
                color: nightVision ? 'var(--mw-gold)' : '#FBBF24',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Sun size={18} />
            </span>
            <h2 className="mw-display" style={{ margin: 0, fontSize: '16.5px', fontWeight: 800, lineHeight: 1.25 }}>
              {s.docModalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={s.docCloseBtn}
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
        </div>

        <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.45, color: 'var(--mw-text-secondary)' }}>
          {s.docIntro}
        </p>

        <div
          style={{
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
            paddingRight: '2px',
          }}
        >
          {/* Bloque Rojo */}
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '13px',
              background: nightVision ? 'rgba(136, 18, 18, 0.34)' : 'rgba(220, 38, 38, 0.14)',
              border: nightVision
                ? '1px solid rgba(239, 68, 68, 0.5)'
                : '1px solid rgba(248, 113, 113, 0.45)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12.5px',
                fontWeight: 800,
                color: nightVision ? '#FCA5A5' : '#FECACA',
                marginBottom: '4px',
              }}
            >
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>{s.docRedTitle}</span>
            </div>
            <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'var(--mw-text-primary)' }}>
              {s.docRedBody}
            </p>
          </div>

          {/* Bloque Naranja */}
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '13px',
              background: nightVision ? 'rgba(98, 22, 16, 0.28)' : 'rgba(217, 119, 6, 0.14)',
              border: nightVision
                ? '1px solid rgba(224, 72, 62, 0.42)'
                : '1px solid rgba(251, 191, 36, 0.42)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12.5px',
                fontWeight: 800,
                color: nightVision ? 'var(--mw-gold)' : '#FDE68A',
                marginBottom: '4px',
              }}
            >
              <Sun size={14} style={{ flexShrink: 0 }} />
              <span>{s.docOrangeTitle}</span>
            </div>
            <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'var(--mw-text-primary)' }}>
              {s.docOrangeBody}
            </p>
          </div>

          {/* Bloque Nubes y Niebla */}
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '13px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12.5px',
                fontWeight: 800,
                color: 'var(--mw-text-primary)',
                marginBottom: '4px',
              }}
            >
              <CloudOff size={14} style={{ flexShrink: 0, color: 'var(--mw-gold)' }} />
              <span>{s.docCloudsTitle}</span>
            </div>
            <p style={{ margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'var(--mw-text-secondary)' }}>
              {s.docCloudsBody}
            </p>
          </div>

          {/* Nota orientativa */}
          <p
            style={{
              margin: '2px 2px 0',
              fontSize: '11px',
              lineHeight: 1.4,
              color: 'var(--mw-text-muted)',
            }}
          >
            {s.docLegalNote}
          </p>
        </div>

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
          {s.docCloseBtn}
        </button>
      </div>
    </div>
  );
};
