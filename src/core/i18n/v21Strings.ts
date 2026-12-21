import type { AppLanguage } from '@/core/i18n/translations';
import type { HazardCategory } from '@/core/utils/activityRadarEngine';

export interface V21Strings {
  // Brújula calibración
  readonly compassNeedsCal: string;
  // Botón principal y sesión de actividad (GRATIS para todos)
  readonly startActivityBtn: string;
  readonly activityActiveBadge: string;
  readonly activityCompanionBadge: string;
  readonly activityReturningBadge: string;
  readonly returnBtn: string;
  readonly returnActiveBtn: string;
  readonly finishActivityBtn: string;
  readonly finishConfirmTitle: string;
  readonly finishConfirmBody: string;
  readonly finishConfirmYes: string;
  readonly finishConfirmCancel: string;
  readonly arrivedStartMsg: string;
  // Selector de inicio de actividad (cuando el radar opt-in está habilitado)
  readonly startModalTitle: string;
  readonly startModalSubtitle: string;
  readonly startFullTitle: string;
  readonly startFullDesc: string;
  readonly startCompanionTitle: string;
  readonly startCompanionDesc: string;
  readonly startRememberChoice: string;
  // Radar en vivo y mini-píldora
  readonly radarViewAppBtn: string;
  readonly radarOpenBtn: string;
  readonly radarClearZone: string;
  readonly radarClearSub: string;
  readonly radarGpsWeak: (accM: number) => string;
  readonly radarOfflineMap: string;
  readonly radarNoCompass: string;
  readonly radarDynamicThreshold: (baseM: number) => string;
  readonly radarReturningToApp: (sec: number) => string;
  readonly radarStayHereBtn: string;
  readonly radarTorchOnBtn: string;
  readonly radarTorchOffBtn: string;
  readonly radarAckBtn: string;
  readonly radarMuteShort: string;
  readonly radarLegalFoot: string;
  readonly radarMoonLightLeft: (label: string) => string;
  readonly radarNoMoonNow: string;
  readonly radarForestInfo: (shadowM: number) => string;
  readonly headsUpTapHint: string;
  readonly notifOngoingTitle: string;
  readonly notifOngoingBody: string;
  readonly notifStopLabel: string;
  // Categorías de aviso (5 limpias + desvío GPX)
  readonly hazardLabel: (kind: HazardCategory) => string;
  readonly hazardTypeBadge: (isDanger: boolean) => string;
  // Ajustes (opt-in experimental)
  readonly settingsCardTitle: string;
  readonly settingsCardDesc: string;
  readonly settingsRadarToggle: string;
  readonly settingsRadarSub: string;
  readonly settingsForestToggle: string;
  readonly settingsForestSub: string;
  readonly settingsModeLabel: string;
  readonly settingsModeAsk: string;
  readonly settingsModeFull: string;
  readonly settingsModeCompanion: string;
  readonly optInTitle: string;
  readonly optInBody: string;
  readonly optInAccept: string;
  readonly optInCancel: string;
  // Aviso extra breve para SafetyDisclaimer y recordatorios contextuales al iniciar actividad
  readonly safetyExtraActivityNote: string;
  readonly startNoticeDayTrial: string;
  readonly startNoticeDayDiscover: string;
  readonly startNoticeNightCaution: string;
  readonly openSettingsShort: string;
}

