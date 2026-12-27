// Keep both URLs for the game backed by one copy of the self-contained HTML.
const root = self.registration.scope;
const game = new URL('index.html', root).href;
const assets = [
  'pwa/manifest.webmanifest',
  'pwa/icon-192.png',
  'pwa/icon-512.png',
  'pwa/maskable-512.png',
  'apple-touch-icon.png'
].map(path => new URL(path, root).href);

// Multiple games or projects can share one host and its Cache Storage.
const prefix = 'ktarian-game:' + root + ':';
const cacheName = prefix + 'v1';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([game, ...assets].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  const navigation = request.mode === 'navigate' && (path === root || path === game);
  if (!navigation && !assets.includes(path)) return;

  // Prefer updates on launch, but keep the last good copy on a failed request.
  // Preview query strings can use the offline game without replacing it.
  const key = navigation ? game : path;
  const network = fetch(request);
  if (!url.search) {
    event.waitUntil(network.then(response => {
      if (!response.ok || response.redirected) return;
      const copy = response.clone();
      return caches.open(cacheName).then(cache => cache.put(key, copy));
    }).catch(() => {}));
  }
  event.respondWith((async () => {
    const response = await network.catch(() => null);
    if (response?.ok) return response;
    return await caches.match(key, { cacheName }) || response || Response.error();
  })());
});
