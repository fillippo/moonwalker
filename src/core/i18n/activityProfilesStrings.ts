import type { AppLanguage } from './translations';

export interface ActivityProfilesStrings {
  readonly profileSectionLabel: string;
  readonly hikingTitle: string;
  readonly hikingDesc: string;
  readonly runningTitle: string;
  readonly runningDesc: string;
  readonly runningSlipWarn: string;
  readonly runningIceWarn: string;
  readonly mushingTitle: string;
  readonly mushingDesc: string;
  readonly skiTitle: string;
  readonly skiDesc: string;
  readonly skiArvaNotice: string;
  readonly marineTitle: string;
  readonly marineDesc: string;
  readonly marineSafetyNotice: string;
  readonly auroraTitle: string;
  readonly auroraDesc: string;
  readonly snowCoverToggle: string;
  readonly canineVetDisclaimer: string;
  readonly canineHeatDanger: (fPlusH?: number) => string;
  readonly canineHeatCaution: (fPlusH?: number) => string;
  readonly canineColdDanger: (tempFormatted: string) => string;
  readonly canineColdCaution: (tempFormatted: string) => string;
  readonly canineOverflowCaution: string;
  readonly canineOkLabel: (tempFormatted: string) => string;
  readonly auroraPillLabel: (score: number, kp?: number | null, prob?: number | null) => string;
  readonly auroraOfflineLabel: (score: number) => string;
  readonly pickerTitle: string;
  readonly pickerSubtitle: string;
  readonly pickerDoneBtn: string;
  readonly changeActivityAria: (activityName: string) => string;
  readonly defaultActivityRowLabel: string;
  readonly auroraWindowTitle: (dur: string) => string;
  readonly auroraWindowSummary: (score: number, cloudsPct: number, kp?: number | null) => string;
  readonly snowLightBoostBadge: (boostPct: number) => string;
  readonly groupLand: string;
  readonly groupSnow: string;
  readonly groupSea: string;
  readonly hereNowLabel: string;
  readonly hereNowSub: string;
  readonly hereNowActiveBadge: string;
}

const ES: ActivityProfilesStrings = {
  profileSectionLabel: 'Perfil de actividad nocturna',
  hikingTitle: 'Caminata',
  hikingDesc: 'Senderismo a pie bajo la luz lunar.',
  runningTitle: 'Running / Trail',
  runningDesc: 'Carrera nocturna: mayor margen en bajada, ETA en segundos y alerta de firme resbaladizo.',
  runningSlipWarn: 'Firme húmedo o resbaladizo previsto: precaución en bajadas rápidas.',
  runningIceWarn: 'Riesgo de hielo en sendero (~≤1 °C con humedad): extrema cautela al correr.',
  mushingTitle: 'Trineos / Mushing',
  mushingDesc: 'Trineo de perros: alertas térmicas caninas, margen de aviso, viento aparente y nieve.',
  skiTitle: 'Esquí / Raquetas',
  skiDesc: 'Travesía nocturna y raquetas: sobreheladas, pendiente de aludes, luz plana y nieve.',
  skiArvaNotice: 'Orientativo: no sustituye BPA oficial ni detecta máquinas pisanieves. Lleva ARVA, pala y sonda.',
  marineTitle: 'Náutica / Kayak',
  marineDesc: 'Vela, kayak o SUP nocturno: oleaje, temp. del agua, corriente, niebla marina y camino lunar.',
  marineSafetyNotice: 'Orientativo: NO sustituye cartas náuticas oficiales, VHF, AIS ni parte marítimo oficial.',
  auroraTitle: 'Estrellas y Aurora',
  auroraDesc: 'Observación nocturna, astrofotografía y auroras. Prioriza oscuridad real.',
  snowCoverToggle: 'Terreno nevado (ajusta luz estimada)',
  canineVetDisclaimer: 'Orientativo (IFSS / °F+%H). No sustituye criterio veterinario.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `Calor crítico para perros (°F+%H: ${v}). Evitar esfuerzo.`
      : 'Calor crítico para perros (≥18 °C). Evitar esfuerzo.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Precaución calor canino (°F+%H: ${v}). Hidratar y acortar.`
      : 'Precaución calor canino (≥15 °C). Hidratar y acortar.',
  canineColdDanger: (t) => `Frío extremo (ST aparente ${t}). Riesgo en almohadillas/orejas.`,
  canineColdCaution: (t) => `Frío exigente (ST aparente ${t} · ref. IFSS −18 °C).`,
  canineOverflowCaution: 'Riesgo de nieve húmeda / overflow (~0 °C). Revisar patas.',
  canineOkLabel: (t) => `Rango térmico óptimo · ST aparente ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Cielo/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Cielo oscuro ${score}/100 (sin Kp offline)`,
  pickerTitle: 'Actividad por defecto',
  pickerSubtitle: 'Adapta la ventana óptima, las alertas y el radar.',
  pickerDoneBtn: 'Listo',
  changeActivityAria: (name) => `Actividad: ${name}. Toca para cambiar`,
  defaultActivityRowLabel: 'Actividad por defecto',
  auroraWindowTitle: (dur) => `Cielo / Aurora (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Mejor tramo oscuro (${score}/100): ${clouds}% de nubes${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Prioriza ausencia de Luna y sol bajo.`,
  snowLightBoostBadge: (pct) => `Nieve: ~${pct}% luz`,
  groupLand: 'Tierra',
  groupSnow: 'Nieve',
  groupSea: 'Mar',
  hereNowLabel: 'Aquí donde estoy',
  hereNowSub: 'Ubicación actual automática · no ocupa plazas',
  hereNowActiveBadge: 'Siguiendo GPS',
};

