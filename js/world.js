// Welt-Layout, Navigation, Kollision. Reine Daten + Mathematik, kein Rendering.
// Koordinaten: x = Ost, z = Süd, Meter. Blickrichtung: yaw 0 schaut nach -z (Norden).
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export const BOUNDS = { x0: -100, x1: 100, z0: -57, z1: 60 };

// Solide Häuserblöcke [x0,z0,x1,z1]
export const BLOCKS = [
  { id: 'A1', r: [-90, -52, -66, 0] }, { id: 'A2', r: [-62, -52, -38, 0] },
  { id: 'B1', r: [-33, -52, 22, -28] }, { id: 'B2', r: [-33, -24, 22, 0] },
  { id: 'C1', r: [32, -52, 40, -34] }, { id: 'RH', r: [40, -52, 72, -34] }, { id: 'C2', r: [72, -52, 90, -34] }, { id: 'C3', r: [76, -34, 90, 0] },
  { id: 'D', r: [-90, 12, -38, 44] },
  { id: 'E1', r: [-33, 12, -8, 44] }, { id: 'E2', r: [-4, 12, 22, 44] },
  { id: 'F1', r: [32, 12, 60, 44] }, { id: 'F2', r: [65, 12, 90, 44] },
];
// Kulisse außerhalb des Spielfelds
export const BACKDROP = [
  [-126, -70, 126, -57], [-126, 60, 126, 73], [-114, -57, -100, 44], [100, -57, 114, 44],
];

// Straßennetz für die Planung
export const NODES = {
  n1: [-95, -54.5], n2: [-64, -54.5], n3: [-35.5, -54.5], n4: [27, -54.5], n5: [95, -54.5],
  m1: [-95, 6], m2: [-64, 6], m3: [-35.5, 6], m4: [-6, 6], m5: [27, 6], m6: [62.5, 6], m7: [95, 6],
  s1: [-95, 46], s3: [-35.5, 46], s4: [-6, 46], s5: [27, 46], s6: [62.5, 46], s7: [95, 46],
  h3: [-35.5, -26], h5: [27, -26], k2: [52, -14],
  hotel: [-78, 3], mode: [-20, 3], juwel: [12, 9], cafe: [66, -8], rathaus: [56, -31], sport: [97, -20],
  wohnung: [-80, -54], uebergabe: [-6, -54.5],
  carW: [-58, 46.6], carM: [8, 46.6], carO: [94, 28],
};
const STREET = {
  main: { name: 'Lange Gasse', w: 12, crowd: 1, exits: .9, sight: .45 },
  gerber: { name: 'Gerbergang', w: 5, crowd: .1, exits: .25, sight: .15 },
  nadel: { name: 'Nadelöhr', w: 4, crowd: .05, exits: 0, sight: .05 },
  schmied: { name: 'Schmiedgasse', w: 5, crowd: .3, exits: .3, sight: .15 },
  hof: { name: 'Hofgasse', w: 4, crowd: .1, exits: .05, sight: .1 },
  durch: { name: 'Durchgang', w: 4, crowd: .1, exits: 0, sight: .05 },
  fischer: { name: 'Fischergasse', w: 5, crowd: .2, exits: .1, sight: .1 },
  rathausg: { name: 'Rathausgasse', w: 10, crowd: .6, exits: .7, sight: .4 },
  markt: { name: 'Marktplatz', w: 30, crowd: 1, exits: 1, sight: 1 },
  west: { name: 'Weststraße', w: 10, crowd: .3, exits: .5, sight: .5 },
  ost: { name: 'Oststraße', w: 10, crowd: .3, exits: .5, sight: .5 },
  ring: { name: 'Ringstraße', w: 14, crowd: .5, exits: .8, sight: .7, road: true },
};
const EL = [
  ['n1', 'wohnung', 'gerber'], ['wohnung', 'n2', 'gerber'], ['n2', 'n3', 'gerber'], ['n3', 'uebergabe', 'gerber'], ['uebergabe', 'n4', 'gerber'], ['n4', 'n5', 'gerber'],
  ['m1', 'hotel', 'main'], ['hotel', 'm2', 'main'], ['m2', 'm3', 'main'], ['m3', 'mode', 'main'], ['mode', 'm4', 'main'], ['m4', 'juwel', 'main'], ['juwel', 'm5', 'main'], ['m5', 'm6', 'main'], ['m6', 'm7', 'main'],
  ['s1', 'carW', 'ring'], ['carW', 's3', 'ring'], ['s3', 's4', 'ring'], ['s4', 'carM', 'ring'], ['carM', 's5', 'ring'], ['s5', 's6', 'ring'], ['s6', 's7', 'ring'],
  ['n1', 'm1', 'west'], ['m1', 's1', 'west'], ['n2', 'm2', 'nadel'], ['n3', 'h3', 'schmied'], ['h3', 'm3', 'schmied'], ['m3', 's3', 'schmied'],
  ['h3', 'h5', 'hof'], ['m4', 's4', 'durch'], ['n4', 'h5', 'rathausg'], ['h5', 'm5', 'rathausg'], ['m5', 's5', 'rathausg'], ['m6', 's6', 'fischer'],
  ['n5', 'sport', 'ost'], ['sport', 'm7', 'ost'], ['m7', 'carO', 'ost'], ['carO', 's7', 'ost'],
  ['m5', 'k2', 'markt'], ['m6', 'k2', 'markt'], ['h5', 'k2', 'markt'], ['k2', 'cafe', 'markt'], ['m6', 'cafe', 'markt'], ['k2', 'rathaus', 'markt'],
];
export const EDGES = EL.map(([a, b, s]) => ({ a, b, s, ...STREET[s], len: Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]) }));
export const STREETS = STREET;
export const ADJ = {};
for (const e of EDGES) { (ADJ[e.a] ??= []).push({ to: e.b, e }); (ADJ[e.b] ??= []).push({ to: e.a, e }); }

