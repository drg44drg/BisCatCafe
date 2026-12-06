// Bäckerei: normale Backwaren und glutenfreie Sachen, die immer deutlich mit einem grünen "GF"-Schild
// markiert sind. Stationen: Einkaufen (Zettel lesen, auf das GF-Schild achten, Münzen zählen),
// Backstube (Teig kneten, Form wählen, in den Ofen; ohne Stimme) und Sortieren (glutenfrei oder nicht?).
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, signTexture, iconSprite } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { wallet, spend } from './haushalt.js';
import { openBakery } from './backstube.js';

const ease = (k) => k * k * (3 - 2 * k);
export const BAKES = [
  { id: 'pretzel', icon: '🥨', price: 1 }, { id: 'roll', icon: '🥯', price: 1 }, { id: 'bread', icon: '🍞', price: 3 },
  { id: 'croissant', icon: '🥐', price: 2 }, { id: 'muffin', icon: '🧁', price: 2 }, { id: 'cake', icon: '🍰', price: 3 },
];
const COUNTER = { x: -3.0, z: -3.4 };
const OVEN = { x: 4.6, z: -4.4 };
const SORT = { x: 3.6, z: 2.6 };

// kleines Backwerk als 3D-Modell; glutenfrei bekommt ein grünes Fähnchen
export function makeBake(id, gf) {
  const g = new THREE.Group();
  const brown = '#c98b4a', light = '#e8c07a';
  if (id === 'pretzel') {
    for (const dx of [-0.09, 0.09]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 16), new THREE.MeshStandardMaterial({ color: '#a8642a' })); r.rotation.x = Math.PI / 2; at(r, dx, 0.04, 0); g.add(r); }
  } else if (id === 'roll') { const s = sphere(0.14, light, 12, 8); s.scale.y = 0.65; at(s, 0, 0.08, 0); g.add(s); g.add(at(rbox(0.02, 0.02, 0.2, brown, 0.005), 0, 0.17, 0)); }
  else if (id === 'bread') g.add(at(rbox(0.42, 0.2, 0.24, brown, 0.09), 0, 0.1, 0));
  else if (id === 'croissant') { const c = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 8, 14, Math.PI * 1.2), new THREE.MeshStandardMaterial({ color: '#e0a050' })); c.rotation.x = Math.PI / 2; at(c, 0, 0.05, 0); g.add(c); }
  else if (id === 'muffin') { g.add(at(cyl(0.1, 0.08, 0.12, '#e85aa8', 12), 0, 0.06, 0)); g.add(at(sphere(0.12, '#8a5a3a', 12, 8), 0, 0.15, 0)); }
  else { g.add(at(cyl(0.18, 0.18, 0.18, '#fff3c4', 16), 0, 0.09, 0)); g.add(at(cyl(0.19, 0.19, 0.04, '#ff8fb8', 16), 0, 0.19, 0)); g.add(at(sphere(0.04, '#e8463c', 8, 6), 0, 0.23, 0)); }
  if (gf) {
    g.add(at(cyl(0.008, 0.008, 0.3, '#ffffff', 4), 0.16, 0.18, 0));
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshBasicMaterial({ map: signTexture('GF', { bg: '#2fa84f', fg: '#ffffff', w: 128, h: 80, font: 'bold 56px system-ui, sans-serif' }), side: THREE.DoubleSide }));
    at(flag, 0.26, 0.27, 0); g.add(flag);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

const gfBadge = (on) => on ? '<span class="gf-badge">GF</span>' : '';

