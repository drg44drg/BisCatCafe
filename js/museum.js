// Museum: ein sehr großer Saal mit sieben Stationen, jede mit einem kleinen Spiel und einem Stern.
// Gemäldegalerie (Bild finden), Dino-Skelett (Knochen ausgraben), Ägypten (Bilderschrift nachlegen),
// Ritter (eigenes Wappen), Eisenbahn (Kohle schaufeln, Runden zählen), Raumfahrt (Countdown, Rakete),
// Erfinder-Ecke (Zahnräder einsetzen, die Maschine läuft). Nichts kann misslingen.
// Galerie: vorerst selbst gemalte Bilder und die eigenen Bilder aus dem Malraum. Gemeinfreie Gemälde
// kommen erst dazu, wenn es Bilddateien mit ausdrücklicher PD/CC0-Freigabe gibt (Quelle in QUELLEN.md).
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, pick, iconSprite, signTexture } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw } from './i18n.js';
import { SportHall } from './sport.js';
import { loadPaintings } from './atelier.js';

const ease = (k) => k * k * (3 - 2 * k);
export const MUSEUM_ROOM = { x0: -22, x1: 22, z0: -10, z1: 10 };
const GAL = { x: -12, z: -9.7 };      // Bilder an der hinteren Wand
const DINO = { x: 1, z: -5.5 };
const EGYPT = { x: 15, z: -6.5 };
const KNIGHT = { x: 20, z: 3 };
const TRAIN = { x: 11, z: 6 };
const SPACE = { x: -2, z: 6.2 };
const INVENT = { x: -15, z: 6.5 };

// Bilder der Galerie: selbst gemalt (Canvas), jedes mit einem Motiv zum Suchen
const PICS = [
  { id: 'cat', icon: '🐱', bg: '#f6d9a8' }, { id: 'boat', icon: '⛵', bg: '#bfe3f6' }, { id: 'flower', icon: '🌻', bg: '#d8efc4' },
  { id: 'house', icon: '🏠', bg: '#f3d6e4' }, { id: 'fish', icon: '🐟', bg: '#c9e8f0' }, { id: 'tree', icon: '🌳', bg: '#e6efc8' },
];
const GLYPHS = ['🐈', '🦅', '👁️', '🌊', '☀️', '🪲'];
const SHIELD_COLS = ['#e8463c', '#3c8ce8', '#45b860', '#ffc93c'];
const SHIELD_ANIMALS = ['🦁', '🐉', '🦅', '🐈'];

function pictureTexture(p) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = p.bg; g.fillRect(0, 0, 256, 200);
  // ein paar weiche Pinselstriche als Hintergrund
  for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.1})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 200, 30 + Math.random() * 40, 10 + Math.random() * 14, Math.random() * 3, 0, 7); g.fill(); }
  g.font = '140px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(p.icon, 128, 104);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}

