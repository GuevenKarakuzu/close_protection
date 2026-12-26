// Straßennetz der Fahrphase. Reine Daten + Geometrie. Meter, x = Ost, z = Süd.
export const XS = [0, 140, 270, 410, 540, 690], ZS = [0, 120, 230, 360], HX = [7, 6.5, 7, 9, 6.5, 7], HZ = [8, 7, 10, 8], WALK = 4;
export const DN = {}, DE = [], DADJ = {};
const NAME = ['Uferpromenade', 'Burgstraße', 'Kaiserallee', 'Werkstraße'], NX = ['Westring', 'Kirchweg', 'Parkstraße', 'Opernallee', 'Lindenweg', 'Ostring'], CROWD = [.5, .6, 1, .15];
XS.forEach((x, i) => ZS.forEach((z, j) => DN[i + '' + j] = [x, z]));
const edge = (a, b, name, hw, crowd, kind) => { const e = { a, b, name, hw, crowd, kind, len: Math.hypot(DN[a][0] - DN[b][0], DN[a][1] - DN[b][1]) }; DE.push(e); (DADJ[a] ??= []).push({ to: b, e }); (DADJ[b] ??= []).push({ to: a, e }); };
for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const t = j === 1 && i === 2; edge(i + '' + j, i + 1 + '' + j, t ? 'Burgtunnel' : NAME[j], HZ[j], CROWD[j], t ? 'tunnel' : j === 0 ? 'ufer' : j === 2 ? 'allee' : j === 3 ? 'werk' : ''); }
for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) edge(i + '' + j, i + '' + (j + 1), NX[i], HX[i], i === 3 ? .8 : .4, i === 3 ? 'allee' : '');
export const DBLOCKS = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) DBLOCKS.push({ i, j, kind: i === 2 && j === 1 ? 'park' : i === 2 && j === 0 ? 'berg' : j === 2 ? 'mix' : 'haus', r: [XS[i] + HX[i] + WALK, ZS[j] + HZ[j] + WALK, XS[i + 1] - HX[i + 1] - WALK, ZS[j + 1] - HZ[j + 1] - WALK] });
export const TUNNEL = { x0: 292, x1: 388, z: 120, h: 5.2 };
// Alles, was Fahrzeuge aufhält
export const SOLID = [...DBLOCKS.filter(b => b.kind !== 'park').map(b => b.r), [-60, -40, 750, -11.6], [-60, 371.8, 750, 420], [-60, -40, -10.8, 420], [700.8, -40, 750, 420], [TUNNEL.x0, 108, TUNNEL.x1, 113], [TUNNEL.x0, 127, TUNNEL.x1, 129]];
// Parkbäume und Streifenwagen halten Fahrzeuge auf, aber nicht den Blick
export const TREES = []; for (let i = 0; i < 26; i++) { const x = 288 + (i * 41.7) % 104, z = 140 + (i * 23.3) % 70; if (Math.abs(x - 339) > 5 && Math.abs(z - 175) > 5) TREES.push([x, z]); }
export const COPS = [[421, 218], [428, 218]];
export const HARD = [...SOLID, ...TREES.map(([x, z]) => [x - .3, z - .3, x + .3, z + .3]), ...COPS.map(([x, z]) => [x - 2.2, z - .8, x + 2.2, z + .8])];
export const groundY = (x, z) => XS.some((v, i) => Math.abs(x - v) < HX[i]) || ZS.some((v, i) => Math.abs(z - v) < HZ[i]) ? 0 : .14;
export const POLICE = { node: '32', x: 424, z: 216, name: 'Polizeipräsidium' };
export const ROUTES = {
  ufer: { name: 'Uferpromenade', p: ['03', '02', '01', '00', '10', '20', '30', '40', '50'], text: 'Lange Gerade am Wasser. Wer schnell ist, holt hier auf.' },
  tunnel: { name: 'Burgtunnel', p: ['03', '02', '01', '11', '21', '31', '41', '51', '50'], text: 'Kein Funk, keine Abzweigung. Rein, durch, raus.' },
  allee: { name: 'Kaiserallee', p: ['03', '02', '12', '22', '32', '42', '52', '51', '50'], text: 'Stockender Verkehr, dafür liegt das Polizeipräsidium am Weg.' },
  werk: { name: 'Werkstraße', p: ['03', '13', '23', '33', '43', '53', '52', '51', '50'], text: 'Nach Feierabend menschenleer. Freie Bahn, nicht nur für dich.' },
};
export function dpath(from, to, block = new Set()) { const D = { [from]: 0 }, P = {}, Q = new Set([from]); while (Q.size) { let u = null; for (const q of Q) if (u === null || D[q] < D[u]) u = q; Q.delete(u); if (u === to) break; for (const { to: v, e } of DADJ[u]) { const n = D[u] + e.len + (block.has(e) ? 5000 : 0); if (n < (D[v] ?? 1e9)) { D[v] = n; P[v] = u; Q.add(v); } } } const o = [to]; while (o[0] !== from) o.unshift(P[o[0]]); return o; }
export const dedge = (a, b) => DADJ[a].find(o => o.to === b)?.e;
export const nearNode = (x, z) => { let i = 0, j = 0; XS.forEach((q, k) => { if (Math.abs(q - x) < Math.abs(XS[i] - x)) i = k; }); ZS.forEach((q, k) => { if (Math.abs(q - z) < Math.abs(ZS[j] - z)) j = k; }); return i + '' + j; };
export function losRoad(ax, az, bx, bz) { for (const r of SOLID) { let t0 = 0, t1 = 1, hit = true; const dx = bx - ax, dz = bz - az; for (const [p, q] of [[-dx, ax - r[0]], [dx, r[2] - ax], [-dz, az - r[1]], [dz, r[3] - az]]) { if (p === 0) { if (q < 0) { hit = false; break; } } else { const t = q / p; if (p < 0) { if (t > t1) { hit = false; break; } if (t > t0) t0 = t; } else { if (t < t0) { hit = false; break; } if (t < t1) t1 = t; } } } if (hit) return false; } return true; }
