import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Lock, Share2, Sparkles, Upload, X } from 'lucide-react';
import { AstronomyConstants } from '@/core/constants/appConstants';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { getV22Strings } from '@/core/i18n/v22Strings';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useSavedGpxStore } from '@/core/state/useSavedGpxStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { shareGpxXmlFile } from '@/core/utils/breadcrumbGpxExporter';
import { parseGpxXml } from '@/core/utils/gpxParser';
import { buildRouteTerrainNarrative } from '@/core/utils/routeTerrainAnalyzer';
import {
  renderShareWalkCardBlob,
  shareMoonWalkInvite,
  type ShareWalkCardParams,
} from '@/core/utils/shareWalkCard';
import { buildProRouteReport } from '@/core/utils/routeReportBuilder';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import type {
  HourlyMoonEvaluation,
  OptimalWindow,
  SavedLocation,
  UserSettings,
} from '@/domain/models';

export interface ShareWalkModalProps {
  readonly open: boolean;
  readonly location: SavedLocation;
  readonly optimalWindow: OptimalWindow | null;
  readonly evaluations: readonly HourlyMoonEvaluation[];
  readonly selectedIndex: number;
  readonly temperatureUnit: UserSettings['temperatureUnit'];
  readonly onClose: () => void;
  readonly onShared?: () => void;
}

const CUSTOM_DURATIONS_MIN = [60, 90, 120, 180, 240] as const;

/**
 * Construye una ventana personalizada a partir del instante seleccionado por el usuario
 * en el Simulador Horario y la duración elegida (1h, 1h 30m, 2h, 3h, 4h), calculando
 * el Score medio real, iluminación media, nubosidad media y temperatura media del tramo.
 */
function buildCustomSelectionWindow(
  evaluations: readonly HourlyMoonEvaluation[],
  startIndex: number,
  durationMinutes: number,
): { windowData: OptimalWindow; avgTempC: number; repEval: HourlyMoonEvaluation } | null {
  if (evaluations.length === 0) return null;
  const safeStart = Math.max(0, Math.min(evaluations.length - 1, startIndex));
  const stepMin = AstronomyConstants.TIME_STEP_MINUTES;
  const stepsCount = Math.max(1, Math.round(durationMinutes / stepMin));
  const safeEnd = Math.min(evaluations.length - 1, safeStart + stepsCount);

  const slice = evaluations.slice(safeStart, safeEnd + 1);
  if (slice.length === 0) return null;

  let sumScore = 0;
  let sumIllum = 0;
  let sumClouds = 0;
  let sumTemp = 0;
  let peakScore = -1;
  let peakUtcMs = slice[0].timestampUtcMs;

  for (const ev of slice) {
    sumScore += ev.score;
    sumIllum += ev.moon.illuminationPercent;
    sumClouds += ev.weather.cloudsPercent;
    sumTemp += ev.weather.temperatureC;
    if (ev.score > peakScore) {
      peakScore = ev.score;
      peakUtcMs = ev.timestampUtcMs;
    }
  }

  const n = slice.length;
  const startUtcMs = slice[0].timestampUtcMs;
  const endUtcMs = startUtcMs + durationMinutes * 60_000;
  const averageScore = Math.round(sumScore / n);
  const repEval = slice[Math.floor(n / 2)] ?? slice[0];

  return {
    windowData: {
      startUtcMs,
      endUtcMs,
      durationMinutes,
      averageScore,
      peakScore: Math.max(0, peakScore),
      peakUtcMs,
      averageIlluminationPercent: Math.round(sumIllum / n),
      averageCloudsPercent: Math.round(sumClouds / n),
      meetsIdealThreshold: averageScore >= 65,
      summaryText: '',
    },
    avgTempC: sumTemp / n,
    repEval,
  };
}

