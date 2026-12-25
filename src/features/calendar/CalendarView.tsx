import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Crown, Lock, X, ZoomIn } from 'lucide-react';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { moonNightRepository, type WeatherSeriesResult } from '@/core/network';
import { parseLocalDateIso, useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  getCelestialEventsForNight,
  getPrimaryEphemerisJumpUtcMs,
  type CelestialEvent,
} from '@/core/utils/celestialEvents';
import { getCalendarDayOffsetFromToday } from '@/core/utils/timeUtils';
import { GlassCard, RealisticMoonWidget } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export interface CalendarViewProps {
  location: SavedLocation;
  weatherResult: WeatherSeriesResult;
  /** Segundos restantes del minuto diario gratuito en plan Básico (null en Pro) */
  trialRemainingSec?: number | null;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  location,
  weatherResult,
  trialRemainingSec = null,
}) => {
  const { lang, localeTag, t, v12 } = useI18n();
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-11
  const [eventsZoomOpen, setEventsZoomOpen] = useState(false);

  const canJumpToDate = (dateIso: string): boolean => {
    if (isPro) return true;
    const offset = getCalendarDayOffsetFromToday(parseLocalDateIso(dateIso).getTime());
    return offset >= 0 && offset < BASIC_LIMITS.FORECAST_FREE_DAYS;
  };

  const handleSelectDate = (dateIso: string, jumpUtcMs?: number | null) => {
    if (!canJumpToDate(dateIso)) {
      openPaywall('calendar');
      return;
    }
    setEventsZoomOpen(false);
    openDateInSimulator(dateIso, jumpUtcMs ?? null);
  };

  useEffect(() => {
    if (!eventsZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEventsZoomOpen(false);
    };
    const onAndroidBack = (e: Event) => {
      e.preventDefault();
      setEventsZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mw-android-back', onAndroidBack);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mw-android-back', onAndroidBack);
    };
  }, [eventsZoomOpen]);

  const settings = useMoonWalkerStore((s) => s.settings);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const monthTitle = useMemo(() => {
    const label = new Date(year, month, 1).toLocaleDateString(localeTag, {
      month: 'long',
      year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [year, month, localeTag]);

  const { leadingBlanks, days } = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1, 15, 0, 0);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Lunes = 0 .. Domingo = 6
    const jsDay = firstOfMonth.getDay();
    const blanks = jsDay === 0 ? 6 : jsDay - 1;

    const summaries = moonNightRepository.buildMultiDaySummaries({
      latitude: location.latitude,
      longitude: location.longitude,
      startDate: firstOfMonth,
      daysCount: daysInMonth,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      weatherResult,
    });

    return {
      leadingBlanks: blanks,
      days: summaries.map((sum, idx) => {
        const midUtcMs = (sum.bounds.startUtcMs + sum.bounds.endUtcMs) / 2;
        const events = getCelestialEventsForNight({
          dateIso: sum.bounds.nightDateKey,
          midNightUtcMs: midUtcMs,
          latitude: location.latitude,
          longitude: location.longitude,
          prefs: settings.celestialEvents,
          lang,
        });
        return {
          dayNumber: idx + 1,
          dateIso: sum.bounds.nightDateKey,
          summary: sum,
          events,
        };
      }),
    };
  }, [
    year,
    month,
    location.latitude,
    location.longitude,
    settings.twilightThresholdDeg,
    settings.celestialEvents,
    lang,
    weatherResult,
  ]);

  const monthEvents = useMemo<Array<{ dayNumber: number; dateIso: string; event: CelestialEvent }>>(
    () =>
      days.flatMap((d) =>
        d.events.map((event) => ({
          dayNumber: d.dayNumber,
          dateIso: d.dateIso,
          event,
        })),
      ),
    [days],
  );

  // En plan Básico se permite navegar libremente entre meses mientras dure la cuota diaria de 3 min
  // (tocar un día fuera de los 3 días gratis sigue abriendo MoonWalker Pro).
  const prevMonth = () => {
    if (!isPro && trialRemainingSec !== null && trialRemainingSec <= 0) {
      openPaywall('calendar');
      return;
    }
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (!isPro && trialRemainingSec !== null && trialRemainingSec <= 0) {
      openPaywall('calendar');
      return;
    }
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <GlassCard padding="md">
      {/* Banda discreta de prueba gratuita de 1 min/día en plan Básico */}
      {!isPro && trialRemainingSec !== null && (
        <div
          className="mw-tabular"
          style={{
            marginBottom: '10px',
            padding: '6px 10px',
            borderRadius: '11px',
            background: 'var(--mw-gold-soft)',
            border: '1px solid var(--mw-border-hero)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'var(--mw-gold)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={12} />
            {`${String(Math.floor(Math.max(0, trialRemainingSec) / 60)).padStart(2, '0')}:${String(Math.max(0, trialRemainingSec) % 60).padStart(2, '0')}`}
          </span>
          <button
            type="button"
            onClick={() => openPaywall('calendar')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '9999px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: nightVision ? '#0B0102' : '#081229',
              fontSize: '10.5px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Crown size={10} />
            <span>{t.pro.badge}</span>
          </button>
        </div>
      )}

      {/* Cabecera del mes */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
        }}
      >
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Mes anterior"
          style={{
            position: 'relative',
            width: 34,
            height: 34,
            borderRadius: '10px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <ChevronLeft size={16} />
        </button>

        <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
          {monthTitle}
        </span>

        <button
          type="button"
          onClick={nextMonth}
          aria-label="Mes siguiente"
          style={{
            position: 'relative',
            width: 34,
            height: 34,
            borderRadius: '10px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Días de la semana */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: '4px',
          marginBottom: '6px',
          textAlign: 'center',
          fontSize: '11px',
          fontWeight: 600,
          color: 'var(--mw-text-muted)',
        }}
      >
        {t.weekdaysShort.map((w, idx) => (
          <div key={idx}>{w}</div>
        ))}
      </div>

      {/* Cuadrícula mensual codificada por colores */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: '5px',
        }}
      >
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`blank-${i}`} />
        ))}

        {days.map(({ dayNumber, dateIso, summary, events }) => {
          const meta = getScoreVisualMeta(summary.averageWindowScore, nightVision, lang);
          const isSelected = dateIso === selectedDateIso;
          const dayOffset = getCalendarDayOffsetFromToday(parseLocalDateIso(dateIso).getTime());
          const isToday = dayOffset === 0;
          const isProLocked = !isPro && dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS;
          const isPastLocked = !isPro && dayOffset < 0;
          const isLocked = isProLocked || isPastLocked;
          const primaryEventJumpMs = getPrimaryEphemerisJumpUtcMs(events);
          const todayBlueBorder = nightVision ? '#FF6B61' : '#38BDF8';
          const todayBlueBg = nightVision
            ? 'rgba(224, 72, 62, 0.16)'
            : 'rgba(56, 189, 248, 0.15)';

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => handleSelectDate(dateIso, primaryEventJumpMs)}
              title={
                isLocked
                  ? `${dayNumber} · ${t.pro.lockedForecastHint}`
                  : `${dayNumber} · ${t.home.scoreBreakdown} ${summary.averageWindowScore}/100 · ${summary.illuminationPercent}% ${t.common.lightShort}${events.length > 0 ? ` · ${events.map((e) => e.label).join(', ')}` : ''}`
              }
              style={{
                padding: '5px 2px',
                borderRadius: '11px',
                border: isLocked
                  ? '1px solid var(--mw-border)'
                  : isSelected
                    ? '1.5px solid var(--mw-gold)'
                    : isToday
                      ? `1.5px solid ${todayBlueBorder}`
                      : `1px solid ${meta.color}40`,
                boxShadow:
                  !isLocked && isSelected && isToday
                    ? nightVision
                      ? 'inset 0 0 0 1.5px rgba(255, 107, 97, 0.78)'
                      : 'inset 0 0 0 1.5px rgba(56, 189, 248, 0.92)'
                    : !isLocked && isToday
                      ? nightVision
                        ? 'none'
                        : '0 0 0 1px rgba(56, 189, 248, 0.25)'
                      : undefined,
                background: isLocked
                  ? 'var(--mw-surface-subtle)'
                  : isSelected
                    ? 'var(--mw-gold-soft)'
                    : isToday
                      ? todayBlueBg
                      : meta.glowColor,
                opacity: isProLocked ? 0.62 : isPastLocked ? 0.45 : 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                cursor: 'pointer',
              }}
            >
              <span
                className="mw-tabular"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: isLocked
                    ? 'var(--mw-text-muted)'
                    : isToday
                      ? nightVision
                        ? 'var(--mw-gold)'
                        : '#7DD3FC'
                      : 'var(--mw-text-primary)',
                  lineHeight: 1.1,
                }}
              >
                {dayNumber}
              </span>
              <RealisticMoonWidget
                phase={summary.phase}
                cloudsPercent={isLocked ? 0 : summary.hasRealWeather ? summary.averageCloudsPercent : 0}
                animateAtmosphere={false}
                showGlow={false}
                showCloudyPhaseContour
                size={18}
              />
              {isProLocked ? (
                <span
                  style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '1px',
                    color: 'var(--mw-gold)',
                    fontSize: '7.5px',
                    fontWeight: 800,
                    lineHeight: 1,
                    marginTop: '1px',
                  }}
                >
                  <Lock size={10} />
                  <span>{t.pro.badge}</span>
                </span>
              ) : isPastLocked ? (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: 'var(--mw-text-muted)',
                    marginTop: '2px',
                  }}
                >
                  <Lock size={9} />
                </span>
              ) : (
                <>
                  <span
                    className="mw-tabular"
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: meta.color,
                      lineHeight: 1,
                    }}
                  >
                    {summary.averageWindowScore}
                  </span>
                  <span
                    className="mw-tabular"
                    style={{
                      fontSize: '8.5px',
                      color: 'var(--mw-text-secondary)',
                      lineHeight: 1,
                    }}
                  >
                    {summary.illuminationPercent}%
                  </span>
                </>
              )}
              {events.length > 0 && (
                <div style={{ display: 'flex', gap: '2px', marginTop: '1px' }}>
                  {events.slice(0, 3).map((ev, i) => (
                    <span
                      key={i}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '9999px',
                        background: nightVision ? 'var(--mw-gold)' : ev.color,
                      }}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {monthEvents.length > 0 && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setEventsZoomOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setEventsZoomOpen(true);
            }
          }}
          style={{
            marginTop: '12px',
            padding: '10px',
            borderRadius: '14px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--mw-gold)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              {v12.monthEventsTitle}
            </span>
            <ZoomIn size={13} style={{ color: 'var(--mw-gold)', opacity: 0.72, flexShrink: 0 }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {monthEvents.map((item, idx) => (
              <button
                key={`${item.dateIso}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectDate(item.dateIso, item.event.jumpUtcMs ?? null);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 9px',
                  borderRadius: '9999px',
                  border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${item.event.color}55`}`,
                  background: 'var(--mw-surface)',
                  color: 'var(--mw-text-primary)',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '9999px',
                    background: nightVision ? 'var(--mw-gold)' : item.event.color,
                  }}
                />
                <span>
                  {item.dayNumber} · {item.event.label} ({item.event.detail})
                </span>
                {!canJumpToDate(item.dateIso) && (
                  <Lock size={9} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Zoom interactivo de eventos destacados del mes: permite seleccionar cualquier evento desde el zoom */}
      {eventsZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={v12.monthEventsTitle}
          onClick={() => setEventsZoomOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 86,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '18px 14px',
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
              maxHeight: '82vh',
              overflowY: 'auto',
              borderRadius: '24px',
              padding: '18px 16px 14px',
              background: nightVision
                ? '#080102'
                : 'linear-gradient(155deg, rgba(22, 34, 64, 0.98) 0%, rgba(11, 20, 42, 0.98) 100%)',
              border: `1.5px solid ${nightVision ? 'var(--mw-border-hero)' : 'rgba(247, 210, 106, 0.36)'}`,
              boxShadow: nightVision ? 'none' : '0 24px 64px rgba(0, 0, 0, 0.72)',
              cursor: 'default',
              animation: 'mwZoomIn 170ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <div>
                <div className="mw-display" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--mw-gold)' }}>
                  {v12.monthEventsTitle}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                  {monthTitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEventsZoomOpen(false)}
                aria-label={t.common.tapOutsideToClose}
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
                }}
              >
                <X size={17} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {monthEvents.map((item, idx) => (
                <button
                  key={`zoom-${item.dateIso}-${idx}`}
                  type="button"
                  onClick={() => handleSelectDate(item.dateIso, item.event.jumpUtcMs ?? null)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '12px 13px',
                    borderRadius: '15px',
                    border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${item.event.color}55`}`,
                    background: 'var(--mw-surface-subtle)',
                    color: 'var(--mw-text-primary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '9999px',
                        background: nightVision ? 'var(--mw-gold)' : item.event.color,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="mw-display" style={{ fontSize: '16px', fontWeight: 700, lineHeight: 1.25 }}>
                        {item.event.label}
                      </div>
                      <div className="mw-tabular" style={{ fontSize: '13px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                        {item.dayNumber} {monthTitle} · {item.event.detail}
                      </div>
                    </div>
                  </div>
                  {canJumpToDate(item.dateIso) ? (
                    <ChevronRight size={17} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                  ) : (
                    <Lock size={15} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                  )}
                </button>
              ))}
            </div>

            <div
              style={{
                marginTop: '14px',
                paddingTop: '9px',
                borderTop: '1px solid var(--mw-border)',
                fontSize: '11.5px',
                color: 'var(--mw-text-muted)',
                textAlign: 'center',
              }}
            >
              {t.common.tapOutsideToClose}
            </div>
          </div>
        </div>
      )}

      <p
        style={{
          margin: '12px 0 0',
          fontSize: '11.5px',
          color: 'var(--mw-text-secondary)',
          lineHeight: 1.4,
        }}
      >
        {t.forecast.calendarNote}
      </p>
    </GlassCard>
  );
};
