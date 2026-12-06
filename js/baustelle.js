// Die Baustelle am Ende der Straße: baggern, den Laster beladen, den Gehweg pflastern.
// Wie in den Hallen: nichts geht schief, Falsches wird nur freundlich erklärt, ein Stern pro Station und Besuch.
// Jeder Stern lässt die Baustelle ein Stück wachsen: hinten rechts entsteht nach und nach ein Park.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, iconSprite, iconTexture, signTexture, answerChoices } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw, getLang } from './i18n.js';
import { ROOM } from './markt.js';
import { SportHall } from './sport.js';
import { LOTS, lotCount, lotDone, lotWork, addLotWork, buildLotPreview } from './bauplatz.js';

const ease = (k) => k * k * (3 - 2 * k);
export const PARK_MAX = 12;   // so viele Sterne, bis der Park fertig aussieht

// Wo alles steht
const DIG = { x: -6.0, z: -3.6, pit: [-3.4, -3.6], pile: [-6.0, -1.0] };
const LORRY = { x: 1.8, z: -4.2, away: 15 };
const PAVE = { x0: -3.5, z: 1.4, n: 8, dx: 1.0, pallet: [-5.7, 1.4] };
const PARK = { x: 6.9, z: 2.4 };

const COLORS = [
  { id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' }, { id: 'green', c: '#45b860' },
];
const SHAPES = [
  { id: 'cube', glyph: '■' }, { id: 'ball', glyph: '●' }, { id: 'roll', glyph: '▮' }, { id: 'pyramid', glyph: '▲' },
];
const STONES = ['#d9534f', '#9aa0a6', '#f2c14e', '#5b9bd5'];
const PATTERNS = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]];
const WORDS = {
  de: [['🐱', 'KATZE'], ['🏠', 'HAUS'], ['⚽', 'BALL'], ['☀️', 'SONNE'], ['🌳', 'BAUM'], ['🚗', 'AUTO'], ['🐟', 'FISCH'], ['🌙', 'MOND']],
  en: [['🐱', 'CAT'], ['🏠', 'HOUSE'], ['⚽', 'BALL'], ['☀️', 'SUN'], ['🌳', 'TREE'], ['🚗', 'CAR'], ['🐟', 'FISH'], ['🌙', 'MOON']],
  es: [['🐱', 'GATO'], ['🏠', 'CASA'], ['☀️', 'SOL'], ['🦆', 'PATO'], ['🐟', 'PEZ'], ['🌙', 'LUNA'], ['🐶', 'PERRO'], ['🐮', 'VACA']],
  fr: [['🐱', 'CHAT'], ['🌙', 'LUNE'], ['☀️', 'SOLEIL'], ['🌳', 'ARBRE'], ['🚗', 'AUTO'], ['🐶', 'CHIEN'], ['🐮', 'VACHE'], ['🍎', 'POMME']],
  pl: [['🐱', 'KOT'], ['🏠', 'DOM'], ['⚽', 'PIŁKA'], ['🌳', 'DRZEWO'], ['🚗', 'AUTO'], ['🐟', 'RYBA'], ['🌙', 'KSIĘŻYC'], ['🐶', 'PIES']],
};
const ABC = 'ABCDEFGHIJKLMNOPRSTUWZ';

// ---------- Bauteile, die auch die Straße benutzt ----------

// Kleiner gelber Bagger. Gibt { group, turret, boom, bucket } zurück.
export function makeDigger() {
  const g = new THREE.Group();
  for (const dz of [-0.75, 0.75]) {
    g.add(at(rbox(2.4, 0.55, 0.5, '#3b3b42', 0.2), 0, 0.3, dz));
    for (const dx of [-0.8, 0, 0.8]) { const w = cyl(0.2, 0.2, 0.52, '#777', 12); w.rotation.x = Math.PI / 2; at(w, dx, 0.3, dz); g.add(w); }
  }
  const turret = at(new THREE.Group(), 0, 0.6, 0); g.add(turret);
  turret.add(at(rbox(2.0, 0.8, 1.7, '#ffc93c', 0.12), -0.2, 0.4, 0));
  turret.add(at(rbox(1.0, 1.1, 1.1, '#ffc93c', 0.12), -0.5, 1.35, 0.15));
  turret.add(at(rbox(0.9, 0.7, 0.1, '#9fd3f0', 0.04), -0.45, 1.45, 0.72));
  turret.add(at(rbox(0.1, 0.7, 0.9, '#9fd3f0', 0.04), 0.06, 1.45, 0.15));
  turret.add(at(rbox(0.5, 0.5, 1.5, '#3b3b42', 0.1), -1.1, 0.5, 0));   // Gegengewicht
  turret.add(at(cyl(0.12, 0.12, 0.2, '#ff8f3c', 10), -0.5, 2.0, 0.15)); // Rundumleuchte
  const boom = at(new THREE.Group(), 0.6, 0.7, -0.35); turret.add(boom);
  boom.add(at(rbox(2.3, 0.3, 0.3, '#ffb21e', 0.08), 1.15, 0, 0));
  const stick = at(new THREE.Group(), 2.3, 0, 0); boom.add(stick);
  stick.add(at(rbox(0.25, 1.3, 0.25, '#ffb21e', 0.06), 0, -0.6, 0));
  const bucket = at(new THREE.Group(), 0, -1.25, 0); stick.add(bucket);
  bucket.add(at(rbox(0.6, 0.45, 0.6, '#555a63', 0.08), 0.2, -0.1, 0));
  const sand = at(sphere(0.25, '#e2c27a', 10, 8), 0.2, 0.1, 0); sand.scale.y = 0.6; sand.visible = false; bucket.add(sand);
  boom.rotation.z = 0.35; stick.rotation.z = -0.35;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, turret, boom, stick, bucket, sand };
}

