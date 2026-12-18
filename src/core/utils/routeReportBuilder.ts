/**
 * Generador de Informe Breve por 3 Tramos + Experiencia Media Ponderada (MoonWalker Pro).
 *
 * - Coste 0 ms / 0 peticiones extra: analiza la serie cada 15 min ya presente en memoria.
 * - Divide la salida en 3 tercios reales (Inicio · Tramo central · Final).
 * - Pondera la experiencia media dando 70 % a la media y 30 % al peor tercio para reflejar
 *   fielmente los tramos críticos en montaña nocturna.
 * - Si la fecha está fuera del horizonte meteorológico (~>9 días), narra únicamente
 *   la evolución lunar real indicando ausencia de pronóstico meteo.
 */

import type { AppLanguage } from '@/core/i18n/translations';
import { getV17Strings } from '@/core/i18n/v17Strings';
import { getV18Strings } from '@/core/i18n/v18Strings';
import {
  calculateFeelsLikeC,
  formatTemperature,
  formatWindSpeed,
} from '@/core/utils/formatters';
import { decomposeAtmosphereObstruction } from '@/core/utils/moonScoreCalculator';
import { getEffectivePrecipitationType } from '@/core/utils/precipitationPhysics';
import { formatLocalTime } from '@/core/utils/timeUtils';
import type { HourlyMoonEvaluation, UserSettings } from '@/domain/models';

export type SegmentSkyState = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

export interface RouteSegmentSummary {
  readonly id: 'start' | 'mid' | 'end';
  readonly label: string;
  readonly startUtcMs: number;
  readonly endUtcMs: number;
  readonly avgScore: number;
  readonly avgCloudsPercent: number;
  readonly avgFogPercent: number;
  readonly avgOpticalObstructionPercent: number;
  readonly maxPrecipPop: number;
  readonly maxPrecipMm: number;
  readonly isSnow: boolean;
  readonly isSleet?: boolean;
  readonly isFreezingRain?: boolean;
  readonly isStorm: boolean;
  readonly minFeelsLikeC: number;
  readonly maxWindMs: number;
  readonly moonAboveHorizonRatio: number;
  readonly skyState: SegmentSkyState;
}

export interface ProRouteReport {
  /** Experiencia media ponderada (0,70 × media + 0,30 × peor tercio) */
  readonly experienceScore: number;
  readonly rawAverageScore: number;
  readonly worstSegmentScore: number;
  readonly stability: 'stable' | 'variable' | 'unstable';
  readonly stabilityLabel: string;
  readonly hasRealWeather: boolean;
  readonly segments: readonly [RouteSegmentSummary, RouteSegmentSummary, RouteSegmentSummary];
  /** Mini-informe breve y digerible (1-2 frases) con lo realmente relevante */
  readonly briefText: string;
  /** Versión compacta optimizada para la tarjeta visual compartida */
  readonly cardBriefLine: string;
}

export interface RouteReportInput {
  readonly evaluations: readonly HourlyMoonEvaluation[];
  readonly startUtcMs: number;
  readonly endUtcMs: number;
  readonly temperatureUnit: UserSettings['temperatureUnit'];
  readonly windUnit: UserSettings['windUnit'];
  readonly lang: AppLanguage;
}

interface ReportPhrases {
  readonly skyClearToCloudyToClear: string;
  readonly skyCloudyToClearToCloudy: string;
  readonly skyWorsens: string;
  readonly skyImproves: string;
  readonly fogLifts: string;
  readonly fogEnters: string;
  readonly fogAllWay: string;
  readonly precipPart: (kind: string, where: string) => string;
  readonly stableClear: string;
  readonly stablePartly: string;
  readonly stableCloudy: string;
  readonly moonSetsEarly: (time: string) => string;
  readonly moonRisesLater: string;
  readonly astroStableGood: string;
  readonly astroLowMoon: string;
  readonly coldTail: (feelsStr: string) => string;
  readonly windTail: (windStr: string) => string;
}

