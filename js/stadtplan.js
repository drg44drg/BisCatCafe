// Stadtplan, Einleitung mit Biscat, Hilfe-Fragezeichen und die Anleitung für Eltern.
// Stadtplan: Ort antippen und man ist sofort dort (kein Laufen, kein Fahren).
import { t, raw, wordEl } from './i18n.js';
import { sfx, say, sayQueue, stopSpeech, chat } from './audio.js';
import { ensurePlan } from './tagesplan.js';
import { lotDone, lotOpen } from './bauplatz.js';
import { logPlace } from './tagebuch.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Alle Orte in der Reihenfolge der Straße (links nach rechts). Neue Welten kommen hier dazu.
export const PLACES = [
  { id: 'street', icon: '🏙️', key: 'map.street', color: '#cfe4f2' },
  { lot: 'marketplace', icon: '🧺', key: 'street.marketplace', color: '#dfe9d6' },
  { id: 'playground', icon: '🛝', key: 'street.playground', color: '#f5d98f' },
  { lot: 'icecream', icon: '🍦', key: 'street.icecream', color: '#fde2ec' },
  { id: 'groom', icon: '🛁', key: 'street.groom', color: '#fbd3e3' },
  { id: 'gym', icon: '🤸', key: 'street.gym', color: '#f8d7e8' },
  { id: 'climb', icon: '🧗', key: 'street.climb', color: '#ffd9b0' },
  { id: 'market', icon: '🍎', key: 'street.grocery', color: '#f4ead2' },
  { id: 'home', icon: '🏠', key: 'street.home', color: '#e9d8f0' },
  { id: 'cafe', icon: '🐱', key: 'street.cafe', color: '#f6e7a8' },
  { id: 'catshop', icon: '🧶', key: 'street.catshop', color: '#e8e2f2' },
  { id: 'fashion', icon: '👗', key: 'street.fashion', color: '#f8e1ec' },
  { id: 'school', icon: '🏫', key: 'street.school', color: '#f2c9a0' },
  { lot: 'park', icon: '🌳', key: 'street.park', color: '#cfeec0' },
  { lot: 'dogschool', icon: '🐕', key: 'street.dogschool', color: '#ffe7c2' },
  { lot: 'vet', icon: '🩺', key: 'street.vet', color: '#d6eee6' },
  { lot: 'bakery', icon: '🥨', key: 'street.bakery', color: '#f6e3c4' },
  { lot: 'patisserie', icon: '🧁', key: 'street.patisserie', color: '#f3e4f0' },
  { lot: 'salon', icon: '💇', key: 'street.salon', color: '#fde2ef' },
  { id: 'farm', icon: '🚜', key: 'fm.name', color: '#e8f4c8' },
];

// Wo man welche Tagesplan-Aufgabe erledigen kann (für das Bienchen auf dem Plan)
const TASK_PLACES = {
  sport: ['gym', 'climb', 'playground'], walk: ['street', 'park'], music: ['school', 'home'], pet: ['cafe'], cuddle: ['cafe'], feed: ['cafe', 'home'],
  serve: ['cafe'], cook: ['cafe'], save: ['home'], shop: ['market', 'marketplace', 'bakery', 'patisserie'], school: ['school'], read: ['cafe', 'home'], paint: ['school'], farm: ['farm'], site: ['site', 'lot_marketplace', 'lot_icecream', 'lot_dogschool', 'lot_vet', 'lot_bakery', 'lot_patisserie', 'lot_salon'], vet: ['vet'], groom: ['groom'], bathe: ['home'], table: ['home'], play: ['home'], trace: ['home'],
};

export function markVisited(app, id) {
  const p = app.profile;
  if (!p) return;
  logPlace(app, id);
  p.visited = p.visited || {};
  if (!p.visited[id]) { p.visited[id] = true; app.saveProfile(); }
}

