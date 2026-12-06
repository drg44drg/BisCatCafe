// Der Bauernhof: man kommt mit dem Bus (oder Bus und Zug) hin.
// Hühner (Eier und Küken zählen), Kuh melken, Äpfel pflücken (Farben), Gemüse ernten (Wörter lesen),
// Pony bürsten und reiten, Schaf scheren, Kartoffeln graben (Zahl lesen, mitzählen),
// Heu mit dem Traktor holen, Honig beim Imker (Bienen zählen). Bewegungsspiele ohne Stimme.
// Ein Stern pro Station und Besuch; die Ernte kommt in den Vorrat.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { makeCow } from './fahrt.js';
import { leaveOutside } from './linien.js';
import { openFarmShop } from './hofladen.js';
import { planDone } from './tagesplan.js';
import { tbox, groundPlane } from './texturen.js';
import { Antippen } from './antippen.js';

const ease = (k) => k * k * (3 - 2 * k);
export const FARM = { x0: -14, x1: 14, z0: -8, z1: 8 };
const HENS = { x: -9.5, z: -3.6 };
const COW = { x: -3.6, z: -4.2 };
const TREE = { x: 3.0, z: -4.6 };
const FIELD = { x: 9.6, z: -4.0 };
const PONY = { x: -5.5, z: 3.2, r: 2.2 };
const SHEEP = { x: 3.4, z: 3.4 };
const SPUD = { x: -0.6, z: 3.6 };
const TRAC = { x: 10.4, z: 3.6 };
const HIVE = { x: 12.6, z: -0.5 };
const SHOP = { x: -10.0, z: 0.4 };   // Hofladen links, nah an der Bushaltestelle
const APPLES = [{ id: 'red', c: '#e8463c' }, { id: 'green', c: '#8fd06a' }, { id: 'yellow', c: '#ffd23f' }];
const VEG = [{ id: 'carrot', icon: '🥕' }, { id: 'potato', icon: '🥔' }, { id: 'onion', icon: '🧅' }, { id: 'salad', icon: '🥬' }];

