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
  // ---------- Haus 4 ----------
  { letter: 'G', c: 'g', title: 'Gg',
    words: ['Gans', 'Ga|bel', 'I|gel', 'Gold', 'Na|gel', 'gut'],
    sentences: ['I|gel I|go *ist* *im* Gras.', 'Ga|bi hat ei|ne Gans.', '*Die* Ga|bel *ist* *aus* Gold.', 'Mo|mo mag Nu|deln *mit* Gras? Nein!', '[🌙 Gu|te Nacht], I|gel!'],
    blitz: ['gut', 'Gans', 'Ga|bel', 'I|gel', 'Gold', 'le|gen'] },
  { letter: 'Au', v: 'au', title: 'Au au',
    words: ['Au|to', 'Maus', 'Haus', 'Baum', 'laut', 'Frau', 'Rau|pe'],
    sentences: ['*Die* Maus *ist* *im* Haus.', '*Das* Au|to *ist* laut.', '*Die* Rau|pe *ist* *auf* *dem* Baum.', 'Ei|ne Frau kauft ein Brot.', 'Lauf, Maus, lauf!'],
    blitz: ['auf', 'aus', 'Maus', 'Haus', 'Baum', 'laut'] },
  { letter: 'Sch', c: 'sch', title: 'Sch sch',
    words: ['Schaf', 'Fisch', 'Schu|le', 'Ta|sche', 'Schal', 'Du|sche', 'schön'],
    sentences: ['*Das* Schaf *ist* schön.', 'Mi|mi [😋 frisst] ei|nen Fisch.', 'Lot|ta geht *in* *die* Schu|le.', '*Der* Schal *ist* *in* *der* Ta|sche.', 'Pa|pa *ist* un|ter *der* Du|sche.'],
    blitz: ['Schaf', 'Fisch', 'Schu|le', 'Ta|sche', 'Schal', 'schön'] },
  { letter: 'ie', v: 'ie', title: 'ie',
    words: ['Bie|ne', 'Tier', 'Brief', 'Rie|se', 'Wie|se', 'lieb', 'sie'],
    sentences: ['*Die* Bie|ne *ist* *auf* *der* Wie|se.', '*Der* Rie|se *ist* lieb.', 'Sie hat ei|nen Brief.', 'Ein Tier *ist* *im* Gras.', 'Lie|be Ma|ma!'],
    blitz: ['sie', 'die', 'wie', 'lieb', 'Tier', 'Wie|se'] },
  { letter: 'Z', c: 'z', title: 'Zz',
    words: ['Ze|bra', 'Zahn', 'Zug', 'Zelt', 'Piz|za', 'Zi|tro|ne', 'Herz'],
    sentences: ['*Das* Ze|bra *ist* *im* Zoo.', '*Der* Zug *ist* rot.', 'Wir sind *im* Zelt.', 'Ich es|se Piz|za.', 'Zi|tro|nen sind sau|er.'],
    blitz: ['zu', 'Zug', 'Zoo', 'Zahn', 'Zelt', 'Herz'] },
  { letter: 'Eu', v: 'eu', title: 'Eu eu',
    words: ['Eu|le', 'Feu|er', 'neu', 'heu|te', 'Freund', 'Leu|te'],
    sentences: ['*Die* Eu|le *ist* *im* Baum.', 'Heu|te *ist* *das* Feu|er warm.', 'Mein Freund *ist* E|mil.', '*Das* Zelt *ist* neu.', '*Die* Leu|te tan|zen.'],
    blitz: ['neu', 'heu|te', 'Eu|le', 'Feu|er', 'Freund', 'Leu|te'] },
  { letter: 'Ch', c: 'ch', title: 'Ch ch',
    words: ['Buch', 'Dach', 'Koch', 'Milch', 'Licht', 'la|chen', 'Dra|che'],
    sentences: ['Ich le|se ein Buch.', '*Der* Koch kocht Sup|pe.', '*Die* Kat|ze *ist* *auf* *dem* Dach.', 'Mo|mo trinkt Milch.', '*Der* Dra|che lacht.'],
    blitz: ['ich', 'Buch', 'Dach', 'Milch', 'Licht', 'la|chen'] },
  // ---------- Haus 5 ----------
  { letter: 'Sp', c: 'sp', title: 'Sp sp',
    words: ['Spiel', 'Spin|ne', 'Spa|ten', 'spie|len', 'Sport'],
    sentences: ['Wir spie|len *im* Gar|ten.', '*Die* Spin|ne *ist* klein.', 'Sport *ist* toll.', 'Mo|mo spielt *mit* *dem* Ball.', 'Pa|pa hat ei|nen Spa|ten.'],
    blitz: ['Spiel', 'Sport', 'Spin|ne', 'spie|len', 'Spa|ten', 'spät'] },
  { letter: 'St', c: 'st', title: 'St st',
    words: ['Stern', 'Stuhl', 'Stein', 'Stift', 'Stall', 'Stadt'],
    sentences: ['*Der* Stern *ist* *am* Him|mel.', 'O|ma sitzt *auf* *dem* Stuhl.', '*Die* Kuh *ist* *im* Stall.', 'Ich ma|le *mit* *dem* Stift.', 'Wir fah|ren *in* *die* Stadt.'],
    blitz: ['Stern', 'Stein', 'Stift', 'Stall', 'Stuhl', 'Stadt'] },
  { letter: 'Ä', v: 'ä', title: 'Ä ä',
    words: ['Bär', 'Kä|se', 'Mäd|chen', 'Äp|fel', 'Hän|de', 'Kä|fer'],
    sentences: ['*Der* Bär isst Ho|nig.', '*Das* Mäd|chen hat zwei Hän|de.', '*Die* Maus mag Kä|se.', '*Der* Kä|fer *ist* rot.', '*Im* Korb sind Äp|fel.'],
    blitz: ['Bär', 'Kä|se', 'Kä|fer', 'Hän|de', 'Äp|fel', 'Mäd|chen'] },
  { letter: 'Ö', v: 'ö', title: 'Ö ö',
    words: ['Lö|we', 'Mö|we', 'Öl', 'hö|ren', 'bö|se', 'Bröt|chen'],
    sentences: ['*Der* Lö|we *ist* stark.', '*Die* Mö|we *ist* *am* Meer.', 'Ich hö|re Mu|sik.', '*Das* Bröt|chen *ist* warm.', '*Der* Lö|we *ist* nicht bö|se.'],
    blitz: ['Öl', 'Lö|we', 'Mö|we', 'bö|se', 'hö|ren', 'schön'] },
  { letter: 'Ü', v: 'ü', title: 'Ü ü',
    words: ['Tür', 'grün', 'mü|de', 'Müt|ze', 'Kü|che', 'ü|ber'],
    sentences: ['*Die* Tür *ist* grün.', 'Mo|mo *ist* mü|de.', '*Die* Müt|ze *ist* warm.', 'O|ma *ist* *in* *der* Kü|che.', 'Ü|ber *dem* Haus *ist* ein Re|gen|bo|gen.'],
    blitz: ['Tür', 'grün', 'mü|de', 'Müt|ze', 'Kü|che', 'ü|ber'] },
  { letter: 'ng', fin: 'ng', title: 'ng',
    words: ['Ring', 'lang', 'eng', 'sin|gen', 'Zan|ge', 'Schlan|ge'],
    sentences: ['*Die* Schlan|ge *ist* lang.', 'Wir sin|gen ein Lied.', '*Der* Ring *ist* *aus* Gold.', '*Die* Zan|ge *ist* *im* Kas|ten.', '*Der* Weg *ist* eng.'],
    blitz: ['lang', 'Ring', 'eng', 'sin|gen', 'Zan|ge', 'Schlan|ge'] },
  { letter: 'Äu', v: 'äu', title: 'Äu äu',
    words: ['Mäu|se', 'Bäu|me', 'Häu|ser', 'träu|men', 'läuft'],
    sentences: ['Zwei Mäu|se sind *im* Haus.', '*Im* Park sind vie|le Bäu|me.', 'Ich träu|me von Kat|zen.', '*Die* Häu|ser sind bunt.', '*Die* Maus läuft weg.'],
    blitz: ['Mäu|se', 'Bäu|me', 'Häu|ser', 'träu|men', 'läuft', 'Kräu|ter'] },
  { letter: 'V', c: 'v', title: 'Vv',
    words: ['Vo|gel', 'Va|ter', 'viel', 'vier', 'Va|se', 'von'],
    sentences: ['*Der* Vo|gel singt.', 'Va|ter hat vier Äp|fel.', '*In* *der* Va|se sind Blu|men.', 'Vie|le Vö|gel sind *im* Baum.', 'Va|ter *ist* *im* Gar|ten.'],
    blitz: ['viel', 'vier', 'von', 'Vo|gel', 'Va|ter', 'Va|se'] },
  { letter: 'J', c: 'j', title: 'Jj',
    words: ['ja', 'Ja|cke', 'Jun|ge', 'Jahr', 'Ju|li', 'jetzt'],
    sentences: ['Ja, ich kom|me!', '*Der* Jun|ge hat ei|ne Ja|cke.', 'Ein Jahr hat vier Jah|res|zei|ten.', 'Ju|li *ist* ein Mo|nat.', '*Die* Ja|cke *ist* grün.'],
    blitz: ['ja', 'Jahr', 'Jun|ge', 'Ja|cke', 'Ju|li', 'jetzt'] },
  // ---------- Haus 6 ----------
  { letter: 'nk', fin: 'nk', title: 'nk',
    words: ['Bank', 'krank', 'trin|ken', 'On|kel', 'Schrank', 'dan|ke'],
    sentences: ['Dan|ke, O|ma!', 'Wir sit|zen *auf* *der* Bank.', '*Der* On|kel trinkt Tee.', '*Die* Ja|cke *ist* *im* Schrank.', 'Mo|mo *ist* nicht krank.'],
    blitz: ['dan|ke', 'Bank', 'krank', 'trin|ken', 'On|kel', 'Schrank'] },
  { letter: 'ß', fin: 'ß', title: 'ß',
    words: ['Fuß', 'groß', 'Spaß', 'süß', 'Stra|ße', 'hei|ßen'],
    sentences: ['*Der* Ball *ist* groß.', '*Die* Kat|ze *ist* süß.', 'Fuß|ball macht Spaß.', 'Wie heißt du?', '*Die* Stra|ße *ist* lang.'],
    blitz: ['groß', 'süß', 'Fuß', 'Spaß', 'heißt', 'Stra|ße'] },
  { letter: 'X', fin: 'x', title: 'Xx',
    words: ['He|xe', 'Box', 'Ta|xi', 'Max', 'Text', 'Axt'],
    sentences: ['*Die* He|xe hat ei|nen Be|sen.', 'Max fährt Ta|xi.', '*In* *der* Box *ist* ein Ball.', '*Der* Text *ist* kurz.', '*Die* He|xe lacht.'],
    blitz: ['He|xe', 'Box', 'Ta|xi', 'Max', 'Text', 'Axt'] },
  { letter: 'Y', c: 'y', title: 'Yy',
    words: ['Po|ny', 'Ba|by', 'Yak', 'Han|dy', 'Ted|dy'],
    sentences: ['*Das* Po|ny *ist* braun.', '*Das* Ba|by hat ei|nen Ted|dy.', 'Ein Yak *ist* ein Tier.', 'Pa|pa hat ein Han|dy.', '*Das* Ba|by lacht.'],
    blitz: ['Po|ny', 'Ba|by', 'Ted|dy', 'Yak', 'Han|dy', 'Yo|ga'] },
  { letter: 'C', c: 'c', title: 'Cc',
    words: ['Clown', 'Co|mic', 'Cent', 'Co|la', 'Com|pu|ter'],
    sentences: ['*Der* Clown lacht.', 'Ich le|se ei|nen Co|mic.', '*Der* Clown hat ei|ne ro|te Na|se.', 'Pa|pa ar|bei|tet *am* Com|pu|ter.', 'Ich spie|le Cel|lo.'],
    blitz: ['Clown', 'Co|mic', 'Cent', 'Co|la', 'Com|pu|ter', 'Cel|lo'] },
  { letter: 'ck', fin: 'ck', title: 'ck',
    words: ['So|cke', 'Zu|cker', 'De|cke', 'Rock', 'ba|cken', 'Schne|cke'],
    sentences: ['*Die* Schne|cke *ist* lang|sam.', 'Wir ba|cken ei|nen Ku|chen.', '*Die* So|cke *ist* bunt.', '*Der* Zu|cker *ist* süß.', 'Mo|mo liegt *auf* *der* De|cke.'],
    blitz: ['So|cke', 'Zu|cker', 'De|cke', 'Rock', 'ba|cken', 'Schne|cke'] },
  { letter: 'Qu', c: 'qu', title: 'Qu qu',
    words: ['Qual|le', 'Quark', 'quak', 'be|quem', 'Quiz'],
    sentences: ['*Die* Qual|le *ist* *im* Meer.', '*Der* Frosch quakt.', 'Ich es|se Quark.', '*Das* So|fa *ist* be|quem.', 'Quak, quak, quak!'],
    blitz: ['Qual|le', 'Quark', 'quak', 'be|quem', 'Quiz', 'quer'] },
];

