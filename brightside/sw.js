// Brightside offline cache. Network first so updates arrive, cache fallback so it opens offline.
const CACHE = 'brightside-1.10.1';
const FILES = ['./', './index.html', './app.js', './core.js', './extract.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('brightside-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // Only our own files. Google backend and Brightspace requests always go straight to the network.
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.includes('/brightside/')) return;
  const fromCache = () => caches.match(req, {ignoreSearch: true}).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const net = fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  const timeout = new Promise(r => setTimeout(r, 4000)).then(fromCache);
  e.respondWith(Promise.race([net.catch(fromCache), timeout]).then(r => r || net).catch(() => fromCache().then(r => r || Response.error())));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hash = (e.notification.data && /^#[a-z]+$/.test(e.notification.data.hash)) ? e.notification.data.hash : '#todo';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    // Already open: bring it forward and switch to the right tab. Otherwise open it there.
    for (const c of list) if (c.url.includes('/brightside/') && 'focus' in c) return c.focus().then(w => { (w || c).postMessage({type: 'nav', hash}); });
    return self.clients.openWindow('./' + hash);
  }));
});
