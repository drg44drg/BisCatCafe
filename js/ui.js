// Alles, was über dem 3D-Bild liegt: Menüs, Sprechblasen, Küche, Kasse.
import { coatName } from './katzenkinder.js';
import * as THREE from './vendor/three.module.min.js';
import { raw, rawFill, t, wordEl, syllableHTML, plain, coinsText, LANGS, getLang } from './i18n.js';
import { sfx, say, sayQueue, sayLines, stopSpeech, chat, chatQ, chatty, setChatty } from './audio.js';
import { planButton } from './tagesplan.js';
import { openParents } from './stadtplan.js';
import { openDiary } from './tagebuch.js';
import { MENU, PRICE, FIGURES, PALETTE, DEFAULT_COLORS, CAT_NAMES, CAT_INFO, APP_VERSION, DOG_NAMES, petPool, WEAR, HEADS } from './data.js';
import { iconHTML, pick, answerChoices } from './toy.js';
import { NEED_ICON, NEEDS } from './cats.js';
import { listNote, listSentence } from './shops.js';

// Spielstufen: Kindergartenkind (bisher "Leicht") und Schulkind (bisher "Für Große")
const LEVELS = [['easy', 'menu.easy', '🐥'], ['big', 'menu.big', '🦁']];

const $ = (sel, root = document) => root.querySelector(sel);
function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) {
  el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
}

// ---------- Beschriftungen, die an 3D-Objekten hängen ----------
// Bilder, die beim Ziehen am Finger hängen, nie liegen lassen
export function clearGhosts() { document.querySelectorAll('body > .ghost').forEach(g => g.remove()); }

export class Labels {
  constructor(root) { this.root = root; this.items = new Set(); this.v = new THREE.Vector3(); }
  add(el, target, offsetY = 0) {
    el.classList.add('label3d');
    this.root.appendChild(el);
    const item = { el, target, offsetY, remove: () => { el.remove(); this.items.delete(item); } };
    this.items.add(item);
    return item;
  }
  update(camera, w, hgt) {
    for (const it of this.items) {
      if (it.target.isVector3) this.v.copy(it.target); else it.target.getWorldPosition(this.v);
      this.v.y += it.offsetY;
      this.v.project(camera);
      const vis = this.v.z < 1;
      let x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * hgt;
      const half = (it.el.offsetWidth || 0) / 2 + 6;
      const onScreen = x > -half && x < w + half;
      if (half < w / 2) x = Math.max(half, Math.min(w - half, x));
      y = Math.max((it.el.offsetHeight || 0) + (hgt < 520 ? 50 : 70), y);
      it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      it.el.style.visibility = vis && onScreen ? '' : 'hidden';
    }
  }
  clear() { for (const it of [...this.items]) it.remove(); }
}

export class UI {
  constructor(app) {
    this.app = app;
    this.layer = $('#overlay');
    this.modal = $('#modal');
    // Jedes Wort wird beim Antippen vorgelesen
    document.addEventListener('click', (e) => {
      const w = e.target.closest('.word');
      if (w && w.dataset.say) { say(w.dataset.say, { lang: w.dataset.lang }); w.classList.remove('spoken'); void w.offsetWidth; w.classList.add('spoken'); }
    }, true);
  }

  // ---------- Schilder & Blasen ----------
  // Schilder über Orten/Stationen: nur ein runder Bild-Knopf. Beim Antippen klappt der Name
  // kurz auf und wird vorgelesen, und es passiert sofort, was der Knopf tut (ein Tipp genügt).
  // So verdecken die Schilder das Spiel nicht (Wunsch von Lukas 6.12.).
  signLabel(icon, key, fn) {
    const el = h('div', 'sign-label compact');
    el.innerHTML = `<span class="sign-icon">${icon}</span>`;
    const name = h('span', 'sign-name'); name.appendChild(wordEl(key)); el.appendChild(name);
    let timer = 0;
    onTap(el, () => {
      sfx.tap();
      if (el.classList.contains('compact')) {
        el.classList.add('open'); clearTimeout(timer);
        timer = setTimeout(() => el.classList.remove('open'), 2600);
        say(t(key));
      }
      fn && fn();
    });
    return el;
  }