export function openMap(app) {
  const p = app.profile;
  const plan = p.planOff ? null : ensurePlan(app);
  const bees = new Set();
  for (const task of plan?.tasks || []) if (!task.done) (TASK_PLACES[task.id] || []).forEach(id => bees.add(id));
  const box = h('div', 'panel map-panel');
  const title = h('div', 'map-title', '🗺️ '); title.appendChild(wordEl('map.title')); box.appendChild(title);
  const grid = h('div', 'map-grid');
  for (const p0 of PLACES) {
    // Bauplätze: solange gebaut wird, führt die Karte zur Baustelle (mit 🚧)
    if (p0.lot && !lotOpen(p, p0.lot)) continue;
    const building = p0.lot && !(lotDone(p, p0.lot) && app.scenes[p0.lot]);
    const pl = p0.lot ? { ...p0, id: building ? (p0.lot === 'park' ? 'site' : 'lot_' + p0.lot) : p0.lot } : p0;
    if (!app.scenes[pl.id]) continue;
    const here = app.currentName === pl.id;
    const tile = h('button', 'map-tile' + (here ? ' here' : ''));
    tile.style.setProperty('--c', pl.color);
    tile.innerHTML = `<span class="map-icon">${pl.icon}</span>`;
    tile.appendChild(wordEl(pl.key, { cls: 'small' }));
    if (building) tile.appendChild(h('span', 'map-build', '🚧'));
    else if (!(p.visited || {})[pl.id] && pl.id !== 'street') tile.appendChild(h('span', 'map-new', '✨'));
    if (bees.has(pl.id)) tile.appendChild(h('span', 'map-bee', '🐝'));
    if (here) tile.appendChild(h('span', 'map-here', '📍'));
    onTap(tile, () => {
      sfx.pop();
      app.ui.closeModal();
      say(t(pl.key));
      if (!here) app.jump(pl.id);
    });
    grid.appendChild(tile);
  }
  box.appendChild(grid);
  box.appendChild(app.ui.closeBtn());
  app.ui.openModal(box, 'center');
  chat(t('map.say'));
}

// Fragezeichen unten links: ein Satz, was man hier machen kann
export function helpButton(app) {
  let b = document.getElementById('btn-help');
  if (!b) {
    b = h('button', 'round-btn help-btn', '?'); b.id = 'btn-help';
    document.body.appendChild(b);
    onTap(b, () => {
      if (app.ui.isOpen()) return;   // nie ein offenes Fenster (z. B. Bezahlen) ersetzen
      sfx.tap();
      let key = 'help.' + (app.currentName || 'street');
      if (raw(key) === key) key = (app.currentName || '').startsWith('lot_') ? 'help.lot' : 'help.street';
      const box = h('div', 'panel help-panel');
      box.appendChild(h('div', 'help-cat', '🐱'));
      box.appendChild(wordEl(key, { cls: 'small' }));
      box.appendChild(app.ui.closeBtn());
      app.ui.openModal(box, 'center');
      sayQueue(t(key));
    });
  }
  b.classList.toggle('hidden', !app.profile);
}

// Einleitung beim ersten Start: Biscat erklärt in fünf kurzen Schritten
const INTRO = [['👆', 'intro.1'], ['🚦', 'intro.2'], ['☕', 'intro.3'], ['🐈', 'intro.4'], ['🗺️', 'intro.5']];
export function openIntro(app) {
  let i = 0;
  const box = h('div', 'panel intro-panel');
  const pic = h('div', 'intro-pic');
  const txt = h('div', 'intro-text');
  const dots = h('div', 'intro-dots');
  const nav = h('div', 'intro-nav');
  const skip = h('button', 'seg-btn intro-skip'); skip.appendChild(wordEl('intro.skip', { cls: 'small' }));
  const next = h('button', 'big-btn play');
  nav.append(skip, next);
  box.append(pic, txt, dots, nav);
  const finish = () => { stopSpeech(); app.profile.introDone = true; app.saveProfile(); app.ui.closeModal(); sfx.chime(); };
  const show = () => {
    const [icon, key] = INTRO[i];
    pic.innerHTML = `<span class="intro-biscat">🐱</span><span class="intro-icon">${icon}</span>`;
    txt.innerHTML = ''; txt.appendChild(wordEl(key, { cls: 'small' }));
    dots.innerHTML = INTRO.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('');
    next.innerHTML = ''; next.appendChild(wordEl(i === INTRO.length - 1 ? 'intro.go' : 'intro.next', { cls: 'small' }));
    next.insertAdjacentText('afterbegin', i === INTRO.length - 1 ? '✔ ' : '▶ ');
    stopSpeech(); sayQueue(t(key));
  };
  onTap(next, () => { sfx.pop(); if (i < INTRO.length - 1) { i++; show(); } else finish(); });
  onTap(skip, () => { sfx.tap(); finish(); });
  app.ui.openModal(box, 'center');
  show();
}

// Anleitung für Eltern (im Rädchen)
export function openParents(app) {
  const box = h('div', 'panel parents-panel');
  const title = h('div', 'set-title'); title.appendChild(wordEl('par.title')); box.appendChild(title);
  const body = h('div', 'parents-body');
  for (let i = 1; i <= 8; i++) {
    const k = 'par.' + i;
    if (raw(k) === k) break;
    body.appendChild(h('p', null, t(k)));
  }
  box.appendChild(body);
  box.appendChild(app.ui.closeBtn());
  app.ui.openModal(box, 'center');
}
