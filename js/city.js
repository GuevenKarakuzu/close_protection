// Baut die Altstadt: Häuser, Dächer, Fenster, Läden, Straßenmöbel, Fahrzeuge.
import * as THREE from 'three';
import { mergeGeometries } from './vendor-utils.js';
import { BLOCKS, BACKDROP, BOUNDS, SAFES, rng } from './world.js';
import { tex, SHOPS, signAtlas, interiorAtlas } from './textures.js';
const V3 = THREE.Vector3, C = THREE.Color;
const inside = (x, z) => BLOCKS.some(b => x > b.r[0] && x < b.r[2] && z > b.r[1] && z < b.r[3]) || BACKDROP.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
const PASTEL = [0xe8d3a8, 0xd9a883, 0xe6e0d0, 0xc98f76, 0xb9c4b4, 0xe3c37c, 0xd8c3bd, 0xa9b7bf, 0xefe3c8, 0xcf9a62, 0xbf7a62, 0xdcd3b6];

class Geo { // sammelt Dreiecke mit Position, Normale, UV, Farbe
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, uv, col = [1, 1, 1]) { const k = this.p.length / 3, n = new V3().subVectors(b, a).cross(new V3().subVectors(d, a)).normalize(); [a, b, c, d].forEach((q, i) => { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.u.push(uv[i][0], uv[i][1]); this.c.push(...col); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  tri(a, b, c, uv, col) { const k = this.p.length / 3, n = new V3().subVectors(b, a).cross(new V3().subVectors(c, a)).normalize();[a, b, c].forEach((q, i) => { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.u.push(...uv[i]); this.c.push(...col); }); this.i.push(k, k + 1, k + 2); }
  // Wand entlang der Tangente t mit Außennormale n
  wall(cx, cz, t, n, w, y0, y1, col, s = .25, off = 0) { const P = (a, y) => new V3(cx + t.x * a + n.x * off, y, cz + t.z * a + n.z * off), h = w / 2; this.quad(P(-h, y0), P(h, y0), P(h, y1), P(-h, y1), [[cx * s + cz * s - h * s, y0 * s], [cx * s + cz * s + h * s, y0 * s], [cx * s + cz * s + h * s, y1 * s], [cx * s + cz * s - h * s, y1 * s]], col); }
  box(x0, y0, z0, x1, y1, z1, col, s = .4) { const v = (x, y, z) => new V3(x, y, z), w = (x1 - x0) * s, d = (z1 - z0) * s, h = (y1 - y0) * s, q = (a, b, c, e, m, n) => this.quad(a, b, c, e, [[0, 0], [m, 0], [m, n], [0, n]], col); q(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1), w, h); q(v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0), w, h); q(v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), d, h); q(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0), d, h); q(v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0), w, d); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const tint = (g, hex) => { const c = new C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bx = (w, h, d, x, y, z, hex) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const cy = (r0, r1, h, x, y, z, hex, s = 10) => tint(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y, z), hex);
const merge = a => mergeGeometries(a.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; }));

export { merge, tint, bx, cy, Geo };