const ES: V21Strings = {
  compassNeedsCal: 'Calibrar brújula · dibuja un ∞ en el aire',
  startActivityBtn: 'Iniciar actividad',
  activityActiveBadge: 'Actividad en vivo',
  activityCompanionBadge: 'Modo compañero',
  activityReturningBadge: 'Regresando al inicio',
  returnBtn: 'Regresar',
  returnActiveBtn: 'Guiando de vuelta',
  finishActivityBtn: 'Finalizar',
  finishConfirmTitle: '¿Finalizar actividad?',
  finishConfirmBody: 'Se detendrá el seguimiento en vivo y se borrarán las migas de pan de esta salida.',
  finishConfirmYes: 'Finalizar',
  finishConfirmCancel: 'Seguir',
  arrivedStartMsg: 'Has llegado cerca del punto de partida',
  startModalTitle: 'Iniciar actividad',
  startModalSubtitle: 'El simulador se fijará en modo «Ahora» (en vivo).',
  startFullTitle: 'Actividad completa',
  startFullDesc: 'Luz en vivo + migas de pan para «Regresar» + avisos de apoyo.',
  startCompanionTitle: 'Modo compañero (uso otra app de ruta)',
  startCompanionDesc: 'Sin migas de pan · solo avisos de entorno y luz mientras usas Wikiloc, Strava, etc.',
  startRememberChoice: 'Recordar mi elección',
  radarViewAppBtn: 'Ver MoonWalker',
  radarOpenBtn: 'Radar',
  radarClearZone: 'SIN AVISOS PRÓXIMOS',
  radarClearSub: 'Seguimiento en vivo activo',
  radarGpsWeak: (accM) => `Señal GPS débil (±${accM} m) · esperando precisión`,
  radarOfflineMap: 'Sin cartografía en esta zona · migas de pan y luz activos',
  radarNoCompass: 'Brújula sin calibrar · Norte fijo arriba (N)',
  radarDynamicThreshold: (baseM) => `Umbral: ${baseM} m + error GPS`,
  radarReturningToApp: (sec) => `Zona despejada · volviendo a tu app en ${sec} s`,
  radarStayHereBtn: 'Quedarme aquí',
  radarTorchOnBtn: 'Linterna LED',
  radarTorchOffBtn: 'Apagar LED',
  radarAckBtn: 'Entendido (5m)',
  radarMuteShort: 'Silenciar 5m',
  radarLegalFoot: 'Apoyo orientativo (cartografía abierta + GPS). Conoce la ruta de día y lleva siempre frontal.',
  radarMoonLightLeft: (label) => `Luz lunar: ${label}`,
  radarNoMoonNow: 'Sin Luna sobre el horizonte',
  radarForestInfo: (shadowM) => `Tramo arbolado cercano · ~${shadowM} m de sombra estimada`,
  headsUpTapHint: 'Toca para abrir radar en vivo',
  notifOngoingTitle: 'MoonWalker · Actividad en curso',
  notifOngoingBody: 'Seguimiento en vivo y migas de pan activos',
  notifStopLabel: 'Detener',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'BARRANCO / CORTADO';
    if (kind === 'road') return 'CARRETERA';
    if (kind === 'rail') return 'VÍA FÉRREA';
    if (kind === 'water') return 'CAUCE / AGUA';
    if (kind === 'off_track') return 'DESVÍO DE RUTA';
    return 'BOSQUE DENSO';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'ATENCIÓN' : 'ENTORNO'),
  settingsCardTitle: 'Actividad nocturna · Apoyo',
  settingsCardDesc: 'Herramientas gratuitas de apoyo en ruta. No garantizan seguridad ni sustituyen conocer el recorrido de día.',
  settingsRadarToggle: 'Avisos de apoyo en entorno (experimental)',
  settingsRadarSub: 'Muestra quesito orientado ante barrancos, carreteras, vías o agua cartografiados (OSM).',
  settingsForestToggle: 'Vibrar/avisar al entrar en bosque denso',
  settingsForestSub: 'Si está desactivado, no vibra pero sigue mostrando la sombra estimada en pantalla.',
  settingsModeLabel: 'Al pulsar «Iniciar actividad»',
  settingsModeAsk: 'Preguntar',
  settingsModeFull: 'Completa',
  settingsModeCompanion: 'Compañero',
  optInTitle: 'Activar herramientas de apoyo',
  optInBody: 'Esta herramienta tiene como único fin servir de apoyo orientativo y no ofrece ninguna garantía de seguridad. Se basa en cartografía abierta (OpenStreetMap), satélite y GPS con margen de error, por lo que pueden faltar zanjas, desprendimientos o pequeños taludes. Te aconsejamos activarla al probar la ruta de día para comprobar qué advertencias aparecen —y sobre todo cuáles NO— antes de hacerla de noche.',
  optInAccept: 'Entendido, activar',
  optInCancel: 'Cancelar',
  safetyExtraActivityNote: 'Las herramientas de actividad (migas de pan y avisos de entorno opcionales) son únicamente de apoyo orientativo y no garantizan la seguridad sobre el terreno.',
  startNoticeDayTrial: 'Prueba diurna: los avisos de apoyo están activos para que puedas comprobar qué advertencias aparecen (y cuáles no) antes de hacer la ruta de noche.',
  startNoticeDayDiscover: 'En Ajustes puedes activar herramientas opcionales de apoyo orientativo (sin garantías) y probarlas de día en tu ruta.',
  startNoticeNightCaution: 'Recuerda: esta ayuda orientativa no garantiza detectar todos los riesgos por falta de cobertura, margen GPS o cartografía incompleta. Conoce el terreno y lleva frontal.',
  openSettingsShort: 'Ajustes',
};

