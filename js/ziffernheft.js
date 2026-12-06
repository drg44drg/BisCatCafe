// Ziffern schreiben wie im Schulheft, in drei Schritten:
// 1) eine riesige Ziffer mit allen Startpunkten und nummerierten Pfeilen (Strichfolge sichtbar),
// 2) dieselbe Ziffer in drei Größen, 3) eine Kästchenreihe, in der die Ziffer immer kleiner wird.
// Strichfolge nach den bayerischen Richtformen (siehe schrift.js), Formen selbst nachgezeichnet.
import { sfx, sayQueue, chat } from './audio.js';
import { t, wordEl } from './i18n.js';
import { DIGIT_SHAPES } from './schrift.js';
import { resample } from './nachfahren.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const COLS = ['#ff5d8f', '#3c8ce8', '#45b860', '#ff8f3c'];

// Umkehrpunkte eines Strichs (dort darf das Nachfahren nicht vorbeispringen)
function turnsOf(pts) {
  const set = new Set(); let run = null;
  for (let k = 2; k < pts.length - 2; k++) {
    const a = pts[k - 2], b = pts[k], c = pts[k + 2];
    const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
    if (cos < -0.5) { if (!run || cos < run.cos) run = { k, cos }; } else if (run) { set.add(run.k); run = null; }
  }
  if (run) set.add(run.k);
  return set;
}

// Ein Feld zum Nachfahren. guide: alle Startpunkte mit Nummer und Pfeil zeigen.
function tracer(cv, shape, { guide = false, lines = true, active = true, onDone }) {
  const strokes = shape.strokes.map(st => resample(st, 1, 0.01));
  const turns = strokes.map(turnsOf);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, stroke = 0, pos = 0, drawing = false, finished = false, last = null, anim = 0, raf = 0, on = active;
  const done = strokes.map(() => -1);
  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
  };
  const P = ([x, y]) => [x * W, y * H];
  const path = (pts, upto) => { g.beginPath(); pts.slice(0, upto).forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); };
  const arrowAt = (pts, k, lw, col, label, shift = 0) => {
    const [sx, sy] = P(pts[k]);
    if (pts.length > 1) {
      const [ax, ay] = P(pts[Math.min(pts.length - 1, k + 8)]);
      const a = Math.atan2(ay - sy, ax - sx);
      g.save(); g.translate(sx + Math.cos(a) * lw * 1.25, sy + Math.sin(a) * lw * 1.25); g.rotate(a);
      g.fillStyle = col; g.beginPath(); g.moveTo(lw * 0.6, 0); g.lineTo(-lw * 0.3, -lw * 0.45); g.lineTo(-lw * 0.3, lw * 0.45); g.closePath(); g.fill(); g.restore();
    }
    // beginnt ein späterer Strich am selben Punkt (wie der Deckel der 5), Nummer etwas daneben
    const bx = sx - shift * lw * 1.1, by = sy - shift * lw * 1.1;
    g.fillStyle = col; g.beginPath(); g.arc(bx, by, lw * 0.55, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(lw * 0.68)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, bx, by + 1);
  };
  const draw = () => {
    anim += 0.05;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const lw = Math.max(10, Math.min(W, H) * 0.075);
    if (lines) { g.strokeStyle = '#efe3cf'; g.lineWidth = 1.5; for (const yy of [0.15, 0.78]) { g.beginPath(); g.moveTo(0, yy * H); g.lineTo(W, yy * H); g.stroke(); } }
    strokes.forEach(pts => { path(pts, pts.length); g.strokeStyle = '#e6e0f2'; g.lineWidth = lw; g.stroke(); });
    if (W > 120) strokes.forEach(pts => { path(pts, pts.length); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.setLineDash([6, 8]); g.stroke(); g.setLineDash([]); });
    strokes.forEach((pts, i) => { if (done[i] > 0) { path(pts, done[i] + 1); g.strokeStyle = COLS[i % 4]; g.lineWidth = lw * 0.7; g.stroke(); } });
    if (guide && !finished) strokes.forEach((pts, i) => { if (i > stroke) arrowAt(pts, 0, lw * 0.8, '#b9b0cc', String(i + 1), strokes.slice(0, i).some(q => Math.hypot(q[0][0] - pts[0][0], q[0][1] - pts[0][1]) < 0.06) ? 1 : 0); });
    if (on && !finished) {
      const pts = strokes[stroke];
      const pulse = 1 + Math.sin(anim * 3) * 0.08;
      arrowAt(pts, pos, lw * pulse, '#45b860', String(stroke + 1));
    }
    raf = requestAnimationFrame(draw);
  };
  const local = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / W, (e.clientY - r.top) / H]; };
  const tol = () => Math.max(0.1, 26 / Math.min(W, H));
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol();
  const advance = (pt) => {
    const pts = strokes[stroke];
    let best = -1;
    for (let k = pos + 1; k < Math.min(pts.length, pos + 16); k++) { if (near(pt, pts[k])) best = k; if (turns[stroke].has(k)) break; }
    if (best > pos) { pos = best; done[stroke] = pos; if (pos % 12 === 0) sfx.tap(); }
    if (pos >= pts.length - 2) complete(pt);
  };
  const complete = (pt) => {
    done[stroke] = strokes[stroke].length - 1;
    if (stroke < strokes.length - 1) {
      stroke++; pos = 0; done[stroke] = 0; sfx.pop();
      if (!near(pt, strokes[stroke][0])) { drawing = false; chat(t('tr.next')); }
    } else { drawing = false; finished = true; sfx.chime(); onDone && onDone(cv); }
  };
  cv.addEventListener('pointerdown', (e) => {
    if (finished || !on) return;
    e.preventDefault(); cv.setPointerCapture?.(e.pointerId);
    const pt = local(e);
    if (strokes[stroke].slice(0, pos + 1).some(q => near(pt, q))) { drawing = true; last = pt; if (done[stroke] < 0) done[stroke] = 0; advance(pt); }
    else { sfx.boing(); chat(t('tr.start')); }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents?.() || [];
    for (const ev of (evs.length ? evs : [e])) {
      const pt = local(ev);
      if (last) { const n = Math.ceil(Math.hypot(pt[0] - last[0], pt[1] - last[1]) / 0.02); for (let i = 1; i < n && drawing; i++) advance([last[0] + (pt[0] - last[0]) * i / n, last[1] + (pt[1] - last[1]) * i / n]); }
      if (drawing) advance(pt);
      last = pt;
    }
  });
  const up = () => { drawing = false; last = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const ro = window.ResizeObserver ? new ResizeObserver(size) : null; ro?.observe(cv);
  requestAnimationFrame(() => { size(); draw(); });
  return {
    activate() { on = true; cv.classList.add('on'); },
    stop() { cancelAnimationFrame(raf); ro?.disconnect(); },
    get finished() { return finished; },
  };
}

