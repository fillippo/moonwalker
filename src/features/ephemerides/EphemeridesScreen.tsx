import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, ChevronRight, Crown, Info, Lock, Search, Share2, Sparkles, Sun, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getEphemerisDetailStrings } from '@/core/i18n/ephemerisDetailStrings';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { openNativeCalendarEvent, shareNativeWalkCard } from '@/core/native/moonWalkerNative';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  searchUpcomingEphemerides,
  type EphemerisFilterKind,
  type UpcomingEphemerisHit,
} from '@/core/utils/celestialEvents';
import { buildWebcalEphemeridesUrl } from '@/core/utils/deepLink';
import {
  downloadEphemeridesTwoYearIcs,
  triggerSubtleHaptic,
} from '@/core/utils/formatters';
import { formatLocalTime, getActiveTimeZone } from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, ProBadge } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export interface EphemeridesScreenProps {
  readonly location: SavedLocation;
}

const HORIZON_OPTIONS: readonly (2 | 5 | 10)[] = [2, 5, 10];

/** Icono compacto de onda sinusoidal con horizonte para representar el Simulador */
const SimulatorWaveIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <line
      x1="2"
      y1="10.5"
      x2="18"
      y2="10.5"
      stroke="currentColor"
      strokeOpacity="0.4"
      strokeWidth="1.2"
      strokeDasharray="2 2"
    />
    <path
      d="M2.2 13.5 C 5.2 2.5, 9.2 2.5, 11.4 10.5 C 13.4 17.2, 16.4 16.8, 18.0 9.5"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="7.4" cy="5.8" r="1.9" fill="currentColor" />
  </svg>
);

