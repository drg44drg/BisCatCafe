// Töne (selbst erzeugt, keine Dateien nötig) und Vorlesen.
import { speechLang } from './i18n.js';
import { loadManifest, plan, playPlan, hasRecordings, warmCache } from './stimme.js';

loadManifest();
// nach dem Start in Ruhe alle Aufnahmen für offline speichern
if (typeof location !== 'undefined') setTimeout(() => warmCache(speechLang()), 8000);

let ctx = null;
let master = null;
let voiceOut = null; // eigene Lautstärke für die Sprachaufnahmen
let enabled = true;

export function setSound(on) { enabled = on; if (!on) stopSpeech(); if (master) master.gain.value = on ? 0.6 : 0; }
export function soundOn() { return enabled; }

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.6 : 0;
    master.connect(ctx.destination);
    voiceOut = ctx.createGain();
    voiceOut.gain.value = 1.0;
    voiceOut.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  // iOS: Sprachausgabe einmal im Tipp-Ereignis anstoßen
  if (!unlockAudio.spoke && 'speechSynthesis' in window) {
    unlockAudio.spoke = true;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }
}

function tone({ type = 'sine', f0 = 440, f1 = f0, dur = 0.15, vol = 0.3, delay = 0 }) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

// Musikraum: weiche Klaviertöne, Trommeln und Triangel, alles selbst erzeugt
export function playNote(freq, dur = 0.9) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime;
  for (const [type, mult, vol] of [['triangle', 1, 0.28], ['sine', 2, 0.08], ['sine', 3, 0.03]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
}

function noise(dur, vol, hp) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}

export function drum(kind) {
  if (!ctx || !enabled) return;
  if (kind === 'big') tone({ type: 'sine', f0: 150, f1: 45, dur: 0.45, vol: 0.7 });
  else if (kind === 'snare') { noise(0.2, 0.35, 1200); tone({ type: 'triangle', f0: 220, f1: 160, dur: 0.12, vol: 0.2 }); }
  else if (kind === 'cymbal') noise(0.7, 0.18, 6000);
  else if (kind === 'triangle') { for (const [f, v] of [[2093, 0.12], [3136, 0.05], [4186, 0.03]]) tone({ type: 'sine', f0: f, dur: 1.4, vol: v }); }
}

