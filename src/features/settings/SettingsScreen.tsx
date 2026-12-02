import React, { useState } from 'react';
import { Bell, Crown, EyeOff, Globe, Moon, RotateCcw, ShieldCheck, Trash2, Wind } from 'lucide-react';
import {
  BASIC_LIMITS,
  openManageSubscriptions,
  restoreProPurchases,
  useEntitlementsStore,
} from '@/core/entitlements';
import { SUPPORTED_LANGUAGES, useI18n } from '@/core/i18n';
import { geospatialWeatherCache } from '@/core/network';
import { useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { GlassCard, ProBadge } from '@/design_system';

export const SettingsScreen: React.FC = () => {
  const { lang, t, setLanguage } = useI18n();
  const settings = useMoonWalkerStore((s) => s.settings);
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const setNightVision = useVisionModeStore((s) => s.setNightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const planType = useEntitlementsStore((s) => s.planType);
  const nightVisionUsedSeconds = useEntitlementsStore((s) => s.nightVisionUsedSeconds);
  const getNightVisionRemainingSeconds = useEntitlementsStore(
    (s) => s.getNightVisionRemainingSeconds,
  );
  const canStartCompass3dTrial = useEntitlementsStore((s) => s.canStartCompass3dTrial);
  const getCompass3dRemainingSeconds = useEntitlementsStore(
    (s) => s.getCompass3dRemainingSeconds,
  );
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const isBusy = useEntitlementsStore((s) => s.isBusy);
  const billingFeedbackKey = useEntitlementsStore((s) => s.billingFeedbackKey);

  const [cacheClearedMsg, setCacheClearedMsg] = useState(false);
  const [notifFeedbackKey, setNotifFeedbackKey] = useState<
    'alertsUnsupported' | 'alertsGranted' | 'alertsDenied' | null
  >(null);

  const nvRemainingMin = Math.ceil(
    Math.max(0, BASIC_LIMITS.NIGHT_VISION_SECONDS_PER_DAY - nightVisionUsedSeconds) / 60,
  );
  const compassRemSec = getCompass3dRemainingSeconds();
  const compassAvail = canStartCompass3dTrial();

  const handleToggleNightVision = () => {
    const next = !nightVision;
    if (next && !isPro && getNightVisionRemainingSeconds() <= 0) {
      openPaywall('night_vision');
      return;
    }
    setNightVision(next);
    updateSettings({ nightVisionMode: next });
  };

  const handleToggleAutoDusk = () => {
    if (!isPro) {
      openPaywall('auto_dusk');
      return;
    }
    updateSettings({ autoNightVisionAtDusk: !settings.autoNightVisionAtDusk });
  };

  const handleToggleNotifications = async () => {
    if (!isPro) {
      openPaywall('alerts');
      return;
    }
    if (settings.notificationsEnabled) {
      updateSettings({ notificationsEnabled: false });
      setNotifFeedbackKey(null);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedbackKey('alertsUnsupported');
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        updateSettings({ notificationsEnabled: true });
        setNotifFeedbackKey('alertsGranted');
      } else {
        setNotifFeedbackKey('alertsDenied');
      }
    } catch {
      setNotifFeedbackKey('alertsUnsupported');
    }
  };

  const handleClearCache = () => {
    geospatialWeatherCache.clearAll();
    setCacheClearedMsg(true);
    setTimeout(() => setCacheClearedMsg(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <header>
        <h1 className="mw-display" style={{ margin: 0, fontSize: '22px', fontWeight: 700 }}>
          {t.settings.title}
        </h1>
        <div style={{ fontSize: '12px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
          {t.settings.subtitle}
        </div>
      </header>

      {/* Plan actual: Básico vs MoonWalker Pro */}
      <GlassCard variant="hero" padding="md">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Crown size={16} color="var(--mw-gold)" />
            <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
              {t.pro.planCardTitle}
            </span>
          </div>
          {isPro && <ProBadge />}
        </div>

        <div
          className="mw-display"
          style={{ fontSize: '16px', fontWeight: 700, color: 'var(--mw-gold)', marginTop: '6px' }}
        >
          {planType === 'lifetime'
            ? t.pro.planLifetimeLabel
            : planType === 'annual'
              ? t.pro.planAnnualLabel
              : t.pro.planFreeLabel}
        </div>

        {!isPro && (
          <div
            style={{
              marginTop: '8px',
              padding: '8px 10px',
              borderRadius: '11px',
              background: 'var(--mw-surface-subtle)',
              border: '1px solid var(--mw-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '11.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span style={{ fontWeight: 600, color: 'var(--mw-text-primary)' }}>
              {t.pro.dailyQuotasLabel}
            </span>
            <span className="mw-tabular">• {t.pro.nightVisionQuota(nvRemainingMin)}</span>
            <span className="mw-tabular">• {t.pro.compassQuota(compassAvail, compassRemSec)}</span>
          </div>
        )}

        {billingFeedbackKey && (
          <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', marginTop: '8px' }}>
            {t.pro.feedback[billingFeedbackKey]}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          {!isPro ? (
            <button
              type="button"
              onClick={() => openPaywall('general')}
              style={{
                flex: '1 1 150px',
                minHeight: '38px',
                borderRadius: '11px',
                border: 'none',
                background: 'var(--mw-gold)',
                color: '#081229',
                fontSize: '13px',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Crown size={14} />
              <span>{t.pro.upgradeBtn}</span>
            </button>
          ) : planType === 'annual' ? (
            <button
              type="button"
              onClick={() => void openManageSubscriptions()}
              style={{
                flex: '1 1 150px',
                minHeight: '38px',
                borderRadius: '11px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.pro.manageSubBtn}
            </button>
          ) : null}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void restoreProPurchases()}
            style={{
              flex: '1 1 130px',
              minHeight: '38px',
              borderRadius: '11px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-primary)',
              fontSize: '12px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: isBusy ? 'wait' : 'pointer',
            }}
          >
            <RotateCcw size={12} />
            <span>{isBusy ? t.pro.restoring : t.pro.restoreBtn}</span>
          </button>
        </div>
      </GlassCard>

      {/* Selector de Idioma (ES / EN / FR / DE) */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Globe size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {t.settings.languageTitle}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
          {SUPPORTED_LANGUAGES.map((opt) => {
            const active = opt.code === lang;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '12px',
                  border: active
                    ? '1px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: active ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                  fontSize: '13px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span>{opt.nativeName}</span>
                <span
                  style={{
                    fontSize: '10.5px',
                    textTransform: 'uppercase',
                    opacity: active ? 1 : 0.6,
                  }}
                >
                  {opt.code}
                </span>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Visión Nocturna (Filtro Rojo OLED Anti-Deslumbramiento) */}
      <GlassCard variant="hero" padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <EyeOff size={16} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {t.settings.nightVisionTitle}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{t.settings.redFilterLabel}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {t.settings.redFilterDesc}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={nightVision}
              onClick={handleToggleNightVision}
              style={{
                minWidth: '52px',
                height: '30px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border-hero)',
                background: nightVision ? 'var(--mw-gold)' : 'var(--mw-surface-subtle)',
                padding: '3px',
                display: 'flex',
                justifyContent: nightVision ? 'flex-end' : 'flex-start',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '9999px',
                  background: nightVision ? '#000000' : 'var(--mw-text-secondary)',
                }}
              />
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              paddingTop: '10px',
              borderTop: '1px solid var(--mw-border)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{t.settings.autoDuskLabel}</span>
                {!isPro && <ProBadge compact />}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {t.settings.autoDuskDesc}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPro && settings.autoNightVisionAtDusk}
              onClick={handleToggleAutoDusk}
              style={{
                minWidth: '52px',
                height: '30px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border)',
                background:
                  isPro && settings.autoNightVisionAtDusk
                    ? 'var(--mw-gold)'
                    : 'var(--mw-surface-subtle)',
                padding: '3px',
                display: 'flex',
                justifyContent: isPro && settings.autoNightVisionAtDusk ? 'flex-end' : 'flex-start',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '9999px',
                  background:
                    isPro && settings.autoNightVisionAtDusk
                      ? '#000000'
                      : 'var(--mw-text-secondary)',
                }}
              />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Unidades */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Wind size={15} color="var(--mw-silver)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {t.settings.unitsTitle}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13.5px' }}>{t.settings.temperature}</span>
            <div style={{ display: 'inline-flex', gap: '6px' }}>
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => updateSettings({ temperatureUnit: u })}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '10px',
                    border:
                      settings.temperatureUnit === u
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
                    background:
                      settings.temperatureUnit === u
                        ? 'var(--mw-gold-soft)'
                        : 'var(--mw-surface-subtle)',
                    color:
                      settings.temperatureUnit === u
                        ? 'var(--mw-gold)'
                        : 'var(--mw-text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13.5px' }}>{t.settings.wind}</span>
            <div style={{ display: 'inline-flex', gap: '6px' }}>
              {(
                [
                  { id: 'kmh', label: 'km/h' },
                  { id: 'ms', label: 'm/s' },
                  { id: 'mph', label: 'mph' },
                ] as const
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => updateSettings({ windUnit: u.id })}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '10px',
                    border:
                      settings.windUnit === u.id
                        ? '1px solid var(--mw-border-hero)'
                        : '1px solid var(--mw-border)',
                    background:
                      settings.windUnit === u.id
                        ? 'var(--mw-gold-soft)'
                        : 'var(--mw-surface-subtle)',
                    color:
                      settings.windUnit === u.id ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Umbral astronómico de oscuridad */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Moon size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {t.settings.twilightTitle}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {(
            [
              { deg: -12 as const, title: t.settings.nauticalTitle, desc: t.settings.nauticalDesc },
              { deg: -6 as const, title: t.settings.civilTitle, desc: t.settings.civilDesc },
            ]
          ).map((opt) => {
            const active = settings.twilightThresholdDeg === opt.deg;
            return (
              <button
                key={opt.deg}
                type="button"
                onClick={() => updateSettings({ twilightThresholdDeg: opt.deg })}
                style={{
                  padding: '10px',
                  borderRadius: '12px',
                  textAlign: 'left',
                  border: active
                    ? '1px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: active ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                  }}
                >
                  {opt.title}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Notificaciones y Umbral de Score */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={15} color="var(--mw-gold)" />
            <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
              {t.settings.alertsTitle}
            </span>
            {!isPro && <ProBadge compact />}
          </div>
          <button
            type="button"
            onClick={() => void handleToggleNotifications()}
            style={{
              padding: '6px 12px',
              borderRadius: '9999px',
              border: settings.notificationsEnabled
                ? '1px solid var(--mw-border-hero)'
                : '1px solid var(--mw-border)',
              background: settings.notificationsEnabled
                ? 'var(--mw-gold-soft)'
                : 'var(--mw-surface-subtle)',
              color: settings.notificationsEnabled ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {settings.notificationsEnabled ? t.settings.alertsActive : t.settings.alertsEnable}
          </button>
        </div>

        {notifFeedbackKey && (
          <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', marginTop: '8px' }}>
            {t.settings[notifFeedbackKey]}
          </div>
        )}

        <div style={{ marginTop: '12px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '12.5px',
              color: 'var(--mw-text-secondary)',
            }}
          >
            <span>{t.settings.alertsThreshold}</span>
            <strong className="mw-tabular" style={{ color: 'var(--mw-text-primary)' }}>
              ≥ {settings.notificationScoreThreshold}/100
            </strong>
          </div>
          <input
            type="range"
            className="mw-scrubber"
            min={60}
            max={95}
            step={5}
            value={settings.notificationScoreThreshold}
            onChange={(e) => updateSettings({ notificationScoreThreshold: Number(e.target.value) })}
            aria-label={t.settings.alertsThreshold}
          />
        </div>
      </GlassCard>

      {/* Privacidad y Caché */}
      <GlassCard variant="subtle" padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <ShieldCheck size={15} color="var(--mw-silver)" />
          <span className="mw-display" style={{ fontSize: '14px', fontWeight: 700 }}>
            {t.settings.privacyTitle}
          </span>
        </div>
        <p
          style={{
            margin: '0 0 8px',
            fontSize: '12px',
            lineHeight: 1.45,
            color: 'var(--mw-text-secondary)',
          }}
        >
          {t.settings.privacyDesc}
        </p>
        <p style={{ margin: '0 0 10px', fontSize: '11.5px', color: 'var(--mw-text-muted)' }}>
          Weather data:{' '}
          <a
            href="https://www.met.no/en/free-meteorological-data/Licensing-and-crediting"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--mw-gold)', textDecoration: 'underline' }}
          >
            MET Norway (CC BY 4.0)
          </a>
        </p>
        <button
          type="button"
          onClick={handleClearCache}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: '10px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface)',
            color: 'var(--mw-text-secondary)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Trash2 size={13} />
          <span>{cacheClearedMsg ? t.settings.cacheCleared : t.settings.clearCacheBtn}</span>
        </button>
      </GlassCard>
    </div>
  );
};
