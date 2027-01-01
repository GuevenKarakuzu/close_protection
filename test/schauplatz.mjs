// Wird jeder Schauplatz geladen, den ein Plan oder eine Entscheidung im Einsatz öffnen kann? node test/schauplatz.mjs
import { MISSIONS } from '../js/missions.js'; import { planOf, alleOrte } from '../js/auftrag.js';
let bad = 0;
for (const id in MISSIONS) {
  const M = MISSIONS[id]; if (!M.akt) continue; const S = M.akt.plan?.steps || [], da = new Set(alleOrte(M)), fest = new Set(M.legs.map(l => l.ort)), soll = new Set();
  const lauf = (i, p) => { if (i < S.length) { for (const v in S[i][3]) lauf(i + 1, { ...p, [S[i][0]]: v }); return; } for (const l of M.build(planOf(M, p))) soll.add(l.ort); };
  lauf(0, {}); const fehlt = [...soll].filter(o => !da.has(o)), wahl = [...soll].filter(o => !fest.has(o)); if (fehlt.length) bad++;
  console.log(id, fehlt.length ? 'FEHLT ' + fehlt : 'gut', wahl.length ? 'nur bei Wahl: ' + wahl : '');
}
process.exitCode = bad ? 1 : 0;
