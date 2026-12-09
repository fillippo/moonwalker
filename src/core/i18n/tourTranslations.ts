import type { AppLanguage } from './translations';

export interface TourStepCopy {
  readonly title: string;
  readonly body: string;
  readonly proHint?: string;
  /** Variante opcional específica para iOS (Apple Back Tap / Action Button) */
  readonly iosBody?: string;
  readonly iosProHint?: string;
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
  /** Exactamente 12 pasos optimizados (Acto 1: Inicio 1-8 · Acto 2: Pestañas 9-12) */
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
        body: 'Te orienta hora a hora sobre las condiciones reales para planificar caminatas y actividades nocturnas, estimando cuánta luz natural de Luna tendrás según el cielo real de tu ubicación.',
      },
      {
        title: 'Tu ubicación y Modo Sencillo',
        body: 'Arriba cambias de lugar en 1 toque y activas el Modo Sencillo (icono de enfoque) para despejar la pantalla y leer solo lo esencial con letras más grandes. A la derecha también tienes el Modo Visión Nocturna Rojo OLED (#000) para consultar el móvil a oscuras sin deslumbrarte.',
        proHint: 'Pro: Rojo OLED ilimitado y automático al anochecer',
      },
      {
        title: 'Ventana Óptima Lunar™',
        body: 'Calcula automáticamente la mejor franja horaria de la noche. Comparte una tarjeta visual con tu grupo (la ventana óptima o tu propuesta), regístrala en el Diario o crea alertas.',
        proHint: 'Pro: alertas y recordatorios de calendario (.ics)',
      },
      {
        title: 'Luna viva, clima real y Moon Score',
        body: 'La Luna muestra fase, inclinación y cielo real (nubes, niebla, lluvia, nieve o eclipses). El Score (0–100) combina claridad lunar, nubosidad, visibilidad y altura. Alterna Óptima ↔ Ahora en 1 toque.',
      },
      {
        title: 'Toca las tarjetas para hacer Zoom',
        body: 'Casi todas las tarjetas con lupa (🔍) se amplían al tocarlas: pulsa la Luna para ver su ficha protagonista, el Score para entender la física del porcentaje o cualquier métrica para leerla cómoda de noche.',
      },
      {
        title: 'Slider del día y rayita de medianoche',
        body: 'El deslizador recorre 24 h simulando el día (☀️) y la noche (🌙). La pequeña rayita vertical en la barra marca las 00:00 (cambio de día). La fecha de hoy aparece en azul como «Ahora».',
      },
      {
        title: 'Arrastra el gráfico para viajar en el tiempo',
        body: 'Desliza horizontalmente el propio gráfico del simulador para avanzar o retroceder días y ver los cambios con (+1), (+2)… Toca «Inicio Ventana» o «Ahora» para volver al instante.',
        proHint: 'Pro: arco deslizable de 5 días + seguimiento En Vivo',
      },
      {
        title: 'Brújula 3D, condiciones y flechas ↑/↓',
        body: 'La brújula 3D indica dirección y altura de la Luna. Debajo tienes el resumen con equipo recomendado, 4 métricas ampliables y la barra lateral ↑/↓ (que puedes arrastrar arriba/abajo para no tapar texto).',
        proHint: 'Pro: brújula 3D e inclinómetro sin límite diario',
      },
      {
        title: 'Pestaña Ruta · Planificador',
        body: 'Elige la duración exacta de tu salida (de 30 min a 8 h) y MoonWalker recalcula automáticamente la mejor franja horaria adaptada a tu caminata.',
        proHint: 'Pro: duraciones personalizadas de 30 min a 8 h',
      },
      {
        title: 'Pestaña 7d / Mes · Calendario y Eventos',
        body: 'Consulta 3 días gratis en la semana, prueba 1 min/día el calendario mensual con porcentajes, miniaturas y eventos destacados (eclipses, meteoros, superlunas) ampliables con zoom.',
        proHint: 'Pro: 7 días completos y calendario ilimitado entre meses',
      },
      {
        title: 'Pestaña Lugares · Comparativa en vivo',
        body: 'Guarda tus rutas, montes o miradores favoritos y compara al instante qué ubicación tiene hoy el mejor Moon Score.',
        proHint: 'Pro: ubicaciones guardadas ilimitadas',
      },
      {
        title: 'Ajustes y ¡ya dominas MoonWalker!',
        body: 'Activa Modo Simplificado por tarjeta (o pliega bloques con ▴ en Inicio), Rojo OLED auto, linterna por giro de muñeca y relieve 30 m. Repite esta guía desde ? o Ajustes.',
        proHint: 'Pro: linterna por giro, relieve 30 m y barra fija',
        iosBody: 'Activa Modo Simplificado por tarjeta (o pliega bloques con ▴ en Inicio), Rojo OLED auto, linterna por doble/triple toque trasero (Back Tap) o Botón Acción sin desbloquear el iPhone, y relieve 30 m.',
        iosProHint: 'Pro: linterna Back Tap / Botón de Acción y relieve 30 m',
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
    dontShowOnStartup: 'No tornar a mostrar en iniciar (recordar)',
    showOnStartupLabel: "Mostrar tour en iniciar l'app",
    helpBtnAria: 'Veure tour de benvinguda',
    pillToOptimal: 'Òptima',
    pillToNow: 'Ara',
    cardToOptimal: 'Veure al simulador',
    cardToNow: 'Tornar a Ara',
    steps: [
      {
        title: 'Benvingut a MoonWalker',
        body: "T'orienta hora a hora sobre les condicions reals per planificar caminades i activitats nocturnes, estimant quanta llum natural de Lluna tindràs segons el cel real de la teva ubicació.",
      },
      {
        title: 'La teva ubicació i Mode Senzill',
        body: "A dalt canvies de lloc amb 1 toc i actives el Mode Senzill (icona d'enfocament) per alleugerir la pantalla i llegir l'essencial en gran. A la dreta també tens la Visió Nocturna Vermella OLED (#000) per consultar el mòbil a les fosques sense enlluernar-te.",
        proHint: 'Pro: Vermell OLED il·limitat i automàtic al vespre',
      },
      {
        title: 'Finestra Òptima Lunar™',
        body: "Calcula automàticament la millor franja horària de la nit. Comparteix una targeta visual (finestra òptima o la teva proposta), desa al Diari o crea alertes.",
        proHint: 'Pro: alertes i recordatoris de calendari (.ics)',
      },
      {
        title: 'Lluna viva, clima real i Moon Score',
        body: "La Lluna mostra fase, inclinació i cel real (núvols, boira, pluja, neu o eclipsis). El Score (0–100) combina llum lunar, núvols, visibilitat i alçada. Alterna Òptima ↔ Ara amb 1 toc.",
      },
      {
        title: 'Toca les targetes per fer Zoom',
        body: "Gairebé totes les targetes amb lupa (🔍) s'amplien en tocar-les: prem la Lluna per veure'n la fitxa gran, el Score per entendre la física del percentatge o qualsevol mètrica de nit.",
      },
      {
        title: 'Slider del dia i ratlleta de mitjanit',
        body: "El lliscador recorre 24 h simulant el dia (☀️) i la nit (🌙). La petita ratlleta vertical a la barra marca les 00:00 (canvi de dia). La data d'avui surt en blau com «Ara».",
      },
      {
        title: 'Arrossega el gràfic per moure el temps',
        body: "Llisca horitzontalment el gràfic del simulador per avançar o retrocedir dies i veure el canvi amb (+1), (+2)… Toca «Inici Finestra» o «Ara» per tornar-hi a l'instant.",
        proHint: 'Pro: arc lliscable de 5 dies + seguiment En Viu',
      },
      {
        title: 'Brúixola 3D, condicions i fletxes ↑/↓',
        body: "La brúixola 3D indica direcció i alçada de la Lluna. A sota tens consells pràctics, 4 mètriques ampliables i la barra lateral ↑/↓ (arrossegable amunt/avall per no tapar text).",
        proHint: 'Pro: brúixola 3D i inclinòmetre sense límit diari',
      },
      {
        title: 'Pestanya Ruta · Planificador',
        body: "Tria la durada exacta de la sortida (de 30 min a 8 h) i MoonWalker recalcula automàticament la millor franja horària adaptada a la teva caminada.",
        proHint: 'Pro: durades personalitzades de 30 min a 8 h',
      },
      {
        title: 'Pestanya 7d / Mes · Calendari i Esdeveniments',
        body: "Consulta 3 dies gratis a la setmana i prova 1 min/dia el calendari mensual amb percentatges, miniatures i esdeveniments destacats (eclipsis, meteors, superllunes) amb zoom.",
        proHint: 'Pro: 7 dies complets i navegació il·limitada entre mesos',
      },
      {
        title: 'Pestanya Llocs · Comparativa en viu',
        body: "Desa les teves rutes o miradors favorits i compara a l'instant quin lloc té avui el millor Moon Score.",
        proHint: 'Pro: ubicacions desades il·limitades',
      },
      {
        title: 'Ajustos i ja domines MoonWalker!',
        body: "Activa Mode Simplificat per targeta (o plega blocs amb ▴ a Inici), Vermell OLED auto, llanterna per gir de canell i relleu 30 m. Repeteix aquesta guia des de ? o Ajustos.",
        proHint: 'Pro: llanterna per gir, relleu 30 m i barra fixa',
        iosBody: "Activa Mode Simplificat per targeta (o plega blocs amb ▴ a Inici), Vermell OLED auto, llanterna amb doble/triple toc posterior (Back Tap) o Botó d'Acció sense desbloquejar l'iPhone, i relleu 30 m.",
        iosProHint: "Pro: llanterna Back Tap / Botó d'Acció i relleu 30 m",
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
        title: 'Your Location & Easy Mode',
        body: 'Switch locations in 1 tap at the top and toggle Easy / Simplified Mode (focus icon) for a cleaner, larger-text view of the essentials. On the far right you can also turn on OLED Red Night Vision (#000) to check your phone in the dark without losing night adaptation.',
        proHint: 'Pro: unlimited OLED Red + automatic at dusk',
      },
      {
        title: 'Optimal Lunar Window™',
        body: 'Automatically pinpoints tonight’s best slot. Share a visual invite card (optimal window or your own time proposal), log your walk, or save a calendar alert.',
        proHint: 'Pro: calendar alerts & reminders (.ics)',
      },
      {
        title: 'Live Moon, Real Weather & Score',
        body: 'The Moon reflects phase, tilt, clouds, fog, rain/snow, and eclipses. The Score (0–100) blends moonlight, clarity, visibility, and altitude. Tap Optimal ↔ Now to flip instantly.',
      },
      {
        title: 'Tap Cards to Zoom In',
        body: 'Almost every card with a magnifier (🔍) expands on tap: tap the Moon for a detailed hero view, tap the Score for the physics breakdown, or tap any metric card for easy night reading.',
      },
      {
        title: 'Day Slider & Midnight Tick',
        body: 'The scrubber simulates 24 hours across daytime (☀️) and nighttime (🌙). The small vertical tick mark on the slider marks 00:00 (midnight). Today’s date appears in blue like "Now".',
      },
      {
        title: 'Drag the Chart to Shift Days',
        body: 'Swipe the simulator graph horizontally to move forward or back across days—other dates show (+1), (+2)… Tap "Window Start" or "Now" to jump back anytime.',
        proHint: 'Pro: 5-day scrollable arc + Live tracking',
      },
      {
        title: '3D Compass, Conditions & Draggable ↑/↓',
        body: 'Point toward where and how high the Moon will be. Below: practical gear tips, 4 zoomable metrics, and the ↑/↓ side rail (drag it up or down anytime so it never blocks text).',
        proHint: 'Pro: unlimited live 3D compass & inclinometer',
      },
      {
        title: 'Route Tab · Walk Planner',
        body: 'Pick your exact outing duration (30 min to 8 h) and MoonWalker automatically recalculates the best window tailored to your walk.',
        proHint: 'Pro: custom durations from 30 min to 8 h',
      },
      {
        title: '7d / Month Tab · Calendar & Events',
        body: 'Get 3 free days in the weekly view plus a 1-min/day preview of the monthly calendar with moon thumbnails, percentages, and zoomable celestial events (eclipses, meteors, supermoons).',
        proHint: 'Pro: full 7-day forecast & unlimited month browsing',
      },
      {
        title: 'Places Tab · Live Comparison',
        body: 'Save your favorite trails or viewpoints and compare at a glance which spot has the highest Moon Score tonight.',
        proHint: 'Pro: unlimited saved locations',
      },
      {
        title: 'Settings & You’ve Mastered It!',
        body: 'Enable Simplified Mode per card (or fold blocks with ▴ on Home), auto OLED Red, wrist-twist torch, and 30m terrain relief. Replay anytime via ? or Settings.',
        proHint: 'Pro: wrist-twist torch, 30m terrain & top bar',
        iosBody: 'Enable Simplified Mode per card (or fold blocks with ▴ on Home), auto OLED Red, flashlight via Double/Triple Back Tap or Action Button without unlocking iPhone, and 30m terrain.',
        iosProHint: 'Pro: Back Tap / Action Button torch & 30m terrain',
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
        title: 'Votre lieu et Mode Simple',
        body: "Changez de lieu en 1 clic en haut et activez le Mode Simple (icône de mise au point) pour alléger l'écran et lire l'essentiel en plus grand. Tout à droite, vous pouvez aussi activer la Vision Nocturne Rouge OLED (#000) pour consulter l'écran dans le noir sans vous éblouir.",
        proHint: 'Pro : Rouge OLED illimité et automatique au crépuscule',
      },
      {
        title: 'Fenêtre Optimale Lunaire™',
        body: "Identifie automatiquement le meilleur créneau de la nuit. Partagez une carte visuelle (créneau optimal ou votre proposition), notez votre sortie ou créez une alerte.",
        proHint: 'Pro : rappels calendrier (.ics)',
      },
      {
        title: 'Lune vivante, météo réelle et Score',
        body: "La Lune affiche phase, inclinaison, nuages, brouillard, pluie/neige et éclipses. Le Score (0–100) croise lumière, ciel et visibilité. Alternez Optimale ↔ Maintenant en 1 clic.",
      },
      {
        title: 'Touchez les cartes pour zoomer',
        body: "Presque toutes les cartes avec loupe (🔍) s'agrandissent : touchez la Lune pour sa fiche détaillée, le Score pour la physique du calcul ou toute métrique de nuit.",
      },
      {
        title: 'Curseur du jour et repère de minuit',
        body: "Le curseur simule 24 h entre le jour (☀️) et la nuit (🌙). Le petit trait vertical sur la barre indique 00:00 (minuit). La date d'aujourd'hui apparaît en bleu comme « Maintenant ».",
      },
      {
        title: 'Faites glisser le graphique sur plusieurs jours',
        body: "Glissez le graphique horizontalement pour avancer ou reculer dans le temps : les autres jours affichent (+1), (+2)… Touchez « Début fenêtre » ou « Maintenant » pour revenir.",
        proHint: 'Pro : arc glissant sur 5 jours + suivi En Direct',
      },
      {
        title: 'Boussole 3D, conseils et barre ↑/↓',
        body: "Repérez direction et hauteur de la Lune. Dessous : conseils, 4 cartes agrandissables et les flèches ↑/↓ (glissables haut/bas pour ne jamais masquer le texte).",
        proHint: 'Pro : boussole 3D et inclinomètre illimités',
      },
      {
        title: 'Onglet Sortie · Planificateur',
        body: "Choisissez la durée exacte de votre balade (30 min à 8 h) et MoonWalker recalcule automatiquement le meilleur créneau adapté.",
        proHint: 'Pro : durées personnalisées 30 min à 8 h',
      },
      {
        title: 'Onglet 7j / Mois · Calendrier & Événements',
        body: "Profitez de 3 jours gratuits sur la semaine et d'1 min/jour sur le calendrier mensuel avec miniatures lunaires, pourcentages et événements célestes zoomables.",
        proHint: 'Pro : prévisions 7 jours et navigation illimitée entre mois',
      },
      {
        title: 'Onglet Lieux · Comparateur en direct',
        body: "Enregistrez vos sentiers ou sommets favoris et comparez immédiatement quel lieu offre le meilleur Moon Score ce soir.",
        proHint: 'Pro : lieux enregistrés illimités',
      },
      {
        title: 'Réglages et vous maîtrisez tout !',
        body: "Activez le Mode Simplifié par carte (ou repliez les blocs avec ▴ sur Accueil), Rouge OLED auto, torche au poignet et relief 30 m. Revoir via ? ou Réglages.",
        proHint: 'Pro : torche au poignet, relief 30 m et barre fixe',
        iosBody: "Activez le Mode Simplifié par carte (ou repliez avec ▴ sur Accueil), Rouge OLED auto, torche par double/triple toucher au dos (Back Tap) ou Bouton Action sans déverrouiller l'iPhone, et relief 30 m.",
        iosProHint: 'Pro : torche Back Tap / Bouton Action et relief 30 m',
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
        title: 'Standort & Einfacher Modus',
        body: 'Wechsle oben mit 1 Tipp deinen Ort und aktiviere den Einfachen Modus (Fokus-Symbol) für eine aufgeräumte Ansicht mit größeren Zahlen. Ganz rechts findest du außerdem den OLED-Rotlicht-Nachtsichtmodus (#000) für blendfreies Ablesen im Dunkeln.',
        proHint: 'Pro: unbegrenztes Rotlicht + automatisch bei Dämmerung',
      },
      {
        title: 'Optimales Mondfenster™',
        body: 'Findet automatisch das beste Zeitfenster der Nacht. Teile eine visuelle Karte (optimales Fenster oder eigener Vorschlag), logge Touren oder setze Erinnerungen.',
        proHint: 'Pro: Kalender-Erinnerungen (.ics)',
      },
      {
        title: 'Live-Mond, Wetter & Moon Score',
        body: 'Der Mond zeigt Phase, Neigung, Wolken, Nebel, Regen/Schnee und Finsternisse. Der Score (0–100) vereint Licht, Himmel, Sicht und Höhe. Optimal ↔ Jetzt wechselt sofort.',
      },
      {
        title: 'Tippe auf Karten zum Zoomen',
        body: 'Fast jede Karte mit Lupe (🔍) lässt sich vergrößern: tippe auf den Mond für die Detailansicht, auf den Score für die Physik dahinter oder auf jede Kennzahl.',
      },
      {
        title: 'Tages-Regler & Mitternachtsmarke',
        body: 'Der Regler simuliert 24 Std. über Tag (☀️) und Nacht (🌙). Der kleine senkrechte Strich markiert 00:00 Uhr (Tageswechsel). Heute erscheint blau wie „Jetzt“.',
      },
      {
        title: 'Ziehe die Kurve über mehrere Tage',
        body: 'Wische das Diagramm seitlich, um Tage vor- oder zurückzuschieben – andere Tage zeigen (+1), (+2)… Mit „Fensterstart“ oder „Jetzt“ springst du sofort zurück.',
        proHint: 'Pro: 5-Tage-Kurve + Live-Modus',
      },
      {
        title: '3D-Kompass, Tipps & verschiebbare ↑/↓',
        body: 'Zeigt Richtung und Höhe des Mondes. Darunter: Ausrüstungstipps, 4 zoombare Kennzahlen und die ↑/↓-Leiste (frei nach oben/unten verschiebbar, damit nichts verdeckt wird).',
        proHint: 'Pro: unbegrenzter 3D-Kompass & Neigungsmesser',
      },
      {
        title: 'Tab Route · Tourenplaner',
        body: 'Wähle deine gewünschte Dauer (30 Min. bis 8 Std.) und MoonWalker berechnet das beste Zeitfenster exakt für deine Wanderung.',
        proHint: 'Pro: individuelle Dauer von 30 Min. bis 8 Std.',
      },
      {
        title: 'Tab 7T / Monat · Kalender & Events',
        body: '3 Tage gratis in der Woche plus 1 Min./Tag Vorschau im Monatskalender mit Mond-Miniaturen, Prozentwerten und zoombaren Himmelsereignissen.',
        proHint: 'Pro: volle 7-Tage-Vorschau & unbegrenzter Monatswechsel',
      },
      {
        title: 'Tab Orte · Live-Vergleich',
        body: 'Speichere deine Lieblingsgipfel oder Aussichtspunkte und vergleiche sofort, wo heute der beste Moon Score herrscht.',
        proHint: 'Pro: unbegrenzte gespeicherte Orte',
      },
      {
        title: 'Einstellungen & schon fertig!',
        body: 'Vereinfachter Modus je Karte (oder Blöcke auf Start mit ▴ einklappen), Auto-Rotlicht, Handgelenk-Lampe & 30-m-Relief. Wiederholen jederzeit über ? oder Einstellungen.',
        proHint: 'Pro: Handgelenk-Lampe, 30-m-Relief & Statusleiste',
        iosBody: 'Vereinfachter Modus je Karte (oder mit ▴ einklappen), Auto-Rotlicht, Taschenlampe per Doppel-/Dreifachtipp auf die Rückseite (Back Tap) oder Aktionstaste ohne Entsperren, plus 30-m-Relief.',
        iosProHint: 'Pro: Back-Tap-/Aktionstasten-Lampe & 30-m-Relief',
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
        title: 'Stedet ditt og Enkel modus',
        body: 'Bytt sted med 1 trykk øverst og slå på Enkel modus (fokusikonet) for å rydde skjermen og lese det viktigste i større skrift. Helt til høyre finner du også Rødt OLED-nattsyn (#000) for mørkebruk uten blending.',
        proHint: 'Pro: ubegrenset rødt nattsyn + automatisk ved skumring',
      },
      {
        title: 'Optimalt Månevindu™',
        body: 'Finner kveldens beste tidsrom automatisk. Del et visuelt turkort (optimalt vindu eller eget forslag), loggfør turen eller lag varsel.',
        proHint: 'Pro: kalendervarsler (.ics)',
      },
      {
        title: 'Levende Måne, ekte vær og Score',
        body: 'Månen viser fase, helning, skyer, tåke, regn/snø og formørkelser. Score (0–100) kombinerer månelys, skydekke, sikt og høyde. Veksle Optimal ↔ Nå med 1 trykk.',
      },
      {
        title: 'Trykk på kort for å zoome',
        body: 'Nesten alle kort med forstørrelsesglass (🔍) utvides: trykk på Månen for stor visning, på Score for fysikken bak tallet eller på et målekort om natten.',
      },
      {
        title: 'Dagsglidebryter og midnattsmerke',
        body: 'Glidebryteren simulerer 24 timer gjennom dag (☀️) og natt (🌙). Den lille streken på linjen markerer 00:00 (døgnskifte). Dagens dato er blå som «Nå».',
      },
      {
        title: 'Dra grafen for å flytte i tid',
        body: 'Sveip grafen sideveis for å utforske flere dager fremover – andre dager viser (+1), (+2)… Trykk «Vindustart» eller «Nå» for å hoppe rett tilbake.',
        proHint: 'Pro: 5 dagers rullbar bue + Direkte-modus',
      },
      {
        title: '3D-kompass, råd og flyttbare ↑/↓',
        body: 'Viser retning og høyde til Månen. Under: utstyrsråd, 4 utvidbare kort og ↑/↓-panelet (kan dras opp/ned så det aldri dekker tekst).',
        proHint: 'Pro: ubegrenset 3D-kompass og helningsmåler',
      },
      {
        title: 'Rute-fane · Turplanlegger',
        body: 'Velg ønsket varighet (30 min til 8 t), så beregner MoonWalker det beste tidsvinduet tilpasset turen din.',
        proHint: 'Pro: egendefinert varighet 30 min–8 t',
      },
      {
        title: '7d / Måned · Kalender og hendelser',
        body: 'Se 3 gratis dager i ukevisningen pluss 1 min/dag forhåndsvisning av månedskalenderen med måneminiatyrer, prosenter og hendelser med zoom.',
        proHint: 'Pro: full 7-dagersprognose og ubegrenset månedsbytte',
      },
      {
        title: 'Steder-fane · Direkte sammenligning',
        body: 'Lagre favorittstier og utsiktspunkter og se med ett blikk hvilket sted som har høyest Moon Score i kveld.',
        proHint: 'Pro: ubegrenset antall lagrede steder',
      },
      {
        title: 'Innstillinger – du kan alt nå!',
        body: 'Forenklet modus per kort (eller minimer blokker med ▴ på Hjem), auto-rødt nattsyn, håndleddslykt og 30 m terreng. Gjenta via ? eller Innstillinger.',
        proHint: 'Pro: håndleddslykt, 30 m terreng og topplinje',
        iosBody: 'Forenklet modus per kort (eller minimer med ▴), auto-rødt nattsyn, lommelykt med dobbelt/trippelt trykk på baksiden (Back Tap) eller Handlingsknapp uten å låse opp iPhone, og 30 m terreng.',
        iosProHint: 'Pro: Back Tap / Handlingsknapp-lykt og 30 m terreng',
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
        title: '切换位置与简洁模式',
        body: '顶部一键切换地点，点击聚焦图标即可开启简洁模式，精简界面并放大核心数据。最右侧还可随时开启纯黑 OLED 红光夜视 (#000)，夜间查看不刺眼。',
        proHint: 'Pro：不限时红光夜视 + 黄昏自动开启',
      },
      {
        title: '最佳月光窗口™',
        body: '自动计算今晚最适合出行的时段。可一键分享视觉邀约卡（最佳窗口或自定义时段）、记录日记或添加日历提醒。',
        proHint: 'Pro：日历提醒 (.ics)',
      },
      {
        title: '实时月相、天气与 Moon Score',
        body: '月球画面呈现月相、倾角、云量、雾、雨雪与月食；评分 (0–100) 综合亮度、云量、能见度与高度。一键切换“最佳时段 ↔ 当前”。',
      },
      {
        title: '轻触卡片即可放大查看',
        body: '带放大镜 (🔍) 的卡片均可放大：点击月球查看高清详情，点击评分了解物理计算原理，点击指标夜间清晰阅读。',
      },
      {
        title: '24 小时滑块与午夜刻度',
        body: '滑块模拟全天白天 (☀️) 与黑夜 (🌙) 变化，滑条上的小竖线代表凌晨 00:00（换日线）。今天的日期与“当前”同为蓝色。',
      },
      {
        title: '左右拖动曲线穿越多天',
        body: '横向拖动模拟器曲线可前后切换日期，非今天日期会显示 (+1)、(+2)… 点击“窗口起点”或“当前”可随时一键返回。',
        proHint: 'Pro：5 天可滑动弧线 + 实时追踪',
      },
      {
        title: '3D 罗盘、建议与可拖动 ↑/↓',
        body: '实时指引月球方位与仰角；下方提供装备建议、4 张可放大指标卡，以及可上下拖动避让文字的侧边 ↑/↓ 按钮。',
        proHint: 'Pro：无限次 3D 罗盘与倾角仪',
      },
      {
        title: '路线标签 · 行程规划',
        body: '自由设定出行时长（30 分钟至 8 小时），自动重新计算最契合你行程的最佳窗口。',
        proHint: 'Pro：30 分钟至 8 小时自定义时长',
      },
      {
        title: '7天 / 月 · 日历与天象',
        body: '周视图免费看 3 天；月历每天免费体验 1 分钟，可浏览整月月相缩略图、百分比及可放大天象事件（月食、流星雨、超级月亮）。',
        proHint: 'Pro：完整 7 天预报与自由切换任意月份',
      },
      {
        title: '地点标签 · 实时对比',
        body: '收藏常去的山路或观景点，一眼对比今晚哪里拥有最高 Moon Score。',
        proHint: 'Pro：无限收藏地点',
      },
      {
        title: '设置与轻松上手！',
        body: '按卡片开启精简模式（或在主页点 ▴ 折叠板块），自定义自动红光、甩腕手电与 30 米地形。随时可在 ? 或设置重播引导。',
        proHint: 'Pro：甩腕手电、30 米地形与常驻顶栏',
        iosBody: '按卡片开启精简模式（或在主页点 ▴ 折叠板块），自动红光，以及无需解锁 iPhone 的轻点背面两/三下（Back Tap）或操作按钮调光手电与 30 米地形。',
        iosProHint: 'Pro：背面轻点/操作按钮手电与 30 米地形',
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
        title: '地点切替とシンプルモード',
        body: '上部で場所を1タップ切替でき、フォーカスアイコンでシンプルモードをオンにすると重要な情報だけ大きく見やすく表示できます。右端には暗闇でも眩しくない純黒 OLED レッド夜視 (#000) もあります。',
        proHint: 'Pro：無制限レッド夜視＋日没時自動オン',
      },
      {
        title: '最適ムーンウィンドウ™',
        body: '今夜最も条件が良い時間帯を自動算出。お誘いカードの共有、ログ記録、カレンダー通知が可能です。',
        proHint: 'Pro：カレンダー通知 (.ics)',
      },
      {
        title: 'ライブ月表示・天気・スコア',
        body: '月齢・傾き・雲・霧・雨雪・月食をリアル表示。スコア (0–100) は月光・雲量・視程・高度を統合。最適時間 ↔ 現在を1タップ切替できます。',
      },
      {
        title: 'カードをタップして拡大',
        body: '虫眼鏡 (🔍) のあるカードは拡大可能。月をタップで詳細拡大、スコアで物理根拠表示、各指標も夜間に見やすく拡大できます。',
      },
      {
        title: '1日スライダーと午前0時の目盛り',
        body: 'スライダーは昼 (☀️) と夜 (🌙) の24時間を再現します。バー上の小さな縦線が00:00（日付変更）です。今日の日付は「現在」と同じ青で表示されます。',
      },
      {
        title: 'グラフを横にドラッグして日付移動',
        body: 'シミュレーターのグラフ自体を横へドラッグすると前後の日へ移動でき、(+1)・(+2) で日差を表示します。「最適開始」や「現在」で即戻れます。',
        proHint: 'Pro：5日間スクロール軌道＋ライブ追従',
      },
      {
        title: '3Dコンパス・装備目安・移動できる ↑/↓',
        body: '月の方位と仰角を案内。下に装備アドバイス、拡大可能な4指標、上下にドラッグして文字を避けられる ↑/↓ ボタンがあります。',
        proHint: 'Pro：3Dコンパス＆傾斜計を無制限利用',
      },
      {
        title: 'ルートタブ · 計画ツール',
        body: '行動時間（30分〜8時間）を選ぶだけで、そのルートに最適な時間帯を自動再計算します。',
        proHint: 'Pro：30分〜8時間のカスタム時間',
      },
      {
        title: '7日 / 月タブ · カレンダーと天文イベント',
        body: '週間予報は3日間無料、月間カレンダーは1日1分無料で月サムネイル・パーセント・注目イベント（拡大対応）を体験できます。',
        proHint: 'Pro：7日間完全予報＆月移動を無制限開放',
      },
      {
        title: '場所タブ · リアルタイム比較',
        body: 'お気に入りの山道や展望地を保存し、今夜もっともスコアが高い場所を一目で比較できます。',
        proHint: 'Pro：保存地点を無制限登録',
      },
      {
        title: '設定とマスター完了！',
        body: 'カード別のシンプル表示（ホームで ▴ 折りたたみ可）、自動レッド夜視、手首ひねりライト、30m実地形を設定可能。? や設定からいつでも再再生できます。',
        proHint: 'Pro：手首ライト・30m地形・常駐バー',
        iosBody: 'カード別のシンプル表示（▴ 折りたたみ可）、自動レッド夜視、ロック解除不要の背面タップ（Back Tap）やアクションボタン調光ライト、30m実地形を設定可能。',
        iosProHint: 'Pro：背面タップ/アクションボタンライト・30m地形',
      },
    ],
  },
};
