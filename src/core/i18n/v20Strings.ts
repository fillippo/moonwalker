/**
 * Textos multiidioma (8 idiomas) para MoonWalker v1.1.1:
 * - Guía de iniciación nocturna (10 consejos prácticos de campo y adaptación visual)
 * - Flujo de exportación/compartición de .gpx en 1 toque
 * - Análisis de zonas frondosas (bosque/cubierta arbórea) y derivadas de pendiente por 3 tercios
 */

import type { AppLanguage } from '@/core/i18n/translations';

export interface NightTipItem {
  readonly title: string;
  readonly body: string;
}

export interface V20Strings {
  // Guía de iniciación nocturna
  readonly guideRowTitle: string;
  readonly guideRowDesc: string;
  readonly guideModalTitle: string;
  readonly guideModalSubtitle: string;
  readonly guideCloseBtn: string;
  readonly guideTips: readonly NightTipItem[];

  // Descubrimiento GPX + Bosque/Pendientes (4 puntos de contacto)
  readonly gpxOneTapHelpTitle: string;
  readonly gpxOneTapSteps: readonly string[];
  readonly bannerAnalyzeGpxBtn: string;
  readonly bannerGpxOneTapHint: string;
  readonly shareGpxUpsellHint: string;
  readonly shareGpxLoadBtn: string;
  readonly plannerGpxChipCanopy: string;
  readonly plannerGpxChipSlope: string;
  readonly plannerGpxChipCard: string;
  readonly plannerGpxOneTapHint: string;
  readonly plannerTerrainProLock: string;

  // Etiquetas del análisis de terreno (bosque + pendientes)
  readonly terrainCardTitle: string;
  readonly terrainLoading: string;
  readonly terrainCanopyDense: string;
  readonly terrainCanopyMixed: string;
  readonly terrainCanopyOpen: string;
  readonly terrainCanopyUnknown: string;
  readonly terrainAreaSummary: (pct: number) => string;
  readonly terrainThirdsPrefix: string;
  readonly terrainThirdNames: readonly [string, string, string];
  readonly terrainHeadlampUseAt: (thirdsLabel: string) => string;
  readonly terrainSteepClimb: (pct: number, where: string) => string;
  readonly terrainSteepDescent: (pct: number, where: string) => string;
  readonly terrainAvgDemand: (gainM: number, km: number, avgPct: number) => string;
  readonly terrainCanopyNote: string;
  readonly cardTerrainBadge: string;

  // Modal breve de Calendario Vivo de Efemérides
  readonly liveCalModalTitle: string;
  readonly liveCalModalDesc: (place: string) => string;
  readonly liveCalImportIcsBtn: string;
  readonly liveCalImportDone: string;
  readonly liveCalSubscribeBtn: string;
  readonly liveCalAndroidHint: string;
}

