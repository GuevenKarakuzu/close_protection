# Überträgt CMU-Bewegungsaufnahmen (BVH, mocap.cs.cmu.edu) auf das Rocketbox-Skelett und hängt sie an anim.bin an.
# Aufruf: python3 tools/mocap.py <Ordner mit BVH>   (vorhandene Clips c_* werden ersetzt)
import json, os, struct, sys, numpy as np
src = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'chars'); U = .056444; STEP = 4
# name: Datei, erstes und letztes Bild (30/s), Bild für die Blickrichtung, Art (still = am Ort, fall, up), Faust
CLIPS = {
    'c_guard': ('143_23', 0, 11, 'hand:17', 'still', 1), 'c_jab': ('143_23', 9, 27, 'hand:17', 'still', 1), 'c_cross': ('143_23', 25, 46, 'hand:17', 'still', 1), 'c_upper': ('143_23', 44, 71, 'hand:17', 'still', 1),
    'c_dance1': ('15_04', 3290, 3420, 'hips:3444', 'loop', .5), 'c_dance2': ('15_04', 3500, 3690, 'hips:3478', 'loop', .5), 'c_dance3': ('55_02', 60, 360, 'hips:60', 'loop', .45), 'c_dance4': ('15_04', 3984, 4172, 'hips:3948', 'loop', .5),
    'c_fall': ('90_18', 13, 46, 'hips:13', 'fall', .3), 'c_getup': ('140_08', 36, 168, 'hips:165', 'up', .2)}
MAP = {'Bip01': 'Hips', 'Bip01 Spine': 'LowerBack', 'Bip01 Spine1': 'Spine', 'Bip01 Spine2': 'Spine1', 'Bip01 Neck': 'Neck1', 'Bip01 Head': 'Head',
       **{f'Bip01 {s} {a}': {'L': 'Left', 'R': 'Right'}[s] + b for s in 'LR' for a, b in (('Clavicle', 'Shoulder'), ('UpperArm', 'Arm'), ('Forearm', 'ForeArm'), ('Hand', 'Hand'), ('Thigh', 'UpLeg'), ('Calf', 'Leg'), ('Foot', 'Foot'), ('Toe0', 'ToeBase'))}}
ARMS = {'c_dance3': ('15_04', 4400, 4460)}  # Tanzschritt ohne Partner: Arme aus einer anderen Aufnahme, hin und zurück gespielt
NEXT = {'UpperArm': 'Forearm', 'Forearm': 'Hand', 'Thigh': 'Calf', 'Calf': 'Foot'}  # Knochen, deren Ruherichtung angeglichen wird

def rot(ax, a):
    c, s = np.cos(a), np.sin(a); z = np.zeros_like(c); o = np.ones_like(c)
    return np.moveaxis(np.array({'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[ax]), -1, 0)
def bvh(p):
    L = open(p).read().split('\n'); J = []; st = []; i = ch = 0
    while not L[i].startswith('MOTION'):
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT'): J.append(dict(n=t[1], p=st[-1] if st else -1)); st.append(len(J) - 1)
        elif t and t[0] == 'End': st.append(None)
        elif t and t[0] == 'OFFSET' and st[-1] is not None: J[st[-1]]['o'] = np.array([float(x) for x in t[1:]]) * U
        elif t and t[0] == 'CHANNELS': J[st[-1]]['c'] = [(ch + k, x) for k, x in enumerate(t[2:])]; ch += int(t[1])
        elif t and t[0] == '}': st.pop()
        i += 1
    D = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()])[1:][::STEP]; N = len(D); W = {}; P = {}; Z = {}
    for j in J:
        r = np.tile(np.eye(3), (N, 1, 1)); o = np.tile(j['o'], (N, 1))
        for k, x in j['c']:
            if 'pos' in x: o[:, 'XYZ'.index(x[0])] += D[:, k] * U
            else: r = r @ rot(x[0], np.radians(D[:, k]))
        q = J[j['p']]['n'] if j['p'] >= 0 else None; P[j['n']] = o if q is None else P[q] + np.einsum('nij,nj->ni', W[q], o); W[j['n']] = r if q is None else W[q] @ r; Z[j['n']] = j['o'] if q is None else Z[q] + j['o']
    return W, P, Z, N
def m2q(M):
    o = np.empty((len(M), 4)); 
    for i, m in enumerate(M):
        K = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], m.trace()]]) / 3
        w, v = np.linalg.eigh(K); o[i] = v[:, -1]
    for i in range(1, len(o)):
        if o[i] @ o[i - 1] < 0: o[i] *= -1
    return o
def q2m(q): x, y, z, w = np.array(q) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)

# Ruhehaltung des Zielskeletts
b = open(f'{R}/Male_Adult_08.glb', 'rb').read(); G = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]])['nodes']; par = {c: i for i, n in enumerate(G) for c in n.get('children', [])}; idx = {n.get('name'): i for i, n in enumerate(G)}
def world(i):
    M = np.eye(3); p = np.zeros(3); chain = []
    while i is not None: chain.append(i); i = par.get(i)
    for k in reversed(chain): n = G[k]; p = p + M @ np.array(n.get('translation', [0, 0, 0])); M = M @ q2m(n.get('rotation', [0, 0, 0, 1])) * n.get('scale', [1])[0]
    s = np.cbrt(np.linalg.det(M)); return M / s, p
