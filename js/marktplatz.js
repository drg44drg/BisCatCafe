// Der Marktplatz am linken Straßenende: neun Stände unter freiem Himmel.
// Stand antippen, hinlaufen, Sachen aussuchen, mit den eigenen Münzen bezahlen.
// Ohne Stress: ein Bilder-Einkaufszettel hilft, und fehlendes Geld schenken die Marktleute.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, iconSprite, signTexture, rand, pick, answerChoices, clamp } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl, coinsText } from './i18n.js';
import { ShopRoom } from './markt.js';
import { planDone } from './tagesplan.js';
import { festNow } from './feste.js';
import { tbox, groundPlane } from './texturen.js';
import { Antippen } from './antippen.js';
import { wallet, houseCash, spend } from './haushalt.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export const MROOM = { x0: -12, x1: 12, z0: -7, z1: 7 };

// Was es zu kaufen gibt (Preis in Münzen). gf = ohne Gluten (deutlich markiert)
export const WARES = {
  egg: { icon: '🥚', price: 1 }, jam: { icon: '🍓', price: 2, jar: true },
  sausage: { icon: '🌭', price: 1 }, wurst: { icon: '🥓', price: 1 }, roulade: { icon: '🥩', price: 2 }, dumpdough: { icon: '🥔', price: 1, bag: true }, pepperstick: { icon: '🍢', price: 1 }, salami: { icon: '🍖', price: 2 },
  fish: { icon: '🐟', price: 2 }, fishroll: { icon: '🥪', price: 2 },
  redcheese: { icon: '🧀', price: 2, bg: '#ffb27a' }, brie: { icon: '🧀', price: 2, bg: '#f4f0e6' }, mountain: { icon: '🧀', price: 2, bg: '#ffe27a' }, crystal: { icon: '🧀', price: 2, bg: '#e8d6a0' }, cream: { icon: '🥣', price: 1 }, butter: { icon: '🧈', price: 1 },
  apple: { icon: '🍎', price: 1 }, carrot: { icon: '🥕', price: 1 }, tomato: { icon: '🍅', price: 1 }, salad: { icon: '🥬', price: 1 }, pear: { icon: '🍐', price: 1 }, potato: { icon: '🥔', price: 1 },
  tulip: { icon: '🌷', price: 1 }, sunflower: { icon: '🌻', price: 1 }, rose: { icon: '🌹', price: 1 }, bouquet: { icon: '💐', price: 3 },
  applecake: { icon: '🥧', price: 2 }, strawcake: { icon: '🍰', price: 2 }, choccake: { icon: '🎂', price: 3 },
  honey: { icon: '🍯', price: 2 }, candle: { icon: '🕯️', price: 2 },
  // Jahreszeiten-Stand (nur zu Weihnachten bzw. Ostern)
  cookies: { icon: '🍪', price: 1 }, almonds: { icon: '🥜', price: 2 }, punch: { icon: '🍵', price: 1 }, strawstar: { icon: '⭐', price: 1 }, gingerheart: { icon: '💝', price: 2 },
  chocbunny: { icon: '🐰', price: 2 }, painted: { icon: '🥚', price: 1, bg: '#ffb3c6' }, lambcake: { icon: '🐑', price: 2 }, nest: { icon: '🪺', price: 2 },
  bread: { icon: '🍞', price: 2 }, pretzel: { icon: '🥨', price: 1 }, roll: { icon: '🥯', price: 1 }, gfbread: { icon: '🍞', price: 2, gf: true }, gfpretzel: { icon: '🥨', price: 1, gf: true },
};

