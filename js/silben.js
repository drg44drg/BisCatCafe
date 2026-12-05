// Einfache deutsche Silbentrennung für Leseanfänger.
// Regeln: Zwischen zwei Selbstlauten geht ein Mitlaut zur nächsten Silbe
// (Ka|ter), von mehreren nur der letzte (Kat|ze, Hun|de).
// ch, sch, ck, ph, qu bleiben zusammen (la|chen, Fla|sche, Zu|cker).
// ei, ai, au, eu, äu, ie und Doppel-Selbstlaute zählen als ein Laut.
// Wo die Regel nicht passt (vor allem bei zusammengesetzten Wörtern),
// setzt man im Text selbst Striche: "Schnee|flo|cke". Dann wird nichts
// automatisch getrennt.

const VOWELS = 'aeiouäöüy';
const GROUPS = ['eu', 'äu', 'ei', 'ai', 'au', 'ie', 'aa', 'ee', 'oo'];
const UNITS = ['sch', 'ch', 'ck', 'ph', 'qu'];

function isV(c) { return VOWELS.includes(c); }

// Wörter, bei denen die Regel danebenliegt
const EXCEPTIONS = {
  mausangel: 'maus|an|gel', erfrieren: 'er|frie|ren', überall: 'ü|ber|all',
  gestern: 'ges|tern', häschen: 'häs|chen', röschen: 'rös|chen', bisschen: 'biss|chen',
};
// Vorsilben ge-, ver-, zer- vor zwei Mitlauten: ge|schneit, ver|steckt
const PREFIX = /^(ge|ver|zer)(?=[bcdfghjklmnpqrstvwxzß]{2})/;

function keepCase(word, pattern) {
  let out = '', j = 0;
  for (const ch of pattern) { if (ch === '|') out += '|'; else out += word[j++]; }
  return out;
}

// Ein Wort ohne Satzzeichen in Silben zerlegen
export function syllabify(word) {
  if (word.includes('|') || word.length < 4) return word;
  const low = word.toLowerCase();
  if (EXCEPTIONS[low]) return keepCase(word, EXCEPTIONS[low]);
  const pm = low.match(PREFIX);
  if (pm && low.length > pm[1].length + 3) {
    const rest = syllabify(word.slice(pm[1].length));
    return word.slice(0, pm[1].length) + '|' + rest;
  }
  // Silbenkerne finden
  const nuclei = [];
  let i = 0;
  while (i < low.length) {
    if (low[i] === 'q' && low[i + 1] === 'u') { i += 2; continue; }
    if (isV(low[i])) {
      const g = GROUPS.find(gr => low.startsWith(gr, i) );
      const len = g ? 2 : 1;
      nuclei.push([i, i + len]);
      i += len;
    } else i++;
  }
  if (nuclei.length < 2) return word;
  const cuts = [];
  for (let k = 0; k < nuclei.length - 1; k++) {
    const a = nuclei[k][1], b = nuclei[k + 1][0];
    if (a === b) { cuts.push(a); continue; } // zwei Selbstlaute nebeneinander: Ka|o
    // Mitlaute zwischen a und b in Einheiten zerlegen
    const units = [];
    let p = a;
    while (p < b) {
      const u = UNITS.find(un => low.startsWith(un, p) && p + un.length <= b);
      const len = u ? u.length : 1;
      units.push([p, p + len]);
      p += len;
    }
    cuts.push(units[units.length - 1][0]);
  }
  let out = '', last = 0;
  for (const c of cuts) { out += word.slice(last, c) + '|'; last = c; }
  return out + word.slice(last);
}

// Ganzen Text trennen; Satzzeichen bleiben erhalten.
export function syllabifyText(text) {
  return text.split(/(\s+)/).map(tok => {
    if (/^\s+$/.test(tok) || !tok) return tok;
    const m = tok.match(/^([^A-Za-zÄÖÜäöüß|]*)([A-Za-zÄÖÜäöüß|'’-]+?)([^A-Za-zÄÖÜäöüß|]*)$/);
    if (!m) return tok;
    // Bindestrich-Wörter getrennt behandeln
    const core = m[2].split('-').map(syllabify).join('-');
    return m[1] + core + m[3];
  }).join('');
}