const PHRASES: Record<AppLanguage, ReportPhrases> = {
  es: {
    skyClearToCloudyToClear: 'Empezarás con buen cielo, se nublará en el tramo central y volverá a abrir al final.',
    skyCloudyToClearToCloudy: 'Inicio algo cubierto, mejorará hacia la mitad y volverá a taparse al final.',
    skyWorsens: 'Empezarás despejado, pero la nubosidad irá en aumento hacia el tramo final.',
    skyImproves: 'Comienza bastante cubierto y tiende a despejarse hacia el final de la salida.',
    fogLifts: 'Niebla al inicio que tiende a levantar conforme avanza la ruta.',
    fogEnters: 'Tramo inicial más limpio, pero entra niebla hacia el final.',
    fogAllWay: 'Niebla persistente durante gran parte de la salida; visibilidad reducida.',
    precipPart: (k, w) => `Riesgo de ${k} en el ${w}.`,
    stableClear: 'Condiciones estables con cielo despejado durante toda la salida.',
    stablePartly: 'Tiempo estable con intervalos de nubes ligeras durante el recorrido.',
    stableCloudy: 'Cielo bastante cubierto de forma constante a lo largo de la ruta.',
    moonSetsEarly: (tm) => `La Luna se oculta hacia las ${tm}; lleva frontal para el regreso.`,
    moonRisesLater: 'La Luna ganará altura y claridad conforme avances.',
    astroStableGood: 'Evolución lunar favorable de principio a fin.',
    astroLowMoon: 'Luna baja o ausente gran parte del tramo; requiere frontal continuo.',
    coldTail: (f) => `Mín. ST ${f}.`,
    windTail: (w) => `Rachas hasta ${w}.`,
  },
  ca: {
    skyClearToCloudyToClear: 'Començaràs amb bon cel, es taparà al tram central i tornarà a obrir al final.',
    skyCloudyToClearToCloudy: 'Inici una mica tapat, millorarà a la meitat i tornarà a ennuvolar-se al final.',
    skyWorsens: 'Començaràs serè, però la nuvolositat anirà a més cap al tram final.',
    skyImproves: 'Inici força tapat amb tendència a obrir-se cap al final de la sortida.',
    fogLifts: 'Boira a l’inici que tendeix a aixecar-se a mesura que avança la ruta.',
    fogEnters: 'Tram inicial més net, però entra boira cap al final.',
    fogAllWay: 'Boira persistent durant bona part de la sortida; visibilitat reduïda.',
    precipPart: (k, w) => `Risc de ${k} al ${w}.`,
    stableClear: 'Condicions estables amb cel serè durant tota la sortida.',
    stablePartly: 'Temps estable amb intervals de núvols lleugers al llarg del recorregut.',
    stableCloudy: 'Cel força tapat de manera constant durant tota la ruta.',
    moonSetsEarly: (tm) => `La Lluna s’amaga cap a les ${tm}; porta frontal per a la tornada.`,
    moonRisesLater: 'La Lluna guanyarà alçada i claredat a mesura que avancis.',
    astroStableGood: 'Evolució lunar favorable de principi a fi.',
    astroLowMoon: 'Lluna baixa o absent bona part del tram; cal frontal continu.',
    coldTail: (f) => `Mín. ST ${f}.`,
    windTail: (w) => `Ratxes fins a ${w}.`,
  },
  en: {
    skyClearToCloudyToClear: 'Starts clear, clouds thicken mid-route, then clears again toward the finish.',
    skyCloudyToClearToCloudy: 'Cloudier start, brighter window mid-route, then clouds return late.',
    skyWorsens: 'Clear start, with cloud cover building toward the final stretch.',
    skyImproves: 'Starts overcast and gradually opens up toward the end of the hike.',
    fogLifts: 'Foggy start that tends to lift as the hike progresses.',
    fogEnters: 'Clearer start, but fog moves in toward the finish.',
    fogAllWay: 'Persistent fog across most of the route; reduced visibility.',
    precipPart: (k, w) => `${k} risk during the ${w}.`,
    stableClear: 'Stable clear skies throughout the entire outing.',
    stablePartly: 'Steady conditions with light passing clouds along the route.',
    stableCloudy: 'Mostly overcast skies consistently across the route.',
    moonSetsEarly: (tm) => `Moon drops around ${tm}; pack a headlamp for the return.`,
    moonRisesLater: 'The Moon climbs higher and brighter as you progress.',
    astroStableGood: 'Steady lunar visibility from start to finish.',
    astroLowMoon: 'Moon stays low or down for much of the route; headlamp required.',
    coldTail: (f) => `Min feels ${f}.`,
    windTail: (w) => `Gusts up to ${w}.`,
  },
  fr: {
    skyClearToCloudyToClear: 'Départ dégagé, passages nuageux au milieu puis éclaircie en fin de sortie.',
    skyCloudyToClearToCloudy: 'Début nuageux, amélioration à mi-parcours puis ciel à nouveau couvert.',
    skyWorsens: 'Début dégagé mais les nuages gagnent vers la fin du parcours.',
    skyImproves: 'Départ assez couvert avec amélioration vers la fin de la sortie.',
    fogLifts: 'Brouillard au départ qui tend à se lever en cours de route.',
    fogEnters: 'Début plus clair, mais le brouillard arrive vers la fin.',
    fogAllWay: 'Brouillard persistant sur la majeure partie de la sortie.',
    precipPart: (k, w) => `Risque de ${k} en ${w}.`,
    stableClear: 'Conditions stables et ciel dégagé du début à la fin.',
    stablePartly: 'Temps stable avec quelques nuages légers sur le trajet.',
    stableCloudy: 'Ciel régulièrement couvert tout au long de la sortie.',
    moonSetsEarly: (tm) => `La Lune se couche vers ${tm} ; frontale indispensable au retour.`,
    moonRisesLater: 'La Lune monte et éclaire davantage au fil du parcours.',
    astroStableGood: 'Évolution lunaire favorable tout au long du trajet.',
    astroLowMoon: 'Lune basse ou absente sur une grande partie ; frontale nécessaire.',
    coldTail: (f) => `Ress. min ${f}.`,
    windTail: (w) => `Rafales ${w}.`,
  },
  de: {
    skyClearToCloudyToClear: 'Klarer Start, in der Mitte stärker bewölkt und zum Ende wieder aufklarend.',
    skyCloudyToClearToCloudy: 'Bewölkter Beginn, bessere Mitte und zum Schluss wieder dichter.',
    skyWorsens: 'Klarer Start, doch zum Ende hin zieht es zunehmend zu.',
    skyImproves: 'Anfangs bedeckt, gegen Ende der Tour zunehmend auflockernd.',
    fogLifts: 'Nebel am Start, der sich im Verlauf der Tour eher lichtet.',
    fogEnters: 'Zunächst klarer, gegen Ende zieht Nebel auf.',
    fogAllWay: 'Anhaltender Nebel über weite Teile der Tour; geringe Sicht.',
    precipPart: (k, w) => `${k}-Risiko im Abschnitt ${w}.`,
    stableClear: 'Stabiles, klares Wetter über die gesamte Tour.',
    stablePartly: 'Beständige Bedingungen mit lockeren Wolkenfeldern.',
    stableCloudy: 'Überwiegend gleichmäßig bewölkt entlang der Strecke.',
    moonSetsEarly: (tm) => `Mond geht gegen ${tm} unter; Stirnlampe für den Rückweg mitnehmen.`,
    moonRisesLater: 'Der Mond steigt im Verlauf höher und heller.',
    astroStableGood: 'Günstiger Mondverlauf von Start bis Ziel.',
    astroLowMoon: 'Mond meist tief oder unter dem Horizont; Stirnlampe nötig.',
    coldTail: (f) => `Gef. min ${f}.`,
    windTail: (w) => `Böen bis ${w}.`,
  },
  no: {
    skyClearToCloudyToClear: 'Starter klart, skyer til midtveis og letter igjen mot slutten.',
    skyCloudyToClearToCloudy: 'Skyet start, bedre midtveis og mer skyet igjen til slutt.',
    skyWorsens: 'Starter klart, men skydekket øker mot slutten av turen.',
    skyImproves: 'Starter skyet og letter gradvis mot slutten.',
    fogLifts: 'Tåke i starten som gradvis letter utover turen.',
    fogEnters: 'Klarere start, men tåke trekker inn mot slutten.',
    fogAllWay: 'Vedvarende tåke store deler av turen; redusert sikt.',
    precipPart: (k, w) => `Fare for ${k} i ${w}.`,
    stableClear: 'Stabile forhold og klar himmel hele turen.',
    stablePartly: 'Jevnt vær med lette skyer underveis.',
    stableCloudy: 'Ganske skyet gjennom hele turen.',
    moonSetsEarly: (tm) => `Månen går ned ca. ${tm}; ha hodelykt klar for returen.`,
    moonRisesLater: 'Månen stiger høyere og gir bedre lys underveis.',
    astroStableGood: 'Stabilt og godt månelys fra start til slutt.',
    astroLowMoon: 'Lav eller fraværende måne store deler av turen; bruk hodelykt.',
    coldTail: (f) => `Min føles ${f}.`,
    windTail: (w) => `Kast opptil ${w}.`,
  },
  zh: {
    skyClearToCloudyToClear: '出发晴朗，中段转多云，尾段再次放晴。',
    skyCloudyToClearToCloudy: '起初偏阴，中段转好，尾段云量再增。',
    skyWorsens: '出发天气较好，后段云量逐渐增多。',
    skyImproves: '起初云层较厚，尾段逐步转晴。',
    fogLifts: '出发有雾，行进中逐渐散开。',
    fogEnters: '前段较清晰，尾段易起雾。',
    fogAllWay: '全程大雾持续，能见度偏低。',
    precipPart: (k, w) => `${w}有${k}风险。`,
    stableClear: '全程晴朗稳定，月光条件良好。',
    stablePartly: '全程天气平稳，伴有少量薄云。',
    stableCloudy: '全程以阴云为主，月光偏弱。',
    moonSetsEarly: (tm) => `月亮约在 ${tm} 落下，返程请备好头灯。`,
    moonRisesLater: '随行程推进，月亮逐渐升高变亮。',
    astroStableGood: '全程月相高度良好。',
    astroLowMoon: '大部分时段月亮偏低或在地平线下，需全程头灯。',
    coldTail: (f) => `最低体感 ${f}。`,
    windTail: (w) => `阵风达 ${w}。`,
  },
  ja: {
    skyClearToCloudyToClear: '出発は晴れ、中盤は雲が増え、終盤に再び晴れる見込みです。',
    skyCloudyToClearToCloudy: '序盤は雲が多く、中盤に回復し、終盤に再び曇る傾向です。',
    skyWorsens: '出発は良好ですが、終盤に向けて雲が増えていきます。',
    skyImproves: '最初は曇りがちですが、終盤にかけて回復傾向です。',
    fogLifts: '出発時の霧は行程が進むにつれ晴れる見込みです。',
    fogEnters: '序盤は視界良好ですが、終盤に霧が出やすい見込みです。',
    fogAllWay: '行程の大半で霧が続き、視界が低下します。',
    precipPart: (k, w) => `${w}に${k}の恐れがあります。`,
    stableClear: '全区間を通して安定した晴天です。',
    stablePartly: '薄雲はあるものの安定したコンディションです。',
    stableCloudy: '行程全体を通して曇りがちです。',
    moonSetsEarly: (tm) => `${tm}頃に月が沈むため、帰路はヘッドランプ必携です。`,
    moonRisesLater: '進むにつれて月が高く明るくなります。',
    astroStableGood: '開始から終了まで良好な月の高度です。',
    astroLowMoon: '月の高度が低い区間が多く、常時ヘッドランプが必要です。',
    coldTail: (f) => `最低体感 ${f}。`,
    windTail: (w) => `最大風速 ${w}。`,
  },
};

