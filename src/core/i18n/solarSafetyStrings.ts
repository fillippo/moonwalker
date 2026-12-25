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
  readonly safetySolarBullet: string;
  readonly safetyReadDocsHint: string;
  readonly docRowTitle: string;
  readonly docRowDesc: string;
  readonly docModalTitle: string;
  readonly docIntro: string;
  readonly docRedTitle: string;
  readonly docRedBody: string;
  readonly docOrangeTitle: string;
  readonly docOrangeBody: string;
  readonly docCloudsTitle: string;
  readonly docCloudsBody: string;
  readonly docLegalNote: string;
  readonly docCloseBtn: string;
  readonly toastSimpleOn: string;
  readonly toastSimpleOff: string;
  readonly toastTourOpened: string;
  readonly toastRefreshing: string;
  readonly toastRedVisionOn: string;
  readonly toastRedVisionOff: string;
  readonly supportTitle: string;
  readonly supportDesc: string;
  readonly supportEmailBtn: string;
  readonly supportEmailSubject: string;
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
  safetySolarBullet:
    '☀️ Seguridad ocular solar: nunca mires hacia la Luna cuando el Sol está próximo sobre el horizonte (tramos naranja/rojo en el Simulador) ni durante eclipses solares sin filtro homologado ISO 12312-2. Las nubes o la niebla no protegen la retina.',
  safetyReadDocsHint:
    '📘 Antes de tu primera salida, te recomendamos leer en Ajustes las guías de la app: Guía de iniciación nocturna, Ayuda de conectividad/rutas y Seguridad ocular solar.',
  docRowTitle: 'Seguridad ocular y avisos solares',
  docRowDesc: 'Qué significan los avisos naranja y rojo en el Simulador y la miniatura lunar.',
  docModalTitle: 'Seguridad ocular solar',
  docIntro:
    'La vista de la Luna encuadra un campo celeste reducido: cuando el Sol está sobre el horizonte cerca de la Luna, puede quedar fuera del recuadro pero dentro de tu campo visual o de unos prismáticos.',
  docRedTitle: 'Rojo · Peligro ocular (≤ 8° o eclipse parcial/anular)',
  docRedBody:
    'El Sol entra en la región macular central o en el campo visual de prismáticos/teleobjetivos. No mires hacia la Luna ni uses óptica sin filtro solar frontal homologado ISO 12312-2. En eclipses totales (100 %), vuelve a protegerte antes del primer destello solar.',
  docOrangeTitle: 'Naranja · Precaución (8°–20°, hasta 25° con cielo despejado)',
  docOrangeBody:
    'Fuerte deslumbramiento circumsolar y riesgo elevado al barrer el cielo con prismáticos o cámara. Con atmósfera limpia y Sol alto el margen se amplía a 25°. Espera a que el Sol baje del horizonte para observar la Luna con seguridad.',
  docCloudsTitle: 'Nubes y niebla NO protegen la retina',
  docCloudsBody:
    'La retina no tiene receptores de dolor y puede sufrir lesiones fotoquímicas silenciosas. Un claro momentáneo o la radiación IR/UV que atraviesa velos nubosos y niebla siguen siendo peligrosos, por lo que los avisos nunca se ocultan por mal tiempo.',
  docLegalNote:
    'Avisos calculados de forma astronómica orientativa. La observación directa del cielo diurno o eclipses con protección homologada es siempre responsabilidad del usuario.',
  docCloseBtn: 'Entendido',
  toastSimpleOn: 'Vista sencilla activada',
  toastSimpleOff: 'Vista completa activada',
  toastTourOpened: 'Guía rápida interactiva',
  toastRefreshing: 'Actualizando datos y clima…',
  toastRedVisionOn: 'Modo Rojo OLED activado',
  toastRedVisionOff: 'Modo Rojo OLED desactivado',
  supportTitle: 'Soporte y sugerencias',
  supportDesc: '¿Has encontrado un fallo o tienes una idea? Escríbenos antes de valorar en la tienda.',
  supportEmailBtn: 'Escribir al desarrollador',
  supportEmailSubject: 'MoonWalker v1.2.10 · Soporte / sugerencia',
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
  safetySolarBullet:
    '☀️ Seguretat ocular solar: no miris mai cap a la Lluna quan el Sol és pròxim sobre l’horitzó (trams taronja/vermell al Simulador) ni durant eclipsis solars sense filtre homologat ISO 12312-2. Els núvols o la boira no protegeixen la retina.',
  safetyReadDocsHint:
    '📘 Abans de la primera sortida, et recomanem llegir a Configuració totes les guies de l’app: Guia d’iniciació nocturna, Ajuda de connectivitat/rutes i Seguretat ocular solar.',
  docRowTitle: 'Seguretat ocular i avisos solars',
  docRowDesc: 'Què signifiquen els avisos taronja i vermell al Simulador i a la miniatura lunar.',
  docModalTitle: 'Seguretat ocular solar',
  docIntro:
    'La vista de la Lluna enquadra un camp celeste reduït: quan el Sol és sobre l’horitzó a prop de la Lluna, pot quedar fora del requadre però dins del teu camp visual o d’uns prismàtics.',
  docRedTitle: 'Vermell · Perill ocular (≤ 8° o eclipsi parcial/anular)',
  docRedBody:
    'El Sol entra a la regió macular central o al camp visual de prismàtics/teleobjectius. No miris cap a la Lluna ni usis òptica sense filtre solar frontal homologat ISO 12312-2. En eclipsis totals (100 %), torna a protegir-te abans del primer llampec.',
  docOrangeTitle: 'Taronja · Precaució (8°–20°, fins a 25° amb cel clar)',
  docOrangeBody:
    'Fort enlluernament circumsolar i risc elevat en escombrar el cel amb prismàtics o càmera. Amb atmosfera neta i Sol alt el marge s’amplia a 25°. Espera que el Sol baixi de l’horitzó per observar la Lluna amb seguretat.',
  docCloudsTitle: 'Els núvols i la boira NO protegeixen la retina',
  docCloudsBody:
    'La retina no té receptors de dolor i pot patir lesions fotoquímiques silencioses. Una clariana sobtada o la radiació IR/UV que travessa núvols fins i boira continuen sent perilloses; per això els avisos mai s’oculten pel temps.',
  docLegalNote:
    'Avisos calculats astronòmicament de manera orientativa. L’observació directa del cel diürn o eclipsis amb protecció homologada és sempre responsabilitat de l’usuari.',
  docCloseBtn: 'Entès',
  toastSimpleOn: 'Vista senzilla activada',
  toastSimpleOff: 'Vista completa activada',
  toastTourOpened: 'Guia ràpida interactiva',
  toastRefreshing: 'Actualitzant dades i temps…',
  toastRedVisionOn: 'Mode Vermell OLED activat',
  toastRedVisionOff: 'Mode Vermell OLED desactivat',
  supportTitle: 'Suport i suggeriments',
  supportDesc: 'Has trobat un error o tens una idea? Escriu-nos directament abans de valorar a la botiga.',
  supportEmailBtn: 'Escriure al desenvolupador',
  supportEmailSubject: 'MoonWalker v1.2.10 · Suport / suggeriment',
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
  safetySolarBullet:
    '☀️ Solar eye safety: never look toward the Moon when the Sun is nearby above the horizon (orange/red Simulator arc) or during solar eclipses without ISO 12312-2 certified filters. Clouds or fog do not protect your retina.',
  safetyReadDocsHint:
    '📘 Before your first outing, please review the guides in Settings: Night Hiking Starter Guide, Connectivity & Routes Help, and Solar Eye Safety.',
  docRowTitle: 'Solar eye safety & sun alerts',
  docRowDesc: 'What the orange and red warnings mean on the Simulator curve and Moon preview.',
  docModalTitle: 'Solar eye safety',
  docIntro:
    'The Moon preview frames a narrow patch of sky: when the Sun is above the horizon near the Moon, it may sit outside the frame yet still lie inside your visual field or binocular view.',
  docRedTitle: 'Red · Eye hazard (≤ 8° or partial/annular eclipse)',
  docRedBody:
    'The Sun falls inside the central macular zone or a binocular/telephoto field of view. Do not look toward the Moon or aim optics without a certified front-aperture ISO 12312-2 solar filter. During 100% totality, put filters back before sunlight returns.',
  docOrangeTitle: 'Orange · Caution (8°–20°, up to 25° in clear skies)',
  docOrangeBody:
    'Strong circumsolar glare and high risk when sweeping the sky with binoculars or lenses. With clear air and a high Sun the margin expands to 25°. Wait until the Sun drops below the horizon to observe the Moon safely.',
  docCloudsTitle: 'Clouds and fog do NOT protect your retina',
  docCloudsBody:
    'The retina has no pain receptors and can suffer silent photochemical injury. Sudden cloud gaps and IR/UV radiation penetrating haze or fog remain hazardous, so warnings are never hidden by weather forecasts.',
  docLegalNote:
    'Astronomical guidance only. Observing the daytime sky or eclipses safely with certified eye protection is always the user’s responsibility.',
  docCloseBtn: 'Got it',
  toastSimpleOn: 'Simple view enabled',
  toastSimpleOff: 'Full view enabled',
  toastTourOpened: 'Quick interactive guide',
  toastRefreshing: 'Refreshing weather & data…',
  toastRedVisionOn: 'OLED Red mode enabled',
  toastRedVisionOff: 'OLED Red mode disabled',
  supportTitle: 'Support & feedback',
  supportDesc: 'Spotted a bug or have an idea? Reach out directly and we will help quickly.',
  supportEmailBtn: 'Email the developer',
  supportEmailSubject: 'MoonWalker v1.2.10 · Support / feedback',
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
  safetySolarBullet:
    '☀️ Sécurité oculaire solaire : ne regardez jamais vers la Lune lorsque le Soleil est proche au-dessus de l’horizon (courbe orange/rouge) ni durant une éclipse sans filtre ISO 12312-2. Nuages et brouillard ne protègent pas la rétine.',
  safetyReadDocsHint:
    '📘 Avant votre première sortie, consultez dans Réglages tous les guides : Guide d’initiation nocturne, Aide connectivité/itinéraires et Sécurité oculaire solaire.',
  docRowTitle: 'Sécurité oculaire et alertes solaires',
  docRowDesc: 'Signification des alertes orange et rouge dans le Simulateur et la miniature lunaire.',
  docModalTitle: 'Sécurité oculaire solaire',
  docIntro:
    'L’aperçu lunaire cadre un champ céleste étroit : lorsque le Soleil est proche au-dessus de l’horizon, il peut être hors cadre tout en restant dans votre champ visuel ou celui de jumelles.',
  docRedTitle: 'Rouge · Danger oculaire (≤ 8° ou éclipse partielle/annulaire)',
  docRedBody:
    'Le Soleil atteint la zone maculaire ou le champ de jumelles/téléobjectifs. Ne regardez pas vers la Lune sans filtre solaire frontal homologué ISO 12312-2. En totalité (100 %), remettez le filtre avant le premier rayon.',
  docOrangeTitle: 'Orange · Prudence (8°–20°, jusqu’à 25° par ciel dégagé)',
  docOrangeBody:
    'Fort éblouissement solaire et risque élevé aux jumelles ou téléobjectif. Par air limpide et Soleil haut, la marge passe à 25°. Attendez le coucher du Soleil pour observer la Lune en sécurité.',
  docCloudsTitle: 'Nuages et brouillard ne protègent PAS la rétine',
  docCloudsBody:
    'La rétine est dépourvue de récepteurs de douleur. Une éclaircie soudaine ou les rayons IR/UV traversant le brouillard restent dangereux ; les alertes ne sont donc jamais masquées par la météo.',
  docLegalNote:
    'Alertes astronomiques indicatives. L’observation du ciel diurne ou d’éclipses avec une protection homologuée relève toujours de la responsabilité de l’utilisateur.',
  docCloseBtn: 'Compris',
  toastSimpleOn: 'Vue simplifiée activée',
  toastSimpleOff: 'Vue complète activée',
  toastTourOpened: 'Guide rapide interactif',
  toastRefreshing: 'Actualisation météo et données…',
  toastRedVisionOn: 'Mode Rouge OLED activé',
  toastRedVisionOff: 'Mode Rouge OLED désactivé',
  supportTitle: 'Support et suggestions',
  supportDesc: 'Un bug ou une idée d’amélioration ? Écrivez-nous directement pour une aide rapide.',
  supportEmailBtn: 'Écrire au développeur',
  supportEmailSubject: 'MoonWalker v1.2.10 · Support / suggestion',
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
  safetySolarBullet:
    '☀️ Augenschutz vor der Sonne: Blicke niemals Richtung Mond, wenn die Sonne nah über dem Horizont steht (orange/rote Kurve), noch bei Sonnenfinsternissen ohne ISO-12312-2-Filter. Wolken oder Nebel schützen die Netzhaut nicht.',
  safetyReadDocsHint:
    '📘 Lies vor deiner ersten Tour unter Einstellungen alle Anleitungen: Nachtwander-Einsteigerguide, Routen-/Verbindungshilfe und Sonnen-Augenschutz.',
  docRowTitle: 'Augenschutz & Sonnenwarnungen',
  docRowDesc: 'Bedeutung der orangen und roten Warnungen im Simulator und in der Mondvorschau.',
  docModalTitle: 'Sonnen-Augenschutz',
  docIntro:
    'Die Mondvorschau zeigt nur einen kleinen Himmelsausschnitt: Steht die Sonne über dem Horizont nahe am Mond, kann sie außerhalb des Rahmens liegen, aber mitten im Sichtfeld oder Fernglas.',
  docRedTitle: 'Rot · Augengefahr (≤ 8° oder partielle/ringförmige Finsternis)',
  docRedBody:
    'Die Sonne trifft die zentrale Makula oder das Sehfeld von Fernglas/Teleobjektiv. Niemals ohne zertifizierten ISO-12312-2-Frontfilter beobachten. Bei 100 % Totalität den Schutz vor dem ersten Lichtstrahl wieder aufsetzen.',
  docOrangeTitle: 'Orange · Vorsicht (8°–20°, bis 25° bei klarem Himmel)',
  docOrangeBody:
    'Starke Sonnenblendung und hohes Risiko beim Absuchen mit Fernglas oder Kamera. Bei klarer Luft und hoher Sonne erweitert sich die Warnung auf 25°. Warte bis nach Sonnenuntergang.',
  docCloudsTitle: 'Wolken und Nebel schützen die Netzhaut NICHT',
  docCloudsBody:
    'Die Netzhaut hat keine Schmerzrezeptoren. Plötzliche Wolkenlücken sowie IR-/UV-Strahlung durch Dunst bleiben gefährlich – Warnungen werden daher nie wetterbedingt ausgeblendet.',
  docLegalNote:
    'Astronomische Orientierungshinweise. Die sichere Beobachtung mit zertifiziertem Augenschutz liegt stets in der Verantwortung des Nutzers.',
  docCloseBtn: 'Verstanden',
  toastSimpleOn: 'Einfache Ansicht aktiv',
  toastSimpleOff: 'Vollansicht aktiv',
  toastTourOpened: 'Interaktive Kurzanleitung',
  toastRefreshing: 'Wetter & Daten aktualisieren…',
  toastRedVisionOn: 'OLED-Rotmodus aktiviert',
  toastRedVisionOff: 'OLED-Rotmodus deaktiviert',
  supportTitle: 'Support & Feedback',
  supportDesc: 'Fehler entdeckt oder eine Idee? Schreib uns direkt – wir helfen schnell weiter.',
  supportEmailBtn: 'Entwickler schreiben',
  supportEmailSubject: 'MoonWalker v1.2.10 · Support / Feedback',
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
  safetySolarBullet:
    '☀️ Øyesikkerhet mot solen: Se aldri mot Månen når solen er nær over horisonten (oransje/rød kurve) eller under solformørkelser uten ISO 12312-2-filter. Skyer og tåke beskytter ikke netthinnen.',
  safetyReadDocsHint:
    '📘 Før første tur anbefaler vi å lese alle veiledningene i Innstillinger: Nybegynnerguide for natturer, Rute-/tilkoblingshjelp og Øyesikkerhet mot solen.',
  docRowTitle: 'Øyesikkerhet og soladvarsler',
  docRowDesc: 'Hva oransje og røde advarsler betyr i Simulatoren og månevisningen.',
  docModalTitle: 'Øyesikkerhet mot solen',
  docIntro:
    'Månevisningen rammer inn et lite utsnitt av himmelen: når solen er over horisonten nær Månen, kan den ligge utenfor rammen men midt i synsfeltet eller i en kikkert.',
  docRedTitle: 'Rød · Øyefare (≤ 8° eller delvis/ringformet formørkelse)',
  docRedBody:
    'Solen faller inn i makulaområdet eller synsfeltet til kikkert/teleobjektiv. Ikke se mot Månen eller bruk optikk uten sertifisert ISO 12312-2 frontfilter. Ved 100 % totalitet må filter på igjen før solen titter frem.',
  docOrangeTitle: 'Oransje · Forsiktig (8°–20°, opptil 25° i klarvær)',
  docOrangeBody:
    'Sterk solblending og høy risiko ved søk med kikkert eller kamera. Ved klar luft og høy sol utvides grensen til 25°. Vent til etter solnedgang for trygg observasjon.',
  docCloudsTitle: 'Skyer og tåke beskytter IKKE netthinnen',
  docCloudsBody:
    'Netthinnen har ingen smertereseptorer. Plutselige åpninger i skydekket samt IR/UV-stråling gjennom dis kan skade øyet, så advarsler skjules aldri ved overskyet vær.',
  docLegalNote:
    'Veiledende astronomiske varsler. Sikker observasjon med godkjent øyebeskyttelse er alltid brukerens eget ansvar.',
  docCloseBtn: 'Forstått',
  toastSimpleOn: 'Enkel visning aktivert',
  toastSimpleOff: 'Full visning aktivert',
  toastTourOpened: 'Rask interaktiv guide',
  toastRefreshing: 'Oppdaterer vær og data…',
  toastRedVisionOn: 'OLED Rød-modus aktivert',
  toastRedVisionOff: 'OLED Rød-modus deaktivert',
  supportTitle: 'Støtte og tilbakemelding',
  supportDesc: 'Funnet en feil eller har en idé? Skriv direkte til oss for rask hjelp.',
  supportEmailBtn: 'Skriv til utvikleren',
  supportEmailSubject: 'MoonWalker v1.2.10 · Støtte / tilbakemelding',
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
  safetySolarBullet:
    '☀️ 太阳护眼安全：当太阳位于地平线上方且接近月球（模拟器橙/红曲线）或发生日食时，切勿在无 ISO 12312-2 认证太阳滤镜下直视或使用望远镜。云雾并不能保护视网膜。',
  safetyReadDocsHint:
    '📘 首次出行前，建议先在「设置」中阅读全部说明文档：夜间徒步入门指南、路线与连接帮助以及太阳护眼安全说明。',
  docRowTitle: '太阳护眼安全与提示说明',
  docRowDesc: '了解模拟器与月球预览中橙色与红色警告的含义。',
  docModalTitle: '太阳护眼安全',
  docIntro:
    '月球预览框只涵盖很小的天区：当太阳位于地平线上方且靠近月球时，太阳虽在预览框外，但仍可能落入您的视野或双筒望远镜视场中。',
  docRedTitle: '红色 · 护眼警告（≤ 8° 或偏食/环食）',
  docRedBody:
    '太阳已进入黄斑中心视野或望远镜/长焦视场。请勿直视月球方向或使用无前端 ISO 12312-2 滤镜的光学设备。日全食（100%）复圆前务必重新戴回护眼滤镜。',
  docOrangeTitle: '橙色 · 注意眩光（8°–20°，晴空高阳扩至 25°）',
  docOrangeBody:
    '周边太阳眩光强烈，用望远镜或相机扫视天空风险极高。空气通透且太阳较高时预警范围扩至 25°。建议待日落后安全观月。',
  docCloudsTitle: '云层和大雾无法保护视网膜',
  docCloudsBody:
    '视网膜没有痛觉神经，会遭受无痛光化学灼伤。瞬间云隙及穿透薄云/雾气的红外与紫外辐射依然危险，因此预警绝不会因阴天或大雾隐藏。',
  docLegalNote:
    '以上为天文参考提示，白昼观天或观看日食时采取合规护眼措施始终由用户自行负责。',
  docCloseBtn: '知道了',
  toastSimpleOn: '已开启简洁视图',
  toastSimpleOff: '已开启完整视图',
  toastTourOpened: '互动快速引导',
  toastRefreshing: '正在更新天气与数据…',
  toastRedVisionOn: '已开启 OLED 红光模式',
  toastRedVisionOff: '已关闭 OLED 红光模式',
  supportTitle: '反馈与技术支持',
  supportDesc: '遇到问题或有改进建议？欢迎直接发邮件联系开发者。',
  supportEmailBtn: '联系开发者',
  supportEmailSubject: 'MoonWalker v1.2.10 · 反馈与支持',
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
  safetySolarBullet:
    '☀️ 太陽に対する目の安全：太陽が地平線上で月に近い時間帯（シミュレーターの橙/赤ライン）や日食中は、ISO 12312-2 認証フィルターなしで絶対に直視・双眼鏡観察しないでください。雲や霧は網膜を守りません。',
  safetyReadDocsHint:
    '📘 初めてのお出かけ前に、「設定」内の各種ガイド（夜間ハイク入門ガイド・ルート連携ヘルプ・太陽に対する目の安全）をご確認ください。',
  docRowTitle: '太陽に対する目の安全と警告ガイド',
  docRowDesc: 'シミュレーターと月プレビューに表示される橙・赤警告の意味。',
  docModalTitle: '太陽に対する目の安全',
  docIntro:
    '月のプレビュー枠は狭い空しか映しません。太陽が地平線上で月に近い場合、枠外にあっても実際の視野や双眼鏡の視界に入り込むことがあります。',
  docRedTitle: '赤 · 目の危険（8°以下、または部分・金環日食）',
  docRedBody:
    '太陽が黄斑部付近や双眼鏡・望遠レンズの視界に入ります。ISO 12312-2 認証の前面太陽フィルターなしで直視や光学機器の使用をしないでください。皆既（100%）終了前にも必ず再着用してください。',
  docOrangeTitle: '橙 · 注意（8°–20°、晴天・高太陽時は最大25°）',
  docOrangeBody:
    '強い太陽眩光があり、双眼鏡やカメラで空を探すのは危険です。空気が澄み太陽が高い時は25°まで拡大されます。日没後に安全に観察してください。',
  docCloudsTitle: '雲や霧は網膜を守りません',
  docCloudsBody:
    '網膜には痛覚がなく、痛みを感じないまま光化学障害が起きます。一瞬の晴れ間や雲・霧を通過する赤外線・紫外線でも危険なため、天候予報で警告を非表示にすることはありません。',
  docLegalNote:
    '天文学的な目安警告です。昼間の空や日食を適切な認証保護具で安全に観察する責任は常に利用者にあります。',
  docCloseBtn: '了解しました',
  toastSimpleOn: 'シンプル表示をオンにしました',
  toastSimpleOff: '標準表示に切り替えました',
  toastTourOpened: 'クイックガイド',
  toastRefreshing: '天気とデータを更新中…',
  toastRedVisionOn: 'OLED赤色モードをオンにしました',
  toastRedVisionOff: 'OLED赤色モードをオフにしました',
  supportTitle: 'サポート・ご意見',
  supportDesc: '不具合やご要望がありましたら、開発者へ直接メールでご連絡ください。',
  supportEmailBtn: '開発者にメールする',
  supportEmailSubject: 'MoonWalker v1.2.10 · サポート・ご意見',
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
