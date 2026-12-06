// Caspars-Eis: an der Theke ein Eis selbst zusammenbauen (Waffel oder Becher, bis zu drei Kugeln,
// obendrauf etwas Feines), mit Münzen bezahlen (groß: erst rechnen) und dann gemütlich schlecken.
// Ohne Stress: fehlt Geld, schenkt Caspar den Rest.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, iconSprite, signTexture, answerChoices, rand } from './toy.js';
import { staffPerson } from './familie.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl, coinsText } from './i18n.js';
import { ShopRoom } from './markt.js';
import { planDone } from './tagesplan.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export const FLAVORS = [
  { id: 'straw', c: '#ff8fb0' }, { id: 'vanilla', c: '#fff1c4' }, { id: 'choc', c: '#8a5a3a' }, { id: 'pista', c: '#a8dc9a' },
  { id: 'lemon', c: '#fff27a' }, { id: 'rasp', c: '#e8466c' }, { id: 'mango', c: '#ffb43c' }, { id: 'stracc', c: '#f6f0e4', dots: true },
];
const TOPS = [{ id: 'cream', icon: '☁️' }, { id: 'sprinkles', icon: '🌈' }, { id: 'sauce', icon: '🍫' }, { id: 'wafer', icon: '🥠' }];
const COUNTER = { x: 0, z: -3.4, spot: [0, -1.6] };

