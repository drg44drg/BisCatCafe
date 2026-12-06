// Hundeschule: mit einem Hund üben. Kommandos (Sitz, Platz, Pfote), Ball holen, Slalom (Zahlen der Reihe nach)
// Hürden springen, Komm, Bei Fuß (ohne Stimme) und Warten an der Ampel. Vier Sterne an einem Besuch = Hundeführerschein.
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
const HUT = { x: 7.2, z: 3.2 };            // Komm: der Hund liegt vor seiner Hütte
const COME = { x: 1.6, z: 4.6 };           // ... und kommt hierher
const HEEL = [[-5.6, 5.1], [-3.0, 5.1], [-0.4, 5.1], [-0.4, 4.0]];   // Bei Fuß: Fähnchen
const CROSS = { x: -1.6, z0: -2.0, z1: -5.2 };   // Warten an der Ampel: kleiner Zebrastreifen
const COME_WORDS = ['come', 'sit', 'down'];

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
      come: { spot: [COME.x, COME.z], watch: [COME.x - 1.4, COME.z], buttons: () => this.big()
        ? COME_WORDS.map(w => ({ id: w, key: 'ds.c.' + w })).sort(() => Math.random() - 0.5)
        : [{ id: 'come', html: '📣 ', key: 'ds.c.come' }] },
      heel: { spot: [HEEL[0][0] - 1.2, HEEL[0][1]], watch: [-7.2, 4.0], buttons: () => [{ id: 'step', html: '🚩 ', key: 'ds.c.heel' }] },
      wait: { spot: [CROSS.x - 0.5, CROSS.z0 + 0.4], watch: [CROSS.x - 2.0, CROSS.z0 + 1.0], buttons: () => [{ id: 'stay', html: '✋ ', key: 'ds.c.stay' }, { id: 'go', html: '🚶 ', key: 'ds.c.go' }] },
    };
  }

  goal(type) { return { cmd: 3, fetch: 3, come: 3, wait: 2 }[type] || 1; }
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
    // Komm: Decke vor der Hütte
    const rug = rbox(1.4, 0.04, 1.0, '#8fc3ff', 0.02); at(rug, HUT.x, 0.03, HUT.z - 0.1); rug.userData.station = 'come'; s.add(rug);
    // Bei Fuß: vier Fähnchen
    this.flags = HEEL.map(([x, z], i) => {
      const g = new THREE.Group(); at(g, x, 0, z); s.add(g);
      g.add(at(cyl(0.04, 0.04, 1.1, '#ffffff', 6), 0, 0.55, 0));
      const f = rbox(0.4, 0.26, 0.03, ['#e8463c', '#ffc93c', '#3cb46e', '#3c8ce8'][i], 0.02); at(f, 0.22, 0.95, 0); g.add(f);
      g.traverse(o => { if (o.isMesh) o.userData.station = 'heel'; });
      return g;
    });
    // Warten an der Ampel: Zebrastreifen und eine kleine Ampel
    for (let i = 0; i < 5; i++) { const st = rbox(1.6, 0.03, 0.34, '#ffffff', 0.01); at(st, CROSS.x, 0.02, CROSS.z0 - 0.55 - i * 0.62); st.userData.station = 'wait'; s.add(st); }
    const road = rbox(2.2, 0.015, 3.4, '#8a8f98', 0.01); at(road, CROSS.x, 0.01, (CROSS.z0 + CROSS.z1) / 2 - 0.1); road.userData.station = 'wait'; s.add(road);
    const pole = new THREE.Group(); at(pole, CROSS.x + 1.3, 0, CROSS.z0 + 0.1); s.add(pole);
    pole.add(at(cyl(0.06, 0.06, 1.5, '#3a3f48', 8), 0, 0.75, 0));
    pole.add(at(rbox(0.36, 0.7, 0.24, '#3a3f48', 0.05), 0, 1.7, 0));
    this.redLamp = sphere(0.11, '#e8463c', 12, 8); at(this.redLamp, 0, 1.86, 0.13); pole.add(this.redLamp);
    this.greenLamp = sphere(0.11, '#3cb46e', 12, 8); at(this.greenLamp, 0, 1.54, 0.13); pole.add(this.greenLamp);
    pole.traverse(o => { if (o.isMesh) o.userData.station = 'wait'; });
    this.grid.blockCircle(CROSS.x + 1.3, CROSS.z0 + 0.1, 0.3);
    this.setLight('red');
  }

  setLight(c) {
    this.light = c;
    this.redLamp.material.emissive = new THREE.Color(c === 'red' ? '#ff2a1a' : '#000000');
    this.greenLamp.material.emissive = new THREE.Color(c === 'green' ? '#22ff66' : '#000000');
    this.redLamp.material.color.set(c === 'red' ? '#ff5a4a' : '#5a2a2a');
    this.greenLamp.material.color.set(c === 'green' ? '#5aff8a' : '#2a4a2a');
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
      ['📣', 'ds.come', HUT.x, 2.4, HUT.z + 0.4, 'come'],
      ['🚩', 'ds.heel', -3.0, 2.0, 5.1, 'heel'],
      ['🚦', 'ds.wait', CROSS.x, 2.3, -4.2, 'wait'],
    ]);
  }

  dogTo(x, z, cb, speed = 3.0) { this.dog.goTo(x, z, cb, speed); }

  begin(type) {
    const L = this.party.leader;
    if (type === 'cmd') { L.faceTowards(HOME.x, HOME.z); this.dogTo(HOME.x, HOME.z, () => this.dog.faceTowards(L.position.x, L.position.z)); this.newCmd(); }
    else if (type === 'fetch') { L.faceTowards(FETCH.x + 3, FETCH.z - 2); this.dogTo(FETCH.x - 0.8, FETCH.z + 1.0); this.setTask(''); }
    else if (type === 'slalom') { this.dogTo(-3.6, 3.0); this.next = 1; this.newSlalom(); }
    else if (type === 'jump') { this.dogTo(1.0, -3.6, () => this.dog.faceTowards(10, -3.6)); this.hurdle = 0; this.setTask(''); }
    else if (type === 'come') { L.faceTowards(HUT.x, HUT.z); this.game.busy = true; this.dogTo(HUT.x, HUT.z, () => this.comeReady(), 3.4); this.setTask(''); }
    else if (type === 'heel') { this.flag = 0; this.game.busy = true; this.dogTo(L.position.x + 0.1, L.position.z - 0.7, () => { this.dog.faceTowards(10, L.position.z); if (this.game) this.game.busy = false; }); this.setTask(''); }
    else if (type === 'wait') { this.setLight('red'); this.game.busy = true; this.dogTo(CROSS.x + 0.4, CROSS.z0 + 0.4, () => { this.dog.faceTowards(CROSS.x, CROSS.z1); if (this.game) { this.game.busy = false; this.waitTask(); } }); L.faceTowards(CROSS.x, CROSS.z1); }
  }

  cleanup() {
    this.ball.visible = false;
    this.dog.play('sit', 0.1);
    this.cones.forEach(c => c.scale.setScalar(1));
    this.setLight('red');
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'cmd') return this.pickCmd(id, btn);
    if (g.type === 'fetch') return this.throwBall();
    if (g.type === 'slalom') return this.pickCone(id, btn);
    if (g.type === 'jump') return this.jumpNext();
    if (g.type === 'come') return this.callDog(id, btn);
    if (g.type === 'heel') return this.heelStep();
    if (g.type === 'wait') return this.pickLight(id, btn);
  }

  // ---------- Komm: Hund liegt vor der Hütte und kommt angelaufen ----------
  comeReady() {
    const g = this.game; if (!g || g.type !== 'come') return;
    this.dog.faceTowards(COME.x, COME.z); this.dog.play('sleep', 60);
    g.busy = false;
    if (this.big()) this.btnEls.forEach(k => this.hop(k));
  }

  callDog(id, btn) {
    const g = this.game;
    if (id !== 'come') { sfx.boing(); this.hop(btn); return; }
    g.busy = true; sfx.pop(); say(t('ds.c.come'));
    const L = this.party.leader; L.wave(0.4);
    this.dog.play('sit', 0.3, () => {
      this.dogTo(L.position.x + 0.7, L.position.z - 0.3, () => {
        if (this.game !== g) return;
        this.dog.faceTowards(L.position.x, L.position.z); this.dog.voice(); this.dog.play('sit', 1.2);
        this.count();
        if (this.game === g) setTimeout(() => { if (this.game === g) this.dogTo(HUT.x, HUT.z, () => this.comeReady(), 2.4); }, 1300);
      }, 3.6);
    });
  }

  // ---------- Bei Fuß: zusammen von Fähnchen zu Fähnchen (ohne Stimme) ----------
  heelStep() {
    const g = this.game;
    g.busy = true; sfx.pop();
    const [x, z] = HEEL[this.flag];
    const L = this.party.leader;
    const side = () => { const a = L.facing; return [L.position.x - Math.cos(a) * 0.8, L.position.z + Math.sin(a) * 0.8]; };
    this.walk(x, z - 0.5, () => {
      if (this.game !== g) return;
      const f = this.flags[this.flag];
      this.tween(0.5, (k) => { f.rotation.y = k * Math.PI * 2; });
      this.flag++;
      if (this.flag >= HEEL.length) {
        this.dog.voice(); this.count();
        setTimeout(() => { if (this.game !== g) return; this.flag = 0; this.walk(HEEL[0][0] - 1.2, HEEL[0][1], () => { if (this.game === g) g.busy = false; }); }, 900);
      } else g.busy = false;
    });
    // der Hund läuft dicht daneben mit
    g.heelT = setInterval(() => {
      if (this.game !== g) { clearInterval(g.heelT); return; }
      const [dx, dz] = side(); this.dog.goTo(dx, dz, null, 3.2);
      if (!g.busy) clearInterval(g.heelT);
    }, 250);
  }

  // ---------- Warten an der Ampel: bei Rot warten, bei Grün gehen ----------
  waitTask() { this.setTask(this.light === 'red' ? '🔴 ' + t('ds.redq') : '🟢 ' + t('ds.greenq'), this.light === 'green' || !this.big()); }

  pickLight(id, btn) {
    const g = this.game;
    const want = this.light === 'red' ? 'stay' : 'go';
    if (id !== want) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    sfx.pop(); say(t('ds.c.' + id));
    g.busy = true;
    if (id === 'stay') {
      this.dog.play('sit', 2.4);
      setTimeout(() => { if (this.game !== g) return; this.setLight('green'); sfx.chime(); g.busy = false; this.waitTask(); }, 2200);
      return;
    }
    const L = this.party.leader;
    this.dogTo(CROSS.x + 0.4, CROSS.z1, null, 1.8);
    this.walk(CROSS.x - 0.3, CROSS.z1, () => {
      if (this.game !== g) return;
      this.dog.voice(); this.setLight('red');
      this.count();
      if (this.game !== g) return;
      this.dogTo(CROSS.x + 0.4, CROSS.z0 + 0.4, () => this.dog.faceTowards(CROSS.x, CROSS.z1), 1.8);
      this.walk(CROSS.x - 0.5, CROSS.z0 + 0.4, () => { if (this.game !== g) return; L.faceTowards(CROSS.x, CROSS.z1); g.busy = false; this.waitTask(); });
    });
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
    if (g && ['fetch', 'jump', 'heel', 'come', 'wait'].includes(g.type)) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  // vier Sterne an einem Besuch (egal welche): Hundeführerschein
  onStar() {
    if (Object.keys(this.stars).filter(k => this.stars[k]).length !== 4) return;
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
