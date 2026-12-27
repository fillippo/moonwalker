// MoonWalker PWA Service Worker — Offline-First App Shell
const CACHE_NAME = 'moonwalker-shell-v3';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/privacy.html',
  '/gpx/night-v1/index.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // No interceptar APIs externas ni endpoints dinámicos del mismo origen (/api/*)
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Navegación HTML: Network-first con fallback offline a caché (respetando páginas estáticas)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(request);
          if (exact) return exact;
          if (url.pathname.startsWith('/gpx/night-v1')) {
            return (await caches.match('/gpx/night-v1/index.html')) || caches.match('/index.html');
          }
          if (url.pathname === '/privacy.html') {
            return (await caches.match('/privacy.html')) || caches.match('/index.html');
          }
          return caches.match('/index.html');
        }),
    );
    return;
  }

  // Assets estáticos: Cache-first con actualización en segundo plano
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
