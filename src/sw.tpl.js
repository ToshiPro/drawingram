// Offline cache: everything works without a connection after the first visit, worlds never opened included.
const C = 'drawingram-mxkzpkqn', V = '';
const CORE = [ 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const REST = ['index.html', 'gold.html', ...['engine.wasm', 'w1.bin', 'w2.bin', 'w3.bin', 'w4.bin', 'w5.bin', 'w6.bin'].map(f => 'gold/' + f + '?v=' + V)]; // the old cache goes away with an update: without these, a page or a world not opened since then was missing offline
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE).then(() => Promise.allSettled(REST.map(u => c.add(new Request(u, { cache: 'no-cache' }))))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('version.json')) return;
  // pages: network first so updates arrive, the copy if the network says nothing for 4 s; everything else (fonts, icons, maps): cache first
  const page = e.request.mode === 'navigate', key = /gold\.html/.test(e.request.url) ? 'gold.html' : 'index.html'; // two pages: the games, and Golden Pixel
  if (page) { const net = fetch(e.request.url, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); return caches.open(C).then(c => c.put(key, cp)).then(() => r, () => r); } return r; }); e.waitUntil(net.catch(() => {}));
    e.respondWith(Promise.race([net, new Promise(r => setTimeout(r, 4000)).then(() => caches.match(key)).then(r => r || net)]).catch(() => caches.match(key))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; }))); // never keep an error page as a map
});
