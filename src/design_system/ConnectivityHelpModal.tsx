import React, { useEffect } from 'react';
import { Link2, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface ConnectivityHelpModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * Popup multiidioma con scroll desde Ajustes que explica de forma clara cómo interactúa
 * MoonWalker con Wikiloc/Komoot/AllTrails/OsmAnd, Maps, Calendarios y WhatsApp/Stories.
 */
export const ConnectivityHelpModal: React.FC<ConnectivityHelpModalProps> = ({ open, onClose }) => {
  const { lang } = useI18n();
  const v17 = getV17Strings(lang);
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
      aria-label={v17.helpModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 92,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 14px',
        background: nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(3, 8, 22, 0.84)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          maxHeight: '84vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '22px',
          background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
          overflow: 'hidden',
        }}
      >
        {/* Cabecera fija */}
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
              <Link2 size={16} color="var(--mw-gold)" />
              <h2 className="mw-display" style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                {v17.helpModalTitle}
              </h2>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
              {v17.helpModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={v17.helpCloseBtn}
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

        {/* Contenido con scroll */}
        <div
          style={{
            padding: '14px 16px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {v17.helpSections.map((sec) => (
            <section
              key={sec.title}
              style={{
                padding: '11px 12px',
                borderRadius: '14px',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
              }}
            >
              <h3
                className="mw-display"
                style={{
                  margin: '0 0 6px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--mw-gold)',
                }}
              >
                {sec.title}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: '12.5px',
                  lineHeight: 1.48,
                  color: 'var(--mw-text-primary)',
                  whiteSpace: 'pre-line',
                }}
              >
                {sec.body}
              </p>
            </section>
          ))}

          {/* Paso a paso rápido para compartir .gpx en 1 toque (bosque + pendientes Pro) */}
          <section
            style={{
              padding: '11px 12px',
              borderRadius: '14px',
              background: 'var(--mw-gold-soft)',
              border: '1px solid var(--mw-border-hero)',
            }}
          >
            <h3
              className="mw-display"
              style={{
                margin: '0 0 6px',
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--mw-gold)',
              }}
            >
              {v20.gpxOneTapHelpTitle}
            </h3>
            <ol
              style={{
                margin: 0,
                paddingLeft: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '12.5px',
                lineHeight: 1.44,
                color: 'var(--mw-text-primary)',
              }}
            >
              {v20.gpxOneTapSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        </div>

        {/* Pie fijo */}
        <div
          style={{
            padding: '11px 16px 14px',
            borderTop: '1px solid var(--mw-border)',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%',
              minHeight: '40px',
              borderRadius: '12px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: nightVision ? '#0B0102' : '#081229',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {v17.helpCloseBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