function sheepModel() {
  const g = new THREE.Group();
  const wool = [];
  g.add(at(rbox(1.0, 0.55, 0.55, '#ffd6dc', 0.25), 0, 0.75, 0));
  for (let i = 0; i < 8; i++) { const w = sphere(0.3, '#ffffff', 10, 8); at(w, -0.4 + (i % 4) * 0.27, 0.85 + Math.floor(i / 4) * 0.22, (i % 2 ? 0.15 : -0.15)); g.add(w); wool.push(w); }
  g.add(at(rbox(0.32, 0.32, 0.3, '#3b3b42', 0.12), 0.62, 0.95, 0));
  for (const z of [-0.18, 0.18]) g.add(at(rbox(0.08, 0.18, 0.05, '#3b3b42', 0.03), 0.6, 1.08, z * 1.2));
  for (const [x, z] of [[-0.3, -0.18], [-0.3, 0.18], [0.3, -0.18], [0.3, 0.18]]) g.add(at(cyl(0.06, 0.06, 0.5, '#3b3b42', 6), x, 0.25, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, wool };
}

function ponyModel() {
  const g = new THREE.Group();
  const col = '#b07a4a';
  g.add(at(rbox(1.5, 0.7, 0.6, col, 0.25), 0, 1.0, 0));
  const neck = rbox(0.35, 0.8, 0.35, col, 0.12); neck.rotation.z = -0.5; at(neck, 0.75, 1.45, 0); g.add(neck);
  g.add(at(rbox(0.6, 0.35, 0.35, col, 0.12), 1.05, 1.8, 0));
  g.add(at(rbox(0.12, 0.7, 0.4, '#5a3a2a', 0.05), 0.6, 1.6, 0));
  g.add(at(rbox(0.15, 0.6, 0.15, '#5a3a2a', 0.05), -0.8, 0.9, 0));
  for (const [x, z] of [[-0.5, -0.2], [-0.5, 0.2], [0.5, -0.2], [0.5, 0.2]]) g.add(at(cyl(0.08, 0.08, 0.7, col, 6), x, 0.35, z));
  g.add(at(rbox(0.6, 0.08, 0.66, '#e8463c', 0.03), 0, 1.38, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function henModel() {
  const g = new THREE.Group();
  g.add(at(sphere(0.25, '#ffffff', 10, 8), 0, 0.3, 0));
  g.add(at(sphere(0.14, '#ffffff', 8, 6), 0.2, 0.52, 0));
  g.add(at(rbox(0.06, 0.1, 0.04, '#e8463c', 0.01), 0.22, 0.68, 0));
  g.add(at(rbox(0.1, 0.05, 0.06, '#ffb21e', 0.01), 0.34, 0.5, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Bauernhof extends SportHall {
  constructor(app) {
    super(app, { accent: '#c94a3a', street: 'farm', room: FARM, doorZ: 5.4 });
    this.prefix = 'fm.';
    this.helloKey = 'fm.hello';
    this.planId = 'farm';
    const nums = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      hens: { spot: [HENS.x + 2.2, HENS.z + 1.6], watch: [HENS.x + 3.2, HENS.z + 2.4], buttons: nums },
      cow: { spot: [COW.x + 0.4, COW.z + 1.6], watch: [COW.x + 1.6, COW.z + 2.4], buttons: () => [{ id: 'milk', html: '🥛 ', key: 'fm.milkbtn' }] },
      apples: { spot: [TREE.x, TREE.z + 2.2], watch: [TREE.x + 1.2, TREE.z + 2.8], buttons: nums },
      field: { spot: [FIELD.x - 0.4, FIELD.z + 2.2], watch: [FIELD.x + 1, FIELD.z + 2.8], buttons: nums },
      pony: { spot: [PONY.x + 2.8, PONY.z + 0.6], watch: [PONY.x + 3.6, PONY.z + 1.6], buttons: () => [{ id: 'brush', html: '🪮 ', key: 'fm.brush' }, { id: 'ride', html: '🐴 ', key: 'fm.ridebtn' }] },
      sheep: { spot: [SHEEP.x + 1.6, SHEEP.z + 0.8], watch: [SHEEP.x + 2.6, SHEEP.z + 1.6], buttons: () => [{ id: 'shear', html: '✂️ ', key: 'fm.shearbtn' }] },
      spuds: { spot: [SPUD.x + 0.2, SPUD.z + 1.9], watch: [SPUD.x + 1.2, SPUD.z + 2.6], buttons: () => [{ id: 'dig', html: '🪏 ', key: 'fm.digbtn' }] },
      hay: { spot: [TRAC.x - 2.4, TRAC.z + 1.4], watch: [TRAC.x - 3.2, TRAC.z + 2.4], buttons: () => [{ id: 'load', html: '🌾 ', key: 'fm.loadbtn' }, { id: 'drive', html: '🚜 ', key: 'fm.drivebtn' }] },
      bees: { spot: [HIVE.x - 2.0, HIVE.z + 0.4], watch: [HIVE.x - 2.6, HIVE.z + 1.4], buttons: nums },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  goal(type) { return (type === 'hens' || type === 'spuds' || type === 'bees') ? 2 : (type === 'apples' || type === 'field') ? 3 : 1; }

  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#bfe6ff');
    // Wiese als eine große Fläche mit gemaltem Gras (schont das iPad)
    const ground = groundPlane(R.x1 - R.x0, R.z1 - R.z0, 'grass', '#9fd38a', 4);
    ground.userData.floor = true; s.add(ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#a8d890' }));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.05; s.add(far);
    // Holzzaun ringsum, Lücke links vorne für die Bushaltestelle
    const fence = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.5);
      for (let i = 0; i <= n; i++) s.add(at(rbox(0.15, 1.0, 0.15, '#c98b4a', 0.03), x0 + (x1 - x0) * i / n, 0.5, z0 + (z1 - z0) * i / n));
      for (const y of [0.4, 0.8]) { const r = rbox(len, 0.1, 0.06, '#c98b4a', 0.02); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); at(r, (x0 + x1) / 2, y, (z0 + z1) / 2); s.add(r); }
    };
    fence(R.x0, R.z1, R.x1, R.z1 - 0.01); fence(R.x1, R.z0, R.x1, R.z1); fence(R.x0, R.z0, R.x0, this.doorZ - 1.2);
    // Bushaltestelle als Ausgang (statt Tür)
    this.doorPivot = new THREE.Group(); s.add(this.doorPivot);
    const pole = cyl(0.07, 0.07, 2.6, '#8a8f98', 6); at(pole, R.x0 + 0.6, 1.3, this.doorZ + 1.2); pole.userData.exit = true; s.add(pole);
    const hs = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ map: signTexture('H', { bg: '#ffd23f', fg: '#2f8f4a', w: 128, h: 128 }) }));
    at(hs, R.x0 + 0.6, 2.7, this.doorZ + 1.26); hs.userData.exit = true; s.add(hs);
    const path = tbox(2.4, 0.05, 2.0, 'gravel', '#e6ddd0', 1.5, 0.03, 'xz'); at(path, R.x0 + 1.2, 0.03, this.doorZ); path.userData.exit = true; s.add(path);
    // Hofgebäude hinten: Wohnhaus, rote Scheune, Stall
    // Wände mit Putz oder Holzbrettern, Ziegeldach, Fenster mit Rahmen, Läden und Blumen
    const house = (hx, w, col, roof, kind) => {
      s.add(at(tbox(w, 4.0, 3.0, kind, col, kind === 'wood' ? 1.2 : 4, 0.1), hx, 2.0, R.z0 - 1.6));
      const r = tbox(w + 0.6, 0.5, 3.8, 'tiles', roof, 1.6, 0.1); at(r, hx, 4.2, R.z0 - 1.6); s.add(r);
      for (const dx of [-w / 4, w / 4]) {
        s.add(at(rbox(1.25, 1.25, 0.12, '#ffffff', 0.04), hx + dx, 2.6, R.z0 - 0.08));
        s.add(at(tbox(1.0, 1.0, 0.1, 'glass', '#9fd3f0', 1, 0.04), hx + dx, 2.6, R.z0 - 0.02));
        for (const sd of [-1, 1]) s.add(at(tbox(0.45, 1.25, 0.08, 'wood', kind === 'wood' ? '#f4ead2' : '#7ec8a0', 0.5, 0.03), hx + dx + sd * 0.85, 2.6, R.z0 - 0.04));
        s.add(at(tbox(1.2, 0.25, 0.35, 'wood', '#a0603a', 1, 0.03), hx + dx, 1.9, R.z0 + 0.1));
        for (let k = 0; k < 4; k++) s.add(at(sphere(0.1, ['#ff5d8f', '#ffd23f', '#ffffff', '#e8463c'][k], 6, 4), hx + dx - 0.42 + k * 0.28, 2.1, R.z0 + 0.12));
      }
    };
    house(-9, 6, '#f4ead2', '#b8503c', 'plaster'); house(0, 7, '#c94a3a', '#6b4a3a', 'wood'); house(9, 6, '#e6d2b0', '#6b4a3a', 'wood');
    s.add(at(rbox(2.0, 2.6, 0.12, '#ffffff', 0.04), 0, 1.3, R.z0 - 0.05));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshStandardMaterial({ map: signTexture(t('fm.name'), { bg: '#ffffff', fg: '#c94a3a', icon: '🚜' }), transparent: true }));
    at(sign, 0, 4.9, R.z0 - 0.02); s.add(sign);
    // Büsche am Zaun: antippen, ein Vogel fliegt heraus; Schmetterlinge (js/antippen.js)
    this.pokes = new Antippen(s);
    for (const [bx, bz] of [[-13, -6.6], [13, -6.8], [13, 6.6], [7, 6.9], [-3.4, 6.9]]) { this.pokes.addBush(bx, bz, { scale: 0.9, pot: false }); this.grid?.blockCircle(bx, bz, 0.6); }
    // Traktor und Heuballen, Bienenstöcke (Deko)
    const tr = new THREE.Group(); this.tractor = tr; at(tr, TRAC.x, 0, TRAC.z); tr.rotation.y = -0.4; s.add(tr);
    tr.add(at(rbox(2.0, 0.9, 1.1, '#45b860', 0.15), 0, 1.0, 0)); tr.add(at(rbox(0.9, 1.0, 1.0, '#45b860', 0.12), -0.4, 1.9, 0));
    tr.add(at(rbox(0.8, 0.7, 0.05, '#9fd3f0', 0.03), -0.4, 1.95, 0.52));
    for (const [wx, r] of [[-0.6, 0.65], [0.8, 0.4]]) for (const z of [-0.6, 0.6]) { const w = cyl(r, r, 0.3, '#2b2b33', 14); w.rotation.x = Math.PI / 2; at(w, wx, r, z); tr.add(w); }
    this.grid.blockCircle(10.4, 3.6, 1.6); this.grid.blockCircle(8.3, 2.7, 1.1);
    this.bales = [];
    for (const [hx, hz] of [[12.4, 6.4], [11.2, 6.6], [12.6, 5.2]]) { const b = cyl(0.55, 0.55, 0.9, '#e8c860', 14); b.rotation.z = Math.PI / 2; at(b, hx, 0.55, hz); b.userData.home = b.position.clone(); s.add(b); this.bales.push(b); }
    this.hives = [];
    for (let i = 0; i < 3; i++) { const hv = new THREE.Group(); at(hv, 12.6, 0, -1.6 + i * 1.1); s.add(hv); this.hives.push(hv); hv.add(at(rbox(0.7, 0.8, 0.7, '#ffd23f', 0.05), 0, 0.55, 0)); hv.add(at(rbox(0.8, 0.1, 0.8, '#ffffff', 0.02), 0, 1.0, 0)); hv.add(at(rbox(0.7, 0.1, 0.7, '#ffffff', 0.02), 0, 0.15, 0)); }
    this.grid.blockRect(12.1, -2.1, 13.1, 1.1, 0);
    // Bäume am Rand
    for (const [tx, tz] of [[-12.8, -1], [-12.6, 2.4], [13.2, -5.6]]) { s.add(at(cyl(0.25, 0.3, 2.0, '#8a5a3a', 10), tx, 1.0, tz)); for (let i = 0; i < 3; i++) s.add(at(sphere(0.9, '#45b860', 12, 8), tx + rand(-0.3, 0.3), 2.4 + i * 0.35, tz)); this.grid.blockCircle(tx, tz, 0.6); }
  }

  build() {
    const s = this.scene;
    // ----- Hühner mit Nest -----
    const coop = new THREE.Group(); at(coop, HENS.x - 1.2, 0, HENS.z - 1.2); s.add(coop);
    coop.add(at(rbox(1.6, 1.2, 1.2, '#e8c890', 0.08), 0, 0.8, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.7, 4), new THREE.MeshStandardMaterial({ color: '#c94a3a' })); roof.rotation.y = Math.PI / 4; at(roof, 0, 1.75, 0); coop.add(roof);
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.4, 0.4]) coop.add(at(cyl(0.05, 0.05, 0.4, '#8a5a3a', 5), dx, 0.2, dz));
    this.nests = [];
    for (const dx of [0.6, 1.8]) {
      const nest = new THREE.Group(); at(nest, HENS.x + dx, 0, HENS.z); s.add(nest);
      nest.add(at(cyl(0.45, 0.35, 0.25, '#d9b25a', 14), 0, 0.12, 0));
      nest.eggs = []; this.nests.push(nest);
    }
    this.hens = [];
    for (let i = 0; i < 4; i++) { const hn = henModel(); at(hn, HENS.x + rand(-1, 2), 0, HENS.z + rand(0.4, 1.4)); hn.userData.t = rand(0, 5); s.add(hn); this.hens.push(hn); }
    [coop, ...this.nests, ...this.hens].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'hens'; }));
    this.grid.blockRect(HENS.x - 2.2, HENS.z - 2.2, HENS.x + 2.4, HENS.z + 0.5, 0.1);
    // ----- Kuh mit Eimer -----
    this.cow = makeCow(); this.cow.rotation.y = Math.PI; at(this.cow, COW.x, 0, COW.z); s.add(this.cow);
    this.bucket = new THREE.Group(); at(this.bucket, COW.x + 0.1, 0, COW.z + 0.7); s.add(this.bucket);
    this.bucket.add(at(cyl(0.26, 0.2, 0.42, '#b8c2cc', 14), 0, 0.21, 0));
    this.milk = cyl(0.23, 0.23, 0.02, '#ffffff', 14); at(this.milk, 0, 0.03, 0); this.bucket.add(this.milk);
    [this.cow, this.bucket].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'cow'; }));
    this.grid.blockRect(COW.x - 1.4, COW.z - 0.6, COW.x + 1.4, COW.z + 1.0, 0.1);
    // ----- Apfelbaum -----
    const tree = new THREE.Group(); at(tree, TREE.x, 0, TREE.z); s.add(tree);
    tree.add(at(cyl(0.3, 0.4, 2.2, '#8a5a3a', 10), 0, 1.1, 0));
    for (let i = 0; i < 5; i++) tree.add(at(sphere(1.1, '#45b860', 14, 10), Math.cos(i * 1.3) * 0.9, 2.8 + (i % 2) * 0.5, Math.sin(i * 1.3) * 0.5));
    this.apples = [];
    for (let i = 0; i < 12; i++) { const a = APPLES[i % 3]; const m = sphere(0.17, a.c, 10, 8); at(m, Math.cos(i * 0.9) * 1.4, 2.2 + (i % 4) * 0.35, 0.6 + Math.sin(i * 0.9) * 0.4); m.userData.color = a.id; m.userData.home = m.position.clone(); tree.add(m); this.apples.push(m); }
    this.appleBasket = new THREE.Group(); at(this.appleBasket, TREE.x + 1.4, 0, TREE.z + 1.4); s.add(this.appleBasket);
    this.appleBasket.add(at(cyl(0.4, 0.3, 0.4, '#c98b4a', 14), 0, 0.2, 0));
    [tree, this.appleBasket].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'apples'; }));
    this.grid.blockCircle(TREE.x, TREE.z, 0.8); this.grid.blockCircle(TREE.x + 1.4, TREE.z + 1.4, 0.5);
    // ----- Gemüsefeld -----
    this.field = new THREE.Group(); at(this.field, FIELD.x, 0, FIELD.z); s.add(this.field);
    for (let r = 0; r < 3; r++) this.field.add(at(rbox(4.0, 0.2, 0.7, '#8a5a3a', 0.08), 0, 0.1, -1.0 + r * 1.0));
    this.plants = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const p = new THREE.Group(); at(p, -1.6 + i * 0.8, 0.2, -1.0 + r * 1.0); for (let k = 0; k < 3; k++) { const l = rbox(0.06, 0.35, 0.12, '#45b860', 0.02); l.rotation.z = (k - 1) * 0.4; at(l, (k - 1) * 0.06, 0.18, 0); p.add(l); } this.field.add(p); this.plants.push(p); }
    this.field.traverse(m => { if (m.isMesh) m.userData.station = 'field'; });
    this.grid.blockRect(FIELD.x - 2.2, FIELD.z - 1.5, FIELD.x + 2.2, FIELD.z + 1.5, 0.1);
    this.vegOut = [];
    // ----- Pony auf der Koppel -----
    const pen = new THREE.Group(); at(pen, PONY.x, 0, PONY.z); s.add(pen);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; if (Math.abs(a - 0.2) < 0.3) continue; pen.add(at(rbox(0.12, 0.8, 0.12, '#ffffff', 0.02), Math.cos(a) * (PONY.r + 0.6), 0.4, Math.sin(a) * (PONY.r + 0.6))); }
    this.pony = ponyModel(); at(this.pony, PONY.x, 0, PONY.z); s.add(this.pony);
    [pen, this.pony].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'pony'; }));
    this.grid.blockCircle(PONY.x, PONY.z, PONY.r + 0.8);
    // ----- Schaf -----
    const sh = sheepModel(); this.sheep = sh.g; this.wool = sh.wool; at(this.sheep, SHEEP.x, 0, SHEEP.z); this.sheep.rotation.y = -0.4; s.add(this.sheep);
    this.woolBasket = new THREE.Group(); at(this.woolBasket, SHEEP.x + 0.4, 0, SHEEP.z + 1.3); s.add(this.woolBasket);
    this.woolBasket.add(at(cyl(0.4, 0.3, 0.4, '#c98b4a', 14), 0, 0.2, 0));
    [this.sheep, this.woolBasket].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'sheep'; }));
    this.grid.blockCircle(SHEEP.x, SHEEP.z, 0.9);
    // ----- Kartoffelacker -----
    this.spudBed = new THREE.Group(); at(this.spudBed, SPUD.x, 0, SPUD.z); s.add(this.spudBed);
    for (let r = 0; r < 2; r++) this.spudBed.add(at(rbox(2.4, 0.22, 0.7, '#7a4e32', 0.08), 0, 0.11, -0.45 + r * 0.9));
    for (let i = 0; i < 6; i++) { const l = sphere(0.18, '#5aa64a', 8, 6); l.scale.y = 0.6; at(l, -0.9 + (i % 3) * 0.9, 0.3, -0.45 + Math.floor(i / 3) * 0.9); this.spudBed.add(l); }
    this.spudBasket = new THREE.Group(); at(this.spudBasket, SPUD.x + 1.5, 0, SPUD.z + 0.9); s.add(this.spudBasket);
    this.spudBasket.add(at(cyl(0.38, 0.28, 0.38, '#c98b4a', 14), 0, 0.19, 0));
    [this.spudBed, this.spudBasket].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'spuds'; }));
    this.grid.blockRect(SPUD.x - 1.3, SPUD.z - 0.9, SPUD.x + 1.3, SPUD.z + 0.9, 0.1); this.grid.blockCircle(SPUD.x + 1.5, SPUD.z + 0.9, 0.4);
    this.spudsOut = [];
    // ----- Traktor mit Anhänger fürs Heu -----
    this.trailer = new THREE.Group(); at(this.trailer, -2.3, 0, 0); this.tractor.add(this.trailer);
    this.trailer.add(at(rbox(1.8, 0.2, 1.3, '#c98b4a', 0.04), 0, 0.75, 0));
    for (const z of [-0.55, 0.55]) { const w = cyl(0.35, 0.35, 0.2, '#2b2b33', 12); w.rotation.x = Math.PI / 2; at(w, 0, 0.35, z); this.trailer.add(w); }
    this.trailer.add(at(rbox(0.6, 0.08, 0.08, '#555', 0.02), 1.1, 0.6, 0));
    [this.tractor, ...this.bales].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'hay'; }));
    this.loaded = [];
    // ----- Bienen am Bienenstock -----
    this.hives.forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'bees'; }));
    this.beeObjs = [];
    this.jars = new THREE.Group(); at(this.jars, HIVE.x - 1.2, 0, HIVE.z + 1.6); s.add(this.jars);
    this.jars.add(at(rbox(1.4, 0.6, 0.5, '#c98b4a', 0.05), 0, 0.3, 0));
    this.flying = [];
    // ----- Hofladen: kleine Holzhütte mit Markise und Kisten -----
    const hs = new THREE.Group(); at(hs, SHOP.x, 0, SHOP.z); s.add(hs);
    hs.add(at(rbox(2.6, 1.0, 1.0, '#c98b4a', 0.05), 0, 0.5, 0));
    hs.add(at(rbox(2.8, 0.1, 1.1, '#e6c89a', 0.03), 0, 1.05, 0));
    for (const dx of [-1.25, 1.25]) hs.add(at(cyl(0.06, 0.06, 2.6, '#8a5a3a', 6), dx, 1.3, -0.45));
    const hroof = rbox(3.0, 0.12, 1.6, "#c94a3a", 0.04); hroof.rotation.x = 0.25; at(hroof, 0, 2.6, -0.1); hs.add(hroof);
    ['#ffffff', '#e8463c', '#ff8f3c', '#c98b4a', '#45b860'].forEach((c, i) => hs.add(at(sphere(0.14, c, 8, 6), -1.0 + i * 0.5, 1.2, 0.1)));
    const hsign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), new THREE.MeshStandardMaterial({ map: signTexture(t("hof.title"), { bg: '#fffdf4', fg: '#c94a3a', icon: '🧺' }), transparent: true }));
    at(hsign, 0, 2.95, 0.2); hs.add(hsign);
    hs.traverse(o => { if (o.isMesh) { o.userData.farmshop = true; o.castShadow = true; } });
    this.grid.blockRect(SHOP.x - 1.5, SHOP.z - 0.7, SHOP.x + 1.5, SHOP.z + 0.7, 0.1);
  }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object;
    for (; o; o = o.parent) if (o.userData.farmshop) { if (this.game) this.endGame(); return this.goShop(); }
    super.onTap(hit);
  }

  goShop() {
    sfx.tap();
    this.walk(SHOP.x, SHOP.z + 1.6, () => { this.party.leader.faceTowards(SHOP.x, SHOP.z); openFarmShop(this.app, () => planDone(this.app, 'farm')); });
  }

  bee() {
    const b = new THREE.Group();
    b.add(at(sphere(0.09, '#ffd23f', 8, 6), 0, 0, 0)); b.children[0].scale.x = 1.4;
    b.add(at(rbox(0.04, 0.17, 0.17, '#2b2b33', 0.02), 0.02, 0, 0));
    for (const z of [-0.08, 0.08]) { const w = sphere(0.07, '#ffffff', 6, 5); w.scale.set(1, 0.3, 1.4); at(w, 0, 0.09, z); b.add(w); }
    b.scale.setScalar(1.9);
    return b;
  }

  onEnter() {
    if (this.farmer) this.scene.remove(this.farmer.group);
    this.farmer = staffPerson(this.app); this.farmer.position.set(-1.2, 0, -5.6); this.scene.add(this.farmer.group);
    setTimeout(() => this.farmer?.wave(), 700);
    this.addLabels([
      ['🐔', 'fm.hens', HENS.x + 1.0, 2.4, HENS.z, 'hens'],
      ['🐄', 'fm.cow', COW.x, 2.6, COW.z, 'cow'],
      ['🍎', 'fm.apples', TREE.x, 4.6, TREE.z, 'apples'],
      ['🥕', 'fm.field', FIELD.x, 1.8, FIELD.z, 'field'],
      ['🐴', 'fm.pony', PONY.x, 2.8, PONY.z, 'pony'],
      ['🐑', 'fm.sheep', SHEEP.x, 2.2, SHEEP.z, 'sheep'],
      ['🥔', 'fm.spuds', SPUD.x, 1.6, SPUD.z, 'spuds'],
      ['🚜', 'fm.hay', TRAC.x, 3.2, TRAC.z, 'hay'],
      ['🍯', 'fm.bees', HIVE.x, 2.2, HIVE.z, 'bees'],
    ]);
    const a = new THREE.Object3D(); a.position.set(SHOP.x, 3.5, SHOP.z); this.scene.add(a);
    const el = this.app.ui.signLabel('🧺', 'hof.title', () => { if (this.game) this.endGame(); this.goShop(); });
    this.stationLabels.push(el); this.labels.push(this.app.labels.add(el, a));
  }

  // Ausgang = Bushaltestelle: mit dem Bus zurück in die Stadt
  goExit() {
    if (this.game) this.endGame();
    sfx.tap();
    this.walk(this.doorSpot.x, this.doorSpot.z, () => leaveOutside(this.app, 'farm'));
  }

  harvest(id, n = 1) {
    const p = this.app.profile;
    p.pantry = p.pantry || {};
    p.pantry[id] = Math.min(9, (p.pantry[id] || 0) + n);
    this.app.saveProfile();
  }

  begin(type) {
    const L = this.party.leader;
    const st = { hens: HENS, cow: COW, apples: TREE, field: FIELD, pony: PONY, sheep: SHEEP, spuds: SPUD, hay: TRAC, bees: HIVE }[type];
    L.faceTowards(st.x, st.z);
    if (type === 'hens') this.newEggs();
    else if (type === 'cow') { this.squirts = 0; this.milk.scale.y = 1; this.milk.position.y = 0.03; this.setTask(''); }
    else if (type === 'apples') this.newApple();
    else if (type === 'field') this.newVeg();
    else if (type === 'pony') { this.brushes = 0; this.btnEls[1].style.opacity = '0.4'; this.setTask(''); }
    else if (type === 'sheep') { this.wool.forEach(w => { w.visible = true; }); this.shorn = 0; this.setTask(''); }
    else if (type === 'spuds') this.newSpuds();
    else if (type === 'hay') { this.btnEls[1].style.opacity = '0.4'; this.setTask(''); }
    else if (type === 'bees') this.newBees();
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.nests.forEach(n => { n.eggs.forEach(e => n.remove(e)); n.eggs = []; });
    this.chicks?.forEach(c => c.parent?.remove(c)); this.chicks = [];
    this.apples.forEach(a => { a.visible = true; a.position.copy(a.userData.home); });
    this.vegOut.forEach(v => this.field.remove(v)); this.vegOut = [];
    this.wool.forEach(w => { w.visible = true; });
    this.spudsOut.forEach(o => o.parent?.remove(o)); this.spudsOut = [];
    this.beeObjs.forEach(o => o.parent?.remove(o)); this.beeObjs = [];
    this.loaded.forEach(b => { this.trailer.remove(b); }); this.loaded = [];
    this.bales.forEach(b => { b.visible = true; b.position.copy(b.userData.home); });
    this.tractor.position.set(TRAC.x, 0, TRAC.z); this.tractor.rotation.y = -0.4;
    if (this.riding) {
      const L = this.party.leader; this.riding = false;
      this.pony.position.set(PONY.x, 0, PONY.z); this.pony.rotation.y = 0;
      L.setPose('stand'); L.sitHeight = undefined;
    }
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'hens') return this.pickEggs(id, btn);
    if (g.type === 'cow') return this.squirt();
    if (g.type === 'apples') return this.pickApple(id, btn);
    if (g.type === 'field') return this.pickVeg(id, btn);
    if (g.type === 'pony') return id === 'brush' ? this.brush() : this.rideOn(btn);
    if (g.type === 'sheep') return this.shear();
    if (g.type === 'spuds') return this.dig();
    if (g.type === 'hay') return id === 'load' ? this.loadHay() : this.driveHay(btn);
    if (g.type === 'bees') return this.pickBees(id, btn);
  }

  tapStation() {
    const g = this.game;
    if (g?.type === 'cow') this.squirt();
    else if (g?.type === 'sheep') this.shear();
    else if (g?.type === 'pony') this.brush();
    else if (g?.type === 'spuds') this.dig();
    else if (g?.type === 'hay') this.loadHay();
  }

  fly(obj, to, dur, done) {
    const wp = new THREE.Vector3(); obj.getWorldPosition(wp);
    obj.parent?.remove(obj); this.scene.add(obj); obj.position.copy(wp); this.flying.push(obj);
    const from = wp.clone();
    this.tween(dur, (k) => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(Math.PI * k) * 1.0; }, done);
  }

  // ---------- Hühner: Eier im Nest zählen ----------
  newEggs() {
    const g = this.game;
    this.nests.forEach(n => { n.eggs.forEach(e => n.remove(e)); n.eggs = []; });
    this.chicks?.forEach(c => c.parent?.remove(c)); this.chicks = [];
    g.round = (g.round || 0) + 1;
    if (g.round % 2 === 0) return this.newChicks();
    const add = (nest, k) => { for (let i = 0; i < k; i++) { const e = sphere(0.1, '#fff6e6', 8, 6); e.scale.y = 1.3; at(e, Math.cos(i * 1.25) * 0.22, 0.3, Math.sin(i * 1.25) * 0.22); nest.add(e); nest.eggs.push(e); } };
    if (this.big()) { const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 4); add(this.nests[0], a); add(this.nests[1], b); g.n = a + b; this.setTask(`🥚 ${a} + ${b} = ?`, false); }
    else { g.n = 1 + Math.floor(Math.random() * 5); add(this.nests[0], g.n); this.setTask('🥚 ?', false); }
    sfx.cluck();
    sayQueue(t('fm.eggq'));
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#fff6e6'; k.textContent = String(labels[i]); });
  }

  // jede zweite Runde: Küken zählen, die hinter der Henne herlaufen
  newChicks() {
    const g = this.game;
    const mk = (n, ox) => { for (let i = 0; i < n; i++) {
      const c = new THREE.Group();
      c.add(at(sphere(0.13, '#ffe066', 8, 6), 0, 0.14, 0)); c.add(at(sphere(0.09, '#ffe066', 8, 6), 0.1, 0.28, 0));
      c.add(at(rbox(0.06, 0.03, 0.04, '#ff8f3c', 0.01), 0.2, 0.27, 0));
      c.scale.setScalar(1.7); c.userData.k = i; c.userData.ox = ox; this.scene.add(c); this.chicks.push(c); } };
    if (this.big()) { const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 4); mk(a, 0); mk(b, 1.6); g.n = a + b; this.setTask(`🐤 ${a} + ${b} = ?`, false); }
    else { g.n = 1 + Math.floor(Math.random() * 5); mk(g.n, 0); this.setTask('🐤 ?', false); }
    g.chicks = true;
    sfx.cluck();
    sayQueue(t('fm.chickq'));
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#fff3c4'; k.textContent = String(labels[i]); });
  }

  pickEggs(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    if (g.chicks) {
      g.chicks = false; say(String(g.n));
      this.chicks.forEach((c, k) => { const y0 = c.position.y; setTimeout(() => this.tween(0.35, (q) => { c.position.y = y0 + Math.sin(Math.PI * q) * 0.4; }), k * 120); });
      setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newEggs(); }, 1600);
      return;
    }
    const eggs = this.nests.flatMap(n => n.eggs);
    const L = this.party.leader;
    let k = 0;
    const next = () => {
      if (this.game !== g) return;
      if (k >= eggs.length) { this.nests.forEach(n => { n.eggs = []; }); this.harvest('egg', g.n); this.count(); setTimeout(() => { g.busy = false; if (this.game === g) this.newEggs(); }, 1200); return; }
      const e = eggs[k++];
      this.fly(e, new THREE.Vector3(L.position.x + 0.3, 0.9, L.position.z + 0.2), 0.45, () => { e.visible = false; say(String(k)); setTimeout(next, 350); });
    };
    next();
  }

  // ---------- Kuh melken: immer wieder tippen, bis der Eimer voll ist (ohne Stimme) ----------
  squirt() {
    const g = this.game;
    if (g.busy) return;
    sfx.pop();
    const drop = sphere(0.06, '#ffffff', 6, 5); at(drop, COW.x + 0.1, 0.75, COW.z + 0.2); this.scene.add(drop); this.flying.push(drop);
    const from = drop.position.clone(), to = new THREE.Vector3(COW.x + 0.1, 0.3, COW.z + 0.7);
    this.tween(0.3, (k) => drop.position.lerpVectors(from, to, k), () => { drop.visible = false; });
    this.squirts++;
    const f = Math.min(1, this.squirts / 8);
    this.milk.position.y = 0.03 + f * 0.36;
    if (this.squirts >= 8) {
      g.busy = true; sfx.moo();
      this.harvest('milk');
      this.count();
      setTimeout(() => { if (this.game !== g) return; g.busy = false; this.squirts = 0; this.milk.position.y = 0.03; }, 1800);
    }
  }

  // ---------- Äpfel pflücken (Farbe) ----------
  newApple() {
    const g = this.game;
    if (this.apples.filter(a => a.visible).length < 4) this.apples.forEach(a => { a.visible = true; a.position.copy(a.userData.home); });
    const cols = [...APPLES].sort(() => Math.random() - 0.5);
    g.cols = cols.map(c => c.id); g.answer = Math.floor(Math.random() * 3);
    this.setTask(raw('fm.appleq').replace('{c}', raw('fm.c.' + g.cols[g.answer])));
    this.btnEls.forEach((k, i) => { k.style.background = cols[i].c; k.textContent = '🍎'; });
  }

  pickApple(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const a = this.apples.find(m => m.visible && m.userData.color === g.cols[i]);
    const done = () => { this.harvest('apple'); g.busy = false; if (this.game === g) { this.count(); if (this.game === g) this.newApple(); } };
    if (!a) return done();
    const clone = a.clone(); a.parent.add(clone); a.visible = false;
    this.fly(clone, new THREE.Vector3(TREE.x + 1.4, 0.45, TREE.z + 1.4), 0.6, done);
  }

  // ---------- Gemüse ernten: Wort lesen, richtiges Bild antippen ----------
  newVeg() {
    const g = this.game;
    const opts = [...VEG].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = opts; g.answer = Math.floor(Math.random() * 3);
    const want = opts[g.answer];
    // klein: Bild und Wort, groß: nur das Wort lesen
    this.setTask((this.big() ? '' : want.icon + ' ') + raw('fm.v.' + want.id), false);
    sayQueue(raw('fm.vegq').replace('{v}', raw('fm.v.' + want.id)).replace(/\|/g, ''));
    this.btnEls.forEach((k, i) => { k.style.background = '#f3e2c4'; k.textContent = opts[i].icon; });
  }

  pickVeg(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const plant = pick(this.plants);
    const v = new THREE.Group(); v.add(at(sphere(0.2, { carrot: '#ff8f3c', potato: '#c9a070', onion: '#e8c0a0', salad: '#8fd06a' }[g.opts[i].id], 10, 8), 0, 0, 0));
    v.position.copy(plant.position); this.field.add(v); this.vegOut.push(v);
    const from = v.position.clone();
    this.tween(0.6, (k) => { v.position.y = from.y + Math.sin(Math.PI * k) * 1.2 + k * 0.1; }, () => {
      this.harvest({ carrot: 'carrot', potato: 'potato', onion: 'onion', salad: 'salad' }[g.opts[i].id]);
      g.busy = false; if (this.game === g) { this.count(); if (this.game === g) this.newVeg(); }
    });
  }

  // ---------- Pony: bürsten, dann eine Runde reiten (ohne Stimme) ----------
  brush() {
    const g = this.game;
    if (g.busy || this.riding) return;
    sfx.pop();
    this.brushes++;
    const sp = sphere(0.08, '#fff7cf', 6, 5); at(sp, PONY.x + rand(-0.5, 0.5), 1.4 + rand(0, 0.3), PONY.z + 0.4); this.scene.add(sp); this.flying.push(sp);
    const y0 = sp.position.y; this.tween(0.6, (k) => { sp.position.y = y0 + k * 0.6; sp.scale.setScalar(1 - k); }, () => { sp.visible = false; });
    this.pony.rotation.z = 0.04; setTimeout(() => { this.pony.rotation.z = 0; }, 150);
    if (this.brushes >= 4) this.btnEls[1].style.opacity = '';
  }

  rideOn(btn) {
    const g = this.game;
    if (this.brushes < 4) { sfx.boing(); this.hop(btn); return; }
    g.busy = true; sfx.chime();
    const L = this.party.leader;
    this.riding = true;
    L.setPose('sit'); L.sitHeight = 1.45;
    let a0 = 0;
    this.tween(7, (k) => {
      const a = a0 + k * Math.PI * 2;
      this.pony.position.set(PONY.x + Math.cos(a) * 1.4, Math.abs(Math.sin(k * 40)) * 0.08, PONY.z + Math.sin(a) * 1.4);
      this.pony.rotation.y = -a - Math.PI / 2;
      L.position.set(this.pony.position.x, 0, this.pony.position.z);
      L.facing = -a; L.targetFacing = -a;
    }, () => {
      this.riding = false;
      this.pony.position.set(PONY.x, 0, PONY.z); this.pony.rotation.y = 0;
      L.setPose('stand'); L.sitHeight = undefined;
      const sp = this.stations.pony.spot; L.position.set(sp[0], 0, sp[1]);
      this.count();
      this.brushes = 0; this.btnEls[1].style.opacity = '0.4';
      g.busy = false;
    });
  }

  // ---------- Schaf scheren: Wolle fliegt in den Korb (ohne Stimme) ----------
  shear() {
    const g = this.game;
    if (g.busy) return;
    const w = this.wool.find(x => x.visible);
    if (!w) return;
    sfx.pop();
    const c = w.clone(); w.parent.add(c); w.visible = false;
    this.fly(c, new THREE.Vector3(SHEEP.x + 0.4, 0.45, SHEEP.z + 1.3), 0.5, () => { c.scale.setScalar(0.6); });
    if (!this.wool.some(x => x.visible)) {
      g.busy = true; sfx.baa();
      this.harvest('wool');
      this.count();
      setTimeout(() => { if (this.game !== g) return; this.wool.forEach(x => { x.visible = true; }); this.flying.forEach(o => o.parent?.remove(o)); this.flying = []; g.busy = false; }, 2500);
    }
  }

  // ---------- Kartoffeln: Zahl lesen, so viele ausgraben (Mitzählen bleibt gesprochen) ----------
  newSpuds() {
    const g = this.game;
    this.spudsOut.forEach(o => o.parent?.remove(o)); this.spudsOut = [];
    g.want = 2 + Math.floor(Math.random() * (this.big() ? 8 : 4)); g.dug = 0;
    this.setTask(raw('fm.spudq').replace('{n}', g.want), false);
    sayQueue(raw('fm.spudq').replace('{n}', g.want).replace(/\|/g, ''));
  }

  dig() {
    const g = this.game;
    if (g.busy) return;
    sfx.pop();
    g.dug++;
    const sp = sphere(0.14, '#c9a070', 8, 6); sp.scale.set(1.2, 0.9, 1);
    at(sp, SPUD.x + rand(-0.9, 0.9), 0.25, SPUD.z + rand(-0.4, 0.4)); this.scene.add(sp); this.spudsOut.push(sp);
    const from = sp.position.clone(), n = g.dug;
    const to = new THREE.Vector3(SPUD.x + 1.5 + rand(-0.15, 0.15), 0.35 + Math.min(n, 6) * 0.03, SPUD.z + 0.9 + rand(-0.15, 0.15));
    this.tween(0.5, (k) => { sp.position.lerpVectors(from, to, ease(k)); sp.position.y += Math.sin(Math.PI * k) * 1.1; });
    say(String(n));
    if (g.dug >= g.want) {
      g.busy = true;
      this.harvest('potato', g.want);
      setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newSpuds(); }, 1300);
    }
  }

  // ---------- Heu: Ballen auf den Anhänger laden, dann mit dem Traktor in die Scheune (ohne Stimme) ----------
  loadHay() {
    const g = this.game;
    if (g.busy || this.loaded.length >= 3) return;
    const b = this.bales.find(x => x.visible);
    if (!b) return;
    sfx.pop();
    const k = this.loaded.length;
    const c = b.clone(); b.visible = false;
    c.position.set(-0.45 + (k % 2) * 0.9, 1.15 + (k === 2 ? 0.75 : 0), 0); c.rotation.set(0, 0, Math.PI / 2);
    this.trailer.add(c); this.loaded.push(c);
    if (this.loaded.length >= 3) { this.btnEls[1].style.opacity = ''; this.btnEls[0].style.opacity = '0.4'; }
  }

  driveHay(btn) {
    const g = this.game;
    if (g.busy) return;
    if (this.loaded.length < 3) { sfx.boing(); this.hop(btn); return; }
    g.busy = true; sfx.honk();
    const T = this.tractor, x0 = TRAC.x, z0 = TRAC.z;
    // Runde zur Scheune und zurück
    const pts = [[x0, z0], [7, 1.0], [2.5, -1.2], [-1, 0.8], [3, 2.0], [x0, z0]];
    const seg = (i) => {
      if (this.game !== g) return;
      if (i === 2) { this.loaded.forEach(b => this.trailer.remove(b)); this.loaded = []; sfx.pop(); }
      if (i >= pts.length - 1) {
        T.rotation.y = -0.4;
        this.bales.forEach(b => { b.visible = true; });
        this.btnEls[0].style.opacity = ''; this.btnEls[1].style.opacity = '0.4';
        this.count(); g.busy = false; return;
      }
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const ry = -Math.atan2(bz - az, bx - ax);
      T.rotation.y = ry;
      this.tween(Math.hypot(bx - ax, bz - az) / 3.2, (k) => { T.position.set(ax + (bx - ax) * k, Math.abs(Math.sin(k * 30)) * 0.03, az + (bz - az) * k); }, () => seg(i + 1));
    };
    seg(0);
  }

  // ---------- Honig: Bienen zählen, dann ein Glas Honig ----------
  newBees() {
    const g = this.game;
    this.beeObjs.forEach(o => o.parent?.remove(o)); this.beeObjs = [];
    const mk = (n, cx) => { for (let i = 0; i < n; i++) { const b = this.bee(); b.userData.c = [cx, HIVE.z]; b.userData.ph = i * 1.7 + cx; b.userData.r = 0.5 + (i % 3) * 0.25; this.scene.add(b); this.beeObjs.push(b); } };
    if (this.big()) { const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 4); mk(a, HIVE.x - 0.6); mk(b, HIVE.x + 0.2); g.n = a + b; this.setTask(`🐝 ${a} + ${b} = ?`, false); }
    else { g.n = 1 + Math.floor(Math.random() * 5); mk(g.n, HIVE.x - 0.3); this.setTask('🐝 ?', false); }
    sayQueue(t('fm.beeq'));
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#fff3c4'; k.textContent = String(labels[i]); });
  }

  pickBees(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); say(String(g.n));
    const n = this.jars.children.length - 1;
    if (n < 6) {
      const jar = new THREE.Group();
      jar.add(at(cyl(0.13, 0.13, 0.26, '#f2a81d', 12), 0, 0.13, 0)); jar.add(at(cyl(0.14, 0.14, 0.06, '#e85a8a', 12), 0, 0.29, 0));
      at(jar, -0.55 + n * 0.22, 0.6, 0); jar.scale.setScalar(0.01); this.jars.add(jar);
      this.tween(0.4, (k) => jar.scale.setScalar(Math.max(0.01, k)));
    }
    this.harvest('honey');
    setTimeout(() => { if (this.game !== g) return; this.count(); g.busy = false; if (this.game === g) this.newBees(); }, 1200);
  }

  // Zählen ohne Stimme bei den Bewegungsspielen
  count() {
    const g = this.game;
    if (g && ['cow', 'pony', 'sheep', 'hay'].includes(g.type)) {
      g.count++;
      this.counterEl.textContent = g.count;
      this.counterEl.classList.remove('pop'); void this.counterEl.offsetWidth; this.counterEl.classList.add('pop');
      if (g.count === this.goal(g.type)) this.reward();
      return;
    }
    super.count();
  }

  updateExtra(dt, time) {
    this.farmer?.update(dt, time);
    for (const hn of this.hens || []) {
      hn.userData.t += dt;
      const k = hn.userData.t;
      hn.position.x = HENS.x + 0.5 + Math.sin(k * 0.3 + hn.id) * 1.6;
      hn.position.z = HENS.z + 1.0 + Math.cos(k * 0.23 + hn.id) * 0.5;
      hn.rotation.y = Math.sin(k * 0.3 + hn.id) > 0 ? 0 : Math.PI;
      hn.rotation.z = Math.max(0, Math.sin(k * 4)) * 0.4;
    }
    if (this.riding) {
      const L = this.party.leader;
      L.position.y = this.pony.position.y;
    }
    for (const c of this.chicks || []) {
      const u = c.userData, k = time * 0.5 + u.ox;
      c.position.x = HENS.x - 0.4 + u.ox + Math.sin(k) * 0.8 - u.k * 0.32;
      c.position.z = HENS.z + 1.6 + Math.cos(k * 0.8) * 0.3 + (u.k % 2) * 0.25;
      if (!this.game?.busy) c.position.y = Math.max(0, Math.sin(time * 9 + u.k)) * 0.05;
    }
    for (const b of this.beeObjs || []) {
      const u = b.userData, a = time * 2.2 + u.ph;
      b.position.set(u.c[0] - 0.6 + Math.cos(a) * u.r, 1.6 + Math.sin(a * 1.7) * 0.25, u.c[1] + 0.9 + Math.sin(a) * u.r * 0.6);
      b.rotation.y = -a;
    }
  }
}
