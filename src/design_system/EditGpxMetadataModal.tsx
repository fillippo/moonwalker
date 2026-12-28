import React, { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  isNightExperience,
  isNightIntensity,
  type NightExperience,
  type NightIntensity,
} from '@/core/utils/activityRiskMatrix';
import { isNightActivityId, type NightActivityId } from '@/core/utils/nightActivityProfiles';
import { NightActivityIcon } from './NightActivityIcon';
import {
  computeSeasonForDate,
  MW_NIGHT_NAMESPACE,
  MW_NIGHT_VERSION,
  type MwDarknessSensitivity,
  type MwHeadlampUsage,
  type MwNightProfile,
  type MwOptimalPotential,
  type MwRiskLevel,
  type MwSurfaceTag,
} from '@/core/utils/gpxNightProfile';
import { formatDurationMinutes } from '@/core/utils/timeUtils';

export interface EditGpxMetadataModalProps {
  open: boolean;
  routeName: string;
  distanceKm: number;
  elevationGainM: number;
  durationMinutes: number;
  latitude: number;
  initialProfile: MwNightProfile | null | undefined;
  onSave: (result: { name: string; profile: MwNightProfile }) => void;
  onClose: () => void;
}

/**
 * Editor completo de metadatos `mw:night-v1` para cualquier ruta `.gpx` cargada o guardada.
 * Permite revisar lo registrado y completar/corregir después tanto la valoración real como
 * los avisos para salidas nocturnas o con peor tiempo.
 */
