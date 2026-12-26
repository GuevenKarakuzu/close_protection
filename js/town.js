// Altstadt der Laufphase: Häuser mit echten Laibungen, Dächer, Läden, Bäume, Markt. Baut auf dem Grundriss aus world.js auf.
import * as THREE from 'three';
import { BLOCKS, BACKDROP, BOUNDS, rng } from './world.js';
import { loadParts, propMat, tex, plain } from './assets.js';
import { surface, groundMat, glassMat, leafMat, std } from './materials.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const V = THREE.Vector3, C = THREE.Color, M4 = THREE.Matrix4;

// Sammelt Vierecke je Material; Texturkoordinaten in Metern
class Mesh {
  constructor(s) { this.s = s; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, uv, col) { const o = this.p.length / 3, s = this.s; for (const v of [a, b, c, d]) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col.r, col.g, col.b); } for (const t of uv) this.u.push(t[0] * s, t[1] * s); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// Ebene einer Fassade: u läuft nach rechts (vom Betrachter), v nach oben, d nach außen
class Face {
  constructor(x, z, nx, nz, w) { this.o = [x, z]; this.n = [nx, nz]; this.r = [nz, -nx]; this.w = w; this.yaw = Math.atan2(nx, nz); }
  at(u, v, d = 0) { return [this.o[0] + this.r[0] * u + this.n[0] * d, v, this.o[1] + this.r[1] * u + this.n[1] * d]; }
  front(m, u0, v0, u1, v1, d, c) { m.quad(this.at(u0, v0, d), this.at(u1, v0, d), this.at(u1, v1, d), this.at(u0, v1, d), [this.n[0], 0, this.n[1]], [[this.g + u0, v0], [this.g + u1, v0], [this.g + u1, v1], [this.g + u0, v1]], c); }
  get g() { return this.o[0] * this.r[0] + this.o[1] * this.r[1]; }
  box(m, u0, v0, u1, v1, d0, d1, c) { // Quader vor der Wand, ohne Rückseite
    const f = (...a) => this.at(...a), n = this.n, r = this.r; this.front(m, u0, v0, u1, v1, d1, c);
    m.quad(f(u0, v1, d1), f(u1, v1, d1), f(u1, v1, d0), f(u0, v1, d0), [0, 1, 0], [[u0, d1], [u1, d1], [u1, d0], [u0, d0]], c); m.quad(f(u0, v0, d0), f(u1, v0, d0), f(u1, v0, d1), f(u0, v0, d1), [0, -1, 0], [[u0, d0], [u1, d0], [u1, d1], [u0, d1]], c);
    m.quad(f(u0, v0, d0), f(u0, v0, d1), f(u0, v1, d1), f(u0, v1, d0), [-r[0], 0, -r[1]], [[d0, v0], [d1, v0], [d1, v1], [d0, v1]], c); m.quad(f(u1, v0, d1), f(u1, v0, d0), f(u1, v1, d0), f(u1, v1, d1), [r[0], 0, r[1]], [[d1, v0], [d0, v0], [d0, v1], [d1, v1]], c);
  }
  // Wandstreifen mit Öffnungen und Laibungen
  wall(m, v0, v1, holes, dep, c) {
    let u = 0; const f = (...a) => this.at(...a), n = this.n, r = this.r, rc = c.clone().multiplyScalar(.93); for (const h of holes) {
      if (h.u0 > u) this.front(m, u, v0, h.u0, v1, 0, c); if (h.v0 > v0) this.front(m, h.u0, v0, h.u1, h.v0, 0, c); if (h.v1 < v1) this.front(m, h.u0, h.v1, h.u1, v1, 0, c); u = h.u1; const { u0, u1, v0: a, v1: b } = h;
      m.quad(f(u0, a, 0), f(u0, a, -dep), f(u0, b, -dep), f(u0, b, 0), [r[0], 0, r[1]], [[0, a], [dep, a], [dep, b], [0, b]], rc); m.quad(f(u1, a, -dep), f(u1, a, 0), f(u1, b, 0), f(u1, b, -dep), [-r[0], 0, -r[1]], [[dep, a], [0, a], [0, b], [dep, b]], rc);
      m.quad(f(u0, b, -dep), f(u1, b, -dep), f(u1, b, 0), f(u0, b, 0), [0, -1, 0], [[u0, dep], [u1, dep], [u1, 0], [u0, 0]], rc); m.quad(f(u0, a, 0), f(u1, a, 0), f(u1, a, -dep), f(u0, a, -dep), [0, 1, 0], [[u0, 0], [u1, 0], [u1, dep], [u0, dep]], rc);
    } if (u < this.w) this.front(m, u, v0, this.w, v1, 0, c);
  }
}
// Blattkarten um ihre Mitte vergrößern: dichtere Kronen ohne mehr Dreiecke
function fuller(g, k = 1.5) { const p = g.attributes.position; for (let i = 0; i + 3 < p.count; i += 4) { for (const [f, h] of [['getX', 'setX'], ['getY', 'setY'], ['getZ', 'setZ']]) { let c = 0; for (let j = 0; j < 4; j++) c += p[f](i + j) / 4; for (let j = 0; j < 4; j++) p[h](i + j, c + (p[f](i + j) - c) * k); } } }
const col = (h, k = 1) => new C(h).multiplyScalar(k), WHITE = col(0xffffff);
const TINTS = [0xf2dcae, 0xe9b98c, 0xf5ead2, 0xd99a78, 0xe7cfa0, 0xc9d2c0, 0xf0c9a4, 0xe8dccb, 0xc98a6a, 0xb9c6cc, 0xefe0b8, 0xd8a590], WOOD = [0x2f4a3f, 0x6b2f2a, 0x34495a, 0x5a4632, 0x7a7466, 0x274049], AWN = [0x8e1f2f, 0x2f5a4a, 0x2b4560, 0xa8642a];
// Mitte aller Schaufenster samt Außennormale, dort bleibt die Schutzperson gern stehen
export const WINDOWS = [], DOORS = []; // DOORS: Ladentüren mit Namen
const SHOPS = ['Bäckerei Sommer', 'Buchhandlung Linde', 'Uhren Falk', 'Feinkost Rosso', 'Café Kranz', 'Atelier Nord', 'Hutmacher Eck', 'Weinkeller Adler', 'Blumen Iris', 'Antiquariat', 'Schneiderei Voss', 'Teehaus Mandel', 'Goldschmied Rau', 'Papeterie Blau', 'Konditorei Amsel', 'Optik Hell'];
const FL = 3.15, G0 = 3.7, WW = 1.08, WH = 1.72, DEP = .26;

function signAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  SHOPS.forEach((s, i) => { const y = i * 64; g.fillStyle = ['#1f3a33', '#3a1d1b', '#1d2b3a', '#2c241b'][i % 4]; g.fillRect(0, y, 1024, 64); g.fillStyle = '#e9cf9a'; g.font = `600 ${i % 3 === 1 ? 'italic ' : ''}40px Georgia, "Times New Roman", serif`; g.fillText(s, 512, y + 34, 960); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function awningTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#f1e7d2'; g.fillRect(i * 32, 0, 32, 64); if (!(i % 2)) { g.fillStyle = '#ffffff'; } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }

export async function buildTown(props) {
  const root = new THREE.Group(), lit = [], tiny = [], R = rng(20), mats = {
    plaster: surface('painted_plaster_wall', { gain: 1.32, normal: .8 }), plaster2: surface('grey_plaster_03', { gain: 1.5, normal: .7 }), stone: surface('large_sandstone_blocks_01', { gain: 1.55, grime: .75, normal: .7 }), trim: surface('plastered_wall_04', { gain: 1.35, grime: .7 }), roof: surface('clay_roof_tiles_03', { grime: .8, normal: 1.3 }), roof2: surface('clay_roof_tiles', { grime: .8, normal: 1.3 }), brick: surface('white_sandstone_bricks', {}), wood: surface('brown_planks_03', { grime: .3, gain: 1.4 }),
    paint: std({ roughness: .52 }), metal: std({ roughness: .42, metalness: .75 }), sign: new THREE.MeshStandardMaterial({ map: signAtlas(), roughness: .5 }), awn: std({ roughness: .9, side: THREE.DoubleSide, map: awningTex() }), glass: glassMat(),
  };
  // Fensterrahmen, Klappladen: je einmal modelliert, dann instanziert
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), f = .065;
  const frame = mergeGeometries([bx(WW, f, .07, 0, f / 2, 0), bx(WW, f, .07, 0, WH - f / 2, 0), bx(f, WH, .07, -WW / 2 + f / 2, WH / 2, 0), bx(f, WH, .07, WW / 2 - f / 2, WH / 2, 0), bx(.075, WH, .085, 0, WH / 2, .005), bx(WW, .055, .06, 0, WH * .68, 0), bx(WW, .025, .04, 0, WH * .34, 0)]);
  const sh = []; for (const s of [-1, 1]) { const x = s * (WW / 2 + .31); sh.push(bx(.06, WH, .045, x - .24, WH / 2, 0), bx(.06, WH, .045, x + .24, WH / 2, 0)); for (const y of [.04, WH / 2, WH - .04]) sh.push(bx(.48, .08, .045, x, y, 0)); for (let i = 0; i < 17; i++) sh.push(new THREE.PlaneGeometry(.44, .085).rotateX(-.55).translate(x, .13 + i * (WH - .24) / 16.5, .008)); } const shutter = mergeGeometries(sh);
  const pane = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), lampsLit = [];
  const ivy = [];

  const chunk = () => { const K = { plaster: new Mesh(.42), plaster2: new Mesh(.42), stone: new Mesh(.34), trim: new Mesh(.6), roof: new Mesh(.42), roof2: new Mesh(.34), brick: new Mesh(.5), wood: new Mesh(.55), paint: new Mesh(1), metal: new Mesh(1), sign: new Mesh(1), awn: new Mesh(1) }; K.fr = []; K.sh = []; K.pn = []; return K; };
  const inst = (K, F, u, v, d, list, extra) => { const [x, y, z] = F.at(u, v, d); list.push({ m: new M4().makeRotationY(F.yaw).setPosition(x, y, z), ...extra }); };

  function house(K, F, o) {
    const { floors, rich, tint, wood, base, shop } = o, W = F.w, wm = o.mat, H = G0 + floors * FL, nW = Math.max(1, Math.round((W - .7) / 2.25)), st = (W - .5) / nW, tc = col(0xe9dfc9), us = [...Array(nW)].map((_, i) => .25 + st * (i + .5));
    // Obergeschosse
    for (let k = 0; k < floors; k++) {
      const y = G0 + k * FL, v = y + .72; F.wall(wm, y, y + FL, us.map(u => ({ u0: u - WW / 2, u1: u + WW / 2, v0: v, v1: v + WH })), DEP, tint);
      for (const u of us) {
        inst(K, F, u, v, -DEP + .05, K.fr, { c: o.frame }); const lit = R() < .2; inst(K, F, u, v, -DEP + .03, K.pn, { p: [WW, WH, R(), lit ? 1 : 0] });
        const T = K.trim, a = u - WW / 2, b = u + WW / 2; F.box(T, a - .1, v - .13, b + .1, v, -.02, .13, tc); // Fensterbank
        if (rich) { F.box(T, a - .15, v, a, v + WH, -.02, .045, tc); F.box(T, b, v, b + .15, v + WH, -.02, .045, tc); F.box(T, a - .15, v + WH, b + .15, v + WH + .17, -.02, .06, tc); if (k === 0) F.box(T, a - .22, v + WH + .17, b + .22, v + WH + .27, -.02, .17, tc); }
        if (o.shut && st > 2.1) { inst(K, F, u, v, .045, K.sh, { c: wood }); }
        if (R() < .22 && k < 2) { F.box(K.wood, a + .02, v + .01, b - .02, v + .19, .0, .26, col(0xa9805c)); for (let i = 0; i < 11; i++) ivy.push({ p: F.at(a + .1 + R() * (WW - .2), v + .27 + R() * .12, .13 + R() * .1), s: .2 + R() * .14, fl: R() < .55 }); }
      }
    }
    // Erdgeschoss
    const bm = base ? K.stone : wm, bc = base ? WHITE : tint, holes = [], dU = us[o.door % nW];
    us.forEach((u, i) => { if (u === dU) holes.push({ u0: u - .68, u1: u + .68, v0: 0, v1: 2.65, t: 'door' }); else if (shop) { const w = Math.min(st - .5, 2); holes.push({ u0: u - w / 2, u1: u + w / 2, v0: .5, v1: 2.85, t: 'shop' }); } else holes.push({ u0: u - WW / 2, u1: u + WW / 2, v0: 1, v1: 1 + WH, t: 'win' }); });
    F.wall(bm, 0, G0, holes, DEP + .05, bc); F.box(K.trim, 0, 0, dU - .72, .38, -.02, .05, col(0x9a9184)); F.box(K.trim, dU + .72, 0, W, .38, -.02, .05, col(0x9a9184));
    F.box(K.trim, 0, G0 - .2, W, G0 - .06, -.02, .1, tc); F.box(K.trim, 0, G0 - .06, W, G0 + .06, -.02, .2, tc);
    for (const h of holes) {
      const a = h.u0, b = h.u1, u = (a + b) / 2, w = b - a, D = -DEP; if (h.t === 'win') { inst(K, F, u, h.v0, D + .02, K.fr, { c: o.frame }); inst(K, F, u, h.v0, D, K.pn, { p: [WW, WH, R(), R() < .3 ? 1 : 0] }); F.box(K.trim, a - .1, h.v0 - .13, b + .1, h.v0, -.02, .13, tc); if (o.shut) inst(K, F, u, h.v0, .045, K.sh, { c: wood }); }
      if (h.t === 'shop') { const wc = F.at(u, 0, 0); WINDOWS.push({ x: wc[0], z: wc[2], nx: F.n[0], nz: F.n[1] }); const t = .085, q = h.v1 - h.v0; for (const [x0, y0, x1, y1] of [[0, 0, w, t], [0, q - t, w, q], [0, 0, t, q], [w - t, 0, w, q], [w / 2 - .03, 0, w / 2 + .03, q], [0, q * .76, w, q * .76 + .05]]) F.box(K.paint, a + x0, h.v0 + y0, a + x1, h.v0 + y1, D - .02, D + .08, wood); inst(K, F, u, h.v0, D, K.pn, { p: [w, q, R(), 2] }); F.box(K.trim, a - .06, h.v0 - .1, b + .06, h.v0, -.02, .1, tc); }
      if (h.t === 'door') { F.box(K.stone, a - .2, 0, a, 2.65, -.02, .08, WHITE); F.box(K.stone, b, 0, b + .2, 2.65, -.02, .08, WHITE); F.box(K.stone, a - .2, 2.65, b + .2, 2.92, -.02, .11, WHITE); F.box(K.stone, a - .1, 0, b + .1, .13, -.3, .3, WHITE); const dc = wood; for (const s of [0, 1]) { const x = a + s * w / 2; F.box(K.paint, x + .01, .13, x + w / 2 - .01, 2.2, D - .05, D, dc); for (const [p0, p1] of [[.3, .85], [.98, 2.05]]) F.box(K.paint, x + .13, p0, x + w / 2 - .13, p1, D, D + .03, dc.clone().multiplyScalar(1.25)); } F.box(K.paint, a, 2.2, b, 2.29, D - .05, D + .04, dc); inst(K, F, u, 2.29, D, K.pn, { p: [w, .36, R(), 1] }); F.box(K.metal, u + .06, 1.06, u + .085, 1.17, D, D + .05, col(0xa8874a)); }
    }
    if (shop) { // Schild, Markise
      const n = Math.floor(R() * SHOPS.length), v = 1 - (n + 1) / 16, dp = F.at(dU, 0, 0), s0 = us.find(u => u !== dU), i0 = us.indexOf(s0), last = us.filter(u => u !== dU).at(-1), a = Math.max(.3, s0 - st / 2 + .15), b = Math.min(W - .3, last + st / 2 - .15); DOORS.push({ x: dp[0], z: dp[2], nx: F.n[0], nz: F.n[1], name: SHOPS[n] }); F.box(K.paint, a, 2.98, b, 3.42, -.02, .07, wood);
      const sw = Math.min(3.6, b - a - .1), m = (a + b) / 2, q = K.sign, A = m - sw / 2, B = m + sw / 2; q.quad(F.at(A, 3.02, .078), F.at(B, 3.02, .078), F.at(B, 3.38, .078), F.at(A, 3.38, .078), [F.n[0], 0, F.n[1]], [[.5 - sw / 8, v], [.5 + sw / 8, v], [.5 + sw / 8, v + 1 / 16], [.5 - sw / 8, v + 1 / 16]], WHITE);
      if (o.awn) { const c = col(o.awn), nn = new V(F.n[0] * .45, .9, F.n[1] * .45).normalize().toArray(), out = 1.25, y0 = 2.98, y1 = 2.5; const seg = Math.round((b - a) / .3); for (let i = 0; i < seg; i++) { const x0 = a + (b - a) * i / seg, x1 = a + (b - a) * (i + 1) / seg, cc = i % 2 ? col(0xf4ecdc) : c, uv = [[.3, 0], [.4, 0], [.4, 1], [.3, 1]]; K.awn.quad(F.at(x0, y1, out), F.at(x1, y1, out), F.at(x1, y0, .08), F.at(x0, y0, .08), nn, uv, cc); K.awn.quad(F.at(x0, y1 - .2, out + .01), F.at(x1, y1 - .2, out + .01), F.at(x1, y1, out), F.at(x0, y1, out), [F.n[0], 0, F.n[1]], uv, cc); } for (const x of [a + .05, b - .05]) F.box(K.metal, x - .015, y1 - .02, x + .015, y1 + .01, .05, out, col(0x444444)); }
    }
    // Traufe, Rinne, Fallrohr
    F.box(K.trim, 0, H - .34, W, H - .18, -.02, .12, tc); F.box(K.trim, 0, H - .18, W, H, -.02, .26, tc); if (!o.gable) { F.box(K.metal, 0, H + .02, W, H + .13, .42, .56, col(0x7d8a80)); F.box(K.metal, .1, .2, .2, H - .1, .02, .12, col(0x7d8a80)); }
    if (rich) for (let y = 0; y < H - .5; y += .62) for (const s of [0, 1]) { const w = (Math.round(y / .62) % 2) ? .3 : .44; F.box(K.stone, s ? W - w : 0, y + .02, s ? W : w, y + .6, -.02, .035, WHITE); }
    // Efeu
    if (o.ivy) for (let i = 0; i < 420; i++) { const v = Math.pow(R(), .8) * (H - 1), sp = .5 + v * .16, u = (o.ivy > 1 ? W - .5 : .5) + (R() - .5) * 2 * sp; if (u < .05 || u > W - .05) continue; if (holes.some(h => u > h.u0 - .1 && u < h.u1 + .1 && v < h.v1 + .1) || us.some(q => Math.abs(q - u) < WW / 2 + .05 && v > G0 && (v - G0) % FL > .6 && (v - G0) % FL < 2.5)) continue; ivy.push({ p: F.at(u, v, .05 + R() * .16), s: .26 + R() * .2 }); }
    return H;
  }
  // Satteldach über Rechteck, First entlang der Straße
  function roof(K, F, W, dep, H, o) {
    const m = K[o.roof], e = .5, rise = dep / 2 * o.pitch, c = col(o.rt), sl = Math.hypot(dep / 2 + e, rise + e * o.pitch), n = new V(F.n[0] * o.pitch, 1, F.n[1] * o.pitch).normalize().toArray(), nb = new V(-F.n[0] * o.pitch, 1, -F.n[1] * o.pitch).normalize().toArray(), y0 = H + .12 - e * o.pitch, yr = H + .12 + rise, g = F.g;
    m.quad(F.at(-.15, y0, e), F.at(W + .15, y0, e), F.at(W + .15, yr, -dep / 2), F.at(-.15, yr, -dep / 2), n, [[g, 0], [g + W + .3, 0], [g + W + .3, sl], [g, sl]], c); m.quad(F.at(W + .15, y0, -dep - e), F.at(-.15, y0, -dep - e), F.at(-.15, yr, -dep / 2), F.at(W + .15, yr, -dep / 2), nb, [[g, 0], [g + W + .3, 0], [g + W + .3, sl], [g, sl]], c);
    F.box(K.wood, -.15, y0 - .1, W + .15, y0 + .02, e - .06, e, col(0x8a7560)); F.box(m, -.15, yr - .07, W + .15, yr + .09, -dep / 2 - .13, -dep / 2 + .13, c);
    for (const [s, u] of [[-1, 0], [1, W]]) { const a = F.at(u, 0, 0), b = F.at(u, 0, -dep), nr = [F.r[0] * s, 0, F.r[1] * s], P = s > 0 ? [F.at(u, 0, 0), F.at(u, 0, -dep), F.at(u, H, -dep), F.at(u, H, 0)] : [F.at(u, 0, -dep), F.at(u, 0, 0), F.at(u, H, 0), F.at(u, H, -dep)]; if (!(o.open & (s < 0 ? 1 : 2))) o.mat.quad(...P, nr, [[0, 0], [dep, 0], [dep, H], [0, H]], o.tint); const G = s > 0 ? [F.at(u, H - .1, 0), F.at(u, H - .1, -dep), F.at(u, yr, -dep / 2), F.at(u, yr, -dep / 2)] : [F.at(u, H - .1, -dep), F.at(u, H - .1, 0), F.at(u, yr, -dep / 2), F.at(u, yr, -dep / 2)]; o.mat.quad(...G, nr, [[0, H], [dep, H], [dep / 2, yr], [dep / 2, yr]], o.tint); }
    if (R() < .75) { const u = W * R.range(.15, .8), d = -dep * R.range(.3, .45); const F2 = new Face(...(p => [p[0], p[2]])(F.at(u, 0, d)), F.n[0], F.n[1], .8), q = [0, H + rise * .4, .8, yr + .9]; F2.box(K.brick, ...q, -.6, 0, col(0xd9a48c)); const B = new Face(...(p => [p[0], p[2]])(F.at(u + .8, 0, d - .6)), -F.n[0], -F.n[1], .8); B.front(K.brick, 0, q[1], .8, q[3], 0, col(0xd9a48c)); F2.box(K.trim, -.06, q[3], .86, q[3] + .1, -.66, .06, col(0xb8ab98)); }
    if (dep > 7 && W > 6 && R() < .6) { // Gaube
      const u = W / 2 - .75, d0 = -1.0, y = H + .3; const p = F.at(u, 0, d0), D = new Face(p[0], p[2], F.n[0], F.n[1], 1.5); D.box(o.mat, 0, y, 1.5, y + 1.55, -2.4, 0, o.tint); inst(K, D, .75, y + .3, .02, K.pn, { p: [.8, 1.05, R(), R() < .4 ? 1 : 0] }); for (const [a, b, c2, d2] of [[.28, .22, .35, 1.4], [1.15, .22, 1.22, 1.4], [.28, .22, 1.22, .3], [.28, 1.33, 1.22, 1.4], [.72, .22, .78, 1.4]]) D.box(K.paint, a, y + b, c2, y + d2, .0, .06, o.frame); m.quad(D.at(-.2, y + 1.42, .25), D.at(.75, y + 2.15, .25), D.at(.75, y + 2.15, -3), D.at(-.2, y + 1.42, -3), new V(-F.r[0], 1.3, -F.r[1]).normalize().toArray(), [[0, 0], [0, 1.2], [3, 1.2], [3, 0]], c); m.quad(D.at(.75, y + 2.15, .25), D.at(1.7, y + 1.42, .25), D.at(1.7, y + 1.42, -3), D.at(.75, y + 2.15, -3), new V(F.r[0], 1.3, F.r[1]).normalize().toArray(), [[0, 1.2], [0, 0], [3, 0], [3, 1.2]], c); o.mat.quad(D.at(0, y + 1.5, .0), D.at(1.5, y + 1.5, .0), D.at(.75, y + 2.1, .0), D.at(.75, y + 2.1, .0), [F.n[0], 0, F.n[1]], [[0, 0], [1.5, 0], [.75, .6], [.75, .6]], o.tint);
    }
  }
  let last = -1;
  const style = (K, id, side) => { let t; do t = R.int(0, TINTS.length - 1); while (t === last); last = t; const rh = id === 'RH', p2 = R() < .35; return { floors: rh ? 3 : R.pick([2, 2, 3, 3, 2]), tint: rh ? WHITE : col(TINTS[t]), mat: rh ? K.stone : p2 ? K.plaster2 : K.plaster, rich: rh || R() < .55, wood: col(R.pick(WOOD)), frame: R() < .75 ? col(0xf2ecdf) : col(0x4b3a2c), base: rh || R() < .5, shop: !rh && side && R() < .62, shut: !rh && R() < .5, awn: R() < .6 ? R.pick(AWN) : 0, door: R.int(0, 9), roof: R() < .65 ? 'roof' : 'roof2', rt: R.pick([0xffffff, 0xe8d2c0, 0xffe4d0, 0xd9c4b8]), pitch: R.range(.75, 1.05), ivy: R() < .16 ? R.int(1, 2) : 0 }; };
  // Eine Straßenfront: Häuserzeile von a nach b, Außennormale n
  function row(K, id, x, z, nx, nz, len, dep, busy, ends = 0) { const F0 = new Face(x, z, nx, nz, len); let u = 0; const L = []; while (u < len - .01) { let w = R.range(6, 9.2); if (len - u - w < 5.5) w = len - u; if (w > 11) w /= 2; L.push([u, w]); u += w; } L.forEach(([u, w], i) => { const p = F0.at(u, 0), F = new Face(p[0], p[2], nx, nz, w), o = style(K, id, busy); o.open = 0; if (ends & 1 && i === 0) o.open |= 1; if (ends & 2 && i === L.length - 1) o.open |= 2; const H = house(K, F, o); roof(K, F, w, dep, H, o); for (const [bit, s] of [[1, 0], [2, 1]]) if (o.open & bit) { const c = F.at(s * w, 0, s ? 0 : -dep), E = new Face(c[0], c[2], F.r[0] * (s ? 1 : -1), F.r[1] * (s ? 1 : -1), dep); house(K, E, { ...o, gable: 1, ivy: 0, door: R.int(0, 9), awn: 0 }); } }); }
  const finish = K => { for (const k in mats) if (K[k]?.p?.length) { const m = new THREE.Mesh(K[k].geo(), mats[k]); m.castShadow = k !== 'sign'; m.receiveShadow = true; root.add(m); }
    const put = (list, g, m, cs) => { if (!list.length) return; const I = new THREE.InstancedMesh(g, m, list.length); list.forEach((o, i) => { I.setMatrixAt(i, o.m); if (o.c) I.setColorAt(i, o.c); }); I.castShadow = !!cs; I.receiveShadow = true; root.add(I); return I; };
    put(K.fr, frame, frameM); put(K.sh, shutter, frameM, 1); const g = pane.clone(), I = K.pn.length && put(K.pn, g, mats.glass); if (I) g.setAttribute('aPane', new THREE.InstancedBufferAttribute(new Float32Array(K.pn.flatMap(o => o.p)), 4)); };
  const frameM = new THREE.MeshStandardMaterial({ roughness: .55 });

  for (const b of BLOCKS) {
    const K = chunk(), [x0, z0, x1, z1] = b.r, W = x1 - x0, D = z1 - z0, dep = Math.min(9, D / 2, W > 14 ? 9 : 6), busy = { s: z1 === 0 || z1 === -34 || z1 === -24 || z1 === -28, n: z0 === 12, e: x1 === 22 || x1 === 32, w: x0 === 32 || x0 === 76 };
    row(K, b.id, x0, z1, 0, 1, W, dep, busy.s, 3); row(K, b.id, x1, z0, 0, -1, W, dep, busy.n, 3);
    if (D - dep * 2 > 4) { const dz = Math.min(9, W / 2); row(K, b.id, x1, z1 - dep, 1, 0, D - dep * 2, dz, busy.e); row(K, b.id, x0, z0 + dep, -1, 0, D - dep * 2, dz, busy.w); }
    finish(K);
  }
  for (const [x0, z0, x1, z1] of BACKDROP) { const K = chunk(); if (z1 === -57) row(K, 'x', x0, z1, 0, 1, x1 - x0, 9, false); else if (z0 === 60) row(K, 'x', x1, z0, 0, -1, x1 - x0, 9, false); else if (x1 === -100) row(K, 'x', x1, z1, 1, 0, z1 - z0, 9, false); else row(K, 'x', x0, z0, -1, 0, z1 - z0, 9, false); finish(K); }
  { // Rathausturm
    const K = chunk(), cx = 56, cz = -39.5, w = 5.2, H = 27, c = WHITE, FF = [[0, 1], [1, 0], [0, -1], [-1, 0]]; for (const [nx, nz] of FF) { const F = new Face(cx + nx * w / 2 - nz * w / 2, cz + nz * w / 2 + nx * w / 2, nx, nz, w); F.wall(K.stone, 0, H, [{ u0: w / 2 - .55, u1: w / 2 + .55, v0: H - 3.4, v1: H - 1 }], .4, c); for (const y of [16, 21.4, H - .3]) F.box(K.trim, -.2, y, w + .2, y + .3, -.02, .22, col(0xe9dfc9)); K.roof.quad(F.at(-.35, H, .35), F.at(w + .35, H, .35), F.at(w / 2, H + 7.5, -w / 2), F.at(w / 2, H + 7.5, -w / 2), new V(nx, .4, nz).normalize().toArray(), [[0, 0], [w, 0], [w / 2, 8], [w / 2, 8]], col(0x9fc4b4)); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.translate(128, 128); g.fillStyle = '#20303a'; g.beginPath(); g.arc(0, 0, 126, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#e8c878'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-4, -108, 8, i % 3 ? 14 : 26); g.restore(); } for (const [a, l, w2] of [[-2.6, 62, 11], [1.9, 94, 7]]) { g.save(); g.rotate(a); g.fillRect(-w2 / 2, -l, w2, l + 10); g.restore(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const cm = new THREE.MeshStandardMaterial({ map: t, roughness: .4, metalness: .2 }); for (const [nx, nz] of FF) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.45, 40), cm); m.position.set(cx + nx * (w / 2 + .06), 19, cz + nz * (w / 2 + .06)); m.rotation.y = Math.atan2(nx, nz); root.add(m); } finish(K);
  }

  // ---------- Boden ----------
  const B = BOUNDS, grounds = [], plane = (x0, z0, x1, z1, y, m, off = 0) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = -off; root.add(o); grounds.push(o); return o; };
  const lane = groundMat('cobblestone_floor_08', .42, { depth: .05, tint: 0xf4ece2 }), square = groundMat('cobblestone_square', .36, { depth: .045 }), fan = groundMat('patterned_cobblestone', .3, { depth: .03, gain: 1.9 }), slab = groundMat('precast_stone_paving', .42, { depth: .018, wet: .8, tint: 0xe8ded0 }), road = groundMat('asphalt_02', .3, { depth: .004, wet: .9 });
  for (const m of [slab]) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  plane(B.x0 - 14, B.z0, 32, 48, 0, lane); plane(32, -34, 76, 0, 0, fan); plane(32, 0, B.x1 + 14, 48, 0, lane); plane(32, B.z0, B.x1 + 14, -34, 0, lane); plane(76, -34, B.x1 + 14, 0, 0, lane); plane(-130, 56, 130, 60, 0, slab); plane(-130, 48, 130, 56, -.06, road);
  { const k = new Mesh(.5), F = new Face(-130, 48.18, 0, 1, 260), F2 = new Face(130, 55.82, 0, -1, 260), c = col(0xb9b2a4); F.box(k, 0, -.1, 260, .025, -.18, 0, c); F2.box(k, 0, -.1, 260, .025, -.18, 0, c); const m = new THREE.Mesh(k.geo(), mats.trim); m.receiveShadow = true; root.add(m); }
  for (const b of BLOCKS) { const [x0, z0, x1, z1] = b.r, w = 1.05, y = .012; plane(x0 - w, z1, x1 + w, z1 + w, y, slab, 1); plane(x0 - w, z0 - w, x1 + w, z0, y, slab, 1); plane(x1, z0, x1 + w, z1, y, slab, 1); plane(x0 - w, z0, x0, z1, y, slab, 1); }
  for (const [a, b, c, d] of [[31.7, -34, 32.3, .3], [32.3, -.3, 76, .3], [32.3, -34.3, 76, -33.7]]) plane(a, b, c, d, .014, slab, 2);
  { // Entwässerungsrinnen und Kanaldeckel
    const g = std({ roughness: .35, metalness: .6 }), k = new Mesh(1); for (const z of [3.1, 8.9]) k.quad([-100, .008, z + .16], [100, .008, z + .16], [100, .008, z - .16], [-100, .008, z - .16], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], col(0x3a3631)); const m = new THREE.Mesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; root.add(m); }

  // ---------- Gegenstände ----------
  const place = (parts, all, matOf, cast = true) => { const cells = {}; for (const q of all) (cells[Math.floor((q.x + 200) / 50) + '_' + Math.floor((q.z + 200) / 60)] ??= []).push(q); for (const list of Object.values(cells)) parts.forEach(p => { const I = new THREE.InstancedMesh(p.geo, matOf(p.name), list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.position.set(q.x, q.y || 0, q.z); o.rotation.set(0, q.yaw || 0, 0); o.scale.setScalar(q.s || 1); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = cast; I.receiveShadow = true; root.add(I); }); };
  const by = {}; for (const p of props) (by[p.type] ??= []).push(p); const yawIn = (p, z0) => p.z < z0 ? Math.PI / 2 : -Math.PI / 2;
  const P = Object.fromEntries(await Promise.all(['street_lamp_01', 'outdoor_table_chair_set_01', 'painted_wooden_bench', 'planter_box_01', 'potted_plant_02', 'horse_statue_01', 'metal_trash_can', 'water_manhole_cover', 'wine_barrel_01'].map(async k => [k, await loadParts(`assets/props/${k}.glb`)]))), pm = {};
  const PM = n => pm[n] ??= propMat(n), bulb = new THREE.MeshStandardMaterial({ color: 0x221100, emissive: 0xffb45e, emissiveIntensity: 14 }), lampGlass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .22, roughness: .1, metalness: .2, emissive: 0xffa850, emissiveIntensity: .5, depthWrite: false }); lit.push(bulb, lampGlass);
  place(P.street_lamp_01, by.lamp.map(p => ({ ...p, s: 1.12, yaw: 0 })), n => n.endsWith('bulb') ? bulb : n.endsWith('glass') ? lampGlass : PM('street_lamp_01'));
  place(P.painted_wooden_bench, by.bench.map(p => ({ ...p, yaw: p.rot + (p.z > 6 ? Math.PI : 0), s: 1.25 })), PM);
  place(P.metal_trash_can.filter(p => !/rust/.test(p.name)), by.bin.map(p => ({ ...p, yaw: p.x })), PM);
  place(P.water_manhole_cover, [-70, -44, -22, 3, 24, 46].map((x, i) => ({ x, z: 5.4 + (i % 2) * 1.4, y: .0, yaw: x })), PM);
  { const L = []; for (const p of by.planter) for (const s of [-1, 1]) L.push({ x: p.x + s * .36, z: p.z, yaw: Math.PI / 2, s: 1.15 }); place(P.planter_box_01, L, PM); for (const p of by.planter) for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * .5; ivy.push({ p: [p.x + Math.cos(a) * r, .5 + R() * .5 * (1 - r), p.z + Math.sin(a) * r * .9], s: .3 + R() * .2, fl: R() < .3 }); } }
  { const lm = leafMat(tex('assets/props/potted_plant_02_leaves_c.webp', true), { wind: .2 }); lm.map.flipY = false; const L = []; for (const b of BLOCKS) { const [x0, , x1, z1] = b.r; if (z1 === 0) for (let x = x0 + 2; x < x1; x += 9.7) L.push({ x: x + R() * 2, z: .5, yaw: R() * 6, s: 1.25 }); if (b.r[1] === 12) for (let x = x0 + 5; x < x1; x += 10.3) L.push({ x: x + R() * 2, z: 11.5, yaw: R() * 6, s: 1.25 }); } place(P.potted_plant_02, L, n => n.endsWith('leaves') ? lm : PM(n)); }
  place(P.wine_barrel_01, by.dumpster.flatMap(p => [{ x: p.x, z: p.z - .45, yaw: p.x }, { x: p.x + .1, z: p.z + .42, yaw: p.z }]), PM);
  { const L = by.table, parts = P.outdoor_table_chair_set_01; place(parts, L.map(p => ({ ...p, yaw: p.umb ? 0 : .5 })), PM); }
  { // Sonnenschirme
    const L = by.table.filter(p => p.umb), g = [], n = 8; const cone = new THREE.ConeGeometry(1.75, .6, n, 1, true).translate(0, 2.62, 0); g.push(cone); for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; g.push(new THREE.PlaneGeometry(1.33, .18).translate(0, 2.24, 1.615).rotateY(a)); } const u = mergeGeometries(g.map(plain)), m = new THREE.MeshStandardMaterial({ color: 0xf0e2c4, side: THREE.DoubleSide, roughness: .9, emissive: 0x5a4020, emissiveIntensity: .12 }), pole = plain(new THREE.CylinderGeometry(.025, .025, 2.9, 10).translate(0, 1.45, 0)), woodM = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: .6 }); place([{ geo: u, name: 'a' }, { geo: pole, name: 'b' }], L, n => n === 'a' ? m : woodM); }
  { // Marktstände
    const g = [], box = (w, h, d, x, y, z) => plain(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); for (const x of [-1.55, 1.55]) for (const z of [-.9, .9]) g.push(box(.075, 2.35, .075, x, 1.17, z)); g.push(box(3.3, .06, 1.5, 0, .84, 0), box(3.3, .7, .04, 0, .48, .73), box(3.3, .7, .04, 0, .48, -.73)); for (let i = 0; i < 6; i++) { const x = -1.33 + i * .53; for (const s of [-1, 1]) { g.push(box(.48, .16, .03, x, .96, s * .6)); g.push(box(.03, .16, 1.2, x + s * .235, .96, 0)); } } const wm = mats.wood.clone(); wm.vertexColors = false; wm.onBeforeCompile = () => { }; wm.customProgramCacheKey = () => 'stallwood'; place([{ geo: mergeGeometries(g), name: 'w' }], by.stall, () => wm);
    const fr = [], q = rng(8); for (const p of by.stall) for (let i = 0; i < 6; i++) { const c = col([0xb3241c, 0xe08a20, 0x6f9632, 0xe6c93e, 0x5e2140, 0xcf5420][(i + Math.floor(p.hue * 6)) % 6]); for (let j = 0; j < 40; j++) fr.push({ x: p.x - 1.33 + i * .53 + q.range(-.17, .17), y: .92 + q() * .16, z: p.z + q.range(-.54, .54), s: q.range(.052, .075), c: c.clone().multiplyScalar(q.range(.7, 1.15)) }); } const I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshPhysicalMaterial({ roughness: .38, clearcoat: .4 }), fr.length), o = new THREE.Object3D(); fr.forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.scale.setScalar(f.s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, f.c); }); I.receiveShadow = true; root.add(I); tiny.push(I);
    const K = chunk(); for (const p of by.stall) { const c = col(AWN[Math.floor(p.hue * 4)], 1.3); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const x0 = p.x - 1.86 + i * .31, x1 = x0 + .31, cc = i % 2 ? col(0xf4ecdc) : c, uv = [[.3, 0], [.4, 0], [.4, 1], [.3, 1]], n = new V(0, .8, s * .5).normalize().toArray(), e = p.z + s * 1.22; const a = s > 0 ? [[x0, 2.3, e], [x1, 2.3, e], [x1, 2.85, p.z], [x0, 2.85, p.z]] : [[x1, 2.3, e], [x0, 2.3, e], [x0, 2.85, p.z], [x1, 2.85, p.z]]; K.awn.quad(...a, n, uv, cc); const l = s > 0 ? [[x0, 2.12, e], [x1, 2.12, e], [x1, 2.3, e], [x0, 2.3, e]] : [[x1, 2.12, e], [x0, 2.12, e], [x0, 2.3, e], [x1, 2.3, e]]; K.awn.quad(...l, [0, 0, s], uv, cc); } } finish(K); }
  { // Brunnen mit Reiterstatue
    const p = by.fountain[0], st = surface('large_sandstone_blocks_01', { gain: 1.3, color: false, grime: .8 }); st.map = st.map.clone(); st.map.repeat.set(5, 1); const add = g => { const m = new THREE.Mesh(g, st); m.position.set(p.x, 0, p.z); m.castShadow = m.receiveShadow = true; root.add(m); };
    add(new THREE.LatheGeometry([[3.0, 0], [3.35, 0], [3.35, .14], [3.22, .2], [3.22, .6], [3.42, .68], [3.42, .82], [2.98, .82], [2.94, .3], [0, .3]].map(q => new THREE.Vector2(...q)), 56)); add(new THREE.LatheGeometry([[1.25, .3], [1.25, .9], [1.05, 1], [.95, 1.9], [1.12, 2.02], [1.12, 2.2], [0, 2.2]].map(q => new THREE.Vector2(...q)), 40));
    place(P.horse_statue_01, [{ x: p.x, y: 2.18, z: p.z, s: 10.5, yaw: .5 }], PM); const w = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.97, 56, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c3438, roughness: .06, metalness: .25, envMapIntensity: 1.3, normalMap: tex('assets/tex/plastered_wall_04_n.webp') })); w.position.set(p.x, .62, p.z); w.receiveShadow = true; root.add(w); }
  { // Bäume
    const [ash, oak] = await Promise.all(['ash', 'oak'].map(k => loadParts(`assets/trees/${k}.glb`))), bark = new THREE.MeshStandardMaterial({ map: tex('assets/trees/bark_c.webp', true), normalMap: tex('assets/trees/bark_n.webp'), roughness: .95 }), L = by.tree.map(p => ({ ...p, yaw: p.rot, s: p.s ? .95 : 1.12 })), lf = { a: leafMat(tex('assets/trees/ash_leaf.webp', true), { tint: 0xf0e6a8 }), o: leafMat(tex('assets/trees/oak_leaf.webp', true), { tint: 0xffe2a0 }) }; for (const t of [ash, oak]) for (const q of t) if (q.name === 'leaf') fuller(q.geo); place(ash, L.filter((_, i) => i % 2), n => n === 'leaf' ? lf.a : bark); place(oak, L.filter((_, i) => !(i % 2)), n => n === 'leaf' ? lf.o : bark);
    // Efeu, Blumenkästen
    const g = mergeGeometries([0, 1.05, 2.1].map(a => plain(new THREE.PlaneGeometry(1, 1).rotateY(a)))), fl = plain(new THREE.IcosahedronGeometry(.13, 1)), o = new THREE.Object3D(), I = new THREE.InstancedMesh(g, leafMat(tex('assets/trees/oak_leaf.webp', true), { wind: .3, tint: 0xb8d088 }), ivy.length), J = ivy.filter(i => i.fl), IF = new THREE.InstancedMesh(fl, new THREE.MeshStandardMaterial({ roughness: .7 }), J.length * 3); ivy.forEach((v, i) => { o.position.set(...v.p); o.rotation.set(R.range(-.7, .7), R() * 6, R() * 6); o.scale.setScalar(v.s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); J.forEach((v, i) => { const c = col(R.pick([0xc8202f, 0xe8416a, 0xf4e9dd, 0xe0a020])); for (let k = 0; k < 3; k++) { o.position.set(v.p[0] + R.range(-.1, .1), v.p[1] + R.range(.0, .12), v.p[2] + R.range(-.1, .1)); o.scale.setScalar(R.range(.22, .42)); o.updateMatrix(); IF.setMatrixAt(i * 3 + k, o.matrix); IF.setColorAt(i * 3 + k, c); } }); for (const m of [I, IF]) { m.castShadow = m.receiveShadow = true; root.add(m); } }
  { // Lichterketten über der Langen Gasse
    const pts = [], cab = []; for (let x = -84; x < 88; x += 9.5) { if (x > 21 && x < 33) continue; const dx = R.range(-2.5, 2.5), y0 = R.range(5.6, 6.2); let pr; for (let i = 0; i <= 26; i++) { const u = i / 26, q = new V(x + dx * u, y0 - Math.sin(u * Math.PI) * 1.05, .1 + u * 11.8); if (pr) cab.push(pr, q); pr = q; if (i % 2 && i < 26) pts.push(q); } } const I = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a2408, emissive: 0xffa03c, emissiveIntensity: 9 }), pts.length), m = new M4(); pts.forEach((p, i) => I.setMatrixAt(i, m.makeTranslation(p.x, p.y - .06, p.z))); lit.push(I.material); root.add(I, new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cab), new THREE.LineBasicMaterial({ color: 0x15130f }))); }
  for (const m of lit) m.userData.on = m.emissiveIntensity; root.userData = { lit, grounds, mats, by, tiny }; return root;
}