const CA: ActivityProfilesStrings = {
  profileSectionLabel: 'Perfil d’activitat nocturna',
  hikingTitle: 'Caminada',
  hikingDesc: 'Senderisme a peu sota la llum lunar.',
  runningTitle: 'Running / Trail',
  runningDesc: 'Cursa nocturna: més marge en baixada, ETA en segons i alerta de terra relliscós.',
  runningSlipWarn: 'Terreny humit o relliscós previst: precaució en baixades ràpides.',
  runningIceWarn: 'Risc de gel al sender (~≤1 °C amb humitat): extrema cautela en córrer.',
  mushingTitle: 'Trineus / Mushing',
  mushingDesc: 'Trineu de gossos: alertes tèrmiques canines, més marge, vent aparent i neu.',
  skiTitle: 'Esquí / Raquetes',
  skiDesc: 'Travessa nocturna i raquetes: regel, pendent d’allaus, llum plana i neu.',
  skiArvaNotice: 'Orientatiu: no substitueix BPA oficial ni detecta trepitjaneus. Porta ARVA, pala i sonda.',
  marineTitle: 'Nàutica / Caiac',
  marineDesc: 'Vela, caiac o SUP nocturn: onatge, temp. de l’aigua, corrent, boira marina i camí lunar.',
  marineSafetyNotice: 'Orientatiu: NO substitueix cartes nàutiques oficials, VHF, AIS ni comunicat marítim.',
  auroraTitle: 'Estrelles i Aurora',
  auroraDesc: 'Observació nocturna, astrofotografia i aurores. Prioritza foscor real.',
  snowCoverToggle: 'Terreny nevat (ajusta llum estimada)',
  canineVetDisclaimer: 'Orientatiu (IFSS / °F+%H). No substitueix criteri veterinari.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `Calor crítica per a gossos (°F+%H: ${v}). Evitar esforç.`
      : 'Calor crítica per a gossos (≥18 °C). Evitar esforç.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Precaució calor canina (°F+%H: ${v}). Hidratar i escurçar.`
      : 'Precaució calor canina (≥15 °C). Hidratar i escurçar.',
  canineColdDanger: (t) => `Fred extrem (ST aparent ${t}). Risc a coixinets/orelles.`,
  canineColdCaution: (t) => `Fred exigent (ST aparent ${t} · ref. IFSS −18 °C).`,
  canineOverflowCaution: 'Risc de neu humida / overflow (~0 °C). Revisar potes.',
  canineOkLabel: (t) => `Rang tèrmic òptim · ST aparent ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Cel/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Cel fosc ${score}/100 (sense Kp offline)`,
  pickerTitle: 'Activitat per defecte',
  pickerSubtitle: 'Adapta la finestra òptima, les alertes i el radar.',
  pickerDoneBtn: 'Fet',
  changeActivityAria: (name) => `Activitat: ${name}. Toca per canviar`,
  defaultActivityRowLabel: 'Activitat per defecte',
  auroraWindowTitle: (dur) => `Cel / Aurora (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Millor tram fosc (${score}/100): ${clouds}% de núvols${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Prioritza absència de Lluna i sol baix.`,
  snowLightBoostBadge: (pct) => `Neu: ~${pct}% llum`,
  groupLand: 'Terra',
  groupSnow: 'Neu',
  groupSea: 'Mar',
  hereNowLabel: 'Aquí on soc',
  hereNowSub: 'Ubicació actual automàtica · no ocupa places',
  hereNowActiveBadge: 'Seguint GPS',
};

