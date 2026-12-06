// Zuhause: eine Wohnung auf einem Stockwerk, die Zimmer liegen um einen Flur.
// Biscat und Eva wohnen hier, die eigene Familie auch (bis zu 10 Personen).
// Bad mit Schaum, Küche (Katzenfutter), Kinder- und Elternschlafzimmer (Tag beenden),
// Wohnzimmer (Klavier, Bücher), Esszimmer (Tisch decken), Spielzimmer (Bauklötze, Memory).
// Grundregel: nirgends nackte Figuren. Wer badet, behält alles an und steckt im Schaum.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, pick, rand, iconSprite } from './toy.js';
import { Cat, coatFor } from './cats.js';
import { CAT_NAMES } from './data.js';
import { Person } from './people.js';
import { randomColors } from './familie.js';
import { sfx, say, sayQueue, sayLines, stopSpeech, playNote, chat, chatQ } from './audio.js';
import { t, raw, wordEl, getLang } from './i18n.js';
import { SportHall } from './sport.js';
import { openMusic } from './musik.js';
import { openReading } from './leseecke.js';
import { openTracing } from './nachfahren.js';
import { ensurePlan, planButton, planDone, openPlan } from './tagesplan.js';
import { openHouseMoney, openPiggy, houseToday } from './haushalt.js';
import { FIGURES } from './data.js';

function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function onTap(el, fn) { el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); }
const ease = (k) => k * k * (3 - 2 * k);

export const FAMILY_MAX = 10;
// Wer in der Familie sein kann: Mama, Papa, Mädchen, Junge, Baby (auch zwei Mamas oder zwei Papas)
export const ROLES = [
  { id: 'mama', look: 'woman', age: 'adult', icon: '👩' },
  { id: 'papa', look: 'man', age: 'adult', icon: '👨' },
  { id: 'girl', look: 'girl', age: 'child', icon: '👧' },
  { id: 'boy', look: 'boy', age: 'child', icon: '👦' },
  { id: 'baby', look: 'girl', age: 'child', icon: '👶', baby: true },
];

const WALL_H = 1.0, WALL_T = 0.16, WALL_C = '#fbf7ee';

// Die Wohnung ist doppelt so groß wie ein Laden-Raum (jedes Zimmer etwa doppelte Fläche),
// der Flur ist ein Rechteck quer durch die Wohnung, die Tür geht in den Flur.
// Die Einrichtung ist unten noch in den alten Laden-Maßen beschrieben und wird mit M() umgerechnet:
// Möbel an einer Wand bleiben an der Wand, Möbel in der Mitte wandern mit in die Mitte.
// Neuer Grundriss (Lukas 6.12.): breiter Flur in der Mitte (10 x 8), alle Zimmer und der Eingang
// liegen außen herum und haben eine Tür zum Flur; vorne am Esszimmer ein kleiner Balkon.
// Die Einrichtung wird erst mit M0() auf die alte große Wohnung und dann mit L() in die neuen Zimmer gesetzt.
export const HOME = { x0: -17, x1: 17, z0: -11, z1: 11 };
const OLD_HOME_X0 = -12.8;
// [alte Fläche (nach M0), neue Fläche] je Zimmer: x0, x1, z0, z1
const ROOMS = [
  { id: 'bath', o: [-12.8, -6.4, -8.3, -1.5], n: [-17, -3, -11, -4], c: '#e6f3f8' },
  { id: 'kids', o: [-6.4, 0, -8.3, -1.5], n: [-3, 3, -11, -4], c: '#fbe3ea' },
  { id: 'parents', o: [6.4, 12.8, -8.3, -1.5], n: [3, 17, -11, -4], c: '#ece6f6' },
  { id: 'kitchen', o: [0, 6.4, -8.3, -1.5], n: [5, 17, -4, 4], c: '#f4f1e8' },
  { id: 'entry', o: [-12.8, -6.4, -1.5, 1.5], n: [-17, -5, -4, 4], c: '#efe4d2' },
  { id: 'hall', o: [-6.4, 12.8, -1.5, 1.5], n: [-5, 5, -4, 4], c: '#f3e6cf' },
  { id: 'living', o: [-12.8, 0, 1.5, 8.3], n: [-17, -3, 4, 11], c: '#e9f2e4' },
  { id: 'dining', o: [0, 6.4, 1.5, 8.3], n: [-3, 3, 4, 9], c: '#f6ead8' },
  { id: 'play', o: [6.4, 12.8, 1.5, 8.3], n: [3, 17, 4, 11], c: '#fff4c9' },
];
const BALCONY = { x0: -3, x1: 3, z0: 9, z1: 11 };
// Einen Wert aus einer alten Strecke in eine neue setzen: nah an der Wand bleibt es an der Wand, in der Mitte bleibt es in der Mitte
function anchor(v, a, b, A, B) {
  const c = (a + b) / 2, half = (b - a) / 2, d = v - c, k = (B - A) / (b - a);
  let r;
  if (Math.abs(d) < half * 0.3) r = (A + B) / 2 + d * Math.min(1, k);
  else r = d < 0 ? A + (v - a) : B - (b - v);
  return Math.max(A + 0.15, Math.min(B - 0.15, r));
}
function L(x, z) {
  let best = ROOMS[0], bd = Infinity;
  for (const r of ROOMS) {
    const [x0, x1, z0, z1] = r.o;
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
    const d = dx + dz;
    if (d < bd) { bd = d; best = r; }
  }
  const [x0, x1, z0, z1] = best.o, [X0, X1, Z0, Z1] = best.n;
  return [anchor(x, x0, x1, X0, X1), anchor(z, z0, z1, Z0, Z1)];
}
// Punkte, die schon in den Maßen der alten großen Wohnung stehen (Flur, Tür), in den neuen Grundriss setzen
const Q = (dx, z) => L(OLD_HOME_X0 + dx, z);
const OLD_X = [-9, -4.5, 0, 4.5, 9], NEW_X = [-12.8, -6.4, 0, 6.4, 12.8];
const OLD_Z = [-6, -1.2, 1.2, 6], NEW_Z = [-8.3, -1.5, 1.5, 8.3];
function remap(v, from, to) {
  let i = 0; while (i < from.length - 2 && v > from[i + 1]) i++;
  const a = from[i], b = from[i + 1], A = to[i], B = to[i + 1];
  const c = (a + b) / 2, half = (b - a) / 2, d = v - c;
  if (Math.abs(d) < half * 0.3) return (A + B) / 2 + d * (B - A) / (b - a);
  return d < 0 ? A + (v - a) : B - (b - v);
}
const M0 = (x, z) => [remap(x, OLD_X, NEW_X), remap(z, OLD_Z, NEW_Z)];
const M = (x, z) => L(...M0(x, z));
const shift = (x, z) => { const [a, b] = M(x, z); return [a - x, b - z]; };
const MP = (o) => { const [x, z] = M(o.x, o.z); o.x = x; o.z = z; return o; };
const TUB = { x: -7.2, z: -4.5 };
const BED = { x: -3.3, z: -4.7 };          // Kinderbett (ein zweites daneben)
const BIGBED = { x: 7.0, z: -4.5 };
const CRIB = { x: 5.3, z: -5.1 };
const BOWLS = [[0.9, -2.9], [1.6, -2.9]];
const TABLE = { x: 2.25, z: 3.9, w: 2.8, d: 1.3 };
const TOWER = { x: 7.0, z: 3.4 };
const PIANO = { x: -0.55, z: 2.9 };
const BOOKS = { x: -2.4, z: 5.5 };
const DESK = { x: -0.5, z: -3.4 };
const FAMWALL = { x: -6.6, z: 5.5 };
const SEATS = (() => {
  const out = [];
  for (const dz of [-1, 1]) for (const dx of [-1.05, -0.35, 0.35, 1.05]) out.push([TABLE.x + dx, TABLE.z + dz * 1.05, dz < 0 ? 0 : Math.PI]);
  out.push([TABLE.x - 1.75, TABLE.z, Math.PI / 2], [TABLE.x + 1.75, TABLE.z, -Math.PI / 2]);
  return out;
})();
// Wo die Familie herumsteht, wenn man nach Hause kommt
const IDLE_SPOTS = [[-2.6, 3.4], [1.2, 2.4], [3.4, 2.4], [5.6, 4.8], [2.6, -3.6], [-1.6, -0.1], [3.6, 0.2], [-6.8, 2.0], [6.4, -2.6], [-2.8, -2.6]];
const BLOCK_COLS = [
  { id: 'red', c: '#e8463c', icon: '🟥' }, { id: 'blue', c: '#3c8ce8', icon: '🟦' },
  { id: 'yellow', c: '#ffc93c', icon: '🟨' }, { id: 'green', c: '#45b860', icon: '🟩' },
];
// unveränderliche Kopie aller alten Maße, damit ein zweites Bauen nicht doppelt umrechnet
const ORIG = JSON.stringify({ TUB, BED, BIGBED, CRIB, TABLE, TOWER, PIANO, BOOKS, DESK, FAMWALL, BOWLS, SEATS, IDLE_SPOTS });
function restoreOld() {
  const o = JSON.parse(ORIG);
  for (const [k, v] of Object.entries({ TUB, BED, BIGBED, CRIB, TABLE, TOWER, PIANO, BOOKS, DESK, FAMWALL })) Object.assign(v, o[k]);
  for (const [arr, src] of [[BOWLS, o.BOWLS], [SEATS, o.SEATS], [IDLE_SPOTS, o.IDLE_SPOTS]]) arr.forEach((p, i) => { p[0] = src[i][0]; p[1] = src[i][1]; });
}
const O = { TUB: { ...TUB }, BED: { ...BED }, BIGBED: { ...BIGBED }, CRIB: { ...CRIB }, TABLE: { ...TABLE }, TOWER: { ...TOWER } };   // alte Maße
const xyz = (x, y, z) => { const [a, b] = M(x, z); return [a, y, b]; };
const xyQ = (dx, y, z) => { const [a, b] = Q(dx, z); return [a, y, b]; };
const MEMO = ['🐱', '🐶', '🐰', '🦆', '🐻', '🦊'];

