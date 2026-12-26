import type { AppLanguage } from './translations';

export interface NightProfileStrings {
  readonly routeNameLabel: string;
  readonly myHikeTitle: string;
  readonly myHikeTitleDay: string;
  readonly myHikeSubNight: string;
  readonly myHikeSubDay: string;
  readonly headlampLabel: string;
  readonly hlNone: string;
  readonly hlMinimal: string;
  readonly hlPartial: string;
  readonly hlFull: string;
  readonly surfaceLabel: string;
  readonly surfDry: string;
  readonly surfDamp: string;
  readonly surfSlippery: string;
  readonly surfMud: string;
  readonly surfIce: string;
  readonly ratingLabel: string;
  readonly advisoryToggle: string;
  readonly advisorySub: string;
  readonly wetSlipLabel: string;
  readonly lowVisLabel: string;
  readonly darknessLabel: string;
  readonly potentialLabel: string;
  readonly riskLow: string;
  readonly riskMod: string;
  readonly riskHigh: string;
  readonly riskCrit: string;
  readonly darkOpen: string;
  readonly darkMixed: string;
  readonly darkHeadlamp: string;
  readonly potDecent: string;
  readonly potGreat: string;
  readonly potExceptional: string;
  readonly advicePlaceholder: string;
  readonly standardHint: string;
  readonly advWetSlipMsg: (hum?: number) => string;
  readonly advLowVisMsg: string;
  readonly advHeadlampMsg: string;
  readonly advWindMsg: (kmh?: number) => string;
  readonly advUpsideMsg: string;
  readonly advBelowLightMsg: (now: number, min: number) => string;
  readonly shareCompletedCardBtn: string;
  readonly completedCardTitle: string;
  readonly completedCardFooter: string;
  readonly specLinkLabel: string;
  readonly editGpxBtn: string;
  readonly editGpxTitle: string;
  readonly editGpxSaveBtn: string;
  readonly editGpxCancelBtn: string;
  readonly editGpxSavedOk: string;
  readonly editGpxAutoStatsTitle: string;
  readonly editGpxObsNoteLabel: string;
  readonly editGpxObsNotePlaceholder: string;
}

const ES: NightProfileStrings = {
  routeNameLabel: 'Nombre de la ruta',
  myHikeTitle: 'Valoración de la ruta real realizada',
  myHikeTitleDay: 'Valoración de la ruta real (reconocimiento diurno)',
  myHikeSubNight: 'Condiciones reales que has vivido en esta salida.',
  myHikeSubDay: 'Estado real del terreno hoy · de día no aplica valorar frontal.',
  headlampLabel: 'Frontal necesario',
  hlNone: 'Nada',
  hlMinimal: 'Casi nada',
  hlPartial: 'A ratos',
  hlFull: 'Todo',
  surfaceLabel: 'Estado real del suelo',
  surfDry: 'Seco',
  surfDamp: 'Húmedo',
  surfSlippery: 'Resbaladizo',
  surfMud: 'Barro',
  surfIce: 'Hielo/nieve',
  ratingLabel: 'Valoración',
  advisoryToggle: 'Situaciones que pueden complicar una salida nocturna',
  advisorySub: 'Aviso orientativo para quien la haga de noche o con peor tiempo.',
  wetSlipLabel: 'Si llueve / rocío',
  lowVisLabel: 'Con niebla (orientación)',
  darknessLabel: 'Dependencia de luz',
  potentialLabel: 'Con luna llena despejada',
  riskLow: 'Bajo',
  riskMod: 'Mod.',
  riskHigh: 'Alto',
  riskCrit: 'Crítico',
  darkOpen: 'Abierto',
  darkMixed: 'Mixto',
  darkHeadlamp: 'Frontal',
  potDecent: 'Normal',
  potGreat: 'Muy buena',
  potExceptional: 'Excepcional',
  advicePlaceholder: 'Ej.: Losa lisa en km 3 con rocío…',
  standardHint: 'Incluye metadatos mw:night-v1 compatibles con Wikiloc, Komoot, Strava y Garmin.',
  advWetSlipMsg: (hum) =>
    hum !== undefined
      ? `Aviso de autor: riesgo de suelo resbaladizo con humedad (${hum}% hoy).`
      : 'Aviso de autor: riesgo de suelo resbaladizo con lluvia o rocío.',
  advLowVisMsg: 'Aviso de autor: fácil perder el sendero con niebla o nubes bajas.',
  advHeadlampMsg: 'Incluso con luna llena el autor recomienda frontal (bosque/obstáculos).',
  advWindMsg: (kmh) =>
    kmh !== undefined
      ? `Aviso de autor: tramo expuesto al viento (${kmh} km/h previstos).`
      : 'Aviso de autor: tramo expuesto al viento.',
  advUpsideMsg: 'Grabada en condiciones pobres, pero muy recomendable bajo luna llena despejada.',
  advBelowLightMsg: (now, min) => `Luz prevista ${now}% · autor recomienda ≥ ${min}% en suelo.`,
  shareCompletedCardBtn: 'Compartir tarjeta resumen',
  completedCardTitle: 'RUTA NOCTURNA COMPLETADA',
  completedCardFooter: 'Estándar abierto mw:night-v1 · MoonWalker',
  specLinkLabel: 'Ver especificación mw:night-v1 ↗',
  editGpxBtn: 'Editar .gpx',
  editGpxTitle: 'Editar metadatos (.gpx)',
  editGpxSaveBtn: 'Guardar cambios',
  editGpxCancelBtn: 'Cancelar',
  editGpxSavedOk: 'Metadatos actualizados',
  editGpxAutoStatsTitle: 'Datos registrados',
  editGpxObsNoteLabel: 'Nota de la salida',
  editGpxObsNotePlaceholder: 'Ej.: Buen firme, poco viento en la cresta…',
};

