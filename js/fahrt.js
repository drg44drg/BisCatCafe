// Fahrt über Land: mit dem Bus direkt zum Bauernhof, oder mit dem Bus zum Bahnhof und
// dort in den Zug umsteigen. Unterwegs: Bäume, Kühe, ein Fluss mit Brücke, ein Storch im Nest.
// Man muss nichts tun, nur schauen (ca. 20 Sekunden). Mit ⏩ geht es schneller.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, mat, at, rand, pick, signTexture, disposeOwned } from './toy.js';
import { sfx, chat, say } from './audio.js';
import { t, wordEl } from './i18n.js';
import { Person } from './people.js';
import { familyPeople, makePerson, randomColors } from './familie.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Glasscheibe mit leichtem Glanzstreifen: man sieht hindurch auf die Fahrgäste
const glassMat = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false });
const glareMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, depthWrite: false });
function pane(g, x, y, z, w, hgt) {
  g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), glassMat), x, y, z));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.12, hgt * 0.95), glareMat); s.rotation.z = -0.4; at(s, x + w * 0.15, y, z + 0.01); g.add(s);
}
function wheel(g, x, z, r, w) {
  const tire = cyl(r, r, w, '#2b2b33', 18); tire.rotation.x = Math.PI / 2; at(tire, x, r, z); g.add(tire);
  const rim = cyl(r * 0.5, r * 0.5, w + 0.02, '#d0d5dc', 14); rim.rotation.x = Math.PI / 2; at(rim, x, r, z); g.add(rim);
}
function lamp(g, x, y, z) { g.add(at(sphere(0.16, mat('#fff7cf', { emissive: '#ffe9a0', emissiveIntensity: 0.5 }), 10, 8), x, y, z)); }

// Bus (Überarbeitung Paket 3): Glasfenster, Sitze, Fahrerin, Zielanzeige mit Bild, Felgen.
// Maße und Sitzplätze wie vorher (Fahrgäste sitzen bei z 0.3 und -0.45, Brüstung bis 1.35).
export function makeBus(dest = '🚌') {
  const g = new THREE.Group();
  const Y = '#ffc93c';
  g.add(at(rbox(6.0, 0.85, 2.3, Y, 0.25), 0, 0.93, 0));                 // unten
  g.add(at(rbox(6.0, 0.4, 2.3, Y, 0.2), 0, 2.75, 0));                   // Dach
  g.add(at(rbox(5.4, 0.22, 1.8, '#ffffff', 0.08), -0.2, 3.05, 0));      // Dachaufbau
  g.add(at(rbox(6.05, 0.3, 2.35, '#3c8ce8', 0.1), 0, 0.75, 0));         // Streifen
  g.add(at(rbox(5.8, 1.25, 0.05, '#fff3d6', 0.02), 0, 1.95, -1.1));    // Innenwand hinten
  for (const x of [-2.3, -1.1, 0.1, 1.3]) g.add(at(rbox(0.75, 0.85, 0.16, '#3c8ce8', 0.08), x, 1.75, -0.85));   // Sitzlehnen
  for (const x of [-2.9, -1.72, -0.67, 0.38, 1.43, 2.9]) g.add(at(rbox(0.16, 1.2, 2.3, Y, 0.04), x, 1.95, 0));
  for (const [x, w] of [[-2.3, 1.0], [-1.2, 0.9], [-0.15, 0.9], [0.9, 0.9]]) pane(g, x, 1.95, 1.16, w, 1.1);
  // Front: Windschutzscheibe, Scheinwerfer, Spiegel
  g.add(at(rbox(0.05, 1.0, 1.9, '#cfefff', 0.05, { transparent: true, opacity: 0.4 }), 3.01, 2.0, 0));
  for (const z of [-0.75, 0.75]) lamp(g, 3.02, 0.95, z);
  g.add(at(rbox(0.08, 0.35, 0.08, '#2b2b33', 0.03), 3.15, 2.3, 1.25));
  // Tür mit Glas vorne
  g.add(at(rbox(0.8, 1.6, 0.05, '#5d6a78', 0.03), 2.15, 1.35, 1.17));
  for (const dx of [-0.19, 0.19]) g.add(at(rbox(0.32, 1.3, 0.04, '#cfefff', 0.03, { transparent: true, opacity: 0.45 }), 2.15 + dx, 1.45, 1.2));
  // Fahrerin mit Lenkrad
  const drv = new Person({ look: pick(['woman', 'man']), age: 'adult', colors: randomColors() });
  drv.setPose('sit'); drv.sitHeight = 1.05; drv.update?.(0.016, 0);
  drv.group.position.set(2.45, 0.05, -0.45); drv.group.rotation.y = Math.PI / 2; g.add(drv.group);
  const wh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 16), mat('#2b2b33')); wh.rotation.y = Math.PI / 2; wh.rotation.x = 0.5; at(wh, 2.8, 1.75, -0.45); g.add(wh);
  // Zielanzeige mit Bild (vorne und an der Seite)
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), new THREE.MeshBasicMaterial({ map: signTexture(dest + ' 1', { bg: '#2b2b33', fg: '#ffb020' }), transparent: true }));
  disp.rotation.y = Math.PI / 2; at(disp, 3.03, 2.6, 0); g.add(disp);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.32), new THREE.MeshBasicMaterial({ map: signTexture(dest + ' 1', { bg: '#2b2b33', fg: '#ffb020' }), transparent: true }));
  at(side, -0.6, 2.75, 1.16); g.add(side);
  for (const x of [-1.9, 1.9]) for (const z of [-1.1, 1.1]) wheel(g, x, z, 0.45, 0.3);
  g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  g.userData.driver = drv;
  return g;
}

