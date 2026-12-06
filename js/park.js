// Der Park: entsteht aus der Baustelle am Straßenende. Enten füttern (zählen), Blumen pflücken
// (Farben, groß: zählen) und einen Drachen steigen lassen (Bewegungsspiel, ohne Stimme).
// Ein Stern pro Station und Besuch. Katzen an der Leine kommen mit.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices } from './toy.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { ROOM } from './markt.js';
import { SportHall } from './sport.js';
import { tbox, groundPlane } from './texturen.js';
import { Antippen } from './antippen.js';

const ease = (k) => k * k * (3 - 2 * k);
const POND = { x: -4.2, z: -2.6, r: 2.3 };
const BED = { x: 4.2, z: -4.0 };
const KITE = { x: 4.4, z: 2.4 };
const FLOWERS = [{ id: 'red', c: '#e8463c' }, { id: 'yellow', c: '#ffd23f' }, { id: 'blue', c: '#3c8ce8' }, { id: 'pink', c: '#ff8fb8' }, { id: 'white', c: '#ffffff' }];

export class Park extends SportHall {
  constructor(app) {
    super(app, { accent: '#45b860', street: 'park' });
    this.prefix = 'pk.';
    this.helloKey = 'pk.hello';
    this.planId = 'walk';
    this.stations = {
      ducks: { spot: [-1.4, 0.2], watch: [-0.4, 1.2], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      flowers: { spot: [4.2, -2.0], watch: [5.6, -1.4], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      kite: { spot: [KITE.x, KITE.z], watch: [KITE.x + 1.4, KITE.z + 0.6], buttons: () => [{ id: 'wind', html: '💨 ', key: 'pk.wind' }] },
    };
  }

  goal(type) { return type === 'kite' ? 5 : type === 'flowers' ? 3 : 2; }

  // Wiese, Hecke, Bäume, Weg
  buildRoom() {
    const s = this.scene;
    s.background = new THREE.Color('#bfe6ff');
    // Wiese als eine Fläche mit gemaltem Gras (vorher 216 Kacheln)
    const lawn = groundPlane(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0, 'grass', '#9fd38a', 4);
    at(lawn, (ROOM.x0 + ROOM.x1) / 2, 0, (ROOM.z0 + ROOM.z1) / 2); lawn.userData.floor = true; s.add(lawn);
    // Hecke ringsum, links vorne das Tor
    for (let x = ROOM.x0; x < ROOM.x1; x += 1.2) s.add(at(rbox(1.2, 0.9, 0.6, '#3f9a52', 0.25), x + 0.6, 0.45, ROOM.z0 - 0.3));
    for (let z = ROOM.z0; z < ROOM.z1; z += 1.2) { s.add(at(rbox(0.6, 0.9, 1.2, '#3f9a52', 0.25), ROOM.x1 + 0.3, 0.45, z + 0.6)); if (z < 2.8 || z > 4.8) s.add(at(rbox(0.6, 0.9, 1.2, '#3f9a52', 0.25), ROOM.x0 - 0.3, 0.45, z + 0.6)); }
    this.doorPivot = at(new THREE.Group(), ROOM.x0 + 0.15, 0, 4.6); s.add(this.doorPivot);
    const gate = rbox(0.14, 1.1, 1.6, '#2f6b4f', 0.06); at(gate, 0, 0.65, -0.8); gate.userData.exit = true; this.doorPivot.add(gate);
    // Kiesweg
    for (let i = 0; i < 14; i++) { const p = tbox(1.2, 0.05, 1.2, 'gravel', '#e6ddd0', 1.2, 0.04, 'xz'); at(p, ROOM.x0 + 1 + i * 1.0, 0.02, 3.9 - Math.sin(i * 0.4) * 0.4); if (i === 0) p.userData.exit = true; s.add(p); }
    // Bäume und Bänke
    for (const [x, z, sc] of [[-8, -5, 1.2], [8, -5.2, 1.0], [-1.2, -5.3, 0.9], [8.1, 4.8, 1.1], [-7.8, 0.8, 0.9]]) {
      s.add(at(cyl(0.25 * sc, 0.3 * sc, 2.0 * sc, '#8a5a3a', 10), x, sc, z));
      for (let i = 0; i < 4; i++) s.add(at(sphere(0.9 * sc, pick(['#45b860', '#3f9a52', '#5cc26e']), 14, 10), x + rand(-0.4, 0.4), 2.4 * sc + i * 0.35, z + rand(-0.3, 0.3)));
      this.grid.blockCircle(x, z, 0.6);
    }
    // Büsche: antippen, ein Vogel fliegt heraus; Schmetterlinge (js/antippen.js)
    this.pokes = new Antippen(s);
    for (const [bx, bz] of [[4, -5.3], [-4.6, -5.3], [8.3, 1.6], [3, 5.6], [-8.2, -3]]) { this.pokes.addBush(bx, bz, { scale: 0.85, pot: false }); this.grid.blockCircle(bx, bz, 0.6); }
    for (const bx of [-0.4, 6.4]) {
      const b = new THREE.Group(); at(b, bx, 0, 5.4); s.add(b);
      b.add(at(rbox(2.2, 0.15, 0.6, '#c98b4a', 0.05), 0, 0.55, 0)); b.add(at(rbox(2.2, 0.5, 0.1, '#c98b4a', 0.05), 0, 0.9, 0.28));
      for (const sx of [-0.9, 0.9]) b.add(at(rbox(0.12, 0.55, 0.5, '#4a4f5c', 0.03), sx, 0.27, 0));
      this.grid.blockRect(bx - 1.2, 5.0, bx + 1.2, 5.8, 0);
    }
  }

  build() {
    const s = this.scene;
    // Teich mit Enten
    const pond = cyl(POND.r, POND.r, 0.08, '#8fd0ff', 32); pond.scale.z = 0.7; at(pond, POND.x, 0.05, POND.z); s.add(pond);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(POND.r, 0.14, 8, 32), new THREE.MeshStandardMaterial({ color: '#b8c2cc' })); rim.rotation.x = Math.PI / 2; rim.scale.y = 0.7; at(rim, POND.x, 0.1, POND.z); s.add(rim);
    for (const [dx, dz] of [[-1.2, -0.9], [1.5, 0.6]]) { const lily = cyl(0.3, 0.3, 0.03, '#45b860', 12); at(lily, POND.x + dx, 0.11, POND.z + dz); s.add(lily); }
    [pond, rim].forEach(o => { o.userData.station = 'ducks'; });
    this.grid.blockCircle(POND.x, POND.z, POND.r + 0.2);
    this.ducks = [];
    for (let i = 0; i < 4; i++) {
      const d = new THREE.Group();
      const body = sphere(0.26, i ? '#f4f0e6' : '#ffd23f', 12, 10); body.scale.set(1.3, 0.8, 1); d.add(body);
      const head = sphere(0.15, i ? '#3f9a52' : '#ffd23f', 10, 8); at(head, 0.26, 0.2, 0); d.add(head);
      const beak = rbox(0.12, 0.05, 0.08, '#ff8f3c', 0.02); at(beak, 0.42, 0.18, 0); d.add(beak);
      d.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.station = 'ducks'; } });
      const a = i * Math.PI / 2;
      d.userData.duck = { a, r: 1.2 + (i % 2) * 0.5, sp: 0.25 + i * 0.05, target: null };
      at(d, POND.x, 0.18, POND.z); s.add(d); this.ducks.push(d);
    }
    this.crumbs = [];
    // Blumenbeet
    const bed = rbox(4.6, 0.2, 1.6, '#a0603a', 0.06); at(bed, BED.x, 0.1, BED.z); bed.userData.station = 'flowers'; s.add(bed);
    this.flowerMeshes = [];
    for (let i = 0; i < 10; i++) {
      const f = FLOWERS[i % FLOWERS.length];
      const g = new THREE.Group(); at(g, BED.x - 2.0 + i * 0.45, 0.2, BED.z + (i % 2 ? 0.35 : -0.35)); s.add(g);
      g.add(at(cyl(0.03, 0.03, 0.5, '#45b860', 5), 0, 0.25, 0));
      for (let k = 0; k < 5; k++) { const pt = sphere(0.09, f.c, 8, 6); at(pt, Math.cos(k * 1.26) * 0.1, 0.55, Math.sin(k * 1.26) * 0.1); g.add(pt); }
      g.add(at(sphere(0.06, '#ffb21e', 8, 6), 0, 0.57, 0));
      g.traverse(o => { if (o.isMesh) o.userData.station = 'flowers'; });
      g.userData.color = f.id; this.flowerMeshes.push(g);
    }
    this.grid.blockRect(BED.x - 2.4, BED.z - 0.9, BED.x + 2.4, BED.z + 0.9, 0.1);
    // Drachen auf der Wiese
    this.kite = new THREE.Group(); s.add(this.kite);
    const sail = new THREE.Mesh(new THREE.CircleGeometry(0.6, 4), new THREE.MeshStandardMaterial({ color: '#e8463c', side: THREE.DoubleSide })); sail.scale.y = 1.4; this.kite.add(sail);
    const cross = rbox(0.05, 1.6, 0.05, '#ffd23f', 0.01); this.kite.add(cross);
    for (let i = 0; i < 4; i++) this.kite.add(at(rbox(0.18, 0.1, 0.02, ['#3c8ce8', '#ffd23f', '#45b860', '#ff8fb8'][i], 0.01), 0, -1.0 - i * 0.3, 0));
    this.kite.traverse(o => { if (o.isMesh) o.userData.station = 'kite'; });
    this.kiteH = 0.6; at(this.kite, KITE.x + 1.0, 0.6, KITE.z - 1.0);
    this.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#555' }));
    s.add(this.string);
  }

  onEnter() {
    this.addLabels([
      ['🦆', 'pk.ducks', POND.x, 2.2, POND.z, 'ducks'],
      ['🌷', 'pk.flowers', BED.x, 2.0, BED.z, 'flowers'],
      ['🪁', 'pk.kite', KITE.x + 1.0, 3.4, KITE.z - 1.0, 'kite'],
    ]);
  }

  begin(type) {
    const L = this.party.leader;
    if (type === 'ducks') { L.faceTowards(POND.x, POND.z); this.newDucks(); }
    else if (type === 'flowers') { L.faceTowards(BED.x, BED.z); this.picked = 0; this.newFlower(); }
    else if (type === 'kite') { L.faceTowards(KITE.x + 1, KITE.z - 3); L.setPose('hold'); this.setTask(''); }
  }

  cleanup() {
    this.crumbs.forEach(c => this.scene.remove(c)); this.crumbs = [];
    this.ducks.forEach(d => { d.userData.duck.target = null; });
    this.flowerMeshes.forEach(f => { f.visible = true; });
    this.bunch?.parent?.remove(this.bunch); this.bunch = null;
    this.kiteH = 0.6;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'ducks') return this.pickDucks(id, btn);
    if (g.type === 'flowers') return this.pickFlower(id, btn);
    if (g.type === 'kite') return this.wind();
  }

  tapStation(ud) {
    if (this.game?.type === 'kite') this.wind();
  }

  setDots(n) {
    this.taskEl.innerHTML = '';
    const d = document.createElement('div'); d.className = 'bs-dots';
    for (let i = 0; i < n; i++) d.appendChild(Object.assign(document.createElement('span'), { textContent: '●' }));
    this.taskEl.appendChild(d);
  }

  // ---------- Enten füttern: so viele Brotkrumen werfen, wie Punkte da sind ----------
  newDucks() {
    const g = this.game;
    let answer;
    if (this.big()) {
      const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 3);
      answer = a + b; this.setTask(`🍞 ${a} + ${b} = ?`, false);
      sayQueue(t('pk.sumq') + ' ' + `${a} ${t('sc.plus')} ${b}?`);
    } else {
      answer = 1 + Math.floor(Math.random() * 5); this.setDots(answer);
      sayQueue(t('pk.duckq'));
    }
    const labels = answerChoices(answer);
    g.answer = labels.indexOf(answer); g.n = answer;
    this.btnEls.forEach((k, i) => { k.style.background = '#f6e3b4'; k.textContent = String(labels[i]); });
  }

  big() { return this.app.profile?.level === 'big'; }

  pickDucks(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    let k = 0;
    const L = this.party.leader;
    const next = () => {
      if (this.game !== g) return;
      if (k >= g.n) { this.count(); setTimeout(() => { g.busy = false; if (this.game === g) this.newDucks(); }, 1600); return; }
      k++;
      L.wave(0.3);
      const c = sphere(0.08, '#d9a35a', 8, 6); this.scene.add(c); this.crumbs.push(c);
      const from = new THREE.Vector3(L.position.x, 1.2, L.position.z);
      const to = new THREE.Vector3(POND.x + rand(-1.2, 1.2), 0.14, POND.z + rand(-0.8, 0.8));
      this.tween(0.6, (q) => { c.position.lerpVectors(from, to, q); c.position.y += Math.sin(Math.PI * q) * 1.0; }, () => {
        const d = pick(this.ducks); d.userData.duck.target = { p: to, crumb: c };
        say(String(k));
        setTimeout(next, 700);
      });
    };
    next();
  }

  // ---------- Blumen pflücken ----------
  newFlower() {
    const g = this.game;
    // nachpflanzen, sobald weniger als drei Farben übrig sind
    const left = new Set(this.flowerMeshes.filter(f => f.visible).map(f => f.userData.color));
    if (left.size < 3) this.flowerMeshes.forEach(f => { f.visible = true; });
    const cols = [...new Set(this.flowerMeshes.filter(f => f.visible).map(f => f.userData.color))].sort(() => Math.random() - 0.5).slice(0, 3);
    g.cols = cols; g.answer = Math.floor(Math.random() * 3);
    const want = cols[g.answer];
    this.setTask(raw('pk.flowerq').replace('{c}', raw('pk.c.' + want)));
    this.btnEls.forEach((k, i) => { k.style.background = FLOWERS.find(f => f.id === cols[i]).c; k.textContent = '🌸'; });
  }

  pickFlower(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const f = this.flowerMeshes.find(m => m.visible && m.userData.color === g.cols[i]);
    if (f) {
      f.visible = false;
      // Strauß in der Hand wächst
      const L = this.party.leader;
      if (!this.bunch) { this.bunch = new THREE.Group(); at(this.bunch, 0, -0.85, 0.12); L.arms[0].add(this.bunch); }
      const n = this.bunch.children.length;
      this.bunch.add(at(sphere(0.07, FLOWERS.find(x => x.id === g.cols[i]).c, 8, 6), Math.cos(n * 2.1) * 0.07, 0.08 + (n % 3) * 0.03, Math.sin(n * 2.1) * 0.07));
    }
    setTimeout(() => { g.busy = false; if (this.game === g) { this.count(); if (this.game === g) this.newFlower(); } }, 600);
  }

  // ---------- Drachen: jeder Windstoß lässt ihn höher steigen (ohne Stimme) ----------
  wind() {
    const g = this.game;
    sfx.pop();
    const from = this.kiteH, to = Math.min(6.5, from + 1.1);
    this.tween(0.8, (k) => { this.kiteH = from + (to - from) * ease(k); });
    this.count();
    if (g.count >= this.goal('kite')) setTimeout(() => { if (this.game === g) this.tween(2.5, (k) => { this.kiteH = to - (to - 3) * ease(k); }); }, 1500);
  }

  // Zählen beim Drachen ohne Stimme
  count() {
    if (this.game?.type === 'kite') {
      const g = this.game; g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal('kite')) this.reward();
      return;
    }
    super.count();
  }

  updateExtra(dt, time) {
    for (const d of this.ducks) {
      const u = d.userData.duck;
      if (u.target) {
        const p = u.target.p, dx = p.x - d.position.x, dz = p.z - d.position.z, dist = Math.hypot(dx, dz);
        if (dist < 0.25) { this.scene.remove(u.target.crumb); this.crumbs = this.crumbs.filter(c => c !== u.target.crumb); u.target = null; sfx.munch(); continue; }
        d.position.x += dx / dist * dt * 1.4; d.position.z += dz / dist * dt * 1.4;
        d.rotation.y = Math.atan2(-dz, dx);
        u.a = Math.atan2((d.position.z - POND.z) / 0.7, d.position.x - POND.x);
        u.r = Math.min(1.8, Math.hypot(d.position.x - POND.x, (d.position.z - POND.z) / 0.7));
      } else {
        u.a += dt * u.sp;
        d.position.x = POND.x + Math.cos(u.a) * u.r; d.position.z = POND.z + Math.sin(u.a) * u.r * 0.7;
        d.rotation.y = -u.a - Math.PI / 2;
      }
      d.position.y = 0.18 + Math.sin(time * 3 + u.sp * 10) * 0.02;
    }
    // Drachen schwebt über der Figur in der Luft
    const L = this.party?.leader;
    const flying = this.game?.type === 'kite';
    const base = flying ? L.position : new THREE.Vector3(KITE.x, 0, KITE.z);
    const h = flying ? this.kiteH : 0.6;
    this.kite.position.set(base.x + 1.2 + Math.sin(time * 1.3) * 0.3, flying ? h + 1.2 : 0.25, base.z - 1.6 - h * 0.4);
    this.kite.rotation.set(flying ? -0.3 : -Math.PI / 2, 0, Math.sin(time * 2) * 0.2);
    this.string.visible = flying;
    if (flying) {
      const pos = this.string.geometry.attributes.position;
      pos.setXYZ(0, L.position.x + 0.3, 1.0, L.position.z); pos.setXYZ(1, this.kite.position.x, this.kite.position.y - 0.6, this.kite.position.z);
      pos.needsUpdate = true;
    }
  }
}
