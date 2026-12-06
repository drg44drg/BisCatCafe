// Fahrt über Land: mit dem Bus direkt zum Bauernhof, oder mit dem Bus zum Bahnhof und
// dort in den Zug umsteigen. Unterwegs: Bäume, Kühe, ein Fluss mit Brücke, ein Storch im Nest.
// Man muss nichts tun, nur schauen (ca. 20 Sekunden). Mit ⏩ geht es schneller.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, signTexture } from './toy.js';
import { sfx, chat } from './audio.js';
import { t, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export function makeBus() {
  const g = new THREE.Group();
  g.add(at(rbox(6.0, 2.2, 2.3, '#ffc93c', 0.3), 0, 1.6, 0));
  g.add(at(rbox(6.05, 0.3, 2.35, '#3c8ce8', 0.1), 0, 0.75, 0));
  for (let i = 0; i < 5; i++) g.add(at(rbox(0.9, 0.8, 0.05, '#9fd3f0', 0.05, { transparent: true, opacity: 0.3 }), -2.2 + i * 1.05, 2.05, 1.16));
  g.add(at(rbox(0.05, 1.0, 1.9, '#9fd3f0', 0.05), 3.01, 2.0, 0));
  g.add(at(rbox(0.7, 1.5, 0.05, '#6b7a8a', 0.03), 2.4, 1.35, 1.17));
  for (const x of [-1.9, 1.9]) for (const z of [-1.1, 1.1]) { const w = cyl(0.45, 0.45, 0.3, '#2b2b33', 16); w.rotation.x = Math.PI / 2; at(w, x, 0.45, z); g.add(w); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), new THREE.MeshBasicMaterial({ map: signTexture('🚌 1', { bg: '#2b2b33', fg: '#ffd23f' }), transparent: true }));
  sign.rotation.y = Math.PI / 2; at(sign, 3.03, 2.5, 0); g.add(sign);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makeTrain() {
  const g = new THREE.Group();
  const car = (x, col, loco) => {
    g.add(at(rbox(loco ? 4.2 : 5.0, 2.2, 2.2, col, 0.2), x, 1.6, 0));
    g.add(at(rbox(loco ? 4.2 : 5.0, 0.3, 2.25, '#ffffff', 0.05), x, 2.3, 0));
    if (!loco) for (let i = 0; i < 4; i++) g.add(at(rbox(0.8, 0.7, 0.05, '#9fd3f0', 0.04, { transparent: true, opacity: 0.3 }), x - 1.8 + i * 1.2, 1.9, 1.11));
    else { g.add(at(rbox(0.05, 0.9, 1.6, '#9fd3f0', 0.04), x + 2.11, 2.0, 0)); g.add(at(sphere(0.18, '#fff7cf', 8, 6), x + 2.12, 1.0, 0.6)); }
    for (const dx of [-1.5, 1.5]) for (const z of [-0.9, 0.9]) { const w = cyl(0.35, 0.35, 0.2, '#3b3b42', 12); w.rotation.x = Math.PI / 2; at(w, x + dx, 0.4, z); g.add(w); }
  };
  car(5.0, '#e8463c', true); car(0, '#e8463c'); car(-5.2, '#e8463c');
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function makeCow() {
  const g = new THREE.Group();
  const body = rbox(1.4, 0.8, 0.7, '#ffffff', 0.25); at(body, 0, 0.9, 0); g.add(body);
  for (const [x, z] of [[-0.3, 0.36], [0.35, -0.36], [0.1, 0.36]]) g.add(at(rbox(0.35, 0.3, 0.02, '#2b2b33', 0.05), x, 1.0, z));
  g.add(at(rbox(0.5, 0.5, 0.45, '#ffffff', 0.15), 0.85, 1.15, 0));
  g.add(at(rbox(0.3, 0.25, 0.4, '#ffb3c6', 0.1), 1.12, 1.05, 0));
  for (const z of [-0.15, 0.15]) g.add(at(cyl(0.03, 0.05, 0.18, '#e6ddd0', 6), 0.85, 1.48, z));
  for (const [x, z] of [[-0.5, -0.25], [-0.5, 0.25], [0.5, -0.25], [0.5, 0.25]]) g.add(at(cyl(0.09, 0.09, 0.55, '#ffffff', 6), x, 0.3, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export { makeCow };

const LEN = 220;   // so lang ist die Strecke

export class Fahrt {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bfe6ff');
    this.scene.fog = new THREE.Fog('#bfe6ff', 40, 110);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#9fc78a', 1.7));
    const sun = new THREE.DirectionalLight('#fff4e0', 2.0); sun.position.set(10, 20, 12); this.scene.add(sun);
    this.buildLand();
    this.bus = makeBus(); this.train = makeTrain();
    this.scene.add(this.bus, this.train);
  }

  // lange Landschaft: Wiesen, Hügel, Bäume, Kühe, Fluss mit Brücke, Storchennest, Bahnhof
  buildLand() {
    const s = this.scene;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 120, 120), new THREE.MeshStandardMaterial({ color: '#9fd38a' }));
    ground.rotation.x = -Math.PI / 2; at(ground, LEN / 2, 0, 0); s.add(ground);
    s.add(at(rbox(LEN + 100, 0.06, 3.2, '#6b7280', 0.02), LEN / 2, 0.03, 2.0));         // Straße
    s.add(at(rbox(LEN + 100, 0.08, 2.4, '#b8a89a', 0.02), LEN / 2, 0.04, -3.0));        // Gleisbett
    for (const z of [-3.5, -2.5]) s.add(at(rbox(LEN + 100, 0.1, 0.12, '#8a8f98', 0.02), LEN / 2, 0.12, z));
    for (let x = -40; x < LEN + 50; x += 1.2) s.add(at(rbox(0.25, 0.06, 1.8, '#8a5a3a', 0.01), x, 0.08, -3.0));
    for (let x = -40; x < LEN + 50; x += 6) s.add(at(rbox(1.6, 0.02, 0.15, '#ffffff', 0.01), x, 0.07, 2.0));
    // Hügel hinten
    for (let x = -30; x < LEN + 60; x += 22) { const hl = sphere(rand(10, 16), pick(['#8fca7a', '#86c070', '#a0d690']), 16, 10); hl.scale.y = 0.35; at(hl, x, 0, -28 - rand(0, 8)); s.add(hl); }
    // Bäume und Felder
    for (let x = -30; x < LEN + 50; x += rand(5, 9)) {
      const z = pick([-8, -10, -13, 7, 9]);
      s.add(at(cyl(0.2, 0.25, 1.6, '#8a5a3a', 8), x, 0.8, z));
      for (let i = 0; i < 3; i++) s.add(at(sphere(0.9, pick(['#45b860', '#3f9a52', '#5cc26e']), 12, 8), x + rand(-0.3, 0.3), 2.0 + i * 0.4, z));
    }
    for (let x = 20; x < LEN; x += 55) for (let r = 0; r < 6; r++) s.add(at(rbox(12, 0.15, 0.6, pick(['#e0c060', '#c9a84a']), 0.02), x, 0.08, -16 - r * 1.4));
    // Kühe auf der Weide
    for (const [x, z, ry] of [[30, 7, 0.4], [34, 9, -0.6], [80, -8, 2.6], [140, 8, 0.2], [146, 10, 3.0]]) { const c = makeCow(); c.rotation.y = ry; at(c, x, 0, z); s.add(c); }
    for (let x = 24; x < 40; x += 2) s.add(at(rbox(0.1, 0.9, 0.1, '#c98b4a', 0.02), x, 0.45, 5.5));
    s.add(at(rbox(16, 0.08, 0.08, '#c98b4a', 0.02), 32, 0.75, 5.5));
    // Fluss mit Brücke
    const RX = 100;
    s.add(at(rbox(8, 0.05, 120, '#7cc4f0', 0.02), RX, 0.05, 0));
    s.add(at(rbox(9, 0.4, 3.6, '#b8a89a', 0.05), RX, 0.3, 2.0));
    s.add(at(rbox(9, 0.4, 2.6, '#9aa0a6', 0.05), RX, 0.3, -3.0));
    for (const z of [3.8, 0.2, -1.6, -4.4]) s.add(at(rbox(9, 0.5, 0.1, '#8a5a3a', 0.02), RX, 0.75, z));
    for (let i = 0; i < 3; i++) { const duck = sphere(0.25, '#ffffff', 8, 6); at(duck, RX + rand(-2, 2), 0.15, -12 - i * 3); s.add(duck); }
    // Storchennest auf einem Mast
    const SX = 160;
    s.add(at(cyl(0.15, 0.15, 6, '#8a8f98', 8), SX, 3, -7));
    s.add(at(cyl(1.0, 0.8, 0.5, '#a0603a', 12), SX, 6.2, -7));
    const stork = new THREE.Group(); at(stork, SX, 6.5, -7); s.add(stork);
    stork.add(at(sphere(0.35, '#ffffff', 10, 8), 0, 0.4, 0));
    stork.add(at(rbox(0.5, 0.15, 0.4, '#2b2b33', 0.05), -0.25, 0.45, 0));
    stork.add(at(cyl(0.05, 0.06, 0.6, '#ffffff', 6), 0.25, 0.85, 0));
    stork.add(at(sphere(0.15, '#ffffff', 8, 6), 0.3, 1.15, 0));
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#e8463c' })); beak.rotation.z = -Math.PI / 2; at(beak, 0.6, 1.12, 0); stork.add(beak);
    for (const z of [-0.1, 0.1]) stork.add(at(cyl(0.025, 0.025, 0.5, '#e8463c', 5), 0, 0.05, z));
    this.stork = stork;
    // Bahnhof in der Mitte der Strecke
    const BX = 60;
    s.add(at(rbox(16, 0.6, 2.4, '#d8cfc2', 0.05), BX, 0.3, -5.5));
    const hall = new THREE.Group(); at(hall, BX, 0, -8.5); s.add(hall);
    hall.add(at(rbox(10, 4, 3, '#f4ead2', 0.1), 0, 2, 0));
    hall.add(at(rbox(10.6, 0.6, 3.6, '#b8503c', 0.1), 0, 4.2, 0));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshStandardMaterial({ map: signTexture(t('ride.station'), { bg: '#ffffff', fg: '#3c8ce8', icon: '🚉' }), transparent: true }));
    at(sign, 0, 3.3, 1.52); hall.add(sign);
    s.add(at(cyl(0.6, 0.6, 0.1, '#ffffff', 16), BX + 5, 3.2, -5.2));
    this.stationX = BX;
    // Bushaltestellen-Schild am Anfang
    s.add(at(cyl(0.06, 0.06, 2.6, '#8a8f98', 6), 0, 1.3, 4.2));
    const hs = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ map: signTexture('H', { bg: '#ffd23f', fg: '#2f8f4a', w: 128, h: 128 }) }));
    at(hs, 0, 2.7, 4.25); s.add(hs);
  }

  // app.ride = { via: 'bus' | 'train', to: 'farm' | 'street' }
  enter() {
    const r = this.app.ride || { via: 'bus', to: 'farm' };
    this.ride = r;
    this.t = 0; this.speed = 1;
    this.phase = r.via === 'train' ? 'bus1' : 'bus';
    this.party = this.app.party;
    this.bus.visible = true; this.train.visible = r.via === 'train';
    this.bus.position.set(-6, 0, 2.0);
    this.train.position.set(this.stationX - 6, 0, -3.0);
    this.sit(this.bus);
    this.app.ui.showHud(true);
    // ⏩ schneller
    this.ff = h('button', 'round-btn ride-ff', '⏩');
    onTap(this.ff, () => { sfx.tap(); this.speed = this.speed > 1 ? 1 : 3; this.ff.classList.toggle('on', this.speed > 1); });
    document.body.appendChild(this.ff);
    const tag = h('div', 'ride-tag');
    tag.appendChild(wordEl(r.to === 'farm' ? 'ride.tofarm' : 'ride.tocity', { cls: 'small' }));
    tag.insertAdjacentText('afterbegin', r.to === 'farm' ? '🚜 ' : '🏙️ ');
    document.body.appendChild(tag); this.tag = tag;
    sfx.honk();
    chat(t(r.to === 'farm' ? 'ride.tofarm' : 'ride.tocity'));
    this.camX = 0;
  }

  // Figuren sitzen am Fenster
  sit(vehicle) {
    const P = this.party;
    vehicle.add(P.group);
    P.members.forEach((m, i) => {
      m.stop?.(); m.setPose('sit'); m.sitHeight = 1.1;
      m.position.set((vehicle === this.train ? -0.8 : -1.1) + i * 1.2, 0, 0.7);
      m.facing = m.targetFacing = 0; m.group.rotation.y = 0;
    });
  }

  exit() {
    this.ff?.remove(); this.tag?.remove();
    this.party.members.forEach(m => { m.sitHeight = undefined; m.setPose('stand'); });
    this.scene.remove(this.party.group);
    this.party.group.parent?.remove(this.party.group);
  }

  onTap() {}

  update(dt, time) {
    const d = dt * this.speed;
    this.t += d;
    const V = 9;
    if (this.phase === 'bus') {
      this.bus.position.x += V * d;
      if (this.bus.position.x > LEN - 10) this.arrive();
    } else if (this.phase === 'bus1') {
      // bis zum Bahnhof, dann umsteigen
      const target = this.stationX - 14;
      this.bus.position.x = Math.min(target, this.bus.position.x + V * d);
      if (this.bus.position.x >= target) { this.phase = 'change'; this.changeT = 0; sfx.bell(); chat(t('ride.change')); }
    } else if (this.phase === 'change') {
      this.changeT += d;
      if (this.changeT > 1.6 && this.party.group.parent !== this.train) { this.sit(this.train); sfx.whistle(); }
      if (this.changeT > 2.6) this.phase = 'train';
    } else if (this.phase === 'train') {
      this.train.position.x += V * 1.3 * d;
      if (this.train.position.x > LEN - 10) this.arrive();
    }
    const veh = this.phase === 'train' || (this.phase === 'change' && this.changeT > 1.6) ? this.train : this.bus;
    this.party.update(dt, time);
    this.party.members.forEach(m => { m.position.y = 0; });
    if (this.stork) this.stork.rotation.y = Math.sin(time * 0.5) * 0.4;
    this.camX += (veh.position.x + 3 - this.camX) * Math.min(1, dt * 3);
    const portrait = this.camera.aspect < 1;
    this.camera.position.set(this.camX, portrait ? 9 : 6.5, portrait ? 24 : 17);
    this.camera.lookAt(this.camX, 1.5, -1);
  }

  arrive() {
    if (this.arrived === this.t) return;
    if (this.going) return;
    this.going = true;
    sfx.chime();
    setTimeout(() => { this.going = false; this.app.go(this.ride.to, 'ride'); }, 300);
  }
}
