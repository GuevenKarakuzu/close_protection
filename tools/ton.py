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
  'b_matsch': ('Slow walking footsteps of one man in leather shoes on wet muddy ground with small stones, soft squelch, steady single steps, close up, dry, no background', 13, ('teile', 9, .36), .14),
  'b_matsch_lauf': ('One man running on muddy wet ground, squelching fast footsteps, close up, dry, no background, no breathing', 8, ('teile', 8, .27), .18),
  'b_sand': ('Slow walking footsteps of one man on dry sand, soft crunch, steady single steps, close up, dry, no background', 11, ('teile', 8, .36), .12),
  'b_holz': ('Slow walking footsteps of one man in leather shoes on an old wooden parquet floor, warm dull steps, steady single steps, close up, dry, no background', 12, ('teile', 8, .3), .13),
  'b_holz_lauf': ('One man running on a wooden floor, fast dull footsteps, close up, dry, no background, no breathing', 7, ('teile', 7, .24), .18),
  'b_teppich': ('Slow walking footsteps of one man on a thick carpet, very soft muffled thumps, steady single steps, close up, dry, no background', 11, ('teile', 8, .28), .09),
  'b_asphalt': ('Slow walking footsteps of one man in leather shoes on rough asphalt, gritty scuff, steady single steps, close up, dry, no background', 12, ('teile', 9, .3), .12),
  'b_asphalt_lauf': ('One man running on rough asphalt, fast gritty footsteps, close up, dry, no background, no breathing', 8, ('teile', 8, .24), .18),
  'b_hart_lauf': ('One man running on a hard stone hall floor, fast footsteps, close up, dry, no reverb, no background, no breathing', 7, ('teile', 7, .24), .17),
  'b_nass': ('Slow walking footsteps of one man on wet pavement with thin puddles, light splash, steady single steps, close up, dry, no rain, no background', 12, ('teile', 9, .34), .13),
  'b_nass_lauf': ('One man running on wet pavement with puddles, fast splashing footsteps, close up, dry, no rain, no background, no breathing', 8, ('teile', 8, .26), .18),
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
  'gurren': ('Two city pigeons cooing softly close by on a stone square, no wing flaps, no other birds, no traffic', 3, 3, .1),
  'amsel': ('Single blackbird sings a clear melodic phrase from a rooftop in a quiet old town, slight echo', 4, 3, .09),
  'spatzen': ('Small group of house sparrows chirping in a tree on a town square, close, no other sounds', 3, 3, .08),
  'kraehe': ('One crow caws three times flying over rooftops, distant', 3, 2, .08),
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
# NOVAs letzter Song. Text eigens für das Spiel
SONG = ('m_song', '''Live concert recording of an energetic modern German dance pop anthem at 122 BPM, powerful young female lead vocal, two female backing singers in harmony, big synth chords, punchy four on the floor kick, bright stadium sound. Starts directly with the beat, constant high energy, no long intro. German lyrics:
[Verse] Tausend Fenster in der Stadt, und in jedem brennt ein Licht. Ich war leise, ich war satt, heute Nacht bin ich es nicht.
[Chorus] Alle Lichter hoch, ich will euch sehen! Heute bleibt keiner im Dunkeln stehen! Alle Lichter hoch, bis der Morgen brennt, weil hier jeder meinen Namen kennt!''', 46000, .17)
# Titellied: ruhige Ballade der Figur NOVA. Melodie und Text sind neu für dieses Spiel
TITEL = ('m_titel', '''Original cinematic German pop ballad, 72 BPM, D minor turning to F major. Sparse felt piano and a low solo cello from the first second, soft rain-like texture, warm analog synth bass. Young female lead singer, intimate slightly husky low register in the verse, wide and strong in the chorus. Drums and strings enter with the chorus and build steadily, final chorus full orchestra, then ends on a single piano note. Modern Scandinavian film score mood, understated, no saxophone, no gospel runs. German lyrics:
[Verse 1] Regen auf dem Mantelkragen, du stehst da und sagst kein Wort. Alle wollen etwas fragen, du siehst nur zur Tür am Ort.
[Pre-Chorus] Zwischen mir und dem Gedränge ist ein Schritt, und der ist deiner.
[Chorus] Einen Schritt vor der Nacht, da gehst du, dass mich keiner berührt. Einen Schritt vor der Nacht, da stehst du, bis der Morgen mich führt. Und ich sing, weil du wachst, einen Schritt vor der Nacht.
[Verse 2] Tausend Blitze, tausend Hände, und ich finde dein Gesicht. Kennst die Wege, kennst die Wände, nur wie müd du bist, sagst du nicht.
[Final Chorus] Einen Schritt vor der Nacht, da gehst du, und heut geh ich mit dir. Einen Schritt vor der Nacht, da stehst du, und das Licht steht bei mir.''', 110000, .15)
EFFEKT = { # gilt überall: Waffen, Technik, Fahrzeuge
  'schuss': ('Single loud pistol gunshot outdoors in a city, sharp crack and echo off buildings, realistic', 2.2, 3, .36),
  'gewehr': ('Single distant sniper rifle shot over a city square, sharp crack then rolling echo', 3, 2, .34),
  'taser': ('Electroshock taser fires and crackles rapidly for half a second, close up', 1.2, 2, .2),
  'spray': ('Pepper spray can short hiss burst, close up, dry', .9, 2, .18),
  'waffe': ('Handgun drawn from leather holster, short metallic click, dry', .7, 2, .13),
  'leer': ('Empty pistol trigger click, dry, single', .5, 1, .12),
  'knall': ('Car bomb explosion close by, huge deep blast, debris falling, realistic', 5, 2, .42),
  'flammen': ('Fire suddenly flares up with a whoosh, burning wood crackle', 3, 1, .22),
  'funk': ('Short walkie talkie push to talk click with a tiny burst of static', .5, 3, .09),
  'gong': ('Boxing ring bell struck once, loud, sports hall echo', 2.6, 1, .24),
  'anfahren': ('Delivery van engine starts and pulls away on a street', 4, 2, .2),
  'aufheulen': ('Car engine revs hard and accelerates aggressively towards the listener', 3, 2, .28),
  'bremsen': ('Car tires screech in an emergency stop on asphalt', 1.8, 3, .24),
  'autotuer': ('Heavy limousine car door opens and closes solidly, outdoors', 2, 2, .2),
  'crash': ('Two cars collide, heavy metal crunch and glass, realistic, no voices', 2.2, 3, .36),
  'streifen': ('Car scrapes along another car, short metal scrape', 1.1, 2, .22),
  'hupe': ('Car horn honks twice, city street', 1.3, 2, .2),
  'einschuss': ('Bullet hits car body metal, sharp ping and thud', .7, 3, .24),
  'sirene': ('European police siren two tone passing in the distance, city', 6, 1, .12),
  'strom': ('Electrical breaker trips, loud clunk, hum dies down to silence', 1.8, 1, .22),
  'tuer': ('Heavy steel door slams shut in a concrete corridor', 1.8, 2, .24),
  'kameras': ('Press photographers shoot many camera shutters and flashes in rapid bursts', 3, 3, .13),
  'applaus': ('Audience of two hundred people applauds in a hall, warm, then fades out', 6, 3, .2),
  'jubel_halle': ('Large excited indoor crowd erupts in cheering and whistling, then fades', 6, 2, .24),
  'panik': ('Crowd in a hall panics, screams, chairs fall, people run', 5, 2, .24),
  'glaeser': ('Wine glasses clink softly, cutlery on plates, restaurant, no voices', 2.5, 3, .09),
  'moewe': ('Two seagulls call over a harbour, distant', 3, 2, .11),
  'schiffshorn': ('Large ship horn far away across a harbour, one long blast', 5, 1, .12),
  'kirchenglocken': ('Church bells ring for a wedding, heard from inside an old stone church', 8, 1, .12),
  'durchsage': ('Airport public address chime, three soft tones, no voice', 2.5, 1, .1),
  'jet': ('Passenger jet takes off in the distance, low rumble rises and fades', 9, 1, .14),
  'anpfiff': ('Referee whistle in a football stadium, crowd reacts', 2.6, 2, .14),
  'donner': ('Distant thunder rolls over a city in the rain', 6, 2, .14),
  'kran': ('Construction crane motor hum and chain rattle, steel clank', 3.5, 2, .15),
  'hammer': ('Hammer blows on steel at a construction site, some distance', 2.5, 2, .12),
  'bohren': ('Rotary hammer drill on concrete for two seconds, some distance', 2.5, 2, .11),
  'pyro': ('Stage pyrotechnic spark fountain fires on a concert stage, sharp hiss and burst, short', 2.2, 2, .2),
  'feuerwerk': ('Two firework rockets rise with a whistle and burst over a city at some distance, deep boom, soft crackle, echo off houses, no voices', 4.5, 3, .17),
  'heli': ('Police helicopter circles at medium distance over a city at night, steady rotor chop, approaches slightly and recedes, no voices', 9, 2, .13),
  'eule': ('Owl calls twice at night in a garden, distant', 3, 1, .1),
  'tropfen': ('Single water drip in a large underground garage, long echo', 2, 2, .1),
}
ORTE = { # Dauerklang je Ort, jeder in einer eigenen Datei
  'abend': ('Old European town street in the evening, distant traffic hum, a few far voices, faint clatter from restaurants, calm, no music', .07),
  'nacht': ('Quiet city at night outdoors, very low distant hum, faint wind, one far car, no voices, no music', .055),
  'regen': ('Steady rain on city pavement and window ledges, water running in gutters, no thunder, no voices', .1),
  'land': ('Countryside at dusk around a lonely farmhouse, crickets, light wind in grass, creaking wood, no voices', .06),
  'garten': ('Night garden of a villa, crickets, fountain far away, gentle wind in trees, no voices, no music', .055),
  'bau': ('Busy construction site ambience, distant diesel machines, compressor hum, occasional metallic knocks, no voices, no music', .1),
  'halle': ('Boxing arena crowd waiting for the next round, large indoor hall, excited roar and chatter, unintelligible, no music', .13),
  'disko': ('Crowded nightclub guests talking and laughing loudly, unintelligible, glasses, no music at all', .08),
  'lokal': ('Full elegant restaurant, relaxed murmur of guests, cutlery and glasses, unintelligible, no music', .09),
  'foyer': ('Large marble lobby with quiet murmur, footsteps and soft reverberation, unintelligible, no music', .07),
  'kirche': ('Inside a large old stone church, hushed congregation, soft rustle, long reverberation, no music, no speech', .05),
  'garage': ('Underground car park ambience, low ventilation hum, distant drip, empty, no voices', .06),
  'hafen': ('Container harbour at night, water laps against the quay, ropes creak, far crane hum, no voices', .08),
  'marina': ('Yacht marina by day, small waves, halyards clink on masts, light breeze, distant people, no music', .08),
  'terminal': ('Busy modern airport terminal, many travellers, trolley wheels, wide hall reverberation, unintelligible, no music', .1),
  'vorfeld': ('Airport apron outdoors, idling jet turbine whine in the distance, wind, ground vehicles, no voices', .09),
  'messe': ('Large trade fair hall, hundreds of visitors, buzzing murmur, wide reverberation, unintelligible, no music', .1),
  'stadion': ('Football stadium crowd heard from a VIP box, chants and roar behind glass, unintelligible', .12),
  'konzert': ('Huge concert crowd before the show, screaming and chanting fans, large arena, unintelligible, no music', .12),
  'saal': ('Elegant ballroom reception, quiet refined conversation, soft glasses, unintelligible, no music', .07),
  'turnhalle': ('Citizens meeting in a school gymnasium, chairs, murmuring, coughs, wide reverberation, unintelligible', .08),
  'motor': ('Interior of a powerful sedan driving at constant speed, steady engine drone at constant rpm, no gear changes, no music', .13),
  'reifen': ('Continuous tire squeal of a car sliding through a long turn, constant, no engine', .14),
  'feuer': ('Large fire burning steadily, crackling and roaring flames, close', .14),
  'drohne': ('Quadcopter drone hovering steadily close by, constant buzzing propellers', .13),
}
def geraeusch(bank, T):
    D = lies(bank); jobs = []
    def eins(k):
        text, sek, art, z = T[k]; loop = art == 'loop'; teile = isinstance(art, tuple); n = 1 if loop or teile else art
        if any(q == k or q.rsplit('.', 1)[0] == k for q in D): return {}
        out = {}
        for i in range(n):
            b = ruf('sound-generation', {'text': text, 'duration_seconds': max(.5, sek), 'prompt_influence': .5, 'loop': loop, 'model_id': 'eleven_text_to_sound_v3'}); x = auf(b, 2 if loop or sek > 4 and not teile else 1)
            if loop: out[k] = zu(pegel(x, z), 80)
            elif teile:
                for j, s in enumerate(scheiben(x, art[1], art[2])): out[f'{k}.{j}'] = zu(pegel(s, z), 96)
            else: out[f'{k}.{i}'] = zu(pegel(putz(x, .004, .1, .02), z), 96)
        return out
    def lied(k):
        if k in D: return {}
        t, ms, z = MUSIK[k]; return {k: zu(pegel(auf(ruf('music', {'prompt': t, 'music_length_ms': ms, 'force_instrumental': True}), 2), z), 112)}
    vor = len(D); deckel()
    try:
        with ThreadPoolExecutor(4) as P:
            for o in P.map(lambda f: f[0](f[1]), [(eins, k) for k in T] + ([(lied, k) for k in MUSIK] if bank == 'klang' else [])): D.update(o)
    finally:
        if len(D) > vor: schreib(bank, D)
