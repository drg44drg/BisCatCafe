// Selbst gemalte Oberflächen im Stil "Bilderbuch" (Lukas, 6.12.2026):
// weicher Putz, Pflaster, Asphalt mit Körnung, Dachschindeln, Ziegel, Holz, spiegelndes Glas.
// Alles wird beim Start auf kleine Canvas-Bilder gemalt: nichts zum Herunterladen, lizenzfrei.
import * as THREE from './vendor/three.module.min.js';
import { rbox, rboxGeo } from './toy.js';

// fester Zufall, damit die Welt bei jedem Start gleich aussieht
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);

function shade(hex, f) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + f)));
  return c;
}
// Farben fürs Canvas im sRGB-Raum ausgeben (THREE.Color rechnet intern linear)
const css = (c, a = 1) => { const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return `rgba(${Math.round(o.r * 255)},${Math.round(o.g * 255)},${Math.round(o.b * 255)},${a})`; };
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function speckle(g, S, n, col, a, r0 = 0.6, r1 = 1.6) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(r0, r1), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

const PAINT = {
  plaster(g, S, col) {
    g.fillStyle = css(shade(col, 0)); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 14; i++) {
      const cx = rnd() * S, cy = rnd() * S, R = rr(30, 90), c = shade(col, rr(-0.025, 0.02));
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, css(c, 0.7)); gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
    speckle(g, S, 1600, css(shade(col, -0.15)), 0.14); speckle(g, S, 1200, '#ffffff', 0.16);
  },
  brick(g, S, col) {
    g.fillStyle = '#e8e0d2'; g.fillRect(0, 0, S, S);
    const bh = 16, bw = 48;
    for (let row = 0; row < S / bh; row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
      g.fillStyle = css(shade(col, rr(-0.07, 0.06))); rrect(g, x + 1.5, row * bh + 1.5, bw - 3, bh - 3, 3); g.fill();
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, row * bh + 2.5, bw - 7, 2);
    }
    speckle(g, S, 1200, '#000', 0.12);
  },
  blocks(g, S, col) {
    g.fillStyle = css(shade(col, -0.1)); g.fillRect(0, 0, S, S);
    for (let row = 0; row < 4; row++) for (let x = -(row % 2) * 64; x < S; x += 128) {
      g.fillStyle = css(shade(col, rr(-0.03, 0.03))); rrect(g, x + 3, row * 64 + 3, 122, 58, 6); g.fill();
    }
    speckle(g, S, 1500, css(shade(col, -0.2)), 0.2);
  },
  cobble(g, S, col) {
    const n = 6, s = S / n;
    g.fillStyle = css(shade(col, -0.08)); g.fillRect(0, 0, S, S);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const off = (y % 2) * s / 2;
      g.fillStyle = css(shade(col, rr(-0.05, 0.04)));
      rrect(g, (x * s + off) % S, y * s + 2, s - 4, s - 4, s * 0.2); g.fill();
      if (x === n - 1 && off) { rrect(g, off - s + 2, y * s + 2, s - 4, s - 4, s * 0.2); g.fill(); }
    }
    speckle(g, S, 900, '#fff', 0.12);
  },
  asphalt(g, S, col) {
    g.fillStyle = css(shade(col, 0)); g.fillRect(0, 0, S, S);
    speckle(g, S, 2500, '#000', 0.15, 0.4, 1.1); speckle(g, S, 1200, '#fff', 0.1, 0.4, 1.0);
  },
  tiles(g, S, col) {
    g.fillStyle = css(shade(col, -0.15)); g.fillRect(0, 0, S, S);
    const w = 32, h = 24;
    for (let row = -1; row < S / h + 1; row++) for (let x = -(row % 2) * w / 2; x < S + w; x += w) {
      g.fillStyle = css(shade(col, rr(-0.04, 0.04)));
      g.beginPath(); g.moveTo(x, row * h); g.lineTo(x + w - 2, row * h); g.lineTo(x + w - 2, row * h + h * 0.6);
      g.quadraticCurveTo(x + w / 2 - 1, row * h + h * 1.25, x, row * h + h * 0.6); g.closePath(); g.fill();
    }
  },
  wood(g, S, col) {
    g.fillStyle = css(shade(col, 0)); g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 32) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, S); }
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = rnd() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-6, 6), S / 3, x + rr(-6, 6), S * 2 / 3, x, S); g.stroke(); }
  },
  grass(g, S, col) {
    g.fillStyle = css(shade(col, 0)); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 10; i++) {
      const cx = rnd() * S, cy = rnd() * S, R = rr(30, 80), c = shade(col, rr(-0.05, 0.04));
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, css(c, 0.8)); gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    }
    // Grashalme als kleine Striche
    g.lineWidth = 1.6; g.lineCap = 'round';
    for (let i = 0; i < 700; i++) {
      const x = rnd() * S, y = rnd() * S, h = rr(3, 7);
      g.strokeStyle = css(shade(col, rr(-0.14, 0.1)), 0.7);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y - h); g.stroke();
    }
    // ein paar Gänseblümchen
    for (let i = 0; i < 10; i++) { const x = rnd() * S, y = rnd() * S; g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 1.8, 0, 7); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); }
  },
  gravel(g, S, col) {
    g.fillStyle = css(shade(col, 0)); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { g.fillStyle = css(shade(col, rr(-0.12, 0.08))); g.beginPath(); g.ellipse(rnd() * S, rnd() * S, rr(1.5, 3.5), rr(1.2, 2.6), rnd() * 3, 0, 7); g.fill(); }
    speckle(g, S, 600, '#fff', 0.2);
  },
  glass(g, S) {
    const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#d9f0ff'); gr.addColorStop(0.55, '#8ec7ea'); gr.addColorStop(1, '#5d8fb5');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(S * 0.15, S); g.lineTo(S * 0.45, 0); g.lineTo(S * 0.6, 0); g.lineTo(S * 0.3, S); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(S * 0.5, S); g.lineTo(S * 0.75, 0); g.lineTo(S * 0.8, 0); g.lineTo(S * 0.55, S); g.fill();
  },
};
const SIZE = { wood: 128, glass: 128 };

