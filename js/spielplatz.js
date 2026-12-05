// Der Spielplatz im Hinterhof: Rutsche, Schaukel, Wippe und Bälle werfen.
// Kleine Spiele ohne Verlieren: man zählt mit, und wer mag, bekommt ab und zu einen Stern.
import { planDone } from './tagesplan.js';
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, clamp, pick } from './toy.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { ShopRoom, ROOM } from './markt.js';

// Wo die Spielgeräte stehen
const SLIDE = { x: -5.2, z: -4.0, top: 2.2 };
const SWING = { x: 0.9, z: -4.4, top: 3.4, seats: [-0.9, 0.9] };
const SAW = { x: 5.8, z: -4.0, len: 4.4 };
const THROW = { spot: new THREE.Vector3(4.6, 0, 4.2), buckets: [
  { id: 'red', x: 2.6, z: 1.2, color: '#e8463c' },
  { id: 'blue', x: 4.6, z: 1.2, color: '#3c8ce8' },
  { id: 'yellow', x: 6.6, z: 1.2, color: '#ffc93c' },
] };
const GOAL = { slide: 3, swing: 5, seesaw: 6 };   // ab hier gibt es einen Stern (einmal pro Besuch)

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const ease = (k) => k * k * (3 - 2 * k);

export class Spielplatz extends ShopRoom {
  constructor(app) {
    super(app, { accent: '#45b860', street: 'playground' });
    this.tweens = [];
  }