const EN: ActivityProfilesStrings = {
  profileSectionLabel: 'Night activity profile',
  hikingTitle: 'Hike',
  hikingDesc: 'Night hiking and walking under moonlight.',
  runningTitle: 'Trail Running',
  runningDesc: 'Night running: extra reaction margin, seconds ETA & wet/slip alerts.',
  runningSlipWarn: 'Wet or slippery trail expected: take care on fast descents.',
  runningIceWarn: 'Ice risk on trail (~≤1 °C with moisture): extra caution running.',
  mushingTitle: 'Sled / Mushing',
  mushingDesc: 'Dog sledding: canine thermal alerts, faster radar margin, wind chill & snow light.',
  skiTitle: 'Ski / Snowshoes',
  skiDesc: 'Night ski touring & snowshoes: refreeze, avalanche slopes, flat light & snow.',
  skiArvaNotice: 'Advisory only: no official avalanche bulletin or snowcat detection. Carry transceiver, shovel & probe.',
  marineTitle: 'Sea / Kayak',
  marineDesc: 'Night sailing, kayak or SUP: waves, water temp, currents, sea fog & moon path.',
  marineSafetyNotice: 'Advisory only: does NOT replace official nautical charts, VHF, AIS or marine forecasts.',
  auroraTitle: 'Stars & Aurora',
  auroraDesc: 'Stargazing, astrophotography & northern lights. Prioritizes dark skies.',
  snowCoverToggle: 'Snow cover (adjusts estimated moonlight)',
  canineVetDisclaimer: 'Advisory only (IFSS / °F+%H). Does not replace vet judgment.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `High heat risk for dogs (°F+%H: ${v}). Avoid pulling.`
      : 'High heat risk for dogs (≥18 °C). Avoid pulling.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Heat caution for dogs (°F+%H: ${v}). Shorten & hydrate.`
      : 'Heat caution for dogs (≥15 °C). Shorten & hydrate.',
  canineColdDanger: (t) => `Extreme cold (apparent ${t}). Protect paws & ears.`,
  canineColdCaution: (t) => `Cold caution (apparent ${t} · IFSS −18 °C ref.).`,
  canineOverflowCaution: 'Slush / overflow risk (~0 °C). Check paws.',
  canineOkLabel: (t) => `Good thermal range · apparent ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Dark/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Dark sky ${score}/100 (Kp offline)`,
  pickerTitle: 'Default activity',
  pickerSubtitle: 'Adapts the optimal window, alerts and radar.',
  pickerDoneBtn: 'Done',
  changeActivityAria: (name) => `Activity: ${name}. Tap to change`,
  defaultActivityRowLabel: 'Default activity',
  auroraWindowTitle: (dur) => `Stars / Aurora (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Darkest clear slot (${score}/100): ${clouds}% clouds${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Prioritizes dark skies & Moon down.`,
  snowLightBoostBadge: (pct) => `Snow: ~${pct}% light`,
  groupLand: 'Land',
  groupSnow: 'Snow',
  groupSea: 'Sea',
  hereNowLabel: 'Where I am now',
  hereNowSub: 'Automatic current location · uses no saved slots',
  hereNowActiveBadge: 'Following GPS',
};

