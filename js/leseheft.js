// Leseheft (nur Deutsch): 16 selbst geschriebene Leseblätter, je Blatt vier Teile wie im
// Erstlese-Unterricht nach der Silbenmethode: Silbentabelle mit Flugzeug, Wörter und Bild-Sätze,
// Silbenmonster mit Quatsch-Silben, Blitzwörter. Ohne Verlieren: alles darf beliebig oft.
import { SHEETS, HOUSES, syllableTable, monsterRows, parseSentence, sentenceSpeech } from './lesedaten.js';
import { sfx, say, sayQueue, chatQ } from './audio.js';
import { t, wordEl } from './i18n.js';
import { planDone } from './tagesplan.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const plain = (s) => s.replace(/\|/g, '');
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const PARTS = [
  { id: 'syl', icon: '✈️', key: 'lh.syl' },
  { id: 'sent', icon: '📝', key: 'lh.sent' },
  { id: 'mon', icon: '👾', key: 'lh.mon' },
  { id: 'blitz', icon: '👁️', key: 'lh.blitz' },
];

// ein Wort mit farbigen Silben, antippbar (Vorlesen über den allgemeinen .word-Tipp)
function wEl(s, cls = '') { const e = wordEl(s, { isKey: false, cls }); e.dataset.say = plain(s); return e; }

