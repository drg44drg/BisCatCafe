// Musikraum in der Schule: Klavier (C-Dur, acht bunte Tasten, Lieder zum Nachspielen),
// Schlagzeug (Rhythmus hören und nachtrommeln) und Triangel (im Takt mit dem Katzenschwanz).
// Es gibt keine falschen Töne: jede Taste klingt, nur der leuchtende Ton bringt das Lied weiter.
// Melodien: gemeinfreie Volks- und Kinderlieder (siehe QUELLEN.md).
import { t, wordEl, getLang } from './i18n.js';
import { sfx, say, sayQueue, playNote, drum } from './audio.js';
import { planDone } from './tagesplan.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }); }

const FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
const KEY_COL = ['#e8463c', '#ff8f3c', '#ffd23f', '#45b860', '#3cc8c8', '#3c8ce8', '#9a7ec8', '#ff5d8f'];
const NAMES = { de: ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'], en: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], pl: ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'] };

// Töne als Index 0–7 (C bis hohes C)
const SONGS = [
  { id: 'entchen', icon: '🦆', notes: [0, 1, 2, 3, 4, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5, 4, 3, 3, 3, 3, 2, 2, 1, 1, 1, 1, 0] },
  { id: 'haenschen', icon: '🎒', notes: [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4, 4, 2, 2, 3, 1, 1, 0, 2, 4, 4, 0] },
  { id: 'weihnacht', icon: '🎄', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0, 4, 4, 3, 3, 2, 2, 1, 4, 4, 3, 3, 2, 2, 1, 0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
];

const PADS = [
  { id: 'big', icon: '🥁', color: '#e8463c' },
  { id: 'snare', icon: '🪘', color: '#3c8ce8' },
  { id: 'cymbal', icon: '🔔', color: '#ffd23f' },
];

export function openMusic(app, onStar) {
  const ui = app.ui;
  const big = app.profile.level === 'big';
  const box = h('div', 'panel music-panel');
  const tabs = h('div', 'mu-tabs');
  const body = h('div', 'mu-body');
  const stars = {};
  const star = (id) => {
    if (stars[id]) return;
    stars[id] = true;
    sfx.chime(); ui.confetti(body, ['🎵', '⭐', '🎶']);
    onStar && onStar(id);
    planDone(app, 'music');
  };
  let stop = () => {};
  const show = (id) => {
    stop(); stop = () => {};
    body.innerHTML = '';
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    if (id === 'piano') stop = piano(body, app, big, () => star('piano')) || stop;
    if (id === 'drums') stop = drums(body, app, big, () => star('drums')) || stop;
    if (id === 'triangle') stop = triangle(body, app, big, () => star('triangle')) || stop;
  };
  for (const [id, icon] of [['piano', '🎹'], ['drums', '🥁'], ['triangle', '🔺']]) {
    const b = h('button', 'seg-btn mu-tab', `<span class="seg-icon">${icon}</span>`);
    b.dataset.id = id;
    b.appendChild(wordEl('mu.' + id, { cls: 'small' }));
    b.addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); show(id); say(t('mu.' + id)); });
    tabs.appendChild(b);
  }
  const close = ui.closeBtn();
  close.addEventListener('click', () => stop(), true);
  box.append(tabs, body, close);
  ui.openModal(box, 'full');
  show('piano');
  sayQueue(t('mu.hello'));
}

// ---------- Klavier ----------
function piano(body, app, big, onDone) {
  const names = NAMES[getLang()] || NAMES.de;
  const songRow = h('div', 'mu-songs');
  const info = h('div', 'mu-info');
  const keys = h('div', 'mu-keys');
  let song = null, pos = 0;
  const keyEls = FREQ.map((f, i) => {
    const k = h('button', 'mu-key', `<span>${names[i]}</span>`);
    k.style.setProperty('--k', KEY_COL[i]);
    onTap(k, () => press(i));
    keys.appendChild(k);
    return k;
  });
  const mark = () => {
    keyEls.forEach(k => k.classList.remove('next'));
    if (song && pos < song.notes.length) keyEls[song.notes[pos]].classList.add('next');
    info.innerHTML = '';
    if (song) {
      const row = h('div', 'mu-dots');
      song.notes.forEach((n, i) => { const d = h('span', 'mu-dot' + (i < pos ? ' done' : i === pos ? ' now' : '')); d.style.background = i < pos ? KEY_COL[n] : ''; row.appendChild(d); });
      info.appendChild(row);
    } else info.appendChild(wordEl('mu.free', { cls: 'small' }));
  };
  const press = (i) => {
    playNote(FREQ[i]);
    const k = keyEls[i]; k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit');
    if (!song) return;
    if (i === song.notes[pos]) {
      pos++;
      if (pos >= song.notes.length) {
        mark();
        setTimeout(() => { sayQueue(t('mu.songdone')); onDone(); song = null; songBtns.forEach(b => b.classList.remove('on')); mark(); }, 500);
        return;
      }
    }
    mark();
  };
  // Lied vorspielen, dann nachspielen
  const playSong = (s) => {
    let i = 0;
    const iv = setInterval(() => {
      if (song !== s || i >= Math.min(8, s.notes.length)) { clearInterval(iv); return; }
      playNote(FREQ[s.notes[i]], 0.5);
      const k = keyEls[s.notes[i]]; k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit');
      i++;
    }, 420);
    return iv;
  };
  let demo = null;
  const songBtns = SONGS.map(s => {
    const b = h('button', 'seg-btn mu-song', `<span class="seg-icon">${s.icon}</span>`);
    b.appendChild(wordEl('mu.' + s.id, { cls: 'small' }));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      clearInterval(demo);
      if (song === s) { song = null; b.classList.remove('on'); mark(); return; }
      song = s; pos = 0;
      songBtns.forEach(x => x.classList.toggle('on', x === b));
      say(t('mu.' + s.id) + '. ' + t('mu.follow'));
      mark();
      demo = setTimeout(() => { demo = playSong(s); }, 1600);
    });
    songRow.appendChild(b);
    return b;
  });
  body.append(songRow, info, keys);
  mark();
  return () => { clearInterval(demo); clearTimeout(demo); song = null; };
}

