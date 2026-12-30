/**
 * Motor Autónomo de Condiciones Textuales (NLG determinista 100% local, sin IA).
 *
 * Traduce el estado exacto de un intervalo de 15 minutos (`HourlyMoonEvaluation`)
 * en un resumen natural de 2 frases + etiquetas prácticas de equipo en ES / EN / FR / DE.
 * Latencia < 0.05 ms (apto para actualizarse a 60fps al arrastrar el Time Scrubber).
 */

import { getActiveLanguage } from '@/core/i18n/activeLanguage';
import { getV12Strings } from '@/core/i18n/v12Strings';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getRiskGaugeStrings } from '@/core/i18n/riskGaugeStrings';
import type { AppLanguage } from '@/core/i18n/translations';
import type { SurfaceSlipHint } from '@/core/utils/activityRiskMatrix';
import {
  calculateFeelsLikeC,
  formatTemperature,
  formatWindWithDirection,
} from '@/core/utils/formatters';
import {
  getEffectivePrecipitationType,
  getPrecipitationIntensityTier,
} from '@/core/utils/precipitationPhysics';
import { azimuthToCardinal, formatLocalTime } from '@/core/utils/timeUtils';
import type { HourlyMoonEvaluation, UserSettings } from '@/domain/models';

export type NarrativeTone = 'good' | 'caution' | 'alert' | 'neutral';

export interface MomentNarrative {
  /** Cabecera corta con hora (ej. "Condiciones a las 04:15") */
  readonly sectionTitle: string;
  /** Etiqueta de estado rápido (ej. "Cielo despejado · Ideal", "Lluvia activa · Precaución") */
  readonly badge: string;
  /** Resumen natural de 2 frases cortas adaptado a luz, cielo, lluvia, viento y frío */
  readonly summary: string;
  /** Hasta 3 chips de equipo / seguridad práctica */
  readonly gearChips: readonly string[];
  readonly tone: NarrativeTone;
}

interface NarrativeLocaleStrings {
  sectionAt: (time: string) => string;
  badges: {
    storm: string;
    rain: string;
    snow: string;
    fog: string;
    windAlert: string;
    dayVisible: string;
    dayFaint: string;
    dayNoMoon: string;
    belowHorizon: string;
    excellent: string;
    good: string;
    lowMoon: string;
    cloudy: string;
    dark: string;
  };
  sky: {
    storm: string;
    snow: (mm: string) => string;
    rainActive: (mm: string, clouds: number) => string;
    fog: (visKm: string) => string;
    dayAboveHigh: (cardinal: string, alt: number, clouds: number) => string;
    dayAboveLow: (cardinal: string, clouds: number) => string;
    dayBelow: (clouds: number) => string;
    nightBelow: (clouds: number) => string;
    lowMoon: (cardinal: string, alt: number, clouds: number) => string;
    clearBright: (alt: number, illum: number) => string;
    clearModerate: (illum: number, clouds: number) => string;
    partlyCloudy: (illum: number, clouds: number) => string;
    overcast: (clouds: number) => string;
  };
  comfort: {
    freezing: (temp: string) => string;
    cold: (temp: string) => string;
    cool: (temp: string) => string;
    mild: (temp: string) => string;
    warm: (temp: string) => string;
    windStrong: (wind: string) => string;
    windModerate: (wind: string) => string;
    windBreeze: (wind: string) => string;
    windCalm: string;
    rainRisk: (pop: number) => string;
    snowRisk: (pop: number) => string;
    headlampMinimal: string;
    headlampBackup: string;
    headlampRequired: string;
  };
  chips: {
    headlampOptional: string;
    headlampBackup: string;
    headlampRequired: string;
    rainShell: string;
    avoidStorm: string;
    windbreaker: string;
    avoidRidges: string;
    heavyWarm: string;
    thermalLayer: string;
    denseFog: string;
  };
}

