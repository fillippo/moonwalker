import type { AppLanguage } from './translations';

export interface RiskMatrixStrings {
  readonly intensityLabel: string;
  readonly intEasy: string;
  readonly intModerate: string;
  readonly intHigh: string;
  readonly experienceLabel: string;
  readonly expBeginner: string;
  readonly expIntermediate: string;
  readonly expExpert: string;
  readonly rescaledNote: (fromName: string, toName: string) => string;
  readonly thirdLabels: readonly [string, string, string];
  readonly steepIceMsg: (slopePct: number, thirdLabel?: string | null) => string;
  readonly historicalSurfaceMsg: (surfaces: string) => string;
  readonly riskDisclaimerLine: string;
  readonly safetyGateRiskBullet: string;
}

const ES: RiskMatrixStrings = {
  intensityLabel: 'Intensidad prevista',
  intEasy: 'Suave',
  intModerate: 'Media',
  intHigh: 'Alta',
  experienceLabel: 'Experiencia nocturna',
  expBeginner: 'Iniciación',
  expIntermediate: 'Habitual',
  expExpert: 'Experto',
  rescaledNote: (from, to) => `Grabada en ${from} · riesgos reescalados para ${to}.`,
  thirdLabels: ['inicio', 'tramo central', 'tramo final'],
  steepIceMsg: (pct, third) =>
    third
      ? `Pendiente pronunciada (~${pct}% en ${third}) con humedad/frío: alto riesgo de resbalar.`
      : `Pendiente pronunciada (~${pct}%) con humedad/frío: alto riesgo de resbalar.`,
  historicalSurfaceMsg: (s) => `Superficie registrada anteriormente: ${s}.`,
  riskDisclaimerLine: 'Estimación orientativa de condiciones físicas: la decisión final es siempre tuya.',
  safetyGateRiskBullet:
    'Los avisos de riesgo, las ponderaciones por actividad/intensidad/experiencia y los datos de rutas .gpx son estimaciones orientativas de condiciones físicas. La decisión final sobre si salir, qué ritmo llevar y qué equipo utilizar corresponde siempre al usuario.',
};

const CA: RiskMatrixStrings = {
  intensityLabel: 'Intensitat prevista',
  intEasy: 'Suau',
  intModerate: 'Mitjana',
  intHigh: 'Alta',
  experienceLabel: 'Experiència nocturna',
  expBeginner: 'Iniciació',
  expIntermediate: 'Habitual',
  expExpert: 'Expert',
  rescaledNote: (from, to) => `Gravada en ${from} · riscos reescalats per a ${to}.`,
  thirdLabels: ['inici', 'tram central', 'tram final'],
  steepIceMsg: (pct, third) =>
    third
      ? `Pendent pronunciada (~${pct}% a ${third}) amb humitat/fred: risc alt de relliscar.`
      : `Pendent pronunciada (~${pct}%) amb humitat/fred: risc alt de relliscar.`,
  historicalSurfaceMsg: (s) => `Superfície registrada anteriorment: ${s}.`,
  riskDisclaimerLine: 'Estimació orientativa de condicions físiques: la decisió final és sempre teva.',
  safetyGateRiskBullet:
    'Els avisos de risc, les ponderacions per activitat/intensitat/experiència i les dades de rutes .gpx són estimacions orientatives de condicions físiques. La decisió final sobre si sortir, el ritme i l’equip correspon sempre a l’usuari.',
};

const EN: RiskMatrixStrings = {
  intensityLabel: 'Planned intensity',
  intEasy: 'Easy',
  intModerate: 'Moderate',
  intHigh: 'High',
  experienceLabel: 'Night experience',
  expBeginner: 'Beginner',
  expIntermediate: 'Regular',
  expExpert: 'Expert',
  rescaledNote: (from, to) => `Recorded as ${from} · risks rescaled for ${to}.`,
  thirdLabels: ['start', 'middle third', 'final third'],
  steepIceMsg: (pct, third) =>
    third
      ? `Steep slope (~${pct}% in ${third}) with moisture/cold: high slip risk.`
      : `Steep slope (~${pct}%) with moisture/cold: high slip risk.`,
  historicalSurfaceMsg: (s) => `Previously recorded surface: ${s}.`,
  riskDisclaimerLine: 'Advisory estimate of physical conditions: the final decision is always yours.',
  safetyGateRiskBullet:
    'Risk alerts, activity/intensity/experience weightings, and .gpx route metadata are advisory estimates of physical conditions only. You always bear final responsibility for deciding whether to go, your pace, and your gear.',
};

const NO: RiskMatrixStrings = {
  intensityLabel: 'Planlagt intensitet',
  intEasy: 'Rolig',
  intModerate: 'Middels',
  intHigh: 'Høy',
  experienceLabel: 'Natterfaring',
  expBeginner: 'Nybegynner',
  expIntermediate: 'Erfaren',
  expExpert: 'Ekspert',
  rescaledNote: (from, to) => `Registrert som ${from} · risiko skalert for ${to}.`,
  thirdLabels: ['start', 'midtre del', 'siste del'],
  steepIceMsg: (pct, third) =>
    third
      ? `Bratt helning (~${pct}% i ${third}) med fukt/kulde: høy sklifare.`
      : `Bratt helning (~${pct}%) med fukt/kulde: høy sklifare.`,
  historicalSurfaceMsg: (s) => `Tidligere registrert underlag: ${s}.`,
  riskDisclaimerLine: 'Veiledende estimat av fysiske forhold: endelig avgjørelse er alltid din.',
  safetyGateRiskBullet:
    'Risikovarsler, vekting etter aktivitet/intensitet/erfaring og .gpx-metadata er kun veiledende estimater av fysiske forhold. Den endelige beslutningen om tur, tempo og utstyr ligger alltid hos brukeren.',
};

