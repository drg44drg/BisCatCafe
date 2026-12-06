// Ausflug an den See (Arbeitsname "Ammersee"): man kommt mit Bus und Zug hin, wie zum Bauernhof.
// Zuerst wird der Steg fertig gebaut (Bretter legen, bleibt gespeichert), dann legt das Ausflugsschiff an.
// Stationen: Steg bauen, Schiffsrundfahrt, Ruderboot (Boje nach Farbe oder Rechnung), Stand-up-Paddeln,
// Ball am Strand, Sandburg, Enten zählen, Steine hüpfen lassen (Hüpfer zählen).
// Auf dem Wasser tragen alle eine Schwimmweste, niemand fällt hinein. Bewegungsspiele ohne Stimme.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { tbox } from './texturen.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { openLineMap, CITY_STOPS, FARM_DIRECT } from './linien.js';

const ease = (k) => k * k * (3 - 2 * k);
export const LAKE = { x0: -18, x1: 18, z0: -10, z1: 10 };
const SHORE = -1;                                   // dahinter ist Wasser
export const PIER_PLANKS = 8;
const PIER = { x: -4, z0: SHORE + 0.2, len: 7.2, w: 2.2 };
const DOCK = { x: -4, z: -9.6 };                    // hier liegt das Schiff
const ROW = { x: 6.5, z: -2.3 };
const BUOYS = [{ x: 4.2, z: -6.4 }, { x: 8.0, z: -8.6 }, { x: 11.6, z: -6.0 }];
const SUP = { x: 13.6, z: -2.2 };
const ISLAND = { x: 13.6, z: -6.6, r: 1.4 };
const DUCKS = { x: -12, z: -4.0 };
const STONES = { x: 1.2, z: -0.4 };
const BALL = { x: -13.0, z: 3.6 };
const CASTLE = { x: -2.0, z: 3.2 };
const KIOSK = { x: 9.5, z: 5.6 };
const COLS = [{ id: 'red', c: '#e8463c', e: '🔴' }, { id: 'green', c: '#45b860', e: '🟢' }, { id: 'yellow', c: '#ffc93c', e: '🟡' }];

function numSprite(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
  g.fillStyle = '#2b2b33'; g.font = 'bold 80px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  s.scale.set(0.9, 0.9, 1); s.renderOrder = 5;
  return s;
}

function waterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5fb4e0'; g.fillRect(0, 0, 256, 256);
  // nahtlos: jede Form auch an den gegenüberliegenden Rändern malen
  const wrap = (fn) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) fn(ox, oy); };
  for (let i = 0; i < 9; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    g.fillStyle = `rgba(40,120,190,${0.08 + Math.random() * 0.08})`;
    wrap((ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, 60, 30, 0, 0, 7); g.fill(); });
  }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, w = 10 + Math.random() * 18;
    wrap((ox, oy) => { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + w / 2, y + oy - 5, x + ox + w, y + oy); g.stroke(); });
  }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

function duckModel(swan) {
  const g = new THREE.Group();
  const col = swan ? '#ffffff' : '#a07a52';
  const body = sphere(swan ? 0.36 : 0.24, col, 12, 8); body.scale.set(1.4, 0.8, 1); at(body, 0, 0.12, 0); g.add(body);
  if (swan) {
    const neck = cyl(0.06, 0.08, 0.7, '#ffffff', 8); neck.rotation.z = -0.25; at(neck, 0.32, 0.5, 0); g.add(neck);
    g.add(at(sphere(0.12, '#ffffff', 10, 8), 0.42, 0.86, 0));
    g.add(at(rbox(0.16, 0.07, 0.08, '#ff8f3c', 0.02), 0.58, 0.84, 0));
  } else {
    g.add(at(sphere(0.15, '#2f8f4a', 10, 8), 0.28, 0.36, 0));
    g.add(at(rbox(0.14, 0.05, 0.1, '#ffb21e', 0.02), 0.44, 0.34, 0));
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function shipModel() {
  const g = new THREE.Group();
  const hull = tbox(7.2, 1.3, 2.8, 'wood', '#f4f1ea', 2, 0.35); at(hull, 0, 0.35, 0); g.add(hull);
  g.add(at(rbox(7.3, 0.28, 2.86, '#2f6fb8', 0.1), 0, 0.12, 0));
  g.add(at(tbox(6.8, 0.12, 2.5, 'wood', '#c99a62', 1.2, 0.03, 'xz'), 0, 1.02, 0));          // Deck
  // Kajüte mit Fenstern und Dach
  g.add(at(rbox(2.4, 1.2, 1.7, '#ffffff', 0.12), -1.6, 1.7, 0));
  for (const dx of [-2.3, -1.6, -0.9]) g.add(at(tbox(0.5, 0.5, 0.05, 'glass', '#9fd3f0', 0.6, 0.04), dx, 1.8, 0.86));
  g.add(at(rbox(2.8, 0.18, 2.1, '#2f6fb8', 0.06), -1.6, 2.38, 0));
  // Schornstein
  g.add(at(cyl(0.28, 0.32, 1.2, '#ffc93c', 14), -0.1, 2.0, 0));
  g.add(at(cyl(0.3, 0.3, 0.2, '#2b2b33', 14), -0.1, 2.68, 0));
  // Reling
  for (let i = 0; i <= 10; i++) for (const z of [-1.3, 1.3]) g.add(at(cyl(0.03, 0.03, 0.55, '#ffffff', 5), -3.2 + i * 0.64, 1.35, z));
  for (const z of [-1.3, 1.3]) g.add(at(rbox(6.6, 0.06, 0.06, '#ffffff', 0.02), 0, 1.62, z));
  // Rettungsring und Fahne
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 18), new THREE.MeshStandardMaterial({ color: '#ff6a3c' })); at(ring, 1.4, 1.35, 1.36); g.add(ring);
  g.add(at(cyl(0.03, 0.03, 1.4, '#8a8f98', 5), 3.2, 1.7, 0));
  const flag = rbox(0.6, 0.36, 0.03, '#3c8ce8', 0.02); at(flag, 3.5, 2.2, 0); g.add(flag);
  g.add(at(rbox(0.6, 0.18, 0.035, '#ffffff', 0.01), 3.5, 2.2, 0));
  const smoke = []; for (let i = 0; i < 3; i++) { const p = sphere(0.22, '#f0f0f0', 8, 6); p.visible = false; g.add(p); smoke.push(p); }
  g.userData.smoke = smoke;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function rowboatModel() {
  const g = new THREE.Group();
  g.add(at(tbox(2.6, 0.5, 1.2, 'wood', '#b07a4a', 1, 0.2), 0, 0.2, 0));
  g.add(at(rbox(2.4, 0.06, 1.0, '#8a5a3a', 0.02), 0, 0.42, 0));
  g.add(at(rbox(0.3, 0.08, 1.0, '#d9b98a', 0.02), 0, 0.55, 0));       // Sitzbank
  for (const z of [-0.58, 0.58]) g.add(at(rbox(2.62, 0.1, 0.08, '#ffffff', 0.03), 0, 0.48, z));   // weißer Rand
  for (const x of [-1.28, 1.28]) g.add(at(rbox(0.08, 0.1, 1.22, '#ffffff', 0.03), x, 0.48, 0));
  const oars = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); at(p, 0, 0.6, s * 0.62); g.add(p);
    const o = rbox(0.08, 0.08, 1.6, '#d9b98a', 0.03); at(o, 0, 0, s * 0.7); p.add(o);
    const blade = rbox(0.3, 0.04, 0.4, '#e8463c', 0.02); at(blade, 0, 0, s * 1.45); p.add(blade);
    p.rotation.z = 0.0; p.rotation.x = s * 0.25; oars.push(p);
  }
  g.userData.oars = oars;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function supModel() {
  const g = new THREE.Group();
  const b = rbox(2.6, 0.12, 0.75, '#ffc93c', 0.06); at(b, 0, 0.1, 0); g.add(b);
  g.add(at(rbox(2.3, 0.02, 0.2, '#ff8f3c', 0.01), 0, 0.17, 0));
  const pad = new THREE.Group(); at(pad, 0.1, 0.9, 0.35); g.add(pad);
  pad.add(at(cyl(0.03, 0.03, 1.8, '#3b3b42', 6), 0, 0, 0));
  pad.add(at(rbox(0.16, 0.36, 0.04, '#3c8ce8', 0.02), 0, -0.9, 0));
  g.userData.paddle = pad;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function beachBall() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  ['#e8463c', '#ffffff', '#3c8ce8', '#ffc93c', '#ffffff', '#45b860'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 128 / 6, 0, 128 / 6 + 1, 64); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5 }));
  m.castShadow = true;
  return m;
}

