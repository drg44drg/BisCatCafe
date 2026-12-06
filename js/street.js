// Die Straße: Altbauhäuser, drei Läden, Zebrastreifen mit Ampel,
// ab und zu ein Auto oder Fahrrad. Fahrzeuge halten immer an.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, mat, at, signTexture, rand, pick, clamp, iconSprite } from './toy.js';
import { tbox } from './texturen.js';
import { Leben } from './leben.js';
import { Antippen, findPoke } from './antippen.js';
import { Passanten } from './passanten.js';
import { houseStyle, windowDeco, flowerBox, houseExtras, shopDisplay, mergeStatic, sbox, stbox } from './fassade.js';
import { buildPark, makeDigger, makePile } from './baustelle.js';
import { LOTS, lotDone, lotOpen, lotCount, buildLotPreview, miniStall, STRIPES } from './bauplatz.js';
import { familyPeople, makePerson, randomColors } from './familie.js';
import { Person } from './people.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { pickCats } from './cafe.js';
import { sfx, say, chat } from './audio.js';
import { t, wordEl } from './i18n.js';
import { openLineMap, stopAt, CITY_STOPS, FARM_DIRECT, isOutStop } from './linien.js';
import { makeBus } from './fahrt.js';
import { festNow, xmasTree, Snow, lightString, easterTree, eggGarland } from './feste.js';

const ZEBRAS = [-75, -5, 75];   // Zebrastreifen mit Ampel: ganz links, Mitte, ganz rechts (Lukas 6.12.)
const nearZebra = (x) => ZEBRAS.some(z => Math.abs(x - z) < 3);
const NEAR_Z = 4.2;   // Gehweg vorne
const FAR_Z = -4.4;   // Gehweg hinten (Läden)
const CURB_NEAR = 3.1, CURB_FAR = -3.1;
const X_MIN = -88, X_MAX = 125;   // rechts bis zum Fußballplatz (x 120)

const SHOPS = [
  { id: 'groom', x: -50, color: '#fbd3e3', awning: ['#d94f8a', '#ffffff'], sign: 'street.groom', icon: '🛁', open: true },
  { id: 'gym', x: -40, color: '#f8d7e8', awning: ['#e85aa8', '#ffffff'], sign: 'street.gym', icon: '🤸', open: true },
  { id: 'climb', x: -30, color: '#ffd9b0', awning: ['#ff8f3c', '#3c8ce8'], sign: 'street.climb', icon: '🧗', open: true },
  { id: 'playground', x: -70, color: '#f5d98f', awning: ['#45b860', '#ffd23f'], sign: 'street.playground', icon: '🛝', open: true },
  { id: 'grocery', x: -20, color: '#f4ead2', awning: ['#45b860', '#ffffff'], sign: 'street.grocery', icon: '🍎', open: true },
  { id: 'home', x: -10, color: '#e9d8f0', awning: ['#9a7ec8', '#ffffff'], sign: 'street.home', icon: '🏠', open: true },
  { id: 'cafe', x: 0, color: '#f6e7a8', awning: ['#e85a8a', '#ffffff'], sign: 'street.cafe', icon: '🐱', open: true },
  { id: 'catshop', x: 10, color: '#e8e2f2', awning: ['#3c8ce8', '#ffffff'], sign: 'street.catshop', icon: '🧶', open: true },
  { id: 'school', x: 30, color: '#f2c9a0', awning: ['#3c8ce8', '#ffd23f'], sign: 'street.school', icon: '🏫', open: true },
  { id: 'fashion', x: 20, color: '#f8e1ec', awning: ['#e85aa8', '#ffffff'], sign: 'street.fashion', icon: '👗', open: true },
];
const PLAIN_HOUSES = [{ x: 130, color: '#dfe6ea', opt: { floors: 5, erker: 3.3 } }];
// fertige Orte auf den Bauplätzen (Häuser mit Laden)
const LOT_SHOPS = {
  icecream: { id: 'icecream', color: '#fde2ec', awning: ['#ff8fb8', '#ffffff'], sign: 'street.icecream', icon: '🍦', opt: { floors: 5, erker: 0, base: '#fff0f6' } },
  dogschool: { id: 'dogschool', color: '#ffe7c2', awning: ['#ff8f3c', '#ffffff'], sign: 'street.dogschool', icon: '🐕', opt: { floors: 5, balcony: 3.3, base: '#fff4e0' } },
  vet: { id: 'vet', color: '#d6eee6', awning: ['#3cb4a0', '#ffffff'], sign: 'street.vet', icon: '🩺', opt: { floors: 5, erker: -3.3, base: '#eef8f4' } },
  bakery: { id: 'bakery', color: '#f6e3c4', awning: ['#b8503c', '#ffffff'], sign: 'street.bakery', icon: '🥨', opt: { floors: 6, balcony: 0, base: '#fbf1e0' } },
  patisserie: { id: 'patisserie', color: '#f3e4f0', awning: ['#9a7ec8', '#ffffff'], sign: 'street.patisserie', icon: '🧁', opt: { floors: 5, erker: 3.3, base: '#faf0f8' } },
  salon: { id: 'salon', color: '#fde2ef', awning: ['#e85aa8', '#ffffff'], sign: 'street.salon', icon: '💇', opt: { floors: 6, balcony: -3.3, base: '#fff0f6' } },
  football: { id: 'football', color: '#dff3d6', awning: ['#2f8f4a', '#ffffff'], sign: 'street.football', icon: '⚽', opt: { floors: 3, erker: 0, base: '#f2faee' } },
  pool: { id: 'pool', color: '#d6f0fb', awning: ['#2f8fd8', '#ffffff'], sign: 'street.pool', icon: '🏊', opt: { floors: 4, erker: 0, base: '#eef8fc' } },
  museum: { id: 'museum', color: '#eee6d6', awning: ['#8a7a5a', '#ffffff'], sign: 'street.museum', icon: '🏛️', opt: { floors: 6, erker: 0, base: '#f6f0e4', stone: true } },
};
// solange ein Bauplatz noch zu ist, steht dort ein normales Haus
const CLOSED_HOUSE = { dogschool: { color: '#dfe6ea', opt: { floors: 6, erker: 0, awning: '#b8323c' } } };
const SHOP_OPT = { grocery: { floors: 5, balcony: 0, base: '#e9efe4' }, cafe: { floors: 6, erker: 3.3, base: '#fbe3ea' }, catshop: { floors: 5, balcony: -3.3, base: '#e6f0fb' }, fashion: { floors: 6, erker: 3.3, base: '#fde8f1' }, playground: { floors: 5, erker: -3.3, base: '#e9f4df' }, school: { floors: 5, balcony: -3.3, base: '#e6f0fb', brick: true }, climb: { floors: 5, erker: 3.3, base: '#fff1e0', brick: true }, gym: { floors: 5, balcony: 0, base: '#fde8f1' }, groom: { floors: 5, erker: -3.3, base: '#fff0f6' }, home: { floors: 6, balcony: 3.3, base: '#f4ecf8' } };

