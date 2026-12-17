import type { AppLanguage } from '@/core/i18n/translations';
import type { SolarRelativeDirection } from '@/core/utils/solarProximitySafety';

export interface SolarSafetyStrings {
  readonly badgeDangerTitle: string;
  readonly badgeCautionTitle: string;
  readonly badgeTotalityTitle: string;
  readonly zoomDangerHeadline: (degStr: string) => string;
  readonly zoomCautionHeadline: (degStr: string) => string;
  readonly zoomTotalityHeadline: string;
  readonly zoomDirectionNote: (degStr: string, dirLabel: string) => string;
  readonly zoomBehindNote: (degStr: string) => string;
  readonly zoomDangerAdvice: string;
  readonly zoomDangerEclipseAdvice: string;
  readonly zoomCautionAdvice: string;
  readonly zoomLowSunAdvice: string;
  readonly zoomTotalityAdvice: string;
  readonly zoomCloudMaskNote: string;
  readonly compassDangerBanner: (degStr: string) => string;
  readonly arcBubbleContext: string;
  readonly arcBubbleCaution: (degStr: string) => string;
  readonly arcBubbleDanger: (degStr: string) => string;
  readonly arcBubbleEclipse: string;
  readonly arcBubbleTotality: string;
  readonly directionLabel: (dir: SolarRelativeDirection) => string;
}

const ES: SolarSafetyStrings = {
  badgeDangerTitle: 'Peligro ocular · Sol muy próximo',
  badgeCautionTitle: 'Precaución · Sol cercano',
  badgeTotalityTitle: 'Totalidad · protege tus ojos al reaparecer el Sol',
  zoomDangerHeadline: (d) => `Peligro ocular · Sol a ${d}° de la Luna`,
  zoomCautionHeadline: (d) => `Precaución solar · Sol a ${d}° de la Luna`,
  zoomTotalityHeadline: 'Totalidad · única fase breve visible sin filtro',
  zoomDirectionNote: (d, dir) => `El Sol está fuera del recuadro a ${d}° (${dir} de la Luna).`,
  zoomBehindNote: (d) => `El Sol está prácticamente alineado detrás de la Luna (${d}°).`,
  zoomDangerAdvice:
    'No mires hacia la Luna ni apuntes prismáticos, telescopio o cámara sin filtro solar homologado ISO 12312-2. Riesgo de lesión retiniana irreversible.',
  zoomDangerEclipseAdvice:
    'Eclipse solar activo: nunca mires sin gafas homologadas ISO 12312-2 ni uses prismáticos sin filtro solar frontal.',
  zoomCautionAdvice:
    'Deslumbramiento solar cercano. Evita barrer el cielo con prismáticos o teleobjetivo; espera a que el Sol baje del horizonte para observar la Luna con seguridad.',
  zoomLowSunAdvice:
    'Sol muy rasante sobre el horizonte: el brillo directo disminuye algo, pero mirar con prismáticos o cámara sigue siendo peligroso.',
  zoomTotalityAdvice:
    'Solo durante la totalidad (100%) es seguro mirar sin filtro. Vuelve a proteger tu vista antes del primer destello del Sol.',
  zoomCloudMaskNote:
    'Las nubes o la niebla NO protegen la retina: un claro momentáneo y la radiación IR/UV pueden dañar la vista igualmente.',
  compassDangerBanner: (d) => `Sol a ${d}° de la Luna · No mires directamente al cielo`,
  arcBubbleContext: 'Obs. directa Luna:',
  arcBubbleCaution: (d) => `☀ Precaución · Sol ${d}°`,
  arcBubbleDanger: (d) => `⚠ Peligro ocular · Sol ${d}°`,
  arcBubbleEclipse: '⚠ Eclipse solar · usa filtro ISO',
  arcBubbleTotality: '☀ Totalidad · filtro al salir',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'encima';
      case 'top_right':
        return 'arriba-derecha';
      case 'right':
        return 'a la derecha';
      case 'bottom_right':
        return 'abajo-derecha';
      case 'bottom':
        return 'debajo';
      case 'bottom_left':
        return 'abajo-izquierda';
      case 'left':
        return 'a la izquierda';
      case 'top_left':
        return 'arriba-izquierda';
      case 'behind':
        return 'justo detrás';
    }
  },
};

