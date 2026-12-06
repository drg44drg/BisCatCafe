// Tagesplan mit Fleißbienchen: jeden Spieltag ein paar kleine Aufgaben quer durch die Welt.
// Freiwillig, ohne Zeitdruck, nichts verfällt; "Sport machen" ist immer dabei (Wunsch der Familie).
import { RECIPES, canCook } from './kochen.js';
import { t, wordEl } from './i18n.js';
import { sfx, say, sayQueue, chatQ } from './audio.js';
import { LOTS, lotDone, lotOpen } from './bauplatz.js';

export const PLAN_TASKS = {
  sport: '🤸', cook: '🍲', save: '🐷', walk: '🐾', music: '🎵', pet: '🧶', cuddle: '🤗', feed: '🥣', serve: '☕', shop: '🛒', school: '🏫', read: '📖', paint: '🎨', site: '🚧', groom: '🛁', bathe: '🫧', table: '🍽️', play: '🧸', trace: '✏️', farm: '🚜', lake: '⛵', fun: '🎡', fest: '🎪', vet: '🩺', swim: '🏊', football: '⚽',
};

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Plan für heute holen oder neu würfeln (Sport + 2 bzw. 3 weitere Aufgaben)
export function ensurePlan(app) {
  const p = app.profile;
  if (!p) return null;
  if (!p.plan || p.plan.day !== today()) {
    // Baustellen-Aufgabe nur, solange es noch eine offene Baustelle gibt
    const building = Object.keys(LOTS).some(id => lotOpen(p, id) && !(lotDone(p, id) && app.scenes?.[id]));
    const vetOpen = lotDone(p, 'vet') && !!app.scenes?.vet;
    const cookOk = RECIPES.some(r => canCook(p, r));
    const poolOpen = lotDone(p, 'pool') && !!app.scenes?.pool;
    const fieldOpen = lotDone(p, 'football') && !!app.scenes?.football;
    const others = Object.keys(PLAN_TASKS).filter(k => k !== 'sport' && (k !== 'site' || building) && (k !== 'vet' || vetOpen) && (k !== 'cook' || cookOk) && (k !== 'swim' || poolOpen) && (k !== 'football' || fieldOpen)).sort(() => Math.random() - 0.5);
    const n = p.level === 'big' ? 3 : 2;
    p.plan = { day: today(), tasks: ['sport', ...others.slice(0, n)].map(id => ({ id, done: false })) };
    app.saveProfile();
  }
  return p.plan;
}

export function planButton(app) {
  const btn = document.getElementById('btn-plan');
  if (!btn || !app.profile) return;
  btn.classList.toggle('hidden', !!app.profile.planOff);
  const plan = ensurePlan(app);
  const done = plan.tasks.filter(x => x.done).length;
  btn.querySelector('.plan-n').textContent = `${done}/${plan.tasks.length}`;
  btn.classList.toggle('all', done === plan.tasks.length);
}

// Eine Aufgabe ist geschafft (wird von den Orten im Spiel gemeldet)
export function planDone(app, id) {
  const p = app.profile;
  if (!p || p.planOff) return;
  const plan = ensurePlan(app);
  const task = plan.tasks.find(x => x.id === id && !x.done);
  if (!task) return;
  task.done = true;
  p.bees = (p.bees || 0) + 1;
  app.saveProfile();
  planButton(app);
  const all = plan.tasks.every(x => x.done);
  // kleines Bienchen fliegt zum Knopf oben
  const toast = h('div', 'bee-toast', `<span class="bee-big">🐝</span>`);
  toast.appendChild(wordEl('plan.bee', { cls: 'small' }));
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('fly'), 1600);
  setTimeout(() => toast.remove(), 2400);
  sfx.chime();
  chatQ(t('plan.bee') + (all ? ' ' + t('plan.all') : ''));
  const btn = document.getElementById('btn-plan');
  if (btn) { btn.classList.remove('wiggle'); void btn.offsetWidth; btn.classList.add('wiggle'); }
}

export function openPlan(app) {
  const ui = app.ui, p = app.profile;
  const plan = ensurePlan(app);
  const box = h('div', 'panel plan-panel');
  const title = h('div', 'title'); title.appendChild(wordEl('plan.title')); box.appendChild(title);
  const list = h('div', 'plan-list');
  plan.tasks.forEach(task => {
    const card = h('button', 'plan-card' + (task.done ? ' done' : ''));
    card.appendChild(h('span', 'plan-ico', PLAN_TASKS[task.id]));
    card.appendChild(wordEl('plan.' + task.id, { cls: 'small' }));
    card.appendChild(h('span', 'plan-check', task.done ? '🐝' : ''));
    onTap(card, () => { sfx.tap(); say(t('plan.' + task.id)); });
    list.appendChild(card);
  });
  box.appendChild(list);
  if (plan.tasks.every(x => x.done)) { const a = h('div', 'plan-all'); a.appendChild(wordEl('plan.new', { cls: 'small' })); box.appendChild(a); }
  // Bienen-Heft: alle gesammelten Fleißbienchen
  const bt = h('div', 'set-title'); bt.appendChild(wordEl('plan.bees', { cls: 'small' })); box.appendChild(bt);
  const bees = p.bees || 0;
  const hive = h('div', 'plan-bees', bees ? '🐝'.repeat(Math.min(bees, 40)) + (bees > 40 ? ' …' : '') : '·');
  hive.appendChild(h('span', 'plan-bees-n', String(bees)));
  box.appendChild(hive);
  const hide = h('button', 'seg-btn wide', '<span class="seg-icon">🙈</span>');
  hide.appendChild(wordEl('plan.hide', { cls: 'small' }));
  onTap(hide, () => { p.planOff = true; app.saveProfile(); planButton(app); ui.closeModal(); });
  box.appendChild(hide);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
  const open = plan.tasks.filter(x => !x.done);
  sayQueue(open.length ? open.map(x => t('plan.' + x.id)).join(' ') : t('plan.all'));
}
