// Start des Spiels: Bildschirme, 3D-Darstellung, Antippen, Spielstände.
import * as THREE from './vendor/three.module.min.js';
import { UI, Labels, displayName, clearGhosts } from './ui.js';
import { save, newProfile } from './save.js';
import { Party } from './people.js';
import { FIGURES, CAT_NAMES } from './data.js';
import { Cat, coatFor } from './cats.js';
import { Street } from './street.js';
import { Cafe } from './cafe.js';
import { Markt } from './markt.js';
import { KatzenLaden } from './katzenladen.js';
import { ModeLaden } from './modeladen.js';
import { Spielplatz } from './spielplatz.js';
import { Schule } from './schule.js';
import { Kletterhalle, Turnhalle } from './sport.js';
import { Baustelle } from './baustelle.js';
import { Marktplatz } from './marktplatz.js';
import { Eisdiele } from './eisdiele.js';
import { Park } from './park.js';
import { Fahrt } from './fahrt.js';
import { Bauernhof } from './bauernhof.js';
import { See } from './see.js';
import { Freizeitpark } from './freizeitpark.js';
import { Volksfest } from './volksfest.js';
import { Hundeschule } from './hundeschule.js';
import { Katzenarzt } from './katzenarzt.js';
import { Baeckerei } from './baeckerei.js';
import { Patisserie } from './patisserie.js';
import { Salon } from './salon.js';
import { Museum } from './museum.js';
import { Schwimmhalle } from './schwimmhalle.js';
import { Fussballplatz } from './fussball.js';
import { Katzenfriseur } from './friseur.js';
import { Zuhause, askFamily, applyCompanion } from './zuhause.js';
import { openMap, helpButton, openIntro, markVisited } from './stadtplan.js';
import { planButton, openPlan, planDone } from './tagesplan.js';
import { Leash } from './leine.js';
import { unlockAudio, setSound, soundOn, sfx, say } from './audio.js';
import { setLang, t } from './i18n.js';
import { warmCache } from './stimme.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const app = {
  renderer,
  profile: null,
  party: null,
  current: null,
  scenes: {},
  labels: new Labels(document.getElementById('labels')),
  soundOn,
  setSound(on) { setSound(on); save.setSetting('sound', on); },
  saveProfile() { if (app.profile) save.upsert(app.profile); },
};
app.ui = new UI(app);
const catPics = new Map();
app.catPortrait = (name) => {
  const key = name + (app.profile?.collars?.[name] || '');
  if (!catPics.has(key)) catPics.set(key, preview.catSnapshot(name));
  return catPics.get(key);
};
// groß gewordene Kätzchen: Fell wie im Körbchen
app.kittenPortrait = (coatName) => {
  const key = 'kit:' + coatName;
  if (!catPics.has(key)) catPics.set(key, preview.catSnapshot(coatName, 180, coatFor(coatName)));
  return catPics.get(key);
};
window.__app = app; // für automatische Tests

