// Spielt die Laufphase ohne Grafik. node test/walkbot.mjs [gut|faul|schild|abseits] [Anzahl] [Wagen] [Weg] [Vorbereitung]
import { Nav, buildProps, dist, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { valid } from '../js/plan.js';
const how = process.argv[2] || 'gut', N = +(process.argv[3] || 10), nav = new Nav(buildProps()), plan = valid({ prep: 'armor', ...Object.fromEntries(['car', 'walk', 'prep'].map((k, i) => [k, process.argv[4 + i]]).filter(o => o[1])) }); let win = 0, T = 0, hp = 0, stuck = 0;
for (let k = 0; k < N; k++) {
  const s = new Walk({ nav, plan, seed: 100 + k }), i = { mx: 0, mz: 0, yaw: 0 }, D = 1 / 60; let n = 0, still = 0; while (!s.over && n++ < 60 * 300) {
    const p = s.player, th = s.foes().filter(f => f.state === 'rush').sort((a, b) => dist(a, s.vip) - dist(b, s.vip))[0]; i.strike = i.shield = i.sprint = false; let g = s.at(Math.min(s.len, s.prog + 3)); if (s.len - s.prog < 5) g = s.goal; if (how === 'abseits' && s.t < 25) g = { x: 27, z: -45 };
    if (th && (how === 'gut' || how === 'abseits')) { g = th; if (dist(th, p) < 2.6 && n % 12 === 0) i.strike = true; i.sprint = dist(th, p) > 4; } if (th && how === 'schild') i.shield = true;
    const path = nav.walkLine(p.x, p.z, g.x, g.z) ? null : nav.path(p.x, p.z, g.x, g.z), q = path?.find(o => Math.hypot(o.x - p.x, o.z - p.z) > .7) || g; i.yaw = yawTo(q.x - p.x, q.z - p.z); i.mz = Math.hypot(q.x - p.x, q.z - p.z) > .4 ? 1 : 0; const x = p.x, z = p.z; s.step(D, i); if (![p.x, p.z, s.vip.x, s.vip.z].every(Number.isFinite)) throw new Error('NaN'); if (Math.hypot(p.x - x, p.z - z) < .002 && !i.shield) still++; s.events.length = 0;
  }
  if (s.over?.win) { win++; T += s.over.time; hp += s.over.vip; } if (!s.over || still > 600) { stuck++; console.log('hängt', k, s.player.x.toFixed(1), s.player.z.toFixed(1), 'prog', s.prog | 0, '/', s.len | 0, 'still', still, s.foes().map(f => f.state + dist(f, s.vip).toFixed(1))); }
}
console.log(how, plan.car, plan.walk, plan.prep, `${win}/${N} gewonnen`, 'Zeit', (T / win).toFixed(0), 's, Schutzperson', (hp / win).toFixed(0), '%', 'hängt', stuck);
