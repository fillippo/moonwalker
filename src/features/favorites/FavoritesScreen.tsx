import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Crown,
  LocateFixed,
  Lock,
  MapPin,
  Navigation,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { BASIC_LIMITS, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getDeviceCurrentLocation } from '@/core/native/moonWalkerNative';
import {
  moonNightRepository,
  searchLocationsByName,
  type OperationalNightForecast,
} from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { getScoreVisualMeta } from '@/core/theme/appTheme';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { openExternalDirections } from '@/core/utils/deepLink';
import {
  formatLocalTime,
  getTimeZoneOffsetLabel,
  isDifferentFromDeviceTimeZone,
  resolveLocationTimeZone,
} from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, ProBadge } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

interface RankedLocationEntry {
  location: SavedLocation;
  timeZone?: string;
  forecast: OperationalNightForecast | null;
  score: number;
  /** true si es una ubicación temporal/GPS no guardada todavía en la lista fija de favoritos */
  isUnsaved?: boolean;
}

function isSamePlace(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): boolean {
  return Math.abs(a.latitude - b.latitude) < 0.08 && Math.abs(a.longitude - b.longitude) < 0.08;
}

export const FavoritesScreen: React.FC = () => {
  const { lang, t, v12 } = useI18n();
  const ap = getActivityProfilesStrings(lang);
  const savedLocations = useMoonWalkerStore((s) => s.savedLocations);
  const selectedLocationId = useMoonWalkerStore((s) => s.selectedLocationId);
  const ephemeralRouteLocation = useMoonWalkerStore((s) => s.ephemeralRouteLocation);
  const ephemeralCurrentLocation = useMoonWalkerStore((s) => s.ephemeralCurrentLocation);
  const followCurrentLocation = useMoonWalkerStore((s) => s.followCurrentLocation);
  const linkedRoute = useMoonWalkerStore((s) => s.linkedRoute);
  const selectLocation = useMoonWalkerStore((s) => s.selectLocation);
  const setEphemeralRouteLocation = useMoonWalkerStore((s) => s.setEphemeralRouteLocation);
  const setEphemeralCurrentLocation = useMoonWalkerStore((s) => s.setEphemeralCurrentLocation);
  const addLocation = useMoonWalkerStore((s) => s.addLocation);
  const replaceActiveLocation = useMoonWalkerStore((s) => s.replaceActiveLocation);
  const removeLocation = useMoonWalkerStore((s) => s.removeLocation);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const settings = useMoonWalkerStore((s) => s.settings);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const [ranked, setRanked] = useState<RankedLocationEntry[]>([]);
  const [detectedGpsLoc, setDetectedGpsLoc] = useState<SavedLocation | null>(null);
  const [isLoadingScores, setIsLoadingScores] = useState(true);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SavedLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [gpsNoticeKey, setGpsNoticeKey] = useState<
    'gpsUnavailable' | 'gpsLoading' | 'gpsDenied' | null
  >(null);

  // Detectar ubicación GPS actual silenciosamente solo si el permiso ya fue concedido (sin popups intrusivos)
  useEffect(() => {
    let cancelled = false;
    const checkSilentGps = async () => {
      if (ephemeralRouteLocation) return;
      try {
        if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
          const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          if (perm.state !== 'granted') return;
          const res = await getDeviceCurrentLocation(t.favorites.myGpsLocation);
          if (!cancelled && res.ok) {
            setDetectedGpsLoc({
              id: `gps_${res.latitude.toFixed(2)}_${res.longitude.toFixed(2)}`,
              name: res.name,
              region: res.region,
              latitude: res.latitude,
              longitude: res.longitude,
            });
          }
        }
      } catch {
        // Silencioso si el navegador no soporta Permissions API
      }
    };
    void checkSilentGps();
    return () => {
      cancelled = true;
    };
  }, [ephemeralRouteLocation, t.favorites.myGpsLocation]);

  // Determinar ubicación temporal no guardada a mostrar en primer lugar (ruta GPX, actual de arranque o GPS)
  const unsavedCurrentLocation: SavedLocation | null = (() => {
    const candidate = ephemeralRouteLocation ?? ephemeralCurrentLocation ?? detectedGpsLoc;
    if (!candidate) return null;
    const alreadyFixed = savedLocations.some(
      (l) => l.id === candidate.id || isSamePlace(l, candidate),
    );
    return alreadyFixed ? null : candidate;
  })();

  // Evaluar todas las ubicaciones (actual siempre primero + resto ordenadas por mejor Score)
  useEffect(() => {
    let cancelled = false;
    setIsLoadingScores(true);

    const evaluateAll = async () => {
      const savedEntries = await Promise.all(
        savedLocations.map(async (loc): Promise<RankedLocationEntry> => {
          const locTz = resolveLocationTimeZone(loc);
          const forecast = await moonNightRepository.getOperationalNightForecast({
            latitude: loc.latitude,
            longitude: loc.longitude,
            twilightThresholdDeg: settings.twilightThresholdDeg,
            timeZone: locTz,
          });
          return {
            location: loc,
            timeZone: locTz,
            forecast,
            score: forecast.optimalWindow?.averageScore ?? 0,
            isUnsaved: false,
          };
        }),
      );

      let unsavedEntry: RankedLocationEntry | null = null;
      if (unsavedCurrentLocation) {
        const unsavedTz = resolveLocationTimeZone(unsavedCurrentLocation);
        const forecast = await moonNightRepository.getOperationalNightForecast({
          latitude: unsavedCurrentLocation.latitude,
          longitude: unsavedCurrentLocation.longitude,
          twilightThresholdDeg: settings.twilightThresholdDeg,
          timeZone: unsavedTz,
        });
        unsavedEntry = {
          location: unsavedCurrentLocation,
          timeZone: unsavedTz,
          forecast,
          score: forecast.optimalWindow?.averageScore ?? 0,
          isUnsaved: true,
        };
      }

      if (!cancelled) {
        savedEntries.sort((a, b) => b.score - a.score);
        if (unsavedEntry) {
          // La ubicación actual no registrada aparece siempre en 1.ª posición con signo +
          setRanked([unsavedEntry, ...savedEntries]);
        } else {
          // Si la ubicación actual ya está en favoritos, colocarla siempre en 1.ª posición
          const activeMatchIdx = savedEntries.findIndex((e) => {
            if (detectedGpsLoc && isSamePlace(e.location, detectedGpsLoc)) return true;
            if (ephemeralRouteLocation && isSamePlace(e.location, ephemeralRouteLocation)) return true;
            if (ephemeralCurrentLocation && isSamePlace(e.location, ephemeralCurrentLocation)) return true;
            return e.location.id === selectedLocationId;
          });
          if (activeMatchIdx > 0) {
            const [activeEntry] = savedEntries.splice(activeMatchIdx, 1);
            setRanked([activeEntry, ...savedEntries]);
          } else {
            setRanked(savedEntries);
          }
        }
        setIsLoadingScores(false);
      }
    };

    void evaluateAll();
    return () => {
      cancelled = true;
    };
  }, [
    savedLocations,
    selectedLocationId,
    unsavedCurrentLocation,
    detectedGpsLoc,
    ephemeralRouteLocation,
    ephemeralCurrentLocation,
    settings.twilightThresholdDeg,
  ]);

  // Búsqueda con debounce ligero
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchLocationsByName(trimmed);
        if (!cancelled) setSearchResults(res);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleAddOrReplaceLocation = (loc: SavedLocation, stayInFavorites = false) => {
    if (isPro || savedLocations.length < BASIC_LIMITS.MAX_SAVED_LOCATIONS) {
      addLocation(loc, true);
    } else {
      replaceActiveLocation(loc);
    }
    setDetectedGpsLoc(null);
    if (!stayInFavorites) {
      setActiveTab('home');
    }
  };

  const handleOpenInHome = (entry: RankedLocationEntry, isLocked: boolean) => {
    if (isLocked) {
      openPaywall('favorites');
      return;
    }
    if (entry.isUnsaved) {
      if (ephemeralRouteLocation && isSamePlace(ephemeralRouteLocation, entry.location)) {
        setEphemeralRouteLocation(entry.location);
      } else {
        setEphemeralCurrentLocation(entry.location);
      }
      setActiveTab('home');
      return;
    }
    selectLocation(entry.location.id);
    setActiveTab('home');
  };

  const handleAddGpsLocation = async (goHome = false) => {
    setGpsNoticeKey('gpsLoading');
    const res = await getDeviceCurrentLocation(t.favorites.myGpsLocation);
    if (res.ok) {
      const gpsLoc: SavedLocation = {
        id: `gps_${res.latitude.toFixed(2)}_${res.longitude.toFixed(2)}`,
        name: res.name,
        region: res.region,
        latitude: res.latitude,
        longitude: res.longitude,
      };
      setGpsNoticeKey(null);
      const existingMatch = savedLocations.find((l) => isSamePlace(l, gpsLoc));
      if (existingMatch) {
        // Mantener el seguimiento GPS activo sin consumir plazas ni pisar el slot de ruta .gpx
        setEphemeralCurrentLocation(existingMatch, { follow: true });
        setDetectedGpsLoc(null);
      } else {
        // NO registrar automáticamente en favoritos: activar como ubicación actual temporal con seguimiento GPS
        setDetectedGpsLoc(gpsLoc);
        setEphemeralCurrentLocation(gpsLoc, { follow: true });
      }
      if (goHome) {
        setActiveTab('home');
      }
    } else {
      setGpsNoticeKey(res.reason === 'denied' ? 'gpsDenied' : 'gpsUnavailable');
    }
  };

  const bestSavedScore = ranked
    .filter((e) => !e.isUnsaved)
    .reduce((max, e) => (e.score > max ? e.score : max), -1);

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
      {/* Cabecera fija superior: Mis Lugares + Buscador */}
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
              {t.favorites.title}
            </h1>
            <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
              {t.favorites.subtitle}
            </div>
          </div>
          <NightVisionToggle compact />
        </header>

        {/* Buscador de ubicaciones + GPS */}
        <GlassCard padding="sm">
        <div style={{ display: 'flex', gap: '8px' }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 12px',
              borderRadius: '12px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-bg-deep)',
            }}
          >
            <Search size={15} color="var(--mw-text-secondary)" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.favorites.searchPlaceholder}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: '13.5px',
                color: 'var(--mw-text-primary)',
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => void handleAddGpsLocation(false)}
            title={t.favorites.myGpsLocation}
            aria-label={t.favorites.myGpsLocation}
            style={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              border: '1px solid var(--mw-border-hero)',
              background: 'var(--mw-gold-soft)',
              color: 'var(--mw-gold)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <LocateFixed size={17} />
          </button>
        </div>

        {gpsNoticeKey && (
          <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', marginTop: '8px' }}>
            {t.favorites[gpsNoticeKey]}
          </div>
        )}

        {(isSearching || searchResults.length > 0) && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              marginTop: '10px',
              paddingTop: '10px',
              borderTop: '1px solid var(--mw-border)',
            }}
          >
            {isSearching && (
              <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)' }}>
                {t.common.loading}
              </div>
            )}
            {searchResults.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearchResults([]);
                  handleAddOrReplaceLocation(loc);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: '10px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mw-text-primary)' }}>
                    {loc.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
                    {loc.region} · {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                  </div>
                </div>
                <Plus size={16} color="var(--mw-gold)" />
              </button>
            ))}
          </div>
        )}
      </GlassCard>
      </div>

      {/* Cuerpo scrollable de ubicaciones: la ubicación actual siempre primero */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          paddingRight: '2px',
          paddingBottom: '16px',
        }}
      >
      {/* Aviso plan Básico (1 ubicación activa libre; comparativa multi-lugar en Pro) */}
      {!isPro && (
        <GlassCard variant="hero" padding="sm" onClick={() => openPaywall('favorites')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ fontSize: '12px', lineHeight: 1.35, color: 'var(--mw-text-primary)' }}>
              {t.pro.lockedFavoritesHint}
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

      {/* Opción fija y gratuita para todos: «Aquí donde estoy» (ubicación actual + seguimiento GPS) */}
      <GlassCard
        variant={followCurrentLocation && !ephemeralRouteLocation ? 'hero' : 'default'}
        padding="sm"
        onClick={() => void handleAddGpsLocation(true)}
        style={{ padding: '10px 12px' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: '11px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <LocateFixed size={17} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div
                className="mw-display"
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color:
                    followCurrentLocation && !ephemeralRouteLocation
                      ? 'var(--mw-gold)'
                      : 'var(--mw-text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {ap.hereNowLabel}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--mw-text-secondary)',
                  lineHeight: 1.25,
                }}
              >
                {ap.hereNowSub}
              </div>
            </div>
          </div>

          {followCurrentLocation && !ephemeralRouteLocation && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '10px',
                fontWeight: 700,
                color: 'var(--mw-gold)',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                padding: '3px 7px',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <Check size={10} />
              {ap.hereNowActiveBadge}
            </span>
          )}
        </div>
      </GlassCard>

      {/* Lista comparativa en tiempo real */}
      {isLoadingScores && ranked.length === 0 ? (
        <GlassCard padding="md">
          <div style={{ fontSize: '13px', color: 'var(--mw-text-secondary)' }}>
            {t.favorites.comparing}
          </div>
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {ranked.map((entry, idx) => {
            const { location, forecast, score, isUnsaved } = entry;
            const meta = getScoreVisualMeta(score, nightVision, lang);
            const activeEphemeral = ephemeralRouteLocation ?? ephemeralCurrentLocation;
            const isSelected = Boolean(
              isUnsaved
                ? activeEphemeral && isSamePlace(activeEphemeral, location)
                : !activeEphemeral && location.id === selectedLocationId,
            );
            // La ubicación temporal extra NO consume ninguno de los 2 slots gratuitos de favoritos
            const savedIdx = unsavedCurrentLocation ? idx - 1 : idx;
            const isLocked =
              !isPro && !isUnsaved && !isSelected && savedIdx >= BASIC_LIMITS.MAX_SAVED_LOCATIONS;
            const isBestSaved = isPro && !isUnsaved && score === bestSavedScore && bestSavedScore > 0;
            const opt = forecast?.optimalWindow;

            return (
              <GlassCard
                key={isUnsaved ? `current_${location.id}` : location.id}
                variant={idx === 0 || isSelected ? 'hero' : 'default'}
                padding="md"
                onClick={() => handleOpenInHome(entry, isLocked)}
                style={isLocked ? { opacity: 0.72 } : undefined}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {isUnsaved ? (
                        <LocateFixed size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                      ) : isBestSaved ? (
                        <Trophy size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                      ) : (
                        <MapPin size={14} color="var(--mw-text-secondary)" style={{ flexShrink: 0 }} />
                      )}
                      <span
                        className="mw-display"
                        style={{
                          fontSize: '15.5px',
                          fontWeight: 700,
                          maxWidth: '100%',
                          minWidth: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {location.name}
                      </span>
                      {(isSelected || isUnsaved) && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                            fontSize: '10px',
                            fontWeight: 700,
                            color: 'var(--mw-gold)',
                            background: 'var(--mw-gold-soft)',
                            padding: '2px 6px',
                            borderRadius: '9999px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Check size={10} /> {isUnsaved ? t.favorites.myGpsLocation : t.common.active}
                        </span>
                      )}
                      {isLocked && <ProBadge compact />}
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--mw-text-secondary)',
                        marginTop: '3px',
                      }}
                    >
                      {location.region}
                    </div>

                    {!isLocked && opt && (
                      <div
                        className="mw-tabular"
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          columnGap: '10px',
                          rowGap: '2px',
                          fontSize: '11.5px',
                          color: 'var(--mw-text-muted)',
                          marginTop: '6px',
                        }}
                      >
                        <span>
                          {t.favorites.windowPrefix}{' '}
                          {formatLocalTime(opt.startUtcMs, lang, entry.timeZone)}–
                          {formatLocalTime(opt.endUtcMs, lang, entry.timeZone)}
                          {isDifferentFromDeviceTimeZone(opt.startUtcMs, entry.timeZone)
                            ? ` (${getTimeZoneOffsetLabel(opt.startUtcMs, entry.timeZone)})`
                            : ''}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Cloud size={11} /> {opt.averageCloudsPercent}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {isLocked ? (
                      <Lock size={17} color="var(--mw-gold)" />
                    ) : (
                      <div style={{ textAlign: 'right' }}>
                        <div
                          className="mw-display mw-tabular"
                          style={{ fontSize: '24px', fontWeight: 700, color: meta.color, lineHeight: 1 }}
                        >
                          {score}
                        </div>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: meta.color, whiteSpace: 'nowrap' }}>
                          {meta.shortLabel}
                        </div>
                      </div>
                    )}

                    {isUnsaved && (
                      <button
                        type="button"
                        aria-label={`Añadir ${location.name} a Mis Lugares`}
                        title={`Añadir ${location.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddOrReplaceLocation(location, true);
                        }}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '10px',
                          border: '1px solid var(--mw-border-hero)',
                          background: 'var(--mw-gold-soft)',
                          color: 'var(--mw-gold)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    )}

                    {!isLocked && (
                      <button
                        type="button"
                        aria-label={`${v12.directionsBtn} · ${location.name}`}
                        title={v12.directionsBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          openExternalDirections(location.latitude, location.longitude, location.name);
                        }}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '10px',
                          border: '1px solid var(--mw-border)',
                          background: 'var(--mw-surface-subtle)',
                          color: 'var(--mw-gold)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Navigation size={14} />
                      </button>
                    )}

                    {!isUnsaved && savedLocations.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Eliminar ${location.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeLocation(location.id);
                        }}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '10px',
                          border: '1px solid var(--mw-border)',
                          background: 'transparent',
                          color: 'var(--mw-text-muted)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
