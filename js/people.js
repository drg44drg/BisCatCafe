// Spielzeugfiguren: Kinder, Erwachsene, Großeltern. Laufen, sitzen,
// Tablett tragen, links-rechts schauen, winken.
import * as THREE from './vendor/three.module.min.js';
import { rbox, sphere, cyl, mat, at, angleLerp, clamp } from './toy.js';
import { PALETTE, DEFAULT_COLORS } from './data.js';
import { sfx } from './audio.js';

const LOOKS = {
  girl: { hair: 'pigtails', skirt: true },
  girl2: { hair: 'ponytail', skirt: false },
  boy: { hair: 'short' },
  boy2: { hair: 'tuft' },
  woman: { hair: 'long', skirt: true },
  man: { hair: 'short' },
  grandma: { hair: 'bun', skirt: true, glasses: true },
  grandpa: { hair: 'sides', glasses: true },
};

export function colorsFor(look, idx) {
  const c = idx || DEFAULT_COLORS[look] || DEFAULT_COLORS.boy;
  return {
    skin: PALETTE.skin[c.skin % PALETTE.skin.length],
    hair: PALETTE.hair[c.hair % PALETTE.hair.length],
    shirt: PALETTE.shirt[c.shirt % PALETTE.shirt.length],
    pants: PALETTE.pants[c.pants % PALETTE.pants.length],
  };
}

export class Person {
  constructor({ look = 'boy', age = 'child', colors = null } = {}) {
    this.look = look; this.age = age;
    this.colorIdx = colors || { ...DEFAULT_COLORS[look] };
    this.group = new THREE.Group();
    this.body = new THREE.Group();          // wird skaliert / wippt
    this.group.add(this.body);
    this.scale = age === 'child' ? 0.66 : 1;
    this.body.scale.setScalar(this.scale);
    this.speed = age === 'child' ? 3.0 : 3.2;
    this.path = []; this.onArrive = null;
    this.walkT = 0; this.moving = false;
    this.pose = 'stand'; this.poseT = 0;
    this.facing = 0; this.targetFacing = 0;
    this.lookTimer = 0; this.waveTimer = 0; this.hop = 0; this.stepAcc = 0;
    this.build();
  }

