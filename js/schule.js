// Die Schule: drei Tische zum Üben. Lesen (Wort lesen, Bild antippen), Rechnen
// und Tierwissen mit 10 Tierkarten. Ohne Noten und ohne Verlieren: Falsches wird
// nur freundlich wiederholt. Alle Texte selbst geschrieben.
import { openMusic } from './musik.js';
import { planDone } from './tagesplan.js';
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, iconSprite, pick, answerChoices } from './toy.js';
import { sfx, say, sayQueue, chat, chatQ } from './audio.js';
import { t, wordEl, getLang } from './i18n.js';
import { ShopRoom } from './markt.js';
import { openAtelier } from './atelier.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const plain = (s) => s.replace(/\|/g, '');
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Lesewörter: [Bild, deutsch, englisch, polnisch] mit Silbenstrichen
const WORDS_EASY = [
  ['🐱', 'Kat|ze', 'cat', 'kot'], ['🐶', 'Hund', 'dog', 'pies'], ['🐭', 'Maus', 'mouse', 'mysz'],
  ['⚽', 'Ball', 'ball', 'pił|ka'], ['🏠', 'Haus', 'house', 'dom'], ['☀️', 'Son|ne', 'sun', 'słoń|ce'],
  ['🌙', 'Mond', 'moon', 'księ|życ'], ['🌳', 'Baum', 'tree', 'drze|wo'], ['🚗', 'Au|to', 'car', 'au|to'],
  ['🐟', 'Fisch', 'fish', 'ry|ba'], ['🍎', 'Ap|fel', 'ap|ple', 'jabł|ko'], ['🌸', 'Blu|me', 'flow|er', 'kwiat'],
  ['📖', 'Buch', 'book', 'książ|ka'], ['🦆', 'En|te', 'duck', 'kacz|ka'], ['🐮', 'Kuh', 'cow', 'kro|wa'],
  ['🍌', 'Ba|na|ne', 'ba|na|na', 'ba|nan'], ['🎈', 'Bal|lon', 'bal|loon', 'ba|lon'], ['🐸', 'Frosch', 'frog', 'żab|ka'],
];
const WORDS_BIG = [
  ['🦋', 'Schmet|ter|ling', 'but|ter|fly', 'mo|tyl'], ['🍓', 'Erd|bee|re', 'straw|ber|ry', 'tru|skaw|ka'],
  ['🌈', 'Re|gen|bo|gen', 'rain|bow', 'tę|cza'], ['⛄', 'Schnee|mann', 'snow|man', 'bał|wan'],
  ['🐘', 'E|le|fant', 'el|e|phant', 'słoń'], ['🦒', 'Gi|raf|fe', 'gi|raffe', 'ży|ra|fa'],
  ['🐧', 'Pin|gu|in', 'pen|guin', 'pin|gwin'], ['🎃', 'Kür|bis', 'pump|kin', 'dy|nia'],
  ['🚲', 'Fahr|rad', 'bi|cy|cle', 'ro|wer'], ['🍦', 'Eis|wa|gen', 'ice cream', 'lo|dy'],
  ['🦔', 'I|gel', 'hedge|hog', 'jeż'], ['🧸', 'Ted|dy|bär', 'ted|dy bear', 'mi|sio'],
  ['🐢', 'Schild|krö|te', 'tur|tle', 'żółw'], ['🚂', 'Ei|sen|bahn', 'train', 'po|ciąg'],
];
WORDS_BIG[9][1] = 'Eis'; // ein Eis (kurz und eindeutig)

