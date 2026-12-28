# Erzeugt die Tonbänke ton/<name>.bin über ElevenLabs. Der Schlüssel kommt von außen und steht nie hier.
# Aufruf: python3 tools/ton.py klang   oder   python3 tools/ton.py wiegen
# Format wie die Pakete: [u32 Länge][JSON {Name: [Beginn, Bytes]}][MP3-Daten]. Vorhandenes wird nicht neu erzeugt.
import json, os, struct, subprocess, sys, hashlib, time
import numpy as np
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); API = 'https://api.elevenlabs.io/v1/'; SR = 44100
def lies(n):
    p = f'{R}/ton/{n}.bin'
    if not os.path.exists(p): return {}
    b = open(p, 'rb').read(); h = struct.unpack('<I', b[:4])[0]; return {k: b[4 + h + o:4 + h + o + l] for k, (o, l) in json.loads(b[4:4 + h]).items()}
def schreib(n, D):
    idx, data = {}, b''
    for k in sorted(D): idx[k] = [len(data), len(D[k])]; data += D[k]
    h = json.dumps(idx, separators=(',', ':'), ensure_ascii=True).encode(); h += b' ' * (-len(h) % 4); open(f'{R}/ton/{n}.bin', 'wb').write(struct.pack('<I', len(h)) + h + data); print(n, len(D), 'Klänge', len(data) // 1024, 'KB')
def ruf(pfad, body):
    for i in range(5):
        r = subprocess.run(['curl', '-s', '-m', '120', '-w', '%{http_code}', '-H', 'Content-Type: application/json', '-d', json.dumps(body), API + pfad + '?output_format=mp3_44100_128'], capture_output=True).stdout
        if r[-3:] == b'200': return r[:-3]
        if r[-3:] in (b'401', b'402', b'403', b'422'): break
        time.sleep(3 + 4 * i)
    raise SystemExit('Fehler: ' + r[-400:].decode(errors='replace'))
def auf(b, ch=1): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float32).reshape(-1, ch)
def zu(x, kbit): return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-i', '-', '-f', 'mp3', '-b:a', f'{kbit}k', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stdout
def huelle(x, w=.01): n = int(SR * w); m = np.abs(x).max(1); m = m[:len(m) // n * n].reshape(-1, n); return np.sqrt((m ** 2).mean(1)), n
def pegel(x, ziel, spitze=.9): # gleich laut: Mittel der lauten Stellen auf ziel
    e, _ = huelle(x); l = e[e > e.max() * .15]; k = ziel / max(1e-5, np.sqrt((l ** 2).mean())); return np.tanh(x * k / spitze) * spitze
def putz(x, vor=.03, nach=.12, s=.03):
    e, n = huelle(x); i = np.where(e > e.max() * s)[0]; a = max(0, i[0] * n - int(vor * SR)); b = min(len(x), (i[-1] + 1) * n + int(nach * SR)); x = x[a:b].copy(); f = min(len(x) // 2, int(.012 * SR)); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]; return x
def scheiben(x, n, lang, ab=.22): # einzelne Schläge oder Schritte aus einer Folge schneiden
    e, h = huelle(x, .004); g = np.maximum(e[3:] - e[:-3], 0); O = []; t = 0
    while t < len(g):
        if g[t] > g.max() * ab: k = t + int(np.argmax(e[t:t + 14])); O.append((max(0, t - 2) * h, e[k])); t += int(lang * .8 / .004)
        else: t += 1
    O = [q for q in O if q[0] + lang * SR < len(x)]; m = np.median([q[1] for q in O]) if O else 0; O.sort(key=lambda q: abs(q[1] - m)); L = []
    for a, _ in O[:n]: s = x[a:a + int(lang * SR)].copy(); k = np.ones(len(s)); f = int(len(s) * .45); k[-f:] = np.cos(np.linspace(0, np.pi / 2, f)) ** 2; k[:60] = np.linspace(0, 1, 60); L.append(s * k[:, None])
    return L
# Name: (Beschreibung, Sekunden, Art, Pegel). Art: 'loop', ('teile', Anzahl, Länge) oder Anzahl der Varianten
KLANG = {
  'stadt': ('Quiet pedestrian street in an old European town in the morning, very distant traffic hum, a few sparrows, soft air, no voices, no music, natural field recording', 24, 'loop', .07),
  'leute': ('Relaxed pedestrian zone ambience, many people strolling and chatting at a distance, unintelligible murmur, soft footsteps on cobblestones, no music, natural stereo field recording', 24, 'loop', .1),
  'gasse': ('Narrow stone alley between old houses, hushed, faint wind, distant muffled town, a single water drip, pigeons cooing far above, natural field recording', 22, 'loop', .06),
  'publikum': ('Crowd of about one hundred sports fans waiting in front of a stage outdoors, excited murmur and chatter, unintelligible, natural stereo recording, no music', 22, 'loop', .12),
  'jubel': ('Crowd of one hundred boxing fans outdoors suddenly erupts in cheering, clapping and whistling, then fades out', 6, 3, .2),
  'buh': ('Crowd of boxing fans booing and jeering with a few whistles, then fades out', 5, 2, .17),
  'raunen': ('Small group of people on a street gasps in shock, startled murmur follows', 3, 3, .15),
  'schreie': ('Several people on a street scream in panic and run away, hurried footsteps on cobblestones', 5, 2, .18),
  'schritt': ('Slow walking footsteps of one man in leather shoes on cobblestones, steady single steps, close up, dry, no background', 14, ('teile', 9, .3), .16),
  'schritt2': ('Slow walking footsteps of one man in sneakers on stone pavement, steady single steps, close up, soft, dry, no background', 14, ('teile', 9, .28), .12),
  'lauf': ('One man running on cobblestones, steady fast footsteps, close up, dry, no background, no breathing', 9, ('teile', 9, .24), .2),
  'innenschritt': ('Slow walking footsteps of one man in leather shoes on a hard hall floor, steady single steps, close up, dry, no background', 12, ('teile', 8, .3), .14),
  'buehne': ('Slow heavy footsteps on a hollow wooden stage, single steps, close up, dry', 8, ('teile', 6, .4), .18),
  'schwung': ('Fast punch whoosh through air, sleeve movement, dry, single sound', .7, 4, .12),
  'treffer': ('Realistic body punch impact, fist into jacket, dull heavy thud, dry, single hit, no voice', .8, 4, .3),
  'treffer_hart': ('Realistic hard bare fist punch to the jaw, sharp smack with low thud, dry, single hit, no voice', .9, 3, .34),
  'block': ('Forearm blocks a punch, muffled thud on sleeve, dry, single hit', .7, 3, .22),
  'sturz': ('A man falls heavily onto stone pavement, body thud, clothes rustle, dry, no voice', 1.4, 3, .28),
  'stoff': ('Quick grab of a jacket, cloth rustle and tug, close up, dry', .9, 3, .12),
  'aechz': ('Man grunts in pain from a body blow, short, realistic, no words', .9, 4, .2),
  'kraft': ('Man short effort grunt while throwing a punch, realistic, no words', .7, 4, .13),
  'glas': ('Glass bottle shatters on stone pavement, shards scatter, outdoors', 2.2, 2, .24),
  'handy': ('Smartphone vibrates twice with a short soft message tone', 1.4, 1, .14),
  'foto': ('Smartphone camera shutter click, close up, single', .5, 2, .12),
  'glocke': ('Distant old church bell strikes three times over the roofs of a small town, long natural decay', 9, 1, .1),
  'hund': ('Small dog barks twice in the distance on a street with stone walls', 2.5, 2, .12),
  'fahrrad': ('Bicycle bell rings twice, bicycle rolls past on cobblestones', 3, 2, .12),
  'rollladen': ('Metal shop shutter is rolled up in the morning, slightly distant, street echo', 3.5, 1, .12),
  'koffer': ('Trolley suitcase wheels rattle over cobblestones, passing by', 5, 1, .1),
  'tauben': ('A few pigeons take off, flapping wings, stone square', 2.2, 2, .12),
  'cafe': ('Cups and spoons clink at an outdoor cafe table, chair moves on stone, no voices', 3, 3, .1),
  'ladentuer': ('Old shop door opens with a small brass bell and closes again', 3, 2, .11),
  'kinder': ('Two children laugh and run past on a street, distant, no words', 3.5, 2, .1),
  'moped': ('Moped passes on a street one block away, muffled by houses', 5, 1, .09),
  'transporter': ('Sliding door of a delivery van opens and slams shut, street', 2.5, 1, .2),
  'waage': ('Mechanical platform scale clanks as a heavy man steps on it, then a short electronic beep', 2, 1, .2),
  'mikro': ('Public address microphone thump and short feedback squeal on an outdoor stage', 1.8, 1, .1),
  'schlag_musik': ('Cinematic sudden threat hit, deep low drum and dark string stab, short decay, film score', 3, 2, .3),
  'sieg': ('Warm short resolving cinematic chord, soft low piano and strings, relief, film score', 4.5, 1, .16),
  'puls': ('Single deep human heartbeat lub dub, close, dry', 1, 1, .3),
}
MUSIK = {
  'm_lauer': ('Instrumental thriller underscore at 84 BPM for a bodyguard watching a crowd. Muted low bass pulse, sparse ticking percussion, very soft dark synth pad, subtle and restrained, constant intensity from start to end, no melody, no intro, no ending', 32000, .1),
  'm_kampf': ('Instrumental gritty street fight film score at 112 BPM. Driving low toms and taiko, distorted bass ostinato, short string stabs, constant high intensity from start to end, no melody, no intro, no ending', 32000, .16),
}
def klang():
    D = lies('klang'); jobs = []
    def eins(k):
        text, sek, art, z = KLANG[k]; loop = art == 'loop'; teile = isinstance(art, tuple); n = 1 if loop or teile else art
        if any(q == k or q.rsplit('.', 1)[0] == k for q in D): return {}
        out = {}
        for i in range(n):
            b = ruf('sound-generation', {'text': text, 'duration_seconds': max(.5, sek), 'prompt_influence': .5, 'loop': loop, 'model_id': 'eleven_text_to_sound_v3'}); x = auf(b, 2 if loop or sek > 4 and not teile else 1)
            if loop: out[k] = zu(pegel(x, z), 96)
            elif teile:
                for j, s in enumerate(scheiben(x, art[1], art[2])): out[f'{k}.{j}'] = zu(pegel(s, z), 96)
            else: out[f'{k}.{i}'] = zu(pegel(putz(x, .004, .1, .02), z), 96)
        return out
    def lied(k):
        if k in D: return {}
        t, ms, z = MUSIK[k]; return {k: zu(pegel(auf(ruf('music', {'prompt': t, 'music_length_ms': ms, 'force_instrumental': True}), 2), z), 112)}
    with ThreadPoolExecutor(4) as P:
        for o in P.map(lambda f: f[0](f[1]), [(eins, k) for k in KLANG] + [(lied, k) for k in MUSIK]): D.update(o)
    schreib('klang', D)
# Rollen. Mehrere Stimmen: Jede Zeile wird von jeder gesprochen, wer spricht, entscheidet die Person im Spiel (w Frau, m Mann)
V = dict(ruben='ofELeDx2oLGg9Ng6d7NC', marc='HzBCRGsOskP44taMg2CT', frederick='picHqyHNqhfEq8cHUtCG', roderich='BDqe1qZiwPi7xspRxTgh', kris='ukONT0PiO5smfFLmTj12', plasa='j6tJ8jbxXyUvoq0QGMNY', chris='uUnmYv9aJqaqzs1wcFRH', simon='K5ZVtkkBnuPY6YqXs70E', julius='n6JEKnKG5a8I78SoBRry', stephan='IWm8DnJ4NGjFI7QAM5lM', jantosch='CVcPLXStXPeDxhrSflDZ', ela='NE7AIW5DoJ7lUosXV2KR', dana='otF9rqKzRHFgfwf6serQ', lisa='p2Wol3C7j3rHbfOrbL18', irene='NkMe1eztMQReztnhYfeX', carla='rKiu7lQ4c5P3az3745s3')
ROLLE = { 'Kevin': ['ruben'], 'Du': ['marc'], 'Sprecher': ['frederick'], 'Mann': ['roderich'], 'Rivale': ['kris', 'plasa'], 'Fahrer': ['jantosch'], 'Gruppe': ['chris'],
  'fan': ['w:ela', 'w:dana', 'm:simon', 'm:julius', 'm:chris'], 'leute': ['w:irene', 'w:lisa', 'm:stephan', 'm:julius'], 'neben': ['w:carla', 'w:irene', 'm:stephan'] }
AUSSPRACHE = { '69 Komma 8': 'Neunundsechzig Komma acht', '„': '', '“': '', 'K. o.': 'K.O.' }
def name(stimme, text): return stimme + '.' + hashlib.sha1(text.encode()).hexdigest()[:10]
def sprechtext(t):
    for a, b in AUSSPRACHE.items(): t = t.replace(a, b)
    return t
def mission(m):
    L = json.loads(subprocess.run(['node', R + '/tools/zeilen.mjs', m], capture_output=True, check=True).stdout); D = lies(m); J, plan = {}, {}
    for rolle, text, regie in L:
        for i, s in enumerate(ROLLE[rolle]):
            g, v = s.split(':') if ':' in s else ('', s)
            if rolle == 'neben' and i != len(plan.get('neben', {})) % len(ROLLE['neben']): continue
            J[name(v, text)] = (v, (regie + ' ' if regie else '') + sprechtext(text)); plan.setdefault(rolle, {}).setdefault(text, []).append([g, name(v, text)])
    fehlt = [k for k in J if k not in D]; print(len(J), 'Aufnahmen,', len(fehlt), 'neu,', sum(len(J[k][1]) for k in fehlt), 'Zeichen')
    if '-n' in sys.argv: return
    def eins(k): v, t = J[k]; return k, zu(pegel(putz(auf(ruf('text-to-speech/' + V[v], {'text': t, 'model_id': 'eleven_v4', 'language_code': 'de', 'voice_settings': {'stability': .4, 'similarity_boost': .8}}))), .15), 64)
    try:
        with ThreadPoolExecutor(5) as P:
            for k, b in P.map(eins, fehlt): D[k] = b
    finally: schreib(m, {k: b for k, b in D.items() if k in J})
    T = {}
    for rolle, z in plan.items():
        for t, a in z.items(): T.setdefault(t, []).extend(q for q in a if q not in T.get(t, []))
    open(f'{R}/ton/{m}.json', 'w').write(json.dumps(T, ensure_ascii=False, separators=(',', ':')))
if __name__ == '__main__': os.makedirs(R + '/ton', exist_ok=True); klang() if sys.argv[1] == 'klang' else mission(sys.argv[1])
