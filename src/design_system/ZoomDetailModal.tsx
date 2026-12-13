import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface ZoomDetailRow {
  readonly label?: string;
  readonly value: string;
  readonly highlight?: boolean;
}

export interface ZoomDetailData {
  readonly title: string;
  readonly badge?: string;
  readonly accentColor?: string;
  readonly primaryValue?: string;
  readonly rows?: readonly ZoomDetailRow[];
  readonly customSection?: React.ReactNode;
  readonly customSectionPosition?: 'top' | 'bottom';
  readonly bodyText?: string;
  readonly chips?: readonly string[];
}

export interface ZoomDetailModalProps {
  readonly detail: ZoomDetailData | null;
  readonly closeHint: string;
  readonly onClose: () => void;
}

/**
 * Ventana emergente de lectura ampliada (accesibilidad / baja visión nocturna).
 * Respeta el modo Visión Nocturna Roja OLED (#000) y se cierra al tocar cualquier
 * zona del fondo trasero o pulsar Escape.
 */
export const ZoomDetailModal: React.FC<ZoomDetailModalProps> = ({
  detail,
  closeHint,
  onClose,
}) => {
  const nightVision = useVisionModeStore((s) => s.nightVision);

  useEffect(() => {
    if (!detail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detail, onClose]);

  if (!detail) return null;

  const accent = nightVision ? 'var(--mw-gold)' : detail.accentColor ?? 'var(--mw-gold)';
  const hasSplitContent = Boolean(detail.customSection && detail.rows && detail.rows.length > 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={detail.title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        background: nightVision ? 'rgba(0, 0, 0, 0.90)' : 'rgba(3, 8, 22, 0.78)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        cursor: 'pointer',
      }}
    >
      <div
        className={`mw-zoom-card${hasSplitContent ? ' is-wide-split' : ''}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: '84vh',
          overflowY: 'auto',
          borderRadius: '24px',
          padding: '22px 20px 18px',
          background: nightVision
            ? '#080102'
            : 'linear-gradient(155deg, rgba(22, 34, 64, 0.98) 0%, rgba(11, 20, 42, 0.98) 100%)',
          border: `1.5px solid ${nightVision ? 'var(--mw-border-hero)' : 'rgba(247, 210, 106, 0.36)'}`,
          boxShadow: nightVision
            ? '0 0 0 1px rgba(224, 72, 62, 0.25)'
            : '0 24px 64px rgba(0, 0, 0, 0.70)',
          cursor: 'default',
          animation: 'mwZoomIn 170ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              className="mw-display"
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: accent,
                lineHeight: 1.25,
              }}
            >
              {detail.title}
            </div>
            {detail.badge && (
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '6px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: accent,
                  background: nightVision ? 'var(--mw-gold-soft)' : 'rgba(247, 210, 106, 0.14)',
                  border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : 'rgba(247, 210, 106, 0.35)'}`,
                  padding: '3px 10px',
                  borderRadius: '9999px',
                }}
              >
                {detail.badge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeHint}
            style={{
              width: 34,
              height: 34,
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
            <X size={17} />
          </button>
        </div>

        {detail.primaryValue && (
          <div
            className="mw-display mw-tabular"
            style={{
              marginTop: '14px',
              fontSize: '32px',
              fontWeight: 800,
              lineHeight: 1.15,
              color: 'var(--mw-text-primary)',
            }}
          >
            {detail.primaryValue}
          </div>
        )}

        <div className={hasSplitContent ? 'mw-zoom-split' : undefined}>
          {detail.customSection && detail.customSectionPosition === 'top' && (
            <div style={{ marginTop: '14px', minWidth: 0 }}>{detail.customSection}</div>
          )}

          {detail.rows && detail.rows.length > 0 && (
            <div
              style={{
                marginTop: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                minWidth: 0,
              }}
            >
              {detail.rows.map((row, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: 'var(--mw-surface-subtle)',
                    border: '1px solid var(--mw-border)',
                  }}
                >
                  {row.label && (
                    <span
                      style={{
                        fontSize: '15px',
                        fontWeight: 500,
                        color: 'var(--mw-text-secondary)',
                      }}
                    >
                      {row.label}
                    </span>
                  )}
                  <strong
                    className="mw-display mw-tabular"
                    style={{
                      fontSize: row.highlight ? '22px' : '19px',
                      fontWeight: 700,
                      color: row.highlight ? accent : 'var(--mw-text-primary)',
                      textAlign: row.label ? 'right' : 'left',
                    }}
                  >
                    {row.value}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {detail.customSection && detail.customSectionPosition !== 'top' && (
            <div style={{ marginTop: '14px', minWidth: 0 }}>{detail.customSection}</div>
          )}
        </div>

        {detail.bodyText && (
          <p
            style={{
              margin: '14px 0 0',
              fontSize: '17.5px',
              lineHeight: 1.5,
              color: 'var(--mw-text-primary)',
            }}
          >
            {detail.bodyText}
          </p>
        )}

        {detail.chips && detail.chips.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
            {detail.chips.map((chip) => (
              <span
                key={chip}
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: 'var(--mw-text-primary)',
                  background: 'var(--mw-bg-deep)',
                  border: '1px solid var(--mw-border-active)',
                  padding: '5px 12px',
                  borderRadius: '9999px',
                }}
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        <div
          style={{
            marginTop: '16px',
            paddingTop: '10px',
            borderTop: '1px solid var(--mw-border)',
            fontSize: '12px',
            color: 'var(--mw-text-muted)',
            textAlign: 'center',
          }}
        >
          {closeHint}
        </div>
      </div>
    </div>
  );
};