  // draußen statt Laden: Rasen, Holzzaun, Gartentor
  buildRoom() {
    const s = this.scene;
    s.background = new THREE.Color('#bfe6ff');
    for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) {
      const tile = rbox(1, 0.2, 1, (i + j) % 2 ? '#9fd38a' : '#93ca7e', 0.02);
      at(tile, ROOM.x0 + 0.5 + i, -0.1, ROOM.z0 + 0.5 + j); tile.userData.floor = true; s.add(tile);
    }
    // Zaun ringsum, links vorne ist das Tor
    const wood = '#c98b4a';
    const post = (x, z) => { const p = rbox(0.18, 1.2, 0.18, wood, 0.05); at(p, x, 0.6, z); s.add(p); };
    for (let x = ROOM.x0; x <= ROOM.x1; x += 1.5) post(x, ROOM.z0 - 0.1);
    for (let z = ROOM.z0; z <= ROOM.z1; z += 1.5) { post(ROOM.x1 + 0.1, z); if (z < 2.9 || z > 4.7) post(ROOM.x0 - 0.1, z); }
    for (const y of [0.45, 0.95]) {
      const back = rbox(18.2, 0.12, 0.08, wood, 0.03); at(back, 0, y, ROOM.z0 - 0.1); s.add(back);
      const right = rbox(0.08, 0.12, 12.2, wood, 0.03); at(right, ROOM.x1 + 0.1, y, 0); s.add(right);
      const l1 = rbox(0.08, 0.12, 9.0, wood, 0.03); at(l1, ROOM.x0 - 0.1, y, -1.5); s.add(l1);
      const l2 = rbox(0.08, 0.12, 1.3, wood, 0.03); at(l2, ROOM.x0 - 0.1, y, 5.35); s.add(l2);
    }
    // Gartentor am Scharnier (gleiche Stelle wie die Ladentür)
    this.doorPivot = at(new THREE.Group(), ROOM.x0 + 0.15, 0, 4.6); s.add(this.doorPivot);
    const gate = rbox(0.14, 1.1, 1.6, '#e85a8a', 0.06); at(gate, 0, 0.65, -0.8); this.doorPivot.add(gate);
    gate.userData.exit = true;
    const path = rbox(1.6, 0.06, 1.8, '#e6ddd0', 0.03); at(path, ROOM.x0 + 1, 0.03, 3.8); path.userData.exit = true; s.add(path);
    // Häuser hinter dem Hof
    [['#f4ead2', -11], ['#e8e2f2', -3], ['#f8e1ec', 5], ['#f6e7a8', 12]].forEach(([c, x]) => {
      const hs = rbox(7.6, 9, 2, c, 0.1); at(hs, x, 4.5, -10); s.add(hs);
      for (const wx of [-2.2, 0, 2.2]) for (const wy of [2.5, 5, 7.5]) { const w = rbox(1, 1.4, 0.1, '#9fd3f0', 0.05); at(w, x + wx, wy, -8.95); s.add(w); }
    });
    // Bäume
    for (const [x, z] of [[8.0, -5.2], [-8.2, -5.3], [8.1, 5.0]]) {
      s.add(at(cyl(0.25, 0.3, 2.0, '#8a5a3a', 10), x, 1.0, z));
      for (let i = 0; i < 4; i++) s.add(at(sphere(0.9, '#45b860', 14, 10), x + rand(-0.4, 0.4), 2.4 + i * 0.35, z + rand(-0.3, 0.3)));
      this.grid.blockCircle(x, z, 0.6);
    }
  }

  build() {
    const s = this.scene;
    // Rutsche: Leiter links, Podest, Rutschbahn nach rechts
    const sl = new THREE.Group(); s.add(sl);
    const px = SLIDE.x - 0.8, top = SLIDE.top;
    for (const dz of [-0.55, 0.55]) for (const dx of [-0.55, 0.55]) sl.add(at(cyl(0.08, 0.08, top + 1.0, '#3c8ce8', 8), px + dx, (top + 1.0) / 2, SLIDE.z + dz));
    sl.add(at(rbox(1.3, 0.15, 1.3, '#ffd23f', 0.05), px, top, SLIDE.z));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.8, 4), new THREE.MeshStandardMaterial({ color: '#e8463c', roughness: 0.6 })); roof.rotation.y = Math.PI / 4; at(roof, px, top + 1.4, SLIDE.z); sl.add(roof);
    for (let i = 1; i < 6; i++) sl.add(at(rbox(0.1, 0.07, 1.0, '#ffffff', 0.02), px - 0.75, i * top / 6, SLIDE.z));
    for (const dz of [-0.5, 0.5]) sl.add(at(rbox(0.08, top + 0.2, 0.08, '#ffffff', 0.02), px - 0.75, (top + 0.2) / 2, SLIDE.z + dz));
    const len = Math.hypot(3.6, top - 0.3), ang = Math.atan2(top - 0.3, 3.6);
    const bahn = rbox(len, 0.1, 0.9, '#ff8f3c', 0.04); bahn.rotation.z = -ang; at(bahn, px + 0.6 + 1.8, (top + 0.3) / 2, SLIDE.z); sl.add(bahn);
    for (const dz of [-0.47, 0.47]) { const rim = rbox(len, 0.22, 0.06, '#ff5d8f', 0.03); rim.rotation.z = -ang; at(rim, px + 2.4, (top + 0.3) / 2 + 0.1, SLIDE.z + dz); sl.add(rim); }
    sl.traverse(o => { if (o.isMesh) { o.userData.station = 'slide'; o.castShadow = true; } });
    this.grid.blockRect(px - 0.9, SLIDE.z - 0.75, px + 4.4, SLIDE.z + 0.75, 0.2);

    // Schaukel mit zwei Sitzen
    const sw = new THREE.Group(); s.add(sw);
    for (const dx of [-1.4, 3.2]) for (const dz of [-0.6, 0.6]) { const leg = cyl(0.09, 0.09, SWING.top + 0.3, '#8a5a3a', 8); leg.rotation.x = dz > 0 ? -0.18 : 0.18; at(leg, SWING.x + dx - 0.9, (SWING.top) / 2, SWING.z + dz * 0.95); sw.add(leg); }
    const bar = cyl(0.1, 0.1, 4.8, '#8a5a3a', 10); bar.rotation.z = Math.PI / 2; at(bar, SWING.x + 0.0, SWING.top, SWING.z); sw.add(bar);
    this.swingSeats = SWING.seats.map(dx => {
      const pivot = at(new THREE.Group(), SWING.x + dx, SWING.top, SWING.z); sw.add(pivot);
      for (const sx of [-0.35, 0.35]) pivot.add(at(cyl(0.025, 0.025, SWING.top - 0.65, '#555', 6), sx, -(SWING.top - 0.65) / 2, 0));
      const seat = at(new THREE.Group(), 0, -(SWING.top - 0.65), 0); pivot.add(seat);
      seat.add(at(rbox(0.9, 0.1, 0.5, '#e8463c', 0.04), 0, 0, 0));
      return { pivot, seat, a: 0, v: 0, amp: 0 };
    });
    sw.traverse(o => { if (o.isMesh) { o.userData.station = 'swing'; o.castShadow = true; } });
    this.grid.blockRect(SWING.x - 2.4, SWING.z - 0.9, SWING.x + 2.4, SWING.z + 0.9, 0.2);

    // Wippe
    const saw = new THREE.Group(); s.add(saw);
    saw.add(at(rbox(0.5, 0.6, 0.5, '#3c8ce8', 0.08), SAW.x, 0.3, SAW.z));
    this.sawBeam = at(new THREE.Group(), SAW.x, 0.62, SAW.z); saw.add(this.sawBeam);
    this.sawBeam.add(at(rbox(SAW.len, 0.12, 0.5, '#ffd23f', 0.04), 0, 0.06, 0));
    for (const sx of [-1, 1]) {
      this.sawBeam.add(at(rbox(0.5, 0.08, 0.6, '#e8463c', 0.04), sx * 1.9, 0.14, 0));
      this.sawBeam.add(at(cyl(0.05, 0.05, 0.5, '#555', 6), sx * 1.55, 0.4, 0));
    }
    this.sawTilt = 0.15; this.sawTarget = 0.15; this.sawBeam.rotation.z = this.sawTilt;
    saw.traverse(o => { if (o.isMesh) { o.userData.station = 'seesaw'; o.castShadow = true; } });
    this.grid.blockRect(SAW.x - 2.4, SAW.z - 0.5, SAW.x + 2.4, SAW.z + 0.5, 0.2);

    // Eimer zum Werfen
    for (const b of THROW.buckets) {
      const g = new THREE.Group(); at(g, b.x, 0, b.z); s.add(g);
      g.add(at(cyl(0.6, 0.45, 0.8, b.color, 20), 0, 0.4, 0));
      g.add(at(cyl(0.5, 0.5, 0.02, '#3b2f2a', 20), 0, 0.81, 0));
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#777' })); at(handle, 0, 0.8, 0); g.add(handle);
      g.traverse(o => { if (o.isMesh) { o.userData.bucket = b.id; o.castShadow = true; } });
      // unsichtbare, größere Trefferfläche: der Eimer lässt sich auch mit kleinen Fingern gut antippen
      const hitArea = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      at(hitArea, 0, 0.9, 0); hitArea.userData.bucket = b.id; g.add(hitArea);
      b.group = g; b.balls = 0;
      this.grid.blockCircle(b.x, b.z, 0.7);
    }
    // Ballkorb
    const basket = cyl(0.55, 0.45, 0.5, '#c98b4a', 16); at(basket, 3.2, 0.25, 4.8); s.add(basket);
    ['#ff5d8f', '#3c8ce8', '#ffd23f', '#45b860', '#ff8f3c'].forEach((c, i) => s.add(at(sphere(0.18, c), 3.0 + (i % 3) * 0.2, 0.55 + Math.floor(i / 3) * 0.12, 4.75 + (i % 2) * 0.1)));
    this.grid.blockCircle(3.2, 4.8, 0.6);

    // Sandkasten und Bank als Deko
    const sand = rbox(3.2, 0.25, 2.4, '#f2dca0', 0.05); at(sand, -4.6, 0.12, 1.8); s.add(sand);
    for (const [w, d, x, z] of [[3.4, 0.2, -4.6, 0.6], [3.4, 0.2, -4.6, 3.0], [0.2, 2.6, -6.3, 1.8], [0.2, 2.6, -2.9, 1.8]]) s.add(at(rbox(w, 0.35, d, '#c98b4a', 0.05), x, 0.17, z));
    s.add(at(cyl(0.22, 0.17, 0.35, '#3c8ce8', 12), -5.2, 0.4, 1.6));
    s.add(at(cyl(0.3, 0.3, 0.12, '#ff5d8f', 12), -3.9, 0.3, 2.1));
    this.grid.blockRect(-6.4, 0.5, -2.8, 3.1, 0.1);
    const bench = rbox(2.4, 0.15, 0.6, '#c98b4a', 0.05); at(bench, -0.5, 0.55, 5.2); s.add(bench);
    for (const dx of [-1, 1]) s.add(at(rbox(0.15, 0.5, 0.5, '#8a5a3a', 0.03), -0.5 + dx, 0.25, 5.2));
    s.add(at(rbox(2.4, 0.5, 0.1, '#c98b4a', 0.05), -0.5, 0.9, 5.5));
    this.grid.blockRect(-1.8, 4.8, 0.8, 5.7, 0.1);
  }

  enter() {
    const app = this.app;
    this.enterRoom();
    this.stars = {};
    const add = (icon, key, x, y, z, fn) => {
      const a = new THREE.Object3D(); a.position.set(x, y, z); this.scene.add(a);
      this.labels.push(app.labels.add(app.ui.signLabel(icon, key, fn), a));
    };
    add('🛝', 'pg.slide', SLIDE.x, 4.4, SLIDE.z, () => this.start('slide'));
    add('🎠', 'pg.swing', SWING.x, 4.4, SWING.z, () => this.start('swing'));
    add('⚖️', 'pg.seesaw', SAW.x, 2.2, SAW.z, () => this.start('seesaw'));
    add('⚽', 'pg.throw', 3.2, 1.6, 4.8, () => this.start('throw'));
    setTimeout(() => { if (this.app.current === this) chat(t('pg.hello')); }, 500);
  }

  exit() { this.endGame(true); this.exitRoom(); }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (this.game) {
      if (ud.bucket && this.game.type === 'throw') this.throwBall(ud.bucket);
      else if (ud.station === this.game.type) this.action();
      return;
    }
    if (ud.station) return this.start(ud.station);
    if (ud.bucket) return this.start('throw');
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  goExit() { if (this.game) this.endGame(); super.goExit(); }

  tween(dur, fn, done) { this.tweens.push({ t: 0, dur, fn, done }); }

  // ---------- Spiel starten und beenden ----------
  start(type) {
    if (this.game) { if (this.game.type === type) return; this.endGame(); }
    sfx.tap();
    chat(t('pg.' + type));
    const members = this.party.members, L = this.party.leader;
    const spots = {
      slide: [SLIDE.x - 2.4, SLIDE.z + 0.2],
      swing: [SWING.x + 0.4, SWING.z + 2.0],
      seesaw: [SAW.x, SAW.z + 1.6],
      throw: [THROW.spot.x, THROW.spot.z],
    };
    const [x, z] = spots[type];
    // erst im nächsten Bild loslegen: die Begleitung wird sonst im selben Schritt noch mitgezogen
    this.walk(x, z, () => this.tween(0, () => {}, () => {
      if (this.game) return;
      this.game = { type, count: 0, members };
      // die Begleitung kommt mit und bleibt in der Nähe stehen
      members.slice(1).forEach((m, i) => m.walkTo(this.grid.find(m.position, new THREE.Vector3(x + 0.9 + i * 0.5, 0, z + 0.4))));
      this.showBar(type);
      if (type === 'swing') this.sitOnSwings();
      if (type === 'seesaw') this.sitOnSeesaw();
      if (type === 'throw') { L.faceTowards(4.6, 1.2); this.newThrowTask(); }
      if (type === 'slide') this.action();
    }));
  }

  endGame(silent) {
    const g = this.game;
    if (!g) return;
    this.game = null;
    this.tweens = [];
    this.bar?.remove(); this.bar = null;
    // alle wieder auf den Boden stellen
    g.members.forEach((m, i) => {
      if (m.group.parent !== this.party.group) {
        const wp = new THREE.Vector3(); m.group.getWorldPosition(wp);
        m.group.parent?.remove(m.group); this.party.group.add(m.group);
        m.position.set(wp.x, 0, wp.z + (g.type === 'swing' ? 1.2 : 0.9));
        m.group.rotation.set(0, m.facing, 0);
      }
      m.position.y = 0; m.setPose('stand'); m.sitHeight = undefined; m.stop();
    });
    for (const s of this.swingSeats) { s.a = 0; s.v = 0; s.amp = 0; s.pivot.rotation.x = 0; }
    if (this.sawCat) { this.sawBeam.remove(this.sawCat.group); this.sawCat = null; }
    for (const b of THROW.buckets) { b.group.children.filter(o => o.userData.ball).forEach(o => b.group.remove(o)); b.balls = 0; }
    this.flying?.forEach(f => this.scene.remove(f)); this.flying = [];
    if (!silent) sfx.pop();
  }

  // Leiste unten mit Zähler und großen Knöpfen
  showBar(type) {
    this.bar?.remove();
    const bar = h('div', 'pg-bar');
    const title = h('div', 'pg-title'); const name = wordEl('pg.' + type, { cls: 'small' }); name.classList.add('pg-name'); title.appendChild(name);
    this.counterEl = h('div', 'pg-count', '0');
    const btns = h('div', 'pg-btns');
    if (type === 'throw') {
      this.taskEl = h('div', 'pg-task');
      title.appendChild(this.taskEl);
      // geworfen wird durch Antippen des Eimers selbst (keine Knöpfe unten)
    } else {
      const go = h('button', 'big-btn pg-go');
      go.appendChild(wordEl('pg.go.' + type, { cls: 'small' }));
      onTap(go, () => this.action());
      btns.appendChild(go);
    }
    const done = h('button', 'big-btn play', '✔ ');
    done.appendChild(wordEl('cs.done', { cls: 'small' }));
    onTap(done, () => this.endGame());
    btns.appendChild(done);
    bar.append(title, this.counterEl, btns);
    document.body.appendChild(bar);
    this.bar = bar;
  }

  count() {
    const g = this.game;
    g.count++;
    this.counterEl.textContent = g.count;
    this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
    chat(String(g.count));
    if (GOAL[g.type] && g.count === GOAL[g.type]) this.reward();
  }

  reward() {
    const g = this.game, app = this.app, p = app.profile;
    planDone(app, 'sport');
    sfx.chime();
    app.ui.confetti(this.counterEl, ['⭐', '✨', '💖']);
    if (!this.stars[g.type]) {
      this.stars[g.type] = true;
      p.coins += 1; app.ui.setCoins(p.coins); app.ui.flyCoins(1); app.saveProfile();
      chatQ(t('pg.great') + ' ' + t('pg.star'));
    } else chatQ(t('pg.great'));
  }

  // ---------- die einzelnen Spiele ----------
  action() {
    const g = this.game;
    if (!g) return;
    if (g.type === 'swing') {
      sfx.pop();
      for (const s of this.swingSeats) if (s.rider) s.amp = Math.min(0.85, s.amp + 0.14);
      this.party.leader.wave(0.6);
    } else if (g.type === 'seesaw') {
      sfx.pop();
      this.sawTarget = -this.sawTarget;
      this.count();
    } else if (g.type === 'slide') {
      if (g.sliding) return;
      g.sliding = true;
      const m = g.members[g.count % g.members.length];
      this.slideDown(m, () => { g.sliding = false; });
    }
  }

  slideDown(m, done) {
    const px = SLIDE.x - 0.8, z = SLIDE.z, top = SLIDE.top;
    const ladder = new THREE.Vector3(px - 1.2, 0, z);
    m.walkTo(this.grid.find(m.position, new THREE.Vector3(px - 1.6, 0, z + 1.0)).concat([ladder]), () => {
      if (!this.game) return;
      m.targetFacing = Math.PI / 2;
      sfx.step();
      // Leiter hoch
      this.tween(1.3, (k) => { m.position.x = ladder.x + k * 1.2; m.position.y = ease(k) * top; }, () => {
        m.setPose('sit'); m.sitHeight = 0.72 * m.scale + 0.06;
        chat(t('pg.wii'));
        // Rutschbahn runter
        this.tween(1.1, (k) => { const e = k * k; m.position.x = px + 0.6 + e * 3.6; m.position.y = top - e * (top - 0.3); }, () => {
          m.position.y = 0; m.position.x += 0.5; m.setPose('stand'); m.sitHeight = undefined; m.jump();
          sfx.chime();
          this.count();
          done();
        });
      });
    });
  }

  sitOnSwings() {
    const g = this.game;
    g.members.forEach((m, i) => {
      const s = this.swingSeats[i];
      if (!s) return;
      m.stop();
      m.group.parent?.remove(m.group); s.seat.add(m.group);
      m.position.set(0, -0.65, 0.05); m.facing = m.targetFacing = 0; m.group.rotation.set(0, 0, 0);
      m.setPose('sit'); m.sitHeight = 0.7;
      s.rider = m; s.amp = 0.15;
    });
  }

  sitOnSeesaw() {
    const g = this.game;
    const seat = (m, side) => {
      m.stop();
      m.group.parent?.remove(m.group); this.sawBeam.add(m.group);
      m.position.set(side * 1.9, -0.5, 0); m.facing = m.targetFacing = side < 0 ? Math.PI / 2 : -Math.PI / 2; m.group.rotation.set(0, m.facing, 0);
      m.setPose('sit'); m.sitHeight = 0.72;
    };
    seat(g.members[0], -1);
    if (g.members[1]) seat(g.members[1], 1);
    else {
      // allein? Dann setzt sich eine Katze auf die andere Seite
      const n = pick(this.app.todayCats || ['Biscat']);
      const cat = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), () => []);
      cat.position.set(1.9, 0.2, 0); cat.facing = cat.targetFacing = -Math.PI / 2; cat.group.rotation.y = -Math.PI / 2;
      this.sawBeam.add(cat.group); this.sawCat = cat;
      sfx.meow();
    }
  }

  newThrowTask() {
    const g = this.game;
    const big = this.app.profile.level === 'big';
    g.need = big ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 3);
    g.target = pick(THROW.buckets).id;
    g.hits = 0; g.count = 0;
    this.counterEl.textContent = '0';
    for (const b of THROW.buckets) { b.group.children.filter(o => o.userData.ball).forEach(o => b.group.remove(o)); b.balls = 0; }
    const key = g.need === 1 ? 'pg.throw1' : 'pg.throwN';
    const text = raw(key).replace('{n}', g.need).replace('{c}', raw('col.' + g.target));
    this.taskEl.innerHTML = '';
    this.taskEl.appendChild(wordEl(text, { isKey: false, cls: 'small' }));
    const col = THROW.buckets.find(b => b.id === g.target).color;
    this.taskEl.style.setProperty('--task', col);
    sayQueue(text.replace(/\|/g, ''));
  }

  throwBall(id) {
    const g = this.game;
    if (!g || g.type !== 'throw' || g.busy) return;
    g.busy = true;
    const L = this.party.leader, b = THROW.buckets.find(x => x.id === id);
    L.faceTowards(b.x, b.z); L.wave(0.5); sfx.pop();
    const ball = sphere(0.18, pick(['#ff5d8f', '#45b860', '#ff8f3c', '#9a7ec8']));
    const from = L.position.clone().add(new THREE.Vector3(0, 1.4 * L.scale, 0));
    const to = new THREE.Vector3(b.x, 0.9, b.z);
    this.scene.add(ball); this.flying = this.flying || []; this.flying.push(ball);
    this.tween(0.8, (k) => { ball.position.lerpVectors(from, to, k); ball.position.y += Math.sin(k * Math.PI) * 2.2; }, () => {
      if (!this.game) return;
      if (id === g.target) {
        this.scene.remove(ball);
        ball.position.set(rand(-0.2, 0.2), 0.75 + b.balls * 0.06, rand(-0.2, 0.2)); ball.userData.ball = true; b.group.add(ball); b.balls++;
        sfx.chime();
        g.hits++; this.count();
        if (g.hits >= g.need) {
          this.reward();
          setTimeout(() => { if (this.game === g) { g.busy = false; this.newThrowTask(); } }, 2600);
          return;
        }
      } else {
        // daneben ist nicht schlimm: der Ball hüpft raus und rollt weg
        sfx.tap();
        chat(t('pg.try'));
        const land = new THREE.Vector3(b.x + rand(-1, 1), 0.18, b.z + 1.2);
        this.tween(0.6, (k) => { ball.position.lerpVectors(to, land, k); ball.position.y += Math.sin(k * Math.PI) * 0.8; }, () => this.scene.remove(ball));
      }
      g.busy = false;
    });
  }

  update(dt, time) {
    for (const tw of [...this.tweens]) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.done && tw.done(); }
    }
    // Schaukeln: einfaches Pendel, wird langsam ruhiger; jedes Mal nach vorn wird gezählt
    for (const s of this.swingSeats) {
      if (!s.rider) { s.pivot.rotation.x *= Math.max(0, 1 - dt * 2); continue; }
      s.phase = (s.phase || 0) + dt * 2.4;
      s.amp = Math.max(0.05, s.amp - dt * 0.03);
      const a = Math.sin(s.phase) * s.amp;
      if (s === this.swingSeats[0] && s.last !== undefined && s.last <= 0 && a > 0 && s.amp > 0.2 && this.game?.type === 'swing') this.count();
      s.last = a;
      s.pivot.rotation.x = -a;
    }
    if (!this.game || this.game.type !== 'swing') this.swingSeats.forEach(s => { s.rider = null; });
    this.sawTilt += (this.sawTarget - this.sawTilt) * clamp(dt * 5, 0, 1);
    this.sawBeam.rotation.z = this.sawTilt;
    if (this.game) {
      this.party.members.forEach(m => m.update(dt, time));
      this.doorPivot.rotation.y += ((this.doorOpen ? -1.3 : 0) - this.doorPivot.rotation.y) * clamp(dt * 6, 0, 1);
      this.hintEl.style.display = 'none';
      this.updateCamera(dt);
    } else this.updateRoom(dt, time, null);
  }
}