// Zug (Überarbeitung Paket 3): Lok mit Lokführer, Wagen mit Glas, Sitzlehnen, Gepäckablage und Koffern.
// Wagen bei x 0 und x -5.2, Lok bei x 5; Fahrgäste sitzen wie vorher bei z 0.3 und -0.45.
export function makeTrain() {
  const g = new THREE.Group();
  const col = '#e8463c';
  // Lok: hinten Maschinenraum, vorne offenes Führerhaus mit Glas, damit man den Lokführer sieht
  g.add(at(rbox(4.2, 1.2, 2.2, col, 0.25), 5.0, 1.1, 0));
  g.add(at(rbox(2.4, 1.1, 2.2, col, 0.2), 4.1, 2.2, 0));
  g.add(at(rbox(1.9, 0.25, 2.25, col, 0.1), 6.15, 2.75, 0));
  for (const x of [5.3, 7.0]) g.add(at(rbox(0.14, 1.0, 2.2, col, 0.03), x, 2.2, 0));
  g.add(at(rbox(4.25, 0.18, 2.25, '#ffffff', 0.05), 5.0, 1.55, 0));
  g.add(at(rbox(0.05, 0.85, 1.9, '#cfefff', 0.04, { transparent: true, opacity: 0.35 }), 7.08, 2.2, 0));
  pane(g, 6.15, 2.2, 1.11, 1.5, 0.85);
  const drv = new Person({ look: pick(['man', 'woman']), age: 'adult', colors: randomColors() });
  drv.setPose('sit'); drv.sitHeight = 1.25; drv.update?.(0.016, 0);
  drv.group.position.set(6.2, 0.05, 0.1); drv.group.rotation.y = 0.9; g.add(drv.group);
  g.add(at(rbox(1.6, 0.1, 0.06, '#2b2b33', 0.02), 4.1, 3.0, 0));
  for (const dx of [-0.6, 0.6]) g.add(at(rbox(0.06, 0.3, 0.06, '#2b2b33', 0.02), 4.1 + dx, 2.85, 0));
  for (const z of [-0.65, 0.65]) lamp(g, 7.12, 0.95, z);
  for (const dx of [-1.3, 1.3]) for (const z of [-0.9, 0.9]) wheel(g, 5.0 + dx, z, 0.38, 0.2);
  // Wagen
  const car = (x) => {
    const L = 5.0;
    g.add(at(rbox(L, 0.7, 2.2, col, 0.15), x, 0.85, 0));
    g.add(at(rbox(L, 0.4, 2.2, col, 0.15), x, 2.8, 0));
    g.add(at(rbox(L, 0.16, 2.25, '#ffffff', 0.05), x, 1.25, 0));
    g.add(at(rbox(L - 0.2, 1.4, 0.05, '#f1e6cf', 0.02), x, 1.9, -1.05));     // Innenwand
    for (let i = 0; i < 4; i++) g.add(at(rbox(0.7, 0.8, 0.16, '#2f8f6a', 0.08), x - 1.8 + i * 1.2, 1.65, -0.8));   // Sitzlehnen
    g.add(at(rbox(L - 0.4, 0.06, 0.45, '#9aa0a6', 0.02), x, 2.45, -0.8));   // Gepäckablage
    g.add(at(rbox(0.55, 0.3, 0.38, pick(['#3c8ce8', '#e85a8a', '#ffd23f', '#45b860']), 0.06), x - 1.2, 2.63, -0.8));
    g.add(at(rbox(0.45, 0.26, 0.38, pick(['#9a7ec8', '#ff8f3c', '#3c8ce8']), 0.06), x + 1.1, 2.61, -0.8));
    for (let i = 0; i <= 4; i++) g.add(at(rbox(0.18, 1.4, 2.2, col, 0.03), x - L / 2 + 0.1 + i * (L - 0.2) / 4, 1.9, 0));
    for (let i = 0; i < 4; i++) pane(g, x - 1.8 + i * 1.2, 1.9, 1.11, 0.95, 1.15);
    g.add(at(rbox(L - 0.6, 0.22, 1.8, '#3b3b42', 0.04), x, 0.45, 0));
    for (const dx of [-1.5, 1.5]) for (const z of [-0.9, 0.9]) wheel(g, x + dx, z, 0.35, 0.2);
  };
  car(0); car(-5.2);
  g.add(at(rbox(0.3, 0.2, 0.2, '#3b3b42', 0.04), 2.65, 0.6, 0));    // Kupplungen
  g.add(at(rbox(0.3, 0.2, 0.2, '#3b3b42', 0.04), -2.6, 0.6, 0));
  g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  return g;
}