const FR: RiskMatrixStrings = {
  intensityLabel: 'Intensité prévue',
  intEasy: 'Douce',
  intModerate: 'Modérée',
  intHigh: 'Élevée',
  experienceLabel: 'Expérience nocturne',
  expBeginner: 'Débutant',
  expIntermediate: 'Habitué',
  expExpert: 'Expert',
  rescaledNote: (from, to) => `Enregistrée en ${from} · risques recalculés pour ${to}.`,
  thirdLabels: ['début', 'tiers central', 'tiers final'],
  steepIceMsg: (pct, third) =>
    third
      ? `Pente raide (~${pct}% au ${third}) avec humidité/froid : fort risque de glissade.`
      : `Pente raide (~${pct}%) avec humidité/froid : fort risque de glissade.`,
  historicalSurfaceMsg: (s) => `Surface relevée précédemment : ${s}.`,
  riskDisclaimerLine: 'Estimation indicative des conditions physiques : la décision finale vous appartient.',
  safetyGateRiskBullet:
    'Les alertes de risque, pondérations par activité/intensité/expérience et métadonnées .gpx sont des estimations indicatives des conditions physiques. La décision finale de partir, le rythme et l’équipement appartiennent toujours à l’utilisateur.',
};

const DE: RiskMatrixStrings = {
  intensityLabel: 'Geplante Intensität',
  intEasy: 'Locker',
  intModerate: 'Mittel',
  intHigh: 'Hoch',
  experienceLabel: 'Nachterfahrung',
  expBeginner: 'Einsteiger',
  expIntermediate: 'Geübt',
  expExpert: 'Experte',
  rescaledNote: (from, to) => `Aufgezeichnet als ${from} · Risiken angepasst für ${to}.`,
  thirdLabels: ['Start', 'Mittelteil', 'Schluss'],
  steepIceMsg: (pct, third) =>
    third
      ? `Steiler Hang (~${pct}% im ${third}) bei Nässe/Kälte: hohe Rutschgefahr.`
      : `Steiler Hang (~${pct}%) bei Nässe/Kälte: hohe Rutschgefahr.`,
  historicalSurfaceMsg: (s) => `Früher erfasster Untergrund: ${s}.`,
  riskDisclaimerLine: 'Unverbindliche Schätzung physischer Bedingungen: Die Entscheidung liegt immer bei dir.',
  safetyGateRiskBullet:
    'Risikohinweise, Gewichtungen nach Aktivität/Intensität/Erfahrung und .gpx-Metadaten sind unverbindliche Schätzungen physischer Bedingungen. Die letzte Entscheidung über Start, Tempo und Ausrüstung liegt stets beim Nutzer.',
};

const ZH: RiskMatrixStrings = {
  intensityLabel: '预计强度',
  intEasy: '轻松',
  intModerate: '中等',
  intHigh: '高强度',
  experienceLabel: '夜间经验',
  expBeginner: '新手',
  expIntermediate: '熟练',
  expExpert: '专家',
  rescaledNote: (from, to) => `按${from}记录 · 已为${to}重新评估风险。`,
  thirdLabels: ['前段', '中段', '后段'],
  steepIceMsg: (pct, third) =>
    third
      ? `陡坡（${third}约 ${pct}%）伴随潮湿/低温：滑倒风险较高。`
      : `陡坡（约 ${pct}%）伴随潮湿/低温：滑倒风险较高。`,
  historicalSurfaceMsg: (s) => `历史记录路面：${s}。`,
  riskDisclaimerLine: '仅为物理条件的参考估算，最终决策始终由您本人做出。',
  safetyGateRiskBullet:
    '风险提示、按活动/强度/经验的加权系数及 .gpx 路线元数据均为物理条件的参考估算。是否出行、配速与装备的最终决策始终由用户自行负责。',
};

const JA: RiskMatrixStrings = {
  intensityLabel: '予定強度',
  intEasy: '軽め',
  intModerate: '標準',
  intHigh: '高強度',
  experienceLabel: '夜間経験',
  expBeginner: '初級',
  expIntermediate: '中級',
  expExpert: '上級',
  rescaledNote: (from, to) => `${from}として記録 · ${to}向けにリスク再評価。`,
  thirdLabels: ['序盤', '中盤', '終盤'],
  steepIceMsg: (pct, third) =>
    third
      ? `急勾配（${third} 約${pct}%）＋湿気/低温：滑倒リスク高。`
      : `急勾配（約${pct}%）＋湿気/低温：滑倒リスク高。`,
  historicalSurfaceMsg: (s) => `過去の路面記録：${s}。`,
  riskDisclaimerLine: '物理的条件の目安推定です。最終判断は常にユーザーご自身が行ってください。',
  safetyGateRiskBullet:
    'リスク警告・活動/強度/経験による重み付け・.gpxメタデータは物理的条件の参考推定です。行動の有無・ペース・装備の最終判断と責任は常にユーザーにあります。',
};

const MAP: Record<AppLanguage, RiskMatrixStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  no: NO,
  fr: FR,
  de: DE,
  zh: ZH,
  ja: JA,
};

export function getRiskMatrixStrings(lang: AppLanguage): RiskMatrixStrings {
  return MAP[lang] ?? ES;
}
