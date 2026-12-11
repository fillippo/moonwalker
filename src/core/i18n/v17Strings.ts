/**
 * Textos multiidioma (8 idiomas) para las prestaciones v1.0.7:
 * - Modo Ruta vinculada (píldora roja cerrable, compartir desde Wikiloc/Komoot/Maps)
 * - Modal inteligente "Guardar en calendario" (Inicio Óptima vs. Simulador, duración y doble aviso)
 * - Popup "Ayuda de conectividad e integraciones" en Ajustes
 */

import type { AppLanguage } from '@/core/i18n/translations';

export interface ConnectivityHelpSection {
  readonly title: string;
  readonly body: string;
}

export interface V17Strings {
  // Píldora roja de Modo Ruta vinculada
  readonly linkedPillPrefix: string;
  readonly linkedOpenExternal: (source: string) => string;
  readonly linkedPickNightBtn: string;
  readonly linkedSaveCalBtn: string;
  readonly linkedAttachGpxBtn: string;
  readonly linkedLocationApproxHint: string;
  readonly linkedAdjustLocationBtn: string;
  readonly linkedCloseAria: string;
  readonly linkedModeSubtitle: string;

  // Modal inteligente Guardar en calendario
  readonly calModalTitle: string;
  readonly calStartSection: string;
  readonly calStartOptimal: string;
  readonly calStartSimulator: string;
  readonly calPickStartPrompt: string;
  readonly calDurationSection: string;
  readonly calRemindersSection: string;
  readonly calReminderDayBefore: string;
  readonly calReminderSameDay: string;
  readonly calReminderNone: string;
  readonly calIncludesLink: (source: string) => string;
  readonly calSaveBtn: string;
  readonly calSavedToast: string;

  // Ayuda de conectividad en Ajustes
  readonly helpRowTitle: string;
  readonly helpRowDesc: string;
  readonly helpModalTitle: string;
  readonly helpModalSubtitle: string;
  readonly helpSections: readonly ConnectivityHelpSection[];
  readonly helpCloseBtn: string;

  // Sensación térmica, humedad y dirección del viento
  readonly feelsLikeLabel: string;
  readonly feelsLikeShort: string;
  readonly humidityLabel: string;
  readonly humidityShort: string;
  readonly windFromLabel: string;
}

