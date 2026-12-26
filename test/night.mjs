// Kampfnacht ohne Grafik. node test/night.mjs [wach|blind|vorsicht] [Anzahl]
// wach: enttarnt Falks Leute und hält den Störer auf, blind: bleibt nur bei Kevin, vorsicht: lässt ihn am Parkplatz warten und sieht erst nach
import { Nav, buildProps, dist, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { judge } from '../js/career.js';
const how = process.argv[2] || 'wach', N = +(process.argv[3] || 6), M = MISSIONS.kampfnacht, nav = new Nav([...buildProps(), ...solids(M)], without(M)); let bad = 0, wins = 0; const ranks = {}, seen = {};
for (const L of M.legs) for (const q of [L.end, ...L.p]) if (q.x != null && !nav.free(q.x, q.z)) { bad++; console.log('Punkt versperrt', L.name, q); }
for (let k = 0; k < N; k++) {
  const s = new Walk({ nav, seed: 50 + k * 13, mission: M, crowd: 20 }), i = { mx: 0, mz: 0, yaw: 0 }, p = s.player, v = s.vip, T = {}; let n = 0, leg = -1, ko = 0, low = 0, foes = 0; if (process.env.FROM) s.resume(+process.env.FROM);
  while (!s.over && n++ < 60 * 520) {
    if (leg !== s.leg) { leg = s.leg; T[leg] = s.t | 0; } i.strike = i.shield = false; let g = dist(p, v) > 2 ? v : p; const R = s.foes().filter(f => f.state === 'rush').sort((a, b) => dist(a, p) - dist(b, p))[0]; foes = Math.max(foes, s.foes().filter(f => f.state === 'rush').length);
    if (s.scene?.k === 'bout' && how !== 'blind') { const w = s.storm && !s.storm.done ? s.storm : s.ents.find(e => e.state === 'spy') || s.ents.find(e => e === v); g = w; if (w.state === 'spy' && dist(w, p) < 2.4) { w.obs = 2.5; s.talk(w); } }
    if (s.scene?.k === 'falk' && how === 'wach' && !s.scene.go) { g = s.falk; if (dist(p, s.falk) < 2.5 && s.scene.t > 5) s.talk(s.falk); } if (s.hot && dist(p, s.hot.lead) < 2.5 && s.hot.t > 1) s.talk(s.hot.lead); else if (s.hot) g = s.hot.lead;
    if (s.leg === 4 && how === 'vorsicht' && !s.amb) { if (s.prog > 14 && s.cmd !== 'halt') s.order('halt'); if (s.cmd === 'halt') { const f = s.squad.find(e => e.state === 'lot'); if (f) { g = f; if (dist(f, p) < 6 && nav.sight(p.x, p.z, f.x, f.z)) f.known = 1; } } } else if (s.leg === 4 && s.cmd === 'halt' && !s.alarm) s.order('free');
    if (R) { g = R; if (dist(R, p) < 2.6 && n % 12 === 0) i.strike = true; } i.sprint = dist(g, p) > 5; const path = nav.walkLine(p.x, p.z, g.x, g.z) ? null : nav.path(p.x, p.z, g.x, g.z), q = path?.find(o => Math.hypot(o.x - p.x, o.z - p.z) > .7) || g; i.yaw = yawTo(q.x - p.x, q.z - p.z); i.mz = Math.hypot(q.x - p.x, q.z - p.z) > .4 ? 1 : 0; s.step(1 / 60, i);
    if (![p.x, p.z, v.x, v.z, v.hp].every(Number.isFinite)) throw new Error('NaN'); low = Math.max(low, v.y || 0); for (const e of s.events) { const K = e.k + (e.r ? ':' + e.r : '') + (e.l ? ':' + e.l + (e.ok ?? '') : ''); seen[K] = (seen[K] || 0) + 1; if (e.k === 'ko') ko++; } s.events.length = 0;
  }
  const o = s.over; if (o?.win) wins++; if (!o || o.win && !process.env.FROM && (ko !== 1 || Math.abs(low - 1) > .01 || !s.struck || foes !== 3 - s.caught)) { bad++; console.log('FEHLER', k, 'Etappe', s.leg, s.scene?.k, 'prog', s.prog | 0, '/', s.len | 0, v.x.toFixed(1), v.z.toFixed(1), 'ich', p.x.toFixed(1), p.z.toFixed(1), 'ko', ko, 'y', low, 'Gegner', foes, 'enttarnt', s.caught, 'cmd', s.cmd, 'hot', s.hot?.st, 'lage', s.lage?.k); }
  const r = o ? judge(o) : {}; ranks[r.rank || 'verloren'] = (ranks[r.rank || 'verloren'] || 0) + 1; if (process.env.V) console.log(k, JSON.stringify(T), o?.time | 0, 's hp', o?.vip, 'ich', p.hp | 0, 'enttarnt', s.caught, r.rank, r.score, JSON.stringify(r.part));
}
console.log(how, wins, 'von', N, 'gewonnen', JSON.stringify(ranks), JSON.stringify(seen)); process.exitCode = bad ? 1 : 0;
