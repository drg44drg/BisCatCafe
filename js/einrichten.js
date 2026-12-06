// Café einrichten: mit verdienten Münzen das BisCat Café schmücken. Drei Plätze: Bild an der Wand,
// Katzenkörbchen und Lichterkette. Was man aussucht, bleibt (profile.cafeDeco). Fehlen Münzen,
// steht nur dran, wie viele noch fehlen; nichts geht verloren.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, signTexture } from './toy.js';
import { sfx, say, sayQueue } from './audio.js';
import { t, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export const DECO = {
  picture: { icon: '🖼️', price: 2, items: [{ id: 'cat', icon: '🐱' }, { id: 'sun', icon: '🌻' }, { id: 'rainbow', icon: '🌈' }, { id: 'mountain', icon: '🏔️' }, { id: 'fish', icon: '🐟' }] },
  bed: { icon: '🧺', price: 2, items: [{ id: 'pink', c: '#ff9ec4' }, { id: 'blue', c: '#9fd3f0' }, { id: 'green', c: '#a8dc9a' }, { id: 'yellow', c: '#ffe27a' }] },
  lights: { icon: '💡', price: 1, items: [{ id: 'rainbow', cs: ['#e8463c', '#ffd23f', '#45b860', '#3c8ce8'] }, { id: 'gold', cs: ['#ffd23f', '#ffb21e'] }, { id: 'pink', cs: ['#ff8fb8', '#ffffff'] }] },
};

// baut die gewählte Einrichtung (Wand hinten bei z0)
export function buildDeco(deco, z0) {
  const g = new THREE.Group();
  if (deco.picture) {
    const it = DECO.picture.items.find(i => i.id === deco.picture);
    const frame = rbox(1.5, 1.2, 0.08, '#c98b4a', 0.04); at(frame, 0.2, 2.5, z0 + 0.08); g.add(frame);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.95), new THREE.MeshBasicMaterial({ map: signTexture(it.icon, { bg: '#fff6e6', fg: '#333', w: 160, h: 128 }) }));
    at(pic, 0.2, 2.5, z0 + 0.13); g.add(pic);
  }
  if (deco.bed) {
    const c = DECO.bed.items.find(i => i.id === deco.bed).c;
    const bed = new THREE.Group(); at(bed, 2.6, 0, 6.0); g.add(bed);
    bed.add(at(cyl(0.75, 0.65, 0.3, c, 20), 0, 0.15, 0));
    const pillow = cyl(0.55, 0.55, 0.12, '#ffffff', 20); at(pillow, 0, 0.3, 0); bed.add(pillow);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: c })); rim.rotation.x = Math.PI / 2; at(rim, 0, 0.32, 0); bed.add(rim);
    g.userData.bed = [2.6, 6.0];
  }
  if (deco.lights) {
    const cs = DECO.lights.items.find(i => i.id === deco.lights).cs;
    for (let i = 0; i <= 40; i++) {
      const x = -9.5 + i * 0.475, sag = Math.sin((i % 8) / 8 * Math.PI) * 0.3;
      const b = sphere(0.09, cs[i % cs.length], 6, 5); b.material = new THREE.MeshBasicMaterial({ color: cs[i % cs.length] });
      at(b, x, 4.6 - sag, z0 + 0.15); g.add(b);
    }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

export function openDecor(app, onChange) {
  const p = app.profile, ui = app.ui;
  p.cafeDeco = p.cafeDeco || {};
  const box = h('div', 'panel deco-panel');
  const title = h('div', 'deco-title', '🛋️ '); title.appendChild(wordEl('deco.title')); box.appendChild(title);
  for (const [slot, D] of Object.entries(DECO)) {
    const row = h('div', 'deco-row');
    const lab = h('div', 'deco-lab', D.icon + ' '); lab.appendChild(wordEl('deco.' + slot, { cls: 'small' })); row.appendChild(lab);
    for (const it of D.items) {
      const on = p.cafeDeco[slot] === it.id;
      const b = h('button', 'deco-btn' + (on ? ' on' : ''));
      if (it.icon) b.textContent = it.icon;
      else if (it.c) b.style.background = it.c;
      else b.style.background = `linear-gradient(90deg, ${it.cs.join(', ')})`;
      onTap(b, () => {
        if (p.cafeDeco[slot] === it.id) return;
        // schon einmal gekauft? Dann umsonst wechseln
        p.decoOwned = p.decoOwned || {};
        const key = slot + ':' + it.id;
        if (!p.decoOwned[key]) {
          if (p.coins < D.price) { sfx.boing(); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); say(t('deco.more').replace('{n}', D.price - p.coins)); return; }
          p.coins -= D.price; ui.setCoins(p.coins); p.decoOwned[key] = true;
        }
        p.cafeDeco[slot] = it.id; app.saveProfile();
        row.querySelectorAll('.deco-btn').forEach(x => x.classList.remove('on')); b.classList.add('on');
        sfx.chime(); ui.confetti(b, ['✨', '💖']);
        onChange?.();
      });
      row.appendChild(b);
    }
    row.appendChild(h('div', 'deco-price', `${D.price} 🪙`));
    box.appendChild(row);
  }
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  sayQueue(t('deco.hello'));
}
