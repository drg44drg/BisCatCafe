// Der Lebensmittelladen als begehbarer Raum: mit dem Einkaufswagen zu den
// drei Regalen laufen, die Sachen vom Zettel holen, an der Kasse mit den
// eigenen Münzen bezahlen. Ohne Zeitdruck: Falsches wird nur freundlich
// erklärt, und wenn das Geld nicht reicht, schenkt die Kassiererin den Rest.
import { planDone } from './tagesplan.js';
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, mat, at, iconSprite, rand, clamp } from './toy.js';
import { Person } from './people.js';
import { staffPerson } from './familie.js';
import { Grid } from './pathfind.js';
import { GROCERY, GROCERY_CATS } from './data.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl } from './i18n.js';
import { iconHTML } from './toy.js';
import { listNote, listSentence, openCheckout } from './shops.js';

export const ROOM = { x0: -9, x1: 9, z0: -6, z1: 6 };
export const DOOR_SPOT = new THREE.Vector3(-7.8, 0, 3.8);
const CART_SPOT = new THREE.Vector3(-7.4, 0, 1.2);
const PAY_SPOT = new THREE.Vector3(3.6, 0, 3.6);

// Die drei Regale: wo sie stehen und wo man davor stehen bleibt
const SHELVES = {
  fresh: { x: -4.6, z: -5.0, w: 5.2, front: -2.6, icon: '🥕', color: '#7cc576' },
  cool: { x: 3.6, z: -5.0, w: 4.6, front: -2.6, icon: '🥛', color: '#8cc8f0' },
  bake: { x: -0.6, z: 0.4, w: 4.2, front: 2.75, icon: '🍞', color: '#e8b872' },
};

// Gemeinsamer Laden-Raum: Wände, Tür, Kamera, Laufen. Die Läden bauen ihre Einrichtung selbst.
export class ShopRoom {
  constructor(app, opt) {
    this.app = app;
    this.opt = opt;               // { tiles: [hell, dunkel], accent, street: Laden-Id an der Straße }
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f4efe4');
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    // Raumgröße und Tür: Standard wie im Laden, größere Räume (Wohnung) geben eigene Werte mit
    this.room = opt.room || ROOM;
    this.doorZ = opt.doorZ ?? 3.8;
    this.doorSpot = new THREE.Vector3(this.room.x0 + 1.2, 0, this.doorZ);
    this.grid = new Grid(this.room.x0, this.room.z0, this.room.x1, this.room.z1, 0.5);
    this.labels = [];
    this.lights();
    this.buildRoom();
    this.build();
    this.collectWalls();
    this.yaw = 0; this.yawTarget = 0;
  }
  build() {}