const CA: V21Strings = {
  ...ES,
  compassNeedsCal: 'Calibra la brúixola · dibuixa un ∞ a l’aire',
  startActivityBtn: 'Iniciar activitat',
  activityActiveBadge: 'Activitat en viu',
  activityCompanionBadge: 'Mode company',
  activityReturningBadge: 'Tornant a l’inici',
  returnBtn: 'Tornar',
  returnActiveBtn: 'Guiant de tornada',
  finishActivityBtn: 'Finalitzar',
  finishConfirmTitle: 'Finalitzar l’activitat?',
  finishConfirmBody: 'S’aturarà el seguiment en viu i s’esborraran les molles de pa d’aquesta sortida.',
  finishConfirmYes: 'Finalitzar',
  finishConfirmCancel: 'Continuar',
  arrivedStartMsg: 'Has arribat a prop del punt de partida',
  startModalTitle: 'Iniciar activitat',
  startModalSubtitle: 'El simulador es fixarà en mode «Ara» (en viu).',
  startFullTitle: 'Activitat completa',
  startFullDesc: 'Llum en viu + molles de pa per «Tornar» + avisos de suport.',
  startCompanionTitle: 'Mode company (faig servir una altra app)',
  startCompanionDesc: 'Sense molles de pa · només avisos d’entorn i llum mentre uses Wikiloc, Strava, etc.',
  startRememberChoice: 'Recorda la meva elecció',
  radarViewAppBtn: 'Veure MoonWalker',
  radarOpenBtn: 'Radar',
  radarClearZone: 'SENSE AVISOS PROPERS',
  radarClearSub: 'Seguiment en viu actiu',
  radarGpsWeak: (accM) => `Senyal GPS feble (±${accM} m) · esperant precisió`,
  radarOfflineMap: 'Sense cartografia en aquesta zona · molles de pa i llum actius',
  radarNoCompass: 'Brúixola sense calibrar · Nord fix amunt (N)',
  radarDynamicThreshold: (baseM) => `Llindar: ${baseM} m + error GPS`,
  radarReturningToApp: (sec) => `Zona lliure · tornant a la teva app en ${sec} s`,
  radarStayHereBtn: 'Quedar-me aquí',
  radarTorchOnBtn: 'Llanterna LED',
  radarTorchOffBtn: 'Apagar LED',
  radarAckBtn: 'Entès (5m)',
  radarMuteShort: 'Silenciar 5m',
  radarLegalFoot: 'Suport orientatiu (cartografia oberta + GPS). Coneix la ruta de dia i porta sempre frontal.',
  radarMoonLightLeft: (label) => `Llum lunar: ${label}`,
  radarNoMoonNow: 'Sense Lluna sobre l’horitzó',
  radarForestInfo: (shadowM) => `Tram arbrat proper · ~${shadowM} m d’ombra estimada`,
  headsUpTapHint: 'Toca per obrir el radar en viu',
  notifOngoingTitle: 'MoonWalker · Activitat en curs',
  notifOngoingBody: 'Seguiment en viu i molles de pa actius',
  notifStopLabel: 'Aturar',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'BARRANC / CINGLE';
    if (kind === 'road') return 'CARRETERA';
    if (kind === 'rail') return 'VIA FÈRRIA';
    if (kind === 'water') return 'LLERA / AIGUA';
    if (kind === 'off_track') return 'DESVIAMENT DE RUTA';
    return 'BOSC DENS';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'ATENCIÓ' : 'ENTORN'),
  settingsCardTitle: 'Activitat nocturna · Suport',
  settingsCardDesc: 'Eines gratuïtes de suport en ruta. No garanteixen seguretat ni substitueixen conèixer el camí de dia.',
  settingsRadarToggle: 'Avisos de suport d’entorn (experimental)',
  settingsRadarSub: 'Mostra un sector orientat davant barrancs, carreteres, vies o aigua cartografiats (OSM).',
  settingsForestToggle: 'Vibrar/avisar en entrar a bosc dens',
  settingsForestSub: 'Si és desactivat, no vibra però segueix mostrant l’ombra estimada a pantalla.',
  settingsModeLabel: 'En prémer «Iniciar activitat»',
  settingsModeAsk: 'Preguntar',
  settingsModeFull: 'Completa',
  settingsModeCompanion: 'Company',
  optInTitle: 'Activar eines de suport',
  optInBody: 'Aquesta eina només té com a finalitat servir de suport orientatiu i no ofereix cap garantia de seguretat. Es basa en cartografia oberta (OpenStreetMap), satèl·lit i GPS amb marge d’error, i poden faltar rases, despreniments o petits talussos. T’aconsellem activar-la en provar la ruta de dia per veure quins avisos apareixen —i sobretot quins NO— abans de fer-la de nit.',
  optInAccept: 'Entès, activar',
  optInCancel: 'Cancel·lar',
  safetyExtraActivityNote: 'Les eines d’activitat (molles de pa i avisos d’entorn opcionals) són només de suport orientatiu i no garanteixen seguretat sobre el terreny.',
  startNoticeDayTrial: 'Prova diürna: els avisos de suport estan actius perquè comprovis quines advertències apareixen (i quines no) abans de fer la ruta de nit.',
  startNoticeDayDiscover: 'A Ajustos pots activar eines opcionals de suport orientatiu (sense garanties) i provar-les de dia a la ruta.',
  startNoticeNightCaution: 'Recorda: aquesta ajuda orientativa no garanteix detectar tots els riscos per falta de cobertura, marge GPS o cartografia incompleta. Coneix el terreny i porta frontal.',
  openSettingsShort: 'Ajustos',
};

const EN: V21Strings = {
  compassNeedsCal: 'Calibrate compass · move phone in a figure-8',
  startActivityBtn: 'Start activity',
  activityActiveBadge: 'Live activity',
  activityCompanionBadge: 'Companion mode',
  activityReturningBadge: 'Returning to start',
  returnBtn: 'Return',
  returnActiveBtn: 'Guiding back',
  finishActivityBtn: 'Finish',
  finishConfirmTitle: 'Finish activity?',
  finishConfirmBody: 'Live tracking will stop and breadcrumbs from this outing will be cleared.',
  finishConfirmYes: 'Finish',
  finishConfirmCancel: 'Keep going',
  arrivedStartMsg: 'You are back near your starting point',
  startModalTitle: 'Start activity',
  startModalSubtitle: 'Simulator will lock to «Now» (live) mode.',
  startFullTitle: 'Full activity',
  startFullDesc: 'Live light + breadcrumbs to «Return» + support radar alerts.',
  startCompanionTitle: 'Companion mode (using another tracking app)',
  startCompanionDesc: 'No breadcrumbs · environment & light alerts while using Wikiloc, Strava, etc.',
  startRememberChoice: 'Remember my choice',
  radarViewAppBtn: 'View MoonWalker',
  radarOpenBtn: 'Radar',
  radarClearZone: 'NO NEARBY ALERTS',
  radarClearSub: 'Live tracking active',
  radarGpsWeak: (accM) => `Weak GPS signal (±${accM} m) · waiting for accuracy`,
  radarOfflineMap: 'No map data in this area · breadcrumbs & light active',
  radarNoCompass: 'Uncalibrated compass · North locked up (N)',
  radarDynamicThreshold: (baseM) => `Threshold: ${baseM} m + GPS error`,
  radarReturningToApp: (sec) => `Zone clear · returning to your app in ${sec} s`,
  radarStayHereBtn: 'Stay here',
  radarTorchOnBtn: 'LED Torch',
  radarTorchOffBtn: 'Turn off LED',
  radarAckBtn: 'Got it (5m)',
  radarMuteShort: 'Mute 5m',
  radarLegalFoot: 'Guidance aid only (open maps + GPS). Know the route in daylight and always carry a headlamp.',
  radarMoonLightLeft: (label) => `Moonlight: ${label}`,
  radarNoMoonNow: 'Moon below horizon',
  radarForestInfo: (shadowM) => `Wooded section nearby · ~${shadowM} m est. canopy shade`,
  headsUpTapHint: 'Tap to open live radar',
  notifOngoingTitle: 'MoonWalker · Activity running',
  notifOngoingBody: 'Live tracking and return breadcrumbs active',
  notifStopLabel: 'Stop',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'CLIFF / RAVINE';
    if (kind === 'road') return 'ROAD CROSSING';
    if (kind === 'rail') return 'RAILWAY';
    if (kind === 'water') return 'RIVER / WATER';
    if (kind === 'off_track') return 'OFF ROUTE';
    return 'DENSE FOREST';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'CAUTION' : 'TERRAIN'),
  settingsCardTitle: 'Night activity · Support',
  settingsCardDesc: 'Free on-route support tools. They do not guarantee safety or replace knowing the trail in daylight.',
  settingsRadarToggle: 'Environment support alerts (experimental)',
  settingsRadarSub: 'Shows directional wedge for mapped cliffs/ravines, roads, railways or rivers (OSM).',
  settingsForestToggle: 'Vibrate/alert when entering dense forest',
  settingsForestSub: 'When off, stays silent while still showing estimated shade info on screen.',
  settingsModeLabel: 'When tapping «Start activity»',
  settingsModeAsk: 'Ask',
  settingsModeFull: 'Full',
  settingsModeCompanion: 'Companion',
  optInTitle: 'Enable support tools',
  optInBody: 'This tool is meant strictly as an orientation aid and offers no safety guarantee. It relies on open maps (OpenStreetMap), satellite canopy and GPS with accuracy margin, so ditches, rockfalls or small drop-offs may be missing. We recommend enabling it when testing your route in daylight to see which alerts trigger — and especially which hazards do NOT — before walking it at night.',
  optInAccept: 'Understood, enable',
  optInCancel: 'Cancel',
  safetyExtraActivityNote: 'Activity tools (breadcrumbs and optional environment alerts) are orientation aids only and do not guarantee safety on the terrain.',
  startNoticeDayTrial: 'Daylight test: support alerts are active so you can check which warnings trigger (and which do not) before walking this route at night.',
  startNoticeDayDiscover: 'In Settings you can enable optional orientation support tools (no safety guarantee) and test them in daylight.',
  startNoticeNightCaution: 'Reminder: this orientation aid does not guarantee detecting all hazards due to coverage gaps, GPS margin or incomplete maps. Know the terrain and carry a headlamp.',
  openSettingsShort: 'Settings',
};