// Drehende 3D-Katze für den Steckbrief im Album (eigener kleiner Renderer, nur solange offen)
let viewer = null;
app.catViewer = (container, name) => {
  if (!viewer) {
    const c = document.createElement('canvas'); c.className = 'cat-viewer';
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#d8c8b0', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(3, 5, 6); scene.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    cam.position.set(0, 1.0, 3.4); cam.lookAt(0, 0.45, 0);
    viewer = { c, r, scene, cam, cat: null, run: 0 };
    // mit dem Finger drehen
    let dx = null;
    c.addEventListener('pointerdown', (e) => { dx = e.clientX; viewer.drag = true; });
    window.addEventListener('pointerup', () => { dx = null; viewer.drag = false; });
    c.addEventListener('pointermove', (e) => { if (dx === null || !viewer.cat) return; viewer.cat.facing += (e.clientX - dx) * 0.012; viewer.cat.targetFacing = viewer.cat.facing; dx = e.clientX; });
  }
  const v = viewer;
  if (v.cat) v.scene.remove(v.cat.group);
  const cat = new Cat(name, coatFor(name, (CAT_NAMES.indexOf(name) + 1) / 26), null);
  const col = app.profile?.collars?.[name]; if (col) cat.setCollar(col);
  cat.play('sit', 1e6);
  v.scene.add(cat.group); v.cat = cat;
  container.appendChild(v.c);
  const token = ++v.run;
  let last = performance.now(), time = 0;
  const loop = () => {
    if (token !== v.run || !v.c.isConnected) return;
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1); last = now; time += dt;
    const w = v.c.clientWidth, hgt = v.c.clientHeight;
    if (w && hgt) {
      if (v.c.width !== Math.floor(w * v.r.getPixelRatio())) v.r.setSize(w, hgt, false);
      v.cam.aspect = w / hgt; v.cam.updateProjectionMatrix();
      if (!v.drag) { cat.facing += dt * 0.7; cat.targetFacing = cat.facing; }
      cat.update(dt, time, null);
      v.r.render(v.scene, v.cam);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return () => { v.run++; v.c.remove(); };
};
setSound(save.settings().sound !== false);
setLang(save.settings().lang || 'de');
// Sprache wechseln: Szenen mit Schildern neu bauen
app.setLang = (l) => {
  setLang(l); save.setSetting('lang', l);
  warmCache(l); // nur die Aufnahmen dieser Sprache aufs Gerät
  const playing = !!app.current;
  leaveWorld();
  app.scenes = {};
  thumbs = null;
  if (playing && app.profile) startGame(app.profile); else toProfiles();
};

// ---------- Vorschau-Renderer (Figurenwahl & Porträts) ----------
const preview = (() => {
  const c = document.createElement('canvas');
  c.className = 'preview-canvas';
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#d8c8b0', 2.0));
  const d = new THREE.DirectionalLight('#ffffff', 1.8); d.position.set(3, 5, 6); scene.add(d);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  let party = null, spin = 0, active = false;
  const api = {
    canvas: c,
    set(profile) {
      if (party) scene.remove(party.group);
      const fig = FIGURES.find(f => f.id === profile.figure);
      party = new Party(fig, profile.colors);
      party.members.forEach((m, i) => { m.position.set(i ? 0.95 : (party.members.length > 1 ? -0.35 : 0), 0, 0); const w = profile.wear?.[i]; if (w && w.length) m.setWear(w); if (profile.hairdo?.[i]) m.setHairdo(profile.hairdo[i]); });
      scene.add(party.group);
      party.leader.wave(1.2);
    },
    start() { active = true; },
    stop() { active = false; },
    tick(dt, time) {
      if (!active || !party) return;
      const w = c.clientWidth, hgt = c.clientHeight;
      if (!w || !hgt) return;
      if (c.width !== Math.floor(w * r.getPixelRatio())) { r.setSize(w, hgt, false); }
      cam.aspect = w / hgt; cam.updateProjectionMatrix();
      cam.position.set(0, 1.6, 6.2); cam.lookAt(0.2, 1.05, 0);
      spin += dt * 0.6;
      party.group.rotation.y = Math.sin(spin) * 0.5;
      party.members.forEach(m => m.update(dt, time));
      r.render(scene, cam);
    },
    // Kopf-und-Schulter-Bild als Datenbild
    snapshot(profile, size = 160) {
      const fig = FIGURES.find(f => f.id === profile.figure);
      const p = new Party(fig, profile.colors);
      p.members.forEach((m, i) => { m.position.set(i ? 0.8 : (p.members.length > 1 ? -0.3 : 0), 0, i ? -0.3 : 0); const w = profile.wear?.[i]; if (w && w.length) m.setWear(w); if (profile.hairdo?.[i]) m.setHairdo(profile.hairdo[i]); m.update(0.016, 0); });
      const s2 = new THREE.Scene();
      s2.add(new THREE.HemisphereLight('#ffffff', '#d8c8b0', 2.0));
      const dl = new THREE.DirectionalLight('#ffffff', 1.8); dl.position.set(3, 5, 6); s2.add(dl);
      s2.add(p.group);
      const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      const two = p.members.length > 1;
      const topY = p.leader.age === 'child' ? 1.3 : 1.9;
      cm.position.set(two ? 0.25 : 0, topY, two ? 5.2 : 3.6); cm.lookAt(two ? 0.25 : 0, topY - 0.25, 0);
      const ow = c.width, oh = c.height, opr = r.getPixelRatio();
      r.setPixelRatio(1); r.setSize(size, size, false);
      r.render(s2, cm);
      const url = c.toDataURL('image/png');
      r.setPixelRatio(opr); r.setSize(ow / opr, oh / opr, false);
      return url;
    },
    // Porträt einer Katze (für Stickeralbum)
    catSnapshot(name, size = 180, coat = null) {
      const cat = new Cat(name, coat || coatFor(name, (CAT_NAMES.indexOf(name) + 1) / 26), null);
      const col = app.profile?.collars?.[name]; if (col) cat.setCollar(col);
      cat.facing = cat.targetFacing = 0.45;
      cat.play('sit', 100); cat.update(0.5, 0, null);
      const s2 = new THREE.Scene();
      s2.add(new THREE.HemisphereLight('#ffffff', '#d8c8b0', 2.2));
      const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(3, 5, 6); s2.add(dl);
      s2.add(cat.group);
      const cm = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      cm.position.set(0.2, 0.9, 2.6); cm.lookAt(0.05, 0.5, 0);
      const ow = c.width, oh = c.height, opr = r.getPixelRatio();
      r.setPixelRatio(1); r.setSize(size, size, false);
      r.render(s2, cm);
      const url = c.toDataURL('image/png');
      r.setPixelRatio(opr); r.setSize(ow / opr || 1, oh / opr || 1, false);
      return url;
    },
  };
  return api;
})();

// ---------- Bildschirme ----------
function toProfiles() {
  leaveWorld();
  preview.stop();
  app.ui.showHud(false);
  app.ui.profilesScreen(save.profiles(), {
    onPlay: (p) => startGame(p),
    onNew: () => openCreator({ ...newProfile(), level: null }, true),
    onEdit: (p) => openCreator(structuredClone(p), false),
  });
}
app.toProfiles = toProfiles;

let thumbs = null;
function openCreator(p, isNew) {
  if (!thumbs) {
    thumbs = {};
    for (const f of FIGURES) thumbs[f.id] = preview.snapshot({ figure: f.id, colors: null }, 120);
  }
  app.ui.createScreen(p, {
    thumbs, preview,
    onBack: () => toProfiles(),
    onDelete: isNew ? null : () => { save.remove(p.id); toProfiles(); },
    onSave: (prof) => {
      prof.portrait = preview.snapshot(prof, 160);
      save.upsert(prof);
      startGame(prof);
    },
  });
  preview.start();
}

function startGame(p) {
  preview.stop();
  app.profile = save.get(p.id) || p;
  const fig = FIGURES.find(f => f.id === app.profile.figure) || FIGURES[0];
  app.party = new Party(fig, app.profile.colors);
  app.party.members.forEach((m, i) => { const w = app.profile.wear?.[i]; if (w && w.length) m.setWear(w); if (app.profile.hairdo?.[i]) m.setHairdo(app.profile.hairdo[i]); });
  app.ui.showScreen('none');
  app.ui.showHud(true);
  app.party.setLeader(app.profile.leader || 0);
  applyCompanion(app);   // wer aus der Familie zuletzt mitgekommen ist
  hudName();
  document.querySelector('#hud-portrait').src = app.profile.portrait || '';
  app.ui.setCoins(app.profile.coins);
  app.ui.shoppingHud(app.profile.shopping);
  // Café-Einrichtung gehört zum Spielstand: bei anderem Kind neu bauen
  if (app.scenesFor !== app.profile.id) { app.scenes = {}; app.scenesFor = app.profile.id; app.todayCats = null; }
  if (!app.scenes.street) app.scenes.street = new Street(app);
  if (!app.scenes.cafe) app.scenes.cafe = new Cafe(app);
  if (!app.scenes.market) app.scenes.market = new Markt(app);
  if (!app.scenes.catshop) app.scenes.catshop = new KatzenLaden(app);
  if (!app.scenes.fashion) app.scenes.fashion = new ModeLaden(app);
  if (!app.scenes.playground) app.scenes.playground = new Spielplatz(app);
  if (!app.scenes.school) app.scenes.school = new Schule(app);
  if (!app.scenes.climb) app.scenes.climb = new Kletterhalle(app);
  if (!app.scenes.gym) app.scenes.gym = new Turnhalle(app);
  if (!app.scenes.site) app.scenes.site = new Baustelle(app);
  // Bauplätze und die fertigen Orte (welcher davon zu sehen ist, entscheidet die Straße)
  if (!app.scenes.lot_marketplace) app.scenes.lot_marketplace = new Baustelle(app, 'marketplace');
  if (!app.scenes.marketplace) app.scenes.marketplace = new Marktplatz(app);
  if (!app.scenes.lot_icecream) app.scenes.lot_icecream = new Baustelle(app, 'icecream');
  if (!app.scenes.icecream) app.scenes.icecream = new Eisdiele(app);
  if (!app.scenes.park) app.scenes.park = new Park(app);
  if (!app.scenes.ride) app.scenes.ride = new Fahrt(app);
  if (!app.scenes.farm) app.scenes.farm = new Bauernhof(app);
  if (!app.scenes.lake) app.scenes.lake = new See(app);
  if (!app.scenes.fun) app.scenes.fun = new Freizeitpark(app);
  if (!app.scenes.fest) app.scenes.fest = new Volksfest(app);
  if (!app.scenes.dogschool) app.scenes.dogschool = new Hundeschule(app);
  if (!app.scenes.vet) app.scenes.vet = new Katzenarzt(app);
  if (!app.scenes.bakery) app.scenes.bakery = new Baeckerei(app);
  if (!app.scenes.patisserie) app.scenes.patisserie = new Patisserie(app);
  if (!app.scenes.salon) app.scenes.salon = new Salon(app);
  if (!app.scenes.museum) app.scenes.museum = new Museum(app);
  if (!app.scenes.pool) app.scenes.pool = new Schwimmhalle(app);
  if (!app.scenes.football) app.scenes.football = new Fussballplatz(app);
  for (const id of ['vet', 'bakery', 'patisserie', 'salon', 'museum', 'pool', 'football']) if (!app.scenes['lot_' + id]) app.scenes['lot_' + id] = new Baustelle(app, id);
  if (!app.scenes.lot_dogschool) app.scenes.lot_dogschool = new Baustelle(app, 'dogschool');
  if (!app.scenes.groom) app.scenes.groom = new Katzenfriseur(app);
  if (!app.scenes.home) app.scenes.home = new Zuhause(app);
  // Tagesplan erst jetzt: er prüft, welche Orte schon gebaut sind
  planButton(app);
  fade(() => enterScene('street', null));
  // beim allerersten Spielen erklärt Biscat kurz, wie alles geht
  // neue Spielstände: erst fragen, wer zu Hause wohnt (nur ich / meine Familie), dann die Einleitung
  if (!app.profile.introDone) setTimeout(() => {
    if (!app.profile || app.profile.introDone || app.ui.isOpen()) return;
    if (!app.profile.familyAsked) askFamily(app, () => { if (app.profile && !app.profile.introDone) openIntro(app); });
    else openIntro(app);
  }, 1500);
}

function leaveWorld() {
  document.getElementById('btn-help')?.classList.add('hidden');
  if (app.current) { app.current.exit(); app.current = null; }
  app.labels.clear();
  app.ui.closeAll();
  if (app.profile) app.saveProfile();
}

function enterScene(name, from) {
  clearGhosts();
  app.leashObj?.dispose(); app.leashObj = null;
  if (app.current) app.current.exit();
  app.current = app.scenes[name];
  app.currentName = name;
  app.current.enter(from);
  markVisited(app, name);
  helpButton(app);
  // Münzen nur dort zeigen, wo man sie braucht (Café, Läden); sonst stehen sie im Rädchen-Menü
  document.getElementById('coins').classList.toggle('away', !['cafe', 'market', 'catshop', 'fashion', 'marketplace', 'icecream', 'bakery', 'patisserie'].includes(name));
  // Katzen an der Leine kommen überallhin mit, nur im Café sind sie wieder frei
  if (name !== 'cafe' && name !== 'ride' && app.leash?.length) { app.leashObj = new Leash(app.current.scene, app); planDone(app, 'walk'); }
  resize();
  // Katzen-Knöpfe: Biscat und Eva sind immer erreichbar
  if (name === 'cafe') app.ui.hudCats(app.current.cats, (c) => app.current.tapCat(c), true);
  else app.ui.hudCats([], () => {});   // draußen bringt der Stadtplan einen ins Café
}

let fading = false;
function fade(mid) {
  const f = document.getElementById('fade');
  fading = true;
  f.classList.add('on');
  setTimeout(() => { mid(); f.classList.remove('on'); setTimeout(() => { fading = false; }, 350); }, 380);
}
app.go = (name, from) => {
  if (fading) return;
  if (name === 'cafe' && app.current === app.scenes.street) {
    // erst zur Café-Tür laufen
    const st = app.scenes.street;
    if (!app.going) { app.going = true; fade(() => { enterScene('cafe', 'street'); app.going = false; }); }
    return;
  }
  fade(() => enterScene(name, from || (app.current === app.scenes.cafe ? 'cafe' : 'street')));
};

// Name oben links; bei Paaren ist die gerade gesteuerte Figur fett
app.hudName = () => hudName();
function hudName() {
  const p = app.profile, el = document.querySelector('#hud-name');
  const guest = app.party?.guest;
  document.getElementById('btn-swap').classList.toggle('hidden', !(app.party && app.party.members.length > 1) || !!guest);
  if (guest) {
    // Begleitung aus der Familie: "Marta & Mama"
    const gn = (guest.member?.name || '').trim() || t('ho.role.' + guest.member?.role);
    el.innerHTML = ''; const b = document.createElement('b'); b.textContent = displayName(p); el.appendChild(b);
    el.appendChild(document.createTextNode(' & ')); const s2 = document.createElement('span'); s2.className = 'hud-other'; s2.textContent = gn; el.appendChild(s2);
    return;
  }
  const two = app.party && app.party.members.length > 1 && p.name2 && p.name2.trim();
  if (!two) { el.textContent = displayName(p); return; }
  const names = [p.name, p.name2.trim()];
  el.innerHTML = '';
  names.forEach((n, i) => {
    if (i) el.appendChild(document.createTextNode(' & '));
    const b = document.createElement(i === app.party.leaderIdx ? 'b' : 'span');
    b.textContent = n; if (i !== app.party.leaderIdx) b.className = 'hud-other';
    el.appendChild(b);
  });
}

// Bei Paaren tauschen, wer gesteuert wird (die andere Figur läuft dann mit)
app.swapRole = () => {
  const party = app.party, cur = app.current;
  if (!party || party.members.length < 2 || party.guest) return false;
  const old = party.leader;
  if (app.ui.isOpen() || old.moving || old.pose === 'sit' || cur?.busy || cur?.game || cur?.reading || old.group.parent !== party.group) return false;
  party.setLeader(1 - party.leaderIdx);
  app.profile.leader = party.leaderIdx; app.saveProfile();
  const L = party.leader;
  if (app.profile.basket) { old.setBasket(false); L.setBasket(true); }
  if (cur?.rod && cur.rod.parent === old.body) L.body.add(cur.rod);
  old.stop(); old.setPose('stand'); L.stop(); L.jump(); sfx.pop();
  const n = (party.leaderIdx ? app.profile.name2 : app.profile.name) || '';
  if (n.trim()) say(n.trim());
  hudName();
  return true;
};

// HUD-Knöpfe
document.getElementById('btn-swap').addEventListener('click', (e) => { e.stopPropagation(); app.swapRole(); });
document.getElementById('btn-plan').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); openPlan(app); });
document.getElementById('btn-map').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); if (app.profile && !fading && !app.ui.isOpen()) openMap(app); });
// Stadtplan: sofort am Ort sein, ohne hinzulaufen
// Bus (und Zug) über Land: to = 'farm' | 'lake' | 'street', via = 'bus' | 'train' | 'trainonly' (Bauernhof <-> See)
app.startRide = (to, via = 'bus') => { app.ride = { to, via }; app.go('ride', app.currentName); };
app.jump = (id) => { if (!app.scenes[id] || fading) return; app.go(id, id === 'street' ? (app.currentName === 'street' ? null : app.currentName) : 'street'); };
app.openIntro = () => openIntro(app);
document.getElementById('btn-settings').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); app.ui.settings(); });

