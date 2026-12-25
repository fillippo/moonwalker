/**
 * Sistema i18n tipado y sin dependencias pesadas para MoonWalker
 * (ES / CA / EN / FR / DE / NO / ZH / JA).
 * Añadir un nuevo idioma solo requiere incorporar una entrada tipada en `TRANSLATIONS`.
 */

import type { MoonPhaseName, ScoreCategory } from '@/domain/models';

export type AppLanguage = 'es' | 'ca' | 'en' | 'fr' | 'de' | 'no' | 'zh' | 'ja';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  readonly code: AppLanguage;
  readonly nativeName: string;
  readonly localeTag: string;
}> = [
  { code: 'es', nativeName: 'Español', localeTag: 'es-ES' },
  { code: 'ca', nativeName: 'Català', localeTag: 'ca-ES' },
  { code: 'en', nativeName: 'English', localeTag: 'en-US' },
  { code: 'fr', nativeName: 'Français', localeTag: 'fr-FR' },
  { code: 'de', nativeName: 'Deutsch', localeTag: 'de-DE' },
  { code: 'no', nativeName: 'Norsk', localeTag: 'nb-NO' },
  { code: 'zh', nativeName: '中文', localeTag: 'zh-CN' },
  { code: 'ja', nativeName: '日本語', localeTag: 'ja-JP' },
];

export function detectBrowserLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'es';
  const raw = (navigator.language || 'es').toLowerCase();
  if (raw.startsWith('ca')) return 'ca';
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('de')) return 'de';
  if (raw.startsWith('nb') || raw.startsWith('nn') || raw.startsWith('no')) return 'no';
  if (raw.startsWith('zh')) return 'zh';
  if (raw.startsWith('ja')) return 'ja';
  return 'en';
}

export function getLocaleTag(lang: AppLanguage): string {
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  return found ? found.localeTag : 'es-ES';
}

