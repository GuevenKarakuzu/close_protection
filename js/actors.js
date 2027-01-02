// Figuren: Rocketbox-Körper, Mocap-Clips, eigener Pose-Mischer, Arm-IK und Blickführung.
import * as THREE from 'three';
import { clone } from '../vendor/addons/utils/SkeletonUtils.js';
import { tex, bytes, loadGlb } from './assets.js';
import { clamp, angDiff } from './world.js'; import { stil, faerbe , kleiderMasken } from './kleider.js'; import { PAARE } from './stoffe.js';

const V = THREE.Vector3, Q = THREE.Quaternion, ID = new Q();
export const MODELS = {
  player: 'Business_Male_01', vip: 'Business_Female_02',
  ally: 'Business_Female_01', vips: ['Business_Female_02', 'Sports_Male_04', 'Female_Adult_13', 'Business_Male_07'],
  // Gegner ziehen aus demselben Kleiderschrank wie alle anderen. foes ist nur noch die Besetzung der Verfolgerwagen
  foes: ['Male_Adult_10', 'Male_Adult_07', 'Male_Adult_06', 'Male_Adult_11'],
  crowd: ['Female_Adult_01', 'Male_Adult_13', 'Male_Adult_05', 'Female_Adult_15', 'Male_Adult_16', 'Female_Adult_09', 'Business_Male_02', 'Female_Adult_17', 'Male_Adult_04', 'Female_Adult_02', 'Male_Adult_08', 'Female_Adult_06', 'Male_Adult_17', 'Female_Adult_14', 'Female_Adult_08', 'Male_Adult_02', 'Business_Female_03', 'Male_Adult_12', 'Female_Adult_11', 'Male_Adult_01', 'Female_Adult_04', 'Business_Male_04', 'Female_Adult_05', 'Female_Adult_07', 'Male_Adult_14', 'Male_Adult_03',
    'Male_Adult_10', 'Female_Adult_12', 'Business_Male_03', 'Male_Adult_07', 'Business_Female_04', 'Male_Adult_06', 'Business_Male_05', 'Female_Adult_13', 'Male_Adult_09', 'Male_Adult_11', 'Business_Female_02', 'Business_Male_07', 'Male_Adult_20', 'Business_Male_06', 'Male_Adult_18'],
};
let LIB = null; const proto = {}, dresses = {}, HATS = {}, hatM = {};
// Helm: starr am Kopf, Farbe frei. Figuren ohne eigenen Helm tragen den Standardhelm
const HELMET = 'Construction_Male_07', bake = (o, head) => { const g = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count, p = [], v = new V(), inv = head.matrixWorld.clone().invert(); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(inv); p.push(v.x, v.y, v.z); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(Array.from(o.geometry.index.array)); g.computeVertexNormals(); return g; };
export const loadSet = ids => Promise.all(ids.map(id => LIB.load(id)));
// Kleiderschrank: jede Figur bekommt Körper, Kopf und Farben einzeln ausgewürfelt. Selten Getragenes kommt zuerst dran.
const teile = id => { const [l, k] = id.split('+'); return [l, k || l]; }, rar = (L, n) => { const m = Math.min(...L.map(n)); L = L.filter(k => n(k) === m); return L[Math.random() * L.length | 0]; };
export const passt = (l, k) => l === k || !!PAARE[l]?.includes(k);
export function kreuz(l, k) {
  if (l === k) return l; const id = l + '+' + k; if (proto[id]) return id; const s = clone(proto[l]), d = clone(proto[k]), map = {}, off = [], add = []; s.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) map[o.name] = o; if (o.isMesh && o.userData.part !== 'body') off.push(o); }); d.updateMatrixWorld(true); d.traverse(o => { if (o.isSkinnedMesh && o.userData.part !== 'body') add.push(o); });
  for (const o of off) o.removeFromParent(); for (const o of add) { o.removeFromParent(); s.add(o); o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => map[b.name] || map.Bip01_Head), o.skeleton.boneInverses), o.bindMatrix); } HATS[id] = HATS[k]; proto[id] = s; return id;
}
// Alle Texturen der geladenen Figuren, zum Hochladen vor dem Einsatz
export const texturen = () => { const T = new Set(); for (const k in proto) proto[k].traverse(o => { if (o.isMesh) for (const q of ['map', 'normalMap']) if (o.material[q]) T.add(o.material[q]); }); for (const x of kleiderMasken()) T.add(x); return T; };
export const wardrobe = {
  leib: {}, kopf: {}, worn: null, vip: null, cast: [], take(id, w) { // w: true Frau, false Mann, sonst egal
    let v = null; if (id) { if (this.leib[id]) v = stil(id, id, Math.random, true); } else { const frei = k => k !== this.worn && k !== this.vip && !this.cast.includes(k) && (w == null || k.includes('Female') === !!w), C = MODELS.crowd.filter(frei), l = rar(C, k => this.leib[k] || 0), k = rar(C.filter(q => passt(l, q)), q => (this.kopf[q] || 0) + (q === l ? 1.5 : 0)); id = kreuz(l, k); v = stil(l, k); }
    const [l, k] = teile(id); this.leib[l] = (this.leib[l] || 0) + 1; this.kopf[k] = (this.kopf[k] || 0) + 1; return [id, v || {}];
  },
  nochmal(id) { const [l, k] = teile(id); this.leib[l] = (this.leib[l] || 0) + 1; this.kopf[k] = (this.kopf[k] || 0) + 1; },
  drop(r) { if (!r.civ) return; const [l, k] = teile(r.id); this.leib[l]--; this.kopf[k]--; },
};
function dress(id, base, hex) { // Farbe nur auf Stoff, Hauttöne bleiben
  const k = id + hex; if (dresses[k]) return dresses[k]; const m = base.clone(), tint = { value: new THREE.Color(hex === 'braut' ? 0xffffff : hex).multiplyScalar(1.25) }; m.onBeforeCompile = s => { s.uniforms.uTint = tint; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 q=sqrt(diffuseColor.rgb); float sk=smoothstep(.10,.18,q.r-q.b)*smoothstep(.02,.06,q.r-q.g)*smoothstep(-.02,.03,q.g-q.b)*(1.-smoothstep(.45,.62,q.r-q.b))*smoothstep(.25,.4,q.r); ${hex === 'braut' ? 'float l=dot(q,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(.86,.83,.78)*(.72+l*.4),diffuseColor.rgb,sk)' : 'diffuseColor.rgb*=mix(uTint,vec3(1.),sk)'}; }`); }; m.customProgramCacheKey = () => 'dress' + (hex === 'braut' ? 'B' : ''); return dresses[k] = m;
}

export async function loadActors() {
  const [meta, bin] = await Promise.all([bytes('assets/chars/anim.json').then(b => JSON.parse(new TextDecoder().decode(b))), bytes('assets/chars/anim.bin')]);
  const nb = meta.bones.length, clips = {};
  for (const c of meta.clips) clips[c.name] = { ...c, loco: c.speed > 0, pos: new Float32Array(bin, c.p, c.n * 3), rot: new Int16Array(bin, c.q, c.n * nb * 4), phase: 0 };
  LIB = { bones: meta.bones.map(b => THREE.PropertyBinding.sanitizeNodeName(b)), nb, clips }; UPPER = meta.bones.map(n => /Spine|Neck|Head|Clavicle|Arm|Hand|Finger/i.test(n));
  const load = LIB.load = async id => {
    if (proto[id]) return;
    const s = await loadGlb(`assets/chars/${id}.glb`), T = (k, c) => { const t = tex(`assets/chars/${id}_${k}.webp`, c); t.flipY = false; return t; };
    const M = {
      body: () => new THREE.MeshStandardMaterial({ color: id === 'Business_Male_07' ? 0xc2c2c2 : 0xffffff, map: T('body_color', true), normalMap: T('body_normal'), roughness: .82, envMapIntensity: .9 }),
      head: () => new THREE.MeshPhysicalMaterial({ map: T('head_color', true), normalMap: T('head_normal'), roughness: .56, sheen: .15, sheenRoughness: .6, sheenColor: new THREE.Color(.5, .2, .14), specularIntensity: .7 }),
      opacity: () => new THREE.MeshStandardMaterial({ map: T('opacity_color', true), alphaTest: .42, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    };
    M.tools = () => new THREE.MeshStandardMaterial({ map: Object.assign(tex('assets/chars/Construction_Male_01_tools_color.webp', true), { flipY: false }), roughness: .7 }); s.updateMatrixWorld(true); let head = null; s.traverse(o => { if (o.name === 'Bip01_Head') head = o; });
    const made = {}, drop = []; s.traverse(o => { if (!o.isMesh) return; if (o.material.name.includes('helmet')) { HATS[id] = bake(o, head); return drop.push(o); } const k = Object.keys(M).find(k => o.material.name.includes(k)) || 'body'; if (k !== 'body' && BODY.has(id) || k === 'opacity' && id === 'Construction_Male_01') return drop.push(o); // Das Schweißvisier bleibt weg
      o.material = made[k] ??= M[k](); o.userData.part = k; o.castShadow = o.receiveShadow = true; }); for (const o of drop) o.removeFromParent();
    if (FUELLE[id]) volumen(s, FUELLE[id]); proto[id] = s;
  }; await Promise.all([...new Set([MODELS.player, ...MODELS.vips, MODELS.ally, ...MODELS.foes, ...MODELS.crowd])].map(load));
  // Schrittphase angleichen: Bei Phase 0 steht der linke Fuß am weitesten vorn
  const r = new Rig(MODELS.player), foot = r.b('Bip01_L_Foot'), p = new V();
  for (const c of Object.values(clips)) if (c.loco) { let best = -9; for (let i = 0; i < 40; i++) { r.write([[c, i / 40 * c.dur, 1]]); r.root.updateMatrixWorld(true); p.setFromMatrixPosition(foot.matrixWorld); if (-p.z > best) { best = -p.z; c.phase = i / 40; } } }
  return LIB;
}

// Offener Rand eines Netzes in Halshöhe: Kanten, die nur zu einem Dreieck gehören. Liefert Paare von Eckpunkten
function rim(m) {
  const G = m.geometry, n = G.attributes.position.count, I = G.index.array, W = [], key = {}, id = [], E = {}; for (let i = 0; i < n; i++) { const v = m.getVertexPosition(i, new V()).applyMatrix4(m.matrixWorld), k = [v.x, v.y, v.z].map(q => Math.round(q * 5000)).join(); W.push(v); id.push(key[k] ??= i); }
  for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const p = I[i + j], q = I[i + (j + 1) % 3], x = id[p], y = id[q]; if (x === y) continue; const k = Math.min(x, y) + '_' + Math.max(x, y); (E[k] ??= []).push([p, q, I[i + (j + 2) % 3]]); }
  return { W, edges: Object.values(E).filter(e => e.length === 1).map(e => e[0]).filter(e => e.slice(0, 2).every(i => W[i].y > 1.46 && W[i].y < 1.6 && Math.hypot(W[i].x, W[i].z) < .11)) };
}
// Der Kopf ist für einen Hemdkragen gebaut. Unter offenem Ausschnitt führt eine Haut vom Rand des Kopfes bis unter den Kragen
const SEAM = .045, SKIN = [.74, .69, .63]; async function neck(s, heads) {
  s.updateMatrixWorld(true); const h = heads.find(o => o.userData.part === 'head'); let body = null; s.traverse(o => { if (o.isSkinnedMesh && o.userData.part === 'body') body ??= o; });
  const A = rim(h), B = rim(body), bones = h.skeleton.bones, H = h.geometry.attributes, D = body.geometry.attributes, L = [...new Set(B.edges.flatMap(e => e.slice(0, 2)))].map(i => ({ i, a: Math.atan2(B.W[i].x, B.W[i].z), p: B.W[i] })).sort((x, y) => x.a - y.a);
  const at = (p, o) => { const w = Math.atan2(p.x, p.z), j = (L.findIndex(q => q.a >= w) + L.length) % L.length, q = L[j], r = L[(j + L.length - 1) % L.length], g = ((q.a - r.a) + Math.PI * 2) % (Math.PI * 2) || 1, k = clamp((((w - r.a) + Math.PI * 2) % (Math.PI * 2)) / g, 0, 1); o.copy(r.p).lerp(q.p, k); return k > .5 ? q.i : r.i; };
  const skin = (at, i, m, o, w) => { for (let j = 0; j < 4; j++) { const v = at.skinWeight.getComponent(i, j); if (v > 0) { const b = Math.max(0, bones.indexOf(m.skeleton.bones[at.skinIndex.getComponent(i, j)])); o[b] = (o[b] || 0) + v * w; } } };
  // Hautton rundum vom Rand des Kopfes ablesen. Haare und Texturrand fallen heraus, der Rest wird geglättet
  const map = h.material.map; for (let i = 0; i < 200 && !(map.image?.width && map.image.complete !== false); i++) await new Promise(q => setTimeout(q, 25));
  const im = map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const tone = A.edges.map(([p, q, o]) => { const f = k => { const m = (H.uv[k](p) + H.uv[k](q)) / 2; return m + (H.uv[k](o) - m) * .3; }, P = cx.getImageData(clamp(f('getX') * im.width - 2, 0, im.width - 5) | 0, clamp((map.flipY ? 1 - f('getY') : f('getY')) * im.height - 2, 0, im.height - 5) | 0, 5, 5).data, c = [0, 0, 0]; for (let i = 0; i < 100; i++) if (i % 4 < 3) c[i % 4] += P[i] / 25; return { a: Math.atan2(A.W[p].x + A.W[q].x, A.W[p].z + A.W[q].z), c }; });
  const lum = c => c[0] + c[1] + c[2], md = tone.map(o => lum(o.c)).sort((x, y) => x - y)[tone.length * .4 | 0], ok = tone.filter(o => Math.abs(lum(o.c) - md) < md * .22 && o.c[0] > o.c[2] * 1.15), col = [], C = new THREE.Color(), shade = w => { const c = [0, 0, 0]; let z = 0; for (const o of ok) { const k = Math.exp(-(angDiff(o.a, w) ** 2) / .35) + 1e-4; z += k; for (let i = 0; i < 3; i++) c[i] += o.c[i] * k; } return C.setRGB(...c.map(v => v / z / 255), THREE.SRGBColorSpace); };
  // Ringe: Anteil des Weges zum Kragen, danach innen unter den Stoff
  const R = [[0, 1, 0], [.25, 1, 0], [.5, 1, 0], [.75, 1, 0], [1, .975, -.004], [1, .95, -.03]], pos = [], nor = [], si = [], sw = [], ix = [], t = new V(), nm = new V(), q = new V();
  for (const [p0, p1] of A.edges) {
    const o = pos.length / 3; for (const [f, r, dy] of R) for (const i of [p0, p1]) {
      const T = A.W[i], j = at(T, t), e = f * f * (3 - 2 * f), k = f * .55 + e * .45; q.set(T.x + (t.x - T.x) * k, T.y + (t.y - T.y) * f, T.z + (t.z - T.z) * k); pos.push(q.x * r, q.y + dy, q.z * r);
      nm.set(T.x, .035, T.z).normalize(); nor.push(nm.x, nm.y, nm.z); shade(Math.atan2(T.x, T.z)); const da = 1 - Math.max(0, f - .7) * .6; col.push(C.r * da * SKIN[0], C.g * da * SKIN[1], C.b * da * SKIN[2]);
      const M = {}; skin(H, i, h, M, 1 - f); skin(D, j, body, M, f); const S = Object.entries(M).sort((x, y) => y[1] - x[1]).slice(0, 4), z = S.reduce((x, y) => x + y[1], 0) || 1; for (let c = 0; c < 4; c++) { si.push(+(S[c]?.[0] || 0)); sw.push((S[c]?.[1] || 0) / z); }
    } for (let r = 0; r < R.length - 1; r++) { const x = o + r * 2; ix.push(x + 1, x, x + 2, x + 1, x + 2, x + 3); }
  }
  // Naht: Zum Rand hin nimmt der Kopf Farbe und Wölbung der Halshaut an, sonst zeichnet sich unter dem Kinn eine Kante ab
  const hg = h.geometry = h.geometry.clone(), N = hg.attributes.normal = new THREE.Float32BufferAttribute(Array.from({ length: hg.attributes.normal.count * 3 }, (_, i) => hg.attributes.normal.getComponent(i / 3 | 0, i % 3)), 3), seam = new Float32Array(N.count * 4), RP = A.edges.flatMap(([a, b]) => [A.W[a], A.W[b], A.W[a].clone().lerp(A.W[b], .5)]), px = cx.getImageData(0, 0, im.width, im.height).data;
  for (let i = 0; i < N.count; i++) {
    const p = A.W[i]; if (p.y > 1.68 || p.y < 1.42) continue; shade(Math.atan2(p.x, p.z)); seam.set([C.r * SKIN[0], C.g * SKIN[1], C.b * SKIN[2], 0], i * 4); let d = 1; for (const o of RP) d = Math.min(d, o.distanceTo(p)); if (d > SEAM) continue; const ux = clamp(H.uv.getX(i) * im.width, 0, im.width - 1) | 0, uy = clamp((map.flipY ? 1 - H.uv.getY(i) : H.uv.getY(i)) * im.height, 0, im.height - 1) | 0, o = (uy * im.width + ux) * 4; if (d > .004 && lum([px[o], px[o + 1], px[o + 2]]) < md * .5) continue;
    let w = 1 - d / SEAM; w = w * w * (3 - 2 * w); seam[i * 4 + 3] = w; const [o0, ...E3] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(k => h.applyBoneTransform(i, new V(...k)).applyMatrix4(h.matrixWorld)); for (const k of E3) k.sub(o0).normalize(); const B3 = new THREE.Matrix4().makeBasis(...E3), I3 = B3.clone().transpose(); nm.fromBufferAttribute(N, i).transformDirection(B3).lerp(q.set(p.x, .035, p.z).normalize(), w).normalize().transformDirection(I3); N.setXYZ(i, nm.x, nm.y, nm.z);
  }
  hg.setAttribute('seam', new THREE.BufferAttribute(seam, 4)); const hm = h.material, was = hm.onBeforeCompile, key = hm.customProgramCacheKey; h.material = hm.clone(); h.material.onBeforeCompile = (S, R) => { was?.call(hm, S, R); S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 seam;varying vec4 vSeam;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam=seam;'); S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSeam;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vSeam.rgb,vSeam.a);').replace('#include <normal_fragment_maps>', 'vec3 nk=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nk,vSeam.a));'); }; h.material.customProgramCacheKey = () => key.call(hm) + 'naht';
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('color', col, 3); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); F('skinWeight', sw, 4); g.setIndex(ix);
  const m = h.material.clone(); m.normalMap = m.map = null; m.vertexColors = true; const o = new THREE.SkinnedMesh(g, m); o.userData.part = 'neck'; o.receiveShadow = true; s.add(o); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton(bones, bones.map(b => b.matrixWorld.clone().invert())), new THREE.Matrix4());
}
// Spielfigur einkleiden: Kleidung vom einen Modell, Kopf immer vom eigenen
const BODY = new Set(['Business_Male_03', 'Business_Male_05']);
export async function outfit(kit) {
  const own = kit.head || MODELS.player, id = kit.id || 'Spieler_' + kit.body; if (proto[id]) return id; await LIB.load(kit.body); const s = clone(proto[kit.body]), me = clone(proto[own]), map = {}, off = [], add = []; if (kit.body !== own) {
    s.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) map[o.name] = o; if (o.isMesh && o.userData.part !== 'body') off.push(o); else if (o.isMesh && kit.cloth) o.material = dress(kit.body, o.material, kit.cloth); }); me.updateMatrixWorld(true); me.traverse(o => { if (o.isSkinnedMesh && o.userData.part !== 'body') add.push(o); });
    for (const o of off) o.removeFromParent(); for (const o of add) { o.removeFromParent(); s.add(o); o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => map[b.name] || map.Bip01_Head), o.skeleton.boneInverses), o.bindMatrix); }
    if (kit.open) { await neck(s, add); s.traverse(o => { if (o.isMesh && o.userData.part === 'body') { const q = o.material; o.material = q.clone(); o.material.onBeforeCompile = q.onBeforeCompile; o.material.customProgramCacheKey = q.customProgramCacheKey; o.material.side = THREE.DoubleSide; } }); }
  } else if (kit.cloth) s.traverse(o => { if (o.isMesh && o.userData.part === 'body') o.material = dress(kit.body, o.material, kit.cloth); }); proto[id] = s; return id;
}
// Zone am Körper umfärben: Warnweste der Ordner, rote Boxhose. Gemessen in der Grundhaltung, Haut bleibt
const ZONE = {
  weste: 'float z=step(.98,vZ.y)*step(vZ.y,1.5)*step(abs(vZ.x),.2+.02*step(1.3,vZ.y)); float st=max(step(abs(vZ.y-1.12),.024),step(abs(vZ.y-1.24),.024)); vec3 t=mix(vec3(1.,.27,.03)*(.45+l*1.1),vec3(.78,.8,.8),st);',
  hose: 'diffuseColor.rgb*=mix(vec3(1.),vec3(.75,.65,.59),sk); float z=step(.6,vZ.y)*step(vZ.y,1.12)*(1.-sk); float st=step(1.0,vZ.y)*step(vZ.y,1.045); vec3 t=mix(vec3(.62,.03,.05)*(.55+l*1.8),vec3(.8,.76,.68),st);',
};
function zone(s, k) { s.updateMatrixWorld(true); const v = new V(); s.traverse(o => { if (!o.isSkinnedMesh || o.userData.part !== 'body') return; const g = o.geometry = o.geometry.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).toArray(a, i * 3); g.setAttribute('aZ', new THREE.BufferAttribute(a, 3)); const m = o.material = o.material.clone(); m.onBeforeCompile = S => { S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aZ;varying vec3 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=aZ;'); S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZ;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 q=sqrt(diffuseColor.rgb); float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)), sk=smoothstep(.10,.18,q.r-q.b)*smoothstep(.02,.06,q.r-q.g)*smoothstep(.25,.4,q.r); ${ZONE[k]} diffuseColor.rgb=mix(diffuseColor.rgb,t,z); }`); }; m.customProgramCacheKey = () => 'zone' + k; }); }
// Eigene Figur aus einem vorhandenen Modell. SCHMUCK: was jede Figur dieses Namens zusätzlich trägt
export const SCHMUCK = {}; export function figur(id, von, mache, schmuck) { if (!proto[id]) { const s = clone(proto[von]); s.updateMatrixWorld(true); mache(s, new V()); proto[id] = s; if (schmuck) SCHMUCK[id] = schmuck; } return id; }
export async function steward() { const id = 'Ordner'; if (!proto[id]) { await LIB.load('Male_Adult_14'); const s = clone(proto.Male_Adult_14); zone(s, 'weste'); proto[id] = s; } return id; }
export async function boxer() { const id = 'Kevin_Ring'; if (proto[id]) return id; await loadSet(['Sports_Male_01', 'Sports_Male_04']); await outfit({ id, head: 'Sports_Male_04', body: 'Sports_Male_01' }); const s = proto[id], don = clone(proto.Sports_Male_01), map = {}, v = new V(); s.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) map[o.name] = o; }); don.updateMatrixWorld(true); const L = []; don.traverse(o => { if (o.isSkinnedMesh && o.userData.part === 'head') L.push(o); });
  // Hals und Brustausschnitt gehören beim Spender zum Kopf. Der untere Teil bleibt deshalb am Körper
  for (const o of L) { const g = o.geometry = o.geometry.clone(), I = g.index.array, y = Array.from({ length: g.attributes.position.count }, (_, i) => o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y), ix = []; for (let i = 0; i < I.length; i += 3) if (Math.min(y[I[i]], y[I[i + 1]], y[I[i + 2]]) < 1.515) ix.push(I[i], I[i + 1], I[i + 2]); g.setIndex(ix); o.material = o.material.clone(); o.removeFromParent(); s.add(o); o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => map[b.name] || map.Bip01_Spine2), o.skeleton.boneInverses), o.bindMatrix); o.userData = { ...o.userData, part: 'body' }; }
  zone(s, 'hose'); return id; }