// ---------- Antippen in der 3D-Welt ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let down = null;
canvas.addEventListener('pointerdown', (e) => { unlockAudio(); down = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX }; });
// Wischen dreht den Raum (im Café)
// Loslassen außerhalb der Fläche (über einem Knopf oder Schild) beendet das Drehen auch
window.addEventListener('pointerup', () => { down = null; });
window.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointermove', (e) => {
  if (down && e.pointerType === 'mouse' && e.buttons === 0) down = null;
  if (!down || !app.current?.rotate) return;
  if (Math.abs(e.clientX - down.x) > 12) { app.current.rotate(e.clientX - down.lx); }
  down.lx = e.clientX;
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || !app.current || fading) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  if (moved > 20) return;
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, app.current.camera);
  const hits = ray.intersectObjects(app.current.scene.children, true).filter(h => h.object.visible && (!h.object.isSprite || h.object.userData.item) && !h.object.isLine);
  const hit = { object: null, point: null };
  // Bodenpunkt
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const gp = new THREE.Vector3();
  if (ray.ray.intersectPlane(ground, gp)) hit.point = gp;
  // Interessantes Objekt?
  for (const h of hits) {
    let o = h.object, interesting = false;
    for (let p = o; p; p = p.parent) {
      const u = p.userData;
      if (u.cat || u.shop || u.kitchen || u.reading || u.exit || u.product || u.station || u.bucket || u.item || u.shelf || u.checkout || u.table !== undefined || (u.person && !u.person.isPlayer)
        || u.poke || u.stall || u.farmshop || u.counter || u.open || u.advent || u.easterEgg !== undefined || u.kitten !== undefined) { interesting = true; break; }
    }
    if (interesting) { hit.object = o; break; }
    if (o.userData.ground || o.userData.floor) break;
  }
  // Antipp-Dinge (Vögel im Busch, Tauben, Schmetterlinge) auch auf Bauernhof, Park, Markt
  if (app.current !== app.scenes.street && !app.ui.isOpen?.()) for (let p = hit.object; p; p = p.parent) if (p.userData.poke) { p.userData.poke(); return; }
  app.current.onTap(hit);
});
document.addEventListener('pointerdown', unlockAudio, { once: false, capture: true });

