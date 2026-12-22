import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, Cloud, Crown, Lock, Radar, Sparkles } from 'lucide-react';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { moonNightRepository, type WeatherSeriesResult } from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import {
  getCelestialEventsForNight,
  getPrimaryEphemerisJumpUtcMs,
  type CelestialEvent,
} from '@/core/utils/celestialEvents';
import { findNextMagicNight } from '@/core/utils/magicNightFinder';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
  resolveLocationTimeZone,
} from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, ProBadge, RealisticMoonWidget } from '@/design_system';
import { CalendarView } from '@/features/calendar';
import type { SavedLocation } from '@/domain/models';

export interface ForecastScreenProps {
  location: SavedLocation;
  weatherResult: WeatherSeriesResult;
}

export const ForecastScreen: React.FC<ForecastScreenProps> = ({ location, weatherResult }) => {
  const { lang, t, v12 } = useI18n();
  const [weekendsOnly, setWeekendsOnly] = useState<boolean>(false);
  const settings = useMoonWalkerStore((s) => s.settings);
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const mode = settings.forecastViewMode ?? '7d';
  const setMode = (next: '7d' | 'month') => updateSettings({ forecastViewMode: next });
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const monthTabActiveUntilUtcMs = useEntitlementsStore((s) => s.monthTabActiveUntilUtcMs);
  const startMonthTrial = useEntitlementsStore((s) => s.startMonthTrial);
  const canStartMonthTrial = useEntitlementsStore((s) => s.canStartMonthTrial);
  const getMonthTrialRemainingSeconds = useEntitlementsStore(
    (s) => s.getMonthTrialRemainingSeconds,
  );
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const [monthClockMs, setMonthClockMs] = useState<number>(() => Date.now());

  // En plan Básico, al entrar en la pestaña Mes se desbloquea automáticamente 1 min/día
  useEffect(() => {
    if (isPro || mode !== 'month') return;
    const now = Date.now();
    if (getMonthTrialRemainingSeconds(now) <= 0 && canStartMonthTrial(now)) {
      startMonthTrial(now);
      setMonthClockMs(now);
    }
  }, [isPro, mode, getMonthTrialRemainingSeconds, canStartMonthTrial, startMonthTrial]);

  // Cuenta atrás de 1s mientras dure el minuto gratuito diario en la pestaña Mes
  useEffect(() => {
    if (isPro || mode !== 'month' || !monthTabActiveUntilUtcMs) return;
    if (Date.now() >= monthTabActiveUntilUtcMs) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      setMonthClockMs(now);
      if (now >= monthTabActiveUntilUtcMs) {
        clearInterval(id);
        openPaywall('calendar');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isPro, mode, monthTabActiveUntilUtcMs, openPaywall]);

  const monthTrialRemainingSec = isPro ? Infinity : getMonthTrialRemainingSeconds(monthClockMs);
  const monthTabUnlocked = isPro || monthTrialRemainingSec > 0;

  const locationTimeZone = resolveLocationTimeZone(location);
  const sevenDaySummaries = useMemo(
    () =>
      moonNightRepository.buildMultiDaySummaries({
        latitude: location.latitude,
        longitude: location.longitude,
        daysCount: 7,
        twilightThresholdDeg: settings.twilightThresholdDeg,
        timeZone: locationTimeZone,
        weatherResult,
      }),
    [location.latitude, location.longitude, locationTimeZone, settings.twilightThresholdDeg, weatherResult],
  );

  // Efemérides celestes de los próximos 7 días (para posicionar el simulador en la hora exacta al pulsar el día)
  const sevenDayEventsMap = useMemo(() => {
    const map = new Map<string, readonly CelestialEvent[]>();
    for (const day of sevenDaySummaries) {
      const midUtcMs = (day.bounds.startUtcMs + day.bounds.endUtcMs) / 2;
      const evs = getCelestialEventsForNight({
        dateIso: day.bounds.nightDateKey,
        midNightUtcMs: midUtcMs,
        latitude: location.latitude,
        longitude: location.longitude,
        prefs: settings.celestialEvents,
        lang,
      });
      if (evs.length > 0) {
        map.set(day.bounds.nightDateKey, evs);
      }
    }
    return map;
  }, [sevenDaySummaries, location.latitude, location.longitude, settings.celestialEvents, lang]);

  const handleOpenDay = (dayOffset: number, dateKey: string) => {
    if (!isPro && dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS) {
      openPaywall('forecast_7d');
      return;
    }
    const dayEvents = sevenDayEventsMap.get(dateKey) ?? [];
    const ephemerisJumpUtcMs = getPrimaryEphemerisJumpUtcMs(dayEvents);
    openDateInSimulator(dateKey, ephemerisJumpUtcMs);
  };

  const bestNight = useMemo(
    () =>
      sevenDaySummaries.reduce(
        (best, curr) => (curr.averageWindowScore > best.averageWindowScore ? curr : best),
        sevenDaySummaries[0],
      ),
    [sevenDaySummaries],
  );

  // 2.2 Radar "Próxima Noche Mágica" (con filtro opcional Solo fines de semana)
  const magicNight = useMemo(
    () =>
      findNextMagicNight({
        latitude: location.latitude,
        longitude: location.longitude,
        twilightThresholdDeg: settings.twilightThresholdDeg,
        weatherResult,
        minScore: 75,
        weekendsOnly,
        maxDays: 35,
        timeZone: location.timeZone,
      }),
    [location.latitude, location.longitude, location.timeZone, settings.twilightThresholdDeg, weatherResult, weekendsOnly],
  );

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
      {/* Cabecera fija: título + selector 7d/Mes + carrusel de lunas */}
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
              {t.forecast.title}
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
              {location.name} · {t.forecast.subtitle}
            </div>
          </div>
          <NightVisionToggle compact />
        </header>

        {/* Selector segmentado 7 Días / Calendario Mensual — fijo en cabecera */}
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
              padding: '8px 6px',
              borderRadius: '10px',
              border: 'none',
              background: mode === '7d' ? 'var(--mw-gold-soft)' : 'transparent',
              color: mode === '7d' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: 'clamp(11.5px, 3.1vw, 13px)',
              fontWeight: 700,
              lineHeight: 1.2,
              minWidth: 0,
              cursor: 'pointer',
            }}
          >
            {t.forecast.tab7d}
          </button>
          <button
            type="button"
            onClick={() => setMode('month')}
            style={{
              padding: '8px 6px',
              borderRadius: '10px',
              border: 'none',
              background: mode === 'month' ? 'var(--mw-gold-soft)' : 'transparent',
              color: mode === 'month' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: 'clamp(11.5px, 3.1vw, 13px)',
              fontWeight: 700,
              lineHeight: 1.2,
              minWidth: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
            }}
          >
            <CalendarDays size={13} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {t.forecast.tabMonth}
            </span>
            {!isPro && <ProBadge compact />}
          </button>
        </div>

        {/* Carrusel horizontal de lunas 7 días — fijo en cabecera */}
        {mode === '7d' && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '2px',
            }}
          >
            {sevenDaySummaries.map((day) => {
              const meta = getScoreVisualMeta(day.averageWindowScore, nightVision, lang);
              const isSelected = day.bounds.nightDateKey === selectedDateIso;
              const isToday = day.dayOffset === 0;
              const isLocked = !isPro && day.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS;
              const dayEvents = sevenDayEventsMap.get(day.bounds.nightDateKey) ?? [];
              const todayBlueBorder = nightVision ? '#FF6B61' : '#38BDF8';
              const todayBlueBg = nightVision
                ? 'rgba(224, 72, 62, 0.14)'
                : 'rgba(56, 189, 248, 0.13)';

              return (
                <button
                  key={day.bounds.nightDateKey}
                  type="button"
                  onClick={() => handleOpenDay(day.dayOffset, day.bounds.nightDateKey)}
                  style={{
                    flex: '0 0 92px',
                    padding: '9px 8px',
                    borderRadius: '16px',
                    border: isSelected
                      ? '1.5px solid var(--mw-gold)'
                      : isToday
                        ? `1.5px solid ${todayBlueBorder}`
                        : '1px solid var(--mw-border)',
                    boxShadow:
                      isSelected && isToday
                        ? nightVision
                          ? 'inset 0 0 0 1.5px rgba(255, 107, 97, 0.78)'
                          : 'inset 0 0 0 1.5px rgba(56, 189, 248, 0.92)'
                        : undefined,
                    background: isSelected
                      ? 'var(--mw-gold-soft)'
                      : isToday
                        ? todayBlueBg
                        : 'var(--mw-surface)',
                    opacity: isLocked ? 0.68 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: isToday ? 700 : 600,
                      color: isToday
                        ? nightVision
                          ? 'var(--mw-gold)'
                          : '#7DD3FC'
                        : 'var(--mw-text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>
                      {isToday
                        ? t.common.today
                        : formatLocalShortDate(day.bounds.startUtcMs, lang)}
                    </span>
                    {dayEvents.length > 0 && (
                      <span
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '9999px',
                          background: nightVision ? 'var(--mw-gold)' : dayEvents[0].color,
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </span>
                  <RealisticMoonWidget
                    phase={day.phase}
                    cloudsPercent={day.hasRealWeather ? day.averageCloudsPercent : 0}
                    animateAtmosphere={false}
                    size={34}
                    showGlow={false}
                    showCloudyPhaseContour
                  />
                  {isLocked ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--mw-gold)',
                        marginTop: '2px',
                      }}
                    >
                      <Lock size={11} /> {t.pro.badge}
                    </span>
                  ) : (
                    <>
                      <span
                        className="mw-display mw-tabular"
                        style={{ fontSize: '16px', fontWeight: 700, color: meta.color }}
                      >
                        {day.averageWindowScore}
                      </span>
                      <span className="mw-tabular" style={{ fontSize: '10px', color: 'var(--mw-text-muted)' }}>
                        {day.illuminationPercent}% · {day.hasRealWeather ? `${day.averageCloudsPercent}%☁` : '—'}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Cuerpo scrollable: arranca con Radar Próxima Noche Mágica y después el resto */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          paddingRight: '2px',
          paddingBottom: '16px',
        }}
      >
        {/* 2.2 RADAR: Próxima Noche Mágica (al inicio del cuerpo scrollable) */}
        {magicNight && (
          <GlassCard variant="hero" padding="sm">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '6px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--mw-gold)',
                }}
              >
                <Radar size={13} />
                {v12.magicRadarTitle}
                {!isPro && <ProBadge compact />}
              </span>

              <button
                type="button"
                role="checkbox"
                aria-checked={weekendsOnly}
                onClick={() => {
                  if (!isPro) {
                    openPaywall('forecast_7d');
                    return;
                  }
                  setWeekendsOnly((prev) => !prev);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: weekendsOnly
                    ? '1px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                  background: weekendsOnly ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: weekendsOnly ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  opacity: weekendsOnly ? 1 : 0.78,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '3px',
                    border: weekendsOnly ? '1px solid var(--mw-gold)' : '1px solid var(--mw-text-muted)',
                    background: weekendsOnly ? 'var(--mw-gold)' : 'transparent',
                    color: nightVision ? '#000000' : '#081229',
                    fontSize: '9px',
                    lineHeight: '10px',
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {weekendsOnly ? '✓' : ''}
                </span>
                <span>{v12.weekendsOnly}</span>
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div className="mw-display mw-tabular" style={{ fontSize: '15.5px', fontWeight: 700 }}>
                  {v12.magicFound(
                    formatLocalShortDate(magicNight.summary.bounds.startUtcMs, lang),
                    magicNight.summary.averageWindowScore,
                  )}
                </div>
                {magicNight.summary.optimalWindow && (
                  <div className="mw-tabular" style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                    {formatLocalTime(magicNight.summary.optimalWindow.startUtcMs, lang)}–
                    {formatLocalTime(magicNight.summary.optimalWindow.endUtcMs, lang)} ·{' '}
                    {magicNight.summary.illuminationPercent}% {t.common.lightShort}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!isPro && magicNight.summary.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS) {
                    openPaywall('forecast_7d');
                    return;
                  }
                  openDateInSimulator(
                    magicNight.summary.bounds.nightDateKey,
                    magicNight.summary.optimalWindow?.startUtcMs ?? null,
                  );
                }}
                style={{
                  padding: '7px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--mw-gold)',
                  color: '#081229',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {v12.magicSimulateBtn}
              </button>
            </div>
          </GlassCard>
        )}

        {mode === '7d' ? (
          <>

          {/* Destacado de mejor noche de la semana */}
          {bestNight && (
            <GlassCard
              variant="hero"
              padding="sm"
              onClick={() => handleOpenDay(bestNight.dayOffset, bestNight.bounds.nightDateKey)}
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
                    {!isPro && bestNight.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS && (
                      <ProBadge compact />
                    )}
                  </div>
                  <div className="mw-display" style={{ fontSize: '15px', fontWeight: 700, marginTop: '2px' }}>
                    {bestNight.dayOffset === 0
                      ? t.forecast.tonight
                      : formatLocalShortDate(bestNight.bounds.startUtcMs, lang)}{' '}
                    · {t.home.scoreBreakdown} {bestNight.averageWindowScore}/100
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
              const isSelected = day.bounds.nightDateKey === selectedDateIso;
              const isToday = day.dayOffset === 0;
              const isLocked = !isPro && day.dayOffset >= BASIC_LIMITS.FORECAST_FREE_DAYS;
              const dayEvents = sevenDayEventsMap.get(day.bounds.nightDateKey) ?? [];
              const todayBlueBorder = nightVision ? '#FF6B61' : '#38BDF8';

              return (
                <GlassCard
                  key={day.bounds.nightDateKey}
                  padding="sm"
                  onClick={() => handleOpenDay(day.dayOffset, day.bounds.nightDateKey)}
                  style={{
                    ...(isLocked ? { opacity: 0.78 } : {}),
                    ...(isSelected
                      ? {
                          borderColor: 'var(--mw-gold)',
                          boxShadow: isToday
                            ? nightVision
                              ? 'inset 0 0 0 1.5px rgba(255, 107, 97, 0.78)'
                              : 'inset 0 0 0 1.5px rgba(56, 189, 248, 0.92)'
                            : undefined,
                        }
                      : isToday
                        ? {
                            borderColor: todayBlueBorder,
                            boxShadow: nightVision
                              ? undefined
                              : '0 0 0 1px rgba(56, 189, 248, 0.22)',
                          }
                        : {}),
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <RealisticMoonWidget
                        phase={day.phase}
                        cloudsPercent={day.hasRealWeather ? day.averageCloudsPercent : 0}
                        animateAtmosphere={false}
                        size={42}
                        showGlow={false}
                        showCloudyPhaseContour
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            className="mw-display"
                            style={{
                              fontSize: '14.5px',
                              fontWeight: 700,
                              color: isToday
                                ? nightVision
                                  ? 'var(--mw-gold)'
                                  : '#7DD3FC'
                                : undefined,
                            }}
                          >
                            {isToday
                              ? t.common.today
                              : formatLocalShortDate(day.bounds.startUtcMs, lang)}
                          </span>
                          {!isLocked && dayEvents.length > 0 && (
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                color: nightVision ? 'var(--mw-gold)' : dayEvents[0].color,
                                background: nightVision
                                  ? 'var(--mw-gold-soft)'
                                  : `${dayEvents[0].color}1C`,
                                border: `1px solid ${nightVision ? 'var(--mw-border-hero)' : `${dayEvents[0].color}55`}`,
                                padding: '1px 6px',
                                borderRadius: '9999px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              ★ {dayEvents[0].label}
                            </span>
                          )}
                          {isLocked && <ProBadge compact />}
                        </div>
                        <div
                          className="mw-tabular"
                          style={{
                            fontSize: '12px',
                            color: 'var(--mw-text-secondary)',
                            marginTop: '2px',
                          }}
                        >
                          {isLocked
                            ? t.pro.lockedForecastHint
                            : day.optimalWindow
                              ? `${formatLocalTime(day.optimalWindow.startUtcMs, lang)}–${formatLocalTime(day.optimalWindow.endUtcMs, lang)} (${formatDurationMinutes(day.optimalWindow.durationMinutes)})`
                              : t.common.noWindow}
                        </div>
                        {!isLocked && (
                          <div
                            className="mw-tabular"
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              columnGap: '8px',
                              rowGap: '2px',
                              fontSize: '11px',
                              color: 'var(--mw-text-muted)',
                              marginTop: '2px',
                            }}
                          >
                            <span>
                              {t.phases[day.phaseName]} ({day.illuminationPercent}%)
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', whiteSpace: 'nowrap' }}>
                              <Cloud size={11} /> {day.hasRealWeather ? `${day.averageCloudsPercent}%` : '—'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {isLocked ? (
                        <Lock size={17} color="var(--mw-gold)" />
                      ) : (
                        <>
                          <div style={{ textAlign: 'right' }}>
                            <div
                              className="mw-display mw-tabular"
                              style={{ fontSize: '20px', fontWeight: 700, color: meta.color, lineHeight: 1 }}
                            >
                              {day.averageWindowScore}
                            </div>
                            <div style={{ fontSize: '10px', fontWeight: 600, color: meta.color, whiteSpace: 'nowrap' }}>
                              {meta.shortLabel}
                            </div>
                          </div>
                          <ChevronRight size={15} color="var(--mw-text-muted)" />
                        </>
                      )}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      ) : monthTabUnlocked ? (
        <CalendarView
          location={location}
          weatherResult={weatherResult}
          trialRemainingSec={isPro ? null : monthTrialRemainingSec}
        />
      ) : (
        <GlassCard variant="hero" padding="lg">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '10px',
              padding: '12px 4px',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '16px',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                color: 'var(--mw-gold)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <CalendarDays size={24} />
            </div>
            <ProBadge />
            <div className="mw-display" style={{ fontSize: '18px', fontWeight: 700 }}>
              {t.forecast.tabMonth}
            </div>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.45, color: 'var(--mw-text-secondary)' }}>
              {t.pro.lockedCalendarHint}
            </p>
            <button
              type="button"
              onClick={() => openPaywall('calendar')}
              style={{
                marginTop: '6px',
                padding: '11px 20px',
                borderRadius: '12px',
                border: 'none',
                background: 'var(--mw-gold)',
                color: '#081229',
                fontSize: '13.5px',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Crown size={15} />
              <span>{t.pro.upgradeBtn}</span>
            </button>
          </div>
        </GlassCard>
      )}
      </div>
    </div>
  );
};
