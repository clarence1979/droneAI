/* ------------------------------------------------------------------
   Tello AI Drone Simulator - offline service worker

   The whole app is one file, so there is exactly one thing to cache.
   After a student loads the page once with internet, it keeps working
   with the network disconnected - which is the point.

   >>> BUMP `VERSION` ON EVERY DEPLOY. <<<
   If you don't, browsers that already cached the old build will keep
   serving it and your changes will look like they never shipped.
------------------------------------------------------------------ */

const VERSION = 'v4';
const CACHE   = `tello-sim-${VERSION}`;
const SHELL   = './index.html';

/* Hosts the simulator is meant to talk to live. Caching an AI response
   or a model download would be wrong, so these always go to the network. */
const NEVER_CACHE = [
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'esm.run',
  'cdn.jsdelivr.net',
  'raw.githubusercontent.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache:'reload' skips the HTTP cache so a deploy can't be masked by a
    // stale copy sitting in the browser's normal cache.
    await cache.add(new Request(SHELL, { cache: 'reload' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('tello-sim-') && k !== CACHE)
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))) return;

  /* Navigations: serve the cached shell instantly, refresh it in the
     background. Fast offline, and still picks up new deploys. */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(SHELL);

      const fromNetwork = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(SHELL, res.clone());
          return res;
        })
        .catch(() => null);

      if (cached) return cached;

      const live = await fromNetwork;
      return live || new Response(
        '<!doctype html><meta charset="utf-8"><title>Offline</title>' +
        '<body style="font-family:system-ui;background:#111;color:#eee;padding:2rem">' +
        '<h1>Offline</h1><p>This simulator has not been cached on this device yet. ' +
        'Connect to the internet and load it once, then it will work offline.</p>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    })());
    return;
  }

  /* Anything else same-origin (favicon, future assets): cache-first. */
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