export const EditGpxMetadataModal: React.FC<EditGpxMetadataModalProps> = ({
  open,
  routeName,
  distanceKm,
  elevationGainM,
  durationMinutes,
  latitude,
  initialProfile,
  onSave,
  onClose,
}) => {
  const { lang } = useI18n();
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  const rm = getRiskMatrixStrings(lang);
  const isRed = useVisionModeStore((s) => s.nightVision);

  const [name, setName] = useState(routeName);
  const [activity, setActivity] = useState<NightActivityId | undefined>(undefined);
  const [intensity, setIntensity] = useState<NightIntensity | undefined>(undefined);
  const [experience, setExperience] = useState<NightExperience | undefined>(undefined);
  const [snowCover, setSnowCover] = useState(false);
  const [obsHeadlamp, setObsHeadlamp] = useState<MwHeadlampUsage | undefined>(undefined);
  const [obsSurface, setObsSurface] = useState<MwSurfaceTag[]>([]);
  const [obsRating, setObsRating] = useState<number | undefined>(undefined);
  const [obsNote, setObsNote] = useState('');
  const [advWetSlip, setAdvWetSlip] = useState<MwRiskLevel | undefined>(undefined);
  const [advLowVis, setAdvLowVis] = useState<MwRiskLevel | undefined>(undefined);
  const [advDarkness, setAdvDarkness] = useState<MwDarknessSensitivity | undefined>(undefined);
  const [advPotential, setAdvPotential] = useState<MwOptimalPotential | undefined>(undefined);
  const [advNote, setAdvNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(routeName);
    const rawAct = initialProfile?.meta.activity;
    setActivity(isNightActivityId(rawAct) ? rawAct : undefined);
    setIntensity(isNightIntensity(initialProfile?.meta.intensity) ? initialProfile?.meta.intensity : undefined);
    setExperience(isNightExperience(initialProfile?.meta.experience) ? initialProfile?.meta.experience : undefined);
    setSnowCover(Boolean(initialProfile?.observed.snowCover));
    setObsHeadlamp(initialProfile?.observed.headlampUsage);
    setObsSurface([...(initialProfile?.observed.surface ?? [])]);
    setObsRating(initialProfile?.observed.rating);
    setObsNote(initialProfile?.observed.note ?? '');
    setAdvWetSlip(initialProfile?.advisory?.wetSlipRisk);
    setAdvLowVis(initialProfile?.advisory?.lowVisRisk);
    setAdvDarkness(initialProfile?.advisory?.darknessSensitivity);
    setAdvPotential(initialProfile?.advisory?.optimalPotential);
    setAdvNote(initialProfile?.advisory?.note ?? '');
  }, [open, routeName, initialProfile]);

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

  const goldCol = isRed ? '#e0483e' : '#f7d26a';
  const isDaytime = initialProfile?.meta.daylightContext === 'day';
  const obs = initialProfile?.observed;
  const meta = initialProfile?.meta;

  const autoChips: string[] = [];
  if (meta?.recordedStartUtc) autoChips.push(meta.recordedStartUtc.slice(0, 10));
  if (meta?.daylightContext) autoChips.push(meta.daylightContext);
  if (meta?.season) autoChips.push(meta.season);
  if (meta?.routeShape) autoChips.push(meta.routeShape);
  if (typeof obs?.kpIndex === 'number') autoChips.push(`Kp ${obs.kpIndex.toFixed(1)}`);
  if (typeof obs?.apparentWindChillC === 'number') autoChips.push(`ST ap. ${obs.apparentWindChillC.toFixed(1)} °C`);
  if (typeof obs?.moonIlluminationPct === 'number') autoChips.push(`Luna ${obs.moonIlluminationPct}%`);
  if (typeof obs?.groundLightPct === 'number') autoChips.push(`Suelo ${obs.groundLightPct}%`);
  if (typeof obs?.moonScore === 'number') autoChips.push(`Score ${obs.moonScore}/100`);
  if (typeof obs?.cloudsPct === 'number') autoChips.push(`Nubes ${obs.cloudsPct}%`);
  if (typeof obs?.tempC === 'number') autoChips.push(`${obs.tempC.toFixed(1)} °C`);
  if (typeof obs?.humidityPct === 'number') autoChips.push(`HR ${obs.humidityPct}%`);
  if (typeof obs?.windKmh === 'number') autoChips.push(`${obs.windKmh.toFixed(1)} km/h`);

  const handleSave = () => {
    const nowIso = new Date().toISOString();
    const startIso = meta?.recordedStartUtc || nowIso;
    const startMs = Date.parse(startIso);
    const hasAdv = Boolean(advWetSlip || advLowVis || advDarkness || advPotential || advNote.trim());

    const nextProfile: MwNightProfile = {
      version: initialProfile?.version || MW_NIGHT_VERSION,
      meta: {
        routeShape: meta?.routeShape ?? 'linear',
        weatherSource: meta?.weatherSource ?? 'offline',
        nameResolution: name.trim() !== routeName.trim() ? 'custom_user' : meta?.nameResolution ?? 'custom_user',
        recordedStartUtc: startIso,
        recordedEndUtc: meta?.recordedEndUtc || startIso,
        ...(activity
          ? { activity }
          : meta?.activity && !isNightActivityId(meta.activity)
            ? { activity: meta.activity }
            : {}),
        ...(intensity ? { intensity } : {}),
        ...(experience ? { experience } : {}),
        ...(meta?.daylightContext ? { daylightContext: meta.daylightContext } : {}),
        season: meta?.season ?? computeSeasonForDate(Number.isFinite(startMs) ? startMs : Date.now(), latitude),
      },
      observed: {
        ...(obs ?? {}),
        snowCover: snowCover ? true : undefined,
        headlampUsage: isDaytime && !initialProfile?.observed.headlampUsage ? undefined : obsHeadlamp,
        surface: obsSurface.length > 0 ? obsSurface : undefined,
        rating: obsRating,
        note: obsNote.trim() || undefined,
      },
      advisory: hasAdv
        ? {
            ...(initialProfile?.advisory ?? {}),
            wetSlipRisk: advWetSlip,
            lowVisRisk: advLowVis,
            darknessSensitivity: advDarkness,
            optimalPotential: advPotential,
            note: advNote.trim() || undefined,
          }
        : undefined,
    };

    onSave({
      name: name.trim() || routeName,
      profile: nextProfile,
    });
  };

  const chipStyle = (on: boolean): React.CSSProperties => ({
    padding: '7px 11px',
    borderRadius: '9999px',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer',
    border: on
      ? `1.5px solid ${goldCol}`
      : isRed
        ? '1px solid rgba(224,72,62,0.34)'
        : '1px solid rgba(255,255,255,0.2)',
    background: on
      ? isRed
        ? 'rgba(224,72,62,0.25)'
        : 'rgba(247,210,106,0.2)'
      : 'transparent',
    color: on ? goldCol : isRed ? '#f08b84' : '#e2e8f0',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={np.editGpxTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 135,
        background: isRed ? 'rgba(0,0,0,0.92)' : 'rgba(3,8,22,0.82)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: '14px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          maxHeight: '88dvh',
          borderRadius: '18px',
          background: isRed ? '#140305' : '#0f172a',
          border: isRed ? '1.5px solid #e0483e' : '1.5px solid rgba(247,210,106,0.42)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Cabecera fija */}
        <div
          style={{
            padding: '14px 16px 10px',
            borderBottom: isRed ? '1px solid rgba(224,72,62,0.28)' : '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <div>
            <div className="mw-display" style={{ fontSize: '16px', fontWeight: 800, color: goldCol }}>
              {np.editGpxTitle}
            </div>
            <div className="mw-tabular" style={{ fontSize: '11.5px', color: isRed ? '#e07a73' : '#94a3b8' }}>
              {distanceKm} km · +{elevationGainM} m · {formatDurationMinutes(durationMinutes)}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={np.editGpxCancelBtn}
            style={{
              width: 34,
              height: 34,
              borderRadius: '9999px',
              border: isRed ? '1px solid rgba(224,72,62,0.4)' : '1px solid rgba(255,255,255,0.18)',
              background: 'transparent',
              color: isRed ? '#fca5a5' : '#cbd5e1',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Cuerpo scrollable */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Nombre */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 700, color: isRed ? '#fca5a5' : '#e2e8f0' }}>
              {np.routeNameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '11px',
                border: isRed ? '1px solid rgba(224,72,62,0.45)' : '1px solid rgba(255,255,255,0.22)',
                background: isRed ? '#1b0405' : 'rgba(255,255,255,0.07)',
                color: isRed ? '#fca5a5' : '#f8fafc',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: 'inherit',
              }}
            />
          </div>

          {/* Actividad registrada (<mw:activity>) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 700, color: isRed ? '#fca5a5' : '#e2e8f0' }}>
              {ap.profileSectionLabel}
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(
                [
                  { id: 'hiking', label: ap.hikingTitle },
                  { id: 'trail_running', label: ap.runningTitle },
                  { id: 'mushing_snow', label: ap.mushingTitle },
                  { id: 'ski_touring', label: ap.skiTitle },
                  { id: 'marine_night', label: ap.marineTitle },
                  { id: 'stars_aurora', label: ap.auroraTitle },
                ] as const
              ).map((opt) => {
                const on = activity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActivity(on ? undefined : opt.id)}
                    style={{
                      ...chipStyle(on),
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <NightActivityIcon activity={opt.id} size={14} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {(activity === 'mushing_snow' || activity === 'ski_touring' || (snowCover && activity !== 'marine_night')) && (
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '11.5px',
                  color: isRed ? '#fca5a5' : '#cbd5e1',
                  cursor: 'pointer',
                  marginTop: '2px',
                }}
              >
                <input
                  type="checkbox"
                  checked={snowCover}
                  onChange={(e) => setSnowCover(e.target.checked)}
                  style={{ width: 14, height: 14, accentColor: goldCol }}
                />
                <span>{ap.snowCoverToggle}</span>
              </label>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '3px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: isRed ? '#e07a73' : '#94a3b8' }}>
                {rm.intensityLabel}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {(
                  [
                    { id: 'easy', label: rm.intEasy },
                    { id: 'moderate', label: rm.intModerate },
                    { id: 'high', label: rm.intHigh },
                  ] as readonly { id: NightIntensity; label: string }[]
                ).map((opt) => {
                  const on = intensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setIntensity(on ? undefined : opt.id)}
                      style={chipStyle(on)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: isRed ? '#e07a73' : '#94a3b8', marginTop: '2px' }}>
                {rm.experienceLabel}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {(
                  [
                    { id: 'beginner', label: rm.expBeginner },
                    { id: 'intermediate', label: rm.expIntermediate },
                    { id: 'expert', label: rm.expExpert },
                  ] as readonly { id: NightExperience; label: string }[]
                ).map((opt) => {
                  const on = experience === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setExperience(on ? undefined : opt.id)}
                      style={chipStyle(on)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Resumen de datos automáticos registrados */}
          {autoChips.length > 0 && (
            <div
              style={{
                padding: '10px 11px',
                borderRadius: '12px',
                border: isRed ? '1px solid rgba(224,72,62,0.25)' : '1px solid rgba(255,255,255,0.1)',
                background: isRed ? '#180305' : 'rgba(255,255,255,0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: isRed ? '#e07a73' : '#94a3b8' }}>
                {np.editGpxAutoStatsTitle}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {autoChips.map((chip) => (
                  <span
                    key={chip}
                    className="mw-tabular"
                    style={{
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      fontSize: '11px',
                      color: isRed ? '#fca5a5' : '#cbd5e1',
                      border: isRed ? '1px solid rgba(224,72,62,0.28)' : '1px solid rgba(255,255,255,0.14)',
                    }}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Bloque 1: Valoración real */}
          <div
            style={{
              padding: '12px',
              borderRadius: '13px',
              border: isRed ? '1px solid rgba(224,72,62,0.32)' : '1px solid rgba(255,255,255,0.14)',
              background: isRed ? '#1a0405' : 'rgba(255,255,255,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 800, color: goldCol }}>
                {isDaytime ? np.myHikeTitleDay : np.myHikeTitle}
              </div>
              <div style={{ fontSize: '11px', color: isRed ? '#e07a73' : '#94a3b8', marginTop: '2px' }}>
                {isDaytime ? np.myHikeSubDay : np.myHikeSubNight}
              </div>
            </div>

            {(!isDaytime || Boolean(initialProfile?.observed.headlampUsage)) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                  {np.headlampLabel}
                </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'none', label: np.hlNone },
                      { id: 'minimal', label: np.hlMinimal },
                      { id: 'partial', label: np.hlPartial },
                      { id: 'full', label: np.hlFull },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setObsHeadlamp(obsHeadlamp === opt.id ? undefined : opt.id)}
                      style={chipStyle(obsHeadlamp === opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                {np.surfaceLabel}
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'dry', label: np.surfDry },
                    { id: 'damp', label: np.surfDamp },
                    { id: 'slippery', label: np.surfSlippery },
                    { id: 'mud', label: np.surfMud },
                    { id: 'ice_snow', label: np.surfIce },
                  ] as const
                ).map((opt) => {
                  const on = obsSurface.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setObsSurface((prev) =>
                          on ? prev.filter((s) => s !== opt.id) : [...prev, opt.id],
                        )
                      }
                      style={chipStyle(on)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                {np.ratingLabel}
              </span>
              <div style={{ display: 'inline-flex', gap: '4px' }}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (obsRating ?? 0) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setObsRating(obsRating === star ? undefined : star)}
                      aria-label={`${star} / 5`}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: '2px',
                        cursor: 'pointer',
                        color: active ? goldCol : isRed ? '#5c191a' : '#475569',
                      }}
                    >
                      <Star size={22} fill={active ? goldCol : 'none'} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                {np.editGpxObsNoteLabel}
              </span>
              <input
                type="text"
                value={obsNote}
                onChange={(e) => setObsNote(e.target.value)}
                placeholder={np.editGpxObsNotePlaceholder}
                maxLength={220}
                style={{
                  width: '100%',
                  padding: '8px 11px',
                  borderRadius: '10px',
                  border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(255,255,255,0.18)',
                  background: isRed ? '#1b0405' : 'rgba(255,255,255,0.06)',
                  color: isRed ? '#fca5a5' : '#f8fafc',
                  fontSize: '13px',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>

          {/* Bloque 2: Situaciones que pueden complicar una salida nocturna */}
          <div
            style={{
              padding: '12px',
              borderRadius: '13px',
              border: isRed ? '1px solid rgba(224,72,62,0.32)' : '1px solid rgba(255,255,255,0.14)',
              background: isRed ? '#1a0405' : 'rgba(255,255,255,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 800, color: isRed ? '#fca5a5' : '#f1f5f9' }}>
                {np.advisoryToggle}
              </div>
              <div style={{ fontSize: '11px', color: isRed ? '#e07a73' : '#94a3b8', marginTop: '2px' }}>
                {np.advisorySub}
              </div>
            </div>

            {(
              [
                { label: np.wetSlipLabel, val: advWetSlip, set: setAdvWetSlip },
                { label: np.lowVisLabel, val: advLowVis, set: setAdvLowVis },
              ] as const
            ).map((row) => (
              <div key={row.label} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                  {row.label}
                </span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'low', label: np.riskLow },
                      { id: 'moderate', label: np.riskMod },
                      { id: 'high', label: np.riskHigh },
                      { id: 'critical', label: np.riskCrit },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => row.set(row.val === r.id ? undefined : r.id)}
                      style={chipStyle(row.val === r.id)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                {np.darknessLabel}
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'open_friendly', label: np.darkOpen },
                    { id: 'mixed', label: np.darkMixed },
                    { id: 'headlamp_required', label: np.darkHeadlamp },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setAdvDarkness(advDarkness === d.id ? undefined : d.id)}
                    style={chipStyle(advDarkness === d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isRed ? '#e07a73' : '#cbd5e1' }}>
                {np.potentialLabel}
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'decent', label: np.potDecent },
                    { id: 'great', label: np.potGreat },
                    { id: 'exceptional', label: np.potExceptional },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAdvPotential(advPotential === p.id ? undefined : p.id)}
                    style={chipStyle(advPotential === p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={advNote}
              onChange={(e) => setAdvNote(e.target.value)}
              placeholder={np.advicePlaceholder}
              maxLength={220}
              style={{
                width: '100%',
                padding: '8px 11px',
                borderRadius: '10px',
                border: isRed ? '1px solid rgba(224,72,62,0.38)' : '1px solid rgba(255,255,255,0.18)',
                background: isRed ? '#1b0405' : 'rgba(255,255,255,0.06)',
                color: isRed ? '#fca5a5' : '#f8fafc',
                fontSize: '13px',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ fontSize: '11px', color: isRed ? '#e07a73' : '#94a3b8', lineHeight: 1.35 }}>
            {np.standardHint}{' '}
            <a
              href={MW_NIGHT_NAMESPACE}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: goldCol, textDecoration: 'underline' }}
            >
              {np.specLinkLabel}
            </a>
          </div>
        </div>

        {/* Pie fijo con acciones claras */}
        <div
          style={{
            padding: '10px 16px 14px',
            borderTop: isRed ? '1px solid rgba(224,72,62,0.28)' : '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              flex: 1,
              minHeight: '42px',
              borderRadius: '11px',
              border: isRed ? '1px solid rgba(224,72,62,0.42)' : '1px solid rgba(255,255,255,0.2)',
              background: 'transparent',
              color: isRed ? '#fca5a5' : '#e2e8f0',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {np.editGpxCancelBtn}
          </button>
          <button
            type="button"
            onClick={handleSave}
            style={{
              flex: 1.5,
              minHeight: '42px',
              borderRadius: '11px',
              border: 'none',
              background: goldCol,
              color: isRed ? '#0a0102' : '#081229',
              fontSize: '13.5px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {np.editGpxSaveBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
