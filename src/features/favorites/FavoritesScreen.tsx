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
import { useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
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
import { formatLocalTime } from '@/core/utils/timeUtils';
import { GlassCard, NightVisionToggle, ProBadge } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

interface RankedLocationEntry {
  location: SavedLocation;
  forecast: OperationalNightForecast | null;
  score: number;
}

export const FavoritesScreen: React.FC = () => {
  const { lang, t, v12 } = useI18n();
  const savedLocations = useMoonWalkerStore((s) => s.savedLocations);
  const selectedLocationId = useMoonWalkerStore((s) => s.selectedLocationId);
  const selectLocation = useMoonWalkerStore((s) => s.selectLocation);
  const addLocation = useMoonWalkerStore((s) => s.addLocation);
  const replaceActiveLocation = useMoonWalkerStore((s) => s.replaceActiveLocation);
  const removeLocation = useMoonWalkerStore((s) => s.removeLocation);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const settings = useMoonWalkerStore((s) => s.settings);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const [ranked, setRanked] = useState<RankedLocationEntry[]>([]);
  const [isLoadingScores, setIsLoadingScores] = useState(true);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SavedLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [gpsNoticeKey, setGpsNoticeKey] = useState<
    'gpsUnavailable' | 'gpsLoading' | 'gpsDenied' | null
  >(null);

  // Evaluar todas las ubicaciones guardadas en paralelo (reutilizando caché geoespacial 6h) y ordenar por mejor Score
  useEffect(() => {
    let cancelled = false;
    setIsLoadingScores(true);

    const evaluateAll = async () => {
      const entries = await Promise.all(
        savedLocations.map(async (loc): Promise<RankedLocationEntry> => {
          const forecast = await moonNightRepository.getOperationalNightForecast({
            latitude: loc.latitude,
            longitude: loc.longitude,
            twilightThresholdDeg: settings.twilightThresholdDeg,
          });
          return {
            location: loc,
            forecast,
            score: forecast.optimalWindow?.averageScore ?? 0,
          };
        }),
      );

      if (!cancelled) {
        entries.sort((a, b) => b.score - a.score);
        setRanked(entries);
        setIsLoadingScores(false);
      }
    };

    void evaluateAll();
    return () => {
      cancelled = true;
    };
  }, [savedLocations, settings.twilightThresholdDeg]);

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

  const handleAddOrReplaceLocation = (loc: SavedLocation) => {
    if (isPro) {
      addLocation(loc, true);
    } else {
      replaceActiveLocation(loc);
    }
    setActiveTab('home');
  };

  const handleOpenInHome = (locationId: string, isLocked: boolean) => {
    if (isLocked) {
      openPaywall('favorites');
      return;
    }
    selectLocation(locationId);
    setActiveTab('home');
  };

  const handleAddGpsLocation = async () => {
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
      handleAddOrReplaceLocation(gpsLoc);
    } else {
      setGpsNoticeKey(res.reason === 'denied' ? 'gpsDenied' : 'gpsUnavailable');
    }
  };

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
            onClick={handleAddGpsLocation}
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
            const { location, forecast, score } = entry;
            const meta = getScoreVisualMeta(score, nightVision, lang);
            const isSelected = location.id === selectedLocationId;
            const isLocked = !isPro && !isSelected;
            const opt = forecast?.optimalWindow;

            return (
              <GlassCard
                key={location.id}
                variant={isSelected || (isPro && idx === 0) ? 'hero' : 'default'}
                padding="md"
                onClick={() => handleOpenInHome(location.id, isLocked)}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isPro && idx === 0 ? (
                        <Trophy size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                      ) : (
                        <MapPin size={14} color="var(--mw-text-secondary)" style={{ flexShrink: 0 }} />
                      )}
                      <span
                        className="mw-display"
                        style={{
                          fontSize: '15.5px',
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {location.name}
                      </span>
                      {isSelected && (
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
                          }}
                        >
                          <Check size={10} /> {t.common.active}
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
                          alignItems: 'center',
                          gap: '10px',
                          fontSize: '11.5px',
                          color: 'var(--mw-text-muted)',
                          marginTop: '6px',
                        }}
                      >
                        <span>
                          {t.favorites.windowPrefix} {formatLocalTime(opt.startUtcMs, lang)}–
                          {formatLocalTime(opt.endUtcMs, lang)}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Cloud size={11} /> {opt.averageCloudsPercent}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                        <div style={{ fontSize: '10px', fontWeight: 700, color: meta.color }}>
                          {meta.shortLabel}
                        </div>
                      </div>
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

                    {isPro && savedLocations.length > 1 && (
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
  );
};
