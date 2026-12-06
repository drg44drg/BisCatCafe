// Bausteine für den Spielzeug-Look: abgerundete Klötze, glänzende Farben,
// Emoji-Bilder als 3D-Schilder.
import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...opts }));
  }
  return matCache.get(key);
}

const geoCache = new Map();
export function rboxGeo(w, h, d, r = 0.08) {
  const key = [w, h, d, r].join(',');
  if (!geoCache.has(key)) geoCache.set(key, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)));
  return geoCache.get(key);
}

// Eigene (nicht zwischengespeicherte) Geometrien und Materialien eines Objekts freigeben,
// z. B. von Figuren, die nur kurz gebraucht werden. Geteilte Teile aus mat()/rboxGeo() bleiben.
export function disposeOwned(obj) {
  const sharedG = new Set(geoCache.values()), sharedM = new Set(matCache.values());
  const geos = new Set(), mats = new Set();
  obj.traverse(o => {
    if (o.geometry && !sharedG.has(o.geometry)) geos.add(o.geometry);
    [].concat(o.material || []).forEach(m => { if (!sharedM.has(m)) mats.add(m); });
  });
  geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose());
}

export function rbox(w, h, d, color, r = 0.08, opts) {
  const m = new THREE.Mesh(rboxGeo(w, h, d, r), typeof color === 'string' || typeof color === 'number' ? mat(color, opts) : color);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function sphere(r, color, ws = 20, hs = 14) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), typeof color === 'string' ? mat(color) : color);
  m.castShadow = true;
  return m;
}

export function cyl(rt, rb, h, color, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color) : color);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function at(obj, x, y, z) { obj.position.set(x, y, z); return obj; }

// ---------- Emoji als Textur ----------
const KNOEDEL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<ellipse cx="50" cy="72" rx="44" ry="16" fill="#fff" stroke="#ddd" stroke-width="3"/>
<ellipse cx="50" cy="70" rx="34" ry="10" fill="#8a4b22"/>
<circle cx="36" cy="54" r="19" fill="#f2deb0" stroke="#d9bf86" stroke-width="2"/>
<circle cx="63" cy="52" r="20" fill="#f5e3b8" stroke="#d9bf86" stroke-width="2"/>
<circle cx="30" cy="47" r="5" fill="#fff" opacity=".7"/><circle cx="57" cy="45" r="5" fill="#fff" opacity=".7"/>
<path d="M20 62 Q35 70 50 62 Q66 70 82 62" stroke="#7a3d17" stroke-width="7" fill="none" stroke-linecap="round"/>
<circle cx="44" cy="40" r="2.5" fill="#4b8b2f"/><circle cx="68" cy="38" r="2.5" fill="#4b8b2f"/>
</svg>`;
export const SVG_ICONS = { knoedel: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(KNOEDEL_SVG) };

// HTML für ein Symbol (Emoji oder eigenes Bild)
export function iconHTML(icon) {
  if (icon.startsWith('svg:')) return `<img class="icon-img" src="${SVG_ICONS[icon.slice(4)]}" alt="">`;
  return `<span class="emoji">${icon}</span>`;
}

const texCache = new Map();
export function iconTexture(icon) {
  if (texCache.has(icon)) return texCache.get(icon);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (icon.startsWith('svg:')) {
    const img = new Image();
    img.onload = () => { g.drawImage(img, 4, 4, 120, 120); tex.needsUpdate = true; };
    img.src = SVG_ICONS[icon.slice(4)];
  } else {
    g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(icon, 64, 70);
  }
  texCache.set(icon, tex);
  return tex;
}

export function iconSprite(icon, size = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(icon), transparent: true, depthWrite: false }));
  s.scale.set(size, size, size);
  return s;
}

// Schild mit Text (Ladennamen)
export function signTexture(text, { bg = '#fff', fg = '#333', w = 512, h = 128, font = 'bold 64px "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif', icon = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  roundRect(g, 4, 4, w - 8, h - 8, h * 0.3); g.fill();
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = (icon ? icon + ' ' : '') + text;
  // lange Namen etwas kleiner schreiben, damit nichts abgeschnitten wird
  const fit = (w - 40) / g.measureText(label).width;
  if (fit < 1) g.font = font.replace(/(\d+)px/, (m, n) => Math.floor(n * fit) + 'px');
  g.fillText(label, w / 2, h / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function rand(a, b) { return a + Math.random() * (b - a); }
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
export function angleLerp(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// Drei Antworten zum Antippen. Die richtige steht mal links, mal in der
// Mitte, mal rechts (nie immer an derselben Stelle).
export function answerChoices(total) {
  let pos = Math.floor(Math.random() * 3);
  if (total - pos < 1) pos = total - 1;          // keine 0 oder Minuszahlen
  const step = Math.random() < 0.5 ? 1 : 2;
  const out = [0, 1, 2].map(i => total + (i - pos) * step);
  if (out[0] < 1) return [0, 1, 2].map(i => total + (i - pos));
  return out;
}
