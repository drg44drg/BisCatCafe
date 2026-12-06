// Fertige Sprachaufnahmen (KI-Stimme, vorab erzeugt) statt Gerätestimme.
// audio/manifest.json ordnet jedem Satz/Wort eine kleine MP3-Datei zu.
// Ein Text wird in möglichst lange bekannte Stücke zerlegt (ganzer Satz,
// sonst Satzteile, sonst einzelne Wörter). Was es nicht als Aufnahme gibt
// und nichts davon aufgenommen ist (z. B. ein selbst getippter Name allein), liest die Gerätestimme.
// Steckt Unbekanntes in einem sonst aufgenommenen Satz, wird es weggelassen, damit nie zwei Stimmen mischen.
// Erzeugt werden die Dateien mit tools/stimme/erzeugen.mjs.

let manifest = null;          // { base, langs: { de: { "text": "id" } } }
let maxLen = {};              // längste Phrase (in Wörtern) pro Sprache
let loading = null;
const buffers = new Map();    // "de/id" -> Promise<AudioBuffer>

export function loadManifest() {
  if (!loading) {
    loading = fetch('./audio/manifest.json')
      .then(r => (r.ok ? r.json() : null))
      .then(m => {
        if (!m || !m.langs) return;
        manifest = m;
        for (const [l, map] of Object.entries(m.langs)) {
          let mx = 1;
          for (const k in map) { const n = k.split(' ').length; if (n > mx) mx = n; }
          maxLen[l] = mx;
        }
      })
      .catch(() => {});
  }
  return loading;
}
export function hasRecordings(lang) { return !!(manifest && manifest.langs[lang2(lang)]); }

const lang2 = (lang) => (lang || 'de').slice(0, 2);
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
export function norm(s) { return (String(s).replace(/\|/g, '').match(WORD) || []).join(' ').toLowerCase(); }

// Text -> Liste von Stücken: { clip: id } oder { tts: "text" }, jeweils mit Pause danach.
export function plan(text, lang) {
  const l = lang2(lang);
  const map = manifest && manifest.langs[l];
  if (!map) return null;
  const src = String(text).replace(/\|/g, '');
  const toks = [];
  for (const m of src.matchAll(WORD)) toks.push({ w: m[0].toLowerCase(), raw: m[0], s: m.index, e: m.index + m[0].length });
  if (!toks.length) return null;
  const n = toks.length, mx = maxLen[l] || 1;
  // kleinste Anzahl Stücke; unbekannte Wörter sind teuer
  const cost = new Array(n + 1).fill(Infinity), from = new Array(n + 1);
  cost[0] = 0;
  for (let i = 0; i < n; i++) {
    if (cost[i] === Infinity) continue;
    let key = '';
    for (let j = i; j < n && j - i < mx; j++) {
      key = j === i ? toks[j].w : key + ' ' + toks[j].w;
      if (map[key] != null && cost[i] + 1 < cost[j + 1]) { cost[j + 1] = cost[i] + 1; from[j + 1] = { i, id: map[key] }; }
    }
    if (cost[i] + 20 < cost[i + 1]) { cost[i + 1] = cost[i] + 20; from[i + 1] = { i, id: null }; }
  }
  const parts = [];
  for (let k = n; k > 0; k = from[k].i) parts.unshift({ i: from[k].i, j: k, id: from[k].id });
  // unbekannte Wörter zusammenfassen
  const out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (p.id == null && last && last.tts != null && last.j === p.i) { last.j = p.j; continue; }
    out.push(p.id == null ? { tts: true, i: p.i, j: p.j } : { clip: p.id, i: p.i, j: p.j });
  }
  for (const p of out) {
    p.text = src.slice(toks[p.i].s, toks[p.j - 1].e);
    if (p.tts) p.tts = p.text;
    const gapTxt = p.j < n ? src.slice(toks[p.j - 1].e, toks[p.j].s) : '';
    p.gap = /[.!?…]/.test(gapTxt) ? 0.45 : /[,;:–-]/.test(gapTxt) ? 0.18 : 0.04;
  }
  if (!out.some(p => p.clip)) return null; // nichts aufgenommen: ganz der Gerätestimme überlassen
  // Nie zwei Stimmen in einem Satz: Unbekanntes (z. B. selbst getippte Namen) fällt dann weg
  const rec = out.filter(p => p.clip);
  if (rec.length < out.length && typeof window !== 'undefined') (window.__ttsMiss ||= new Set()).add(out.filter(p => p.tts).map(p => p.text).join(' | '));
  return rec;
}