const NO: ActivityProfilesStrings = {
  profileSectionLabel: 'Nattaktivitetsprofil',
  hikingTitle: 'Fottur',
  hikingDesc: 'Fottur i måneskinn.',
  runningTitle: 'Terrengløp',
  runningDesc: 'Nattløping: større varslingsmargin, ETA i sekunder og glattføre-varsel.',
  runningSlipWarn: 'Vått eller glatt føre ventet: vær forsiktig i raske utforkjøringer.',
  runningIceWarn: 'Isfare på stien (~≤1 °C med fuktighet): ekstra forsiktig ved løping.',
  mushingTitle: 'Hundekjøring',
  mushingDesc: 'Hundeslede: termiske hundevarsler, større margin, vindkjøling og snølys.',
  skiTitle: 'Ski / Truger',
  skiDesc: 'Topptur og truger i mørke: skare, skredhelling, flatt lys og snø.',
  skiArvaNotice: 'Veiledende: erstatter ikke Varsom eller varsler om tråkkemaskin. Ta med søker, spade og stang.',
  marineTitle: 'Sjø / Kajakk',
  marineDesc: 'Nattseiling, kajakk eller SUP: bølger, vanntemp., strøm, havtåke og månesti.',
  marineSafetyNotice: 'Veiledende: erstatter IKKE offisielle sjøkart, VHF, AIS eller maritim værmelding.',
  auroraTitle: 'Stjerner og Nordlys',
  auroraDesc: 'Stjernekikking, astrofoto og nordlys. Prioriterer ekte mørke.',
  snowCoverToggle: 'Snødekke (justerer anslått lys)',
  canineVetDisclaimer: 'Veiledende (IFSS / °F+%H). Erstatter ikke veterinær.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `Kritisk varme for hunder (°F+%H: ${v}). Unngå trekk.`
      : 'Kritisk varme for hunder (≥18 °C). Unngå trekk.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Varmevarsel for hunder (°F+%H: ${v}). Kort ned og gi vann.`
      : 'Varmevarsel for hunder (≥15 °C). Kort ned og gi vann.',
  canineColdDanger: (t) => `Ekstrem kulde (følt ${t}). Beskytt poter og ører.`,
  canineColdCaution: (t) => `Kuldevarsel (følt ${t} · IFSS −18 °C ref.).`,
  canineOverflowCaution: 'Fare for sørpe / overvann (~0 °C). Sjekk poter.',
  canineOkLabel: (t) => `Godt temperaturområde · følt ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Mørke/Nordlys ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Stjernehimmel ${score}/100 (Kp offline)`,
  pickerTitle: 'Standardaktivitet',
  pickerSubtitle: 'Tilpasser optimalt vindu, varsler og radar.',
  pickerDoneBtn: 'Ferdig',
  changeActivityAria: (name) => `Aktivitet: ${name}. Trykk for å bytte`,
  defaultActivityRowLabel: 'Standardaktivitet',
  auroraWindowTitle: (dur) => `Stjerner / Nordlys (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Mørkeste klare periode (${score}/100): ${clouds}% skyer${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Prioriterer ekte mørke.`,
  snowLightBoostBadge: (pct) => `Snø: ~${pct}% lys`,
  groupLand: 'Land',
  groupSnow: 'Snø',
  groupSea: 'Sjø',
  hereNowLabel: 'Der jeg er nå',
  hereNowSub: 'Automatisk posisjon · bruker ingen lagrede plasser',
  hereNowActiveBadge: 'Følger GPS',
};

