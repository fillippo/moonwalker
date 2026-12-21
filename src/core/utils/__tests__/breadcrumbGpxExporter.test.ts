import { describe, expect, it } from 'vitest';
import {
  buildGpxFromBreadcrumbs,
  computeBreadcrumbsElevationGainM,
  simplifyBreadcrumbs,
} from '@/core/utils/breadcrumbGpxExporter';
import type { ActivityBreadcrumb } from '@/core/utils/activityRadarEngine';

describe('breadcrumbGpxExporter', () => {
  it('simplifies collinear points while keeping turns and endpoints', () => {
    const startMs = Date.UTC(2026, 11, 21, 20, 0, 0);
    const pts: ActivityBreadcrumb[] = [];
    // Tramo recto de 100 puntos hacia el norte
    for (let i = 0; i < 100; i += 1) {
      pts.push({
        lat: 41.75 + i * 0.0002,
        lon: 2.38,
        ele: 600 + i * 1.5,
        tsUtcMs: startMs + i * 15_000,
      });
    }
    // Giro brusco de 90° hacia el este (50 puntos)
    const cornerLat = pts[pts.length - 1].lat;
    for (let i = 1; i <= 50; i += 1) {
      pts.push({
        lat: cornerLat,
        lon: 2.38 + i * 0.0002,
        ele: 750,
        tsUtcMs: startMs + (100 + i) * 15_000,
      });
    }

    const simplified = simplifyBreadcrumbs(pts, 10, 400);
    expect(simplified.length).toBeLessThan(10);
    expect(simplified[0]).toEqual(pts[0]);
    expect(simplified[simplified.length - 1]).toEqual(pts[pts.length - 1]);
  });

  it('caps dense tracks at maxPoints', () => {
    const startMs = Date.UTC(2026, 11, 21, 20, 0, 0);
    const zigzag: ActivityBreadcrumb[] = [];
    for (let i = 0; i < 600; i += 1) {
      zigzag.push({
        lat: 41.75 + i * 0.0003,
        lon: 2.38 + (i % 2 === 0 ? 0.0005 : -0.0005),
        tsUtcMs: startMs + i * 10_000,
      });
    }
    const simplified = simplifyBreadcrumbs(zigzag, 5, 120);
    expect(simplified.length).toBeLessThanOrEqual(120);
    expect(simplified[0]).toEqual(zigzag[0]);
    expect(simplified[simplified.length - 1]).toEqual(zigzag[zigzag.length - 1]);
  });

  it('builds valid GPX 1.1 XML with escaping, elevation, and UTC timestamps', () => {
    const startMs = Date.UTC(2026, 11, 21, 21, 0, 0);
    const pts: ActivityBreadcrumb[] = [
      { lat: 41.766, lon: 2.383, ele: 1120.4, tsUtcMs: startMs },
      { lat: 41.77, lon: 2.385, ele: 1140.8, tsUtcMs: startMs + 600_000 },
      { lat: 41.775, lon: 2.388, ele: 1185.2, tsUtcMs: startMs + 1_200_000 },
    ];
    const built = buildGpxFromBreadcrumbs(pts, { name: 'Matagalls & Serra <Nocturna>' });
    expect(built).not.toBeNull();
    expect(built!.xml).toContain('<gpx version="1.1" creator="MoonWalker"');
    expect(built!.xml).toContain('Matagalls &amp; Serra &lt;Nocturna&gt;');
    expect(built!.xml).toContain('<ele>1120.4</ele>');
    expect(built!.xml).toContain('<time>2026-12-21T21:00:00.000Z</time>');
    expect(built!.elevationGainM).toBe(65);
    expect(built!.distanceKm).toBeGreaterThan(0.5);
    expect(built!.fileName.endsWith('.gpx')).toBe(true);
  });

  it('computes elevation gain with 3m hysteresis', () => {
    const pts: ActivityBreadcrumb[] = [
      { lat: 0, lon: 0, ele: 100, tsUtcMs: 0 },
      { lat: 0, lon: 0, ele: 101.2, tsUtcMs: 1 }, // ruido < 3m
      { lat: 0, lon: 0, ele: 104, tsUtcMs: 2 }, // +4m desde 100
      { lat: 0, lon: 0, ele: 102, tsUtcMs: 3 }, // ruido < 3m
      { lat: 0, lon: 0, ele: 110, tsUtcMs: 4 }, // +6m desde 104
    ];
    expect(computeBreadcrumbsElevationGainM(pts)).toBe(10);
  });
});
