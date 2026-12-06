// Paket 4 der Überarbeitung (Stil Bilderbuch): Leben an den Häusern.
// Ab und zu geht ein Fenster auf und jemand lehnt sich heraus, winkt oder gießt die
// Blumen. Katzen sitzen auf Fensterbänken, bunte Windrädchen drehen sich in den
// Blumenkästen, Wäsche hängt über dem Balkon und Tauben trippeln auf dem Sims.
// (Dächer und Kamine liegen außerhalb des Bildes, darum passiert alles weiter unten.)
// Alles ist klein gebaut und wird nur in der Nähe der Kamera bewegt (iPhone bleibt flüssig).
import * as THREE from './vendor/three.module.min.js';
import { rbox, sphere, cyl, at, mat, rand, pick, clamp } from './toy.js';
import { houseRandom, sbox } from './fassade.js';
import { sfx } from './audio.js';

const SKIN = ['#ffd9b8', '#f2c29b', '#d9a070', '#a86d45', '#7a4a2c'];
const HAIR = ['#3b2a20', '#6b4423', '#d9a441', '#1e1a1a', '#b8502c', '#e8e4dc'];
const SHIRT = ['#e8463c', '#3c8ce8', '#ffd23f', '#45b860', '#ff8fb8', '#9a5ce0', '#ffffff', '#ff8f3c'];
const CATS = [['#3a3a3a', '#ffffff'], ['#f0a050', '#fff3e0'], ['#9a9aa2', '#ffffff'], ['#c9b8a0', '#ffffff'], ['#f6f0e6', '#ffd9d0']];
const CLOTH = ['#ff8fb8', '#8fd0ff', '#ffd23f', '#ffffff', '#b8e88f', '#e8463c'];

function noShadow(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); return o; }

// Oberkörper, der sich aus dem Fenster lehnt (statt einer ganzen Figur: viel weniger Teile)
function makeBust() {
  const g = new THREE.Group();
  const old = Math.random() < 0.2, kid = !old && Math.random() < 0.35;
  const skin = pick(SKIN), hair = old ? '#e8e4dc' : pick(HAIR), shirt = pick(SHIRT);
  g.add(at(rbox(0.62, 0.5, 0.36, shirt, 0.12), 0, 0.25, 0));
  const head = at(new THREE.Group(), 0, 0.72, 0); g.add(head);
  head.add(sphere(0.3, skin, 14, 10));
  for (const s of [-1, 1]) {
    head.add(at(sphere(0.045, '#222', 6, 4), s * 0.11, 0.03, 0.27));
    const ck = sphere(0.05, '#ff9fae', 6, 4); ck.scale.set(1, 0.6, 0.4); head.add(at(ck, s * 0.18, -0.06, 0.25));
  }
  head.add(at(rbox(0.12, 0.03, 0.03, '#8a3b3b', 0.01), 0, -0.09, 0.28));
  const h = sphere(0.32, hair, 12, 8); h.scale.set(1, 0.8, 1); head.add(at(h, 0, 0.1, -0.1));
  if (Math.random() < 0.4 && !old) { const bun = sphere(0.13, hair, 8, 6); head.add(at(bun, 0, 0.36, -0.12)); }
  if (old) for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 14), mat('#4a4a5a')); head.add(at(r, s * 0.11, 0.03, 0.29)); }
  // winkender Arm
  const arm = at(new THREE.Group(), 0.34, 0.42, 0.05); arm.rotation.z = -2.9; g.add(arm);
  arm.add(at(rbox(0.17, 0.46, 0.2, shirt, 0.07), 0, 0.2, 0));
  arm.add(at(sphere(0.1, skin, 8, 6), 0, 0.46, 0));
  g.userData.arm = arm; g.userData.head = head;
  if (kid) g.scale.setScalar(0.8);
  return noShadow(g);
}

