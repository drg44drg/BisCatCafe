// Mama Stephanies Friseur: Haare und Nägel für die eigenen Figuren.
// Haare: waschen mit Schaum, ausspülen, föhnen, kämmen; dann Frisur, Haarfarbe, Strähnchen
// und Haarspange aussuchen. Die Frisur bleibt an der Figur (profile.hairdo[i]), wie Kleidung.
// Nägel: eine Hand in Nahansicht, Farbe wählen und Nägel lackieren, Muster per Zufall,
// einzelne Musterfelder ausmalen, Bild ins Bilderalbum. Nichts kann misslingen, ein Stern pro Station.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, pick, iconSprite } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { SportHall } from './sport.js';
import { addPainting } from './atelier.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

const CHAIR = { x: -3.0, z: -3.2 };
const NAILS = { x: 4.0, z: -3.0 };
export const HAIR_STYLES = [
  { id: 'short', icon: '👦' }, { id: 'long', icon: '👩' }, { id: 'bob', icon: '💇' }, { id: 'pigtails', icon: '👧' },
  { id: 'ponytail', icon: '🎀' }, { id: 'sidetail', icon: '↗️' }, { id: 'braids', icon: '🥨' }, { id: 'bun', icon: '🍡' }, { id: 'curly', icon: '🌀' },
];
export const HAIR_COLORS = ['#4a2f1d', '#2b2220', '#e8c060', '#c8642a', '#9a6b3f', '#d8d4cf', '#e86aa8', '#5aa0e8', '#9a7ec8'];
const STREAKS = [null, '#ff5d8f', '#3c8ce8', '#ffd23f', '#45b860', '#ffffff'];
const CLIPS = [null, '#ff5d8f', '#ffd23f', '#9a7ec8', '#3c8ce8', '#e8463c'];
const POLISH = ['#e8463c', '#ff5d8f', '#ffb3d0', '#9a7ec8', '#3c8ce8', '#45b860', '#ffd23f', '#ff8f3c', '#ffffff', '#2b2b30'];
const PATTERNS = ['dots', 'stripes', 'heart', 'star', 'tip', 'half'];
const WASH = [{ id: 'foam', icon: '🧴' }, { id: 'rinse', icon: '🚿' }, { id: 'dry', icon: '💨' }, { id: 'comb', icon: '🪮' }];