export interface TranslationDict {
  readonly nav: {
    home: string;
    planner: string;
    forecast: string;
    ephemerides: string;
    favorites: string;
    settings: string;
  };
  readonly common: {
    today: string;
    now: string;
    live: string;
    auto: string;
    retry: string;
    active: string;
    loading: string;
    noWindow: string;
    nightOf: string;
    nightModeBtn: string;
    redVisionBtn: string;
    refreshWeather: string;
    moonWord: string;
    phoneWord: string;
    altShort: string;
    lightShort: string;
    cloudsShort: string;
    rainShort: string;
    snowWord: string;
    rainWord: string;
    fogWord: string;
    sunWord: string;
    tapOutsideToClose: string;
  };
  readonly cardinals8: readonly [string, string, string, string, string, string, string, string];
  readonly weekdaysShort: readonly [string, string, string, string, string, string, string];
  readonly phases: Record<MoonPhaseName, string>;
  readonly scoreLabels: Record<
    ScoreCategory,
    { label: string; shortLabel: string; recommendation: string }
  >;
  readonly trends: {
    rising: string;
    culminating: string;
    setting: string;
  };
  readonly vetos: {
    daylight_twilight: string;
    moon_below_horizon: string;
    light_precipitation: string;
    severe_precipitation_or_weather: string;
  };
  readonly daytime: {
    twilightPill: string;
    daytimePill: string;
    visibleUnit: string;
    belowHorizonLabel: string;
    belowHorizonTwilightLabel: string;
    belowHorizonDesc: string;
    highDayLabel: string;
    highTwilightLabel: string;
    highDayDesc: string;
    highTwilightDesc: string;
    modDayLabel: string;
    modTwilightLabel: string;
    modDayDesc: string;
    modTwilightDesc: string;
    lowDayLabel: string;
    lowTwilightLabel: string;
    lowDesc: string;
    veryLowDayLabel: string;
    veryLowTwilightLabel: string;
    veryLowDesc: string;
  };
  readonly cache: {
    offlineLocal: string;
    offlineStale: (hours: number) => string;
    updatedNow: string;
    updatedMin: (min: number) => string;
    updatedHours: (hours: number) => string;
  };
  readonly optimalWindow: {
    title: string;
    routeTitle: (dur: string) => string;
    avgScore: (score: number) => string;
    alertBtn: string;
    summaryZero: string;
    summaryExcellent: (dur: string, range: string, illum: number, clouds: number) => string;
    summaryGood: (dur: string, range: string, illum: number, clouds: number) => string;
    summaryAcceptable: (dur: string, range: string, illum: number, clouds: number) => string;
    summaryPoor: (range: string, clouds: number, illum: number) => string;
  };
  readonly home: {
    simulatorTitle: string;
    windowStartBtn: string;
    centerWindowBtn: string;
    scrubLiveHint: string;
    scrubExploreHint: string;
    moonAltitude: string;
    moonAzimuth: string;
    phoneHeading: string;
    visibility: string;
    scoreBreakdown: string;
    breakdownLine: (illum: number, sky: number, vis: number, alt: number) => string;
    riseSet: string;
    darknessRange: (dusk: string, dawn: string) => string;
    operationalNight: string;
    altAz: string;
    cloudsRain: string;
    interpolatedOpenMeteo: string;
    astroEstimate: string;
    tempWind: string;
    sunAt: (alt: string) => string;
    compassCalibrating: string;
    compassNeedsTap: string;
    compassBlockedFallback: string;
    compassFixedNorth: string;
    compassRelativeHint: string;
    compassActivateBtn: string;
    compassAlignedBelow: (alt: string) => string;
    compassExactLock: (alt: string) => string;
    compassTiltUp: (deg: number) => string;
    compassTiltDown: (deg: number) => string;
    compassAlignedSimple: (alt: string) => string;
    compassTurnRight: (deg: number) => string;
    compassTurnLeft: (deg: number) => string;
    nowBadge: string;
  };
  readonly onboarding: {
    subtitle: string;
    useGps: string;
    locating: string;
    manualPick: string;
    gpsUnavailable: string;
    gpsSkipped: string;
    searchPlaceholder: string;
    searching: string;
    privacyNote: string;
    nightTip: string;
    myLocationName: string;
  };
  readonly planner: {
    title: string;
    howLong: string;
    appliedHint: (dur: string) => string;
    pickHint: string;
    bestSlotFor: (dur: string) => string;
    avgLight: (pct: number) => string;
    clouds: (pct: number) => string;
    minTemp: (val: string) => string;
    gustWind: (val: string) => string;
    simulateBtn: string;
    reminderBtn: string;
    highlightedArc: string;
  };
  readonly forecast: {
    title: string;
    subtitle: string;
    tab7d: string;
    tabMonth: string;
    bestNightWeek: string;
    tonight: string;
    calendarNote: string;
  };
  readonly favorites: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    gpsLoading: string;
    gpsUnavailable: string;
    gpsDenied: string;
    myGpsLocation: string;
    comparing: string;
    windowPrefix: string;
  };
  readonly settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    nightVisionTitle: string;
    redFilterLabel: string;
    redFilterDesc: string;
    autoDuskLabel: string;
    autoDuskDesc: string;
    unitsTitle: string;
    temperature: string;
    wind: string;
    twilightTitle: string;
    nauticalTitle: string;
    nauticalDesc: string;
    civilTitle: string;
    civilDesc: string;
    alertsTitle: string;
    alertsActive: string;
    alertsEnable: string;
    alertsThreshold: string;
    alertsUnsupported: string;
    alertsGranted: string;
    alertsDenied: string;
    privacyTitle: string;
    privacyDesc: string;
    clearCacheBtn: string;
    cacheCleared: string;
  };
  readonly pro: {
    badge: string;
    planCardTitle: string;
    planFreeLabel: string;
    planAnnualLabel: string;
    planLifetimeLabel: string;
    upgradeBtn: string;
    manageSubBtn: string;
    restoreBtn: string;
    restoring: string;
    dailyQuotasLabel: string;
    nightVisionQuota: (remMin: number) => string;
    compassQuota: (available: boolean, remSec: number) => string;
    compassTrialBtn: string;
    compassTrialActive: (remMinSec: string) => string;
    compassTrialEnded: string;
    compassUnlockProBtn: string;
    nightVisionLimitReached: string;
    paywallTitle: string;
    paywallSubtitle: string;
    featureReasons: {
      night_vision: string;
      auto_dusk: string;
      compass_3d: string;
      planner: string;
      forecast_7d: string;
      calendar: string;
      favorites: string;
      alerts: string;
      live_tracking: string;
      arc_72h: string;
      cloud_sync: string;
      general: string;
    };
    benefits: readonly [string, string, string, string, string, string];
    annualTitle: string;
    annualSub: string;
    lifetimeTitle: string;
    lifetimeSub: string;
    bestValueTag: string;
    continueBtn: (price: string) => string;
    processing: string;
    legalNote: string;
    feedback: {
      purchaseSuccess: string;
      restoredSuccess: string;
      nothingToRestore: string;
      storeNotReady: string;
      webOnlyNotice: string;
      purchaseError: string;
    };
    lockedPlannerHint: string;
    lockedForecastHint: string;
    lockedCalendarHint: string;
    lockedFavoritesHint: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  es: {
    nav: {
      home: 'Inicio',
      planner: 'Ruta',
      forecast: '7d / Mes',
      ephemerides: 'Efemér.',
      favorites: 'Lugares',
      settings: 'Ajustes',
    },
    common: {
      today: 'Hoy',
      now: 'Ahora',
      live: 'En vivo',
      auto: 'Auto',
      retry: 'Reintentar',
      active: 'Activa',
      loading: 'Buscando…',
      noWindow: 'Sin ventana',
      nightOf: 'Noche del',
      nightModeBtn: 'Nocturno',
      redVisionBtn: 'Visión Roja',
      refreshWeather: 'Actualizar previsión meteorológica',
      moonWord: 'Luna',
      phoneWord: 'Móvil',
      altShort: 'Alt',
      lightShort: 'luz',
      cloudsShort: 'nubes',
      rainShort: 'lluvia',
      snowWord: 'Nieve',
      rainWord: 'Lluvia',
      fogWord: 'Niebla',
      sunWord: 'Sol',
      tapOutsideToClose: 'Toca en cualquier zona exterior para cerrar',
    },
    cardinals8: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    weekdaysShort: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    phases: {
      'Luna Nueva': 'Luna Nueva',
      'Creciente Iluminante': 'Creciente Iluminante',
      'Cuarto Creciente': 'Cuarto Creciente',
      'Gibosa Creciente': 'Gibosa Creciente',
      'Luna Llena': 'Luna Llena',
      'Gibosa Menguante': 'Gibosa Menguante',
      'Cuarto Menguante': 'Cuarto Menguante',
      Menguante: 'Menguante',
    },
    scoreLabels: {
      excellent: {
        label: 'NOCHE EXCELENTE',
        shortLabel: 'Excelente',
        recommendation: 'Luz lunar abundante y cielo despejado. Ideal para caminar sin apenas frontal.',
      },
      good: {
        label: 'BUENA NOCHE',
        shortLabel: 'Buena',
        recommendation: 'Condiciones muy favorables para caminar. Lleva frontal de apoyo para tramos boscosos.',
      },
      acceptable: {
        label: 'ACEPTABLE',
        shortLabel: 'Aceptable',
        recommendation: 'Luz tenue o nubes dispersas; recomendable llevar linterna frontal.',
      },
      poor: {
        label: 'NOCHE MALA',
        shortLabel: 'Mala',
        recommendation: 'Poca visibilidad lunar. Planifica con frontal potente y sendero conocido.',
      },
      very_poor: {
        label: 'MUY MALA',
        shortLabel: 'Muy mala',
        recommendation: 'Noche cerrada, cubierta o sin luna sobre el horizonte; imprescindible linterna frontal.',
      },
    },
    trends: {
      rising: 'Subiendo ↗',
      culminating: 'Culminación ★',
      setting: 'Bajando ↘',
    },
    vetos: {
      daylight_twilight: 'Día o crepúsculo solar (Sol sobre el umbral de oscuridad)',
      moon_below_horizon: 'Luna bajo el horizonte en esta hora',
      light_precipitation: 'Límite moderado (≤ 40–44) por precipitación débil en ruta',
      severe_precipitation_or_weather: 'Límite aplicado (≤ 20) por precipitación activa o clima severo',
    },
    daytime: {
      twilightPill: 'CREPÚSCULO',
      daytimePill: 'LUZ DIURNA',
      visibleUnit: 'visible',
      belowHorizonLabel: 'Visibilidad diurna · 0%',
      belowHorizonTwilightLabel: 'Crepúsculo · Bajo horizonte',
      belowHorizonDesc: 'La Luna está bajo el horizonte en esta hora.',
      highDayLabel: 'Visibilidad diurna alta',
      highTwilightLabel: 'Visibilidad crepuscular alta',
      highDayDesc: 'Luna claramente visible a simple vista sobre el cielo de día (Puntuación de caminata nocturna: 0).',
      highTwilightDesc: 'La Luna destaca con claridad sobre el cielo del ocaso/alba (Puntuación de caminata nocturna: 0).',
      modDayLabel: 'Visibilidad diurna moderada',
      modTwilightLabel: 'Visibilidad crepuscular',
      modDayDesc: 'Perceptible a simple vista si miras hacia su dirección en cielo despejado.',
      modTwilightDesc: 'La Luna puede localizarse fácilmente mirando hacia su azimut.',
      lowDayLabel: 'Visibilidad diurna tenue',
      lowTwilightLabel: 'Visibilidad crepuscular baja',
      lowDesc: 'Disco tenue por la luz solar, nubosidad o poca altura sobre el horizonte.',
      veryLowDayLabel: 'Visibilidad diurna muy baja',
      veryLowTwilightLabel: 'Crepúsculo · Apenas visible',
      veryLowDesc: 'Difícil de distinguir de día debido al resplandor solar, fase fina o nubes densas.',
    },
    cache: {
      offlineLocal: 'Offline · Astronomía local',
      offlineStale: (h) => `Offline · Caché (${h}h)`,
      updatedNow: 'Actualizado ahora',
      updatedMin: (m) => `Actualizado hace ${m} min`,
      updatedHours: (h) => `Actualizado hace ${h}h`,
    },
    optimalWindow: {
      title: 'Ventana Óptima Lunar™',
      routeTitle: (dur) => `Ventana Ruta (${dur})`,
      avgScore: (s) => `Puntuación media ${s}/100`,
      alertBtn: 'Alerta',
      summaryZero: 'Esta noche la luna no ofrece visibilidad útil (bajo el horizonte o fase muy oscura). Imprescindible linterna frontal.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Excelente ventana de ${dur} (${range}): ${illum}% de luz lunar y solo ${clouds}% de nubes. Caminata muy cómoda bajo la luna.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Buena ventana de ${dur} (${range}) con ${illum}% de iluminación y ${clouds}% de nubosidad. Lleva frontal de apoyo para zonas de bosque.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Mejor tramo disponible de ${dur} (${range}), con luz moderada (${illum}%) y ${clouds}% de nubes. Recomendable caminar con frontal.`,
      summaryPoor: (range, clouds, illum) =>
        `Condiciones limitadas entre ${range} (${clouds}% nubes, ${illum}% luz). Imprescindible linterna frontal y ruta conocida.`,
    },
    home: {
      simulatorTitle: 'Simulador',
      windowStartBtn: 'Inicio Ventana',
      centerWindowBtn: 'Centrar Ventana',
      scrubLiveHint: 'En vivo · Arrastra gráfico para explorar',
      scrubExploreHint: 'Arrastra gráfico o mueve el slider',
      moonAltitude: 'Altitud lunar',
      moonAzimuth: 'Azimut lunar',
      phoneHeading: 'Rumbo móvil',
      visibility: 'Visibilidad',
      scoreBreakdown: 'Puntuación',
      breakdownLine: (i, s, v, a) => `Luz ${i} · Cielo ${s} · Vis ${v} · Alt ${a}`,
      riseSet: 'Salida / Puesta',
      darknessRange: (dusk, dawn) => `Oscuridad ${dusk}–${dawn}`,
      operationalNight: 'Noche operativa',
      altAz: 'Altitud / Azimut',
      cloudsRain: 'Nubosidad / Lluvia',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Estimación astronómica',
      tempWind: 'Temp / Viento',
      sunAt: (alt) => `Sol a ${alt}`,
      compassCalibrating: 'Calibrando brújula del móvil…',
      compassNeedsTap: 'Tu navegador requiere un toque para habilitar la brújula',
      compassBlockedFallback: 'Sensores bloqueados por el navegador. Revisa permisos → Sensores de movimiento y recarga.',
      compassFixedNorth: 'Brújula fija al Norte (en móvil con sensor se sincroniza automáticamente).',
      compassRelativeHint: 'Sensor relativo: dibuja un ∞ en el aire con el móvil para calibrar el Norte.',
      compassActivateBtn: 'Activar brújula',
      compassAlignedBelow: (alt) => `✓ Dirección alineada · Luna bajo el horizonte (${alt})`,
      compassExactLock: (alt) => `★ ¡Posición exacta! La Luna está justo frente al móvil (${alt})`,
      compassTiltUp: (deg) => `✓ Rumbo alineado · Eleva el móvil ${deg}° hacia el cielo ↑`,
      compassTiltDown: (deg) => `✓ Rumbo alineado · Baja el móvil ${deg}° hacia el horizonte ↓`,
      compassAlignedSimple: (alt) => `✓ Rumbo alineado · Eleva la vista a ${alt}`,
      compassTurnRight: (deg) => `Gira ${deg}° a la derecha ↻ para coincidir con la Luna`,
      compassTurnLeft: (deg) => `Gira ${deg}° a la izquierda ↺ para coincidir con la Luna`,
      nowBadge: 'AHORA',
    },
    onboarding: {
      subtitle: 'Descubre en menos de 3 segundos si merece la pena salir a caminar bajo la luna esta noche y simula su trayectoria hora a hora.',
      useGps: 'Usar mi ubicación (bajo consumo)',
      locating: 'Obteniendo ubicación…',
      manualPick: 'Elegir lugar manualmente (Montseny, Sau…)',
      gpsUnavailable: 'GPS no disponible en este navegador. Elige una ubicación manual.',
      gpsSkipped: 'Permiso de ubicación omitido. Selecciona tu zona de caminata:',
      searchPlaceholder: 'Buscar montaña, pueblo o parque natural…',
      searching: 'Buscando ubicaciones…',
      privacyNote: '100% privacidad: astronomía calculada en tu dispositivo y coordenadas redondeadas a ~1.1 km para meteorología. Sin rastreo.',
      nightTip: 'Consejo nocturno: usa el botón de visión roja arriba si ya estás en ruta.',
      myLocationName: 'Mi ubicación actual',
    },
    planner: {
      title: 'Planificador de Ruta',
      howLong: '¿Cuánto quieres caminar?',
      appliedHint: (dur) => `Duración aplicada en Inicio (${dur})`,
      pickHint: 'Mueve el deslizador o elige un botón para fijar la duración en Inicio',
      bestSlotFor: (dur) => `Mejor tramo para ${dur}`,
      avgLight: (p) => `Luz media: ${p}%`,
      clouds: (p) => `Nubes: ${p}%`,
      minTemp: (v) => `Mín: ${v}`,
      gustWind: (v) => `Racha: ${v}`,
      simulateBtn: 'Simular esta salida',
      reminderBtn: 'Recordatorio (.ics)',
      highlightedArc: 'Tramo resaltado sobre la trayectoria lunar',
    },
    forecast: {
      title: 'Pronóstico & Calendario',
      subtitle: 'Pulsa cualquier noche para simularla',
      tab7d: 'Próximos 7 días',
      tabMonth: 'Calendario mensual',
      bestNightWeek: 'Mejor noche de la semana',
      tonight: 'Esta noche',
      calendarNote: 'Pulsa cualquier día para abrir su simulación horaria completa. Los próximos 7 días combinan astronomía + MET Norway; fechas más lejanas usan cálculo astronómico puro.',
    },
    favorites: {
      title: 'Mis Lugares',
      subtitle: 'Ordenados por mejor puntuación lunar esta noche',
      searchPlaceholder: 'Añadir lugar (ej. Montserrat, Pirineos…)',
      gpsLoading: 'Obteniendo posición actual…',
      gpsUnavailable: 'GPS no disponible en este navegador.',
      gpsDenied: 'No se pudo obtener el permiso de ubicación. Usa el buscador manual.',
      myGpsLocation: 'Mi ubicación GPS',
      comparing: 'Comparando condiciones lunares y nubosidad de tus lugares…',
      windowPrefix: 'Ventana:',
    },
    settings: {
      title: 'Ajustes',
      subtitle: 'Idioma, visión nocturna, unidades, crepúsculo y privacidad',
      languageTitle: 'Idioma / Language',
      nightVisionTitle: 'Protección de Visión Nocturna',
      redFilterLabel: 'Filtro Rojo OLED anti-deslumbramiento',
      redFilterDesc: 'Fondo negro puro (#000) y espectro rojo para no perder adaptación a la oscuridad al caminar.',
      autoDuskLabel: 'Activar automáticamente al anochecer',
      autoDuskDesc: 'Activa el filtro rojo automáticamente cuando el Sol baja de -6° en tu ubicación.',
      unitsTitle: 'Unidades',
      temperature: 'Temperatura',
      wind: 'Viento',
      twilightTitle: 'Umbral de Oscuridad Solar',
      nauticalTitle: 'Náutico (-12°)',
      nauticalDesc: 'Noche cerrada estricta',
      civilTitle: 'Civil (-6°)',
      civilDesc: 'Ideal en noches de verano',
      alertsTitle: 'Alertas de Ventana Óptima',
      alertsActive: 'Activas',
      alertsEnable: 'Activar',
      alertsThreshold: 'Avisar 1h antes si la puntuación supera',
      alertsUnsupported: 'Tu navegador no admite notificaciones web; puedes usar alertas .ics desde Inicio.',
      alertsGranted: 'Alertas locales activadas (también disponibles vía calendario .ics).',
      alertsDenied: 'Permiso denegado. Usa el botón "Alerta (.ics)" como alternativa.',
      privacyTitle: 'Privacidad & Caché Geoespacial (6h)',
      privacyDesc: 'Cumplimiento GDPR: la astronomía se ejecuta 100% en tu dispositivo y las consultas meteorológicas a MET Norway (CC BY 4.0) solo envían coordenadas redondeadas a 2 decimales (~1.1 km). Sin rastreo.',
      clearCacheBtn: 'Limpiar caché meteorológica',
      cacheCleared: 'Caché borrada correctamente',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'Tu Plan MoonWalker',
      planFreeLabel: 'Plan Básico (Gratis)',
      planAnnualLabel: 'MoonWalker Pro · Anual',
      planLifetimeLabel: 'MoonWalker Pro · Vitalicio',
      upgradeBtn: 'Desbloquear Pro',
      manageSubBtn: 'Gestionar suscripción',
      restoreBtn: 'Restaurar compras',
      restoring: 'Comprobando compras…',
      dailyQuotasLabel: 'Pruebas diarias gratuitas (se reinician cada día):',
      nightVisionQuota: (remMin) => `Visión Nocturna OLED: ${remMin} min restantes hoy`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Brújula 3D en vivo: sesión activa (${Math.ceil(remSec / 60)} min)`
          : available
            ? 'Brújula 3D en vivo: 1 prueba disponible hoy'
            : 'Brújula 3D en vivo: prueba diaria usada hoy',
      compassTrialBtn: 'Probar Brújula 3D (1/día · 5 min)',
      compassTrialActive: (rem) => `Prueba Brújula 3D activa · ${rem}`,
      compassTrialEnded: 'Prueba diaria de Brújula 3D agotada hoy. Ilimitada en MoonWalker Pro.',
      compassUnlockProBtn: 'Brújula 3D ilimitada (Pro)',
      nightVisionLimitReached: 'Has usado tus 15 min diarios de Visión Nocturna. Desbloquea Pro para uso ilimitado.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Planifica tus noches bajo la luna sin límites',
      featureReasons: {
        night_vision: 'Has alcanzado los 15 min diarios de Visión Nocturna Roja OLED del plan Básico.',
        auto_dusk: 'La activación automática de Visión Nocturna al anochecer es una función Pro.',
        compass_3d: 'Has completado tu prueba diaria de Brújula 3D + Inclinómetro. Desbloquéala sin límites.',
        planner: 'El Planificador de Ruta personalizado (30 min a 8h) forma parte de MoonWalker Pro.',
        forecast_7d: 'El pronóstico completo de 7 días (más allá de 3 días) es una función Pro.',
        calendar: 'El Calendario Mensual completo con todas las fases lunares es una función Pro.',
        favorites: 'Guardar varios lugares y compararlos en paralelo forma parte de MoonWalker Pro.',
        alerts: 'Las alertas y recordatorios (.ics y notificaciones) forman parte de MoonWalker Pro.',
        live_tracking: 'El seguimiento "En Vivo" continuo forma parte de MoonWalker Pro.',
        arc_72h: 'Explorar el arco lunar deslizable de 5 días forma parte de MoonWalker Pro.',
        cloud_sync: 'La sincronización en la nube entre dispositivos forma parte de MoonWalker Pro.',
        general: 'Accede a todas las herramientas avanzadas de planificación y navegación nocturna.',
      },
      benefits: [
        'Rojo OLED automático al anochecer + linterna por giro de muñeca',
        'Brújula 3D en vivo + inclinómetro de elevación sin límite diario',
        'Planificador de Ruta personalizado (30 min a 8 horas)',
        'Pronóstico completo de 7 días y Calendario Mensual interactivo',
        'Mis Lugares ilimitados con comparativa de puntuación lunar en tiempo real',
        'Arco deslizable de 5 días, modo En Vivo y recordatorios (.ics / alertas)',
      ],
      annualTitle: 'Pro Anual',
      annualSub: 'Renovación anual · Cancela cuando quieras',
      lifetimeTitle: 'Pro Vitalicio',
      lifetimeSub: 'Pago único · Tuyo para siempre',
      bestValueTag: 'Más popular',
      continueBtn: (price) => `Desbloquear por ${price}`,
      processing: 'Procesando con la tienda…',
      legalNote: 'Pago seguro gestionado por Google Play / App Store. Puedes restaurar tu compra en cualquier dispositivo con la misma cuenta.',
      feedback: {
        purchaseSuccess: '¡Bienvenido a MoonWalker Pro! Todas las funciones están desbloqueadas.',
        restoredSuccess: 'Compra restaurada correctamente. MoonWalker Pro activo.',
        nothingToRestore: 'No se encontraron compras Pro activas en esta cuenta.',
        storeNotReady: 'Las compras en la tienda aún se están configurando para esta versión.',
        webOnlyNotice: 'La compra de MoonWalker Pro se realiza desde la app instalada en Google Play o App Store.',
        purchaseError: 'No se pudo completar la compra. Inténtalo de nuevo más tarde.',
      },
      lockedPlannerHint: 'Planifica tu duración exacta (30 min – 8h) y envíala a Inicio con MoonWalker Pro.',
      lockedForecastHint: 'Noches 3 a 7 disponibles en MoonWalker Pro',
      lockedCalendarHint: 'Planifica cualquier noche del mes con MoonWalker Pro.',
      lockedFavoritesHint: 'En plan Básico puedes guardar hasta 2 ubicaciones. Guarda y compara lugares ilimitados con Pro.',
    },
  },

  ca: {
    nav: {
      home: 'Inici',
      planner: 'Ruta',
      forecast: '7d / Mes',
      ephemerides: 'Efemèr.',
      favorites: 'Llocs',
      settings: 'Ajustos',
    },
    common: {
      today: 'Avui',
      now: 'Ara',
      live: 'En directe',
      auto: 'Auto',
      retry: 'Reintentar',
      active: 'Actiu',
      loading: 'Cercant…',
      noWindow: 'Sense franja',
      nightOf: 'Nit del',
      nightModeBtn: 'Nocturn',
      redVisionBtn: 'Visió Roja',
      refreshWeather: 'Actualitzar previsió meteorològica',
      moonWord: 'Lluna',
      phoneWord: 'Mòbil',
      altShort: 'Alt',
      lightShort: 'llum',
      cloudsShort: 'núvols',
      rainShort: 'pluja',
      snowWord: 'Neu',
      rainWord: 'Pluja',
      fogWord: 'Boira',
      sunWord: 'Sol',
      tapOutsideToClose: 'Toca fora per tancar',
    },
    cardinals8: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    weekdaysShort: ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'],
    phases: {
      'Luna Nueva': 'Lluna Nova',
      'Creciente Iluminante': 'Creixent',
      'Cuarto Creciente': 'Quart Creixent',
      'Gibosa Creciente': 'Gibosa Creixent',
      'Luna Llena': 'Lluna Plena',
      'Gibosa Menguante': 'Gibosa Minvant',
      'Cuarto Menguante': 'Quart Minvant',
      Menguante: 'Minvant',
    },
    scoreLabels: {
      excellent: {
        label: 'NIT EXCEL·LENT',
        shortLabel: 'Excel·lent',
        recommendation: 'Llum lunar abundant i cel clar. Ideal per caminar gairebé sense frontal.',
      },
      good: {
        label: 'BONA NIT',
        shortLabel: 'Bona',
        recommendation: 'Condicions molt favorables per caminar sota la lluna. Porta frontal de suport per a boscos.',
      },
      acceptable: {
        label: 'ACCEPTABLE',
        shortLabel: 'Acceptable',
        recommendation: 'Llum tènue o núvols dispersos; es recomana portar frontal.',
      },
      poor: {
        label: 'NIT DOLENTA',
        shortLabel: 'Dolenta',
        recommendation: 'Poca visibilitat lunar. Planifica amb un frontal potent i un camí conegut.',
      },
      very_poor: {
        label: 'MOLT DOLENTA',
        shortLabel: 'Molt dolenta',
        recommendation: 'Nit fosca, coberta o sense lluna sobre l’horitzó; frontal imprescindible.',
      },
    },
    trends: {
      rising: 'Pujant ↗',
      culminating: 'Culminació ★',
      setting: 'Baixant ↘',
    },
    vetos: {
      daylight_twilight: 'Dia o crepuscle solar (Sol per sobre del llindar de foscor)',
      moon_below_horizon: 'La Lluna és sota l’horitzó a aquesta hora',
      light_precipitation: 'Límit moderat (≤ 40–44) per precipitació feble en ruta',
      severe_precipitation_or_weather: 'Límit aplicat (≤ 20) per precipitació activa o mal temps',
    },
    daytime: {
      twilightPill: 'CREPUSCLE',
      daytimePill: 'LLUM DIÜRNA',
      visibleUnit: 'visible',
      belowHorizonLabel: 'Visibilitat diürna · 0%',
      belowHorizonTwilightLabel: 'Crepuscle · Sota l’horitzó',
      belowHorizonDesc: 'La Lluna és sota l’horitzó a aquesta hora.',
      highDayLabel: 'Visibilitat diürna alta',
      highTwilightLabel: 'Visibilitat crepuscular alta',
      highDayDesc: 'Lluna clarament visible a ull nu sobre el cel de dia (Puntuació de caminada nocturna: 0).',
      highTwilightDesc: 'La Lluna destaca amb claredat sobre el cel del capvespre o l’alba (Puntuació nocturna: 0).',
      modDayLabel: 'Visibilitat diürna moderada',
      modTwilightLabel: 'Visibilitat crepuscular',
      modDayDesc: 'Perceptible a ull nu si mires cap a la seva direcció amb cel clar.',
      modTwilightDesc: 'La Lluna es pot localitzar fàcilment mirant cap al seu azimut.',
      lowDayLabel: 'Visibilitat diürna tènue',
      lowTwilightLabel: 'Visibilitat crepuscular baixa',
      lowDesc: 'Disc tènue per la llum solar, nuvolositat o poca altura sobre l’horitzó.',
      veryLowDayLabel: 'Visibilitat diürna molt baixa',
      veryLowTwilightLabel: 'Crepuscle · Amb prou feines visible',
      veryLowDesc: 'Difícil de distingir de dia per la brillantor solar, fase fina o núvols densos.',
    },
    cache: {
      offlineLocal: 'Sense connexió · Astronomia local',
      offlineStale: (h) => `Sense connexió · Memòria (${h}h)`,
      updatedNow: 'Actualitzat ara',
      updatedMin: (m) => `Actualitzat fa ${m} min`,
      updatedHours: (h) => `Actualitzat fa ${h}h`,
    },
    optimalWindow: {
      title: 'Finestra Òptima Lunar™',
      routeTitle: (dur) => `Finestra Ruta (${dur})`,
      avgScore: (s) => `Puntuació mitjana ${s}/100`,
      alertBtn: 'Alerta',
      summaryZero: 'Aquesta nit la lluna no ofereix llum útil (sota l’horitzó o fase molt fosca). Frontal imprescindible.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Excel·lent franja de ${dur} (${range}): ${illum}% de llum lunar i només ${clouds}% de núvols. Caminada molt còmoda.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Bona franja de ${dur} (${range}) amb ${illum}% d’il·luminació i ${clouds}% de núvols. Porta frontal de suport per a boscos.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Millor tram disponible de ${dur} (${range}), amb llum moderada (${illum}%) i ${clouds}% de núvols. Frontal recomanable.`,
      summaryPoor: (range, clouds, illum) =>
        `Condicions limitades entre ${range} (${clouds}% núvols, ${illum}% llum). Frontal imprescindible i ruta coneguda.`,
    },
    home: {
      simulatorTitle: 'Simulador',
      windowStartBtn: 'Inici Finestra',
      centerWindowBtn: 'Centrar Finestra',
      scrubLiveHint: 'En directe · Arrossega el gràfic per explorar',
      scrubExploreHint: 'Arrossega el gràfic o mou el control',
      moonAltitude: 'Altitud lunar',
      moonAzimuth: 'Azimut lunar',
      phoneHeading: 'Rumb mòbil',
      visibility: 'Visibilitat',
      scoreBreakdown: 'Puntuació',
      breakdownLine: (i, s, v, a) => `Llum ${i} · Cel ${s} · Vis ${v} · Alt ${a}`,
      riseSet: 'Sortida / Posta',
      darknessRange: (dusk, dawn) => `Foscor ${dusk}–${dawn}`,
      operationalNight: 'Nit operativa',
      altAz: 'Altitud / Azimut',
      cloudsRain: 'Núvols / Pluja',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Estimació astronòmica',
      tempWind: 'Temp / Vent',
      sunAt: (alt) => `Sol a ${alt}`,
      compassCalibrating: 'Calibrant la brúixola del mòbil…',
      compassNeedsTap: 'El navegador requereix un toc per activar la brúixola',
      compassBlockedFallback: 'Sensors bloquejats pel navegador. Revisa permisos → Sensors de moviment i recarrega.',
      compassFixedNorth: 'Brúixola fixa al Nord (al mòbil amb sensor se sincronitza automàticament).',
      compassRelativeHint: 'Sensor relatiu: dibuixa un ∞ a l’aire amb el mòbil per calibrar el Nord.',
      compassActivateBtn: 'Activar brúixola',
      compassAlignedBelow: (alt) => `✓ Direcció alineada · Lluna sota l’horitzó (${alt})`,
      compassExactLock: (alt) => `★ Posició exacta! La Lluna és just davant del mòbil (${alt})`,
      compassTiltUp: (deg) => `✓ Rumb alineat · Aixeca el mòbil ${deg}° cap al cel ↑`,
      compassTiltDown: (deg) => `✓ Rumb alineat · Abaixa el mòbil ${deg}° cap a l’horitzó ↓`,
      compassAlignedSimple: (alt) => `✓ Rumb alineat · Mira cap amunt a ${alt}`,
      compassTurnRight: (deg) => `Gira ${deg}° a la dreta ↻ per coincidir amb la Lluna`,
      compassTurnLeft: (deg) => `Gira ${deg}° a l’esquerra ↺ per coincidir amb la Lluna`,
      nowBadge: 'ARA',
    },
    onboarding: {
      subtitle: 'Descobreix en menys de 3 segons si val la pena sortir a caminar sota la lluna aquesta nit i simula la seva trajectòria hora a hora.',
      useGps: 'Fer servir la meva ubicació (baix consum)',
      locating: 'Obtenint ubicació…',
      manualPick: 'Triar lloc manualment (Montseny, Sau…)',
      gpsUnavailable: 'GPS no disponible en aquest navegador. Tria una ubicació manual.',
      gpsSkipped: 'Permís d’ubicació omès. Selecciona la teva zona de caminada:',
      searchPlaceholder: 'Cercar muntanya, poble o parc natural…',
      searching: 'Cercant ubicacions…',
      privacyNote: '100% privacitat: astronomia calculada al dispositiu i coordenades arrodonides a ~1,1 km per a la meteo. Sense rastreig.',
      nightTip: 'Consell nocturn: toca Visió Roja a dalt si ja ets en ruta.',
      myLocationName: 'La meva ubicació actual',
    },
    planner: {
      title: 'Planificador de Ruta',
      howLong: 'Quanta estona vols caminar?',
      appliedHint: (dur) => `Durada aplicada a l’Inici (${dur})`,
      pickHint: 'Mou el control o tria una durada per aplicar-la a l’Inici',
      bestSlotFor: (dur) => `Millor tram per a ${dur}`,
      avgLight: (p) => `Llum mitjana: ${p}%`,
      clouds: (p) => `Núvols: ${p}%`,
      minTemp: (v) => `Mín: ${v}`,
      gustWind: (v) => `Ratxa: ${v}`,
      simulateBtn: 'Simular aquesta sortida',
      reminderBtn: 'Recordatori (.ics)',
      highlightedArc: 'Tram ressaltat sobre la trajectòria lunar',
    },
    forecast: {
      title: 'Previsió & Calendari',
      subtitle: 'Toca qualsevol nit per simular-la',
      tab7d: 'Pròxims 7 dies',
      tabMonth: 'Calendari mensual',
      bestNightWeek: 'Millor nit de la setmana',
      tonight: 'Aquesta nit',
      calendarNote: 'Toca qualsevol dia per obrir la seva simulació horària completa. Els pròxims 7 dies combinen astronomia + MET Norway; dates més llunyanes usen càlcul astronòmic pur.',
    },
    favorites: {
      title: 'Els Meus Llocs',
      subtitle: 'Ordenats per la millor puntuació lunar aquesta nit',
      searchPlaceholder: 'Afegir lloc (ex. Montserrat, Pirineus…)',
      gpsLoading: 'Obtenint posició actual…',
      gpsUnavailable: 'GPS no disponible en aquest navegador.',
      gpsDenied: 'No s’ha pogut obtenir el permís d’ubicació. Fes servir el cercador manual.',
      myGpsLocation: 'La meva ubicació GPS',
      comparing: 'Comparant condicions lunars i nuvolositat dels teus llocs…',
      windowPrefix: 'Finestra:',
    },
    settings: {
      title: 'Ajustos',
      subtitle: 'Idioma, visió nocturna, unitats, crepuscle i privacitat',
      languageTitle: 'Idioma / Language',
      nightVisionTitle: 'Protecció de Visió Nocturna',
      redFilterLabel: 'Filtre Vermell OLED antienlluernament',
      redFilterDesc: 'Fons negre pur (#000) i espectre vermell per no perdre l’adaptació a la foscor mentre camines.',
      autoDuskLabel: 'Activar automàticament al vespre',
      autoDuskDesc: 'Activa el filtre vermell automàticament quan el Sol baixa de -6° a la teva ubicació.',
      unitsTitle: 'Unitats',
      temperature: 'Temperatura',
      wind: 'Vent',
      twilightTitle: 'Llindar de Foscor Solar',
      nauticalTitle: 'Nàutic (-12°)',
      nauticalDesc: 'Nit tancada estricta',
      civilTitle: 'Civil (-6°)',
      civilDesc: 'Ideal en nits d’estiu',
      alertsTitle: 'Alertes de Finestra Òptima',
      alertsActive: 'Actives',
      alertsEnable: 'Activar',
      alertsThreshold: 'Avisar 1h abans si la puntuació supera',
      alertsUnsupported: 'El navegador no admet notificacions web; pots fer servir alertes .ics des de l’Inici.',
      alertsGranted: 'Alertes locals activades (també disponibles via calendari .ics).',
      alertsDenied: 'Permís denegat. Fes servir el botó «Alerta (.ics)» com a alternativa.',
      privacyTitle: 'Privacitat & Memòria cau Geo (6h)',
      privacyDesc: 'Compliment RGPD: l’astronomia s’executa 100% al teu dispositiu i les consultes meteorològiques a MET Norway (CC BY 4.0) només envien coordenades arrodonides a 2 decimals (~1,1 km). Sense rastreig.',
      clearCacheBtn: 'Netejar memòria cau meteorològica',
      cacheCleared: 'Memòria cau esborrada correctament',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'El teu Pla MoonWalker',
      planFreeLabel: 'Pla Bàsic (Gratuït)',
      planAnnualLabel: 'MoonWalker Pro · Anual',
      planLifetimeLabel: 'MoonWalker Pro · Vitalici',
      upgradeBtn: 'Desbloquejar Pro',
      manageSubBtn: 'Gestionar subscripció',
      restoreBtn: 'Restaurar compres',
      restoring: 'Comprovant compres…',
      dailyQuotasLabel: 'Proves diàries gratuïtes (es reinicien cada dia):',
      nightVisionQuota: (remMin) => `Visió Nocturna OLED: ${remMin} min restants avui`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Brúixola 3D en directe: sessió activa (${Math.ceil(remSec / 60)} min)`
          : available
            ? 'Brúixola 3D en directe: 1 prova disponible avui'
            : 'Brúixola 3D en directe: prova diària exhaurida avui',
      compassTrialBtn: 'Provar Brúixola 3D (1/dia · 5 min)',
      compassTrialActive: (rem) => `Prova Brúixola 3D activa · ${rem}`,
      compassTrialEnded: 'Prova diària de Brúixola 3D exhaurida avui. Il·limitada a MoonWalker Pro.',
      compassUnlockProBtn: 'Brúixola 3D il·limitada (Pro)',
      nightVisionLimitReached: 'Has exhaurit els 15 min diaris de Visió Nocturna. Desbloqueja Pro per a ús il·limitat.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Planifica les teves nits sota la lluna sense límits',
      featureReasons: {
        night_vision: 'Has assolit els 15 min diaris de Visió Nocturna Vermella OLED del pla Bàsic.',
        auto_dusk: 'L’activació automàtica de la Visió Nocturna al capvespre és una funció Pro.',
        compass_3d: 'Has completat la prova diària de Brúixola 3D + Inclinòmetre. Desbloqueja-la sense límits.',
        planner: 'El Planificador de Ruta personalitzat (30 min a 8h) forma part de MoonWalker Pro.',
        forecast_7d: 'La previsió completa de 7 dies (més enllà de 3 dies) és una funció Pro.',
        calendar: 'El Calendari Mensual complet amb totes les fases lunars és una funció Pro.',
        favorites: 'Desar diversos llocs i comparar-los en paral·lel forma part de MoonWalker Pro.',
        alerts: 'Les alertes i recordatoris (.ics i notificacions) formen part de MoonWalker Pro.',
        live_tracking: 'El seguiment continu «En directe» forma part de MoonWalker Pro.',
        arc_72h: 'Explorar l’arc lunar lliscant de 5 dies forma part de MoonWalker Pro.',
        cloud_sync: 'La sincronització al núvol entre dispositius forma part de MoonWalker Pro.',
        general: 'Accedeix a totes les eines avançades de planificació i navegació nocturna.',
      },
      benefits: [
        'Vermell OLED automàtic al vespre + llanterna per gir de canell',
        'Brúixola 3D en directe + inclinòmetre d’elevació sense límit diari',
        'Planificador de Ruta personalitzat (30 min a 8 hores)',
        'Previsió completa de 7 dies i Calendari Mensual interactiu',
        'Els Meus Llocs il·limitats amb comparativa de puntuació lunar en temps real',
        'Arc lliscant de 5 dies, mode En directe i recordatoris (.ics / alertes)',
      ],
      annualTitle: 'Pro Anual',
      annualSub: 'Renovació anual · Cancel·la quan vulguis',
      lifetimeTitle: 'Pro Vitalici',
      lifetimeSub: 'Pagament únic · Teu per sempre',
      bestValueTag: 'Més popular',
      continueBtn: (price) => `Desbloquejar per ${price}`,
      processing: 'Processant amb la botiga…',
      legalNote: 'Pagament segur gestionat per Google Play / App Store. Pots restaurar la compra en qualsevol dispositiu amb el mateix compte.',
      feedback: {
        purchaseSuccess: 'Benvingut a MoonWalker Pro! Totes les funcions estan desbloquejades.',
        restoredSuccess: 'Compra restaurada correctament. MoonWalker Pro actiu.',
        nothingToRestore: 'No s’han trobat compres Pro actives en aquest compte.',
        storeNotReady: 'Les compres a la botiga encara s’estan configurant per a aquesta versió.',
        webOnlyNotice: 'La compra de MoonWalker Pro es fa des de l’app instal·lada a Google Play o App Store.',
        purchaseError: 'No s’ha pogut completar la compra. Torna-ho a provar més tard.',
      },
      lockedPlannerHint: 'Planifica la teva durada exacta (30 min – 8h) i envia-la a l’Inici amb MoonWalker Pro.',
      lockedForecastHint: 'Nits 3 a 7 disponibles a MoonWalker Pro',
      lockedCalendarHint: 'Planifica qualsevol nit del mes amb MoonWalker Pro.',
      lockedFavoritesHint: 'Al pla Bàsic pots desar fins a 2 ubicacions. Desa i compara llocs il·limitats amb Pro.',
    },
  },

  en: {
    nav: {
      home: 'Home',
      planner: 'Route',
      forecast: '7d / Month',
      ephemerides: 'Events',
      favorites: 'Places',
      settings: 'Settings',
    },
    common: {
      today: 'Today',
      now: 'Now',
      live: 'Live',
      auto: 'Auto',
      retry: 'Retry',
      active: 'Active',
      loading: 'Searching…',
      noWindow: 'No window',
      nightOf: 'Night of',
      nightModeBtn: 'Night',
      redVisionBtn: 'Red Vision',
      refreshWeather: 'Refresh weather forecast',
      moonWord: 'Moon',
      phoneWord: 'Phone',
      altShort: 'Alt',
      lightShort: 'light',
      cloudsShort: 'clouds',
      rainShort: 'rain',
      snowWord: 'Snow',
      rainWord: 'Rain',
      fogWord: 'Fog',
      sunWord: 'Sun',
      tapOutsideToClose: 'Tap anywhere outside to close',
    },
    cardinals8: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    weekdaysShort: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    phases: {
      'Luna Nueva': 'New Moon',
      'Creciente Iluminante': 'Waxing Crescent',
      'Cuarto Creciente': 'First Quarter',
      'Gibosa Creciente': 'Waxing Gibbous',
      'Luna Llena': 'Full Moon',
      'Gibosa Menguante': 'Waning Gibbous',
      'Cuarto Menguante': 'Last Quarter',
      Menguante: 'Waning Crescent',
    },
    scoreLabels: {
      excellent: {
        label: 'EXCELLENT NIGHT',
        shortLabel: 'Excellent',
        recommendation: 'Abundant moonlight and clear skies. Ideal for hiking with minimal headlamp use.',
      },
      good: {
        label: 'GOOD NIGHT',
        shortLabel: 'Good',
        recommendation: 'Very favorable conditions for moonlit walking. Bring a backup headlamp for wooded sections.',
      },
      acceptable: {
        label: 'FAIR NIGHT',
        shortLabel: 'Fair',
        recommendation: 'Dim moonlight or scattered clouds; a headlamp is recommended.',
      },
      poor: {
        label: 'POOR NIGHT',
        shortLabel: 'Poor',
        recommendation: 'Low lunar visibility. Plan with a strong headlamp and familiar trails.',
      },
      very_poor: {
        label: 'VERY POOR',
        shortLabel: 'Very poor',
        recommendation: 'Pitch dark, overcast, or moon below horizon; headlamp required.',
      },
    },
    trends: {
      rising: 'Rising ↗',
      culminating: 'Transit ★',
      setting: 'Setting ↘',
    },
    vetos: {
      daylight_twilight: 'Daylight or twilight (Sun above darkness threshold)',
      moon_below_horizon: 'Moon is below the horizon at this hour',
      light_precipitation: 'Moderate cap (≤ 40–44) due to light precipitation on trail',
      severe_precipitation_or_weather: 'Score capped (≤ 20) due to active precipitation or severe weather',
    },
    daytime: {
      twilightPill: 'TWILIGHT',
      daytimePill: 'DAYTIME MOON',
      visibleUnit: 'visible',
      belowHorizonLabel: 'Daytime visibility · 0%',
      belowHorizonTwilightLabel: 'Twilight · Below horizon',
      belowHorizonDesc: 'The Moon is below the horizon at this hour.',
      highDayLabel: 'High daytime visibility',
      highTwilightLabel: 'High twilight visibility',
      highDayDesc: 'Moon clearly visible to the naked eye against the daytime sky (Night Walking Score: 0).',
      highTwilightDesc: 'The Moon stands out clearly in the dusk/dawn sky (Night Walking Score: 0).',
      modDayLabel: 'Moderate daytime visibility',
      modTwilightLabel: 'Twilight visibility',
      modDayDesc: 'Visible to the naked eye when looking toward its azimuth under clear skies.',
      modTwilightDesc: 'Easy to spot in the twilight sky by looking toward its azimuth.',
      lowDayLabel: 'Faint daytime visibility',
      lowTwilightLabel: 'Low twilight visibility',
      lowDesc: 'Faint lunar disc due to solar glare, cloud cover, or low elevation.',
      veryLowDayLabel: 'Very low daytime visibility',
      veryLowTwilightLabel: 'Twilight · Barely visible',
      veryLowDesc: 'Hard to spot in daylight due to solar glare, thin phase, or thick clouds.',
    },
    cache: {
      offlineLocal: 'Offline · Local astronomy',
      offlineStale: (h) => `Offline · Cache (${h}h)`,
      updatedNow: 'Updated just now',
      updatedMin: (m) => `Updated ${m}m ago`,
      updatedHours: (h) => `Updated ${h}h ago`,
    },
    optimalWindow: {
      title: 'Optimal Moon Window™',
      routeTitle: (dur) => `Route Window (${dur})`,
      avgScore: (s) => `Avg score ${s}/100`,
      alertBtn: 'Alert',
      summaryZero: 'No useful moonlight tonight (below horizon or too dark). Headlamp essential.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Excellent ${dur} window (${range}): ${illum}% moonlight and only ${clouds}% clouds. Comfortable moonlit walk.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Good ${dur} window (${range}) with ${illum}% illumination and ${clouds}% clouds. Bring a backup headlamp for forests.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Best available ${dur} window (${range}) with moderate light (${illum}%) and ${clouds}% clouds. Headlamp advised.`,
      summaryPoor: (range, clouds, illum) =>
        `Limited conditions between ${range} (${clouds}% clouds, ${illum}% light). Headlamp and familiar trail required.`,
    },
    home: {
      simulatorTitle: 'Simulator',
      windowStartBtn: 'Window Start',
      centerWindowBtn: 'Center Window',
      scrubLiveHint: 'Live · Drag chart to explore hours',
      scrubExploreHint: 'Drag chart or slide to scrub',
      moonAltitude: 'Moon altitude',
      moonAzimuth: 'Moon azimuth',
      phoneHeading: 'Phone heading',
      visibility: 'Visibility',
      scoreBreakdown: 'Score',
      breakdownLine: (i, s, v, a) => `Light ${i} · Sky ${s} · Vis ${v} · Alt ${a}`,
      riseSet: 'Moonrise / Set',
      darknessRange: (dusk, dawn) => `Darkness ${dusk}–${dawn}`,
      operationalNight: 'Operational night',
      altAz: 'Altitude / Azimuth',
      cloudsRain: 'Clouds / Rain',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Astronomical estimate',
      tempWind: 'Temp / Wind',
      sunAt: (alt) => `Sun at ${alt}`,
      compassCalibrating: 'Calibrating phone compass…',
      compassNeedsTap: 'Your browser requires a tap to enable the compass',
      compassBlockedFallback: 'Sensors blocked by browser. Check site permissions → Motion sensors and reload.',
      compassFixedNorth: 'North-up compass (auto-syncs on mobile with magnetometer).',
      compassRelativeHint: 'Relative sensor: move phone in a figure-8 to calibrate North.',
      compassActivateBtn: 'Enable compass',
      compassAlignedBelow: (alt) => `✓ Azimuth aligned · Moon below horizon (${alt})`,
      compassExactLock: (alt) => `★ Exact lock! The Moon is right in front of your phone (${alt})`,
      compassTiltUp: (deg) => `✓ Heading aligned · Tilt phone up ${deg}° toward sky ↑`,
      compassTiltDown: (deg) => `✓ Heading aligned · Lower phone ${deg}° toward horizon ↓`,
      compassAlignedSimple: (alt) => `✓ Heading aligned · Look up at ${alt}`,
      compassTurnRight: (deg) => `Turn ${deg}° right ↻ to match the Moon`,
      compassTurnLeft: (deg) => `Turn ${deg}° left ↺ to match the Moon`,
      nowBadge: 'NOW',
    },
    onboarding: {
      subtitle: 'Know in under 3 seconds if tonight is worth a moonlit hike and simulate the Moon’s exact path hour by hour.',
      useGps: 'Use my location (low power)',
      locating: 'Getting location…',
      manualPick: 'Pick location manually (Montseny, Sau…)',
      gpsUnavailable: 'GPS unavailable in this browser. Pick a location manually.',
      gpsSkipped: 'Location skipped. Choose your hiking area:',
      searchPlaceholder: 'Search mountain, town, or national park…',
      searching: 'Searching locations…',
      privacyNote: '100% privacy: astronomy runs on-device and weather coordinates are rounded to ~1.1 km. Zero tracking.',
      nightTip: 'Night tip: tap Red Vision at the top if you are already on the trail.',
      myLocationName: 'My current location',
    },
    planner: {
      title: 'Route Planner',
      howLong: 'How long is your activity?',
      appliedHint: (dur) => `Active on Home (${dur})`,
      pickHint: 'Move slider or tap a preset to set your duration on Home',
      bestSlotFor: (dur) => `Best slot for ${dur}`,
      avgLight: (p) => `Avg light: ${p}%`,
      clouds: (p) => `Clouds: ${p}%`,
      minTemp: (v) => `Min: ${v}`,
      gustWind: (v) => `Wind: ${v}`,
      simulateBtn: 'Simulate departure',
      reminderBtn: 'Reminder (.ics)',
      highlightedArc: 'Selected slot highlighted on lunar trajectory',
    },
    forecast: {
      title: 'Forecast & Calendar',
      subtitle: 'Tap any night to open its hourly simulation',
      tab7d: 'Next 7 days',
      tabMonth: 'Monthly calendar',
      bestNightWeek: 'Best night of the week',
      tonight: 'Tonight',
      calendarNote: 'Tap any day for its full hourly simulation. The next 7 days combine astronomy + MET Norway; further dates use pure astronomy.',
    },
    favorites: {
      title: 'My Places',
      subtitle: 'Ranked by best Moon Score tonight',
      searchPlaceholder: 'Add place (e.g. Alps, Yosemite, Pyrenees…)',
      gpsLoading: 'Getting current position…',
      gpsUnavailable: 'GPS unavailable in this browser.',
      gpsDenied: 'Location permission denied. Use manual search.',
      myGpsLocation: 'My GPS location',
      comparing: 'Comparing lunar conditions and cloud cover across your places…',
      windowPrefix: 'Window:',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Language, night vision, units, twilight & privacy',
      languageTitle: 'Language / Idioma',
      nightVisionTitle: 'Night Vision Protection',
      redFilterLabel: 'OLED Red Anti-Glare Filter',
      redFilterDesc: 'Pure black (#000) background and deep red spectrum to preserve dark-adapted vision on the trail.',
      autoDuskLabel: 'Auto-enable at dusk',
      autoDuskDesc: 'Automatically turns on Red Vision when the Sun drops below -6° at your location.',
      unitsTitle: 'Units',
      temperature: 'Temperature',
      wind: 'Wind',
      twilightTitle: 'Solar Darkness Threshold',
      nauticalTitle: 'Nautical (-12°)',
      nauticalDesc: 'Strict true darkness',
      civilTitle: 'Civil (-6°)',
      civilDesc: 'Great for summer nights',
      alertsTitle: 'Optimal Window Alerts',
      alertsActive: 'Enabled',
      alertsEnable: 'Enable',
      alertsThreshold: 'Alert 1h before when Score exceeds',
      alertsUnsupported: 'Web notifications not supported here; use .ics calendar alerts from Home.',
      alertsGranted: 'Local alerts enabled (also available via .ics calendar).',
      alertsDenied: 'Permission denied. Use the "Alert (.ics)" button as an alternative.',
      privacyTitle: 'Privacy & Geospatial Cache (6h)',
      privacyDesc: 'GDPR compliant: astronomy runs 100% on-device and weather requests to MET Norway (CC BY 4.0) only send coordinates rounded to 2 decimals (~1.1 km). No tracking.',
      clearCacheBtn: 'Clear weather cache',
      cacheCleared: 'Weather cache cleared',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'Your MoonWalker Plan',
      planFreeLabel: 'Basic Plan (Free)',
      planAnnualLabel: 'MoonWalker Pro · Annual',
      planLifetimeLabel: 'MoonWalker Pro · Lifetime',
      upgradeBtn: 'Unlock Pro',
      manageSubBtn: 'Manage subscription',
      restoreBtn: 'Restore purchases',
      restoring: 'Checking purchases…',
      dailyQuotasLabel: 'Daily free trials (reset every day):',
      nightVisionQuota: (remMin) => `OLED Night Vision: ${remMin} min left today`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Live 3D Compass: active session (${Math.ceil(remSec / 60)} min)`
          : available
            ? 'Live 3D Compass: 1 free trial available today'
            : 'Live 3D Compass: daily trial used today',
      compassTrialBtn: 'Try 3D Compass (1/day · 5 min)',
      compassTrialActive: (rem) => `3D Compass trial active · ${rem}`,
      compassTrialEnded: 'Daily 3D Compass trial finished for today. Unlimited in MoonWalker Pro.',
      compassUnlockProBtn: 'Unlimited 3D Compass (Pro)',
      nightVisionLimitReached: 'You reached your 15 min/day Night Vision limit. Unlock Pro for unlimited use.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Plan your moonlit nights without limits',
      featureReasons: {
        night_vision: 'You reached the 15 min/day OLED Red Night Vision limit on the Basic plan.',
        auto_dusk: 'Automatic Night Vision activation at dusk is a Pro feature.',
        compass_3d: 'Your daily 3D Compass + Inclinometer trial is complete. Unlock unlimited guidance.',
        planner: 'The custom Route Planner (30 min to 8h) is part of MoonWalker Pro.',
        forecast_7d: 'Full 7-day forecast (beyond 3 days) is a Pro feature.',
        calendar: 'The full Monthly Lunar Calendar is a Pro feature.',
        favorites: 'Saving multiple places and comparing them side by side requires MoonWalker Pro.',
        alerts: 'Optimal window alerts (.ics & notifications) are part of MoonWalker Pro.',
        live_tracking: 'Continuous Live tracking mode is part of MoonWalker Pro.',
        arc_72h: 'Scrolling the 5-day lunar trajectory arc is part of MoonWalker Pro.',
        cloud_sync: 'Cloud sync across devices is part of MoonWalker Pro.',
        general: 'Unlock all advanced night hiking planning and 3D navigation tools.',
      },
      benefits: [
        'Auto OLED Red at dusk + wrist-twist flashlight gesture',
        'Unlimited live 3D Compass + elevation inclinometer guidance',
        'Custom Route Planner (30 min to 8 hours)',
        'Full 7-day forecast and interactive Monthly Calendar',
        'Unlimited My Places with real-time Moon Score comparison',
        '5-day scrollable arc, Live mode, and .ics / local alerts',
      ],
      annualTitle: 'Pro Annual',
      annualSub: 'Billed yearly · Cancel anytime',
      lifetimeTitle: 'Pro Lifetime',
      lifetimeSub: 'One-time purchase · Yours forever',
      bestValueTag: 'Best value',
      continueBtn: (price) => `Unlock for ${price}`,
      processing: 'Contacting store…',
      legalNote: 'Secure billing handled by Google Play / App Store. Restore anytime on devices using the same account.',
      feedback: {
        purchaseSuccess: 'Welcome to MoonWalker Pro! All features are now unlocked.',
        restoredSuccess: 'Purchases restored! MoonWalker Pro is active.',
        nothingToRestore: 'No active Pro purchases found for this account.',
        storeNotReady: 'Store products are still being finalized for this release.',
        webOnlyNotice: 'MoonWalker Pro purchases are available inside the Google Play / App Store app.',
        purchaseError: 'Could not complete the purchase. Please try again later.',
      },
      lockedPlannerHint: 'Plan your exact duration (30 min – 8h) and sync it to Home with MoonWalker Pro.',
      lockedForecastHint: 'Nights 3 to 7 available in MoonWalker Pro',
      lockedCalendarHint: 'Plan any night of the month with MoonWalker Pro.',
      lockedFavoritesHint: 'Basic lets you save up to 2 locations. Save & compare unlimited places with Pro.',
    },
  },

  fr: {
    nav: {
      home: 'Accueil',
      planner: 'Parcours',
      forecast: '7j / Mois',
      ephemerides: 'Éphém.',
      favorites: 'Lieux',
      settings: 'Réglages',
    },
    common: {
      today: "Aujourd'hui",
      now: 'Maintenant',
      live: 'En direct',
      auto: 'Auto',
      retry: 'Réessayer',
      active: 'Actif',
      loading: 'Recherche…',
      noWindow: 'Sans créneau',
      nightOf: 'Nuit du',
      nightModeBtn: 'Nocturne',
      redVisionBtn: 'Vision Rouge',
      refreshWeather: 'Actualiser la météo',
      moonWord: 'Lune',
      phoneWord: 'Mobile',
      altShort: 'Alt',
      lightShort: 'lumière',
      cloudsShort: 'nuages',
      rainShort: 'pluie',
      snowWord: 'Neige',
      rainWord: 'Pluie',
      fogWord: 'Brouillard',
      sunWord: 'Soleil',
      tapOutsideToClose: 'Touchez à l’extérieur pour fermer',
    },
    cardinals8: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    weekdaysShort: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    phases: {
      'Luna Nueva': 'Nouvelle Lune',
      'Creciente Iluminante': 'Premier Croissant',
      'Cuarto Creciente': 'Premier Quartier',
      'Gibosa Creciente': 'Gibbeuse Croissante',
      'Luna Llena': 'Pleine Lune',
      'Gibosa Menguante': 'Gibbeuse Décroissante',
      'Cuarto Menguante': 'Dernier Quartier',
      Menguante: 'Dernier Croissant',
    },
    scoreLabels: {
      excellent: {
        label: 'NUIT EXCELLENTE',
        shortLabel: 'Excellente',
        recommendation: 'Clair de lune abondant et ciel dégagé. Idéal pour marcher presque sans frontale.',
      },
      good: {
        label: 'BONNE NUIT',
        shortLabel: 'Bonne',
        recommendation: 'Conditions très favorables. Emportez une frontale de secours pour les zones boisées.',
      },
      acceptable: {
        label: 'CORRECTE',
        shortLabel: 'Correcte',
        recommendation: 'Lumière douce ou nuages épars ; lampe frontale recommandée.',
      },
      poor: {
        label: 'MAUVAISE NUIT',
        shortLabel: 'Mauvaise',
        recommendation: 'Faible visibilité lunaire. Prévoyez une frontale puissante et un sentier connu.',
      },
      very_poor: {
        label: 'TRÈS MAUVAISE',
        shortLabel: 'Très mauvaise',
        recommendation: 'Nuit noire, couverte ou lune sous l’horizon ; lampe frontale indispensable.',
      },
    },
    trends: {
      rising: 'Montante ↗',
      culminating: 'Culmination ★',
      setting: 'Descendante ↘',
    },
    vetos: {
      daylight_twilight: 'Jour ou crépuscule (Soleil au-dessus du seuil d’obscurité)',
      moon_below_horizon: 'Lune sous l’horizon à cette heure',
      light_precipitation: 'Plafond modéré (≤ 40–44) en raison de faibles précipitations',
      severe_precipitation_or_weather: 'Plafonné (≤ 20) en raison de précipitations actives ou météo sévère',
    },
    daytime: {
      twilightPill: 'CRÉPUSCULE',
      daytimePill: 'LUNE DE JOUR',
      visibleUnit: 'visible',
      belowHorizonLabel: 'Visibilité diurne · 0%',
      belowHorizonTwilightLabel: 'Crépuscule · Sous l’horizon',
      belowHorizonDesc: 'La Lune est sous l’horizon à cette heure.',
      highDayLabel: 'Forte visibilité diurne',
      highTwilightLabel: 'Forte visibilité crépusculaire',
      highDayDesc: 'Lune nettement visible à l’œil nu en plein jour (Note marche nocturne : 0).',
      highTwilightDesc: 'La Lune ressort nettement dans le ciel du crépuscule (Note marche nocturne : 0).',
      modDayLabel: 'Visibilité diurne modérée',
      modTwilightLabel: 'Visibilité crépusculaire',
      modDayDesc: 'Visible à l’œil nu en regardant vers son azimut par ciel dégagé.',
      modTwilightDesc: 'Facile à repérer dans le ciel crépusculaire vers son azimut.',
      lowDayLabel: 'Visibilité diurne faible',
      lowTwilightLabel: 'Faible visibilité crépusculaire',
      lowDesc: 'Disque lunaire discret en raison du soleil, des nuages ou d’une faible hauteur.',
      veryLowDayLabel: 'Visibilité diurne très faible',
      veryLowTwilightLabel: 'Crépuscule · À peine visible',
      veryLowDesc: 'Difficile à distinguer le jour (éblouissement solaire, phase fine ou nuages denses).',
    },
    cache: {
      offlineLocal: 'Hors ligne · Astronomie locale',
      offlineStale: (h) => `Hors ligne · Cache (${h}h)`,
      updatedNow: 'Mis à jour à l’instant',
      updatedMin: (m) => `Mis à jour il y a ${m} min`,
      updatedHours: (h) => `Mis à jour il y a ${h}h`,
    },
    optimalWindow: {
      title: 'Créneau Optimal Lunaire™',
      routeTitle: (dur) => `Créneau Parcours (${dur})`,
      avgScore: (s) => `Note moyenne ${s}/100`,
      alertBtn: 'Alerte',
      summaryZero: 'Aucune lumière lunaire utile cette nuit. Lampe frontale indispensable.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Excellent créneau de ${dur} (${range}) : ${illum}% de lumière lunaire et ${clouds}% de nuages.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Bon créneau de ${dur} (${range}) avec ${illum}% de lumière et ${clouds}% de nuages. Frontale d’appoint conseillée.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Meilleur créneau de ${dur} (${range}) : lumière modérée (${illum}%) et ${clouds}% de nuages. Frontale recommandée.`,
      summaryPoor: (range, clouds, illum) =>
        `Conditions limitées entre ${range} (${clouds}% nuages, ${illum}% lumière). Frontale indispensable.`,
    },
    home: {
      simulatorTitle: 'Simulateur',
      windowStartBtn: 'Début Créneau',
      centerWindowBtn: 'Centrer',
      scrubLiveHint: 'En direct · Glissez pour explorer',
      scrubExploreHint: 'Glissez le graphique ou le curseur',
      moonAltitude: 'Hauteur lunaire',
      moonAzimuth: 'Azimut lunaire',
      phoneHeading: 'Cap mobile',
      visibility: 'Visibilité',
      scoreBreakdown: 'Note',
      breakdownLine: (i, s, v, a) => `Lum ${i} · Ciel ${s} · Vis ${v} · Haut ${a}`,
      riseSet: 'Lever / Coucher',
      darknessRange: (dusk, dawn) => `Obscurité ${dusk}–${dawn}`,
      operationalNight: 'Nuit opérationnelle',
      altAz: 'Hauteur / Azimut',
      cloudsRain: 'Nuages / Pluie',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Estimation astronomique',
      tempWind: 'Temp / Vent',
      sunAt: (alt) => `Soleil à ${alt}`,
      compassCalibrating: 'Calibration de la boussole…',
      compassNeedsTap: 'Un appui est requis pour activer la boussole',
      compassBlockedFallback: 'Capteurs bloqués par le navigateur. Autorisez les capteurs de mouvement et rechargez.',
      compassFixedNorth: 'Boussole Nord fixe (synchronisée automatiquement sur mobile).',
      compassRelativeHint: 'Capteur relatif : faites un ∞ en l’air pour calibrer le Nord.',
      compassActivateBtn: 'Activer boussole',
      compassAlignedBelow: (alt) => `✓ Direction alignée · Lune sous l’horizon (${alt})`,
      compassExactLock: (alt) => `★ Position exacte ! La Lune est juste devant vous (${alt})`,
      compassTiltUp: (deg) => `✓ Cap aligné · Levez le mobile de ${deg}° vers le ciel ↑`,
      compassTiltDown: (deg) => `✓ Cap aligné · Baissez le mobile de ${deg}° vers l’horizon ↓`,
      compassAlignedSimple: (alt) => `✓ Cap aligné · Regardez à ${alt}`,
      compassTurnRight: (deg) => `Tournez de ${deg}° à droite ↻ vers la Lune`,
      compassTurnLeft: (deg) => `Tournez de ${deg}° à gauche ↺ vers la Lune`,
      nowBadge: 'MAINT.',
    },
    onboarding: {
      subtitle: 'Sachez en moins de 3 secondes si la nuit vaut une sortie sous la lune et simulez sa trajectoire heure par heure.',
      useGps: 'Utiliser ma position (basse conso)',
      locating: 'Localisation…',
      manualPick: 'Choisir un lieu manuellement',
      gpsUnavailable: 'GPS indisponible. Choisissez un lieu manuellement.',
      gpsSkipped: 'Localisation ignorée. Choisissez votre zone :',
      searchPlaceholder: 'Rechercher une montagne, ville ou parc…',
      searching: 'Recherche en cours…',
      privacyNote: '100% privé : astronomie locale et coordonnées arrondies à ~1,1 km pour la météo. Zéro suivi.',
      nightTip: 'Astuce nuit : activez Vision Rouge en haut si vous êtes déjà en marche.',
      myLocationName: 'Ma position actuelle',
    },
    planner: {
      title: 'Planificateur de Parcours',
      howLong: 'Durée souhaitée ?',
      appliedHint: (dur) => `Durée appliquée sur l’Accueil (${dur})`,
      pickHint: 'Déplacez le curseur ou choisissez une durée pour l’Accueil',
      bestSlotFor: (dur) => `Meilleur créneau pour ${dur}`,
      avgLight: (p) => `Lumière moy. : ${p}%`,
      clouds: (p) => `Nuages : ${p}%`,
      minTemp: (v) => `Min : ${v}`,
      gustWind: (v) => `Vent : ${v}`,
      simulateBtn: 'Simuler ce départ',
      reminderBtn: 'Rappel (.ics)',
      highlightedArc: 'Créneau mis en évidence sur la trajectoire lunaire',
    },
    forecast: {
      title: 'Prévisions & Calendrier',
      subtitle: 'Touchez une nuit pour ouvrir sa simulation horaire',
      tab7d: '7 prochains jours',
      tabMonth: 'Calendrier mensuel',
      bestNightWeek: 'Meilleure nuit de la semaine',
      tonight: 'Cette nuit',
      calendarNote: 'Touchez un jour pour simuler toute la nuit. 7 jours combinent astronomie + MET Norway ; au-delà, calcul astronomique pur.',
    },
    favorites: {
      title: 'Mes Lieux',
      subtitle: 'Classés par meilleure note lunaire cette nuit',
      searchPlaceholder: 'Ajouter un lieu (ex. Chamonix, Pyrénées…)',
      gpsLoading: 'Localisation en cours…',
      gpsUnavailable: 'GPS indisponible sur ce navigateur.',
      gpsDenied: 'Accès GPS refusé. Utilisez la recherche manuelle.',
      myGpsLocation: 'Ma position GPS',
      comparing: 'Comparaison de vos lieux en cours…',
      windowPrefix: 'Créneau :',
    },
    settings: {
      title: 'Réglages',
      subtitle: 'Langue, vision nocturne, unités, crépuscule et confidentialité',
      languageTitle: 'Langue / Language',
      nightVisionTitle: 'Protection Vision Nocturne',
      redFilterLabel: 'Filtre Rouge OLED anti-éblouissement',
      redFilterDesc: 'Fond noir pur (#000) et spectre rouge pour préserver la vision nocturne sur les sentiers.',
      autoDuskLabel: 'Activer automatiquement au crépuscule',
      autoDuskDesc: 'Active le filtre rouge lorsque le Soleil passe sous -6°.',
      unitsTitle: 'Unités',
      temperature: 'Température',
      wind: 'Vent',
      twilightTitle: 'Seuil d’Obscurité Solaire',
      nauticalTitle: 'Nautique (-12°)',
      nauticalDesc: 'Nuit noire stricte',
      civilTitle: 'Civil (-6°)',
      civilDesc: 'Idéal en été',
      alertsTitle: 'Alertes Créneau Optimal',
      alertsActive: 'Actives',
      alertsEnable: 'Activer',
      alertsThreshold: 'Alerter 1h avant si la note dépasse',
      alertsUnsupported: 'Notifications web indisponibles ; utilisez les alertes .ics depuis l’Accueil.',
      alertsGranted: 'Alertes locales activées (également via calendrier .ics).',
      alertsDenied: 'Permission refusée. Utilisez le bouton « Alerte (.ics) ».',
      privacyTitle: 'Confidentialité & Cache Géo (6h)',
      privacyDesc: 'Conforme RGPD : astronomie 100% locale et coordonnées arrondies à ~1,1 km pour MET Norway (CC BY 4.0). Aucun traceur.',
      clearCacheBtn: 'Vider le cache météo',
      cacheCleared: 'Cache météo vidé',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'Votre offre MoonWalker',
      planFreeLabel: 'Offre Basique (Gratuit)',
      planAnnualLabel: 'MoonWalker Pro · Annuel',
      planLifetimeLabel: 'MoonWalker Pro · À vie',
      upgradeBtn: 'Débloquer Pro',
      manageSubBtn: 'Gérer l’abonnement',
      restoreBtn: 'Restaurer les achats',
      restoring: 'Vérification des achats…',
      dailyQuotasLabel: 'Essais quotidiens gratuits (réinitialisés chaque jour) :',
      nightVisionQuota: (remMin) => `Vision Nocturne OLED : ${remMin} min restantes aujourd’hui`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Boussole 3D en direct : session active (${Math.ceil(remSec / 60)} min)`
          : available
            ? 'Boussole 3D en direct : 1 essai disponible aujourd’hui'
            : 'Boussole 3D en direct : essai quotidien utilisé',
      compassTrialBtn: 'Essayer Boussole 3D (1/jour · 5 min)',
      compassTrialActive: (rem) => `Essai Boussole 3D actif · ${rem}`,
      compassTrialEnded: 'Essai quotidien de la Boussole 3D terminé. Illimité dans MoonWalker Pro.',
      compassUnlockProBtn: 'Boussole 3D illimitée (Pro)',
      nightVisionLimitReached: 'Limite de 15 min/jour de Vision Nocturne atteinte. Passez à Pro pour un usage illimité.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Planifiez vos sorties nocturnes sans limites',
      featureReasons: {
        night_vision: 'Vous avez atteint les 15 min/jour de Vision Nocturne OLED de l’offre Basique.',
        auto_dusk: 'L’activation automatique au crépuscule est une fonctionnalité Pro.',
        compass_3d: 'Votre essai quotidien de la Boussole 3D est terminé. Débloquez l’accès illimité.',
        planner: 'Le Planificateur de Parcours personnalisé (30 min à 8h) fait partie de Pro.',
        forecast_7d: 'Les prévisions complètes sur 7 jours (au-delà de 3 jours) nécessitent Pro.',
        calendar: 'Le Calendrier Mensuel complet fait partie de MoonWalker Pro.',
        favorites: 'Enregistrer et comparer plusieurs lieux en temps réel nécessite MoonWalker Pro.',
        alerts: 'Les alertes et rappels (.ics et notifications) font partie de Pro.',
        live_tracking: 'Le suivi continu En direct fait partie de MoonWalker Pro.',
        arc_72h: 'L’exploration de la trajectoire lunaire sur 5 jours nécessite Pro.',
        cloud_sync: 'La synchronisation cloud entre appareils fait partie de MoonWalker Pro.',
        general: 'Débloquez tous les outils avancés de planification et de guidage nocturne.',
      },
      benefits: [
        'Rouge OLED auto au crépuscule + torche par rotation du poignet',
        'Boussole 3D en direct + inclinomètre sans limite quotidienne',
        'Planificateur de Parcours sur mesure (30 min à 8 heures)',
        'Prévisions complètes 7 jours et Calendrier Mensuel interactif',
        'Lieux favoris illimités avec comparatif de note lunaire en direct',
        'Arc lunaire sur 5 jours, mode En direct et rappels (.ics / alertes)',
      ],
      annualTitle: 'Pro Annuel',
      annualSub: 'Facturé par an · Résiliable à tout moment',
      lifetimeTitle: 'Pro À vie',
      lifetimeSub: 'Paiement unique · À vous pour toujours',
      bestValueTag: 'Le plus choisi',
      continueBtn: (price) => `Débloquer pour ${price}`,
      processing: 'Connexion à la boutique…',
      legalNote: 'Paiement sécurisé par Google Play / App Store. Restauration possible sur tous vos appareils.',
      feedback: {
        purchaseSuccess: 'Bienvenue sur MoonWalker Pro ! Toutes les fonctions sont débloquées.',
        restoredSuccess: 'Achats restaurés ! MoonWalker Pro est actif.',
        nothingToRestore: 'Aucun achat Pro actif trouvé sur ce compte.',
        storeNotReady: 'Les offres de la boutique sont en cours de finalisation pour cette version.',
        webOnlyNotice: 'L’achat de MoonWalker Pro s’effectue depuis l’application Google Play ou App Store.',
        purchaseError: 'Impossible de finaliser l’achat. Réessayez plus tard.',
      },
      lockedPlannerHint: 'Choisissez votre durée exacte (30 min – 8h) avec MoonWalker Pro.',
      lockedForecastHint: 'Nuits 3 à 7 disponibles avec MoonWalker Pro',
      lockedCalendarHint: 'Planifiez n’importe quelle nuit du mois avec MoonWalker Pro.',
      lockedFavoritesHint: 'En Basique, enregistrez jusqu’à 2 lieux. Lieux illimités et comparatif avec Pro.',
    },
  },

  de: {
    nav: {
      home: 'Start',
      planner: 'Route',
      forecast: '7T / Monat',
      ephemerides: 'Events',
      favorites: 'Orte',
      settings: 'Optionen',
    },
    common: {
      today: 'Heute',
      now: 'Jetzt',
      live: 'Live',
      auto: 'Auto',
      retry: 'Erneut',
      active: 'Aktiv',
      loading: 'Suche…',
      noWindow: 'Kein Fenster',
      nightOf: 'Nacht vom',
      nightModeBtn: 'Nacht',
      redVisionBtn: 'Rotlicht',
      refreshWeather: 'Wetter aktualisieren',
      moonWord: 'Mond',
      phoneWord: 'Handy',
      altShort: 'Höhe',
      lightShort: 'Licht',
      cloudsShort: 'Wolken',
      rainShort: 'Regen',
      snowWord: 'Schnee',
      rainWord: 'Regen',
      fogWord: 'Nebel',
      sunWord: 'Sonne',
      tapOutsideToClose: 'Zum Schließen außerhalb tippen',
    },
    cardinals8: ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'],
    weekdaysShort: ['M', 'D', 'M', 'D', 'F', 'S', 'S'],
    phases: {
      'Luna Nueva': 'Neumond',
      'Creciente Iluminante': 'Zunehmende Sichel',
      'Cuarto Creciente': 'Erstes Viertel',
      'Gibosa Creciente': 'Zunehmender Mond',
      'Luna Llena': 'Vollmond',
      'Gibosa Menguante': 'Abnehmender Mond',
      'Cuarto Menguante': 'Letztes Viertel',
      Menguante: 'Abnehmende Sichel',
    },
    scoreLabels: {
      excellent: {
        label: 'EXZELLENTE NACHT',
        shortLabel: 'Exzellent',
        recommendation: 'Helles Mondlicht und klarer Himmel. Ideal zum Wandern fast ohne Stirnlampe.',
      },
      good: {
        label: 'GUTE NACHT',
        shortLabel: 'Gut',
        recommendation: 'Sehr gute Bedingungen. Stirnlampe für Waldabschnitte mitnehmen.',
      },
      acceptable: {
        label: 'AKZEPTABEL',
        shortLabel: 'Okay',
        recommendation: 'Schwaches Licht oder lockere Wolken; Stirnlampe empfohlen.',
      },
      poor: {
        label: 'SCHLECHTE NACHT',
        shortLabel: 'Schlecht',
        recommendation: 'Wenig Mondlicht. Mit starker Stirnlampe und bekannten Wegen planen.',
      },
      very_poor: {
        label: 'SEHR SCHLECHT',
        shortLabel: 'Sehr schlecht',
        recommendation: 'Dunkel, bedeckt oder Mond unter dem Horizont; Stirnlampe zwingend nötig.',
      },
    },
    trends: {
      rising: 'Steigend ↗',
      culminating: 'Höchststand ★',
      setting: 'Sinkend ↘',
    },
    vetos: {
      daylight_twilight: 'Tageslicht oder Dämmerung (Sonne über Dunkelheitsschwelle)',
      moon_below_horizon: 'Mond steht zu dieser Uhrzeit unter dem Horizont',
      light_precipitation: 'Moderat begrenzt (≤ 40–44) wegen leichtem Niederschlag',
      severe_precipitation_or_weather: 'Begrenzt (≤ 20) wegen aktivem Niederschlag oder Unwetter',
    },
    daytime: {
      twilightPill: 'DÄMMERUNG',
      daytimePill: 'TAGMOND',
      visibleUnit: 'sichtbar',
      belowHorizonLabel: 'Tagessichtbarkeit · 0%',
      belowHorizonTwilightLabel: 'Dämmerung · Unter Horizont',
      belowHorizonDesc: 'Der Mond steht zu dieser Uhrzeit unter dem Horizont.',
      highDayLabel: 'Hohe Tagessichtbarkeit',
      highTwilightLabel: 'Hohe Dämmerungssichtbarkeit',
      highDayDesc: 'Mond am Taghimmel mit bloßem Auge gut sichtbar (Nachtwander-Wertung: 0).',
      highTwilightDesc: 'Der Mond hebt sich klar am Dämmerungshimmel ab (Nachtwander-Wertung: 0).',
      modDayLabel: 'Mittlere Tagessichtbarkeit',
      modTwilightLabel: 'Dämmerungssichtbarkeit',
      modDayDesc: 'Bei klarem Himmel in Blickrichtung des Azimuts gut erkennbar.',
      modTwilightDesc: 'In der Dämmerung leicht entlang des Azimuts zu finden.',
      lowDayLabel: 'Geringe Tagessichtbarkeit',
      lowTwilightLabel: 'Geringe Dämmerungssichtbarkeit',
      lowDesc: 'Schwach sichtbar durch Sonnenlicht, Wolken oder geringe Höhe.',
      veryLowDayLabel: 'Sehr geringe Tagessichtbarkeit',
      veryLowTwilightLabel: 'Dämmerung · Kaum sichtbar',
      veryLowDesc: 'Tagsüber kaum erkennbar wegen Sonnenglanz, schmaler Sichel oder dichten Wolken.',
    },
    cache: {
      offlineLocal: 'Offline · Lokale Astronomie',
      offlineStale: (h) => `Offline · Cache (${h}h)`,
      updatedNow: 'Gerade aktualisiert',
      updatedMin: (m) => `Vor ${m} Min. aktualisiert`,
      updatedHours: (h) => `Vor ${h} Std. aktualisiert`,
    },
    optimalWindow: {
      title: 'Optimales Mondfenster™',
      routeTitle: (dur) => `Routenfenster (${dur})`,
      avgScore: (s) => `Ø Wertung ${s}/100`,
      alertBtn: 'Alarm',
      summaryZero: 'Heute Nacht kein nutzbares Mondlicht. Stirnlampe erforderlich.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Exzellentes ${dur}-Fenster (${range}): ${illum}% Mondlicht und nur ${clouds}% Wolken.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Gutes ${dur}-Fenster (${range}) mit ${illum}% Licht und ${clouds}% Wolken. Ersatz-Stirnlampe für Waldwege.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Bestes ${dur}-Fenster (${range}): moderates Licht (${illum}%) und ${clouds}% Wolken. Stirnlampe empfohlen.`,
      summaryPoor: (range, clouds, illum) =>
        `Eingeschränkte Sicht (${range}, ${clouds}% Wolken, ${illum}% Licht). Stirnlampe nötig.`,
    },
    home: {
      simulatorTitle: 'Simulator',
      windowStartBtn: 'Fensterstart',
      centerWindowBtn: 'Zentrieren',
      scrubLiveHint: 'Live · Grafik zum Erkunden ziehen',
      scrubExploreHint: 'Grafik ziehen oder Regler bewegen',
      moonAltitude: 'Mondhöhe',
      moonAzimuth: 'Mondazimut',
      phoneHeading: 'Handy-Kurs',
      visibility: 'Sichtweite',
      scoreBreakdown: 'Wertung',
      breakdownLine: (i, s, v, a) => `Licht ${i} · Himmel ${s} · Sicht ${v} · Höhe ${a}`,
      riseSet: 'Auf- / Untergang',
      darknessRange: (dusk, dawn) => `Dunkelheit ${dusk}–${dawn}`,
      operationalNight: 'Betriebsnacht',
      altAz: 'Höhe / Azimut',
      cloudsRain: 'Wolken / Regen',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Astronomische Schätzung',
      tempWind: 'Temp / Wind',
      sunAt: (alt) => `Sonne bei ${alt}`,
      compassCalibrating: 'Kompass wird kalibriert…',
      compassNeedsTap: 'Tippen Sie, um den Kompass im Browser zu aktivieren',
      compassBlockedFallback: 'Sensoren blockiert. Bewegungssensoren in den Website-Berechtigungen erlauben und neu laden.',
      compassFixedNorth: 'Nord-Kompass (synchronisiert sich automatisch auf Mobilgeräten).',
      compassRelativeHint: 'Relativer Sensor: Handy in einer 8 bewegen zum Kalibrieren.',
      compassActivateBtn: 'Kompass aktivieren',
      compassAlignedBelow: (alt) => `✓ Richtung ausgerichtet · Mond unter Horizont (${alt})`,
      compassExactLock: (alt) => `★ Exakte Position! Der Mond liegt direkt vor Ihnen (${alt})`,
      compassTiltUp: (deg) => `✓ Kurs passt · Handy ${deg}° nach oben neigen ↑`,
      compassTiltDown: (deg) => `✓ Kurs passt · Handy ${deg}° senken ↓`,
      compassAlignedSimple: (alt) => `✓ Kurs passt · Blick auf ${alt} anheben`,
      compassTurnRight: (deg) => `${deg}° nach rechts drehen ↻ Richtung Mond`,
      compassTurnLeft: (deg) => `${deg}° nach links drehen ↺ Richtung Mond`,
      nowBadge: 'JETZT',
    },
    onboarding: {
      subtitle: 'Erkenne in unter 3 Sekunden, ob sich eine Mondwanderung heute Nacht lohnt, und simuliere die exakte Mondbahn.',
      useGps: 'Meinen Standort nutzen (energiesparend)',
      locating: 'Standort wird ermittelt…',
      manualPick: 'Ort manuell wählen',
      gpsUnavailable: 'GPS nicht verfügbar. Bitte Ort manuell wählen.',
      gpsSkipped: 'Standort übersprungen. Wähle dein Wandergebiet:',
      searchPlaceholder: 'Berg, Ort oder Nationalpark suchen…',
      searching: 'Orte werden gesucht…',
      privacyNote: '100% Datenschutz: Astronomie läuft lokal; Wetterkoordinaten werden auf ~1,1 km gerundet. Kein Tracking.',
      nightTip: 'Nachttipp: Nutze oben „Rotlicht“, wenn du schon unterwegs bist.',
      myLocationName: 'Mein aktueller Standort',
    },
    planner: {
      title: 'Routenplaner',
      howLong: 'Wie lange möchtest du unterwegs sein?',
      appliedHint: (dur) => `Auf Startseite aktiv (${dur})`,
      pickHint: 'Regler bewegen oder Preset wählen, um die Dauer zu setzen',
      bestSlotFor: (dur) => `Bestes Fenster für ${dur}`,
      avgLight: (p) => `Ø Licht: ${p}%`,
      clouds: (p) => `Wolken: ${p}%`,
      minTemp: (v) => `Min: ${v}`,
      gustWind: (v) => `Wind: ${v}`,
      simulateBtn: 'Start simulieren',
      reminderBtn: 'Erinnerung (.ics)',
      highlightedArc: 'Gewähltes Zeitfenster auf der Mondbahn',
    },
    forecast: {
      title: 'Vorhersage & Kalender',
      subtitle: 'Tippe auf eine Nacht für die Stundensimulation',
      tab7d: 'Nächste 7 Tage',
      tabMonth: 'Monatskalender',
      bestNightWeek: 'Beste Nacht der Woche',
      tonight: 'Heute Nacht',
      calendarNote: 'Tippe auf einen Tag für die volle Simulation. 7 Tage nutzen Astronomie + MET Norway; spätere Tage reine Astronomie.',
    },
    favorites: {
      title: 'Meine Orte',
      subtitle: 'Sortiert nach bester Mond-Wertung heute Nacht',
      searchPlaceholder: 'Ort hinzufügen (z. B. Alpen, Schwarzwald…)',
      gpsLoading: 'Standort wird ermittelt…',
      gpsUnavailable: 'GPS in diesem Browser nicht verfügbar.',
      gpsDenied: 'GPS verweigert. Nutze die manuelle Suche.',
      myGpsLocation: 'Mein GPS-Standort',
      comparing: 'Vergleiche Mond- und Wetterbedingungen deiner Orte…',
      windowPrefix: 'Fenster:',
    },
    settings: {
      title: 'Einstellungen',
      subtitle: 'Sprache, Nachtsicht, Einheiten, Dämmerung & Datenschutz',
      languageTitle: 'Sprache / Language',
      nightVisionTitle: 'Nachtsicht-Schutz',
      redFilterLabel: 'OLED-Rotlichtfilter (blendfrei)',
      redFilterDesc: 'Reines Schwarz (#000) und tiefrotes Spektrum erhalten deine Dunkeladaptation.',
      autoDuskLabel: 'Bei Dämmerung automatisch aktivieren',
      autoDuskDesc: 'Aktiviert Rotlicht automatisch, wenn die Sonne unter -6° sinkt.',
      unitsTitle: 'Einheiten',
      temperature: 'Temperatur',
      wind: 'Wind',
      twilightTitle: 'Dunkelheitsschwelle',
      nauticalTitle: 'Nautisch (-12°)',
      nauticalDesc: 'Strikte Dunkelheit',
      civilTitle: 'Bürgerlich (-6°)',
      civilDesc: 'Ideal im Sommer',
      alertsTitle: 'Mondfenster-Alarme',
      alertsActive: 'Aktiv',
      alertsEnable: 'Aktivieren',
      alertsThreshold: '1h vorher warnen ab Wertung',
      alertsUnsupported: 'Web-Benachrichtigungen nicht verfügbar; nutze .ics-Termine auf Start.',
      alertsGranted: 'Lokale Alarme aktiv (auch via .ics-Kalender).',
      alertsDenied: 'Abgelehnt. Nutze stattdessen den „Alarm (.ics)“-Button.',
      privacyTitle: 'Datenschutz & Geo-Cache (6h)',
      privacyDesc: 'DSGVO-konform: Astronomie läuft 100% lokal; MET Norway (CC BY 4.0) erhält Koordinaten auf ~1,1 km gerundet. Kein Tracking.',
      clearCacheBtn: 'Wetter-Cache leeren',
      cacheCleared: 'Wetter-Cache geleert',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'Dein MoonWalker-Tarif',
      planFreeLabel: 'Basis-Tarif (Kostenlos)',
      planAnnualLabel: 'MoonWalker Pro · Jährlich',
      planLifetimeLabel: 'MoonWalker Pro · Lebenslang',
      upgradeBtn: 'Pro freischalten',
      manageSubBtn: 'Abo verwalten',
      restoreBtn: 'Käufe wiederherstellen',
      restoring: 'Käufe werden geprüft…',
      dailyQuotasLabel: 'Tägliche Gratis-Tests (täglich zurückgesetzt):',
      nightVisionQuota: (remMin) => `OLED-Nachtsicht: noch ${remMin} Min. heute`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Live-3D-Kompass: aktive Sitzung (${Math.ceil(remSec / 60)} Min.)`
          : available
            ? 'Live-3D-Kompass: 1 Gratis-Test heute verfügbar'
            : 'Live-3D-Kompass: Tagestest heute verbraucht',
      compassTrialBtn: '3D-Kompass testen (1×/Tag · 5 Min.)',
      compassTrialActive: (rem) => `3D-Kompass-Test aktiv · ${rem}`,
      compassTrialEnded: 'Täglicher 3D-Kompass-Test beendet. Unbegrenzt in MoonWalker Pro.',
      compassUnlockProBtn: 'Unbegrenzter 3D-Kompass (Pro)',
      nightVisionLimitReached: '15 Min./Tag Nachtsicht-Limit erreicht. Schalte Pro für unbegrenzte Nutzung frei.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Plane deine Mondnächte ohne Grenzen',
      featureReasons: {
        night_vision: 'Das tägliche 15-Minuten-Limit für OLED-Rotlicht im Basis-Tarif ist erreicht.',
        auto_dusk: 'Automatisches Rotlicht bei Dämmerung ist eine Pro-Funktion.',
        compass_3d: 'Dein täglicher 3D-Kompass-Test ist vorbei. Schalte unbegrenzte Führung frei.',
        planner: 'Der individuelle Routenplaner (30 Min. bis 8 Std.) ist Teil von Pro.',
        forecast_7d: 'Die komplette 7-Tage-Vorhersage (über 3 Tage hinaus) erfordert Pro.',
        calendar: 'Der vollständige Monatskalender ist eine Pro-Funktion.',
        favorites: 'Mehrere Orte speichern und vergleichen erfordert MoonWalker Pro.',
        alerts: 'Alarme und Erinnerungen (.ics & Benachrichtigungen) sind Teil von Pro.',
        live_tracking: 'Kontinuierliches Live-Tracking ist Teil von MoonWalker Pro.',
        arc_72h: 'Die 5-Tage-Mondbahn ist Teil von MoonWalker Pro.',
        cloud_sync: 'Cloud-Synchronisierung zwischen Geräten ist Teil von MoonWalker Pro.',
        general: 'Schalte alle Profi-Werkzeuge für Nachtwanderungen und 3D-Navigation frei.',
      },
      benefits: [
        'Auto-Rotlicht bei Dämmerung + Handgelenk-Taschenlampe',
        'Unbegrenzter Live-3D-Kompass + Neigungsmesser',
        'Individueller Routenplaner (30 Min. bis 8 Stunden)',
        'Komplette 7-Tage-Vorhersage & interaktiver Monatskalender',
        'Unbegrenzte Orte mit Live-Vergleich der Mond-Wertung',
        '5-Tage-Mondbahn, Live-Modus und Erinnerungen (.ics / Alarme)',
      ],
      annualTitle: 'Pro Jährlich',
      annualSub: 'Jährliche Abrechnung · Jederzeit kündbar',
      lifetimeTitle: 'Pro Lebenslang',
      lifetimeSub: 'Einmalzahlung · Für immer deins',
      bestValueTag: 'Beliebteste Wahl',
      continueBtn: (price) => `Freischalten für ${price}`,
      processing: 'Verbindung zum Store…',
      legalNote: 'Sichere Abrechnung über Google Play / App Store. Käufe jederzeit wiederherstellbar.',
      feedback: {
        purchaseSuccess: 'Willkommen bei MoonWalker Pro! Alle Funktionen sind freigeschaltet.',
        restoredSuccess: 'Käufe wiederhergestellt! MoonWalker Pro ist aktiv.',
        nothingToRestore: 'Keine aktiven Pro-Käufe für dieses Konto gefunden.',
        storeNotReady: 'Die Store-Produkte werden für diese Version noch freigeschaltet.',
        webOnlyNotice: 'MoonWalker Pro kann direkt in der Google Play / App Store App erworben werden.',
        purchaseError: 'Kauf konnte nicht abgeschlossen werden. Bitte später erneut versuchen.',
      },
      lockedPlannerHint: 'Wähle deine exakte Dauer (30 Min. – 8 Std.) mit MoonWalker Pro.',
      lockedForecastHint: 'Nächte 3 bis 7 verfügbar in MoonWalker Pro',
      lockedCalendarHint: 'Plane jede Nacht des Monats mit MoonWalker Pro.',
      lockedFavoritesHint: 'Im Basis-Tarif speicherst du bis zu 2 Orte. Unbegrenzte Orte & Vergleich mit Pro.',
    },
  },

  no: {
    nav: {
      home: 'Hjem',
      planner: 'Tur',
      forecast: '7d / Mnd',
      ephemerides: 'Himmel',
      favorites: 'Steder',
      settings: 'Valg',
    },
    common: {
      today: 'I dag',
      now: 'Nå',
      live: 'Direkte',
      auto: 'Auto',
      retry: 'Prøv igjen',
      active: 'Aktiv',
      loading: 'Søker…',
      noWindow: 'Ingen vindu',
      nightOf: 'Natt til',
      nightModeBtn: 'Natt',
      redVisionBtn: 'Rødt lys',
      refreshWeather: 'Oppdater værmelding',
      moonWord: 'Måne',
      phoneWord: 'Mobil',
      altShort: 'Høyde',
      lightShort: 'lys',
      cloudsShort: 'skyer',
      rainShort: 'regn',
      snowWord: 'Snø',
      rainWord: 'Regn',
      fogWord: 'Tåke',
      sunWord: 'Sol',
      tapOutsideToClose: 'Trykk utenfor for å lukke',
    },
    cardinals8: ['N', 'NØ', 'Ø', 'SØ', 'S', 'SV', 'V', 'NV'],
    weekdaysShort: ['M', 'T', 'O', 'T', 'F', 'L', 'S'],
    phases: {
      'Luna Nueva': 'Nymåne',
      'Creciente Iluminante': 'Voksende sigd',
      'Cuarto Creciente': 'Første kvarter',
      'Gibosa Creciente': 'Voksende måne',
      'Luna Llena': 'Fullmåne',
      'Gibosa Menguante': 'Avtakende måne',
      'Cuarto Menguante': 'Siste kvarter',
      Menguante: 'Avtakende sigd',
    },
    scoreLabels: {
      excellent: {
        label: 'UTMERKET NATT',
        shortLabel: 'Utmerket',
        recommendation: 'Sterkt månelys og klar himmel. Perfekt for fottur nesten uten hodelykt.',
      },
      good: {
        label: 'GOD NATT',
        shortLabel: 'God',
        recommendation: 'Svært gode forhold for kveldstur i månelys. Ta med hodelykt for skogspartier.',
      },
      acceptable: {
        label: 'OK NATT',
        shortLabel: 'OK',
        recommendation: 'Svakt lys eller spredte skyer; hodelykt anbefales.',
      },
      poor: {
        label: 'DÅRLIG NATT',
        shortLabel: 'Dårlig',
        recommendation: 'Lav månesikt. Planlegg med kraftig hodelykt og kjent sti.',
      },
      very_poor: {
        label: 'SVÆRT DÅRLIG',
        shortLabel: 'Svært dårlig',
        recommendation: 'Mørkt, overskyet eller måne under horisonten; hodelykt påkrevd.',
      },
    },
    trends: {
      rising: 'Stigende ↗',
      culminating: 'Høyest ★',
      setting: 'Synkende ↘',
    },
    vetos: {
      daylight_twilight: 'Dagslys eller skumring (Sol over mørketerskelen)',
      moon_below_horizon: 'Månen er under horisonten på dette tidspunktet',
      light_precipitation: 'Moderat begrensning (≤ 40–44) grunnet lett nedbør',
      severe_precipitation_or_weather: 'Begrenset (≤ 20) grunnet aktiv nedbør eller uvær',
    },
    daytime: {
      twilightPill: 'SKUMRING',
      daytimePill: 'DAGMÅNE',
      visibleUnit: 'synlig',
      belowHorizonLabel: 'Dagsynlighet · 0%',
      belowHorizonTwilightLabel: 'Skumring · Under horisont',
      belowHorizonDesc: 'Månen er under horisonten på dette tidspunktet.',
      highDayLabel: 'Høy dagsynlighet',
      highTwilightLabel: 'Høy skumringssynlighet',
      highDayDesc: 'Månen er tydelig synlig med det blotte øye på daghimmelen (Nattpoeng: 0).',
      highTwilightDesc: 'Månen trer klart frem på skumringshimmelen (Nattpoeng: 0).',
      modDayLabel: 'Moderat dagsynlighet',
      modTwilightLabel: 'Skumringssynlighet',
      modDayDesc: 'Synlig med det blotte øye når du ser mot dens asimut i klarvær.',
      modTwilightDesc: 'Lett å finne i skumringen ved å se mot asimuten.',
      lowDayLabel: 'Svak dagsynlighet',
      lowTwilightLabel: 'Lav skumringssynlighet',
      lowDesc: 'Svak måneskive på grunn av sollys, skydekke eller lav høyde.',
      veryLowDayLabel: 'Svært lav dagsynlighet',
      veryLowTwilightLabel: 'Skumring · Knapt synlig',
      veryLowDesc: 'Vanskelig å se om dagen grunnet solskinn, smal sigd eller tette skyer.',
    },
    cache: {
      offlineLocal: 'Frakoblet · Lokal astronomi',
      offlineStale: (h) => `Frakoblet · Lagret (${h}t)`,
      updatedNow: 'Oppdatert nå',
      updatedMin: (m) => `Oppdatert for ${m} min siden`,
      updatedHours: (h) => `Oppdatert for ${h}t siden`,
    },
    optimalWindow: {
      title: 'Optimalt Månevindu™',
      routeTitle: (dur) => `Turvindu (${dur})`,
      avgScore: (s) => `Snittpoeng ${s}/100`,
      alertBtn: 'Varsel',
      summaryZero: 'Ingen nyttig månelys i natt. Hodelykt er nødvendig.',
      summaryExcellent: (dur, range, illum, clouds) =>
        `Utmerket ${dur}-vindu (${range}): ${illum}% månelys og bare ${clouds}% skyer.`,
      summaryGood: (dur, range, illum, clouds) =>
        `Godt ${dur}-vindu (${range}) med ${illum}% lys og ${clouds}% skyer. Ta med hodelykt for skog.`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `Beste ${dur}-vindu (${range}): moderat lys (${illum}%) og ${clouds}% skyer. Hodelykt anbefales.`,
      summaryPoor: (range, clouds, illum) =>
        `Begrensede forhold (${range}, ${clouds}% skyer, ${illum}% lys). Hodelykt nødvendig.`,
    },
    home: {
      simulatorTitle: 'Simulator',
      windowStartBtn: 'Start Vindu',
      centerWindowBtn: 'Sentrer',
      scrubLiveHint: 'Direkte · Dra grafen for å utforske',
      scrubExploreHint: 'Dra grafen eller bruk glidebryteren',
      moonAltitude: 'Månehøyde',
      moonAzimuth: 'Måneasimut',
      phoneHeading: 'Mobilretning',
      visibility: 'Sikt',
      scoreBreakdown: 'Poeng',
      breakdownLine: (i, s, v, a) => `Lys ${i} · Himmel ${s} · Sikt ${v} · Høyde ${a}`,
      riseSet: 'Opp- / Nedgang',
      darknessRange: (dusk, dawn) => `Mørke ${dusk}–${dawn}`,
      operationalNight: 'Nattperiode',
      altAz: 'Høyde / Asimut',
      cloudsRain: 'Skyer / Regn',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: 'Astronomisk estimat',
      tempWind: 'Temp / Vind',
      sunAt: (alt) => `Sol ved ${alt}`,
      compassCalibrating: 'Kalibrerer kompass…',
      compassNeedsTap: 'Trykk for å aktivere kompasset i nettleseren',
      compassBlockedFallback: 'Sensorer blokkert. Tillat bevegelsessensorer i nettleserinnstillingene.',
      compassFixedNorth: 'Nord-kompass (synkroniseres automatisk på mobil med magnetometer).',
      compassRelativeHint: 'Relativ sensor: beveg mobilen i et 8-tall for å kalibrere Nord.',
      compassActivateBtn: 'Aktiver kompass',
      compassAlignedBelow: (alt) => `✓ Retning justert · Månen under horisonten (${alt})`,
      compassExactLock: (alt) => `★ Eksakt treff! Månen er rett foran mobilen (${alt})`,
      compassTiltUp: (deg) => `✓ Retning klar · Vipp mobilen ${deg}° oppover ↑`,
      compassTiltDown: (deg) => `✓ Retning klar · Senk mobilen ${deg}° nedover ↓`,
      compassAlignedSimple: (alt) => `✓ Retning klar · Se opp ved ${alt}`,
      compassTurnRight: (deg) => `Snu ${deg}° til høyre ↻ mot Månen`,
      compassTurnLeft: (deg) => `Snu ${deg}° til venstre ↺ mot Månen`,
      nowBadge: 'NÅ',
    },
    onboarding: {
      subtitle: 'Se på under 3 sekunder om natten egner seg for måneskinnstur og simuler månens eksakte bane.',
      useGps: 'Bruk min posisjon (strømsparende)',
      locating: 'Finner posisjon…',
      manualPick: 'Velg sted manuelt',
      gpsUnavailable: 'GPS utilgjengelig. Velg sted manuelt.',
      gpsSkipped: 'Posisjon hoppet over. Velg turområde:',
      searchPlaceholder: 'Søk fjell, sted eller nasjonalpark…',
      searching: 'Søker steder…',
      privacyNote: '100% personvern: astronomi kjører lokalt og værkoordinater avrundes til ~1,1 km. Ingen sporing.',
      nightTip: 'Natttips: trykk Rødt lys øverst hvis du allerede er ute på tur.',
      myLocationName: 'Min posisjon',
    },
    planner: {
      title: 'Turplanlegger',
      howLong: 'Hvor lenge vil du gå?',
      appliedHint: (dur) => `Aktiv på Hjem (${dur})`,
      pickHint: 'Flytt bryteren eller velg varighet for Hjem',
      bestSlotFor: (dur) => `Beste tidsrom for ${dur}`,
      avgLight: (p) => `Snittlys: ${p}%`,
      clouds: (p) => `Skyer: ${p}%`,
      minTemp: (v) => `Min: ${v}`,
      gustWind: (v) => `Vind: ${v}`,
      simulateBtn: 'Simuler avgang',
      reminderBtn: 'Påminnelse (.ics)',
      highlightedArc: 'Valgt tidsrom markert på månebanen',
    },
    forecast: {
      title: 'Varsel & Kalender',
      subtitle: 'Trykk på en natt for timesimulering',
      tab7d: 'Neste 7 dager',
      tabMonth: 'Månedskalender',
      bestNightWeek: 'Ukens beste natt',
      tonight: 'I natt',
      calendarNote: 'Trykk på en dag for full simulering. 7 dager kombinerer astronomi + MET Norway; senere dager bruker ren astronomi.',
    },
    favorites: {
      title: 'Mine Steder',
      subtitle: 'Rangert etter beste månepoeng i natt',
      searchPlaceholder: 'Legg til sted (f.eks. Jotunheimen, Lofoten…)',
      gpsLoading: 'Henter posisjon…',
      gpsUnavailable: 'GPS er ikke tilgjengelig i denne nettleseren.',
      gpsDenied: 'GPS avslått. Bruk manuelt søk.',
      myGpsLocation: 'Min GPS-posisjon',
      comparing: 'Sammenligner måne- og værforhold…',
      windowPrefix: 'Vindu:',
    },
    settings: {
      title: 'Innstillinger',
      subtitle: 'Språk, nattsyn, enheter, skumring og personvern',
      languageTitle: 'Språk / Language',
      nightVisionTitle: 'Nattsyn-beskyttelse',
      redFilterLabel: 'OLED Rødt blendefritt filter',
      redFilterDesc: 'Ren svart (#000) bakgrunn og dyprødt spekter bevarer mørkesynet på tur.',
      autoDuskLabel: 'Aktiver automatisk ved skumring',
      autoDuskDesc: 'Slår på rødt filter automatisk når solen går under -6°.',
      unitsTitle: 'Enheter',
      temperature: 'Temperatur',
      wind: 'Vind',
      twilightTitle: 'Mørketerskel',
      nauticalTitle: 'Nautisk (-12°)',
      nauticalDesc: 'Ekte nattemørke',
      civilTitle: 'Borgerlig (-6°)',
      civilDesc: 'Ideelt om sommeren',
      alertsTitle: 'Månevindu-varsler',
      alertsActive: 'Aktive',
      alertsEnable: 'Aktiver',
      alertsThreshold: 'Varsle 1t før ved poeng over',
      alertsUnsupported: 'Nettvarsler støttes ikke; bruk .ics-påminnelser fra Hjem.',
      alertsGranted: 'Lokale varsler aktivert (også via .ics-kalender).',
      alertsDenied: 'Tillatelse avslått. Bruk «Varsel (.ics)» som alternativ.',
      privacyTitle: 'Personvern & Geo-buffer (6t)',
      privacyDesc: 'GDPR-sikker: astronomi kjører lokalt; MET Norway (CC BY 4.0) mottar koordinater avrundet til ~1,1 km. Ingen sporing.',
      clearCacheBtn: 'Tøm værbuffer',
      cacheCleared: 'Værbuffer tømt',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: 'Din MoonWalker-plan',
      planFreeLabel: 'Basis (Gratis)',
      planAnnualLabel: 'MoonWalker Pro · Årlig',
      planLifetimeLabel: 'MoonWalker Pro · Livstid',
      upgradeBtn: 'Lås opp Pro',
      manageSubBtn: 'Administrer abonnement',
      restoreBtn: 'Gjenopprett kjøp',
      restoring: 'Sjekker kjøp…',
      dailyQuotasLabel: 'Daglige gratisprøver (nullstilles hver dag):',
      nightVisionQuota: (remMin) => `OLED Nattsyn: ${remMin} min igjen i dag`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `Live 3D-kompass: aktiv økt (${Math.ceil(remSec / 60)} min)`
          : available
            ? 'Live 3D-kompass: 1 gratis prøve tilgjengelig i dag'
            : 'Live 3D-kompass: daglig prøve brukt i dag',
      compassTrialBtn: 'Prøv 3D-kompass (1/dag · 5 min)',
      compassTrialActive: (rem) => `3D-kompass prøve aktiv · ${rem}`,
      compassTrialEnded: 'Daglig 3D-kompass-prøve brukt opp. Ubegrenset i MoonWalker Pro.',
      compassUnlockProBtn: 'Ubegrenset 3D-kompass (Pro)',
      nightVisionLimitReached: '15 min/dag grense for nattsyn nådd. Lås opp Pro for ubegrenset bruk.',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: 'Planlegg friluftsliv under månen uten grenser',
      featureReasons: {
        night_vision: 'Du har nådd grensen på 15 min/dag for OLED rødt lys i Basis-planen.',
        auto_dusk: 'Automatisk rødt lys ved skumring er en Pro-funksjon.',
        compass_3d: 'Din daglige 3D-kompass-prøve er over. Lås opp ubegrenset veiledning.',
        planner: 'Tilpasset turplanlegger (30 min – 8t) er en del av MoonWalker Pro.',
        forecast_7d: 'Full 7-dagers prognose (utover 3 dager) er en Pro-funksjon.',
        calendar: 'Komplett månedskalender er en Pro-funksjon.',
        favorites: 'Lagre og sammenligne flere steder krever MoonWalker Pro.',
        alerts: 'Varsler og .ics-påminnelser er en del av MoonWalker Pro.',
        live_tracking: 'Kontinuerlig Direkte-sporing er en del av MoonWalker Pro.',
        arc_72h: '5-dagers månebue er en del av MoonWalker Pro.',
        cloud_sync: 'Skysynkronisering mellom enheter er en del av MoonWalker Pro.',
        general: 'Lås opp alle avanserte verktøy for nattvandring og 3D-navigasjon.',
      },
      benefits: [
        'Automatisk rødt nattsyn ved skumring + håndleddslykt',
        'Ubegrenset live 3D-kompass + helningsmåler',
        'Tilpasset turplanlegger (30 min til 8 timer)',
        'Full 7-dagers prognose og interaktiv månedskalender',
        'Ubegrensede steder med sanntids sammenligning',
        '72t månebue, Direkte-modus og .ics / varsler',
      ],
      annualTitle: 'Pro Årlig',
      annualSub: 'Årlig fakturering · Avslutt når som helst',
      lifetimeTitle: 'Pro Livstid',
      lifetimeSub: 'Engangsbetaling · Din for alltid',
      bestValueTag: 'Mest populær',
      continueBtn: (price) => `Lås opp for ${price}`,
      processing: 'Kobler til butikk…',
      legalNote: 'Sikker betaling via Google Play / App Store. Gjenopprett kjøp når som helst.',
      feedback: {
        purchaseSuccess: 'Velkommen til MoonWalker Pro! Alle funksjoner er nå låst opp.',
        restoredSuccess: 'Kjøp gjenopprettet! MoonWalker Pro er aktiv.',
        nothingToRestore: 'Ingen aktive Pro-kjøp funnet på denne kontoen.',
        storeNotReady: 'Butikkproduktene klargjøres for denne versjonen.',
        webOnlyNotice: 'MoonWalker Pro kjøpes i Google Play- eller App Store-appen.',
        purchaseError: 'Kunne ikke fullføre kjøpet. Prøv igjen senere.',
      },
      lockedPlannerHint: 'Velg nøyaktig turvarighet (30 min – 8t) med MoonWalker Pro.',
      lockedForecastHint: 'Netter 3 til 7 tilgjengelig i MoonWalker Pro',
      lockedCalendarHint: 'Planlegg hvilken som helst natt i måneden med MoonWalker Pro.',
      lockedFavoritesHint: 'I Basis kan du lagre opptil 2 steder. Ubegrenset antall steder og sammenligning med Pro.',
    },
  },

  zh: {
    nav: {
      home: '首页',
      planner: '路线',
      forecast: '7日/月历',
      ephemerides: '天象',
      favorites: '地点',
      settings: '设置',
    },
    common: {
      today: '今天',
      now: '现在',
      live: '实时',
      auto: '自动',
      retry: '重试',
      active: '当前',
      loading: '搜索中…',
      noWindow: '无适宜时段',
      nightOf: '夜晚',
      nightModeBtn: '夜视',
      redVisionBtn: '红光夜视',
      refreshWeather: '刷新天气预报',
      moonWord: '月球',
      phoneWord: '手机',
      altShort: '仰角',
      lightShort: '亮度',
      cloudsShort: '云量',
      rainShort: '降雨',
      snowWord: '降雪',
      rainWord: '降雨',
      fogWord: '大雾',
      sunWord: '太阳',
      tapOutsideToClose: '点击空白处关闭',
    },
    cardinals8: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'],
    weekdaysShort: ['一', '二', '三', '四', '五', '六', '日'],
    phases: {
      'Luna Nueva': '新月',
      'Creciente Iluminante': '蛾眉月',
      'Cuarto Creciente': '上弦月',
      'Gibosa Creciente': '盈凸月',
      'Luna Llena': '满月',
      'Gibosa Menguante': '亏凸月',
      'Cuarto Menguante': '下弦月',
      Menguante: '残月',
    },
    scoreLabels: {
      excellent: {
        label: '极佳月夜',
        shortLabel: '极佳',
        recommendation: '月光充沛且天空晴朗，几乎无需头灯即可舒适夜行。',
      },
      good: {
        label: '良好月夜',
        shortLabel: '良好',
        recommendation: '非常适合赏月徒步，林区路段建议携带备用头灯。',
      },
      acceptable: {
        label: '一般月夜',
        shortLabel: '一般',
        recommendation: '月光偏暗或有零星云层，建议佩戴头灯。',
      },
      poor: {
        label: '较差月夜',
        shortLabel: '较差',
        recommendation: '月光能见度低，请准备强光头灯并选择熟悉路线。',
      },
      very_poor: {
        label: '极差',
        shortLabel: '极差',
        recommendation: '无月、阴天或恶劣天气，必须使用头灯。',
      },
    },
    trends: {
      rising: '升起 ↗',
      culminating: '中天 ★',
      setting: '落下 ↘',
    },
    vetos: {
      daylight_twilight: '白天或暮光时段（太阳高于暗夜阈值）',
      moon_below_horizon: '此时月亮位于地平线以下',
      light_precipitation: '因微弱降水触发温和上限（≤ 40–44）',
      severe_precipitation_or_weather: '因强降水或恶劣天气触发上限（≤ 20）',
    },
    daytime: {
      twilightPill: '暮光',
      daytimePill: '白昼可见度',
      visibleUnit: '可见',
      belowHorizonLabel: '白昼可见度 · 0%',
      belowHorizonTwilightLabel: '暮光 · 地平线以下',
      belowHorizonDesc: '此时月亮位于地平线以下。',
      highDayLabel: '白昼高可见度',
      highTwilightLabel: '暮光高可见度',
      highDayDesc: '在晴朗白昼天空中肉眼清晰可见（夜行评分：0）。',
      highTwilightDesc: '月亮在黄昏或黎明天空中清晰可见（夜行评分：0）。',
      modDayLabel: '白昼中等可见度',
      modTwilightLabel: '暮光可见',
      modDayDesc: '晴空下朝月亮方位望去可肉眼辨认。',
      modTwilightDesc: '在暮色中沿方位角容易找到月亮。',
      lowDayLabel: '白昼微弱可见',
      lowTwilightLabel: '暮光低可见度',
      lowDesc: '受阳光、云层或低仰角影响，月面较淡。',
      veryLowDayLabel: '白昼极低可见度',
      veryLowTwilightLabel: '暮光 · 极难辨认',
      veryLowDesc: '受强阳光、细月牙或厚云影响，白天难以察觉。',
    },
    cache: {
      offlineLocal: '离线 · 本地天文计算',
      offlineStale: (h) => `离线 · 缓存（${h}小时前）`,
      updatedNow: '刚刚更新',
      updatedMin: (m) => `${m}分钟前更新`,
      updatedHours: (h) => `${h}小时前更新`,
    },
    optimalWindow: {
      title: '最佳赏月时段™',
      routeTitle: (dur) => `路线时段（${dur}）`,
      avgScore: (s) => `均分 ${s}/100`,
      alertBtn: '提醒',
      summaryZero: '今晚无有效月光（月落或过暗），必须携带头灯。',
      summaryExcellent: (dur, range, illum, clouds) =>
        `极佳 ${dur} 时段（${range}）：月光亮度 ${illum}%，云量仅 ${clouds}%，极适合夜行赏月。`,
      summaryGood: (dur, range, illum, clouds) =>
        `良好 ${dur} 时段（${range}）：亮度 ${illum}%，云量 ${clouds}%，林间建议备好头灯。`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `当前最佳 ${dur} 时段（${range}）：中等亮度（${illum}%），云量 ${clouds}%，建议携带头灯。`,
      summaryPoor: (range, clouds, illum) =>
        `${range} 条件受限（云量 ${clouds}%，亮度 ${illum}%），需强光头灯并走熟悉步道。`,
    },
    home: {
      simulatorTitle: '模拟器',
      windowStartBtn: '最佳起点',
      centerWindowBtn: '居中窗口',
      scrubLiveHint: '实时 · 拖动图表探索时段',
      scrubExploreHint: '拖动图表或滑动时间轴',
      moonAltitude: '月球仰角',
      moonAzimuth: '月球方位',
      phoneHeading: '手机朝向',
      visibility: '能见度',
      scoreBreakdown: '分项',
      breakdownLine: (i, s, v, a) => `光 ${i} · 晴 ${s} · 视 ${v} · 高 ${a}`,
      riseSet: '升起 / 落下',
      darknessRange: (dusk, dawn) => `暗夜 ${dusk}–${dawn}`,
      operationalNight: '夜间周期',
      altAz: '仰角 / 方位',
      cloudsRain: '云量 / 降水',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: '纯天文估算',
      tempWind: '气温 / 风速',
      sunAt: (alt) => `太阳仰角 ${alt}`,
      compassCalibrating: '正在校准指南针…',
      compassNeedsTap: '请点击以授权开启指南针传感器',
      compassBlockedFallback: '浏览器阻止了运动传感器权限，请在设置中允许后刷新。',
      compassFixedNorth: '正北指南针（带磁力计的手机可实时同步）。',
      compassRelativeHint: '相对传感器：在空中画“∞”字校准正北。',
      compassActivateBtn: '开启指南针',
      compassAlignedBelow: (alt) => `✓ 方位已对准 · 月亮在地平线以下（${alt}）`,
      compassExactLock: (alt) => `★ 精准锁定！月亮就在手机正前方（${alt}）`,
      compassTiltUp: (deg) => `✓ 方位已对准 · 请向上抬起手机 ${deg}° ↑`,
      compassTiltDown: (deg) => `✓ 方位已对准 · 请向下压低手机 ${deg}° ↓`,
      compassAlignedSimple: (alt) => `✓ 方位已对准 · 抬头望向 ${alt}`,
      compassTurnRight: (deg) => `向右转 ${deg}° ↻ 对准月亮`,
      compassTurnLeft: (deg) => `向左转 ${deg}° ↺ 对准月亮`,
      nowBadge: '现在',
    },
    onboarding: {
      subtitle: '3秒内判断今晚是否适合月下徒步与赏月，逐小时模拟真实月球轨迹与天气。',
      useGps: '使用当前位置（低功耗）',
      locating: '正在定位…',
      manualPick: '手动选择地点',
      gpsUnavailable: '当前环境不支持 GPS，请手动选择地点。',
      gpsSkipped: '已跳过定位，请选择徒步区域：',
      searchPlaceholder: '搜索山峰、城市或国家公园…',
      searching: '正在搜索…',
      privacyNote: '100% 隐私保护：天文在本地计算，天气坐标四舍五入至 ~1.1 公里，零追踪。',
      nightTip: '夜行提示：若已在户外，请点击顶部“夜视”保护暗视觉。',
      myLocationName: '我的当前位置',
    },
    planner: {
      title: '路线规划器',
      howLong: '计划徒步多长时间？',
      appliedHint: (dur) => `已同步至首页（${dur}）`,
      pickHint: '滑动或点选时长以同步到首页',
      bestSlotFor: (dur) => `${dur} 最佳出发时段`,
      avgLight: (p) => `平均亮度：${p}%`,
      clouds: (p) => `云量：${p}%`,
      minTemp: (v) => `最低温：${v}`,
      gustWind: (v) => `风速：${v}`,
      simulateBtn: '在首页模拟出发',
      reminderBtn: '日历提醒 (.ics)',
      highlightedArc: '月球轨迹上的已选时段',
    },
    forecast: {
      title: '预报与月历',
      subtitle: '点击任意夜晚查看逐小时模拟',
      tab7d: '未来7天',
      tabMonth: '月相日历',
      bestNightWeek: '本周最佳月夜',
      tonight: '今晚',
      calendarNote: '点击任意日期查看完整模拟。未来7天融合天文与 MET Norway 天气，更远日期采用纯天文计算。',
    },
    favorites: {
      title: '我的地点',
      subtitle: '按今晚月光评分从高到低排序',
      searchPlaceholder: '添加地点（如黄山、泰山、富士山…）',
      gpsLoading: '正在获取 GPS 位置…',
      gpsUnavailable: '当前浏览器不支持 GPS。',
      gpsDenied: '定位权限被拒绝，请使用手动搜索。',
      myGpsLocation: '我的 GPS 位置',
      comparing: '正在对比各地点的月光与云量条件…',
      windowPrefix: '时段：',
    },
    settings: {
      title: '设置',
      subtitle: '语言、夜视模式、单位、暮光阈值与隐私',
      languageTitle: '语言 / Language',
      nightVisionTitle: '夜视保护',
      redFilterLabel: 'OLED 纯黑防眩红光滤镜',
      redFilterDesc: '纯黑背景（#000）与深红光谱，户外夜行不破坏人眼暗适应。',
      autoDuskLabel: '黄昏自动开启红光模式',
      autoDuskDesc: '太阳降至 -6° 以下时自动开启红光夜视。',
      unitsTitle: '单位',
      temperature: '温度',
      wind: '风速',
      twilightTitle: '暗夜太阳阈值',
      nauticalTitle: '航海暮光 (-12°)',
      nauticalDesc: '严格全黑夜晚',
      civilTitle: '民用暮光 (-6°)',
      civilDesc: '适合夏季夜行',
      alertsTitle: '最佳时段提醒',
      alertsActive: '已开启',
      alertsEnable: '开启',
      alertsThreshold: '评分高于以下数值时提前1小时提醒',
      alertsUnsupported: '当前不支持网页通知，可在首页导出 .ics 日历提醒。',
      alertsGranted: '本地提醒已开启（同时支持 .ics 日历）。',
      alertsDenied: '通知权限被拒绝，可使用“提醒 (.ics)”替代。',
      privacyTitle: '隐私与 6 小时地理缓存',
      privacyDesc: '符合 GDPR：天文 100% 本地运行；向 MET Norway (CC BY 4.0) 请求天气时坐标仅保留 2 位小数（~1.1 km），无追踪。',
      clearCacheBtn: '清除天气缓存',
      cacheCleared: '缓存已清除',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: '当前套餐',
      planFreeLabel: '基础版（免费）',
      planAnnualLabel: 'MoonWalker Pro · 年费版',
      planLifetimeLabel: 'MoonWalker Pro · 终身买断',
      upgradeBtn: '解锁 Pro',
      manageSubBtn: '管理订阅',
      restoreBtn: '恢复购买',
      restoring: '正在检查购买记录…',
      dailyQuotasLabel: '每日免费试用额度（每日重置）：',
      nightVisionQuota: (remMin) => `OLED 红光夜视：今日剩余 ${remMin} 分钟`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `实时 3D 指南针：试用中（剩余 ${Math.ceil(remSec / 60)} 分钟）`
          : available
            ? '实时 3D 指南针：今日有 1 次免费试用'
            : '实时 3D 指南针：今日试用已用完',
      compassTrialBtn: '试用 3D 指南针（1次/天 · 5分钟）',
      compassTrialActive: (rem) => `3D 指南针试用中 · ${rem}`,
      compassTrialEnded: '今日 3D 指南针试用已结束，升级 Pro 无限畅用。',
      compassUnlockProBtn: '无限 3D 指南针 (Pro)',
      nightVisionLimitReached: '今日 15 分钟夜视额度已用完，解锁 Pro 即可无限使用。',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: '无限制规划你的每一次月下徒步与赏月',
      featureReasons: {
        night_vision: '基础版每日 15 分钟 OLED 红光夜视额度已用完。',
        auto_dusk: '黄昏自动开启红光夜视属于 Pro 功能。',
        compass_3d: '今日 3D 指南针 + 仰角仪试用已结束，升级 Pro 解锁无限引导。',
        planner: '自定义时长路线规划（30分钟至8小时）属于 MoonWalker Pro。',
        forecast_7d: '完整 7 天天气月光预报（超出 3 天）属于 Pro 功能。',
        calendar: '完整月相日历属于 MoonWalker Pro。',
        favorites: '保存并实时对比多个地点属于 MoonWalker Pro。',
        alerts: '最佳时段提醒（.ics 与通知）属于 MoonWalker Pro。',
        live_tracking: '实时连续追踪模式属于 MoonWalker Pro。',
        arc_72h: '5 天可滑动月球轨迹属于 MoonWalker Pro。',
        cloud_sync: '跨设备云端同步属于 MoonWalker Pro。',
        general: '解锁全部专业夜行规划与 3D 天空导航功能。',
      },
      benefits: [
        '黄昏自动开启 OLED 红光夜视 + 甩腕快捷手电',
        '无限次实时 3D 指南针 + 仰角锁定引导',
        '自定义路线规划器（30 分钟至 8 小时）',
        '完整 7 天预报与交互式月相日历',
        '无限地点收藏与实时月光评分对比',
        '5 天轨迹、实时模式与 .ics 日历提醒',
      ],
      annualTitle: 'Pro 年度订阅',
      annualSub: '按年计费 · 随时取消',
      lifetimeTitle: 'Pro 终身买断',
      lifetimeSub: '一次付费 · 永久拥有',
      bestValueTag: '最受欢迎',
      continueBtn: (price) => `${price} 立即解锁`,
      processing: '正在连接应用商店…',
      legalNote: '由 Google Play / App Store 提供安全支付，同一账号可随时恢复购买。',
      feedback: {
        purchaseSuccess: '欢迎加入 MoonWalker Pro！全部功能已解锁。',
        restoredSuccess: '购买已恢复，MoonWalker Pro 已激活。',
        nothingToRestore: '未在此账号下找到有效的 Pro 购买记录。',
        storeNotReady: '商店商品正在为此版本配置中。',
        webOnlyNotice: '请在 Google Play 或 App Store 安装的应用内购买 MoonWalker Pro。',
        purchaseError: '未能完成购买，请稍后重试。',
      },
      lockedPlannerHint: '使用 MoonWalker Pro 按 30 分钟–8 小时定制最佳出发时段。',
      lockedForecastHint: '第 3–7 晚预报在 MoonWalker Pro 中可用',
      lockedCalendarHint: '使用 MoonWalker Pro 规划整月任意夜晚。',
      lockedFavoritesHint: '基础版可保存最多 2 个地点；升级 Pro 解锁无限地点与实时对比。',
    },
  },

  ja: {
    nav: {
      home: 'ホーム',
      planner: 'ルート',
      forecast: '7日/月暦',
      ephemerides: '天象',
      favorites: '場所',
      settings: '設定',
    },
    common: {
      today: '今日',
      now: '現在',
      live: 'ライブ',
      auto: '自動',
      retry: '再試行',
      active: '選択中',
      loading: '検索中…',
      noWindow: '最適枠なし',
      nightOf: '夜：',
      nightModeBtn: 'ナイト',
      redVisionBtn: '赤色視覚',
      refreshWeather: '天気予報を更新',
      moonWord: '月',
      phoneWord: '端末',
      altShort: '高度',
      lightShort: '月明かり',
      cloudsShort: '雲量',
      rainShort: '雨',
      snowWord: '雪',
      rainWord: '雨',
      fogWord: '霧',
      sunWord: '太陽',
      tapOutsideToClose: '外側をタップして閉じる',
    },
    cardinals8: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'],
    weekdaysShort: ['月', '火', '水', '木', '金', '土', '日'],
    phases: {
      'Luna Nueva': '新月',
      'Creciente Iluminante': '三日月',
      'Cuarto Creciente': '上弦の月',
      'Gibosa Creciente': '十三夜月',
      'Luna Llena': '満月',
      'Gibosa Menguante': '寝待月',
      'Cuarto Menguante': '下弦の月',
      Menguante: '有明の月',
    },
    scoreLabels: {
      excellent: {
        label: '最高の月夜',
        shortLabel: '最高',
        recommendation: '豊かな月明かりと快晴。ヘッドライト最小限で心地よく歩けます。',
      },
      good: {
        label: '良好な月夜',
        shortLabel: '良好',
        recommendation: '月見ハイクに好条件。樹林帯用に予備ヘッドライトを持参しましょう。',
      },
      acceptable: {
        label: 'まずまず',
        shortLabel: '普通',
        recommendation: '月明かりが弱め、または雲あり。ヘッドライトの使用を推奨します。',
      },
      poor: {
        label: '条件厳しめ',
        shortLabel: '不良',
        recommendation: '月の視認性が低いです。明るいライトと慣れたルートで行動を。',
      },
      very_poor: {
        label: '非常に悪い',
        shortLabel: '極悪',
        recommendation: '暗夜・厚い雲・月の出前、または悪天候。ヘッドライト必須です。',
      },
    },
    trends: {
      rising: '上昇中 ↗',
      culminating: '南中 ★',
      setting: '下降中 ↘',
    },
    vetos: {
      daylight_twilight: '日中または薄明（太陽が暗夜基準より上）',
      moon_below_horizon: 'この時刻、月は地平線の下にあります',
      light_precipitation: '弱い降水のためスコアを緩やかに制限（≤ 40–44）',
      severe_precipitation_or_weather: '強い雨や悪天候のためスコア上限（≤ 20）',
    },
    daytime: {
      twilightPill: '薄明',
      daytimePill: '昼の月',
      visibleUnit: '視認率',
      belowHorizonLabel: '日中視認率 · 0%',
      belowHorizonTwilightLabel: '薄明 · 地平線下',
      belowHorizonDesc: 'この時刻、月は地平線の下にあります。',
      highDayLabel: '日中の視認性・高',
      highTwilightLabel: '薄明の視認性・高',
      highDayDesc: '晴れた昼空でも肉眼ではっきり見えます（夜間ハイクスコア：0）。',
      highTwilightDesc: '夕暮れ・明け方の空に月がくっきり見えます（夜間スコア：0）。',
      modDayLabel: '日中の視認性・中',
      modTwilightLabel: '薄明で見やすい',
      modDayDesc: '晴天なら月の方角を見上げると肉眼で確認できます。',
      modTwilightDesc: '薄明の空で月の方角を見れば見つけやすいです。',
      lowDayLabel: '日中の視認性・低',
      lowTwilightLabel: '薄明の視認性・低',
      lowDesc: '日差し・雲・低高度のため、月の輪郭は淡く見えます。',
      veryLowDayLabel: '日中の視認性・極低',
      veryLowTwilightLabel: '薄明 · ほぼ見えず',
      veryLowDesc: '強い太陽光、細い月齢、厚い雲のため視認が困難です。',
    },
    cache: {
      offlineLocal: 'オフライン · ローカル天文計算',
      offlineStale: (h) => `オフライン · キャッシュ（${h}時間前）`,
      updatedNow: 'たった今更新',
      updatedMin: (m) => `${m}分前に更新`,
      updatedHours: (h) => `${h}時間前に更新`,
    },
    optimalWindow: {
      title: '最適月見ウィンドウ™',
      routeTitle: (dur) => `ルート最適枠（${dur}）`,
      avgScore: (s) => `平均 ${s}/100`,
      alertBtn: '通知',
      summaryZero: '今夜は実用的な月明かりがありません。ヘッドライト必須です。',
      summaryExcellent: (dur, range, illum, clouds) =>
        `最高の${dur}枠（${range}）：月明かり${illum}%・雲量わずか${clouds}%。極上の月夜歩き。`,
      summaryGood: (dur, range, illum, clouds) =>
        `良好な${dur}枠（${range}）：月明かり${illum}%・雲量${clouds}%。森では予備ライトを。`,
      summaryAcceptable: (dur, range, illum, clouds) =>
        `最良の${dur}枠（${range}）：明るさ${illum}%・雲量${clouds}%。ヘッドライト推奨。`,
      summaryPoor: (range, clouds, illum) =>
        `${range}は条件が限定的（雲量${clouds}%・明るさ${illum}%）。ライト必携。`,
    },
    home: {
      simulatorTitle: 'シミュレーター',
      windowStartBtn: '最適開始へ',
      centerWindowBtn: '中央へ戻す',
      scrubLiveHint: 'ライブ · グラフをドラッグして探索',
      scrubExploreHint: 'グラフをドラッグまたはスライダー調整',
      moonAltitude: '月の高度',
      moonAzimuth: '月の方位',
      phoneHeading: '端末の向き',
      visibility: '視程',
      scoreBreakdown: '内訳',
      breakdownLine: (i, s, v, a) => `光${i} · 晴${s} · 視${v} · 高${a}`,
      riseSet: '月の出 / 月の入り',
      darknessRange: (dusk, dawn) => `暗夜 ${dusk}–${dawn}`,
      operationalNight: '夜間サイクル',
      altAz: '高度 / 方位',
      cloudsRain: '雲量 / 降水',
      interpolatedOpenMeteo: 'MET Norway (CC BY 4.0)',
      astroEstimate: '天文推定のみ',
      tempWind: '気温 / 風速',
      sunAt: (alt) => `太陽高度 ${alt}`,
      compassCalibrating: 'コンパスを調整中…',
      compassNeedsTap: 'コンパスを有効にするにはタップしてください',
      compassBlockedFallback: 'センサーがブロックされています。ブラウザ権限を許可して再読み込みしてください。',
      compassFixedNorth: '北基準コンパス（対応スマホでは自動同期）。',
      compassRelativeHint: '相対センサー：スマホで8の字を描いて北を調整してください。',
      compassActivateBtn: 'コンパスを有効化',
      compassAlignedBelow: (alt) => `✓ 方位一致 · 月は地平線の下（${alt}）`,
      compassExactLock: (alt) => `★ 完全にロック！月は端末の真正面です（${alt}）`,
      compassTiltUp: (deg) => `✓ 方位一致 · 端末を${deg}°上へ傾けてください ↑`,
      compassTiltDown: (deg) => `✓ 方位一致 · 端末を${deg}°下へ下げてください ↓`,
      compassAlignedSimple: (alt) => `✓ 方位一致 · 高度${alt}を見上げてください`,
      compassTurnRight: (deg) => `右へ${deg}°回転 ↻ して月へ合わせる`,
      compassTurnLeft: (deg) => `左へ${deg}°回転 ↺ して月へ合わせる`,
      nowBadge: '現在',
    },
    onboarding: {
      subtitle: '今夜が月見ハイクに最適か3秒で判断し、1時間ごとの月の軌道と天気をシミュレート。',
      useGps: '現在地を使用（省電力）',
      locating: '位置を取得中…',
      manualPick: '場所を手動で選ぶ',
      gpsUnavailable: 'GPSが利用できません。手動で場所を選んでください。',
      gpsSkipped: '位置情報をスキップしました。エリアを選択：',
      searchPlaceholder: '山・街・国立公園を検索…',
      searching: '検索中…',
      privacyNote: '100% プライバシー保護：天文計算は端末内完結、天気座標は約1.1kmに丸めて送信。追跡なし。',
      nightTip: '夜間のヒント：すでに屋外にいる場合は上部の「ナイト」で暗順応を守れます。',
      myLocationName: '現在地',
    },
    planner: {
      title: 'ルートプランナー',
      howLong: '行動時間はどれくらいですか？',
      appliedHint: (dur) => `ホームに適用中（${dur}）`,
      pickHint: 'スライダーまたはボタンで行動時間を設定',
      bestSlotFor: (dur) => `${dur}の最適時間帯`,
      avgLight: (p) => `平均明度: ${p}%`,
      clouds: (p) => `雲量: ${p}%`,
      minTemp: (v) => `最低: ${v}`,
      gustWind: (v) => `風速: ${v}`,
      simulateBtn: 'ホームで出発を再現',
      reminderBtn: 'リマインダー (.ics)',
      highlightedArc: '月の軌道上の選択時間帯',
    },
    forecast: {
      title: '予報＆月暦',
      subtitle: '夜をタップして時間別シミュレーションを開く',
      tab7d: '今後7日間',
      tabMonth: '月間カレンダー',
      bestNightWeek: '今週ベストの月夜',
      tonight: '今夜',
      calendarNote: '日付をタップして詳細を再現。7日間は天文＋MET Norway天気、それ以降は純天文計算です。',
    },
    favorites: {
      title: 'マイスポット',
      subtitle: '今夜の月光評価が高い順に並び替え',
      searchPlaceholder: '場所を追加（例：富士山、上高地、京都…）',
      gpsLoading: 'GPS位置を取得中…',
      gpsUnavailable: 'このブラウザではGPSを利用できません。',
      gpsDenied: '位置情報が拒否されました。手動検索をお使いください。',
      myGpsLocation: 'GPS現在地',
      comparing: '各地点の月明かりと雲量を比較中…',
      windowPrefix: '最適枠:',
    },
    settings: {
      title: '設定',
      subtitle: '言語・暗視モード・単位・薄明基準・プライバシー',
      languageTitle: '言語 / Language',
      nightVisionTitle: '暗視保護モード',
      redFilterLabel: 'OLED 純黒・赤色防眩フィルター',
      redFilterDesc: '純黒（#000）背景と深紅スペクトルで、夜の目の暗順応を損ないません。',
      autoDuskLabel: '日没後に自動で赤色モード',
      autoDuskDesc: '太陽が -6° 以下になると自動で赤色フィルターを有効化します。',
      unitsTitle: '単位',
      temperature: '気温',
      wind: '風速',
      twilightTitle: '暗夜の太陽高度基準',
      nauticalTitle: '航海薄明 (-12°)',
      nauticalDesc: '厳密な暗い夜',
      civilTitle: '市民薄明 (-6°)',
      civilDesc: '夏の夜歩きに最適',
      alertsTitle: '最適枠アラート',
      alertsActive: 'オン',
      alertsEnable: '有効化',
      alertsThreshold: '1時間前に通知するスコア基準',
      alertsUnsupported: 'Web通知非対応のため、ホームの .ics リマインダーをご利用ください。',
      alertsGranted: 'ローカル通知が有効です（.icsカレンダーも利用可）。',
      alertsDenied: '通知が拒否されました。代わりに「通知 (.ics)」をお使いください。',
      privacyTitle: 'プライバシー＆6時間キャッシュ',
      privacyDesc: 'GDPR準拠：天文計算は100%端末内。MET Norway (CC BY 4.0) へは約1.1kmに丸めた座標のみ送信。追跡なし。',
      clearCacheBtn: '天気キャッシュを削除',
      cacheCleared: 'キャッシュを削除しました',
    },
    pro: {
      badge: 'PRO',
      planCardTitle: '現在のプラン',
      planFreeLabel: 'ベーシック（無料）',
      planAnnualLabel: 'MoonWalker Pro · 年額',
      planLifetimeLabel: 'MoonWalker Pro · 買い切り',
      upgradeBtn: 'Proを解除',
      manageSubBtn: 'サブスクリプション管理',
      restoreBtn: '購入を復元',
      restoring: '購入履歴を確認中…',
      dailyQuotasLabel: '毎日の無料お試し枠（毎日リセット）：',
      nightVisionQuota: (remMin) => `OLED赤色視覚：本日の残り ${remMin} 分`,
      compassQuota: (available, remSec) =>
        remSec > 0
          ? `3Dコンパス：お試し中（残り ${Math.ceil(remSec / 60)} 分）`
          : available
            ? '3Dコンパス：本日1回の無料お試し可能'
            : '3Dコンパス：本日のお試し終了',
      compassTrialBtn: '3Dコンパスを試す（1日1回・5分）',
      compassTrialActive: (rem) => `3Dコンパスお試し中 · ${rem}`,
      compassTrialEnded: '本日の3Dコンパスお試しは終了しました。Proで無制限に利用できます。',
      compassUnlockProBtn: '無制限3Dコンパス (Pro)',
      nightVisionLimitReached: '本日の赤色視覚（15分）を使い切りました。Proで無制限に利用できます。',
      paywallTitle: 'MoonWalker Pro',
      paywallSubtitle: '月見とナイトハイクを制限なく計画しよう',
      featureReasons: {
        night_vision: 'ベーシックの赤色視覚（1日15分）上限に達しました。',
        auto_dusk: '日没後の自動赤色モードは Pro 機能です。',
        compass_3d: '本日の3Dコンパス＋傾斜計のお試しが終了しました。Proで無制限に。',
        planner: '行動時間別ルートプランナー（30分〜8時間）は Pro 機能です。',
        forecast_7d: '3日間を超える7日間予報は Pro 機能です。',
        calendar: '月間フルカレンダーは MoonWalker Pro 機能です。',
        favorites: '複数スポットの保存・リアルタイム比較は Pro 機能です。',
        alerts: '最適枠アラート（.ics／通知）は Pro 機能です。',
        live_tracking: 'ライブ追従モードは MoonWalker Pro 機能です。',
        arc_72h: '5日間スライド月軌道は MoonWalker Pro 機能です。',
        cloud_sync: '端末間のクラウド同期は MoonWalker Pro 機能です。',
        general: 'すべての高度な夜間計画・3Dナビゲーション機能を解放します。',
      },
      benefits: [
        '日没時の自動レッド夜視＋手首ひねりライト',
        '無制限のライブ3Dコンパス＆高度ロック案内',
        'カスタム行動時間ルートプランナー（30分〜8時間）',
        '7日間詳細予報＆インタラクティブ月間カレンダー',
        '無制限のマイスポット保存＆リアルタイム比較',
        '5日間軌道・ライブモード・.icsリマインダー',
      ],
      annualTitle: 'Pro 年額プラン',
      annualSub: '年次更新 · いつでも解約可能',
      lifetimeTitle: 'Pro 買い切り',
      lifetimeSub: '1回払い · 永久に利用可能',
      bestValueTag: '一番人気',
      continueBtn: (price) => `${price} で解除`,
      processing: 'ストアに接続中…',
      legalNote: 'Google Play / App Store による安全な決済。同一アカウントでいつでも復元可能です。',
      feedback: {
        purchaseSuccess: 'MoonWalker Proへようこそ！全機能が解放されました。',
        restoredSuccess: '購入を復元しました。MoonWalker Proが有効です。',
        nothingToRestore: 'このアカウントに有効なPro購入が見つかりませんでした。',
        storeNotReady: 'ストア商品はこのバージョン向けに準備中です。',
        webOnlyNotice: 'MoonWalker Proは Google Play / App Store 版アプリから購入できます。',
        purchaseError: '購入を完了できませんでした。後ほどお試しください。',
      },
      lockedPlannerHint: 'MoonWalker Proで30分〜8時間の最適出発枠を自在に計画。',
      lockedForecastHint: '3〜7日目の予報は MoonWalker Pro で解放',
      lockedCalendarHint: 'MoonWalker Proで今月のベストな月夜を見つけましょう。',
      lockedFavoritesHint: '無料版は最大2地点まで保存可能。無制限の地点比較はProで解放されます。',
    },
  },
};
