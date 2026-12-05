// Hundeschule: mit einem Hund üben. Kommandos (Sitz, Platz, Pfote), Ball holen, Slalom (Zahlen der Reihe nach)
// und Hürden springen (ohne Stimme). Hat man alle vier Sterne an einem Besuch, gibt es den Hundeführerschein.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick } from './toy.js';
import { staffPerson } from './familie.js';
import { Cat, coatFor } from './cats.js';
import { isDog } from './data.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, wordEl } from './i18n.js';
import { ROOM } from './markt.js';
import { SportHall } from './sport.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const ease = (k) => k * k * (3 - 2 * k);

const HOME = { x: -1.0, z: 0.6 };
const CMDS = [{ id: 'sit', icon: '🐕' }, { id: 'down', icon: '🛏️' }, { id: 'paw', icon: '🐾' }];
const CONES = [[-6.5, -3.8], [-4.6, -2.2], [-6.2, -0.6], [-4.2, 1.0], [-6.0, 2.4]];
const HURDLES = [[2.0, -3.6], [4.0, -3.6], [6.0, -3.6], [7.6, -2.0]];
const FETCH = { x: 4.0, z: 2.4 };

export class Hundeschule extends SportHall {
  constructor(app) {
    super(app, { accent: '#ff8f3c', street: 'dogschool' });
    this.prefix = 'ds.';
    this.helloKey = 'ds.hello';
    this.planId = 'walk';
    this.stations = {
      cmd: { spot: [HOME.x + 1.6, HOME.z + 1.4], watch: [HOME.x + 2.6, HOME.z + 2.2], buttons: () => CMDS.map(c => ({ id: c.id, html: c.icon + ' ', key: 'ds.c.' + c.id })) },
      fetch: { spot: [FETCH.x - 1.6, FETCH.z + 1.6], watch: [FETCH.x - 0.6, FETCH.z + 2.4], buttons: () => [{ id: 'throw', html: '🎾 ', key: 'ds.throw' }] },
      slalom: { spot: [-3.0, 3.6], watch: [-2.0, 4.4], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      jump: { spot: [1.0, -1.6], watch: [0.2, -0.6], buttons: () => [{ id: 'hop', html: '🦘 ', key: 'ds.hop' }] },
    };
  }

  goal(type) { return type === 'cmd' || type === 'fetch' ? 3 : 1; }
  big() { return this.app.profile?.level === 'big'; }

  buildRoom() {
    const s = this.scene;
    s.background = new THREE.Color('#bfe6ff');
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#9fd38a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#93ca7e'; x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 6); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), new THREE.MeshStandardMaterial({ map: tex }));
    ground.rotation.x = -Math.PI / 2; ground.userData.floor = true; ground.receiveShadow = true; s.add(ground);
    for (let x0 = ROOM.x0; x0 < ROOM.x1; x0 += 1.5) s.add(at(rbox(0.12, 1.0, 0.12, '#c98b4a', 0.03), x0, 0.5, ROOM.z0));
    s.add(at(rbox(18, 0.1, 0.06, '#c98b4a', 0.02), 0, 0.8, ROOM.z0));
    for (let z = ROOM.z0; z <= ROOM.z1; z += 1.5) { s.add(at(rbox(0.12, 1.0, 0.12, '#c98b4a', 0.03), ROOM.x1, 0.5, z)); if (z < 3.0 || z > 4.6) s.add(at(rbox(0.12, 1.0, 0.12, '#c98b4a', 0.03), ROOM.x0, 0.5, z)); }
    this.doorPivot = at(new THREE.Group(), ROOM.x0 + 0.15, 0, 4.6); s.add(this.doorPivot);
    const gate = rbox(0.14, 1.0, 1.6, '#ff8f3c', 0.06); at(gate, 0, 0.6, -0.8); gate.userData.exit = true; this.doorPivot.add(gate);
    const path = rbox(1.6, 0.06, 1.8, '#e6ddd0', 0.03); at(path, ROOM.x0 + 1, 0.03, 3.8); path.userData.exit = true; s.add(path);
    // Hundehütte und Häuser dahinter
    const hut = new THREE.Group(); at(hut, 7.2, 0, 4.4); s.add(hut);
    hut.add(at(rbox(1.6, 1.1, 1.4, '#ffd9a0', 0.06), 0, 0.55, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.7, 4), new THREE.MeshStandardMaterial({ color: '#e8463c' })); roof.rotation.y = Math.PI / 4; at(roof, 0, 1.45, 0); hut.add(roof);
    hut.add(at(rbox(0.6, 0.7, 0.05, '#5a3a2a', 0.1), 0, 0.4, 0.71));
    this.grid.blockRect(6.2, 3.5, 8.2, 5.3, 0.1);
    [['#f4ead2', -11], ['#ffe7c2', -3], ['#f8e1ec', 5], ['#dfe6ea', 12]].forEach(([col, hx]) => {
      const hs = rbox(7.6, 9, 2, col, 0.1); at(hs, hx, 4.5, -10); s.add(hs);
      for (const wx of [-2.2, 0, 2.2]) for (const wy of [2.5, 5, 7.5]) s.add(at(rbox(1, 1.4, 0.1, '#9fd3f0', 0.05), hx + wx, wy, -8.95));
    });
  }

  build() {
    const s = this.scene;
    this.cones = CONES.map(([x, z], i) => {
      const g = new THREE.Group(); at(g, x, 0, z); s.add(g);
      g.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' }))); g.children[0].position.y = 0.35;
      g.add(at(cyl(0.2, 0.22, 0.08, '#ffffff', 12), 0, 0.4, 0));
      g.traverse(o => { if (o.isMesh) { o.userData.station = 'slalom'; o.castShadow = true; } });
      this.grid.blockCircle(x, z, 0.35);
      return g;
    });
    this.hurdles = HURDLES.map(([x, z]) => {
      const g = new THREE.Group(); at(g, x, 0, z); s.add(g);
      for (const dz of [-0.5, 0.5]) g.add(at(cyl(0.05, 0.05, 0.7, '#ffffff', 6), 0, 0.35, dz));
      g.add(at(rbox(0.06, 0.06, 1.0, '#e8463c', 0.02), 0, 0.45, 0));
      g.traverse(o => { if (o.isMesh) o.userData.station = 'jump'; });
      return g;
    });
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#3c8ce8', side: THREE.DoubleSide }));
    tun.rotation.z = Math.PI / 2; at(tun, 6.0, 0.45, -1.0); tun.rotation.y = Math.PI / 2; tun.userData.station = 'jump'; s.add(tun);
    this.grid.blockRect(1.6, -4.4, 8.4, -0.2, 0.1);
    const mat = rbox(2.2, 0.05, 1.4, '#ffd9a0', 0.02); at(mat, HOME.x, 0.03, HOME.z); mat.userData.station = 'cmd'; s.add(mat);
    this.ball = sphere(0.14, '#c8f03c', 12, 8); this.ball.visible = false; s.add(this.ball);
  }

  onEnter() {
    const app = this.app;
    // der Übungshund: ein Hund an der Leine, sonst Bello
    const name = (app.leash || []).find(isDog) || 'Bello';
    if (this.dog) this.scene.remove(this.dog.group);
    this.dog = new Cat(name, coatFor(name), null);
    this.dog.position.set(HOME.x, 0, HOME.z); this.dog.facing = this.dog.targetFacing = 0;
    this.dog.group.traverse(o => { if (o.isMesh) o.userData.station = 'cmd'; });
    this.scene.add(this.dog.group);
    if (this.trainer) this.scene.remove(this.trainer.group);
    this.trainer = staffPerson(app); this.trainer.position.set(HOME.x - 1.6, 0, HOME.z - 0.6); this.scene.add(this.trainer.group);
    setTimeout(() => { this.trainer?.wave(); this.dog?.voice(); }, 700);
    this.addLabels([
      ['🐕', 'ds.cmd', HOME.x, 2.0, HOME.z, 'cmd'],
      ['🎾', 'ds.fetch', FETCH.x, 1.6, FETCH.z, 'fetch'],
      ['🔢', 'ds.slalom', -5.4, 2.0, -0.6, 'slalom'],
      ['🦘', 'ds.jump', 5.0, 2.0, -3.6, 'jump'],
    ]);
  }

  dogTo(x, z, cb, speed = 3.0) { this.dog.goTo(x, z, cb, speed); }

  begin(type) {
    const L = this.party.leader;
    if (type === 'cmd') { L.faceTowards(HOME.x, HOME.z); this.dogTo(HOME.x, HOME.z, () => this.dog.faceTowards(L.position.x, L.position.z)); this.newCmd(); }
    else if (type === 'fetch') { L.faceTowards(FETCH.x + 3, FETCH.z - 2); this.dogTo(FETCH.x - 0.8, FETCH.z + 1.0); this.setTask(''); }
    else if (type === 'slalom') { this.dogTo(-3.6, 3.0); this.next = 1; this.newSlalom(); }
    else if (type === 'jump') { this.dogTo(1.0, -3.6, () => this.dog.faceTowards(10, -3.6)); this.hurdle = 0; this.setTask(''); }
  }

  cleanup() {
    this.ball.visible = false;
    this.dog.play('sit', 0.1);
    this.cones.forEach(c => c.scale.setScalar(1));
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'cmd') return this.pickCmd(id, btn);
    if (g.type === 'fetch') return this.throwBall();
    if (g.type === 'slalom') return this.pickCone(id, btn);
    if (g.type === 'jump') return this.jumpNext();
  }

