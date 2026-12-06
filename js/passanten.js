// Paket 6 der Überarbeitung (Stil Bilderbuch): mehr Leute auf der Straße.
// Zufällige Spaziergänger auf beiden Gehwegen, manche mit Hund, Kinderwagen oder
// Einkaufstasche. Sie bleiben vor Schaufenstern stehen, kommen aus Ladentüren und
// winken der Spielfigur zu. Antippen: die Person winkt und hüpft.
// Höchstens vier gleichzeitig und nur in der Nähe der Kamera (iPhone bleibt flüssig).
// Sie laufen nie über die Fahrbahn.
import * as THREE from './vendor/three.module.min.js';
import { rbox, sphere, cyl, at, mat, rand, pick } from './toy.js';
import { sbox } from './fassade.js';
import { Person } from './people.js';
import { familyPeople, makePerson, randomColors } from './familie.js';
import { sfx } from './audio.js';

const NEAR_LANE = 5.9, FAR_LANE = -4.4, MAX = 4;
const DOGS = [['#c9a070', '#fff3e0'], ['#3a3a3a', '#ffffff'], ['#f6f0e6', '#e8d8c0'], ['#8a5a3a', '#d9b48a']];

function noShadow(o) { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; }

// kleiner Hund an der Leine (einfach gebaut)
function makeDog() {
  const [fur, light] = pick(DOGS);
  const g = new THREE.Group();
  const body = rbox(0.32, 0.3, 0.6, fur, 0.12); g.add(at(body, 0, 0.42, 0));
  const head = at(new THREE.Group(), 0, 0.68, 0.36); g.add(head);
  head.add(rbox(0.3, 0.28, 0.3, fur, 0.1));
  head.add(at(rbox(0.18, 0.14, 0.16, light, 0.05), 0, -0.05, 0.18));
  head.add(at(sphere(0.04, '#222', 6, 4), 0, 0.0, 0.27));
  for (const s of [-1, 1]) {
    const ear = sbox(0.08, 0.2, 0.1, fur); ear.rotation.z = s * 0.3; head.add(at(ear, s * 0.16, 0.02, 0));
    head.add(at(sphere(0.03, '#222', 4, 3), s * 0.07, 0.07, 0.15));
  }
  const legs = [];
  for (const [x, z] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) {
    const p = at(new THREE.Group(), x, 0.3, z); p.add(at(sbox(0.09, 0.3, 0.09, fur), 0, -0.15, 0)); g.add(p); legs.push(p);
  }
  const tail = at(new THREE.Group(), 0, 0.52, -0.3); tail.add(at(sbox(0.06, 0.06, 0.25, fur), 0, 0.06, -0.1)); tail.rotation.x = -0.6; g.add(tail);
  g.userData = { legs, tail, head };
  return noShadow(g);
}

// Kinderwagen
function makePram() {
  const g = new THREE.Group();
  const col = pick(['#3c8ce8', '#e85a8a', '#45b860', '#9a7ec8', '#3a3f4a']);
  g.add(at(rbox(0.5, 0.4, 0.75, col, 0.15), 0, 0.65, 0));
  const hood = sphere(0.3, col, 10, 6); hood.scale.set(0.85, 0.9, 0.8); g.add(at(hood, 0, 0.85, -0.22));
  g.add(at(sbox(0.42, 0.04, 0.04, '#3a3a3a'), 0, 1.05, -0.62));
  g.add(at(sbox(0.03, 0.5, 0.03, '#3a3a3a'), -0.2, 0.85, -0.5));
  g.add(at(sbox(0.03, 0.5, 0.03, '#3a3a3a'), 0.2, 0.85, -0.5));
  for (const [x, z] of [[-0.24, 0.25], [0.24, 0.25], [-0.24, -0.25], [0.24, -0.25]]) {
    const w = cyl(0.13, 0.13, 0.05, '#2b2b33', 10); w.rotation.z = Math.PI / 2; g.add(at(w, x, 0.13, z));
  }
  return noShadow(g);
}

function makeBag() {
  const g = new THREE.Group();
  const col = pick(['#e8d8b0', '#45b860', '#ffd23f', '#ff8fb8']);
  g.add(at(sbox(0.3, 0.32, 0.16, col), 0, -0.2, 0));
  if (Math.random() < 0.6) g.add(at(sphere(0.07, pick(['#e8463c', '#ff9a2e', '#5aa845']), 6, 4), 0.05, 0.0, 0));
  g.add(at(sbox(0.03, 0.04, 0.12, '#7a5636'), 0, -0.02, 0));
  return noShadow(g);
}

export class Passanten {
  constructor(street) {
    this.street = street; this.scene = street.scene;
    this.list = []; this.timer = 1.5;
  }

  newPerson() {
    const fam = familyPeople(this.street.app);
    if (fam.length && Math.random() < 0.2) return makePerson(pick(fam));
    const look = pick(['woman', 'man', 'grandma', 'grandpa', 'woman', 'man', 'girl', 'boy', 'girl2', 'boy2']);
    return new Person({ look, age: ['girl', 'boy', 'girl2', 'boy2'].includes(look) ? 'child' : 'adult', colors: randomColors() });
  }

