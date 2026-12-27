/**
 * Generador automático de Assets Oficiales de Google Play para MoonWalker (v1.0.6+):
 * - 8 capturas promocionales de alto impacto (1080x1920 PNG) en 5 idiomas (ES / CA / EN / FR / DE)
 *   usando la app REAL + diapositiva comparativa Base Gratis vs. Pro
 * - Feature Graphic cinematográfico (1024x500 PNG) en 5 idiomas (ES / CA / EN / FR / DE)
 * - Icono oficial recortado a 512x512 PNG (si se pasa --icon)
 * - Sincroniza automáticamente el pack español listo para subir en store_assets/google_play/SUBIR_A_PLAY_CONSOLE/
 *
 * Uso:
 *   node scripts/generate-store-assets.mjs [--icon <path>] [--banner <path>] [--langs es,ca,en,fr,de]
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'store_assets', 'google_play');
const READY_DIR = path.join(OUT_DIR, 'SUBIR_A_PLAY_CONSOLE');

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

// Fechas astronómicas exactas para capturas ultra-vistosas:
// 1) Noche de Luna Llena radiante (98.8% luz, +57.1° altitud en Montseny)
const FULL_MOON_DATE_ISO = '2026-12-24';
const FULL_MOON_UTC_MS = 1798151400000; // 2026-12-24T22:30:00Z
// 2) Eclipse Solar Total del 2 de agosto de 2027 en Málaga (100% totalidad + corona)
const ECLIPSE_DATE_ISO = '2027-08-02';
const ECLIPSE_UTC_MS = 1817196538000; // 2027-08-02T08:48:58Z

function findBrowser() {
  for (const p of EDGE_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No se encontró Microsoft Edge ni Chrome para renderizar las capturas.');
}

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

const ICON_SRC = parseArg('--icon');
const DEFAULT_BANNER_PATH = path.join(OUT_DIR, 'feature_bg_v2.jpg');
const BANNER_SRC = parseArg('--banner') || (fs.existsSync(DEFAULT_BANNER_PATH) ? DEFAULT_BANNER_PATH : null);
const LANGS_ARG = parseArg('--langs');
const SLIDES_ARG = parseArg('--slides');
const FOLDABLE_SLIDES_ARG = parseArg('--foldable-slides');
const FOLDABLES_ONLY = process.argv.includes('--foldables-only');
const FEATURES_ONLY = process.argv.includes('--features-only');
const TARGET_LANGS = LANGS_ARG
  ? LANGS_ARG.split(',').map((s) => s.trim()).filter(Boolean)
  : ['es', 'ca', 'en', 'fr', 'de'];
const TARGET_SLIDE_IDXS = SLIDES_ARG
  ? new Set(SLIDES_ARG.split(',').map((s) => Number(s.trim())).filter(Number.isFinite))
  : null;
const TARGET_FOLDABLE_IDXS = FOLDABLE_SLIDES_ARG
  ? new Set(FOLDABLE_SLIDES_ARG.split(',').map((s) => Number(s.trim())).filter(Number.isFinite))
  : null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

const FULL_MOON_URL = `/?date=${FULL_MOON_DATE_ISO}&t=${FULL_MOON_UTC_MS}`;
const LINKED_ROUTE_URL = `/?date=${FULL_MOON_DATE_ISO}&t=${FULL_MOON_UTC_MS}&linkedRoute=Matagalls%20Nocturna&linkedSource=Wikiloc&linkedKm=11.4&linkedGain=620&linkedDur=180`;
const ECLIPSE_MALAGA_URL = `/?lat=36.7213&lon=-4.4214&name=M%C3%A1laga&date=${ECLIPSE_DATE_ISO}&t=${ECLIPSE_UTC_MS}`;

const SLIDES = {
  es: [
    {
      file: '01_home_moon_score.png',
      ambientBg: true,
      badge: 'MOONWALKER · GUÍA NOCTURNA',
      title: 'Se adapta a tu actividad nocturna',
      subtitle: 'Ej.: Caminata, Running / Trail, Trineos o Aurora · intensidad y experiencia',
      tabIndex: 0,
      openAction: 'activity_picker',
      scrollY: 0,
      nightVision: false,
      proPreview: false,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '02_calendar_magic_radar.png',
      badge: 'CALENDARIO MENSUAL · RADAR NOCHE MÁGICA',
      title: 'Encuentra la próxima Noche Mágica',
      subtitle: '3 días de clima gratis · Calendario mensual y Radar de fines de semana en Pro',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      forecastViewMode: 'month',
    },
    {
      file: '03_route_gpx_planner.png',
      badge: 'WIKILOC · KOMOOT · .GPX · MW:NIGHT-V1',
      title: 'Comparte tu ruta .gpx con metadatos nocturnos',
      subtitle: 'Guarda .gpx con luna, clima y avisos mw:night-v1, limpia desvíos y comparte enlace',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '04_live_radar_gpx.png',
      badge: 'RUTA 2D · PERFILES · 100 % OFFLINE',
      title: 'Orientación 2D y alertas sin cobertura',
      subtitle: 'Tramo hecho y por delante, peligros a escala, giros bruscos, Aurora y botón SOS',
      tabIndex: 0,
      openAction: 'live_radar_gpx',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '05_compass_3d_terrain.png',
      badge: 'BRÚJULA 3D · RELIEVE 30M · ZOOM',
      title: 'Sabe exactamente por dónde saldrá la Luna',
      subtitle: 'Brújula 3D, horizonte real con relieve 30m (Pro) y tarjetas con zoom táctil',
      tabIndex: 0,
      scrollY: 790,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '06_oled_red_night_vision.png',
      ambientBg: true,
      badge: 'VISIÓN ESCOTÓPICA · ROJO OLED #000',
      title: 'Conservas una visión nocturna única',
      subtitle: 'Sin deslumbrarte ves en blanco y negro tras 20 min · filtro rojo #000 y linterna discreta',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '07_solar_eclipse_ephemerides.png',
      badge: 'EXTRA · ECLIPSE SOLAR 2027 Y EFEMÉRIDES',
      title: 'Simula eclipses, superlunas y meteoros',
      subtitle: 'Física real de eclipses solares y lunares, corona solar y agenda .ics offline',
      tabIndex: 0,
      scrollY: 225,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
    },
    {
      file: '08_free_vs_pro_value.png',
      type: 'comparison',
      badge: 'SIN ANUNCIOS · SIN CUENTAS · 100% PRIVADO',
      title: 'Gratis para empezar. Irresistible en Pro.',
      subtitle: 'Todo lo esencial es gratis para siempre. Desbloquea el pack completo por menos que un café.',
      baseHeading: 'VERSIÓN BASE',
      basePrice: 'Gratis',
      baseTag: '0 anuncios · Para siempre',
      baseItems: [
        'Puntuación 0–100 + luz natural y guía de frontal',
        'Luna hiperrealista con nubes, cirros, niebla y lluvia',
        'Rojo OLED, linterna giro Vol +/− y alertas de seguridad',
        'Seguimiento .gpx offline, migas, bosque y pendientes',
        '3 días clima, rutas .gpx, 2 efemérides y 2 lugares',
      ],
      proHeading: 'MOONWALKER PRO',
      proPrice: '3,99 €/año',
      proAlt: 'o 11,99 € pago único vitalicio',
      proTag: 'Desbloqueo total',
      proItems: [
        'Eclipses, superlunas y meteoros + agenda 2 años (.ics)',
        'Relieve real 30m, 7 días clima + simulador arco 5 días',
        'Calendario mensual, Radar mágico y lugares ∞',
        'Sincronización en la nube con código privado',
        'Limpieza y edición avanzada de rutas .gpx',
      ],
      footerNote: 'Cálculo astronómico 100% offline · Funciona sin cobertura en alta montaña',
    },
  ],
  ca: [
    {
      file: '01_home_moon_score.png',
      ambientBg: true,
      badge: 'MOONWALKER · GUIA NOCTURNA',
      title: 'S’adapta a la teva activitat nocturna',
      subtitle: 'Ex.: Caminada, Running / Trail, Trineus o Aurora · intensitat i experiència',
      tabIndex: 0,
      openAction: 'activity_picker',
      scrollY: 0,
      nightVision: false,
      proPreview: false,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '02_calendar_magic_radar.png',
      badge: 'CALENDARI MENSUAL · RADAR NIT MÀGICA',
      title: 'Troba la propera Nit Màgica',
      subtitle: '3 dies de clima gratis · Calendari mensual i Radar de caps de setmana a Pro',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      forecastViewMode: 'month',
    },
    {
      file: '03_route_gpx_planner.png',
      badge: 'WIKILOC · KOMOOT · .GPX · MW:NIGHT-V1',
      title: 'Comparteix el .gpx amb metadades nocturnes',
      subtitle: 'Desa .gpx amb lluna, clima i avisos mw:night-v1, neteja desviaments i enllaç',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '04_live_radar_gpx.png',
      badge: 'RUTA 2D · PERFILS · 100 % OFFLINE',
      title: 'Orientació 2D i alertes sense cobertura',
      subtitle: 'Tram fet i per davant, perills a escala, girs bruscos, Aurora i botó SOS',
      tabIndex: 0,
      openAction: 'live_radar_gpx',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '05_compass_3d_terrain.png',
      badge: 'BRÚIXOLA 3D · RELLEU 30M · ZOOM',
      title: 'Sàpigues exactament per on surt la Lluna',
      subtitle: 'Brúixola 3D, horitzó real amb relleu 30m (Pro) i targetes amb zoom tàctil',
      tabIndex: 0,
      scrollY: 790,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '06_oled_red_night_vision.png',
      ambientBg: true,
      badge: 'VISIÓ ESCOTÒPICA · VERMELL OLED #000',
      title: 'Conserves una visió nocturna única',
      subtitle: 'Sense enlluernar-te veus en blanc i negre als 20 min · filtre #000 i llanterna discreta',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '07_solar_eclipse_ephemerides.png',
      badge: 'EXTRA · ECLIPSI SOLAR 2027 I EFEMÈRIDES',
      title: 'Simula eclipsis, superllunes i meteors',
      subtitle: 'Física real d’eclipsis solars i lunars, corona solar i agenda .ics offline',
      tabIndex: 0,
      scrollY: 225,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
    },
    {
      file: '08_free_vs_pro_value.png',
      type: 'comparison',
      badge: 'SENSE ANUNCIS · SENSE COMPTES · 100% PRIVAT',
      title: 'Gratis per començar. Irresistible en Pro.',
      subtitle: 'Tot l’essencial és gratis per sempre. Desbloqueja el pack complet per menys d’un cafè.',
      baseHeading: 'VERSIÓ BASE',
      basePrice: 'Gratis',
      baseTag: '0 anuncis · Per sempre',
      baseItems: [
        'Puntuació 0–100 + llum natural i guia de frontal',
        'Lluna hiperrealista amb núvols, boira i pluja',
        'Vermell OLED, llanterna gir Vol +/− i seguretat',
        'Seguiment .gpx offline, molles, bosc i pendents',
        '3 dies clima, rutes .gpx, 2 efemèrides i 2 llocs',
      ],
      proHeading: 'MOONWALKER PRO',
      proPrice: '3,99 €/any',
      proAlt: 'o 11,99 € pagament únic vitalici',
      proTag: 'Desbloqueig total',
      proItems: [
        'Eclipsis, superllunes i meteors + agenda 2 anys (.ics)',
        'Relleu real 30m, 7 dies clima + simulador arc 5 dies',
        'Calendari mensual, Radar màgic i llocs ∞',
        'Sincronització al núvol amb codi privat',
        'Neteja i edició avançada de rutes .gpx',
      ],
      footerNote: 'Càlcul astronòmic 100% offline · Funciona sense cobertura a l’alta muntanya',
    },
  ],
  en: [
    {
      file: '01_home_moon_score.png',
      ambientBg: true,
      badge: 'MOONWALKER · NIGHT GUIDE',
      title: 'Adapts to your night activity',
      subtitle: 'E.g. Hike, Trail Running, Sled or Aurora · tune intensity & experience',
      tabIndex: 0,
      openAction: 'activity_picker',
      scrollY: 0,
      nightVision: false,
      proPreview: false,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '02_calendar_magic_radar.png',
      badge: 'MONTHLY CALENDAR · MAGIC NIGHT RADAR',
      title: 'Spot your next Magic Night in seconds',
      subtitle: '3 days of weather free · Full monthly calendar & Weekend Radar in Pro',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      forecastViewMode: 'month',
    },
    {
      file: '03_route_gpx_planner.png',
      badge: 'WIKILOC · KOMOOT · .GPX · MW:NIGHT-V1',
      title: 'Share .gpx trails with night metadata',
      subtitle: 'Save moon, weather & mw:night-v1 advisories, clean wrong turns & share links',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '04_live_radar_gpx.png',
      badge: '2D ROUTE · PROFILES · 100% OFFLINE',
      title: '2D guidance & alerts with no signal',
      subtitle: 'Done vs. ahead trail, scaled hazards, sharp turns, Aurora & 1-tap SOS',
      tabIndex: 0,
      openAction: 'live_radar_gpx',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '05_compass_3d_terrain.png',
      badge: '3D SKY COMPASS · 30M RELIEF · ZOOM',
      title: 'Know exactly where the Moon rises',
      subtitle: '3D Compass, real 30m mountain horizon correction (Pro) & tap-to-zoom cards',
      tabIndex: 0,
      scrollY: 790,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '06_oled_red_night_vision.png',
      ambientBg: true,
      badge: 'SCOTOPIC VISION · OLED RED #000',
      title: 'Your eyes retain true night vision',
      subtitle: 'After 20 min without glare you see in B&W · pure #000 red filter & subtle torch',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '07_solar_eclipse_ephemerides.png',
      badge: 'BONUS · 2027 SOLAR ECLIPSE & EPHEMERIDES',
      title: 'Simulate eclipses, supermoons & meteors',
      subtitle: 'Physics-accurate solar & lunar eclipses, solar corona & offline .ics calendar',
      tabIndex: 0,
      scrollY: 225,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
    },
    {
      file: '08_free_vs_pro_value.png',
      type: 'comparison',
      badge: 'NO ADS · NO ACCOUNTS · 100% PRIVATE',
      title: 'Free to start. Irresistible in Pro.',
      subtitle: 'Everything essential stays free forever. Unlock the full suite for less than a coffee.',
      baseHeading: 'FREE EDITION',
      basePrice: 'Free',
      baseTag: '0 ads · Forever',
      baseItems: [
        '0–100 Moon Score + natural light & headlamp guide',
        'Hyperrealistic Moon with clouds, fog & rain',
        'OLED Red, twist torch Vol +/− & full safety alerts',
        'Offline .gpx tracking, breadcrumbs, canopy & slopes',
        '3-day weather, .gpx library, 2 ephemerides & 2 places',
      ],
      proHeading: 'MOONWALKER PRO',
      proPrice: '€3.99/yr',
      proAlt: 'or €11.99 one-time lifetime unlock',
      proTag: 'Full access',
      proItems: [
        'Eclipses, supermoons & meteors + 2-year .ics feed',
        'Real 30m mountain relief, 7-day & 5-day arc sim',
        'Monthly calendar, Magic Radar & ∞ saved places',
        'Private-code cloud sync across devices',
        'Advanced .gpx cleanup & metadata editing',
      ],
      footerNote: '100% offline astronomical engine · Built for signal-free backcountry trails',
    },
  ],
  fr: [
    {
      file: '01_home_moon_score.png',
      ambientBg: true,
      badge: 'MOONWALKER · GUIDE NOCTURNE',
      title: 'S’adapte à votre activité nocturne',
      subtitle: 'Ex. : Rando, Trail, Traîneau ou Aurores · intensité et expérience',
      tabIndex: 0,
      openAction: 'activity_picker',
      scrollY: 0,
      nightVision: false,
      proPreview: false,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '02_calendar_magic_radar.png',
      badge: 'CALENDRIER MENSUEL · RADAR NUIT MAGIQUE',
      title: 'Repérez votre prochaine Nuit Magique',
      subtitle: '3 jours météo gratuits · Calendrier mensuel et Radar week-end en Pro',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      forecastViewMode: 'month',
    },
    {
      file: '03_route_gpx_planner.png',
      badge: 'WIKILOC · KOMOOT · .GPX · MW:NIGHT-V1',
      title: 'Partagez vos .gpx avec métadonnées de nuit',
      subtitle: 'Enregistrez lune, météo et avis mw:night-v1, nettoyez les détours et le lien',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '04_live_radar_gpx.png',
      badge: 'TRACÉ 2D · PROFILS · 100 % HORS LIGNE',
      title: 'Guidage 2D et alertes sans réseau',
      subtitle: 'Chemin fait et à venir, dangers à l’échelle, virages serrés, Aurores et SOS',
      tabIndex: 0,
      openAction: 'live_radar_gpx',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '05_compass_3d_terrain.png',
      badge: 'BOUSSOLE 3D · RELIEF 30M · ZOOM',
      title: 'Sachez exactement où la Lune se lève',
      subtitle: 'Boussole 3D, horizon réel avec relief 30m (Pro) et zoom tactile grand format',
      tabIndex: 0,
      scrollY: 790,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '06_oled_red_night_vision.png',
      ambientBg: true,
      badge: 'VISION SCOTOPIQUE · ROUGE OLED #000',
      title: 'Vous gardez une vraie vision nocturne',
      subtitle: 'Sans éblouir, vous voyez en N&B après 20 min · filtre #000 et torche discrète',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '07_solar_eclipse_ephemerides.png',
      badge: 'BONUS · ÉCLIPSE 2027 & ÉPHÉMÉRIDES',
      title: 'Simulez éclipses, super-lunes et météores',
      subtitle: 'Physique réelle des éclipses solaires et lunaires, couronne et agenda .ics hors ligne',
      tabIndex: 0,
      scrollY: 225,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
    },
    {
      file: '08_free_vs_pro_value.png',
      type: 'comparison',
      badge: 'SANS PUB · SANS COMPTE · 100% PRIVÉ',
      title: 'Gratuit pour partir. Irrésistible en Pro.',
      subtitle: 'L’essentiel est gratuit à vie. Débloquez la suite complète pour moins d’un café.',
      baseHeading: 'VERSION GRATUITE',
      basePrice: 'Gratuit',
      baseTag: '0 pub · Pour toujours',
      baseItems: [
        'Note 0–100 + lumière naturelle et guide frontale',
        'Lune réaliste avec nuages, brouillard et pluie',
        'Rouge OLED, torche Vol +/− et alertes sécurité',
        'Suivi .gpx hors ligne, traces, forêt et pentes',
        '3 j météo, traces .gpx, 2 éphémérides et 2 lieux',
      ],
      proHeading: 'MOONWALKER PRO',
      proPrice: '3,99 €/an',
      proAlt: 'ou 11,99 € paiement unique à vie',
      proTag: 'Accès complet',
      proItems: [
        'Éclipses, super-lunes et météores + agenda 2 ans',
        'Relief réel 30m, 7 jours météo + arc 5 jours',
        'Calendrier mensuel, Radar magique et lieux ∞',
        'Synchro cloud par code privé',
        'Nettoyage et édition avancée des traces .gpx',
      ],
      footerNote: 'Calcul astronomique 100% hors ligne · Fonctionne sans réseau en montagne',
    },
  ],
  de: [
    {
      file: '01_home_moon_score.png',
      ambientBg: true,
      badge: 'MOONWALKER · NACHT-GUIDE',
      title: 'Passt sich deiner Nachtaktivität an',
      subtitle: 'Z. B. Wandern, Trailrun, Schlitten oder Polarlicht · Intensität & Erfahrung',
      tabIndex: 0,
      openAction: 'activity_picker',
      scrollY: 0,
      nightVision: false,
      proPreview: false,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '02_calendar_magic_radar.png',
      badge: 'MONATSKALENDER · MAGISCHE-NACHT-RADAR',
      title: 'Finde die nächste Magische Nacht',
      subtitle: '3 Tage Wetter gratis · Voller Monatskalender & Wochenend-Radar in Pro',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      forecastViewMode: 'month',
    },
    {
      file: '03_route_gpx_planner.png',
      badge: 'WIKILOC · KOMOOT · .GPX · MW:NIGHT-V1',
      title: '.gpx-Touren mit Nacht-Metadaten teilen',
      subtitle: 'Mond, Wetter & mw:night-v1-Hinweise speichern, Umwege bereinigen & Link teilen',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '04_live_radar_gpx.png',
      badge: '2D-ROUTE · PROFILE · 100 % OFFLINE',
      title: '2D-Orientierung & Warnungen ohne Netz',
      subtitle: 'Erledigter & kommender Weg, Gefahren im Maßstab, Kurven, Aurora & SOS',
      tabIndex: 0,
      openAction: 'live_radar_gpx',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '05_compass_3d_terrain.png',
      badge: '3D-KOMPASS · 30M-RELIEF · ZOOM',
      title: 'Sieh genau, wo der Mond aufgeht',
      subtitle: '3D-Kompass, echtes 30m-Gebirgsrelief (Pro) & Großdruck-Zoom auf Tipp',
      tabIndex: 0,
      scrollY: 790,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '06_oled_red_night_vision.png',
      ambientBg: true,
      badge: 'SKOTOPISCHES SEHEN · OLED-ROT #000',
      title: 'Du bewahrst echtes Nachtsehen',
      subtitle: 'Ohne Blendung siehst du nach 20 Min. in S/W · #000 Rotlicht & dezentes Licht',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: '07_solar_eclipse_ephemerides.png',
      badge: 'EXTRA · FINSTERNIS 2027 & EPHEMERIDEN',
      title: 'Simuliere Finsternisse & Sternschnuppen',
      subtitle: 'Echte Physik für Sonnen- & Mondfinsternisse, Korona & Offline-.ics-Kalender',
      tabIndex: 0,
      scrollY: 225,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
    },
    {
      file: '08_free_vs_pro_value.png',
      type: 'comparison',
      badge: 'KEINE WERBUNG · KEIN KONTO · PRIVAT',
      title: 'Stark in Gratis. Unwiderstehlich in Pro.',
      subtitle: 'Alles Wesentliche bleibt dauerhaft gratis. Hol dir Pro günstiger als einen Kaffee.',
      baseHeading: 'BASIS-VERSION',
      basePrice: 'Gratis',
      baseTag: '0 Werbung · Für immer',
      baseItems: [
        'Moon Score 0–100 + Naturlicht & Stirnlampen-Guide',
        'Realistischer Mond mit Wolken, Nebel & Regen',
        'OLED-Rot, Dreh-Lampe Vol +/− & alle Sicherheitsinfos',
        'Offline-.gpx-Tracking, Spur, Wald & Steigungen',
        '3 Tage Wetter, .gpx-Archiv, 2 Ephemeriden & 2 Orte',
      ],
      proHeading: 'MOONWALKER PRO',
      proPrice: '3,99 €/Jahr',
      proAlt: 'oder 11,99 € einmalig lebenslang',
      proTag: 'Vollzugriff',
      proItems: [
        'Finsternisse, Supermonde & 2-Jahres-.ics-Kalender',
        'Echtes 30m-Relief, 7 Tage & 5-Tage-Simulator',
        'Monatskalender, Magie-Radar & Orte ∞',
        'Cloud-Sync per privatem Code',
        'Erweiterte .gpx-Bereinigung & Metadaten-Editor',
      ],
      footerNote: '100% Offline-Astronomie · Funktioniert auch ohne Mobilfunknetz im Gebirge',
    },
  ],
};

const FEATURE_COPY = {
  es: {
    pill: 'GUÍA NOCTURNA · DATOS Y VISIÓN REAL',
    tagline: 'Organiza tus actividades nocturnas con datos reales y preserva tu visión en blanco y negro.',
    chips: ['Luz natural + Frontal', 'Ruta 2D offline', 'Perfiles nocturnos', 'Rojo OLED #000'],
    trust: 'Gratis sin anuncios · Astronomía 100 % offline · Móvil, Foldable y Tablet',
  },
  ca: {
    pill: 'GUIA NOCTURNA · DADES I VISIÓ REAL',
    tagline: 'Organitza les activitats nocturnes amb dades reals i preserva la visió en blanc i negre.',
    chips: ['Llum natural + Frontal', 'Ruta 2D offline', 'Perfils nocturns', 'Vermell OLED #000'],
    trust: 'Gratis sense anuncis · Astronomia 100 % offline · Mòbil, Foldable i Tablet',
  },
  en: {
    pill: 'NIGHT GUIDE · DATA & REAL VISION',
    tagline: 'Plan night activities with real data and preserve your natural black-and-white night vision.',
    chips: ['Natural Light Guide', 'Offline 2D Route', 'Activity Profiles', 'OLED Red #000'],
    trust: 'Free & ad-free · 100% offline astronomy · Phone, Foldable & Tablet',
  },
  fr: {
    pill: 'GUIDE NOCTURNE · DONNÉES & VISION',
    tagline: 'Organisez vos activités nocturnes avec des données réelles sans perdre la vision en N&B.',
    chips: ['Lumière naturelle', 'Tracé 2D hors ligne', 'Profils nocturnes', 'Rouge OLED #000'],
    trust: 'Gratuit sans pub · Astronomie 100 % hors ligne · Mobile, Pliable & Tablette',
  },
  de: {
    pill: 'NACHT-GUIDE · DATEN & NACHTSEHEN',
    tagline: 'Plane Nachtaktivitäten mit echten Daten und bewahre dein natürliches Schwarz-Weiß-Sehen.',
    chips: ['Naturlicht-Guide', 'Offline 2D-Route', 'Aktivitätsprofile', 'OLED-Rot #000'],
    trust: 'Gratis & werbefrei · 100 % offline · Handy, Foldable & Tablet',
  },
};

const FOLDABLE_SLIDES = {
  es: [
    {
      file: 'FOLDABLE_01_4x3_home_2col.png',
      ambientBg: true,
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'PANTALLA DESPLEGADA (4:3) · 2 COLUMNAS',
      title: 'Toda tu noche de un vistazo en pantalla desplegada',
      subtitle: 'Luna hiperrealista, Simulador 24h con sensación térmica, Brújula 3D y 4 métricas sin scroll',
      tabIndex: 0,
      scrollY: 408,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_02_4x3_moon_zoom.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ZOOM PROTAGONISTA · FORMATO 4:3',
      title: 'Ficha lunar ampliada con luz natural y atmósfera',
      subtitle: 'Luna en gran formato a la izquierda · fotometría real, clima por capas y frontal a la derecha',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'moon_zoom',
    },
    {
      file: 'FOLDABLE_03_4x3_eclipse_2027.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ECLIPSE SOLAR 2027 · PANTALLA DESPLEGADA',
      title: 'Simula eclipses solares y lunares con física real',
      subtitle: 'Corona solar, estrellas tras la Luna, trayectoria y condiciones en vivo para tu ubicación',
      tabIndex: 0,
      scrollY: 344,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_04_1x1_natural_light_zoom.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'PANTALLA INTERIOR (1:1) · LUNA + ESTRELLAS',
      title: 'Desglose real de luz natural nocturna y frontal',
      subtitle: 'Cuánta luz llega al camino y qué nivel de frontal conviene a cada hora',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'score_zoom',
    },
    {
      file: 'FOLDABLE_05_1x1_wikiloc_route_report.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'WIKILOC · KOMOOT · .GPX · BIBLIOTECA LOCAL',
      title: 'Comparte tu ruta .gpx y guárdala offline',
      subtitle: 'Copia local con fecha, origen, guía rápida y detección/limpieza de idas y vueltas',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: 'FOLDABLE_06_1x1_calendar_magic_radar.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'CALENDARIO MENSUAL · RADAR NOCHE MÁGICA',
      title: 'Encuentra la próxima Noche Mágica del mes',
      subtitle: 'Miniaturas lunares realistas con clima y filtro de fines de semana',
      tabIndex: 1,
      forecastViewMode: 'month',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_07_10x16_folded_ephemerides.png',
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'PANTALLA PLEGADA (10:16) · EFEMÉRIDES 10 AÑOS',
      title: 'Eclipses, superlunas y meteoros al instante',
      subtitle: 'Buscador plurianual 100% offline con ficha detallada y agenda .ics de 2 años',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_08_10x16_folded_oled_red.png',
      ambientBg: true,
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'PANTALLA PLEGADA (10:16) · MODO ROJO OLED',
      title: 'Visión nocturna pura (#000) con una mano',
      subtitle: 'Protege tu adaptación visual en montaña, senderismo nocturno y telescopio',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
  ],
  ca: [
    {
      file: 'FOLDABLE_01_4x3_home_2col.png',
      ambientBg: true,
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'PANTALLA DESPLEGADA (4:3) · 2 COLUMNES',
      title: 'Tota la nit d’un cop d’ull en pantalla desplegada',
      subtitle: 'Lluna hiperrealista, Simulador 24h amb sensació tèrmica, Brúixola 3D i 4 mètriques sense scroll',
      tabIndex: 0,
      scrollY: 408,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_02_4x3_moon_zoom.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ZOOM PROTAGONISTA · FORMAT 4:3',
      title: 'Fitxa lunar ampliada amb llum natural i atmosfera',
      subtitle: 'Lluna en gran format a l’esquerra · fotometria real, clima per capes i frontal a la dreta',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'moon_zoom',
    },
    {
      file: 'FOLDABLE_03_4x3_eclipse_2027.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ECLIPSI SOLAR 2027 · PANTALLA DESPLEGADA',
      title: 'Simula eclipsis solars i lunars amb física real',
      subtitle: 'Corona solar, estrelles rere la Lluna, trajectòria i condicions en viu per a la teva ubicació',
      tabIndex: 0,
      scrollY: 344,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_04_1x1_natural_light_zoom.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'PANTALLA INTERIOR (1:1) · LLUNA + ESTRELLES',
      title: 'Desglossament real de llum natural i frontal',
      subtitle: 'Quanta llum arriba al camí i quin nivell de frontal convé a cada hora',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'score_zoom',
    },
    {
      file: 'FOLDABLE_05_1x1_wikiloc_route_report.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'WIKILOC · KOMOOT · .GPX · BIBLIOTECA LOCAL',
      title: 'Comparteix el .gpx i guarda’l offline',
      subtitle: 'Còpia local amb data, origen, guia ràpida i neteja d’anades i tornades',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: 'FOLDABLE_06_1x1_calendar_magic_radar.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'CALENDARI MENSUAL · RADAR NIT MÀGICA',
      title: 'Troba la propera Nit Màgica del mes',
      subtitle: 'Miniatures lunars realistes amb clima i filtre de caps de setmana',
      tabIndex: 1,
      forecastViewMode: 'month',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_07_10x16_folded_ephemerides.png',
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'PANTALLA PLEGADA (10:16) · EFEMÈRIDES 10 ANYS',
      title: 'Eclipsis, superllunes i meteors a l’instant',
      subtitle: 'Cercador plurianual 100% offline amb fitxa detallada i agenda .ics de 2 anys',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_08_10x16_folded_oled_red.png',
      ambientBg: true,
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'PANTALLA PLEGADA (10:16) · VERMELL OLED',
      title: 'Visió nocturna pura (#000) amb una mà',
      subtitle: 'Protegeix l’adaptació visual a muntanya, senderisme nocturn i telescopi',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
  ],
  en: [
    {
      file: 'FOLDABLE_01_4x3_home_2col.png',
      ambientBg: true,
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'UNFOLDED DISPLAY (4:3) · 2 COLUMNS',
      title: 'Your entire night at a glance unfolded',
      subtitle: 'Hyperrealistic Moon, 24h wind-chill Simulator, 3D Compass & 4 metrics with no scroll',
      tabIndex: 0,
      scrollY: 408,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_02_4x3_moon_zoom.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'HERO ZOOM · 4:3 FORMAT',
      title: 'Expanded Moon card with natural light & sky',
      subtitle: 'Large-format Moon on the left · real photometry, layered weather & headlamp on the right',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'moon_zoom',
    },
    {
      file: 'FOLDABLE_03_4x3_eclipse_2027.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: '2027 SOLAR ECLIPSE · UNFOLDED SCREEN',
      title: 'Simulate solar & lunar eclipses accurately',
      subtitle: 'Solar corona, background stars, live path & real sky conditions for your location',
      tabIndex: 0,
      scrollY: 344,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_04_1x1_natural_light_zoom.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'INNER DISPLAY (1:1) · MOON + STARS',
      title: 'Real natural night light & headlamp guide',
      subtitle: 'How much moonlight reaches the trail and which headlamp level you need each hour',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'score_zoom',
    },
    {
      file: 'FOLDABLE_05_1x1_wikiloc_route_report.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'WIKILOC · KOMOOT · .GPX · LOCAL LIBRARY',
      title: 'Share your .gpx trail & save it offline',
      subtitle: 'Local copy with date, source, quick guide & wrong-turn backtrack cleanup',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: 'FOLDABLE_06_1x1_calendar_magic_radar.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'MONTHLY CALENDAR · MAGIC NIGHT RADAR',
      title: 'Spot the next Magic Night of the month',
      subtitle: 'Realistic Moon thumbnails with weather layers & weekend filter',
      tabIndex: 1,
      forecastViewMode: 'month',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_07_10x16_folded_ephemerides.png',
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'FOLDED DISPLAY (10:16) · 10-YEAR EPHEMERIDES',
      title: 'Eclipses, supermoons & meteors instantly',
      subtitle: '100% offline multi-year finder with detailed cards & 2-year .ics export',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_08_10x16_folded_oled_red.png',
      ambientBg: true,
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'FOLDED DISPLAY (10:16) · OLED RED MODE',
      title: 'Pure #000 night vision in one hand',
      subtitle: 'Protect your dark adaptation while hiking, camping & stargazing',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
  ],
  fr: [
    {
      file: 'FOLDABLE_01_4x3_home_2col.png',
      ambientBg: true,
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ÉCRAN DÉPLIÉ (4:3) · 2 COLONNES',
      title: 'Toute la nuit d’un coup d’œil sur écran déplié',
      subtitle: 'Lune réaliste, Simulateur 24h ressenti, Boussole 3D & 4 indicateurs sans défilement',
      tabIndex: 0,
      scrollY: 408,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_02_4x3_moon_zoom.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ZOOM VEDETTE · FORMAT 4:3',
      title: 'Fiche lunaire agrandie avec lumière naturelle',
      subtitle: 'Lune grand format à gauche · photométrie réelle, météo par couches et frontale à droite',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'moon_zoom',
    },
    {
      file: 'FOLDABLE_03_4x3_eclipse_2027.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'ÉCLIPSE SOLAIRE 2027 · ÉCRAN DÉPLIÉ',
      title: 'Simulez les éclipses avec physique réelle',
      subtitle: 'Couronne solaire, étoiles derrière la Lune, trajectoire et météo en direct',
      tabIndex: 0,
      scrollY: 344,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_04_1x1_natural_light_zoom.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'ÉCRAN INTÉRIEUR (1:1) · LUNE + ÉTOILES',
      title: 'Détail réel de lumière naturelle et frontale',
      subtitle: 'Quelle lumière atteint le sentier et quel niveau de frontale prévoir heure par heure',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'score_zoom',
    },
    {
      file: 'FOLDABLE_05_1x1_wikiloc_route_report.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'WIKILOC · KOMOOT · .GPX · BIBLIOTHÈQUE',
      title: 'Partagez votre .gpx hors ligne',
      subtitle: 'Copie locale avec date, source, guide rapide et nettoyage des allers-retours',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: 'FOLDABLE_06_1x1_calendar_magic_radar.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'CALENDRIER MENSUEL · RADAR NUIT MAGIQUE',
      title: 'Repérez la prochaine Nuit Magique du mois',
      subtitle: 'Miniatures lunaires réalistes avec météo et filtre week-ends',
      tabIndex: 1,
      forecastViewMode: 'month',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_07_10x16_folded_ephemerides.png',
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'ÉCRAN PLIÉ (10:16) · ÉPHÉMÉRIDES 10 ANS',
      title: 'Éclipses, super-lunes et météores',
      subtitle: 'Moteur pluriannuel 100% hors ligne avec fiches et agenda .ics 2 ans',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_08_10x16_folded_oled_red.png',
      ambientBg: true,
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'ÉCRAN PLIÉ (10:16) · ROUGE OLED',
      title: 'Vision nocturne pure (#000) à une main',
      subtitle: 'Préservez votre adaptation visuelle en montagne et sous les étoiles',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
  ],
  de: [
    {
      file: 'FOLDABLE_01_4x3_home_2col.png',
      ambientBg: true,
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'AUFGEKLAPPT (4:3) · 2 SPALTEN',
      title: 'Die ganze Nacht aufgeklappt auf einen Blick',
      subtitle: 'Realistischer Mond, 24h-Simulator mit gefühlter Temp., 3D-Kompass & 4 Werte ohne Scrollen',
      tabIndex: 0,
      scrollY: 408,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_02_4x3_moon_zoom.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'HERO-ZOOM · 4:3-FORMAT',
      title: 'Große Mondkarte mit Naturlicht & Wetter',
      subtitle: 'Großformat-Mond links · echte Photometrie, Wolkenschichten & Stirnlampe rechts',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'moon_zoom',
    },
    {
      file: 'FOLDABLE_03_4x3_eclipse_2027.png',
      aspect: '4:3',
      width: 1920,
      height: 1440,
      badge: 'SONNENFINSTERNIS 2027 · AUFGEKLAPPT',
      title: 'Finsternisse physikalisch exakt simulieren',
      subtitle: 'Sonnenkorona, Sterne hinter dem Mond, Verlauf & Live-Wetter für deinen Standort',
      tabIndex: 0,
      scrollY: 344,
      nightVision: false,
      proPreview: true,
      frameUrl: ECLIPSE_MALAGA_URL,
      weatherAnchorMs: ECLIPSE_UTC_MS,
      weatherCoordKey: 'weather_36.72_-4.42',
      statusTime: '10:48',
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_04_1x1_natural_light_zoom.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'INNENDISPLAY (1:1) · MOND + STERNE',
      title: 'Echtes Naturlicht & Stirnlampen-Guide',
      subtitle: 'Wie viel Licht auf den Weg fällt und welche Lampenstufe je Stunde sinnvoll ist',
      tabIndex: 0,
      scrollY: 284,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'score_zoom',
    },
    {
      file: 'FOLDABLE_05_1x1_wikiloc_route_report.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'WIKILOC · KOMOOT · .GPX · BIBLIOTHEK',
      title: '.gpx-Route teilen & offline speichern',
      subtitle: 'Lokale Kopie mit Datum, Quelle, Kurzanleitung & Umweg-Bereinigung',
      tabIndex: 0,
      openAction: 'planner_modal',
      plannerScrollY: 0,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: LINKED_ROUTE_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
    },
    {
      file: 'FOLDABLE_06_1x1_calendar_magic_radar.png',
      aspect: '1:1',
      width: 1440,
      height: 1440,
      badge: 'MONATSKALENDER · MAGISCHE-NACHT-RADAR',
      title: 'Finde die nächste Magische Nacht',
      subtitle: 'Realistische Mond-Vorschau mit Wetter und Wochenendfilter',
      tabIndex: 1,
      forecastViewMode: 'month',
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_07_10x16_folded_ephemerides.png',
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'ZUGEKLAPPT (10:16) · 10-JAHRES-EPHEMERIDEN',
      title: 'Finsternisse, Supermonde & Meteore',
      subtitle: '100% Offline-Suche über Jahre mit Infokarten & 2-Jahres-.ics-Export',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
    {
      file: 'FOLDABLE_08_10x16_folded_oled_red.png',
      ambientBg: true,
      aspect: '10:16',
      width: 1200,
      height: 1920,
      badge: 'ZUGEKLAPPT (10:16) · OLED-ROTLICHT',
      title: 'Reine #000-Nachtsicht mit einer Hand',
      subtitle: 'Schütze deine Dunkeladaption am Berg, bei Nachttouren & am Teleskop',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
      proPreview: true,
      frameUrl: FULL_MOON_URL,
      weatherAnchorMs: FULL_MOON_UTC_MS,
      openAction: 'none',
    },
  ],
};

function buildSeedWeatherHourly(anchorMs) {
  const ref = anchorMs || Date.now();
  const baseHour = Math.floor(ref / 3_600_000) * 3_600_000 - 36 * 3_600_000;
  const hourly = [];
  for (let i = 0; i < 220; i += 1) {
    const ts = baseHour + i * 3_600_000;
    const wave = Math.sin(i * 0.25);
    const clouds = Math.max(2, Math.min(14, Math.round(7 + wave * 5)));
    hourly.push({
      timestampUtcMs: ts,
      cloudsPercent: clouds,
      visibilityMeters: 22000,
      temperatureC: Number((10.5 + Math.cos(i * 0.26) * 3.2).toFixed(1)),
      windSpeedMs: 1.8,
      precipitationProbabilityPercent: 0,
      precipitationMm: 0,
      weatherCode: 0,
      severity: 'clear',
      isSevereWeather: false,
      isInterpolated: false,
    });
  }
  return hourly;
}

function buildComparisonSlideHtml(lang, slide) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1920px;
    overflow: hidden;
    background:
      radial-gradient(ellipse 95% 42% at 50% 0%, rgba(49, 77, 148, 0.54), transparent 68%),
      radial-gradient(circle at 82% 82%, rgba(247, 210, 106, 0.16), transparent 45%),
      linear-gradient(180deg, #071024 0%, #030712 100%);
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #F6F8FC;
  }
  .canvas {
    width: 1080px;
    height: 1920px;
    padding: 76px 64px 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .badge {
    display: inline-block;
    padding: 10px 24px;
    border-radius: 999px;
    background: rgba(247, 210, 106, 0.14);
    border: 1.5px solid rgba(247, 210, 106, 0.42);
    color: #F7D26A;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-bottom: 24px;
  }
  h1 {
    font-size: 56px;
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
    letter-spacing: -0.025em;
    color: #FFFFFF;
    max-width: 940px;
  }
  .sub {
    margin-top: 18px;
    font-size: 26px;
    line-height: 1.36;
    text-align: center;
    color: #A8B5C8;
    max-width: 880px;
    margin-bottom: 48px;
  }
  .cards {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 34px;
    flex: 1;
    justify-content: center;
  }
  .card {
    border-radius: 36px;
    padding: 42px 44px;
    position: relative;
    overflow: hidden;
  }
  .card-base {
    background: linear-gradient(155deg, rgba(20, 34, 66, 0.92), rgba(11, 20, 42, 0.96));
    border: 2px solid rgba(110, 148, 224, 0.34);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
  }
  .card-pro {
    background: linear-gradient(155deg, rgba(44, 34, 14, 0.92), rgba(16, 20, 38, 0.98));
    border: 2.5px solid rgba(247, 210, 106, 0.62);
    box-shadow: 0 28px 80px rgba(247, 210, 106, 0.14), 0 24px 64px rgba(0, 0, 0, 0.55);
  }
  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 28px;
    gap: 20px;
  }
  .tier-label {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .card-base .tier-label { color: #7CC0FF; }
  .card-pro .tier-label { color: #F7D26A; }
  .price-row {
    display: flex;
    align-items: baseline;
    gap: 16px;
    flex-wrap: wrap;
  }
  .price {
    font-size: 56px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #FFFFFF;
    line-height: 1;
  }
  .price-alt {
    font-size: 23px;
    font-weight: 600;
    color: #F7D26A;
  }
  .pill-tag {
    padding: 10px 20px;
    border-radius: 999px;
    font-size: 19px;
    font-weight: 800;
    white-space: nowrap;
  }
  .card-base .pill-tag {
    background: rgba(124, 192, 255, 0.16);
    border: 1.5px solid rgba(124, 192, 255, 0.4);
    color: #9DD2FF;
  }
  .card-pro .pill-tag {
    background: linear-gradient(135deg, #F7D26A, #E2AA38);
    color: #091020;
  }
  .list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .list li {
    display: flex;
    align-items: center;
    gap: 18px;
    font-size: 26px;
    line-height: 1.3;
    color: #EDF2FA;
    font-weight: 500;
  }
  .check {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 900;
    flex-shrink: 0;
  }
  .card-base .check {
    background: rgba(124, 192, 255, 0.18);
    color: #7CC0FF;
    border: 1.5px solid rgba(124, 192, 255, 0.45);
  }
  .card-pro .check {
    background: rgba(247, 210, 106, 0.2);
    color: #F7D26A;
    border: 1.5px solid rgba(247, 210, 106, 0.55);
  }
  .footer {
    margin-top: 38px;
    padding: 18px 30px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #C7D4E8;
    font-size: 21px;
    font-weight: 600;
    text-align: center;
  }
</style>
</head>
<body>
  <div class="canvas">
    ${slide.ambientBg ? '<div class="ambient-bg"></div><div class="ambient-vignette"></div>' : ''}
    <div class="badge">${slide.badge}</div>
    <h1>${slide.title}</h1>
    <p class="sub">${slide.subtitle}</p>
    <div class="cards">
      <div class="card card-base">
        <div class="card-top">
          <div>
            <div class="tier-label">${slide.baseHeading}</div>
            <div class="price-row">
              <span class="price">${slide.basePrice}</span>
            </div>
          </div>
          <span class="pill-tag">${slide.baseTag}</span>
        </div>
        <ul class="list">
          ${slide.baseItems.map((item) => `<li><span class="check">✓</span><span>${item}</span></li>`).join('')}
        </ul>
      </div>
      <div class="card card-pro">
        <div class="card-top">
          <div>
            <div class="tier-label">★ ${slide.proHeading}</div>
            <div class="price-row">
              <span class="price">${slide.proPrice}</span>
              <span class="price-alt">${slide.proAlt}</span>
            </div>
          </div>
          <span class="pill-tag">${slide.proTag}</span>
        </div>
        <ul class="list">
          ${slide.proItems.map((item) => `<li><span class="check">★</span><span>${item}</span></li>`).join('')}
        </ul>
      </div>
    </div>
    <div class="footer">${slide.footerNote}</div>
  </div>
</body>
</html>`;
}

function buildSlideHtml(lang, slide) {
  if (slide.type === 'comparison') {
    return buildComparisonSlideHtml(lang, slide);
  }

  const seedHourlyJson = JSON.stringify(buildSeedWeatherHourly(slide.weatherAnchorMs));
  const weatherKey = slide.weatherCoordKey || 'weather_41.77_2.38';
  const frameUrl = slide.frameUrl || '/';
  const isRed = slide.nightVision;
  const bgStyle = isRed
    ? 'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(168, 32, 32, 0.34), transparent 68%), linear-gradient(180deg, #000000 0%, #090102 100%)'
    : 'radial-gradient(ellipse 90% 44% at 50% 0%, rgba(49, 77, 148, 0.52), transparent 68%), radial-gradient(circle at 84% 12%, rgba(247, 210, 106, 0.16), transparent 36%), linear-gradient(180deg, #081229 0%, #040915 100%)';
  const badgeColor = isRed ? '#E0483E' : '#F7D26A';
  const badgeBg = isRed ? 'rgba(224, 72, 62, 0.16)' : 'rgba(247, 210, 106, 0.14)';
  const badgeBorder = isRed ? 'rgba(224, 72, 62, 0.42)' : 'rgba(247, 210, 106, 0.38)';
  const titleColor = isRed ? '#E05248' : '#F6F8FC';
  const subColor = isRed ? '#A84242' : '#A8B5C8';
  const bezelBorder = isRed ? '#4A1219' : '#2C3F6B';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1920px;
    overflow: hidden;
    background: ${bgStyle};
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    color: ${titleColor};
  }
  .canvas {
    position: relative;
    width: 1080px;
    height: 1920px;
    padding: 72px 64px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .ambient-bg {
    position: absolute;
    inset: 0;
    background-image: url('/_banner_src');
    background-size: cover;
    background-position: 62% 36%;
    filter: ${isRed ? 'grayscale(100%) sepia(100%) hue-rotate(-48deg) saturate(2.8) brightness(0.42) contrast(1.16)' : 'grayscale(78%) brightness(0.72) contrast(1.08)'};
    opacity: ${isRed ? '0.46' : '0.46'};
    pointer-events: none;
    z-index: 0;
  }
  .ambient-vignette {
    position: absolute;
    inset: 0;
    background: ${
      isRed
        ? 'linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(18,2,3,0.28) 32%, rgba(0,0,0,0.72) 60%, rgba(0,0,0,0.98) 100%)'
        : 'linear-gradient(180deg, rgba(4,8,18,0.8) 0%, rgba(4,8,18,0.22) 30%, rgba(4,8,18,0.68) 58%, rgba(4,8,18,0.96) 100%)'
    };
    pointer-events: none;
    z-index: 0;
  }
  .canvas > *:not(.ambient-bg):not(.ambient-vignette) {
    position: relative;
    z-index: 2;
  }
  .badge {
    display: inline-block;
    padding: 10px 24px;
    border-radius: 999px;
    background: ${badgeBg};
    border: 1.5px solid ${badgeBorder};
    color: ${badgeColor};
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-bottom: 22px;
  }
  h1 {
    font-size: 54px;
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
    letter-spacing: -0.025em;
    color: ${titleColor};
    max-width: 950px;
  }
  p {
    margin-top: 16px;
    font-size: 26px;
    line-height: 1.36;
    text-align: center;
    color: ${subColor};
    max-width: 900px;
  }
  .phone-wrap {
    margin-top: 46px;
    width: 828px;
    height: 1534px;
    border-radius: 64px;
    padding: 16px;
    background: linear-gradient(160deg, ${bezelBorder} 0%, #091020 55%, ${bezelBorder} 100%);
    box-shadow: 0 38px 95px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255,255,255,0.06);
    position: relative;
  }
  .phone-screen {
    width: 100%;
    height: 100%;
    border-radius: 50px;
    overflow: hidden;
    background: ${isRed ? '#000000' : '#081229'};
    position: relative;
    display: flex;
    flex-direction: column;
  }
  .phone-statusbar {
    height: 54px;
    flex-shrink: 0;
    background: ${isRed ? '#000000' : '#081229'};
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 38px;
    position: relative;
    z-index: 20;
    color: ${isRed ? '#A83838' : '#CBD5E1'};
    font-size: 20px;
    font-weight: 700;
  }
  .phone-notch {
    position: absolute;
    top: 13px;
    left: 50%;
    transform: translateX(-50%);
    width: 150px;
    height: 28px;
    border-radius: 999px;
    background: #02040a;
    border: 1px solid rgba(255,255,255,0.08);
  }
  .frame-box {
    width: 796px;
    height: 1448px;
    overflow: hidden;
    position: relative;
  }
  iframe {
    width: 398px;
    height: 724px;
    border: none;
    transform: scale(2.0);
    transform-origin: top left;
    display: block;
  }
</style>
</head>
<body>
  <div class="canvas">
    ${slide.ambientBg ? '<div class="ambient-bg"></div><div class="ambient-vignette"></div>' : ''}
    <div class="badge">${slide.badge}</div>
    <h1>${slide.title}</h1>
    <p>${slide.subtitle}</p>
    <div class="phone-wrap">
      <div class="phone-screen">
        <div class="phone-statusbar">
          <span>${slide.statusTime || '22:30'}</span>
          <div class="phone-notch"></div>
          <span>5G · 96%</span>
        </div>
        <div class="frame-box">
          <iframe id="appFrame" src="about:blank"></iframe>
        </div>
      </div>
    </div>
  </div>
  <script>
    (function () {
      const now = Date.now();
      const appState = {
        onboardingCompleted: true,
        savedLocations: [
          {
            id: 'montseny',
            name: 'Parc Natural del Montseny',
            region: 'Barcelona / Girona, ES',
            latitude: 41.7731,
            longitude: 2.3822,
            elevationMeters: 1220,
            isPrimary: true
          },
          {
            id: 'sau',
            name: 'Pantà de Sau · Tavertet',
            region: 'Osona, ES',
            latitude: 41.9735,
            longitude: 2.4094,
            elevationMeters: 620
          },
          {
            id: 'guilleries',
            name: 'Espai Natural de les Guilleries',
            region: 'Osona / La Selva, ES',
            latitude: 41.9308,
            longitude: 2.4822,
            elevationMeters: 860
          }
        ],
        selectedLocationId: 'montseny',
        plannedDurationMinutes: ${slide.openAction === 'planner_modal' ? 180 : 'null'},
        settings: {
          temperatureUnit: 'C',
          windUnit: 'kmh',
          twilightThresholdDeg: -12,
          notificationScoreThreshold: 80,
          notificationsEnabled: false,
          nightVisionMode: ${slide.nightVision ? 'true' : 'false'},
          autoNightVisionAtDusk: false,
          language: '${lang}',
          terrainMode: 'auto',
          forecastViewMode: '${slide.forecastViewMode || '7d'}',
          welcomeTourCompleted: true,
          safetyDisclaimerAcceptedVersion: '2026-12-v2',
          collapsedHomeBlocks: { optimal: false, compassWeather: false, metricsGrid: false },
          simplifiedHomeCards: { simulator: false, optimal: false, compassWeather: false, metricsGrid: false }
        }
      };

      localStorage.setItem('moonwalker_app_state_v1', JSON.stringify(appState));
      localStorage.setItem('moonwalker_night_vision_mode', '${slide.nightVision ? 'true' : 'false'}');
      localStorage.setItem(
        'moonwalker_entitlement_v1',
        JSON.stringify({ planType: '${slide.proPreview ? 'lifetime' : 'free'}', updatedAtUtcMs: now })
      );
      localStorage.removeItem('moonwalker_daily_usage_v1');
      localStorage.setItem(
        'mw_geo_cache::${weatherKey}',
        JSON.stringify({
          cacheKey: '${weatherKey}',
          fetchedAtUtcMs: now - 120000,
          hourly: ${seedHourlyJson}
        })
      );
      localStorage.setItem(
        'moonwalker_saved_gpx_v1',
        JSON.stringify([
          {
            id: 'seed_gpx_1',
            name: 'Matagalls Nocturna',
            fileName: 'Matagalls_Nocturna-Wikiloc.gpx',
            sourceApp: 'Wikiloc',
            receivedAtUtcMs: 1798140600000,
            distanceKm: 11.4,
            elevationGainM: 620,
            estimatedDurationMinutes: 180,
            startLat: 41.766,
            startLon: 2.383,
            centerLat: 41.808,
            centerLon: 2.382,
            xml: '<gpx version="1.1"><trk><name>Matagalls Nocturna</name><trkseg><trkpt lat="41.766" lon="2.383"><ele>1120</ele></trkpt><trkpt lat="41.808" lon="2.382"><ele>1697</ele></trkpt></trkseg></trk></gpx>',
            detectedSpurCount: 1,
            detectedSpurMeters: 320
          },
          {
            id: 'seed_gpx_2',
            name: "Castell d'en Boix (la Serra)",
            fileName: 'Castell_d-en_Boix_la_Serra-.gpx',
            sourceApp: 'Komoot',
            receivedAtUtcMs: 1798057200000,
            distanceKm: 8.6,
            elevationGainM: 295,
            estimatedDurationMinutes: 150,
            startLat: 41.874,
            startLon: 2.287,
            centerLat: 41.878,
            centerLon: 2.295,
            xml: '<gpx version="1.1"><trk><name>Castell d\\x27en Boix</name><trkseg><trkpt lat="41.874" lon="2.287"><ele>620</ele></trkpt><trkpt lat="41.878" lon="2.295"><ele>740</ele></trkpt></trkseg></trk></gpx>'
          }
        ])
      );
      if ('${slide.openAction || 'none'}' === 'live_radar_gpx') {
        const pts = [];
        for (let i = 0; i <= 20; i += 1) {
          const frac = i / 20;
          pts.push({
            lat: Number((41.766 + frac * 0.042).toFixed(5)),
            lon: Number((2.383 - Math.sin(frac * Math.PI) * 0.004).toFixed(5)),
            ele: Math.round(1120 + Math.sin(frac * Math.PI) * 577)
          });
        }
        localStorage.setItem(
          'moonwalker_hazard_bubble_v1',
          JSON.stringify({
            center: [41.787, 2.379],
            offline: false,
            hazards: [
              {
                id: 'demo_cliff_1',
                kind: 'cliff',
                points: [
                  [41.7884, 2.3774],
                  [41.7892, 2.3784],
                  [41.7898, 2.3796]
                ]
              },
              {
                id: 'demo_road_1',
                kind: 'road',
                points: [
                  [41.7848, 2.3765],
                  [41.7852, 2.3792],
                  [41.7855, 2.3822]
                ]
              }
            ],
            canopyPoints: [
              { lat: 41.7881, lon: 2.3795, isForest: true },
              { lat: 41.7874, lon: 2.3804, isForest: true },
              { lat: 41.7865, lon: 2.3781, isForest: true }
            ]
          })
        );
        localStorage.setItem(
          'moonwalker_active_session_v1',
          JSON.stringify({
            active: true,
            mode: 'full',
            startedAtUtcMs: now - 35 * 60 * 1000,
            breadcrumbs: pts.slice(0, 10).map((p, idx) => ({
              lat: p.lat,
              lon: p.lon,
              tsUtcMs: now - (35 - idx * 3) * 60 * 1000
            })),
            returningHome: false,
            activeGpxTrack: {
              id: 'seed_gpx_1',
              name: 'Matagalls Nocturna',
              points: pts,
              totalDistanceKm: 11.4,
              elevationGainM: 620,
              reversed: false,
              anchorProgressM: 0
            }
          })
        );
      } else {
        localStorage.removeItem('moonwalker_active_session_v1');
      }

      const frame = document.getElementById('appFrame');
      frame.onload = function () {
        setTimeout(() => {
          try {
            const doc = frame.contentDocument;
            const win = frame.contentWindow;
            if (!doc || !win) return;
            const styleEl = doc.createElement('style');
            styleEl.textContent = \`
              *, *::before, *::after { transition: none !important; }
              .mw-bottom-nav-inner {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                background: ${isRed ? 'rgba(12, 2, 2, 0.98)' : 'rgba(11, 20, 42, 0.97)'} !important;
              }
            \`;
            doc.head.appendChild(styleEl);
            const navBtns = doc.querySelectorAll('.mw-nav-item');
            if (${slide.tabIndex} > 0 && navBtns[${slide.tabIndex}]) {
              navBtns[${slide.tabIndex}].click();
            }
            const applyScroll = () => {
              const action = '${slide.openAction || 'none'}';
              if (action === 'activity_picker') {
                const optBtns = Array.from(doc.querySelectorAll('[data-tour="optimal-window"] button'));
                const actBtn = optBtns.find((b) => b.style && b.style.width === '48px');
                if (actBtn) actBtn.click();
              } else if (action === 'planner_modal') {
                const gpxBtn = doc.querySelector('button[title$="· .gpx"]');
                if (gpxBtn) gpxBtn.click();
                setTimeout(() => {
                  const scrollers = doc.querySelectorAll('div');
                  for (const el of scrollers) {
                    const st = win.getComputedStyle(el);
                    if (st.overflowY === 'auto' && el.scrollHeight > el.clientHeight + 120) {
                      el.scrollTop = ${slide.plannerScrollY || 0};
                    }
                  }
                }, 260);
              } else if (action === 'live_radar_gpx') {
                const btns = Array.from(doc.querySelectorAll('button'));
                const radarBtn = btns.find((b) => (b.textContent || '').trim() === 'Radar');
                if (radarBtn) radarBtn.click();
                win.dispatchEvent(new CustomEvent('mw-activity-gps', {
                  detail: {
                    lat: 41.787,
                    lon: 2.379,
                    accuracyM: 7,
                    bearingDeg: 10,
                    speedMs: 1.1,
                    tsUtcMs: Date.now()
                  }
                }));
                setTimeout(() => {
                  const tabs = doc.querySelectorAll('[role="tab"]');
                  if (tabs[1]) tabs[1].click();
                  const zBtn = Array.from(doc.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === '600 m');
                  if (zBtn) zBtn.click();
                }, 220);
              } else if (${slide.scrollY} > 0) {
                win.scrollTo({ top: ${slide.scrollY}, behavior: 'instant' });
              } else if (${slide.scrollY} === 0) {
                win.scrollTo({ top: 0, behavior: 'instant' });
              }
              // Forzar repintado limpio de la barra inferior en capturas headless
              const nav = doc.querySelector('.mw-bottom-nav-inner');
              if (nav) {
                nav.style.opacity = '0.999';
                void nav.offsetHeight;
                nav.style.opacity = '1';
              }
            };
            setTimeout(applyScroll, 500);
            setTimeout(applyScroll, 1300);
          } catch (e) {}
        }, 700);
      };
      frame.src = '${frameUrl}';
    })();
  </script>
</body>
</html>`;
}

function buildFoldableSlideHtml(lang, slide) {
  const isRed = Boolean(slide.nightVision);
  const aspect = slide.aspect || '4:3';
  const canvasW = slide.width || 1920;
  const canvasH = slide.height || 1440;
  const isSquare = aspect === '1:1';
  const isFoldedPortrait = aspect === '10:16';

  // Dimensiones proporcionales del marco del dispositivo para 4:3 (desplegado ancho),
  // 1:1 (pantalla interior cuadrada de foldable) y 10:16 (pantalla exterior plegada vertical).
  const cfg = isFoldedPortrait
    ? {
        padTop: 62,
        padX: 64,
        h1Size: 54,
        pSize: 25,
        wrapMarginTop: 42,
        wrapW: 880,
        wrapH: 1500,
        radius: 54,
        innerRadius: 42,
        statusH: 52,
        frameW: 848,
        frameH: 1416,
        iframeW: 424,
        iframeH: 708,
        scale: 2.0,
        showHinge: false,
        showNotch: true,
      }
    : isSquare
      ? {
          padTop: 46,
          padX: 56,
          h1Size: 48,
          pSize: 23,
          wrapMarginTop: 28,
          wrapW: 1180,
          wrapH: 1126,
          radius: 44,
          innerRadius: 32,
          statusH: 44,
          frameW: 1148,
          frameH: 1050,
          iframeW: 820,
          iframeH: 750,
          scale: 1.4,
          showHinge: true,
          showNotch: false,
        }
      : {
          padTop: 50,
          padX: 72,
          h1Size: 50,
          pSize: 24,
          wrapMarginTop: 34,
          wrapW: 1380,
          wrapH: 1120,
          radius: 44,
          innerRadius: 32,
          statusH: 44,
          frameW: 1348,
          frameH: 1044,
          iframeW: 898,
          iframeH: 696,
          scale: 1.5,
          showHinge: true,
          showNotch: false,
        };

  const weatherKey = slide.weatherCoordKey || 'weather_41.77_2.38';
  const seedHourlyJson = JSON.stringify(buildSeedWeatherHourly(slide.weatherAnchorMs));
  const frameUrl = slide.frameUrl || '/';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${canvasW}px;
    height: ${canvasH}px;
    overflow: hidden;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: ${
      isRed
        ? 'radial-gradient(ellipse 85% 55% at 50% 0%, #3a0808 0%, #100202 58%, #000000 100%)'
        : 'radial-gradient(ellipse 85% 55% at 50% 0%, #1b3166 0%, #09132b 58%, #040917 100%)'
    };
    color: ${isRed ? '#FFD4CF' : '#F3F5FA'};
  }
  .canvas {
    position: relative;
    width: ${canvasW}px;
    height: ${canvasH}px;
    padding: ${cfg.padTop}px ${cfg.padX}px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .ambient-bg {
    position: absolute;
    inset: 0;
    background-image: url('/_banner_src');
    background-size: cover;
    background-position: 54% 40%;
    filter: ${isRed ? 'grayscale(100%) sepia(100%) hue-rotate(-48deg) saturate(2.8) brightness(0.4) contrast(1.16)' : 'grayscale(76%) brightness(0.68) contrast(1.08)'};
    opacity: ${isRed ? '0.44' : '0.42'};
    pointer-events: none;
    z-index: 0;
  }
  .ambient-vignette {
    position: absolute;
    inset: 0;
    background: ${
      isRed
        ? 'linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(18,2,3,0.28) 34%, rgba(0,0,0,0.72) 66%, rgba(0,0,0,0.98) 100%)'
        : 'linear-gradient(180deg, rgba(4,8,18,0.82) 0%, rgba(4,8,18,0.28) 34%, rgba(4,8,18,0.68) 68%, rgba(4,8,18,0.96) 100%)'
    };
    pointer-events: none;
    z-index: 0;
  }
  .canvas > *:not(.ambient-bg):not(.ambient-vignette) {
    position: relative;
    z-index: 2;
  }
  .badge {
    display: inline-block;
    padding: 9px 22px;
    border-radius: 999px;
    background: ${isRed ? 'rgba(224, 72, 62, 0.16)' : 'rgba(247, 210, 106, 0.14)'};
    border: 1.5px solid ${isRed ? 'rgba(224, 72, 62, 0.55)' : 'rgba(247, 210, 106, 0.48)'};
    color: ${isRed ? '#F87171' : '#F7D26A'};
    font-size: 18px;
    font-weight: 800;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    margin-bottom: 14px;
  }
  h1 {
    font-size: ${cfg.h1Size}px;
    font-weight: 800;
    line-height: 1.08;
    text-align: center;
    letter-spacing: -0.025em;
    color: ${isRed ? '#FFE4E0' : '#FFFFFF'};
    max-width: ${canvasW - cfg.padX * 2}px;
  }
  p {
    margin-top: 10px;
    font-size: ${cfg.pSize}px;
    line-height: 1.32;
    text-align: center;
    color: ${isRed ? '#D88C84' : '#C2D0E6'};
    max-width: ${canvasW - cfg.padX * 2 - 40}px;
  }
  .fold-wrap {
    margin-top: ${cfg.wrapMarginTop}px;
    width: ${cfg.wrapW}px;
    height: ${cfg.wrapH}px;
    border-radius: ${cfg.radius}px;
    padding: 16px;
    background: ${
      isRed
        ? 'linear-gradient(155deg, #5c1414 0%, #140202 50%, #5c1414 100%)'
        : 'linear-gradient(155deg, #334a7d 0%, #091020 50%, #334a7d 100%)'
    };
    box-shadow: 0 38px 96px rgba(0, 0, 0, 0.76), 0 0 0 1px rgba(255,255,255,0.08);
    position: relative;
  }
  .fold-hinge {
    position: absolute;
    top: 16px;
    bottom: 16px;
    left: 50%;
    width: 2px;
    transform: translateX(-50%);
    background: linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02), rgba(255,255,255,0.08));
    z-index: 25;
    pointer-events: none;
  }
  .fold-screen {
    width: 100%;
    height: 100%;
    border-radius: ${cfg.innerRadius}px;
    overflow: hidden;
    background: ${isRed ? '#000000' : '#081229'};
    display: flex;
    flex-direction: column;
  }
  .fold-statusbar {
    height: ${cfg.statusH}px;
    flex-shrink: 0;
    background: ${isRed ? '#000000' : '#081229'};
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 34px;
    color: ${isRed ? '#D4665E' : '#CBD5E1'};
    font-size: 18px;
    font-weight: 700;
    position: relative;
  }
  .fold-notch {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    width: 140px;
    height: 26px;
    border-radius: 999px;
    background: #02040a;
    border: 1px solid rgba(255,255,255,0.08);
  }
  .frame-box {
    width: ${cfg.frameW}px;
    height: ${cfg.frameH}px;
    overflow: hidden;
    position: relative;
  }
  iframe {
    width: ${cfg.iframeW}px;
    height: ${cfg.iframeH}px;
    border: none;
    transform: scale(${cfg.scale});
    transform-origin: top left;
    display: block;
  }
</style>
</head>
<body>
  <div class="canvas">
    ${slide.ambientBg ? '<div class="ambient-bg"></div><div class="ambient-vignette"></div>' : ''}
    <div class="badge">${slide.badge}</div>
    <h1>${slide.title}</h1>
    <p>${slide.subtitle}</p>
    <div class="fold-wrap">
      ${cfg.showHinge ? '<div class="fold-hinge"></div>' : ''}
      <div class="fold-screen">
        <div class="fold-statusbar">
          <span>${slide.statusTime || '22:30'}</span>
          ${cfg.showNotch ? '<div class="fold-notch"></div>' : ''}
          <span>5G · 96%</span>
        </div>
        <div class="frame-box">
          <iframe id="appFrame" src="about:blank"></iframe>
        </div>
      </div>
    </div>
  </div>
  <script>
    (function () {
      const now = Date.now();
      const appState = {
        onboardingCompleted: true,
        savedLocations: [
          {
            id: 'montseny',
            name: 'Parc Natural del Montseny',
            region: 'Barcelona / Girona, ES',
            latitude: 41.7731,
            longitude: 2.3822,
            elevationMeters: 1220,
            isPrimary: true
          },
          {
            id: 'sau',
            name: 'Pantà de Sau · Tavertet',
            region: 'Osona, ES',
            latitude: 41.9735,
            longitude: 2.4094,
            elevationMeters: 620
          },
          {
            id: 'guilleries',
            name: 'Espai Natural de les Guilleries',
            region: 'Osona / La Selva, ES',
            latitude: 41.9308,
            longitude: 2.4822,
            elevationMeters: 860
          }
        ],
        selectedLocationId: 'montseny',
        plannedDurationMinutes: ${slide.openAction === 'planner_modal' ? 180 : 'null'},
        settings: {
          temperatureUnit: 'C',
          windUnit: 'kmh',
          twilightThresholdDeg: -12,
          notificationScoreThreshold: 80,
          notificationsEnabled: false,
          nightVisionMode: ${isRed ? 'true' : 'false'},
          autoNightVisionAtDusk: false,
          language: '${lang}',
          terrainMode: 'auto',
          forecastViewMode: '${slide.forecastViewMode || '7d'}',
          welcomeTourCompleted: true,
          safetyDisclaimerAcceptedVersion: '2026-12-v2',
          collapsedHomeBlocks: { optimal: false, compassWeather: false, metricsGrid: false },
          simplifiedHomeCards: { simulator: false, optimal: false, compassWeather: false, metricsGrid: false }
        }
      };
      localStorage.setItem('moonwalker_app_state_v1', JSON.stringify(appState));
      localStorage.setItem('moonwalker_night_vision_mode', '${isRed ? 'true' : 'false'}');
      localStorage.setItem(
        'moonwalker_entitlement_v1',
        JSON.stringify({ planType: '${slide.proPreview === false ? 'free' : 'lifetime'}', updatedAtUtcMs: now })
      );
      localStorage.removeItem('moonwalker_daily_usage_v1');
      localStorage.setItem(
        'mw_geo_cache::${weatherKey}',
        JSON.stringify({
          cacheKey: '${weatherKey}',
          fetchedAtUtcMs: now - 120000,
          hourly: ${seedHourlyJson}
        })
      );
      localStorage.setItem(
        'moonwalker_saved_gpx_v1',
        JSON.stringify([
          {
            id: 'seed_gpx_1',
            name: 'Matagalls Nocturna',
            fileName: 'Matagalls_Nocturna-Wikiloc.gpx',
            sourceApp: 'Wikiloc',
            receivedAtUtcMs: 1798140600000,
            distanceKm: 11.4,
            elevationGainM: 620,
            estimatedDurationMinutes: 180,
            startLat: 41.766,
            startLon: 2.383,
            centerLat: 41.808,
            centerLon: 2.382,
            xml: '<gpx version="1.1"><trk><name>Matagalls Nocturna</name><trkseg><trkpt lat="41.766" lon="2.383"><ele>1120</ele></trkpt><trkpt lat="41.808" lon="2.382"><ele>1697</ele></trkpt></trkseg></trk></gpx>',
            detectedSpurCount: 1,
            detectedSpurMeters: 320
          },
          {
            id: 'seed_gpx_2',
            name: "Castell d'en Boix (la Serra)",
            fileName: 'Castell_d-en_Boix_la_Serra-.gpx',
            sourceApp: 'Komoot',
            receivedAtUtcMs: 1798057200000,
            distanceKm: 8.6,
            elevationGainM: 295,
            estimatedDurationMinutes: 150,
            startLat: 41.874,
            startLon: 2.287,
            centerLat: 41.878,
            centerLon: 2.295,
            xml: '<gpx version="1.1"><trk><name>Castell d\\x27en Boix</name><trkseg><trkpt lat="41.874" lon="2.287"><ele>620</ele></trkpt><trkpt lat="41.878" lon="2.295"><ele>740</ele></trkpt></trkseg></trk></gpx>'
          }
        ])
      );
      if ('${slide.openAction || 'none'}' === 'live_radar_gpx') {
        const pts = [];
        for (let i = 0; i <= 20; i += 1) {
          const frac = i / 20;
          pts.push({
            lat: Number((41.766 + frac * 0.042).toFixed(5)),
            lon: Number((2.383 - Math.sin(frac * Math.PI) * 0.004).toFixed(5)),
            ele: Math.round(1120 + Math.sin(frac * Math.PI) * 577)
          });
        }
        localStorage.setItem(
          'moonwalker_hazard_bubble_v1',
          JSON.stringify({
            center: [41.787, 2.379],
            offline: false,
            hazards: [
              {
                id: 'demo_cliff_1',
                kind: 'cliff',
                points: [
                  [41.7884, 2.3774],
                  [41.7892, 2.3784],
                  [41.7898, 2.3796]
                ]
              },
              {
                id: 'demo_road_1',
                kind: 'road',
                points: [
                  [41.7848, 2.3765],
                  [41.7852, 2.3792],
                  [41.7855, 2.3822]
                ]
              }
            ],
            canopyPoints: [
              { lat: 41.7881, lon: 2.3795, isForest: true },
              { lat: 41.7874, lon: 2.3804, isForest: true },
              { lat: 41.7865, lon: 2.3781, isForest: true }
            ]
          })
        );
        localStorage.setItem(
          'moonwalker_active_session_v1',
          JSON.stringify({
            active: true,
            mode: 'full',
            startedAtUtcMs: now - 35 * 60 * 1000,
            breadcrumbs: pts.slice(0, 10).map((p, idx) => ({
              lat: p.lat,
              lon: p.lon,
              tsUtcMs: now - (35 - idx * 3) * 60 * 1000
            })),
            returningHome: false,
            activeGpxTrack: {
              id: 'seed_gpx_1',
              name: 'Matagalls Nocturna',
              points: pts,
              totalDistanceKm: 11.4,
              elevationGainM: 620,
              reversed: false,
              anchorProgressM: 0
            }
          })
        );
      } else {
        localStorage.removeItem('moonwalker_active_session_v1');
      }

      const frame = document.getElementById('appFrame');
      frame.onload = function () {
        setTimeout(() => {
          try {
            const doc = frame.contentDocument;
            const win = frame.contentWindow;
            if (!doc || !win) return;
            const styleEl = doc.createElement('style');
            styleEl.textContent = \`
              *, *::before, *::after { transition: none !important; animation: none !important; }
              .mw-bottom-nav-inner {
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                background: ${isRed ? 'rgba(12, 2, 2, 0.98)' : 'rgba(11, 20, 42, 0.97)'} !important;
              }
            \`;
            doc.head.appendChild(styleEl);
            const navBtns = doc.querySelectorAll('.mw-nav-item');
            if (${slide.tabIndex || 0} > 0 && navBtns[${slide.tabIndex || 0}]) {
              navBtns[${slide.tabIndex || 0}].click();
            }
            const applyScroll = () => {
              if (${slide.scrollY || 0} > 0) {
                win.scrollTo({ top: ${slide.scrollY || 0}, behavior: 'instant' });
              } else {
                win.scrollTo({ top: 0, behavior: 'instant' });
              }
              const nav = doc.querySelector('.mw-bottom-nav-inner');
              if (nav) {
                nav.style.opacity = '0.999';
                void nav.offsetHeight;
                nav.style.opacity = '1';
              }
            };
            const action = '${slide.openAction || 'none'}';
            if (action === 'moon_zoom') {
              const btn = doc.querySelector('[data-tour="moon-score"] button');
              if (btn) btn.click();
            } else if (action === 'score_zoom') {
              const btns = doc.querySelectorAll('[data-tour="moon-score"] button');
              if (btns[1]) btns[1].click();
            } else if (action === 'planner_modal') {
              const gpxBtn = doc.querySelector('button[title$="· .gpx"]');
              if (gpxBtn) gpxBtn.click();
              setTimeout(() => {
                const scrollers = doc.querySelectorAll('div');
                for (const el of scrollers) {
                  const st = win.getComputedStyle(el);
                  if (st.overflowY === 'auto' && el.scrollHeight > el.clientHeight + 120) {
                    el.scrollTop = ${slide.plannerScrollY || 0};
                  }
                }
              }, 350);
            } else {
              setTimeout(applyScroll, 350);
              setTimeout(applyScroll, 1100);
            }
          } catch (e) {}
        }, 750);
      };
      frame.src = '${frameUrl}';
    })();
  </script>
</body>
</html>`;
}

function buildFeatureGraphicHtml(lang, hasBanner, hasIcon) {
  const copy = FEATURE_COPY[lang] || FEATURE_COPY.es;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1024px;
    height: 500px;
    overflow: hidden;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #050B1A;
    color: #F5F7FC;
  }
  .wrap {
    width: 1024px;
    height: 500px;
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #050B1A 0%, #0E1F46 58%, #071024 100%);
  }
  .bg-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 62% 38%;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, rgba(4, 9, 22, 0.96) 0%, rgba(6, 13, 32, 0.86) 44%, rgba(7, 16, 38, 0.36) 68%, rgba(8, 18, 41, 0.06) 100%),
      linear-gradient(180deg, rgba(4, 9, 22, 0.12) 0%, rgba(4, 9, 22, 0.35) 100%);
  }
  .content {
    position: relative;
    z-index: 2;
    height: 100%;
    padding: 40px 52px 36px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    max-width: 635px;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 16px;
  }
  .icon-box {
    width: 74px;
    height: 74px;
    border-radius: 19px;
    overflow: hidden;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.6), 0 0 0 1.5px rgba(247, 210, 106, 0.45);
    flex-shrink: 0;
  }
  .icon {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(1.24);
    display: block;
  }
  .pill {
    display: inline-block;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.13em;
    color: #F7D26A;
    text-transform: uppercase;
    margin-bottom: 5px;
  }
  .brand-name {
    font-size: 54px;
    font-weight: 800;
    line-height: 0.98;
    letter-spacing: -0.03em;
    color: #FFFFFF;
    text-shadow: 0 4px 24px rgba(0, 0, 0, 0.45);
  }
  .tagline {
    font-size: 23px;
    line-height: 1.34;
    color: #E2EAF6;
    font-weight: 500;
    max-width: 530px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin-top: 22px;
  }
  .chip {
    padding: 7px 14px;
    border-radius: 999px;
    background: rgba(15, 25, 48, 0.86);
    border: 1px solid rgba(247, 210, 106, 0.42);
    color: #F7D26A;
    font-size: 13.5px;
    font-weight: 700;
    backdrop-filter: blur(8px);
  }
  .trust {
    margin-top: 18px;
    font-size: 13.5px;
    font-weight: 600;
    color: #A8BAD6;
    letter-spacing: 0.01em;
  }
</style>
</head>
<body>
  <div class="wrap">
    ${hasBanner ? '<img class="bg-img" src="/_banner_src" />' : ''}
    <div class="scrim"></div>
    <div class="content">
      <div class="brand-row">
        <div class="icon-box">
          ${hasIcon ? '<img class="icon" src="/_icon_src" />' : '<img class="icon" src="/icons/icon-192.png" />'}
        </div>
        <div>
          <div class="pill">${copy.pill}</div>
          <div class="brand-name">MoonWalker</div>
        </div>
      </div>
      <div class="tagline">${copy.tagline}</div>
      <div class="chips">
        ${copy.chips.map((c) => `<span class="chip">${c}</span>`).join('')}
      </div>
      <div class="trust">${copy.trust}</div>
    </div>
  </div>
</body>
</html>`;
}

function buildIconHtml(size = 512) {
  return `<!doctype html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  * { margin: 0; padding: 0; }
  html, body { width: ${size}px; height: ${size}px; overflow: hidden; background: #081229; }
  img { width: ${size}px; height: ${size}px; object-fit: cover; transform: scale(1.24); display: block; }
</style>
</head>
<body>
  <img src="/_icon_src" />
</body>
</html>`;
}

async function capturePng(browserPath, url, outPath, width, height, userDataDir, budgetMs = 3500) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await execFileAsync(
    browserPath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${userDataDir}`,
      `--window-size=${width},${height}`,
      `--virtual-time-budget=${budgetMs}`,
      `--screenshot=${outPath}`,
      url,
    ],
    { timeout: 40_000, maxBuffer: 10 * 1024 * 1024 },
  );
}

async function main() {
  const browserPath = findBrowser();
  const hasIcon = Boolean(ICON_SRC && fs.existsSync(ICON_SRC));
  const hasBanner = Boolean(BANNER_SRC && fs.existsSync(BANNER_SRC));

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = reqUrl.pathname;

    if (pathname === '/_icon_src' && hasIcon) {
      const ext = path.extname(ICON_SRC).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'image/jpeg' });
      fs.createReadStream(ICON_SRC).pipe(res);
      return;
    }
    if (pathname === '/_banner_src' && hasBanner) {
      const ext = path.extname(BANNER_SRC).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'image/jpeg' });
      fs.createReadStream(BANNER_SRC).pipe(res);
      return;
    }
    if (pathname === '/_icon_512.html' && hasIcon) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildIconHtml(512));
      return;
    }
    if (pathname === '/_icon_192.html' && hasIcon) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildIconHtml(192));
      return;
    }
    if (pathname === '/_feature.html') {
      const lang = reqUrl.searchParams.get('lang') || 'es';
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildFeatureGraphicHtml(FEATURE_COPY[lang] ? lang : 'es', hasBanner, hasIcon));
      return;
    }
    if (pathname === '/_slide.html') {
      const lang = reqUrl.searchParams.get('lang') || 'es';
      const idx = Number(reqUrl.searchParams.get('idx') || '0');
      const list = SLIDES[lang] || SLIDES.es;
      const slide = list[idx] || list[0];
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildSlideHtml(lang, slide));
      return;
    }
    if (pathname === '/_foldable.html') {
      const lang = reqUrl.searchParams.get('lang') || 'es';
      const idx = Number(reqUrl.searchParams.get('idx') || '0');
      const list = FOLDABLE_SLIDES[lang] || FOLDABLE_SLIDES.es;
      const slide = list[idx] || list[0];
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildFoldableSlideHtml(lang, slide));
      return;
    }

    const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let filePath = path.join(DIST_DIR, safeRel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'mw-edge-'));

  try {
    // 1. Icono 512x512 exacto (+ actualización iconos PWA 512 y 192)
    if (hasIcon) {
      const iconOut = path.join(OUT_DIR, 'app_icon_512x512.png');
      await capturePng(browserPath, `${baseUrl}/_icon_512.html`, iconOut, 512, 512, tmpProfile, 1200);
      fs.copyFileSync(iconOut, path.join(ROOT, 'public', 'icons', 'icon-512.png'));
      const icon192Out = path.join(ROOT, 'public', 'icons', 'icon-192.png');
      await capturePng(browserPath, `${baseUrl}/_icon_192.html`, icon192Out, 192, 192, tmpProfile, 1200);
      console.log('OK icon:', iconOut);
    }

    // 2. Feature Graphics 1024x500 en los idiomas solicitados (omitir si solo se regeneran slides específicos o foldables)
    if (!TARGET_SLIDE_IDXS && !TARGET_FOLDABLE_IDXS && !FOLDABLES_ONLY) {
      for (const lang of TARGET_LANGS) {
        if (!FEATURE_COPY[lang]) continue;
        const featOut = path.join(OUT_DIR, `feature_graphic_1024x500_${lang}.png`);
        await capturePng(
          browserPath,
          `${baseUrl}/_feature.html?lang=${lang}`,
          featOut,
          1024,
          500,
          tmpProfile,
          1800,
        );
        console.log('OK feature:', featOut);
      }
    }

    // 3. Capturas promocionales 1080x1920 por idioma
    if (!FEATURES_ONLY && !FOLDABLES_ONLY && (!TARGET_FOLDABLE_IDXS || TARGET_SLIDE_IDXS)) {
      for (const lang of TARGET_LANGS) {
        const list = SLIDES[lang];
        if (!list) continue;
        const langDir = path.join(OUT_DIR, 'screenshots', lang);
        fs.mkdirSync(langDir, { recursive: true });
        if (!TARGET_SLIDE_IDXS) {
          for (const oldFile of fs.readdirSync(langDir)) {
            if (oldFile.endsWith('.png')) {
              fs.unlinkSync(path.join(langDir, oldFile));
            }
          }
        }
        for (let idx = 0; idx < list.length; idx += 1) {
          if (TARGET_SLIDE_IDXS && !TARGET_SLIDE_IDXS.has(idx)) continue;
          const slide = list[idx];
          const outFile = path.join(langDir, slide.file);
          const budget = slide.type === 'comparison' ? 1600 : 4800;
          await capturePng(
            browserPath,
            `${baseUrl}/_slide.html?lang=${lang}&idx=${idx}`,
            outFile,
            1080,
            1920,
            tmpProfile,
            budget,
          );
          console.log('OK slide:', outFile);
        }
      }
    }

    // 3b. Capturas promocionales Foldables / Tablets (4:3 1920x1440 · 1:1 1440x1440 · 10:16 1200x1920)
    if (!FEATURES_ONLY && (!TARGET_SLIDE_IDXS || TARGET_FOLDABLE_IDXS)) {
      for (const lang of TARGET_LANGS) {
        const flist = FOLDABLE_SLIDES[lang];
        if (!flist) continue;
        const fDir = path.join(OUT_DIR, 'screenshots', `${lang}_foldable`);
        fs.mkdirSync(fDir, { recursive: true });
        if (!TARGET_FOLDABLE_IDXS) {
          for (const oldFile of fs.readdirSync(fDir)) {
            if (oldFile.endsWith('.png')) {
              fs.unlinkSync(path.join(fDir, oldFile));
            }
          }
        }
        for (let idx = 0; idx < flist.length; idx += 1) {
          if (TARGET_FOLDABLE_IDXS && !TARGET_FOLDABLE_IDXS.has(idx)) continue;
          const slide = flist[idx];
          const outFile = path.join(fDir, slide.file);
          await capturePng(
            browserPath,
            `${baseUrl}/_foldable.html?lang=${lang}&idx=${idx}`,
            outFile,
            slide.width || 1920,
            slide.height || 1440,
            tmpProfile,
            4800,
          );
          console.log(`OK foldable (${slide.aspect || '4:3'}):`, outFile);
        }
      }
    }

    // 4. Sincronizar carpeta lista para subir a Play Console (ES)
    if (TARGET_LANGS.includes('es')) {
      const isPartialRun = Boolean(TARGET_SLIDE_IDXS || TARGET_FOLDABLE_IDXS);
      fs.mkdirSync(READY_DIR, { recursive: true });
      if (!isPartialRun && !FEATURES_ONLY) {
        for (const old of fs.readdirSync(READY_DIR)) {
          if (/^\d{2}_.*\.png$/.test(old) || old.startsWith('2_BANNER_') || old.startsWith('FOLDABLE_')) {
            fs.unlinkSync(path.join(READY_DIR, old));
          }
        }
      }
      if (!isPartialRun) {
        const esFeature = path.join(OUT_DIR, 'feature_graphic_1024x500_es.png');
        if (fs.existsSync(esFeature)) {
          fs.copyFileSync(esFeature, path.join(READY_DIR, '2_BANNER_feature_graphic_1024x500_es.png'));
        }
      }
      if (FEATURES_ONLY) {
        console.log('OK synced SUBIR_A_PLAY_CONSOLE (ES Feature Graphic only)');
      } else {
        for (let idx = 0; idx < SLIDES.es.length; idx += 1) {
          if (isPartialRun && (!TARGET_SLIDE_IDXS || !TARGET_SLIDE_IDXS.has(idx))) continue;
          const slide = SLIDES.es[idx];
          const src = path.join(OUT_DIR, 'screenshots', 'es', slide.file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, path.join(READY_DIR, slide.file));
          }
        }
        const readyFoldDir = path.join(READY_DIR, 'foldables');
        fs.mkdirSync(readyFoldDir, { recursive: true });
        if (!isPartialRun) {
          for (const oldFold of fs.readdirSync(readyFoldDir)) {
            if (oldFold.endsWith('.png')) {
              fs.unlinkSync(path.join(readyFoldDir, oldFold));
            }
          }
        }
        for (let idx = 0; idx < FOLDABLE_SLIDES.es.length; idx += 1) {
          if (isPartialRun && (!TARGET_FOLDABLE_IDXS || !TARGET_FOLDABLE_IDXS.has(idx))) continue;
          const fslide = FOLDABLE_SLIDES.es[idx];
          const fsrc = path.join(OUT_DIR, 'screenshots', 'es_foldable', fslide.file);
          if (fs.existsSync(fsrc)) {
            fs.copyFileSync(fsrc, path.join(readyFoldDir, fslide.file));
          }
        }
        console.log(`OK synced SUBIR_A_PLAY_CONSOLE (${isPartialRun ? 'partial delta' : `ES ${SLIDES.es.length} phone + ${FOLDABLE_SLIDES.es.length} foldable slides + Feature Graphic`})`);
      }
    }
  } finally {
    server.close();
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