const FR: V21Strings = {
  ...EN,
  compassNeedsCal: 'Calibrer la boussole · dessinez un ∞ en l’air',
  startActivityBtn: 'Démarrer l’activité',
  activityActiveBadge: 'Activité en direct',
  activityCompanionBadge: 'Mode compagnon',
  activityReturningBadge: 'Retour au départ',
  returnBtn: 'Revenir',
  returnActiveBtn: 'Guidage retour',
  finishActivityBtn: 'Terminer',
  finishConfirmTitle: 'Terminer l’activité ?',
  finishConfirmBody: 'Le suivi en direct s’arrêtera et les traces de retour de cette sortie seront effacées.',
  finishConfirmYes: 'Terminer',
  finishConfirmCancel: 'Continuer',
  arrivedStartMsg: 'Vous êtes revenu près du point de départ',
  startModalTitle: 'Démarrer l’activité',
  startModalSubtitle: 'Le simulateur passe en mode « Maintenant » (en direct).',
  startFullTitle: 'Activité complète',
  startFullDesc: 'Lumière en direct + fil d’Ariane pour « Revenir » + alertes d’appui.',
  startCompanionTitle: 'Mode compagnon (autre app de suivi)',
  startCompanionDesc: 'Sans fil d’Ariane · uniquement alertes d’environnement avec Wikiloc, Strava, etc.',
  startRememberChoice: 'Mémoriser mon choix',
  radarViewAppBtn: 'Voir MoonWalker',
  radarOpenBtn: 'Radar',
  radarClearZone: 'AUCUNE ALERTE PROCHE',
  radarClearSub: 'Suivi en direct actif',
  radarGpsWeak: (accM) => `Signal GPS faible (±${accM} m) · attente précision`,
  radarOfflineMap: 'Pas de cartographie ici · retour et lumière actifs',
  radarNoCompass: 'Boussole non calibrée · Nord fixe en haut (N)',
  radarDynamicThreshold: (baseM) => `Seuil : ${baseM} m + erreur GPS`,
  radarReturningToApp: (sec) => `Zone dégagée · retour à votre app dans ${sec} s`,
  radarStayHereBtn: 'Rester ici',
  radarTorchOnBtn: 'Lampe LED',
  radarTorchOffBtn: 'Éteindre LED',
  radarAckBtn: 'Compris (5m)',
  radarMuteShort: 'Muet 5m',
  radarLegalFoot: 'Aide indicative (cartes ouvertes + GPS). Connaissez le chemin de jour et gardez une frontale.',
  radarMoonLightLeft: (label) => `Clair de lune : ${label}`,
  radarNoMoonNow: 'Lune sous l’horizon',
  radarForestInfo: (shadowM) => `Zone boisée proche · ~${shadowM} m d’ombre estimée`,
  headsUpTapHint: 'Touchez pour ouvrir le radar',
  notifOngoingTitle: 'MoonWalker · Activité en cours',
  notifOngoingBody: 'Suivi en direct et fil d’Ariane actifs',
  notifStopLabel: 'Arrêter',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'RAVIN / FALAISE';
    if (kind === 'road') return 'ROUTE';
    if (kind === 'rail') return 'VOIE FERRÉE';
    if (kind === 'water') return 'RIVIÈRE / EAU';
    if (kind === 'off_track') return 'HORS SENTIER';
    return 'FORÊT DENSE';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'ATTENTION' : 'TERRAIN'),
  settingsCardTitle: 'Activité nocturne · Appui',
  settingsCardDesc: 'Outils gratuits d’appui en sortie. Ne garantissent pas la sécurité ni ne remplacent le repérage de jour.',
  settingsRadarToggle: 'Alertes d’appui d’environnement (expérimental)',
  settingsRadarSub: 'Affiche un secteur orienté près des ravins, routes, rails ou cours d’eau cartographiés (OSM).',
  settingsForestToggle: 'Vibrer/alerter à l’entrée d’une forêt dense',
  settingsForestSub: 'Désactivé : aucune vibration, mais l’ombre estimée reste visible à l’écran.',
  settingsModeLabel: 'Au clic sur « Démarrer l’activité »',
  settingsModeAsk: 'Demander',
  settingsModeFull: 'Complète',
  settingsModeCompanion: 'Compagnon',
  optInTitle: 'Activer les outils d’appui',
  optInBody: 'Cet outil sert uniquement d’aide indicative et n’offre aucune garantie de sécurité. Basé sur OpenStreetMap, satellite et GPS avec marge d’erreur, il ne détecte pas tous les obstacles. Nous conseillons de l’activer lors d’un repérage de jour pour voir quels avis apparaissent — et surtout lesquels N’apparaissent PAS — avant de sortir de nuit.',
  optInAccept: 'Compris, activer',
  optInCancel: 'Annuler',
  safetyExtraActivityNote: 'Les outils d’activité (fil d’Ariane et alertes optionnelles) sont uniquement indicatifs et ne garantissent pas la sécurité sur le terrain.',
  startNoticeDayTrial: 'Test de jour : les alertes d’appui sont actives pour vérifier quels avis apparaissent (et lesquels manquent) avant de faire le parcours de nuit.',
  startNoticeDayDiscover: 'Dans Paramètres, vous pouvez activer des outils d’appui indicatifs (sans garantie) et les tester de jour.',
  startNoticeNightCaution: 'Rappel : cette aide indicative ne garantit pas la détection de tous les risques (réseau, marge GPS, cartes incomplètes). Connaissez le terrain et portez une frontale.',
  openSettingsShort: 'Paramètres',
};