const CA: SolarSafetyStrings = {
  badgeDangerTitle: 'Perill ocular · Sol molt pròxim',
  badgeCautionTitle: 'Precaució · Sol proper',
  badgeTotalityTitle: 'Totalitat · protegeix la vista en reaparèixer el Sol',
  zoomDangerHeadline: (d) => `Perill ocular · Sol a ${d}° de la Lluna`,
  zoomCautionHeadline: (d) => `Precaució solar · Sol a ${d}° de la Lluna`,
  zoomTotalityHeadline: 'Totalitat · única fase breu visible sense filtre',
  zoomDirectionNote: (d, dir) => `El Sol queda fora del requadre a ${d}° (${dir} de la Lluna).`,
  zoomBehindNote: (d) => `El Sol és pràcticament alineat darrere la Lluna (${d}°).`,
  zoomDangerAdvice:
    'No miris cap a la Lluna ni apuntis prismàtics, telescopi o càmera sense filtre solar homologat ISO 12312-2. Risc de lesió retiniana irreversible.',
  zoomDangerEclipseAdvice:
    'Eclipsi solar actiu: no miris mai sense ulleres homologades ISO 12312-2 ni facis servir prismàtics sense filtre solar frontal.',
  zoomCautionAdvice:
    'Enlluernament solar proper. Evita escombrar el cel amb prismàtics o teleobjectiu; espera que el Sol baixi de l’horitzó per observar la Lluna amb seguretat.',
  zoomLowSunAdvice:
    'Sol molt arran d’horitzó: la brillantor directa baixa una mica, però mirar amb prismàtics o càmera continua sent perillós.',
  zoomTotalityAdvice:
    'Només durant la totalitat (100%) és segur mirar sense filtre. Torna a protegir-te la vista abans del primer llampec del Sol.',
  zoomCloudMaskNote:
    'Els núvols o la boira NO protegeixen la retina: una clariana momentània i la radiació IR/UV poden danyar la vista igualment.',
  compassDangerBanner: (d) => `Sol a ${d}° de la Lluna · No miris directament al cel`,
  arcBubbleContext: 'Obs. directa Lluna:',
  arcBubbleCaution: (d) => `☀ Precaució · Sol ${d}°`,
  arcBubbleDanger: (d) => `⚠ Perill ocular · Sol ${d}°`,
  arcBubbleEclipse: '⚠ Eclipsi solar · usa filtre ISO',
  arcBubbleTotality: '☀ Totalitat · filtre en sortir',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'a sobre';
      case 'top_right':
        return 'a dalt a la dreta';
      case 'right':
        return 'a la dreta';
      case 'bottom_right':
        return 'a baix a la dreta';
      case 'bottom':
        return 'a sota';
      case 'bottom_left':
        return 'a baix a l’esquerra';
      case 'left':
        return 'a l’esquerra';
      case 'top_left':
        return 'a dalt a l’esquerra';
      case 'behind':
        return 'just darrere';
    }
  },
};