export const V20_STRINGS: Record<AppLanguage, V20Strings> = {
  es: {
    guideRowTitle: 'Guía de iniciación nocturna',
    guideRowDesc: '10 consejos prácticos para tus primeras salidas bajo la Luna',
    guideModalTitle: 'Guía de iniciación nocturna',
    guideModalSubtitle: 'Claves reales de montaña, visión nocturna y seguridad para empezar con confianza.',
    guideCloseBtn: 'Entendido',
    guideTips: [
      {
        title: '1. Sal acompañado las primeras veces',
        body: 'Idealmente con alguien que ya tenga experiencia caminando de noche y en una ruta que conozcas bien de día.',
      },
      {
        title: '2. Empieza 30–45 min antes del anochecer',
        body: 'La visión nocturna humana tarda entre 20 y 35 minutos en adaptarse; comenzar con la caída natural de la luz hace la transición cómoda y gradual.',
      },
      {
        title: '3. Bosque y barrancos ≠ cielo abierto',
        body: 'La luminosidad estimada asume cielo despejado: bajo árboles frondosos, pinares cerrados o laderas en sombra necesitarás frontal aunque la Luna esté alta.',
      },
      {
        title: '4. Usa luz roja o potencia mínima al encender el frontal',
        body: 'Un destello de luz blanca fuerte de 2 segundos borra 25 minutos de adaptación nocturna y te deja con menos visión fuera del haz.',
      },
      {
        title: '5. Aprovecha la visión periférica en tramos oscuros',
        body: 'En los bordes de la retina se concentran los bastones sensibles a la penumbra: mirar unos grados de reojo hacia un obstáculo mejora mucho la percepción de siluetas.',
      },
      {
        title: '6. Lleva una capa extra para el frío nocturno',
        body: 'Sin radiación solar y con inversión térmica en fondos de valle, la temperatura y la sensación térmica (ST) caen rápido al parar.',
      },
      {
        title: '7. Ritmo 20–30 % más pausado y bastones',
        body: 'De noche disminuye la percepción de profundidad en raíces, escalones y piedra suelta; acortar la zancada y usar bastones evita torceduras.',
      },
      {
        title: '8. Batería, frontal de reserva y aviso a terceros',
        body: 'El frío reduce la autonomía de baterías y móvil; lleva repuesto, usa modo avión sin cobertura (MoonWalker funciona offline) y avisa de tu ruta y hora de regreso.',
      },
      {
        title: '9. Vigila de dónde viene la luz lunar',
        body: 'Caminar con una Luna baja justo a tu espalda proyecta tu propia sombra sobre los pies y resta visibilidad respecto a llevarla alta o lateral.',
      },
      {
        title: '10. Respeta la fauna y el silencio de la noche',
        body: 'Evita enfocar animales con luz blanca intensa, camina en silencio y mantente siempre dentro de los senderos marcados.',
      },
    ],
    gpxOneTapHelpTitle: '5. Bosque y pendientes por tramos (.gpx en 1 toque · Pro)',
    gpxOneTapSteps: [
      'En Wikiloc, Komoot, OsmAnd, Garmin o WhatsApp toca «Exportar» o «Compartir .gpx».',
      'Elige MoonWalker directamente en el menú de compartir del móvil (sin buscar archivos en carpetas).',
      'MoonWalker analiza automáticamente el bosque real (satélite 10m) y las pendientes fuertes en los 3 tercios de la ruta y los añade a tu tarjeta compartida.',
    ],
    bannerAnalyzeGpxBtn: 'Analizar bosque y pendientes (.gpx)',
    bannerGpxOneTapHint: 'O comparte cualquier .gpx desde tu app GPS / WhatsApp → MoonWalker en 1 toque.',
    shareGpxUpsellHint: 'Añade el .gpx para incluir análisis de bosque y pendientes en la tarjeta',
    shareGpxLoadBtn: 'Cargar .gpx',
    plannerGpxChipCanopy: 'Bosque por tercios',
    plannerGpxChipSlope: 'Pendientes clave',
    plannerGpxChipCard: 'Tarjeta enriquecida',
    plannerGpxOneTapHint: 'Truco sin carpetas: comparte cualquier .gpx desde OsmAnd, Wikiloc o WhatsApp → MoonWalker.',
    plannerTerrainProLock: 'El análisis de zonas frondosas (bosque) y pendientes técnicas por tercios está incluido en MoonWalker Pro.',
    terrainCardTitle: 'Terreno, bosque y pendientes',
    terrainLoading: 'Analizando cubierta arbórea de la ruta…',
    terrainCanopyDense: 'tapado (bosque)',
    terrainCanopyMixed: 'mixto',
    terrainCanopyOpen: 'despejado',
    terrainCanopyUnknown: 'sin datos',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Entorno predominantemente boscoso (~${pct}% arbolado): usa frontal en tramos cubiertos.`
        : pct >= 25
          ? `Entorno mixto (~${pct}% arbolado): alternará claros con zonas de sombra.`
          : `Entorno mayormente despejado (~${pct}% arbolado): buena exposición a la luz lunar.`,
    terrainThirdsPrefix: 'Bosque por tramos',
    terrainThirdNames: ['1.er tercio', '2.º tercio', '3.er tercio'],
    terrainHeadlampUseAt: (where) => `Usa frontal en ${where} (arbolado denso reduce la luz lunar).`,
    terrainSteepClimb: (pct, where) => `Subida exigente (+${pct}%) en ${where}.`,
    terrainSteepDescent: (pct, where) => `Descenso pronunciado (-${pct}%) en ${where}: frontal activo por seguridad.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Exigencia media: +${gainM} m en ${km} km (~${avgPct}% pendiente media).`,
    terrainCanopyNote: 'Cubierta arbórea orientativa por satélite (ESA WorldCover 10m) · lleva siempre frontal.',
    cardTerrainBadge: 'TERRENO Y BOSQUE',
    liveCalModalTitle: 'Calendario vivo de efemérides',
    liveCalModalDesc: (place) =>
      `Incluye los próximos 2 años de eclipses solares locales, eclipses lunares, superlunas, lluvias de estrellas y estaciones para ${place}.`,
    liveCalImportIcsBtn: 'Importar próximos 2 años (.ics)',
    liveCalImportDone: 'Archivo .ics listo para abrir en tu calendario',
    liveCalSubscribeBtn: 'Suscripción automática (webcal)',
    liveCalAndroidHint:
      'En iPhone/Mac se suscribe en 1 toque. En Android, Google Calendar no abre enlaces webcal desde el móvil: usa «Importar .ics» o pega el enlace copiado en Google Calendar web → Otros calendarios (+) → Desde URL.',
  },
  ca: {
    guideRowTitle: 'Guia d’iniciació nocturna',
    guideRowDesc: '10 consells pràctics per a les teves primeres sortides sota la Lluna',
    guideModalTitle: 'Guia d’iniciació nocturna',
    guideModalSubtitle: 'Claus reals de muntanya, visió nocturna i seguretat per començar amb confiança.',
    guideCloseBtn: 'Entesos',
    guideTips: [
      {
        title: '1. Surt acompanyat els primers cops',
        body: 'Idealment amb algú amb experiència caminant de nit i per una ruta que ja coneguis bé de dia.',
      },
      {
        title: '2. Comença 30–45 min abans del capvespre',
        body: 'La visió nocturna humana triga 20–35 min a adaptar-se; sortir amb la caiguda natural de la llum fa la transició suau.',
      },
      {
        title: '3. Bosc i barrancs ≠ cel obert',
        body: 'La lluminositat estimada pressuposa terreny obert; sota arbres densos o obagues necessitaràs frontal encara que la Lluna sigui alta.',
      },
      {
        title: '4. Fes servir llum vermella o mínima al frontal',
        body: 'Un flaix de llum blanca forta de 2 segons esborra 25 minuts d’adaptació nocturna.',
      },
      {
        title: '5. Aprofita la visió perifèrica en trams foscos',
        body: 'Mirar uns graus de reüll cap a una pedra o trencall activa els bastons de la retina i distingeix millor les siluetes.',
      },
      {
        title: '6. Porta una capa extra pel fred nocturn',
        body: 'Sense sol i amb inversió tèrmica a fons de vall, la temperatura i la sensació tèrmica (ST) baixen de cop en aturar-te.',
      },
      {
        title: '7. Ritme un 20–30 % més pausat i bastons',
        body: 'De nit es perd percepció de profunditat en arrels, graons i pedra solta; escurçar la passa evita torçades.',
      },
      {
        title: '8. Bateria, frontal de reserva i avís previ',
        body: 'El fred redueix l’autonomia; porta recanvi, mode avió sense cobertura (MoonWalker funciona offline) i avisa de la ruta i hora de tornada.',
      },
      {
        title: '9. Vigila d’on ve la llum lunar',
        body: 'Una Lluna baixa a l’esquena projecta la teva pròpia ombra sobre el camí i redueix la visibilitat útil.',
      },
      {
        title: '10. Respecta la fauna i el silenci nocturn',
        body: 'Evita enlluernar animals amb llum blanca intensa i mantén-te sempre dins dels senders marcats.',
      },
    ],
    gpxOneTapHelpTitle: '5. Bosc i pendents per trams (.gpx en 1 toc · Pro)',
    gpxOneTapSteps: [
      'A Wikiloc, Komoot, OsmAnd, Garmin o WhatsApp toca «Exportar» o «Compartir .gpx».',
      'Tria MoonWalker directament al menú de compartir del mòbil (sense buscar fitxers a carpetes).',
      'MoonWalker analitza automàticament el bosc real (satèl·lit 10m) i les pendents fortes en 3 terços i les afegeix a la targeta compartida.',
    ],
    bannerAnalyzeGpxBtn: 'Analitzar bosc i pendents (.gpx)',
    bannerGpxOneTapHint: 'O comparteix qualsevol .gpx des de la teva app GPS / WhatsApp → MoonWalker en 1 toc.',
    shareGpxUpsellHint: 'Afegeix el .gpx per incloure anàlisi de bosc i pendents a la targeta',
    shareGpxLoadBtn: 'Carregar .gpx',
    plannerGpxChipCanopy: 'Bosc per terços',
    plannerGpxChipSlope: 'Pendents clau',
    plannerGpxChipCard: 'Targeta enriquida',
    plannerGpxOneTapHint: 'Truc sense carpetes: comparteix qualsevol .gpx des d’OsmAnd, Wikiloc o WhatsApp → MoonWalker.',
    plannerTerrainProLock: 'L’anàlisi de zones frondoses (bosc) i pendents tècniques per terços està inclòs a MoonWalker Pro.',
    terrainCardTitle: 'Terreny, bosc i pendents',
    terrainLoading: 'Analitzant coberta arbòria de la ruta…',
    terrainCanopyDense: 'tapat (bosc)',
    terrainCanopyMixed: 'mixt',
    terrainCanopyOpen: 'obert',
    terrainCanopyUnknown: 'sense dades',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Entorn predominantment boscos (~${pct}% arbrat): usa frontal en trams coberts.`
        : pct >= 25
          ? `Entorn mixt (~${pct}% arbrat): alternarà clarianes i zones d’ombra.`
          : `Entorn majoritàriament obert (~${pct}% arbrat): bona exposició a la llum lunar.`,
    terrainThirdsPrefix: 'Bosc per trams',
    terrainThirdNames: ['1r terç', '2n terç', '3r terç'],
    terrainHeadlampUseAt: (where) => `Fes servir frontal a ${where} (l’arbrat dens redueix la llum lunar).`,
    terrainSteepClimb: (pct, where) => `Pujada exigent (+${pct}%) a ${where}.`,
    terrainSteepDescent: (pct, where) => `Descens pronunciat (-${pct}%) a ${where}: frontal actiu per seguretat.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Exigència mitjana: +${gainM} m en ${km} km (~${avgPct}% pendent mitjà).`,
    terrainCanopyNote: 'Coberta arbòria orientativa per satèl·lit (ESA WorldCover 10m) · porta sempre frontal.',
    cardTerrainBadge: 'TERRENY I BOSC',
    liveCalModalTitle: 'Calendari viu d’efemèrides',
    liveCalModalDesc: (place) =>
      `Inclou els pròxims 2 anys d’eclipsis solars locals, eclipsis lunars, superllunes, pluges d’estrelles i estacions per a ${place}.`,
    liveCalImportIcsBtn: 'Importar pròxims 2 anys (.ics)',
    liveCalImportDone: 'Fitxer .ics llest per obrir al teu calendari',
    liveCalSubscribeBtn: 'Subscripció automàtica (webcal)',
    liveCalAndroidHint:
      'A iPhone/Mac se subscriu en 1 toc. A Android, Google Calendar no obre webcal al mòbil: fes servir «Importar .ics» o enganxa l’enllaç copiat a Google Calendar web → Altres calendaris (+) → Des d’URL.',
  },
  en: {
    guideRowTitle: 'Night Hiking Starter Guide',
    guideRowDesc: '10 practical field tips for your first walks under the Moon',
    guideModalTitle: 'Night Hiking Starter Guide',
    guideModalSubtitle: 'Real mountain, dark-adaptation & safety essentials to start with confidence.',
    guideCloseBtn: 'Got it',
    guideTips: [
      {
        title: '1. Go with experienced company first',
        body: 'Walk your first nights with someone experienced in night hiking and on a trail you already know well in daylight.',
      },
      {
        title: '2. Start 30–45 min before dusk',
        body: 'Human dark adaptation takes 20–35 minutes; starting as daylight fades lets your eyes adjust naturally.',
      },
      {
        title: '3. Woods & ravines ≠ open sky',
        body: 'Calculated light assumes an open sky: under dense forest canopy or shaded slopes you will need a headlamp even under a high Moon.',
      },
      {
        title: '4. Use red light or low beam on your headlamp',
        body: 'Just 2 seconds of bright white light wipes out 25 minutes of night vision adaptation.',
      },
      {
        title: '5. Use peripheral vision in dark patches',
        body: 'Rods cluster outside the center of your eye: glancing slightly off-center makes trail obstacles and turns easier to spot.',
      },
      {
        title: '6. Pack an extra warm layer',
        body: 'Without solar warmth and with valley inversions, temperature and feels-like (FL) drop sharply as soon as you stop.',
      },
      {
        title: '7. Walk 20–30% slower & bring poles',
        body: 'Depth perception flattens at night over roots, steps and loose rock; shorter strides and trekking poles prevent slips.',
      },
      {
        title: '8. Spare battery, backup light & share your plan',
        body: 'Cold drains batteries fast; carry spares, use airplane mode offline (MoonWalker works 100% offline) and tell someone your route and return time.',
      },
      {
        title: '9. Watch the Moon’s direction',
        body: 'A low Moon directly behind you casts your own shadow across your feet, reducing usable trail visibility.',
      },
      {
        title: '10. Respect wildlife & night silence',
        body: 'Avoid shining bright white beams at animals, keep noise low and always stay on marked paths.',
      },
    ],
    gpxOneTapHelpTitle: '5. Forest Canopy & Slopes by Thirds (1-tap .gpx · Pro)',
    gpxOneTapSteps: [
      'In Wikiloc, Komoot, OsmAnd, Garmin or WhatsApp tap "Export" or "Share .gpx".',
      'Pick MoonWalker right from your phone’s Share menu (no digging through file folders).',
      'MoonWalker analyzes real satellite tree cover (10m) and steep grades across all 3 route thirds and adds them to your share card.',
    ],
    bannerAnalyzeGpxBtn: 'Analyze forest & slopes (.gpx)',
    bannerGpxOneTapHint: 'Or share any .gpx from your GPS app / WhatsApp → MoonWalker in 1 tap.',
    shareGpxUpsellHint: 'Add the .gpx to include forest canopy & slope warnings on the card',
    shareGpxLoadBtn: 'Load .gpx',
    plannerGpxChipCanopy: 'Forest by thirds',
    plannerGpxChipSlope: 'Key slopes',
    plannerGpxChipCard: 'Rich share card',
    plannerGpxOneTapHint: 'No file folders needed: share any .gpx from OsmAnd, Wikiloc or WhatsApp → MoonWalker.',
    plannerTerrainProLock: 'Forest canopy & steep slope breakdown by thirds is included in MoonWalker Pro.',
    terrainCardTitle: 'Terrain, forest & slopes',
    terrainLoading: 'Analyzing route tree canopy…',
    terrainCanopyDense: 'wooded (canopy)',
    terrainCanopyMixed: 'mixed',
    terrainCanopyOpen: 'open sky',
    terrainCanopyUnknown: 'no data',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Mostly wooded surroundings (~${pct}% tree cover): use a headlamp under canopy.`
        : pct >= 25
          ? `Mixed surroundings (~${pct}% tree cover): alternating clearings and shade.`
          : `Mostly open terrain (~${pct}% tree cover): strong moonlight exposure.`,
    terrainThirdsPrefix: 'Canopy by thirds',
    terrainThirdNames: ['1st third', 'middle third', 'final third'],
    terrainHeadlampUseAt: (where) => `Use your headlamp in ${where} (dense trees block moonlight).`,
    terrainSteepClimb: (pct, where) => `Steep climb (+${pct}%) in ${where}.`,
    terrainSteepDescent: (pct, where) => `Steep descent (-${pct}%) in ${where}: keep headlamp on for footing.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Avg effort: +${gainM} m over ${km} km (~${avgPct}% avg grade).`,
    terrainCanopyNote: 'Indicative satellite tree cover (ESA WorldCover 10m) · always carry a headlamp.',
    cardTerrainBadge: 'TERRAIN & CANOPY',
    liveCalModalTitle: 'Live Ephemerides Calendar',
    liveCalModalDesc: (place) =>
      `Includes the next 2 years of local solar eclipses, lunar eclipses, supermoons, major meteor showers & seasons for ${place}.`,
    liveCalImportIcsBtn: 'Import next 2 years (.ics)',
    liveCalImportDone: '.ics file ready to open in your calendar app',
    liveCalSubscribeBtn: 'Auto-updating subscription (webcal)',
    liveCalAndroidHint:
      'iPhone/Mac subscribes in 1 tap. On Android, Google Calendar mobile does not open webcal links directly: use "Import .ics" or paste the copied link in Google Calendar web → Other calendars (+) → From URL.',
  },
  fr: {
    guideRowTitle: 'Guide d’initiation nocturne',
    guideRowDesc: '10 conseils pratiques pour vos premières sorties sous la Lune',
    guideModalTitle: 'Guide d’initiation nocturne',
    guideModalSubtitle: 'Essentiels de montagne, vision nocturne et sécurité pour débuter sereinement.',
    guideCloseBtn: 'Compris',
    guideTips: [
      {
        title: '1. Sortez accompagné les premières fois',
        body: 'Idéalement avec une personne habituée à la marche nocturne et sur un sentier que vous connaissez déjà de jour.',
      },
      {
        title: '2. Partez 30–45 min avant la tombée de la nuit',
        body: 'La vision nocturne demande 20 à 35 minutes d’adaptation ; débuter au crépuscule rend la transition naturelle.',
      },
      {
        title: '3. Forêt et ravins ≠ ciel dégagé',
        body: 'La luminosité suppose un ciel ouvert : sous couvert forestier dense ou versant à l’ombre, la frontale reste indispensable.',
      },
      {
        title: '4. Privilégiez la lumière rouge ou faible',
        body: 'Deux secondes de lumière blanche intense effacent 25 minutes d’adaptation nocturne.',
      },
      {
        title: '5. Utilisez la vision périphérique',
        body: 'Regarder légèrement à côté d’un obstacle sollicite les bâtonnets de la rétine et révèle mieux les silhouettes.',
      },
      {
        title: '6. Prévoyez une couche chaude supplémentaire',
        body: 'La température et le ressenti chutent vite à l’arrêt et dans les fonds de vallée.',
      },
      {
        title: '7. Allure réduite de 20–30 % et bâtons',
        body: 'De nuit, la perception du relief diminue sur racines et pierres ; des pas courts et des bâtons sécurisent la marche.',
      },
      {
        title: '8. Batterie de secours, frontale et itinéraire partagé',
        body: 'Le froid épuise les batteries ; prévoyez du secours, activez le mode avion hors réseau et prévenez un proche.',
      },
      {
        title: '9. Observez la direction de la Lune',
        body: 'Une Lune basse dans votre dos projette votre ombre sur vos pas et réduit la lisibilité du sol.',
      },
      {
        title: '10. Respectez la faune et le calme nocturne',
        body: 'Évitez d’éblouir les animaux en lumière blanche et restez sur les sentiers balisés.',
      },
    ],
    gpxOneTapHelpTitle: '5. Forêt et pentes par tiers (.gpx en 1 geste · Pro)',
    gpxOneTapSteps: [
      'Dans Wikiloc, Komoot, OsmAnd ou WhatsApp, touchez « Exporter » ou « Partager .gpx ».',
      'Choisissez MoonWalker directement dans le menu de partage (sans gérer de dossiers).',
      'MoonWalker analyse le couvert forestier satellite (10m) et les pentes raides sur 3 tiers et enrichit votre carte.',
    ],
    bannerAnalyzeGpxBtn: 'Analyser forêt et pentes (.gpx)',
    bannerGpxOneTapHint: 'Ou partagez un .gpx depuis votre app GPS / WhatsApp → MoonWalker en 1 geste.',
    shareGpxUpsellHint: 'Ajoutez le .gpx pour inclure forêt et pentes sur la carte',
    shareGpxLoadBtn: 'Charger .gpx',
    plannerGpxChipCanopy: 'Forêt par tiers',
    plannerGpxChipSlope: 'Pentes clés',
    plannerGpxChipCard: 'Carte enrichie',
    plannerGpxOneTapHint: 'Astuce sans dossiers : partagez un .gpx depuis OsmAnd, Wikiloc ou WhatsApp → MoonWalker.',
    plannerTerrainProLock: 'L’analyse du couvert forestier et des pentes techniques par tiers est réservée à MoonWalker Pro.',
    terrainCardTitle: 'Terrain, forêt et pentes',
    terrainLoading: 'Analyse du couvert forestier…',
    terrainCanopyDense: 'boisé (couvert)',
    terrainCanopyMixed: 'mixte',
    terrainCanopyOpen: 'dégagé',
    terrainCanopyUnknown: 'sans données',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Secteur très boisé (~${pct}% d’arbres) : frontale nécessaire sous couvert.`
        : pct >= 25
          ? `Secteur mixte (~${pct}% d’arbres) : alternance de clairières et d’ombre.`
          : `Secteur plutôt dégagé (~${pct}% d’arbres) : bonne exposition lunaire.`,
    terrainThirdsPrefix: 'Couvert par tiers',
    terrainThirdNames: ['1er tiers', '2e tiers', '3e tiers'],
    terrainHeadlampUseAt: (where) => `Allumez la frontale sur ${where} (forêt dense).`,
    terrainSteepClimb: (pct, where) => `Montée raide (+${pct}%) sur ${where}.`,
    terrainSteepDescent: (pct, where) => `Descente prononcée (-${pct}%) sur ${where} : frontale recommandée.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Effort moyen : +${gainM} m sur ${km} km (~${avgPct}% pente moy.).`,
    terrainCanopyNote: 'Couvert forestier indicatif par satellite (ESA WorldCover 10m) · gardez une frontale.',
    cardTerrainBadge: 'TERRAIN & FORÊT',
    liveCalModalTitle: 'Calendrier vivant d’éphémérides',
    liveCalModalDesc: (place) =>
      `Inclut 2 ans d’éclipses solaires locales, éclipses lunaires, super lunes, pluies d’étoiles filantes et saisons pour ${place}.`,
    liveCalImportIcsBtn: 'Importer 2 ans (.ics)',
    liveCalImportDone: 'Fichier .ics prêt pour votre calendrier',
    liveCalSubscribeBtn: 'Abonnement automatique (webcal)',
    liveCalAndroidHint:
      'Sur iPhone/Mac : abonnement en 1 geste. Sur Android, utilisez « Importer .ics » ou collez le lien copié dans Google Agenda web → Autres agendas (+) → À partir de l’URL.',
  },
  de: {
    guideRowTitle: 'Einsteiger-Guide Nachtwandern',
    guideRowDesc: '10 Praxistipps für deine ersten Touren unter dem Mond',
    guideModalTitle: 'Einsteiger-Guide Nachtwandern',
    guideModalSubtitle: 'Bewährte Tipps für Dunkeladaption, Gelände und Sicherheit bei Nacht.',
    guideCloseBtn: 'Verstanden',
    guideTips: [
      {
        title: '1. Gehe anfangs in Begleitung',
        body: 'Am besten mit einer erfahrenen Person und auf einer Strecke, die du bereits bei Tageslicht gut kennst.',
      },
      {
        title: '2. Starte 30–45 Min. vor der Dämmerung',
        body: 'Das Auge braucht 20–35 Minuten für volle Dunkeladaption; mit dem natürlichen Dämmerungslicht gelingt der Übergang sanft.',
      },
      {
        title: '3. Wald & Schluchten ≠ offener Himmel',
        body: 'Die berechnete Helligkeit gilt für freies Gelände; unter dichtem Blätterdach brauchst du trotz hellem Mond eine Stirnlampe.',
      },
      {
        title: '4. Nutze Rotlicht oder niedrigste Stufe',
        body: 'Schon 2 Sekunden grelles Weißlicht zerstören 25 Minuten Nachtsicht-Adaption.',
      },
      {
        title: '5. Peripheres Sehen in dunklen Passagen',
        body: 'Leicht an Hindernissen vorbeizuschauen nutzt die lichtempfindlichen Stäbchen der Netzhaut und zeigt Konturen deutlicher.',
      },
      {
        title: '6. Warme Zusatzschicht einpacken',
        body: 'Ohne Sonne und bei Kaltluftseen im Tal sinken Temperatur und gefühlte Temperatur (GF) bei Pausen rasch.',
      },
      {
        title: '7. 20–30 % ruhigeres Tempo & Stöcke',
        body: 'Nachts flacht die Tiefenwahrnehmung über Wurzeln und Steinen ab; kürzere Schritte geben sicheren Halt.',
      },
      {
        title: '8. Ersatzakku, Reservelampe & Tour melden',
        body: 'Kälte verkürzt Akkulaufzeiten; Ersatz mitnehmen, ohne Netz Flugmodus nutzen und jemandem Route & Rückkehrzeit nennen.',
      },
      {
        title: '9. Achte auf die Mondrichtung',
        body: 'Ein tief stehender Mond im Rücken wirft deinen eigenen Schatten direkt vor die Füße.',
      },
      {
        title: '10. Wildtiere und Nachtruhe respektieren',
        body: 'Tiere nicht mit grellem Weißlicht anleuchten, leise bleiben und auf markierten Wegen bleiben.',
      },
    ],
    gpxOneTapHelpTitle: '5. Wald & Steigungen in 3 Abschnitten (1-Tipp-.gpx · Pro)',
    gpxOneTapSteps: [
      'Tippe in Wikiloc, Komoot, OsmAnd oder WhatsApp auf „Exportieren“ oder „.gpx teilen“.',
      'Wähle direkt MoonWalker im Teilen-Menü (ohne Dateimanager).',
      'MoonWalker prüft Satelliten-Baumdeckung (10m) & steile Hänge in 3 Abschnitten und ergänzt die Teilen-Karte.',
    ],
    bannerAnalyzeGpxBtn: 'Wald & Steigungen prüfen (.gpx)',
    bannerGpxOneTapHint: 'Oder .gpx direkt aus deiner GPS-App / WhatsApp → MoonWalker teilen.',
    shareGpxUpsellHint: '.gpx hinzufügen für Wald- & Steigungshinweise auf der Karte',
    shareGpxLoadBtn: '.gpx laden',
    plannerGpxChipCanopy: 'Wald je Drittel',
    plannerGpxChipSlope: 'Steile Passagen',
    plannerGpxChipCard: 'Erweiterte Karte',
    plannerGpxOneTapHint: 'Ohne Ordner-Suche: .gpx direkt aus OsmAnd, Wikiloc oder WhatsApp → MoonWalker teilen.',
    plannerTerrainProLock: 'Waldabdeckung & steile Passagen je Drittel sind in MoonWalker Pro enthalten.',
    terrainCardTitle: 'Gelände, Wald & Steigungen',
    terrainLoading: 'Analysiere Baumdeckung der Route…',
    terrainCanopyDense: 'bewaldet',
    terrainCanopyMixed: 'gemischt',
    terrainCanopyOpen: 'offen',
    terrainCanopyUnknown: 'keine Daten',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Überwiegend bewaldet (~${pct}% Baumbestand): unter Bäumen Stirnlampe nutzen.`
        : pct >= 25
          ? `Gemischtes Gelände (~${pct}% Wald): Wechsel aus Lichtungen und Schatten.`
          : `Überwiegend offen (~${pct}% Wald): gute Mondlicht-Ausbeute.`,
    terrainThirdsPrefix: 'Wald je Drittel',
    terrainThirdNames: ['1. Drittel', 'Mittelteil', 'Schlussteil'],
    terrainHeadlampUseAt: (where) => `Stirnlampe im ${where} nutzen (dichter Wald).`,
    terrainSteepClimb: (pct, where) => `Steiler Anstieg (+${pct}%) im ${where}.`,
    terrainSteepDescent: (pct, where) => `Steiler Abstieg (-${pct}%) im ${where}: Stirnlampe für sicheren Tritt.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Ø Anspruch: +${gainM} m auf ${km} km (~${avgPct}% Ø Steigung).`,
    terrainCanopyNote: 'Orientierende Satelliten-Baumdeckung (ESA WorldCover 10m) · Stirnlampe stets mitführen.',
    cardTerrainBadge: 'GELÄNDE & WALD',
    liveCalModalTitle: 'Live-Ephemeriden-Kalender',
    liveCalModalDesc: (place) =>
      `Enthält 2 Jahre lokaler Sonnen- & Mondfinsternisse, Supermonde, Sternschnuppen und Jahreszeiten für ${place}.`,
    liveCalImportIcsBtn: 'Nächste 2 Jahre importieren (.ics)',
    liveCalImportDone: '.ics-Datei bereit für deine Kalender-App',
    liveCalSubscribeBtn: 'Automatisches Abo (webcal)',
    liveCalAndroidHint:
      'Auf iPhone/Mac mit 1 Tipp abonnierbar. Unter Android nutze „.ics importieren“ oder füge den kopierten Link in Google Kalender Web → Weitere Kalender (+) → Per URL ein.',
  },
  no: {
    guideRowTitle: 'Nybegynnerguide for natturer',
    guideRowDesc: '10 praktiske råd for dine første turer i månelys',
    guideModalTitle: 'Nybegynnerguide for natturer',
    guideModalSubtitle: 'Viktige råd om mørkesyn, terreng og trygghet i fjellet.',
    guideCloseBtn: 'Forstått',
    guideTips: [
      {
        title: '1. Gå sammen med noen de første gangene',
        body: 'Helst med noen som er vant til natturer, og på en sti du allerede kjenner godt i dagslys.',
      },
      {
        title: '2. Start 30–45 min før mørkets frembrudd',
        body: 'Øynene trenger 20–35 minutter på full mørketilpasning; å starte i skumringen gjør overgangen naturlig.',
      },
      {
        title: '3. Skog og daler ≠ åpen himmel',
        body: 'Lysberegningen forutsetter åpent terreng; i tett skog trenger du hodelykt selv med høy måne.',
      },
      {
        title: '4. Bruk rødt eller svakt lys på lykten',
        body: 'Bare 2 sekunder med sterkt hvitt lys ødelegger 25 minutter med mørkesyn.',
      },
      {
        title: '5. Bruk sidesynet i mørke partier',
        body: 'Å se litt ved siden av hindringer utnytter stavcellene og gjør konturer tydeligere.',
      },
      {
        title: '6. Ta med et ekstra varmt plagg',
        body: 'Uten sol og med kald luft i dalbunner faller temperatur og følt temperatur (FT) raskt ved pauser.',
      },
      {
        title: '7. 20–30 % roligere tempo og staver',
        body: 'Dybdesynet svekkes om natten over røtter og stein; kortere steg og staver hindrer fall.',
      },
      {
        title: '8. Ekstra batteri, reservelykt og gi beskjed',
        body: 'Kulde tapper batterier raskt; bruk flymodus uten dekning og meld fra om rute og hjemkomsttid.',
      },
      {
        title: '9. Følg med på månens retning',
        body: 'En lav måne bak deg kaster din egen skygge over stien rett foran føttene.',
      },
      {
        title: '10. Vis hensyn til dyreliv og stillhet',
        body: 'Unngå sterkt hvitt lys mot dyr og hold deg på merkede stier.',
      },
    ],
    gpxOneTapHelpTitle: '5. Skog og stigninger i 3 deler (1-trykks .gpx · Pro)',
    gpxOneTapSteps: [
      'Velg «Eksporter» eller «Del .gpx» i Wikiloc, Komoot, OsmAnd eller WhatsApp.',
      'Velg MoonWalker direkte i delingsmenyen (uten filutforsker).',
      'MoonWalker analyserer satellittskog (10m) og bratte partier i 3 deler på delingskortet.',
    ],
    bannerAnalyzeGpxBtn: 'Analyser skog og helling (.gpx)',
    bannerGpxOneTapHint: 'Eller del en .gpx direkte fra GPS-app / WhatsApp → MoonWalker.',
    shareGpxUpsellHint: 'Legg til .gpx for skog- og hellingsvarsler på kortet',
    shareGpxLoadBtn: 'Last .gpx',
    plannerGpxChipCanopy: 'Skog per del',
    plannerGpxChipSlope: 'Bratte partier',
    plannerGpxChipCard: 'Utvidet kort',
    plannerGpxOneTapHint: 'Uten mapper: del .gpx direkte fra OsmAnd, Wikiloc eller WhatsApp → MoonWalker.',
    plannerTerrainProLock: 'Analyse av tett skog og bratte partier i 3 deler er inkludert i MoonWalker Pro.',
    terrainCardTitle: 'Terreng, skog og helling',
    terrainLoading: 'Analyserer tredekke langs ruten…',
    terrainCanopyDense: 'tett skog',
    terrainCanopyMixed: 'blandet',
    terrainCanopyOpen: 'åpent',
    terrainCanopyUnknown: 'ingen data',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `Overveiende skogkledd (~${pct}% tredekke): bruk hodelykt i tette partier.`
        : pct >= 25
          ? `Blandet terreng (~${pct}% skog): veksler mellom åpninger og skygge.`
          : `Stort sett åpent terreng (~${pct}% skog): god tilgang på månelys.`,
    terrainThirdsPrefix: 'Skog i 3 deler',
    terrainThirdNames: ['1. del', 'midtdelen', 'siste del'],
    terrainHeadlampUseAt: (where) => `Bruk hodelykt i ${where} (tett skog).`,
    terrainSteepClimb: (pct, where) => `Bratt stigning (+${pct}%) i ${where}.`,
    terrainSteepDescent: (pct, where) => `Bratt nedstigning (-${pct}%) i ${where}: bruk hodelykt.`,
    terrainAvgDemand: (gainM, km, avgPct) => `Snittbelastning: +${gainM} m på ${km} km (~${avgPct}% snitthelling).`,
    terrainCanopyNote: 'Veiledende satellitt-tredekke (ESA WorldCover 10m) · ha alltid hodelykt med.',
    cardTerrainBadge: 'TERRENG & SKOG',
    liveCalModalTitle: 'Levende efemeridekalender',
    liveCalModalDesc: (place) =>
      `Inkluderer de neste 2 årene med sol- og måneformørkelser, supermåner, meteorsvermer og årstider for ${place}.`,
    liveCalImportIcsBtn: 'Importer neste 2 år (.ics)',
    liveCalImportDone: '.ics-fil klar for kalenderappen din',
    liveCalSubscribeBtn: 'Automatisk abonnement (webcal)',
    liveCalAndroidHint:
      'iPhone/Mac abonnerer med 1 trykk. På Android: bruk «Importer .ics» eller lim inn den kopierte lenken i Google Kalender på nett → Andre kalendere (+) → Fra nettadresse.',
  },
  zh: {
    guideRowTitle: '夜间徒步入门指南',
    guideRowDesc: '首次月光夜行的 10 条实用安全与暗适应建议',
    guideModalTitle: '夜间徒步入门指南',
    guideModalSubtitle: '掌握暗视觉适应与山地安全要点，安心开启首次夜行。',
    guideCloseBtn: '知道了',
    guideTips: [
      { title: '1. 初期务必结伴出行', body: '建议与有夜行经验的伙伴同行，并选择白天已熟悉的路线。' },
      { title: '2. 日落前 30–45 分钟出发', body: '人眼暗适应需 20–35 分钟，随天色自然变暗过渡更舒适安全。' },
      { title: '3. 密林峡谷 ≠ 开阔天空', body: '月光估算基于开阔天空；穿过树冠茂密林区或山阴坡仍需开启头灯。' },
      { title: '4. 优先使用红光或低亮档', body: '强白光照射 2 秒就会破坏 25 分钟的暗视觉适应。' },
      { title: '5. 暗处善用余光（周边视觉）', body: '视网膜周边视杆细胞更敏感，略微偏视障碍物更容易分辨轮廓。' },
      { title: '6. 多带一件防风保暖层', body: '夜间无日照且谷底易出现逆温，停步后体感温度会骤降。' },
      { title: '7. 放慢 20–30% 步速并使用登山杖', body: '夜间对树根与碎石的深度判断减弱，缩短步幅可减少扭伤。' },
      { title: '8. 备用电池、备用灯与行踪报备', body: '低温会加速耗电；无信号时可开飞行模式（本应用支持离线），出发前告知亲友路线与返程时间。' },
      { title: '9. 留意月亮方位', body: '低角度月亮在身后会将自身阴影投在脚下，降低路面可见度。' },
      { title: '10. 尊重野生动物与夜色宁静', body: '避免强白光直射动物，保持安静并沿标记步道行进。' },
    ],
    gpxOneTapHelpTitle: '5. 三段式林区与坡度分析（一键 .gpx · Pro）',
    gpxOneTapSteps: [
      '在 Wikiloc、Komoot、OsmAnd 或微信中点击“导出”或“分享 .gpx”。',
      '在系统分享菜单中直接选择 MoonWalker（无需手动翻找文件夹）。',
      '自动结合 10m 卫星林木覆盖与坡度数据生成三段分析并加入分享卡片。',
    ],
    bannerAnalyzeGpxBtn: '分析林区与坡度 (.gpx)',
    bannerGpxOneTapHint: '也可从 GPS 应用直接一键分享 .gpx 到 MoonWalker。',
    shareGpxUpsellHint: '添加 .gpx 可在卡片中加入林区覆盖与陡坡提醒',
    shareGpxLoadBtn: '加载 .gpx',
    plannerGpxChipCanopy: '三段林木覆盖',
    plannerGpxChipSlope: '关键陡坡',
    plannerGpxChipCard: '增强分享卡',
    plannerGpxOneTapHint: '免找文件：直接从 OsmAnd / Wikiloc 分享 .gpx 至 MoonWalker。',
    plannerTerrainProLock: '三段林木覆盖与陡坡分析为 MoonWalker Pro 专属功能。',
    terrainCardTitle: '地形、林区与坡度',
    terrainLoading: '正在分析路线林木覆盖…',
    terrainCanopyDense: '密林遮挡',
    terrainCanopyMixed: '林间交替',
    terrainCanopyOpen: '开阔无遮',
    terrainCanopyUnknown: '暂无数据',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `周边以密林为主（约 ${pct}% 树冠）：林区路段请开启头灯。`
        : pct >= 25
          ? `林区与开阔交替（约 ${pct}% 树冠）：明暗变化较多。`
          : `周边较为开阔（约 ${pct}% 树冠）：月光照射条件良好。`,
    terrainThirdsPrefix: '三段树冠',
    terrainThirdNames: ['前段', '中段', '后段'],
    terrainHeadlampUseAt: (where) => `在${where}建议开启头灯（林木遮挡月光）。`,
    terrainSteepClimb: (pct, where) => `${where}有较陡爬升（+${pct}%）。`,
    terrainSteepDescent: (pct, where) => `${where}有陡峭下坡（-${pct}%）：请开启头灯注意脚下。`,
    terrainAvgDemand: (gainM, km, avgPct) => `平均强度：${km} km 累计爬升 +${gainM} m（约 ${avgPct}% 均坡）。`,
    terrainCanopyNote: '基于 ESA WorldCover 10m 卫星林木数据估算 · 请始终携带头灯。',
    cardTerrainBadge: '地形与林区',
    liveCalModalTitle: '实时天象日历',
    liveCalModalDesc: (place) =>
      `包含未来 2 年 ${place} 可见的日食、月食、超级月亮、主要流星雨及二分二至。`,
    liveCalImportIcsBtn: '导入未来 2 年 (.ics)',
    liveCalImportDone: '.ics 文件已生成，可直接在日历中打开',
    liveCalSubscribeBtn: '自动同步订阅 (webcal)',
    liveCalAndroidHint:
      'iPhone/Mac 可一键订阅。Android 请点击“导入 .ics”，或在网页版 Google 日历 → 其他日历 (+) → 通过网址添加粘贴已复制的链接。',
  },
  ja: {
    guideRowTitle: 'ナイトハイク入門ガイド',
    guideRowDesc: '月明かりの初回ハイクに役立つ10の実践アドバイス',
    guideModalTitle: 'ナイトハイク入門ガイド',
    guideModalSubtitle: '暗順応・安全・装備の要点を押さえて安心して夜歩きを始めましょう。',
    guideCloseBtn: '閉じる',
    guideTips: [
      { title: '1. 最初は経験者と一緒に歩く', body: '夜間歩行に慣れた仲間と、昼間に熟知しているルートから始めましょう。' },
      { title: '2. 日没30〜45分前に出発する', body: '暗順応には20〜35分かかります。自然な夕暮れと共に目を慣らすと快適です。' },
      { title: '3. 樹林帯や谷は開けた空と別物', body: '明るさ推定は開けた空が前提です。濃い樹林や陰斜面では月が高くてもライトが必要です。' },
      { title: '4. ライトは赤色光または弱モードで', body: '強い白色光を2秒見るだけで25分の暗順応が失われます。' },
      { title: '5. 暗い場所では周辺視を活用する', body: '網膜周辺は暗所に敏感なため、障害物を少し斜めに見ると輪郭を捉えやすくなります。' },
      { title: '6. 防寒着を1枚余分に携行', body: '放射冷却や谷の冷気により、停止直後に体感温度が急低下します。' },
      { title: '7. ペースを20〜30%落としストックを活用', body: '夜間は段差や木の根の遠近感が鈍るため、歩幅を小さくすると安全です。' },
      { title: '8. 予備電池・予備ライト・行程共有', body: '低温で電池は早く減ります。圏外では機内モードを活用し、家族にルートと帰着予定を伝えましょう。' },
      { title: '9. 月の向きに注意する', body: '低い月を背にすると自分の影が足元に落ち、視認性が下がります。' },
      { title: '10. 野生動物と夜の静けさを尊重', body: '動物に強い白色光を当てず、静かに整備された登山道のみを歩きましょう。' },
    ],
    gpxOneTapHelpTitle: '5. 3区間の樹林・勾配分析（ワンタップ .gpx・Pro）',
    gpxOneTapSteps: [
      'Wikiloc・Komoot・OsmAnd 等で「書き出し」または「.gpx を共有」をタップ。',
      '共有メニューから MoonWalker を直接選択（フォルダ検索不要）。',
      '10m衛星樹冠データと急勾配を3区間で自動解析し、共有カードに反映します。',
    ],
    bannerAnalyzeGpxBtn: '樹林と勾配を分析 (.gpx)',
    bannerGpxOneTapHint: 'GPSアプリ等から .gpx を MoonWalker へ直接共有しても読み込めます。',
    shareGpxUpsellHint: '.gpx を追加すると共有カードに樹林帯と急勾配の注意を表示',
    shareGpxLoadBtn: '.gpx を読込',
    plannerGpxChipCanopy: '3区間の樹林',
    plannerGpxChipSlope: '急勾配の検知',
    plannerGpxChipCard: '強化共有カード',
    plannerGpxOneTapHint: 'フォルダ不要：OsmAnd や Wikiloc から .gpx を直接 MoonWalker に共有できます。',
    plannerTerrainProLock: '3区間の樹林帯・急勾配分析は MoonWalker Pro の機能です。',
    terrainCardTitle: '地形・樹林・勾配',
    terrainLoading: 'ルートの樹冠被覆を解析中…',
    terrainCanopyDense: '樹林帯（遮蔽）',
    terrainCanopyMixed: '混在',
    terrainCanopyOpen: '開けた空',
    terrainCanopyUnknown: 'データなし',
    terrainAreaSummary: (pct) =>
      pct >= 55
        ? `周辺は樹林が多め（約${pct}%）：樹林区間ではライトを使用してください。`
        : pct >= 25
          ? `樹林と開けた場所が混在（約${pct}%）：明暗の変化に注意。`
          : `周辺は概ね開けています（樹林約${pct}%）：月光が届きやすい環境です。`,
    terrainThirdsPrefix: '区間別の樹林',
    terrainThirdNames: ['序盤', '中盤', '終盤'],
    terrainHeadlampUseAt: (where) => `${where}は樹林帯のためヘッドライトを使用してください。`,
    terrainSteepClimb: (pct, where) => `${where}に急登（+${pct}%）。`,
    terrainSteepDescent: (pct, where) => `${where}に急降下（-${pct}%）：安全のためライト点灯推奨。`,
    terrainAvgDemand: (gainM, km, avgPct) => `平均負荷：${km} km / 獲得標高 +${gainM} m（平均約${avgPct}%）。`,
    terrainCanopyNote: '衛星データ（ESA WorldCover 10m）による目安 · 必ずライトを携行してください。',
    cardTerrainBadge: '地形・樹林',
    liveCalModalTitle: 'ライブ天文カレンダー',
    liveCalModalDesc: (place) =>
      `${place} の今後2年間の日食・月食・スーパームーン・主要流星群・二十四節気を収録。`,
    liveCalImportIcsBtn: '今後2年分をインポート (.ics)',
    liveCalImportDone: '.ics ファイルを生成しました',
    liveCalSubscribeBtn: '自動更新購読 (webcal)',
    liveCalAndroidHint:
      'iPhone/Mac はワンタップ購読可。Android は「.ics をインポート」を使うか、コピーされたURLを Google カレンダーWeb版 → 他のカレンダー(+) → URLで追加に貼り付けてください。',
  },
};

export function getV20Strings(lang: AppLanguage): V20Strings {
  return V20_STRINGS[lang] ?? V20_STRINGS.es;
}
