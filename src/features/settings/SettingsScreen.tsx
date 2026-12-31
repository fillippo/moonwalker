import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Bell,
  Bug,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  Crown,
  Flashlight,
  Footprints,
  Globe,
  HelpCircle,
  Link2,
  Mail,
  Moon,
  Mountain,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  openManageSubscriptions,
  restoreProPurchases,
  useEntitlementsStore,
} from '@/core/entitlements';
import { SUPPORTED_LANGUAGES, useI18n } from '@/core/i18n';
import { getGpxBacktrackStrings } from '@/core/i18n/gpxBacktrackStrings';
import { getSolarSafetyStrings } from '@/core/i18n/solarSafetyStrings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import { getV20Strings } from '@/core/i18n/v20Strings';
import { getV21Strings } from '@/core/i18n/v21Strings';
import { getV22Strings } from '@/core/i18n/v22Strings';
import { getNightProfileStrings } from '@/core/i18n/nightProfileStrings';
import { MW_NIGHT_NAMESPACE } from '@/core/utils/gpxNightProfile';
import {
  openNativeBatterySettings,
  phaseToMoonEmoji,
  requestNativeNotificationPermission,
  requestPinAndroidWidget,
  setNativeTorchBrightness,
  toggleNativeTorch,
} from '@/core/native/moonWalkerNative';
import { geospatialWeatherCache, type OperationalNightForecast } from '@/core/network';
import { DEFAULT_ROUTE_DURATION_MINUTES, isTodayIso, useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import { useActivitySessionStore } from '@/core/state/useActivitySessionStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { formatTemperature } from '@/core/utils/formatters';
import type { TerrainHorizonProfile, TerrainMode } from '@/core/utils/horizonProfile';
import {
  findBestWindowForDuration,
  getFutureMinStartUtcMs,
} from '@/core/utils/optimalWindowCalculator';
import { formatLocalTime } from '@/core/utils/timeUtils';
import {
  ActivityProfilePickerModal,
  ConnectivityHelpModal,
  GlassCard,
  NightActivityIcon,
  NightGuideModal,
  ProBadge,
  SafetyDisclaimerModal,
  SolarSafetyGuideModal,
} from '@/design_system';
import { getActivityProfilesStrings } from '@/core/i18n/activityProfilesStrings';
import { getRiskMatrixStrings } from '@/core/i18n/riskMatrixStrings';
import type { SavedLocation } from '@/domain/models';

export interface SettingsScreenProps {
  readonly horizonProfile?: TerrainHorizonProfile | null;
  readonly forecast?: OperationalNightForecast;
  readonly location?: SavedLocation;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  horizonProfile = null,
  forecast,
}) => {
  const { lang, t, v12, setLanguage } = useI18n();
  const settings = useMoonWalkerStore((s) => s.settings);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const plannedDurationMinutes = useMoonWalkerStore((s) => s.plannedDurationMinutes);
  const updateSettings = useMoonWalkerStore((s) => s.updateSettings);
  const nightVision = useVisionModeStore((s) => s.nightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const planType = useEntitlementsStore((s) => s.planType);
  const isDebugBuild = useEntitlementsStore((s) => s.isDebugBuild);
  const debugProOverride = useEntitlementsStore((s) => s.debugProOverride);
  const setDebugProOverride = useEntitlementsStore((s) => s.setDebugProOverride);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);
  const isBusy = useEntitlementsStore((s) => s.isBusy);
  const billingFeedbackKey = useEntitlementsStore((s) => s.billingFeedbackKey);

  const [cacheClearedMsg, setCacheClearedMsg] = useState(false);
  const [notifFeedbackKey, setNotifFeedbackKey] = useState<
    'alertsUnsupported' | 'alertsGranted' | 'alertsDenied' | null
  >(null);
  const [widgetPinFeedback, setWidgetPinFeedback] = useState<
    'requested' | 'unsupported' | 'web' | null
  >(null);
  const [torchWebFeedback, setTorchWebFeedback] = useState(false);
  const [languageExpanded, setLanguageExpanded] = useState(false);
  const [connectivityHelpOpen, setConnectivityHelpOpen] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [nightGuideOpen, setNightGuideOpen] = useState(false);
  const [solarSafetyGuideOpen, setSolarSafetyGuideOpen] = useState(false);
  const [activityOptInOpen, setActivityOptInOpen] = useState(false);
  const [activityPickerOpen, setActivityPickerOpen] = useState(false);
  const [gpxHelpOpen, setGpxHelpOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [statusBarWidgetsOpen, setStatusBarWidgetsOpen] = useState(false);
  const [gpxCustomInput, setGpxCustomInput] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onAndroidBack = (e: Event) => {
      if (statusBarWidgetsOpen) {
        e.preventDefault();
        setStatusBarWidgetsOpen(false);
        return;
      }
      if (privacyModalOpen) {
        e.preventDefault();
        setPrivacyModalOpen(false);
        return;
      }
      if (gpxHelpOpen) {
        e.preventDefault();
        setGpxHelpOpen(false);
        return;
      }
      if (activityOptInOpen) {
        e.preventDefault();
        setActivityOptInOpen(false);
        return;
      }
      if (solarSafetyGuideOpen) {
        e.preventDefault();
        setSolarSafetyGuideOpen(false);
        return;
      }
      if (nightGuideOpen) {
        e.preventDefault();
        setNightGuideOpen(false);
        return;
      }
      if (safetyModalOpen) {
        e.preventDefault();
        setSafetyModalOpen(false);
        return;
      }
      if (connectivityHelpOpen) {
        e.preventDefault();
        setConnectivityHelpOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (statusBarWidgetsOpen) setStatusBarWidgetsOpen(false);
      else if (privacyModalOpen) setPrivacyModalOpen(false);
    };
    window.addEventListener('mw-android-back', onAndroidBack);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mw-android-back', onAndroidBack);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    statusBarWidgetsOpen,
    privacyModalOpen,
    gpxHelpOpen,
    activityOptInOpen,
    solarSafetyGuideOpen,
    nightGuideOpen,
    safetyModalOpen,
    connectivityHelpOpen,
  ]);
  const solarSafety = getSolarSafetyStrings(lang);
  const gpxBt = getGpxBacktrackStrings(lang);
  const v17 = getV17Strings(lang);
  const v18 = getV18Strings(lang);
  const v20 = getV20Strings(lang);
  const v21 = getV21Strings(lang);
  const v22 = getV22Strings(lang);
  const np = getNightProfileStrings(lang);
  const ap = getActivityProfilesStrings(lang);
  const rm = getRiskMatrixStrings(lang);
  const nightActivityId = settings.nightActivityId ?? 'hiking';
  const nightIntensity = settings.nightIntensity ?? 'moderate';
  const nightExperience = settings.nightExperience ?? 'intermediate';
  const activeActivityLabel =
    nightActivityId === 'mushing_snow'
      ? ap.mushingTitle
      : nightActivityId === 'ski_touring'
        ? ap.skiTitle
        : nightActivityId === 'marine_night'
          ? ap.marineTitle
          : nightActivityId === 'trail_running'
            ? ap.runningTitle
            : nightActivityId === 'stars_aurora'
              ? ap.auroraTitle
              : ap.hikingTitle;
  const activeIntensityLabel =
    nightIntensity === 'easy' ? rm.intEasy : nightIntensity === 'high' ? rm.intHigh : rm.intModerate;
  const activeExperienceLabel =
    nightExperience === 'beginner'
      ? rm.expBeginner
      : nightExperience === 'expert'
        ? rm.expExpert
        : rm.expIntermediate;
  const activityActive = useActivitySessionStore((s) => s.active);

  const handleToggleEphemerisNotifications = async () => {
    const next = !settings.ephemerisNotificationsEnabled;
    if (next) {
      await requestNativeNotificationPermission();
    }
    updateSettings({ ephemerisNotificationsEnabled: next });
  };

  const handleSelectTerrainMode = (mode: TerrainMode) => {
    if (mode === 'auto' && !isPro) {
      openPaywall('general');
      return;
    }
    updateSettings({ terrainMode: mode });
  };

  const handleTogglePersistentBar = async () => {
    if (!isPro) {
      openPaywall('alerts');
      return;
    }
    const next = !settings.persistentStatusBarEnabled;
    if (next) {
      await requestNativeNotificationPermission();
    }
    updateSettings({ persistentStatusBarEnabled: next });
  };

  const handlePinWidget = async (type: 'compact' | 'card') => {
    if (!isPro) {
      openPaywall('general');
      return;
    }
    const result = await requestPinAndroidWidget(type);
    setWidgetPinFeedback(result);
    setTimeout(() => setWidgetPinFeedback(null), 5000);
  };

  const handleToggleWristTorch = async () => {
    const next = !settings.wristTorchGestureEnabled;
    if (next) {
      await requestNativeNotificationPermission();
    }
    updateSettings({ wristTorchGestureEnabled: next });
  };

  const handleTestTorch = async () => {
    const res = await toggleNativeTorch(settings.wristTorchBrightnessPercent ?? 100);
    if (res === null) {
      setTorchWebFeedback(true);
      setTimeout(() => setTorchWebFeedback(false), 3500);
    }
  };

  const handleTorchBrightnessChange = (percent: number) => {
    updateSettings({ wristTorchBrightnessPercent: percent });
    void setNativeTorchBrightness(percent);
  };

  const liveBarPreview = (() => {
    const minStartUtcMs = isTodayIso(selectedDateIso)
      ? getFutureMinStartUtcMs(Date.now())
      : undefined;
    const barDuration = isPro
      ? (plannedDurationMinutes ?? DEFAULT_ROUTE_DURATION_MINUTES)
      : DEFAULT_ROUTE_DURATION_MINUTES;
    const opt = forecast
      ? findBestWindowForDuration(forecast.evaluations, barDuration, true, minStartUtcMs)
      : null;
    const mid =
      (opt && forecast
        ? forecast.evaluations.find((e) => e.timestampUtcMs >= (opt.startUtcMs + opt.endUtcMs) / 2)
        : null) ??
      forecast?.evaluations[Math.floor((forecast?.evaluations.length ?? 0) / 2)];
    const emoji = mid ? phaseToMoonEmoji(mid.moon.phase) : '🌔';
    const score = opt?.averageScore ?? 84;
    const winRange = opt
      ? `${formatLocalTime(opt.startUtcMs, lang)}–${formatLocalTime(opt.endUtcMs, lang)}`
      : '22:15–00:15';
    const riseStr = forecast?.events.moonriseUtcMs
      ? formatLocalTime(forecast.events.moonriseUtcMs, lang)
      : '20:40';
    const setStr = forecast?.events.moonsetUtcMs
      ? formatLocalTime(forecast.events.moonsetUtcMs, lang)
      : '06:12';
    const meta = mid
      ? forecast?.hasRealWeatherForNight
        ? `${mid.moon.illuminationPercent}% ${t.common.lightShort} · ${mid.weather.cloudsPercent}% ${t.common.cloudsShort} · ${formatTemperature(mid.weather.temperatureC, settings.temperatureUnit)}`
        : `${mid.moon.illuminationPercent}% ${t.common.lightShort}`
      : `84% ${t.common.lightShort} · 10% ${t.common.cloudsShort}`;
    return { emoji, score, winRange, riseStr, setStr, meta };
  })();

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

    if (Capacitor.isNativePlatform()) {
      const granted = await requestNativeNotificationPermission();
      // En Android 13+, requestPermissions es asíncrono la primera vez: activamos el ajuste
      // tras solicitar el permiso para que al aceptarlo empiece a avisar sin requerir segundo toque.
      updateSettings({ notificationsEnabled: true });
      setNotifFeedbackKey(granted ? 'alertsGranted' : null);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedbackKey('alertsUnsupported');
      return;
    }

    try {
      const granted = await requestNativeNotificationPermission();
      if (granted) {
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
    try {
      const prefixes = ['mw_snow_cond_v1_', 'mw_marine_v1_', 'mw_avy_v1_', 'mw_horizon_v1::'];
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && prefixes.some((p) => key.startsWith(p))) {
          toRemove.push(key);
        }
      }
      for (const k of toRemove) window.localStorage.removeItem(k);
    } catch {
      // Ignorar si localStorage no está disponible
    }
    setCacheClearedMsg(true);
    setTimeout(() => setCacheClearedMsg(false), 2500);
  };

  return (
    <div className="mw-settings-grid">
      <header className="mw-fold-span-all">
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

        {/* Interruptor exclusivo de compilaciones Debug (`app-debug.apk` / `vite dev`) */}
        {isDebugBuild && (
          <div
            style={{
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: '1px dashed var(--mw-border-hero)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--mw-gold)',
                }}
              >
                <Bug size={13} />
                <span>{v12.debugProTitle}</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                {v12.debugProDesc}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={debugProOverride}
              onClick={() => setDebugProOverride(!debugProOverride)}
              style={{
                minWidth: '52px',
                height: '30px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border-hero)',
                background: debugProOverride ? 'var(--mw-gold)' : 'var(--mw-surface-subtle)',
                padding: '3px',
                display: 'flex',
                justifyContent: debugProOverride ? 'flex-end' : 'flex-start',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '9999px',
                  background: debugProOverride ? '#000000' : 'var(--mw-text-secondary)',
                }}
              />
            </button>
          </div>
        )}
      </GlassCard>

      {/* 2. Selector de Idioma (compacto desplegable para no saturar Ajustes) */}
      <GlassCard padding="md">
        <button
          type="button"
          onClick={() => setLanguageExpanded((prev) => !prev)}
          aria-expanded={languageExpanded}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            background: 'transparent',
            border: 'none',
            padding: 0,
            color: 'inherit',
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Globe size={15} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
            <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
              {t.settings.languageTitle}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--mw-gold)',
                background: 'var(--mw-gold-soft)',
                border: '1px solid var(--mw-border-hero)',
                padding: '3px 9px',
                borderRadius: '9999px',
              }}
            >
              {SUPPORTED_LANGUAGES.find((o) => o.code === lang)?.nativeName ?? lang.toUpperCase()}
            </span>
            <ChevronDown
              size={16}
              color="var(--mw-text-secondary)"
              style={{
                transform: languageExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 160ms ease',
              }}
            />
          </span>
        </button>

        {languageExpanded && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '8px',
              marginTop: '12px',
            }}
          >
            {SUPPORTED_LANGUAGES.map((opt) => {
              const active = opt.code === lang;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setLanguage(opt.code);
                    setLanguageExpanded(false);
                  }}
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
        )}
      </GlassCard>

      {/* 3. Unidades (Temperatura / Viento + Oscuridad Solar integrada) */}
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

          {/* Umbral astronómico de oscuridad integrado dentro de Unidades */}
          <div style={{ paddingTop: '10px', borderTop: '1px solid var(--mw-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <Moon size={13} color="var(--mw-gold)" />
              <span style={{ fontSize: '13px', fontWeight: 600 }}>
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
                      padding: '9px 10px',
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
                        fontSize: '12.5px',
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
          </div>
        </div>
      </GlassCard>

      {/* 4. Relieve y Horizonte (debajo de Unidades) */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Mountain size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {v12.terrainTitle}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
          {(
            [
              { id: 'auto' as const, label: v12.terrainAuto, proOnly: true },
              { id: 'flat' as const, label: v12.terrainFlat, proOnly: false },
              { id: 'valley' as const, label: v12.terrainValley, proOnly: false },
              { id: 'forest' as const, label: v12.terrainForest, proOnly: false },
            ]
          ).map((opt) => {
            const active = settings.terrainMode === opt.id && (!opt.proOnly || isPro);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectTerrainMode(opt.id)}
                style={{
                  padding: '9px 10px',
                  borderRadius: '12px',
                  border: active
                    ? '1px solid var(--mw-border-hero)'
                    : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: active ? 'var(--mw-gold)' : 'var(--mw-text-primary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                <span>{opt.label}</span>
                {opt.proOnly && !isPro && <ProBadge compact />}
              </button>
            );
          })}
        </div>

        {isPro && settings.terrainMode === 'auto' && horizonProfile && (
          <div className="mw-tabular" style={{ fontSize: '11.5px', color: 'var(--mw-gold)', marginTop: '8px' }}>
            {v12.terrainDetected(horizonProfile.maxHorizonDeg, horizonProfile.centerElevationM)}
          </div>
        )}
      </GlassCard>

      {/* 5. Alertas de Ventana Óptima y Umbral de Score */}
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
            onChange={(e) => {
              if (!isPro) {
                openPaywall('alerts');
                return;
              }
              updateSettings({ notificationScoreThreshold: Number(e.target.value) });
            }}
            aria-label={t.settings.alertsThreshold}
          />
        </div>

        {/* Efemérides diarias de hoy y mañana en notificaciones */}
        <div
          style={{
            marginTop: '12px',
            paddingTop: '10px',
            borderTop: '1px solid var(--mw-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>{v12.ephemerisNotifLabel}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.38 }}>
              {v12.ephemerisNotifDesc}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.ephemerisNotificationsEnabled}
            onClick={() => void handleToggleEphemerisNotifications()}
            style={{
              minWidth: '52px',
              height: '30px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: settings.ephemerisNotificationsEnabled
                ? 'var(--mw-gold)'
                : 'var(--mw-surface-subtle)',
              padding: '3px',
              display: 'flex',
              justifyContent: settings.ephemerisNotificationsEnabled ? 'flex-end' : 'flex-start',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: '9999px',
                background: settings.ephemerisNotificationsEnabled
                  ? '#000000'
                  : 'var(--mw-text-secondary)',
              }}
            />
          </button>
        </div>
      </GlassCard>

      {/* 6. Eventos Celestes configurables */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Sparkles size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {v12.celestialTitle}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
          {(
            [
              { key: 'supermoons' as const, label: v12.supermoons },
              { key: 'eclipses' as const, label: v12.eclipses },
              { key: 'meteorShowers' as const, label: v12.meteorShowers },
              { key: 'goldenBlueHour' as const, label: v12.goldenBlueHour },
            ]
          ).map((item) => {
            const on = settings.celestialEvents[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  updateSettings({
                    celestialEvents: {
                      ...settings.celestialEvents,
                      [item.key]: !on,
                    },
                  })
                }
                style={{
                  padding: '8px 10px',
                  borderRadius: '11px',
                  border: on ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                  background: on ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: on ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                {on ? '✓ ' : ''}
                {item.label}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Linterna rápida por doble giro de muñeca (Android) o Toque trasero + Atajo (iOS) · Gratis para todos (seguridad) */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Flashlight size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {Capacitor.getPlatform() === 'ios' ? v12.iosTorchTitle : v12.torchGestureTitle}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>
              {Capacitor.getPlatform() === 'ios' ? v12.iosTorchLabel : v12.torchGestureLabel}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.38 }}>
              {Capacitor.getPlatform() === 'ios' ? v12.iosTorchDesc : v12.torchGestureDesc}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.wristTorchGestureEnabled)}
            onClick={() => void handleToggleWristTorch()}
            style={{
              minWidth: '52px',
              height: '30px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background:
                settings.wristTorchGestureEnabled
                  ? 'var(--mw-gold)'
                  : 'var(--mw-surface-subtle)',
              padding: '3px',
              display: 'flex',
              justifyContent:
                settings.wristTorchGestureEnabled ? 'flex-end' : 'flex-start',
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
                  settings.wristTorchGestureEnabled
                    ? '#000000'
                    : 'var(--mw-text-secondary)',
              }}
            />
          </button>
        </div>

        {/* Solo durante una actividad iniciada (Android + iOS paridad) */}
        {settings.wristTorchGestureEnabled && (
          <div
            style={{
              marginTop: '11px',
              paddingTop: '10px',
              borderTop: '1px solid var(--mw-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>
                {v22.torchOnlyActivityLabel}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.38 }}>
                {v22.torchOnlyActivityDesc}
                {Capacitor.getPlatform() === 'ios' ? ` ${v22.torchOnlyActivityIosNote}` : ''}
              </div>
              {settings.wristTorchOnlyDuringActivity && !activityActive && (
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--mw-gold)', marginTop: '4px' }}>
                  {v22.torchOnlyActivityWaiting}
                </div>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.wristTorchOnlyDuringActivity)}
              onClick={() =>
                updateSettings({
                  wristTorchOnlyDuringActivity: !settings.wristTorchOnlyDuringActivity,
                })
              }
              style={{
                minWidth: '52px',
                height: '30px',
                borderRadius: '9999px',
                border: '1px solid var(--mw-border)',
                background: settings.wristTorchOnlyDuringActivity
                  ? 'var(--mw-gold)'
                  : 'var(--mw-surface-subtle)',
                padding: '3px',
                display: 'flex',
                justifyContent: settings.wristTorchOnlyDuringActivity ? 'flex-end' : 'flex-start',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '9999px',
                  background: settings.wristTorchOnlyDuringActivity
                    ? '#000000'
                    : 'var(--mw-text-secondary)',
                }}
              />
            </button>
          </div>
        )}

        {/* Slider de intensidad de linterna (disponible para todos por seguridad) */}
        {settings.wristTorchGestureEnabled && (
          <div
            style={{
              marginTop: '11px',
              paddingTop: '10px',
              borderTop: '1px solid var(--mw-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12.5px',
                color: 'var(--mw-text-secondary)',
              }}
            >
              <span>{v12.torchBrightnessLabel}</span>
              <strong className="mw-tabular" style={{ color: 'var(--mw-gold)' }}>
                {settings.wristTorchBrightnessPercent ?? 100}%
              </strong>
            </div>
            <input
              type="range"
              className="mw-scrubber"
              min={10}
              max={100}
              step={10}
              value={settings.wristTorchBrightnessPercent ?? 100}
              onChange={(e) => handleTorchBrightnessChange(Number(e.target.value))}
              aria-label={v12.torchBrightnessLabel}
            />
            {Capacitor.getPlatform() !== 'ios' && (
              <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '-4px' }}>
                {v12.torchBrightnessHint}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => void handleTestTorch()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--mw-border-hero)',
              background: 'var(--mw-gold-soft)',
              color: 'var(--mw-gold)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Flashlight size={13} />
            <span>{v12.torchTestBtn}</span>
          </button>
          {Capacitor.getPlatform() === 'android' && settings.wristTorchGestureEnabled && (
            <button
              type="button"
              onClick={() => void openNativeBatterySettings()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 11px',
                borderRadius: '10px',
                border: '1px solid var(--mw-border)',
                background: 'var(--mw-surface-subtle)',
                color: 'var(--mw-text-primary)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>{v12.torchBatteryBtn}</span>
            </button>
          )}
          {torchWebFeedback && (
            <span style={{ fontSize: '11px', color: 'var(--mw-gold)' }}>
              {v12.torchWebHint}
            </span>
          )}
        </div>
        {Capacitor.getPlatform() === 'android' && settings.wristTorchGestureEnabled && (
          <div style={{ fontSize: '10.5px', color: 'var(--mw-text-muted)', marginTop: '7px', lineHeight: 1.38 }}>
            {v12.torchPowerNote} {v12.torchBatteryHint}
          </div>
        )}
      </GlassCard>

      {/* Actividad nocturna · Herramientas de apoyo gratuitas (opt-in explícito con descargo) */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Compass size={15} color="var(--mw-gold)" />
          <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700 }}>
            {v21.settingsCardTitle}
          </span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: '11.5px', color: 'var(--mw-text-secondary)', lineHeight: 1.4 }}>
          {v21.settingsCardDesc}
        </p>

        {/* Selector directo de actividad por defecto (siempre accesible incluso si se recordó el modo de inicio) */}
        <button
          type="button"
          onClick={() => setActivityPickerOpen(true)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '8px 10px',
            marginBottom: '10px',
            borderRadius: '12px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface-subtle)',
            color: 'var(--mw-text-primary)',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '9px',
                border: '1px solid var(--mw-border-hero)',
                background: 'var(--mw-gold-soft)',
                color: 'var(--mw-gold)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <NightActivityIcon activity={nightActivityId} size={17} />
            </span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: '11px', color: 'var(--mw-text-secondary)' }}>
                {ap.defaultActivityRowLabel}
              </span>
              <span style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: 'var(--mw-gold)' }}>
                {activeActivityLabel} · {activeIntensityLabel} · {activeExperienceLabel}
              </span>
            </span>
          </span>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mw-text-secondary)', flexShrink: 0 }}>
            ›
          </span>
        </button>

        {/* Opt-in general: Radar de avisos de entorno */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>{v21.settingsRadarToggle}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.35 }}>
              {v21.settingsRadarSub}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.activitySupportRadarEnabled)}
            onClick={() => {
              if (settings.activitySupportRadarEnabled) {
                updateSettings({ activitySupportRadarEnabled: false });
              } else {
                setActivityOptInOpen(true);
              }
            }}
            style={{
              minWidth: '52px',
              height: '30px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: settings.activitySupportRadarEnabled
                ? 'var(--mw-gold)'
                : 'var(--mw-surface-subtle)',
              padding: '3px',
              display: 'flex',
              justifyContent: settings.activitySupportRadarEnabled ? 'flex-end' : 'flex-start',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: '9999px',
                background: settings.activitySupportRadarEnabled
                  ? '#000000'
                  : 'var(--mw-text-secondary)',
              }}
            />
          </button>
        </div>

        {/* Sub-opciones visibles cuando el radar de apoyo está activado */}
        {settings.activitySupportRadarEnabled && (
          <div
            style={{
              marginTop: '11px',
              paddingTop: '10px',
              borderTop: '1px solid var(--mw-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {/* Sub-interruptor independiente para avisos de bosque denso */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{v21.settingsForestToggle}</div>
                <div style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', marginTop: '2px', lineHeight: 1.35 }}>
                  {v21.settingsForestSub}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(settings.activityForestAlertsEnabled)}
                onClick={() =>
                  updateSettings({ activityForestAlertsEnabled: !settings.activityForestAlertsEnabled })
                }
                style={{
                  minWidth: '48px',
                  height: '28px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border)',
                  background: settings.activityForestAlertsEnabled
                    ? 'var(--mw-gold)'
                    : 'var(--mw-surface-subtle)',
                  padding: '3px',
                  display: 'flex',
                  justifyContent: settings.activityForestAlertsEnabled ? 'flex-end' : 'flex-start',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '9999px',
                    background: settings.activityForestAlertsEnabled
                      ? '#000000'
                      : 'var(--mw-text-secondary)',
                  }}
                />
              </button>
            </div>

            {/* Preferencia al pulsar "Iniciar actividad" */}
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--mw-text-secondary)', marginBottom: '6px' }}>
                {v21.settingsModeLabel}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                {(
                  [
                    { id: 'ask', label: v21.settingsModeAsk },
                    { id: 'full', label: v21.settingsModeFull },
                    { id: 'companion', label: v21.settingsModeCompanion },
                  ] as const
                ).map((opt) => {
                  const active = (settings.activityPreferredMode ?? 'ask') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ activityPreferredMode: opt.id })}
                      style={{
                        padding: '7px 6px',
                        borderRadius: '10px',
                        border: active ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                        background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                        color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Modal de consentimiento obligatorio al activar avisos de apoyo */}
      {activityOptInOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={v21.optInTitle}
          onClick={() => setActivityOptInOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px 14px',
            background: nightVision ? 'rgba(0,0,0,0.94)' : 'rgba(3,8,22,0.86)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '400px',
              borderRadius: '20px',
              padding: '16px',
              background: nightVision ? '#0A0102' : 'linear-gradient(165deg, #132142 0%, #09132B 100%)',
              border: '1.5px solid var(--mw-border-hero)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="var(--mw-gold)" />
              <h3 className="mw-display" style={{ margin: 0, fontSize: '15.5px', fontWeight: 800 }}>
                {v21.optInTitle}
              </h3>
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.45, color: 'var(--mw-text-primary)' }}>
              {v21.optInBody}
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setActivityOptInOpen(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '11px',
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {v21.optInCancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await requestNativeNotificationPermission();
                  updateSettings({
                    activitySupportRadarEnabled: true,
                    activityRadarDisclaimerAcceptedAtUtcMs: Date.now(),
                  });
                  setActivityOptInOpen(false);
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '11px',
                  border: 'none',
                  background: 'var(--mw-gold)',
                  color: nightVision ? '#0B0102' : '#081229',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {v21.optInAccept}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Limpieza de retrocesos .GPX (aviso <1 km gratis · limpieza configurable Pro) */}
      <GlassCard padding="md">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
            <Footprints size={15} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
            <span className="mw-display" style={{ fontSize: '15px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {gpxBt.cardTitle}
            </span>
            {!isPro && <ProBadge compact />}
          </div>
          <button
            type="button"
            onClick={() => setGpxHelpOpen(true)}
            aria-label={gpxBt.helpBtnAria}
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '9999px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-gold)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <HelpCircle size={14} />
          </button>
        </div>

        <p style={{ margin: '0 0 10px', fontSize: '11.5px', color: 'var(--mw-text-secondary)', lineHeight: 1.4 }}>
          {gpxBt.cardDesc}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {([0, 150, 300, 500, 1000] as const).map((preset) => {
            const currentVal = isPro ? (settings.gpxBacktrackCleanupMeters ?? 0) : 0;
            const active = currentVal === preset;
            const label =
              preset === 0 ? gpxBt.offLabel : preset >= 1000 ? `${preset / 1000} km` : `${preset} m`;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  if (preset > 0 && !isPro) {
                    openPaywall('planner');
                    return;
                  }
                  updateSettings({ gpxBacktrackCleanupMeters: preset });
                  setGpxCustomInput(preset > 0 ? String(preset) : '');
                }}
                style={{
                  padding: '5px 10px',
                  borderRadius: '9999px',
                  border: active ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
                  background: active ? 'var(--mw-gold-soft)' : 'var(--mw-surface-subtle)',
                  color: active ? 'var(--mw-gold)' : 'var(--mw-text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '9px' }}>
          <span style={{ fontSize: '11px', color: 'var(--mw-text-secondary)', whiteSpace: 'nowrap' }}>
            {gpxBt.customLabel}
          </span>
          <input
            type="number"
            min={50}
            max={5000}
            step={50}
            value={
              gpxCustomInput !== ''
                ? gpxCustomInput
                : isPro && (settings.gpxBacktrackCleanupMeters ?? 0) > 0
                  ? String(settings.gpxBacktrackCleanupMeters)
                  : ''
            }
            placeholder={gpxBt.customPlaceholder}
            onFocus={() => {
              if (!isPro) openPaywall('planner');
            }}
            onChange={(e) => {
              if (!isPro) {
                openPaywall('planner');
                return;
              }
              const raw = e.target.value;
              setGpxCustomInput(raw);
              const parsed = Number.parseInt(raw, 10);
              if (Number.isFinite(parsed) && parsed >= 50 && parsed <= 5000) {
                updateSettings({ gpxBacktrackCleanupMeters: parsed });
              }
            }}
            style={{
              width: '100px',
              padding: '4px 8px',
              borderRadius: '9px',
              border: '1px solid var(--mw-border)',
              background: 'var(--mw-surface-subtle)',
              color: 'var(--mw-text-primary)',
              fontSize: '12px',
            }}
          />
          {!isPro && <Crown size={12} color="var(--mw-gold)" />}
        </div>

        {isPro && (settings.gpxBacktrackCleanupMeters ?? 0) > 500 && (
          <div style={{ fontSize: '10.5px', color: '#fbbf24', marginTop: '7px', lineHeight: 1.35 }}>
            {gpxBt.highThresholdWarning}
          </div>
        )}
      </GlassCard>

      {gpxHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={gpxBt.helpTitle}
          onClick={() => setGpxHelpOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 96,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: nightVision ? 'rgba(0,0,0,0.92)' : 'rgba(3,8,22,0.82)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '400px',
              borderRadius: '20px',
              padding: '18px',
              background: nightVision ? '#0B0102' : 'var(--mw-surface-solid, #0F172A)',
              border: '1px solid var(--mw-border-hero)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="mw-display" style={{ fontSize: '15.5px', fontWeight: 700, color: 'var(--mw-gold)' }}>
                {gpxBt.helpTitle}
              </span>
              <button
                type="button"
                onClick={() => setGpxHelpOpen(false)}
                aria-label="Cerrar"
                style={{
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  borderRadius: '9999px',
                  width: '28px',
                  height: '28px',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                ×
              </button>
            </div>
            <div style={{ padding: '10px', borderRadius: '12px', border: '1px solid var(--mw-border)', background: 'var(--mw-surface-subtle)' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '3px' }}>{gpxBt.helpBasicLabel}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', lineHeight: 1.4 }}>{gpxBt.helpBasicText}</div>
            </div>
            <div style={{ padding: '10px', borderRadius: '12px', border: '1px solid var(--mw-border-hero)', background: 'var(--mw-gold-soft)' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mw-gold)', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Crown size={12} />
                <span>{gpxBt.helpProLabel}</span>
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--mw-text-primary)', lineHeight: 1.4 }}>{gpxBt.helpProText}</div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--mw-text-muted)', lineHeight: 1.4 }}>
              {gpxBt.helpSafetyText}
            </div>
          </div>
        </div>
      )}

      {/* Tarjeta agrupada compacta: guías, ayuda, seguridad, privacidad y barra/widgets */}
      <GlassCard padding="none" className="mw-fold-span-all">
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '20px' }}>
          {[
            {
              key: 'night-guide',
              icon: <Compass size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />,
              label: v20.guideRowTitle,
              onClick: () => setNightGuideOpen(true),
            },
            {
              key: 'connectivity-help',
              icon: <Link2 size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />,
              label: v17.helpRowTitle,
              onClick: () => setConnectivityHelpOpen(true),
            },
            {
              key: 'safety',
              icon: <ShieldAlert size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />,
              label: v18.safetySettingsTitle,
              onClick: () => setSafetyModalOpen(true),
            },
            {
              key: 'solar-safety',
              icon: (
                <Sun
                  size={16}
                  color={nightVision ? 'var(--mw-gold)' : '#FBBF24'}
                  style={{ flexShrink: 0 }}
                />
              ),
              label: solarSafety.docRowTitle,
              onClick: () => setSolarSafetyGuideOpen(true),
            },
            {
              key: 'privacy',
              icon: <ShieldCheck size={16} color="var(--mw-silver)" style={{ flexShrink: 0 }} />,
              label: t.settings.privacyTitle,
              onClick: () => setPrivacyModalOpen(true),
            },
            ...(Capacitor.getPlatform() !== 'ios'
              ? [
                  {
                    key: 'status-bar-widgets',
                    icon: <Smartphone size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />,
                    label: v12.statusBarTitle,
                    badge: !isPro ? <ProBadge compact /> : null,
                    onClick: () => setStatusBarWidgetsOpen(true),
                  },
                ]
              : []),
          ].map((item, idx, list) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '13px 16px',
                minHeight: '46px',
                background: 'transparent',
                border: 'none',
                borderBottom: idx < list.length - 1 ? '1px solid var(--mw-border)' : 'none',
                color: 'inherit',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                {item.icon}
                <span
                  className="mw-display"
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.label}
                </span>
                {'badge' in item && item.badge ? item.badge : null}
              </span>
              <ChevronRight size={16} color="var(--mw-text-secondary)" style={{ flexShrink: 0 }} />
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Modal ficha: Privacidad y Caché */}
      {privacyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.settings.privacyTitle}
          onClick={() => setPrivacyModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: nightVision ? 'rgba(0,0,0,0.92)' : 'rgba(3,8,22,0.82)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '85vh',
              overflowY: 'auto',
              borderRadius: '20px',
              padding: '18px',
              background: nightVision ? '#0B0102' : 'var(--mw-surface-solid, #0F172A)',
              border: '1px solid var(--mw-border-hero)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <ShieldCheck size={16} color="var(--mw-silver)" style={{ flexShrink: 0 }} />
                <span className="mw-display" style={{ fontSize: '15.5px', fontWeight: 700 }}>
                  {t.settings.privacyTitle}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                aria-label={v17.helpCloseBtn}
                style={{
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  borderRadius: '9999px',
                  width: '30px',
                  height: '30px',
                  cursor: 'pointer',
                  fontSize: '15px',
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: '12.5px',
                lineHeight: 1.5,
                color: 'var(--mw-text-secondary)',
              }}
            >
              {t.settings.privacyDesc}
            </p>
            <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--mw-text-muted)', lineHeight: 1.45 }}>
              Weather data:{' '}
              <a
                href="https://www.met.no/en/free-meteorological-data/Licensing-and-crediting"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--mw-gold)', textDecoration: 'underline' }}
              >
                MET Norway (CC BY 4.0)
              </a>
              {' · '}
              <a
                href={MW_NIGHT_NAMESPACE}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--mw-gold)', textDecoration: 'underline' }}
              >
                {np.specLinkLabel}
              </a>
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
              <a
                href={`mailto:alvarvaillo@gmail.com?subject=${encodeURIComponent(solarSafety.supportEmailSubject)}&body=${encodeURIComponent(`\n\n---\nMoonWalker v1.2.13 · ${lang.toUpperCase()} · ${Capacitor.getPlatform()}\n`)}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
                title={solarSafety.supportDesc}
              >
                <Mail size={13} />
                <span>{solarSafety.supportEmailBtn}</span>
              </a>
              <button
                type="button"
                onClick={handleClearCache}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 12px',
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
            </div>
          </div>
        </div>
      )}

      {/* Modal ficha: Barra Fija Superior y Widgets (solo Android / Web) */}
      {statusBarWidgetsOpen && Capacitor.getPlatform() !== 'ios' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={v12.statusBarTitle}
          onClick={() => setStatusBarWidgetsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: nightVision ? 'rgba(0,0,0,0.92)' : 'rgba(3,8,22,0.82)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              maxHeight: '85vh',
              overflowY: 'auto',
              borderRadius: '20px',
              padding: '18px',
              background: nightVision ? '#0B0102' : 'var(--mw-surface-solid, #0F172A)',
              border: '1px solid var(--mw-border-hero)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <Smartphone size={16} color="var(--mw-gold)" style={{ flexShrink: 0 }} />
                <span className="mw-display" style={{ fontSize: '15.5px', fontWeight: 700 }}>
                  {v12.statusBarTitle}
                </span>
                {!isPro && <ProBadge compact />}
              </span>
              <button
                type="button"
                onClick={() => setStatusBarWidgetsOpen(false)}
                aria-label={v17.helpCloseBtn}
                style={{
                  border: '1px solid var(--mw-border)',
                  background: 'var(--mw-surface-subtle)',
                  color: 'var(--mw-text-primary)',
                  borderRadius: '9999px',
                  width: '30px',
                  height: '30px',
                  cursor: 'pointer',
                  fontSize: '15px',
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>{v12.statusBarLabel}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--mw-text-secondary)', marginTop: '2px' }}>
                  {v12.statusBarDesc}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPro && settings.persistentStatusBarEnabled}
                onClick={() => void handleTogglePersistentBar()}
                style={{
                  minWidth: '52px',
                  height: '30px',
                  borderRadius: '9999px',
                  border: '1px solid var(--mw-border)',
                  background:
                    isPro && settings.persistentStatusBarEnabled
                      ? 'var(--mw-gold)'
                      : 'var(--mw-surface-subtle)',
                  padding: '3px',
                  display: 'flex',
                  justifyContent:
                    isPro && settings.persistentStatusBarEnabled ? 'flex-end' : 'flex-start',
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
                      isPro && settings.persistentStatusBarEnabled
                        ? '#000000'
                        : 'var(--mw-text-secondary)',
                  }}
                />
              </button>
            </div>

            {/* Vista previa gráfica fiel de la barra superior Android */}
            <div
              className="mw-tabular"
              style={{
                padding: '9px 11px',
                borderRadius: '12px',
                background: nightVision
                  ? '#090102'
                  : 'linear-gradient(90deg, #071127 0%, #0E1D3F 50%, #071127 100%)',
                border: '1px solid var(--mw-border-hero)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: '19px', lineHeight: 1 }}>{liveBarPreview.emoji}</span>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--mw-gold)', marginTop: '2px' }}>
                  {liveBarPreview.score}/100
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mw-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {liveBarPreview.winRange}
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--mw-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {liveBarPreview.meta}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0, fontSize: '10.5px', fontWeight: 700 }}>
                <span style={{ color: 'var(--mw-gold)' }}>↑ {liveBarPreview.riseStr}</span>
                <span style={{ color: 'var(--mw-text-secondary)' }}>↓ {liveBarPreview.setStr}</span>
              </div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--mw-text-muted)' }}>
              {v12.widgetHint}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => void handlePinWidget('compact')}
                style={{
                  padding: '9px 10px',
                  borderRadius: '11px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                {v12.pinWidgetCompactBtn}
              </button>
              <button
                type="button"
                onClick={() => void handlePinWidget('card')}
                style={{
                  padding: '9px 10px',
                  borderRadius: '11px',
                  border: '1px solid var(--mw-border-hero)',
                  background: 'var(--mw-gold-soft)',
                  color: 'var(--mw-gold)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                {v12.pinWidgetCardBtn}
              </button>
            </div>

            {widgetPinFeedback && (
              <div style={{ fontSize: '11.5px', color: 'var(--mw-gold)', lineHeight: 1.35 }}>
                {widgetPinFeedback === 'requested'
                  ? v12.pinWidgetRequested
                  : widgetPinFeedback === 'web'
                    ? v12.pinWidgetWebOnly
                    : v12.pinWidgetUnsupported}
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px', gridColumn: '1 / -1' }}>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '9999px',
            border: '1px solid var(--mw-border)',
            background: 'var(--mw-surface)',
            color: 'var(--mw-text-secondary)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <ChevronUp size={14} />
          <span>{v22.scrollToTopBtn}</span>
        </button>
      </div>

      <ConnectivityHelpModal
        open={connectivityHelpOpen}
        onClose={() => setConnectivityHelpOpen(false)}
      />

      <SafetyDisclaimerModal
        open={safetyModalOpen}
        mode="info"
        onClose={() => setSafetyModalOpen(false)}
      />

      <NightGuideModal
        open={nightGuideOpen}
        onClose={() => setNightGuideOpen(false)}
      />

      <SolarSafetyGuideModal
        open={solarSafetyGuideOpen}
        onClose={() => setSolarSafetyGuideOpen(false)}
      />

      <ActivityProfilePickerModal
        open={activityPickerOpen}
        onClose={() => setActivityPickerOpen(false)}
      />
    </div>
  );
};