export const SAFES = {
  polizei: { name: 'Polizeiwache', x: 30.6, z: 30, node: 'm5' },
  apotheke: { name: 'Apotheke Löwen', x: -50, z: 10.8, node: 'm2' },
  rathaus: { name: 'Rathaus-Foyer', x: 50, z: -32.6, node: 'rathaus' },
  hotel: { name: 'Altenburger Hof', x: -72, z: 1.2, node: 'hotel' },
};
export const CARS = {
  carM: { name: 'Ringstraße Mitte', x: 8, z: 49.3, rot: Math.PI / 2, ex: 8, ez: 47.4 },
  carW: { name: 'Ringstraße West', x: -58, z: 49.3, rot: Math.PI / 2, ex: -58, ez: 47.4 },
  clubH: { name: 'Gerbergang', x: -75.4, z: -55.6, rot: Math.PI / 2, ex: -74, ez: -53.7 },
  clubF: { name: 'Lange Gasse', x: -42, z: 6.8, rot: Math.PI / 2, ex: -42, ez: 4.7 },
  gastroV: { name: 'Lange Gasse West', x: -25, z: 9.8, rot: Math.PI / 2, ex: -25, ez: 7.4 },
  gastroH: { name: 'Ringstraße Süd', x: 35, z: 49.3, rot: Math.PI / 2, ex: 35, ez: 46.8 },
  carO: { name: 'Oststraße', x: 91.6, z: 28, rot: 0, ex: 93.6, ez: 28 },
};

