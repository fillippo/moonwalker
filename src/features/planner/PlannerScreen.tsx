import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Crown,
  MapPin,
  Pencil,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getGpxBacktrackStrings } from '@/core/i18n/gpxBacktrackStrings';
import { getRouteFlowStrings } from '@/core/i18n/routeFlowStrings';
import { getSavedGpxStrings } from '@/core/i18n/savedGpxStrings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { getV22Strings } from '@/core/i18n/v22Strings';
import {
  reverseGeocodeLocation,
  type OperationalNightForecast,
} from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { inferGpxSourceApp, useSavedGpxStore } from '@/core/state/useSavedGpxStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { shareGpxXmlFile } from '@/core/utils/breadcrumbGpxExporter';
import { shareSafetyGpsPosition } from '@/core/utils/deepLink';
import { triggerSubtleHaptic } from '@/core/utils/formatters';
import { parseGpxXml, type ParsedGpxRoute } from '@/core/utils/gpxParser';
import { buildRouteTerrainNarrative } from '@/core/utils/routeTerrainAnalyzer';
import {
  formatDurationMinutes,
  formatLocalShortDate,
  formatLocalTime,
} from '@/core/utils/timeUtils';
import { EditGpxMetadataModal, GlassCard, NightVisionToggle, ProBadge } from '@/design_system';
import { NightAdvisoryStrip, NightProfileBadges } from '@/design_system/NightAdvisoryStrip';
import { buildWorstCaseWindowForecast } from '@/core/utils/activityRiskMatrix';
import { MW_NIGHT_NAMESPACE, upsertNightProfileInGpxXml } from '@/core/utils/gpxNightProfile';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { calculateNaturalNightLight } from '@/core/utils/naturalNightLight';
import type { SavedLocation } from '@/domain/models';

export interface PlannerScreenProps {
  location: SavedLocation;
  forecast: OperationalNightForecast;
  onOpenCalendarModal?: () => void;
  embedded?: boolean;
}