const EN: SolarSafetyStrings = {
  badgeDangerTitle: 'Eye hazard · Sun very close',
  badgeCautionTitle: 'Caution · Sun nearby',
  badgeTotalityTitle: 'Totality · put filters back before Sun reappears',
  zoomDangerHeadline: (d) => `Eye hazard · Sun ${d}° from the Moon`,
  zoomCautionHeadline: (d) => `Solar glare caution · Sun ${d}° from the Moon`,
  zoomTotalityHeadline: 'Totality · only brief naked-eye safe phase',
  zoomDirectionNote: (d, dir) => `The Sun sits outside the preview box at ${d}° (${dir} of the Moon).`,
  zoomBehindNote: (d) => `The Sun is almost directly behind the Moon (${d}°).`,
  zoomDangerAdvice:
    'Do not look toward the Moon or aim binoculars, telescopes, or cameras without an ISO 12312-2 solar filter. Risk of permanent retinal damage.',
  zoomDangerEclipseAdvice:
    'Active solar eclipse: never look without ISO 12312-2 certified glasses or unfiltered optics.',
  zoomCautionAdvice:
    'Strong circumsolar glare nearby. Do not sweep the sky with binoculars or telephoto lenses; wait until sunset to observe the Moon safely.',
  zoomLowSunAdvice:
    'Low grazing Sun near the horizon: direct glare is softer, but binoculars or camera lenses remain hazardous.',
  zoomTotalityAdvice:
    'Only 100% totality is safe to view without filters. Put solar protection back on before the first sunlight returns.',
  zoomCloudMaskNote:
    'Clouds or fog do NOT protect your retina: brief gaps and IR/UV radiation can still cause eye injury.',
  compassDangerBanner: (d) => `Sun ${d}° from the Moon · Do not look directly at the sky`,
  arcBubbleContext: 'Direct Moon view:',
  arcBubbleCaution: (d) => `☀ Caution · Sun ${d}°`,
  arcBubbleDanger: (d) => `⚠ Eye hazard · Sun ${d}°`,
  arcBubbleEclipse: '⚠ Solar eclipse · ISO filter',
  arcBubbleTotality: '☀ Totality · filter before C3',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'above';
      case 'top_right':
        return 'upper right';
      case 'right':
        return 'to the right';
      case 'bottom_right':
        return 'lower right';
      case 'bottom':
        return 'below';
      case 'bottom_left':
        return 'lower left';
      case 'left':
        return 'to the left';
      case 'top_left':
        return 'upper left';
      case 'behind':
        return 'directly behind';
    }
  },
};

const FR: SolarSafetyStrings = {
  badgeDangerTitle: 'Danger oculaire · Soleil très proche',
  badgeCautionTitle: 'Prudence · Soleil proche',
  badgeTotalityTitle: 'Totalité · remettez le filtre avant le retour du Soleil',
  zoomDangerHeadline: (d) => `Danger oculaire · Soleil à ${d}° de la Lune`,
  zoomCautionHeadline: (d) => `Prudence solaire · Soleil à ${d}° de la Lune`,
  zoomTotalityHeadline: 'Totalité · seule brève phase sans filtre',
  zoomDirectionNote: (d, dir) => `Le Soleil est hors cadre à ${d}° (${dir} de la Lune).`,
  zoomBehindNote: (d) => `Le Soleil est presque aligné derrière la Lune (${d}°).`,
  zoomDangerAdvice:
    'Ne regardez pas vers la Lune et n’utilisez ni jumelles, ni télescope ni appareil photo sans filtre solaire ISO 12312-2. Risque de lésion rétinienne irréversible.',
  zoomDangerEclipseAdvice:
    'Éclipse solaire active : ne regardez jamais sans lunettes ISO 12312-2 ni optique filtrée.',
  zoomCautionAdvice:
    'Éblouissement solaire proche. Évitez de balayer le ciel aux jumelles ; attendez le coucher du Soleil pour observer la Lune en sécurité.',
  zoomLowSunAdvice:
    'Soleil très bas sur l’horizon : l’éclat direct faiblit, mais les jumelles et téléobjectifs restent dangereux.',
  zoomTotalityAdvice:
    'Seule la totalité (100 %) est sûre à l’œil nu. Remettez votre filtre avant le retour du premier rayon.',
  zoomCloudMaskNote:
    'Les nuages ou le brouillard ne protègent PAS la rétine : une éclaircie soudaine et les IR/UV restent dangereux.',
  compassDangerBanner: (d) => `Soleil à ${d}° de la Lune · Ne regardez pas directement le ciel`,
  arcBubbleContext: 'Obs. directe Lune :',
  arcBubbleCaution: (d) => `☀ Prudence · Soleil ${d}°`,
  arcBubbleDanger: (d) => `⚠ Danger oculaire · Soleil ${d}°`,
  arcBubbleEclipse: '⚠ Éclipse solaire · filtre ISO',
  arcBubbleTotality: '☀ Totalité · filtre avant fin',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'au-dessus';
      case 'top_right':
        return 'en haut à droite';
      case 'right':
        return 'à droite';
      case 'bottom_right':
        return 'en bas à droite';
      case 'bottom':
        return 'en dessous';
      case 'bottom_left':
        return 'en bas à gauche';
      case 'left':
        return 'à gauche';
      case 'top_left':
        return 'en haut à gauche';
      case 'behind':
        return 'juste derrière';
    }
  },
};