// Gute-Nacht-Geschichten: selbst geschrieben für dieses Spiel
const STORIES = {
  de: [
    ['Der Mond und die Katze', 'Der Mond schaut durchs Fenster.', 'Biscat liegt auf dem Teppich und blinzelt.', 'Der Mond sagt leise: Gute Nacht, kleine Katze.', 'Biscat schnurrt, rollt sich ein und schläft.'],
    ['Eva zählt Sterne', 'Eva sitzt auf der Fensterbank.', 'Sie zählt die Sterne: eins, zwei, drei.', 'Bei vier gähnt sie ganz groß.', 'Bei fünf sind ihre Augen schon zu.'],
    ['Das müde Schaf', 'Auf der Wiese steht ein kleines Schaf.', 'Es hat den ganzen Tag gespielt.', 'Jetzt kuschelt es sich ins weiche Gras.', 'Die Grillen singen ein leises Lied. Schlaf gut, Schaf.'],
    ['Der Teddy wacht', 'Der Teddy sitzt am Bett.', 'Er passt auf, dass alles ruhig ist.', 'Draußen fährt das letzte Auto nach Hause.', 'Alles ist still. Der Teddy lächelt.'],
    ['Die kleine Wolke', 'Eine kleine Wolke fliegt über die Stadt.', 'Sie sieht das Café, den Spielplatz und die Schule.', 'Überall gehen die Lichter aus.', 'Da legt sich die Wolke auf den Berg und schläft.'],
  ],
  en: [
    ['The moon and the cat', 'The moon looks through the window.', 'Biscat lies on the rug and blinks.', 'The moon says softly: good night, little cat.', 'Biscat purrs, curls up and sleeps.'],
    ['Eva counts stars', 'Eva sits on the window sill.', 'She counts the stars: one, two, three.', 'At four she yawns a big yawn.', 'At five her eyes are already closed.'],
    ['The sleepy sheep', 'A little sheep stands in the meadow.', 'It played all day long.', 'Now it snuggles into the soft grass.', 'The crickets sing a quiet song. Sleep well, sheep.'],
  ],
  pl: [
    ['Księżyc i kot', 'Księżyc patrzy przez okno.', 'Biscat leży na dywanie i mruga.', 'Księżyc mówi cicho: dobranoc, mały kotku.', 'Biscat mruczy, zwija się i zasypia.'],
    ['Ewa liczy gwiazdy', 'Ewa siedzi na parapecie.', 'Liczy gwiazdy: jeden, dwa, trzy.', 'Przy czterech bardzo ziewa.', 'Przy pięciu oczy ma już zamknięte.'],
    ['Śpiąca owieczka', 'Na łące stoi mała owieczka.', 'Bawiła się cały dzień.', 'Teraz wtula się w miękką trawę.', 'Świerszcze śpiewają cichą piosenkę. Śpij dobrze, owieczko.'],
  ],
  es: [
    ['La luna y el gato', 'La luna mira por la ventana.', 'Biscat está en la alfombra y parpadea.', 'La luna dice bajito: buenas noches, gatito.', 'Biscat ronronea, se hace una bola y se duerme.'],
    ['Eva cuenta estrellas', 'Eva está sentada en la ventana.', 'Cuenta las estrellas: una, dos, tres.', 'Con la cuarta bosteza muy grande.', 'Con la quinta ya tiene los ojos cerrados.'],
    ['La oveja cansada', 'En el prado hay una ovejita.', 'Ha jugado todo el día.', 'Ahora se acurruca en la hierba blandita.', 'Los grillos cantan una canción suave. Que duermas bien, ovejita.'],
    ['El osito vigila', 'El osito está sentado junto a la cama.', 'Vigila que todo esté tranquilo.', 'Fuera, el último coche vuelve a casa.', 'Todo está en silencio. El osito sonríe.'],
    ['La nubecita', 'Una nubecita vuela sobre la ciudad.', 'Ve el café, el parque infantil y el cole.', 'Por todas partes se apagan las luces.', 'Entonces la nube se tumba en la montaña y se duerme.'],
  ],
  fr: [
    ['La lune et le chat', 'La lune regarde par la fenêtre.', 'Biscat est couché sur le tapis et cligne des yeux.', 'La lune dit tout bas : bonne nuit, petit chat.', 'Biscat ronronne, se met en boule et s’endort.'],
    ['Eva compte les étoiles', 'Eva est assise sur le rebord de la fenêtre.', 'Elle compte les étoiles : une, deux, trois.', 'À quatre, elle bâille très fort.', 'À cinq, ses yeux sont déjà fermés.'],
    ['Le mouton fatigué', 'Dans le pré, il y a un petit mouton.', 'Il a joué toute la journée.', 'Maintenant, il se blottit dans l’herbe douce.', 'Les grillons chantent tout doucement. Dors bien, petit mouton.'],
    ['Le nounours veille', 'Le nounours est assis près du lit.', 'Il veille à ce que tout soit calme.', 'Dehors, la dernière voiture rentre à la maison.', 'Tout est silencieux. Le nounours sourit.'],
    ['Le petit nuage', 'Un petit nuage vole au-dessus de la ville.', 'Il voit le café, l’aire de jeux et l’école.', 'Partout, les lumières s’éteignent.', 'Alors le nuage se pose sur la montagne et s’endort.'],
  ],
};

export function familyCount(app) {
  const fig = FIGURES.find(f => f.id === app.profile?.figure);
  return (fig ? fig.members.length : 1) + (app.profile?.family || []).length;
}

// Eine Figur aus der Familie bauen (Babys sind ganz klein und sitzen)
export function familyPerson(m) {
  const role = ROLES.find(r => r.id === m.role) || ROLES[0];
  const look = role.baby ? (m.look || 'girl') : role.look;
  const p = new Person({ look, age: role.age, colors: m.colors || null });
  if (role.baby) { p.scale = 0.42; p.body.scale.setScalar(0.42); p.baby = true; }
  p.member = m;
  return p;
}

export class Zuhause extends SportHall {
  constructor(app) {
    super(app, { tiles: ['#f1e3cc', '#e8d6ba'], accent: '#c98b5a', street: 'home', room: HOME, doorZ: 0 });
    this.prefix = 'ho.';
    this.helloKey = 'ho.hello';
    this.stations = {
      bath: { spot: [O.TUB.x + 0.2, -2.6], watch: [-5.8, -2.2], buttons: () => [{ id: 'foam', key: 'ho.foam', html: '🫧 ' }, { id: 'duck', html: '🦆' }, { id: 'boat', html: '⛵' }] },
      kitchen: { spot: [2.4, -2.6], watch: [3.4, -2.0], buttons: () => [{ id: 'food', key: 'ho.food', html: '🥣 ' }] },
      bed: { spot: [O.BED.x + 1.1, -2.6], watch: [-1.0, -2.2], buttons: () => [{ id: 'teeth', key: 'ho.teeth', html: '🪥 ' }] },
      bigbed: { spot: [O.BIGBED.x - 0.2, -2.4], watch: [5.6, -2.2], buttons: () => [{ id: 'teeth', key: 'ho.teeth', html: '🪥 ' }] },
      table: { spot: [O.TABLE.x, 1.9], watch: [0.8, 1.9], buttons: () => [{ id: 'plate', key: 'ho.plate', html: '🍽️ ' }] },
      blocks: { spot: [O.TOWER.x - 1.0, O.TOWER.z], watch: [5.4, 2.4], buttons: () => BLOCK_COLS.map(b => ({ id: b.id, html: b.icon, cls: 'sp-hold' })) },
      memory: { spot: [8.0, 4.4], watch: [6.8, 5.2], buttons: () => [{ id: 'open', key: 'ho.memory', html: '🃏 ' }, { id: 'puzzle', key: 'ho.puzzle', html: '🧩 ' }] },
      baby: { spot: [O.CRIB.x + 0.3, -3.4], watch: [6.4, -2.4], buttons: () => [{ id: 'bottle', key: 'ho.bottle', html: '🍼 ' }] },
    };
    // Stellen in alten Maßen beschrieben: auf die große Wohnung umrechnen
    for (const st of Object.values(this.stations)) { st.spot = M(...st.spot); st.watch = M(...st.watch); }
  }

  goal() { return 1; }

