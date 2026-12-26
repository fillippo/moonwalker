import { beforeEach, describe, expect, it } from 'vitest';
import {
  compactGpxXmlForStorage,
  inferGpxSourceApp,
  MAX_SAVED_GPX_ROUTES,
  pruneSavedGpxEntries,
  useSavedGpxStore,
  type SavedGpxRoute,
} from '../useSavedGpxStore';

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Exported by Wikiloc -->
<gpx version="1.1">
  <trk>
    <name>Castell d'en Boix</name>
    <trkseg>
      <trkpt lat="41.874" lon="2.287"><ele>620</ele></trkpt>
      <trkpt lat="41.880" lon="2.295"><ele>740</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`;

describe('useSavedGpxStore', () => {
  beforeEach(() => {
    useSavedGpxStore.getState().clearAllRoutes();
  });

  it('compacta XML eliminando comentarios y saltos entre etiquetas', () => {
    const compacted = compactGpxXmlForStorage(`\uFEFF${SAMPLE_XML}`);
    expect(compacted.startsWith('<?xml')).toBe(true);
    expect(compacted).not.toContain('<!--');
    expect(compacted).toContain('<trkpt lat="41.874" lon="2.287"><ele>620</ele></trkpt>');
    expect(compacted.length).toBeLessThan(SAMPLE_XML.length);
  });

  it('deduplica por nombre y distancia y actualiza fecha/hora y app origen', () => {
    const store = useSavedGpxStore.getState();
    const first = store.saveRoute({
      name: "Castell d'en Boix",
      fileName: 'castell.gpx',
      receivedAtUtcMs: 1_700_000_000_000,
      distanceKm: 8.4,
      elevationGainM: 310,
      estimatedDurationMinutes: 165,
      startLat: 41.874,
      startLon: 2.287,
      centerLat: 41.877,
      centerLon: 2.291,
      xml: SAMPLE_XML,
    });
    expect(first).not.toBeNull();

    const second = useSavedGpxStore.getState().saveRoute({
      name: "castell d'en boix",
      fileName: 'Castell_d-en_Boix-Wikiloc.gpx',
      sourceApp: 'Wikiloc',
      receivedAtUtcMs: 1_700_000_900_000,
      distanceKm: 8.42,
      elevationGainM: 310,
      estimatedDurationMinutes: 165,
      startLat: 41.874,
      startLon: 2.287,
      centerLat: 41.877,
      centerLon: 2.291,
      xml: SAMPLE_XML,
    });

    const routes = useSavedGpxStore.getState().routes;
    expect(routes).toHaveLength(1);
    expect(second?.id).toBe(first?.id);
    expect(routes[0].receivedAtUtcMs).toBe(1_700_000_900_000);
    expect(routes[0].sourceApp).toBe('Wikiloc');
  });

  it('infiere la app origen desde el nombre del archivo cuando falta referrer', () => {
    expect(inferGpxSourceApp('', 'Ruta_Wikiloc_Taradell.gpx')).toBe('Wikiloc');
    expect(inferGpxSourceApp('', 'komoot-night-loop.gpx')).toBe('Komoot');
    expect(inferGpxSourceApp('', 'gaia_gps_ridge.gpx')).toBe('Gaia GPS');
    expect(inferGpxSourceApp('', 'outdooractive-tour.gpx')).toBe('Outdooractive');
    expect(inferGpxSourceApp('', 'suunto_track.gpx')).toBe('Suunto');
    expect(inferGpxSourceApp('', 'coros-ultra.gpx')).toBe('COROS');
    expect(inferGpxSourceApp('OsmAnd', 'track.gpx')).toBe('OsmAnd');
    expect(inferGpxSourceApp('', 'sendero.gpx')).toBe('');
  });

  it('limita el historial a MAX_SAVED_GPX_ROUTES entradas', () => {
    const many: SavedGpxRoute[] = Array.from({ length: MAX_SAVED_GPX_ROUTES + 5 }, (_, i) => ({
      id: `id_${i}`,
      name: `Ruta ${i}`,
      fileName: `ruta_${i}.gpx`,
      sourceApp: 'Wikiloc',
      receivedAtUtcMs: 1_700_000_000_000 - i * 1000,
      distanceKm: 5 + i * 0.2,
      elevationGainM: 120,
      estimatedDurationMinutes: 90,
      startLat: 41.8,
      startLon: 2.2,
      centerLat: 41.8,
      centerLon: 2.2,
      xml: '<gpx><trk/></gpx>',
    }));
    expect(pruneSavedGpxEntries(many)).toHaveLength(MAX_SAVED_GPX_ROUTES);
  });

  it('elimina una ruta individual correctamente', () => {
    const saved = useSavedGpxStore.getState().saveRoute({
      name: 'Matagalls',
      fileName: 'matagalls.gpx',
      sourceApp: 'Wikiloc',
      distanceKm: 12.1,
      elevationGainM: 760,
      estimatedDurationMinutes: 270,
      startLat: 41.8,
      startLon: 2.38,
      centerLat: 41.81,
      centerLon: 2.39,
      xml: SAMPLE_XML,
    });
    expect(useSavedGpxStore.getState().routes).toHaveLength(1);
    useSavedGpxStore.getState().removeRoute(saved!.id);
    expect(useSavedGpxStore.getState().routes).toHaveLength(0);
  });

  it('actualiza nombre, XML y metadatos nightProfile por id sin duplicar la ruta', () => {
    const saved = useSavedGpxStore.getState().saveRoute({
      name: 'Balenyà inicial',
      fileName: 'balenya.gpx',
      sourceApp: 'MoonWalker',
      distanceKm: 5.2,
      elevationGainM: 110,
      estimatedDurationMinutes: 85,
      startLat: 41.81,
      startLon: 2.23,
      centerLat: 41.82,
      centerLon: 2.24,
      xml: SAMPLE_XML,
    });
    expect(saved).not.toBeNull();

    const updated = useSavedGpxStore.getState().updateRouteMetadata({
      id: saved!.id,
      matchName: 'Balenyà inicial',
      matchDistanceKm: 5.2,
      name: 'Balenyà editada',
      xml: SAMPLE_XML.replace("Castell d'en Boix", 'Balenyà editada'),
      nightProfile: {
        version: '1.0',
        meta: {
          routeShape: 'out_and_back',
          weatherSource: 'live',
          daylightContext: 'day',
          season: 'winter',
          recordedStartUtc: '2026-12-25T10:20:00.000Z',
          recordedEndUtc: '2026-12-25T11:46:00.000Z',
        },
        observed: {
          rating: 4,
          note: 'Puente sobre arroyo.',
        },
      },
    });

    expect(updated?.id).toBe(saved!.id);
    const routes = useSavedGpxStore.getState().routes;
    expect(routes).toHaveLength(1);
    expect(routes[0].name).toBe('Balenyà editada');
    expect(routes[0].xml).toContain('Balenyà editada');
    expect(routes[0].nightProfile?.observed.rating).toBe(4);
    expect(routes[0].nightProfile?.observed.note).toBe('Puente sobre arroyo.');
  });
});