  lights() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#e8dcc0', 1.8));
    const sun = new THREE.DirectionalLight('#fff7e8', 1.9);
    sun.position.set(5, 16, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 50 });
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
  }


  buildRoom() {
    // Raum mit Tür links vorne, Fenstern rechts und einer Pflanze
    const s = this.scene, R = this.room, W = R.x1 - R.x0, D = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, dz = this.doorZ;
    // Fliesenboden
    for (let i = 0; i < Math.round(W); i++) for (let j = 0; j < Math.round(D); j++) {
      const tile = rbox(1, 0.2, 1, (i + j) % 2 ? this.opt.tiles[0] : this.opt.tiles[1], 0.02);
      at(tile, R.x0 + 0.5 + i, -0.1, R.z0 + 0.5 + j); tile.userData.floor = true; s.add(tile);
    }
    // Wände: oben hell, unten grün wie die Markise
    const back = rbox(W + 0.4, 5.5, 0.4, '#fbf7ee', 0.05); at(back, cx, 2.75, R.z0 - 0.2); s.add(back);
    const band = rbox(W + 0.4, 1.0, 0.45, this.opt.accent, 0.05); at(band, cx, 0.5, R.z0 - 0.2); s.add(band);
    for (const x of [R.x0 - 0.2, R.x1 + 0.2]) {
      const w = rbox(0.4, 5.5, D + 0.4, '#fbf7ee', 0.1); at(w, x, 2.75, cz); s.add(w);
      const b = rbox(0.45, 1.0, D + 0.4, this.opt.accent, 0.05); at(b, x, 0.5, cz); s.add(b);
    }
    // Tür links (im Laden vorne, in der Wohnung am Flur)
    const df = rbox(0.3, 3.2, 2.0, '#ffffff', 0.12); at(df, R.x0 + 0.05, 1.6, dz); s.add(df);
    // Tür am Scharnier: geht beim Rein- und Rausgehen auf
    const doorway = rbox(0.12, 2.9, 1.6, '#4a3a34', 0.03); at(doorway, R.x0 + 0.05, 1.45, dz); s.add(doorway);
    this.doorPivot = at(new THREE.Group(), R.x0 + 0.15, 0, dz + 0.8); s.add(this.doorPivot);
    const door = rbox(0.3, 2.9, 1.6, this.opt.accent, 0.1); at(door, 0, 1.45, -0.8); this.doorPivot.add(door);
    const knob = sphere(0.1, '#ffd23f'); at(knob, 0.2, 1.4, -1.3); this.doorPivot.add(knob);
    knob.userData.exit = true;
    const mat2 = rbox(1.6, 0.06, 2.0, '#a9c4a0', 0.03); at(mat2, R.x0 + 1, 0.03, dz); s.add(mat2);
    [door, df, mat2].forEach(m => { m.userData.exit = true; });
    // Fenster rechts
    for (const z of [-3, 1]) {
      const fr = rbox(0.3, 2.2, 2.4, '#ffffff', 0.12); at(fr, R.x1 - 0.05, 2.9, cz + z * D / 12); s.add(fr);
      const gl = rbox(0.3, 1.8, 2.0, '#9fdcff', 0.08); at(gl, R.x1 - 0.1, 2.9, cz + z * D / 12); s.add(gl);
    }
    // Pflanze in der Ecke
    const px = R.x1 - 0.8, pz = R.z0 + 0.8;
    const pot = cyl(0.4, 0.3, 0.7, '#e8743c'); at(pot, px, 0.35, pz); s.add(pot);
    for (let i = 0; i < 5; i++) { const l = sphere(0.42, '#45b860', 12, 8); at(l, px + rand(-0.3, 0.3), 1.0 + i * 0.25, pz + rand(-0.3, 0.3)); s.add(l); }
    this.grid.blockCircle(px, pz, 0.6);
  }


  // gemeinsamer Anfang beim Betreten: Figur an die Tür, Tür geht hinter ihr zu, Schilder, Drehknöpfe
  enterRoom() {
    const app = this.app;
    this.party = app.party;
    this.scene.add(this.party.group);
    this.party.placeAt(this.doorSpot.x + 0.6, this.doorSpot.z, Math.PI / 2);
    this.doorOpen = true; this.doorPivot.rotation.y = -1.3; setTimeout(() => { this.doorOpen = false; }, 900);
    this.party.members.forEach(m => m.setPose('stand'));
    this.party.leader.setBasket(!!app.profile.basket);
    const d = new THREE.Object3D(); d.position.set(this.room.x0 + 0.3, 3.6, this.doorZ); this.scene.add(d);
    this.labels.push(app.labels.add(app.ui.signLabel('🚪', 'cafe.exit', () => this.goExit()), d));
    this.hintEl = document.createElement('div'); this.hintEl.className = 'hint-arrow'; this.hintEl.innerHTML = '<span class="hint-inner">👇</span>';
    this.hintAnchor = new THREE.Object3D(); this.scene.add(this.hintAnchor);
    this.labels.push(app.labels.add(this.hintEl, this.hintAnchor, 0));
    this.rotEl = document.createElement('div'); this.rotEl.className = 'rot-btns';
    for (const [dir, ic] of [[1, '↺'], [-1, '↻']]) {
      const b = document.createElement('button'); b.className = 'round-btn rot'; b.textContent = ic;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.turn(dir); });
      this.rotEl.appendChild(b);
    }
    document.body.appendChild(this.rotEl);
  }

  // wechselnde Bedienung: bei jedem Besuch steht jemand anderes hinter der Theke
  refreshStaff(key, tag) {
    const old = this[key];
    const np = staffPerson(this.app);
    np.position.copy(old.position);
    np.facing = np.targetFacing = old.facing;
    if (tag) np.group.traverse(o => { if (o.isMesh) o.userData[tag] = true; });
    this.scene.remove(old.group); this.scene.add(np.group);
    this[key] = np;
  }

  exitRoom() {
    this.rotEl?.remove();
    this.party.leader.setPose('stand');
    this.labels.forEach(l => l.remove()); this.labels = [];
    this.scene.remove(this.party.group);
    this.app.ui.closeAll();
  }

  updateRoom(dt, time, target, near = 0.9) {
    this.party.update(dt, time);
    this.pokes?.update(dt, time, this.party.leader.position.x);   // Vögel, Schmetterlinge, Tauben (js/antippen.js)
    this.doorPivot.rotation.y += ((this.doorOpen ? -1.3 : 0) - this.doorPivot.rotation.y) * clamp(dt * 6, 0, 1);
    const L = this.party.leader;
    let show = !!target && !L.moving && !this.app.ui.isOpen();
    if (show && Math.hypot(L.position.x - target[0], L.position.z - target[2]) < near) show = false;
    if (show) this.hintAnchor.position.set(...target);
    this.hintEl.style.display = show ? '' : 'none';
    this.updateCamera(dt);
  }

  floorTap(hit) {
    if (!hit.point) return;
    const R = this.room;
    const x = clamp(hit.point.x, R.x0 + 0.6, R.x1 - 0.6), z = clamp(hit.point.z, R.z0 + 0.6, R.z1 - 0.4);
    this.walk(x, z);
    this.app.ui.tapMarker(hit.point);
  }

  walk(x, z, cb) {
    const L = this.party.leader;
    L.walkTo(this.grid.find(L.position, new THREE.Vector3(x, 0, z)), cb);
  }


  goExit() {
    sfx.tap();
    this.walk(this.doorSpot.x, this.doorSpot.z, () => { this.doorOpen = true; sfx.bell(); setTimeout(() => this.app.go('street', this.opt.street), 450); });
  }

  rotate(dx) { this.yawTarget = clamp(this.yawTarget - dx * 0.006, -1.2, 1.2); }
  turn(dir) { this.yawTarget = clamp(this.yawTarget + dir * 0.6, -1.2, 1.2); sfx.tap(); }

  updateCamera(dt) {
    const aspect = this.camera.aspect;
    const portrait = aspect < 0.85;
    if (portrait !== this.wasPortrait) { this.wasPortrait = portrait; this.yawTarget = portrait ? 1.2 : 0; this.yaw = this.yawTarget; }
    this.yaw += (this.yawTarget - this.yaw) * clamp(dt * 6, 0, 1);
    const ya = this.yaw;
    const span = Math.abs(Math.cos(ya)) * 18 + Math.abs(Math.sin(ya)) * 12;
    const baseK = aspect < 0.8 ? 2.2 : aspect < 1.2 ? 1.6 : aspect < 1.5 ? 1.25 : aspect > 1.9 ? 1.0 : 1.08;
    const k = Math.max(baseK * span / 18, portrait ? 1.7 : 0.95);
    const v = this.opt.view || { h: 1, look: 0.6 };   // hohe Räume (Hallen): flacher schauen, damit oben nichts fehlt
    // große Räume (Wohnung): Kamera folgt der Figur, Zoom wie im Laden
    const R = this.room, mx = Math.max(0, (R.x1 - R.x0) / 2 - 8), mz = Math.max(0, (R.z1 - R.z0) / 2 - 5);
    const tgt = this.camTarget || (this.camTarget = new THREE.Vector3((R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2));
    if ((mx || mz) && this.party?.leader) {
      const p = this.party.leader.position, f = clamp(dt * 3, 0, 1);
      tgt.x += (clamp(p.x, -mx, mx) - tgt.x) * f; tgt.z += (clamp(p.z, -mz, mz) - tgt.z) * f;
    }
    this.camera.position.set(tgt.x + Math.sin(ya) * 12.5 * k, 13.5 * k * v.h + v.look - 0.6, tgt.z + 0.2 + Math.cos(ya) * 12.5 * k);
    this.camera.lookAt(tgt.x, v.look, tgt.z);
    const cx = this.camera.position.x;
    const showL = cx > R.x0 + 2.5, showR = cx < R.x1 - 2.5;
    if (showL !== this.showL) { this.showL = showL; this.wallL.forEach(o => { o.visible = showL; }); }
    if (showR !== this.showR) { this.showR = showR; this.wallR.forEach(o => { o.visible = showR; }); }
  }

  collectWalls() {
    this.wallL = []; this.wallR = [];
    for (const o of this.scene.children) {
      if (!o.isMesh && o !== this.doorPivot) continue;
      if (o.position.x <= this.room.x0 + 0.4) this.wallL.push(o);
      else if (o.position.x >= this.room.x1 - 0.3) this.wallR.push(o);
    }
  }
}

