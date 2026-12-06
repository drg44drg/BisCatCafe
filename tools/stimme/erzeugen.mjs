// Erzeugt die Sprachaufnahmen mit Google Cloud Text-to-Speech (Chirp 3 HD).
// Der Schlüssel kommt NIE ins Repo, nur über die Umgebung:
//   GOOGLE_TTS_KEY=... node tools/stimme/erzeugen.mjs            (alles, nur Fehlendes)
//   GOOGLE_TTS_KEY=... node tools/stimme/erzeugen.mjs --proben DIR (Stimmproben)
// Optionen: --stimme Kore  --tempo 0.9  --nur de  --neu (alles neu erzeugen)
// Braucht ffmpeg (Stille abschneiden, kleine MP3s).
import { mkdirSync, existsSync, writeFileSync, readFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { collect } from './sammeln.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const AUDIO = join(ROOT, 'audio');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i < 0 ? def : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const KEY = process.env.GOOGLE_TTS_KEY;
if (!KEY) { console.error('GOOGLE_TTS_KEY fehlt'); process.exit(1); }
const VOICE = arg('stimme', 'Achernar');
const RATE = Number(arg('tempo', 0.9));
const KBIT = Number(arg('kbit', 24));
const SETTING = `google-${VOICE}@${RATE}/${KBIT}k`;

// Aussprache: Deutsch per Lautschrift (IPA), Englisch/Polnisch per Umschreibung aus audio.js
const IPA = {
  de: [['Biscat', 'ˈbɪskɛt']], // Groß-/Kleinschreibung egal, jede Phrase nur einmal
};
globalThis.window = globalThis.window || {};
const { _aussprache } = await import('../../js/audio.js');

async function synth(text, lang, speechLang, voice = VOICE) {
  const input = { text: lang === 'de' ? text : _aussprache(text, speechLang) };
  const pr = (IPA[lang] || []).filter(([w]) => text.toLowerCase().includes(w.toLowerCase()));
  if (pr.length) input.customPronunciations = { pronunciations: pr.map(([phrase, p]) => ({ phrase, phoneticEncoding: 'PHONETIC_ENCODING_IPA', pronunciation: p })) };
  const body = { input, voice: { languageCode: speechLang, name: `${speechLang}-Chirp3-HD-${voice}` }, audioConfig: { audioEncoding: 'LINEAR16', speakingRate: RATE, sampleRateHertz: 24000 } };
  for (let tries = 0; ; tries++) {
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(KEY), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) return Buffer.from((await r.json()).audioContent, 'base64');
    const msg = await r.text();
    if (input.customPronunciations && r.status === 400 && tries === 0) { // Lautschrift abgelehnt: Umschreibung nehmen
      delete input.customPronunciations; input.text = _aussprache(text, speechLang); continue;
    }
    if ((r.status === 429 || r.status >= 500) && tries < 6) { await new Promise(res => setTimeout(res, 2000 * (tries + 1))); continue; }
    throw new Error(`${r.status} ${msg.slice(0, 300)}`);
  }
}

// WAV -> kurze MP3 ohne Stille am Anfang/Ende
function toMp3(wav, out, noTrim = false) {
  const tmp = out + '.wav';
  writeFileSync(tmp, wav);
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, ...(noTrim ? [] : ['-af', `${trim},areverse,${trim},areverse`]), '-ac', '1', '-ar', '24000', '-b:a', KBIT + 'k', out]);
  rmSync(tmp);
}

// Google liefert bei sehr kurzen Wörtern manchmal (fast) Stille: prüfen und neu versuchen,
// zur Not ohne Stille-Schnitt. Nie eine leere MP3 behalten.
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()) || 0;
const peak = (f) => { const m = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString(); return Number((m.match(/max_volume: (-?[\d.]+)/) || [])[1] ?? -99); };
async function makeClip(text, lang, speechLang, out) {
  for (let i = 0; i < 4; i++) {
    // ab dem dritten Versuch mit Punkt: einzelne Kurzwörter ("un", "Oui") liefert Google dann meist hörbar
    const wav = await synth(i >= 2 && !/[.!?]$/.test(text) ? text + '.' : text, lang, speechLang);
    toMp3(wav, out, i >= 2);
    if (statSync(out).size > 600 && dur(out) > 0.12 && peak(out) > -25) return;
  }
  rmSync(out, { force: true });
  throw new Error('nur Stille erhalten');
}

const id = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);

async function pool(items, n, fn) {
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const it = items[i++]; await fn(it); if (++done % 50 === 0) console.log(`  ${done}/${items.length}`); }
  }));
}

const all = await collect();

if (arg('proben')) {
  const dir = arg('proben');
  mkdirSync(dir, { recursive: true });
  const voices = String(arg('stimmen', 'Kore,Aoede,Leda,Sulafat')).split(',');
  const tests = {
    de: 'Hallo! Willkommen im BisCat Café. Ich möchte bitte einen Kakao und einen Muffin. Biscat schnurrt ganz laut.',
    en: 'Hello! Welcome to the BisCat Café. I would like a cocoa and a muffin, please. Krümel is purring.',
    pl: 'Cześć! Witamy w BisCat Café. Poproszę kakao i mufinkę. Krümel głośno mruczy.',
  };
  for (const v of voices) for (const [l, txt] of Object.entries(tests)) {
    const wav = await synth(txt, l, all[l].speechLang, v);
    toMp3(wav, join(dir, `${v}-${l}.mp3`));
    console.log('Probe', v, l);
  }
  process.exit(0);
}

const only = arg('nur', null);
const manPath = join(AUDIO, 'manifest.json');
const old = existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : {};
// gleiches Format wie erzeugen_frei.py: { langs, voices, v }
const man = { langs: old.langs || {}, voices: old.voices || {}, hinweis: 'Erzeugt mit Google Cloud Text-to-Speech (Chirp 3 HD) über tools/stimme/erzeugen.mjs' };
let chars = 0;
for (const [lang, { speechLang, phrases }] of Object.entries(all)) {
  if (only && lang !== only) continue;
  const dir = join(AUDIO, lang);
  // andere Stimme oder Einstellung: alles in dieser Sprache neu
  if ((arg('neu') || (man.voices[lang] && man.voices[lang] !== SETTING)) && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const map = {};
  const todo = [];
  for (const [k, text] of phrases) {
    const f = id(k);
    map[k] = f;
    if (!existsSync(join(dir, f + '.mp3'))) todo.push({ k, f, text });
  }
  console.log(lang, phrases.size, 'Stücke,', todo.length, 'neu');
  await pool(todo, 4, async ({ k, f, text }) => {
    chars += text.length;
    try { await makeClip(text, lang, speechLang, join(dir, f + '.mp3')); }
    catch (e) { console.error('Fehler bei', JSON.stringify(text), e.message); delete map[k]; }
  });
  const keep = new Set(Object.values(map));
  for (const fn of readdirSync(dir)) if (!keep.has(fn.replace('.mp3', ''))) rmSync(join(dir, fn));
  man.langs[lang] = map;
  man.voices[lang] = SETTING;
}
man.v = createHash('sha1').update(JSON.stringify(Object.keys(man.voices).sort().map(k => [k, man.voices[k]]))).digest('hex').slice(0, 8);
writeFileSync(manPath, JSON.stringify(man));
console.log('Fertig.', chars, 'Zeichen an Google geschickt.');
