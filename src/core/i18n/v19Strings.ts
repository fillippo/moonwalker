/**
 * Textos multiidioma (8 idiomas) para el desglose físico de luminosidad nocturna natural
 * (Luna · Estrellas y cielo · Crepúsculo astronómico) y recomendación de luz auxiliar (frontal).
 */

import type { AppLanguage } from '@/core/i18n/translations';
import type { HeadlampSupportLevel } from '@/core/utils/naturalNightLight';

export interface V19Strings {
  readonly nightLightSectionTitle: string;
  readonly nightLightMoonSource: string;
  readonly nightLightStarSource: string;
  readonly nightLightTwilightSource: string;
  readonly nightLightWeatherPass: (pct: number) => string;
  readonly nightLightAstroClearNote: string;
  readonly nightLightTotalLabel: string;
  readonly nightLightPerceivedLabel: string;
  readonly nightLightAuxTitle: string;
  readonly nightLightNoPollutionNote: string;
  readonly nightLightMoonBelowShort: string;
  readonly nightLightFullMoonScaleNote: string;
  readonly nightLightDiskPhaseShort: string;
  readonly ringBelowHorizonPill: string;
  readonly ringStarlightUnit: string;
  readonly ringStarlightPill: string;
  readonly ringTwilightUnit: string;
  readonly ringDawnPill: string;
  readonly ringDuskPill: string;
  readonly statusDawnRising: string;
  readonly statusDuskFalling: string;
  readonly statusDaytimeNoMoon: string;
  readonly ringDashExplainer: string;
  readonly routeSaveLocationAsk: (place: string) => string;
  readonly routeSaveLocationBtn: string;
  readonly routeOnlyThisTimeBtn: string;
  readonly routeSavedToFavoritesBadge: string;
  readonly headlampBadges: Record<HeadlampSupportLevel, string>;
  readonly headlampGuidance: Record<HeadlampSupportLevel, string>;
}

