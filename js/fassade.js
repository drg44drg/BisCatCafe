// Paket 2 der Überarbeitung (Stil Bilderbuch): Fenster und Fassaden mit mehr Details.
// Gardinen, Fensterläden, Fensterbänke, üppige Blumenkästen, Fallrohre, Hausnummern,
// Briefkästen und Klingeln, Kreidetafeln und passende Schaufenster-Auslagen.
// Damit das iPhone flüssig bleibt, werden alle festen Teile eines Hauses am Ende
// zu wenigen großen Teilen zusammengefasst (mergeStatic).
import * as THREE from './vendor/three.module.min.js';
import { rbox, sphere, cyl, at, iconSprite, mat } from './toy.js';
import { texMat } from './texturen.js';

// kleine Teile als einfache Kästen (statt abgerundet): sieht gleich aus, kostet viel weniger
const boxCache = new Map();
function boxGeo(w, h, d) { const k = [w, h, d].join(','); if (!boxCache.has(k)) boxCache.set(k, new THREE.BoxGeometry(w, h, d)); return boxCache.get(k); }
export function sbox(w, h, d, color) { const m = new THREE.Mesh(boxGeo(w, h, d), mat(color)); m.castShadow = true; m.receiveShadow = true; return m; }
export function stbox(w, h, d, kind, color, scale) { const m = new THREE.Mesh(boxGeo(w, h, d), texMat(kind, color, w / scale, h / scale)); m.castShadow = true; m.receiveShadow = true; return m; }

// fester Zufall je Haus, damit jedes Haus bei jedem Start gleich aussieht
export function houseRandom(x) {
  let s = Math.abs(Math.round(x * 7919)) % 2147483646 + 1;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  for (let i = 0; i < 5; i++) r();   // erste Werte liegen bei nahen Hausnummern zu dicht beieinander
  return r;
}

const CURTAINS = ['#fff3d6', '#ffe1ea', '#e1f1ff', '#fff3d6', '#f0e6ff', '#ffffff'];
const SHUTTERS = ['#7ec8a0', '#f29cbc', '#8fb8e8', '#e8b86a', '#b89ad8'];
const BLOOMS = ['#ff5d8f', '#ffd23f', '#e8463c', '#ffffff', '#c86dd7', '#ff8f3c'];

// Fensterläden je Haus: ungefähr jedes zweite Haus bekommt welche
export function houseStyle(x) {
  const r = houseRandom(x + 0.5);
  return { shutters: r() < 0.5 ? r.pick(SHUTTERS) : null, r };
}

// Gardinen, Fensterbank und (falls das Haus welche hat) Fensterläden
export function windowDeco(g, wx, y, z, style, trim) {
  const r = style.r;
  const c = r.pick(CURTAINS);
  if (r() < 0.8) for (const s of [-1, 1]) g.add(at(sbox(0.28, 1.45, 0.04, c), wx + s * 0.38, y + 0.02, z + 0.19));
  g.add(at(sbox(1.6, 0.12, 0.5, trim), wx, y - 1.0, z + 0.15));
  if (style.shutters && z === 0) for (const s of [-1, 1]) {
    g.add(at(stbox(0.62, 1.85, 0.08, 'wood', style.shutters, 0.6), wx + s * 1.05, y, z + 0.17));
  }
}

// üppiger Blumenkasten mit Blättern, Blüten und Hängepflanzen
export function flowerBox(g, x, y, z, r, w = 1.4) {
  g.add(at(stbox(w, 0.3, 0.42, 'wood', '#a0603a', 1), x, y, z));
  for (let i = 0; i < 7; i++) {
    const leaf = sphere(0.1 + r() * 0.06, '#4f9d3a', 6, 4); leaf.scale.y = 0.7;
    at(leaf, x - w / 2 + 0.12 + r() * (w - 0.24), y + 0.2, z + (r() - 0.4) * 0.22); g.add(leaf);
  }
  for (let i = 0; i < 5; i++) g.add(at(sphere(0.08 + r() * 0.05, r.pick(BLOOMS), 6, 4), x - w / 2 + 0.15 + r() * (w - 0.3), y + 0.28 + r() * 0.14, z + r() * 0.15));
  for (let i = 0; i < 3; i++) { const v = sphere(0.09, '#5aa845', 5, 4); v.scale.y = 1.6; at(v, x - w / 3 + i * w / 3, y - 0.25, z + 0.22); g.add(v); }
}

