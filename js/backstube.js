// Backstube in der Bäckerei: echte, einfache Rezepte mit wenigen Zutaten.
// Rezept wählen (auch glutenfrei mit grünem GF-Schild), Zutaten in die Schüssel ziehen
// (oder antippen), Teig kneten, bei Brezen noch Salz drauf, dann ab in den Ofen.
// Kindergartenkind: jede Zutat einmal. Schulkind: mit Mengen (z. B. 3 Löffel Mehl).
// Nichts kann misslingen: falsche Zutaten hüpfen freundlich zurück.
import { sfx, say, sayQueue, chat } from './audio.js';
import { t, raw, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Zutaten im Regal
export const INGR = {
  flour: { icon: '🌾' }, gfflour: { icon: '🌾', gf: true }, water: { icon: '💧' }, yeast: { icon: '🟨' },
  salt: { icon: '🧂' }, sugar: { icon: '🍬' }, eggs: { icon: '🥚' }, butter: { icon: '🧈' }, milk: { icon: '🥛' },
};
// Rezepte: Mengen für Schulkinder (Kindergartenkinder geben jede Zutat einmal dazu).
// Brot: Mehl, Wasser, Hefe, Salz. Kuchen: Vierviertelkuchen (gleich viel Mehl, Zucker, Eier, Butter).
// Brezen: Mehl, Wasser, Hefe, Butter; nach dem Kneten grobes Salz obendrauf.
export const RECIPES = [
  { id: 'bread', icon: '🍞', items: [['flour', 3], ['water', 2], ['yeast', 1], ['salt', 1]] },
  { id: 'cake', icon: '🍰', items: [['flour', 2], ['sugar', 2], ['eggs', 2], ['butter', 2]] },
  { id: 'pretzel', icon: '🥨', items: [['flour', 3], ['water', 2], ['yeast', 1], ['butter', 1]], top: 'salt' },
];
const gfBadge = '<span class="gf-badge">GF</span>';

export function openBakery(app, onDone) {
  const ui = app.ui, big = app.profile?.level === 'big';
  const box = h('div', 'panel bakery');
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'full');
  chooseRecipe();

  function chooseRecipe() {
    box.querySelectorAll(':scope > :not(.close-btn)').forEach(e => e.remove());
    box.className = 'panel bakery pick';
    const title = wordEl('bk.recipes', { cls: 'big' }); box.appendChild(title);
    const grid = h('div', 'bake-cards');
    for (const r of RECIPES) for (const gf of [false, true]) {
      const c = h('button', 'bake-card' + (gf ? ' gf' : ''), `<span class="bake-icon">${r.icon}</span>${gf ? gfBadge : ''}`);
      c.appendChild(wordEl('bk.i.' + r.id, { cls: 'small' }));
      onTap(c, () => { sfx.pop(); mix(r, gf); });
      grid.appendChild(c);
    }
    box.appendChild(grid);
    sayQueue(t('bk.whatbake'));
  }

  function mix(r, gf) {
    box.querySelectorAll(':scope > :not(.close-btn)').forEach(e => e.remove());
    box.className = 'panel bakery mix' + (gf ? ' gf' : '');
    // Zutaten dieses Rezepts (glutenfrei: GF-Mehl statt Mehl)
    const need = {}, order = [];
    for (const [id, n] of r.items) { const k = gf && id === 'flour' ? 'gfflour' : id; need[k] = big ? n : 1; order.push(k); }
    const placed = {};
    // 1) Rezeptkarte
    const card = h('div', 'recipe-note');
    const head = h('div', 'recipe-head', r.icon + (gf ? gfBadge : '')); head.appendChild(wordEl('bk.i.' + r.id, { cls: 'small' }));
    card.appendChild(head);
    const rows = {};
    for (const k of order) {
      const row = h('div', 'recipe-row');
      row.innerHTML = (need[k] > 1 ? `<span class="qty">${need[k]}×</span>` : '') + `<span class="ri">${INGR[k].icon}</span>` + (INGR[k].gf ? gfBadge : '');
      row.appendChild(wordEl('bk.z.' + k, { cls: 'tiny' }));
      const dots = h('div', 'dots'); for (let i = 0; i < need[k]; i++) dots.appendChild(h('span', 'dot'));
      row.appendChild(dots);
      rows[k] = row; card.appendChild(row);
    }
    // 2) Schüssel bzw. Knetmaschine in der Mitte
    const mid = h('div', 'bowl-wrap');
    const bowl = h('div', 'bowl', '<div class="bowl-in"></div><div class="bowl-dough"></div>');
    const hint = h('div', 'bowl-hint'); mid.append(bowl, hint);
    // 3) Regal mit allen Zutaten
    const shelf = h('div', 'ingr-shelf');
    for (const [k, v] of Object.entries(INGR)) {
      const it = h('div', 'ingr', `<span class="ri">${v.icon}</span>${v.gf ? gfBadge : ''}`);
      it.dataset.id = k; it.appendChild(wordEl('bk.z.' + k, { cls: 'tiny' }));
      shelf.appendChild(it);
    }
    box.append(card, mid, shelf);
    sayQueue(t('bk.mixq'));

    let phase = 'add', kneads = 0;
    const complete = () => order.every(k => (placed[k] || 0) >= need[k]);
    const add = (k) => {
      if (phase !== 'add' && !(phase === 'top' && k === r.top)) return false;
      if (phase === 'top') { phase = 'oven'; sfx.pop(); say(t('bk.z.salt')); bowl.classList.add('salted'); toOven(); return true; }
      if ((need[k] || 0) <= (placed[k] || 0)) return false;
      placed[k] = (placed[k] || 0) + 1;
      rows[k].querySelectorAll('.dot')[placed[k] - 1].classList.add('on');
      if (placed[k] >= need[k]) rows[k].classList.add('done');
      sfx.pop(); say(t('bk.z.' + k));
      const drop = h('span', 'bowl-drop', INGR[k].icon); bowl.querySelector('.bowl-in').appendChild(drop);
      bowl.classList.remove('plop'); void bowl.offsetWidth; bowl.classList.add('plop');
      if (complete()) { phase = 'knead'; setTimeout(startKnead, 400); }
      return true;
    };
    const nope = (k) => {
      sfx.boing();
      card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle');
      if (k === 'flour' && need.gfflour) chat(t('bk.lookgf'));
    };
    function startKnead() {
      box.classList.add('knead');
      hint.innerHTML = ''; hint.appendChild(wordEl('bk.kneadq', { cls: 'small' }));
      sfx.chime(); sayQueue(t('bk.kneadq'));
    }
    onTap(bowl, () => {
      if (phase !== 'knead') return;
      kneads++; sfx.pop();
      bowl.classList.remove('spin'); void bowl.offsetWidth; bowl.classList.add('spin');
      bowl.style.setProperty('--dough', Math.min(1, kneads / 5));
      if (kneads >= 5) {
        bowl.classList.add('ready');
        // Teig wird zur Form: Brot, Kuchen oder Breze (noch roh und hell)
        bowl.querySelector('.bowl-dough').innerHTML = `<span class="shape">${r.icon}</span>`;
        if (r.top) { phase = 'top'; hint.innerHTML = ''; hint.appendChild(wordEl('bk.topq', { cls: 'small' })); sayQueue(t('bk.topq')); }
        else { phase = 'oven'; toOven(); }
      }
    });
    function toOven() {
      hint.innerHTML = '';
      const go = h('button', 'big-btn play bake-go', '🔥 '); go.appendChild(wordEl('bk.ovenbtn', { cls: 'small' }));
      onTap(go, () => { sfx.chime(); ui.closeModal(); onDone(r.id, gf); });
      hint.appendChild(go);
    }

    // Ziehen (oder antippen = fliegt in die Schüssel)
    let drag = null;
    const inBowl = (x, y) => { const b = bowl.getBoundingClientRect(); return x > b.left - 20 && x < b.right + 20 && y > b.top - 20 && y < b.bottom + 20; };
    shelf.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.ingr'); if (!c || drag) return;
      e.preventDefault();
      const rc = c.getBoundingClientRect();
      const ghost = c.cloneNode(true); ghost.classList.add('ghost');
      ghost.style.width = rc.width + 'px'; ghost.style.height = rc.height + 'px';
      document.body.appendChild(ghost);
      drag = { id: c.dataset.id, ghost, ox: e.clientX - rc.left, oy: e.clientY - rc.top, home: rc, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId };
      move(e);
      shelf.setPointerCapture?.(e.pointerId);
    });
    const move = (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      drag.ghost.style.transform = `translate(${e.clientX - drag.ox}px, ${e.clientY - drag.oy}px) scale(1.15) rotate(-4deg)`;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
      bowl.classList.toggle('hover', inBowl(e.clientX, e.clientY));
    };
    shelf.addEventListener('pointermove', move);
    const end = (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      const d = drag; drag = null; bowl.classList.remove('hover');
      const over = !d.moved || inBowl(e.clientX, e.clientY);
      if (over && add(d.id)) { d.ghost.remove(); return; }
      if (over) nope(d.id);
      d.ghost.classList.add('back');
      d.ghost.style.transform = `translate(${d.home.left}px, ${d.home.top}px)`;
      setTimeout(() => d.ghost.remove(), 450);
    };
    shelf.addEventListener('pointerup', end);
    shelf.addEventListener('pointercancel', end);
    shelf.addEventListener('lostpointercapture', end);
  }
}
