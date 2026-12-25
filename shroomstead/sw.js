// Shroomstead offline cache. Network first (so updates arrive), cache fallback (so it works offline).
const CACHE = 'shroomstead-5.3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './three.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('shroomstead-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const fromCache = () => caches.match(req, {ignoreSearch: true}).then(m => m || caches.match('./index.html'));
  const net = fetch(req).then(res => {
    // Only a complete, good response replaces the cached copy, so a broken download never breaks the game.
    if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }
    // A server error (404, 500…) falls back to the saved copy when there is one.
    return caches.match(req, {ignoreSearch: true}).then(m => m || res);
  });
  const timeout = new Promise(r => setTimeout(r, 3500)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout]).then(r => r || net).catch(fromCache));
});