const LOCALE_STRINGS: Record<AppLanguage, NarrativeLocaleStrings> = {
  es: {
    sectionAt: (t) => `Condiciones a las ${t}`,
    badges: {
      storm: 'Tormenta · No salir',
      rain: 'Lluvia activa',
      snow: 'Nieve en ruta',
      fog: 'Niebla densa',
      windAlert: 'Viento fuerte',
      dayVisible: 'Luna visible de día',
      dayFaint: 'Día / Crepúsculo',
      dayNoMoon: 'Día · Sin Luna',
      belowHorizon: 'Luna bajo horizonte',
      excellent: 'Ideal para caminar',
      good: 'Buenas condiciones',
      lowMoon: 'Luna baja',
      cloudy: 'Cielo cubierto',
      dark: 'Noche oscura',
    },
    sky: {
      storm: 'Tormenta prevista en esta franja con visibilidad lunar anulada.',
      snow: (mm) => `Nieve activa (${mm} mm/h) que reduce drásticamente la luz lunar y el contraste del sendero.`,
      rainActive: (mm, c) => `Lluvia activa (${mm} mm/h) y ${c}% de nubes; la luz lunar apenas llega al suelo.`,
      fog: (v) => `Niebla o calima densa (visibilidad ${v} km) que difumina la luz lunar.`,
      dayAboveHigh: (card, alt, c) =>
        `Luz diurna o crepuscular: la Luna es perceptible hacia el ${card} (+${alt}°) con ${c}% de nubes.`,
      dayAboveLow: (card, c) =>
        `Luz solar dominante y ${c}% de nubes; la Luna hacia el ${card} resulta tenue a simple vista.`,
      dayBelow: (c) => `Tramo diurno con ${c}% de nubes y la Luna bajo el horizonte.`,
      nightBelow: (c) =>
        `Noche cerrada sin Luna sobre el horizonte (${c}% de nubes); oscuridad total en el sendero.`,
      lowMoon: (card, alt, c) =>
        `Luna baja (+${alt}°) hacia el ${card} con ${c}% de nubes; montañas o árboles pueden bloquear su luz.`,
      clearBright: (alt, il) =>
        `Cielo despejado con Luna alta (+${alt}°) y ${il}% de iluminación: visibilidad natural muy cómoda.`,
      clearModerate: (il, c) =>
        `Cielo favorable (${c}% nubes) con luz lunar moderada (${il}%) sobre el terreno.`,
      partlyCloudy: (il, c) =>
        `Nubes dispersas (${c}%) alternando claros con ${il}% de iluminación lunar.`,
      overcast: (c) => `Cielo muy cubierto (${c}% nubes) que bloquea casi toda la luz lunar.`,
    },
    comfort: {
      freezing: (t) => `Helada (${t})`,
      cold: (t) => `Frío (${t})`,
      cool: (t) => `Ambiente fresco (${t})`,
      mild: (t) => `Temperatura suave (${t})`,
      warm: (t) => `Ambiente cálido (${t})`,
      windStrong: (w) => `y viento muy fuerte (${w}) — evita crestas expuestas`,
      windModerate: (w) => `y viento molesto (${w}) en zonas abiertas`,
      windBreeze: (w) => `con brisa (${w})`,
      windCalm: 'en calma',
      rainRisk: (p) => `Riesgo de lluvia (${p}%).`,
      snowRisk: (p) => `Riesgo de nieve (${p}%) por temperatura bajo cero.`,
      headlampMinimal: 'Muy alta claridad natural en pista abierta; lleva frontal de reserva.',
      headlampBackup: 'Lleva frontal de apoyo para bosque o tramos técnicos.',
      headlampRequired: 'Imprescindible linterna frontal potente.',
    },
    chips: {
      headlampOptional: 'Frontal opcional',
      headlampBackup: 'Frontal de apoyo',
      headlampRequired: 'Frontal imprescindible',
      rainShell: 'Impermeable',
      avoidStorm: 'Evitar salida',
      windbreaker: 'Cortavientos',
      avoidRidges: 'Evitar crestas',
      heavyWarm: 'Abrigo + guantes',
      thermalLayer: 'Capa térmica',
      denseFog: 'Visibilidad baja',
    },
  },

  ca: {
    sectionAt: (t) => `Condicions a les ${t}`,
    badges: {
      storm: 'Tempesta · No sortir',
      rain: 'Pluja activa',
      snow: 'Neu en ruta',
      fog: 'Boira densa',
      windAlert: 'Vent fort',
      dayVisible: 'Lluna visible de dia',
      dayFaint: 'Dia / Crepuscle',
      dayNoMoon: 'Dia · Sense Lluna',
      belowHorizon: 'Lluna sota horitzó',
      excellent: 'Ideal per caminar',
      good: 'Bones condicions',
      lowMoon: 'Lluna baixa',
      cloudy: 'Cel cobert',
      dark: 'Nit fosca',
    },
    sky: {
      storm: 'Tempesta prevista en aquesta franja amb visibilitat lunar anul·lada.',
      snow: (mm) => `Neu activa (${mm} mm/h) que redueix dràsticament la llum lunar i el contrast del camí.`,
      rainActive: (mm, c) => `Pluja activa (${mm} mm/h) i ${c}% de núvols; la llum lunar amb prou feines arriba a terra.`,
      fog: (v) => `Boira o calitja densa (visibilitat ${v} km) que difumina la llum lunar.`,
      dayAboveHigh: (card, alt, c) =>
        `Llum diürna o crepuscular: la Lluna és perceptible cap al ${card} (+${alt}°) amb ${c}% de núvols.`,
      dayAboveLow: (card, c) =>
        `Llum solar dominant i ${c}% de núvols; la Lluna cap al ${card} es veu tènue a ull nu.`,
      dayBelow: (c) => `Tram diürn amb ${c}% de núvols i la Lluna sota l’horitzó.`,
      nightBelow: (c) =>
        `Nit tancada sense Lluna sobre l’horitzó (${c}% de núvols); foscor total al sender.`,
      lowMoon: (card, alt, c) =>
        `Lluna baixa (+${alt}°) cap al ${card} amb ${c}% de núvols; muntanyes o arbres poden blocar la seva llum.`,
      clearBright: (alt, il) =>
        `Cel clar amb Lluna alta (+${alt}°) i ${il}% d’il·luminació: visibilitat natural molt còmoda.`,
      clearModerate: (il, c) =>
        `Cel favorable (${c}% núvols) amb llum lunar moderada (${il}%) sobre el terreny.`,
      partlyCloudy: (il, c) =>
        `Núvols dispersos (${c}%) alternant clarianes amb ${il}% d’il·luminació lunar.`,
      overcast: (c) => `Cel molt cobert (${c}% núvols) que bloca gairebé tota la llum lunar.`,
    },
    comfort: {
      freezing: (t) => `Glaçada (${t})`,
      cold: (t) => `Fred (${t})`,
      cool: (t) => `Ambient fresc (${t})`,
      mild: (t) => `Temperatura suau (${t})`,
      warm: (t) => `Ambient càlid (${t})`,
      windStrong: (w) => `i vent molt fort (${w}) — evita carenes exposades`,
      windModerate: (w) => `i vent molest (${w}) en zones obertes`,
      windBreeze: (w) => `amb brisa (${w})`,
      windCalm: 'en calma',
      rainRisk: (p) => `Risc de pluja (${p}%).`,
      snowRisk: (p) => `Risc de neu (${p}%) per temperatura sota zero.`,
      headlampMinimal: 'Caminada viable en pista oberta gairebé sense frontal.',
      headlampBackup: 'Porta frontal de suport per a boscos o trams tècnics.',
      headlampRequired: 'Imprescindible llanterna frontal potent.',
    },
    chips: {
      headlampOptional: 'Frontal opcional',
      headlampBackup: 'Frontal de suport',
      headlampRequired: 'Frontal imprescindible',
      rainShell: 'Impermeable',
      avoidStorm: 'Evitar sortida',
      windbreaker: 'Paravent',
      avoidRidges: 'Evitar carenes',
      heavyWarm: 'Abric + guants',
      thermalLayer: 'Capa tèrmica',
      denseFog: 'Visibilitat baixa',
    },
  },

  en: {
    sectionAt: (t) => `Conditions at ${t}`,
    badges: {
      storm: 'Storm · Unsafe',
      rain: 'Active rain',
      snow: 'Snowfall',
      fog: 'Dense fog',
      windAlert: 'Strong wind',
      dayVisible: 'Daytime Moon visible',
      dayFaint: 'Daylight / Twilight',
      dayNoMoon: 'Daylight · No Moon',
      belowHorizon: 'Moon below horizon',
      excellent: 'Ideal for hiking',
      good: 'Good conditions',
      lowMoon: 'Low Moon',
      cloudy: 'Overcast sky',
      dark: 'Dark night',
    },
    sky: {
      storm: 'Thunderstorm expected in this slot with no usable moonlight.',
      snow: (mm) => `Active snowfall (${mm} mm/h) sharply reducing moonlight and trail contrast.`,
      rainActive: (mm, c) => `Active rain (${mm} mm/h) with ${c}% clouds; moonlight barely reaches the trail.`,
      fog: (v) => `Dense fog or haze (${v} km visibility) diffusing lunar light.`,
      dayAboveHigh: (card, alt, c) =>
        `Daylight or twilight: the Moon is noticeable toward ${card} (+${alt}°) with ${c}% clouds.`,
      dayAboveLow: (card, c) =>
        `Bright solar sky with ${c}% clouds; the Moon toward ${card} looks faint to the naked eye.`,
      dayBelow: (c) => `Daytime slot with ${c}% clouds and the Moon below the horizon.`,
      nightBelow: (c) => `True darkness with the Moon below the horizon (${c}% clouds).`,
      lowMoon: (card, alt, c) =>
        `Low Moon (+${alt}°) toward ${card} with ${c}% clouds; ridges or trees may block its light.`,
      clearBright: (alt, il) =>
        `Clear sky with a high Moon (+${alt}°) at ${il}% illumination: effortless natural visibility.`,
      clearModerate: (il, c) => `Favorable sky (${c}% clouds) with moderate moonlight (${il}%).`,
      partlyCloudy: (il, c) => `Scattered clouds (${c}%) passing over ${il}% lunar illumination.`,
      overcast: (c) => `Heavy cloud cover (${c}%) blocking almost all natural moonlight.`,
    },
    comfort: {
      freezing: (t) => `Freezing (${t})`,
      cold: (t) => `Cold (${t})`,
      cool: (t) => `Cool air (${t})`,
      mild: (t) => `Mild (${t})`,
      warm: (t) => `Warm (${t})`,
      windStrong: (w) => `with strong winds (${w}) — avoid exposed ridges`,
      windModerate: (w) => `with gusty wind (${w}) on open terrain`,
      windBreeze: (w) => `with a light breeze (${w})`,
      windCalm: 'and calm wind',
      rainRisk: (p) => `Rain risk (${p}%).`,
      snowRisk: (p) => `Snow risk (${p}%) under sub-zero temperatures.`,
      headlampMinimal: 'Open trails walkable with minimal headlamp use.',
      headlampBackup: 'Bring a backup headlamp for woods or rocky terrain.',
      headlampRequired: 'Strong headlamp required.',
    },
    chips: {
      headlampOptional: 'Headlamp optional',
      headlampBackup: 'Backup headlamp',
      headlampRequired: 'Headlamp required',
      rainShell: 'Rain shell',
      avoidStorm: 'Skip hike',
      windbreaker: 'Windbreaker',
      avoidRidges: 'Avoid ridges',
      heavyWarm: 'Warm coat + gloves',
      thermalLayer: 'Thermal layer',
      denseFog: 'Low visibility',
    },
  },

  fr: {
    sectionAt: (t) => `Conditions à ${t}`,
    badges: {
      storm: 'Orage · Risqué',
      rain: 'Pluie active',
      snow: 'Neige',
      fog: 'Brouillard dense',
      windAlert: 'Vent fort',
      dayVisible: 'Lune visible le jour',
      dayFaint: 'Jour / Crépuscule',
      dayNoMoon: 'Jour · Sans Lune',
      belowHorizon: 'Lune sous l’horizon',
      excellent: 'Idéal pour marcher',
      good: 'Bonnes conditions',
      lowMoon: 'Lune basse',
      cloudy: 'Ciel couvert',
      dark: 'Nuit noire',
    },
    sky: {
      storm: 'Orage prévu sur ce créneau, clair de lune annulé.',
      snow: (mm) => `Chutes de neige (${mm} mm/h) réduisant fortement la visibilité sur le sentier.`,
      rainActive: (mm, c) => `Pluie active (${mm} mm/h) et ${c}% de nuages ; la lumière lunaire est bloquée.`,
      fog: (v) => `Brouillard dense (visibilité ${v} km) diffusant le clair de lune.`,
      dayAboveHigh: (card, alt, c) =>
        `Lumière du jour ou crépuscule : Lune repérable vers ${card} (+${alt}°) avec ${c}% de nuages.`,
      dayAboveLow: (card, c) =>
        `Ciel lumineux (${c}% nuages) ; la Lune vers ${card} reste discrète à l’œil nu.`,
      dayBelow: (c) => `Créneau diurne (${c}% nuages) avec la Lune sous l’horizon.`,
      nightBelow: (c) => `Nuit noire sans Lune au-dessus de l’horizon (${c}% nuages).`,
      lowMoon: (card, alt, c) =>
        `Lune basse (+${alt}°) vers ${card} avec ${c}% de nuages ; le relief peut la masquer.`,
      clearBright: (alt, il) =>
        `Ciel dégagé avec Lune haute (+${alt}°) et ${il}% de lumière : marche très confortable.`,
      clearModerate: (il, c) => `Ciel favorable (${c}% nuages) avec lumière lunaire modérée (${il}%).`,
      partlyCloudy: (il, c) => `Nuages épars (${c}%) et ${il}% d’éclairage lunaire.`,
      overcast: (c) => `Ciel très couvert (${c}% nuages) bloquant presque toute la lumière lunaire.`,
    },
    comfort: {
      freezing: (t) => `Gel (${t})`,
      cold: (t) => `Froid (${t})`,
      cool: (t) => `Air frais (${t})`,
      mild: (t) => `Température douce (${t})`,
      warm: (t) => `Temps chaud (${t})`,
      windStrong: (w) => `et vent très fort (${w}) — évitez les crêtes`,
      windModerate: (w) => `et vent soutenu (${w})`,
      windBreeze: (w) => `avec brise (${w})`,
      windCalm: 'et vent calme',
      rainRisk: (p) => `Risque de pluie (${p}%).`,
      snowRisk: (p) => `Risque de neige (${p}%) par température négative.`,
      headlampMinimal: 'Très bonne clarté naturelle sur piste ouverte ; gardez une frontale de secours.',
      headlampBackup: 'Emportez une frontale d’appoint pour les bois.',
      headlampRequired: 'Lampe frontale puissante indispensable.',
    },
    chips: {
      headlampOptional: 'Frontale optionnelle',
      headlampBackup: 'Frontale d’appoint',
      headlampRequired: 'Frontale requise',
      rainShell: 'Imperméable',
      avoidStorm: 'Éviter la sortie',
      windbreaker: 'Coupe-vent',
      avoidRidges: 'Éviter crêtes',
      heavyWarm: 'Doudoune + gants',
      thermalLayer: 'Couche chaude',
      denseFog: 'Visibilité réduite',
    },
  },

  de: {
    sectionAt: (t) => `Bedingungen um ${t}`,
    badges: {
      storm: 'Gewitter · Warnung',
      rain: 'Aktiver Regen',
      snow: 'Schneefall',
      fog: 'Dichter Nebel',
      windAlert: 'Starker Wind',
      dayVisible: 'Mond tagsüber sichtbar',
      dayFaint: 'Tag / Dämmerung',
      dayNoMoon: 'Tag · Kein Mond',
      belowHorizon: 'Mond unter Horizont',
      excellent: 'Ideal zum Wandern',
      good: 'Gute Bedingungen',
      lowMoon: 'Tiefer Mond',
      cloudy: 'Bedeckter Himmel',
      dark: 'Dunkle Nacht',
    },
    sky: {
      storm: 'Gewitter in diesem Zeitfenster — kein nutzbares Mondlicht.',
      snow: (mm) => `Schneefall (${mm} mm/h) mindert Mondlicht und Wegkontrast deutlich.`,
      rainActive: (mm, c) => `Regen (${mm} mm/h) bei ${c}% Wolken; das Mondlicht wird stark gedämpft.`,
      fog: (v) => `Dichter Nebel (Sichtweite ${v} km) streut das Mondlicht.`,
      dayAboveHigh: (card, alt, c) =>
        `Tageslicht/Dämmerung: Der Mond ist Richtung ${card} (+${alt}°) bei ${c}% Wolken sichtbar.`,
      dayAboveLow: (card, c) =>
        `Heller Himmel (${c}% Wolken); der Mond Richtung ${card} wirkt mit bloßem Auge schwach.`,
      dayBelow: (c) => `Tageszeit mit ${c}% Wolken und Mond unter dem Horizont.`,
      nightBelow: (c) => `Dunkle Nacht ohne Mond über dem Horizont (${c}% Wolken).`,
      lowMoon: (card, alt, c) =>
        `Tiefer Mond (+${alt}°) Richtung ${card} bei ${c}% Wolken; Berge oder Wald können Schatten werfen.`,
      clearBright: (alt, il) =>
        `Klarer Himmel mit hohem Mond (+${alt}°) und ${il}% Helligkeit: sehr gute Natursicht.`,
      clearModerate: (il, c) => `Günstiger Himmel (${c}% Wolken) mit moderatem Mondlicht (${il}%).`,
      partlyCloudy: (il, c) => `Lockere Wolken (${c}%) bei ${il}% Mondbeleuchtung.`,
      overcast: (c) => `Stark bewölkt (${c}% Wolken) — kaum natürliches Mondlicht.`,
    },
    comfort: {
      freezing: (t) => `Frost (${t})`,
      cold: (t) => `Kalt (${t})`,
      cool: (t) => `Kühl (${t})`,
      mild: (t) => `Mild (${t})`,
      warm: (t) => `Warm (${t})`,
      windStrong: (w) => `und sehr starker Wind (${w}) — exponierte Grate meiden`,
      windModerate: (w) => `und böiger Wind (${w})`,
      windBreeze: (w) => `mit leichter Brise (${w})`,
      windCalm: 'und windstill',
      rainRisk: (p) => `Regenrisiko (${p}%).`,
      snowRisk: (p) => `Schneerisiko (${p}%) bei Minusgraden.`,
      headlampMinimal: 'Sehr hohe natürliche Helligkeit auf offenen Wegen; Reservelampe stets mitführen.',
      headlampBackup: 'Ersatz-Stirnlampe für Waldabschnitte mitnehmen.',
      headlampRequired: 'Starke Stirnlampe zwingend erforderlich.',
    },
    chips: {
      headlampOptional: 'Stirnlampe optional',
      headlampBackup: 'Ersatz-Stirnlampe',
      headlampRequired: 'Stirnlampe nötig',
      rainShell: 'Regenschutz',
      avoidStorm: 'Tour verschieben',
      windbreaker: 'Windjacke',
      avoidRidges: 'Grate meiden',
      heavyWarm: 'Warme Jacke + Handschuhe',
      thermalLayer: 'Wärmeschicht',
      denseFog: 'Geringe Sicht',
    },
  },

  no: {
    sectionAt: (t) => `Forhold kl. ${t}`,
    badges: {
      storm: 'Uvær · Ikke gå ut',
      rain: 'Aktivt regn',
      snow: 'Snøvær',
      fog: 'Tett tåke',
      windAlert: 'Sterk vind',
      dayVisible: 'Måne synlig om dagen',
      dayFaint: 'Dag / Skumring',
      dayNoMoon: 'Dag · Ingen måne',
      belowHorizon: 'Måne under horisont',
      excellent: 'Ideelt for tur',
      good: 'Gode forhold',
      lowMoon: 'Lav måne',
      cloudy: 'Overskyet',
      dark: 'Mørk natt',
    },
    sky: {
      storm: 'Tordenvær varslet i dette tidsrommet — intet nyttig månelys.',
      snow: (mm) => `Aktivt snøfall (${mm} mm/t) som reduserer månelys og sikt betydelig.`,
      rainActive: (mm, c) => `Aktivt regn (${mm} mm/t) og ${c}% skyer; månelyset når knapt bakken.`,
      fog: (v) => `Tett tåke (sikt ${v} km) som demper månelyset.`,
      dayAboveHigh: (card, alt, c) =>
        `Dagslys/skumring: Månen er synlig mot ${card} (+${alt}°) ved ${c}% skyer.`,
      dayAboveLow: (card, c) =>
        `Lyst himmellys (${c}% skyer); Månen mot ${card} er svak med det blotte øye.`,
      dayBelow: (c) => `Dagtid med ${c}% skyer og Månen under horisonten.`,
      nightBelow: (c) => `Mørk natt uten Måne over horisonten (${c}% skyer).`,
      lowMoon: (card, alt, c) =>
        `Lav måne (+${alt}°) mot ${card} med ${c}% skyer; fjell eller trær kan skygge.`,
      clearBright: (alt, il) =>
        `Klar himmel med høy måne (+${alt}°) og ${il}% lys: svært behagelig naturlig sikt.`,
      clearModerate: (il, c) => `Gunstig himmel (${c}% skyer) med moderat månelys (${il}%).`,
      partlyCloudy: (il, c) => `Spredte skyer (${c}%) med ${il}% månebelysning.`,
      overcast: (c) => `Tett skydekke (${c}% skyer) som blokkerer nesten alt månelys.`,
    },
    comfort: {
      freezing: (t) => `Frost (${t})`,
      cold: (t) => `Kaldt (${t})`,
      cool: (t) => `Kjølig (${t})`,
      mild: (t) => `Mildt (${t})`,
      warm: (t) => `Varmt (${t})`,
      windStrong: (w) => `og svært sterk vind (${w}) — unngå utsatte rygger`,
      windModerate: (w) => `og merkbar vind (${w}) i åpent terreng`,
      windBreeze: (w) => `med lett bris (${w})`,
      windCalm: 'og vindstille',
      rainRisk: (p) => `Regnfare (${p}%).`,
      snowRisk: (p) => `Snøfare (${p}%) i minusgrader.`,
      headlampMinimal: 'Åpne stier kan gås nesten uten hodelykt.',
      headlampBackup: 'Ta med reservehodelykt for skog og ujevnt terreng.',
      headlampRequired: 'Kraftig hodelykt er nødvendig.',
    },
    chips: {
      headlampOptional: 'Hodelykt valgfri',
      headlampBackup: 'Reservehodelykt',
      headlampRequired: 'Hodelykt påkrevd',
      rainShell: 'Regntøy',
      avoidStorm: 'Utsett turen',
      windbreaker: 'Vindjakke',
      avoidRidges: 'Unngå rygger',
      heavyWarm: 'Varm jakke + votter',
      thermalLayer: 'Ull / mellomlag',
      denseFog: 'Lav sikt',
    },
  },

  zh: {
    sectionAt: (t) => `${t} 实时路况与天况`,
    badges: {
      storm: '雷暴 · 切勿出行',
      rain: '正在降雨',
      snow: '降雪路段',
      fog: '浓雾低能见度',
      windAlert: '大风预警',
      dayVisible: '白昼可见月亮',
      dayFaint: '白天 / 暮光',
      dayNoMoon: '白天 · 无月',
      belowHorizon: '月亮在地平线以下',
      excellent: '极佳夜行条件',
      good: '条件良好',
      lowMoon: '月亮偏低',
      cloudy: '阴天多云',
      dark: '暗夜模式',
    },
    sky: {
      storm: '此时段预计有雷暴，月光能见度完全丧失。',
      snow: (mm) => `正在降雪（${mm} mm/h），显著降低月光亮度与山路对比度。`,
      rainActive: (mm, c) => `正在降雨（${mm} mm/h）且云量 ${c}%，月光几乎无法照到地面。`,
      fog: (v) => `浓雾或重霾（能见度 ${v} km），月光严重散射。`,
      dayAboveHigh: (card, alt, c) =>
        `白天或暮光时段：${card}方向（+${alt}°）可辨认月亮，云量 ${c}%。`,
      dayAboveLow: (card, c) => `日光较强且云量 ${c}%，${card}方向的月亮肉眼较淡。`,
      dayBelow: (c) => `白天时段，云量 ${c}%，月亮位于地平线以下。`,
      nightBelow: (c) => `全黑夜晚，月亮位于地平线以下（云量 ${c}%）。`,
      lowMoon: (card, alt, c) =>
        `${card}方向月亮较低（+${alt}°），云量 ${c}%，山脊或树林可能遮挡月光。`,
      clearBright: (alt, il) =>
        `晴朗夜空配高悬明月（+${alt}°、亮度 ${il}%），自然照明极为舒适。`,
      clearModerate: (il, c) => `天空条件良好（云量 ${c}%），地面月光亮度中等（${il}%）。`,
      partlyCloudy: (il, c) => `零星云层（${c}%）间歇遮挡 ${il}% 的月光。`,
      overcast: (c) => `厚重阴云（${c}%）几乎完全遮蔽月光。`,
    },
    comfort: {
      freezing: (t) => `冰冻（${t}）`,
      cold: (t) => `寒冷（${t}）`,
      cool: (t) => `凉爽（${t}）`,
      mild: (t) => `舒适（${t}）`,
      warm: (t) => `温暖（${t}）`,
      windStrong: (w) => `伴随强风（${w}）——请避开暴露山脊`,
      windModerate: (w) => `伴随阵风（${w}）`,
      windBreeze: (w) => `伴有微风（${w}）`,
      windCalm: '微风平静',
      rainRisk: (p) => `降雨概率 ${p}%。`,
      snowRisk: (p) => `零下气温，降雪概率 ${p}%。`,
      headlampMinimal: '开阔步道几乎无需头灯即可通行。',
      headlampBackup: '林区或碎石路段请携带备用头灯。',
      headlampRequired: '必须佩戴强光头灯。',
    },
    chips: {
      headlampOptional: '头灯可选',
      headlampBackup: '备用头灯',
      headlampRequired: '必须头灯',
      rainShell: '冲锋衣/雨衣',
      avoidStorm: '建议取消',
      windbreaker: '防风外套',
      avoidRidges: '避开山脊',
      heavyWarm: '保暖服+手套',
      thermalLayer: '保暖中层',
      denseFog: '能见度低',
    },
  },

  ja: {
    sectionAt: (t) => `${t} のコンディション`,
    badges: {
      storm: '雷雨 · 行動中止',
      rain: '降雨中',
      snow: '降雪中',
      fog: '濃霧注意',
      windAlert: '強風注意',
      dayVisible: '昼の月が見える',
      dayFaint: '日中 / 薄明',
      dayNoMoon: '日中 · 月なし',
      belowHorizon: '月は地平線下',
      excellent: '最高の歩行条件',
      good: '良好な条件',
      lowMoon: '月が低い',
      cloudy: '曇り空',
      dark: '暗い夜',
    },
    sky: {
      storm: '雷雨が予想されており、月明かりは期待できません。',
      snow: (mm) => `降雪中（${mm} mm/h）のため月明かりと足元の視認性が大きく低下します。`,
      rainActive: (mm, c) => `降雨中（${mm} mm/h）・雲量${c}%のため、月明かりはほとんど届きません。`,
      fog: (v) => `濃霧または霞（視程 ${v} km）で月明かりが拡散しています。`,
      dayAboveHigh: (card, alt, c) =>
        `日中または薄明：${card}の方角（+${alt}°）に月を確認可能（雲量${c}%）。`,
      dayAboveLow: (card, c) => `明るい空と雲量${c}%のため、${card}の月は肉眼では淡めです。`,
      dayBelow: (c) => `日中（雲量${c}%）で、月は地平線の下です。`,
      nightBelow: (c) => `月が地平線の下にある暗い夜です（雲量${c}%）。`,
      lowMoon: (card, alt, c) =>
        `${card}の低い位置（+${alt}°・雲量${c}%）にあり、尾根や木立で遮られる場合があります。`,
      clearBright: (alt, il) =>
        `澄んだ夜空に高い月（+${alt}°・明度${il}%）。自然な明るさで快適に歩けます。`,
      clearModerate: (il, c) => `好天（雲量${c}%）で、ほどよい月明かり（${il}%）があります。`,
      partlyCloudy: (il, c) => `雲（${c}%）の合間から${il}%の月明かりが差します。`,
      overcast: (c) => `厚い雲（${c}%）が月明かりの大半を遮っています。`,
    },
    comfort: {
      freezing: (t) => `氷点下（${t}）`,
      cold: (t) => `寒い（${t}）`,
      cool: (t) => `肌寒い（${t}）`,
      mild: (t) => `穏やか（${t}）`,
      warm: (t) => `暖かい（${t}）`,
      windStrong: (w) => `で非常に強い風（${w}）— 稜線は避けてください`,
      windModerate: (w) => `でやや強い風（${w}）`,
      windBreeze: (w) => `でそよ風（${w}）`,
      windCalm: 'で穏やか',
      rainRisk: (p) => `降水確率 ${p}%。`,
      snowRisk: (p) => `氷点下のため降雪確率 ${p}%。`,
      headlampMinimal: '開けた道ならヘッドライト最小限で歩行可能です。',
      headlampBackup: '樹林帯や段差用に予備ヘッドライトを持参しましょう。',
      headlampRequired: '明るいヘッドライトが必須です。',
    },
    chips: {
      headlampOptional: 'ライト任意',
      headlampBackup: '予備ライト',
      headlampRequired: 'ライト必須',
      rainShell: 'レインウェア',
      avoidStorm: '中止推奨',
      windbreaker: '防風シェル',
      avoidRidges: '稜線回避',
      heavyWarm: '防寒着＋手袋',
      thermalLayer: '保温レイヤー',
      denseFog: '視界不良',
    },
  },
};

