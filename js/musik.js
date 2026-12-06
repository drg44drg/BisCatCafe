// Musikraum in der Schule: Klavier (C-Dur, acht bunte Tasten, Lieder zum Nachspielen),
// Schlagzeug (Rhythmus hören und nachtrommeln) und Triangel (im Takt mit dem Katzenschwanz).
// Es gibt keine falschen Töne: jede Taste klingt, nur der leuchtende Ton bringt das Lied weiter.
// Melodien: gemeinfreie Volks- und Kinderlieder (siehe QUELLEN.md).
import { t, wordEl, getLang } from './i18n.js';
import { sfx, say, sayQueue, playNote, drum, chat, chatQ } from './audio.js';
import { planDone } from './tagesplan.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }); }

const FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
const KEY_COL = ['#e8463c', '#ff8f3c', '#ffd23f', '#45b860', '#3cc8c8', '#3c8ce8', '#9a7ec8', '#ff5d8f'];
const NAMES = { de: ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'], en: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], pl: ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'],
  es: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'], fr: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'] };

// Lieder nach Noten: je Zeile ein Notenbogen. Buchstabe = Ton (c = hohes C), Zahl = Länge in Schlägen.
// beat = Länge eines Schlags in Millisekunden beim Vorspielen.
const TONE = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, H: 6, c: 7 };
const parse = (line) => line.split(' ').map(x => ({ n: TONE[x[0]], d: Number(x.slice(1) || 1) }));
const SONGS = [
  // Alle meine Entchen (4/4): c d e f | g g | a a a a | g | a a a a | g | f f f f | e e | d d d d | c
  { id: 'entchen', icon: '🦆', beat: 430, lines: [
    'C1 D1 E1 F1 G2 G2', 'A1 A1 A1 A1 G4', 'A1 A1 A1 A1 G4', 'F1 F1 F1 F1 E2 E2', 'D1 D1 D1 D1 C4'] },
  // Hänschen klein (2/4, Zahl in Achteln): g e e | f d d | c d e f | g g g | g e e | f d d | c e g g | c
  { id: 'haenschen', icon: '🎒', beat: 280, lines: [
    'G1 E1 E2 F1 D1 D2', 'C1 D1 E1 F1 G1 G1 G2', 'G1 E1 E2 F1 D1 D2', 'C1 E1 G1 G1 C4',
    'D1 D1 D1 D1 D1 E1 F2', 'E1 E1 E1 E1 E1 F1 G2', 'G1 E1 E2 F1 D1 D2', 'C1 E1 G1 G1 C4'] },
  // Morgen kommt der Weihnachtsmann (4/4): c c g g a a g | f f e e d d c | g g f f e e d (2x) | Anfang wieder
  { id: 'weihnacht', icon: '🎄', beat: 470, lines: [
    'C1 C1 G1 G1 A1 A1 G2', 'F1 F1 E1 E1 D1 D1 C2', 'G1 G1 F1 F1 E1 E1 D2', 'G1 G1 F1 F1 E1 E1 D2',
    'C1 C1 G1 G1 A1 A1 G2', 'F1 F1 E1 E1 D1 D1 C2'] },
].map(s => ({ ...s, lines: s.lines.map(parse) }));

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
    b.addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); show(id); chat(t('mu.' + id)); });
    tabs.appendChild(b);
  }
  const close = ui.closeBtn();
  close.addEventListener('click', () => stop(), true);
  box.append(tabs, body, close);
  ui.openModal(box, 'full');
  show('piano');
  chatQ(t('mu.hello'));
}