export function openLeseheft(app) {
  const p = app.profile;
  p.readSheets = p.readSheets || {};
  const doneParts = (i) => p.readSheets[i] || [];
  const box = h('div', 'panel school-panel lh');
  const head = h('div', 'sc-head');
  const body = h('div', 'lh-body');
  box.append(head, body, app.ui.closeBtn());
  app.ui.openModal(box, 'full');
  let timer = null;
  const stop = () => { clearTimeout(timer); timer = null; };

  const header = (icon, key, back) => {
    head.innerHTML = '';
    if (back) { const b = h('button', 'round-btn lh-back', '⬅'); onTap(b, () => { sfx.pop(); stop(); back(); }); head.appendChild(b); }
    head.appendChild(h('span', 'sc-icon', icon));
    head.appendChild(typeof key === 'string' && key.startsWith('lh.') ? wordEl(key, { cls: 'small' }) : h('span', 'lh-big', key));
  };

  // ---------- Übersicht: sechs Häuser, darunter die Blätter des gewählten Hauses ----------
  let house = -1;
  const overview = () => {
    stop();
    header('📒', 'lh.book');
    body.innerHTML = '';
    // zuerst das erste Haus mit noch nicht fertigen Blättern
    if (house < 0) { house = HOUSES.findIndex(([a, b]) => { for (let i = a; i < b; i++) if (doneParts(i).length < 4) return true; return false; }); if (house < 0) house = 0; }
    const tabs = h('div', 'lh-houses');
    HOUSES.forEach(([a, b], hi) => {
      let full = true; for (let i = a; i < b; i++) if (doneParts(i).length < 4) full = false;
      const tb = h('button', 'lh-htab' + (hi === house ? ' on' : '') + (full ? ' full' : ''), '🏠 ' + (hi + 1) + (full ? ' ✓' : ''));
      onTap(tb, () => { sfx.pop(); house = hi; overview(); });
      tabs.appendChild(tb);
    });
    body.appendChild(tabs);
    const [a, b] = HOUSES[house];
    const row = h('div', 'lh-house');
    for (let i = a; i < b; i++) {
      const sh = SHEETS[i];
      const n = doneParts(i).length;
      const btn = h('button', 'lh-sheet' + (n === 4 ? ' full' : ''));
      btn.appendChild(h('span', 'lh-letter', sh.title));
      btn.appendChild(h('span', 'lh-dots', n === 4 ? '✓' : '●'.repeat(n) + '○'.repeat(4 - n)));
      onTap(btn, () => { sfx.pop(); say(plain(sh.words[0])); sheet(i); });
      row.appendChild(btn);
    }
    body.appendChild(row);
  };

  // ---------- ein Blatt: vier Teile ----------
  const sheet = (i) => {
    stop();
    const sh = SHEETS[i];
    header('📒', sh.title, overview);
    body.innerHTML = '';
    const row = h('div', 'lh-parts');
    PARTS.forEach(pt => {
      const done = doneParts(i).includes(pt.id);
      const b = h('button', 'lh-part' + (done ? ' full' : ''));
      b.appendChild(h('span', 'lh-picon', pt.icon));
      b.appendChild(wordEl(pt.key, { cls: 'small' }));
      if (done) b.appendChild(h('span', 'lh-check', '✓'));
      onTap(b, (e) => { if (e.target.closest('.word')) return; sfx.pop(); OPEN[pt.id](i); });
      row.appendChild(b);
    });
    body.appendChild(row);
  };

  const finish = (i, part, el) => {
    sfx.chime();
    if (el) app.ui.confetti(el, ['⭐', '✨', '📒']);
    const list = doneParts(i);
    if (!list.includes(part)) {
      list.push(part); p.readSheets[i] = list;
      if (list.length === 4) {
        planDone(app, 'school');
        p.coins += 1; app.ui.setCoins(p.coins); app.ui.flyCoins(1);
        chatQ(t('lh.done') + ' ' + t('pg.star'));
      }
      app.saveProfile();
    }
    timer = setTimeout(() => sheet(i), 1300);
  };

  // ---------- Silbentabelle: das Flugzeug landet auf einer Silbe ----------
  const openSyl = (i) => {
    header('✈️', 'lh.syl', () => sheet(i));
    body.innerHTML = '';
    const cells = syllableTable(i, 12);
    const grid = h('div', 'lh-table');
    const els = cells.map(s => { const c = h('button', 'lh-cell', s); grid.appendChild(c); return c; });
    const plane = h('div', 'lh-plane', '✈️');
    grid.appendChild(plane);
    body.appendChild(grid);
    const goal = 6;
    let flights = 0, on = -1;
    const fly = () => {
      const free = els.map((_, k) => k).filter(k => k !== on && !els[k].classList.contains('seen'));
      on = free[Math.floor(Math.random() * free.length)];
      els.forEach((c, k) => c.classList.toggle('on', k === on));
      plane.style.left = (els[on].offsetLeft + els[on].offsetWidth - 4) + 'px';
      plane.style.top = (els[on].offsetTop + 6) + 'px';
    };
    els.forEach((c, k) => onTap(c, () => {
      say(cells[k].toLowerCase());
      if (k !== on) return;
      c.classList.add('seen'); c.classList.remove('on');
      flights++;
      if (flights >= goal) return finish(i, 'syl', c);
      sfx.pop(); timer = setTimeout(fly, 500);
    }));
    requestAnimationFrame(fly);
    sayQueue(t('lh.sylq'));
  };

  // ---------- Wörter und Bild-Sätze ----------
  const openSent = (i) => {
    const sh = SHEETS[i];
    header('📝', 'lh.sent', () => sheet(i));
    body.innerHTML = '';
    const words = h('div', 'lh-words');
    sh.words.forEach(w => words.appendChild(wEl(w)));
    body.appendChild(words);
    const list = h('div', 'lh-sents');
    sh.sentences.forEach(s => {
      const line = h('div', 'lh-sent');
      const btn = h('button', 'round-btn lh-hear', '🔊');
      onTap(btn, () => say(sentenceSpeech(s)));
      line.appendChild(btn);
      const txt = h('div', 'lh-stext');
      for (const part of parseSentence(s)) {
        if (part.p) { txt.lastChild ? txt.lastChild.append(part.p) : txt.append(part.p); continue; }
        if (part.pic) { const e = h('span', 'word lh-pic', part.pic); e.dataset.say = part.w; txt.appendChild(e); continue; }
        txt.appendChild(wEl(part.t, part.merk ? 'lh-merk' : ''));
      }
      line.appendChild(txt);
      list.appendChild(line);
    });
    body.appendChild(list);
    const ok = h('button', 'big-btn play', '✔ ');
    ok.appendChild(wordEl('lh.read', { cls: 'small' }));
    onTap(ok, () => finish(i, 'sent', ok));
    body.appendChild(ok);
    sayQueue(t('lh.sentq'));
  };

  // ---------- Silbenmonster: Quatsch-Wörter Silbe für Silbe ----------
  const openMon = (i) => {
    header('👾', 'lh.mon', () => sheet(i));
    body.innerHTML = '';
    const mon = h('div', 'lh-monster', '👾');
    body.appendChild(mon);
    const rows = monsterRows(i, 4);
    const read = new Set();
    const list = h('div', 'lh-monrows');
    rows.forEach((r, k) => {
      const line = h('button', 'lh-monrow');
      const word = h('span', 'lh-monword');
      r.split('|').forEach((syl, j) => {
        const s = h('span', 'syl s' + (j % 2), syl);
        word.appendChild(s);
      });
      line.appendChild(word);
      onTap(line, () => {
        const parts = r.split('|');
        say(parts[0].toLowerCase());
        parts.slice(1).forEach(x => sayQueue(x));
        line.classList.add('seen');
        mon.classList.remove('hop'); void mon.offsetWidth; mon.classList.add('hop');
        read.add(k);
        if (read.size === rows.length) timer = setTimeout(() => finish(i, 'mon', mon), 1800);
      });
      list.appendChild(line);
    });
    body.appendChild(list);
    sayQueue(t('lh.monq'));
  };

  // ---------- Blitzwörter: kurz zeigen, dann wiederfinden ----------
  const openBlitz = (i) => {
    const sh = SHEETS[i];
    header('👁️', 'lh.blitz', () => sheet(i));
    let right = 0, last = null;
    const goal = 4;
    const round = () => {
      body.innerHTML = '';
      let w; do { w = sh.blitz[Math.floor(Math.random() * sh.blitz.length)]; } while (w === last); last = w;
      const score = h('div', 'sc-score', '⭐'.repeat(right) + '☆'.repeat(goal - right));
      const card = h('div', 'sc-word lh-flash');
      card.appendChild(wEl(w));
      body.append(score, card);
      const show = () => {
        card.classList.remove('hidden');
        timer = setTimeout(() => {
          card.classList.add('hidden');
          const choices = shuffle([w, ...shuffle(sh.blitz.filter(x => x !== w)).slice(0, 2)]);
          const row = h('div', 'choices lh-choices');
          let done = false;
          choices.forEach(c => {
            const b = h('button', 'choice lh-choice');
            const q = wEl(c); q.className = 'lh-quiet'; b.appendChild(q);   // nicht vorlesen, sonst wäre es verraten
            onTap(b, () => {
              if (done) return;
              if (c === w) {
                done = true; b.classList.add('right'); right++; say(plain(w));
                if (right >= goal) return finish(i, 'blitz', b);
                sfx.chime(); timer = setTimeout(round, 1200);
              } else {
                sfx.boing(); row.remove(); timer = setTimeout(show, 400);
              }
            });
            row.appendChild(b);
          });
          body.appendChild(row);
        }, 2000);
      };
      show();
    };
    round();
    sayQueue(t('lh.blitzq'));
  };

  const OPEN = { syl: openSyl, sent: openSent, mon: openMon, blitz: openBlitz };
  overview();
}