const DE: V21Strings = {
  ...EN,
  compassNeedsCal: 'Kompass kalibrieren · ∞-Bewegung in der Luft',
  startActivityBtn: 'Aktivität starten',
  activityActiveBadge: 'Live-Aktivität',
  activityCompanionBadge: 'Begleitmodus',
  activityReturningBadge: 'Rückweg zum Start',
  returnBtn: 'Zurück',
  returnActiveBtn: 'Rückweg aktiv',
  finishActivityBtn: 'Beenden',
  finishConfirmTitle: 'Aktivität beenden?',
  finishConfirmBody: 'Das Live-Tracking endet und die Brotkrumen dieser Tour werden gelöscht.',
  finishConfirmYes: 'Beenden',
  finishConfirmCancel: 'Weiter',
  arrivedStartMsg: 'Du bist wieder am Startpunkt',
  startModalTitle: 'Aktivität starten',
  startModalSubtitle: 'Der Simulator schaltet auf «Jetzt» (Live).',
  startFullTitle: 'Volle Aktivität',
  startFullDesc: 'Live-Licht + Brotkrumen für «Zurück» + Umfeld-Hinweise.',
  startCompanionTitle: 'Begleitmodus (andere Tracking-App)',
  startCompanionDesc: 'Ohne Brotkrumen · nur Umfeld- und Lichthinweise neben Wikiloc, Komoot, Strava.',
  startRememberChoice: 'Auswahl merken',
  radarViewAppBtn: 'MoonWalker öffnen',
  radarOpenBtn: 'Radar',
  radarClearZone: 'KEINE HINWEISE NAH',
  radarClearSub: 'Live-Tracking aktiv',
  radarGpsWeak: (accM) => `Schwaches GPS (±${accM} m) · warte auf Genauigkeit`,
  radarOfflineMap: 'Keine Kartendaten hier · Rückweg & Licht aktiv',
  radarNoCompass: 'Kompass unkalibriert · Norden fix oben (N)',
  radarDynamicThreshold: (baseM) => `Schwelle: ${baseM} m + GPS-Fehler`,
  radarReturningToApp: (sec) => `Freie Zone · zurück zur App in ${sec} s`,
  radarStayHereBtn: 'Hier bleiben',
  radarTorchOnBtn: 'LED-Licht',
  radarTorchOffBtn: 'LED aus',
  radarAckBtn: 'Verstanden (5m)',
  radarMuteShort: 'Stumm 5m',
  radarLegalFoot: 'Nur Orientierungshilfe (offene Karten + GPS). Route bei Tag kennen und Stirnlampe mitführen.',
  radarMoonLightLeft: (label) => `Mondlicht: ${label}`,
  radarNoMoonNow: 'Mond unter dem Horizont',
  radarForestInfo: (shadowM) => `Waldabschnitt nah · ~${shadowM} m geschätzter Schatten`,
  headsUpTapHint: 'Tippen für Live-Radar',
  notifOngoingTitle: 'MoonWalker · Aktivität läuft',
  notifOngoingBody: 'Live-Tracking und Rückweg aktiv',
  notifStopLabel: 'Stopp',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'ABHANG / SCHLUCHT';
    if (kind === 'road') return 'STRASSE';
    if (kind === 'rail') return 'BAHNLINIE';
    if (kind === 'water') return 'FLUSS / WASSER';
    if (kind === 'off_track') return 'ABSEITS DER ROUTE';
    return 'DICHTER WALD';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'ACHTUNG' : 'GELÄNDE'),
  settingsCardTitle: 'Nachtaktivität · Hilfe',
  settingsCardDesc: 'Kostenlose Orientierungshilfen unterwegs. Keine Sicherheitsgarantie und kein Ersatz für Streckenkenntnis.',
  settingsRadarToggle: 'Umfeld-Hinweise (experimentell)',
  settingsRadarSub: 'Richtungssektor bei kartierten Schluchten/Steilabfällen, Straßen, Gleisen oder Flüssen (OSM).',
  settingsForestToggle: 'Bei dichtem Wald vibrieren/warnen',
  settingsForestSub: 'Aus: keine Vibration, aber geschätzter Schatten bleibt auf dem Bildschirm sichtbar.',
  settingsModeLabel: 'Bei «Aktivität starten»',
  settingsModeAsk: 'Fragen',
  settingsModeFull: 'Voll',
  settingsModeCompanion: 'Begleiter',
  optInTitle: 'Hilfsmittel aktivieren',
  optInBody: 'Dieses Werkzeug dient ausschließlich als unverbindliche Orientierungshilfe ohne Sicherheitsgarantie (OpenStreetMap, Satellit und GPS mit Fehlermarge). Wir empfehlen, es bei einer Tagestour auf der Strecke zu testen, um zu sehen, welche Hinweise erscheinen — und welche Gefahren NICHT erkannt werden — bevor du nachts gehst.',
  optInAccept: 'Verstanden, aktivieren',
  optInCancel: 'Abbrechen',
  safetyExtraActivityNote: 'Aktivitätsfunktionen (Brotkrumen und optionale Umfeld-Hinweise) sind reine Orientierungshilfen ohne Sicherheitsgarantie.',
  startNoticeDayTrial: 'Tagestest: Umfeld-Hinweise sind aktiv, damit du vorab prüfen kannst, welche Warnungen erscheinen (und welche nicht) vor der Nachttour.',
  startNoticeDayDiscover: 'In den Einstellungen kannst du optionale Orientierungshilfen (ohne Garantie) aktivieren und tagsüber testen.',
  startNoticeNightCaution: 'Hinweis: Diese Orientierungshilfe garantiert keine Gefahrenerkennung (Netz, GPS-Ungenauigkeit, unvollständige Karten). Strecke kennen und Stirnlampe tragen.',
  openSettingsShort: 'Einstellungen',
};

