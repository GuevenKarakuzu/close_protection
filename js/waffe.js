// Einsatzmittel zum Anfassen: Pistole, Taser, Pfefferspray. Lauf nach -z, Ursprung in der Mitte des Griffs, dort liegt die Handfläche.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), bx = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), cy = (r, h, y, n = 16) => new THREE.CylinderGeometry(r, r, h, n).translate(0, y, 0), lauf = (r, l, y, z) => new THREE.CylinderGeometry(r, r, l, 12).rotateX(Math.PI / 2).translate(0, y, z);
// Umriss von der Seite (z nach vorn negativ, y), quer ausgezogen und leicht gefast
const profil = (P, w) => { const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(-z, y))), f = .003; return new THREE.ExtrudeGeometry(s, { depth: w - 2 * f, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -w / 2 + f).rotateY(Math.PI / 2); };
const buegel = (y, z) => new THREE.TorusGeometry(.019, .0032, 6, 14, Math.PI * 1.15).rotateZ(Math.PI * .95).rotateY(Math.PI / 2).translate(0, y, z);
const GRIFF = [[-.02, .05], [.026, .05], [.03, .03], [.043, -.058], [.002, -.062], [-.012, .02]];
const teile = {
  pistol: () => [[[profil([[-.146, .058], [.036, .058], [.038, .083], [-.146, .083]], .025), bx(.004, .006, .006, 0, .087, -.138), bx(.014, .006, .006, 0, .087, .028)], mat(0x24262b, .38, .75)], [[profil([[-.128, .041], [.03, .041], [.032, .058], [-.13, .058]], .022), buegel(.03, -.034), bx(.006, .02, .006, 0, .031, -.034, .3), profil(GRIFF, .026)], mat(0x15161a, .72, .1)], [[lauf(.0055, .006, .071, -.149)], mat(0x050506, .9, 0)]],
  taser: () => [[[profil([[-.11, .04], [.034, .04], [.036, .078], [-.03, .088], [-.11, .082]], .034)], mat(0xe0b020, .55, 0)], [[profil(GRIFF, .028), buegel(.03, -.034), bx(.031, .034, .028, 0, .062, -.122), bx(.006, .02, .006, 0, .031, -.034, .3)], mat(0x17181b, .6, .05)]],
  spray: () => [[[cy(.019, .125, 0), cy(.013, .016, .07)], mat(0x15161a, .4, .3)], [[cy(.0194, .03, .036)], mat(0xa3263a, .5, 0)], [[bx(.018, .012, .03, 0, .083, -.004), bx(.006, .006, .008, 0, .083, -.022)], mat(0xc8c9cc, .5, .1)]],
};
export function waffe(k) { const g = new THREE.Group(); for (const [G, m] of teile[k]()) { const o = new THREE.Mesh(mergeGeometries(G.map(q => { const n = q.index ? q.toNonIndexed() : q; for (const a in n.attributes) if (a !== 'position' && a !== 'normal') n.deleteAttribute(a); return n; })), m); o.castShadow = true; g.add(o); } g.visible = false; return g; }