meta = json.load(open(f'{R}/anim.json')); raw = open(f'{R}/anim.bin', 'rb').read(); B = meta['bones']; meta['clips'] = [c for c in meta['clips'] if not c['name'].startswith('c_')]; nb = len(B)
end = max(c['q'] + c['n'] * nb * 8 for c in meta['clips']); out = bytearray(raw[:end]); T = {n: world(idx[n]) for n in B}; up = {n: G[par[idx[n]]].get('name') for n in B}; RP, _ = world(par[idx['Bip01']])
ref = next(c for c in meta['clips'] if c['name'] == 'm_idle_neutral_01'); fing = np.frombuffer(raw, np.int16, nb * 4, ref['q']).reshape(nb, 4) / 32767; hipH = np.frombuffer(raw, np.float32, 3, ref['p'])[1]
leg = lambda P, a, c, d: np.linalg.norm(P[a] - P[c]) + np.linalg.norm(P[c] - P[d]); tl = leg({k: v[1] for k, v in T.items()}, 'Bip01 L Thigh', 'Bip01 L Calf', 'Bip01 L Foot'); starts = {}
for name in ('c_guard', 'c_jab', 'c_cross', 'c_upper', 'c_getup', 'c_fall', 'c_dance1', 'c_dance2', 'c_dance3', 'c_dance4'):
    f, a, z, look, kind, fist = CLIPS[name]; W, P, Z, N = bvh(f'{src}/{f}.bvh')
    if name in ARMS:
        g, q0, q1 = ARMS[name]; WA = bvh(f'{src}/{g}.bvh')[0]; J = np.arange(N) % (2 * (q1 - q0)); J = q0 + np.where(J < q1 - q0, J, 2 * (q1 - q0) - 1 - J); T0 = W['Spine1'] @ np.swapaxes(WA['Spine1'][J], -1, -2)
        for s in ('Left', 'Right'):
            for k in ('Shoulder', 'Arm', 'ForeArm', 'Hand'): W[s + k] = T0 @ WA[s + k][J]
    how, k = look.split(':'); k = int(k)
    d = P['LeftHand'][k] - P['Hips'][k] if how == 'hand' else W['Hips'][k] @ np.array([0, 0, 1.]); Y = rot('Y', np.array([-np.arctan2(d[0], d[2])]))[0]; I = range(a, z); n = len(I); sc = tl / leg(Z, 'LeftUpLeg', 'LeftLeg', 'LeftFoot')
    WT = {}; AL = {}
    for t in B:
        M0 = T[t][0]; s = MAP.get(t)
        if s:
            last = t.split()[-1]; A = np.eye(3)
            if last in NEXT: q = t[:-len(last)] + NEXT[last]; A = between(T[q][1] - T[t][1], Z[MAP[q]] - Z[s])
            elif last in ('Hand', 'Foot'): A = None
            if A is None: pr = up[t]; A = AL[pr]
            WT[t] = Y @ W[s][a:z] @ A @ M0; AL[t] = A
        elif 'Finger' in t:
            M = q2m(fing[B.index(t)]); base = t[-1] if len(t.split()[-1]) == 7 else None; thumb = 'Finger0' in t; g = fist * (0.35 if thumb else 1.25 if base else 1.45); WT[t] = WT[up[t]] @ (M @ rot('Z', np.array([g]))[0])
        else: WT[t] = WT[up[t]] @ np.linalg.inv(T[up[t]][0]) @ M0
    p = np.einsum('ij,nj->ni', Y, P['Hips'][a:z]) * sc; feet = np.minimum(P['LeftToeBase'][:, 1], P['RightToeBase'][:, 1]) * sc; toe = T['Bip01 L Toe0'][1][1]
    p[:, 1] += toe - (np.percentile(feet, 8) if kind in ('still', 'loop') else feet[a] if kind == 'fall' else feet[z - 1])
    u = np.linspace(0, 1, n)[:, None]; H = p[:, [0, 2]].copy()
    if kind == 'loop': H -= H[:1] * (1 - u) + H[-1:] * u; H -= H.mean(0)
    if kind == 'still': H -= H[:1] * (1 - u) + H[-1:] * u
    if kind == 'up': H -= H[-1:]; starts['up'] = H[0].copy()
    if kind == 'fall': H -= H[:1]; H += (starts['up'] - H[-1]) * u
    p[:, [0, 2]] = H; p[:, 1] = np.maximum(p[:, 1], .125); Q = np.zeros((n, nb, 4))
    for i, t in enumerate(B): pw = RP[None] if t == 'Bip01' else WT[up[t]]; Q[:, i] = m2q(np.swapaxes(pw, -1, -2) @ WT[t])
    if kind == 'loop':  # Ende weich in den Anfang überblenden, damit die Schleife nicht springt
        b = 14
        for i in range(b + 1):
            k = i / b; k = k * k * (3 - 2 * k); j = n - 1 - b + i; w = Q[0]; g = np.sign(np.sum(Q[j] * w, -1, keepdims=True)); Q[j] = Q[j] * (1 - k) + w * g * k; Q[j] /= np.linalg.norm(Q[j], axis=-1, keepdims=True); p[j] = p[j] * (1 - k) + p[0] * k
    p = p @ RP; po = len(out); out += p.astype('<f4').tobytes(); qo = len(out); out += np.round(Q * 32767).astype('<i2').tobytes(); meta['clips'].append(dict(name=name, n=n, dur=round((n - 1) / 30, 4), speed=0, p=po, q=qo, **({} if kind == 'loop' else {'once': 1}))); print(name, n, 'Hüfte', p[:, 1].min().round(2), p[:, 1].max().round(2), 'Ruhe', round(float(hipH), 2), 'Weg', H[0].round(2), H[-1].round(2))
open(f'{R}/anim.bin', 'wb').write(out); json.dump(meta, open(f'{R}/anim.json', 'w'), separators=(',', ':')); print(len(out))
