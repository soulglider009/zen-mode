/* Zen Mode — offline support.
   Online: every app file comes from the network (a quick "has it changed?" check), so an update shows up at once and
   the page never mixes old and new files. Offline or on a very slow connection: the last copy saved on the phone is used. */
const VERSION = 'zenmode-v3';
const SHELL = [
  './',
  'index.html',
  'css/app.css',
  'js/skills.js',
  'js/math.js',
  'js/bank.js',
  'js/core.js',
  'js/fx.js',
  'js/buddy.js',
  'js/audio.js',
  'js/app.js',
  'manifest.webmanifest',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  ...['tap', 'ok', 'bad', 'pair', 'level', 'fire', 'out', 'chest', 'stage', 'tick', 'boss', 'coin', 'power', 'go', 'bgm-a', 'bgm-b'].map((n) => 'audio/' + n + '.mp3'),
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const WAIT = 3500;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(e, req, key) {
  const cache = await caches.open(VERSION);
  const saved = await cache.match(key, { ignoreSearch: true });
  const net = fetch(new Request(req.url, { cache: 'no-cache' }))
    .then((res) => {
      if (res && res.ok && res.status === 200) cache.put(key, res.clone());
      return res;
    })
    .catch(() => null);
  if (!saved) return (await net) || new Response('Offline', { status: 503, statusText: 'Offline' });
  e.waitUntil(net);
  const first = await Promise.race([net, new Promise((r) => setTimeout(() => r(null), WAIT))]);
  return first && first.ok ? first : saved;
}

async function cacheFirst(e, req) {
  const cache = await caches.open(VERSION);
  const saved = await cache.match(req);
  if (saved) return saved;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (same) {
    // sound and music files can be large and rarely change: keep the saved copy (bump VERSION when one is replaced)
    if (/\/audio\//.test(url.pathname)) {
      if (req.headers.has('range')) return; // let the browser handle partial requests itself
      return e.respondWith(cacheFirst(e, req));
    }
    return e.respondWith(networkFirst(e, req, req.mode === 'navigate' ? 'index.html' : req));
  }
  if (FONT_HOSTS.includes(url.hostname)) e.respondWith(cacheFirst(e, req));
});
