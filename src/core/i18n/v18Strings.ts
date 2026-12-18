/**
 * Textos multiidioma (8 idiomas) para v1.0.8+:
 * - Desglose de obstáculos atmosféricos (nubes, cirros, niebla, lluvia, nieve)
 * - Informe breve por 3 tercios + Experiencia media ponderada (Pro)
 * - Aviso legal y de seguridad en montaña nocturna (aceptación inicial + Ajustes + micro-pie)
 */

import type { AppLanguage } from '@/core/i18n/translations';

export interface V18Strings {
  // Desglose de obstáculos atmosféricos
  readonly obsClouds: string;
  readonly obsCirrus: string;
  readonly obsFog: string;
  readonly obsRain: string;
  readonly obsSleet: string;
  readonly obsSnow: string;
  readonly obsFreezingRain: string;
  readonly obsStorm: string;
  readonly obsClear: string;

  // Informe Pro por 3 tercios + experiencia media ponderada
  readonly reportTitle: string;
  readonly reportProLockHint: string;
  readonly reportExpLabel: string;
  readonly reportStable: string;
  readonly reportVariable: string;
  readonly reportUnstable: string;
  readonly reportSegStart: string;
  readonly reportSegMid: string;
  readonly reportSegEnd: string;
  readonly reportAstroOnlyNote: string;
  readonly reportMicroFooter: string;

  // Aviso legal y seguridad nocturna
  readonly safetyGateTitle: string;
  readonly safetyGateSubtitle: string;
  readonly safetyBullets: readonly string[];
  readonly safetyCheckboxLabel: string;
  readonly safetyAcceptBtn: string;
  readonly safetySettingsTitle: string;
  readonly safetySettingsDesc: string;
  readonly safetyCloseBtn: string;
}