interface PrecipExtLocaleStrings {
  readonly badgeSleet: string;
  readonly badgeSleetLight: string;
  readonly badgeSnowLight: string;
  readonly badgeFreezingRain: string;
  readonly badgeRainLight: string;
  readonly skySleetActive: (mm: string, clouds: number) => string;
  readonly skySleetLight: (mm: string, clouds: number) => string;
  readonly skySnowLight: (mm: string, clouds: number) => string;
  readonly skyFreezingRain: (mm: string) => string;
  readonly skyRainLight: (mm: string, clouds: number) => string;
  readonly sleetRisk: (pop: number) => string;
  readonly chipIceRisk: string;
}

const PRECIP_EXT_STRINGS: Record<AppLanguage, PrecipExtLocaleStrings> = {
  es: {
    badgeSleet: 'Aguanieve en ruta',
    badgeSleetLight: 'Aguanieve débil',
    badgeSnowLight: 'Nieve débil',
    badgeFreezingRain: 'Lluvia helada · Hielo',
    badgeRainLight: 'Lluvia débil',
    skySleetActive: (mm, c) =>
      `Aguanieve activa (${mm} mm/h) con ${c}% de nubes; terreno húmedo y frío con luz lunar reducida.`,
    skySleetLight: (mm, c) =>
      `Aguanieve débil (${mm} mm/h) con ${c}% de nubes; visibilidad lunar irregular y suelo frío y húmedo.`,
    skySnowLight: (mm, c) =>
      `Nieve débil o copos sueltos (${mm} mm/h) con ${c}% de nubes; la luz lunar se difumina y el contraste baja.`,
    skyFreezingRain: (mm) =>
      `Lluvia helada (${mm} mm/h) con riesgo alto de placas de hielo en el sendero y visibilidad muy reducida.`,
    skyRainLight: (mm, c) =>
      `Lluvia débil (${mm} mm/h) con ${c}% de nubes; la luz lunar llega atenuada al terreno.`,
    sleetRisk: (p) => `Riesgo de aguanieve (${p}%) cerca de 0 °C.`,
    chipIceRisk: 'Riesgo de hielo',
  },
  ca: {
    badgeSleet: 'Aiguaneu en ruta',
    badgeSleetLight: 'Aiguaneu feble',
    badgeSnowLight: 'Neu feble',
    badgeFreezingRain: 'Pluja gelant · Gel',
    badgeRainLight: 'Pluja feble',
    skySleetActive: (mm, c) =>
      `Aiguaneu activa (${mm} mm/h) amb ${c}% de núvols; terreny humit i fred amb llum lunar reduïda.`,
    skySleetLight: (mm, c) =>
      `Aiguaneu feble (${mm} mm/h) amb ${c}% de núvols; visibilitat lunar irregular i terra fred i humit.`,
    skySnowLight: (mm, c) =>
      `Neu feble o flocs dispersos (${mm} mm/h) amb ${c}% de núvols; la llum lunar es difumina i baixa el contrast.`,
    skyFreezingRain: (mm) =>
      `Pluja gelant (${mm} mm/h) amb alt risc de plaques de gel al camí i visibilitat molt reduïda.`,
    skyRainLight: (mm, c) =>
      `Pluja feble (${mm} mm/h) amb ${c}% de núvols; la llum lunar arriba atenuada a terra.`,
    sleetRisk: (p) => `Risc d’aiguaneu (${p}%) prop de 0 °C.`,
    chipIceRisk: 'Risc de gel',
  },
  en: {
    badgeSleet: 'Active sleet',
    badgeSleetLight: 'Light sleet',
    badgeSnowLight: 'Light snow',
    badgeFreezingRain: 'Freezing rain · Ice',
    badgeRainLight: 'Light rain',
    skySleetActive: (mm, c) =>
      `Active sleet (${mm} mm/h) with ${c}% clouds; wet, cold footing and reduced moonlight.`,
    skySleetLight: (mm, c) =>
      `Light sleet (${mm} mm/h) with ${c}% clouds; uneven moonlight and cold, damp trail surfaces.`,
    skySnowLight: (mm, c) =>
      `Light snow flurries (${mm} mm/h) with ${c}% clouds; diffused moonlight and lower trail contrast.`,
    skyFreezingRain: (mm) =>
      `Freezing rain (${mm} mm/h) creating black-ice hazards on trails and sharply reduced visibility.`,
    skyRainLight: (mm, c) =>
      `Light rain (${mm} mm/h) with ${c}% clouds; moonlight reaches the ground softened.`,
    sleetRisk: (p) => `Sleet risk (${p}%) near 0 °C.`,
    chipIceRisk: 'Ice hazard',
  },
  fr: {
    badgeSleet: 'Neige fondue',
    badgeSleetLight: 'Neige fondue faible',
    badgeSnowLight: 'Neige faible',
    badgeFreezingRain: 'Pluie verglaçante',
    badgeRainLight: 'Pluie faible',
    skySleetActive: (mm, c) =>
      `Neige fondue active (${mm} mm/h) et ${c}% de nuages ; sol froid et humide, clair de lune réduit.`,
    skySleetLight: (mm, c) =>
      `Neige fondue faible (${mm} mm/h) avec ${c}% de nuages ; lumière lunaire irrégulière et sol humide.`,
    skySnowLight: (mm, c) =>
      `Faibles flocons (${mm} mm/h) avec ${c}% de nuages ; le clair de lune se diffuse et le contraste baisse.`,
    skyFreezingRain: (mm) =>
      `Pluie verglaçante (${mm} mm/h) avec risque élevé de verglas sur le sentier et visibilité très faible.`,
    skyRainLight: (mm, c) =>
      `Pluie faible (${mm} mm/h) et ${c}% de nuages ; lumière lunaire atténuée au sol.`,
    sleetRisk: (p) => `Risque de neige fondue (${p}%) près de 0 °C.`,
    chipIceRisk: 'Risque de verglas',
  },
  de: {
    badgeSleet: 'Schneeregen',
    badgeSleetLight: 'Leichter Schneeregen',
    badgeSnowLight: 'Leichter Schnee',
    badgeFreezingRain: 'Gefrierender Regen',
    badgeRainLight: 'Leichter Regen',
    skySleetActive: (mm, c) =>
      `Aktiver Schneeregen (${mm} mm/h) bei ${c}% Wolken; nasser, kalter Untergrund und gedämpftes Mondlicht.`,
    skySleetLight: (mm, c) =>
      `Leichter Schneeregen (${mm} mm/h) bei ${c}% Wolken; wechselhafte Mondsicht und feuchtkalter Weg.`,
    skySnowLight: (mm, c) =>
      `Leichter Schneefall (${mm} mm/h) bei ${c}% Wolken; Mondlicht wird gestreut und Wegkontrast sinkt.`,
    skyFreezingRain: (mm) =>
      `Gefrierender Regen (${mm} mm/h) mit hoher Glatteisgefahr auf Wegen und stark reduzierter Sicht.`,
    skyRainLight: (mm, c) =>
      `Leichter Regen (${mm} mm/h) bei ${c}% Wolken; Mondlicht erreicht den Boden abgeschwächt.`,
    sleetRisk: (p) => `Schneeregenrisiko (${p}%) nahe 0 °C.`,
    chipIceRisk: 'Glatteisgefahr',
  },
  no: {
    badgeSleet: 'Sludd på ruta',
    badgeSleetLight: 'Lett sludd',
    badgeSnowLight: 'Lett snø',
    badgeFreezingRain: 'Underkjølt regn · Is',
    badgeRainLight: 'Lett regn',
    skySleetActive: (mm, c) =>
      `Aktivt sludd (${mm} mm/t) med ${c}% skyer; vått og kaldt underlag med redusert månelys.`,
    skySleetLight: (mm, c) =>
      `Lett sludd (${mm} mm/t) med ${c}% skyer; ujevn månesikt og kaldt, fuktig underlag.`,
    skySnowLight: (mm, c) =>
      `Lett snøfall (${mm} mm/t) med ${c}% skyer; månelyset dempes og stikontrasten faller.`,
    skyFreezingRain: (mm) =>
      `Underkjølt regn (${mm} mm/t) med høy fare for glatt is på stien og svært lav sikt.`,
    skyRainLight: (mm, c) =>
      `Lett regn (${mm} mm/t) med ${c}% skyer; månelyset når bakken dempet.`,
    sleetRisk: (p) => `Sluddfare (${p}%) nær 0 °C.`,
    chipIceRisk: 'Isfare',
  },
  zh: {
    badgeSleet: '雨夹雪路段',
    badgeSleetLight: '小雨夹雪',
    badgeSnowLight: '零星小雪',
    badgeFreezingRain: '冻雨 · 结冰预警',
    badgeRainLight: '小雨',
    skySleetActive: (mm, c) =>
      `雨夹雪（${mm} mm/h），云量 ${c}%；路面湿冷且月光亮度明显下降。`,
    skySleetLight: (mm, c) =>
      `微弱雨夹雪（${mm} mm/h），云量 ${c}%；月光时隐时现且路面湿冷。`,
    skySnowLight: (mm, c) =>
      `零星小雪（${mm} mm/h），云量 ${c}%；月光略有散射，山路对比度下降。`,
    skyFreezingRain: (mm) =>
      `冻雨（${mm} mm/h），路面极易形成暗冰，能见度极差。`,
    skyRainLight: (mm, c) =>
      `小雨（${mm} mm/h），云量 ${c}%；月光到达地面明显减弱。`,
    sleetRisk: (p) => `0 °C 附近雨夹雪概率 ${p}%。`,
    chipIceRisk: '防滑/防结冰',
  },
  ja: {
    badgeSleet: 'みぞれ注意',
    badgeSleetLight: '弱いみぞれ',
    badgeSnowLight: '小雪',
    badgeFreezingRain: '着氷性の雨・凍結',
    badgeRainLight: '小雨',
    skySleetActive: (mm, c) =>
      `みぞれ（${mm} mm/h・雲量${c}%）のため足元が冷えて滑りやすく、月明かりも減少します。`,
    skySleetLight: (mm, c) =>
      `弱いみぞれ（${mm} mm/h・雲量${c}%）で月明かりが不安定になり、路面が冷たく湿ります。`,
    skySnowLight: (mm, c) =>
      `弱い雪（${mm} mm/h・雲量${c}%）で月明かりが拡散し、足元のコントラストが下がります。`,
    skyFreezingRain: (mm) =>
      `着氷性の雨（${mm} mm/h）により路面凍結の危険が高く、視界も大きく低下します。`,
    skyRainLight: (mm, c) =>
      `小雨（${mm} mm/h・雲量${c}%）のため月明かりが弱まって届きます。`,
    sleetRisk: (p) => `0 °C 付近でみぞれの確率 ${p}%。`,
    chipIceRisk: '凍結注意',
  },
};