  // ---------- Kommandos: klein hört man es, groß liest man es ----------
  newCmd() {
    const g = this.game;
    const c = pick(CMDS);
    g.want = c.id;
    this.setTask((this.big() ? '' : c.icon + ' ') + t('ds.c.' + c.id), false);
    if (!this.big()) sayQueue(t('ds.cmdq').replace('{c}', t('ds.c.' + c.id)));
  }

  pickCmd(id, btn) {
    const g = this.game;
    if (id !== g.want) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); say(t('ds.c.' + id));
    const d = this.dog;
    if (id === 'sit') d.play('sit', 1.8);
    else if (id === 'down') d.play('sleep', 1.8);
    else { d.play('sit', 1.8); const leg = d.legs[1]; this.tween(1.4, (k) => { leg.rotation.x = -1.3 * Math.sin(Math.PI * k); }); }
    setTimeout(() => { if (this.game !== g) return; d.voice(); g.busy = false; this.count(); if (this.game === g) this.newCmd(); }, 1900);
  }

  // ---------- Ball holen (ohne Stimme) ----------
  throwBall() {
    const g = this.game;
    g.busy = true; sfx.pop();
    const L = this.party.leader; L.wave(0.4);
    const from = new THREE.Vector3(L.position.x, 1.2, L.position.z), to = new THREE.Vector3(FETCH.x + rand(1.5, 3.0), 0.14, FETCH.z + rand(-2.4, 0.8));
    this.ball.visible = true;
    this.tween(0.9, (k) => { this.ball.position.lerpVectors(from, to, k); this.ball.position.y += Math.sin(Math.PI * k) * 2.2; });
    this.dogTo(to.x, to.z, () => {
      this.ball.visible = false; this.dog.voice();
      this.dogTo(L.position.x + 0.8, L.position.z - 0.4, () => {
        this.dog.faceTowards(L.position.x, L.position.z); this.dog.play('sit', 1.2);
        g.busy = false; this.count();
      }, 2.6);
    }, 3.4);
  }

  // ---------- Slalom: Hütchen in der richtigen Reihenfolge ----------
  newSlalom() {
    const g = this.game;
    const n = this.next;
    const others = [1, 2, 3, 4, 5].filter(v => v !== n).sort(() => Math.random() - 0.5).slice(0, 2);
    g.opts = [n, ...others].sort(() => Math.random() - 0.5);
    this.setTask(t('ds.slalomq'), false);
    if (n === 1) sayQueue(t('ds.slalomq'));
    this.btnEls.forEach((k, i) => { k.style.background = '#ffd9a0'; k.textContent = String(g.opts[i]); });
  }

  pickCone(i, btn) {
    const g = this.game;
    if (g.opts[i] !== this.next) { sfx.boing(); this.hop(btn); return; }
    g.busy = true; sfx.pop();
    const [x, z] = CONES[this.next - 1];
    say(String(this.next));
    const cone = this.cones[this.next - 1];
    this.dogTo(x + 0.6, z + 0.2, () => {
      cone.scale.setScalar(1.15);
      this.next++;
      g.busy = false;
      if (this.next > 5) { this.dog.voice(); this.count(); this.next = 1; this.cones.forEach(c => c.scale.setScalar(1)); if (this.game === g) this.newSlalom(); }
      else this.newSlalom();
    });
  }

  // ---------- Hürden und Tunnel (ohne Stimme) ----------
  jumpNext() {
    const g = this.game;
    g.busy = true; sfx.pop();
    const d = this.dog;
    const [x, z] = HURDLES[this.hurdle];
    const sx = d.position.x, sz = d.position.z;
    const tx = x + (this.hurdle === 3 ? 0 : 1.0), tz = this.hurdle === 3 ? z + 1.2 : z;
    d.state = 'anim'; d.anim = 'hop'; d.animT = 0; d.animDur = 1.0;
    this.tween(0.9, (k) => { d.position.x = sx + (tx - sx) * k; d.position.z = sz + (tz - sz) * k; d.targetFacing = Math.atan2(tx - sx, tz - sz); }, () => {
      this.hurdle++;
      if (this.hurdle >= HURDLES.length) {
        // erst nach dem Zurücklaufen wieder springen lassen
        d.voice(); this.count();
        setTimeout(() => { if (this.game === g) { this.hurdle = 0; g.busy = false; this.dogTo(1.0, -3.6, () => this.dog.faceTowards(10, -3.6)); } }, 900);
      } else g.busy = false;
    });
  }

  count() {
    const g = this.game;
    if (g && (g.type === 'fetch' || g.type === 'jump')) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  // alle vier Sterne an einem Besuch: Hundeführerschein
  onStar() {
    if (!['cmd', 'fetch', 'slalom', 'jump'].every(k => this.stars[k])) return;
    const p = this.app.profile;
    p.dogLicense = true; this.app.saveProfile();   // gilt sofort für genau diesen Spielstand
    setTimeout(() => { if (this.app.current === this && this.app.profile === p) this.license(); }, 1500);
  }

  license() {
    const app = this.app, p = app.profile;
    p.dogLicense = true; app.saveProfile();
    if (this.game) this.endGame(true);
    const box = h('div', 'panel ds-license');
    box.appendChild(h('div', 'ds-lic-icon', '🐕🏅'));
    const ti = wordEl('ds.license'); ti.classList.add('ds-lic-title'); box.appendChild(ti);
    box.appendChild(h('div', 'ds-lic-name', `${p.name || ''} & ${this.dog.name}`));
    box.appendChild(h('div', 'ds-lic-date', new Date().toLocaleDateString()));
    box.appendChild(app.ui.closeBtn());
    app.ui.openModal(box, 'center');
    app.ui.confetti(box, ['🐾', '⭐', '🏅']);
    sfx.chime(); sayQueue(t('ds.got'));
  }

  updateExtra(dt, time) {
    this.trainer?.update(dt, time);
    this.dog?.update(dt, time, null);
  }
}
