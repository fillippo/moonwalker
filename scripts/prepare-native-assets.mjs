/**
 * Prepara las fuentes maestras `assets/icon-only.png` (1024x1024) y
 * `assets/splash.png` + `assets/splash-dark.png` (2732x2732) para `@capacitor/assets`.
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
const ICON_512 = path.join(ROOT, 'store_assets', 'google_play', 'app_icon_512x512.png');
const ASSETS_DIR = path.join(ROOT, 'assets');

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findBrowser() {
  for (const p of EDGE_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('No se encontró Microsoft Edge ni Chrome.');
}

async function capture(browser, url, outPath, w, h, profileDir) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await execFileAsync(
    browser,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${profileDir}`,
      `--window-size=${w},${h}`,
      '--virtual-time-budget=1200',
      `--screenshot=${outPath}`,
      url,
    ],
    { timeout: 30_000, maxBuffer: 10 * 1024 * 1024 },
  );
}

async function main() {
  const browser = findBrowser();
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    if (reqUrl.pathname === '/icon.png') {
      res.writeHead(200, { 'Content-Type': 'image/png' });
      fs.createReadStream(ICON_512).pipe(res);
      return;
    }
    if (reqUrl.pathname === '/icon.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><body style="margin:0;width:1024px;height:1024px;overflow:hidden;background:#081229;"><img src="/icon.png" style="width:1024px;height:1024px;display:block;object-fit:cover;"/></body></html>`);
      return;
    }
    if (reqUrl.pathname === '/splash.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><body style="margin:0;width:2732px;height:2732px;overflow:hidden;background:radial-gradient(circle at 50% 42%, #132550 0%, #081229 52%, #050b1a 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Segoe UI',sans-serif;">
        <img src="/icon.png" style="width:520px;height:520px;border-radius:124px;box-shadow:0 40px 120px rgba(0,0,0,0.65),0 0 0 4px rgba(247,210,106,0.28);"/>
        <div style="margin-top:54px;font-size:96px;font-weight:800;letter-spacing:-0.03em;color:#f3f5fa;">MoonWalker</div>
      </body></html>`);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'mw-assets-'));

  try {
    await capture(browser, `${baseUrl}/icon.html`, path.join(ASSETS_DIR, 'icon-only.png'), 1024, 1024, tmpProfile);
    await capture(browser, `${baseUrl}/splash.html`, path.join(ASSETS_DIR, 'splash.png'), 2732, 2732, tmpProfile);
    fs.copyFileSync(path.join(ASSETS_DIR, 'splash.png'), path.join(ASSETS_DIR, 'splash-dark.png'));
    console.log('Native source assets ready in assets/');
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
