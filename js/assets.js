// Lädt Modelle, Materialien und Himmel. Alle Pfade relativ, Texturen über <img>, Geometrie als GLB ohne Bilder.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { HDRLoader } from '../vendor/addons/loaders/HDRLoader.js';

const mgr = new THREE.LoadingManager(), texL = new THREE.TextureLoader(mgr), glb = new GLTFLoader(mgr), cache = new Map();
let report = () => { };
export const onProgress = fn => { report = fn; mgr.onProgress = (_, done, all) => fn(packs.size ? 1 : done / Math.max(all, 170)); };

// Optional gebündelt (tools/dist.py): <meta name="packs"> nennt Pakete aus [u32 Länge][JSON-Verzeichnis][Daten]
const packs = new Map();
export async function openPacks() {
  const list = document.querySelector('meta[name=packs]')?.content; if (!list) return; const got = {}, L = list.split(',').map(q => q.split(':')), all = L.reduce((n, q) => n + +q[1], 0);
  await Promise.all(L.map(async ([url, size]) => {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url} (${r.status})`); const parts = [], rd = r.body.getReader(); for (let n = 0; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[url] = n += value.length; report(Object.values(got).reduce((a, b) => a + b) / all * .92); }
    const buf = await new Blob(parts).arrayBuffer(), n = new DataView(buf).getUint32(0, true); if (buf.byteLength !== +size) throw new Error(url + ' unvollständig'); for (const [p, o, l] of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)))) packs.set(p, [buf, 4 + n + o, l]);
  }));
}
const cut = u => { const q = packs.get(u); return q && q[0].slice(q[1], q[1] + q[2]); };
export const bytes = async url => cut(url) || fetch(url).then(r => { if (!r.ok) throw new Error(`${url} (${r.status})`); return r.arrayBuffer(); });
const src = url => { const b = cut(url); return b ? URL.createObjectURL(new Blob([b], { type: 'image/webp' })) : url; };
export const texturesReady = () => Promise.all([...cache.values()].map(t => t.userData.ready));

export function tex(url, srgb = false, repeat = true) {
  if (cache.has(url)) return cache.get(url);
  let ok; const ready = new Promise(r => ok = r), t = texL.load(src(url), ok, undefined, () => { console.warn('Textur fehlt:', url); ok(); });
  t.userData.ready = ready; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  cache.set(url, t); return t;
}
// Poly-Haven-Satz: _c Farbe, _n Normale, _m (R=AO, G=Rauheit, B=Höhe)
export const pbr = name => ({ map: tex(`assets/tex/${name}_c.webp`, true), normalMap: tex(`assets/tex/${name}_n.webp`), pack: tex(`assets/tex/${name}_m.webp`) });
export const loadGlb = url => bytes(url).then(b => glb.parseAsync(b, '')).then(g => g.scene);

// Modell als Liste {name, geo} mit eingerechneten Transformationen
export async function loadParts(url) {
  const s = await loadGlb(url), out = []; s.updateMatrixWorld(true);
  s.traverse(o => { if (o.isMesh) { const g = plain(o.geometry); g.applyMatrix4(o.matrixWorld); out.push({ name: o.material.name, geo: g }); } });
  return out;
}
// Quantisierte Attribute in float wandeln, damit sich Geometrien transformieren und verbinden lassen
export function plain(g) {
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); o.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); }
  if (g.index) o.setIndex(Array.from(g.index.array)); return o;
}
export function propMat(name, { size = 1, emissive } = {}) {
  const p = `assets/props/${name}`, orm = tex(p + '_m.webp'), map = tex(p + '_c.webp', true), normalMap = tex(p + '_n.webp'); for (const t of [orm, map, normalMap]) t.flipY = false;
  return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: size, ...(emissive ? { emissive } : {}) });
}
export async function loadHdr(url) {
  const d = new HDRLoader().parse(await bytes(url)), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; return t;
}