export const PlannerScreen: React.FC<PlannerScreenProps> = ({
  location,
  forecast,
  embedded = false,
}) => {
  const { lang, t, v12 } = useI18n();
  const v18 = getV18Strings(lang);
  const v20 = getV20Strings(lang);
  const v22 = getV22Strings(lang);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const gpxBt = getGpxBacktrackStrings(lang);
  const gpxLib = getSavedGpxStrings(lang);
  const routeFlow = getRouteFlowStrings(lang);
  const np = getNightProfileStrings(lang);
  const isIosNative = Capacitor.getPlatform() === 'ios';

  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const savedGpxRoutes = useSavedGpxStore((s) => s.routes);
  const saveGpxRoute = useSavedGpxStore((s) => s.saveRoute);
  const updateGpxRouteMetadata = useSavedGpxStore((s) => s.updateRouteMetadata);
  const removeGpxRoute = useSavedGpxStore((s) => s.removeRoute);
  const clearAllGpxRoutes = useSavedGpxStore((s) => s.clearAllRoutes);
  const setPlannedDurationMinutes = useMoonWalkerStore((s) => s.setPlannedDurationMinutes);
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
  const [activeGpxXml, setActiveGpxXml] = useState<{ xml: string; fileName: string } | null>(null);
  const [activeSavedGpxId, setActiveSavedGpxId] = useState<string | null>(null);
  const [editGpxOpen, setEditGpxOpen] = useState(false);
  const [gpxEditedToast, setGpxEditedToast] = useState(false);
  const [durationPromptPending, setDurationPromptPending] = useState<number | null>(null);
  const [durationAppliedToast, setDurationAppliedToast] = useState(false);
  const [gpxError, setGpxError] = useState(false);
  const [gpxSavedToast, setGpxSavedToast] = useState(false);
  const [gpsToast, setGpsToast] = useState(false);

  const processGpxText = useCallback(
    (
      text: string,
      fallbackName?: string,
      meta?: { sourceApp?: string; receivedAtUtcMs?: number; skipSave?: boolean; savedRouteId?: string },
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
      setActiveGpxXml({ xml: text, fileName: fallbackName || `${parsed.name}.gpx` });
      setDurationPromptPending(parsed.estimatedDurationMinutes);
      setDurationAppliedToast(false);
      triggerSubtleHaptic();

      const resolvedSourceApp = inferGpxSourceApp(meta?.sourceApp, fallbackName);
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
          sourceUrl: parsed.sourceUrl ?? undefined,
          nightProfile: parsed.nightProfile ?? null,
        });
        setActiveSavedGpxId(stored?.id ?? null);
        if (stored) {
          setGpxSavedToast(true);
          setTimeout(() => setGpxSavedToast(false), 2400);
        }
      } else {
        setActiveSavedGpxId(meta?.savedRouteId ?? null);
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
        sourceLabel: resolvedSourceApp || 'GPX',
        ...(parsed.sourceUrl ? { sourceUrl: parsed.sourceUrl } : {}),
        ...(parsed.nightProfile ? { nightProfile: parsed.nightProfile } : {}),
        latitude: parsed.centerLat,
        longitude: parsed.centerLon,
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
      };
      setLinkedRoute(sessionBase);
      if (nearbySaved && isPro) {
        selectLocation(nearbySaved.id);
      } else {
        setEphemeralRouteLocation(gpxLoc);
      }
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
      settings.gpxBacktrackCleanupMeters,
    ],
  );

  // Consumir .gpx abierto desde otra app (Android Share / iOS Open In)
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

  const handleApplyRouteDuration = (minutes: number) => {
    if (!isPro) {
      openPaywall('planner');
      return;
    }
    setPlannedDurationMinutes(minutes);
    setDurationPromptPending(null);
    setDurationAppliedToast(true);
    triggerSubtleHaptic();
    setTimeout(() => setDurationAppliedToast(false), 2400);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        height: embedded
          ? 'auto'
          : `calc(100dvh - ${linkedRoute ? 162 : 108}px - var(--mw-ad-banner-height, 0px) - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))`,
        minHeight: embedded ? undefined : '360px',
        overflow: embedded ? 'visible' : 'hidden',
      }}
    >
      {/* Cabecera limpia y fija (omitida dentro del modal para evitar doble cabecera) */}
      {!embedded && (
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexShrink: 0,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 className="mw-display" style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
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
      )}

      {/* Cuerpo scrollable simplificado: sin slider, sin gráfico duplicado ni Agendar redundante */}
      <div
        style={{
          flex: embedded ? undefined : 1,
          minHeight: embedded ? undefined : 0,
          overflowY: embedded ? 'visible' : 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          paddingRight: '2px',
          paddingBottom: '16px',
        }}
      >
        {/* Fila principal: Importar .gpx + Enviar SOS de mi ubicación */}
        <input
          ref={gpxInputRef}
          type="file"
          accept=".gpx,application/gpx+xml,text/xml"
          onChange={(e) => void handleGpxFileChange(e)}
          style={{ display: 'none' }}
        />
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => gpxInputRef.current?.click()}
            style={{
              flex: '1 1 140px',
              minHeight: '42px',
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
            <Upload size={14} />
            <span>{v12.gpxImportBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareSafetyGps()}
            style={{
              flex: '1 1 160px',
              minHeight: '42px',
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
              padding: '0 10px',
            }}
          >
            <MapPin size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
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
        {gpxEditedToast && !gpxError && (
          <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', textAlign: 'center', fontWeight: 600 }}>
            ✓ {np.editGpxSavedOk}
          </div>
        )}

        {/* Resumen + confirmación de duración estimada (solo cuando hay ruta seleccionada) */}
        {importedGpx && (
          <GlassCard variant="hero" padding="sm">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ minWidth: 0 }}>
                <div
                  className="mw-display"
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {importedGpx.name}
                </div>
                <div className="mw-tabular" style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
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
                <NightProfileBadges profile={importedGpx.nightProfile} />
                {(importedGpx.nightProfile || importedGpx.slopeSummary) && (() => {
                  const midEv = forecast.evaluations[Math.floor(forecast.evaluations.length / 2)];
                  const nl = midEv ? calculateNaturalNightLight(midEv.moon, midEv.weather) : null;
                  return (
                    <NightAdvisoryStrip
                      profile={importedGpx.nightProfile}
                      slopeSummary={importedGpx.slopeSummary}
                      targetActivity={settings.nightActivityId ?? 'hiking'}
                      intensity={settings.nightIntensity ?? 'moderate'}
                      experience={settings.nightExperience ?? 'intermediate'}
                      forecast={buildWorstCaseWindowForecast(
                        forecast.evaluations,
                        forecast.bounds.startUtcMs,
                        forecast.bounds.endUtcMs,
                        nl ? Math.round(nl.totalOptimalRefPercent) : undefined,
                      )}
                    />
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => {
                  setImportedGpx(null);
                  setActiveGpxXml(null);
                  setActiveSavedGpxId(null);
                  setEditGpxOpen(false);
                  setDurationPromptPending(null);
                }}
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

            {durationPromptPending !== null && (
              <div
                role="alertdialog"
                aria-label={routeFlow.applyDurationQuestion(formatDurationMinutes(durationPromptPending))}
                style={{
                  marginTop: '10px',
                  padding: '10px 11px',
                  borderRadius: '12px',
                  border: nightVision
                    ? '1.5px solid var(--mw-gold)'
                    : '1.5px solid rgba(239, 68, 68, 0.78)',
                  background: nightVision
                    ? 'rgba(224, 72, 62, 0.14)'
                    : 'rgba(239, 68, 68, 0.11)',
                  boxShadow: nightVision
                    ? 'none'
                    : '0 0 0 1px rgba(239, 68, 68, 0.18)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: nightVision ? 'var(--mw-text-primary)' : '#fecaca',
                  }}
                >
                  {routeFlow.applyDurationQuestion(formatDurationMinutes(durationPromptPending))}
                </div>
                <div style={{ display: 'flex', gap: '7px' }}>
                  <button
                    type="button"
                    onClick={() => handleApplyRouteDuration(durationPromptPending)}
                    style={{
                      flex: 1,
                      padding: '7px 10px',
                      borderRadius: '10px',
                      border: nightVision
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid rgba(248, 113, 113, 0.75)',
                      background: nightVision
                        ? 'var(--mw-gold-soft)'
                        : 'rgba(239, 68, 68, 0.24)',
                      color: nightVision ? 'var(--mw-gold)' : '#fee2e2',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    {!isPro && <Crown size={10} />}
                    <span>{routeFlow.applyDurationYes(formatDurationMinutes(durationPromptPending))}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDurationPromptPending(null)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--mw-border)',
                      background: 'var(--mw-surface)',
                      color: 'var(--mw-text-secondary)',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {routeFlow.applyDurationKeep}
                  </button>
                </div>
              </div>
            )}
            {durationAppliedToast && (
              <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--mw-gold)', fontWeight: 600 }}>
                ✓ {formatDurationMinutes(importedGpx.estimatedDurationMinutes)}
              </div>
            )}
            {activeGpxXml && (
              <div
                style={{
                  marginTop: '9px',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--mw-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    setEditGpxOpen(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--mw-border)',
                    background: 'var(--mw-surface)',
                    color: 'var(--mw-text-primary)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Pencil size={12} color="var(--mw-gold)" />
                  <span>{np.editGpxBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerSubtleHaptic();
                    void shareGpxXmlFile({
                      fileName: activeGpxXml.fileName,
                      xml: activeGpxXml.xml,
                      title: importedGpx.name,
                      text: `${importedGpx.name} · ${importedGpx.distanceKm} km · +${importedGpx.elevationGainM} m${importedGpx.sourceUrl ? `\n${importedGpx.sourceUrl}` : ''}`,
                    });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--mw-border-hero)',
                    background: 'var(--mw-gold-soft)',
                    color: 'var(--mw-gold)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Share2 size={12} />
                  <span>{v22.shareGpxBtn}</span>
                </button>
              </div>
            )}
          </GlassCard>
        )}

        {/* Análisis de bosque / cubierta arbórea + pendientes (solo cuando hay ruta cargada · gratis por seguridad) */}
        {importedGpx && linkedRoute && (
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
                    <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.44, color: 'var(--mw-text-primary)', fontWeight: 600 }}>
                      {tn.headline}
                    </p>
                  )}
                  {tn.details.map((line) => (
                    <p key={line} style={{ margin: '5px 0 0', fontSize: '12px', lineHeight: 1.4, color: 'var(--mw-text-secondary)' }}>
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
        )}

        {/* Micro-etiquetas de valor .gpx */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', padding: '0 2px' }}>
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

        {/* Historial local de rutas .GPX compartidas/importadas */}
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
            <span className="mw-display" style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--mw-text-primary)' }}>
              {gpxLib.libraryTitle}
              {savedGpxRoutes.length > 0 && (
                <span className="mw-tabular" style={{ color: 'var(--mw-text-muted)', fontWeight: 600, marginLeft: '5px' }}>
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
                  setActiveSavedGpxId(null);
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
                maxHeight: '220px',
                overflowY: 'auto',
                paddingRight: '2px',
              }}
            >
              {savedGpxRoutes.map((route) => {
                const isActive =
                  (activeSavedGpxId !== null && route.id === activeSavedGpxId) ||
                  (importedGpx?.name === route.name &&
                    Math.abs((importedGpx?.distanceKm ?? -1) - route.distanceKm) <= 0.05);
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
                      border: isActive ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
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
                          savedRouteId: route.id,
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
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
                        <div className="mw-tabular" style={{ fontSize: '10px', color: '#fbbf24', fontWeight: 600 }}>
                          {gpxLib.spursBadge(route.detectedSpurCount, route.detectedSpurMeters ?? 0)}
                        </div>
                      )}
                      <NightProfileBadges profile={route.nightProfile} />
                    </button>
                    <button
                      type="button"
                      aria-label={`${gpxLib.deleteRouteAria}: ${route.name}`}
                      onClick={() => {
                        triggerSubtleHaptic();
                        removeGpxRoute(route.id);
                        if (activeSavedGpxId === route.id) {
                          setActiveSavedGpxId(null);
                        }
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

        {/* Guía recomendada: compartir como archivo (.gpx) desde apps externas */}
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
          <div style={{ marginTop: '5px', fontSize: '10.5px', lineHeight: 1.35, color: 'var(--mw-text-muted)' }}>
            {isIosNative ? gpxLib.shareGuideNoteIos : gpxLib.shareGuideNote}{' '}
            <a
              href={MW_NIGHT_NAMESPACE}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--mw-gold)', textDecoration: 'underline', fontWeight: 600 }}
            >
              {np.specLinkLabel}
            </a>
          </div>
        </GlassCard>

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

      {importedGpx && activeGpxXml && (
        <EditGpxMetadataModal
          open={editGpxOpen}
          routeName={importedGpx.name}
          distanceKm={importedGpx.distanceKm}
          elevationGainM={importedGpx.elevationGainM}
          durationMinutes={importedGpx.estimatedDurationMinutes}
          latitude={importedGpx.centerLat}
          initialProfile={importedGpx.nightProfile}
          onClose={() => setEditGpxOpen(false)}
          onSave={({ name, profile }) => {
            const nextXml = upsertNightProfileInGpxXml(activeGpxXml.xml, {
              name,
              profile,
              distanceKm: importedGpx.distanceKm,
              elevationGainM: importedGpx.elevationGainM,
              durationMinutes: importedGpx.estimatedDurationMinutes,
            });
            setActiveGpxXml({ ...activeGpxXml, xml: nextXml });
            setImportedGpx({ ...importedGpx, name, nightProfile: profile });

            const updated = updateGpxRouteMetadata({
              id: activeSavedGpxId ?? undefined,
              matchName: importedGpx.name,
              matchDistanceKm: importedGpx.distanceKm,
              name,
              xml: nextXml,
              nightProfile: profile,
            });
            if (updated) {
              setActiveSavedGpxId(updated.id);
            } else {
              const saved = saveGpxRoute({
                name,
                fileName: activeGpxXml.fileName,
                distanceKm: importedGpx.distanceKm,
                elevationGainM: importedGpx.elevationGainM,
                estimatedDurationMinutes: importedGpx.estimatedDurationMinutes,
                startLat: importedGpx.startLat,
                startLon: importedGpx.startLon,
                centerLat: importedGpx.centerLat,
                centerLon: importedGpx.centerLon,
                xml: nextXml,
                detectedSpurCount: importedGpx.backtrackInfo?.detectedSpurCount,
                detectedSpurMeters: importedGpx.backtrackInfo?.detectedSpurMeters,
                sourceUrl: importedGpx.sourceUrl ?? undefined,
                nightProfile: profile,
              });
              if (saved) setActiveSavedGpxId(saved.id);
            }

            if (linkedRoute) {
              setLinkedRoute({
                ...linkedRoute,
                name,
                nightProfile: profile,
              });
            }

            triggerSubtleHaptic();
            setEditGpxOpen(false);
            setGpxEditedToast(true);
            setTimeout(() => setGpxEditedToast(false), 2600);
          }}
        />
      )}
    </div>
  );
};