export class Salon extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#fdf0f5', '#f3dbe7'], accent: '#e85aa8', street: 'salon' });
    this.prefix = 'sa.';
    this.helloKey = 'sa.hello';
    this.planId = 'salon';
    this.stations = {
      hair: { spot: [CHAIR.x + 1.4, CHAIR.z + 1.6], watch: [CHAIR.x + 2.2, CHAIR.z + 2.2], buttons: () => [] },
      nails: { spot: [NAILS.x, NAILS.z + 1.6], watch: [NAILS.x + 1.2, NAILS.z + 2.2], buttons: () => [] },
    };
  }

  goal() { return 1; }

  build() {
    const s = this.scene;
    // Friseurstuhl mit Spiegel und Waschbecken
    const ch = new THREE.Group(); at(ch, CHAIR.x, 0, CHAIR.z); s.add(ch);
    ch.add(at(cyl(0.12, 0.3, 0.5, '#c9ced8', 12), 0, 0.25, 0));
    ch.add(at(rbox(1.0, 0.2, 0.9, '#e85aa8', 0.08), 0, 0.6, 0));
    ch.add(at(rbox(1.0, 1.0, 0.2, '#e85aa8', 0.08), 0, 1.1, -0.45));
    ch.add(at(rbox(1.9, 2.2, 0.08, '#cfe8f4', 0.05), 0, 2.2, -1.6));
    ch.add(at(rbox(2.1, 2.4, 0.06, '#ffffff', 0.05), 0, 2.2, -1.66));
    for (let i = 0; i < 6; i++) ch.add(at(sphere(0.09, '#fff3c4', 8, 6), -1.0 + (i % 2) * 2.0, 1.3 + Math.floor(i / 2) * 0.45, -1.58));
    // Waschbecken daneben
    ch.add(at(rbox(1.0, 0.9, 0.7, '#ffffff', 0.06), -1.7, 0.45, -1.0));
    ch.add(at(cyl(0.38, 0.3, 0.2, '#bfe6ff', 18), -1.7, 0.95, -1.0));
    ch.add(at(cyl(0.04, 0.04, 0.5, '#c9ced8', 8), -1.7, 1.2, -1.3));
    // Regal mit Shampoo und Föhn
    for (let i = 0; i < 4; i++) ch.add(at(cyl(0.09, 0.1, 0.35, ['#ff8fb8', '#9fe0b0', '#9fd3f0', '#ffe27a'][i], 10), 1.0 + i * 0.25, 0.95, -1.2));
    ch.add(at(rbox(1.3, 0.08, 0.4, '#f3dbe7', 0.02), 1.4, 0.76, -1.2));
    ch.traverse(o => { if (o.isMesh) o.userData.station = 'hair'; });
    this.grid.blockRect(CHAIR.x - 2.4, CHAIR.z - 1.6, CHAIR.x + 1.9, CHAIR.z + 0.6, 0.1);
    // Nageltisch mit Lampe und Fläschchen
    const nt = new THREE.Group(); at(nt, NAILS.x, 0, NAILS.z); s.add(nt);
    nt.add(at(rbox(2.4, 0.1, 1.2, '#ffffff', 0.04), 0, 0.85, 0));
    for (const dx of [-1.0, 1.0]) nt.add(at(cyl(0.06, 0.06, 0.85, '#c9ced8', 8), dx, 0.42, 0));
    nt.add(at(rbox(0.9, 0.04, 0.6, '#ffb3d0', 0.02), 0, 0.92, 0.1));
    nt.add(at(cyl(0.04, 0.04, 0.8, '#c9ced8', 8), 0.95, 1.3, -0.4));
    nt.add(at(cyl(0.25, 0.12, 0.2, '#ffd23f', 12), 0.75, 1.7, -0.4));
    POLISH.slice(0, 6).forEach((c, i) => { nt.add(at(cyl(0.06, 0.07, 0.16, c, 8), -0.9 + i * 0.18, 0.98, -0.35)); nt.add(at(cyl(0.025, 0.025, 0.1, '#2b2b30', 6), -0.9 + i * 0.18, 1.1, -0.35)); });
    nt.traverse(o => { if (o.isMesh) o.userData.station = 'nails'; });
    this.grid.blockRect(NAILS.x - 1.3, NAILS.z - 0.7, NAILS.x + 1.3, NAILS.z + 0.7, 0.1);
    // Sofa zum Warten
    s.add(at(rbox(2.4, 0.5, 0.9, '#ffb3d0', 0.12), -6.6, 0.25, 0.6));
    s.add(at(rbox(2.4, 0.7, 0.25, '#ffb3d0', 0.1), -6.6, 0.7, 0.2));
    this.grid.blockRect(-7.9, 0.0, -5.3, 1.2, 0.1);
  }

  onEnter() {
    if (this.staff) this.scene.remove(this.staff.group);
    this.staff = staffPerson(this.app);
    this.staff.position.set(CHAIR.x + 1.3, 0, CHAIR.z - 0.4); this.staff.facing = this.staff.targetFacing = -0.6; this.staff.group.rotation.y = -0.6;
    this.scene.add(this.staff.group);
    this.addLabels([['💇', 'sa.hair', CHAIR.x, 3.6, CHAIR.z - 1.2, 'hair'], ['💅', 'sa.nails', NAILS.x, 2.8, NAILS.z, 'nails']]);
  }

  // Stationen öffnen eigene Fenster (unten Leiste für Haare, ganze Fläche für Nägel)
  start(type) {
    if (this.game) { if (this.game.type === type) return; this.endGame(); }
    sfx.tap();
    chat(t(this.prefix + type));
    const st = this.stations[type];
    const members = this.party.members;
    this.walk(st.spot[0], st.spot[1], () => {
      if (this.game || this.app.current !== this) return;
      this.game = { type, count: 0, members, busy: false };
      this.stationLabels?.forEach(l => { l.style.display = 'none'; });
      if (type === 'hair') this.beginHair(); else this.beginNails();
    });
  }

  // ---------- Haare ----------
  beginHair() {
    const g = this.game, L = this.party.leader;
    // Nur die eigenen Figuren des Spielstands (Begleitung aus der Familie nicht, wie im Modeladen)
    g.own = this.party.members.filter(m => !m.guest);
    g.foam = []; g.who = Math.max(0, g.own.indexOf(L)); g.wash = 0; g.k = 0;
    this.seat();
    this.closeUp = new THREE.Vector3(CHAIR.x, 1.4, CHAIR.z);
    this.hairPanel();
    sayQueue(t('sa.q.wash'));
  }

  member() { return this.game.own?.[this.game.who] || this.party.leader; }

  // Die gewählte Figur sitzt auf dem Stuhl (mit Blick zur Kamera), die anderen stehen daneben
  seat() {
    const L = this.party.leader;
    L.stop(); L.setPose('sit'); L.sitHeight = 0.72;
    L.position.set(CHAIR.x, 0, CHAIR.z); L.facing = L.targetFacing = 0; L.group.rotation.y = 0;
    this.party.followers.forEach((f, i) => { f.stop?.(); f.setPose?.('stand'); f.position.set(CHAIR.x + 2.2 + i * 0.6, 0, CHAIR.z - 0.2); f.facing = f.targetFacing = -0.8; f.group.rotation.y = -0.8; });
  }

  // Bei Paaren: die gewählte Figur wird gesteuert und setzt sich auf den Stuhl
  pickMember(i) {
    const g = this.game, party = this.party, app = this.app;
    g.who = i;
    const m = g.own[i], idx = party.members.indexOf(m);
    if (idx >= 0 && idx !== party.leaderIdx) {
      const old = party.leader;
      party.setLeader(idx);
      app.profile.leader = idx; app.saveProfile();
      if (app.profile.basket) { old.setBasket(false); m.setBasket(true); }
      app.hudName?.();
    }
    this.seat();
    g.foam?.forEach(f => f.parent?.remove(f)); g.foam = [];
    m.wave?.(1);
  }

  hairPanel() {
    const g = this.game;
    this.bar?.remove();
    const bar = h('div', 'salon-bar'); this.bar = bar;
    const top = h('div', 'salon-top');
    const name = wordEl('sa.hair', { cls: 'small' }); name.classList.add('pg-name'); top.appendChild(name);
    // bei Paaren: wer bekommt die Frisur?
    if (g.own.length > 1) {
      g.own.forEach((m, i) => {
        const b = h('button', 'salon-who' + (g.who === i ? ' on' : ''), i ? '🧒' : '🙂');
        onTap(b, () => { sfx.tap(); if (g.who !== i) this.pickMember(i); this.hairPanel(); });
        top.appendChild(b);
      });
    }
    const done = h('button', 'big-btn play salon-done', '✔ '); done.appendChild(wordEl('cs.done', { cls: 'small' }));
    onTap(done, () => this.finishHair());
    top.appendChild(done);
    this.counterEl = done;   // Sterne-Konfetti fliegt vom Fertig-Knopf
    bar.appendChild(top);
    // 1) Waschen: Schaum, ausspülen, föhnen, kämmen (je 3x tippen)
    const wash = h('div', 'salon-row');
    WASH.forEach((w, i) => {
      const b = h('button', 'salon-chip big' + (g.wash === i ? ' next' : g.wash > i ? ' done' : ''), w.icon);
      onTap(b, () => this.washTap(i, b));
      wash.appendChild(b);
    });
    bar.appendChild(wash);
    // 2) Frisur, Farbe, Strähnchen, Spange
    const hd = this.currentHairdo();
    const row = (items, cur, draw, pick) => {
      const r = h('div', 'salon-row');
      items.forEach((it) => {
        const b = h('button', 'salon-chip' + (cur === it ? ' on' : ''));
        draw(b, it);
        onTap(b, () => { pick(it); sfx.pop(); this.hairPanel(); });
        r.appendChild(b);
      });
      return r;
    };
    bar.appendChild(row(HAIR_STYLES.map(s => s.id), hd.style, (b, id) => { b.textContent = HAIR_STYLES.find(s => s.id === id).icon; }, (id) => this.setHair({ style: id })));
    bar.appendChild(row(HAIR_COLORS, hd.color, (b, c) => { b.classList.add('swatch'); b.style.background = c; }, (c) => this.setHair({ color: c })));
    const r3 = h('div', 'salon-row two');
    r3.appendChild(row(STREAKS, hd.streaks || null, (b, c) => { b.classList.add('swatch'); if (c) b.style.background = `repeating-linear-gradient(90deg, ${c} 0 6px, #7a5a40 6px 12px)`; else b.textContent = '✖'; }, (c) => this.setHair({ streaks: c })));
    r3.appendChild(row(CLIPS, hd.clip || null, (b, c) => { if (c) { b.textContent = '🎀'; b.style.background = c; } else b.textContent = '✖'; }, (c) => this.setHair({ clip: c })));
    const labels = h('div', 'salon-cap'); labels.innerHTML = '✨ / 🎀';
    bar.appendChild(r3); bar.appendChild(labels);
    document.body.appendChild(bar);
  }

  currentHairdo() {
    const p = this.app.profile, m = this.member();
    const cur = p.hairdo?.[this.game.who];
    return { style: cur?.style || m.hairdo?.style || null, color: cur?.color || null, streaks: cur?.streaks || null, clip: cur?.clip || null };
  }

  setHair(change) {
    const p = this.app.profile, i = this.game.who;
    p.hairdo = p.hairdo || [];
    p.hairdo[i] = { ...(p.hairdo[i] || {}), ...change };
    this.member().setHairdo(p.hairdo[i]);
    this.member().hop = 1;
    this.app.saveProfile();
    this.sparkle(this.member(), '✨');
    this.game.styled = true;
  }

  washTap(i, btn) {
    const g = this.game, m = this.member();
    if (i !== g.wash) { if (g.wash >= WASH.length) { sfx.pop(); this.sparkle(m, WASH[i].icon); } else { sfx.boing(); this.hop(btn); } return; }
    sfx.pop(); this.hop(btn);
    const w = WASH[i].id, head = this.headPos(m);
    if (w === 'foam') {
      for (let k = 0; k < 4; k++) {
        const f = sphere(0.14 + Math.random() * 0.1, k % 2 ? '#e8f6ff' : '#ffffff', 10, 8);
        f.material = f.material.clone(); f.material.transparent = true; f.material.opacity = 0.95;
        at(f, head.x + (Math.random() - 0.5) * 0.55, head.y + 0.1 + Math.random() * 0.35, head.z + (Math.random() - 0.5) * 0.4);
        this.scene.add(f); g.foam.push(f);
      }
    } else if (w === 'rinse') {
      g.foam.splice(0, 4).forEach(f => this.scene.remove(f));
      this.sparkle(m, '💧');
    } else this.sparkle(m, w === 'dry' ? '💨' : '✨');
    g.k++;
    if (g.k >= 3) {
      g.k = 0; g.wash++;
      if (w === 'rinse') { g.foam.forEach(f => this.scene.remove(f)); g.foam = []; }
      sfx.chime();
      if (g.wash >= WASH.length) { sayQueue(t('sa.q.style')); this.reward(); }
      this.hairPanel();
    }
  }

  headPos(m) { const v = new THREE.Vector3(); m.head.getWorldPosition(v); v.y += 0.35 * m.scale; return v; }

  finishHair() {
    const g = this.game;
    if (g && !this.stars.hair && (g.styled || g.wash >= WASH.length)) this.reward();
    chatQ(t('sa.bye'));
    this.endGame();
  }

  // ---------- Nägel ----------
  beginNails() {
    const g = this.game;
    g.color = POLISH[1];
    g.nails = [0, 1, 2, 3, 4].map(() => ({ base: null, pattern: null, fields: {} }));
    this.party.leader.faceTowards(NAILS.x, NAILS.z);
    this.nailPanel();
    sayQueue(t('sa.q.nails'));
  }

  nailPanel() {
    const g = this.game, ui = this.app.ui;
    const box = h('div', 'panel nail-panel');
    const tt = h('div', 'set-title', '💅 '); tt.appendChild(wordEl('sa.nails')); box.appendChild(tt);
    const wrap = h('div', 'nail-wrap');
    const stage = h('div', 'nail-stage');
    const pal = h('div', 'nail-pal');
    POLISH.forEach(c => {
      const b = h('button', 'salon-chip swatch' + (g.color === c ? ' on' : '')); b.style.background = c;
      onTap(b, () => { g.color = c; sfx.tap(); pal.querySelectorAll('.salon-chip').forEach(x => x.classList.toggle('on', x === b)); });
      pal.appendChild(b);
    });
    const glit = h('button', 'salon-chip' + (g.color === 'glitter' ? ' on' : ''), '✨');
    glit.style.background = 'linear-gradient(135deg,#ffd23f,#ff8fb8,#9fd3f0)';
    onTap(glit, () => { g.color = 'glitter'; sfx.tap(); pal.querySelectorAll('.salon-chip').forEach(x => x.classList.toggle('on', x === glit)); });
    pal.appendChild(glit);
    wrap.append(stage, pal);
    box.appendChild(wrap);
    const actions = h('div', 'at-actions');
    const dice = h('button', 'big-btn', '🎲 '); dice.appendChild(wordEl('sa.pattern', { cls: 'small' }));
    onTap(dice, () => {
      sfx.pop(); this.hop(dice);
      // jeder Nagel ein zufälliges Muster; Felder bleiben weiß, bis man sie ausmalt
      g.nails.forEach(n => { n.pattern = pick(PATTERNS); n.fields = {}; });
      draw();
    });
    const clear = h('button', 'big-btn', '🧽');
    onTap(clear, () => { sfx.pop(); g.nails.forEach(n => { n.base = null; n.pattern = null; n.fields = {}; }); draw(); });
    const save = h('button', 'big-btn play', '✔ '); save.appendChild(wordEl('sa.ready', { cls: 'small' }));
    onTap(save, () => this.finishNails(stage.querySelector('svg')));
    this.counterEl = save;
    actions.append(dice, clear, save);
    box.appendChild(actions);
    box.appendChild(ui.closeBtn());
    const fill = (c) => c === 'glitter' ? 'url(#glit)' : c;
    const draw = () => {
      stage.innerHTML = handSVG(g.nails, fill);
      stage.querySelectorAll('[data-nail]').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const n = g.nails[+el.dataset.nail], f = el.dataset.field;
          if (f) n.fields[f] = g.color; else n.base = g.color;
          sfx.pop(); g.painted = true; draw();
        });
      });
    };
    draw();
    ui.openModal(box, 'center');
  }

  async finishNails(svg) {
    const g = this.game;
    if (!g) return;
    if (g.painted && !this.stars.nails) this.reward();
    // Bild fürs Bilderalbum
    if (g.painted && svg) {
      try {
        const xml = new XMLSerializer().serializeToString(svg);
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        await img.decode();
        const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480;
        const c = cv.getContext('2d'); c.fillStyle = '#fdf0f5'; c.fillRect(0, 0, 640, 480); c.drawImage(img, 80, 0, 480, 480);
        if (addPainting(this.app, cv.toDataURL('image/jpeg', 0.8), 'nails')) chatQ(t('sa.saved'));
      } catch (e) { /* ohne Bild geht es auch */ }
    }
    sfx.chime();
    this.app.ui.closeModal();
    this.endGame(true);
  }

  sparkle(m, icon) {
    const sp = iconSprite(icon, 0.4), p = this.headPos(m);
    sp.position.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.3, p.z + 0.3);
    this.scene.add(sp);
    this.tween(0.9, (k) => { sp.position.y += 0.01; sp.material.opacity = 1 - k; }, () => this.scene.remove(sp));
  }

  cleanup(g) {
    (g.foam || []).forEach(f => this.scene.remove(f));
    this.closeUp = null;
    this.bar?.remove(); this.bar = null;
  }

  updateCamera(dt) {
    if (!this.closeUp) return super.updateCamera(dt);
    const c = this.closeUp, portrait = this.camera.aspect < 0.85;
    // flaches Handy quer: Leiste steht rechts, Figur links im Bild
    const side = window.innerHeight < 460 ? 2.2 : 0;
    const want = new THREE.Vector3(c.x + 0.8 + side, c.y + (portrait ? 2.2 : 1.4), c.z + (portrait ? 9.5 : 6.2));
    this.camera.position.lerp(want, Math.min(1, dt * 4));
    this.camera.lookAt(c.x + 0.6 + side, c.y - (portrait ? 0.9 : 0.6), c.z);
  }

  updateExtra(dt, time) {
    this.staff?.update(dt, time);
    // Nagelfenster mit ✕ geschlossen: Station beenden
    if (this.game?.type === 'nails' && !this.app.ui.isOpen()) this.endGame(true);
  }
}

