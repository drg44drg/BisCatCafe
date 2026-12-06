// Sport an der Straße: Bennos Kletterhalle (Kletterwand, Kletterseil, Katzen-Kletterecke)
// und Lilos Turnhalle (Schwebebalken, Bodenturnen, Reck). Wie auf dem Spielplatz:
// niemand fällt herunter, Falsches wird nur freundlich erklärt, ein Stern pro Station und Besuch.
import { planDone } from './tagesplan.js';
import { logStar } from './tagebuch.js';
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, clamp, pick, iconSprite, answerChoices } from './toy.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { ShopRoom, ROOM } from './markt.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const ease = (k) => k * k * (3 - 2 * k);
const plain = (s) => s.replace(/\|/g, '');

const MAT = '#3c8ce8';

// Gemeinsame Grundlage beider Hallen: Spiel starten/beenden, Leiste unten, Sterne, kleine Animationen
export class SportHall extends ShopRoom {
  constructor(app, opt) {
    super(app, opt);
    this.tweens = [];
  }

  tween(dur, fn, done) { const tw = { t: 0, dur, fn, done }; this.tweens.push(tw); return tw; }

  softMat(x, z, w, d) {
    const m = rbox(w, 0.25, d, MAT, 0.1); at(m, x, 0.12, z); m.receiveShadow = true; this.scene.add(m);
    return m;
  }

  addLabels(list) {
    const app = this.app;
    this.stationLabels = [];
    for (const [icon, key, x, y, z, type] of list) {
      const a = new THREE.Object3D(); a.position.set(x, y, z); this.scene.add(a);
      const el = app.ui.signLabel(icon, key, () => this.start(type));
      this.stationLabels.push(el);
      this.labels.push(app.labels.add(el, a));
    }
  }

  enter() {
    this.enterRoom();
    this.stars = {};
    this.onEnter?.();
    setTimeout(() => { if (this.app.current === this) chat(t(this.helloKey)); }, 500);
  }

  exit() { this.endGame(true); this.exitRoom(); }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (this.game) {
      if (ud.station === this.game.type) this.tapStation(ud);
      return;
    }
    if (ud.station) return this.start(ud.station);
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  tapStation() {}

  goExit() { if (this.game) this.endGame(); super.goExit(); }

  start(type) {
    if (this.game) { if (this.game.type === type) return; this.endGame(); }
    sfx.tap();
    chat(t(this.prefix + type));
    const st = this.stations[type];
    const members = this.party.members;
    this.walk(st.spot[0], st.spot[1], () => this.tween(0, () => {}, () => {
      if (this.game) return;
      this.game = { type, count: 0, members, busy: false };
      this.stationLabels?.forEach(l => { l.style.display = 'none'; });
      members.slice(1).forEach((m, i) => m.walkTo(this.grid.find(m.position, new THREE.Vector3(st.watch[0] + i * 0.6, 0, st.watch[1]))));
      this.showBar(type, st.buttons());
      this.begin(type);
    }));
  }

  endGame(silent) {
    const g = this.game;
    if (!g) return;
    this.game = null;
    this.tweens = [];
    this.bar?.remove(); this.bar = null;
    g.members.forEach((m) => {
      if (m.group.parent !== this.party.group) {
        const wp = new THREE.Vector3(); m.group.getWorldPosition(wp);
        m.group.parent?.remove(m.group); this.party.group.add(m.group);
        m.position.set(wp.x, 0, wp.z + 0.6);
      }
      m.group.rotation.set(0, m.facing, 0); m.group.rotation.order = 'XYZ';
      if (m === this.party.leader) { const sp = this.stations[g.type].spot; m.position.set(sp[0], 0, sp[1]); }
      m.position.y = 0; m.setPose('stand'); m.sitHeight = undefined; m.stop();
    });
    this.cleanup?.(g);
    this.stationLabels?.forEach(l => { l.style.display = ''; });
    if (!silent) sfx.pop();
  }

