// Offline-Speicher: alle Dateien werden beim ersten Öffnen gemerkt.
// Bei jeder neuen Version VERSION erhöhen.
const VERSION = 'biscat-v70';
const AUDIO = 'biscat-audio'; // Sprachaufnahmen: bleiben über Versionen hinweg gespeichert
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/main.js', './js/ui.js', './js/i18n.js', './js/lang/es.js', './js/lang/fr.js', './js/audio.js', './js/save.js', './js/data.js',
  './js/toy.js', './js/texturen.js', './js/fassade.js', './js/leben.js', './js/antippen.js', './js/passanten.js', './js/people.js', './js/cats.js', './js/street.js', './js/cafe.js', './js/pathfind.js',
  './js/silben.js', './js/geschichten.js', './js/leseecke.js', './js/shops.js', './js/markt.js', './js/katzenladen.js',
  './js/modeladen.js', './js/spielplatz.js', './js/familie.js', './js/schule.js', './js/lesedaten.js', './js/leseheft.js', './js/rechenheft.js', './js/ziffernheft.js', './js/sport.js', './js/baustelle.js', './js/stadtplan.js', './js/friseur.js', './js/zuhause.js', './js/nachfahren.js', './js/schrift.js', './js/tagesplan.js', './js/leine.js', './js/musik.js', './js/atelier.js', './js/stimme.js', './js/bauplatz.js', './js/marktplatz.js', './js/eisdiele.js', './js/park.js', './js/fahrt.js', './js/bauernhof.js', './js/see.js', './js/freizeitpark.js', './js/volksfest.js', './js/hundeschule.js', './js/katzenarzt.js', './js/baeckerei.js', './js/backstube.js', './js/patisserie.js', './js/salon.js', './js/museum.js', './js/schwimmhalle.js', './js/fussball.js', './js/feste.js', './js/einrichten.js', './js/katzenkinder.js', './js/tagebuch.js', './js/kochen.js', './js/hofladen.js', './js/haushalt.js', './js/linien.js', './audio/manifest.json',
  './js/vendor/three.module.min.js', './js/vendor/RoundedBoxGeometry.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Erst Netz (damit neue Versionen ankommen), sonst Speicher
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Aufnahmen ändern sich nie (neue Stimme = neues ?v=): erst Speicher, dann Netz
  if (/\/audio\/.+\.mp3/.test(e.request.url)) {
    e.respondWith(caches.open(AUDIO).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // eigene Dateien immer beim Server nachfragen (sonst hält der Browser-Cache alte Versionen bis zu 10 Minuten)
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    fetch(own ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(res => {
      const copy = res.clone();
      if (res.ok && new URL(e.request.url).origin === location.origin) caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