// Häuser des Buchstabenhauses: Blatt-Bereiche [von, bis)
export const HOUSES = [[0, 4], [4, 10], [10, 16], [16, 23], [23, 32], [32, 39]];

const VOWELS = ['a', 'o', 'i', 'e', 'u', 'ei'];
// bekannte Laute bis einschließlich Blatt n: Selbstlaute, Mitlaute (vorn) und Endlaute (nur hinten, z. B. ng, ck)
export function knownUpTo(n) {
  let s = '';
  const vowels = [], cons = [], fins = [];
  for (let i = 0; i <= n; i++) {
    const sh = SHEETS[i];
    if (sh.add) s += sh.add;
    if (sh.v) vowels.push(sh.v);
    if (sh.c) cons.push(sh.c);
    if (sh.fin) fins.push(sh.fin);
  }
  const base = VOWELS.filter(v => v === 'ei' ? s.includes('ei') : s.replace('ei', '').includes(v) || (v !== 'e' && v !== 'i' && s.includes(v)));
  const baseCons = [...new Set(s.replace(/ei/g, '').split('').filter(c => !'aoieu'.includes(c)))];
  return { vowels: base.concat(vowels), cons: baseCons.concat(cons), fins };
}

const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const SHORT = ['a', 'o', 'i', 'e', 'u', 'ä', 'ö', 'ü'];
const ONLY_OPEN = ['h', 'w', 'j', 'v', 'y', 'c', 'qu', 'sp', 'z'];

