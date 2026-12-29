// Endet jede Mission auch dann, wenn die Angreifer schon vor dem Angriff ausgeschaltet sind? Und passt der Schrittklang zum Boden?  node test/ziel.mjs
import { Nav, buildProps, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js'; import { ORTE } from '../js/orte.js'; import { untergrund, KLANG } from '../js/boden.js'; import { readFileSync } from 'fs';
let bad = 0, n = 0; const err = (...a) => { bad++; console.log('FEHLER', ...a); };
for (const id in MISSIONS) {
  const M = MISSIONS[id]; if (!M.akt) continue; const nav = new Nav([...buildProps(), ...solids(M)], without(M)), plan = planOf(M, {}), L = M.build(plan);
  for (const art of ['taser', 'pistol', 'weg']) {
    const s = new Walk({ nav, seed: 5, mission: M, plan, crowd: 0 }), p = s.player, v = s.vip; s.resume(L.length - 1, Object.assign(Array.from({ length: 4 }, () => ({})), { flags: { ...plan } })); n++;
    for (let i = 0; i < 60 * 150 && !s.over; i++) {
      v.hp = p.hp = 100; const X = s.scene; if (X?.k === 'fahrt') { s.gefahren(90); continue; } if (X?.opts) s.pick(0);
      for (const e of s.squad) if (e.state === 'lot' && !e.gone) { if (art === 'weg') e.gone = 1; else { const x = p.x, z = p.z, sight = s.nav.sight; p.x = e.x + 2; p.z = e.z + 1; s.nav.sight = () => true; s.gear = [{ k: art, n: 9 }]; s.fire(art, yawTo(-2, -1)); s.nav.sight = sight; p.x = x; p.z = z; if (!s.over && e.state !== 'down') err(id, art, 'trifft nicht'); } }
      if (s.over) break; for (const e of s.ents) if (e.role === 'foe' && e.state === 'rush' && i % 30 === 0) s.wound(e, p, 3); s.pakete = null; s.schuetze = null; s.held = null; if (s.aufg?.pflicht) s.aufg = null; if (!X) { if (i % 60 === 0 && s.cmd !== 'free') s.order('free'); if (i > 300) { v.x = s.goal.x; v.z = s.goal.z; s.prog = s.len; } if (Math.hypot(p.x - v.x, p.z - v.z) > 3) { p.x = v.x + .8; p.z = v.z + .5; } } s.step(1 / 60, { mx: 0, mz: 0, yaw: 0 }); s.events.length = 0;
    }
    if (!s.over) err(id, art, 'hängt', s.legs[s.leg].name, 'struck', s.struck, 'alarm', s.alarm, 'szene', s.scene?.k, 'gefahr', s.gefahr);
  }
}
const B = {}; for (const id in ORTE) { const O = ORTE[id]; if (!O.r) continue; const L = B[id] = new Set(); for (let x = O.r[0] + 1; x < O.r[2]; x += 2) for (let z = O.r[1] + 1; z < O.r[3]; z += 2) { const k = untergrund({ drin: true, ort: id, m: {} }, { x, z }, O.art === 'rain'); if (!KLANG[k]) err('Boden', id, k); L.add(k); } }
for (const [o, k] of [['gehoeft', 'matsch'], ['marina', 'sand'], ['marina', 'holz'], ['turnhalle', 'holz'], ['hotel', 'teppich'], ['hotel', 'hart'], ['motel', 'nass'], ['hafen', 'asphalt'], ['villa', 'pflaster']]) if (!B[o].has(k)) err(o, 'ohne', k, [...B[o]].join());
const b = readFileSync(new URL('../ton/klang.bin', import.meta.url)), I = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()); for (const k in KLANG) for (const q of KLANG[k].slice(0, 2)) { let j = 0; while (I[q + '.' + j]) j++; if (j < 4) err('zu wenige Aufnahmen', q, j); }
console.log(n, 'Enden geprüft,', Object.entries(B).map(([k, v]) => k + ':' + [...v].join('+')).join(' ')); console.log(bad ? bad + ' FEHLER' : 'Alle Missionen enden, alle Böden klingen'); process.exitCode = bad ? 1 : 0;
