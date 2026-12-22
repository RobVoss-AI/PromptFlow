// Network first, so updates arrive on the next visit; the cache is the offline copy of the app.
const CACHE_NAME = 'vaic-promptflow-v3';
const ASSETS = ['app.html', 'jszip.min.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Leave other sites, video and the landing page's own media to the browser
  if (e.request.method !== 'GET' || url.origin !== location.origin || e.request.headers.has('range') || url.pathname.includes('/site/')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE_NAME).then(c => c.put(e.request, copy)));
      }
      return res;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true }))
      || (e.request.mode === 'navigate' ? caches.match('app.html') : Response.error()))
  );
});