  spawn(camX) {
    const p = this.newPerson();
    const adult = p.age === 'adult';
    const far = Math.random() < 0.5;
    const lane = far ? FAR_LANE : NEAR_LANE;
    const dir = Math.random() < 0.5 ? 1 : -1;
    let x0 = camX - dir * rand(14, 18), z0 = lane;
    // ab und zu kommt jemand aus einer Ladentür auf der hinteren Seite
    const shops = this.street.allShops().filter(s => s.door && Math.abs(s.door.x - camX) < 12);
    let fromDoor = null;
    if (far && shops.length && Math.random() < 0.35) { fromDoor = pick(shops); x0 = fromDoor.door.x; z0 = fromDoor.door.z - 0.3; }
    p.group.position.set(x0, 0, z0);
    p.speed = adult ? rand(1.6, 2.3) : rand(2.0, 2.6);
    p.facing = p.targetFacing = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const w = { p, dir, lane, extras: [], stopped: 0, greeted: false, looked: false, endX: camX + dir * rand(22, 26) };
    // Begleitung: Hund an der Leine, Kinderwagen oder Einkaufstasche
    const roll = Math.random();
    if (adult && roll < 0.25) {
      const d = makeDog(); this.scene.add(d); d.position.set(x0 + dir * 1.2, 0, z0 + (far ? 0.45 : -0.45));
      const leash = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#e8463c' }));
      leash.frustumCulled = false; this.scene.add(leash);
      w.dog = d; w.leash = leash; w.extras.push(d, leash);
    } else if (adult && roll < 0.4) {
      const pr = makePram(); p.group.add(at(pr, 0, 0, 0.85)); p.setPose('hold');
    } else if (roll < 0.65) {
      const bag = makeBag(); p.arms[0].add(at(bag, 0, -0.65, 0));
    }
    p.group.userData.poke = () => { sfx.pop(); p.wave(2); p.jump(); };
    this.scene.add(p.group);
    if (fromDoor) {
      fromDoor.doorOpen = true; sfx.bell();
      setTimeout(() => { fromDoor.doorOpen = false; }, 1400);
      p.walkTo([new THREE.Vector3(x0, 0, lane)], () => this.walkOn(w));
    } else this.walkOn(w);
    this.list.push(w);
  }

  // weiterlaufen bis ans Ziel, unterwegs vielleicht vor einem Schaufenster stehen bleiben
  walkOn(w) {
    const { p } = w;
    const cur = p.position.x;
    if (w.lane === FAR_LANE && !w.looked && Math.random() < 0.4) {
      const shop = this.street.allShops().find(s => s.door && (s.door.x - 4.5 - cur) * w.dir > 1.5 && (s.door.x - 4.5 - cur) * w.dir < 14);
      if (shop) {
        w.looked = true;
        const sx = shop.door.x - 4.5;   // Mitte des Schaufensters
        p.walkTo([new THREE.Vector3(sx, 0, w.lane)], () => {
          p.faceTowards(sx, -10); w.stopped = rand(2, 3.5);
        });
        return;
      }
    }
    p.walkTo([new THREE.Vector3(w.endX, 0, w.lane)], () => { w.done = true; });
  }

  update(dt, time, camX) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = rand(2.5, 6);
      if (this.list.length < MAX) this.spawn(camX);
    }
    const L = this.street.party.leader;
    for (const w of this.list) {
      const { p } = w;
      if (w.stopped > 0) {
        w.stopped -= dt;
        if (w.stopped <= 0) { p.targetFacing = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2; this.walkOn(w); }
      }
      p.update(dt, time);
      // der Spielfigur zuwinken, wenn man sich begegnet
      if (!w.greeted && Math.abs(p.position.x - L.position.x) < 2.5 && Math.abs(p.position.z - L.position.z) < 4) {
        w.greeted = true;
        if (Math.random() < 0.5) p.wave(1.6);
      }
      // der Spielfigur auf dem Gehweg ausweichen
      const dz = p.position.z - L.position.z, dx = p.position.x - L.position.x;
      const side = w.lane > 0 ? 1 : -1;
      const want = Math.abs(dx) < 1.4 && Math.abs(dz) < 1.2 ? w.lane + side * 1.1 : w.lane;
      if (!p.moving || Math.abs(p.position.z - w.lane) < 1.2) p.position.z += (want - p.position.z) * Math.min(1, dt * 4);
      if (w.dog) {
        const d = w.dog, u = d.userData;
        const tx = p.position.x + w.dir * 1.2, tz = p.position.z + (w.lane > 0 ? -0.45 : 0.45);
        const mx = tx - d.position.x, mz = tz - d.position.z, dist = Math.hypot(mx, mz);
        const moving = dist > 0.15;
        if (moving) { d.position.x += mx * Math.min(1, dt * 3); d.position.z += mz * Math.min(1, dt * 3); d.rotation.y = Math.atan2(mx, mz); }
        u.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(time * 14 + (i % 2) * Math.PI) * 0.6 : 0; });
        u.tail.rotation.y = Math.sin(time * 10) * 0.6;
        u.head.rotation.y = moving ? 0 : Math.sin(time * 1.5) * 0.5;
        const a = w.leash.geometry.attributes.position;
        const hand = p.arms[1].children[1].getWorldPosition(new THREE.Vector3());
        a.setXYZ(0, hand.x, hand.y, hand.z); a.setXYZ(1, d.position.x, 0.62, d.position.z + 0.05); a.needsUpdate = true;
      }
    }
    // wer angekommen ist (oder weit weg), verschwindet
    this.list = this.list.filter(w => {
      if (w.done || Math.abs(w.p.position.x - camX) > 34) {
        this.scene.remove(w.p.group); w.extras.forEach(e => this.scene.remove(e));
        return false;
      }
      return true;
    });
  }

  clear() {
    for (const w of this.list) { this.scene.remove(w.p.group); w.extras.forEach(e => this.scene.remove(e)); }
    this.list = [];
  }
}