  bubble(obj, icon, key, dur = 2) {
    const el = h('div', 'speech');
    el.innerHTML = `<span class="sp-icon">${icon}</span>`;
    el.appendChild(wordEl(key));
    const item = this.app.labels.add(el, obj, obj.userData?.isCat ? 1.2 : 2.7);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => item.remove(), 300); }, dur * 1000);
    return item;
  }

  tapMarker(point) {
    const el = h('div', 'tap-marker');
    const item = this.app.labels.add(el, point.clone(), 0);
    setTimeout(() => item.remove(), 600);
  }

  orderBubble(order, fn) {
    const el = h('div', 'thought');
    const inner = h('div', 'thought-inner');
    order.forEach(o => {
      const item = MENU.find(m => m.id === o.id);
      const row = h('div', 'order-row');
      row.innerHTML = (o.qty > 1 ? `<span class="qty">${o.qty}×</span>` : '') + iconHTML(item.icon);
      row.appendChild(wordEl('item.' + o.id, { cls: 'small' }));
      inner.appendChild(row);
    });
    el.appendChild(inner);
    el.appendChild(h('div', 'thought-dots', '<i></i><i></i>'));
    onTap(el, (e) => { if (!e.target.closest('.word')) fn && fn(); });
    return el;
  }

  // ---------- Katzen ----------
  catTag(cat, fn) {
    const el = h('div', 'cat-tag');
    const name = h('div', 'cat-name'); name.appendChild(wordEl(cat.name, { isKey: false }));
    const hearts = h('div', 'cat-hearts');
    const wish = h('div', 'cat-wish');
    el.append(wish, name, hearts);
    onTap(el, (e) => { if (!e.target.closest('.word')) fn(); });
    const tag = { el, hearts, wish };
    cat.tagParts = tag;
    this.refreshCatTag(cat);
    return tag;
  }
  refreshCatTag(cat) {
    const p = cat.tagParts; if (!p) return;
    const lvl = cat.happiness();
    const hs = '💖'.repeat(lvl) + '🤍'.repeat(3 - lvl);
    if (p.hearts.dataset.v !== hs) { p.hearts.textContent = hs; p.hearts.dataset.v = hs; }
    const w = cat.wish();
    const wv = w && !cat.busy && !cat.held ? w : '';
    if (p.wish.dataset.v !== wv) {
      p.wish.dataset.v = wv;
      p.wish.innerHTML = wv ? `<span class="wish-bubble">${NEED_ICON[wv]}</span>` : '';
    }
  }
  flashCatTag(cat) {
    const el = cat.tagParts?.el; if (!el) return;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  catMenu(cat, onPick) {
    const acts = [
      { id: 'food', icon: '🥫', key: 'cat.food' },
      { id: 'water', icon: '💧', key: 'cat.water' },
      { id: 'ball', icon: '⚽', key: 'cat.ball' },
      { id: 'rod', icon: '🐭', key: 'cat.rod' },
      { id: 'cuddle', icon: '🤗', key: 'cat.cuddle' },
    ];
    const tr = this.app.profile?.treats || 0;
    if (tr > 0) acts.push({ id: 'treat', icon: '🐟', key: 'cat.treat', badge: tr });
    acts.push(cat.leashed ? { id: 'walk', icon: '🏠', key: 'cat.unwalk' } : { id: 'walk', icon: '🐾', key: 'cat.walk' });
    const box = h('div', 'panel cat-menu');
    const head = h('div', 'cat-menu-head');
    head.appendChild(wordEl(cat.name, { isKey: false, cls: 'big' }));
    const lvl = cat.happiness();
    head.appendChild(h('span', 'cat-menu-hearts', '💖'.repeat(lvl) + '🤍'.repeat(3 - lvl)));
    head.appendChild(wordEl('cat.happy' + lvl, { cls: 'small' }));
    box.appendChild(head);
    const row = h('div', 'cat-actions');
    const wish = cat.wish();
    for (const a of acts) {
      const b = h('button', 'act-btn');
      const wished = wish && (a.id === wish || (wish === 'play' && (a.id === 'ball' || a.id === 'rod')));
      if (wished) b.classList.add('wished');
      b.innerHTML = `<span class="act-icon">${a.icon}</span>` + (a.badge ? `<span class="act-badge">${a.badge}</span>` : '');
      b.appendChild(wordEl(a.key, { cls: 'small' }));
      onTap(b, () => { sfx.pop(); say(t(a.key)); this.closeModal(); onPick(a.id); });
      row.appendChild(b);
    }
    box.appendChild(row);
    box.appendChild(this.closeBtn());
    this.openModal(box, 'bottom');
  }

  // ---------- Küche: Drag-and-drop aufs Tablett ----------
  openKitchen(order, onDone) {
    const need = {}; order.forEach(o => { need[o.id] = o.qty; });
    const placed = {}; const trayList = [];
    const box = h('div', 'panel kitchen');
    // Bestellzettel
    const note = h('div', 'order-note');
    note.appendChild(h('div', 'note-title', '📝'));
    const noteRows = {};
    order.forEach(o => {
      const item = MENU.find(m => m.id === o.id);
      const r = h('div', 'note-row');
      r.innerHTML = (o.qty > 1 ? `<span class="qty">${o.qty}×</span>` : '') + iconHTML(item.icon);
      r.appendChild(wordEl('item.' + o.id, { cls: 'small' }));
      const dots = h('span', 'dots', Array.from({ length: o.qty }, () => '<i></i>').join(''));
      r.appendChild(dots);
      noteRows[o.id] = dots;
      note.appendChild(r);
    });
    // Speisekarte
    const card = h('div', 'menu-card');
    MENU.forEach(item => {
      const c = h('div', 'menu-item');
      c.dataset.id = item.id;
      c.innerHTML = `<div class="mi-icon">${iconHTML(item.icon)}</div>`;
      c.appendChild(wordEl('item.' + item.id, { cls: 'tiny' }));
      card.appendChild(c);
    });
    // Tablett
    const trayWrap = h('div', 'tray-wrap');
    const tray = h('div', 'tray');
    trayWrap.appendChild(tray);
    const trayLabel = h('div', 'tray-label'); trayLabel.appendChild(wordEl('cafe.tray', { cls: 'small' })); trayWrap.appendChild(trayLabel);
    const go = h('button', 'big-btn go-btn hidden');
    go.innerHTML = '🛎️ '; go.appendChild(wordEl('cafe.bring', { cls: 'small' }));
    trayWrap.appendChild(go);

    box.append(note, card, trayWrap);
    this.openModal(box, 'full');

    const complete = () => order.every(o => (placed[o.id] || 0) >= o.qty);

    // Ziehen
    let drag = null;
    card.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.menu-item'); if (!c) return;
      e.preventDefault();
      if (drag) return;   // zweiter Finger während des Ziehens: nicht noch ein Bild erzeugen (sonst bleibt eins hängen)
      const r = c.getBoundingClientRect();
      const ghost = c.cloneNode(true); ghost.classList.add('ghost');
      ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      document.body.appendChild(ghost);
      drag = { id: c.dataset.id, ghost, ox: e.clientX - r.left, oy: e.clientY - r.top, home: r, sx: e.clientX, sy: e.clientY, moved: false, src: c, pid: e.pointerId };
      moveGhost(e);
      c.classList.add('lifted');
      card.setPointerCapture?.(e.pointerId);
    });
    const moveGhost = (e) => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return;
      drag.ghost.style.transform = `translate(${e.clientX - drag.ox}px, ${e.clientY - drag.oy}px) scale(1.15) rotate(-4deg)`;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
      const tr = trayWrap.getBoundingClientRect();
      trayWrap.classList.toggle('hover', e.clientX > tr.left && e.clientX < tr.right && e.clientY > tr.top && e.clientY < tr.bottom);
    };
    card.addEventListener('pointermove', moveGhost);
    const end = (e) => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return;
      const d = drag; drag = null;
      d.src.classList.remove('lifted');
      trayWrap.classList.remove('hover');
      const tr = trayWrap.getBoundingClientRect();
      const overTray = e.clientX > tr.left && e.clientX < tr.right && e.clientY > tr.top && e.clientY < tr.bottom;
      if (!d.moved) { d.ghost.remove(); const w = d.src.querySelector('.word'); if (w) say(w.dataset.say); return; }
      const wanted = (need[d.id] || 0) > (placed[d.id] || 0);
      if (overTray && wanted) {
        d.ghost.remove();
        placed[d.id] = (placed[d.id] || 0) + 1;
        trayList.push(d.id);
        const item = MENU.find(m => m.id === d.id);
        const it = h('div', 'tray-item pop', iconHTML(item.icon));
        tray.appendChild(it);
        sfx.pop();
        say(t('item.' + d.id));
        const dots = noteRows[d.id].children; dots[placed[d.id] - 1].classList.add('on');
        if (complete()) {
          setTimeout(() => { sfx.chime(); go.classList.remove('hidden'); box.classList.add('done'); }, 300);
        }
      } else {
        // freundlich zurückhüpfen
        if (overTray) sfx.boing();
        d.ghost.classList.add('back');
        d.ghost.style.transform = `translate(${d.home.left}px, ${d.home.top}px)`;
        setTimeout(() => d.ghost.remove(), 450);
        if (overTray) { note.classList.remove('wiggle'); void note.offsetWidth; note.classList.add('wiggle'); }
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('lostpointercapture', end);

    onTap(go, () => { sfx.pop(); this.closeModal(); onDone(trayList.slice()); });
  }

  // ---------- Kasse: Münzen zählen / rechnen ----------
  openPay(order, level, onDone) {
    const box = h('div', 'panel pay');
    const units = [];
    order.forEach(o => { for (let i = 0; i < o.qty; i++) units.push(o.id); });
    const prices = units.map(id => PRICE[MENU.find(m => m.id === id).kind]);
    const total = prices.reduce((a, b) => a + b, 0);
    if (level !== 'big') {
      // Leicht: Münzen in Gruppen (eine Gruppe pro Sache), eine Reihe, einzeln antippen und mitzählen.
      // Am Ende hört man die kleine Plusaufgabe, z. B. „zwei plus eins ist drei“.
      const title = h('div', 'pay-title'); title.appendChild(wordEl('cafe.count'));
      const coins = h('div', 'coin-row groups');
      const counter = h('div', 'counter', '0');
      let n = 0;
      // eine Gruppe pro Bestellzeile (z. B. 2 Kakao = 2 Münzen), höchstens zwei Gruppen
      const groups = order.map(o => { const item = MENU.find(m => m.id === o.id); return { item, qty: o.qty, n: o.qty * PRICE[item.kind] }; });
      const gnums = groups.map(g => g.n);
      groups.forEach((g, gi) => {
        const grp = h('div', 'coin-group');
        grp.appendChild(h('div', 'cg-icon', iconHTML(g.item.icon).repeat(g.qty)));
        const row = h('div', 'cg-coins');
        for (let i = 0; i < g.n; i++) {
          const c = h('button', 'coin', '★');
          onTap(c, () => {
            if (c.classList.contains('got')) return;
            c.classList.add('got'); n++;
            counter.textContent = n; counter.classList.remove('bump'); void counter.offsetWidth; counter.classList.add('bump');
            sfx.coin(n); sayQueue(t('num.' + n));
            if (n === total) {
              if (groups.length > 1) { sum.innerHTML = gnums.join(' + ') + ` = <b>${total}</b>`; sayQueue(`${gnums.map(v => t('num.' + v)).join(' ' + t('pay.plus') + ' ')} ${t('pay.is')} ${t('num.' + total)}!`); }
              finish(total, 1600);
            }
          });
          row.appendChild(c);
        }
        grp.appendChild(row);
        coins.appendChild(grp);
        if (gi < groups.length - 1) coins.appendChild(h('div', 'plus', '+'));
      });
      const sum = h('div', 'sum small', groups.length > 1 ? gnums.join(' + ') + ' = <b>?</b>' : '');
      box.append(title, coins, sum, counter);
      this.openModal(box, 'center');
      setTimeout(() => say(t('cafe.count')), 200);
    } else {
      // Groß: höchstens zwei Zahlen auf einmal. Bei längeren Aufgaben erst zwei kleine Rechnungen, dann beide zusammen.
      const title = h('div', 'pay-title'); title.appendChild(wordEl('cafe.howmany'));
      const lines = h('div', 'pay-lines');
      units.forEach((id, i) => {
        const item = MENU.find(m => m.id === id);
        const l = h('div', 'pay-line', iconHTML(item.icon) + `<span class="coins-mini">${'<i class="mc">★</i>'.repeat(prices[i])}</span>`);
        lines.appendChild(l);
        if (i < units.length - 1) lines.appendChild(h('div', 'plus', '+'));
      });
      const steps = h('div', 'sum-steps');
      const choices = h('div', 'choices');
      box.append(title, lines, steps, choices);
      this.openModal(box, 'center');
      setTimeout(() => say(t('cafe.howmany')), 200);
      // Rechenschritte festlegen
      const plan = [];
      if (prices.length <= 2) plan.push({ nums: prices });
      else {
        const half = Math.ceil(prices.length / 2);
        const A = prices.slice(0, half), B = prices.slice(half);
        plan.push({ nums: A, mark: [0, half] });
        plan.push({ nums: B, mark: [half, prices.length] });
        plan.push({ nums: null }); // Ergebnis der beiden Teile
      }
      const results = [];
      const lineEls = [...lines.querySelectorAll('.pay-line')];
      const ask = (k) => {
        const st = plan[k];
        const nums = st.nums || results;
        const want = nums.reduce((a, b) => a + b, 0);
        lineEls.forEach((el, i) => el.classList.toggle('dim', !!st.mark && (i < st.mark[0] || i >= st.mark[1])));
        const row = h('div', 'sum' + (plan.length > 1 ? ' step' : ''), nums.join(' + ') + ' = <b>?</b>');
        steps.appendChild(row);
        choices.innerHTML = '';
        answerChoices(want).forEach(v => {
          const b = h('button', 'choice', String(v));
          onTap(b, () => {
            if (choices.dataset.busy) return;
            if (v === want) {
              choices.dataset.busy = '1';
              row.innerHTML = nums.join(' + ') + ` = <b>${want}</b>`;
              b.classList.add('right'); sfx.chime();
              sayQueue(`${nums.map(x => t('num.' + x)).join(' ' + t('pay.plus') + ' ')} ${t('pay.is')} ${t('num.' + want)}!`);
              choices.querySelectorAll('button').forEach(x => { x.disabled = true; });
              results.push(want);
              setTimeout(() => {
                delete choices.dataset.busy;
                if (k + 1 < plan.length) ask(k + 1);
                else { lineEls.forEach(el => el.classList.remove('dim')); finish(total); }
              }, 1100);
            } else {
              b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
              sfx.boing();
              lines.classList.remove('glow'); void lines.offsetWidth; lines.classList.add('glow');
            }
          });
          choices.appendChild(b);
        });
      };
      ask(0);
    }
    const finish = (n, wait = 500) => {
      setTimeout(() => {
        chatQ(`${coinsText(n)}! ${t('cafe.thanks').split('!')[0]}!`);
        this.closeModal();
        this.flyCoins(n);
        onDone(n);
      }, wait);
    };
  }

  // Münzanzeige kurz zeigen, auch wo sie sonst versteckt ist (z. B. nach einem Stern)
  peekCoins() {
    const c = $('#coins'); c.classList.add('peek');
    clearTimeout(this.peekT); this.peekT = setTimeout(() => c.classList.remove('peek'), 3500);
  }

  flyCoins(n) {
    this.peekCoins();
    const target = $('#coins').getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const c = h('div', 'fly-coin', '★');
      c.style.left = (innerWidth / 2) + 'px'; c.style.top = (innerHeight / 2) + 'px';
      document.body.appendChild(c);
      setTimeout(() => {
        c.style.left = (target.left + 20) + 'px'; c.style.top = (target.top + 10) + 'px'; c.style.opacity = '0.3';
        setTimeout(() => { c.remove(); sfx.coin(i); }, 700);
      }, 80 + i * 180);
    }
  }

  setCoins(n) {
    const el = $('#coins .num'); el.textContent = n;
    this.peekCoins();
    el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump');
  }

  // kleine Sterne, die aus einem Element sprühen
  confetti(el, icons = ['⭐', '✨', '💖']) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 12; i++) {
      const c = h('div', 'confetti', icons[i % icons.length]);
      c.style.left = (r.left + r.width / 2) + 'px'; c.style.top = (r.top + r.height / 2) + 'px';
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px');
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1000);
    }
  }

  // ---------- Modal ----------
  openModal(content, pos = 'center') {
    this.modal.innerHTML = '';
    this.modal.className = 'show ' + pos;
    this.modal.appendChild(content);
  }
  closeModal() { this.modal.className = ''; this.modal.innerHTML = ''; clearGhosts(); }
  closeBtn() {
    const b = h('button', 'close-btn', '✕');
    onTap(b, () => { sfx.tap(); this.closeModal(); });
    return b;
  }
  closeAll() { this.closeModal(); }
  isOpen() { return this.modal.classList.contains('show'); }

  // Einkaufszettel-Knopf im HUD, solange eingekauft werden muss
  shoppingHud(list) {
    let b = $('#btn-list');
    if (!list) { b?.remove(); return; }
    if (!b) {
      b = h('button', 'round-btn list-btn', '📝'); b.id = 'btn-list';
      $('.hud-right').prepend(b);
      onTap(b, () => {
        sfx.tap();
        const l = this.app.profile.shopping; if (!l) return;
        const box = h('div', 'panel list-panel');
        box.appendChild(listNote(l).note);
        const go = h('div', 'list-hint', '🍎 '); go.appendChild(wordEl('shop.goto', { cls: 'small' }));
        box.appendChild(go);
        box.appendChild(this.closeBtn());
        this.openModal(box, 'center');
        say(t('shop.need') + ' ' + listSentence(l) + '. ' + t('shop.goto'));
      });
    }
  }

  // ---------- HUD ----------
  showHud(on) { $('#hud').classList.toggle('hidden', !on); }
  hudCats(cats, fn, inCafe = false) {
    const box = $('#hud-cats'); box.innerHTML = '';
    const fixed = cats.filter(c => c.name === 'Biscat' || c.name === 'Eva');
    fixed.forEach(c => {
      const b = h('button', 'hud-cat');
      b.innerHTML = `<span>🐱</span>`;
      b.appendChild(wordEl(c.name, { isKey: false, cls: 'tiny' }));
      b.style.setProperty('--cat', c.coat.base);
      onTap(b, () => fn(c));
      box.appendChild(b);
    });
    const more = cats.length - fixed.length;
    if (inCafe && more > 0) {
      const b = h('button', 'hud-cat more', `<span>🐾</span><b>+${more}</b>`);
      onTap(b, () => { sfx.tap(); this.catList(cats, fn); });
      box.appendChild(b);
    }
  }

  // Alle Katzen, die gerade im Café sind
  catList(cats, fn) {
    const box = h('div', 'panel cat-list');
    const grid = h('div', 'cat-list-grid');
    cats.forEach(c => {
      const b = h('button', 'cat-card');
      b.innerHTML = `<img src="${this.app.catPortrait(c.name)}" alt="">`;
      b.appendChild(wordEl(c.name, { isKey: false, cls: 'small' }));
      const lvl = c.happiness();
      b.appendChild(h('div', 'cc-hearts', '💖'.repeat(lvl) + '🤍'.repeat(3 - lvl)));
      onTap(b, (e) => { if (e.target.closest('.word')) return; this.closeModal(); fn(c); });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    box.appendChild(this.closeBtn());
    this.openModal(box, 'center');
  }

  // ---------- Stickeralbum ----------
  // Steckbrief einer gesammelten Katze: dreht sich in 3D, dazu ein paar Sätze zum Lesen und Vorlesen
  catProfile(n) {
    const info = CAT_INFO[n]; if (!info) return;
    const [age, toy, food, trait] = info;
    const box = h('div', 'panel cat-profile');
    const stage = h('div', 'cp-stage');
    const text = h('div', 'cp-text');
    const title = h('div', 'cp-title'); title.appendChild(wordEl('pf.title', { cls: 'small' }));
    text.appendChild(title);
    const ageKey = getLang() === 'pl' && age >= 2 && age <= 4 ? 'pf.age234' : 'pf.age';
    const lines = [
      rawFill('pf.hello', { name: n }),
      ...(age ? [rawFill(ageKey, { n: age })] : []),   // Biscat: Alter unbekannt, darum ohne
      rawFill('pf.toy', { toy: raw('toy.' + toy) }),
      rawFill('pf.food', { food: raw('food.' + food) }),
      raw('trait.' + trait),
    ];
    const els = lines.map(l => { const el = wordEl(l, { isKey: false, cls: 'cp-line' }); text.appendChild(el); return el; });
    const readBtn = h('button', 'big-btn', '🔊');
    text.appendChild(readBtn);
    // ✕ führt zurück ins Album
    const back = h('button', 'close-btn', '✕');
    onTap(back, () => { sfx.tap(); stopSpeech(); this.album(); });
    box.append(stage, text, back);
    this.openModal(box, 'center');
    this.app.catViewer(stage, n);   // hört von selbst auf, sobald das Fenster weg ist
    const read = () => sayLines(lines.map(plain), { onLine: (i) => els.forEach((e, k) => e.classList.toggle('cp-on', k === i)), onDone: () => els.forEach(e => e.classList.remove('cp-on')) });
    onTap(readBtn, () => { sfx.tap(); read(); });
    setTimeout(read, 400);
  }

  album() {
    const p = this.app.profile; if (!p) return;
    p.stickers = p.stickers || []; p.favs = p.favs || [];
    const box = h('div', 'panel album');
    const head = h('div', 'album-head');
    head.appendChild(wordEl('album.title', { cls: 'big' }));
    const pool = petPool(p).includes('Bello') ? (p.pets === 'dogs' ? ['Biscat', 'Eva', ...DOG_NAMES] : CAT_NAMES.concat(DOG_NAMES)) : CAT_NAMES;
    head.appendChild(h('div', 'album-count', `<b>${p.stickers.filter(n => pool.includes(n)).length}</b> / ${pool.length}`));
    box.appendChild(head);
    const hint = h('div', 'album-hint'); hint.appendChild(wordEl('album.hint', { cls: 'tiny' })); box.appendChild(hint);
    const grid = h('div', 'album-grid');
    const render = () => {
      grid.innerHTML = '';
      pool.forEach(n => {
        const got = p.stickers.includes(n);
        const card = h('div', 'sticker' + (got ? ' got' : ''));
        if (got) {
          card.innerHTML = `<img src="${this.app.catPortrait(n)}" alt="">`;
          card.appendChild(wordEl(n, { isKey: false, cls: 'tiny' }));
          if (n === 'Biscat' || n === 'Eva') card.appendChild(h('span', 'fav always', '🏠'));
          else {
            const fav = h('button', 'fav' + (p.favs.includes(n) ? ' on' : ''), p.favs.includes(n) ? '💖' : '🤍');
            onTap(fav, () => {
              if (p.favs.includes(n)) p.favs = p.favs.filter(x => x !== n);
              else { p.favs.push(n); if (p.favs.length > 3) p.favs.shift(); say(n); }
              sfx.pop(); this.app.saveProfile(); render();
            });
            card.appendChild(fav);
          }
          // Antippen öffnet den Steckbrief
          onTap(card, (e) => { if (e.target.closest('.fav') || e.target.closest('.word')) return; sfx.pop(); this.catProfile(n); });
        } else {
          // noch nicht gesammelt: ausgegraut
          card.classList.add('locked');
          card.innerHTML = `<img src="${this.app.catPortrait(n)}" alt="">`;
          const nm = h('span', 'sticker-name', escapeHTML(n)); card.appendChild(nm);
          onTap(card, () => { sfx.boing(); say(n + '. ' + t('album.locked')); });
        }
        grid.appendChild(card);
      });
      // groß gewordene Katzenkinder aus dem Café-Körbchen
      if (p.grownKittens?.length) {
        const kh = h('div', 'album-kit-head', '🍼 '); kh.appendChild(wordEl('kit.albumtitle', { cls: 'small' })); grid.appendChild(kh);
        for (const k of p.grownKittens) {
          const card = h('div', 'sticker got');
          card.innerHTML = `<img src="${this.app.kittenPortrait(coatName(k))}" alt="">`;
          card.appendChild(wordEl(k.name, { isKey: false, cls: 'tiny' }));
          onTap(card, (e) => { if (e.target.closest('.word')) return; sfx.pop(); say(k.name); });
          grid.appendChild(card);
        }
      }
    };
    render();
    box.appendChild(grid);
    box.appendChild(this.closeBtn());
    this.openModal(box, 'center');
    if (p.read?.length) {
      const rs = h('div', 'album-read', `📚 ⭐ ${p.read.length}`);
      head.appendChild(rs);
    }
  }

  newSticker(name) {
    if (this.modal.classList.contains('show')) { setTimeout(() => this.newSticker(name), 1500); return; }
    const box = h('div', 'panel new-sticker');
    box.appendChild(wordEl('album.new', { cls: 'big' }));
    const img = h('img', 'ns-img'); img.src = this.app.catPortrait(name); box.appendChild(img);
    box.appendChild(wordEl(name, { isKey: false, cls: 'big' }));
    const ok = h('button', 'big-btn', '📒 '); ok.appendChild(wordEl('album.open', { cls: 'small' }));
    onTap(ok, () => { sfx.tap(); this.closeModal(); this.album(); });
    box.appendChild(ok);
    box.appendChild(this.closeBtn());
    this.openModal(box, 'center');
    sfx.chime();
    chat(t('album.new') + ' ' + name);
    setTimeout(() => this.confetti(img, ['⭐', '💖', '✨', '🐾']), 200);
  }

  settings(opt = {}) {
    // opt.start: vom Startbildschirm, ohne gewählten Spielstand
    const app = this.app, p = opt.start ? null : app.profile;
    const box = h('div', 'panel settings');
    // Inhalt scrollt im Fenster (iPhone quer/hochkant); das ✕ bleibt oben stehen.
    const body = h('div', 'set-scroll'); box.appendChild(body);
    const pl0 = () => {
      const pl = h('button', 'seg-btn' + (p && !p.planOff ? ' on' : ''), '<span class="seg-icon">🐝</span>');
      pl.appendChild(wordEl('plan.show', { cls: 'small' }));
      onTap(pl, () => { if (!app.profile) return; app.profile.planOff = !app.profile.planOff; app.saveProfile(); pl.classList.toggle('on', !app.profile.planOff); planButton(app); });
      return pl;
    };
    const group = (key, icon) => { const g = h('div', 'set-group'); const ti = h('div', 'set-gtitle', icon + ' '); ti.appendChild(wordEl(key, { cls: 'small' })); g.appendChild(ti); body.appendChild(g); return g; };
    // 1) Spielen: Münzen, Album, Tagebuch, Einleitung
    // Ohne Spielstand (Startbildschirm "Wer spielt?") nur, was ohne Figur Sinn ergibt
    const gPlay = p ? group('set.play', '🎈') : h('div');
    const top = h('div', 'set-top');
    const coins = h('div', 'set-coins', `<span class="coin-ico">★</span> ${p?.coins ?? 0}`);
    const alb = h('button', 'seg-btn', '<span class="seg-icon">📒</span>'); alb.appendChild(wordEl('menu.album', { cls: 'small' }));
    onTap(alb, () => { sfx.tap(); this.closeModal(); this.album(); });
    const dia = h('button', 'seg-btn', '<span class="seg-icon">📔</span>'); dia.appendChild(wordEl('diary.title', { cls: 'small' }));
    onTap(dia, () => { sfx.tap(); this.closeModal(); openDiary(app); });
    const intro = h('button', 'seg-btn', '<span class="seg-icon">🐱</span>'); intro.appendChild(wordEl('menu.intro', { cls: 'small' }));
    onTap(intro, () => { sfx.tap(); app.openIntro(); });
    const par = h('button', 'seg-btn', '<span class="seg-icon">👪</span>'); par.appendChild(wordEl('par.title', { cls: 'small' }));
    onTap(par, () => { sfx.tap(); openParents(app); });
    top.append(coins, alb, dia, intro);
    gPlay.appendChild(top);
    // 2) Einstellungen: Stufe, Ton, Tiere, Feste, Sprache, Tagesplan
    const gSet = group('set.settings', '⚙️');
    const row = h('div', 'seg');
    for (const [id, key, icon] of LEVELS) {
      const b = h('button', 'seg-btn' + (p?.level === id ? ' on' : ''), `<span class="seg-icon">${icon}</span>`);
      b.appendChild(wordEl(key, { cls: 'small' }));
      onTap(b, () => { p.level = id; app.saveProfile(); row.querySelectorAll('.seg-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.pop(); });
      row.appendChild(b);
    }
    if (p) gSet.appendChild(row);
    const sndRow = h('div', 'seg');
    const snd = h('button', 'seg-btn' + (app.soundOn() ? ' on' : ''), `<span class="seg-icon">${app.soundOn() ? '🔊' : '🔈'}</span>`);
    snd.appendChild(wordEl('menu.sound', { cls: 'small' }));
    onTap(snd, () => { app.setSound(!app.soundOn()); snd.classList.toggle('on', app.soundOn()); snd.querySelector('.seg-icon').textContent = app.soundOn() ? '🔊' : '🔈'; });
    sndRow.appendChild(snd);
    const ch = h('button', 'seg-btn' + (chatty() ? ' on' : ''), '<span class="seg-icon">💬</span>');
    ch.appendChild(wordEl('menu.chatty', { cls: 'small' }));
    onTap(ch, () => { setChatty(!chatty()); ch.classList.toggle('on', chatty()); sfx.tap(); });
    sndRow.appendChild(ch);
    if (p) sndRow.appendChild(pl0());
    gSet.appendChild(sndRow);
    // Tiere im Café: Katzen, Hunde oder gemischt (Biscat und Eva sind immer da)
    if (p) {
      const prow = h('div', 'seg');
      for (const [id, icon] of [['cats', '🐱'], ['dogs', '🐶'], ['mixed', '🐱🐶']]) {
        const b = h('button', 'seg-btn' + ((app.profile.pets || 'cats') === id ? ' on' : ''), `<span class="seg-icon">${icon}</span>`);
        b.appendChild(wordEl('pets.' + id, { cls: 'small' }));
        onTap(b, () => {
          const p = app.profile; if ((p.pets || 'cats') === id) return;
          p.pets = id; app.saveProfile(); app.todayCats = null; app.petsChanged = true;
          prow.querySelectorAll('.seg-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.pop(); say(t('pets.' + id));
        });
        prow.appendChild(b);
      }
      gSet.appendChild(prow);
    }
    // Feste (im Dezember weihnachtlich) an/aus
    if (p) {
      // Feste: automatisch (Dezember Weihnachten, um Ostern Ostern), immer Weihnachten, immer Ostern, aus
      const frow = h('div', 'seg');
      const cur = app.profile.festOff ? 'off' : (app.profile.fest || 'auto');
      for (const [id, icon] of [['auto', '📅'], ['xmas', '🎄'], ['easter', '🐣'], ['off', '🚫']]) {
        const b = h('button', 'seg-btn' + (cur === id ? ' on' : ''), `<span class="seg-icon">${icon}</span>`);
        b.appendChild(wordEl('fest.m.' + id, { cls: 'small' }));
        onTap(b, () => {
          const p = app.profile; p.fest = id; p.festOff = false; app.saveProfile();
          frow.querySelectorAll('.seg-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.pop();
          app.current?.refreshFest?.();
        });
        frow.appendChild(b);
      }
      gSet.appendChild(frow);
    }
    gSet.appendChild(this.langRow(() => this.closeModal()));
    // 3) Für Eltern: Anleitung, Update, zurück zum Start, Version
    const gPar = group('par.title', '👪');
    const prow2 = h('div', 'seg');
    prow2.appendChild(par);
    const upd = h('button', 'seg-btn update-btn', '<span class="seg-icon">🔄</span>');
    upd.appendChild(wordEl('menu.update', { cls: 'small' }));
    onTap(upd, () => { sfx.pop(); upd.disabled = true; app.checkUpdate?.(); });
    prow2.appendChild(upd);
    const home = h('button', 'seg-btn', '<span class="seg-icon">🏠</span>');
    home.appendChild(wordEl('menu.home', { cls: 'small' }));
    onTap(home, () => { this.closeModal(); app.toProfiles(); });
    if (p) prow2.appendChild(home);
    gPar.appendChild(prow2);
    gPar.appendChild(h('div', 'version', 'Version ' + APP_VERSION));
    box.appendChild(this.closeBtn());
    this.openModal(box, 'center');
  }

  langRow(before) {
    const row = h('div', 'seg lang-row');
    for (const L of LANGS) {
      const b = h('button', 'seg-btn lang' + (getLang() === L.id ? ' on' : ''), `<span class="seg-icon">${L.flag}</span>`);
      onTap(b, () => { if (getLang() === L.id) return; sfx.pop(); before && before(); this.app.setLang(L.id); });
      row.appendChild(b);
    }
    return row;
  }

  // ---------- Startbildschirm: Wer spielt? ----------
  profilesScreen(profiles, { onPlay, onNew, onEdit }) {
    const scr = $('#screen-profiles');
    scr.innerHTML = '';
    const title = h('h1', 'title');
    title.innerHTML = `<span class="logo">🐱</span> ${syllableHTML('Bis|Cat Ca|fé')}`;
    scr.appendChild(title);
    const sub = h('div', 'subtitle'); sub.appendChild(wordEl('menu.who')); scr.appendChild(sub);
    const grid = h('div', 'profile-grid');
    profiles.forEach(p => {
      const tile = h('div', 'profile-tile');
      tile.innerHTML = `<img src="${p.portrait || ''}" alt=""><div class="pname">${escapeHTML(displayName(p))}</div><div class="pcoins">★ ${p.coins}</div><div class="pplay">▶</div>`;
      const edit = h('button', 'edit-btn', '✏️');
      onTap(edit, () => { sfx.tap(); onEdit(p); });
      tile.appendChild(edit);
      onTap(tile, () => { sfx.pop(); onPlay(p); });
      grid.appendChild(tile);
    });
    const add = h('div', 'profile-tile add', '<div class="plus-big">＋</div>');
    add.appendChild(wordEl('menu.new', { cls: 'small' }));
    onTap(add, () => { sfx.pop(); onNew(); });
    grid.appendChild(add);
    scr.appendChild(grid);
    // oben rechts: Sprache und Einstellungen (Update, Version, Ton, Eltern-Anleitung)
    const corner = h('div', 'lang-corner');
    corner.appendChild(this.langRow());
    const gear = h('button', 'round-btn start-gear', '⚙️');
    gear.setAttribute('aria-label', t('set.settings'));
    onTap(gear, () => { sfx.tap(); this.settings({ start: true }); });
    corner.appendChild(gear);
    scr.appendChild(corner);
    scr.appendChild(h('div', 'version corner', 'Version ' + APP_VERSION));
    this.showScreen('profiles');
  }

  showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === 'screen-' + name));
  }

  // ---------- Figur wählen ----------
  createScreen(profile, { thumbs, preview, onSave, onDelete, onBack }) {
    const scr = $('#screen-create');
    scr.innerHTML = '';
    const p = profile;
    let member = 0;
    const fig = () => FIGURES.find(f => f.id === p.figure);
    const ensureColors = () => {
      const f = fig();
      if (!p.colors || p.colors.length !== f.members.length || p.colorsFig !== p.figure) {
        p.colors = f.members.map(m => ({ ...DEFAULT_COLORS[m.look] }));
        p.colorsFig = p.figure;
      }
    };
    ensureColors();

    const left = h('div', 'create-left');
    const back = h('button', 'round-btn back', '⬅');
    onTap(back, () => { sfx.tap(); onBack(); });
    left.appendChild(back);
    const prevBox = h('div', 'preview-box');
    prevBox.appendChild(preview.canvas);
    left.appendChild(prevBox);
    const nameRow = h('div', 'name-row');
    const nameLbl = h('span', 'name-lbl'); nameLbl.appendChild(wordEl('menu.name', { cls: 'small' }));
    const input = h('input', 'name-input'); input.type = 'text'; input.maxLength = 14; input.value = p.name || ''; input.placeholder = '…';
    input.autocomplete = 'off'; input.setAttribute('autocapitalize', 'words');
    input.addEventListener('input', () => { p.name = input.value; });
    nameRow.append(nameLbl, input);
    left.appendChild(nameRow);
    // Bei Paaren bekommt die zweite Figur einen eigenen Namen
    const nameRow2 = h('div', 'name-row');
    const nameLbl2 = h('span', 'name-lbl'); nameLbl2.appendChild(wordEl('menu.name2', { cls: 'small' }));
    const input2 = h('input', 'name-input'); input2.type = 'text'; input2.maxLength = 14; input2.value = p.name2 || ''; input2.placeholder = '…';
    input2.autocomplete = 'off'; input2.setAttribute('autocapitalize', 'words');
    input2.addEventListener('input', () => { p.name2 = input2.value; });
    nameRow2.append(nameLbl2, input2);
    left.appendChild(nameRow2);
    const showName2 = () => { nameRow2.style.display = FIGURES.find(f => f.id === p.figure).members.length > 1 ? '' : 'none'; };
    showName2();

    const right = h('div', 'create-right');
    const t1 = h('div', 'section-title'); t1.appendChild(wordEl('menu.choose')); right.appendChild(t1);
    const figGrid = h('div', 'fig-grid');
    FIGURES.forEach(f => {
      const b = h('button', 'fig-btn' + (f.id === p.figure ? ' on' : ''));
      b.innerHTML = `<img src="${thumbs[f.id] || ''}" alt="">`;
      b.appendChild(wordEl('fig.' + f.id, { cls: 'tiny' }));
      onTap(b, () => {
        p.figure = f.id; member = 0; ensureColors();
        figGrid.querySelectorAll('.fig-btn').forEach(x => x.classList.remove('on')); b.classList.add('on');
        sfx.pop(); say(t('fig.' + f.id));
        renderColors(); preview.set(p); showName2();
      });
      figGrid.appendChild(b);
    });
    right.appendChild(figGrid);

    const colorBox = h('div', 'color-box');
    right.appendChild(colorBox);
    const renderColors = () => {
      colorBox.innerHTML = '';
      const f = fig();
      if (f.members.length > 1) {
        const tabs = h('div', 'member-tabs');
        f.members.forEach((m, i) => {
          const tb = h('button', 'tab' + (i === member ? ' on' : ''));
          tb.appendChild(wordEl(i === 0 ? 'menu.person1' : 'menu.person2', { cls: 'tiny' }));
          onTap(tb, () => { member = i; sfx.tap(); renderColors(); });
          tabs.appendChild(tb);
        });
        colorBox.appendChild(tabs);
      }
      const row = h('div', 'swatches');
      for (const [k, key, icon] of [['skin', 'menu.skin', '✋'], ['hair', 'menu.hair', '💇'], ['shirt', 'menu.shirt', '👕'], ['pants', 'menu.pants', '👖']]) {
        const c = p.colors[member];
        const b = h('button', 'swatch');
        const dot = h('span', 'dot'); dot.style.background = PALETTE[k][c[k] % PALETTE[k].length];
        b.append(dot);
        b.appendChild(wordEl(key, { cls: 'tiny' }));
        onTap(b, () => {
          c[k] = (c[k] + 1) % PALETTE[k].length;
          // eine Haarfarbe aus dem Friseur würde die neue Farbe sonst überdecken
          if (k === 'hair' && p.hairdo?.[member]?.color) p.hairdo[member] = { ...p.hairdo[member], color: null };
          dot.style.background = PALETTE[k][c[k]];
          dot.classList.remove('spin'); void dot.offsetWidth; dot.classList.add('spin');
          sfx.pop(); preview.set(p);
        });
        row.appendChild(b);
      }
      // Kopfbedeckung: Mütze, Hut, Haarreif, Katzenohren oder nichts (durchtippen)
      {
        p.wear = p.wear || {};
        const cur = () => (p.wear[member] || []).find(x => HEADS.includes(x)) || null;
        const b = h('button', 'swatch');
        const ic = (id) => id ? WEAR.find(x => x.id === id).icon : '🙂';
        const dot = h('span', 'dot head-dot', ic(cur()));
        b.append(dot);
        b.appendChild(wordEl('menu.head', { cls: 'tiny' }));
        onTap(b, () => {
          const next = HEADS[(HEADS.indexOf(cur()) + 1) % HEADS.length];
          p.wear[member] = (p.wear[member] || []).filter(x => !HEADS.includes(x)).concat(next ? [next] : []);
          dot.textContent = ic(next);
          dot.classList.remove('spin'); void dot.offsetWidth; dot.classList.add('spin');
          sfx.pop(); if (next) say(t('wear.' + next)); preview.set(p);
        });
        row.appendChild(b);
      }
      colorBox.appendChild(row);
    };
    renderColors();

    // Stufe: zwei große Bildknöpfe, bei neuen Spielständen noch nichts gewählt
    const lvl = h('div', 'level-pick' + (p.level ? '' : ' ask'));
    for (const [id, key, icon] of LEVELS) {
      const b = h('button', 'level-btn' + (p.level === id ? ' on' : ''), `<span class="level-icon">${icon}</span>`);
      b.appendChild(wordEl(key, { cls: 'small' }));
      onTap(b, () => { p.level = id; lvl.classList.remove('ask'); lvl.querySelectorAll('.level-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.pop(); say(t(key)); });
      lvl.appendChild(b);
    }
    right.appendChild(lvl);

    const actions = h('div', 'create-actions');
    if (onDelete) {
      const del = h('button', 'round-btn del', '🗑️');
      onTap(del, () => {
        const box = h('div', 'panel confirm');
        box.appendChild(wordEl('menu.delete', { cls: 'big' }));
        const r = h('div', 'confirm-row');
        const yes = h('button', 'big-btn red', '✔ '); yes.appendChild(wordEl('menu.yes', { cls: 'small' }));
        const no = h('button', 'big-btn', '✖ '); no.appendChild(wordEl('menu.no', { cls: 'small' }));
        onTap(yes, () => { this.closeModal(); onDelete(); });
        onTap(no, () => this.closeModal());
        r.append(no, yes); box.appendChild(r);
        this.openModal(box, 'center');
      });
      actions.appendChild(del);
    }
    const play = h('button', 'big-btn play', '▶ ');
    play.appendChild(wordEl('menu.play', { cls: 'small' }));
    onTap(play, () => {
      if (!p.level) {
        // erst die Stufe antippen lassen, freundlich und ohne Fehlerton
        lvl.classList.remove('wiggle'); void lvl.offsetWidth; lvl.classList.add('wiggle');
        sayQueue(t('lv.pick'));
        return;
      }
      if (!p.name.trim()) p.name = plain(raw('fig.' + p.figure));
      // gewählte Kopfbedeckung gehört danach auch in den Kleiderschrank (Modeladen)
      p.wardrobe = p.wardrobe || [];
      Object.values(p.wear || {}).flat().forEach(x => { if (HEADS.includes(x) && !p.wardrobe.includes(x)) p.wardrobe.push(x); });
      sfx.chime(); onSave(p);
    });
    actions.appendChild(play);
    right.appendChild(actions);

    scr.append(left, right);
    this.showScreen('create');
    preview.set(p);
  }
}

// "Maus & Lina" bei Paaren
export function displayName(p) {
  const two = FIGURES.find(f => f.id === p.figure)?.members.length > 1;
  return two && p.name2 && p.name2.trim() ? `${p.name} & ${p.name2.trim()}` : p.name;
}

function escapeHTML(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
export { NEEDS };
