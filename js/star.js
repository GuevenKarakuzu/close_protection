// Bühnenkleidung: Pailletten, Lackstiefel, Mantel, Pelz, Schulterschmuck, Sonnenbrille. Entsteht aus vorhandenen Figuren, ohne neue Modelle
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js'; import { figur, outfit, loadSet, SCHMUCK } from './actors.js'; import { werte } from './kleider.js'; import { rng } from './world.js';
const V = THREE.Vector3, C = h => new THREE.Color(h), P = Math.PI, zeit = { value: 0 };
// a, b = Verlauf der Pailletten, r = Rock, l = Beine, s = Stiefel, hoch = Stiefelhöhe
export const LOOKS = {
  auftritt: { a: 0xe9edf6, b: 0xff3fa4, r: 0xff3fa4, l: 0x18121c, s: 0xdfe4ee, hoch: .56, haar: 0xe0307f, mantel: 0xff58b0, zacken: 1, headset: 1 },
  ankunft: { a: 0xf2c25a, b: 0xffe2a0, r: 0xe0a83a, l: 0x17131a, s: 0xf4f0ea, hoch: .5, haar: 0xe0307f, mantel: 0xf6f1ea, matt: 1, pelz: 1, brille: 1 },
  leak: { a: 0x5a2f9a, b: 0x231a3c, r: 0x18141f, l: 0x141217, s: 0x201c26, hoch: .5, haar: 0xe0307f, brille: 1 },
  crew: { a: 0x2a2c36, b: 0x15161c, r: 0x17181e, l: 0x17181e, s: 0x17181e, hoch: .04 },
  chor: { a: 0x2a2c36, b: 0xb9c2d8, r: 0x20222b, l: 0x141217, s: 0xc9cfdc, hoch: .5, headset: 1 },
};
const KOPF = '\nattribute vec3 aZ;varying vec3 vZ;', HASH = 'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
function stoff(m, leib, K) {
  const o = m.clone(), U = { ...werte('body', leib, leib), cA: { value: C(K.a) }, cC: { value: C(K.b) }, cR: { value: C(K.r) }, cL: { value: C(K.l) }, cS: { value: C(K.s) }, uS: { value: K.hoch } };
  o.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + KOPF).replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=aZ;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vZ;uniform sampler2D uMaske;uniform vec2 uM;uniform vec3 uH,cA,cC,cR,cL,cS;uniform float uS;float gP,gS,gL;vec3 gC;vec2 gZ;${HASH}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 k=texture2D(uMaske,vMapUv).rgb,c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)),innen=step(abs(vZ.x),.27); gP=max(k.r,k.g); float unten=(1.-gP)*innen*step(vZ.y,.99); gS=unten*(1.-smoothstep(uS-.004,uS+.004,vZ.y)); gL=unten-gS; gZ=floor(vMapUv*320.); float h=hs(gZ);
        vec3 t=mix(cC,cA,smoothstep(1.,1.36,vZ.y+.05*sin(vZ.x*26.))); t=mix(t,cR,k.g); float f=clamp(l/max(mix(uM.x,uM.y,k.g),.01),.35,1.5); gC=t; diffuseColor.rgb=mix(diffuseColor.rgb,t*(.3+.75*h)*mix(1.,f,.45),gP); diffuseColor.rgb=mix(diffuseColor.rgb,cL*(.8+.5*h),gL); diffuseColor.rgb=mix(diffuseColor.rgb,cS*.85,gS); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,.3,gP),.42,gL),.2,gS);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=max(gP*.5,gS*.45);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 gN=normalize(normal+(vec3(hs(gZ+3.),hs(gZ+7.),hs(gZ+11.))-.5)*1.1); normal=normalize(mix(normal,gN,gP*.75+gL*.25));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float g=pow(clamp(dot(normalize(vViewPosition),gN),0.,1.),60.); totalEmissiveRadiance+=(gC*.8+.2)*g*step(.45,hs(gZ+5.))*gP*.9+vec3(.5)*g*step(.9,hs(gZ+5.))*gL; }'); }; o.customProgramCacheKey = () => 'star'; return o;
}
// Haare kräftig färben, Strähnen und Schatten bleiben. Am Hinterkopf zählt alles als Haar
function haare(m, p, kopf, c) {
  const o = m.clone(), U = { ...(werte(p, kopf, kopf) || {}), cH: { value: c } }; if (!U.uMaske) return m; o.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + KOPF).replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=aZ;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZ;uniform sampler2D uMaske;uniform vec2 uM;uniform vec3 cH;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)),w=${p === 'opacity' ? '1.' : 'max(texture2D(uMaske,vMapUv).r,smoothstep(.02,.05,-vZ.z)*step(1.5,vZ.y)*(1.-smoothstep(.1,.2,l)))'}; w*=step(.5,vZ.y); diffuseColor.rgb=mix(c,cH*clamp(${p === 'opacity' ? '.16' : '.16+.26*smoothstep(.02,.05,-vZ.z)'}+.62*pow(max(l/uM.x,0.),.9),.12,1.5),w); }`); }; o.customProgramCacheKey = () => 'haar' + p; return o;
}
const zonen = (o, v) => { const g = o.geometry = o.geometry.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).toArray(a, i * 3); if (o.isSkinnedMesh) { // Augen und Zunge gehören nicht zum Haar
  const B = o.skeleton.bones, I = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let i = 0; i < n; i++) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; if (/_([LR]Eye|MTongue)$/.test(B[I.getComponent(i, k)]?.name)) a[i * 3 + 1] = -1; } } g.setAttribute('aZ', new THREE.BufferAttribute(a, 3)); };
const std = o => new THREE.MeshPhysicalMaterial(o), hell = std({ color: 0xe8ecf6, roughness: .16, metalness: .75, emissive: 0x9098b0, emissiveIntensity: .18 }), schwarz = std({ color: 0x0c0c10, roughness: .12, clearcoat: 1 });
// Teil an einen Knochen hängen, Maße in Metern der Grundhaltung
function an(r, knochen, o, kopf) { r.root.updateMatrixWorld(true); const b = r.b(knochen); o.applyMatrix4(b.matrixWorld.clone().invert().multiply(r.root.matrixWorld)); b.add(o); o.traverse(q => { if (q.isMesh) q.castShadow = true; }); if (kopf) (r.headMeshes ??= []).push(o); return o; }
const ort = (r, n) => r.root.worldToLocal(new V().setFromMatrixPosition(r.b(n).matrixWorld));
function schmuck(K) {
  return r => {
    r.root.updateMatrixWorld(true); const k = ort(r, 'Bip01_Head'), R = rng(5);
    if (K.mantel) { // Offener Mantel ab der Taille, vorn frei, hinten mit Schleppe
      const N = 110, Q = [[.142, 1.1], [.185, .98], [.25, .8], [.33, .5], [.42, .2], [.47, .035]], pos = [], ix = [], w = []; Q.forEach(([q, y], j) => { for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 4.3, t = j / 5, f = 1 + (Math.sin(a * 11 + j * .25) * .12 + Math.sin(a * 23) * .035) * t, hin = Math.max(0, Math.cos(a)) ** 2 * t * t * .5; pos.push(Math.sin(a) * q * f, y + (j === 5 ? 0 : 0), Math.cos(a) * q * f * .94 + hin); w.push(t); if (j && i) { const e = j * (N + 1) + i, o = e - N - 1; ix.push(o - 1, e - 1, e, o - 1, e, o); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(ix); g.computeVertexNormals();
      const m = std(K.matt ? { color: K.mantel, roughness: .5, sheen: .8, sheenRoughness: .4, side: 2 } : { color: K.mantel, roughness: .22, metalness: .4, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 520], emissive: K.mantel, emissiveIntensity: .1, side: 2 }); m.onBeforeCompile = s => { s.uniforms.uT = zeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uT*2.1+position.z*7.)*.035*aW;transformed.z+=(sin(uT*1.7+position.x*8.)*.5+.5)*.05*aW;'); }; m.customProgramCacheKey = () => 'mantel';
      r.rock = new THREE.Mesh(g, m); r.rock.castShadow = r.rock.receiveShadow = true; r.root.add(r.rock); r.rh = r.hip.position.y; const gurt = new THREE.Mesh(new THREE.CylinderGeometry(.15, .158, .05, 40, 1, true).scale(1, 1, .84).translate(0, 1.08, 0), hell); an(r, 'Bip01_Spine', gurt);
    }
    if (K.zacken) for (const s of ['L', 'R']) { const q = ort(r, `Bip01_${s}_UpperArm`), e = Math.sign(q.x), L = []; for (let i = 0; i < 9; i++) { const a = (i - 4) * .2, l = .19 - Math.abs(i - 4) * .018; L.push(new THREE.ConeGeometry(.011, l, 6).translate(0, l / 2, 0).rotateZ(-e * .85).rotateY(a * 1.5).translate(q.x - e * .015, q.y + .035, q.z + Math.sin(a) * .06)); } for (let i = 0; i < 14; i++) L.push(new THREE.OctahedronGeometry(.012 + R() * .008, 0).toNonIndexed().translate(q.x - e * R() * .07, q.y + .042 + R() * .012, q.z + (R() - .5) * .12)); an(r, 'Bip01_Spine2', new THREE.Mesh(mergeGeometries(L.map(g => g.index ? g.toNonIndexed() : g)), hell)); }
    if (K.pelz) { const l = ort(r, 'Bip01_L_UpperArm'), q = ort(r, 'Bip01_R_UpperArm'), hx = Math.abs(l.x - q.x) / 2 + .035, cz = (l.z + q.z) / 2, L = []; for (let i = 0; i < 2400; i++) { const a = R() * 6.28, b = R() * 6.28, dick = .058, x = Math.sin(a) * hx, z = Math.cos(a) * .125, n = new V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), y = l.y + .04 - Math.sin(a) ** 2 * .03, d = n.clone().add(new V((R() - .5) * .7, -.5 + R() * .3, (R() - .5) * .7)).normalize(); L.push(new THREE.ConeGeometry(.0055, .035 + R() * .03, 3, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d)).translate(x + n.x * dick, y + n.y * dick, cz + z + n.z * dick * .8)); } an(r, 'Bip01_Spine2', new THREE.Mesh(mergeGeometries(L), std({ color: 0xf4efe8, roughness: .95, sheen: 1, sheenRoughness: .5, side: 2 }))); }
    if (K.brille) { const g = new THREE.Group(), y = k.y + .075, z = k.z - .118; for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.036, 20, 14).scale(1.12, .84, .28), schwarz); o.position.set(s * .0395, y, z + .006); o.rotation.y = -s * .3; const f = new THREE.Mesh(new THREE.TorusGeometry(.036, .0024, 8, 28).scale(1.12, .84, 1), hell); f.position.copy(o.position); f.rotation.copy(o.rotation); const b = new THREE.Mesh(new THREE.BoxGeometry(.004, .008, .105), schwarz); b.position.set(s * .078, y + .008, z + .062); g.add(o, f, b); } g.add(new THREE.Mesh(new THREE.BoxGeometry(.016, .005, .006).translate(0, y + .004, z), hell)); an(r, 'Bip01_Head', g, 1); }
    if (K.headset) { const g = new THREE.Group(), k1 = new THREE.CatmullRomCurve3([[.072, .06, -.01], [.074, .03, -.05], [.05, .008, -.09], [.024, .004, -.108]].map(q => new V(k.x + q[0], k.y + q[1], k.z + q[2]))); g.add(new THREE.Mesh(new THREE.TubeGeometry(k1, 16, .0022, 6), schwarz), new THREE.Mesh(new THREE.SphereGeometry(.007, 10, 8).translate(k.x + .024, k.y + .004, k.z - .108), schwarz)); an(r, 'Bip01_Head', g, 1); }
  };
}
// Figur mit Look anlegen. Liefert den Namen des neuen Modells
export async function auftritt(id, look, leib = 'Female_Party_02', kopf = leib, haar) {
  const K = LOOKS[look]; await loadSet([leib, kopf]); if (kopf !== leib) await outfit({ id: id + '_k', body: leib, head: kopf });
  return figur(id, kopf === leib ? leib : id + '_k', (s, v) => { s.traverse(o => { if (!o.isMesh) return; const p = o.userData.part; if (p === 'body' && o.isSkinnedMesh) { zonen(o, v); o.material = stoff(o.material, leib, K); } else if ((p === 'head' || p === 'opacity') && (haar ?? K.haar)) { zonen(o, v); o.material = haare(o.material, p, kopf, C(haar ?? K.haar)); } }); }, schmuck(K));
}
// NOVA je Auftrag
export const nova = id => auftritt('Nova_' + (LOOKS[id] ? id : 'auftritt'), LOOKS[id] ? id : 'auftritt');
export const wehen = t => { zeit.value = t; };