// Boxhandschuh an der Hand: Polster, Daumen, Stulpe
const gm = {}; export function glove(c) { const g = new THREE.Group(), m = gm[c] ??= [new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 }), new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: .7 })], add = (q, k) => { const o = new THREE.Mesh(q, m[k]); o.castShadow = true; g.add(o); }; add(new THREE.SphereGeometry(1, 24, 18).scale(.098, .07, .074).translate(.082, .012, 0), 0); add(new THREE.SphereGeometry(1, 16, 12).scale(.05, .03, .028).translate(.05, .03, .066), 0); add(new THREE.CylinderGeometry(.05, .046, .1, 20).rotateZ(Math.PI / 2).translate(-.02, 0, 0), 0); add(new THREE.CylinderGeometry(.0515, .0505, .035, 20).rotateZ(Math.PI / 2).translate(-.055, 0, 0), 1); return g; }
// Mehr Fülle im Haar: Oberkopf und Hinterkopf rücken weich nach außen, Gesicht und Nacken bleiben. Werte in Metern: [oben, hinten, seitlich]
const FUELLE = { Business_Female_03: [.022, .02, .009, [.062, .027, .017]] };
// Strähnen für die aufgesetzten Haarflächen: laufen vom Scheitel nach unten, mit hellen und dunklen Partien und mattem Glanz
function straehnen(m, farbe, haut) {
  const o = m.clone(); o.onBeforeCompile = s => { s.uniforms.cS = { value: new THREE.Color(...farbe) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS;varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vS;uniform vec3 cS;float sH,wH;float sh1(float n){return fract(sin(n*127.1)*43758.5453);}float sn1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(sh1(i),sh1(i+1.),f);}`).replace('#include <map_fragment>', `#include <map_fragment>
      { float a=atan(vS.x,vS.z+.02)+vS.y*.9+sin(vS.y*38.)*.02,b=a+6.; sH=sn1(b*9.)*.45+sn1(b*34.+vS.y*3.)*.33+sn1(b*110.)*.22; wH=${haut ? 'max(smoothstep(-.02,.015,vS.z),smoothstep(.03,.05,vS.y))*(1.-smoothstep(.07,.15,dot(diffuseColor.rgb,vec3(.3,.59,.11))))' : '1.'}; diffuseColor.rgb=mix(diffuseColor.rgb,cS*(.3+1.1*sH*sH+.4*sH)*mix(.65,1.05,smoothstep(-.12,.1,vS.y)),wH); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.95,.62,sH),wH);'); }; o.customProgramCacheKey = () => 'straehnen' + !!haut; return o;
}
function volumen(s, [oben, hinten, seite, farbe]) {
  s.updateMatrixWorld(true); let head; s.traverse(o => { if (o.name === 'Bip01_Head') head ??= o; }); const c = new V().setFromMatrixPosition(head.matrixWorld), v = new V(), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; c.y += .075;
  s.traverse(o => { if (!o.isSkinnedMesh || !['head', 'opacity'].includes(o.userData.part)) return; const g = o.geometry = o.geometry.clone(), a = g.attributes.position, q = new Float32Array(a.count * 3), H = new Float32Array(a.count * 3), K = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(k => o.applyBoneTransform(0, new V(...k)).applyMatrix4(o.matrixWorld)), inv = new THREE.Matrix4().makeBasis(K[1].sub(K[0]), K[2].sub(K[0]), K[3].sub(K[0])).setPosition(K[0]).invert();
    for (let i = 0; i < a.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const x = v.x - c.x, y = v.y - c.y, z = c.z - v.z, l = Math.hypot(x, y, z) || 1; H.set([x, y, z], i * 3); const innen = ss(.05, .085, l); v.y += oben * ss(.045, .115, y) * innen * (.55 + .45 * ss(-.08, .02, z)); v.z -= hinten * ss(.0, .09, z) * ss(-.1, -.02, y) * innen; v.x += Math.sign(x) * seite * ss(.045, .075, Math.abs(x)) * ss(-.02, .05, z) * ss(-.08, .0, y); v.applyMatrix4(inv).toArray(q, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('aS', new THREE.BufferAttribute(H, 3)); o.material = straehnen(o.material, farbe, o.userData.part === 'head'); });
}
// Frisur unter den Helm drücken: Kopfpunkte oberhalb der Krempe, die durch die Schale ragen, rücken nach innen
export function helmed(id) {
  const to = id + '_Helm'; if (proto[to]) return to; const s = clone(proto[id]); s.updateMatrixWorld(true); let head; s.traverse(o => { if (o.name === 'Bip01_Head') head ??= o; }); const H = HATS[HELMET].attributes.position, P = [], v = new V(); for (let i = 0; i < H.count; i++) P.push(new V().fromBufferAttribute(H, i).multiplyScalar(1.03).applyMatrix4(head.matrixWorld));
  const ys = P.map(p => p.y), top = Math.max(...ys), low = Math.min(...ys), rim = low + (top - low) * .3, S = P.filter(p => p.y > rim), mm = k => [Math.min(...S.map(p => p[k])), Math.max(...S.map(p => p[k]))], [x0, x1] = mm('x'), [z0, z1] = mm('z'), c = new V((x0 + x1) / 2, rim, (z0 + z1) / 2), r = new V((x1 - x0) / 2, top - rim, (z1 - z0) / 2);
  s.traverse(o => { if (!o.isSkinnedMesh || o.userData.part === 'body' || o.userData.part === 'neck') return; const g = o.geometry = o.geometry.clone(), a = g.attributes.position, q = new Float32Array(a.count * 3), K = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(k => o.applyBoneTransform(0, new V(...k)).applyMatrix4(o.matrixWorld)), inv = new THREE.Matrix4().makeBasis(K[1].sub(K[0]), K[2].sub(K[0]), K[3].sub(K[0])).setPosition(K[0]).invert(); for (let i = 0; i < a.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const y = v.y - (rim - .035); if (y > 0) { const e = d.set((v.x - c.x) / r.x, Math.max(0, v.y - c.y) / r.y, (v.z - c.z) / r.z), l = e.length(), k = l > .9 ? .9 / l : 1, w = Math.min(1, y / .03), m = 1 + (k - 1) * w; v.x = c.x + (v.x - c.x) * m; v.z = c.z + (v.z - c.z) * m; if (v.y > c.y) v.y = c.y + (v.y - c.y) * m; } v.applyMatrix4(inv).toArray(q, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(q, 3)); });
  proto[to] = s; return to;
}
const T0 = .6; // Überblendung am Schleifenende langer Clips
const acc = new Float32Array(64 * 4), pos = new Float32Array(3);
let UPPER = []; // Knochen des Oberkörpers: Kampfhaltung läuft auch im Gehen
function addFrame(c, t, w, wd = w) {
  const nb = LIB.nb, f = clamp(t / c.dur, 0, 1) * (c.n - 1), i = Math.min(c.n - 2, f | 0), k = f - i, R = c.rot, a = i * nb * 4, b = a + nb * 4;
  for (let j = 0; j < nb * 4; j += 4) {
    const W0 = UPPER[j >> 2] ? w : wd; if (W0 < .002) continue; const wa = W0 * (1 - k) / 32767, wb = W0 * k / 32767; let x = R[a + j], y = R[a + j + 1], z = R[a + j + 2], q = R[a + j + 3]; const X = R[b + j], Y = R[b + j + 1], Z = R[b + j + 2], W = R[b + j + 3], s = x * X + y * Y + z * Z + q * W < 0 ? -wb : wb;
    x = x * wa + X * s; y = y * wa + Y * s; z = z * wa + Z * s; q = q * wa + W * s;
    const g = acc[j] * x + acc[j + 1] * y + acc[j + 2] * z + acc[j + 3] * q < 0 ? -1 : 1; acc[j] += x * g; acc[j + 1] += y * g; acc[j + 2] += z * g; acc[j + 3] += q * g;
  }
  for (let j = 0; j < 3; j++) pos[j] += wd * (c.pos[i * 3 + j] * (1 - k) + c.pos[i * 3 + 3 + j] * k);
}
function addClip(c, t, w, wd = w) {
  if (w < .004 && wd < .004) return; if (c.loco) return addFrame(c, ((t % c.dur) + c.dur) % c.dur, w, wd); if (c.once) return addFrame(c, t, w, wd);
  const L = c.dur - T0, u = t % L, over = u - (L - T0); if (over > 0) { const k = over / T0; addFrame(c, u + T0, w * (1 - k), wd * (1 - k)); addFrame(c, over, w * k, wd * k); } else addFrame(c, u + T0, w, wd);
}
const q1 = new Q(), q2 = new Q(), q3 = new Q(), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), UP = new V(0, 1, 0);
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
const LOCO = { m: ['m_idle_neutral_01', 'm_walk_neutral', 'm_run_neutral_01', 'm_run_fast_01'], f: ['f_idle_neutral_01', 'f_walk_neutral', 'f_run_neutral_01', 'm_run_fast_01'] }, GANG = { m: ['m_walk_neutral', 'm_walk_neutral', 'm_walk_neutral_01', 'm_walk_stroll_01', 'm_walk_fast_01'], f: ['f_walk_neutral', 'f_walk_neutral', 'f_walk_neutral_01'] };

const h1 = new V(), M4 = new THREE.Matrix4(), GX = new V(), GY = new V(), GZ = new V();
// Smartphone: gerundetes Gehäuse, leuchtender Bildschirm (+z), Kamerablock hinten. Maße in Metern
const PHONE = (() => {
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const ex = (w, h, r, d, z, x = 0, y = 0) => new THREE.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: false, curveSegments: 5 }).translate(x, y, z), mt = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .3, metalness: .45, ...o });
  return [[ex(.072, .15, .01, .008, -.004), mt(0x17181c)], [new THREE.ShapeGeometry(rr(.067, .145, .008), 5).translate(0, 0, .0043), mt(0x0b1a2a, { emissive: 0x8fc0e8, emissiveIntensity: .55, roughness: .15 })], [ex(.026, .03, .006, .002, -.006, .019, .054), mt(0x2c2e35)]];
})();
// Griff im Raum der Hand (x Finger, z Daumen, y Handfläche): Das Gerät liegt schräg über der Hand, die Finger greifen um die Kante
const GRIP = { a: .87, x: .1, y: .021, z: .012, f: [[.02, .3, 1.15], [.05, .85, .75], [.08, 1.05, .65], [.1, 1.05, .6]], t: [[-.1, .9, .4], [-.4, .9, .28], [-.75, .65, -.05]] };
// Anschlag: x Fingerrichtung und y Handfläche im Raum der Waffe, p Griffmitte im Raum der Hand, f Finger ab Zeigefinger, t Daumen
const ANSCHLAG = {
  R: { x: [0, -.12, -1], y: [-1, 0, 0], p: [.078, .036, 0], f: [[.25, .45, .3], [1.1, 1.45, .8], [1.1, 1.45, .8], [1.1, 1.45, .8]], t: [[.55, .55, .6], [.85, .45, .25], [.95, .3, .1]] },
  L: { x: [.2, -.42, -1], y: [1, 0, .2], p: [.066, .056, -.01], f: [[1.02, 1.25, .75], [1.02, 1.25, .75], [1.02, 1.25, .75], [1.05, 1.25, .75]], t: [[.7, .3, .6], [.95, .1, .2], [1, .05, .05]] },
  S: { x: [0, -.1, -1], y: [-1, 0, 0], p: [.082, .034, 0], f: [[.85, 1.4, .8], [.9, 1.4, .8], [.95, 1.4, .8], [1, 1.4, .8]], t: [[.3, .5, .8], [.5, .55, .6], [.6, .5, .4]] },
};
const NIL = { x: 0, z: 0 };
const GESICHT = ['MJaw', 'MBottomLip', 'MUpperLip', 'LMouthCorner', 'RMouthCorner', 'LCheek', 'RCheek', 'LInnerEyebrow', 'RInnerEyebrow', 'LOuterEyebrow', 'ROuterEyebrow', 'MMiddleEyebrow', 'LEyeBlinkTop', 'REyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkBottom'], LID = .011;
// Wirkung je Schlag: Brust nach hinten, Drehung, Nacken, Kopf, Arme
const HIEB = { jab: [-.26, .16, .42, .16, .18], cross: [-.3, .46, .26, .1, .34], upper: [-.44, .1, .62, .34, .5], eisen: [-.36, .5, .3, .14, .4] };
export class Rig {
  constructor(id, scale = 1, v = null, breit = 1) {
    this.id = id; this.v = v; this.civ = !!v; this.f = id.includes('Female'); this.root = new THREE.Group(); this.body = clone(proto[id]); this.body.rotation.y = Math.PI; this.root.add(this.body); this.root.scale.set(scale * breit, scale, scale * breit);
    this.map = {}; this.body.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) this.map[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; if (o.userData.part !== 'body') (this.headMeshes ??= []).push(o); } else if (o.userData.part === 'neck') (this.headMeshes ??= []).push(o); });
    const [l, k] = teile(id); if (v?.t || v?.b || v?.h || v && l !== k) this.body.traverse(o => { const p = o.userData.part; if (o.isMesh && (p === 'body' || p === 'head' || p === 'opacity')) o.material = faerbe(o.material, p, l, k, v); });
    this.list = LIB.bones.map(n => this.map[n]); this.hip = this.list[LIB.bones.indexOf('Bip01')]; this.k = this.hip.position.y / .898;
    this.t = Math.random() * 20; this.ph = Math.random(); this.w = [1, 0, 0, 0]; this.act = null; this.aw = 0; this.look = null; this.ly = 0; this.lp = 0; this.lean = 0; this.leanF = 0; this.arm = [0, 0]; this.crouch = 0; this.skip = 0; this.sw = 0; this.gw = 0; this.sh = null; this.jolt = 0; this.js = 1; if (id === 'Katja') this.braut(); SCHMUCK[id]?.(this);
  }
  b(n) { return this.map[n]; }
  // Clip nach Namen, je nach Körper, und die Dauer eines Durchlaufs
  clip(n) { const c = LIB.clips[(this.f ? 'f' : 'm') + n] || LIB.clips[n] || LIB.clips['m' + n]; return Object.assign(c, { lauf: c.loco ? c.dur : c.dur - T0 }); }
  // Brautkleid: weiter Rock mit Falten und Schleppe, Schleier am Kopf
  braut() {
    const N = 72, pts = [[.135, 1.04], [.175, .97], [.225, .84], [.3, .55], [.38, .25], [.44, .03], [.445, .01]], pos = [], ix = []; pts.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, k = j / 6, f = 1 + Math.sin(a * 13 + j * .2) * .045 * k + Math.sin(a * 29) * .015 * k, hin = Math.max(0, Math.cos(a)) ** 2 * k * k * .42; pos.push(Math.sin(a) * r * f, y, Math.cos(a) * r * f * .92 + hin); if (j && i) { const q = j * (N + 1) + i, o = q - N - 1; ix.push(o - 1, q - 1, q, o - 1, q, o); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); this.rock = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xe8e3da, roughness: .62, sheen: .6, sheenRoughness: .4, side: THREE.DoubleSide })); this.rock.castShadow = this.rock.receiveShadow = true; this.root.add(this.rock); this.rh = this.hip.position.y;
    this.root.updateMatrixWorld(true); const h = this.b('Bip01_Head'), c = new V().setFromMatrixPosition(h.matrixWorld), S = new THREE.PlaneGeometry(1, 1, 24, 12), p = S.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = .5 - p.getY(i), a = u * 1.75, r = .098 + t * .13 + Math.sin(u * 22) * .012 * t; p.setXYZ(i, Math.sin(a) * r, .185 - t * .78 - u * u * .05 * (1 - t), Math.cos(a) * r + .02 + t * .05); } S.translate(c.x, c.y, c.z); S.applyMatrix4(h.matrixWorld.clone().invert()); S.computeVertexNormals();
    const s = new THREE.Mesh(S, new THREE.MeshBasicMaterial({ color: 0xa8a39a, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); s.renderOrder = 6; s.name = 'schleier'; h.add(s); (this.headMeshes ??= []).push(s);
  }
  hat(c) { const g = HATS[this.id] || HATS[HELMET]; if (c == null || !g) return; const o = new THREE.Mesh(g, hatM[c] ??= new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).multiplyScalar(.78), roughness: .5, clearcoat: .35, clearcoatRoughness: .3, side: THREE.DoubleSide })); if (!HATS[this.id]) o.scale.setScalar(1.03); o.castShadow = o.receiveShadow = true; this.b('Bip01_Head').add(o); (this.headMeshes ??= []).push(o); }
  write(list) {
    acc.fill(0); pos.fill(0); for (const [cl, t, w, wd] of list) addClip(cl, t, w, wd);
    for (let i = 0; i < LIB.nb; i++) { const o = this.list[i]; if (!o) continue; const j = i * 4, l = 1 / (Math.hypot(acc[j], acc[j + 1], acc[j + 2], acc[j + 3]) || 1); o.quaternion.set(acc[j] * l, acc[j + 1] * l, acc[j + 2] * l, acc[j + 3] * l); }
    this.hip.position.set(pos[0] * this.k, pos[1] * this.k, pos[2] * this.k); this.nachzug(); if (this.rock) { this.rock.position.set(-this.hip.position.x, 0, -this.hip.position.z); this.rock.scale.y = Math.max(.3, this.hip.position.y / this.rh); }
  }
  // Wechselt die Bewegung, läuft sie aus der letzten Haltung weiter: Der Abstand zur neuen Haltung wird gemerkt und klingt in .22 s ab
  nachzug() {
    const n = LIB.nb, Z = this.zug ??= { q: new Float32Array(n * 4), o: new Float32Array(n * 4), p: new V(), op: new V(), t: 9, da: 0 };
    if (this.knick && Z.da) { for (let i = 0; i < n; i++) { const o = this.list[i]; if (!o) continue; q1.fromArray(Z.q, i * 4); q2.copy(o.quaternion).invert(); q1.multiply(q2); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q1.toArray(Z.o, i * 4); } Z.op.copy(Z.p).sub(this.hip.position); Z.t = 0; } this.knick = 0;
    const u = Z.t / (this.kd || .22); if (u < 1) { const w = 1 - u * u * (3 - 2 * u); for (let i = 0; i < n; i++) { const o = this.list[i]; if (o) o.quaternion.premultiply(q2.identity().slerp(q1.fromArray(Z.o, i * 4), w)); } this.hip.position.addScaledVector(Z.op, w); }
    for (let i = 0; i < n; i++) this.list[i]?.quaternion.toArray(Z.q, i * 4); Z.p.copy(this.hip.position); Z.da = 1;
  }
  // s: { speed, back, act (Clipname), crouch 0..1, look {x,y,z}, near }
  update(dt, s) {
    const C = LIB.clips, L = this.loco ??= LOCO[this.f ? 'f' : 'm'].map((n, i) => { const G = GANG[this.f ? 'f' : 'm']; return C[i === 1 && this.gang ? G[this.gang * G.length | 0] : n]; }), dreh = Math.abs(s.turn || 0), sp = Math.max(0, s.speed, dreh > 1.1 && !s.shot && !/_sit_/.test(s.act || '') ? Math.min(.5, dreh * .14) : 0), V0 = [0, 1.35, 2.85, 5.6]; this.t += dt; if (this.zug) this.zug.t += dt; // Wer sich auf der Stelle dreht, setzt die Füße um
    const g = [0, 0, 0, 0]; if (sp < .08) g[0] = 1; else if (sp < .7) { g[1] = clamp(sp / .7, 0, 1); g[0] = 1 - g[1]; } else if (sp <= V0[1] * 1.35) g[1] = 1; else if (sp <= V0[2]) { g[2] = (sp - V0[1] * 1.35) / (V0[2] - V0[1] * 1.35); g[1] = 1 - g[2]; } else { g[3] = clamp((sp - V0[2]) / (V0[3] - V0[2]), 0, 1); g[2] = 1 - g[3]; }
    let rate = 0, wl = 0; for (let i = 0; i < 4; i++) { this.w[i] = damp(this.w[i], g[i], 11, dt); if (i) { rate += this.w[i] * (sp / Math.max(.4, L[i].speed)) / L[i].dur; wl += this.w[i]; } }
    if (wl > .02) { this.ph += clamp(rate / wl, .35, 2.4) * dt * (s.back ? -1 : 1); this.ph -= Math.floor(this.ph); }
    const want = s.act && /take_picture/.test(s.act) ? '_idle_neutral_01' : s.act, actClip = want && C[(this.f ? 'f' : 'm') + want] || want && C[want]; if (actClip && actClip !== this.act) { if (this.act && this.aw > .05) { this.knick = 1; this.kd = .34; } this.act = actClip; }
    this.aw = damp(this.aw, actClip && actClip === this.act ? 1 : 0, 7, dt); if (!actClip && this.aw < .01) this.act = null; this.mw = damp(this.mw || 0, clamp((sp - .2) / .4, 0, 1), 10, dt); this.crouch = damp(this.crouch, s.crouch || 0, 9, dt);
    if (s.shot) { if (this.sh && this.sw > .05 && (s.shot.k !== this.sh.k || s.shot.t < this.sh.t - .05)) { this.knick = 1; this.kd = s.shot.full ? .2 : .14; } this.sh = s.shot; this.sf = s.shot.full; } this.sw = damp(this.sw, s.shot ? 1 : 0, s.shot ? 26 : 10, dt); this.gw = damp(this.gw, s.guard ? 1 : 0, 9, dt); this.jolt *= Math.exp(-9 * dt);
    if (s.lod && (this.skip = (this.skip + 1) % s.lod)) return;
    // Wer geht, behält den Gang in den Beinen: Gesten wirken dann nur im Oberkörper, reine Standposen gar nicht
    const up = this.aw * (this.act && /_idle_|_sit_/.test(this.act.name) ? 1 - this.mw : 1), low = this.aw * (1 - this.mw), cr = 1 - this.crouch, list = []; for (let i = 0; i < 4; i++) list.push([L[i], i ? (this.ph + L[i].phase) * L[i].dur : this.t, this.w[i] * cr * (1 - up), this.w[i] * cr * (1 - low)]);
    if (this.act) list.push([this.act, this.t, up * cr, low * cr]); if (this.crouch > .01) list.push([C[(this.f ? 'f' : 'm') + '_crouch_idle'], this.t, this.crouch]);
    // Kampf: Schlag und Deckung oben immer, unten nur im Stand. Stürze übernehmen den ganzen Körper
    if (this.sw > .01 || this.gw > .01) {
      const still = 1 - clamp(sp / .7, 0, 1), sD = this.sf ? 1 : still, gU = this.gw * (1 - this.sw), gD = this.gw * still * (1 - this.sw * sD); for (const q of list) { q[3] = (q[3] ?? q[2]) * (1 - this.gw * still) * (1 - this.sw * sD); q[2] *= (1 - this.gw) * (1 - this.sw); }
      const G = C.c_guard, u = (this.t * .55 % 2 + 2) % 2; list.push([G, G.dur * (u > 1 ? 2 - u : u), gU, gD]); if (this.sh) list.push([C['c_' + this.sh.k], this.sh.t, this.sw, this.sw * sD]);
    }
    this.write(list); this.body.position.y = 0; if (this.act && this.aw > .02 && this.act.name.includes('_sit_')) this.sit(low);
    const pic = s.act && /take_picture/.test(s.act), tel = s.act && /cell_phone/.test(s.act); this.pw = damp(this.pw || 0, pic ? 1 : 0, 8, dt); const hold = this.pw > .02 || tel; if (this.phone) this.phone.visible = hold; if (!s.near && !hold && !s.push && !this.st?.w) return;
    this.root.updateMatrixWorld(true);
    // Neigung des Oberkörpers (Beschleunigen, Kurven, Taumeln)
    if (Math.abs(this.lean) + Math.abs(this.leanF) > .01) { this.bend('Bip01_Spine', this.leanF, this.lean); }
    // Rennen: Brust aufrichten, Schultern senken, Blick geradeaus statt Buckel
    const run = (this.w[2] + this.w[3]) * (1 - up) * (1 - this.crouch) * (1 - this.sw); if (run > .03) { this.bend('Bip01_Spine', -.02 * run, 0); this.bend('Bip01_Spine1', -.08 * run, 0); this.bend('Bip01_Spine2', -.07 * run, 0); this.bend('Bip01_L_Clavicle', 0, -.2 * run); this.bend('Bip01_R_Clavicle', 0, .2 * run); this.bend('Bip01_Neck', -.1 * run, 0); this.bend('Bip01_Head', .1 * run, 0); }
    // Treffer: Kopf und Brust schnellen kurz zurück
    if (this.jolt > .02) {
      const j = Math.sin(Math.min(1, (1 - this.jolt) * 5) * Math.PI / 2) * this.jolt * (this.jf || 1), [sp1, dr, nk, kopf, arm] = HIEB[this.jk] || HIEB.jab; this.bend('Bip01_Spine1', sp1 * j, .1 * j * this.js); this.turn('Bip01_Spine2', dr * j * this.js, 0); this.turn('Bip01_Neck', dr * 1.4 * j * this.js, nk * j); this.turn('Bip01_Head', dr * .5 * j * this.js, kopf * j); for (const q of ['L', 'R']) this.bend(`Bip01_${q}_UpperArm`, -arm * j, (q === 'L' ? -1 : 1) * arm * j);
    }
    if (s.push || this.st?.w) this.stumble(dt, !!s.push, s.push || NIL, s.vel || NIL);
    // Blick
    let ty = 0, tp = 0; if (s.look) { const h = this.b('Bip01_Head'); a.setFromMatrixPosition(h.matrixWorld); const dx = s.look.x - a.x, dy = s.look.y - a.y, dz = s.look.z - a.z; ty = angDiff(Math.atan2(-dx, -dz), this.root.rotation.y); if (Math.abs(ty) > 1.75) ty = 0; else { ty = clamp(ty, -1.15, 1.15); tp = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.6, .5); } }
    this.ly = damp(this.ly, ty, 6, dt); this.lp = damp(this.lp, tp, 6, dt);
    if (Math.abs(this.ly) + Math.abs(this.lp) > .02) { this.turn('Bip01_Spine2', this.ly * .22, 0); this.turn('Bip01_Neck', this.ly * .33, this.lp * .4); this.turn('Bip01_Head', this.ly * .45, this.lp * .6); }
    if (hold) this.holdPhone(tel);
  }
  // Smartphone: liegt fest in einer Hand, die Finger umschließen es. Beim Foto und beim Tippen führt die Hand es vor die Augen
  holdPhone(tel) {
    const talk = tel && /talk/.test(this.act?.name || ''), w = tel ? 1 : this.pw; let H = 'R';
    if (talk) { a.setFromMatrixPosition(this.b('Bip01_L_Hand').matrixWorld); b.setFromMatrixPosition(this.b('Bip01_R_Hand').matrixWorld); if (a.y > b.y) H = 'L'; }
    const hand = this.b(`Bip01_${H}_Hand`), m = H === 'R' ? 1 : -1, G = GRIP, c0 = Math.cos(G.a), s1 = Math.sin(G.a);
    if (!this.phone) { this.phone = new THREE.Group(); for (const [g, mt] of PHONE) { const o = new THREE.Mesh(g, mt); o.castShadow = true; this.phone.add(o); } }
    if (this.phone.parent !== hand) hand.add(this.phone); this.phone.visible = w > .45;
    // Gerät im Handraum: GX rechte Kante, GY oben, GZ Bildschirm
    const zs = Math.sign(this.b(`Bip01_${H}_Finger1`).position.z - this.b(`Bip01_${H}_Finger4`).position.z) || 1, ys = zs * m; GY.set(c0, 0, s1 * zs); GX.set(-s1 * m, 0, c0 * zs * m); GZ.crossVectors(GX, GY); this.phone.quaternion.setFromRotationMatrix(M4.makeBasis(GX, GY, GZ)); this.phone.position.set(G.x, G.y * ys, G.z * zs);
    if (!talk) {
      const y = this.root.rotation.y, k = this.k * this.root.scale.y, P = this.root.position, [f, sd, h, tilt] = tel ? [.3, .07, 1.2, .85] : this.heb ? [.3, this.heb[1], 1.5 + this.heb[0], .1] : [.4, .05, 1.5, .1], fx = -Math.sin(y), fz = -Math.cos(y);
      // Zielhaltung: Bildschirm zur Figur, oben leicht nach vorn gekippt
      const X = new V(-fz, 0, fx), Y = new V(fx * Math.sin(tilt), Math.cos(tilt), fz * Math.sin(tilt)), Z = new V().crossVectors(X, Y), want = new Q().setFromRotationMatrix(M4.makeBasis(X, Y, Z)).multiply(this.phone.quaternion.clone().invert());
      h1.set(P.x + fx * f * k + X.x * sd * k, P.y + h * k, P.z + fz * f * k + X.z * sd * k).sub(new V().copy(this.phone.position).multiplyScalar(this.root.scale.x).applyQuaternion(want));
      this.reach(H, h1, w, .55); hand.parent.getWorldQuaternion(q3); hand.quaternion.slerp(q3.invert().multiply(want), w); hand.updateMatrixWorld(true);
    }
    for (let i = 0; i < 4; i++) ['', '1', '2'].forEach((j, n) => { const o = this.b(`Bip01_${H}_Finger${i + 1}${j}`); if (o) o.quaternion.slerp(q1.setFromAxisAngle(a.set(0, 0, 1), G.f[i][n] * ys), w); });
    // Daumen: Glied für Glied an die Kante gelegt, beim Tippen in Bewegung
    const tap = tel && !talk ? Math.max(0, Math.sin(this.t * 9)) * (Math.sin(this.t * 1.7) > -.3 ? .22 : 0) : 0, inv = new Q(); ['0', '01', '02'].forEach((j, n) => { const o = this.b(`Bip01_${H}_Finger${j}`), [r, u, p] = G.t[n]; if (!o) return; d.set(0, 0, 0).addScaledVector(GX, r * m).addScaledVector(GY, u).addScaledVector(GZ, p + (tel && !talk ? .12 + (n ? tap : 0) : 0)).normalize(); a.set(1, 0, 0).applyQuaternion(o.quaternion); d.applyQuaternion(inv); q1.setFromUnitVectors(a, d); q2.copy(o.quaternion).premultiply(q1); o.quaternion.slerp(q2, w); inv.premultiply(q3.copy(o.quaternion).invert()); });
    hand.updateMatrixWorld(true);
  }
  // Der Sitz-Clip ist für einen höheren Stuhl: Becken auf die Sitzfläche absenken (39,5 cm), Füße bleiben am Boden
  sit(w) {
    const L = ['L', 'R'], n = (s, k) => this.b(`Bip01_${s}_${k}`); this.root.updateMatrixWorld(true); const F = L.map(s => [new V().setFromMatrixPosition(n(s, 'Foot').matrixWorld), n(s, 'Foot').getWorldQuaternion(new Q())]);
    this.body.position.y = -Math.max(0, (this.f ? .48 : .45) - .395 / this.root.scale.x) * w; this.root.updateMatrixWorld(true);
    L.forEach((s, i) => this.leg(s, F[i][0], F[i][1]));
  }
  // Bein-IK: Knöchel zum Ziel, der Fuß behält seine Drehung
  leg(s, to, fq) {
    const n = k => this.b(`Bip01_${s}_${k}`), S = n('Thigh'), E = n('Calf'), H = n('Foot'); a.setFromMatrixPosition(S.matrixWorld); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); d.copy(to).sub(a); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .995); d.normalize(); e.copy(b).sub(a); e.addScaledVector(d, -e.dot(d)).normalize();
    const co = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), el = d.clone().multiplyScalar(co).addScaledVector(e, Math.sqrt(1 - co * co)), goal = a.clone().addScaledVector(d, D);
    this.world(S, q1.setFromUnitVectors(b.clone().sub(a).normalize(), el)); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); this.world(E, q1.setFromUnitVectors(c.sub(b).normalize(), goal.sub(b).normalize())); H.parent.getWorldQuaternion(q3); H.quaternion.copy(q3.invert().multiply(fq)); H.updateMatrixWorld(true);
  }
  // Stolpern nach einem Stoß: Ein Fuß bleibt stehen, der andere fängt den Körper in Stoßrichtung ab, dann wechseln sie.
  // K: Rückstoß { x, z }, V: eigene Bewegung { x, z } in m/s
  stumble(dt, on, K, W) {
    const P = this.root.position, T = this.st ??= { w: 0, f: null }, kn = Math.hypot(K.x, K.z); if (!on && T.w < .02) { T.f = null; T.w = 0; return; } const L = ['L', 'R'], y = this.root.rotation.y, rx = Math.cos(y), rz = -Math.sin(y); this.root.updateMatrixWorld(true);
    const A = L.map(s => { const o = this.b(`Bip01_${s}_Foot`); return [new V().setFromMatrixPosition(o.matrixWorld), o.getWorldQuaternion(new Q())]; }); if (!T.f || T.f.some(f => Math.hypot(f.x - P.x, f.z - P.z) > 1.1)) { T.f = A.map(f => ({ x: f[0].x, z: f[0].z })); T.i = -1; T.w = 1; T.n = T.dip = 0; }
    T.w = on ? Math.min(1, T.w + dt * 14) : damp(T.w, 0, 13, dt); if (kn > .3) { T.dx = K.x / kn; T.dz = K.z / kn; }
    // Neuer Schritt: der Fuß, der am weitesten zurückhängt. Er landet dort, wo der Körper gleich sein wird
    const D = .15, side = i => i ? .14 : -.14, land = (i, t) => { const g = (1 - Math.exp(-5.5 * t)) / 5.5, c = Math.min(.24, kn * .08); return { x: P.x + K.x * g + W.x * t + rx * side(i) + T.dx * c, z: P.z + K.z * g + W.z * t + rz * side(i) + T.dz * c }; };
    if (T.i < 0 && on) { const lag = L.map((_, i) => { const q = land(i, 0), f = T.f[i]; return Math.hypot(q.x - f.x, q.z - f.z); }), i = lag[1] > lag[0] ? 1 : 0; if (lag[i] > .13 || !T.n && kn > 1) { T.i = i; T.t = 0; T.a = { ...T.f[i] }; T.n++; } }
    let up = 0; if (T.i >= 0) { const f = T.f[T.i]; T.t = Math.min(1, T.t + dt / D); const u = T.t * T.t * (3 - 2 * T.t), q = land(T.i, D * (1 - T.t)); f.x = T.a.x + (q.x - T.a.x) * u; f.z = T.a.z + (q.z - T.a.z) * u; up = Math.sin(T.t * Math.PI) * .11; f.y = up; if (T.t >= 1) { T.i = -1; f.y = 0; } }
    const w = T.w, F = -(T.dx * Math.sin(y) + T.dz * Math.cos(y)), S = T.dx * rx + T.dz * rz, m = Math.min(1, kn / 2.6) * w; T.m = damp(T.m || 0, m, 16, dt);
    // Der Oberkörper kippt in Stoßrichtung nach, die Arme gehen zum Ausgleich auseinander. Die Beine hängen an der Wirbelsäule und kommen deshalb danach
    this.bend('Bip01_Spine', F * .2 * T.m, -S * .22 * T.m); this.bend('Bip01_Spine1', F * .12 * T.m, 0); for (const s of L) this.bend(`Bip01_${s}_UpperArm`, .25 * T.m, (s === 'L' ? -1 : 1) * .55 * T.m);
    // Wie tief muss das Becken, damit beide Füße am Boden bleiben?
    let dip = .04; L.forEach((s, i) => { a.setFromMatrixPosition(this.b(`Bip01_${s}_Thigh`).matrixWorld); b.setFromMatrixPosition(this.b(`Bip01_${s}_Calf`).matrixWorld); c.setFromMatrixPosition(this.b(`Bip01_${s}_Foot`).matrixWorld); const f = T.f[i], l = (a.distanceTo(b) + b.distanceTo(c)) * .985, h = Math.hypot(f.x - a.x, f.z - a.z); dip = Math.max(dip, a.y - A[i][0].y - (f.y || 0) - Math.sqrt(Math.max(.25, l * l - h * h))); }); T.dip = damp(T.dip || 0, Math.min(.17, dip), 22, dt);
    this.body.position.y -= T.dip * w; this.root.updateMatrixWorld(true);
    L.forEach((s, i) => { const f = T.f[i]; this.leg(s, h1.set(f.x, A[i][0].y + (f.y || 0), f.z).lerp(A[i][0], 1 - w), A[i][1]); });
  }
  // Faust um einen Henkel. Liefert den Punkt, an dem er in den Fingern liegt
  hook(H, out) {
    if (H === 'R' && this.phone?.visible) return this.grip(H, out); const zs = H === 'R' ? 1 : -1, ys = 1; // Handfläche liegt bei beiden Händen auf +y
    for (let i = 0; i < 4; i++) ['', '1', '2'].forEach((j, n) => this.b(`Bip01_${H}_Finger${i + 1}${j}`)?.quaternion.setFromAxisAngle(a.set(0, 0, 1), [.75, 1.55, 1.1][n] * ys));
    const T = [[.75, .6, .25], [.75, .35, -.55], [.35, .2, -.9]], inv = new Q(); ['0', '01', '02'].forEach((j, n) => { const o = this.b(`Bip01_${H}_Finger${j}`); d.set(T[n][0], T[n][1], T[n][2] * zs).normalize().applyQuaternion(inv); a.set(1, 0, 0).applyQuaternion(o.quaternion); o.quaternion.premultiply(q1.setFromUnitVectors(a, d)); inv.premultiply(q3.copy(o.quaternion).invert()); });
    this.b(`Bip01_${H}_Hand`).updateMatrixWorld(true); return this.grip(H, out);
  }
  // Waffe im Anschlag: Die rechte Hand umschließt den Griff mit dem Zeigefinger am Bügel, die linke legt sich von vorn über ihre Finger. o hat den Ursprung in der Griffmitte
  waffe(o, ziel, yaw, w, zwei) {
    const g = new Q().setFromAxisAngle(UP, yaw), s = this.root.scale.x, hand = (H, X, Y, p, zu) => { const h = this.b(`Bip01_${H}_Hand`); GX.set(...X).normalize(); GY.set(...Y).addScaledVector(GX, -GX.dot(d.set(...Y))).normalize(); GZ.crossVectors(GX, GY); const q = g.clone().multiply(new Q().setFromRotationMatrix(M4.makeBasis(GX, GY, GZ))), t = new V(...p).multiplyScalar(s).applyQuaternion(q); this.reach(H, zu.clone().sub(t), w, .3); h.parent.getWorldQuaternion(q3); h.quaternion.slerp(q3.invert().multiply(q), w); h.updateMatrixWorld(true); return t.add(new V().setFromMatrixPosition(h.matrixWorld)); };
    const finger = (H, F, T) => { const zs = H === 'R' ? 1 : -1, inv = new Q(); F.forEach((f, i) => ['', '1', '2'].forEach((j, n) => this.b(`Bip01_${H}_Finger${i + 1}${j}`)?.quaternion.slerp(q1.setFromAxisAngle(a.set(0, 0, 1), f[n]), w))); ['0', '01', '02'].forEach((j, n) => { const k = this.b(`Bip01_${H}_Finger${j}`); d.set(T[n][0], T[n][1], T[n][2] * zs).normalize().applyQuaternion(inv); a.set(1, 0, 0).applyQuaternion(k.quaternion); q2.copy(k.quaternion).premultiply(q1.setFromUnitVectors(a, d)); k.quaternion.slerp(q2, w); inv.premultiply(q3.copy(k.quaternion).invert()); }); this.b(`Bip01_${H}_Hand`).updateMatrixWorld(true); };
    const G = ANSCHLAG, R = zwei ? G.R : G.S; o.position.copy(hand('R', R.x, R.y, R.p, ziel)); o.quaternion.copy(g); finger('R', R.f, R.t); if (zwei) { hand('L', G.L.x, G.L.y, G.L.p, o.position); finger('L', G.L.f, G.L.t); }
  }
  grip(H, out) { const h = this.b(`Bip01_${H}_Hand`); h.updateWorldMatrix(true, false); return h.localToWorld(out.set(.108, .026, 0)); }
  // Drehung im Weltraum auf einen Knochen: yaw um die Hochachse, pitch um die Querachse der Figur
  turn(n, yaw, pitch) { const o = this.b(n); a.set(Math.cos(this.root.rotation.y), 0, -Math.sin(this.root.rotation.y)); q1.setFromAxisAngle(UP, yaw).multiply(q2.setFromAxisAngle(a, pitch)); this.world(o, q1); }
  bend(n, fwd, side) { const o = this.b(n), y = this.root.rotation.y; a.set(Math.cos(y), 0, -Math.sin(y)); b.set(-Math.sin(y), 0, -Math.cos(y)); q1.setFromAxisAngle(a, -fwd).multiply(q2.setFromAxisAngle(b, side)); this.world(o, q1); }
  world(o, q) { o.parent.getWorldQuaternion(q3); const inv = q3.clone().invert(); o.quaternion.premultiply(q3).premultiply(q).premultiply(inv); o.updateMatrixWorld(true); }
  // Zwei-Knochen-IK: Hand zum Ziel führen
  reach(side, target, w, elbowOut = .35) {
    if (w < .01) return; const S = this.b(`Bip01_${side}_UpperArm`), E = this.b(`Bip01_${side}_Forearm`), H = this.b(`Bip01_${side}_Hand`); a.setFromMatrixPosition(S.matrixWorld); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld);
    d.copy(target).sub(c).multiplyScalar(w).add(c).sub(a); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .985); d.normalize();
    const cos = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), y = this.root.rotation.y, s = side === 'R' ? 1 : -1; e.set(Math.cos(y) * s * elbowOut, -1, -Math.sin(y) * s * elbowOut); e.addScaledVector(d, -e.dot(d)).normalize();
    const el = d.clone().multiplyScalar(cos).addScaledVector(e, Math.sqrt(1 - cos * cos)), goal = a.clone().addScaledVector(d, D);
    this.world(S, q1.setFromUnitVectors(b.clone().sub(a).normalize(), el)); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); this.world(E, q1.setFromUnitVectors(c.sub(b).normalize(), goal.sub(b).normalize()));
  }
  place(x, z, yaw) { this.root.position.set(x, 0, z); this.root.rotation.y = yaw; }
  // Mimik. o: auf Kiefer 0..1, breit Lippen -1 rund bis 1 breit, angst 0..1, froh 0..1, zu Augen geschlossen 0..1. Kopfraum: x oben, y vorn, z links
  mimik(dt, o = NIL) {
    const G = this.ges ??= (() => { const L = {}; for (const n of GESICHT) { const b = this.map['Bip01_' + n]; if (b) L[n] = { b, p: b.position.clone(), q: b.quaternion.clone() }; } return { L, auf: 0, breit: 0, angst: 0, froh: 0, zu: 0, lid: 1 + Math.random() * 4 }; })(), L = G.L; if (!L.MJaw) return;
    G.auf = damp(G.auf, o.auf || 0, 28, dt); G.breit = damp(G.breit, o.breit || 0, 18, dt); G.angst = damp(G.angst, o.angst || 0, 5, dt); G.froh = damp(G.froh, o.froh || 0, 4, dt); G.zu = damp(G.zu, o.zu || 0, 7, dt); G.lid -= dt; if (G.lid < -.16) G.lid = 1.6 + Math.random() * 3.6; const zu = Math.max(G.zu, G.lid < 0 ? Math.sin(-G.lid / .16 * Math.PI) : 0);
    const dreh = (n, w) => L[n] && L[n].b.quaternion.copy(L[n].q).premultiply(q1.setFromAxisAngle(a.set(0, 0, 1), w)), rueck = (n, x, y, z) => L[n] && L[n].b.position.set(L[n].p.x + x, L[n].p.y + y, L[n].p.z + z);
    dreh('MJaw', G.auf * .3); const f = G.froh * .0045, w = G.breit * .0035 + G.froh * .003; for (const [s, m] of [['L', 1], ['R', -1]]) { rueck(s + 'MouthCorner', f - G.auf * .006 - G.angst * .002, -Math.max(0, -w) * .3, w * m); rueck(s + 'Cheek', f * .7, 0, 0); rueck(s + 'InnerEyebrow', G.angst * .005 + G.auf * .0008, 0, 0); rueck(s + 'OuterEyebrow', -G.angst * .0015 + G.froh * .001, 0, 0); rueck(s + 'EyeBlinkTop', -zu * LID, zu * .0035, 0); rueck(s + 'EyeBlinkBottom', zu * .002, 0, 0); }
    rueck('MMiddleEyebrow', G.angst * .003, 0, 0); rueck('MUpperLip', G.auf * .0012, Math.max(0, -G.breit) * .003, 0); rueck('MBottomLip', 0, Math.max(0, -G.breit) * .003, 0);
  }
}
export { damp };