  // Leiste unten: Name der Station, Zähler, Aufgabe, große Knöpfe, Fertig
  showBar(type, buttons) {
    this.bar?.remove();
    const bar = h('div', 'pg-bar sp-bar');
    const title = h('div', 'pg-title'); const name = wordEl(this.prefix + type, { cls: 'small' }); name.classList.add('pg-name'); title.appendChild(name);
    this.taskEl = h('div', 'pg-task'); title.appendChild(this.taskEl);
    this.counterEl = h('div', 'pg-count', '0');
    const btns = h('div', 'pg-btns');
    this.btnEls = buttons.map(b => {
      const k = h('button', 'big-btn sp-btn' + (b.cls ? ' ' + b.cls : ''));
      if (b.key) k.appendChild(wordEl(b.key, { cls: 'small' }));
      if (b.html) k.insertAdjacentHTML('afterbegin', b.html);
      onTap(k, () => this.press(b.id, k));
      btns.appendChild(k);
      return k;
    });
    const done = h('button', 'big-btn play', '✔ ');
    done.appendChild(wordEl('cs.done', { cls: 'small' }));
    onTap(done, () => this.endGame());
    btns.appendChild(done);
    bar.append(title, this.counterEl, btns);
    document.body.appendChild(bar);
    this.bar = bar;
  }

  setTask(text, speak = true) {
    this.taskEl.innerHTML = '';
    if (text) this.taskEl.appendChild(wordEl(text, { isKey: false, cls: 'small' }));
    if (speak && text) sayQueue(plain(text));
  }

  count() {
    const g = this.game;
    g.count++;
    this.counterEl.textContent = g.count;
    this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
    if (g.count === this.goal(g.type)) this.reward(); else chat(String(g.count));
  }

  reward() {
    const g = this.game, app = this.app, p = app.profile;
    planDone(app, this.planId || 'sport');
    logStar(app);
    const fresh = !this.stars[g.type];
    sfx.chime();
    app.ui.confetti(this.counterEl, ['⭐', '✨', '💖']);
    if (!this.stars[g.type]) {
      this.stars[g.type] = true;
      p.coins += 1; app.ui.setCoins(p.coins); app.ui.flyCoins(1); app.saveProfile();
      chatQ(t('pg.great') + ' ' + t('pg.star'));
    } else chatQ(t('pg.great'));
    if (fresh) this.onStar?.(g.type);
  }

  hop(btn) { if (!btn) return; btn.classList.remove('hop'); void btn.offsetWidth; btn.classList.add('hop'); }

  // Spielfigur an eine feste Stelle stellen (ohne Laufen), Blickrichtung setzen
  plant(m, x, y, z, facing) {
    m.stop(); m.position.set(x, y, z); m.facing = m.targetFacing = facing; m.group.rotation.set(0, facing, 0);
  }

  update(dt, time) {
    for (const tw of [...this.tweens]) {
      tw.t += dt;
      const k = tw.dur ? Math.min(1, tw.t / tw.dur) : 1;
      tw.fn(k);
      if (k >= 1) { const i = this.tweens.indexOf(tw); if (i >= 0) this.tweens.splice(i, 1); tw.done && tw.done(); }
    }
    this.updateExtra?.(dt, time);
    if (this.game) {
      this.party.members.forEach(m => m.update(dt, time));
      this.doorPivot.rotation.y += ((this.doorOpen ? -1.3 : 0) - this.doorPivot.rotation.y) * clamp(dt * 6, 0, 1);
      this.hintEl.style.display = 'none';
      this.updateCamera(dt);
    } else this.updateRoom(dt, time, null);
  }
}

