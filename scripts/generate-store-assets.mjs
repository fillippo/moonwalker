/**
 * Generador automático de Assets Oficiales de Google Play para MoonWalker:
 * - 5 capturas promocionales (1080x1920 PNG) en cada idioma (ES / EN / FR / DE) usando la app REAL
 * - Feature Graphic (1024x500 PNG) en los 4 idiomas (ES / EN / FR / DE)
 * - Icono oficial recortado a 512x512 PNG
 *
 * Uso:
 *   node scripts/generate-store-assets.mjs [--icon <path>] [--banner <path>]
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

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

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
const BANNER_SRC = parseArg('--banner');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

const SLIDES = {
  es: [
    {
      file: '01_home_optimal.png',
      badge: 'MOON WALKING SCORE',
      title: '¿Vale la pena caminar hoy?',
      subtitle: 'Ventana Óptima Lunar™ y previsión nocturna en menos de 3 segundos',
      tabIndex: 0,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '02_simulator_compass.png',
      badge: 'SIMULADOR 72H & BRÚJULA 3D',
      title: 'Localiza la Luna en el cielo',
      subtitle: 'Arco celeste deslizable, brújula en vivo y salida/puesta de Luna y Sol',
      tabIndex: 0,
      scrollY: 470,
      nightVision: false,
    },
    {
      file: '03_route_planner.png',
      badge: 'PLANIFICADOR DE RUTA',
      title: 'Rutas de 30 min hasta 8 horas',
      subtitle: 'Encuentra la mejor franja exacta para salir con recordatorio .ics',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '04_forecast_7d.png',
      badge: 'PRONÓSTICO & CALENDARIO',
      title: 'Elige la mejor noche del mes',
      subtitle: '7 días de astronomía + meteorología y calendario lunar mensual',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '05_red_night_vision.png',
      badge: 'VISIÓN NOCTURNA OLED',
      title: 'Cero deslumbramiento en ruta',
      subtitle: 'Negro puro #000 y espectro rojo para preservar tu adaptación visual',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
    },
  ],
  en: [
    {
      file: '01_home_optimal.png',
      badge: 'MOON WALKING SCORE',
      title: 'Worth a moonlit hike tonight?',
      subtitle: 'Optimal Moon Window™ & clear-sky forecast in under 3 seconds',
      tabIndex: 0,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '02_simulator_compass.png',
      badge: '72H SKY ARC & 3D COMPASS',
      title: 'Lock onto the Moon instantly',
      subtitle: 'Scrollable lunar arc, live sky compass & Moon / Sun rise and set',
      tabIndex: 0,
      scrollY: 470,
      nightVision: false,
    },
    {
      file: '03_route_planner.png',
      badge: 'ROUTE PLANNER',
      title: 'Plan hikes from 30m to 8h',
      subtitle: 'Find the exact best window for your activity with .ics reminders',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '04_forecast_7d.png',
      badge: 'FORECAST & CALENDAR',
      title: 'Pick the best night this month',
      subtitle: '7-day astronomy + weather score and full monthly lunar calendar',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '05_red_night_vision.png',
      badge: 'OLED RED NIGHT VISION',
      title: 'Zero glare on dark trails',
      subtitle: 'True #000 black & red filter protects your night-adapted eyesight',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
    },
  ],
  fr: [
    {
      file: '01_home_optimal.png',
      badge: 'MOON WALKING SCORE',
      title: 'Idéal pour marcher ce soir ?',
      subtitle: 'Créneau Optimal Lunaire™ et météo nocturne en moins de 3 secondes',
      tabIndex: 0,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '02_simulator_compass.png',
      badge: 'ARC 72H & BOUSSOLE 3D',
      title: 'Repérez la Lune en un clin d’œil',
      subtitle: 'Simulateur glissant, boussole en direct et levers Lune / Soleil',
      tabIndex: 0,
      scrollY: 470,
      nightVision: false,
    },
    {
      file: '03_route_planner.png',
      badge: 'PLANIFICATEUR DE PARCOURS',
      title: 'Sorties de 30 min à 8 heures',
      subtitle: 'Trouvez le créneau exact pour votre parcours avec rappel .ics',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '04_forecast_7d.png',
      badge: 'PRÉVISIONS & CALENDRIER',
      title: 'Choisissez la plus belle nuit',
      subtitle: '7 jours astronomie + météo et calendrier lunaire mensuel',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '05_red_night_vision.png',
      badge: 'VISION NOCTURNE OLED',
      title: 'Zéro éblouissement en rando',
      subtitle: 'Noir pur #000 et spectre rouge pour préserver votre vision nocturne',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
    },
  ],
  de: [
    {
      file: '01_home_optimal.png',
      badge: 'MOON WALKING SCORE',
      title: 'Lohnt sich eine Mondwanderung?',
      subtitle: 'Optimales Mondfenster™ & Nachtwetter in unter 3 Sekunden',
      tabIndex: 0,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '02_simulator_compass.png',
      badge: '72H-MONDBAHN & 3D-KOMPASS',
      title: 'Finde den Mond am Nachthimmel',
      subtitle: 'Verschiebbare Mondbahn, Live-Kompass & Mond-/Sonnenzeiten',
      tabIndex: 0,
      scrollY: 470,
      nightVision: false,
    },
    {
      file: '03_route_planner.png',
      badge: 'ROUTENPLANER',
      title: 'Touren von 30 Min. bis 8 Std.',
      subtitle: 'Das beste Zeitfenster für deine Aktivität inkl. .ics-Alarm',
      tabIndex: 1,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '04_forecast_7d.png',
      badge: 'VORHERSAGE & KALENDER',
      title: 'Die beste Nacht des Monats',
      subtitle: '7 Tage Astronomie + Wetter sowie kompletter Mondkalender',
      tabIndex: 2,
      scrollY: 0,
      nightVision: false,
    },
    {
      file: '05_red_night_vision.png',
      badge: 'OLED-ROTLICHTMODUS',
      title: 'Blendfrei auf dunklen Wegen',
      subtitle: 'Reines #000 Schwarz schützt deine Dunkeladaptation unterwegs',
      tabIndex: 0,
      scrollY: 0,
      nightVision: true,
    },
  ],
};

const FEATURE_COPY = {
  es: {
    pill: 'PLANIFICADOR DE CAMINATAS LUNARES',
    tagline: 'Descubre en 3 segundos la mejor hora para caminar bajo la luna',
    chips: ['Moon Score 0–100', 'Brújula 3D', 'Visión Roja OLED', '100% Offline'],
  },
  en: {
    pill: 'NIGHT HIKING & MOONLIT WALK PLANNER',
    tagline: 'Know the best time to hike under the moon in under 3 seconds',
    chips: ['Moon Score 0–100', '3D Sky Compass', 'OLED Red Vision', '100% Offline'],
  },
  fr: {
    pill: 'PLANIFICATEUR DE RANDONNÉES LUNAIRES',
    tagline: 'Trouvez en 3 secondes le meilleur moment pour marcher sous la lune',
    chips: ['Moon Score 0–100', 'Boussole 3D', 'Vision Rouge OLED', '100% Hors ligne'],
  },
  de: {
    pill: 'PLANER FÜR NACHTWANDERUNGEN',
    tagline: 'Finde in 3 Sekunden die beste Zeit für Wanderungen im Mondlicht',
    chips: ['Moon Score 0–100', '3D-Kompass', 'OLED-Rotlicht', '100% Offline'],
  },
};

function buildSeedWeatherHourly() {
  const now = Date.now();
  const baseHour = Math.floor(now / 3_600_000) * 3_600_000 - 24 * 3_600_000;
  const hourly = [];
  for (let i = 0; i < 220; i += 1) {
    const ts = baseHour + i * 3_600_000;
    const wave = Math.sin(i * 0.25);
    const clouds = Math.max(4, Math.min(28, Math.round(14 + wave * 9)));
    hourly.push({
      timestampUtcMs: ts,
      cloudsPercent: clouds,
      visibilityMeters: 18500,
      temperatureC: Number((9.8 + Math.cos(i * 0.26) * 3.4).toFixed(1)),
      windSpeedMs: 2.1,
      precipitationProbabilityPercent: 5,
      precipitationMm: 0,
      weatherCode: clouds > 22 ? 1 : 0,
      severity: 'clear',
      isSevereWeather: false,
      isInterpolated: false,
    });
  }
  return hourly;
}

function buildSlideHtml(lang, slide) {
  const seedHourlyJson = JSON.stringify(buildSeedWeatherHourly());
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
    width: 1080px;
    height: 1920px;
    padding: 76px 68px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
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
    margin-bottom: 24px;
  }
  h1 {
    font-size: 56px;
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
    letter-spacing: -0.025em;
    color: ${titleColor};
    max-width: 940px;
  }
  p {
    margin-top: 18px;
    font-size: 27px;
    line-height: 1.38;
    text-align: center;
    color: ${subColor};
    max-width: 880px;
  }
  .phone-wrap {
    margin-top: 50px;
    width: 828px;
    height: 1520px;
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
  }
  .phone-notch {
    position: absolute;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    width: 156px;
    height: 28px;
    border-radius: 999px;
    background: #02040a;
    z-index: 20;
    border: 1px solid rgba(255,255,255,0.06);
  }
  iframe {
    width: 398px;
    height: 744px;
    border: none;
    transform: scale(2.0);
    transform-origin: top left;
    display: block;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="badge">${slide.badge}</div>
    <h1>${slide.title}</h1>
    <p>${slide.subtitle}</p>
    <div class="phone-wrap">
      <div class="phone-screen">
        <div class="phone-notch"></div>
        <iframe id="appFrame" src="about:blank"></iframe>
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
        plannedDurationMinutes: ${slide.tabIndex === 1 ? 180 : 'null'},
        settings: {
          temperatureUnit: 'C',
          windUnit: 'kmh',
          twilightThresholdDeg: -12,
          notificationScoreThreshold: 80,
          notificationsEnabled: false,
          nightVisionMode: ${slide.nightVision ? 'true' : 'false'},
          autoNightVisionAtDusk: false,
          language: '${lang}'
        }
      };

      localStorage.setItem('moonwalker_app_state_v1', JSON.stringify(appState));
      localStorage.setItem('moonwalker_night_vision_mode', '${slide.nightVision ? 'true' : 'false'}');
      localStorage.setItem(
        'mw_geo_cache::weather_41.77_2.38',
        JSON.stringify({
          cacheKey: 'weather_41.77_2.38',
          fetchedAtUtcMs: now - 120000,
          hourly: ${seedHourlyJson}
        })
      );

      const frame = document.getElementById('appFrame');
      frame.onload = function () {
        setTimeout(() => {
          try {
            const doc = frame.contentDocument;
            const win = frame.contentWindow;
            if (!doc || !win) return;
            const styleEl = doc.createElement('style');
            styleEl.textContent = '*, *::before, *::after { transition: none !important; }';
            doc.head.appendChild(styleEl);
            const navBtns = doc.querySelectorAll('.mw-nav-item');
            if (${slide.tabIndex} > 0 && navBtns[${slide.tabIndex}]) {
              navBtns[${slide.tabIndex}].click();
            }
            setTimeout(() => {
              if (${slide.scrollY} > 0) {
                win.scrollTo(0, ${slide.scrollY});
              }
            }, 300);
          } catch (e) {}
        }, 550);
      };
      frame.src = '/';
    })();
  </script>
</body>
</html>`;
}

function buildFeatureGraphicHtml(lang, hasBanner, hasIcon) {
  const copy = FEATURE_COPY[lang];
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
    background: #060D20;
    color: #F5F7FC;
  }
  .wrap {
    width: 1024px;
    height: 500px;
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #060D20 0%, #0E1F46 58%, #081229 100%);
  }
  .bg-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgba(5, 11, 26, 0.94) 0%, rgba(7, 16, 38, 0.80) 48%, rgba(8, 18, 41, 0.18) 100%);
  }
  .content {
    position: relative;
    z-index: 2;
    height: 100%;
    padding: 50px 58px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    max-width: 670px;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 18px;
  }
  .icon-box {
    width: 72px;
    height: 72px;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 0 1.5px rgba(247, 210, 106, 0.35);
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
    letter-spacing: 0.12em;
    color: #F7D26A;
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .brand-name {
    font-size: 54px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.03em;
    color: #FFFFFF;
  }
  .tagline {
    font-size: 25px;
    line-height: 1.32;
    color: #D2DCEB;
    font-weight: 500;
    max-width: 560px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 26px;
  }
  .chip {
    padding: 8px 15px;
    border-radius: 999px;
    background: rgba(19, 28, 51, 0.82);
    border: 1px solid rgba(247, 210, 106, 0.34);
    color: #F7D26A;
    font-size: 14px;
    font-weight: 700;
    backdrop-filter: blur(8px);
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
    { timeout: 35_000, maxBuffer: 10 * 1024 * 1024 },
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

    // 2. Feature Graphics 1024x500 en los 4 idiomas
    for (const lang of ['es', 'en', 'fr', 'de']) {
      const featOut = path.join(OUT_DIR, `feature_graphic_1024x500_${lang}.png`);
      await capturePng(
        browserPath,
        `${baseUrl}/_feature.html?lang=${lang}`,
        featOut,
        1024,
        500,
        tmpProfile,
        1500,
      );
      console.log('OK feature:', featOut);
    }

    // 3. 5 capturas promocionales 1080x1920 por idioma (20 PNGs en total)
    for (const lang of ['es', 'en', 'fr', 'de']) {
      const list = SLIDES[lang];
      for (let idx = 0; idx < list.length; idx += 1) {
        const outFile = path.join(OUT_DIR, 'screenshots', lang, list[idx].file);
        await capturePng(
          browserPath,
          `${baseUrl}/_slide.html?lang=${lang}&idx=${idx}`,
          outFile,
          1080,
          1920,
          tmpProfile,
          4500,
        );
        console.log('OK slide:', outFile);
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