// Sandhaufen
export function makePile(r = 1.1, color = '#e2c27a') {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.0, 18), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.position.y = r * 0.5; m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

// Der wachsende Park: n Sterne = so viele Teile sind schon fertig (ca. 4 x 5 groß, Mitte bei 0,0)
export function buildPark(n, { sign = true } = {}) {
  const g = new THREE.Group();
  n = Math.min(PARK_MAX, n || 0);
  // Schild "Hier entsteht ein Park" mit Fortschritt
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: signTexture(t('bs.park'), { bg: '#ffffff', fg: '#2f8f4a', icon: '🌳' }), transparent: true }));
  at(board, 0, 1.75, -2.3); if (sign) g.add(board);
  if (sign) for (const dx of [-1.1, 1.1]) g.add(at(cyl(0.05, 0.05, 1.6, '#8a5a3a', 6), dx, 0.8, -2.35));
  if (sign) for (let i = 0; i < PARK_MAX; i++) {
    const dot = sphere(0.075, i < n ? '#45b860' : '#d8d2c4', 8, 6); at(dot, -1.1 + i * 0.2, 1.3, -2.28); g.add(dot);
  }
  const lawn = (x, z, w, d) => g.add(at(rbox(w, 0.08, d, '#8fcf7a', 0.03), x, 0.04, z));
  const tree = (x, z, s = 1) => {
    g.add(at(cyl(0.12 * s, 0.15 * s, 1.0 * s, '#8a5a3a', 8), x, 0.5 * s, z));
    for (let i = 0; i < 3; i++) g.add(at(sphere(0.5 * s, '#45b860', 12, 8), x + (i - 1) * 0.2 * s, 1.2 * s + (i % 2) * 0.3 * s, z));
  };
  const flowers = (x, z) => { g.add(at(rbox(1.2, 0.18, 0.6, '#a0603a', 0.05), x, 0.09, z)); for (let i = 0; i < 4; i++) g.add(at(sphere(0.1, pick(['#ff5d8f', '#ffd23f', '#e8463c', '#9a7ec8']), 8, 6), x - 0.45 + i * 0.3, 0.25, z)); };
  const steps = [
    () => lawn(-0.8, -1.0, 2.0, 1.6),
    () => tree(-1.2, -1.2, 0.7),
    () => { g.add(at(rbox(1.2, 0.1, 0.4, '#c98b4a', 0.03), 1.0, 0.45, -1.4)); for (const dx of [-0.45, 0.45]) g.add(at(rbox(0.1, 0.45, 0.35, '#5a5a62', 0.02), 1.0 + dx, 0.22, -1.4)); },
    () => lawn(0.9, 0.6, 1.8, 1.8),
    () => flowers(-0.8, 0.4),
    () => tree(1.2, 1.0, 0.8),
    () => { g.add(at(cyl(0.05, 0.05, 1.6, '#3e4a5e', 6), 0.0, 0.8, -1.6)); g.add(at(sphere(0.16, '#fff3c4', 10, 8), 0.0, 1.65, -1.6)); },
    () => { for (let i = 0; i < 5; i++) g.add(at(rbox(0.5, 0.06, 0.5, '#e6ddd0', 0.02), 0.0, 0.05, 2.0 - i * 0.6)); },
    () => tree(-1.3, 1.8, 0.9),
    () => { g.add(at(cyl(0.55, 0.6, 0.3, '#b8c2cc', 16), 0.0, 0.15, 0.4)); g.add(at(cyl(0.45, 0.45, 0.05, '#8fd0ff', 16), 0.0, 0.31, 0.4)); g.add(at(cyl(0.06, 0.06, 0.5, '#b8c2cc', 8), 0.0, 0.5, 0.4)); },
    () => flowers(1.0, 2.0),
    () => { const flag = rbox(2.8, 0.12, 0.05, '#ff5d8f', 0.02); at(flag, 0, 2.25, -2.3); g.add(flag); for (let i = 0; i < 6; i++) g.add(at(sphere(0.12, pick(['#ffd23f', '#3c8ce8', '#45b860', '#e8463c']), 8, 6), -1.25 + i * 0.5, 2.15, -2.25)); },
  ];
  for (let i = 0; i < n; i++) steps[i]();
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// gelber Bauhelm auf den Kopf
export function addHelmet(person) {
  const h = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.4 }));
  h.add(dome);
  const brim = cyl(0.5, 0.5, 0.05, '#ffc21e', 20); at(brim, 0, 0.02, 0.06); h.add(brim);
  at(h, 0, 0.48, 0); person.head.add(h);
  return h;
}

