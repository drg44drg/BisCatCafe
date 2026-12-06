// Prototyp NUR für Look-Proben (wird nicht vom Spiel geladen).
// ?scene=street|life|bus|train  &v=a|b|c
// a = "Klötzchen glatt" (wie heute, nur mehr Details)
// b = "Bilderbuch" (weiche, selbst gemalte Texturen)
// c = "Wie echt" (kräftige Texturen: Ziegel, Kopfsteinpflaster, Dachziegel)
import * as THREE from '../js/vendor/three.module.min.js';
import { rbox, rboxGeo, cyl, sphere, mat, at, iconSprite } from '../js/toy.js';
import { Person } from '../js/people.js';
import { Cat } from '../js/cats.js';
import { FIXED_COATS } from '../js/data.js';
import { makeBus, makeTrain } from '../js/fahrt.js';

const Q = new URLSearchParams(location.search);
const SCENE = Q.get('scene') || 'street';
const V = Q.get('v') || 'b';
const TEX = V !== 'a';
const STRONG = V === 'c';

// ---------- kleiner Zufall mit festem Startwert (gleiche Bilder bei jedem Aufruf) ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);
const pk = (arr) => arr[Math.floor(rnd() * arr.length)];

// ---------- selbst gemalte Texturen (Canvas, 0 KB Download) ----------
function shade(hex, f) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + f)));
  return '#' + c.getHexString();
}
const texCache = new Map();
function canvasTex(key, size, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t); return t;
}
function speckle(g, S, n, col, a, r0 = 0.6, r1 = 1.6) {
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = col; g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(r0, r1), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const TEX_FN = {
  plaster: (col) => canvasTex('pl' + col + V, 256, (g, S) => {
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    const k = STRONG ? 1.0 : 0.45;
    for (let i = 0; i < 14; i++) { const cx = rnd() * S, cy = rnd() * S; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr(30, 90)); const sc = new THREE.Color(shade(col, rr(-0.05, 0.04) * k)); const rgb = `${Math.round(sc.r * 255)},${Math.round(sc.g * 255)},${Math.round(sc.b * 255)}`; gr.addColorStop(0, `rgba(${rgb},0.7)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    speckle(g, S, 1600, shade(col, -0.15), 0.3 * k); speckle(g, S, 1200, '#ffffff', 0.35 * k);
  }),
  brick: (col) => canvasTex('br' + col + V, 256, (g, S) => {
    g.fillStyle = '#e8e0d2'; g.fillRect(0, 0, S, S);
    const bh = 16, bw = 48;
    for (let row = 0; row < S / bh; row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
      g.fillStyle = shade(col, rr(-0.07, 0.06)); rrect(g, x + 1.5, row * bh + 1.5, bw - 3, bh - 3, 3); g.fill();
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, row * bh + 2.5, bw - 7, 2);
    }
    speckle(g, S, 1200, '#000', 0.12);
  }),
  blocks: (col) => canvasTex('bl' + col + V, 256, (g, S) => {
    g.fillStyle = shade(col, -0.1); g.fillRect(0, 0, S, S);
    for (let row = 0; row < 4; row++) for (let x = -(row % 2) * 64; x < S; x += 128) {
      g.fillStyle = shade(col, rr(-0.03, 0.03)); rrect(g, x + 3, row * 64 + 3, 122, 58, 6); g.fill();
    }
    speckle(g, S, 1500, shade(col, -0.2), STRONG ? 0.4 : 0.2);
  }),
  cobble: (col) => canvasTex('cb' + col + V, 256, (g, S) => {
    const n = STRONG ? 12 : 6, s = S / n;
    g.fillStyle = shade(col, STRONG ? -0.22 : -0.08); g.fillRect(0, 0, S, S);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const off = (y % 2) * s / 2;
      g.fillStyle = shade(col, rr(-0.06, 0.05) * (STRONG ? 1.6 : 0.8));
      rrect(g, (x * s + off + rr(-1, 1)) % S, y * s + 2, s - 4, s - 4, s * (STRONG ? 0.35 : 0.2)); g.fill();
      if (x === n - 1 && off) { rrect(g, off - s + 2, y * s + 2, s - 4, s - 4, s * 0.25); g.fill(); }
    }
    speckle(g, S, 900, '#fff', STRONG ? 0.25 : 0.12);
  }),
  asphalt: (col) => canvasTex('as' + col + V, 256, (g, S) => {
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    speckle(g, S, STRONG ? 7000 : 2500, '#000', STRONG ? 0.35 : 0.15, 0.4, 1.1);
    speckle(g, S, STRONG ? 4000 : 1200, '#fff', STRONG ? 0.25 : 0.1, 0.4, 1.0);
  }),
  tiles: (col) => canvasTex('ti' + col + V, 256, (g, S) => {
    g.fillStyle = shade(col, -0.15); g.fillRect(0, 0, S, S);
    const w = 32, h = 24;
    for (let row = -1; row < S / h + 1; row++) for (let x = -(row % 2) * w / 2; x < S + w; x += w) {
      g.fillStyle = shade(col, rr(-0.05, 0.05) * (STRONG ? 1.5 : 0.8));
      g.beginPath(); g.moveTo(x, row * h); g.lineTo(x + w - 2, row * h); g.lineTo(x + w - 2, row * h + h * 0.6);
      g.quadraticCurveTo(x + w / 2 - 1, row * h + h * 1.25, x, row * h + h * 0.6); g.closePath(); g.fill();
    }
  }),
  wood: (col) => canvasTex('wd' + col + V, 128, (g, S) => {
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 32) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, S); }
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = rnd() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-6, 6), S / 3, x + rr(-6, 6), S * 2 / 3, x, S); g.stroke(); }
  }),
  grass: (col) => canvasTex('gr' + col + V, 256, (g, S) => {
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    speckle(g, S, 3500, shade(col, -0.12), 0.5, 0.6, 1.6); speckle(g, S, 2000, shade(col, 0.12), 0.5, 0.5, 1.3);
    for (let i = 0; i < 30; i++) { g.fillStyle = pk(['#fff', '#ffd23f', '#ff9fc0']); g.beginPath(); g.arc(rnd() * S, rnd() * S, 1.8, 0, 7); g.fill(); }
  }),
  glass: () => canvasTex('gl' + V, 128, (g, S) => {
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#d9f0ff'); gr.addColorStop(0.55, '#8ec7ea'); gr.addColorStop(1, '#5d8fb5');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(S * 0.15, S); g.lineTo(S * 0.45, 0); g.lineTo(S * 0.6, 0); g.lineTo(S * 0.3, S); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(S * 0.5, S); g.lineTo(S * 0.75, 0); g.lineTo(S * 0.8, 0); g.lineTo(S * 0.55, S); g.fill();
  }),
};

// Klotz mit Textur; Wiederholung passend zur Größe, damit Ziegel überall gleich groß sind
function tbox(w, h, d, kind, col, scale = 2, r = 0.08, front = 'xy') {
  if (!TEX || !TEX_FN[kind]) return rbox(w, h, d, col, r);
  const base = TEX_FN[kind](col).clone(); base.needsUpdate = true;
  const [a, b] = front === 'xz' ? [w, d] : [w, h];
  base.repeat.set(Math.max(1, a / scale), Math.max(1, b / scale));
  const m = new THREE.Mesh(rboxGeo(w, h, d, r), new THREE.MeshStandardMaterial({ map: base, roughness: kind === 'glass' ? 0.15 : 0.85 }));
  m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- Renderer, Szene, Licht ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(STRONG ? '#bcdcf2' : '#cfe4f2');
scene.fog = new THREE.Fog(scene.background, 45, 90);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight('#ffffff', '#c9bfb2', STRONG ? 1.3 : 1.6));
const sun = new THREE.DirectionalLight('#fff4e0', STRONG ? 2.6 : 2.2);
sun.position.set(8, 18, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -18, near: 1, far: 70 });
sun.shadow.bias = -0.0005; scene.add(sun, sun.target);

const updaters = [];
const marks = [];   // [nummer, Vector3, Text]

// ---------- Straße ----------
const NEAR_Z = 4.2, CURB_NEAR = 3.1, CURB_FAR = -3.1;
function buildGround(x0 = -30, x1 = 30) {
  const W = x1 - x0, cx = (x0 + x1) / 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat('#d9d0c3')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const road = tbox(W, 0.1, 6, 'asphalt', '#5c6170', 3, 0.04, 'xz'); at(road, cx, 0, 0); scene.add(road);
  for (let x = x0; x < x1; x += 4) { if (Math.abs(x + 5) < 3) continue; scene.add(at(rbox(1.8, 0.02, 0.18, '#f2f2f2', 0.01), x, 0.06, 0)); }
  for (let i = 0; i < 6; i++) scene.add(at(rbox(0.6, 0.02, 4.8, '#f4f4f4', 0.01), -6.5 + i * 0.6 * 1.6 - 0.2, 0.065, 0));   // Zebrastreifen
  if (STRONG) { const man = cyl(0.45, 0.45, 0.02, '#4a4e5a', 20); at(man, 6, 0.06, 1.6); scene.add(man); }
  for (const [z, d] of [[CURB_NEAR + 4, 8], [CURB_FAR - 1.75, 3.5]]) {
    const w = tbox(W, 0.24, d, 'cobble', V === 'c' ? '#cdbfae' : '#e6ddd0', STRONG ? 2 : 3, 0.05, 'xz'); at(w, cx, 0.06, z); scene.add(w);
    const curb = tbox(W, 0.28, 0.3, 'blocks', '#c9c0b4', 2, 0.06); at(curb, cx, 0.08, z > 0 ? CURB_NEAR : CURB_FAR); scene.add(curb);
  }
  if (!TEX) for (let x = x0; x < x1; x += 1.5) for (const z of [CURB_NEAR + 1.75, CURB_FAR - 1.75]) scene.add(at(rbox(0.04, 0.01, 3.4, '#d6ccbf', 0.005), x, 0.19, z));
}

// Blumenkasten mit Blättern und Blüten
function flowerBox(g, x, y, z, w = 1.4) {
  g.add(at(tbox(w, 0.3, 0.42, 'wood', '#a0603a', 1, 0.06), x, y, z));
  for (let i = 0; i < Math.round(w * 6); i++) {
    const lx = x - w / 2 + 0.12 + rnd() * (w - 0.24);
    const leaf = sphere(rr(0.1, 0.16), '#4f9d3a', 8, 6); leaf.scale.y = 0.7; at(leaf, lx, y + 0.2, z + rr(-0.1, 0.12)); g.add(leaf);
  }
  for (let i = 0; i < Math.round(w * 4); i++) {
    const fx = x - w / 2 + 0.15 + rnd() * (w - 0.3);
    g.add(at(sphere(rr(0.08, 0.12), pk(['#ff5d8f', '#ffd23f', '#e8463c', '#ffffff', '#c86dd7']), 8, 6), fx, y + rr(0.28, 0.42), z + rr(-0.05, 0.15)));
  }
  // Hängepflanzen
  for (let i = 0; i < 3; i++) { const v = sphere(0.09, '#5aa845', 6, 5); v.scale.y = 1.6; at(v, x - w / 3 + i * w / 3, y - 0.25, z + 0.22); g.add(v); }
}

// Fenster: Rahmen, Glas, Gardine, Fensterbank, optional Läden; open = Fensterflügel offen
function windowAt(g, wx, y, z, o = {}) {
  const fr = rbox(1.4, 1.9, 0.3, o.frame || '#ffffff', 0.1); at(fr, wx, y, z); g.add(fr);
  if (o.open) {
    g.add(at(rbox(1.1, 1.6, 0.2, '#3d3440', 0.04), wx, y, z + 0.02));         // dunkles Zimmer
    const curtain = rbox(0.35, 1.5, 0.05, '#fff3d6', 0.04); at(curtain, wx - 0.38, y, z + 0.14); g.add(curtain);
    const piv = at(new THREE.Group(), wx + 0.55, y, z + 0.18); g.add(piv);
    piv.add(at(rbox(0.55, 1.55, 0.08, '#ffffff', 0.04), -0.27, 0, 0));
    piv.add(at(tbox(0.42, 1.4, 0.05, 'glass', '#9fd3f0', 1, 0.02), -0.27, 0, 0.03));
    piv.rotation.y = -1.25;
    updaters.push((t) => { piv.rotation.y = -1.15 - Math.sin(t * 0.7) * 0.08; });
  } else {
    g.add(at(tbox(1.1, 1.6, 0.2, 'glass', '#9fd3f0', 1.2, 0.06), wx, y, z + 0.08));
    if (o.curtain !== false) { for (const s of [-1, 1]) g.add(at(rbox(0.28, 1.45, 0.04, o.curtain || '#fff3d6', 0.03), wx + s * 0.38, y + 0.02, z + 0.19)); }
    g.add(at(rbox(0.07, 1.6, 0.22, '#ffffff', 0.02), wx, y, z + 0.12));
    g.add(at(rbox(1.1, 0.07, 0.22, '#ffffff', 0.02), wx, y + 0.3, z + 0.12));
  }
  g.add(at(rbox(1.7, 0.22, 0.4, o.trim || '#fffaf0', 0.06), wx, y + 1.12, z + 0.1));       // Verdachung
  g.add(at(rbox(1.6, 0.12, 0.5, o.trim || '#fffaf0', 0.04), wx, y - 1.0, z + 0.15));      // Fensterbank
  if (o.shutters) for (const s of [-1, 1]) {
    const sh = tbox(0.62, 1.85, 0.08, 'wood', o.shutters, 0.6, 0.04); at(sh, wx + s * 1.05, y, z + 0.17); g.add(sh);
    if (!TEX) for (let k = -3; k <= 3; k++) g.add(at(rbox(0.5, 0.05, 0.04, shade(o.shutters, -0.12), 0.01), wx + s * 1.05, y + k * 0.24, z + 0.22));
  }
}

const PEOPLE_LOOKS = ['woman', 'man', 'grandma', 'grandpa', 'girl', 'boy', 'girl2', 'boy2'];
function randomPerson(look) {
  look = look || pk(PEOPLE_LOOKS);
  const adult = ['woman', 'man', 'grandma', 'grandpa'].includes(look);
  return new Person({ look, age: adult ? 'adult' : 'child', colors: { skin: Math.floor(rr(0, 5)), hair: Math.floor(rr(0, 7)), shirt: Math.floor(rr(0, 8)), pants: Math.floor(rr(0, 7)) } });
}

// Haus wie im Spiel, aber mit Texturen und Details
function house(x, color, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, -6.2);
  const W = 10, floors = o.floors || 4, FH = 2.7, H = 3.8 + floors * FH;
  const trim = o.trim || '#fffaf0';
  const facade = o.brick && TEX ? 'brick' : 'plaster';
  g.add(at(tbox(W, H, 3, facade, color, facade === 'brick' ? 2.2 : 4, 0.12), 0, H / 2, -1.5));
  g.add(at(tbox(W, 3.8, 3.1, 'blocks', o.base || trim, 3, 0.1), 0, 1.9, -1.5));
  for (let f = 0; f <= floors; f++) g.add(at(rbox(W + 0.1, f === 0 ? 0.35 : 0.2, 0.45, trim, 0.06), 0, 3.8 + f * FH, 0.05));
  g.add(at(rbox(W + 0.4, 0.7, 1.0, trim, 0.15), 0, H + 0.2, 0));
  const roof = tbox(W - 0.2, 2.2, 2.4, 'tiles', o.roof || (STRONG ? '#b5583d' : '#7d7680'), 1.6, 0.2); at(roof, 0, H + 1.4, -1.3); roof.rotation.x = -0.45; g.add(roof);
  for (const dx of [-2.6, 2.6]) { g.add(at(rbox(1.2, 1.2, 1.0, trim, 0.1), dx, H + 1.4, -0.6)); g.add(at(tbox(0.8, 0.8, 0.1, 'glass', '#8fd0ff', 1, 0.05), dx, H + 1.35, -0.07)); }
  g.add(at(tbox(0.6, 1.4, 0.6, 'brick', '#b8705a', 0.8, 0.08), W * 0.3, H + 2.4, -2));
  const cols = [-3.3, 0, 3.3];
  for (let f = 0; f < floors; f++) for (const wx of cols) {
    const y = 3.8 + f * FH + 1.35;
    const open = o.openWin && o.openWin[0] === f && o.openWin[1] === wx;
    windowAt(g, wx, y, 0, { shutters: o.shutters && (f + wx) % 2 === 0 ? o.shutters : null, open, trim, curtain: pk(['#fff3d6', '#ffe1ea', '#e1f1ff', '#fff3d6']) });
    if (!open && (f * 3 + cols.indexOf(wx) + Math.round(x)) % 3 === 0) flowerBox(g, wx, y - 0.82, 0.35);
    if (o.balcony && f === 1 && wx === o.balcony) {
      g.add(at(rbox(2.4, 0.2, 1.2, trim, 0.06), wx, y - 1.15, 0.55));
      for (let k = -1.1; k <= 1.1; k += 0.22) g.add(at(cyl(0.03, 0.03, 0.8, '#3e4a5e', 6), wx + k, y - 0.65, 1.1));
      g.add(at(rbox(2.4, 0.06, 0.06, '#3e4a5e', 0.02), wx, y - 0.25, 1.1));
      const pot = cyl(0.2, 0.15, 0.35, '#c56a3c', 10); at(pot, wx - 0.8, y - 0.87, 0.6); g.add(pot);
      const plant = sphere(0.35, '#4f9d3a', 10, 8); at(plant, wx - 0.8, y - 0.45, 0.6); g.add(plant);
    }
  }
  // Erdgeschoss: Laden oder Hauseingang
  if (o.shop) {
    g.add(at(rbox(4.8, 2.4, 0.3, '#ffffff', 0.12), -1.9, 1.6, 0));
    g.add(at(tbox(4.4, 2.1, 0.2, 'glass', '#a9dcff', 2.2, 0.08), -1.9, 1.6, 0.08));
    for (let i = 0; i < 4; i++) g.add(at(sphere(0.22, pk(['#ff5d8f', '#ffd23f', '#3c8ce8', '#45b860'])), -3.4 + i * 1, 0.85, 0.35));
    g.add(at(rbox(1.9, 3.0, 0.3, '#ffffff', 0.12), 2.6, 1.6, 0));
    g.add(at(tbox(1.5, 2.7, 0.16, 'wood', o.shop.door, 0.5, 0.1), 2.6, 1.45, 0.14));
    g.add(at(rbox(1.0, 0.9, 0.05, '#cfefff', 0.04), 2.6, 2.1, 0.24));
    g.add(at(sphere(0.09, '#ffd23f'), 3.05, 1.4, 0.26));
    // Markise
    const aw = new THREE.Group(); const n = 10;
    for (let i = 0; i < n; i++) { const s = rbox(0.55, 0.08, 1.5, i % 2 ? '#ffffff' : o.shop.awning, 0.03); at(s, -2.5 + i * 0.55, 0, 0); s.rotation.x = 0.35; aw.add(s); }
    for (let i = 0; i < n; i++) aw.add(at(sphere(0.15, i % 2 ? '#ffffff' : o.shop.awning, 10, 6), -2.5 + i * 0.55, -0.32, 0.72));
    at(aw, -0.3, 3.2, 0.75); g.add(aw);
    // runder Bild-Knopf (wie seit 5.6)
    const btn = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), new THREE.MeshBasicMaterial({ color: '#ffffff' })); at(btn, 2.6, 3.65, 0.5); g.add(btn);
    const ic = iconSprite(o.shop.icon, 0.8); at(ic, 2.6, 3.65, 0.6); g.add(ic);
    // Kreidetafel vor dem Laden
    const board = new THREE.Group(); at(board, -4.2, 0, 1.4);
    const l1 = rbox(0.75, 1.1, 0.05, '#3a3f3a', 0.03); l1.rotation.x = 0.2; at(l1, 0, 0.6, 0.12); board.add(l1);
    const l2 = rbox(0.75, 1.1, 0.05, '#7a5636', 0.03); l2.rotation.x = -0.2; at(l2, 0, 0.6, -0.12); board.add(l2);
    const chalk = iconSprite('☕', 0.35); at(chalk, 0, 0.75, 0.25); board.add(chalk);
    g.add(board);
  } else {
    g.add(at(rbox(2.0, 3.0, 0.3, trim, 0.4), 3, 1.6, 0));
    g.add(at(tbox(1.5, 2.6, 0.25, 'wood', '#6b4a3a', 0.5, 0.3), 3, 1.4, 0.1));
    g.add(at(rbox(0.5, 0.3, 0.06, '#d9a441', 0.03), 3, 2.0, 0.3));   // Hausnummer
    g.add(at(rbox(4.6, 2.2, 0.3, '#ffffff', 0.1), -1.8, 1.5, 0));
    g.add(at(tbox(4.2, 1.9, 0.2, 'glass', '#a9dcff', 2, 0.06), -1.8, 1.5, 0.08));
    // Briefkästen und Klingel
    for (let i = 0; i < 3; i++) g.add(at(rbox(0.3, 0.22, 0.12, pk(['#ffd23f', '#3c8ce8', '#e8463c']), 0.03), 4.3, 1.2 + i * 0.28, 0.2));
  }
  // Fallrohr an der Hauskante
  g.add(at(cyl(0.08, 0.08, H, '#9aa3ad', 8), W / 2 - 0.15, H / 2, 0.15));
  scene.add(g);
  return { g, H, W, FH };
}

function tree(x, z, s = 1) {
  const g = new THREE.Group(); at(g, x, 0, z);
  g.add(at(tbox(1.3, 0.35, 1.3, 'blocks', '#bdb3a6', 0.6, 0.05), 0, 0.2, 0));
  g.add(at(cyl(0.16 * s, 0.22 * s, 3 * s, '#8a5a3c', 10), 0, 1.5 * s, 0));
  const green = ['#5aa845', '#4f9d3a', '#6bbf52', '#478f34'];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(STRONG ? new THREE.IcosahedronGeometry(rr(0.7, 1.0) * s, 1) : new THREE.SphereGeometry(rr(0.7, 1.0) * s, 14, 10), new THREE.MeshStandardMaterial({ color: pk(green), roughness: 0.8, flatShading: STRONG }));
    b.castShadow = true; at(b, rr(-0.9, 0.9) * s, (3.4 + rr(-0.3, 1.0)) * s, rr(-0.7, 0.7) * s); g.add(b);
  }
  scene.add(g); return g;
}
function bush(x, z, s = 1) {
  const g = new THREE.Group(); at(g, x, 0, z);
  for (let i = 0; i < 6; i++) { const b = sphere(rr(0.45, 0.65) * s, pk(['#4f9d3a', '#5aa845', '#3f8a33']), 12, 9); at(b, rr(-0.7, 0.7) * s, 0.45 * s + rr(0, 0.3), rr(-0.3, 0.3)); g.add(b); }
  for (let i = 0; i < 6; i++) g.add(at(sphere(0.08, '#ffffff', 6, 5), rr(-0.8, 0.8) * s, rr(0.5, 1.0) * s, 0.45 * s));
  scene.add(g); return g;
}
function lamp(x, z) {
  const g = new THREE.Group(); at(g, x, 0, z);
  g.add(at(cyl(0.09, 0.13, 4.2, '#3e4a5e', 8), 0, 2.1, 0));
  g.add(at(cyl(0.3, 0.12, 0.45, '#3e4a5e', 8), 0, 4.35, 0));
  g.add(at(sphere(0.2, mat('#fff3c4', { emissive: '#ffe08a', emissiveIntensity: 0.4 }), 10, 8), 0, 4.15, 0));
  scene.add(g);
}
function bench(x, z, sitter) {
  const g = new THREE.Group(); at(g, x, 0, z);
  g.add(at(tbox(2.4, 0.15, 0.7, 'wood', '#c98a3a', 0.8, 0.06, 'xz'), 0, 0.6, 0));
  g.add(at(tbox(2.4, 0.5, 0.12, 'wood', '#c98a3a', 0.8, 0.06), 0, 1.0, -0.3));
  for (const sx of [-1, 1]) g.add(at(rbox(0.15, 0.6, 0.6, '#4a4f5c', 0.05), sx, 0.3, 0));
  scene.add(g);
  if (sitter) { const p = randomPerson(sitter); p.setPose('sit'); p.update(0.016, 0); at(p.group, x - 0.4, 0.15, z + 0.05); scene.add(p.group); const book = iconSprite('📖', 0.45); at(book, x - 0.4, 1.35, z + 0.55); scene.add(book); }
}
function walker(x, z, look, dir = 1) {
  const p = randomPerson(look); at(p.group, x, 0.18, z); p.facing = p.targetFacing = dir * Math.PI / 2; p.group.rotation.y = p.facing;
  scene.add(p.group); p.moving = true; p.walkT = rr(0, 2); p.update(0.12, 0.5); return p;
}

function bird(color = '#7a5a3c') {
  const g = new THREE.Group();
  const body = sphere(0.16, color, 10, 8); body.scale.set(1.3, 1, 1); g.add(body);
  g.add(at(sphere(0.11, color, 10, 8), 0.17, 0.08, 0));
  const beak = cyl(0.0, 0.035, 0.1, '#ffb020', 6); beak.rotation.z = -Math.PI / 2; at(beak, 0.3, 0.07, 0); g.add(beak);
  g.add(at(sphere(0.02, '#222', 5, 4), 0.22, 0.12, 0.07));
  g.add(at(sphere(0.06, '#ff8a5c', 6, 5), 0.18, 0.0, 0.06));
  const wings = [];
  for (const s of [-1, 1]) { const piv = at(new THREE.Group(), 0, 0.06, s * 0.08); const w = rbox(0.22, 0.03, 0.3, shade(color, -0.08), 0.02); at(w, -0.02, 0, s * 0.15); piv.add(w); g.add(piv); wings.push([piv, s]); }
  g.userData.flap = (t) => wings.forEach(([p, s]) => { p.rotation.x = s * Math.sin(t * 22) * 0.8; });
  return g;
}

function smokePuffs(x, y, z) {
  const puffs = [];
  for (let i = 0; i < 4; i++) { const p = sphere(0.3, mat('#ffffff', { transparent: true, opacity: 0.6 }), 10, 8); scene.add(p); puffs.push(p); }
  updaters.push((t) => puffs.forEach((p, i) => { const k = ((t * 0.25 + i / 4) % 1); at(p, x + k * 1.2, y + k * 2.2, z); p.scale.setScalar(0.6 + k * 1.4); p.material.opacity = 0.6 * (1 - k); }));
  updaters.at(-1)(1.3);
}

function windTurbine(x, y, z, s = 1) {
  const g = new THREE.Group(); at(g, x, y, z);
  g.add(at(cyl(0.06 * s, 0.09 * s, 2.6 * s, '#f4f4f4', 8), 0, 1.3 * s, 0));
  g.add(at(rbox(0.25 * s, 0.22 * s, 0.4 * s, '#f4f4f4', 0.05), 0, 2.65 * s, 0));
  const hub = at(new THREE.Group(), 0, 2.65 * s, 0.25 * s); g.add(hub);
  for (let i = 0; i < 3; i++) { const b = rbox(0.14 * s, 1.15 * s, 0.04 * s, i === 0 ? '#ffffff' : '#ffffff', 0.04); at(b, 0, 0.6 * s, 0); const piv = new THREE.Group(); piv.rotation.z = i * Math.PI * 2 / 3; piv.add(b); hub.add(piv); b.add(at(rbox(0.15 * s, 0.18 * s, 0.05 * s, '#e8463c', 0.02), 0, 0.45 * s, 0)); }
  hub.add(sphere(0.1 * s, '#e8e8e8', 8, 6));
  updaters.push((t) => { hub.rotation.z = -t * 1.6; });
  scene.add(g); return g;
}
function pinwheel(x, y, z) {
  const g = new THREE.Group(); at(g, x, y, z);
  g.add(at(cyl(0.02, 0.02, 0.9, '#8a5a3c', 5), 0, 0.45, 0));
  const hub = at(new THREE.Group(), 0, 0.92, 0.05); g.add(hub);
  ['#ff5d8f', '#ffd23f', '#3c8ce8', '#45b860'].forEach((c, i) => { const piv = new THREE.Group(); piv.rotation.z = i * Math.PI / 2; const b = rbox(0.12, 0.24, 0.02, c, 0.02); at(b, 0.05, 0.12, 0); b.rotation.z = 0.5; piv.add(b); hub.add(piv); });
  updaters.push((t) => { hub.rotation.z = -t * 4; });
  scene.add(g);
}
function laundry(x0, x1, y, z) {
  const g = new THREE.Group(); scene.add(g);
  const len = x1 - x0;
  const line = cyl(0.015, 0.015, len, '#ffffff', 4); line.rotation.z = Math.PI / 2; at(line, (x0 + x1) / 2, y, z); g.add(line);
  const items = [['#ff9fc0', 0.5, 0.6], ['#ffffff', 0.4, 0.5], ['#8fc8ff', 0.6, 0.45], ['#ffd23f', 0.35, 0.35], ['#c8e6a0', 0.55, 0.6]];
  items.forEach(([c, w, h], i) => { const it = rbox(w, h, 0.04, c, 0.03); at(it, x0 + 0.5 + i * (len - 1) / (items.length - 1), y - h / 2 - 0.02, z); g.add(it); updaters.push((t) => { it.rotation.x = Math.sin(t * 2 + i) * 0.12; }); });
}
function cat(x, y, z, coat, rot = 0) {
  const c = new Cat('x', coat || FIXED_COATS.Biscat, () => []);
  at(c.group, x, y, z); c.group.rotation.y = rot; c.group.scale.setScalar(0.8); scene.add(c.group); return c;
}

// ---------- Szenen ----------
function sceneStreet() {
  buildGround(-30, 30);
  const cream = STRONG ? '#e9dcc2' : '#f6e7a8';
  house(-10, STRONG ? '#d9e1e4' : '#e9d8f0', { floors: 4, shutters: STRONG ? '#4f7d5a' : '#7ec8a0', balcony: 3.3 });
  house(0, cream, { floors: 4, shop: { awning: '#e85a8a', door: '#e85a8a', icon: '🐱' }, shutters: STRONG ? '#7a4e8a' : '#f29cbc', base: '#fbe3ea' });
  house(10, STRONG ? '#b9604a' : '#f2c9a0', { floors: 4, brick: true, shop: { awning: '#3c8ce8', door: '#3c8ce8', icon: '🧶' }, base: '#e6f0fb' });
  house(-20, STRONG ? '#e4d7b8' : '#dfe6ea', { floors: 4 });
  house(20, STRONG ? '#cfd9c4' : '#f8e1ec', { floors: 4, balcony: -3.3 });
  tree(-6.2, 7.6, 0.9); tree(6.5, 7.6, 0.9);
  lamp(-1.5, 3.7); lamp(13, 3.7);
  bush(-14, -3.4, 0.8); bench(-3.2, 7.2, 'grandpa');
  smokePuffs(3, 19.6, -8.2);
  cat(-3.3, 8.3, -5.4, FIXED_COATS.Eva, 0.3);   // Katze auf der Fensterbank
  walker(-9, 5.6, 'woman', 1); walker(-7.8, 5.4, 'girl', 1); walker(4.5, 5.2, 'man', -1); walker(-12, -4.0, 'grandma', 1);
  const dogP = walker(8.5, 5.8, 'boy2', -1);
  // Fahrrad
  const bike = new THREE.Group(); at(bike, 16, 0.1, 1.6); scene.add(bike);
  for (const dx of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 20), mat('#2b2b33')); at(w, dx, 0.42, 0); bike.add(w); }
  bike.add(at(rbox(1.2, 0.08, 0.08, '#e8463c', 0.03), 0, 0.75, 0));
  const rider = randomPerson('woman'); rider.setPose('sit'); rider.update(0.016, 0); at(rider.group, 0, 0.35, 0); rider.group.rotation.y = -Math.PI / 2; bike.add(rider.group);
  return { camX: 0, lookY: 2.4 };
}

function sceneLife() {
  buildGround(-30, 30);
  const h1 = house(-5, STRONG ? '#e9dcc2' : '#f6e7a8', { floors: 4, shutters: STRONG ? '#4f7d5a' : '#7ec8a0', balcony: 3.3, openWin: [2, 0] });
  const h2 = house(5, STRONG ? '#b9604a' : '#f2c9a0', { floors: 4, brick: true, openWin: [1, -3.3] });
  // 1 jemand schaut aus dem offenen Fenster und winkt
  const p = randomPerson('grandma'); p.wave(999); p.update(0.016, 0); at(p.group, -5, 3.8 + 2 * 2.7 + 0.35 - 0.55, -6.05); scene.add(p.group);
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(3.8 + 2 * 2.7 + 0.35))];
  p.group.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = clip; } });
  updaters.push((t) => { p.update(0.03, t); });
  marks.push([1, new THREE.Vector3(-5, 3.8 + 2 * 2.7 + 2.4, -5.6), 'Fenster geht auf, Oma schaut raus und winkt']);
  // 2 Katze im zweiten offenen Fenster
  cat(5 - 3.3, 3.8 + 2.7 + 0.45, -5.5, FIXED_COATS.Biscat, 0.2);
  marks.push([2, new THREE.Vector3(1.7, 3.8 + 2.7 + 1.9, -5.4), 'Katze im Fenster (antippen: miaut)']);
  // 3 Windrad auf dem Dach + Windspiel
  windTurbine(7.6, h2.H + 0.4, -6.6, 1.1);
  marks.push([3, new THREE.Vector3(7.6, h2.H + 3.9, -6.6), 'Windrad dreht sich auf dem Dach']);
  pinwheel(-2.2, 3.8 + 2.7 + 0.53, -5.7);
  // 4 Blumenkästen (sind schon da) – Schmetterling
  const bf = new THREE.Group(); scene.add(bf);
  for (const s of [-1, 1]) { const w = rbox(0.18, 0.02, 0.16, '#ff8fd0', 0.02); at(w, 0, 0, s * 0.09); bf.add(w); }
  updaters.push((t) => { at(bf, -8.3 + Math.sin(t) * 0.6, 3.8 + 2.7 * 1 + 0.9 + Math.sin(t * 3) * 0.2, -5.4); bf.children.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * Math.abs(Math.sin(t * 14)) * 0.9; }); });
  marks.push([4, new THREE.Vector3(-8.3, 3.8 + 2.7 + 1.6, -5.4), 'Blumenkästen, ein Schmetterling flattert']);
  // 5 Wäscheleine auf dem Balkon
  laundry(-5 + 2.3, -5 + 4.3, 3.8 + 2.7 + 0.95, -5.2);
  marks.push([5, new THREE.Vector3(-1.7, 3.8 + 2.7 + 1.5, -5.0), 'Wäsche flattert im Wind']);
  // 6 Rauch aus dem Kamin, Tauben auf dem Dach
  smokePuffs(-2, h1.H + 3.2, -8.2);
  for (let i = 0; i < 3; i++) { const b = bird('#9aa0ad'); at(b, -8 + i * 0.7, h1.H + 0.65, -5.8); b.rotation.y = rr(-0.6, 0.6); scene.add(b); }
  marks.push([6, new THREE.Vector3(-7.3, h1.H + 1.6, -5.8), 'Tauben auf dem Dach (antippen: fliegen auf)']);
  // 7 Busch: Vogel fliegt heraus
  const b1 = bush(-9, -3.4, 0.9);
  const flyer = bird('#c0703a'); scene.add(flyer);
  updaters.push((t) => { const k = (t * 0.35) % 1; at(flyer, -9 + k * 4, 1.2 + k * 4, -3.2 + k * 1.5); flyer.rotation.z = 0.35; flyer.userData.flap(t); });
  updaters.at(-1)(0.9);
  const leaves = []; for (let i = 0; i < 6; i++) { const l = sphere(0.07, '#5aa845', 6, 4); scene.add(l); leaves.push([l, rr(-0.6, 0.6), rr(0.6, 1.4)]); }
  updaters.push((t) => leaves.forEach(([l, dx, h]) => at(l, -9 + dx, 1.2 + h * 0.6, -3.0)));
  marks.push([7, new THREE.Vector3(-9, 2.6, -3.0), 'Busch antippen: ein Vogel fliegt raus']);
  // 8 Baum mit Eichhörnchen
  tree(8.5, 7.8, 0.95);
  const sq = new THREE.Group(); at(sq, 8.5, 1.7, 8.05); scene.add(sq);
  sq.add(at(sphere(0.16, '#c0602a', 10, 8), 0, 0, 0)); sq.add(at(sphere(0.11, '#c0602a', 10, 8), 0, 0.2, 0.06));
  const tail = sphere(0.14, '#d0703a', 10, 8); tail.scale.set(0.8, 1.6, 0.8); at(tail, 0, 0.1, -0.17); sq.add(tail);
  marks.push([8, new THREE.Vector3(8.5, 2.6, 8.1), 'Eichhörnchen klettert den Baum hoch']);
  // 9 Bank mit Opa, Briefträgerin
  bench(-1.5, 7.3, 'grandpa');
  const post = randomPerson('woman'); at(post.group, 2.6, 0.18, 5.2); post.group.rotation.y = -0.6; scene.add(post.group);
  const bag = rbox(0.5, 0.45, 0.25, '#ffd23f', 0.06); at(bag, 2.9, 1.0, 5.45); scene.add(bag);
  marks.push([9, new THREE.Vector3(2.6, 2.7, 5.2), 'Immer andere Leute unterwegs (z. B. Briefträgerin)']);
  // 10 Klingel/Briefkasten antippen
  marks.push([10, new THREE.Vector3(9.3, 1.6, -6.0), 'Briefkästen und Klingeln antippen']);
  lamp(-5.5, 3.7);
  return { cam: [4.5, 10, 33], look: [4.5, 8.2, -4] };
}

// ---------- Bus und Zug ----------
function landscapeGround() {
  const g = tbox(120, 0.1, 60, 'grass', '#8fcf6a', 4, 0.02, 'xz'); at(g, 0, -0.05, 0); scene.add(g);
  const road = tbox(120, 0.12, 4.6, 'asphalt', '#5c6170', 3, 0.04, 'xz'); at(road, 0, 0, 0); scene.add(road);
  for (let x = -40; x < 40; x += 4) scene.add(at(rbox(1.8, 0.02, 0.16, '#f2f2f2', 0.01), x, 0.07, 0));
  for (const x of [-16, -9, 9, 16]) tree(x, -5, 0.9);
  for (const x of [-12, 12]) bush(x, -3.6, 0.8);
}
function trackGround() {
  const g = tbox(120, 0.1, 60, 'grass', '#8fcf6a', 4, 0.02, 'xz'); at(g, 0, -0.05, 0); scene.add(g);
  const bed = tbox(120, 0.2, 3.4, 'cobble', '#b4aa9c', 1, 0.04, 'xz'); at(bed, 0, 0.05, 0); scene.add(bed);
  for (let x = -40; x < 40; x += 0.8) scene.add(at(tbox(0.3, 0.1, 2.6, 'wood', '#7a5a3c', 1, 0.02), x, 0.2, 0));
  for (const z of [-0.75, 0.75]) scene.add(at(rbox(120, 0.12, 0.1, '#8a8f98', 0.02), 0, 0.3, z));
  for (const x of [-16, -9, 9, 16]) tree(x, -5.5, 0.9);
}

// Neue Fahrzeuge: Glasflächen mit Blick hinein, Sitze, Fahrgäste von Brust bis Kopf sichtbar
function seatedPeople(group, xs, baseY, z, opt = {}) {
  xs.forEach((x, i) => {
    if (opt.empty && opt.empty.includes(i)) return;
    const kind = opt.kinds?.[i];
    if (kind === 'cat') { const c = new Cat('x', pk(Object.values(FIXED_COATS)) , () => []); c.group.scale.setScalar(0.7); at(c.group, x, baseY + 0.6, z); c.group.rotation.y = 0.4; group.add(c.group); return; }
    if (kind === 'dog') { const icon = iconSprite('🐕', 0.8); at(icon, x, baseY + 1.0, z + 0.2); group.add(icon); return; }
    const p = randomPerson(kind);
    p.setPose('sit'); p.update(0.016, 0);
    const child = p.age === 'child';
    at(p.group, x, baseY + (child ? 0.2 : 0), z); p.group.rotation.y = opt.face ?? 0.35;
    group.add(p.group);
  });
}
function newBus() {
  const g = new THREE.Group();
  const Y = '#ffc93c';
  g.add(at(rbox(7.0, 1.3, 2.4, Y, 0.25), 0, 1.15, 0));                 // unten
  g.add(at(rbox(7.0, 0.45, 2.4, Y, 0.22), 0, 3.15, 0));                // Dach
  g.add(at(rbox(7.05, 0.28, 2.45, '#3c8ce8', 0.1), 0, 0.85, 0));        // Streifen
  g.add(at(rbox(6.6, 0.25, 2.0, '#ffffff', 0.08), 0, 3.42, 0));         // Dachaufbau
  // Innenraum: Rückwand, Boden, Sitze
  g.add(at(rbox(6.8, 1.4, 0.05, '#fff3d6', 0.02), 0, 2.4, -1.12));
  for (let i = 0; i < 4; i++) { g.add(at(rbox(0.7, 0.9, 0.18, '#3c8ce8', 0.08), -2.6 + i * 1.15, 2.25, -0.45)); }
  seatedPeople(g, [-2.5, -1.35, -0.2, 0.95], 1.0, -0.05, { kinds: [null, 'cat', 'girl', null] });
  // Fahrerin vorne
  const drv = randomPerson('woman'); drv.setPose('sit'); drv.update(0.016, 0); at(drv.group, 3.0, 1.0, -0.4); drv.group.rotation.y = Math.PI / 2; g.add(drv.group);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 16), mat('#2b2b33')); at(wheel, 3.3, 2.0, -0.2); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.5; g.add(wheel);
  // Fensterstreben und Glas (leicht getönt, man sieht hinein)
  for (const x of [-3.45, -2.3, -1.15, 0, 1.15, 2.3, 3.45]) g.add(at(rbox(0.14, 1.35, 2.42, Y, 0.04), x, 2.45, 0));
  for (let i = 0; i < 6; i++) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.16, roughness: 0.05 })), -2.88 + i * 1.15, 2.45, 1.21));
  // Glanzstreifen auf den Fenstern
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 })); s.rotation.z = -0.4; at(s, -2.75 + i * 1.15, 2.45, 1.22); g.add(s); }
  // Front
  g.add(at(rbox(0.05, 1.3, 2.0, '#cfefff', 0.04, { transparent: true, opacity: 0.4 }), 3.52, 2.45, 0));
  for (const z of [-0.8, 0.8]) g.add(at(sphere(0.17, mat('#fff7cf', { emissive: '#ffe9a0', emissiveIntensity: 0.5 }), 10, 8), 3.52, 1.05, z));
  g.add(at(rbox(0.1, 0.4, 0.1, '#2b2b33', 0.03), 3.7, 2.6, 1.3));      // Spiegel
  // Tür mit Falt-Glas
  g.add(at(rbox(0.9, 2.2, 0.06, '#5d6a78', 0.03), 2.0, 1.6, 1.21));
  for (const dx of [-0.22, 0.22]) g.add(at(rbox(0.36, 1.9, 0.04, '#cfefff', 0.03, { transparent: true, opacity: 0.45 }), 2.0 + dx, 1.65, 1.24));
  // Zielanzeige
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.35), new THREE.MeshBasicMaterial({ color: '#1f1f26' })); at(disp, -0.6, 3.15, 1.215); g.add(disp);
  const txt = iconSprite('🐄', 0.38); at(txt, -1.6, 3.15, 1.26); g.add(txt);
  for (let i = 0; i < 9; i++) g.add(at(rbox(0.12, 0.16, 0.01, '#ffb020', 0.01), -1.2 + i * 0.22, 3.15, 1.23));
  for (const x of [-2.3, 2.3]) for (const z of [-1.15, 1.15]) {
    const w = cyl(0.5, 0.5, 0.34, '#2b2b33', 18); w.rotation.x = Math.PI / 2; at(w, x, 0.5, z); g.add(w);
    const rim = cyl(0.25, 0.25, 0.36, '#d0d5dc', 14); rim.rotation.x = Math.PI / 2; at(rim, x, 0.5, z); g.add(rim);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function newTrainCar(col, kinds) {
  const g = new THREE.Group(); const L = 6.4;
  g.add(at(rbox(L, 1.2, 2.4, col, 0.2), 0, 1.25, 0));
  g.add(at(rbox(L, 0.5, 2.4, col, 0.22), 0, 3.25, 0));
  g.add(at(rbox(L + 0.05, 0.16, 2.45, '#ffffff', 0.05), 0, 1.9, 0));
  g.add(at(rbox(L - 0.2, 1.3, 0.05, '#f1e6cf', 0.02), 0, 2.5, -1.12));
  g.add(at(rbox(L - 0.4, 0.08, 0.5, '#9aa0a6', 0.02), 0, 3.0, -0.8));   // Gepäckablage
  const lug = rbox(0.6, 0.35, 0.4, '#3c8ce8', 0.06); at(lug, -1.5, 3.2, -0.8); g.add(lug);
  const lug2 = rbox(0.5, 0.3, 0.4, '#e85a8a', 0.06); at(lug2, 1.7, 3.2, -0.8); g.add(lug2);
  for (let i = 0; i < 5; i++) g.add(at(rbox(0.6, 1.0, 0.2, '#2f8f6a', 0.08), -2.4 + i * 1.2, 2.35, -0.45));
  seatedPeople(g, [-2.35, -1.15, 0.05, 1.25, 2.45], 1.1, -0.05, { kinds });
  for (const x of [-3.1, -1.8, -0.6, 0.6, 1.8, 3.1]) g.add(at(rbox(0.18, 1.3, 2.42, col, 0.04), x, 2.55, 0));
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3 })); s.rotation.z = -0.4; at(s, -2.3 + i * 1.2, 2.55, 1.22); g.add(s); }
  for (const dx of [-2.2, 2.2]) for (const z of [-0.85, 0.85]) { const w = cyl(0.38, 0.38, 0.22, '#3b3b42', 14); w.rotation.x = Math.PI / 2; at(w, dx, 0.6, z); g.add(w); }
  g.add(at(rbox(L - 0.6, 0.25, 1.8, '#3b3b42', 0.04), 0, 0.55, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function newLoco(col) {
  const g = new THREE.Group();
  g.add(at(rbox(5.0, 2.6, 2.4, col, 0.3), 0, 1.95, 0));
  g.add(at(rbox(5.05, 0.16, 2.45, '#ffffff', 0.05), 0, 1.9, 0));
  g.add(at(rbox(0.06, 1.0, 2.0, '#cfefff', 0.04, { transparent: true, opacity: 0.5 }), 2.53, 2.65, 0));
  g.add(at(rbox(1.0, 0.9, 0.05, '#cfefff', 0.04, { transparent: true, opacity: 0.4 }), 1.6, 2.65, 1.22));
  const drv = randomPerson('man'); drv.setPose('sit'); drv.update(0.016, 0); at(drv.group, 1.6, 1.35, 0.2); drv.group.rotation.y = 0.9; g.add(drv.group);
  for (const z of [-0.8, 0.8]) g.add(at(sphere(0.18, mat('#fff7cf', { emissive: '#ffe9a0', emissiveIntensity: 0.5 }), 10, 8), 2.54, 1.25, z));
  g.add(at(rbox(1.8, 0.12, 0.06, '#2b2b33', 0.02), 0, 3.6, 0));
  g.add(at(rbox(0.06, 0.6, 0.06, '#2b2b33', 0.02), -0.6, 3.35, 0)); g.add(at(rbox(0.06, 0.6, 0.06, '#2b2b33', 0.02), 0.6, 3.35, 0));
  for (const dx of [-1.6, 1.6]) for (const z of [-0.85, 0.85]) { const w = cyl(0.42, 0.42, 0.22, '#3b3b42', 14); w.rotation.x = Math.PI / 2; at(w, dx, 0.6, z); g.add(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function label(text, v) { marks.push([text, v, null]); }

function sceneBus() {
  landscapeGround();
  const old = makeBus(); at(old, -4.6, 0.05, -0.6); scene.add(old);
  const nb = newBus(); at(nb, 4.6, 0.05, 0.6); scene.add(nb);
  label('heute', new THREE.Vector3(-4.6, 4.2, -0.6)); label('neu: Fahrgäste, Fahrerin, Zielanzeige', new THREE.Vector3(4.6, 4.6, 0.6));
  return { cam: [0.3, 4.8, 18.5], look: [0.3, 2.0, 0] };
}
function sceneTrain() {
  trackGround();
    const loco = newLoco('#e8463c'); at(loco, 7.2, 0.3, 0); scene.add(loco);
  const c1 = newTrainCar('#e8463c', ['grandma', 'boy', 'dog', 'woman', 'girl2']); at(c1, 0.6, 0.3, 0); scene.add(c1);
  const c2 = newTrainCar('#e8463c', ['man', 'cat', 'girl', 'grandpa', null]); at(c2, -6.0, 0.3, 0); scene.add(c2);
  label('neu: Leute sitzen sichtbar am Fenster, jedes Mal andere', new THREE.Vector3(0.5, 4.3, 0));
  return { cam: [1.2, 5.2, 20], look: [1.2, 2.1, 0] };
}

const NAMES = { a: 'A · Klötzchen glatt', b: 'B · Bilderbuch', c: 'C · Wie echt' };
const SUB = { a: 'wie heute, nur mehr Details', b: 'weiche, selbst gemalte Oberflächen', c: 'Ziegel, Pflaster, Dachziegel kräftig' };
let cfg;
if (SCENE === 'street') cfg = sceneStreet();
else if (SCENE === 'life') cfg = sceneLife();
else if (SCENE === 'bus') cfg = sceneBus();
else cfg = sceneTrain();
const tag = document.getElementById('tag'); if (Q.has('notag')) tag.style.display = 'none';
if (SCENE === 'street') tag.innerHTML = NAMES[V] + '<small>' + SUB[V] + '</small>';
else if (SCENE === 'life') tag.innerHTML = 'Lebendige Details<small>Stil ' + NAMES[V] + '</small>';
else tag.innerHTML = (SCENE === 'bus' ? 'Bus' : 'Zug') + '<small>Stil ' + NAMES[V] + '</small>';

// Kamera wie im Spiel (Hochkant: weiter weg)
function placeCamera() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const portrait = w < h;
  const VIEWS = { facade: [[-1.5, 7.5, 8.5], [-1.5, 6.2, -6]], ground: [[-2, 5.5, 9.5], [-2, 0, 1.2]], roof: [[1.5, 19.5, 3], [1.5, 15.8, -7.5]] };
  if (VIEWS[Q.get('view')]) { const [c, l] = VIEWS[Q.get('view')]; camera.position.set(...c); camera.lookAt(...l); }
  else if (cfg.cam) {
    const k = portrait ? 1.9 : 1;
    camera.position.set(cfg.cam[0], cfg.cam[1] + (portrait ? 4 : 0), cfg.cam[2] * k);
    camera.lookAt(...cfg.look);
  } else {
    const a = w / h;
    const dist = (cfg.dist || 1) * (a < 1 ? 1.7 : a < 1.4 ? 1.25 : a > 1.9 ? 0.82 : 1);
    camera.position.set(cfg.camX, (cfg.camY || 13) * dist, 21 * dist);
    camera.lookAt(cfg.camX, cfg.lookY, -2.5);
  }
  camera.updateProjectionMatrix();
}
addEventListener('resize', placeCamera); placeCamera();

const T0 = Number(Q.get('t') || 1.2);
function drawMarks() {
  document.querySelectorAll('.mark,.cap,#legend').forEach(e => e.remove());
  const legend = [];
  for (const [n, v, txt] of marks) {
    const p = v.clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * innerWidth, y = (-p.y * 0.5 + 0.5) * innerHeight;
    const el = document.createElement('div');
    if (txt === null) { el.className = 'cap'; el.textContent = n; }
    else { el.className = 'mark'; el.textContent = n; legend.push(`<div><b>${n}</b>${txt}</div>`); }
    el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
  }
  if (legend.length && !Q.has('nolegend')) { const L = document.createElement('div'); L.id = 'legend'; L.innerHTML = legend.join(''); document.body.appendChild(L); }
}
let start = performance.now();
function frame() {
  const t = Q.has('still') ? T0 : T0 + (performance.now() - start) / 1000;
  updaters.forEach(u => u(t));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
updaters.forEach(u => u(T0));
renderer.render(scene, camera);
drawMarks();
window.__ready = true;
frame();
