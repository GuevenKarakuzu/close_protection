// Bleibt die Schutzperson irgendwo hängen? node test/stuck.mjs [wiegen|sommer] [Anzahl] [Start]
import { Nav, buildProps, dist } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { valid } from '../js/plan.js';
const id = process.argv[2] || 'wiegen', N = +(process.argv[3] || 24), S0 = +(process.argv[4] || 0), M = MISSIONS[id], nav = new Nav([...buildProps(), ...solids(M)]), P = ['carM', 'carO', 'carW']; let bad = 0;
for (let k = S0; k < S0 + N; k++) {
  const s = new Walk({ nav, seed: k * 7919 + 3, mission: M.legs ? M : null, plan: valid({ car: P[k % 3], walk: k % 2 ? 'markt' : 'gassen' }), crowd: 20 }), i = { mx: 0, mz: 0, yaw: 0 }; let ref = { x: s.vip.x, z: s.vip.z }, t = 0, worst = 0, at = null;
  for (let n = 0; n < 60 * 420 && !s.over; n++) { const p = s.player, v = s.vip, d = dist(p, v); s.waves = []; s.will = false; s.lone = 0; if (s.hot && s.hot.t > 1.5) s.settle('calm'); if (d > 9) { p.x = v.x + 1.6; p.z = v.z + .8; } i.yaw = Math.atan2(-(v.x - p.x), -(v.z - p.z)); i.mz = d > 2 ? 1 : 0; s.step(1 / 60, i); s.events.length = 0; if (dist(v, ref) > .7 || s.meet || s.scene || s.hot || s.stops[0]?.t) { ref = { x: v.x, z: v.z }; t = 0; } else { t += 1 / 60; if (t > worst) { worst = t; at = [v.x.toFixed(1), v.z.toFixed(1), 'cmd ' + s.cmd, 'Halt ' + s.stops.length, s.vip.look?.role || '', s.ents.filter(e => e !== v && dist(e, v) < 1.6).map(e => e.role + (e.fixed ? '!' : '') + (e.fan ? '/' + e.fan.kind : '')).join()].join(' '); } } }
  if (worst > 6 || !s.over?.win) { bad++; console.log('Lauf', k, 'steht', worst.toFixed(1), 's bei', at, s.over?.win ? '' : 'nicht angekommen'); }
}
console.log(id, N - bad, 'von', N, 'ohne Hänger'); process.exitCode = bad ? 1 : 0;