const DE: SolarSafetyStrings = {
  badgeDangerTitle: 'Augengefahr · Sonne sehr nah',
  badgeCautionTitle: 'Vorsicht · Sonne in der Nähe',
  badgeTotalityTitle: 'Totalität · Filter vor Ende wieder aufsetzen',
  zoomDangerHeadline: (d) => `Augengefahr · Sonne ${d}° vom Mond entfernt`,
  zoomCautionHeadline: (d) => `Blendwarnung · Sonne ${d}° vom Mond entfernt`,
  zoomTotalityHeadline: 'Totalität · einzige kurze Phase ohne Filter',
  zoomDirectionNote: (d, dir) => `Die Sonne steht außerhalb des Bildfelds bei ${d}° (${dir} vom Mond).`,
  zoomBehindNote: (d) => `Die Sonne steht fast direkt hinter dem Mond (${d}°).`,
  zoomDangerAdvice:
    'Nicht in Richtung Mond blicken und kein Fernglas, Teleskop oder Kamera ohne ISO-12312-2-Sonnenfilter nutzen. Gefahr bleibender Netzhautschäden.',
  zoomDangerEclipseAdvice:
    'Aktive Sonnenfinsternis: niemals ohne ISO-12312-2-Brille oder ungefilterte Optik beobachten.',
  zoomCautionAdvice:
    'Starke Sonnenblendung in der Nähe. Den Himmel nicht mit Fernglas absuchen; warte bis nach Sonnenuntergang.',
  zoomLowSunAdvice:
    'Tief stehende Sonne am Horizont: Direktblendung ist geringer, Ferngläser bleiben jedoch gefährlich.',
  zoomTotalityAdvice:
    'Nur während 100 % Totalität ohne Filter sicher. Schutz vor dem ersten Sonnenstrahl wieder aufsetzen.',
  zoomCloudMaskNote:
    'Wolken oder Nebel schützen die Netzhaut NICHT: Wolkenlücken sowie IR-/UV-Strahlung bleiben gefährlich.',
  compassDangerBanner: (d) => `Sonne ${d}° vom Mond · Nicht direkt in den Himmel blicken`,
  arcBubbleContext: 'Direkte Mondbeob.:',
  arcBubbleCaution: (d) => `☀ Vorsicht · Sonne ${d}°`,
  arcBubbleDanger: (d) => `⚠ Augengefahr · Sonne ${d}°`,
  arcBubbleEclipse: '⚠ Sonnenfinsternis · ISO-Filter',
  arcBubbleTotality: '☀ Totalität · Filter vor Ende',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'oberhalb';
      case 'top_right':
        return 'oben rechts';
      case 'right':
        return 'rechts';
      case 'bottom_right':
        return 'unten rechts';
      case 'bottom':
        return 'unterhalb';
      case 'bottom_left':
        return 'unten links';
      case 'left':
        return 'links';
      case 'top_left':
        return 'oben links';
      case 'behind':
        return 'direkt dahinter';
    }
  },
};

