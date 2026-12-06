// Patisserie Benji: feine Törtchen und Macarons. Stationen: Törtchen verzieren (frei gestalten,
// ohne Stimme), Macaron-Schachtel nach Muster füllen (Muster weiterlegen) und Naschen
// (aussuchen, mit Münzen bezahlen, genießen; fehlt Geld, wird es geschenkt).
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, signTexture } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';

const ease = (k) => k * k * (3 - 2 * k);
const MAC = [{ id: 'pink', c: '#ff9ec4' }, { id: 'green', c: '#a8dc9a' }, { id: 'yellow', c: '#ffe27a' }, { id: 'violet', c: '#c4a8e8' }, { id: 'blue', c: '#9fd3f0' }];
const BASES = [{ id: 'tart', icon: '🥧' }, { id: 'cup', icon: '🧁' }, { id: 'round', icon: '🎂' }];
const CREAMS = [{ id: 'white', c: '#ffffff' }, { id: 'pink', c: '#ffb3d0' }, { id: 'choc', c: '#8a5a3a' }];
const FRUITS = [{ id: 'straw', icon: '🍓', c: '#e8463c' }, { id: 'blue', icon: '🫐', c: '#4a5ac8' }, { id: 'cherry', icon: '🍒', c: '#b8203c' }];
const TREATS = [{ id: 'tart', icon: '🍰', price: 2 }, { id: 'macaron', icon: '🍬', price: 1 }, { id: 'eclair', icon: '🥖', price: 3 }];
const BENCH = { x: -4.0, z: -2.8 };
const BOX = { x: 0.6, z: -2.8 };
const SHOW = { x: 5.0, z: -2.8 };

function tartBase(id) {
  const g = new THREE.Group();
  if (id === 'tart') { g.add(at(cyl(0.34, 0.3, 0.14, '#e0b070', 18), 0, 0.07, 0)); g.add(at(cyl(0.3, 0.3, 0.04, '#fff3c4', 18), 0, 0.15, 0)); }
  else if (id === 'cup') { g.add(at(cyl(0.24, 0.18, 0.26, '#e85aa8', 14), 0, 0.13, 0)); g.add(at(sphere(0.25, '#c98b4a', 12, 8), 0, 0.27, 0)); }
  else { g.add(at(cyl(0.34, 0.34, 0.34, '#fff3c4', 20), 0, 0.17, 0)); }
  g.userData.top = id === 'tart' ? 0.17 : id === 'cup' ? 0.45 : 0.35;
  return g;
}

