import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { moonNightRepository, type WeatherSeriesResult } from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { getCelestialEventsForNight, type CelestialEvent } from '@/core/utils/celestialEvents';
import { GlassCard } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export interface CalendarViewProps {
  location: SavedLocation;
  weatherResult: WeatherSeriesResult;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ location, weatherResult }) => {
  const { lang, localeTag, t, v12 } = useI18n();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-11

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

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <GlassCard padding="md">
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

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => openDateInSimulator(dateIso)}
              title={`${dayNumber} · Score ${summary.averageWindowScore}/100 · ${summary.illuminationPercent}% ${t.common.lightShort}${events.length > 0 ? ` · ${events.map((e) => e.label).join(', ')}` : ''}`}
              style={{
                padding: '6px 2px',
                borderRadius: '11px',
                border: isSelected
                  ? '1px solid var(--mw-gold)'
                  : `1px solid ${meta.color}40`,
                background: isSelected ? 'var(--mw-gold-soft)' : meta.glowColor,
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
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--mw-text-primary)',
                  lineHeight: 1.1,
                }}
              >
                {dayNumber}
              </span>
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
                  fontSize: '9px',
                  color: 'var(--mw-text-secondary)',
                  lineHeight: 1,
                }}
              >
                {summary.illuminationPercent}%
              </span>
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
          style={{
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid var(--mw-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mw-gold)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {v12.monthEventsTitle}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {monthEvents.map((item, idx) => (
              <button
                key={`${item.dateIso}-${idx}`}
                type="button"
                onClick={() => openDateInSimulator(item.dateIso)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 9px',
                  borderRadius: '9999px',
                  border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${item.event.color}55`}`,
                  background: 'var(--mw-surface-subtle)',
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
              </button>
            ))}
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
