// Figuren: ein Gelenkmodell aus instanzierten Körperteilen. Über 100 Personen mit rund 40 Zeichenaufrufen.
import * as THREE from 'three';
import { merge, tint, bx, cy } from './city.js';
const MAX = 150, E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
const mk = () => new THREE.Matrix4(), T = Object.fromEntries('root hip chest head uaL faL haL uaR faR haR thL shL ftL thR shR ftR tmp loc'.split(' ').map(k => [k, mk()]));
function set(out, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { T.loc.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); return parent ? out.multiplyMatrices(parent, T.loc) : out.copy(T.loc); }
function loft(rings, seg = 14, hex = 0xffffff, sq = 1) {
  const p = [], id = [], uv = []; for (const [y, rx, rz, cx = 0, cz = 0] of rings) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.pow(Math.abs(v), sq); p.push(cx + f(c) * rx, y, cz + f(s) * rz); uv.push(i / seg, y); }
  const n = seg + 1; for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; id.push(a, c, b, b, c, d); }
  for (const [j, f] of [[0, 1], [rings.length - 1, 0]]) { const k = p.length / 3, r = rings[j]; p.push(r[3] || 0, r[0], r[4] || 0); uv.push(0, 0); for (let i = 0; i < seg; i++) f ? id.push(k, j * n + i, j * n + i + 1) : id.push(k, j * n + i + 1, j * n + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return tint(g, hex);
}
const sph = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1, a = 12, b = 9) => tint(new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z), hex);
function geos() {
  const G = {};
  G.torso = loft([[-.06, .15, .108], [.04, .152, .108], [.14, .146, .1], [.28, .168, .114, 0, -.004], [.4, .186, .116], [.47, .18, .102], [.52, .125, .084], [.555, .06, .06]], 16, 0xffffff, .86);
  G.jacket = merge([loft([[-.17, .178, .128], [-.05, .17, .124], [.1, .16, .114], [.27, .18, .126, 0, -.004], [.4, .2, .126], [.475, .192, .11], [.525, .13, .092], [.555, .072, .072]], 16, 0xffffff, .84), bx(.1, .02, .012, .1, -.03, -.122, 0x999999), bx(.1, .02, .012, -.1, -.03, -.122, 0x999999)]);
  // Hemd, Krawatte und Revers liegen exakt auf der Sakko-Oberfläche
  const J = [[-.17, .178, .128], [-.05, .17, .124], [.1, .16, .114], [.27, .18, .13], [.4, .2, .13], [.475, .192, .114], [.525, .13, .096], [.56, .072, .076]], surf = (x, y, o) => { let i = 1; while (i < J.length - 1 && J[i][0] < y) i++; const k = Math.min(1, (y - J[i - 1][0]) / (J[i][0] - J[i - 1][0])), rx = J[i - 1][1] + (J[i][1] - J[i - 1][1]) * k, rz = J[i - 1][2] + (J[i][2] - J[i - 1][2]) * k; return -(rz * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / rx, 2.3)), 1 / 2.3) + o); };
  const strip = (f, o, hex) => { const p = [], uv = [], id = [], N = 12, W = 4; for (let j = 0; j <= N; j++) { const y = f.y0 + (f.y1 - f.y0) * j / N; for (let i = 0; i <= W; i++) { const x = f.a(y) + (f.b(y) - f.a(y)) * i / W; p.push(x, y, surf(x, y, o)); uv.push(0, 0); } } for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const q = j * (W + 1) + i; id.push(q, q + W + 1, q + 1, q + 1, q + W + 1, q + W + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return tint(g, hex); }, vee = y => .006 + Math.max(0, y - .16) * .165;
  G.front = merge([strip({ y0: .16, y1: .55, a: y => -vee(y), b: vee }, .004, 0xffffff), loft([[.515, .068, .068], [.59, .059, .06]], 12, 0xffffff)]);
  G.tie = merge([strip({ y0: .17, y1: .53, a: y => -Math.min(.019, vee(y)), b: y => Math.min(.019, vee(y)) }, .008, 0xffffff), bx(.04, .036, .02, 0, .54, -.076, 0xffffff)]);
  G.lapel = merge([-1, 1].map(s => strip({ y0: .16, y1: .52, a: y => s > 0 ? vee(y) - .004 : -vee(y) - .042 * Math.sin((y - .16) / .36 * 2.6), b: y => s > 0 ? vee(y) + .042 * Math.sin((y - .16) / .36 * 2.6) : -vee(y) + .004 }, .009, 0xc4c4c4)));
  G.skirt = loft([[-.56, .235, .19], [-.35, .212, .168], [-.12, .184, .134], [.06, .16, .115]], 16, 0xffffff, .92);
  G.hoodback = sph(.105, 0, .53, .07, 0xffffff, 1.2, .62, .8);
  G.hood = (() => { const g = new THREE.SphereGeometry(.142, 16, 12, 0, Math.PI * 2, 0, 2.3).scale(.9, 1.12, 1.06).translate(0, .125, .036); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -.06) { p.setZ(i, Math.max(p.getZ(i), -.088)); if (p.getY(i) < .19 && Math.abs(p.getX(i)) < .085) p.setXYZ(i, Math.sign(p.getX(i) || 1) * .09, p.getY(i), -.05); } g.computeVertexNormals(); return tint(g, 0xffffff); })();
  G.head = merge([loft([[-.075, .05, .052, 0, .012], [-.01, .049, .052, 0, .01], [0, .034, .05, 0, -.022], [.022, .052, .074, 0, -.012], [.06, .066, .09, 0, -.004], [.11, .074, .097], [.16, .076, .1, 0, .003], [.2, .066, .086, 0, .006], [.228, .042, .056, 0, .008], [.24, .008, .01, 0, .008]], 16, 0xffffff), loft([[.066, .017, .014, 0, -.097], [.08, .015, .014, 0, -.099], [.125, .008, .01, 0, -.092]], 8, 0xf6e6e0), sph(.017, .076, .105, .008, 0xf0dcd4, .5, 1.3, 1), sph(.017, -.076, .105, .008, 0xf0dcd4, .5, 1.3, 1), bx(.036, .008, .012, 0, .04, -.088, 0xa06058), sph(.0125, .029, .122, -.086, 0xffffff, 1.25, .75, .6, 8, 6), sph(.0125, -.029, .122, -.086, 0xffffff, 1.25, .75, .6, 8, 6), sph(.0078, .029, .122, -.0915, 0x14100e, 1, 1, .6, 8, 6), sph(.0078, -.029, .122, -.0915, 0x14100e, 1, 1, .6, 8, 6)]);
  G.brow = merge([bx(.034, .008, .012, .03, .143, -.092, 0xffffff), bx(.034, .008, .012, -.03, .143, -.092, 0xffffff)]);
  const cap = (r, k, z = .012) => tint(new THREE.SphereGeometry(r, 16, 9, 0, Math.PI * 2, 0, k).scale(.88, 1.17, 1.1).rotateX(.42).translate(0, .13, z), 0xffffff);
  G.short = merge([cap(.106, 1.5), loft([[.05, .05, .03, 0, .066], [.12, .075, .05, 0, .056]], 12)]);
  G.long = merge([cap(.11, 1.5), loft([[-.17, .075, .03, 0, .098], [-.02, .098, .045, 0, .075], [.1, .094, .06, 0, .05], [.17, .075, .06, 0, .04]], 14)]); G.bob = merge([cap(.111, 1.55), loft([[-.02, .092, .06, 0, .045], [.06, .1, .072, 0, .034], [.15, .088, .072, 0, .03]], 14)]); G.bun = merge([cap(.107, 1.5), sph(.046, 0, .175, .108, 0xffffff), loft([[.05, .05, .03, 0, .066], [.12, .075, .05, 0, .056]], 12)]);
  G.cap = merge([tint(new THREE.SphereGeometry(.108, 16, 8, 0, Math.PI * 2, 0, 1.45).scale(.88, .98, 1.08).translate(0, .14, .006), 0xffffff), tint(new THREE.CylinderGeometry(.075, .08, .012, 16, 1, false, Math.PI / 2, Math.PI).scale(1, 1, 1.25).rotateY(0).translate(0, .152, -.075), 0xcccccc)]);
  G.mask = merge([sph(.106, 0, .115, .003, 0xffffff, .82, 1.2, 1.02), bx(.13, .03, .02, 0, .122, -.098, 0xd8a888), sph(.009, .029, .122, -.107, 0x14100e), sph(.009, -.029, .122, -.107, 0x14100e)]);
  G.beard = loft([[-.012, .034, .05, 0, -.028], [.015, .056, .074, 0, -.02], [.05, .069, .075, 0, -.018], [.07, .07, .05, 0, .004]], 14); G.glasses = merge([bx(.045, .032, .006, .031, .121, -.104, 0x111111), bx(.045, .032, .006, -.031, .121, -.104, 0x111111), bx(.02, .006, .006, 0, .126, -.104, 0x111111), bx(.005, .006, .1, .077, .127, -.055, 0x111111), bx(.005, .006, .1, -.077, .127, -.055, 0x111111)]);
  G.uarm = loft([[-.3, .043, .043], [-.15, .05, .05], [-.03, .053, .054], [.025, .042, .046], [.044, .015, .018]], 12); G.farm = loft([[-.255, .031, .029], [-.1, .042, .04], [0, .046, .045], [.03, .03, .03]], 10);
  G.hand = merge([sph(.04, 0, -.05, 0, 0xffffff, .55, 1.25, .95, 10, 8), sph(.014, 0, -.035, -.036, 0xffffff, .9, 2, .9, 8, 6)]);
  G.thigh = loft([[-.46, .054, .058], [-.25, .07, .074], [-.06, .086, .09], [.02, .08, .088], [.06, .03, .04]], 12); G.shin = loft([[-.45, .043, .05], [-.3, .052, .06, 0, .008], [-.1, .058, .064, 0, .004], [0, .055, .058], [.03, .03, .03]], 12);
  G.shoe = merge([sph(.052, 0, -.026, -.055, 0xffffff, .92, .72, 2.35, 12, 8), bx(.086, .02, .235, 0, -.054, -.052, 0x777777)]);
  G.bag = merge([bx(.09, .24, .3, 0, -.12, 0, 0xffffff), bx(.095, .1, .31, 0, -.04, 0, 0xdddddd), tint(new THREE.TorusGeometry(.13, .009, 6, 14, Math.PI).rotateY(Math.PI / 2), 0xaaaaaa)]);
  G.phone = merge([bx(.012, .14, .07, .02, -.1, -.02, 0x111214), bx(.004, .125, .06, .013, -.1, -.02, 0x8fb8d8)]);
  G.knife = merge([bx(.02, .03, .1, 0, -.07, -.03, 0x1b1b1d), bx(.006, .028, .19, 0, -.07, -.17, 0xe6ecef)]); G.pipe = merge([tint(new THREE.CylinderGeometry(.015, .015, .62, 8).rotateX(Math.PI / 2).translate(0, -.07, -.24), 0x8b9094)]);
  G.gun = merge([bx(.026, .036, .19, 0, -.045, -.1, 0x1a1b1e), bx(.024, .1, .042, 0, -.085, -.02, 0x222326)]); G.flowers = merge([cy(.02, .05, .24, 0, -.02, -.05, 0xe9e2d0), ...Array.from({ length: 9 }, (_, i) => sph(.034, Math.cos(i * 2.4) * .05, .13 + (i % 3) * .02, -.05 + Math.sin(i * 2.4) * .05, [0xd43c54, 0xf3e7df, 0xe8a53c][i % 3], 1, 1, 1, 7, 5))]); G.card = bx(.004, .15, .11, 0, -.12, -.04, 0xf5efe0); G.cuffs = tint(new THREE.TorusGeometry(.045, .01, 6, 12).rotateX(Math.PI / 2).translate(0, -.24, 0), 0xc4cacd);
  return G;
}
export class Crowd {
  constructor(scene, shadows = true) {
    this.m = {}; const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 }), skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58 }), hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .5 });
    this.geo = geos(); for (const [k, g] of Object.entries(this.geo)) { const mat = ['head', 'hand'].includes(k) ? skin : ['knife', 'gun', 'pipe', 'phone', 'cuffs'].includes(k) ? hard : cloth, o = new THREE.InstancedMesh(g, mat, k.length === 4 && /arm|hand|shin|shoe/.test(k) || k === 'thigh' ? MAX * 2 : MAX); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, col.set(1)); o.castShadow = shadows; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); this.m[k] = o; }
  }
  begin() { for (const k in this.m) this.m[k].count = 0; }
  put(k, mat, hex, flash) { const o = this.m[k], i = o.count; if (i >= o.instanceMatrix.count) return; mat.toArray(o.instanceMatrix.array, i * 16); col.set(hex); if (flash) col.lerp(WHITE, flash); const c = o.instanceColor.array; c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; o.count = i + 1; }
  end() { for (const k in this.m) { const o = this.m[k]; if (o.count) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, o.count * 16); o.instanceMatrix.needsUpdate = true; o.instanceColor.clearUpdateRanges(); o.instanceColor.addUpdateRange(0, o.count * 3); o.instanceColor.needsUpdate = true; } o.visible = o.count > 0; } }
  draw(a, t) {
    const L = a.look, st = a.sm ??= { lean: 0, cr: 0, r: [0, 0, .15], l: [0, 0, .15], hp: 0, tw: 0, ry: 0, amp: 0 }, dt = Math.min(.1, t - (a.dt ?? t)); a.dt = t; const k = 1 - Math.exp(-13 * dt), id = a.id * 1.7;
    const sp = a.spd, amp = Math.min(1, sp / 1.4) * (sp > 3 ? 1.28 : 1); st.amp += (amp - st.amp) * k; const ph = a.walk * (sp > 3 ? 2.25 : 3.9 / (.6 + .4 * L.h)) + id, s = Math.sin(ph), run = Math.min(1, Math.max(0, (sp - 2.6) / 1.6));
    let r = [s * .46 * st.amp, .06, .16 + run * 1.2], l = [-s * .46 * st.amp, .06, .16 + run * 1.2], lean = .02 + run * .2, cr = 0, hp = 0, tw = 0, snap = 0; const pt = a.poseT, br = Math.sin(t * 1.6 + id) * .012;
    switch (a.pose) {
      case 'talk': r = [.5 + Math.sin(t * 2.3 + id) * .3, .1, 1.2 + Math.sin(t * 3.1 + id) * .25]; hp = Math.sin(t * 1.3 + id) * .08; break;
      case 'speech': r = [.8 + Math.sin(t * 1.9) * .5, .3, .9 + Math.sin(t * 2.7) * .4]; l = [.7 + Math.sin(t * 1.4 + 1) * .4, .3, .9]; break;
      case 'phone': r = [.95, .25, 2.25]; hp = -.04; break;
      case 'selfie': r = [1.75, .15, .25]; hp = .05; break;
      case 'wave': r = [2.75, .25 + Math.sin(t * 9) * .22, .3]; break;
      case 'offer': r = [1.15, 0, .45]; break;
      case 'hand': r = [.34, -.18, 1.95]; hp = -.08; break;
      case 'charge': r = [.7, .12, 1.4]; l = [.6, .12, 1.3]; lean = .22; break;
      case 'guard': r = [1.05, .05, 1.65]; l = [1.2, .1, 1.45]; lean = .1; cr = .1; break;
      case 'wind': r = [-.55, .5, 1.75]; l = [1.1, .1, 1.3]; tw = -.5; lean = .08; break;
      case 'punch': { const u = pt < .1 ? pt / .1 : Math.max(0, 1 - (pt - .16) / .22); r = [1.05 + u * .5, .02, 1.7 * (1 - u)]; l = [1, .1, 1.6]; tw = .5 * u; lean = .15 + .1 * u; snap = 1; break; }
      case 'aim': r = [1.52, -.1, .06]; l = [1.45, -.42, .32]; lean = .06; if (pt < .12) r[0] += .3; break;
      case 'stagger': r = [.9, .5, 1.6]; l = [1.4, .3, 1.8]; lean = .55; cr = .22; hp = -.3; tw = Math.sin(t * 5 + id) * .15; break;
      case 'zap': r = [.3 + Math.sin(t * 60) * .1, .1, .4]; l = [.3, .1, .5]; lean = .7; cr = .5; hp = -.3; break;
      case 'panic': r = [1.9 + s * .3, .3, 1.7]; l = [1.8 - s * .3, .3, 1.8]; lean = .3; hp = .1; break;
      case 'cower': r = [2.3, -.1, 2.1]; l = [2.3, -.1, 2.1]; lean = .62; cr = .85; hp = -.35; break;
      case 'held': r = [.5, .1, .7]; l = [.9, .1, 1.2]; lean = .25; cr = .16; hp = -.15; break;
      case 'grabbed': r = [2.5, .4, .7]; l = [2.4, .4, .8]; lean = -.25; tw = Math.sin(t * 8) * .2; break;
      case 'carry': r = [1.3, .3, .9]; l = [1.3, .3, .9]; lean = .1; break;
      case 'ko': r = [.3, .9, .3]; l = [.2, 1.1, .5]; snap = .4; lean = 0; break;
    }
    const kk = snap ? Math.min(1, k * 2.4) : k, mix = (A, B) => { for (let i = 0; i < 3; i++) A[i] += (B[i] - A[i]) * kk; }; mix(st.r, r); mix(st.l, l); st.lean += (lean - st.lean) * k; st.cr += (cr - st.cr) * k; st.hp += (hp - st.hp) * k; st.tw += (tw - st.tw) * kk;
    const ko = a.pose === 'ko' ? Math.min(1, pt / .42) : 0, kr = ko * ko * (3 - 2 * ko) * Math.PI / 2, c = Math.max(0, st.cr), ca = Math.acos(1 - Math.min(.62, c * .62)), bob = Math.abs(Math.cos(ph)) * .032 * st.amp;
    const hip = .925 * (1 - c * .55) + bob * (1 - ko); set(T.root, null, a.x, (a.y || 0) + ko * .13, a.z, kr, a.yaw, 0, L.h, L.h, L.h); E.order = 'YXZ';
    set(T.hip, T.root, 0, hip * (1 - ko * .02), 0, 0, s * .07 * st.amp, 0); const B = L.b; set(T.chest, T.hip, 0, .02, 0, -st.lean + 0, st.tw - s * .1 * st.amp, Math.sin(ph) * .015 * st.amp);
    const fl = a.flash && t - a.flash < .13 ? .55 : 0, f = L.f ? .92 : 1; const suit = L.top === 'suit', body = L.top === 'tee' ? 'torso' : L.top === 'dress' ? 'torso' : 'jacket';
    set(T.tmp, T.chest, 0, 0, 0, 0, 0, 0, B * f * (1 + br * .4), 1, B * (1 + br)); this.put(body, T.tmp, L.tc, fl); if (suit || L.top === 'coat' || L.top === 'jacket') { this.put('front', T.tmp, L.front ?? 0xf3efe6, fl); if (suit) { this.put('lapel', T.tmp, L.tc, fl); if (!L.f) this.put('tie', T.tmp, a.role === 'player' ? 0x8e1f2f : L.legs ^ 0x301810, 0); } }
    if (L.top === 'coat' || L.top === 'dress') { set(T.tmp, T.hip, 0, .02, 0, -st.lean * .3 + s * 0, 0, 0, B * f, 1, B); this.put('skirt', T.tmp, L.tc, fl); } if (L.top === 'hoodie' && !L.hood) { set(T.tmp, T.chest, 0, 0, 0); this.put('hoodback', T.tmp, L.tc, fl); }
    set(T.head, T.chest, 0, .6, 0, st.lean * .75 + st.hp, -st.tw * .8 + (a.pose === 'idle' && sp < .3 ? Math.sin(t * .5 + id) * .35 : 0), 0, 1.02, 1.02, 1.02);
    if (L.hs === 'mask') this.put('mask', T.head, 0x1a1b1e, fl); else { this.put('head', T.head, L.skin, fl); this.put('brow', T.head, L.hair, 0); if (L.beard) this.put('beard', T.head, L.hair, 0); if (L.hood) this.put('hood', T.head, L.tc, fl); else if (L.hs !== 'bald') this.put(L.hs, T.head, L.hs === 'cap' ? L.legs : L.hair, 0); if (L.glasses) this.put('glasses', T.head, 0xffffff, 0); }
    for (const R of [1, -1]) {
      const A = R > 0 ? st.r : st.l, ua = R > 0 ? T.uaR : T.uaL, fa = R > 0 ? T.faR : T.faL, ha = R > 0 ? T.haR : T.haL; set(ua, T.chest, R * (.172 * B * f), .445, 0, A[0] + st.lean * .5, 0, R * (A[1] + .015)); set(fa, ua, 0, -.285, 0, A[2], 0, 0); set(ha, fa, 0, -.25, 0, 0, 0, 0);
      const th = L.top === 'tee' ? 1 : 1.16; set(T.tmp, ua, 0, 0, 0, 0, 0, 0, th * B, 1, th * B); this.put('uarm', T.tmp, L.tc, fl); set(T.tmp, fa, 0, 0, 0, 0, 0, 0, th, 1, th); this.put('farm', T.tmp, L.top === 'tee' || L.top === 'dress' ? L.skin : L.tc, fl); this.put('hand', ha, L.gloves || L.hs === 'mask' ? 0x1b1b1d : L.skin, 0);
      const ls = Math.sin(ph + (R > 0 ? Math.PI : 0)), g = R > 0 ? 1 : -1, tA = ls * .5 * st.amp * (1 + run * .35) + ca * (1 + .12 * g) + ko * (g > 0 ? .12 : .3), kn = -(Math.max(0, -Math.cos(ph + (R > 0 ? Math.PI : 0))) * (.75 + run * .7) * st.amp + .04 + ca * 1.95 + ko * (g > 0 ? .1 : .6)), tM = R > 0 ? T.thR : T.thL, sM = R > 0 ? T.shR : T.shL, fM = R > 0 ? T.ftR : T.ftL;
      set(tM, T.hip, R * .082 * B, -.02, 0, tA, 0, R * (.02 + c * .12 + ko * .12)); set(sM, tM, 0, -.44, 0, kn); set(fM, sM, 0, -.425, 0, -(tA + kn) * .75, 0, 0); set(T.tmp, tM, 0, 0, 0, 0, 0, 0, B * f, 1, B * f); const bare = L.top === 'dress'; this.put('thigh', T.tmp, L.legs, fl); this.put('shin', sM, bare ? L.skin : L.legs, fl); this.put('shoe', fM, L.shoes, 0);
    }
    if (L.bag) { set(T.tmp, T.hip, -.25 * B, .02, .02, 0, 0, s * .03); this.put('bag', T.tmp, L.bag, 0); }
    const pr = a.prop || (a.pose === 'phone' || a.pose === 'selfie' ? 'phone' : a.commit && !a.out && a.w === 'knife' ? 'knife' : null); if (pr && this.m[pr]) { if (pr === 'gun') { set(T.tmp, T.haR, 0, -.01, 0, -Math.PI / 2); this.put('gun', T.tmp, 0xffffff, 0); } else this.put(pr, T.haR, 0xffffff, 0); } if (a.cuffed) this.put('cuffs', T.faR, 0xffffff, 0);
  }
}
const WHITE = new THREE.Color(1, 1, 1);