export const STALLS = [
  { id: 'eggs', x: -8, z: -4.2, color: '#ffc93c', wares: ['egg', 'jam'], deco: ['#ffffff', '#f4efe0', '#e8463c'] },
  { id: 'butcher', x: -4, z: -4.2, color: '#e8463c', wares: ['sausage', 'wurst', 'roulade', 'dumpdough', 'pepperstick', 'salami'], deco: ['#c0504a', '#e88a7a', '#a0403a'] },
  { id: 'fish', x: 0, z: -4.2, color: '#3c8ce8', wares: ['fish', 'fishroll'], deco: ['#9aa0a6', '#c0d8f0', '#e8c890'] },
  { id: 'cheese', x: 4, z: -4.2, color: '#f2c14e', wares: ['redcheese', 'brie', 'mountain', 'crystal', 'cream', 'butter'], deco: ['#ffe27a', '#ffb27a', '#f4f0e6'] },
  { id: 'veg', x: 8, z: -4.2, color: '#45b860', wares: ['apple', 'carrot', 'tomato', 'salad', 'pear', 'potato'], deco: ['#e8463c', '#ff8f3c', '#8fd06a'] },
  { id: 'flowers', x: -2.5, z: 1.4, color: '#e85aa8', wares: ['tulip', 'sunflower', 'rose', 'bouquet'], deco: ['#ff5d8f', '#ffd23f', '#e8463c'] },
  { id: 'cake', x: 1.5, z: 1.4, color: '#ff8fb8', wares: ['applecake', 'strawcake', 'choccake'], deco: ['#e0b070', '#ffb3c6', '#8a5a3a'] },
  { id: 'honey', x: 5.5, z: 1.4, color: '#ff8f3c', wares: ['honey', 'candle'], deco: ['#ffb21e', '#ffd23f', '#fff3c4'] },
  { id: 'bread', x: 9.5, z: 1.4, color: '#c98b4a', wares: ['bread', 'pretzel', 'roll', 'gfbread', 'gfpretzel'], deco: ['#c98b4a', '#a0603a', '#e0b070'] },
];
const S = (id) => STALLS.find(s => s.id === id);
// Jahreszeiten-Stand: steht nur, solange das Fest ist (Platz vorne zwischen Brunnen und Bank)
const FEST_STALLS = {
  xmas: { id: 'xmas', x: -0.4, z: 4.6, color: '#b8323c', wares: ['cookies', 'gingerheart', 'almonds', 'punch', 'strawstar'], deco: ['#e8463c', '#ffd23f', '#2f8f4a'] },
  easter: { id: 'easter', x: -0.4, z: 4.6, color: '#e85aa8', wares: ['chocbunny', 'painted', 'lambcake', 'nest'], deco: ['#ffb3c6', '#ffe27a', '#a8dc9a'] },
};

