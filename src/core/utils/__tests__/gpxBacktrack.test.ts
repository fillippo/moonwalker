import { describe, expect, it } from 'vitest';
import { parseGpxXml } from '@/core/utils/gpxParser';

const DEG_LAT_PER_M = 1 / 111_195;

function buildGpx(name: string, coords: Array<{ lat: number; lon: number; ele?: number }>): string {
  const pts = coords
    .map(
      (c) =>
        `<trkpt lat="${c.lat.toFixed(6)}" lon="${c.lon.toFixed(6)}">${
          c.ele !== undefined ? `<ele>${c.ele.toFixed(1)}</ele>` : ''
        }</trkpt>`,
    )
    .join('\n');
  return `<?xml version="1.0"?><gpx><trk><name>${name}</name><trkseg>${pts}</trkseg></trk></gpx>`;
}

describe('GPX backtracking spur detection & Pro cleanup', () => {
  const baseLat = 41.874;
  const baseLon = 2.287;
  const mLat = (m: number) => baseLat + m * DEG_LAT_PER_M;
  const mLon = (m: number) => baseLon + (m * DEG_LAT_PER_M) / Math.cos((baseLat * Math.PI) / 180);

  it('detects a ~250 m out-and-back spur in Basic (no pruning) and cleans it in Pro', () => {
    const pts: Array<{ lat: number; lon: number; ele: number }> = [];
    // Main trail going East 0 -> 1000 m
    for (let x = 0; x <= 1000; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });
    // Accidental North spur: 0 -> 250 m -> back to 0 m (at x=1000)
    for (let y = 50; y <= 250; y += 50) pts.push({ lat: mLat(y), lon: mLon(1000), ele: 502 });
    for (let y = 200; y >= 0; y -= 50) pts.push({ lat: mLat(y), lon: mLon(1000), ele: 502 });
    // Continue East 1050 -> 2000 m
    for (let x = 1050; x <= 2000; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });

    const xml = buildGpx('Test spur', pts);

    const basic = parseGpxXml(xml, 'test', { maxBacktrackCleanupMeters: 0 });
    expect(basic).not.toBeNull();
    expect(basic!.backtrackInfo?.detectedSpurCount).toBe(1);
    expect(basic!.backtrackInfo?.cleaned).toBe(false);
    expect(basic!.distanceKm).toBeCloseTo(2.5, 1);

    const pro = parseGpxXml(xml, 'test', { maxBacktrackCleanupMeters: 300 });
    expect(pro).not.toBeNull();
    expect(pro!.backtrackInfo?.detectedSpurCount).toBe(1);
    expect(pro!.backtrackInfo?.cleaned).toBe(true);
    expect(pro!.backtrackInfo?.originalDistanceKm).toBeCloseTo(2.5, 1);
    expect(pro!.distanceKm).toBeCloseTo(2.0, 1);
  });

  it('does NOT prune an uphill switchback where elevation rises > 15 m', () => {
    const pts: Array<{ lat: number; lon: number; ele: number }> = [];
    for (let x = 0; x <= 1000; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });
    // Switchback rising from 500 -> 530 m (+30 m gain)
    for (let y = 50; y <= 200; y += 50) pts.push({ lat: mLat(y), lon: mLon(1000), ele: 500 + y * 0.08 });
    for (let y = 150; y >= 0; y -= 50) pts.push({ lat: mLat(y), lon: mLon(1000), ele: 530 - y * 0.06 });
    for (let x = 1050; x <= 2000; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 530 });

    const xml = buildGpx('Switchback', pts);
    const pro = parseGpxXml(xml, 'switchback', { maxBacktrackCleanupMeters: 300 });
    expect(pro?.backtrackInfo).toBeNull();
    expect(pro?.distanceKm).toBeCloseTo(2.4, 1);
  });

  it('does NOT prune a distinct small circular scenic loop', () => {
    const pts: Array<{ lat: number; lon: number; ele: number }> = [];
    for (let x = 0; x <= 800; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });
    // Distinct circular loop radius 80 m (outbound/return sides ~160 m apart)
    for (let a = 0; a <= 360; a += 30) {
      const rad = (a * Math.PI) / 180;
      pts.push({ lat: mLat(80 * Math.sin(rad)), lon: mLon(880 - 80 * Math.cos(rad)), ele: 500 });
    }
    for (let x = 850; x <= 1800; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });

    const xml = buildGpx('Circular loop', pts);
    const pro = parseGpxXml(xml, 'loop', { maxBacktrackCleanupMeters: 500 });
    expect(pro?.backtrackInfo).toBeNull();
  });

  it('does NOT prune a real summit out-and-back exceeding 40% of total track', () => {
    const pts: Array<{ lat: number; lon: number; ele: number }> = [];
    for (let x = 0; x <= 1000; x += 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });
    for (let x = 950; x >= 0; x -= 50) pts.push({ lat: mLat(0), lon: mLon(x), ele: 500 });

    const xml = buildGpx('Full out-and-back', pts);
    const pro = parseGpxXml(xml, 'full', { maxBacktrackCleanupMeters: 1500 });
    expect(pro?.backtrackInfo).toBeNull();
    expect(pro?.distanceKm).toBeCloseTo(2.0, 1);
  });
});