const NO: V21Strings = {
  ...EN,
  compassNeedsCal: 'Kalibrer kompass · beveg telefonen i et ∞-tall',
  startActivityBtn: 'Start aktivitet',
  activityActiveBadge: 'Aktivitet live',
  activityCompanionBadge: 'Følgemodus',
  activityReturningBadge: 'Returnerer til start',
  returnBtn: 'Returner',
  returnActiveBtn: 'Veileder tilbake',
  finishActivityBtn: 'Avslutt',
  finishConfirmTitle: 'Avslutte aktivitet?',
  finishConfirmBody: 'Live-sporing stoppes og brødsmulene fra denne turen slettes.',
  finishConfirmYes: 'Avslutt',
  finishConfirmCancel: 'Fortsett',
  arrivedStartMsg: 'Du er tilbake nær startpunktet',
  startModalTitle: 'Start aktivitet',
  startModalSubtitle: 'Simulatoren låses til «Nå» (live).',
  startFullTitle: 'Full aktivitet',
  startFullDesc: 'Live-lys + brødsmuler for «Returner» + støttevarsler.',
  startCompanionTitle: 'Følgemodus (bruker annen sporingsapp)',
  startCompanionDesc: 'Uten brødsmuler · kun miljø- og lysvarsler med Wikiloc, Strava osv.',
  startRememberChoice: 'Husk valget mitt',
  radarViewAppBtn: 'Vis MoonWalker',
  radarOpenBtn: 'Radar',
  radarClearZone: 'INGEN NÆRE VARSLER',
  radarClearSub: 'Live-sporing aktiv',
  radarGpsWeak: (accM) => `Svakt GPS-signal (±${accM} m) · venter på presisjon`,
  radarOfflineMap: 'Ingen kartdata her · brødsmuler og lys aktive',
  radarNoCompass: 'Ukalibrert kompass · Nord låst opp (N)',
  radarDynamicThreshold: (baseM) => `Terskel: ${baseM} m + GPS-margin`,
  radarReturningToApp: (sec) => `Klar sone · tilbake til appen om ${sec} s`,
  radarStayHereBtn: 'Bli her',
  radarTorchOnBtn: 'LED-lykt',
  radarTorchOffBtn: 'Slå av LED',
  radarAckBtn: 'Forstått (5m)',
  radarMuteShort: 'Demp 5m',
  radarLegalFoot: 'Kun orienteringsstøtte (åpne kart + GPS). Kjenn stien i dagslys og ha alltid hodelykt.',
  radarMoonLightLeft: (label) => `Månelys: ${label}`,
  radarNoMoonNow: 'Månen under horisonten',
  radarForestInfo: (shadowM) => `Skogparti nær · ~${shadowM} m anslått skygge`,
  headsUpTapHint: 'Trykk for å åpne live-radar',
  notifOngoingTitle: 'MoonWalker · Aktivitet pågår',
  notifOngoingBody: 'Live-sporing og brødsmuler aktive',
  notifStopLabel: 'Stopp',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return 'STUP / JUV';
    if (kind === 'road') return 'VEI';
    if (kind === 'rail') return 'JERNBANE';
    if (kind === 'water') return 'ELV / VANN';
    if (kind === 'off_track') return 'UTENFOR STI';
    return 'TETT SKOG';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? 'OBS' : 'TERRENG'),
  settingsCardTitle: 'Nattaktivitet · Støtte',
  settingsCardDesc: 'Gratis støtteverktøy på tur. Gir ingen sikkerhetsgaranti og erstatter ikke lokalkunnskap.',
  settingsRadarToggle: 'Miljøvarsler (eksperimentell)',
  settingsRadarSub: 'Viser retningssektor mot kartlagte stup/juv, veier, jernbane eller elver (OSM).',
  settingsForestToggle: 'Vibrer/varsle ved tett skog',
  settingsForestSub: 'Av: ingen vibrasjon, men anslått skygge vises fortsatt på skjermen.',
  settingsModeLabel: 'Ved «Start aktivitet»',
  settingsModeAsk: 'Spør',
  settingsModeFull: 'Full',
  settingsModeCompanion: 'Følge',
  optInTitle: 'Aktiver støtteverktøy',
  optInBody: 'Dette er kun et veiledende hjelpemiddel uten sikkerhetsgaranti (OpenStreetMap, satellitt og GPS med feilmargin). Vi anbefaler å aktivere det når du tester ruten i dagslys, slik at du ser hvilke varsler som dukker opp — og særlig hvilke hindringer som IKKE vises — før du går om natten.',
  optInAccept: 'Forstått, aktiver',
  optInCancel: 'Avbryt',
  safetyExtraActivityNote: 'Aktivitetsverktøy (brødsmuler og valgfrie miljøvarsler) er kun orienteringsstøtte uten sikkerhetsgaranti.',
  startNoticeDayTrial: 'Dagstest: støttevarsler er aktive slik at du kan se hvilke advarsler som vises (og ikke vises) før natturen.',
  startNoticeDayDiscover: 'I Innstillinger kan du aktivere valgfrie støtteverktøy (uten garanti) og prøve dem i dagslys.',
  startNoticeNightCaution: 'Husk: denne støtten garanterer ikke varsling av alle farer (dekning, GPS-margin, ufullstendige kart). Kjenn terrenget og bruk hodelykt.',
  openSettingsShort: 'Innstillinger',
};