// Grundbild je Art und Farbe (einmal gemalt, danach wiederverwendet)
const srcCache = new Map();
function baseTexture(kind, col) {
  const key = kind + (kind === 'glass' ? '' : col);
  if (!srcCache.has(key)) {
    const S = SIZE[kind] || 256;
    const c = document.createElement('canvas'); c.width = c.height = S;
    PAINT[kind](c.getContext('2d'), S, col);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    srcCache.set(key, t);
  }
  return srcCache.get(key);
}

// Material je Art, Farbe und Wiederholung (gleiche Teile teilen sich ein Material)
const matCache = new Map();
export function texMat(kind, col, rx = 1, ry = 1) {
  rx = Math.max(1, Math.round(rx * 2) / 2); ry = Math.max(1, Math.round(ry * 2) / 2);
  const key = [kind, col, rx, ry].join('|');
  if (!matCache.has(key)) {
    const t = baseTexture(kind, col).clone(); t.repeat.set(rx, ry); t.needsUpdate = true;
    matCache.set(key, new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'glass' ? 0.15 : 0.85 }));
  }
  return matCache.get(key);
}

// Klotz mit Oberfläche. scale = wie groß ein Muster-Bild in der Welt ist;
// front 'xz' für Flächen, die man von oben sieht (Straße, Gehweg).
export function tbox(w, h, d, kind, col, scale = 2, r = 0.08, front = 'xy') {
  if (!PAINT[kind]) return rbox(w, h, d, col, r);
  const [a, b] = front === 'xz' ? [w, d] : [w, h];
  const m = new THREE.Mesh(rboxGeo(w, h, d, r), texMat(kind, col, a / scale, b / scale));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Boden als eine einzige Fläche mit Muster (statt vieler Kacheln: viel weniger Arbeit fürs iPad)
export function groundPlane(w, d, kind, col, scale = 3) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), texMat(kind, col, w / scale, d / scale));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
