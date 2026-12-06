// Leseheft (nur Deutsch): selbst geschriebene Leseblätter nach der Silbenmethode.
// Reihenfolge der neuen Buchstaben wie im Buchstabenhaus (Haus 1: M L O A I S T, Haus 2: E N D U P K,
// Haus 3: B F Ei R H W). Grundsätze (Leselehrgänge nach der Silbenmethode): erst Dauerlaute und Vokale,
// offene Silben (ma, lo) vor geschlossenen (am, Mast), Wörter nur aus bekannten Buchstaben,
// wenige Merkwörter (*so*) zum Ganzlesen, Bilder [🏠 Haus] für noch nicht lesbare Wörter.
// Alle Namen, Wörter und Sätze sind selbst ausgedacht; viele Figuren sind Katzen aus dem Spiel.

export const SHEETS = [
  { letter: 'M', add: 'mloa', title: 'Mm',
    words: ['Ma|ma', 'O|ma', 'La|ma', 'Mo|mo', 'Al|ma', 'mal'],
    sentences: ['Mo|mo *ist* *im* [🏠 Haus].', 'Ma|ma *und* O|ma.', 'O|ma [❤️ mag] Mo|mo.', 'Al|ma *ist* *am* [🌊 Meer].', 'La|ma Lo|lo *ist* *am* [🌳 Baum].'],
    blitz: ['Ma|ma', 'O|ma', 'La|ma', 'Mo|mo', 'mal', 'Al|ma'] },
  { letter: 'I', add: 'i', title: 'Ii',
    words: ['Mi|mi', 'Li|mo', 'li|la', 'Lil|li', 'Mi|lo'],
    sentences: ['Mi|mi *ist* *im* [🧺 Korb].', 'Mo|mo *und* Mi|mi [🎾 spielen].', 'O|ma [❤️ mag] Li|mo.', 'Lil|li *ist* *am* [🚪 Tor].', '*Ich* [❤️ mag] Mi|mi.'],
    blitz: ['Mi|mi', 'Li|mo', 'li|la', 'Lil|li', 'Mo|mo', 'mal'] },
  { letter: 'S', add: 's', title: 'Ss',
    words: ['Sa|mi', 'so', 'los', 'als', 'Mais', 'Sa|la|mi'],
    sentences: ['Sa|mi *und* Mi|mi.', 'Mo|mo [😋 isst] Sa|la|mi.', 'Los, Sa|mi, los!', 'Sa|mi *ist* *im* [🛁 Bad].', 'Mi|mi *ist* so [😴 müde].', 'La|mas [😋 fressen] Mais.'],
    blitz: ['so', 'los', 'Mais', 'Sa|mi', 'Ma|mas', 'Mi|mis'] },
  { letter: 'T', add: 't', title: 'Tt',
    words: ['Ot|to', 'Lot|ta', 'satt', 'Mast', 'Mist', 'At|las', 'Tal'],
    sentences: ['Ot|to *ist* satt.', 'Lot|ta *ist* *im* [⛵ Boot] *am* Mast.', 'Mi|mi *ist* *mit* Mo|mo *im* [🌼 Garten].', 'Ot|to [🔍 sucht] *im* At|las.', 'Mist, Mo|mo *ist* *im* [🪣 Eimer]!'],
    blitz: ['satt', 'Mist', 'Mast', 'mit', 'At|las', 'Lot|ta'] },
  { letter: 'E', add: 'e', title: 'Ee',
    words: ['E|sel', 'Tee', 'See', 'Tas|se', 'To|ma|te', 'Ses|sel', 'E|mil'],
    sentences: ['E|sel E|mil *ist* *am* See.', '*Ich* [❤️ mag] To|ma|ten.', 'Lot|ta [🥤 trinkt] Tee.', 'Mo|mo *ist* *im* Ses|sel.', 'E|sel *und* La|ma [🚶 gehen] *mit* O|ma.'],
    blitz: ['Tee', 'See', 'es', 'E|sel', 'Tas|se', 'To|ma|te'] },
  { letter: 'N', add: 'n', title: 'Nn',
    words: ['Na|la', 'Na|se', 'Nest', 'En|te', 'Son|ne', 'Ten|nis', 'nein'],
    sentences: ['Na|la [👀 sieht] En|ten *am* See.', 'Na|se *an* Na|se: Mo|mo *und* Na|la.', '*Ich* [❤️ mag] Son|ne.', 'Ten|nis *ist* toll.', 'Ni|na *ist* *mit* Ot|to *im* Tal.'],
    blitz: ['an', 'in', 'nein', 'Na|se', 'En|te', 'Son|ne'] },
  { letter: 'D', add: 'd', title: 'Dd',
    words: ['da', 'Di|no', 'Do|se', 'Sand', 'Mond', 'En|de'],
    sentences: ['Da *ist* *der* Di|no.', 'Di|no *und* Mo|mo *im* Sand.', '*In* *der* Do|se *ist* Sa|lat.', 'Na|la *und* Di|no [🏃 rennen] *im* Sand.', 'Ma|ma, da! *Der* Mond!'],
    blitz: ['da', 'das', 'und', 'Sand', 'Mond', 'Do|se'] },
  { letter: 'U', add: 'u', title: 'Uu',
    words: ['Lu|na', 'Tun|nel', 'Nu|deln', 'Mut', 'du', 'um'],
    sentences: ['Lu|na *ist* *im* Tun|nel.', 'Lu|na [❤️ mag] Nu|deln.', 'Du *und* *ich*.', 'Mo|mo [💪 hat] Mut.', 'O|ma *ist* *mit* Lu|na *im* Mu|se|um.'],
    blitz: ['du', 'um', 'nun', 'Mut', 'Lu|na', 'Tun|nel'] },
  { letter: 'P', add: 'p', title: 'Pp',
    words: ['Pa|pa', 'Po|ny', 'Pu|ma', 'Sup|pe', 'Lam|pe', 'Pin|sel', 'Pal|me'],
    sentences: ['Pa|pa *und* Ma|ma *am* See.', 'Po|ny Pi|po *ist* *im* Stall.', 'Pa|pa [🍲 kocht] Sup|pe.', 'Ma|ma malt *mit* *dem* Pin|sel.', '*Ich* [❤️ mag] Pal|men.'],
    blitz: ['Pa|pa', 'Pu|ma', 'Sup|pe', 'Lam|pe', 'Pin|sel', 'Pup|pe'] },
  { letter: 'K', add: 'k', title: 'Kk',
    words: ['Keks', 'Ki|ki', 'Ki|no', 'Ka|mel', 'Kak|tus', 'Kis|sen', 'kalt'],
    sentences: ['Keks *ist* *ein* Ka|ter.', '*Im* Ki|no *ist* *es* dun|kel.', 'Ka|mel Ka|mi *ist* *im* Sand.', '*Der* Kak|tus [🌵 sticht].', 'Ki|ki *ist* *im* Kis|sen.', 'Pa|pa *und* O|ma [😋 essen] Kek|se.'],
    blitz: ['Ki|no', 'Keks', 'Ka|mel', 'Kis|te', 'kalt', 'Kak|tus'] },
  { letter: 'B', add: 'b', title: 'Bb',
    words: ['Ball', 'Bus', 'Bett', 'Ba|na|ne', 'Be|sen', 'bin'],
    sentences: ['*Bis|cat* *und* *der* Ball.', 'Mo|mo [❤️ mag] Ba|na|nen.', '*Ich* bin *im* Bus.', 'Ba|by Bo *ist* *im* Bett.', 'O|ma *ist* *im* Bad *mit* Bo.'],
    blitz: ['Ball', 'Bus', 'bin', 'Bett', 'Ba|na|ne', 'Be|sen'] },
  { letter: 'F', add: 'f', title: 'Ff',
    words: ['Fee', 'Fell', 'Saft', 'So|fa', 'Fo|to', 'O|fen', 'Ta|fel'],
    sentences: ['*Die* Fee *ist* *am* Fluss.', 'Mo|mo *ist* *auf* *dem* So|fa.', 'Pa|pa [📸 macht] *ein* Fo|to.', 'O|ma *ist* *am* O|fen.', '*Ich* [❤️ mag] Saft.'],
    blitz: ['Saft', 'So|fa', 'Fo|to', 'Fell', 'Ta|fel', 'O|fen'] },
  { letter: 'Ei', add: 'ei', title: 'Ei ei',
    words: ['Ei', 'Eis', 'mein', 'dein', 'Seil', 'Lei|ne', 'klein'],
    sentences: ['Mo|mo *und* *ich* [😋 essen] Eis.', 'Mi|mi *ist* *an* *der* Lei|ne.', 'Ein Ei *ist* *im* Nest.', '*Das* Seil *ist* fein.', 'Kei|ne Sei|fe *im* Eis!'],
    blitz: ['mein', 'dein', 'Eis', 'Seil', 'Lei|ne', 'klein'] },
  { letter: 'R', add: 'r', title: 'Rr',
    words: ['rot', 'Rad', 'Tor', 'Ro|se', 'Ra|be', 'Ra|sen', 'Ro|bo|ter'],
    sentences: ['*Der* Ro|bo|ter *ist* rot.', 'Ma|ma [🚲 fährt] Rad.', 'Ein Ra|be *ist* *am* Tor.', 'Ro|sen *sind* rot.', 'Ra|ke|te Ri|ta [🚀 fliegt] *zum* Mond.'],
    blitz: ['rot', 'Rad', 'Tor', 'Ro|se', 'Ra|be', 'Ra|sen'] },
  { letter: 'H', add: 'h', title: 'Hh',
    words: ['Hut', 'Hof', 'Hund', 'Ha|se', 'Ho|se', 'hal|lo', 'Him|mel'],
    sentences: ['Hal|lo, Ha|se!', '*Der* Hund *ist* *im* Hof.', 'Pa|pa hat ei|nen Hut.', '*Die* Ho|se *ist* rot.', '*Im* Him|mel *ist* ein Ra|be.'],
    blitz: ['Hut', 'Hof', 'Hund', 'Ha|se', 'Ho|se', 'hal|lo'] },
  { letter: 'W', add: 'w', title: 'Ww',
    words: ['Wal', 'Wind', 'Wurm', 'wir', 'Wol|le', 'Wol|ke', 'Was|ser'],
    sentences: ['Wol|ke *und* Mi|mi [🧶 spielen] *mit* Wol|le.', '*Der* Wal *ist* *im* Was|ser.', 'Wir [🏊 schwimmen] *im* Was|ser.', '*Der* Wind *ist* kalt.', 'Wo *ist* *der* Wurm?'],
    blitz: ['wir', 'wo', 'Wal', 'Wind', 'Wol|le', 'Was|ser'] },
];