  // ---------- Wohnung bauen ----------
  build() {
    const s = this.scene;
    this.floors();
    this.walls();
    // ab hier alte Maße: nachher alles auf die große Wohnung umrechnen
    const n0 = s.children.length, grid = this.grid;
    this.grid = {
      blockRect: (x0, z0, x1, z1, pad) => { const [cx, cz] = M((x0 + x1) / 2, (z0 + z1) / 2); grid.blockRect(cx - (x1 - x0) / 2, cz - (z1 - z0) / 2, cx + (x1 - x0) / 2, cz + (z1 - z0) / 2, pad); },
      blockCircle: (x, z, r) => { const [cx, cz] = M(x, z); grid.blockCircle(cx, cz, r); },
    };
    // jedes Bauen beginnt wieder mit den alten Maßen (die Wohnung wird z. B. nach Sprachwechsel neu gebaut)
    restoreOld();
    this.moved = new Map();   // Objekte, die als Gruppe gemeinsam verschoben werden (Küchenzeile, Stühle …)
    this.buildOld();
    this.grid = grid;
    for (const o of s.children.slice(n0)) {
      const d = this.moved.get(o);
      if (d) { o.position.x += d[0]; o.position.z += d[1]; continue; }
      const [x, z] = M(o.position.x, o.position.z); o.position.x = x; o.position.z = z;
    }
    const bd = this.bowlShift; this.bowls.forEach(b => { b.x += bd[0]; b.z += bd[1]; });
    {
      [TUB, BED, BIGBED, CRIB, TABLE, TOWER, PIANO, BOOKS, DESK, FAMWALL].forEach(MP);
      const td = shift(O.TABLE.x, O.TABLE.z);
      SEATS.forEach(p => { p[0] += td[0]; p[1] += td[1]; });
      BOWLS.forEach(p => { p[0] += bd[0]; p[1] += bd[1]; });
      IDLE_SPOTS.forEach(p => { const [x, z] = M(p[0], p[1]); p[0] = x; p[1] = z; });
    }
    // Garderobe und Familienwand im Flur, gleich neben der Tür
    const [gx, gz] = Q(2.4, -1.25);
    s.add(at(rbox(0.12, 1.7, 0.12, '#b98a5a', 0.03), gx, 0.85, gz));
    for (const [dx, c] of [[-0.25, '#e8463c'], [0.25, '#3c8ce8']]) s.add(at(sphere(0.22, c, 10, 8), gx + dx, 1.4, gz + 0.1));
    // (erst nach dem Umrechnen der alten Maße, die Tafel steht schon in den neuen Maßen)
    // Tagesplan-Tafel im Flur gleich neben der Wohnungstür (antippen = Tagesplan ansehen)
    const pb = new THREE.Group(); at(pb, ...[Q(0.9, 1.15)].map(([x, z]) => [x, 0, z])[0]); pb.rotation.y = Math.PI / 2; s.add(pb);
    pb.add(at(cyl(0.05, 0.05, 1.3, '#c98b5a'), -0.32, 0.65, 0)); pb.add(at(cyl(0.05, 0.05, 1.3, '#c98b5a'), 0.32, 0.65, 0));
    pb.add(at(rbox(0.85, 0.7, 0.07, '#2f5f3a', 0.04), 0, 1.25, 0));
    const pbIcon = iconSprite('🐝', 0.45); at(pbIcon, 0, 1.28, 0.12); pb.add(pbIcon);
    pb.traverse(o => { if (o.isMesh || o.isSprite) o.userData.open = 'plan'; });
    // Geldbeutel mit dem Haushaltsgeld hängt an der Garderobe
    const purse = iconSprite('👛', 0.5); at(purse, gx, 1.0, gz + 0.2); purse.userData.open = 'house'; s.add(purse);
    // Kommode mit Sparschwein und Spendendose im Flur
    const [kx, kz] = Q(5.6, -1.22); const kom = new THREE.Group(); at(kom, kx, 0, kz); s.add(kom);
    kom.add(at(rbox(1.1, 0.75, 0.4, '#e9d2b0', 0.05), 0, 0.375, 0));
    const pig = new THREE.Group(); at(pig, -0.25, 0.75, 0); kom.add(pig);
    pig.add(at(sphere(0.2, '#ff9fb8', 12, 10), 0, 0.18, 0)); pig.add(at(sphere(0.08, '#ff86a4', 8, 6), 0.2, 0.2, 0));
    for (const [dx, dz] of [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.08], [0.1, 0.08]]) pig.add(at(cyl(0.035, 0.035, 0.1, '#ff86a4', 6), dx, 0.04, dz));
    this.pig = pig;
    kom.add(at(rbox(0.3, 0.3, 0.24, '#ffffff', 0.04), 0.3, 0.9, 0));
    const heart = iconSprite('💝', 0.28); at(heart, 0.3, 0.92, 0.14); kom.add(heart);
    kom.traverse(o => { if (o.isMesh || o.isSprite) o.userData.open = 'piggy'; });
    this.grid.blockRect(kx - 0.6, kz - 0.28, kx + 0.6, kz + 0.22, 0.05);
    this.growPig();
  }

  // Das Sparschwein wird mit jeder gesparten Münze ein bisschen dicker
  growPig() {
    if (this.pig) this.pig.scale.setScalar(1 + Math.min(0.8, (this.app.profile?.piggy || 0) * 0.03));
  }

  // alles, was fn() zur Szene hinzufügt, wird gemeinsam wie der Punkt (ax, az) verschoben
  together(ax, az, fn) {
    const s = this.scene, n = s.children.length;
    fn();
    const d = shift(ax, az);
    for (const o of s.children.slice(n)) this.moved.set(o, d);
    return d;
  }

  buildOld() {
    const s = this.scene;
    // Bad: Wanne, Waschbecken, Spiegel, Entchen
    const tub = new THREE.Group(); at(tub, TUB.x, 0, TUB.z); s.add(tub);
    tub.add(at(rbox(2.4, 0.75, 1.3, '#ffffff', 0.3), 0, 0.38, 0));
    tub.add(at(rbox(2.1, 0.06, 1.0, '#bfe6ff', 0.03), 0, 0.72, 0));
    tub.add(at(cyl(0.05, 0.05, 0.5, '#c9ced8', 8), -1.05, 0.95, -0.5));
    tub.traverse(o => { if (o.isMesh) o.userData.station = 'bath'; });
    this.grid.blockRect(TUB.x - 1.2, TUB.z - 0.65, TUB.x + 1.2, TUB.z + 0.65, 0.1);
    this.together(-5.4, -5.6, () => {
      s.add(at(rbox(1.0, 0.9, 0.6, '#ffffff', 0.1), -5.4, 0.45, -5.6), at(cyl(0.3, 0.25, 0.12, '#dff2ff', 16), -5.4, 0.92, -5.55));
      s.add(at(rbox(0.9, 1.1, 0.06, '#cfe8f4', 0.04), -5.4, 2.0, -5.95));
    });
    this.grid.blockRect(-5.9, -5.9, -4.9, -5.3, 0.1);
    this.together(TUB.x, TUB.z, () => { const duck = iconSprite('🦆', 0.45); at(duck, TUB.x + 0.7, 0.95, TUB.z); s.add(duck); });
    // Kinderzimmer: zwei Betten, Spielzeugkiste
    for (const [dx, col] of [[0, '#ff8fb8'], [2.2, '#8cc8f0']]) this.bed(BED.x + dx, BED.z, 1.1, 2.0, col, 'bed');
    // Schreibtisch für die Hausaufgaben (Nachfahren)
    const desk = new THREE.Group(); at(desk, DESK.x, 0, DESK.z); s.add(desk);
    desk.add(at(rbox(0.8, 0.08, 1.3, '#ffc93c', 0.03), 0, 0.62, 0));
    for (const dz of [-0.55, 0.55]) desk.add(at(rbox(0.7, 0.6, 0.06, '#ffc93c', 0.02), 0, 0.3, dz));
    desk.add(at(rbox(0.4, 0.02, 0.55, '#ffffff', 0.01), -0.1, 0.67, 0));
    desk.add(at(cyl(0.03, 0.03, 0.4, '#3c8ce8', 6), 0.1, 0.68, 0.35));
    desk.children[desk.children.length - 1].rotation.x = Math.PI / 2;
    desk.traverse(o => { if (o.isMesh) o.userData.open = 'trace'; });
    this.grid.blockRect(DESK.x - 0.4, DESK.z - 0.65, DESK.x + 0.4, DESK.z + 0.65, 0.1);
    // Küche: Zeile mit Herd und Spüle, Kühlschrank, Katzennäpfe
    this.together(1.9, -5.5, () => {
      s.add(at(rbox(3.4, 0.9, 0.8, '#ffffff', 0.08), 1.9, 0.45, -5.5), at(rbox(3.5, 0.08, 0.9, '#c98b5a', 0.03), 1.9, 0.94, -5.5));
      for (const dx of [-0.25, 0.25]) for (const dz of [-0.2, 0.2]) s.add(at(cyl(0.15, 0.15, 0.03, '#3b3b42', 14), 1.0 + dx, 0.99, -5.5 + dz));
      s.add(at(rbox(0.7, 0.1, 0.5, '#bfe6ff', 0.03), 2.8, 0.96, -5.5));
      s.add(at(rbox(0.9, 2.1, 0.8, '#eaf3f7', 0.1), 4.0, 1.05, -5.5));
    });
    this.grid.blockRect(0.2, -5.9, 4.4, -5.1, 0.1);
    this.bowlShift = shift(1.25, -2.9);
    let bowlObjs = s.children.length;
    this.bowls = BOWLS.map(([x, z], i) => {
      const b = at(cyl(0.22, 0.17, 0.12, i ? '#3c8ce8' : '#ff8fb8', 16), x, 0.06, z); s.add(b);
      const fill = at(cyl(0.18, 0.18, 0.04, i ? '#8fd3ff' : '#a0603a', 16), x, 0.1, z); fill.scale.set(1, 0.01, 1); s.add(fill);
      b.userData.station = 'kitchen'; fill.userData.station = 'kitchen';
      return { b, fill, x, z };
    });
    for (const o of s.children.slice(bowlObjs)) this.moved.set(o, this.bowlShift);
    // Elternschlafzimmer: großes Bett, Babybett
    this.bed(BIGBED.x, BIGBED.z, 2.2, 2.1, '#c9b8f0', 'bigbed');
    const crib = new THREE.Group(); at(crib, CRIB.x, 0, CRIB.z); s.add(crib);
    crib.add(at(rbox(1.0, 0.1, 1.2, '#f6e7d0', 0.03), 0, 0.5, 0));
    for (let k = -0.45; k <= 0.46; k += 0.15) for (const dz of [-0.6, 0.6]) crib.add(at(cyl(0.025, 0.025, 0.55, '#ffffff', 6), k, 0.75, dz));
    for (const dz of [-0.6, 0.6]) crib.add(at(rbox(1.05, 0.06, 0.08, '#ffffff', 0.02), 0, 1.02, dz));
    crib.add(at(rbox(0.8, 0.08, 1.0, '#fff1f6', 0.03), 0, 0.58, 0));
    this.crib = crib;
    this.grid.blockRect(CRIB.x - 0.55, CRIB.z - 0.65, CRIB.x + 0.55, CRIB.z + 0.65, 0.1);
    // Wohnzimmer: Sofa, Klavier, Bücherregal mit Sitzsack (kein Fernseher)
    const sofa = new THREE.Group(); at(sofa, -3.9, 0, 3.5); s.add(sofa);
    sofa.add(at(rbox(1.0, 0.45, 2.6, '#9fc7a8', 0.15), 0, 0.25, 0), at(rbox(0.35, 0.9, 2.6, '#8fb898', 0.15), -0.35, 0.5, 0));
    for (const dz of [-1.2, 1.2]) sofa.add(at(rbox(1.0, 0.65, 0.3, '#8fb898', 0.12), 0, 0.35, dz));
    for (const [dz, c] of [[-0.6, '#ff8fb8'], [0.5, '#ffd23f']]) sofa.add(at(rbox(0.2, 0.45, 0.5, c, 0.12), -0.1, 0.65, dz));
    this.grid.blockRect(-4.4, 2.2, -3.4, 4.8, 0.1);
    const piano = new THREE.Group(); at(piano, PIANO.x, 0, PIANO.z); piano.rotation.y = -Math.PI / 2; s.add(piano);
    piano.add(at(rbox(1.7, 1.25, 0.6, '#3b3340', 0.08), 0, 0.62, 0));
    piano.add(at(rbox(1.6, 0.06, 0.32, '#ffffff', 0.02), 0, 0.82, 0.42));
    for (let k = 0; k < 6; k++) piano.add(at(rbox(0.1, 0.05, 0.18, '#1d1a20', 0.01), -0.6 + k * 0.24, 0.86, 0.36));
    piano.traverse(o => { if (o.isMesh) o.userData.open = 'music'; });
    this.grid.blockRect(PIANO.x - 0.4, PIANO.z - 0.9, PIANO.x + 0.4, PIANO.z + 0.9, 0.1);
    const shelf = new THREE.Group(); at(shelf, BOOKS.x, 0, BOOKS.z); s.add(shelf);
    shelf.add(at(rbox(2.2, 1.2, 0.45, '#c98b5a', 0.06), 0, 0.6, 0));
    const bc = ['#e8463c', '#3c8ce8', '#ffc93c', '#45b860', '#9a7ec8', '#ff8f3c'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) shelf.add(at(rbox(0.16, 0.42, 0.3, bc[(i + r) % bc.length], 0.03), -0.85 + i * 0.21, 0.32 + r * 0.55, 0.06));
    shelf.add(at(sphere(0.45, '#ffb3c6', 14, 10), 1.6, 0.3, -0.4));
    shelf.traverse(o => { if (o.isMesh) o.userData.open = 'read'; });
    this.grid.blockRect(BOOKS.x - 1.1, BOOKS.z - 0.3, BOOKS.x + 1.1, BOOKS.z + 0.3, 0.1);
    // Esszimmer: Tisch mit bis zu zehn Stühlen
    const tab = new THREE.Group(); at(tab, TABLE.x, 0, TABLE.z); s.add(tab);
    tab.add(at(rbox(TABLE.w, 0.1, TABLE.d, '#e3c08f', 0.04), 0, 0.78, 0));
    for (const dx of [-1.25, 1.25]) for (const dz of [-0.5, 0.5]) tab.add(at(cyl(0.05, 0.05, 0.75, '#b98a5a', 8), dx, 0.38, dz));
    tab.traverse(o => { if (o.isMesh) o.userData.station = 'table'; });
    this.together(TABLE.x, TABLE.z, () => {
      for (const [x, z, f] of SEATS) {
        const ch = new THREE.Group(); at(ch, x, 0, z); ch.rotation.y = f; s.add(ch);
        ch.add(at(rbox(0.45, 0.08, 0.45, '#ffffff', 0.03), 0, 0.48, 0), at(rbox(0.45, 0.5, 0.07, '#ffffff', 0.03), 0, 0.75, -0.2));
        for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) ch.add(at(cyl(0.03, 0.03, 0.46, '#b98a5a', 6), dx, 0.23, dz));
      }
    });
    this.grid.blockRect(TABLE.x - TABLE.w / 2, TABLE.z - TABLE.d / 2, TABLE.x + TABLE.w / 2, TABLE.z + TABLE.d / 2, 0.15);
    this.lamp = at(sphere(0.3, '#fff3c4', 14, 10), TABLE.x, 2.6, TABLE.z); s.add(this.lamp);
    // Spielzimmer: Teppich, Kindertisch fürs Memory, Kiste mit Klötzen
    const kt = new THREE.Group(); at(kt, 8.0, 0, 5.3); s.add(kt);
    kt.add(at(rbox(1.4, 0.08, 0.9, '#ffd23f', 0.03), 0, 0.5, 0));
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.35, 0.35]) kt.add(at(cyl(0.04, 0.04, 0.5, '#ffffff', 6), dx, 0.25, dz));
    for (let i = 0; i < 4; i++) kt.add(at(rbox(0.22, 0.02, 0.3, '#ffffff', 0.01), -0.45 + i * 0.3, 0.55, 0));
    kt.traverse(o => { if (o.isMesh) o.userData.station = 'memory'; });
    this.grid.blockRect(7.3, 4.85, 8.7, 5.75, 0.1);
    this.together(8.3, 2.0, () => {
      const box = at(rbox(0.9, 0.5, 0.6, '#3c8ce8', 0.08), 8.3, 0.25, 2.0); box.userData.station = 'blocks'; s.add(box);
      for (let i = 0; i < 3; i++) { const b = at(rbox(0.28, 0.28, 0.28, BLOCK_COLS[i].c, 0.04), 8.05 + i * 0.25, 0.6, 2.0); b.userData.station = 'blocks'; s.add(b); }
    });
    this.grid.blockRect(7.85, 1.7, 8.75, 2.3, 0.1);
    this.towerBase = at(rbox(1.0, 0.04, 1.0, '#ffffff', 0.02), TOWER.x, 0.03, TOWER.z); this.towerBase.userData.station = 'blocks'; s.add(this.towerBase);
    // Familienwand (jetzt im großen Wohnzimmer)
    const fam = new THREE.Group(); at(fam, FAMWALL.x, 0, FAMWALL.z); fam.rotation.x = -0.35; s.add(fam);
    fam.add(at(rbox(1.5, 1.0, 0.1, '#c98b5a', 0.06), 0, 1.0, 0), at(rbox(1.3, 0.8, 0.12, '#fff8ee', 0.04), 0, 1.0, 0.01));
    const famIcon = iconSprite('👪', 0.75); at(famIcon, 0, 1.0, 0.2); fam.add(famIcon);
    fam.traverse(o => { if (o.isMesh || o.isSprite) o.userData.open = 'family'; });
    this.grid.blockRect(FAMWALL.x - 0.8, FAMWALL.z - 0.2, FAMWALL.x + 0.8, FAMWALL.z + 0.2, 0.1);
    // Körbchen für Biscat und Eva im Flur
    s.add(at(cyl(0.45, 0.4, 0.2, '#ff8fb8', 18), 4.2, 0.1, -0.2), at(cyl(0.45, 0.4, 0.2, '#8cc8f0', 18), -3.2, 0.1, 0.2));
  }

  floors() {
    const s = this.scene;
    for (const r of ROOMS) { const [x0, x1, z0, z1] = r.n; const f = rbox(x1 - x0 - 0.1, 0.02, z1 - z0 - 0.1, r.c, 0.01); at(f, (x0 + x1) / 2, 0.01, (z0 + z1) / 2); s.add(f); }
    // Flur: runder Teppich in der Mitte, Läufer zur Wohnungstür
    s.add(at(cyl(2.6, 2.6, 0.02, '#e8b27a', 32), 0, 0.03, 0), at(cyl(2.0, 2.0, 0.022, '#f6d8a8', 32), 0, 0.035, 0));
    s.add(at(rbox(10, 0.02, 1.2, '#d9c2a0', 0.01), -11, 0.025, 0));
    s.add(at(cyl(1.6, 1.6, 0.02, '#ffb3c6', 24), 11, 0.03, 7.6), at(rbox(2.4, 0.02, 1.5, '#9fc7a8', 0.01), -9, 0.03, 7.6));
    this.balcony();
  }

  // kleiner Balkon vor dem Esszimmer: Holzboden, Geländer, Blumenkästen zum Gießen, Blick auf die Straße
  balcony() {
    const s = this.scene, B = BALCONY;
    s.add(at(rbox(B.x1 - B.x0 - 0.1, 0.04, B.z1 - B.z0 - 0.1, '#c9a27a', 0.01), (B.x0 + B.x1) / 2, 0.03, (B.z0 + B.z1) / 2));
    for (let x = B.x0 + 0.3; x < B.x1; x += 0.6) s.add(at(cyl(0.04, 0.04, 0.9, '#4a4f5c', 6), x, 0.45, B.z1 - 0.1));
    s.add(at(rbox(B.x1 - B.x0, 0.08, 0.12, '#4a4f5c', 0.03), (B.x0 + B.x1) / 2, 0.92, B.z1 - 0.1));
    this.flowers = [];
    for (const x of [-1.6, 1.6]) {
      const box = new THREE.Group(); at(box, x, 0.96, B.z1 - 0.1); s.add(box);
      box.add(at(rbox(1.6, 0.3, 0.35, '#b8503c', 0.05), 0, 0.15, 0));
      const fl = new THREE.Group(); box.add(fl); this.flowers.push(fl);
      for (let k = 0; k < 4; k++) {
        fl.add(at(cyl(0.02, 0.02, 0.35, '#3f8a3a', 5), -0.55 + k * 0.37, 0.45, 0));
        fl.add(at(sphere(0.1, ['#ff5d8f', '#ffd23f', '#9a7ec8', '#ff8f3c'][k], 8, 6), -0.55 + k * 0.37, 0.65, 0));
      }
      box.traverse(o => { if (o.isMesh) o.userData.open = 'flowers'; });
    }
    this.grid.blockRect(B.x0, B.z1 - 0.4, B.x1, B.z1, 0.1);
  }

  walls() {
    const s = this.scene;
    const seg = (x0, z0, x1, z1) => {
      if (Math.abs(x1 - x0) < 0.01 && Math.abs(z1 - z0) < 0.01) return;
      const horiz = Math.abs(z1 - z0) < 0.01;
      const w = horiz ? x1 - x0 : WALL_T, d = horiz ? WALL_T : z1 - z0;
      const wall = rbox(w, WALL_H, d, WALL_C, 0.04); at(wall, (x0 + x1) / 2, WALL_H / 2, (z0 + z1) / 2); s.add(wall);
      const cap = rbox(w + 0.02, 0.06, d + 0.02, '#c98b5a', 0.02); at(cap, (x0 + x1) / 2, WALL_H + 0.03, (z0 + z1) / 2); s.add(cap);
      this.grid.blockRect(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), 0.15);
    };
    // Wand mit Türen (Lücken von 1,6 m) entlang x oder z
    const line = (fixed, from, to, doors, horiz) => {
      let a = from;
      for (const dc of [...doors].sort((p, q) => p - q)) { const b = dc - 0.8; if (b > a) horiz ? seg(a, fixed, b, fixed) : seg(fixed, a, fixed, b); a = dc + 0.8; }
      if (to > a) horiz ? seg(a, fixed, to, fixed) : seg(fixed, a, fixed, to);
    };
    // hinten: Bad, Kinderzimmer, Eltern; vorne: Wohnzimmer, Esszimmer, Spielzimmer; jedes mit Tür zum Flur
    line(-4, HOME.x0, HOME.x1, [-4, 0, 4], true);
    line(4, HOME.x0, HOME.x1, [-4, 0, 4], true);
    for (const x of [-3, 3]) { line(x, HOME.z0, -4, [], false); line(x, 4, HOME.z1, [], false); }
    // Eingang links, Küche rechts: je eine breite Tür zum Flur
    line(-5, -4, 4, [0], false);
    line(5, -4, 4, [0], false);
    // Balkon: Wand mit Tür vom Esszimmer
    line(BALCONY.z0, BALCONY.x0, BALCONY.x1, [0], true);
  }

  bed(x, z, w, d, color, station) {
    const g = new THREE.Group(); at(g, x, 0, z); this.scene.add(g);
    g.add(at(rbox(w, 0.4, d, '#e3c08f', 0.08), 0, 0.2, 0));
    g.add(at(rbox(w - 0.1, 0.18, d - 0.1, '#ffffff', 0.08), 0, 0.48, 0));
    g.add(at(rbox(w, 0.9, 0.12, '#e3c08f', 0.05), 0, 0.45, -d / 2));
    g.add(at(rbox(w * 0.7, 0.14, 0.4, '#fff8ee', 0.07), 0, 0.62, -d / 2 + 0.35));
    const quilt = rbox(w - 0.05, 0.08, d * 0.6, color, 0.04); at(quilt, 0, 0.6, d * 0.18); g.add(quilt);
    g.traverse(o => { if (o.isMesh) o.userData.station = station; });
    this.grid.blockRect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.1);
    return g;
  }

  // ---------- Betreten: Familie und Katzen ----------
  onEnter() {
    // wer mitgekommen ist, ist wieder zu Hause
    if (this.party.removeGuest()) { this.app.profile.companion = null; this.app.saveProfile(); this.app.hudName?.(); }
    this.makeHousehold();
    this.homeLabels(); this.growPig();
  }

  // Schilder über den Zimmern (Baby nur, wenn eins in der Familie ist)
  homeLabels() {
    const app = this.app;
    (this.homeLabelHandles || []).forEach(l => { l.remove(); const i = this.labels.indexOf(l); if (i >= 0) this.labels.splice(i, 1); });
    this.homeLabelHandles = []; this.stationLabels = [];
    const list = [
      ['🛁', 'ho.bath', TUB.x, 2.0, TUB.z, 'bath'], ['🥣', 'ho.kitchen', ...xyz(2.5, 1.6, -3.4), 'kitchen'],
      ['🌙', 'ho.bed', BED.x + 0.9, 2.3, BED.z - 0.4, 'bed'], ['🍽️', 'ho.table', TABLE.x, 2.0, TABLE.z, 'table'],
      ['🧱', 'ho.blocks', TOWER.x, 2.9, TOWER.z - 0.4, 'blocks'], ['🃏', 'ho.memory', ...xyz(8.0, 1.1, 5.7), 'memory'],
      ['🐝', 'plan.show', ...xyQ(1.6, 2.2, 1.15), '@plan'], ['👛', 'hh.title', ...xyQ(2.6, 1.5, -1.2), '@house'], ['🐷', 'hh.piggy', ...xyQ(5.9, 1.0, -0.9), '@piggy'], ['👪', 'ho.family', FAMWALL.x, 2.6, FAMWALL.z, '@family'], ['🎹', 'ho.piano', PIANO.x, 2.0, PIANO.z, '@music'], ['📖', 'ho.books', BOOKS.x, 2.0, BOOKS.z, '@read'], ['✏️', 'ho.trace', DESK.x - 1.3, 1.1, DESK.z + 0.6, '@trace'], ['🌷', 'ho.flowers', 2.2, 1.6, BALCONY.z1 - 0.4, '@flowers'],
    ];
    if (this.babies.length) list.push(['👶', 'ho.baby', CRIB.x, 2.0, CRIB.z, 'baby']);
    for (const [icon, key, x, y, z, what] of list) {
      const a = new THREE.Object3D(); a.position.set(x, y, z); this.scene.add(a);
      const el = app.ui.signLabel(icon, key, () => what[0] === '@' ? this.openThing(what.slice(1)) : this.start(what));
      el.classList.add('home-label');
      this.stationLabels.push(el);
      const l = app.labels.add(el, a);
      this.labels.push(l); this.homeLabelHandles.push(l);
    }
  }

  makeHousehold() {
    const s = this.scene, app = this.app;
    (this.folks || []).forEach(p => s.remove(p.group));
    (this.cats || []).forEach(c => s.remove(c.group));
    this.folks = []; this.babies = [];
    const fam = app.profile.family || [];
    let spot = 0;
    fam.forEach((m) => {
      const p = familyPerson(m);
      if (p.baby) {
        const i = this.babies.length;
        if (i === 0) { p.position.set(CRIB.x, 0.4, CRIB.z); p.setPose('sit'); p.sitHeight = 0.62; }
        else { const [bx, bz] = M(5.6, 5.0); p.position.set(bx + (i % 3) * 0.6, 0, bz - Math.floor(i / 3) * 0.6); p.setPose('sit'); p.sitHeight = 0.3; }
        p.position.y = 0;
        p.facing = p.targetFacing = 0; p.group.rotation.y = 0;
        p.group.traverse(o => { if (o.isMesh) o.userData.station = 'baby'; });
        this.babies.push(p);
      } else {
        const [x, z] = IDLE_SPOTS[spot++ % IDLE_SPOTS.length];
        p.position.set(x, 0, z); p.facing = p.targetFacing = rand(-0.6, 0.6); p.group.rotation.y = p.facing;
        p.idleT = rand(3, 9);
      }
      s.add(p.group); this.folks.push(p);
    });
    // Biscat und Eva wohnen hier
    this.cats = ['Biscat', 'Eva'].map((n, i) => {
      const c = new Cat(n, coatFor(n, (CAT_NAMES.indexOf(n) + 1) / 26), (from, to) => this.grid.find(from, to));
      const col = app.profile.collars?.[n]; if (col) c.setCollar(col);
      const st = app.profile.catStyle?.[n]; if (st) c.setStyle(st);
      const [cx, cz] = M(i ? -3.2 : 4.2, i ? 0.2 : -0.2); c.position.set(cx, 0, cz);
      s.add(c.group);
      return c;
    });
  }

  freeSpot() {
    for (let k = 0; k < 20; k++) {
      const x = rand(HOME.x0 + 1, HOME.x1 - 1), z = rand(HOME.z0 + 1, HOME.z1 - 1);
      if (this.grid.free(x, z)) return new THREE.Vector3(x, 0, z);
    }
    return null;
  }

  onTap(hit) {
    if (this.app.ui.isOpen()) return;
    let o = hit.object, ud = {};
    while (o) { Object.assign(ud, { ...o.userData, ...ud }); o = o.parent; }
    if (!this.game && ud.open) return this.openThing(ud.open);
    if (!this.game && ud.station === 'baby' && !this.babies.length) return;
    super.onTap(hit);
  }

  // Klavier, Bücher und Familienwand öffnen ein Fenster (kein Spiel mit Leiste)
  openThing(what) {
    if (this.game) this.endGame(true);
    sfx.tap();
    if (what === 'flowers') {
      // Blumen auf dem Balkon gießen: sie wachsen ein bisschen und wippen
      return this.walk(0, BALCONY.z0 + 0.9, () => {
        this.party.leader.faceTowards(0, BALCONY.z1);
        sfx.pop();
        (this.flowers || []).forEach(fl => {
          const g = Math.min(1.6, (fl.scale.y || 1) + 0.15);
          this.tween(0.8, (k) => { fl.scale.set(1, g - 0.15 + 0.15 * k + Math.sin(k * Math.PI) * 0.1, 1); });
          const d = iconSprite('💧', 0.35); d.position.copy(fl.parent.position).add(new THREE.Vector3(0, 1.3, 0)); this.scene.add(d);
          this.tween(0.9, (k) => { d.position.y -= 0.01; d.material.opacity = 1 - k; }, () => this.scene.remove(d));
        });
      });
    }
    if (what === 'house' || what === 'piggy') {
      const [wx, wz] = Q(what === 'house' ? 2.4 : 5.5, -0.4), [fx, fz] = Q(what === 'house' ? 2.4 : 5.5, -1.3);
      return this.walk(wx, wz + 0.9, () => {
        this.party.leader.faceTowards(fx, fz);
        if (what === 'house') openHouseMoney(this.app);
        else openPiggy(this.app, () => this.growPig());
      });
    }
    if (what === 'plan') {
      const [wx, wz] = Q(2.0, 0.7), [fx, fz] = Q(0.9, 1.15);
      return this.walk(wx + 0.6, wz - 0.4, () => { this.party.leader.faceTowards(fx, fz); openPlan(this.app); });
    }
    const spot = { music: [PIANO.x - 1.0, PIANO.z], read: [BOOKS.x, BOOKS.z - 1.1], family: [FAMWALL.x, FAMWALL.z - 1.1], trace: [DESK.x - 0.9, DESK.z] }[what];
    chat(t({ music: 'ho.piano', read: 'ho.books', family: 'ho.family', trace: 'ho.trace' }[what]));
    this.walk(spot[0], spot[1], () => {
      const L = this.party.leader;
      if (what === 'music') {
        L.faceTowards(PIANO.x, PIANO.z);
        openMusic(this.app, (inst) => this.homeStar('music.' + inst));
      } else if (what === 'trace') {
        L.faceTowards(DESK.x, DESK.z);
        openTracing(this.app, (id) => this.homeStar('trace.' + id));
      } else if (what === 'read') {
        L.faceTowards(BOOKS.x, BOOKS.z);
        openReading(this.app.ui, this.app, { onRead: () => { planDone(this.app, 'read'); this.homeStar('read'); } });
      } else {
        L.faceTowards(FAMWALL.x, FAMWALL.z);
        openFamily(this.app, () => { this.endGame(true); this.makeHousehold(); this.homeLabels(); });
      }
    });
  }

  // An der Tür: wer aus der Familie kommt mit? (bei einer Figur; Paare sind schon zu zweit)
  goExit() {
    if (this.game) this.endGame();
    const app = this.app, fam = app.profile.family || [];
    const who = fam.map((m, i) => [m, i]).filter(([m]) => m.role !== 'baby');
    if (!who.length || this.party.members.length > 1 || app.ui.isOpen()) return super.goExit();
    sfx.tap();
    const box = h('div', 'panel family-ask');
    const tt = h('div', 'intro-text'); tt.appendChild(wordEl('ho.who')); box.appendChild(tt);
    const row = h('div', 'fam-who');
    const go = (idx) => {
      app.ui.closeModal();
      app.profile.companion = idx; app.saveProfile();
      if (idx != null) {
        const p = familyPerson(fam[idx]);
        this.folks = this.folks.filter(f => f.member !== fam[idx] || (this.scene.remove(f.group), false));
        this.party.addGuest(p);
      }
      app.hudName?.();
      super.goExit();
    };
    const alone = h('button', 'big-btn', '🧍 '); alone.appendChild(wordEl('ho.alone', { cls: 'small' }));
    onTap(alone, () => { sfx.pop(); go(null); });
    row.appendChild(alone);
    for (const [m, i] of who) {
      const role = ROLES.find(r => r.id === m.role) || ROLES[0];
      const b = h('button', 'big-btn play', role.icon + ' ');
      b.appendChild(wordEl((m.name || '').trim() || raw('ho.role.' + role.id), { isKey: false, cls: 'small' }));
      onTap(b, () => { sfx.pop(); say((m.name || '').trim() || t('ho.role.' + role.id)); go(i); });
      row.appendChild(b);
    }
    box.appendChild(row);
    box.appendChild(app.ui.closeBtn());
    app.ui.openModal(box, 'center');
    sayQueue(t('ho.who'));
  }

  homeStar(id) {
    const p = this.app.profile;
    if (this.stars[id]) return;
    this.stars[id] = true;
    p.coins += 1; this.app.ui.setCoins(p.coins); this.app.ui.flyCoins(1); this.app.saveProfile();
    chatQ(t('pg.great') + ' ' + t('pg.star'));
  }

  // ---------- Spiele ----------
  begin(type) {
    const g = this.game, big = this.app.profile.level === 'big';
    this.planId = { bath: 'bathe', kitchen: 'feed', table: 'table', blocks: 'play', memory: 'play' }[type] || 'none';
    g.k = 0; g.objs = [];
    const L = this.party.leader;
    if (type === 'bath') {
      g.need = big ? 9 : 6;
      // erst Schaum, dann steigt man hinein: man sieht nur noch Kopf und Schultern
      g.neck = 0.5 + 0.72 * L.scale;
      this.foam(g, 16, g.neck);
      this.plant(L, TUB.x - 0.2, 0, TUB.z, Math.PI / 2);
      L.setPose('sit'); L.sitHeight = 0.5;
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(raw('ho.q.bath').replace('{n}', g.need));
    } else if (type === 'kitchen') {
      g.step = 'food'; g.need = 3;
      L.faceTowards(BOWLS[0][0], BOWLS[0][1]);
      this.bowls.forEach(b => b.fill.scale.set(1, 0.01, 1));
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(raw('ho.q.food').replace('{n}', g.need));
    } else if (type === 'bed' || type === 'bigbed') {
      g.step = 'teeth'; g.need = 4;
      L.faceTowards(L.position.x, 6);
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(t('ho.q.teeth'));
    } else if (type === 'table') {
      // so viele Teller, wie Leute zu Hause wohnen (Babys bekommen ein Fläschchen)
      const n = this.party.members.length + (this.app.profile.family || []).filter(m => m.role !== 'baby').length;
      g.need = Math.min(SEATS.length, Math.max(2, n));
      g.step = 'plate'; g.cups = big;
      (this.plates || []).forEach(o => this.scene.remove(o)); this.plates = [];
      L.faceTowards(TABLE.x, TABLE.z);
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(raw('ho.q.plate').replace(/\{n\}/g, g.need));
    } else if (type === 'blocks') {
      (this.tower || []).forEach(o => this.scene.remove(o)); this.tower = [];
      g.need = big ? 8 : 5;
      g.pattern = big ? [pick(BLOCK_COLS), pick(BLOCK_COLS.filter(b => b !== BLOCK_COLS[0]))] : null;
      if (g.pattern && g.pattern[0] === g.pattern[1]) g.pattern[1] = BLOCK_COLS.find(b => b !== g.pattern[0]);
      L.faceTowards(TOWER.x, TOWER.z);
      this.counterEl.textContent = `0/${g.need}`;
      if (g.pattern) this.setTask(raw('ho.q.pattern').replace('{a}', g.pattern[0].icon).replace('{b}', g.pattern[1].icon), false), sayQueue(t('ho.q.patternSay'));
      else this.setTask(raw('ho.q.blocks').replace('{n}', g.need));
    } else if (type === 'memory') {
      L.faceTowards(...M(8.0, 5.3));
      this.counterEl.textContent = '🃏';
      this.setTask(t('ho.q.memory'));
      this.memory();
    } else if (type === 'baby') {
      const b = this.babies[0];
      if (!b) return;
      g.step = 'bottle'; g.need = 4; g.baby = b;
      L.faceTowards(CRIB.x, CRIB.z);
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(raw('ho.q.bottle').replace('{n}', g.need));
    }
  }

  foam(g, n, neck) {
    for (let i = 0; i < n; i++) this.addFoam(g, neck);
  }
  addFoam(g, neck = 1.0) {
    const r = 0.22 + Math.random() * 0.1;
    const f = sphere(r, Math.random() < 0.3 ? '#e8f6ff' : '#ffffff', 10, 8);
    const a = Math.random() * Math.PI * 2, d = Math.random() * 0.55;
    // dicht um die Mitte und bis zum Hals: nur der Kopf schaut heraus
    at(f, TUB.x - 0.2 + Math.cos(a) * d * 1.3, 0.7 + Math.random() * Math.max(0.05, neck - 0.92), TUB.z + Math.sin(a) * d * 0.8);
    this.scene.add(f); g.objs.push(f);
  }

  press(id, btn) {
    const g = this.game;
    if (!g || g.busy) return;
    const type = g.type;
    if (type === 'bath') return this.pressBath(id, btn);
    if (type === 'kitchen') return this.pressKitchen(btn);
    if (type === 'bed' || type === 'bigbed') return this.pressBed(id, btn);
    if (type === 'table') return this.pressTable(btn);
    if (type === 'blocks') return this.pressBlocks(id, btn);
    if (type === 'memory') return id === 'puzzle' ? this.puzzle() : this.memory();
    if (type === 'baby') return this.pressBaby(id, btn);
  }

  tapStation(ud) {
    const g = this.game;
    if (!g) return;
    if (['bath', 'kitchen', 'table'].includes(g.type) || ((g.type === 'bed' || g.type === 'bigbed') && g.step === 'teeth') || (g.type === 'baby' && g.step !== 'fresh')) this.press(g.step || 'foam', this.btnEls[0]);
  }

  tick(done) {
    const g = this.game;
    g.k++;
    this.counterEl.textContent = `${g.k}/${g.need}`;
    chat(String(g.k));
    if (g.k >= g.need) { g.busy = true; setTimeout(() => { if (this.game === g) { g.busy = false; done(); } }, 700); }
  }

  pressBath(id, btn) {
    const g = this.game, L = this.party.leader;
    sfx.pop(); this.hop(btn);
    if (id === 'foam') { this.addFoam(g, g.neck); this.addFoam(g, g.neck); }
    else {
      const sp = iconSprite(id === 'duck' ? '🦆' : '⛵', 0.5);
      at(sp, TUB.x - 0.9 + Math.random() * 1.6, 1.0, TUB.z + (Math.random() - 0.5) * 0.6); this.scene.add(sp); g.objs.push(sp);
      if (id === 'duck') sfx.boing();
    }
    this.sparkle(L.position.x, 1.6, L.position.z, '🫧');
    this.tick(() => {
      chatQ(t('ho.rinse')); sfx.chime();
      g.busy = true;
      this.tween(1.4, (k) => g.objs.forEach(o => { o.material.transparent = true; o.material.opacity = 1 - k; o.position.y -= 0.003; }), () => {
        g.objs.forEach(o => this.scene.remove(o)); g.objs = [];
        // heraus aus der Wanne, in ein warmes Handtuch
        L.setPose('stand'); L.sitHeight = undefined;
        this.plant(L, TUB.x + 0.4, 0, TUB.z + 1.3, 0);
        const towel = iconSprite('🧺', 0.5); at(towel, L.position.x + 0.5, 0.9, L.position.z); this.scene.add(towel); g.objs.push(towel);
        this.reward();
        setTimeout(() => { if (this.game === g) this.endGame(); }, 3000);
      });
    });
  }

  pressKitchen(btn) {
    const g = this.game;
    sfx.pop(); this.hop(btn);
    const bowl = this.bowls[g.step === 'food' ? 0 : 1];
    bowl.fill.scale.set(1, (g.k + 1) / g.need, 1); bowl.fill.position.y = 0.06 + 0.06 * (g.k + 1) / g.need;
    this.sparkle(bowl.x, 0.5, bowl.z, g.step === 'food' ? '🐟' : '💧');
    this.tick(() => {
      if (g.step === 'food') {
        g.step = 'water'; g.k = 0;
        this.showBar('kitchen', [{ id: 'water', key: 'ho.water', html: '💧 ' }]);
        this.counterEl.textContent = `0/${g.need}`;
        this.setTask(raw('ho.q.water').replace('{n}', g.need));
        return;
      }
      // Biscat und Eva kommen zum Fressen
      g.busy = true;
      chatQ(t('ho.catsCome'));
      this.cats.forEach((c, i) => {
        c.busy = true;
        c.goTo(this.bowls[i].x, this.bowls[i].z + 0.45, () => {
          c.faceTowards(this.bowls[i].x, this.bowls[i].z);
          c.play('eat', 3, () => { c.fulfil('food', 0.6); c.fulfil('water', 0.6); c.busy = false; });
          sfx.munch();
          setTimeout(() => { sfx.purr(2); this.sparkle(c.position.x, 0.9, c.position.z, '💖'); }, 1500);
        }, 2.2);
      });
      setTimeout(() => {
        if (this.game !== g) return;
        this.reward();
        setTimeout(() => { if (this.game === g) this.endGame(); }, 2500);
      }, 4200);
    });
  }

  pressBed(id, btn) {
    const g = this.game, L = this.party.leader;
    if (g.step === 'teeth') {
      sfx.pop(); this.hop(btn);
      this.sparkle(L.position.x, 1.0 + L.scale * 0.9, L.position.z + 0.3, pick(['🫧', '✨']));
      return this.tick(() => {
        g.step = 'story';
        // ins Bett kuscheln
        const b = g.type === 'bed' ? BED : BIGBED;
        L.setPose('stand');
        L.group.rotation.order = 'YXZ';
        this.plant(L, b.x, 0.62, b.z + (g.type === 'bed' ? 0.65 : 0.95), 0);
        L.group.rotation.x = -Math.PI / 2;
        this.showBar(g.type, [{ id: 'story', key: 'ho.story', html: '📖 ' }]);
        this.counterEl.textContent = '📖';
        this.setTask(t('ho.q.story'));
      });
    }
    if (g.step === 'story') { sfx.pop(); return this.story(); }
    if (g.step === 'light') { g.busy = true; sfx.tap(); return this.night(); }
  }

  // Gute-Nacht-Geschichte vorlesen, dann Licht aus
  story() {
    const g = this.game, ui = this.app.ui;
    const list = STORIES[getLang()] || STORIES.de;
    const p = this.app.profile;
    p.storyIdx = ((p.storyIdx ?? -1) + 1) % list.length; this.app.saveProfile();
    const [title, ...lines] = list[p.storyIdx];
    const box = h('div', 'panel night-story');
    box.appendChild(h('div', 'ns-moon', '🌙'));
    const tt = h('div', 'ns-title'); tt.appendChild(wordEl(title, { isKey: false })); box.appendChild(tt);
    const els = lines.map(l => { const e = h('p', 'ns-line'); e.appendChild(wordEl(l, { isKey: false, cls: 'small' })); box.appendChild(e); return e; });
    const go = h('button', 'big-btn play', '💡 '); go.appendChild(wordEl('ho.lightOff', { cls: 'small' }));
    box.appendChild(go);
    ui.openModal(box, 'center');
    stopSpeech();
    sayLines([title, ...lines], { onLine: (i) => els.forEach((e, k) => e.classList.toggle('now', k === i - 1)) });
    onTap(go, () => { stopSpeech(); ui.closeModal(); if (this.game === g) { g.step = 'light'; g.busy = true; this.night(); } });
  }

  night() {
    const g = this.game, app = this.app;
    const ov = h('div', 'night-ov', '<span class="night-moon">🌙</span><span class="night-stars">✨ ⭐ ✨</span><span class="night-z">💤</span>');
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('on'));
    this.counterEl.textContent = '🌙';
    sayQueue(t('ho.goodnight'));
    const prof = app.profile;
    g.nightT = setTimeout(() => {
      // nur weiter, wenn man noch im Bett liegt (nicht gegangen, kein anderer Spielstand)
      if (this.game !== g || app.profile !== prof) { ov.remove(); return; }
      ov.classList.add('day');
      ov.innerHTML = '<span class="night-moon">☀️</span>';
      sfx.chime();
      // neuer Tag: neuer Tagesplan, neue Katzen im Café
      const p = app.profile;
      p.plan = null; p.days = (p.days || 0) + 1;
      p.house = null;   // neuer Spieltag: neues Haushaltsgeld, neuer Spar-Auftrag
      ensurePlan(app); planButton(app);
      app.todayCats = null;
      app.saveProfile();
      chatQ(t('ho.morning'));
      setTimeout(() => {
        ov.classList.remove('on');
        setTimeout(() => ov.remove(), 700);
        if (this.game !== g) return;
        this.reward();
        setTimeout(() => { if (this.game === g) this.endGame(); }, 1800);
      }, 2200);
    }, 4500);
  }

  pressTable(btn) {
    const g = this.game;
    sfx.pop(); this.hop(btn);
    const [x, z] = SEATS[g.k];
    const dz = z > TABLE.z ? -0.35 : z < TABLE.z ? 0.35 : 0, dx = Math.abs(x - TABLE.x) > 1.5 ? (x > TABLE.x ? -0.35 : 0.35) : 0;
    if (g.step === 'plate') {
      const pl = cyl(0.2, 0.17, 0.04, '#ffffff', 18); at(pl, x + dx, 0.86, z + dz); this.scene.add(pl); this.plates.push(pl);
      const rim = cyl(0.13, 0.13, 0.045, pick(['#ffb3c6', '#bfe6ff', '#ffe3a3']), 16); at(rim, x + dx, 0.865, z + dz); this.scene.add(rim); this.plates.push(rim);
    } else {
      const cup = cyl(0.08, 0.07, 0.18, pick(['#e8463c', '#3c8ce8', '#ffc93c', '#45b860']), 12); at(cup, x + dx * 0.4 + 0.25, 0.92, z + dz * 0.4); this.scene.add(cup); this.plates.push(cup);
    }
    this.tick(() => {
      if (g.step === 'plate' && g.cups) {
        g.step = 'cup'; g.k = 0;
        this.showBar('table', [{ id: 'cup', key: 'ho.cup', html: '🥤 ' }]);
        this.counterEl.textContent = `0/${g.need}`;
        this.setTask(raw('ho.q.cup').replace(/\{n\}/g, g.need));
        return;
      }
      // Essen kommt auf den Tisch
      g.busy = true;
      const pot = cyl(0.3, 0.25, 0.3, '#e8743c', 16); at(pot, TABLE.x, 0.98, TABLE.z); this.scene.add(pot); this.plates.push(pot);
      this.sparkle(TABLE.x, 1.5, TABLE.z, '😋');
      chatQ(t('ho.enjoy'));
      this.reward();
      setTimeout(() => { if (this.game === g) this.endGame(); }, 2600);
    });
  }

  pressBlocks(id, btn) {
    const g = this.game;
    const col = BLOCK_COLS.find(b => b.id === id);
    if (g.pattern) {
      const want = g.pattern[g.k % 2];
      if (col !== want) { sfx.boing(); this.hop(btn); say(t('ho.q.patternSay')); return; }
    }
    sfx.pop(); this.hop(btn);
    const b = rbox(0.5, 0.3, 0.5, col.c, 0.05);
    const y = 0.2 + g.k * 0.3;
    at(b, TOWER.x + (Math.random() - 0.5) * 0.06, y + 1.2, TOWER.z); b.rotation.y = (Math.random() - 0.5) * 0.3;
    this.scene.add(b); this.tower.push(b);
    this.tween(0.35, (k) => { b.position.y = y + 1.2 * (1 - ease(k)); });
    this.tick(() => {
      g.busy = true;
      this.sparkle(TOWER.x, 0.4 + g.need * 0.3, TOWER.z, '🎉');
      chatQ(t('ho.tower'));
      this.reward();
      setTimeout(() => { if (this.game === g) this.endGame(); }, 2600);
    });
  }

  // Memory: Kärtchen paarweise aufdecken, nichts geht verloren
  memory() {
    const g = this.game, ui = this.app.ui, big = this.app.profile.level === 'big';
    const board = g.board = {};
    const pairs = big ? 4 : 3;
    const icons = [...MEMO].sort(() => Math.random() - 0.5).slice(0, pairs);
    const cards = [...icons, ...icons].sort(() => Math.random() - 0.5);
    const box = h('div', 'panel memo-panel');
    const tt = h('div', 'set-title', '🃏 '); tt.appendChild(wordEl('ho.memory')); box.appendChild(tt);
    const grid = h('div', 'memo-grid' + (big ? ' big' : ''));
    let open = [], found = 0, lock = false;
    cards.forEach((ic) => {
      const c = h('button', 'memo-card', `<span class="memo-back">🐾</span><span class="memo-front">${ic}</span>`);
      onTap(c, () => {
        if (lock || c.classList.contains('up')) return;
        sfx.tap(); c.classList.add('up'); open.push([c, ic]);
        if (open.length < 2) return;
        const [[a, x], [b, y]] = open; open = [];
        if (x === y) {
          a.classList.add('found'); b.classList.add('found'); sfx.chime(); found++;
          if (found === pairs) board.done = true, setTimeout(() => {
            if (this.game !== g || g.board !== board) return;
            ui.closeModal();
            this.counterEl.textContent = '⭐';
            this.reward();
            setTimeout(() => { if (this.game === g) this.endGame(); }, 2200);
          }, 800);
        } else { lock = true; setTimeout(() => { a.classList.remove('up'); b.classList.remove('up'); lock = false; }, 1000); }
      });
      grid.appendChild(c);
    });
    box.appendChild(grid);
    box.appendChild(this.swapBtn('🧩 ', 'ho.puzzle', () => this.puzzle()));
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
  }

  // Knopf zum Wechseln zwischen Memory und Puzzle
  swapBtn(icon, key, fn) {
    const b = h('button', 'big-btn puz-swap', icon); b.appendChild(wordEl(key));
    // nach dem Fertigwerden nicht mehr wechseln (der Stern kommt gleich)
    onTap(b, () => { if (this.game?.board?.done) return; sfx.tap(); fn(); });
    return b;
  }

  // Puzzle: ein Bild in Teile geschnitten; zwei Teile antippen = tauschen. Klein 2×2, groß 3×3.
  puzzle() {
    const g = this.game, ui = this.app.ui, big = this.app.profile.level === 'big';
    const board = g.board = {};
    const n = big ? 3 : 2, S = 300;
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    const scenes = [['#bfe6ff', '#9fd38a', '🐱', '☀️', '🌷'], ['#ffe0ea', '#ffd9a0', '🐶', '🎈', '🦴'], ['#d6f0ff', '#8fd0ff', '🐟', '🫧', '🐚'], ['#fff3c4', '#a8dc9a', '🐰', '🥕', '🌼']];
    const [sky, ground, hero, a1, a2] = pick(scenes);
    x.fillStyle = sky; x.fillRect(0, 0, S, S); x.fillStyle = ground; x.fillRect(0, S * 0.62, S, S * 0.38);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '210px sans-serif'; x.fillText(hero, S / 2, S * 0.54);
    x.font = '70px sans-serif'; x.fillText(a1, S * 0.16, S * 0.16); x.fillText(a2, S * 0.84, S * 0.86);
    x.fillText(a2, S * 0.16, S * 0.86); x.fillText(a1, S * 0.84, S * 0.16);
    x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.strokeRect(0, 0, S, S);
    const url = c.toDataURL();
    const box = h('div', 'panel memo-panel puz-panel');
    const tt = h('div', 'set-title', '🧩 '); tt.appendChild(wordEl('ho.puzzle')); box.appendChild(tt);
    const small = h('img', 'puz-preview'); small.src = url; box.appendChild(small);
    const grid = h('div', 'puz-grid'); grid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    let order = [...Array(n * n).keys()];
    do { order.sort(() => Math.random() - 0.5); } while (order.every((v, i) => v === i));
    let sel = null, done = false;
    const draw = () => {
      grid.innerHTML = '';
      order.forEach((piece, pos) => {
        const tile = h('button', 'puz-tile' + (sel === pos ? ' sel' : '') + (piece === pos ? ' ok' : ''));
        tile.style.backgroundImage = `url(${url})`;
        tile.style.backgroundSize = `${n * 100}% ${n * 100}%`;
        tile.style.backgroundPosition = `${(piece % n) / (n - 1) * 100}% ${Math.floor(piece / n) / (n - 1) * 100}%`;
        onTap(tile, () => {
          if (done) return;
          if (sel === null) { sel = pos; sfx.tap(); return draw(); }
          if (sel === pos) { sel = null; return draw(); }
          [order[sel], order[pos]] = [order[pos], order[sel]]; sel = null; sfx.pop();
          draw();
          if (order.every((v, i) => v === i)) {
            done = true; board.done = true; sfx.chime(); ui.confetti(grid, ['⭐', '🧩', '✨']);
            setTimeout(() => {
              if (this.game !== g || g.board !== board) return;
              ui.closeModal();
              this.counterEl.textContent = '⭐';
              this.reward();
              setTimeout(() => { if (this.game === g) this.endGame(); }, 2200);
            }, 1200);
          }
        });
        grid.appendChild(tile);
      });
    };
    draw();
    box.appendChild(grid);
    box.appendChild(this.swapBtn('🃏 ', 'ho.memory', () => this.memory()));
    box.appendChild(ui.closeBtn());
    ui.openModal(box, 'center');
    chat(t('ho.q.puzzle'));
  }

  pressBaby(id, btn) {
    const g = this.game, b = g.baby;
    sfx.pop(); this.hop(btn);
    if (g.step === 'bottle') {
      this.sparkle(b.position.x, 1.1, b.position.z, '🍼');
      return this.tick(() => {
        // frisch machen: nur angedeutet, man sieht nichts davon
        g.step = 'fresh';
        this.showBar('baby', [{ id: 'fresh', key: 'ho.fresh', html: '🧷 ' }]);
        this.counterEl.textContent = '🧷';
        this.setTask(t('ho.q.fresh'));
      });
    }
    if (g.step === 'fresh') {
      for (let i = 0; i < 3; i++) this.sparkle(b.position.x, 1.0, b.position.z, '✨');
      chatQ(t('ho.freshDone'));
      g.step = 'rock'; g.k = 0; g.need = 4;
      this.showBar('baby', [{ id: 'rock', key: 'ho.rock', html: '🎵 ' }]);
      this.counterEl.textContent = `0/${g.need}`;
      this.setTask(raw('ho.q.rock').replace('{n}', g.need));
      return;
    }
    // wiegen: das Bettchen schaukelt, leise Töne
    playNote([523, 440, 392, 330][g.k % 4], 0.6);
    this.tween(0.6, (k) => { this.crib.rotation.z = Math.sin(k * Math.PI * 2) * 0.08; });
    this.tick(() => {
      g.busy = true;
      this.sparkle(b.position.x, 1.2, b.position.z, '💤');
      chatQ(t('ho.babySleeps'));
      this.reward();
      setTimeout(() => { if (this.game === g) this.endGame(); }, 2600);
    });
  }

  sparkle(x, y, z, icon) {
    const sp = iconSprite(icon, 0.45);
    sp.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.3);
    this.scene.add(sp);
    this.tween(1.0, (k) => { sp.position.y += 0.01; sp.material.opacity = 1 - k; }, () => this.scene.remove(sp));
  }

  cleanup(g) {
    (g.objs || []).forEach(o => this.scene.remove(o));
    clearTimeout(g.nightT);
    document.querySelectorAll('.night-ov').forEach(e => e.remove());
    const L = this.party.leader;
    L.sitHeight = undefined; L.group.rotation.x = 0;
    if (g.type === 'bath' || g.type === 'bed' || g.type === 'bigbed') {
      const sp = this.stations[g.type].spot; L.position.set(sp[0], 0, sp[1]);
    }
    this.crib.rotation.z = 0;
    this.cats?.forEach(c => { c.busy = false; });
    if (g.type === 'memory' && this.app.ui.modal.querySelector('.memo-panel')) this.app.ui.closeModal();
  }

  exit() {
    document.querySelectorAll('.night-ov').forEach(e => e.remove());
    super.exit();
  }

  updateExtra(dt, time) {
    for (const c of this.cats || []) c.update(dt, time, () => this.freeSpot());
    for (const p of this.folks || []) {
      if (!p.baby && !p.moving && (p.idleT -= dt) <= 0) {
        p.idleT = rand(5, 12);
        const to = this.freeSpot();
        if (to && Math.random() < 0.6) p.walkTo(this.grid.find(p.position, to));
        else p.lookAround();
      }
      p.update(dt, time);
    }
    for (const b of this.babies || []) b.position.y = 0;
  }
}

