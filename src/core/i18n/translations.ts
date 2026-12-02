/**
 * Sistema i18n tipado y sin dependencias pesadas para MoonWalker (ES / EN / FR / DE).
 * Añadir un nuevo idioma solo requiere incorporar una entrada tipada en `TRANSLATIONS`.
 */

import type { MoonPhaseName, ScoreCategory } from '@/domain/models';

export type AppLanguage = 'es' | 'en' | 'fr' | 'de';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  readonly code: AppLanguage;
  readonly nativeName: string;
  readonly localeTag: string;
}> = [
  { code: 'es', nativeName: 'Español', localeTag: 'es-ES' },
  { code: 'en', nativeName: 'English', localeTag: 'en-US' },
  { code: 'fr', nativeName: 'Français', localeTag: 'fr-FR' },
  { code: 'de', nativeName: 'Deutsch', localeTag: 'de-DE' },
];

export function detectBrowserLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'es';
  const raw = (navigator.language || 'es').toLowerCase();
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('de')) return 'de';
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
      severe_precipitation_or_weather: 'Límite aplicado (≤ 20) por alta probabilidad de lluvia o clima severo',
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
      highDayDesc: 'Luna claramente visible a simple vista sobre el cielo de día (Score de caminata nocturna: 0).',
      highTwilightDesc: 'La Luna destaca con claridad sobre el cielo del ocaso/alba (Score de caminata nocturna: 0).',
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
      avgScore: (s) => `Score medio ${s}/100`,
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
      simulatorTitle: 'Simulador Horario & Arco Celeste',
      windowStartBtn: 'Inicio Ventana',
      centerWindowBtn: 'Centrar Ventana',
      scrubLiveHint: 'En vivo · Arrastra gráfico para explorar',
      scrubExploreHint: 'Arrastra gráfico o mueve el slider',
      moonAltitude: 'Altitud lunar',
      moonAzimuth: 'Azimut lunar',
      phoneHeading: 'Rumbo móvil',
      visibility: 'Visibilidad',
      scoreBreakdown: 'Score',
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
      subtitle: 'Ordenados por mejor Moon Score esta noche',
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
      alertsThreshold: 'Avisar 1h antes si el Score supera',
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
        forecast_7d: 'El pronóstico completo de 7 días (más allá de 48h) es una función Pro.',
        calendar: 'El Calendario Mensual completo con todas las fases lunares es una función Pro.',
        favorites: 'Guardar varios lugares y compararlos en paralelo forma parte de MoonWalker Pro.',
        alerts: 'Las alertas y recordatorios (.ics y notificaciones) forman parte de MoonWalker Pro.',
        live_tracking: 'El seguimiento "En Vivo" continuo forma parte de MoonWalker Pro.',
        arc_72h: 'Explorar el arco lunar deslizable de 72h forma parte de MoonWalker Pro.',
        general: 'Accede a todas las herramientas avanzadas de planificación y navegación nocturna.',
      },
      benefits: [
        'Modo Visión Nocturna Rojo OLED ilimitado + automático al anochecer',
        'Brújula 3D en vivo + inclinómetro de elevación sin límite diario',
        'Planificador de Ruta personalizado (30 min a 8 horas)',
        'Pronóstico completo de 7 días y Calendario Mensual interactivo',
        'Mis Lugares ilimitados con comparativa de Moon Score en tiempo real',
        'Arco deslizable 72h, modo En Vivo y recordatorios (.ics / alertas)',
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
      lockedFavoritesHint: 'En plan Básico puedes cambiar tu ubicación activa libremente. Guarda y compara varios lugares con Pro.',
    },
  },

  en: {
    nav: {
      home: 'Home',
      planner: 'Route',
      forecast: '7d / Month',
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
      severe_precipitation_or_weather: 'Score capped (≤ 20) due to high rain probability or severe weather',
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
      simulatorTitle: 'Time Scrubber & Lunar Arc',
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
        forecast_7d: 'Full 7-day forecast (beyond 48h) is a Pro feature.',
        calendar: 'The full Monthly Lunar Calendar is a Pro feature.',
        favorites: 'Saving multiple places and comparing them side by side requires MoonWalker Pro.',
        alerts: 'Optimal window alerts (.ics & notifications) are part of MoonWalker Pro.',
        live_tracking: 'Continuous Live tracking mode is part of MoonWalker Pro.',
        arc_72h: 'Scrolling the 72h lunar trajectory arc is part of MoonWalker Pro.',
        general: 'Unlock all advanced night hiking planning and 3D navigation tools.',
      },
      benefits: [
        'Unlimited OLED Red Night Vision + auto-enable at dusk',
        'Unlimited live 3D Compass + elevation inclinometer guidance',
        'Custom Route Planner (30 min to 8 hours)',
        'Full 7-day forecast and interactive Monthly Calendar',
        'Unlimited My Places with real-time Moon Score comparison',
        '72h scrollable arc, Live mode, and .ics / local alerts',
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
      lockedFavoritesHint: 'Basic lets you switch your active location freely. Save & compare multiple places with Pro.',
    },
  },

  fr: {
    nav: {
      home: 'Accueil',
      planner: 'Parcours',
      forecast: '7j / Mois',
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
      severe_precipitation_or_weather: 'Plafonné (≤ 20) en raison de fortes pluies ou météo sévère',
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
      highDayDesc: 'Lune nettement visible à l’œil nu en plein jour (Score marche nocturne : 0).',
      highTwilightDesc: 'La Lune ressort nettement dans le ciel du crépuscule (Score marche nocturne : 0).',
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
      avgScore: (s) => `Score moyen ${s}/100`,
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
      simulatorTitle: 'Simulateur Horaire & Arc Lunaire',
      windowStartBtn: 'Début Créneau',
      centerWindowBtn: 'Centrer',
      scrubLiveHint: 'En direct · Glissez pour explorer',
      scrubExploreHint: 'Glissez le graphique ou le curseur',
      moonAltitude: 'Hauteur lunaire',
      moonAzimuth: 'Azimut lunaire',
      phoneHeading: 'Cap mobile',
      visibility: 'Visibilité',
      scoreBreakdown: 'Score',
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
      subtitle: 'Classés par meilleur Moon Score cette nuit',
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
      alertsThreshold: 'Alerter 1h avant si le Score dépasse',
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
        forecast_7d: 'Les prévisions complètes sur 7 jours (au-delà de 48h) nécessitent Pro.',
        calendar: 'Le Calendrier Mensuel complet fait partie de MoonWalker Pro.',
        favorites: 'Enregistrer et comparer plusieurs lieux en temps réel nécessite MoonWalker Pro.',
        alerts: 'Les alertes et rappels (.ics et notifications) font partie de Pro.',
        live_tracking: 'Le suivi continu En direct fait partie de MoonWalker Pro.',
        arc_72h: 'L’exploration de la trajectoire lunaire sur 72h nécessite Pro.',
        general: 'Débloquez tous les outils avancés de planification et de guidage nocturne.',
      },
      benefits: [
        'Vision Nocturne Rouge OLED illimitée + activation auto au crépuscule',
        'Boussole 3D en direct + inclinomètre sans limite quotidienne',
        'Planificateur de Parcours sur mesure (30 min à 8 heures)',
        'Prévisions complètes 7 jours et Calendrier Mensuel interactif',
        'Lieux favoris illimités avec comparatif Moon Score en direct',
        'Arc lunaire 72h, mode En direct et rappels (.ics / alertes)',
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
      lockedFavoritesHint: 'En Basique, changez votre lieu actif librement. Comparez plusieurs lieux avec Pro.',
    },
  },

  de: {
    nav: {
      home: 'Start',
      planner: 'Route',
      forecast: '7T / Monat',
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
      severe_precipitation_or_weather: 'Begrenzt (≤ 20) wegen hoher Regenwahrscheinlichkeit oder Unwetter',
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
      highDayDesc: 'Mond am Taghimmel mit bloßem Auge gut sichtbar (Nachtwander-Score: 0).',
      highTwilightDesc: 'Der Mond hebt sich klar am Dämmerungshimmel ab (Nachtwander-Score: 0).',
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
      avgScore: (s) => `Ø Score ${s}/100`,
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
      simulatorTitle: 'Zeitsimulator & Mondbahn',
      windowStartBtn: 'Fensterstart',
      centerWindowBtn: 'Zentrieren',
      scrubLiveHint: 'Live · Grafik zum Erkunden ziehen',
      scrubExploreHint: 'Grafik ziehen oder Regler bewegen',
      moonAltitude: 'Mondhöhe',
      moonAzimuth: 'Mondazimut',
      phoneHeading: 'Handy-Kurs',
      visibility: 'Sichtweite',
      scoreBreakdown: 'Score',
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
      subtitle: 'Sortiert nach bestem Moon Score heute Nacht',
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
      alertsThreshold: '1h vorher warnen ab Score',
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
        forecast_7d: 'Die komplette 7-Tage-Vorhersage (über 48 Std. hinaus) erfordert Pro.',
        calendar: 'Der vollständige Monatskalender ist eine Pro-Funktion.',
        favorites: 'Mehrere Orte speichern und vergleichen erfordert MoonWalker Pro.',
        alerts: 'Alarme und Erinnerungen (.ics & Benachrichtigungen) sind Teil von Pro.',
        live_tracking: 'Kontinuierliches Live-Tracking ist Teil von MoonWalker Pro.',
        arc_72h: 'Die 72-Stunden-Mondbahn ist Teil von MoonWalker Pro.',
        general: 'Schalte alle Profi-Werkzeuge für Nachtwanderungen und 3D-Navigation frei.',
      },
      benefits: [
        'Unbegrenztes OLED-Rotlicht + automatisch bei Dämmerung',
        'Unbegrenzter Live-3D-Kompass + Neigungsmesser',
        'Individueller Routenplaner (30 Min. bis 8 Stunden)',
        'Komplette 7-Tage-Vorhersage & interaktiver Monatskalender',
        'Unbegrenzte Orte mit Live-Vergleich des Moon Scores',
        '72h-Mondbahn, Live-Modus und Erinnerungen (.ics / Alarme)',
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
      lockedFavoritesHint: 'Im Basis-Tarif kannst du deinen aktiven Ort frei wechseln. Vergleiche mehrere Orte mit Pro.',
    },
  },
};