  build() {
    const b = this.body;
    while (b.children.length) b.remove(b.children[0]);
    const C = colorsFor(this.look, this.colorIdx);
    const L = LOOKS[this.look] || LOOKS.boy;
    const child = this.age === 'child';
    this.colors = C;
    const sw = this.swim || null;   // Farbe der Badesachen (nur in der Schwimmhalle)

    // Beine
    this.legs = [];
    for (const s of [-1, 1]) {
      const pivot = at(new THREE.Group(), s * 0.17, 0.72, 0);
      if (sw) {
        // Badesachen: kurze Badehose/Badeanzug-Beinteil, Beine und Füße barfuß
        pivot.add(at(rbox(0.3, 0.24, 0.34, sw, 0.08), 0, -0.1, 0));
        pivot.add(at(rbox(0.24, 0.42, 0.28, C.skin, 0.1), 0, -0.4, 0));
        pivot.add(at(rbox(0.26, 0.12, 0.38, C.skin, 0.06), 0, -0.64, 0.05));
      } else {
        pivot.add(at(rbox(0.28, 0.62, 0.32, C.pants, 0.1), 0, -0.3, 0));
        pivot.add(at(rbox(0.3, 0.16, 0.42, '#3b3340', 0.07), 0, -0.64, 0.05));
      }
      b.add(pivot); this.legs.push(pivot);
    }
    // Rumpf
    b.add(at(rbox(0.74, 0.72, 0.46, sw || C.shirt, 0.14), 0, 1.08, 0));
    if (sw) { for (const x of [-0.2, 0.2]) b.add(at(rbox(0.12, 0.05, 0.05, '#ffffff', 0.02), x, 1.32, 0.23)); }
    else if (L.skirt) {
      const sk = cyl(0.36, 0.5, 0.42, C.pants, 20);
      at(sk, 0, 0.72, 0); b.add(sk);
    }
    // Arme
    this.arms = [];
    for (const s of [-1, 1]) {
      const pivot = at(new THREE.Group(), s * 0.47, 1.36, 0);
      if (sw) { pivot.add(at(rbox(0.23, 0.2, 0.27, sw, 0.08), 0, -0.08, 0)); pivot.add(at(rbox(0.19, 0.42, 0.22, C.skin, 0.09), 0, -0.34, 0)); }
      else pivot.add(at(rbox(0.22, 0.58, 0.26, C.shirt, 0.1), 0, -0.26, 0));
      pivot.add(at(sphere(0.13, C.skin), 0, -0.6, 0));
      b.add(pivot); this.arms.push(pivot);
    }
    // Kopf
    this.head = at(new THREE.Group(), 0, 1.5, 0);
    b.add(this.head);
    const hs = child ? 1.22 : 1;
    this.head.scale.setScalar(hs);
    const h = this.head;
    h.add(at(cyl(0.12, 0.14, 0.12, C.skin), 0, 0.02, 0));
    h.add(at(sphere(0.38, C.skin, 24, 18), 0, 0.38, 0));
    // Gesicht
    for (const s of [-1, 1]) {
      const eye = sphere(0.055, '#222'); at(eye, s * 0.13, 0.42, 0.34); h.add(eye);
      const glint = sphere(0.018, '#fff'); at(glint, s * 0.13 + 0.02, 0.44, 0.39); h.add(glint);
      const cheek = sphere(0.06, mat('#ff9fae', { transparent: true, opacity: 0.6 })); cheek.scale.set(1, 0.6, 0.4); at(cheek, s * 0.22, 0.3, 0.3); h.add(cheek);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI), mat('#8a3b3b'));
    smile.rotation.z = Math.PI; at(smile, 0, 0.3, 0.35); h.add(smile);
    // Haare
    // Frisur aus Mama Stephanies Friseur (bleibt an der Figur wie Kleidung)
    const hd = this.hairdo || {};
    this.addHair(h, hd.style || L.hair, hd.color || C.hair);
    if (hd.streaks) this.addStreaks(h, hd.style || L.hair, hd.streaks);
    if (hd.clip) this.addClip(h, hd.clip);
    if (L.glasses) {
      const gm = mat('#4a4a5a');
      for (const s of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 20), gm);
        at(ring, s * 0.13, 0.42, 0.36); h.add(ring);
      }
      const bridge = rbox(0.08, 0.025, 0.025, '#4a4a5a', 0.01); at(bridge, 0, 0.43, 0.37); h.add(bridge);
    }
    // Tablett (wird beim Kellnern gezeigt)
    this.tray = new THREE.Group();
    const plate = cyl(0.42, 0.42, 0.05, '#e9e4dc', 28); this.tray.add(plate);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 28), mat('#c9a77a')); rim.rotation.x = Math.PI / 2; at(rim, 0, 0.03, 0); this.tray.add(rim);
    at(this.tray, 0, 1.22, 0.6); this.tray.visible = false;
    b.add(this.tray);
    this.trayItems = new THREE.Group(); at(this.trayItems, 0, 0.32, 0); this.tray.add(this.trayItems);
    // Halteplatz für Katze im Arm
    this.holdSpot = at(new THREE.Group(), 0, 1.0, 0.45); b.add(this.holdSpot);

    if (!sw) this.applyWear();
    b.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.person = this; } });
  }

  addHair(h, style, color) {
    const capGeo = new THREE.SphereGeometry(0.41, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const cap = () => { const m = new THREE.Mesh(capGeo, mat(color)); at(m, 0, 0.4, -0.02); m.rotation.x = -0.25; m.castShadow = true; return m; };
    if (style !== 'sides') h.add(cap());
    if (style === 'short' || style === 'tuft') {
      const fr = rbox(0.5, 0.12, 0.2, color, 0.06); at(fr, 0.04, 0.68, 0.24); fr.rotation.z = -0.15; h.add(fr);
      if (style === 'tuft') { const t = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 10), mat(color)); at(t, 0.05, 0.84, 0.05); t.rotation.z = -0.3; h.add(t); }
    }
    if (style === 'long') {
      h.add(at(rbox(0.78, 0.7, 0.28, color, 0.12), 0, 0.22, -0.2));
      const fr = rbox(0.6, 0.12, 0.16, color, 0.06); at(fr, 0, 0.68, 0.26); h.add(fr);
    }
    if (style === 'pigtails') {
      for (const s of [-1, 1]) { const p = sphere(0.17, color); at(p, s * 0.42, 0.42, -0.08); h.add(p); const band = sphere(0.06, '#ff5d8f'); at(band, s * 0.36, 0.5, -0.06); h.add(band); }
      const fr = rbox(0.56, 0.12, 0.16, color, 0.06); at(fr, 0, 0.68, 0.26); h.add(fr);
    }
    if (style === 'ponytail') {
      const p = sphere(0.18, color); p.scale.set(0.9, 1.4, 0.9); at(p, 0, 0.4, -0.45); h.add(p);
      const band = sphere(0.07, '#ffd23f'); at(band, 0, 0.62, -0.38); h.add(band);
      const fr = rbox(0.56, 0.12, 0.16, color, 0.06); at(fr, -0.04, 0.68, 0.26); fr.rotation.z = 0.15; h.add(fr);
    }
    if (style === 'braids') {
      // zwei geflochtene Zöpfe: Kugelreihen nach unten
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) { const b = sphere(0.1 - k * 0.008, color); at(b, s * 0.36, 0.3 - k * 0.15, -0.12); h.add(b); }
        h.add(at(sphere(0.06, '#ff5d8f'), s * 0.36, -0.29, -0.12));
      }
      const fr = rbox(0.56, 0.12, 0.16, color, 0.06); at(fr, 0, 0.68, 0.26); h.add(fr);
    }
    if (style === 'sidetail') {
      // Zopf oben an der Seite
      const p = sphere(0.17, color); p.scale.set(0.9, 1.3, 0.9); at(p, 0.4, 0.78, -0.05); p.rotation.z = -0.6; h.add(p);
      h.add(at(sphere(0.07, '#9a7ec8'), 0.3, 0.74, -0.03));
      const fr = rbox(0.56, 0.12, 0.16, color, 0.06); at(fr, -0.04, 0.68, 0.26); fr.rotation.z = 0.12; h.add(fr);
    }
    if (style === 'curly') {
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const c = sphere(0.14, color); at(c, Math.sin(a) * 0.36, 0.55 + Math.cos(a * 2) * 0.08, Math.cos(a) * 0.3 - 0.06); h.add(c); }
      for (let k = 0; k < 5; k++) { const c = sphere(0.13, color); at(c, -0.3 + k * 0.15, 0.78, 0.05); h.add(c); }
    }
    if (style === 'bob') {
      h.add(at(rbox(0.86, 0.42, 0.62, color, 0.16), 0, 0.42, -0.1));
      const fr = rbox(0.62, 0.14, 0.16, color, 0.06); at(fr, 0, 0.66, 0.26); h.add(fr);
    }
    if (style === 'bun') { const bun = sphere(0.2, color); at(bun, 0, 0.82, -0.18); h.add(bun); }
    if (style === 'sides') {
      for (const s of [-1, 1]) { const p = sphere(0.16, color); p.scale.set(0.6, 0.9, 1.2); at(p, s * 0.36, 0.42, -0.08); h.add(p); }
      const back = sphere(0.2, color); back.scale.set(1.5, 0.8, 0.6); at(back, 0, 0.36, -0.3); h.add(back);
    }
  }

  // Strähnchen: ein paar farbige Streifen über dem Haar
  addStreaks(h, style, color) {
    if (style === 'sides') return;
    for (const x of [-0.2, 0, 0.2]) { const st = rbox(0.08, 0.05, 0.42, color, 0.02); at(st, x, 0.74, 0.05); st.rotation.x = -0.15; h.add(st); }
    if (style === 'long' || style === 'bob') for (const x of [-0.25, 0.25]) h.add(at(rbox(0.07, 0.5, 0.05, color, 0.02), x, 0.24, -0.35));
  }

  // Haarspange: kleine Schleife über dem Ohr
  addClip(h, color) {
    for (const s of [-1, 1]) { const l = sphere(0.08, color); l.scale.set(1.3, 0.8, 0.5); at(l, -0.3 + s * 0.09, 0.7, 0.2); h.add(l); }
    h.add(at(sphere(0.045, '#ffffff'), -0.3, 0.7, 0.24));
  }

  setHairdo(hd) { this.hairdo = hd || null; this.rebuild(); }
  // Neu aufbauen (Frisur, Kleidung) und dabei einen getragenen Einkaufskorb mitnehmen
  rebuild() {
    const carry = !!this.basket?.visible;
    this.basket = null;
    this.build();
    if (carry) this.setBasket(true);
  }

  // Sachen aus dem Modeladen tragen (Liste von Ids, siehe WEAR in data.js)
  setWear(list) { this.wear = list || []; this.rebuild(); }
  // Badesachen an (Farbe) oder aus (null): Schwimmshirt mit kurzen Ärmeln und Badehose, nie ohne
  setSwim(color) { if ((this.swim || null) === (color || null)) return; this.swim = color || null; this.rebuild(); }
  applyWear() {
    const w = new Set(this.wear || []);
    if (!w.size) return;
    const b = this.body, h = this.head;
    if (w.has('dress')) {
      b.add(at(rbox(0.78, 0.74, 0.5, '#ff8fc8', 0.15), 0, 1.08, 0));
      b.add(at(cyl(0.4, 0.62, 0.55, '#ff8fc8', 22), 0, 0.68, 0));
      for (const x of [-0.18, 0, 0.18]) b.add(at(sphere(0.05, '#ffffff'), x, 1.2, 0.25));
    }
    if (w.has('necklace')) {
      const n = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), mat('#ffd23f', { metalness: 0.3, roughness: 0.3 }));
      n.rotation.x = Math.PI / 2 - 0.35; at(n, 0, 1.4, 0.06); b.add(n);
      b.add(at(sphere(0.07, '#ff5d8f'), 0, 1.3, 0.26));
    }
    if (w.has('bracelet')) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 18), mat('#9a7ec8'));
      r.rotation.x = Math.PI / 2; at(r, 0, -0.48, 0); this.arms[1].add(r);
    }
    if (w.has('catears')) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.03, 8, 24, Math.PI), mat('#2b2b30'));
      at(band, 0, 0.42, 0.02); band.rotation.y = 0; h.add(band);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), mat('#2b2b30')); at(ear, s * 0.24, 0.8, 0.02); ear.rotation.z = -s * 0.35; h.add(ear);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 4), mat('#ffb3c6')); at(inner, s * 0.235, 0.79, 0.07); inner.rotation.z = -s * 0.35; h.add(inner);
      }
    }
    if (w.has('hat')) {
      h.add(at(cyl(0.58, 0.58, 0.05, '#f2d16b', 28), 0, 0.68, 0));
      h.add(at(cyl(0.3, 0.33, 0.28, '#f2d16b', 22), 0, 0.82, 0));
      h.add(at(cyl(0.335, 0.335, 0.08, '#ff5d8f', 22), 0, 0.73, 0));
    }
    if (w.has('beanie')) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#3c8ce8'));
      at(dome, 0, 0.5, 0); h.add(dome);
      h.add(at(cyl(0.43, 0.43, 0.1, '#ffffff', 22), 0, 0.52, 0));
      h.add(at(sphere(0.1, '#ffd23f'), 0, 0.93, 0));
    }
    if (w.has('hairband')) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 24, Math.PI), mat('#ff5d8f'));
      at(band, 0, 0.45, 0.04); h.add(band);
      for (const s of [-1, 1]) { const loop = sphere(0.09, '#ff5d8f'); loop.scale.set(1.3, 0.8, 0.5); at(loop, 0.18 + s * 0.11, 0.8, 0.18); h.add(loop); }
      h.add(at(sphere(0.05, '#ffd23f'), 0.18, 0.8, 0.2));
    }
    if (w.has('crown')) {
      const gold = mat('#ffd23f', { metalness: 0.4, roughness: 0.3 });
      h.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 20, 1, true), gold), 0, 0.8, 0));
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), gold); at(sp, Math.sin(a) * 0.25, 0.94, Math.cos(a) * 0.25); h.add(sp); }
      h.add(at(sphere(0.05, '#e8463c'), 0, 0.82, 0.27));
    }
    if (w.has('glasses')) {
      const gm = mat('#1f1d22');
      for (const s of [-1, 1]) { const g = cyl(0.1, 0.1, 0.03, gm, 16); g.rotation.x = Math.PI / 2; at(g, s * 0.14, 0.43, 0.37); h.add(g); }
      h.add(at(rbox(0.1, 0.025, 0.025, '#1f1d22', 0.01), 0, 0.45, 0.38));
    }
  }

  setColors(idx) { this.colorIdx = { ...idx }; this.rebuild(); }

  get position() { return this.group.position; }

  walkTo(points, onArrive) {
    this.path = points.map(p => p.clone ? p.clone() : new THREE.Vector3(p.x, 0, p.z));
    this.onArrive = onArrive || null;
    this.moving = this.path.length > 0;
    if (!this.moving && onArrive) onArrive();
  }
  stop() { this.path = []; this.moving = false; this.onArrive = null; }

  faceTowards(x, z) { this.targetFacing = Math.atan2(x - this.position.x, z - this.position.z); }

  // Einkaufskorb in der Hand (nach dem Einkaufen bis in die Café-Küche)
  setBasket(on) {
    if (on && !this.basket) {
      const k = new THREE.Group();
      const body = cyl(0.24, 0.19, 0.26, '#c98b4a', 16); at(body, 0, -0.13, 0); k.add(body);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 18), mat('#a8692f')); rim.rotation.x = Math.PI / 2; k.add(rim);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16, Math.PI), mat('#a8692f')); at(handle, 0, 0, 0); k.add(handle);
      [['#e8463c', -0.08, 0.04], ['#ffd23f', 0.09, 0.02], ['#45b860', 0, -0.08]].forEach(([c, x, z]) => { const f = sphere(0.09, c); at(f, x, 0.04, z); k.add(f); });
      const bread = rbox(0.12, 0.1, 0.28, '#d9a35a', 0.04); bread.rotation.x = -0.6; at(bread, 0.04, 0.1, 0.05); k.add(bread);
      k.traverse(o => { if (o.isMesh) o.castShadow = true; });
      k.scale.setScalar(1.3); at(k, 0, -0.9, 0.05);
      this.arms[0].add(k); this.basket = k;
    }
    if (this.basket) this.basket.visible = !!on;
  }
  setPose(p) { this.pose = p; this.tray.visible = p === 'tray'; }
  lookAround(dur = 2.2) { this.lookTimer = dur; this.lookDur = dur; }
  wave(dur = 1.5) { this.waveTimer = dur; }
  jump() { this.hop = 1; }

  update(dt, time) {
    let speedNow = 0;
    if (this.moving && this.path.length) {
      const tgt = this.path[0];
      const dx = tgt.x - this.position.x, dz = tgt.z - this.position.z;
      const d = Math.hypot(dx, dz);
      const step = this.speed * dt;
      if (d <= step) {
        this.position.x = tgt.x; this.position.z = tgt.z;
        this.path.shift();
        if (!this.path.length) {
          this.moving = false;
          const cb = this.onArrive; this.onArrive = null;
          if (cb) cb();
        }
      } else {
        this.position.x += dx / d * step; this.position.z += dz / d * step;
        this.targetFacing = Math.atan2(dx, dz);
        speedNow = this.speed;
      }
    }
    this.facing = angleLerp(this.facing, this.targetFacing, clamp(dt * 10, 0, 1));
    this.group.rotation.y = this.facing;

    // Animation
    const walking = speedNow > 0;
    if (walking) {
      this.walkT += dt * 9;
      this.stepAcc += dt;
      if (this.stepAcc > 0.3) { this.stepAcc = 0; if (this.isPlayer) sfx.step(); }
    }
    const sw = walking ? Math.sin(this.walkT) : 0;
    const sitting = this.pose === 'sit';
    this.legs.forEach((l, i) => {
      const target = sitting ? -Math.PI / 2 : this.pose === 'flamingo' ? (i ? 0 : 1.3) : this.pose === 'kick' ? (i ? -1.3 : 0.2) : this.pose === 'swim' ? Math.sin(time * 10) * 0.35 * (i ? 1 : -1) : sw * 0.6 * (i ? 1 : -1);
      l.rotation.x += (target - l.rotation.x) * clamp(dt * 14, 0, 1);
    });
    this.arms.forEach((a, i) => {
      let tx = walking ? sw * 0.6 * (i ? -1 : 1) : 0;
      let tz = 0;
      if (this.pose === 'tray' || this.pose === 'hold') tx = -1.3;
      if (sitting) tx = -0.5;
      if (this.pose === 'up') tx = -2.9;
      if (this.pose === 'swim') tx = -1.6 + Math.sin(time * 5 + (i ? Math.PI : 0)) * 1.5;   // Kraulen                      // Arme hoch (Klettern, Reck)
      if (this.pose === 'wide' || this.pose === 'flamingo' || this.pose === 'kick') tz = i ? 1.35 : -1.35;        // Arme zur Seite (Balancieren)
      if (this.waveTimer > 0 && i === 1) { tx = -2.8; tz = Math.sin(time * 14) * 0.4; }
      a.rotation.x += (tx - a.rotation.x) * clamp(dt * 12, 0, 1);
      a.rotation.z += (tz - a.rotation.z) * clamp(dt * 12, 0, 1);
    });
    this.waveTimer = Math.max(0, this.waveTimer - dt);
    // Kopf: links-rechts schauen
    let hy = 0;
    if (this.lookTimer > 0) {
      this.lookTimer -= dt;
      const p = 1 - this.lookTimer / this.lookDur;
      hy = Math.sin(p * Math.PI * 2) * 1.0;
    }
    this.head.rotation.y += (hy - this.head.rotation.y) * clamp(dt * 10, 0, 1);
    // Wippen / Hüpfen
    let y = walking ? Math.abs(Math.sin(this.walkT)) * 0.06 : Math.sin(time * 2 + this.group.id) * 0.01;
    if (this.hop > 0) { this.hop = Math.max(0, this.hop - dt * 2.5); y += Math.sin(this.hop * Math.PI) * 0.4; }
    const sitY = sitting ? (this.sitHeight ?? 0.5) - 0.72 * this.scale : 0;
    this.body.position.y = y + sitY;
  }
}