const VOWELS = ['a', 'o', 'i', 'e', 'u', 'ei'];
// bekannte Buchstaben bis einschließlich Blatt n
export function knownUpTo(n) {
  let s = '';
  for (let i = 0; i <= n; i++) s += SHEETS[i].add;
  const vowels = VOWELS.filter(v => v === 'ei' ? s.includes('ei') : s.replace('ei', '').includes(v) || (v !== 'e' && v !== 'i' && s.includes(v)));
  const cons = [...new Set(s.replace(/ei/g, '').split('').filter(c => !'aoieu'.includes(c)))];
  return { vowels, cons };
}

const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

// Silben für Tabelle und Silbenmonster: offene (ma) und ab Blatt 4 auch umgekehrte (am)
export function syllables(n) {
  const { vowels, cons } = knownUpTo(n);
  const open = [], closed = [];
  for (const c of cons) for (const v of vowels) { open.push(c + v); if (v !== 'ei' && c !== 'h' && c !== 'w') closed.push(v + c); }
  return { open, closed: n >= 2 ? closed : [] };
}

export function syllableTable(n, count = 24) {
  const { open, closed } = syllables(n);
  const pool = open.concat(closed.filter(() => Math.random() < 0.5));
  const out = [];
  for (let i = 0; i < count; i++) { const s = pool[Math.floor(Math.random() * pool.length)]; out.push(Math.random() < 0.35 ? cap(s) : s); }
  return out;
}