const FR: ActivityProfilesStrings = {
  profileSectionLabel: 'Profil d’activité nocturne',
  hikingTitle: 'Randonnée',
  hikingDesc: 'Marche nocturne sous la lumière de la lune.',
  runningTitle: 'Trail / Course',
  runningDesc: 'Course nocturne : marge accrue, ETA en secondes et alerte sol glissant.',
  runningSlipWarn: 'Sol humide ou glissant prévu : prudence en descente rapide.',
  runningIceWarn: 'Risque de verglas (~≤1 °C avec humidité) : prudence en courant.',
  mushingTitle: 'Traîneau / Mushing',
  mushingDesc: 'Chiens de traîneau : alertes thermiques canines, marge radar, vent apparent et neige.',
  skiTitle: 'Ski / Raquettes',
  skiDesc: 'Ski de rando et raquettes : regel, pentes avalancheuses, jour blanc et neige.',
  skiArvaNotice: 'Indicatif : ne remplace pas le BERA ni la détection des dameuses. DVA, pelle et sonde.',
  marineTitle: 'Nautisme / Kayak',
  marineDesc: 'Voile, kayak ou SUP de nuit : houle, temp. de l’eau, courant, brume marine et reflet lunaire.',
  marineSafetyNotice: 'Indicatif : ne remplace PAS les cartes nautiques, VHF, AIS ni le bulletin marin officiel.',
  auroraTitle: 'Étoiles et Aurores',
  auroraDesc: 'Observation du ciel, astrophotographie et aurores. Priorité à l’obscurité.',
  snowCoverToggle: 'Terrain enneigé (ajuste la lumière estimée)',
  canineVetDisclaimer: 'Indicatif (IFSS / °F+%H). Ne remplace pas un avis vétérinaire.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `Chaleur critique pour chiens (°F+%H : ${v}). Éviter l’effort.`
      : 'Chaleur critique pour chiens (≥18 °C). Éviter l’effort.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Prudence chaleur canine (°F+%H : ${v}). Raccourcir et hydrater.`
      : 'Prudence chaleur canine (≥15 °C). Raccourcir et hydrater.',
  canineColdDanger: (t) => `Froid extrême (ressenti ${t}). Protéger coussinets/oreilles.`,
  canineColdCaution: (t) => `Froid exigeant (ressenti ${t} · réf. IFSS −18 °C).`,
  canineOverflowCaution: 'Risque de neige humide / overflow (~0 °C). Vérifier les pattes.',
  canineOkLabel: (t) => `Plage thermique adaptée · ressenti ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Ciel/Aurores ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Ciel sombre ${score}/100 (Kp hors ligne)`,
  pickerTitle: 'Activité par défaut',
  pickerSubtitle: 'Adapte la fenêtre optimale, les alertes et le radar.',
  pickerDoneBtn: 'Valider',
  changeActivityAria: (name) => `Activité : ${name}. Toucher pour changer`,
  defaultActivityRowLabel: 'Activité par défaut',
  auroraWindowTitle: (dur) => `Ciel / Aurores (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Meilleur créneau sombre (${score}/100) : ${clouds}% nuages${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Priorité à l’obscurité.`,
  snowLightBoostBadge: (pct) => `Neige : ~${pct}% lumière`,
  groupLand: 'Terre',
  groupSnow: 'Neige',
  groupSea: 'Mer',
  hereNowLabel: 'Là où je suis',
  hereNowSub: 'Position actuelle auto · sans place utilisée',
  hereNowActiveBadge: 'Suivi GPS',
};

