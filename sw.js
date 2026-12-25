// Bewaart de hele app op de iPad, zodat hij ook zonder internet werkt. VERSIE wordt gezet door tools/controleer.mjs.
const VERSIE = 'df49f415061d';
const NAAM = 'getallenrijen-' + VERSIE;
const BESTANDEN = ['./', 'index.html', 'stijl.css', 'kern.js', 'gegevens.js', 'app.js', 'manifest.webmanifest', 'icons/icoon-180.png', 'icons/icoon-192.png', 'icons/icoon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(NAAM).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(n => Promise.all(n.filter(x => x.startsWith('getallenrijen-') && x !== NAAM).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAAM).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