// ---------- Größe & Schleife ----------
function resize() {
  const w = window.innerWidth, hgt = window.innerHeight;
  renderer.setSize(w, hgt, false);
  if (app.current) { app.current.camera.aspect = w / hgt; app.current.camera.updateProjectionMatrix(); }
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

let time = 0, last = performance.now();
function loop() {
  const now = performance.now();
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  time += dt;
  if (app.current) {
    app.current.update(dt, time);
    app.leashObj?.update(dt, time);
    renderer.render(app.current.scene, app.current.camera);
    app.labels.update(app.current.camera, window.innerWidth, window.innerHeight);
  }
  preview.tick(dt, time);
  requestAnimationFrame(loop);
}
loop();

// Spielstand sichern, wenn die App in den Hintergrund geht
document.addEventListener('visibilitychange', () => { if (document.hidden) { app.saveProfile(); app.current?.saveCats?.(); } });

app.startGame = startGame; app.enterScene = enterScene;
toProfiles();

// Offline-Betrieb
// Updates: beim Start und bei jeder Rückkehr in die App nach einer neuen Version fragen.
// Ist eine neue da, wird neu geladen (Spielstände bleiben im Gerät gespeichert).
let swReg = null, reloadPending = false;
function reloadNow() { if (app.profile) app.saveProfile(); location.reload(); }
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(r => { swReg = r; r.update().catch(() => {}); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;           // allererster Start: nichts tun
    // mitten im Spiel nicht stören: dann beim nächsten Zurückkehren neu laden
    if (!app.current || document.hidden) reloadNow(); else reloadPending = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (reloadPending) return reloadNow();
    swReg?.update().catch(() => {});
  });
}
app.checkUpdate = async () => {
  try { if (swReg) await swReg.update(); } catch (e) { /* offline */ }
  reloadNow();
};
