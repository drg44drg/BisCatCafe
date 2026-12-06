// Das Atelier in der Schule: Ausmalbilder (selbst gezeichnet) mit dem Finger ausmalen.
// Werkzeuge: Pinsel, Füllen, Radierer. Fertige Bilder kommen ins Bilderalbum
// (pro Spielstand im Gerät gespeichert) und lassen sich in die Fotos sichern.
import { planDone } from './tagesplan.js';
import { sfx, say, chat } from './audio.js';
import { t, wordEl } from './i18n.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

const W = 800, H = 600;
const COLORS = ['#e8463c', '#ff8f3c', '#ffd23f', '#45b860', '#2f8a45', '#3c8ce8', '#9a7ec8', '#ff8fb8', '#8a5a3a', '#9aa2b0', '#222222', '#ffffff'];
const MAX = 20;

// ---------- die 10 Ausmalbilder als Linienzeichnungen ----------
const P = {
  circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); },
  ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.stroke(); },
  poly(c, pts, close = true) { c.beginPath(); c.moveTo(...pts[0]); pts.slice(1).forEach(p => c.lineTo(...p)); if (close) c.closePath(); c.stroke(); },
  curve(c, pts) { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) c.quadraticCurveTo(...pts[i], ...pts[i + 1]); c.stroke(); },
};
const PAGES = [
  { id: 'cat', icon: '🐱', draw(c) {
    P.ell(c, 400, 420, 150, 120); P.circle(c, 400, 230, 110);
    P.poly(c, [[310, 170], [320, 70], [380, 130]]); P.poly(c, [[490, 170], [480, 70], [420, 130]]);
    P.circle(c, 360, 220, 16); P.circle(c, 440, 220, 16); P.poly(c, [[390, 260], [410, 260], [400, 272]]);
    P.curve(c, [[380, 290], [400, 305], [420, 290]]);
    for (const s of [-1, 1]) for (const dy of [-8, 8]) P.poly(c, [[400 + s * 40, 268 + dy], [400 + s * 120, 255 + dy * 2]], false);
    P.curve(c, [[540, 470], [680, 460], [640, 330]]); P.ell(c, 340, 530, 40, 22); P.ell(c, 460, 530, 40, 22);
  } },
  { id: 'dog', icon: '🐶', draw(c) {
    P.ell(c, 420, 420, 170, 110); P.circle(c, 260, 260, 100); P.ell(c, 180, 250, 40, 80, 0.3); P.ell(c, 340, 250, 40, 80, -0.3);
    P.circle(c, 230, 240, 14); P.circle(c, 290, 240, 14); P.ell(c, 260, 300, 26, 18);
    for (const x of [300, 380, 470, 550]) P.poly(c, [[x, 500], [x, 570], [x + 40, 570], [x + 40, 500]], false);
    P.curve(c, [[590, 380], [680, 330], [660, 260]]);
  } },
  { id: 'fish', icon: '🐟', draw(c) {
    P.ell(c, 380, 300, 220, 130); P.poly(c, [[590, 300], [720, 190], [720, 410]]); P.circle(c, 260, 270, 22);
    P.curve(c, [[300, 340], [330, 360], [360, 340]]);
    for (const x of [400, 470]) P.curve(c, [[x, 190], [x + 40, 300], [x, 410]]);
    P.poly(c, [[360, 172], [420, 110], [470, 180]], false);
    for (const [x, y, r] of [[150, 140, 18], [120, 90, 12], [170, 60, 9]]) P.circle(c, x, y, r);
  } },
  { id: 'house', icon: '🏠', draw(c) {
    P.poly(c, [[200, 280], [600, 280], [600, 540], [200, 540]]); P.poly(c, [[170, 290], [400, 100], [630, 290]]);
    P.poly(c, [[360, 400], [440, 400], [440, 540], [360, 540]]); P.poly(c, [[240, 330], [320, 330], [320, 400], [240, 400]]);
    P.poly(c, [[480, 330], [560, 330], [560, 400], [480, 400]]); P.poly(c, [[500, 200], [500, 130], [550, 130], [550, 240]], false);
    P.circle(c, 700, 100, 50);
  } },
  { id: 'flower', icon: '🌸', draw(c) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P.ell(c, 400 + Math.cos(a) * 90, 230 + Math.sin(a) * 90, 70, 45, a); }
    P.circle(c, 400, 230, 55); P.poly(c, [[400, 330], [400, 560]], false);
    P.ell(c, 330, 460, 70, 30, -0.5); P.ell(c, 470, 420, 70, 30, 0.5); P.poly(c, [[150, 560], [650, 560]], false);
  } },
  { id: 'sun', icon: '☀️', draw(c) {
    P.circle(c, 400, 300, 130);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.poly(c, [[400 + Math.cos(a - 0.12) * 150, 300 + Math.sin(a - 0.12) * 150], [400 + Math.cos(a) * 250, 300 + Math.sin(a) * 250], [400 + Math.cos(a + 0.12) * 150, 300 + Math.sin(a + 0.12) * 150]]); }
    P.circle(c, 355, 270, 16); P.circle(c, 445, 270, 16); P.curve(c, [[340, 340], [400, 390], [460, 340]]);
  } },
  { id: 'butterfly', icon: '🦋', draw(c) {
    P.ell(c, 400, 310, 25, 150); P.circle(c, 400, 140, 30);
    P.curve(c, [[390, 115], [360, 50], [330, 60]]); P.curve(c, [[410, 115], [440, 50], [470, 60]]);
    P.ell(c, 260, 220, 130, 100, -0.3); P.ell(c, 540, 220, 130, 100, 0.3); P.ell(c, 290, 410, 100, 80, 0.3); P.ell(c, 510, 410, 100, 80, -0.3);
    P.circle(c, 250, 220, 40); P.circle(c, 550, 220, 40); P.circle(c, 290, 410, 28); P.circle(c, 510, 410, 28);
  } },
  { id: 'car', icon: '🚗', draw(c) {
    P.poly(c, [[110, 420], [110, 330], [240, 320], [310, 220], [520, 220], [600, 320], [700, 330], [700, 420]]);
    P.poly(c, [[330, 240], [410, 240], [410, 315], [280, 315]]); P.poly(c, [[430, 240], [510, 240], [570, 315], [430, 315]]);
    P.circle(c, 240, 430, 60); P.circle(c, 240, 430, 25); P.circle(c, 570, 430, 60); P.circle(c, 570, 430, 25);
    P.poly(c, [[60, 500], [740, 500]], false);
  } },
  { id: 'owl', icon: '🦉', draw(c) {
    P.ell(c, 400, 330, 170, 210); P.circle(c, 330, 250, 60); P.circle(c, 470, 250, 60); P.circle(c, 330, 250, 22); P.circle(c, 470, 250, 22);
    P.poly(c, [[380, 300], [420, 300], [400, 340]]); P.poly(c, [[260, 140], [290, 70], [330, 130]]); P.poly(c, [[540, 140], [510, 70], [470, 130]]);
    P.ell(c, 400, 450, 90, 70); for (const x of [360, 400, 440]) P.curve(c, [[x - 15, 430], [x, 445], [x + 15, 430]]);
    P.poly(c, [[150, 545], [650, 545]], false);
  } },
  { id: 'rainbow', icon: '🌈', draw(c) {
    for (const r of [300, 250, 200, 150]) { c.beginPath(); c.arc(400, 480, r, Math.PI, 0); c.stroke(); }
    P.poly(c, [[100, 480], [250, 480]], false); P.poly(c, [[550, 480], [700, 480]], false);
    for (const [x, y] of [[130, 470], [670, 470]]) { P.circle(c, x - 40, y, 40); P.circle(c, x + 10, y - 20, 50); P.circle(c, x + 60, y, 40); }
  } },
];

