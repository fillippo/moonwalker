import type { AppLanguage } from './translations';
import type { InstantRiskFactorId, InstantRiskLevel } from '@/core/utils/activityRiskMatrix';

export interface RiskGaugeStrings {
  readonly barTitle: string;
  readonly levelLabels: Readonly<Record<InstantRiskLevel, string>>;
  readonly levelLongLabels: Readonly<Record<InstantRiskLevel, string>>;
  readonly snowBonusShort: (pct: number) => string;
  readonly snowZoomNote: (basePct: number, totalPct: number) => string;
  readonly noWeatherChip: string;
  readonly noWeatherBody: string;
  readonly centerCaveatLine: string;
  readonly zoomTitle: string;
  readonly zoomDisclaimer: string;
  readonly freezingLevelLabel: string;
  readonly snowDepthLabel: string;
  readonly soilTempLabel: string;
  readonly summitTempLabel: string;
  readonly avalancheNotice: string;
  readonly avalancheBulletinLabel: string;
  readonly avalancheOpenOfficial: string;
  readonly avalancheDangerNames: Readonly<Record<1 | 2 | 3 | 4 | 5, string>>;
  readonly avalancheNoticeWithBulletin: string;
  readonly chipLabel: (id: InstantRiskFactorId, value?: number, tempFormatted?: string) => string;
  readonly factorDetail: (id: InstantRiskFactorId, value?: number, tempFormatted?: string) => string;
}

const ES: RiskGaugeStrings = {
  barTitle: 'RIESGO',
  levelLabels: { low: 'Bajo', caution: 'Mod.', high: 'Alto', critical: 'Crít.', partial: 'Parc.' },
  levelLongLabels: { low: 'Riesgo bajo', caution: 'Precaución', high: 'Riesgo alto', critical: 'Riesgo crítico', partial: 'Parcial (sin meteo)' },
  snowBonusShort: (pct) => `+${Math.round(pct)}% ❄`,
  snowZoomNote: (base, total) =>
    `Luz cielo: ${base}% · con reflejo de nieve: ~${total}% ref. Luna Llena. Con nubes o niebla puede producir luz plana sin relieve: lleva siempre frontal.`,
  noWeatherChip: 'Sin meteo · precaución',
  noWeatherBody: 'No podemos garantizar condiciones físicas sin previsión meteorológica real. Se marca riesgo parcial por precaución.',
  centerCaveatLine: 'Previsión tomada en el centro de la ruta; la cima o vertiente opuesta pueden variar.',
  zoomTitle: 'Riesgo estimado de la actividad',
  zoomDisclaimer: 'Estimación orientativa de condiciones físicas. La decisión final sobre salir, ritmo y equipo es siempre tuya.',
  freezingLevelLabel: 'Isoterma 0 °C',
  snowDepthLabel: 'Espesor de nieve',
  soilTempLabel: 'Temp. suelo (0 cm)',
  summitTempLabel: 'Temp. est. cima',
  avalancheNotice: 'No incluye boletín oficial de aludes (BPA) ni detecta máquinas pisanieves.',
  avalancheBulletinLabel: 'Boletín oficial de aludes',
  avalancheOpenOfficial: 'Ver boletín oficial',
  avalancheDangerNames: { 1: 'Débil', 2: 'Limitado', 3: 'Notable', 4: 'Fuerte', 5: 'Muy fuerte' },
  avalancheNoticeWithBulletin: 'Referencia del boletín oficial: consulta siempre el parte completo antes de salir. No detecta máquinas pisanieves.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Aludes ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Pend. aludes ~${v ?? 30}°`;
      case 'refreeze': return 'Sobrehelada / hielo';
      case 'summit_freeze': return `Cima ~${t ?? '0°'}`;
      case 'iso_cross': return `Isot. 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Luz plana / niebla';
      case 'canine_thermal': return 'Alerta térmica canina';
      case 'wet_slip': return 'Firme resbaladizo';
      case 'low_vis': return 'Baja visibilidad';
      case 'wind_cold': return `Viento ${v ?? '—'} km/h`;
      case 'darkness': return 'Poca luz natural';
      case 'severe_weather': return 'Clima severo';
      case 'no_weather': return 'Sin meteo · precaución';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Boletín oficial regional de aludes: grado ${v ?? '—'}/5 (${ES.avalancheDangerNames[(v as 1|2|3|4|5) ?? 3] ?? ''}).`;
      case 'avalanche_slope': return `Terreno compatible con aludes (~${v ?? 30}°). Consulta BPA oficial y lleva ARVA, pala y sonda.`;
      case 'refreeze': return 'Deshielo o humedad previa con bajada bajo 0 °C: posible costra o hielo azul.';
      case 'summit_freeze': return `En la cota máxima se estima ${t ?? '≤0°'} aunque la base parezca templada.`;
      case 'iso_cross': return `La isoterma 0 °C (~${v ?? '—'} m) cruza las cotas de la ruta (cambio a hielo/nieve dura).`;
      case 'flat_light': return 'Nubes bajas o niebla sobre nieve borran el relieve (efecto whiteout).';
      case 'canine_thermal': return 'Rango térmico exigente para perros de tiro (orientativo IFSS / °F+%H).';
      case 'wet_slip': return `Humedad o lluvia previa${v !== undefined ? ` (${v}%)` : ''}: riesgo de resbalar.`;
      case 'low_vis': return `Visibilidad reducida${v !== undefined ? ` (~${v} m)` : ''}: precaución en orientación.`;
      case 'wind_cold': return `Viento o frío intenso${v !== undefined ? ` (~${v} km/h)` : ''}: mayor pérdida térmica.`;
      case 'darkness': return `Luz natural baja${v !== undefined ? ` (${v}%)` : ''}: lleva frontal listo.`;
      case 'severe_weather': return 'Tormenta, nieve intensa o lluvia helada detectada en la previsión.';
      case 'no_weather': return 'Sin datos meteorológicos reales: precaución por falta de información.';
    }
  },
};

