// Paket 5 der Überarbeitung (Stil Bilderbuch): Dinge zum Antippen auf der Straße.
// Büsche in Kübeln am vorderen Gehweg: antippen, der Busch raschelt und ein Vogel
// fliegt heraus. Um manche Büsche flattern Schmetterlinge, die beim Antippen kurz
// davonfliegen. (Katzen, Tauben und Leute am Fenster reagieren in js/leben.js.)
import * as THREE from './vendor/three.module.min.js';
import { sphere, cyl, at, mat, rand, pick, clamp } from './toy.js';
import { sbox, stbox } from './fassade.js';
import { sfx } from './audio.js';
import { makePigeon } from './leben.js';

const BIRDS = [['#3c8ce8', '#ffd23f'], ['#e8463c', '#ffffff'], ['#ffd23f', '#ff8f3c'], ['#7a5636', '#e8a070'], ['#45b860', '#ffd23f']];
const WINGS = ['#ff8fb8', '#ffd23f', '#8fd0ff', '#c86dd7', '#ff8f3c', '#ffffff'];

// Aufruf-Hilfe für street.onTap: sucht am getroffenen Teil (oder darüber) eine Antipp-Aktion
export function findPoke(obj) {
  for (let o = obj; o; o = o.parent) if (o.userData?.poke) return o.userData.poke;
  return null;
}

function makeBird() {
  const [body, belly] = pick(BIRDS);
  const g = new THREE.Group();
  const b = sphere(0.16, body, 8, 6); b.scale.set(0.9, 0.85, 1.25); g.add(b);
  const bl = sphere(0.1, belly, 6, 4); bl.scale.set(1, 0.9, 1); g.add(at(bl, 0, -0.04, 0.08));
  g.add(at(sphere(0.1, body, 8, 6), 0, 0.12, 0.13));
  g.add(at(sbox(0.04, 0.04, 0.08, '#ff9a2e'), 0, 0.1, 0.25));
  for (const s of [-1, 1]) g.add(at(sphere(0.02, '#222', 4, 3), s * 0.06, 0.15, 0.2));
  g.add(at(sbox(0.12, 0.03, 0.16, body), 0, 0.02, -0.22));
  const wings = [-1, 1].map(s => { const w = at(new THREE.Group(), s * 0.12, 0.05, 0); w.add(at(sbox(0.28, 0.03, 0.2, body), s * 0.14, 0, 0)); g.add(w); return w; });
  g.userData.wings = wings;
  g.traverse(m => { if (m.isMesh) m.castShadow = false; });
  return g;
}

function makeButterfly() {
  const c = pick(WINGS);
  const g = new THREE.Group();
  g.add(sbox(0.03, 0.03, 0.16, '#3a3a3a'));
  const wings = [-1, 1].map(s => {
    const w = new THREE.Group();
    const a = sbox(0.18, 0.01, 0.15, c); at(a, s * 0.1, 0, 0.03); w.add(a);
    const b = sbox(0.12, 0.01, 0.1, c); at(b, s * 0.07, 0, -0.08); w.add(b);
    g.add(w); return w;
  });
  g.userData.wings = wings;
  g.traverse(m => { if (m.isMesh) m.castShadow = false; });
  return g;
}

export class Antippen {
  constructor(scene) {
    this.scene = scene;
    this.bushes = []; this.birds = []; this.flies = [];
  }

  // Busch im Kübel; xs = Stellen am vorderen Gehweg
  addBushes(xs, z) { for (const x of xs) this.addBush(x, z); }