// Fallrohr, Hausnummer; bei Wohnhäusern Briefkästen und Klingel, bei Läden eine Kreidetafel
export function houseExtras(g, { W, H, shop, x, trim }) {
  g.add(at(cyl(0.08, 0.08, H, '#9aa3ad', 8), W / 2 - 0.15, H / 2, 0.18));
  g.add(at(rbox(0.25, 0.25, 0.3, '#9aa3ad', 0.05), W / 2 - 0.15, 0.15, 0.25));
  if (shop) {
    const board = new THREE.Group(); at(board, -4.4, 0, 0.95);
    const l1 = rbox(0.75, 1.1, 0.05, '#3a3f3a', 0.03); l1.rotation.x = 0.2; at(l1, 0, 0.6, 0.12); board.add(l1);
    const l2 = rbox(0.75, 1.1, 0.05, '#7a5636', 0.03); l2.rotation.x = -0.2; at(l2, 0, 0.6, -0.12); board.add(l2);
    const ic = iconSprite(shop.icon, 0.38); at(ic, 0, 0.78, 0.25); board.add(ic);
    board.traverse(o => { if (o.isMesh) o.userData.shop = shop; });
    g.add(board);
  } else {
    g.add(at(sbox(0.5, 0.3, 0.06, '#d9a441'), 3, 3.25, 0.2));
    for (let i = 0; i < 3; i++) g.add(at(sbox(0.3, 0.22, 0.12, ['#ffd23f', '#3c8ce8', '#e8463c'][i]), 4.3, 1.2 + i * 0.28, 0.2));
    g.add(at(sbox(0.2, 0.5, 0.06, '#c9c0b4'), 4.3, 2.2, 0.2));
  }
}

// Schaufenster-Auslage passend zum Laden
const DISPLAY = {
  grocery: ['🍎', '🥕', '🍌', '🧀'], cafe: [], catshop: ['🧶', '🐟', '🎾'], fashion: ['👗', '👒', '💍', '🎀'],
  playground: ['⚽', '🪁', '🛝'], school: ['📚', '✏️', '🎨'], climb: ['🧗', '🪢', '🔔'], gym: ['🤸', '🏅', '🎀'],
  groom: ['🛁', '🫧', '🎀'], home: ['🪴', '🖼️', '🧸'], icecream: ['🍦', '🍨', '🍧'], dogschool: ['🦴', '🎾', '🐕'],
  vet: ['🩺', '💊', '🐾'], bakery: ['🥨', '🥖', '🍞', '🥐'], patisserie: ['🧁', '🍰', '🎂'], salon: ['💅', '💇', '🎀'],
};
export function shopDisplay(g, shop) {
  const items = DISPLAY[shop.id];
  if (!items) return false;
  // Auslage-Brett mit kleinen Ständern, darauf die Sachen als Bilder
  g.add(at(stbox(4.2, 0.12, 0.6, 'wood', '#e4c494', 1), -1.9, 0.72, 0.45));
  items.forEach((ic, i) => {
    const n = items.length, xx = -1.9 + (i - (n - 1) / 2) * (3.6 / n);
    g.add(at(cyl(0.28, 0.32, 0.12, '#ffffff', 14), xx, 0.84, 0.45));
    const s = iconSprite(ic, 0.75); at(s, xx, 1.3, 0.5); g.add(s);
  });
  return true;
}

// alle festen, undurchsichtigen Teile direkt im Haus zu je einem Teil pro Material zusammenfassen
export function mergeStatic(g) {
  const groups = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh || o.isSprite || o.userData.keep) continue;
    const m = o.material;
    if (Array.isArray(m) || m.transparent) continue;
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(o);
  }
  for (const [m, list] of groups) {
    if (list.length < 2) continue;
    const parts = [];
    let count = 0;
    for (const o of list) {
      o.updateMatrix();
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.applyMatrix4(o.matrix);
      parts.push(geo); count += geo.attributes.position.count;
    }
    const merged = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const arr = new Float32Array(count * size); let off = 0;
      for (const p of parts) { arr.set(p.attributes[name].array, off); off += p.attributes[name].array.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    merged.computeBoundingSphere(); merged.computeBoundingBox();
    parts.forEach(p => p.dispose());
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData = { ...list[0].userData };
    list.forEach(o => g.remove(o));
    g.add(mesh);
  }
}
