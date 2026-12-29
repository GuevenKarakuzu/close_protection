// Bühnen: Treppe hinauf, Sprung herunter, feste Posten des Teams während einer Rede. node test/buehne.mjs
import { Nav, buildProps, dist, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js';
let bad = 0; const err = (...a) => { bad++; console.log('FEHLER', ...a); };
for (const [id, M] of Object.entries(MISSIONS)) {
  if (!M.akt) continue; const plan = planOf(M, {}); for (const [l, L] of M.build(plan).entries()) {
    if (L.scene?.k !== 'rede') continue; const s = new Walk({ nav: new Nav([...buildProps(), ...solids(M)], without(M)), seed: 7, mission: M, plan, crowd: M.crowd }), p = s.player, v = s.vip, i = { mx: 0, mz: 0, yaw: 0 }; if (l) s.resume(l); for (let n = 0; n < 60 * 20 && s.scene?.k === 'gate'; n++) s.step(1 / 60, i);
    // Gleich zur Szene, Störungen abschalten
    s.beats = []; s.real.leg = -1; Object.assign(v, { x: s.goal.x, z: s.goal.z }); p.x = v.x; p.z = v.z + .5; s.alarm = 0; for (const e of s.ents) if (e.role === 'foe') e.gone = 1; for (let n = 0; n < 300 && s.scene?.k !== 'rede'; n++) { p.x = v.x + .6; p.z = v.z; s.step(1 / 60, i); } const X = s.scene; if (X?.k !== 'rede') { err(id, 'Szene beginnt nicht', s.scene?.k); continue; } X.beats = []; X.b = [];
    const zu = (g, sek, stop = .5) => { for (let n = 0; n < sek * 60 && s.scene === X; n++) { if (dist(p, g) < stop) return true; const path = s.nav.walkLine(p.x, p.z, g.x, g.z) ? null : s.nav.path(p.x, p.z, g.x, g.z), q = path?.find(o => Math.hypot(o.x - p.x, o.z - p.z) > .7) || g; i.yaw = yawTo(q.x - p.x, q.z - p.z); i.mz = 1; s.step(1 / 60, i); if (X.b) X.b = []; } return false; };
    const P = X.platz, b = s.flaechen.find(f => P[0] > f.r[0] && P[0] < f.r[2] && P[1] > f.r[1] && P[1] < f.r[3]); let hoch = '-', runter = '-'; X.dur = 1e3;
    if (b) { hoch = zu({ x: P[0] + 1.2, z: P[1] }, 40, .8) && Math.abs(p.y - b.h) < .05; if (!hoch) err(id, 'kommt nicht hinauf', p.x.toFixed(1), p.z.toFixed(1), p.y); }
    i.mz = 0; for (let n = 0; n < 60 * 45; n++) s.step(1 / 60, i); if (s.team.length && !X.posten?.every(Boolean)) err(id, 'Posten fehlt', JSON.stringify(X.posten)); const O = s.team.map(e => [e.x, e.z]); let weg = 0; for (let n = 0; n < 60 * 12; n++) { s.step(1 / 60, i); s.team.forEach((e, k) => weg = Math.max(weg, Math.hypot(e.x - O[k][0], e.z - O[k][1]))); } s.team.forEach((e, k) => { const q = X.posten?.[k]; if (q && dist(e, q) > 1) err(id, e.name, 'nicht am Posten', e.x.toFixed(1), e.z.toFixed(1), JSON.stringify(q)); }); if (weg > .5) err(id, 'Team wandert', weg.toFixed(2));
    if (b && hoch) { p.x -= .8; i.yaw = Math.PI; i.mz = 1; let tief = 0; for (let n = 0; n < 60 * 6 && !tief; n++) { s.step(1 / 60, i); if (p.y < .01) tief = 1; } runter = !!tief; if (!tief) err(id, 'kommt nicht herunter', p.x.toFixed(1), p.z.toFixed(1), p.y); }
    console.log(id, X.film || L.name, 'hinauf', hoch, 'herunter', runter, 'Team', s.team.map(e => [e.x.toFixed(1), e.z.toFixed(1), (e.y || 0).toFixed(1)].join('/')).join('  '));
  }
}
process.exitCode = bad ? 1 : 0;