// ======================= Bennos Kletterhalle =======================
const WALL = { x: -4.6, z: -5.6, rows: 5, dy: 0.8, y0: 0.9, cols: [-1.25, 0, 1.25] };
const ROPE = { x: 0.8, z: -4.2, top: 5.2, steps: 7 };
const CATWALL = { x: 5.6, z: -5.3, shelves: [[-1.6, 0.8], [0.0, 1.6], [1.6, 2.4], [0.0, 3.2], [-1.6, 4.0]] };
const HOLD_COLS = [
  { id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' },
  { id: 'green', c: '#45b860' }, { id: 'pink', c: '#ff5d8f' }, { id: 'orange', c: '#ff8f3c' },
];

export class Kletterhalle extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#f3e2c6', '#e9d3b0'], accent: '#ff8f3c', street: 'climb', view: { h: 0.55, look: 2.4 } });
    this.prefix = 'cl.';
    this.helloKey = 'cl.hello';
    this.stations = {
      wall: { spot: [WALL.x, -3.6], watch: [WALL.x + 2.6, -2.8], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      rope: { spot: [ROPE.x, -2.6], watch: [ROPE.x + 1.8, -2.6], buttons: () => [{ id: 'L', key: 'cl.left', html: '🤚 ' }, { id: 'R', key: 'cl.right', html: '✋ ' }] },
      cat: { spot: [CATWALL.x, -2.4], watch: [CATWALL.x - 1.6, -2.0], buttons: () => [{ id: 'hop', key: 'cl.hop', html: '🐾 ' }] },
    };
  }

  goal(type) { return type === 'cat' ? 2 : 1; }   // Wand und Seil: einmal oben = Stern; Katze: zweimal

  buildRoom() {
    super.buildRoom();
    // höhere, bunte Rückwand für die Halle
    const top = rbox(18.4, 2.0, 0.4, '#fbf7ee', 0.05); at(top, 0, 6.4, ROOM.z0 - 0.2); this.scene.add(top);
  }

  build() {
    const s = this.scene;
    // Kletterwand mit vielen bunten Griffen, die aktive Reihe wird hervorgehoben
    const wall = rbox(5.0, 5.4, 0.3, '#ffe9c7', 0.1); at(wall, WALL.x, 2.7, WALL.z - 0.1); s.add(wall);
    wall.userData.station = 'wall';
    for (let i = 0; i < 26; i++) {
      const d = sphere(0.12, pick(HOLD_COLS).c, 10, 8); d.scale.z = 0.5;
      at(d, WALL.x + rand(-2.2, 2.2), rand(0.4, 5.2), WALL.z + 0.08); d.userData.station = 'wall'; s.add(d);
    }
    this.holds = [];
    for (let r = 0; r < WALL.rows; r++) {
      const row = WALL.cols.map((dx, i) => {
        const m = sphere(0.24, '#ffffff', 14, 10); m.scale.z = 0.55; m.material = m.material.clone();
        at(m, WALL.x + dx, WALL.y0 + r * WALL.dy, WALL.z + 0.12);
        m.userData.station = 'wall'; m.userData.hold = i; m.userData.row = r;
        s.add(m);
        return { m, sprite: null };
      });
      this.holds.push(row);
    }
    // Glocke oben an der Wand
    this.wallBell = this.bell(WALL.x, 5.7, WALL.z + 0.3);
    this.softMat(WALL.x, -4.6, 5.2, 2.2);
    this.grid.blockRect(WALL.x - 2.7, WALL.z - 0.4, WALL.x + 2.7, WALL.z + 0.4, 0.1);

    // Kletterseil von einem Balken, oben eine Glocke
    const beam = rbox(3.0, 0.3, 0.4, '#8a5a3a', 0.05); at(beam, ROPE.x, ROPE.top + 0.6, ROPE.z); s.add(beam);
    for (const dx of [-1.4, 1.4]) s.add(at(cyl(0.12, 0.12, ROPE.top + 0.6, '#8a5a3a', 8), ROPE.x + dx, (ROPE.top + 0.6) / 2, ROPE.z - 0.3));
    const rope = cyl(0.07, 0.07, ROPE.top + 0.4, '#d9b77a', 8); at(rope, ROPE.x, (ROPE.top + 0.4) / 2 + 0.2, ROPE.z); s.add(rope);
    for (let y = 0.6; y < ROPE.top; y += 0.7) s.add(at(sphere(0.11, '#c49a5a', 8, 6), ROPE.x, y, ROPE.z));
    [beam, rope].forEach(o => { o.userData.station = 'rope'; });
    this.ropeBell = this.bell(ROPE.x + 0.45, ROPE.top + 0.25, ROPE.z);
    this.softMat(ROPE.x, ROPE.z + 0.2, 2.6, 2.4);
    this.grid.blockRect(ROPE.x - 1.6, ROPE.z - 0.6, ROPE.x + 1.6, ROPE.z + 0.4, 0.1);

    // Katzen-Kletterecke: Bretter im Zickzack an der Wand
    const cw = new THREE.Group(); s.add(cw);
    cw.add(at(rbox(4.4, 5.0, 0.2, '#e6f0fb', 0.08), CATWALL.x, 2.5, CATWALL.z - 0.3));
    for (const [dx, y] of CATWALL.shelves) {
      cw.add(at(rbox(1.2, 0.14, 0.8, '#e4c494', 0.04), CATWALL.x + dx, y, CATWALL.z + 0.1));
      cw.add(at(rbox(1.0, 0.06, 0.6, '#ffb3c6', 0.04), CATWALL.x + dx, y + 0.1, CATWALL.z + 0.1));
    }
    cw.add(at(cyl(0.6, 0.6, 0.4, '#c98b4a', 16), CATWALL.x - 1.6, 4.4, CATWALL.z + 0.1));   // Körbchen oben
    cw.traverse(o => { if (o.isMesh) o.userData.station = 'cat'; });
    this.grid.blockRect(CATWALL.x - 2.3, CATWALL.z - 0.5, CATWALL.x + 2.3, CATWALL.z + 0.6, 0.1);
    // eine Katze wartet unten
    this.makeCat();
  }

  makeCat() {
    if (this.cat) this.scene.remove(this.cat.group);
    const n = pick(this.app.todayCats || ['Biscat', 'Eva']);
    const cat = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), () => []);
    cat.position.set(CATWALL.x + 1.2, 0, CATWALL.z + 1.2); cat.facing = cat.targetFacing = 0; cat.group.rotation.y = 0;
    cat.group.traverse(o => { if (o.isMesh) o.userData.station = 'cat'; });
    this.scene.add(cat.group); this.cat = cat; this.catStep = -1;
  }

  bell(x, y, z) {
    const g = new THREE.Group(); at(g, x, y, z); this.scene.add(g);
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
    at(b, 0, -0.2, 0); g.add(b);
    g.add(at(sphere(0.07, '#b8860b'), 0, -0.42, 0));
    return g;
  }

  ring(bell) {
    sfx.bell();
    this.tween(1.0, (k) => { bell.rotation.z = Math.sin(k * Math.PI * 6) * 0.5 * (1 - k); });
  }

  onEnter() {
    this.makeCat();
    this.addLabels([
      ['🧗', 'cl.wall', WALL.x, 6.3, WALL.z, 'wall'],
      ['🪢', 'cl.rope', ROPE.x, 6.5, ROPE.z, 'rope'],
      ['🐈', 'cl.cat', CATWALL.x, 5.6, CATWALL.z, 'cat'],
    ]);
  }

  begin(type) {
    const L = this.party.leader;
    if (type === 'wall') {
      this.plant(L, WALL.x, 0, WALL.z + 0.55, Math.PI); L.setPose('up');
      this.game.row = 0; this.newRow();
    } else if (type === 'rope') {
      this.plant(L, ROPE.x, 0, ROPE.z + 0.35, Math.PI); L.setPose('up');
      this.game.step = 0; this.game.next = 'L';
      this.markHand();
      this.setTask(raw('cl.ropeq'));
    } else if (type === 'cat') {
      L.faceTowards(CATWALL.x, CATWALL.z);
      this.setTask(raw('cl.catq'));
      sfx.meow();
    }
  }

  cleanup(g) {
    for (const row of this.holds) for (const hd of row) { hd.m.material.color.set('#ffffff'); hd.m.scale.set(1, 1, 0.55); if (hd.sprite) { this.scene.remove(hd.sprite); hd.sprite = null; } }
    if (g.type === 'cat') this.makeCat();
  }

  // ---------- Kletterwand ----------
  newRow() {
    const g = this.game, big = this.app.profile.level === 'big';
    const row = this.holds[g.row];
    this.holds.forEach((r, ri) => r.forEach(hd => { if (ri !== g.row) { hd.m.material.color.set(ri < g.row ? '#e8e2d6' : '#ffffff'); hd.m.scale.set(1, 1, 0.55); if (hd.sprite) { this.scene.remove(hd.sprite); hd.sprite = null; } } }));
    let labels, answer;
    if (big) {
      const a = 1 + Math.floor(Math.random() * 5), b = 1 + Math.floor(Math.random() * 5);
      answer = a + b;
      labels = answerChoices(answer);
      g.answer = labels.indexOf(answer);
      g.cols = labels.map(() => pick(HOLD_COLS));
      this.setTask(`${a} + ${b} = ?`, false);
      say(`${a} ${t('sc.plus')} ${b}?`);
    } else {
      const cols = [...HOLD_COLS].sort(() => Math.random() - 0.5).slice(0, 3);
      g.cols = cols; g.answer = Math.floor(Math.random() * 3);
      this.setTask(raw('cl.colq').replace('{c}', raw('hc.' + cols[g.answer].id)));
    }
    row.forEach((hd, i) => {
      hd.m.material.color.set(g.cols[i].c); hd.m.scale.set(1.25, 1.25, 0.7);
      if (hd.sprite) { this.scene.remove(hd.sprite); hd.sprite = null; }
      if (big) { const sp = iconSprite(String(labels[i]), 0.5); sp.position.copy(hd.m.position).add(new THREE.Vector3(0, 0, 0.22)); this.scene.add(sp); hd.sprite = sp; }
    });
    this.btnEls.forEach((k, i) => {
      k.style.background = g.cols[i].c;
      k.textContent = big ? String(labels[i]) : '';
    });
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'wall') return this.pickHold(id, btn);
    if (g.type === 'rope') return this.pullRope(id, btn);
    if (g.type === 'cat') return this.catHop();
  }

  tapStation(ud) {
    const g = this.game;
    if (g.type === 'wall' && ud.hold !== undefined && ud.row === g.row) this.press(ud.hold, this.btnEls[ud.hold]);
    else if (g.type === 'cat') this.press('hop');
    else if (g.type === 'rope') this.press(g.next);
  }

  pickHold(i, btn) {
    const g = this.game, L = this.party.leader;
    if (i !== g.answer) {
      sfx.boing(); this.hop(btn);
      chat(t('cl.try'));
      return;
    }
    g.busy = true; sfx.pop(); L.wave(0.3);
    const y0 = L.position.y, y1 = (g.row + 1) * WALL.dy * 0.9;
    const x0 = L.position.x, x1 = WALL.x + WALL.cols[i] * 0.5;
    this.tween(0.6, (k) => { L.position.y = y0 + (y1 - y0) * ease(k); L.position.x = x0 + (x1 - x0) * ease(k); }, () => {
      g.row++;
      if (g.row >= WALL.rows) {
        this.ring(this.wallBell);
        chatQ(t('cl.top'));
        this.count();
        // ganz sanft am Seil wieder herunter auf die weiche Matte
        setTimeout(() => {
          if (this.game !== g) return;
          this.tween(1.6, (k) => { L.position.y = y1 * (1 - ease(k)); }, () => { g.row = 0; g.busy = false; if (this.game === g) this.newRow(); });
        }, 1400);
      } else { g.busy = false; this.newRow(); }
    });
  }

  // ---------- Kletterseil: abwechselnd links und rechts ----------
  markHand() {
    const g = this.game;
    this.btnEls.forEach((k, i) => k.classList.toggle('sp-next', (i === 0 ? 'L' : 'R') === g.next));
  }

  pullRope(id, btn) {
    const g = this.game, L = this.party.leader;
    if (id !== g.next) { sfx.boing(); this.hop(this.btnEls[g.next === 'L' ? 0 : 1]); chat(t('cl.other')); return; }
    g.busy = true; sfx.pop();
    g.next = id === 'L' ? 'R' : 'L'; this.markHand();
    const climbTop = ROPE.top - 2.0 * L.scale - 0.2;
    const y0 = L.position.y, y1 = Math.min(climbTop, (g.step + 1) * climbTop / ROPE.steps);
    L.group.rotation.z = id === 'L' ? 0.08 : -0.08;
    this.tween(0.35, (k) => { L.position.y = y0 + (y1 - y0) * ease(k); }, () => {
      g.step++;
      chat(String(g.step));
      if (g.step >= ROPE.steps) {
        this.ring(this.ropeBell);
        chatQ(t('cl.top'));
        this.count();
        setTimeout(() => {
          if (this.game !== g) return;
          this.tween(1.8, (k) => { L.position.y = y1 * (1 - ease(k)); }, () => { L.group.rotation.z = 0; g.step = 0; g.next = 'L'; g.busy = false; if (this.game === g) this.markHand(); });
        }, 1400);
      } else g.busy = false;
    });
  }

  // ---------- Katzen-Kletterecke ----------
  catHop() {
    const g = this.game, cat = this.cat;
    g.busy = true;
    const next = this.catStep + 1;
    const from = cat.position.clone();
    let to, done;
    if (next < CATWALL.shelves.length) {
      const [dx, y] = CATWALL.shelves[next];
      to = new THREE.Vector3(CATWALL.x + dx, y + 0.16, CATWALL.z + 0.15);
      done = () => {
        this.catStep = next; g.busy = false;
        if (next === CATWALL.shelves.length - 1) { sfx.meow(); chatQ(t('cl.cattop')); this.count(); }
      };
    } else {
      to = new THREE.Vector3(CATWALL.x + 1.2, 0, CATWALL.z + 1.2);
      done = () => { this.catStep = -1; g.busy = false; };
    }
    cat.facing = cat.targetFacing = Math.atan2(to.x - from.x, to.z - from.z || 0.001); cat.group.rotation.y = cat.facing;
    sfx.pop();
    this.tween(0.55, (k) => {
      cat.position.lerpVectors(from, to, k);
      cat.position.y += Math.sin(k * Math.PI) * 0.7;
    }, done);
  }
}

