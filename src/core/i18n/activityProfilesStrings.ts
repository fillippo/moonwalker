import type { AppLanguage } from './translations';

export interface ActivityProfilesStrings {
  readonly profileSectionLabel: string;
  readonly hikingTitle: string;
  readonly hikingDesc: string;
  readonly mushingTitle: string;
  readonly mushingDesc: string;
  readonly auroraTitle: string;
  readonly auroraDesc: string;
  readonly snowCoverToggle: string;
  readonly canineVetDisclaimer: string;
  readonly canineHeatDanger: (fPlusH?: number) => string;
  readonly canineHeatCaution: (fPlusH?: number) => string;
  readonly canineColdDanger: (chillC: number) => string;
  readonly canineColdCaution: (chillC: number) => string;
  readonly canineOverflowCaution: string;
  readonly canineOkLabel: (chillC: number) => string;
  readonly auroraPillLabel: (score: number, kp?: number | null, prob?: number | null) => string;
  readonly auroraOfflineLabel: (score: number) => string;
}

const ES: ActivityProfilesStrings = {
  profileSectionLabel: 'Perfil de actividad nocturna',
  hikingTitle: 'Caminata',
  hikingDesc: 'Senderismo y trail a pie bajo la luz lunar.',
  mushingTitle: 'Trineos / Nieve',
  mushingDesc: 'Mushing, raquetas y esquí. Mayor margen de aviso, viento aparente y nieve.',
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
  canineColdDanger: (c) => `Frío extremo (ST aparente ${c} °C). Riesgo en almohadillas/orejas.`,
  canineColdCaution: (c) => `Frío exigente (ST aparente ${c} °C · ref. IFSS −18 °C).`,
  canineOverflowCaution: 'Riesgo de nieve húmeda / overflow (~0 °C). Revisar patas.',
  canineOkLabel: (c) => `Rango térmico óptimo · ST aparente ${c} °C`,
  auroraPillLabel: (score, kp, prob) =>
    `Cielo/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Cielo oscuro ${score}/100 (sin Kp offline)`,
};

const CA: ActivityProfilesStrings = {
  ...ES,
  profileSectionLabel: 'Perfil d’activitat nocturna',
  hikingTitle: 'Caminada',
  hikingDesc: 'Senderisme i trail a peu sota la llum lunar.',
  mushingTitle: 'Trineus / Neu',
  mushingDesc: 'Mushing, raquetes i esquí. Més marge d’avís, vent aparent i neu.',
  auroraTitle: 'Estrelles i Aurora',
  auroraDesc: 'Observació nocturna, astrofotografia i aurores. Prioritza foscor real.',
  snowCoverToggle: 'Terreny nevat (ajusta llum estimada)',
  canineVetDisclaimer: 'Orientatiu (IFSS / °F+%H). No substitueix criteri veterinari.',
  auroraPillLabel: (score, kp, prob) =>
    `Cel/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Cel fosc ${score}/100 (sense Kp offline)`,
};

const EN: ActivityProfilesStrings = {
  profileSectionLabel: 'Night activity profile',
  hikingTitle: 'Hike',
  hikingDesc: 'Night hiking and trail walking under moonlight.',
  mushingTitle: 'Sled / Snow',
  mushingDesc: 'Mushing, snowshoes & ski tour. Faster radar margin, wind chill & snow light.',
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
  canineColdDanger: (c) => `Extreme cold (apparent ${c} °C). Protect paws & ears.`,
  canineColdCaution: (c) => `Cold caution (apparent ${c} °C · IFSS −18 °C ref.).`,
  canineOverflowCaution: 'Slush / overflow risk (~0 °C). Check paws.',
  canineOkLabel: (c) => `Good thermal range · apparent ${c} °C`,
  auroraPillLabel: (score, kp, prob) =>
    `Dark/Aurora ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Dark sky ${score}/100 (Kp offline)`,
};

const NO: ActivityProfilesStrings = {
  ...EN,
  profileSectionLabel: 'Nattaktivitetsprofil',
  hikingTitle: 'Fottur',
  hikingDesc: 'Fottur i måneskinn.',
  mushingTitle: 'Hundekjøring / Snø',
  mushingDesc: 'Slede, truger og ski. Større varslingsmargin, vindkjøling og snølys.',
  auroraTitle: 'Stjerner og Nordlys',
  auroraDesc: 'Stjernekikking, astrofoto og nordlys. Prioriterer ekte mørke.',
  snowCoverToggle: 'Snødekke (justerer anslått lys)',
  canineVetDisclaimer: 'Veiledende (IFSS / °F+%H). Erstatter ikke veterinær.',
  auroraPillLabel: (score, kp, prob) =>
    `Mørke/Nordlys ${score}/100${kp !== null && kp !== undefined ? ` · Kp ${kp.toFixed(1)}` : ''}${prob !== null && prob !== undefined ? ` · ${Math.round(prob)}%` : ''}`,
  auroraOfflineLabel: (score) => `Stjernehimmel ${score}/100 (Kp offline)`,
};

const FR: ActivityProfilesStrings = {
  ...EN,
  profileSectionLabel: 'Profil d’activité nocturne',
  hikingTitle: 'Randonnée',
  hikingDesc: 'Marche nocturne sous la lumière de la lune.',
  mushingTitle: 'Traîneau / Neige',
  mushingDesc: 'Mushing, raquettes et ski. Marge radar accrue, vent apparent et neige.',
  auroraTitle: 'Étoiles et Aurores',
  auroraDesc: 'Observation du ciel, astrophotographie et aurores. Priorité à l’obscurité.',
  snowCoverToggle: 'Terrain enneigé (ajuste la lumière estimée)',
};

const DE: ActivityProfilesStrings = {
  ...EN,
  profileSectionLabel: 'Nachtaktivitätsprofil',
  hikingTitle: 'Wanderung',
  hikingDesc: 'Nachtwandern im Mondlicht.',
  mushingTitle: 'Schlitten / Schnee',
  mushingDesc: 'Mushing, Schneeschuh & Ski. Mehr Warnabstand, Windchill & Schnee.',
  auroraTitle: 'Sterne & Polarlicht',
  auroraDesc: 'Himmelsbeobachtung, Astrofoto & Polarlicht. Fokus auf Dunkelheit.',
  snowCoverToggle: 'Schneedecke (passt geschätztes Licht an)',
};

const ZH: ActivityProfilesStrings = {
  ...EN,
  profileSectionLabel: '夜间活动模式',
  hikingTitle: '徒步',
  hikingDesc: '月光下的夜间徒步与越野。',
  mushingTitle: '雪橇 / 雪地',
  mushingDesc: '犬拉雪橇、雪鞋与滑雪。提前预警、体感风寒与雪地反光。',
  auroraTitle: '星空与极光',
  auroraDesc: '观星、星空摄影与极光。优先真黑夜评分。',
  snowCoverToggle: '积雪地面（调整估算月光）',
};

const JA: ActivityProfilesStrings = {
  ...EN,
  profileSectionLabel: 'ナイトアクティビティ',
  hikingTitle: 'ハイキング',
  hikingDesc: '月明かりの下のナイトハイク。',
  mushingTitle: '犬ぞり / 雪山',
  mushingDesc: 'マッシング・スノーシュー・スキー。警報余裕・体感風冷・雪面反射。',
  auroraTitle: '星空とオーロラ',
  auroraDesc: '天体観測・星景撮影・オーロラ。暗闇を最優先評価。',
  snowCoverToggle: '積雪あり（推定月光を補正）',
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
