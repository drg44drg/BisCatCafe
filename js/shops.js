// Die beiden Läden an der Straße: Lebensmittelladen (Einkaufszettel)
// und Katzenladen (Leckerlis, Halsbänder, Möbel fürs Café).
// Alles ohne Stress: Falsches hüpft zurück, und wenn das Geld im
// Lebensmittelladen nicht reicht, schenkt die Verkäuferin den Rest.
import { GROCERY, CATSHOP, COLLAR_COLORS, CAT_NAMES } from './data.js';
import { t, wordEl, coinsText, fill, has } from './i18n.js';
import { sfx, say, sayQueue } from './audio.js';
import { pick, answerChoices } from './toy.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const G = (id) => GROCERY.find(g => g.id === id);

// Der Einkaufszettel als kleines Blatt (auch im HUD)
export function listNote(list, { dots = false } = {}) {
  const note = h('div', 'order-note shop-note');
  note.appendChild(h('div', 'note-title', '📝'));
  const rows = {};
  list.forEach(o => {
    const r = h('div', 'note-row');
    r.innerHTML = `<span class="qty">${o.qty}×</span><span class="emoji">${G(o.id).icon}</span>`;
    r.appendChild(wordEl('gro.' + o.id, { cls: 'small' }));
    if (dots) { const d = h('span', 'dots', Array.from({ length: o.qty }, () => '<i></i>').join('')); r.appendChild(d); rows[o.id] = d; }
    note.appendChild(r);
  });
  return { note, rows };
}

export function listSentence(list) {
  const parts = list.map(o => fill('shop.itemTpl', { times: has('times.' + o.qty) ? t('times.' + o.qty) : t('num.' + o.qty), n: t('num.' + o.qty), item: t('gro.' + o.id) }));
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' ' + t('cafe.and') + ' ' + parts[parts.length - 1] : parts[0];
}