export class Markt extends ShopRoom {
  constructor(app) {
    super(app, { tiles: ['#f6f1e6', '#e3ecd9'], accent: '#45b860', street: 'grocery' });
  }
  build() {
    this.flying = [];
    this.itemSprites = {};   // id -> Sprite im Regal
    this.buildShelves();
    this.buildCheckout();
    this.buildCart();
  }

  buildShelves() {
    const s = this.scene;
    for (const [cat, sh] of Object.entries(SHELVES)) {
      const g = new THREE.Group(); at(g, sh.x, 0, sh.z); s.add(g);
      const items = GROCERY.filter(it => it.cat === cat);
      if (cat === 'cool') {
        // Kühlregal: weißer Schrank mit blauer Rückwand und Glasfront oben
        const body = rbox(sh.w, 2.6, 1.2, '#ffffff', 0.1); at(body, 0, 1.3, 0); g.add(body);
        const inner = rbox(sh.w - 0.3, 2.1, 0.2, sh.color, 0.04); at(inner, 0, 1.45, 0.45); g.add(inner);
        for (const y of [0.75, 1.55]) { const b = rbox(sh.w - 0.3, 0.08, 0.6, '#e8f4fb', 0.02); at(b, 0, y, 0.6); g.add(b); }
        const top = rbox(sh.w + 0.1, 0.3, 1.3, '#3c8ce8', 0.08); at(top, 0, 2.75, 0); g.add(top);
      } else if (cat === 'fresh') {
        // Obst und Gemüse in schrägen Holzkisten
        const base = rbox(sh.w, 0.8, 1.4, '#c98b4a', 0.08); at(base, 0, 0.4, 0); g.add(base);
        const back = rbox(sh.w, 2.2, 0.3, '#b8793c', 0.06); at(back, 0, 1.5, -0.55); g.add(back);
        for (const y of [1.05, 1.75]) { const b = rbox(sh.w - 0.2, 0.1, 0.7, '#e4c494', 0.03); b.rotation.x = 0.25; at(b, 0, y, -0.1); g.add(b); }
        const top = rbox(sh.w + 0.1, 0.3, 0.6, '#45b860', 0.08); at(top, 0, 2.65, -0.45); g.add(top);
      } else {
        // Brot und Süßes: niedriger Tisch in der Mitte mit Körben
        const table = rbox(sh.w, 0.9, 1.4, '#e4c494', 0.1); at(table, 0, 0.45, 0); g.add(table);
        const cloth = rbox(sh.w + 0.1, 0.06, 1.5, '#fff3d6', 0.02); at(cloth, 0, 0.93, 0); g.add(cloth);
      }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.shelf = cat; } });
      this.grid.blockRect(sh.x - sh.w / 2, sh.z - 0.7, sh.x + sh.w / 2, sh.z + 0.7, 0.35);
      // Waren auf dem Regal
      const perRow = cat === 'bake' ? items.length : Math.ceil(items.length / 2);
      items.forEach((it, i) => {
        const row = cat === 'bake' ? 0 : Math.floor(i / perRow);
        const col = i % perRow;
        const n = cat === 'bake' ? items.length : perRow;
        const x = (col - (n - 1) / 2) * (sh.w / n);
        const y = cat === 'bake' ? 1.35 : cat === 'cool' ? (row ? 1.95 : 1.15) : (row ? 2.2 : 1.45);
        const z = cat === 'bake' ? 0 : cat === 'cool' ? 0.65 : -0.05;
        if (cat === 'bake') { const basket = cyl(0.42, 0.32, 0.3, '#c98b4a', 14); at(basket, x, 1.08, 0); basket.userData.item = it.id; basket.userData.shelf = cat; g.add(basket); }
        // drei Stück nebeneinander, damit es nach einem vollen Regal aussieht
        for (let k = 0; k < 3; k++) {
          const sp = iconSprite(it.icon, 0.62);
          sp.position.set(x + (k - 1) * 0.28, y + (k === 1 ? 0.08 : 0), z + (k === 1 ? 0.06 : 0));
          sp.userData.item = it.id; sp.userData.shelf = cat;
          g.add(sp);
          if (k === 1) this.itemSprites[it.id] = sp;
        }
      });
      sh.items = items.map(i => i.id);
    }
  }

  buildCheckout() {
    const s = this.scene;
    // Kassentheke rechts vorne, Kassiererin dahinter
    const counter = rbox(1.3, 1.1, 3.2, '#ffffff', 0.12); at(counter, 6.0, 0.55, 3.4); s.add(counter);
    const belt = rbox(1.0, 0.08, 2.0, '#4a4f5c', 0.03); at(belt, 6.0, 1.14, 3.9); s.add(belt);
    const reg = rbox(0.8, 0.6, 0.7, '#3c8ce8', 0.1); at(reg, 6.1, 1.4, 2.4); s.add(reg);
    const screen = rbox(0.6, 0.35, 0.08, '#c8f0ff', 0.03); screen.rotation.y = -Math.PI / 2; at(screen, 5.75, 1.6, 2.4); s.add(screen);
    [counter, belt, reg, screen].forEach(m => { m.castShadow = true; m.userData.checkout = true; });
    this.grid.blockRect(5.35, 1.8, 6.65, 5.0, 0.3);
    this.cashier = new Person({ look: 'woman', age: 'adult', colors: { skin: 2, hair: 4, shirt: 2, pants: 1 } });
    this.cashier.position.set(7.3, 0, 3.2);
    this.cashier.facing = this.cashier.targetFacing = -Math.PI / 2;
    this.cashier.group.traverse(o => { if (o.isMesh) o.userData.checkout = true; });
    s.add(this.cashier.group);
    this.grid.blockRect(6.9, 2.6, 7.7, 3.8, 0.1);
    // Stehende Einkaufswagen neben der Tür (Deko)
    for (let i = 0; i < 2; i++) { const c = this.makeCart(); at(c, -7.9 + i * 0.25, 0, 0.0 - i * 0.15); c.rotation.y = Math.PI; s.add(c); }
    this.grid.blockRect(-8.6, -0.7, -7.2, 0.5, 0.1);
  }

  makeCart() {
    const g = new THREE.Group();
    const wire = mat('#c9ced8', { metalness: 0.4, roughness: 0.4 });
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.7), mat('#dfe4ec', { transparent: true, opacity: 0.55 }));
    at(basket, 0, 0.75, 0); g.add(basket);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.76), wire); at(rim, 0, 1.03, 0); g.add(rim);
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.7), wire); at(bottom, 0, 0.48, 0); g.add(bottom);
    const handle = cyl(0.04, 0.04, 0.9, '#e8463c', 8); handle.rotation.z = Math.PI / 2; at(handle, 0, 1.15, -0.42); g.add(handle);
    for (const x of [-0.38, 0.38]) for (const z of [-0.28, 0.28]) {
      const leg = cyl(0.025, 0.025, 0.45, '#9aa2b0', 6); at(leg, x, 0.25, z); g.add(leg);
      const wheel = cyl(0.08, 0.08, 0.05, '#2e3240', 10); wheel.rotation.z = Math.PI / 2; at(wheel, x, 0.08, z); g.add(wheel);
    }
    return g;
  }

  buildCart() {
    // Der Wagen, den die Spielfigur schiebt (hängt vor ihr)
    this.cart = this.makeCart();
    this.cartItems = new THREE.Group(); at(this.cartItems, 0, 0.82, 0); this.cart.add(this.cartItems);
  }

  // ---------- Betreten / Verlassen ----------

  enter() {
    const app = this.app;
    this.refreshStaff('cashier', 'checkout');
    this.enterRoom();
    const L = this.party.leader;
    this.list = app.profile.shopping;
    this.got = {};
    this.paid = false;
    this.cartItems.clear();
    // Wagen nehmen, wenn es etwas zu kaufen gibt
    this.hasCart = !!this.list;
    if (this.hasCart) { L.group.add(this.cart); at(this.cart, 0, 0, 1.05); this.cart.rotation.set(0, 0, 0); L.setPose('hold'); }
    // Schilder über den Regalen, der Kasse und der Tür
    for (const [cat, sh] of Object.entries(SHELVES)) {
      const a = new THREE.Object3D(); a.position.set(sh.x, cat === 'bake' ? 2.4 : 3.3, sh.z + (cat === 'bake' ? 0 : 0.3)); this.scene.add(a);
      const el = app.ui.signLabel(sh.icon, 'mk.' + cat, () => this.goShelf(cat));
      this.labels.push(app.labels.add(el, a));
    }
    const k = new THREE.Object3D(); k.position.set(6.0, 2.9, 3.0); this.scene.add(k);
    this.labels.push(app.labels.add(app.ui.signLabel('💰', 'mk.till', () => this.goCheckout()), k));
    // Einkaufszettel immer sichtbar oben links
    this.showList();
    setTimeout(() => {
      if (this.app.current !== this) return;
      if (this.list) say(t('shop.need') + ' ' + listSentence(this.list) + '.');
      else chat(t('shop.hello'));
    }, 500);
  }


  exit() {
    this.listEl?.remove(); this.listEl = null;
    if (this.cart.parent) this.cart.parent.remove(this.cart);
    this.flying.forEach(f => this.scene.remove(f.sp)); this.flying = [];
    this.exitRoom();
  }

  showList() {
    this.listEl?.remove(); this.listEl = null;
    if (!this.list) return;
    const { note, rows } = listNote(this.list, { dots: true });
    note.classList.add('market-list');
    note.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.word')) return;
      sfx.tap(); say(t('shop.need') + ' ' + listSentence(this.list) + '.');
    });
    this.rows = rows;
    document.body.appendChild(note);
    this.listEl = note;
    for (const [id, n] of Object.entries(this.got)) for (let i = 0; i < n; i++) rows[id]?.children[i]?.classList.add('on');
  }

  // ---------- Antippen ----------
  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (ud.item) return this.goPick(ud.item);
    if (ud.shelf) return this.goShelf(ud.shelf);
    if (ud.checkout) return this.goCheckout();
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }


  spotFor(cat, id) {
    const sh = SHELVES[cat];
    let x = sh.x;
    if (id) { const sp = this.itemSprites[id]; const w = new THREE.Vector3(); sp.getWorldPosition(w); x = w.x; }
    return { x: clamp(x, sh.x - sh.w / 2 + 0.4, sh.x + sh.w / 2 - 0.4), z: sh.front, face: sh.z };
  }

  // Regal antippen: hinlaufen, dann geht das Regal-Fenster auf (Sachen in den Wagen ziehen)
  goShelf(cat) {
    sfx.tap();
    chat(t('mk.' + cat));
    const sp = this.spotFor(cat);
    const L = this.party.leader;
    const open = () => { L.faceTowards(sp.x, sp.face); this.openShelf(cat); };
    const near = Math.hypot(L.position.x - sp.x, L.position.z - sp.z) < 1.2;
    if (near) open(); else this.walk(sp.x, sp.z, open);
  }

  goPick(id) { this.goShelf(GROCERY.find(g => g.id === id).cat); }

  openShelf(cat) {
    const ui = this.app.ui;
    if (ui.isOpen()) return;
    const items = GROCERY.filter(g => g.cat === cat);
    const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const box = h('div', 'panel kitchen shelf-panel');
    // Einkaufszettel mit Punkten
    const note = h('div', 'order-note');
    note.appendChild(h('div', 'note-title', '📝'));
    const dotsOf = {};
    for (const o of this.list || []) {
      const it = GROCERY.find(g => g.id === o.id);
      const r = h('div', 'note-row');
      r.innerHTML = (o.qty > 1 ? `<span class="qty">${o.qty}×</span>` : '') + iconHTML(it.icon);
      r.appendChild(wordEl('gro.' + o.id, { cls: 'small' }));
      const dots = h('span', 'dots', Array.from({ length: o.qty }, (_, i) => `<i class="${i < (this.got[o.id] || 0) ? 'on' : ''}"></i>`).join(''));
      r.appendChild(dots); dotsOf[o.id] = dots;
      note.appendChild(r);
    }
    // Regal mit den Waren
    const card = h('div', 'menu-card');
    const ttl = h('div', 'shelf-title'); ttl.appendChild(wordEl('mk.' + cat, { cls: 'small' })); card.appendChild(ttl);
    for (const it of items) {
      const c = h('div', 'menu-item'); c.dataset.id = it.id;
      c.innerHTML = `<div class="mi-icon">${iconHTML(it.icon)}</div>`;
      c.appendChild(wordEl('gro.' + it.id, { cls: 'tiny' }));
      card.appendChild(c);
    }
    // Einkaufswagen
    const cartWrap = h('div', 'tray-wrap cart-wrap');
    const cart = h('div', 'tray cart');
    for (const [id, n] of Object.entries(this.got)) { const it = GROCERY.find(g => g.id === id); for (let i = 0; i < n; i++) cart.appendChild(h('div', 'tray-item', iconHTML(it.icon))); }
    cartWrap.appendChild(h('div', 'cart-icon', '🛒'));
    cartWrap.appendChild(cart);
    const lbl = h('div', 'tray-label'); lbl.appendChild(wordEl('mk.cart', { cls: 'small' })); cartWrap.appendChild(lbl);
    const done = h('button', 'big-btn play go-btn', '✔ ');
    done.appendChild(wordEl('cs.done', { cls: 'small' }));
    done.addEventListener('click', (e) => { e.stopPropagation(); sfx.pop(); ui.closeModal(); });
    cartWrap.appendChild(done);
    box.append(note, card, cartWrap);
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'full');
    if (this.list && !this.paid && !this.complete()) chatQ(t('mk.drag'));

    // Ziehen wie in der Café-Küche; Antippen liest das Wort vor
    let drag = null;
    const over = (e) => { const r = cartWrap.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    card.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.menu-item'); if (!c) return;
      e.preventDefault();
      if (drag) return;   // zweiter Finger während des Ziehens: nicht noch ein Bild erzeugen (sonst bleibt eins hängen)
      const r = c.getBoundingClientRect();
      const ghost = c.cloneNode(true); ghost.classList.add('ghost');
      ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      document.body.appendChild(ghost);
      drag = { id: c.dataset.id, ghost, ox: e.clientX - r.left, oy: e.clientY - r.top, home: r, sx: e.clientX, sy: e.clientY, moved: false, src: c, pid: e.pointerId };
      move(e); c.classList.add('lifted');
      card.setPointerCapture?.(e.pointerId);
    });
    const move = (e) => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return;
      drag.ghost.style.transform = `translate(${e.clientX - drag.ox}px, ${e.clientY - drag.oy}px) scale(1.15) rotate(-4deg)`;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
      cartWrap.classList.toggle('hover', over(e));
    };
    card.addEventListener('pointermove', move);
    const end = (e) => {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pid)) return;
      const d = drag; drag = null;
      d.src.classList.remove('lifted'); cartWrap.classList.remove('hover');
      if (!d.moved) { d.ghost.remove(); say(t('gro.' + d.id)); return; }
      const res = over(e) ? this.pick(d.id, true) : 'miss';
      if (res === 'ok') {
        d.ghost.remove();
        const it = GROCERY.find(g => g.id === d.id);
        cart.appendChild(h('div', 'tray-item pop', iconHTML(it.icon)));
        dotsOf[d.id]?.children[this.got[d.id] - 1]?.classList.add('on');
        if (this.complete()) { box.classList.add('done'); setTimeout(() => { if (ui.isOpen()) ui.closeModal(); }, 2200); }
      } else {
        d.ghost.classList.add('back');
        d.ghost.style.transform = `translate(${d.home.left}px, ${d.home.top}px)`;
        setTimeout(() => d.ghost.remove(), 450);
        if (res !== 'miss') { note.classList.remove('wiggle'); void note.offsetWidth; note.classList.add('wiggle'); }
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
    card.addEventListener('lostpointercapture', end);
    this.dropItem = (id) => this.pick(id, true);   // für Tests
  }

  pick(id, quiet) {
    const L = this.party.leader;
    const need = this.list?.find(o => o.id === id);
    if (!this.list || this.paid) { say(t('gro.' + id)); return 'nolist'; }
    if (need && (this.got[id] || 0) < need.qty) {
      this.got[id] = (this.got[id] || 0) + 1;
      sfx.pop();
      chatQ(t('gro.' + id));
      this.rows[id]?.children[this.got[id] - 1]?.classList.add('on');
      // Ware fliegt vom Regal in den Wagen
      const from = new THREE.Vector3(); this.itemSprites[id].getWorldPosition(from);
      const sp = iconSprite(GROCERY.find(g => g.id === id).icon, 0.5);
      sp.position.copy(from); this.scene.add(sp);
      this.flying.push({ sp, from, t: 0, id });
      if (this.complete()) setTimeout(() => { sfx.chime(); chatQ(t('mk.allgot')); }, 500);
      return 'ok';
    } else if (need) {
      sfx.boing(); chat(t('mk.enough'));
      if (!quiet) this.app.ui.bubble(L.group, '👍', 'mk.enough', 2.2);
      return 'enough';
    } else {
      sfx.boing(); chat(t('gro.' + id) + '? ' + t('mk.notlist'));
      if (!quiet) this.app.ui.bubble(L.group, '📝', 'mk.notlist', 2.4);
      return 'notlist';
    }
  }

  complete() { return !!this.list && this.list.every(o => (this.got[o.id] || 0) >= o.qty); }

  nextNeeded() {
    if (!this.list) return null;
    const o = this.list.find(o => (this.got[o.id] || 0) < o.qty);
    return o ? o.id : null;
  }

  goCheckout() {
    sfx.tap();
    const L = this.party.leader;
    this.walk(PAY_SPOT.x, PAY_SPOT.z, () => {
      L.faceTowards(7, PAY_SPOT.z);
      this.cashier.wave(1.2);
      if (!this.list || this.paid) { this.app.ui.bubble(this.cashier.group, '😊', 'shop.hello', 2.4); chat(t('shop.hello')); return; }
      if (!this.complete()) { this.app.ui.bubble(this.cashier.group, '📝', 'mk.notyet', 2.6); chat(t('mk.notyet')); return; }
      // Ware aufs Band legen, dann bezahlen
      openCheckout(this.app.ui, this.app, this.list, () => this.afterPay());
    });
  }

  afterPay() {
    this.paid = true;
    planDone(this.app, 'shop');
    const L = this.party.leader;
    // Wagen bleibt an der Kasse, die Figur nimmt den Korb
    L.group.remove(this.cart);
    this.cartItems.clear();
    this.cart.position.set(PAY_SPOT.x - 0.4, 0, PAY_SPOT.z + 1.1); this.cart.rotation.set(0, Math.PI / 2, 0);
    this.scene.add(this.cart);
    L.setPose('stand');
    L.setBasket(true);
    this.listEl?.remove(); this.listEl = null;
    chatQ(t('shop.basket'));
  }


  update(dt, time) {
    this.cashier.update(dt, time);
    // fliegende Waren
    this.flying = this.flying.filter(f => {
      f.t += dt * 1.8;
      const to = new THREE.Vector3(); this.cart.getWorldPosition(to); to.y += 0.95;
      const k = Math.min(1, f.t);
      f.sp.position.lerpVectors(f.from, to, k); f.sp.position.y += Math.sin(k * Math.PI) * 1.2;
      if (k >= 1) {
        this.scene.remove(f.sp);
        const n = this.cartItems.children.length;
        const sp = iconSprite(GROCERY.find(g => g.id === f.id).icon, 0.42);
        sp.position.set(((n % 3) - 1) * 0.26, Math.floor(n / 3) * 0.16, ((n % 2) - 0.5) * 0.18);
        this.cartItems.add(sp);
        return false;
      }
      return true;
    });
    // Wegweiser: nächstes Regal, dann Kasse, dann Tür
    let target = null;
    if (this.list && !this.paid) {
      const id = this.nextNeeded();
      if (id) { const w = new THREE.Vector3(); this.itemSprites[id].getWorldPosition(w); target = [w.x, w.y + 0.5, w.z]; }
      else target = [PAY_SPOT.x, 1.6, PAY_SPOT.z];
    } else if (this.paid) target = [DOOR_SPOT.x, 1.6, DOOR_SPOT.z];
    this.updateRoom(dt, time, target, this.paid ? 1.2 : 0.9);
  }

}
