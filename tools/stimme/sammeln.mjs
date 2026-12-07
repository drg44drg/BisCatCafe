// Sammelt alle Sätze und Wörter, die das Spiel vorlesen kann, pro Sprache.
// Ergebnis: { de: Map(normalisiert -> Originaltext), en: ..., pl: ... }
// Aufruf zum Anschauen: node tools/stimme/sammeln.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
export const norm = (s) => (String(s).replace(/\|/g, '').match(WORD) || []).join(' ').toLowerCase();

async function loadTexts() {
  // TEXT ist in i18n.js nicht exportiert: Kopie mit Export laden
  const src = readFileSync(join(ROOT, 'js/i18n.js'), 'utf8').replace(/^const TEXT\b/m, 'export const TEXT')
  // eigene Importe (silben.js, Sprachdateien) auf die echten Dateien zeigen lassen
    .replace(/from '\.\/([^']+)'/g, (m, f) => `from '${pathToFileURL(join(ROOT, 'js', f)).href}'`);
  const dir = mkdtempSync(join(tmpdir(), 'biscat-'));
  const f = join(dir, 'i18n.mjs');
  writeFileSync(f, src);
  return (await import(pathToFileURL(f))).TEXT;
}

// Listen, die nur im Spielcode stehen (Wörter in Schule und Baustelle), direkt aus dem Quelltext lesen
function lit(file, name) {
  const src = readFileSync(join(ROOT, 'js', file), 'utf8');
  const i = src.indexOf(`const ${name} = `);
  if (i < 0) return null;
  let k = src.indexOf('=', i) + 1;
  while (src[k] === ' ') k++;
  const open = src[k], close = open === '[' ? ']' : '}';
  let depth = 0, q = null, j = k;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  return Function('return ' + src.slice(k, j + 1))();
}

export async function collect() {
  const TEXT = await loadTexts();
  const { CAT_NAMES, DOG_NAMES, KITTEN_NAMES } = await import(pathToFileURL(join(ROOT, 'js/data.js')));
  const { GESCHICHTEN } = await import(pathToFileURL(join(ROOT, 'js/geschichten.js')));
  const out = {};
  for (const lang of Object.keys(TEXT)) {
    const m = new Map();
    const add = (s) => {
      s = String(s).replace(/\|/g, '').replace(/\s+/g, ' ').trim();
      const k = norm(s);
      if (!k) return;
      if (!m.has(k)) m.set(k, s);
    };
    const addAll = (s) => {
      s = String(s).replace(/\|/g, '');
      // ganzer Text, Platzhalter-Teile, einzelne Sätze, einzelne Wörter
      for (const piece of s.split(/\{\w+\}/)) {
        add(piece);
        for (const sent of piece.split(/(?<=[.!?])\s+/)) add(sent);
        for (const w of piece.match(WORD) || []) add(w);
      }
    };
    for (const [k, v] of Object.entries(TEXT[lang])) { if (k !== 'speechLang' && typeof v === 'string') addAll(v); }
    for (const n of [...CAT_NAMES, ...DOG_NAMES, ...KITTEN_NAMES]) add(n);
    for (let i = 0; i <= 20; i++) { add(String(i)); if (TEXT[lang]['num.' + i]) add(TEXT[lang]['num.' + i]); }
    // Zahlen bis 100 (Rechnen, Zählen) und einzelne Buchstaben (Nachfahren, Baustelle)
    for (let i = 21; i <= 100; i++) add(String(i));
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß') add(c);
    // Wörter aus Schule und Baustelle
    const li = { de: 1, en: 2, pl: 3, es: 4, fr: 5 }[lang];
    for (const list of [lit('schule.js', 'WORDS_EASY'), lit('schule.js', 'WORDS_BIG')]) for (const w of list || []) addAll(w[li]);
    addAll('Eis');
    for (const a of (lit('schule.js', 'ANIMALS') || {})[lang] || []) { addAll(a[1]); addAll(a[2]); if (a[3]) addAll(a[3]); }
    for (const [, w] of (lit('baustelle.js', 'WORDS') || {})[lang] || []) add(w.charAt(0) + w.slice(1).toLowerCase());
    // ganze Bestellsätze mit einem Gericht klingen schöner als zusammengesetzte
    const T = (k) => (TEXT[lang][k] ?? TEXT.de[k] ?? '').replace(/\|/g, '');
    const items = Object.keys(TEXT.de).filter(k => k.startsWith('item.')).map(k => k.slice(5));
    for (const id of items) {
      const low = (w) => lang === 'de' || /crepes|pancakes/.test(id) ? w : w.charAt(0).toLowerCase() + w.slice(1);
      const word = TEXT[lang]['acc.' + id] ? T('acc.' + id) : low(T('item.' + id));
      if (T('cafe.orderTpl')) addAll(T('cafe.orderTpl').replace('{list}', word));
      addAll(word);
      // Bausteine für Bestellungen mit mehreren Gerichten: "zwei Kakao", "und einen Muffin"
      for (const n of [2, 3]) {
        const q = TEXT[lang]['cafe.qtyTpl'] ? T('cafe.qtyTpl').replace('{n}', T('num.' + n)).replace('{item}', word) : T('num.' + n) + ' ' + word;
        add(q); add(T('cafe.and') + ' ' + q);
      }
      add(T('cafe.and') + ' ' + word);
      // Mehrzahl mit eigener Form (Spanisch, Französisch): "dos zumos", "deux jus"
      if (TEXT[lang]['plur.' + id]) for (const n of [2, 3]) { const q = T('num.' + n) + ' ' + T('plur.' + id); add(q); add(T('cafe.and') + ' ' + q); }
    }
    for (const st of (lit('zuhause.js', 'STORIES') || {})[lang] || []) for (const line of st) addAll(line);
    if (lang === 'de') {
      for (const g of GESCHICHTEN) {
        addAll(g.t);
        for (const line of g.x.split('\n')) addAll(line);
      }
      addAll('Super gelesen!');
      // Leseheft: Wörter, Sätze und Silben
      const { speechList } = await import(pathToFileURL(join(ROOT, 'js/lesedaten.js')));
      for (const x of speechList()) add(x);
    }
    out[lang] = { speechLang: TEXT[lang].speechLang, phrases: m };
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = await collect();
  const i = process.argv.indexOf('--json');
  if (i > 0) {
    // für tools/stimme/erzeugen_frei.py: { de: { speechLang, phrases: { norm: [Text, Text mit Aussprache-Korrektur] } } }
    globalThis.window = globalThis.window || {};
    const { _aussprache } = await import('../../js/audio.js');
    const out = {};
    for (const [l, { speechLang, phrases }] of Object.entries(all)) {
      out[l] = { speechLang, phrases: Object.fromEntries([...phrases].map(([k, s]) => [k, [s, _aussprache(s, speechLang)]])) };
    }
    writeFileSync(process.argv[i + 1], JSON.stringify(out));
  }
  for (const [l, { phrases }] of Object.entries(all)) {
    const chars = [...phrases.values()].reduce((a, s) => a + s.length, 0);
    console.log(l, phrases.size, 'Stücke,', chars, 'Zeichen');
  }
}
