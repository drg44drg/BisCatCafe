// Rechenheft: zehn Aufgabenarten wie im Mathe-Heft der 1. Klasse, alles selbst gestaltet.
// Zahlen-Kärtchen antippen oder in die Lücke ziehen; eine falsche Karte hüpft nur zurück.
// Kindergartenkind: Zahlen bis 10, Schulkind: bis 20. Fünf richtige Runden = Häkchen,
// jede Aufgabenart gibt beim ersten Mal einen Stern (Münze + Tagesplan "Schule").
import { sfx, say, sayQueue, chatQ } from './audio.js';
import { t, wordEl } from './i18n.js';
import { planDone } from './tagesplan.js';
import { openZiffernheft } from './ziffernheft.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const GOAL = 5;

export const TASKS = [
  { id: 'nb', icon: '🏠' }, { id: 'row', icon: '➡️' }, { id: 'pat', icon: '🔢' }, { id: 'chain', icon: '⛓️' },
  { id: 'fing', icon: '✋' }, { id: 'ten', icon: '🔴' }, { id: 'dice', icon: '🎲' }, { id: 'count', icon: '🍎' },
  { id: 'zero', icon: '🎈' }, { id: 'ord', icon: '🥇' }, { id: 'write', icon: '✏️' },
];

// ---------- kleine Bilder (selbst gezeichnet) ----------
export function handSVG(n, flip = false) {
  // Daumen zuerst, dann Zeige-, Mittel-, Ring- und kleiner Finger
  const f = [[14, 62, 13, 30, -38], [32, 30, 12, 44, -6], [47, 24, 12, 48, 0], [62, 28, 12, 44, 5], [76, 38, 11, 34, 12]];
  let s = `<svg viewBox="-14 0 114 124" class="rh-hand${flip ? ' flip' : ''}"><g fill="#ffd3b0" stroke="#c98a5e" stroke-width="2.5">`;
  f.forEach(([x, y, w, len, rot], i) => {
    const up = i < n;
    const L = up ? len : 14, Y = up ? y : 66;
    s += `<rect x="${x - w / 2}" y="${Y}" width="${w}" height="${L + 10}" rx="${w / 2}" transform="rotate(${rot} ${x} ${Y + L})" ${up ? '' : 'fill="#f2bf98"'}/>`;
  });
  s += '<rect x="22" y="62" width="64" height="52" rx="22"/></g></svg>';
  return s;
}
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
export function diceSVG(n) {
  return `<svg viewBox="0 0 100 100" class="rh-die"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="#bbb" stroke-width="3"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#d23a4a"/>`).join('')}</svg>`;
}
function tenFrame(n) {
  const f = h('div', 'rh-ten');
  for (let i = 0; i < 10; i++) { const c = h('span', 'rh-cell'); if (i < n) c.appendChild(h('span', 'rh-dot')); f.appendChild(c); }
  return f;
}

// selbst ausgedachte Bildergeschichten (je 4 Bilder in der richtigen Reihenfolge)
const STORIES = [
  ['🥚', '🐣', '🐥', '🐔'], ['🌱', '🌿', '🌷', '💐'], ['❄️', '⛄', '☀️', '💧'], ['🍞', '🧈', '🥪', '😋'],
  ['🐛', '🍃', '🛌', '🦋'], ['🥣', '🍰', '🕯️', '🎂'], ['🛁', '🧼', '🧴', '😊'], ['🌑', '🌓', '🌕', '🌖'],
];
const ORD_ITEMS = ['👑', '🎀', '🧢', '🎩', '👓', '🌸'];
const KIDS = ['👧', '🧒', '👦', '👶', '🧑'];
const COUNT_ICONS = ['🍎', '🐟', '⭐', '🧶', '🐱', '🍓', '🐞', '🌼'];

export function openRechenheft(app) {
  const p = app.profile;
  p.mathDone = p.mathDone || {};
  const big = p.level === 'big';
  const MAX = big ? 20 : 10;
  const box = h('div', 'panel school-panel lh rh');
  const head = h('div', 'sc-head');
  const body = h('div', 'lh-body');
  box.append(head, body, app.ui.closeBtn());
  app.ui.openModal(box, 'full');
  let timer = null, scoreEl = null, right = 0, task = null, zhStop = null;
  const stop = () => { clearTimeout(timer); timer = null; if (zhStop) { zhStop(); zhStop = null; } };
  box.querySelector('.close-btn, button:last-child')?.addEventListener('click', () => stop(), true);

  const header = (icon, key, back) => {
    head.innerHTML = '';
    if (back) { const b = h('button', 'round-btn lh-back', '⬅'); onTap(b, () => { sfx.pop(); stop(); back(); }); head.appendChild(b); }
    head.appendChild(h('span', 'sc-icon', icon));
    head.appendChild(wordEl(key, { cls: 'small' }));
    if (back) { scoreEl = h('div', 'sc-score'); head.appendChild(scoreEl); }
  };
  const showScore = () => { if (scoreEl) scoreEl.textContent = '⭐'.repeat(Math.min(right, GOAL)) + '☆'.repeat(Math.max(0, GOAL - right)); };

  // ---------- Übersicht ----------
  const overview = () => {
    stop();
    header('📐', 'rh.book');
    body.innerHTML = '';
    const grid = h('div', 'rh-grid');
    TASKS.forEach(tk => {
      const b = h('button', 'lh-part rh-task' + (p.mathDone[tk.id] ? ' full' : ''));
      b.appendChild(h('span', 'lh-picon', tk.icon));
      b.appendChild(wordEl('rh.t.' + tk.id, { cls: 'small' }));
      if (p.mathDone[tk.id]) b.appendChild(h('span', 'lh-check', '✓'));
      onTap(b, (e) => { if (e.target.closest('.word')) return; sfx.pop(); start(tk); });
      grid.appendChild(b);
    });
    body.appendChild(grid);
  };

  const start = (tk) => {
    task = tk; right = 0;
    header(tk.icon, 'rh.t.' + tk.id, overview);
    if (tk.id === 'write') {
      scoreEl.textContent = '';
      body.innerHTML = '';
      zhStop = openZiffernheft(body, app, { onStar: (d, first) => {
        planDone(app, 'school'); planDone(app, 'trace');
        if (first) { p.coins += 1; app.ui.setCoins(p.coins); app.ui.flyCoins(1); app.saveProfile(); chatQ(t('pg.great') + ' ' + t('pg.star')); }
        else chatQ(t('pg.great'));
        if (Object.keys(p.digitsDone || {}).length >= 3) { p.mathDone.write = true; app.saveProfile(); }
      } });
      return;
    }
    showScore();
    ROUND[tk.id]();
  };

  // eine Runde geschafft
  const won = (el) => {
    sfx.chime();
    if (el) app.ui.confetti(el, ['⭐', '✨', '💖']);
    right++; showScore();
    if (right === GOAL) {
      planDone(app, 'school');
      if (!p.mathDone[task.id]) {
        p.mathDone[task.id] = true;
        p.coins += 1; app.ui.setCoins(p.coins); app.ui.flyCoins(1); app.saveProfile();
        chatQ(t('pg.great') + ' ' + t('pg.star'));
      }
      timer = setTimeout(overview, 2200);
      return;
    }
    timer = setTimeout(ROUND[task.id], 1500);
  };

  // ---------- Lücken füllen: Karte antippen oder hineinziehen ----------
  // gaps: Elemente mit dataset.v (richtige Antwort); cards: [{ v, label }]
  const filler = (gaps, cards, { speak = (v) => say(String(v)), onDone = (el) => won(el), tray = body } = {}) => {
    let sel = null;
    const open = () => gaps.filter(g => !g.classList.contains('filled'));
    const select = (g) => { gaps.forEach(x => x.classList.toggle('sel', x === g)); sel = g; };
    gaps.forEach(g => onTap(g, () => { if (!g.classList.contains('filled')) { sfx.pop(); select(g); } }));
    select(open()[0]);
    const row = h('div', 'rh-cards');
    const tryCard = (c, card, gap) => {
      if (!gap || gap.classList.contains('filled')) return;
      if (String(card.v) === gap.dataset.v) {
        gap.classList.add('filled'); gap.classList.remove('sel');
        gap.innerHTML = card.label ?? String(card.v);
        c.classList.add('used');
        speak(card.v);
        const rest = open();
        if (!rest.length) return onDone(gap);
        sfx.pop(); select(rest[0]);
      } else {
        sfx.boing(); c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
      }
    };
    cards.forEach(card => {
      const c = h('button', 'rh-card', card.label ?? String(card.v));
      c.dataset.v = String(card.v);
      // Ziehen mit dem Finger oder der Maus; kurzes Tippen setzt in die markierte Lücke
      c.addEventListener('pointerdown', (e) => {
        if (c.classList.contains('used')) return;
        e.preventDefault(); e.stopPropagation();
        const sx = e.clientX, sy = e.clientY; let ghost = null;
        const move = (ev) => {
          if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { ghost = c.cloneNode(true); ghost.classList.add('rh-ghost'); document.body.appendChild(ghost); c.classList.add('lift'); }
          if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
        };
        const up = (ev) => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          c.classList.remove('lift');
          if (ghost) {
            ghost.remove();
            const under = document.elementFromPoint(ev.clientX, ev.clientY);
            const gap = under && under.closest('.rh-gap');
            if (gap && gaps.includes(gap)) tryCard(c, card, gap);
            else { c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); }
          } else tryCard(c, card, sel);
        };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      c.addEventListener('click', (e) => e.stopPropagation());
      row.appendChild(c);
    });
    tray.appendChild(row);
  };
  const gap = (v, cls = '') => { const g = h('span', 'rh-gap ' + cls, '?'); g.dataset.v = String(v); return g; };
  const num = (v, cls = '') => h('span', 'rh-num ' + cls, String(v));
  // Antwortkarten: richtige Zahlen und ein paar Nachbarn, ohne Doppelte, im Zahlenraum
  const numCards = (answers, extra = 3, lo = 0, hi = MAX) => {
    // jede richtige Zahl bekommt ihre eigene Karte (auch doppelte, z. B. bei Ketten mit + und −)
    const extras = new Set();
    let guard = 0;
    while (extras.size < extra && guard++ < 60) {
      const v = pickOne(answers) + pickOne([-2, -1, 1, 2]);
      if (v >= lo && v <= hi && !answers.includes(v)) extras.add(v);
    }
    return shuffle([...answers, ...extras]).map(v => ({ v }));
  };
  const ask = (key, vars = {}) => { let s = t(key); for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v); sayQueue(s); return s; };
  const fresh = (qKey, vars) => { body.innerHTML = ''; const q = h('div', 'rh-q'); let s = qKey ? t(qKey) : ''; if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v); q.appendChild(wordEl(s, { isKey: false, cls: 'small' })); body.appendChild(q); if (right === 0 && qKey) sayQueue(s); return q; };

  const ROUND = {
    // Nachbarzahlen: Vorgänger | Zahl | Nachfolger im Häuschen
    nb() {
      fresh('rh.q.nb');
      const z = rnd(1, MAX - 1);
      const house = h('div', 'rh-house');
      house.appendChild(h('div', 'rh-roof'));
      const flat = h('div', 'rh-flats');
      const show = rnd(0, 2) === 0 && big ? rnd(0, 2) : 1;   // meistens ist die Mitte gegeben
      const vals = [z - 1, z, z + 1];
      const gaps = [];
      vals.forEach((v, i) => {
        const cell = h('div', 'rh-flat');
        cell.appendChild(h('small', '', ['V', 'Z', 'N'][i]));
        if (i === show) cell.appendChild(num(v)); else { const g = gap(v); gaps.push(g); cell.appendChild(g); }
        flat.appendChild(cell);
      });
      house.appendChild(flat);
      body.appendChild(house);
      filler(gaps, numCards(vals.filter((_, i) => i !== show), 2));
    },
    // Zahlenreihe vorwärts oder rückwärts mit zwei Lücken
    row() {
      const back = Math.random() < 0.4;
      fresh(back ? 'rh.q.rowback' : 'rh.q.row');
      const len = 6;
      const s = rnd(back ? len - 1 : 0, back ? MAX : MAX - len + 1);
      const vals = Array.from({ length: len }, (_, i) => back ? s - i : s + i);
      const holes = shuffle([1, 2, 3, 4, 5]).slice(0, 2).sort();
      const line = h('div', 'rh-line');
      const gaps = [];
      vals.forEach((v, i) => { if (holes.includes(i)) { const g = gap(v); gaps.push(g); line.appendChild(g); } else line.appendChild(num(v)); });
      body.appendChild(line);
      filler(gaps, numCards(holes.map(i => vals[i]), 2));
    },
    // Muster fortsetzen: +1, −1, Zweier, Dreier
    pat() {
      fresh('rh.q.pat');
      const steps = big ? [1, -1, 2, -2, 3] : [1, -1, 2];
      let st, s, vals;
      for (;;) {
        st = pickOne(steps);
        const span = Math.abs(st) * 5;
        if (span > MAX) continue;
        s = st > 0 ? rnd(0, MAX - span) : rnd(span, MAX);
        if (Math.abs(st) === 2 && Math.random() < 0.6) s = st > 0 ? rnd(0, 1) : MAX - rnd(0, 1) - (MAX % 2 ? 0 : 0);
        vals = Array.from({ length: 6 }, (_, i) => s + st * i);
        if (vals.every(v => v >= 0 && v <= MAX)) break;
      }
      const line = h('div', 'rh-line');
      const gaps = [];
      vals.forEach((v, i) => { if (i >= 4) { const g = gap(v); gaps.push(g); line.appendChild(g); } else line.appendChild(num(v)); });
      body.appendChild(line);
      filler(gaps, numCards([vals[4], vals[5]], 3));
    },
    // Zahlenkette: Start, dann Pfeile mit +/−
    chain() {
      fresh('rh.q.chain');
      const ops = big ? [1, 2, 3, -1, -2, -3] : [1, 2, -1];
      let v = rnd(0, MAX), seq = [v], dif = [];
      for (let i = 0; i < 4; i++) {
        const ok = ops.filter(o => v + o >= 0 && v + o <= MAX);
        const o = pickOne(ok); v += o; dif.push(o); seq.push(v);
      }
      const line = h('div', 'rh-line rh-chain');
      const gaps = [];
      seq.forEach((x, i) => {
        if (i) { const a = h('span', 'rh-arrow'); a.innerHTML = `<b>${dif[i - 1] > 0 ? '+' : '−'}${Math.abs(dif[i - 1])}</b>→`; line.appendChild(a); }
        if (i === 0) line.appendChild(num(x, 'start')); else { const g = gap(x); gaps.push(g); line.appendChild(g); }
      });
      body.appendChild(line);
      filler(gaps, numCards(seq.slice(1), 2));
    },
    // Fingerbilder 0–10
    fing() {
      fresh('rh.q.fing');
      const n = rnd(0, 10);
      const hands = h('div', 'rh-hands');
      hands.innerHTML = handSVG(Math.min(n, 5)) + (n > 5 || Math.random() < 0.5 ? handSVG(Math.max(0, n - 5), true) : '');
      body.appendChild(hands);
      const g = gap(n, 'big'); body.appendChild(g);
      filler([g], numCards([n], 3, 0, 10));
    },
    // Zehnerfeld: ablesen oder selbst legen
    ten() {
      const make = right % 2 === 1;
      const n = rnd(make ? 2 : 0, big ? 20 : 10);
      if (make) {
        fresh('rh.q.tenmake', { n });
        const wrap = h('div', 'rh-tens');
        const frames = n > 10 ? [tenFrame(0), tenFrame(0)] : [tenFrame(0)];
        frames.forEach(f => wrap.appendChild(f));
        body.appendChild(wrap);
        const cells = frames.flatMap(f => [...f.children]);
        const cnt = h('div', 'rh-num big', '0'); body.appendChild(cnt);
        let done = false;
        cells.forEach(c => onTap(c, () => {
          if (done) return;
          if (c.firstChild) c.innerHTML = ''; else c.appendChild(h('span', 'rh-dot'));
          const k = cells.filter(x => x.firstChild).length;
          cnt.textContent = String(k); say(String(k));
          if (k === n) { done = true; timer = setTimeout(() => won(cnt), 600); }
        }));
        sayQueue(t('rh.q.tenmake').replace('{n}', n));
        return;
      }
      fresh('rh.q.ten');
      const wrap = h('div', 'rh-tens');
      if (n > 10) { wrap.appendChild(tenFrame(10)); wrap.appendChild(tenFrame(n - 10)); } else wrap.appendChild(tenFrame(n));
      body.appendChild(wrap);
      const g = gap(n, 'big'); body.appendChild(g);
      filler([g], numCards([n], 3));
    },
    // Würfelbilder; Schulkind auch zwei Würfel zusammen
    dice() {
      fresh('rh.q.dice');
      const two = big && Math.random() < 0.5;
      const a = rnd(1, 6), b = two ? rnd(1, 6) : 0;
      const d = h('div', 'rh-dice'); d.innerHTML = diceSVG(a) + (two ? diceSVG(b) : '');
      body.appendChild(d);
      const g = gap(a + b, 'big'); body.appendChild(g);
      filler([g], numCards([a + b], 3, 1, two ? 12 : 6));
    },
    // Mengen zählen
    count() {
      fresh('rh.q.count');
      const n = rnd(1, MAX);
      const icon = pickOne(COUNT_ICONS);
      const field = h('div', 'rh-heap');
      for (let i = 0; i < n; i++) { const e = h('span', '', icon); onTap(e, () => { e.classList.toggle('ticked'); sfx.pop(); }); field.appendChild(e); }
      body.appendChild(field);
      const g = gap(n, 'big'); body.appendChild(g);
      filler([g], numCards([n], 3, 1, MAX));
    },
    // Die Null: Ballons fliegen weg, bis keiner mehr da ist
    zero() {
      const n = rnd(2, 5);
      const ask0 = right % 2 === 1;   // jede zweite Runde: einige fliegen von allein, wie viele sind noch da?
      fresh(ask0 ? 'rh.q.zeroleft' : 'rh.q.zero');
      const sky = h('div', 'rh-sky');
      const balloons = [];
      for (let i = 0; i < n; i++) { const b = h('span', 'rh-balloon', '🎈'); b.style.filter = `hue-rotate(${i * 70}deg)`; sky.appendChild(b); balloons.push(b); }
      body.appendChild(sky);
      const left = () => balloons.filter(b => !b.classList.contains('away')).length;
      const cnt = h('div', 'rh-num big', String(n)); body.appendChild(cnt);
      if (ask0) {
        const fly = Math.random() < 0.6 ? n : rnd(1, n - 1);
        balloons.slice(0, fly).forEach((b, i) => setTimeout(() => b.classList.add('away'), 700 + i * 450));
        cnt.textContent = '?';
        setTimeout(() => {
          const g = gap(n - fly, 'big'); cnt.replaceWith(g);
          filler([g], numCards([n - fly], 2, 0, 5), { speak: (v) => say(v === 0 ? t('rh.zero') : String(v)) });
        }, 900 + fly * 450);
        return;
      }
      let done = false;
      balloons.forEach(b => onTap(b, () => {
        if (done || b.classList.contains('away')) return;
        b.classList.add('away'); sfx.pop();
        const k = left(); cnt.textContent = String(k);
        if (k === 0) { done = true; say(t('rh.zero')); timer = setTimeout(() => won(cnt), 900); }
        else say(String(k));
      }));
    },
    // Ordnungszahlen: das wievielte Kind / Bildergeschichte ordnen
    ord() {
      if (right % 2 === 0) {
        const kids = 5;
        const items = shuffle(ORD_ITEMS).slice(0, kids);
        const k = rnd(0, kids - 1);
        fresh('rh.q.ord');
        const qpic = h('div', 'rh-qpic', items[k]); body.appendChild(qpic);
        const line = h('div', 'rh-kids');
        line.appendChild(h('span', 'rh-flag', '🚩'));
        for (let i = 0; i < kids; i++) {
          const kid = h('div', 'rh-kid');
          kid.appendChild(h('span', 'rh-hat', items[i]));
          kid.appendChild(h('span', 'rh-kidface', KIDS[i % KIDS.length]));
          line.appendChild(kid);
        }
        body.appendChild(line);
        const g = gap(k + 1, 'big'); body.appendChild(g);
        filler([g], Array.from({ length: kids }, (_, i) => ({ v: i + 1, label: (i + 1) + '.' })), { speak: (v) => say(t('rh.o' + v)) });
        return;
      }
      fresh('rh.q.story');
      const st = pickOne(STORIES);
      const slots = h('div', 'rh-story');
      const gaps = st.map((_, i) => { const cell = h('div', 'rh-scell'); cell.appendChild(h('small', '', (i + 1) + '.')); const g = gap(i, 'pic'); g.textContent = ''; cell.appendChild(g); slots.appendChild(cell); return g; });
      body.appendChild(slots);
      filler(gaps, shuffle(st.map((e, i) => ({ v: i, label: e }))), { speak: (v) => say(t('rh.o' + (v + 1))) });
    },
  };

  overview();
}