// das fertige Eis als kleines 3D-Modell (für die Hand der Figur)
export function makeIce(order) {
  const g = new THREE.Group();
  if (order.cone) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 12), new THREE.MeshStandardMaterial({ color: '#e0b070', roughness: 0.8 }));
    cone.rotation.x = Math.PI; at(cone, 0, 0, 0); g.add(cone);
  } else g.add(at(cyl(0.16, 0.11, 0.18, '#ffffff', 14), 0, 0.02, 0));
  order.scoops.forEach((f, i) => { const s = sphere(0.12, FLAVORS.find(x => x.id === f).c, 12, 10); at(s, (i % 2 ? 0.03 : -0.02), 0.22 + i * 0.15, 0); g.add(s); });
  if (order.tops.includes('cream')) g.add(at(sphere(0.1, '#ffffff', 10, 8), 0, 0.24 + order.scoops.length * 0.15, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Eisdiele extends ShopRoom {
  constructor(app) {
    super(app, { tiles: ['#fff0f6', '#ffd6e6'], accent: '#ff8fb8', street: 'icecream' });
  }

  build() {
    const s = this.scene;
    // Theke mit Glasvitrine und bunten Eiswannen
    const c = new THREE.Group(); at(c, COUNTER.x, 0, COUNTER.z); s.add(c);
    c.add(at(rbox(7.0, 1.1, 1.4, '#ffffff', 0.1), 0, 0.55, 0));
    c.add(at(rbox(7.1, 0.12, 1.5, '#ff8fb8', 0.04), 0, 1.14, 0));
    const glass = rbox(6.6, 0.7, 0.08, '#cfefff', 0.02, { transparent: true, opacity: 0.4 }); glass.rotation.x = -0.4; at(glass, 0, 1.5, 0.45); c.add(glass);
    FLAVORS.forEach((f, i) => {
      const x = -2.8 + i * 0.8;
      c.add(at(rbox(0.7, 0.12, 0.8, '#d8dde2', 0.02), x, 1.18, -0.1));
      const scoop = sphere(0.3, f.c, 12, 8); scoop.scale.y = 0.55; at(scoop, x, 1.27, -0.1); c.add(scoop);
    });
    for (let i = 0; i < 6; i++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#e0b070' })); cone.rotation.x = Math.PI; at(cone, 3.0 + (i % 2) * 0.2, 1.35, -0.4 + Math.floor(i / 2) * 0.2); c.add(cone); }
    c.traverse(o => { if (o.isMesh) o.userData.counter = true; });
    this.grid.blockRect(COUNTER.x - 3.7, COUNTER.z - 1.8, COUNTER.x + 3.7, COUNTER.z + 0.8, 0.1);
    // Caspar (oder jemand anderes) hinter der Theke
    this.seller = staffPerson(this.app); this.seller.position.set(0.6, 0, COUNTER.z - 1.2); s.add(this.seller.group);
    this.seller.group.traverse(o => { if (o.isMesh) o.userData.counter = true; });
    // großes Schild und eine riesige Eiswaffel an der Rückwand
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.0), new THREE.MeshStandardMaterial({ map: signTexture(t('street.icecream'), { bg: '#ffffff', fg: '#e85a8a', icon: '🍦' }), transparent: true }));
    at(sign, 0, 4.2, -5.75); s.add(sign);
    const big = new THREE.Group(); at(big, 6.4, 0, -5.0); s.add(big);
    const bc = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 16), new THREE.MeshStandardMaterial({ color: '#e0b070' })); bc.rotation.x = Math.PI; at(bc, 0, 1.3, 0); big.add(bc);
    big.add(at(sphere(0.55, '#ff8fb0', 16, 12), 0, 2.3, 0)); big.add(at(sphere(0.48, '#a8dc9a', 16, 12), 0, 2.9, 0));
    this.grid.blockCircle(6.4, -5.0, 0.7);
    // Tischchen mit Stühlen
    this.seats = [];
    for (const [x, z] of [[-4.6, 2.2], [0.6, 2.6], [5.0, 2.0]]) {
      s.add(at(cyl(0.6, 0.6, 0.08, '#ffffff', 20), x, 0.95, z));
      s.add(at(cyl(0.07, 0.07, 0.9, '#c9ced8', 8), x, 0.47, z));
      for (const dx of [-1, 1]) {
        const ch = new THREE.Group(); at(ch, x + dx * 1.0, 0, z); s.add(ch);
        ch.add(at(cyl(0.3, 0.3, 0.08, '#ff8fb8', 14), 0, 0.55, 0));
        for (const k of [-0.18, 0.18]) ch.add(at(cyl(0.03, 0.03, 0.55, '#c9ced8', 6), k, 0.27, 0));
        this.seats.push([x + dx * 1.0, z, dx > 0 ? -Math.PI / 2 : Math.PI / 2]);
      }
      this.grid.blockRect(x - 1.4, z - 0.5, x + 1.4, z + 0.5, 0);
    }
  }

  enter() {
    this.enterRoom();
    this.refreshStaff('seller', 'counter');
    this.seller.facing = this.seller.targetFacing = 0;
    const a = new THREE.Object3D(); a.position.set(0, 3.0, COUNTER.z + 0.3); this.scene.add(a);
    this.labels.push(this.app.labels.add(this.app.ui.signLabel('🍦', 'ice.make', () => this.goCounter()), a));
    setTimeout(() => { if (this.app.current === this) { this.seller.wave(); chat(t('ice.hello')); } }, 600);
  }

  exit() {
    this.party.members.forEach(m => { m.ice?.parent?.remove(m.ice); m.ice = null; });
    this.exitRoom();
  }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (ud.counter) return this.goCounter();
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  goCounter() {
    sfx.tap();
    this.walk(COUNTER.spot[0], COUNTER.spot[1], () => { this.party.leader.faceTowards(0, -10); this.seller.wave(); this.openBuilder(); });
  }

  // Nahansicht: Eis zusammenbauen
  openBuilder() {
    const app = this.app, ui = app.ui;
    const order = { cone: true, scoops: [], tops: [] };
    const box = h('div', 'panel ice-panel');
    const left = h('div', 'ice-left');
    const view = h('div', 'ice-view');
    left.appendChild(view);
    const right = h('div', 'ice-right');
    box.append(left, right);
    const draw = () => {
      view.innerHTML = '';
      const stack = h('div', 'ice-stack');
      order.tops.includes('wafer') && stack.appendChild(h('div', 'ice-wafer'));
      order.tops.includes('cream') && stack.appendChild(h('div', 'ice-cream-top'));
      [...order.scoops].reverse().forEach(id => {
        const f = FLAVORS.find(x => x.id === id);
        const sc = h('div', 'ice-scoop' + (f.dots ? ' dots' : '')); sc.style.background = f.c;
        if (order.tops.includes('sprinkles')) sc.classList.add('sprinkles');
        if (order.tops.includes('sauce')) sc.classList.add('sauce');
        stack.appendChild(sc);
      });
      stack.appendChild(h('div', order.cone ? 'ice-cone' : 'ice-cup'));
      view.appendChild(stack);
      price.innerHTML = `${'★'.repeat(Math.max(1, order.scoops.length))}`;
      done.style.visibility = order.scoops.length ? '' : 'hidden';
    };
    // 1) Waffel oder Becher
    const row1 = h('div', 'ice-row');
    for (const [cone, icon, key] of [[true, '🍦', 'ice.cone'], [false, '🥣', 'ice.cup']]) {
      const b = h('button', 'ice-btn' + (order.cone === cone ? ' on' : ''), `<span class="ice-ico">${icon}</span>`);
      b.appendChild(wordEl(key, { cls: 'small' }));
      onTap(b, () => { order.cone = cone; row1.querySelectorAll('.ice-btn').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.pop(); say(t(key)); draw(); });
      row1.appendChild(b);
    }
    // 2) Sorten (bis zu drei Kugeln)
    const row2 = h('div', 'ice-row ice-flavors');
    for (const f of FLAVORS) {
      const b = h('button', 'ice-btn flavor', `<span class="ice-dot${f.dots ? ' dots' : ''}" style="background:${f.c}"></span>`);
      b.appendChild(wordEl('ice.f.' + f.id, { cls: 'small' }));
      onTap(b, () => {
        say(t('ice.f.' + f.id));
        if (order.scoops.length >= 3) { sfx.boing(); chat(t('ice.full')); return; }
        sfx.pop(); order.scoops.push(f.id); draw();
      });
      row2.appendChild(b);
    }
    const undo = h('button', 'ice-btn undo', '↩');
    onTap(undo, () => { if (order.scoops.length) { order.scoops.pop(); sfx.tap(); draw(); } });
    row2.appendChild(undo);
    // 3) obendrauf
    const row3 = h('div', 'ice-row');
    for (const tp of TOPS) {
      const b = h('button', 'ice-btn top', `<span class="ice-ico">${tp.icon}</span>`);
      b.appendChild(wordEl('ice.t.' + tp.id, { cls: 'small' }));
      onTap(b, () => {
        const i = order.tops.indexOf(tp.id);
        if (i >= 0) { order.tops.splice(i, 1); b.classList.remove('on'); } else { order.tops.push(tp.id); b.classList.add('on'); say(t('ice.t.' + tp.id)); }
        sfx.pop(); draw();
      });
      row3.appendChild(b);
    }
    const title = (key) => { const d = h('div', 'ice-title'); d.appendChild(wordEl(key, { cls: 'small' })); return d; };
    right.append(title('ice.q1'), row1, title('ice.q2'), row2, title('ice.q3'), row3);
    const price = h('div', 'ice-price');
    const done = h('button', 'big-btn play ice-done', '✔ ');
    done.appendChild(wordEl('ice.ready', { cls: 'small' }));
    onTap(done, () => { if (order.scoops.length) this.pay(order); });
    const foot = h('div', 'ice-foot'); foot.append(price, done); left.appendChild(foot);
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
    draw();
    chat(t('ice.q1'));
  }

  pay(order) {
    const app = this.app, ui = app.ui, p = app.profile;
    const n = order.scoops.length;
    const own = p.coins;
    const box = h('div', 'panel shop checkout');
    const keeper = h('div', 'keeper', '<span class="keeper-face">🧑‍🍳</span>');
    const keeperSay = h('div', 'keeper-say'); keeper.appendChild(keeperSay);
    const talk = (key, extra = '', quiet = false) => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); (quiet ? chatQ : sayQueue)(t(key) + extra); };
    box.appendChild(keeper);
    const belt = h('div', 'belt'); order.scoops.forEach(id => { const d = h('span', 'ice-dot'); d.style.background = FLAVORS.find(f => f.id === id).c; belt.appendChild(d); }); box.appendChild(belt);
    const counter = h('div', 'counter-row'); const slots = [];
    for (let i = 0; i < n; i++) { const sl = h('div', 'coin-slot'); counter.appendChild(sl); slots.push(sl); }
    const purse = h('div', 'coin-row purse');
    ui.openModal(box, 'center');
    let paid = 0, finished = false;
    const coinsStep = () => {
      box.append(counter, purse);
      talk('shop.costs', ` ${coinsText(n)}. ${own > 0 ? t('mk.pick') : ''}`);
      if (own === 0) { setTimeout(gift, 2500); return; }
      for (let i = 0; i < Math.min(own, 20); i++) {
        const c = h('button', 'coin', '★');
        onTap(c, () => {
          if (c.classList.contains('got') || finished) return;
          if (paid >= n) { sfx.boing(); talk('mk.coinsok', '', true); return; }
          c.classList.add('got'); slots[paid].classList.add('on'); slots[paid].textContent = '★';
          paid++; sfx.coin(paid); sayQueue(t('num.' + paid));
          if (paid === n) setTimeout(finish, 600); else if (paid === own) setTimeout(gift, 600);
        });
        purse.appendChild(c);
      }
    };
    const gift = () => {
      talk('ice.gift');
      for (let i = paid; i < n; i++) setTimeout(() => { slots[i].classList.add('on', 'gift'); slots[i].textContent = '💖'; sfx.coin(i); }, 300 + (i - paid) * 250);
      setTimeout(finish, 2400 + (n - paid) * 250);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      p.coins -= Math.min(paid, n); ui.setCoins(p.coins);
      p.ices = (p.ices || 0) + 1;
      app.saveProfile();
      talk('ice.enjoy', '', true);
      ui.confetti(keeper, ['🍦', '⭐', '💖']);
      setTimeout(() => { ui.closeModal(); this.eat(order); }, 1800);
    };
    if (p.level === 'big' && n > 1) {
      const sum = h('div', 'sum', order.scoops.map(() => '1').join(' + ') + ' = <b>?</b>');
      const choices = h('div', 'choices');
      answerChoices(n).forEach(v => {
        const b = h('button', 'choice', String(v));
        onTap(b, () => {
          if (v !== n) { sfx.boing(); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); return; }
          if (choices.dataset.done) return;
          choices.dataset.done = '1'; sfx.chime(); b.classList.add('right');
          sum.innerHTML = order.scoops.map(() => '1').join(' + ') + ` = <b>${n}</b>`;
          sayQueue(`${order.scoops.map(() => t('num.1')).join(' ' + t('pay.plus') + ' ')} ${t('pay.is')} ${t('num.' + n)}!`);
          setTimeout(() => { sum.remove(); choices.remove(); coinsStep(); }, 900);
        });
        choices.appendChild(b);
      });
      box.append(sum, choices);
      talk('ice.howmuch');
    } else coinsStep();
  }

  // Eis in die Hand, zu einem freien Stuhl, schlecken (Kugeln werden kleiner)
  eat(order) {
    const L = this.party.leader;
    L.ice?.parent?.remove(L.ice);
    const ice = makeIce(order); ice.scale.setScalar(1.6); at(ice, 0, -0.78, 0.12);
    L.arms[0].add(ice); L.ice = ice;
    const seat = this.seats[Math.floor(rand(0, this.seats.length))];
    this.walk(seat[0] + (seat[2] > 0 ? -0.9 : 0.9), seat[1], () => { L.faceTowards(seat[0], seat[1]); L.jump?.(); });
    this.eating = { ice, t: 0 };
  }

  update(dt, time) {
    this.updateRoom(dt, time, null);
    this.seller.update(dt, time);
    const e = this.eating;
    if (e) {
      e.t += dt;
      const k = Math.max(0.05, 1 - e.t / 25);
      e.ice.children.forEach((c, i) => { if (i > 0) c.scale.setScalar(k); });
      if (e.t > 25) { e.ice.parent?.remove(e.ice); this.party.leader.ice = null; this.eating = null; }
    }
  }
}
