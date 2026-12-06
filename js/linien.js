// Linienplan an jeder Haltestelle: Bus durch die Stadt (drei Haltestellen) bis zum Bahnhof,
// dort in den Zug umsteigen und weiter zum Bauernhof. Ziel antippen = losfahren.
import { sfx, say } from './audio.js';
import { t, wordEl } from './i18n.js';

// true = zusätzlich direkter Bus zum Bauernhof (ohne Umsteigen). Lukas wünscht sich Umsteigen (6.12.).
export const FARM_DIRECT = false;

// Haltestellen in der Stadt (x auf der Straße) und draußen
export const CITY_STOPS = [
  { id: 'market', x: -86, icon: '🧺', key: 'stop.market' },
  { id: 'center', x: -14, icon: '☕', key: 'stop.center' },
  { id: 'bakery', x: 84, icon: '🥨', key: 'stop.bakery' },
];
export const stopAt = (x) => CITY_STOPS.find(s => s.x === x);
// Ziele draußen, nur mit dem Zug (zwischen ihnen direkt, ohne Umsteigen)
export const OUT_STOPS = [
  { id: 'farm', icon: '🚜', key: 'stop.farm' },
  { id: 'lake', icon: '⛵', key: 'stop.lake' },
  { id: 'fun', icon: '🎡', key: 'stop.fun' },
  { id: 'fest', icon: '🎪', key: 'stop.fest' },
];
export const isOutStop = (id) => OUT_STOPS.some(s => s.id === id);

// Abfahrt von einem Ort draußen (Bauernhof, See, Freizeitpark): Linienplan zeigen und losfahren
export function leaveOutside(app, here) {
  openLineMap(app, here, (to) => {
    if (isOutStop(to)) { app.startRide(to, 'trainonly'); return; }
    const dest = CITY_STOPS.find(st => st.id === to);
    if (!dest) return;
    app.busStopX = dest.x;
    app.startRide('street', FARM_DIRECT ? 'bus' : 'train');
  });
}

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// here: id der Haltestelle, an der man steht ('market' | 'center' | 'bakery' | 'farm' | 'lake')
// onPick(id): Ziel gewählt
export function openLineMap(app, here, onPick) {
  const ui = app.ui;
  const box = h('div', 'panel line-panel');
  const title = h('div', 'set-title', '🗺️ '); title.appendChild(wordEl('stop.title')); box.appendChild(title);
  const map = h('div', 'line-map');
  const all = [...CITY_STOPS, { id: 'station', icon: '🚉', key: 'stop.station' }, ...OUT_STOPS];
  all.forEach((s, i) => {
    if (i > 0) {
      const tr = isOutStop(s.id);
      const seg = h('div', 'line-seg ' + (tr ? 'train' : 'bus'));
      seg.innerHTML = `<span>${tr ? '🚂' : '🚌'}</span>`;
      map.appendChild(seg);
    }
    const isHere = s.id === here, isStation = s.id === 'station';
    const b = h('button', 'line-stop' + (isHere ? ' here' : '') + (isStation ? ' station' : ''));
    b.appendChild(h('span', 'line-dot', s.icon));
    b.appendChild(wordEl(s.key, { cls: 'tiny' }));
    if (isHere) { const y = h('span', 'line-here', '📍 '); y.appendChild(wordEl('stop.here', { cls: 'tiny' })); b.appendChild(y); }
    if (isStation) b.appendChild(h('span', 'line-here', '🔁'));
    onTap(b, () => {
      if (isHere) { sfx.boing(); say(t('stop.here')); return; }
      if (isStation) { sfx.tap(); say(t('stop.changeinfo')); return; }
      sfx.pop(); ui.closeModal(); onPick(s.id);
    });
    map.appendChild(b);
  });
  box.appendChild(map);
  const hint = h('div', 'line-hint'); hint.appendChild(wordEl('stop.pick', { cls: 'small' })); box.appendChild(hint);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  say(t('stop.pick'));
}
