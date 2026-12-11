import React, { useEffect, useMemo, useState } from 'react';
import { Bell, CalendarPlus, Check, Clock, Compass, Link2, Sparkles, X } from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getV17Strings } from '@/core/i18n/v17Strings';
import type { LinkedRouteSession } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { saveWalkToCalendar, triggerSubtleHaptic } from '@/core/utils/formatters';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import type { OptimalWindow, SavedLocation } from '@/domain/models';

export interface SaveCalendarModalProps {
  readonly open: boolean;
  readonly location: SavedLocation;
  readonly optimalWindow: OptimalWindow | null;
  readonly simulatorUtcMs: number | null;
  readonly defaultDurationMinutes?: number | null;
  readonly hasRealWeather?: boolean;
  readonly linkedRoute?: LinkedRouteSession | null;
  readonly onClose: () => void;
}

const DURATION_CHIPS = [60, 120, 180, 240, 360, 480] as const;
const SAME_DAY_REMINDERS: readonly (number | null)[] = [null, 30, 60, 120, 180];

/**
 * Mini-modal inteligente "Guardar en calendario":
 * - Detecta si la posición del simulador difiere de la Ventana Óptima y permite elegir inicio en 1 toque.
 * - Confirma duración (con hora final en vivo).
 * - Doble aviso estándar (.ics VALARM): día anterior (24h) + mismo día con antelación configurable.
 * - Embebe enlace original de Wikiloc/Komoot + enlace profundo a MoonWalker.
 */
