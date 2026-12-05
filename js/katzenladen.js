// Der Katzenladen als begehbarer Raum: zu den Sachen laufen, ansehen, kaufen.
// Jede Sache steht auf einem kleinen Podest mit Preisschild. Nach dem Kauf gibt es einen Fertig-Knopf.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, mat, at, iconSprite } from './toy.js';
import { Person } from './people.js';
import { CATSHOP, COLLAR_COLORS } from './data.js';
import { sfx, say, chat } from './audio.js';
import { t } from './i18n.js';
import { ShopRoom } from './markt.js';
import { openCatItem } from './shops.js';

// Wo die Sachen stehen
const SPOTS = {
  treats: { x: -5.6, z: -4.4, ly: 2.2 },
  collar: { x: -0.4, z: -3.6, ly: 4.2 },
  bed: { x: 4.8, z: -4.4, ly: 2.2 },
  cave: { x: -3.8, z: 1.4, ly: 2.0 },
  tree: { x: 2.2, z: 1.4, ly: 3.6 },
};

export class KatzenLaden extends ShopRoom {
  constructor(app) {
    super(app, { tiles: ['#f1edf8', '#e2dcf0'], accent: '#3c8ce8', street: 'catshop' });
  }

  build() {
    const s = this.scene;
    for (const it of CATSHOP) {
      const sp = SPOTS[it.id];
      const g = new THREE.Group(); at(g, sp.x, 0, sp.z); s.add(g);
      const pod = cyl(1.0, 1.1, 0.5, '#ffffff', 28); at(pod, 0, 0.25, 0); g.add(pod);
      const ring = cyl(1.12, 1.12, 0.08, '#3c8ce8', 28); at(ring, 0, 0.5, 0); g.add(ring);
      this.product(it.id, g);
      g.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.product = it.id; if (o.isMesh) o.castShadow = true; } });
      this.grid.blockCircle(sp.x, sp.z, 1.2);
      sp.group = g;
    }
    // Verkäufer an der Theke rechts
    const counter = rbox(1.3, 1.1, 3.0, '#ffffff', 0.12); at(counter, 6.0, 0.55, 2.6); s.add(counter);
    const top = rbox(1.4, 0.1, 3.1, '#3c8ce8', 0.04); at(top, 6.0, 1.12, 2.6); s.add(top);
    const jar = cyl(0.28, 0.28, 0.5, '#bfe3ff', 14); at(jar, 6.0, 1.42, 1.7); s.add(jar);
    this.grid.blockRect(5.35, 1.1, 6.65, 4.1, 0.3);
    this.seller = new Person({ look: 'man', age: 'adult', colors: { skin: 0, hair: 2, shirt: 5, pants: 2 } });
    this.seller.position.set(7.3, 0, 2.6);
    this.seller.facing = this.seller.targetFacing = -Math.PI / 2;
    s.add(this.seller.group);
    this.grid.blockRect(6.9, 2.0, 7.7, 3.2, 0.1);
    // Deko: Katzenposter an der Rückwand, Wollknäuel-Korb
    for (const [x, c] of [[5.0, '#ffb3c6'], [7.0, '#ffd23f']]) {
      const frame = rbox(1.4, 1.6, 0.1, '#ffffff', 0.05); at(frame, x, 3.2, -5.9); s.add(frame);
      const pic = iconSprite(x < 6 ? '🐈' : '🐾', 1.0); at(pic, x, 3.2, -5.75); s.add(pic);
      const back = rbox(1.2, 1.4, 0.05, c, 0.02); at(back, x, 3.2, -5.84); s.add(back);
    }
    const basket = cyl(0.6, 0.45, 0.5, '#c98b4a', 16); at(basket, -7.6, 0.25, -4.8); s.add(basket);
    ['#ff5d8f', '#3c8ce8', '#ffd23f', '#45b860'].forEach((c, i) => { const b = sphere(0.22, c); at(b, -7.8 + (i % 2) * 0.35, 0.6 + Math.floor(i / 2) * 0.15, -4.9 + (i > 1 ? 0.25 : 0)); s.add(b); });
    this.grid.blockCircle(-7.6, -4.8, 0.7);
  }

  // kleine 3D-Modelle der Sachen
  product(id, g) {
    if (id === 'treats') {
      for (let i = 0; i < 5; i++) { const tin = cyl(0.26, 0.26, 0.3, i % 2 ? '#ff8f3c' : '#3c8ce8', 16); at(tin, (i % 3 - 1) * 0.55, 0.65 + Math.floor(i / 3) * 0.3, (i > 2 ? 0 : 0.1)); g.add(tin); }
      const fish = iconSprite('🐟', 0.7); at(fish, 0, 1.6, 0); g.add(fish);
    } else if (id === 'collar') {
      const post = cyl(0.06, 0.06, 1.8, '#c9ced8', 8); at(post, 0, 1.4, 0); g.add(post);
      COLLAR_COLORS.slice(0, 5).forEach((c, i) => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 20), mat(c));
        at(r, (i - 2) * 0.34, 1.5 + (i % 2) * 0.3, 0.1); g.add(r);
      });
      const bar = rbox(1.8, 0.06, 0.06, '#9aa2b0', 0.02); at(bar, 0, 1.85, 0.1); g.add(bar);
    } else if (id === 'bed') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.22, 10, 24), mat('#ff8fb8')); ring.rotation.x = Math.PI / 2; at(ring, 0, 0.72, 0); g.add(ring);
      g.add(at(cyl(0.55, 0.55, 0.12, '#fff1f6', 20), 0, 0.62, 0));
    } else if (id === 'cave') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9a7ec8')); at(dome, 0, 0.5, 0); g.add(dome);
      const hole = cyl(0.36, 0.36, 0.1, '#3b2f4a', 20); hole.rotation.x = Math.PI / 2; at(hole, 0, 0.82, 0.76); g.add(hole);
      for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), mat('#9a7ec8')); at(ear, sx * 0.38, 1.3, 0); g.add(ear); }
    } else if (id === 'tree') {
      g.add(at(cyl(0.14, 0.14, 2.2, '#d9b98a', 12), 0, 1.6, 0));
      for (const [y, x, r] of [[1.3, 0.35, 0.4], [2.0, -0.3, 0.42], [2.75, 0.1, 0.48]]) {
        g.add(at(cyl(r, r, 0.1, '#f4f0e2', 18), x, y, 0));
        g.add(at(cyl(r - 0.07, r - 0.07, 0.07, '#a9c4a0', 18), x, y + 0.07, 0));
      }
    }
  }

  enter() {
    const app = this.app;
    this.refreshStaff('seller');
    this.enterRoom();
    for (const it of CATSHOP) {
      const sp = SPOTS[it.id];
      const a = new THREE.Object3D(); a.position.set(sp.x, sp.ly, sp.z); this.scene.add(a);
      const el = app.ui.signLabel(it.icon, 'cs.' + it.id, () => this.goProduct(it.id));
      el.appendChild(Object.assign(document.createElement('span'), { className: 'price-tag', textContent: '★'.repeat(it.price) }));
      this.labels.push(app.labels.add(el, a));
    }
    setTimeout(() => { if (this.app.current === this) { this.seller.wave(1.2); chat(t('cs.hello')); } }, 500);
  }

  exit() { this.exitRoom(); }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (ud.product) return this.goProduct(ud.product);
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  goProduct(id) {
    sfx.tap();
    const sp = SPOTS[id];
    const fz = sp.z + 1.7;
    this.walk(sp.x, fz, () => {
      this.party.leader.faceTowards(sp.x, sp.z);
      const it = CATSHOP.find(c => c.id === id);
      openCatItem(this.app.ui, this.app, it);
    });
  }

  update(dt, time) {
    this.seller.update(dt, time);
    this.updateRoom(dt, time, null);
  }
}
