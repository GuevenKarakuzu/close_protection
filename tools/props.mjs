// Poly-Haven-Modelle: Teile je Material zusammenfassen, Dreiecke reduzieren, Texturen als WebP daneben legen.
// Aufruf: node props.mjs <quellordner> <zielordner>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, join, weld, simplify, quantize, prune, dedup, unpartition } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import path from 'node:path'; import fs from 'node:fs';
const [src, out] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS); await MeshoptSimplifier.ready;
const L = { street_lamp_01: [.12, 512], outdoor_table_chair_set_01: [.3, 1024], painted_wooden_bench: [1, 512], planter_box_01: [.15, 512], potted_plant_02: [.55, 1024, /dirt/], horse_statue_01: [.45, 1024], large_castle_door: [.3, 1024], metal_trash_can: [.3, 512, /rust/], water_manhole_cover: [.3, 512], wine_barrel_01: [.2, 512],
  cement_bag: [.35, 512], portable_generator: [.12, 512], wooden_ladder: [.6, 512], barrel_03: [.4, 512], concrete_road_barrier: [.2, 512], metal_toolbox: [.25, 512], propane_tank: [.3, 512], hand_truck: [.35, 512] };
for (const [k, [ratio, size, drop]] of Object.entries(L)) {
  if (!fs.existsSync(path.join(src, k))) continue;
  const d = await io.read(path.join(src, k, k + '.gltf')), r = d.getRoot(); if (drop) for (const n of r.listNodes()) if (drop.test(n.getName())) n.dispose();
  const used = new Set(r.listNodes().flatMap(n => n.getMesh()?.listPrimitives().map(p => p.getMaterial()) || [])); const mats = [];
  for (const m of r.listMaterials()) { if (!used.has(m)) continue; const nm = m.getName(), o = { n: nm }; mats.push(o);
    for (const [s, t] of [['c', m.getBaseColorTexture()], ['n', m.getNormalTexture()], ['m', m.getMetallicRoughnessTexture()]]) if (t) { o[s] = 1; let im = sharp(Buffer.from(t.getImage())).resize(size, size, { fit: 'inside' }); if (s === 'c' && m.getAlphaMode() !== 'OPAQUE') o.a = 1; else im = im.removeAlpha(); await im.webp({ quality: s === 'n' ? 84 : 80 }).toFile(path.join(out, `${nm}_${s}.webp`)); } }
  for (const t of r.listTextures()) t.dispose();
  await d.transform(flatten(), join({ keepNamed: false }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: .004 }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }), prune({ keepAttributes: true, keepSolidTextures: true }), dedup({ keepUniqueNames: true }), unpartition());
  await io.write(path.join(out, k + '.glb'), d);
  console.log(k, JSON.stringify(mats), r.listMeshes().map(m => m.listPrimitives().map(p => p.getMaterial()?.getName() + ':' + p.getIndices().getCount() / 3)).join());
}
