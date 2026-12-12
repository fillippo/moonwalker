/**
 * Textos multiidioma (8 idiomas) para la tarjeta de detalle de Efemérides:
 * - Botones con texto: Agendar, Compartir, Simular
 * - Explicación astronómica divulgativa de cada tipo de efeméride
 */

import type { AppLanguage } from '@/core/i18n/translations';
import type { CelestialEventKind } from '@/core/utils/celestialEvents';

export interface EphemerisDetailStrings {
  readonly btnSchedule: string;
  readonly btnShare: string;
  readonly btnSimulate: string;
  readonly dateTimeLabel: string;
  readonly detailsLabel: string;
  readonly visibilityLabel: string;
  readonly visibleLocallyText: string;
  readonly notVisibleLocallyText: string;
  readonly whatItMeansTitle: string;
  readonly kindDescriptions: Record<CelestialEventKind, string>;
}

export const EPHEMERIS_DETAIL_STRINGS: Record<AppLanguage, EphemerisDetailStrings> = {
  es: {
    btnSchedule: 'Agendar',
    btnShare: 'Compartir',
    btnSimulate: 'Simular',
    dateTimeLabel: 'Fecha y hora local',
    detailsLabel: 'Datos de este evento',
    visibilityLabel: 'Visibilidad en tu ubicación',
    visibleLocallyText: 'Sobre el horizonte en tu ubicación durante el máximo.',
    notVisibleLocallyText: 'Ocurre bajo el horizonte local; puedes simular su evolución y horarios.',
    whatItMeansTitle: '¿Qué significa esta efeméride?',
    kindDescriptions: {
      solar_eclipse:
        'Un eclipse solar ocurre cuando la Luna se interpone entre la Tierra y el Sol, ocultando parcial o totalmente el disco solar. Nunca mires al Sol sin gafas homologadas ISO 12312-2.',
      eclipse:
        'Un eclipse lunar se produce cuando la Tierra se sitúa entre el Sol y la Luna llena, proyectando su sombra sobre ella. En los eclipses totales la atmósfera terrestre tiñe la Luna de un tono rojizo («Luna de Sangre»).',
      supermoon:
        'Una Superluna coincide con una Luna llena cerca del perigeo (punto más cercano a la Tierra). Se percibe hasta un 14 % más grande y alrededor de un 30 % más brillante que una microluna, ideal para caminatas nocturnas.',
      micromoon:
        'Una Microluna ocurre cuando la Luna llena coincide con el apogeo (punto más lejano de su órbita). Se ve ligeramente más pequeña y aporta en torno a un 15 % menos de luz que una Luna llena media.',
      blue_moon:
        'Se llama Luna Azul a la segunda Luna llena dentro de un mismo mes calendario (o la tercera de cuatro en una estación). No cambia de color, pero es un evento poco frecuente que ocurre cada 2–3 años.',
      black_moon:
        'La Luna Negra es la segunda Luna nueva dentro de un mismo mes. Al no haber brillo lunar, ofrece los cielos más oscuros del año para observar estrellas y la Vía Láctea (frontal imprescindible en ruta).',
      meteor:
        'Una lluvia de estrellas tiene lugar cuando la Tierra atraviesa los restos de polvo de un cometa o asteroide. Los meteoros se aprecian mejor lejos de luces urbanas, mirando al cielo abierto tras la medianoche.',
      season:
        'Los solsticios marcan el día más largo o la noche más larga del año, y los equinoccios el equilibrio entre día y noche. Indican el cambio astronómico de estación y la duración real de las horas nocturnas.',
    },
  },
  ca: {
    btnSchedule: 'Agendar',
    btnShare: 'Compartir',
    btnSimulate: 'Simular',
    dateTimeLabel: 'Data i hora local',
    detailsLabel: 'Dades d’aquest esdeveniment',
    visibilityLabel: 'Visibilitat a la teva ubicació',
    visibleLocallyText: 'Sobre l’horitzó a la teva ubicació durant el màxim.',
    notVisibleLocallyText: 'Passa sota l’horitzó local; pots simular-ne l’evolució i els horaris.',
    whatItMeansTitle: 'Què significa aquesta efemèride?',
    kindDescriptions: {
      solar_eclipse:
        'Un eclipsi solar passa quan la Lluna s’interposa entre la Terra i el Sol, ocultant parcialment o totalment el disc solar. No miris mai el Sol sense ulleres homologades ISO 12312-2.',
      eclipse:
        'Un eclipsi lunar es produeix quan la Terra se situa entre el Sol i la Lluna plena i hi projecta la seva ombra. En els totals, l’atmosfera tenyeix la Lluna d’un to rogenc («Lluna de Sang»).',
      supermoon:
        'Una Superlluna és una Lluna plena propera al perigeu (punt més proper a la Terra). Es veu fins a un 14 % més gran i un 30 % més brillant que una microlluna, ideal per a caminades nocturnes.',
      micromoon:
        'Una Microlluna coincideix amb l’apogeu (punt més llunyà de l’òrbita lunar). Es veu lleugerament més petita i aporta prop d’un 15 % menys de llum que una Lluna plena mitjana.',
      blue_moon:
        'La Lluna Blava és la segona Lluna plena dins del mateix mes calendari. No canvia de color, però és poc habitual i passa aproximadament cada 2–3 anys.',
      black_moon:
        'La Lluna Negra és la segona Lluna nova d’un mateix mes. Sense llum lunar, ofereix un cel especialment fosc per observar estrelles i la Via Làctia (frontal imprescindible).',
      meteor:
        'Una pluja d’estrelles es produeix quan la Terra travessa la pols deixada per un cometa o asteroide. Es veu millor lluny de la llum urbana i a partir de la mitjanit.',
      season:
        'Els solsticis marquen el dia o la nit més llargs de l’any, i els equinoccis l’equilibri entre dia i nit. Assenyalen el canvi astronòmic d’estació i la durada de la nit.',
    },
  },
  en: {
    btnSchedule: 'Schedule',
    btnShare: 'Share',
    btnSimulate: 'Simulate',
    dateTimeLabel: 'Local date & time',
    detailsLabel: 'Event highlights',
    visibilityLabel: 'Local visibility',
    visibleLocallyText: 'Above the horizon at your location during peak.',
    notVisibleLocallyText: 'Occurs below the local horizon; you can still simulate its timing.',
    whatItMeansTitle: 'What is this ephemeris?',
    kindDescriptions: {
      solar_eclipse:
        'A solar eclipse occurs when the Moon passes directly between Earth and the Sun, partially or totally blocking sunlight. Never look at the Sun without ISO 12312-2 certified eclipse glasses.',
      eclipse:
        'A lunar eclipse happens when Earth moves between the Sun and a Full Moon, casting its shadow across the lunar surface. During totality, Earth’s atmosphere gives the Moon a copper-red glow (“Blood Moon”).',
      supermoon:
        'A Supermoon is a Full Moon near perigee (its closest approach to Earth). It appears up to 14% larger and roughly 30% brighter than a micromoon—outstanding for moonlit walks.',
      micromoon:
        'A Micromoon occurs when a Full Moon aligns with apogee (its farthest orbital point). It appears slightly smaller and delivers about 15% less light than an average Full Moon.',
      blue_moon:
        'A Blue Moon is the second Full Moon in a single calendar month. It doesn’t actually turn blue, but it is an uncommon calendar alignment occurring every 2–3 years.',
      black_moon:
        'A Black Moon is the second New Moon within one calendar month. With zero moonlight, it provides pitch-dark skies ideal for stargazing and the Milky Way (headlamp essential on trails).',
      meteor:
        'A meteor shower occurs when Earth sweeps through a stream of comet or asteroid debris. Best viewed away from city lights under open skies after midnight.',
      season:
        'Solstices mark the longest day or longest night of the year, while equinoxes mark near-equal day and night. They signal astronomical season changes and shifting night length.',
    },
  },
  fr: {
    btnSchedule: 'Agender',
    btnShare: 'Partager',
    btnSimulate: 'Simuler',
    dateTimeLabel: 'Date et heure locales',
    detailsLabel: 'Détails de cet événement',
    visibilityLabel: 'Visibilité locale',
    visibleLocallyText: 'Au-dessus de l’horizon à votre position lors du maximum.',
    notVisibleLocallyText: 'Se produit sous l’horizon local ; vous pouvez tout de même le simuler.',
    whatItMeansTitle: 'Que signifie cette éphéméride ?',
    kindDescriptions: {
      solar_eclipse:
        'Une éclipse solaire se produit lorsque la Lune s’interpose entre la Terre et le Soleil. Ne regardez jamais le Soleil sans lunettes certifiées ISO 12312-2.',
      eclipse:
        'Une éclipse lunaire a lieu quand la Terre projette son ombre sur la Pleine Lune. Lors d’une éclipse totale, l’atmosphère terrestre lui donne une teinte cuivrée (« Lune de Sang »).',
      supermoon:
        'Une Super Lune est une Pleine Lune proche du périgée (point le plus proche de la Terre). Elle paraît jusqu’à 14 % plus grande et 30 % plus lumineuse qu’une microlune.',
      micromoon:
        'Une Microlune correspond à une Pleine Lune proche de l’apogée. Elle est légèrement plus petite et éclaire environ 15 % de moins qu’une Pleine Lune moyenne.',
      blue_moon:
        'La Lune Bleue désigne la deuxième Pleine Lune d’un même mois calendaire. Elle ne change pas de couleur, mais survient seulement tous les 2 à 3 ans.',
      black_moon:
        'La Lune Noire est la deuxième Nouvelle Lune d’un même mois. Sans lumière lunaire, elle offre des ciels très sombres parfaits pour observer les étoiles (frontale indispensable).',
      meteor:
        'Une pluie d’étoiles filantes survient lorsque la Terre traverse les poussières d’une comète. Elle s’observe idéalement loin des villes, après minuit.',
      season:
        'Les solstices marquent le jour ou la nuit les plus longs de l’année et les équinoxes l’équilibre jour/nuit, annonçant le changement astronomique de saison.',
    },
  },
  de: {
    btnSchedule: 'Kalender',
    btnShare: 'Teilen',
    btnSimulate: 'Simulieren',
    dateTimeLabel: 'Ortszeit & Datum',
    detailsLabel: 'Ereignisdetails',
    visibilityLabel: 'Sichtbarkeit vor Ort',
    visibleLocallyText: 'Zum Maximum an deinem Standort über dem Horizont.',
    notVisibleLocallyText: 'Findet unter dem lokalen Horizont statt; der Verlauf bleibt simulierbar.',
    whatItMeansTitle: 'Was bedeutet diese Ephemeride?',
    kindDescriptions: {
      solar_eclipse:
        'Eine Sonnenfinsternis entsteht, wenn der Mond zwischen Erde und Sonne tritt. Blicke niemals ohne zertifizierte ISO-12312-2-Schutzbrille in die Sonne.',
      eclipse:
        'Bei einer Mondfinsternis wandert der Vollmond durch den Erdschatten. Während der Totalität färbt die Erdatmosphäre den Mond kupferrot („Blutmond“).',
      supermoon:
        'Ein Supermond ist ein Vollmond nahe dem Perigäum (erdnächster Punkt). Er wirkt bis zu 14 % größer und rund 30 % heller als ein Mikromond.',
      micromoon:
        'Ein Mikromond ist ein Vollmond nahe dem Apogäum (erdfernster Punkt). Er erscheint etwas kleiner und liefert etwa 15 % weniger Licht als im Durchschnitt.',
      blue_moon:
        'Als Blue Moon bezeichnet man den zweiten Vollmond innerhalb desselben Kalendermonats – ein seltenes Ereignis etwa alle 2–3 Jahre.',
      black_moon:
        'Ein Black Moon ist der zweite Neumond in einem Kalendermonat. Ohne Mondlicht entstehen ideal dunkle Nächte für Sterne und Milchstraße (Stirnlampe nötig).',
      meteor:
        'Ein Sternschnuppenstrom entsteht, wenn die Erde die Staubspur eines Kometen durchquert. Am besten ab Mitternacht fernab von Stadtlichtern zu beobachten.',
      season:
        'Sonnenwenden markieren den längsten Tag bzw. die längste Nacht, Tagundnachtgleichen den Ausgleich – sie bestimmen den astronomischen Jahreszeitenwechsel.',
    },
  },
  no: {
    btnSchedule: 'Kalender',
    btnShare: 'Del',
    btnSimulate: 'Simuler',
    dateTimeLabel: 'Lokal dato og tid',
    detailsLabel: 'Detaljer om hendelsen',
    visibilityLabel: 'Synlighet hos deg',
    visibleLocallyText: 'Over horisonten på din posisjon ved maksimum.',
    notVisibleLocallyText: 'Skjer under lokal horisont; du kan likevel simulere forløpet.',
    whatItMeansTitle: 'Hva betyr denne efemeriden?',
    kindDescriptions: {
      solar_eclipse:
        'En solformørkelse skjer når Månen passerer mellom Jorden og Solen. Se aldri direkte på Solen uten godkjente ISO 12312-2-briller.',
      eclipse:
        'En måneformørkelse oppstår når Jorden kaster skygge på fullmånen. Ved total formørkelse får Månen en kobberrød farge («Blodmåne»).',
      supermoon:
        'En supermåne er en fullmåne nær perigeum (nærmest Jorden). Den oppleves opptil 14 % større og rundt 30 % lysere enn en mikromåne.',
      micromoon:
        'En mikromåne inntreffer når fullmånen er nær apogeum (lengst fra Jorden) og gir omtrent 15 % mindre lys enn normalt.',
      blue_moon:
        'En blå måne er den andre fullmånen i samme kalendermåned. Fargen endres ikke, men fenomenet skjer bare hvert 2.–3. år.',
      black_moon:
        'En svart måne er den andre nymånen i samme måned. Uten månelys gir den ekstra mørk stjernehimmel (hodelykt nødvendig).',
      meteor:
        'En meteorsverm oppstår når Jorden krysser støvsporet etter en komet. Best synlig langt fra bylys etter midnatt.',
      season:
        'Solverv markerer årets lengste dag eller natt, og jevndøgn balansen mellom dag og natt – det astronomiske årstidsskiftet.',
    },
  },
  zh: {
    btnSchedule: '日程',
    btnShare: '分享',
    btnSimulate: '模拟',
    dateTimeLabel: '当地日期与时间',
    detailsLabel: '本次天象信息',
    visibilityLabel: '本地可见性',
    visibleLocallyText: '极大时刻位于你所在位置的地平线以上。',
    notVisibleLocallyText: '发生于本地地平线以下，但仍可在模拟器中查看演变。',
    whatItMeansTitle: '这一天象代表什么？',
    kindDescriptions: {
      solar_eclipse:
        '日食发生在月球运行到地球与太阳之间并遮挡太阳光时。切勿在未佩戴 ISO 12312-2 认证日食眼镜的情况下直视太阳。',
      eclipse:
        '月食发生在地球位于太阳与满月之间并将阴影投射到月面时。月全食期间地球大气折射红光，形成著名的「血月」。',
      supermoon:
        '超级月亮是位于近地点附近的满月，视直径可比微月亮大 14%，亮度高约 30%，非常适合月光夜行。',
      micromoon:
        '微月亮是位于远地点附近的满月，看起来略小，亮度比普通满月低约 15%。',
      blue_moon:
        '蓝月亮指同一个公历月内出现的第二次满月。月亮并不会真的变蓝，每 2–3 年才出现一次。',
      black_moon:
        '黑月亮指同一个公历月内的第二次新月。整夜无月光干扰，是观星与拍摄银河的绝佳暗夜（徒步请务必佩戴头灯）。',
      meteor:
        '流星雨是地球穿过彗星或小行星留下的尘埃带时产生的发光现象，午夜后在远离城市光害的开阔地观赏最佳。',
      season:
        '二至（夏至/冬至）标志着全年最长白昼或最长黑夜，二分（春分/秋分）昼夜等长，代表天文季节交替。',
    },
  },
  ja: {
    btnSchedule: '予定に追加',
    btnShare: '共有',
    btnSimulate: '再現',
    dateTimeLabel: '現地の日時',
    detailsLabel: 'この現象のデータ',
    visibilityLabel: '現在地での見え方',
    visibleLocallyText: '最大時刻に現在地の地平線より上にあります。',
    notVisibleLocallyText: '現在地では地平線下ですが、シミュレーターで推移を確認できます。',
    whatItMeansTitle: 'この天文現象について',
    kindDescriptions: {
      solar_eclipse:
        '日食は月が地球と太陽の間に入り、太陽を一部または全部隠す現象です。必ず ISO 12312-2 規格の日食グラスを使用してください。',
      eclipse:
        '月食は地球が太陽と満月の間に入り、地球の影が月にかかる現象です。皆既月食では大気の屈折により月が赤銅色（「ブラッドムーン」）に輝きます。',
      supermoon:
        'スーパームーンは地球に最も近づく近地点付近の満月です。マイクロムーンより最大14%大きく、約30%明るく見えます。',
      micromoon:
        'マイクロムーンは遠地点付近の満月で、平均的な満月よりわずかに小さく、明るさも約15%控えめです。',
      blue_moon:
        'ブルームーンは同じ月に2回訪れる満月の2回目を指します。色が青くなるわけではなく、2〜3年に一度の珍しい暦の現象です。',
      black_moon:
        'ブラックムーンは同じ月に2回訪れる新月の2回目です。月明かりがないため星空観察に最適です（歩行時はヘッドライト必須）。',
      meteor:
        '流星群は地球が彗星などの塵の帯を通過する際に起こります。街明かりの少ない開けた場所で深夜以降に観察するのが最適です。',
      season:
        '至（夏至・冬至）は昼や夜が最も長い日、分（春分・秋分）は昼夜がほぼ等しい日で、天文上の季節の節目を示します。',
    },
  },
};

export function getEphemerisDetailStrings(lang: AppLanguage): EphemerisDetailStrings {
  return EPHEMERIS_DETAIL_STRINGS[lang] ?? EPHEMERIS_DETAIL_STRINGS.es;
}
