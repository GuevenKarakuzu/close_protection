// Gegenstände der Lagen: Lieferwagen, herrenloser Rucksack, Blumenstrauß.
import * as THREE from 'three'; import { carGeo } from './cars.js'; import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, x, y, z, c) => col(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), ball = (r, x, y, z, sx, sy, sz, c) => col(new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z), c);
const mesh = (L, o = {}) => { const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o })); m.castShadow = m.receiveShadow = true; return m; };
// Kisten stehen hinter dem Wagen, damit man sieht, dass abgeladen wird
function van() {
  const g = new THREE.Group(), { body, rest } = carGeo('van'); for (const [k, m] of [[body, new THREE.MeshPhysicalMaterial({ color: 0x3f6a7a, roughness: .4, metalness: .1, clearcoat: .8, clearcoatRoughness: .2 })], [rest, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .3 })]]) { const o = new THREE.Mesh(k, m); o.castShadow = o.receiveShadow = true; g.add(o); }
  const L = []; for (const [x, y, z, r] of [[-.45, 0, -3.15, 0], [-.42, .34, -3.13, 1], [.12, 0, -3.2, 2]]) { L.push(box(.52, .32, .38, x, y + .22, z, [0xb08a58, 0xa57f4e, 0xb9945f][r]), box(.525, .012, .07, x, y + .382, z, 0xd9cda8)); } g.add(mesh(L)); return g;
}
function bag() {
  const c = 0x2b4a6b, d = 0x1d3047, L = [ball(.2, 0, .25, 0, .8, 1.2, .55, c), ball(.15, 0, .17, .085, .85, .75, .6, d), box(.2, .012, .02, 0, .235, .16, 0xc9a24a)]; for (const s of [-1, 1]) L.push(col(new THREE.TorusGeometry(.12, .014, 8, 20, Math.PI).rotateZ(-Math.PI / 2).scale(.6, 1.25, 1).rotateY(Math.PI / 2 + s * .15).translate(s * .08, .24, -.1), d)); L.push(col(new THREE.TorusGeometry(.035, .008, 8, 14, Math.PI).translate(0, .485, -.02), d)); const m = mesh(L), g = new THREE.Group(); m.rotation.x = -.09; g.add(m); return g;
}
// Strauß: Papier, Grün, rote Rosen. Der Griff liegt im Ursprung, die Blüten zeigen nach +y
function flowers() {
  const L = [col(new THREE.CylinderGeometry(.115, .022, .32, 18, 1, true).translate(0, .13, 0), 0xe9dfca), col(new THREE.CylinderGeometry(.112, .02, .318, 18, 1, true).translate(0, .131, 0), 0xcfc2a6), col(new THREE.CylinderGeometry(.014, .018, .16, 8).translate(0, -.08, 0), 0x3d5a34)], P = [[0, 0]]; for (let i = 0; i < 6; i++) P.push([Math.sin(i * 1.047) * .066, Math.cos(i * 1.047) * .066]);
  P.forEach(([x, z], i) => { const y = .31 - Math.hypot(x, z) * .3 + (i % 2) * .012; L.push(ball(.034, x, y, z, 1, .92, 1, 0xa3142a), ball(.021, x, y + .019, z, 1, .8, 1, 0xc92440), ball(.034, x * 1.3, y - .035, z * 1.3, 1.1, .4, 1.1, 0x36552f)); }); const m = mesh(L, { side: THREE.DoubleSide }), g = new THREE.Group(); g.add(m); return g;
}
// Eisenstange: 95 cm Bewehrungsstahl mit Rippen, Griffpunkt nahe dem Ende. Klemmbrett und Kiste für die Baustelle
function iron() { const L = [col(new THREE.CylinderGeometry(.0125, .0125, .95, 10).translate(0, .3, 0), 0x6b5648)]; for (let i = 0; i < 38; i++) L.push(col(new THREE.TorusGeometry(.0125, .0022, 5, 10).rotateX(Math.PI / 2 + .35).translate(0, -.16 + i * .025, 0), 0x574638)); const g = new THREE.Group(); g.add(mesh(L, { metalness: .55, roughness: .55 })); return g; }
function board() { const g = new THREE.Group(); g.add(mesh([box(.23, .012, .32, 0, 0, 0, 0x7a5636), box(.205, .006, .28, 0, .009, .008, 0xf4f1ea), box(.09, .016, .03, 0, .014, -.14, 0xa8acb2), ...[0, 1, 2, 3, 4, 5].map(i => box(.15 - (i % 3) * .03, .001, .006, -.01, .0125, -.08 + i * .03, 0x5a5d66)), col(new THREE.CylinderGeometry(.004, .004, .13, 8).rotateX(Math.PI / 2 - .3).translate(.085, .018, .05), 0x2b4560)])); return g; }
function crate() { const g = new THREE.Group(), L = [box(.46, .02, .32, 0, -.13, 0, 0x2f6fb4)]; for (const s of [-1, 1]) L.push(box(.46, .26, .015, 0, 0, s * .155, 0x2f6fb4), box(.015, .26, .32, s * .225, 0, 0, 0x2a63a2)); for (let i = 0; i < 7; i++) L.push(col(new THREE.CylinderGeometry(.018, .018, .3, 8).rotateZ(Math.PI / 2 + (i % 3 - 1) * .1).translate((i % 2) * .05, .06 + (i % 3) * .035, -.1 + i * .034), [0x8b9096, 0xc8622c, 0x6b5648][i % 3])); g.add(mesh(L)); return g; }
// Weißer Transporter mit Schiebetür: Öffnung und Türblatt folgen der Wölbung des Blechs, je Seite eins. userData.open(Seite, 0 bis 1)
function truck() {
  const g = new THREE.Group(), { body, rest } = carGeo('van'), white = new THREE.MeshPhysicalMaterial({ color: 0xe9ebec, roughness: .38, metalness: .05, clearcoat: .7, clearcoatRoughness: .2 }), hull = new THREE.Mesh(body, white); hull.castShadow = hull.receiveShadow = true; g.add(hull, new THREE.Mesh(rest, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .3 }))); g.updateMatrixWorld(true); hull.material.side = THREE.DoubleSide;
  const ray = new THREE.Raycaster(), D = new THREE.Vector3(), O = new THREE.Vector3(), Y0 = .5, Y1 = 1.98, Z0 = -.16, Z1 = 1.06, NY = 14, sides = {};
  for (const s of [-1, 1]) {
    const P = []; for (let i = 0; i <= NY; i++) { const y = Y0 + (Y1 - Y0) * i / NY; for (const z of [Z0, Z1]) { ray.set(O.set(s * 3, y, z), D.set(-s, 0, 0)); const h = ray.intersectObject(g, true)[0]; P.push([h ? Math.abs(h.point.x) : .9, y, z]); } }
    const skin = (off, col) => { const p = [], c = [], I = []; for (const [i, q] of P.entries()) { p.push(s * (q[0] + off), q[1], q[2]); const k = i / P.length; c.push(...(col ? [.016 + .03 * k, .017 + .03 * k, .02 + .032 * k] : [1, 1, 1])); } for (let i = 0; i < NY; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setIndex(I); G.computeVertexNormals(); return G; };
    const hole = new THREE.Mesh(skin(.012, true), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), leaf = new THREE.Mesh(skin(.05), white); leaf.castShadow = true; const seat = new THREE.Mesh(new THREE.BoxGeometry(.02, .1, 1), new THREE.MeshStandardMaterial({ color: 0x24262b })); seat.position.set(s * (P[4][0] + .02), P[4][1], .45); g.add(hole, leaf, seat); sides[s] = { hole, leaf, seat };
  }
  g.userData.open = (s, k) => { for (const q of [-1, 1]) { const o = sides[q], on = q === s && k > .01; o.hole.visible = o.leaf.visible = o.seat.visible = on; if (!on) continue; o.leaf.position.set(q * .03 * Math.min(1, k * 5), 0, k * 1.2); } }; g.userData.open(1, 0); return g;
}
// Funkmikrofon in der Faust, Kopf zeigt nach oben
function mikro() { const g = new THREE.Group(); g.add(mesh([col(new THREE.CylinderGeometry(.016, .012, .16, 14), 0x15161a), col(new THREE.SphereGeometry(.026, 16, 12).translate(0, .098, 0), 0xc9ced8)], { metalness: .4, roughness: .35 })); return g; }
// Kurzes Messer: Griff in der Faust, Klinge nach oben
function messer() { const g = new THREE.Group(); g.add(mesh([box(.022, .1, .016, 0, 0, 0, 0x1b1c20), box(.03, .008, .02, 0, .053, 0, 0x8b9096)], { roughness: .6 }), mesh([box(.019, .1, .003, 0, .105, 0, 0xd5dadf), col(new THREE.CylinderGeometry(0, .0134, .03, 4).scale(1, 1, .16).translate(0, .17, 0), 0xd5dadf)], { metalness: .85, roughness: .22 })); return g; }
const MAKE = { messer, mikro, truck, van, bag, flowers, iron, board, box: crate };
// Gasflasche der Baustelle: Modell aus der Bibliothek
let gas = null; export const loadThings = async () => { const [{ loadParts, propMat }] = await Promise.all([import('./assets.js')]); gas ??= await loadParts('assets/props/propane_tank.glb').then(P => P.map(p => [p.geo, propMat(p.name)])); };
export const thing = k => { if (k !== 'gas') return MAKE[k](); const g = new THREE.Group(); for (const [geo, m] of gas || []) { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); } return g; };
