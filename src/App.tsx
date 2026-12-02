import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Footprints, MapPin, Moon, Settings, type LucideIcon } from 'lucide-react';
import { initializeBilling, useEntitlementsStore } from '@/core/entitlements';
import { useI18n } from '@/core/i18n';
import {
  moonNightRepository,
  type WeatherSeriesResult,
} from '@/core/network';
import {
  getSelectedLocation,
  isTodayIso,
  parseLocalDateIso,
  useMoonWalkerStore,
  type AppTab,
} from '@/core/state/useMoonWalkerStore';
import { useVisionModeStore } from '@/core/theme/useVisionMode';
import { getSunAltitudeDeg } from '@/core/utils/astronomyEngine';
import { ProPaywallModal } from '@/design_system';
import { FavoritesScreen } from '@/features/favorites';
import { ForecastScreen } from '@/features/forecast';
import { HomeScreen } from '@/features/home';
import { OnboardingView } from '@/features/onboarding/OnboardingView';
import { PlannerScreen } from '@/features/planner';
import { SettingsScreen } from '@/features/settings';

const INITIAL_WEATHER: WeatherSeriesResult = {
  hourly: [],
  source: 'offline_fallback',
  updatedAtUtcMs: null,
};

const NAV_ITEMS: ReadonlyArray<{
  id: AppTab;
  key: 'home' | 'planner' | 'forecast' | 'favorites' | 'settings';
  Icon: LucideIcon;
}> = [
  { id: 'home', key: 'home', Icon: Moon },
  { id: 'planner', key: 'planner', Icon: Footprints },
  { id: 'forecast', key: 'forecast', Icon: CalendarDays },
  { id: 'favorites', key: 'favorites', Icon: MapPin },
  { id: 'settings', key: 'settings', Icon: Settings },
];

export const App: React.FC = () => {
  const { lang, t } = useI18n();
  const onboardingCompleted = useMoonWalkerStore((s) => s.onboardingCompleted);
  const activeTab = useMoonWalkerStore((s) => s.activeTab);
  const setActiveTab = useMoonWalkerStore((s) => s.setActiveTab);
  const selectedDateIso = useMoonWalkerStore((s) => s.selectedDateIso);
  const settings = useMoonWalkerStore((s) => s.settings);
  const location = useMoonWalkerStore(getSelectedLocation);

  const nightVision = useVisionModeStore((s) => s.nightVision);
  const setNightVision = useVisionModeStore((s) => s.setNightVision);
  const isPro = useEntitlementsStore((s) => s.isPro);
  const syncDayRollover = useEntitlementsStore((s) => s.syncDayRollover);
  const getNightVisionRemainingSeconds = useEntitlementsStore(
    (s) => s.getNightVisionRemainingSeconds,
  );
  const consumeNightVisionSeconds = useEntitlementsStore((s) => s.consumeNightVisionSeconds);
  const openPaywall = useEntitlementsStore((s) => s.openPaywall);

  const [weatherResult, setWeatherResult] = useState<WeatherSeriesResult>(INITIAL_WEATHER);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Inicializar facturación nativa (Google Play Billing / StoreKit 2) y reinicio diario de cuotas
  useEffect(() => {
    syncDayRollover();
    void initializeBilling();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        useEntitlementsStore.getState().syncDayRollover();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [syncDayRollover]);

  // Cuota de 15 min/día de Modo Visión Nocturna en plan Básico (ilimitado en MoonWalker Pro)
  useEffect(() => {
    if (!nightVision || isPro) return;

    if (getNightVisionRemainingSeconds() <= 0) {
      setNightVision(false);
      return;
    }

    const timer = setInterval(() => {
      const limitReached = consumeNightVisionSeconds(1);
      if (limitReached) {
        setNightVision(false);
        openPaywall('night_vision');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [
    nightVision,
    isPro,
    getNightVisionRemainingSeconds,
    consumeNightVisionSeconds,
    setNightVision,
    openPaywall,
  ]);

  // Carga Offline-First de meteorología (caché geoespacial 6h -> Open-Meteo -> fallback)
  const loadWeather = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      setIsRefreshing(true);
      try {
        const res = await moonNightRepository.getWeatherHourlySeries(
          location.latitude,
          location.longitude,
          { forceRefresh, signal },
        );
        if (!signal?.aborted) {
          setWeatherResult(res);
        }
      } finally {
        if (!signal?.aborted) {
          setIsRefreshing(false);
        }
      }
    },
    [location.latitude, location.longitude],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadWeather(false, controller.signal);
    return () => controller.abort();
  }, [loadWeather]);

  // Activación automática del filtro rojo OLED al anochecer (solo MoonWalker Pro)
  useEffect(() => {
    if (!settings.autoNightVisionAtDusk || !isPro) return;
    const evaluateDusk = () => {
      const sunAlt = getSunAltitudeDeg(Date.now(), location.latitude, location.longitude);
      if (sunAlt <= -6) {
        setNightVision(true);
      }
    };
    evaluateDusk();
    const interval = setInterval(evaluateDusk, 5 * 60_000);
    return () => clearInterval(interval);
  }, [settings.autoNightVisionAtDusk, isPro, location.latitude, location.longitude, setNightVision]);

  // Ensamblado instantáneo (<3ms) de la Noche Operativa activa
  const forecast = useMemo(() => {
    const viewingToday = isTodayIso(selectedDateIso);
    const refDate = viewingToday ? new Date() : parseLocalDateIso(selectedDateIso);

    return moonNightRepository.buildOperationalNightForecast({
      latitude: location.latitude,
      longitude: location.longitude,
      referenceDate: refDate,
      autoAlignToActiveNight: viewingToday,
      twilightThresholdDeg: settings.twilightThresholdDeg,
      weatherResult,
    });
  }, [
    selectedDateIso,
    location.latitude,
    location.longitude,
    settings.twilightThresholdDeg,
    lang,
    weatherResult,
  ]);

  if (!onboardingCompleted) {
    return <OnboardingView />;
  }

  return (
    <div className="mw-app-shell">
      <main className="mw-app-main">
        {activeTab === 'home' && (
          <HomeScreen
            location={location}
            forecast={forecast}
            weatherResult={weatherResult}
            isRefreshing={isRefreshing}
            onRefresh={() => void loadWeather(true)}
          />
        )}
        {activeTab === 'planner' && <PlannerScreen location={location} forecast={forecast} />}
        {activeTab === 'forecast' && (
          <ForecastScreen location={location} weatherResult={weatherResult} />
        )}
        {activeTab === 'favorites' && <FavoritesScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </main>

      {/* Barra de navegación fija inferior adaptada a móvil y escritorio */}
      <nav className="mw-bottom-nav" aria-label="Main navigation">
        <div className="mw-bottom-nav-inner">
          {NAV_ITEMS.map(({ id, key, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`mw-nav-item ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={19} />
                <span>{t.nav[key]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal global de suscripción / compra única MoonWalker Pro */}
      <ProPaywallModal />
    </div>
  );
};

export default App;
