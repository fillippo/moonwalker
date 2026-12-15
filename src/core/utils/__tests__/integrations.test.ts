import { describe, expect, it } from 'vitest';
import { getV12Strings } from '@/core/i18n/v12Strings';
import { V20_STRINGS } from '@/core/i18n/v20Strings';
import { getSelectedLocation, useMoonWalkerStore } from '@/core/state/useMoonWalkerStore';
import {
  aggregateAreaCanopyAnalysis,
  aggregateGpxCanopyAnalysis,
  buildAreaSampleCoords,
  buildRouteTerrainNarrative,
} from '@/core/utils/routeTerrainAnalyzer';
import {
  buildMoonWalkerDeepLink,
  buildWebcalEphemeridesUrl,
  parseMoonWalkerDeepLink,
} from '@/core/utils/deepLink';
import {
  decodeHtmlEntities,
  extractDurationMinutesFromText,
  parseSharedRouteText,
} from '@/core/utils/externalRouteResolver';
import {
  buildCustomWalkIcsContent,
  buildEphemeridesTwoYearIcsContent,
  calculateFeelsLikeC,
  formatWindWithDirection,
  windDirectionArrowChar,
} from '@/core/utils/formatters';
import { parseGpxXml } from '@/core/utils/gpxParser';
import { moonNightRepository } from '@/core/network';
import { setActiveTimeZone } from '@/core/utils/timeUtils';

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
    expect(route!.elevationProfile.length).toBe(5);
    expect(route!.estimatedDurationMinutes).toBeGreaterThanOrEqual(120);
    expect(route!.estimatedDurationMinutes % 15).toBe(0);
  });

  it('parsea enlaces compartidos desde Wikiloc y Google Maps sin requerir .gpx', () => {
    const wikiloc = parseSharedRouteText(
      '¡Mira esta ruta en Wikiloc! Ascensión al Matagalls https://es.wikiloc.com/rutas-senderismo/matagalls-12345678',
    );
    expect(wikiloc.sourceApp).toBe('wikiloc');
    expect(wikiloc.sourceLabel).toBe('Wikiloc');
    expect(wikiloc.url).toBe('https://es.wikiloc.com/rutas-senderismo/matagalls-12345678');
    expect(wikiloc.cleanTitle).toBe('Ascensión al Matagalls');

    const maps = parseSharedRouteText('https://www.google.com/maps/@41.7731,2.3822,15z');
    expect(maps.sourceApp).toBe('maps');
    expect(maps.inlineCoords?.lat).toBeCloseTo(41.7731, 3);
    expect(maps.inlineCoords?.lon).toBeCloseTo(2.3822, 3);
  });

  it('genera .ics enriquecido con doble aviso (día anterior + mismo día) y enlace a Wikiloc', () => {
    const ics = buildCustomWalkIcsContent({
      location: { id: 'm', name: 'Montseny', region: 'ES', latitude: 41.7731, longitude: 2.3822 },
      startUtcMs: Date.UTC(2026, 11, 24, 21, 0, 0),
      durationMinutes: 180,
      averageScore: 95,
      illuminationPercent: 98,
      cloudsPercent: 5,
      lang: 'es',
      alarmDayBefore: true,
      alarmSameDayMinutes: 120,
      routeName: 'Matagalls Nocturna',
      routeSourceLabel: 'Wikiloc',
      routeUrl: 'https://es.wikiloc.com/rutas-senderismo/matagalls-12345678',
      distanceKm: 11.4,
      elevationGainM: 620,
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('TRIGGER:-PT120M');
    expect(ics).toContain('URL:https://es.wikiloc.com/rutas-senderismo/matagalls-12345678');
    // Nunca exponer enlaces técnicos de workers.dev en eventos de calendario
    expect(ics).not.toContain('workers.dev');
  });

  it('calcula sensación térmica (Wind Chill / Steadman) continua sin saltos en 4.8 km/h ni 10 °C y flecha de dirección', () => {
    // 5 °C con 20 km/h (5.56 m/s) -> sensación térmica sensiblemente menor (~1.4 °C)
    const coldFeels = calculateFeelsLikeC(5.0, 5.56, 75);
    expect(coldFeels).toBeLessThan(3.0);
    expect(coldFeels).toBeGreaterThan(-1.0);

    // Continuidad en el umbral WMO de 4.8 km/h (evita saltos bruscos de 2 °C en noches con brisa suave)
    const below48 = calculateFeelsLikeC(2.0, 4.7 / 3.6, 85);
    const at48 = calculateFeelsLikeC(2.0, 4.8 / 3.6, 85);
    expect(Math.abs(at48 - below48)).toBeLessThan(0.2);
    expect(below48).toBeLessThan(1.2); // a 4.7 km/h ya refleja enfriamiento progresivo (no 2.0 °C plano)
    expect(calculateFeelsLikeC(2.0, 0, 85)).toBe(2.0); // en calma total ST == T

    // Continuidad al cruzar 10 °C con viento de 15 km/h
    const t99 = calculateFeelsLikeC(9.9, 15 / 3.6, 70);
    const t101 = calculateFeelsLikeC(10.1, 15 / 3.6, 70);
    expect(Math.abs(t101 - t99)).toBeLessThan(0.4);

    // Norte (0°) sopla hacia el Sur (↓); Este (90°) hacia el Oeste (←); Sur (180°) hacia el Norte (↑)
    expect(windDirectionArrowChar(0)).toBe('↓');
    expect(windDirectionArrowChar(90)).toBe('←');
    expect(windDirectionArrowChar(180)).toBe('↑');
    expect(windDirectionArrowChar(270)).toBe('→');

    const formatted = formatWindWithDirection(3.5, 'kmh', 45, 'es');
    expect(formatted).toContain('↙');
    expect(formatted).toContain('NE');
  });

  it('extrae y redondea a pasos de 15 min la duración de rutas de Wikiloc/Komoot/AllTrails y marcas <time> en GPX', () => {
    expect(extractDurationMinutesFromText('Matagalls · 2 h 38 min · 11 km')).toBe(165);
    expect(extractDurationMinutesFromText('Komoot Tour 03:20 h https://www.komoot.com/tour/123')).toBe(195);
    expect(extractDurationMinutesFromText('{"duration":"PT2H44M"}')).toBe(165);
    expect(extractDurationMinutesFromText('Ruta corta 85 min')).toBe(90);

    const parsedShared = parseSharedRouteText(
      '¡Mira esta ruta en Wikiloc! Pedraforca (3 h 10 min) https://es.wikiloc.com/rutas-senderismo/pedraforca-999999',
    );
    expect(parsedShared.inlineDurationMinutes).toBe(195);

    const gpxWithTimes = `<?xml version="1.0" encoding="UTF-8"?>
      <gpx version="1.1"><trk><name>Ruta Crono</name><trkseg>
        <trkpt lat="41.770" lon="2.380"><ele>1000</ele><time>2026-12-13T19:00:00Z</time></trkpt>
        <trkpt lat="41.785" lon="2.390"><ele>1240</ele><time>2026-12-13T21:22:00Z</time></trkpt>
      </trkseg></trk></gpx>`;
    const parsedGpx = parseGpxXml(gpxWithTimes);
    expect(parsedGpx).not.toBeNull();
    // 2h 22m = 142 min -> redondeo a 15 min = 135 min
    expect(parsedGpx!.estimatedDurationMinutes).toBe(135);
  });

  it('decodifica entidades HTML numéricas (ej. cirílico de Wikiloc), usa ubicación temporal sin contaminar favoritos y adapta el tono del mensaje compartido', () => {
    const rawYakutsk = '&#1071;&#1082;&#1091;&#1090;&#1089;&#1082;-&#1053;&#1080;&#1078;';
    expect(decodeHtmlEntities(rawYakutsk)).toBe('Якутск-Ниж');
    expect(decodeHtmlEntities('Ruta &amp; Cima &#x42F;&nbsp;&ndash; 2026')).toBe('Ruta & Cima Я – 2026');
    // Entidades truncadas al final (ej. si un servidor corta a 96 caracteres en mitad de una entidad)
    expect(decodeHtmlEntities('&#1071;&#1082;&#1091;&#1090;&#1089;&#1082; -&#1053;&#1080;&#1078;&#1085;&#1080;&#1081; &#1041;&#')).toBe('Якутск -Нижний Б');
    expect(decodeHtmlEntities('Ruta &#108')).toBe('Ruta');

    const parsed = parseSharedRouteText(
      `¡Mira esta ruta en Wikiloc! ${rawYakutsk} https://es.wikiloc.com/rutas-senderismo/iakutsk-nizhnii-bestiakh-iakutsk-253243645`,
    );
    expect(parsed.cleanTitle).toBe('Якутск-Ниж');
    expect(parsed.cleanTitle).not.toContain('&#');

    // Ubicación temporal de ruta: NO añade a savedLocations automáticamente y restaura al cerrar
    const initialCount = useMoonWalkerStore.getState().savedLocations.length;
    const prevSelected = getSelectedLocation(useMoonWalkerStore.getState());
    useMoonWalkerStore.getState().setEphemeralRouteLocation({
      id: 'route_62.030_129.730',
      name: 'Yakutsk',
      region: 'Sajá, RU',
      latitude: 62.03,
      longitude: 129.73,
      timeZone: 'Asia/Yakutsk',
    });
    expect(useMoonWalkerStore.getState().savedLocations.length).toBe(initialCount);
    expect(getSelectedLocation(useMoonWalkerStore.getState()).name).toBe('Yakutsk');

    useMoonWalkerStore.getState().clearLinkedRoute();
    expect(getSelectedLocation(useMoonWalkerStore.getState()).id).toBe(prevSelected.id);

    // Coherencia del mensaje compartido según puntuación
    const esStrings = getV12Strings('es');
    expect(esStrings.shareDefaultOptimalMsg('Yakutsk', 'Vie, 18 dic', '20:30–02:30', '6h', 21)).not.toContain('ideal');
    expect(esStrings.shareDefaultOptimalMsg('Yakutsk', 'Vie, 18 dic', '20:30–02:30', '6h', 78)).toContain('ideal');
  });

  it('calcula derivadas de pendiente por tercios en GPX, análisis de zonas frondosas y guía de iniciación en los 8 idiomas', () => {
    // Track sintético de ~3 km: subida fuerte en 1.er tercio (+20%), llano en 2.º tercio, bajada fuerte en 3.er tercio (-18%)
    const pts: string[] = [];
    for (let i = 0; i <= 30; i += 1) {
      const lat = 41.77 + i * 0.0009; // ~100 m por paso
      let ele = 1000;
      if (i <= 10) ele = 1000 + i * 20; // +200 m en 1 km (~+20%)
      else if (i <= 20) ele = 1200; // llano en cresta
      else ele = 1200 - (i - 20) * 18; // -180 m en 1 km (~-18%)
      pts.push(`<trkpt lat="${lat.toFixed(5)}" lon="2.38000"><ele>${ele}</ele></trkpt>`);
    }
    const gpxXml = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1"><trk><name>Cresta Montseny</name><trkseg>${pts.join('')}</trkseg></trk></gpx>`;
    const parsed = parseGpxXml(gpxXml);
    expect(parsed).not.toBeNull();
    expect(parsed!.sampledCoords).toHaveLength(12);
    expect(parsed!.slopeSummary).not.toBeNull();
    expect(parsed!.slopeSummary!.steepClimbThirdIndex).toBe(0);
    expect(parsed!.slopeSummary!.steepDescentThirdIndex).toBe(2);
    expect(parsed!.slopeSummary!.maxClimbPercent).toBeGreaterThanOrEqual(15);
    expect(parsed!.slopeSummary!.maxDescentPercent).toBeGreaterThanOrEqual(15);

    // 1.er tercio bosque (4/4), 2.º despejado (0/4), 3.er tercio bosque (3/4)
    const canopyAnalysis = aggregateGpxCanopyAnalysis({
      samples: [true, true, true, true, false, false, false, false, true, true, true, false],
      source: 'esa_worldcover_10m',
      slopeSummary: parsed!.slopeSummary,
      distanceKm: parsed!.distanceKm,
      elevationGainM: parsed!.elevationGainM,
    });
    expect(canopyAnalysis.canopyThirds).toEqual(['dense', 'open', 'dense']);
    const narrative = buildRouteTerrainNarrative(canopyAnalysis, 'es');
    expect(narrative.headline).toContain('tapado (bosque)');
    expect(narrative.headline).toContain('despejado');
    expect(narrative.details.some((d) => d.includes('1.er tercio') && d.includes('3.er tercio'))).toBe(true);
    expect(narrative.details.some((d) => d.includes('Descenso pronunciado'))).toBe(true);

    // Modo sin .gpx (estimación de entorno por radio + pendiente media)
    const areaCoords = buildAreaSampleCoords(41.7731, 2.3822);
    expect(areaCoords).toHaveLength(9);
    const areaAnalysis = aggregateAreaCanopyAnalysis({
      samples: [true, true, true, true, true, true, false, false, true],
      source: 'esa_worldcover_10m',
      distanceKm: 10,
      elevationGainM: 600,
    });
    const areaNarrative = buildRouteTerrainNarrative(areaAnalysis, 'es');
    expect(areaNarrative.headline).toContain('boscoso');
    expect(areaNarrative.details.some((d) => d.includes('+600 m'))).toBe(true);

    // Verificar que los 8 idiomas tienen exactamente 10 consejos de iniciación nocturna
    for (const lang of Object.keys(V20_STRINGS) as Array<keyof typeof V20_STRINGS>) {
      expect(V20_STRINGS[lang].guideTips).toHaveLength(10);
    }

    // Verificar que el calendario .ics de 2 años de efemérides es válido y no expone URLs internas workers.dev
    const ephemIcs = buildEphemeridesTwoYearIcsContent(
      {
        id: 'taradell',
        name: 'Taradell',
        region: 'Cataluña, ES',
        latitude: 41.87,
        longitude: 2.28,
      },
      [
        { id: 'per-2027', label: 'Perseidas', detail: '~100/h', utcMs: Date.UTC(2027, 7, 12, 22, 0), durationMinutes: 240 },
        { id: 'se-2027', label: 'Eclipse solar total', detail: '100%', utcMs: Date.UTC(2027, 7, 2, 8, 45), durationMinutes: 120 },
      ],
    );
    expect(ephemIcs).toContain('BEGIN:VCALENDAR');
    expect(ephemIcs).toContain('Perseidas');
    expect(ephemIcs).toContain('Eclipse solar total');
    expect(ephemIcs).not.toContain('workers.dev');
  });

  it('respeta la zona horaria explícita de cada ciudad en buildOperationalNightForecast sin contaminación global', () => {
    setActiveTimeZone('Europe/Madrid');
    const ref = new Date('2026-12-15T15:00:00Z');
    const emptyWeather = { hourly: [], source: 'offline_fallback' as const, updatedAtUtcMs: null };

    const madrid = moonNightRepository.buildOperationalNightForecast({
      latitude: 41.87,
      longitude: 2.28,
      referenceDate: ref,
      autoAlignToActiveNight: false,
      timeZone: 'Europe/Madrid',
      weatherResult: emptyWeather,
    });
    const yakutsk = moonNightRepository.buildOperationalNightForecast({
      latitude: 62.03,
      longitude: 129.73,
      referenceDate: ref,
      autoAlignToActiveNight: false,
      timeZone: 'Asia/Yakutsk',
      weatherResult: emptyWeather,
    });

    // Madrid (UTC+1) inicia su Noche Operativa a las 11:00 UTC del 15 dic;
    // Yakutsk (UTC+9) ya está en el 16 dic a las 15:00 UTC (00:00 local) -> 12:00 local = 03:00 UTC del 16 dic
    expect(madrid.bounds.startUtcMs).toBe(Date.UTC(2026, 11, 15, 11, 0));
    expect(yakutsk.bounds.startUtcMs).toBe(Date.UTC(2026, 11, 16, 3, 0));
    expect(yakutsk.bounds.startUtcMs).not.toBe(madrid.bounds.startUtcMs);
  });
});
