import { describe, expect, it } from 'vitest';
import {
  buildWorstCaseWindowForecast,
  computeEffectiveRisk,
  computePrecipAccum24h,
  evaluateInstantActivityRisk,
  evaluateWeightedGpxRisks,
} from '@/core/utils/activityRiskMatrix';
import { buildGpxFromBreadcrumbs } from '@/core/utils/breadcrumbGpxExporter';
import { parseGpxXml } from '@/core/utils/gpxParser';
import type { MwNightProfile } from '@/core/utils/gpxNightProfile';
import type { GpxSlopeSummary } from '@/core/utils/gpxParser';

describe('mw:night-v1 Risk Matrix v1.0', () => {
  it('scales risk across activity, intensity, and experience with safety floor for critical', () => {
    // hiking moderate intermediate wet_slip moderate (B=2) => 2.0 (info)
    expect(
      computeEffectiveRisk({
        baseSeverity: 2,
        kind: 'wet_slip',
        targetActivity: 'hiking',
        intensity: 'moderate',
        experience: 'intermediate',
      }).level,
    ).toBe('info');

    // hiking easy expert wet_slip moderate (B=2) => 2*1*0.85*0.88 = 1.50 (none)
    expect(
      computeEffectiveRisk({
        baseSeverity: 2,
        kind: 'wet_slip',
        targetActivity: 'hiking',
        intensity: 'easy',
        experience: 'expert',
      }).level,
    ).toBe('none');

    // trail_running high beginner wet_slip moderate (B=2) => 2*1.4*1.25*1.2 = 4.20 (danger)
    const runBeg = computeEffectiveRisk({
      baseSeverity: 2,
      kind: 'wet_slip',
      targetActivity: 'trail_running',
      intensity: 'high',
      experience: 'beginner',
    });
    expect(runBeg.score).toBe(4.2);
    expect(runBeg.level).toBe('danger');

    // Safety floor: critical (B=4) even for expert + easy never drops below 'warn'
    const expertCrit = computeEffectiveRisk({
      baseSeverity: 4,
      kind: 'wet_slip',
      targetActivity: 'hiking',
      intensity: 'easy',
      experience: 'expert',
    });
    expect(expertCrit.level).toBe('warn');

    // stars_aurora inverts darkness risk
    expect(
      computeEffectiveRisk({
        baseSeverity: 3,
        kind: 'darkness',
        targetActivity: 'stars_aurora',
      }),
    ).toEqual({ score: 0, level: 'none' });
  });

  it('detects steep_ice on external GPX without mw:nightProfile and flags cross-activity rescaling', () => {
    const steepSlope: GpxSlopeSummary = {
      thirds: [
        { maxClimbPercent: 6, maxDescentPercent: 5, gainM: 40, lossM: 20 },
        { maxClimbPercent: 10, maxDescentPercent: 16, gainM: 50, lossM: 120 },
        { maxClimbPercent: 4, maxDescentPercent: 7, gainM: 20, lossM: 40 },
      ],
      maxClimbPercent: 10,
      maxDescentPercent: 16,
      steepClimbThirdIndex: null,
      steepDescentThirdIndex: 1,
    };

    // External Wikiloc GPX (profile = null) with steep descent + freezing wet night
    const report = evaluateWeightedGpxRisks({
      profile: null,
      slopeSummary: steepSlope,
      forecast: { tempC: 0, humidityPct: 92, precipMm24h: 3.2 },
      targetActivity: 'mushing_snow',
      intensity: 'moderate',
      experience: 'intermediate',
    });
    const steepHit = report.items.find((i) => i.kind === 'steep_ice');
    expect(steepHit).toBeDefined();
    expect(steepHit?.severity).toBe('danger');
    expect(steepHit?.thirdIndex).toBe(1);
    expect(report.hasCriticalOrWarn).toBe(true);

    // Recorded as hiking, opened as trail_running => flags rescaledFromActivity
    const hikingProfile: MwNightProfile = {
      version: '1.1',
      meta: {
        routeShape: 'linear',
        weatherSource: 'live',
        activity: 'hiking',
        intensity: 'easy',
        experience: 'expert',
        recordedStartUtc: '2026-12-22T20:00:00.000Z',
        recordedEndUtc: '2026-12-22T21:00:00.000Z',
      },
      observed: { surface: ['ice_snow'] },
      advisory: { wetSlipRisk: 'moderate', recommendedMinGroundLightPct: 50 },
    };
    const rescaled = evaluateWeightedGpxRisks({
      profile: hikingProfile,
      forecast: { humidityPct: 90, groundLightPct: 20 },
      targetActivity: 'trail_running',
      intensity: 'high',
      experience: 'beginner',
    });
    expect(rescaled.rescaledFromActivity).toBe('hiking');
    expect(rescaled.items.find((i) => i.kind === 'wet_slip')?.severity).toBe('danger');
    expect(rescaled.items.find((i) => i.kind === 'historical_surface')).toBeDefined();

    // stars_aurora skips below_min_light
    const stars = evaluateWeightedGpxRisks({
      profile: hikingProfile,
      forecast: { humidityPct: 50, groundLightPct: 10 },
      targetActivity: 'stars_aurora',
    });
    expect(stars.items.find((i) => i.kind === 'below_min_light')).toBeUndefined();
  });

  it('accumulates 24h precipitation properly on 15-min interpolated series without 4x inflation', () => {
    const baseMs = Date.UTC(2026, 11, 25, 0, 0, 0);
    // 4 hours (16 slices of 15 min) at 2 mm/h => 8 mm total
    const series = Array.from({ length: 16 }, (_, idx) => ({
      timestampUtcMs: baseMs + idx * 15 * 60_000,
      moon: { position: { altitudeDeg: 30 }, illuminationPercent: 50 },
      weather: {
        cloudsPercent: 40,
        temperatureC: idx >= 12 ? 0.5 : 8,
        windSpeedMs: 3,
        relativeHumidityPercent: idx >= 12 ? 91 : 60,
        visibilityMeters: 10000,
        precipitationMm: 2,
        hasRealWeather: true,
      },
    }));
    const targetMs = series[series.length - 1].timestampUtcMs;
    expect(computePrecipAccum24h(series, targetMs)).toBe(8);

    const worst = buildWorstCaseWindowForecast(series, series[12].timestampUtcMs, targetMs, 45);
    expect(worst.tempC).toBe(0.5);
    expect(worst.humidityPct).toBe(91);
    expect(worst.precipMm24h).toBe(8);
  });

  it('round-trips mw:intensity and mw:experience in GPX meta', () => {
    const startMs = Date.UTC(2026, 11, 26, 21, 0, 0);
    const built = buildGpxFromBreadcrumbs(
      [
        { lat: 41.8, lon: 2.2, ele: 600, tsUtcMs: startMs },
        { lat: 41.81, lon: 2.21, ele: 700, tsUtcMs: startMs + 600_000 },
      ],
      {
        name: 'Trail test',
        nightProfile: {
          version: '1.1',
          meta: {
            routeShape: 'linear',
            weatherSource: 'live',
            activity: 'trail_running',
            intensity: 'high',
            experience: 'expert',
            recordedStartUtc: new Date(startMs).toISOString(),
            recordedEndUtc: new Date(startMs + 600_000).toISOString(),
          },
          observed: {},
        },
      },
    );
    expect(built).not.toBeNull();
    const parsed = parseGpxXml(built!.xml, built!.fileName);
    expect(parsed?.nightProfile?.meta.activity).toBe('trail_running');
    expect(parsed?.nightProfile?.meta.intensity).toBe('high');
    expect(parsed?.nightProfile?.meta.experience).toBe('expert');
  });

  it('never marks instant risk as low when real weather is missing, and flags center caveat on long routes', () => {
    const noWeather = evaluateInstantActivityRisk({
      targetActivity: 'hiking',
      snowActive: false,
      hasRealWeather: false,
      isSevereWeather: false,
      tempC: 12,
      feelsLikeC: 12,
      windMs: 1,
      visibilityM: 15_000,
      cloudsPct: 0,
      precipMm: 0,
      groundLightPct: 80,
      routeDistanceKm: 18,
      routeMinElevationM: 1000,
      routeMaxElevationM: 1650,
    });
    expect(noWeather.noWeatherData).toBe(true);
    expect(noWeather.level).toBe('partial');
    expect(noWeather.centerForecastCaveat).toBe(true);
    expect(noWeather.percent).toBeGreaterThanOrEqual(40);

    const skiDanger = evaluateInstantActivityRisk({
      targetActivity: 'ski_touring',
      snowActive: true,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: -3,
      feelsLikeC: -10,
      windMs: 5,
      visibilityM: 1200,
      cloudsPct: 95,
      precipMm: 0,
      past24hMaxTempC: 2.5,
      past24hPrecipMm: 1.5,
      groundLightPct: 70,
      freezingLevelHeightM: 1600,
      snowDepthM: 0.8,
      soilTemp0cmC: -0.5,
      modelElevationM: 1500,
      routeMinElevationM: 1400,
      routeMaxElevationM: 2100,
      slopeSummary: {
        thirds: [
          { maxClimbPercent: 12, maxDescentPercent: 10, gainM: 100, lossM: 40 },
          { maxClimbPercent: 62, maxDescentPercent: 30, gainM: 320, lossM: 100 },
          { maxClimbPercent: 10, maxDescentPercent: 20, gainM: 50, lossM: 100 },
        ],
        maxClimbPercent: 62,
        maxDescentPercent: 30,
        steepClimbThirdIndex: 1,
        steepDescentThirdIndex: null,
      },
    });
    expect(skiDanger.level).toBe('critical');
    expect(skiDanger.avalancheSlopeDeg).toBeGreaterThanOrEqual(30);
    expect(skiDanger.summitTempC).toBeLessThan(-5);
    expect(skiDanger.centerForecastCaveat).toBe(true);

    // Boletín oficial de aludes grado 4/5 impone suelo de riesgo alto incluso con tiempo despejado
    const bul4 = evaluateInstantActivityRisk({
      targetActivity: 'ski_touring',
      snowActive: true,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: -1,
      feelsLikeC: -2,
      windMs: 1,
      visibilityM: 15_000,
      cloudsPct: 10,
      precipMm: 0,
      groundLightPct: 90,
      avalancheDangerLevel: 4,
    });
    expect(bul4.percent).toBeGreaterThanOrEqual(65);
    expect(bul4.primaryFactor?.id).toBe('avalanche_bulletin');

    // Sin meteo real + nieve real en hiking: activa boletín de aludes y respeta suelo >= 80 % para grado 5
    const hikingNoWxSnow = evaluateInstantActivityRisk({
      targetActivity: 'hiking',
      snowActive: false,
      snowDepthM: 0.4,
      hasRealWeather: false,
      isSevereWeather: false,
      tempC: 0,
      feelsLikeC: 0,
      windMs: 0,
      visibilityM: 10_000,
      cloudsPct: 0,
      precipMm: 0,
      groundLightPct: 80,
      avalancheDangerLevel: 5,
    });
    expect(hikingNoWxSnow.percent).toBeGreaterThanOrEqual(80);
    expect(hikingNoWxSnow.level).toBe('critical');
  });

  it('integrates mixed 15m/1h precipitation steps and preserves >= 30° avalanche slopes from GPX', () => {
    const t0 = Date.UTC(2026, 11, 27, 12, 0, 0);
    const mixed = [
      { timestampUtcMs: t0, weather: { precipitationMm: 2, hasRealWeather: true } },
      { timestampUtcMs: t0 + 15 * 60_000, weather: { precipitationMm: 2, hasRealWeather: true } },
      { timestampUtcMs: t0 + 75 * 60_000, weather: { precipitationMm: 4, hasRealWeather: true } },
    ];
    // 2*0.25 + 2*0.25 + 4*1.0 = 5.0 mm (antes daba 2.0 mm al usar el paso 15m del primer par)
    expect(computePrecipAccum24h(mixed, t0 + 75 * 60_000)).toBe(5);

    // Pista corta de ~200 m con ~75% pendiente (~37°) no debe quedar recortada a 29°
    const gpxXml = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1"><trk><name>Couloir</name><trkseg>
  <trkpt lat="42.7000" lon="0.8000"><ele>2000</ele></trkpt>
  <trkpt lat="42.7009" lon="0.8000"><ele>2075</ele></trkpt>
  <trkpt lat="42.7018" lon="0.8000"><ele>2150</ele></trkpt>
</trkseg></trk></gpx>`;
    const parsed = parseGpxXml(gpxXml);
    expect(parsed?.slopeSummary?.maxClimbPercent ?? 0).toBeGreaterThanOrEqual(60);

    // Lluvia sobre nieve en esquí/trineo debe disparar severidad danger (suelo >= 55 %)
    const ros = evaluateInstantActivityRisk({
      targetActivity: 'ski_touring',
      snowActive: true,
      snowDepthM: 0.5,
      rainOnSnowRisk: true,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: 1,
      feelsLikeC: -1,
      windMs: 2,
      visibilityM: 8000,
      cloudsPct: 80,
      precipMm: 1,
      groundLightPct: 60,
    });
    expect(ros.factors.some((f) => f.id === 'rain_on_snow' && f.severity === 'danger')).toBe(true);
    expect(ros.percent).toBeGreaterThanOrEqual(55);
  });

  it('excludes darkness risk in daylight and grades twilight softly while preserving terrain/sea hazards', () => {
    const base = {
      targetActivity: 'hiking' as const,
      snowActive: false,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: 16,
      feelsLikeC: 16,
      windMs: 2,
      visibilityM: 18_000,
      cloudsPct: 10,
      precipMm: 0,
      groundLightPct: 0,
    };

    const dayClear = evaluateInstantActivityRisk({ ...base, sunAltitudeDeg: 28 });
    expect(dayClear.lightRegime).toBe('day');
    expect(dayClear.factors.some((f) => f.id === 'darkness')).toBe(false);
    expect(dayClear.percent).toBe(0);
    expect(dayClear.level).toBe('low');

    // Marine hazard still applies in broad daylight
    const daySea = evaluateInstantActivityRisk({
      ...base,
      targetActivity: 'marine_night',
      sunAltitudeDeg: 22,
      marineWaveHeightM: 1.8,
      marineWavePeriodS: 5,
      marineSeaTempC: 10,
    });
    expect(daySea.lightRegime).toBe('day');
    expect(daySea.factors.some((f) => f.id === 'darkness')).toBe(false);
    expect(daySea.factors.some((f) => f.id === 'marine_waves')).toBe(true);
    expect(daySea.factors.some((f) => f.id === 'cold_water')).toBe(true);

    // Bright civil twilight (-2°): no darkness penalty
    const civilBright = evaluateInstantActivityRisk({ ...base, sunAltitudeDeg: -2 });
    expect(civilBright.lightRegime).toBe('twilight');
    expect(civilBright.factors.some((f) => f.id === 'darkness')).toBe(false);

    // Deep civil twilight (-4.5°): mild transition info only (<= 10 pts)
    const civilLate = evaluateInstantActivityRisk({ ...base, sunAltitudeDeg: -4.5 });
    const twDark = civilLate.factors.find((f) => f.id === 'darkness');
    expect(twDark?.severity).toBe('info');
    expect(twDark?.points ?? 0).toBeLessThanOrEqual(10);

    // True night (-20°): full darkness factor applies
    const night = evaluateInstantActivityRisk({ ...base, sunAltitudeDeg: -20 });
    expect(night.lightRegime).toBe('night');
    expect(night.factors.some((f) => f.id === 'darkness' && f.points >= 20)).toBe(true);

    // Weighted GPX report skips nocturnal items on daytime forecast
    const dayGpx = evaluateWeightedGpxRisks({
      profile: {
        version: '1.1',
        meta: {
          routeShape: 'linear',
          weatherSource: 'live',
          activity: 'hiking',
          recordedStartUtc: '2026-12-22T20:00:00.000Z',
          recordedEndUtc: '2026-12-22T21:00:00.000Z',
        },
        observed: {},
        advisory: { darknessSensitivity: 'headlamp_required', recommendedMinGroundLightPct: 50 },
      },
      forecast: { groundLightPct: 0, sunAltitudeDeg: 30 },
      targetActivity: 'hiking',
    });
    expect(dayGpx.items.some((i) => i.kind === 'headlamp_required')).toBe(false);
    expect(dayGpx.items.some((i) => i.kind === 'below_min_light')).toBe(false);
  });

  it('weights dew vs patchy/widespread mud vs dry freeze and scales wet_slip by daylight vs night visibility', () => {
    const common = {
      targetActivity: 'trail_running' as const,
      snowActive: false,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: 12,
      feelsLikeC: 12,
      windMs: 1.5,
      visibilityM: 15_000,
      cloudsPct: 15,
      precipMm: 0,
    };

    // Rocío puro de noche (HR 92 %, 0 mm lluvia): leve (info <= 10 pts), NO alerta grave
    const dewNight = evaluateInstantActivityRisk({
      ...common,
      humidityPct: 92,
      past24hPrecipMm: 0,
      groundLightPct: 8,
      sunAltitudeDeg: -22,
    });
    expect(dewNight.surfaceHint).toBe('dew');
    const dewFactor = dewNight.factors.find((f) => f.id === 'wet_slip');
    expect(dewFactor?.severity).toBe('info');
    expect(dewFactor?.points ?? 0).toBeLessThanOrEqual(10);

    // Mismo rocío de día: 0 pts (se ve perfectamente)
    const dewDay = evaluateInstantActivityRisk({
      ...common,
      humidityPct: 92,
      past24hPrecipMm: 0,
      groundLightPct: 0,
      sunAltitudeDeg: 25,
    });
    expect(dewDay.factors.some((f) => f.id === 'wet_slip')).toBe(false);

    // Lluvia reciente (barro puntual 3 mm): mucho menor riesgo de día que en noche oscura
    const mudDay = evaluateInstantActivityRisk({
      ...common,
      humidityPct: 78,
      past24hPrecipMm: 3,
      groundLightPct: 0,
      sunAltitudeDeg: 25,
    });
    const mudNight = evaluateInstantActivityRisk({
      ...common,
      humidityPct: 78,
      past24hPrecipMm: 3,
      groundLightPct: 5,
      sunAltitudeDeg: -22,
    });
    expect(mudDay.surfaceHint).toBe('mud_patchy');
    expect(mudNight.surfaceHint).toBe('mud_patchy');
    expect(mudNight.lowLightSlipCaveat).toBe(true);
    expect((mudNight.factors.find((f) => f.id === 'wet_slip')?.points ?? 0)).toBeGreaterThan(
      mudDay.factors.find((f) => f.id === 'wet_slip')?.points ?? 0,
    );

    // Invierno seco (-3 °C, HR 45 %, 0 lluvia, 0 nieve, máx previa 3 °C): NO debe disparar refreeze peligroso
    const dryFreeze = evaluateInstantActivityRisk({
      ...common,
      targetActivity: 'ski_touring',
      tempC: -3,
      feelsLikeC: -5,
      humidityPct: 45,
      past24hMaxTempC: 3,
      past24hPrecipMm: 0,
      snowDepthM: 0,
      groundLightPct: 70,
      sunAltitudeDeg: -20,
    });
    expect(dryFreeze.factors.some((f) => f.id === 'refreeze')).toBe(false);
  });

  it('adds a discrete pressure_drop advisory only on rapid barometric drops (<= -3.5 hPa/3h)', () => {
    const base = {
      targetActivity: 'hiking' as const,
      snowActive: false,
      hasRealWeather: true,
      isSevereWeather: false,
      tempC: 12,
      feelsLikeC: 12,
      windMs: 2,
      humidityPct: 60,
      visibilityM: 18_000,
      cloudsPct: 15,
      precipMm: 0,
      groundLightPct: 80,
      sunAltitudeDeg: -20,
    };
    const steady = evaluateInstantActivityRisk({ ...base, pressureTrend3hHpa: -1.5 });
    expect(steady.factors.some((f) => f.id === 'pressure_drop')).toBe(false);

    const dropInfo = evaluateInstantActivityRisk({ ...base, pressureTrend3hHpa: -4.0 });
    const fInfo = dropInfo.factors.find((f) => f.id === 'pressure_drop');
    expect(fInfo?.severity).toBe('info');
    expect(dropInfo.percent).toBeLessThan(25);

    const marineDrop = evaluateInstantActivityRisk({
      ...base,
      targetActivity: 'marine_night',
      pressureTrend3hHpa: -6.0,
    });
    const fMarine = marineDrop.factors.find((f) => f.id === 'pressure_drop');
    expect(fMarine?.severity).toBe('warn');
    expect(fMarine?.points ?? 0).toBeGreaterThan(fInfo?.points ?? 0);
  });
});
