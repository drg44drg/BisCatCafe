// Katzenfriseur: eine Katze (am liebsten die von der Leine) wird gebadet, geföhnt, gebürstet,
// die Krallen werden gefeilt, und am Ende sucht man eine Schleife oder ein Halstuch aus.
// Nichts wird geschnitten, die Katze schnurrt. Ein Stern pro Besuch, kein Zeitdruck.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, pick, iconSprite } from './toy.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw } from './i18n.js';
import { ROOM } from './markt.js';
import { SportHall } from './sport.js';

const ease = (k) => k * k * (3 - 2 * k);
const TUB = { x: -3.2, z: -4.2, y: 0.38 };
const TABLE = { x: 1.6, z: -4.3, y: 0.95 };
const STYLES = [
  { kind: 'bow', color: '#ff5d8f' }, { kind: 'bow', color: '#3c8ce8' }, { kind: 'bow', color: '#ffd23f' },
  { kind: 'scarf', color: '#e8463c' }, { kind: 'scarf', color: '#45b860' }, { kind: 'scarf', color: '#9a7ec8' },
];
const STEPS = ['bath', 'dry', 'brush', 'claws', 'style'];

export class Katzenfriseur extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#fdeef4', '#f6dbe7'], accent: '#ff8fb8', street: 'groom' });
    this.prefix = 'gr.';
    this.helloKey = 'gr.hello';
    this.planId = 'groom';
    this.stations = {
      groom: { spot: [-0.7, -2.4], watch: [-1.9, -2.0], buttons: () => this.stepButtons('bath') },
    };
  }

  goal() { return 1; }

  build() {
    const s = this.scene;
    // Badewanne mit Füßchen und Brause
    const tub = new THREE.Group(); at(tub, TUB.x, 0, TUB.z); s.add(tub);
    tub.add(at(cyl(0.9, 0.75, 0.7, '#ffffff', 24), 0, 0.5, 0));
    tub.add(at(cyl(0.78, 0.78, 0.05, '#bfe6ff', 24), 0, 0.8, 0));
    for (const [dx, dz] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.4], [0.55, 0.4]]) tub.add(at(sphere(0.12, '#ffd23f', 8, 6), dx, 0.12, dz));
    tub.add(at(cyl(0.04, 0.04, 1.6, '#c9ced8', 8), -0.8, 1.3, -0.5));
    this.shower = at(new THREE.Group(), -0.55, 2.05, -0.45); tub.add(this.shower);
    this.shower.add(at(cyl(0.16, 0.1, 0.12, '#c9ced8', 12), 0, 0, 0));
    tub.traverse(o => { if (o.isMesh) o.userData.station = 'groom'; });
    this.grid.blockCircle(TUB.x, TUB.z, 1.1);
    // Frisiertisch mit rosa Matte, Spiegel an der Wand, Föhn
    const tab = new THREE.Group(); at(tab, TABLE.x, 0, TABLE.z); s.add(tab);
    tab.add(at(rbox(2.2, 0.12, 1.2, '#ffffff', 0.04), 0, 0.85, 0));
    tab.add(at(rbox(1.6, 0.04, 0.9, '#ff8fb8', 0.02), 0, 0.93, 0));
    for (const dx of [-0.9, 0.9]) tab.add(at(cyl(0.06, 0.06, 0.85, '#c9ced8', 8), dx, 0.42, 0));
    tab.add(at(rbox(1.6, 1.8, 0.08, '#cfe8f4', 0.05), 0, 2.4, -1.5));
    tab.add(at(rbox(1.8, 2.0, 0.06, '#ffffff', 0.05), 0, 2.4, -1.56));
    this.dryer = at(new THREE.Group(), 1.3, 1.6, 0.2); tab.add(this.dryer);
    this.dryer.add(at(cyl(0.12, 0.16, 0.45, '#9a7ec8', 12), 0, 0, 0));
    this.dryer.children[0].rotation.z = Math.PI / 2;
    tab.add(at(cyl(0.04, 0.04, 1.6, '#c9ced8', 8), 1.5, 0.8, 0.2));
    tab.traverse(o => { if (o.isMesh) o.userData.station = 'groom'; });
    this.grid.blockRect(TABLE.x - 1.2, TABLE.z - 0.7, TABLE.x + 1.8, TABLE.z + 0.7, 0.1);
    // Regal mit Schleifen und Tüchern
    const shelf = new THREE.Group(); at(shelf, 6.0, 0, -5.4); s.add(shelf);
    shelf.add(at(rbox(2.6, 2.4, 0.5, '#f6dbe7', 0.06), 0, 1.2, 0));
    STYLES.forEach((st, i) => { const sp = iconSprite(st.kind === 'bow' ? '🎀' : '🧣', 0.55); at(sp, -0.8 + (i % 3) * 0.8, 1.6 - Math.floor(i / 3) * 0.8, 0.35); shelf.add(sp); });
    this.grid.blockRect(4.6, -5.8, 7.4, -4.9, 0.1);
    // Wartebank für Katzen
    s.add(at(rbox(2.2, 0.45, 0.8, '#ffb3c6', 0.1), -6.4, 0.22, -0.6));
    this.grid.blockRect(-7.6, -1.1, -5.2, -0.1, 0.1);
  }

  onEnter() {
    if (this.staff) this.scene.remove(this.staff.group);
    this.staff = staffPerson(this.app);
    this.staff.position.set(TABLE.x + 0.4, 0, TABLE.z - 1.0); this.staff.facing = this.staff.targetFacing = 0; this.staff.group.rotation.y = 0;
    this.scene.add(this.staff.group);
    this.makeWaitingCat();
    this.addLabels([['🛁', 'gr.groom', -0.8, 3.4, -4.3, 'groom']]);
  }

  // Ohne Katze an der Leine wartet eine Katze aus dem Café auf der Bank
  makeWaitingCat() {
    if (this.wcat) this.scene.remove(this.wcat.group);
    this.wcat = null;
    if (this.app.leash?.length) return;
    const n = pick(this.app.todayCats || ['Biscat', 'Eva']);
    const c = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), () => []);
    const col = this.app.profile?.collars?.[n]; if (col) c.setCollar(col);
    const st = this.app.profile?.catStyle?.[n]; if (st) c.setStyle(st);
    c.position.set(-6.4, 0.45, -0.6); c.facing = c.targetFacing = 0.4; c.group.rotation.y = 0.4;
    c.group.traverse(o => { if (o.isMesh) o.userData.station = 'groom'; });
    this.scene.add(c.group); this.wcat = c;
  }

  // Welche Katze kommt dran? Die erste an der Leine, sonst die wartende.
  groomCat() { return this.app.leashObj?.cats?.[0] || this.wcat; }

  stepButtons(step) {
    if (step === 'claws') return [0, 1, 2, 3].map(i => ({ id: 'paw' + i, html: '🐾', cls: 'sp-hold' }));
    if (step === 'style') return STYLES.map((st, i) => ({ id: 'st' + i, html: st.kind === 'bow' ? '🎀' : '🧣', cls: 'sp-hold gr-style' }));
    const icon = { bath: '🫧 ', dry: '💨 ', brush: '🪮 ' }[step];
    return [{ id: step, key: 'gr.' + step, html: icon }];
  }

  begin() {
    const g = this.game, cat = this.groomCat();
    if (!cat) return;
    g.cat = cat; g.foam = [];
    cat.leashPause = true; cat.busy = true;
    this.party.leader.faceTowards(TUB.x, TUB.z);
    this.place(cat, TUB.x, TUB.y, TUB.z, 0.3);
    sfx.meow();
    this.setStep('bath');
  }

  // Katze an eine feste Stelle setzen; updateExtra hält sie dort
  place(cat, x, y, z, facing) {
    const g = this.game;
    g.hold = { x, y, z, facing };
    cat.stop?.(); cat.path = []; cat.state = 'idle';
    cat.position.set(x, y, z); cat.facing = cat.targetFacing = facing; cat.group.rotation.y = facing;
  }

  hopTo(x, y, z, facing, done) {
    const g = this.game, cat = g.cat;
    const from = cat.position.clone();
    g.hold = null;
    this.tween(0.7, (k) => { cat.position.set(from.x + (x - from.x) * ease(k), from.y + (y - from.y) * k + Math.sin(Math.PI * k) * 0.9, from.z + (z - from.z) * ease(k)); }, () => { this.place(cat, x, y, z, facing); done && done(); });
  }

  setStep(step) {
    const g = this.game, big = this.app.profile?.level === 'big';
    g.step = step; g.k = 0; g.need = { bath: big ? 8 : 5, dry: big ? 7 : 4, brush: big ? 8 : 5, claws: 4, style: 1 }[step];
    g.paws = new Set();
    this.showBar('groom', this.stepButtons(step));
    if (step === 'style') this.btnEls.forEach((k, i) => { k.style.background = STYLES[i].color; });
    this.counterEl.textContent = step === 'style' ? '🎀' : `0/${g.need}`;
    this.setTask(raw('gr.q.' + step).replace('{n}', g.need));
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy || !g.cat) return;
    const cat = g.cat;
    if (g.step === 'claws') {
      const i = +id.slice(3);
      if (g.paws.has(i)) { sfx.boing(); this.hop(btn); return; }
      g.paws.add(i); btn.style.opacity = '0.45';
      sfx.pop(); this.sparkle(cat, '✨');
      return this.tick();
    }
    if (g.step === 'style') {
      const st = STYLES[+id.slice(2)];
      cat.setStyle(st);
      const p = this.app.profile; p.catStyle = p.catStyle || {}; p.catStyle[cat.name] = st; this.app.saveProfile();
      cat.fulfil?.('cuddle', 0.5);
      sfx.purr(3); this.sparkle(cat, '💖'); this.sparkle(cat, '💖');
      g.busy = true;
      chatQ(raw('gr.done').replace('{name}', cat.name).replace(/\|/g, ''));
      this.reward();
      setTimeout(() => { if (this.game === g) this.endGame(); }, 3500);
      return;
    }
    sfx.pop(); this.hop(btn);
    if (g.step === 'bath') {
      for (let i = 0; i < 3; i++) {
        const f = sphere(0.16 + Math.random() * 0.1, i % 2 ? '#e8f6ff' : '#ffffff', 10, 8);
        f.material = f.material.clone(); f.material.transparent = true; f.material.opacity = 0.95;
        at(f, cat.position.x + (Math.random() - 0.5) * 0.8, TUB.y + 0.3 + Math.random() * 0.6, cat.position.z + (Math.random() - 0.5) * 0.8);
        this.scene.add(f); g.foam.push(f);
      }
    } else if (g.step === 'dry') {
      const s = 1 + 0.25 * (g.k + 1) / g.need; cat.rig.scale.set(s, s, s);
      this.dryer.rotation.z = Math.sin(g.k) * 0.3; this.sparkle(cat, '💨');
    } else if (g.step === 'brush') {
      const s = 1.25 - 0.25 * (g.k + 1) / g.need; cat.rig.scale.set(s, s, s);
      this.sparkle(cat, '✨');
    }
    this.tick();
  }

  tapStation() { const g = this.game; if (g && ['bath', 'dry', 'brush'].includes(g.step)) this.press(g.step, this.btnEls[0]); }

  tick() {
    const g = this.game;
    g.k++;
    this.counterEl.textContent = `${g.k}/${g.need}`;
    chat(String(g.k));
    if (g.k < g.need) return;
    g.busy = true;
    const next = STEPS[STEPS.indexOf(g.step) + 1];
    setTimeout(() => {
      if (this.game !== g) return;
      if (g.step === 'bath') {
        // abbrausen, dann auf den Frisiertisch
        chatQ(t('gr.rinse'));
        sfx.chime();
        this.tween(1.2, (k) => g.foam.forEach(f => { f.material.opacity = 0.9 * (1 - k); f.position.y -= 0.004; }), () => {
          g.foam.forEach(f => this.scene.remove(f)); g.foam = [];
          this.party.leader.faceTowards(TABLE.x, TABLE.z);
          this.hopTo(TABLE.x - 0.2, TABLE.y, TABLE.z, 0.2, () => { g.busy = false; this.setStep(next); });
        });
      } else { g.busy = false; this.setStep(next); }
    }, 600);
  }

  sparkle(cat, icon) {
    const sp = iconSprite(icon, 0.4);
    const p = cat.position;
    sp.position.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.8 + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 0.4);
    this.scene.add(sp);
    this.tween(0.9, (k) => { sp.position.y += 0.01; sp.material.opacity = 1 - k; }, () => this.scene.remove(sp));
  }

  cleanup(g) {
    (g.foam || []).forEach(f => this.scene.remove(f));
    const cat = g.cat;
    if (cat) {
      cat.rig.scale.set(1, 1, 1);
      cat.leashPause = false;
      if (cat === this.wcat) { cat.busy = false; this.makeWaitingCat(); }
      else { cat.position.y = 0; cat.position.set(this.party.leader.position.x - 0.6, 0, this.party.leader.position.z + 0.4); }
    }
  }

  updateExtra(dt, time) {
    this.staff?.update(dt, time);
    const g = this.game;
    if (this.wcat && !(g && g.cat === this.wcat)) { this.wcat.update(dt, time, null); this.wcat.position.y = 0.45; }
    if (g?.cat && g.hold) {
      const c = g.cat, h = g.hold;
      if (c === this.wcat) c.update(dt, time, null);
      c.position.set(h.x, h.y, h.z); c.facing = c.targetFacing = h.facing; c.group.rotation.y = h.facing;
    }
  }
}