function lineLayer(page) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#222';
  page.draw(c);
  return cv;
}

// Füllen: Bereich bis zu den schwarzen Linien einfärben (Scanline-Flutfüllung)
function floodFill(paintCtx, lineCv, x, y, color) {
  x = Math.floor(x); y = Math.floor(y);
  const line = lineCv.getContext('2d').getImageData(0, 0, W, H).data;
  const img = paintCtx.getImageData(0, 0, W, H), d = img.data;
  const wall = (i) => line[i * 4 + 3] > 90;
  const start = y * W + x;
  if (wall(start)) return;
  const col = parseInt(color.slice(1), 16), R = col >> 16, G = (col >> 8) & 255, B = col & 255;
  const sr = d[start * 4], sg = d[start * 4 + 1], sb = d[start * 4 + 2], sa = d[start * 4 + 3];
  if (sr === R && sg === G && sb === B && sa === 255) return;
  const same = (i) => !wall(i) && Math.abs(d[i * 4] - sr) < 24 && Math.abs(d[i * 4 + 1] - sg) < 24 && Math.abs(d[i * 4 + 2] - sb) < 24 && Math.abs(d[i * 4 + 3] - sa) < 24;
  const seen = new Uint8Array(W * H);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    let l = i; const row = Math.floor(i / W) * W;
    while (l > row && !seen[l - 1] && same(l - 1)) l--;
    let r = i;
    while (r < row + W - 1 && !seen[r + 1] && same(r + 1)) r++;
    for (let k = l; k <= r; k++) {
      seen[k] = 1; d[k * 4] = R; d[k * 4 + 1] = G; d[k * 4 + 2] = B; d[k * 4 + 3] = 255;
      if (k - W >= 0 && !seen[k - W] && same(k - W)) stack.push(k - W);
      if (k + W < W * H && !seen[k + W] && same(k + W)) stack.push(k + W);
    }
  }
  paintCtx.putImageData(img, 0, 0);
}

