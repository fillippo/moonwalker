import type { AppLanguage } from './translations';

export interface V22Strings {
  readonly torchOnlyActivityLabel: string;
  readonly torchOnlyActivityDesc: string;
  readonly torchOnlyActivityIosNote: string;
  readonly torchOnlyActivityWaiting: string;
  readonly scrollToTopBtn: string;
  readonly scrollToCompassAria: string;
  readonly scrollToTopBlockAria: string;
  readonly scrollToSimBlockAria: string;
  readonly scrollCompassHint: string;
  readonly scrollSimHint: string;
  readonly shareGpxBtn: string;
  readonly shareIncludesLinkHint: (label: string) => string;
  readonly simpleModeHintText: string;
  readonly simpleModeHintDismiss: string;
  readonly modeSimplePill: string;
  readonly modeDetailedPill: string;
  readonly pressureLabel: string;
  readonly pressureTrendRapidDrop: string;
  readonly pressureTrendFalling: string;
  readonly pressureTrendSteady: string;
  readonly pressureTrendRising: string;
  readonly dewPointLabel: string;
  readonly dewPointCondensationNote: string;
  readonly moonAltSimpleHigh: string;
  readonly moonAltSimpleMid: string;
  readonly moonAltSimpleLow: string;
  readonly moonAltSimpleBelow: string;
  readonly cardinalsFull: readonly [string, string, string, string, string, string, string, string];
  readonly horizonWord: string;
}

const ES: V22Strings = {
  torchOnlyActivityLabel: 'Solo durante una actividad iniciada',
  torchOnlyActivityDesc:
    'Ahorra batería: el gesto de muñeca solo se arma mientras tienes una actividad en curso.',
  torchOnlyActivityIosNote:
    'En iPhone también evita encender por accidente con Toque Trasero o Botón de Acción fuera de actividad (permite apagar siempre).',
  torchOnlyActivityWaiting: 'En espera · inicia una actividad para armar el gesto',
  scrollToTopBtn: 'Subir arriba',
  scrollToCompassAria: 'Ir a brújula y condiciones',
  scrollToTopBlockAria: 'Volver a ventana de ruta',
  scrollToSimBlockAria: 'Ir a luna y simulador',
  scrollCompassHint: 'Brújula y condiciones',
  scrollSimHint: 'Luna y simulador',
  shareGpxBtn: 'Compartir .gpx',
  shareIncludesLinkHint: (label) => `Incluye enlace original de ${label}`,
  simpleModeHintText: '¿Ya estás caminando? Toca aquí para ver solo números grandes.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Sencillo',
  modeDetailedPill: 'Detallado',
  pressureLabel: 'Presión atmosférica',
  pressureTrendRapidDrop: 'Bajando rápido · posible cambio o viento',
  pressureTrendFalling: 'Bajando',
  pressureTrendSteady: 'Estable',
  pressureTrendRising: 'Subiendo',
  dewPointLabel: 'Punto de rocío',
  dewPointCondensationNote: 'Cerca de la temp.: riesgo de rocío, escarcha o empañado de ópticas.',
  moonAltSimpleHigh: 'Alta',
  moonAltSimpleMid: 'Media',
  moonAltSimpleLow: 'Baja',
  moonAltSimpleBelow: 'Bajo horizonte',
  cardinalsFull: ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'],
  horizonWord: 'Horizonte',
};

