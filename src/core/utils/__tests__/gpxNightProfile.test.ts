import { describe, expect, it } from 'vitest';
import {
  buildNightProfileDescription,
  computeRouteShape,
  evaluateNightProfileAdvisories,
  MW_NIGHT_NAMESPACE,
  parseNightProfileXml,
  suggestNightRouteName,
  upsertNightProfileInGpxXml,
  type MwNightProfile,
} from '@/core/utils/gpxNightProfile';
import { buildGpxFromBreadcrumbs } from '@/core/utils/breadcrumbGpxExporter';
import { parseGpxXml } from '@/core/utils/gpxParser';
import type { ActivityBreadcrumb } from '@/core/utils/activityRadarEngine';

describe('mw:night-v1 GPX standard', () => {
  const sampleProfile: MwNightProfile = {
    version: '1.0',
    meta: {
      routeShape: 'circular',
      weatherSource: 'live',
      nameResolution: 'online_geocoded',
      recordedStartUtc: '2026-12-22T20:15:00.000Z',
      recordedEndUtc: '2026-12-22T21:57:00.000Z',
    },
    observed: {
      moonPhase: 'waxing_gibbous',
      moonIlluminationPct: 98,
      groundLightPct: 68,
      avgMoonAltDeg: 62.4,
      events: ['supermoon'],
      moonScore: 91,
      cloudsPct: 4,
      tempC: 6,
      windKmh: 8,
      humidityPct: 72,
      headlampUsage: 'minimal',
      surface: ['dry', 'damp'],
      rating: 5,
      note: 'Muy buena luz fuera del bosque.',
    },
    advisory: {
      wetSlipRisk: 'high',
      lowVisRisk: 'moderate',
      darknessSensitivity: 'mixed',
      windExposureRisk: 'low',
      optimalPotential: 'exceptional',
      recommendedMinGroundLightPct: 45,
      note: 'Losa lisa en km 3 <resbaladiza> & húmeda.',
    },
  };

  it('round-trips mw:night-v1 through buildGpxFromBreadcrumbs and parseGpxXml', () => {
    const startMs = Date.UTC(2026, 11, 22, 20, 15, 0);
    const pts: ActivityBreadcrumb[] = [
      { lat: 41.8721, lon: 2.2869, ele: 617, tsUtcMs: startMs },
      { lat: 41.878, lon: 2.295, ele: 702, tsUtcMs: startMs + 3_000_000 },
      { lat: 41.8723, lon: 2.287, ele: 618, tsUtcMs: startMs + 6_120_000 },
    ];
    const built = buildGpxFromBreadcrumbs(pts, {
      name: 'Nocturna circular · Taradell',
      nightProfile: sampleProfile,
    });
    expect(built).not.toBeNull();
    expect(built!.xml).toContain(`xmlns:mw="${MW_NIGHT_NAMESPACE}"`);
    expect(built!.xml).toContain('<desc>');
    expect(built!.xml).toContain('<keywords>');
    expect(built!.xml).toContain('[REAL]');
    expect(built!.xml).toContain('[AVISOS]');
    expect(built!.xml).toContain('&lt;resbaladiza&gt; &amp; húmeda');

    const parsed = parseGpxXml(built!.xml, built!.fileName);
    expect(parsed).not.toBeNull();
    expect(parsed!.nightProfile).not.toBeNull();
    expect(parsed!.nightProfile!.meta.routeShape).toBe('circular');
    expect(parsed!.nightProfile!.meta.weatherSource).toBe('live');
    expect(parsed!.nightProfile!.observed.moonIlluminationPct).toBe(98);
    expect(parsed!.nightProfile!.observed.headlampUsage).toBe('minimal');
    expect(parsed!.nightProfile!.observed.surface).toEqual(['dry', 'damp']);
    expect(parsed!.nightProfile!.observed.rating).toBe(5);
    expect(parsed!.nightProfile!.advisory?.wetSlipRisk).toBe('high');
    expect(parsed!.nightProfile!.advisory?.optimalPotential).toBe('exceptional');
    expect(parsed!.nightProfile!.advisory?.note).toBe('Losa lisa en km 3 <resbaladiza> & húmeda.');
  });

  it('detects circular vs linear shape', () => {
    const loop: ActivityBreadcrumb[] = [
      { lat: 41.87, lon: 2.28, tsUtcMs: 0 },
      { lat: 41.88, lon: 2.29, tsUtcMs: 1000 },
      { lat: 41.871, lon: 2.281, tsUtcMs: 2000 },
    ];
    const linear: ActivityBreadcrumb[] = [
      { lat: 41.87, lon: 2.28, tsUtcMs: 0 },
      { lat: 41.91, lon: 2.33, tsUtcMs: 2000 },
    ];
    expect(computeRouteShape(loop)).toBe('circular');
    expect(computeRouteShape(linear)).toBe('linear');
  });

  it('generates readable Wikiloc-style route names online and offline', () => {
    const dateMs = Date.UTC(2026, 11, 22, 20, 0, 0);
    expect(
      suggestNightRouteName({
        shape: 'circular',
        dateUtcMs: dateMs,
        lang: 'es',
        startPlace: 'Taradell',
      }),
    ).toEqual({ name: 'Nocturna circular · Taradell', resolution: 'online_geocoded' });

    expect(
      suggestNightRouteName({
        shape: 'linear',
        dateUtcMs: dateMs,
        lang: 'es',
        startPlace: 'Taradell',
        endOrPeakPlace: 'El Brull',
      }),
    ).toEqual({ name: 'Taradell → El Brull (nocturna)', resolution: 'online_geocoded' });

    const offline = suggestNightRouteName({
      shape: 'linear',
      dateUtcMs: dateMs,
      lang: 'es',
    });
    expect(offline.resolution).toBe('fallback_date');
    expect(offline.name).toContain('MoonWalker Nocturna');
  });

  it('builds safe external description and keywords even with missing weather', () => {
    const desc = buildNightProfileDescription(
      {
        version: '1.1',
        meta: {
          routeShape: 'linear',
          weatherSource: 'offline',
          activity: 'mushing_snow',
          recordedStartUtc: '2026-12-22T20:00:00.000Z',
          recordedEndUtc: '2026-12-22T21:00:00.000Z',
        },
        observed: { moonIlluminationPct: 40 },
      },
      { distanceKm: 4.5, elevationGainM: 120, durationMin: 60 },
    );
    expect(desc.desc).toContain('Luna 40%');
    expect(desc.desc).toContain('Trineos de perros');
    expect(desc.keywords).toContain('linear');
    expect(desc.keywords).toContain('mushing_snow');
    const skiDesc = buildNightProfileDescription(
      {
        version: '1.1',
        meta: {
          routeShape: 'linear',
          weatherSource: 'offline',
          activity: 'ski_touring',
          recordedStartUtc: '2026-12-22T20:00:00.000Z',
          recordedEndUtc: '2026-12-22T21:00:00.000Z',
        },
        observed: { moonIlluminationPct: 80 },
      },
      { distanceKm: 6, elevationGainM: 450, durationMin: 120 },
    );
    expect(skiDesc.desc).toContain('Esquí / Raquetas');
    expect(skiDesc.keywords).toContain('ski_touring');
    expect(parseNightProfileXml('<gpx></gpx>')).toBeNull();
  });

  it('evaluates crossed mw:advisory warnings and upside against future forecast', () => {
    const warningsModerate = evaluateNightProfileAdvisories(sampleProfile, {
      humidityPct: 90,
      visibilityM: 2500,
      groundLightPct: 22,
    });
    expect(warningsModerate.map((w) => w.kind)).toEqual(
      expect.arrayContaining(['wet_slip', 'below_min_light']),
    );
    expect(warningsModerate.map((w) => w.kind)).not.toContain('low_vis');

    const highLowVisProfile: MwNightProfile = {
      ...sampleProfile,
      advisory: { ...sampleProfile.advisory, lowVisRisk: 'high' },
    };
    const warningsHigh = evaluateNightProfileAdvisories(highLowVisProfile, {
      humidityPct: 90,
      visibilityM: 2500,
      groundLightPct: 22,
    });
    expect(warningsHigh.map((w) => w.kind)).toEqual(
      expect.arrayContaining(['wet_slip', 'low_vis', 'below_min_light']),
    );

    const poorNightProfile: MwNightProfile = {
      ...sampleProfile,
      observed: { groundLightPct: 12, cloudsPct: 95, rating: 2 },
      advisory: { optimalPotential: 'exceptional', darknessSensitivity: 'headlamp_required' },
    };
    const upside = evaluateNightProfileAdvisories(poorNightProfile, {
      groundLightPct: 80,
      humidityPct: 45,
      visibilityM: 20000,
    });
    expect(upside.map((w) => w.kind)).toEqual(
      expect.arrayContaining(['headlamp_required', 'optimal_upside']),
    );
  });

  it('upserts mw:night-v1 metadata into GPX with and without existing metadata while keeping trkpt', () => {
    const bareGpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Wikiloc" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>Ruta original</name>
    <trkseg>
      <trkpt lat="41.8721" lon="2.2869"><ele>617</ele><time>2026-12-22T20:15:00Z</time></trkpt>
      <trkpt lat="41.8780" lon="2.2950"><ele>702</ele><time>2026-12-22T20:45:00Z</time></trkpt>
    </trkseg>
  </trk>
</gpx>`;

    const editedProfile: MwNightProfile = {
      ...sampleProfile,
      meta: {
        ...sampleProfile.meta,
        daylightContext: 'day',
        season: 'winter',
      },
      observed: {
        ...sampleProfile.observed,
        note: 'Reconocimiento hecho con sol.',
      },
    };

    const withMeta = upsertNightProfileInGpxXml(bareGpx, {
      name: 'Ruta editada',
      profile: editedProfile,
      distanceKm: 5.2,
      elevationGainM: 85,
      durationMinutes: 90,
    });
    expect(withMeta).toContain(`xmlns:mw="${MW_NIGHT_NAMESPACE}"`);
    expect(withMeta).toContain('<name>Ruta editada</name>');
    expect(withMeta).toContain('<trkpt lat="41.8721" lon="2.2869"><ele>617</ele><time>2026-12-22T20:15:00Z</time></trkpt>');
    expect(withMeta).toContain('<trkpt lat="41.8780" lon="2.2950"><ele>702</ele><time>2026-12-22T20:45:00Z</time></trkpt>');

    const parsed1 = parseGpxXml(withMeta, 'ruta.gpx');
    expect(parsed1?.name).toBe('Ruta editada');
    expect(parsed1?.nightProfile?.meta.daylightContext).toBe('day');
    expect(parsed1?.nightProfile?.meta.season).toBe('winter');
    expect(parsed1?.nightProfile?.observed.note).toBe('Reconocimiento hecho con sol.');
    expect(parsed1?.nightProfile?.advisory?.wetSlipRisk).toBe('high');

    // Second upsert should replace existing <metadata> & <mw:nightProfile> without duplicating tags
    const updatedProfile: MwNightProfile = {
      ...editedProfile,
      observed: {
        ...editedProfile.observed,
        rating: 4,
        note: 'Nota corregida.',
      },
      advisory: {
        ...editedProfile.advisory,
        wetSlipRisk: 'critical',
        note: 'Precaución con hielo.',
      },
    };
    const reEdited = upsertNightProfileInGpxXml(withMeta, {
      name: 'Ruta final',
      profile: updatedProfile,
      distanceKm: 5.2,
      elevationGainM: 85,
      durationMinutes: 90,
    });
    expect((reEdited.match(/<mw:nightProfile\b/g) ?? []).length).toBe(1);
    expect((reEdited.match(/<metadata\b/g) ?? []).length).toBe(1);
    expect((reEdited.match(/xmlns:mw=/g) ?? []).length).toBe(1);

    const parsed2 = parseGpxXml(reEdited, 'ruta.gpx');
    expect(parsed2?.name).toBe('Ruta final');
    expect(parsed2?.nightProfile?.observed.rating).toBe(4);
    expect(parsed2?.nightProfile?.observed.note).toBe('Nota corregida.');
    expect(parsed2?.nightProfile?.advisory?.wetSlipRisk).toBe('critical');
    expect(parsed2?.nightProfile?.advisory?.note).toBe('Precaución con hielo.');
  });
});
