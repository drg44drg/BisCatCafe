// Freizeitpark (mit dem Zug erreichbar, wie der See). Zuerst baut man das Eingangstor fertig
// (Baustellen-Grundsatz, Fortschritt bleibt gespeichert), dann laufen die Fahrgeschäfte:
// Karussell (Pferd nach Farbe bzw. Rechnung), Riesenrad, kleine Raupenbahn (nicht wild, ohne Looping),
// Autoscooter (zur richtigen Fahne fahren). Nichts ist gruselig, niemand fällt, ein Stern pro Station.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { tbox } from './texturen.js';
import { staffPerson } from './familie.js';
import { sfx, say, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { leaveOutside } from './linien.js';

const ease = (k) => k * k * (3 - 2 * k);
export const FUN = { x0: -18, x1: 18, z0: -10, z1: 10 };
export const GATE_PARTS = 8;
const GATE = { x: -3, z: 4.2 };
const CAROUSEL = { x: -10, z: -3.2, r: 3.2 };
const FERRIS = { x: 0.5, z: -7.2, r: 5.2, y: 6.4 };
const COASTER = { x: 10.5, z: -4.6 };
const BUMPER = { x: 10, z: 4.4, w: 8, d: 4.4 };
const CANDY = { x: -13.5, z: 5.2 };
// Farben der Karussellpferde und Autoscooter-Fahnen
const COLS = [
  { id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' },
  { id: 'green', c: '#45b860' }, { id: 'pink', c: '#ff7ab0' }, { id: 'white', c: '#ffffff' },
];

function numSprite(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.strokeStyle = '#2b2b33'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#2b2b33'; g.font = 'bold 80px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  s.scale.set(0.8, 0.8, 1); s.renderOrder = 5;
  return s;
}

// Holzpferd fürs Karussell (Blick in +x)
function horseModel(col) {
  const g = new THREE.Group();
  g.add(at(rbox(1.1, 0.5, 0.42, col, 0.2), 0, 0.85, 0));                        // Körper
  const neck = rbox(0.3, 0.6, 0.3, col, 0.12); neck.rotation.z = -0.5; at(neck, 0.5, 1.2, 0); g.add(neck);
  g.add(at(rbox(0.5, 0.28, 0.28, col, 0.12), 0.72, 1.45, 0));                    // Kopf
  g.add(at(rbox(0.16, 0.5, 0.1, '#7a5236', 0.04), 0.42, 1.32, 0));              // Mähne
  for (const [x, z] of [[-0.38, -0.14], [-0.38, 0.14], [0.38, -0.14], [0.38, 0.14]]) g.add(at(rbox(0.12, 0.55, 0.12, col, 0.05), x, 0.42, z));
  g.add(at(rbox(0.5, 0.06, 0.46, '#ffd23f', 0.03), -0.05, 1.12, 0));           // Sattel
  const tail = rbox(0.1, 0.45, 0.1, '#7a5236', 0.04); tail.rotation.z = 0.5; at(tail, -0.62, 0.95, 0); g.add(tail);
  for (const z of [-0.15, 0.15]) g.add(at(sphere(0.04, '#2b2b33', 6, 5), 0.88, 1.52, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Raupe für die kleine Achterbahn: drei Wagen, vorne ein freundliches Gesicht
function caterpillar() {
  const cars = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group();
    c.add(at(rbox(1.3, 0.55, 1.0, i % 2 ? '#7ccf5a' : '#5cb84a', 0.22), 0, 0.3, 0));
    c.add(at(rbox(1.0, 0.1, 0.8, '#ffd23f', 0.04), 0, 0.62, 0));               // Sitz
    if (i === 0) {
      c.add(at(sphere(0.48, '#7ccf5a', 14, 10), 0.75, 0.75, 0));
      for (const z of [-0.18, 0.18]) { c.add(at(sphere(0.12, '#ffffff', 8, 6), 1.15, 0.9, z)); c.add(at(sphere(0.06, '#2b2b33', 6, 5), 1.24, 0.9, z)); }
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#e8463c' }));
      smile.rotation.set(Math.PI, Math.PI / 2, 0); at(smile, 1.2, 0.68, 0); c.add(smile);
      for (const z of [-0.2, 0.2]) { c.add(at(cyl(0.025, 0.025, 0.4, '#2b2b33', 5), 0.7, 1.35, z)); c.add(at(sphere(0.07, '#ff7ab0', 6, 5), 0.7, 1.57, z)); }
    }
    c.traverse(o => { if (o.isMesh) o.castShadow = true; });
    cars.push(c);
  }
  return cars;
}

function bumperCar(col) {
  const g = new THREE.Group();
  g.add(at(rbox(1.5, 0.35, 1.05, '#2b2b33', 0.15), 0, 0.2, 0));               // Gummirand
  g.add(at(rbox(1.35, 0.4, 0.9, col, 0.18), 0, 0.45, 0));
  g.add(at(rbox(0.5, 0.35, 0.8, col, 0.12), -0.4, 0.75, 0));                  // Lehne
  g.add(at(cyl(0.03, 0.03, 2.2, '#8a8f98', 5), -0.55, 1.6, 0));               // Stange zur Decke
  g.add(at(sphere(0.08, '#ffd23f', 6, 5), -0.55, 2.75, 0));
  { const m_ = at(cyl(0.16, 0.16, 0.04, '#2b2b33', 10), 0.35, 0.8, 0); m_.rotation.z = 0.5; g.add(m_); }   // Lenkrad
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Freizeitpark extends SportHall {
  constructor(app) {
    super(app, { accent: '#e8463c', street: 'fun', room: FUN, doorZ: 7.4, view: { h: 0.72, look: 1.6 } });
    this.prefix = 'fz.';
    this.helloKey = 'fz.hello';
    this.planId = 'fun';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      gate: { spot: [GATE.x, GATE.z + 2.2], watch: [GATE.x + 1.6, GATE.z + 2.8], buttons: () => [{ id: 'build', html: '🔨 ', key: 'fz.build' }] },
      carousel: { spot: [CAROUSEL.x + 1.0, CAROUSEL.z + CAROUSEL.r + 1.4], watch: [CAROUSEL.x + 2.6, CAROUSEL.z + CAROUSEL.r + 2.2], buttons: three },
      ferris: { spot: [FERRIS.x, FERRIS.z + 2.6], watch: [FERRIS.x + 1.6, FERRIS.z + 3.4], buttons: () => [{ id: 'ride', html: '🎡 ', key: 'fz.ride' }] },
      coaster: { spot: [COASTER.x - 1.0, COASTER.z + 3.6], watch: [COASTER.x + 0.6, COASTER.z + 4.4], buttons: () => [{ id: 'go', html: '🐛 ', key: 'fz.go' }] },
      bumper: { spot: [BUMPER.x - BUMPER.w / 2 - 0.6, BUMPER.z + 1.2], watch: [BUMPER.x - BUMPER.w / 2 - 1.2, BUMPER.z + 2.4], buttons: three },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  gateDone() { return (this.app.profile?.funGate || 0) >= GATE_PARTS; }
  goal(type) { return type === 'bumper' ? 3 : type === 'carousel' || type === 'coaster' ? 2 : 1; }

  // ---------- Gelände: Wiese, Wege, Zaun, Bäume, kleiner Bahnhof als Ausgang ----------
  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#c5e6fa');
    s.fog = new THREE.Fog('#d3ecfa', 60, 170);
    const grass = tbox(R.x1 - R.x0 + 0.2, 0.2, R.z1 - R.z0 + 0.2, 'plaster', '#9fd38a', 5, 0.02, 'xz'); at(grass, 0, -0.1, 0); grass.userData.floor = true; s.add(grass);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: '#a8d890' })); far.rotation.x = -Math.PI / 2; at(far, 0, -0.12, 0); s.add(far);
    // helle Wege
    const path = (x, z, w, d) => { const p = tbox(w, 0.2, d, 'blocks', '#eadfcf', 2, 0.02, 'xz'); at(p, x, -0.08, z); p.userData.floor = true; s.add(p); };
    path(0, 6.6, R.x1 - R.x0, 2.4); path(-6, 1.6, 2.2, 8); path(6, 1.6, 2.2, 8); path(0, -1.4, 26, 2.2);
    // Zaun hinten mit Bäumen dahinter
    for (let x = R.x0; x <= R.x1; x += 1.2) s.add(at(rbox(0.12, 1.0, 0.12, '#ffffff', 0.03), x, 0.5, R.z0 - 0.2));
    s.add(at(rbox(R.x1 - R.x0, 0.1, 0.08, '#ffffff', 0.02), 0, 0.85, R.z0 - 0.2));
    for (let x = -60; x < 60; x += rand(4, 7)) for (let k = 0; k < 2; k++) s.add(at(sphere(rand(1.8, 2.8), pick(['#3f9a52', '#45b860', '#5cc26e']), 10, 8), x, 2 + k * 1.4, R.z0 - 6 - rand(0, 6)));
    for (const [tx, tz] of [[-17, 1.2], [17, 1.0], [-17.2, -8], [17.2, 8.8]]) {
      s.add(at(cyl(0.25, 0.3, 2.0, '#8a5a3a', 10), tx, 1.0, tz));
      for (let i = 0; i < 3; i++) s.add(at(sphere(0.95, pick(['#45b860', '#3f9a52', '#5cc26e']), 12, 8), tx + rand(-0.3, 0.3), 2.4 + i * 0.4, tz));
      this.grid.blockCircle(tx, tz, 0.6);
    }
    // Lichterketten über dem Hauptweg
    this.bulbs = [];
    for (let i = 0; i < 2; i++) {
      const z = 5.6 + i * 2;
      for (let x = R.x0 + 4; x < R.x1 - 2; x += 1.1) {
        const b = sphere(0.09, pick(['#ff5d5d', '#ffd23f', '#5dc8ff', '#7ce87c', '#ff9ad8']), 6, 5);
        at(b, x, 3.4 - Math.sin(((x - R.x0) / 4.4) % 1 * Math.PI) * 0.5, z); s.add(b); this.bulbs.push(b);
      }
    }
    // kleiner Bahnhof als Ausgang (links vorne), wie am See
    this.doorPivot = new THREE.Group(); s.add(this.doorPivot);
    const plat = tbox(2.6, 0.3, 3.4, 'blocks', '#d8cfc2', 2, 0.05); at(plat, R.x0 + 1.2, 0.15, this.doorZ); plat.userData.exit = true; s.add(plat);
    const pole = cyl(0.07, 0.07, 2.6, '#8a8f98', 6); at(pole, R.x0 + 0.5, 1.3, this.doorZ - 1.4); pole.userData.exit = true; s.add(pole);
    const hs = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ map: signTexture('🚉', { bg: '#ffffff', fg: '#3c8ce8', w: 128, h: 128 }) }));
    at(hs, R.x0 + 0.5, 2.7, this.doorZ - 1.34); hs.userData.exit = true; s.add(hs);
    const shelter = new THREE.Group(); at(shelter, R.x0 + 0.6, 0, this.doorZ + 0.8); s.add(shelter);
    shelter.add(at(tbox(0.12, 2.4, 2.2, 'wood', '#c98b4a', 1, 0.03), -0.3, 1.2, 0));
    shelter.add(at(tbox(1.4, 0.14, 2.6, 'tiles', '#b8503c', 1, 0.04), 0.3, 2.45, 0));
    shelter.traverse(o => { o.userData.exit = true; });
  }

  build() {
    const s = this.scene;
    const mark = (o, st) => o.traverse(m => { if (m.isMesh) m.userData.station = st; });
    this.flying = [];
    // ----- Eingangstor: acht Teile, die man selbst einsetzt (bleibt gespeichert) -----
    const gate = new THREE.Group(); at(gate, GATE.x, 0, GATE.z); s.add(gate); this.gate = gate;
    const parts = [];
    for (const sx of [-1, 1]) {
      parts.push(at(tbox(0.8, 1.6, 0.8, 'blocks', '#ff8f3c', 1, 0.08), sx * 2.2, 0.8, 0));
      parts.push(at(tbox(0.8, 1.6, 0.8, 'blocks', '#ffc93c', 1, 0.08), sx * 2.2, 2.4, 0));
    }
    parts.push(at(rbox(5.4, 0.6, 0.9, '#e8463c', 0.15), 0, 3.5, 0));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshStandardMaterial({ map: signTexture(t('fz.name'), { bg: '#fffdf4', fg: '#e8463c', icon: '🎡' }), transparent: true }));
    const signG = new THREE.Group(); signG.add(at(rbox(4.4, 1.0, 0.12, '#ffffff', 0.08), 0, 0, -0.02)); signG.add(at(sign, 0, 0, 0.06)); at(signG, 0, 4.3, 0.2);
    parts.push(signG);
    for (const sx of [-1, 1]) {
      const f = new THREE.Group(); at(f, sx * 2.2, 3.8, 0);
      f.add(at(cyl(0.03, 0.03, 1.2, '#8a8f98', 5), 0, 0.6, 0));
      f.add(at(rbox(0.6, 0.36, 0.03, sx < 0 ? '#3c8ce8' : '#45b860', 0.02), 0.32, 1.0, 0));
      parts.push(f);
    }
    parts.forEach(p => { p.visible = false; gate.add(p); p.traverse(o => { if (o.isMesh) o.castShadow = true; }); });
    this.gateParts = parts;
    this.grid.blockCircle(GATE.x - 2.2, GATE.z, 0.6); this.grid.blockCircle(GATE.x + 2.2, GATE.z, 0.6);
    // Baustelle davor: Absperrung, Bauteile-Stapel, Hütchen
    this.site = new THREE.Group(); at(this.site, GATE.x, 0, GATE.z); s.add(this.site);
    for (const sx of [-1, 1]) this.site.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' })), sx * 3.4, 0.35, 0.8));
    const bar = rbox(6.4, 0.16, 0.08, '#ffffff', 0.02); at(bar, 0, 0.6, 0.8); this.site.add(bar);
    for (let i = 0; i < 8; i++) this.site.add(at(rbox(0.75, 0.16, 0.08, '#e8463c', 0.01), -2.8 + i * 0.8, 0.6, 0.85));
    this.pile = new THREE.Group(); at(this.pile, 3.2, 0, 1.8); this.site.add(this.pile);
    for (let i = 0; i < 4; i++) this.pile.add(at(rbox(0.7, 0.3, 0.7, pick(['#ff8f3c', '#ffc93c', '#e8463c']), 0.06), (i % 2) * 0.3 - 0.15, 0.16 + i * 0.3, 0));
    mark(gate, 'gate'); mark(this.site, 'gate');
    // ----- Karussell -----
    const car = new THREE.Group(); at(car, CAROUSEL.x, 0, CAROUSEL.z); s.add(car);
    car.add(at(cyl(CAROUSEL.r + 0.2, CAROUSEL.r + 0.3, 0.4, '#f4ead2', 32), 0, 0.2, 0));
    this.carSpin = new THREE.Group(); car.add(this.carSpin);
    this.carSpin.add(at(cyl(CAROUSEL.r, CAROUSEL.r, 0.12, '#c99a62', 32), 0, 0.45, 0));
    this.carSpin.add(at(cyl(0.45, 0.45, 4.2, '#ffd23f', 16), 0, 2.5, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(CAROUSEL.r + 0.5, 1.6, 12), new THREE.MeshStandardMaterial({ color: '#e8463c', flatShading: true })); at(roof, 0, 5.0, 0); this.carSpin.add(roof); this.carRoof = roof;
    roof.material.transparent = true;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const st = rbox(0.9, 0.5, 0.06, i % 2 ? '#ffffff' : '#e8463c', 0.03); st.rotation.y = -a + Math.PI / 2; at(st, Math.cos(a) * (CAROUSEL.r + 0.35), 4.05, Math.sin(a) * (CAROUSEL.r + 0.35)); this.carSpin.add(st); }
    this.carSpin.add(at(sphere(0.25, '#ffd23f', 10, 8), 0, 5.9, 0));
    this.horses = COLS.map((c, i) => {
      const a = i / COLS.length * Math.PI * 2;
      const hg = new THREE.Group(); at(hg, Math.cos(a) * (CAROUSEL.r - 0.9), 0.5, Math.sin(a) * (CAROUSEL.r - 0.9)); hg.rotation.y = -a - Math.PI / 2;
      hg.add(at(cyl(0.04, 0.04, 4.0, '#ffd23f', 6), 0, 2.0, 0));
      const horse = horseModel(c.c); hg.add(horse); hg.userData.horse = horse; hg.userData.ph = i * 1.1;
      this.carSpin.add(hg);
      return hg;
    });
    mark(car, 'carousel');
    this.grid.blockCircle(CAROUSEL.x, CAROUSEL.z, CAROUSEL.r + 0.3);
    // ----- Riesenrad -----
    const fw = new THREE.Group(); at(fw, FERRIS.x, 0, FERRIS.z); s.add(fw);
    for (const z of [-0.7, 0.7]) for (const sx of [-1, 1]) { const leg = rbox(0.3, FERRIS.y + 0.6, 0.3, '#8a8f98', 0.05); leg.rotation.z = sx * 0.28; at(leg, sx * 1.0, FERRIS.y / 2, z); fw.add(leg); }
    fw.add(at(rbox(3.4, 0.4, 2.2, '#d8cfc2', 0.06), 0, 0.2, 0));
    this.wheel = new THREE.Group(); at(this.wheel, 0, FERRIS.y, 0); fw.add(this.wheel);
    for (const z of [-0.55, 0.55]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(FERRIS.r, 0.1, 6, 40), new THREE.MeshStandardMaterial({ color: '#ffffff' })); at(rim, 0, 0, z); this.wheel.add(rim);
      for (let i = 0; i < 8; i++) { const sp = rbox(0.08, FERRIS.r * 2, 0.08, '#ffffff', 0.02); sp.rotation.z = i * Math.PI / 8; at(sp, 0, 0, z); this.wheel.add(sp); }
    }
    { const m_ = at(cyl(0.3, 0.3, 1.6, '#ffd23f', 12), 0, 0, 0); m_.rotation.x = Math.PI / 2; this.wheel.add(m_); }
    this.gondolas = [];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + i / 8 * Math.PI * 2;
      const hang = new THREE.Group(); at(hang, Math.cos(a) * FERRIS.r, Math.sin(a) * FERRIS.r, 0); this.wheel.add(hang);
      const gd = new THREE.Group(); hang.add(gd);
      const col = COLS[i % 5].c;
      gd.add(at(rbox(1.5, 0.7, 1.1, col, 0.16), 0, -1.05, 0));
      gd.add(at(rbox(1.5, 0.08, 1.1, col, 0.03), 0, -0.05, 0));
      for (const x of [-0.7, 0.7]) gd.add(at(cyl(0.03, 0.03, 0.9, '#8a8f98', 5), x, -0.5, 0));
      { const m_ = at(cyl(0.05, 0.05, 1.2, '#8a8f98', 5), 0, 0, 0); m_.rotation.x = Math.PI / 2; gd.add(m_); }
      gd.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.gondolas.push(gd);
    }
    mark(fw, 'ferris');
    this.grid.blockRect(FERRIS.x - 2.0, FERRIS.z - 1.4, FERRIS.x + 2.0, FERRIS.z + 1.2, 0);
    // ----- kleine Raupenbahn: geschlossene Strecke mit sanften Hügeln -----
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      pts.push(new THREE.Vector3(COASTER.x + Math.cos(a) * 5.2, 0.7 + Math.max(0, Math.sin(a * 2)) * 1.3, COASTER.z + Math.sin(a) * 2.6));
    }
    this.track = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    for (const off of [-0.35, 0.35]) {
      const side = this.track.getSpacedPoints(160).map(p => p.clone());
      const rail = [];
      for (let i = 0; i < side.length; i++) {
        const tg = this.track.getTangentAt(i / side.length); const n = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
        rail.push(side[i].clone().addScaledVector(n, off));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail, true), 200, 0.07, 6, true), new THREE.MeshStandardMaterial({ color: '#e8463c' }));
      s.add(tube);
    }
    for (let i = 0; i < 24; i++) { const p = this.track.getPointAt(i / 24); s.add(at(cyl(0.08, 0.1, p.y, '#ffffff', 6), p.x, p.y / 2, p.z)); }
    this.cars = caterpillar(); this.cars.forEach(c => s.add(c));
    this.coasterU = 0.75; this.placeCars(this.coasterU);
    const plat = tbox(3.0, 0.4, 1.4, 'wood', '#c99a62', 1, 0.05); at(plat, COASTER.x - 0.6, 0.2, COASTER.z + 3.6); s.add(plat);
    const coasterHit = new THREE.Mesh(new THREE.BoxGeometry(11, 2.5, 5.6), new THREE.MeshBasicMaterial({ visible: false })); at(coasterHit, COASTER.x, 1.2, COASTER.z); s.add(coasterHit);
    mark(coasterHit, 'coaster'); this.cars.forEach(c => mark(c, 'coaster'));
    this.grid.blockRect(COASTER.x - 5.8, COASTER.z - 3.0, COASTER.x + 5.8, COASTER.z + 2.9, 0);
    // ----- Autoscooter: Fläche mit Dach, drei Fahnen, drei Wagen -----
    const B = BUMPER;
    const arena = new THREE.Group(); at(arena, B.x, 0, B.z); s.add(arena);
    arena.add(at(rbox(B.w, 0.16, B.d, '#5a6270', 0.04), 0, 0.08, 0));
    for (const [x, z, w, d] of [[0, -B.d / 2, B.w, 0.15], [-B.w / 2, 0, 0.15, B.d], [B.w / 2, 0, 0.15, B.d]]) arena.add(at(rbox(w, 0.4, d, '#ffd23f', 0.05), x, 0.28, z));
    for (const [x, z] of [[-B.w / 2, -B.d / 2], [B.w / 2, -B.d / 2], [-B.w / 2, B.d / 2], [B.w / 2, B.d / 2]]) arena.add(at(cyl(0.1, 0.1, 3.0, '#8a8f98', 6), x, 1.5, z));
    const net = rbox(B.w, 0.08, B.d, '#3c3f48', 0.02); net.material = net.material.clone(); net.material.transparent = true; net.material.opacity = 0.15; at(net, 0, 3.0, 0); arena.add(net);
    for (let i = 0; i < 10; i++) arena.add(at(rbox(B.w / 10, 0.4, 0.06, i % 2 ? '#ffffff' : '#3c8ce8', 0.02), -B.w / 2 + (i + 0.5) * B.w / 10, 3.2, B.d / 2));
    this.flags = [0, 1, 2].map(i => {
      const fg = new THREE.Group(); at(fg, B.x - B.w / 2 + 1.6 + i * 2.6, 0, B.z - B.d / 2 + 0.3); s.add(fg);
      fg.add(at(cyl(0.04, 0.04, 1.8, '#ffffff', 6), 0, 0.9, 0));
      const cloth = rbox(0.7, 0.45, 0.03, '#ffffff', 0.02); cloth.material = cloth.material.clone(); at(cloth, 0.36, 1.55, 0); fg.add(cloth); fg.userData.cloth = cloth;
      mark(fg, 'bumper');
      return fg;
    });
    this.bcars = ['#e8463c', '#3c8ce8', '#45b860'].map((c, i) => { const bc = bumperCar(c); at(bc, B.x - B.w / 2 + 1.4 + i * 2.6, 0.16, B.z + 1.2); bc.rotation.y = Math.PI / 2; s.add(bc); bc.userData.home = bc.position.clone(); return bc; });
    this.bcars.slice(1).forEach(bc => { bc.userData.wander = rand(0, 6); });
    mark(arena, 'bumper'); this.bcars.forEach(bc => mark(bc, 'bumper'));
    this.grid.blockRect(B.x - B.w / 2, B.z - B.d / 2, B.x + B.w / 2, B.z + B.d / 2, 0);
    // ----- Zuckerwatte-Stand (Deko) und Luftballons -----
    const k = new THREE.Group(); at(k, CANDY.x, 0, CANDY.z); s.add(k);
    k.add(at(tbox(2.4, 1.6, 1.4, 'wood', '#ff9ad8', 1, 0.08), 0, 0.8, 0));
    const awn = rbox(2.8, 0.14, 1.9, '#ffffff', 0.05); awn.rotation.x = -0.18; at(awn, 0, 2.6, 0.3); k.add(awn);
    for (const x of [-1.2, 1.2]) k.add(at(cyl(0.05, 0.05, 1.1, '#ffffff', 6), x, 2.05, 0.9));
    const csign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.45), new THREE.MeshStandardMaterial({ map: signTexture(t('fz.candy'), { bg: '#fffdf4', fg: '#d6458e', icon: '🍭' }), transparent: true }));
    at(csign, 0, 1.4, 0.72); k.add(csign);
    for (let i = 0; i < 3; i++) { const cc = sphere(0.22, '#ffc2e6', 10, 8); cc.scale.y = 1.2; at(cc, -0.6 + i * 0.6, 1.95, 0.4); k.add(cc); k.add(at(cyl(0.02, 0.02, 0.3, '#ffffff', 5), -0.6 + i * 0.6, 1.7, 0.4)); }
    this.grid.blockRect(CANDY.x - 1.3, CANDY.z - 0.8, CANDY.x + 1.3, CANDY.z + 0.8, 0.1);
    this.balloons = [];
    for (let i = 0; i < 5; i++) {
      const bg = new THREE.Group(); at(bg, CANDY.x + 2.0, 0, CANDY.z + 0.2); s.add(bg);
      const col = pick(['#e8463c', '#3c8ce8', '#ffc93c', '#45b860', '#ff7ab0']);
      const bl = sphere(0.3, col, 12, 10); bl.scale.y = 1.2; at(bl, rand(-0.4, 0.4), 2.6 + rand(0, 0.6), rand(-0.3, 0.3)); bg.add(bl);
      const str = cyl(0.01, 0.01, bl.position.y - 1.0, '#ffffff', 4); at(str, bl.position.x / 2, (bl.position.y + 1.0) / 2, bl.position.z / 2); bg.add(str);
      bg.userData.ph = i; this.balloons.push(bl);
    }
  }

  // Raupenwagen auf der Strecke an Stelle u (0..1) aufstellen
  placeCars(u) {
    this.cars.forEach((c, i) => {
      const uu = ((u - i * 0.045) % 1 + 1) % 1;
      const p = this.track.getPointAt(uu), tg = this.track.getTangentAt(uu);
      c.position.copy(p);
      c.rotation.set(0, -Math.atan2(tg.z, tg.x), Math.atan2(tg.y, Math.hypot(tg.x, tg.z)));
    });
  }

  showGate() {
    const n = this.app.profile?.funGate || 0;
    this.gateParts.forEach((p, i) => { p.visible = i < n; });
    const done = n >= GATE_PARTS;
    this.site.visible = !done;
    this.bulbs.forEach(b => { b.material.emissive = new THREE.Color(done ? b.material.color : '#000000'); b.material.emissiveIntensity = done ? 0.6 : 0; });
  }

  onEnter() {
    this.showGate();
    const ppl = [];
    const add = (x, z, f) => { const p = staffPerson(this.app); p.position.set(x, 0, z); p.facing = p.targetFacing = f; this.scene.add(p.group); ppl.push(p); return p; };
    (this.staff || []).forEach(p => this.scene.remove(p.group));
    this.staff = ppl;
    this.builder = add(GATE.x + 3.6, GATE.z + 1.4, -Math.PI / 2);
    this.candyMan = add(CANDY.x, CANDY.z - 0.2, 0);
    add(CAROUSEL.x + CAROUSEL.r + 1.2, CAROUSEL.z + 1.6, -Math.PI / 2);
    this.builder.group.visible = !this.gateDone();
    setTimeout(() => this.candyMan?.wave(), 900);
    this.labelList();
  }

  labelList() {
    const done = this.gateDone();
    (this.stHandles || []).forEach(l => { l.remove(); const i = this.labels.indexOf(l); if (i >= 0) this.labels.splice(i, 1); });
    const list = done ? [
      ['🎠', 'fz.carousel', CAROUSEL.x, 6.6, CAROUSEL.z, 'carousel'],
      ['🎡', 'fz.ferris', FERRIS.x, FERRIS.y + FERRIS.r + 1.6, FERRIS.z, 'ferris'],
      ['🐛', 'fz.coaster', COASTER.x, 3.4, COASTER.z, 'coaster'],
      ['🚗', 'fz.bumper', BUMPER.x, 3.9, BUMPER.z, 'bumper'],
    ] : [['🚧', 'fz.gate', GATE.x, 3.0, GATE.z, 'gate']];
    const before = this.labels.length;
    this.addLabels(list);
    this.stHandles = this.labels.slice(before);
  }

  // Solange das Tor nicht fertig ist, führt jede Station zur Baustelle
  start(type) {
    if (!this.gateDone()) type = 'gate';
    else if (type === 'gate') type = 'carousel';
    super.start(type);
  }

  goExit() {
    if (this.game) this.endGame();
    sfx.tap();
    this.walk(this.doorSpot.x + 0.6, this.doorSpot.z, () => leaveOutside(this.app, 'fun'));
  }

  // Figur in ein Fahrgeschäft setzen (bleibt dort, bis die Fahrt zu Ende ist)
  board(m, obj, x, y, z, ry, sit = true) {
    m.stop();
    obj.add(m.group);
    m.position.set(x, y, z);
    m.facing = m.targetFacing = ry; m.group.rotation.set(0, ry, 0);
    if (sit) { m.setPose('sit'); m.sitHeight = 0.62; } else m.setPose('stand');
  }

  // wieder aussteigen, neben der Station
  unboard(members, x, z) {
    members.forEach((m, i) => {
      this.party.group.add(m.group);
      m.position.set(x + i * 0.7, 0, z); m.setPose('stand'); m.sitHeight = undefined;
      m.group.rotation.set(0, 0, 0); m.facing = m.targetFacing = 0;
    });
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    if (type === 'gate') { L.faceTowards(GATE.x, GATE.z); this.setTask(`🔨 ${this.app.profile.funGate || 0} / ${GATE_PARTS}`, false); this.counterEl.textContent = this.app.profile.funGate || 0; return; }
    if (type === 'carousel') { L.faceTowards(CAROUSEL.x, CAROUSEL.z); this.carRoof.material.opacity = 0.3; this.newHorse(); return; }
    if (type === 'ferris') { L.faceTowards(FERRIS.x, FERRIS.z); this.setTask(''); return; }
    if (type === 'coaster') { L.faceTowards(COASTER.x, COASTER.z); this.setTask(''); return; }
    if (type === 'bumper') { this.board(L, this.bcars[0], -0.15, 0.2, 0, Math.PI / 2); this.newFlag(); return; }
    g.step = 0;
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.horses.forEach(h => { h.children.filter(c => c.isSprite).forEach(c => h.remove(c)); });
    this.flags.forEach(f => { f.children.filter(c => c.isSprite).forEach(c => f.remove(c)); f.userData.cloth.material.color.set('#ffffff'); });
    const me = this.bcars[0]; me.position.copy(me.userData.home); me.rotation.y = Math.PI / 2;
    this.carRoof.material.opacity = 1;
    this.riding = null;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'gate') return this.buildPart();
    if (g.type === 'carousel') return this.pickHorse(id, btn);
    if (g.type === 'ferris') return this.rideWheel();
    if (g.type === 'coaster') return this.rideCoaster();
    if (g.type === 'bumper') return this.pickFlag(id, btn);
  }

  tapStation() { if (this.game?.type === 'gate') this.buildPart(); }

  // ---------- Eingangstor bauen: Teil für Teil, der Fortschritt bleibt ----------
  buildPart() {
    const g = this.game, p = this.app.profile;
    const n = p.funGate || 0;
    if (n >= GATE_PARTS || g.busy) return;
    g.busy = true; sfx.pop();
    this.builder?.wave?.();
    const part = this.gateParts[n];
    const from = new THREE.Vector3(); this.pile.getWorldPosition(from); from.y = 1.0;
    const to = part.position.clone(); const gw = new THREE.Vector3(); this.gate.getWorldPosition(gw); to.add(gw);
    const fly = part.clone(); fly.visible = true; this.scene.add(fly); this.flying.push(fly);
    this.tween(0.7, (k) => { fly.position.lerpVectors(from, to, ease(k)); fly.position.y += Math.sin(Math.PI * k) * 1.5; }, () => {
      fly.parent?.remove(fly);
      p.funGate = n + 1; this.app.saveProfile();
      this.showGate();
      this.counterEl.textContent = p.funGate;
      this.setTask(`🔨 ${p.funGate} / ${GATE_PARTS}`, false);
      if (p.funGate >= GATE_PARTS) {
        sfx.chime(); setTimeout(() => sfx.organ(), 500);
        say(t('fz.gatedone'));
        this.reward();
        this.builder.group.visible = false;
        setTimeout(() => { if (this.game === g) this.endGame(); this.labelList(); }, 2600);
        return;
      }
      g.busy = false;
    });
  }

  // ---------- Karussell: aufs richtige Pferd steigen, dann zwei Runden mit Musik ----------
  newHorse() {
    const g = this.game;
    this.horses.forEach(h => { h.children.filter(c => c.isSprite).forEach(c => h.remove(c)); });
    // drei Pferde zur Auswahl, eines davon ist richtig
    const idx = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = idx; g.answer = Math.floor(Math.random() * 3);
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7);
      const a = 1 + Math.floor(Math.random() * (sum - 1));
      const labels = answerChoices(sum); const k = labels.indexOf(sum);
      const order = [...labels]; order.splice(k, 1); order.splice(g.answer, 0, sum);
      g.nums = order;
      idx.forEach((hi, i) => { const sp = numSprite(order[i]); at(sp, 0, 2.6, 0); this.horses[hi].add(sp); });
      this.setTask(raw('fz.horseqbig').replace('{n}', `${a} + ${sum - a}`));
      this.btnEls.forEach((b, i) => { b.style.background = '#ffffff'; b.textContent = String(order[i]); });
    } else {
      this.setTask(raw('fz.horseq').replace('{c}', raw('fz.c.' + COLS[idx[g.answer]].id)));
      this.btnEls.forEach((b, i) => { b.style.background = COLS[idx[i]].c; b.textContent = '🐴'; });
    }
  }

  pickHorse(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const hg = this.horses[g.opts[i]];
    this.horses.forEach(h => { h.children.filter(c => c.isSprite).forEach(c => h.remove(c)); });
    const ms = this.party.members;
    // Anführer aufs Pferd, Begleitung aufs Nachbarpferd
    this.board(ms[0], hg.userData.horse, -0.05, 0.72, 0, Math.PI / 2);
    if (ms[1]) { const other = this.horses[(g.opts[i] + 1) % this.horses.length]; this.board(ms[1], other.userData.horse, -0.05, 0.72, 0, Math.PI / 2); }
    this.btnEls.forEach(b => { b.style.opacity = '0.4'; });
    sfx.organ(); setTimeout(() => { if (this.game === g) sfx.organ(); }, 4100);
    this.riding = 'carousel';
    const r0 = this.carSpin.rotation.y;
    this.tween(8.5, (k) => { this.carSpin.rotation.y = r0 + ease(k) * Math.PI * 4; }, () => {
      this.riding = null;
      this.unboard(ms, CAROUSEL.x + 1.0, CAROUSEL.z + CAROUSEL.r + 1.4);
      this.btnEls.forEach(b => { b.style.opacity = ''; });
      this.count(); g.busy = false;
      if (this.game === g) this.newHorse();
    });
  }

  // ---------- Riesenrad (ohne Stimme): alle steigen in eine Gondel, eine ganze Runde ----------
  rideWheel() {
    const g = this.game;
    g.busy = true; sfx.bell();
    // die Gondel, die gerade unten hängt
    let best = 0, low = Infinity;
    this.gondolas.forEach((gd, i) => { const wp = new THREE.Vector3(); gd.getWorldPosition(wp); if (wp.y < low) { low = wp.y; best = i; } });
    const gd = this.gondolas[best];
    const ms = this.party.members;
    ms.forEach((m, i) => this.board(m, gd, -0.35 + i * 0.7, -1.25, 0.1, 0));
    this.btnEls[0].style.opacity = '0.4';
    this.riding = 'ferris';
    const r0 = this.wheel.rotation.z;
    this.tween(16, (k) => { this.wheel.rotation.z = r0 + ease(k) * Math.PI * 2; }, () => {
      this.riding = null;
      this.unboard(ms, FERRIS.x, FERRIS.z + 2.6);
      this.btnEls[0].style.opacity = '';
      this.count(); g.busy = false;
    });
  }

  // ---------- Raupenbahn (ohne Stimme): zwei gemütliche Runden ----------
  rideCoaster() {
    const g = this.game;
    g.busy = true; sfx.whistle?.();
    const ms = this.party.members;
    ms.forEach((m, i) => this.board(m, this.cars[1 + (i % 2)], 0, 0.42, 0, Math.PI / 2));
    this.btnEls[0].style.opacity = '0.4';
    this.riding = 'coaster';
    const u0 = this.coasterU;
    this.tween(13, (k) => {
      this.coasterU = u0 + ease(k) * 2;
      this.placeCars(this.coasterU % 1);
    }, () => {
      this.coasterU = u0; this.placeCars(u0);
      this.riding = null;
      this.unboard(ms, COASTER.x - 1.0, COASTER.z + 3.6);
      this.btnEls[0].style.opacity = '';
      this.count(); g.busy = false;
    });
  }

  // ---------- Autoscooter: zur richtigen Fahne fahren, sanft anstupsen ----------
  newFlag() {
    const g = this.game;
    this.flags.forEach(f => { f.children.filter(c => c.isSprite).forEach(c => f.remove(c)); });
    const idx = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = idx; g.answer = Math.floor(Math.random() * 3);
    this.flags.forEach((f, i) => f.userData.cloth.material.color.set(COLS[idx[i]].c));
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7);
      const a = 1 + Math.floor(Math.random() * (sum - 1));
      const labels = answerChoices(sum); const k = labels.indexOf(sum);
      const order = [...labels]; order.splice(k, 1); order.splice(g.answer, 0, sum);
      this.flags.forEach((f, i) => { const sp = numSprite(order[i]); at(sp, 0.36, 2.2, 0); f.add(sp); });
      this.setTask(raw('fz.flagqbig').replace('{n}', `${a} + ${sum - a}`));
      this.btnEls.forEach((b, i) => { b.style.background = '#ffffff'; b.textContent = String(order[i]); });
    } else {
      this.setTask(raw('fz.flagq').replace('{c}', raw('fz.f.' + COLS[idx[g.answer]].id)));
      this.btnEls.forEach((b, i) => { b.style.background = COLS[idx[i]].c; b.textContent = '🚩'; });
    }
  }

  pickFlag(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const me = this.bcars[0], home = me.userData.home.clone();
    const f = this.flags[i].position, tgt = new THREE.Vector3(f.x - 0.3, 0.16, f.z + 1.1);
    const drive = (from, to, done) => {
      const ry = -Math.atan2(to.z - from.z, to.x - from.x);
      me.rotation.y = ry;
      this.tween(Math.max(0.6, from.distanceTo(to) / 3), (k) => { me.position.lerpVectors(from, to, ease(k)); }, done);
    };
    this.riding = 'bumper';
    drive(home, tgt, () => {
      sfx.boing();
      this.tween(0.4, (k) => { me.position.z = tgt.z + Math.sin(Math.PI * k) * 0.25; this.flags[i].rotation.z = Math.sin(Math.PI * k * 2) * 0.1; });
      setTimeout(() => {
        if (this.game !== g) return;
        drive(tgt, home, () => {
          me.rotation.y = Math.PI / 2; this.riding = null;
          this.count(); g.busy = false;
          if (this.game === g) this.newFlag();
        });
      }, 600);
    });
  }

  // Zählen ohne Stimme bei den Fahrten
  count() {
    const g = this.game;
    if (g && ['gate', 'ferris', 'coaster', 'carousel', 'bumper'].includes(g.type)) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  // Kamera folgt der Figur auch im Fahrgeschäft; im Riesenrad schaut sie mit nach oben
  updateCamera(dt) {
    const L = this.party?.leader;
    if (!L || L.group.parent === this.party.group || !L.group.parent) return super.updateCamera(dt);
    const keep = L.position.clone(), v = this.opt.view;
    const wp = new THREE.Vector3(); L.group.getWorldPosition(wp);
    L.position.set(wp.x, 0, wp.z);
    if (this.riding === 'ferris') this.opt.view = { h: v.h, look: v.look + wp.y * 0.75 };
    super.updateCamera(dt);
    this.opt.view = v;
    L.position.copy(keep);
  }

  updateExtra(dt, time) {
    (this.staff || []).forEach(p => p.update(dt, time));
    const open = this.gateDone();
    // Karussell dreht sich langsam, wenn niemand fährt; Pferde gehen auf und ab
    if (open && this.riding !== 'carousel' && !(this.game?.type === 'carousel' && this.game.busy)) this.carSpin.rotation.y += dt * 0.25;
    for (const h of this.horses || []) h.userData.horse.position.y = open ? Math.sin(time * 2 + h.userData.ph) * 0.18 : 0;
    // Riesenrad: Gondeln hängen immer gerade
    if (open && this.riding !== 'ferris' && !(this.game?.type === 'ferris' && this.game.busy)) this.wheel.rotation.z += dt * 0.05;
    for (const gd of this.gondolas || []) gd.rotation.z = -this.wheel.rotation.z;
    // andere Autoscooter fahren gemütlich Kreise
    if (open) for (const bc of (this.bcars || []).slice(1)) {
      const u = bc.userData, a = time * 0.4 + u.wander;
      bc.position.x = BUMPER.x + Math.cos(a) * (BUMPER.w / 2 - 1.2) * 0.8;
      bc.position.z = BUMPER.z + 0.6 + Math.sin(a) * (BUMPER.d / 2 - 0.9) * 0.6;
      bc.rotation.y = -a - Math.PI / 2;
    }
    for (const b of this.balloons || []) b.position.y += Math.sin(time * 1.5 + b.position.x * 3) * 0.002;
    if (open) (this.bulbs || []).forEach((b, i) => { b.material.emissiveIntensity = 0.35 + 0.35 * Math.abs(Math.sin(time * 2 + i * 0.7)); });
  }
}