export function shortest(from, to) {
  const D = { [from]: 0 }, P = {}, Q = new Set([from]);
  while (Q.size) {
    let u = null; for (const q of Q) if (u === null || D[q] < D[u]) u = q;
    Q.delete(u); if (u === to) break;
    for (const { to: v, e } of ADJ[u]) { const nd = D[u] + e.len; if (nd < (D[v] ?? 1e9) - 1e-9) { D[v] = nd; P[v] = u; Q.add(v); } }
  }
  const path = [to]; while (path[0] !== from) path.unshift(P[path[0]]);
  return { path, len: D[to] };
}
// Kürzester Weg über Pflichtpunkte und frei gesetzte Wegpunkte (jeweils an der günstigsten Stelle eingefügt)
export function routeVia(anchors, vias) {
  const seq = anchors.slice();
  for (const v of vias) {
    let best = 1, bc = 1e9;
    for (let i = 1; i < seq.length; i++) { const c = shortest(seq[i - 1], v).len + shortest(v, seq[i]).len - shortest(seq[i - 1], seq[i]).len; if (c < bc) { bc = c; best = i; } }
    seq.splice(best, 0, v);
  }
  const out = [seq[0]];
  for (let i = 1; i < seq.length; i++) out.push(...shortest(seq[i - 1], seq[i]).path.slice(1));
  return out;
}
export const edgeOf = (a, b) => ADJ[a].find(o => o.to === b)?.e;

// ---------- Objekte auf der Straße ----------
export function buildProps() {
  const R = rng(77), P = [];
  const add = (type, x, z, hw, hd, h, rot = 0, extra = {}) => P.push({ type, x, z, hw, hd, h, rot, ...extra });
  add('fountain', 64, -19, 3.3, 3.3, 1.1);
  for (const x of [37.5, 45.5]) for (const z of [-28, -21, -7]) { const hue = R(); if (x > 40 || z !== -28) add('stall', x, z, 1.7, 1.1, 2.6, 0, { hue }); } // Vor dem Rathaus bleibt Platz für die Bühne
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add('table', 69.6 + j * 3.6, -14.2 + i * 4.6, .42, .42, 1, 0, { umb: (i + j) % 2 === 0 });
  for (const [x, z] of [[34.5, -14], [50, -28], [70, -28], [73.5, -30.5], [52, -4], [35, -2.5]]) add('tree', x, z, .4, .4, 7, R() * 6);
  for (let x = -88; x < 90; x += 16) if (Math.abs(x - 8) > 5) add('tree', x + 3, 45, .32, .32, 7, R() * 6, { s: .8 });
  for (let x = -86; x <= 88; x += 14) { if (x > 20 && x < 33) continue; add('lamp', x, 2.2, .14, .14, 4.4); add('lamp', x + 7 > 21 && x + 7 < 34 ? 20 : x + 7, 9.9, .14, .14, 4.4); }
  for (const [x, z] of [[-40, -53], [2, -53], [60, -53], [-91.2, -30], [-91.2, 25], [91.2, -35], [91.2, 12], [23, -15], [23, -40], [23, 25], [31.2, -31], [58, -5], [48, -33], [74, -20], [-34, -14], [-34, 28], [-5, 28], [0, -25], [64, 28]]) add('lamp', x, z, .14, .14, 4.4);
  for (let x = -84; x < 90; x += 22) add('lamp', x, 44.7, .14, .14, 4.4, 0);
  for (const [x, z, r] of [[-58, 6.2, 0], [-46, 6.2, 0], [-14, 6.2, 0], [1, 6.2, 0], [42, 7.4, 0], [57, -24.5, Math.PI / 2], [60, -12, 0]]) add('bench', x, z, r ? .3 : .85, r ? .85 : .3, .8, r);
  for (const [x, z] of [[-70, 6], [-52, 6.2], [-28, 6.3], [-9.6, 1.9], [7, 6.2], [19, 5.8], [50, 9], [74, 5], [82, 6.4], [36, 2]]) add('planter', x, z, .62, .62, 1, 0, { hue: R() });
  for (const [x, z] of [[-60, 1.5], [-26, 10.5], [17, 1.5], [36, 10.6], [70, 1.6], [24, -30], [31, 14], [-91.5, 15]]) add('bin', x, z, .25, .25, .95);
  for (const [x, z] of [[-65.4, -40], [-62.7, -18], [-37.4, -44], [-33.6, 34], [10, -27.4], [-14, -24.6], [-7.4, 36], [64.4, 22], [84, -52.6], [-20, -52.6]]) add('dumpster', x, z, .55, .8, 1.25);
  const cols = [0x8c1c22, 0xd8d8d4, 0x2a3b52, 0x6e7376, 0x1d1f22, 0x3e5a4a, 0xb9a98a];
  for (let x = -90; x < 92; x += 7.2) { if ([-58, 8].some(c => Math.abs(x - c) < 8)) continue; if (R() < .72) add('car', x, 55, 2.15, .9, 1.45, R() < .5 ? Math.PI / 2 : -Math.PI / 2, { color: R.pick(cols) }); if (R() < .45 && Math.abs(x + 95) > 6) add('car', x, 49.2, 2.15, .9, 1.45, Math.PI / 2, { color: R.pick(cols) }); }
  for (const [x, z] of [[-98.6, -40], [-98.6, -20], [-98.6, 30], [98.6, -44], [98.6, 12]]) add('car', x, z, .9, 2.15, 1.45, 0, { color: R.pick(cols) });
  for (const [x, z] of [[-90, 4], [-90, 8], [90, 3.4], [90, 8.6], [-37.6, 43.4], [22.6, 43.6], [31.4, 43.6], [25.3, 43.6], [28.7, 43.6]]) add('bollard', x, z, .12, .12, .9);
  return P;
}