// ---------- Bilderalbum (pro Spielstand, eigener Speicherplatz) ----------
const key = (app) => 'biscatcafe.paint.' + app.profile.id;
export function loadPaintings(app) { try { return JSON.parse(localStorage.getItem(key(app))) || []; } catch { return []; } }
function storePaintings(app, list) {
  try { localStorage.setItem(key(app), JSON.stringify(list)); return true; } catch { return false; }
}

// Ein fertiges Bild von woanders (z. B. Nägel aus Mama Stephanies Friseur) ins Bilderalbum legen
export function addPainting(app, img, page) {
  const list = loadPaintings(app);
  if (list.length >= MAX) return false;
  list.unshift({ page, img, at: Date.now() });
  return storePaintings(app, list);
}

async function saveToPhotos(dataUrl, name) {
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], name + '.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  // ohne Teilen-Funktion (z. B. am Mac): als Datei herunterladen
  const a = document.createElement('a'); a.href = dataUrl; a.download = name + '.jpg'; a.click();
  return true;
}

// ---------- Fenster ----------
export function openAtelier(app) {
  const ui = app.ui;
  const box = h('div', 'panel atelier');
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'full');
  const body = h('div', 'at-body'); box.appendChild(body);

  const choose = () => {
    body.innerHTML = '';
    const head = h('div', 'at-head'); head.appendChild(wordEl('at.pick', { cls: 'small' }));
    const alb = h('button', 'big-btn at-albbtn', '🖼️ '); alb.appendChild(wordEl('at.album', { cls: 'small' }));
    onTap(alb, () => { sfx.tap(); album(); });
    head.appendChild(alb);
    body.appendChild(head);
    const grid = h('div', 'at-pages');
    PAGES.forEach(pg => {
      const b = h('button', 'at-page');
      const cv = lineLayer(pg); cv.className = 'at-thumb';
      b.appendChild(cv);
      onTap(b, () => { sfx.pop(); paint(pg); });
      grid.appendChild(b);
    });
    body.appendChild(grid);
    chat(t('at.pick'));
  };

  const paint = (pg) => {
    body.innerHTML = '';
    const wrap = h('div', 'at-paint');
    const stage = h('div', 'at-stage');
    const paintCv = document.createElement('canvas'); paintCv.width = W; paintCv.height = H; paintCv.className = 'at-cv';
    const pc = paintCv.getContext('2d'); pc.fillStyle = '#ffffff'; pc.fillRect(0, 0, W, H);
    const lines = lineLayer(pg); lines.className = 'at-cv at-lines';
    stage.append(paintCv, lines);
    let color = COLORS[0], tool = 'fill', size = 18;
    // Werkzeuge
    const tools = h('div', 'at-tools');
    const toolBtns = {};
    for (const [id, icon] of [['fill', '🪣'], ['brush', '🖌️'], ['eraser', '🧽']]) {
      const b = h('button', 'at-tool' + (id === tool ? ' on' : ''), icon);
      b.title = t('at.' + id);
      onTap(b, () => { tool = id; Object.values(toolBtns).forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); chat(t('at.' + id)); });
      toolBtns[id] = b; tools.appendChild(b);
    }
    const sizeBtn = h('button', 'at-tool at-size', '●');
    onTap(sizeBtn, () => { size = size === 18 ? 34 : size === 34 ? 8 : 18; sizeBtn.style.fontSize = (size === 8 ? 14 : size === 18 ? 22 : 32) + 'px'; sfx.tap(); });
    tools.appendChild(sizeBtn);
    const pal = h('div', 'at-colors');
    COLORS.forEach((c, i) => {
      const b = h('button', 'at-color' + (i === 0 ? ' on' : '')); b.style.background = c;
      onTap(b, () => { color = c; pal.querySelectorAll('.at-color').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); if (tool === 'eraser') toolBtns.brush.click(); });
      pal.appendChild(b);
    });
    // Malen mit dem Finger
    const pos = (e) => { const r = lines.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    let last = null;
    lines.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const [x, y] = pos(e);
      if (tool === 'fill') { floodFill(pc, lines, x, y, color); sfx.pop(); return; }
      last = [x, y]; lines.setPointerCapture?.(e.pointerId);
      stroke(x, y, x, y);
    });
    lines.addEventListener('pointermove', (e) => { if (!last) return; const [x, y] = pos(e); stroke(last[0], last[1], x, y); last = [x, y]; });
    const up = () => { last = null; };
    lines.addEventListener('pointerup', up); lines.addEventListener('pointercancel', up);
    const stroke = (x0, y0, x1, y1) => {
      pc.strokeStyle = tool === 'eraser' ? '#ffffff' : color; pc.lineWidth = size; pc.lineCap = 'round';
      pc.beginPath(); pc.moveTo(x0, y0); pc.lineTo(x1, y1); pc.stroke();
    };
    // Unten: zurück, speichern
    const actions = h('div', 'at-actions');
    const back = h('button', 'big-btn', '◀'); onTap(back, () => { sfx.tap(); choose(); });
    const save = h('button', 'big-btn play', '💾 '); save.appendChild(wordEl('at.save', { cls: 'small' }));
    onTap(save, () => {
      const out = document.createElement('canvas'); out.width = 640; out.height = 480;
      const oc = out.getContext('2d'); oc.drawImage(paintCv, 0, 0, 640, 480); oc.drawImage(lines, 0, 0, 640, 480);
      const img = out.toDataURL('image/jpeg', 0.75);
      const list = loadPaintings(app);
      if (list.length >= MAX) { sfx.boing(); say(t('at.full')); ui.confetti(save, ['🖼️']); return; }
      list.unshift({ page: pg.id, img, at: Date.now() });
      if (!storePaintings(app, list)) { sfx.boing(); say(t('at.full')); return; }
      planDone(app, 'paint');
      sfx.chime(); ui.confetti(save, ['🎨', '⭐', '💖']); chat(t('at.saved'));
      setTimeout(() => { if (ui.isOpen()) album(); }, 900);
    });
    actions.append(back, save);
    const side = h('div', 'at-side'); side.append(tools, pal);
    wrap.append(side, stage);
    body.append(wrap, actions);
  };

  const album = () => {
    body.innerHTML = '';
    const head = h('div', 'at-head'); head.appendChild(wordEl('at.album', { cls: 'small' }));
    const nb = h('button', 'big-btn at-albbtn', '🎨 '); nb.appendChild(wordEl('at.new', { cls: 'small' }));
    onTap(nb, () => { sfx.tap(); choose(); });
    head.appendChild(nb);
    body.appendChild(head);
    const list = loadPaintings(app);
    if (!list.length) { const e = h('div', 'at-empty'); e.appendChild(wordEl('at.empty', { cls: 'small' })); body.appendChild(e); return; }
    const grid = h('div', 'at-pages');
    list.forEach((p, i) => {
      const b = h('button', 'at-page'); const im = new Image(); im.src = p.img; im.className = 'at-thumb'; b.appendChild(im);
      onTap(b, () => view(i));
      grid.appendChild(b);
    });
    body.appendChild(grid);
  };

  const view = (i) => {
    const list = loadPaintings(app), p = list[i];
    body.innerHTML = '';
    const im = new Image(); im.src = p.img; im.className = 'at-big';
    body.appendChild(im);
    const actions = h('div', 'at-actions');
    const back = h('button', 'big-btn', '◀'); onTap(back, () => { sfx.tap(); album(); });
    const photo = h('button', 'big-btn play', '📷 '); photo.appendChild(wordEl('at.photo', { cls: 'small' }));
    onTap(photo, () => { sfx.pop(); saveToPhotos(p.img, 'BisCat-' + p.page + '-' + p.at); });
    const del = h('button', 'big-btn at-del', '🗑️');
    let sure = false;
    onTap(del, () => {
      if (!sure) { sure = true; del.textContent = '🗑️ ?'; sfx.tap(); return; }   // zweimal tippen zum Löschen
      list.splice(i, 1); storePaintings(app, list); sfx.pop(); album();
    });
    actions.append(back, photo, del);
    body.appendChild(actions);
  };

  choose();
}