// ---------- Familie zusammenstellen ----------
export function openFamily(app, onDone) {
  const ui = app.ui, p = app.profile;
  p.family = p.family || [];
  const box = h('div', 'panel family-panel');
  const tt = h('div', 'set-title', '👪 '); tt.appendChild(wordEl('ho.family')); box.appendChild(tt);
  const list = h('div', 'fam-list');
  const add = h('div', 'fam-add');
  const count = h('div', 'fam-count');
  const render = () => {
    list.innerHTML = '';
    const me = h('div', 'fam-card me');
    if (p.portrait) me.appendChild(Object.assign(document.createElement('img'), { src: p.portrait, className: 'fam-portrait' }));
    else me.appendChild(h('span', 'fam-ico', '🙂'));
    me.appendChild(wordEl('ho.me', { cls: 'small' }));
    list.appendChild(me);
    p.family.forEach((m, i) => {
      const role = ROLES.find(r => r.id === m.role) || ROLES[0];
      const c = h('div', 'fam-card');
      const ico = h('button', 'fam-ico', role.icon);
      ico.style.background = ['#e8463c', '#3c8ce8', '#f5c531', '#45b860', '#9a5ce0', '#ff8fb8', '#ff9a2e', '#2ec4c4'][m.colors?.shirt ?? 0];
      onTap(ico, () => { m.colors = { ...(m.colors || randomColors()), shirt: ((m.colors?.shirt ?? 0) + 1) % 8 }; sfx.pop(); app.saveProfile(); render(); });
      const name = h('input', 'fam-name');
      name.value = m.name || ''; name.placeholder = t('ho.role.' + role.id); name.maxLength = 14;
      name.addEventListener('input', () => { m.name = name.value; app.saveProfile(); });
      name.addEventListener('click', (e) => e.stopPropagation());
      const del = h('button', 'fam-del', '✕');
      onTap(del, () => { p.family.splice(i, 1); sfx.tap(); app.saveProfile(); render(); });
      c.append(ico, name, del);
      list.appendChild(c);
    });
    const n = familyCount(app);
    count.textContent = `${n} / ${FAMILY_MAX}`;
    add.querySelectorAll('button').forEach(b => { b.disabled = n >= FAMILY_MAX; });
  };
  for (const r of ROLES) {
    const b = h('button', 'seg-btn fam-addbtn', `<span class="seg-icon">${r.icon}</span>`);
    b.appendChild(wordEl('ho.role.' + r.id, { cls: 'tiny' }));
    onTap(b, () => {
      if (familyCount(app) >= FAMILY_MAX) return;
      sfx.pop(); say(t('ho.role.' + r.id));
      const m = { role: r.id, name: '', colors: randomColors() };
      if (r.baby) m.look = Math.random() < 0.5 ? 'girl' : 'boy';
      p.family.push(m); app.saveProfile(); render();
    });
    add.appendChild(b);
  }
  const hint = h('div', 'fam-hint'); hint.appendChild(wordEl('ho.famHint', { cls: 'tiny' }));
  const done = h('button', 'big-btn play', '✔ '); done.appendChild(wordEl('cs.done', { cls: 'small' }));
  onTap(done, () => { sfx.chime(); ui.closeModal(); onDone && onDone(); });
  box.append(list, count, add, hint, done);
  ui.openModal(box, 'center');
  render();
  sayQueue(t('ho.famSay'));
}

