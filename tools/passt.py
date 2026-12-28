# Welche Köpfe schließen auf welchem Körper? Der Hals am Kopf muss rundum bis unter den Kragenrand reichen. Liefert {Körper: [Köpfe]}
import numpy as np
from insel import glb
B = 36
def halsrand(p): # tiefster offener Rand des Körpers je Blickwinkel um den Hals
    X = p['X']; k = np.round(X * 3000).astype(int); _, w = np.unique(k, axis=0, return_inverse=True); w = w.ravel(); E = {}
    for t in p['I']:
        for a, b in ((0, 1), (1, 2), (2, 0)): x, y = w[t[a]], w[t[b]]; E.setdefault((min(x, y), max(x, y)), []).append((t[a], t[b])) if x != y else None
    P = []
    for e in E.values():
        if len(e) == 1:
            a, b = X[e[0][0]], X[e[0][1]]
            if min(a[1], b[1]) > 1.22 and max(abs(a[0]), abs(b[0])) < .16: P += [a + (b - a) * s for s in np.linspace(0, 1, 6)]
    return np.array(P)
def winkel(P, c): return ((np.arctan2(P[:, 0], P[:, 2] - c) / (2 * np.pi) + 1) * B).astype(int) % B
def tiefe(P, w, r): return np.array([P[w == i, 1].min() if (w == i).any() else r for i in range(B)])
def flaeche(p):
    a, b, c = (p['X'][p['I'][:, i]] for i in range(3)); L = [a * u + b * v + c * (1 - u - v) for u in np.linspace(0, 1, 5) for v in np.linspace(0, 1, 5) if u + v <= 1]; return np.concatenate(L)
def tabelle(ids, solo=()):
    K, H = {}, {}
    for n in ids:
        G = glb(n); K[n] = halsrand([q for q in G if 'body' in q['mat']][0]); h = [q for q in G if 'head' in q['mat']]
        if h: P = flaeche(h[0]); H[n] = P[(P[:, 1] > 1.2) & (P[:, 1] < 1.62)]
    out = {}
    for n in ids:
        R = K[n]
        if not len(R) or n not in H: out[n] = [n]; continue
        c = R[:, 2].mean(); rw = winkel(R, c); rand = tiefe(R, rw, 9)
        def luecke(h): t = tiefe(H[h], winkel(H[h], c), 9); m = rand < 9; return np.maximum(0, t - rand)[m]
        own = luecke(n); L = []
        for h in ids:
            if h not in H or ('Female' in h) != ('Female' in n) or (n in solo or h in solo) and h != n: continue
            d = luecke(h) - own
            if h == n or d.max() < .012: L.append(h)
        out[n] = L
    return out
if __name__ == '__main__':
    import glob, os; from insel import C
    ids = sorted(os.path.basename(f)[:-4] for f in glob.glob(C + '*.glb') if os.path.basename(f).startswith(('Female_Ad', 'Male_Ad', 'Business')))
    for n, L in tabelle(ids, ('Female_Adult_06',)).items(): print(n, len(L), [x.replace('_Adult_', '').replace('usiness_', '') for x in L])