const CA: NightProfileStrings = {
  ...ES,
  routeNameLabel: 'Nom de la ruta',
  myHikeTitle: 'Valoració de la ruta real feta',
  myHikeTitleDay: 'Valoració de la ruta real (reconeixement diürn)',
  myHikeSubNight: 'Condicions reals viscudes en aquesta sortida.',
  myHikeSubDay: 'Estat real del terreny avui · de dia no cal valorar frontal.',
  headlampLabel: 'Frontal necessari',
  hlNone: 'Res',
  hlMinimal: 'Gairebé res',
  hlPartial: 'A estones',
  hlFull: 'Tot',
  surfaceLabel: 'Estat real del terreny',
  surfDry: 'Sec',
  surfDamp: 'Humit',
  surfSlippery: 'Relliscós',
  surfMud: 'Fang',
  surfIce: 'Gel/neu',
  ratingLabel: 'Valoració',
  advisoryToggle: 'Situacions que poden complicar una sortida nocturna',
  advisorySub: 'Avís orientatiu per a qui la faci de nit o amb pitjor temps.',
  wetSlipLabel: 'Si plou / rosada',
  lowVisLabel: 'Amb boira (orientació)',
  darknessLabel: 'Dependència de llum',
  potentialLabel: 'Amb lluna plena serena',
  riskLow: 'Baix',
  riskMod: 'Mod.',
  riskHigh: 'Alt',
  riskCrit: 'Crític',
  darkOpen: 'Obert',
  darkMixed: 'Mixt',
  potGreat: 'Molt bona',
  advicePlaceholder: 'Ex.: Llosa llisa al km 3 amb rosada…',
  standardHint: 'Inclou metadades mw:night-v1 compatibles amb Wikiloc, Komoot, Strava i Garmin.',
  advWetSlipMsg: (hum) =>
    hum !== undefined
      ? `Avís d’autor: risc de terra relliscós amb humitat (${hum}% avui).`
      : 'Avís d’autor: risc de terra relliscós amb pluja o rosada.',
  advLowVisMsg: 'Avís d’autor: fàcil perdre el camí amb boira o núvols baixos.',
  advHeadlampMsg: 'Fins i tot amb lluna plena l’autor recomana frontal.',
  advUpsideMsg: 'Gravada en males condicions, però molt recomanable sota lluna plena serena.',
  advBelowLightMsg: (now, min) => `Llum prevista ${now}% · l’autor recomana ≥ ${min}% al sòl.`,
  shareCompletedCardBtn: 'Compartir targeta resum',
  completedCardTitle: 'RUTA NOCTURNA COMPLETADA',
  specLinkLabel: 'Veure especificació mw:night-v1 ↗',
  editGpxBtn: 'Editar .gpx',
  editGpxTitle: 'Editar metadades (.gpx)',
  editGpxSaveBtn: 'Desar canvis',
  editGpxCancelBtn: 'Cancel·lar',
  editGpxSavedOk: 'Metadades actualitzades',
  editGpxAutoStatsTitle: 'Dades enregistrades',
  editGpxObsNoteLabel: 'Nota de la sortida',
  editGpxObsNotePlaceholder: 'Ex.: Bon terreny, poc vent a la carena…',
};

