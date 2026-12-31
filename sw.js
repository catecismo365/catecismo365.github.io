const CACHE_NAME = 'catecismo365-pwa-v11';

const STATIC_ASSETS = [
  './',
  './index.html',
  './privacidade.html',
  './config.js',
  './favicon.ico',
  './vatican-favicon.ico',
  './manifest.json',
  './css/styles.css',
  './data/plan-365.bundle.js',
  './data/ccc-pt.bundle.js',
  './js/app.bundle.js',
  './assets/vatican-coat-of-arms.svg',
  './assets/vatican-favicon-16.png',
  './assets/vatican-favicon-32.png',
  './assets/vatican-favicon-64.png',
  './assets/vatican-icon-192.png',
  './assets/vatican-icon-512.png',
  './assets/icon.svg',
  './assets/favicon-32.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('catecismo365-pwa-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-First para o corpus oficial imutável (~1,5 MB) e ícones do Brasão do Vaticano
  if (
    /(?:^|\/)data\/ccc-pt\.(?:bundle\.js|json)$/.test(url.pathname) ||
    /(?:^|\/)assets\//.test(url.pathname) ||
    /(?:^|\/)(?:vatican-)?favicon\.ico$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Network-First para shell, config.js, CSS, app.bundle.js e plano
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(event.request)
          .then((cached) => cached || caches.match('./index.html')),
      ),
  );
});
