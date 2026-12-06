// Tagebuch: schreibt sich von selbst. Für jeden Spieltag eine Seite mit den Orten, an denen man war,
// und den Sternen, die man gesammelt hat. Im ⚙ zum Durchblättern; jedes Wort kann man antippen.
import { sfx, sayQueue } from './audio.js';
import { t, wordEl, getLang } from './i18n.js';
import { today } from './tagesplan.js';
import { PLACES } from './stadtplan.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

const KEEP = 40;   // so viele Tage bleiben im Tagebuch

function page(p) {
  p.diary = p.diary || {};
  const d = today();
  if (!p.diary[d]) {
    p.diary[d] = { places: [], stars: 0 };
    const days = Object.keys(p.diary).sort();
    while (days.length > KEEP) delete p.diary[days.shift()];
  }
  return p.diary[d];
}

// Ort ins Tagebuch (Baustellen zählen als "Baustelle")
export function logPlace(app, name) {
  const p = app.profile;
  if (!p || name === 'ride') return;
  const id = name === 'site' || name.startsWith('lot_') ? 'site' : name;
  const pg = page(p);
  if (!pg.places.includes(id)) { pg.places.push(id); app.saveProfile(); }
}

export function logStar(app) {
  const p = app.profile;
  if (!p) return;
  page(p).stars += 1;
}

function placeInfo(id) {
  if (id === 'site') return { icon: '🚧', key: 'street.site' };
  if (id === 'market') return { icon: '🍎', key: 'street.grocery' };
  const pl = PLACES.find(x => x.id === id || x.lot === id);
  return pl ? { icon: pl.icon, key: pl.key } : null;
}

export function openDiary(app) {
  const p = app.profile, ui = app.ui;
  page(p);
  const days = Object.keys(p.diary).sort().reverse();
  let i = 0;
  const box = h('div', 'panel diary-panel');
  const title = h('div', 'diary-title', '📔 '); title.appendChild(wordEl('diary.title')); box.appendChild(title);
  const body = h('div', 'diary-page'); box.appendChild(body);
  const nav = h('div', 'diary-nav');
  const prev = h('button', 'diary-btn', '◀'), next = h('button', 'diary-btn', '▶');
  nav.append(prev, next); box.appendChild(nav);
  const show = () => {
    const d = days[i], pg = p.diary[d];
    body.innerHTML = '';
    const date = new Date(d + 'T12:00:00');
    body.appendChild(h('div', 'diary-date', date.toLocaleDateString({ de: 'de-DE', en: 'en-GB', pl: 'pl-PL', es: 'es-ES', fr: 'fr-FR' }[getLang()] || undefined, { weekday: 'long', day: 'numeric', month: 'long' })));
    const lead = wordEl(!pg.places.length ? 'diary.empty' : d === today() ? 'diary.was' : 'diary.wasday', { cls: 'small' }); lead.classList.add('diary-lead'); body.appendChild(lead);
    const list = h('div', 'diary-places');
    for (const id of pg.places) {
      const inf = placeInfo(id); if (!inf) continue;
      const it = h('div', 'diary-place', `<span class="diary-ico">${inf.icon}</span>`);
      it.appendChild(wordEl(inf.key, { cls: 'small' }));
      list.appendChild(it);
    }
    body.appendChild(list);
    if (pg.stars) body.appendChild(h('div', 'diary-stars', '⭐'.repeat(Math.min(pg.stars, 20)) + (pg.stars > 20 ? ' …' : '')));
    prev.style.visibility = i < days.length - 1 ? '' : 'hidden';
    next.style.visibility = i > 0 ? '' : 'hidden';
  };
  onTap(prev, () => { if (i < days.length - 1) { i++; sfx.pop(); show(); } });
  onTap(next, () => { if (i > 0) { i--; sfx.pop(); show(); } });
  show();
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  sayQueue(t('diary.title'));
}