const CA: V22Strings = {
  torchOnlyActivityLabel: 'Només durant una activitat iniciada',
  torchOnlyActivityDesc:
    'Estalvia bateria: el gest de canell només s’arma mentre tens una activitat en curs.',
  torchOnlyActivityIosNote:
    'A l’iPhone també evita encendre per error amb Toc Posterior o Botó d’Acció fora d’activitat (permet apagar sempre).',
  torchOnlyActivityWaiting: 'En espera · inicia una activitat per armar el gest',
  scrollToTopBtn: 'Pujar amunt',
  scrollToCompassAria: 'Anar a brúixola i condicions',
  scrollToTopBlockAria: 'Tornar a finestra de ruta',
  scrollToSimBlockAria: 'Anar a lluna i simulador',
  scrollCompassHint: 'Brúixola i condicions',
  scrollSimHint: 'Lluna i simulador',
  shareGpxBtn: 'Compartir .gpx',
  shareIncludesLinkHint: (label) => `Inclou enllaç original de ${label}`,
  simpleModeHintText: 'Ja estàs caminant? Toca aquí per veure només números grans.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Senzill',
  modeDetailedPill: 'Detallat',
  pressureLabel: 'Pressió atmosfèrica',
  pressureTrendRapidDrop: 'Baixant ràpid · possible canvi o vent',
  pressureTrendFalling: 'Baixant',
  pressureTrendSteady: 'Estable',
  pressureTrendRising: 'Pujant',
  dewPointLabel: 'Punt de rosada',
  dewPointCondensationNote: 'A prop de la temp.: risc de rosada, gebre o òptiques entelades.',
  moonAltSimpleHigh: 'Alta',
  moonAltSimpleMid: 'Mitjana',
  moonAltSimpleLow: 'Baixa',
  moonAltSimpleBelow: 'Sota horitzó',
  cardinalsFull: ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-oest', 'Oest', 'Nord-oest'],
  horizonWord: 'Horitzó',
};

const EN: V22Strings = {
  torchOnlyActivityLabel: 'Only during an active session',
  torchOnlyActivityDesc:
    'Saves battery: the wrist gesture only arms while an activity is running.',
  torchOnlyActivityIosNote:
    'On iPhone this also prevents Back Tap or Action Button from turning the light on outside an activity (always allows turning off).',
  torchOnlyActivityWaiting: 'Standby · start an activity to arm the gesture',
  scrollToTopBtn: 'Back to top',
  scrollToCompassAria: 'Jump to compass and conditions',
  scrollToTopBlockAria: 'Back to route window',
  scrollToSimBlockAria: 'Jump to moon and simulator',
  scrollCompassHint: 'Compass and conditions',
  scrollSimHint: 'Moon and simulator',
  shareGpxBtn: 'Share .gpx',
  shareIncludesLinkHint: (label) => `Includes original ${label} link`,
  simpleModeHintText: 'Already on the trail? Tap here for big, simple numbers.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Simple',
  modeDetailedPill: 'Detailed',
  pressureLabel: 'Pressure',
  pressureTrendRapidDrop: 'Falling fast · possible front or wind shift',
  pressureTrendFalling: 'Falling',
  pressureTrendSteady: 'Steady',
  pressureTrendRising: 'Rising',
  dewPointLabel: 'Dew point',
  dewPointCondensationNote: 'Close to air temp: dew, frost or lens fogging likely.',
  moonAltSimpleHigh: 'High',
  moonAltSimpleMid: 'Mid',
  moonAltSimpleLow: 'Low',
  moonAltSimpleBelow: 'Below horizon',
  cardinalsFull: ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'],
  horizonWord: 'Horizon',
};

const FR: V22Strings = {
  torchOnlyActivityLabel: 'Uniquement pendant une activité active',
  torchOnlyActivityDesc:
    'Économise la batterie : le geste du poignet ne s’arme que pendant une activité en cours.',
  torchOnlyActivityIosNote:
    'Sur iPhone, évite aussi l’allumage accidentel via Toucher arrière ou Bouton Action hors activité (extinction toujours possible).',
  torchOnlyActivityWaiting: 'En veille · démarrez une activité pour armer le geste',
  scrollToTopBtn: 'Haut de page',
  scrollToCompassAria: 'Aller à la boussole et aux conditions',
  scrollToTopBlockAria: 'Retour à la fenêtre d’itinéraire',
  scrollToSimBlockAria: 'Aller à la lune et au simulateur',
  scrollCompassHint: 'Boussole et conditions',
  scrollSimHint: 'Lune et simulateur',
  shareGpxBtn: 'Partager .gpx',
  shareIncludesLinkHint: (label) => `Inclut le lien original ${label}`,
  simpleModeHintText: 'Déjà en marche ? Touchez ici pour afficher des chiffres plus grands.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Simple',
  modeDetailedPill: 'Détaillé',
  pressureLabel: 'Pression atmosphérique',
  pressureTrendRapidDrop: 'En baisse rapide · changement ou vent possible',
  pressureTrendFalling: 'En baisse',
  pressureTrendSteady: 'Stable',
  pressureTrendRising: 'En hausse',
  dewPointLabel: 'Point de rosée',
  dewPointCondensationNote: 'Proche de la temp. : rosée, givre ou buée probables.',
  moonAltSimpleHigh: 'Haute',
  moonAltSimpleMid: 'Moyenne',
  moonAltSimpleLow: 'Basse',
  moonAltSimpleBelow: 'Sous l’horizon',
  cardinalsFull: ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest'],
  horizonWord: 'Horizon',
};