// Silben für Tabelle und Silbenmonster: offene (ma) und ab Blatt 3 auch umgekehrte (am)
export function syllables(n) {
  const { vowels, cons, fins } = knownUpTo(n);
  const open = [], closed = [];
  for (const c of cons) for (const v of vowels) {
    if (c === 'c' && !['a', 'o', 'u'].includes(v)) continue;   // ce, ci klingen anders
    if (c === 'qu' && ['u', 'eu', 'äu', 'ü'].includes(v)) continue;   // quu, queu klingen nicht
    open.push(c + v);
    if (SHORT.includes(v) && !ONLY_OPEN.includes(c)) closed.push(v + c);
  }
  for (const f of fins) for (const v of vowels) if (SHORT.includes(v) || f === 'ß') closed.push(v + f);
  return { open, closed: n >= 2 ? closed : [] };
}

// der neue Laut eines Blatts (für mehr Übung genau damit)
function newest(n) { const sh = SHEETS[n]; return sh.v || sh.c || sh.fin || (sh.add && sh.add.length === 1 ? sh.add : sh.add === 'ei' ? 'ei' : null); }

export function syllableTable(n, count = 24) {
  const { open, closed } = syllables(n);
  const pool = open.concat(closed.filter(() => Math.random() < 0.5));
  const nw = newest(n);
  const fresh = nw ? open.concat(closed).filter(x => x.includes(nw)) : [];
  const out = [];
  for (let i = 0; i < count; i++) {
    const from = fresh.length && Math.random() < 0.5 ? fresh : pool;
    const s = from[Math.floor(Math.random() * from.length)];
    out.push(Math.random() < 0.35 ? cap(s) : s);
  }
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
