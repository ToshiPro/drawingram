// Offline cache: the game works without a connection after the first visit.
const C = 'drawingram-my0isjn0';
const CORE = [ 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('version.json')) return;
  // pages: network first so updates arrive; everything else (fonts, icons): cache first
  const page = e.request.mode === 'navigate', key = /gold\.html/.test(e.request.url) ? 'gold.html' : 'index.html'; // two pages: the games, and Golden Pixel
  e.respondWith(page
    ? fetch(e.request.url, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(key, cp)); } return r; }).catch(() => caches.match(key))
    : caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res; })));
});