export const V17_STRINGS: Record<AppLanguage, V17Strings> = {
  es: {
    linkedPillPrefix: 'Ruta',
    linkedOpenExternal: (s) => `Abrir en ${s}`,
    linkedPickNightBtn: 'Elegir noche',
    linkedSaveCalBtn: 'Calendario',
    linkedAttachGpxBtn: 'Añadir .gpx (perfil)',
    linkedLocationApproxHint: 'Ubicación estimada por nombre · puedes afinarla si hace falta.',
    linkedAdjustLocationBtn: 'Ajustar',
    linkedCloseAria: 'Salir del modo ruta vinculada',
    linkedModeSubtitle: 'Programando ruta · cambia de fecha en Inicio o 7d/Mes para comparar noches',

    calModalTitle: 'Guardar salida en calendario',
    calStartSection: 'Hora de inicio',
    calStartOptimal: 'Ventana Óptima',
    calStartSimulator: 'Posición simulador',
    calPickStartPrompt: 'Elige hora de inicio',
    calDurationSection: 'Duración de la actividad',
    calRemindersSection: 'Avisos de la excursión',
    calReminderDayBefore: 'Aviso el día anterior (24 h antes)',
    calReminderSameDay: 'Aviso el mismo día:',
    calReminderNone: 'Sin aviso',
    calIncludesLink: (s) => `Incluye enlace directo a ${s}`,
    calSaveBtn: 'Guardar en calendario',
    calSavedToast: 'Evento .ics descargado',

    helpRowTitle: 'Ayuda de conectividad e integraciones',
    helpRowDesc: 'Cómo conectar MoonWalker con Wikiloc, Maps, Calendario y WhatsApp',
    helpModalTitle: 'Conectividad e Integraciones',
    helpModalSubtitle: 'MoonWalker usa estándares abiertos sin pedir contraseñas ni cuentas.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin y OsmAnd',
        body: 'Sin tocar archivos .gpx: pulsa «Compartir» dentro de cualquier ruta en Wikiloc, Komoot, AllTrails o Google Maps y elige MoonWalker. Se activará la píldora roja superior de Modo Ruta vinculada para explorar fechas en el calendario, comparar noches y guardar la salida con el enlace original.\n\nSi además descargas el .gpx, puedes importarlo desde la pestaña Ruta (o abrirlo directamente en Android con MoonWalker) para calcular distancia, desnivel (+D m), duración nocturna y dibujar el perfil de elevación al compartir.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd y Apple Maps',
        body: 'En la pestaña Lugares, cada ubicación incluye el botón «Cómo llegar» (100 % gratis). Al pulsarlo, abre tu navegador de mapas preferido para guiarte hasta el aparcamiento o inicio del sendero.',
      },
      {
        title: '3. Google Calendar, Apple Calendar y Outlook',
        body: 'Salidas puntuales (.ics): desde la píldora roja, Inicio o Ruta puedes guardar la excursión eligiendo si empezar en la Ventana Óptima o en la hora del simulador, confirmar la duración y añadir doble aviso (día anterior + mismo día), con el enlace directo a tu ruta.\n\nCalendario vivo (webcal:// · Pro): en Efemérides pulsa «Calendario vivo» para suscribirte 1 vez y recibir automáticamente 2 años de eclipses, superlunas, lluvias de estrellas y solsticios.',
      },
      {
        title: '4. WhatsApp, Telegram e Instagram Stories',
        body: 'Al pulsar Compartir en Inicio o Efemérides, MoonWalker genera una tarjeta visual con la Luna real (Feed 4:5 gratis; Stories 9:16 en Pro, y con perfil de elevación si hay ruta .gpx) junto a un enlace interactivo que abre ese lugar y hora exactos en MoonWalker.\n\nSeguridad en ruta (gratis): en la pestaña Ruta, el botón «Enviar mi GPS» comparte tus coordenadas exactas y enlace de Google Maps por WhatsApp o SMS en 1 toque.',
      },
    ],
    helpCloseBtn: 'Entendido',
    feelsLikeLabel: 'Sensación térmica',
    feelsLikeShort: 'ST',
    humidityLabel: 'Humedad',
    humidityShort: 'hum.',
    windFromLabel: 'Viento desde',
  },
  ca: {
    linkedPillPrefix: 'Ruta',
    linkedOpenExternal: (s) => `Obrir a ${s}`,
    linkedPickNightBtn: 'Triar nit',
    linkedSaveCalBtn: 'Calendari',
    linkedAttachGpxBtn: 'Afegir .gpx (perfil)',
    linkedLocationApproxHint: 'Ubicació estimada pel nom · la pots ajustar si cal.',
    linkedAdjustLocationBtn: 'Ajustar',
    linkedCloseAria: 'Sortir del mode ruta vinculada',
    linkedModeSubtitle: 'Programant ruta · canvia de data a Inici o 7d/Mes per comparar nits',

    calModalTitle: 'Desar sortida al calendari',
    calStartSection: 'Hora d’inici',
    calStartOptimal: 'Finestra Òptima',
    calStartSimulator: 'Posició simulador',
    calPickStartPrompt: 'Tria hora d’inici',
    calDurationSection: 'Durada de l’activitat',
    calRemindersSection: 'Avisos de l’excursió',
    calReminderDayBefore: 'Avís el dia anterior (24 h abans)',
    calReminderSameDay: 'Avís el mateix dia:',
    calReminderNone: 'Sense avís',
    calIncludesLink: (s) => `Inclou enllaç directe a ${s}`,
    calSaveBtn: 'Desar al calendari',
    calSavedToast: 'Esdeveniment .ics descarregat',

    helpRowTitle: 'Ajuda de connectivitat i integracions',
    helpRowDesc: 'Com connectar MoonWalker amb Wikiloc, Maps, Calendari i WhatsApp',
    helpModalTitle: 'Connectivitat i Integracions',
    helpModalSubtitle: 'MoonWalker usa estàndards oberts sense demanar comptes ni contrasenyes.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin i OsmAnd',
        body: 'Sense tocar arxius .gpx: prem «Compartir» dins de qualsevol ruta a Wikiloc, Komoot, AllTrails o Google Maps i tria MoonWalker. S’activarà la píndola vermella superior de Mode Ruta vinculada per explorar dates al calendari i desar la sortida amb l’enllaç original.\n\nSi també descarregues el .gpx, el pots importar des de Ruta (o obrir-lo amb MoonWalker a Android) per calcular distància, desnivell (+D m), durada i dibuixar el perfil d’elevació.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd i Apple Maps',
        body: 'A la pestanya Llocs, cada ubicació inclou el botó «Com arribar» (100 % gratis) per obrir la teva app de navegació fins a l’inici de la ruta.',
      },
      {
        title: '3. Google Calendar, Apple Calendar i Outlook',
        body: 'Sortides puntuals (.ics): desa l’excursió triant inici (Finestra Òptima o simulador), durada i doble avís (dia anterior + mateix dia), amb l’enllaç clicable a la ruta.\n\nCalendari viu (webcal:// · Pro): a Efemèrides prem «Calendari viu» per sincronitzar automàticament 2 anys d’eclipsis, superllunes i pluges d’estels.',
      },
      {
        title: '4. WhatsApp, Telegram i Instagram Stories',
        body: 'En compartir des d’Inici o Efemèrides, es crea una targeta visual (Feed 4:5 gratis; Stories 9:16 a Pro, amb perfil si hi ha .gpx) i un enllaç interactiu que obre aquell lloc i hora exactes.\n\nSeguretat en ruta (gratis): el botó «Enviar el meu GPS» a Ruta comparteix les teves coordenades reals per WhatsApp o SMS.',
      },
    ],
    helpCloseBtn: 'Entesos',
    feelsLikeLabel: 'Sensació tèrmica',
    feelsLikeShort: 'ST',
    humidityLabel: 'Humitat',
    humidityShort: 'hum.',
    windFromLabel: 'Vent des del',
  },
  en: {
    linkedPillPrefix: 'Route',
    linkedOpenExternal: (s) => `Open in ${s}`,
    linkedPickNightBtn: 'Pick night',
    linkedSaveCalBtn: 'Calendar',
    linkedAttachGpxBtn: 'Add .gpx (profile)',
    linkedLocationApproxHint: 'Location estimated from title · you can refine it anytime.',
    linkedAdjustLocationBtn: 'Refine',
    linkedCloseAria: 'Exit linked route mode',
    linkedModeSubtitle: 'Scheduling route · switch dates in Home or 7d/Month to compare nights',

    calModalTitle: 'Save hike to calendar',
    calStartSection: 'Start time',
    calStartOptimal: 'Optimal Window',
    calStartSimulator: 'Simulator position',
    calPickStartPrompt: 'Choose start time',
    calDurationSection: 'Activity duration',
    calRemindersSection: 'Hike reminders',
    calReminderDayBefore: 'Day-before reminder (24h prior)',
    calReminderSameDay: 'Same-day reminder:',
    calReminderNone: 'None',
    calIncludesLink: (s) => `Includes direct ${s} link`,
    calSaveBtn: 'Save to calendar',
    calSavedToast: 'Calendar .ics saved',

    helpRowTitle: 'Connectivity & integrations help',
    helpRowDesc: 'How to connect MoonWalker with Wikiloc, Maps, Calendar & WhatsApp',
    helpModalTitle: 'Connectivity & Integrations',
    helpModalSubtitle: 'MoonWalker uses open standards—no logins, accounts, or tracking required.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin & OsmAnd',
        body: 'No .gpx files needed: tap “Share” inside any trail on Wikiloc, Komoot, AllTrails, or Google Maps and pick MoonWalker. The bright red Linked Route pill activates so you can browse calendar dates for that trail and save the hike with its original link.\n\nIf you also have a .gpx file, import it in Route (or open it directly with MoonWalker on Android) for exact distance, elevation gain, night duration, and an elevation profile on share cards.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd & Apple Maps',
        body: 'Every unlocked spot in Places has a free 1-tap “Directions” button that hands coordinates directly to your preferred navigation app.',
      },
      {
        title: '3. Google Calendar, Apple Calendar & Outlook',
        body: 'Single hikes (.ics): choose whether to start at the Optimal Window or your simulator time, confirm duration, and set dual reminders (day before + same day) including the clickable trail link.\n\nLive calendar (webcal:// · Pro): subscribe once in Ephemerides to auto-sync 2 years of local eclipses, supermoons, and meteor showers.',
      },
      {
        title: '4. WhatsApp, Telegram & Instagram Stories',
        body: 'Sharing creates a visual Moon card (4:5 Feed free; 9:16 Stories in Pro, with elevation profile when .gpx is loaded) plus a deep link that opens that exact location and hour in MoonWalker.\n\nTrail safety (free): “Send my GPS” in Route shares your live coordinates and Google Maps link via WhatsApp or SMS in 1 tap.',
      },
    ],
    helpCloseBtn: 'Got it',
    feelsLikeLabel: 'Feels like',
    feelsLikeShort: 'Feels',
    humidityLabel: 'Humidity',
    humidityShort: 'hum.',
    windFromLabel: 'Wind from',
  },
  fr: {
    linkedPillPrefix: 'Trace',
    linkedOpenExternal: (s) => `Ouvrir dans ${s}`,
    linkedPickNightBtn: 'Choisir nuit',
    linkedSaveCalBtn: 'Agenda',
    linkedAttachGpxBtn: 'Joindre .gpx (profil)',
    linkedLocationApproxHint: 'Lieu estimé d’après le titre · ajustable en 1 clic.',
    linkedAdjustLocationBtn: 'Ajuster',
    linkedCloseAria: 'Quitter le mode trace liée',
    linkedModeSubtitle: 'Planification active · changez de date dans Accueil ou 7j/Mois',

    calModalTitle: 'Enregistrer dans l’agenda',
    calStartSection: 'Heure de départ',
    calStartOptimal: 'Fenêtre Optimale',
    calStartSimulator: 'Position simulateur',
    calPickStartPrompt: 'Choisir l’heure de départ',
    calDurationSection: 'Durée de la sortie',
    calRemindersSection: 'Rappels de la sortie',
    calReminderDayBefore: 'Rappel la veille (24 h avant)',
    calReminderSameDay: 'Rappel le jour même :',
    calReminderNone: 'Aucun',
    calIncludesLink: (s) => `Inclut le lien direct ${s}`,
    calSaveBtn: 'Enregistrer dans l’agenda',
    calSavedToast: 'Événement .ics téléchargé',

    helpRowTitle: 'Aide connectivité et intégrations',
    helpRowDesc: 'Connecter MoonWalker avec Wikiloc, Maps, Agenda et WhatsApp',
    helpModalTitle: 'Connectivité & Intégrations',
    helpModalSubtitle: 'Standards ouverts, sans compte ni mot de passe.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin & OsmAnd',
        body: 'Sans fichier .gpx : touchez « Partager » depuis une trace Wikiloc, Komoot, AllTrails ou Maps et choisissez MoonWalker. La pastille rouge active le Mode Trace liée pour comparer les nuits du calendrier et enregistrer la sortie avec son lien.\n\nAvec un fichier .gpx : importez-le dans Parcours pour obtenir distance, dénivelé (+D m), durée et profil altimétrique.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd & Apple Plans',
        body: 'Chaque lieu dans Lieux dispose du bouton gratuit « Itinéraire » vers votre app GPS.',
      },
      {
        title: '3. Google Calendar, Apple Calendar & Outlook',
        body: 'Sorties (.ics) : choisissez le départ (Fenêtre Optimale ou simulateur), la durée et deux rappels (veille + jour même) avec lien de la trace.\n\nCalendrier vivant (webcal:// · Pro) : 2 ans d’éclipses et super-lunes synchronisés automatiquement.',
      },
      {
        title: '4. WhatsApp, Telegram & Instagram Stories',
        body: 'Cartes visuelles 4:5 (gratuit) ou Stories 9:16 (Pro) avec profil et lien interactif + bouton sécurité gratuit « Envoyer mon GPS » dans Parcours.',
      },
    ],
    helpCloseBtn: 'Compris',
    feelsLikeLabel: 'Ressenti',
    feelsLikeShort: 'Ress.',
    humidityLabel: 'Humidité',
    humidityShort: 'hum.',
    windFromLabel: 'Vent du',
  },
  de: {
    linkedPillPrefix: 'Route',
    linkedOpenExternal: (s) => `In ${s} öffnen`,
    linkedPickNightBtn: 'Nacht wählen',
    linkedSaveCalBtn: 'Kalender',
    linkedAttachGpxBtn: '.gpx anfügen (Profil)',
    linkedLocationApproxHint: 'Ort aus Titel geschätzt · jederzeit anpassbar.',
    linkedAdjustLocationBtn: 'Anpassen',
    linkedCloseAria: 'Verknüpfte Route schließen',
    linkedModeSubtitle: 'Routenplanung aktiv · wähle Nächte im Kalender oder Start',

    calModalTitle: 'Tour im Kalender speichern',
    calStartSection: 'Startzeit',
    calStartOptimal: 'Optimales Fenster',
    calStartSimulator: 'Simulator-Position',
    calPickStartPrompt: 'Startzeit wählen',
    calDurationSection: 'Dauer der Tour',
    calRemindersSection: 'Erinnerungen',
    calReminderDayBefore: 'Am Vortag erinnern (24 Std. vorher)',
    calReminderSameDay: 'Am selben Tag:',
    calReminderNone: 'Keine',
    calIncludesLink: (s) => `Enthält direkten ${s}-Link`,
    calSaveBtn: 'Im Kalender speichern',
    calSavedToast: '.ics-Termin gespeichert',

    helpRowTitle: 'Hilfe zu Konnektivität & Apps',
    helpRowDesc: 'MoonWalker mit Wikiloc, Komoot, Maps, Kalender & WhatsApp nutzen',
    helpModalTitle: 'Konnektivität & Integrationen',
    helpModalSubtitle: 'Offene Standards – ohne Konto, Passwort oder Tracking.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin & OsmAnd',
        body: 'Ohne .gpx-Datei: Tippe in Wikiloc, Komoot, AllTrails oder Google Maps auf „Teilen“ und wähle MoonWalker. Die rote Leiste aktiviert die Routenplanung für beliebige Kalenderdaten inklusive Original-Link.\n\nMit .gpx-Datei: In Route importieren (oder in Android direkt mit MoonWalker öffnen) für Distanz, Höhenmeter, Dauer und Höhenprofil.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd & Apple Karten',
        body: 'In Orte startet „Route starten“ (gratis) direkt deine Navigations-App zum Ausgangspunkt.',
      },
      {
        title: '3. Google Calendar, Apple Calendar & Outlook',
        body: 'Einzeltermine (.ics) mit Wahl zwischen Optimalem Fenster oder Simulator-Zeit, Dauer und 2 Erinnerungen (Vortag + Tourtag) samt Routen-Link.\n\nLive-Kalender (webcal:// · Pro): 2 Jahre Finsternisse & Supermonde automatisch im Kalender.',
      },
      {
        title: '4. WhatsApp, Telegram & Instagram Stories',
        body: 'Visuelle Mond-Karten (4:5 gratis; 9:16 Stories in Pro, mit Höhenprofil bei .gpx) samt Deep-Link + kostenloser Sicherheits-Button „GPS senden“ in Route.',
      },
    ],
    helpCloseBtn: 'Verstanden',
    feelsLikeLabel: 'Gefühlt',
    feelsLikeShort: 'Gef.',
    humidityLabel: 'Luftfeuchtigkeit',
    humidityShort: 'Feuchte',
    windFromLabel: 'Wind aus',
  },
  no: {
    linkedPillPrefix: 'Rute',
    linkedOpenExternal: (s) => `Åpne i ${s}`,
    linkedPickNightBtn: 'Velg natt',
    linkedSaveCalBtn: 'Kalender',
    linkedAttachGpxBtn: 'Legg til .gpx',
    linkedLocationApproxHint: 'Sted anslått fra tittel · kan justeres.',
    linkedAdjustLocationBtn: 'Juster',
    linkedCloseAria: 'Lukk koblet rute',
    linkedModeSubtitle: 'Planlegger rute · bytt dato i Hjem eller 7d/Mnd',

    calModalTitle: 'Lagre tur i kalender',
    calStartSection: 'Starttid',
    calStartOptimal: 'Optimalt vindu',
    calStartSimulator: 'Simulatorposisjon',
    calPickStartPrompt: 'Velg starttid',
    calDurationSection: 'Varighet',
    calRemindersSection: 'Påminnelser',
    calReminderDayBefore: 'Dagen før (24 t før)',
    calReminderSameDay: 'Samme dag:',
    calReminderNone: 'Ingen',
    calIncludesLink: (s) => `Inkluderer direkte lenke til ${s}`,
    calSaveBtn: 'Lagre i kalender',
    calSavedToast: '.ics-hendelse lagret',

    helpRowTitle: 'Hjelp til tilkobling og apper',
    helpRowDesc: 'Slik bruker du MoonWalker med Wikiloc, Maps, Kalender og WhatsApp',
    helpModalTitle: 'Tilkobling og integrasjoner',
    helpModalSubtitle: 'Åpne standarder uten konto eller innlogging.',
    helpSections: [
      {
        title: '1. Wikiloc, Komoot, AllTrails, Garmin & OsmAnd',
        body: 'Del en rute direkte til MoonWalker via «Del»-menyen uten .gpx, eller importer .gpx i Rute for avstand, høydemeter og høydeprofil.',
      },
      {
        title: '2. Google Maps, Waze, OsmAnd & Apple Maps',
        body: 'Gratis «Veibeskrivelse»-knapp på hvert sted i Steder.',
      },
      {
        title: '3. Google Calendar, Apple Calendar & Outlook',
        body: 'Lagre turer (.ics) med to varsler og rutelenke, eller abonner på live webcal:// (Pro) i Efemerider.',
      },
      {
        title: '4. WhatsApp, Telegram & Instagram Stories',
        body: 'Del månekort (4:5 gratis; 9:16 Pro) med dyplenke + gratis «Send min GPS»-sikkerhetsknapp i Rute.',
      },
    ],
    helpCloseBtn: 'Forstått',
    feelsLikeLabel: 'Føles som',
    feelsLikeShort: 'Føles',
    humidityLabel: 'Luftfuktighet',
    humidityShort: 'fukt.',
    windFromLabel: 'Vind fra',
  },
  zh: {
    linkedPillPrefix: '路线',
    linkedOpenExternal: (s) => `在 ${s} 中打开`,
    linkedPickNightBtn: '选择日期',
    linkedSaveCalBtn: '日历',
    linkedAttachGpxBtn: '添加 .gpx 剖面',
    linkedLocationApproxHint: '根据名称推测的位置，可随时调整。',
    linkedAdjustLocationBtn: '调整',
    linkedCloseAria: '退出关联路线模式',
    linkedModeSubtitle: '正在规划路线 · 在首页或月历切换日期对比月光',

    calModalTitle: '保存到日历',
    calStartSection: '出发时间',
    calStartOptimal: '最佳窗口起点',
    calStartSimulator: '模拟器当前时间',
    calPickStartPrompt: '请选择出发时间',
    calDurationSection: '徒步时长',
    calRemindersSection: '行程提醒',
    calReminderDayBefore: '前一天提醒（提前24小时）',
    calReminderSameDay: '当天提前提醒：',
    calReminderNone: '不提醒',
    calIncludesLink: (s) => `包含 ${s} 原始链接`,
    calSaveBtn: '保存到日历',
    calSavedToast: '已下载 .ics 日程',

    helpRowTitle: '互联与集成帮助',
    helpRowDesc: '了解如何与 Wikiloc、地图、日历和 WhatsApp 联动',
    helpModalTitle: '互联与第三方集成',
    helpModalSubtitle: '基于开放标准，无需注册账号或密码。',
    helpSections: [
      {
        title: '1. Wikiloc、Komoot、AllTrails、Garmin 与 OsmAnd',
        body: '无需 .gpx：在 Wikiloc/Komoot/地图中点击“分享”并选择 MoonWalker，顶部红色胶囊开启关联路线模式，可跨日期比选月夜并附原链接存日历；也可导入 .gpx 生成海拔剖面图。',
      },
      {
        title: '2. Google Maps / 高德 / OsmAnd / Apple 地图',
        body: '在“地点”中一键点击“导航前往”（完全免费）直达徒步起点。',
      },
      {
        title: '3. Google 日历、Apple 日历与 Outlook',
        body: '支持双提醒（前一天+当天）和路线链接的 .ics 导出，以及星历页的 webcal:// 实时订阅（Pro）。',
      },
      {
        title: '4. WhatsApp、Telegram 与 Instagram Stories',
        body: '生成含真实月相与海拔剖面的分享卡片（4:5 免费 / 9:16 Pro）及互动深链，并在路线页免费提供“发送我的 GPS”安全按钮。',
      },
    ],
    helpCloseBtn: '知道了',
    feelsLikeLabel: '体感温度',
    feelsLikeShort: '体感',
    humidityLabel: '湿度',
    humidityShort: '湿度',
    windFromLabel: '风向来自',
  },
  ja: {
    linkedPillPrefix: 'ルート',
    linkedOpenExternal: (s) => `${s} で開く`,
    linkedPickNightBtn: '日程を選ぶ',
    linkedSaveCalBtn: 'カレンダー',
    linkedAttachGpxBtn: '.gpx追加 (断面)',
    linkedLocationApproxHint: 'ルート名から位置を推定しました。必要に応じて調整できます。',
    linkedAdjustLocationBtn: '調整',
    linkedCloseAria: 'ルート連携モードを終了',
    linkedModeSubtitle: 'ルート計画中 · ホームや月間カレンダーで日程を比較できます',

    calModalTitle: 'カレンダーに保存',
    calStartSection: '開始時刻',
    calStartOptimal: '最適ウィンドウ',
    calStartSimulator: 'シミュレーター時刻',
    calPickStartPrompt: '開始時刻を選択',
    calDurationSection: '行動時間',
    calRemindersSection: 'リマインダー通知',
    calReminderDayBefore: '前日に通知（24時間前）',
    calReminderSameDay: '当日の事前通知：',
    calReminderNone: 'なし',
    calIncludesLink: (s) => `${s} のルートURLを同梱`,
    calSaveBtn: 'カレンダーに保存',
    calSavedToast: '.ics を保存しました',

    helpRowTitle: '連携・接続ガイド',
    helpRowDesc: 'Wikiloc・地図・カレンダー・WhatsApp との連携方法',
    helpModalTitle: '外部アプリ連携ガイド',
    helpModalSubtitle: 'オープン規格で連携。アカウント登録やパスワード不要です。',
    helpSections: [
      {
        title: '1. Wikiloc・Komoot・AllTrails・Garmin・OsmAnd',
        body: '.gpx 不要：各アプリの「共有」から MoonWalker を選ぶと赤いルート連携バーが起動し、別の日程の月光条件を比較して元リンク付きで予定保存できます。.gpx を読み込めば標高グラフも描画されます。',
      },
      {
        title: '2. Google マップ・Waze・OsmAnd・Apple マップ',
        body: '「場所」タブの「経路案内」（無料）で登山口までワンタップ起動します。',
      },
      {
        title: '3. Google カレンダー・Apple カレンダー・Outlook',
        body: '前日＋当日の2段階通知とルートURL入りの .ics 保存に加え、天文タブの webcal:// ライブ購読（Pro）に対応します。',
      },
      {
        title: '4. WhatsApp・Telegram・Instagram ストーリーズ',
        body: '月相＋標高グラフ付き共有カード（4:5 無料 / 9:16 Pro）とディープリンク、さらにルートタブの無料「GPS位置を送信」安全機能を搭載。',
      },
    ],
    helpCloseBtn: '閉じる',
    feelsLikeLabel: '体感温度',
    feelsLikeShort: '体感',
    humidityLabel: '湿度',
    humidityShort: '湿度',
    windFromLabel: '風向',
  },
};

export function getV17Strings(lang: AppLanguage): V17Strings {
  return V17_STRINGS[lang] ?? V17_STRINGS.es;
}
