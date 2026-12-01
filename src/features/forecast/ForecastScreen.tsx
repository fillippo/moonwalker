import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, Cloud, Sparkles } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { moonNightRepository, type WeatherSeriesResult } from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, RealisticMoonWidget } from '@/design_system';
import { CalendarView } from '@/features/calendar';
import type { SavedLocation } from '@/domain/models';

export interface ForecastScreenProps {
  location: SavedLocation;
  weatherResult: WeatherSeriesResult;
}

export const ForecastScreen: React.FC<ForecastScreenProps> = ({ location, weatherResult }) => {
  const { lang, t } = useI18n();
  const [mode, setMode] = useState<'7d' | 'month'>('7d');
  const settings = useMoonWalkerStore((s) => s.settings);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const sevenDaySummaries = useMemo(
    () =>
      moonNightRepository.buildMultiDaySummaries({
        latitude: location.latitude,
        longitude: location.longitude,
        daysCount: 7,
        twilightThresholdDeg: settings.twilightThresholdDeg,
        weatherResult,
      }),
    [location.latitude, location.longitude, settings.twilightThresholdDeg, weatherResult],
  );

  const bestNight = useMemo(
    () =>
      sevenDaySummaries.reduce(
        (best, curr) => (curr.averageWindowScore > best.averageWindowScore ? curr : best),
        sevenDaySummaries[0],
      ),
    [sevenDaySummaries],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div>
          <h1 className="mw-display" style={{ margin: 0, fontSize: '22px', fontWeight: 700 }}>
            {t.forecast.title}
          </h1>
          <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
            {location.name} · {t.forecast.subtitle}
          </div>
        </div>
        <NightVisionToggle compact />
      </header>

      {/* Selector segmentado 7 Días / Calendario Mensual */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px',
          padding: '4px',
          borderRadius: '14px',
          background: 'var(--mw-surface)',
          border: '1px solid var(--mw-border)',
        }}
      >
        <button
          type="button"
          onClick={() => setMode('7d')}
          style={{
            padding: '9px 12px',
            borderRadius: '10px',
            border: 'none',
            background: mode === '7d' ? 'var(--mw-gold-soft)' : 'transparent',
            color: mode === '7d' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {t.forecast.tab7d}
        </button>
        <button
          type="button"
          onClick={() => setMode('month')}
          style={{
            padding: '9px 12px',
            borderRadius: '10px',
            border: 'none',
            background: mode === 'month' ? 'var(--mw-gold-soft)' : 'transparent',
            color: mode === 'month' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <CalendarDays size={14} />
          {t.forecast.tabMonth}
        </button>
      </div>

      {mode === '7d' ? (
        <>
          {/* Carrusel horizontal rápido 7 días */}
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '4px',
            }}
          >
            {sevenDaySummaries.map((day) => {
              const meta = getScoreVisualMeta(day.averageWindowScore, nightVision, lang);
              const isSelected = day.bounds.nightDateKey === selectedDateIso;

              return (
                <button
                  key={day.bounds.nightDateKey}
                  type="button"
                  onClick={() => openDateInSimulator(day.bounds.nightDateKey)}
                  style={{
                    flex: '0 0 92px',
                    padding: '10px 8px',
                    borderRadius: '16px',
                    border: isSelected
                      ? '1px solid var(--mw-gold)'
                      : '1px solid var(--mw-border)',
                    background: isSelected ? 'var(--mw-gold-soft)' : 'var(--mw-surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--mw-text-secondary)' }}>
                    {day.dayOffset === 0
                      ? t.common.today
                      : formatLocalShortDate(day.bounds.startUtcMs, lang)}
                  </span>
                  <RealisticMoonWidget
                    phase={day.phase}
                    cloudsPercent={day.averageCloudsPercent}
                    animateAtmosphere={false}
                    size={34}
                    showGlow={false}
                  />
                  <span
                    className="mw-display mw-tabular"
                    style={{ fontSize: '16px', fontWeight: 700, color: meta.color }}
                  >
                    {day.averageWindowScore}
                  </span>
                  <span className="mw-tabular" style={{ fontSize: '10px', color: 'var(--mw-text-muted)' }}>
                    {day.illuminationPercent}% · {day.averageCloudsPercent}%☁
                  </span>
                </button>
              );
            })}
          </div>

          {/* Destacado de mejor noche de la semana */}
          {bestNight && (
            <GlassCard
              variant="hero"
              padding="sm"
              onClick={() => openDateInSimulator(bestNight.bounds.nightDateKey)}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--mw-gold)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    <Sparkles size={12} />
                    {t.forecast.bestNightWeek}
                  </div>
                  <div className="mw-display" style={{ fontSize: '15px', fontWeight: 700, marginTop: '2px' }}>
                    {bestNight.dayOffset === 0
                      ? t.forecast.tonight
                      : formatLocalShortDate(bestNight.bounds.startUtcMs, lang)}{' '}
                    · Score {bestNight.averageWindowScore}/100
                  </div>
                </div>
                <ChevronRight size={16} color="var(--mw-gold)" />
              </div>
            </GlassCard>
          )}

          {/* Lista detallada 7 días */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sevenDaySummaries.map((day) => {
              const meta = getScoreVisualMeta(day.averageWindowScore, nightVision, lang);

              return (
                <GlassCard
                  key={day.bounds.nightDateKey}
                  padding="sm"
                  onClick={() => openDateInSimulator(day.bounds.nightDateKey)}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <RealisticMoonWidget
                        phase={day.phase}
                        cloudsPercent={day.averageCloudsPercent}
                        animateAtmosphere={false}
                        size={42}
                        showGlow={false}
                      />
                      <div>
                        <div className="mw-display" style={{ fontSize: '14.5px', fontWeight: 700 }}>
                          {day.dayOffset === 0
                            ? t.common.today
                            : formatLocalShortDate(day.bounds.startUtcMs, lang)}
                        </div>
                        <div
                          className="mw-tabular"
                          style={{
                            fontSize: '12px',
                            color: 'var(--mw-text-secondary)',
                            marginTop: '2px',
                          }}
                        >
                          {day.optimalWindow
                            ? `${formatLocalTime(day.optimalWindow.startUtcMs, lang)}–${formatLocalTime(day.optimalWindow.endUtcMs, lang)} (${formatDurationMinutes(day.optimalWindow.durationMinutes)})`
                            : t.common.noWindow}
                        </div>
                        <div
                          className="mw-tabular"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '11px',
                            color: 'var(--mw-text-muted)',
                            marginTop: '2px',
                          }}
                        >
                          <span>
                            {t.phases[day.phaseName]} ({day.illuminationPercent}%)
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <Cloud size={11} /> {day.averageCloudsPercent}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          className="mw-display mw-tabular"
                          style={{ fontSize: '20px', fontWeight: 700, color: meta.color, lineHeight: 1 }}
                        >
                          {day.averageWindowScore}
                        </div>
                        <div style={{ fontSize: '10px', fontWeight: 600, color: meta.color }}>
                          {meta.shortLabel}
                        </div>
                      </div>
                      <ChevronRight size={15} color="var(--mw-text-muted)" />
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      ) : (
        <CalendarView location={location} weatherResult={weatherResult} />
      )}
    </div>
  );
};