const EN: NightProfileStrings = {
  ...ES,
  routeNameLabel: 'Route name',
  myHikeTitle: 'Actual walk assessment',
  myHikeTitleDay: 'Actual walk assessment (daytime scout)',
  myHikeSubNight: 'Real conditions you experienced on this outing.',
  myHikeSubDay: 'Real ground state today · headlamp rating not needed by day.',
  headlampLabel: 'Headlamp needed',
  hlNone: 'None',
  hlMinimal: 'Minimal',
  hlPartial: 'Sometimes',
  hlFull: 'Always',
  surfaceLabel: 'Actual ground state',
  surfDry: 'Dry',
  surfDamp: 'Damp',
  surfSlippery: 'Slippery',
  surfMud: 'Mud',
  surfIce: 'Ice/snow',
  ratingLabel: 'Rating',
  advisoryToggle: 'Conditions that can complicate a night outing',
  advisorySub: 'Advisory for hikers doing this route at night or in worse weather.',
  wetSlipLabel: 'Wet / dew slip risk',
  lowVisLabel: 'Fog navigation risk',
  darknessLabel: 'Light dependency',
  potentialLabel: 'Under clear full moon',
  riskLow: 'Low',
  riskMod: 'Mod.',
  riskHigh: 'High',
  riskCrit: 'Critical',
  darkOpen: 'Open',
  darkMixed: 'Mixed',
  darkHeadlamp: 'Headlamp',
  potDecent: 'Decent',
  potGreat: 'Great',
  potExceptional: 'Exceptional',
  advicePlaceholder: 'E.g., Slick rock slab at km 3 when dewy…',
  standardHint: 'Embeds mw:night-v1 metadata compatible with Wikiloc, Komoot, Strava & Garmin.',
  advWetSlipMsg: (hum) =>
    hum !== undefined
      ? `Author advisory: slippery trail risk when humid (${hum}% tonight).`
      : 'Author advisory: slippery trail risk when wet or dewy.',
  advLowVisMsg: 'Author advisory: easy to lose the trail in fog or low cloud.',
  advHeadlampMsg: 'Author notes a headlamp is needed even under a full moon.',
  advWindMsg: (kmh) =>
    kmh !== undefined
      ? `Author advisory: exposed section (${kmh} km/h wind forecast).`
      : 'Author advisory: exposed to wind.',
  advUpsideMsg: 'Recorded in poor conditions, but rated great/exceptional under a clear full moon.',
  advBelowLightMsg: (now, min) => `Forecast light ${now}% · author suggests ≥ ${min}% on ground.`,
  shareCompletedCardBtn: 'Share summary card',
  completedCardTitle: 'NIGHT HIKE COMPLETED',
  completedCardFooter: 'Open standard mw:night-v1 · MoonWalker',
  specLinkLabel: 'View mw:night-v1 spec ↗',
  editGpxBtn: 'Edit .gpx',
  editGpxTitle: 'Edit .gpx metadata',
  editGpxSaveBtn: 'Save changes',
  editGpxCancelBtn: 'Cancel',
  editGpxSavedOk: 'Metadata updated',
  editGpxAutoStatsTitle: 'Recorded data',
  editGpxObsNoteLabel: 'Hike note',
  editGpxObsNotePlaceholder: 'E.g., Firm trail, calm ridge…',
};

