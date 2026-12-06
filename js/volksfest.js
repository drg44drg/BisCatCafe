// Volksfest (mit dem Zug erreichbar). Angelehnt an ein großes Münchner Herbstfest, aber ohne echte
// Namen, Logos oder Brauereien und ohne Alkohol. Zuerst baut man das Festzelt fertig (Baustellen-Grundsatz),
// dann: Kettenkarussell, Brezen zählen, Lebkuchenherz verzieren, Dosenwerfen, Entenangeln.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { tbox } from './texturen.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { leaveOutside } from './linien.js';

const ease = (k) => k * k * (3 - 2 * k);
export const FEST = { x0: -18, x1: 18, z0: -10, z1: 10 };
export const TENT_PARTS = 8;
const TENT = { x: 2, z: -6.4, w: 12, d: 5 };
const CHAIRS = { x: -11, z: -4.2 };
const PRETZEL = { x: -11.5, z: 4.4 };
const HEART = { x: -4.5, z: 4.4 };
const CANS = { x: 4, z: 4.4 };
const DUCKS = { x: 12, z: 4.2 };
const COLS = [
  { id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' },
  { id: 'green', c: '#45b860' }, { id: 'pink', c: '#ff7ab0' },
];
const ICING = ['#ffffff', '#ff7ab0', '#ffc93c', '#5dc8ff', '#7ce87c'];

function numSprite(n, size = 0.7) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.strokeStyle = '#2b2b33'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#2b2b33'; g.font = 'bold 80px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5;
  return s;
}

// Herzform (flach), für Lebkuchenherzen
function heartShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(r * 1.2, -r * 0.2, r * 1.1, r * 0.9, 0, r * 0.45);
  s.bezierCurveTo(-r * 1.1, r * 0.9, -r * 1.2, -r * 0.2, 0, -r);
  return s;
}
function heartMesh(r, color, depth = 0.08) {
  const geo = new THREE.ExtrudeGeometry(heartShape(r), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 });
  geo.center();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
  m.castShadow = true;
  return m;
}

// Breze aus drei gebogenen Teilen
function pretzelMesh(s = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#a8642c', roughness: 0.6 });
  const tor = (r, a, x, y, rot) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05 * s, 6, 16, a), mat); m.rotation.z = rot; at(m, x, y, 0); g.add(m); };
  tor(0.16 * s, Math.PI * 1.6, -0.1 * s, 0.02 * s, 0.4); tor(0.16 * s, Math.PI * 1.6, 0.1 * s, 0.02 * s, -0.4 + Math.PI * 0.6);
  tor(0.28 * s, Math.PI, 0, 0, Math.PI);
  return g;
}

function duckToy(col) {
  const g = new THREE.Group();
  const body = sphere(0.22, col, 12, 8); body.scale.set(1.3, 0.8, 1); at(body, 0, 0.1, 0); g.add(body);
  g.add(at(sphere(0.13, col, 10, 8), 0.2, 0.3, 0));
  g.add(at(rbox(0.12, 0.05, 0.1, '#ff8f3c', 0.02), 0.34, 0.28, 0));
  g.add(at(cyl(0.02, 0.02, 0.18, '#ffffff', 5), -0.05, 0.3, 0));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), new THREE.MeshStandardMaterial({ color: '#ffffff' })); at(ring, -0.05, 0.42, 0); g.add(ring);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Bude mit gestreiftem Dach und Schild
function booth(w, col, label, icon) {
  const g = new THREE.Group();
  g.add(at(tbox(w, 1.1, 1.4, 'wood', col, 1, 0.08), 0, 0.55, 0));
  g.add(at(rbox(w + 0.1, 0.1, 1.5, '#fffdf4', 0.03), 0, 1.15, 0));
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) g.add(at(cyl(0.06, 0.06, 1.6, '#ffffff', 6), x, 1.9, 0.6));
  for (let i = 0; i < 6; i++) {
    const st = rbox(w / 6, 0.12, 1.9, i % 2 ? '#ffffff' : col, 0.02); st.rotation.x = -0.25;
    at(st, -w / 2 + (i + 0.5) * w / 6, 2.75, 0.15); g.add(st);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w, 3), 0.45), new THREE.MeshStandardMaterial({ map: signTexture(label, { bg: '#fffdf4', fg: '#2f4f9a', icon }), transparent: true }));
  at(sign, 0, 3.15, 0.5); g.add(sign);
  g.add(at(tbox(w, 2.2, 0.12, 'wood', '#d9b98a', 1, 0.03), 0, 1.6, -0.65));
  return g;
}

