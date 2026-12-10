import { describe, expect, it } from 'vitest';
import {
  buildMoonWalkerDeepLink,
  buildWebcalEphemeridesUrl,
  parseMoonWalkerDeepLink,
} from '@/core/utils/deepLink';
import { parseGpxXml } from '@/core/utils/gpxParser';

describe('Ola 1 & Ola 2 Integrations (Deep Links, WebCal, GPX Importer)', () => {
  it('genera y parsea enlaces profundos interactivos con ubicación, fecha, hora y modo rojo', () => {
    const url = buildMoonWalkerDeepLink({
      latitude: 36.7213,
      longitude: -4.4214,
      name: 'Málaga',
      region: 'Andalucía, ES',
      dateIso: '2027-08-02',
      utcMs: Date.UTC(2027, 7, 2, 8, 48, 58),
    });

    expect(url).toContain('moonwalker.alvarvaillo.workers.dev');
    const parsed = parseMoonWalkerDeepLink(new URL(url).search);
    expect(parsed).not.toBeNull();
    expect(parsed!.location?.name).toBe('Málaga');
    expect(parsed!.location?.latitude).toBeCloseTo(36.7213, 3);
    expect(parsed!.location?.longitude).toBeCloseTo(-4.4214, 3);
    expect(parsed!.dateIso).toBe('2027-08-02');
    expect(parsed!.utcMs).toBe(Date.UTC(2027, 7, 2, 8, 48, 58));

    const redParsed = parseMoonWalkerDeepLink('?red=1');
    expect(redParsed?.activateRedMode).toBe(true);
  });

  it('genera enlaces webcal:// válidos para el feed de efemérides del Worker', () => {
    const webcal = buildWebcalEphemeridesUrl(
      { id: 'bcn', name: 'Barcelona', region: 'ES', latitude: 41.3874, longitude: 2.1686 },
      'es',
      'webcal',
    );
    expect(webcal.startsWith('webcal://moonwalker.alvarvaillo.workers.dev/api/ephemerides.ics?')).toBe(
      true,
    );
    expect(webcal).toContain('lat=41.39');
    expect(webcal).toContain('lon=2.17');
    expect(webcal).toContain('lang=es');
  });

  it('parsea rutas .gpx de Wikiloc/Komoot/Garmin calculando distancia, desnivel y duración estimada', () => {
    const sampleGpx = `<?xml version="1.0" encoding="UTF-8"?>
      <gpx version="1.1" creator="Wikiloc">
        <trk>
          <name>Cima del Matagalls Nocturna</name>
          <trkseg>
            <trkpt lat="41.7800" lon="2.3700"><ele>1100</ele></trkpt>
            <trkpt lat="41.7900" lon="2.3800"><ele>1350</ele></trkpt>
            <trkpt lat="41.8000" lon="2.3900"><ele>1697</ele></trkpt>
            <trkpt lat="41.7900" lon="2.3800"><ele>1350</ele></trkpt>
            <trkpt lat="41.7800" lon="2.3700"><ele>1100</ele></trkpt>
          </trkseg>
        </trk>
      </gpx>`;

    const route = parseGpxXml(sampleGpx, 'matagalls.gpx');
    expect(route).not.toBeNull();
    expect(route!.name).toBe('Cima del Matagalls Nocturna');
    expect(route!.pointCount).toBe(5);
    expect(route!.distanceKm).toBeGreaterThan(5);
    expect(route!.elevationGainM).toBeGreaterThanOrEqual(590);
    expect(route!.maxElevationM).toBe(1697);
    expect(route!.estimatedDurationMinutes).toBeGreaterThanOrEqual(120);
    expect(route!.estimatedDurationMinutes % 15).toBe(0);
  });
});