function awningTex(color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : color; x.fillRect(i * 32, 0, 32, 32); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ware als Knopf-Inhalt: Bild (bei Käse mit Farbfleck), Name, Preis, "ohne Gluten"
function wareHTML(id) {
  const w = WARES[id];
  const pic = `<span class="mp-pic"${w.bg ? ` style="background:${w.bg}"` : ''}>${w.icon}</span>`;
  return pic + (w.gf ? '<span class="mp-gf">GF</span>' : '');
}

export class Marktplatz extends ShopRoom {
  constructor(app) {
    super(app, { accent: '#45b860', street: 'marketplace', room: MROOM, doorZ: 4.6 });
  }

  // draußen: Pflaster, Häuser ringsum, Maibaum, Brunnen
  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#bfe6ff');
    // Kopfsteinpflaster als eine Fläche (vorher über 300 Kacheln)
    const floor = groundPlane(R.x1 - R.x0, R.z1 - R.z0, 'cobble', '#d8cfc2', 2.5);
    at(floor, (R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2); floor.userData.floor = true; s.add(floor);
    // Häuser hinten und rechts
    [['#f4ead2', -15], ['#e8e2f2', -7], ['#f8e1ec', 1], ['#dfe9d6', 9], ['#f6e7a8', 17]].forEach(([c, x]) => {
      const hs = tbox(7.6, 10, 2, 'plaster', c, 4, 0.1); at(hs, x, 5, -10); s.add(hs);
      s.add(at(tbox(7.6, 1.6, 2.05, 'blocks', '#e6ddd0', 3, 0.08), x, 0.8, -10));
      const roof = tbox(7.4, 1.6, 2.2, 'tiles', '#b8503c', 1.6, 0.1); at(roof, x, 10.6, -10.2); s.add(roof);
      for (const wx of [-2.2, 0, 2.2]) for (const wy of [2.5, 5, 7.5]) {
        s.add(at(rbox(1.25, 1.65, 0.1, '#ffffff', 0.05), x + wx, wy, -8.97));
        const w = tbox(1, 1.4, 0.1, 'glass', '#9fd3f0', 1.2, 0.05); at(w, x + wx, wy, -8.92); s.add(w);
        s.add(at(rbox(1.4, 0.12, 0.3, '#ffffff', 0.03), x + wx, wy - 0.8, -8.85));
      }
    });
    // Tor links vorne (wie die Ladentür): zwei Pfosten mit Bogen
    this.doorPivot = at(new THREE.Group(), R.x0 + 0.15, 0, this.doorZ + 0.8); s.add(this.doorPivot);
    const gate = rbox(0.14, 1.0, 1.6, '#45b860', 0.06); at(gate, 0, 0.6, -0.8); gate.userData.exit = true; this.doorPivot.add(gate);
    for (const dz of [-0.9, 0.9]) { const p = rbox(0.3, 3.2, 0.3, '#8a5a3a', 0.05); at(p, R.x0 + 0.1, 1.6, this.doorZ + dz); p.userData.exit = true; s.add(p); }
    const arch = rbox(0.3, 0.3, 2.1, '#8a5a3a', 0.05); at(arch, R.x0 + 0.1, 3.2, this.doorZ); arch.userData.exit = true; s.add(arch);
    const path = rbox(1.6, 0.06, 1.8, '#e6ddd0', 0.03); at(path, R.x0 + 1, 0.03, this.doorZ); path.userData.exit = true; s.add(path);
    // Tauben picken auf dem Platz, Kübelbüsche mit Vögeln (js/antippen.js)
    this.pokes = new Antippen(s);
    this.pokes.addPigeons([[-3.4, 6.0], [-2.6, 6.4], [-7.6, 6.2], [3.5, 6.3]]);
    for (const [bx, bz] of [[11, 6.2], [-11, -5.5], [11, -0.5]]) { this.pokes.addBush(bx, bz, { scale: 0.8 }); this.grid.blockCircle(bx, bz, 0.6); }
    // Maibaum (weiß-blau) und Brunnen
    s.add(at(cyl(0.16, 0.2, 11, '#ffffff', 12), -8, 5.5, 1.4));
    for (let i = 0; i < 12; i++) s.add(at(cyl(0.21, 0.21, 0.35, '#3c8ce8', 12), -8, 1.0 + i * 0.8, 1.4));
    s.add(at(sphere(0.8, '#45b860', 14, 10), -8, 11.2, 1.4));
    for (const y of [4, 7]) { s.add(at(rbox(1.8, 0.12, 0.12, '#8a5a3a', 0.02), -8, y, 1.4)); for (const dx of [-0.8, 0.8]) s.add(at(sphere(0.2, pick(['#ff5d8f', '#ffd23f', '#3c8ce8']), 8, 6), -8 + dx, y - 0.25, 1.4)); }
    this.grid.blockCircle(-8, 1.4, 0.5);
    const fx = -5.5, fz = 5.0;
    s.add(at(cyl(1.3, 1.4, 0.6, '#b8c2cc', 20), fx, 0.3, fz));
    s.add(at(cyl(1.1, 1.1, 0.05, '#8fd0ff', 20), fx, 0.61, fz));
    s.add(at(cyl(0.12, 0.12, 1.4, '#b8c2cc', 8), fx, 1.0, fz));
    s.add(at(sphere(0.3, '#b8c2cc', 10, 8), fx, 1.75, fz));
    this.grid.blockCircle(fx, fz, 1.5);
    // Bänke
    for (const bx of [3, 8]) {
      const b = new THREE.Group(); at(b, bx, 0, 5.8); s.add(b);
      b.add(at(rbox(2.2, 0.15, 0.6, '#e8a23a', 0.05), 0, 0.55, 0));
      for (const sx of [-0.9, 0.9]) b.add(at(rbox(0.12, 0.55, 0.5, '#4a4f5c', 0.03), sx, 0.27, 0));
      this.grid.blockRect(bx - 1.2, 5.4, bx + 1.2, 6.2, 0);
    }
  }

  build() {
    const s = this.scene;
    this.sellers = {};
    for (const st of STALLS) this.addStall(st);
  }

  addStall(st) {
    const s = this.scene;
    {
      const g = new THREE.Group(); at(g, st.x, 0, st.z); s.add(g); st.group = g;
      g.add(at(rbox(3.0, 1.0, 1.1, '#c98b4a', 0.06), 0, 0.5, 0));
      g.add(at(rbox(3.1, 0.1, 1.2, '#e6c89a', 0.03), 0, 1.05, 0));
      for (const dx of [-1.45, 1.45]) for (const dz of [-0.9, 0.45]) g.add(at(cyl(0.06, 0.06, 2.8, '#8a5a3a', 6), dx, 1.4, dz));
      const aw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.9), new THREE.MeshStandardMaterial({ map: awningTex(st.color), roughness: 0.6 }));
      aw.rotation.x = 0.22; at(aw, 0, 2.85, -0.2); g.add(aw);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.6), new THREE.MeshStandardMaterial({ map: signTexture(t('mp.' + st.id), { bg: '#fffdf4', fg: st.color === '#f2c14e' ? '#a07800' : st.color, icon: WARES[st.wares[0]].icon }), transparent: true }));
      at(sign, 0, 3.35, 0.4); g.add(sign);
      // Waren auf der Theke: bunte Kugeln und Bilder
      st.deco.forEach((c, i) => { for (let k = 0; k < 3; k++) g.add(at(sphere(0.13, c, 8, 6), -1.1 + i * 0.9 + (k - 1) * 0.22, 1.2, 0.15 + (k % 2) * 0.2)); });
      st.wares.slice(0, 3).forEach((w, i) => { const sp = iconSprite(WARES[w].icon, 0.55); at(sp, -0.9 + i * 0.9, 1.7, 0.4); g.add(sp); });
      g.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.stall = st.id; if (o.isMesh) o.castShadow = true; } });
      this.grid.blockRect(st.x - 1.6, st.z - 1.3, st.x + 1.6, st.z + 0.6, 0.1);
      st.spot = [st.x, st.z + 1.5];
      // Verkäufer(in) hinter der Theke
      const p = staffPerson(this.app);
      p.position.set(st.x, 0, st.z - 0.95); p.facing = p.targetFacing = 0; p.group.rotation.y = 0;
      p.group.traverse(o => { if (o.isMesh) o.userData.stall = st.id; });
      s.add(p.group); this.sellers[st.id] = p;
    }
  }

  // Weihnachts- oder Osterstand auf- bzw. abbauen
  refreshFest() {
    const f = festNow(this.app.profile);
    if (this.festKind === f) return;
    this.festKind = f;
    const i = STALLS.findIndex(x => x.fest);
    if (i >= 0) {
      const old = STALLS[i]; STALLS.splice(i, 1);
      this.scene.remove(old.group); this.scene.remove(this.sellers[old.id]?.group); delete this.sellers[old.id];
    }
    if (!f) return;
    const st = { ...FEST_STALLS[f], fest: true };
    STALLS.push(st);
    this.addStall(st);
  }

  enter() {
    this.enterRoom();
    this.refreshFest();
    const p = this.app.profile;
    // jedes Mal andere Marktleute
    for (const st of STALLS) {
      const old = this.sellers[st.id], np = staffPerson(this.app);
      np.position.copy(old.position); np.facing = np.targetFacing = 0;
      np.group.traverse(o => { if (o.isMesh) o.userData.stall = st.id; });
      this.scene.remove(old.group); this.scene.add(np.group); this.sellers[st.id] = np;
    }
    // Bilder-Einkaufszettel: drei Sachen von drei Ständen. Gibt es eine Sache gerade nicht mehr
    // (Fest-Stand ist abgebaut), kommt stattdessen etwas von einem anderen Stand auf den Zettel.
    if (p.mlist) p.mlist.forEach(it => {
      if (it.got || STALLS.some(st => st.wares.includes(it.id))) return;
      const st = pick(STALLS.filter(x => !x.fest && !p.mlist.some(o => x.wares.includes(o.id))));
      it.id = pick((st || STALLS[0]).wares);
    });
    if (!p.mlist || p.mlist.every(x => x.got)) {
      const stalls = [...STALLS].sort(() => Math.random() - 0.5).slice(0, 3);
      p.mlist = stalls.map(st => ({ id: pick(st.wares.filter(w => !WARES[w].gf || Math.random() < 0.5)), got: false }));
      this.app.saveProfile();
    }
    this.showList();
    setTimeout(() => { if (this.app.current === this) { this.sellers.veg?.wave(); chat(t('mp.hello')); } }, 600);
  }

  exit() {
    this.listEl?.remove(); this.listEl = null;
    this.exitRoom();
  }

  showList() {
    const p = this.app.profile;
    this.listEl?.remove();
    const note = h('div', 'order-note mp-list');
    note.appendChild(h('div', 'note-title', '📝'));
    for (const it of p.mlist) {
      const r = h('div', 'note-row' + (it.got ? ' got' : ''));
      r.innerHTML = wareHTML(it.id);
      r.appendChild(wordEl('mw.' + it.id, { cls: 'small' }));
      if (it.got) r.appendChild(h('span', 'mp-tick', '✔'));
      onTap(r, () => { say(t('mw.' + it.id)); const st = STALLS.find(s => s.wares.includes(it.id)); if (st) this.goStall(st.id); });
      note.appendChild(r);
    }
    document.body.appendChild(note);
    this.listEl = note;
  }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (ud.stall) return this.goStall(ud.stall);
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  goStall(id) {
    const st = S(id);
    sfx.tap();
    this.walk(st.spot[0], st.spot[1], () => {
      this.party.leader.faceTowards(st.x, st.z);
      this.sellers[id]?.wave();
      this.openStall(st);
    });
  }

  // Fenster am Stand: Sachen antippen (kommen in die Tasche), dann bezahlen
  openStall(st) {
    const app = this.app, ui = app.ui, p = app.profile;
    const box = h('div', 'panel mp-stall');
    box.style.setProperty('--c', st.color);
    const head = h('div', 'mp-head', `<span class="mp-face">🧑‍🌾</span>`);
    const name = wordEl('mp.' + st.id); name.classList.add('mp-name'); head.appendChild(name);
    box.appendChild(head);
    const grid = h('div', 'mp-wares');
    const bag = [];
    const bagRow = h('div', 'mp-bag', '<span class="mp-bag-ico">🧺</span>');
    const payBtn = h('button', 'big-btn play mp-pay');
    const refreshPay = () => {
      const sum = bag.reduce((a, id) => a + WARES[id].price, 0);
      payBtn.innerHTML = `💰 ${sum} ★`;
      payBtn.style.visibility = bag.length ? '' : 'hidden';
    };
    for (const id of st.wares) {
      const w = WARES[id];
      const b = h('button', 'mp-ware');
      b.innerHTML = wareHTML(id);
      b.appendChild(wordEl('mw.' + id, { cls: 'small' }));
      if (w.gf) b.appendChild(wordEl('mp.gf', { cls: 'small mp-gfword' }));
      b.appendChild(h('span', 'mp-price', '★'.repeat(w.price)));
      if (p.mlist?.some(x => x.id === id && !x.got)) b.classList.add('wanted');
      onTap(b, () => {
        // höchstens 10 Münzen auf einmal (so weit wird gezählt und vorgelesen)
        if (bag.length >= 6 || bag.reduce((x, k) => x + WARES[k].price, 0) + w.price > 10) { sfx.boing(); return; }
        sfx.pop(); say(t('mw.' + id));
        bag.push(id);
        const ic = h('span', 'mp-in', WARES[id].icon); bagRow.appendChild(ic);
        refreshPay();
      });
      grid.appendChild(b);
    }
    box.appendChild(grid);
    const foot = h('div', 'mp-foot');
    foot.append(bagRow, payBtn);
    box.appendChild(foot);
    refreshPay();
    onTap(payBtn, () => { if (bag.length) this.pay(st, bag); });
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
  }

  // Bezahlen am Stand: (groß) erst zusammenzählen, dann Münzen antippen. Fehlt etwas, wird es geschenkt.
  pay(st, bag) {
    const app = this.app, ui = app.ui, p = app.profile;
    const prices = bag.map(id => WARES[id].price);
    const total = prices.reduce((a, b) => a + b, 0);
    const own = wallet(p);
    const box = h('div', 'panel shop checkout');
    const keeper = h('div', 'keeper', '<span class="keeper-face">🧑‍🌾</span>');
    const keeperSay = h('div', 'keeper-say'); keeper.appendChild(keeperSay);
    const talk = (key, extra = '', quiet = false) => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); (quiet ? chatQ : sayQueue)(t(key) + extra); };
    box.appendChild(keeper);
    const belt = h('div', 'belt'); bag.forEach(id => belt.appendChild(h('span', 'emoji', WARES[id].icon))); box.appendChild(belt);
    const counter = h('div', 'counter-row'); const slots = [];
    for (let i = 0; i < total; i++) { const sl = h('div', 'coin-slot'); counter.appendChild(sl); slots.push(sl); }
    const purse = h('div', 'coin-row purse');
    ui.openModal(box, 'center');
    let finished = false, paid = 0;
    const coinsStep = () => {
      box.append(counter, purse);
      talk('shop.costs', ` ${coinsText(total)}. ${own > 0 ? t('mk.pick') : ''}`);
      if (own === 0) { setTimeout(gift, 2500); return; }
      for (let i = 0; i < Math.min(own, 20); i++) {
        const c = h('button', i < houseCash(p) ? 'coin house' : 'coin', '★');
        onTap(c, () => {
          if (c.classList.contains('got') || finished) return;
          if (paid >= total) { sfx.boing(); talk('mk.coinsok', '', true); return; }
          c.classList.add('got'); slots[paid].classList.add('on'); slots[paid].textContent = '★';
          paid++; sfx.coin(paid); sayQueue(t('num.' + paid));
          if (paid === total) setTimeout(finish, 600);
          else if (paid === own) setTimeout(gift, 600);
        });
        purse.appendChild(c);
      }
    };
    const gift = () => {
      talk('shop.gift');
      for (let i = paid; i < total; i++) setTimeout(() => { slots[i].classList.add('on', 'gift'); slots[i].textContent = '💖'; sfx.coin(i); }, 300 + (i - paid) * 250);
      setTimeout(finish, 2400 + (total - paid) * 250);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      spend(app, Math.min(paid, total));
      p.pantry = p.pantry || {};
      bag.forEach(id => { p.pantry[id] = Math.min(9, (p.pantry[id] || 0) + 1); });
      let ticked = false;
      for (const it of p.mlist || []) if (!it.got && bag.includes(it.id)) { it.got = true; ticked = true; }
      app.saveProfile();
      talk('shop.thanks', '', true);
      ui.confetti(keeper, ['🧺', '⭐', '💖']);
      setTimeout(() => {
        ui.closeModal();
        this.showList();
        if (ticked && p.mlist.every(x => x.got)) this.listDone();
      }, 2000);
    };
    if (p.level === 'big' && prices.length > 1) {
      const sum = h('div', 'sum', prices.join(' + ') + ' = <b>?</b>');
      const choices = h('div', 'choices');
      answerChoices(total).forEach(v => {
        const b = h('button', 'choice', String(v));
        onTap(b, () => {
          if (v !== total) { sfx.boing(); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); return; }
          if (choices.dataset.done) return;
          choices.dataset.done = '1';
          sfx.chime(); b.classList.add('right');
          sum.innerHTML = prices.join(' + ') + ` = <b>${total}</b>`;
          sayQueue(`${prices.map(n => t('num.' + n)).join(' ' + t('pay.plus') + ' ')} ${t('pay.is')} ${t('num.' + total)}!`);
          setTimeout(() => { sum.remove(); choices.remove(); coinsStep(); }, 900);
        });
        choices.appendChild(b);
      });
      box.append(sum, choices);
      talk('shop.howmuch');
    } else coinsStep();
  }

  // ganzer Zettel erledigt: Bienchen und ein neuer Zettel beim nächsten Besuch
  listDone() {
    const app = this.app;
    planDone(app, 'shop');
    sfx.chime();
    app.ui.confetti(this.listEl || document.body, ['📝', '⭐', '🐝']);
    sayQueue(t('mp.alldone'));
  }

  update(dt, time) {
    this.updateRoom(dt, time, null);
    for (const pp of Object.values(this.sellers)) pp.update(dt, time);
  }
}