const NO: SolarSafetyStrings = {
  badgeDangerTitle: 'Øyefare · Sol svært nær',
  badgeCautionTitle: 'Forsiktig · Sol i nærheten',
  badgeTotalityTitle: 'Totalitet · ta på filter før solen kommer tilbake',
  zoomDangerHeadline: (d) => `Øyefare · Sol ${d}° fra Månen`,
  zoomCautionHeadline: (d) => `Soladvarsel · Sol ${d}° fra Månen`,
  zoomTotalityHeadline: 'Totalitet · eneste korte fase uten filter',
  zoomDirectionNote: (d, dir) => `Solen ligger utenfor rammen på ${d}° (${dir} for Månen).`,
  zoomBehindNote: (d) => `Solen står nesten rett bak Månen (${d}°).`,
  zoomDangerAdvice:
    'Ikke se mot Månen eller bruk kikkert, teleskop eller kamera uten ISO 12312-2 solfilter. Fare for varig netthinneskade.',
  zoomDangerEclipseAdvice:
    'Aktiv solformørkelse: se aldri uten ISO 12312-2-briller eller ufiltrert optikk.',
  zoomCautionAdvice:
    'Sterk solblending i nærheten. Ikke søk over himmelen med kikkert; vent til solen går ned.',
  zoomLowSunAdvice:
    'Lav sol ved horisonten: direkte blending er dempet, men kikkert og teleobjektiv er fortsatt farlig.',
  zoomTotalityAdvice:
    'Kun under 100 % totalitet er det trygt uten filter. Ta på beskyttelse før første solglimt.',
  zoomCloudMaskNote:
    'Skyer eller tåke beskytter IKKE netthinnen: brå åpninger og IR/UV-stråling kan fortsatt skade øynene.',
  compassDangerBanner: (d) => `Sol ${d}° fra Månen · Ikke se direkte opp på himmelen`,
  arcBubbleContext: 'Direkte månesyn:',
  arcBubbleCaution: (d) => `☀ Forsiktig · Sol ${d}°`,
  arcBubbleDanger: (d) => `⚠ Øyefare · Sol ${d}°`,
  arcBubbleEclipse: '⚠ Solformørkelse · ISO-filter',
  arcBubbleTotality: '☀ Totalitet · filter før slutt',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return 'over';
      case 'top_right':
        return 'oppe til høyre';
      case 'right':
        return 'til høyre';
      case 'bottom_right':
        return 'nede til høyre';
      case 'bottom':
        return 'under';
      case 'bottom_left':
        return 'nede til venstre';
      case 'left':
        return 'til venstre';
      case 'top_left':
        return 'oppe til venstre';
      case 'behind':
        return 'rett bak';
    }
  },
};

const ZH: SolarSafetyStrings = {
  badgeDangerTitle: '护眼警告 · 太阳非常接近',
  badgeCautionTitle: '注意 · 太阳在附近',
  badgeTotalityTitle: '食甚全食 · 太阳复圆前请戴回滤镜',
  zoomDangerHeadline: (d) => `护眼警告 · 太阳距月球仅 ${d}°`,
  zoomCautionHeadline: (d) => `太阳眩光提示 · 太阳距月球 ${d}°`,
  zoomTotalityHeadline: '全食阶段 · 唯一可短暂裸眼观看的时刻',
  zoomDirectionNote: (d, dir) => `太阳位于预览框外 ${d}°（月球${dir}）。`,
  zoomBehindNote: (d) => `太阳几乎正对月球后方（${d}°）。`,
  zoomDangerAdvice:
    '请勿直视月球方向，严禁在无 ISO 12312-2 认证太阳滤镜下使用双筒望远镜、天文望远镜或相机，以免造成不可逆的视网膜损伤。',
  zoomDangerEclipseAdvice:
    '日食进行中：务必佩戴 ISO 12312-2 认证日食眼镜，切勿用无滤镜光学设备观测。',
  zoomCautionAdvice:
    '附近有强烈太阳眩光。请勿用望远镜或长焦镜头扫视天空，建议等太阳落入地平线后再安全观月。',
  zoomLowSunAdvice:
    '太阳贴近地平线，直射眩光略有减弱，但使用望远镜或相机观测仍然危险。',
  zoomTotalityAdvice:
    '仅在 100% 全食期间可短暂摘镜观看，在太阳第一缕光芒重现前务必戴回护眼滤镜。',
  zoomCloudMaskNote:
    '云层或大雾并不能保护视网膜：瞬间云隙及红外/紫外辐射仍会灼伤眼睛。',
  compassDangerBanner: (d) => `太阳距月球仅 ${d}° · 请勿直视天空`,
  arcBubbleContext: '直视月球提示：',
  arcBubbleCaution: (d) => `☀ 注意 · 太阳 ${d}°`,
  arcBubbleDanger: (d) => `⚠ 护眼警告 · 太阳 ${d}°`,
  arcBubbleEclipse: '⚠ 日食 · 务必佩戴滤镜',
  arcBubbleTotality: '☀ 全食 · 复圆前戴回滤镜',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return '正上方';
      case 'top_right':
        return '右上方';
      case 'right':
        return '右侧';
      case 'bottom_right':
        return '右下方';
      case 'bottom':
        return '正下方';
      case 'bottom_left':
        return '左下方';
      case 'left':
        return '左侧';
      case 'top_left':
        return '左上方';
      case 'behind':
        return '正后方';
    }
  },
};

