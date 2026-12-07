import type { AppLanguage } from './translations';

export interface TourStepCopy {
  readonly title: string;
  readonly body: string;
  readonly proHint?: string;
}

export interface TourStrings {
  readonly actHome: string;
  readonly actTabs: string;
  readonly stepOf: (current: number, total: number) => string;
  readonly skip: string;
  readonly back: string;
  readonly next: string;
  readonly finish: string;
  readonly replayTitle: string;
  readonly replayDesc: string;
  readonly replayBtn: string;
  readonly dontShowOnStartup: string;
  readonly showOnStartupLabel: string;
  readonly helpBtnAria: string;
  /** Botón dinámico compacto en tarjeta Luna + Score (Bloque 1) */
  readonly pillToOptimal: string;
  readonly pillToNow: string;
  /** Botón dinámico en tarjeta Ventana Óptima (Bloque 0) */
  readonly cardToOptimal: string;
  readonly cardToNow: string;
  /** Exactamente 12 pasos (Acto 1: Inicio 1-7 · Acto 2: Pestañas 8-11 · Cierre: 12) */
  readonly steps: readonly [
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
    TourStepCopy,
  ];
}

export const TOUR_STRINGS: Record<AppLanguage, TourStrings> = {
  es: {
    actHome: 'Domina Inicio',
    actTabs: 'Pestañas inferiores',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Saltar',
    back: 'Anterior',
    next: 'Siguiente',
    finish: '¡Empezar!',
    replayTitle: 'Guía de bienvenida',
    replayDesc: 'Repasa en 1 minuto la pantalla principal, el zoom de tarjetas y cada pestaña.',
    replayBtn: 'Repetir tour de bienvenida',
    dontShowOnStartup: 'No volver a mostrar al iniciar (recordar)',
    showOnStartupLabel: 'Mostrar tour al iniciar la app',
    helpBtnAria: 'Ver tour de bienvenida',
    pillToOptimal: 'Óptima',
    pillToNow: 'Ahora',
    cardToOptimal: 'Ver en simulador',
    cardToNow: 'Volver a Ahora',
    steps: [
      {
        title: 'Bienvenido a MoonWalker',
        body: 'Te orienta hora a hora sobre las condiciones reales para planificar caminatas y actividades nocturnas, estimando cuánta luz natural de Luna tendrás realmente según el cielo de tu ubicación.',
      },
      {
        title: 'Tu ubicación y Rojo OLED',
        body: 'Arriba cambias o comparas tu lugar en 1 toque y activas el Modo Visión Nocturna Rojo OLED (#000) para consultar el móvil a oscuras sin perder adaptación visual.',
        proHint: 'Pro: Rojo OLED ilimitado y automático al anochecer',
      },
      {
        title: 'Ventana Óptima Lunar™',
        body: 'Calcula automáticamente la mejor franja horaria de la noche. Desde aquí puedes compartir una tarjeta visual con tu grupo (la ventana óptima o tu propia propuesta), registrarla en el Diario o crear alertas.',
        proHint: 'Pro: alertas y recordatorios de calendario (.ics)',
      },
      {
        title: 'Luna viva, clima real y Moon Score',
        body: 'La Luna muestra fase, inclinación y cielo real (nubes, niebla, lluvia, nieve o eclipses). El Score (0–100) combina claridad lunar, nubosidad, visibilidad y altura. Usa el botón Óptima ↔ Ahora para alternar al instante.',
      },
      {
        title: 'Toca las tarjetas para hacer Zoom',
        body: 'Casi todas las tarjetas con lupa (🔍) se amplían al tocarlas: pulsa la Luna para ver su ficha protagonista en grande, pulsa el Score para entender la física del porcentaje o toca cualquier métrica para leerla cómoda de noche.',
      },
      {
        title: 'Simulador Horario y Slider Sol/Luna',
        body: 'Mueve el deslizador (☀️ de día, 🌙 de noche) o arrastra el gráfico hacia los lados para ver cómo cambian luz, altura y clima hora a hora.',
        proHint: 'Pro: arco deslizable 72 h + seguimiento En Vivo',
      },
      {
        title: 'Brújula 3D, condiciones y flechas ↑/↓',
        body: 'Oriéntate hacia dónde y a qué altura verás la Luna. Debajo tienes el resumen práctico con equipo recomendado, 4 tarjetas de métricas ampliables y las flechas laterales ↑/↓ para saltar limpio entre bloques.',
        proHint: 'Pro: brújula 3D e inclinómetro sin límite diario',
      },
      {
        title: 'Pestaña Ruta · Planificador',
        body: 'Elige cuánto durará tu salida (de 30 min a 8 h) y MoonWalker recalcula automáticamente la mejor franja horaria exacta adaptada a tu caminata.',
        proHint: 'Pro: duraciones personalizadas de 30 min a 8 h',
      },
      {
        title: 'Pestaña 7d / Mes · Calendario y Eventos',
        body: 'Consulta la previsión semanal, el Radar de Próxima Noche Mágica, el calendario lunar mensual y los eventos destacados del mes (eclipses, meteoros, superlunas) con zoom y salto directo al simulador.',
        proHint: 'Pro: previsión completa 7 días y calendario mensual',
      },
      {
        title: 'Pestaña Lugares · Comparativa en vivo',
        body: 'Guarda tus rutas, montes o miradores favoritos y compara al instante qué ubicación tiene hoy el mejor Moon Score.',
        proHint: 'Pro: ubicaciones guardadas ilimitadas',
      },
      {
        title: 'Pestaña Ajustes · Extras exclusivos',
        body: 'Configura unidades, Rojo OLED automático, linterna regulable con doble giro de muñeca, relieve real de montaña (DEM 30 m), widgets (4×1 y 2×2), barra fija superior y la opción de repetir este tour.',
        proHint: 'Pro: linterna por giro, relieve 30 m y barra fija',
      },
      {
        title: '¡Ya dominas MoonWalker!',
        body: 'El 90 % del día a día está aquí en Inicio: empiezas en Ahora, tocas Óptima para ver la mejor hora y mueves el simulador si quieres explorar más. Puedes repetir este tour siempre desde el botón ? o en Ajustes.',
      },
    ],
  },

  ca: {
    actHome: 'Domina Inici',
    actTabs: 'Pestanyes inferiors',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Saltar',
    back: 'Anterior',
    next: 'Següent',
    finish: 'Començar!',
    replayTitle: 'Guia de benvinguda',
    replayDesc: 'Repassa en 1 minut la pantalla principal, el zoom de targetes i cada pestanya.',
    replayBtn: 'Repetir tour de benvinguda',
    dontShowOnStartup: "No tornar a mostrar en iniciar (recordar)",
    showOnStartupLabel: "Mostrar tour en iniciar l'app",
    helpBtnAria: 'Veure tour de benvinguda',
    pillToOptimal: 'Òptima',
    pillToNow: 'Ara',
    cardToOptimal: 'Veure al simulador',
    cardToNow: 'Tornar a Ara',
    steps: [
      {
        title: 'Benvingut a MoonWalker',
        body: "T'orienta hora a hora sobre les condicions reals per planificar caminades i activitats nocturnes, estimant quanta llum natural de Lluna tindràs realment segons el cel de la teva ubicació.",
      },
      {
        title: 'La teva ubicació i Vermell OLED',
        body: "A dalt canvies o compares el lloc amb 1 toc i actives el Mode Visió Nocturna Vermell OLED (#000) per consultar el mòbil a les fosques sense enlluernar-te.",
        proHint: 'Pro: Vermell OLED il·limitat i automàtic al vespre',
      },
      {
        title: 'Finestra Òptima Lunar™',
        body: "Calcula automàticament la millor franja horària de la nit. Des d'aquí pots compartir una targeta visual (finestra òptima o la teva proposta), desar la sortida al Diari o crear alertes.",
        proHint: 'Pro: alertes i recordatoris de calendari (.ics)',
      },
      {
        title: 'Lluna viva, clima real i Moon Score',
        body: "La Lluna mostra fase, inclinació i cel real (núvols, boira, pluja, neu o eclipsis). El Score (0–100) combina llum lunar, nuvolositat, visibilitat i alçada. Fes servir Òptima ↔ Ara per alternar a l'instant.",
      },
      {
        title: 'Toca les targetes per fer Zoom',
        body: "Gairebé totes les targetes amb lupa (🔍) s'amplien en tocar-les: prem la Lluna per veure'n la fitxa gran, prem el Score per entendre la física del percentatge o toca qualsevol mètrica per llegir-la còmodament de nit.",
      },
      {
        title: 'Simulador Horari i Slider Sol/Lluna',
        body: "Mou el lliscador (☀️ de dia, 🌙 de nit) o arrossega el gràfic cap als costats per veure com canvien llum, alçada i temps hora a hora.",
        proHint: 'Pro: arc lliscable 72 h + seguiment En Viu',
      },
      {
        title: 'Brúixola 3D, condicions i fletxes ↑/↓',
        body: "Orienta't cap on i a quina alçada veuràs la Lluna. A sota tens el resum pràctic amb equip suggerit, 4 mètriques ampliables i les fletxes laterals ↑/↓ per saltar sense tallar targetes.",
        proHint: 'Pro: brúixola 3D i inclinòmetre sense límit diari',
      },
      {
        title: 'Pestanya Ruta · Planificador',
        body: "Tria quant durarà la sortida (de 30 min a 8 h) i MoonWalker recalcula automàticament la millor franja horària adaptada a la teva caminada.",
        proHint: 'Pro: durades personalitzades de 30 min a 8 h',
      },
      {
        title: 'Pestanya 7d / Mes · Calendari i Esdeveniments',
        body: "Consulta la previsió setmanal, el Radar de Pròxima Nit Màgica, el calendari lunar mensual i els esdeveniments destacats del mes (eclipsis, meteors, superllunes) amb zoom i salt al simulador.",
        proHint: 'Pro: previsió completa 7 dies i calendari mensual',
      },
      {
        title: 'Pestanya Llocs · Comparativa en viu',
        body: "Desa les teves rutes o miradors favorits i compara a l'instant quin lloc té avui el millor Moon Score.",
        proHint: 'Pro: ubicacions desades il·limitades',
      },
      {
        title: 'Pestanya Ajustos · Extres exclusius',
        body: "Configura unitats, Vermell OLED automàtic, llanterna regulable amb doble gir de canell, relleu real 30 m, ginys (4×1 i 2×2), barra fixa superior i l'opció de repetir aquest tour.",
        proHint: 'Pro: llanterna per gir, relleu 30 m i barra fixa',
      },
      {
        title: 'Ja domines MoonWalker!',
        body: "El 90 % del dia a dia és aquí a Inici: comences a Ara, toques Òptima per veure la millor hora i mous el simulador quan vulguis explorar més. Pots repetir aquesta guia sempre des del botó ? o a Ajustos.",
      },
    ],
  },

  en: {
    actHome: 'Master Home',
    actTabs: 'Bottom tabs',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Skip',
    back: 'Back',
    next: 'Next',
    finish: 'Start!',
    replayTitle: 'Welcome guide',
    replayDesc: 'Review the Home screen, card zoom, and every tab in 1 minute.',
    replayBtn: 'Replay welcome tour',
    dontShowOnStartup: "Don't show on startup (remember)",
    showOnStartupLabel: 'Show tour on app startup',
    helpBtnAria: 'Open welcome tour',
    pillToOptimal: 'Optimal',
    pillToNow: 'Now',
    cardToOptimal: 'View in simulator',
    cardToNow: 'Back to Now',
    steps: [
      {
        title: 'Welcome to MoonWalker',
        body: 'Hour-by-hour guidance to plan night walks and outdoor activities based on how much natural moonlight and clear sky you will actually have at your location.',
      },
      {
        title: 'Your Location & OLED Red Mode',
        body: 'Switch locations in 1 tap at the top and turn on OLED Red Night Vision (#000) to check your phone in the dark without ruining night adaptation.',
        proHint: 'Pro: unlimited OLED Red + automatic at dusk',
      },
      {
        title: 'Optimal Lunar Window™',
        body: 'Automatically pinpoints the best time slot tonight. Share a visual invite card (optimal window or your own time proposal), log your walk, or save a reminder.',
        proHint: 'Pro: calendar alerts & reminders (.ics)',
      },
      {
        title: 'Live Moon, Real Weather & Score',
        body: 'The Moon reflects phase, tilt, clouds, fog, rain/snow, and eclipses. The Score (0–100) blends moonlight, sky clarity, visibility, and altitude. Tap Optimal ↔ Now to flip instantly.',
      },
      {
        title: 'Tap Cards to Zoom In',
        body: 'Almost every card with a magnifier (🔍) expands on tap: tap the Moon for a detailed hero view, tap the Score for the physics breakdown, or tap any metric card for easy night reading.',
      },
      {
        title: 'Hourly Simulator & Sun/Moon Slider',
        body: 'Slide the Sun/Moon scrubber (☀️ daytime, 🌙 nighttime) or drag the chart sideways to preview how light, altitude, and weather evolve hour by hour.',
        proHint: 'Pro: scrollable 72h arc + Live tracking',
      },
      {
        title: '3D Compass, Conditions & ↑/↓ Rail',
        body: 'Point toward where and how high the Moon will be. Below you have practical gear tips, 4 zoomable metric cards, and the side ↑/↓ buttons to jump cleanly between sections.',
        proHint: 'Pro: unlimited live 3D compass & inclinometer',
      },
      {
        title: 'Route Tab · Walk Planner',
        body: 'Pick your exact outing duration (30 min to 8 h) and MoonWalker automatically recalculates the best window tailored to your walk.',
        proHint: 'Pro: custom durations from 30 min to 8 h',
      },
      {
        title: '7d / Month Tab · Calendar & Events',
        body: 'Browse the 7-day forecast, Next Magic Night radar, monthly lunar calendar, and highlighted celestial events (eclipses, meteor showers, supermoons) with zoom and direct jump to the simulator.',
        proHint: 'Pro: full 7-day forecast & monthly calendar',
      },
      {
        title: 'Places Tab · Live Comparison',
        body: 'Save your favorite trails or viewpoints and compare at a glance which spot has the highest Moon Score tonight.',
        proHint: 'Pro: unlimited saved locations',
      },
      {
        title: 'Settings Tab · Signature Extras',
        body: 'Configure units, auto OLED Red at dusk, dimmable wrist-twist flashlight, real 30 m terrain relief, home widgets (4×1 & 2×2), top status bar, and replay this tour anytime.',
        proHint: 'Pro: wrist-twist torch, 30m terrain & top bar',
      },
      {
        title: "You've Mastered MoonWalker!",
        body: '90% of daily use lives right here on Home: you start at Now, tap Optimal to check tonight’s peak window, and scrub the simulator anytime. Replay this tour via ? or Settings.',
      },
    ],
  },

  fr: {
    actHome: "Maîtriser l'Accueil",
    actTabs: 'Onglets du bas',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Passer',
    back: 'Précédent',
    next: 'Suivant',
    finish: 'C’est parti !',
    replayTitle: 'Visite guidée',
    replayDesc: "Revoyez en 1 minute l'écran principal, le zoom des cartes et chaque onglet.",
    replayBtn: 'Revoir le tour de bienvenue',
    dontShowOnStartup: 'Ne plus afficher au démarrage (mémoriser)',
    showOnStartupLabel: 'Afficher le tour au démarrage',
    helpBtnAria: 'Ouvrir le tour de bienvenue',
    pillToOptimal: 'Optimale',
    pillToNow: 'Maintenant',
    cardToOptimal: 'Voir dans le simulateur',
    cardToNow: 'Retour à Maintenant',
    steps: [
      {
        title: 'Bienvenue dans MoonWalker',
        body: "Vous guide heure par heure pour planifier vos sorties nocturnes selon la lumière lunaire réelle et la météo de votre lieu.",
      },
      {
        title: 'Votre lieu et mode Rouge OLED',
        body: "Changez de lieu en 1 clic en haut et activez la Vision Nocturne Rouge OLED (#000) pour consulter l'écran dans le noir sans vous éblouir.",
        proHint: 'Pro : Rouge OLED illimité et automatique au crépuscule',
      },
      {
        title: 'Fenêtre Optimale Lunaire™',
        body: "Identifie automatiquement le meilleur créneau de la nuit. Partagez une carte visuelle (créneau optimal ou votre proposition), enregistrez votre sortie ou créez une alerte.",
        proHint: 'Pro : rappels calendrier (.ics)',
      },
      {
        title: 'Lune vivante, météo réelle et Score',
        body: "La Lune affiche phase, inclinaison, nuages, brouillard, pluie/neige et éclipses. Le Score (0–100) croise lumière, ciel et visibilité. Alternez Optimale ↔ Maintenant en 1 clic.",
      },
      {
        title: 'Touchez les cartes pour zoomer',
        body: "Presque toutes les cartes avec loupe (🔍) s'agrandissent : touchez la Lune pour sa fiche détaillée, le Score pour la physique du calcul, ou n'importe quelle métrique de nuit.",
      },
      {
        title: 'Simulateur et curseur Soleil/Lune',
        body: "Glissez le curseur (☀️ jour, 🌙 nuit) ou faites défiler le graphique pour voir évoluer lumière, hauteur et météo heure par heure.",
        proHint: 'Pro : arc glissant 72 h + suivi En Direct',
      },
      {
        title: 'Boussole 3D, conseils et flèches ↑/↓',
        body: "Repérez la direction et la hauteur de la Lune. En dessous : résumé pratique, 4 cartes agrandissables et les flèches ↑/↓ pour naviguer sans couper les blocs.",
        proHint: 'Pro : boussole 3D et inclinomètre illimités',
      },
      {
        title: 'Onglet Sortie · Planificateur',
        body: "Choisissez la durée exacte de votre balade (30 min à 8 h) et MoonWalker recalcule automatiquement le meilleur créneau adapté.",
        proHint: 'Pro : durées personnalisées 30 min à 8 h',
      },
      {
        title: 'Onglet 7j / Mois · Calendrier & Événements',
        body: "Explorez la météo sur 7 jours, le Radar Prochaine Nuit Magique, le calendrier lunaire et les événements du mois (éclipses, météores, superlunes) avec zoom et saut au simulateur.",
        proHint: 'Pro : prévisions 7 jours et calendrier complet',
      },
      {
        title: 'Onglet Lieux · Comparateur en direct',
        body: "Enregistrez vos sentiers ou sommets favoris et comparez immédiatement quel lieu offre le meilleur Moon Score ce soir.",
        proHint: 'Pro : lieux enregistrés illimités',
      },
      {
        title: 'Onglet Réglages · Fonctions exclusives',
        body: "Activez le Rouge OLED auto, la lampe torche réglable par rotation du poignet, le relief réel 30 m, les widgets (4×1 & 2×2), la barre fixe et relancez cette visite.",
        proHint: 'Pro : torche au poignet, relief 30 m et barre fixe',
      },
      {
        title: 'Vous maîtrisez MoonWalker !',
        body: "L'essentiel est ici sur Accueil : vous démarrez sur Maintenant, touchez Optimale pour le meilleur créneau et explorez au curseur. Revoir cette visite via ? ou Réglages.",
      },
    ],
  },

  de: {
    actHome: 'Start meistern',
    actTabs: 'Untere Tabs',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Überspringen',
    back: 'Zurück',
    next: 'Weiter',
    finish: 'Los geht’s!',
    replayTitle: 'Willkommens-Tour',
    replayDesc: 'Entdecke Startseite, Karten-Zoom und alle Tabs in 1 Minute erneut.',
    replayBtn: 'Willkommens-Tour wiederholen',
    dontShowOnStartup: 'Beim Start nicht mehr anzeigen (merken)',
    showOnStartupLabel: 'Tour beim App-Start anzeigen',
    helpBtnAria: 'Willkommens-Tour starten',
    pillToOptimal: 'Optimal',
    pillToNow: 'Jetzt',
    cardToOptimal: 'Im Simulator zeigen',
    cardToNow: 'Zurück zu Jetzt',
    steps: [
      {
        title: 'Willkommen bei MoonWalker',
        body: 'Zeigt dir Stunde für Stunde die realen Bedingungen für Nachtwanderungen und Himmelsbeobachtungen – basierend auf echtem Mondlicht und Wetter an deinem Ort.',
      },
      {
        title: 'Standort & OLED-Rotlicht',
        body: 'Wechsle oben mit 1 Tipp deinen Ort und aktiviere den OLED-Rotlicht-Nachtsichtmodus (#000), um im Dunkeln blendfrei abzulesen.',
        proHint: 'Pro: unbegrenztes Rotlicht + automatisch bei Dämmerung',
      },
      {
        title: 'Optimales Mondfenster™',
        body: 'Findet automatisch das beste Zeitfenster der Nacht. Teile eine visuelle Einladungskarte (optimales Fenster oder eigener Vorschlag), speichere Touren im Tagebuch oder setze Erinnerungen.',
        proHint: 'Pro: Kalender-Erinnerungen (.ics)',
      },
      {
        title: 'Live-Mond, Wetter & Moon Score',
        body: 'Der Mond zeigt Phase, Neigung, Wolken, Nebel, Regen/Schnee und Finsternisse. Der Score (0–100) vereint Licht, Himmel, Sicht und Höhe. Mit Optimal ↔ Jetzt wechselst du sofort.',
      },
      {
        title: 'Tippe auf Karten zum Zoomen',
        body: 'Fast jede Karte mit Lupe (🔍) lässt sich vergrößern: tippe auf den Mond für die Detailansicht, auf den Score für die physikalische Erklärung oder auf jede Kennzahl.',
      },
      {
        title: 'Stunden-Simulator & Sonne/Mond-Regler',
        body: 'Schiebe den Regler (☀️ Tag, 🌙 Nacht) oder ziehe die Kurve seitlich, um Licht, Höhe und Wetter Stunde für Stunde zu prüfen.',
        proHint: 'Pro: 72-Std.-Kurve + Live-Modus',
      },
      {
        title: '3D-Kompass, Tipps & ↑/↓-Pfeile',
        body: 'Zeigt Richtung und Höhe des Mondes. Darunter findest du praktische Ausrüstungstipps, 4 zoombare Kennzahlen und seitliche ↑/↓-Pfeile für sauberes Springen.',
        proHint: 'Pro: unbegrenzter 3D-Kompass & Neigungsmesser',
      },
      {
        title: 'Tab Route · Tourenplaner',
        body: 'Wähle deine gewünschte Dauer (30 Min. bis 8 Std.) und MoonWalker berechnet das beste Zeitfenster exakt für deine Wanderung.',
        proHint: 'Pro: individuelle Dauer von 30 Min. bis 8 Std.',
      },
      {
        title: 'Tab 7T / Monat · Kalender & Events',
        body: 'Sieh die 7-Tage-Prognose, das Magische-Nacht-Radar, den Mondkalender und Monatsevents (Finsternisse, Meteore, Supermonde) mit Zoom und Sprung in den Simulator.',
        proHint: 'Pro: volle 7-Tage-Vorschau & Monatskalender',
      },
      {
        title: 'Tab Orte · Live-Vergleich',
        body: 'Speichere deine Lieblingsgipfel oder Aussichtspunkte und vergleiche sofort, wo heute der beste Moon Score herrscht.',
        proHint: 'Pro: unbegrenzte gespeicherte Orte',
      },
      {
        title: 'Tab Einstellungen · Besondere Extras',
        body: 'Stelle Einheiten, Auto-Rotlicht, dimmbare Handgelenk-Taschenlampe, echtes 30-m-Relief, Widgets (4×1 & 2×2), Statusleiste ein und starte diese Tour jederzeit neu.',
        proHint: 'Pro: Handgelenk-Lampe, 30-m-Relief & Statusleiste',
      },
      {
        title: 'Du beherrschst MoonWalker!',
        body: '90 % des Alltags liegen hier auf Start: Du beginnst bei Jetzt, tippst Optimal für die beste Zeit und schiebst bei Bedarf den Simulator. Wiederholen jederzeit über ? oder Einstellungen.',
      },
    ],
  },

  no: {
    actHome: 'Mestre Hjem',
    actTabs: 'Bunnfaner',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'Hopp over',
    back: 'Forrige',
    next: 'Neste',
    finish: 'Start!',
    replayTitle: 'Velkomstguide',
    replayDesc: 'Gå gjennom hovedskjermen, kortzoom og hver fane på 1 minutt.',
    replayBtn: 'Gjenta velkomsttur',
    dontShowOnStartup: 'Ikke vis ved oppstart (husk valg)',
    showOnStartupLabel: 'Vis velkomsttur ved oppstart',
    helpBtnAria: 'Åpne velkomsttur',
    pillToOptimal: 'Optimal',
    pillToNow: 'Nå',
    cardToOptimal: 'Vis i simulator',
    cardToNow: 'Tilbake til Nå',
    steps: [
      {
        title: 'Velkommen til MoonWalker',
        body: 'Gir deg time-for-time oversikt over ekte månelys og værforhold for nattvandring og utendørsaktiviteter der du er.',
      },
      {
        title: 'Stedet ditt og OLED-rødt nattsyn',
        body: 'Bytt sted med 1 trykk øverst og slå på Rødt OLED-nattsyn (#000) for å se på skjermen i mørket uten å miste nattsynet.',
        proHint: 'Pro: ubegrenset rødt nattsyn + automatisk ved skumring',
      },
      {
        title: 'Optimalt Månevindu™',
        body: 'Finner kveldens beste tidsrom automatisk. Del et visuelt turkort (optimalt vindu eller ditt eget forslag), loggfør turen eller lag kalendervarsel.',
        proHint: 'Pro: kalendervarsler (.ics)',
      },
      {
        title: 'Levende Måne, ekte vær og Score',
        body: 'Månen viser fase, helning, skyer, tåke, regn/snø og formørkelser. Score (0–100) kombinerer månelys, skydekke, sikt og høyde. Bruk Optimal ↔ Nå for å veksle direkte.',
      },
      {
        title: 'Trykk på kort for å zoome',
        body: 'Nesten alle kort med forstørrelsesglass (🔍) utvides: trykk på Månen for stor visning, på Score for fysikken bak tallet, eller på et målekort for enkel lesing i mørket.',
      },
      {
        title: 'Timesimulator og Sol/Måne-glidebryter',
        body: 'Dra glidebryteren (☀️ dag, 🌙 natt) eller flytt grafen sideveis for å se hvordan lys, høyde og vær endrer seg time for time.',
        proHint: 'Pro: 72 t rullbar bue + Direkte-modus',
      },
      {
        title: '3D-kompass, råd og ↑/↓-piler',
        body: 'Viser retning og høyde til Månen. Under finner du utstyrsråd, 4 utvidbare målekort og ↑/↓-piler på siden for ren navigering.',
        proHint: 'Pro: ubegrenset 3D-kompass og helningsmåler',
      },
      {
        title: 'Rute-fane · Turplanlegger',
        body: 'Velg ønsket varighet (30 min til 8 t), så beregner MoonWalker det beste tidsvinduet tilpasset turen din.',
        proHint: 'Pro: egendefinert varighet 30 min–8 t',
      },
      {
        title: '7d / Måned-fane · Kalender og hendelser',
        body: 'Se 7-dagersvarsel, Neste Magiske Natt-radar, månedskalender og himmelhendelser (formørkelser, meteorer, supermåner) med zoom og direkte hopp til simulatoren.',
        proHint: 'Pro: full 7-dagersprognose og månedskalender',
      },
      {
        title: 'Steder-fane · Direkte sammenligning',
        body: 'Lagre favorittstier og utsiktspunkter og se med ett blikk hvilket sted som har høyest Moon Score i kveld.',
        proHint: 'Pro: ubegrenset antall lagrede steder',
      },
      {
        title: 'Innstillinger · Unike ekstrafunksjoner',
        body: 'Tilpass enheter, auto-rødt nattsyn, dimbar lommelykt med håndleddvri, ekte 30 m terrengprofil, widgets (4×1 og 2×2), topplinje og gjenta denne turen når som helst.',
        proHint: 'Pro: håndleddslykt, 30 m terreng og topplinje',
      },
      {
        title: 'Nå mestrer du MoonWalker!',
        body: '90 % av bruken skjer her på Hjem: du starter på Nå, trykker Optimal for beste tidsvindu og bruker simulatoren ved behov. Gjenta guiden via ? eller Innstillinger.',
      },
    ],
  },

  zh: {
    actHome: '掌握主页',
    actTabs: '底部标签',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: '跳过',
    back: '上一步',
    next: '下一步',
    finish: '开始使用',
    replayTitle: '欢迎引导',
    replayDesc: '1 分钟回顾主界面、卡片放大和所有底部标签。',
    replayBtn: '重播欢迎引导',
    dontShowOnStartup: '启动时不再显示（记住此选项）',
    showOnStartupLabel: '启动应用时自动显示引导',
    helpBtnAria: '查看欢迎引导',
    pillToOptimal: '最佳时段',
    pillToNow: '当前',
    cardToOptimal: '在模拟器查看',
    cardToNow: '返回当前',
    steps: [
      {
        title: '欢迎使用 MoonWalker',
        body: '按小时评估你所在位置的自然月光与实时天气，帮助你轻松规划夜间徒步、观星与户外活动。',
      },
      {
        title: '切换位置与 OLED 红光夜视',
        body: '顶部一键切换地点，并可开启纯黑 OLED 红光夜视模式 (#000)，夜间查看手机不刺眼、不破坏暗视觉。',
        proHint: 'Pro：不限时红光夜视 + 黄昏自动开启',
      },
      {
        title: '最佳月光窗口™',
        body: '自动计算今晚最适合出行的时段。可一键分享视觉邀约卡（最佳窗口或自定义时段）、记录日记或添加日历提醒。',
        proHint: 'Pro：日历提醒 (.ics)',
      },
      {
        title: '实时月相、天气与 Moon Score',
        body: '月球画面真实呈现月相、倾角、云量、雾、雨雪与月食；评分 (0–100) 综合亮度、云量、能见度与高度。点击“最佳时段 ↔ 当前”即可快速切换。',
      },
      {
        title: '轻触卡片即可放大查看',
        body: '带放大镜 (🔍) 的卡片均可放大：点击月球查看高清主角详情，点击评分了解背后的物理计算原理，点击任意指标夜间清晰阅读。',
      },
      {
        title: '小时模拟器与日/月滑块',
        body: '滑动日/月进度条（☀️ 白天、🌙 夜晚）或左右拖动曲线，逐小时预览月光、高度与天气变化。',
        proHint: 'Pro：72 小时可滑动弧线 + 实时追踪',
      },
      {
        title: '3D 罗盘、建议与 ↑/↓ 快捷翻页',
        body: '实时指引月球方向与仰角；下方提供实用装备建议、4 张可放大指标卡，以及侧边 ↑/↓ 按钮流畅跳转各区块。',
        proHint: 'Pro：无限次 3D 罗盘与倾角仪',
      },
      {
        title: '路线标签 · 行程规划',
        body: '自由设定出行时长（30 分钟至 8 小时），自动重新计算最契合你行程的最佳窗口。',
        proHint: 'Pro：30 分钟至 8 小时自定义时长',
      },
      {
        title: '7天 / 月 标签 · 日历与天象',
        body: '查看 7 天预报、下一次绝佳之夜雷达、月相日历及本月重点天象（月食、流星雨、超级月亮），支持放大并直达模拟器。',
        proHint: 'Pro：完整 7 天预报与月度日历',
      },
      {
        title: '地点标签 · 实时对比',
        body: '收藏常去的山路或观景点，一眼对比今晚哪里拥有最高 Moon Score。',
        proHint: 'Pro：无限收藏地点',
      },
      {
        title: '设置标签 · 特色进阶功能',
        body: '自定义单位、自动红光、甩腕调光手电筒、真实 30 米地形遮挡、桌面小组件 (4×1/2×2)、常驻顶栏，以及随时重播本引导。',
        proHint: 'Pro：甩腕手电、30 米地形与常驻顶栏',
      },
      {
        title: '你已完全掌握 MoonWalker！',
        body: '日常 90% 操作都在主页完成：默认定位“当前”，点“最佳时段”看今晚高光，拖动滑块探索更多。随时可点 ? 或在设置中重播引导。',
      },
    ],
  },

  ja: {
    actHome: 'ホームを習得',
    actTabs: '下部タブ',
    stepOf: (c, tot) => `${c} / ${tot}`,
    skip: 'スキップ',
    back: '戻る',
    next: '次へ',
    finish: '始める！',
    replayTitle: 'ウェルカムガイド',
    replayDesc: 'ホーム画面・カード拡大・各タブの使い方を1分で復習できます。',
    replayBtn: 'ウェルカムツアーを再生',
    dontShowOnStartup: '起動時に表示しない（記憶する）',
    showOnStartupLabel: '起動時にツアーを自動表示',
    helpBtnAria: 'ウェルカムツアーを表示',
    pillToOptimal: '最適時間',
    pillToNow: '現在',
    cardToOptimal: 'シミュレーターで見る',
    cardToNow: '現在に戻す',
    steps: [
      {
        title: 'MoonWalkerへようこそ',
        body: '現在地の月明かりと実際の天気を1時間ごとに予測し、ナイトハイクや夜間アクティビティの計画をサポートします。',
      },
      {
        title: '地点切替と OLED レッド夜視',
        body: '上部で場所をすぐ切替でき、純黒 OLED レッド夜視 (#000) をオンにすると暗順応を保ったまま画面を確認できます。',
        proHint: 'Pro：無制限レッド夜視＋日没時自動オン',
      },
      {
        title: '最適ムーンウィンドウ™',
        body: '今夜最も条件が良い時間帯を自動算出。視覚的なお誘いカード共有、ログ記録、カレンダー通知が可能です。',
        proHint: 'Pro：カレンダー通知 (.ics)',
      },
      {
        title: 'ライブ月表示・天気・スコア',
        body: '月齢・傾き・雲・霧・雨雪・月食をリアル表示。スコア (0–100) は月光・雲量・視程・高度を統合。最適時間 ↔ 現在を1タップ切替できます。',
      },
      {
        title: 'カードをタップして拡大',
        body: '虫眼鏡 (🔍) のあるカードは拡大可能。月をタップで詳細拡大、スコアをタップで物理根拠を表示、各指標も夜間に見やすく拡大できます。',
      },
      {
        title: '時間シミュレーター＆太陽/月スライダー',
        body: 'スライダー（☀️ 昼・🌙 夜）やグラフの横ドラッグで、光・高度・天気の変化を1時間ごとに確認できます。',
        proHint: 'Pro：72時間スクロール＋ライブ追従',
      },
      {
        title: '3Dコンパス・装備目安・↑/↓ボタン',
        body: '月の方位と仰角を案内。下に装備アドバイス、拡大可能な4指標カード、ブロック移動用の ↑/↓ ボタンがあります。',
        proHint: 'Pro：3Dコンパス＆傾斜計を無制限利用',
      },
      {
        title: 'ルートタブ · 計画ツール',
        body: '行動時間（30分〜8時間）を選ぶだけで、そのルートに最適な時間帯を自動再計算します。',
        proHint: 'Pro：30分〜8時間のカスタム時間',
      },
      {
        title: '7日 / 月タブ · カレンダーと天文イベント',
        body: '週間予報、次の絶好夜レーダー、月間カレンダー、注目イベント（月食・流星群・スーパームーン）を拡大表示してシミュレーターへ移動できます。',
        proHint: 'Pro：7日間予報＆月間カレンダー全開放',
      },
      {
        title: '場所タブ · リアルタイム比較',
        body: 'お気に入りの山道や展望地を保存し、今夜もっともスコアが高い場所を一目で比較できます。',
        proHint: 'Pro：保存地点を無制限登録',
      },
      {
        title: '設定タブ · 独自機能',
        body: '単位設定、自動レッド夜視、手首2回ひねり調光ライト、30m実地形補正、ウィジェット (4×1・2×2)、常駐バー、ツアー再再生ができます。',
        proHint: 'Pro：手首ライト・30m地形・常駐バー',
      },
      {
        title: '準備完了です！',
        body: '日常の90%はホーム画面で完結します。「現在」から始まり「最適時間」で今夜のベストを確認。この案内は ? や設定からいつでも再再生できます。',
      },
    ],
  },
};