// ======================= Baustelle =======================
export class Baustelle extends SportHall {
  // lot: was hier entsteht ('park' = die erste Baustelle am Straßenende, sonst Marktplatz, Eisdiele ...)
  constructor(app, lot = 'park') {
    super(app, { tiles: ['#d9c9a8', '#cdbb96'], accent: '#ffc93c', street: lot === 'park' ? 'site' : 'lot_' + lot });
    this.lot = lot;
    this.prefix = 'bs.';
    this.helloKey = 'bs.hello';
    this.planId = 'site';
    this.stations = {
      dig: { spot: [-1.6, -2.4], watch: [-0.4, -1.8], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      load: { spot: [-0.4, -1.6], watch: [-1.4, -1.0], buttons: () => this.big() ? [{ id: 'stone', key: 'bs.stone', html: '🧱 ' }, { id: 'go', key: 'bs.go', html: '🚚 ' }] : [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
      pave: { spot: [0.3, 0.1], watch: [-1.2, -0.2], buttons: () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' })) },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  goal(type) { return type === 'dig' ? 2 : 1; }

  // draußen: Kies, Bauzaun ringsum, Tor links vorne
  buildRoom() {
    const s = this.scene;
    s.background = new THREE.Color('#bfe6ff');
    for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) {
      const tile = rbox(1, 0.2, 1, (i + j) % 2 ? this.opt.tiles[0] : this.opt.tiles[1], 0.02);
      at(tile, ROOM.x0 + 0.5 + i, -0.1, ROOM.z0 + 0.5 + j); tile.userData.floor = true; s.add(tile);
    }
    // Bauzaun: Füße, Rahmen, durchsichtiges Gitter; rechts hinten eine Lücke für den Laster
    const fence = (x, z, len, alongX) => {
      const w = alongX ? len : 0.06, d = alongX ? 0.06 : len;
      const panel = rbox(w, 1.6, d, '#dfe6ea', 0.02, { transparent: true, opacity: 0.45 }); at(panel, x, 0.95, z); s.add(panel);
      const top = rbox(alongX ? len : 0.1, 0.08, alongX ? 0.1 : len, '#9aa0a6', 0.02); at(top, x, 1.75, z); s.add(top);
      const foot = rbox(0.5, 0.15, 0.5, '#c94a3a', 0.05); at(foot, x + (alongX ? -len / 2 : 0), 0.08, z + (alongX ? 0 : -len / 2)); s.add(foot);
    };
    for (let x = ROOM.x0 + 1; x < ROOM.x1; x += 2) fence(x, ROOM.z0 - 0.1, 2, true);
    for (let z = ROOM.z0 + 1; z < ROOM.z1; z += 2) {
      if (z < -2.4 || z > -0.6) { if (!(z > -5.6 && z < -2.4)) fence(ROOM.x1 + 0.1, z, 2, false); }
      if (z < 2.8 || z > 4.8) fence(ROOM.x0 - 0.1, z, 2, false);
    }
    // Tor (Schranke) links vorne an der Stelle der Ladentür
    this.doorPivot = at(new THREE.Group(), ROOM.x0 + 0.15, 0, 4.6); s.add(this.doorPivot);
    for (let i = 0; i < 4; i++) {
      const seg = rbox(0.12, 0.25, 0.4, i % 2 ? '#ffffff' : '#e8463c', 0.03); at(seg, 0, 1.0, -0.2 - i * 0.4); seg.userData.exit = true; this.doorPivot.add(seg);
    }
    const post = rbox(0.2, 1.2, 0.2, '#e8463c', 0.05); at(post, ROOM.x0 + 0.1, 0.6, 4.75); post.userData.exit = true; s.add(post);
    const path = rbox(1.6, 0.06, 1.8, '#e6ddd0', 0.03); at(path, ROOM.x0 + 1, 0.03, 3.8); path.userData.exit = true; s.add(path);
    // Häuser hinter der Baustelle
    [['#f4ead2', -11], ['#e8e2f2', -3], ['#f8e1ec', 5], ['#dfe6ea', 12]].forEach(([c, x]) => {
      const hs = rbox(7.6, 9, 2, c, 0.1); at(hs, x, 4.5, -10); s.add(hs);
      for (const wx of [-2.2, 0, 2.2]) for (const wy of [2.5, 5, 7.5]) { const w = rbox(1, 1.4, 0.1, '#9fd3f0', 0.05); at(w, x + wx, wy, -8.95); s.add(w); }
    });
  }

  build() {
    const s = this.scene;
    // ----- Bagger mit Grube und Sandhaufen -----
    this.digger = makeDigger();
    at(this.digger.group, DIG.x, 0, DIG.z); s.add(this.digger.group);
    this.pit = rbox(1.6, 0.05, 1.6, '#8a6a44', 0.05); at(this.pit, DIG.pit[0], 0.03, DIG.pit[1]); s.add(this.pit);
    this.pile = makePile(1.0); at(this.pile, DIG.pile[0], 0, DIG.pile[1]); s.add(this.pile);
    [this.digger.group, this.pit, this.pile].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.station = 'dig'; }));
    this.grid.blockRect(DIG.x - 1.4, DIG.z - 1.1, DIG.x + 1.4, DIG.z + 1.1, 0.2);
    this.grid.blockCircle(DIG.pile[0], DIG.pile[1], 1.1);

    // ----- Laster mit Ladefläche -----
    const lorry = new THREE.Group(); at(lorry, LORRY.x, 0, LORRY.z); s.add(lorry);
    lorry.add(at(rbox(4.0, 0.4, 1.6, '#3b3b42', 0.08), 0, 0.6, 0));
    lorry.add(at(rbox(1.3, 1.4, 1.6, '#e8463c', 0.15), 1.7, 1.4, 0));
    lorry.add(at(rbox(0.1, 0.6, 1.3, '#9fd3f0', 0.03), 2.36, 1.6, 0));
    for (const dz of [-0.8, 0.8]) lorry.add(at(rbox(0.8, 0.5, 0.05, '#9fd3f0', 0.03), 1.7, 1.6, dz * 1.01));
    const bed = new THREE.Group(); at(bed, -0.6, 0.8, 0); lorry.add(bed);
    bed.add(at(rbox(2.6, 0.1, 1.6, '#ff8f3c', 0.03), 0, 0, 0));
    for (const dz of [-0.78, 0.78]) bed.add(at(rbox(2.6, 0.6, 0.06, '#ff8f3c', 0.03), 0, 0.3, dz));
    bed.add(at(rbox(0.06, 0.6, 1.6, '#ff8f3c', 0.03), -1.3, 0.3, 0));
    bed.add(at(rbox(0.06, 0.6, 1.6, '#ff8f3c', 0.03), 1.3, 0.3, 0));
    for (const dx of [-1.2, 1.4]) for (const dz of [-0.8, 0.8]) { const w = cyl(0.38, 0.38, 0.3, '#2b2b30', 14); w.rotation.x = Math.PI / 2; at(w, dx, 0.38, dz); lorry.add(w); }
    lorry.traverse(o => { if (o.isMesh) { o.userData.station = 'load'; o.castShadow = true; } });
    this.lorry = lorry; this.bed = bed; this.loaded = [];
    this.grid.blockRect(LORRY.x - 2.2, LORRY.z - 1.0, LORRY.x + 2.6, LORRY.z + 1.0, 0.2);
    // Steine zum Aufladen liegen davor
    this.loadSpot = new THREE.Vector3(LORRY.x + 0.6, 0, -2.2);
    this.choices = [];

    // ----- Gehweg zum Pflastern -----
    this.slots = [];
    for (let i = 0; i < PAVE.n; i++) {
      const sl = rbox(0.9, 0.04, 0.9, '#b8a882', 0.02); at(sl, PAVE.x0 + i * PAVE.dx, 0.03, PAVE.z); sl.userData.station = 'pave'; s.add(sl);
      this.slots.push({ base: sl, tile: null });
    }
    const pallet = new THREE.Group(); at(pallet, PAVE.pallet[0], 0, PAVE.pallet[1]); s.add(pallet);
    pallet.add(at(rbox(1.3, 0.2, 1.3, '#c98b4a', 0.03), 0, 0.1, 0));
    for (let i = 0; i < 9; i++) pallet.add(at(rbox(0.38, 0.14, 0.38, STONES[i % 4], 0.03), -0.42 + (i % 3) * 0.42, 0.28 + Math.floor(i / 3) * 0.15, -0.42 + ((i * 2) % 3) * 0.42));
    pallet.traverse(o => { if (o.isMesh) o.userData.station = 'pave'; });
    this.grid.blockRect(PAVE.pallet[0] - 0.8, PAVE.pallet[1] - 0.8, PAVE.pallet[0] + 0.8, PAVE.pallet[1] + 0.8, 0.1);

    // ----- Absperrbaken als Deko -----
    for (const [x, z] of [[-1.0, -5.3], [4.6, -5.3], [-8.2, -5.3]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' })); at(cone, x, 0.35, z); s.add(cone);
      s.add(at(cyl(0.18, 0.21, 0.1, '#ffffff', 12), x, 0.4, z));
    }
  }

  // Der Park wächst hinten rechts mit jeder fertigen Runde, und die Arbeit bleibt liegen:
  // fertiger Gehweg vorne, größerer Sandhaufen, gelieferte Steine am Park.
  refreshPark(pop) {
    if (this.park) this.scene.remove(this.park);
    const n = lotCount(this.app.profile, this.lot);
    this.park = this.lot === 'park' ? buildPark(n) : buildLotPreview(this.lot, n);
    at(this.park, PARK.x, 0, PARK.z); this.park.scale.setScalar(1.15); this.scene.add(this.park);
    if (pop) { this.park.scale.setScalar(0.9); this.tween(0.6, (k) => this.park.scale.setScalar(0.9 + 0.25 * ease(k))); }
    this.refreshWork(pop);
  }

  refreshWork(pop) {
    const w = this.app.profile ? lotWork(this.app.profile, this.lot) : {};
    if (this.work) this.scene.remove(this.work);
    const g = new THREE.Group(); this.work = g; this.scene.add(g);
    // fertiger Gehweg: je Runde Pflastern zwei Reihen bunter Steine vom Tor Richtung Park
    const rows = Math.min(10, (w.pave || 0) * 2);
    for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) {
      g.add(at(rbox(0.86, 0.12, 0.86, STONES[(r + k) % STONES.length], 0.04), -6.6 + r * 0.95, 0.06, 4.3 + k * 0.95));
    }
    // Sandhaufen wächst mit jedem Baggern
    const d = Math.min(6, w.dig || 0);
    this.pile.scale.setScalar(1 + d * 0.18);
    // gelieferte Steinpaletten neben dem Park
    for (let i = 0; i < Math.min(6, w.load || 0); i++) {
      const pl = new THREE.Group(); at(pl, 2.8 + (i % 2) * 1.0, 0, 5.2 - Math.floor(i / 2) * 1.0); g.add(pl);
      pl.add(at(rbox(0.9, 0.15, 0.9, '#c98b4a', 0.03), 0, 0.08, 0));
      for (let j = 0; j < 4; j++) pl.add(at(rbox(0.36, 0.3, 0.36, STONES[(i + j) % 4], 0.03), -0.2 + (j % 2) * 0.4, 0.32, -0.2 + Math.floor(j / 2) * 0.4));
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (pop) { g.scale.y = 0.6; this.tween(0.5, (k) => { g.scale.y = 0.6 + 0.4 * ease(k); }); }
  }

  onEnter() {
    this.refreshPark();
    this.grid.blockRect(PARK.x - 2.1, PARK.z - 3.0, PARK.x + 2.1, PARK.z + 3.0, 0);
    // Bauarbeiter(in) mit Helm, jedes Mal jemand anderes
    if (this.worker) this.scene.remove(this.worker.group);
    this.worker = staffPerson(this.app);
    addHelmet(this.worker);
    this.worker.position.set(4.8, 0, -0.6); this.worker.facing = this.worker.targetFacing = 0.3; this.worker.group.rotation.y = 0.3;
    this.scene.add(this.worker.group);
    // alle bekommen einen gelben Helm
    this.helmets = this.party.members.map(m => addHelmet(m));
    setTimeout(() => this.worker?.wave(), 700);
    this.addLabels([
      ['🚜', 'bs.dig', DIG.x, 4.0, DIG.z, 'dig'],
      ['🚚', 'bs.load', LORRY.x, 3.4, LORRY.z, 'load'],
      ['🧱', 'bs.pave', PAVE.x0 + 3.5, 1.8, PAVE.z, 'pave'],
    ]);
  }

  exit() {
    super.exit();
    (this.helmets || []).forEach(hm => hm.parent?.remove(hm)); this.helmets = [];
  }

  updateExtra(dt, time) {
    this.worker?.update(dt, time);
    // Rundumleuchte am Bagger blinkt gemütlich
  }

  // Jede fertige Runde zählt für die Baustelle (nicht nur der erste Stern pro Besuch)
  reward() {
    const type = this.game?.type;
    super.reward();
    if (type) this.addWork(type);
  }

  // jede fertige Runde ruft count(); nur beim Ziel gibt es reward(). Arbeit zählt immer.
  count() {
    const g = this.game, type = g?.type;
    const rewarded = g && g.count + 1 === this.goal(type);
    super.count();
    if (type && !rewarded) this.addWork(type);
  }

  addWork(type) {
    const app = this.app, p = app.profile;
    if (lotDone(p, this.lot)) return;
    addLotWork(p, this.lot, type);
    app.saveProfile();
    this.refreshPark(true);
    if (lotDone(p, this.lot) && app.scenes[this.lot]) return this.finished();
    setTimeout(() => { if (this.app.current === this) { this.worker?.wave(); chatQ(t(this.lot === 'park' ? 'bs.thanks' : 'lot.thanks')); } }, 1200);
  }

  // Alles gebaut: kleines Fest, dann steht man am neuen Ort
  finished() {
    const app = this.app;
    this.finishing = true;
    setTimeout(() => {
      if (app.current !== this) return;
      this.worker?.wave(); this.party.leader.jump?.();
      sfx.chime();
      app.ui.confetti(this.counterEl || document.getElementById('coins'), ['🎉', '⭐', '✨', LOTS[this.lot].icon]);
      sayQueue(t('lot.done.' + this.lot));
      setTimeout(() => { this.finishing = false; if (app.current === this && app.scenes[this.lot]) { this.endGame(true); app.go(this.lot, 'street'); } }, 3800);
    }, 900);
  }

  begin(type) {
    const L = this.party.leader;
    if (type === 'dig') { L.faceTowards(DIG.x, DIG.z); this.newDig(); }
    else if (type === 'load') { L.faceTowards(LORRY.x, LORRY.z); this.newLoad(); }
    else if (type === 'pave') { L.faceTowards(0.3, 5); this.newRow(); }
  }

  cleanup(g) {
    this.clearChoices();
    if (this.note) { this.scene.remove(this.note); this.note = null; }
    this.digger.turret.rotation.y = 0; this.digger.boom.rotation.z = 0.35; this.digger.bucket.rotation.z = 0; this.digger.sand.visible = false;
    this.lorry.position.x = LORRY.x; this.emptyBed();
    this.clearRow();
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'dig') return this.pickDig(id, btn);
    if (g.type === 'load') return this.big() ? this.bigLoad(id, btn) : this.pickLoad(id, btn);
    if (g.type === 'pave') return this.pickTile(id, btn);
  }

  tapStation(ud) {
    const g = this.game;
    if (g.type === 'load' && ud.choice !== undefined) this.press(this.big() ? 'stone' : ud.choice, this.btnEls[ud.choice]);
  }

  // Aufgabe mit Zahlen/Punkten oben in der Leiste (Punkte werden nicht vorgelesen)
  setDots(n) {
    this.taskEl.innerHTML = '';
    const d = document.createElement('div'); d.className = 'bs-dots';
    for (let i = 0; i < n; i++) d.appendChild(Object.assign(document.createElement('span'), { textContent: '●' }));
    this.taskEl.appendChild(d);
  }

  // ---------- Baggern ----------
  newDig() {
    const g = this.game;
    let answer;
    if (this.big()) {
      const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * 3);
      answer = a + b;
      this.setTask(`${a} + ${b} = ?`, false);
      sayQueue(t('bs.sumq') + ' ' + `${a} ${t('sc.plus')} ${b}?`);
    } else {
      answer = 1 + Math.floor(Math.random() * 5);
      this.setDots(answer);
      sayQueue(t('bs.digq'));
    }
    const labels = answerChoices(answer);
    g.answer = labels.indexOf(answer); g.n = answer;
    this.btnEls.forEach((k, i) => { k.style.background = '#ffd23f'; k.textContent = String(labels[i]); });
  }

  pickDig(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); this.party.leader.wave(0.3);
    let k = 0;
    const next = () => {
      if (this.game !== g) return;
      if (k >= g.n) { this.count(); setTimeout(() => { g.busy = false; if (this.game === g) this.newDig(); }, 1500); return; }
      k++;
      this.scoop(() => { say(String(k)); next(); });
    };
    next();
  }