export class Museum extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#efe8da', '#e2d8c4'], accent: '#8a7a5a', street: 'museum', room: MUSEUM_ROOM, doorZ: 0 });
    this.prefix = 'mu.';
    this.helloKey = 'mu.hello';
    this.planId = 'museum';
    const none = () => [];
    this.stations = {
      gallery: { spot: [GAL.x, -6.2], watch: [GAL.x + 2, -5.2], buttons: none },
      dino: { spot: [DINO.x - 3.2, DINO.z + 3.6], watch: [DINO.x - 4.2, DINO.z + 4.6], buttons: () => [{ id: 'brush', html: '🖌️ ', key: 'mu.brush' }] },
      egypt: { spot: [EGYPT.x - 3.0, EGYPT.z + 3.6], watch: [EGYPT.x - 4.0, EGYPT.z + 4.6], buttons: () => GLYPHS.slice(0, 4).map((g, i) => ({ id: i, html: g })) },
      knight: { spot: [KNIGHT.x - 3.2, KNIGHT.z], watch: [KNIGHT.x - 3.6, KNIGHT.z + 1.4], buttons: () => [...SHIELD_COLS.map((c, i) => ({ id: 'c' + i, html: `<span class="mu-swatch" style="background:${c}"></span>` })), ...SHIELD_ANIMALS.map((a, i) => ({ id: 'a' + i, html: a }))] },
      train: { spot: [TRAIN.x - 4.8, TRAIN.z - 2.2], watch: [TRAIN.x - 5.6, TRAIN.z - 1.0], buttons: () => [{ id: 'coal', html: '🪨 ', key: 'mu.coal' }] },
      space: { spot: [SPACE.x + 2.8, SPACE.z - 2.6], watch: [SPACE.x + 3.8, SPACE.z - 1.6], buttons: () => [{ id: 'count', html: '5' }] },
      invent: { spot: [INVENT.x + 3.0, INVENT.z - 2.4], watch: [INVENT.x + 4.0, INVENT.z - 1.4], buttons: () => [{ id: 'gear', html: '⚙️ ', key: 'mu.gear' }] },
    };
  }

  goal(type) { return type === 'gallery' || type === 'egypt' || type === 'train' ? 3 : 1; }
  big() { return this.app.profile?.level === 'big'; }

  build() {
    const s = this.scene;
    const mark = (o, st) => o.traverse(m => { if (m.isMesh) m.userData.station = st; });
    // Säulen in den Ecken, damit der Saal wie ein Museum aussieht
    for (const x of [-20.5, 20.5]) for (const z of [-8.5, 8.5]) { s.add(at(cyl(0.45, 0.5, 5.2, '#f4efe4', 14), x, 2.6, z)); s.add(at(rbox(1.3, 0.3, 1.3, '#e2d8c4', 0.05), x, 0.15, z)); }
    s.add(at(rbox(14, 0.05, 6, '#c9b48a', 0.02), 0, 0.03, 0.5));   // großer Teppich in der Mitte

    // 1) Galerie: sechs Bilder in Goldrahmen
    this.frames = [];
    PICS.forEach((p, i) => {
      const fr = new THREE.Group(); at(fr, GAL.x - 6 + i * 2.4, 2.4, GAL.z); s.add(fr);
      fr.add(at(rbox(2.0, 1.65, 0.12, '#c9a24a', 0.04), 0, 0, 0));
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.33), new THREE.MeshBasicMaterial({ map: pictureTexture(p), toneMapped: false })); at(pic, 0, 0, 0.07); fr.add(pic);
      fr.traverse(m => { if (m.isMesh) { m.userData.station = 'gallery'; m.userData.pic = i; } });
      this.frames.push(fr);
    });
    s.add(at(rbox(15, 0.08, 0.6, '#8a7a5a', 0.02), GAL.x, 0.5, GAL.z + 0.8));   // Absperrkordel-Sockel
    // eigene Bilder aus dem Malraum an der linken Wand
    this.ownWall = new THREE.Group(); s.add(this.ownWall);

    // 2) Dino-Skelett auf einem Podest, dazu ein Sandkasten zum Ausgraben
    const d = new THREE.Group(); at(d, DINO.x, 0, DINO.z); d.scale.setScalar(1.5); s.add(d);
    d.add(at(rbox(5.2, 0.35, 2.2, '#d8ccb4', 0.1), 0, 0.17, 0));
    const bone = '#f6f0dc';
    this.bones = [
      at(rbox(1.1, 0.7, 0.7, bone, 0.25), 2.6, 3.3, 0),                 // Kopf
      (() => { const n = at(cyl(0.16, 0.2, 1.6, bone, 8), 1.8, 2.6, 0); n.rotation.z = -0.9; return n; })(),   // Hals
      at(rbox(2.6, 0.32, 0.4, bone, 0.15), 0.2, 2.1, 0),                 // Rücken
      (() => { const r = new THREE.Group(); for (let k = 0; k < 4; k++) r.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: bone })), -0.6 + k * 0.45, 1.85, 0)); r.children.forEach(m => { m.rotation.z = Math.PI; m.rotation.y = Math.PI / 2; }); return r; })(),   // Rippen
      (() => { const l = new THREE.Group(); for (const dx of [-0.7, 0.9]) for (const dz of [-0.35, 0.35]) l.add(at(cyl(0.12, 0.14, 1.5, bone, 8), dx, 1.2, dz)); return l; })(),   // Beine
      (() => { const tl = at(cyl(0.05, 0.18, 2.4, bone, 8), -2.2, 1.7, 0); tl.rotation.z = 1.2; return tl; })(),   // Schwanz
    ];
    this.bones.forEach(b => { d.add(b); b.userData.home = b.position.clone(); });
    this.sand = new THREE.Group(); at(this.sand, DINO.x - 3.6, 0, DINO.z + 2.4); s.add(this.sand);
    this.sand.add(at(rbox(2.0, 0.35, 1.3, '#c9a86a', 0.08), 0, 0.18, 0));
    this.sand.add(at(rbox(1.8, 0.1, 1.1, '#e8d09a', 0.05), 0, 0.38, 0));
    mark(d, 'dino'); mark(this.sand, 'dino');
    this.grid.blockRect(DINO.x - 3.9, DINO.z - 1.8, DINO.x + 3.9, DINO.z + 1.8, 0.1);

    // 3) Ägypten: Pyramide, Sarkophag, Wand mit Bilderschrift
    const e = new THREE.Group(); at(e, EGYPT.x, 0, EGYPT.z); s.add(e);
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.6, 4), new THREE.MeshStandardMaterial({ color: '#e0c27a' })); pyr.rotation.y = Math.PI / 4; at(pyr, -1.6, 1.3, -1.6); e.add(pyr);
    const sar = new THREE.Group(); at(sar, 1.6, 0, 0); e.add(sar);
    sar.add(at(rbox(0.9, 0.6, 2.2, '#3c6cc8', 0.2), 0, 0.3, 0));
    sar.add(at(rbox(0.8, 0.25, 2.0, '#ffc93c', 0.15), 0, 0.68, 0));
    sar.add(at(sphere(0.28, '#ffc93c', 12, 8), 0, 0.85, -0.7));
    this.glyphWall = new THREE.Group(); at(this.glyphWall, 0, 2.6, -2.9); e.add(this.glyphWall);
    this.glyphWall.add(at(rbox(4.2, 1.6, 0.1, '#e8d9b0', 0.05), 0, 0, 0));
    mark(e, 'egypt');
    this.grid.blockRect(EGYPT.x - 3.8, EGYPT.z - 3.2, EGYPT.x + 2.4, EGYPT.z + 1.3, 0.1);

    // 4) Ritter: Rüstung auf einem Ständer und ein großer Schild
    const k = new THREE.Group(); at(k, KNIGHT.x, 0, KNIGHT.z); s.add(k);
    const steel = '#b8c0c8';
    k.add(at(rbox(0.8, 0.2, 0.8, '#8a7a5a', 0.05), 0, 0.1, -1.4));
    k.add(at(rbox(0.6, 0.9, 0.4, steel, 0.15), 0, 1.6, -1.4));
    k.add(at(sphere(0.3, steel, 12, 8), 0, 2.3, -1.4));
    for (const dz of [-0.15, 0.15]) k.add(at(cyl(0.1, 0.1, 1.0, steel, 8), 0, 0.7, -1.4 + dz));
    k.add(at(rbox(0.05, 0.3, 0.04, '#e8463c', 0.01), 0, 2.65, -1.4));
    this.shield = new THREE.Group(); at(this.shield, -0.2, 1.8, 1.0); this.shield.rotation.y = -Math.PI / 2; k.add(this.shield);
    this.shieldFace = at(rbox(1.5, 1.8, 0.12, '#dddddd', 0.3), 0, 0, 0); this.shieldFace.material = this.shieldFace.material.clone(); this.shield.add(this.shieldFace);
    this.shield.add(at(rbox(1.6, 0.12, 0.14, '#c9a24a', 0.03), 0, 0.9, 0));
    mark(k, 'knight');
    this.grid.blockRect(KNIGHT.x - 1.0, KNIGHT.z - 2.2, KNIGHT.x + 1.6, KNIGHT.z + 2.0, 0.1);

    // 5) Eisenbahn: Schienenkreis mit Dampflok und zwei Wagen
    const tr = new THREE.Group(); at(tr, TRAIN.x, 0, TRAIN.z); s.add(tr);
    tr.add(at(rbox(6.4, 0.4, 3.8, '#7fb36a', 0.2), 0, 0.2, 0));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 40), new THREE.MeshStandardMaterial({ color: '#5c4a3a' })); ring.rotation.x = Math.PI / 2; ring.scale.set(1.6, 1, 1); at(ring, 0, 0.45, 0); tr.add(ring);
    this.trainCars = [];
    const car = (col, loco) => {
      const g = new THREE.Group();
      g.add(at(rbox(0.7, 0.35, 0.4, col, 0.06), 0, 0.2, 0));
      if (loco) { g.add(at(cyl(0.16, 0.16, 0.5, '#2b2b30', 10), 0.1, 0.42, 0)); g.children[1].rotation.z = Math.PI / 2; g.add(at(cyl(0.06, 0.06, 0.25, '#2b2b30', 8), 0.25, 0.6, 0)); g.add(at(rbox(0.25, 0.35, 0.4, '#e8463c', 0.04), -0.25, 0.5, 0)); }
      for (const dx of [-0.22, 0.22]) for (const dz of [-0.2, 0.2]) { const w = at(cyl(0.1, 0.1, 0.06, '#2b2b30', 10), dx, 0.08, dz); w.rotation.x = Math.PI / 2; g.add(w); }
      tr.add(g); this.trainCars.push(g); return g;
    };
    car('#2b2b30', true); car('#3c8ce8'); car('#ffc93c');
    this.trainAngle = 0; this.placeTrain();
    mark(tr, 'train');
    this.grid.blockRect(TRAIN.x - 3.3, TRAIN.z - 2.0, TRAIN.x + 3.3, TRAIN.z + 2.0, 0.1);

    // 6) Raumfahrt: Rakete auf der Startrampe, darüber hängt ein kleines Flugzeug
    const sp = new THREE.Group(); at(sp, SPACE.x, 0, SPACE.z); s.add(sp);
    sp.add(at(cyl(1.4, 1.5, 0.3, '#9aa0a6', 16), 0, 0.15, 0));
    this.rocket = new THREE.Group(); at(this.rocket, 0, 0.3, 0); sp.add(this.rocket);
    this.rocket.add(at(cyl(0.45, 0.45, 2.6, '#ffffff', 16), 0, 1.5, 0));
    this.rocket.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 16), new THREE.MeshStandardMaterial({ color: '#e8463c' })), 0, 3.25, 0));
    for (let i = 0; i < 3; i++) { const f = at(rbox(0.08, 0.7, 0.5, '#e8463c', 0.02), Math.cos(i * 2.1) * 0.5, 0.5, Math.sin(i * 2.1) * 0.5); f.rotation.y = -i * 2.1; this.rocket.add(f); }
    this.rocket.add(at(cyl(0.18, 0.18, 0.05, '#3c8ce8', 12), 0, 2.2, 0.44));
    this.rocket.children[this.rocket.children.length - 1].rotation.x = Math.PI / 2;
    this.flame = at(new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), new THREE.MeshBasicMaterial({ color: '#ff8f3c' })), 0, -0.25, 0); this.flame.rotation.x = Math.PI; this.flame.visible = false; this.rocket.add(this.flame);
    const plane = new THREE.Group(); at(plane, -3.2, 5.4, -0.6); plane.scale.setScalar(0.8); sp.add(plane);
    plane.add(at(cyl(0.18, 0.12, 1.8, '#ffc93c', 10), 0, 0, 0)); plane.children[0].rotation.z = Math.PI / 2;
    plane.add(at(rbox(0.5, 0.05, 2.6, '#e8463c', 0.02), 0.1, 0.12, 0));
    plane.add(at(rbox(0.5, 0.05, 2.6, '#e8463c', 0.02), 0.1, -0.22, 0));
    for (const dz of [-1.0, 1.0]) plane.add(at(cyl(0.01, 0.01, 2.2, '#888888', 4), 0, 1.2, dz));
    this.plane = plane;
    mark(sp, 'space');
    this.grid.blockRect(SPACE.x - 1.6, SPACE.z - 1.6, SPACE.x + 1.6, SPACE.z + 1.6, 0.1);

    // 7) Erfinder-Ecke: Werkbank mit Zahnrad-Maschine, Glühbirne und Glocke
    const iv = new THREE.Group(); at(iv, INVENT.x, 0, INVENT.z); s.add(iv);
    iv.add(at(rbox(3.6, 0.15, 1.6, '#c98b4a', 0.04), 0, 1.0, 0));
    for (const dx of [-1.6, 1.6]) for (const dz of [-0.6, 0.6]) iv.add(at(rbox(0.12, 1.0, 0.12, '#8a5a3a', 0.02), dx, 0.5, dz));
    iv.add(at(rbox(3.2, 1.6, 0.1, '#e8e0d0', 0.04), 0, 1.9, -0.7));
    this.gears = [];
    this.gearSlots = [[-1.0, 1.9], [0, 2.0], [1.0, 1.9]];
    this.gearSlots.forEach(([x, y]) => { const ghost = at(cyl(0.38, 0.38, 0.06, '#d8d0c0', 8), x, y, -0.6); ghost.rotation.x = Math.PI / 2; iv.add(ghost); });
    this.crank = at(rbox(0.1, 0.6, 0.1, '#5c6170', 0.02), -1.6, 1.9, -0.55); iv.add(this.crank);
    this.bulb = at(sphere(0.22, '#fff6cc', 12, 10), 1.6, 2.4, -0.5); this.bulb.material = this.bulb.material.clone(); this.bulb.material.emissive = new THREE.Color('#ffd34d'); this.bulb.material.emissiveIntensity = 0; iv.add(this.bulb);
    iv.add(at(cyl(0.06, 0.08, 0.2, '#9aa0a6', 8), 1.6, 2.12, -0.5));
    this.inventGroup = iv;
    mark(iv, 'invent');
    this.grid.blockRect(INVENT.x - 2.0, INVENT.z - 1.0, INVENT.x + 2.0, INVENT.z + 1.0, 0.1);

    // Schild
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshStandardMaterial({ map: signTexture(t('street.museum'), { bg: '#ffffff', fg: '#8a7a5a', icon: '🏛️' }), transparent: true }));
    at(sign, 3.0, 4.6, MUSEUM_ROOM.z0 + 0.15); s.add(sign);
  }

  onEnter() {
    if (this.guide) this.scene.remove(this.guide.group);
    this.guide = staffPerson(this.app); this.guide.position.set(-17, 0, -1.5); this.scene.add(this.guide.group);
    setTimeout(() => this.guide?.wave(), 700);
    this.showOwnPaintings();
    this.addLabels([
      ['🖼️', 'mu.gallery', GAL.x, 4.0, GAL.z + 0.4, 'gallery'],
      ['🦕', 'mu.dino', DINO.x, 4.6, DINO.z, 'dino'],
      ['🏺', 'mu.egypt', EGYPT.x, 4.2, EGYPT.z, 'egypt'],
      ['🛡️', 'mu.knight', KNIGHT.x - 0.5, 3.3, KNIGHT.z, 'knight'],
      ['🚂', 'mu.train', TRAIN.x, 2.2, TRAIN.z, 'train'],
      ['🚀', 'mu.space', SPACE.x, 4.8, SPACE.z, 'space'],
      ['💡', 'mu.invent', INVENT.x, 3.4, INVENT.z, 'invent'],
    ]);
  }

  // Die eigenen Bilder aus dem Malraum hängen an der linken Wand (die neuesten drei)
  showOwnPaintings() {
    const w = this.ownWall; while (w.children.length) w.remove(w.children[0]);
    const list = loadPaintings(this.app).slice(0, 3);
    list.forEach((p, i) => {
      const img = new Image(); img.src = p.img;
      const tx = new THREE.Texture(img); img.onload = () => { tx.needsUpdate = true; }; tx.colorSpace = THREE.SRGBColorSpace;
      const fr = new THREE.Group(); at(fr, MUSEUM_ROOM.x0 + 0.12, 2.4, -6 + i * 2.6); fr.rotation.y = Math.PI / 2; w.add(fr);
      fr.add(at(rbox(2.0, 1.65, 0.1, '#c9a24a', 0.04), 0, 0, 0));
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.33), new THREE.MeshStandardMaterial({ map: tx })); at(pic, 0, 0, 0.06); fr.add(pic);
    });
  }

  begin(type) {
    const L = this.party.leader, g = this.game;
    const face = { gallery: [GAL.x, GAL.z], dino: [DINO.x, DINO.z], egypt: [EGYPT.x, EGYPT.z - 2], knight: [KNIGHT.x, KNIGHT.z], train: [TRAIN.x, TRAIN.z], space: [SPACE.x, SPACE.z], invent: [INVENT.x, INVENT.z] }[type];
    L.faceTowards(face[0], face[1]);
    if (type === 'gallery') this.newPic();
    else if (type === 'dino') { g.bone = 0; this.bones.forEach(b => { b.visible = false; }); this.setTask(t('mu.dinoq')); }
    else if (type === 'egypt') this.newCode();
    else if (type === 'knight') { g.col = null; g.animal = null; this.setTask(t('mu.knightq')); }
    else if (type === 'train') { g.coal = 0; this.setTask(t('mu.trainq')); }
    else if (type === 'space') { g.n = this.big() ? 10 : 5; this.btnEls[0].textContent = g.n; this.setTask(t('mu.spaceq')); }
    else { g.gear = 0; this.gears.forEach(x => x.parent?.remove(x)); this.gears = []; this.bulb.material.emissiveIntensity = 0; this.setTask(t('mu.inventq')); }
  }

  cleanup(g) {
    if (g?.type === 'dino') this.bones.forEach(b => { b.visible = true; b.position.copy(b.userData.home); });
    this.glyphShown?.forEach(o => o.parent?.remove(o)); this.glyphShown = [];
    this.frames.forEach(f => f.scale.setScalar(1));
    this.rocket.position.y = 0.3; this.flame.visible = false;
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    if (g.type === 'dino') return this.dig(btn);
    if (g.type === 'egypt') return this.glyph(id, btn);
    if (g.type === 'knight') return this.paintShield(id);
    if (g.type === 'train') return this.shovel(btn);
    if (g.type === 'space') return this.countdown(btn);
    if (g.type === 'invent') return this.addGear(btn);
  }

  // ---------- Galerie: das Bild mit dem Motiv antippen ----------
  newPic() {
    const g = this.game;
    g.want = Math.floor(Math.random() * PICS.length);
    const p = PICS[g.want];
    this.setTask((this.big() ? '' : p.icon + ' ') + raw('mu.find').replace('{x}', raw('mu.p.' + p.id)), false);
    sayQueue(t('mu.find').replace('{x}', t('mu.p.' + p.id)));
  }

  tapStation(ud) {
    const g = this.game;
    if (g.type !== 'gallery' || g.busy || ud.pic === undefined) return;
    if (ud.pic !== g.want) { sfx.boing(); const f = this.frames[ud.pic]; this.tween(0.3, (k) => { f.rotation.z = Math.sin(k * Math.PI * 3) * 0.04; }); return; }
    g.busy = true; sfx.pop();
    const f = this.frames[g.want];
    this.tween(0.6, (k) => f.scale.setScalar(1 + Math.sin(Math.PI * k) * 0.15), () => {
      this.count(); g.busy = false;
      if (this.game === g) this.newPic();
    });
  }

  // ---------- Dino: Knochen ausgraben, sie fliegen ans Skelett ----------
  dig(btn) {
    const g = this.game;
    if (g.bone >= this.bones.length) return;
    g.busy = true; sfx.tap();
    this.tween(0.25, (k) => { this.sand.children[1].position.y = 0.38 - Math.sin(Math.PI * k) * 0.06; });
    const b = this.bones[g.bone]; g.bone++;
    const home = b.userData.home.clone(), from = new THREE.Vector3(-3.6 / 1.5, 0.6, 2.4 / 1.5);
    b.visible = true; b.position.copy(from);
    this.tween(0.7, (k) => { b.position.lerpVectors(from, home, ease(k)); b.position.y += Math.sin(Math.PI * k) * 1.2; }, () => {
      sfx.pop(); say(String(g.bone));
      g.busy = false;
      if (g.bone >= this.bones.length) { sfx.boing(); this.count(); chat(t('mu.dinodone')); }
    });
  }

  // ---------- Ägypten: Bilderschrift nachlegen ----------
  newCode() {
    const g = this.game;
    const n = this.big() ? 3 : 2;
    g.code = Array.from({ length: n }, () => Math.floor(Math.random() * 4)); g.pos = 0;
    this.glyphShown?.forEach(o => o.parent?.remove(o)); this.glyphShown = [];
    g.code.forEach((c, i) => { const sp = iconSprite(GLYPHS[c], 0.8); at(sp, (i - (n - 1) / 2) * 1.1, 0, 0.12); this.glyphWall.add(sp); this.glyphShown.push(sp); });
    this.setTask(t('mu.egyptq'), g.count === 0);
    this.taskEl.insertAdjacentHTML('afterbegin', `<span class="mu-code">${g.code.map(c => GLYPHS[c]).join(' ')}</span> `);
  }

  glyph(i, btn) {
    const g = this.game;
    if (i !== g.code[g.pos]) { sfx.boing(); this.hop(btn); return; }
    sfx.pop();
    const sp = this.glyphShown[g.pos]; this.tween(0.3, (k) => sp.scale.setScalar(0.8 * (1 + Math.sin(Math.PI * k) * 0.4)));
    g.pos++;
    if (g.pos >= g.code.length) { g.busy = true; setTimeout(() => { if (this.game !== g) return; g.busy = false; this.count(); if (this.game === g) this.newCode(); }, 600); }
  }

  // ---------- Ritter: Farbe und Tier fürs eigene Wappen ----------
  paintShield(id) {
    const g = this.game;
    sfx.pop();
    if (id[0] === 'c') { g.col = +id.slice(1); this.shieldFace.material.color.set(SHIELD_COLS[g.col]); }
    else {
      g.animal = +id.slice(1);
      this.crest?.parent?.remove(this.crest);
      this.crest = iconSprite(SHIELD_ANIMALS[g.animal], 0.9); at(this.crest, 0, 0, 0.2); this.shield.add(this.crest);
    }
    const p = this.app.profile; p.crest = { col: g.col, animal: g.animal }; this.app.saveProfile();
    if (g.col !== null && g.animal !== null && !g.done) { g.done = true; this.count(); }
  }

  // ---------- Eisenbahn: drei Schaufeln Kohle, dann fährt der Zug eine Runde ----------
  placeTrain() {
    this.trainCars.forEach((c, i) => {
      const a = this.trainAngle - i * 0.42;
      c.position.set(Math.cos(a) * 2.4, 0.45, Math.sin(a) * 1.5);
      c.rotation.y = -a - Math.PI / 2 + Math.PI / 2;
      c.rotation.y = Math.atan2(-Math.sin(a) * 2.4, Math.cos(a) * 1.5) * -1 + Math.PI;
    });
  }

  shovel(btn) {
    const g = this.game;
    g.coal++; sfx.tap(); this.hop(btn);
    if (g.coal < 3) return;
    g.coal = 0; g.busy = true; sfx.whistle();
    const a0 = this.trainAngle;
    this.tween(3.2, (k) => { this.trainAngle = a0 + ease(k) * Math.PI * 2; this.placeTrain(); }, () => {
      g.busy = false; this.count();
    });
  }

  // ---------- Raumfahrt: Countdown, dann hebt die Rakete ab und landet sanft ----------
  countdown(btn) {
    const g = this.game;
    sfx.beep(); say(String(g.n));
    g.n--;
    if (g.n > 0) { btn.textContent = g.n; return; }
    btn.textContent = '🚀';
    g.busy = true; this.flame.visible = true; sfx.whistle();
    this.tween(2.2, (k) => { this.rocket.position.y = 0.3 + ease(k) * 4.5; this.flame.scale.setScalar(1 + Math.sin(k * 40) * 0.2); }, () => {
      this.tween(2.0, (k) => { this.rocket.position.y = 4.8 - ease(k) * 4.5; }, () => {
        this.flame.visible = false; g.busy = false; this.count();
        g.n = this.big() ? 10 : 5; btn.textContent = g.n;
      });
    });
  }

  // ---------- Erfinder-Ecke: drei Zahnräder einsetzen, dann leuchtet die Lampe ----------
  addGear(btn) {
    const g = this.game;
    if (g.gear >= 3) return;
    sfx.pop();
    const [x, y] = this.gearSlots[g.gear]; g.gear++;
    const gear = new THREE.Group(); at(gear, x, y, -0.55);
    const disc = cyl(0.38, 0.38, 0.1, ['#e8463c', '#3c8ce8', '#45b860'][g.gear - 1], 8); disc.rotation.x = Math.PI / 2; gear.add(disc);
    for (let i = 0; i < 8; i++) { const tooth = at(rbox(0.14, 0.14, 0.1, disc.material.color.getStyle(), 0.02), Math.cos(i * Math.PI / 4) * 0.42, Math.sin(i * Math.PI / 4) * 0.42, 0); gear.add(tooth); }
    this.inventGroup.add(gear); this.gears.push(gear);
    if (g.gear < 3) return;
    g.busy = true;
    this.tween(2.4, (k) => {
      this.gears.forEach((gr, i) => { gr.rotation.z = (i % 2 ? -1 : 1) * k * Math.PI * 4; });
      this.crank.rotation.z = k * Math.PI * 4;
      this.bulb.material.emissiveIntensity = Math.min(1.4, k * 2);
    }, () => { sfx.bell(); g.busy = false; this.count(); chat(t('mu.inventdone')); });
  }

  updateExtra(dt, time) {
    this.guide?.update(dt, time);
    if (this.plane) this.plane.rotation.z = Math.sin(time * 0.8) * 0.05;
  }
}