# Obergrenze: Nie mehr als GRENZE Credits im Monat, auch nicht bei einem Fehler im Skript
GRENZE = 280000
def verbraucht():
    for i in range(6): # ohne Zählerstand wird nichts erzeugt
        try: return json.loads(subprocess.run(['curl', '-s', '-m', '20', API + 'user/subscription'], capture_output=True).stdout)['character_count']
        except (ValueError, KeyError): time.sleep(8 + 6 * i)
    raise SystemExit('Zählerstand nicht lesbar')
STAND = [0, 0] # zuletzt gelesen, Zeitpunkt
def deckel(neu=0):
    if time.time() - STAND[1] > 90: STAND[:] = [verbraucht(), time.time()]
    v = STAND[0]
    if v + neu > GRENZE: raise SystemExit(f'Halt: {v} verbraucht, {neu} geplant, Grenze {GRENZE}')
    return v
# Rollen. Mehrere Stimmen: Jede Zeile wird von jeder gesprochen, wer spricht, entscheidet die Person im Spiel (w Frau, m Mann)
V = dict(ruben='ofELeDx2oLGg9Ng6d7NC', marc='HzBCRGsOskP44taMg2CT', frederick='picHqyHNqhfEq8cHUtCG', roderich='BDqe1qZiwPi7xspRxTgh', kris='ukONT0PiO5smfFLmTj12', plasa='j6tJ8jbxXyUvoq0QGMNY', chris='uUnmYv9aJqaqzs1wcFRH', simon='K5ZVtkkBnuPY6YqXs70E', julius='n6JEKnKG5a8I78SoBRry', stephan='IWm8DnJ4NGjFI7QAM5lM', jantosch='CVcPLXStXPeDxhrSflDZ', ela='NE7AIW5DoJ7lUosXV2KR', dana='otF9rqKzRHFgfwf6serQ', lisa='p2Wol3C7j3rHbfOrbL18', irene='NkMe1eztMQReztnhYfeX', carla='rKiu7lQ4c5P3az3745s3', doreen='mDRP1h6KfUD1XAUJxqr0',
  ava='AnvlJBAqSLDzEevYr9Ap', milly='VD1if7jDVYtAKs4P0FIY', alice='3BJlzlfZWFVNGCc1ha9m', anna='DEZHhPbmb8LVZmWufkCh', berta='CoFoB7a7PXA8RBsMHbua', johanna='coPfQIqaxowKv5u2s2bV', carola='K75lPKuh15SyVhQC1LrE', wiseirene='6BJSwM3QRbAChpMT6OLF', louisa='1iF3vHdwHKuVKSPDK23Z', laurad='5Aahq892EEb6MdNwMM3p', kathy='9VojQrRhoFFUbqyNRsxF', pauli='S87WJpstXs0Ge2ukRiXJ', cornelia='VGPs8uAVxETgmG3lNnZD', nadine='XFigb6fqZPxl2Q2dFOXN', laurap='zKHQdbB8oaQ7roNTiDTK',
  helmutc='Cqbq4nsuUe1we6J45miU', smoky='czb8zR3V35utWZxvKd9a', georg='LRpNiUBlcqgIsKUzcrlN', wallace='bAFkvitDGeDMmqo9gJzO', falk='GpMEuRGYD0oLjmn4ptQZ', christian='Rwqd9wksd18jej9ZWfbo', helmutd='5KvpaGteYkNayiswuX2h', willy='U2swAVvmpE98PJAkPUMP', mortimer='Lx8FLpMdqPr5gyGNDtNf', leander='qIvYM790licxrEuzK2qI', torsten='iCEMyUhOwgAy0egMANye', timo='JNpQqni9iUx1Jxy9h0P1', manuel='JH302OKVzGGJc47f08ex', titus='2HRQZj4BjKZ0bVgy6Ikf', nils='mk8kciAPymSDlinAde1e', marcus='6V1EWbNGUufEsfPFe5VA', conrad='fHhy0yYCa2scYpoTvzgV', schendel='Fghah4fztZORbiKfIGAs', william='oae6GCCzwoEbfc5FHdEu', juan='lx8LAX2EUAKftVz0Dk5z', lars='raYPS0b2ZPlIzZWkcD0G', thomas='ruSJRhA64v8HAqiqKXVw', hartlapp='AMJfLTmTy3vPtjSvrGqZ', anton='Ay1WwRHxUsu3hEeAp8JZ')