export const V18_STRINGS: Record<AppLanguage, V18Strings> = {
  es: {
    obsClouds: 'Nubes',
    obsCirrus: 'Cirros',
    obsFog: 'Niebla',
    obsRain: 'Lluvia',
    obsSleet: 'Aguanieve',
    obsSnow: 'Nieve',
    obsFreezingRain: 'Lluvia helada',
    obsStorm: 'Tormenta',
    obsClear: 'Despejado',

    reportTitle: 'Informe de la salida',
    reportProLockHint: 'Desbloquea en Pro el informe por tramos (inicio · mitad · final) y compártelo en la tarjeta.',
    reportExpLabel: 'Experiencia media',
    reportStable: 'estable',
    reportVariable: 'variable',
    reportUnstable: 'muy variable',
    reportSegStart: 'Inicio',
    reportSegMid: 'Tramo central',
    reportSegEnd: 'Final',
    reportAstroOnlyNote: 'Solo astronomía (>9 d sin meteo)',
    reportMicroFooter: 'Orientativo · Conoce el terreno y lleva siempre frontal',

    safetyGateTitle: 'Seguridad en actividades nocturnas',
    safetyGateSubtitle: 'Antes de continuar, lee y acepta estas condiciones esenciales de uso responsable:',
    safetyBullets: [
      'Datos orientativos: las previsiones de luz lunar, niebla y meteorología son estimaciones y pueden cambiar bruscamente por relieve, arbolado o microclima.',
      'Conoce el terreno y sus peligros: caminar de noche con poca visibilidad conlleva riesgos reales (barrancos, cortados, pendientes fuertes, suelo resbaladizo o hielo, desorientación). Realiza solo rutas que conozcas y acordes a tu experiencia.',
      'Equipo imprescindible: la luz de la Luna nunca sustituye a una linterna frontal con batería de repuesto, ropa de abrigo ni planificación de seguridad.',
      'Responsabilidad exclusiva: MoonWalker no sustituye tu criterio ni invita a caminar sin iluminación; la decisión de iniciar, continuar o cancelar la salida es siempre tuya.',
    ],
    safetyCheckboxLabel: 'He leído y acepto que la app es orientativa y saldré bajo mi propia responsabilidad.',
    safetyAcceptBtn: 'Entendido y acepto',
    safetySettingsTitle: 'Aviso legal y seguridad nocturna',
    safetySettingsDesc: 'Exención de responsabilidad y normas de seguridad en montaña con baja visibilidad',
    safetyCloseBtn: 'Cerrar',
  },
  ca: {
    obsClouds: 'Núvols',
    obsCirrus: 'Cirrus',
    obsFog: 'Boira',
    obsRain: 'Pluja',
    obsSleet: 'Aiguaneu',
    obsSnow: 'Neu',
    obsFreezingRain: 'Pluja gelant',
    obsStorm: 'Tempesta',
    obsClear: 'Serè',

    reportTitle: 'Informe de la sortida',
    reportProLockHint: 'Desbloqueja a Pro l’informe per trams (inici · meitat · final) i comparteix-lo a la targeta.',
    reportExpLabel: 'Experiència mitjana',
    reportStable: 'estable',
    reportVariable: 'variable',
    reportUnstable: 'molt variable',
    reportSegStart: 'Inici',
    reportSegMid: 'Tram central',
    reportSegEnd: 'Final',
    reportAstroOnlyNote: 'Només astronomia (>9 d sense meteo)',
    reportMicroFooter: 'Orientatiu · Coneix el terreny i porta sempre frontal',

    safetyGateTitle: 'Seguretat en activitats nocturnes',
    safetyGateSubtitle: 'Abans de continuar, llegeix i accepta aquestes condicions d’ús responsable:',
    safetyBullets: [
      'Dades orientatives: les previsions de llum lunar, boira i meteorologia són estimacions subjectes a canvis sobtats pel relleu, el bosc o el microclima.',
      'Coneix el terreny i els perills: caminar de nit amb poca visibilitat comporta riscos reals (barrancs, estimballs, pendents forts, terra relliscós o gel, desorientació). Fes només rutes que coneguis i adaptades al teu nivell.',
      'Equip imprescindible: la llum de la Lluna no substitueix mai un frontal amb bateria de recanvi, roba d’abric ni una bona planificació.',
      'Responsabilitat exclusiva: MoonWalker no convida a caminar sense il·luminació; la decisió de sortir, continuar o girar cua és sempre teva.',
    ],
    safetyCheckboxLabel: 'He llegit i accepto que l’app és orientativa i sortiré sota la meva responsabilitat.',
    safetyAcceptBtn: 'Entès i accepto',
    safetySettingsTitle: 'Avís legal i seguretat nocturna',
    safetySettingsDesc: 'Exempció de responsabilitat i normes de seguretat a muntanya de nit',
    safetyCloseBtn: 'Tancar',
  },
  en: {
    obsClouds: 'Clouds',
    obsCirrus: 'Cirrus',
    obsFog: 'Fog',
    obsRain: 'Rain',
    obsSleet: 'Sleet',
    obsSnow: 'Snow',
    obsFreezingRain: 'Freezing rain',
    obsStorm: 'Storm',
    obsClear: 'Clear',

    reportTitle: 'Hike briefing',
    reportProLockHint: 'Unlock the Pro 3-segment briefing (start · middle · end) and include it on share cards.',
    reportExpLabel: 'Avg experience',
    reportStable: 'stable',
    reportVariable: 'variable',
    reportUnstable: 'very variable',
    reportSegStart: 'Start',
    reportSegMid: 'Mid-route',
    reportSegEnd: 'Finish',
    reportAstroOnlyNote: 'Astronomy only (>9d without weather)',
    reportMicroFooter: 'Guidance only · Know the terrain & always carry a headlamp',

    safetyGateTitle: 'Night outdoor safety notice',
    safetyGateSubtitle: 'Before continuing, please read and accept these responsible-use terms:',
    safetyBullets: [
      'Guidance only: moonlight, fog, and weather forecasts are estimates and can change rapidly due to terrain, tree cover, or microclimate.',
      'Know the terrain & hazards: night hiking in low visibility carries real risks (cliffs, drop-offs, steep slopes, slippery rock or ice, disorientation). Only hike routes you know well and match your skill level.',
      'Essential gear: moonlight never replaces a headlamp with spare battery, proper layers, or standard mountain safety planning.',
      'Sole responsibility: MoonWalker does not encourage walking without artificial light; deciding to start, continue, or turn back is always your sole responsibility.',
    ],
    safetyCheckboxLabel: 'I understand forecasts are guidance only and I take full responsibility for my safety.',
    safetyAcceptBtn: 'I understand & accept',
    safetySettingsTitle: 'Legal disclaimer & night safety',
    safetySettingsDesc: 'Liability waiver and low-visibility mountain safety guidelines',
    safetyCloseBtn: 'Close',
  },
  fr: {
    obsClouds: 'Nuages',
    obsCirrus: 'Cirrus',
    obsFog: 'Brouillard',
    obsRain: 'Pluie',
    obsSleet: 'Neige fondue',
    obsSnow: 'Neige',
    obsFreezingRain: 'Pluie verglaçante',
    obsStorm: 'Orage',
    obsClear: 'Dégagé',

    reportTitle: 'Bilan de la sortie',
    reportProLockHint: 'Débloquez en Pro le bilan par tronçons (début · milieu · fin) partageable en carte.',
    reportExpLabel: 'Expérience moy.',
    reportStable: 'stable',
    reportVariable: 'variable',
    reportUnstable: 'très variable',
    reportSegStart: 'Début',
    reportSegMid: 'Milieu',
    reportSegEnd: 'Fin',
    reportAstroOnlyNote: 'Astronomie seule (>9 j sans météo)',
    reportMicroFooter: 'Indicatif · Connaissez le terrain et gardez toujours une frontale',

    safetyGateTitle: 'Sécurité en sortie nocturne',
    safetyGateSubtitle: 'Avant de continuer, lisez et acceptez ces conditions d’usage responsable :',
    safetyBullets: [
      'Données indicatives : les prévisions lunaires, de brouillard et météo sont des estimations pouvant varier vite selon le relief ou la forêt.',
      'Connaissez le terrain et ses dangers : marcher de nuit avec faible visibilité comporte des risques réels (ravins, pentes raides, sol glissant/verglas, perte d’orientation).',
      'Équipement indispensable : la Lune ne remplace jamais une lampe frontale avec batterie de secours ni l’équipement adapté.',
      'Responsabilité exclusive : la décision de partir, poursuivre ou faire demi-tour vous appartient entièrement.',
    ],
    safetyCheckboxLabel: 'J’ai lu et j’accepte le caractère indicatif et mon entière responsabilité.',
    safetyAcceptBtn: 'Compris et j’accepte',
    safetySettingsTitle: 'Mentions légales et sécurité',
    safetySettingsDesc: 'Clause de non-responsabilité et sécurité en montagne de nuit',
    safetyCloseBtn: 'Fermer',
  },
  de: {
    obsClouds: 'Wolken',
    obsCirrus: 'Zirren',
    obsFog: 'Nebel',
    obsRain: 'Regen',
    obsSleet: 'Schneeregen',
    obsSnow: 'Schnee',
    obsFreezingRain: 'Gefrierender Regen',
    obsStorm: 'Gewitter',
    obsClear: 'Klar',

    reportTitle: 'Tourenbericht',
    reportProLockHint: 'Schalte in Pro den 3-Abschnitte-Bericht (Start · Mitte · Ende) samt Teilen frei.',
    reportExpLabel: 'Ø Erlebnis',
    reportStable: 'stabil',
    reportVariable: 'wechselhaft',
    reportUnstable: 'sehr wechselhaft',
    reportSegStart: 'Start',
    reportSegMid: 'Mitte',
    reportSegEnd: 'Ende',
    reportAstroOnlyNote: 'Nur Astronomie (>9 T. ohne Wetter)',
    reportMicroFooter: 'Richtwert · Gelände kennen & immer Stirnlampe mitführen',

    safetyGateTitle: 'Sicherheit bei Nachttouren',
    safetyGateSubtitle: 'Bitte lies und akzeptiere vor der Nutzung diese Sicherheitshinweise:',
    safetyBullets: [
      'Nur Richtwerte: Mondlicht-, Nebel- und Wetterdaten sind Schätzungen und können sich durch Gelände, Wald oder Mikroklima rasch ändern.',
      'Gelände & Gefahren kennen: Nachtwanderungen bei geringer Sicht bergen reale Gefahren (Abhänge, steile Hänge, Glätte/Eis, Orientierungsverlust).',
      'Pflichtausrüstung: Mondlicht ersetzt niemals eine Stirnlampe mit Ersatzakku oder angemessene Bergausrüstung.',
      'Eigenverantwortung: Die Entscheidung zu starten, weiterzugehen oder umzukehren liegt allein bei dir.',
    ],
    safetyCheckboxLabel: 'Ich verstehe, dass alle Daten Richtwerte sind, und handle auf eigene Verantwortung.',
    safetyAcceptBtn: 'Verstanden & akzeptieren',
    safetySettingsTitle: 'Rechtlicher Hinweis & Sicherheit',
    safetySettingsDesc: 'Haftungsausschluss und Sicherheitsregeln für Nachttouren',
    safetyCloseBtn: 'Schließen',
  },
  no: {
    obsClouds: 'Skyer',
    obsCirrus: 'Cirrus',
    obsFog: 'Tåke',
    obsRain: 'Regn',
    obsSleet: 'Sludd',
    obsSnow: 'Snø',
    obsFreezingRain: 'Underkjølt regn',
    obsStorm: 'Uvær',
    obsClear: 'Klart',

    reportTitle: 'Turrapport',
    reportProLockHint: 'Lås opp Pro-rapport per etappe (start · midt · slutt) som kan deles på kortet.',
    reportExpLabel: 'Snittopplevelse',
    reportStable: 'stabil',
    reportVariable: 'varierende',
    reportUnstable: 'svært varierende',
    reportSegStart: 'Start',
    reportSegMid: 'Midtveis',
    reportSegEnd: 'Slutt',
    reportAstroOnlyNote: 'Kun astronomi (>9 d uten vær)',
    reportMicroFooter: 'Veiledende · Kjenn terrenget og ta alltid med hodelykt',

    safetyGateTitle: 'Sikkerhet på nattur',
    safetyGateSubtitle: 'Les og godta disse sikkerhetsvilkårene før du fortsetter:',
    safetyBullets: [
      'Veiledende data: månelys-, tåke- og værprognoser er estimater som kan endre seg raskt i fjellet.',
      'Kjenn terrenget og farene: turer i mørke med lav sikt innebærer reell fare (stup, bratte skråninger, glatt underlag/is, feilnavigering).',
      'Nødvendig utstyr: månelys erstatter aldri hodelykt med ekstra batteri og riktig turutstyr.',
      'Eget ansvar: beslutningen om å gå, fortsette eller snu er alltid helt og holdent ditt ansvar.',
    ],
    safetyCheckboxLabel: 'Jeg forstår at dataene er veiledende og går på eget ansvar.',
    safetyAcceptBtn: 'Forstått og godta',
    safetySettingsTitle: 'Ansvarsfraskrivelse og sikkerhet',
    safetySettingsDesc: 'Sikkerhetsregler for turer i mørke med begrenset sikt',
    safetyCloseBtn: 'Lukk',
  },
  zh: {
    obsClouds: '云量',
    obsCirrus: '高卷云',
    obsFog: '大雾',
    obsRain: '降雨',
    obsSleet: '雨夹雪',
    obsSnow: '降雪',
    obsFreezingRain: '冻雨',
    obsStorm: '雷暴',
    obsClear: '晴朗',

    reportTitle: '行程简报',
    reportProLockHint: '升级 Pro 解锁分段预报（出发·中段·返程）并支持随分享卡片发送。',
    reportExpLabel: '综合体验',
    reportStable: '稳定',
    reportVariable: '多变',
    reportUnstable: '波动较大',
    reportSegStart: '出发',
    reportSegMid: '中段',
    reportSegEnd: '尾段',
    reportAstroOnlyNote: '仅天文数据（>9天无实况预报）',
    reportMicroFooter: '仅供参考 · 请熟悉地形并务必携带头灯',

    safetyGateTitle: '夜间户外安全须知',
    safetyGateSubtitle: '继续使用前，请仔细阅读并确认以下安全条款：',
    safetyBullets: [
      '数据仅供参考：月光、大雾与天气均为模型预测，山地地形、林木与小气候可能导致突变。',
      '熟悉路线与风险：低能见度夜行存在真实危险（悬崖、陡坡、湿滑结冰、迷路），请仅前往熟悉且匹配自身能力的路线。',
      '必备装备：月光绝不能替代带备用电池的头灯、保暖衣物及完善的行前准备。',
      '责任自负：是否出发、继续或撤返均由您自行判断并承担全部安全责任。',
    ],
    safetyCheckboxLabel: '我已阅读并同意所有数据仅供参考，夜间活动责任自负。',
    safetyAcceptBtn: '我已了解并同意',
    safetySettingsTitle: '免责声明与夜行安全',
    safetySettingsDesc: '夜间低能见度徒步安全规范与免责说明',
    safetyCloseBtn: '关闭',
  },
  ja: {
    obsClouds: '雲',
    obsCirrus: '巻雲',
    obsFog: '霧',
    obsRain: '雨',
    obsSleet: 'みぞれ',
    obsSnow: '雪',
    obsFreezingRain: '着氷性の雨',
    obsStorm: '嵐',
    obsClear: '快晴',

    reportTitle: '行動ブリーフィング',
    reportProLockHint: 'Proで区間別レポート（開始・中盤・終盤）と共有カードへの記載を解放。',
    reportExpLabel: '平均体験スコア',
    reportStable: '安定',
    reportVariable: '変化あり',
    reportUnstable: '大きく変化',
    reportSegStart: '開始',
    reportSegMid: '中盤',
    reportSegEnd: '終盤',
    reportAstroOnlyNote: '天文データのみ（9日超は気象なし）',
    reportMicroFooter: '参考予測 · 地形を把握し必ずヘッドランプを携行',

    safetyGateTitle: '夜間アクティビティの安全注意',
    safetyGateSubtitle: 'ご利用前に、以下の安全・免責事項をご確認のうえ同意してください：',
    safetyBullets: [
      '参考情報：月光・霧・気象予測は推定値であり、地形や樹林、局地気象により急変する場合があります。',
      '地形と危険の把握：視界の悪い夜間行動には滑落・急斜面・凍結・道迷いなどの危険が伴います。熟知したルートのみ選択してください。',
      '必須装備：月明かりは予備電池付きヘッドランプや防寒具の代わりにはなりません。',
      '自己責任：出発・続行・引き返しの判断はすべて利用者ご自身の責任となります。',
    ],
    safetyCheckboxLabel: '本アプリは参考情報であり、自己責任で安全に行動することに同意します。',
    safetyAcceptBtn: '理解して同意する',
    safetySettingsTitle: '免責事項と夜間安全ガイド',
    safetySettingsDesc: '低視界での夜間登山に関する免責・安全上の注意',
    safetyCloseBtn: '閉じる',
  },
};

export function getV18Strings(lang: AppLanguage): V18Strings {
  return V18_STRINGS[lang] ?? V18_STRINGS.es;
}