export class Patisserie extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#faf0f8', '#ecdcea'], accent: '#9a7ec8', street: 'patisserie' });
    this.prefix = 'pt.';
    this.helloKey = 'pt.hello';
    this.planId = 'shop';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      tart: { spot: [BENCH.x, BENCH.z + 2.0], watch: [BENCH.x + 1.2, BENCH.z + 2.8], buttons: three },
      box: { spot: [BOX.x, BOX.z + 2.0], watch: [BOX.x + 1.2, BOX.z + 2.8], buttons: three },
      treat: { spot: [SHOW.x - 0.6, SHOW.z + 2.0], watch: [SHOW.x + 0.6, SHOW.z + 2.8], buttons: three },
    };
  }

  goal(type) { return type === 'treat' ? 1 : 2; }
  big() { return this.app.profile?.level === 'big'; }

  build() {
    const s = this.scene;
    // Arbeitstisch zum Verzieren
    const bench = new THREE.Group(); at(bench, BENCH.x, 0, BENCH.z); s.add(bench);
    bench.add(at(rbox(2.6, 1.0, 1.2, '#ffffff', 0.08), 0, 0.5, 0));
    bench.add(at(rbox(2.7, 0.08, 1.3, '#9a7ec8', 0.03), 0, 1.03, 0));
    bench.add(at(cyl(0.45, 0.45, 0.05, '#e8e2f2', 20), 0, 1.09, 0));
    this.work = at(new THREE.Group(), 0, 1.12, 0); bench.add(this.work);
    for (const [dx, c] of [[-1.0, '#ffb3d0'], [-0.75, '#ffffff'], [1.0, '#8a5a3a']]) bench.add(at(cyl(0.1, 0.1, 0.22, c, 10), dx, 1.18, -0.35));
    bench.traverse(o => { if (o.isMesh) o.userData.station = 'tart'; });
    this.grid.blockRect(BENCH.x - 1.4, BENCH.z - 0.7, BENCH.x + 1.4, BENCH.z + 0.7, 0.1);
    // Macaron-Tisch mit Schachtel (6 Fächer) und Türmchen
    const bt = new THREE.Group(); at(bt, BOX.x, 0, BOX.z); s.add(bt);
    bt.add(at(rbox(3.4, 1.0, 1.2, '#ffffff', 0.08), 0, 0.5, 0));
    bt.add(at(rbox(3.5, 0.08, 1.3, '#9a7ec8', 0.03), 0, 1.03, 0));
    bt.add(at(rbox(3.1, 0.12, 0.7, '#f3e4f0', 0.03), -0.1, 1.12, 0.15));
    this.slots = [];
    for (let i = 0; i < 6; i++) { const sl = at(new THREE.Group(), -1.45 + i * 0.56, 1.2, 0.15); sl.scale.setScalar(2.2); bt.add(sl); this.slots.push(sl); }
    for (let i = 0; i < 7; i++) { const m = this.macaron(MAC[i % 5].c); at(m, 1.45, 1.12 + i * 0.2, -0.35); m.scale.setScalar(1.4); bt.add(m); }
    bt.traverse(o => { if (o.isMesh) o.userData.station = 'box'; });
    this.grid.blockRect(BOX.x - 1.8, BOX.z - 0.7, BOX.x + 1.8, BOX.z + 0.7, 0.1);
    // Vitrine mit Törtchen
    const sh = new THREE.Group(); at(sh, SHOW.x, 0, SHOW.z); s.add(sh);
    sh.add(at(rbox(3.4, 1.0, 1.2, '#f3e4f0', 0.08), 0, 0.5, 0));
    const glass = rbox(3.2, 0.6, 0.06, '#cfefff', 0.02, { transparent: true, opacity: 0.35 }); glass.rotation.x = -0.35; at(glass, 0, 1.35, 0.45); sh.add(glass);
    TREATS.forEach((tr, i) => {
      const x = -1.1 + i * 1.1;
      const m = tr.id === 'macaron' ? this.macaron('#ff9ec4') : tr.id === 'tart' ? this.tart('round', 'pink', 'straw') : this.eclair();
      m.scale.setScalar(1.8); at(m, x, 1.05, 0); sh.add(m);
    });
    this.shelf = at(new THREE.Group(), 0, 1.05, -0.35); sh.add(this.shelf);   // hier landen selbst verzierte Törtchen
    sh.traverse(o => { if (o.isMesh) o.userData.station = 'treat'; });
    this.grid.blockRect(SHOW.x - 1.8, SHOW.z - 0.7, SHOW.x + 1.8, SHOW.z + 0.7, 0.1);
    // Tischchen, Lampen, Schild
    for (const [x, z] of [[-4.6, 2.6], [2.0, 2.8]]) {
      s.add(at(cyl(0.55, 0.55, 0.06, '#ffffff', 20), x, 0.9, z)); s.add(at(cyl(0.06, 0.06, 0.85, '#c9a0d8', 8), x, 0.45, z));
      for (const dx of [-0.9, 0.9]) s.add(at(cyl(0.28, 0.28, 0.08, '#c4a8e8', 14), x + dx, 0.5, z));
      this.grid.blockRect(x - 1.3, z - 0.5, x + 1.3, z + 0.5, 0);
    }
    for (const x of [-4, 0.6, 5]) { s.add(at(cyl(0.01, 0.01, 1.2, '#333', 4), x, 4.4, -2.0)); s.add(at(sphere(0.22, '#fff6d0', 10, 8), x, 3.8, -2.0)); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshStandardMaterial({ map: signTexture(t('street.patisserie'), { bg: '#ffffff', fg: '#7a5ea8', icon: '🧁' }), transparent: true }));
    at(sign, 0.6, 4.2, -5.75); s.add(sign);
  }

  macaron(c) {
    const g = new THREE.Group();
    for (const y of [0.03, 0.11]) { const h = sphere(0.13, c, 12, 6); h.scale.y = 0.35; at(h, 0, y, 0); g.add(h); }
    g.add(at(cyl(0.11, 0.11, 0.04, '#fffaf0', 12), 0, 0.07, 0));
    return g;
  }

  eclair() {
    const g = new THREE.Group();
    const b = sphere(0.12, '#e0b070', 12, 8); b.scale.set(2.4, 0.7, 1); at(b, 0, 0.08, 0); g.add(b);
    const top = sphere(0.12, '#5a3a2a', 12, 8); top.scale.set(2.3, 0.3, 0.9); at(top, 0, 0.14, 0); g.add(top);
    return g;
  }

  tart(base, cream, fruit) {
    const g = tartBase(base);
    const top = g.userData.top;
    if (cream) { const c = sphere(0.2, CREAMS.find(x => x.id === cream).c, 12, 8); c.scale.y = 0.6; at(c, 0, top + 0.05, 0); g.add(c); }
    if (fruit) { const f = sphere(0.08, FRUITS.find(x => x.id === fruit).c, 10, 8); at(f, 0, top + (cream ? 0.18 : 0.06), 0); g.add(f); }
    return g;
  }

  onEnter() {
    if (this.chef) this.scene.remove(this.chef.group);
    this.chef = staffPerson(this.app); this.chef.position.set(SHOW.x + 0.4, 0, SHOW.z - 1.3); this.scene.add(this.chef.group);
    setTimeout(() => this.chef?.wave(), 700);
    this.addLabels([
      ['🍰', 'pt.tart', BENCH.x, 2.4, BENCH.z, 'tart'],
      ['🍬', 'pt.box', BOX.x, 2.4, BOX.z, 'box'],
      ['😋', 'pt.treat', SHOW.x, 2.4, SHOW.z, 'treat'],
    ]);
  }

  begin(type) {
    const L = this.party.leader;
    const st = { tart: BENCH, box: BOX, treat: SHOW }[type];
    L.faceTowards(st.x, st.z);
    if (type === 'tart') { this.stepT = 0; this.order = {}; this.newTartStep(); }
    else if (type === 'box') this.newBox();
    else this.newTreat();
  }

  cleanup() {
    this.work.clear();
    this.slots.forEach(s => s.clear());
    this.held?.parent?.remove(this.held); this.held = null;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'tart') return this.pickTart(id);
    if (g.type === 'box') return this.pickMac(id, btn);
    if (g.type === 'treat') return this.pickTreat(id);
  }

  // ---------- Törtchen verzieren: Boden, Creme, Frucht (frei wählen, ohne Stimme) ----------
  newTartStep() {
    const list = [BASES, CREAMS, FRUITS][this.stepT];
    this.btnEls.forEach((k, i) => {
      const it = list[i];
      k.style.background = it.c && !it.icon ? it.c : '#faf0f8';
      k.textContent = it.icon || '';
    });
    this.setTask(raw(['pt.q.base', 'pt.q.cream', 'pt.q.fruit'][this.stepT]), false);
  }

  pickTart(i) {
    const g = this.game;
    sfx.pop();
    const key = ['base', 'cream', 'fruit'][this.stepT];
    this.order[key] = [BASES, CREAMS, FRUITS][this.stepT][i].id;
    this.work.clear();
    const m = this.tart(this.order.base, this.order.cream, this.order.fruit); this.work.add(m);
    this.tween(0.3, (k) => m.scale.setScalar(2.0 + Math.sin(Math.PI * k) * 0.4));
    this.stepT++;
    if (this.stepT < 3) return this.newTartStep();
    g.busy = true; sfx.chime();
    setTimeout(() => {
      if (this.game !== g) return;
      // fertiges Törtchen wandert in die Vitrine (höchstens vier stehen dort)
      if (this.shelf.children.length >= 4) this.shelf.remove(this.shelf.children[0]);
      this.shelf.children.forEach((c, k) => { c.position.x = -1.2 + k * 0.6; });
      const done = this.tart(this.order.base, this.order.cream, this.order.fruit); done.scale.setScalar(1.4); at(done, -1.2 + this.shelf.children.length * 0.6, 0, 0); this.shelf.add(done);
      this.work.clear();
      this.count(); g.busy = false;
      this.stepT = 0; this.order = {};
      if (this.game === g) this.newTartStep();
    }, 1200);
  }

  // ---------- Macarons: Muster weiterlegen ----------
  newBox() {
    const g = this.game;
    this.slots.forEach(s => s.clear());
    const cols = [...MAC].sort(() => Math.random() - 0.5);
    const len = this.big() ? 3 : 2;
    g.pattern = Array.from({ length: 6 }, (_, i) => cols[i % len].id);
    g.pos = len;
    for (let i = 0; i < len; i++) this.putMac(i, g.pattern[i]);
    g.opts = [...new Set([...cols.slice(0, len).map(c => c.id), cols[len].id])].slice(0, 3).sort(() => Math.random() - 0.5);
    this.setTask(raw('pt.boxq'), false);
    this.dots();
    sayQueue(t('pt.boxq'));
    this.btnEls.forEach((k, i) => { k.style.background = MAC.find(m => m.id === g.opts[i]).c; k.textContent = ''; });
  }

  // das Muster auch unten in der Leiste: gelegte Macarons als Punkte, dann ein Fragezeichen
  dots() {
    const g = this.game;
    this.taskEl.querySelector('.pt-dots')?.remove();
    const row = document.createElement('div'); row.className = 'pt-dots';
    g.pattern.forEach((id, i) => { const d = document.createElement('span'); d.className = 'pt-dot'; if (i < g.pos) d.style.background = MAC.find(m => m.id === id).c; else if (i === g.pos) d.textContent = '?'; row.appendChild(d); });
    this.taskEl.appendChild(row);
  }

  putMac(i, id) {
    const m = this.macaron(MAC.find(x => x.id === id).c);
    this.slots[i].add(m);
    m.scale.setScalar(0.01); this.tween(0.25, (k) => m.scale.setScalar(Math.max(0.01, k)));
  }

  pickMac(i, btn) {
    const g = this.game;
    if (g.opts[i] !== g.pattern[g.pos]) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    sfx.pop();
    this.putMac(g.pos, g.opts[i]);
    g.pos++;
    this.dots();
    if (g.pos >= 6) {
      g.busy = true; sfx.chime();
      setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newBox(); }, 1200);
    }
  }

  // ---------- Naschen: aussuchen, Münzen zählen, genießen ----------
  newTreat() {
    this.setTask(raw('pt.treatq'), false);
    this.btnEls.forEach((k, i) => { k.style.background = '#faf0f8'; k.innerHTML = `${TREATS[i].icon}<small class="pt-price">${TREATS[i].price}</small>`; });
  }

  pickTreat(i) {
    const g = this.game;
    g.busy = true; sfx.pop();
    const app = this.app, p = app.profile, tr = TREATS[i];
    const pay = Math.min(tr.price, p.coins);
    p.coins -= pay; app.ui.setCoins(p.coins); app.saveProfile();
    let k = 0;
    const tick = () => {
      if (this.game !== g) return;
      if (k < tr.price) { k++; sfx.coin(k); say(String(k)); setTimeout(tick, 600); return; }
      if (pay < tr.price) chat(t('pt.gift'));
      this.held?.parent?.remove(this.held);
      const m = tr.id === 'macaron' ? this.macaron('#ff9ec4') : tr.id === 'tart' ? this.tart('round', 'pink', 'straw') : this.eclair();
      m.scale.setScalar(1.4); at(m, 0, -0.78, 0.12); this.party.leader.arms[0].add(m); this.held = m;
      // langsam aufessen
      this.tween(6, (q) => m.scale.setScalar(Math.max(0.01, 1.4 * (1 - q))), () => { m.parent?.remove(m); if (this.held === m) this.held = null; });
      this.count(); g.busy = false;
    };
    tick();
  }

  updateExtra(dt, time) {
    this.chef?.update(dt, time);
  }
}