export const EphemeridesScreen: React.FC<EphemeridesScreenProps> = ({ location }) => {
  const { lang, localeTag, t, v12 } = useI18n();
  const detailStrings = getEphemerisDetailStrings(lang);
  const v20 = getV20Strings(lang);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  // Filtros seleccionados en la barra compacta + consulta ejecutada
  const [selectedFilter, setSelectedFilter] = useState<EphemerisFilterKind>('all');
  const [selectedHorizon, setSelectedHorizon] = useState<2 | 5 | 10>(5);
  const [activeQuery, setActiveQuery] = useState<{
    filter: EphemerisFilterKind;
    horizon: 2 | 5 | 10;
  }>({ filter: 'all', horizon: 5 });
  const [webcalToast, setWebcalToast] = useState(false);
  const [liveCalModalOpen, setLiveCalModalOpen] = useState(false);
  const [icsImportedToast, setIcsImportedToast] = useState(false);
  const [detailHit, setDetailHit] = useState<UpcomingEphemerisHit | null>(null);

  useEffect(() => {
    if (!detailHit && !liveCalModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (liveCalModalOpen) setLiveCalModalOpen(false);
        else setDetailHit(null);
      }
    };
    const onAndroidBack = (e: Event) => {
      e.preventDefault();
      if (liveCalModalOpen) setLiveCalModalOpen(false);
      else setDetailHit(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mw-android-back', onAndroidBack);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mw-android-back', onAndroidBack);
    };
  }, [detailHit, liveCalModalOpen]);

  const handleDownloadSingleIcs = async (hit: UpcomingEphemerisHit) => {
    const title = `✨ ${hit.label} — MoonWalker`;
    const description = `${hit.label} (${hit.detail}) · ${location.name}`;
    const openedNative = await openNativeCalendarEvent({
      title,
      description,
      location: location.name,
      startUtcMs: hit.utcMs,
      endUtcMs: hit.utcMs + 60 * 60_000,
      chooserTitle: title,
    });
    if (openedNative) return;

    const start = new Date(hit.utcMs);
    const end = new Date(hit.utcMs + 60 * 60_000);
    const toIcs = (d: Date) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(2, '0')}00Z`;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MoonWalker//Ephemeris//EN',
      'BEGIN:VEVENT',
      `UID:${hit.id}@moonwalker.app`,
      `DTSTAMP:${toIcs(new Date())}`,
      `DTSTART:${toIcs(start)}`,
      `DTEND:${toIcs(end)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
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
    const text = `✨ ${hit.label} · ${location.name} (${formatFullDate(hit.utcMs)} · ${formatLocalTime(hit.utcMs, lang)}) — MoonWalker`;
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

  const handleOpenLiveCalModal = () => {
    if (!isPro) {
      openPaywall('calendar');
      return;
    }
    triggerSubtleHaptic();
    setIcsImportedToast(false);
    setLiveCalModalOpen(true);
  };

  const handleImportTwoYearIcs = async () => {
    triggerSubtleHaptic();
    const hits2y = searchUpcomingEphemerides({
      latitude: location.latitude,
      longitude: location.longitude,
      filter: 'all',
      horizonYears: 2,
      lang,
      maxResults: 40,
    });
    const res = await downloadEphemeridesTwoYearIcs(
      location,
      hits2y.map((h) => ({
        id: h.id,
        label: h.label,
        detail: h.detail,
        utcMs: h.utcMs,
        durationMinutes: h.kind === 'meteor' ? 240 : 90,
      })),
    );
    if (res !== 'empty') {
      setIcsImportedToast(true);
      setTimeout(() => setIcsImportedToast(false), 3200);
    }
  };

  const handleSubscribeWebcal = () => {
    triggerSubtleHaptic();
    const webcalUrl = buildWebcalEphemeridesUrl(location, lang, 'webcal');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(webcalUrl).catch(() => {});
    }
    setWebcalToast(true);
    setTimeout(() => setWebcalToast(false), 3200);
    if (typeof window !== 'undefined' && Capacitor.getPlatform() !== 'android') {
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
    const tz = getActiveTimeZone();
    const label = new Date(utcMs).toLocaleDateString(localeTag, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(tz ? { timeZone: tz } : {}),
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  const lockedCount =
    !isPro && results.length > BASIC_LIMITS.FREE_EPHEMERIDES_COUNT
      ? results.length - BASIC_LIMITS.FREE_EPHEMERIDES_COUNT
      : 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--mw-card-gap)',
        height: `calc(100dvh - ${linkedRoute ? 162 : 108}px - var(--mw-ad-banner-height, 0px) - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))`,
        minHeight: '380px',
        overflow: 'hidden',
      }}
    >
      {/* Cabecera y buscador fijos arriba */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--mw-card-gap)', flexShrink: 0 }}>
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
              onClick={handleOpenLiveCalModal}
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

      {/* Lista scrollable independiente de resultados */}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: '12px',
          paddingRight: '2px',
        }}
      >
      {results.length === 0 ? (
        <GlassCard padding="md">
          <div style={{ fontSize: '13px', color: 'var(--mw-text-secondary)', textAlign: 'center' }}>
            {v12.ephemEmpty}
          </div>
        </GlassCard>
      ) : (
        <div className="mw-fold-2col">
          {results.map((hit, idx) => {
            const isLocked = !isPro && idx >= BASIC_LIMITS.FREE_EPHEMERIDES_COUNT;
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
                  setDetailHit(hit);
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
                          fontSize: '11.5px',
                          fontWeight: 600,
                          color: 'var(--mw-text-secondary)',
                          marginTop: '2px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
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

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0, marginLeft: '2px' }}>
                    <button
                      type="button"
                      aria-label={detailStrings.btnSchedule}
                      title={detailStrings.btnSchedule}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerSubtleHaptic();
                        void handleDownloadSingleIcs(hit);
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '10px',
                        border: '1px solid var(--mw-border)',
                        background: 'var(--mw-surface-subtle)',
                        color: 'var(--mw-text-secondary)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <CalendarPlus size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={detailStrings.btnShare}
                      title={detailStrings.btnShare}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerSubtleHaptic();
                        void handleShareEphemeris(hit);
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '10px',
                        border: '1px solid var(--mw-border)',
                        background: 'var(--mw-surface-subtle)',
                        color: 'var(--mw-text-secondary)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Share2 size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={detailStrings.btnSimulate}
                      title={detailStrings.btnSimulate}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerSubtleHaptic();
                        openDateInSimulator(hit.dateIso, hit.utcMs);
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '10px',
                        background: 'var(--mw-gold-soft)',
                        border: '1px solid var(--mw-border-hero)',
                        color: 'var(--mw-gold)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <SimulatorWaveIcon size={16} />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
      </div>

      {/* Tarjeta emergente de detalle de la efeméride al pulsar la fila */}
      {detailHit && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={detailHit.label}
          onClick={() => setDetailHit(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 85,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px 14px',
            background: nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(3, 8, 22, 0.82)',
            backdropFilter: 'blur(9px)',
            WebkitBackdropFilter: 'blur(9px)',
            cursor: 'pointer',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '86vh',
              overflowY: 'auto',
              borderRadius: '24px',
              padding: '18px 16px 15px',
              background: nightVision
                ? '#070102'
                : 'linear-gradient(160deg, rgba(20, 32, 62, 0.98) 0%, rgba(10, 18, 38, 0.99) 100%)',
              border: `1.5px solid ${nightVision ? 'var(--mw-border-hero)' : `${detailHit.color}66`}`,
              boxShadow: nightVision
                ? '0 0 0 1px rgba(224, 72, 62, 0.25)'
                : '0 24px 64px rgba(0, 0, 0, 0.76)',
              cursor: 'default',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              animation: 'mwZoomIn 170ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Cabecera del modal */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '12px',
                    background: nightVision ? 'var(--mw-gold-soft)' : `${detailHit.color}22`,
                    border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${detailHit.color}66`}`,
                    color: nightVision ? 'var(--mw-gold)' : detailHit.color,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {detailHit.kind === 'solar_eclipse' ? <Sun size={19} /> : <Sparkles size={18} />}
                </span>
                <div style={{ minWidth: 0 }}>
                  <h2
                    className="mw-display"
                    style={{
                      margin: 0,
                      fontSize: '17px',
                      fontWeight: 800,
                      color: 'var(--mw-text-primary)',
                      lineHeight: 1.2,
                    }}
                  >
                    {detailHit.label}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                    <span
                      className="mw-tabular"
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: nightVision ? 'var(--mw-gold-soft)' : `${detailHit.color}20`,
                        border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${detailHit.color}55`}`,
                        color: nightVision ? 'var(--mw-gold)' : detailHit.color,
                      }}
                    >
                      {v12.ephemInDays(detailHit.daysFromNow)}
                    </span>
                    <span style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
                      {location.name}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailHit(null)}
                aria-label={t.common.tapOutsideToClose}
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

            {/* Datos concretos del evento */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: '13px',
                  background: 'var(--mw-surface-subtle)',
                  border: '1px solid var(--mw-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '10px',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--mw-text-secondary)' }}>
                  {detailStrings.dateTimeLabel}
                </span>
                <strong className="mw-tabular" style={{ fontSize: '13.5px', color: 'var(--mw-gold)', textAlign: 'right' }}>
                  {formatFullDate(detailHit.utcMs)} · {formatLocalTime(detailHit.utcMs, lang)}
                </strong>
              </div>

              {detailHit.detail && (
                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: '13px',
                    background: 'var(--mw-surface-subtle)',
                    border: '1px solid var(--mw-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
                    {detailStrings.detailsLabel}
                  </span>
                  <strong className="mw-tabular" style={{ fontSize: '13px', color: 'var(--mw-text-primary)' }}>
                    {detailHit.detail}
                  </strong>
                </div>
              )}

              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: '13px',
                  background: 'var(--mw-surface-subtle)',
                  border: '1px solid var(--mw-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <span style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
                  {detailStrings.visibilityLabel}
                </span>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mw-text-primary)' }}>
                  {detailHit.visibleLocally === false
                    ? detailStrings.notVisibleLocallyText
                    : detailStrings.visibleLocallyText}
                </span>
              </div>
            </div>

            {/* Explicación divulgativa de ese tipo de efeméride */}
            <div
              style={{
                padding: '11px 12px',
                borderRadius: '14px',
                background: nightVision ? 'rgba(20, 3, 4, 0.92)' : 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--mw-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: 'var(--mw-gold)',
                }}
              >
                <Info size={13} />
                <span>{detailStrings.whatItMeansTitle}</span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  lineHeight: 1.5,
                  color: 'var(--mw-text-primary)',
                }}
              >
                {detailStrings.kindDescriptions[detailHit.kind]}
              </p>
            </div>

            {/* 3 botones con texto: Agendar · Compartir · Simular > */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.15fr', gap: '8px', marginTop: '2px' }}>
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  void handleDownloadSingleIcs(detailHit);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '10px 8px',
                  borderRadius: '12px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <CalendarPlus size={14} />
                <span>{detailStrings.btnSchedule}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  void handleShareEphemeris(detailHit);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '10px 8px',
                  borderRadius: '12px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Share2 size={14} />
                <span>{detailStrings.btnShare}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  const target = detailHit;
                  setDetailHit(null);
                  openDateInSimulator(target.dateIso, target.utcMs);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  padding: '10px 10px',
                  borderRadius: '12px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold)',
                  color: nightVision ? '#0B0102' : '#081229',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <SimulatorWaveIcon size={15} />
                <span>{detailStrings.btnSimulate}</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal breve explicativo de Calendario Vivo (.ics sin URLs + webcal autoactualizable) */}
      {liveCalModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={v20.liveCalModalTitle}
          onClick={() => setLiveCalModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 94,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px 14px',
            background: nightVision ? 'rgba(0, 0, 0, 0.94)' : 'rgba(3, 8, 22, 0.85)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '410px',
              borderRadius: '22px',
              padding: '16px',
              background: nightVision
                ? '#0A0102'
                : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
              border: '1.5px solid var(--mw-border-hero)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.76)',
              display: 'flex',
              flexDirection: 'column',
              gap: '11px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <CalendarPlus size={16} color="var(--mw-gold)" />
                <h2 className="mw-display" style={{ margin: 0, fontSize: '15.5px', fontWeight: 800 }}>
                  {v20.liveCalModalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLiveCalModalOpen(false)}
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

            <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.45, color: 'var(--mw-text-primary)' }}>
              {v20.liveCalModalDesc(location.name)}
            </p>

            <button
              type="button"
              onClick={handleImportTwoYearIcs}
              style={{
                width: '100%',
                padding: '11px 12px',
                borderRadius: '12px',
                border: 'none',
                background: 'var(--mw-gold)',
                color: nightVision ? '#0B0102' : '#081229',
                fontSize: '13px',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <CalendarPlus size={14} />
              <span>{icsImportedToast ? v20.liveCalImportDone : v20.liveCalImportIcsBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleSubscribeWebcal}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-gold)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {webcalToast ? v12.webcalCopiedToast : v20.liveCalSubscribeBtn}
            </button>

            <p style={{ margin: 0, fontSize: '11px', lineHeight: 1.4, color: 'var(--mw-text-muted)' }}>
              {v20.liveCalAndroidHint}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