  // eine Schaufel: runter in die Grube, hoch, zum Haufen drehen, auskippen, zurück
  scoop(done) {
    const d = this.digger, YAW = -Math.PI / 2 * 0.999;
    this.tween(1.7, (k) => {
      if (k < 0.25) { d.boom.rotation.z = 0.35 - 0.7 * ease(k / 0.25); d.turret.rotation.y = 0; }
      else if (k < 0.4) { d.sand.visible = true; d.boom.rotation.z = -0.35 + 0.8 * ease((k - 0.25) / 0.15); }
      else if (k < 0.6) d.turret.rotation.y = YAW * ease((k - 0.4) / 0.2);
      else if (k < 0.75) { d.bucket.rotation.z = -1.2 * Math.sin(Math.PI * (k - 0.6) / 0.15); if (k > 0.68 && d.sand.visible) { d.sand.visible = false; sfx.munch(); this.growPile(); } }
      else d.turret.rotation.y = YAW * (1 - ease((k - 0.75) / 0.25));
    }, () => { d.turret.rotation.y = 0; d.bucket.rotation.z = 0; d.boom.rotation.z = 0.35; done(); });
  }

  growPile() {
    const s = Math.min(1.6, this.pile.scale.x + 0.04);
    this.pile.scale.set(s, s, s);
  }