// Fensterflügel (nur sichtbar, solange das Fenster offen ist)
function makeWing(side) {
  const pivot = new THREE.Group();
  const w = new THREE.Group(); w.position.x = side * 0.275; pivot.add(w);
  w.add(sbox(0.55, 1.6, 0.05, '#ffffff'));
  w.add(at(sbox(0.42, 1.45, 0.03, '#bfe4f8'), 0, 0, 0.02));
  return noShadow(pivot);
}

// Katze auf der Fensterbank, Schwanz wedelt, Kopf schaut ab und zu herum
function makeCat(r) {
  const [fur, light] = CATS[Math.floor(r() * CATS.length)];
  const g = new THREE.Group();
  const body = sphere(0.22, fur, 10, 8); body.scale.set(1, 1.15, 0.9); g.add(at(body, 0, 0.24, 0));
  const chest = sphere(0.13, light, 8, 6); chest.scale.set(1, 1.3, 0.6); g.add(at(chest, 0, 0.26, 0.15));
  const head = at(new THREE.Group(), 0, 0.55, 0.05); g.add(head);
  head.add(sphere(0.17, fur, 10, 8));
  const snout = sphere(0.08, light, 6, 4); snout.scale.set(1.2, 0.8, 0.8); head.add(at(snout, 0, -0.05, 0.13));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), mat(fur)); head.add(at(ear, s * 0.09, 0.15, 0));
    head.add(at(sphere(0.03, '#3a6a3a', 6, 4), s * 0.06, 0.03, 0.15));
  }
  for (const s of [-1, 1]) g.add(at(sphere(0.06, light, 6, 4), s * 0.08, 0.04, 0.16));
  const tail = at(new THREE.Group(), 0, 0.08, -0.15); g.add(tail);
  const tm = cyl(0.04, 0.03, 0.42, fur, 6); tm.rotation.x = Math.PI / 2; at(tm, 0, 0, -0.2); tail.add(tm);
  tail.rotation.y = 0.8;
  g.userData = { tail, head };
  return noShadow(g);
}

// buntes Windrädchen im Blumenkasten
function makePinwheel(r) {
  const g = new THREE.Group();
  g.add(at(cyl(0.015, 0.015, 0.6, '#ffffff', 4), 0, 0.3, 0));
  const rotor = at(new THREE.Group(), 0, 0.62, 0.03); g.add(rotor);
  const cols = ['#ff5d8f', '#ffd23f', '#3c8ce8', '#45b860'];
  const off = Math.floor(r() * 4);
  for (let i = 0; i < 4; i++) {
    const b = sbox(0.16, 0.08, 0.01, cols[(i + off) % 4]); b.rotation.z = i * Math.PI / 2; b.geometry.translate?.call;
    const p = at(new THREE.Group(), 0, 0, 0); p.rotation.z = i * Math.PI / 2; p.add(at(b, 0.09, 0, 0)); b.rotation.z = 0.5;
    rotor.add(p);
  }
  g.userData.rotor = rotor;
  return noShadow(g);
}

// Taube auf dem Dachsims
export function makePigeon() {
  const g = new THREE.Group();
  const body = sphere(0.14, '#9aa0ae', 8, 6); body.scale.set(0.9, 0.85, 1.3); g.add(at(body, 0, 0.14, 0));
  const neck = sphere(0.08, '#6f8f8a', 6, 4); g.add(at(neck, 0, 0.25, 0.1));
  const head = at(new THREE.Group(), 0, 0.3, 0.13); g.add(head);
  head.add(sphere(0.07, '#8a90a0', 8, 6));
  head.add(at(rbox(0.03, 0.03, 0.07, '#e8a040', 0.01), 0, -0.01, 0.08));
  for (const s of [-1, 1]) head.add(at(sphere(0.015, '#e85a2c', 4, 3), s * 0.05, 0.02, 0.04));
  const tail = sbox(0.12, 0.03, 0.14, '#6a7080'); g.add(at(tail, 0, 0.12, -0.22));
  for (const s of [-1, 1]) g.add(at(sbox(0.02, 0.08, 0.02, '#e86a6a'), s * 0.05, 0.02, 0));
  // Flügel liegen an; beim Wegfliegen schlagen sie
  const wings = [-1, 1].map(s => { const w = at(new THREE.Group(), s * 0.11, 0.2, 0); w.add(at(sbox(0.3, 0.03, 0.24, '#8a90a0'), s * 0.14, 0, -0.02)); w.rotation.z = s * -1.3; g.add(w); return w; });
  g.userData.head = head; g.userData.wings = wings;
  return noShadow(g);
}