// Hand mit fünf Nägeln als SVG. Jeder Nagel: Grundfarbe (antippen) und je nach Muster Felder zum Ausmalen.
function handSVG(nails, fill) {
  const skin = '#f2c9a8', line = '#c99a7a';
  const F = [
    { x: 92, y: 250, w: 50, h: 150, r: -38 },    // Daumen
    { x: 170, y: 70, w: 52, h: 210, r: -10 },
    { x: 238, y: 40, w: 54, h: 230, r: 0 },
    { x: 306, y: 60, w: 52, h: 215, r: 8 },
    { x: 368, y: 120, w: 46, h: 175, r: 18 },
  ];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" class="nail-svg">
  <defs><linearGradient id="glit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset=".5" stop-color="#ff8fb8"/><stop offset="1" stop-color="#9fd3f0"/></linearGradient></defs>
  <path d="M120 470 C110 380 130 300 170 270 L390 270 C420 300 420 380 410 470 Z" fill="${skin}" stroke="${line}" stroke-width="4"/>`;
  F.forEach((f, i) => {
    const cx = f.x + f.w / 2;
    s += `<g transform="rotate(${f.r} ${cx} ${f.y + f.h})">
      <rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h + 40}" rx="${f.w / 2}" fill="${skin}" stroke="${line}" stroke-width="4"/>`;
    const nx = f.x + 5, ny = f.y + 6, nw = f.w - 10, nh = f.w * 1.35, n = nails[i];
    const base = n.base ? fill(n.base) : '#fff6f8';
    s += `<clipPath id="cl${i}"><rect x="${nx}" y="${ny}" width="${nw}" height="${nh}" rx="${nw / 2.2}"/></clipPath>`;
    s += `<rect data-nail="${i}" x="${nx}" y="${ny}" width="${nw}" height="${nh}" rx="${nw / 2.2}" fill="${base}" stroke="#e0b8c4" stroke-width="3"/>`;
    const fc = (k, d = '#ffffff') => (n.fields[k] ? fill(n.fields[k]) : d);
    const ncx = nx + nw / 2, ncy = ny + nh / 2;
    let p = '';
    if (n.pattern === 'dots') [[0, -0.25], [-0.22, 0.12], [0.22, 0.12]].forEach(([dx, dy], k) => { p += `<circle data-nail="${i}" data-field="d${k}" cx="${ncx + dx * nw}" cy="${ncy + dy * nh}" r="${nw * 0.14}" fill="${fc('d' + k)}" stroke="#c9a0b0" stroke-width="2"/>`; });
    if (n.pattern === 'stripes') [0, 1, 2].forEach(k => { p += `<rect data-nail="${i}" data-field="s${k}" x="${nx}" y="${ny + nh * (0.15 + k * 0.28)}" width="${nw}" height="${nh * 0.14}" fill="${fc('s' + k)}" stroke="#c9a0b0" stroke-width="1.5"/>`; });
    if (n.pattern === 'heart') { const r = nw * 0.32; p += `<path data-nail="${i}" data-field="h" d="M${ncx} ${ncy + r} C${ncx - r * 1.6} ${ncy - r * 0.2} ${ncx - r * 0.7} ${ncy - r * 1.4} ${ncx} ${ncy - r * 0.5} C${ncx + r * 0.7} ${ncy - r * 1.4} ${ncx + r * 1.6} ${ncy - r * 0.2} ${ncx} ${ncy + r} Z" fill="${fc('h')}" stroke="#c9a0b0" stroke-width="2"/>`; }
    if (n.pattern === 'star') { const R = nw * 0.36, r = R * 0.45; let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r : R; d += (k ? 'L' : 'M') + (ncx + Math.cos(a) * rr).toFixed(1) + ' ' + (ncy + Math.sin(a) * rr).toFixed(1); } p += `<path data-nail="${i}" data-field="st" d="${d}Z" fill="${fc('st')}" stroke="#c9a0b0" stroke-width="2"/>`; }
    if (n.pattern === 'tip') p += `<rect data-nail="${i}" data-field="t" x="${nx}" y="${ny}" width="${nw}" height="${nh * 0.3}" fill="${fc('t')}" stroke="#c9a0b0" stroke-width="1.5"/>`;
    if (n.pattern === 'half') { p += `<rect data-nail="${i}" data-field="l" x="${nx}" y="${ny}" width="${nw / 2}" height="${nh}" fill="${fc('l')}" stroke="#c9a0b0" stroke-width="1.5"/>`; p += `<rect data-nail="${i}" data-field="r" x="${ncx}" y="${ny}" width="${nw / 2}" height="${nh}" fill="${fc('r', '#ffe9f0')}" stroke="#c9a0b0" stroke-width="1.5"/>`; }
    s += `<g clip-path="url(#cl${i})">${p}</g></g>`;
  });
  return s + '</svg>';
}