ROLLE = { '@kevin': 'ruben', 'Kevin': 'ruben', '@lena': 'ava', '@dieter': 'georg', '@sami': 'falk', '@reiter': 'johanna', 'Dr. Reiter': 'johanna', '@marco': 'christian', '@anja': 'carola', '@viktor': 'wallace', 'Kral': 'wallace', '@ilona': 'laurad', '@katja': 'alice', '@jonas': 'torsten', 'Unbekannte Nummer': 'torsten', 'Feld': 'torsten', 'Frau Sommer': 'carola', 'Lena': 'ava', 'Hallmann': 'georg', 'Sami': 'falk', 'Bellini': 'christian', 'Frau Kral': 'laurad', 'Katja': 'alice', 'Ahrens': 'titus', 'Kessler': 'schendel', 'NOVA': 'milly', 'Carver': 'nils', 'Sofia': 'pauli', 'Präsidentin Varga': 'wiseirene', 'Prinz Adrian': 'leander', 'Dr. Okoye': 'louisa', '@tim': 'titus', '@kessler': 'schendel', '@nova': 'milly', '@carver': 'nils', '@sofia': 'pauli', '@varga': 'wiseirene', '@adrian': 'leander', '@okoye': 'louisa',
  'Du': 'anton', 'Mira': 'laurap', 'Jannis': 'timo', 'Zentrale': 'helmutc', 'Einsatzleitung': 'helmutc', 'Bruno': 'hartlapp', 'Janko': 'stephan', 'Krug': 'helmutd', 'Rocco': 'willy', 'Falk': 'smoky', 'Kranich': 'mortimer', 'Käufer': 'manuel', 'Kowalski': ['m:marcus', 'w:kathy'], 'Manager': 'conrad', 'Rosa': 'kathy', 'Nele': 'berta', 'Juno': 'anna', 'Kellner': ['m:juan', 'w:nadine'], 'Barkeeper': 'lars', 'Pfarrer': 'william', 'Stange': 'willy', 'Polier': 'hartlapp', 'Kranführer': 'marcus', 'Lindner': 'william', 'Delegierter': 'schendel', 'Kapitän': 'hartlapp', 'Ehrenwache': 'marcus', 'Gast': ['m:juan', 'w:kathy'], 'Falscher Page': 'juan', 'Anwalt des Konzerns': 'thomas', 'Demonstrant': 'conrad', 'Vermummter': ['m:conrad', 'w:nadine'],
  'Richterin': 'doreen', 'Staatsanwältin': 'cornelia', 'Aktivistin': 'anna', 'Studentin': 'nadine', 'Frau Berger': 'lisa', 'Herr Kolb': 'helmutd', 'Mann mit Blumen': 'roderich', 'Sprecher': 'frederick', 'Stadionsprecher': 'frederick', 'Ringrichter': 'thomas', 'Moderator': 'thomas', 'Mann': ['m:roderich', 'w:berta'], 'Rivale': ['kris', 'plasa'], 'Fahrer': 'jantosch', 'Gruppe': 'chris', 'Novak-Fan': 'kris', 'Brandstifter': ['m:plasa', 'w:kathy'], 'Mann am Nebentisch': ['m:plasa', 'w:cornelia'], 'Trauzeuge': 'lars', 'Kopfgeldjäger': ['m:marcus', 'w:cornelia'], 'Mann im Garten': ['m:kris', 'w:kathy'], 'Krals Mann': ['m:manuel', 'w:cornelia'],
  'fan': ['w:ela', 'w:dana', 'm:simon', 'm:julius'], 'leute': ['w:irene', 'w:lisa', 'm:stephan', 'm:julius'], 'neben': ['w:carla', 'w:irene', 'm:stephan'] }
