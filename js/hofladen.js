// Hofladen am Bauernhof: frische Sachen vom Hof kaufen (kommen in den Vorrat zum Kochen im Café).
// Sachen antippen, dann bezahlen: die Münzen werden mitgezählt. Reicht das Geld nicht, schenkt die
// Bäuerin den Rest. Nichts kann schiefgehen.
import { sfx, say, sayQueue } from './audio.js';
import { t, wordEl } from './i18n.js';
import { wallet, spend } from './haushalt.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export const FARM_WARES = [
  { id: 'egg', icon: '🥚', price: 1 }, { id: 'milk', icon: '🥛', price: 1 }, { id: 'apple', icon: '🍎', price: 1 },
  { id: 'carrot', icon: '🥕', price: 1 }, { id: 'potato', icon: '🥔', price: 1 }, { id: 'onion', icon: '🧅', price: 1 },
  { id: 'salad', icon: '🥬', price: 1 }, { id: 'honey', icon: '🍯', price: 2 },
];
const MAX = 5;

export function openFarmShop(app, onBought) {
  const p = app.profile, ui = app.ui;
  const box = h('div', 'panel hof-panel');
  const head = h('div', 'hof-title', '🧺 '); head.appendChild(wordEl('hof.title')); box.appendChild(head);
  const grid = h('div', 'hof-wares');
  const bag = [];
  const bagRow = h('div', 'hof-bag', '<span>🧺</span>');
  const pay = h('button', 'big-btn play hof-pay');
  const refresh = () => {
    const sum = bag.reduce((a, w) => a + w.price, 0);
    pay.innerHTML = `💰 ${sum} ★`;
    pay.style.visibility = bag.length ? '' : 'hidden';
  };
  for (const w of FARM_WARES) {
    const b = h('button', 'hof-ware', `<span class="hof-pic">${w.icon}</span>`);
    b.appendChild(wordEl('mw.' + w.id, { cls: 'small' }));
    b.appendChild(h('span', 'hof-price', '★'.repeat(w.price)));
    onTap(b, () => {
      if (bag.length >= MAX) { sfx.boing(); return; }
      sfx.pop(); say(t('mw.' + w.id));
      bag.push(w); bagRow.appendChild(h('span', 'hof-in', w.icon));
      refresh();
    });
    grid.appendChild(b);
  }
  onTap(pay, () => {
    if (!bag.length) return;
    const sum = bag.reduce((a, w) => a + w.price, 0);
    const paid = Math.min(sum, wallet(p));
    // Münzen mitzählen (Lernen: bleibt gesprochen)
    for (let i = 1; i <= paid; i++) sayQueue(String(i));
    spend(app, paid);
    p.pantry = p.pantry || {};
    bag.forEach(w => { p.pantry[w.id] = Math.min(9, (p.pantry[w.id] || 0) + 1); });
    app.saveProfile();
    sfx.chime(); ui.confetti(pay, bag.map(w => w.icon));
    sayQueue(t(paid < sum ? 'hof.gift' : 'hof.thanks'));
    bag.length = 0; bagRow.innerHTML = '<span>🧺</span>'; refresh();
    onBought?.();
  });
  box.appendChild(grid);
  const foot = h('div', 'hof-foot'); foot.append(bagRow, pay); box.appendChild(foot);
  const hint = h('div', 'hof-hint'); hint.appendChild(wordEl('hof.hint', { cls: 'tiny' })); box.appendChild(hint);
  refresh();
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  say(t('hof.hello'));
}