const clipUrl = (l, id) => `./audio/${l}/${id}.mp3?v=${encodeURIComponent(manifest.v || '1')}`;

// Für offline: alle Aufnahmen nach und nach in den Speicher laden (aktuelle Sprache zuerst).
export async function warmCache(firstLang) {
  await loadManifest();
  if (!manifest || !('caches' in window)) return;
  const total = Object.values(manifest.langs).reduce((a, m) => a + Object.keys(m).length, 0);
  const flag = 'biscat-audio-ok:' + manifest.v + ':' + total;
  try { if (localStorage.getItem(flag)) return; } catch (e) {}
  const cache = await caches.open('biscat-audio');
  // Aufnahmen einer älteren Stimm-Version wegräumen, damit das Gerät nicht vollläuft
  const cur = 'v=' + encodeURIComponent(manifest.v || '1');
  try { for (const req of await cache.keys()) if (!req.url.includes(cur)) await cache.delete(req); } catch (e) {}
  const langs = Object.keys(manifest.langs).sort((a, b) => (a === lang2(firstLang) ? -1 : b === lang2(firstLang) ? 1 : 0));
  const urls = [];
  for (const l of langs) for (const id of new Set(Object.values(manifest.langs[l]))) urls.push(new URL(clipUrl(l, id), location.href).href);
  let i = 0, failed = 0;
  await Promise.all([0, 1, 2].map(async () => {
    while (i < urls.length) {
      const u = urls[i++];
      try { if (!(await cache.match(u))) { const r = await fetch(u); if (r.ok) await cache.put(u, r); else failed++; } } catch (e) { failed++; }
    }
  }));
  if (!failed) try { localStorage.setItem(flag, '1'); } catch (e) {}
}

function getBuffer(ctx, l, id) {
  const key = l + '/' + id;
  if (!buffers.has(key)) {
    const p = fetch(clipUrl(l, id))
      .then(r => { if (!r.ok) throw new Error('fehlt'); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)));
    p.catch(() => buffers.delete(key));
    buffers.set(key, p);
    if (buffers.size > 300) buffers.delete(buffers.keys().next().value);
  }
  return buffers.get(key);
}

// Spielt einen geplanten Text ab. speakTTS(text, onEnd) liest Lücken mit der Gerätestimme.
// Gibt eine Stopp-Funktion zurück; onEnd kommt genau einmal (auch bei Fehlern, nicht nach Stopp).
export function playPlan(ctx, dest, parts, lang, { speakTTS, onEnd } = {}) {
  const l = lang2(lang);
  let stopped = false, current = null;
  const loads = parts.map(p => (p.clip ? getBuffer(ctx, l, p.clip).catch(() => null) : null));
  let ended = false;
  const finish = () => { if (ended || stopped) return; ended = true; onEnd && onEnd(); };
  const step = async (k) => {
    if (stopped) return;
    if (k >= parts.length) { finish(); return; }
    const p = parts[k];
    const next = () => { if (!stopped) setTimeout(() => step(k + 1), p.gap * 1000); };
    if (p.clip) {
      const buf = await loads[k];
      if (stopped) return;
      if (!buf) { speakTTS ? speakTTS(p.text, next) : next(); return; }
      if (ctx.state === 'suspended') ctx.resume();
      const src = ctx.createBufferSource();
      src.buffer = buf; src.connect(dest);
      current = src;
      let done = false;
      const go = () => { if (done) return; done = true; clearTimeout(guard); current = null; next(); };
      const guard = setTimeout(go, buf.duration * 1000 + 1500);
      src.onended = go;
      src.start();
    } else {
      speakTTS ? speakTTS(p.tts, next) : next();
    }
  };
  step(0);
  return () => { stopped = true; if (current) { try { current.stop(); } catch (e) {} current = null; } };
}