function summarizeSlice(
  id: 'start' | 'mid' | 'end',
  label: string,
  slice: readonly HourlyMoonEvaluation[],
): RouteSegmentSummary {
  const n = Math.max(1, slice.length);
  let sumScore = 0;
  let sumClouds = 0;
  let sumFog = 0;
  let sumOpt = 0;
  let maxPop = 0;
  let maxMm = 0;
  let isSnow = false;
  let isSleet = false;
  let isFreezingRain = false;
  let isStorm = false;
  let minFL = Infinity;
  let maxWind = 0;
  let aboveCount = 0;

  for (const ev of slice) {
    const atm = decomposeAtmosphereObstruction(ev.weather);
    sumScore += ev.score;
    sumClouds += atm.nonFogCloudsPercent;
    sumFog += atm.fogPercent;
    sumOpt += atm.effectiveOpticalObstructionPercent;
    if (ev.weather.precipitationProbabilityPercent > maxPop) {
      maxPop = ev.weather.precipitationProbabilityPercent;
    }
    if (ev.weather.precipitationMm > maxMm) {
      maxMm = ev.weather.precipitationMm;
    }
    if (ev.weather.severity === 'storm') isStorm = true;
    const pType = getEffectivePrecipitationType(ev.weather);
    if (pType === 'freezing_rain') isFreezingRain = true;
    else if (pType === 'sleet' || ev.weather.severity === 'sleet') isSleet = true;
    else if (
      pType === 'snow' ||
      ev.weather.severity === 'snow' ||
      (ev.weather.temperatureC < 0 && (ev.weather.precipitationMm >= 0.08 || ev.weather.precipitationProbabilityPercent >= 45))
    ) {
      isSnow = true;
    }
    const fl =
      ev.weather.feelsLikeC ??
      calculateFeelsLikeC(
        ev.weather.temperatureC,
        ev.weather.windSpeedMs,
        ev.weather.relativeHumidityPercent,
      );
    if (fl < minFL) minFL = fl;
    if (ev.weather.windSpeedMs > maxWind) maxWind = ev.weather.windSpeedMs;
    if (ev.moon.position.altitudeDeg > 0) aboveCount += 1;
  }

  const avgCloudsPercent = Math.round(sumClouds / n);
  const avgFogPercent = Math.round(sumFog / n);
  const avgOpticalObstructionPercent = Math.round(sumOpt / n);

  let skyState: SegmentSkyState = 'clear';
  if (isStorm) skyState = 'storm';
  else if ((isSnow || isSleet || isFreezingRain) && (maxMm >= 0.08 || maxPop >= 45)) skyState = 'snow';
  else if (maxMm >= 0.08 || maxPop >= 50) skyState = 'rain';
  else if (avgFogPercent >= 40) skyState = 'fog';
  else if (avgOpticalObstructionPercent >= 60) skyState = 'cloudy';
  else if (avgOpticalObstructionPercent >= 28) skyState = 'partly';

  return {
    id,
    label,
    startUtcMs: slice[0].timestampUtcMs,
    endUtcMs: slice[slice.length - 1].timestampUtcMs,
    avgScore: Math.round(sumScore / n),
    avgCloudsPercent,
    avgFogPercent,
    avgOpticalObstructionPercent,
    maxPrecipPop: maxPop,
    maxPrecipMm: Number(maxMm.toFixed(1)),
    isSnow,
    isSleet,
    isFreezingRain,
    isStorm,
    minFeelsLikeC: Number((Number.isFinite(minFL) ? minFL : 10).toFixed(1)),
    maxWindMs: Number(maxWind.toFixed(1)),
    moonAboveHorizonRatio: aboveCount / n,
    skyState,
  };
}

