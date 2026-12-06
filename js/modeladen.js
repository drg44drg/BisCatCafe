// MartasDesign: Modeladen für die Figuren. Sachen auf Podesten ansehen, kaufen und anziehen.
// Gekaufte Sachen kann man hier jederzeit wieder an- und ausziehen (kostet nichts mehr).
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, iconSprite } from './toy.js';
import { Person } from './people.js';
import { WEAR } from './data.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl, coinsText } from './i18n.js';
import { ShopRoom } from './markt.js';

const SPOTS = {
  catears: { x: -6.2, z: -4.4, ly: 2.3 },
  necklace: { x: -2.4, z: -4.4, ly: 3.1 },
  dress: { x: 1.4, z: -4.4, ly: 2.3 },
  crown: { x: 5.2, z: -4.4, ly: 3.1 },
  hat: { x: -5.0, z: 1.4, ly: 2.2 },
  glasses: { x: -1.2, z: 1.4, ly: 3.0 },
  bracelet: { x: 2.6, z: 1.4, ly: 2.2 },
  beanie: { x: -2.6, z: 4.6, ly: 2.6 },
  hairband: { x: 1.6, z: 4.6, ly: 2.6 },
};

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export class ModeLaden extends ShopRoom {
  constructor(app) {
    super(app, { tiles: ['#fdf1f6', '#f6dfe9'], accent: '#e85aa8', street: 'fashion' });
  }

  build() {
    const s = this.scene;
    for (const it of WEAR) {
      const sp = SPOTS[it.id];
      const g = new THREE.Group(); at(g, sp.x, 0, sp.z); s.add(g);
      g.add(at(cyl(0.9, 1.0, 0.5, '#ffffff', 28), 0, 0.25, 0));
      g.add(at(cyl(1.02, 1.02, 0.08, '#e85aa8', 28), 0, 0.5, 0));
      g.add(at(cyl(0.05, 0.05, 1.0, '#c9ced8', 8), 0, 1.0, 0));
      const icon = iconSprite(it.icon, 1.0); at(icon, 0, 1.75, 0); g.add(icon);
      g.traverse(o => { if (o.isMesh || o.isSprite) o.userData.product = it.id; });
      this.grid.blockCircle(sp.x, sp.z, 1.1);
    }
    // großer Spiegel an der Rückwand
    const mirror = rbox(1.6, 3.0, 0.1, '#ffffff', 0.08); at(mirror, -8.2 + 0.6, 1.9, -5.9); s.add(mirror);
    const glass = rbox(1.3, 2.7, 0.05, '#d8eef8', 0.04); at(glass, -7.6, 1.9, -5.83); s.add(glass);
    // Theke mit Verkäuferin rechts
    const counter = rbox(1.3, 1.1, 3.0, '#ffffff', 0.12); at(counter, 6.6, 0.55, 2.8); s.add(counter);
    s.add(at(rbox(1.4, 0.1, 3.1, '#e85aa8', 0.04), 6.6, 1.12, 2.8));
    s.add(at(sphere(0.25, '#ffd23f'), 6.6, 1.4, 2.0));
    this.grid.blockRect(5.95, 1.3, 7.25, 4.3, 0.3);
    this.seller = new Person({ look: 'woman', age: 'adult', colors: { skin: 3, hair: 1, shirt: 6, pants: 3 } });
    this.seller.setWear(['catears', 'necklace']);
    this.seller.position.set(7.9, 0, 2.8);
    this.seller.facing = this.seller.targetFacing = -Math.PI / 2;
    s.add(this.seller.group);
    this.grid.blockRect(7.5, 2.2, 8.4, 3.4, 0.1);
  }

  enter() {
    const app = this.app;
    this.refreshStaff('seller');
    this.enterRoom();
    for (const it of WEAR) {
      const sp = SPOTS[it.id];
      const a = new THREE.Object3D(); a.position.set(sp.x, sp.ly, sp.z); this.scene.add(a);
      const el = app.ui.signLabel(it.icon, 'wear.' + it.id, () => this.goProduct(it.id));
      el.appendChild(Object.assign(document.createElement('span'), { className: 'price-tag', textContent: '★'.repeat(it.price) }));
      this.labels.push(app.labels.add(el, a));
    }
    setTimeout(() => { if (this.app.current === this) { this.seller.wave(1.2); chat(t('fd.hello')); } }, 500);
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
    this.walk(sp.x, sp.z + 1.6, () => {
      this.party.leader.faceTowards(sp.x, sp.z);
      this.openItem(WEAR.find(w => w.id === id));
    });
  }

  // Kauf- und Anzieh-Fenster
  openItem(it) {
    const app = this.app, ui = app.ui, p = app.profile;
    p.wardrobe = p.wardrobe || []; p.wear = p.wear || {};
    const members = app.party.members.filter(m => !m.guest);   // Begleitung aus der Familie zieht sich nichts an
    const names = [p.name, p.name2].map((n, i) => n || (i ? '2' : '1'));
    const box = h('div', 'panel shop cs-one fd-one');
    const keeper = h('div', 'keeper', '<span class="keeper-face">👩🏻‍🦰</span>');
    const keeperSay = h('div', 'keeper-say');
    keeper.appendChild(keeperSay);
    const talk = (key, extra = '', quiet = false) => { keeperSay.innerHTML = ''; keeperSay.appendChild(wordEl(key, { cls: 'small' })); (quiet ? chatQ : sayQueue)(t(key) + extra); };
    const card = h('div', 'cs-item big');
    card.innerHTML = `<span class="cs-icon emoji">${it.icon}</span>`;
    card.appendChild(wordEl('wear.' + it.id));
    card.appendChild(h('div', 'cs-price', '★'.repeat(it.price)));
    const wallet = h('div', 'wallet', `<span class="coin-ico">★</span> ${p.coins}`);
    const actions = h('div', 'cs-actions');
    box.append(keeper, card, wallet, actions);
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
    say(t('wear.' + it.id));

    const wearing = (i) => (p.wear[i] || []).includes(it.id);
    const setWear = (i, on) => {
      const list = (p.wear[i] || []).filter(x => x !== it.id);
      if (on) list.push(it.id);
      p.wear[i] = list;
      members[i].setWear(list);
      app.saveProfile();
    };
    const finish = () => {
      const ok = h('button', 'big-btn play', '✔ ');
      ok.appendChild(wordEl('cs.done', { cls: 'small' }));
      onTap(ok, () => { sfx.pop(); ui.closeModal(); });
      actions.appendChild(ok);
    };
    // Wer trägt es? Bei einer Figur direkt, bei Paaren je ein Knopf zum An- und Ausziehen.
    const wearButtons = () => {
      actions.innerHTML = '';
      if (members.length > 1) {
        const ttl = h('div', 'set-title'); ttl.appendChild(wordEl('fd.who', { cls: 'small' })); actions.appendChild(ttl);
      }
      const row = h('div', 'wear-row');
      members.forEach((m, i) => {
        const b = h('button', 'big-btn wear-btn' + (wearing(i) ? ' on' : ''));
        const label = () => { b.innerHTML = ''; if (members.length > 1) b.appendChild(document.createTextNode(names[i] + ': ')); b.appendChild(wordEl(wearing(i) ? 'fd.off' : 'fd.on', { cls: 'small' })); b.classList.toggle('on', wearing(i)); };
        label();
        onTap(b, () => {
          const on = !wearing(i);
          setWear(i, on); sfx.pop();
          if (on) { m.wave(1); ui.confetti(b, [it.icon, '✨', '💖']); talk('fd.done', '', true); }
          label();
        });
        row.appendChild(b);
      });
      actions.appendChild(row);
      finish();
    };
    if (p.wardrobe.includes(it.id)) { wearButtons(); return; }
    if (p.coins < it.price) { talk('cs.more', ` ${coinsText(it.price - p.coins)}`); finish(); return; }
    const buy = h('button', 'big-btn', '🛍️ ');
    buy.appendChild(wordEl('cs.buy', { cls: 'small' }));
    actions.appendChild(buy);
    onTap(buy, () => {
      p.coins -= it.price; ui.setCoins(p.coins);
      p.wardrobe.push(it.id);
      wallet.innerHTML = `<span class="coin-ico">★</span> ${p.coins}`;
      sfx.chime(); ui.confetti(card, [it.icon, '⭐', '💖']);
      if (members.length === 1) { setWear(0, true); members[0].wave(1); talk('fd.done', '', true); actions.innerHTML = ''; wearButtons(); }
      else { app.saveProfile(); talk('fd.who'); wearButtons(); }
    });
  }

  update(dt, time) {
    this.seller.update(dt, time);
    this.updateRoom(dt, time, null);
  }
}
