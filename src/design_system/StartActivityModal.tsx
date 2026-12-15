import React, { useState } from 'react';
import { Compass, Footprints, Radio, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV21Strings } from '@/core/i18n/v21Strings';
import type { ActivityRunMode } from '@/core/state/useActivitySessionStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';

export interface StartActivityModalProps {
  readonly open: boolean;
  readonly onSelect: (mode: ActivityRunMode, rememberChoice: boolean) => void;
  readonly onClose: () => void;
}

/**
 * Selector rápido de 1 toque al pulsar "Iniciar actividad" cuando el usuario tiene activados
 * los avisos de apoyo en Ajustes y `activityPreferredMode === 'ask'`.
 */
export const StartActivityModal: React.FC<StartActivityModalProps> = ({
  open,
  onSelect,
  onClose,
}) => {
  const { lang } = useI18n();
  const v21 = getV21Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const [remember, setRemember] = useState(false);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={v21.startModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 94,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 14px',
        background: nightVision ? 'rgba(0, 0, 0, 0.94)' : 'rgba(3, 8, 22, 0.84)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '400px',
          borderRadius: '22px',
          padding: '16px',
          background: nightVision
            ? '#0A0102'
            : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
          display: 'flex',
          flexDirection: 'column',
          gap: '11px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Radio size={16} color="var(--mw-gold)" />
            <h2 className="mw-display" style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              {v21.startModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            style={{
              width: 30,
              height: 30,
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-secondary)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={15} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '12px', color: 'var(--mw-text-secondary)', lineHeight: 1.4 }}>
          {v21.startModalSubtitle}
        </p>

        <button
          type="button"
          onClick={() => onSelect('full', remember)}
          style={{
            textAlign: 'left',
            padding: '12px',
            borderRadius: '14px',
            border: '1.5px solid var(--mw-border-hero)',
            background: 'var(--mw-gold-soft)',
            color: 'var(--mw-text-primary)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            cursor: 'pointer',
          }}
        >
          <Footprints size={18} color="var(--mw-gold)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div className="mw-display" style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mw-gold)' }}>
              {v21.startFullTitle}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '3px', lineHeight: 1.35 }}>
              {v21.startFullDesc}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelect('companion', remember)}
          style={{
            textAlign: 'left',
            padding: '12px',
            borderRadius: '14px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            color: 'var(--mw-text-primary)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            cursor: 'pointer',
          }}
        >
          <Compass size={18} color="var(--mw-gold)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div className="mw-display" style={{ fontSize: '13.5px', fontWeight: 800 }}>
              {v21.startCompanionTitle}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '3px', lineHeight: 1.35 }}>
              {v21.startCompanionDesc}
            </div>
          </div>
        </button>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            color: 'var(--mw-text-secondary)',
            cursor: 'pointer',
            paddingTop: '2px',
          }}
        >
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            style={{ width: 15, height: 15, accentColor: 'var(--mw-gold)' }}
          />
          <span>{v21.startRememberChoice}</span>
        </label>
      </div>
    </div>
  );
};
