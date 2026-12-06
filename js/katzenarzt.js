// Katzenarzt (Tierarztpraxis): Vorsorge für die Katze oder den Hund. Niemand ist krank oder traurig,
// es wird nur nachgeschaut. Stationen: Waage (Gewichte zählen), Abhören und Ohren (ohne Stimme),
// Impfung mit buntem Pflaster (Farbe hören oder lesen) und Leckerli geben (Zahl lesen, mitzählen).
// Mit allen vier Sternen bekommt das Tier einen Stempel in den Impfpass.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, signTexture } from './toy.js';
import { staffPerson } from './familie.js';
import { Cat, coatFor } from './cats.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { SportHall } from './sport.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const ease = (k) => k * k * (3 - 2 * k);

const TABLE = { x: 0.5, z: -3.0, y: 0.95 };
const SCALE = { x: -5.6, z: -3.2 };
const JAR = { x: 5.8, z: -3.6 };
const PLASTERS = [{ id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'green', c: '#45b860' }, { id: 'yellow', c: '#ffd23f' }, { id: 'pink', c: '#ff8fb8' }];

export class Katzenarzt extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#eef8f4', '#d6eee6'], accent: '#3cb4a0', street: 'vet' });
    this.prefix = 'vet.';
    this.helloKey = 'vet.hello';
    this.planId = 'vet';
    this.stations = {
      scale: { spot: [SCALE.x + 1.8, SCALE.z + 1.6], watch: [SCALE.x + 2.6, SCALE.z + 2.6], buttons: () => [{ id: 'add', html: '⚖️ ', key: 'vet.addbtn' }] },
      check: { spot: [TABLE.x - 0.6, TABLE.z + 1.7], watch: [TABLE.x + 1.6, TABLE.z + 2.6], buttons: () => [{ id: 'listen', html: '🩺 ', key: 'vet.listenbtn' }, { id: 'ears', html: '🔦 ', key: 'vet.earsbtn' }] },
      shot: { spot: [TABLE.x + 0.8, TABLE.z + 1.7], watch: [TABLE.x + 2.2, TABLE.z + 2.6], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      treats: { spot: [JAR.x - 1.4, JAR.z + 1.8], watch: [JAR.x - 0.4, JAR.z + 2.6], buttons: () => [{ id: 'give', html: '🍪 ', key: 'vet.givebtn' }] },
    };
  }

  goal(type) { return type === 'check' ? 1 : 2; }
  big() { return this.app.profile?.level === 'big'; }

  build() {
    const s = this.scene;
    // Behandlungstisch
    const tb = new THREE.Group(); at(tb, TABLE.x, 0, TABLE.z); s.add(tb);
    tb.add(at(rbox(2.6, 0.12, 1.3, '#ffffff', 0.05), 0, TABLE.y - 0.06, 0));
    tb.add(at(rbox(2.4, 0.04, 1.1, '#bfe8dc', 0.02), 0, TABLE.y + 0.01, 0));
    tb.add(at(cyl(0.12, 0.2, TABLE.y - 0.1, '#c9ced8', 10), 0, (TABLE.y - 0.1) / 2, 0));
    tb.traverse(o => { if (o.isMesh) o.userData.station = 'check'; });
    this.grid.blockRect(TABLE.x - 1.4, TABLE.z - 0.8, TABLE.x + 1.4, TABLE.z + 0.8, 0.1);
    // Balkenwaage: links das Tier, rechts die Gewichte
    const sc = new THREE.Group(); at(sc, SCALE.x, 0, SCALE.z); s.add(sc);
    sc.add(at(rbox(0.8, 0.2, 0.8, '#3cb4a0', 0.05), 0, 0.1, 0));
    sc.add(at(cyl(0.08, 0.08, 1.2, '#c9ced8', 8), 0, 0.7, 0));
    this.beam = at(new THREE.Group(), 0, 1.3, 0); sc.add(this.beam);
    this.beam.add(at(rbox(3.2, 0.1, 0.12, '#c9ced8', 0.03), 0, 0, 0));
    this.pans = [-1.4, 1.4].map(x => { const p = at(new THREE.Group(), x, 0, 0); this.beam.add(p); p.add(at(cyl(0.6, 0.5, 0.1, '#ffffff', 18), 0, -0.05, 0)); return p; });
    sc.traverse(o => { if (o.isMesh) o.userData.station = 'scale'; });
    this.grid.blockRect(SCALE.x - 2.1, SCALE.z - 0.7, SCALE.x + 2.1, SCALE.z + 0.7, 0.1);
    this.weights = [];
    // Leckerli-Dose auf einem Schränkchen
    const cab = new THREE.Group(); at(cab, JAR.x, 0, JAR.z); s.add(cab);
    cab.add(at(rbox(1.6, 1.0, 0.9, '#ffffff', 0.05), 0, 0.5, 0));
    cab.add(at(cyl(0.3, 0.3, 0.5, '#cfefff', 14), -0.3, 1.25, 0));
    cab.add(at(cyl(0.32, 0.32, 0.08, '#e8463c', 14), -0.3, 1.52, 0));
    for (let i = 0; i < 6; i++) cab.add(at(sphere(0.07, '#c98b4a', 6, 5), -0.4 + (i % 3) * 0.1, 1.1 + Math.floor(i / 3) * 0.1, 0.05));
    this.bowl = at(new THREE.Group(), 0.4, 1.0, 0.1); cab.add(this.bowl);
    this.bowl.add(at(cyl(0.28, 0.2, 0.12, '#ff8fb8', 14), 0, 0.06, 0));
    cab.traverse(o => { if (o.isMesh) o.userData.station = 'treats'; });
    this.grid.blockRect(JAR.x - 0.9, JAR.z - 0.5, JAR.x + 0.9, JAR.z + 0.5, 0.1);
    this.treatsOut = [];
    // Wartebereich und Deko: Bank, Pflanze, Bilder, Schild
    const bench = rbox(3.0, 0.5, 0.8, '#bfe8dc', 0.1); at(bench, -5.6, 0.25, 3.6); s.add(bench);
    this.grid.blockRect(-7.1, 3.2, -4.1, 4.0, 0.1);
    s.add(at(cyl(0.35, 0.3, 0.6, '#c98b4a', 12), 7.6, 0.3, 4.6)); s.add(at(sphere(0.6, '#45b860', 12, 8), 7.6, 1.0, 4.6)); this.grid.blockCircle(7.6, 4.6, 0.5);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.0), new THREE.MeshStandardMaterial({ map: signTexture(t('street.vet'), { bg: '#ffffff', fg: '#2f8f7a', icon: '🩺' }), transparent: true }));
    at(sign, TABLE.x, 4.2, -5.75); s.add(sign);
    for (const [x, ic] of [[-6.5, '🐱'], [6.5, '🐶']]) {
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: signTexture(ic, { bg: '#fff6e6', fg: '#333', w: 128, h: 128 }) }));
      at(pic, x, 2.6, -5.75); s.add(pic);
    }
  }

  onEnter() {
    const app = this.app;
    // das Tier: eine Katze/ein Hund an der Leine, sonst Biscat
    const name = (app.leash || [])[0] || 'Biscat';
    if (this.pet) this.scene.remove(this.pet.group);
    this.pet = new Cat(name, coatFor(name), null);
    this.petHome();
    this.scene.add(this.pet.group);
    if (this.doc) this.scene.remove(this.doc.group);
    this.doc = staffPerson(app); this.doc.position.set(TABLE.x + 0.4, 0, TABLE.z - 1.3); this.scene.add(this.doc.group);
    setTimeout(() => { this.doc?.wave(); this.pet?.voice(); }, 700);
    this.addLabels([
      ['⚖️', 'vet.scale', SCALE.x, 2.6, SCALE.z, 'scale'],
      ['🩺', 'vet.check', TABLE.x - 1.0, 2.6, TABLE.z, 'check'],
      ['🩹', 'vet.shot', TABLE.x + 1.6, 2.6, TABLE.z, 'shot'],
      ['🍪', 'vet.treats', JAR.x, 2.4, JAR.z, 'treats'],
    ]);
  }

  // Tier sitzt auf dem Behandlungstisch
  petHome() {
    const p = this.pet;
    p.position.set(TABLE.x, TABLE.y, TABLE.z); p.facing = p.targetFacing = 0; p.group.rotation.set(0, 0, 0);
    p.play('sit', 9999);
    p.group.traverse(o => { if (o.isMesh) o.userData.station = 'check'; });
  }

  // aufs Tier tippen hilft bei den Stationen am Tisch
  tapStation() {
    const g = this.game;
    if (g?.type === 'check') this.press('listen');
    else if (g?.type === 'scale') this.press('add');
    else if (g?.type === 'treats') this.press('give');
  }

  begin(type) {
    const L = this.party.leader;
    if (type === 'scale') {
      L.faceTowards(SCALE.x, SCALE.z);
      this.pet.position.set(SCALE.x - 1.4, 1.3, SCALE.z); this.pet.play('sit', 9999);
      this.newWeigh();
    } else if (type === 'check') { L.faceTowards(TABLE.x, TABLE.z); this.petHome(); this.listens = 0; this.ears = 0; this.setTask(''); }
    else if (type === 'shot') { L.faceTowards(TABLE.x, TABLE.z); this.petHome(); this.newShot(); }
    else if (type === 'treats') {
      L.faceTowards(JAR.x, JAR.z);
      this.pet.position.set(JAR.x - 0.2, 0, JAR.z + 1.1); this.pet.play('sit', 9999); this.pet.faceTowards(L.position.x, L.position.z);
      this.newTreats();
    }
  }

  cleanup() {
    this.weights.forEach(w => w.parent?.remove(w)); this.weights = []; this.beam.rotation.z = 0;
    this.pans.forEach(p => { p.rotation.z = 0; });
    this.treatsOut.forEach(o => o.parent?.remove(o)); this.treatsOut = [];
    this.plaster?.parent?.remove(this.plaster); this.plaster = null;
    this.petHome();
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'scale') return this.addWeight();
    if (g.type === 'check') return id === 'ears' ? this.lookEars() : this.listen();
    if (g.type === 'shot') return this.pickPlaster(id, btn);
    if (g.type === 'treats') return this.giveTreat();
  }

  // ---------- Waage: so viele Gewichte, bis sie gerade steht (Mitzählen bleibt gesprochen) ----------
  newWeigh() {
    const g = this.game;
    this.weights.forEach(w => w.parent?.remove(w)); this.weights = [];
    g.want = this.big() ? 4 + Math.floor(Math.random() * 6) : 2 + Math.floor(Math.random() * 4);
    g.added = 0;
    this.tilt();
    this.setTask(raw('vet.weighq'), false);
    sayQueue(t('vet.weighq'));
  }

  tilt() {
    const g = this.game;
    const k = g ? (g.want - g.added) / g.want : 0;
    this.beam.rotation.z = 0.28 * k;
    this.pans.forEach(p => { p.rotation.z = -this.beam.rotation.z; });
    this.pet.position.y = 1.3 - Math.sin(this.beam.rotation.z) * 1.4;
  }

  addWeight() {
    const g = this.game;
    sfx.pop();
    g.added++;
    const w = rbox(0.3, 0.22, 0.3, '#8a8f98', 0.04);
    const i = this.weights.length;
    at(w, -0.3 + (i % 3) * 0.3, 0.12 + Math.floor(i / 3) * 0.24, (i % 2) * 0.1 - 0.05); this.pans[1].add(w); this.weights.push(w);
    this.tilt();
    say(String(g.added));
    if (g.added >= g.want) {
      g.busy = true;
      this.setTask('⚖️ ' + g.want, false);
      setTimeout(() => { if (this.game !== g) return; this.pet.voice(); this.count(); g.busy = false; if (this.game === g) this.newWeigh(); }, 1600);
    }
  }

  // ---------- Abhören und in die Ohren schauen (ohne Stimme) ----------
  listen() {
    const g = this.game;
    if (this.listens >= 3) return;
    this.listens++;
    sfx.tap(); setTimeout(() => sfx.tap(), 180);
    const heart = sphere(0.12, '#ff5d8f', 8, 6); at(heart, TABLE.x + rand(-0.3, 0.3), TABLE.y + 0.9, TABLE.z + 0.3); this.scene.add(heart); this.treatsOut.push(heart);
    const y0 = heart.position.y; this.tween(0.8, (k) => { heart.position.y = y0 + k * 0.8; heart.scale.setScalar(1 + Math.sin(k * 20) * 0.2); }, () => { heart.visible = false; });
    this.checkDone(g);
  }

  lookEars() {
    const g = this.game;
    if (this.ears >= 2) return;
    this.ears++;
    sfx.pop();
    const light = sphere(0.1, '#fff7a0', 8, 6); at(light, TABLE.x + (this.ears === 1 ? -0.15 : 0.15), TABLE.y + 0.85, TABLE.z + 0.2); this.scene.add(light); this.treatsOut.push(light);
    this.tween(0.6, (k) => light.scale.setScalar(1 + k * 1.5), () => { light.visible = false; });
    this.checkDone(g);
  }

  checkDone(g) {
    this.btnEls[0].style.opacity = this.listens >= 3 ? '0.4' : '';
    this.btnEls[1].style.opacity = this.ears >= 2 ? '0.4' : '';
    if (this.listens >= 3 && this.ears >= 2) {
      g.busy = true;
      setTimeout(() => {
        if (this.game !== g) return;
        this.pet.voice(); chatQ(t('vet.healthy'));
        this.count();
        this.listens = 0; this.ears = 0; this.btnEls.forEach(b => { b.style.opacity = ''; });
        g.busy = false;
      }, 900);
    }
  }

  // ---------- Impfung: kleiner Pieks, dann ein Pflaster in der richtigen Farbe ----------
  newShot() {
    const g = this.game;
    this.plaster?.parent?.remove(this.plaster); this.plaster = null;
    const opts = [...PLASTERS].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = opts; g.answer = Math.floor(Math.random() * 3);
    const want = opts[g.answer];
    const q = raw('vet.shotq').replace('{c}', raw('vet.c.' + want.id));
    // klein: hören, groß: lesen
    this.setTask(q, false);
    if (!this.big()) sayQueue(q.replace(/\|/g, ''));
    this.btnEls.forEach((k, i) => { k.style.background = opts[i].c; k.textContent = '🩹'; });
  }

  pickPlaster(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const pl = rbox(0.34, 0.04, 0.16, g.opts[i].c, 0.02);
    at(pl, 0.05, 0.62, -0.05); pl.rotation.y = 0.3; this.pet.group.add(pl); this.plaster = pl;
    pl.scale.setScalar(0.01); this.tween(0.3, (k) => pl.scale.setScalar(Math.max(0.01, k)));
    setTimeout(() => {
      if (this.game !== g) return;
      this.pet.voice(); this.count(); g.busy = false;
      if (this.game === g) setTimeout(() => { if (this.game === g && !g.busy) this.newShot(); }, 900);
    }, 1200);
  }

  // ---------- Leckerli: Zahl lesen, so viele in den Napf (Mitzählen bleibt gesprochen) ----------
  newTreats() {
    const g = this.game;
    this.treatsOut.forEach(o => o.parent?.remove(o)); this.treatsOut = [];
    g.want = this.big() ? 3 + Math.floor(Math.random() * 7) : 1 + Math.floor(Math.random() * 5);
    g.given = 0;
    const q = raw('vet.treatq').replace('{n}', g.want);
    this.setTask(q, false);
    sayQueue(q.replace(/\|/g, ''));
  }

  giveTreat() {
    const g = this.game;
    sfx.pop();
    g.given++;
    const c = sphere(0.08, '#c98b4a', 6, 5); at(c, JAR.x - 0.3, 1.6, JAR.z); this.scene.add(c); this.treatsOut.push(c);
    const from = c.position.clone(), to = new THREE.Vector3(JAR.x + 0.4 + rand(-0.12, 0.12), 1.12, JAR.z + 0.1 + rand(-0.1, 0.1));
    this.tween(0.4, (k) => { c.position.lerpVectors(from, to, ease(k)); c.position.y += Math.sin(Math.PI * k) * 0.4; });
    say(String(g.given));
    if (g.given >= g.want) {
      g.busy = true;
      setTimeout(() => {
        if (this.game !== g) return;
        this.pet.voice();
        this.treatsOut.forEach(o => { o.visible = false; });
        this.count(); g.busy = false;
        if (this.game === g) this.newTreats();
      }, 1400);
    }
  }

  // alle vier Sterne: Stempel in den Impfpass
  onStar() {
    if (!['scale', 'check', 'shot', 'treats'].every(k => this.stars[k])) return;
    const p = this.app.profile, name = this.pet.name;
    p.vetPass = p.vetPass || {}; p.vetPass[name] = new Date().toISOString().slice(0, 10); this.app.saveProfile();
    setTimeout(() => { if (this.app.current === this && this.app.profile === p) this.passport(name); }, 1500);
  }

  passport(name) {
    const app = this.app;
    if (this.game) this.endGame(true);
    const box = h('div', 'panel ds-license vet-pass');
    box.appendChild(h('div', 'ds-lic-icon', '📘✅'));
    const ti = wordEl('vet.pass'); ti.classList.add('ds-lic-title'); box.appendChild(ti);
    box.appendChild(h('div', 'ds-lic-name', name));
    box.appendChild(h('div', 'ds-lic-date', new Date().toLocaleDateString()));
    box.appendChild(app.ui.closeBtn());
    app.ui.openModal(box, 'center');
    app.ui.confetti(box, ['💚', '⭐', '🩹']);
    sfx.chime(); sayQueue(t('vet.got'));
  }

  updateExtra(dt, time) {
    this.doc?.update(dt, time);
    this.pet?.update(dt, time, null);
  }
}