export const V19_STRINGS: Record<AppLanguage, V19Strings> = {
  es: {
    nightLightSectionTitle: 'Luminosidad nocturna natural',
    nightLightMoonSource: 'Luna',
    nightLightStarSource: 'Estrellas y cielo',
    nightLightTwilightSource: 'Crepúsculo',
    nightLightWeatherPass: (pct) => `pasa ${pct}% por meteo`,
    nightLightAstroClearNote: 'Cielo despejado teórico (>9 d sin meteo)',
    nightLightTotalLabel: 'Luz natural en suelo',
    nightLightPerceivedLabel: 'Brillo percibido (ojo adaptado)',
    nightLightAuxTitle: 'Luz auxiliar (frontal)',
    nightLightNoPollutionNote:
      'Estimación de luz natural (sin contaminación lumínica artificial ni reflejo urbano en nubes).',
    nightLightMoonBelowShort: 'bajo el horizonte',
    nightLightFullMoonScaleNote: '100% = Luna llena óptima despejada (+ hasta 0,4% estrellas)',
    nightLightDiskPhaseShort: 'Disco',
    ringBelowHorizonPill: 'SIN LUNA',
    ringStarlightUnit: '★ estrellas',
    ringStarlightPill: 'SOLO ESTRELLAS',
    ringTwilightUnit: 'luz natural',
    ringDawnPill: 'AMANECER',
    ringDuskPill: 'ANOCHECER',
    statusDawnRising: 'Amanecer · claridad en aumento',
    statusDuskFalling: 'Anochecer · claridad en descenso',
    statusDaytimeNoMoon: 'Luz diurna · Luna bajo el horizonte',
    ringDashExplainer:
      'El guion (—) aparece cuando no hay datos o cuando la Luna está bajo el horizonte de día: no afecta a la luz natural nocturna ni es visible en el cielo.',
    routeSaveLocationAsk: (place) => `¿Añadir «${place}» (punto de partida) a Mis Lugares?`,
    routeSaveLocationBtn: 'Guardar',
    routeOnlyThisTimeBtn: 'Solo esta vez',
    routeSavedToFavoritesBadge: 'Guardado en Mis Lugares',
    headlampBadges: {
      essential_dark: 'Frontal imprescindible',
      mandatory_starlight: 'Frontal obligatorio',
      recommended_support: 'Frontal recomendado',
      optional_open_terrain: 'Frontal de apoyo',
      minimal_open_terrain: 'Frontal de reserva',
    },
    headlampGuidance: {
      essential_dark: 'Oscuridad casi total: sin luz natural útil en el terreno. Uso continuo de frontal.',
      mandatory_starlight: 'Luz muy tenue (solo siluetas en terreno abierto). Necesitarás frontal encendido.',
      recommended_support: 'Luz natural moderada en pistas abiertas; usa frontal en senderos irregulares, bosque o sombras.',
      optional_open_terrain: 'Buena luz lunar en terreno despejado; lleva frontal de apoyo para tramos técnicos o cambios de nubes.',
      minimal_open_terrain: 'Muy alta claridad lunar en pistas abiertas; lleva siempre frontal de reserva para bosque o zonas técnicas.',
    },
  },
  ca: {
    nightLightSectionTitle: 'Lluminositat nocturna natural',
    nightLightMoonSource: 'Lluna',
    nightLightStarSource: 'Estrelles i cel',
    nightLightTwilightSource: 'Crepuscle',
    nightLightWeatherPass: (pct) => `passa ${pct}% per meteo`,
    nightLightAstroClearNote: 'Cel serè teòric (>9 d sense meteo)',
    nightLightTotalLabel: 'Llum natural al terra',
    nightLightPerceivedLabel: 'Brillantor percebuda (ull adaptat)',
    nightLightAuxTitle: 'Llum auxiliar (frontal)',
    nightLightNoPollutionNote:
      'Estimació de llum natural (sense contaminació lumínica artificial ni reflex urbà als núvols).',
    nightLightMoonBelowShort: 'sota l’horitzó',
    nightLightFullMoonScaleNote: '100% = Lluna plena òptima serena (+ fins a 0,4% estrelles)',
    nightLightDiskPhaseShort: 'Disc',
    ringBelowHorizonPill: 'SENSE LLUNA',
    ringStarlightUnit: '★ estrelles',
    ringStarlightPill: 'NOMÉS ESTRELLES',
    ringTwilightUnit: 'llum natural',
    ringDawnPill: 'ALBA',
    ringDuskPill: 'CAPVESPRE',
    statusDawnRising: 'Alba · claredat en augment',
    statusDuskFalling: 'Capvespre · claredat en descens',
    statusDaytimeNoMoon: 'Llum diürna · Lluna sota l’horitzó',
    ringDashExplainer:
      'El guió (—) apareix quan no hi ha dades o quan la Lluna és sota l’horitzó de dia: no afecta la llum natural nocturna ni és visible al cel.',
    routeSaveLocationAsk: (place) => `Afegir «${place}» (punt de partida) a Els meus llocs?`,
    routeSaveLocationBtn: 'Desar',
    routeOnlyThisTimeBtn: 'Només aquest cop',
    routeSavedToFavoritesBadge: 'Desat a Els meus llocs',
    headlampBadges: {
      essential_dark: 'Frontal imprescindible',
      mandatory_starlight: 'Frontal obligatori',
      recommended_support: 'Frontal recomanat',
      optional_open_terrain: 'Frontal de suport',
      minimal_open_terrain: 'Frontal de reserva',
    },
    headlampGuidance: {
      essential_dark: 'Foscor gairebé total: sense llum natural útil al terreny. Ús continu del frontal.',
      mandatory_starlight: 'Llum molt tènue (només siluetes en terreny obert). Necessitaràs el frontal encès.',
      recommended_support: 'Llum natural moderada en pistes obertes; fes servir frontal en corriols, bosc o ombres.',
      optional_open_terrain: 'Bona llum lunar en terreny obert; porta frontal de suport per a trams tècnics o canvis de núvols.',
      minimal_open_terrain: 'Molt alta claredat lunar en pistes obertes; porta sempre frontal de reserva per a bosc o zones tècniques.',
    },
  },
  en: {
    nightLightSectionTitle: 'Natural night light',
    nightLightMoonSource: 'Moon',
    nightLightStarSource: 'Stars & skyglow',
    nightLightTwilightSource: 'Twilight',
    nightLightWeatherPass: (pct) => `${pct}% passes weather`,
    nightLightAstroClearNote: 'Theoretical clear sky (>9d no weather)',
    nightLightTotalLabel: 'Natural ground light',
    nightLightPerceivedLabel: 'Perceived brightness (dark-adapted)',
    nightLightAuxTitle: 'Auxiliary light (headlamp)',
    nightLightNoPollutionNote:
      'Natural light estimate only (excludes artificial light pollution or urban cloud glow).',
    nightLightMoonBelowShort: 'below horizon',
    nightLightFullMoonScaleNote: '100% = optimal clear Full Moon (+ up to 0.4% stars)',
    nightLightDiskPhaseShort: 'Disk',
    ringBelowHorizonPill: 'NO MOON',
    ringStarlightUnit: '★ starlight',
    ringStarlightPill: 'STARLIGHT ONLY',
    ringTwilightUnit: 'natural light',
    ringDawnPill: 'DAWN',
    ringDuskPill: 'DUSK',
    statusDawnRising: 'Dawn · natural light rising',
    statusDuskFalling: 'Dusk · natural light fading',
    statusDaytimeNoMoon: 'Daylight · Moon below horizon',
    ringDashExplainer:
      'A dash (—) appears when data is unavailable or when the Moon is below the horizon in daylight: it neither affects night light nor is visible in the sky.',
    routeSaveLocationAsk: (place) => `Add "${place}" (trailhead) to My Locations?`,
    routeSaveLocationBtn: 'Save',
    routeOnlyThisTimeBtn: 'Just this time',
    routeSavedToFavoritesBadge: 'Saved to My Locations',
    headlampBadges: {
      essential_dark: 'Headlamp essential',
      mandatory_starlight: 'Headlamp required',
      recommended_support: 'Headlamp recommended',
      optional_open_terrain: 'Backup support',
      minimal_open_terrain: 'Reserve headlamp',
    },
    headlampGuidance: {
      essential_dark: 'Near-total darkness: no usable natural light on the trail. Continuous headlamp use needed.',
      mandatory_starlight: 'Very dim light (open-sky silhouettes only). Keep your headlamp on.',
      recommended_support: 'Moderate natural light on wide tracks; use a headlamp on uneven trails, woods or shadows.',
      optional_open_terrain: 'Good moonlight on open ground; carry a support headlamp for technical sections or cloud shifts.',
      minimal_open_terrain: 'Very bright moonlight on open tracks; always pack a reserve headlamp for woods or steep terrain.',
    },
  },
  fr: {
    nightLightSectionTitle: 'Luminosité nocturne naturelle',
    nightLightMoonSource: 'Lune',
    nightLightStarSource: 'Étoiles et ciel',
    nightLightTwilightSource: 'Crépuscule',
    nightLightWeatherPass: (pct) => `${pct}% traverse la météo`,
    nightLightAstroClearNote: 'Ciel clair théorique (>9 j sans météo)',
    nightLightTotalLabel: 'Lumière naturelle au sol',
    nightLightPerceivedLabel: 'Luminosité perçue (œil adapté)',
    nightLightAuxTitle: 'Éclairage d’appoint (frontale)',
    nightLightNoPollutionNote:
      'Estimation de lumière naturelle (hors pollution lumineuse artificielle ou reflet urbain sur les nuages).',
    nightLightMoonBelowShort: 'sous l’horizon',
    nightLightFullMoonScaleNote: '100% = Pleine Lune optimale claire (+ jusqu’à 0,4% étoiles)',
    nightLightDiskPhaseShort: 'Disque',
    ringBelowHorizonPill: 'SANS LUNE',
    ringStarlightUnit: '★ étoiles',
    ringStarlightPill: 'ÉTOILES SEULES',
    ringTwilightUnit: 'lumière nat.',
    ringDawnPill: 'AUBE',
    ringDuskPill: 'CRÉPUSCULE',
    statusDawnRising: 'Aube · clarté en hausse',
    statusDuskFalling: 'Crépuscule · clarté en baisse',
    statusDaytimeNoMoon: 'Jour · Lune sous l’horizon',
    ringDashExplainer:
      'Le tiret (—) s’affiche sans données ou lorsque la Lune est sous l’horizon de jour : elle n’affecte pas la lumière nocturne et n’est pas visible.',
    routeSaveLocationAsk: (place) => `Ajouter « ${place} » (point de départ) à Mes lieux ?`,
    routeSaveLocationBtn: 'Enregistrer',
    routeOnlyThisTimeBtn: 'Juste cette fois',
    routeSavedToFavoritesBadge: 'Ajouté à Mes lieux',
    headlampBadges: {
      essential_dark: 'Frontale indispensable',
      mandatory_starlight: 'Frontale obligatoire',
      recommended_support: 'Frontale recommandée',
      optional_open_terrain: 'Frontale d’appoint',
      minimal_open_terrain: 'Frontale de secours',
    },
    headlampGuidance: {
      essential_dark: 'Obscurité quasi totale : aucune lumière naturelle utile au sol. Frontale en continu.',
      mandatory_starlight: 'Lumière très faible (silhouettes en terrain dégagé uniquement). Frontale allumée requise.',
      recommended_support: 'Lumière modérée sur pistes larges ; utilisez la frontale en sentier technique, forêt ou ombre.',
      optional_open_terrain: 'Bonne lumière lunaire en terrain dégagé ; frontale d’appoint utile en passages techniques ou sous nuages.',
      minimal_open_terrain: 'Très forte clarté lunaire sur pistes ouvertes ; gardez toujours une frontale de secours pour la forêt.',
    },
  },
  de: {
    nightLightSectionTitle: 'Natürliches Nachtlicht',
    nightLightMoonSource: 'Mond',
    nightLightStarSource: 'Sterne & Himmel',
    nightLightTwilightSource: 'Dämmerung',
    nightLightWeatherPass: (pct) => `${pct}% bei akt. Wetter`,
    nightLightAstroClearNote: 'Theoretisch klarer Himmel (>9 T ohne Wetter)',
    nightLightTotalLabel: 'Natürliches Bodenlicht',
    nightLightPerceivedLabel: 'Wahrgenommene Helligkeit (Dunkeladaption)',
    nightLightAuxTitle: 'Zusatzlicht (Stirnlampe)',
    nightLightNoPollutionNote:
      'Nur natürliches Licht (ohne künstliche Lichtverschmutzung oder städtische Wolkenreflexion).',
    nightLightMoonBelowShort: 'unter Horizont',
    nightLightFullMoonScaleNote: '100% = optimaler klarer Vollmond (+ bis zu 0,4% Sterne)',
    nightLightDiskPhaseShort: 'Scheibe',
    ringBelowHorizonPill: 'OHNE MOND',
    ringStarlightUnit: '★ Sterne',
    ringStarlightPill: 'NUR STERNENLICHT',
    ringTwilightUnit: 'Naturlicht',
    ringDawnPill: 'MORGENDÄMMERUNG',
    ringDuskPill: 'ABENDDÄMMERUNG',
    statusDawnRising: 'Morgendämmerung · Licht nimmt zu',
    statusDuskFalling: 'Abenddämmerung · Licht nimmt ab',
    statusDaytimeNoMoon: 'Tageslicht · Mond unter Horizont',
    ringDashExplainer:
      'Der Strich (—) erscheint ohne Daten oder wenn der Mond tagsüber unter dem Horizont steht und weder das Nachtlicht beeinflusst noch sichtbar ist.',
    routeSaveLocationAsk: (place) => `„${place}“ (Startpunkt) zu Meine Orte hinzufügen?`,
    routeSaveLocationBtn: 'Speichern',
    routeOnlyThisTimeBtn: 'Nur diesmal',
    routeSavedToFavoritesBadge: 'In Meine Orte gespeichert',
    headlampBadges: {
      essential_dark: 'Stirnlampe zwingend',
      mandatory_starlight: 'Stirnlampe nötig',
      recommended_support: 'Stirnlampe empfohlen',
      optional_open_terrain: 'Unterstützungslicht',
      minimal_open_terrain: 'Reservelampe',
    },
    headlampGuidance: {
      essential_dark: 'Nahezu völlige Dunkelheit: kein nutzbares Naturlicht. Stirnlampe dauerhaft erforderlich.',
      mandatory_starlight: 'Sehr schwaches Licht (nur Silhouetten im freien Gelände). Stirnlampe eingeschaltet lassen.',
      recommended_support: 'Mäßiges Licht auf breiten Wegen; Stirnlampe auf unebenen Pfaden, im Wald oder Schatten nutzen.',
      optional_open_terrain: 'Gutes Mondlicht im offenen Gelände; Stirnlampe für technische Passagen oder Wolkenwechsel bereithalten.',
      minimal_open_terrain: 'Sehr helles Mondlicht auf offenen Wegen; Reservelampe für Wald oder steiles Gelände stets mitführen.',
    },
  },
  no: {
    nightLightSectionTitle: 'Naturlig nattlys',
    nightLightMoonSource: 'Måne',
    nightLightStarSource: 'Stjerner og himmel',
    nightLightTwilightSource: 'Skumring',
    nightLightWeatherPass: (pct) => `${pct}% slipper gjennom`,
    nightLightAstroClearNote: 'Teoretisk klar himmel (>9 d uten vær)',
    nightLightTotalLabel: 'Naturlig bakkelys',
    nightLightPerceivedLabel: 'Opplevd lysstyrke (mørketilpasset)',
    nightLightAuxTitle: 'Hjelpelys (hodelykt)',
    nightLightNoPollutionNote:
      'Kun naturlig lys (uten kunstig lysforurensning eller byrefleksjon i skyer).',
    nightLightMoonBelowShort: 'under horisonten',
    nightLightFullMoonScaleNote: '100% = optimal klar fullmåne (+ opptil 0,4% stjerner)',
    nightLightDiskPhaseShort: 'Skive',
    ringBelowHorizonPill: 'UTEN MÅNE',
    ringStarlightUnit: '★ stjerner',
    ringStarlightPill: 'KUN STJERNELYS',
    ringTwilightUnit: 'naturlys',
    ringDawnPill: 'DAGGRY',
    ringDuskPill: 'SKUMRING',
    statusDawnRising: 'Daggry · naturlig lys øker',
    statusDuskFalling: 'Skumring · naturlig lys avtar',
    statusDaytimeNoMoon: 'Dagslys · Månen under horisonten',
    ringDashExplainer:
      'Strek (—) vises når data mangler eller når Månen er under horisonten om dagen og verken påvirker nattlys eller er synlig.',
    routeSaveLocationAsk: (place) => `Legge til «${place}» (startpunkt) i Mine steder?`,
    routeSaveLocationBtn: 'Lagre',
    routeOnlyThisTimeBtn: 'Bare denne gangen',
    routeSavedToFavoritesBadge: 'Lagret i Mine steder',
    headlampBadges: {
      essential_dark: 'Hodelykt helt nødvendig',
      mandatory_starlight: 'Hodelykt påkrevd',
      recommended_support: 'Hodelykt anbefalt',
      optional_open_terrain: 'Støttelys',
      minimal_open_terrain: 'Reserveslys',
    },
    headlampGuidance: {
      essential_dark: 'Nesten stummende mørke: intet nyttig naturlys på stien. Kontinuerlig bruk av hodelykt.',
      mandatory_starlight: 'Svært svakt lys (kun silhuetter i åpent terreng). Hold hodelykten på.',
      recommended_support: 'Moderat lys på brede stier; bruk hodelykt på ujevne stier, i skog eller skygge.',
      optional_open_terrain: 'Godt månelys i åpent terreng; ha hodelykt klar for tekniske partier eller skydekke.',
      minimal_open_terrain: 'Svært godt månelys på åpne stier; ha alltid reservehodelykt for skog og krevende terreng.',
    },
  },
  zh: {
    nightLightSectionTitle: '自然夜间光照',
    nightLightMoonSource: '月光',
    nightLightStarSource: '星光与夜空',
    nightLightTwilightSource: '天文暮光',
    nightLightWeatherPass: (pct) => `气象透过 ${pct}%`,
    nightLightAstroClearNote: '理论晴空（超 9 天无气象预报）',
    nightLightTotalLabel: '地面自然照度',
    nightLightPerceivedLabel: '人眼暗适应感知亮度',
    nightLightAuxTitle: '辅助照明（头灯）',
    nightLightNoPollutionNote: '仅估算自然光（不含人工光污染或城市灯光在云层的反射）。',
    nightLightMoonBelowShort: '地平线以下',
    nightLightFullMoonScaleNote: '100% = 最佳晴空满月（+ 最高 0.4% 星光）',
    nightLightDiskPhaseShort: '月面',
    ringBelowHorizonPill: '无月光',
    ringStarlightUnit: '★ 星光',
    ringStarlightPill: '仅星光',
    ringTwilightUnit: '自然光',
    ringDawnPill: '黎明',
    ringDuskPill: '黄昏',
    statusDawnRising: '黎明 · 自然光增强中',
    statusDuskFalling: '黄昏 · 自然光减弱中',
    statusDaytimeNoMoon: '日光 · 月亮在地平线以下',
    ringDashExplainer:
      '当缺少数据或白天月亮位于地平线以下（既不可见也不影响夜间自然光）时显示短横线（—）。',
    routeSaveLocationAsk: (place) => `是否将“${place}”（路线起点）添加到我的地点？`,
    routeSaveLocationBtn: '保存',
    routeOnlyThisTimeBtn: '仅本次使用',
    routeSavedToFavoritesBadge: '已保存到我的地点',
    headlampBadges: {
      essential_dark: '必须全程开灯',
      mandatory_starlight: '需要开启头灯',
      recommended_support: '建议使用头灯',
      optional_open_terrain: '辅助头灯',
      minimal_open_terrain: '备用头灯',
    },
    headlampGuidance: {
      essential_dark: '几乎全黑：地面无可用自然光，需全程开启头灯。',
      mandatory_starlight: '光线极其微弱（仅开阔处可见轮廓），请保持头灯开启。',
      recommended_support: '开阔土路有中等自然光；崎岖小径、林区或阴影处请使用头灯。',
      optional_open_terrain: '开阔地形月光良好；请携带辅助头灯以应对技术路段或云层变化。',
      minimal_open_terrain: '开阔道路月光极佳；仍请随身携带备用头灯用于林区或复杂路段。',
    },
  },
  ja: {
    nightLightSectionTitle: '自然な夜間の明るさ',
    nightLightMoonSource: '月明かり',
    nightLightStarSource: '星明かり・夜空',
    nightLightTwilightSource: '天文薄明',
    nightLightWeatherPass: (pct) => `気象透過 ${pct}%`,
    nightLightAstroClearNote: '理論上の快晴（9日超・気象なし）',
    nightLightTotalLabel: '地表の自然照度',
    nightLightPerceivedLabel: '暗順応時の体感明るさ',
    nightLightAuxTitle: '補助照明（ヘッドライト）',
    nightLightNoPollutionNote: '自然光のみの推定です（人工光害や雲への都市光反射は含みません）。',
    nightLightMoonBelowShort: '地平線下',
    nightLightFullMoonScaleNote: '100% = 最適な快晴満月（＋最大0.4% 星明かり）',
    nightLightDiskPhaseShort: '月面',
    ringBelowHorizonPill: '月なし',
    ringStarlightUnit: '★ 星明かり',
    ringStarlightPill: '星明かりのみ',
    ringTwilightUnit: '自然光',
    ringDawnPill: '夜明け',
    ringDuskPill: '夕暮れ',
    statusDawnRising: '夜明け · 自然光が増加中',
    statusDuskFalling: '夕暮れ · 自然光が減少中',
    statusDaytimeNoMoon: '日中 · 月は地平線下',
    ringDashExplainer:
      'データがない場合や、日中で月が地平線下にあり夜間の自然光にも視認性にも影響しない場合に「—」を表示します。',
    routeSaveLocationAsk: (place) => `「${place}」（出発地点）をマイ地点に追加しますか？`,
    routeSaveLocationBtn: '保存',
    routeOnlyThisTimeBtn: '今回のみ',
    routeSavedToFavoritesBadge: 'マイ地点に保存しました',
    headlampBadges: {
      essential_dark: 'ライト常時必須',
      mandatory_starlight: 'ライト点灯必須',
      recommended_support: 'ライト使用推奨',
      optional_open_terrain: '補助ライト推奨',
      minimal_open_terrain: '予備ライト携帯',
    },
    headlampGuidance: {
      essential_dark: 'ほぼ真っ暗：実用的な自然光はありません。ヘッドライトの常時点灯が必要です。',
      mandatory_starlight: '非常に微弱（開けた場所で輪郭のみ）。ヘッドライトを点灯してください。',
      recommended_support: '広い道では中程度の自然光。不整地・樹林帯・影ではヘッドライトを使用してください。',
      optional_open_terrain: '開けた場所では良好な月明かり。難所や雲の変化に備え補助ライトを携行してください。',
      minimal_open_terrain: '開けた道は非常に明るい月明かり。樹林帯や急斜面用に予備ライトを必ず携行してください。',
    },
  },
};

export function getV19Strings(lang: AppLanguage): V19Strings {
  return V19_STRINGS[lang] ?? V19_STRINGS.es;
}
