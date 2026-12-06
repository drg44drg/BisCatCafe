// Schwimmhalle an der Straße (entsteht zuerst als Baustelle). Alle tragen hier Badesachen
// (Schwimmshirt mit kurzen Ärmeln und Badehose, nie ohne). Stationen ohne Zeitdruck, je ein Stern:
// Bahnen schwimmen (Bojen mitzählen), Rutsche, Wasserball (Farbe/Rechnung), Tauchen (Ringe zählen)
// und das Seepferdchen-Abzeichen (selbst gezeichnetes Seepferdchen, kein offizielles Abzeichen-Bild).
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { staffPerson } from './familie.js';
import { Person } from './people.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { SportHall } from './sport.js';

const ease = (k) => k * k * (3 - 2 * k);
export const POOL_ROOM = { x0: -20, x1: 20, z0: -10, z1: 10 };
const POOL = { x0: -12, x1: 10, z0: -8.6, z1: -1.4 };
const WATER_Y = -0.15, FLOOR_Y = -1.5;
const LANES = [-7.7, -5.9, -4.1, -2.3];
const BUOYS = [6.2, 2.4, -1.4, -5.2, -9.0];      // Bahnen: Bojen von rechts nach links
const SLIDE = { x: 15.5, z: -5.9 };
const BALLS = { x: -2.5, goalZ: -7.4 };
const DIVE = { x: -8.2 };
const BADGE = { x: -16, z: -9.7 };
const COLS = [
  { id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' },
  { id: 'green', c: '#45b860' }, { id: 'pink', c: '#ff7ab0' },
];
const SWIM_COLS = ['#2f8fd8', '#e8463c', '#ff7ab0', '#45b860', '#9a7ec8', '#ff8f3c', '#1f9e9a'];

function numSprite(n, size = 0.6) {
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

// Selbst gezeichnetes Seepferdchen auf rundem Abzeichen (eigene Form und Farben)
export function drawBadge(c, done = true) {
  const g = c.getContext('2d'), W = c.width, s = W / 256;
  g.clearRect(0, 0, W, W);
  g.save(); g.scale(s, s);
  g.fillStyle = done ? '#ffd23f' : '#e4e0d6'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
  g.fillStyle = done ? '#5dc8ff' : '#cfcac0'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill();
  // Wellen
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 6;
  for (const y of [178, 198]) { g.beginPath(); for (let x = 40; x <= 216; x += 4) g.lineTo(x, y + Math.sin(x / 12) * 5); g.stroke(); }
  // Seepferdchen
  const col = done ? '#ff8f3c' : '#a9a39a';
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  g.lineWidth = 30; g.beginPath(); g.moveTo(132, 82); g.bezierCurveTo(168, 110, 160, 150, 128, 168); g.stroke();   // Bauch
  g.lineWidth = 18; g.beginPath(); g.moveTo(128, 168); g.bezierCurveTo(100, 184, 104, 214, 128, 208); g.bezierCurveTo(142, 204, 138, 190, 126, 192); g.stroke();   // Ringelschwanz
  g.beginPath(); g.ellipse(124, 72, 24, 20, -0.3, 0, 7); g.fill();   // Kopf
  g.lineWidth = 12; g.beginPath(); g.moveTo(106, 80); g.lineTo(82, 90); g.stroke();   // Schnauze
  g.fillStyle = done ? '#ffc93c' : '#cfcac0'; g.beginPath(); g.moveTo(150, 110); g.quadraticCurveTo(182, 112, 160, 140); g.closePath(); g.fill();   // Flosse
  g.fillStyle = '#2b2b33'; g.beginPath(); g.arc(126, 66, 5, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 64, 2, 0, 7); g.fill();
  g.strokeStyle = done ? '#ffd23f' : '#cfcac0'; g.lineWidth = 5;
  for (const [x, y] of [[140, 96], [150, 116], [148, 138]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); }   // Punkte
  // Blasen
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y, r] of [[72, 64, 7], [62, 44, 5], [80, 36, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.restore();
}

function waterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4fb8e8'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { g.beginPath(); const y = Math.random() * 128; for (let x = 0; x <= 128; x += 8) g.lineTo(x, y + Math.sin(x / 10 + i) * 4); g.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

function ringMesh(col) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 18), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
  m.rotation.x = Math.PI / 2;
  return m;
}

export class Schwimmhalle extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#eaf6fb', '#d3ecf7'], accent: '#2f8fd8', street: 'pool', room: POOL_ROOM, doorZ: 6 });
    this.prefix = 'sh.';
    this.helloKey = 'sh.hello';
    this.planId = 'swim';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      lanes: { spot: [11.2, -0.4], watch: [12.4, 0.6], buttons: () => [{ id: 'swim', html: '🏊 ', key: 'sh.swimbtn' }] },
      slide: { spot: [SLIDE.x - 1.4, SLIDE.z + 3.2], watch: [SLIDE.x - 2.6, SLIDE.z + 4.2], buttons: () => [{ id: 'go', html: '🛝 ', key: 'sh.slidebtn' }] },
      balls: { spot: [BALLS.x + 3.2, -0.2], watch: [BALLS.x + 4.2, 0.8], buttons: three },
      dive: { spot: [DIVE.x + 1.2, -0.4], watch: [DIVE.x + 2.4, 0.6], buttons: three },
      badge: { spot: [-14.2, -3.6], watch: [-15.2, -2.2], buttons: () => [{ id: 'step', html: '🌊 ', key: 'sh.jumpbtn' }] },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  goal(type) { return type === 'balls' ? 3 : type === 'lanes' || type === 'dive' ? 2 : 1; }

  build() {
    const s = this.scene;
    const mark = (o, st) => o.traverse(m => { if (m.isMesh) m.userData.station = st; });
    this.flying = [];
    // Boden über dem Becken wegnehmen
    s.children.filter(o => o.userData.floor && o.position.x > POOL.x0 && o.position.x < POOL.x1 && o.position.z > POOL.z0 && o.position.z < POOL.z1).forEach(o => s.remove(o));
    const W = POOL.x1 - POOL.x0, D = POOL.z1 - POOL.z0, cx = (POOL.x0 + POOL.x1) / 2, cz = (POOL.z0 + POOL.z1) / 2;
    // Becken: Boden mit Bahnlinien, Wände, weißer Rand
    const bottom = rbox(W, 0.1, D, '#8fd6f4', 0.02); at(bottom, cx, FLOOR_Y, cz); s.add(bottom);
    for (const z of LANES) s.add(at(rbox(W - 2, 0.02, 0.18, '#2f6fb8', 0.01), cx, FLOOR_Y + 0.06, z));
    for (const [x, z, w, d] of [[cx, POOL.z0, W, 0.1], [cx, POOL.z1, W, 0.1], [POOL.x0, cz, 0.1, D], [POOL.x1, cz, 0.1, D]]) s.add(at(rbox(w, 1.4, d, '#bfe8f8', 0.02), x, FLOOR_Y + 0.7, z));
    for (const [x, z, w, d] of [[cx, POOL.z0 - 0.25, W + 1, 0.5], [cx, POOL.z1 + 0.25, W + 1, 0.5], [POOL.x0 - 0.25, cz, 0.5, D], [POOL.x1 + 0.25, cz, 0.5, D]]) s.add(at(rbox(w, 0.14, d, '#ffffff', 0.04), x, 0.04, z));
    this.waterTex = waterTexture(); this.waterTex.repeat.set(6, 2);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: this.waterTex, transparent: true, opacity: 0.42, roughness: 0.15 }));
    water.rotation.x = -Math.PI / 2; at(water, cx, WATER_Y, cz); water.renderOrder = 2; s.add(water);
    this.grid.blockRect(POOL.x0 - 0.3, POOL.z0 - 0.3, POOL.x1 + 0.3, POOL.z1 + 0.3, 0.1);
    // Bahnleinen aus bunten Kugeln zwischen den Bahnen
    for (let i = 0; i < LANES.length - 1; i++) {
      const z = (LANES[i] + LANES[i + 1]) / 2;
      for (let x = POOL.x0 + 0.4; x < POOL.x1; x += 0.5) s.add(at(sphere(0.09, i % 2 ? '#ffd23f' : '#e8463c', 8, 6), x, WATER_Y + 0.04, z));
    }
    // Startblöcke rechts
    LANES.forEach((z, i) => { const b = rbox(0.7, 0.6, 0.7, '#ffffff', 0.06); at(b, POOL.x1 + 0.6, 0.3, z); s.add(b); const n = rbox(0.5, 0.3, 0.02, '#2f8fd8', 0.02); at(n, POOL.x1 + 0.96, 0.4, z); s.add(n); this.grid.blockRect(POOL.x1 + 0.2, z - 0.4, POOL.x1 + 1.0, z + 0.4, 0); });
    // ----- 1) Bahnen: nummerierte Bojen in der vordersten Bahn -----
    this.buoys = BUOYS.map(x => { const b = new THREE.Group(); at(b, x, WATER_Y + 0.12, LANES[3]); b.add(sphere(0.22, '#ff8f3c', 12, 8)); s.add(b); return b; });
    this.swimBox = new THREE.Group(); s.add(this.swimBox);
    this.swimTilt = new THREE.Group(); this.swimTilt.rotation.x = 1.3; this.swimBox.add(this.swimTilt);
    const lanesHit = rbox(W, 0.05, 1.6, '#000000', 0.01); lanesHit.material.visible = false; at(lanesHit, cx, WATER_Y, LANES[3]); s.add(lanesHit); mark(lanesHit, 'lanes');
    // ----- 2) Rutsche: Leiter rechts, Rutschbahn ins Becken -----
    const sl = new THREE.Group(); s.add(sl);
    for (const z of [SLIDE.z - 0.45, SLIDE.z + 0.45]) sl.add(at(cyl(0.07, 0.07, 4.6, '#c9c9d2', 8), SLIDE.x + 1.2, 2.3, z));
    for (let i = 0; i < 9; i++) sl.add(at(rbox(0.12, 0.08, 0.9, '#c9c9d2', 0.02), SLIDE.x + 1.2, 0.4 + i * 0.48, SLIDE.z));
    sl.add(at(rbox(1.4, 0.15, 1.3, '#ffd23f', 0.04), SLIDE.x + 0.4, 4.3, SLIDE.z));
    this.slidePts = [];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12, x = SLIDE.x - 0.2 - k * 6.6, y = 4.3 - 4.25 * (k * k * (3 - 2 * k)) + 0.05, z = SLIDE.z + Math.sin(k * Math.PI) * 1.2;
      this.slidePts.push(new THREE.Vector3(x, y, z));
    }
    for (let i = 0; i < 12; i++) {
      const a = this.slidePts[i], b = this.slidePts[i + 1], len = a.distanceTo(b);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, len + 0.05, 14, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ff7ab0' : '#ff5d8f', side: THREE.DoubleSide, roughness: 0.4 }));
      seg.position.copy(a).add(b).multiplyScalar(0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      seg.rotateY(Math.PI);
      sl.add(seg);
      if (i % 3 === 1 && a.y > 0.6) sl.add(at(cyl(0.06, 0.06, a.y, '#c9c9d2', 6), a.x, a.y / 2, a.z));
    }
    mark(sl, 'slide');
    this.grid.blockRect(SLIDE.x - 0.2, SLIDE.z - 0.8, SLIDE.x + 1.6, SLIDE.z + 0.8, 0.1);
    this.grid.blockRect(POOL.x1, SLIDE.z - 0.5, SLIDE.x, SLIDE.z + 1.8, 0);
    // ----- 3) Wasserball: schwimmendes Tor hinten, Bälle vorne -----
    const goal = new THREE.Group(); at(goal, BALLS.x, WATER_Y, BALLS.goalZ); s.add(goal);
    for (const x of [-1.1, 1.1]) goal.add(at(cyl(0.07, 0.07, 1.3, '#ffffff', 8), x, 0.65, 0));
    { const m_ = at(cyl(0.07, 0.07, 2.3, '#ffffff', 8), 0, 1.3, 0); m_.rotation.z = Math.PI / 2; goal.add(m_); }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.25), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, side: THREE.DoubleSide })); at(net, 0, 0.65, -0.3); goal.add(net);
    goal.add(at(rbox(2.4, 0.18, 0.4, '#e8463c', 0.06), 0, 0.05, 0));
    this.goal3d = goal;
    mark(goal, 'balls');
    this.ballToys = [];
    this.ball = sphere(0.22, '#ffffff', 12, 8); this.ball.visible = false; s.add(this.ball);
    // ----- 4) Tauchen: Ringe auf dem Beckenboden -----
    this.rings = new THREE.Group(); s.add(this.rings);
    const diveHit = rbox(4, 0.05, D - 0.6, '#000000', 0.01); diveHit.material.visible = false; at(diveHit, DIVE.x, WATER_Y, cz); s.add(diveHit); mark(diveHit, 'dive');
    // ----- 5) Seepferdchen: Abzeichen-Tafel an der Wand -----
    const board = new THREE.Group(); at(board, BADGE.x, 2.6, BADGE.z + 0.15); s.add(board);
    board.add(at(rbox(3.2, 2.6, 0.12, '#2f8fd8', 0.06), 0, 0, 0));
    this.badgeCanvas = document.createElement('canvas'); this.badgeCanvas.width = this.badgeCanvas.height = 256;
    drawBadge(this.badgeCanvas, false);
    this.badgeTex = new THREE.CanvasTexture(this.badgeCanvas); this.badgeTex.colorSpace = THREE.SRGBColorSpace;
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: this.badgeTex, transparent: true, toneMapped: false })); at(bp, 0, 0.1, 0.08); board.add(bp);
    mark(board, 'badge');
    this.badgeRing = ringMesh('#ffd23f'); this.badgeRing.visible = false; s.add(this.badgeRing);
    // ----- Bademeister-Hochsitz vorne rechts, Bänke, Pflanzen, Fenster -----
    const chair = new THREE.Group(); at(chair, 17.5, 0, 1.5); s.add(chair);
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) chair.add(at(cyl(0.06, 0.06, 2.0, '#ffffff', 6), x, 1.0, z));
    chair.add(at(rbox(1.0, 0.12, 1.0, '#e8463c', 0.04), 0, 2.0, 0));
    chair.add(at(rbox(1.0, 0.8, 0.1, '#e8463c', 0.04), 0, 2.4, -0.45));
    this.grid.blockCircle(17.5, 1.5, 0.8);
    for (const x of [-6, 0, 6]) { s.add(at(rbox(2.6, 0.45, 0.6, '#c98b4a', 0.08), x, 0.25, 8.6)); this.grid.blockRect(x - 1.3, 8.3, x + 1.3, 8.9, 0.1); }
    for (const x of [-18, 18]) for (const z of [8.5]) { s.add(at(cyl(0.35, 0.28, 0.6, '#2f8fd8', 10), x, 0.3, z)); for (let i = 0; i < 4; i++) s.add(at(sphere(0.38, '#45b860', 10, 8), x + rand(-0.2, 0.2), 0.9 + i * 0.25, z + rand(-0.2, 0.2))); this.grid.blockCircle(x, z, 0.5); }
    // große Fenster hinten
    for (const x of [-6, 2, 8, 14]) { s.add(at(rbox(3.2, 2.4, 0.1, '#ffffff', 0.04), x, 3.6, POOL_ROOM.z0 + 0.05)); s.add(at(rbox(2.9, 2.1, 0.1, '#bfe8ff', 0.02), x, 3.6, POOL_ROOM.z0 + 0.1)); }
    // Schild über dem Becken
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.7), new THREE.MeshStandardMaterial({ map: signTexture(t('sh.name'), { bg: '#fffdf4', fg: '#2f6fb8', icon: '🏊' }), transparent: true }));
    at(sign, -16, 4.6, POOL_ROOM.z0 + 0.12); s.add(sign);
  }

  onEnter() {
    const app = this.app;
    // alle aus der Gruppe in Badesachen
    this.party.members.forEach((m, i) => m.setSwim(SWIM_COLS[(i * 3 + (app.profile.id || '').length) % SWIM_COLS.length]));
    (this.staff || []).forEach(p => p.group.parent?.remove(p.group));
    const guard = staffPerson(app); guard.setSwim('#e8463c');
    guard.position.set(17.5, 2.05, 1.5); guard.facing = guard.targetFacing = -Math.PI * 0.75; guard.setPose('sit'); guard.sitHeight = 0.6;
    this.scene.add(guard.group);
    this.staff = [guard];
    // ein paar Leute schwimmen in den hinteren Bahnen
    this.swimmers = [];
    for (let i = 0; i < 3; i++) {
      const adult = Math.random() < 0.6;
      const p = new Person({ look: pick(adult ? ['woman', 'man', 'grandma', 'grandpa'] : ['girl', 'boy']), age: adult ? 'adult' : 'child' });
      p.setSwim(pick(SWIM_COLS)); p.setPose('swim');
      const box = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.x = 1.3; box.add(tilt); tilt.add(p.group); this.scene.add(box);
      box.userData = { lane: LANES[i], ph: rand(0, 1), sp: rand(0.025, 0.04) };
      this.swimmers.push({ p, box });
    }
    this.showBadge();
    this.addLabels([
      ['🏊', 'sh.lanes', 8, 2.2, LANES[3], 'lanes'],
      ['🛝', 'sh.slide', SLIDE.x, 5.6, SLIDE.z, 'slide'],
      ['🏐', 'sh.balls', BALLS.x, 2.6, BALLS.goalZ + 0.4, 'balls'],
      ['🤿', 'sh.dive', DIVE.x, 1.6, -3.2, 'dive'],
      ['🐴', 'sh.badge', BADGE.x, 4.4, BADGE.z + 0.4, 'badge'],
    ]);
  }

  exit() {
    super.exit();
    this.party?.members.forEach(m => m.setSwim(null));
    this.swimmers?.forEach(s => this.scene.remove(s.box)); this.swimmers = [];
  }

  showBadge() {
    drawBadge(this.badgeCanvas, !!this.app.profile?.swimBadge);
    this.badgeTex.needsUpdate = true;
  }

  // Figur ins Wasser legen (Bauchlage) bzw. wieder heraus
  intoWater(m, x, z, dirY) {
    m.stop(); this.swimTilt.add(m.group);
    m.position.set(0, 0, 0); m.facing = m.targetFacing = 0; m.group.rotation.set(0, 0, 0);
    m.setPose('swim');
    this.swimBox.position.set(x, WATER_Y + 0.05, z); this.swimBox.rotation.set(0, dirY, 0);
    this.swimTilt.rotation.x = 1.3;
  }

  splash(x, z, n = 10) {
    sfx.splash ? sfx.splash() : sfx.boing();
    for (let i = 0; i < n; i++) {
      const d = sphere(0.07, '#dff4ff', 6, 4); d.position.set(x, WATER_Y + 0.1, z); this.scene.add(d); this.flying.push(d);
      const vx = rand(-1.2, 1.2), vz = rand(-1.2, 1.2), vy = rand(2, 3.5);
      this.tween(0.6, (k) => { d.position.set(x + vx * k * 0.6, WATER_Y + 0.1 + vy * k * 0.6 - 4.9 * (k * 0.6) ** 2, z + vz * k * 0.6); }, () => d.parent?.remove(d));
    }
  }

  // Sprung vom Rand ins Wasser (Bogen), danach liegt die Figur schwimmend im Wasser
  jumpIn(m, x, z, dirY, done) {
    const from = m.position.clone(), to = new THREE.Vector3(x, WATER_Y, z);
    m.hop = 0.3; sfx.pop();
    this.tween(0.6, (k) => { m.position.lerpVectors(from, to, k); m.position.y = Math.sin(Math.PI * k) * 1.2 + (WATER_Y - 0.4) * k; }, () => {
      this.splash(x, z);
      this.intoWater(m, x, z, dirY);
      done?.();
    });
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    g.step = 0;
    if (type === 'lanes') { L.faceTowards(POOL.x1, LANES[3]); g.buoy = -1; g.inWater = false; this.setTask(''); this.buoys.forEach(b => b.children.filter(c => c.isSprite).forEach(c => b.remove(c))); this.labelBuoys(); return; }
    if (type === 'slide') { L.faceTowards(SLIDE.x, SLIDE.z); this.setTask(''); return; }
    if (type === 'balls') { L.faceTowards(BALLS.x, BALLS.goalZ); this.newBalls(); return; }
    if (type === 'dive') { L.faceTowards(DIVE.x, -4); this.newRings(); return; }
    if (type === 'badge') { L.faceTowards(POOL.x0, LANES[2]); this.badgeStep(); return; }
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.ballToys.forEach(b => b.parent?.remove(b)); this.ballToys = [];
    this.ball.visible = false; this.badgeRing.visible = false;
    this.buoys.forEach(b => b.children.filter(c => c.isSprite).forEach(c => b.remove(c)));
    while (this.rings.children.length) this.rings.remove(this.rings.children[0]);
    this.swimTilt.rotation.x = 1.3;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'lanes') return this.swimStroke();
    if (g.type === 'slide') return this.doSlide();
    if (g.type === 'balls') return this.pickBall(id, btn);
    if (g.type === 'dive') return this.pickRings(id, btn);
    if (g.type === 'badge') return this.badgeDo();
  }

  tapStation() {
    const g = this.game;
    if (g?.type === 'lanes') this.swimStroke();
    else if (g?.type === 'slide') this.doSlide();
  }

  // ---------- Bahnen schwimmen: jeder Tipp = bis zur nächsten Boje, Bojen mitzählen ----------
  labelBuoys() {
    const step = this.big() ? 2 : 1;
    this.buoys.forEach((b, i) => { const sp = numSprite((i + 1) * step, 0.5); at(sp, 0, 0.6, 0); b.add(sp); });
  }

  swimStroke() {
    const g = this.game, L = this.party.leader;
    g.busy = true;
    if (!g.inWater) {
      // vom Startblock springen
      L.position.set(POOL.x1 + 0.6, 0.6, LANES[3]);
      this.jumpIn(L, POOL.x1 - 1.0, LANES[3], -Math.PI / 2, () => { g.inWater = true; g.busy = false; });
      return;
    }
    g.buoy++;
    const fromX = this.swimBox.position.x, toX = BUOYS[g.buoy] + 0.9;
    this.tween(1.1, (k) => { this.swimBox.position.x = fromX + (toX - fromX) * ease(k); }, () => {
      const n = (g.buoy + 1) * (this.big() ? 2 : 1);
      sfx.pop(); say(String(n));
      const b = this.buoys[g.buoy]; this.tween(0.4, (q) => { b.position.y = WATER_Y + 0.12 + Math.sin(Math.PI * q) * 0.25; });
      if (g.buoy < BUOYS.length - 1) { g.busy = false; return; }
      // Ende der Bahn: anschlagen, zurück zum Start schwimmen
      setTimeout(() => {
        if (this.game !== g) return;
        this.count();
        this.swimBox.rotation.y = Math.PI / 2;
        const x0 = this.swimBox.position.x;
        this.tween(2.4, (k) => { this.swimBox.position.x = x0 + (POOL.x1 - 1.0 - x0) * ease(k); }, () => { g.buoy = -1; g.busy = false; this.swimBox.rotation.y = -Math.PI / 2; });
      }, 500);
    });
  }

  // ---------- Rutsche (ohne Stimme) ----------
  doSlide() {
    const g = this.game, L = this.party.leader;
    g.busy = true; sfx.pop();
    const from = L.position.clone();
    const ladder = new THREE.Vector3(SLIDE.x + 1.5, 0, SLIDE.z);
    L.faceTowards(ladder.x, ladder.z);
    this.tween(0.8, (k) => { L.position.lerpVectors(from, ladder, k); }, () => {
      L.setPose('up'); L.facing = L.targetFacing = -Math.PI / 2;
      this.tween(1.6, (k) => { L.position.set(SLIDE.x + 1.5 - k * 0.6, k * 4.38, SLIDE.z); }, () => {
        L.setPose('sit'); L.sitHeight = 0.0;
        const pts = this.slidePts;
        sfx.whoosh ? sfx.whoosh() : sfx.bell();
        this.tween(2.2, (k) => {
          const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), q = f - i;
          L.position.lerpVectors(pts[i], pts[i + 1], q); L.position.y += 0.05;
          const d = pts[i + 1].clone().sub(pts[i]); L.facing = L.targetFacing = Math.atan2(d.x, d.z);
        }, () => {
          const end = pts[pts.length - 1];
          L.sitHeight = undefined;
          this.splash(end.x, end.z, 16);
          this.intoWater(L, end.x - 0.6, end.z, -Math.PI / 2);
          // zum Rand schwimmen und herausklettern
          const x0 = this.swimBox.position.x, z0 = this.swimBox.position.z;
          this.swimBox.rotation.y = 0;
          this.tween(1.8, (k) => { this.swimBox.position.set(x0, WATER_Y + 0.05, z0 + (POOL.z1 - 0.6 - z0) * ease(k)); }, () => {
            const sp = this.stations.slide.spot;
            this.party.group.add(L.group); L.position.set(sp[0], 0, sp[1]); L.group.rotation.set(0, 0, 0);
            L.setPose('stand'); L.faceTowards(SLIDE.x, SLIDE.z);
            this.count(); g.busy = false;
          });
        });
      });
    });
  }

  // ---------- Wasserball: richtigen Ball ins Tor werfen ----------
  newBalls() {
    const g = this.game;
    this.ballToys.forEach(b => b.parent?.remove(b));
    const idx = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 3);
    g.opts = idx; g.answer = Math.floor(Math.random() * 3);
    this.ballToys = idx.map((ci, i) => {
      const b = new THREE.Group(); b.add(sphere(0.38, COLS[ci].c, 14, 10));
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 6, 18), new THREE.MeshStandardMaterial({ color: '#ffffff' })); b.add(band);
      at(b, BALLS.x - 1.6 + i * 1.6, WATER_Y + 0.12, POOL.z1 - 0.55); b.userData.ph = i; this.scene.add(b);
      b.traverse(o => { if (o.isMesh) o.userData.station = 'balls'; });
      return b;
    });
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7), a = 1 + Math.floor(Math.random() * (sum - 1));
      const labels = answerChoices(sum); const k = labels.indexOf(sum);
      const order = [...labels]; order.splice(k, 1); order.splice(g.answer, 0, sum);
      this.ballToys.forEach((b, i) => { const sp = numSprite(order[i], 0.45); at(sp, 0, 0.6, 0); b.add(sp); });
      this.setTask(raw('sh.ballqbig').replace('{n}', `${a} + ${sum - a}`));
      this.btnEls.forEach((bt, i) => { bt.style.background = '#ffffff'; bt.textContent = String(order[i]); });
    } else {
      this.setTask(raw('sh.ballq').replace('{c}', raw('sh.c.' + COLS[idx[g.answer]].id)));
      this.btnEls.forEach((bt, i) => { bt.style.background = COLS[idx[i]].c; bt.textContent = '🏐'; });
    }
  }

  pickBall(i, btn) {
    const g = this.game;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop();
    const b = this.ballToys[i], L = this.party.leader; L.hop = 0.3;
    g.flyingBall = b;
    const from = b.position.clone(), to = new THREE.Vector3(BALLS.x + rand(-0.6, 0.6), WATER_Y + 0.7, BALLS.goalZ - 0.2);
    this.tween(0.9, (k) => { b.position.lerpVectors(from, to, k); b.position.y += Math.sin(Math.PI * k) * 2.2; }, () => {
      this.splash(to.x, to.z, 8); sfx.chime();
      this.tween(0.5, (q) => { this.goal3d.rotation.z = Math.sin(q * Math.PI * 3) * 0.05; });
      setTimeout(() => { if (this.game !== g) return; g.flyingBall = null; this.count(); g.busy = false; if (this.game === g) this.newBalls(); }, 900);
    });
  }

  // ---------- Tauchen: Ringe am Boden zählen (groß: zwei Farben zusammen) ----------
  newRings() {
    const g = this.game;
    while (this.rings.children.length) this.rings.remove(this.rings.children[0]);
    let a, b = 0;
    if (this.big()) { a = 2 + Math.floor(Math.random() * 4); b = 1 + Math.floor(Math.random() * 4); this.setTask(`🟡 ${a} + 🔴 ${b} = ?`, false); sayQueue(t('sh.diveqbig')); }
    else { a = 1 + Math.floor(Math.random() * 5); this.setTask('⭕ ?', false); sayQueue(t('sh.diveq')); }
    const spots = [];
    for (let i = 0; i < a + b; i++) {
      let x, z, tries = 0;
      do { x = DIVE.x + rand(-1.6, 1.6); z = rand(POOL.z0 + 0.6, POOL.z1 - 0.6); tries++; } while (tries < 30 && spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.7));
      spots.push([x, z]);
      const r = ringMesh(i < a ? '#ffd23f' : '#e8463c'); at(r, x, FLOOR_Y + 0.1, z); this.rings.add(r);
    }
    g.n = a + b;
    const labels = answerChoices(g.n);
    g.answer = labels.indexOf(g.n);
    this.btnEls.forEach((k, i) => { k.style.background = '#e9f7ff'; k.textContent = String(labels[i]); });
  }

  pickRings(i, btn) {
    const g = this.game, L = this.party.leader;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true; sfx.pop(); say(String(g.n));
    const home = L.position.clone();
    this.jumpIn(L, DIVE.x, -3.8, Math.PI, () => {
      // abtauchen, Ring holen, auftauchen
      const r = this.rings.children[0];
      this.tween(0.9, (k) => { this.swimBox.position.y = WATER_Y + 0.05 + (FLOOR_Y + 0.5 - WATER_Y) * ease(k); this.swimTilt.rotation.x = 1.3 + k * 0.6; }, () => {
        if (r) { this.rings.remove(r); this.badgeRing.visible = true; }
        this.tween(0.9, (k) => {
          this.swimBox.position.y = FLOOR_Y + 0.5 + (WATER_Y + 0.05 - FLOOR_Y - 0.5) * ease(k); this.swimTilt.rotation.x = 1.9 - k * 0.6;
          const wp = new THREE.Vector3(); L.group.getWorldPosition(wp); this.badgeRing.position.set(wp.x, wp.y + 0.6, wp.z + 0.3);
        }, () => {
          setTimeout(() => {
            if (this.game !== g) return;
            this.badgeRing.visible = false;
            this.endGameKeep(home);
            this.count(); g.busy = false;
            if (this.game === g) this.newRings();
          }, 600);
        });
      });
    });
  }

  // Figur aus dem Wasser zurück an den Rand, Spiel läuft weiter
  endGameKeep(home) {
    const L = this.party.leader;
    this.party.group.add(L.group);
    L.position.copy(home); L.position.y = 0; L.group.rotation.set(0, 0, 0);
    L.setPose('stand'); L.faceTowards(DIVE.x, -4);
  }

  // ---------- Seepferdchen: springen, ein Stück schwimmen, Ring hochholen ----------
  badgeStep() {
    const g = this.game;
    const steps = [['sh.badgejump', '🌊 ', 'sh.jumpbtn'], ['sh.badgeswim', '🏊 ', 'sh.swimbtn'], ['sh.badgering', '🤿 ', 'sh.divebtn']];
    const [task, ic, key] = steps[g.step];
    this.setTask(raw(task));
    const b = this.btnEls[0]; b.innerHTML = ic; b.appendChild(wordEl(key, { cls: 'small' }));
    if (g.step === 2) {
      while (this.rings.children.length) this.rings.remove(this.rings.children[0]);
      const r = ringMesh('#ffd23f'); at(r, -6, FLOOR_Y + 0.1, LANES[2]); this.rings.add(r);
    }
  }

  badgeDo() {
    const g = this.game, L = this.party.leader;
    g.busy = true;
    const next = () => { g.step++; g.busy = false; if (this.game === g) this.badgeStep(); };
    if (g.step === 0) return this.jumpIn(L, POOL.x0 + 1.0, LANES[2], Math.PI / 2, () => setTimeout(next, 400));
    if (g.step === 1) {
      const x0 = this.swimBox.position.x;
      return this.tween(2.0, (k) => { this.swimBox.position.x = x0 + (-6.6 - x0) * ease(k); }, () => setTimeout(next, 300));
    }
    // Ring hochholen, dann gibt es das Abzeichen
    const r = this.rings.children[0];
    this.tween(0.9, (k) => { this.swimBox.position.y = WATER_Y + 0.05 + (FLOOR_Y + 0.5 - WATER_Y) * ease(k); this.swimTilt.rotation.x = 1.3 + k * 0.6; }, () => {
      if (r) this.rings.remove(r);
      this.badgeRing.visible = true;
      this.tween(0.9, (k) => {
        this.swimBox.position.y = FLOOR_Y + 0.5 + (WATER_Y + 0.05 - FLOOR_Y - 0.5) * ease(k); this.swimTilt.rotation.x = 1.9 - k * 0.6;
        const wp = new THREE.Vector3(); L.group.getWorldPosition(wp); this.badgeRing.position.set(wp.x, wp.y + 0.6, wp.z + 0.3);
      }, () => {
        const p = this.app.profile;
        const first = !p.swimBadge;
        p.swimBadge = true; this.app.saveProfile();
        this.showBadge();
        sfx.chime(); say(t('sh.badgedone'));
        this.count();
        setTimeout(() => { if (this.game === g) this.endGame(true); this.openBadge(first); }, 1600);
      });
    });
  }

  openBadge() {
    const ui = this.app.ui;
    const box = document.createElement('div'); box.className = 'panel sh-badge';
    const c = document.createElement('canvas'); c.width = c.height = 256; drawBadge(c, true); c.className = 'sh-badge-img';
    const title = document.createElement('div'); title.className = 'set-title'; title.appendChild(wordEl('sh.badge'));
    const name = document.createElement('div'); name.className = 'sh-badge-name'; name.textContent = this.app.profile?.name || '';
    box.append(title, c, name, ui.closeBtn());
    ui.openModal(box, 'center');
    ui.confetti?.(c, ['⭐', '💧', '🐴']);
  }

  updateCamera(dt) {
    const L = this.party?.leader;
    if (!L || L.group.parent === this.party.group || !L.group.parent) return super.updateCamera(dt);
    const keep = L.position.clone();
    const wp = new THREE.Vector3(); L.group.getWorldPosition(wp);
    L.position.set(wp.x, 0, wp.z);
    super.updateCamera(dt);
    L.position.copy(keep);
  }

  updateExtra(dt, time) {
    if (this.waterTex) { this.waterTex.offset.x = (time * 0.02) % 1; this.waterTex.offset.y = (time * 0.013) % 1; }
    (this.staff || []).forEach(p => p.update(dt, time));
    for (const s of this.swimmers || []) {
      const u = s.box.userData;
      u.ph = (u.ph + dt * u.sp) % 1;
      const k = u.ph < 0.5 ? u.ph * 2 : 2 - u.ph * 2;   // hin und zurück
      s.box.position.set(POOL.x0 + 1.2 + k * (POOL.x1 - POOL.x0 - 2.4), WATER_Y - 0.08, u.lane);
      s.box.rotation.y = u.ph < 0.5 ? Math.PI / 2 : -Math.PI / 2;
      s.p.update(dt, time);
    }
    for (const b of this.ballToys || []) if (this.game?.flyingBall !== b) b.position.y = WATER_Y + 0.2 + Math.sin(time * 2 + b.userData.ph) * 0.04;
    for (const b of this.buoys || []) b.rotation.y += dt * 0.5;
  }
}
