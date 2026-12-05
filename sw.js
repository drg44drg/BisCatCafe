// Offline-Speicher: alle Dateien werden beim ersten Öffnen gemerkt.
// Bei jeder neuen Version VERSION erhöhen.
const VERSION = 'biscat-v11';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/main.js', './js/ui.js', './js/i18n.js', './js/audio.js', './js/save.js', './js/data.js',
  './js/toy.js', './js/people.js', './js/cats.js', './js/street.js', './js/cafe.js', './js/pathfind.js',
  './js/silben.js', './js/geschichten.js', './js/leseecke.js', './js/shops.js', './js/markt.js', './js/katzenladen.js',
  './js/modeladen.js',
  './js/spielplatz.js',
  './js/familie.js',
  './js/vendor/three.module.min.js', './js/vendor/RoundedBoxGeometry.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst Netz (damit neue Versionen ankommen), sonst Speicher
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      if (res.ok && new URL(e.request.url).origin === location.origin) caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
