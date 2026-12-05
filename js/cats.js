// Katzen: Aussehen aus Fellbeschreibung, Bedürfnisse, Glücksstufen,
// Bewegung und kleine Animationen.
import * as THREE from './vendor/three.module.min.js';
import { sphere, cyl, mat, at, rbox, angleLerp, clamp, rand, pick } from './toy.js';
import { sfx } from './audio.js';
import { FIXED_COATS, NAMED_COATS, RANDOM_COATS, EYE_COLORS, DOG_COATS, isDog } from './data.js';

export const NEEDS = ['food', 'water', 'play', 'cuddle'];
export const NEED_ICON = { food: '🥫', water: '💧', play: '🧶', cuddle: '🤗' };

export function coatFor(name, seed = Math.random()) {
  if (isDog(name)) { const d = DOG_COATS[name]; return { dog: true, white: '#fbf8f3', nose: '#2b2b30', eyes: '#5a3a2a', stripe: d.spots || d.ear, pattern: d.spots ? 'spots' : 'plain', whiteChest: !!d.chest, ...d }; }
  if (FIXED_COATS[name]) return FIXED_COATS[name];
  const n = NAMED_COATS[name];
  if (n) return {
    white: '#fbf8f3', nose: '#e9a3a8', whiteMuzzle: n.pattern === 'tuxedo',
    stripedTail: n.pattern === 'tabby', stripedLegs: false, headStripes: n.pattern === 'tabby',
    whiteChest: n.pattern === 'tuxedo', whitePaws: n.pattern === 'tuxedo', ...n,
  };
  const r = (n) => { seed = (seed * 9301 + 49297) % 233280 / 233280; return Math.floor(seed * n); };
  const c = RANDOM_COATS[r(RANDOM_COATS.length)];
  return {
    white: '#fbf8f3', nose: '#e9a3a8', eyes: EYE_COLORS[r(EYE_COLORS.length)],
    whiteChest: c.pattern === 'tuxedo' || r(2) === 0, whitePaws: c.pattern === 'tuxedo' || r(2) === 0,
    whiteMuzzle: c.pattern === 'tuxedo', stripedTail: c.pattern === 'tabby', stripedLegs: false,
    headStripes: c.pattern === 'tabby', ...c,
  };
}

