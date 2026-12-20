import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  BellPlus,
  Clock,
  Crown,
  Footprints,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getGpxBacktrackStrings } from '@/core/i18n/gpxBacktrackStrings';
import { getSavedGpxStrings } from '@/core/i18n/savedGpxStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV20Strings } from '@/core/i18n/v20Strings';
import {
  reverseGeocodeLocation,
  type OperationalNightForecast,
} from '@/core/network';
import { isTodayIso, useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useSavedGpxStore } from '@/core/state/useSavedGpxStore';
import { shareSafetyGpsPosition } from '@/core/utils/deepLink';
import {
  calculateFeelsLikeC,
  downloadOptimalWindowIcs,
  formatTemperature,
  formatWindWithDirection,
  triggerSubtleHaptic,
} from '@/core/utils/formatters';
import { parseGpxXml, type ParsedGpxRoute } from '@/core/utils/gpxParser';
import {
  calculateOptimalWindow,
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import { buildProRouteReport, type SegmentSkyState } from '@/core/utils/routeReportBuilder';
import { buildRouteTerrainNarrative } from '@/core/utils/routeTerrainAnalyzer';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import {
  GlassCard,
  MoonArcVisualizer,
  NightVisionToggle,
  ProBadge,
  ScoreRing,
} from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export interface PlannerScreenProps {
  location: SavedLocation;
  forecast: OperationalNightForecast;
  onOpenCalendarModal?: () => void;
}

const DURATION_PRESETS = [60, 120, 240, 360, 480] as const;

export const PlannerScreen: React.FC<PlannerScreenProps> = ({
  location,
  forecast,
  onOpenCalendarModal,
}) => {
  const { lang, t, v12 } = useI18n();
  const v17 = getV17Strings(lang);
  const v18 = getV18Strings(lang);
  const v20 = getV20Strings(lang);
  const gpxBt = getGpxBacktrackStrings(lang);
  const gpxLib = getSavedGpxStrings(lang);
  const isIosNative = Capacitor.getPlatform() === 'ios';
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const savedGpxRoutes = useSavedGpxStore((s) => s.routes);
  const saveGpxRoute = useSavedGpxStore((s) => s.saveRoute);
  const removeGpxRoute = useSavedGpxStore((s) => s.removeRoute);
  const clearAllGpxRoutes = useSavedGpxStore((s) => s.clearAllRoutes);
  const plannedDurationMinutes = useMoonWalkerStore((s) => s.plannedDurationMinutes);
  const setPlannedDurationMinutes = useMoonWalkerStore((s) => s.setPlannedDurationMinutes);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const openDateInSimulator = useMoonWalkerStore((s) => s.openDateInSimulator);
  const savedLocations = useMoonWalkerStore((s) => s.savedLocations);
  const selectLocation = useMoonWalkerStore((s) => s.selectLocation);
  const setEphemeralRouteLocation = useMoonWalkerStore((s) => s.setEphemeralRouteLocation);
  const setLinkedRoute = useMoonWalkerStore((s) => s.setLinkedRoute);
  const pendingExternalGpx = useMoonWalkerStore((s) => s.pendingExternalGpx);
  const setPendingExternalGpx = useMoonWalkerStore((s) => s.setPendingExternalGpx);
  const settings = useMoonWalkerStore((s) => s.settings);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const gpxInputRef = useRef<HTMLInputElement | null>(null);
  const [importedGpx, setImportedGpx] = useState<ParsedGpxRoute | null>(null);
  const [gpxError, setGpxError] = useState(false);
  const [gpxSavedToast, setGpxSavedToast] = useState(false);
  const [gpsToast, setGpsToast] = useState(false);

  const processGpxText = useCallback(
    (
      text: string,
      fallbackName?: string,
      meta?: { sourceApp?: string; receivedAtUtcMs?: number; skipSave?: boolean },
    ) => {
      const parsed = parseGpxXml(text, fallbackName, {
        maxBacktrackCleanupMeters: isPro ? (settings.gpxBacktrackCleanupMeters ?? 0) : 0,
        maxBacktrackDetectMeters: 1000,
      });
      if (!parsed) {
        setGpxError(true);
        setTimeout(() => setGpxError(false), 3000);
        return;
      }
      setGpxError(false);
      setImportedGpx(parsed);
      triggerSubtleHaptic();

      if (!meta?.skipSave) {
        const stored = saveGpxRoute({
          name: parsed.name,
          fileName: fallbackName || `${parsed.name}.gpx`,
          sourceApp: meta?.sourceApp,
          receivedAtUtcMs: meta?.receivedAtUtcMs ?? Date.now(),
          distanceKm: parsed.distanceKm,
          elevationGainM: parsed.elevationGainM,
          estimatedDurationMinutes: parsed.estimatedDurationMinutes,
          startLat: parsed.startLat,
          startLon: parsed.startLon,
          centerLat: parsed.centerLat,
          centerLon: parsed.centerLon,
          xml: text,
          detectedSpurCount: parsed.backtrackInfo?.detectedSpurCount,
          detectedSpurMeters: parsed.backtrackInfo?.detectedSpurMeters,
        });
        if (stored) {
          setGpxSavedToast(true);
          setTimeout(() => setGpxSavedToast(false), 2400);
        }
      }

      const nearbySaved = savedLocations.find(
        (l) =>
          Math.abs(l.latitude - parsed.centerLat) < 0.11 &&
          Math.abs(l.longitude - parsed.centerLon) < 0.11,
      );
      const gpxLoc: SavedLocation = nearbySaved
        ? {
            ...nearbySaved,
            latitude: parsed.centerLat,
            longitude: parsed.centerLon,
          }
        : {
            id: `gpx_${parsed.centerLat.toFixed(3)}_${parsed.centerLon.toFixed(3)}`,
            name: parsed.name,
            region: `GPX · ${parsed.distanceKm} km · +${parsed.elevationGainM} m`,
            latitude: parsed.centerLat,
            longitude: parsed.centerLon,
          };
      const sessionBase = {
        id: gpxLoc.id,
        name: parsed.name,
        locationName: nearbySaved?.name,
        locationRegion: nearbySaved?.region,
        timeZone: nearbySaved?.timeZone,
        sourceApp: 'gpx' as const,
        sourceLabel: 'GPX',
        latitude: parsed.centerLat,
        longitude: parsed.centerLon,
        distanceKm: parsed.distanceKm,
        elevationGainM: parsed.elevationGainM,
        maxElevationM: parsed.maxElevationM,
        minElevationM: parsed.minElevationM,
        estimatedDurationMinutes: parsed.estimatedDurationMinutes,
        elevationProfile: parsed.elevationProfile,
        sampledCoords: parsed.sampledCoords,
        slopeSummary: parsed.slopeSummary,
        terrainAnalysis: null,
      };
      setLinkedRoute(sessionBase);
      if (nearbySaved && isPro) {
        selectLocation(nearbySaved.id);
      } else {
        setEphemeralRouteLocation(gpxLoc);
      }
      if (isPro) {
        setPlannedDurationMinutes(parsed.estimatedDurationMinutes);
      }
      // Enriquecer con localidad real comprensible si no existía ya en favoritos
      if (!nearbySaved) {
        void reverseGeocodeLocation(parsed.centerLat, parsed.centerLon, lang).then((rev) => {
          if (!rev) return;
          const st = useMoonWalkerStore.getState();
          if (st.linkedRoute?.id !== sessionBase.id) return;
          st.setLinkedRoute({
            ...st.linkedRoute,
            locationName: rev.name,
            locationRegion: rev.region || st.linkedRoute.locationRegion,
          });
          if (st.ephemeralRouteLocation?.id === gpxLoc.id) {
            st.setEphemeralRouteLocation({
              ...st.ephemeralRouteLocation,
              name: rev.name,
              region: rev.region || st.ephemeralRouteLocation.region,
            });
          }
        });
      }
    },
    [
      isPro,
      lang,
      saveGpxRoute,
      savedLocations,
      selectLocation,
      setEphemeralRouteLocation,
      setLinkedRoute,
      setPlannedDurationMinutes,
      settings.gpxBacktrackCleanupMeters,
    ],
  );

  // Consumir .gpx abierto desde otra app de Android (Wikiloc, WhatsApp, Archivos → "Abrir con MoonWalker")
  useEffect(() => {
    if (!pendingExternalGpx) return;
    processGpxText(pendingExternalGpx.xml, pendingExternalGpx.name, {
      sourceApp: pendingExternalGpx.sourceApp,
      receivedAtUtcMs: pendingExternalGpx.receivedAtUtcMs,
    });
    setPendingExternalGpx(null);
  }, [pendingExternalGpx, processGpxText, setPendingExternalGpx]);

  const handleGpxFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      processGpxText(text, file.name);
    } catch {
      setGpxError(true);
      setTimeout(() => setGpxError(false), 3000);
    }
  };

  const handleShareSafetyGps = async () => {
    triggerSubtleHaptic();
    const res = await shareSafetyGpsPosition(lang, location);
    if (res !== 'failed') {
      setGpsToast(true);
      setTimeout(() => setGpsToast(false), 2600);
    }
  };

  // Sincronización exacta con Inicio:
  // - Si el usuario Pro eligió una duración personalizada, se aplica esa duración exacta.
  // - En plan Básico o en modo Auto (null), se muestra exactamente la misma Ventana Óptima automática que en Inicio.
  const hasCustomProDuration = isPro && plannedDurationMinutes !== null;
  const viewingToday = isTodayIso(selectedDateIso);
  const futureCutoffUtcMs = viewingToday ? getFutureMinStartUtcMs(Date.now()) : undefined;
  const plannedWindow = useMemo(() => {
    if (hasCustomProDuration && plannedDurationMinutes !== null) {
      return findBestWindowForDuration(
        forecast.evaluations,
        plannedDurationMinutes,
        true,
        futureCutoffUtcMs,
      );
    }
    if (
      typeof futureCutoffUtcMs === 'number' &&
      forecast.optimalWindow &&
      forecast.optimalWindow.startUtcMs < futureCutoffUtcMs
    ) {
      return (
        calculateOptimalWindow(forecast.evaluations, undefined, futureCutoffUtcMs) ??
        findBestWindowForDuration(forecast.evaluations, 120, true, futureCutoffUtcMs)
      );
    }
    return (
      forecast.optimalWindow ??
      findBestWindowForDuration(forecast.evaluations, 120, true, futureCutoffUtcMs)
    );
  }, [
    forecast.evaluations,
    forecast.optimalWindow,
    hasCustomProDuration,
    plannedDurationMinutes,
    futureCutoffUtcMs,
    lang,
  ]);

  const durationMinutes = hasCustomProDuration && plannedDurationMinutes !== null
    ? plannedDurationMinutes
    : plannedWindow?.durationMinutes ?? 120;
  const sliderDurationValue = Math.max(30, Math.min(480, Math.round(durationMinutes / 15) * 15));

  const { startIndex, minTempC, minFeelsLikeC, maxWindMs, maxWindDirDeg } = useMemo(() => {
    if (!plannedWindow) {
      return { startIndex: 0, minTempC: 10, minFeelsLikeC: 10, maxWindMs: 0, maxWindDirDeg: undefined };
    }
    let idx = 0;
    let minT = Infinity;
    let minFL = Infinity;
    let maxW = 0;
    let maxWDir: number | undefined;
    forecast.evaluations.forEach((ev, i) => {
      if (ev.timestampUtcMs === plannedWindow.startUtcMs) idx = i;
      if (
        ev.timestampUtcMs >= plannedWindow.startUtcMs &&
        ev.timestampUtcMs <= plannedWindow.endUtcMs
      ) {
        if (ev.weather.temperatureC < minT) minT = ev.weather.temperatureC;
        const fl =
          ev.weather.feelsLikeC ??
          calculateFeelsLikeC(
            ev.weather.temperatureC,
            ev.weather.windSpeedMs,
            ev.weather.relativeHumidityPercent,
          );
        if (fl < minFL) minFL = fl;
        if (ev.weather.windSpeedMs >= maxW) {
          maxW = ev.weather.windSpeedMs;
          maxWDir = ev.weather.windFromDirectionDeg;
        }
      }
    });
    return {
      startIndex: idx,
      minTempC: Number.isFinite(minT) ? minT : 10,
      minFeelsLikeC: Number.isFinite(minFL) ? minFL : 10,
      maxWindMs: maxW,
      maxWindDirDeg: maxWDir,
    };
  }, [forecast.evaluations, plannedWindow]);

  const proReport = useMemo(() => {
    if (!isPro || !plannedWindow) return null;
    return buildProRouteReport({
      evaluations: forecast.evaluations,
      startUtcMs: plannedWindow.startUtcMs,
      endUtcMs: plannedWindow.endUtcMs,
      temperatureUnit: settings.temperatureUnit,
      windUnit: settings.windUnit,
      lang,
    });
  }, [isPro, plannedWindow, forecast.evaluations, settings.temperatureUnit, settings.windUnit, lang]);

  const skyEmoji = (sky: SegmentSkyState): string => {
    if (sky === 'storm') return '⛈';
    if (sky === 'snow') return '❄️';
    if (sky === 'rain') return '🌧';
    if (sky === 'fog') return '🌫';
    if (sky === 'cloudy') return '☁️';
    if (sky === 'partly') return '⛅';
    return '✨';
  };

  const handleChangeDuration = (val: number) => {
    if (!isPro) {
      openPaywall('planner');
      return;
    }
    setPlannedDurationMinutes(val);
    triggerSubtleHaptic();
  };

  const handleSimulateInHome = () => {
    if (!isPro) {
      openPaywall('planner');
      return;
    }
    if (!plannedWindow) return;
    setPlannedDurationMinutes(durationMinutes);
    openDateInSimulator(selectedDateIso, plannedWindow.startUtcMs);
  };

  const handleReminderIcs = () => {
    if (!isPro) {
      openPaywall('alerts');
      return;
    }
    if (onOpenCalendarModal) {
      onOpenCalendarModal();
      return;
    }
    if (!plannedWindow) return;
    downloadOptimalWindowIcs(location, plannedWindow, lang);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        height: `calc(100dvh - ${linkedRoute ? 162 : 108}px - var(--mw-ad-banner-height, 0px) - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))`,
        minHeight: '380px',
        overflow: 'hidden',
      }}
    >
      {/* Cabecera fija: título + tarjeta «¿Cuánto quieres caminar?» */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flexShrink: 0 }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 className="mw-display" style={{ margin: 0, fontSize: '21px', fontWeight: 700 }}>
                {t.planner.title}
              </h1>
              {!isPro && <ProBadge />}
            </div>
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
              {location.name} · {t.common.nightOf} {formatLocalShortDate(forecast.bounds.startUtcMs, lang)}
            </div>
          </div>
          <NightVisionToggle compact />
        </header>

        {/* Selector de duración deseada (30 min a 8h) — fijo en cabecera */}
        <GlassCard padding="sm">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '4px',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--mw-text-secondary)',
              }}
            >
              <Footprints size={15} color="var(--mw-gold)" />
              {t.planner.howLong}
            </span>
            <span
              className="mw-display mw-tabular"
              style={{ fontSize: '19px', fontWeight: 700, color: 'var(--mw-gold)' }}
            >
              {formatDurationMinutes(durationMinutes)}
            </span>
          </div>

          <input
            type="range"
            className="mw-scrubber"
            min={30}
            max={480}
            step={15}
            value={sliderDurationValue}
            onChange={(e) => handleChangeDuration(Number(e.target.value))}
            aria-label="Duración deseada de la actividad en minutos (30 min a 8h)"
          />

          <div style={{ display: 'flex', gap: '7px', marginTop: '4px' }}>
            {DURATION_PRESETS.map((preset) => {
              const active = preset === durationMinutes;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleChangeDuration(preset)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: '10px',
                    border: active
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid var(--mw-border)',
                    background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                    color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {formatDurationMinutes(preset)}
                </button>
              );
            })}
          </div>

          <div
            style={{
              marginTop: '7px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: '11px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span>
              {hasCustomProDuration && plannedDurationMinutes !== null
                ? t.planner.appliedHint(formatDurationMinutes(plannedDurationMinutes))
                : t.planner.pickHint}
            </span>
            {hasCustomProDuration && (
              <button
                type="button"
                onClick={() => setPlannedDurationMinutes(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-secondary)',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <RotateCcw size={10} />
                {t.common.auto}
              </button>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Cuerpo scrollable independiente de Ruta */}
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
        {!isPro && (
          <GlassCard variant="hero" padding="sm" onClick={() => openPaywall('planner')}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ fontSize: '12px', lineHeight: 1.35, color: 'var(--mw-text-primary)' }}>
                {t.pro.lockedPlannerHint}
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '5px 10px',
                  borderRadius: '9999px',
                  background: 'var(--mw-gold)',
                  color: '#081229',
                  fontSize: '11px',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <Crown size={11} />
                {t.pro.upgradeBtn}
              </span>
            </div>
          </GlassCard>
        )}

      {/* Resultado óptimo para la duración elegida */}
      {plannedWindow && (
        <GlassCard variant="hero" padding="md">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--mw-gold)',
                }}
              >
                <Sparkles size={13} style={{ flexShrink: 0 }} />
                {t.planner.bestSlotFor(formatDurationMinutes(durationMinutes))}
              </div>

              <div
                className="mw-display mw-tabular"
                style={{
                  fontSize: 'clamp(21px, 6vw, 26px)',
                  fontWeight: 700,
                  marginTop: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                {formatLocalTime(plannedWindow.startUtcMs, lang)} –{' '}
                {formatLocalTime(plannedWindow.endUtcMs, lang)}
              </div>

              <div
                className="mw-tabular"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '12px',
                  color: 'var(--mw-text-secondary)',
                  marginTop: '6px',
                }}
              >
                <span>{t.planner.avgLight(plannedWindow.averageIlluminationPercent)}</span>
                {forecast.hasRealWeatherForNight ? (
                  <>
                    <span>{t.planner.clouds(plannedWindow.averageCloudsPercent)}</span>
                    <span>
                      {t.planner.minTemp(formatTemperature(minTempC, settings.temperatureUnit))}
                      {Math.abs(minFeelsLikeC - minTempC) >= 0.8
                        ? ` (${v17.feelsLikeShort} ${formatTemperature(minFeelsLikeC, settings.temperatureUnit)})`
                        : ''}
                    </span>
                    <span>
                      {t.planner.gustWind(
                        formatWindWithDirection(maxWindMs, settings.windUnit, maxWindDirDeg, lang),
                      )}
                    </span>
                  </>
                ) : (
                  <span>{v12.noWeatherDataShort}</span>
                )}
              </div>
            </div>

            <div style={{ flexShrink: 0 }}>
              <ScoreRing score={plannedWindow.averageScore} size={94} strokeWidth={8} compact />
            </div>
          </div>

          <p
            style={{
              margin: '10px 0 12px',
              fontSize: '13px',
              lineHeight: 1.45,
              color: 'var(--mw-text-secondary)',
            }}
          >
            {plannedWindow.summaryText}
          </p>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleSimulateInHome}
              style={{
                flex: '1 1 160px',
                minHeight: '42px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '13px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              {isPro ? <Play size={14} /> : <Lock size={13} />}
              {t.planner.simulateBtn}
            </button>

            <button
              type="button"
              onClick={handleReminderIcs}
              style={{
                flex: '1 1 150px',
                minHeight: '42px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              {isPro ? <BellPlus size={14} /> : <Lock size={13} />}
              {t.planner.reminderBtn}
            </button>
          </div>
        </GlassCard>
      )}

      {/* Informe breve por 3 tercios + Experiencia media ponderada (exclusivo Pro) */}
      {plannedWindow && (
        isPro && proReport ? (
          <GlassCard padding="md">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px',
                flexWrap: 'wrap',
                marginBottom: '8px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--mw-gold)',
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkles size={13} />
                {v18.reportTitle}
              </span>
              <span
                className="mw-tabular"
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: '9999px',
                  background: 'var(--mw-gold-soft)',
                  border: '1px solid var(--mw-border-hero)',
                  color: 'var(--mw-gold)',
                  whiteSpace: 'nowrap',
                }}
              >
                {v18.reportExpLabel}: {proReport.experienceScore}/100 · {proReport.stabilityLabel}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '9px' }}>
              {proReport.segments.map((seg) => (
                <div
                  key={seg.id}
                  className="mw-tabular"
                  style={{
                    padding: '7px 8px',
                    borderRadius: '11px',
                    background: 'var(--mw-surface-subtle)',
                    border: '1px solid var(--mw-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--mw-text-muted)', textTransform: 'uppercase' }}>
                    {seg.label}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--mw-text-primary)' }}>
                    {skyEmoji(seg.skyState)} {seg.avgScore}/100
                  </span>
                  <span style={{ fontSize: '10.5px', color: 'var(--mw-text-secondary)' }}>
                    {proReport.hasRealWeather
                      ? seg.avgFogPercent >= 35
                        ? `${v18.obsFog} ${seg.avgFogPercent}%`
                        : `${v18.obsClouds} ${seg.avgCloudsPercent}%`
                      : `${formatLocalTime(seg.startUtcMs, lang)}`}
                  </span>
                </div>
              ))}
            </div>

            <p
              style={{
                margin: 0,
                fontSize: '12.5px',
                lineHeight: 1.45,
                color: 'var(--mw-text-primary)',
              }}
            >
              {proReport.briefText}
            </p>
            {!proReport.hasRealWeather && (
              <div style={{ fontSize: '11px', color: 'var(--mw-text-muted)', marginTop: '4px' }}>
                {v18.reportAstroOnlyNote}
              </div>
            )}
          </GlassCard>
        ) : !isPro ? (
          <GlassCard padding="sm" onClick={() => openPaywall('planner')}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
                <Lock size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                <span>{v18.reportProLockHint}</span>
              </div>
              <ProBadge />
            </div>
          </GlassCard>
        ) : null
      )}

      {/* Visualización del tramo elegido sobre el arco lunar */}
      <GlassCard padding="md">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '8px',
          }}
        >
          <Clock size={14} color="var(--mw-gold)" />
          <span>{t.planner.highlightedArc}</span>
        </div>
        <MoonArcVisualizer
          evaluations={forecast.evaluations}
          selectedIndex={startIndex}
          optimalWindow={plannedWindow}
          height={176}
          latitudeDeg={location.latitude}
          longitudeDeg={location.longitude}
        />
      </GlassCard>

      {/* Utilidades minimalistas de montaña en 1 sola fila: Importar .gpx + Posición GPS de seguridad */}
      <input
        ref={gpxInputRef}
        type="file"
        accept=".gpx,application/gpx+xml,text/xml"
        onChange={(e) => void handleGpxFileChange(e)}
        style={{ display: 'none' }}
      />
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          onClick={() => gpxInputRef.current?.click()}
          style={{
            flex: 1,
            minHeight: '38px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface)',
            color: 'var(--mw-text-primary)',
            fontSize: '12px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Upload size={13} color="var(--mw-gold)" />
          <span>{v12.gpxImportBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleShareSafetyGps()}
          style={{
            flex: 1,
            minHeight: '38px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface)',
            color: gpsToast ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
            fontSize: '12px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <MapPin size={13} color="var(--mw-gold)" />
          <span>{gpsToast ? v12.safetyGpsSent : v12.safetyGpsBtn}</span>
        </button>
      </div>

      {gpxError && (
        <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', textAlign: 'center' }}>
          {v12.gpxErrorMsg}
        </div>
      )}
      {gpxSavedToast && !gpxError && (
        <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', textAlign: 'center', fontWeight: 600 }}>
          ✓ {gpxLib.savedToast}
        </div>
      )}

      {/* Micro-etiquetas de valor .gpx (bosque + pendientes + tarjeta) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '5px',
          padding: '0 2px',
        }}
      >
        {[
          `🌲 ${v20.plannerGpxChipCanopy}`,
          `⛰ ${v20.plannerGpxChipSlope}`,
          `🪪 ${v20.plannerGpxChipCard}`,
        ].map((chip) => (
          <span
            key={chip}
            style={{
              padding: '3px 8px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-secondary)',
              fontSize: '10.5px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {chip}
          </span>
        ))}
      </div>

      {/* Guía recomendada: compartir como archivo (.gpx) desde Wikiloc u otras apps */}
      <GlassCard padding="sm">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'var(--mw-gold)',
            marginBottom: '5px',
          }}
        >
          <Share2 size={12} style={{ flexShrink: 0 }} />
          <span>{gpxLib.shareGuideTitle}</span>
        </div>
        <ol
          style={{
            margin: 0,
            paddingLeft: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '2.5px',
            fontSize: '11px',
            lineHeight: 1.38,
            color: 'var(--mw-text-secondary)',
          }}
        >
          <li>{gpxLib.shareGuideStep1}</li>
          <li>{gpxLib.shareGuideStep2}</li>
          <li>{isIosNative ? gpxLib.shareGuideStep3Ios : gpxLib.shareGuideStep3}</li>
        </ol>
        <div
          style={{
            marginTop: '5px',
            fontSize: '10.5px',
            lineHeight: 1.35,
            color: 'var(--mw-text-muted)',
          }}
        >
          {isIosNative ? gpxLib.shareGuideNoteIos : gpxLib.shareGuideNote}
        </div>
      </GlassCard>

      {/* Historial local de rutas .GPX compartidas/importadas (fecha, hora y origen) */}
      <GlassCard padding="sm">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: savedGpxRoutes.length > 0 ? '7px' : '4px',
          }}
        >
          <span
            className="mw-display"
            style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--mw-text-primary)' }}
          >
            {gpxLib.libraryTitle}
            {savedGpxRoutes.length > 0 && (
              <span
                className="mw-tabular"
                style={{ color: 'var(--mw-text-muted)', fontWeight: 600, marginLeft: '5px' }}
              >
                ({savedGpxRoutes.length})
              </span>
            )}
          </span>
          {savedGpxRoutes.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                triggerSubtleHaptic();
                clearAllGpxRoutes();
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--mw-text-muted)',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '2px 4px',
              }}
            >
              {gpxLib.libraryClearAll}
            </button>
          )}
        </div>

        {savedGpxRoutes.length === 0 ? (
          <div style={{ fontSize: '11px', lineHeight: 1.38, color: 'var(--mw-text-muted)' }}>
            {gpxLib.libraryEmpty}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              maxHeight: '210px',
              overflowY: 'auto',
              paddingRight: '2px',
            }}
          >
            {savedGpxRoutes.map((route) => {
              const isActive =
                importedGpx?.name === route.name &&
                Math.abs((importedGpx?.distanceKm ?? -1) - route.distanceKm) <= 0.05;
              const dateLabel = gpxLib.savedAtLabel(
                formatLocalShortDate(route.receivedAtUtcMs, lang),
                formatLocalTime(route.receivedAtUtcMs, lang),
              );
              const sourceLabel = route.sourceApp || gpxLib.sourceLocalFile;
              return (
                <div
                  key={route.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '7px 8px',
                    borderRadius: '10px',
                    border: isActive
                      ? '1px solid var(--mw-border-hero)'
                      : '1px solid var(--mw-border)',
                    background: isActive ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  }}
                >
                  <button
                    type="button"
                    aria-label={`${gpxLib.loadRouteAria}: ${route.name}`}
                    onClick={() =>
                      processGpxText(route.xml, route.fileName, {
                        sourceApp: route.sourceApp,
                        receivedAtUtcMs: route.receivedAtUtcMs,
                        skipSave: true,
                      })
                    }
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        minWidth: 0,
                      }}
                    >
                      <span
                        className="mw-display"
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: isActive ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {route.name}
                      </span>
                      <span
                        style={{
                          padding: '1px 6px',
                          borderRadius: '9999px',
                          border: '1px solid var(--mw-border)',
                          background: 'var(--mw-surface)',
                          color: 'var(--mw-text-secondary)',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        {sourceLabel}
                      </span>
                    </div>
                    <div
                      className="mw-tabular"
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                        fontSize: '10.5px',
                        color: 'var(--mw-text-secondary)',
                      }}
                    >
                      <span>{dateLabel}</span>
                      <span>
                        · {route.distanceKm} km · +{route.elevationGainM} m ·{' '}
                        {formatDurationMinutes(route.estimatedDurationMinutes)}
                      </span>
                    </div>
                    {typeof route.detectedSpurCount === 'number' && route.detectedSpurCount > 0 && (
                      <div
                        className="mw-tabular"
                        style={{ fontSize: '10px', color: '#fbbf24', fontWeight: 600 }}
                      >
                        {gpxLib.spursBadge(route.detectedSpurCount, route.detectedSpurMeters ?? 0)}
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`${gpxLib.deleteRouteAria}: ${route.name}`}
                    onClick={() => {
                      triggerSubtleHaptic();
                      removeGpxRoute(route.id);
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '8px',
                      border: '1px solid var(--mw-border)',
                      background: 'var(--mw-surface)',
                      color: 'var(--mw-text-muted)',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </GlassCard>

      {/* Análisis de bosque / cubierta arbórea + derivadas de pendiente por tercios (Pro) */}
      {linkedRoute && (
        isPro ? (
          linkedRoute.terrainAnalysis ? (
            (() => {
              const tn = buildRouteTerrainNarrative(linkedRoute.terrainAnalysis, lang);
              if (!tn.headline && tn.details.length === 0) return null;
              return (
                <GlassCard padding="md">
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
                      className="mw-display"
                      style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--mw-gold)' }}
                    >
                      🌲 {v20.terrainCardTitle}
                    </span>
                    {linkedRoute.terrainAnalysis.overallCanopyPercent !== null && (
                      <span
                        className="mw-tabular"
                        style={{
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          border: '1px solid var(--mw-border)',
                          background: 'var(--mw-surface-subtle)',
                          color: 'var(--mw-text-secondary)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                        }}
                      >
                        ~{linkedRoute.terrainAnalysis.overallCanopyPercent}% 🌲
                      </span>
                    )}
                  </div>
                  {tn.headline && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '12.5px',
                        lineHeight: 1.44,
                        color: 'var(--mw-text-primary)',
                        fontWeight: 600,
                      }}
                    >
                      {tn.headline}
                    </p>
                  )}
                  {tn.details.map((line) => (
                    <p
                      key={line}
                      style={{
                        margin: '5px 0 0',
                        fontSize: '12px',
                        lineHeight: 1.4,
                        color: 'var(--mw-text-secondary)',
                      }}
                    >
                      • {line}
                    </p>
                  ))}
                  {tn.hasCanopyData && (
                    <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '6px' }}>
                      {v20.terrainCanopyNote}
                    </div>
                  )}
                </GlassCard>
              );
            })()
          ) : (
            <GlassCard padding="sm">
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-muted)' }}>
                🌲 {v20.terrainLoading}
              </div>
            </GlassCard>
          )
        ) : (
          <GlassCard padding="sm" onClick={() => openPaywall('planner')}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: 'var(--mw-text-secondary)', lineHeight: 1.35 }}>
                <Lock size={13} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                <span>{v20.plannerTerrainProLock}</span>
              </div>
              <ProBadge />
            </div>
          </GlassCard>
        )
      )}

      {importedGpx && (
        <GlassCard padding="sm">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ minWidth: 0 }}>
              <div
                className="mw-display"
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {importedGpx.name}
              </div>
              <div className="mw-tabular" style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {v12.gpxSummaryLine(
                  importedGpx.distanceKm,
                  importedGpx.elevationGainM,
                  formatDurationMinutes(importedGpx.estimatedDurationMinutes),
                )}
              </div>
              {importedGpx.backtrackInfo && importedGpx.backtrackInfo.detectedSpurCount > 0 && (
                <div
                  style={{
                    marginTop: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '6px',
                    fontSize: '10.5px',
                    lineHeight: 1.3,
                  }}
                >
                  <span
                    className="mw-tabular"
                    style={{
                      color: importedGpx.backtrackInfo.cleaned ? 'var(--mw-gold)' : '#fbbf24',
                      fontWeight: 600,
                    }}
                  >
                    {importedGpx.backtrackInfo.cleaned
                      ? gpxBt.badgeCleaned(
                          importedGpx.backtrackInfo.detectedSpurCount,
                          importedGpx.backtrackInfo.detectedSpurMeters,
                          importedGpx.backtrackInfo.originalDistanceKm,
                        )
                      : gpxBt.badgeDetected(
                          importedGpx.backtrackInfo.detectedSpurCount,
                          importedGpx.backtrackInfo.detectedSpurMeters,
                        )}
                  </span>
                  {!isPro && !importedGpx.backtrackInfo.cleaned && (
                    <button
                      type="button"
                      onClick={() => openPaywall('planner')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '2px 7px',
                        borderRadius: '9999px',
                        border: '1px solid var(--mw-border-hero)',
                        background: 'var(--mw-gold-soft)',
                        color: 'var(--mw-gold)',
                        fontSize: '10px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Crown size={9} />
                      <span>{gpxBt.badgeUnlockPro}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setImportedGpx(null)}
              aria-label="Cerrar resumen GPX"
              style={{
                width: 26,
                height: 26,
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
              <X size={13} />
            </button>
          </div>
        </GlassCard>
      )}

      <div
        style={{
          fontSize: '10.5px',
          color: 'var(--mw-text-muted)',
          textAlign: 'center',
          padding: '2px 8px 4px',
        }}
      >
        {v18.reportMicroFooter}
      </div>
      </div>
    </div>
  );
};