// ======================= Lilos Turnhalle =======================
const BEAM = { x0: -6.8, x1: -2.4, z: -3.6, y: 0.62 };
const FLOOR = { x: 1.0, z: -3.0 };
const BAR = { x: 5.6, z: -3.8, y: 2.7 };
const MOVES = [
  { id: 'wheel', icon: '🤸' },
  { id: 'roll', icon: '🔄' },
  { id: 'jack', icon: '⭐' },
  { id: 'scale', icon: '🦩' },
];

export class Turnhalle extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#ecd2a8', '#e3c597'], accent: '#e85aa8', street: 'gym', view: { h: 0.7, look: 1.4 } });
    this.prefix = 'gy.';
    this.helloKey = 'gy.hello';
    this.stations = {
      beam: { spot: [BEAM.x0 - 0.6, BEAM.z + 1.0], watch: [BEAM.x0 + 1.0, BEAM.z + 2.2], buttons: () => [{ id: 'step', key: 'gy.step', html: '👣 ' }] },
      floor: { spot: [FLOOR.x - 1.2, FLOOR.z], watch: [FLOOR.x - 1.0, FLOOR.z + 2.6], buttons: () => MOVES.map(m => ({ id: m.id, key: 'gy.' + m.id, html: m.icon + ' ' })) },
      bar: { spot: [BAR.x, BAR.z + 1.4], watch: [BAR.x - 2.2, BAR.z + 2.2], buttons: () => [{ id: 'swing', key: 'gy.swing', html: '💪 ' }] },
    };
  }

  goal(type) { return { beam: 1, floor: 3, bar: 3 }[type]; }

  build() {
    const s = this.scene;
    // Schwebebalken, niedrig und mit Matten daneben
    const len = BEAM.x1 - BEAM.x0 + 0.6;
    const beam = rbox(len, 0.16, 0.3, '#e4c494', 0.05); at(beam, (BEAM.x0 + BEAM.x1) / 2, BEAM.y - 0.08, BEAM.z); s.add(beam);
    for (const x of [BEAM.x0 + 0.3, BEAM.x1 - 0.3]) s.add(at(rbox(0.3, BEAM.y - 0.16, 0.5, '#8a5a3a', 0.04), x, (BEAM.y - 0.16) / 2, BEAM.z));
    beam.userData.station = 'beam';
    s.children.slice(-2).forEach(o => { o.userData.station = 'beam'; });
    this.softMat((BEAM.x0 + BEAM.x1) / 2, BEAM.z, len + 0.8, 1.6);
    this.grid.blockRect(BEAM.x0 - 0.4, BEAM.z - 0.8, BEAM.x1 + 0.4, BEAM.z + 0.8, 0.1);

    // Bodenturnen: große weiche Matte mit Stern
    const fm = rbox(4.6, 0.1, 3.0, '#5aa7f0', 0.05); at(fm, FLOOR.x + 0.6, 0.05, FLOOR.z); s.add(fm); fm.userData.station = 'floor';
    const st = iconSprite('⭐', 0.8); st.position.set(FLOOR.x + 0.6, 0.12, FLOOR.z); st.material.rotation = 0; s.add(st);

    // Reck: zwei Pfosten, eine Stange, darunter Matte
    const bar = new THREE.Group(); s.add(bar);
    for (const dx of [-1.2, 1.2]) bar.add(at(cyl(0.1, 0.12, BAR.y + 0.1, '#9aa3ad', 10), BAR.x + dx, (BAR.y + 0.1) / 2, BAR.z));
    const stick = cyl(0.05, 0.05, 2.5, '#d8dde2', 10); stick.rotation.z = Math.PI / 2; at(stick, BAR.x, BAR.y, BAR.z); bar.add(stick);
    bar.traverse(o => { if (o.isMesh) o.userData.station = 'bar'; });
    this.softMat(BAR.x, BAR.z, 3.2, 2.4);
    this.grid.blockRect(BAR.x - 1.5, BAR.z - 0.9, BAR.x + 1.5, BAR.z + 0.9, 0.1);
    this.barPivot = at(new THREE.Group(), BAR.x, BAR.y, BAR.z); s.add(this.barPivot);
    // Sprossenwand als Deko an der Rückwand
    for (let i = 0; i < 9; i++) { const r = cyl(0.04, 0.04, 2.0, '#e4c494', 6); r.rotation.z = Math.PI / 2; s.add(at(r, -1.0, 0.4 + i * 0.5, ROOM.z0 + 0.2)); }
    for (const dx of [-1, 1]) s.add(at(rbox(0.12, 4.6, 0.12, '#c98b4a', 0.02), -1.0 + dx, 2.3, ROOM.z0 + 0.2));
  }

  onEnter() {
    this.addLabels([
      ['🤸‍♀️', 'gy.beam', (BEAM.x0 + BEAM.x1) / 2, 2.6, BEAM.z, 'beam'],
      ['🤸', 'gy.floor', FLOOR.x + 0.6, 2.6, FLOOR.z, 'floor'],
      ['🏅', 'gy.bar', BAR.x, BAR.y + 1.4, BAR.z, 'bar'],
    ]);
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    if (type === 'beam') {
      this.plant(L, BEAM.x0, BEAM.y, BEAM.z, Math.PI / 2); L.setPose('wide');
      g.step = 0;
      this.setTask(raw('gy.beamq'));
    } else if (type === 'floor') {
      this.plant(L, FLOOR.x - 0.4, 0.1, FLOOR.z, 0);
      g.solved = 0; this.newMoves();
    } else if (type === 'bar') {
      // an die Stange hängen
      L.stop();
      L.group.parent?.remove(L.group); this.barPivot.add(L.group);
      L.position.set(0, -2.05 * L.scale - 0.05, 0); L.facing = L.targetFacing = 0; L.group.rotation.set(0, 0, 0);
      L.setPose('up');
      g.amp = 0; g.phase = 0; g.turning = false;
      this.setTask(raw('gy.barq'));
    }
  }

  cleanup() { this.barPivot.rotation.x = 0; }

  press(id, btn) {
    const g = this.game;
    if (!g) return;
    if (g.type === 'beam') return this.beamStep();
    if (g.type === 'floor') return this.doMove(id, btn);
    if (g.type === 'bar') return this.barSwing();
  }

  tapStation() {
    const g = this.game;
    if (g.type === 'beam') this.beamStep();
    else if (g.type === 'bar') this.barSwing();
  }

  // ---------- Schwebebalken ----------
  beamStep() {
    const g = this.game, L = this.party.leader;
    if (g.busy) return;
    g.busy = true; sfx.step();
    const steps = 6;
    const x0 = L.position.x, x1 = BEAM.x0 + (g.step + 1) * (BEAM.x1 - BEAM.x0) / steps;
    const wob = g.step % 2 ? 1 : -1;
    this.tween(0.5, (k) => { L.position.x = x0 + (x1 - x0) * ease(k); L.group.rotation.z = Math.sin(k * Math.PI) * 0.12 * wob; L.position.y = BEAM.y + Math.sin(k * Math.PI) * 0.06; }, () => {
      L.group.rotation.z = 0; g.step++;
      chat(String(g.step));
      if (g.step >= steps) {
        // am Ende ein kleiner Sprung auf die Matte
        this.tween(0.6, (k) => { L.position.x = x1 + k * 0.9; L.position.y = BEAM.y * (1 - k) + 0.12 + Math.sin(k * Math.PI) * 0.6; }, () => {
          L.position.y = 0.12; L.setPose('up'); sfx.chime(); chatQ(t('gy.good'));
          this.count();
          setTimeout(() => {
            if (this.game !== g) return;
            this.plant(L, BEAM.x0, BEAM.y, BEAM.z, Math.PI / 2); L.setPose('wide'); g.step = 0; g.busy = false;
          }, 1800);
        });
      } else g.busy = false;
    });
  }

  // ---------- Bodenturnen: vorgemachte Übungen nachturnen ----------
  newMoves() {
    const g = this.game, big = this.app.profile.level === 'big';
    const n = big ? 2 + (Math.random() < 0.4 ? 1 : 0) : 1;
    g.seq = []; for (let i = 0; i < n; i++) { let m; do { m = pick(MOVES).id; } while (g.seq[g.seq.length - 1] === m); g.seq.push(m); }
    g.pos = 0;
    this.showSeq();
    sayQueue(t('gy.now') + ' ' + g.seq.map(id => t('gy.' + id)).join(', '));
  }

  showSeq() {
    const g = this.game;
    this.taskEl.innerHTML = '';
    const row = h('div', 'sp-seq');
    g.seq.forEach((id, i) => row.appendChild(h('span', 'sp-move' + (i < g.pos ? ' done' : i === g.pos ? ' now' : ''), MOVES.find(m => m.id === id).icon)));
    this.taskEl.appendChild(row);
  }

  doMove(id, btn) {
    const g = this.game, L = this.party.leader;
    if (g.busy) return;
    g.busy = true;
    const right = id === g.seq[g.pos];
    this.animMove(L, id, () => {
      g.busy = false;
      if (!this.game) return;
      if (!right) { chat(t('gy.now') + ' ' + t('gy.' + g.seq[g.pos])); this.hop(this.btnEls[MOVES.findIndex(m => m.id === g.seq[g.pos])]); return; }
      g.pos++; this.showSeq(); sfx.pop();
      if (g.pos >= g.seq.length) {
        chatQ(t('gy.good'));
        this.count();
        setTimeout(() => { if (this.game === g) this.newMoves(); }, 1800);
      }
    });
  }

  animMove(L, id, done) {
    const c = 0.85 * L.scale, x0 = L.position.x, z0 = L.position.z, y0 = 0.1;
    sfx.tap();
    if (id === 'wheel') {
      // Rad: seitlich einmal über die Hände, um die Körpermitte gedreht
      L.setPose('up');
      const dir = x0 > FLOOR.x + 0.6 ? -1 : 1;
      this.tween(1.0, (k) => {
        const a = -dir * k * Math.PI * 2;
        L.group.rotation.z = a;
        L.position.x = x0 + dir * k * 1.4 + c * Math.sin(a);
        L.position.y = y0 + c - c * Math.cos(a);
      }, () => { L.group.rotation.z = 0; L.position.y = y0; L.setPose('stand'); done(); });
    } else if (id === 'roll') {
      // Rolle vorwärts (zur Kamera hin)
      L.facing = L.targetFacing = 0; L.group.rotation.y = 0;
      this.tween(1.0, (k) => {
        const a = k * Math.PI * 2;
        L.group.rotation.x = a;
        L.position.y = y0 + (c * 0.6) - (c * 0.6) * Math.cos(a);
        L.position.z = z0 + k * 1.0 - (c * 0.6) * Math.sin(a);
      }, () => {
        L.group.rotation.x = 0; L.position.y = y0;
        this.tween(0.6, (k) => { L.position.z = z0 + 1.0 - k * 1.0; }, done);
      });
    } else if (id === 'jack') {
      // Hampelmann: dreimal hüpfen, Arme hoch und runter
      this.tween(1.4, (k) => {
        const p = (k * 3) % 1;
        L.position.y = y0 + Math.sin(p * Math.PI) * 0.35;
        L.setPose(p < 0.5 ? 'up' : 'wide');
      }, () => { L.position.y = y0; L.setPose('stand'); done(); });
    } else if (id === 'scale') {
      // Standwaage: nach vorn neigen, Arme zur Seite, kurz halten
      L.setPose('wide');
      L.facing = L.targetFacing = Math.PI / 2; L.group.rotation.y = Math.PI / 2;
      L.group.rotation.order = 'YXZ';   // nach vorn neigen, egal wohin die Figur schaut
      this.tween(1.6, (k) => {
        const e = k < 0.3 ? ease(k / 0.3) : k > 0.8 ? ease((1 - k) / 0.2) : 1;
        L.group.rotation.x = e * 0.9;
      }, () => { L.group.rotation.x = 0; L.group.rotation.order = 'XYZ'; L.facing = L.targetFacing = 0; L.setPose('stand'); done(); });
    }
  }

  // ---------- Reck: Schwung holen, dann eine ganze Runde ----------
  barSwing() {
    const g = this.game;
    if (g.turning) return;
    sfx.pop();
    g.amp = Math.min(1.6, g.amp + 0.38);
    this.party.leader.wave(0.2);
    if (g.amp >= 1.5) {
      g.turning = true;
      const start = this.barPivot.rotation.x;
      this.tween(1.3, (k) => { this.barPivot.rotation.x = start + ease(k) * Math.PI * 2; }, () => {
        this.barPivot.rotation.x = start; g.turning = false; g.amp = 0.5; sfx.chime();
        chatQ(t('gy.turn'));
        this.count();
      });
    }
  }

  updateExtra(dt) {
    const g = this.game;
    if (g && g.type === 'bar' && !g.turning) {
      g.phase += dt * 2.6;
      g.amp = Math.max(0, g.amp - dt * 0.08);
      this.barPivot.rotation.x = Math.sin(g.phase) * g.amp;
    }
  }
}
