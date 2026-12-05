// Katzen an der Leine: im Café "Mitnehmen" antippen, dann läuft die Katze neben der Figur mit
// (eine Katze pro Figur, bei Paaren bis zwei). Zurück im Café ist sie wieder frei.
import * as THREE from './vendor/three.module.min.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { clamp } from './toy.js';

const SEG = 10;

export class Leash {
  // cats: vorhandene Katzen (im Café). Sonst werden die Katzen aus app.leash neu erzeugt.
  constructor(scene, app, cats = null) {
    this.scene = scene;
    this.app = app;
    this.ownCats = !cats;
    const names = app.leash || [];
    this.cats = cats || names.map(n => {
      const c = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), () => []);
      const col = app.profile?.collars?.[n]; if (col) c.setCollar(col);
      const st = app.profile?.catStyle?.[n]; if (st) c.setStyle(st);
      return c;
    });
    this.lines = [];
    const members = app.party.members;
    this.cats.forEach((c, i) => {
      c.busy = true; c.leashed = true;
      if (this.ownCats) {
        const m = members[i] || members[0];
        const p = this.target(m, i);
        c.position.set(p.x, 0, p.z); c.facing = c.targetFacing = m.facing;
        scene.add(c.group);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: SEG + 1 }, () => new THREE.Vector3()));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#e85a8a' }));
      line.frustumCulled = false;
      scene.add(line);
      this.lines.push(line);
    });
    this.tmp = new THREE.Vector3(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3();
  }

  // Platz der Katze: etwas hinter und neben der Figur, bei Paaren außen
  target(m, i) {
    const wp = new THREE.Vector3(); m.group.getWorldPosition(wp);
    const f = m.facing;
    const side = i === 0 ? -1 : 1;
    const p = new THREE.Vector3(wp.x - Math.sin(f) * 0.55 + Math.cos(f) * 0.6 * side, 0, wp.z - Math.cos(f) * 0.55 - Math.sin(f) * 0.6 * side);
    this.app.current?.leashClamp?.(p, wp);   // z. B. auf der Straße: auf dem Gehweg bleiben
    return p;
  }

  update(dt, time) {
    const members = this.app.party.members;
    this.cats.forEach((c, i) => {
      const m = members[i] || members[0];
      const tg = this.target(m, i);
      const d = Math.hypot(tg.x - c.position.x, tg.z - c.position.z);
      if (c.leashPause) { /* Katze wird gerade versorgt: nicht ziehen */ }
      else if (d > 0.18) {
        c.path = [tg]; c.state = 'walk'; c.speed = clamp(d * 3, 0.8, 6);
        if (d > 6) { c.position.set(tg.x, 0, tg.z); }   // nach einem Sprung (z. B. Szenenwechsel) gleich dabei sein
      } else if (c.state === 'walk') { c.path = []; c.state = 'idle'; c.stateT = 99; c.targetFacing = m.facing; }
      if (this.ownCats) c.update(dt, time, null);
      // Leine von der Hand zum Halsband, leicht durchhängend
      m.arms[0].localToWorld(this.a.set(0, -0.6, 0));
      c.group.localToWorld(this.b.set(0, 0.5, 0.28));
      const pos = this.lines[i].geometry.attributes.position;
      const sag = Math.max(0.05, 0.6 - this.a.distanceTo(this.b) * 0.3);
      for (let k = 0; k <= SEG; k++) {
        const u = k / SEG;
        this.tmp.lerpVectors(this.a, this.b, u);
        this.tmp.y -= Math.sin(u * Math.PI) * sag;
        pos.setXYZ(k, this.tmp.x, this.tmp.y, this.tmp.z);
      }
      pos.needsUpdate = true;
    });
  }

  dispose() {
    this.lines.forEach(l => { this.scene.remove(l); l.geometry.dispose(); });
    this.cats.forEach(c => {
      c.leashed = false;
      if (this.ownCats) this.scene.remove(c.group);
      else { c.busy = false; c.state = 'idle'; c.path = []; c.stateT = 1; }
    });
    this.lines = []; this.cats = [];
  }
}