// ---------- Lebensmittelladen ----------
export function openGrocery(ui, app, onDone) {
  const p = app.profile;
  const list = p.shopping;
  const box = h('div', 'panel shop grocery');
  const keeper = h('div', 'keeper', '<span class="keeper-face">👩🏽‍🦱</span>');
  const keeperSay = h('div', 'keeper-say');
  keeper.appendChild(keeperSay);
  const talk = (key, extra = '') => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); sayQueue(t(key) + extra); };

  const left = h('div', 'shop-left');
  left.appendChild(keeper);
  let rows = {};
  if (list) { const n = listNote(list, { dots: true }); rows = n.rows; left.appendChild(n.note); }
  const shelf = h('div', 'shelf');
  GROCERY.forEach(it => {
    const c = h('button', 'shelf-item');
    c.innerHTML = `<span class="emoji">${it.icon}</span>`;
    c.appendChild(wordEl('gro.' + it.id, { cls: 'tiny' }));
    c.dataset.id = it.id;
    shelf.appendChild(c);
  });
  const right = h('div', 'basket-wrap');
  const basket = h('div', 'basket');
  right.appendChild(h('div', 'basket-ico', '🧺'));
  right.appendChild(basket);
  const pay = h('button', 'big-btn go-btn hidden', '💰 ');
  pay.appendChild(wordEl('shop.checkout', { cls: 'small' }));
  right.appendChild(pay);
  box.append(left, shelf, right);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'full');

  const got = {};
  const complete = () => list && list.every(o => (got[o.id] || 0) >= o.qty);
  if (!list) talk('shop.hello');
  else setTimeout(() => talk('shop.hello', ' ' + t('shop.need') + ' ' + listSentence(list) + '.'), 200);

  onTap(shelf, (e) => {
    const c = e.target.closest('.shelf-item'); if (!c) return;
    const id = c.dataset.id;
    const need = list?.find(o => o.id === id);
    say(t('gro.' + id));
    if (!list) return;
    if (need && (got[id] || 0) < need.qty) {
      got[id] = (got[id] || 0) + 1;
      sfx.pop();
      const it = h('div', 'tray-item pop', `<span class="emoji">${G(id).icon}</span>`);
      basket.appendChild(it);
      rows[id].children[got[id] - 1].classList.add('on');
      c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
      if (complete()) setTimeout(() => { sfx.chime(); pay.classList.remove('hidden'); box.classList.add('done'); }, 300);
    } else {
      sfx.boing();
      c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope');
    }
  });

  onTap(pay, () => { sfx.pop(); checkout(); });

  function checkout() {
    const total = list.reduce((a, o) => a + o.qty, 0);
    const own = Math.min(p.coins, total);
    box.innerHTML = '';
    box.className = 'panel shop checkout';
    box.appendChild(keeper);
    const counter = h('div', 'counter-row');
    const slots = [];
    for (let i = 0; i < total; i++) { const s = h('div', 'coin-slot'); counter.appendChild(s); slots.push(s); }
    const purse = h('div', 'coin-row');
    box.append(counter);
    if (p.level === 'big' && list.length > 1) {
      const sum = h('div', 'sum', list.map(o => o.qty).join(' + ') + ' = <b>?</b>');
      const choices = h('div', 'choices');
      answerChoices(total).forEach(v => {
        const b = h('button', 'choice', String(v));
        onTap(b, () => {
          if (v !== total) { sfx.boing(); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); return; }
          if (choices.dataset.done) return;
          choices.dataset.done = '1';
          choices.querySelectorAll('button').forEach(x => { x.disabled = true; });
          sfx.chime(); b.classList.add('right');
          sum.innerHTML = list.map(o => o.qty).join(' + ') + ` = <b>${total}</b>`;
          setTimeout(() => { sum.remove(); choices.remove(); coinsStep(); }, 900);
        });
        choices.appendChild(b);
      });
      box.append(sum, choices);
      talk('shop.howmuch');
    } else {
      coinsStep();
    }

    function coinsStep() {
      talk('shop.costs', ` ${coinsText(total)}.`);
      box.appendChild(purse);
      let paid = 0;
      if (own === 0) { setTimeout(gift, 1500); return; }
      for (let i = 0; i < own; i++) {
        const c = h('button', 'coin', '★');
        onTap(c, () => {
          if (c.classList.contains('got')) return;
          c.classList.add('got');
          slots[paid].classList.add('on'); slots[paid].textContent = '★';
          paid++;
          sfx.coin(paid); sayQueue(t('num.' + paid));
          if (paid === own) setTimeout(paid < total ? gift : finish, 600);
        });
        purse.appendChild(c);
      }
    }
    function gift() {
      talk('shop.gift');
      for (let i = own; i < total; i++) setTimeout(() => { slots[i].classList.add('on', 'gift'); slots[i].textContent = '💖'; sfx.coin(i); }, 300 + (i - own) * 250);
      setTimeout(finish, 2400 + (total - own) * 250);
    }
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      p.coins -= own;
      ui.setCoins(p.coins);
      p.shopping = null;
      // Der Vorrat ist erst voll, wenn der Korb in der Café-Küche ausgepackt ist.
      p.basket = 1 + Math.floor(Math.random() * 3);
      app.saveProfile();
      app.party?.leader.setBasket(true);
      ui.shoppingHud(null);
      talk('shop.thanks');
      sayQueue(t('shop.basket'));
      ui.confetti(keeper, ['🛍️', '⭐', '💖']);
      setTimeout(() => { ui.closeModal(); onDone && onDone(); }, 1800);
    }
  }
}

