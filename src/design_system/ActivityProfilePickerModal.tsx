import React, { useEffect, useState } from 'react';
import { Check, Snowflake, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { triggerSubtleHaptic } from '@/core/utils/formatters';
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';
import type { NightExperience, NightIntensity } from '@/core/utils/activityRiskMatrix';
import { NightActivityIcon } from './NightActivityIcon';

export interface ActivityProfilePickerModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSelected?: (activity: NightActivityId) => void;
}

/**
 * Selector rápido y reutilizable para cambiar la actividad nocturna por defecto
 * (Caminata, Trineos / Nieve, Estrellas y Aurora) + opción de terreno nevado.
 * Se abre desde el icono grande de la tarjeta «Ventana Ruta» y desde Ajustes.
 */
type ActivityGroup = 'land' | 'snow' | 'sea';

function getActivityGroup(id: NightActivityId): ActivityGroup {
  if (id === 'ski_touring' || id === 'mushing_snow') return 'snow';
  if (id === 'marine_night') return 'sea';
  return 'land';
}

export const ActivityProfilePickerModal: React.FC<ActivityProfilePickerModalProps> = ({
  open,
  onClose,
  onSelected,
}) => {
  const { lang } = useI18n();
  const ap = getActivityProfilesStrings(lang);
  const rm = getRiskMatrixStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const nightActivityId = useMoonWalkerStore((s) => s.settings.nightActivityId ?? 'hiking');
  const nightIntensity = useMoonWalkerStore((s) => s.settings.nightIntensity ?? 'moderate');
  const nightExperience = useMoonWalkerStore((s) => s.settings.nightExperience ?? 'intermediate');
  const snowCoverEnabled = useMoonWalkerStore((s) => Boolean(s.settings.snowCoverEnabled));
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const [selectedGroup, setSelectedGroup] = useState<ActivityGroup>(() =>
    getActivityGroup(nightActivityId),
  );

  useEffect(() => {
    if (open) {
      setSelectedGroup(getActivityGroup(nightActivityId));
    }
  }, [open, nightActivityId]);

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

  // Ordenadas por grupo (Tierra / Nieve / Mar) y por volumen inicial de aficionados
  const allOptions: readonly {
    id: NightActivityId;
    group: ActivityGroup;
    title: string;
    desc: string;
  }[] = [
    { id: 'hiking', group: 'land', title: ap.hikingTitle, desc: ap.hikingDesc },
    { id: 'trail_running', group: 'land', title: ap.runningTitle, desc: ap.runningDesc },
    { id: 'stars_aurora', group: 'land', title: ap.auroraTitle, desc: ap.auroraDesc },
    { id: 'ski_touring', group: 'snow', title: ap.skiTitle, desc: ap.skiDesc },
    { id: 'mushing_snow', group: 'snow', title: ap.mushingTitle, desc: ap.mushingDesc },
    { id: 'marine_night', group: 'sea', title: ap.marineTitle, desc: ap.marineDesc },
  ];
  const options = allOptions.filter((opt) => opt.group === selectedGroup);

  const groups: readonly { id: ActivityGroup; label: string; icon: string }[] = [
    { id: 'land', label: ap.groupLand, icon: '⛰' },
    { id: 'snow', label: ap.groupSnow, icon: '❄' },
    { id: 'sea', label: ap.groupSea, icon: '🌊' },
  ];

  const handleChoose = (id: NightActivityId) => {
    triggerSubtleHaptic();
    updateSettings({
      nightActivityId: id,
      ...(id === 'ski_touring' ? { snowCoverEnabled: true } : {}),
    });
    onSelected?.(id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ap.pickerTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 96,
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
          maxWidth: '390px',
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
          <div style={{ minWidth: 0 }}>
            <h2 className="mw-display" style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              {ap.pickerTitle}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: 'var(--mw-text-secondary)', lineHeight: 1.32 }}>
              {ap.pickerSubtitle}
            </p>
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
              flexShrink: 0,
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={ap.profileSectionLabel}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '5px',
            padding: '4px',
            borderRadius: '13px',
            background: 'var(--mw-surface-subtle)',
            border: '1px solid var(--mw-border)',
          }}
        >
          {groups.map((grp) => {
            const active = selectedGroup === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerSubtleHaptic();
                  setSelectedGroup(grp.id);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '7px 8px',
                  borderRadius: '9px',
                  border: active ? '1px solid var(--mw-border-hero)' : '1px solid transparent',
                  background: active ? 'var(--mw-gold-soft)' : 'transparent',
                  color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                  fontSize: '12px',
                  fontWeight: active ? 800 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span aria-hidden="true" style={{ fontSize: '12px', lineHeight: 1 }}>
                  {grp.icon}
                </span>
                <span>{grp.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          {options.map((opt) => {
            const active = nightActivityId === opt.id;
            return (
              <div key={opt.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleChoose(opt.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '14px',
                    border: active ? '1.5px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                    background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                    color: 'var(--mw-text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '11px',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      border: active ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                      background: active ? 'rgba(247, 210, 106, 0.14)' : 'var(--mw-surface)',
                      color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <NightActivityIcon activity={opt.id} size={22} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="mw-display"
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        color: active ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                      }}
                    >
                      {opt.title}
                    </div>
                    <div
                      style={{
                        fontSize: '11px',
                        color: 'var(--mw-text-secondary)',
                        lineHeight: 1.32,
                        marginTop: '1px',
                      }}
                    >
                      {opt.desc}
                    </div>
                  </div>
                  {active && <Check size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />}
                </button>

                {(opt.id === 'mushing_snow' || opt.id === 'ski_touring') && active && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 10px 6px 14px',
                        borderRadius: '10px',
                        background: 'var(--mw-surface-subtle)',
                        border: '1px solid var(--mw-border)',
                        fontSize: '11.5px',
                        color: 'var(--mw-text-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={snowCoverEnabled}
                        onChange={(e) => {
                          triggerSubtleHaptic();
                          updateSettings({ snowCoverEnabled: e.target.checked });
                        }}
                        style={{ width: 15, height: 15, accentColor: 'var(--mw-gold)' }}
                      />
                      <Snowflake size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                      <span>{ap.snowCoverToggle}</span>
                    </label>
                    {opt.id === 'ski_touring' && (
                      <div
                        style={{
                          fontSize: '10.5px',
                          lineHeight: 1.3,
                          color: 'var(--mw-text-secondary)',
                          padding: '2px 10px 0 14px',
                        }}
                      >
                        ⚠ {ap.skiArvaNotice}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '2px',
            paddingTop: '10px',
            borderTop: '1px solid var(--mw-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mw-text-secondary)', marginBottom: '5px' }}>
              {rm.intensityLabel}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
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
                    onClick={() => {
                      triggerSubtleHaptic();
                      updateSettings({ nightIntensity: opt.id });
                    }}
                    style={{
                      padding: '6px 8px',
                      borderRadius: '10px',
                      fontSize: '11.5px',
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

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mw-text-secondary)', marginBottom: '5px' }}>
              {rm.experienceLabel}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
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
                    onClick={() => {
                      triggerSubtleHaptic();
                      updateSettings({ nightExperience: opt.id });
                    }}
                    style={{
                      padding: '6px 8px',
                      borderRadius: '10px',
                      fontSize: '11.5px',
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

          <div style={{ fontSize: '10px', lineHeight: 1.32, color: 'var(--mw-text-muted)' }}>
            {rm.riskDisclaimerLine}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: '2px',
            width: '100%',
            padding: '9px 14px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border-hero)',
            background: 'var(--mw-gold-soft)',
            color: 'var(--mw-gold)',
            fontSize: '12.5px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {ap.pickerDoneBtn}
        </button>
      </div>
    </div>
  );
};
