// Die beiden Läden an der Straße: Lebensmittelladen (Einkaufszettel)
// und Katzenladen (Leckerlis, Halsbänder, Möbel fürs Café).
// Alles ohne Stress: Falsches hüpft zurück, und wenn das Geld im
// Lebensmittelladen nicht reicht, schenkt die Verkäuferin den Rest.
import { GROCERY, CATSHOP, COLLAR_COLORS, CAT_NAMES } from './data.js';
import { t, wordEl, coinsText, fill, has } from './i18n.js';
import { sfx, say, sayQueue, chatQ } from './audio.js';
import { pick, answerChoices } from './toy.js';
import { wallet, houseCash, spend } from './haushalt.js';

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

// ---------- Kasse im Lebensmittelladen ----------
// Die Ware liegt schon im Wagen. Große Stufe: erst zusammenzählen.
// Dann die eigenen Münzen antippen, bis es reicht. Fehlt etwas, schenkt die Kassiererin den Rest.
export function openCheckout(ui, app, list, onDone) {
  const p = app.profile;
  const box = h('div', 'panel shop checkout');
  const keeper = h('div', 'keeper', '<span class="keeper-face">👩🏽‍🦱</span>');
  const keeperSay = h('div', 'keeper-say');
  keeper.appendChild(keeperSay);
  const talk = (key, extra = '', quiet = false) => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); (quiet ? chatQ : sayQueue)(t(key) + extra); };
  const total = list.reduce((a, o) => a + o.qty, 0);
  const own = wallet(p);
  box.appendChild(keeper);
  // die Ware auf dem Band
  const belt = h('div', 'belt');
  list.forEach(o => { for (let i = 0; i < o.qty; i++) belt.appendChild(h('span', 'emoji', G(o.id).icon)); });
  box.appendChild(belt);
  const counter = h('div', 'counter-row');
  const slots = [];
  for (let i = 0; i < total; i++) { const s = h('div', 'coin-slot'); counter.appendChild(s); slots.push(s); }
  const purse = h('div', 'coin-row purse');
  ui.openModal(box, 'center');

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
        sayQueue(`${list.map(o => t('num.' + o.qty)).join(' ' + t('pay.plus') + ' ')} ${t('pay.is')} ${t('num.' + total)}!`);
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
    box.append(counter, purse);
    talk('shop.costs', ` ${coinsText(total)}. ${own > 0 ? t('mk.pick') : ''}`);
    let paid = 0;
    if (own === 0) { setTimeout(gift, 2500); return; }
    // alle eigenen Münzen liegen im Portemonnaie; das Kind tippt so viele an, wie es braucht
    for (let i = 0; i < Math.min(own, 20); i++) {
      const c = h('button', i < houseCash(p) ? 'coin house' : 'coin', '★');
      onTap(c, () => {
        if (c.classList.contains('got') || finished) return;
        if (paid >= total) { sfx.boing(); talk('mk.coinsok', '', true); return; }
        c.classList.add('got');
        slots[paid].classList.add('on'); slots[paid].textContent = '★';
        paid++;
        sfx.coin(paid); sayQueue(t('num.' + paid));
        if (paid === total) setTimeout(finish, 600);
        else if (paid === own) setTimeout(gift, 600);
      });
      purse.appendChild(c);
    }
    function gift() {
      talk('shop.gift');
      for (let i = paid; i < total; i++) setTimeout(() => { slots[i].classList.add('on', 'gift'); slots[i].textContent = '💖'; sfx.coin(i); }, 300 + (i - paid) * 250);
      setTimeout(finish, 2400 + (total - paid) * 250);
    }
    function finish() {
      if (finished) return;
      finished = true;
      spend(app, Math.min(paid, total));
      p.shopping = null;
      // Der Vorrat ist erst voll, wenn der Korb in der Café-Küche ausgepackt ist.
      p.basket = 1 + Math.floor(Math.random() * 3);
      app.saveProfile();
      ui.shoppingHud(null);
      talk('shop.thanks', '', true);
      ui.confetti(keeper, ['🛍️', '⭐', '💖']);
      setTimeout(() => { ui.closeModal(); onDone && onDone(); }, 2000);
    }
  }
  let finished = false;
}

// ---------- Katzenladen: eine Sache kaufen ----------
// Kleines Fenster für ein Produkt: ansehen, kaufen, und am Ende ein großer Fertig-Knopf.
export function openCatItem(ui, app, it, onDone) {
  const p = app.profile;
  p.owned = p.owned || {}; p.collars = p.collars || {};
  const box = h('div', 'panel shop cs-one');
  const keeper = h('div', 'keeper', '<span class="keeper-face">🧔🏻</span>');
  const keeperSay = h('div', 'keeper-say');
  keeper.appendChild(keeperSay);
  const talk = (key, extra = '', quiet = false) => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); (quiet ? chatQ : sayQueue)(t(key) + extra); };
  const card = h('div', 'cs-item big');
  card.innerHTML = `<span class="cs-icon emoji">${it.icon}</span>`;
  card.appendChild(wordEl('cs.' + it.id));
  card.appendChild(h('div', 'cs-price', '★'.repeat(it.price)));
  const wallet = h('div', 'wallet', `<span class="coin-ico">★</span> ${p.coins}`);
  const actions = h('div', 'cs-actions');
  box.append(keeper, card, wallet, actions);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  say(t('cs.' + it.id));

  const isThing = it.id === 'bed' || it.id === 'cave' || it.id === 'tree';
  const finishBtn = () => {
    actions.innerHTML = '';
    const ok = h('button', 'big-btn play', '✔ ');
    ok.appendChild(wordEl('cs.done', { cls: 'small' }));
    onTap(ok, () => { sfx.pop(); ui.closeModal(); onDone && onDone(); });
    actions.appendChild(ok);
  };
  const pay = () => {
    p.coins -= it.price; ui.setCoins(p.coins); app.saveProfile();
    wallet.innerHTML = `<span class="coin-ico">★</span> ${p.coins}`;
    sfx.chime(); ui.confetti(card, [it.icon, '⭐', '💖']);
  };
  if (isThing && p.owned[it.id]) { talk('cs.have'); finishBtn(); return; }
  if (p.coins < it.price) { talk('cs.more', ` ${coinsText(it.price - p.coins)}`); finishBtn(); return; }
  const buy = h('button', 'big-btn', '🛍️ ');
  buy.appendChild(wordEl('cs.buy', { cls: 'small' }));
  actions.appendChild(buy);
  onTap(buy, () => {
    sfx.pop();
    if (it.id === 'collar') return chooseCollar();
    pay();
    if (it.id === 'treats') { p.treats = (p.treats || 0) + 3; talk('cs.treatsDone', '', true); }
    else { p.owned[it.id] = true; talk('cs.cafeDone', '', true); app.scenes.cafe?.applyDecor?.(); }
    app.saveProfile();
    finishBtn();
  });
  // Halsband: Farbe und Katze aussuchen
  const chooseCollar = () => {
    actions.innerHTML = '';
    let color = COLLAR_COLORS[0];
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
        pay();
        p.collars[n] = color; app.saveProfile();
        app.scenes.cafe?.applyCollars?.();
        talk('cs.collarDone', ' ' + n, true);
        finishBtn();
      });
      cats.appendChild(b);
    });
    actions.append(cols, ttl, cats);
    talk('cs.who');
  };
}