export function monsterRows(n, rows = 4) {
  const { open } = syllables(n);
  return Array.from({ length: rows }, (_, r) => {
    const len = 2 + Math.min(2, Math.floor((n + r) / 4)) + (r % 2);
    const parts = Array.from({ length: Math.min(4, len) }, () => open[Math.floor(Math.random() * open.length)]);
    parts[0] = cap(parts[0]);
    return parts.join('|');
  });
}

// Satz in Teile zerlegen: { t: 'Ma|ma', merk?: true } oder { pic: '🏠', w: 'Haus' } oder { p: '.' }
export function parseSentence(s) {
  const out = [];
  const re = /\[(\S+) ([^\]]+)\]|\*([^*]+)\*|([A-Za-zÄÖÜäöüß|]+)|([.,!?:])/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1]) out.push({ pic: m[1], w: m[2] });
    else if (m[3]) out.push({ t: m[3], merk: true });
    else if (m[4]) out.push({ t: m[4] });
    else if (m[5]) out.push({ p: m[5] });
  }
  return out;
}

// Vorlese-Text eines Satzes (Bildwörter ausgeschrieben, ohne Silbenstriche)
export function sentenceSpeech(s) {
  return parseSentence(s).map(p => p.p ? p.p : (p.pic ? p.w : p.t.replace(/\|/g, ''))).join(' ').replace(/ ([.,!?:])/g, '$1');
}

// alles, was vorgelesen werden kann (für die Stimm-Aufnahmen)
export function speechList() {
  const out = new Set();
  SHEETS.forEach((sh, i) => {
    for (const w of [...sh.words, ...sh.blitz]) out.add(w.replace(/\|/g, ''));
    for (const s of sh.sentences) { out.add(sentenceSpeech(s)); for (const p of parseSentence(s)) if (!p.p) out.add(p.pic ? p.w : p.t.replace(/\|/g, '')); }
    const { open, closed } = syllables(i);
    for (const x of [...open, ...closed]) out.add(x);
  });
  return [...out];
}