export const sfx = {
  tap() { tone({ type: 'sine', f0: 660, f1: 880, dur: 0.08, vol: 0.15 }); },
  pop() { tone({ type: 'triangle', f0: 400, f1: 900, dur: 0.12, vol: 0.3 }); },
  boing() { tone({ type: 'sine', f0: 300, f1: 180, dur: 0.18, vol: 0.25 }); tone({ type: 'sine', f0: 220, f1: 330, dur: 0.15, vol: 0.2, delay: 0.16 }); },
  coin(i = 0) { tone({ type: 'square', f0: 988 + i * 60, f1: 988 + i * 60, dur: 0.08, vol: 0.08 }); tone({ type: 'square', f0: 1319 + i * 60, f1: 1319 + i * 60, dur: 0.25, vol: 0.08, delay: 0.08 }); },
  chime() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.18, delay: i * 0.09 })); },
  step() { tone({ type: 'sine', f0: 140, f1: 90, dur: 0.05, vol: 0.05 }); },
  munch() { for (let i = 0; i < 3; i++) tone({ type: 'triangle', f0: 180 + Math.random() * 60, f1: 120, dur: 0.07, vol: 0.12, delay: i * 0.13 }); },
  meow() {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 4;
    const base = 520 + Math.random() * 160;
    o.frequency.setValueAtTime(base, t0);
    o.frequency.linearRampToValueAtTime(base * 1.45, t0 + 0.18);
    o.frequency.linearRampToValueAtTime(base * 0.9, t0 + 0.5);
    f.frequency.setValueAtTime(900, t0); f.frequency.linearRampToValueAtTime(1800, t0 + 0.2); f.frequency.linearRampToValueAtTime(700, t0 + 0.5);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
    o.connect(f); f.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.6);
  },
  purr(dur = 2.5) {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const tt = i / ctx.sampleRate;
      const am = 0.5 + 0.5 * Math.sin(tt * 2 * Math.PI * 24);
      const breath = 0.6 + 0.4 * Math.sin(tt * 2 * Math.PI * 0.7);
      d[i] = (Math.random() * 2 - 1) * am * am * breath;
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.3);
    g.gain.setValueAtTime(0.9, t0 + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  },
  honk() { tone({ type: 'square', f0: 420, dur: 0.12, vol: 0.06 }); tone({ type: 'square', f0: 420, dur: 0.12, vol: 0.06, delay: 0.18 }); },
  bell() { tone({ type: 'sine', f0: 1500, dur: 0.4, vol: 0.12 }); tone({ type: 'sine', f0: 1500, dur: 0.4, vol: 0.12, delay: 0.2 }); },
  chirp() { for (let i = 0; i < 3; i++) tone({ type: 'sine', f0: 2400 + i * 200, f1: 3200 + i * 150, dur: 0.07, vol: 0.08, delay: i * 0.1 }); },
  coo() { tone({ type: 'sine', f0: 420, f1: 360, dur: 0.25, vol: 0.1 }); tone({ type: 'sine', f0: 400, f1: 330, dur: 0.35, vol: 0.1, delay: 0.3 }); },
  flap() { for (let i = 0; i < 5; i++) tone({ type: 'triangle', f0: 160, f1: 90, dur: 0.05, vol: 0.06, delay: i * 0.07 }); },
  rustle() { for (let i = 0; i < 6; i++) tone({ type: 'sawtooth', f0: 900 + Math.random() * 900, f1: 500, dur: 0.04, vol: 0.025, delay: i * 0.05 }); },
  moo() { tone({ type: 'sawtooth', f0: 150, f1: 115, dur: 0.9, vol: 0.07 }); },
  baa() { for (let i = 0; i < 4; i++) tone({ type: 'triangle', f0: 520 - i * 10, f1: 480, dur: 0.09, vol: 0.12, delay: i * 0.08 }); },
  cluck() { for (let i = 0; i < 3; i++) tone({ type: 'square', f0: 700, f1: 500, dur: 0.05, vol: 0.05, delay: i * 0.12 }); },
  woof() { tone({ type: 'sawtooth', f0: 260, f1: 160, dur: 0.12, vol: 0.12 }); tone({ type: 'sawtooth', f0: 280, f1: 170, dur: 0.12, vol: 0.12, delay: 0.2 }); },
  whistle() { tone({ type: 'sine', f0: 880, f1: 990, dur: 0.5, vol: 0.12 }); tone({ type: 'sine', f0: 1100, f1: 1180, dur: 0.6, vol: 0.1, delay: 0.1 }); },
  // kleine selbst geschriebene Drehorgel-Melodie fürs Karussell (eine Runde, ca. 4 s)
  organ() { [523, 659, 784, 659, 698, 880, 784, 0, 659, 784, 1047, 784, 698, 587, 523].forEach((f, i) => { if (f) tone({ type: 'triangle', f0: f, dur: 0.22, vol: 0.07, delay: i * 0.27 }); }); },
  beep() { tone({ type: 'sine', f0: 880, dur: 0.1, vol: 0.12 }); },
};

// ---------- Vorlesen ----------
// Pro Sprache die freundlichste vorhandene Stimme merken
const voices = {};
function pickVoices() {
  if (!('speechSynthesis' in window)) return;
  const all = speechSynthesis.getVoices();
  for (const want of ['de-DE', 'en-GB', 'pl-PL']) {
    const pref = all.filter(v => v.lang && v.lang.replace('_', '-').startsWith(want.slice(0, 2)));
    voices[want] = bestVoice(pref, want);
  }
}

// Weichste weibliche Stimme wählen: erst Premium/Erweitert, dann bekannte
// Frauenstimmen. Die schrillen Spaß- und Roboterstimmen (Eloquence) meiden.
const ROBOTIC = /Eddy|Flo|Grandma|Grandpa|Oma|Opa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Fred|Kathy/i;
const FEMALE = /Anna|Petra|Helena|Marlene|Vicki|Katja|Hedda|Amala|Seraphina|Klara|Female|weiblich|Samantha|Karen|Moira|Serena|Kate|Martha|Zosia|Ewa|Paulina|Google Deutsch/i;
function bestVoice(list, want) {
  let best = null, bestScore = -1e9;
  for (const v of list) {
    let sc = 0;
    if (ROBOTIC.test(v.name)) sc -= 100;
    if (/Premium/i.test(v.name) || /premium/i.test(v.voiceURI || '')) sc += 50;
    if (/Enhanced|Erweitert|Natural|Neural|Online/i.test(v.name) || /enhanced/i.test(v.voiceURI || '')) sc += 30;
    if (FEMALE.test(v.name)) sc += 20;
    if (v.lang && v.lang.replace('_', '-') === want) sc += 5;
    if (v.localService) sc += 1;
    if (sc > bestScore) { bestScore = sc; best = v; }
  }
  return best;
}
if ('speechSynthesis' in window) {
  pickVoices();
  speechSynthesis.onvoiceschanged = pickVoices;
}

