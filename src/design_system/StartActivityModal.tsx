import React, { useState } from 'react';
import { Compass, Footprints, Radio, Snowflake, X } from 'lucide-react';
import { NightActivityIcon } from './NightActivityIcon';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import type { ActivityRunMode } from '@/core/state/useActivitySessionStore';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';
import type { NightExperience, NightIntensity } from '@/core/utils/activityRiskMatrix';

export interface StartActivityModalProps {
  readonly open: boolean;
  readonly onSelect: (mode: ActivityRunMode, rememberChoice: boolean) => void;
  readonly onClose: () => void;
}

/**
 * Selector rápido de 1 toque al pulsar "Iniciar actividad" cuando el usuario tiene activados
 * los avisos de apoyo en Ajustes y `activityPreferredMode === 'ask'`.
 * Incluye los 3 perfiles funcionales de actividad nocturna con descripción clara.
 */
export const StartActivityModal: React.FC<StartActivityModalProps> = ({
  open,
  onSelect,
  onClose,
}) => {
  const { lang } = useI18n();
  const v21 = getV21Strings(lang);
  const ap = getActivityProfilesStrings(lang);
  const rm = getRiskMatrixStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const nightActivityId = useMoonWalkerStore((s) => s.settings.nightActivityId ?? 'hiking');
  const nightIntensity = useMoonWalkerStore((s) => s.settings.nightIntensity ?? 'moderate');
  const nightExperience = useMoonWalkerStore((s) => s.settings.nightExperience ?? 'intermediate');
  const snowCoverEnabled = useMoonWalkerStore((s) => Boolean(s.settings.snowCoverEnabled));
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const [remember, setRemember] = useState(false);

  if (!open) return null;

  const profileOptions: readonly {
    id: NightActivityId;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'hiking',
      title: ap.hikingTitle,
      desc: ap.hikingDesc,
      icon: <NightActivityIcon activity="hiking" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
    {
      id: 'trail_running',
      title: ap.runningTitle,
      desc: ap.runningDesc,
      icon: <NightActivityIcon activity="trail_running" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
    {
      id: 'mushing_snow',
      title: ap.mushingTitle,
      desc: ap.mushingDesc,
      icon: <NightActivityIcon activity="mushing_snow" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
    {
      id: 'ski_touring',
      title: ap.skiTitle,
      desc: ap.skiDesc,
      icon: <NightActivityIcon activity="ski_touring" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
    {
      id: 'marine_night',
      title: ap.marineTitle,
      desc: ap.marineDesc,
      icon: <NightActivityIcon activity="marine_night" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
    {
      id: 'stars_aurora',
      title: ap.auroraTitle,
      desc: ap.auroraDesc,
      icon: <NightActivityIcon activity="stars_aurora" size={18} color="var(--mw-gold)" style={{ flexShrink: 0, marginTop: '2px' }} />,
    },
  ];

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
          maxWidth: '410px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '22px',
          padding: '16px',
          background: nightVision
            ? '#0A0102'
            : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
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

        {/* Selector de perfil funcional de actividad nocturna con explicación clara */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mw-gold)', letterSpacing: '0.03em' }}>
            {ap.profileSectionLabel}
          </div>
          {profileOptions.map((opt) => {
            const active = nightActivityId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateSettings({
                    nightActivityId: opt.id,
                    ...(opt.id === 'ski_touring' ? { snowCoverEnabled: true } : {}),
                  })
                }
                style={{
                  textAlign: 'left',
                  padding: '9px 11px',
                  borderRadius: '12px',
                  border: active ? '1.5px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '9px',
                  cursor: 'pointer',
                }}
              >
                {opt.icon}
                <div style={{ minWidth: 0 }}>
                  <div
                    className="mw-display"
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 800,
                      color: active ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                    }}
                  >
                    {opt.title}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', lineHeight: 1.32, marginTop: '1px' }}>
                    {opt.desc}
                  </div>
                </div>
              </button>
            );
          })}
          {(nightActivityId === 'mushing_snow' || nightActivityId === 'ski_touring') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11.5px',
                  color: 'var(--mw-text-secondary)',
                  padding: '3px 6px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={snowCoverEnabled}
                  onChange={(e) => updateSettings({ snowCoverEnabled: e.target.checked })}
                  style={{ width: 14, height: 14, accentColor: 'var(--mw-gold)' }}
                />
                <Snowflake size={12} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                <span>{ap.snowCoverToggle}</span>
              </label>
              {nightActivityId === 'ski_touring' && (
                <div style={{ fontSize: '10px', lineHeight: 1.3, color: 'var(--mw-text-secondary)', padding: '0 6px' }}>
                  ⚠ {ap.skiArvaNotice}
                </div>
              )}
            </div>
          )}

          {/* Intensidad y experiencia (Risk Matrix v1.0) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--mw-text-secondary)' }}>
              {rm.intensityLabel}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
              {(
                [
                  { id: 'easy', label: rm.intEasy },
                  { id: 'moderate', label: rm.intModerate },
                  { id: 'high', label: rm.intHigh },
                ] as readonly { id: NightIntensity; label: string }[]
              ).map((opt) => {
                const on = nightIntensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => updateSettings({ nightIntensity: opt.id })}
                    style={{
                      padding: '5px 6px',
                      borderRadius: '9px',
                      fontSize: '11px',
                      fontWeight: 700,
                      border: on ? '1.5px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                      background: on ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                      color: on ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
              {rm.experienceLabel}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
              {(
                [
                  { id: 'beginner', label: rm.expBeginner },
                  { id: 'intermediate', label: rm.expIntermediate },
                  { id: 'expert', label: rm.expExpert },
                ] as readonly { id: NightExperience; label: string }[]
              ).map((opt) => {
                const on = nightExperience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => updateSettings({ nightExperience: opt.id })}
                    style={{
                      padding: '5px 6px',
                      borderRadius: '9px',
                      fontSize: '11px',
                      fontWeight: 700,
                      border: on ? '1.5px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                      background: on ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                      color: on ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
          {v21.startModalSubtitle}
        </p>

        <button
          type="button"
          onClick={() => onSelect('full', remember)}
          style={{
            textAlign: 'left',
            padding: '11px 12px',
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
          <Footprints size={17} color="var(--mw-gold)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div className="mw-display" style={{ fontSize: '13px', fontWeight: 800, color: 'var(--mw-gold)' }}>
              {v21.startFullTitle}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.32 }}>
              {v21.startFullDesc}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelect('companion', remember)}
          style={{
            textAlign: 'left',
            padding: '11px 12px',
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
          <Compass size={17} color="var(--mw-gold)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div className="mw-display" style={{ fontSize: '13px', fontWeight: 800 }}>
              {v21.startCompanionTitle}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.32 }}>
              {v21.startCompanionDesc}
            </div>
          </div>
        </button>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11.5px',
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
