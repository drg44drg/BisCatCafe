"""Erzeugt die Sprachaufnahmen kostenlos mit freien Piper-Stimmen (offline, ohne Konto).

  pip install piper-tts      (und ffmpeg)
  node tools/stimme/sammeln.mjs --json /tmp/phrasen.json
  python3 tools/stimme/erzeugen_frei.py /tmp/phrasen.json --de de_DE-ramona-low --en en_GB-cori-high --pl pl_PL-gosia-medium

Die Stimm-Modelle werden bei Bedarf von den sherpa-onnx-Releases auf GitHub
geladen (Ordner --modelle, Standard /tmp/piper-stimmen). Erzeugt nur Fehlendes,
außer die Stimme hat sich geändert. Lizenzen der Stimmen: siehe QUELLEN.md.
"""
import argparse, hashlib, io, json, os, subprocess, tarfile, urllib.request, wave, warnings
warnings.filterwarnings('ignore')
from piper import PiperVoice, SynthesisConfig

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
AUDIO = os.path.join(ROOT, 'audio')
ap = argparse.ArgumentParser()
ap.add_argument('phrasen')
ap.add_argument('--de', default='de_DE-ramona-low')
ap.add_argument('--en', default='en_GB-cori-high')
ap.add_argument('--pl', default='pl_PL-gosia-medium')
ap.add_argument('--tempo', type=float, default=1.1, help='length_scale: größer = langsamer')
ap.add_argument('--modelle', default='/tmp/piper-stimmen')
a = ap.parse_args()

def model(name):
    d = os.path.join(a.modelle, 'vits-piper-' + name)
    if not os.path.exists(d):
        os.makedirs(a.modelle, exist_ok=True)
        url = f'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-{name}.tar.bz2'
        print('Lade', url)
        with urllib.request.urlopen(url) as r:
            tarfile.open(fileobj=io.BytesIO(r.read()), mode='r:bz2').extractall(a.modelle, filter='data')
    return os.path.join(d, name + '.onnx')

TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02'
def to_mp3(voice, text, out):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as f:
        voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=a.tempo))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'wav', '-i', 'pipe:0', '-af', f'{TRIM},areverse,{TRIM},areverse',
                    '-ac', '1', '-ar', '22050', '-b:a', '40k', out], input=buf.getvalue(), check=True)

data = json.load(open(a.phrasen))
man_path = os.path.join(AUDIO, 'manifest.json')
man = json.load(open(man_path)) if os.path.exists(man_path) else {}
old_voices = man.get('voices', {})
man = {'langs': {}, 'voices': {}, 'hinweis': 'Erzeugt mit freien Piper-Stimmen über tools/stimme/erzeugen_frei.py'}
for lang, info in data.items():
    name = getattr(a, lang, None)
    if not name: continue
    d = os.path.join(AUDIO, lang)
    if old_voices.get(lang) != f'{name}@{a.tempo}' and os.path.exists(d):
        for fn in os.listdir(d): os.remove(os.path.join(d, fn))
    os.makedirs(d, exist_ok=True)
    voice = PiperVoice.load(model(name))
    m = {}
    todo = 0
    for k, (text, spoken) in info['phrases'].items():
        fid = hashlib.sha1(k.encode()).hexdigest()[:10]
        m[k] = fid
        p = os.path.join(d, fid + '.mp3')
        if not os.path.exists(p):
            try: to_mp3(voice, spoken, p); todo += 1
            except Exception as e: print('Fehler bei', repr(text), e); m.pop(k)
    keep = set(m.values())
    for fn in os.listdir(d):
        if fn[:-4] not in keep: os.remove(os.path.join(d, fn))
    man['langs'][lang] = m
    man['voices'][lang] = f'{name}@{a.tempo}'
    print(lang, name, len(m), 'Stücke,', todo, 'neu erzeugt')
man['v'] = hashlib.sha1(json.dumps(man['voices'], sort_keys=True).encode()).hexdigest()[:8]
json.dump(man, open(man_path, 'w'), ensure_ascii=False, separators=(',', ':'))