// Tierkarten: Bild, Name, Satz für Kinder, Wissenswertes für Eltern (selbst geschrieben)
const ANIMALS = {
  de: [
    ['🐱', 'Kat|ze', 'Die Kat|ze schnurrt, wenn sie sich wohl fühlt.', 'Katzen schlafen 12 bis 16 Stunden am Tag. Mit ihren Schnurrhaaren spüren sie, ob sie durch eine enge Lücke passen.'],
    ['🐶', 'Hund', 'Der Hund wedelt mit dem Schwanz, wenn er sich freut.', 'Hunde riechen viele tausend Mal besser als Menschen. Deshalb helfen sie bei der Suche nach Verschütteten.'],
    ['🐘', 'E|le|fant', 'Der E|le|fant trinkt mit dem Rüs|sel.', 'Elefanten sind die größten Landtiere. Ihr Rüssel hat rund 40.000 Muskeln und kann eine Erdnuss aufheben.'],
    ['🦒', 'Gi|raf|fe', 'Die Gi|raf|fe hat ei|nen lan|gen Hals.', 'Giraffen haben genauso viele Halswirbel wie wir: sieben. Jeder Wirbel ist nur viel länger.'],
    ['🐧', 'Pin|gu|in', 'Der Pin|gu|in kann nicht flie|gen, aber toll schwim|men.', 'Kaiserpinguin-Väter wärmen das Ei wochenlang auf ihren Füßen, mitten im antarktischen Winter.'],
    ['🦔', 'I|gel', 'Der I|gel hat vie|le Sta|cheln.', 'Ein Igel hat etwa 7.000 Stacheln. Im Winter hält er Winterschlaf und atmet dann nur wenige Male pro Minute.'],
    ['🦉', 'Eu|le', 'Die Eu|le ist in der Nacht wach.', 'Eulen können ihren Kopf sehr weit drehen, fast einmal nach hinten. Ihre Federn machen den Flug fast lautlos.'],
    ['🐬', 'Del|fin', 'Der Del|fin springt aus dem Was|ser.', 'Delfine sind Säugetiere und atmen Luft durch ein Loch oben auf dem Kopf. Sie rufen sich mit Pfiffen beim Namen.'],
    ['🦋', 'Schmet|ter|ling', 'Der Schmet|ter|ling war vor|her ei|ne Rau|pe.', 'Aus der Raupe wird in der Puppe ein Schmetterling. Viele Schmetterlinge schmecken mit ihren Füßen.'],
    ['🐝', 'Bie|ne', 'Die Bie|ne macht Ho|nig.', 'Für ein Glas Honig fliegen Bienen zusammen eine Strecke, die mehrmals um die Erde reicht. Sie tanzen, um sich Futterplätze zu zeigen.'],
  ],
  en: [
    ['🐱', 'Cat', 'The cat purrs when it is hap|py.', 'Cats sleep 12 to 16 hours a day. Their whiskers help them feel if they fit through a gap.'],
    ['🐶', 'Dog', 'The dog wags its tail when it is glad.', 'Dogs smell thousands of times better than people, so they help find people after avalanches.'],
    ['🐘', 'El|e|phant', 'The el|e|phant drinks with its trunk.', 'Elephants are the largest land animals. Their trunk has about 40,000 muscles and can pick up a peanut.'],
    ['🦒', 'Gi|raffe', 'The gi|raffe has a long neck.', 'Giraffes have seven neck bones, just like us. Each one is simply much longer.'],
    ['🐧', 'Pen|guin', 'The pen|guin can|not fly, but it swims well.', 'Emperor penguin fathers keep the egg warm on their feet for weeks in the Antarctic winter.'],
    ['🦔', 'Hedge|hog', 'The hedge|hog has lots of spines.', 'A hedgehog has about 7,000 spines. In winter it hibernates and breathes only a few times a minute.'],
    ['🦉', 'Owl', 'The owl is a|wake at night.', 'Owls can turn their heads very far, almost all the way round. Their feathers make their flight nearly silent.'],
    ['🐬', 'Dol|phin', 'The dol|phin jumps out of the wa|ter.', 'Dolphins are mammals and breathe air through a hole on top of their head. They call each other by whistles.'],
    ['🦋', 'But|ter|fly', 'The but|ter|fly was a cat|er|pil|lar be|fore.', 'Inside the chrysalis the caterpillar turns into a butterfly. Many butterflies taste with their feet.'],
    ['🐝', 'Bee', 'The bee makes hon|ey.', 'For one jar of honey, bees together fly a distance several times around the Earth. They dance to show each other where food is.'],
  ],
  pl: [
    ['🐱', 'Kot', 'Kot mru|czy, gdy jest za|do|wo|lo|ny.', 'Koty śpią od 12 do 16 godzin dziennie. Wąsy pomagają im wyczuć, czy zmieszczą się w szczelinie.'],
    ['🐶', 'Pies', 'Pies ma|cha o|go|nem, gdy się cie|szy.', 'Psy mają węch tysiące razy lepszy niż ludzie, dlatego pomagają szukać zasypanych osób.'],
    ['🐘', 'Słoń', 'Słoń pi|je trą|bą.', 'Słonie to największe zwierzęta lądowe. Trąba ma około 40 000 mięśni i potrafi podnieść orzeszek.'],
    ['🦒', 'Ży|ra|fa', 'Ży|ra|fa ma dłu|gą szy|ję.', 'Żyrafy mają siedem kręgów szyjnych, tak jak my. Każdy jest po prostu dużo dłuższy.'],
    ['🐧', 'Pin|gwin', 'Pin|gwin nie la|ta, ale świet|nie pły|wa.', 'Ojcowie pingwinów cesarskich ogrzewają jajo na stopach przez wiele tygodni w czasie antarktycznej zimy.'],
    ['🦔', 'Jeż', 'Jeż ma du|żo kol|ców.', 'Jeż ma około 7000 kolców. Zimą zapada w sen zimowy i oddycha tylko kilka razy na minutę.'],
    ['🦉', 'So|wa', 'So|wa nie śpi w no|cy.', 'Sowy mogą obrócić głowę bardzo daleko, prawie do tyłu. Ich pióra sprawiają, że latają prawie bezgłośnie.'],
    ['🐬', 'Del|fin', 'Del|fin wy|ska|ku|je z wo|dy.', 'Delfiny to ssaki i oddychają powietrzem przez otwór na czubku głowy. Wołają się nawzajem gwizdami.'],
    ['🦋', 'Mo|tyl', 'Mo|tyl był wcze|śniej gą|sie|ni|cą.', 'W poczwarce gąsienica zamienia się w motyla. Wiele motyli smakuje nóżkami.'],
    ['🐝', 'Psz|czo|ła', 'Psz|czo|ła ro|bi miód.', 'Na jeden słoik miodu pszczoły razem przelatują dystans kilka razy dookoła Ziemi. Tańczą, by pokazać sobie, gdzie jest jedzenie.'],
  ],
};
const LI = { de: 1, en: 2, pl: 3 };
const GOAL = 5;   // nach 5 richtigen Antworten gibt es einmal pro Besuch einen Stern