  // ---------- Laster beladen ----------
  clearChoices() { this.choices.forEach(c => this.scene.remove(c)); this.choices = []; }

  makeBlock(col, shape) {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 });
    let geo;
    if (shape === 'ball') geo = new THREE.SphereGeometry(0.32, 16, 12);
    else if (shape === 'roll') geo = new THREE.CylinderGeometry(0.28, 0.28, 0.6, 16);
    else if (shape === 'pyramid') geo = new THREE.ConeGeometry(0.38, 0.6, 4);
    else geo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
    const o = new THREE.Mesh(geo, m); o.castShadow = true;
    o.position.y = 0.3;
    const g = new THREE.Group(); g.add(o);
    return g;
  }

  newLoad() {
    const g = this.game;
    this.clearChoices();
    if (this.big()) {
      g.need = 3 + Math.floor(Math.random() * 5); g.have = 0;
      if (this.note) this.scene.remove(this.note);
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#fffbe8'; x.fillRect(8, 8, 112, 112); x.strokeStyle = '#c9b88a'; x.lineWidth = 4; x.strokeRect(8, 8, 112, 112);
      x.fillStyle = '#3b2f2a'; x.font = 'bold 84px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(g.need), 64, 70);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      this.note = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); this.note.scale.set(0.9, 0.9, 0.9);
      this.note.position.set(LORRY.x + 1.7, 2.7, LORRY.z + 0.9); this.scene.add(this.note);
      this.setTask(`📝 ${g.need}`, false);
      sayQueue(raw('bs.noteq').replace(/\{n\}/g, g.need).replace(/\|/g, ''));
      // ein Stapel Steine zum Antippen
      for (let i = 0; i < 3; i++) { const b = this.makeBlock(STONES[i], 'cube'); at(b, this.loadSpot.x - 0.7 + i * 0.7, 0, this.loadSpot.z); b.traverse(o => { if (o.isMesh) { o.userData.station = 'load'; o.userData.choice = i; } }); this.scene.add(b); this.choices.push(b); }
      this.btnEls[0].querySelector('.pg-num')?.remove();
      return;
    }
    const byColor = Math.random() < 0.5;
    let items;
    if (byColor) {
      const cols = [...COLORS].sort(() => Math.random() - 0.5).slice(0, 3);
      items = cols.map(c => ({ c, s: pick(SHAPES) }));
    } else {
      const shapes = [...SHAPES].sort(() => Math.random() - 0.5).slice(0, 3);
      items = shapes.map(s => ({ c: pick(COLORS), s }));
    }
    g.items = items; g.answer = Math.floor(Math.random() * 3);
    const want = items[g.answer];
    if (byColor) this.setTask(raw('bs.colq').replace('{c}', raw('hc.' + want.c.id)));
    else this.setTask(raw('bs.shapeq').replace('{s}', raw('bs.s.' + want.s.id)));
    items.forEach((it, i) => {
      const b = this.makeBlock(it.c.c, it.s.id);
      at(b, this.loadSpot.x - 0.9 + i * 0.9, 0, this.loadSpot.z);
      b.traverse(o => { if (o.isMesh) { o.userData.station = 'load'; o.userData.choice = i; } });
      this.scene.add(b); this.choices.push(b);
      const k = this.btnEls[i]; k.style.background = it.c.c; k.textContent = it.s.glyph; k.style.color = '#fff';
    });
  }

  // Stein fliegt in einem Bogen auf die Ladefläche
  flyToBed(obj, done) {
    const from = obj.position.clone();
    const n = this.loaded.length;
    const to = new THREE.Vector3(LORRY.x - 0.6 - 0.9 + (n % 3) * 0.9, 0.85 + Math.floor(n / 3) * 0.35, LORRY.z - 0.4 + (n % 2) * 0.6);
    this.tween(0.6, (k) => { obj.position.lerpVectors(from, to, ease(k)); obj.position.y += Math.sin(Math.PI * k) * 1.4; }, () => { this.loaded.push(obj); done && done(); });
  }

  emptyBed() { this.loaded.forEach(o => this.scene.remove(o)); this.loaded = []; }

  pickLoad(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const obj = this.choices[i]; this.choices.splice(i, 1);
    this.flyToBed(obj, () => {
      if (this.game !== g) return;
      if (this.loaded.length >= 3) this.driveOff(g);
      else { g.busy = false; this.newLoad(); }
    });
  }

  bigLoad(id) {
    const g = this.game;
    if (id === 'stone') {
      if (g.have >= g.need) { sfx.boing(); chat(t('bs.enough')); return; }
      g.busy = true; sfx.pop();
      const b = this.makeBlock(pick(STONES), 'cube'); b.position.copy(this.loadSpot); this.scene.add(b);
      this.flyToBed(b, () => { g.have++; say(String(g.have)); this.counterEl.textContent = `${g.have}/${g.need}`; g.busy = false; });
      return;
    }
    if (g.have < g.need) { sfx.boing(); chat(raw('bs.more').replace('{k}', g.have).replace('{n}', g.need).replace(/\|/g, '')); return; }
    g.busy = true;
    this.driveOff(g);
  }

  // Laster fährt hupend weg und kommt leer zurück
  driveOff(g) {
    this.clearChoices();
    // Knöpfe während der Fahrt nur abdunkeln, Beschriftung (Stein/Losfahren) bleibt erhalten
    this.btnEls.forEach(k => { k.style.opacity = '0.4'; });
    this.setTask(raw('bs.honk'), false);
    if (this.note) { this.scene.remove(this.note); this.note = null; }
    sfx.honk(); setTimeout(() => sfx.honk(), 400);
    chatQ(t('bs.honk'));
    this.tween(2.4, (k) => { this.lorry.position.x = LORRY.x + (LORRY.away - LORRY.x) * k * k; this.loaded.forEach(o => { o.position.x += 0; }); this.loaded.forEach((o, i) => { o.position.x = this.lorry.position.x - 0.6 - 0.9 + (i % 3) * 0.9; }); }, () => {
      this.emptyBed();
      if (this.game !== g) return;
      this.count();
      this.tween(2.0, (k) => { this.lorry.position.x = LORRY.away + (LORRY.x - LORRY.away) * ease(k); }, () => {
        g.busy = false;
        this.btnEls?.forEach(k => { k.style.opacity = ''; });
        if (this.game === g) { this.counterEl.textContent = String(g.count); this.newLoad(); }
      });
    });
  }

  // ---------- Gehweg pflastern ----------
  clearRow() {
    for (const sl of this.slots) { if (sl.tile) { this.scene.remove(sl.tile); sl.tile = null; } sl.base.material = sl.base.material; }
  }

  // Pflasterstein mit Farbe und (für groß) Buchstabe oder Zahl obendrauf
  makeTile(color, label) {
    const g = new THREE.Group();
    g.add(at(rbox(0.86, 0.16, 0.86, color, 0.04), 0, 0.08, 0));
    if (label) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: iconTexture(label), transparent: true }));
      p.rotation.x = -Math.PI / 2; at(p, 0, 0.17, 0); g.add(p);
    }
    g.traverse(o => { if (o.isMesh) { o.userData.station = 'pave'; o.castShadow = true; } });
    return g;
  }

  placeTile(i, color, label, fly) {
    const sl = this.slots[i];
    if (sl.tile) this.scene.remove(sl.tile);
    const tile = this.makeTile(color, label); this.scene.add(tile); sl.tile = tile;
    const to = new THREE.Vector3(PAVE.x0 + i * PAVE.dx, 0.02, PAVE.z);
    if (!fly) { tile.position.copy(to); return; }
    const from = new THREE.Vector3(PAVE.pallet[0], 0.5, PAVE.pallet[1]);
    this.tween(0.5, (k) => { tile.position.lerpVectors(from, to, ease(k)); tile.position.y += Math.sin(Math.PI * k) * 1.0; });
  }

  newRow() {
    const g = this.game;
    this.clearRow();
    g.slot = 0;
    if (!this.big()) {
      const pat = pick(PATTERNS);
      const cols = [...STONES].sort(() => Math.random() - 0.5);
      g.seq = Array.from({ length: PAVE.n }, (_, i) => pat[i % pat.length]);
      g.cols = cols;
      const given = pat.length * 2;
      for (let i = 0; i < given; i++) this.placeTile(i, cols[g.seq[i]]);
      g.slot = given; g.mode = 'pattern';
      this.setTask(raw('bs.patq'));
      this.patternButtons();
      return;
    }
    g.rowNo = (g.rowNo || 0) + 1;
    if (g.rowNo % 2) {
      const list = WORDS[getLang()] || WORDS.de;
      const [icon, word] = pick(list);
      g.mode = 'word'; g.word = [...word]; g.icon = icon;
      g.offset = Math.floor((PAVE.n - g.word.length) / 2); g.slot = g.offset;
      this.setTask(`${icon} ${word}`, false);
      sayQueue(raw('bs.wordq').replace('{w}', word.charAt(0) + word.slice(1).toLowerCase()).replace(/\|/g, ''));
      this.letterButtons();
    } else {
      const a = 1 + Math.floor(Math.random() * 5), b = 1 + Math.floor(Math.random() * 4);
      g.mode = 'sum'; g.sum = a + b;
      ['', String(a), '+', String(b), '=', ''].forEach((lab, i) => { if (lab) this.placeTile(i + 1, '#e6ddd0', lab); });
      g.slot = 6;
      this.setTask(`${a} + ${b} = ?`, false);
      say(`${a} ${t('sc.plus')} ${b}?`);
      const labels = answerChoices(g.sum);
      g.answer = labels.indexOf(g.sum); g.labels = labels;
      this.btnEls.forEach((k, i) => { k.style.background = '#e6ddd0'; k.style.color = '#3b2f2a'; k.textContent = String(labels[i]); });
    }
  }

  patternButtons() {
    const g = this.game;
    const need = g.seq[g.slot];
    const used = [...new Set(g.seq)];
    let opts = used.map(i => g.cols[i]);
    while (opts.length < 3) opts.push(g.cols.find(c => !opts.includes(c)));
    opts = opts.slice(0, 3).sort(() => Math.random() - 0.5);
    g.opts = opts; g.answer = opts.indexOf(g.cols[need]);
    this.btnEls.forEach((k, i) => { k.style.background = opts[i]; k.textContent = ''; });
  }

  letterButtons() {
    const g = this.game;
    const want = g.word[g.slot - g.offset];
    const others = [...ABC].filter(c => c !== want).sort(() => Math.random() - 0.5).slice(0, 2);
    const opts = [want, ...others].sort(() => Math.random() - 0.5);
    g.opts = opts; g.answer = opts.indexOf(want);
    this.btnEls.forEach((k, i) => { k.style.background = '#e6ddd0'; k.style.color = '#3b2f2a'; k.textContent = opts[i]; });
  }

  pickTile(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    sfx.pop();
    if (g.mode === 'pattern') {
      this.placeTile(g.slot, g.opts[i], null, true);
      g.slot++;
      if (g.slot < PAVE.n) return this.patternButtons();
    } else if (g.mode === 'word') {
      const letter = g.word[g.slot - g.offset];
      this.placeTile(g.slot, STONES[g.slot % 4], letter, true);
      say(letter);
      g.slot++;
      if (g.slot - g.offset < g.word.length) return this.letterButtons();
      setTimeout(() => say(g.word.join('').charAt(0) + g.word.join('').slice(1).toLowerCase()), 700);
    } else {
      this.placeTile(6, '#ffd23f', String(g.sum), true);
      say(String(g.sum));
    }
    // Reihe fertig
    g.busy = true;
    setTimeout(() => {
      if (this.game !== g) return;
      chatQ(t('bs.row'));
      this.count();
      setTimeout(() => { g.busy = false; if (this.game === g) this.newRow(); }, 2600);
    }, 900);
  }
}