const FR: NightProfileStrings = {
  ...EN,
  routeNameLabel: 'Nom de l’itinéraire',
  myHikeTitle: 'Évaluation de la sortie réelle',
  myHikeTitleDay: 'Évaluation réelle (repérage de jour)',
  myHikeSubNight: 'Conditions réellement vécues pendant la sortie.',
  myHikeSubDay: 'État réel du sol aujourd’hui · frontale non applicable de jour.',
  headlampLabel: 'Frontale nécessaire',
  hlNone: 'Aucune',
  hlMinimal: 'Très peu',
  hlPartial: 'Parfois',
  hlFull: 'Toujours',
  surfaceLabel: 'État réel du sol',
  surfDry: 'Sec',
  surfDamp: 'Humide',
  surfSlippery: 'Glissant',
  surfMud: 'Boue',
  surfIce: 'Glace/neige',
  ratingLabel: 'Note',
  advisoryToggle: 'Situations pouvant compliquer une sortie nocturne',
  advisorySub: 'Avis indicatif de nuit ou par mauvais temps.',
  wetSlipLabel: 'Pluie / rosée',
  lowVisLabel: 'Brouillard (orientation)',
  darknessLabel: 'Dépendance lumière',
  potentialLabel: 'Sous pleine lune claire',
  riskLow: 'Faible',
  riskHigh: 'Élevé',
  riskCrit: 'Critique',
  darkOpen: 'Ouvert',
  darkMixed: 'Mixte',
  darkHeadlamp: 'Frontale',
  potGreat: 'Très belle',
  potExceptional: 'Exceptionnelle',
  advicePlaceholder: 'Ex. : Dalle glissante au km 3 avec la rosée…',
  editGpxBtn: 'Éditer .gpx',
  editGpxTitle: 'Modifier métadonnées (.gpx)',
  editGpxSaveBtn: 'Enregistrer',
  editGpxCancelBtn: 'Annuler',
  editGpxSavedOk: 'Métadonnées mises à jour',
  editGpxAutoStatsTitle: 'Données enregistrées',
  editGpxObsNoteLabel: 'Note de sortie',
};

const DE: NightProfileStrings = {
  ...EN,
  routeNameLabel: 'Routenname',
  myHikeTitle: 'Bewertung der realen Tour',
  myHikeTitleDay: 'Reale Tour (Tages-Erkundung)',
  myHikeSubNight: 'Tatsächlich erlebte Bedingungen.',
  myHikeSubDay: 'Realer Boden heute · Stirnlampe tagsüber nicht relevant.',
  headlampLabel: 'Stirnlampe nötig',
  hlNone: 'Keine',
  hlMinimal: 'Kaum',
  hlPartial: 'Teilweise',
  hlFull: 'Immer',
  surfaceLabel: 'Realer Untergrund',
  surfDry: 'Trocken',
  surfDamp: 'Feucht',
  surfSlippery: 'Rutschig',
  surfMud: 'Matsch',
  surfIce: 'Eis/Schnee',
  ratingLabel: 'Bewertung',
  advisoryToggle: 'Was eine Nachttour erschweren kann',
  advisorySub: 'Orientierungshinweis für Nacht oder schlechteres Wetter.',
  wetSlipLabel: 'Nässe / Tau',
  lowVisLabel: 'Nebel (Orientierung)',
  darknessLabel: 'Lichtabhängigkeit',
  potentialLabel: 'Bei klarem Vollmond',
  riskLow: 'Gering',
  riskMod: 'Mäßig',
  riskHigh: 'Hoch',
  riskCrit: 'Kritisch',
  darkOpen: 'Offen',
  darkMixed: 'Gemischt',
  darkHeadlamp: 'Lampe',
  potGreat: 'Sehr gut',
  potExceptional: 'Außergew.',
  advicePlaceholder: 'Z. B.: Glatte Felsplatte bei km 3 bei Tau…',
  editGpxBtn: '.gpx bearbeiten',
  editGpxTitle: '.gpx-Metadaten bearbeiten',
  editGpxSaveBtn: 'Speichern',
  editGpxCancelBtn: 'Abbrechen',
  editGpxSavedOk: 'Metadaten gespeichert',
  editGpxAutoStatsTitle: 'Aufgezeichnete Daten',
  editGpxObsNoteLabel: 'Tournotiz',
};

