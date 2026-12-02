import React, { useState } from 'react';
import { Compass, Globe, LocateFixed, MapPin, Search, ShieldCheck } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n, type AppLanguage } from '@/core/i18n';
import { searchLocationsByName } from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { GlassCard, NightVisionToggle, RealisticMoonWidget } from '@/design_system';
import type { SavedLocation } from '@/domain/models';

export const OnboardingView: React.FC = () => {
  const { lang, t, setLanguage } = useI18n();
  const addLocation = useMoonWalkerStore((s) => s.addLocation);
  const completeOnboarding = useMoonWalkerStore((s) => s.completeOnboarding);
  const savedLocations = useMoonWalkerStore((s) => s.savedLocations);

  const [showManualSearch, setShowManualSearch] = useState(false);
  const [gpsStatusKey, setGpsStatusKey] = useState<'gpsUnavailable' | 'gpsSkipped' | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SavedLocation[]>(savedLocations);
  const [isSearching, setIsSearching] = useState(false);

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatusKey('gpsUnavailable');
      setShowManualSearch(true);
      return;
    }

    setIsLocating(true);
    setGpsStatusKey(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        addLocation(
          {
            id: `gps_${lat.toFixed(2)}_${lon.toFixed(2)}`,
            name: t.onboarding.myLocationName,
            region: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
            latitude: lat,
            longitude: lon,
            isPrimary: true,
          },
          true,
        );
        setIsLocating(false);
        completeOnboarding();
      },
      () => {
        // Nunca bloquear la app si se rechaza GPS: abrir inmediatamente buscador manual
        setIsLocating(false);
        setGpsStatusKey('gpsSkipped');
        setShowManualSearch(true);
      },
      {
        enableHighAccuracy: false, // bajo consumo de batería
        timeout: 7_000,
        maximumAge: 600_000,
      },
    );
  };

  const handleSearch = async (text: string) => {
    setQuery(text);
    setIsSearching(true);
    try {
      const found = await searchLocationsByName(text);
      setResults(found);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePickLocation = (loc: SavedLocation) => {
    addLocation(loc, true);
    completeOnboarding();
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        maxWidth: '480px',
        margin: '0 auto',
        padding:
          'calc(24px + env(safe-area-inset-top, 0px)) 18px calc(36px + env(safe-area-inset-bottom, 0px))',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '18px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 11px',
            minHeight: '36px',
            borderRadius: '9999px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            color: 'var(--mw-text-primary)',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Globe size={14} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
          <select
            aria-label={t.settings.languageTitle}
            value={lang}
            onChange={(e) => setLanguage(e.target.value as AppLanguage)}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--mw-text-primary)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {SUPPORTED_LANGUAGES.map((opt) => (
              <option
                key={opt.code}
                value={opt.code}
                style={{ background: '#0B142A', color: '#F3F5FA' }}
              >
                {opt.nativeName}
              </option>
            ))}
          </select>
        </label>
        <NightVisionToggle />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
        <RealisticMoonWidget phase={0.42} visualTiltRad={-0.28} altitudeDeg={42} size={146} />

        <div style={{ textAlign: 'center' }}>
          <h1
            className="mw-display"
            style={{
              margin: 0,
              fontSize: '30px',
              fontWeight: 800,
              color: 'var(--mw-text-primary)',
            }}
          >
            MoonWalker
          </h1>
          <p
            style={{
              margin: '8px auto 0',
              maxWidth: '340px',
              fontSize: '14px',
              lineHeight: 1.5,
              color: 'var(--mw-text-secondary)',
            }}
          >
            {t.onboarding.subtitle}
          </p>
        </div>

        {!showManualSearch ? (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={isLocating}
              style={{
                width: '100%',
                minHeight: '50px',
                borderRadius: '16px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '15px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: isLocating ? 'wait' : 'pointer',
              }}
            >
              <LocateFixed size={18} />
              <span>{isLocating ? t.onboarding.locating : t.onboarding.useGps}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowManualSearch(true)}
              style={{
                width: '100%',
                minHeight: '48px',
                borderRadius: '16px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface)',
                color: 'var(--mw-text-primary)',
                fontSize: '14px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <Search size={16} />
              <span>{t.onboarding.manualPick}</span>
            </button>
          </div>
        ) : (
          <GlassCard padding="md" style={{ width: '100%' }}>
            {gpsStatusKey && (
              <p
                style={{
                  margin: '0 0 10px',
                  fontSize: '12px',
                  color: 'var(--mw-gold)',
                }}
              >
                {t.onboarding[gpsStatusKey]}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '12px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-bg-deep)',
              }}
            >
              <Search size={15} color="var(--mw-text-secondary)" />
              <input
                type="text"
                value={query}
                onChange={(e) => void handleSearch(e.target.value)}
                placeholder={t.onboarding.searchPlaceholder}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '14px',
                  color: 'var(--mw-text-primary)',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                marginTop: '10px',
                maxHeight: '220px',
                overflowY: 'auto',
              }}
            >
              {isSearching && (
                <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', padding: '6px' }}>
                  {t.onboarding.searching}
                </div>
              )}
              {results.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handlePickLocation(loc)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '12px',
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
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--mw-text-primary)' }}>
                      {loc.name}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)' }}>
                      {loc.region}
                    </div>
                  </div>
                  <MapPin size={15} color="var(--mw-gold)" />
                </button>
              ))}
            </div>
          </GlassCard>
        )}
      </div>

      <GlassCard variant="subtle" padding="sm">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11.5px',
            color: 'var(--mw-text-secondary)',
            lineHeight: 1.4,
          }}
        >
          <ShieldCheck size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
          <span>{t.onboarding.privacyNote}</span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11.5px',
            color: 'var(--mw-text-secondary)',
            marginTop: '6px',
          }}
        >
          <Compass size={15} color="var(--mw-silver)" style={{ flexShrink: 0 }} />
          <span>{t.onboarding.nightTip}</span>
        </div>
      </GlassCard>
    </div>
  );
};