const JA: SolarSafetyStrings = {
  badgeDangerTitle: '目の危険 · 太陽が非常に近い',
  badgeCautionTitle: '注意 · 太陽が近くにあります',
  badgeTotalityTitle: '皆既中 · 太陽が戻る前にフィルターを着用',
  zoomDangerHeadline: (d) => `目の危険 · 太陽が月から ${d}°`,
  zoomCautionHeadline: (d) => `太陽接近注意 · 太陽が月から ${d}°`,
  zoomTotalityHeadline: '皆既食 · フィルターなしで安全なのはこの瞬間のみ',
  zoomDirectionNote: (d, dir) => `太陽は枠外 ${d}°（月の${dir}）にあります。`,
  zoomBehindNote: (d) => `太陽は月のほぼ真後ろにあります（${d}°）。`,
  zoomDangerAdvice:
    '月の方向を直視したり、ISO 12312-2 認証の太陽フィルターなしで双眼鏡・望遠鏡・カメラを向けないでください。網膜に回復不能な損傷を与える恐れがあります。',
  zoomDangerEclipseAdvice:
    '日食進行中：ISO 12312-2 認証の日食グラスまたは専用フィルターなしで絶対に直視しないでください。',
  zoomCautionAdvice:
    '太陽の強い眩光が近くにあります。双眼鏡や望遠レンズで空を探さず、日没後に安全に観察してください。',
  zoomLowSunAdvice:
    '太陽は地平線ぎりぎりで眩しさは弱まりますが、双眼鏡やカメラでの観察は依然危険です。',
  zoomTotalityAdvice:
    '肉眼で安全な100%皆既はごく短時間です。最初の光が戻る前に必ず日食グラスを戻してください。',
  zoomCloudMaskNote:
    '雲や霧は網膜を守りません：一瞬の晴れ間や赤外線・紫外線でも目を傷める恐れがあります。',
  compassDangerBanner: (d) => `太陽が月から ${d}° · 空を直接見ないでください`,
  arcBubbleContext: '月の直接観察：',
  arcBubbleCaution: (d) => `☀ 注意 · 太陽 ${d}°`,
  arcBubbleDanger: (d) => `⚠ 目の危険 · 太陽 ${d}°`,
  arcBubbleEclipse: '⚠ 日食 · ISOフィルター必須',
  arcBubbleTotality: '☀ 皆既 · 終了前に再着用',
  directionLabel: (dir) => {
    switch (dir) {
      case 'top':
        return '上';
      case 'top_right':
        return '右上';
      case 'right':
        return '右';
      case 'bottom_right':
        return '右下';
      case 'bottom':
        return '下';
      case 'bottom_left':
        return '左下';
      case 'left':
        return '左';
      case 'top_left':
        return '左上';
      case 'behind':
        return '真後ろ';
    }
  },
};

const MAP: Record<AppLanguage, SolarSafetyStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getSolarSafetyStrings(lang: AppLanguage): SolarSafetyStrings {
  return MAP[lang] ?? EN;
}