const CA: RiskGaugeStrings = {
  ...ES,
  barTitle: 'RISC',
  levelLabels: { low: 'Baix', caution: 'Mod.', high: 'Alt', critical: 'Crít.', partial: 'Parc.' },
  levelLongLabels: { low: 'Risc baix', caution: 'Precaució', high: 'Risc alt', critical: 'Risc crític', partial: 'Parcial (sense meteo)' },
  snowZoomNote: (base, total) =>
    `Llum cel: ${base}% · amb reflex de neu: ~${total}% ref. Lluna Plena. Amb núvols o boira pot generar llum plana: porta sempre frontal.`,
  noWeatherChip: 'Sense meteo · precaució',
  noWeatherBody: 'No podem garantir condicions físiques sense previsió meteorològica real. Es marca risc parcial per precaució.',
  centerCaveatLine: 'Previsió presa al centre de la ruta; el cim o vessant oposat poden variar.',
  zoomTitle: 'Risc estimat de l’activitat',
  zoomDisclaimer: 'Estimació orientativa de condicions físiques. La decisió final sobre sortir, ritme i equip és sempre teva.',
  snowDepthLabel: 'Gruix de neu',
  soilTempLabel: 'Temp. terra (0 cm)',
  summitTempLabel: 'Temp. est. cim',
  avalancheNotice: 'No inclou butlletí oficial d’allaus (BPA) ni detecta màquines trepitjaneus.',
  avalancheBulletinLabel: 'Butlletí oficial d’allaus',
  avalancheOpenOfficial: 'Veure butlletí oficial',
  avalancheDangerNames: { 1: 'Feble', 2: 'Limitat', 3: 'Marcat', 4: 'Fort', 5: 'Molt fort' },
  avalancheNoticeWithBulletin: 'Referència del butlletí oficial: consulta sempre el comunicat complet. No detecta màquines trepitjaneus.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Allaus ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Pend. allaus ~${v ?? 30}°`;
      case 'refreeze': return 'Regel / gel';
      case 'summit_freeze': return `Cim ~${t ?? '0°'}`;
      case 'iso_cross': return `Isot. 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Llum plana / boira';
      case 'canine_thermal': return 'Alerta tèrmica canina';
      case 'wet_slip': return 'Terreny relliscós';
      case 'low_vis': return 'Baixa visibilitat';
      case 'wind_cold': return `Vent ${v ?? '—'} km/h`;
      case 'darkness': return 'Poca llum natural';
      case 'severe_weather': return 'Temps sever';
      case 'no_weather': return 'Sense meteo · precaució';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Butlletí oficial regional d’allaus: grau ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Terreny compatible amb allaus (~${v ?? 30}°). Consulta BPA oficial i porta ARVA, pala i sonda.`;
      case 'refreeze': return 'Desglaç o humitat prèvia amb baixada sota 0 °C: possible crosta o gel.';
      case 'summit_freeze': return `A la cota màxima s’estima ${t ?? '≤0°'} encara que a baix sembli temperat.`;
      case 'iso_cross': return `La isoterma 0 °C (~${v ?? '—'} m) creua les cotes de la ruta.`;
      case 'flat_light': return 'Núvols baixos o boira sobre neu esborren el relleu (whiteout).';
      case 'canine_thermal': return 'Rang tèrmic exigent per a gossos de tir (orientatiu IFSS / °F+%H).';
      case 'wet_slip': return `Humitat o pluja prèvia${v !== undefined ? ` (${v}%)` : ''}: risc de relliscar.`;
      case 'low_vis': return `Visibilitat reduïda${v !== undefined ? ` (~${v} m)` : ''}: precaució en orientació.`;
      case 'wind_cold': return `Vent o fred intens${v !== undefined ? ` (~${v} km/h)` : ''}: més pèrdua tèrmica.`;
      case 'darkness': return `Llum natural baixa${v !== undefined ? ` (${v}%)` : ''}: porta frontal preparat.`;
      case 'severe_weather': return 'Tempesta, neu intensa o pluja gelada detectada.';
      case 'no_weather': return 'Sense dades meteorològiques reals: precaució per manca d’informació.';
    }
  },
};

