// Das BisCat Café: Gäste, Bestellungen, Küche, Katzen.
import { planDone } from './tagesplan.js';
import { Leash } from './leine.js';
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, mat, at, iconSprite, rand, pick, clamp, signTexture } from './toy.js';
import { Person } from './people.js';
import { familyPeople, makePerson, randomColors } from './familie.js';
import { Cat, coatFor, NEEDS } from './cats.js';
import { Grid } from './pathfind.js';
import { MENU, PRICE, CAT_NAMES, GROCERY, petPool } from './data.js';
import { sfx, say, chat } from './audio.js';
import { t, has, fill, getLang } from './i18n.js';
import { openReading } from './leseecke.js';
import { festNow, xmasTree, adventBoard, openAdvent, easterTree, easterEgg, EGG_SPOTS, eggHunt } from './feste.js';
import { buildDeco, openDecor } from './einrichten.js';
import { Nursery } from './katzenkinder.js';
import { openCook, RECIPES } from './kochen.js';

const ROOM = { x0: -10, x1: 10, z0: -7, z1: 7 };
const KITCHEN_SPOT = new THREE.Vector3(-6, 0, -4.4);
const DOOR_SPOT = new THREE.Vector3(-8.8, 0, 4.2);
const BOWL_SPOT = new THREE.Vector3(-1.2, 0, -5.6);
const SOFA = { x: -8.6, z: 0.6 };
const TABLES = [{ x: 3.5, z: -3.2 }, { x: 6.2, z: 2.6 }];
const READ = { x: 8.1, z: 5.7 };
const FLAP = { x: ROOM.x0 + 0.2, z: 6.3 };   // Katzenklappe in der linken Wand vorne   // Leseecke vorne rechts
// Katzen halten Abstand zur Küche: kein Herumlaufen direkt vor der Theke
const CAT_AREA = { x0: -8.5, x1: 0, z0: -2.2, z1: 6 };
// Der große runde Kratzbaum steht vorne rechts bei der Leseecke
const TREE = { x: 3.6, z: 5.3 };
const TREE_AREA = { x0: 1.8, x1: 5.6, z0: 4.2, z1: 6.6 };