const DE: ActivityProfilesStrings = {
  profileSectionLabel: 'Nachtaktivitätsprofil',
  hikingTitle: 'Wanderung',
  hikingDesc: 'Nachtwandern im Mondlicht.',
  runningTitle: 'Trailrunning',
  runningDesc: 'Nachtlauf: mehr Warnabstand, Sekunden-ETA & Rutschwarnung.',
  runningSlipWarn: 'Feuchter oder rutschiger Weg erwartet: Vorsicht bei schnellen Abstiegen.',
  runningIceWarn: 'Eisgefahr auf dem Trail (~≤1 °C mit Nässe): Vorsicht beim Laufen.',
  mushingTitle: 'Schlitten / Mushing',
  mushingDesc: 'Hundeschlitten: Hunde-Temperaturalarm, mehr Warnabstand, Windchill & Schnee.',
  skiTitle: 'Ski / Schneeschuh',
  skiDesc: 'Skitour & Schneeschuhe: Wiedergefrieren, Lawinenhang, flaches Licht & Schnee.',
  skiArvaNotice: 'Richtwert: kein offizieller Lawinenbericht, keine Pistenraupen-Erkennung. LVS/Schaufel/Sonde.',
  marineTitle: 'Boot / Kajak',
  marineDesc: 'Nachtsegeln, Kajak oder SUP: Wellen, Wassertemp., Strömung, Seenebel & Mondpfad.',
  marineSafetyNotice: 'Richtwert: ersetzt KEINE Seekarten, VHF, AIS oder offiziellen Seewetterberichte.',
  auroraTitle: 'Sterne & Polarlicht',
  auroraDesc: 'Himmelsbeobachtung, Astrofoto & Polarlicht. Fokus auf Dunkelheit.',
  snowCoverToggle: 'Schneedecke (passt geschätztes Licht an)',
  canineVetDisclaimer: 'Richtwert (IFSS / °F+%H). Ersetzt keinen Tierarzt.',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `Kritische Hitze für Hunde (°F+%H: ${v}). Ziehen vermeiden.`
      : 'Kritische Hitze für Hunde (≥18 °C). Ziehen vermeiden.',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `Hitzewarnung für Hunde (°F+%H: ${v}). Kürzen & tränken.`
      : 'Hitzewarnung für Hunde (≥15 °C). Kürzen & tränken.',
  canineColdDanger: (t) => `Extreme Kälte (gefühlt ${t}). Pfoten/Ohren schützen.`,
  canineColdCaution: (t) => `Kältehinweis (gefühlt ${t} · IFSS −18 °C Ref.).`,
  canineOverflowCaution: 'Matschnässe- / Overflow-Risiko (~0 °C). Pfoten prüfen.',
  canineOkLabel: (t) => `Guter Temperaturbereich · gefühlt ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `Himmel/Polarlicht ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Dunkler Himmel ${score}/100 (Kp offline)`,
  pickerTitle: 'Standardaktivität',
  pickerSubtitle: 'Passt Zeitfenster, Warnungen und Radar an.',
  pickerDoneBtn: 'Fertig',
  changeActivityAria: (name) => `Aktivität: ${name}. Tippen zum Ändern`,
  defaultActivityRowLabel: 'Standardaktivität',
  auroraWindowTitle: (dur) => `Sterne / Polarlicht (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `Dunkelstes klares Fenster (${score}/100): ${clouds}% Wolken${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}. Fokus auf Dunkelheit.`,
  snowLightBoostBadge: (pct) => `Schnee: ~${pct}% Licht`,
  groupLand: 'Land',
  groupSnow: 'Schnee',
  groupSea: 'Meer',
  hereNowLabel: 'Wo ich gerade bin',
  hereNowSub: 'Automatischer Standort · kein Speicherplatz belegt',
  hereNowActiveBadge: 'GPS folgt',
};

const ZH: ActivityProfilesStrings = {
  profileSectionLabel: '夜间活动模式',
  hikingTitle: '徒步',
  hikingDesc: '月光下的夜间徒步。',
  runningTitle: '越野跑',
  runningDesc: '夜跑：提前预警、秒级ETA与湿滑提醒。',
  runningSlipWarn: '预计路面潮湿或湿滑：下坡请减速小心。',
  runningIceWarn: '路面结冰风险（约 ≤1 °C 且潮湿）：跑步务必谨慎。',
  mushingTitle: '雪橇 / 犬拉',
  mushingDesc: '犬拉雪橇：犬只温度警报、提前预警、体感风寒与雪地反光。',
  skiTitle: '滑雪 / 雪鞋',
  skiDesc: '夜间滑雪与雪鞋：再冻结、雪崩坡度、平光无起伏与雪面。',
  skiArvaNotice: '仅供参考：不含官方雪崩公报或压雪机检测。请携带信标、雪铲与探杆。',
  marineTitle: '航海 / 皮划艇',
  marineDesc: '夜间帆船、皮划艇或桨板：浪高、水温、海流、海雾与月光带。',
  marineSafetyNotice: '仅供参考：不能替代官方海图、VHF、AIS 或海洋气象预报。',
  auroraTitle: '星空与极光',
  auroraDesc: '观星、星空摄影与极光。优先真黑夜评分。',
  snowCoverToggle: '积雪地面（调整估算月光）',
  canineVetDisclaimer: '仅供参考（IFSS / °F+%H），不能替代兽医判断。',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `犬只高温危险（°F+%H: ${v}），请避免拉行。`
      : '犬只高温危险（≥18 °C），请避免拉行。',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `犬只防热提示（°F+%H: ${v}），请缩短行程并补水。`
      : '犬只防热提示（≥15 °C），请缩短行程并补水。',
  canineColdDanger: (t) => `极寒风险（体感 ${t}），请保护爪垫与耳朵。`,
  canineColdCaution: (t) => `低温提示（体感 ${t} · IFSS −18 °C 参考）。`,
  canineOverflowCaution: '冰面暗水 / 湿雪风险（约 0 °C），请检查爪部。',
  canineOkLabel: (t) => `适宜温度范围 · 体感 ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `星空/极光 ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `暗夜评分 ${score}/100（离线无 Kp）`,
  pickerTitle: '默认活动',
  pickerSubtitle: '自动调整最佳窗口、警报与雷达。',
  pickerDoneBtn: '完成',
  changeActivityAria: (name) => `活动：${name}。点击切换`,
  defaultActivityRowLabel: '默认活动',
  auroraWindowTitle: (dur) => `星空 / 极光 (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `最暗晴朗时段 (${score}/100)：云量 ${clouds}%${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}。优先真黑夜。`,
  snowLightBoostBadge: (pct) => `积雪：~${pct}% 光照`,
  groupLand: '陆地',
  groupSnow: '雪地',
  groupSea: '海洋',
  hereNowLabel: '我现在的位置',
  hereNowSub: '自动定位当前位置 · 不占用收藏名额',
  hereNowActiveBadge: '跟随 GPS',
};

const JA: ActivityProfilesStrings = {
  profileSectionLabel: 'ナイトアクティビティ',
  hikingTitle: 'ハイキング',
  hikingDesc: '月明かりの下のナイトハイク。',
  runningTitle: 'トレイルラン',
  runningDesc: 'ナイトラン：余裕ある警報・秒単位ETA・滑り注意。',
  runningSlipWarn: '濡れ・滑りやすい路面が予想されます：下りは要注意。',
  runningIceWarn: '路面凍結の恐れ（約≤1 °C＋湿気）：走行時は要注意。',
  mushingTitle: '犬ぞり / マッシング',
  mushingDesc: '犬ぞり専用：犬の温度警報・警報余裕・体感風冷・雪面反射。',
  skiTitle: 'スキー / スノーシュー',
  skiDesc: 'ナイトスキー・雪山歩行：再凍結・雪崩斜面・フラット光・雪面。',
  skiArvaNotice: '目安値：公式雪崩情報や圧雪車の検知なし。ビーコン・スコップ・プローブを携行。',
  marineTitle: 'マリン / カヤック',
  marineDesc: 'ナイトセーリング・カヤック・SUP：波高・水温・潮流・海霧・ムーンロード。',
  marineSafetyNotice: '目安値：公式海図・VHF・AIS・海上予報の代替にはなりません。',
  auroraTitle: '星空とオーロラ',
  auroraDesc: '天体観測・星景撮影・オーロラ。暗闇を最優先評価。',
  snowCoverToggle: '積雪あり（推定月光を補正）',
  canineVetDisclaimer: '目安値（IFSS / °F+%H）。獣医の判断を代替しません。',
  canineHeatDanger: (v) =>
    v !== undefined
      ? `犬に危険な高温（°F+%H: ${v}）。牽引を避けてください。`
      : '犬に危険な高温（≥18 °C）。牽引を避けてください。',
  canineHeatCaution: (v) =>
    v !== undefined
      ? `犬の暑さ注意（°F+%H: ${v}）。短縮と給水を。`
      : '犬の暑さ注意（≥15 °C）。短縮と給水を。',
  canineColdDanger: (t) => `極寒リスク（体感 ${t}）。肉球と耳を保護。`,
  canineColdCaution: (t) => `低温注意（体感 ${t} · IFSS −18 °C 基準）。`,
  canineOverflowCaution: '濡れ雪 / オーバーフロー注意（約0 °C）。足元を確認。',
  canineOkLabel: (t) => `適温レンジ · 体感 ${t}`,
  auroraPillLabel: (score, kp, prob) =>
    `星空/オーロラ ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `暗夜スコア ${score}/100（Kp オフライン）`,
  pickerTitle: 'デフォルトの活動',
  pickerSubtitle: '最適ウィンドウ・警報・レーダーを最適化します。',
  pickerDoneBtn: '完了',
  changeActivityAria: (name) => `活動: ${name}。タップして変更`,
  defaultActivityRowLabel: 'デフォルトの活動',
  auroraWindowTitle: (dur) => `星空 / オーロラ (${dur})`,
  auroraWindowSummary: (score, clouds, kp) =>
    `最も暗い晴天枠 (${score}/100)：雲量 ${clouds}%${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}。暗闇を優先評価。`,
  snowLightBoostBadge: (pct) => `積雪：約${pct}% 光`,
  groupLand: '陸上',
  groupSnow: '雪上',
  groupSea: '海上',
  hereNowLabel: '現在地',
  hereNowSub: '現在の場所を自動追従 · 保存枠を使いません',
  hereNowActiveBadge: 'GPS 追従中',
};

const MAP: Record<AppLanguage, ActivityProfilesStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getActivityProfilesStrings(lang: AppLanguage): ActivityProfilesStrings {
  return MAP[lang] ?? ES;
}
