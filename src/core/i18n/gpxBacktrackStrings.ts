import type { AppLanguage } from './translations';

export interface GpxBacktrackStrings {
  readonly cardTitle: string;
  readonly cardDesc: string;
  readonly offLabel: string;
  readonly customLabel: string;
  readonly customPlaceholder: string;
  readonly highThresholdWarning: string;
  readonly helpBtnAria: string;
  readonly helpTitle: string;
  readonly helpBasicLabel: string;
  readonly helpBasicText: string;
  readonly helpProLabel: string;
  readonly helpProText: string;
  readonly helpSafetyText: string;
  readonly badgeDetected: (count: number, meters: number) => string;
  readonly badgeCleaned: (count: number, meters: number, origKm: number) => string;
  readonly badgeUnlockPro: string;
}

export const GPX_BACKTRACK_STRINGS: Record<AppLanguage, GpxBacktrackStrings> = {
  es: {
    cardTitle: 'Limpieza de retrocesos .GPX',
    cardDesc: 'Ignora idas y vueltas erróneas (despistes nocturnos) al calcular distancia, desnivel, duración y bosque de un track.',
    offLabel: 'Desactivado',
    customLabel: 'Libre (m)',
    customPlaceholder: 'Ej. 750',
    highThresholdWarning: 'Por encima de 500 m puede omitir desvíos reales de ida y vuelta (miradores, fuentes o cimas).',
    helpBtnAria: 'Diferencias entre Básico y Pro en limpieza de retrocesos GPX',
    helpTitle: 'Limpieza .GPX: Básico vs Pro',
    helpBasicLabel: 'Básico (gratis)',
    helpBasicText: 'Detecta y te avisa si un track .gpx cargado contiene posibles idas y vueltas cortas (< 1 km), útil para revisar cruces confusos de día antes de salir.',
    helpProLabel: 'Pro',
    helpProText: 'Activa la limpieza automática y configura la distancia máxima (150 m, 300 m, 500 m, 1 km o distancia libre). Recalcula distancia, desnivel, duración estimada y muestras de bosque (protegiendo siempre zetas de subida, bucles distintos y máximo el 40 % del track).',
    helpSafetyText: 'Solo afecta a los cálculos de planificación. Nunca modifica tus migas de pan ni la guía de regreso en vivo.',
    badgeDetected: (count, meters) =>
      `${count} posible${count === 1 ? '' : 's'} retroceso${count === 1 ? '' : 's'} (~${meters} m) · revisa cruces de día`,
    badgeCleaned: (count, meters, origKm) =>
      `Limpiados ${count} desvío${count === 1 ? '' : 's'} (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Limpiar con Pro',
  },
  ca: {
    cardTitle: 'Neteja de retrocessos .GPX',
    cardDesc: 'Ignora anades i tornades errònies (despistes nocturns) en calcular distància, desnivell, durada i bosc d’un track.',
    offLabel: 'Desactivat',
    customLabel: 'Lliure (m)',
    customPlaceholder: 'Ex. 750',
    highThresholdWarning: 'Per sobre de 500 m pot ometre desviaments reals d’anada i tornada (miradors, fonts o cims).',
    helpBtnAria: 'Diferències entre Bàsic i Pro en neteja de retrocessos GPX',
    helpTitle: 'Neteja .GPX: Bàsic vs Pro',
    helpBasicLabel: 'Bàsic (gratis)',
    helpBasicText: 'Detecta i t’avisa si un track .gpx conté possibles anades i tornades curtes (< 1 km), útil per revisar cruïlles confuses de dia.',
    helpProLabel: 'Pro',
    helpProText: 'Activa la neteja automàtica i configura la distància màxima (150 m, 300 m, 500 m, 1 km o lliure). Recalcula distància, desnivell, durada i mostres de bosc (protegint zetes de pujada, bucles diferents i màx. el 40 % del track).',
    helpSafetyText: 'Només afecta els càlculs de planificació. Mai modifica les molles de pa ni la guia de tornada en viu.',
    badgeDetected: (count, meters) =>
      `${count} possible${count === 1 ? '' : 's'} retroces${count === 1 ? '' : 'sos'} (~${meters} m) · revisa cruïlles de dia`,
    badgeCleaned: (count, meters, origKm) =>
      `Netejats ${count} desviament${count === 1 ? '' : 's'} (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Netejar amb Pro',
  },
  en: {
    cardTitle: '.GPX backtrack cleanup',
    cardDesc: 'Ignores accidental out-and-back wrong turns when estimating distance, elevation, duration, and canopy coverage.',
    offLabel: 'Off',
    customLabel: 'Custom (m)',
    customPlaceholder: 'e.g. 750',
    highThresholdWarning: 'Above 500 m, real out-and-back detours (viewpoints, springs, or peaks) may be skipped.',
    helpBtnAria: 'Basic vs Pro differences for GPX backtrack cleanup',
    helpTitle: '.GPX Cleanup: Basic vs Pro',
    helpBasicLabel: 'Basic (free)',
    helpBasicText: 'Detects and flags possible short backtracks (< 1 km) in a loaded .gpx track so you can review confusing junctions in daylight.',
    helpProLabel: 'Pro',
    helpProText: 'Enables automatic cleanup and lets you set the distance threshold (150 m, 300 m, 500 m, 1 km, or custom). Recalculates distance, elevation, duration, and canopy samples (preserving switchbacks, distinct loops, and capping at 40% of total track).',
    helpSafetyText: 'Planning metrics only. Never alters your live breadcrumbs or return guidance.',
    badgeDetected: (count, meters) =>
      `${count} possible backtrack${count === 1 ? '' : 's'} (~${meters} m) · check junctions by day`,
    badgeCleaned: (count, meters, origKm) =>
      `Cleaned ${count} detour${count === 1 ? '' : 's'} (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Clean with Pro',
  },
  fr: {
    cardTitle: 'Nettoyage des allers-retours .GPX',
    cardDesc: 'Ignore les demi-tours d’erreur lors du calcul de la distance, du dénivelé, de la durée et du couvert forestier.',
    offLabel: 'Désactivé',
    customLabel: 'Libre (m)',
    customPlaceholder: 'Ex. 750',
    highThresholdWarning: 'Au-delà de 500 m, de vrais détours (belvédères, sources ou sommets) peuvent être ignorés.',
    helpBtnAria: 'Différences Basique vs Pro pour le nettoyage GPX',
    helpTitle: 'Nettoyage .GPX : Basique vs Pro',
    helpBasicLabel: 'Basique (gratuit)',
    helpBasicText: 'Détecte et signale les possibles demi-tours courts (< 1 km) dans un .gpx pour repérer les carrefours délicats de jour.',
    helpProLabel: 'Pro',
    helpProText: 'Active le nettoyage automatique avec seuil réglable (150 m, 300 m, 500 m, 1 km ou libre) et recalcule distance, dénivelé, durée et forêt (protège lacets, boucles distinctes et max. 40 % de la trace).',
    helpSafetyText: 'Planification uniquement. Ne modifie jamais vos miettes de pain ni le guidage retour en direct.',
    badgeDetected: (count, meters) =>
      `${count} demi-tour${count === 1 ? '' : 's'} possible${count === 1 ? '' : 's'} (~${meters} m) · vérifier de jour`,
    badgeCleaned: (count, meters, origKm) =>
      `${count} détour${count === 1 ? '' : 's'} nettoyé${count === 1 ? '' : 's'} (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Nettoyer (Pro)',
  },
  de: {
    cardTitle: '.GPX-Umkehrbereinigung',
    cardDesc: 'Ignoriert versehentliche Hin- und Rückwege (Fehlabzweigungen) bei Distanz, Höhenmetern, Dauer und Waldanalyse.',
    offLabel: 'Aus',
    customLabel: 'Frei (m)',
    customPlaceholder: 'z. B. 750',
    highThresholdWarning: 'Über 500 m können echte Abstecher (Aussichtspunkte, Quellen oder Gipfel) übersprungen werden.',
    helpBtnAria: 'Unterschied Basis vs Pro bei GPX-Umkehrbereinigung',
    helpTitle: '.GPX-Bereinigung: Basis vs Pro',
    helpBasicLabel: 'Basis (gratis)',
    helpBasicText: 'Erkennt und meldet kurze mögliche Umkehrpunkte (< 1 km) im .gpx, um unklare Abzweigungen bei Tageslicht zu prüfen.',
    helpProLabel: 'Pro',
    helpProText: 'Automatische Bereinigung mit wählbarem Limit (150 m, 300 m, 500 m, 1 km oder frei). Berechnet Distanz, Höhenmeter, Dauer und Waldschatten neu (schützt Serpentinen, echte Schleifen und max. 40 % der Route).',
    helpSafetyText: 'Nur für die Planung. Verändert niemals deine Live-Brotkrumen oder Rückwegführung.',
    badgeDetected: (count, meters) =>
      `${count} mögliche Umkehrpunkt${count === 1 ? '' : 'e'} (~${meters} m) · tagsüber prüfen`,
    badgeCleaned: (count, meters, origKm) =>
      `${count} Umweg${count === 1 ? '' : 'e'} bereinigt (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Mit Pro bereinigen',
  },
  no: {
    cardTitle: '.GPX-opprydding av feilganger',
    cardDesc: 'Ignorerer korte frem-og-tilbake-feil når distanse, høydemeter, varighet og skogberegning estimeres.',
    offLabel: 'Av',
    customLabel: 'Fri (m)',
    customPlaceholder: 'F.eks. 750',
    highThresholdWarning: 'Over 500 m kan ekte avstikkere (utsiktspunkt, kilder eller topper) utelates.',
    helpBtnAria: 'Forskjell mellom Basis og Pro for GPX-opprydding',
    helpTitle: '.GPX-opprydding: Basis vs Pro',
    helpBasicLabel: 'Basis (gratis)',
    helpBasicText: 'Oppdager og varsler om mulige korte snuoperasjoner (< 1 km) slik at du kan sjekke kryss i dagslys.',
    helpProLabel: 'Pro',
    helpProText: 'Aktiverer automatisk opprydding med valgfri grense (150 m, 300 m, 500 m, 1 km eller fri). Beskytter hårnålssvinger, egne sløyfer og maks 40 % av ruten.',
    helpSafetyText: 'Kun planlegging. Endrer aldri dine brødsmuler eller returveiledning i sanntid.',
    badgeDetected: (count, meters) =>
      `${count} mulig${count === 1 ? '' : 'e'} feilgang${count === 1 ? '' : 'er'} (~${meters} m) · sjekk i dagslys`,
    badgeCleaned: (count, meters, origKm) =>
      `Fjernet ${count} omvei${count === 1 ? '' : 'er'} (−${meters} m) · orig. ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Rydd med Pro',
  },
  zh: {
    cardTitle: '.GPX 折返清理',
    cardDesc: '在估算轨迹距离、爬升、时长和林地遮蔽时忽略夜间误走造成的短距离折返。',
    offLabel: '关闭',
    customLabel: '自定义 (m)',
    customPlaceholder: '如 750',
    highThresholdWarning: '超过 500 米可能会过滤掉真实的往返支线（观景台、水源或山顶）。',
    helpBtnAria: 'GPX 折返清理的基础版与 Pro 版区别',
    helpTitle: '.GPX 清理：基础版 vs Pro',
    helpBasicLabel: '基础版（免费）',
    helpBasicText: '检测并提示 .gpx 中可能存在的短折返（< 1 km），方便你在白天提前核对易混淆岔路。',
    helpProLabel: 'Pro 版',
    helpProText: '开启自动清理并自由设定阈值（150 m / 300 m / 500 m / 1 km 或自定义），重算距离、爬升、时长与林地采样（保护之字形坡道、独立环线且单段不超过总长 40%）。',
    helpSafetyText: '仅用于行前规划估算，绝不会修改实时面包屑或返程引导。',
    badgeDetected: (count, meters) => `检测到 ${count} 处可能折返（~${meters} m）· 建议白天核对`,
    badgeCleaned: (count, meters, origKm) => `已清理 ${count} 处折返（−${meters} m）· 原始 ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Pro 自动清理',
  },
  ja: {
    cardTitle: '.GPX 引き返し補正',
    cardDesc: '距離・標高差・所要時間・森林判定の計算時に、道迷いによる短い引き返しを除外します。',
    offLabel: 'オフ',
    customLabel: '自由入力 (m)',
    customPlaceholder: '例: 750',
    highThresholdWarning: '500 m を超えると、実際の往復寄り道（展望台・水場・山頂）が除外される場合があります。',
    helpBtnAria: 'GPX引き返し補正の基本版とPro版の違い',
    helpTitle: '.GPX 補正：基本版 vs Pro',
    helpBasicLabel: '基本版（無料）',
    helpBasicText: '読み込んだ .gpx 内の短い引き返し（1 km 未満）を検出して通知します。日中の分岐確認に便利です。',
    helpProLabel: 'Pro 版',
    helpProText: '自動補正と距離設定（150 m / 300 m / 500 m / 1 km / 自由入力）を有効化し、距離・標高・時間・森林判定を再計算（つづら折りや別ループ、全体の40%超は保護）。',
    helpSafetyText: '事前計画の計算専用です。ライブのパンくずリストや帰還ガイドには一切影響しません。',
    badgeDetected: (count, meters) => `${count} 箇所の引き返し候補（~${meters} m）· 日中に分岐確認推奨`,
    badgeCleaned: (count, meters, origKm) => `${count} 箇所補正（−${meters} m）· 元 ${origKm.toFixed(1)} km`,
    badgeUnlockPro: 'Pro で補正',
  },
};

export function getGpxBacktrackStrings(lang: AppLanguage): GpxBacktrackStrings {
  return GPX_BACKTRACK_STRINGS[lang] ?? GPX_BACKTRACK_STRINGS.en;
}
