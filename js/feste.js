// Feste: im Dezember wird es weihnachtlich. Auf der Straße Lichterketten, ein Christbaum und Schnee,
// im Café ein kleiner Baum und ein Adventskalender mit 24 Türchen (jeden Tag eins, verpasste darf man
// nachholen). Im ⚙ abschaltbar. Später kommen weitere Feste (Ostern ...) dazu.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, signTexture } from './toy.js';
import { sfx, sayQueue } from './audio.js';
import { t, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// welches Fest gerade ist ('xmas' oder null)
export function festNow(p) {
  if (p?.festOff) return null;
  const d = new Date();
  return d.getMonth() === 11 ? 'xmas' : null;
}

const BALLS = ['#e8463c', '#ffd23f', '#3c8ce8', '#ffffff', '#e85aa8'];
const GIFTS = ['🧸', '🍪', '🎈', '⭐', '🐟', '🧶', '🍬', '🎁', '🔔', '🦌', '⛄', '🕯️', '🍎', '🥨', '🧦', '🎄', '🐱', '🐶', '🎵', '🌟', '❄️', '🍫', '🛷', '👼'];

export function xmasTree(scale = 1) {
  const g = new THREE.Group();
  g.add(at(cyl(0.18, 0.22, 0.6, '#8a5a3a', 8), 0, 0.3, 0));
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.1 - i * 0.28, 1.1, 14), new THREE.MeshStandardMaterial({ color: '#2f8f4a' }));
    at(c, 0, 0.9 + i * 0.62, 0); g.add(c);
  }
  for (let i = 0; i < 14; i++) {
    const y = 0.7 + Math.random() * 1.7, r = (1.0 - (y - 0.6) * 0.4), a = i * 2.4;
    const b = sphere(0.08, BALLS[i % BALLS.length], 8, 6); b.material = b.material.clone(); b.material.emissive = new THREE.Color(BALLS[i % BALLS.length]); b.material.emissiveIntensity = 0.25;
    at(b, Math.cos(a) * r * 0.85, y, Math.sin(a) * r * 0.85); g.add(b);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb21e', emissiveIntensity: 0.6 }));
  at(star, 0, 2.55, 0); g.add(star);
  g.scale.setScalar(scale);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// fallender Schnee als Punktwolke rund um die Kamera
export class Snow {
  constructor(scene, n = 400, area = 40) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rand(-area, area); pos[i * 3 + 1] = rand(0, 14); pos[i * 3 + 2] = rand(-12, 12); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
    this.points.raycast = () => {};
    this.area = area; scene.add(this.points);
  }
  update(dt, cx) {
    const a = this.points.geometry.attributes.position, p = a.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] -= dt * (0.9 + (i % 7) * 0.08); p[i] += Math.sin(p[i + 1] + i) * dt * 0.2;
      if (p[i + 1] < 0) { p[i + 1] = 14; p[i] = cx + rand(-this.area, this.area); }
    }
    this.points.position.x = 0;
    a.needsUpdate = true;
  }
  remove() { this.points.parent?.remove(this.points); }
}

// Lichterkette entlang der Häuserfront (x0..x1) in Höhe y
export function lightString(x0, x1, y, z) {
  const g = new THREE.Group();
  const n = Math.round((x1 - x0) / 0.7);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, sag = Math.sin((i % 6) / 6 * Math.PI) * 0.25;
    const c = BALLS[i % 4];
    const b = sphere(0.09, c, 6, 5); b.material = new THREE.MeshBasicMaterial({ color: c });
    at(b, x, y - sag, z); g.add(b);
  }
  return g;
}

// Adventskalender als Wandbild (antippen öffnet den Kalender)
export function adventBoard() {
  const g = new THREE.Group();
  g.add(at(rbox(1.8, 1.4, 0.08, '#b8323c', 0.05), 0, 0, 0));
  for (let i = 0; i < 24; i++) g.add(at(rbox(0.22, 0.2, 0.04, i % 3 === 0 ? '#ffd23f' : '#fff6e6', 0.02), -0.7 + (i % 6) * 0.28, 0.5 - Math.floor(i / 6) * 0.3, 0.06));
  g.traverse(o => { if (o.isMesh) o.userData.advent = true; });
  return g;
}

export function openAdvent(app) {
  const p = app.profile, ui = app.ui;
  const now = new Date(), year = now.getFullYear(), today = now.getMonth() === 11 ? now.getDate() : 0;
  if (!p.advent || p.advent.year !== year) p.advent = { year, opened: [] };
  const box = h('div', 'panel advent-panel');
  const title = h('div', 'advent-title', '🎄 '); title.appendChild(wordEl('fest.advent')); box.appendChild(title);
  const grid = h('div', 'advent-grid');
  // Türchen in gemischter Reihenfolge, aber jeden Abend gleich
  const order = Array.from({ length: 24 }, (_, i) => i + 1).sort((a, b) => ((a * 7) % 24) - ((b * 7) % 24));
  for (const day of order) {
    const open = p.advent.opened.includes(day);
    const d = h('button', 'advent-door' + (open ? ' open' : '') + (day > today ? ' later' : '') + (day === today && !open ? ' today' : ''), open ? GIFTS[day - 1] : String(day));
    onTap(d, () => {
      if (day > today) { sfx.boing(); d.classList.remove('hop'); void d.offsetWidth; d.classList.add('hop'); return; }
      if (p.advent.opened.includes(day)) { sfx.pop(); return; }
      p.advent.opened.push(day);
      p.coins += 1; ui.setCoins(p.coins); ui.flyCoins?.(1);
      app.saveProfile();
      d.classList.add('open'); d.classList.remove('today'); d.textContent = GIFTS[day - 1];
      sfx.chime(); ui.confetti(d, ['⭐', '❄️', GIFTS[day - 1]]);
      sayQueue(t('fest.door'));
    });
    grid.appendChild(d);
  }
  box.appendChild(grid);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
}
