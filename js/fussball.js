// Fußballplatz an der Straße (entsteht zuerst als Baustelle). Stationen ohne Zeitdruck, je ein Stern:
// Elfmeterschießen (Ecke nach Farbe oder Rechnung, der Torwart hält nie), Torwand (Treffer zählen,
// Schulkind: Punkte sammeln), Slalom dribbeln (Hütchen mitzählen) und die Fußballschule:
// der Trainer macht Tricks vor (Flamingo-Dropkick, Jonglieren, Kopfball), man macht sie nach.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, rand, pick, answerChoices, signTexture } from './toy.js';
import { tbox } from './texturen.js';
import { staffPerson } from './familie.js';
import { Person } from './people.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';

const ease = (k) => k * k * (3 - 2 * k);
export const FIELD = { x0: -20, x1: 20, z0: -11, z1: 11 };
const GOAL = { x: 11, z: -7.6, w: 6, h: 2.4 };
const PEN = { x: 11, z: -2.2 };
const WALL = { x: -8, z: -9.2 };
const HOLES = [{ x: -9.3, y: 0.75, p: 1 }, { x: -6.7, y: 1.75, p: 2 }];
const CONES = [-14, -12, -10, -8, -6, -4].map((x, i) => ({ x, z: 7.6 + (i % 2 ? 0.0 : 0.0) }));
const SCHOOL = { x: 3, z: 5.2 };
const TRICKS = [{ id: 'flamingo', icon: '🦩' }, { id: 'juggle', icon: '🦶' }, { id: 'header', icon: '🙆' }];
const COLS = [{ id: 'red', c: '#e8463c' }, { id: 'blue', c: '#3c8ce8' }, { id: 'yellow', c: '#ffc93c' }];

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

// Fußball: weiß mit dunklen Flecken
function footballMesh(r = 0.22) {
  const g = new THREE.Group();
  g.add(sphere(r, '#ffffff', 16, 12));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, b = (i % 2 ? 0.5 : -0.5);
    const p = sphere(r * 0.32, '#2b2b33', 8, 6); p.scale.set(1, 1, 0.4);
    p.position.set(Math.cos(a) * Math.cos(b) * r * 0.92, Math.sin(b) * r * 0.92, Math.sin(a) * Math.cos(b) * r * 0.92);
    p.lookAt(p.position.clone().multiplyScalar(2)); g.add(p);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function netMesh(w, h, d) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); at(back, 0, h / 2, -d); g.add(back);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(d, h), m); side.rotation.y = Math.PI / 2; at(side, s * w / 2, h / 2, -d / 2); g.add(side); }
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); top.rotation.x = Math.PI / 2; at(top, 0, h, -d / 2); g.add(top);
  return g;
}

export class Fussballplatz extends SportHall {
  constructor(app) {
    super(app, { accent: '#45b860', street: 'football', room: FIELD, doorZ: 0, view: { h: 0.72, look: 1.4 } });
    this.prefix = 'fb.';
    this.helloKey = 'fb.hello';
    this.planId = 'football';
    const three = () => [0, 1, 2].map(i => ({ id: i, cls: 'sp-hold' }));
    this.stations = {
      penalty: { spot: [PEN.x - 0.7, PEN.z + 0.9], watch: [PEN.x - 2.4, PEN.z + 2.2], buttons: three },
      wall: { spot: [WALL.x + 0.4, WALL.z + 5.2], watch: [WALL.x + 2.2, WALL.z + 6.4], buttons: () => this.big() ? [{ id: 'low', html: '⬇️ ', key: 'fb.low' }, { id: 'high', html: '⬆️ ', key: 'fb.high' }] : [{ id: 'shoot', html: '⚽ ', key: 'fb.shoot' }] },
      slalom: { spot: [CONES[0].x - 1.8, CONES[0].z], watch: [CONES[0].x - 2.6, CONES[0].z + 1.4], buttons: () => [{ id: 'dribble', html: '⚽ ', key: 'fb.dribble' }] },
      school: { spot: [SCHOOL.x + 1.4, SCHOOL.z], watch: [SCHOOL.x + 3.0, SCHOOL.z + 1.2], buttons: () => TRICKS.map(tr => ({ id: tr.id, html: tr.icon + ' ', key: 'fb.t.' + tr.id })) },
    };
  }