export const SaveCalendarModal: React.FC<SaveCalendarModalProps> = ({
  open,
  location,
  optimalWindow,
  simulatorUtcMs,
  defaultDurationMinutes = null,
  hasRealWeather = true,
  linkedRoute = null,
  onClose,
}) => {
  const { lang } = useI18n();
  const v17 = getV17Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  const optimalStartUtcMs = optimalWindow?.startUtcMs ?? simulatorUtcMs ?? Date.now();
  const hasDistinctSimulatorStart = Boolean(
    optimalWindow &&
      simulatorUtcMs !== null &&
      Math.abs(simulatorUtcMs - optimalWindow.startUtcMs) >= 15 * 60_000,
  );

  const initialDuration = useMemo(() => {
    const candidate =
      linkedRoute?.estimatedDurationMinutes ??
      defaultDurationMinutes ??
      optimalWindow?.durationMinutes ??
      120;
    return Math.max(30, Math.min(480, Math.round(candidate / 15) * 15));
  }, [linkedRoute?.estimatedDurationMinutes, defaultDurationMinutes, optimalWindow?.durationMinutes]);

  const [startMode, setStartMode] = useState<'optimal' | 'simulator' | null>(null);
  const [durationMinutes, setDurationMinutes] = useState<number>(initialDuration);
  const [alarmDayBefore, setAlarmDayBefore] = useState<boolean>(true);
  const [alarmSameDayMinutes, setAlarmSameDayMinutes] = useState<number | null>(120);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    // Si la posición del simulador difiere de la Ventana Óptima, no preseleccionamos ninguna
    // para obligar al usuario a elegir explícitamente con cuál quiere crear el evento.
    setStartMode(hasDistinctSimulatorStart ? null : 'optimal');
    setDurationMinutes(initialDuration);
    setSavedFeedback(false);
  }, [open, hasDistinctSimulatorStart, initialDuration]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const needsStartChoice = hasDistinctSimulatorStart && startMode === null;
  const chosenStartUtcMs =
    startMode === 'simulator' && simulatorUtcMs !== null ? simulatorUtcMs : optimalStartUtcMs;
  const chosenEndUtcMs = chosenStartUtcMs + durationMinutes * 60_000;

  const durationOptions = Array.from(new Set([...DURATION_CHIPS, initialDuration])).sort((a, b) => a - b);

  const handleConfirm = async () => {
    if (needsStartChoice) return;
    triggerSubtleHaptic();
    const result = await saveWalkToCalendar({
      location,
      startUtcMs: chosenStartUtcMs,
      durationMinutes,
      averageScore: optimalWindow?.averageScore,
      illuminationPercent: optimalWindow?.averageIlluminationPercent,
      cloudsPercent: hasRealWeather ? optimalWindow?.averageCloudsPercent : null,
      lang,
      alarmDayBefore,
      alarmSameDayMinutes,
      routeName: linkedRoute?.name,
      routeSourceLabel: linkedRoute?.sourceLabel,
      routeUrl: linkedRoute?.sourceUrl,
      distanceKm: linkedRoute?.distanceKm,
      elevationGainM: linkedRoute?.elevationGainM,
    });
    if (result === 'native') {
      onClose();
      return;
    }
    setSavedFeedback(true);
    setTimeout(() => {
      setSavedFeedback(false);
      onClose();
    }, 850);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={v17.calModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 92,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 14px',
        background: nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(3, 8, 22, 0.84)',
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
          background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
          border: '1.5px solid var(--mw-border-hero)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
          display: 'flex',
          flexDirection: 'column',
          gap: '13px',
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CalendarPlus size={16} color="var(--mw-gold)" />
              <h2 className="mw-display" style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                {v17.calModalTitle}
              </h2>
            </div>
            <div
              className="mw-tabular"
              style={{
                fontSize: '12px',
                color: needsStartChoice ? 'var(--mw-text-secondary)' : 'var(--mw-gold)',
                fontWeight: 700,
                marginTop: '3px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {needsStartChoice ? (
                <>
                  {linkedRoute?.name || location.name} · {v17.calPickStartPrompt}
                </>
              ) : (
                <>
                  {linkedRoute?.name || location.name} · {formatLocalShortDate(chosenStartUtcMs, lang)} ·{' '}
                  {formatLocalTime(chosenStartUtcMs, lang)}–{formatLocalTime(chosenEndUtcMs, lang)}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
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

        {/* 1. Hora de inicio (solo pregunta si el simulador difiere de la Ventana Óptima) */}
        {hasDistinctSimulatorStart && simulatorUtcMs !== null && optimalWindow && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '6px',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: needsStartChoice ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                }}
              >
                {v17.calStartSection}
              </span>
              {needsStartChoice && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    color: 'var(--mw-gold)',
                  }}
                >
                  {v17.calPickStartPrompt}
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
              <button
                type="button"
                aria-pressed={startMode === 'optimal'}
                onClick={() => setStartMode('optimal')}
                style={{
                  padding: '8px 9px',
                  borderRadius: '12px',
                  border:
                    startMode === 'optimal'
                      ? '1.5px solid var(--mw-gold)'
                      : needsStartChoice
                        ? '1px dashed var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
                  background:
                    startMode === 'optimal' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: startMode === 'optimal' ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700 }}>
                  <Sparkles size={11} />
                  {v17.calStartOptimal}
                </span>
                <span className="mw-display mw-tabular" style={{ fontSize: '15px', fontWeight: 800 }}>
                  {formatLocalTime(optimalWindow.startUtcMs, lang)}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={startMode === 'simulator'}
                onClick={() => setStartMode('simulator')}
                style={{
                  padding: '8px 9px',
                  borderRadius: '12px',
                  border:
                    startMode === 'simulator'
                      ? '1.5px solid var(--mw-gold)'
                      : needsStartChoice
                        ? '1px dashed var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
                  background:
                    startMode === 'simulator' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: startMode === 'simulator' ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700 }}>
                  <Compass size={11} />
                  {v17.calStartSimulator}
                </span>
                <span className="mw-display mw-tabular" style={{ fontSize: '15px', fontWeight: 800 }}>
                  {formatLocalTime(simulatorUtcMs, lang)}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Duración de la actividad */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '6px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--mw-text-secondary)',
              }}
            >
              <Clock size={12} color="var(--mw-gold)" />
              {v17.calDurationSection}
            </span>
            <span className="mw-tabular" style={{ fontSize: '12px', fontWeight: 800, color: 'var(--mw-gold)' }}>
              {formatDurationMinutes(durationMinutes)}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {durationOptions.map((mins) => {
              const active = durationMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className="mw-tabular"
                  style={{
                    padding: '6px 10px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid var(--mw-gold)' : '1px solid var(--mw-border)',
                    background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                    color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {formatDurationMinutes(mins)}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Doble aviso: día anterior + mismo día */}
        <div
          style={{
            padding: '10px 11px',
            borderRadius: '13px',
            background: 'var(--mw-surface-subtle)',
            border: '1px solid var(--mw-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <Bell size={12} color="var(--mw-gold)" />
            {v17.calRemindersSection}
          </div>

          <button
            type="button"
            onClick={() => setAlarmDayBefore((v) => !v)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '7px 10px',
              borderRadius: '10px',
              border: alarmDayBefore ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
              background: alarmDayBefore ? 'var(--mw-gold-soft)' : 'transparent',
              color: alarmDayBefore ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span>{v17.calReminderDayBefore}</span>
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: '5px',
                border: alarmDayBefore ? '1px solid var(--mw-gold)' : '1px solid var(--mw-border)',
                background: alarmDayBefore ? 'var(--mw-gold)' : 'transparent',
                color: '#081229',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              {alarmDayBefore && <Check size={12} strokeWidth={3} />}
            </span>
          </button>

          <div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginBottom: '5px' }}>
              {v17.calReminderSameDay}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {SAME_DAY_REMINDERS.map((mins) => {
                const active = alarmSameDayMinutes === mins;
                const label = mins === null ? v17.calReminderNone : formatDurationMinutes(mins);
                return (
                  <button
                    key={String(mins)}
                    type="button"
                    onClick={() => setAlarmSameDayMinutes(mins)}
                    className="mw-tabular"
                    style={{
                      padding: '5px 9px',
                      borderRadius: '9px',
                      border: active ? '1px solid var(--mw-gold)' : '1px solid var(--mw-border)',
                      background: active ? 'var(--mw-gold-soft)' : 'transparent',
                      color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sello de enlace incluido si viene de Wikiloc/Komoot */}
        {linkedRoute?.sourceUrl && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
              padding: '0 2px',
            }}
          >
            <Link2 size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
            <span>{v17.calIncludesLink(linkedRoute.sourceLabel)}</span>
          </div>
        )}

        <button
          type="button"
          disabled={needsStartChoice}
          onClick={() => void handleConfirm()}
          style={{
            width: '100%',
            minHeight: '42px',
            borderRadius: '13px',
            border: needsStartChoice ? '1px solid var(--mw-border)' : 'none',
            background: needsStartChoice ? 'var(--mw-surface-subtle)' : 'var(--mw-gold)',
            color: needsStartChoice
              ? 'var(--mw-text-secondary)'
              : nightVision
                ? '#0B0102'
                : '#081229',
            opacity: needsStartChoice ? 0.72 : 1,
            fontSize: '13.5px',
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            cursor: needsStartChoice ? 'not-allowed' : 'pointer',
          }}
        >
          {savedFeedback ? <Check size={16} /> : <CalendarPlus size={16} />}
          <span>
            {savedFeedback
              ? v17.calSavedToast
              : needsStartChoice
                ? v17.calPickStartPrompt
                : v17.calSaveBtn}
          </span>
        </button>
      </div>
    </div>
  );
};
