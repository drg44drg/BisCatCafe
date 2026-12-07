// Nachfahren mit dem Finger: Startpunkt (grüner Punkt), Pfeil zeigt die Richtung,
// die graue Schablone wird beim Nachfahren bunt. Nichts kann falsch sein: wer
// danebenmalt, bleibt einfach stehen und probiert weiter.
// Formen bestehen aus Strichen; jeder Strich ist eine Punktliste (x, y von 0 bis 1).
// Schwungübungen sind selbst erzeugt. Buchstaben und Ziffern kommen erst dazu, wenn
// die offizielle bayerische Vorlage (Richtformen der Druckschrift) vorliegt.
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl } from './i18n.js';
import { planDone } from './tagesplan.js';
import { DIGIT_SHAPES, LETTER_SHAPES } from './schrift.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Hilfen zum Erzeugen von Linien
const line = (pts, n = 6) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = pts[i], b = pts[i + 1], f = k / n;
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  out.push(pts[pts.length - 1]);
  return out;
};
const curve = (fn, n = 120) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

// Schwungübungen (je ein Strich, von links nach rechts), Breite 2 : Höhe 1
export const SWINGS = [
  { id: 'wave', icon: '🌊', key: 'tr.wave', strokes: [curve(k => [0.06 + k * 0.88, 0.5 - Math.sin(k * Math.PI * 6) * 0.22])] },
  { id: 'zigzag', icon: '⚡', key: 'tr.zigzag', strokes: [line(Array.from({ length: 9 }, (_, i) => [0.06 + i * 0.11, i % 2 ? 0.25 : 0.75]), 10)] },
  { id: 'garland', icon: '🌼', key: 'tr.garland', strokes: [curve(k => { const u = k * 4, f = u - Math.floor(u); return [0.06 + k * 0.88, 0.3 + Math.sin(f * Math.PI) * 0.42]; }, 160)] },
  { id: 'arcade', icon: '🌈', key: 'tr.arcade', strokes: [curve(k => { const u = k * 4, f = u - Math.floor(u); return [0.06 + k * 0.88, 0.72 - Math.sin(f * Math.PI) * 0.42]; }, 160)] },
  { id: 'stairs', icon: '🪜', key: 'tr.stairs', strokes: [line([[0.06, 0.8], [0.06, 0.62], [0.28, 0.62], [0.28, 0.44], [0.5, 0.44], [0.5, 0.26], [0.72, 0.26], [0.72, 0.1], [0.94, 0.1]], 8)] },
  { id: 'loops', icon: '🎀', key: 'tr.loops', strokes: [curve(k => { const a = k * Math.PI * 2 * 4; return [0.1 + k * 0.8 - Math.sin(a) * 0.07, 0.75 - (1 - Math.cos(a)) * 0.25]; }, 240)] },
  { id: 'snail', icon: '🐌', key: 'tr.snail', strokes: [curve(k => { const a = k * Math.PI * 5.5, r = 0.4 * (1 - k * 0.9); return [0.5 + Math.cos(a) * r * 0.55, 0.5 + Math.sin(a) * r]; }, 200)] },
];

// Ziffern und Buchstaben: Strichfolge nach den bayerischen Richtformen (siehe schrift.js)
export const DIGITS = DIGIT_SHAPES;
export const LETTERS = LETTER_SHAPES;