  big() { return this.app.profile?.level === 'big'; }
  goal(type) { return type === 'penalty' || type === 'school' ? 3 : type === 'wall' ? (this.big() ? 1 : 3) : 1; }

  buildRoom() {
    const s = this.scene, R = this.room;
    s.background = new THREE.Color('#c9e6fb');
    s.fog = new THREE.Fog('#d6ecfb', 60, 170);
    // Rasen mit Mähstreifen
    for (let i = 0; i < 10; i++) {
      const st = rbox((R.x1 - R.x0) / 10 + 0.01, 0.2, R.z1 - R.z0 + 0.2, i % 2 ? '#6cc25a' : '#5fb54e', 0.01);
      at(st, R.x0 + (i + 0.5) * (R.x1 - R.x0) / 10, -0.1, 0); st.userData.floor = true; s.add(st);
    }
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: '#a8d890' })); far.rotation.x = -Math.PI / 2; at(far, 0, -0.12, 0); s.add(far);
    // Linien: Mittellinie, Mittelkreis, Strafraum rechts
    const line = (w, d, x, z) => s.add(at(rbox(w, 0.02, d, '#ffffff', 0.005), x, 0.02, z));
    line(0.12, 18, 0, 0);
    const circ = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.75, 40), new THREE.MeshBasicMaterial({ color: '#ffffff' })); circ.rotation.x = -Math.PI / 2; at(circ, 0, 0.03, 0); s.add(circ);
    line(10, 0.12, GOAL.x, GOAL.z + 3.8); line(0.12, 3.8, GOAL.x - 5, GOAL.z + 1.9); line(0.12, 3.8, GOAL.x + 5, GOAL.z + 1.9); line(10, 0.12, GOAL.x, GOAL.z);
    s.add(at(cyl(0.12, 0.12, 0.02, '#ffffff', 12), PEN.x, 0.03, PEN.z));
    // Bäume und Häuser dahinter
    for (let i = 0; i < 12; i++) { const x = -26 + i * 4.8 + rand(-1, 1); s.add(at(cyl(0.2, 0.25, 1.6, '#8a5a3a', 6), x, 0.8, R.z0 - 3)); s.add(at(sphere(rand(1.3, 1.8), pick(['#4fa64a', '#5cb85c', '#3f9a4a']), 10, 8), x, 2.6, R.z0 - 3)); }
    for (let i = 0; i < 8; i++) { const x = -32 + i * 9, hgt = rand(6, 10); s.add(at(tbox(8, hgt, 5, 'plaster', pick(['#f4ead2', '#f6d9a8', '#e8eef4', '#f3e1e1']), 4, 0.1), x, hgt / 2, R.z0 - 12)); s.add(at(rbox(8.4, 1.4, 5.4, '#b8503c', 0.2), x, hgt + 0.5, R.z0 - 12)); }
    // Zaun rundherum
    for (let x = R.x0; x <= R.x1; x += 1.25) s.add(at(rbox(0.08, 1.2, 0.08, '#e8e8ee', 0.02), x, 0.6, R.z0 - 0.3));
    s.add(at(rbox(R.x1 - R.x0, 0.06, 0.06, '#e8e8ee', 0.02), 0, 1.15, R.z0 - 0.3));
    for (const x of [R.x0 - 0.3, R.x1 + 0.3]) { for (let z = R.z0; z <= R.z1; z += 1.25) { if (x < 0 && Math.abs(z - this.doorZ) < 2) continue; s.add(at(rbox(0.08, 1.2, 0.08, '#e8e8ee', 0.02), x, 0.6, z)); } }
    // Ausgang: Tor im Zaun links, daneben das Vereinsheim
    this.doorPivot = new THREE.Group(); at(this.doorPivot, R.x0 - 0.3, 0, this.doorZ + 1.6); s.add(this.doorPivot);
    const gate = rbox(0.1, 1.2, 1.5, '#45b860', 0.03); at(gate, 0, 0.6, -0.8); gate.userData.exit = true; this.doorPivot.add(gate);
    const club = new THREE.Group(); at(club, R.x0 + 2.4, 0, -6.5); s.add(club);
    club.add(at(tbox(4, 2.8, 3, 'wood', '#f6e8c8', 1.5, 0.08), 0, 1.4, 0));
    club.add(at(rbox(4.6, 0.3, 3.6, '#2f8f4a', 0.05), 0, 2.95, 0));
    const csign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.6), new THREE.MeshStandardMaterial({ map: signTexture(t('fb.name'), { bg: '#fffdf4', fg: '#2f8f4a', icon: '⚽' }), transparent: true }));
    at(csign, 0, 2.3, 1.52); club.add(csign);
    club.add(at(rbox(1.0, 1.9, 0.1, '#8a5a3a', 0.03), 0.8, 0.95, 1.52));
    this.grid.blockRect(R.x0 + 0.4, -8.1, R.x0 + 4.4, -4.9, 0.1);
    const mat2 = rbox(1.6, 0.04, 2.0, '#d8cfc2', 0.02); at(mat2, R.x0 + 1, 0.02, this.doorZ); mat2.userData.exit = true; s.add(mat2);
  }

  build() {
    const s = this.scene;
    const mark = (o, st) => o.traverse(m => { if (m.isMesh) m.userData.station = st; });
    this.flying = [];
    // ----- 1) Elfmeter: großes Tor rechts mit drei bunten Zielscheiben -----
    const goal = new THREE.Group(); at(goal, GOAL.x, 0, GOAL.z); s.add(goal);
    for (const z of [-GOAL.w / 2, GOAL.w / 2]) goal.add(at(cyl(0.13, 0.13, GOAL.h, '#ffffff', 10), z, GOAL.h / 2, 0));
    { const m_ = at(cyl(0.13, 0.13, GOAL.w + 0.26, '#ffffff', 10), 0, GOAL.h, 0); m_.rotation.z = Math.PI / 2; goal.add(m_); }
    this.net = netMesh(GOAL.w, GOAL.h, 1.4); goal.add(this.net);
    this.targets = [-2.0, 0, 2.0].map((x, i) => { const tg = new THREE.Group(); at(tg, x, 1.85, -0.1); goal.add(tg); return tg; });
    mark(goal, 'penalty');
    this.grid.blockRect(GOAL.x - GOAL.w / 2 - 0.3, GOAL.z - 1.6, GOAL.x + GOAL.w / 2 + 0.3, GOAL.z + 0.4, 0.1);
    // ----- 2) Torwand hinten links: zwei Löcher -----
    const wall = new THREE.Group(); at(wall, WALL.x, 0, WALL.z); s.add(wall);
    const wc = document.createElement('canvas'); wc.width = 256; wc.height = 160;
    const wg = wc.getContext('2d'); wg.fillStyle = '#2f6fb8'; wg.fillRect(0, 0, 256, 160);
    wg.fillStyle = '#ffffff'; wg.font = 'bold 34px system-ui, sans-serif'; wg.textAlign = 'center';
    wg.globalCompositeOperation = 'destination-out';
    for (const hl of HOLES) { wg.beginPath(); wg.arc(128 + (hl.x - WALL.x) * 64, 160 - hl.y * 64 - 8, 26, 0, 7); wg.fill(); }
    wg.globalCompositeOperation = 'source-over';
    const wtx = new THREE.CanvasTexture(wc); wtx.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshStandardMaterial({ map: wtx, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); at(board, 0, 1.25 + 0.15, 0); wall.add(board);
    for (const x of [-2.05, 2.05]) wall.add(at(rbox(0.12, 2.8, 0.2, '#ffffff', 0.03), x, 1.4, 0));
    wall.add(at(rbox(4.2, 0.12, 0.2, '#ffffff', 0.03), 0, 2.75, 0));
    this.holeNums = HOLES.map(hl => { const sp = numSprite(hl.p, 0.45); at(sp, hl.x - WALL.x + 0.6, hl.y + 0.15 + 0.45, 0.2); wall.add(sp); sp.visible = false; return sp; });
    mark(wall, 'wall');
    this.grid.blockRect(WALL.x - 2.2, WALL.z - 0.4, WALL.x + 2.2, WALL.z + 0.4, 0.1);
    // ----- 3) Slalom: Hütchen in einer Reihe -----
    this.cones = CONES.map(c => { const cn = new THREE.Group(); at(cn, c.x, 0, c.z); cn.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#ff8f3c' }))); cn.children[0].position.y = 0.3; cn.add(at(rbox(0.6, 0.06, 0.6, '#ff8f3c', 0.02), 0, 0.03, 0)); s.add(cn); mark(cn, 'slalom'); return cn; });
    // ----- 4) Fußballschule: Trainer, Hütchen-Quadrat, Ballnetz -----
    for (const [dx, dz] of [[-2.4, -1.6], [2.8, -1.6], [-2.4, 1.6], [2.8, 1.6]]) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 10), new THREE.MeshStandardMaterial({ color: '#ffd23f' })); at(cn, SCHOOL.x + dx, 0.21, SCHOOL.z + dz); s.add(cn); }
    const bag = new THREE.Group(); at(bag, SCHOOL.x - 3.4, 0, SCHOOL.z - 1.0); s.add(bag);
    for (let i = 0; i < 5; i++) bag.add(at(footballMesh(0.2), rand(-0.25, 0.25), 0.25 + i * 0.12, rand(-0.25, 0.25)));
    mark(bag, 'school');
    // Bälle
    this.ball = footballMesh(); this.ball.visible = false; s.add(this.ball);
    this.coachBall = footballMesh(); this.coachBall.visible = false; s.add(this.coachBall);
    // Zuschauerbank vorne rechts, Eckfahnen
    s.add(at(tbox(5, 0.45, 0.8, 'wood', '#c99a62', 1, 0.05), 12, 0.3, 9.6)); this.grid.blockRect(9.5, 9.2, 14.5, 10.0, 0.1);
    for (const [x, z] of [[-19, -10], [19, -10], [-19, 10], [19, 10]]) { s.add(at(cyl(0.04, 0.04, 1.4, '#ffffff', 6), x, 0.7, z)); const f = rbox(0.5, 0.35, 0.02, '#ffc93c', 0.01); at(f, x + 0.25, 1.25, z); s.add(f); }
  }

  onEnter() {
    (this.staff || []).forEach(p => p.group.parent?.remove(p.group));
    const add = (x, z, f) => { const p = staffPerson(this.app); p.position.set(x, 0, z); p.facing = p.targetFacing = f; this.scene.add(p.group); return p; };
    this.keeper = new Person({ look: pick(['girl', 'boy']), age: 'child' }); this.keeper.position.set(GOAL.x, 0, GOAL.z + 0.6); this.scene.add(this.keeper.group);
    this.coach = add(SCHOOL.x - 1.0, SCHOOL.z, 0);
    this.staff = [this.keeper, this.coach];
    this.addLabels([
      ['🥅', 'fb.penalty', GOAL.x, 3.6, GOAL.z, 'penalty'],
      ['🎯', 'fb.wall', WALL.x, 3.8, WALL.z, 'wall'],
      ['🔶', 'fb.slalom', -9, 2.0, CONES[0].z, 'slalom'],
      ['🦩', 'fb.school', SCHOOL.x, 3.2, SCHOOL.z, 'school'],
    ]);
  }

  exit() {
    super.exit();
    (this.staff || []).forEach(p => p.group.parent?.remove(p.group)); this.staff = [];
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    g.step = 0;
    if (type === 'penalty') { L.faceTowards(GOAL.x, GOAL.z); this.placeBall(PEN.x, PEN.z); this.newPenalty(); return; }
    if (type === 'wall') {
      L.faceTowards(WALL.x, WALL.z); g.points = 0; g.shot = 0;
      this.holeNums.forEach(n => { n.visible = this.big(); });
      this.placeBall(WALL.x + 0.2, WALL.z + 4.4);
      this.setTask(this.big() ? `⚽ 0 / 5` : '', false);
      if (this.big()) sayQueue(t('fb.wallbig'));
      return;
    }
    if (type === 'slalom') { L.faceTowards(CONES[1].x, CONES[1].z); g.cone = -1; this.placeBall(L.position.x + 0.6, L.position.z); this.setTask(''); return; }
    if (type === 'school') { L.faceTowards(SCHOOL.x + 1.4, SCHOOL.z + 4); this.coach.faceTowards(SCHOOL.x - 1, SCHOOL.z + 4); setTimeout(() => { if (this.game === g) this.newTricks(); }, 400); return; }
  }

  cleanup() {
    this.flying.forEach(o => o.parent?.remove(o)); this.flying = [];
    this.ball.visible = false; this.coachBall.visible = false;
    this.targets.forEach(tg => { while (tg.children.length) tg.remove(tg.children[0]); });
    this.holeNums.forEach(n => { n.visible = false; });
    if (this.keeper) { this.keeper.position.set(GOAL.x, 0, GOAL.z + 0.6); this.keeper.setPose('stand'); this.keeper.group.rotation.z = 0; }
    if (this.coach) { this.coach.setPose('stand'); this.coach.position.y = 0; }
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'penalty') return this.pickCorner(id, btn);
    if (g.type === 'wall') return this.shootWall(id);
    if (g.type === 'slalom') return this.dribble();
    if (g.type === 'school') return this.doTrick(id, btn);
  }

  tapStation() {
    const g = this.game;
    if (g?.type === 'slalom') this.dribble();
    else if (g?.type === 'wall' && !this.big()) this.shootWall('shoot');
  }

  placeBall(x, z) { this.ball.visible = true; this.ball.position.set(x, 0.22, z); this.ball.rotation.set(0, 0, 0); }

  // Ball im Bogen fliegen lassen
  kickBall(ball, to, dur, hgt, done) {
    const from = ball.position.clone();
    sfx.pop();
    this.tween(dur, (k) => { ball.position.lerpVectors(from, to, k); ball.position.y = from.y + (to.y - from.y) * k + Math.sin(Math.PI * k) * hgt; ball.rotation.x += 0.3; ball.rotation.z += 0.2; }, done);
  }

  kickAnim(P, then) {
    P.setPose('kick'); P.hop = 0.15;
    setTimeout(() => { P.setPose('stand'); }, 350);
    setTimeout(then, 120);
  }

  // ---------- Elfmeter: Ecke nach Farbe (leicht) oder Rechnung (groß) ----------
  newPenalty() {
    const g = this.game;
    this.targets.forEach(tg => { while (tg.children.length) tg.remove(tg.children[0]); });
    g.answer = Math.floor(Math.random() * 3);
    const order = [0, 1, 2].sort(() => Math.random() - 0.5);
    this.targets.forEach((tg, i) => {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshStandardMaterial({ color: this.big() ? '#ffffff' : COLS[order[i]].c, side: THREE.DoubleSide }));
      disc.rotation.y = Math.PI; tg.add(disc);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#2b2b33', side: THREE.DoubleSide })); ring.rotation.y = Math.PI; tg.add(ring);
    });
    if (this.big()) {
      const sum = 3 + Math.floor(Math.random() * 7), a = 1 + Math.floor(Math.random() * (sum - 1));
      const labels = answerChoices(sum); const k = labels.indexOf(sum);
      const nums = [...labels]; nums.splice(k, 1); nums.splice(g.answer, 0, sum);
      this.targets.forEach((tg, i) => { const sp = numSprite(nums[i], 0.6); at(sp, 0, 0, 0.1); tg.add(sp); });
      this.setTask(raw('fb.penqbig').replace('{n}', `${a} + ${sum - a}`));
      this.btnEls.forEach((b, i) => { b.style.background = '#ffffff'; b.textContent = String(nums[i]); });
    } else {
      this.setTask(raw('fb.penq').replace('{c}', raw('fb.c.' + COLS[order[g.answer]].id)));
      this.btnEls.forEach((b, i) => { b.style.background = COLS[order[i]].c; b.textContent = '⚽'; });
    }
  }

  pickCorner(i, btn) {
    const g = this.game, L = this.party.leader;
    if (i !== g.answer) { sfx.boing(); this.hop(btn); chat(t('bs.try')); return; }
    g.busy = true;
    const to = new THREE.Vector3(); this.targets[i].getWorldPosition(to); to.z += 0.25;
    // Torwart springt in die andere Ecke
    const kx = [-1, 1].find(s => Math.sign(this.targets[i].position.x || 1) !== s) * 1.8;
    this.kickAnim(L, () => {
      this.tween(0.5, (k) => { this.keeper.position.x = GOAL.x + kx * ease(k); this.keeper.group.rotation.z = -Math.sign(kx) * k * 0.9; this.keeper.position.y = Math.sin(Math.PI * k) * 0.4; });
      this.kickBall(this.ball, to, 0.7, 0.8, () => {
        sfx.chime(); this.wiggleNet();
        this.tween(0.5, (k) => { this.ball.position.y = to.y * (1 - k) + 0.22 * k; });
        setTimeout(() => {
          if (this.game !== g) return;
          this.keeper.position.set(GOAL.x, 0, GOAL.z + 0.6); this.keeper.group.rotation.z = 0;
          this.placeBall(PEN.x, PEN.z);
          this.count(); g.busy = false;
          if (this.game === g) this.newPenalty();
        }, 1300);
      });
    });
  }

  wiggleNet() { this.tween(0.6, (k) => { this.net.position.z = -Math.sin(k * Math.PI * 4) * 0.15 * (1 - k); }); }

  // ---------- Torwand ----------
  shootWall(id) {
    const g = this.game, L = this.party.leader;
    g.busy = true;
    const hi = id === 'high' || (id === 'shoot' && g.shot % 2 === 1);
    g.shot++;
    const hl = HOLES[hi ? 1 : 0];
    const to = new THREE.Vector3(hl.x, hl.y + 0.15, WALL.z - 0.6);
    this.kickAnim(L, () => this.kickBall(this.ball, to, 0.8, 0.6, () => {
      sfx.chime();
      this.tween(0.4, (k) => { this.ball.position.z = WALL.z - 0.6 - k * 0.8; this.ball.position.y = to.y * (1 - k) + 0.22 * k; });
      setTimeout(() => {
        if (this.game !== g) return;
        this.placeBall(WALL.x + 0.2, WALL.z + 4.4);
        if (this.big()) {
          g.points += hl.p;
          say(String(g.points));
          this.setTask(`⚽ ${Math.min(g.points, 5)} / 5`, false);
          if (g.points >= 5) { g.points = 0; this.count(); setTimeout(() => { if (this.game === g) this.setTask(`⚽ 0 / 5`, false); }, 1500); }
        } else { say(String(g.count + 1)); this.count(); }
        g.busy = false;
      }, 700);
    }));
  }

  // ---------- Slalom: um jedes Hütchen, mitzählen ----------
  dribble() {
    const g = this.game, L = this.party.leader;
    g.busy = true;
    g.cone++;
    const c = CONES[g.cone], side = g.cone % 2 ? 1 : -1;
    const from = L.position.clone(), to = new THREE.Vector3(c.x + 0.9, 0, c.z + side * 0.9);
    L.faceTowards(to.x, to.z);
    sfx.tap();
    this.tween(0.9, (k) => {
      L.position.x = from.x + (to.x - from.x) * k; L.position.z = from.z + (to.z - from.z) * k + Math.sin(Math.PI * k) * side * 0.4;
      this.ball.position.set(L.position.x + 0.55, 0.22, L.position.z); this.ball.rotation.z -= 0.25;
      L.walkT += 0.25;
    }, () => {
      say(String(g.cone + 1));
      if (g.cone < CONES.length - 1) { g.busy = false; return; }
      this.count();
      // zurück zum Start
      setTimeout(() => {
        if (this.game !== g) return;
        const sp = this.stations.slalom.spot, b0 = L.position.clone();
        L.faceTowards(sp[0], sp[1]);
        this.tween(1.6, (k) => { L.position.set(b0.x + (sp[0] - b0.x) * ease(k), 0, b0.z + (sp[1] - b0.z) * ease(k)); this.ball.position.set(L.position.x + 0.55, 0.22, L.position.z); }, () => {
          g.cone = -1; g.busy = false; L.faceTowards(CONES[1].x, CONES[1].z);
        });
      }, 600);
    });
  }

  // ---------- Fußballschule: Trainer macht vor, man macht nach ----------
  newTricks() {
    const g = this.game;
    const n = this.big() ? 2 + (Math.random() < 0.4 ? 1 : 0) : 1;
    g.seq = []; for (let i = 0; i < n; i++) { let m; do { m = pick(TRICKS).id; } while (g.seq[g.seq.length - 1] === m); g.seq.push(m); }
    g.pos = 0;
    this.showSeq();
    g.busy = true;
    sayQueue(t('fb.watch') + ' ' + g.seq.map(id => t('fb.t.' + id)).join(', '));
    // Trainer zeigt die Tricks nacheinander
    let i = 0;
    const next = () => {
      if (this.game !== g) return;
      if (i >= g.seq.length) { this.coachBall.visible = false; g.busy = false; chatQ(t('fb.yourturn')); return; }
      this.animTrick(this.coach, this.coachBall, g.seq[i++], () => setTimeout(next, 300));
    };
    setTimeout(next, 900);
  }

  showSeq() {
    const g = this.game;
    this.taskEl.innerHTML = '';
    const row = document.createElement('div'); row.className = 'sp-seq';
    g.seq.forEach((id, i) => { const sp = document.createElement('span'); sp.className = 'sp-move' + (i < g.pos ? ' done' : i === g.pos ? ' now' : ''); sp.textContent = TRICKS.find(m => m.id === id).icon; row.appendChild(sp); });
    this.taskEl.appendChild(row);
  }

  doTrick(id) {
    const g = this.game, L = this.party.leader;
    g.busy = true;
    const right = id === g.seq[g.pos];
    this.animTrick(L, this.ball, id, () => {
      this.ball.visible = false;
      g.busy = false;
      if (this.game !== g) return;
      if (!right) { chat(t('fb.t.' + g.seq[g.pos])); this.hop(this.btnEls[TRICKS.findIndex(m => m.id === g.seq[g.pos])]); return; }
      g.pos++; this.showSeq(); sfx.pop();
      if (g.pos >= g.seq.length) {
        this.count();
        setTimeout(() => { if (this.game === g) this.newTricks(); }, 1800);
      }
    });
  }

  // Tricks: Flamingo-Dropkick (auf einem Bein stehen, Ball fallen lassen, volley), Jonglieren, Kopfball
  animTrick(P, ball, id, done) {
    const f = P.facing, fx = Math.sin(f), fz = Math.cos(f);
    const base = P.position.clone();
    const front = (d, y) => new THREE.Vector3(base.x + fx * d, y, base.z + fz * d);
    ball.visible = true;
    const sc = P.scale || 1;
    if (id === 'flamingo') {
      P.setPose('flamingo');
      ball.position.copy(front(0.45 * sc + 0.1, 1.3 * sc));
      this.tween(1.0, () => {}, () => {
        // Ball fallen lassen ...
        this.tween(0.35, (k) => { ball.position.y = 1.3 * sc - (1.3 * sc - 0.45 * sc) * k * k; }, () => {
          // ... und volley schießen
          P.setPose('kick'); sfx.pop();
          const to = front(4.0, 0.8);
          this.kickBall(ball, to, 0.8, 1.2, () => {
            P.setPose('stand');
            this.tween(0.6, (k) => { ball.position.lerpVectors(to, front(0.7, 0.22), ease(k)); ball.position.y = 0.22 + (0.8 - 0.22) * (1 - k); }, done);
          });
        });
      });
    } else if (id === 'juggle') {
      ball.position.copy(front(0.5 * sc, 0.25));
      let n = 0;
      const bounce = () => {
        if (n++ >= 3) { P.setPose('stand'); return done(); }
        P.setPose('kick'); sfx.tap();
        this.tween(0.55, (k) => { ball.position.y = 0.3 * sc + Math.sin(Math.PI * k) * 1.2 * sc; if (k > 0.3) P.setPose('stand'); }, bounce);
      };
      bounce();
    } else {
      // Kopfball: Ball hochwerfen, mit dem Kopf nach vorn stoßen
      P.setPose('up');
      ball.position.copy(front(0.2, 1.9 * sc));
      const top = 2.1 * sc + 1.4;
      this.tween(0.5, (k) => { ball.position.y = 1.9 * sc + Math.sin(Math.PI / 2 * k) * 1.4; }, () => {
        P.setPose('stand');
        this.tween(0.45, (k) => { ball.position.y = top - (top - 2.1 * sc) * k * k; }, () => {
          P.hop = 0.25; sfx.pop();
          const to = front(3.6, 0.22);
          this.kickBall(ball, to, 0.7, 0.6, () => {
            this.tween(0.6, (k) => { ball.position.lerpVectors(to, front(0.7, 0.22), ease(k)); }, done);
          });
        });
      });
    }
  }

  updateCamera(dt) { super.updateCamera(dt); }

  updateExtra(dt, time) {
    (this.staff || []).forEach(p => p.update(dt, time));
  }
}