// Antippen am Laden-Haus öffnet weiter den Laden, auch wenn man eine Katze oder Taube trifft
function tagShop(obj, shop) {
  if (!shop) return;
  obj.userData.lifeShop = shop;
  obj.traverse(o => { if (o.isMesh && !o.userData.shop) o.userData.shop = shop; });
}

export class Leben {
  constructor(scene) {
    this.scene = scene;
    this.houses = [];
    this.windows = [];
    this.timer = 3;
  }

  // nach dem Bau eines Hauses aufrufen (g ist schon in der Szene)
  addHouse(g, { W, FH, spots, balcony, balY, erker, shop }) {
    const r = houseRandom(g.position.x + 0.25);
    const house = { g, cats: [], pinwheels: [], pigeons: [], cloths: [] };
    // Fenster, die aufgehen können (nicht im Erker, nicht über dem Ladenschild, nicht am Balkon)
    for (const s of spots) if (s.ok) this.windows.push({ house, ...s, state: null });
    // eine Katze auf einer Fensterbank ohne Blumenkasten
    const free = spots.filter(s => s.ok && !s.box);
    if (free.length && r() < 0.45) {
      const s = free[Math.floor(r() * free.length)]; s.ok = false;
      this.windows = this.windows.filter(w => !(w.house === house && w.wx === s.wx && w.y === s.y));
      const c = makeCat(r); at(c, s.wx + (r() - 0.5) * 0.6, s.y - 0.94, 0.28); c.rotation.y = (r() - 0.5) * 0.8;
      c.userData.phase = r() * 10; c.userData.hop = 0; g.add(c); house.cats.push(c);
      c.userData.poke = () => { sfx.meow(); c.userData.hop = 1; };
    }
    // Windrädchen in manchen Blumenkästen
    for (const s of spots) if (s.box && r() < 0.3) {
      const p = makePinwheel(r); at(p, s.wx + (r() < 0.5 ? -0.45 : 0.45), s.y - 0.75, 0.45); g.add(p); house.pinwheels.push(p);
    }
    // Balkon: Windrädchen im Blumenkasten und Wäsche über dem Geländer
    if (balcony !== undefined && balcony !== null) {
      const p = makePinwheel(r); at(p, balcony + 0.5, balY - 0.75, 0.8); g.add(p); house.pinwheels.push(p);
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const cl = new THREE.Group(); at(cl, balcony - 0.7 + i * 0.75, balY - 0.18, 1.04); g.add(cl);
        const shirt = i === 1 && r() < 0.6;
        const col = CLOTH[Math.floor(r() * CLOTH.length)];
        if (shirt) { cl.add(at(sbox(0.5, 0.5, 0.02, col), 0, -0.27, 0)); cl.add(at(sbox(0.8, 0.16, 0.02, col), 0, -0.08, 0)); }
        else { cl.add(at(sbox(0.55, 0.7, 0.02, col), 0, -0.35, 0)); cl.add(at(sbox(0.55, 0.06, 0.025, '#ffffff'), 0, -0.6, 0)); }
        noShadow(cl); cl.userData.phase = r() * 6; house.cloths.push(cl);
      }
    }
    // Tauben auf dem Sims zwischen den Fenstern (nicht am Erker oder Balkon)
    if (r() < 0.55) {
      const places = [];
      for (const f of [1, 2]) for (const px of [-4.6, -1.65, 1.65, 4.6]) {
        if (erker !== undefined && erker !== null && Math.abs(px - erker) < 2.3) continue;
        if (f === 1 && balcony !== undefined && balcony !== null && Math.abs(px - balcony) < 1.8) continue;
        places.push([px, 3.8 + f * FH + 0.1]);
      }
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n && places.length; i++) {
        const [px, py] = places.splice(Math.floor(r() * places.length), 1)[0];
        const p = makePigeon(); at(p, px, py, 0.2);
        p.rotation.y = (r() - 0.5) * 1.6; p.userData = { ...p.userData, phase: r() * 10, base: px, turn: p.rotation.y };
        p.userData.baseY = py; p.userData.fly = 0;
        p.userData.poke = () => { if (p.userData.fly) return; sfx.coo(); setTimeout(() => sfx.flap(), 250); p.userData.fly = 0.001; };
        g.add(p); house.pigeons.push(p);
      }
    }
    this.houses.push(house);
    tagShop(g, shop);
  }

  // Fenster öffnen, jemand lehnt sich heraus, winkt und macht wieder zu
  openWindow(w, water) {
    const g = w.house.g;
    const o = new THREE.Group(); at(o, w.wx, w.y, 0); g.add(o);
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), mat('#4a3e4c')); at(dark, 0, 0, 0.2); o.add(dark);
    const dark2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), mat('#4a3e4c')); at(dark2, 0, 0, 0.215); o.add(dark2);
    const L = makeWing(1), R = makeWing(-1); at(L, -0.55, 0, 0.2); at(R, 0.55, 0, 0.2); o.add(L, R);
    const bust = makeBust(); at(bust, 0, -0.94, -0.2); o.add(bust);
    // manchmal werden statt zu winken die Blumen gegossen
    let drops = null;
    if (w.box && (water ?? Math.random() < 0.5)) {
      const can = new THREE.Group(); at(can, 0, 0.5, 0.08); bust.userData.arm.add(can);
      can.add(cyl(0.1, 0.12, 0.2, '#45b860', 8));
      const sp = cyl(0.025, 0.035, 0.28, '#45b860', 6); sp.rotation.x = -1.0; can.add(at(sp, 0, 0.04, 0.17));
      noShadow(can);
      drops = [];
      for (let i = 0; i < 5; i++) { const d = sphere(0.035, '#8fd0ff', 5, 4); d.visible = false; o.add(d); drops.push({ d, k: i / 5 }); }
    }
    bust.userData.poke = () => { const st = w.state; if (!st) return; sfx.pop(); st.dur = Math.max(st.dur, st.t + 3.5); st.hop = 1; };
    tagShop(o, g.userData.lifeShop);
    w.state = { o, L, R, bust, drops, t: 0, dur: drops ? rand(6, 7.5) : rand(4.5, 6.5) };
  }

  update(dt, time, camX, maxY = 11) {
    const near = (g, d = 22) => Math.abs(g.position.x - camX) < d;
    this.houses = this.houses.filter(h => h.g.parent);
    this.windows = this.windows.filter(w => w.house.g.parent || (w.state && (w.state = null)));
    // neues Fenster aufmachen
    this.timer -= dt;
    const busy = this.windows.filter(w => w.state).length;
    if (this.timer <= 0) {
      this.timer = rand(2.5, 5.5);
      const cand = this.windows.filter(w => !w.state && w.y < maxY && Math.abs(w.house.g.position.x + w.wx - camX) < 13);
      if (cand.length && busy < 3) this.openWindow(pick(cand));
    }
    for (const w of this.windows) {
      const s = w.state; if (!s) continue;
      s.t += dt;
      const open = clamp(Math.min(s.t / 0.6, (s.dur - s.t) / 0.6), 0, 1);
      const out = clamp(Math.min((s.t - 0.5) / 0.6, (s.dur - 0.6 - s.t) / 0.6), 0, 1);
      s.L.rotation.y = -1.35 * open; s.R.rotation.y = 1.35 * open;
      s.bust.position.z = -0.2 + (s.drops ? 0.35 : 0.55) * out;
      if (s.hop) { s.hop = Math.max(0, s.hop - dt * 2.5); s.bust.position.y = -0.94 + Math.sin(s.hop * Math.PI) * 0.15; }
      const arm = s.bust.userData.arm, head = s.bust.userData.head;
      const waving = s.t > 1.1 && s.t < s.dur - 1.6;
      if (s.drops) {
        // Gießkanne nach vorn halten, Wassertropfen fallen in den Blumenkasten
        const k = clamp(dt * 6, 0, 1);
        arm.rotation.z += ((waving ? 0 : -2.9) - arm.rotation.z) * k;
        arm.rotation.x += ((waving ? 0.95 + Math.sin(time * 2) * 0.1 : 0) - arm.rotation.x) * k;
        for (const d of s.drops) {
          d.k = (d.k + dt * 1.6) % 1;
          d.d.visible = waving && s.t > 1.8;
          at(d.d, 0.36 + Math.sin(d.k * 9) * 0.03, -0.3 - d.k * 0.4, 0.5);
        }
      } else {
        const k = clamp(dt * 10, 0, 1);
        arm.rotation.z += ((waving ? -0.4 + Math.sin(time * 11) * 0.45 : -2.9) - arm.rotation.z) * k;
        arm.rotation.x += ((waving ? 0.55 : 0) - arm.rotation.x) * k;
      }
      head.rotation.y = Math.sin(s.t * 1.3) * 0.5;
      head.rotation.z = waving ? Math.sin(time * 3) * 0.08 : 0;
      if (s.t >= s.dur) { w.house.g.remove(s.o); w.state = null; }
    }
    for (const h of this.houses) {
      if (!near(h.g)) continue;
      for (const c of h.cats) {
        const ph = time + c.userData.phase;
        c.userData.tail.rotation.y = 0.8 + Math.sin(ph * 1.7) * 0.5;
        c.userData.head.rotation.y = Math.sin(ph * 0.4) > 0.7 ? 0.7 : Math.sin(ph * 0.4) < -0.7 ? -0.6 : 0;
        if (c.userData.hop > 0) {
          c.userData.hop = Math.max(0, c.userData.hop - dt * 2);
          c.children[0].scale.y = 1.15 + Math.sin(c.userData.hop * Math.PI * 2) * 0.1;
          c.userData.head.rotation.z = Math.sin(c.userData.hop * Math.PI * 3) * 0.3;
          c.userData.tail.rotation.y = 0.8 + Math.sin(time * 12) * 0.7;
        }
      }
      for (const p of h.pinwheels) p.userData.rotor.rotation.z -= dt * (3 + Math.sin(time * 0.7) * 2);
      for (const cl of h.cloths) cl.rotation.x = -0.12 - Math.sin(time * 1.6 + cl.userData.phase) * 0.12;
      for (const p of h.pigeons) {
        const u = p.userData;
        if (u.fly) {
          // wegfliegen nach oben, nach einer Weile wieder landen
          u.fly += dt;
          const t = u.fly, up = t < 3 ? t : t < 9 ? 3 : Math.max(0, 12 - t);
          p.position.y = u.baseY + up * up * 1.2;
          p.position.z = 0.2 + up * 1.2;
          p.rotation.y = u.turn + (t < 9 ? 0.6 : -0.6);
          const flap = up > 0.05 ? Math.sin(time * 28) * 0.9 : 0;
          u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (up > 0.05 ? flap : -1.3); });
          if (t >= 12) { u.fly = 0; p.position.y = u.baseY; p.position.z = 0.2; u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * -1.3; }); }
          continue;
        }
        const ph = time * 0.8 + p.userData.phase;
        // picken, Kopf nicken und ab und zu ein Stück trippeln
        p.userData.head.position.z = 0.13 + Math.max(0, Math.sin(ph * 6)) * 0.03;
        p.userData.head.rotation.x = Math.sin(ph * 0.9) > 0.85 ? 0.9 : 0;
        p.position.x = p.userData.base + Math.sin(ph * 0.25) * 0.3;
        p.rotation.y = p.userData.turn + (Math.cos(ph * 0.25) > 0 ? 0.5 : -0.5);
      }
    }
  }
}
