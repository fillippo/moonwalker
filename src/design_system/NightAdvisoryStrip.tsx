import React from 'react';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  evaluateWeightedGpxRisks,
  type ExtendedForecastSnapshot,
  type NightExperience,
  type NightIntensity,
} from '@/core/utils/activityRiskMatrix';
import type { MwNightProfile } from '@/core/utils/gpxNightProfile';
import type { GpxSlopeSummary } from '@/core/utils/gpxParser';
import { isNightActivityId, type NightActivityId } from '@/core/utils/nightActivityProfiles';
import { NightActivityIcon } from './NightActivityIcon';

export const NightProfileBadges: React.FC<{
  readonly profile: MwNightProfile | null | undefined;
}> = ({ profile }) => {
  const { lang } = useI18n();
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  if (!profile) return null;

  const actRaw = profile.meta.activity;
  const actId: NightActivityId | null = isNightActivityId(actRaw) ? actRaw : null;
  const actLabel =
    actId === 'mushing_snow'
      ? ap.mushingTitle
      : actId === 'ski_touring'
        ? ap.skiTitle
        : actId === 'marine_night'
          ? ap.marineTitle
          : actId === 'trail_running'
            ? ap.runningTitle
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
  readonly slopeSummary?: GpxSlopeSummary | null;
  readonly forecast: ExtendedForecastSnapshot;
  readonly targetActivity?: NightActivityId;
  readonly intensity?: NightIntensity;
  readonly experience?: NightExperience;
  /** En Modo Sencillo o Radar compacto muestra solo alertas importantes/críticas y la nota del autor */
  readonly criticalOnly?: boolean;
}> = ({
  profile,
  slopeSummary = null,
  forecast,
  targetActivity = 'hiking',
  intensity = 'moderate',
  experience = 'intermediate',
  criticalOnly = false,
}) => {
  const { lang } = useI18n();
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  const rm = getRiskMatrixStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const report = evaluateWeightedGpxRisks({
    profile,
    slopeSummary,
    forecast,
    targetActivity,
    intensity,
    experience,
  });

  const visibleItems = criticalOnly
    ? report.items.filter((i) => i.severity === 'danger' || i.severity === 'warn')
    : report.items;

  if (visibleItems.length === 0 && !profile?.advisory?.note) return null;

  const activityName = (id: NightActivityId): string => {
    switch (id) {
      case 'mushing_snow': return ap.mushingTitle;
      case 'ski_touring': return ap.skiTitle;
      case 'marine_night': return ap.marineTitle;
      case 'trail_running': return ap.runningTitle;
      case 'stars_aurora': return ap.auroraTitle;
      default: return ap.hikingTitle;
    }
  };

  const formatSurfaceTag = (tag: string): string => {
    switch (tag) {
      case 'ice_snow': return np.surfIce;
      case 'slippery': return np.surfSlippery;
      case 'mud': return np.surfMud;
      case 'damp': return np.surfDamp;
      case 'dry': return np.surfDry;
      default: return tag;
    }
  };

  const getText = (item: (typeof visibleItems)[number]): string => {
    switch (item.kind) {
      case 'wet_slip': return np.advWetSlipMsg(item.value);
      case 'steep_ice': {
        const third =
          item.thirdIndex === 0 || item.thirdIndex === 1 || item.thirdIndex === 2
            ? rm.thirdLabels[item.thirdIndex]
            : null;
        return rm.steepIceMsg(item.value ?? 12, third);
      }
      case 'low_vis': return np.advLowVisMsg;
      case 'headlamp_required': return np.advHeadlampMsg;
      case 'wind_exposure': return np.advWindMsg(item.value);
      case 'historical_surface':
        return rm.historicalSurfaceMsg((item.surfaceTags ?? []).map(formatSurfaceTag).join(', '));
      case 'optimal_upside': return np.advUpsideMsg;
      case 'below_min_light': return np.advBelowLightMsg(item.value ?? 0, item.target ?? 0);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
      {!criticalOnly && report.rescaledFromActivity && (
        <div
          style={{
            fontSize: '10px',
            fontWeight: 700,
            color: 'var(--mw-gold)',
            padding: '1px 4px',
          }}
        >
          ↻ {rm.rescaledNote(activityName(report.rescaledFromActivity), activityName(targetActivity))}
        </div>
      )}
      {visibleItems.map((item) => {
        const isDanger = item.severity === 'danger' || item.severity === 'warn';
        const isPos = item.severity === 'positive';
        const border = nightVision
          ? '1px solid var(--mw-border-hero)'
          : item.severity === 'danger'
            ? '1.5px solid rgba(248, 113, 113, 0.72)'
            : isDanger
              ? '1px solid rgba(251, 191, 36, 0.55)'
              : isPos
                ? '1px solid rgba(74, 222, 128, 0.45)'
                : '1px solid var(--mw-border-hero)';
        const bg = nightVision
          ? item.severity === 'danger'
            ? 'rgba(224, 72, 62, 0.2)'
            : 'rgba(224, 72, 62, 0.1)'
          : item.severity === 'danger'
            ? 'rgba(239, 68, 68, 0.16)'
            : isDanger
              ? 'rgba(245, 158, 11, 0.12)'
              : isPos
                ? 'rgba(34, 197, 94, 0.12)'
                : 'var(--mw-gold-soft)';
        const fg = nightVision
          ? 'var(--mw-text-primary)'
          : item.severity === 'danger'
            ? '#fecaca'
            : isDanger
              ? '#fde68a'
              : isPos
                ? '#86efac'
                : 'var(--mw-gold)';
        return (
          <div
            key={item.kind}
            role={isDanger ? 'alert' : undefined}
            style={{
              fontSize: '10.5px',
              fontWeight: item.severity === 'danger' ? 700 : 600,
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
      {!criticalOnly && report.hasCriticalOrWarn && (
        <div
          style={{
            fontSize: '9.5px',
            color: 'var(--mw-text-muted)',
            padding: '0 4px',
            lineHeight: 1.28,
          }}
        >
          {rm.riskDisclaimerLine}
        </div>
      )}
    </div>
  );
};