const EN: RiskGaugeStrings = {
  barTitle: 'RISK',
  levelLabels: { low: 'Low', caution: 'Mod.', high: 'High', critical: 'Crit.', partial: 'Part.' },
  levelLongLabels: { low: 'Low risk', caution: 'Caution', high: 'High risk', critical: 'Critical risk', partial: 'Partial (no weather)' },
  snowBonusShort: (pct) => `+${Math.round(pct)}% ❄`,
  snowZoomNote: (base, total) =>
    `Sky light: ${base}% · with snow bounce: ~${total}% Full Moon ref. Under clouds/fog this can create flat light with zero relief—always carry a headlamp.`,
  noWeatherChip: 'No weather · caution',
  noWeatherBody: 'We cannot verify physical conditions without live weather data. Shown as partial risk out of precaution.',
  centerCaveatLine: 'Forecast sampled at route center; summit or opposite ridge may differ.',
  zoomTitle: 'Estimated activity risk',
  zoomDisclaimer: 'Advisory estimate of physical conditions. Final decision on going, pace, and gear is always yours.',
  freezingLevelLabel: 'Freezing level',
  snowDepthLabel: 'Snow depth',
  soilTempLabel: 'Ground temp (0 cm)',
  summitTempLabel: 'Est. summit temp',
  avalancheNotice: 'Does not include official avalanche bulletins or detect snowcats/winch cables.',
  avalancheBulletinLabel: 'Official avalanche bulletin',
  avalancheOpenOfficial: 'Open official bulletin',
  avalancheDangerNames: { 1: 'Low', 2: 'Moderate', 3: 'Considerable', 4: 'High', 5: 'Very high' },
  avalancheNoticeWithBulletin: 'Official bulletin reference: always read the full forecast before departure. Does not detect snowcats.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Avy ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Avy slope ~${v ?? 30}°`;
      case 'refreeze': return 'Refreeze / ice';
      case 'summit_freeze': return `Summit ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C lvl · ${v ?? '—'} m`;
      case 'flat_light': return 'Flat light / fog';
      case 'canine_thermal': return 'Dog thermal alert';
      case 'wet_slip': return 'Slippery trail';
      case 'low_vis': return 'Low visibility';
      case 'wind_cold': return `Wind ${v ?? '—'} km/h`;
      case 'darkness': return 'Low natural light';
      case 'severe_weather': return 'Severe weather';
      case 'no_weather': return 'No weather · caution';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Official regional avalanche bulletin: danger level ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Avalanche-angle terrain (~${v ?? 30}°). Check official bulletin and carry transceiver, shovel & probe.`;
      case 'refreeze': return 'Prior thaw/moisture followed by sub-zero temps: expect icy crust or blue ice.';
      case 'summit_freeze': return `Top elevation estimated at ${t ?? '≤0°'} even if start feels mild.`;
      case 'iso_cross': return `Freezing level (~${v ?? '—'} m) crosses the route elevation band.`;
      case 'flat_light': return 'Low clouds or fog over snow wipe out terrain relief (whiteout).';
      case 'canine_thermal': return 'Demanding thermal range for sled dogs (advisory IFSS / °F+%H).';
      case 'wet_slip': return `Moisture or prior rain${v !== undefined ? ` (${v}%)` : ''}: higher slip risk.`;
      case 'low_vis': return `Reduced visibility${v !== undefined ? ` (~${v} m)` : ''}: watch navigation.`;
      case 'wind_cold': return `Strong wind or cold${v !== undefined ? ` (~${v} km/h)` : ''}: faster heat loss.`;
      case 'darkness': return `Low natural light${v !== undefined ? ` (${v}%)` : ''}: keep headlamp ready.`;
      case 'severe_weather': return 'Storm, heavy snow, or freezing rain in forecast.';
      case 'no_weather': return 'No real weather data available: precaution due to missing information.';
    }
  },
};

const NO: RiskGaugeStrings = {
  ...EN,
  barTitle: 'RISIKO',
  levelLabels: { low: 'Lav', caution: 'Mod.', high: 'Høy', critical: 'Krit.', partial: 'Delv.' },
  levelLongLabels: { low: 'Lav risiko', caution: 'Varsom', high: 'Høy risiko', critical: 'Kritisk risiko', partial: 'Delvis (ingen værdata)' },
  snowZoomNote: (base, total) =>
    `Himmellys: ${base}% · med snørefleks: ~${total}% fullmåne-ref. Skyer/tåke kan gi flatt lys uten kontrast—ha alltid hodelykt.`,
  noWeatherChip: 'Uten værdata · varsom',
  noWeatherBody: 'Vi kan ikke garantere fysiske forhold uten værdata. Vises som delvis risiko for sikkerhets skyld.',
  centerCaveatLine: 'Værvarsel hentet ved rutens senter; topp eller motsatt side kan avvike.',
  zoomTitle: 'Estimert aktivitetsrisiko',
  zoomDisclaimer: 'Veiledende estimat av fysiske forhold. Endelig avgjørelse er alltid din.',
  freezingLevelLabel: 'Frysegrense (0 °C)',
  snowDepthLabel: 'Snødybde',
  soilTempLabel: 'Bakketemp. (0 cm)',
  summitTempLabel: 'Ansl. topptemp.',
  avalancheNotice: 'Inkluderer ikke offisielt skredvarsel (Varsom) eller tråkkemaskiner.',
  avalancheBulletinLabel: 'Offisielt skredvarsel',
  avalancheOpenOfficial: 'Åpne offisielt varsel',
  avalancheDangerNames: { 1: 'Liten', 2: 'Moderat', 3: 'Betydelig', 4: 'Stor', 5: 'Meget stor' },
  avalancheNoticeWithBulletin: 'Offisielt varsel som referanse: les alltid hele varselet før tur. Oppdager ikke tråkkemaskiner.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Skred ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Skredhelling ~${v ?? 30}°`;
      case 'refreeze': return 'Skare / is';
      case 'summit_freeze': return `Topp ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'Flatt lys / tåke';
      case 'canine_thermal': return 'Termisk hundevarsel';
      case 'wet_slip': return 'Glatt føre';
      case 'low_vis': return 'Dårlig sikt';
      case 'wind_cold': return `Vind ${v ?? '—'} km/h`;
      case 'darkness': return 'Lite naturlys';
      case 'severe_weather': return 'Alvorlig vær';
      case 'no_weather': return 'Uten værdata · varsom';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Offisielt regionalt skredvarsel: faregrad ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Skredterreng (~${v ?? 30}°). Sjekk Varsom og ta med sender/mottaker, spade og søkestang.`;
      case 'refreeze': return 'Tining/fukt fulgt av frost: fare for skare eller blankis.';
      case 'summit_freeze': return `Topphøyden er anslått til ${t ?? '≤0°'} selv om starten virker mild.`;
      case 'iso_cross': return `Frysegrensen (~${v ?? '—'} m) krysser rutens høydespenn.`;
      case 'flat_light': return 'Lave skyer eller tåke på snø gir flatt lys (whiteout).';
      case 'canine_thermal': return 'Krevende temperatur for trekkhunder (IFSS / °F+%H).';
      case 'wet_slip': return `Fukt eller tidligere regn${v !== undefined ? ` (${v}%)` : ''}: glatt.`;
      case 'low_vis': return `Redusert sikt${v !== undefined ? ` (~${v} m)` : ''}: følg GPS nøye.`;
      case 'wind_cold': return `Sterk vind eller kulde${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'darkness': return `Lite naturlys${v !== undefined ? ` (${v}%)` : ''}: bruk hodelykt.`;
      case 'severe_weather': return 'Uvær, kraftig snøfall eller underkjølt regn.';
      case 'no_weather': return 'Ingen ferske værdata: varsomhet ved manglende informasjon.';
    }
  },
};

const FR: RiskGaugeStrings = {
  ...EN,
  barTitle: 'RISQUE',
  levelLabels: { low: 'Bas', caution: 'Mod.', high: 'Élev.', critical: 'Crit.', partial: 'Part.' },
  levelLongLabels: { low: 'Risque bas', caution: 'Prudence', high: 'Risque élevé', critical: 'Risque critique', partial: 'Partiel (sans météo)' },
  snowZoomNote: (base, total) =>
    `Lumière ciel : ${base}% · rebond neige : ~${total}% réf. Pleine Lune. Nuages/brouillard = jour blanc : gardez une frontale.`,
  noWeatherChip: 'Sans météo · prudence',
  noWeatherBody: 'Conditions physiques non garanties sans météo réelle. Affiché en risque partiel par précaution.',
  centerCaveatLine: 'Prévision au centre de l’itinéraire ; le sommet ou l’autre versant peut différer.',
  zoomTitle: 'Risque estimé de l’activité',
  zoomDisclaimer: 'Estimation indicative des conditions physiques. La décision finale vous appartient toujours.',
  freezingLevelLabel: 'Isotherme 0 °C',
  snowDepthLabel: 'Hauteur de neige',
  soilTempLabel: 'Temp. sol (0 cm)',
  summitTempLabel: 'Temp. est. sommet',
  avalancheNotice: 'N’inclut pas le bulletin d’avalanches officiel ni la détection des dameuses.',
  avalancheBulletinLabel: 'Bulletin avalanches officiel',
  avalancheOpenOfficial: 'Voir le bulletin officiel',
  avalancheDangerNames: { 1: 'Faible', 2: 'Limité', 3: 'Marqué', 4: 'Fort', 5: 'Très fort' },
  avalancheNoticeWithBulletin: 'Référence du bulletin officiel : consultez toujours le BERA complet. Ne détecte pas les dameuses.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Aval. ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Pente aval. ~${v ?? 30}°`;
      case 'refreeze': return 'Regel / glace';
      case 'summit_freeze': return `Sommet ~${t ?? '0°'}`;
      case 'iso_cross': return `Iso 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Jour blanc / brume';
      case 'canine_thermal': return 'Alerte thermique chiens';
      case 'wet_slip': return 'Sol glissant';
      case 'low_vis': return 'Faible visibilité';
      case 'wind_cold': return `Vent ${v ?? '—'} km/h`;
      case 'darkness': return 'Faible lumière';
      case 'severe_weather': return 'Météo sévère';
      case 'no_weather': return 'Sans météo · prudence';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Bulletin d’avalanches officiel régional : risque ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Terrain avalancheux (~${v ?? 30}°). Consultez le BERA et emportez DVA, pelle et sonde.`;
      case 'refreeze': return 'Dégel ou humidité suivis de gel : risque de croûte ou glace.';
      case 'summit_freeze': return `Sommet estimé à ${t ?? '≤0°'} même si le départ paraît doux.`;
      case 'iso_cross': return `L’isotherme 0 °C (~${v ?? '—'} m) traverse les altitudes de la trace.`;
      case 'flat_light': return 'Nuages bas ou brouillard sur neige : perte du relief (jour blanc).';
      case 'canine_thermal': return 'Plage thermique exigeante pour chiens (IFSS / °F+%H).';
      case 'wet_slip': return `Humidité ou pluie${v !== undefined ? ` (${v}%)` : ''} : risque de glissade.`;
      case 'low_vis': return `Visibilité réduite${v !== undefined ? ` (~${v} m)` : ''} : attention à l’orientation.`;
      case 'wind_cold': return `Vent fort ou froid${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'darkness': return `Lumière naturelle faible${v !== undefined ? ` (${v}%)` : ''} : frontale prête.`;
      case 'severe_weather': return 'Orage, neige forte ou pluie verglaçante prévue.';
      case 'no_weather': return 'Aucune météo réelle : prudence par manque de données.';
    }
  },
};

const DE: RiskGaugeStrings = {
  ...EN,
  barTitle: 'RISIKO',
  levelLabels: { low: 'Tief', caution: 'Mit.', high: 'Hoch', critical: 'Krit.', partial: 'Teilw.' },
  levelLongLabels: { low: 'Geringes Risiko', caution: 'Vorsicht', high: 'Hohes Risiko', critical: 'Kritisches Risiko', partial: 'Teilweise (ohne Wetter)' },
  snowZoomNote: (base, total) =>
    `Himmelslicht: ${base}% · mit Schnee-Reflexion: ~${total}% Vollmond-Ref. Bei Nebel/Wolken diffuses Licht ohne Kontrast.`,
  noWeatherChip: 'Ohne Wetter · Vorsicht',
  noWeatherBody: 'Ohne echte Wetterdaten keine Gewähr. Aus Vorsicht als Teilrisiko markiert.',
  centerCaveatLine: 'Prognose im Routenzentrum; Gipfel oder Gegenhang können abweichen.',
  zoomTitle: 'Geschätztes Aktivitätsrisiko',
  zoomDisclaimer: 'Unverbindliche Schätzung physischer Bedingungen. Die letzte Entscheidung liegt bei dir.',
  freezingLevelLabel: 'Nullgradgrenze',
  snowDepthLabel: 'Schneehöhe',
  soilTempLabel: 'Bodentemp. (0 cm)',
  summitTempLabel: 'Gesch. Gipfeltemp.',
  avalancheNotice: 'Kein offizieller Lawinenlagebericht und keine Pistenraupen-Erkennung.',
  avalancheBulletinLabel: 'Offizieller Lawinenbericht',
  avalancheOpenOfficial: 'Offiziellen Bericht öffnen',
  avalancheDangerNames: { 1: 'Gering', 2: 'Mäßig', 3: 'Erheblich', 4: 'Groß', 5: 'Sehr groß' },
  avalancheNoticeWithBulletin: 'Referenz des offiziellen Berichts: vor dem Start stets vollständig lesen. Keine Pistenraupen-Erkennung.',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Lawine ${v ?? '—'}/5`;
      case 'avalanche_slope': return `Lawinenhang ~${v ?? 30}°`;
      case 'refreeze': return 'Wiedergefrieren / Eis';
      case 'summit_freeze': return `Gipfel ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'Flaches Licht / Nebel';
      case 'canine_thermal': return 'Hunde-Temperaturalarm';
      case 'wet_slip': return 'Rutschiger Weg';
      case 'low_vis': return 'Geringe Sicht';
      case 'wind_cold': return `Wind ${v ?? '—'} km/h`;
      case 'darkness': return 'Wenig Naturlicht';
      case 'severe_weather': return 'Unwetter';
      case 'no_weather': return 'Ohne Wetter · Vorsicht';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Offizieller regionaler Lawinenbericht: Gefahrenstufe ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Lawinengelände (~${v ?? 30}°). Lagebericht prüfen, LVS/Schaufel/Sonde mitnehmen.`;
      case 'refreeze': return 'Tauwetter/Nässe mit anschließender Kälte: Harschdeckel oder Eis.';
      case 'summit_freeze': return `Am höchsten Punkt ca. ${t ?? '≤0°'}, auch wenn es unten milder wirkt.`;
      case 'iso_cross': return `Nullgradgrenze (~${v ?? '—'} m) schneidet die Route.`;
      case 'flat_light': return 'Tiefe Wolken/Nebel über Schnee nehmen Kontrast (Whiteout).';
      case 'canine_thermal': return 'Anspruchsvoller Bereich für Schlittenhunde (IFSS / °F+%H).';
      case 'wet_slip': return `Nässe oder Regen${v !== undefined ? ` (${v}%)` : ''}: Rutschgefahr.`;
      case 'low_vis': return `Eingeschränkte Sicht${v !== undefined ? ` (~${v} m)` : ''}.`;
      case 'wind_cold': return `Starker Wind oder Kälte${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'darkness': return `Wenig Naturlicht${v !== undefined ? ` (${v}%)` : ''}: Stirnlampe bereithalten.`;
      case 'severe_weather': return 'Sturm, starker Schneefall oder Eisregen gemeldet.';
      case 'no_weather': return 'Fehlende Wetterdaten: Vorsicht aufgrund begrenzter Informationen.';
    }
  },
};

const ZH: RiskGaugeStrings = {
  ...EN,
  barTitle: '风险',
  levelLabels: { low: '低', caution: '中', high: '高', critical: '危', partial: '部分' },
  levelLongLabels: { low: '低风险', caution: '注意', high: '高风险', critical: '极高风险', partial: '部分（无天气）' },
  snowZoomNote: (base, total) =>
    `天空光：${base}% · 积雪反射后约 ${total}%（满月基准）。阴雾雪面易产生平光无起伏，请务必携带头灯。`,
  noWeatherChip: '无天气数据 · 谨慎',
  noWeatherBody: '缺乏实时天气数据时无法保证物理条件，出于安全考虑标记为部分风险。',
  centerCaveatLine: '天气取自路线中心点；山顶或背坡可能存在明显差异。',
  zoomTitle: '活动风险估算',
  zoomDisclaimer: '物理条件的参考估算，最终决策始终由您本人做出。',
  freezingLevelLabel: '零度层高度',
  snowDepthLabel: '积雪深度',
  soilTempLabel: '地表温度 (0 cm)',
  summitTempLabel: '山顶估算温度',
  avalancheNotice: '不包含官方雪崩公报，也无法检测压雪机。',
  avalancheBulletinLabel: '官方雪崩公报',
  avalancheOpenOfficial: '查看官方公报',
  avalancheDangerNames: { 1: '低', 2: '中', 3: '显著', 4: '高', 5: '极高' },
  avalancheNoticeWithBulletin: '官方公报仅供参考，出发前请查阅完整公报；无法检测压雪机。',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `雪崩 ${v ?? '—'}/5`;
      case 'avalanche_slope': return `雪崩坡 ~${v ?? 30}°`;
      case 'refreeze': return '再冻结/暗冰';
      case 'summit_freeze': return `山顶 ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return '平光/大雾';
      case 'canine_thermal': return '犬只温度警报';
      case 'wet_slip': return '路面湿滑';
      case 'low_vis': return '能见度低';
      case 'wind_cold': return `风速 ${v ?? '—'} km/h`;
      case 'darkness': return '自然光不足';
      case 'severe_weather': return '恶劣天气';
      case 'no_weather': return '无天气 · 谨慎';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `官方区域雪崩公报：危险等级 ${v ?? '—'}/5。`;
      case 'avalanche_slope': return `处于雪崩常见坡度（~${v ?? 30}°），请查官方公报并携带三件套。`;
      case 'refreeze': return '前期融雪或潮湿后降温至冰点以下，易形成冰壳或暗冰。';
      case 'summit_freeze': return `高海拔处估算约 ${t ?? '≤0°'}，即使起点看似温和。`;
      case 'iso_cross': return `零度层（~${v ?? '—'} m）穿过路线海拔区间。`;
      case 'flat_light': return '雪地低云或大雾会消除地形起伏（白化现象）。';
      case 'canine_thermal': return '雪橇犬温度条件偏严苛（IFSS / °F+%H 参考）。';
      case 'wet_slip': return `潮湿或前期降雨${v !== undefined ? ` (${v}%)` : ''}：谨防滑倒。`;
      case 'low_vis': return `能见度降低${v !== undefined ? ` (~${v} m)` : ''}。`;
      case 'wind_cold': return `强风或低温${v !== undefined ? ` (~${v} km/h)` : ''}。`;
      case 'darkness': return `自然光较弱${v !== undefined ? ` (${v}%)` : ''}：请备好头灯。`;
      case 'severe_weather': return '预报有雷暴、强降雪或冻雨。';
      case 'no_weather': return '缺少实时天气数据：请谨慎判断。';
    }
  },
};