// Striche in gleich lange Schritte zerlegen (für gleichmäßiges Nachfahren)
export function resample(pts, aspect, step = 0.012) {
  if (pts.length < 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = out[out.length - 1], b = pts[i];
    let d = Math.hypot((b[0] - a[0]) * aspect, b[1] - a[1]);
    let cur = a;
    while (d > step) {
      const f = step / d;
      cur = [cur[0] + (b[0] - cur[0]) * f, cur[1] + (b[1] - cur[1]) * f];
      out.push(cur);
      d = Math.hypot((b[0] - cur[0]) * aspect, b[1] - cur[1]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function openTracing(app, onStar) {
  const ui = app.ui;
  const box = h('div', 'panel trace-panel');
  const tabs = h('div', 'mu-tabs');
  const body = h('div', 'tr-body');
  const sets = [['swing', '〰️', SWINGS], ['digits', '🔢', DIGITS], ['letters', '🔤', LETTERS]];
  let stop = () => {};
  const show = (id) => {
    stop(); body.innerHTML = '';
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    const list = sets.find(s => s[0] === id)[2];
    if (!list.length) {
      const soon = h('div', 'tr-soon', '<span class="tr-soon-ico">✏️</span>');
      soon.appendChild(wordEl('tr.soon', { cls: 'small' }));
      body.appendChild(soon); sayQueue(t('tr.soon'));
      return;
    }
    stop = board(body, app, list, id === 'swing' ? 2 : 1, (shape) => { planDone(app, 'trace'); onStar && onStar(shape.id); });
  };
  for (const [id, icon] of sets) {
    const b = h('button', 'seg-btn mu-tab', `<span class="seg-icon">${icon}</span>`);
    b.dataset.id = id;
    b.appendChild(wordEl('tr.' + id, { cls: 'small' }));
    onTap(b, () => { sfx.tap(); chat(t('tr.' + id)); show(id); });
    tabs.appendChild(b);
  }
  const close = ui.closeBtn();
  close.addEventListener('click', () => stop(), true);
  box.append(tabs, body, close);
  ui.openModal(box, 'center');
  show('swing');
}

// Ein Zeichenbrett: eine Form nach der anderen, mit Startpunkt, Pfeil und Fortschritt
function board(body, app, list, aspect, onDone) {
  let idx = 0;
  const nav = h('div', 'tr-nav');
  const prev = h('button', 'round-btn', '◀'), next = h('button', 'round-btn', '▶');
  const name = h('div', 'tr-name');
  nav.append(prev, name, next);
  const chips = list[0].text ? h('div', 'tr-chips') : null;
  if (chips) list.forEach((sh, i) => {
    const c = h('button', 'tr-chip' + (sh.big ? ' big' : ''), sh.text);
    if (sh.house && (i === 0 || list[i - 1].house !== sh.house)) c.classList.add('house');
    onTap(c, () => { sfx.tap(); idx = i; load(); });
    chips.appendChild(c);
  });
  const wrap = h('div', 'tr-wrap');
  const cv = document.createElement('canvas'); cv.className = 'tr-canvas';
  wrap.appendChild(cv);
  body.append(nav); if (chips) body.append(chips); body.append(wrap);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, turns = [], shape, done, stroke, pos, drawing = false, anim = 0, raf = 0, finished = false, autoT = 0;

  const size = () => {
    // clientWidth/-Height statt getBoundingClientRect: die Aufklapp-Animation verkleinert sonst die Messung
    const maxW = wrap.clientWidth || 600, maxH = Math.max(160, (wrap.clientHeight || 300));
    W = Math.min(maxW, maxH * aspect); H = W / aspect;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  };
  const P = ([x, y]) => [x * W, y * H];
  const load = () => {
    clearTimeout(autoT); autoT = 0;   // eigene Auswahl geht vor dem automatischen Weiterblättern
    const src = list[idx];
    if (!src._rs) src._rs = src.strokes.map(st => resample(st, aspect));
    shape = { ...src, strokes: src._rs };
    // Umkehrpunkte: dort läuft der Strich fast genau zurück
    turns = shape.strokes.map(pts => {
      // je Umkehr nur ein Punkt (der spitzeste)
      const set = new Set();
      let run = null;
      for (let k = 2; k < pts.length - 2; k++) {
        const a = pts[k - 2], b = pts[k], c = pts[k + 2];
        const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
        const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
        if (cos < -0.5) { if (!run || cos < run.cos) run = { k, cos }; }
        else if (run) { set.add(run.k); run = null; }
      }
      if (run) set.add(run.k);
      return set;
    });
    stroke = 0; pos = 0; finished = false; done = shape.strokes.map(() => -1);
    name.innerHTML = shape.text ? `<span class="tr-glyph">${shape.text}</span>` : `<span class="tr-ico">${shape.icon || ''}</span>`;
    if (shape.key) name.appendChild(wordEl(shape.key, { cls: 'small' }));
    chips?.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === idx));
    const intro = shape.key ? t(shape.key) : shape.text ? (/\d/.test(shape.text) ? shape.text : t(shape.big ? 'tr.bigL' : 'tr.smallL') + ' ' + shape.text) : '';
    if (intro) sayQueue(intro); else chatQ(t('tr.start'));
  };
  const path = (pts, upto) => {
    g.beginPath();
    pts.slice(0, upto).forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  };
  const draw = () => {
    anim += 0.05;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const lw = Math.max(16, Math.min(W, H) * (shape.text ? 0.07 : 0.09));
    const blob = (pt, rad, col) => { const [x, y] = P(pt); g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };
    if (shape.text) { g.strokeStyle = '#f0e6d6'; g.lineWidth = 2; for (const yy of [0.15, 0.42, 0.78]) { g.beginPath(); g.moveTo(0, yy * H); g.lineTo(W, yy * H); g.stroke(); } }
    shape.strokes.forEach((pts) => { if (pts.length === 1) return blob(pts[0], lw * 0.5, '#e6e0f2'); path(pts, pts.length); g.strokeStyle = '#e6e0f2'; g.lineWidth = lw; g.stroke(); });
    shape.strokes.forEach((pts) => { if (pts.length === 1) return; path(pts, pts.length); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([6, 8]); g.stroke(); g.setLineDash([]); });
    const cols = ['#ff5d8f', '#3c8ce8', '#45b860', '#ff8f3c'];
    shape.strokes.forEach((pts, i) => {
      if (done[i] < 0) return;
      if (pts.length === 1) return blob(pts[0], lw * 0.4, cols[i % cols.length]);
      if (done[i] > 0) { path(pts, done[i] + 1); g.strokeStyle = cols[i % cols.length]; g.lineWidth = lw * 0.7; g.stroke(); }
    });
    if (!finished) {
      const pts = shape.strokes[stroke];
      const [sx, sy] = P(pts[pos]);
      // Pfeil ein Stück voraus (beim Punkt gibt es keinen)
      if (pts.length > 1) {
        const [ax, ay] = P(pts[Math.min(pts.length - 1, pos + 6)]);
        const a = Math.atan2(ay - sy, ax - sx);
        g.save(); g.translate(sx + Math.cos(a) * lw * 1.2, sy + Math.sin(a) * lw * 1.2); g.rotate(a);
        g.fillStyle = '#ff8f3c'; g.beginPath(); g.moveTo(lw * 0.55, 0); g.lineTo(-lw * 0.3, -lw * 0.4); g.lineTo(-lw * 0.3, lw * 0.4); g.closePath(); g.fill(); g.restore();
      }
      // Startpunkt pulsiert, mit Nummer des Strichs
      const r = lw * (0.55 + Math.sin(anim * 3) * 0.08);
      g.fillStyle = '#45b860'; g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = `bold ${Math.round(lw * 0.6)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(stroke + 1), sx, sy + 1);
    }
    raf = requestAnimationFrame(draw);
  };
  const local = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / W, (e.clientY - r.top) / H]; };
  const tol = () => Math.max(0.09, 34 / Math.min(W, H)) ;
  const near = (a, b) => Math.hypot((a[0] - b[0]) * aspect, a[1] - b[1]) < tol() * (aspect > 1 ? 1.3 : 1);
  const advance = (pt) => {
    const pts = shape.strokes[stroke];
    if (pts.length === 1) return completeStroke(pt);
    // nur ein kurzes Stück voraus suchen (so geht nichts verloren, wenn ein Strich zurückläuft wie beim M)
    let best = -1;
    for (let k = pos + 1; k < Math.min(pts.length, pos + 18); k++) {
      if (near(pt, pts[k])) best = k;
      if (turns[stroke].has(k)) break;   // nicht über eine Umkehr (z. B. unten beim M) hinwegspringen
    }
    if (best > pos) { pos = best; done[stroke] = pos; if (pos % 10 === 0) sfx.tap(); }
    if (pos >= pts.length - 2) completeStroke(pt);
  };
  const completeStroke = (pt) => {
    const pts = shape.strokes[stroke];
    done[stroke] = pts.length - 1;
    if (stroke < shape.strokes.length - 1) {
      stroke++; pos = 0; done[stroke] = 0; sfx.pop();
      // geht der nächste Strich genau hier weiter (wie beim e), einfach weitermalen
      const nx = shape.strokes[stroke];
      if (!(nx.length > 1 && near(pt, nx[0]))) { drawing = false; chat(t('tr.next')); }
    } else { drawing = false; finish(); }
  };
  const finish = () => {
    finished = true; sfx.chime();
    app.ui.confetti(cv, ['⭐', '✨', '✏️']);
    chatQ(t('pg.great'));
    onDone(shape);
    autoT = setTimeout(() => { autoT = 0; if (idx < list.length - 1) { idx++; load(); } }, 2200);
  };
  cv.addEventListener('pointerdown', (e) => {
    if (finished) return;
    e.preventDefault(); cv.setPointerCapture?.(e.pointerId);
    const pt = local(e);
    const st = shape.strokes[stroke];
    if (st.slice(0, pos + 1).some(q => near(pt, q))) { drawing = true; last = pt; if (done[stroke] < 0) done[stroke] = 0; advance(pt); }
    else { sfx.boing(); chat(t('tr.start')); }
  });
  // Schnelle Finger: Zwischenpunkte zwischen zwei Meldungen mitnehmen (Geräte fassen Bewegungen zusammen)
  let last = null;
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) { last = null; return; }
    e.preventDefault();
    const evs = e.getCoalescedEvents?.() || [];
    for (const ev of (evs.length ? evs : [e])) {
      const pt = local(ev);
      if (last) {
        const n = Math.ceil(Math.hypot((pt[0] - last[0]) * aspect, pt[1] - last[1]) / 0.02);
        for (let i = 1; i < n && drawing; i++) advance([last[0] + (pt[0] - last[0]) * i / n, last[1] + (pt[1] - last[1]) * i / n]);
      }
      if (drawing) advance(pt);
      last = pt;
    }
  });
  const up = () => { drawing = false; last = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  onTap(prev, () => { sfx.tap(); idx = (idx - 1 + list.length) % list.length; load(); });
  onTap(next, () => { sfx.tap(); idx = (idx + 1) % list.length; load(); });
  const onResize = () => size();
  window.addEventListener('resize', onResize);
  // Größe neu messen, sobald das Fenster fertig aufgebaut ist (Handy quer war sonst winzig)
  const ro = window.ResizeObserver ? new ResizeObserver(() => { if (shape) size(); }) : null;
  ro?.observe(wrap);
  requestAnimationFrame(() => { size(); load(); draw(); });
  return () => { clearTimeout(autoT); cancelAnimationFrame(raf); ro?.disconnect(); window.removeEventListener('resize', onResize); };
}