/**
 * Construye el informe completo Pro por 3 tercios + experiencia media ponderada.
 */
export function buildProRouteReport(input: RouteReportInput): ProRouteReport | null {
  const { evaluations, startUtcMs, endUtcMs, temperatureUnit, windUnit, lang } = input;
  if (evaluations.length === 0) return null;

  const v18 = getV18Strings(lang);
  const v17 = getV17Strings(lang);
  const ph = PHRASES[lang] ?? PHRASES.es;

  const inRange = evaluations.filter(
    (ev) => ev.timestampUtcMs >= startUtcMs - 7 * 60_000 && ev.timestampUtcMs <= endUtcMs + 7 * 60_000,
  );
  const samples = inRange.length > 0 ? inRange : [evaluations[0]];

  // Dividir en 3 tercios reales (Inicio · Tramo central · Final)
  const total = samples.length;
  let slice0: HourlyMoonEvaluation[];
  let slice1: HourlyMoonEvaluation[];
  let slice2: HourlyMoonEvaluation[];
  if (total === 1) {
    slice0 = [samples[0]];
    slice1 = [samples[0]];
    slice2 = [samples[0]];
  } else if (total === 2) {
    slice0 = [samples[0]];
    slice1 = [samples[0], samples[1]];
    slice2 = [samples[1]];
  } else {
    const c1 = Math.max(1, Math.round(total / 3));
    const c2 = Math.max(c1 + 1, Math.round((total * 2) / 3));
    slice0 = samples.slice(0, c1);
    slice1 = samples.slice(c1, Math.min(total - 1, c2));
    slice2 = samples.slice(Math.min(total - 1, c2));
  }

  const seg0 = summarizeSlice('start', v18.reportSegStart, slice0);
  const seg1 = summarizeSlice('mid', v18.reportSegMid, slice1);
  const seg2 = summarizeSlice('end', v18.reportSegEnd, slice2);

  const rawAverageScore = Math.round(
    samples.reduce((acc, ev) => acc + ev.score, 0) / samples.length,
  );
  const worstSegmentScore = Math.min(seg0.avgScore, seg1.avgScore, seg2.avgScore);
  const bestSegmentScore = Math.max(seg0.avgScore, seg1.avgScore, seg2.avgScore);
  const spread = bestSegmentScore - worstSegmentScore;

  // Experiencia media ponderada (70 % media + 30 % peor tercio)
  const experienceScore = Math.max(
    0,
    Math.min(100, Math.round(0.7 * rawAverageScore + 0.3 * worstSegmentScore)),
  );

  const stability: ProRouteReport['stability'] =
    spread <= 12 ? 'stable' : spread <= 28 ? 'variable' : 'unstable';
  const stabilityLabel =
    stability === 'stable'
      ? v18.reportStable
      : stability === 'variable'
        ? v18.reportVariable
        : v18.reportUnstable;

  const realHits = samples.filter((ev) => ev.weather.hasRealWeather !== false).length;
  const hasRealWeather = realHits >= samples.length * 0.5;

  const sentences: string[] = [];

  if (hasRealWeather) {
    const precipSegs = [seg0, seg1, seg2].filter(
      (s) => s.skyState === 'storm' || s.skyState === 'snow' || s.skyState === 'rain',
    );
    const fog0 = seg0.avgFogPercent >= 40;
    const fog1 = seg1.avgFogPercent >= 40;
    const fog2 = seg2.avgFogPercent >= 40;

    if (precipSegs.length > 0) {
      const worstP = precipSegs[0];
      const kind = worstP.isStorm
        ? v18.obsStorm.toLowerCase()
        : worstP.isFreezingRain
          ? v18.obsFreezingRain.toLowerCase()
          : worstP.isSleet
            ? v18.obsSleet.toLowerCase()
            : worstP.isSnow
              ? v18.obsSnow.toLowerCase()
              : v18.obsRain.toLowerCase();
      const where = precipSegs.map((s) => s.label.toLowerCase()).join(' / ');
      sentences.push(ph.precipPart(kind, where));
    } else if (fog0 && !fog2 && seg0.avgFogPercent - seg2.avgFogPercent >= 25) {
      sentences.push(ph.fogLifts);
    } else if (!fog0 && fog2 && seg2.avgFogPercent - seg0.avgFogPercent >= 25) {
      sentences.push(ph.fogEnters);
    } else if (fog0 && fog1 && fog2) {
      sentences.push(ph.fogAllWay);
    } else {
      const o0 = seg0.avgOpticalObstructionPercent;
      const o1 = seg1.avgOpticalObstructionPercent;
      const o2 = seg2.avgOpticalObstructionPercent;
      if (o1 - o0 >= 25 && o1 - o2 >= 25) {
        sentences.push(ph.skyClearToCloudyToClear);
      } else if (o0 - o1 >= 25 && o2 - o1 >= 25) {
        sentences.push(ph.skyCloudyToClearToCloudy);
      } else if (o2 - o0 >= 25) {
        sentences.push(ph.skyWorsens);
      } else if (o0 - o2 >= 25) {
        sentences.push(ph.skyImproves);
      } else if ((o0 + o1 + o2) / 3 < 28) {
        sentences.push(ph.stableClear);
      } else if ((o0 + o1 + o2) / 3 < 60) {
        sentences.push(ph.stablePartly);
      } else {
        sentences.push(ph.stableCloudy);
      }
    }
  } else {
    // Fuera del horizonte meteo (>9d): únicamente evolución lunar real
    if (seg0.moonAboveHorizonRatio >= 0.5 && seg2.moonAboveHorizonRatio < 0.4) {
      const dropEv = samples.find((e) => e.moon.position.altitudeDeg <= 0);
      sentences.push(ph.moonSetsEarly(formatLocalTime(dropEv?.timestampUtcMs ?? seg2.startUtcMs, lang)));
    } else if (seg0.moonAboveHorizonRatio < 0.4 && seg2.moonAboveHorizonRatio >= 0.5) {
      sentences.push(ph.moonRisesLater);
    } else if ((seg0.moonAboveHorizonRatio + seg1.moonAboveHorizonRatio + seg2.moonAboveHorizonRatio) / 3 >= 0.6) {
      sentences.push(ph.astroStableGood);
    } else {
      sentences.push(ph.astroLowMoon);
    }
  }

  // Prioridad crítica adicional si hay meteo real: avisar si la Luna se oculta en medio de la ruta
  if (hasRealWeather) {
    if (seg0.moonAboveHorizonRatio >= 0.5 && seg2.moonAboveHorizonRatio < 0.4) {
      const dropEv = samples.find((e) => e.moon.position.altitudeDeg <= 0);
      sentences.push(ph.moonSetsEarly(formatLocalTime(dropEv?.timestampUtcMs ?? seg2.startUtcMs, lang)));
    } else if (seg0.moonAboveHorizonRatio < 0.4 && seg2.moonAboveHorizonRatio >= 0.5 && sentences.length < 2) {
      sentences.push(ph.moonRisesLater);
    }

    // Confort extremo (solo si destaca de verdad y mantenemos brevedad)
    const minFL = Math.min(seg0.minFeelsLikeC, seg1.minFeelsLikeC, seg2.minFeelsLikeC);
    const maxWMs = Math.max(seg0.maxWindMs, seg1.maxWindMs, seg2.maxWindMs);
    const tailBits: string[] = [];
    if (minFL <= 3) {
      tailBits.push(ph.coldTail(formatTemperature(minFL, temperatureUnit)));
    }
    if (maxWMs * 3.6 >= 28) {
      tailBits.push(ph.windTail(formatWindSpeed(maxWMs, windUnit)));
    }
    if (tailBits.length > 0 && sentences.length < 2) {
      sentences.push(tailBits.join(' '));
    }
  }

  const briefText = sentences.slice(0, 2).join(' ');
  const expPrefix = `${v18.reportExpLabel}: ${experienceScore}/100 (${stabilityLabel})`;
  const cardBriefLine = hasRealWeather
    ? `${expPrefix} · ${briefText}`
    : `${expPrefix} · ${v18.reportAstroOnlyNote} · ${briefText}`;
  void v17;

  return {
    experienceScore,
    rawAverageScore,
    worstSegmentScore,
    stability,
    stabilityLabel,
    hasRealWeather,
    segments: [seg0, seg1, seg2],
    briefText,
    cardBriefLine,
  };
}
