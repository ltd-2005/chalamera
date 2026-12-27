// Keeps photos, textures and fonts on the visitor's disk. Pages, scripts and styles are never touched, so a new version shows at once.
// Files in assets/ have their version in the name. Photos in images/ keep their name, so a copy older than a day is refreshed behind the scenes.
const CACHE = 'chalamera-media-1', DAY = 864e5;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range') || !/\/(images|assets)\/[^/]+\.(avif|webp|woff2)$/.test(url.pathname)) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreVary: true });
    const fresh = () => fetch(req).then((res) => { if (res.status === 200) cache.put(req, res.clone()); return res; });
    if (!hit) return fresh();
    if (url.pathname.includes('/images/') && !(Date.now() - Date.parse(hit.headers.get('date') || '') < DAY)) e.waitUntil(fresh().catch(() => {}));
    return hit;
  }));
});
