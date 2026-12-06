// Katzenkinder: im Café wohnen drei Kätzchen in einem Körbchen. Die Kinder suchen Namen aus
// (drei Vorschläge) und kümmern sich jeden Tag: Fläschchen, Kuscheln, Spielen. Mit jeder Pflege
// wachsen die Kätzchen ein Stück. Nichts kann schiefgehen; vergessene Tage sind egal.
// Ist ein Kätzchen groß, kommt es ins Album (profile.grownKittens) und ein neues Kätzchen zieht ins Körbchen.
import * as THREE from './vendor/three.module.min.js';
import { cyl, at, pick } from './toy.js';
import { Cat, coatFor } from './cats.js';
import { sfx, say, sayQueue } from './audio.js';
import { t, wordEl } from './i18n.js';
import { today } from './tagesplan.js';
import { KITTEN_NAMES, CAT_NAMES } from './data.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

const ACTS = [{ id: 'bottle', icon: '🍼' }, { id: 'cuddle', icon: '🤗' }, { id: 'play', icon: '🧶' }];
export const GROWN = 9;
const SPOT = { x: -6.6, z: 6.0 };

const newKitten = () => ({ name: null, seed: Math.random(), care: 0, day: null, done: [] });
export function coatName(k) { return CAT_NAMES[2 + Math.floor(k.seed * (CAT_NAMES.length - 2))]; }

export function ensureKittens(p) {
  if (!p.kittens) p.kittens = [0, 1, 2].map(newKitten);
  p.grownKittens = p.grownKittens || [];
  // schon große Kätzchen (aus älteren Spielständen) ins Album
  p.kittens.forEach((k, i) => { if (k.care >= GROWN && k.name) { p.grownKittens.push({ name: k.name, seed: k.seed, day: today() }); p.kittens[i] = newKitten(); } });
  return p.kittens;
}

export class Nursery {
  constructor(cafe) { this.cafe = cafe; this.group = null; this.kits = []; }