// Beim ersten Spielen: "Nur ich" oder "Meine Familie"
export function askFamily(app, then) {
  const ui = app.ui, p = app.profile;
  const box = h('div', 'panel family-ask');
  box.appendChild(h('div', 'intro-pic', '<span class="intro-biscat">🏠</span>'));
  const q = h('div', 'intro-text'); q.appendChild(wordEl('ho.ask', { cls: 'small' })); box.appendChild(q);
  const row = h('div', 'intro-nav');
  const solo = h('button', 'big-btn', '🧍 '); solo.appendChild(wordEl('ho.solo', { cls: 'small' }));
  const fam = h('button', 'big-btn play', '👨‍👩‍👧 '); fam.appendChild(wordEl('ho.withFam', { cls: 'small' }));
  row.append(solo, fam); box.appendChild(row);
  const finish = () => { p.familyAsked = true; app.saveProfile(); then && then(); };
  onTap(solo, () => { sfx.pop(); ui.closeModal(); finish(); });
  onTap(fam, () => { sfx.pop(); openFamily(app, finish); });
  ui.openModal(box, 'center');
  sayQueue(t('ho.ask'));
}

// Begleitung nach dem Neustart wieder dazuholen (nur bei einer Figur)
export function applyCompanion(app) {
  const p = app.profile, idx = p?.companion;
  app.party?.removeGuest();
  if (idx == null || !app.party || app.party.members.length > 1) return;
  const m = (p.family || [])[idx];
  if (!m || m.role === 'baby') { p.companion = null; return; }
  app.party.addGuest(familyPerson(m));
}