export function buildMomentNarrative(
  evaluation: HourlyMoonEvaluation,
  units: Pick<UserSettings, 'temperatureUnit' | 'windUnit'>,
  lang: AppLanguage = getActiveLanguage(),
  extra?: {
    readonly surfaceHint?: SurfaceSlipHint;
    readonly lowLightSlipCaveat?: boolean;
  },
): MomentNarrative {
  const L = LOCALE_STRINGS[lang] ?? LOCALE_STRINGS.es;
  const { moon, weather, score, breakdown, daytimeVisibility } = evaluation;

  const timeStr = formatLocalTime(evaluation.timestampUtcMs, lang);
  const altRounded = Math.round(moon.position.altitudeDeg);
  const cardinal = azimuthToCardinal(moon.position.azimuthDeg, 8, lang);
  const windKmh = weather.windSpeedMs * 3.6;
  const v17 = getV17Strings(lang);
  const feelsC =
    weather.feelsLikeC ??
    calculateFeelsLikeC(weather.temperatureC, weather.windSpeedMs, weather.relativeHumidityPercent);
  const baseTempStr = formatTemperature(weather.temperatureC, units.temperatureUnit);
  const tempStr =
    Math.abs(feelsC - weather.temperatureC) >= 1.2
      ? `${baseTempStr}, ${v17.feelsLikeShort} ${formatTemperature(feelsC, units.temperatureUnit)}`
      : baseTempStr;
  const windStr = formatWindWithDirection(
    weather.windSpeedMs,
    units.windUnit,
    weather.windFromDirectionDeg,
    lang,
  );
  const visKm = (weather.visibilityMeters / 1000).toFixed(1);

  const isSolarDay = moon.sunAltitudeDeg > 0;
  const isCivilTwilight = moon.sunAltitudeDeg > -6 && moon.sunAltitudeDeg <= 0;
  const isDaylight = isSolarDay || breakdown.vetoReason === 'daylight_twilight';
  const isBelowHorizon = moon.position.altitudeDeg <= 0;

  // Fechas fuera del horizonte meteorológico real (~9 días MET Norway) o sin caché:
  // nunca mostrar datos ficticios de nubes, temperatura o viento.
  if (weather.hasRealWeather === false) {
    const v12 = getV12Strings(lang);
    let astroBadge: string;
    let astroTone: NarrativeTone = 'neutral';
    let astroLead: string;

    if (isDaylight) {
      if (isBelowHorizon) {
        astroBadge = L.badges.dayNoMoon;
        astroLead = `${v12.skyStateDay} · ${L.badges.belowHorizon}.`;
      } else if (daytimeVisibility && daytimeVisibility.visibilityPercent >= 40) {
        astroBadge = L.badges.dayVisible;
        astroLead = `${v12.skyStateDay} · +${Math.max(1, altRounded)}° ${cardinal} (${moon.illuminationPercent}%).`;
      } else {
        astroBadge = L.badges.dayFaint;
        astroLead = `${v12.skyStateDay} · +${Math.max(1, altRounded)}° ${cardinal} (${moon.illuminationPercent}%).`;
      }
    } else if (isBelowHorizon) {
      astroBadge = L.badges.belowHorizon;
      astroTone = 'caution';
      astroLead = `${L.badges.belowHorizon}. ${L.comfort.headlampRequired}`;
    } else if (moon.position.altitudeDeg < 15) {
      astroBadge = L.badges.lowMoon;
      astroTone = score >= 61 ? 'good' : 'caution';
      astroLead = `+${Math.max(1, altRounded)}° ${cardinal} (${moon.illuminationPercent}%). ${
        score >= 81 ? L.comfort.headlampMinimal : score >= 55 ? L.comfort.headlampBackup : L.comfort.headlampRequired
      }`;
    } else if (moon.illuminationPercent >= 65) {
      astroBadge = score >= 81 ? L.badges.excellent : L.badges.good;
      astroTone = 'good';
      astroLead = `${L.sky.clearBright(altRounded, moon.illuminationPercent)} ${
        score >= 81 ? L.comfort.headlampMinimal : L.comfort.headlampBackup
      }`;
    } else {
      astroBadge = score >= 61 ? L.badges.good : L.badges.dark;
      astroTone = score >= 61 ? 'good' : 'caution';
      astroLead = `+${Math.max(1, altRounded)}° ${cardinal} (${moon.illuminationPercent}%). ${
        score >= 55 ? L.comfort.headlampBackup : L.comfort.headlampRequired
      }`;
    }

    const astroChips: string[] = [];
    if (!isDaylight) {
      if (score >= 81) astroChips.push(L.chips.headlampOptional);
      else if (score >= 55) astroChips.push(L.chips.headlampBackup);
      else astroChips.push(L.chips.headlampRequired);
    }

    return {
      sectionTitle: L.sectionAt(timeStr),
      badge: astroBadge,
      summary: `${astroLead} ${v12.astroOnlyNote}`,
      gearChips: astroChips,
      tone: astroTone,
    };
  }

  const ext = PRECIP_EXT_STRINGS[lang] ?? PRECIP_EXT_STRINGS.es;
  const isStorm = weather.severity === 'storm';
  const isSubZero = weather.temperatureC < 0;
  const precipType = getEffectivePrecipitationType(weather);
  const precipTier = getPrecipitationIntensityTier(weather.precipitationMm, precipType);
  const hasActivePrecip = weather.precipitationMm >= 0.08;
  const isLightPrecip = precipTier === 'light';
  const isFreezingRain = !isStorm && precipType === 'freezing_rain' && hasActivePrecip;
  const isSleet =
    !isStorm &&
    !isFreezingRain &&
    (precipType === 'sleet' || weather.severity === 'sleet') &&
    hasActivePrecip;
  const isSnow =
    !isStorm &&
    !isFreezingRain &&
    !isSleet &&
    (precipType === 'snow' || weather.severity === 'snow' || isSubZero) &&
    hasActivePrecip;
  const isRaining = !isStorm && !isFreezingRain && !isSleet && !isSnow && hasActivePrecip;
  const hasAnyPrecipEvent = isStorm || isFreezingRain || isSleet || isSnow || isRaining;
  const isDenseFog = weather.severity === 'fog' || weather.visibilityMeters < 2000;
  const isStrongWind = windKmh >= 42;
  const isModerateWind = windKmh >= 28 && windKmh < 42;

  // 1. Frase principal: Cielo, Luna y meteo activa
  let skySentence: string;
  let badge: string;
  let tone: NarrativeTone = 'neutral';

  if (isStorm) {
    skySentence = L.sky.storm;
    badge = L.badges.storm;
    tone = 'alert';
  } else if (isFreezingRain) {
    skySentence = ext.skyFreezingRain(weather.precipitationMm.toFixed(1));
    badge = ext.badgeFreezingRain;
    tone = 'alert';
  } else if (isSleet) {
    skySentence = isLightPrecip
      ? ext.skySleetLight(weather.precipitationMm.toFixed(1), weather.cloudsPercent)
      : ext.skySleetActive(weather.precipitationMm.toFixed(1), weather.cloudsPercent);
    badge = isLightPrecip ? ext.badgeSleetLight : ext.badgeSleet;
    tone = isLightPrecip ? 'caution' : 'alert';
  } else if (isSnow) {
    skySentence = isLightPrecip
      ? ext.skySnowLight(weather.precipitationMm.toFixed(1), weather.cloudsPercent)
      : L.sky.snow(weather.precipitationMm.toFixed(1));
    badge = isLightPrecip ? ext.badgeSnowLight : L.badges.snow;
    tone = isLightPrecip ? 'caution' : 'alert';
  } else if (isRaining) {
    skySentence = isLightPrecip
      ? ext.skyRainLight(weather.precipitationMm.toFixed(1), weather.cloudsPercent)
      : L.sky.rainActive(weather.precipitationMm.toFixed(1), weather.cloudsPercent);
    badge = isLightPrecip ? ext.badgeRainLight : L.badges.rain;
    tone = isLightPrecip ? 'caution' : 'alert';
  } else if (isDenseFog) {
    skySentence = L.sky.fog(visKm);
    badge = L.badges.fog;
    tone = 'caution';
  } else if (isDaylight) {
    if (isBelowHorizon) {
      skySentence = L.sky.dayBelow(weather.cloudsPercent);
      badge = L.badges.dayNoMoon;
      tone = 'neutral';
    } else if (daytimeVisibility && daytimeVisibility.visibilityPercent >= 40) {
      skySentence = L.sky.dayAboveHigh(cardinal, Math.max(1, altRounded), weather.cloudsPercent);
      badge = L.badges.dayVisible;
      tone = 'neutral';
    } else {
      skySentence = L.sky.dayAboveLow(cardinal, weather.cloudsPercent);
      badge = L.badges.dayFaint;
      tone = 'neutral';
    }
  } else if (isBelowHorizon) {
    skySentence = L.sky.nightBelow(weather.cloudsPercent);
    badge = L.badges.belowHorizon;
    tone = 'caution';
  } else if (weather.cloudsPercent >= 80) {
    skySentence = L.sky.overcast(weather.cloudsPercent);
    badge = L.badges.cloudy;
    tone = 'caution';
  } else if (moon.position.altitudeDeg < 15) {
    skySentence = L.sky.lowMoon(cardinal, Math.max(1, altRounded), weather.cloudsPercent);
    badge = isStrongWind ? L.badges.windAlert : L.badges.lowMoon;
    tone = isStrongWind ? 'alert' : score >= 61 ? 'good' : 'caution';
  } else if (weather.cloudsPercent <= 25 && moon.illuminationPercent >= 65) {
    skySentence = L.sky.clearBright(altRounded, moon.illuminationPercent);
    badge = isStrongWind ? L.badges.windAlert : score >= 81 ? L.badges.excellent : L.badges.good;
    tone = isStrongWind ? 'alert' : 'good';
  } else if (weather.cloudsPercent <= 35) {
    skySentence = L.sky.clearModerate(moon.illuminationPercent, weather.cloudsPercent);
    badge = isStrongWind ? L.badges.windAlert : score >= 61 ? L.badges.good : L.badges.dark;
    tone = isStrongWind ? 'alert' : score >= 61 ? 'good' : 'caution';
  } else {
    skySentence = L.sky.partlyCloudy(moon.illuminationPercent, weather.cloudsPercent);
    badge = isStrongWind ? L.badges.windAlert : score >= 61 ? L.badges.good : L.badges.cloudy;
    tone = isStrongWind ? 'alert' : score >= 61 ? 'good' : 'caution';
  }

  // 2. Frase de confort (temperatura + viento + riesgo de lluvia + frontal)
  const tempPart =
    weather.temperatureC <= 1
      ? L.comfort.freezing(tempStr)
      : weather.temperatureC <= 7
        ? L.comfort.cold(tempStr)
        : weather.temperatureC <= 14
          ? L.comfort.cool(tempStr)
          : weather.temperatureC <= 22
            ? L.comfort.mild(tempStr)
            : L.comfort.warm(tempStr);

  const windPart = isStrongWind
    ? L.comfort.windStrong(windStr)
    : isModerateWind
      ? L.comfort.windModerate(windStr)
      : windKmh >= 14
        ? L.comfort.windBreeze(windStr)
        : L.comfort.windCalm;

  const rainRiskPart =
    !hasAnyPrecipEvent && weather.precipitationProbabilityPercent >= 35
      ? ` ${
          isSubZero
            ? L.comfort.snowRisk(weather.precipitationProbabilityPercent)
            : precipType === 'sleet' || weather.temperatureC <= 2.2
              ? ext.sleetRisk(weather.precipitationProbabilityPercent)
              : L.comfort.rainRisk(weather.precipitationProbabilityPercent)
        }`
      : '';

  let headlampSentence = '';
  if (!isDaylight && !isSolarDay) {
    if (isCivilTwilight && moon.sunAltitudeDeg > -3) {
      // Crepúsculo civil luminoso: no exigir frontal potente todavía
      headlampSentence = ` ${L.comfort.headlampBackup}`;
    } else if (score >= 81 && !hasAnyPrecipEvent && !isDenseFog) {
      headlampSentence = ` ${L.comfort.headlampMinimal}`;
    } else if (score >= 55 && !hasAnyPrecipEvent) {
      headlampSentence = ` ${L.comfort.headlampBackup}`;
    } else {
      headlampSentence = ` ${L.comfort.headlampRequired}`;
    }
  }

  const surfaceNote =
    extra?.surfaceHint && !(extra.surfaceHint === 'rain_active' && hasAnyPrecipEvent)
      ? ` ${getRiskGaugeStrings(lang).surfaceHintNote(extra.surfaceHint, extra.lowLightSlipCaveat)}`
      : extra?.surfaceHint === 'rain_active' && extra.lowLightSlipCaveat
        ? ` ${getRiskGaugeStrings(lang).surfaceHintNote('rain_active', true)}`
        : '';

  const summary = `${skySentence} ${tempPart} ${windPart}.${rainRiskPart}${surfaceNote}${headlampSentence}`;

  // 3. Chips compactos de equipo y seguridad (máximo 3 para mantener limpieza visual)
  const chips: string[] = [];

  if (isStorm) {
    chips.push(L.chips.avoidStorm);
  } else if (!isDaylight && !isSolarDay) {
    if (isCivilTwilight && moon.sunAltitudeDeg > -3) {
      chips.push(L.chips.headlampBackup);
    } else if (score >= 81 && !hasAnyPrecipEvent && !isDenseFog) {
      chips.push(L.chips.headlampOptional);
    } else if (score >= 55 && !hasAnyPrecipEvent) {
      chips.push(L.chips.headlampBackup);
    } else {
      chips.push(L.chips.headlampRequired);
    }
  }

  if (isFreezingRain || (isSleet && weather.temperatureC <= 1.0)) {
    chips.push(ext.chipIceRisk);
  }
  if (hasAnyPrecipEvent || weather.precipitationProbabilityPercent >= 45) {
    chips.push(L.chips.rainShell);
  }
  if (isStrongWind) {
    chips.push(L.chips.avoidRidges);
  } else if (isModerateWind) {
    chips.push(L.chips.windbreaker);
  }
  if (isDenseFog && chips.length < 3) {
    chips.push(L.chips.denseFog);
  }
  if (weather.temperatureC <= 5 && chips.length < 3) {
    chips.push(L.chips.heavyWarm);
  } else if (weather.temperatureC <= 12 && chips.length < 3) {
    chips.push(L.chips.thermalLayer);
  }

  return {
    sectionTitle: L.sectionAt(timeStr),
    badge,
    summary,
    gearChips: chips.slice(0, 3),
    tone,
  };
}
