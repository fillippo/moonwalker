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
  readonly daylightRiskNote: string;
  readonly twilightRiskNote: string;
  readonly surfaceHintNote: (
    hint: 'dew' | 'mud_patchy' | 'mud_widespread' | 'rain_active' | 'ice_patchy' | 'ice_widespread',
    lowLightCaveat?: boolean,
  ) => string;
  readonly freezingLevelLabel: string;
  readonly snowDepthLabel: string;
  readonly snowFresh24hLabel: string;
  readonly snowDelta24hLabel: string;
  readonly snowRefElevationLabel: (elevM: number) => string;
  readonly snowDepthChip: (depthCm: number, freshCm?: number) => string;
  readonly noSnowHereChip: (refElevM?: number) => string;
  readonly noSnowBaseHighPeakChip: (baseM: number, peakM: number) => string;
  readonly noSnowOfflineNote: string;
  readonly snowForcedNote: string;
  readonly snowForceEnableBtn: string;
  readonly snowForceDisableBtn: string;
  readonly marineWaveLabel: string;
  readonly marineSeaTempLabel: string;
  readonly marineCurrentLabel: string;
  readonly marineNoDataChip: string;
  readonly marineOfflineNote: string;
  readonly marineRadarNotice: string;
  readonly marineBonusShort: (pct: number) => string;
  readonly marineMoonPathNote: (bonusPct: number) => string;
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
  daylightRiskNote: 'Evaluación diurna: basada únicamente en terreno, meteorología y mar (sin factores nocturnos ni frontal).',
  twilightRiskNote: 'Crepúsculo civil: luz solar residual; riesgo dominado por terreno, meteo y transición a la noche.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'Sin lluvia reciente: posible rocío puntual en hierba o roca lisa.'
        : h === 'mud_patchy'
          ? 'Lluvia reciente: posibles charcos o barro puntual.'
          : h === 'mud_widespread'
            ? 'Lluvia acumulada notable: firme muy húmedo, charcos y barro generalizado.'
            : h === 'rain_active'
              ? 'Lluvia activa: firme mojado y resbaladizo en general.'
              : h === 'ice_patchy'
                ? 'Hielo puntual probable en umbrías, charcos o zonas húmedas.'
                : 'Posible hielo o costra generalizada por humedad/nieve previa y helada.';
    return lowLight
      ? `${base} De noche y con poca luz cuesta más distinguirlos y esquivarlos a tiempo.`
      : base;
  },
  freezingLevelLabel: 'Isoterma 0 °C',
  snowDepthLabel: 'Espesor de nieve',
  snowFresh24hLabel: 'Nieve nueva (24 h)',
  snowDelta24hLabel: 'Variación espesor (24 h)',
  snowRefElevationLabel: (m) => `ref. ~${m} m`,
  snowDepthChip: (depthCm, freshCm) =>
    depthCm >= 5
      ? `❄ ${depthCm} cm${freshCm && freshCm >= 1 ? ` (+${Math.round(freshCm)} · 24h)` : ''}`
      : `❄ +${Math.round(freshCm ?? 0)} cm · 24h`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `No consta nieve acumulada (~${m} m) · reflejo desactivado`
      : 'No consta nieve acumulada · reflejo desactivado',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `Sin nieve en base (~${baseM} m) · posible en cima (~${peakM} m)`,
  noSnowOfflineNote: 'Sin datos de espesor de nieve (offline): se respeta tu ajuste de nieve.',
  snowForcedNote: 'Modo nieve forzado manualmente (el modelo no indica nieve acumulada en esta celda).',
  snowForceEnableBtn: 'Hay nieve en mi cota (activar reflejo)',
  snowForceDisableBtn: 'Usar dato real (sin nieve)',
  marineWaveLabel: 'Oleaje',
  marineSeaTempLabel: 'Temp. del agua',
  marineCurrentLabel: 'Corriente marina',
  marineNoDataChip: 'Sin datos marítimos aquí · reflejo marino desactivado',
  marineOfflineNote: 'Sin datos marítimos (offline): consulta parte marítimo oficial.',
  marineRadarNotice: 'Sin cartografía náutica ni AIS · usa carta y radar oficiales.',
  marineBonusShort: (pct) => `+${Math.round(pct)}% 〰`,
  marineMoonPathNote: (pct) => `Reflejo sobre el agua («camino de plata»): +${Math.round(pct)}% direccional hacia la Luna.`,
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
      case 'rain_on_snow': return 'Lluvia sobre nieve';
      case 'marine_waves': return `Oleaje ${v ?? '—'} m`;
      case 'cold_water': return `Agua fría ${v ?? '—'} °C`;
      case 'marine_current': return `Corriente ${v ?? '—'} kn`;
      case 'refreeze': return 'Sobrehelada / hielo';
      case 'summit_freeze': return `Cima ~${t ?? '0°'}`;
      case 'iso_cross': return `Isot. 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Luz plana / niebla';
      case 'canine_thermal': return 'Alerta térmica canina';
      case 'wet_slip': return 'Firme resbaladizo';
      case 'low_vis': return 'Baja visibilidad';
      case 'wind_cold': return `Viento ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Presión ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return 'Poca luz natural';
      case 'severe_weather': return 'Clima severo';
      case 'no_weather': return 'Sin meteo · precaución';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Boletín oficial regional de aludes: grado ${v ?? '—'}/5 (${ES.avalancheDangerNames[(v as 1|2|3|4|5) ?? 3] ?? ''}).`;
      case 'avalanche_slope': return `Terreno compatible con aludes (~${v ?? 30}°). Consulta BPA oficial y lleva ARVA, pala y sonda.`;
      case 'rain_on_snow': return `Lluvia reciente sobre nieve${v !== undefined ? ` (~${v} cm)` : ''}: manto inestable y posible placa helada al bajar la temperatura.`;
      case 'marine_waves': return `Oleaje significativo${v !== undefined ? ` (~${v} m)` : ''}: precaución en kayak, SUP o embarcación pequeña.`;
      case 'cold_water': return `Agua superficial fría${v !== undefined ? ` (~${v} °C)` : ''}: riesgo de hipotermia en caso de caída o vuelco.`;
      case 'marine_current': return `Corriente marina destacada${v !== undefined ? ` (~${v} kn)` : ''}: planifica deriva y regreso.`;
      case 'refreeze': return 'Deshielo o humedad previa con bajada bajo 0 °C: posible costra o hielo azul.';
      case 'summit_freeze': return `En la cota máxima se estima ${t ?? '≤0°'} aunque la base parezca templada.`;
      case 'iso_cross': return `La isoterma 0 °C (~${v ?? '—'} m) cruza las cotas de la ruta (cambio a hielo/nieve dura).`;
      case 'flat_light': return 'Nubes bajas o niebla sobre nieve borran el relieve (efecto whiteout).';
      case 'canine_thermal': return 'Rango térmico exigente para perros de tiro (orientativo IFSS / °F+%H).';
      case 'wet_slip': return `Humedad / firme húmedo${v !== undefined ? ` (HR ${v}%)` : ''}: riesgo variable según luz y lluvia previa.`;
      case 'low_vis': return `Visibilidad reducida${v !== undefined ? ` (~${v} m)` : ''}: precaución en orientación.`;
      case 'wind_cold': return `Viento o frío intenso${v !== undefined ? ` (~${v} km/h)` : ''}: mayor pérdida térmica.`;
      case 'pressure_drop': return `Caída rápida de presión${v !== undefined ? ` (${v} hPa/3h)` : ''}: posible llegada de frente o cambio de viento.`;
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
  daylightRiskNote: 'Avaluació diürna: basada només en terreny, meteorologia i mar (sense factors nocturns ni frontal).',
  twilightRiskNote: 'Crepuscle civil: llum solar residual; risc dominat per terreny, meteo i transició a la nit.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'Sense pluja recent: possible rosada puntual en herba o roca llisa.'
        : h === 'mud_patchy'
          ? 'Pluja recent: possibles bassals o fang puntual.'
          : h === 'mud_widespread'
            ? 'Pluja acumulada notable: ferm molt humit, bassals i fang generalitzat.'
            : h === 'rain_active'
              ? 'Pluja activa: ferm mullat i relliscós en general.'
              : h === 'ice_patchy'
                ? 'Gel puntual probable en obagues, bassals o zones humides.'
                : 'Possible gel o crosta generalitzada per humitat/neu prèvia i glaçada.';
    return lowLight
      ? `${base} De nit i amb poca llum costa més distingir-los i esquivar-los a temps.`
      : base;
  },
  snowDepthLabel: 'Gruix de neu',
  snowFresh24hLabel: 'Neu nova (24 h)',
  snowDelta24hLabel: 'Variació gruix (24 h)',
  snowRefElevationLabel: (m) => `ref. ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `No consta neu acumulada (~${m} m) · reflex desactivat`
      : 'No consta neu acumulada · reflex desactivat',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `Sense neu a la base (~${baseM} m) · possible al cim (~${peakM} m)`,
  noSnowOfflineNote: 'Sense dades de gruix de neu (offline): es respecta el teu ajust.',
  snowForcedNote: 'Mode neu forçat manualment (el model no indica neu acumulada aquí).',
  snowForceEnableBtn: 'Hi ha neu a la meva cota (activar reflex)',
  snowForceDisableBtn: 'Usar dada real (sense neu)',
  marineWaveLabel: 'Onatge',
  marineSeaTempLabel: 'Temp. de l’aigua',
  marineCurrentLabel: 'Corrent marí',
  marineNoDataChip: 'Sense dades marítimes aquí · reflex marí desactivat',
  marineOfflineNote: 'Sense dades marítimes (offline): consulta comunicat oficial.',
  marineRadarNotice: 'Sense cartografia nàutica ni AIS · usa carta i radar oficials.',
  marineMoonPathNote: (pct) => `Reflex sobre l’aigua (camí de plata): +${Math.round(pct)}% direccional cap a la Lluna.`,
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
      case 'rain_on_snow': return 'Pluja sobre neu';
      case 'marine_waves': return `Onatge ${v ?? '—'} m`;
      case 'cold_water': return `Aigua freda ${v ?? '—'} °C`;
      case 'marine_current': return `Corrent ${v ?? '—'} kn`;
      case 'refreeze': return 'Regel / gel';
      case 'summit_freeze': return `Cim ~${t ?? '0°'}`;
      case 'iso_cross': return `Isot. 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Llum plana / boira';
      case 'canine_thermal': return 'Alerta tèrmica canina';
      case 'wet_slip': return 'Terreny relliscós';
      case 'low_vis': return 'Baixa visibilitat';
      case 'wind_cold': return `Vent ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Pressió ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return 'Poca llum natural';
      case 'severe_weather': return 'Temps sever';
      case 'no_weather': return 'Sense meteo · precaució';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Butlletí oficial regional d’allaus: grau ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Terreny compatible amb allaus (~${v ?? 30}°). Consulta BPA oficial i porta ARVA, pala i sonda.`;
      case 'rain_on_snow': return `Pluja recent sobre neu${v !== undefined ? ` (~${v} cm)` : ''}: mantell inestable i possible placa gelada.`;
      case 'marine_waves': return `Onatge significatiu${v !== undefined ? ` (~${v} m)` : ''}: precaució en caiac, SUP o barca petita.`;
      case 'cold_water': return `Aigua freda${v !== undefined ? ` (~${v} °C)` : ''}: risc d’hipotèrmia en cas de caiguda.`;
      case 'marine_current': return `Corrent marí notable${v !== undefined ? ` (~${v} kn)` : ''}: preveu deriva i tornada.`;
      case 'refreeze': return 'Desglaç o humitat prèvia amb baixada sota 0 °C: possible crosta o gel.';
      case 'summit_freeze': return `A la cota màxima s’estima ${t ?? '≤0°'} encara que a baix sembli temperat.`;
      case 'iso_cross': return `La isoterma 0 °C (~${v ?? '—'} m) creua les cotes de la ruta.`;
      case 'flat_light': return 'Núvols baixos o boira sobre neu esborren el relleu (whiteout).';
      case 'canine_thermal': return 'Rang tèrmic exigent per a gossos de tir (orientatiu IFSS / °F+%H).';
      case 'wet_slip': return `Humitat / terreny humit${v !== undefined ? ` (HR ${v}%)` : ''}: risc variable segons llum i pluja prèvia.`;
      case 'low_vis': return `Visibilitat reduïda${v !== undefined ? ` (~${v} m)` : ''}: precaució en orientació.`;
      case 'wind_cold': return `Vent o fred intens${v !== undefined ? ` (~${v} km/h)` : ''}: més pèrdua tèrmica.`;
      case 'pressure_drop': return `Baixada ràpida de pressió${v !== undefined ? ` (${v} hPa/3h)` : ''}: possible canvi de temps o vent.`;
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
  daylightRiskNote: 'Daytime assessment: based solely on terrain, weather and sea conditions (no night or headlamp factors).',
  twilightRiskNote: 'Civil twilight: residual daylight; risk driven by terrain, weather and upcoming nightfall.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'No recent rain: possible light dew on grass or smooth rock.'
        : h === 'mud_patchy'
          ? 'Recent rain: expect patchy puddles or localized mud.'
          : h === 'mud_widespread'
            ? 'Significant recent rain: wet ground with widespread mud and puddles.'
            : h === 'rain_active'
              ? 'Active rain: wet, slippery ground overall.'
              : h === 'ice_patchy'
                ? 'Patchy ice likely in shaded hollows, puddles or damp spots.'
                : 'Widespread ice or refrozen crust possible after prior moisture/snow.';
    return lowLight
      ? `${base} In low night light, slick spots are harder to spot and avoid in time.`
      : base;
  },
  freezingLevelLabel: 'Freezing level',
  snowDepthLabel: 'Snow depth',
  snowFresh24hLabel: 'Fresh snow (24h)',
  snowDelta24hLabel: 'Depth change (24h)',
  snowRefElevationLabel: (m) => `ref. ~${m} m`,
  snowDepthChip: (depthCm, freshCm) =>
    depthCm >= 5
      ? `❄ ${depthCm} cm${freshCm && freshCm >= 1 ? ` (+${Math.round(freshCm)} · 24h)` : ''}`
      : `❄ +${Math.round(freshCm ?? 0)} cm · 24h`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `No snowpack detected (~${m} m) · bounce disabled`
      : 'No snowpack detected · bounce disabled',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `No snow at base (~${baseM} m) · possible near peak (~${peakM} m)`,
  noSnowOfflineNote: 'Snow-depth data unavailable (offline): keeping your snow setting.',
  snowForcedNote: 'Snow bounce forced manually (model reports no snowpack in this cell).',
  snowForceEnableBtn: 'There is snow at my elevation (enable bounce)',
  snowForceDisableBtn: 'Use model data (no snow)',
  marineWaveLabel: 'Wave height',
  marineSeaTempLabel: 'Water temp',
  marineCurrentLabel: 'Current',
  marineNoDataChip: 'No marine data here · water bounce disabled',
  marineOfflineNote: 'Marine data unavailable (offline): check official sea forecast.',
  marineRadarNotice: 'No nautical charts or AIS · use official charts and radar.',
  marineBonusShort: (pct) => `+${Math.round(pct)}% 〰`,
  marineMoonPathNote: (pct) => `Moon path glitter on water: +${Math.round(pct)}% directional boost toward the Moon.`,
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
      case 'rain_on_snow': return 'Rain on snow';
      case 'marine_waves': return `Waves ${v ?? '—'} m`;
      case 'cold_water': return `Cold water ${v ?? '—'} °C`;
      case 'marine_current': return `Current ${v ?? '—'} kn`;
      case 'refreeze': return 'Refreeze / ice';
      case 'summit_freeze': return `Summit ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C lvl · ${v ?? '—'} m`;
      case 'flat_light': return 'Flat light / fog';
      case 'canine_thermal': return 'Dog thermal alert';
      case 'wet_slip': return 'Slippery trail';
      case 'low_vis': return 'Low visibility';
      case 'wind_cold': return `Wind ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Pressure ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return 'Low natural light';
      case 'severe_weather': return 'Severe weather';
      case 'no_weather': return 'No weather · caution';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Official regional avalanche bulletin: danger level ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Avalanche-angle terrain (~${v ?? 30}°). Check official bulletin and carry transceiver, shovel & probe.`;
      case 'rain_on_snow': return `Recent rain on snow${v !== undefined ? ` (~${v} cm)` : ''}: unstable snowpack and icy crust risk as temps drop.`;
      case 'marine_waves': return `Significant wave height${v !== undefined ? ` (~${v} m)` : ''}: caution for kayaks, SUPs or small craft.`;
      case 'cold_water': return `Cold surface water${v !== undefined ? ` (~${v} °C)` : ''}: hypothermia risk if capsized.`;
      case 'marine_current': return `Notable sea current${v !== undefined ? ` (~${v} kn)` : ''}: plan drift and return.`;
      case 'refreeze': return 'Prior thaw/moisture followed by sub-zero temps: expect icy crust or blue ice.';
      case 'summit_freeze': return `Top elevation estimated at ${t ?? '≤0°'} even if start feels mild.`;
      case 'iso_cross': return `Freezing level (~${v ?? '—'} m) crosses the route elevation band.`;
      case 'flat_light': return 'Low clouds or fog over snow wipe out terrain relief (whiteout).';
      case 'canine_thermal': return 'Demanding thermal range for sled dogs (advisory IFSS / °F+%H).';
      case 'wet_slip': return `Moisture / damp ground${v !== undefined ? ` (RH ${v}%)` : ''}: depends on prior rain and light.`;
      case 'low_vis': return `Reduced visibility${v !== undefined ? ` (~${v} m)` : ''}: watch navigation.`;
      case 'wind_cold': return `Strong wind or cold${v !== undefined ? ` (~${v} km/h)` : ''}: faster heat loss.`;
      case 'pressure_drop': return `Rapid pressure drop${v !== undefined ? ` (${v} hPa/3h)` : ''}: possible approaching front or wind shift.`;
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
  daylightRiskNote: 'Dagtidsvurdering: kun basert på terreng, vær og sjø (uten nattfaktorer eller hodelykt).',
  twilightRiskNote: 'Skumring: noe dagslys gjenstår; risiko styrt av terreng, vær og overgang til natt.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'Ingen nylig nedbør: mulig lett dugg på gress eller glatt stein.'
        : h === 'mud_patchy'
          ? 'Nylig nedbør: lokale pytter eller gjørme mulig.'
          : h === 'mud_widespread'
            ? 'Mye nedbør siste 24 t: vått føre, pytter og utbredt gjørme.'
            : h === 'rain_active'
              ? 'Aktivt regn: vått og glatt føre generelt.'
              : h === 'ice_patchy'
                ? 'Lokal is sannsynlig i skyggefulle partier og pytter.'
                : 'Utbredt is eller skare mulig etter fukt/snø og frost.';
    return lowLight
      ? `${base} I lite nattlys er glatte partier vanskeligere å oppdage i tide.`
      : base;
  },
  freezingLevelLabel: 'Frysegrense (0 °C)',
  snowDepthLabel: 'Snødybde',
  snowFresh24hLabel: 'Nysnø (24 t)',
  snowDelta24hLabel: 'Endring (24 t)',
  snowRefElevationLabel: (m) => `ref. ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `Ingen snødekke funnet (~${m} m) · refleks av`
      : 'Ingen snødekke funnet · refleks av',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `Bar bakke nederst (~${baseM} m) · mulig snø på topp (~${peakM} m)`,
  noSnowOfflineNote: 'Ingen snødybdedata (offline): beholder valget ditt.',
  snowForcedNote: 'Snørefleks aktivert manuelt (modellen viser ingen snø her).',
  snowForceEnableBtn: 'Det er snø i min høyde (aktiver refleks)',
  snowForceDisableBtn: 'Bruk modelldata (ingen snø)',
  marineWaveLabel: 'Bølgehøyde',
  marineSeaTempLabel: 'Vanntemp.',
  marineCurrentLabel: 'Strøm',
  marineNoDataChip: 'Ingen havdata her · vannrefleks av',
  marineOfflineNote: 'Ingen havdata (offline): sjekk offisielt sjøvarsel.',
  marineRadarNotice: 'Ingen sjøkart eller AIS · bruk offisielle kart og radar.',
  marineMoonPathNote: (pct) => `Månesti på vannet: +${Math.round(pct)}% retningsbestemt lys mot Månen.`,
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
      case 'rain_on_snow': return 'Regn på snø';
      case 'marine_waves': return `Bølger ${v ?? '—'} m`;
      case 'cold_water': return `Kaldt vann ${v ?? '—'} °C`;
      case 'marine_current': return `Strøm ${v ?? '—'} kn`;
      case 'refreeze': return 'Skare / is';
      case 'summit_freeze': return `Topp ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'Flatt lys / tåke';
      case 'canine_thermal': return 'Termisk hundevarsel';
      case 'wet_slip': return 'Glatt føre';
      case 'low_vis': return 'Dårlig sikt';
      case 'wind_cold': return `Vind ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Trykk ${v !== undefined ? `${v} hPa/3t` : '↘'}`;
      case 'darkness': return 'Lite naturlys';
      case 'severe_weather': return 'Alvorlig vær';
      case 'no_weather': return 'Uten værdata · varsom';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Offisielt regionalt skredvarsel: faregrad ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Skredterreng (~${v ?? 30}°). Sjekk Varsom og ta med sender/mottaker, spade og søkestang.`;
      case 'rain_on_snow': return `Nylig regn på snø${v !== undefined ? ` (~${v} cm)` : ''}: ustabil snø og fare for skare/is.`;
      case 'marine_waves': return `Signifikant bølgehøyde${v !== undefined ? ` (~${v} m)` : ''}: varsom i kajakk/småbåt.`;
      case 'cold_water': return `Kaldt overflatevann${v !== undefined ? ` (~${v} °C)` : ''}: hypotermifare ved velt.`;
      case 'marine_current': return `Sterk strøm${v !== undefined ? ` (~${v} kn)` : ''}: ta høyde for avdrift.`;
      case 'refreeze': return 'Tining/fukt fulgt av frost: fare for skare eller blankis.';
      case 'summit_freeze': return `Topphøyden er anslått til ${t ?? '≤0°'} selv om starten virker mild.`;
      case 'iso_cross': return `Frysegrensen (~${v ?? '—'} m) krysser rutens høydespenn.`;
      case 'flat_light': return 'Lave skyer eller tåke på snø gir flatt lys (whiteout).';
      case 'canine_thermal': return 'Krevende temperatur for trekkhunder (IFSS / °F+%H).';
      case 'wet_slip': return `Fukt / vått føre${v !== undefined ? ` (RH ${v}%)` : ''}: avhenger av regn og lys.`;
      case 'low_vis': return `Redusert sikt${v !== undefined ? ` (~${v} m)` : ''}: følg GPS nøye.`;
      case 'wind_cold': return `Sterk vind eller kulde${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'pressure_drop': return `Raskt trykkfall${v !== undefined ? ` (${v} hPa/3t)` : ''}: mulig væromslag eller vindskifte.`;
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
  daylightRiskNote: 'Évaluation de jour : basée uniquement sur le terrain, la météo et la mer (sans facteurs nocturnes ni frontale).',
  twilightRiskNote: 'Crépuscule civil : lumière résiduelle ; risque lié au terrain, à la météo et à la tombée de la nuit.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'Pas de pluie récente : rosée légère possible sur herbe ou roche lisse.'
        : h === 'mud_patchy'
          ? 'Pluie récente : flaques ou boue ponctuelles possibles.'
          : h === 'mud_widespread'
            ? 'Cumul de pluie notable : sol très humide, flaques et boue étendue.'
            : h === 'rain_active'
              ? 'Pluie active : sol mouillé et glissant en général.'
              : h === 'ice_patchy'
                ? 'Verglas ponctuel probable à l’ombre ou dans les flaques.'
                : 'Glace ou croûte étendue possible après humidité/neige et gel.';
    return lowLight
      ? `${base} De nuit avec peu de lumière, ces zones se repèrent moins bien à temps.`
      : base;
  },
  freezingLevelLabel: 'Isotherme 0 °C',
  snowDepthLabel: 'Hauteur de neige',
  snowFresh24hLabel: 'Neige fraîche (24 h)',
  snowDelta24hLabel: 'Variation (24 h)',
  snowRefElevationLabel: (m) => `réf. ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `Pas de neige détectée (~${m} m) · rebond désactivé`
      : 'Pas de neige détectée · rebond désactivé',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `Sans neige en bas (~${baseM} m) · possible au sommet (~${peakM} m)`,
  noSnowOfflineNote: 'Données de neige indisponibles (hors ligne) : réglage conservé.',
  snowForcedNote: 'Rebond neige forcé manuellement (le modèle ne signale aucune neige ici).',
  snowForceEnableBtn: 'Neige présente à mon altitude (activer rebond)',
  snowForceDisableBtn: 'Utiliser les données réelles (sans neige)',
  marineWaveLabel: 'Houle / vagues',
  marineSeaTempLabel: 'Temp. de l’eau',
  marineCurrentLabel: 'Courant',
  marineNoDataChip: 'Aucune donnée marine ici · reflet désactivé',
  marineOfflineNote: 'Données marines indisponibles (hors ligne).',
  marineRadarNotice: 'Sans cartes nautiques ni AIS · utilisez cartes et radar officiels.',
  marineMoonPathNote: (pct) => `Reflet lunaire sur l’eau : +${Math.round(pct)}% directionnel vers la Lune.`,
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
      case 'rain_on_snow': return 'Pluie sur neige';
      case 'marine_waves': return `Vagues ${v ?? '—'} m`;
      case 'cold_water': return `Eau froide ${v ?? '—'} °C`;
      case 'marine_current': return `Courant ${v ?? '—'} kn`;
      case 'refreeze': return 'Regel / glace';
      case 'summit_freeze': return `Sommet ~${t ?? '0°'}`;
      case 'iso_cross': return `Iso 0° · ${v ?? '—'} m`;
      case 'flat_light': return 'Jour blanc / brume';
      case 'canine_thermal': return 'Alerte thermique chiens';
      case 'wet_slip': return 'Sol glissant';
      case 'low_vis': return 'Faible visibilité';
      case 'wind_cold': return `Vent ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Pression ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return 'Faible lumière';
      case 'severe_weather': return 'Météo sévère';
      case 'no_weather': return 'Sans météo · prudence';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Bulletin d’avalanches officiel régional : risque ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Terrain avalancheux (~${v ?? 30}°). Consultez le BERA et emportez DVA, pelle et sonde.`;
      case 'rain_on_snow': return `Pluie récente sur neige${v !== undefined ? ` (~${v} cm)` : ''} : manteau instable et risque de croûte glacée.`;
      case 'marine_waves': return `Hauteur significative${v !== undefined ? ` (~${v} m)` : ''} : prudence en kayak/SUP.`;
      case 'cold_water': return `Eau froide${v !== undefined ? ` (~${v} °C)` : ''} : risque d’hypothermie en cas de chute.`;
      case 'marine_current': return `Courant notable${v !== undefined ? ` (~${v} kn)` : ''} : anticipez la dérive.`;
      case 'refreeze': return 'Dégel ou humidité suivis de gel : risque de croûte ou glace.';
      case 'summit_freeze': return `Sommet estimé à ${t ?? '≤0°'} même si le départ paraît doux.`;
      case 'iso_cross': return `L’isotherme 0 °C (~${v ?? '—'} m) traverse les altitudes de la trace.`;
      case 'flat_light': return 'Nuages bas ou brouillard sur neige : perte du relief (jour blanc).';
      case 'canine_thermal': return 'Plage thermique exigeante pour chiens (IFSS / °F+%H).';
      case 'wet_slip': return `Humidité / sol humide${v !== undefined ? ` (HR ${v}%)` : ''} : varie selon pluie et lumière.`;
      case 'low_vis': return `Visibilité réduite${v !== undefined ? ` (~${v} m)` : ''} : attention à l’orientation.`;
      case 'wind_cold': return `Vent fort ou froid${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'pressure_drop': return `Baisse rapide de pression${v !== undefined ? ` (${v} hPa/3h)` : ''}: changement de temps ou vent possible.`;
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
  daylightRiskNote: 'Tagesbewertung: basiert nur auf Gelände, Wetter und Meer (ohne Nachtfaktoren oder Stirnlampe).',
  twilightRiskNote: 'Bürgerliche Dämmerung: Resttageslicht; Risiko durch Gelände, Wetter und Einbruch der Nacht.',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? 'Kein aktueller Regen: leichter Tau auf Gras oder glattem Fels möglich.'
        : h === 'mud_patchy'
          ? 'Regen in letzten 24 h: punktuelle Pfützen oder Matsch möglich.'
          : h === 'mud_widespread'
            ? 'Viel Regen in letzten 24 h: nasser Boden, Pfützen und verbreitet Matsch.'
            : h === 'rain_active'
              ? 'Aktiver Regen: durchgehend nasser, rutschiger Untergrund.'
              : h === 'ice_patchy'
                ? 'Punktuelle Eisglätte an Schattenstellen oder Pfützen wahrscheinlich.'
                : 'Verbreitet Eis oder Harsch möglich nach Nässe/Schnee und Frost.';
    return lowLight
      ? `${base} Bei schwachem Nachtlicht sind rutschige Stellen schwerer rechtzeitig erkennbar.`
      : base;
  },
  freezingLevelLabel: 'Nullgradgrenze',
  snowDepthLabel: 'Schneehöhe',
  snowFresh24hLabel: 'Neuschnee (24 h)',
  snowDelta24hLabel: 'Änderung (24 h)',
  snowRefElevationLabel: (m) => `Ref. ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `Keine Schneedecke erkannt (~${m} m) · Reflexion aus`
      : 'Keine Schneedecke erkannt · Reflexion aus',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `Kein Schnee im Tal (~${baseM} m) · evtl. am Gipfel (~${peakM} m)`,
  noSnowOfflineNote: 'Keine Schneehöhendaten (offline): Einstellung beibehalten.',
  snowForcedNote: 'Schneereflexion manuell erzwungen (Modell meldet keinen Schnee hier).',
  snowForceEnableBtn: 'Schnee auf meiner Höhe (Reflexion aktivieren)',
  snowForceDisableBtn: 'Echtdaten nutzen (kein Schnee)',
  marineWaveLabel: 'Wellenhöhe',
  marineSeaTempLabel: 'Wassertemp.',
  marineCurrentLabel: 'Strömung',
  marineNoDataChip: 'Keine Meeresdaten hier · Wasserreflex aus',
  marineOfflineNote: 'Meeresdaten offline nicht verfügbar.',
  marineRadarNotice: 'Keine Seekarten oder AIS · offizielle Karten & Radar nutzen.',
  marineMoonPathNote: (pct) => `Mondpfad auf dem Wasser: +${Math.round(pct)}% gerichtet zum Mond.`,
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
      case 'rain_on_snow': return 'Regen auf Schnee';
      case 'marine_waves': return `Wellen ${v ?? '—'} m`;
      case 'cold_water': return `Kaltwasser ${v ?? '—'} °C`;
      case 'marine_current': return `Strömung ${v ?? '—'} kn`;
      case 'refreeze': return 'Wiedergefrieren / Eis';
      case 'summit_freeze': return `Gipfel ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'Flaches Licht / Nebel';
      case 'canine_thermal': return 'Hunde-Temperaturalarm';
      case 'wet_slip': return 'Rutschiger Weg';
      case 'low_vis': return 'Geringe Sicht';
      case 'wind_cold': return `Wind ${v ?? '—'} km/h`;
      case 'pressure_drop': return `Druck ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return 'Wenig Naturlicht';
      case 'severe_weather': return 'Unwetter';
      case 'no_weather': return 'Ohne Wetter · Vorsicht';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `Offizieller regionaler Lawinenbericht: Gefahrenstufe ${v ?? '—'}/5.`;
      case 'avalanche_slope': return `Lawinengelände (~${v ?? 30}°). Lagebericht prüfen, LVS/Schaufel/Sonde mitnehmen.`;
      case 'rain_on_snow': return `Regen auf Schnee${v !== undefined ? ` (~${v} cm)` : ''}: instabile Schneedecke und Vereisungsgefahr.`;
      case 'marine_waves': return `Signifikante Wellenhöhe${v !== undefined ? ` (~${v} m)` : ''}: Vorsicht im Kajak/Kleinboot.`;
      case 'cold_water': return `Kaltes Wasser${v !== undefined ? ` (~${v} °C)` : ''}: Unterkühlungsrisiko bei Kenterung.`;
      case 'marine_current': return `Starke Strömung${v !== undefined ? ` (~${v} kn)` : ''}: Abdrift einplanen.`;
      case 'refreeze': return 'Tauwetter/Nässe mit anschließender Kälte: Harschdeckel oder Eis.';
      case 'summit_freeze': return `Am höchsten Punkt ca. ${t ?? '≤0°'}, auch wenn es unten milder wirkt.`;
      case 'iso_cross': return `Nullgradgrenze (~${v ?? '—'} m) schneidet die Route.`;
      case 'flat_light': return 'Tiefe Wolken/Nebel über Schnee nehmen Kontrast (Whiteout).';
      case 'canine_thermal': return 'Anspruchsvoller Bereich für Schlittenhunde (IFSS / °F+%H).';
      case 'wet_slip': return `Feuchte / nasser Boden${v !== undefined ? ` (rF ${v}%)` : ''}: abhängig von Regen und Licht.`;
      case 'low_vis': return `Eingeschränkte Sicht${v !== undefined ? ` (~${v} m)` : ''}.`;
      case 'wind_cold': return `Starker Wind oder Kälte${v !== undefined ? ` (~${v} km/h)` : ''}.`;
      case 'pressure_drop': return `Rascher Druckabfall${v !== undefined ? ` (${v} hPa/3h)` : ''}: möglicher Wetterumschwung oder Winddrehung.`;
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
  daylightRiskNote: '日间评估：仅基于地形、天气与海况（不含夜间或头灯因素）。',
  twilightRiskNote: '民用晨昏蒙影：仍有余光；风险主要由地形、天气及入夜过渡决定。',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? '近期无降雨：草地或光滑岩石可能仅有轻微露水。'
        : h === 'mud_patchy'
          ? '近期有雨：局部可能有积水或泥泞。'
          : h === 'mud_widespread'
            ? '累计雨量较多：路面湿透，积水与泥泞较普遍。'
            : h === 'rain_active'
              ? '正在降雨：整体路面湿滑。'
              : h === 'ice_patchy'
                ? '背阴处或水洼可能出现局部暗冰。'
                : '前期湿润或积雪遇冻，可能大范围结冰或形成冰壳。';
    return lowLight
      ? `${base} 夜间光线较弱时更难提前发现并绕开。`
      : base;
  },
  freezingLevelLabel: '零度层高度',
  snowDepthLabel: '积雪深度',
  snowFresh24hLabel: '新增积雪 (24h)',
  snowDelta24hLabel: '雪深变化 (24h)',
  snowRefElevationLabel: (m) => `参考 ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `未检测到积雪 (~${m} m) · 已关闭雪面反光`
      : '未检测到积雪 · 已关闭雪面反光',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `山下无雪 (~${baseM} m) · 山顶 (~${peakM} m) 可能有雪`,
  noSnowOfflineNote: '暂无积雪深度数据（离线）：保留您的雪地设置。',
  snowForcedNote: '已手动强制开启雪面反光（模型显示此区域无积雪）。',
  snowForceEnableBtn: '我所在海拔有积雪（开启反光）',
  snowForceDisableBtn: '使用实际数据（无积雪）',
  marineWaveLabel: '浪高',
  marineSeaTempLabel: '水温',
  marineCurrentLabel: '海流',
  marineNoDataChip: '此处无海洋数据 · 已关闭水面反光',
  marineOfflineNote: '暂无海洋数据（离线）：请查阅官方海况。',
  marineRadarNotice: '无海图与 AIS · 请使用官方海图和雷达。',
  marineMoonPathNote: (pct) => `水面月光带：朝向月亮方向约 +${Math.round(pct)}% 增强。`,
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
      case 'rain_on_snow': return '雨夹雪覆盖';
      case 'marine_waves': return `浪高 ${v ?? '—'} m`;
      case 'cold_water': return `冷水 ${v ?? '—'} °C`;
      case 'marine_current': return `海流 ${v ?? '—'} kn`;
      case 'refreeze': return '再冻结/暗冰';
      case 'summit_freeze': return `山顶 ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return '平光/大雾';
      case 'canine_thermal': return '犬只温度警报';
      case 'wet_slip': return '路面湿滑';
      case 'low_vis': return '能见度低';
      case 'wind_cold': return `风速 ${v ?? '—'} km/h`;
      case 'pressure_drop': return `气压 ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return '自然光不足';
      case 'severe_weather': return '恶劣天气';
      case 'no_weather': return '无天气 · 谨慎';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `官方区域雪崩公报：危险等级 ${v ?? '—'}/5。`;
      case 'avalanche_slope': return `处于雪崩常见坡度（~${v ?? 30}°），请查官方公报并携带三件套。`;
      case 'rain_on_snow': return `近期雪面降雨${v !== undefined ? `（~${v} cm）` : ''}：雪层不稳定且降温易结冰壳。`;
      case 'marine_waves': return `有效浪高${v !== undefined ? `（~${v} m）` : ''}：皮划艇/小船需谨慎。`;
      case 'cold_water': return `表层水温偏低${v !== undefined ? `（~${v} °C）` : ''}：落水失温风险高。`;
      case 'marine_current': return `海流较强${v !== undefined ? `（~${v} kn）` : ''}：请预留返航余量。`;
      case 'refreeze': return '前期融雪或潮湿后降温至冰点以下，易形成冰壳或暗冰。';
      case 'summit_freeze': return `高海拔处估算约 ${t ?? '≤0°'}，即使起点看似温和。`;
      case 'iso_cross': return `零度层（~${v ?? '—'} m）穿过路线海拔区间。`;
      case 'flat_light': return '雪地低云或大雾会消除地形起伏（白化现象）。';
      case 'canine_thermal': return '雪橇犬温度条件偏严苛（IFSS / °F+%H 参考）。';
      case 'wet_slip': return `潮湿/湿地${v !== undefined ? `（湿度 ${v}%）` : ''}：视前期降雨与光线而定。`;
      case 'low_vis': return `能见度降低${v !== undefined ? ` (~${v} m)` : ''}。`;
      case 'wind_cold': return `强风或低温${v !== undefined ? ` (~${v} km/h)` : ''}。`;
      case 'pressure_drop': return `气压快速下降${v !== undefined ? ` (${v} hPa/3h)` : ''}：可能有锋面或阵风变化。`;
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
  daylightRiskNote: '昼間の評価：地形・気象・海況のみに基づきます（夜間要因やヘッドライトは含みません）。',
  twilightRiskNote: '薄明：残光あり。地形・気象と日没後の移行を中心に評価します。',
  surfaceHintNote: (h, lowLight) => {
    const base =
      h === 'dew'
        ? '直近の雨なし：草地や滑らかな岩に軽い夜露が出る程度です。'
        : h === 'mud_patchy'
          ? '直近の雨あり：部分的な水たまりやぬかるみに注意。'
          : h === 'mud_widespread'
            ? 'まとまった雨量：全体的にぬかるみや水たまりが多い見込み。'
            : h === 'rain_active'
              ? '降雨中：路面全体が濡れて滑りやすい状態です。'
              : h === 'ice_patchy'
                ? '日陰や水たまりで部分的な凍結が起きやすい状態です。'
                : '以前の湿り気や積雪が凍結し、広範囲の氷やクラストになる恐れ。';
    return lowLight
      ? `${base} 夜間の暗がりでは見分けて避けるのが難しくなります。`
      : base;
  },
  freezingLevelLabel: '0℃ 高度',
  snowDepthLabel: '積雪深',
  snowFresh24hLabel: '新雪 (24時間)',
  snowDelta24hLabel: '積雪変化 (24時間)',
  snowRefElevationLabel: (m) => `基準 ~${m} m`,
  noSnowHereChip: (m) =>
    m !== undefined
      ? `積雪データなし (~${m} m) · 反射オフ`
      : '積雪データなし · 反射オフ',
  noSnowBaseHighPeakChip: (baseM, peakM) =>
    `麓は積雪なし (~${baseM} m) · 山頂付近 (~${peakM} m) の可能性`,
  noSnowOfflineNote: '積雪深データ取得不可（オフライン）：雪設定を維持します。',
  snowForcedNote: '雪面反射を手動で有効化中（モデル上は積雪なし）。',
  snowForceEnableBtn: 'この標高には雪がある（反射を有効化）',
  snowForceDisableBtn: '実データを使用（積雪なし）',
  marineWaveLabel: '波高',
  marineSeaTempLabel: '水温',
  marineCurrentLabel: '潮流',
  marineNoDataChip: 'この地点に海洋データなし · 水面反射オフ',
  marineOfflineNote: '海洋データ取得不可（オフライン）：公式予報を確認。',
  marineRadarNotice: '海図・AIS 非対応 · 公式海図とレーダーを使用。',
  marineMoonPathNote: (pct) => `水面のムーンロード：月方向へ約 +${Math.round(pct)}% の反射光。`,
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
      case 'rain_on_snow': return '積雪上の雨';
      case 'marine_waves': return `波高 ${v ?? '—'} m`;
      case 'cold_water': return `低水温 ${v ?? '—'} °C`;
      case 'marine_current': return `潮流 ${v ?? '—'} kn`;
      case 'refreeze': return '再凍結 / 氷';
      case 'summit_freeze': return `山頂 ~${t ?? '0°'}`;
      case 'iso_cross': return `0°C · ${v ?? '—'} m`;
      case 'flat_light': return 'フラット光 / 霧';
      case 'canine_thermal': return '犬ぞり温度警報';
      case 'wet_slip': return '滑りやすい路面';
      case 'low_vis': return '視界不良';
      case 'wind_cold': return `風 ${v ?? '—'} km/h`;
      case 'pressure_drop': return `気圧 ${v !== undefined ? `${v} hPa/3h` : '↘'}`;
      case 'darkness': return '自然光不足';
      case 'severe_weather': return '悪天候';
      case 'no_weather': return '気象なし · 注意';
    }
  },
  factorDetail: (id, v, t) => {
    switch (id) {
      case 'avalanche_bulletin': return `公式地域の雪崩情報：危険度 ${v ?? '—'}/5。`;
      case 'avalanche_slope': return `雪崩発生しやすい斜度 (~${v ?? 30}°)。公式情報を確認しビーコン・スコップ・プローブを携行。`;
      case 'rain_on_snow': return `積雪上での降雨${v !== undefined ? ` (~${v} cm)` : ''}：雪層不安定化と凍結の恐れ。`;
      case 'marine_waves': return `有義波高${v !== undefined ? ` (~${v} m)` : ''}：カヤック/小型艇は注意。`;
      case 'cold_water': return `低水温${v !== undefined ? ` (~${v} °C)` : ''}：落水時の低体温症に注意。`;
      case 'marine_current': return `強い潮流${v !== undefined ? ` (~${v} kn)` : ''}：ドリフトと帰還余裕を計画。`;
      case 'refreeze': return '融解や湿気の後の氷点下：アイスバーンやクラストの恐れ。';
      case 'summit_freeze': return `起点が穏やかでも山頂付近は ${t ?? '≤0°'} と推定されます。`;
      case 'iso_cross': return `0℃高度 (~${v ?? '—'} m) がルート標高帯と交差します。`;
      case 'flat_light': return '雪面の低雲・霧により起伏が見えにくいホワイトアウト状態。';
      case 'canine_thermal': return 'そり犬にとって厳しい温度帯（IFSS / °F+%H 目安）。';
      case 'wet_slip': return `湿気・湿った路面${v !== undefined ? `（湿度 ${v}%）` : ''}：雨量と明るさ次第で注意。`;
      case 'low_vis': return `視程低下${v !== undefined ? ` (~${v} m)` : ''}。`;
      case 'wind_cold': return `強風または低温${v !== undefined ? ` (~${v} km/h)` : ''}。`;
      case 'pressure_drop': return `気圧が急降下${v !== undefined ? ` (${v} hPa/3h)` : ''}：天気や風の変化に注意。`;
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