export const ShareWalkModal: React.FC<ShareWalkModalProps> = ({
  open,
  location,
  optimalWindow,
  evaluations,
  selectedIndex,
  temperatureUnit,
  onClose,
  onShared,
}) => {
  const { lang, t, v12 } = useI18n();
  const v20 = getV20Strings(lang);
  const v22 = getV22Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const savedGpxRoutes = useSavedGpxStore((s) => s.routes);
  const setLinkedRoute = useMoonWalkerStore((s) => s.setLinkedRoute);
  const setPlannedDurationMinutes = useMoonWalkerStore((s) => s.setPlannedDurationMinutes);
  const windUnit = useMoonWalkerStore((s) => s.settings.windUnit);
  const gpxShareInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'optimal' | 'custom'>(optimalWindow ? 'optimal' : 'custom');
  const [aspectRatio, setAspectRatio] = useState<'4:5' | '9:16'>('4:5');
  const [durationMin, setDurationMin] = useState<number>(120);
  const [message, setMessage] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  // Reiniciar selección lógica al abrir el modal
  useEffect(() => {
    if (!open) return;
    setMode(optimalWindow ? 'optimal' : 'custom');
  }, [open, optimalWindow]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const effectiveMode: 'optimal' | 'custom' =
    mode === 'optimal' && optimalWindow ? 'optimal' : 'custom';

  const customData = useMemo(
    () => buildCustomSelectionWindow(evaluations, selectedIndex, durationMin),
    [evaluations, selectedIndex, durationMin],
  );

  const activeSelection = useMemo(() => {
    // Extraer ventana de ~24h (97 puntos) centrada en la franja elegida para el Mini Arco Lunar
    const sliceAround = (centerUtcMs: number): HourlyMoonEvaluation[] => {
      if (evaluations.length <= 97) return [...evaluations];
      let bestIdx = 0;
      let bestDiff = Infinity;
      for (let i = 0; i < evaluations.length; i += 1) {
        const d = Math.abs(evaluations[i].timestampUtcMs - centerUtcMs);
        if (d < bestDiff) {
          bestDiff = d;
          bestIdx = i;
        }
      }
      const start = Math.max(0, Math.min(evaluations.length - 97, bestIdx - 48));
      return evaluations.slice(start, start + 97);
    };

    if (effectiveMode === 'optimal' && optimalWindow) {
      const midUtcMs = (optimalWindow.startUtcMs + optimalWindow.endUtcMs) / 2;
      let repEval = evaluations[selectedIndex] ?? evaluations[0];
      let bestDiff = Infinity;
      for (const ev of evaluations) {
        const d = Math.abs(ev.timestampUtcMs - midUtcMs);
        if (d < bestDiff) {
          bestDiff = d;
          repEval = ev;
        }
      }
      if (!repEval) return null;
      return {
        windowData: optimalWindow,
        tempC: repEval.weather.temperatureC,
        phase: repEval.moon.phase,
        phaseName: t.phases[repEval.moon.phaseName],
        cardHeading: t.optimalWindow.title,
        isCustomProposal: false,
        representativeEval: repEval,
        arcEvaluations: sliceAround(midUtcMs),
      };
    }

    if (!customData) return null;
    const midUtcMs = (customData.windowData.startUtcMs + customData.windowData.endUtcMs) / 2;
    return {
      windowData: customData.windowData,
      tempC: customData.avgTempC,
      phase: customData.repEval.moon.phase,
      phaseName: t.phases[customData.repEval.moon.phaseName],
      cardHeading: v12.shareCardProposalTitle,
      isCustomProposal: true,
      representativeEval: customData.repEval,
      arcEvaluations: sliceAround(midUtcMs),
    };
  }, [
    effectiveMode,
    optimalWindow,
    customData,
    evaluations,
    selectedIndex,
    t.phases,
    t.optimalWindow.title,
    v12.shareCardProposalTitle,
  ]);

  // Informe breve por 3 tercios (exclusivo Pro, incluido en la tarjeta y mensaje compartido)
  const proRouteReport = useMemo(() => {
    if (!isPro || !activeSelection) return null;
    return buildProRouteReport({
      evaluations,
      startUtcMs: activeSelection.windowData.startUtcMs,
      endUtcMs: activeSelection.windowData.endUtcMs,
      temperatureUnit,
      windUnit,
      lang,
    });
  }, [isPro, activeSelection, evaluations, temperatureUnit, windUnit, lang]);

  // Actualizar el mensaje predeterminado cada vez que cambia el modo o la duración
  useEffect(() => {
    if (!open || !activeSelection) return;
    const w = activeSelection.windowData;
    const dateStr = formatLocalShortDate(w.startUtcMs, lang);
    const rangeStr = `${formatLocalTime(w.startUtcMs, lang)}–${formatLocalTime(w.endUtcMs, lang)}`;
    const durStr = formatDurationMinutes(w.durationMinutes);
    const baseMsg =
      effectiveMode === 'optimal'
        ? v12.shareDefaultOptimalMsg(location.name, dateStr, rangeStr, durStr, w.averageScore)
        : v12.shareDefaultCustomMsg(location.name, dateStr, rangeStr, durStr, w.averageScore);
    const terrainLine =
      isPro && linkedRoute?.terrainAnalysis
        ? buildRouteTerrainNarrative(linkedRoute.terrainAnalysis, lang).cardBriefLine
        : '';
    const extraLines = [
      proRouteReport ? `📋 ${proRouteReport.cardBriefLine}` : '',
      terrainLine ? `🌲 ${terrainLine}` : '',
    ].filter(Boolean);
    const nextMsg = extraLines.length > 0 ? `${baseMsg}\n${extraLines.join('\n')}` : baseMsg;
    setMessage(nextMsg);
  }, [open, activeSelection, effectiveMode, lang, location.name, v12, proRouteReport, isPro, linkedRoute?.terrainAnalysis]);

  // Generar vista previa viva de la tarjeta PNG (exactamente igual a la que se compartirá)
  useEffect(() => {
    if (!open || !activeSelection) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    const params: ShareWalkCardParams = {
      location,
      windowData: activeSelection.windowData,
      phase: activeSelection.phase,
      phaseName: activeSelection.phaseName,
      temperatureC: activeSelection.tempC,
      temperatureUnit,
      windUnit,
      lang,
      cardHeading: activeSelection.cardHeading,
      isCustomProposal: activeSelection.isCustomProposal,
      representativeEval: activeSelection.representativeEval,
      arcEvaluations: activeSelection.arcEvaluations,
      aspectRatio: isPro ? aspectRatio : '4:5',
      linkedRoute,
      proRouteReport,
    };

    void renderShareWalkCardBlob(params).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setPreviewUrl(objectUrl);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, activeSelection, location, temperatureUnit, windUnit, lang, aspectRatio, isPro, linkedRoute, proRouteReport]);

  if (!open || !activeSelection) return null;

  const matchingSavedGpx = linkedRoute
    ? savedGpxRoutes.find(
        (r) =>
          r.name.trim().toLowerCase() === linkedRoute.name.trim().toLowerCase() &&
          (linkedRoute.distanceKm === undefined ||
            Math.abs(r.distanceKm - linkedRoute.distanceKm) <= 0.1),
      ) ?? null
    : null;

  const handleShareGpxTrack = async () => {
    if (!matchingSavedGpx) return;
    const linkLine = linkedRoute?.sourceUrl ? `\n${linkedRoute.sourceUrl}` : '';
    await shareGpxXmlFile({
      fileName: matchingSavedGpx.fileName,
      xml: matchingSavedGpx.xml,
      title: matchingSavedGpx.name,
      text: `${matchingSavedGpx.name} · ${matchingSavedGpx.distanceKm} km · +${matchingSavedGpx.elevationGainM} m${linkLine}`,
    });
  };

  const handleConfirmShare = async () => {
    setIsSharing(true);
    try {
      await shareMoonWalkInvite({
        location,
        windowData: activeSelection.windowData,
        phase: activeSelection.phase,
        phaseName: activeSelection.phaseName,
        temperatureC: activeSelection.tempC,
        temperatureUnit,
        windUnit,
        lang,
        cardHeading: activeSelection.cardHeading,
        customMessage: message,
        isCustomProposal: activeSelection.isCustomProposal,
        representativeEval: activeSelection.representativeEval,
        arcEvaluations: activeSelection.arcEvaluations,
        aspectRatio: isPro ? aspectRatio : '4:5',
        linkedRoute,
        proRouteReport,
      });
      onShared?.();
      onClose();
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={v12.shareModalTitle}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 88,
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
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '24px',
          padding: '16px',
          background: nightVision
            ? '#070102'
            : 'linear-gradient(160deg, rgba(19, 31, 60, 0.98) 0%, rgba(8, 16, 36, 0.99) 100%)',
          border: `1.5px solid ${nightVision ? 'var(--mw-border-hero)' : 'rgba(247, 210, 106, 0.36)'}`,
          boxShadow: nightVision ? 'none' : '0 24px 64px rgba(0, 0, 0, 0.78)',
          cursor: 'default',
          animation: 'mwZoomIn 170ms cubic-bezier(0.22, 1, 0.36, 1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '11px',
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Share2 size={16} color="var(--mw-gold)" />
            <span className="mw-display" style={{ fontSize: '16px', fontWeight: 700 }}>
              {v12.shareModalTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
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
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Selector de modo: Ventana Óptima vs Mi selección */}
        <div style={{ display: 'grid', gridTemplateColumns: optimalWindow ? '1fr 1fr' : '1fr', gap: '7px' }}>
          {optimalWindow && (
            <button
              type="button"
              onClick={() => setMode('optimal')}
              style={{
                padding: '9px 10px',
                borderRadius: '13px',
                border:
                  effectiveMode === 'optimal'
                    ? '1.5px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                background:
                  effectiveMode === 'optimal' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                color:
                  effectiveMode === 'optimal' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={13} />
              <span>{v12.shareModeOptimal}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('custom')}
            style={{
              padding: '9px 10px',
              borderRadius: '13px',
              border:
                effectiveMode === 'custom'
                  ? '1.5px solid var(--mw-border-hero)'
                  : '1px solid var(--mw-border)',
              background:
                effectiveMode === 'custom' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
              color: effectiveMode === 'custom' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <Clock size={13} />
            <span>
              {v12.shareModeCustom} ({formatLocalTime(evaluations[selectedIndex]?.timestampUtcMs ?? Date.now(), lang)})
            </span>
          </button>
        </div>

        {/* Selector compacto de formato: Feed 4:5 (Base) vs Stories 9:16 (Pro) */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setAspectRatio('4:5')}
            style={{
              flex: 1,
              padding: '6px 8px',
              borderRadius: '10px',
              border: aspectRatio === '4:5' ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
              background: aspectRatio === '4:5' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
              color: aspectRatio === '4:5' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {v12.shareFormatFeed}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isPro) {
                openPaywall('general');
                return;
              }
              setAspectRatio('9:16');
            }}
            style={{
              flex: 1,
              padding: '6px 8px',
              borderRadius: '10px',
              border:
                isPro && aspectRatio === '9:16'
                  ? '1px solid var(--mw-border-hero)'
                  : '1px solid var(--mw-border)',
              background:
                isPro && aspectRatio === '9:16' ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
              color:
                isPro && aspectRatio === '9:16' ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            {!isPro && <Lock size={11} color="var(--mw-gold)" />}
            <span>{v12.shareFormatStory}</span>
          </button>
        </div>

        {/* Selector de duración (solo cuando el usuario escoge "Mi selección") */}
        {effectiveMode === 'custom' && (
          <div>
            <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginBottom: '5px' }}>
              {v12.shareDurationLabel}
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {CUSTOM_DURATIONS_MIN.map((mins) => {
                const active = durationMin === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMin(mins)}
                    className="mw-tabular"
                    style={{
                      flex: '1 1 54px',
                      padding: '6px 8px',
                      borderRadius: '10px',
                      border: active
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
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
        )}

        {/* Simulación en vivo de la tarjeta PNG */}
        <input
          ref={gpxShareInputRef}
          type="file"
          accept=".gpx,application/gpx+xml,text/xml"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || !linkedRoute) return;
            try {
              const text = await file.text();
              const parsed = parseGpxXml(text, file.name);
              if (!parsed) return;
              setLinkedRoute({
                ...linkedRoute,
                distanceKm: parsed.distanceKm,
                elevationGainM: parsed.elevationGainM,
                maxElevationM: parsed.maxElevationM,
                minElevationM: parsed.minElevationM,
                estimatedDurationMinutes: parsed.estimatedDurationMinutes,
                elevationProfile: parsed.elevationProfile,
                trackPoints: parsed.trackPoints,
                sampledCoords: parsed.sampledCoords,
                slopeSummary: parsed.slopeSummary,
                terrainAnalysis: null,
                latitude: parsed.centerLat,
                longitude: parsed.centerLon,
                locationNeedsConfirm: false,
              });
              if (isPro) {
                setPlannedDurationMinutes(parsed.estimatedDurationMinutes);
              }
            } catch {
              // ignore
            }
          }}
          style={{ display: 'none' }}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '8px',
            borderRadius: '16px',
            background: 'var(--mw-bg-deep)',
            border: '1px solid var(--mw-border)',
          }}
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={v12.shareModalTitle}
              style={{
                width: '100%',
                maxWidth: '210px',
                height: 'auto',
                borderRadius: '12px',
                border: '1px solid rgba(247, 210, 106, 0.25)',
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
                filter: nightVision ? 'sepia(1) hue-rotate(-50deg) saturate(3) brightness(0.65)' : 'none',
                display: 'block',
              }}
            />
          ) : (
            <div style={{ height: '240px', display: 'grid', placeItems: 'center', fontSize: '12px', color: 'var(--mw-text-muted)' }}>
              …
            </div>
          )}
        </div>

        {/* Acceso directo para añadir .gpx y enriquecer la tarjeta con bosque y pendientes */}
        {linkedRoute && !(linkedRoute.elevationProfile && linkedRoute.elevationProfile.length >= 4) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '7px 10px',
              borderRadius: '12px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border)',
            }}
          >
            <span style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', lineHeight: 1.3 }}>
              🌲 {v20.shareGpxUpsellHint}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!isPro) {
                  openPaywall('planner');
                  return;
                }
                gpxShareInputRef.current?.click();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '5px 9px',
                borderRadius: '9px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {isPro ? <Upload size={11} /> : <Lock size={11} />}
              <span>{v20.shareGpxLoadBtn}</span>
            </button>
          </div>
        )}

        {/* Texto de invitación editable que acompaña a la tarjeta */}
        <div>
          <label
            htmlFor="mw-share-msg"
            style={{ display: 'block', fontSize: '11px', color: 'var(--mw-text-secondary)', marginBottom: '4px' }}
          >
            {v12.shareMessageLabel}
          </label>
          <textarea
            id="mw-share-msg"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            style={{
              width: '100%',
              resize: 'none',
              padding: '9px 10px',
              borderRadius: '12px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-primary)',
              fontSize: '12.5px',
              lineHeight: 1.4,
              fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Aviso si el enlace original de la ruta externa se adjuntará automáticamente */}
        {linkedRoute?.sourceUrl && (
          <div
            style={{
              fontSize: '11px',
              color: 'var(--mw-gold)',
              background: 'var(--mw-gold-soft)',
              border: '1px solid var(--mw-border-hero)',
              borderRadius: '10px',
              padding: '5px 9px',
              textAlign: 'center',
            }}
          >
            {v22.shareIncludesLinkHint(linkedRoute.sourceLabel)}
          </div>
        )}

        {/* Botón principal Compartir (+ Compartir .gpx cuando hay track guardado vinculado) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            disabled={isSharing}
            onClick={() => void handleConfirmShare()}
            style={{
              width: '100%',
              minHeight: '42px',
              borderRadius: '13px',
              border: 'none',
              background: 'var(--mw-gold)',
              color: '#081229',
              fontSize: '13.5px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              cursor: isSharing ? 'wait' : 'pointer',
            }}
          >
            <Share2 size={15} />
            <span>{v12.shareSendBtn}</span>
          </button>
          {matchingSavedGpx && (
            <button
              type="button"
              onClick={() => void handleShareGpxTrack()}
              style={{
                width: '100%',
                minHeight: '38px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Upload size={13} />
              <span>{v22.shareGpxBtn} ({matchingSavedGpx.distanceKm} km)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