export class Baeckerei extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#fbf1e0', '#f1e0c4'], accent: '#b8503c', street: 'bakery' });
    this.prefix = 'bk.';
    this.helloKey = 'bk.hello';
    this.planId = 'shop';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      buy: { spot: [COUNTER.x, COUNTER.z + 2.0], watch: [COUNTER.x + 1.2, COUNTER.z + 2.8], buttons: three },
      bake: { spot: [OVEN.x - 1.8, OVEN.z + 2.0], watch: [OVEN.x - 0.6, OVEN.z + 2.8], buttons: () => [{ id: 'recipe', html: '📖 ', key: 'bk.recipes' }] },
      sort: { spot: [SORT.x - 2.2, SORT.z + 0.4], watch: [SORT.x - 2.6, SORT.z + 1.6], buttons: () => [{ id: 'gf', html: '<span class="gf-badge">GF</span> ', key: 'bk.gfbtn' }, { id: 'normal', html: '🧺 ', key: 'bk.normalbtn' }] },
    };
  }

  goal(type) { return type === 'buy' ? 3 : 1; }
  big() { return this.app.profile?.level === 'big'; }

  build() {
    const s = this.scene;
    // Theke mit Glasvitrine: links normale Sachen, rechts das glutenfreie Fach mit grünem Schild
    const c = new THREE.Group(); at(c, COUNTER.x, 0, COUNTER.z); s.add(c);
    c.add(at(rbox(6.0, 1.1, 1.3, '#f6e3c4', 0.1), 0, 0.55, 0));
    c.add(at(rbox(6.1, 0.1, 1.4, '#b8503c', 0.03), 0, 1.13, 0));
    const glass = rbox(5.6, 0.6, 0.08, '#cfefff', 0.02, { transparent: true, opacity: 0.35 }); glass.rotation.x = -0.4; at(glass, 0, 1.45, 0.45); c.add(glass);
    c.add(at(rbox(0.06, 0.6, 1.2, '#2fa84f', 0.02), 1.0, 1.45, 0));
    BAKES.forEach((b, i) => { const m = makeBake(b.id, false); m.scale.setScalar(1.7); at(m, -2.6 + (i % 4) * 0.8, 1.18, -0.2 + Math.floor(i / 4) * 0.4); c.add(m); });
    ['pretzel', 'roll', 'bread', 'muffin'].forEach((id, i) => { const m = makeBake(id, true); m.scale.setScalar(1.7); at(m, 1.4 + (i % 2) * 0.8, 1.18, -0.3 + Math.floor(i / 2) * 0.45); c.add(m); });
    const gfSign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.5), new THREE.MeshStandardMaterial({ map: signTexture(t('bk.gfshelf'), { bg: '#2fa84f', fg: '#ffffff' }), transparent: true }));
    at(gfSign, 1.8, 2.05, 0.1); c.add(gfSign);
    c.add(at(cyl(0.02, 0.02, 0.6, '#ffffff', 4), 1.8, 1.55, 0.05));
    c.traverse(o => { if (o.isMesh) o.userData.station = 'buy'; });
    this.grid.blockRect(COUNTER.x - 3.2, COUNTER.z - 1.8, COUNTER.x + 3.2, COUNTER.z + 0.7, 0.1);
    // Regale an der Wand mit Broten
    for (let i = 0; i < 3; i++) {
      s.add(at(rbox(5.0, 0.1, 0.6, '#c98b4a', 0.02), COUNTER.x, 1.6 + i * 0.7, -5.6));
      for (let k = 0; k < 6; k++) { const m = makeBake(i === 1 ? 'pretzel' : 'bread', false); m.scale.setScalar(1.4); at(m, COUNTER.x - 2.1 + k * 0.85, 1.66 + i * 0.7, -5.55); s.add(m); }
    }
    // Backstube: Teigtisch und großer Ofen
    const ov = new THREE.Group(); at(ov, OVEN.x, 0, OVEN.z); s.add(ov);
    ov.add(at(rbox(2.6, 2.4, 1.4, '#b8503c', 0.15), 0, 1.2, 0));
    ov.add(at(rbox(1.6, 0.9, 0.1, '#3b2f2a', 0.08), 0, 1.2, 0.72));
    this.glow = at(rbox(1.4, 0.7, 0.05, '#ff8f3c', 0.06), 0, 1.2, 0.74); this.glow.material = this.glow.material.clone(); this.glow.material.emissive = new THREE.Color('#ff6a00'); this.glow.material.emissiveIntensity = 0.0; ov.add(this.glow);
    ov.add(at(cyl(0.2, 0.2, 1.4, '#9aa0a6', 10), 0.7, 3.0, -0.2));
    const table = new THREE.Group(); at(table, OVEN.x - 2.6, 0, OVEN.z + 0.2); s.add(table);
    table.add(at(rbox(1.8, 0.1, 1.0, '#e8d0a8', 0.03), 0, 0.95, 0));
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.4, 0.4]) table.add(at(rbox(0.1, 0.9, 0.1, '#c98b4a', 0.02), dx, 0.45, dz));
    this.dough = sphere(0.28, '#f6e7c8', 14, 10); this.dough.scale.y = 0.6; at(this.dough, 0, 1.12, 0); table.add(this.dough);
    this.tray = at(new THREE.Group(), OVEN.x - 0.4, 0, OVEN.z + 1.5); s.add(this.tray);
    this.tray.add(at(rbox(1.4, 0.06, 0.6, '#9aa0a6', 0.02), 0, 0.9, 0));
    for (const dx of [-0.6, 0.6]) this.tray.add(at(rbox(0.06, 0.9, 0.06, '#9aa0a6', 0.02), dx, 0.45, 0));
    [ov, table, this.tray].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'bake'; }));
    this.grid.blockRect(OVEN.x - 3.6, OVEN.z - 0.8, OVEN.x + 1.4, OVEN.z + 0.8, 0.1);
    this.grid.blockRect(OVEN.x - 1.2, OVEN.z + 1.1, OVEN.x + 0.4, OVEN.z + 1.9, 0.1);
    this.baked = [];
    // Sortiertisch mit zwei Körben: grün = glutenfrei, braun = normal
    const st = new THREE.Group(); at(st, SORT.x, 0, SORT.z); s.add(st);
    st.add(at(rbox(1.6, 0.9, 1.0, '#f6e3c4', 0.06), 0, 0.45, 0));
    this.baskets = {};
    for (const [id, dx, col] of [['gf', 1.6, '#2fa84f'], ['normal', 2.9, '#c98b4a']]) {
      const b = at(new THREE.Group(), dx, 0, 0); st.add(b);
      b.add(at(cyl(0.5, 0.4, 0.5, col, 16), 0, 0.25, 0));
      if (id === 'gf') { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map: signTexture('GF', { bg: '#2fa84f', fg: '#ffffff', w: 128, h: 64, font: 'bold 48px system-ui, sans-serif' }) })); at(sg, 0, 0.75, 0.45); b.add(sg); b.add(at(cyl(0.02, 0.02, 0.5, '#ffffff', 4), 0, 0.5, 0.42)); }
      this.baskets[id] = b;
    }
    st.traverse(o => { if (o.isMesh) o.userData.station = 'sort'; });
    this.grid.blockRect(SORT.x - 0.9, SORT.z - 0.6, SORT.x + 3.5, SORT.z + 0.6, 0.1);
    this.sorted = [];
    // Schild
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.0), new THREE.MeshStandardMaterial({ map: signTexture(t('street.bakery'), { bg: '#ffffff', fg: '#b8503c', icon: '🥨' }), transparent: true }));
    at(sign, 3.0, 4.2, -5.75); s.add(sign);
  }

  onEnter() {
    if (this.baker) this.scene.remove(this.baker.group);
    this.baker = staffPerson(this.app); this.baker.position.set(COUNTER.x + 0.5, 0, COUNTER.z - 1.2); this.scene.add(this.baker.group);
    setTimeout(() => this.baker?.wave(), 700);
    this.showOwn();
    this.addLabels([
      ['🛒', 'bk.buy', COUNTER.x - 1.2, 2.8, COUNTER.z, 'buy'],
      ['🔥', 'bk.bake', OVEN.x - 1.2, 3.4, OVEN.z, 'bake'],
      ['🧺', 'bk.sort', SORT.x + 1.4, 1.9, SORT.z, 'sort'],
    ]);
  }

  begin(type) {
    const L = this.party.leader;
    if (type === 'buy') { L.faceTowards(COUNTER.x, COUNTER.z); this.newBuy(); }
    else if (type === 'bake') { L.faceTowards(OVEN.x - 2.6, OVEN.z); this.setTask(''); this.openRecipes(); }
    else { L.faceTowards(SORT.x, SORT.z); this.sortN = 0; this.newSort(); }
  }

  cleanup() {
    this.held?.parent?.remove(this.held); this.held = null;
    this.baked.forEach(o => o.parent?.remove(o)); this.baked = [];
    this.sorted.forEach(o => o.parent?.remove(o)); this.sorted = [];
    this.sortItem?.parent?.remove(this.sortItem); this.sortItem = null;
    this.glow.material.emissiveIntensity = 0;
    this.dough.scale.set(1, 0.6, 1);
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'buy') return this.pickBuy(id, btn);
    if (g.type === 'bake') return this.openRecipes();
    if (g.type === 'sort') return this.sortTo(id, btn);
  }

  // ---------- Einkaufen: Zettel lesen (glutenfrei oder nicht), richtig antippen, Münzen zählen ----------
  newBuy() {
    const g = this.game;
    // manchmal wird genau das gekauft, was man selbst gebacken hat
    const stock = Object.entries(this.app.profile?.bakeStock || {}).filter(([, n]) => n > 0);
    let want = pick(BAKES.slice(0, 4)), gf = Math.random() < 0.5;
    if (stock.length && Math.random() < 0.6) { const [key] = pick(stock); const [id, f] = key.split('_'); want = BAKES.find(b => b.id === id) || want; gf = f === 'gf'; }
    g.want = { id: want.id, gf };
    // Auswahl: das Gesuchte, dasselbe in der anderen Sorte und etwas anderes
    const other = pick(BAKES.filter(b => b.id !== want.id).slice(0, 4));
    const opts = [{ id: want.id, gf }, { id: want.id, gf: !gf }, { id: other.id, gf: Math.random() < 0.5 }].sort(() => Math.random() - 0.5);
    g.opts = opts; g.answer = opts.findIndex(o => o.id === want.id && o.gf === gf);
    const name = raw('bk.i.' + want.id);
    const q = (gf ? raw('bk.gfword') + ' ' : '') + name;
    this.setTask((this.big() ? '' : want.icon + ' ') + q, false);
    if (gf) this.taskEl.insertAdjacentHTML('afterbegin', gfBadge(true) + ' ');
    sayQueue((raw('bk.buyq').replace('{x}', q)).replace(/\|/g, ''));
    this.btnEls.forEach((k, i) => { k.style.background = '#fbf1e0'; k.innerHTML = BAKES.find(b => b.id === opts[i].id).icon + gfBadge(opts[i].gf); });
  }

  pickBuy(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t(g.opts[i].id === g.want.id ? 'bk.lookgf' : 'bs.try')); return; }
    g.busy = true; sfx.pop();
    const app = this.app, p = app.profile;
    const price = BAKES.find(b => b.id === g.want.id).price;
    // bezahlen: Münzen zählen; fehlt etwas, schenkt die Bäckerin den Rest
    const pay = spend(app, Math.min(price, wallet(p)));
    p.pantry = p.pantry || {}; const key = g.want.id + (g.want.gf ? '_gf' : ''); p.pantry[key] = Math.min(9, (p.pantry[key] || 0) + 1);
    const own = (p.bakeStock?.[key] || 0) > 0;
    if (own) { p.bakeStock[key]--; this.showOwn(); }
    app.saveProfile();
    let k = 0;
    const tick = () => {
      if (this.game !== g) return;
      if (k < price) { k++; sfx.coin(k); say(String(k)); setTimeout(tick, 600); return; }
      if (pay < price) chat(t('bk.gift'));
      if (own) chat(t('bk.ownbuy'));
      this.held?.parent?.remove(this.held);
      this.held = makeBake(g.want.id, g.want.gf); this.held.scale.setScalar(1.6);
      const L = this.party.leader; this.held.scale.setScalar(1.3); at(this.held, 0, -0.78, 0.12); L.arms[0].add(this.held);
      this.count(); g.busy = false;
      if (this.game === g) setTimeout(() => { if (this.game === g && !g.busy) this.newBuy(); }, 900);
    };
    tick();
  }

  // ---------- Backstube: Rezept, Zutaten in die Schüssel, kneten, ab in den Ofen ----------
  openRecipes() {
    const g = this.game;
    if (!g || g.busy || this.app.ui.isOpen()) return;
    openBakery(this.app, (id, gf) => this.bakeInOven(id, gf));
  }

  bakeInOven(id, gf) {
    const g = this.game;
    if (!g || this.game?.type !== 'bake') return;
    g.busy = true;
    // Teig vom Tisch roh in den Ofen, dann goldbraun aufs Blech
    const d = this.dough; this.tween(0.5, (k) => { const s = 1 + Math.sin(Math.PI * k) * 0.3; d.scale.set(s, 0.6 / s, s); });
    const raw0 = makeBake(id, false); raw0.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#f6e7c8'); } });
    raw0.scale.setScalar(2); const from = new THREE.Vector3(OVEN.x - 2.6, 1.1, OVEN.z + 0.2), to = new THREE.Vector3(OVEN.x, 1.2, OVEN.z + 0.8);
    this.scene.add(raw0); raw0.position.copy(from); this.baked.push(raw0);
    this.tween(0.8, (k) => { raw0.position.lerpVectors(from, to, ease(k)); raw0.position.y += Math.sin(Math.PI * k) * 0.6; }, () => {
      raw0.visible = false;
      this.tween(2.0, (k) => { this.glow.material.emissiveIntensity = Math.sin(Math.PI * k) * 1.2; }, () => {
        sfx.chime();
        const done = makeBake(id, gf); done.scale.setScalar(2);
        const n = this.baked.filter(o => o.visible).length;
        at(done, OVEN.x - 0.9 + (n % 4) * 0.35, 0.95, OVEN.z + 1.5); this.scene.add(done); this.baked.push(done);
        // kommt in die Theke und kann dort gekauft werden
        const p = this.app.profile; p.bakeStock = p.bakeStock || {};
        const key = id + (gf ? '_gf' : ''); p.bakeStock[key] = Math.min(4, (p.bakeStock[key] || 0) + 1);
        this.app.saveProfile(); this.showOwn();
        chat(t('bk.fresh'));
        this.count(); g.busy = false;
      });
    });
  }

  // Selbst Gebackenes liegt vorne auf der Theke (mit Stern-Schildchen)
  showOwn() {
    this.own?.parent?.remove(this.own);
    const p = this.app.profile, stock = p?.bakeStock || {};
    const g = new THREE.Group(); at(g, COUNTER.x, 0, COUNTER.z); this.scene.add(g); this.own = g;
    let i = 0;
    for (const [key, n] of Object.entries(stock)) for (let k = 0; k < n && i < 8; k++, i++) {
      const [id, gf] = key.split('_');
      const m = makeBake(id, gf === 'gf'); m.scale.setScalar(1.5); at(m, -2.6 + i * 0.62, 1.18, 0.38); g.add(m);
    }
    if (i) {
      const tag = iconSprite('⭐', 0.45); at(tag, -3.2, 1.7, 0.4); g.add(tag);
    }
    g.traverse(o => { if (o.isMesh) o.userData.station = 'buy'; });
  }

  // ---------- Sortieren: hat es das grüne GF-Schild? ----------
  newSort() {
    const g = this.game;
    this.sortItem?.parent?.remove(this.sortItem);
    g.gf = Math.random() < 0.5;
    const b = pick(BAKES);
    this.sortItem = makeBake(b.id, g.gf); this.sortItem.scale.setScalar(2.2);
    at(this.sortItem, SORT.x, 0.92, SORT.z); this.scene.add(this.sortItem);
    this.setTask(raw('bk.sortq'), false);
    if (this.sortN === 0) sayQueue(t('bk.sortq'));
  }

  sortTo(id, btn) {
    const g = this.game;
    if ((id === 'gf') !== g.gf) { sfx.boing(); this.hop(btn); chat(t('bk.lookgf')); return; }
    g.busy = true; sfx.pop();
    const it = this.sortItem; this.sortItem = null; this.sorted.push(it);
    const bp = new THREE.Vector3(); this.baskets[id].getWorldPosition(bp); bp.y = 0.55 + Math.random() * 0.1;
    const from = it.position.clone();
    this.tween(0.6, (k) => { it.position.lerpVectors(from, bp, ease(k)); it.position.y += Math.sin(Math.PI * k) * 0.8; it.scale.setScalar(2.2 - k * 0.8); }, () => {
      this.sortN++;
      this.counterEl.textContent = this.sortN;
      g.busy = false;
      if (this.sortN >= 6) { this.sortN = 0; this.sorted.forEach(o => o.parent?.remove(o)); this.sorted = []; this.count(); }
      if (this.game === g) this.newSort();
    });
  }

  count() {
    const g = this.game;
    if (g && (g.type === 'bake' || g.type === 'sort')) {
      g.count++;
      this.counterEl.textContent = g.type === 'sort' ? this.sortN : g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  updateExtra(dt, time) {
    this.baker?.update(dt, time);
  }
}
