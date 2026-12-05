// Leseecke: ein Buch mit zufälligen kurzen Geschichten und Gedichten.
// Jedes Wort ist antippbar und wird vorgelesen, Silben sind farbig.
// "Vorlesen" liest Zeile für Zeile und markiert die Zeile.
import { GESCHICHTEN, KISTEN } from './geschichten.js';
import { syllabifyText } from './silben.js';
import { wordEl } from './i18n.js';
import { sfx, say, sayLines, stopSpeech } from './audio.js';
import { pick } from './toy.js';

const TEXT_LANG = 'de-DE'; // Geschichten sind (noch) nur deutsch

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const plain = (s) => s.replace(/\|/g, '');
export const storyId = (g) => plain(g.t);

// Eine Zeile in antippbare Wörter mit fortlaufend farbigen Silben verwandeln
function lineEl(line, counter) {
  const row = h('div', 'read-line');
  const parts = syllabifyText(line).split(/(\s+)/);
  for (const tok of parts) {
    if (!tok) continue;
    if (/^\s+$/.test(tok)) { row.appendChild(document.createTextNode(' ')); continue; }
    const m = tok.match(/^([^A-Za-zÄÖÜäöüß|]*)(.*?)([^A-Za-zÄÖÜäöüß|]*)$/);
    if (m[1]) row.appendChild(h('span', 'punct', esc(m[1])));
    if (m[2]) {
      const w = h('span', 'word');
      w.dataset.say = plain(m[2]);
      w.dataset.lang = TEXT_LANG;
      w.innerHTML = m[2].split('|').map(s => `<span class="syl s${(counter.n++) % 2}">${esc(s)}</span>`).join('');
      row.appendChild(w);
    }
    if (m[3]) row.appendChild(h('span', 'punct', esc(m[3])));
  }
  return row;
}

export function openReading(ui, app, { onClose, onRead } = {}) {
  const p = app.profile;
  p.read = p.read || [];
  let kiste = null; // null = alle
  let story = null;
  let reading = false;

  const box = h('div', 'panel reading');
  // Kopf: Kisten zum Auswählen
  const head = h('div', 'read-head');
  const tabs = h('div', 'read-tabs');
  const allTab = h('button', 'read-tab on', '<span class="rt-icon">🎲</span>');
  allTab.appendChild(wordEl('read.all', { cls: 'tiny' }));
  tabs.appendChild(allTab);
  const tabEls = [[null, allTab]];
  for (const k of KISTEN) {
    const b = h('button', 'read-tab', `<span class="rt-icon">${k.icon}</span>`);
    b.appendChild(wordEl(k.key, { cls: 'tiny' }));
    tabs.appendChild(b);
    tabEls.push([k.id, b]);
  }
  tabEls.forEach(([id, b]) => onTap(b, (e) => {
    if (e.target.closest('.word') && b.classList.contains('on')) return;
    kiste = id; tabEls.forEach(([, x]) => x.classList.toggle('on', x === b));
    sfx.pop(); show(nextStory());
  }));
  const stars = h('div', 'read-stars');
  head.append(tabs, stars);

  const page = h('div', 'read-page');
  const foot = h('div', 'read-foot');
  const listen = h('button', 'big-btn read-btn', '🔊 '); listen.appendChild(wordEl('read.listen', { cls: 'small' }));
  const done = h('button', 'big-btn read-btn green', '⭐ '); done.appendChild(wordEl('read.done', { cls: 'small' }));
  const next = h('button', 'big-btn read-btn blue', '📖 '); next.appendChild(wordEl('read.next', { cls: 'small' }));
  foot.append(listen, done, next);
  box.append(head, page, foot);

  const close = h('button', 'close-btn', '✕');
  onTap(close, () => { sfx.tap(); stopSpeech(); ui.closeModal(); onClose && onClose(); });
  box.appendChild(close);

  const updateStars = () => {
    stars.innerHTML = `<span class="rs-star">⭐</span><b>${p.read.length}</b><span class="rs-of">/ ${GESCHICHTEN.length}</span>`;
  };

  function nextStory() {
    const pool = GESCHICHTEN.filter(g => !kiste || g.k === kiste);
    const unread = pool.filter(g => !p.read.includes(storyId(g)) && g !== story);
    return pick(unread.length ? unread : pool.filter(g => g !== story)) || pool[0];
  }

  function show(g) {
    stopSpeech(); reading = false; listen.classList.remove('on');
    story = g;
    page.innerHTML = '';
    page.scrollTop = 0;
    const counter = { n: 0 };
    const kicon = KISTEN.find(k => k.id === g.k)?.icon || '📖';
    const title = h('div', 'read-title');
    title.appendChild(h('span', 'read-kicon', kicon));
    title.appendChild(lineEl(g.t, counter));
    page.appendChild(title);
    counter.n = 0;
    g.x.split('\n').forEach(l => page.appendChild(lineEl(l, counter)));
    if (g.q) page.appendChild(h('div', 'read-src', esc(g.q)));
    const isRead = p.read.includes(storyId(g));
    done.classList.toggle('got', isRead);
    page.classList.remove('turn'); void page.offsetWidth; page.classList.add('turn');
  }

  onTap(listen, () => {
    if (reading) { stopSpeech(); reading = false; listen.classList.remove('on'); page.querySelectorAll('.read-line').forEach(l => l.classList.remove('now')); return; }
    reading = true; listen.classList.add('on');
    const rows = [...page.querySelectorAll('.read-line')];
    const lines = [plain(story.t), ...story.x.split('\n')];
    sayLines(lines, {
      lang: TEXT_LANG,
      onLine: (i) => { rows.forEach((r, k) => r.classList.toggle('now', k === i)); rows[i]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      onDone: () => { reading = false; listen.classList.remove('on'); rows.forEach(r => r.classList.remove('now')); },
    });
  });
  onTap(done, () => {
    const id = storyId(story);
    sfx.chime();
    if (!p.read.includes(id)) { p.read.push(id); app.saveProfile(); onRead && onRead(story); }
    done.classList.add('got');
    updateStars();
    stars.classList.remove('bump'); void stars.offsetWidth; stars.classList.add('bump');
    ui.confetti?.(done);
    say('Super gelesen!', { lang: TEXT_LANG });
  });
  onTap(next, () => { sfx.pop(); show(nextStory()); });

  updateStars();
  show(nextStory());
  ui.openModal(box, 'center');
}

function esc(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
