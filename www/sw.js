// Service worker de Arkanoid Neon (web). En la app de Capacitor no se registra.
// La caché lleva la versión publicada: `npm run bump` actualiza CACHE para que
// el navegador detecte el service worker nuevo. La activación es manual:
// la app avisa y el usuario decide cuándo descargar la actualización.
const CACHE = 'arkanoid-neon-v1.2.1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './js/news.js',
  './js/update.js',
  './js/version.js',
  './js/changelog-data.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(ASSETS.map((url) => (url === './' ? './' : new Request(url, { cache: 'reload' }))))
      )
      .catch(() => {})
  );
  // Sin skipWaiting(): espera a que el usuario pulse «Descargar actualización».
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // version.json siempre se consulta en red: nunca se cachea.
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-store' })).catch(() => Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