// ---------- Aussprache ----------
// Die Gerätestimme liest manche Wörter falsch (englische Wörter und Namen in
// deutschen Sätzen). Hier steht pro Sprache, wie ein Wort *klingen* soll.
// Angezeigt wird weiterhin das richtige Wort, nur das Vorlesen ändert sich.
// Groß-/Kleinschreibung egal; Endungen wie -s/-n bleiben erhalten.
const AUSSPRACHE = {
  de: [
    ['Biscat', 'Biskätt'],        // Bis wie "Biskuit", cat englisch
    ['BisCat', 'Biskätt'],
    ['Muffin', 'Maffin'],
    ['Pancakes', 'Pänkeiks'],
    ['Pancake', 'Pänkeik'],
    ['Cookie', 'Kucki'],
    ['Stephanies', 'Stefanis'],
    ['Stephanie', 'Stefani'],
    ['Lulus', 'Luhlus'],
    ['Lulu', 'Luhlu'],
  ],
  en: [
    ['Krümel', 'Kroomel'],
    ['Pünktchen', 'Poonktshen'],
    ['Bärli', 'Bairlee'],
    ['Schnurri', 'Shnoorry'],
    ['Flocke', 'Flocka'],
    ['Karamell', 'Karamel'],
    ['Zimt', 'Tsimt'],
    ['Wolke', 'Volka'],
    ['Socke', 'Zocka'],
    ['Keks', 'Kayks'],
    ['Honig', 'Hohnig'],
    ['Fussel', 'Foossel'],
    ['Eva', 'Ayva'],
    ['Mogli', 'Mowgli'],
  ],
  pl: [
    ['Biscat', 'Biskat'],
    ['BisCat', 'Biskat'],
    ['Krümel', 'Krymel'],
    ['Pünktchen', 'Pynktchen'],
    ['Bärli', 'Berli'],
    ['Schnurri', 'Sznurri'],
    ['Flocke', 'Floke'],
    ['Zimt', 'Cimt'],
    ['Socke', 'Zoke'],
    ['Fussel', 'Fusel'],
    ['Honig', 'Honik'],
    ['Lilli', 'Lili'],
    ['Stephanie', 'Stefani'],
    ['Pancaki', 'Pankejki'],
    ['Café', 'Kafe'],
  ],
  es: [
    ['Biscat', 'Bisket'], ['BisCat', 'Bisket'],
    ['Krümel', 'Crímel'], ['Pünktchen', 'Píncjen'], ['Bärli', 'Berli'], ['Schnurri', 'Chnurri'],
    ['Flocke', 'Floke'], ['Zimt', 'Tsimt'], ['Wolke', 'Volke'], ['Socke', 'Soke'],
    ['Fussel', 'Fusel'], ['Honig', 'Jónij'], ['Minka', 'Minca'], ['Stephanie', 'Estefani'],
  ],
  fr: [
    ['Biscat', 'Biskètt'], ['BisCat', 'Biskètt'],
    ['Krümel', 'Krumel'], ['Pünktchen', 'Pinktchenne'], ['Bärli', 'Berli'], ['Schnurri', 'Chnourri'],
    ['Flocke', 'Flokeu'], ['Zimt', 'Tsimt'], ['Wolke', 'Volkeu'], ['Socke', 'Zokeu'], ['Fussel', 'Foussel'],
    ['Honig', 'Honic'], ['Pauli', 'Paouli'], ['Lulu', 'Loulou'],
  ],
};
const ausspracheRe = {};
function aussprache(text, lang) {
  const l = (lang || 'de').slice(0, 2);
  const list = AUSSPRACHE[l];
  text = String(text).replace(/\|/g, '');
  if (!list) return text;
  if (!ausspracheRe[l]) {
    // längere Wörter zuerst, damit "Pancakes" vor "Pancake" greift
    const sorted = [...list].sort((a, b) => b[0].length - a[0].length);
    const map = new Map(sorted.map(([w, s]) => [w.toLowerCase(), s]));
    const esc = sorted.map(([w]) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    // Wortgrenzen auch für Umlaute: keine Buchstaben direkt davor
    ausspracheRe[l] = { map, re: new RegExp('(^|[^\\p{L}])(' + esc.join('|') + ')(?=s?(?:[^\\p{L}]|$))', 'giu') };
  }
  const { map, re } = ausspracheRe[l];
  return text.replace(re, (_, pre, w) => pre + (map.get(w.toLowerCase()) || w));
}
export { aussprache as _aussprache }; // für Tests

function utter(text, lang, rate, pitch) {
  const u = new SpeechSynthesisUtterance(aussprache(text, lang));
  u.lang = lang;
  const v = voices[lang] || voices[Object.keys(voices).find(k => k.slice(0, 2) === lang.slice(0, 2))];
  if (v) u.voice = v;
  u.rate = rate; u.pitch = pitch;
  return u;
}

// Ein Text: erst fertige Aufnahmen (js/stimme.js), Lücken mit der Gerätestimme.
// Ruft onEnd genau einmal; gibt eine Stopp-Funktion zurück.
let stopCurrent = null;
function ttsOne(text, lang, rate, pitch, onEnd) {
  if (!('speechSynthesis' in window) || !text) { onEnd && setTimeout(onEnd, 0); return; }
  const u = utter(text, lang, rate, pitch);
  let fired = false;
  const go = () => { if (fired) return; fired = true; clearTimeout(guard); onEnd && onEnd(); };
  // falls iOS das Ende verschluckt: nach einer großzügigen Zeit trotzdem weiter
  const guard = setTimeout(go, 2500 + text.length * 130);
  u.onend = go; u.onerror = go;
  speechSynthesis.speak(u);
}
function speakOne(text, lang, rate, pitch, onEnd) {
  const parts = ctx && voiceOut ? plan(text, lang) : null;
  if (parts) {
    let live = true;
    const stop = playPlan(ctx, voiceOut, parts, lang, {
      speakTTS: (t, next) => ttsOne(t, lang, rate, pitch, () => { if (live) next(); }),
      onEnd,
    });
    return () => { live = false; stop(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  }
  let live = true;
  ttsOne(text, lang, rate, pitch, () => { if (live) onEnd && onEnd(); });
  return () => { live = false; if ('speechSynthesis' in window) speechSynthesis.cancel(); };
}
const canSpeak = () => enabled && (('speechSynthesis' in window) || (ctx && hasRecordings(speechLang())));
function stopAll() {
  sayQueue.list = []; sayQueue.busy = false; sayQueue.token = (sayQueue.token || 0) + 1;
  sayLines.token = (sayLines.token || 0) + 1;
  if (stopCurrent) { const s = stopCurrent; stopCurrent = null; s(); }
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
}

export function say(text, { rate = 0.95, pitch = 1.0, lang } = {}) {
  if (!canSpeak() || !text) return;
  stopAll();
  // als Kopf der Warteschlange: was danach mit sayQueue kommt, wartet, bis das hier fertig ist
  sayQueue(text, { rate, pitch, lang });
}

// Hinten anstellen statt abbrechen: zum Mitzählen (eins, zwei, drei …) und für das Ergebnis danach.
// Jede Ansage wird ganz zu Ende gesprochen, auch wenn schnell getippt wird.
export function sayQueue(text, { rate = 0.95, pitch = 1.0, lang } = {}) {
  if (!canSpeak() || !text) return;
  sayQueue.list = sayQueue.list || [];
  sayQueue.list.push({ text, lang: lang || speechLang(), rate, pitch });
  if (!sayQueue.busy) sayQueueNext(sayQueue.token || 0);
}
function sayQueueNext(token) {
  if (token !== (sayQueue.token || 0)) return;
  const item = sayQueue.list.shift();
  if (!item) { sayQueue.busy = false; return; }
  sayQueue.busy = true;
  stopCurrent = speakOne(item.text, item.lang, item.rate, item.pitch, () => setTimeout(() => sayQueueNext(token), 80));
}

// Mehrere Zeilen nacheinander vorlesen; onLine(i) beim Start jeder Zeile.
export function sayLines(lines, { lang, rate = 0.85, pitch = 1.0, onLine, onDone } = {}) {
  if (!canSpeak()) { onDone && onDone(); return; }
  stopAll();
  const token = sayLines.token;
  const next = (i) => {
    if (token !== sayLines.token) return;
    if (i >= lines.length) { onDone && onDone(); return; }
    onLine && onLine(i);
    stopCurrent = speakOne(lines[i], lang || speechLang(), rate, pitch, () => setTimeout(() => next(i + 1), 250));
  };
  setTimeout(() => next(0), 60);
}
export function stopSpeech() { stopAll(); }

// Plaudern: Begrüßungen, Lob, "Versuch es noch mal", Mitzählen beim Bewegen usw.
// Standard ist leise (Wunsch der Eltern: viel weniger Kommentare); im ⚙ kann man es einschalten.
export const chatty = () => { try { return localStorage.getItem('biscat.chatty') === '1'; } catch { return false; } };
export function setChatty(on) { try { localStorage.setItem('biscat.chatty', on ? '1' : '0'); } catch {} }
export function chat(text, o) { if (chatty()) say(text, o); }
export function chatQ(text, o) { if (chatty()) sayQueue(text, o); }
