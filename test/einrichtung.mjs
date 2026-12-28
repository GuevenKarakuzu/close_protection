// Prüft die Einrichtung aller Orte: Wegpunkte und Ausgänge frei, jede Etappe begehbar, in jedem Plan jedes Auftrags
import { ORTE, navOf } from '../js/orte.js'; import { MISSIONS } from '../js/missions.js';
let fehler = 0, n = 0; const klage = t => { fehler++; console.log(t); };
for (const id in ORTE) if (id !== 'stadt') { const N = navOf(id), R = ORTE[id].raus || []; for (const q of R) if (!N.free(q.x, q.z)) klage(`${id}: Ausgang ${q.x},${q.z} versperrt`); for (const q of R.slice(1)) if (!N.path(R[0].x, R[0].z, q.x, q.z)) klage(`${id}: Ausgang ${q.x},${q.z} nicht erreichbar`); }
for (const m of Object.values(MISSIONS)) {
  if (!m.akt || !m.build) continue; const W = [], such = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o) && typeof o[0] === 'string' && o[3] && typeof o[3] === 'object') W.push([o[0], Object.keys(o[3])]); for (const k in o) such(o[k]); }; such(m.akt.plan);
  let P = [{}]; for (const [k, V] of W) P = P.flatMap(p => V.map(v => ({ ...p, [k]: v }))); const alt = new Set();
  for (const p of P) { let L; try { L = m.build(p); } catch { continue; } n++; for (const l of L) { if (l.ort === 'stadt') continue; const N = navOf(l.ort); l.p.forEach((q, i) => { const a = l.p[i - 1], s = `${m.id}/${l.ort}: ${q.x.toFixed(1)},${q.z.toFixed(1)}`; if (alt.has(s)) return; if (!N.free(q.x, q.z)) { alt.add(s); klage(s + ' versperrt'); } else if (a && !N.path(a.x, a.z, q.x, q.z)) { alt.add(s); klage(s + ' nicht erreichbar'); } }); } }
}
console.log(`${n} Pläne geprüft, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