export class Cafe {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f3ead8');
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.grid = new Grid(ROOM.x0, ROOM.z0, ROOM.x1, ROOM.z1, 0.5);
    this.cats = [];
    this.guests = [];
    this.guestTimer = 1.5;
    this.tray = [];             // was die Spielfigur auf dem Tablett trägt
    this.particles = [];
    this.labels = [];
    this.busy = false;          // Spielfigur macht gerade etwas mit einer Katze
    this.lights();
    this.buildRoom();
    this.buildKitchen();
    this.buildTables();
    this.buildPlayCorner();
    this.buildReadingCorner();
    this.collectWalls();
    this.yaw = 0; this.yawTarget = 0;
  }

  buildReadingCorner() {
    const s = this.scene;
    const g = new THREE.Group();
    // runder Teppich
    const rug = cyl(1.9, 1.9, 0.05, '#e9dcc0', 36); at(rug, READ.x - 0.3, 0.03, READ.z - 0.1); rug.userData.floor = true; s.add(rug);
    // Bücherregal an der rechten Wand
    const shelf = new THREE.Group(); shelf.position.set(9.55, 0, READ.z - 0.2);
    shelf.add(at(rbox(0.8, 2.6, 2.2, '#e4c494', 0.08), 0, 1.3, 0));
    const bookCols = ['#e8463c', '#3c8ce8', '#ffd23f', '#45b860', '#ff8fb8', '#9a5ce0', '#ff9a2e', '#2ec4c4'];
    for (const y of [0.55, 1.35, 2.15]) {
      shelf.add(at(rbox(0.7, 0.08, 2.05, '#c98b5a', 0.03), -0.1, y - 0.33, 0));
      let z = -0.9;
      while (z < 0.85) {
        const w = rand(0.14, 0.24), hgt = rand(0.45, 0.62);
        const b = rbox(0.5, hgt, w, pick(bookCols), 0.03); at(b, -0.2, y - 0.29 + hgt / 2, z + w / 2);
        if (Math.random() < 0.15) b.rotation.x = 0.18;
        shelf.add(b); z += w + 0.03;
      }
    }
    s.add(shelf);
    // großes Sitzkissen und kleine Kissen
    const bean = sphere(0.85, '#a9c4a0', 24, 16); bean.scale.set(1, 0.5, 1); at(bean, READ.x, 0.4, READ.z); s.add(bean);
    const pil = rbox(0.7, 0.5, 0.25, '#ffb3c6', 0.2); pil.rotation.set(-0.3, -0.5, 0); at(pil, READ.x + 0.55, 0.85, READ.z + 0.35); s.add(pil);
    // Stehlampe
    const pole = cyl(0.04, 0.04, 2.6, '#2b2b30', 8); at(pole, 9.3, 1.3, 4.0); s.add(pole);
    const lb = cyl(0.3, 0.35, 0.06, '#2b2b30', 16); at(lb, 9.3, 0.03, 4.0); s.add(lb);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#f4f0e2', roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffe9a0', emissiveIntensity: 0.25 })); at(shade, 9.3, 2.7, 4.0); s.add(shade);
    // Bücherstapel
    for (let i = 0; i < 3; i++) { const b = rbox(0.6, 0.12, 0.45, bookCols[i * 2], 0.03); b.rotation.y = i * 0.3; at(b, READ.x - 1.1, 0.07 + i * 0.12, READ.z + 0.7); s.add(b); }
    [shelf, bean, pil].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.reading = true; }));
    this.grid.blockRect(9.1, READ.z - 1.4, 10, READ.z + 1, 0.1);
    this.grid.blockCircle(9.3, 4.0, 0.35);
    this.readBook = iconSprite('📖', 0.6);
    this.readBook.visible = false;
  }

  // Gekauftes aus dem Katzenladen ins Café stellen
  applyDecor() {
    const o = this.app.profile?.owned || {};
    const s = this.scene;
    this.decor = this.decor || {};
    if (o.bed && !this.decor.bed) {
      const g = new THREE.Group(); g.position.set(-7.0, 0, 5.9);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.22, 10, 24), mat('#ff8fb8')); ring.rotation.x = Math.PI / 2; at(ring, 0, 0.2, 0); ring.castShadow = true; g.add(ring);
      g.add(at(cyl(0.55, 0.55, 0.12, '#fff1f6', 20), 0, 0.1, 0));
      s.add(g); this.decor.bed = g;
    }
    if (o.cave && !this.decor.cave) {
      const g = new THREE.Group(); g.position.set(-1.6, 0, -1.7);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9a7ec8')); dome.castShadow = true; g.add(dome);
      const hole = cyl(0.4, 0.4, 0.1, '#3b2f4a', 20); hole.rotation.x = Math.PI / 2; hole.scale.y = 1; at(hole, 0, 0.35, 0.8); g.add(hole);
      const ear1 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 4), mat('#9a7ec8')); at(ear1, -0.4, 0.85, 0); g.add(ear1);
      const ear2 = ear1.clone(); ear2.position.x = 0.4; g.add(ear2);
      s.add(g); this.decor.cave = g; this.grid.blockCircle(-1.6, -1.7, 0.8);
    }
    if (o.tree && !this.decor.tree) {
      const g = new THREE.Group(); g.position.set(-1.0, 0, -3.9);
      g.add(at(rbox(1.3, 0.12, 1.3, '#e4c494', 0.05), 0, 0.06, 0));
      g.add(at(cyl(0.18, 0.18, 3.0, '#d9b98a', 14), 0, 1.5, 0));
      for (const [y, x, z, r] of [[1.0, 0.45, 0.2, 0.5], [1.9, -0.4, -0.1, 0.55], [2.9, 0.1, 0.1, 0.6]]) {
        g.add(at(cyl(r, r, 0.12, '#f4f0e2', 20), x, y, z));
        g.add(at(cyl(r - 0.08, r - 0.08, 0.08, '#a9c4a0', 20), x, y + 0.08, z));
      }
      const toy = sphere(0.12, '#ff5d8f'); at(toy, 0.4, 0.7, 0.4); g.add(toy);
      s.add(g); this.decor.tree = g; this.grid.blockCircle(-1.0, -3.9, 0.7);
    }
  }

  applyCollars() {
    const c = this.app.profile?.collars || {};
    const st = this.app.profile?.catStyle || {};
    this.cats.forEach(cat => { if (c[cat.name]) cat.setCollar(c[cat.name]); if (st[cat.name]) cat.setStyle(st[cat.name]); });
  }

  goRead() {
    if (this.busy) return;
    sfx.tap();
    const L = this.party.leader;
    this.walk(READ.x - 1.0, READ.z - 0.4, () => {
      L.walkTo([new THREE.Vector3(READ.x - 0.1, 0, READ.z)], () => {
        L.targetFacing = -0.7; L.setPose('sit'); L.sitHeight = 0.62;
        this.reading = true;
        L.body.add(this.readBook); at(this.readBook, 0, 0.55, 0.45); this.readBook.visible = true;
        // eine Katze kommt dazu und legt sich hin
        const cat = pick(this.cats.filter(c => !c.busy && !c.held));
        if (cat) {
          this.readCat = cat;
          cat.goTo(READ.x - 1.2, READ.z + 0.3, () => { if (this.reading) { cat.faceTowards(READ.x, READ.z); cat.play('sleep', 60); sfx.purr(2); } }, 2.0);
        }
        openReading(this.app.ui, this.app, {
          onClose: () => this.stopReading(),
          onRead: () => { planDone(this.app, 'read'); this.hearts(L.position, 5); if (this.readCat) { this.readCat.fulfil('cuddle', 0.3); this.hearts(this.readCat.position, 3); } },
        });
      });
    });
  }

  stopReading() {
    const L = this.party.leader;
    this.reading = false;
    this.readBook.visible = false; L.body.remove(this.readBook);
    L.setPose(this.tray.length ? 'tray' : 'stand');
    L.walkTo([new THREE.Vector3(READ.x - 1.0, 0, READ.z - 0.4)]);
    if (this.readCat) { this.readCat.play('sit', 0.5); this.readCat = null; }
  }

  lights() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#e8c9a8', 1.7));
    const sun = new THREE.DirectionalLight('#fff3e0', 2.0);
    sun.position.set(6, 16, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 50 });
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
  }

  buildRoom() {
    const s = this.scene;
    // Heller Holzboden
    for (let i = 0; i < 10; i++) {
      const p = rbox(20, 0.2, 1.4, i % 2 ? '#ecd0a4' : '#e4c494', 0.04); at(p, 0, -0.1, ROOM.z0 + 0.7 + i * 1.4);
      p.userData.floor = true; s.add(p);
    }
    // Rückwand: salbeigrün-weiße Streifen, unten Holz
    for (let i = 0; i < 20; i++) {
      const st = rbox(1.0, 4.3, 0.4, i % 2 ? '#f4f0e2' : '#a9c4a0', 0.02); at(st, ROOM.x0 + 0.5 + i, 3.35, ROOM.z0 - 0.2); s.add(st);
    }
    const wains = rbox(20.4, 1.2, 0.45, '#e4c494', 0.06); at(wains, 0, 0.6, ROOM.z0 - 0.2); s.add(wains);
    const left = rbox(0.4, 5.5, 14.4, '#f4f0e2', 0.1); at(left, ROOM.x0 - 0.2, 2.75, 0); s.add(left);
    const right = rbox(0.4, 5.5, 14.4, '#f4f0e2', 0.1); at(right, ROOM.x1 + 0.2, 2.75, 0); s.add(right);
    for (const x of [ROOM.x0 - 0.15, ROOM.x1 + 0.15]) { const band = rbox(0.45, 1.2, 14.4, '#a9c4a0', 0.06); at(band, x, 0.6, 0); s.add(band); }
    // Fenster rechts mit Fensterbank-Kissen
    for (const z of [-3, 3]) {
      const fr = rbox(0.3, 2.4, 2.6, '#ffffff', 0.12); at(fr, ROOM.x1 - 0.05, 2.8, z); s.add(fr);
      const gl = rbox(0.3, 2.0, 2.2, '#9fdcff', 0.08); at(gl, ROOM.x1 - 0.1, 2.8, z); s.add(gl);
      const seat = rbox(0.9, 0.3, 2.6, '#e4c494', 0.08); at(seat, ROOM.x1 - 0.45, 1.45, z); s.add(seat);
      const cush = rbox(0.75, 0.22, 1.1, z < 0 ? '#ffb3c6' : '#ffd23f', 0.1); at(cush, ROOM.x1 - 0.45, 1.7, z + 0.5); s.add(cush);
    }
    // Tür links
    const df = rbox(0.3, 3.2, 2.0, '#ffffff', 0.12); at(df, ROOM.x0 + 0.05, 1.6, 4.2); s.add(df);
    // Tür am Scharnier: geht beim Rein- und Rausgehen auf
    const doorway = rbox(0.12, 2.9, 1.6, '#4a3a34', 0.03); at(doorway, ROOM.x0 + 0.05, 1.45, 4.2); s.add(doorway);
    this.doorPivot = at(new THREE.Group(), ROOM.x0 + 0.15, 0, 5.0); s.add(this.doorPivot);
    const door = rbox(0.3, 2.9, 1.6, '#e85a8a', 0.1); at(door, 0, 1.45, -0.8); this.doorPivot.add(door);
    const knob = sphere(0.1, '#ffd23f'); at(knob, 0.2, 1.4, -1.3); this.doorPivot.add(knob);
    knob.userData.exit = true;
    door.userData.exit = true; df.userData.exit = true;
    const mat2 = rbox(1.6, 0.06, 2.0, '#a9c4a0', 0.03); at(mat2, ROOM.x0 + 1, 0.03, 4.2); mat2.userData.exit = true; s.add(mat2);
    // Katzenklappe
    const flapFrame = rbox(0.34, 0.9, 0.9, '#ffffff', 0.08); at(flapFrame, ROOM.x0 + 0.05, 0.45, FLAP.z); s.add(flapFrame);
    const flapHole = rbox(0.36, 0.66, 0.66, '#4a3a34', 0.04); at(flapHole, ROOM.x0 + 0.05, 0.42, FLAP.z); s.add(flapHole);
    this.flapPivot = at(new THREE.Group(), ROOM.x0 + 0.26, 0.75, FLAP.z); s.add(this.flapPivot);
    this.flapPivot.rotation.order = 'ZXY';
    const flap = rbox(0.06, 0.62, 0.62, '#bfe3ff', 0.04); at(flap, 0, -0.31, 0); this.flapPivot.add(flap);
    // Schild an der Rückwand
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.1), new THREE.MeshStandardMaterial({ map: signTexture('BisCat Café', { fg: '#e85a8a', icon: '🐱' }), transparent: true }));
    at(sign, 3.0, 4.6, ROOM.z0 + 0.05); s.add(sign);
    // Runde Moosbilder
    for (const [x, y, r] of [[0.6, 3.0, 0.55], [1.7, 3.7, 0.35], [8.6, 3.4, 0.5]]) {
      const ring = cyl(r + 0.08, r + 0.08, 0.1, '#e4c494', 24); ring.rotation.x = Math.PI / 2; at(ring, x, y, ROOM.z0 + 0.05); s.add(ring);
      const moss = cyl(r, r, 0.14, '#5f9a4a', 24); moss.rotation.x = Math.PI / 2; at(moss, x, y, ROOM.z0 + 0.08); s.add(moss);
      for (let k = 0; k < 6; k++) { const b = sphere(r * 0.25, k % 2 ? '#78b35a' : '#4c8a3c', 8, 6); b.scale.z = 0.5; at(b, x + rand(-r, r) * 0.6, y + rand(-r, r) * 0.6, ROOM.z0 + 0.16); s.add(b); }
    }
    // Kletterbretter für Katzen
    for (const [x, y] of [[4.6, 1.8], [6.0, 2.6], [7.4, 3.4], [5.6, 4.0]]) {
      const b = rbox(1.2, 0.14, 0.7, '#e4c494', 0.05); at(b, x, y, ROOM.z0 + 0.35); s.add(b);
    }
    // Hängelampen über den Tischen
    for (const tb of TABLES) {
      const cord = cyl(0.02, 0.02, 1.4, '#222', 6); cord.castShadow = false; at(cord, tb.x, 5.1, tb.z); s.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#2b2b30', roughness: 0.4, side: THREE.DoubleSide })); at(shade, tb.x, 4.4, tb.z); s.add(shade);
      const bulb = sphere(0.14, mat('#fff7cf', { emissive: '#ffe9a0', emissiveIntensity: 0.8 })); at(bulb, tb.x, 4.15, tb.z); s.add(bulb);
    }
    // Pflanze
    const pot = cyl(0.4, 0.3, 0.7, '#e8743c'); at(pot, 9, 0.35, -6.2); s.add(pot);
    for (let i = 0; i < 5; i++) { const l = sphere(0.45, '#45b860', 12, 8); at(l, 9 + rand(-0.3, 0.3), 1.0 + i * 0.25, -6.2 + rand(-0.3, 0.3)); s.add(l); }
    this.grid.blockCircle(9, -6.2, 0.6);
  }

  buildKitchen() {
    const s = this.scene;
    const counter = rbox(6.2, 1.2, 1.3, '#f4f0e2', 0.12); at(counter, -6, 0.6, -5.7); s.add(counter);
    const top = rbox(6.4, 0.15, 1.5, '#ffffff', 0.06); at(top, -6, 1.25, -5.7); s.add(top);
    // Fliesen-Streifen
    for (let i = 0; i < 15; i++) { const slat = rbox(0.24, 1.05, 0.08, '#e4c494', 0.04); at(slat, -8.8 + i * 0.4, 0.6, -5.02); s.add(slat); }
    // Ofen, Regal, Tassen
    const oven = rbox(1.4, 1.5, 0.8, '#e8463c', 0.15); at(oven, -8.3, 2.1, -6.6); s.add(oven);
    const ovenWin = rbox(0.9, 0.6, 0.1, '#ffcf8a', 0.05); at(ovenWin, -8.3, 2.0, -6.2); s.add(ovenWin);
    const shelf = rbox(3.2, 0.15, 0.6, '#c98b5a', 0.05); at(shelf, -5.2, 3.2, -6.7); s.add(shelf);
    ['#ff5d8f', '#3c8ce8', '#ffd23f', '#45b860', '#9a5ce0'].forEach((c, i) => { const cup = cyl(0.16, 0.13, 0.3, c, 12); at(cup, -6.4 + i * 0.6, 3.43, -6.7); s.add(cup); });
    const cake = cyl(0.45, 0.45, 0.35, '#ffd6e0', 20); at(cake, -4.2, 1.5, -5.7); s.add(cake);
    const cherry = sphere(0.1, '#e8463c'); at(cherry, -4.2, 1.75, -5.7); s.add(cherry);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.1 })); at(dome, -4.2, 1.33, -5.7); s.add(dome);
    const bell = sphere(0.18, '#ffd23f'); at(bell, -7.2, 1.42, -5.3); s.add(bell);
    [counter, top, oven, shelf, cake, bell].forEach(m => { m.userData.kitchen = true; });
    this.grid.blockRect(-9.2, -7, -2.8, -4.9, 0.2);
    // Napf-Station für die Katzen
    const mat3 = rbox(2.6, 0.05, 1.1, '#ffd23f', 0.03); at(mat3, -1.2, 0.03, -6.3); s.add(mat3);
    this.foodBowl = this.bowl('#ff5d8f'); at(this.foodBowl, -1.8, 0.05, -6.3); s.add(this.foodBowl);
    this.waterBowl = this.bowl('#3c8ce8'); at(this.waterBowl, -0.6, 0.05, -6.3); s.add(this.waterBowl);
    this.foodBowl.fill.material = mat('#a0603a'); this.waterBowl.fill.material = mat('#6fc3ff', { transparent: true, opacity: 0.85 });
  }

  bowl(color) {
    const g = new THREE.Group();
    const b = cyl(0.38, 0.3, 0.2, color, 20); at(b, 0, 0.1, 0); g.add(b);
    const fill = cyl(0.3, 0.3, 0.05, '#fff', 20); at(fill, 0, 0.19, 0); fill.visible = false; g.add(fill);
    g.fill = fill;
    return g;
  }

  buildTables() {
    const s = this.scene;
    this.tables = TABLES.map((tb, i) => {
      const g = new THREE.Group(); g.position.set(tb.x, 0, tb.z);
      const top = cyl(1.1, 1.1, 0.16, '#ffffff', 28); at(top, 0, 1.15, 0); g.add(top);
      const cloth = cyl(1.12, 1.12, 0.05, i ? '#bfe0ff' : '#ffd6e0', 28); at(cloth, 0, 1.25, 0); g.add(cloth);
      const leg = cyl(0.12, 0.12, 1.1, '#c98b5a'); at(leg, 0, 0.55, 0); g.add(leg);
      const foot = cyl(0.5, 0.55, 0.08, '#c98b5a'); at(foot, 0, 0.04, 0); g.add(foot);
      const vase = cyl(0.1, 0.12, 0.3, '#9fd3a8', 12); at(vase, -0.5, 1.43, -0.4); g.add(vase);
      const fl = sphere(0.12, '#ff5d8f'); at(fl, -0.5, 1.68, -0.4); g.add(fl);
      // Stühle
      const chairs = [];
      for (const sx of [1, -1]) {
        const c = new THREE.Group(); c.position.set(sx * 1.6, 0, 0);
        c.add(at(rbox(0.9, 0.15, 0.9, '#4a4d57', 0.06), 0, 0.6, 0));
        c.add(at(rbox(0.15, 1.0, 0.9, '#4a4d57', 0.06), sx * 0.42, 1.1, 0));
        for (const [lx, lz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) c.add(at(cyl(0.05, 0.05, 0.6, '#3b3d48', 8), lx, 0.3, lz));
        g.add(c); chairs.push({ x: tb.x + sx * 1.6, z: tb.z, face: sx > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
      g.traverse(o => { if (o.isMesh) o.userData.table = i; });
      s.add(g);
      this.grid.blockCircle(tb.x, tb.z, 1.2);
      this.grid.blockRect(tb.x - 2.1, tb.z - 0.5, tb.x - 1.1, tb.z + 0.5, 0.1);
      this.grid.blockRect(tb.x + 1.1, tb.z - 0.5, tb.x + 2.1, tb.z + 0.5, 0.1);
      return { ...tb, group: g, chairs, food: new THREE.Group(), serve: new THREE.Vector3(tb.x + 0.6, 0, tb.z + 1.9) };
    });
    this.tables.forEach(tb => { at(tb.food, tb.x, 1.6, tb.z); s.add(tb.food); });
  }

  buildPlayCorner() {
    const s = this.scene;
    const rug = cyl(3.0, 3.0, 0.05, '#f3d9c4', 40); at(rug, -4.5, 0.03, 2.2); rug.userData.floor = true; s.add(rug);
    const rug2 = cyl(2.2, 2.2, 0.06, '#ffd6e0', 40); at(rug2, -4.5, 0.04, 2.2); rug2.userData.floor = true; s.add(rug2);
    // Runder Kratzbaum mit Höhle unten und Liegefläche oben
    const tree = new THREE.Group(); tree.position.set(TREE.x, 0, TREE.z);
    const cave = cyl(0.75, 0.75, 1.3, '#3b3d48', 24); at(cave, 0, 0.65, 0); tree.add(cave);
    const hole = cyl(0.36, 0.36, 0.1, '#15151a', 20); hole.rotation.x = Math.PI / 2; at(hole, 0.2, 0.6, 0.7); hole.rotation.z = 0.3; tree.add(hole);
    const plate = cyl(1.0, 1.0, 0.14, '#e4c494', 28); at(plate, 0, 1.4, 0); tree.add(plate);
    const pillow = cyl(0.75, 0.75, 0.12, '#f4f0e2', 24); at(pillow, 0, 1.52, 0); tree.add(pillow);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; const post = cyl(0.08, 0.08, 1.9, '#c98b5a', 10); at(post, Math.cos(a) * 0.9, 1.0, Math.sin(a) * 0.9); tree.add(post); const cap = sphere(0.1, '#c98b5a', 10, 8); at(cap, Math.cos(a) * 0.9, 1.95, Math.sin(a) * 0.9); tree.add(cap); }
    // Sisal-Säule
    const sisal = cyl(0.25, 0.25, 2.6, '#d9b98a', 16); at(sisal, 1.2, 1.3, 0.6); tree.add(sisal);
    for (let y = 0.2; y < 2.6; y += 0.18) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.025, 6, 20), mat('#c9a476')); r.rotation.x = Math.PI / 2; at(r, 1.2, y, 0.6); tree.add(r); }
    const top2 = cyl(0.55, 0.55, 0.12, '#e4c494', 20); at(top2, 1.2, 2.65, 0.6); tree.add(top2);
    const toy = sphere(0.15, '#ffd23f'); at(toy, 0.6, 1.0, 0.9); tree.add(toy);
    s.add(tree); this.grid.blockCircle(TREE.x, TREE.z, 1.0); this.grid.blockCircle(TREE.x + 1.2, TREE.z + 0.6, 0.4);
    // Seil-Raumteiler zwischen Spielecke und Tischen
    const beam = rbox(0.3, 0.2, 4.6, '#e4c494', 0.05); at(beam, 0.8, 4.6, 2.5); s.add(beam);
    for (let z = 0.5; z <= 4.5; z += 0.5) {
      const rope = cyl(0.07, 0.07, 4.5, '#d9b98a', 8); at(rope, 0.8, 2.3, z); s.add(rope);
      for (const y of [0.6, 1.6 + (z % 1) * 0.6, 3.0]) { const knot = sphere(0.12, '#c9a476', 8, 6); at(knot, 0.8, y, z); s.add(knot); }
    }
    const base = rbox(0.4, 0.12, 4.6, '#e4c494', 0.04); at(base, 0.8, 0.06, 2.5); s.add(base);
    this.grid.blockRect(0.6, 0.4, 1.0, 4.7, 0.2);
    // Stofftunnel
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#3b4a7a', roughness: 0.8, side: THREE.DoubleSide }));
    tun.rotation.z = Math.PI / 2; at(tun, -4.6, 0.5, 5.8); tun.castShadow = true; s.add(tun);
    for (const dx of [-1.1, 1.1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 20), mat('#2b3660')); ring.rotation.y = Math.PI / 2; at(ring, -4.6 + dx, 0.5, 5.8); s.add(ring); }
    this.grid.blockRect(-5.8, 5.3, -3.4, 6.3, 0.1);
    // Katzenkorb
    const bed = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.22, 10, 24), mat('#e8a23a')); bed.rotation.x = Math.PI / 2; at(bed, -1.5, 0.2, 5.6); bed.castShadow = true; s.add(bed);
    const bedPillow = cyl(0.55, 0.55, 0.12, '#fff1c9', 20); at(bedPillow, -1.5, 0.1, 5.6); s.add(bedPillow);
    // Sofa zum Kuscheln
    const sofa = new THREE.Group(); sofa.position.set(SOFA.x, 0, SOFA.z);
    sofa.add(at(rbox(1.4, 0.6, 3.0, '#8fb39a', 0.2), 0, 0.35, 0));
    sofa.add(at(rbox(0.5, 1.5, 3.0, '#8fb39a', 0.2), -0.55, 0.8, 0));
    for (const sz of [-1, 1]) sofa.add(at(rbox(1.4, 0.9, 0.4, '#7aa088', 0.18), 0, 0.55, sz * 1.5));
    sofa.add(at(rbox(0.9, 0.25, 1.2, '#ffb3c6', 0.12), 0.05, 0.75, -0.6));
    sofa.add(at(rbox(0.9, 0.25, 1.2, '#ffd23f', 0.12), 0.05, 0.75, 0.7));
    sofa.traverse(o => { if (o.isMesh) o.userData.sofa = true; });
    s.add(sofa);
    this.grid.blockRect(SOFA.x - 0.8, SOFA.z - 1.8, SOFA.x + 0.7, SOFA.z + 1.8, 0.1);
    // Ball und Mausangel (werden bei Bedarf gezeigt)
    this.ball = sphere(0.2, '#e8463c'); this.ball.visible = false; s.add(this.ball);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 20), mat('#ffffff')); this.ball.add(stripe);
    this.rod = new THREE.Group();
    const stick = cyl(0.03, 0.03, 1.6, '#c98b5a', 6); stick.rotation.x = Math.PI / 2.6; at(stick, 0, 0.3, 0.6); this.rod.add(stick);
    this.rodMouse = new THREE.Group();
    const mBody = sphere(0.14, '#9a9aa8'); mBody.scale.set(0.8, 0.7, 1.3); this.rodMouse.add(mBody);
    for (const sx of [-1, 1]) { const e = sphere(0.06, '#ffb3c6'); at(e, sx * 0.08, 0.1, 0.1); this.rodMouse.add(e); }
    this.rod.add(this.rodMouse); at(this.rodMouse, 0, -0.6, 1.3);
    this.rodString = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.95, 1.25), new THREE.Vector3(0, -0.5, 1.3)]), new THREE.LineBasicMaterial({ color: '#555' }));
    this.rod.add(this.rodString);
    this.rod.visible = false;
  }

  // ---------- Betreten / Verlassen ----------
  enter() {
    const app = this.app;
    this.refreshFest();
    // Ostereier bei jedem Betreten neu legen (an einem neuen Tag liegen wieder alle fünf da)
    if (this.festKind === 'easter') this.placeEggs();
    this.refreshDeco();
    if (!this.nursery) this.nursery = new Nursery(this);
    this.nursery.build();
    const walked = app.leash || [];   // Hunde, die Gassi waren, sind danach glücklich
    app.leash = [];   // zurück im Café: Leinen ab, die Katzen sind wieder frei
    // Hat man das Café mitten beim Füttern/Spielen verlassen, darf nichts hängen bleiben
    this.busy = false;
    for (const c of this.cats || []) { c.busy = false; c.leashPause = false; c.leashed = false; }
    this.party = app.party;
    this.scene.add(this.party.group);
    this.party.placeAt(DOOR_SPOT.x, DOOR_SPOT.z, Math.PI / 2);
    this.doorOpen = true; this.doorPivot.rotation.y = -1.3; setTimeout(() => { this.doorOpen = false; }, 900);
    this.party.members.forEach(m => m.setPose('stand'));
    this.party.leader.setBasket(!!app.profile.basket);
    this.party.leader.body.add(this.rod); at(this.rod, 0.4, 0.9, 0);
    this.rod.visible = false;
    // Katzen: Biscat und Eva sind immer da, dazu Lieblingskatzen und
    // zufällige Gäste-Katzen (zusammen 4 bis 5).
    const profile = app.profile;
    // dieselben Katzen, die man draußen im Fenster gesehen hat
    if (!app.todayCats) app.todayCats = pickCats(profile);
    // Lieblingskatzen aus dem Album kommen immer mit (ersetzen eine zufällige Gast-Katze)
    for (const f of profile.favs || []) {
      if (app.todayCats.includes(f)) continue;
      const i = app.todayCats.findIndex(n => n !== 'Biscat' && n !== 'Eva' && !(profile.favs || []).includes(n));
      if (i >= 0) app.todayCats[i] = f; else if (app.todayCats.length < 7) app.todayCats.push(f);
    }
    this.cats = app.todayCats.map((n) => this.makeCat(n));
    for (const n of walked) { const c = this.cats.find(x => x.name === n); if (c?.dog) c.fulfil('play', 0.6); }
    this.flapT = rand(300, 420);
    // Hinweise über Küche und Tür
    const kAnchor = new THREE.Object3D(); kAnchor.position.set(-6, 3.0, -5.6); this.scene.add(kAnchor);
    this.labels.push(app.labels.add(app.ui.signLabel('🍳', 'cafe.kitchen', () => this.goKitchen()), kAnchor));
    // Schild über der Küche, solange eingekauft werden muss
    const sAnchor = new THREE.Object3D(); sAnchor.position.set(-6, 4.6, -5.6); this.scene.add(sAnchor);
    this.shopSign = app.ui.signLabel('🛒', 'shop.please', () => say(t('shop.please') + ' ' + t('shop.goto')));
    this.shopSign.classList.add('shop-please'); this.shopSign.classList.remove('compact');
    this.labels.push(app.labels.add(this.shopSign, sAnchor));
    this.remindT = 45;
    const dAnchor = new THREE.Object3D(); dAnchor.position.set(ROOM.x0 + 0.3, 3.6, 4.2); this.scene.add(dAnchor);
    this.labels.push(app.labels.add(app.ui.signLabel('🚪', 'cafe.exit', () => this.goExit()), dAnchor));
    const rAnchor = new THREE.Object3D(); rAnchor.position.set(9.4, 3.2, READ.z - 0.2); this.scene.add(rAnchor);
    this.labels.push(app.labels.add(app.ui.signLabel('📖', 'cafe.read', () => this.goRead()), rAnchor));
    const kAnchor2 = new THREE.Object3D(); kAnchor2.position.set(-6.6, 1.7, 6.0); this.scene.add(kAnchor2);
    this.labels.push(app.labels.add(app.ui.signLabel('🍼', 'kit.title', () => this.goKitten(this.nursery.nextIndex())), kAnchor2));
    const ckAnchor = new THREE.Object3D(); ckAnchor.position.set(-2.4, 2.4, -5.0); this.scene.add(ckAnchor);
    this.labels.push(app.labels.add(app.ui.signLabel('🍲', 'cook.title', () => this.goCook()), ckAnchor));
    this.refreshSpecial();
    const deAnchor = new THREE.Object3D(); deAnchor.position.set(2.6, 2.0, 6.0); this.scene.add(deAnchor);
    this.labels.push(app.labels.add(app.ui.signLabel('🛋️', 'deco.title', () => this.goDecor()), deAnchor));
    if (this.festKind === 'easter') { const eAnchor = new THREE.Object3D(); eAnchor.position.set(7.4, 3.2, -5.9); this.scene.add(eAnchor); this.labels.push(app.labels.add(app.ui.signLabel('🐣', 'fest.eggs', () => { sfx.tap(); say(t(eggHunt(app.profile).found.length >= EGG_SPOTS.length ? 'fest.eggsall' : 'fest.eggsq')); }), eAnchor)); }
    if (this.festKind === 'xmas') { const aAnchor = new THREE.Object3D(); aAnchor.position.set(2.8, 3.4, ROOM.z0 + 0.3); this.scene.add(aAnchor); this.labels.push(app.labels.add(app.ui.signLabel('🎄', 'fest.advent', () => this.goAdvent()), aAnchor)); }
    // hüpfender Pfeil als Wegweiser
    this.hintEl = document.createElement('div'); this.hintEl.className = 'hint-arrow'; this.hintEl.innerHTML = '<span class="hint-inner">👇</span>';
    this.hintAnchor = new THREE.Object3D(); this.scene.add(this.hintAnchor);
    this.hintLabel = app.labels.add(this.hintEl, this.hintAnchor, 0);
    this.labels.push(this.hintLabel);
    this.tray = []; this.updateTrayVisual();
    this.guests = []; this.guestTimer = 1.2; this.trayGuest = null;
    this.applyDecor();
    this.rotEl = document.createElement('div'); this.rotEl.className = 'rot-btns';
    for (const [dir, ic] of [[1, '↺'], [-1, '↻']]) {
      const b = document.createElement('button'); b.className = 'round-btn rot'; b.textContent = ic;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.turn(dir); });
      this.rotEl.appendChild(b);
    }
    document.body.appendChild(this.rotEl);
    this.checkStock(true);
    this.saveT = 0;
  }

  makeCat(n, at0) {
    const app = this.app, profile = app.profile;
    const cat = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), (a, b) => this.grid.find(a, b));
    if (profile.cats[n]) Object.assign(cat.needs, profile.cats[n]);
    if (profile.collars?.[n]) cat.setCollar(profile.collars[n]);
    if (profile.catStyle?.[n]) cat.setStyle(profile.catStyle[n]);
    const p = at0 || this.wanderPoint() || new THREE.Vector3(-4, 0, 2);
    cat.position.set(p.x, 0, p.z);
    this.scene.add(cat.group);
    const tag = app.ui.catTag(cat, () => this.tapCat(cat));
    cat.tagLabel = app.labels.add(tag.el, cat.group, 1.35);
    this.labels.push(cat.tagLabel);
    cat.tag = tag;
    return cat;
  }

  // Katzenklappe: alle paar Minuten geht eine Katze raus und eine andere kommt rein.
  // Biscat und Eva bleiben immer, und wer gerade gestreichelt wird oder spielt, bleibt auch.
  updateFlap(dt) {
    this.flapPivot.rotation.x *= Math.max(0, 1 - dt * 3);
    this.flapT -= dt;
    if (this.flapT > 0 || this.swapping) return;
    const app = this.app;
    const c = this.cats.find(c => c.name !== 'Biscat' && c.name !== 'Eva' && !c.busy && !c.held && !c.perch && !c.goingPerch && !c.hop && !(this.readCat === c) && Date.now() - (c.lastCare || 0) > 60000);
    if (!c || app.ui.isOpen() || this.busy) { this.flapT = 30; return; }
    this.swapping = true;
    c.busy = true; c.leaving = true;   // auf dem Weg zur Klappe nicht mehr antippbar
    if (c.state === 'anim') { c.anim = null; c.animCb = null; c.state = 'idle'; }
    c.goTo(FLAP.x + 0.6, FLAP.z, () => {
      this.flapPivot.rotation.x = 1.1; sfx.pop();
      c.goTo(FLAP.x - 0.4, FLAP.z, () => {
        this.saveCats();
        this.scene.remove(c.group);
        c.tagLabel?.remove();
        this.cats = this.cats.filter(x => x !== c);
        const present = this.cats.map(x => x.name);
        const others = petPool(app.profile).filter(n => !present.includes(n) && n !== c.name);
        const n = others[Math.floor(Math.random() * others.length)];
        setTimeout(() => {
          if (app.current !== this) { this.swapping = false; return; }
          const nc = this.makeCat(n, new THREE.Vector3(FLAP.x - 0.3, 0, FLAP.z));
          nc.facing = nc.targetFacing = Math.PI / 2;
          this.flapPivot.rotation.x = -1.1; nc.voice();
          this.cats.push(nc);
          app.todayCats = this.cats.map(x => x.name);
          const p = this.wanderPoint(); if (p) nc.goTo(p.x, p.z, null, 1.4);
          app.ui.hudCats(this.cats, (k) => this.tapCat(k), true);
          this.swapping = false;
          this.flapT = rand(300, 420);
        }, 2500);
      }, 1.2);
    }, 1.4);
  }

  exit() {
    this.swapping = false;
    this.cats.forEach(c => { if (c.leaving) { c.leaving = false; c.busy = false; } });
    this.rotEl?.remove();
    this.cats.forEach(c => { c.perch = null; c.goingPerch = null; c.hop = null; c.perchY = 0; });
    if (this.reading) this.stopReading();
    this.saveCats();
    this.labels.forEach(l => l.remove()); this.labels = [];
    [...this.guests].forEach(g => this.removeGuest(g));
    this.cats.forEach(c => this.scene.remove(c.group)); this.cats = [];
    this.scene.remove(this.party.group);
    this.party.leader.body.remove(this.rod);
    this.tables.forEach(tb => tb.food.clear());
    this.particles.forEach(p => this.scene.remove(p.obj)); this.particles = [];
    this.app.ui.closeAll();
  }

  saveCats() {
    const p = this.app.profile;
    this.cats.forEach(c => { p.cats[c.name] = { ...c.needs }; });
    this.app.saveProfile();
  }

  // ---------- Antippen ----------
  onTap(hit) {
    if (this.busy) return;
    const o = hit.object;
    const ud = o ? collectUserData(o) : {};
    // Kätzchen zuerst: sie sind auch Cat-Modelle, haben aber ihr eigenes Pflege-Fenster
    if (ud.kitten !== undefined) return this.goKitten(ud.kitten === -1 ? this.nursery.nextIndex() : ud.kitten);
    if (ud.cat) return this.tapCat(ud.cat);
    const gp = ud.person && this.guests.find(g => g.person === ud.person);
    if (gp) return this.tapGuest(gp);
    const gt = ud.table !== undefined && this.guests.find(g => g.table === this.tables[ud.table]);
    if (gt) return this.tapGuest(gt);
    if (ud.advent) return this.goAdvent();
    if (ud.easterEgg !== undefined) return this.walk(EGG_SPOTS[ud.easterEgg][0], EGG_SPOTS[ud.easterEgg][2] - 0.8, () => this.findEgg(ud.easterEgg));
    if (ud.kitchen) return this.goKitchen();
    if (ud.reading) return this.goRead();
    if (ud.exit) return this.goExit();
    if (hit.point) {
      const x = clamp(hit.point.x, ROOM.x0 + 0.5, ROOM.x1 - 0.5), z = clamp(hit.point.z, ROOM.z0 + 0.5, ROOM.z1 - 0.3);
      this.walk(x, z);
      this.app.ui.tapMarker(hit.point);
    }
  }

  // Feste im Café: kleiner Christbaum und Adventskalender an der Rückwand
  refreshFest() {
    const f = festNow(this.app.profile);
    if (this.festKind === f) return;
    this.festKind = f;
    if (this.festGroup) { this.scene.remove(this.festGroup); this.festGroup = null; }
    if (!f) return;
    const g = new THREE.Group(); this.scene.add(g); this.festGroup = g;
    if (f === 'easter') {
      const tr = easterTree(1.0); at(tr, 7.4, 0, -5.9); g.add(tr);
      if (!this.festBlocked) { this.grid.blockCircle(7.4, -5.9, 0.8); this.festBlocked = true; }
      this.placeEggs();
      return;
    }
    const tr = xmasTree(0.9); at(tr, 7.4, 0, -5.9); g.add(tr);
    const board = adventBoard(); board.scale.setScalar(1.25); at(board, 2.8, 1.8, ROOM.z0 + 0.1); g.add(board);
    if (!this.festBlocked) { this.grid.blockCircle(7.4, -5.9, 0.8); this.festBlocked = true; }
  }

  // Ostereier suchen: die noch nicht gefundenen Eier liegen versteckt im Café
  placeEggs() {
    if (!this.festGroup) return;
    const hunt = eggHunt(this.app.profile);
    this.eggs?.forEach(e => e?.parent?.remove(e));
    this.eggs = EGG_SPOTS.map(([x, y, z], i) => {
      if (hunt.found.includes(i)) return null;
      const e = easterEgg(['#ffb3c6', '#ffe27a', '#a8dc9a', '#9fd3f0', '#d7b8f3'][i], 1.6); at(e, x, y, z);
      e.traverse(o => { if (o.isMesh) o.userData.easterEgg = i; });
      this.festGroup.add(e); return e;
    });
  }

  findEgg(i) {
    const p = this.app.profile, hunt = eggHunt(p);
    if (hunt.found.includes(i)) return;
    hunt.found.push(i);
    const e = this.eggs?.[i]; if (e) { e.parent?.remove(e); this.eggs[i] = null; }
    sfx.pop(); say(String(hunt.found.length));
    const L = this.party.leader;
    if (hunt.found.length === EGG_SPOTS.length) {
      p.coins += 1; this.app.ui.setCoins(p.coins); this.app.ui.flyCoins?.(1);
      this.app.ui.bubble(L.group, '🐣', 'fest.eggsall', 3); sfx.chime();
      setTimeout(() => say(t('fest.eggsall')), 700);
    } else this.app.ui.bubble(L.group, '🥚', 'fest.egg', 1.6);
    this.app.saveProfile();
  }

  // selbst eingerichtete Sachen (Bild, Körbchen, Lichterkette)
  refreshDeco() {
    if (this.decoGroup) this.scene.remove(this.decoGroup);
    this.decoGroup = buildDeco(this.app.profile.cafeDeco || {}, ROOM.z0); this.scene.add(this.decoGroup);
    if (this.decoGroup.userData.bed && !this.bedBlocked) { this.grid.blockCircle(2.6, 6.0, 0.8); this.bedBlocked = true; }
  }

  goKitten(i) {
    sfx.tap();
    this.walk(-6.6 + 1.6, 6.0 - 0.6, () => { this.party.leader.faceTowards(-6.6, 6.0); this.nursery.open(i); });
  }

  goDecor() {
    sfx.tap();
    openDecor(this.app, () => this.refreshDeco());
  }

  goAdvent() {
    sfx.tap();
    this.walk(2.8, ROOM.z0 + 1.6, () => { this.party.leader.faceTowards(2.8, ROOM.z0); openAdvent(this.app); });
  }

  walk(x, z, cb) {
    const L = this.party.leader;
    L.walkTo(this.grid.find(L.position, new THREE.Vector3(x, 0, z)), cb);
  }

  goExit() {
    sfx.tap();
    this.walk(DOOR_SPOT.x, DOOR_SPOT.z, () => { this.doorOpen = true; sfx.bell(); setTimeout(() => this.app.go('street', 'cafe'), 450); });
  }

  // Kochen mit der Ernte: das Tagesgericht steht danach auf der Theke
  goCook() {
    sfx.tap();
    this.walk(KITCHEN_SPOT.x + 1.4, KITCHEN_SPOT.z, () => {
      this.party.leader.faceTowards(KITCHEN_SPOT.x + 1.4, -8);
      openCook(this.app, () => { planDone(this.app, 'cook'); this.refreshSpecial(); });
    });
  }

  refreshSpecial() {
    if (this.specialSp) { this.scene.remove(this.specialSp); this.specialSp = null; }
    const sp = this.app.profile?.special;
    if (!sp || !(sp.n > 0)) return;
    const r = RECIPES.find(x => x.id === sp.id); if (!r) return;
    this.specialSp = iconSprite(r.icon, 0.8); this.specialSp.position.set(-4.4, 1.7, -5.0); this.scene.add(this.specialSp);
  }

  goKitchen() {
    sfx.tap();
    this.walk(KITCHEN_SPOT.x, KITCHEN_SPOT.z, () => {
      const L = this.party.leader; L.faceTowards(KITCHEN_SPOT.x, -8);
      if (this.tray.length) return;
      if (this.app.profile.basket) return this.unpackBasket();
      const g = this.guests.find(x => x.state === 'waiting');
      if (!g) {
        if (this.app.profile.shopping) { this.app.ui.bubble(L.group, '📝', 'shop.empty', 2.6); say(t('shop.empty')); return; }
        this.app.ui.bubble(L.group, '🙂', 'cafe.wait', 2.2);
        chat(t('cafe.wait'));
        return;
      }
      this.app.ui.openKitchen(g.order, (items) => {
        this.tray = items; this.trayGuest = g;
        this.updateTrayVisual();
        g.bubbleEl?.classList.add('ready');
        // Hinweis: zum Gast bringen
        this.walk(g.table.serve.x, g.table.serve.z, () => this.tapGuest(g));
      });
    });
  }

  // Korb in der Küche auspacken: jetzt ist der Vorrat wieder voll
  unpackBasket() {
    const p = this.app.profile, L = this.party.leader;
    p.stock = p.basket; p.basket = null;
    this.app.saveProfile();
    L.setBasket(false);
    sfx.coin && sfx.coin(2);
    this.app.ui.bubble(L.group, '🧺', 'shop.unpacked', 3);
    chat(t('shop.unpacked'));
    this.app.ui.shoppingHud(null);
  }

  updateTrayVisual() {
    const L = this.party.leader;
    L.trayItems.clear();
    this.tray.forEach((id, i) => {
      const item = MENU.find(m => m.id === id);
      const sp = iconSprite(item.icon, 0.5);
      const n = this.tray.length;
      sp.position.set((i - (n - 1) / 2) * 0.32, 0, (i % 2) * 0.1);
      L.trayItems.add(sp);
    });
    L.setPose(this.tray.length ? 'tray' : 'stand');
  }

  tapGuest(g) {
    if (!g) return;
    if (g.state === 'waiting' && this.tray.length && this.trayGuest === g) {
      this.walk(g.table.serve.x, g.table.serve.z, () => this.deliver(g));
    } else if (g.state === 'waiting') {
      sfx.tap();
      say(this.orderSentence(g.order));
      g.person.wave(1);
    }
  }

  orderSentence(order) {
    const low = (id, w) => getLang() === 'de' || /crepes|pancakes/.test(id) ? w : w.charAt(0).toLowerCase() + w.slice(1);
    const word = (id) => has('acc.' + id) ? t('acc.' + id) : low(id, t('item.' + id));
    // Spanisch/Französisch: Mehrzahl mit eigener Form ("dos zumos", "deux jus")
    const parts = order.map(o => o.qty > 1 && has('plur.' + o.id) ? t('num.' + o.qty) + ' ' + t('plur.' + o.id) : o.qty > 1
      ? (has('cafe.qtyTpl') ? fill('cafe.qtyTpl', { n: t('num.' + o.qty), item: word(o.id) }) : t('num.' + o.qty) + ' ' + word(o.id))
      : word(o.id));
    const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' ' + t('cafe.and') + ' ' + parts[parts.length - 1] : parts[0];
    return fill('cafe.orderTpl', { list });
  }

  // ---------- Gäste ----------
  // Vorrat: nach 1 bis 3 Gästen muss eingekauft werden.
  checkStock(entering = false) {
    const p = this.app.profile;
    if (p.stock === undefined) p.stock = 1 + Math.floor(Math.random() * 3);
    // nie ganz festhängen: wartet der Einkauf sehr lange (30 Min.), kommt trotzdem ein Gast
    if (entering && p.stock <= 0 && p.shopping && !p.basket && Date.now() - (p.shoppingAt || 0) > 30 * 60000) {
      p.stock = 1; p.shoppingAt = Date.now(); this.app.saveProfile();
    }
    if (p.stock <= 0 && !p.shopping && !p.basket && !this.guests.length) {
      p.shopping = makeShoppingList(p.level); p.shoppingAt = Date.now();
      this.app.saveProfile();
      this.app.ui.shoppingHud(p.shopping);
      const L = this.party.leader;
      setTimeout(() => { this.app.ui.bubble(L.group, '📝', 'shop.empty', 3); say(t('shop.empty')); }, entering ? 1200 : 300);
    }
  }

  maxGuests() { return 2; }

  spawnGuest() {
    const p = this.app.profile;
    if (p.stock <= 0) return;
    const free = this.tables.filter(tb => !this.guests.some(g => g.table === tb));
    if (!free.length) return;
    p.stock -= 1; this.app.saveProfile();
    // manchmal kommt jemand aus der Familie (Figuren der anderen Spielstände) zu Besuch
    const here = this.guests.map(g => g.person.family?.key);
    const fam = familyPeople(this.app).filter(f => !here.includes(f.key));
    let person, age;
    if (fam.length && Math.random() < 0.4) {
      const fp = pick(fam); person = makePerson(fp); age = fp.age;
    } else {
      const look = pick(['woman', 'man', 'grandma', 'grandpa', 'girl', 'boy', 'girl2', 'boy2']);
      age = /girl|boy/.test(look) ? 'child' : 'adult';
      person = new Person({ look, age, colors: randomColors() });
    }
    person.position.copy(DOOR_SPOT); person.position.x -= 0.5;
    this.scene.add(person.group);
    const table = pick(free);
    const chair = table.chairs[0];
    const g = { person, table, chair, age, state: 'enter', order: this.makeOrder() };
    this.guests.push(g);
    sfx.bell();
    person.walkTo(this.grid.find(person.position, new THREE.Vector3(chair.x + 0.2, 0, chair.z + 0.9)), () => {
      person.walkTo([new THREE.Vector3(chair.x, 0, chair.z)], () => {
        person.targetFacing = chair.face; person.setPose('sit'); person.sitHeight = 0.68;
        g.state = 'waiting';
        g.bubbleEl = this.app.ui.orderBubble(g.order, () => this.tapGuest(g));
        g.bubble = this.app.labels.add(g.bubbleEl, person.group, age === 'child' ? 2.0 : 2.6);
        setTimeout(() => { if (this.guests.includes(g) && !this.app.ui.isOpen()) say((person.family?.name ? person.family.name + ': ' : '') + t('cafe.hello') + ' ' + this.orderSentence(g.order)); }, 400);
      });
    });
  }

  makeOrder() {
    const big = this.app.profile.level === 'big';
    const drinks = MENU.filter(m => m.kind === 'drink'), foods = MENU.filter(m => m.kind === 'food');
    const order = [];
    if (!big) {
      // Leicht: meist zwei Sachen (eine kleine Plusaufgabe wie 1 + 2 oder 2 + 3), manchmal eine Sache mehrmals
      if (Math.random() < 0.25) { const it = pick(MENU); order.push({ id: it.id, qty: it.kind === 'food' ? pick([1, 2]) : pick([2, 3]) }); }
      else { order.push({ id: pick(drinks).id, qty: pick([1, 1, 2, 3]) }); order.push({ id: pick(foods).id, qty: pick([1, 1, 2]) }); }
    } else {
      const n = pick([2, 2, 3]);
      const d = pick(drinks), f = pick(foods);
      order.push({ id: d.id, qty: Math.random() < 0.5 ? 2 : 1 });
      order.push({ id: f.id, qty: 1 });
      if (n === 3) { let f2 = pick(foods); while (f2.id === f.id) f2 = pick(foods); order.push({ id: f2.id, qty: 1 }); }
    }
    return order;
  }

  deliver(g) {
    if (!g || g.state !== 'waiting' || this.trayGuest !== g) return;
    g.state = 'eating';
    g.bubble?.remove(); g.bubble = null;
    const items = this.tray.slice();
    this.tray = []; this.trayGuest = null; this.updateTrayVisual();
    sfx.pop();
    const L = this.party.leader; L.faceTowards(g.table.x, g.table.z);
    // Essen auf den Tisch
    const food = g.table.food; food.clear();
    items.forEach((id, i) => {
      const sp = iconSprite(MENU.find(m => m.id === id).icon, 0.7);
      sp.position.set((i - (items.length - 1) / 2) * 0.55, 0, 0.2);
      food.add(sp);
    });
    g.person.jump();
    this.hearts(g.person.position, 3);
    let k = 0;
    const eatNext = () => {
      if (!this.guests.includes(g)) return;
      if (k < food.children.length) {
        const sp = food.children[k++];
        sfx.munch();
        const start = performance.now();
        const shrink = () => { const p = (performance.now() - start) / 700; sp.scale.setScalar(0.7 * Math.max(0, 1 - p)); if (p < 1) requestAnimationFrame(shrink); };
        shrink();
        setTimeout(eatNext, 1100);
      } else {
        food.clear();
        this.app.ui.bubble(g.person.group, '😋', 'cafe.thanks', 2.2);
        chat(t('cafe.thanks'));
        g.person.wave(1.5);
        g.state = 'readyToPay';
      }
    };
    setTimeout(eatNext, 900);
  }

  // Kasse erst öffnen, wenn gerade kein anderes Fenster offen ist
  pay(g) {
    if (!this.guests.includes(g)) return;
    g.state = 'paying';
    this.app.ui.openPay(g.order, this.app.profile.level, (coins) => {
      this.app.profile.coins += coins;
      this.app.profile.served += 1;
      // Tagesgericht: der Gast bekommt eine Portion dazu und gibt eine Münze extra
      const sp = this.app.profile.special;
      if (sp?.n > 0) {
        sp.n--; this.app.profile.coins += 1; this.app.ui.flyCoins?.(1);
        const r = RECIPES.find(x => x.id === sp.id);
        if (r) this.app.ui.bubble(g.person.group, r.icon, 'cook.yum', 2.4);
        this.refreshSpecial();
      }
      planDone(this.app, 'serve');
      this.app.saveProfile();
      this.app.ui.setCoins(this.app.profile.coins);
      this.guestToCats(g);
    });
  }

  guestToCats(g) {
    if (!this.guests.includes(g)) return;
    g.state = 'cats';
    const p = g.person;
    p.setPose('stand');
    const cat = pick(this.cats.filter(c => !c.held && !c.busy)) || this.cats[0];
    const target = new THREE.Vector3(cat.position.x + 0.9, 0, cat.position.z + 0.6);
    p.walkTo(this.grid.find(p.position, target), () => {
      if (!this.guests.includes(g)) return;
      p.faceTowards(cat.position.x, cat.position.z);
      if (!cat.busy && !cat.held) { cat.faceTowards(p.position.x, p.position.z); cat.play('sit', 3); }
      p.wave(2.5);
      if (!cat?.dog) sfx.purr(2.5);
      cat.fulfil('cuddle', 0.4);
      this.hearts(cat.position, 4);
      setTimeout(() => this.guestLeave(g), 3000);
    });
  }

  guestLeave(g) {
    if (!this.guests.includes(g)) return;
    g.state = 'leaving';
    this.app.ui.bubble(g.person.group, '👋', 'cafe.bye', 1.8);
    g.person.walkTo(this.grid.find(g.person.position, DOOR_SPOT), () => {
      sfx.bell();
      this.removeGuest(g);
      this.guestTimer = rand(3, 6);
      this.checkStock();
    });
  }

  removeGuest(g) {
    if (!g) return;
    g.bubble?.remove();
    this.scene.remove(g.person.group);
    g.table.food.clear();
    if (this.trayGuest === g) this.trayGuest = null;
    this.guests = this.guests.filter(x => x !== g);
  }

  // ---------- Katzen ----------
  wanderPoint() {
    for (let i = 0; i < 20; i++) {
      const A = Math.random() < 0.25 ? TREE_AREA : CAT_AREA;
      const x = rand(A.x0, A.x1), z = rand(A.z0, A.z1);
      if (this.grid.free(x, z)) return new THREE.Vector3(x, 0, z);
    }
    return null;
  }

  // Katze an die Leine nehmen (eine pro Figur) oder wieder losmachen
  toggleLeash(cat) {
    const app = this.app;
    app.leash = app.leash || [];
    if (app.leash.includes(cat.name)) {
      app.leash = app.leash.filter(n => n !== cat.name);
      sfx.pop(); chat(t('cat.free').replace('{name}', cat.name));
    } else {
      if (app.leash.length >= this.party.members.length) app.leash.shift();
      app.leash.push(cat.name);
      if (cat.state === 'anim') { cat.anim = null; cat.animCb = null; cat.state = 'idle'; }
      if (cat.perch) this.leavePerch(cat);
      cat.voice(); chat(t('cat.comes').replace('{name}', cat.name));
      this.hearts(cat.position, 3);
    }
    app.leashObj?.dispose();
    const cats = app.leash.map(n => this.cats.find(c => c.name === n)).filter(Boolean);
    app.leashObj = cats.length ? new Leash(this.scene, app, cats) : null;
  }

  tapCat(cat) {
    if (this.busy || cat.leaving) return;
    if (cat.perch && !cat.hop) { cat.animCb = null; cat.anim = null; cat.state = 'idle'; this.leavePerch(cat); }
    cat.voice();
    const h = cat.happiness();
    const w = cat.wish();
    // gesprochen wird nur der Wunsch der Katze (Lukas); wie froh sie ist, sieht man an den Herzen
    if (w) {
      const k = w === 'play' ? 'ball' : w;
      say(`${cat.name} ${t('cat.wants')} ${has('catw.' + k) ? t('catw.' + k) : t('cat.' + k)}.`);
    } else chat(`${cat.name} ${t('cat.is')} ${t('cat.happy' + h)}.`);
    this.app.ui.catMenu(cat, (action) => this.catAction(cat, action));
  }

  catAction(cat, action) {
    if (action === 'walk') return this.toggleLeash(cat);
    cat.lastCare = Date.now();
    cat.leashPause = true;   // während Füttern/Spielen/Kuscheln zieht die Leine nicht
    if (cat.perch) { this.leavePerch(cat, () => this.catAction(cat, action)); return; }
    const L = this.party.leader;
    this.busy = true; cat.busy = true;
    const done = (need) => {
      cat.fulfil(need);
      planDone(this.app, need === 'play' ? 'pet' : need === 'cuddle' ? 'cuddle' : 'feed');
      this.hearts(cat.position, cat.happiness() === 3 ? 8 : 4);
      if (cat.happiness() === 3) { sfx.purr(3); this.app.ui.flashCatTag(cat); this.giveSticker(cat); }
      else sfx.chime();
      this.busy = false; cat.busy = !!cat.leashed; cat.leashPause = false;
      this.app.ui.refreshCatTag(cat);
      this.saveCats();
    };
    if (action === 'food' || action === 'water') {
      const bowl = action === 'food' ? this.foodBowl : this.waterBowl;
      this.walk(bowl.position.x, -5.3, () => {
        L.faceTowards(bowl.position.x, -7);
        L.jump(); sfx.pop();
        bowl.fill.visible = true;
        cat.goTo(bowl.position.x, -5.6, () => {
          cat.faceTowards(bowl.position.x, -7);
          cat.play('eat', 3, () => { bowl.fill.visible = false; done(action); });
          sfx.munch(); setTimeout(() => sfx.munch(), 1200);
        }, 2.6);
      });
    } else if (action === 'ball') {
      const near = new THREE.Vector3(cat.position.x + 1.2, 0, cat.position.z + 1.0);
      this.walk(near.x, near.z, () => {
        L.faceTowards(cat.position.x, cat.position.z);
        this.throwBall(L.position, cat, 0, () => { this.ball.visible = false; done('play'); });
      });
    } else if (action === 'rod') {
      this.walk(cat.position.x + 1.3, cat.position.z + 0.8, () => {
        L.faceTowards(cat.position.x, cat.position.z);
        this.rod.visible = true; L.setPose('hold');
        cat.faceTowards(L.position.x, L.position.z);
        this.rodT = 0; this.rodCat = cat;
        cat.play('pounce', 3.2, () => { this.rod.visible = false; this.rodCat = null; L.setPose(this.tray.length ? 'tray' : 'stand'); done('play'); });
      });
    } else if (action === 'treat') {
      const p = this.app.profile;
      this.walk(cat.position.x + 1.0, cat.position.z + 0.6, () => {
        L.faceTowards(cat.position.x, cat.position.z); L.setPose('hold');
        cat.faceTowards(L.position.x, L.position.z);
        p.treats = Math.max(0, (p.treats || 0) - 1); this.app.saveProfile();
        sfx.munch();
        cat.play('eat', 2, () => { L.setPose(this.tray.length ? 'tray' : 'stand'); cat.fulfil('cuddle', 0.5); done('food'); });
      });
    } else if (action === 'cuddle') {
      this.walk(SOFA.x + 1.3, SOFA.z, () => {
        L.walkTo([new THREE.Vector3(SOFA.x + 0.2, 0, SOFA.z)], () => {
          L.targetFacing = Math.PI / 2; L.setPose('sit'); L.sitHeight = 0.72;
          cat.goTo(SOFA.x + 1.3, SOFA.z, () => {
            cat.held = true; cat.heldBy = L;
            cat.voice(); sfx.purr(4);
            this.cuddleT = 4.2;
            this.cuddleCat = cat;
          }, 2.4);
        });
      });
      this.cuddleDone = () => {
        cat.held = false; cat.heldBy = null; this.cuddleCat = null;
        cat.position.set(SOFA.x + 1.4, 0, SOFA.z + 0.6);
        L.setPose(this.tray.length ? 'tray' : 'stand');
        L.walkTo([new THREE.Vector3(SOFA.x + 1.3, 0, SOFA.z)]);
        done('cuddle');
      };
    }
  }

  giveSticker(cat) {
    const p = this.app.profile;
    p.stickers = p.stickers || [];
    if (p.stickers.includes(cat.name)) return;
    p.stickers.push(cat.name);
    this.app.saveProfile();
    setTimeout(() => this.app.ui.newSticker(cat.name), 900);
  }

  throwBall(from, cat, n, cb) {
    const ball = this.ball;
    ball.visible = true;
    const start = new THREE.Vector3(from.x, 1.2, from.z);
    let target = this.wanderPoint() || new THREE.Vector3(-4, 0, 2);
    const t0 = performance.now(), dur = 900;
    sfx.boing();
    const fly = () => {
      const p = Math.min(1, (performance.now() - t0) / dur);
      ball.position.lerpVectors(start, new THREE.Vector3(target.x, 0.2, target.z), p);
      ball.position.y += Math.sin(p * Math.PI) * 2.0;
      ball.rotation.x += 0.2;
      if (p < 1) requestAnimationFrame(fly);
    };
    fly();
    cat.goTo(target.x, target.z, () => {
      cat.play('pounce', 1.2, () => {
        if (n < 1) this.throwBall(this.party.leader.position, cat, n + 1, cb); else cb();
      });
    }, 3.2);
  }

  hearts(pos, n = 4) {
    for (let i = 0; i < n; i++) {
      const sp = iconSprite(Math.random() < 0.8 ? '💖' : '✨', 0.45);
      sp.position.set(pos.x + rand(-0.5, 0.5), 1.0 + rand(0, 0.5), pos.z + rand(-0.3, 0.3));
      this.scene.add(sp);
      this.particles.push({ obj: sp, life: 1.6 + rand(0, 0.6), vy: rand(0.8, 1.4), delay: i * 0.12 });
    }
  }

  update(dt, time) {
    this.nursery?.update(dt, time);
    // Erinnerung ans Einkaufen: Schild über der Küche und ab und zu ein Hinweis
    const needShop = !!(this.app.profile.shopping && !this.app.profile.basket);
    if (this.shopSign) this.shopSign.style.display = needShop ? '' : 'none';
    if (needShop && !this.guests.length) {
      this.remindT -= dt;
      if (this.remindT <= 0 && !this.app.ui.isOpen() && !this.busy) {
        this.remindT = 60;
        this.app.ui.bubble(this.party.leader.group, '🛒', 'shop.please', 3);
        chat(t('shop.please'));
      }
    }
    this.party.update(dt, time);
    this.doorPivot.rotation.y += ((this.doorOpen ? -1.3 : 0) - this.doorPivot.rotation.y) * clamp(dt * 6, 0, 1);
    this.updateFlap(dt);
    // Gäste
    this.guests.forEach(g => g.person.update(dt, time));
    const seated = this.guests.every(g => g.state !== 'enter');
    if (this.guests.length < this.maxGuests() && seated) {
      this.guestTimer -= dt;
      if (this.guestTimer <= 0) { this.spawnGuest(); this.guestTimer = rand(8, 14); }
    }
    for (const g of this.guests) if (g.state === 'readyToPay' && !this.app.ui.isOpen() && !this.busy) { this.pay(g); break; }
    // Katzen
    for (const c of this.cats) {
      c.update(dt, time, () => this.wanderPoint());
      if (c.held && c.heldBy) {
        const L = c.heldBy; const a = L.facing;
        c.group.position.set(L.position.x + Math.sin(a) * 0.5, 0.55 + 0.25 * L.scale, L.position.z + Math.cos(a) * 0.5);
        c.group.rotation.y = a + Math.PI / 2;
      } else c.group.position.y = c.perchY || 0;
    }
    if (this.cuddleCat) {
      this.cuddleT -= dt;
      if (Math.random() < dt * 3) this.hearts(this.cuddleCat.position, 1);
      if (this.cuddleT <= 0) this.cuddleDone();
    }
    // Mausangel
    if (this.rodCat) {
      this.rodT += dt;
      this.rodMouse.position.set(Math.sin(this.rodT * 5) * 0.4, -0.6 + Math.abs(Math.sin(this.rodT * 3.3)) * 0.4, 1.3);
      const pts = [new THREE.Vector3(0, 0.95, 1.25), this.rodMouse.position.clone().add(new THREE.Vector3(0, 0.12, 0))];
      this.rodString.geometry.setFromPoints(pts);
    }
    // Herzen
    this.particles = this.particles.filter(p => {
      if (p.delay > 0) { p.delay -= dt; p.obj.visible = false; return true; }
      p.obj.visible = true;
      p.life -= dt; p.obj.position.y += p.vy * dt;
      p.obj.material.opacity = Math.min(1, p.life);
      if (p.life <= 0) { this.scene.remove(p.obj); return false; }
      return true;
    });
    // Wegweiser
    if (this.hintEl) {
      const L = this.party.leader;
      const g = this.tray.length ? this.trayGuest : this.guests.find(x => x.state === 'waiting');
      let show = false;
      if (this.app.profile.basket && !this.busy && !this.app.ui.isOpen() && L.position.distanceTo(KITCHEN_SPOT) > 0.8) {
        this.hintAnchor.position.set(-6, 1.5, -5.0); show = true; // Korb in die Küche bringen
      } else if (g && g.state === 'waiting' && !this.busy && !this.reading && !this.app.ui.isOpen()) {
        if (!this.tray.length && L.position.distanceTo(KITCHEN_SPOT) > 0.8) { this.hintAnchor.position.set(-6, 1.5, -5.0); show = true; }
        else if (this.tray.length && !L.moving) { g.person.group.getWorldPosition(this.hintAnchor.position); this.hintAnchor.position.y = 0.6; this.hintAnchor.position.x -= 0.9; show = true; }
      }
      this.hintEl.style.display = show ? '' : 'none';
    }
    // Glücks-Anzeige ab und zu auffrischen, Spielstand sichern
    this.tagT = (this.tagT || 0) + dt;
    if (this.tagT > 1) { this.tagT = 0; this.cats.forEach(c => this.app.ui.refreshCatTag(c)); }
    this.saveT += dt;
    if (this.saveT > 15) { this.saveT = 0; this.saveCats(); }
    this.updatePerches(dt);
    this.updateCamera(dt);
  }

  // ---------- Kamera: drehbar, Wände klappen weg ----------
  rotate(dx) {
    this.yawTarget = clamp(this.yawTarget - dx * 0.006, -1.25, 1.65);
  }
  turn(dir) { this.yawTarget = clamp(this.yawTarget + dir * 0.6, -1.25, 1.65); sfx.tap(); }

  updateCamera(dt) {
    const aspect = this.camera.aspect;
    const portrait = aspect < 0.85;
    // Hochkant: von der Seite schauen, dann passt der lange Raum besser
    if (portrait !== this.wasPortrait) { this.wasPortrait = portrait; this.yawTarget = portrait ? Math.PI / 2 : 0; this.yaw = this.yawTarget; }
    this.yaw += (this.yawTarget - this.yaw) * clamp(dt * 6, 0, 1);
    const ya = this.yaw;
    // Wie breit der Raum gerade auf dem Bild wirkt
    const span = Math.abs(Math.cos(ya)) * 20 + Math.abs(Math.sin(ya)) * 14;
    const baseK = aspect < 0.8 ? 2.3 : aspect < 1.2 ? 1.7 : aspect < 1.5 ? 1.32 : aspect > 1.9 ? 1.08 : 1.15;
    const k = Math.max(baseK * span / 20, portrait ? 1.8 : 1.0);
    this.camera.position.set(Math.sin(ya) * 13.5 * k, 14.5 * k, -0.3 + Math.cos(ya) * 13.5 * k);
    this.camera.lookAt(0, 0.5, -0.3);
    // Seitenwand ausblenden, wenn die Kamera dahinter steht
    const cx = this.camera.position.x;
    const showL = cx > -7, showR = cx < 7;
    if (showL !== this.showL) { this.showL = showL; this.wallL.forEach(o => { o.visible = showL; }); }
    if (showR !== this.showR) { this.showR = showR; this.wallR.forEach(o => { o.visible = showR; }); }
  }

  collectWalls() {
    this.wallL = []; this.wallR = [];
    for (const o of this.scene.children) {
      if (!o.isMesh && o !== this.doorPivot) continue;
      if (o.position.x <= ROOM.x0 + 0.4) this.wallL.push(o);
      else if (o.position.x >= ROOM.x1 - 0.3) this.wallR.push(o);
    }
  }

  // ---------- Katzen klettern auf den Kratzbaum ----------
  perchSpots() {
    if (this._spots && this._spotsTree === !!this.decor?.tree) return this._spots;
    this._spotsTree = !!this.decor?.tree;
    const spots = this._spots = [
      { base: new THREE.Vector3(TREE.x - 1.5, 0, TREE.z - 0.9), at: new THREE.Vector3(TREE.x, 1.58, TREE.z), face: 0.2 },
      { base: new THREE.Vector3(TREE.x + 1.9, 0, TREE.z - 0.6), at: new THREE.Vector3(TREE.x + 1.2, 2.72, TREE.z + 0.6), face: -0.3 },
    ];
    if (this.decor?.tree) {
      spots.push({ base: new THREE.Vector3(-0.2, 0, -3.0), at: new THREE.Vector3(-1.0, 3.05, -3.8), face: 0.3 });
      spots.push({ base: new THREE.Vector3(0.0, 0, -3.4), at: new THREE.Vector3(-0.55, 1.15, -3.7), face: 0.5 });
    }
    return spots;
  }

  updatePerches(dt) {
    this.perchT = (this.perchT ?? 6) - dt;
    if (this.perchT <= 0) {
      this.perchT = rand(7, 14);
      const spots = this.perchSpots().filter(sp => !this.cats.some(c => c.perch === sp || c.goingPerch === sp));
      const cat = pick(this.cats.filter(c => !c.dog && !c.busy && !c.held && !c.perch && !c.goingPerch && c.state !== 'walk'));
      if (cat && spots.length && this.cats.filter(c => c.perch).length < 3) {
        const sp = pick(spots);
        cat.goTo(sp.base.x, sp.base.z, () => {
          if (cat.goingPerch !== sp) return;
          cat.goingPerch = null;
          if (cat.busy || cat.held) return;
          cat.perch = sp; cat.busy = true;
          cat.hop = { from: cat.position.clone(), to: sp.at.clone(), t: 0, up: true };
          cat.faceTowards(sp.at.x, sp.at.z);
        }, 1.8);
        if (cat.state === 'walk') cat.goingPerch = sp;
      }
    }
    for (const c of this.cats) {
      if (c.hop) {
        const h = c.hop; h.t += dt / 0.7;
        const p = Math.min(1, h.t);
        c.position.x = h.from.x + (h.to.x - h.from.x) * p;
        c.position.z = h.from.z + (h.to.z - h.from.z) * p;
        c.perchY = h.from.y + (h.to.y - h.from.y) * p + Math.sin(p * Math.PI) * 0.9;
        if (p >= 1) {
          c.hop = null; c.perchY = h.to.y;
          if (h.up) {
            c.targetFacing = c.perch.face;
            c.play(Math.random() < 0.5 ? 'sleep' : 'sit', rand(10, 20), () => this.leavePerch(c));
            c.voice();
          } else { c.perch = null; c.busy = false; c.perchY = 0; c.stateT = rand(1, 3); }
        }
      }
    }
  }

  leavePerch(c, cb) {
    if (c.hop && !c.hop.up) { if (cb) setTimeout(cb, 750); return; }
    if (!c.perch) { cb && cb(); return; }
    c.anim = null; c.animCb = null; c.state = 'idle';
    const sp = c.perch;
    c.hop = { from: new THREE.Vector3(c.position.x, c.perchY || 0, c.position.z), to: new THREE.Vector3(sp.base.x, 0, sp.base.z), t: 0, up: false };
    if (cb) setTimeout(cb, 750);
  }
}

// Einkaufszettel: leicht 2 Sachen, für Große 3 Sachen mit Mengen
export function makeShoppingList(level) {
  const pool = GROCERY.slice();
  const n = level === 'big' ? 3 : 2;
  const list = [];
  for (let i = 0; i < n; i++) {
    const it = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    list.push({ id: it.id, qty: level === 'big' ? 1 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2) });
  }
  return list;
}

// Welche Katzen heute im Café sind
export function pickCats(profile) {
  const names = ['Biscat', 'Eva'];
  for (const f of profile.favs || []) if (!names.includes(f) && names.length < 5) names.push(f);
  const others = petPool(profile).filter(n => !names.includes(n));
  const total = 2 + (Math.random() < 0.5 ? 4 : 5);
  while (names.length < total && others.length) names.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  return names;
}

function collectUserData(o) {
  const out = {};
  for (let p = o; p; p = p.parent) for (const k in p.userData) if (!(k in out)) out[k] = p.userData[k];
  return out;
}
export { NEEDS, PRICE };