  // pot: Kübel (Straße, Markt) oder Busch direkt auf der Wiese (Park, Bauernhof)
  addBush(x, z, { scale = 0.72, pot = true } = {}) {
    {
      const g = new THREE.Group(); at(g, x, 0, z); g.scale.setScalar(scale); this.scene.add(g);
      const base = pot ? 0.8 : -0.1;
      if (pot) {
        g.add(at(stbox(1.1, 0.7, 1.1, 'wood', '#a0603a', 1), 0, 0.42, 0));
        g.add(at(sbox(1.2, 0.1, 1.2, '#7a4a2c'), 0, 0.8, 0));
      }
      const top = new THREE.Group(); at(top, 0, base, 0); g.add(top);
      for (const [dx, dy, dz, r] of [[0, 0.55, 0, 0.62], [-0.35, 0.35, 0.15, 0.42], [0.38, 0.38, -0.1, 0.45], [0.05, 0.95, 0.05, 0.4], [0.1, 0.4, 0.4, 0.38]]) {
        top.add(at(sphere(r, dx < 0 ? '#4f9d3a' : '#5aa845', 10, 8), dx, dy, dz));
      }
      // ein paar Blüten oder Beeren
      const bloom = pick(['#ff5d8f', '#ffffff', '#ffd23f', '#e8463c']);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; top.add(at(sphere(0.07, bloom, 5, 4), Math.cos(a) * 0.55, 0.45 + (i % 3) * 0.2, Math.sin(a) * 0.45 + 0.1)); }
      const bush = { g, top, x, z, scale, shake: 0, birdReady: true };
      g.userData.poke = () => this.pokeBush(bush);
      this.bushes.push(bush);
      // Schmetterlinge an ungefähr jedem zweiten Busch
      if (Math.random() < 0.5) this.addButterfly(bush);
      return bush;
    }
  }

  // Tauben, die auf dem Boden picken; antippen = gurren und wegfliegen, später wieder landen
  addPigeons(spots) {
    this.pigeons ||= [];
    for (const [x, z] of spots) {
      const p = makePigeon(); at(p, x, 0, z); p.rotation.y = rand(0, 6); this.scene.add(p);
      const u = p.userData; Object.assign(u, { base: x, z0: z, fly: 0, phase: rand(0, 10), turn: p.rotation.y });
      u.poke = () => { if (u.fly) return; sfx.coo(); setTimeout(() => sfx.flap(), 250); u.fly = 0.001; };
      this.pigeons.push(p);
    }
  }

  addButterfly(bush) {
    const f = makeButterfly(); this.scene.add(f);
    const fly = { f, bush, ph: rand(0, 10), flee: 0 };
    f.userData.poke = () => this.pokeBush(bush);
    this.flies.push(fly);
  }

  pokeBush(bush) {
    sfx.rustle();
    bush.shake = 1;
    for (const fl of this.flies) if (fl.bush === bush && fl.flee <= 0) fl.flee = 4;
    if (!bush.birdReady) return;
    bush.birdReady = false;
    setTimeout(() => { bush.birdReady = true; }, 6000);
    setTimeout(() => {
      sfx.chirp();
      const b = makeBird(); this.scene.add(b);
      const dir = Math.random() < 0.5 ? -1 : 1;
      at(b, bush.x, 1.2 * bush.scale / 0.72, bush.z);
      b.rotation.y = dir * Math.PI / 2;
      this.birds.push({ b, t: 0, x0: bush.x, z0: bush.z, dir });
    }, 250);
  }

  update(dt, time, camX) {
    for (const bush of this.bushes) {
      if (bush.shake > 0) {
        bush.shake = Math.max(0, bush.shake - dt * 1.8);
        bush.top.rotation.z = Math.sin(bush.shake * 30) * 0.12 * bush.shake;
        bush.top.rotation.x = Math.cos(bush.shake * 26) * 0.08 * bush.shake;
      }
    }
    for (const p of this.pigeons || []) {
      const u = p.userData;
      if (u.fly) {
        u.fly += dt;
        const t = u.fly, up = t < 3 ? t : t < 9 ? 3 : Math.max(0, 12 - t);
        p.position.y = up * up * 1.2; p.position.z = u.z0 - up * 1.5;
        const flap = up > 0.05 ? Math.sin(time * 28) * 0.9 : -1.3;
        u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * flap; });
        if (t >= 12) { u.fly = 0; p.position.y = 0; p.position.z = u.z0; u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * -1.3; }); }
        continue;
      }
      const ph = time * 0.8 + u.phase;
      u.head.rotation.x = Math.max(0, Math.sin(ph * 3)) > 0.6 ? 1.0 : 0;   // picken
      p.position.x = u.base + Math.sin(ph * 0.2) * 0.6;
      p.rotation.y = u.turn + (Math.cos(ph * 0.2) > 0 ? 0.6 : -0.6) + Math.PI / 2;
    }
    // Vögel fliegen in einem Bogen davon
    this.birds = this.birds.filter(o => {
      o.t += dt;
      const t = o.t;
      at(o.b, o.x0 + o.dir * t * 4.5, 1.2 + t * 2.2 + Math.sin(t * 5) * 0.2, o.z0 - t * 1.5);
      o.b.userData.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(time * 30) * 0.9; });
      if (t > 4) { this.scene.remove(o.b); return false; }
      return true;
    });
    // Schmetterlinge gaukeln um ihren Busch, nach dem Antippen kurz weit weg
    for (const fl of this.flies) {
      const { f, bush } = fl;
      if (Math.abs(bush.x - camX) > 25) { f.visible = false; continue; }
      f.visible = true;
      fl.ph += dt;
      const far = fl.flee > 0 ? clamp(Math.min(fl.flee, 4 - fl.flee) / 1.2, 0, 1) : 0;
      if (fl.flee > 0) fl.flee -= dt;
      const p = fl.ph;
      const r = 0.9 + far * 3;
      at(f, bush.x + Math.cos(p * 0.9) * r + Math.sin(p * 2.3) * 0.2, 1.6 + Math.sin(p * 1.7) * 0.3 + far * 2.5, bush.z + Math.sin(p * 0.9) * r * 0.6);
      f.rotation.y = -p * 0.9;
      const flap = Math.sin(time * 18 + fl.ph) * 0.9;
      f.userData.wings[0].rotation.z = flap; f.userData.wings[1].rotation.z = -flap;
    }
  }
}
