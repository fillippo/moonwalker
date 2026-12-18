import React, { useEffect } from 'react';
import {
  AlertTriangle,
  Cloud,
  Compass,
  Droplets,
  Eye,
  Flashlight,
  Sparkles,
  SunMedium,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { useI18n } from '@/core/i18n';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV19Strings } from '@/core/i18n/v19Strings';
import { decomposeAtmosphereObstruction } from '@/core/utils/moonScoreCalculator';
import { getEffectivePrecipitationType } from '@/core/utils/precipitationPhysics';
import {
  calculateNaturalNightLight,
  formatNightIlluminance,
  formatOptimalLightPercent,
  formatTwilightLightPercent,
} from '@/core/utils/naturalNightLight';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import type {
  LunarEclipseVisualState,
  SolarEclipseVisualState,
} from '@/core/utils/celestialEvents';
import type { SolarProximityAssessment } from '@/core/utils/solarProximitySafety';
import {
  calculateFeelsLikeC,
  formatTemperature,
  formatWindWithDirection,
} from '@/core/utils/formatters';
import {
  formatAltitudeDeg,
  formatAzimuth,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import type { HourlyMoonEvaluation, UserSettings } from '@/domain/models';
import { PrecipIcon } from './PrecipIcon';
import { RealisticMoonWidget } from './RealisticMoonWidget';

export interface MoonHeroZoomModalProps {
  readonly open: boolean;
  readonly evaluation: HourlyMoonEvaluation;
  readonly eclipseState: LunarEclipseVisualState;
  readonly solarEclipseState?: SolarEclipseVisualState | null;
  readonly solarProximity?: SolarProximityAssessment | null;
  readonly locationName: string;
  readonly temperatureUnit: UserSettings['temperatureUnit'];
  readonly windUnit: UserSettings['windUnit'];
  readonly isLiveTracking?: boolean;
  readonly onClose: () => void;
}

/**
 * Vista ampliada protagonista de la Luna (Zoom al tocar el astro en Inicio).
 * Muestra la Luna en gran formato con nubes, lluvia/nieve y eclipses en tiempo real,
 * acompañada de una ficha limpia y estructurada de luz, fase, clima y efemérides.
 */
export const MoonHeroZoomModal: React.FC<MoonHeroZoomModalProps> = ({
  open,
  evaluation,
  eclipseState,
  solarEclipseState = null,
  solarProximity = null,
  locationName,
  temperatureUnit,
  windUnit,
  isLiveTracking = false,
  onClose,
}) => {
  const { lang, t, v12 } = useI18n();
  const v17 = getV17Strings(lang);
  const v18 = getV18Strings(lang);
  const v19 = getV19Strings(lang);
  const solarSafety = getSolarSafetyStrings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { moon, weather } = evaluation;
  const hasRealWeather = weather.hasRealWeather !== false;
  const atm = decomposeAtmosphereObstruction(weather);
  const naturalLight = calculateNaturalNightLight(moon, weather);
  const precipType = hasRealWeather ? getEffectivePrecipitationType(weather) : 'none';
  const precipIconKind: 'rain' | 'sleet' | 'snow' | 'freezing_rain' | 'storm' =
    weather.severity === 'storm'
      ? 'storm'
      : precipType !== 'none'
        ? precipType
        : weather.temperatureC < 0
          ? 'snow'
          : 'rain';
  const precipWord =
    precipIconKind === 'freezing_rain'
      ? v18.obsFreezingRain
      : precipIconKind === 'sleet'
        ? v18.obsSleet
        : precipIconKind === 'snow'
          ? t.common.snowWord
          : t.common.rainWord;
  const airClarityText = !hasRealWeather
    ? v12.noWeatherDataShort
    : weather.visibilityMeters < 4000
      ? `${v12.airClarityFog} (~${(weather.visibilityMeters / 1000).toFixed(1)} km)`
      : weather.visibilityMeters < 10_000
        ? v12.airClarityHaze
        : v12.airClarityClear;
  const isSupermoon = moon.illuminationPercent >= 97 && moon.position.distanceKm <= 363_500;
  const waxingWaningLabel = moon.isWaxing ? v12.moonZoomWaxing : v12.moonZoomWaning;
  const trendLabel = t.trends[moon.position.trend];
  const moonriseStr = moon.moonriseUtcMs ? formatLocalTime(moon.moonriseUtcMs, lang) : '--:--';
  const moonsetStr = moon.moonsetUtcMs ? formatLocalTime(moon.moonsetUtcMs, lang) : '--:--';

  const hasSolarEclipse = Boolean(
    solarEclipseState &&
      (solarEclipseState.stage === 'total' ||
        solarEclipseState.stage === 'annular' ||
        solarEclipseState.stage === 'partial'),
  );
  const solarEclipseBadgeText = hasSolarEclipse && solarEclipseState
    ? solarEclipseState.stage === 'total'
      ? v12.solarEclipseTotal
      : solarEclipseState.stage === 'annular'
        ? v12.solarEclipseAnnular
        : v12.solarEclipsePartial(Math.round(solarEclipseState.obscuration * 100))
    : null;
  const solarEclipsePeakStr =
    hasSolarEclipse && solarEclipseState?.peakUtcMs
      ? v12.eclipsePeakAt(formatLocalTime(solarEclipseState.peakUtcMs, lang))
      : null;

  const hasEclipse = eclipseState.stage !== 'none' || hasSolarEclipse;
  const eclipseBadgeText =
    eclipseState.stage === 'total'
      ? v12.eclipseBloodMoon
      : eclipseState.stage === 'partial'
        ? v12.eclipsePartial(Math.round(eclipseState.umbraCoverage * 100))
        : eclipseState.stage === 'penumbral'
          ? v12.eclipsePenumbral
          : null;

  const eclipsePeakStr = eclipseState.peakUtcMs
    ? v12.eclipsePeakAt(formatLocalTime(eclipseState.peakUtcMs, lang))
    : null;

  const capitalizeWord = (s: string) => (s.length > 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  const cellStyle: React.CSSProperties = {
    padding: '10px 12px',
    borderRadius: '15px',
    background: nightVision ? 'rgba(18, 2, 4, 0.92)' : 'rgba(255, 255, 255, 0.04)',
    border: '1px solid var(--mw-border)',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    minWidth: 0,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.phases[moon.phaseName]}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 85,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '14px 12px',
        background: nightVision ? 'rgba(0, 0, 0, 0.92)' : 'rgba(3, 8, 22, 0.84)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        cursor: 'pointer',
      }}
    >
      <div
        className="mw-moon-hero-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '26px',
          padding: '16px 16px 14px',
          background: nightVision
            ? '#070102'
            : 'linear-gradient(165deg, rgba(16, 28, 56, 0.98) 0%, rgba(8, 16, 36, 0.99) 100%)',
          border: `1.5px solid ${
            nightVision
              ? 'var(--mw-border-hero)'
              : hasEclipse
                ? 'rgba(234, 88, 12, 0.55)'
                : 'rgba(247, 210, 106, 0.34)'
          }`,
          boxShadow: nightVision
            ? '0 0 0 1px rgba(224, 72, 62, 0.25)'
            : '0 26px 68px rgba(0, 0, 0, 0.78)',
          cursor: 'default',
          animation: 'mwZoomIn 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Cabecera limpia: lugar + hora simulada + botón cerrar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--mw-text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {locationName}
            </div>
            <div className="mw-tabular" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--mw-gold)' }}>
              {isLiveTracking
                ? `${t.common.live} · ${formatLocalTime(evaluation.timestampUtcMs, lang)}`
                : `${formatLocalShortDate(evaluation.timestampUtcMs, lang)} · ${formatLocalTime(evaluation.timestampUtcMs, lang)}`}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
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
              flexShrink: 0,
            }}
          >
            <X size={17} />
          </button>
        </div>

        <div className="mw-moon-hero-grid">
        {/* Escenario central protagonista: Luna en gran formato */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginTop: '2px',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              position: 'relative',
              marginTop: '0px',
              marginBottom: '2px',
              maxWidth: '100%',
              display: 'inline-flex',
              justifyContent: 'center',
            }}
          >
            <RealisticMoonWidget
              phase={moon.phase}
              visualTiltRad={moon.position.visualTiltRad}
              altitudeDeg={moon.position.altitudeDeg}
              sunAltitudeDeg={moon.sunAltitudeDeg}
              cloudsPercent={hasRealWeather ? weather.cloudsPercent : 0}
              cloudLowPercent={hasRealWeather ? weather.cloudLowPercent : 0}
              cloudMediumPercent={hasRealWeather ? weather.cloudMediumPercent : 0}
              cloudHighPercent={hasRealWeather ? weather.cloudHighPercent : 0}
              fogPercent={hasRealWeather ? weather.fogPercent : 0}
              precipitationProbabilityPercent={hasRealWeather ? weather.precipitationProbabilityPercent : 0}
              precipitationMm={hasRealWeather ? weather.precipitationMm : 0}
              windSpeedMs={hasRealWeather ? weather.windSpeedMs : 0}
              temperatureC={weather.temperatureC}
              visibilityMeters={hasRealWeather ? weather.visibilityMeters : 18_000}
              weatherSeverity={hasRealWeather ? weather.severity : 'clear'}
              precipitationType={hasRealWeather ? weather.precipitationType : 'none'}
              eclipseState={eclipseState}
              solarEclipseState={solarEclipseState}
              solarProximity={solarProximity}
              size={176}
            />
            {solarProximity && solarProximity.level !== 'safe' && (() => {
              const isDanger = solarProximity.level === 'danger';
              const isTotality = solarProximity.level === 'eclipse_totality';
              const sepLabel =
                solarProximity.separationDeg < 1
                  ? '<1°'
                  : solarProximity.separationDeg < 10
                    ? `${solarProximity.separationDeg.toFixed(1)}°`
                    : `${Math.round(solarProximity.separationDeg)}°`;
              return (
                <span
                  className={isDanger ? 'mw-tabular mw-solar-danger-pulse' : 'mw-tabular'}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '10px',
                    pointerEvents: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 7px',
                    borderRadius: '7px',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    lineHeight: 1.15,
                    background: isDanger
                      ? nightVision
                        ? 'rgba(176, 26, 26, 0.94)'
                        : 'rgba(220, 38, 38, 0.92)'
                      : isTotality
                        ? nightVision
                          ? 'rgba(136, 36, 24, 0.90)'
                          : 'rgba(180, 120, 18, 0.90)'
                        : nightVision
                          ? 'rgba(128, 32, 22, 0.90)'
                          : 'rgba(217, 119, 6, 0.88)',
                    border: isDanger
                      ? nightVision
                        ? '1px solid rgba(248, 113, 113, 0.72)'
                        : '1px solid rgba(254, 202, 202, 0.72)'
                      : nightVision
                        ? '1px solid rgba(224, 72, 62, 0.55)'
                        : '1px solid rgba(253, 230, 138, 0.6)',
                    color: nightVision ? '#FCA5A5' : '#FFFDF7',
                  }}
                >
                  {isDanger && <AlertTriangle size={10} strokeWidth={2.6} />}
                  <span>{isTotality ? '☀ 100%' : `☀ ${sepLabel}`}</span>
                </span>
              );
            })()}
          </div>

          <h2
            className="mw-display"
            style={{
              margin: '4px 0 0',
              fontSize: '21px',
              fontWeight: 800,
              color: 'var(--mw-text-primary)',
              textAlign: 'center',
              lineHeight: 1.2,
            }}
          >
            {t.phases[moon.phaseName]}
          </h2>

          {/* Píldoras de fase (Creciente/Menguante, Edad lunar, Superluna, Eclipse en vivo) */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '6px',
              marginTop: '7px',
            }}
          >
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: 'var(--mw-gold)',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                padding: '3px 10px',
                borderRadius: '9999px',
              }}
            >
              {moon.isWaxing ? '↗ ' : '↘ '}
              {waxingWaningLabel}
            </span>

            <span
              className="mw-tabular"
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--mw-text-secondary)',
                background: 'var(--mw-surface-subtle)',
                border: '1px solid var(--mw-border)',
                padding: '3px 10px',
                borderRadius: '9999px',
              }}
            >
              {v12.moonZoomAge(moon.ageDays)}
            </span>

            {isSupermoon && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--mw-gold)',
                  background: 'var(--mw-gold-soft)',
                  border: '1px solid var(--mw-border-hero)',
                  padding: '3px 9px',
                  borderRadius: '9999px',
                }}
              >
                <Sparkles size={11} />
                {v12.moonZoomSupermoon}
              </span>
            )}
          </div>

          {hasSolarEclipse && solarEclipseBadgeText && (
            <div
              className="mw-tabular"
              style={{
                marginTop: '7px',
                fontSize: '12px',
                fontWeight: 700,
                color: nightVision ? '#FF6B61' : '#FDE68A',
                background: nightVision ? 'rgba(90, 12, 12, 0.55)' : 'rgba(217, 119, 6, 0.24)',
                border: nightVision
                  ? '1px solid rgba(224, 72, 62, 0.55)'
                  : '1px solid rgba(251, 191, 36, 0.58)',
                padding: '4px 11px',
                borderRadius: '9999px',
                textAlign: 'center',
              }}
            >
              ☀️ {solarEclipseBadgeText}
              {solarEclipsePeakStr ? ` · ${solarEclipsePeakStr}` : ''}
            </div>
          )}

          {eclipseState.stage !== 'none' && eclipseBadgeText && (
            <div
              className="mw-tabular"
              style={{
                marginTop: '7px',
                fontSize: '12px',
                fontWeight: 700,
                color: nightVision ? '#FF6B61' : '#FDBA74',
                background: nightVision ? 'rgba(90, 12, 12, 0.55)' : 'rgba(194, 65, 12, 0.24)',
                border: nightVision
                  ? '1px solid rgba(224, 72, 62, 0.55)'
                  : '1px solid rgba(249, 115, 22, 0.55)',
                padding: '4px 11px',
                borderRadius: '9999px',
                textAlign: 'center',
              }}
            >
              🌑 {eclipseBadgeText}
              {eclipsePeakStr ? ` · ${eclipsePeakStr}` : ''}
            </div>
          )}
        </div>

        <div className="mw-moon-hero-details">
        {solarProximity && solarProximity.level !== 'safe' && (() => {
          const isDanger = solarProximity.level === 'danger';
          const isTotality = solarProximity.level === 'eclipse_totality';
          const degStr =
            solarProximity.separationDeg < 1
              ? '<1'
              : solarProximity.separationDeg.toFixed(1);
          const headline = isDanger
            ? solarSafety.zoomDangerHeadline(degStr)
            : isTotality
              ? solarSafety.zoomTotalityHeadline
              : solarSafety.zoomCautionHeadline(degStr);
          const dirLine =
            solarProximity.relativeDirection === 'behind' || solarProximity.isSolarEclipse
              ? solarSafety.zoomBehindNote(degStr)
              : solarSafety.zoomDirectionNote(
                  degStr,
                  solarSafety.directionLabel(solarProximity.relativeDirection),
                );
          const advice = isTotality
            ? solarSafety.zoomTotalityAdvice
            : isDanger
              ? solarProximity.isSolarEclipse
                ? solarSafety.zoomDangerEclipseAdvice
                : solarSafety.zoomDangerAdvice
              : solarProximity.lowSunAttenuated
                ? solarSafety.zoomLowSunAdvice
                : solarSafety.zoomCautionAdvice;

          return (
            <div
              role="alert"
              style={{
                marginBottom: '9px',
                padding: '9px 11px',
                borderRadius: '14px',
                background: isDanger
                  ? nightVision
                    ? 'rgba(136, 18, 18, 0.36)'
                    : 'rgba(220, 38, 38, 0.16)'
                  : nightVision
                    ? 'rgba(98, 22, 16, 0.30)'
                    : 'rgba(217, 119, 6, 0.15)',
                border: isDanger
                  ? nightVision
                    ? '1px solid rgba(239, 68, 68, 0.52)'
                    : '1px solid rgba(248, 113, 113, 0.48)'
                  : nightVision
                    ? '1px solid rgba(224, 72, 62, 0.42)'
                    : '1px solid rgba(251, 191, 36, 0.44)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                className="mw-tabular"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: isDanger
                    ? nightVision
                      ? '#FCA5A5'
                      : '#FECACA'
                    : nightVision
                      ? 'var(--mw-gold)'
                      : '#FDE68A',
                }}
              >
                <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                <span>{headline}</span>
              </div>
              <div
                style={{
                  fontSize: '11px',
                  lineHeight: 1.4,
                  color: 'var(--mw-text-primary)',
                  opacity: 0.94,
                }}
              >
                {dirLine} {advice}
              </div>
              {solarProximity.hasAtmosphericMaskingNote && (
                <div
                  style={{
                    fontSize: '10.5px',
                    lineHeight: 1.35,
                    color: isDanger
                      ? nightVision
                        ? '#FCA5A5'
                        : '#FCA5A5'
                      : nightVision
                        ? 'var(--mw-text-secondary)'
                        : '#FCD34D',
                    fontWeight: 600,
                    marginTop: '1px',
                  }}
                >
                  {solarSafety.zoomCloudMaskNote}
                </div>
              )}
            </div>
          );
        })()}
        {/* Matriz 2x2 de información principal del momento lunar */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {/* 1. Luz lunar & Score */}
          <div style={cellStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              <SunMedium size={13} color="var(--mw-gold)" />
              <span>{capitalizeWord(t.common.lightShort)}</span>
            </div>
            <div className="mw-display mw-tabular" style={{ fontSize: '21px', fontWeight: 800, color: 'var(--mw-gold)', lineHeight: 1.15 }}>
              {!naturalLight.isDayOrBrightTwilight
                ? formatOptimalLightPercent(naturalLight.totalOptimalRefPercent)
                : naturalLight.isTwilight && moon.position.altitudeDeg <= 0
                  ? formatTwilightLightPercent(naturalLight.totalOptimalRefPercent)
                  : moon.position.altitudeDeg <= 0
                    ? '0%'
                    : `${moon.illuminationPercent}%`}
            </div>
            <div className="mw-tabular" style={{ fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              {evaluation.daytimeVisibility && moon.position.altitudeDeg > 0
                ? `${evaluation.daytimeVisibility.visibilityPercent}% ${t.daytime.visibleUnit}`
                : moon.position.altitudeDeg <= 0 && naturalLight.isDayOrBrightTwilight
                  ? `${v19.nightLightDiskPhaseShort} ${moon.illuminationPercent}% · ${naturalLight.isTwilight ? t.daytime.twilightPill : t.daytime.daytimePill}`
                  : `${v19.nightLightDiskPhaseShort} ${moon.illuminationPercent}% · ${evaluation.score}/100`}
            </div>
          </div>

          {/* 2. Nubes / Cirros / Niebla & Lluvia / Nieve desglosados */}
          <div style={cellStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              <Cloud size={13} color="var(--mw-silver)" />
              <span>{t.home.cloudsRain}</span>
            </div>
            <div
              className="mw-display mw-tabular"
              style={{
                fontSize: hasRealWeather && atm.fogPercent >= 20 && atm.nonFogCloudsPercent >= 10 ? '15.5px' : '19px',
                fontWeight: 800,
                color: 'var(--mw-text-primary)',
                lineHeight: 1.2,
              }}
            >
              {!hasRealWeather
                ? '—'
                : atm.fogPercent >= 20 && atm.nonFogCloudsPercent >= 10
                  ? `${atm.nonFogCloudsPercent}% ${atm.isCirrusDominant ? v18.obsCirrus.toLowerCase() : v18.obsClouds.toLowerCase()} · ${atm.fogPercent}% ${v18.obsFog.toLowerCase()}`
                  : atm.fogPercent >= 20
                    ? `${atm.fogPercent}% ${v18.obsFog}`
                    : `${atm.nonFogCloudsPercent}% ${atm.isCirrusDominant ? v18.obsCirrus : v18.obsClouds}`}
            </div>
            <div
              className="mw-tabular"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                color: 'var(--mw-text-secondary)',
              }}
            >
              {hasRealWeather ? (
                <>
                  {weather.precipitationMm >= 0.08 || weather.precipitationProbabilityPercent >= 40 ? (
                    <PrecipIcon type={precipIconKind} size={12} nightVision={nightVision} />
                  ) : (
                    <Droplets size={11} color={nightVision ? 'var(--mw-gold)' : '#7DD3FC'} />
                  )}
                  <span>
                    {precipWord} {weather.precipitationProbabilityPercent}%
                    {weather.precipitationMm >= 0.08 ? ` (${weather.precipitationMm.toFixed(1)}mm)` : ''}
                  </span>
                </>
              ) : (
                <span>{v12.noWeatherDataShort}</span>
              )}
            </div>
          </div>

          {/* 3. Temperatura (y sensación térmica) & Viento con flecha */}
          <div style={cellStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              <Thermometer size={13} color="var(--mw-gold)" />
              <span>{t.home.tempWind}</span>
            </div>
            <div
              className="mw-display mw-tabular"
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: '5px',
                flexWrap: 'wrap',
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--mw-text-primary)',
                lineHeight: 1.15,
              }}
            >
              <span>{hasRealWeather ? formatTemperature(weather.temperatureC, temperatureUnit) : '—'}</span>
              {hasRealWeather && (
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--mw-text-secondary)' }}>
                  {v17.feelsLikeShort}{' '}
                  {formatTemperature(
                    weather.feelsLikeC ??
                      calculateFeelsLikeC(
                        weather.temperatureC,
                        weather.windSpeedMs,
                        weather.relativeHumidityPercent,
                      ),
                    temperatureUnit,
                  )}
                </span>
              )}
            </div>
            <div
              className="mw-tabular"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                color: 'var(--mw-text-secondary)',
              }}
            >
              <Wind size={11} />
              <span>
                {hasRealWeather
                  ? `${formatWindWithDirection(weather.windSpeedMs, windUnit, weather.windFromDirectionDeg, lang)}${
                      typeof weather.relativeHumidityPercent === 'number'
                        ? ` · ${weather.relativeHumidityPercent}%`
                        : ''
                    }`
                  : '—'}
              </span>
            </div>
          </div>

          {/* 4. Posición Celeste & Distancia Tierra-Luna */}
          <div style={cellStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              <Compass size={13} color="var(--mw-gold)" />
              <span>{t.home.altAz}</span>
            </div>
            <div className="mw-display mw-tabular" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--mw-text-primary)', lineHeight: 1.2 }}>
              {formatAltitudeDeg(moon.position.altitudeDeg)} · {formatAzimuth(moon.position.azimuthDeg, lang)}
            </div>
            <div className="mw-tabular" style={{ fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
              {trendLabel} · {Math.round(moon.position.distanceKm).toLocaleString()} km
            </div>
          </div>
        </div>

        {/* Franja nocturna/crepuscular compacta: reparto Luna / Estrellas / Crepúsculo + nivel de luz auxiliar */}
        {!naturalLight.isDaytime && (
          <div
            className="mw-tabular"
            style={{
              marginTop: '9px',
              padding: '9px 11px',
              borderRadius: '14px',
              background: nightVision ? 'rgba(20, 3, 4, 0.92)' : 'rgba(255, 255, 255, 0.04)',
              border: `1px solid ${nightVision ? 'rgba(224, 72, 62, 0.34)' : 'rgba(148, 163, 184, 0.22)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '11.5px',
              }}
            >
              <span style={{ color: 'var(--mw-text-secondary)', fontWeight: 600 }}>
                {v19.nightLightMoonSource}{' '}
                <strong style={{ color: 'var(--mw-gold)' }}>
                  {moon.position.altitudeDeg <= 0
                    ? '0%'
                    : formatOptimalLightPercent(naturalLight.moonOptimalRefPercent)}
                </strong>
                {' · '}
                {v19.nightLightStarSource}{' '}
                <strong style={{ color: 'var(--mw-text-primary)' }}>
                  +{formatOptimalLightPercent(naturalLight.starlightOptimalRefPercent)}
                </strong>
                {naturalLight.twilightSharePercent > 0 && (
                  <>
                    {' · '}
                    {v19.nightLightTwilightSource}{' '}
                    <strong style={{ color: 'var(--mw-text-primary)' }}>
                      {naturalLight.isTwilight && naturalLight.twilightOptimalRefPercent > 100
                        ? '>100%'
                        : `+${formatOptimalLightPercent(naturalLight.twilightOptimalRefPercent)}`}
                    </strong>
                  </>
                )}
              </span>
              <span style={{ fontWeight: 700, color: 'var(--mw-gold)', flexShrink: 0 }}>
                ~{formatNightIlluminance(naturalLight.totalMlx)}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11.5px',
                color: 'var(--mw-text-primary)',
                fontWeight: 600,
              }}
            >
              <Flashlight size={12} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
              <span>{v19.headlampBadges[naturalLight.headlampLevel]}</span>
              {hasRealWeather && (
                <span style={{ color: 'var(--mw-text-secondary)', fontWeight: 500, marginLeft: 'auto', fontSize: '11px' }}>
                  {v19.nightLightWeatherPass(naturalLight.starlightWeatherTransmissionPercent)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Franja inferior compacta: Salida, Puesta y Visibilidad horizontal */}
        <div
          className="mw-tabular"
          style={{
            marginTop: '9px',
            padding: '8px 12px',
            borderRadius: '13px',
            background: 'var(--mw-surface-subtle)',
            border: '1px solid var(--mw-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12px',
            color: 'var(--mw-text-secondary)',
          }}
        >
          <span>
            <strong style={{ color: 'var(--mw-text-primary)' }}>↑ {moonriseStr}</strong>
            {' · '}
            <strong style={{ color: 'var(--mw-text-primary)' }}>↓ {moonsetStr}</strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Eye size={12} />
            <strong style={{ color: 'var(--mw-text-primary)' }}>
              {airClarityText}
            </strong>
          </span>
        </div>
        </div>
        </div>

        <div
          style={{
            marginTop: '10px',
            fontSize: '11.5px',
            color: 'var(--mw-text-muted)',
            textAlign: 'center',
          }}
        >
          {t.common.tapOutsideToClose}
        </div>
      </div>
    </div>
  );
};