// Ziffernheft in einem vorhandenen Bereich. onStar(digit) nach allen drei Schritten.
export function openZiffernheft(body, app, { onStar, onBack } = {}) {
  let live = [];
  const stopAll = () => { live.forEach(x => x.stop()); live = []; };
  const steps = (h1) => h('div', 'zh-steps', [1, 2, 3].map(i => `<span class="${i < h1 ? 'ok' : i === h1 ? 'on' : ''}">${i < h1 ? '✓' : i}</span>`).join(''));

  const choose = () => {
    stopAll(); body.innerHTML = '';
    const q = h('div', 'rh-q'); q.appendChild(wordEl('zh.pick', { cls: 'small' })); body.appendChild(q);
    const row = h('div', 'zh-pick');
    const doneSet = app.profile.digitsDone || {};
    DIGIT_SHAPES.forEach(sh => {
      const b = h('button', 'zh-digit' + (doneSet[sh.text] ? ' full' : ''), sh.text);
      onTap(b, () => { sfx.pop(); stage1(sh); });
      row.appendChild(b);
    });
    body.appendChild(row);
  };

  // 1) riesig, alle Striche nummeriert
  const stage1 = (sh) => {
    stopAll(); body.innerHTML = '';
    body.appendChild(steps(1));
    const cv = h('canvas', 'zh-huge');
    body.appendChild(cv);
    live.push(tracer(cv, sh, { guide: true, onDone: (el) => { app.ui.confetti(el, ['⭐', '✨', '✏️']); setTimeout(() => stage2(sh), 1200); } }));
    sayQueue(t('zh.huge'));
  };

  // 2) drei Größen nebeneinander, eine nach der anderen
  const stage2 = (sh) => {
    stopAll(); body.innerHTML = '';
    body.appendChild(steps(2));
    const row = h('div', 'zh-sizes');
    const sizes = ['l', 'm', 's'];
    const cvs = sizes.map(s => { const c = h('canvas', 'zh-size ' + s); row.appendChild(c); return c; });
    body.appendChild(row);
    let k = 0;
    const tr = cvs.map((c, i) => tracer(c, sh, { active: i === 0, onDone: () => {
      k++;
      if (k < tr.length) tr[k].activate(); else { app.ui.confetti(row, ['⭐', '✨', '✏️']); setTimeout(() => stage3(sh), 1200); }
    } }));
    cvs[0].classList.add('on');
    live.push(...tr);
    sayQueue(t('zh.sizes'));
  };

  // 3) Kästchenreihe, immer kleiner
  const stage3 = (sh) => {
    stopAll(); body.innerHTML = '';
    body.appendChild(steps(3));
    const row = h('div', 'zh-boxes');
    const cvs = [0, 1, 2, 3, 4, 5].map(i => { const c = h('canvas', 'zh-box b' + i); row.appendChild(c); return c; });
    body.appendChild(row);
    let k = 0;
    const tr = cvs.map((c, i) => tracer(c, sh, { lines: false, active: i === 0, onDone: () => {
      k++;
      if (k < tr.length) tr[k].activate();
      else {
        app.ui.confetti(row, ['⭐', '🌟', '✏️']);
        const p = app.profile; p.digitsDone = p.digitsDone || {};
        const first = !p.digitsDone[sh.text];
        p.digitsDone[sh.text] = true; app.saveProfile();
        onStar && onStar(sh.text, first);
        setTimeout(choose, 1800);
      }
    } }));
    cvs[0].classList.add('on');
    live.push(...tr);
    sayQueue(t('zh.boxes'));
  };

  choose();
  return stopAll;
}
