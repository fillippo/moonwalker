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
  /** Exactamente 13 pasos optimizados (Acto 1: Inicio 1-8 · Acto 2: Pestañas 9-13) */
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
        body: 'MoonWalker une dos mundos: conocer la Luna y sus efemérides, y planificar actividades nocturnas sabiendo cuánta luz natural tendrás y qué apoyo de frontal conviene. Conoce siempre el terreno, valora riesgos con baja visibilidad (barrancos, pendientes, niebla) y lleva frontal de respaldo.',
      },
      {
        title: 'Tu ubicación y Modo Sencillo',
        body: 'Arriba cambias de lugar en 1 toque y activas el Modo Sencillo (icono de enfoque) para despejar la pantalla y leer solo lo esencial con letras más grandes. A la derecha también tienes el Modo Visión Nocturna Rojo OLED (#000) para consultar el móvil a oscuras sin deslumbrarte.',
        proHint: 'Gratis en manual · Pro: activación automática al anochecer',
      },
      {
        title: 'Ventana Óptima Lunar™',
        body: 'Calcula automáticamente la mejor franja horaria de la noche. Comparte una tarjeta visual con tu grupo (la ventana óptima o tu propuesta), regístrala en el Diario o crea alertas.',
        proHint: 'Pro: alertas y recordatorios de calendario (.ics)',
      },
      {
        title: 'Luna viva, luz natural y estados del anillo',
        body: 'La Luna muestra fase, inclinación y atmósfera real (nubes, cirros, niebla, lluvia, nieve o eclipses). El anillo marca puntuación nocturna (0–100), estrellas en azul, amanecer/anochecer en naranja o «—» en gris si falta dato o la Luna está bajo el horizonte de día. Alterna Óptima ↔ Ahora en 1 toque.',
      },
      {
        title: 'Toca las tarjetas para hacer Zoom',
        body: 'Las tarjetas con lupa (🔍) se amplían al tocarlas: pulsa la Luna para ver su ficha completa, el anillo para ver el desglose real de luz natural (Luna + estrellas) y recomendación de frontal, o cualquier métrica para leerla cómoda de noche.',
      },
      {
        title: 'Slider del día y rayita de medianoche',
        body: 'El deslizador recorre 24 h simulando el día (☀️) y la noche (🌙). La pequeña rayita vertical en la barra marca las 00:00 (cambio de día). La fecha de hoy aparece en azul como «Ahora».',
      },
      {
        title: 'Arrastra el gráfico para viajar en el tiempo',
        body: 'Desliza horizontalmente el propio gráfico del simulador para avanzar o retroceder días y ver los cambios con (+1), (+2)… Toca «Inicio Ventana» o «Ahora» para volver al instante.',
        proHint: 'Básico: 3 días gratis · Pro: arco de 5 días + seguimiento En Vivo',
      },
      {
        title: 'Brújula 3D, condiciones y flechas ↑/↓',
        body: 'La brújula 3D indica dirección y altura de la Luna. Debajo tienes el resumen con equipo recomendado, 4 métricas ampliables y la barra lateral ↑/↓ (que puedes arrastrar arriba/abajo para no tapar texto).',
        proHint: 'Pro: brújula 3D e inclinómetro sin límite diario',
      },
      {
        title: 'Pestaña Ruta · Planificador e informe',
        body: 'Elige la duración de tu salida (30 min a 8 h) y calcula su mejor franja. Comparte cualquier ruta desde Wikiloc o Komoot (o importa un .gpx): capturamos su duración y puedes generar un informe evolutivo por tramos.',
        proHint: 'Pro: duraciones 30 min–8 h + informe evolutivo por tramos',
      },
      {
        title: 'Pestaña 7d / Mes · Calendario y Eventos',
        body: 'Consulta 3 días gratis en la semana y prueba 3 min/día el calendario mensual (incluyendo navegar entre meses) con porcentajes, miniaturas y eventos destacados (eclipses, meteoros, superlunas) ampliables con zoom.',
        proHint: 'Pro: 7 días completos, calendario ilimitado y salto a cualquier fecha',
      },
      {
        title: 'Pestaña Efemérides · Buscador celeste',
        body: 'Busca los próximos eclipses solares y lunares locales, superlunas, meteoros o solsticios. Toca cualquier efeméride para leer su ficha explicativa, agendarla, compartirla o saltar a su simulación exacta.',
        proHint: 'Básico muestra el 1.er resultado · Pro desbloquea la lista completa',
      },
      {
        title: 'Pestaña Lugares · Comparativa en vivo',
        body: 'Guarda tus rutas, montes o miradores favoritos y compara al instante qué ubicación tiene hoy la mejor puntuación lunar.',
        proHint: 'Pro: ubicaciones guardadas ilimitadas',
      },
      {
        title: 'Ajustes y ¡ya dominas MoonWalker!',
        body: 'Activa el Modo Sencillo, Rojo OLED automático al ocaso, alertas de efemérides, relieve 30 m y linterna por giro de muñeca (con regulación de intensidad mediante Volumen +/−). Repite esta guía desde ? en Inicio.',
        proHint: 'Pro: linterna por giro + volumen, relieve 30 m y barra fija',
        iosBody: 'Activa el Modo Sencillo, Rojo OLED automático al ocaso, alertas de efemérides, linterna por toque trasero (Back Tap) o Botón Acción sin desbloquear el iPhone, y relieve 30 m. Repite esta guía desde ? en Inicio.',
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
        body: "MoonWalker uneix dos pilars: conèixer la Lluna i les seves efemèrides, i planificar activitats nocturnes sabent quanta llum natural tindràs i quin suport de frontal convé. Coneix sempre el terreny, valora perills (barrancs, pendents, boira) i porta frontal de recanvi.",
      },
      {
        title: 'La teva ubicació i Mode Senzill',
        body: "A dalt canvies de lloc amb 1 toc i actives el Mode Senzill (icona d'enfocament) per alleugerir la pantalla i llegir l'essencial en gran. A la dreta també tens la Visió Nocturna Vermella OLED (#000) per consultar el mòbil a les fosques sense enlluernar-te.",
        proHint: 'Gratis en manual · Pro: activació automàtica al vespre',
      },
      {
        title: 'Finestra Òptima Lunar™',
        body: "Calcula automàticament la millor franja horària de la nit. Comparteix una targeta visual (finestra òptima o la teva proposta), desa al Diari o crea alertes.",
        proHint: 'Pro: alertes i recordatoris de calendari (.ics)',
      },
      {
        title: 'Lluna viva, llum natural i estats de l’anell',
        body: "La Lluna mostra fase, inclinació i cel real (núvols, cirrus, boira, pluja, neu o eclipsis). L’anell mostra puntuació nocturna (0–100), estrelles en blau, alba/capvespre en taronja o «—» en gris si falta dada o la Lluna és sota l’horitzó de dia. Alterna Òptima ↔ Ara en 1 toc.",
      },
      {
        title: 'Toca les targetes per fer Zoom',
        body: "Les targetes amb lupa (🔍) s'amplien en tocar-les: prem la Lluna per veure'n la fitxa completa, l’anell per veure la llum natural real (Lluna + estrelles) i consell de frontal, o qualsevol mètrica de nit.",
      },
      {
        title: 'Slider del dia i ratlleta de mitjanit',
        body: "El lliscador recorre 24 h simulant el dia (☀️) i la nit (🌙). La petita ratlleta vertical a la barra marca les 00:00 (canvi de dia). La data d'avui surt en blau com «Ara».",
      },
      {
        title: 'Arrossega el gràfic per moure el temps',
        body: "Llisca horitzontalment el gràfic del simulador per avançar o retrocedir dies i veure el canvi amb (+1), (+2)… Toca «Inici Finestra» o «Ara» per tornar-hi a l'instant.",
        proHint: 'Bàsic: 3 dies gratis · Pro: arc de 5 dies + seguiment En Viu',
      },
      {
        title: 'Brúixola 3D, condicions i fletxes ↑/↓',
        body: "La brúixola 3D indica direcció i alçada de la Lluna. A sota tens consells pràctics, 4 mètriques ampliables i la barra lateral ↑/↓ (arrossegable amunt/avall per no tapar text).",
        proHint: 'Pro: brúixola 3D i inclinòmetre sense límit diari',
      },
      {
        title: 'Pestanya Ruta · Planificador i informe',
        body: "Tria la durada de la sortida (30 min a 8 h) i recalcula la millor franja. Comparteix una ruta des de Wikiloc o Komoot (o importa un .gpx): en capturem la durada i pots generar un informe evolutiu per trams.",
        proHint: 'Pro: durades 30 min–8 h + informe evolutiu per trams',
      },
      {
        title: 'Pestanya 7d / Mes · Calendari i Esdeveniments',
        body: "Consulta 3 dies gratis a la setmana i prova 3 min/dia el calendari mensual (incloent-hi navegar entre mesos) amb percentatges, miniatures i esdeveniments destacats (eclipsis, meteors, superllunes) amb zoom.",
        proHint: 'Pro: 7 dies complets, calendari il·limitat i salt a qualsevol data',
      },
      {
        title: 'Pestanya Efemèrides · Cercador celeste',
        body: "Cerca els pròxims eclipsis solars i lunars locals, superllunes, meteors o solsticis. Toca qualsevol efemèride per llegir-ne la fitxa explicativa, agendar-la, compartir-la o saltar a la simulació exacta.",
        proHint: 'Bàsic mostra el 1r resultat · Pro desbloqueja tota la llista',
      },
      {
        title: 'Pestanya Llocs · Comparativa en viu',
        body: "Desa les teves rutes o miradors favorits i compara a l'instant quin lloc té avui la millor puntuació lunar.",
        proHint: 'Pro: ubicacions desades il·limitades',
      },
      {
        title: 'Ajustos i ja domines MoonWalker!',
        body: "Activa el Mode Senzill, Vermell OLED automàtic al vespre, avisos d’efemèrides, relleu 30 m i llanterna per gir de canell (amb regulació d’intensitat amb Volum +/−). Repeteix aquesta guia des de ? a Inici.",
        proHint: 'Pro: llanterna per gir + volum, relleu 30 m i barra fixa',
        iosBody: "Activa el Mode Senzill, Vermell OLED automàtic al vespre, avisos d’efemèrides, llanterna amb toc posterior (Back Tap) o Botó d’Acció sense desbloquejar l’iPhone, i relleu 30 m. Repeteix des de ? a Inici.",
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
        body: 'MoonWalker combines two pillars: understanding the Moon & its events, and planning night activities knowing how much natural light and headlamp support you will need. Always know your route, watch for low-visibility hazards (cliffs, steep slopes, fog), and carry a backup headlamp.',
      },
      {
        title: 'Your Location & Easy Mode',
        body: 'Switch locations in 1 tap at the top and toggle Easy / Simplified Mode (focus icon) for a cleaner, larger-text view of the essentials. On the far right you can also turn on OLED Red Night Vision (#000) to check your phone in the dark without losing night adaptation.',
        proHint: 'Free manually · Pro: automatic OLED Red at dusk',
      },
      {
        title: 'Optimal Lunar Window™',
        body: 'Automatically pinpoints tonight’s best slot. Share a visual invite card (optimal window or your own time proposal), log your walk, or save a calendar alert.',
        proHint: 'Pro: calendar alerts & reminders (.ics)',
      },
      {
        title: 'Live Moon, Natural Light & Ring Modes',
        body: 'The Moon shows phase, tilt, clouds, cirrus, fog, rain/snow, and eclipses. The ring shows night Score (0–100), blue starlight, orange dawn/dusk light, or grey “—” when data is missing or the Moon is below the horizon in daylight. Tap Optimal ↔ Now anytime.',
      },
      {
        title: 'Tap Cards to Zoom In',
        body: 'Cards with a magnifier (🔍) expand on tap: tap the Moon for its full hero sheet, tap the ring for the real natural-light breakdown (Moon + stars) & headlamp advice, or tap any metric for comfortable night reading.',
      },
      {
        title: 'Day Slider & Midnight Tick',
        body: 'The scrubber simulates 24 hours across daytime (☀️) and nighttime (🌙). The small vertical tick mark on the slider marks 00:00 (midnight). Today’s date appears in blue like "Now".',
      },
      {
        title: 'Drag the Chart to Shift Days',
        body: 'Swipe the simulator graph horizontally to move forward or back across days—other dates show (+1), (+2)… Tap "Window Start" or "Now" to jump back anytime.',
        proHint: 'Basic: 3 free days · Pro: 5-day arc + continuous Live tracking',
      },
      {
        title: '3D Compass, Conditions & Draggable ↑/↓',
        body: 'Point toward where and how high the Moon will be. Below: practical gear tips, 4 zoomable metrics, and the ↑/↓ side rail (drag it up or down anytime so it never blocks text).',
        proHint: 'Pro: unlimited live 3D compass & inclinometer',
      },
      {
        title: 'Route Tab · Planner & Report',
        body: 'Pick your outing duration (30 min–8 h) to find the best window. Share any route from Wikiloc or Komoot (or import a .gpx): we capture its duration and let you build a segment-by-segment forecast report.',
        proHint: 'Pro: custom durations 30 min–8 h + segment report',
      },
      {
        title: '7d / Month Tab · Calendar & Events',
        body: 'Get 3 free days in the weekly view plus a 3-min/day preview of the monthly calendar (including browsing between months) with moon thumbnails, percentages, and zoomable celestial events.',
        proHint: 'Pro: full 7-day forecast, unlimited calendar & tap any date',
      },
      {
        title: 'Events Tab · Ephemerides Finder',
        body: 'Search upcoming local solar & lunar eclipses, supermoons, meteor showers, or solstices. Tap any event for its explainer sheet, then schedule, share, or jump straight to its live simulation.',
        proHint: 'Basic unlocks the 1st result · Pro unlocks the full list',
      },
      {
        title: 'Places Tab · Live Comparison',
        body: 'Save your favorite trails or viewpoints and compare at a glance which spot has the highest Moon Score tonight.',
        proHint: 'Pro: unlimited saved locations',
      },
      {
        title: 'Settings & You’ve Mastered It!',
        body: 'Toggle Easy Mode, auto OLED Red at dusk, ephemeris alerts, 30m terrain relief, and wrist-twist flashlight (dimmable with Volume +/−). Tap ? on Home anytime to replay this guide.',
        proHint: 'Pro: wrist-twist torch + dimmer, 30m terrain & top bar',
        iosBody: 'Toggle Easy Mode, auto OLED Red at dusk, ephemeris alerts, flashlight via Back Tap or Action Button without unlocking iPhone, and 30m terrain. Tap ? on Home anytime to replay.',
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
        body: "MoonWalker réunit deux piliers : observer la Lune et ses éphémérides, et planifier vos sorties nocturnes selon la lumière naturelle réelle et l’aide de frontale requise. Connaissez toujours le terrain, évaluez les dangers et emportez une frontale.",
      },
      {
        title: 'Votre lieu et Mode Simple',
        body: "Changez de lieu en 1 clic en haut et activez le Mode Simple (icône de mise au point) pour alléger l'écran et lire l'essentiel en plus grand. Tout à droite, vous pouvez aussi activer la Vision Nocturne Rouge OLED (#000) pour consulter l'écran dans le noir sans vous éblouir.",
        proHint: 'Gratuit en manuel · Pro : activation auto au crépuscule',
      },
      {
        title: 'Fenêtre Optimale Lunaire™',
        body: "Identifie automatiquement le meilleur créneau de la nuit. Partagez une carte visuelle (créneau optimal ou votre proposition), notez votre sortie ou créez une alerte.",
        proHint: 'Pro : rappels calendrier (.ics)',
      },
      {
        title: 'Lune vivante, lumière naturelle et anneau',
        body: "La Lune affiche phase, inclinaison, nuages, cirrus, brouillard, pluie/neige et éclipses. L’anneau indique la note (0–100), les étoiles en bleu, l’aube/crépuscule en orange ou « — » en gris sans données ou sous l’horizon de jour. Alternez Optimale ↔ Maintenant en 1 clic.",
      },
      {
        title: 'Touchez les cartes pour zoomer',
        body: "Les cartes avec loupe (🔍) s’agrandissent : touchez la Lune pour sa fiche complète, l’anneau pour la lumière naturelle réelle (Lune + étoiles) et le conseil de frontale, ou toute métrique de nuit.",
      },
      {
        title: 'Curseur du jour et repère de minuit',
        body: "Le curseur simule 24 h entre le jour (☀️) et la nuit (🌙). Le petit trait vertical sur la barre indique 00:00 (minuit). La date d'aujourd'hui apparaît en bleu comme « Maintenant ».",
      },
      {
        title: 'Faites glisser le graphique sur plusieurs jours',
        body: "Glissez le graphique horizontalement pour avancer ou reculer dans le temps : les autres jours affichent (+1), (+2)… Touchez « Début fenêtre » ou « Maintenant » pour revenir.",
        proHint: 'Basique : 3 jours gratuits · Pro : arc 5 jours + suivi En Direct',
      },
      {
        title: 'Boussole 3D, conseils et barre ↑/↓',
        body: "Repérez direction et hauteur de la Lune. Dessous : conseils, 4 cartes agrandissables et les flèches ↑/↓ (glissables haut/bas pour ne jamais masquer le texte).",
        proHint: 'Pro : boussole 3D et inclinomètre illimités',
      },
      {
        title: 'Onglet Sortie · Planificateur & rapport',
        body: "Choisissez la durée (30 min–8 h) pour recalculer le meilleur créneau. Partagez une trace depuis Wikiloc ou Komoot (ou importez un .gpx) : la durée est détectée avec rapport par tronçons.",
        proHint: 'Pro : durées 30 min–8 h + rapport évolutif par tronçons',
      },
      {
        title: 'Onglet 7j / Mois · Calendrier & Événements',
        body: "Profitez de 3 jours gratuits sur la semaine et de 3 min/jour sur le calendrier mensuel (navigation entre mois incluse) avec miniatures lunaires, pourcentages et événements célestes zoomables.",
        proHint: 'Pro : prévisions 7 jours, calendrier illimité et accès à toute date',
      },
      {
        title: 'Onglet Éphém. · Recherche céleste',
        body: "Trouvez les prochaines éclipses solaires et lunaires locales, super lunes, météores ou solstices. Touchez un événement pour lire sa fiche, l’agender, le partager ou lancer sa simulation.",
        proHint: 'Basique affiche le 1er résultat · Pro débloque toute la liste',
      },
      {
        title: 'Onglet Lieux · Comparateur en direct',
        body: "Enregistrez vos sentiers ou sommets favoris et comparez immédiatement quel lieu offre la meilleure note lunaire ce soir.",
        proHint: 'Pro : lieux enregistrés illimités',
      },
      {
        title: 'Réglages et vous maîtrisez tout !',
        body: "Activez le Mode Simple, le Rouge OLED auto au crépuscule, les alertes d’éphémérides, le relief 30 m et la torche au poignet (intensité réglable via Volume +/−). Rejouez via ? sur l’Accueil.",
        proHint: 'Pro : torche au poignet + volume, relief 30 m et barre fixe',
        iosBody: "Activez le Mode Simple, le Rouge OLED auto, les éphémérides, la torche par toucher au dos (Back Tap) ou Bouton Action sans déverrouiller l’iPhone, et le relief 30 m. Rejouez via ? sur l’Accueil.",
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
        body: 'MoonWalker vereint zwei Säulen: den Mond & seine Ereignisse verstehen und Nachtaktivitäten nach echtem Naturlicht und Stirnlampenbedarf planen. Kenne stets das Gelände, beachte Gefahren und führe eine Stirnlampe mit.',
      },
      {
        title: 'Standort & Einfacher Modus',
        body: 'Wechsle oben mit 1 Tipp deinen Ort und aktiviere den Einfachen Modus (Fokus-Symbol) für eine aufgeräumte Ansicht mit größeren Zahlen. Ganz rechts findest du außerdem den OLED-Rotlicht-Nachtsichtmodus (#000) für blendfreies Ablesen im Dunkeln.',
        proHint: 'Manuell gratis · Pro: automatisches Rotlicht bei Dämmerung',
      },
      {
        title: 'Optimales Mondfenster™',
        body: 'Findet automatisch das beste Zeitfenster der Nacht. Teile eine visuelle Karte (optimales Fenster oder eigener Vorschlag), logge Touren oder setze Erinnerungen.',
        proHint: 'Pro: Kalender-Erinnerungen (.ics)',
      },
      {
        title: 'Live-Mond, Naturlicht & Ring-Modi',
        body: 'Der Mond zeigt Phase, Neigung, Wolken, Zirren, Nebel, Regen/Schnee und Finsternisse. Der Ring zeigt Nachtwertung (0–100), blaues Sternenlicht, orange Dämmerung oder graues „—“ bei fehlenden Daten bzw. tagsüber unter dem Horizont. Optimal ↔ Jetzt wechselt sofort.',
      },
      {
        title: 'Tippe auf Karten zum Zoomen',
        body: 'Karten mit Lupe (🔍) lassen sich vergrößern: tippe auf den Mond für die volle Detailansicht, auf den Ring für echtes Naturlicht (Mond + Sterne) & Stirnlampen-Hinweis oder auf jede Kennzahl.',
      },
      {
        title: 'Tages-Regler & Mitternachtsmarke',
        body: 'Der Regler simuliert 24 Std. über Tag (☀️) und Nacht (🌙). Der kleine senkrechte Strich markiert 00:00 Uhr (Tageswechsel). Heute erscheint blau wie „Jetzt“.',
      },
      {
        title: 'Ziehe die Kurve über mehrere Tage',
        body: 'Wische das Diagramm seitlich, um Tage vor- oder zurückzuschieben – andere Tage zeigen (+1), (+2)… Mit „Fensterstart“ oder „Jetzt“ springst du sofort zurück.',
        proHint: 'Basis: 3 Tage gratis · Pro: 5-Tage-Kurve + Live-Modus',
      },
      {
        title: '3D-Kompass, Tipps & verschiebbare ↑/↓',
        body: 'Zeigt Richtung und Höhe des Mondes. Darunter: Ausrüstungstipps, 4 zoombare Kennzahlen und die ↑/↓-Leiste (frei nach oben/unten verschiebbar, damit nichts verdeckt wird).',
        proHint: 'Pro: unbegrenzter 3D-Kompass & Neigungsmesser',
      },
      {
        title: 'Tab Route · Planer & Bericht',
        body: 'Wähle deine Dauer (30 Min.–8 Std.) für das beste Zeitfenster. Teile jede Tour aus Wikiloc oder Komoot (oder importiere .gpx): wir übernehmen die Dauer und erstellen einen Abschnittsbericht.',
        proHint: 'Pro: Dauer 30 Min.–8 Std. + Abschnittsbericht',
      },
      {
        title: 'Tab 7T / Monat · Kalender & Events',
        body: '3 Tage gratis in der Woche plus 3 Min./Tag Vorschau im Monatskalender (inkl. Monatswechsel) mit Mond-Miniaturen, Prozentwerten und zoombaren Himmelsereignissen.',
        proHint: 'Pro: volle 7-Tage-Vorschau, unbegrenzter Kalender & jedes Datum öffnen',
      },
      {
        title: 'Tab Events · Ephemeriden-Suche',
        body: 'Suche lokale Sonnen- & Mondfinsternisse, Supermonde, Meteore oder Sonnenwenden. Tippe auf ein Event für die Erklärung, zum Planen, Teilen oder direkten Simulieren.',
        proHint: 'Basis zeigt den 1. Treffer · Pro schaltet alle Ergebnisse frei',
      },
      {
        title: 'Tab Orte · Live-Vergleich',
        body: 'Speichere deine Lieblingsgipfel oder Aussichtspunkte und vergleiche sofort, wo heute die beste Mond-Wertung herrscht.',
        proHint: 'Pro: unbegrenzte gespeicherte Orte',
      },
      {
        title: 'Einstellungen & schon fertig!',
        body: 'Schalte den Einfachen Modus, Auto-Rotlicht bei Dämmerung, Ephemeriden-Hinweise, 30-m-Relief und die Handgelenk-Lampe (dimmbar per Lautstärke +/−) frei. Wiederhole diese Tour über ? auf Start.',
        proHint: 'Pro: Handgelenk-Lampe + Dimmer, 30-m-Relief & Statusleiste',
        iosBody: 'Schalte den Einfachen Modus, Auto-Rotlicht, Ephemeriden-Hinweise, Taschenlampe per Back Tap oder Aktionstaste ohne Entsperren und 30-m-Relief frei. Wiederholen jederzeit über ? auf Start.',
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
        body: 'MoonWalker forener to pilarer: forstå Månen og himmelhendelser, og planlegg nattaktiviteter ut fra ekte naturlys og hodelyktbehov. Kjenn alltid terrenget, vurder farer og ta med hodelykt.',
      },
      {
        title: 'Stedet ditt og Enkel modus',
        body: 'Bytt sted med 1 trykk øverst og slå på Enkel modus (fokusikonet) for å rydde skjermen og lese det viktigste i større skrift. Helt til høyre finner du også Rødt OLED-nattsyn (#000) for mørkebruk uten blending.',
        proHint: 'Gratis manuelt · Pro: automatisk rødt nattsyn ved skumring',
      },
      {
        title: 'Optimalt Månevindu™',
        body: 'Finner kveldens beste tidsrom automatisk. Del et visuelt turkort (optimalt vindu eller eget forslag), loggfør turen eller lag varsel.',
        proHint: 'Pro: kalendervarsler (.ics)',
      },
      {
        title: 'Levende Måne, naturlys og ringmodus',
        body: 'Månen viser fase, helning, skyer, cirrus, tåke, regn/snø og formørkelser. Ringen viser nattpoeng (0–100), blått stjernelys, oransje daggry/skumring eller grå «—» når data mangler eller Månen er under horisonten om dagen. Veksle Optimal ↔ Nå i 1 trykk.',
      },
      {
        title: 'Trykk på kort for å zoome',
        body: 'Kort med forstørrelsesglass (🔍) utvides: trykk på Månen for stor visning, på ringen for ekte naturlys (Måne + stjerner) og hodelyktråd, eller på et målekort om natten.',
      },
      {
        title: 'Dagsglidebryter og midnattsmerke',
        body: 'Glidebryteren simulerer 24 timer gjennom dag (☀️) og natt (🌙). Den lille streken på linjen markerer 00:00 (døgnskifte). Dagens dato er blå som «Nå».',
      },
      {
        title: 'Dra grafen for å flytte i tid',
        body: 'Sveip grafen sideveis for å utforske flere dager fremover – andre dager viser (+1), (+2)… Trykk «Vindustart» eller «Nå» for å hoppe rett tilbake.',
        proHint: 'Basis: 3 gratis dager · Pro: 5-dagers bue + Direkte-modus',
      },
      {
        title: '3D-kompass, råd og flyttbare ↑/↓',
        body: 'Viser retning og høyde til Månen. Under: utstyrsråd, 4 utvidbare kort og ↑/↓-panelet (kan dras opp/ned så det aldri dekker tekst).',
        proHint: 'Pro: ubegrenset 3D-kompass og helningsmåler',
      },
      {
        title: 'Rute-fane · Planlegger og rapport',
        body: 'Velg varighet (30 min–8 t) for beste tidsvindu. Del ruter fra Wikiloc eller Komoot (eller importer .gpx): vi fanger varigheten og lager etapperapport.',
        proHint: 'Pro: varighet 30 min–8 t + etapperapport',
      },
      {
        title: '7d / Måned · Kalender og hendelser',
        body: 'Se 3 gratis dager i ukevisningen pluss 3 min/dag forhåndsvisning av månedskalenderen (inkl. månedsbytte) med måneminiatyrer, prosenter og hendelser med zoom.',
        proHint: 'Pro: full 7-dagersprognose, ubegrenset kalender og valg av alle datoer',
      },
      {
        title: 'Himmel-fane · Efemeridesøk',
        body: 'Søk etter lokale sol- og måneformørkelser, supermåner, meteorsvermer eller solverv. Trykk på en hendelse for forklaring, kalender, deling eller direkte simulering.',
        proHint: 'Basis viser 1. treff · Pro åpner hele listen',
      },
      {
        title: 'Steder-fane · Direkte sammenligning',
        body: 'Lagre favorittstier og utsiktspunkter og se med ett blikk hvilket sted som har høyest månepoeng i kveld.',
        proHint: 'Pro: ubegrenset antall lagrede steder',
      },
      {
        title: 'Innstillinger – du kan alt nå!',
        body: 'Slå på Enkel modus, auto-rødt nattsyn ved skumring, efemeridevarsler, 30 m terreng og håndleddslykt (dimmes med Volum +/−). Gjenta guiden når som helst via ? på Hjem.',
        proHint: 'Pro: håndleddslykt + dimmer, 30 m terreng og topplinje',
        iosBody: 'Slå på Enkel modus, auto-rødt nattsyn, efemeridevarsler, lommelykt med Back Tap eller Handlingsknapp uten å låse opp iPhone, og 30 m terreng. Gjenta via ? på Hjem.',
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
        body: 'MoonWalker 聚焦两大核心：了解月球与天象，以及根据真实自然光照和头灯需求规划夜间活动。夜行前请熟悉地形、评估风险并始终携带备用头灯。',
      },
      {
        title: '切换位置与简洁模式',
        body: '顶部一键切换地点，点击聚焦图标即可开启简洁模式，精简界面并放大核心数据。最右侧还可随时开启纯黑 OLED 红光夜视 (#000)，夜间查看不刺眼。',
        proHint: '手动红光免费不限时 · Pro：黄昏自动开启',
      },
      {
        title: '最佳月光窗口™',
        body: '自动计算今晚最适合出行的时段。可一键分享视觉邀约卡（最佳窗口或自定义时段）、记录日记或添加日历提醒。',
        proHint: 'Pro：日历提醒 (.ics)',
      },
      {
        title: '实时月相、自然光与光环状态',
        body: '月球画面呈现月相、倾角、云、卷云、雾、雨雪与食相。光环分别显示夜间评分 (0–100)、蓝色星光、橙色黎明/黄昏自然光，或在无数据及白天无月时显示灰色“—”。一键切换最佳时段 ↔ 当前。',
      },
      {
        title: '轻触卡片即可放大查看',
        body: '带放大镜 (🔍) 的卡片均可放大：点击月球查看详情，点击光环查看真实自然光分布（月光+星光）与头灯建议，点击指标夜间清晰阅读。',
      },
      {
        title: '24 小时滑块与午夜刻度',
        body: '滑块模拟全天白天 (☀️) 与黑夜 (🌙) 变化，滑条上的小竖线代表凌晨 00:00（换日线）。今天的日期与“当前”同为蓝色。',
      },
      {
        title: '左右拖动曲线穿越多天',
        body: '横向拖动模拟器曲线可前后切换日期，非今天日期会显示 (+1)、(+2)… 点击“窗口起点”或“当前”可随时一键返回。',
        proHint: '基础版免费看 3 天 · Pro：5 天滑动弧线 + 实时追踪',
      },
      {
        title: '3D 罗盘、建议与可拖动 ↑/↓',
        body: '实时指引月球方位与仰角；下方提供装备建议、4 张可放大指标卡，以及可上下拖动避让文字的侧边 ↑/↓ 按钮。',
        proHint: 'Pro：无限次 3D 罗盘与倾角仪',
      },
      {
        title: '路线标签 · 规划与分段报告',
        body: '设定出行时长（30 分钟–8 小时）重算最佳窗口；从 Wikiloc 或 Komoot 分享路线（或导入 .gpx）会自动识别时长并支持生成分段天象报告。',
        proHint: 'Pro：30 分钟–8 小时自定义时长 + 分段报告',
      },
      {
        title: '7天 / 月 · 日历与天象',
        body: '周视图免费看 3 天；月历每天免费体验 3 分钟（含切换月份），可浏览整月月相缩略图、百分比及可放大天象事件（月食、流星雨、超级月亮）。',
        proHint: 'Pro：完整 7 天预报、无限月历并可点击任意日期模拟',
      },
      {
        title: '天象标签 · 快捷检索',
        body: '查询本地可见的日食、月食、超级月亮、流星雨或节气；点击任意天象可阅读科普详情，并一键日程提醒、分享或跳转模拟。',
        proHint: '基础版显示第 1 条结果 · Pro 解锁完整列表',
      },
      {
        title: '地点标签 · 实时对比',
        body: '收藏常去的山路或观景点，一眼对比今晚哪里拥有最高月光评分。',
        proHint: 'Pro：无限收藏地点',
      },
      {
        title: '设置与轻松上手！',
        body: '开启简洁模式、黄昏自动红光、天象提醒、30 米地形与甩腕手电（支持音量键 +/− 调节亮度）。随时点击主页 ? 重播引导。',
        proHint: 'Pro：甩腕手电 + 调光、30 米地形与常驻顶栏',
        iosBody: '开启简洁模式、黄昏自动红光、天象提醒，以及无需解锁 iPhone 的背面轻点（Back Tap）或操作按钮手电与 30 米地形。随时点击主页 ? 重播引导。',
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
        body: 'MoonWalkerは2つの柱を統合します：月と天文イベントの理解、そして実際の自然光とヘッドライト目安に基づく夜間活動の計画。必ず地形を確認し予備ライトを携行してください。',
      },
      {
        title: '地点切替とシンプルモード',
        body: '上部で場所を1タップ切替でき、フォーカスアイコンでシンプルモードをオンにすると重要な情報だけ大きく見やすく表示できます。右端には暗闇でも眩しくない純黒 OLED レッド夜視 (#000) もあります。',
        proHint: '手動レッド夜視は無料無制限 · Pro：日没時に自動オン',
      },
      {
        title: '最適ムーンウィンドウ™',
        body: '今夜最も条件が良い時間帯を自動算出。お誘いカードの共有、ログ記録、カレンダー通知が可能です。',
        proHint: 'Pro：カレンダー通知 (.ics)',
      },
      {
        title: 'ライブ月・自然光・リング表示',
        body: '月は満ち欠け・傾き・雲・巻雲・霧・雨雪・食を再現。リングは夜間評価 (0–100)、青の星明かり、橙の薄明自然光、データなしや日中地平線下は灰色の「—」を表示します。最適 ↔ 現在を1タップ切替。',
      },
      {
        title: 'カードをタップして拡大',
        body: '虫眼鏡 (🔍) のカードは拡大可能。月をタップで詳細表示、リングで自然光内訳（月＋星）とヘッドライト目安、各指標も夜間に見やすく拡大できます。',
      },
      {
        title: '1日スライダーと午前0時の目盛り',
        body: 'スライダーは昼 (☀️) と夜 (🌙) の24時間を再現します。バー上の小さな縦線が00:00（日付変更）です。今日の日付は「現在」と同じ青で表示されます。',
      },
      {
        title: 'グラフを横にドラッグして日付移動',
        body: 'シミュレーターのグラフ自体を横へドラッグすると前後の日へ移動でき、(+1)・(+2) で日差を表示します。「最適開始」や「現在」で即戻れます。',
        proHint: '基本プラン3日間無料 · Pro：5日間軌道＋ライブ追従',
      },
      {
        title: '3Dコンパス・装備目安・移動できる ↑/↓',
        body: '月の方位と仰角を案内。下に装備アドバイス、拡大可能な4指標、上下にドラッグして文字を避けられる ↑/↓ ボタンがあります。',
        proHint: 'Pro：3Dコンパス＆傾斜計を無制限利用',
      },
      {
        title: 'ルートタブ · 計画と区間レポート',
        body: '行動時間（30分〜8時間）に合わせて最適時間帯を算出。WikilocやKomootから共有（または.gpx取込）すると所要時間を自動反映し区間レポートも作成できます。',
        proHint: 'Pro：30分〜8時間のカスタム時間＋区間レポート',
      },
      {
        title: '7日 / 月タブ · カレンダーと天文イベント',
        body: '週間予報は3日間無料、月間カレンダーは1日3分無料（月移動も可）で月サムネイル・パーセント・注目イベント（拡大対応）を体験できます。',
        proHint: 'Pro：7日間完全予報・無制限カレンダー・任意の日付へジャンプ',
      },
      {
        title: '天象タブ · 天文イベント検索',
        body: '現在地で見られる日食・月食・スーパームーン・流星群・至点/分点を検索。各イベントをタップすると解説カードが開き、予定登録・共有・再現へ進めます。',
        proHint: '基本プランは最初の1件を表示 · Proで全結果を解放',
      },
      {
        title: '場所タブ · リアルタイム比較',
        body: 'お気に入りの山道や展望地を保存し、今夜もっともスコアが高い場所を一目で比較できます。',
        proHint: 'Pro：保存地点を無制限登録',
      },
      {
        title: '設定とマスター完了！',
        body: 'シンプルモード、日没時の自動レッド夜視、天文通知、30m実地形、手首ひねりライト（音量 +/− で調光可能）を設定できます。ホームの ? からいつでも再再生できます。',
        proHint: 'Pro：手首ライト＋調光・30m地形・常駐バー',
        iosBody: 'シンプルモード、自動レッド夜視、天文通知、ロック解除不要の背面タップ（Back Tap）やアクションボタンライト、30m実地形を設定可能。ホームの ? からいつでも再再生できます。',
        iosProHint: 'Pro：背面タップ/アクションボタンライト・30m地形',
      },
    ],
  },
};