const JA: RiskGaugeStrings = {
  ...EN,
  barTitle: 'リスク',
  levelLabels: { low: '低', caution: '中', high: '高', critical: '危', partial: '一部' },
  levelLongLabels: { low: '低リスク', caution: '注意', high: '高リスク', critical: '重大リスク', partial: '一部（気象なし）' },
  snowZoomNote: (base, total) =>
    `空光: ${base}% · 雪面反射込み: 約${total}%（満月基準）。雲や霧では凹凸が消えるため必ずヘッドライトを携行。`,
  noWeatherChip: '気象なし · 要注意',
  noWeatherBody: '実測気象データがないため物理条件を保証できず、安全側で一部リスクとして表示しています。',
  centerCaveatLine: '予報はルート中心地点のものです。山頂や裏斜面では異なる場合があります。',
  zoomTitle: '推定アクティビティリスク',
  zoomDisclaimer: '物理条件の参考推定です。最終判断は常にユーザーご自身が行ってください。',
  freezingLevelLabel: '0℃ 高度',
  snowDepthLabel: '積雪深',
  soilTempLabel: '地表面温度 (0 cm)',
  summitTempLabel: '山頂推定気温',
  avalancheNotice: '公式雪崩情報や圧雪車の検知は含まれません。',
  avalancheBulletinLabel: '公式雪崩情報',
  avalancheOpenOfficial: '公式情報を開く',
  avalancheDangerNames: { 1: '低', 2: '中', 3: 'かなり高', 4: '高', 5: '極めて高' },
  avalancheNoticeWithBulletin: '公式情報の参考表示です。出発前に必ず全文を確認してください。圧雪車は検知しません。',
  chipLabel: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `雪崩 ${v ?? '—'}/5`;
      case 'avalanche_slope': return `雪崩斜面 ~${v ?? 30}°`;
      case 'refreeze': return '再凍結 / 氷';
      case 'summit_freeze': return `山頂 ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'フラット光 / 霧';
      case 'canine_thermal': return '犬ぞり温度警報';
      case 'wet_slip': return '滑りやすい路面';
      case 'low_vis': return '視界不良';
      case 'wind_cold': return `風 ${v ?? '—'} km/h`;
      case 'darkness': return '自然光不足';
      case 'severe_weather': return '悪天候';
      case 'no_weather': return '気象なし · 注意';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `公式地域の雪崩情報：危険度 ${v ?? '—'}/5。`;
      case 'avalanche_slope': return `雪崩発生しやすい斜度 (~${v ?? 30}°)。公式情報を確認しビーコン・スコップ・プローブを携行。`;
      case 'refreeze': return '融解や湿気の後の氷点下：アイスバーンやクラストの恐れ。';
      case 'summit_freeze': return `起点が穏やかでも山頂付近は ${t ?? '≤0°'} と推定されます。`;
      case 'iso_cross': return `0℃高度 (~${v ?? '—'} m) がルート標高帯と交差します。`;
      case 'flat_light': return '雪面の低雲・霧により起伏が見えにくいホワイトアウト状態。';
      case 'canine_thermal': return 'そり犬にとって厳しい温度帯（IFSS / °F+%H 目安）。';
      case 'wet_slip': return `湿気・降雨${v !== undefined ? ` (${v}%)` : ''}：滑落注意。`;
      case 'low_vis': return `視程低下${v !== undefined ? ` (~${v} m)` : ''}。`;
      case 'wind_cold': return `強風または低温${v !== undefined ? ` (~${v} km/h)` : ''}。`;
      case 'darkness': return `自然光が低い${v !== undefined ? ` (${v}%)` : ''}：ライト準備を。`;
      case 'severe_weather': return '嵐・大雪・着氷性降雨の予報あり。';
      case 'no_weather': return '実測気象データ不足のため安全側で注意表示中。';
    }
  },
};

const MAP: Record<AppLanguage, RiskGaugeStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  no: NO,
  fr: FR,
  de: DE,
  zh: ZH,
  ja: JA,
};

export function getRiskGaugeStrings(lang: AppLanguage): RiskGaugeStrings {
  return MAP[lang] ?? ES;
}