export class See extends SportHall {
  constructor(app) {
    super(app, { accent: '#2f6fb8', street: 'lake', room: LAKE, doorZ: 7.4, view: { h: 0.72, look: 1.6 } });
    this.prefix = 'lk.';
    this.helloKey = 'lk.hello';
    this.planId = 'lake';
    const nums = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      pier: { spot: [PIER.x + 1.8, SHORE + 0.6], watch: [PIER.x + 3.0, SHORE + 1.8], buttons: () => [{ id: 'plank', html: '🪵 ', key: 'lk.plank' }] },
      ship: { spot: [PIER.x, DOCK.z + 2.6], watch: [PIER.x - 0.6, DOCK.z + 3.6], buttons: () => [{ id: 'sail', html: '⛴️ ', key: 'lk.sail' }] },
      row: { spot: [ROW.x, SHORE + 0.7], watch: [ROW.x + 1.2, SHORE + 1.8], buttons: nums },
      sup: { spot: [SUP.x - 0.4, SHORE + 0.7], watch: [SUP.x - 1.6, SHORE + 1.8], buttons: () => [{ id: 'l', html: '⬅️ ', key: 'lk.paddle' }, { id: 'r', html: '➡️ ', key: 'lk.paddle' }] },
      ball: { spot: [BALL.x, BALL.z], watch: [BALL.x + 1.0, BALL.z + 2.0], buttons: () => [{ id: 'throw', html: '🏐 ', key: 'lk.throw' }] },
      castle: { spot: [CASTLE.x, CASTLE.z + 1.8], watch: [CASTLE.x + 1.4, CASTLE.z + 2.6], buttons: () => [{ id: 'build', html: '🪣 ', key: 'lk.build' }] },
      ducks: { spot: [DUCKS.x + 1.4, SHORE + 0.7], watch: [DUCKS.x + 2.6, SHORE + 1.8], buttons: nums },
      stones: { spot: [STONES.x, STONES.z], watch: [STONES.x - 1.4, STONES.z + 1.6], buttons: nums },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  pierDone() { return (this.app.profile?.lakePier || 0) >= PIER_PLANKS; }
  goal(type) { return type === 'row' || type === 'ball' ? 3 : type === 'ducks' || type === 'stones' ? 2 : 1; }

  // ---------- Landschaft: Strand, Wiese, Wasser bis zum Horizont, Berge, Bahnhof als Ausgang ----------
  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#bfe2f6');
    s.fog = new THREE.Fog('#cfe8f7', 70, 190);
    // Wiese vorne, Sand am Ufer
    const meadow = tbox(R.x1 - R.x0 + 0.2, 0.2, 5.4, 'plaster', '#9fd38a', 5, 0.02, 'xz'); at(meadow, 0, -0.1, R.z1 - 2.7); meadow.userData.floor = true; s.add(meadow);
    const sand = tbox(R.x1 - R.x0 + 0.2, 0.2, 6.2, 'plaster', '#f1dca8', 4, 0.02, 'xz'); at(sand, 0, -0.08, SHORE + 3.1); sand.userData.floor = true; s.add(sand);
    const wet = rbox(R.x1 - R.x0 + 0.2, 0.2, 0.7, '#d9c08a', 0.02); at(wet, 0, -0.09, SHORE + 0.2); wet.userData.floor = true; s.add(wet);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), new THREE.MeshStandardMaterial({ color: '#a8d890' })); far.rotation.x = -Math.PI / 2; at(far, 0, -0.12, R.z1 + 20); s.add(far);
    for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(160, 40), new THREE.MeshStandardMaterial({ color: '#a8d890' })); side.rotation.x = -Math.PI / 2; at(side, sx * (R.x1 + 80), -0.12, R.z1 - 18); s.add(side); }
    // Wasser
    this.waterTex = waterTexture(); this.waterTex.repeat.set(30, 22);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ map: this.waterTex, roughness: 0.25, metalness: 0.05 }));
    water.rotation.x = -Math.PI / 2; at(water, 0, -0.05, SHORE - 150); water.receiveShadow = true; s.add(water);
    this.grid.blockRect(R.x0, R.z0, R.x1, SHORE - 0.1, 0);
    // gegenüberliegendes Ufer mit Wald, Dorf, Kirche mit Zwiebelturm und Bergen dahinter
    const farZ = -95;
    s.add(at(rbox(400, 0.6, 14, '#86c070', 0.1), 0, 0.1, farZ));
    for (let x = -150; x < 150; x += rand(4, 8)) for (let k = 0; k < 2; k++) s.add(at(sphere(rand(2.2, 3.4), pick(['#3f9a52', '#45b860', '#5cc26e']), 10, 8), x + rand(-1, 1), 2.2 + k * 1.6, farZ - 2 - rand(0, 4)));
    for (let i = 0; i < 7; i++) { const hx = -30 + i * 6 + rand(-1, 1); s.add(at(tbox(4, 3.2, 3, 'plaster', pick(['#f4ead2', '#ffffff', '#f6d9a8']), 4, 0.1), hx, 1.9, farZ + 3)); s.add(at(rbox(4.6, 0.9, 3.6, '#b8503c', 0.2), hx, 3.9, farZ + 3)); }
    const church = new THREE.Group(); at(church, 22, 0, farZ + 1); s.add(church);
    church.add(at(tbox(5, 6, 3.4, 'plaster', '#ffffff', 4, 0.1), 0, 3, 0));
    church.add(at(tbox(1.8, 12, 1.8, 'plaster', '#fff4dc', 4, 0.1), 3.2, 6, 0));
    const onion = sphere(1.2, '#2f8f4a', 14, 10); onion.scale.y = 1.25; at(onion, 3.2, 13.1, 0); church.add(onion);
    church.add(at(cyl(0.05, 0.05, 1.4, '#ffd23f', 5), 3.2, 14.8, 0));
    for (let i = 0; i < 9; i++) {
      const hgt = rand(26, 44), x = -170 + i * 42 + rand(-8, 8);
      const m = new THREE.Mesh(new THREE.ConeGeometry(rand(22, 30), hgt, 6), new THREE.MeshStandardMaterial({ color: pick(['#8a9cb4', '#7f93ad', '#95a6bd']), flatShading: true }));
      at(m, x, hgt / 2 - 1, -150 - rand(0, 20)); s.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(9, hgt * 0.3, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }));
      at(cap, x, hgt - hgt * 0.15 - 1, m.position.z); s.add(cap);
    }
    // Bäume am Rand der Wiese
    for (const [tx, tz] of [[-17, 3.4], [16.9, 7.6], [17.2, 2.6], [-6.5, 9.6], [6, 9.7]]) {
      s.add(at(cyl(0.25, 0.3, 2.0, '#8a5a3a', 10), tx, 1.0, tz));
      for (let i = 0; i < 3; i++) s.add(at(sphere(0.95, pick(['#45b860', '#3f9a52', '#5cc26e']), 12, 8), tx + rand(-0.3, 0.3), 2.4 + i * 0.4, tz));
      this.grid.blockCircle(tx, tz, 0.6);
    }
    // kleiner Bahnhof als Ausgang (links vorne)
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
    // ----- Steg: Pfosten stehen schon, Bretter legt man selbst (bleibt gespeichert) -----
    this.pier = new THREE.Group(); at(this.pier, PIER.x, 0, PIER.z0); s.add(this.pier);
    for (let i = 0; i <= 4; i++) for (const dx of [-PIER.w / 2 + 0.15, PIER.w / 2 - 0.15]) this.pier.add(at(cyl(0.12, 0.12, 1.0, '#7a5236', 8), dx, 0.05, -i * PIER.len / 4 - 0.2));
    this.planks = [];
    for (let i = 0; i < PIER_PLANKS; i++) {
      const p = tbox(PIER.w, 0.14, PIER.len / PIER_PLANKS - 0.06, 'wood', '#c99a62', 0.8, 0.03, 'xz');
      at(p, 0, 0.07, -(i + 0.5) * PIER.len / PIER_PLANKS); p.visible = false; this.pier.add(p); this.planks.push(p);
    }
    this.stack = new THREE.Group(); at(this.stack, PIER.x + 2.6, 0, SHORE + 1.2); s.add(this.stack);
    for (let i = 0; i < 4; i++) this.stack.add(at(tbox(1.8, 0.12, 0.5, 'wood', '#c99a62', 0.8, 0.03, 'xz'), 0, 0.08 + i * 0.13, (i % 2) * 0.1));
    this.cone = new THREE.Group(); at(this.cone, PIER.x - 1.6, 0, SHORE + 0.6); s.add(this.cone);
    this.cone.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' })), 0, 0.35, 0));
    this.cone.add(at(cyl(0.2, 0.2, 0.1, '#ffffff', 12), 0, 0.35, 0));
    mark(this.pier, 'pier'); mark(this.stack, 'pier'); mark(this.cone, 'pier');
    this.grid.blockRect(PIER.x + 2.0, SHORE + 0.8, PIER.x + 3.4, SHORE + 1.6, 0);
    // ----- Ausflugsschiff (liegt draußen vor Anker, bis der Steg fertig ist) -----
    this.ship = shipModel(); s.add(this.ship);
    this.captain = staffPerson(this.app); this.captain.position.set(2.5, 1.08, -0.5); this.captain.facing = this.captain.targetFacing = Math.PI / 2; this.ship.add(this.captain.group);
    mark(this.ship, 'ship');
    // ----- Ruderboot und Bojen -----
    this.boat = rowboatModel(); at(this.boat, ROW.x, 0, ROW.z); this.boat.rotation.y = Math.PI / 2; s.add(this.boat);
    mark(this.boat, 'row');
    this.buoys = BUOYS.map((b, i) => {
      const g = new THREE.Group(); at(g, b.x, 0, b.z); s.add(g);
      g.add(at(sphere(0.45, COLS[i].c, 14, 10), 0, 0.15, 0));
      g.add(at(cyl(0.06, 0.06, 0.8, '#ffffff', 6), 0, 0.7, 0));
      g.userData.base = g.position.clone();
      mark(g, 'row');
      return g;
    });
    // ----- Stand-up-Paddle-Brett und kleine Insel -----
    this.sup = supModel(); at(this.sup, SUP.x, 0, SUP.z); this.sup.rotation.y = Math.PI / 2; s.add(this.sup);
    mark(this.sup, 'sup');
    const isl = new THREE.Group(); at(isl, ISLAND.x, 0, ISLAND.z); s.add(isl);
    const mound = sphere(ISLAND.r, '#e6cf96', 16, 10); mound.scale.y = 0.25; isl.add(mound);
    isl.add(at(cyl(0.12, 0.16, 1.6, '#8a5a3a', 8), 0, 0.8, 0));
    for (let i = 0; i < 3; i++) isl.add(at(sphere(0.6, '#45b860', 10, 8), rand(-0.3, 0.3), 1.8 + i * 0.3, rand(-0.2, 0.2)));
    mark(isl, 'sup');
    // Seerosen um die Insel
    for (let i = 0; i < 6; i++) { const a = i * 1.05; const l = cyl(0.3, 0.3, 0.03, '#5cae5a', 12); at(l, ISLAND.x + Math.cos(a) * 2.4, 0.0, ISLAND.z + Math.sin(a) * 2.4); s.add(l); if (i % 2) s.add(at(sphere(0.1, '#ffb3c6', 8, 6), l.position.x, 0.08, l.position.z)); }
    // ----- Enten und Schwäne -----
    this.birds = [];
    this.duckZone = new THREE.Group(); s.add(this.duckZone);
    const reeds = new THREE.Group(); at(reeds, DUCKS.x - 3.4, 0, SHORE - 0.6); s.add(reeds);
    for (let i = 0; i < 14; i++) { const r = cyl(0.03, 0.04, rand(0.9, 1.5), '#6a9a4a', 5); r.rotation.z = rand(-0.15, 0.15); at(r, rand(-1, 1), 0.5, rand(-0.8, 0.4)); reeds.add(r); }
    mark(reeds, 'ducks');
    // Schwäne auf dem See (Deko, schwimmen langsam)
    this.swans = [];
    for (let i = 0; i < 3; i++) { const sw = duckModel(true); sw.userData.c = [rand(-14, 14), rand(-30, -16)]; sw.userData.ph = rand(0, 6); s.add(sw); this.swans.push(sw); }
    // ----- Ball am Strand: Freundin/Freund steht gegenüber -----
    this.ball = beachBall(); at(this.ball, BALL.x + 1.4, 0.32, BALL.z); s.add(this.ball);
    mark(this.ball, 'ball');
    // ----- Sandburg: Eimer und Schaufel -----
    this.castle = new THREE.Group(); at(this.castle, CASTLE.x, 0, CASTLE.z); s.add(this.castle);
    const pail = new THREE.Group(); at(pail, 1.3, 0, 0.6); s.add(pail); pail.position.add(this.castle.position);
    pail.add(at(cyl(0.22, 0.17, 0.36, '#3c8ce8', 12), 0, 0.18, 0));
    const spade = rbox(0.1, 0.05, 0.6, '#e8463c', 0.02); spade.rotation.y = 0.6; at(spade, -0.4, 0.04, 0.2); pail.add(spade);
    this.pail = pail;
    mark(this.castle, 'castle'); mark(pail, 'castle');
    this.grid.blockCircle(CASTLE.x, CASTLE.z, 0.9);
    // ----- Steine am Ufer -----
    this.pebbles = new THREE.Group(); at(this.pebbles, STONES.x + 0.9, 0, STONES.z + 0.3); s.add(this.pebbles);
    for (let i = 0; i < 6; i++) { const p = sphere(0.12, pick(['#9aa0a6', '#b8b0a4', '#8a8f98']), 8, 6); p.scale.y = 0.45; at(p, rand(-0.4, 0.4), 0.04, rand(-0.3, 0.3)); this.pebbles.add(p); }
    mark(this.pebbles, 'stones');
    // ----- Deko: Kiosk mit Sonnenschirm, Handtücher, Liegestuhl -----
    const k = new THREE.Group(); at(k, KIOSK.x, 0, KIOSK.z); s.add(k);
    k.add(at(tbox(2.6, 2.0, 1.6, 'wood', '#7fb8d8', 1, 0.08), 0, 1.0, 0));
    k.add(at(rbox(2.0, 0.1, 0.5, '#ffffff', 0.02), 0, 1.15, 0.85));
    const kroof = tbox(3.0, 0.16, 2.2, 'tiles', '#e8463c', 1.2, 0.05); kroof.rotation.x = -0.15; at(kroof, 0, 2.15, 0.1); k.add(kroof);
    const ksign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.45), new THREE.MeshStandardMaterial({ map: signTexture(t('lk.kiosk'), { bg: '#fffdf4', fg: '#2f6fb8', icon: '🍦' }), transparent: true }));
    at(ksign, 0, 1.75, 0.82); k.add(ksign);
    this.grid.blockRect(KIOSK.x - 1.5, KIOSK.z - 1.0, KIOSK.x + 1.5, KIOSK.z + 0.9, 0.1);
    const umb = (x, z, c1, c2) => {
      const u = new THREE.Group(); at(u, x, 0, z); s.add(u);
      u.add(at(cyl(0.04, 0.04, 2.2, '#ffffff', 6), 0, 1.1, 0));
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.5, 8), new THREE.MeshStandardMaterial({ color: c1, flatShading: true })); at(top, 0, 2.2, 0); u.add(top);
      u.add(at(sphere(0.08, c2, 6, 5), 0, 2.47, 0));
      this.grid.blockCircle(x, z, 0.2);
    };
    umb(4.2, 2.2, '#ff8fc8', '#ffffff'); umb(-7.6, 2.0, '#ffc93c', '#e8463c'); umb(14.6, 3.6, '#45b860', '#ffffff');
    const towel = (x, z, c, ry) => { const tw = rbox(0.9, 0.03, 1.8, c, 0.02); tw.rotation.y = ry; at(tw, x, 0.03, z); s.add(tw); tw.add(at(rbox(0.9, 0.035, 0.3, '#ffffff', 0.01), 0, 0, 0.4)); };
    towel(3.4, 1.4, '#3c8ce8', 0.2); towel(5.0, 1.6, '#ff5d8f', -0.1); towel(-8.6, 1.0, '#45b860', 0.3);
    // Rettungsring an einem Pfosten am Ufer (Sicherheit)
    const lp = new THREE.Group(); at(lp, PIER.x - 2.6, 0, SHORE + 1.0); s.add(lp);
    lp.add(at(cyl(0.06, 0.06, 1.6, '#ffffff', 6), 0, 0.8, 0));
    const lr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 18), new THREE.MeshStandardMaterial({ color: '#ff6a3c' })); at(lr, 0, 1.2, 0.1); lp.add(lr);
    this.grid.blockCircle(PIER.x - 2.6, SHORE + 1.0, 0.2);
    this.flying = [];
    this.rings = [];
  }

  // Steg begehbar machen, sobald Bretter liegen
  openPier() {
    const n = this.app.profile?.lakePier || 0;
    const G = this.grid;
    const z1 = PIER.z0, z0 = PIER.z0 - n * PIER.len / PIER_PLANKS;
    for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) {
      const x = G.cx(i), z = G.cz(j);
      if (Math.abs(x - PIER.x) < PIER.w / 2 - 0.25 && z < z1 && z > z0 + 0.2) G.block[j * G.w + i] = 0;
    }
  }

  showPier() {
    const n = this.app.profile?.lakePier || 0;
    this.planks.forEach((p, i) => { p.visible = i < n; });
    this.openPier();
    const done = n >= PIER_PLANKS;
    this.cone.visible = !done; this.stack.visible = !done;
    if (done) { this.ship.position.set(DOCK.x, 0, DOCK.z); this.ship.rotation.y = 0; }
    else { this.ship.position.set(DOCK.x - 8, 0, -26); this.ship.rotation.y = 0.3; }
  }

  onEnter() {
    this.showPier();
    if (this.friend) this.scene.remove(this.friend.group);
    this.friend = staffPerson(this.app); this.friend.position.set(BALL.x + 3.4, 0, BALL.z); this.friend.facing = this.friend.targetFacing = -Math.PI / 2; this.scene.add(this.friend.group);
    this.friend.group.traverse(o => { if (o.isMesh) o.userData.station = 'ball'; });
    if (this.seller) this.scene.remove(this.seller.group);
    this.seller = staffPerson(this.app); this.seller.position.set(KIOSK.x, 0, KIOSK.z + 0.2); this.scene.add(this.seller.group);
    setTimeout(() => this.seller?.wave(), 900);
    this.spawnDucks(4, 1);
    this.labelList();
  }

  labelList() {
    const done = this.pierDone();
    (this.stHandles || []).forEach(l => { l.remove(); const i = this.labels.indexOf(l); if (i >= 0) this.labels.splice(i, 1); });
    const list = [
      done ? ['⛴️', 'lk.ship', DOCK.x, 3.4, DOCK.z + 0.4, 'ship'] : ['🚧', 'lk.pier', PIER.x, 2.0, PIER.z0 - 2, 'pier'],
      ['🚣', 'lk.row', ROW.x, 1.8, ROW.z, 'row'],
      ['🏄', 'lk.sup', SUP.x, 1.8, SUP.z, 'sup'],
      ['🏐', 'lk.ball', BALL.x + 1.6, 2.2, BALL.z, 'ball'],
      ['🏰', 'lk.castle', CASTLE.x, 1.8, CASTLE.z, 'castle'],
      ['🦆', 'lk.ducks', DUCKS.x, 1.6, DUCKS.z + 1.4, 'ducks'],
      ['🪨', 'lk.stones', STONES.x + 0.9, 1.4, STONES.z + 0.2, 'stones'],
    ];
    const before = this.labels.length;
    this.addLabels(list);
    this.stHandles = this.labels.slice(before);
  }

  start(type) {
    if (type === 'ship' && !this.pierDone()) type = 'pier';
    if (type === 'pier' && this.pierDone()) type = 'ship';
    super.start(type);
  }

  // Ausgang = kleiner Bahnhof: mit dem Zug zurück in die Stadt (oder weiter zum Bauernhof)
  goExit() {
    if (this.game) this.endGame();
    sfx.tap();
    this.walk(this.doorSpot.x + 0.6, this.doorSpot.z, () => openLineMap(this.app, 'lake', (to) => {
      if (to === 'farm') { this.app.startRide('farm', 'trainonly'); return; }
      const dest = CITY_STOPS.find(st => st.id === to);
      if (!dest) return;
      this.app.busStopX = dest.x;
      this.app.startRide('street', FARM_DIRECT ? 'bus' : 'train');
    }));
  }

  // ---------- Schwimmweste an, wenn es aufs Wasser geht ----------
  vest(m, on) {
    if (on) {
      if (m.vestObj?.parent) return;
      const v = new THREE.Group();
      v.add(at(rbox(0.86, 0.6, 0.58, '#ff7a1a', 0.16), 0, 1.1, 0));
      v.add(at(rbox(0.88, 0.07, 0.6, '#ffffff', 0.02), 0, 1.02, 0));
      v.add(at(rbox(0.88, 0.07, 0.6, '#ffffff', 0.02), 0, 1.22, 0));
      v.add(at(rbox(0.5, 0.16, 0.5, '#ff7a1a', 0.07), 0, 1.44, 0));
      m.body.add(v); m.vestObj = v;
    } else if (m.vestObj) { m.vestObj.parent?.remove(m.vestObj); m.vestObj = null; }
  }

  // Figur in ein Boot setzen (bleibt dort, bis das Spiel endet)
  board(m, obj, x, y, z, ry, sit = true) {
    m.stop();
    obj.add(m.group);
    m.position.set(x, y, z);
    m.facing = m.targetFacing = ry; m.group.rotation.set(0, ry, 0);
    if (sit) { m.setPose('sit'); m.sitHeight = 0.62; } else m.setPose('stand');
    this.vest(m, true);
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    if (type === 'pier') { this.setTask(`🪵 ${this.app.profile.lakePier || 0} / ${PIER_PLANKS}`, false); this.counterEl.textContent = this.app.profile.lakePier || 0; return; }
    if (type === 'ship') { L.faceTowards(DOCK.x, DOCK.z); this.setTask(''); return; }
    if (type === 'row') { this.board(L, this.boat, 0, 0.0, 0, -Math.PI / 2); this.newBuoy(); return; }
    if (type === 'sup') { this.board(L, this.sup, -0.2, 0.18, 0, -Math.PI / 2, false); g.step = 0; this.setTask(''); return; }
    if (type === 'ball') { L.faceTowards(BALL.x + 3.4, BALL.z); this.setTask(''); return; }
    if (type === 'castle') { L.faceTowards(CASTLE.x, CASTLE.z); this.castleParts = 0; this.clearCastle(); this.setTask(''); return; }
    if (type === 'ducks') { L.faceTowards(DUCKS.x, DUCKS.z); this.newDucks(); return; }
    if (type === 'stones') { L.faceTowards(STONES.x, -8); this.throwStone(); return; }
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.rings.forEach(o => o.parent?.remove(o)); this.rings = [];
    this.party.members.forEach(m => this.vest(m, false));
    this.boat.position.set(ROW.x, 0, ROW.z); this.boat.rotation.y = Math.PI / 2;
    this.sup.position.set(SUP.x, 0, SUP.z); this.sup.rotation.y = Math.PI / 2;
    this.ball.position.set(BALL.x + 1.4, 0.32, BALL.z);
    this.buoys.forEach(b => { b.children.filter(c => c.isSprite).forEach(c => b.remove(c)); });
    if (this.pierDone()) { this.ship.position.set(DOCK.x, 0, DOCK.z); this.ship.rotation.y = 0; this.ship.userData.smoke.forEach(p => { p.visible = false; }); }
    this.sailing = null;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'pier') return this.layPlank();
    if (g.type === 'ship') return this.sail();
    if (g.type === 'row') return this.pickBuoy(id, btn);
    if (g.type === 'sup') return this.paddle(id);
    if (g.type === 'ball') return this.throwBall();
    if (g.type === 'castle') return this.buildCastle();
    if (g.type === 'ducks') return this.pickDucks(id, btn);
    if (g.type === 'stones') return this.pickHops(id, btn);
  }

  tapStation() {
    const g = this.game;
    if (g?.type === 'pier') this.layPlank();
    else if (g?.type === 'ball') this.throwBall();
    else if (g?.type === 'castle') this.buildCastle();
  }

  // ---------- Steg bauen: Brett für Brett, der Fortschritt bleibt ----------
  layPlank() {
    const g = this.game, p = this.app.profile;
    const n = p.lakePier || 0;
    if (n >= PIER_PLANKS) return;
    g.busy = true; sfx.pop();
    const plank = this.planks[n];
    const wp = new THREE.Vector3(); this.stack.getWorldPosition(wp); wp.y = 0.8;
    const to = new THREE.Vector3(); plank.getWorldPosition(to);
    const fly = plank.clone(); fly.visible = true; this.scene.add(fly); this.flying.push(fly);
    this.tween(0.6, (k) => { fly.position.lerpVectors(wp, to, ease(k)); fly.position.y += Math.sin(Math.PI * k) * 1.2; }, () => {
      fly.parent?.remove(fly);
      p.lakePier = n + 1; this.app.saveProfile();
      this.showPier();
      this.counterEl.textContent = p.lakePier;
      this.setTask(`🪵 ${p.lakePier} / ${PIER_PLANKS}`, false);
      if (p.lakePier >= PIER_PLANKS) return this.shipArrives(g);
      g.busy = false;
    });
  }

  shipArrives(g) {
    sfx.chime();
    this.stack.visible = false; this.cone.visible = false;
    const from = new THREE.Vector3(DOCK.x - 8, 0, -26), to = new THREE.Vector3(DOCK.x, 0, DOCK.z);
    this.ship.position.copy(from); this.ship.rotation.y = 0.3;
    setTimeout(() => sfx.honk(), 400);
    this.tween(5, (k) => { this.ship.position.lerpVectors(from, to, ease(k)); this.ship.rotation.y = 0.3 * (1 - k); }, () => {
      sfx.honk();
      say(t('lk.pierdone'));
      this.reward();
      g.busy = false;
      setTimeout(() => { if (this.game === g) this.endGame(); this.labelList(); }, 2200);
    });
  }

  // ---------- Schiffsrundfahrt (ohne Stimme): alle an Bord, mit Schwimmweste ----------
  sail() {
    const g = this.game;
    g.busy = true; sfx.honk();
    const ms = this.party.members;
    ms.forEach((m, i) => this.board(m, this.ship, 1.0 + i * 0.9, 1.08, 0.8, 0, false));
    this.btnEls[0].style.opacity = '0.4';
    const pts = [[DOCK.x, DOCK.z], [DOCK.x + 4, -14], [6, -22], [16, -18], [14, -10], [6, -12], [DOCK.x + 5, -9.6], [DOCK.x, DOCK.z]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    this.sailing = { t: 0 };
    this.tween(18, (k) => {
      const u = ease(k);
      const p = curve.getPointAt(u), tg = curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)));
      this.ship.position.set(p.x, Math.sin(k * 40) * 0.04, p.z);
      if (k > 0.02 && k < 0.98) this.ship.rotation.y = -Math.atan2(tg.z, tg.x);
      else this.ship.rotation.y += (0 - this.ship.rotation.y) * 0.1;
    }, () => {
      this.ship.position.set(DOCK.x, 0, DOCK.z); this.ship.rotation.y = 0;
      this.sailing = null;
      sfx.honk();
      // wieder an Land auf den Steg
      ms.forEach((m, i) => {
        this.scene.add(m.group); this.party.group.add(m.group);
        m.position.set(PIER.x + (i ? 0.6 : 0), 0, DOCK.z + 2.6 + i * 0.6); m.setPose('stand'); m.sitHeight = undefined;
        m.group.rotation.set(0, 0, 0); m.facing = m.targetFacing = 0;
        this.vest(m, false);
      });
      this.count();
      this.btnEls[0].style.opacity = '';
      g.busy = false;
    });
  }

  // ---------- Ruderboot: zur richtigen Boje rudern ----------
  newBuoy() {
    const g = this.game;
    this.buoys.forEach(b => { b.children.filter(c => c.isSprite).forEach(c => b.remove(c)); });
    g.answer = Math.floor(Math.random() * 3);
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7);
      const a = 1 + Math.floor(Math.random() * (sum - 1)), b = sum - a;
      const labels = answerChoices(sum); const idx = labels.indexOf(sum);
      // Zahlen so auf die Bojen verteilen, dass die richtige an g.answer steht
      const order = [...labels]; order.splice(idx, 1); order.splice(g.answer, 0, sum);
      g.nums = order;
      this.buoys.forEach((b0, i) => { const sp = numSprite(order[i]); at(sp, 0, 1.6, 0); b0.add(sp); });
      this.setTask(raw('lk.rowqbig').replace('{n}', `${a} + ${b}`));
      this.btnEls.forEach((k, i) => { k.style.background = '#ffffff'; k.textContent = String(order[i]); });
    } else {
      this.setTask(raw('lk.rowq').replace('{c}', raw('lk.c.' + COLS[g.answer].id)));
      this.btnEls.forEach((k, i) => { k.style.background = COLS[i].c; k.textContent = '🛟'; });
    }
  }

  pickBuoy(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const B = this.buoys[i].position, home = new THREE.Vector3(ROW.x, 0, ROW.z);
    const tgt = new THREE.Vector3(B.x, 0, B.z + 1.4);
    const go = (from, to, done) => {
      const ry = -Math.atan2(to.z - from.z, to.x - from.x);
      this.boat.rotation.y = ry;
      this.rowing = true;
      this.tween(from.distanceTo(to) / 2.2, (k) => { this.boat.position.lerpVectors(from, to, ease(k)); }, () => { this.rowing = false; done(); });
    };
    go(home.clone(), tgt, () => {
      sfx.bell();
      this.tween(0.5, (k) => { this.buoys[i].position.y = Math.sin(Math.PI * k) * 0.25; });
      setTimeout(() => {
        if (this.game !== g) return;
        go(tgt, home.clone(), () => {
          this.boat.rotation.y = Math.PI / 2;
          this.count(); g.busy = false;
          if (this.game === g) this.newBuoy();
        });
      }, 700);
    });
  }

  // ---------- Stand-up-Paddeln (ohne Stimme): jeder Paddelschlag bringt ein Stück weiter um die Insel ----------
  paddle(id) {
    const g = this.game;
    g.busy = true; sfx.pop();
    const pad = this.sup.userData.paddle;
    pad.position.z = id === 'l' ? -0.35 : 0.35;
    this.tween(0.45, (k) => { pad.rotation.z = Math.sin(Math.PI * k) * 0.9; });
    const N = 12, cx = ISLAND.x, cz = ISLAND.z, r = 4.0;
    const a0 = Math.PI / 2 + g.step / N * Math.PI * 2, a1 = Math.PI / 2 + (g.step + 1) / N * Math.PI * 2;
    const start = this.sup.position.clone();
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
    ripple.rotation.x = Math.PI / 2; at(ripple, start.x, 0.02, start.z); this.scene.add(ripple); this.rings.push(ripple);
    this.tween(0.9, (k) => { ripple.scale.setScalar(1 + k * 3); ripple.material.opacity = 0.8 * (1 - k); });
    this.tween(0.6, (k) => {
      const a = a0 + (a1 - a0) * ease(k);
      // erster Schlag: vom Ufer auf den Kreis
      const px = cx + Math.cos(a) * r * 0.85, pz = cz + Math.sin(a) * r;
      if (g.step === 0) this.sup.position.lerpVectors(start, new THREE.Vector3(px, 0, pz), k);
      else this.sup.position.set(px, 0, pz);
      this.sup.rotation.y = -a + Math.PI;
    }, () => {
      g.step++;
      if (g.step >= N) {
        const from = this.sup.position.clone();
        this.tween(0.8, (k) => { this.sup.position.lerpVectors(from, new THREE.Vector3(SUP.x, 0, SUP.z), ease(k)); }, () => {
          this.sup.rotation.y = Math.PI / 2;
          g.step = 0; this.count(); g.busy = false;
        });
        return;
      }
      g.busy = false;
    });
  }

  // ---------- Ball am Strand (ohne Stimme): hin und her werfen ----------
  throwBall() {
    const g = this.game;
    if (g.busy) return;
    g.busy = true; sfx.pop();
    const L = this.party.leader, F = this.friend;
    const a = new THREE.Vector3(L.position.x + 0.5, 1.4, L.position.z), b = new THREE.Vector3(F.position.x - 0.5, 1.4, F.position.z);
    L.hop = 0.3;
    this.tween(0.9, (k) => { this.ball.position.lerpVectors(a, b, k); this.ball.position.y = 1.4 + Math.sin(Math.PI * k) * 2.4; this.ball.rotation.z -= 0.15; }, () => {
      F.wave?.();
      setTimeout(() => {
        if (this.game !== g) return;
        sfx.pop();
        this.tween(0.9, (k) => { this.ball.position.lerpVectors(b, a, k); this.ball.position.y = 1.4 + Math.sin(Math.PI * k) * 2.4; this.ball.rotation.z += 0.15; }, () => {
          this.count(); g.busy = false;
        });
      }, 350);
    });
  }

  // ---------- Sandburg (ohne Stimme): fünf Mal Eimer umdrehen, dann weht die Fahne ----------
  clearCastle() { while (this.castle.children.length) this.castle.remove(this.castle.children[0]); }

  buildCastle() {
    const g = this.game;
    if (g.busy) return;
    g.busy = true; sfx.pop();
    const n = this.castleParts++;
    const sand = '#e8cf92';
    let part;
    if (n === 0) { part = rbox(1.8, 0.4, 1.3, sand, 0.15); at(part, 0, 0.2, 0); }
    else if (n === 1 || n === 2) { part = cyl(0.3, 0.36, 0.9, sand, 12); at(part, n === 1 ? -0.6 : 0.6, 0.85, 0); }
    else if (n === 3) { part = cyl(0.42, 0.48, 1.3, sand, 12); at(part, 0, 1.05, -0.1); }
    else {
      part = new THREE.Group(); at(part, 0, 1.7, -0.1);
      part.add(at(cyl(0.025, 0.025, 0.8, '#8a5a3a', 5), 0, 0.4, 0));
      part.add(at(rbox(0.36, 0.22, 0.02, '#e8463c', 0.01), 0.19, 0.68, 0));
    }
    part.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.station = 'castle'; } });
    this.castle.add(part);
    const y = part.position.y; part.scale.setScalar(0.01);
    this.tween(0.35, (k) => { part.scale.setScalar(Math.max(0.01, k)); part.position.y = y + (1 - k) * 0.6; }, () => {
      if (this.castleParts >= 5) {
        this.count();
        setTimeout(() => { if (this.game !== g) return; this.clearCastle(); this.castleParts = 0; g.busy = false; }, 2600);
      } else g.busy = false;
    });
  }

  // ---------- Enten zählen (groß: Enten + Schwäne) ----------
  spawnDucks(nd, ns) {
    this.birds.forEach(b => b.parent?.remove(b)); this.birds = [];
    const mk = (n, swan, off) => { for (let i = 0; i < n; i++) { const d = duckModel(swan); d.userData.ph = i * 1.3 + off; d.userData.r = 1.0 + (i % 3) * 0.6; d.userData.cx = DUCKS.x + off; this.duckZone.add(d); this.birds.push(d); } };
    mk(nd, false, 0); mk(ns, true, 2.4);
  }

  newDucks() {
    const g = this.game;
    if (this.big()) {
      const a = 1 + Math.floor(Math.random() * 5), b = 1 + Math.floor(Math.random() * 3);
      this.spawnDucks(a, b); g.n = a + b; this.setTask(`🦆 ${a} + 🦢 ${b} = ?`, false);
      sayQueue(t('lk.duckqbig'));
    } else {
      g.n = 1 + Math.floor(Math.random() * 5); this.spawnDucks(g.n, 0); this.setTask('🦆 ?', false);
      sayQueue(t('lk.duckq'));
    }
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#e6f4ff'; k.textContent = String(labels[i]); });
  }

  pickDucks(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); say(String(g.n));
    this.birds.forEach((d, k) => setTimeout(() => this.tween(0.35, (q) => { d.position.y = Math.sin(Math.PI * q) * 0.3; }), k * 120));
    setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newDucks(); }, 1500);
  }

  // ---------- Steine hüpfen lassen: wie oft ist der Stein gehüpft? ----------
  throwStone() {
    const g = this.game;
    g.busy = true;
    this.rings.forEach(o => o.parent?.remove(o)); this.rings = [];
    this.btnEls.forEach(k => { k.style.opacity = '0.4'; k.textContent = '…'; });
    this.setTask('');
    const hops = this.big() ? 3 + Math.floor(Math.random() * 6) : 1 + Math.floor(Math.random() * 5);
    g.n = hops;
    const L = this.party.leader;
    const stone = sphere(0.12, '#8a8f98', 8, 6); stone.scale.y = 0.45; this.scene.add(stone); this.flying.push(stone);
    let x = L.position.x, z = L.position.z - 0.4, y = 1.2;
    stone.position.set(x, y, z);
    L.hop = 0.25; sfx.pop();
    // erster Flug zum Wasser, dann immer kürzere Hüpfer
    const legs = []; let len = 2.6;
    for (let i = 0; i <= hops; i++) { legs.push(len); len *= 0.82; }
    let i = 0;
    const next = () => {
      if (this.game !== g) return;
      const d = legs[i], fromY = i === 0 ? 1.2 : 0.02, from = new THREE.Vector3(x, fromY, z), to = new THREE.Vector3(x + rand(-0.3, 0.3), 0.02, z - d);
      const hgt = i === 0 ? 0.8 : 0.5 * (1 - i / (hops + 2));
      this.tween(0.25 + d * 0.06, (k) => { stone.position.lerpVectors(from, to, k); stone.position.y += Math.sin(Math.PI * k) * hgt; }, () => {
        x = to.x; z = to.z;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
        ring.rotation.x = Math.PI / 2; at(ring, x, 0.03, z); this.scene.add(ring); this.rings.push(ring);
        this.tween(1.6, (k) => { ring.scale.setScalar(1 + k * 3); ring.material.opacity = 0.9 * (1 - k); });
        if (i < hops) sfx.tap(); else { stone.visible = false; sfx.pop(); }
        i++;
        if (i <= hops) next(); else setTimeout(() => this.askHops(g), 500);
      });
    };
    next();
  }

  askHops(g) {
    if (this.game !== g) return;
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.opacity = ''; k.style.background = '#eef0f2'; k.textContent = String(labels[i]); });
    this.setTask('🪨 ?', false);
    sayQueue(t('lk.stoneq'));
    g.busy = false;
  }

  pickHops(i, btn) {
    const g = this.game;
    if (g.answer == null) return;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; g.answer = null; sfx.pop(); say(String(g.n));
    setTimeout(() => { if (this.game !== g) return; this.count(); if (this.game === g) this.throwStone(); }, 1200);
  }

  // Zählen ohne Stimme bei den Bewegungsspielen
  count() {
    const g = this.game;
    if (g && ['ship', 'sup', 'ball', 'castle', 'pier'].includes(g.type)) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  // Kamera folgt auch, wenn die Figur im Boot oder auf dem Schiff sitzt
  updateCamera(dt) {
    const L = this.party?.leader;
    if (!L || L.group.parent === this.party.group || !L.group.parent) return super.updateCamera(dt);
    // auf dem Schiff darf die Kamera weiter hinaus aufs Wasser
    const R = this.room;
    if (this.sailing) this.room = { x0: -40, x1: 40, z0: -40, z1: 20 };
    const keep = L.position.clone();
    const wp = new THREE.Vector3(); L.group.getWorldPosition(wp);
    L.position.copy(wp);
    super.updateCamera(dt);
    L.position.copy(keep);
    this.room = R;
  }

  updateExtra(dt, time) {
    if (this.waterTex) { this.waterTex.offset.x = (time * 0.006) % 1; this.waterTex.offset.y = (time * 0.004) % 1; }
    this.friend?.update(dt, time);
    this.seller?.update(dt, time);
    this.captain?.update(dt, time);
    for (const b of this.buoys || []) { if (!this.game || this.game.type !== 'row' || !this.game.busy) b.position.y = Math.sin(time * 1.6 + b.position.x) * 0.06; b.rotation.z = Math.sin(time * 1.2 + b.position.x) * 0.06; }
    for (const d of this.birds || []) {
      const u = d.userData, a = time * 0.35 + u.ph;
      d.position.x = u.cx + Math.cos(a) * u.r; d.position.z = DUCKS.z + Math.sin(a) * u.r * 0.6;
      d.rotation.y = -a - Math.PI / 2;
      if (!this.game?.busy) d.position.y = Math.sin(time * 2 + u.ph) * 0.03;
    }
    for (const sw of this.swans || []) { const u = sw.userData, a = time * 0.08 + u.ph; sw.position.set(u.c[0] + Math.cos(a) * 4, 0, u.c[1] + Math.sin(a) * 2); sw.rotation.y = -a - Math.PI / 2; }
    if (this.rowing) this.boat.userData.oars.forEach((o, i) => { o.rotation.y = Math.sin(time * 6) * 0.5 * (i ? 1 : -1); });
    // Schiff: Rauch aus dem Schornstein während der Fahrt
    const smoke = this.ship?.userData.smoke;
    if (smoke) smoke.forEach((p, i) => {
      p.visible = !!this.sailing;
      if (!p.visible) return;
      const k = ((time * 0.6 + i / 3) % 1);
      p.position.set(-0.1 - k * 1.4, 2.9 + k * 1.6, 0); p.scale.setScalar(0.6 + k * 1.4);
      p.material.opacity = 1 - k; p.material.transparent = true;
    });
    if (!this.game) this.ship.position.y = Math.sin(time * 1.1) * 0.05;
  }
}