export class Volksfest extends SportHall {
  constructor(app) {
    super(app, { accent: '#2f6fb8', street: 'fest', room: FEST, doorZ: 7.4, view: { h: 0.72, look: 1.6 } });
    this.prefix = 'vf.';
    this.helloKey = 'vf.hello';
    this.planId = 'fest';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      tent: { spot: [TENT.x, TENT.z + TENT.d / 2 + 2.2], watch: [TENT.x + 1.6, TENT.z + TENT.d / 2 + 3.0], buttons: () => [{ id: 'build', html: '🔨 ', key: 'vf.build' }] },
      chairs: { spot: [CHAIRS.x + 3.6, CHAIRS.z + 2.6], watch: [CHAIRS.x + 4.6, CHAIRS.z + 3.4], buttons: () => [{ id: 'ride', html: '🎠 ', key: 'fz.ride' }] },
      pretzel: { spot: [PRETZEL.x + 2.0, PRETZEL.z + 1.4], watch: [PRETZEL.x + 2.9, PRETZEL.z + 2.1], buttons: three },
      heart: { spot: [HEART.x + 2.0, HEART.z + 1.4], watch: [HEART.x + 2.9, HEART.z + 2.1], buttons: three },
      cans: { spot: [CANS.x, CANS.z + 1.8], watch: [CANS.x + 1.4, CANS.z + 2.4], buttons: () => [{ id: 'throw', html: '⚾ ', key: 'lk.throw' }] },
      ducks: { spot: [DUCKS.x, DUCKS.z + 1.9], watch: [DUCKS.x - 1.4, DUCKS.z + 2.5], buttons: three },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  tentDone() { return (this.app.profile?.festTent || 0) >= TENT_PARTS; }
  goal(type) { return type === 'ducks' ? 3 : type === 'pretzel' || type === 'cans' ? 2 : 1; }

  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#c9e6fb');
    s.fog = new THREE.Fog('#d6ecfb', 60, 170);
    const ground = tbox(R.x1 - R.x0 + 0.2, 0.2, R.z1 - R.z0 + 0.2, 'plaster', '#e6dcc6', 4, 0.02, 'xz'); at(ground, 0, -0.1, 0); ground.userData.floor = true; s.add(ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: '#a8d890' })); far.rotation.x = -Math.PI / 2; at(far, 0, -0.12, 0); s.add(far);
    // Häuser der Stadt dahinter, Kirchtürme in der Ferne
    for (let i = 0; i < 14; i++) {
      const x = -60 + i * 9 + rand(-1, 1), hgt = rand(6, 11);
      s.add(at(tbox(8, hgt, 5, 'plaster', pick(['#f4ead2', '#f6d9a8', '#e8eef4', '#f3e1e1']), 4, 0.1), x, hgt / 2, R.z0 - 14));
      s.add(at(rbox(8.4, 1.4, 5.4, '#b8503c', 0.2), x, hgt + 0.5, R.z0 - 14));
    }
    for (const x of [-14, -10]) { s.add(at(tbox(2.2, 18, 2.2, 'blocks', '#c98b4a', 3, 0.05), x, 9, R.z0 - 20)); const dome = sphere(1.4, '#3f8a5a', 12, 10); dome.scale.y = 1.2; at(dome, x, 19.2, R.z0 - 20); s.add(dome); }
    // Zaun und Wimpelketten in Blau-Weiß
    for (let x = R.x0; x <= R.x1; x += 1.2) s.add(at(rbox(0.12, 1.0, 0.12, '#ffffff', 0.03), x, 0.5, R.z0 - 0.2));
    s.add(at(rbox(R.x1 - R.x0, 0.1, 0.08, '#ffffff', 0.02), 0, 0.85, R.z0 - 0.2));
    this.pennants = [];
    for (const z of [1.0, 6.8]) for (let x = R.x0 + 3; x < R.x1 - 1; x += 0.7) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 3), new THREE.MeshStandardMaterial({ color: Math.round(x / 0.7) % 2 ? '#3c8ce8' : '#ffffff' }));
      p.rotation.z = Math.PI; at(p, x, 3.6 - Math.sin(((x - R.x0) / 5) % 1 * Math.PI) * 0.4, z); s.add(p); this.pennants.push(p);
    }
    for (const x of [R.x0 + 3, R.x1 - 1]) for (const z of [1.0, 6.8]) s.add(at(cyl(0.06, 0.06, 3.8, '#ffffff', 6), x, 1.9, z));
    // Bahnhof als Ausgang (links vorne)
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
    // ----- Festzelt: acht Teile (Pfosten, Dach, Giebel, Schild, Fahnen), bleibt gespeichert -----
    const T = TENT;
    const tent = new THREE.Group(); at(tent, T.x, 0, T.z); s.add(tent); this.tent = tent;
    const parts = [];
    const posts = new THREE.Group(); for (const x of [-T.w / 2, -T.w / 6, T.w / 6, T.w / 2]) for (const z of [-T.d / 2, T.d / 2]) posts.add(at(cyl(0.14, 0.14, 2.6, '#c99a62', 8), x, 1.3, z)); parts.push(posts);
    const benches = new THREE.Group(); for (const x of [-3.6, 0, 3.6]) { benches.add(at(tbox(2.6, 0.12, 0.9, 'wood', '#c99a62', 1, 0.03, 'xz'), x, 0.75, 0.6)); for (const dz of [-0.2, 1.4]) benches.add(at(rbox(2.6, 0.1, 0.35, '#b07a4a', 0.03), x, 0.45, dz)); } parts.push(benches);
    const stripes = (side) => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) { const st = rbox(T.w / 8, 0.1, T.d / 2 + 0.6, i % 2 ? '#ffffff' : '#3c8ce8', 0.02); st.rotation.x = side * 0.42; at(st, -T.w / 2 + (i + 0.5) * T.w / 8, 3.25, side * T.d / 4 + side * 0.1); g.add(st); } return g; };
    parts.push(stripes(1), stripes(-1));
    for (const sx of [-1, 1]) { const gable = new THREE.Mesh(new THREE.ConeGeometry(T.d / 2 + 0.6, 1.4, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true })); gable.rotation.set(0, Math.PI / 2, 0); gable.scale.set(1, 1, 0.15); at(gable, sx * T.w / 2, 3.2, 0); parts.push(gable); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshStandardMaterial({ map: signTexture(t('vf.tentname'), { bg: '#fffdf4', fg: '#2f4f9a', icon: '🎪' }), transparent: true }));
    const sg = new THREE.Group(); sg.add(at(rbox(5.2, 1.0, 0.1, '#ffffff', 0.06), 0, 0, -0.03)); sg.add(at(sign, 0, 0, 0.04)); at(sg, 0, 2.9, T.d / 2 + 0.6); parts.push(sg);
    const flags = new THREE.Group(); for (const x of [-T.w / 2, 0, T.w / 2]) { flags.add(at(cyl(0.04, 0.04, 1.6, '#ffffff', 5), x, 4.4, 0)); flags.add(at(rbox(0.8, 0.5, 0.03, x ? '#3c8ce8' : '#ffffff', 0.02), x + 0.42, 4.9, 0)); } parts.push(flags);
    parts.forEach(p => { p.visible = false; tent.add(p); p.traverse(o => { if (o.isMesh) o.castShadow = true; }); });
    this.tentParts = parts;
    this.grid.blockRect(T.x - T.w / 2 - 0.3, T.z - T.d / 2 - 0.3, T.x + T.w / 2 + 0.3, T.z + T.d / 2 + 0.3, 0);
    // Baustelle davor
    this.site = new THREE.Group(); at(this.site, T.x, 0, T.z + T.d / 2 + 0.9); s.add(this.site);
    for (const sx of [-1, 1]) this.site.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' })), sx * 3.2, 0.35, 0));
    this.site.add(at(rbox(6.0, 0.16, 0.08, '#ffffff', 0.02), 0, 0.6, 0));
    this.pile = new THREE.Group(); at(this.pile, 4.2, 0, 1.0); this.site.add(this.pile);
    for (let i = 0; i < 4; i++) this.pile.add(at(rbox(1.4, 0.18, 0.5, pick(['#3c8ce8', '#ffffff', '#c99a62']), 0.04), 0, 0.1 + i * 0.19, (i % 2) * 0.1));
    mark(tent, 'tent'); mark(this.site, 'tent');
    // ----- Kettenkarussell -----
    const ch = new THREE.Group(); at(ch, CHAIRS.x, 0, CHAIRS.z); s.add(ch);
    ch.add(at(cyl(2.0, 2.2, 0.3, '#f4ead2', 24), 0, 0.15, 0));
    ch.add(at(cyl(0.4, 0.5, 5.0, '#ffd23f', 12), 0, 2.6, 0));
    this.chairTop = new THREE.Group(); at(this.chairTop, 0, 5.0, 0); ch.add(this.chairTop);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.2, 16), new THREE.MeshStandardMaterial({ color: '#3c8ce8', flatShading: true })); at(cap, 0, 0.6, 0); this.chairTop.add(cap);
    this.chairTop.add(at(cyl(2.7, 2.7, 0.3, '#ffffff', 24), 0, 0, 0));
    this.seats = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const arm = new THREE.Group(); at(arm, Math.cos(a) * 2.4, -0.1, Math.sin(a) * 2.4); arm.rotation.y = -a; this.chairTop.add(arm);
      const swing = new THREE.Group(); arm.add(swing);
      for (const z of [-0.2, 0.2]) swing.add(at(cyl(0.015, 0.015, 2.6, '#8a8f98', 4), 0, -1.3, z));
      const seat = new THREE.Group(); at(seat, 0, -2.6, 0); swing.add(seat);
      seat.add(at(rbox(0.6, 0.1, 0.6, COLS[i % 5].c, 0.04), 0, 0, 0));
      seat.add(at(rbox(0.1, 0.5, 0.6, COLS[i % 5].c, 0.04), -0.3, 0.25, 0));
      swing.userData.seat = seat;
      this.seats.push(swing);
    }
    mark(ch, 'chairs');
    this.grid.blockCircle(CHAIRS.x, CHAIRS.z, 2.4);
    // ----- Brezenstand -----
    const pb = booth(3.0, '#e8a33c', t('vf.pretzelstand'), '🥨'); at(pb, PRETZEL.x, 0, PRETZEL.z); s.add(pb);
    this.pretzelStick = new THREE.Group(); at(this.pretzelStick, PRETZEL.x - 0.6, 1.2, PRETZEL.z + 0.5); s.add(this.pretzelStick);
    this.pretzelStick2 = new THREE.Group(); at(this.pretzelStick2, PRETZEL.x + 0.6, 1.2, PRETZEL.z + 0.5); s.add(this.pretzelStick2);
    for (const st of [this.pretzelStick, this.pretzelStick2]) st.add(at(cyl(0.03, 0.03, 1.6, '#8a5a3a', 5), 0, 0.8, 0));
    mark(pb, 'pretzel');
    this.grid.blockRect(PRETZEL.x - 1.6, PRETZEL.z - 0.8, PRETZEL.x + 1.6, PRETZEL.z + 0.8, 0.1);
    // ----- Lebkuchenherzen -----
    const hb = booth(3.0, '#d6458e', t('vf.heartstand'), '💗'); at(hb, HEART.x, 0, HEART.z); s.add(hb);
    for (let i = 0; i < 5; i++) { const hm = heartMesh(0.28, '#8a4a22'); at(hm, HEART.x - 1.2 + i * 0.6, 2.25, HEART.z - 0.55); hm.add(at(rbox(0.36, 0.04, 0.02, pick(ICING), 0.01), 0, 0, 0.07)); s.add(hm); }
    this.myHeart = new THREE.Group(); at(this.myHeart, HEART.x, 1.75, HEART.z + 0.3); s.add(this.myHeart);
    mark(hb, 'heart');
    this.grid.blockRect(HEART.x - 1.6, HEART.z - 0.8, HEART.x + 1.6, HEART.z + 0.8, 0.1);
    // ----- Dosenwerfen -----
    const cb = booth(3.0, '#45b860', t('vf.canstand'), '🥫'); at(cb, CANS.x, 0, CANS.z); s.add(cb);
    this.canGroup = new THREE.Group(); at(this.canGroup, CANS.x, 1.2, CANS.z - 0.2); s.add(this.canGroup);
    mark(cb, 'cans');
    this.grid.blockRect(CANS.x - 1.6, CANS.z - 0.8, CANS.x + 1.6, CANS.z + 0.8, 0.1);
    this.ball = sphere(0.14, '#e8463c', 10, 8); this.ball.visible = false; s.add(this.ball);
    // ----- Entenangeln: Wasserrinne mit schwimmenden Enten -----
    const db = new THREE.Group(); at(db, DUCKS.x, 0, DUCKS.z); s.add(db);
    db.add(at(tbox(3.6, 0.8, 2.2, 'wood', '#3c8ce8', 1, 0.08), 0, 0.4, 0));
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 24), new THREE.MeshStandardMaterial({ color: '#6fbfe8' })); water.scale.set(1.6, 1, 0.9); at(water, 0, 0.82, 0); db.add(water);
    for (const x of [-1.6, 1.6]) db.add(at(cyl(0.06, 0.06, 2.2, '#ffffff', 6), x, 1.9, -0.9));
    const roofD = rbox(3.8, 0.12, 1.2, '#ffc93c', 0.03); at(roofD, 0, 3.0, -0.6); db.add(roofD);
    const dsign = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.45), new THREE.MeshStandardMaterial({ map: signTexture(t('vf.ducks'), { bg: '#fffdf4', fg: '#2f4f9a', icon: '🦆' }), transparent: true }));
    at(dsign, 0, 2.6, -0.85); db.add(dsign);
    // Preise: Kuscheltiere oben
    for (let i = 0; i < 5; i++) { const pz = sphere(0.22, pick(['#c98b4a', '#ffffff', '#ff9ad8', '#9ad0ff']), 10, 8); at(pz, -1.2 + i * 0.6, 2.2, -0.95); db.add(pz); db.add(at(sphere(0.12, pz.material.color.getStyle(), 8, 6), -1.2 + i * 0.6, 2.5, -0.95)); }
    this.rod = new THREE.Group(); at(this.rod, DUCKS.x + 1.5, 1.2, DUCKS.z + 1.1); s.add(this.rod);
    { const m_ = at(cyl(0.025, 0.03, 1.8, '#c99a62', 5), 0, 0, 0); m_.rotation.z = 0.9; this.rod.add(m_); }
    this.duckToys = [];
    mark(db, 'ducks'); mark(this.rod, 'ducks');
    this.grid.blockRect(DUCKS.x - 1.9, DUCKS.z - 1.2, DUCKS.x + 1.9, DUCKS.z + 1.2, 0.1);
  }

  showTent() {
    const n = this.app.profile?.festTent || 0;
    this.tentParts.forEach((p, i) => { p.visible = i < n; });
    this.site.visible = n < TENT_PARTS;
  }

  onEnter() {
    this.showTent();
    (this.staff || []).forEach(p => this.scene.remove(p.group));
    const ppl = [];
    const add = (x, z, f) => { const p = staffPerson(this.app); p.position.set(x, 0, z); p.facing = p.targetFacing = f; this.scene.add(p.group); ppl.push(p); return p; };
    this.staff = ppl;
    this.builder = add(TENT.x + 4.6, TENT.z + TENT.d / 2 + 1.8, -Math.PI / 2);
    this.builder.group.visible = !this.tentDone();
    add(PRETZEL.x, PRETZEL.z - 0.2, 0); add(HEART.x, HEART.z - 0.2, 0); add(CANS.x + 1.0, CANS.z - 0.2, 0); add(DUCKS.x - 1.2, DUCKS.z - 1.4, 0);
    this.spawnDucks();
    this.setupCans();
    this.fillPretzels(3, 0);
    this.labelList();
  }

  labelList() {
    const done = this.tentDone();
    (this.stHandles || []).forEach(l => { l.remove(); const i = this.labels.indexOf(l); if (i >= 0) this.labels.splice(i, 1); });
    const list = [
      done ? null : ['🚧', 'vf.tent', TENT.x, 3.2, TENT.z + 1, 'tent'],
      ['🎠', 'vf.chairs', CHAIRS.x, 6.6, CHAIRS.z, 'chairs'],
      ['🥨', 'vf.pretzel', PRETZEL.x, 3.8, PRETZEL.z, 'pretzel'],
      ['💗', 'vf.heart', HEART.x, 3.8, HEART.z, 'heart'],
      ['🥫', 'vf.cans', CANS.x, 3.8, CANS.z, 'cans'],
      ['🦆', 'vf.ducks', DUCKS.x, 3.6, DUCKS.z, 'ducks'],
    ].filter(Boolean);
    const before = this.labels.length;
    this.addLabels(done ? list : [list[0]]);
    this.stHandles = this.labels.slice(before);
  }

  start(type) {
    if (!this.tentDone()) type = 'tent';
    else if (type === 'tent') type = 'chairs';
    super.start(type);
  }

  goExit() {
    if (this.game) this.endGame();
    sfx.tap();
    this.walk(this.doorSpot.x + 0.6, this.doorSpot.z, () => leaveOutside(this.app, 'fest'));
  }

  board(m, obj, x, y, z, ry) {
    m.stop(); obj.add(m.group);
    m.position.set(x, y, z); m.facing = m.targetFacing = ry; m.group.rotation.set(0, ry, 0);
    m.setPose('sit'); m.sitHeight = 0.62;
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    g.step = 0;
    if (type === 'tent') { L.faceTowards(TENT.x, TENT.z); this.setTask(`🔨 ${this.app.profile.festTent || 0} / ${TENT_PARTS}`, false); this.counterEl.textContent = this.app.profile.festTent || 0; return; }
    if (type === 'chairs') { L.faceTowards(CHAIRS.x, CHAIRS.z); this.setTask(''); return; }
    if (type === 'pretzel') { L.faceTowards(PRETZEL.x, PRETZEL.z); this.newPretzels(); return; }
    if (type === 'heart') { L.faceTowards(HEART.x, HEART.z); this.newHeart(); return; }
    if (type === 'cans') { L.faceTowards(CANS.x, CANS.z); this.setupCans(); this.setTask(''); return; }
    if (type === 'ducks') { L.faceTowards(DUCKS.x, DUCKS.z); this.newDuck(); return; }
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.duckToys.forEach(d => { d.children.filter(c => c.isSprite).forEach(c => d.remove(c)); });
    this.ball.visible = false;
    this.riding = null;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'tent') return this.buildPart();
    if (g.type === 'chairs') return this.rideChairs();
    if (g.type === 'pretzel') return this.pickPretzels(id, btn);
    if (g.type === 'heart') return this.decorate(id);
    if (g.type === 'cans') return this.throwBall();
    if (g.type === 'ducks') return this.pickDuck(id, btn);
  }

  tapStation() {
    const g = this.game;
    if (g?.type === 'tent') this.buildPart();
    else if (g?.type === 'cans') this.throwBall();
  }

  // ---------- Festzelt aufbauen ----------
  buildPart() {
    const g = this.game, p = this.app.profile;
    const n = p.festTent || 0;
    if (n >= TENT_PARTS || g.busy) return;
    g.busy = true; sfx.pop();
    this.builder?.wave?.();
    const part = this.tentParts[n];
    const from = new THREE.Vector3(); this.pile.getWorldPosition(from); from.y = 1.2;
    const wp = new THREE.Vector3(); this.tent.getWorldPosition(wp);
    const fly = part.clone(); fly.visible = true; fly.scale.setScalar(0.3); this.scene.add(fly); this.flying.push(fly);
    this.tween(0.7, (k) => { fly.position.lerpVectors(from, wp, ease(k)); fly.position.y += Math.sin(Math.PI * k) * 2; fly.scale.setScalar(0.3 + 0.7 * k); }, () => {
      fly.parent?.remove(fly);
      p.festTent = n + 1; this.app.saveProfile();
      this.showTent();
      this.counterEl.textContent = p.festTent;
      this.setTask(`🔨 ${p.festTent} / ${TENT_PARTS}`, false);
      if (p.festTent >= TENT_PARTS) {
        sfx.chime(); setTimeout(() => sfx.organ(), 500);
        say(t('vf.tentdone'));
        this.reward();
        this.builder.group.visible = false;
        setTimeout(() => { if (this.game === g) this.endGame(); this.labelList(); }, 2600);
        return;
      }
      g.busy = false;
    });
  }

  // ---------- Kettenkarussell (ohne Stimme) ----------
  rideChairs() {
    const g = this.game;
    g.busy = true; sfx.bell();
    const ms = this.party.members;
    // Sitze, die gerade zur Kamera zeigen
    const idx = [0, 1].map(i => (2 + i) % 8);
    ms.forEach((m, i) => this.board(m, this.seats[idx[i % 2]].userData.seat, 0.05, -0.05, 0, Math.PI / 2));
    this.btnEls[0].style.opacity = '0.4';
    this.riding = 'chairs';
    sfx.organ(); setTimeout(() => { if (this.game === g) sfx.organ(); }, 4100);
    const r0 = this.chairTop.rotation.y;
    let speed = 0;
    this.tween(10, (k) => {
      speed = Math.sin(Math.PI * k);
      this.chairTop.rotation.y = r0 + (k - Math.sin(2 * Math.PI * k) / (2 * Math.PI)) * Math.PI * 4;
      this.chairTop.position.y = 5.0 + speed * 1.2;
      this.seats.forEach(sw => { sw.rotation.z = speed * 0.7; });
    }, () => {
      this.seats.forEach(sw => { sw.rotation.z = 0; });
      this.chairTop.position.y = 5.0;
      this.riding = null;
      ms.forEach((m, i) => {
        this.party.group.add(m.group);
        m.position.set(CHAIRS.x + 3.6 + i * 0.7, 0, CHAIRS.z + 2.6); m.setPose('stand'); m.sitHeight = undefined;
        m.group.rotation.set(0, 0, 0); m.facing = m.targetFacing = 0;
      });
      this.btnEls[0].style.opacity = '';
      this.count(); g.busy = false;
    });
  }

  // ---------- Brezen zählen (groß: zwei Stangen zusammen) ----------
  fillPretzels(a, b) {
    for (const [st, n] of [[this.pretzelStick, a], [this.pretzelStick2, b]]) {
      st.children.slice(1).forEach(c => st.remove(c));
      for (let i = 0; i < n; i++) { const pz = pretzelMesh(0.9); at(pz, 0, 0.25 + i * 0.3, 0.05); st.add(pz); }
    }
  }

  newPretzels() {
    const g = this.game;
    let a, b = 0;
    if (this.big()) { a = 2 + Math.floor(Math.random() * 4); b = 1 + Math.floor(Math.random() * 4); this.setTask(`🥨 ${a} + 🥨 ${b} = ?`, false); sayQueue(t('vf.pretzelqbig')); }
    else { a = 1 + Math.floor(Math.random() * 5); this.setTask('🥨 ?', false); sayQueue(t('vf.pretzelq')); }
    this.fillPretzels(a, b);
    g.n = a + b;
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#fff4dc'; k.textContent = String(labels[i]); });
  }

  pickPretzels(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); say(String(g.n));
    [this.pretzelStick, this.pretzelStick2].forEach(st => st.children.slice(1).forEach((c, k) => setTimeout(() => this.tween(0.3, (q) => { c.rotation.z = Math.sin(Math.PI * q) * 0.4; }), k * 120)));
    setTimeout(() => { sfx.munch(); }, 900);
    setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newPretzels(); }, 1700);
  }

  // ---------- Lebkuchenherz verzieren: Rand, Punkte, Schleife – das Herz bleibt am Stand hängen ----------
  newHeart() {
    const g = this.game;
    while (this.myHeart.children.length) this.myHeart.remove(this.myHeart.children[0]);
    const base = heartMesh(0.7, '#8a4a22', 0.12); this.myHeart.add(base);
    g.step = 0;
    this.heartStep();
  }

  heartStep() {
    const g = this.game;
    const keys = ['vf.heartrim', 'vf.heartdots', 'vf.heartbow'];
    this.setTask(raw(keys[g.step]), g.step === 0);
    const opts = g.step === 2 ? COLS.slice(0, 3) : [{ c: ICING[0] }, { c: ICING[1] }, { c: ICING[g.step === 0 ? 3 : 2] }];
    g.opts = opts;
    this.btnEls.forEach((k, i) => { k.style.background = opts[i].c; k.textContent = ['〰️', '⚪', '🎀'][g.step]; });
  }

  decorate(i) {
    const g = this.game;
    const col = g.opts[i].c;
    sfx.pop();
    if (g.step === 0) {
      const pts = heartShape(0.6).getSpacedPoints(40).map(p => new THREE.Vector3(p.x, p.y, 0));
      const box = new THREE.Box3().setFromPoints(pts), c = box.getCenter(new THREE.Vector3());
      pts.forEach(p => p.sub(c));
      const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.035, 5, true), new THREE.MeshStandardMaterial({ color: col }));
      rim.position.z = 0.09; this.myHeart.add(rim);
    } else if (g.step === 1) {
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; this.myHeart.add(at(sphere(0.05, col, 6, 5), Math.cos(a) * 0.28, Math.sin(a) * 0.22 + 0.02, 0.11)); }
    } else {
      const bow = new THREE.Group(); at(bow, 0, 0.4, 0.12);
      for (const sx of [-1, 1]) { const l = sphere(0.1, col, 8, 6); l.scale.set(1.4, 0.8, 0.5); at(l, sx * 0.12, 0, 0); bow.add(l); }
      bow.add(at(sphere(0.05, col, 6, 5), 0, 0, 0.02));
      this.myHeart.add(bow);
    }
    g.step++;
    if (g.step < 3) return this.heartStep();
    g.busy = true;
    this.tween(0.6, (k) => { this.myHeart.rotation.y = Math.sin(Math.PI * 2 * k) * 0.4; this.myHeart.position.y = 1.75 + Math.sin(Math.PI * k) * 0.3; });
    say(t('vf.heartdone'));
    setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newHeart(); }, 1800);
  }

  // ---------- Dosenwerfen (ohne Stimme): so lange werfen, bis alle Dosen liegen ----------
  setupCans() {
    while (this.canGroup.children.length) this.canGroup.remove(this.canGroup.children[0]);
    this.cans = [];
    const rows = this.big() ? [4, 3, 2, 1] : [3, 2, 1];
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) {
        const c = cyl(0.13, 0.13, 0.3, pick(['#e8463c', '#3c8ce8', '#ffc93c', '#45b860']), 12);
        at(c, (i - (n - 1) / 2) * 0.29, 0.15 + r * 0.31, 0); c.castShadow = true;
        c.userData.station = 'cans'; c.userData.home = c.position.clone();
        this.canGroup.add(c); this.cans.push(c);
      }
    });
  }

  throwBall() {
    const g = this.game;
    if (g.busy) return;
    g.busy = true; sfx.pop();
    const L = this.party.leader; L.hop = 0.3;
    const from = new THREE.Vector3(L.position.x + 0.3, 1.3, L.position.z - 0.3);
    const standing = this.cans.filter(c => !c.userData.down);
    // immer etwas treffen: ein bis drei Dosen, die obersten zuerst
    const hit = standing.sort((a, b) => b.position.y - a.position.y).slice(0, 1 + Math.floor(Math.random() * 3));
    const tgt = new THREE.Vector3(); (hit[0] || standing[0]).getWorldPosition(tgt);
    this.ball.visible = true;
    this.tween(0.55, (k) => { this.ball.position.lerpVectors(from, tgt, k); this.ball.position.y += Math.sin(Math.PI * k) * 0.6; }, () => {
      sfx.boing();
      hit.forEach((c, k) => {
        c.userData.down = true;
        const dx = rand(-0.6, 0.6), p0 = c.position.clone();
        this.tween(0.5 + k * 0.1, (q) => { c.position.set(p0.x + dx * q, p0.y + (0.13 - p0.y) * q + Math.sin(Math.PI * q) * 0.25, p0.z - 0.45 * q); c.rotation.x = -q * Math.PI / 2; });
      });
      this.ball.visible = false;
      setTimeout(() => {
        if (this.game !== g) return;
        if (this.cans.every(c => c.userData.down)) {
          this.count();
          setTimeout(() => { if (this.game !== g) return; this.setupCans(); g.busy = false; }, 1400);
        } else g.busy = false;
      }, 700);
    });
  }

  // ---------- Entenangeln: richtige Ente nach Farbe (leicht) oder Rechnung (groß) ----------
  spawnDucks() {
    this.duckToys.forEach(d => d.parent?.remove(d));
    this.duckToys = COLS.map((c, i) => { const d = duckToy(c.c); d.userData.ph = i / COLS.length * Math.PI * 2; d.userData.col = i; this.scene.add(d); d.traverse(o => { if (o.isMesh) o.userData.station = 'ducks'; }); return d; });
  }

  newDuck() {
    const g = this.game;
    this.duckToys.forEach(d => { d.children.filter(c => c.isSprite).forEach(c => d.remove(c)); d.visible = true; });
    const idx = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = idx; g.answer = Math.floor(Math.random() * 3);
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7), a = 1 + Math.floor(Math.random() * (sum - 1));
      const labels = answerChoices(sum); const k = labels.indexOf(sum);
      const order = [...labels]; order.splice(k, 1); order.splice(g.answer, 0, sum);
      idx.forEach((di, i) => { const sp = numSprite(order[i], 0.5); at(sp, 0, 0.75, 0); this.duckToys[di].add(sp); });
      this.setTask(raw('vf.duckqbig').replace('{n}', `${a} + ${sum - a}`));
      this.btnEls.forEach((b, i) => { b.style.background = '#ffffff'; b.textContent = String(order[i]); });
    } else {
      this.setTask(raw('vf.duckq').replace('{c}', raw('vf.c.' + COLS[idx[g.answer]].id)));
      this.btnEls.forEach((b, i) => { b.style.background = COLS[idx[i]].c; b.textContent = '🦆'; });
    }
  }

  pickDuck(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const d = this.duckToys[g.opts[i]];
    g.caught = d;
    const p0 = d.position.clone();
    this.tween(0.5, (k) => { this.rod.rotation.z = -0.6 * Math.sin(Math.PI * k); });
    this.tween(0.9, (k) => { d.position.set(p0.x, p0.y + Math.sin(Math.PI * k) * 1.2, p0.z); d.rotation.y += 0.2; }, () => {
      g.caught = null;
      sfx.chime();
      setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newDuck(); }, 700);
    });
  }

  count() {
    const g = this.game;
    if (g && ['tent', 'chairs', 'cans', 'heart'].includes(g.type)) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  updateCamera(dt) {
    const L = this.party?.leader;
    if (!L || L.group.parent === this.party.group || !L.group.parent) return super.updateCamera(dt);
    const keep = L.position.clone(), v = this.opt.view;
    const wp = new THREE.Vector3(); L.group.getWorldPosition(wp);
    L.position.set(wp.x, 0, wp.z);
    this.opt.view = { h: v.h, look: v.look + wp.y * 0.5 };
    super.updateCamera(dt);
    this.opt.view = v;
    L.position.copy(keep);
  }

  updateExtra(dt, time) {
    (this.staff || []).forEach(p => p.update(dt, time));
    if (this.riding !== 'chairs' && this.tentDone()) this.chairTop.rotation.y += dt * 0.15;
    // Enten schwimmen im Kreis
    for (const d of this.duckToys || []) {
      if (this.game?.caught === d) continue;
      const a = time * 0.5 + d.userData.ph;
      d.position.set(DUCKS.x + Math.cos(a) * 1.2, 0.85 + Math.sin(time * 3 + d.userData.ph) * 0.02, DUCKS.z + Math.sin(a) * 0.62);
      d.rotation.y = -a - Math.PI;
    }
    for (const p of this.pennants || []) p.rotation.x = Math.sin(time * 2 + p.position.x) * 0.15;
  }
}
