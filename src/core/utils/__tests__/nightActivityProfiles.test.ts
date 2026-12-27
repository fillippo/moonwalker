import { describe, expect, it } from 'vitest';
import {
  computeAvalancheSlopeWarning,
  computeDarkSkyAuroraScore,
  computeFlatLightSnowRisk,
  computeRefreezeAssessment,
  computeSnowAdjustedLightPct,
  evaluateCanineThermalAdvisory,
  evaluateTrailRunningAdvisory,
  findBestDarkSkyWindow,
  isNightActivityId,
  NIGHT_ACTIVITY_PROFILES,
} from '@/core/utils/nightActivityProfiles';
import type { HourlyMoonEvaluation } from '@/domain/models';
import { computeDynamicHazardRadiusM } from '@/core/utils/activityRadarEngine';
import { buildGpxFromBreadcrumbs } from '@/core/utils/breadcrumbGpxExporter';
import { parseGpxXml } from '@/core/utils/gpxParser';

describe('NightActivityProfile & mw:night-v1 v1.1', () => {
  it('scales hazard radius dynamically for fast activities (mushing/snow/running)', () => {
    expect(computeDynamicHazardRadiusM(20, 1.2, 0)).toBe(20);
    expect(computeDynamicHazardRadiusM(20, 5.5, 9)).toBe(50);
    expect(computeDynamicHazardRadiusM(60, 2.0, 9)).toBe(60);
    // Fallback conservador cuando el GPS omite speedMs temporalmente
    expect(computeDynamicHazardRadiusM(20, null, 9, NIGHT_ACTIVITY_PROFILES.mushing_snow.fallbackSpeedMs)).toBe(36);
    expect(computeDynamicHazardRadiusM(20, 0, 6, NIGHT_ACTIVITY_PROFILES.trail_running.fallbackSpeedMs)).toBe(20);
    expect(computeDynamicHazardRadiusM(20, 4.5, 6, NIGHT_ACTIVITY_PROFILES.trail_running.fallbackSpeedMs)).toBe(27);
  });

  it('computes dark-sky windows and rejects pure daylight ranges', () => {
    const baseMs = Date.UTC(2026, 11, 26, 12, 0, 0);
    const makeEval = (offsetH: number, sunAlt: number, moonAlt: number, clouds: number): HourlyMoonEvaluation =>
      ({
        timestampUtcMs: baseMs + offsetH * 3_600_000,
        moon: {
          illuminationPercent: 80,
          position: { altitudeDeg: moonAlt },
          sunAltitudeDeg: sunAlt,
        },
        weather: { cloudsPercent: clouds },
      }) as unknown as HourlyMoonEvaluation;

    const daytimeOnly = [makeEval(0, 20, -10, 0), makeEval(1, 15, -15, 0)];
    expect(
      findBestDarkSkyWindow({
        evaluations: daytimeOnly,
        durationMinutes: 30,
        stepMinutes: 60,
        summaryTextBuilder: (s, c) => `${s}/${c}`,
      }),
    ).toBeNull();

    const mixedNight = [
      makeEval(0, 10, -20, 0),
      makeEval(1, -22, 45, 10),
      makeEval(2, -24, -15, 5),
      makeEval(3, -24, -20, 5),
    ];
    const best = findBestDarkSkyWindow({
      evaluations: mixedNight,
      durationMinutes: 120,
      stepMinutes: 60,
      summaryTextBuilder: (s, c) => `${s}/${c}`,
    });
    expect(best).not.toBeNull();
    expect(best!.startUtcMs).toBe(mixedNight[2].timestampUtcMs);
    expect(best!.averageScore).toBeGreaterThan(85);
  });

  it('validates trail_running profile and wet/ice advisories', () => {
    expect(isNightActivityId('trail_running')).toBe(true);
    expect(isNightActivityId('unknown')).toBe(false);
    expect(evaluateTrailRunningAdvisory({ tempC: 10, humidityPct: 50, precipMm: 0 }).kind).toBe('ok');
    expect(evaluateTrailRunningAdvisory({ tempC: 8, humidityPct: 92, precipMm: 0 }).kind).toBe('wet_slip');
    expect(evaluateTrailRunningAdvisory({ tempC: 0.5, humidityPct: 85, precipMm: 0 }).kind).toBe('ice_risk');
  });

  it('rewards moon below horizon for Stars & Aurora scoring (no moon veto)', () => {
    const clearDark = computeDarkSkyAuroraScore({
      moonIlluminationPct: 95,
      moonAltitudeDeg: -20, // bajo el horizonte = excelente para estrellas/aurora
      sunAltitudeDeg: -25,
      cloudsPct: 5,
      kpIndex: 5,
    });
    const brightMoonUp = computeDarkSkyAuroraScore({
      moonIlluminationPct: 100,
      moonAltitudeDeg: 60,
      sunAltitudeDeg: -25,
      cloudsPct: 5,
      kpIndex: 1,
    });
    expect(clearDark).toBeGreaterThan(90);
    expect(brightMoonUp).toBeLessThan(clearDark - 25);
    expect(
      computeDarkSkyAuroraScore({
        moonIlluminationPct: 0,
        moonAltitudeDeg: -10,
        sunAltitudeDeg: 5,
        cloudsPct: 0,
      }),
    ).toBe(0);
  });

  it('evaluates canine thermal advisories for dryland heat, snow cold, and overflow', () => {
    const heat = evaluateCanineThermalAdvisory({
      tempC: 20,
      humidityPct: 65,
      ambientWindMs: 1,
      snowCover: false,
    });
    expect(heat.level).toBe('danger');

    const extremeCold = evaluateCanineThermalAdvisory({
      tempC: -26,
      ambientWindMs: 5,
      gpsSpeedMs: 5,
      snowCover: true,
    });
    expect(extremeCold.level).toBe('danger');
    expect(extremeCold.kind).toBe('cold_extreme');

    const overflow = evaluateCanineThermalAdvisory({
      tempC: 0.5,
      ambientWindMs: 1,
      snowCover: true,
    });
    expect(overflow.kind).toBe('overflow_risk');
  });

  it('applies conservative snow albedo capped at 100% or uncapped up to 140% for over-illumination ring', () => {
    expect(computeSnowAdjustedLightPct(50, false)).toBe(50);
    expect(computeSnowAdjustedLightPct(50, true)).toBe(66);
    expect(computeSnowAdjustedLightPct(90, true)).toBe(100);
    expect(computeSnowAdjustedLightPct(95, true, false)).toBe(125);
    expect(computeSnowAdjustedLightPct(110, true, false)).toBe(140);
  });

  it('supports ski_touring defaults, avalanche slopes, refreeze/isotherm, and flat light', () => {
    expect(isNightActivityId('ski_touring')).toBe(true);
    expect(NIGHT_ACTIVITY_PROFILES.ski_touring.defaultSnowCover).toBe(true);
    expect(NIGHT_ACTIVITY_PROFILES.ski_touring.thermalProfile).toBe('human');
    expect(NIGHT_ACTIVITY_PROFILES.ski_touring.fallbackSpeedMs).toBe(4.5);

    const avy = computeAvalancheSlopeWarning({
      thirds: [
        { maxClimbPercent: 10, maxDescentPercent: 10, gainM: 100, lossM: 50 },
        { maxClimbPercent: 60, maxDescentPercent: 20, gainM: 300, lossM: 40 },
        { maxClimbPercent: 10, maxDescentPercent: 15, gainM: 50, lossM: 80 },
      ],
      maxClimbPercent: 60, // ~31°
      maxDescentPercent: 20,
      steepClimbThirdIndex: 1,
      steepDescentThirdIndex: null,
    });
    expect(avy.level).toBe('danger');
    expect(avy.maxDeg).toBeGreaterThanOrEqual(30);

    const refreeze = computeRefreezeAssessment({
      currentTempC: -2.5,
      past24hMaxTempC: 3.0,
      past24hPrecipMm: 2.0,
      routeMinElevationM: 1400,
      routeMaxElevationM: 2200,
    });
    expect(refreeze.kind).toBe('refreeze');
    expect(refreeze.level).toBe('danger');

    const isoCross = computeRefreezeAssessment({
      currentTempC: 4.0,
      freezingLevelHeightM: 1850,
      routeMinElevationM: 1400,
      routeMaxElevationM: 2200,
      modelElevationM: 1500,
    });
    expect(isoCross.kind).toBe('iso_cross');
    expect(isoCross.summitTempC).toBeLessThan(0);

    expect(computeFlatLightSnowRisk({ snowActive: true, visibilityM: 900, cloudsPct: 100 })).toBe('danger');
    expect(computeFlatLightSnowRisk({ snowActive: false, visibilityM: 900, cloudsPct: 100 })).toBe('none');
  });

  it('round-trips additive mw:night-v1 v1.1 fields (activity, snowCover, apparentWindChillC, kpIndex)', () => {
    const startMs = Date.UTC(2026, 11, 23, 21, 0, 0);
    const built = buildGpxFromBreadcrumbs(
      [
        { lat: 69.649, lon: 18.955, ele: 120, tsUtcMs: startMs },
        { lat: 69.66, lon: 18.97, ele: 140, tsUtcMs: startMs + 600_000 },
      ],
      {
        name: 'Tromsø sled test',
        nightProfile: {
          version: '1.1',
          meta: {
            routeShape: 'linear',
            weatherSource: 'live',
            activity: 'mushing_snow',
            recordedStartUtc: new Date(startMs).toISOString(),
            recordedEndUtc: new Date(startMs + 600_000).toISOString(),
          },
          observed: {
            moonIlluminationPct: 62,
            snowCover: true,
            apparentWindChillC: -21.4,
            kpIndex: 4.3,
          },
        },
      },
    );
    expect(built).not.toBeNull();
    const parsed = parseGpxXml(built!.xml, built!.fileName);
    expect(parsed?.nightProfile?.version).toBe('1.1');
    expect(parsed?.nightProfile?.meta.activity).toBe('mushing_snow');
    expect(parsed?.nightProfile?.observed.snowCover).toBe(true);
    expect(parsed?.nightProfile?.observed.apparentWindChillC).toBe(-21.4);
    expect(parsed?.nightProfile?.observed.kpIndex).toBe(4.3);
  });
});
