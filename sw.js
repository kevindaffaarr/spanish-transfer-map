/* Transfer Map service worker — offline-first for a tiny static app.
   Bump CACHE when index.html, curriculum.json or a data/*.json file loaded by the app changes. */
const CACHE = 'transfer-map-v14';
const ASSETS = [
  './',
  './index.html',
  './curriculum.json',
  './data/cheatsheet.json',
  './data/basics.json',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      // individual failures must not abort the whole install
      .then(c => Promise.allSettled(ASSETS.map(u => c.add(new Request(u, {cache: 'reload'})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // never touch cross-origin (Google Fonts handles its own long-lived caching)
  if (url.origin !== self.location.origin) return;

  // navigations: serve the app shell so deep links work offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          caches.open(CACHE).then(c => c.put('./index.html', r.clone()));
          return r;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // everything else: cache first, then revalidate in the background
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req)
        .then(r => {
          if (r && r.ok) caches.open(CACHE).then(c => c.put(req, r.clone()));
          return r;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