const ZH: V21Strings = {
  ...EN,
  compassNeedsCal: '请校准指南针 · 在空中画 ∞ 字',
  startActivityBtn: '开始活动',
  activityActiveBadge: '实时活动中',
  activityCompanionBadge: '伴随模式',
  activityReturningBadge: '正在返程',
  returnBtn: '返程',
  returnActiveBtn: '返程引导中',
  finishActivityBtn: '结束',
  finishConfirmTitle: '结束本次活动？',
  finishConfirmBody: '将停止实时追踪并清除本次外出的返程足迹。',
  finishConfirmYes: '结束',
  finishConfirmCancel: '继续',
  arrivedStartMsg: '已回到起点附近',
  startModalTitle: '开始活动',
  startModalSubtitle: '模拟器将锁定到「现在」实时模式。',
  startFullTitle: '完整活动',
  startFullDesc: '实时月光 + 返程足迹 + 辅助环境提醒。',
  startCompanionTitle: '伴随模式（使用其他轨迹应用）',
  startCompanionDesc: '不记录足迹 · 在使用 Wikiloc/Strava 等应用时仅提供环境与光线提醒。',
  startRememberChoice: '记住我的选择',
  radarViewAppBtn: '查看 MoonWalker',
  radarOpenBtn: '雷达',
  radarClearZone: '附近无提醒',
  radarClearSub: '实时辅助运行中',
  radarGpsWeak: (accM) => `GPS 信号较弱（±${accM} 米）· 等待定位精度`,
  radarOfflineMap: '当前区域无离线地图数据 · 足迹与月光正常',
  radarNoCompass: '指南针未校准 · 正北固定朝上 (N)',
  radarDynamicThreshold: (baseM) => `触发距离：${baseM} 米 + GPS 误差`,
  radarReturningToApp: (sec) => `已离开提示区 · ${sec} 秒后返回原应用`,
  radarStayHereBtn: '留在此页',
  radarTorchOnBtn: '手电筒',
  radarTorchOffBtn: '关闭手电',
  radarAckBtn: '知道了 (5分钟)',
  radarMuteShort: '静音5分钟',
  radarLegalFoot: '仅供参考（开放地图 + GPS）。请白天熟悉路线并始终携带头灯。',
  radarMoonLightLeft: (label) => `剩余月光：${label}`,
  radarNoMoonNow: '月亮在地平线以下',
  radarForestInfo: (shadowM) => `前方林区 · 预计约 ${shadowM} 米树荫`,
  headsUpTapHint: '点击打开实时雷达',
  notifOngoingTitle: 'MoonWalker · 活动进行中',
  notifOngoingBody: '实时月光与返程足迹运行中',
  notifStopLabel: '停止',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return '悬崖 / 沟谷';
    if (kind === 'road') return '公路交叉';
    if (kind === 'rail') return '铁路线';
    if (kind === 'water') return '河流 / 水域';
    if (kind === 'off_track') return '偏离路线';
    return '密林阴影';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? '注意' : '环境'),
  settingsCardTitle: '夜间活动 · 辅助工具',
  settingsCardDesc: '免费路线辅助工具，不提供安全保证，也不能替代白天探路与头灯。',
  settingsRadarToggle: '环境辅助提醒（实验性）',
  settingsRadarSub: '接近地图标注的悬崖/沟谷、公路、铁路或水域时显示方向扇区（OSM）。',
  settingsForestToggle: '进入密林时震动/弹窗提醒',
  settingsForestSub: '关闭时不震动，但屏幕内仍会显示林区阴影估算。',
  settingsModeLabel: '点击「开始活动」时',
  settingsModeAsk: '询问',
  settingsModeFull: '完整',
  settingsModeCompanion: '伴随',
  optInTitle: '启用辅助工具',
  optInBody: '本工具仅供方向参考，不提供任何安全保证（基于 OpenStreetMap、卫星植被和含误差的 GPS，可能遗漏沟渠、落石或小型陡坡）。建议白天探路时开启测试，提前了解哪些提醒会出现、哪些障碍不会被提示，再进行夜间出行。',
  optInAccept: '明白并启用',
  optInCancel: '取消',
  safetyExtraActivityNote: '活动辅助工具（返程足迹与可选环境提醒）仅供参考，不构成实地安全保证。',
  startNoticeDayTrial: '白天测试：辅助提醒已启用，可在夜行前先查看此路线会触发（以及不会触发）哪些提示。',
  startNoticeDayDiscover: '可在「设置」中按需开启可选环境辅助工具（无安全保证），建议白天探路时先试用。',
  startNoticeNightCaution: '提示：受信号、GPS 误差和地图完整度限制，本辅助不保证识别全部风险。请熟悉路况并携带头灯。',
  openSettingsShort: '设置',
};

