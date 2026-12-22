// Keeps the app working with no signal. Bump CACHE when you change app files.
const CACHE = 'timecard-v63';
const SHELL = ['./', './index.html', './office.html', './exceljs.min.js', './dropdowns.xlsx', './manifest.json',
               './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first (so updates show up), fall back to the saved copy after 4 s or when offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.pathname.endsWith('/') ? './index.html' : e.request;
  const cacheKey = url.pathname.endsWith('dropdowns.xlsx') ? './dropdowns.xlsx' : key;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([
        fetch(e.request),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
      ]);
      if (res && res.ok) cache.put(cacheKey, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(cacheKey)) || (await cache.match(url.pathname.endsWith('office.html') ? './office.html' : './index.html')) || Response.error();
    }
  })());
});