// ---------- Katzenladen ----------
export function openCatShop(ui, app) {
  const p = app.profile;
  p.owned = p.owned || {}; p.collars = p.collars || {};
  const box = h('div', 'panel shop catshop');
  const keeper = h('div', 'keeper', '<span class="keeper-face">🧔🏻</span>');
  const keeperSay = h('div', 'keeper-say');
  keeper.appendChild(keeperSay);
  const talk = (key, extra = '') => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); say(t(key) + extra); };
  const wallet = h('div', 'wallet');
  const head = h('div', 'catshop-head');
  head.append(keeper, wallet);
  const grid = h('div', 'catshop-grid');
  box.append(head, grid);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'full');
  talk('cs.hello');

  const render = () => {
    wallet.innerHTML = `<span class="coin-ico">★</span> ${p.coins}` + (p.treats ? ` &nbsp; 🐟 ${p.treats}` : '');
    grid.innerHTML = '';
    for (const it of CATSHOP) {
      const owned = (it.id === 'bed' || it.id === 'cave' || it.id === 'tree') && p.owned[it.id];
      const card = h('div', 'cs-item' + (owned ? ' owned' : '') + (p.coins < it.price && !owned ? ' poor' : ''));
      card.innerHTML = `<span class="cs-icon emoji">${it.icon}</span>`;
      card.appendChild(wordEl('cs.' + it.id, { cls: 'small' }));
      const btn = h('button', 'cs-buy', owned ? '✔' : `${'★'.repeat(it.price)}`);
      card.appendChild(btn);
      onTap(btn, () => buy(it, card));
      onTap(card, (e) => { if (!e.target.closest('.word') && !e.target.closest('button')) say(t('cs.' + it.id)); });
      grid.appendChild(card);
    }
  };
  const pay = (it, card) => {
    p.coins -= it.price; ui.setCoins(p.coins); app.saveProfile();
    sfx.chime(); ui.confetti(card, [it.icon, '⭐', '💖']);
  };
  const buy = (it, card) => {
    const owned = (it.id === 'bed' || it.id === 'cave' || it.id === 'tree') && p.owned[it.id];
    if (owned) { sfx.pop(); talk('cs.have'); return; }
    if (p.coins < it.price) {
      sfx.boing();
      const miss = it.price - p.coins;
      talk('cs.more', ` ${coinsText(miss)}`);
      return;
    }
    if (it.id === 'collar') return chooseCollar(it, card);
    pay(it, card);
    if (it.id === 'treats') { p.treats = (p.treats || 0) + 3; talk('cs.treatsDone'); }
    else { p.owned[it.id] = true; talk('cs.cafeDone'); app.scenes.cafe?.applyDecor?.(); }
    app.saveProfile();
    render();
  };
  // Halsband: Farbe und Katze aussuchen
  const chooseCollar = (it, card) => {
    let color = COLLAR_COLORS[0];
    const pane = h('div', 'collar-pick');
    const cols = h('div', 'collar-cols');
    COLLAR_COLORS.forEach((c, i) => {
      const b = h('button', 'collar-col' + (i === 0 ? ' on' : ''));
      b.style.background = c;
      onTap(b, () => { color = c; sfx.pop(); cols.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
      cols.appendChild(b);
    });
    const ttl = h('div', 'set-title'); ttl.appendChild(wordEl('cs.who', { cls: 'small' }));
    const cats = h('div', 'collar-cats');
    const known = CAT_NAMES.filter(n => n === 'Biscat' || n === 'Eva' || (p.stickers || []).includes(n));
    known.forEach(n => {
      const b = h('button', 'cat-card small');
      b.innerHTML = `<img src="${app.catPortrait(n)}" alt="">`;
      b.appendChild(wordEl(n, { isKey: false, cls: 'tiny' }));
      onTap(b, () => {
        pay(it, card);
        p.collars[n] = color; app.saveProfile();
        app.scenes.cafe?.applyCollars?.();
        pane.remove(); render();
        talk('cs.collarDone', ' ' + n);
      });
      cats.appendChild(b);
    });
    const back = h('button', 'close-btn', '✕');
    onTap(back, () => { sfx.tap(); pane.remove(); });
    pane.append(cols, ttl, cats, back);
    box.appendChild(pane);
    talk('cs.who');
  };
  render();
}