  build() {
    const cafe = this.cafe, p = cafe.app.profile;
    this.remove();
    const ks = ensureKittens(p);
    const g = new THREE.Group(); at(g, SPOT.x, 0, SPOT.z); cafe.scene.add(g); this.group = g;
    g.add(at(cyl(1.0, 0.85, 0.35, '#c98b4a', 22), 0, 0.17, 0));
    g.add(at(cyl(0.85, 0.85, 0.1, '#ffe7c2', 22), 0, 0.33, 0));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 22), new THREE.MeshStandardMaterial({ color: '#c98b4a' })); rim.rotation.x = Math.PI / 2; at(rim, 0, 0.36, 0); g.add(rim);
    g.traverse(o => { if (o.isMesh) o.userData.kitten = -1; });   // Körbchen: das nächste Kätzchen, das noch etwas braucht
    this.kits = ks.map((k, i) => {
      // Fell wie eine der Café-Katzen (bunt gemischt), aber nie Biscat oder Eva
      const c = new Cat(k.name || '?', coatFor(coatName(k)), null);
      const a = i / 3 * Math.PI * 2 + 0.4;
      c.position.set(SPOT.x + Math.cos(a) * 0.45, 0.32, SPOT.z + Math.sin(a) * 0.4);
      c.facing = c.targetFacing = Math.PI + a * 0.3;
      this.size(c, k);
      c.group.traverse(o => { if (o.isMesh) o.userData.kitten = i; });
      cafe.scene.add(c.group);
      return c;
    });
    if (!this.blocked) { cafe.grid.blockCircle(SPOT.x, SPOT.z, 1.1); this.blocked = true; }
  }

  // welches Kätzchen ist dran? zuerst eins ohne Namen, dann eins, das heute noch Pflege mag
  nextIndex() {
    const ks = ensureKittens(this.cafe.app.profile);
    let i = ks.findIndex(k => !k.name);
    if (i < 0) i = ks.findIndex(k => k.day !== today() || k.done.length < 3);
    return i < 0 ? 0 : i;
  }

  size(c, k) { c.group.scale.setScalar(0.55 + Math.min(k.care, GROWN) * 0.035); }

  remove() {
    if (this.group) this.cafe.scene.remove(this.group);
    this.kits.forEach(c => this.cafe.scene.remove(c.group));
    this.group = null; this.kits = [];
  }

  update(dt, time) {
    this.kits.forEach((c, i) => {
      c.update(dt, time, null);
      if (c.state !== 'anim') c.play(i === 1 ? 'sleep' : 'sit', 4 + i);
    });
  }

  // groß geworden: ins Album, ein neues Kätzchen kommt ins Körbchen
  grownUp(i) {
    const cafe = this.cafe, app = cafe.app, p = app.profile, ui = app.ui;
    const k = p.kittens[i];
    if (!k || k.care < GROWN) return;
    p.grownKittens = p.grownKittens || [];
    p.grownKittens.push({ name: k.name, seed: k.seed, day: today() });
    p.kittens[i] = newKitten();
    app.saveProfile();
    if (app.current === cafe) this.build();
    ui.closeModal();
    const box = h('div', 'panel new-sticker');
    box.appendChild(wordEl('kit.album', { cls: 'big' }));
    const img = h('img', 'ns-img'); img.src = app.kittenPortrait(coatName(k)); box.appendChild(img);
    box.appendChild(wordEl(k.name, { isKey: false, cls: 'big' }));
    const ok = h('button', 'big-btn', '📒 '); ok.appendChild(wordEl('album.open', { cls: 'small' }));
    onTap(ok, () => { sfx.tap(); ui.closeModal(); ui.album(); });
    box.appendChild(ok);
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
    sfx.chime(); ui.confetti(img, ['⭐', '💖', '🍼']);
    sayQueue(t('kit.grown').replace('{n}', k.name) + ' ' + t('kit.newone'));
  }

  // Kätzchen angetippt: erst Namen aussuchen, dann pflegen
  open(i) {
    const cafe = this.cafe, app = cafe.app, p = app.profile, ui = app.ui;
    const k = ensureKittens(p)[i];
    const c = this.kits[i];
    c.voice();
    const box = h('div', 'panel kit-panel');
    const head = h('div', 'kit-title', '🐱 ');
    if (!k.name) {
      head.appendChild(wordEl('kit.nameq')); box.appendChild(head);
      const used = new Set(p.kittens.map(x => x.name));
      const opts = KITTEN_NAMES.filter(n => !used.has(n)).sort(() => Math.random() - 0.5).slice(0, 3);
      const row = h('div', 'kit-row');
      for (const n of opts) {
        const b = h('button', 'kit-name', n);
        onTap(b, () => { k.name = n; app.saveProfile(); c.name = n; sfx.chime(); say(n); ui.closeModal(); setTimeout(() => this.open(i), 300); });
        row.appendChild(b);
      }
      box.appendChild(row);
      box.appendChild(ui.closeBtn());
      ui.openModal(box, 'center');
      sayQueue(t('kit.nameq'));
      return;
    }
    if (k.day !== today()) { k.day = today(); k.done = []; }
    head.appendChild(document.createTextNode(k.name)); box.appendChild(head);
    const grow = h('div', 'kit-grow');
    const bar = () => { grow.innerHTML = ''; for (let n = 0; n < GROWN; n++) grow.appendChild(h('span', 'kit-dot' + (n < k.care ? ' on' : ''), n < k.care ? '❤' : '')); };
    bar(); box.appendChild(grow);
    if (k.care >= GROWN) box.appendChild(wordEl('kit.big', { cls: 'small' }));
    const row = h('div', 'kit-row');
    for (const a of ACTS) {
      const done = k.done.includes(a.id);
      const b = h('button', 'kit-act' + (done ? ' done' : ''), `<span>${a.icon}</span>`);
      b.appendChild(wordEl('kit.' + a.id, { cls: 'small' }));
      onTap(b, () => {
        if (k.done.includes(a.id)) { sfx.pop(); return; }
        k.done.push(a.id); k.care += 1; app.saveProfile();
        b.classList.add('done'); bar(); this.size(c, k);
        c.voice(); c.play(a.id === 'play' ? 'pounce' : 'sit', 1.2);
        sfx.chime(); ui.confetti(b, ['💖', '✨']);
        if (k.care === GROWN) setTimeout(() => this.grownUp(i), 1400);
      });
      row.appendChild(b);
    }
    box.appendChild(row);
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
  }
}
