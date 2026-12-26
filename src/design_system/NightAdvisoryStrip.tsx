import React from 'react';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  evaluateNightProfileAdvisories,
  type MwNightProfile,
  type NightForecastSnapshot,
} from '@/core/utils/gpxNightProfile';
import type { NightActivityId } from '@/core/utils/nightActivityProfiles';
import { NightActivityIcon } from './NightActivityIcon';

export const NightProfileBadges: React.FC<{
  readonly profile: MwNightProfile | null | undefined;
}> = ({ profile }) => {
  const { lang } = useI18n();
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  if (!profile) return null;

  const actRaw = profile.meta.activity;
  const actId: NightActivityId | null =
    actRaw === 'hiking' || actRaw === 'mushing_snow' || actRaw === 'stars_aurora'
      ? actRaw
      : null;
  const actLabel =
    actId === 'mushing_snow'
      ? ap.mushingTitle
      : actId === 'stars_aurora'
        ? ap.auroraTitle
        : actId === 'hiking'
          ? ap.hikingTitle
          : null;

  const obs = profile.observed;
  const parts: string[] = [];
  if (typeof obs.moonIlluminationPct === 'number') {
    parts.push(`🌕 ${Math.round(obs.moonIlluminationPct)}%`);
  }
  if (obs.headlampUsage) {
    const label =
      obs.headlampUsage === 'none'
        ? np.hlNone
        : obs.headlampUsage === 'minimal'
          ? np.hlMinimal
          : obs.headlampUsage === 'partial'
            ? np.hlPartial
            : np.hlFull;
    parts.push(`🔦 ${label}`);
  }
  if (typeof obs.rating === 'number') {
    parts.push(`★${Math.round(obs.rating)}`);
  }
  if (!actId && parts.length === 0) return null;

  return (
    <div
      className="mw-tabular"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '5px',
        marginTop: '3px',
      }}
    >
      {actId && actLabel && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '10px',
            fontWeight: 700,
            color: 'var(--mw-gold)',
            background: 'var(--mw-gold-soft)',
            border: '1px solid var(--mw-border-hero)',
            padding: '1px 6px',
            borderRadius: '9999px',
            whiteSpace: 'nowrap',
          }}
        >
          <NightActivityIcon activity={actId} size={11} />
          <span>{actLabel}</span>
        </span>
      )}
      {parts.map((text) => (
        <span
          key={text}
          style={{
            fontSize: '10px',
            fontWeight: 700,
            color: 'var(--mw-gold)',
            background: 'var(--mw-gold-soft)',
            border: '1px solid var(--mw-border-hero)',
            padding: '1px 6px',
            borderRadius: '9999px',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
};

export const NightAdvisoryStrip: React.FC<{
  readonly profile: MwNightProfile | null | undefined;
  readonly forecast: NightForecastSnapshot;
}> = ({ profile, forecast }) => {
  const { lang } = useI18n();
  const np = getNightProfileStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const items = evaluateNightProfileAdvisories(profile, forecast);
  if (items.length === 0 && !profile?.advisory?.note) return null;

  const getText = (item: (typeof items)[number]): string => {
    switch (item.kind) {
      case 'wet_slip': return np.advWetSlipMsg(item.value);
      case 'low_vis': return np.advLowVisMsg;
      case 'headlamp_required': return np.advHeadlampMsg;
      case 'wind_exposure': return np.advWindMsg(item.value);
      case 'optimal_upside': return np.advUpsideMsg;
      case 'below_min_light': return np.advBelowLightMsg(item.value ?? 0, item.target ?? 0);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
      {items.map((item) => {
        const isDanger = item.severity === 'danger' || item.severity === 'warn';
        const isPos = item.severity === 'positive';
        const border = nightVision
          ? '1px solid var(--mw-border-hero)'
          : isDanger
            ? '1px solid rgba(248, 113, 113, 0.5)'
            : isPos
              ? '1px solid rgba(74, 222, 128, 0.45)'
              : '1px solid var(--mw-border-hero)';
        const bg = nightVision
          ? 'rgba(224, 72, 62, 0.1)'
          : isDanger
            ? 'rgba(239, 68, 68, 0.12)'
            : isPos
              ? 'rgba(34, 197, 94, 0.12)'
              : 'var(--mw-gold-soft)';
        const fg = nightVision
          ? 'var(--mw-text-primary)'
          : isDanger
            ? '#fecaca'
            : isPos
              ? '#86efac'
              : 'var(--mw-gold)';
        return (
          <div
            key={item.kind}
            style={{
              fontSize: '10.5px',
              fontWeight: 600,
              lineHeight: 1.32,
              padding: '5px 8px',
              borderRadius: '9px',
              border,
              background: bg,
              color: fg,
            }}
          >
            {isDanger ? '⚠ ' : isPos ? '✨ ' : 'ℹ '}
            {getText(item)}
          </div>
        );
      })}
      {profile?.advisory?.note && (
        <div
          style={{
            fontSize: '10.5px',
            color: 'var(--mw-text-secondary)',
            fontStyle: 'italic',
            padding: '2px 4px',
            lineHeight: 1.3,
          }}
        >
          “{profile.advisory.note}”
        </div>
      )}
    </div>
  );
};
