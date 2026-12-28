# Farbmasken der Kleidung: Rot = Oberteil, Grün = Hose oder Rock, Blau = Haut am Körper. Schuhe, Gürtel und Abgesetztes bleiben schwarz.
# Dazu js/stoffe.js mit der mittleren Helligkeit je Teil und dem Hautton. Aufruf: python3 tools/masken.py
import json, glob, os, numpy as np
from PIL import Image, ImageFilter
from insel import glb, inseln, raster, C
from passt import tabelle
N = 512
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def lab(rgb):
    l = lin(rgb / 255.); x = l @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089]); f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
info = {}; ids = sorted(os.path.basename(f)[:-4] for f in glob.glob(C + '*.glb'))
for n in ids:
    if not n.startswith(('Female', 'Male', 'Business')): continue
    try: im = np.array(Image.open(C + n + '_body_color.webp').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float)
    except FileNotFoundError: continue
    p = [q for q in glb(n) if 'body' in q['mat']][0]; F = inseln(p); L = lab(im); G = lin(im / 255) @ np.array([.3, .59, .11]); parts = []
    for r in np.unique(F[p['I'][:, 0]]):
        T = p['I'][F[p['I'][:, 0]] == r]; m = raster(p, T, N); v = np.unique(T); y = p['X'][v][:, 1]; b, c = np.unique([p['bone'][i].split()[-1].rstrip('0123456789') for i in v], return_counts=True); parts.append(dict(m=m, y0=y.min(), y1=y.max(), ym=np.median(y), b=b[c.argmax()], hand=np.isin([p['bone'][i].split()[-1].rstrip('0123456789') for i in v], ['Hand', 'Finger']).mean(), c=np.median(L[m], 0) if m.any() else np.zeros(3), a=m.sum()))
    H = [q for q in parts if q['hand'] > .7 and q['a'] > 1000]; hm = np.any([q['m'] for q in H], 0) if H else np.zeros((N, N), bool); hc = np.median(L[hm], 0) if hm.any() else np.array([70, 15, 20]); skin = hm.copy(); top, bot = [], []
    near = lambda c: np.hypot(c[..., 1] - hc[1], c[..., 2] - hc[2]) + np.maximum(0, abs(c[..., 0] - hc[0]) - 16) * .7
    for q in parts:
        if any(q is h for h in H): continue
        arm = q['b'] in ('Forearm', 'UpperArm', 'Hand') and q['y1'] - q['y0'] < .5; leg = q['b'] in ('Calf', 'Thigh', 'Foot')
        if q['a'] > 60 and near(q['c']) < (13 if leg else 9) and np.hypot(*q['c'][1:]) > 12 and (arm or leg): skin |= q['m']; q['k'] = 'haut'; continue
        if q['y1'] < .55: q['k'] = 'schuh'; continue
        q['k'] = 'top' if q['y0'] > .78 and not (leg and q['y1'] < 1.02) or q['y1'] > 1.25 else 'bot'; (top if q['k'] == 'top' else bot).append(q)
    def teil(Q):
        if not Q: return np.zeros((N, N), bool), 0
        big = max(Q, key=lambda q: q['a']); m = np.zeros((N, N), bool)
        for q in Q:
            d = q['c'] - big['c']
            if np.hypot(d[1], d[2]) + abs(d[0]) * .6 < 17: m |= q['m']
        return m, big
    tm, tb = teil(top); bm, bb = teil(bot); bm &= ~tm
    # Haut im Ausschnitt oder am Bein innerhalb eines Kleidungsstücks, Stiefel am Hosenbein
    for m, big in ((tm, tb), (bm, bb)):
        if not big: continue
        s = m & (near(L) < 8) if near(big['c']) > 15 else np.zeros_like(m); s = np.array(Image.fromarray((s * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127; skin |= s; m &= ~s
    if bb:
        d = np.sqrt(((L - bb['c']) * [.5, 1, 1]) ** 2).sum(-1); far = np.array(Image.fromarray((((d > 22) & bm) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9))) > 127; bm &= ~far
    o = np.zeros((N, N, 3), np.uint8); o[..., 0] = tm * 255; o[..., 1] = bm * 255; o[..., 2] = skin * 255; img = Image.fromarray(o); grow = img
    for _ in range(3): g = grow.filter(ImageFilter.MaxFilter(3)); e = np.array(grow); w = e.max(-1) == 0; allp = np.any([q['m'] for q in parts], 0); w &= ~allp; e[w] = np.array(g)[w]; grow = Image.fromarray(e)
    grow.resize((256, 256), Image.BOX).save(C + n + '_maske.webp', lossless=True, method=6)
    r = lambda a: [round(float(x), 3) for x in a]; info[n] = [round(float(np.median(G[tm])), 3) if tm.any() else 0, round(float(np.median(G[bm])), 3) if bm.any() else 0, r(np.median(lin(im / 255)[hm], 0)) if hm.any() else [.6, .36, .24]]
    print(n, info[n], 'Anteile %.2f %.2f %.2f' % (tm.mean(), bm.mean(), skin.mean()), 'KB', os.path.getsize(C + n + '_maske.webp') // 1024)
# Köpfe: Haare oder Kopftuch. Der Abstand der Farbe zwischen Haut und Haar entscheidet, Augen und Mund bleiben frei
kopf = {}
for n in ids:
    if not n.startswith(('Female', 'Male', 'Business')) or not os.path.exists(C + n + '_head_color.webp'): continue
    im = np.array(Image.open(C + n + '_head_color.webp').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float); L = lab(im); G = lin(im / 255) @ np.array([.3, .59, .11]); y, x = np.mgrid[0:N, 0:N] / N
    haut = np.median(L[(abs(x - .5) < .1) & (abs(y - .36) < .04)], 0); tuch = n == 'Female_Adult_06'
    if tuch: m = np.clip((np.hypot(L[..., 1] - haut[1], L[..., 2] - haut[2]) - 9) / 8, 0, 1) * (L[..., 0] > 25); m[((x - .5) / .12) ** 2 + ((y - .34) / .13) ** 2 < 1] = 0
    else:
        q = L[(y < .06) & (L[..., 0] > 3)]; haar = np.median(q, 0) if len(q) else haut; d = (haar - haut) * [.7, 1, 1]; ln = (d ** 2).sum()
        if ln < 260: m = np.zeros((N, N))
        else: t = ((L - haut) * [.7, 1, 1] * d).sum(-1) / ln; m = np.clip((t - .38) / .4, 0, 1) * (L[..., 0] > 2)
        m[(((x - .5) / .17) ** 2 + ((y - .32) / .13) ** 2 < 1) & (y > .19)] = 0; m[(y > .44) & (y < .66)] *= .0 if n.startswith('F') or 'Business' in n else 1
        m[(y > .62) & (x < .7)] *= 1 if n in ('Female_Adult_15', 'Female_Adult_08', 'Female_Adult_11', 'Female_Adult_09', 'Female_Party_02') else 0
    m[(y > .69) & (x < .2) | (y > .83) & (x < .36) if tuch else (y > .63) & (x < .36)] = 0
    im2 = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)); im2.resize((256, 256), Image.BOX).save(C + n + '_kopf.webp', quality=70, method=6); kopf[n] = round(float(np.median(G[m > .8])), 4) if (m > .8).sum() > 400 else 0
for n in kopf: info.setdefault(n, [0, 0, [.6, .36, .24]]).append(kopf[n])
print(kopf)
open(os.path.join(C, '..', '..', 'js', 'stoffe.js'), 'w').write('// Erzeugt von tools/masken.py: je Modell mittlere Helligkeit von Oberteil und Hose, Hautton der Hände (linear), Helligkeit der Haare\nexport const STOFFE = ' + json.dumps(info, separators=(',', ':')) + ';\n// Köpfe, deren Hals bis unter den Kragen dieses Körpers reicht\nexport const PAARE = ' + json.dumps(tabelle(sorted(info), ('Female_Adult_06', 'Female_Party_02')), separators=(',', ':')) + ';\n')