const DE: V22Strings = {
  torchOnlyActivityLabel: 'Nur bei laufender Aktivität',
  torchOnlyActivityDesc:
    'Spart Akku: Die Handgelenk-Geste ist nur während einer gestarteten Aktivität scharfgeschaltet.',
  torchOnlyActivityIosNote:
    'Auf dem iPhone verhindert dies auch versehentliches Einschalten per Rücktippen oder Aktionstaste außerhalb einer Aktivität (Ausschalten immer möglich).',
  torchOnlyActivityWaiting: 'Bereitschaft · Aktivität starten, um die Geste zu aktivieren',
  scrollToTopBtn: 'Nach oben',
  scrollToCompassAria: 'Zu Kompass und Bedingungen',
  scrollToTopBlockAria: 'Zurück zum Routenfenster',
  scrollToSimBlockAria: 'Zu Mond und Simulator',
  scrollCompassHint: 'Kompass und Bedingungen',
  scrollSimHint: 'Mond und Simulator',
  shareGpxBtn: '.gpx teilen',
  shareIncludesLinkHint: (label) => `Enthält Original-Link von ${label}`,
  simpleModeHintText: 'Schon unterwegs? Hier tippen für große, übersichtliche Zahlen.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Einfach',
  modeDetailedPill: 'Detail',
  pressureLabel: 'Luftdruck',
  pressureTrendRapidDrop: 'Rasch fallend · Wetter- oder Windwechsel möglich',
  pressureTrendFalling: 'Fallend',
  pressureTrendSteady: 'Stabil',
  pressureTrendRising: 'Steigend',
  dewPointLabel: 'Taupunkt',
  dewPointCondensationNote: 'Nahe Lufttemp.: Tau, Reif oder beschlagene Optik möglich.',
  moonAltSimpleHigh: 'Hoch',
  moonAltSimpleMid: 'Mittel',
  moonAltSimpleLow: 'Tief',
  moonAltSimpleBelow: 'Unter Horizont',
  cardinalsFull: ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'],
  horizonWord: 'Horizont',
};

const NO: V22Strings = {
  torchOnlyActivityLabel: 'Bare under en aktiv økt',
  torchOnlyActivityDesc:
    'Sparer batteri: håndleddsgesten aktiveres bare mens en aktivitet pågår.',
  torchOnlyActivityIosNote:
    'På iPhone hindrer dette også utilsiktet tenning med Trykk bakpå eller Handlingsknapp utenfor økt (kan alltid slå av).',
  torchOnlyActivityWaiting: 'Venter · start en aktivitet for å armere gesten',
  scrollToTopBtn: 'Til toppen',
  scrollToCompassAria: 'Gå til kompass og forhold',
  scrollToTopBlockAria: 'Tilbake til rutevindu',
  scrollToSimBlockAria: 'Gå til måne og simulator',
  scrollCompassHint: 'Kompass og forhold',
  scrollSimHint: 'Måne og simulator',
  shareGpxBtn: 'Del .gpx',
  shareIncludesLinkHint: (label) => `Inkluderer original lenke fra ${label}`,
  simpleModeHintText: 'Allerede ute og går? Trykk her for store, enkle tall.',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'Enkel',
  modeDetailedPill: 'Detalj',
  pressureLabel: 'Lufttrykk',
  pressureTrendRapidDrop: 'Faller raskt · mulig væromslag eller vind',
  pressureTrendFalling: 'Fallende',
  pressureTrendSteady: 'Stabilt',
  pressureTrendRising: 'Stigende',
  dewPointLabel: 'Duggpunkt',
  dewPointCondensationNote: 'Nær lufttemp.: risiko for dugg, rim eller dugg på optikk.',
  moonAltSimpleHigh: 'Høy',
  moonAltSimpleMid: 'Middels',
  moonAltSimpleLow: 'Lav',
  moonAltSimpleBelow: 'Under horisont',
  cardinalsFull: ['Nord', 'Nordøst', 'Øst', 'Sørøst', 'Sør', 'Sørvest', 'Vest', 'Nordvest'],
  horizonWord: 'Horisont',
};

