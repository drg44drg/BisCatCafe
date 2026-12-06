// Haushaltsgeld, Sparschwein und Spendendose (Zuhause)
// Jeden Tag gibt es dasselbe Haushaltsgeld (wird nicht angespart: am nächsten Tag
// liegt wieder genau der Tagesbetrag im Geldbeutel). Damit kauft man normal ein.
// Tagesauftrag: einen Teil ins Sparschwein, einen Teil in die Spendendose.
import { sfx, say, sayQueue } from './audio.js';
import { t, raw, wordEl } from './i18n.js';
import { today, planDone } from './tagesplan.js';

export const HOUSE_BUDGET = 8;

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }

// Stand von heute (am neuen Tag frisch, nichts wird mitgenommen)
export function houseToday(p) {
  if (!p.house || p.house.day !== today()) p.house = { day: today(), cash: 0, got: false, saved: 0, gave: 0 };
  return p.house;
}

// Was man gerade zum Bezahlen hat: Haushaltsgeld (nur heute) + eigene Münzen
export function houseCash(p) { return p.house && p.house.day === today() ? p.house.cash : 0; }
export function wallet(p) { return (p.coins || 0) + houseCash(p); }

// Bezahlen: zuerst Haushaltsgeld, dann eigene Münzen. Gibt zurück, wie viel bezahlt wurde.
export function spend(app, n) {
  const p = app.profile;
  const fromHouse = Math.min(n, houseCash(p));
  if (fromHouse) p.house.cash -= fromHouse;
  const fromOwn = Math.min(n - fromHouse, p.coins || 0);
  p.coins -= fromOwn;
  app.ui.setCoins(p.coins);
  return fromHouse + fromOwn;
}

// Wie viel heute gespart und gespendet werden soll
export function goal(p) {
  return p.level === 'big' ? { save: 2, give: 1 } : { save: 1, give: 1 };
}

// Haushaltsgeld abholen (einmal am Tag): Münzen fallen nacheinander in den Geldbeutel
export function openHouseMoney(app) {
  const p = app.profile, ui = app.ui, H = houseToday(p);
  const box = h('div', 'panel house-panel');
  const tt = h('div', 'set-title', '👛 '); tt.appendChild(wordEl('hh.title')); box.appendChild(tt);
  const row = h('div', 'house-coins');
  box.appendChild(row);
  const msg = h('div', 'house-msg'); box.appendChild(msg);
  if (H.got) {
    for (let i = 0; i < H.cash; i++) row.appendChild(h('span', 'house-coin', '★'));
    msg.appendChild(wordEl(H.cash ? 'hh.left' : 'hh.empty'));
    if (H.cash) msg.appendChild(h('b', 'house-n', ' ' + H.cash));
  } else {
    H.got = true; H.cash = HOUSE_BUDGET; app.saveProfile();
    msg.appendChild(wordEl('hh.here'));
    sayQueue(t('hh.here'));
    for (let i = 0; i < HOUSE_BUDGET; i++) setTimeout(() => {
      row.appendChild(h('span', 'house-coin drop', '★')); sfx.coin(i + 1); sayQueue(t('num.' + (i + 1)));
    }, 600 + i * 450);
  }
  const g = goal(p);
  const task = h('div', 'house-task');
  task.appendChild(wordEl(H.saved >= g.save && H.gave >= g.give ? 'hh.taskdone' : 'hh.task'));
  box.appendChild(task);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
}

// Sparschwein und Spendendose: Münze antippen, dann kommt sie hinein
export function openPiggy(app, onChange) {
  const p = app.profile, ui = app.ui, H = houseToday(p), g = goal(p);
  const box = h('div', 'panel house-panel');
  const tt = h('div', 'set-title', '🐷 '); tt.appendChild(wordEl('hh.piggy')); box.appendChild(tt);
  const task = h('div', 'house-task'); box.appendChild(task);
  const pots = h('div', 'house-pots');
  const pig = h('button', 'house-pot pig', '<span class="house-pic">🐷</span>');
  const give = h('button', 'house-pot give', '<span class="house-pic">💝</span>');
  const pigN = h('div', 'house-count'), giveN = h('div', 'house-count');
  pig.appendChild(wordEl('hh.save', { cls: 'small' })); pig.appendChild(pigN);
  give.appendChild(wordEl('hh.give', { cls: 'small' })); give.appendChild(giveN);
  pots.append(pig, give); box.appendChild(pots);
  // Gespartes wieder herausnehmen (Lukas 6.12.): Münze für Münze in den eigenen Geldbeutel,
  // damit kann man überall bezahlen (Eis, Kleider, Patisserie ...). Spenden bleiben Spenden.
  const out = h('button', 'house-out', '<span class="house-pic">🐷➜👛</span>');
  out.appendChild(wordEl('hh.takeout', { cls: 'small' }));
  box.appendChild(out);
  const purse = h('div', 'house-coins'); box.appendChild(purse);
  const msg = h('div', 'house-msg'); box.appendChild(msg);
  const draw = () => {
    task.innerHTML = '';
    const done = H.saved >= g.save && H.gave >= g.give;
    if (done) task.appendChild(wordEl('hh.taskdone'));
    else task.innerHTML = `🐷 ${Math.min(H.saved, g.save)}/${g.save} &nbsp; 💝 ${Math.min(H.gave, g.give)}/${g.give}`;
    pigN.textContent = String(p.piggy || 0);
    out.classList.toggle('off', !(p.piggy > 0));
    giveN.textContent = String(p.donated || 0);
    purse.innerHTML = '';
    const n = houseCash(p);
    for (let i = 0; i < n; i++) purse.appendChild(h('span', 'house-coin', '★'));
    for (let i = 0; i < Math.min(p.coins || 0, 12); i++) purse.appendChild(h('span', 'house-coin own', '★'));
    msg.innerHTML = '';
    if (!H.got) msg.appendChild(wordEl('hh.first'));
  };
  const put = (where, el) => {
    if (wallet(p) <= 0) { sfx.boing(); say(t(H.got ? 'hh.empty' : 'hh.first')); return; }
    spend(app, 1);
    if (where === 'save') { p.piggy = (p.piggy || 0) + 1; H.saved++; sayQueue(String(p.piggy)); }
    else { p.donated = (p.donated || 0) + 1; H.gave++; sayQueue(t('hh.thanks')); }
    sfx.coin(1); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    const wasDone = H.done;
    if (!wasDone && H.saved >= g.save && H.gave >= g.give) {
      H.done = true; sfx.chime(); ui.confetti(pots, ['🐷', '💝', '⭐']);
      sayQueue(t('hh.taskdone'));
      planDone(app, 'save');
    }
    app.saveProfile();
    draw(); onChange?.();
  };
  onTap(pig, () => put('save', pig));
  onTap(out, () => {
    if (!(p.piggy > 0)) { sfx.boing(); say(t('hh.pigempty')); return; }
    p.piggy--; p.coins = (p.coins || 0) + 1;
    ui.setCoins(p.coins); sfx.coin(1); sayQueue(String(p.coins));
    out.classList.remove('hop'); void out.offsetWidth; out.classList.add('hop');
    app.saveProfile(); draw(); onChange?.();
  });
  onTap(give, () => put('give', give));
  draw();
  const hint = h('div', 'house-hint'); hint.appendChild(wordEl('hh.giveinfo', { cls: 'tiny' })); box.appendChild(hint);
  const hint2 = h('div', 'house-hint'); hint2.appendChild(wordEl('hh.pigout', { cls: 'tiny' })); box.appendChild(hint2);
  box.appendChild(ui.closeBtn());
  ui.openModal(box, 'center');
}
