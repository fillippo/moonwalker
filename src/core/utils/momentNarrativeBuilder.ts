/**
 * Motor Autónomo de Condiciones Textuales (NLG determinista 100% local, sin IA).
 *
 * Traduce el estado exacto de un intervalo de 15 minutos (`HourlyMoonEvaluation`)
 * en un resumen natural de 2 frases + etiquetas prácticas de equipo en ES / EN / FR / DE.
 * Latencia < 0.05 ms (apto para actualizarse a 60fps al arrastrar el Time Scrubber).
 */

import { getActiveLanguage } from '@/core/i18n/activeLanguage';
import type { AppLanguage } from '@/core/i18n/translations';
import { formatTemperature, formatWindSpeed } from '@/core/utils/formatters';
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
      headlampMinimal: 'Caminata viable en pista abierta casi sin frontal.',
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
      headlampMinimal: 'Sentiers ouverts praticables presque sans frontale.',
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
      headlampMinimal: 'Offene Wege fast ohne Stirnlampe gut begehbar.',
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
};

export function buildMomentNarrative(
  evaluation: HourlyMoonEvaluation,
  units: Pick<UserSettings, 'temperatureUnit' | 'windUnit'>,
  lang: AppLanguage = getActiveLanguage(),
): MomentNarrative {
  const L = LOCALE_STRINGS[lang] ?? LOCALE_STRINGS.es;
  const { moon, weather, score, breakdown, daytimeVisibility } = evaluation;

  const timeStr = formatLocalTime(evaluation.timestampUtcMs, lang);
  const altRounded = Math.round(moon.position.altitudeDeg);
  const cardinal = azimuthToCardinal(moon.position.azimuthDeg, 8, lang);
  const windKmh = weather.windSpeedMs * 3.6;
  const tempStr = formatTemperature(weather.temperatureC, units.temperatureUnit);
  const windStr = formatWindSpeed(weather.windSpeedMs, units.windUnit);
  const visKm = (weather.visibilityMeters / 1000).toFixed(1);

  const isDaylight = breakdown.vetoReason === 'daylight_twilight';
  const isStorm = weather.severity === 'storm';
  const isSubZero = weather.temperatureC < 0;
  const hasActivePrecip = weather.precipitationMm >= 0.1;
  const isSnow =
    !isStorm &&
    ((weather.severity === 'snow' && (hasActivePrecip || weather.precipitationProbabilityPercent >= 45)) ||
      (isSubZero && (hasActivePrecip || weather.severity === 'rain')));
  const isRaining = !isStorm && !isSnow && hasActivePrecip;
  const isDenseFog = weather.severity === 'fog' || weather.visibilityMeters < 2000;
  const isStrongWind = windKmh >= 42;
  const isModerateWind = windKmh >= 28 && windKmh < 42;
  const isBelowHorizon = moon.position.altitudeDeg <= 0;

  // 1. Frase principal: Cielo, Luna y meteo activa
  let skySentence: string;
  let badge: string;
  let tone: NarrativeTone = 'neutral';

  if (isStorm) {
    skySentence = L.sky.storm;
    badge = L.badges.storm;
    tone = 'alert';
  } else if (isSnow) {
    skySentence = L.sky.snow(weather.precipitationMm.toFixed(1));
    badge = L.badges.snow;
    tone = 'alert';
  } else if (isRaining) {
    skySentence = L.sky.rainActive(weather.precipitationMm.toFixed(1), weather.cloudsPercent);
    badge = L.badges.rain;
    tone = 'alert';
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
    !isRaining && !isSnow && !isStorm && weather.precipitationProbabilityPercent >= 35
      ? ` ${isSubZero ? L.comfort.snowRisk(weather.precipitationProbabilityPercent) : L.comfort.rainRisk(weather.precipitationProbabilityPercent)}`
      : '';

  let headlampSentence = '';
  if (!isDaylight) {
    if (score >= 81 && !isStorm && !isRaining && !isDenseFog) {
      headlampSentence = ` ${L.comfort.headlampMinimal}`;
    } else if (score >= 55 && !isStorm && !isRaining) {
      headlampSentence = ` ${L.comfort.headlampBackup}`;
    } else {
      headlampSentence = ` ${L.comfort.headlampRequired}`;
    }
  }

  const summary = `${skySentence} ${tempPart} ${windPart}.${rainRiskPart}${headlampSentence}`;

  // 3. Chips compactos de equipo y seguridad (máximo 3 para mantener limpieza visual)
  const chips: string[] = [];

  if (isStorm) {
    chips.push(L.chips.avoidStorm);
  } else if (!isDaylight) {
    if (score >= 81 && !isRaining && !isDenseFog) {
      chips.push(L.chips.headlampOptional);
    } else if (score >= 55 && !isRaining) {
      chips.push(L.chips.headlampBackup);
    } else {
      chips.push(L.chips.headlampRequired);
    }
  }

  if (isRaining || isSnow || weather.precipitationProbabilityPercent >= 45) {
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