const NO: NightProfileStrings = {
  ...EN,
  routeNameLabel: 'Rutenavn',
  myHikeTitle: 'Vurdering av faktisk tur',
  myHikeTitleDay: 'Faktisk tur (dagsrekognosering)',
  myHikeSubNight: 'Faktiske forhold opplevd på turen.',
  myHikeSubDay: 'Faktisk underlag i dag · hodelykt ikke aktuelt på dagtid.',
  headlampLabel: 'Hodelykt nødvendig',
  hlNone: 'Ingen',
  hlMinimal: 'Minimalt',
  hlPartial: 'Delvis',
  hlFull: 'Hele tiden',
  surfaceLabel: 'Faktisk underlag',
  surfDry: 'Tørt',
  surfDamp: 'Fuktig',
  surfSlippery: 'Glatt',
  surfMud: 'Gjørme',
  surfIce: 'Is/snø',
  ratingLabel: 'Vurdering',
  advisoryToggle: 'Forhold som kan gjøre en nattur vanskeligere',
  advisorySub: 'Veiledning for turer i mørke eller dårligere vær.',
  wetSlipLabel: 'Vått / dugg',
  lowVisLabel: 'Tåke (orientering)',
  darknessLabel: 'Lysavhengighet',
  potentialLabel: 'Ved klar fullmåne',
  editGpxBtn: 'Rediger .gpx',
  editGpxTitle: 'Rediger .gpx-metadata',
  editGpxSaveBtn: 'Lagre endringer',
  editGpxCancelBtn: 'Avbryt',
  editGpxSavedOk: 'Metadata oppdatert',
  editGpxAutoStatsTitle: 'Registrerte data',
  editGpxObsNoteLabel: 'Turnotat',
};

const ZH: NightProfileStrings = {
  ...EN,
  routeNameLabel: '路线名称',
  myHikeTitle: '本次实际行程评价',
  myHikeTitleDay: '本次实际行程（日间踩点）',
  myHikeSubNight: '你本次实际经历的夜间条件。',
  myHikeSubDay: '今日实际路况 · 白天无需填写头灯。',
  headlampLabel: '头灯使用',
  hlNone: '无需',
  hlMinimal: '极少',
  hlPartial: '有时',
  hlFull: '全程',
  surfaceLabel: '实际路面状况',
  surfDry: '干燥',
  surfDamp: '潮湿',
  surfSlippery: '湿滑',
  surfMud: '泥泞',
  surfIce: '冰雪',
  ratingLabel: '评分',
  advisoryToggle: '可能使夜间出行变复杂的情况',
  advisorySub: '供夜间或恶劣天气参考的提示。',
  wetSlipLabel: '雨天/露水打滑',
  lowVisLabel: '雾天迷路风险',
  darknessLabel: '对月光依赖',
  potentialLabel: '晴朗满月潜力',
  editGpxBtn: '编辑 .gpx',
  editGpxTitle: '编辑 .gpx 元数据',
  editGpxSaveBtn: '保存更改',
  editGpxCancelBtn: '取消',
  editGpxSavedOk: '元数据已更新',
  editGpxAutoStatsTitle: '已记录数据',
  editGpxObsNoteLabel: '行程备注',
};

const JA: NightProfileStrings = {
  ...EN,
  routeNameLabel: 'ルート名',
  myHikeTitle: '実際の記録の評価',
  myHikeTitleDay: '実際の記録（日中下見）',
  myHikeSubNight: '今回の山行で実際に体験した状況。',
  myHikeSubDay: '今日の路面状況 · 日中はヘッドライト評価不要。',
  headlampLabel: 'ヘッドライト使用',
  hlNone: '不要',
  hlMinimal: 'ほぼ不要',
  hlPartial: '時々',
  hlFull: '常時',
  surfaceLabel: '実際の路面状況',
  surfDry: '乾燥',
  surfDamp: '湿り',
  surfSlippery: '滑りやすい',
  surfMud: 'ぬかるみ',
  surfIce: '氷雪',
  ratingLabel: '評価',
  advisoryToggle: '夜間山行を難しくする可能性のある状況',
  advisorySub: '夜間や悪天候で歩く人向けの目安。',
  wetSlipLabel: '雨・夜露の滑り',
  lowVisLabel: '霧での道迷い',
  darknessLabel: '月光依存度',
  potentialLabel: '晴れた満月時',
  editGpxBtn: '.gpx 編集',
  editGpxTitle: '.gpx メタデータ編集',
  editGpxSaveBtn: '変更を保存',
  editGpxCancelBtn: 'キャンセル',
  editGpxSavedOk: 'メタデータを更新しました',
  editGpxAutoStatsTitle: '記録データ',
  editGpxObsNoteLabel: '山行メモ',
};

const MAP: Record<AppLanguage, NightProfileStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getNightProfileStrings(lang: AppLanguage): NightProfileStrings {
  return MAP[lang] ?? ES;
}