function furTexture(coat) {
  const W = 256, H = 128;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = coat.base; g.fillRect(0, 0, W, H);
  if (coat.pattern === 'tabby') {
    g.fillStyle = coat.stripe;
    for (let v = 0.2; v < 0.95; v += 0.11) {
      g.beginPath();
      for (let u = 0.45; u <= 1.06; u += 0.02) {
        const y = (v + Math.sin(u * 20) * 0.012) * H;
        g.rect(u * W, y, 0.025 * W, 0.035 * H);
      }
      g.fill();
    }
    // Rückenstreifen
    g.fillRect(0.72 * W, 0.15 * H, 0.06 * W, 0.85 * H);
  }
  if (coat.pattern === 'spots') {
    let s = 7;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = 0; i < 9; i++) {
      g.fillStyle = (i % 2 && coat.spot2) ? coat.spot2 : coat.stripe;
      g.beginPath(); g.ellipse((0.5 + rnd() * 0.5) * W, rnd() * H, 18 + rnd() * 16, 12 + rnd() * 12, 0, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = coat.white;
  if (coat.pattern === 'tuxedo') {
    g.beginPath(); g.ellipse(0.25 * W, 0.45 * H, 0.2 * W, 0.6 * H, 0, 0, Math.PI * 2); g.fill();
  } else if (coat.whiteChest) {
    g.beginPath(); g.ellipse(0.25 * W, 0.08 * H, 0.2 * W, 0.32 * H, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0.25 * W, 0.5 * H, 0.1 * W, 0.4 * H, 0, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const bodyGeo = (() => { const g = new THREE.SphereGeometry(0.3, 28, 18); g.rotateX(Math.PI / 2); return g; })();

export class Cat {
  constructor(name, coat, planner) {
    this.name = name;
    this.coat = coat;
    this.planner = planner;        // (from, to) => Wegpunkte
    this.group = new THREE.Group();
    this.rig = new THREE.Group(); this.group.add(this.rig);
    this.needs = { food: rand(0.15, 0.45), water: rand(0.15, 0.45), play: rand(0.1, 0.4), cuddle: rand(0.15, 0.45) }; // alle starten bei 0 Herzen
    this.state = 'idle'; this.stateT = rand(1, 3);
    this.path = []; this.onArrive = null; this.speed = 1.6;
    this.facing = rand(0, 6); this.targetFacing = this.facing;
    this.walkT = 0; this.anim = null; this.animT = 0; this.animDur = 0; this.busy = false;
    this.dog = !!coat?.dog;
    this.build();
    if (this.dog) this.dogify();
  }

  build() {
    const C = this.coat;
    const r = this.rig;
    const baseM = mat(C.base), whiteM = mat(C.white), stripeM = mat(C.stripe);
    // Körper
    this.bodyMesh = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ map: furTexture(C), roughness: 0.6 }));
    this.bodyMesh.scale.set(1, 0.9, 1.4); this.bodyMesh.castShadow = true;
    this.torso = at(new THREE.Group(), 0, 0.4, 0); this.torso.add(this.bodyMesh); r.add(this.torso);
    // Beine
    this.legs = [];
    for (const [x, z] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.24], [0.14, -0.24]]) {
      const p = at(new THREE.Group(), x, 0.32, z);
      p.add(at(cyl(0.065, 0.06, 0.3, baseM, 12), 0, -0.15, 0));
      if (C.stripedLegs) for (const y of [-0.08, -0.17]) { const ring = cyl(0.068, 0.068, 0.03, stripeM, 12); at(ring, 0, y, 0); p.add(ring); }
      const paw = sphere(0.075, C.whitePaws ? whiteM : baseM); paw.scale.set(1, 0.7, 1.2); at(paw, 0, -0.3, 0.02); p.add(paw);
      r.add(p); this.legs.push(p);
    }
    // Schwanz
    this.tail = [];
    let parent = at(new THREE.Group(), 0, 0.48, -0.38); r.add(parent);
    parent.rotation.x = -0.9;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Group();
      const striped = C.stripedTail && i % 2 === 1;
      const m = cyl(0.05 - i * 0.003, 0.055 - i * 0.003, 0.13, striped ? stripeM : baseM, 10);
      at(m, 0, 0.065, 0); seg.add(m);
      const j = sphere(0.052 - i * 0.003, striped ? stripeM : baseM, 10, 8); at(j, 0, 0.13, 0); seg.add(j);
      parent.add(seg); if (i) seg.position.y = 0.13;
      this.tail.push(seg); parent = seg;
    }
    // Kopf
    const h = this.head = at(new THREE.Group(), 0, 0.66, 0.42); r.add(h);
    const skull = sphere(0.26, baseM, 24, 18); skull.scale.set(1.05, 0.95, 0.95); h.add(skull);
    if (C.headStripes) {
      for (const [x, rz] of [[-0.07, 0.2], [0, 0], [0.07, -0.2]]) { const s = rbox(0.035, 0.12, 0.04, C.stripe, 0.015); at(s, x, 0.15, 0.2); s.rotation.set(-0.6, 0, rz); h.add(s); }
      for (const sx of [-1, 1]) { const s = rbox(0.12, 0.03, 0.04, C.stripe, 0.012); at(s, sx * 0.2, 0.0, 0.14); s.rotation.set(0, sx * 0.7, sx * 0.2); h.add(s); }
    }
    // Schnauze
    const muzzleCol = C.whiteMuzzle ? C.white : (C.pattern === 'tabby' ? '#efe8de' : C.base);
    for (const s of [-1, 1]) { const m = sphere(0.09, muzzleCol, 16, 12); m.scale.set(1, 0.8, 0.8); at(m, s * 0.06, -0.08, 0.21); h.add(m); }
    const chin = sphere(0.07, C.whiteMuzzle || C.whiteChest ? C.white : C.base, 12, 10); at(chin, 0, -0.15, 0.17); h.add(chin);
    const nose = sphere(0.04, C.nose, 12, 8); nose.scale.set(1.3, 0.8, 0.8); at(nose, 0, -0.02, 0.27); h.add(nose);
    if (C.noseSpot) { const sp = sphere(0.035, '#1f1d22', 10, 8); sp.scale.set(1, 0.7, 0.5); at(sp, 0.06, 0.0, 0.255); h.add(sp); }
    // Augen
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); at(e, s * 0.1, 0.06, 0.2);
      const iris = sphere(0.07, C.eyes, 16, 12); iris.scale.set(1, 1, 0.6); e.add(iris);
      const pupil = sphere(0.04, '#111', 12, 8); pupil.scale.set(0.55, 1.1, 0.5); at(pupil, 0, 0, 0.035); e.add(pupil);
      const glint = sphere(0.016, '#fff', 8, 6); at(glint, 0.02, 0.025, 0.05); e.add(glint);
      h.add(e); this.eyes.push(e);
    }
    // Ohren
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); at(ear, s * 0.15, 0.2, 0); ear.rotation.z = -s * 0.35;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), baseM); outer.rotation.y = Math.PI / 4; outer.scale.z = 0.5; at(outer, 0, 0.06, 0); outer.castShadow = true;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 4), mat('#f4b6be')); inner.rotation.y = Math.PI / 4; inner.scale.z = 0.4; at(inner, 0, 0.05, 0.03);
      ear.add(outer, inner); h.add(ear);
    }
    // Schnurrhaare
    const wm = new THREE.LineBasicMaterial({ color: C.base === '#fbf8f3' || C.whiteMuzzle ? '#bbb' : '#fff' });
    for (const s of [-1, 1]) for (const dy of [-0.02, -0.06]) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * 0.1, dy - 0.05, 0.24), new THREE.Vector3(s * 0.34, dy - 0.02 + (dy + 0.04) * 1.2, 0.16)]);
      h.add(new THREE.Line(g, wm));
    }
    r.traverse(o => { if (o.isMesh || o.isLine) o.userData.cat = this; });
  }

  // Aus der Katze wird ein Hund: längere Schnauze, Schlappohren, keine Schnurrhaare, etwas größer
  dogify() {
    const C = this.coat, h = this.head;
    for (const o of [...h.children]) { if (o.isLine) h.remove(o); else if (o.isGroup && o !== this.eyes[0] && o !== this.eyes[1]) h.remove(o); }
    // Schnauze nach vorne
    const snout = rbox(0.2, 0.16, 0.22, C.chest || C.base, 0.07); at(snout, 0, -0.07, 0.27); h.add(snout);
    const nose = sphere(0.055, '#2b2b30', 12, 8); at(nose, 0, -0.02, 0.39); h.add(nose);
    const tongue = rbox(0.07, 0.02, 0.08, '#ff8fb0', 0.01); at(tongue, 0, -0.15, 0.32); h.add(tongue);
    // Schlappohren
    this.ears = [];
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); at(ear, s * 0.2, 0.12, 0); ear.rotation.z = s * 0.25;
      const e = sphere(0.1, C.ear || C.base, 12, 8); e.scale.set(0.6, 1.5, 0.9); at(e, 0, -0.1, 0); ear.add(e);
      h.add(ear); this.ears.push(ear);
    }
    if (C.fluffy) for (let i = 0; i < 6; i++) { const f = sphere(0.1, C.base, 8, 6); at(f, Math.cos(i) * 0.15, 0.12 + (i % 2) * 0.05, Math.sin(i) * 0.1 - 0.05); h.add(f); }
    this.rig.scale.setScalar(1.12);
    // kürzerer, wedelnder Schwanz
    this.tail.slice(4).forEach(s => { s.visible = false; });
    this.rig.traverse(o => { if (o.isMesh || o.isLine) o.userData.cat = this; });
  }

  voice() { (this.dog ? sfx.woof : sfx.meow)(); }

  // Halsband aus dem Katzenladen
  setCollar(color) {
    if (this.collar) { this.rig.remove(this.collar); this.collar = null; }
    if (!color) return;
    const c = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), mat(color));
    ring.rotation.x = Math.PI / 2 - 0.55; c.add(ring);
    const bell = sphere(0.045, '#ffd23f', 10, 8); at(bell, 0, -0.09, 0.15); c.add(bell);
    at(c, 0, 0.57, 0.36);
    c.traverse(o => { o.userData.cat = this; });
    this.rig.add(c); this.collar = c;
  }

  // Schleife (am Ohr) oder Halstuch vom Katzenfriseur: { kind: 'bow' | 'scarf', color }
  setStyle(st) {
    if (this.styleObj) { this.styleObj.parent?.remove(this.styleObj); this.styleObj = null; }
    if (!st) return;
    const g = new THREE.Group();
    if (st.kind === 'bow') {
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), mat(st.color)); w.rotation.z = s * Math.PI / 2; at(w, s * 0.07, 0, 0); g.add(w); }
      g.add(sphere(0.04, st.color, 10, 8));
      at(g, 0.17, 0.2, 0.06); g.rotation.z = -0.35; this.head.add(g);
    } else {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 8, 24), mat(st.color)); band.rotation.x = Math.PI / 2 - 0.55; g.add(band);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 3), mat(st.color)); tip.rotation.x = Math.PI; at(tip, 0, -0.1, 0.13); g.add(tip);
      at(g, 0, 0.55, 0.35); this.rig.add(g);
    }
    g.traverse(o => { o.userData.cat = this; });
    this.styleObj = g;
  }

  get position() { return this.group.position; }

  happiness() {
    // 0 Herzen am Anfang, jede erfüllte Bitte bringt ein Herz dazu (höchstens 3)
    const full = NEEDS.filter(n => this.needs[n] > 0.5).length;
    return Math.min(3, full);
  }
  wish() {
    let best = null, v = 0.45;
    for (const n of NEEDS) if (this.needs[n] < v) { v = this.needs[n]; best = n; }
    return best;
  }
  fulfil(need, amount = 1) { this.needs[need] = clamp(this.needs[need] + amount, 0, 1); }

  goTo(x, z, cb, speed = 1.6) {
    this.speed = speed;
    this.goingPerch = null; // ein neuer Weg hebt eine Kratzbaum-Reservierung auf
    const from = this.position;
    this.path = this.planner ? this.planner(from, new THREE.Vector3(x, 0, z)) : [new THREE.Vector3(x, 0, z)];
    this.onArrive = cb || null;
    this.state = 'walk';
    if (!this.path.length) { this.state = 'idle'; cb && cb(); }
  }
  play(anim, dur, cb) { this.anim = anim; this.animT = 0; this.animDur = dur; this.animCb = cb || null; this.state = 'anim'; }
  faceTowards(x, z) { this.targetFacing = Math.atan2(x - this.position.x, z - this.position.z); }

  update(dt, time, wander) {
    // Bedürfnisse sinken sehr langsam, aber nie unter "zufrieden"-Grenze hinaus in etwas Trauriges
    for (const n of NEEDS) this.needs[n] = Math.max(0.05, this.needs[n] - dt / 260);

    let moving = false;
    if (this.state === 'walk') {
      const tgt = this.path[0];
      if (!tgt) { this.state = 'idle'; this.stateT = rand(2, 5); const cb = this.onArrive; this.onArrive = null; cb && cb(); }
      else {
        const dx = tgt.x - this.position.x, dz = tgt.z - this.position.z;
        const d = Math.hypot(dx, dz), step = this.speed * dt;
        if (d <= step) { this.position.x = tgt.x; this.position.z = tgt.z; this.path.shift(); }
        else { this.position.x += dx / d * step; this.position.z += dz / d * step; this.targetFacing = Math.atan2(dx, dz); moving = true; }
      }
    } else if (this.state === 'idle' && !this.busy && wander) {
      this.stateT -= dt;
      if (this.stateT <= 0) {
        const p = wander();
        if (Math.random() < 0.25) this.play('sleep', rand(6, 10));
        else if (p) this.goTo(p.x, p.z, null, rand(1.1, 1.8));
        this.stateT = rand(3, 7);
      }
    }
    this.facing = angleLerp(this.facing, this.targetFacing, clamp(dt * 8, 0, 1));
    if (!this.held) this.group.rotation.y = this.facing;

    // Animationen
    if (moving) this.walkT += dt * this.speed * 7;
    const sw = moving ? Math.sin(this.walkT) : 0;
    this.legs.forEach((l, i) => { l.rotation.x = sw * 0.5 * ((i === 0 || i === 3) ? 1 : -1); });
    let torsoRot = 0, headRot = 0, headY = 0.66, rigY = moving ? Math.abs(Math.sin(this.walkT)) * 0.03 : 0;
    let tailWave = 0.3 + (this.happiness() === 3 ? 0.25 : 0);
    if (this.state === 'idle' && !moving && !this.held) { torsoRot = -0.35; headY = 0.74; }
    if (this.state === 'anim') {
      this.animT += dt;
      const p = this.animT / this.animDur;
      if (this.anim === 'eat') { headRot = 0.7; headY = 0.5 + Math.sin(this.animT * 10) * 0.02; }
      if (this.anim === 'pounce') { rigY = Math.abs(Math.sin(this.animT * 5)) * 0.45; torsoRot = -Math.abs(Math.sin(this.animT * 5)) * 0.5; tailWave = 0.8; }
      if (this.anim === 'sit') { torsoRot = -0.35; headY = 0.74; headRot = -0.15; }
      if (this.anim === 'sleep') { rigY = -0.2; headY = 0.5; headRot = 0.25; tailWave = 0.05; this.legs.forEach(l => { l.rotation.x = 1.4; }); }
      if (this.anim === 'hop') { rigY = Math.sin(clamp(p, 0, 1) * Math.PI) * 0.4; }
      if (p >= 1) { this.state = 'idle'; this.stateT = rand(1, 3); const cb = this.animCb; this.animCb = null; this.anim = null; cb && cb(); }
    }
    if (this.held) { torsoRot = 0; headRot = -0.2; tailWave = 0.15; this.legs.forEach(l => { l.rotation.x = 0.9; }); }
    this.torso.rotation.x += (torsoRot - this.torso.rotation.x) * clamp(dt * 8, 0, 1);
    this.head.rotation.x += (headRot - this.head.rotation.x) * clamp(dt * 8, 0, 1);
    this.head.position.y += (headY - this.head.position.y) * clamp(dt * 8, 0, 1);
    this.rig.position.y = rigY;
    this.tail.forEach((s, i) => { s.rotation.z = Math.sin(time * 2.2 - i * 0.6) * tailWave * 0.35; s.rotation.x = 0.12; });
    // Blinzeln
    const blink = this.anim === 'sleep' ? 0.1 : (time + this.name.length) % 4 < 0.12 ? 0.15 : 1;
    this.eyes.forEach(e => { e.scale.y = blink; });
  }
}

export function randomCatNames(all, count, fixed = ['Biscat', 'Eva']) {
  const rest = all.filter(n => !fixed.includes(n));
  const out = [...fixed];
  while (out.length < count && rest.length) out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  return out;
}
export { pick };