// Eine Gruppe aus Spielfigur und Begleitung (z.B. Mama mit Kind)
export class Party {
  constructor(figure, colorsList) {
    this.members = figure.members.map((m, i) => new Person({ look: m.look, age: m.age, colors: colorsList?.[i] }));
    this.group = new THREE.Group();
    this.members.forEach(m => this.group.add(m.group));
    this.setLeader(0);
  }
  // Bei Paaren: wer gerade gesteuert wird (die andere Figur läuft mit)
  setLeader(i) {
    i = Math.max(0, Math.min(this.members.length - 1, i | 0));
    this.leaderIdx = i;
    this.leader = this.members[i];
    this.members.forEach(m => { m.isPlayer = m === this.leader; });
    this.followers = this.members.filter(m => m !== this.leader);
  }
  // Begleitung aus der Familie (läuft mit, wird nie gesteuert)
  addGuest(p) {
    this.removeGuest();
    p.guest = true; this.guest = p;
    p.position.copy(this.leader.position); p.position.x -= 0.9;
    this.members.push(p); this.group.add(p.group);
    this.setLeader(this.leaderIdx);
  }
  removeGuest() {
    const g = this.guest;
    if (!g) return null;
    this.members = this.members.filter(m => m !== g);
    this.group.remove(g.group); this.guest = null;
    this.setLeader(this.leaderIdx);
    return g;
  }
  placeAt(x, z, facing = 0) {
    this.members.forEach((m) => {
      const f = m !== this.leader;
      m.position.set(x + (f ? -0.9 : 0), 0, z + (f ? -0.2 : 0));
      m.facing = m.targetFacing = facing;
    });
  }
  update(dt, time) {
    this.leader.update(dt, time);
    for (const f of this.followers) {
      // Begleitung hält sich links neben/hinter der Spielfigur
      const L = this.leader;
      const a = L.facing;
      const side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); // rechts
      const back = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const want = L.position.clone().addScaledVector(side, 0.85).addScaledVector(back, L.moving ? -0.6 : -0.1);
      const dx = want.x - f.position.x, dz = want.z - f.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.12) {
        f.path = [want]; f.moving = true;
        f.speed = clamp(d * 3, 1.5, L.speed * 1.4);
      } else if (!L.moving) {
        f.targetFacing = L.facing;
      }
      if (L.lookTimer > 0 && f.lookTimer <= 0) f.lookAround(L.lookTimer);
      f.update(dt, time);
    }
  }
}