// Ampelmännchen auf schwarzem Grund (weiß, wird über die Materialfarbe rot/grün)
function pedTexture(walking) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 15;
  g.beginPath(); g.arc(64, 24, 13, 0, Math.PI * 2); g.fill();
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (walking) {
    line(62, 44, 58, 78);            // Körper
    line(60, 50, 84, 66); line(60, 50, 38, 64);   // Arme
    line(58, 78, 82, 112); line(58, 78, 38, 110); // Beine im Schritt
  } else {
    g.lineWidth = 20; line(64, 46, 64, 80);
    g.lineWidth = 13; line(52, 50, 46, 82); line(76, 50, 82, 82);
    line(56, 82, 56, 114); line(72, 82, 72, 114);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Street {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#cfe4f2');
    this.scene.fog = new THREE.Fog('#cfe4f2', 40, 80);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.vehicles = [];
    this.spawnT = 2;
    this.carLight = 'green';   // green | yellow | red
    this.pedLight = 'red';
    this.crossing = null;
    this.labels = [];
    this.lights();
    this.buildGround();
    SHOPS.forEach(s => this.buildHouse(s.x, s.color, s, SHOP_OPT[s.id]));
    this.lotState = {}; this.lotGroups = {}; this.lotShops = {};
    PLAIN_HOUSES.forEach(h => this.buildHouse(h.x, h.color, null, h.opt));
    this.buildCrossing();
    this.buildBusStops();
    this.buildGreenery();
  }

  lights() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9bfb2', 1.6));
    const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
    sun.position.set(8, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -18, near: 1, far: 70 });
    sun.shadow.bias = -0.0005;
    this.sun = sun;
    this.scene.add(sun, sun.target);
  }

  buildGround() {
    const s = this.scene;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 200), mat('#d9d0c3'));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.ground = true;
    s.add(ground);
    // Straße
    const road = tbox(262, 0.1, 6, 'asphalt', '#5c6170', 3, 0.04, 'xz'); at(road, 0, 0, 0); road.userData.ground = true; s.add(road);
    for (let x = -92; x < 130; x += 4) { if (nearZebra(x)) continue; const d = rbox(1.8, 0.02, 0.18, '#f2f2f2', 0.01); at(d, x, 0.06, 0); s.add(d); }
    // Gehwege mit Bordstein
    for (const [z, d] of [[CURB_NEAR + 4, 8], [CURB_FAR - 1.75, 3.5]]) {
      const w = tbox(262, 0.24, d, 'cobble', '#e6ddd0', 3, 0.05, 'xz'); at(w, 0, 0.06, z); w.userData.ground = true; s.add(w);
      const curb = tbox(262, 0.28, 0.3, 'blocks', '#c9c0b4', 2, 0.06); at(curb, 0, 0.08, z > 0 ? CURB_NEAR : CURB_FAR); curb.userData.ground = true; s.add(curb);
    }
  }

  buildHouse(x, color, shop, opt = {}) {
    const g = new THREE.Group(); g.position.set(x, 0, -6.2);
    const W = 10, floors = opt.floors || 5, FH = 2.7, H = 3.8 + floors * FH;
    const trim = opt.trim || '#fffaf0';
    const style = houseStyle(x);
    const wall = opt.brick ? tbox(W, H, 3, 'brick', color, 2.2, 0.12) : opt.stone ? tbox(W, H, 3, 'blocks', color, 3, 0.12) : tbox(W, H, 3, 'plaster', color, 4, 0.12); at(wall, 0, H / 2, -1.5); g.add(wall);
    // Sockel im Erdgeschoss
    const plinth = tbox(W, 3.8, 3.1, 'blocks', opt.base || trim, 3, 0.1); at(plinth, 0, 1.9, -1.5); g.add(plinth);
    // Gesimse
    for (let f = 0; f <= floors; f++) { const c = rbox(W + 0.1, f === 0 ? 0.35 : 0.2, 0.45, trim, 0.06); at(c, 0, 3.8 + f * FH, 0.05); g.add(c); }
    const top = rbox(W + 0.4, 0.7, 1.0, trim, 0.15); at(top, 0, H + 0.2, 0); g.add(top);
    // Mansarddach mit Gauben und Kamin
    const roof = tbox(W - 0.2, 2.2, 2.4, 'tiles', opt.roof || '#7d7680', 1.6, 0.2); at(roof, 0, H + 1.4, -1.3); roof.rotation.x = -0.45; g.add(roof);
    for (const dx of [-2.6, 2.6]) { const dorm = rbox(1.2, 1.2, 1.0, trim, 0.1); at(dorm, dx, H + 1.4, -0.6); g.add(dorm); const dg = tbox(0.8, 0.8, 0.1, 'glass', '#8fd0ff', 1, 0.05); at(dg, dx, H + 1.35, -0.07); g.add(dg); }
    const chim = tbox(0.6, 1.4, 0.6, 'brick', '#b8705a', 0.8, 0.08); at(chim, W * 0.3, H + 2.4, -2); g.add(chim);
    // Erker (Ausbuchtung über mehrere Stockwerke)
    const erkerX = opt.erker ?? null;
    if (erkerX !== null) {
      const eh = FH * Math.min(3, floors - 1);
      const er = opt.brick ? tbox(3.4, eh, 1.0, 'brick', color, 2.2, 0.15) : tbox(3.4, eh, 1.0, 'plaster', color, 4, 0.15); at(er, erkerX, 3.8 + FH + eh / 2, 0.45); g.add(er);
      const ecap = rbox(3.7, 0.3, 1.3, trim, 0.1); at(ecap, erkerX, 3.8 + FH + eh, 0.5); g.add(ecap);
      const ebase = rbox(3.7, 0.3, 1.3, trim, 0.1); at(ebase, erkerX, 3.8 + FH, 0.5); g.add(ebase);
    }
    // Fenster
    const cols = [-3.3, 0, 3.3];
    const spots = [];   // Fenster für js/leben.js (gehen ab und zu auf)
    for (let f = 0; f < floors; f++) for (const wx of cols) {
      const y = 3.8 + f * FH + 1.35;
      const inErker = erkerX !== null && Math.abs(wx - erkerX) < 1 && f >= 1 && f <= 3;
      const z = inErker ? 0.98 : 0;
      const fr = rbox(1.4, 1.9, 0.3, '#ffffff', 0.1); at(fr, wx, y, z); g.add(fr);
      const gl = stbox(1.1, 1.6, 0.2, 'glass', '#9fd3f0', 1.2); at(gl, wx, y, z + 0.08); g.add(gl);
      const bar = sbox(0.07, 1.6, 0.22, '#ffffff'); at(bar, wx, y, z + 0.1); g.add(bar);
      windowDeco(g, wx, y, z, style, trim);
      const ped = sbox(1.7, 0.22, 0.4, trim); at(ped, wx, y + 1.12, z + 0.1); g.add(ped);
      if (opt.balcony && f === 1 && wx === opt.balcony) {
        const bal = rbox(2.2, 0.2, 1.1, trim, 0.06); at(bal, wx, y - 1.1, 0.5); g.add(bal);
        for (let k = -1; k <= 1; k += 0.25) { const rail = cyl(0.03, 0.03, 0.8, '#3e4a5e', 6); at(rail, wx + k, y - 0.6, 1.0); g.add(rail); }
        const hand = rbox(2.2, 0.06, 0.06, '#3e4a5e', 0.02); at(hand, wx, y - 0.2, 1.0); g.add(hand);
        flowerBox(g, wx, y - 0.88, 0.75, style.r, 1.8);
        g.add(at(cyl(0.2, 0.15, 0.35, '#c56a3c', 10), wx - 0.75, y - 0.82, 0.3));
        g.add(at(sphere(0.32, '#4f9d3a', 10, 8), wx + 0.75 - 1.5, y - 0.42, 0.3));
      } else {
        const box = !inErker && !(shop && f === 0) && style.r() < 0.3; // nicht vor dem Ladenschild
        if (box) flowerBox(g, wx, y - 0.8, 0.32, style.r);
        spots.push({ wx, y, box, ok: !inErker && !(shop && f === 0 && wx === 0) });   // Mitte im 1. Stock verdeckt das Ladenschild
      }
    }
    houseExtras(g, { W, H, shop, x, trim });
    // Erdgeschoss
    if (shop) {
      const win = rbox(4.8, 2.4, 0.3, '#ffffff', 0.12); at(win, -1.9, 1.6, 0); g.add(win);
      const gl = tbox(4.4, 2.1, 0.2, 'glass', '#a9dcff', 2.2, 0.08); at(gl, -1.9, 1.6, 0.08); g.add(gl);
      this.shopWindow(g, shop);
      const doorFrame = rbox(1.9, 3.0, 0.3, '#ffffff', 0.12); at(doorFrame, 2.6, 1.6, 0); g.add(doorFrame);
      // Tür an einem Scharnier links: geht nach außen auf, wenn jemand rein- oder rausgeht
      const doorway = rbox(1.5, 2.7, 0.1, '#4a3a34', 0.04); at(doorway, 2.6, 1.45, 0.06); g.add(doorway);
      const pivot = at(new THREE.Group(), 2.6 - 0.75, 0, 0.14); g.add(pivot);
      const door = tbox(1.5, 2.7, 0.16, 'wood', shop.awning[0], 0.5, 0.1); at(door, 0.75, 1.45, 0); pivot.add(door);
      const knob = sphere(0.09, '#ffd23f'); at(knob, 1.2, 1.4, 0.12); pivot.add(knob);
      shop.doorMesh = door; shop.doorPivot = pivot; shop.doorOpen = false;
      const aw = this.awning(shop.awning);
      at(aw, -0.3, 3.2, 0.75); g.add(aw);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.0), new THREE.MeshStandardMaterial({ map: signTexture(t(shop.sign), { bg: '#ffffff', fg: shop.awning[0], icon: shop.icon }), transparent: true, roughness: 0.6 }));
      at(sign, -0.3, 4.45, 0.3); g.add(sign);
      g.traverse(o => { if (o.isMesh) o.userData.shop = shop; });
      shop.door = new THREE.Vector3(x + 2.6, 0, FAR_Z - 0.9);
    } else {
      // Hauseingang mit Bogen und ein kleiner Laden mit Markise
      const arch = rbox(2.0, 3.0, 0.3, trim, 0.4); at(arch, 3, 1.6, 0); g.add(arch);
      const d = tbox(1.5, 2.6, 0.25, 'wood', '#6b4a3a', 0.5, 0.3); at(d, 3, 1.4, 0.1); g.add(d);
      const win = rbox(4.6, 2.2, 0.3, '#ffffff', 0.1); at(win, -1.8, 1.5, 0); g.add(win);
      const gl = tbox(4.2, 1.9, 0.2, 'glass', '#a9dcff', 2, 0.06); at(gl, -1.8, 1.5, 0.08); g.add(gl);
      if (opt.awning) { const aw = this.awning([opt.awning, opt.awning]); aw.scale.x = 0.6; at(aw, -1.8, 3.1, 0.75); g.add(aw); }
    }
    mergeStatic(g);   // feste Teile zusammenfassen: viel weniger Arbeit für iPhone und iPad
    this.scene.add(g);
    // Leben am Haus: Fenster gehen auf, Katzen, Windrädchen, Wäsche, Tauben
    this.life ||= new Leben(this.scene);
    this.life.addHouse(g, { W, FH, spots, balcony: opt.balcony, balY: 3.8 + FH + 1.35, erker: erkerX, shop });
    return g;
  }

  // Baustelle zwischen den Häusern: Bauzaun, Schranke als Eingang, Bagger, Sandhaufen, hinten wächst der Park
  buildSite(shop) {
    const g = new THREE.Group(); g.position.set(shop.x, 0, -6.2);
    g.userData.lot = shop.lot;
    const sand = rbox(9.8, 0.12, 9, '#d9c9a8', 0.03); at(sand, 0, 0.06, -4.5); g.add(sand);
    // Bauzaun vorne mit Lücke für die Schranke (Eingang rechts wie bei den Ladentüren)
    for (const [x0, x1] of [[-4.8, 1.6], [3.6, 4.8]]) {
      for (let x = x0; x < x1 - 0.01; x += 1.6) {
        const w = Math.min(1.6, x1 - x);
        const panel = rbox(w - 0.05, 1.8, 0.06, '#dfe6ea', 0.02, { transparent: true, opacity: 0.5 }); at(panel, x + w / 2, 1.05, 0.1); g.add(panel);
        const top = rbox(w, 0.08, 0.1, '#9aa0a6', 0.02); at(top, x + w / 2, 1.95, 0.1); g.add(top);
        const foot = rbox(0.45, 0.15, 0.45, '#c94a3a', 0.05); at(foot, x, 0.08, 0.1); g.add(foot);
      }
    }
    // rot-weißes Band über dem Zaun
    for (let i = 0; i < 16; i++) { const b = rbox(0.4, 0.14, 0.05, i % 2 ? '#ffffff' : '#e8463c', 0.02); at(b, -4.6 + i * 0.4, 1.7, 0.16); g.add(b); }
    // Schranke am Eingang: geht beim Reingehen hoch
    const post = rbox(0.25, 1.2, 0.25, '#e8463c', 0.05); at(post, 1.75, 0.6, 0.1); g.add(post);
    const pivot = at(new THREE.Group(), 1.75, 1.05, 0.25); g.add(pivot);
    for (let i = 0; i < 5; i++) { const seg = rbox(0.38, 0.16, 0.1, i % 2 ? '#ffffff' : '#e8463c', 0.03); at(seg, 0.2 + i * 0.38, 0, 0); pivot.add(seg); }
    shop.barrier = pivot; shop.doorOpen = false;
    // Schild "Baustelle" auf zwei Pfosten
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.9), new THREE.MeshStandardMaterial({ map: signTexture(t(shop.sign), { bg: '#ffd23f', fg: '#3b3b42', icon: shop.icon }), transparent: true, roughness: 0.6 }));
    at(sign, -1.6, 2.9, 0.2); g.add(sign);
    for (const dx of [-3.4, 0.2]) g.add(at(cyl(0.07, 0.07, 2.6, '#9aa0a6', 6), dx, 1.3, 0.12));
    // Bagger und Sandhaufen
    const dig = makeDigger(); at(dig.group, -2.4, 0, -2.6); dig.group.rotation.y = -0.5; g.add(dig.group);
    dig.boom.rotation.z = -0.1; dig.turret.rotation.y = 0.6;
    const pile = makePile(1.3); at(pile, 1.0, 0, -3.0); g.add(pile);
    // Rückwand (Brandmauer) und Kran
    const back = rbox(10, 6, 0.4, '#e9e1d4', 0.05); at(back, 0, 3, -9); g.add(back);
    const mast = rbox(0.4, 9, 0.4, '#ffc93c', 0.04); at(mast, 3.8, 4.5, -7.8); g.add(mast);
    const jib = rbox(7, 0.35, 0.35, '#ffc93c', 0.04); at(jib, 1.6, 9.0, -7.8); g.add(jib);
    g.add(at(cyl(0.02, 0.02, 3, '#555', 4), -1.2, 7.5, -7.8));
    g.add(at(rbox(0.6, 0.3, 0.6, '#3b3b42', 0.05), -1.2, 6.0, -7.8));
    // hinten zeigt die Vorschau, wie weit der Bau schon ist
    const n = lotCount(this.app.profile, shop.lot);
    const prev = shop.lot === 'park' ? buildPark(n) : buildLotPreview(shop.lot, n);
    at(prev, 1.8, 0.1, -6.0); prev.scale.setScalar(1.1); g.add(prev);
    g.traverse(o => { if (o.isMesh) o.userData.shop = shop; });
    shop.door = new THREE.Vector3(shop.x + 2.6, 0, FAR_Z - 0.9);
    this.scene.add(g);
    return g;
  }

  // Bushaltestellen vorne am Gehweg: ganz links, in der Mitte, ganz rechts
  buildBusStops() {
    this.busStops = [-86, -14, 84];
    for (const x of this.busStops) {
      const g = new THREE.Group(); at(g, x, 0, 7.4); this.scene.add(g);
      g.add(at(rbox(3.2, 0.12, 1.4, '#3e4a5e', 0.04), 0, 2.6, 0));
      g.add(at(rbox(3.0, 2.3, 0.06, '#cfefff', 0.02, { transparent: true, opacity: 0.25 }), 0, 1.35, -0.65));
      for (const dx of [-1.5, 1.5]) g.add(at(rbox(0.1, 2.6, 0.1, '#3e4a5e', 0.02), dx, 1.3, 0.6));
      g.add(at(rbox(2.2, 0.12, 0.5, '#e8a23a', 0.04), 0, 0.55, 0.3));
      g.add(at(cyl(0.06, 0.06, 2.9, '#8a8f98', 6), -2.0, 1.45, -0.6));
      const hs = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ map: signTexture('H', { bg: '#ffd23f', fg: '#2f8f4a', w: 128, h: 128 }) }));
      at(hs, -2.0, 2.9, -0.55); g.add(hs);
      const bus = iconSprite('🚌', 0.9); at(bus, 0, 3.3, 0); g.add(bus); bus.userData.item = true;
      // Linienplan hängt im Wartehäuschen
      g.add(at(rbox(1.0, 0.8, 0.05, '#ffffff', 0.03), 0.9, 1.7, -0.6));
      const map = iconSprite('🗺️', 0.6); at(map, 0.9, 1.7, -0.5); g.add(map); map.userData.item = true;
      g.traverse(o => { o.userData.busstop = x; });
    }
  }

  // Haltestelle angetippt: hinlaufen, Linienplan ansehen und ein Ziel antippen
  goBusStop(x) {
    if ((this.crossing && this.crossing.phase !== 'done') || this.cityRide) return;
    sfx.tap();
    this.walkPlayerTo(x + 2.6, 5.4, () => {
      this.party.leader.faceTowards(x + 2.6, 0);
      const here = stopAt(x)?.id || 'center';
      openLineMap(this.app, here, (to) => {
        if (isOutStop(to)) { this.app.busStopX = x; this.app.startRide(to, FARM_DIRECT ? 'bus' : 'train'); return; }
        const dest = CITY_STOPS.find(s => s.id === to);
        if (dest) this.startCityBus(x, dest.x);
      });
    });
  }

  // Stadtbus von Haltestelle zu Haltestelle: fährt je nach Ziel nach links oder rechts,
  // hält wie alle Autos an der Ampel und vor Menschen auf der Fahrbahn.
  startCityBus(fromX, toX) {
    const dir = toX > fromX ? 1 : -1;
    const g = makeBus();
    g.scale.x = dir;      // Fenster bleiben zur Kamera, die Front zeigt in Fahrtrichtung
    const v = { group: g, len: 6, speed: 7, v: 0, dir, z: dir > 0 ? 1.3 : -1.3, x: fromX, isBus: true, toX };
    g.position.set(v.x, 0.05, v.z);
    // Fahrzeuge direkt an der Einstiegsstelle wegräumen
    this.vehicles = this.vehicles.filter(o => { const near = o.dir === dir && Math.abs(o.x - fromX) < 9; if (near) this.scene.remove(o.group); return !near; });
    this.scene.add(g); this.vehicles.push(v);
    sfx.honk?.();
    // einsteigen: Figuren (und Katzen an der Leine) sind im Bus
    this.cityRide = { v, toX, dir };
    this.setPartyHidden(true);
  }

  setPartyHidden(hidden) {
    this.party.group.visible = !hidden;
    const L = this.app.leashObj;
    L?.cats?.forEach(c => { if (c.group) c.group.visible = !hidden; });
    L?.lines?.forEach(l => { l.visible = !hidden; });
  }

  updateCityBus(dt) {
    const r = this.cityRide;
    if (!r) return;
    const v = r.v;
    // Figuren reisen unsichtbar im Bus mit (auf dem Gehweg, damit die Kamera folgt)
    this.party.members.forEach((m, i) => m.position.set(v.x - i * 0.9, 0, 5.4));
    if ((r.toX - v.x) * r.dir <= 0.2 || r.arrived) {
      v.x = r.toX; v.v = 0; v.group.position.x = v.x;
      if (!r.arrived) {
        r.arrived = true; sfx.chime();
        r.timer = setTimeout(() => {
          if (this.cityRide !== r || this.app.current !== this) return;
          this.party.placeAt(r.toX + 2.6, 5.4, 0);
          this.setPartyHidden(false);
          this.app.busStopX = r.toX;
          // Bus fährt weiter und verschwindet
          v.isBus = false; v.v = 0;
          this.cityRide = null;
        }, 700);
      }
    }
  }

  // Bauplätze: Baustelle, fertiger Ort oder (noch) ein normales Haus. Wird beim Betreten der Straße aktualisiert.
  refreshLots() {
    const p = this.app.profile;
    for (const [id, L] of Object.entries(LOTS)) {
      // fertig erst, wenn es den neuen Ort auch schon gibt (sonst bleibt die Baustelle spielbar)
      const state = !lotOpen(p, id) ? 'closed' : (lotDone(p, id) && this.app.scenes[id]) ? 'done' : 'lot' + Math.min(lotCount(p, id), L.max);
      if (this.lotState[id] === state) continue;
      this.lotState[id] = state;
      if (this.lotGroups[id]) this.scene.remove(this.lotGroups[id]);
      let shop = null, g;
      if (state === 'closed') g = this.buildHouse(L.x, CLOSED_HOUSE[id].color, null, CLOSED_HOUSE[id].opt);
      else if (state === 'done') {
        if (id === 'marketplace') { shop = { id, x: L.x, sign: L.key, icon: L.icon }; g = this.buildMarketFront(shop); }
        else if (id === 'park') { shop = { id, x: L.x, sign: L.key, icon: L.icon }; g = this.buildParkFront(shop); }
        else { const d = LOT_SHOPS[id]; shop = { ...d, x: L.x }; g = this.buildHouse(L.x, d.color, shop, d.opt); }
      } else {
        shop = { id: id === 'park' ? 'site' : 'lot_' + id, lot: id, x: L.x, color: '#ffc93c', awning: ['#ffc93c', '#3b3b42'], sign: 'street.site', icon: '🚧' };
        g = this.buildSite(shop);
      }
      this.lotGroups[id] = g; this.lotShops[id] = shop;
    }
  }

  // Feste: im Dezember Lichterketten, Christbaum und Schnee; zu Ostern Eier-Girlande und Osterstrauch
  refreshFest() {
    const f = festNow(this.app.profile);
    if (this.festKind === f) return;
    this.festKind = f;
    if (this.festGroup) { this.scene.remove(this.festGroup); this.festGroup = null; }
    this.snow?.remove(); this.snow = null;
    if (!f) return;
    const g = new THREE.Group(); this.scene.add(g); this.festGroup = g;
    if (f === 'easter') {
      g.add(eggGarland(X_MIN - 2, X_MAX + 2, 4.25, -5.75));
      for (const x of [5, -45, 45]) { const tr = easterTree(1.3); at(tr, x, 0, -5.0); g.add(tr); }
      return;
    }
    g.add(lightString(X_MIN - 2, X_MAX + 2, 4.25, -5.75));
    for (const x of [5, -45, 45]) { const tr = xmasTree(1.25); at(tr, x, 0, -5.0); g.add(tr); }
    this.snow = new Snow(this.scene, 500, 30);
  }

  allShops() { return SHOPS.concat(Object.values(this.lotShops || {}).filter(Boolean)); }

  // offener Marktplatz zwischen den Häusern: Pflaster, bunte Stände, Maibaum, Bogen mit Schild
  buildMarketFront(shop) {
    const g = new THREE.Group(); g.position.set(shop.x, 0, -6.2);
    g.add(at(rbox(9.8, 0.1, 9, '#d8cfc2', 0.03), 0, 0.05, -4.5));
    for (let i = 0; i < 6; i++) { const st = miniStall(STRIPES[i], ['#ffd23f', '#e8463c', '#45b860']); st.scale.setScalar(1.6); at(st, -3.3 + (i % 3) * 3.0, 0, -2.2 - Math.floor(i / 3) * 3.4); g.add(st); }
    // Maibaum weiß-blau
    g.add(at(cyl(0.12, 0.15, 9, '#ffffff', 10), -4.2, 4.5, -7.5));
    for (let i = 0; i < 10; i++) g.add(at(cyl(0.16, 0.16, 0.3, '#3c8ce8', 10), -4.2, 1 + i * 0.8, -7.5));
    g.add(at(sphere(0.6, '#45b860', 12, 8), -4.2, 9.2, -7.5));
    // Eingangsbogen mit Schild
    for (const dx of [-2.4, 2.4]) g.add(at(rbox(0.3, 3.4, 0.3, '#8a5a3a', 0.05), 2.6 + dx * 0.55, 1.7, 0.2));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshStandardMaterial({ map: signTexture(t(shop.sign), { bg: '#fff8e8', fg: '#2f8f4a', icon: shop.icon }), transparent: true }));
    at(sign, 1.4, 3.7, 0.4); g.add(sign);
    const back = rbox(10, 6, 0.4, '#efe6d8', 0.05); at(back, 0, 3, -9.2); g.add(back);
    g.traverse(o => { if (o.isMesh) o.userData.shop = shop; });
    shop.door = new THREE.Vector3(shop.x + 2.6, 0, FAR_Z - 0.9);
    this.scene.add(g);
    return g;
  }

  // fertiger Park: Wiese, Bäume, Teich, grünes Tor
  buildParkFront(shop) {
    const g = new THREE.Group(); g.position.set(shop.x, 0, -6.2);
    g.add(at(rbox(9.8, 0.12, 9, '#8fcf7a', 0.03), 0, 0.06, -4.5));
    const park = buildPark(12, { sign: false }); park.scale.setScalar(1.3); at(park, 0.5, 0.1, -5.0); g.add(park);
    const pond = cyl(1.4, 1.4, 0.06, '#8fd0ff', 24); pond.scale.z = 0.6; at(pond, -2.6, 0.14, -2.0); g.add(pond);
    for (let x = -4.8; x < 4.9; x += 0.8) if (Math.abs(x - 2.6) > 1.0) { g.add(at(rbox(0.1, 1.0, 0.1, '#2f6b4f', 0.02), x, 0.5, 0.1)); }
    g.add(at(rbox(9.8, 0.08, 0.08, '#2f6b4f', 0.02), 0, 0.95, 0.1));
    for (const dx of [-1.0, 1.0]) g.add(at(rbox(0.3, 2.6, 0.3, '#2f6b4f', 0.05), 2.6 + dx, 1.3, 0.15));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.85), new THREE.MeshStandardMaterial({ map: signTexture(t(shop.sign), { bg: '#ffffff', fg: '#2f8f4a', icon: shop.icon }), transparent: true }));
    at(sign, 2.6, 2.95, 0.35); g.add(sign);
    const back = rbox(10, 6, 0.4, '#e9e1d4', 0.05); at(back, 0, 3, -9.2); g.add(back);
    g.traverse(o => { if (o.isMesh) o.userData.shop = shop; });
    shop.door = new THREE.Vector3(shop.x + 2.6, 0, FAR_Z - 0.9);
    this.scene.add(g);
    return g;
  }

  shopWindow(g, shop) {
    // kleine Deko im Schaufenster
    const items = { grocery: ['#ff4d4d', '#ffd23f', '#45b860', '#ff8f3c'], cafe: ['#ff9fbf', '#ffe0a3', '#c98b5a'], catshop: ['#3c8ce8', '#ff5d8f', '#ffd23f'], fashion: ['#e85aa8', '#ffd23f', '#9a7ec8', '#ffffff'], playground: ['#45b860', '#ffd23f', '#3c8ce8', '#ff5d8f'], school: ['#e8463c', '#3c8ce8', '#ffd23f'], climb: ['#ff8f3c', '#45b860', '#3c8ce8', '#ff5d8f'], gym: ['#e85aa8', '#ffd23f', '#9a7ec8'], groom: ['#ff8fb8', '#ffffff', '#9a7ec8', '#ffd23f'], home: ['#9a7ec8', '#ffd23f', '#ff8fb8', '#45b860'], icecream: ['#ffb3c6', '#fff3c4', '#8a5a3a', '#9fe0b0'], dogschool: ['#ff8f3c', '#3c8ce8', '#ffd23f'] }[shop.id] || ['#ffd23f'];
    if (shop.id === 'cafe') {
      // Fensterbank: hier laufen ein, zwei Katzen aus dem Café entlang (siehe windowCats)
      const sill = rbox(4.6, 0.16, 0.8, '#e4c494', 0.05); at(sill, -1.9, 0.62, 0.5); g.add(sill);
      const cush = rbox(1.2, 0.12, 0.6, '#ffb3c6', 0.08); at(cush, -3.3, 0.74, 0.5); g.add(cush);
      this.cafeHouse = g;
      return;
    }
    if (shopDisplay(g, shop)) return;
    items.forEach((c, i) => { const s = sphere(0.3, c); at(s, -3.4 + i * 1.0, 1.1, 0.35); g.add(s); });
  }

  awning(colors) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = colors[i % 2]; x.fillRect(i * 32, 0, 32, 32); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.15, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    m.rotation.x = 0.35; m.castShadow = true;
    const grp = new THREE.Group(); grp.add(m);
    for (let i = 0; i < 8; i++) { const sc = sphere(0.26, colors[i % 2] === '#ffffff' ? '#ffffff' : colors[0], 12, 8); sc.scale.y = 0.6; at(sc, -3.6 + i * 1.03, -0.3, 0.75); grp.add(sc); }
    return grp;
  }

  buildCrossing() {
    const s = this.scene;
    this.lightsMeshes = [];
    this.zebraX = ZEBRAS[1];   // Überweg, an dem gerade jemand wartet oder geht
    for (const ZX of ZEBRAS) {
    for (let z = -2.4; z <= 2.41; z += 0.8) { const st = rbox(3, 0.03, 0.45, '#ffffff', 0.02); at(st, ZX, 0.06, z); s.add(st); }
    for (const side of [1, -1]) {
      const px = ZX + (side > 0 ? -2.1 : 2.1), pz = side > 0 ? CURB_NEAR + 0.4 : CURB_FAR - 0.4;
      const pole = cyl(0.09, 0.09, 4, '#4a4f5c'); at(pole, px, 2, pz); s.add(pole);
      // Autoampel oben
      const box = rbox(0.5, 1.4, 0.4, '#2e3240', 0.1); at(box, px, 3.7, pz); s.add(box);
      const car = {};
      [['red', 4.1], ['yellow', 3.7], ['green', 3.3]].forEach(([c, y]) => {
        const m = new THREE.MeshStandardMaterial({ color: '#333', emissive: '#000', roughness: 0.3 });
        // Die Autoampel schaut zu den Autos (zur Seite), nicht zum Gehweg.
        // So sieht man von vorne nur die Fußgängerampel und verwechselt nichts.
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), m); l.scale.x = 0.45; at(l, px - 0.26 * side, y, pz); s.add(l); car[c] = m;
      });
      // Fußgängerampel
      // Fußgängerampel: groß, mit Männchen (rot steht, grün läuft), damit Kinder sofort sehen, welche für sie gilt
      const pbox = rbox(0.62, 1.2, 0.35, '#2e3240', 0.1); at(pbox, px, 2.2, pz); s.add(pbox);
      const ped = {};
      [['red', 2.5], ['green', 1.92]].forEach(([c, y]) => {
        const tex = pedTexture(c === 'green');
        const m = new THREE.MeshStandardMaterial({ color: '#333', map: tex, emissive: '#000', emissiveMap: tex, roughness: 0.3 });
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.05), m); at(l, px, y, pz + 0.19 * side); s.add(l); ped[c] = m;
      });
      // Drückknopf
      const btn = rbox(0.2, 0.3, 0.15, '#ffd23f', 0.05); at(btn, px, 1.1, pz + 0.12 * side); s.add(btn);
      this.lightsMeshes.push({ car, ped, zx: ZX });
    }
    }
    this.updateLights();
  }

  updateLights() {
    const on = { red: '#ff3b30', yellow: '#ffcc00', green: '#34c759' };
    for (const L of this.lightsMeshes) {
      // Nur der Überweg, an dem man wartet, schaltet; die anderen bleiben grün für Autos
      const here = L.zx === this.zebraX;
      const carL = here ? this.carLight : 'green', pedL = here ? this.pedLight : 'red';
      for (const c of ['red', 'yellow', 'green']) {
        const active = carL === c;
        L.car[c].color.set(active ? on[c] : '#3a3a3a'); L.car[c].emissive.set(active ? on[c] : '#000'); L.car[c].emissiveIntensity = active ? 0.8 : 0;
      }
      for (const c of ['red', 'green']) {
        const active = pedL === c;
        L.ped[c].color.set(active ? on[c] : '#3a3a3a'); L.ped[c].emissive.set(active ? on[c] : '#000'); L.ped[c].emissiveIntensity = active ? 0.8 : 0;
      }
    }
  }

  buildGreenery() {
    // Stadtmöbel statt Wiese: Litfaßsäule, Fahrradständer, Poller, Hängelampen
    const s = this.scene;
    const col = new THREE.Group(); at(col, -23, 0, 8.2);
    col.add(at(cyl(0.9, 0.9, 3.6, '#2f6b4f', 24), 0, 1.8, 0));
    for (const [y, c] of [[1.2, '#ffd23f'], [2.0, '#ff6f9c'], [2.8, '#3c8ce8']]) col.add(at(cyl(0.93, 0.93, 0.6, c, 24), 0, y, 0));
    col.add(at(cyl(1.05, 1.05, 0.25, '#2f6b4f', 24), 0, 3.7, 0));
    const dome = sphere(0.7, '#2f6b4f'); dome.scale.y = 0.5; at(dome, 0, 3.85, 0); col.add(dome);
    s.add(col);
    // Bank
    const bench = new THREE.Group(); at(bench, -20, 0, 6.6);
    bench.add(at(rbox(2.4, 0.15, 0.7, '#e8a23a', 0.06), 0, 0.6, 0));
    bench.add(at(rbox(2.4, 0.5, 0.12, '#e8a23a', 0.06), 0, 1.0, 0.3));
    for (const sx of [-1, 1]) bench.add(at(rbox(0.15, 0.6, 0.6, '#4a4f5c', 0.05), sx * 1, 0.3, 0));
    s.add(bench);
    // Fahrradständer mit Rädern
    for (const bx of [6, 7.2, 8.4]) {
      const st = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 16, Math.PI), mat('#9aa3ad')); at(st, bx, 0.2, 6.8); st.rotation.y = Math.PI / 2; s.add(st);
      if (bx !== 7.2) { const bike = this.makeBike(true); bike.group.position.set(bx + 0.3, 0.1, 6.8); bike.group.rotation.y = Math.PI / 2; s.add(bike.group); }
    }
    // Poller
    // Büsche in Kübeln zum Antippen (Vogel fliegt heraus, Schmetterlinge)
    this.pokes = new Antippen(s);
    this.pokes.addBushes([-66, -52.5, -40.5, -28.5, -10.5, 1.5, 10.5, 25.5, 37.5, 58, 68, 92], CURB_NEAR + 0.65);   // zwischen den Pollern, hinter der Figur
    for (let x = -57; x <= 35; x += 3) { if (ZEBRAS.some(z => Math.abs(x - z) < 2.5)) continue; const p = cyl(0.12, 0.14, 0.8, '#3e4a5e', 10); at(p, x, 0.5, CURB_NEAR + 0.6); s.add(p); const c = sphere(0.13, '#3e4a5e', 10, 6); at(c, x, 0.9, CURB_NEAR + 0.6); s.add(c); }
    // Hängelampen über der Straße: Kabel vom Haus hinten zu einem schlanken Mast am vorderen Bordstein
    const wireM = new THREE.LineBasicMaterial({ color: '#555' });
    const MZ = CURB_NEAR + 0.45;
    for (const x of [-34, -18, -2, 14, 30]) {
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 9, -6.3), new THREE.Vector3(x, 7.6, -1.0), new THREE.Vector3(x, 8.3, MZ)]), wireM));
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 0.3, 16), mat('#d9dde2')); at(lamp, x, 7.4, -1.0); s.add(lamp);
      const glow = sphere(0.22, mat('#fff7cf', { emissive: '#fff0a0', emissiveIntensity: 0.4 })); at(glow, x, 7.25, -1.0); s.add(glow);
      const mast = cyl(0.07, 0.1, 8.4, '#3e4a5e', 10); at(mast, x, 4.2, MZ); s.add(mast);
      s.add(at(cyl(0.18, 0.2, 0.3, '#3e4a5e', 10), x, 0.3, MZ));
      s.add(at(sphere(0.13, '#3e4a5e', 10, 8), x, 8.4, MZ));
    }
  }

  // ---------- Fahrzeuge ----------
  makeCar() {
    const g = new THREE.Group();
    const col = pick(['#e8463c', '#3c8ce8', '#f5c531', '#45b860', '#ff8fb8', '#9a5ce0', '#ff9a2e']);
    g.add(at(rbox(2.6, 0.8, 1.4, col, 0.3), 0, 0.75, 0));
    g.add(at(rbox(1.5, 0.75, 1.25, '#ffffff', 0.25), -0.15, 1.45, 0));
    g.add(at(rbox(1.3, 0.55, 1.3, '#8fd0ff', 0.15), -0.15, 1.47, 0));
    for (const [x, z] of [[-0.8, 0.65], [0.8, 0.65], [-0.8, -0.65], [0.8, -0.65]]) {
      const w = cyl(0.36, 0.36, 0.3, '#2b2b33', 16); w.rotation.x = Math.PI / 2; at(w, x, 0.36, z); g.add(w);
      const hub = cyl(0.15, 0.15, 0.32, '#dddddd', 12); hub.rotation.x = Math.PI / 2; at(hub, x, 0.36, z); g.add(hub);
    }
    for (const z of [-0.45, 0.45]) { const hl = sphere(0.14, mat('#fffbe0', { emissive: '#fff3a0', emissiveIntensity: 0.4 })); at(hl, 1.3, 0.85, z); g.add(hl); }
    return { group: g, len: 2.6, speed: 5.5, type: 'car' };
  }
  makeBike(parked = false) {
    const g = new THREE.Group();
    const col = pick(['#e8463c', '#3c8ce8', '#45b860', '#9a5ce0']);
    for (const x of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 20), mat('#2b2b33')); at(w, x, 0.4, 0); w.castShadow = true; g.add(w); }
    const f1 = rbox(1.2, 0.08, 0.08, col, 0.03); at(f1, 0, 0.75, 0); g.add(f1);
    const f2 = rbox(0.08, 0.6, 0.08, col, 0.03); at(f2, -0.3, 0.6, 0); g.add(f2);
    const f3 = rbox(0.08, 0.7, 0.08, col, 0.03); at(f3, 0.55, 0.75, 0); g.add(f3);
    const bar = rbox(0.08, 0.08, 0.6, '#555', 0.03); at(bar, 0.55, 1.1, 0); g.add(bar);
    if (parked) return { group: g };
    const fam = familyPeople(this.app).filter(f => f.age === 'adult');
    const rider = fam.length && Math.random() < 0.3 ? makePerson(pick(fam))
      : new Person({ look: pick(['man', 'woman', 'grandpa', 'boy', 'girl']), age: 'adult', colors: randomColors() });
    rider.setPose('sit'); rider.sitHeight = 0.85; rider.group.rotation.y = Math.PI / 2; at(rider.group, -0.25, 0, 0);
    rider.arms.forEach(a => { a.rotation.x = -1.2; });
    g.add(rider.group);
    return { group: g, len: 1.6, speed: 3.6, type: 'bike', rider };
  }

  spawnVehicle() {
    const v = Math.random() < 0.65 ? this.makeCar() : this.makeBike();
    v.dir = Math.random() < 0.5 ? 1 : -1;
    v.z = v.dir > 0 ? 1.3 : -1.3;
    v.x = v.dir > 0 ? X_MIN - 8 : X_MAX + 8;
    v.v = v.speed;
    v.group.rotation.y = v.dir > 0 ? 0 : Math.PI;
    v.group.position.set(v.x, 0.05, v.z);
    v.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.scene.add(v.group);
    this.vehicles.push(v);
  }

  updateVehicles(dt, time) {
    // wer ist gerade auf der Fahrbahn oder steht direkt am Bordstein?
    this.onRoad = (this.party?.members || []).map(m => m.position).concat((this.app.leashObj?.cats || []).map(c => c.position)).filter(p => p.z > CURB_FAR - 0.4 && p.z < CURB_NEAR + 0.4);
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = rand(4, 9); if (this.vehicles.length < 4) this.spawnVehicle(); }
    for (const v of this.vehicles) {
      const front = v.x + v.dir * v.len / 2;
      const stopAt = this.zebraX - v.dir * 3.2;    // Haltelinie (mit Sicherheitsabstand)
      let target = v.speed;
      const before = (stopAt - front) * v.dir; // >0: noch vor der Linie
      if (this.carLight !== 'green' && before > -0.2) target = Math.min(target, Math.max(0, before - 0.1) * 1.6);
      // Sicherheit zuerst: steht irgendwer (auch das mitlaufende Kind) auf der Fahrbahn, hält jedes Fahrzeug weit davor an
      for (const p of this.onRoad || []) {
        const gap = (p.x - front) * v.dir;            // >0: Person liegt vor dem Fahrzeug
        if (gap > -0.5) target = Math.min(target, Math.max(0, gap - 3.0) * 1.2);
      }
      // Abstand zum Vordermann
      for (const o of this.vehicles) {
        if (o === v || o.dir !== v.dir) continue;
        const gap = (o.x - v.x) * v.dir - (o.len + v.len) / 2;
        if (gap > 0 && gap < 6) target = Math.min(target, Math.max(0, gap - 0.8) * 1.5);
      }
      if (v.isBus) target = Math.min(target, Math.max(0, (v.toX - v.x) * v.dir) * 1.2);   // Stadtbus hält an der Ziel-Haltestelle
      v.v += (target - v.v) * clamp(dt * (target < v.v ? 7 : 3), 0, 1);   // kräftig bremsen, sanft anfahren
      v.x += v.dir * v.v * dt;
      v.group.position.x = v.x;
      if (v.rider) {
        const pedal = time * v.v * 2;
        v.rider.legs.forEach((l, i) => { l.rotation.x = -1.3 + Math.sin(pedal + i * Math.PI) * 0.4; });
      }
    }
    this.vehicles = this.vehicles.filter(v => {
      const out = v.dir > 0 ? v.x > X_MAX + 12 : v.x < X_MIN - 12;
      if (out) this.scene.remove(v.group);
      return !out;
    });
  }

  carsInZebra() {
    return this.vehicles.some(v => Math.abs(v.x - this.zebraX) < v.len / 2 + 2.5);
  }

  // Fährt noch ein Fahrzeug auf den Zebrastreifen zu? (nah und noch nicht ganz stehend)
  carsApproaching() {
    return this.vehicles.some(v => {
      const front = v.x + v.dir * v.len / 2;
      const before = (this.zebraX - front) * v.dir;
      return before > -1 && before < 12 && v.v > 0.3;
    });
  }

  // ---------- Spielablauf ----------
  enter(from) {
    const app = this.app;
    this.party = app.party;
    this.scene.add(this.party.group);
    this.refreshLots();
    this.refreshFest();
    const fromLot = from && Object.keys(LOTS).find(id => from === id || from === 'lot_' + id || (id === 'park' && from === 'site'));
    const fromShop = fromLot ? this.lotShops[fromLot] : SHOPS.find(s => s.id === from || (from === 'market' && s.id === 'grocery'));
    if (from === 'ride') {
      this.party.placeAt((this.app.busStopX ?? -14) + 2.6, 5.4, 0);
    } else if (fromShop) {
      this.party.placeAt(fromShop.door.x, FAR_Z + 0.4, 0);
      // kommt gerade aus der Tür: Tür steht offen und geht hinter einem zu
      fromShop.doorOpen = true; if (fromShop.doorPivot) fromShop.doorPivot.rotation.y = -1.4;
      setTimeout(() => { fromShop.doorOpen = false; }, 900);
    } else {
      this.party.placeAt(-16, NEAR_Z, Math.PI / 2);
      setTimeout(() => this.party.leader.wave(), 600);
    }
    this.party.members.forEach(m => m.setPose('stand'));
    this.party.leader.setBasket(!!app.profile?.basket);
    // Hinweise direkt über der Ladentür (fest an der Fassade, schweben nicht frei über das Bild):
    // Zettel am Lebensmittelladen, solange eingekauft werden muss; Korb am Café, wenn der Korb voll ist.
    if (!this.hintSprites) {
      this.hintSprites = [['grocery', '📝', 'shopping'], ['cafe', '🧺', 'basket']].map(([id, icon, flag]) => {
        const shop = SHOPS.find(s => s.id === id);
        const sp = iconSprite(icon, 1.1);
        sp.position.set(shop.door.x, 3.95, FAR_Z + 0.3);
        sp.userData.shop = shop; sp.userData.item = true; sp.userData.flag = flag;
        this.scene.add(sp);
        return sp;
      });
    }
    this.refreshSigns();
    this.addWindowCats();
    for (let i = 0; i < 3; i++) this.spawnVehicleAtRandom();
    this.camX = this.party.leader.position.x;
  }
  // Lebensmittel-Schild hüpft, solange ein Einkaufszettel offen ist
  refreshSigns() {
    for (const sp of this.hintSprites || []) sp.visible = !!this.app.profile?.[sp.userData.flag];
  }
  spawnVehicleAtRandom() { this.spawnVehicle(); const v = this.vehicles[this.vehicles.length - 1]; v.x = rand(X_MIN, X_MAX); if (ZEBRAS.some(z => Math.abs(v.x - z) < 6)) v.x += 12; v.group.position.x = v.x; }

  // Ein, zwei der Katzen, die heute im Café sind, laufen auf der Fensterbank hin und her
  addWindowCats() {
    this.removeWindowCats();
    const app = this.app;
    if (!app.todayCats) app.todayCats = pickCats(app.profile);
    const names = app.todayCats.filter(n => !(app.leash || []).includes(n)).sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.5 ? 1 : 2);
    this.windowCats = names.map((n, i) => {
      const cat = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), null);
      cat.group.scale.setScalar(0.95);
      cat.position.set(-3.6 + i * 2.2, 0.7, 0.5);
      cat.facing = cat.targetFacing = Math.PI / 2;
      cat.stateT = rand(0.5, 2);
      this.cafeHouse.add(cat.group);
      return cat;
    });
  }
  removeWindowCats() { (this.windowCats || []).forEach(c => this.cafeHouse.remove(c.group)); this.windowCats = []; }

  exit() {
    if (this.cityRide) { clearTimeout(this.cityRide.timer); this.cityRide.v.isBus = false; this.cityRide = null; }
    this.setPartyHidden(false);
    this.removeWindowCats();
    this.allShops().forEach(s => { s.doorOpen = false; if (s.doorPivot) s.doorPivot.rotation.y = 0; });
    this.entering = false;
    this.labels.forEach(l => l.remove()); this.labels = [];
    this.scene.remove(this.party.group);
    this.vehicles.forEach(v => this.scene.remove(v.group)); this.vehicles = [];
    this.crossing?.timer?.remove(); clearInterval(this.releaseIv);
    this.crossing = null; this.carLight = 'green'; this.pedLight = 'red'; this.updateLights();
  }

  side(z) { return z > 0 ? 1 : -1; }

  onTap(hit) {
    if (this.crossing && this.crossing.phase !== 'done') return; // während des Überquerens kurz warten
    if (this.cityRide) return;                                    // im Stadtbus: nur zuschauen
    const poke = findPoke(hit.object);   // Busch, Katze am Fenster, Taube, Leute am Fenster
    if (poke) return poke();
    const shop = hit.object?.userData.shop;
    if (shop) return this.goShop(shop);
    if (hit.object?.userData.busstop !== undefined) return this.goBusStop(hit.object.userData.busstop);
    if (!hit.point) return;
    let { x, z } = hit.point;
    x = clamp(x, X_MIN, X_MAX);
    // Ziel immer auf einem Gehweg
    if (z > CURB_FAR && z < CURB_NEAR) z = z > 0 ? NEAR_Z - 0.4 : FAR_Z + 0.4;
    z = z > 0 ? clamp(z, CURB_NEAR + 0.6, 5.6) : clamp(z, -5.4, CURB_FAR - 0.6);
    this.walkPlayerTo(x, z);
    this.app.ui.tapMarker(hit.point);
  }

  walkPlayerTo(x, z, then) {
    const L = this.party.leader;
    const mySide = this.side(L.position.z), toSide = this.side(z);
    if (mySide === toSide) { L.walkTo([new THREE.Vector3(x, 0, z)], then); return; }
    // zum nächstgelegenen Zebrastreifen (kürzester Weg insgesamt)
    const lx = L.position.x;
    const ZX = ZEBRAS.reduce((b, zx) => (Math.abs(lx - zx) + Math.abs(zx - x) < Math.abs(lx - b) + Math.abs(b - x) ? zx : b));
    const curbZ = mySide > 0 ? CURB_NEAR + 0.5 : CURB_FAR - 0.5;
    const otherZ = mySide > 0 ? CURB_FAR - 0.5 : CURB_NEAR + 0.5;
    L.walkTo([new THREE.Vector3(ZX, 0, curbZ)], () => this.startCrossing(ZX, otherZ, () => L.walkTo([new THREE.Vector3(x, 0, z)], then)));
  }

  startCrossing(ZX, otherZ, then) {
    const L = this.party.leader;
    // anderer Überweg als zuletzt: alte Ampel sofort wieder auf Grün für Autos
    if (this.zebraX !== ZX) { clearInterval(this.releaseIv); this.carLight = 'green'; this.pedLight = 'red'; this.zebraX = ZX; this.updateLights(); }
    L.faceTowards(ZX, otherZ);
    this.crossing = { phase: 'look', t: 0, otherZ, then, shown: 0 };
    // Countdown an der Ampel: zeigt, wann es grün wird
    const side = L.position.z > 0 ? 1 : -1;
    const el = document.createElement('div'); el.className = 'ped-timer';
    el.innerHTML = '<span class="pt-light red"></span><span class="pt-num">3</span>';
    const anchor = new THREE.Vector3(ZX + (side > 0 ? -2.1 : 2.1), 4.7, side > 0 ? CURB_NEAR + 0.4 : CURB_FAR - 0.4);
    this.crossing.timer = this.app.labels.add(el, anchor, 0);
    this.crossing.timerEl = el;
    L.lookAround(2.4);
    this.app.ui.bubble(L.group, '👀', 'street.look', 2.6);
    say(t('street.look'));
  }

  updateCrossing(dt) {
    const c = this.crossing;
    if (!c || c.phase === 'done') return;
    c.t += dt;
    if (c.phase === 'look' && c.t > 0.5 && this.carLight === 'green') { this.carLight = 'yellow'; this.updateLights(); }
    if (c.phase === 'look' && c.t > 1.5 && this.carLight === 'yellow') { this.carLight = 'red'; this.updateLights(); }
    if (c.phase === 'look' && c.timerEl) {
      const left = Math.max(1, 3 - Math.floor(c.t));
      if (left !== c.shown) {
        c.shown = left;
        const n = c.timerEl.querySelector('.pt-num');
        n.textContent = left; n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick');
        sfx.beep();
      }
    }
    if (c.phase === 'look' && c.t > 3 && this.carLight === 'red' && !this.carsInZebra() && !this.carsApproaching()) {
      this.pedLight = 'green'; this.updateLights();
      if (c.timerEl) {
        c.timerEl.innerHTML = '<span class="pt-light green"></span><span class="pt-num go">🚶</span>';

      }
      c.phase = 'go';
      sfx.chime();
      this.app.ui.bubble(this.party.leader.group, '🟢', 'street.green', 2);
      chat(t('street.green'));
      setTimeout(() => {
        this.party.leader.walkTo([new THREE.Vector3(this.zebraX, 0, c.otherZ)], () => {
          c.phase = 'done';
          this.pedLight = 'red'; this.updateLights();
          c.timer?.remove();
          this.releaseCars();
          c.then && c.then();
        });
      }, 500);
    }
  }

  // Katzen an der Leine bleiben auf dem Gehweg, solange die Figur dort ist
  leashClamp(p, wp) {
    if (wp.z > CURB_NEAR) p.z = Math.max(p.z, CURB_NEAR + 0.7);
    else if (wp.z < CURB_FAR) p.z = Math.min(p.z, CURB_FAR - 0.7);
  }

  // Begleitung läuft auf dem Gehweg neben der Spielfigur, nie am Fahrbahnrand
  keepOnSidewalk(dt) {
    const k = clamp(dt * 8, 0, 1), Lz = this.party.leader.position.z;
    for (const f of this.party.followers) {
      const z = f.position.z;
      if (Lz > CURB_NEAR && z > CURB_NEAR - 0.2 && z < CURB_NEAR + 0.7) f.position.z += (CURB_NEAR + 0.7 - z) * k;
      else if (Lz < CURB_FAR && z < CURB_FAR + 0.2 && z > CURB_FAR - 0.7) f.position.z += (CURB_FAR - 0.7 - z) * k;
    }
  }

  // Autos erst wieder grün, wenn wirklich alle (auch das Kind) die Fahrbahn verlassen haben
  releaseCars() {
    clearInterval(this.releaseIv);
    let clear = 0;
    this.releaseIv = setInterval(() => {
      if (this.crossing && this.crossing.phase !== 'done') { clearInterval(this.releaseIv); return; }
      clear = (this.onRoad && this.onRoad.length) ? 0 : clear + 1;
      if (clear >= 4) { clearInterval(this.releaseIv); this.carLight = 'green'; this.updateLights(); }
    }, 500);
  }

  goCafe() { this.goShop(SHOPS.find(s => s.id === 'cafe')); }

  goShop(shop) {
    if (this.crossing && this.crossing.phase !== 'done') return;
    sfx.tap();
    say(t(shop.sign)); // Ladenname vorlesen, wenn man die Fassade antippt
    this.walkPlayerTo(shop.door.x, FAR_Z + 0.2, () => {
      const L = this.party.leader;
      L.faceTowards(shop.door.x, -10);
      // Tür auf, durchgehen, dann drinnen weiter
      const walkIn = (go) => {
        if (this.entering) return;
        this.entering = true;
        shop.doorOpen = true; sfx.bell();
        setTimeout(() => {
          L.walkTo([new THREE.Vector3(shop.door.x + 0.1, 0, FAR_Z - 1.1)], () => { go(); });
          setTimeout(() => { this.entering = false; }, 1500);
        }, 450);
      };
      const scene = shop.id === 'grocery' ? 'market' : shop.id;
      if (this.app.scenes[scene]) {
        walkIn(() => this.app.go(scene));
      } else {
        L.jump();
        this.app.ui.bubble(L.group, '🚧', 'street.soon', 2.5);
        say(t(shop.sign) + '. ' + t('street.soon'));
      }
    });
  }

  update(dt, time) {
    this.party.update(dt, time);
    this.snow?.update(dt, this.camX || 0);
    this.keepOnSidewalk(dt);
    for (const sp of this.hintSprites || []) sp.position.y = 3.95 + Math.sin(time * 3) * 0.12;
    for (const c of this.windowCats || []) {
      c.update(dt, time, () => new THREE.Vector3(rand(-3.8, 0.1), 0, 0.5));
      c.position.y = 0.7; c.position.z = 0.5;
    }
    const all = this.allShops();
    for (const s of all) if (s.barrier) s.barrier.rotation.z += ((s.doorOpen ? 1.35 : 0) - s.barrier.rotation.z) * clamp(dt * 5, 0, 1);
    for (const s of all) if (s.doorPivot) s.doorPivot.rotation.y += ((s.doorOpen ? -1.4 : 0) - s.doorPivot.rotation.y) * clamp(dt * 6, 0, 1);
    this.pokes?.update(dt, time, this.camX || 0);
    (this.walkers ||= new Passanten(this)).update(dt, time, this.camX || 0);   // Spaziergänger
    this.life?.update(dt, time, this.camX || 0, this.camera.aspect < 1 ? 17 : 11);   // nur Fenster, die man auch sieht
    this.updateVehicles(dt, time);
    this.updateCityBus(dt);
    this.updateCrossing(dt);
    // Kamera folgt
    const px = clamp(this.party.leader.position.x, -82, X_MAX - 4);
    this.camX += (px - this.camX) * clamp(dt * 2.5, 0, 1);
    const aspect = this.camera.aspect;
    const dist = aspect < 1 ? 1.7 : aspect < 1.4 ? 1.25 : aspect > 1.9 ? 0.82 : 1;
    this.camera.position.set(this.camX, 13 * dist, 21 * dist);
    this.camera.lookAt(this.camX, 2.4, -2.5);
    this.sun.position.set(this.camX + 8, 18, 12); this.sun.target.position.set(this.camX, 0, 0);
  }
}
