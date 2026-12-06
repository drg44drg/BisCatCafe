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

// ---------- Spanisch und Französisch: Silben werden automatisch gesetzt ----------
// Spanisch nach den Schulregeln (Diphthonge bleiben zusammen, starke Vokale a/e/o trennen sich,
// ch, ll, rr und Mitlaut + l/r bleiben zusammen). Französisch vereinfacht nach der Schreibung:
// nebeneinanderstehende Selbstlaute bilden einen Kern (oi, ou, eau), ch/ph/gn/qu bleiben zusammen,
// Doppelmitlaute werden getrennt (pom|me). Wo es nicht passt, im Text selbst "|" setzen.
const RL = {
  es: {
    vowel: 'aeiouáéíóúü', strong: 'aeoáéíóú',
    units: ['ch', 'll', 'rr', 'qu', 'gu'],
    clusters: ['pl', 'bl', 'fl', 'cl', 'gl', 'pr', 'br', 'fr', 'cr', 'gr', 'tr', 'dr', 'ch', 'll', 'rr'],
  },
  fr: {
    vowel: 'aeiouyàâäéèêëîïôöûùüœæ',
    units: ['ch', 'ph', 'th', 'gn', 'qu', 'gu'],
    clusters: ['pl', 'bl', 'fl', 'cl', 'gl', 'pr', 'br', 'fr', 'cr', 'gr', 'tr', 'dr', 'vr', 'ch', 'ph', 'th', 'gn'],
  },
};

function sylLatin(word, lang) {
  const R = RL[lang];
  if (word.length < 3 || word.includes('|')) return word;
  const low = word.toLowerCase();
  const isV = (i) => {
    const c = low[i];
    if (!c) return false;
    if (c === 'y') return lang === 'fr' ? !R.vowel.includes(low[i + 1] || '') || i === 0 ? i > 0 : false : i === low.length - 1 && i > 0;
    if (c === 'u' && i > 0 && (low[i - 1] === 'q' || (low[i - 1] === 'g' && 'eiéèêíë'.includes(low[i + 1] || '')))) return false;   // qu, gue, gui: u ist stumm
    if (c === 'i' && lang === 'es' && false) return true;
    return R.vowel.includes(c);
  };
  // Kerne bestimmen
  const nuclei = [];
  let i = 0;
  while (i < low.length) {
    if (!isV(i)) { i++; continue; }
    let j = i + 1;
    while (j < low.length && isV(j)) {
      if (lang === 'es') {
        const a = low[j - 1], b = low[j];
        const sa = R.strong.includes(a), sb = R.strong.includes(b);
        if (sa && sb) break;               // Hiatus: zwei starke Vokale
      }
      else if ('éèêëï'.includes(low[j]) && !'éèêë'.includes(low[j - 1])) break;   // bou|ée, po|ème, na|ïf
      else if (low[j - 2] === 'o' && low[j - 1] === 'u' && 'aeo'.includes(low[j]) && j + 1 < low.length) break;   // jou|er, chou|et|te, jou|ant
      j++;
    }
    nuclei.push([i, j]);
    i = j;
  }
  if (nuclei.length < 2) return word;
  const cuts = [];
  for (let k = 0; k < nuclei.length - 1; k++) {
    const a = nuclei[k][1], b = nuclei[k + 1][0];
    const cons = low.slice(a, b);
    if (cons.length === 0) { cuts.push(a); continue; }
    // Mitlaute in Einheiten zerlegen (ch, ll ...)
    const units = [];
    let p = 0;
    while (p < cons.length) {
      const u = R.units.find(un => cons.startsWith(un, p) && (un !== 'qu' && un !== 'gu' || true));
      const len = u && p + u.length <= cons.length ? u.length : 1;
      units.push(cons.slice(p, p + len)); p += len;
    }
    let keep;   // wie viele Einheiten zur nächsten Silbe
    if (units.length === 1) keep = 1;
    else {
      const last2 = units[units.length - 2] + units[units.length - 1];
      keep = R.clusters.includes(last2) && units[units.length - 2].length === 1 && units[units.length - 1].length === 1 ? 2 : 1;
      if (units.length === 1) keep = 1;
    }
    const before = units.slice(0, units.length - keep).join('').length;
    cuts.push(a + before);
  }
  let out = '', last = 0;
  for (const c of cuts) { if (c > last && c < word.length) { out += word.slice(last, c) + '|'; last = c; } }
  out += word.slice(last);
  // französisches stummes Schluss-e allein ("-e", "-es", "-ent") bleibt bei der Silbe davor, wenn davor kein Mitlaut steht
  if (lang === 'fr') out = out.replace(/([aeiouéèêiy])\|(es?|ent)$/i, '$1$2');
  return out;
}

const autoCache = new Map();
export function autoSyllables(text, lang) {
  if (!RL[lang] || !text || text.includes('|')) return text;
  const key = lang + text;
  if (autoCache.has(key)) return autoCache.get(key);
  const L = '\\p{L}';
  const out = text.replace(new RegExp(`[${L}]+(?:['’][${L}]+)*`, 'gu'), (w) => {
    // l'école: Teil vor dem Apostroph bleibt am ersten Teil
    const m = w.match(/^(\p{L}+['’])(\p{L}+)$/u);
    if (m) return (m[1].length <= 3 ? m[1] : sylLatin(m[1].slice(0, -1), lang) + m[1].slice(-1)) + sylLatin(m[2], lang);
    return sylLatin(w, lang);
  });
  autoCache.set(key, out);
  return out;
}