const DESKS = {
  read: { x: -5.8, z: -0.6, icon: '📖', color: '#ff8fb8' },
  math: { x: -1.9, z: -0.6, icon: '➕', color: '#8cc8f0' },
  animals: { x: 2.0, z: -0.6, icon: '🐾', color: '#a9d98a' },
  paint: { x: 5.9, z: -0.6, icon: '🎨', color: '#ffd23f' },
};
const MUSIC = { x: 5.6, z: 3.6, icon: '🎵' };   // Musikecke vorne rechts: Klavier und Trommel

export class Schule extends ShopRoom {
  constructor(app) {
    super(app, { tiles: ['#f7f1e3', '#ece3cf'], accent: '#3c8ce8', street: 'school' });
  }

  build() {
    const s = this.scene;
    // große Tafel an der Rückwand
    s.add(at(rbox(8, 3, 0.2, '#8a5a3a', 0.05), 0, 3.2, -5.85));
    s.add(at(rbox(7.6, 2.6, 0.1, '#2f5d4a', 0.03), 0, 3.2, -5.72));
    const chalk = iconSprite('🔤', 1.0); at(chalk, -2.2, 3.4, -5.6); s.add(chalk);
    const nums = iconSprite('🔢', 1.0); at(nums, 0, 3.4, -5.6); s.add(nums);
    const paw = iconSprite('🐾', 1.0); at(paw, 2.2, 3.4, -5.6); s.add(paw);
    // Lehrerpult mit Apfel
    s.add(at(rbox(2.6, 1.0, 1.2, '#c98b4a', 0.08), 6.0, 0.5, -4.4));
    s.add(at(sphere(0.2, '#e8463c'), 6.4, 1.2, -4.4));
    this.grid.blockRect(4.7, -5.0, 7.3, -3.8, 0.3);
    this.seller = staffPlaceholder();
    this.seller.position.set(6.0, 0, -5.4);
    s.add(this.seller.group);
    // drei Übungstische mit Stühlen
    for (const [id, d] of Object.entries(DESKS)) {
      const g = new THREE.Group(); at(g, d.x, 0, d.z); s.add(g);
      g.add(at(rbox(2.6, 0.12, 1.4, d.color, 0.05), 0, 1.0, 0));
      for (const [dx, dz] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]]) g.add(at(cyl(0.06, 0.06, 1.0, '#9aa2b0', 6), dx, 0.5, dz));
      const ic = iconSprite(d.icon, 0.8); at(ic, 0, 1.6, 0); g.add(ic);
      for (const dx of [-0.6, 0.6]) {
        g.add(at(rbox(0.6, 0.08, 0.6, '#3c8ce8', 0.03), dx, 0.6, 1.2));
        g.add(at(rbox(0.6, 0.6, 0.08, '#3c8ce8', 0.03), dx, 0.9, 1.5));
      }
      g.traverse(o => { if (o.isMesh) { o.userData.station = id; o.castShadow = true; } });
      this.grid.blockRect(d.x - 1.4, d.z - 0.8, d.x + 1.4, d.z + 0.8, 0.2);
    }
    // Musikecke: kleines Klavier mit bunten Tasten und eine Trommel
    const mu = new THREE.Group(); at(mu, MUSIC.x, 0, MUSIC.z); s.add(mu);
    mu.add(at(rbox(2.4, 1.0, 0.9, '#3b2f2a', 0.08), 0, 0.5, 0));
    mu.add(at(rbox(2.4, 0.9, 0.3, '#3b2f2a', 0.06), 0, 1.4, -0.35));
    ['#e8463c', '#ff8f3c', '#ffd23f', '#45b860', '#3cc8c8', '#3c8ce8', '#9a7ec8', '#ff5d8f'].forEach((c, i) => mu.add(at(rbox(0.26, 0.08, 0.5, c, 0.02), -0.95 + i * 0.27, 1.04, 0.15)));
    mu.add(at(cyl(0.45, 0.45, 0.6, '#e8463c', 18), 1.9, 0.3, 0.2));
    mu.add(at(cyl(0.46, 0.46, 0.05, '#f6f1e6', 18), 1.9, 0.62, 0.2));
    const mic = iconSprite(MUSIC.icon, 0.8); at(mic, 0, 2.3, -0.3); mu.add(mic);
    mu.traverse(o => { if (o.isMesh) { o.userData.station = 'music'; o.castShadow = true; } });
    this.grid.blockRect(MUSIC.x - 1.4, MUSIC.z - 0.6, MUSIC.x + 2.5, MUSIC.z + 0.7, 0.2);
    // Bücherregal und Weltkugel
    s.add(at(rbox(1.0, 2.4, 3, '#c98b4a', 0.05), -8.3, 1.2, -3.5));
    ['#e8463c', '#3c8ce8', '#ffd23f', '#45b860', '#9a7ec8'].forEach((c, i) => s.add(at(rbox(0.5, 0.6, 0.3, c, 0.03), -8.0, 0.5 + (i % 3) * 0.7, -4.6 + i * 0.5)));
    this.grid.blockRect(-8.9, -5.0, -7.7, -2.0, 0.2);
    s.add(at(cyl(0.08, 0.2, 0.8, '#8a5a3a', 8), -6.6, 0.4, -5.2));
    s.add(at(sphere(0.45, '#3c8ce8'), -6.6, 1.2, -5.2));
    s.add(at(sphere(0.2, '#45b860'), -6.35, 1.35, -4.9));
  }

  enter() {
    const app = this.app;
    this.refreshStaff('seller');
    this.enterRoom();
    this.stars = {};
    for (const [id, d] of Object.entries(DESKS)) {
      const a = new THREE.Object3D(); a.position.set(d.x, id === 'math' || id === 'paint' ? 3.1 : 2.5, d.z); this.scene.add(a);
      this.labels.push(app.labels.add(app.ui.signLabel(d.icon, 'sc.' + id, () => this.goDesk(id)), a));
    }
    const ma = new THREE.Object3D(); ma.position.set(MUSIC.x, 3.0, MUSIC.z); this.scene.add(ma);
    this.labels.push(app.labels.add(app.ui.signLabel(MUSIC.icon, 'sc.music', () => this.goDesk('music')), ma));
    setTimeout(() => { if (this.app.current === this) { this.seller.wave(1.2); chat(t('sc.hello')); } }, 500);
  }

  exit() { this.exitRoom(); }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (ud.station) return this.goDesk(ud.station);
    if (ud.exit) return this.goExit();
    this.floorTap(hit);
  }

  goDesk(id) {
    sfx.tap();
    if (id === 'music') {
      this.walk(MUSIC.x, MUSIC.z + 1.4, () => {
        this.party.leader.faceTowards(MUSIC.x, MUSIC.z);
        openMusic(this.app, (inst) => {
          const p = this.app.profile;
          if (this.stars['music.' + inst]) return;
          this.stars['music.' + inst] = true;
          p.coins += 1; this.app.ui.setCoins(p.coins); this.app.ui.flyCoins(1); this.app.saveProfile();
          chatQ(t('pg.great') + ' ' + t('pg.star'));
        });
      });
      return;
    }
    const d = DESKS[id];
    this.walk(d.x - 0.6, d.z + 1.9, () => {
      this.party.leader.faceTowards(d.x, d.z);
      if (id === 'read') this.openRead();
      else if (id === 'math') this.openMath();
      else if (id === 'paint') openAtelier(this.app);
      else this.openAnimals();
    });
  }

  // ---------- gemeinsame Teile ----------
  panel(id) {
    const box = h('div', 'panel school-panel');
    const head = h('div', 'sc-head');
    head.innerHTML = `<span class="sc-icon">${DESKS[id].icon}</span>`;
    head.appendChild(wordEl('sc.' + id, { cls: 'small' }));
    this.scoreEl = h('div', 'sc-score');
    head.appendChild(this.scoreEl);
    box.appendChild(head);
    const body = h('div', 'sc-body');
    box.appendChild(body);
    const done = h('button', 'big-btn play sc-done', '✔ ');
    done.appendChild(wordEl('cs.done', { cls: 'small' }));
    onTap(done, () => { sfx.pop(); this.app.ui.closeModal(); });
    box.appendChild(done);
    box.appendChild(this.app.ui.closeBtn());
    this.app.ui.openModal(box, 'full');
    this.right = 0; this.showScore();
    return body;
  }

  showScore() { this.scoreEl.textContent = '⭐'.repeat(Math.min(this.right, GOAL)) + '☆'.repeat(Math.max(0, GOAL - this.right)); }

  correct(id, el) {
    sfx.chime();
    this.app.ui.confetti(el, ['⭐', '✨', '💖']);
    this.right++; this.showScore();
    if (this.right === GOAL) {
      planDone(this.app, 'school');
      const p = this.app.profile;
      if (!this.stars[id]) {
        this.stars[id] = true;
        p.coins += 1; this.app.ui.setCoins(p.coins); this.app.ui.flyCoins(1); this.app.saveProfile();
        chatQ(t('pg.great') + ' ' + t('pg.star'));
      } else chatQ(t('pg.great'));
    }
  }

  // ---------- Lesen: Wort lesen, passendes Bild antippen ----------
  openRead() {
    const body = this.panel('read');
    const big = this.app.profile.level === 'big';
    const li = LI[getLang()] || 1;
    let last = null;
    const round = () => {
      body.innerHTML = '';
      const pool = big ? WORDS_BIG.concat(WORDS_EASY) : WORDS_EASY;
      let w; do { w = pick(big ? WORDS_BIG : WORDS_EASY); } while (w === last); last = w;
      const word = h('div', 'sc-word');
      word.appendChild(wordEl(w[li], { isKey: false }));
      body.appendChild(word);
      const others = shuffle(pool.filter(x => x !== w && x[0] !== w[0])).slice(0, 2);
      const row = h('div', 'choices sc-pics');
      let done = false;   // jede Runde zählt nur einmal
      shuffle([w, ...others]).forEach(c => {
        const b = h('button', 'choice pic', c[0]);
        onTap(b, () => {
          if (done) return;
          if (c === w) { done = true; b.classList.add('right'); this.correct('read', b); say(plain(w[li])); setTimeout(round, 1600); }
          else { sfx.boing(); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); chat(plain(c[li]) + '? ' + t('sc.again')); }
        });
        row.appendChild(b);
      });
      body.appendChild(row);
      sayQueue(t('sc.readq'));
    };
    round();
  }

  // ---------- Rechnen: mit Bildern zum Abzählen ----------
  openMath() {
    const body = this.panel('math');
    const big = this.app.profile.level === 'big';
    const round = () => {
      body.innerHTML = '';
      const icon = pick(['🍎', '🐟', '⭐', '🧶', '🍪', '🐱']);
      let a, b, op = '+';
      if (big) {
        if (Math.random() < 0.4) { op = '−'; a = 3 + Math.floor(Math.random() * 7); b = 1 + Math.floor(Math.random() * (a - 1)); }
        else { a = 1 + Math.floor(Math.random() * 6); b = 1 + Math.floor(Math.random() * (10 - a)); }
      } else { a = 1 + Math.floor(Math.random() * 3); b = 1 + Math.floor(Math.random() * (5 - a)); }
      const res = op === '+' ? a + b : a - b;
      const pics = h('div', 'sc-math');
      const grp = (n, cross = 0) => { const g = h('div', 'sc-grp'); for (let i = 0; i < n; i++) g.appendChild(h('span', i >= n - cross ? 'gone' : '', icon)); return g; };
      if (op === '+') { pics.append(grp(a), h('span', 'sc-op', '+'), grp(b)); }
      else pics.append(grp(a, b));
      body.appendChild(pics);
      body.appendChild(h('div', 'sum step', `${a} ${op} ${b} = ?`));
      const row = h('div', 'choices');
      let done = false;   // jede Runde zählt nur einmal
      answerChoices(res).forEach(n => {
        const btn = h('button', 'choice', String(n));
        onTap(btn, () => {
          if (done) return;
          if (n === res) {
            done = true;
            btn.classList.add('right'); this.correct('math', btn);
            say(`${a} ${op === '+' ? t('sc.plus') : t('sc.minus')} ${b} ${t('sc.is')} ${res}`);
            setTimeout(round, 2000);
          } else { sfx.boing(); btn.classList.remove('hop'); void btn.offsetWidth; btn.classList.add('hop'); chat(t('sc.count')); }
        });
        row.appendChild(btn);
      });
      body.appendChild(row);
    };
    round();
  }

  // ---------- Tierwissen: 10 Karten ----------
  openAnimals() {
    const body = this.panel('animals');
    this.scoreEl.textContent = '';
    const list = ANIMALS[getLang()] || ANIMALS.de;
    const grid = () => {
      body.innerHTML = '';
      const g = h('div', 'sc-cards');
      list.forEach((a, i) => {
        const c = h('button', 'sc-card', `<span class="sc-emoji">${a[0]}</span>`);
        c.appendChild(wordEl(a[1], { isKey: false, cls: 'small' }));
        onTap(c, () => card(i));
        g.appendChild(c);
      });
      body.appendChild(g);
    };
    const card = (i) => {
      const a = list[i];
      body.innerHTML = '';
      const big = h('div', 'sc-animal');
      big.appendChild(h('div', 'sc-emoji big', a[0]));
      big.appendChild(wordEl(a[1], { isKey: false }));
      const kid = h('div', 'sc-kid'); kid.appendChild(wordEl(a[2], { isKey: false, cls: 'small' })); big.appendChild(kid);
      const parent = h('div', 'sc-parent');
      const pt = h('div', 'sc-ptitle'); pt.appendChild(wordEl('sc.parents', { cls: 'tiny' })); parent.appendChild(pt);
      parent.appendChild(h('div', 'sc-ptext', a[3]));
      const read = h('button', 'seg-btn sc-readp', '🔊');
      onTap(read, () => say(a[3]));
      parent.appendChild(read);
      big.appendChild(parent);
      const nav = h('div', 'sc-nav');
      const back = h('button', 'big-btn', '◀ ');
      back.appendChild(wordEl('sc.cards', { cls: 'small' }));
      onTap(back, () => { sfx.tap(); grid(); });
      const next = h('button', 'big-btn', '▶');
      onTap(next, () => { sfx.tap(); card((i + 1) % list.length); });
      nav.append(back, next);
      big.appendChild(nav);
      body.appendChild(big);
      sfx.pop();
      say(plain(a[1]) + '. ' + plain(a[2]));
    };
    grid();
  }

  update(dt, time) {
    this.seller.update(dt, time);
    this.updateRoom(dt, time, null);
  }
}

// Platzhalter bis zum ersten Betreten (dann kommt eine wechselnde Lehrkraft)
import { Person } from './people.js';
function staffPlaceholder() { return new Person({ look: 'woman', age: 'adult' }); }