const JA: V21Strings = {
  ...EN,
  compassNeedsCal: 'コンパス校正 · 空中で∞字に動かしてください',
  startActivityBtn: 'アクティビティ開始',
  activityActiveBadge: 'ライブ活動中',
  activityCompanionBadge: 'コンパニオン',
  activityReturningBadge: '出発地点へ帰還中',
  returnBtn: '戻る',
  returnActiveBtn: '帰還ガイド中',
  finishActivityBtn: '終了',
  finishConfirmTitle: 'アクティビティを終了しますか？',
  finishConfirmBody: 'ライブ追跡を停止し、今回のパンくず軌跡を削除します。',
  finishConfirmYes: '終了する',
  finishConfirmCancel: '続ける',
  arrivedStartMsg: '出発地点の近くに戻りました',
  startModalTitle: 'アクティビティ開始',
  startModalSubtitle: 'シミュレーターを「現在」（ライブ）に固定します。',
  startFullTitle: 'フルアクティビティ',
  startFullDesc: 'ライブ月光 + 帰還パンくず + 補助レーダー通知。',
  startCompanionTitle: 'コンパニオンモード（他アプリ利用）',
  startCompanionDesc: '軌跡なし · WikilocやStrava使用中に周囲と光の補助通知のみ表示。',
  startRememberChoice: '選択を記憶する',
  radarViewAppBtn: 'MoonWalkerを見る',
  radarOpenBtn: 'レーダー',
  radarClearZone: '付近に通知なし',
  radarClearSub: 'ライブ補助稼働中',
  radarGpsWeak: (accM) => `GPS精度低下（±${accM} m）· 測位待機中`,
  radarOfflineMap: 'この地域の地図データなし · パンくずと光は有効',
  radarNoCompass: 'コンパス未校正 · 北を上固定 (N)',
  radarDynamicThreshold: (baseM) => `検知距離: ${baseM} m + GPS誤差`,
  radarReturningToApp: (sec) => `安全圏 · ${sec}秒後に元のアプリへ戻ります`,
  radarStayHereBtn: 'ここに留まる',
  radarTorchOnBtn: 'LEDライト',
  radarTorchOffBtn: 'LEDオフ',
  radarAckBtn: '確認 (5分)',
  radarMuteShort: '5分消音',
  radarLegalFoot: '参考補助ツール（公開地図+GPS）。昼間に経路を確認し必ずヘッドライトを携行してください。',
  radarMoonLightLeft: (label) => `月明かり: ${label}`,
  radarNoMoonNow: '月は地平線下',
  radarForestInfo: (shadowM) => `森林区間付近 · 推定約 ${shadowM} m の樹陰`,
  headsUpTapHint: 'タップしてライブレーダーを開く',
  notifOngoingTitle: 'MoonWalker · アクティビティ中',
  notifOngoingBody: 'ライブ追跡と帰還ガイドが有効です',
  notifStopLabel: '停止',
  hazardLabel: (kind) => {
    if (kind === 'cliff') return '崖 / 渓谷';
    if (kind === 'road') return '道路横断';
    if (kind === 'rail') return '線路';
    if (kind === 'water') return '河川 / 水域';
    if (kind === 'off_track') return 'ルート逸脱';
    return '濃い森林';
  },
  hazardTypeBadge: (isDanger) => (isDanger ? '注意' : '地形'),
  settingsCardTitle: '夜間アクティビティ · 補助',
  settingsCardDesc: '無料の補助ツールです。安全を保証するものではなく、昼間の下見やライトの代わりにはなりません。',
  settingsRadarToggle: '周囲の補助アラート（実験的）',
  settingsRadarSub: '地図上の崖・渓谷、幹線道路、線路、河川の方向を扇形で表示（OSM）。',
  settingsForestToggle: '濃い森林で振動・通知する',
  settingsForestSub: 'オフ時は振動せず、画面内に推定樹陰のみ表示します。',
  settingsModeLabel: '「アクティビティ開始」押下時',
  settingsModeAsk: '毎回確認',
  settingsModeFull: 'フル',
  settingsModeCompanion: 'コンパニオン',
  optInTitle: '補助ツールを有効化',
  optInBody: '本ツールは参考用の補助機能であり、安全を保証するものではありません（OpenStreetMap・衛星データ・誤差を含むGPSを使用するため、溝や落石、小さな段差は検知できない場合があります）。夜間に歩く前に、昼間の下見で有効化して「どの通知が出て、どの危険が出ないか」を事前に確認することをおすすめします。',
  optInAccept: '理解して有効化',
  optInCancel: 'キャンセル',
  safetyExtraActivityNote: 'アクティビティ補助機能（パンくず・任意の周囲通知）は参考用であり、現地での安全を保証しません。',
  startNoticeDayTrial: '昼間テスト：補助アラートが有効です。夜間に歩く前に、このルートで出る通知・出ない危険を確認できます。',
  startNoticeDayDiscover: '「設定」で任意の補助アラート（安全保証なし）を有効にし、昼間の下見で試すことができます。',
  startNoticeNightCaution: 'ご注意：通信状況・GPS誤差・地図情報の不足により全リスクの検知は保証されません。ルートを確認し必ずライトを携行してください。',
  openSettingsShort: '設定',
};

export const V21_STRINGS: Record<AppLanguage, V21Strings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getV21Strings(lang: AppLanguage): V21Strings {
  return V21_STRINGS[lang] ?? ES;
}