const ZH: V22Strings = {
  torchOnlyActivityLabel: '仅在活动进行中启用',
  torchOnlyActivityDesc: '节省电量：仅在已开始活动时启用甩腕手势监听。',
  torchOnlyActivityIosNote:
    '在 iPhone 上也可防止活动之外通过轻点背面或操作按钮误开灯（随时允许关闭）。',
  torchOnlyActivityWaiting: '待机中 · 开始活动后自动启用手势',
  scrollToTopBtn: '返回顶部',
  scrollToCompassAria: '跳转到指南针与环境',
  scrollToTopBlockAria: '返回路线窗口',
  scrollToSimBlockAria: '跳转到月球与模拟器',
  scrollCompassHint: '指南针与环境',
  scrollSimHint: '月球与模拟器',
  shareGpxBtn: '分享 .gpx',
  shareIncludesLinkHint: (label) => `附带 ${label} 原始链接`,
  simpleModeHintText: '已经在徒步？点这里切换大字精简模式。',
  simpleModeHintDismiss: '知道了',
  modeSimplePill: '精简',
  modeDetailedPill: '详细',
  pressureLabel: '气压',
  pressureTrendRapidDrop: '快速下降 · 可能有变天或阵风',
  pressureTrendFalling: '下降',
  pressureTrendSteady: '平稳',
  pressureTrendRising: '上升',
  dewPointLabel: '露点',
  dewPointCondensationNote: '接近气温：易出现露水、结霜或镜头起雾。',
  moonAltSimpleHigh: '高',
  moonAltSimpleMid: '中',
  moonAltSimpleLow: '低',
  moonAltSimpleBelow: '地平线下',
  cardinalsFull: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'],
  horizonWord: '地平线',
};

const JA: V22Strings = {
  torchOnlyActivityLabel: 'アクティビティ実行中のみ有効',
  torchOnlyActivityDesc: '省電力：アクティビティ開始中のみ手首ジェスチャーを待機します。',
  torchOnlyActivityIosNote:
    'iPhone ではアクティビティ外の背面タップやアクションボタンによる誤点灯も防ぎます（消灯は常時可能）。',
  torchOnlyActivityWaiting: '待機中 · アクティビティ開始で有効化',
  scrollToTopBtn: '先頭へ戻る',
  scrollToCompassAria: 'コンパスと状況へ',
  scrollToTopBlockAria: 'ルートウィンドウへ戻る',
  scrollToSimBlockAria: '月とシミュレーターへ',
  scrollCompassHint: 'コンパスと状況',
  scrollSimHint: '月とシミュレーター',
  shareGpxBtn: '.gpx を共有',
  shareIncludesLinkHint: (label) => `${label} の元リンクを含みます`,
  simpleModeHintText: 'すでに歩き始めていますか？ここをタップすると大きくシンプルに表示できます。',
  simpleModeHintDismiss: 'OK',
  modeSimplePill: 'シンプル',
  modeDetailedPill: '詳細',
  pressureLabel: '気圧',
  pressureTrendRapidDrop: '急降下中 · 天気や風の変化に注意',
  pressureTrendFalling: '低下',
  pressureTrendSteady: '安定',
  pressureTrendRising: '上昇',
  dewPointLabel: '露点温度',
  dewPointCondensationNote: '気温に近い状態：結露・霜・レンズ曇りに注意。',
  moonAltSimpleHigh: '高い',
  moonAltSimpleMid: '中くらい',
  moonAltSimpleLow: '低い',
  moonAltSimpleBelow: '地平線下',
  cardinalsFull: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'],
  horizonWord: '地平線',
};

const V22_MAP: Record<AppLanguage, V22Strings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getV22Strings(lang: AppLanguage): V22Strings {
  return V22_MAP[lang] ?? ES;
}