function makeCow() {
  const g = new THREE.Group();
  const body = rbox(1.4, 0.8, 0.7, '#ffffff', 0.25); at(body, 0, 0.9, 0); g.add(body);
  for (const [x, z] of [[-0.3, 0.36], [0.35, -0.36], [0.1, 0.36]]) g.add(at(rbox(0.35, 0.3, 0.02, '#2b2b33', 0.05), x, 1.0, z));
  g.add(at(rbox(0.5, 0.5, 0.45, '#ffffff', 0.15), 0.85, 1.15, 0));
  g.add(at(rbox(0.3, 0.25, 0.4, '#ffb3c6', 0.1), 1.12, 1.05, 0));
  for (const z of [-0.15, 0.15]) g.add(at(cyl(0.03, 0.05, 0.18, '#e6ddd0', 6), 0.85, 1.48, z));
  for (const [x, z] of [[-0.5, -0.25], [-0.5, 0.25], [0.5, -0.25], [0.5, 0.25]]) g.add(at(cyl(0.09, 0.09, 0.55, '#ffffff', 6), x, 0.3, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export { makeCow };

const LEN = 220;   // so lang ist die Strecke

export class Fahrt {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bfe6ff');
    this.scene.fog = new THREE.Fog('#bfe6ff', 40, 110);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#9fc78a', 1.7));
    const sun = new THREE.DirectionalLight('#fff4e0', 2.0); sun.position.set(10, 20, 12); this.scene.add(sun);
    this.buildLand();
    this.bus = makeBus(); this.train = makeTrain();
    this.scene.add(this.bus, this.train);
    this.bus.userData.item = true; this.train.userData.item = true;   // antippbar beim Umsteigen
  }

  // lange Landschaft: Wiesen, Hügel, Bäume, Kühe, Fluss mit Brücke, Storchennest, Bahnhof
  buildLand() {
    const s = this.scene;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 120, 120), new THREE.MeshStandardMaterial({ color: '#9fd38a' }));
    ground.rotation.x = -Math.PI / 2; at(ground, LEN / 2, 0, 0); s.add(ground);
    s.add(at(rbox(LEN + 100, 0.06, 3.2, '#6b7280', 0.02), LEN / 2, 0.03, 2.0));         // Straße
    s.add(at(rbox(LEN + 100, 0.08, 2.4, '#b8a89a', 0.02), LEN / 2, 0.04, -3.0));        // Gleisbett
    for (const z of [-3.5, -2.5]) s.add(at(rbox(LEN + 100, 0.1, 0.12, '#8a8f98', 0.02), LEN / 2, 0.12, z));
    for (let x = -40; x < LEN + 50; x += 1.2) s.add(at(rbox(0.25, 0.06, 1.8, '#8a5a3a', 0.01), x, 0.08, -3.0));
    for (let x = -40; x < LEN + 50; x += 6) s.add(at(rbox(1.6, 0.02, 0.15, '#ffffff', 0.01), x, 0.07, 2.0));
    // Hügel hinten
    for (let x = -30; x < LEN + 60; x += 22) { const hl = sphere(rand(10, 16), pick(['#8fca7a', '#86c070', '#a0d690']), 16, 10); hl.scale.y = 0.35; at(hl, x, 0, -28 - rand(0, 8)); s.add(hl); }
    // Bäume und Felder
    for (let x = -30; x < LEN + 50; x += rand(5, 9)) {
      const z = pick([-8, -10, -13, 7, 9]);
      s.add(at(cyl(0.2, 0.25, 1.6, '#8a5a3a', 8), x, 0.8, z));
      for (let i = 0; i < 3; i++) s.add(at(sphere(0.9, pick(['#45b860', '#3f9a52', '#5cc26e']), 12, 8), x + rand(-0.3, 0.3), 2.0 + i * 0.4, z));
    }
    for (let x = 20; x < LEN; x += 55) for (let r = 0; r < 6; r++) s.add(at(rbox(12, 0.15, 0.6, pick(['#e0c060', '#c9a84a']), 0.02), x, 0.08, -16 - r * 1.4));
    // Kühe auf der Weide
    for (const [x, z, ry] of [[30, 7, 0.4], [34, 9, -0.6], [80, -8, 2.6], [140, 8, 0.2], [146, 10, 3.0]]) { const c = makeCow(); c.rotation.y = ry; at(c, x, 0, z); s.add(c); }
    for (let x = 24; x < 40; x += 2) s.add(at(rbox(0.1, 0.9, 0.1, '#c98b4a', 0.02), x, 0.45, 5.5));
    s.add(at(rbox(16, 0.08, 0.08, '#c98b4a', 0.02), 32, 0.75, 5.5));
    // Fluss mit Brücke
    const RX = 100;
    s.add(at(rbox(8, 0.05, 120, '#7cc4f0', 0.02), RX, 0.05, 0));
    s.add(at(rbox(9, 0.4, 3.6, '#b8a89a', 0.05), RX, 0.3, 2.0));
    s.add(at(rbox(9, 0.4, 2.6, '#9aa0a6', 0.05), RX, 0.3, -3.0));
    for (const z of [3.8, 0.2, -1.6, -4.4]) s.add(at(rbox(9, 0.5, 0.1, '#8a5a3a', 0.02), RX, 0.75, z));
    for (let i = 0; i < 3; i++) { const duck = sphere(0.25, '#ffffff', 8, 6); at(duck, RX + rand(-2, 2), 0.15, -12 - i * 3); s.add(duck); }
    // ein See am Ende der Strecke, mit Segelbooten
    s.add(at(rbox(70, 0.05, 30, '#6fbfe8', 0.02), LEN - 5, 0.04, -26));
    s.add(at(rbox(70, 0.06, 2.0, '#f1dca8', 0.02), LEN - 5, 0.05, -10.6));
    for (const [bx, bz, c] of [[LEN - 20, -20, '#ffffff'], [LEN, -28, '#ffd23f'], [LEN + 14, -18, '#ff8fc8']]) {
      s.add(at(rbox(1.8, 0.4, 0.7, '#f4f1ea', 0.12), bx, 0.25, bz));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 3), new THREE.MeshStandardMaterial({ color: c })); at(sail, bx, 1.8, bz); s.add(sail);
    }
    // Riesenrad des Freizeitparks in der Ferne
    const wheel = new THREE.Group(); at(wheel, LEN - 30, 9, -48); s.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.25, 6, 32), new THREE.MeshStandardMaterial({ color: '#ffffff' })); wheel.add(rim);
    for (let i = 0; i < 8; i++) { const sp = rbox(0.15, 14, 0.15, '#ffffff', 0.02); sp.rotation.z = i * Math.PI / 8; wheel.add(sp); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; wheel.add(at(rbox(1.2, 1.0, 1.0, ['#e8463c', '#3c8ce8', '#ffc93c', '#45b860'][i % 4], 0.2), Math.cos(a) * 7, Math.sin(a) * 7 - 0.6, 0)); }
    for (const sx of [-1, 1]) { const leg = rbox(0.4, 11, 0.4, '#8a8f98', 0.05); leg.rotation.z = sx * 0.3; at(leg, sx * 1.6, -4.5, 0); wheel.add(leg); }
    this.funWheel = wheel;
    // Storchennest auf einem Mast
    const SX = 160;
    s.add(at(cyl(0.15, 0.15, 6, '#8a8f98', 8), SX, 3, -7));
    s.add(at(cyl(1.0, 0.8, 0.5, '#a0603a', 12), SX, 6.2, -7));
    const stork = new THREE.Group(); at(stork, SX, 6.5, -7); s.add(stork);
    stork.add(at(sphere(0.35, '#ffffff', 10, 8), 0, 0.4, 0));
    stork.add(at(rbox(0.5, 0.15, 0.4, '#2b2b33', 0.05), -0.25, 0.45, 0));
    stork.add(at(cyl(0.05, 0.06, 0.6, '#ffffff', 6), 0.25, 0.85, 0));
    stork.add(at(sphere(0.15, '#ffffff', 8, 6), 0.3, 1.15, 0));
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#e8463c' })); beak.rotation.z = -Math.PI / 2; at(beak, 0.6, 1.12, 0); stork.add(beak);
    for (const z of [-0.1, 0.1]) stork.add(at(cyl(0.025, 0.025, 0.5, '#e8463c', 5), 0, 0.05, z));
    this.stork = stork;
    // Bahnhof in der Mitte der Strecke
    const BX = 60;
    s.add(at(rbox(16, 0.6, 2.4, '#d8cfc2', 0.05), BX, 0.3, -5.5));
    s.add(at(rbox(18, 0.3, 1.8, '#d8cfc2', 0.05), BX, 0.15, -0.8));   // Umsteige-Bahnsteig zwischen Bus und Zug
    s.add(at(rbox(18, 0.05, 0.2, '#ffd23f', 0.02), BX, 0.31, -1.55));  // gelbe Linie
    const hall = new THREE.Group(); at(hall, BX, 0, -8.5); s.add(hall);
    hall.add(at(rbox(10, 4, 3, '#f4ead2', 0.1), 0, 2, 0));
    hall.add(at(rbox(10.6, 0.6, 3.6, '#b8503c', 0.1), 0, 4.2, 0));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshStandardMaterial({ map: signTexture(t('ride.station'), { bg: '#ffffff', fg: '#3c8ce8', icon: '🚉' }), transparent: true }));
    at(sign, 0, 3.3, 1.52); hall.add(sign);
    s.add(at(cyl(0.6, 0.6, 0.1, '#ffffff', 16), BX + 5, 3.2, -5.2));
    this.stationX = BX;
    // Bushaltestellen-Schild am Anfang
    s.add(at(cyl(0.06, 0.06, 2.6, '#8a8f98', 6), 0, 1.3, 4.2));
    const hs = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ map: signTexture('H', { bg: '#ffd23f', fg: '#2f8f4a', w: 128, h: 128 }) }));
    at(hs, 0, 2.7, 4.25); s.add(hs);
  }

  // app.ride = { via: 'bus' | 'train' | 'trainonly', to: 'farm' | 'lake' | 'street' }
  // 'trainonly': Zug direkt zwischen Bauernhof und See, ohne Umsteigen
  // Hinfahrt (zum Hof) fährt nach rechts, Rückfahrt (in die Stadt) nach links.
  // Mit Umsteigen: am Bahnhof steigen alle aus, und man tippt selbst auf Zug bzw. Bus (er wartet immer).
  enter() {
    const r = this.app.ride || { via: 'bus', to: 'farm' };
    this.ride = r;
    this.t = 0; this.speed = 1;
    this.dir = r.to === 'street' ? -1 : 1;
    this.party = this.app.party;
    this.party.group.visible = true;
    const toFarm = this.dir > 0;
    // Startfahrzeug und Positionen (Stadt-Ende bei x 0, Bahnhof bei stationX, Hof-Ende bei LEN)
    const only = r.via === 'trainonly';
    this.first = only || (r.via === 'train' && !toFarm) ? this.train : this.bus;
    this.second = r.via === 'train' ? (toFarm ? this.train : this.bus) : null;
    this.bus.visible = !only;
    this.train.visible = r.via !== 'bus';
    this.bus.scale.x = this.dir; this.train.scale.x = this.dir;
    const S = this.stationX;
    if (only) {
      this.train.position.set(S + 20, 0, -3.0); this.bus.position.set(-40, 0, 2.0);
    } else if (r.via === 'train') {
      if (toFarm) { this.bus.position.set(-6, 0, 2.0); this.train.position.set(S - 6, 0, -3.0); }
      else { this.train.position.set(LEN + 6, 0, -3.0); this.bus.position.set(S - 14, 0, 2.0); }
    } else {
      this.bus.position.set(toFarm ? -6 : LEN - 4, 0, 2.0);
    }
    this.phase = 'go1';
    this.clearPassengers();
    this.addPassengers(this.first);
    if (this.second) this.addPassengers(this.second);
    this.sit(this.first);
    this.app.ui.showHud(true);
    // ⏩ schneller
    this.ff = h('button', 'round-btn ride-ff', '⏩');
    onTap(this.ff, () => { sfx.tap(); this.speed = this.speed > 1 ? 1 : 3; this.ff.classList.toggle('on', this.speed > 1); });
    document.body.appendChild(this.ff);
    const tag = h('div', 'ride-tag');
    const tkey = { lake: 'ride.tolake', fun: 'ride.tofun', fest: 'ride.tofest', farm: 'ride.tofarm' }[r.to] || 'ride.tocity';
    tag.appendChild(wordEl(tkey, { cls: 'small' }));
    tag.insertAdjacentText('afterbegin', { lake: '⛵ ', fun: '🎡 ', fest: '🎪 ', farm: '🚜 ' }[r.to] || '🏙️ ');
    document.body.appendChild(tag); this.tag = tag;
    sfx.honk();
    chat(t(tkey));
    this.camX = this.first.position.x;
    this.startWeather();
  }

  // Andere Fahrgäste: bei jeder Fahrt zufällig andere Leute (manchmal jemand aus der Familie)
  addPassengers(vehicle) {
    const seats = vehicle === this.train
      ? [[1.6, 0.3], [0.4, -0.45], [-5.2 - 1.8, 0.3], [-5.2 - 0.6, 0.3], [-5.2 + 0.6, 0.3], [-5.2 + 1.8, 0.3], [-5.2, -0.45]]
      : [[-2.3, 0.3], [1.3, 0.3], [-0.5, -0.45], [0.7, -0.45]];
    // Plätze der eigenen Figuren (auch Begleitung aus der Familie) bleiben frei
    const base = vehicle === this.train ? -0.8 : -1.1;
    const own = this.party.members.map((m, i) => base + i * 1.2);
    const open = seats.filter(([x, z]) => !(Math.abs(z - 0.3) < 0.1 && own.some(ox => Math.abs(ox - x) < 0.9)));
    const fam = familyPeople(this.app);
    const n = Math.floor(rand(2, Math.min(5, open.length) + 0.99));
    const free = [...open].sort(() => Math.random() - 0.5).slice(0, n);
    for (const [x, z] of free) {
      let person;
      if (fam.length && Math.random() < 0.25) person = makePerson(pick(fam));
      else {
        const look = pick(['woman', 'man', 'grandma', 'grandpa', 'girl', 'boy', 'girl2', 'boy2']);
        person = new Person({ look, age: ['girl', 'boy', 'girl2', 'boy2'].includes(look) ? 'child' : 'adult', colors: randomColors() });
      }
      person.setPose('sit'); person.sitHeight = vehicle === this.train ? 0.95 : 1.05;
      person.group.position.set(x, 0.05, z);
      person.group.rotation.y = Math.random() < 0.3 ? 0.5 : 0;
      vehicle.add(person.group);
      this.passengers.push(person);
    }
  }

  clearPassengers() {
    (this.passengers || []).forEach(p => { p.group.parent?.remove(p.group); disposeOwned(p.group); });
    this.passengers = [];
  }

  // Figuren sitzen am Fenster
  sit(vehicle) {
    const P = this.party;
    vehicle.add(P.group);
    P.members.forEach((m, i) => {
      m.stop?.(); m.setPose('sit'); m.sitHeight = vehicle === this.train ? 0.95 : 1.05;
      m.position.set((vehicle === this.train ? -0.8 : -1.1) + i * 1.2, 0, 0.3);   // gleiche Plätze wie in addPassengers
      m.facing = m.targetFacing = 0; m.group.rotation.y = 0;
    });
  }

  // Umsteigen: alle stehen auf dem Bahnsteig, Knopf "Einsteigen" (oder Fahrzeug antippen)
  getOut() {
    const P = this.party;
    this.scene.add(P.group);
    P.group.scale.set(1, 1, 1);
    const S = this.stationX;
    P.members.forEach((m, i) => {
      m.sitHeight = undefined; m.setPose('stand');
      m.position.set(S - 3 + i * 1.0, 0.3, -0.6);
      m.facing = m.targetFacing = 0; m.group.rotation.y = 0;
    });
    const next = this.second === this.train ? 'train' : 'bus';
    this.second.visible = true;
    const b = h('button', 'big-btn ride-board', next === 'train' ? '🚂 ' : '🚌 ');
    b.appendChild(wordEl('ride.board'));
    onTap(b, () => this.board());
    document.body.appendChild(b); this.boardBtn = b;
    sfx.bell();
    say(t(next === 'train' ? 'ride.totrain' : 'ride.tobus'));
  }

  board() {
    if (this.phase !== 'wait') return;
    sfx.pop(); this.boardBtn?.remove(); this.boardBtn = null;
    this.sit(this.second);
    sfx.whistle?.();
    this.phase = 'go2';
  }

  exit() {
    this.ff?.remove(); this.tag?.remove(); this.boardBtn?.remove(); this.boardBtn = null;
    this.stopWeather();
    this.clearPassengers();
    this.party.members.forEach(m => { m.sitHeight = undefined; m.setPose('stand'); });
    this.scene.remove(this.party.group);
    this.party.group.parent?.remove(this.party.group);
  }

  // Zug oder Bus antippen = einsteigen
  onTap(hit) {
    if (this.phase !== 'wait' || !hit?.object) return;
    let o = hit.object; while (o && o !== this.second) o = o.parent;
    if (o === this.second) this.board();
  }

  update(dt, time) {
    const d = dt * this.speed, dir = this.dir;
    this.t += d;
    const V = 9, S = this.stationX;
    const toFarm = dir > 0;
    if (this.phase === 'go1') {
      const veh = this.first;
      const v = veh === this.train ? V * 1.3 : V;
      if (this.second) {
        // bis zum Bahnhof
        const target = veh === this.bus ? S - 14 : S + 1;
        veh.position.x += dir * v * d;
        if ((veh.position.x - target) * dir >= 0) { veh.position.x = target; this.phase = 'wait'; this.getOut(); }
      } else {
        veh.position.x += dir * v * d;
        if (toFarm ? veh.position.x > LEN - 10 : veh.position.x < -6) this.arrive();
      }
    } else if (this.phase === 'go2') {
      const veh = this.second;
      veh.position.x += dir * (veh === this.train ? V * 1.3 : V) * d;
      if (toFarm ? veh.position.x > LEN - 10 : veh.position.x < -6) this.arrive();
      // das erste Fahrzeug fährt langsam weiter und verschwindet
      this.first.position.x += dir * V * 0.6 * d;
    }
    const veh = this.phase === 'go2' ? this.second : this.phase === 'wait' ? null : this.first;
    this.party.update(dt, time);
    (this.passengers || []).forEach(p => p.update(dt, time));
    if (this.phase !== 'wait') this.party.members.forEach(m => { m.position.y = 0.05; });
    if (this.stork) this.stork.rotation.y = Math.sin(time * 0.5) * 0.4;
    if (this.funWheel) this.funWheel.rotation.z = time * 0.12;
    const fx = veh ? veh.position.x + 3 * dir : S - 2;
    this.camX += (fx - this.camX) * Math.min(1, dt * 3);
    const portrait = this.camera.aspect < 1;
    this.camera.position.set(this.camX, portrait ? 9 : 6.5, portrait ? 24 : 17);
    this.camera.lookAt(this.camX, 1.5, -1);
    this.updateWeather(dt, time);
  }

  // ---------- Wetter und Vögel: bei jeder Fahrt eine freundliche Stimmung ----------
  startWeather() {
    this.stopWeather();
    const s = this.scene;
    const mood = pick(['sun', 'clouds', 'rain']);
    this.mood = mood;
    const W = this.weather = { objs: [], clouds: [], birds: [], mood };
    const add = (o) => { s.add(o); W.objs.push(o); return o; };
    const sky = { sun: '#bfe6ff', clouds: '#d6e4ee', rain: '#b9c7d3' }[mood];
    s.background = new THREE.Color(sky); s.fog.color = new THREE.Color(sky);
    // Sonne (bei Regen versteckt, kommt danach für den Regenbogen)
    const sun = new THREE.Group();
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe066' })));
    for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.2), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); const a = i / 10 * Math.PI * 2; r.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 0); r.rotation.z = a + Math.PI / 2; sun.add(r); }
    sun.visible = mood !== 'rain';
    W.sun = add(sun);
    // Wolken
    const nClouds = { sun: 4, clouds: 12, rain: 14 }[mood];
    const ccol = mood === 'rain' ? '#9aa6b2' : '#ffffff';
    for (let i = 0; i < nClouds; i++) {
      const c = new THREE.Group();
      for (let k = 0; k < 4; k++) c.add(at(new THREE.Mesh(new THREE.SphereGeometry(rand(1.6, 2.6), 12, 8), new THREE.MeshStandardMaterial({ color: ccol, roughness: 1 })), k * 2 - 3, rand(-0.4, 0.6), rand(-0.5, 0.5)));
      c.userData.off = rand(-40, 40); c.userData.y = rand(13, 19); c.userData.z = rand(-45, -25); c.userData.v = rand(0.4, 1.2);
      W.clouds.push(add(c));
    }
    // Regen: Tropfen als Punkte um die Kamera, dazu Tropfen an der Scheibe
    if (mood === 'rain') {
      const N = 700, pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { pos[i * 3] = rand(-30, 30); pos[i * 3 + 1] = rand(0, 20); pos[i * 3 + 2] = rand(-20, 12); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      W.rain = add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#5b8fd6', size: 0.18 })));
      const drops = h('div', 'ride-drops');
      for (let i = 0; i < 14; i++) { const dEl = h('span', 'ride-drop'); dEl.style.left = rand(2, 98) + '%'; dEl.style.animationDelay = rand(0, 3) + 's'; dEl.style.animationDuration = rand(2, 4) + 's'; drops.appendChild(dEl); }
      document.body.appendChild(drops); W.drops = drops;
      // Regenbogen erscheint, wenn der Regen aufhört
      const bow = new THREE.Group();
      ['#e8463c', '#ff8f3c', '#ffd23f', '#45b860', '#3c8ce8', '#9a7ec8'].forEach((col, i) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(26 - i * 1.1, 0.55, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0 }));
        bow.add(m);
      });
      bow.visible = false;
      W.bow = add(bow);
    }
    // Vögel fliegen vorbei
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Group();
      const col = '#3b3b42';
      b.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: col })));
      const wl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: col })); wl.position.x = -0.35;
      const wr = wl.clone(); wr.position.x = 0.35;
      const pl = new THREE.Group(); pl.add(wl); const pr = new THREE.Group(); pr.add(wr);
      b.add(pl, pr); b.userData.wings = [pl, pr];
      b.userData.off = rand(-25, 25); b.userData.y = rand(6, 11); b.userData.z = rand(-14, -4); b.userData.v = rand(2.5, 4.5); b.userData.ph = rand(0, 6);
      b.rotation.y = Math.PI / 2;
      W.birds.push(add(b));
    }
  }

  updateWeather(dt, time) {
    const W = this.weather;
    if (!W) return;
    const cx = this.camX;
    if (W.sun) W.sun.position.set(cx + 18, 22, -60);
    if (W.sun) W.sun.rotation.z = time * 0.1;
    for (const c of W.clouds) { c.userData.off += c.userData.v * dt; if (c.userData.off > 45) c.userData.off = -45; c.position.set(cx + c.userData.off, c.userData.y, c.userData.z); }
    for (const b of W.birds) {
      b.userData.off += b.userData.v * dt;
      if (b.userData.off > 30) { b.userData.off = -30; b.userData.y = rand(6, 11); }
      b.position.set(cx + b.userData.off, b.userData.y + Math.sin(time * 1.5 + b.userData.ph) * 0.5, b.userData.z);
      const f = Math.sin(time * 10 + b.userData.ph) * 0.6;
      b.userData.wings[0].rotation.z = f; b.userData.wings[1].rotation.z = -f;
    }
    if (W.rain) {
      // Regen hört nach etwa 8 Sekunden auf, dann kommen Sonne und Regenbogen
      const raining = this.t < 8;
      W.rain.visible = raining;
      if (W.drops) W.drops.style.opacity = raining ? '1' : '0';
      if (raining) {
        const pos = W.rain.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - 18 * dt; if (y < 0) y = 20; pos.setY(i, y); }
        pos.needsUpdate = true;
        W.rain.position.x = cx;
      } else if (!W.cleared) {
        W.cleared = true;
        W.sun.visible = true;
        this.scene.background = new THREE.Color('#c9e6f7'); this.scene.fog.color = new THREE.Color('#c9e6f7');
        W.clouds.forEach(c => c.children.forEach(m => m.material.color.set('#ffffff')));
        W.bow.visible = true;
      }
      if (W.bow?.visible) {
        W.bow.position.set(cx - 6, 0, -55);
        W.bow.children.forEach(m => { m.material.opacity = Math.min(0.75, m.material.opacity + dt * 0.25); });
      }
    }
  }

  stopWeather() {
    const W = this.weather;
    if (!W) return;
    // GPU-Speicher freigeben (geteilte Geometrien/Materialien nur einmal)
    const geos = new Set(), mats = new Set();
    W.objs.forEach(o => {
      o.traverse(x => {
        if (x.geometry) geos.add(x.geometry);
        [].concat(x.material || []).forEach(m => mats.add(m));
      });
      this.scene.remove(o);
    });
    geos.forEach(g => g.dispose()); mats.forEach(m => { m.map?.dispose(); m.dispose(); });
    W.drops?.remove();
    this.weather = null;
  }

  arrive() {
    if (this.arrived === this.t) return;
    if (this.going) return;
    this.going = true;
    sfx.chime();
    setTimeout(() => { this.going = false; this.app.go(this.ride.to, 'ride'); }, 300);
  }
}