// ---------- Klavier ----------
// Ein Lied wird Zeile für Zeile gelernt: oben steht die Zeile als bunte Notenkärtchen
// (Farbe und Buchstabe wie die Taste, Breite = Länge des Tons). Erst blass, beim richtigen Ton voll.
// Jede Zeile wird zuerst im richtigen Rhythmus vorgespielt; ▶ spielt sie noch einmal.
function piano(body, app, big, onDone) {
  const names = NAMES[getLang()] || NAMES.de;
  const songRow = h('div', 'mu-songs');
  const info = h('div', 'mu-info');
  const keys = h('div', 'mu-keys');
  let song = null, line = 0, pos = 0, demoT = [], demoing = false, progT = [];
  const keyEls = FREQ.map((f, i) => {
    const k = h('button', 'mu-key', `<span>${names[i]}</span>`);
    k.style.setProperty('--k', KEY_COL[i]);
    onTap(k, () => press(i));
    keys.appendChild(k);
    return k;
  });
  const hit = (i) => { const k = keyEls[i]; k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit'); };
  const cur = () => song && song.lines[line];
  let chipEls = [];
  const mark = (playing = -1) => {
    keyEls.forEach(k => k.classList.remove('next'));
    const l = cur();
    if (l && !demoing && pos < l.length) keyEls[l[pos].n].classList.add('next');
    chipEls.forEach((c, i) => {
      c.classList.toggle('done', i < pos);
      c.classList.toggle('now', !demoing && i === pos);
      c.classList.toggle('play', i === playing);
    });
  };
  const build = () => {
    info.innerHTML = ''; chipEls = [];
    if (!song) { info.appendChild(wordEl('mu.free', { cls: 'small' })); mark(); return; }
    const wrap = h('div', 'mu-sheet');
    const lines = h('div', 'mu-lines');
    song.lines.forEach((_, i) => lines.appendChild(h('span', 'mu-ln' + (i < line ? ' done' : i === line ? ' now' : ''))));
    const row = h('div', 'mu-notes');
    cur().forEach(({ n, d }) => {
      const c = h('span', 'mu-note', names[n]);
      c.style.setProperty('--k', KEY_COL[n]);
      c.style.flexGrow = d;
      row.appendChild(c); chipEls.push(c);
    });
    const again = h('button', 'round-btn mu-again', '▶');
    again.title = t('mu.listen');
    onTap(again, () => { sfx.tap(); demo(); });
    const top = h('div', 'mu-sheet-top'); top.append(lines, again);
    wrap.append(top, row);
    info.appendChild(wrap);
    mark();
  };
  const stopDemo = () => { demoT.forEach(clearTimeout); demoT = []; demoing = false; };
  // Zeile im Rhythmus vorspielen: Kärtchen und Taste leuchten mit
  const demo = (delay = 300) => {
    stopDemo();
    const l = cur(); if (!l || pos >= l.length) return;   // Zeile fertig: gleich kommt die nächste
    demoing = true; mark();
    let at = delay;
    l.forEach(({ n, d }, i) => {
      const ms = d * song.beat;
      demoT.push(setTimeout(() => { playNote(FREQ[n], Math.min(1.4, ms / 1000 + 0.15)); hit(n); mark(i); }, at));
      at += ms;
    });
    demoT.push(setTimeout(() => { demoing = false; mark(); }, at + 150));
  };
  const press = (i) => {
    playNote(FREQ[i]); hit(i);
    if (!song) return;
    if (demoing) { stopDemo(); mark(); }   // wer selbst spielt, unterbricht das Vorspielen
    const l = cur();
    if (pos >= l.length) return;          // Zeile schon fertig, die nächste kommt gleich
    if (i !== l[pos].n) return;           // falsche Töne klingen auch, bringen nur nicht weiter
    pos++;
    if (pos < l.length) { mark(); return; }
    mark();
    if (line < song.lines.length - 1) {
      // Zeile geschafft: kurz freuen, dann die nächste vorspielen
      sfx.pop();
      progT.push(setTimeout(() => { line++; pos = 0; build(); demo(500); }, 700));
      return;
    }
    const s = song;
    progT.push(setTimeout(() => {
      if (song !== s) return;
      chatQ(t('mu.songdone')); onDone();
      song = null; songBtns.forEach(b => b.classList.remove('on')); build();
    }, 500));
  };
  const songBtns = SONGS.map(s => {
    const b = h('button', 'seg-btn mu-song', `<span class="seg-icon">${s.icon}</span>`);
    b.appendChild(wordEl('mu.' + s.id, { cls: 'small' }));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      stopDemo(); progT.forEach(clearTimeout); progT = [];
      if (song === s) { song = null; b.classList.remove('on'); build(); return; }
      song = s; line = 0; pos = 0;
      songBtns.forEach(x => x.classList.toggle('on', x === b));
      chat(t('mu.' + s.id) + '. ' + t('mu.follow'));
      build();
      demo(1800);
    });
    songRow.appendChild(b);
    return b;
  });
  body.append(songRow, info, keys);
  build();
  return () => { stopDemo(); progT.forEach(clearTimeout); progT = []; song = null; };
}

// ---------- Schlagzeug: hören und nachtrommeln ----------
function drums(body, app, big, onDone) {
  const info = h('div', 'mu-info');
  const pads = h('div', 'mu-pads');
  const listen = h('button', 'big-btn mu-listen', '👂 ');
  listen.appendChild(wordEl('mu.listen', { cls: 'small' }));
  // Zwei Arten: frei trommeln (ohne Vorgaben, ohne Stimme) oder Rhythmus nachtrommeln
  const modes = h('div', 'mu-songs');
  const freeBtn = h('button', 'seg-btn mu-song', '<span class="seg-icon">🎶</span>');
  freeBtn.appendChild(wordEl('mu.drumfree', { cls: 'small' }));
  const copyBtn = h('button', 'seg-btn mu-song', '<span class="seg-icon">👂</span>');
  copyBtn.appendChild(wordEl('mu.drumcopy', { cls: 'small' }));
  modes.append(freeBtn, copyBtn);
  let pattern = [], pos = 0, playing = false, solved = 0, timers = [], free = true;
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
    timers.push(setTimeout(() => { playing = false; }, 500 + pattern.length * 600));
  };
  const next = () => {
    const len = Math.min(big ? 3 + solved : 2 + Math.floor(solved / 2), big ? 6 : 4);
    pattern = Array.from({ length: len }, () => Math.floor(Math.random() * PADS.length));
    play();
  };
  const hit = (i) => {
    drum(PADS[i].id); flash(i);
    if (free || playing || !pattern.length) return;
    if (i === pattern[pos]) {
      pos++; showInfo();
      if (pos >= pattern.length) {
        solved++;
        sfx.chime();
        if (solved === 3) onDone();
        timers.push(setTimeout(next, 1600));
      }
    } else {
      // nicht schlimm: noch einmal vorspielen
      pos = 0; showInfo();
      timers.push(setTimeout(play, 1200));
    }
  };
  listen.addEventListener('click', (e) => { e.stopPropagation(); play(); });
  const setMode = (f) => {
    free = f; timers.forEach(clearTimeout); timers = []; playing = false; pattern = []; pos = 0;
    freeBtn.classList.toggle('on', f); copyBtn.classList.toggle('on', !f);
    listen.style.visibility = f ? 'hidden' : '';
    info.innerHTML = '';
    if (!f) timers.push(setTimeout(next, 700));
  };
  freeBtn.addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); setMode(true); });
  copyBtn.addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); setMode(false); });
  body.append(modes, info, pads, listen);
  setMode(true);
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
      if (count === 8) { chat(t('mu.great')); onDone(); }
    }
  });
  return () => clearInterval(tick);
}