// ---------- Navigation ----------
export class Nav {
  constructor(props, out = []) { // out: Blöcke, die in diesem Auftrag nicht stehen
    this.props = props; this.out = out; const B = BOUNDS;
    this.w = B.x1 - B.x0; this.h = B.z1 - B.z0;
    this.g = new Uint8Array(this.w * this.h);
    this.rects = [...BLOCKS.filter(b => !out.includes(b.id)).map(b => ({ x0: b.r[0], z0: b.r[1], x1: b.r[2], z1: b.r[3], h: 12, block: true })),
    ...props.map(p => ({ x0: p.x - p.hw, z0: p.z - p.hd, x1: p.x + p.hw, z1: p.z + p.hd, h: p.h, cam: p.cam, kante: p.kante, weich: p.type === 'menge', tall: p.tall ?? (p.h > 1.3 && p.hw > .3 && p.type !== 'tree') }))];
    this.buckets = new Map();
    for (const r of this.rects) for (let i = Math.floor((r.x0 - 1) / 8); i <= Math.floor((r.x1 + 1) / 8); i++) for (let j = Math.floor((r.z0 - 1) / 8); j <= Math.floor((r.z1 + 1) / 8); j++) { const k = i * 1000 + j; if (!this.buckets.has(k)) this.buckets.set(k, []); this.buckets.get(k).push(r); }
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const x = B.x0 + i + .5, z = B.z0 + j + .5;
      let bad = i < 1 || j < 1 || i >= this.w - 1 || j >= this.h - 1;
      if (!bad) for (const r of this.near(x, z)) if (x > r.x0 - .42 && x < r.x1 + .42 && z > r.z0 - .42 && z < r.z1 + .42) { bad = true; break; }
      if (!out.frei && z > 48 && z < 56) bad = true; // Fahrbahn meiden
      this.g[j * this.w + i] = bad ? 1 : 0;
    }
    this.open = new Float32Array(this.w * this.h); this.from = new Int32Array(this.w * this.h); this.stamp = new Int32Array(this.w * this.h); this.run = 0;
  }
  // Hindernis auf Zeit, etwa ein Lieferwagen. wipe() räumt alle wieder ab
  put(r) {
    this.base ??= this.g.slice(); this.lab = null; r.dyn = 1; this.rects.push(r); for (let i = Math.floor((r.x0 - 1) / 8); i <= Math.floor((r.x1 + 1) / 8); i++) for (let j = Math.floor((r.z0 - 1) / 8); j <= Math.floor((r.z1 + 1) / 8); j++) { const k = i * 1000 + j; if (!this.buckets.has(k)) this.buckets.set(k, []); this.buckets.get(k).push(r); }
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const x = BOUNDS.x0 + i + .5, z = BOUNDS.z0 + j + .5; if (x > r.x0 - .42 && x < r.x1 + .42 && z > r.z0 - .42 && z < r.z1 + .42) this.g[j * this.w + i] = 1; }
  }
  // Läuft die Menge davon, wird ihr Platz frei
  oeffne() { const W = this.rects.filter(r => r.weich); if (!W.length) return; this.base ??= this.g.slice(); this.lab = null; (this.fort ??= []).push(...W); this.rects = this.rects.filter(r => !r.weich); for (const [k, L] of this.buckets) if (L.some(r => r.weich)) this.buckets.set(k, L.filter(r => !r.weich)); for (const r of W) for (let j = Math.floor(r.z0 - BOUNDS.z0) - 1; j <= r.z1 - BOUNDS.z0 + 1; j++) for (let i = Math.floor(r.x0 - BOUNDS.x0) - 1; i <= r.x1 - BOUNDS.x0 + 1; i++) { const x = BOUNDS.x0 + i + .5, z = BOUNDS.z0 + j + .5; if (i > 0 && j > 0 && i < this.w - 1 && j < this.h - 1 && x > r.x0 - .42 && x < r.x1 + .42 && z > r.z0 - .42 && z < r.z1 + .42) this.g[j * this.w + i] = this.near(x, z).some(q => x > q.x0 - .42 && x < q.x1 + .42 && z > q.z0 - .42 && z < q.z1 + .42) ? 1 : 0; } }
  wipe() { if (!this.base) return; this.lab = null; for (const r of this.fort || []) { this.rects.push(r); for (let i = Math.floor((r.x0 - 1) / 8); i <= Math.floor((r.x1 + 1) / 8); i++) for (let j = Math.floor((r.z0 - 1) / 8); j <= Math.floor((r.z1 + 1) / 8); j++) { const k = i * 1000 + j; if (!this.buckets.has(k)) this.buckets.set(k, []); this.buckets.get(k).push(r); } } this.fort = null; this.g.set(this.base); this.rects = this.rects.filter(r => !r.dyn); for (const [k, L] of this.buckets) if (L.some(r => r.dyn)) this.buckets.set(k, L.filter(r => !r.dyn)); }
  // Zusammenhängende Flächen nummerieren. Liegt das Ziel auf einer anderen, lohnt keine Wegsuche
  flaeche() {
    if (this.lab) return this.lab; const L = this.lab = new Uint16Array(this.w * this.h), W = this.w, Q = this.qu ??= new Int32Array(W * this.h); let n = 0;
    for (let c = 0; c < L.length; c++) { if (this.g[c] || L[c]) continue; let a = 0, b = 0; Q[b++] = c; L[c] = ++n; while (a < b) { const q = Q[a++]; for (const d of [1, -1, W, -W]) { const e = q + d; if (e >= 0 && e < L.length && !this.g[e] && !L[e]) { L[e] = n; Q[b++] = e; } } } } return L;
  }
  near(x, z) { return this.buckets.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []; }
  cell(x, z) { return clamp(Math.floor(z - BOUNDS.z0), 0, this.h - 1) * this.w + clamp(Math.floor(x - BOUNDS.x0), 0, this.w - 1); }
  free(x, z) { return this.g[this.cell(x, z)] === 0; }
  freeCell(x, z) {
    if (this.free(x, z)) return this.cell(x, z);
    // Zuerst eine Zelle auf derselben Seite, auch niedrige Absperrungen trennen
    for (const klar of this.out.frei ? [2, 1, 0] : [2, 0]) for (let r = 1; r < (klar > 1 ? 4 : 9); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && x + i > BOUNDS.x0 && x + i < BOUNDS.x1 && z + j > BOUNDS.z0 && z + j < BOUNDS.z1 && this.free(x + i, z + j) && (!klar || (klar > 1 ? !this.near(x, z).some(q => segRect(x, z, x + i, z + j, q)) && !this.near(x + i, z + j).some(q => segRect(x, z, x + i, z + j, q)) : this.sight(x, z, x + i, z + j)))) return this.cell(x + i, z + j);
    return this.cell(x, z);
  }
  walkLine(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.out.length ? .12 : .5)); // Dünne Zäune brauchen feinere Schritte
    for (let i = 1; i <= n; i++) if (!this.free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  }
  // Sichtlinie: nur Häuser und hohe Objekte blockieren
  sight(ax, az, bx, bz) {
    for (const r of this.rects) { if (!r.block && !r.tall) continue; if (segRect(ax, az, bx, bz, r)) return false; }
    return true;
  }
  // Schusslinie: auch halbhohe Deckung ab 0.8 m, wenn das Ziel geduckt ist
  shotBlocked(ax, az, bx, bz, low) {
    for (const r of this.rects) { if (!(r.block || r.tall || (low && r.h >= .8))) continue; if (segRect(ax, az, bx, bz, r)) return true; }
    return false;
  }
  path(ax, az, bx, bz, hard) {
    const s = this.freeCell(ax, az), t = this.freeCell(bx, bz), W = this.w, tx = t % W, tz = (t / W) | 0;
    if (s === t) return [{ x: bx, z: bz }];
    const L = this.flaeche(), lt = L[t]; if (!lt || (L[s] ? L[s] !== lt : ![1, -1, W, -W].some(d => L[s + d] === lt))) return null;
    this.run++; const { open: G, from: F, stamp: S, run } = this;
    const heap = [], push = (f, c) => { let i = heap.length; heap.push([f, c]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    const H = c => { const dx = Math.abs(c % W - tx), dz = Math.abs(((c / W) | 0) - tz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    G[s] = 0; S[s] = run; F[s] = -1; push(H(s), s); let it = 0, ok = false;
    while (heap.length && it++ < 24000) {
      const [, c] = pop(); if (c === t) { ok = true; break; }
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue; const n = c + j * W + i; if (this.g[n]) continue;
        if (i && j && (this.g[c + i] || this.g[c + j * W])) continue;
        const g = G[c] + (i && j ? 1.414 : 1); if (S[n] === run && G[n] <= g) continue;
        S[n] = run; G[n] = g; F[n] = c; push(g + H(n), n);
      }
    }
    if (!ok) return null;
    const pts = []; for (let c = t; c !== -1; c = F[c]) pts.unshift({ x: BOUNDS.x0 + c % W + .5, z: BOUNDS.z0 + ((c / W) | 0) + .5 });
    // Steht jemand dicht an einem Hindernis, beginnt der Weg auf der freien Nachbarzelle. Die muss er erst wirklich erreichen (hard)
    const out = !hard || this.free(ax, az) ? [] : [{ ...pts[0], hard: 1 }], n = pts.length; let i = 0;
    while (i < n - 1) { let j = Math.min(n - 1, i + 24); while (j > i + 1 && !this.walkLine(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--; out.push(pts[j]); i = j; }
    if (this.free(bx, bz)) out[out.length - 1] = { x: bx, z: bz };
    return out;
  }
  collide(a, r = .32) {
    for (const q of this.near(a.x, a.z)) {
      if (q.kante && a.y > .35) continue; // Von der Bühne darf man springen, hinauf geht es nur über die Treppe
      const cx = clamp(a.x, q.x0, q.x1), cz = clamp(a.z, q.z0, q.z1), dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); a.x = cx + dx / d * r; a.z = cz + dz / d * r; }
      else { const l = a.x - q.x0, R = q.x1 - a.x, t = a.z - q.z0, b = q.z1 - a.z, m = Math.min(l, R, t, b); if (m === l) a.x = q.x0 - r; else if (m === R) a.x = q.x1 + r; else if (m === t) a.z = q.z0 - r; else a.z = q.z1 + r; }
    }
    a.x = clamp(a.x, BOUNDS.x0 + .5, BOUNDS.x1 - .5); a.z = clamp(a.z, BOUNDS.z0 + .5, BOUNDS.z1 - .5);
  }
}
function segRect(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax - r.x0], [dx, r.x1 - ax], [-dz, az - r.z0], [dz, r.z1 - az]]) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
  }
  return true;
}
