// Kochen im Café: mit der Ernte vom Bauernhof und den Einkäufen vom Markt (profile.pantry) ein Tagesgericht
// kochen. Zutaten in den Topf tippen (mitzählen), umrühren, fertig. Das Tagesgericht bekommen die nächsten
// drei Gäste dazu, jeder gibt eine Münze extra. Fehlt etwas, steht dran, wo es das gibt. Nichts geht verloren.
import { sfx, say, sayQueue } from './audio.js';
import { t, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Zutaten: Bild, wo es sie gibt, und welche Vorrats-Einträge zählen
export const INGREDIENTS = {
  egg: { icon: '🥚', from: '🚜' }, milk: { icon: '🥛', from: '🚜' }, apple: { icon: '🍎', from: '🚜' },
  potato: { icon: '🥔', from: '🚜' }, carrot: { icon: '🥕', from: '🚜' }, onion: { icon: '🧅', from: '🚜' },
  salad: { icon: '🥬', from: '🚜' }, honey: { icon: '🍯', from: '🚜' }, tomato: { icon: '🍅', from: '🧺' },
  bread: { icon: '🍞', from: '🥨', any: ['bread', 'bread_gf', 'gfbread', 'roll', 'roll_gf'] },
};
export const RECIPES = [
  { id: 'pancake', icon: '🥞', need: { egg: 2, milk: 1 } },
  { id: 'soup', icon: '🍲', need: { potato: 2, carrot: 1, onion: 1 } },
  { id: 'applecake', icon: '🥧', need: { apple: 2, egg: 1, milk: 1 } },
  { id: 'honeybread', icon: '🍯', need: { honey: 1, bread: 1 } },
  { id: 'salad', icon: '🥗', need: { salad: 1, carrot: 1, tomato: 1 } },
];
export const SPECIAL_PORTIONS = 3;

function keys(id) { return INGREDIENTS[id].any || [id]; }
export function have(p, id) { return keys(id).reduce((s, k) => s + (p.pantry?.[k] || 0), 0); }
export function canCook(p, r) { return Object.entries(r.need).every(([id, n]) => have(p, id) >= n); }
function take(p, id, n) {
  for (const k of keys(id)) { while (n > 0 && (p.pantry[k] || 0) > 0) { p.pantry[k]--; n--; } if (!p.pantry[k]) delete p.pantry[k]; }
}

export function openCook(app, onCooked) {
  const p = app.profile, ui = app.ui;
  p.pantry = p.pantry || {};
  const box = h('div', 'panel cook-panel');
  const title = h('div', 'cook-title', '🍲 '); title.appendChild(wordEl('cook.title')); box.appendChild(title);
  if (p.special?.n > 0) {
    const r = RECIPES.find(x => x.id === p.special.id);
    const now = h('div', 'cook-now', r.icon + ' '); now.appendChild(wordEl('cook.now', { cls: 'small' })); now.appendChild(h('span', 'cook-n', ' × ' + p.special.n));
    box.appendChild(now);
  }
  const list = h('div', 'cook-list');
  for (const r of RECIPES) {
    const ok = canCook(p, r);
    const card = h('button', 'cook-card' + (ok ? '' : ' missing'));
    card.appendChild(h('div', 'cook-dish', r.icon));
    card.appendChild(wordEl('cook.r.' + r.id, { cls: 'small' }));
    const ing = h('div', 'cook-ing');
    for (const [id, n] of Object.entries(r.need)) {
      const got = have(p, id) >= n;
      const it = h('span', 'cook-i' + (got ? ' got' : ''), INGREDIENTS[id].icon.repeat(n) + (got ? '' : '<small>' + INGREDIENTS[id].from + '</small>'));
      ing.appendChild(it);
    }
    card.appendChild(ing);
    onTap(card, () => {
      if (!canCook(p, r)) {
        sfx.boing(); card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop');
        say(t('cook.missing'));
        return;
      }
      sfx.pop(); cookGame(app, r, onCooked);
    });
    list.appendChild(card);
  }
  box.appendChild(list);
  if (!RECIPES.some(r => canCook(p, r))) { const hint = h('div', 'cook-hint'); hint.appendChild(wordEl('cook.hint', { cls: 'small' })); box.appendChild(hint); }
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  say(t('cook.title'));
}

// Topf: Zutaten hineintippen, dann fünfmal umrühren
function cookGame(app, r, onCooked) {
  const p = app.profile, ui = app.ui;
  const box = h('div', 'panel cook-panel');
  const title = h('div', 'cook-title', r.icon + ' '); title.appendChild(wordEl('cook.r.' + r.id)); box.appendChild(title);
  const task = h('div', 'cook-task'); task.appendChild(wordEl('cook.put', { cls: 'small' })); box.appendChild(task);
  const pot = h('div', 'cook-pot', '🍲');
  const row = h('div', 'cook-row');
  const items = [];
  for (const [id, n] of Object.entries(r.need)) for (let i = 0; i < n; i++) items.push(id);
  let put = 0, stirs = 0;
  const stir = h('button', 'big-btn cook-stir hidden', '🥄 '); stir.appendChild(wordEl('cook.stir', { cls: 'small' }));
  items.forEach((id) => {
    const b = h('button', 'cook-item', INGREDIENTS[id].icon);
    onTap(b, () => {
      if (b.classList.contains('in')) return;
      b.classList.add('in'); sfx.pop(); put++;
      sayQueue(String(put));
      pot.classList.remove('hop'); void pot.offsetWidth; pot.classList.add('hop');
      if (put === items.length) {
        task.innerHTML = ''; task.appendChild(wordEl('cook.stirq', { cls: 'small' }));
        stir.classList.remove('hidden');
      }
    });
    row.appendChild(b);
  });
  onTap(stir, () => {
    if (stirs >= 5) return;
    stirs++; sfx.tap?.();
    pot.style.transform = `rotate(${stirs % 2 ? 12 : -12}deg)`;
    if (stirs < 5) return;
    // fertig: Zutaten aus dem Vorrat nehmen, Tagesgericht setzen
    for (const [id, n] of Object.entries(r.need)) take(p, id, n);
    p.special = { id: r.id, n: SPECIAL_PORTIONS };
    p.cooked = (p.cooked || 0) + 1;
    app.saveProfile();
    pot.textContent = r.icon; pot.style.transform = ''; pot.classList.add('done');
    row.remove(); stir.remove();
    task.innerHTML = ''; task.appendChild(wordEl('cook.done', { cls: 'small' }));
    sfx.chime(); ui.confetti(pot, ['⭐', '✨', r.icon]);
    sayQueue(t('cook.done'));
    onCooked?.(r);
  });
  box.append(pot, row, stir, ui.closeBtn());
  ui.openModal(box, 'center');
  sayQueue(t('cook.put'));
}
