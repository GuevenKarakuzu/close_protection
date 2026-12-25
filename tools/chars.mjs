// Baut aus den Rocketbox-Dateien (FBX + TGA) schlanke Spielfiguren und ein kompaktes Animationspaket.
// Aufruf: node chars.mjs <quellordner> <zielordner>   (braucht fbx2gltf, @gltf-transform/*, sharp-freie Geometrie)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, prune, dedup, weld } from '@gltf-transform/functions';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const [src, out] = process.argv.slice(2), FBX = process.env.FBX2GLTF, tmp = path.join(src, 'tmp'); fs.mkdirSync(tmp, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), conv = (f, o) => { execFileSync(FBX, ['-b', '-i', f, '-o', o], { stdio: 'ignore' }); return io.read(o + '.glb'); };
// Figuren: nur Geometrie und Skelett, Texturen liegen daneben als WebP
if (!process.env.ONLY_ANIM) for (const id of fs.readdirSync(path.join(src, 'av'))) {
  const dir = path.join(src, 'av', id), f = fs.readdirSync(dir).find(n => n.endsWith('.fbx')), d = await conv(path.join(dir, f), path.join(tmp, id)), r = d.getRoot();
  for (const t of r.listTextures()) t.dispose(); for (const a of r.listAnimations()) a.dispose();
  for (const m of r.listMaterials()) m.setName(m.getName().replace(/^[a-z]+\d+_/, ''));
  await d.transform(weld(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }), dedup({ keepUniqueNames: true }), prune({ keepLeaves: true, keepAttributes: true }));
  await io.write(path.join(out, id + '.glb'), d);
}
// Animationen: Drehungen als int16, Hüftweg als float, Vorwärtsbewegung herausgerechnet
const FPS = 24, clips = [], bufs = []; let off = 0, bones = null; const keep = n => /^Bip01( (Pelvis|Spine\d?|Neck|Head|[LR] .*))?$/.test(n) && !/Nub/.test(n);
if (process.env.ONLY_CHARS) process.exit(0);
for (const f of fs.readdirSync(path.join(src, 'anim')).sort()) {
  const name = f.replace('.fbx', ''), d = await conv(path.join(src, 'anim', f), path.join(tmp, name)), an = d.getRoot().listAnimations()[0], ch = an.listChannels(), nodes = d.getRoot().listNodes().filter(n => keep(n.getName()));
  bones ??= nodes.map(n => n.getName()); const full = Math.max(...an.listSamplers().map(s => s.getInput().getMax([])[0])), dur = /walk|run/.test(name) ? full : Math.min(full, 12.6), N = Math.max(2, Math.round(dur * FPS)) + 1;
  const samp = (node, path, t) => { const c = ch.find(c => c.getTargetNode() === node && c.getTargetPath() === path); if (!c) return path === 'rotation' ? node.getRotation() : node.getTranslation(); const s = c.getSampler(), I = s.getInput().getArray(), O = s.getOutput(); let i = 0; while (i < I.length - 2 && I[i + 1] < t) i++; const k = Math.min(1, Math.max(0, (t - I[i]) / (I[i + 1] - I[i] || 1))), a = O.getElement(i, []), b = O.getElement(Math.min(I.length - 1, i + 1), []); let sg = 1; if (path === 'rotation' && a.reduce((q, v, j) => q + v * b[j], 0) < 0) sg = -1; const o = a.map((v, j) => v + (b[j] * sg - v) * k); if (path === 'rotation') { const l = Math.hypot(...o); return o.map(v => v / l); } return o; };
  const root = nodes.find(n => n.getName() === 'Bip01'), q = new Int16Array(N * bones.length * 4), p = new Float32Array(N * 3);
  const p0 = samp(root, 'translation', 0), p1 = samp(root, 'translation', dur), mv = [p1[0] - p0[0], p1[2] - p0[2]], loco = /walk|run/.test(name);
  for (let i = 0; i < N; i++) { const t = dur * i / (N - 1); const v = samp(root, 'translation', t); p[i * 3] = v[0] - (loco ? p0[0] + mv[0] * i / (N - 1) : 0); p[i * 3 + 1] = v[1]; p[i * 3 + 2] = v[2] - (loco ? p0[2] + mv[1] * i / (N - 1) : 0); bones.forEach((b, j) => { const n = nodes.find(n => n.getName() === b); q.set(samp(n, 'rotation', t).map(v => Math.round(v * 32767)), (i * bones.length + j) * 4); }); }
  clips.push({ name, n: N, dur: +dur.toFixed(4), speed: loco ? +(Math.hypot(...mv) / dur).toFixed(3) : 0, p: off, q: off + p.byteLength }); bufs.push(Buffer.from(p.buffer), Buffer.from(q.buffer)); off += p.byteLength + q.byteLength;
}
fs.writeFileSync(path.join(out, 'anim.json'), JSON.stringify({ bones, clips })); fs.writeFileSync(path.join(out, 'anim.bin'), Buffer.concat(bufs));
console.log(bones.length, off, clips.map(c => `${c.name} ${c.dur}s ${c.speed}`).join('\n'));