ROLLE = {k: [v] if isinstance(v, str) else v for k, v in ROLLE.items()}
AUSSPRACHE = { 'Aydın': 'Eidin', '69 Komma 8': 'Neunundsechzig Komma acht', '„': '', '“': '', 'K. o.': 'K.O.' }
def name(stimme, text): return stimme + '.' + hashlib.sha1(text.encode()).hexdigest()[:10]
def sprechtext(t):
    for a, b in AUSSPRACHE.items(): t = t.replace(a, b)
    return t
def stimmen():
    Z = json.loads(subprocess.run(['node', R + '/tools/zeilen.mjs'], capture_output=True, check=True).stdout); J, wo, plan = {}, {}, {}; import glob
    alt = {}
    for p in glob.glob(R + '/ton/*.json'): alt.update(lies(os.path.basename(p)[:-5]))
    for p in ('alle', *[os.path.basename(q)[:-4] for q in glob.glob(R + '/ton/k_*.bin')]): alt.update(lies(p))
    for m, L in Z.items():
        T, nb = plan.setdefault(m, {}), 0
        for rolle, text, regie in L:
            if rolle not in ROLLE: raise SystemExit('Keine Stimme für ' + rolle)
            S = ROLLE[rolle]
            if rolle == 'neben': S = [S[nb % len(S)]]; nb += 1
            if rolle == 'fan' and any(name('chris', text) in alt for _ in [0]): S = S + ['m:chris']
            for s in S:
                g, v = s.split(':') if ':' in s else ('', s); k = name(v, text); J.setdefault(k, (v, (regie + ' ' if regie else '') + sprechtext(text))); wo.setdefault(k, set()).add(m); T.setdefault(text, []).append((rolle, g, k))
    K = {m: next((r for r, _, _ in L if r[0] == '@'), '') for m, L in Z.items()}; K = {m: {r for r, _, _ in L if r[0] == '@'} for m, L in Z.items()}
    def ort(k): # Datei: nur eine Mission, sonst je Schutzperson, sonst für alle
        M = wo[k]; g = set.intersection(*[K[m] for m in M]); return next(iter(M)) if len(M) == 1 else 'k_' + sorted(g)[0][1:] if g else 'alle'
    fehlt = [k for k in J if k not in alt]; n = sum(len(J[k][1]) for k in fehlt); print(len(J), 'Aufnahmen,', len(fehlt), 'neu,', n, 'Zeichen, bisher', deckel(int(n * 1.05)))
    if '-n' in sys.argv: return
    def eins(k): v, t = J[k]; return k, zu(pegel(putz(auf(ruf('text-to-speech/' + V[v], {'text': t, 'model_id': 'eleven_v4', 'language_code': 'de', 'voice_settings': {'stability': .4, 'similarity_boost': .8}}))), .15), 56)
    grenz = int(sys.argv[sys.argv.index('-z') + 1]) if '-z' in sys.argv else 450; t0 = time.time(); fertig = 0
    try:
        with ThreadPoolExecutor(8) as P:
            for a in range(0, len(fehlt), 40):
                if time.time() - t0 > grenz: break
                deckel(sum(len(J[k][1]) for k in fehlt[max(0, a - 400):a + 40]))
                for k, b in P.map(eins, fehlt[a:a + 40]): alt[k] = b; fertig += 1
    finally:
        B = {}
        for k in J:
            if k in alt: B.setdefault(ort(k), {})[k] = alt[k]
        for b in B: schreib(b, B[b])
        for m, T in plan.items():
            I = {'': sorted({ort(k) for q in T.values() for _, _, k in q if k in alt} - {m})}
            for t, q in T.items():
                q = [x for x in q if x[2] in alt]; allg = [x for x in q if x[0] in ('fan', 'leute', 'neben', 'Mann', 'Rivale')]; W = {r for r, _, _ in q}
                if len(W) > 1:
                    for r in W: I[(r if r[0] == '@' and sum(w[0] == '@' for w in W) > 1 else '*' if r[0] == '@' else r) + '|' + t] = [[g, k] for x, g, k in q if x == r]
                q = allg or q
                if q: I[t] = [list(x) for x in dict.fromkeys((g, k) for _, g, k in q)]
            open(f'{R}/ton/{m}.json', 'w').write(json.dumps(I, ensure_ascii=False, separators=(',', ':')))
        print(fertig, 'neu,', len(fehlt) - fertig, 'offen')
if __name__ == '__main__':
    os.makedirs(R + '/ton', exist_ok=True); w = sys.argv[1]
    if w == 'klang': geraeusch('klang', KLANG)
    elif w == 'effekt': geraeusch('effekt', EFFEKT)
    elif w == 'song':
        k, t, ms, z = SONG; D = lies('o_song'); deckel(2500)
        if k not in D: schreib('o_song', {k: zu(pegel(auf(ruf('music', {'prompt': t, 'music_length_ms': ms}), 2), z), 112)})
    elif w == 'titel':
        k, t, ms, z = TITEL; D = lies('o_titel'); deckel(6000)
        if k not in D: schreib('o_titel', {k: zu(pegel(auf(ruf('music', {'prompt': t, 'music_length_ms': ms}), 2), z), 112)})
    elif w == 'orte':
        with ThreadPoolExecutor(3) as P: list(P.map(lambda k: geraeusch('o_' + k, {k: (ORTE[k][0], 22, 'loop', ORTE[k][1])}), ORTE))
    else: stimmen()