// ---------- Schlagzeug: hören und nachtrommeln ----------
function drums(body, app, big, onDone) {
  const info = h('div', 'mu-info');
  const pads = h('div', 'mu-pads');
  const listen = h('button', 'big-btn mu-listen', '👂 ');
  listen.appendChild(wordEl('mu.listen', { cls: 'small' }));
  let pattern = [], pos = 0, playing = false, solved = 0, timers = [];
  const padEls = PADS.map((p, i) => {
    const el = h('button', 'mu-pad', p.icon);
    el.style.setProperty('--k', p.color);
    onTap(el, () => hit(i, true));
    pads.appendChild(el);
    return el;
  });
  const flash = (i) => { const el = padEls[i]; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); };
  const showInfo = () => {
    info.innerHTML = '';
    const row = h('div', 'mu-dots');
    pattern.forEach((n, i) => { const d = h('span', 'mu-dot' + (i < pos ? ' done' : '')); if (i < pos) d.style.background = PADS[n].color; row.appendChild(d); });
    info.appendChild(row);
  };
  const play = () => {
    playing = true; pos = 0; showInfo();
    timers.forEach(clearTimeout); timers = [];
    pattern.forEach((n, i) => timers.push(setTimeout(() => { drum(PADS[n].id); flash(n); }, 500 + i * 600)));
    timers.push(setTimeout(() => { playing = false; say(t('mu.yourturn')); }, 500 + pattern.length * 600));
  };
  const next = () => {
    const len = Math.min(big ? 3 + solved : 2 + Math.floor(solved / 2), big ? 6 : 4);
    pattern = Array.from({ length: len }, () => Math.floor(Math.random() * PADS.length));
    play();
  };
  const hit = (i) => {
    drum(PADS[i].id); flash(i);
    if (playing || !pattern.length) return;
    if (i === pattern[pos]) {
      pos++; showInfo();
      if (pos >= pattern.length) {
        solved++;
        sfx.chime(); say(t('mu.great'));
        if (solved === 3) onDone();
        timers.push(setTimeout(next, 1600));
      }
    } else {
      // nicht schlimm: noch einmal vorspielen
      pos = 0; showInfo();
      say(t('mu.again'));
      timers.push(setTimeout(play, 1200));
    }
  };
  listen.addEventListener('click', (e) => { e.stopPropagation(); play(); });
  body.append(info, pads, listen);
  timers.push(setTimeout(next, 900));
  return () => { timers.forEach(clearTimeout); timers = []; };
}

// ---------- Triangel: tippen, wenn die Katze mit dem Schwanz wippt ----------
function triangle(body, app, big, onDone) {
  const beat = big ? 0.8 : 1.0;
  const stage = h('div', 'mu-tri');
  const cat = h('div', 'mu-cat', '🐈');
  const tri = h('button', 'mu-tribtn', '🔺');
  const counter = h('div', 'pg-count', '0');
  cat.style.animationDuration = (beat * 2) + 's';
  stage.append(cat, counter, tri);
  const hint = h('div', 'mu-info'); hint.appendChild(wordEl('mu.triq', { cls: 'small' }));
  body.append(hint, stage);
  const start = performance.now();
  let count = 0, lastBeat = -1;
  // leises Ticken als Takthilfe
  const tick = setInterval(() => { cat.classList.remove('wag'); void cat.offsetWidth; cat.classList.add('wag'); }, beat * 1000);
  onTap(tri, () => {
    drum('triangle');
    tri.classList.remove('hit'); void tri.offsetWidth; tri.classList.add('hit');
    const tt = (performance.now() - start) / 1000;
    const n = Math.round(tt / beat);
    const off = Math.abs(tt - n * beat);
    if (off < beat * 0.3 && n !== lastBeat) {
      lastBeat = n; count++;
      counter.textContent = count;
      counter.classList.remove('pop'); void counter.offsetWidth; counter.classList.add('pop');
      if (count === 8) { say(t('mu.great')); onDone(); }
    }
  });
  return () => clearInterval(tick);
}
