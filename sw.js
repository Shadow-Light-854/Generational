// Generational: offline support. Serves the saved copy first, then refreshes it
// in the background, so an updated index.html appears the next time you open the app.
const PREFIX = 'generational-';
const CACHE = PREFIX + 'v5';
const FILES = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  // Only remove this app's old caches: other sites on the same github.io address share this storage.
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true })
      || (request.mode === 'navigate' ? await cache.match('index.html') : undefined);
    const refresh = fetch(request.url, { cache: 'no-cache' }).then(response => {
      if (response.ok && !response.redirected) return cache.put(request.url.split('?')[0], response.clone()).then(() => response);
      return response;
    });
    if (saved) { event.waitUntil(refresh.catch(() => {})); return saved; }
    return refresh;
  })());
});
