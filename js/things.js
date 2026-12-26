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
const MAKE = { van, bag, flowers };
export const thing = k => MAKE[k]();
