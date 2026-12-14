import React, { useEffect } from 'react';
import { Compass, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface NightGuideModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * Guía práctica de iniciación a caminatas nocturnas (10 consejos reales de campo y adaptación visual),
 * accesible desde Ajustes y desde el aviso de seguridad, 100 % adaptada a Modo Rojo OLED.
 */
export const NightGuideModal: React.FC<NightGuideModalProps> = ({ open, onClose }) => {
  const { lang } = useI18n();
  const v20 = getV20Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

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
      aria-label={v20.guideModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 96,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 14px',
        background: nightVision ? 'rgba(0, 0, 0, 0.94)' : 'rgba(3, 8, 22, 0.86)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '22px',
          background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.76)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '15px 16px 12px',
            borderBottom: '1px solid var(--mw-border)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            flexShrink: 0,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Compass size={16} color="var(--mw-gold)" />
              <h2 className="mw-display" style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                {v20.guideModalTitle}
              </h2>
            </div>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '12px',
                color: 'var(--mw-text-secondary)',
                lineHeight: 1.35,
              }}
            >
              {v20.guideModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={v20.guideCloseBtn}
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

        <div
          style={{
            padding: '14px 16px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {v20.guideTips.map((tip) => (
            <section
              key={tip.title}
              style={{
                padding: '10px 12px',
                borderRadius: '14px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
              }}
            >
              <div
                className="mw-display"
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--mw-gold)',
                  marginBottom: '4px',
                }}
              >
                {tip.title}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  lineHeight: 1.45,
                  color: 'var(--mw-text-primary)',
                }}
              >
                {tip.body}
              </p>
            </section>
          ))}
        </div>

        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--mw-border)',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '12px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: nightVision ? '#0B0102' : '#081229',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {v20.guideCloseBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
