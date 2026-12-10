import React, { useMemo, useState } from 'react';
import { CalendarPlus, ChevronRight, Crown, Lock, Search, Share2, Sparkles, Sun } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { shareNativeWalkCard } from '@/core/native/moonWalkerNative';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  searchUpcomingEphemerides,
  type EphemerisFilterKind,
  type UpcomingEphemerisHit,
} from '@/core/utils/celestialEvents';
import { buildMoonWalkerDeepLink, buildWebcalEphemeridesUrl } from '@/core/utils/deepLink';
import { triggerSubtleHaptic } from '@/core/utils/formatters';
import { formatLocalTime } from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, ProBadge } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export interface EphemeridesScreenProps {
  readonly location: SavedLocation;
}

const HORIZON_OPTIONS: readonly (2 | 5 | 10)[] = [2, 5, 10];

export const EphemeridesScreen: React.FC<EphemeridesScreenProps> = ({ location }) => {
  const { lang, localeTag, v12 } = useI18n();
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  // Filtros seleccionados en la barra compacta + consulta ejecutada
  const [selectedFilter, setSelectedFilter] = useState<EphemerisFilterKind>('all');
  const [selectedHorizon, setSelectedHorizon] = useState<2 | 5 | 10>(5);
  const [activeQuery, setActiveQuery] = useState<{
    filter: EphemerisFilterKind;
    horizon: 2 | 5 | 10;
  }>({ filter: 'all', horizon: 5 });
  const [webcalToast, setWebcalToast] = useState(false);

  const handleDownloadSingleIcs = (hit: UpcomingEphemerisHit) => {
    const start = new Date(hit.utcMs);
    const end = new Date(hit.utcMs + 60 * 60_000);
    const toIcs = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(2, '0')}00Z`;
    const link = buildMoonWalkerDeepLink({
      latitude: location.latitude,
      longitude: location.longitude,
      name: location.name,
      region: location.region,
      dateIso: hit.dateIso,
      utcMs: hit.utcMs,
    });
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MoonWalker//Ephemeris//EN',
      'BEGIN:VEVENT',
      `UID:${hit.id}@moonwalker.app`,
      `DTSTAMP:${toIcs(new Date())}`,
      `DTSTART:${toIcs(start)}`,
      `DTEND:${toIcs(end)}`,
      `SUMMARY:${hit.label} — MoonWalker`,
      `DESCRIPTION:${hit.label} (${hit.detail})\\n${link}`,
      `LOCATION:${location.name}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moonwalker-${hit.dateIso}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShareEphemeris = async (hit: UpcomingEphemerisHit) => {
    const link = buildMoonWalkerDeepLink({
      latitude: location.latitude,
      longitude: location.longitude,
      name: location.name,
      region: location.region,
      dateIso: hit.dateIso,
      utcMs: hit.utcMs,
    });
    const text = `✨ ${hit.label} · ${location.name} (${formatFullDate(hit.utcMs)} · ${formatLocalTime(hit.utcMs, lang)})\n${link}`;
    if (Capacitor.isNativePlatform()) {
      await shareNativeWalkCard({ title: `MoonWalker · ${hit.label}`, text });
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `MoonWalker · ${hit.label}`, text });
        return;
      } catch {
        // fallback clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  const handleSubscribeWebcal = () => {
    if (!isPro) {
      openPaywall('calendar');
      return;
    }
    triggerSubtleHaptic();
    const webcalUrl = buildWebcalEphemeridesUrl(location, lang, 'webcal');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(webcalUrl).catch(() => {});
    }
    setWebcalToast(true);
    setTimeout(() => setWebcalToast(false), 3000);
    if (typeof window !== 'undefined') {
      window.location.href = webcalUrl;
    }
  };

  const filterChips: ReadonlyArray<{ id: EphemerisFilterKind; label: string }> = [
    { id: 'all', label: v12.ephemFilterAll },
    { id: 'solar_eclipse', label: v12.ephemFilterSolar },
    { id: 'lunar_eclipse', label: v12.ephemFilterLunar },
    { id: 'supermoon', label: v12.ephemFilterSupermoon },
    { id: 'meteor', label: v12.ephemFilterMeteor },
    { id: 'season', label: v12.ephemFilterSeason },
  ];

  const handleRunSearch = (
    nextFilter: EphemerisFilterKind = selectedFilter,
    nextHorizon: 2 | 5 | 10 = selectedHorizon,
  ) => {
    triggerSubtleHaptic();
    setSelectedFilter(nextFilter);
    setSelectedHorizon(nextHorizon);
    setActiveQuery({ filter: nextFilter, horizon: nextHorizon });
  };

  const results = useMemo<readonly UpcomingEphemerisHit[]>(
    () =>
      searchUpcomingEphemerides({
        latitude: location.latitude,
        longitude: location.longitude,
        filter: activeQuery.filter,
        horizonYears: activeQuery.horizon,
        lang,
        maxResults: 14,
      }),
    [location.latitude, location.longitude, activeQuery.filter, activeQuery.horizon, lang],
  );

  const formatFullDate = (utcMs: number): string => {
    const label = new Date(utcMs).toLocaleDateString(localeTag, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  const lockedCount = !isPro && results.length > 1 ? results.length - 1 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1 className="mw-display" style={{ margin: 0, fontSize: '21px', fontWeight: 700 }}>
            {v12.ephemTitle}
          </h1>
          <div
            style={{
              fontSize: '12px',
              color: 'var(--mw-text-secondary)',
              marginTop: '2px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {location.name} · {v12.ephemSubtitle}
          </div>
        </div>
        <NightVisionToggle compact />
      </header>

      {/* Buscador compacto y ligero (sin ocupar espacio innecesario) */}
      <GlassCard padding="sm">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          {filterChips.map((chip) => {
            const active = selectedFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleRunSearch(chip.id, selectedHorizon)}
                style={{
                  padding: '5px 9px',
                  borderRadius: '9999px',
                  border: active
                    ? '1px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '8px',
            paddingTop: '8px',
            borderTop: '1px solid var(--mw-border)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            {HORIZON_OPTIONS.map((yr) => {
              const active = selectedHorizon === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => handleRunSearch(selectedFilter, yr)}
                  style={{
                    padding: '5px 7px',
                    borderRadius: '9px',
                    border: active
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid var(--mw-border)',
                    background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                    color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                  }}
                >
                  {v12.ephemHorizonYears(yr)}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0, marginLeft: 'auto' }}>
            <button
              type="button"
              onClick={handleSubscribeWebcal}
              title={v12.webcalSubscribeBtn}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 8px',
                borderRadius: '10px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: isPro ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                fontSize: '11px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {isPro ? <CalendarPlus size={12} /> : <Lock size={11} color="var(--mw-gold)" />}
              <span>{webcalToast ? v12.webcalCopiedToast : v12.webcalSubscribeBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => handleRunSearch(selectedFilter, selectedHorizon)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                borderRadius: '10px',
                border: 'none',
                background: 'var(--mw-gold)',
                color: nightVision ? '#0B0102' : '#081229',
                fontSize: '11.5px',
                fontWeight: 800,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Search size={12} />
              <span>{v12.ephemSearchBtn}</span>
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Aviso discreto en plan Básico indicando que el 1.er resultado es abierto y el resto requiere Pro */}
      {lockedCount > 0 && (
        <button
          type="button"
          onClick={() => openPaywall('calendar')}
          style={{
            width: '100%',
            padding: '7px 10px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border-hero)',
            background: 'var(--mw-gold-soft)',
            color: 'var(--mw-gold)',
            fontSize: '11.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Crown size={13} style={{ flexShrink: 0 }} />
            <span>{v12.ephemBasicNotice(lockedCount)}</span>
          </span>
          <ChevronRight size={14} style={{ flexShrink: 0 }} />
        </button>
      )}

      {/* Lista de resultados */}
      {results.length === 0 ? (
        <GlassCard padding="md">
          <div style={{ fontSize: '13px', color: 'var(--mw-text-secondary)', textAlign: 'center' }}>
            {v12.ephemEmpty}
          </div>
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {results.map((hit, idx) => {
            const isLocked = !isPro && idx > 0;
            const accent = nightVision ? 'var(--mw-gold)' : hit.color;

            if (isLocked) {
              // Resultado bloqueado en plan Básico: NUNCA muestra fecha ni hora real
              return (
                <GlassCard
                  key={`locked-${idx}`}
                  padding="sm"
                  onClick={() => openPaywall('calendar')}
                  style={{ opacity: 0.76 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '10px',
                          background: 'var(--mw-surface-subtle)',
                          border: '1px solid var(--mw-border)',
                          color: 'var(--mw-gold)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Lock size={14} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          className="mw-display"
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: 'var(--mw-text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {hit.lockedCategoryLabel}
                        </div>
                        <div
                          className="mw-tabular"
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--mw-text-muted)',
                            marginTop: '2px',
                          }}
                        >
                          •• ••• •••• · ••:•• — {v12.ephemLockedDateMask}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                      <ProBadge compact />
                      <ChevronRight size={14} color="var(--mw-gold)" />
                    </div>
                  </div>
                </GlassCard>
              );
            }

            return (
              <GlassCard
                key={hit.id}
                variant={idx === 0 ? 'hero' : 'default'}
                padding="sm"
                onClick={() => {
                  triggerSubtleHaptic();
                  openDateInSimulator(hit.dateIso, hit.utcMs);
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '10px',
                        background: nightVision ? 'var(--mw-gold-soft)' : `${hit.color}1F`,
                        border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${hit.color}55`}`,
                        color: accent,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {hit.kind === 'solar_eclipse' ? <Sun size={15} /> : <Sparkles size={14} />}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span
                          className="mw-display"
                          style={{
                            fontSize: '14px',
                            fontWeight: 700,
                            color: 'var(--mw-text-primary)',
                          }}
                        >
                          {hit.label}
                        </span>
                        <span
                          className="mw-tabular"
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '9999px',
                            background: 'var(--mw-surface-subtle)',
                            border: '1px solid var(--mw-border)',
                            color: accent,
                          }}
                        >
                          {v12.ephemInDays(hit.daysFromNow)}
                        </span>
                      </div>
                      <div
                        className="mw-tabular"
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--mw-text-secondary)',
                          marginTop: '2px',
                        }}
                      >
                        {formatFullDate(hit.utcMs)} · {formatLocalTime(hit.utcMs, lang)}
                        {hit.detail && !hit.detail.includes(formatLocalTime(hit.utcMs, lang))
                          ? ` · ${hit.detail}`
                          : hit.kind === 'solar_eclipse'
                            ? ` · ${hit.detail.split('·')[0].trim()}`
                            : ''}
                      </div>
                      {hit.visibleLocally === false && (
                        <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '1px' }}>
                          {v12.ephemBelowHorizonNote}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                    <button
                      type="button"
                      aria-label={v12.ephemDownloadIcsAria}
                      title={v12.ephemDownloadIcsAria}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerSubtleHaptic();
                        handleDownloadSingleIcs(hit);
                      }}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '9px',
                        border: '1px solid var(--mw-border)',
                        background: 'var(--mw-surface-subtle)',
                        color: 'var(--mw-text-secondary)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <CalendarPlus size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={v12.ephemShareAria}
                      title={v12.ephemShareAria}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerSubtleHaptic();
                        void handleShareEphemeris(hit);
                      }}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '9px',
                        border: '1px solid var(--mw-border)',
                        background: 'var(--mw-surface-subtle)',
                        color: 'var(--mw-text-secondary)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Share2 size={12} />
                    </button>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '5px 9px',
                        borderRadius: '10px',
                        background: 'var(--mw-gold-soft)',
                        border: '1px solid var(--mw-border-hero)',
                        color: 'var(--mw-gold)',
                        fontSize: '11px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span>{v12.ephemJumpBtn}</span>
                      <ChevronRight size={12} />
                    </span>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
