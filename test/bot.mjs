// Headless-Bot: spielt jede Mission viele Male durch, um Sackgassen und Balancing zu prüfen.
import { Nav, buildProps, routeVia, NODES, dist, yawTo, rng } from '../js/world.js'; import { MISSIONS, sideJob } from '../js/data.js'; import { Sim } from '../js/sim.js';
const nav = new Nav(buildProps()); for (const k in NODES) if (!nav.free(...NODES[k])) console.log('NODE BLOCKED', k);
const smart = process.argv[2] !== 'idle', N = +(process.argv[3] || 20), dt = 1 / 60; const jobs = MISSIONS.filter(m => !m.driveOnly); { const R = rng(5); for (let i = 1; i < 5; i++) jobs.push(sideJob(i, i, R)); }
const only = process.argv[4]; for (const [ji, m] of jobs.entries()) { if (only && ji % 4 !== +only) continue;
  const o = { win: 0, rank: {}, why: {}, t: 0, hp: 0, eng: 0, prev: 0, ms: 0 };
  for (let k = 0; k < N; k++) {
    const goal = m.stops.at(-1).n, car = m.id === 'm4' ? 'carM' : 'carO', plan = { out: routeVia([m.start, ...m.stops.map(s => s.n)], []), back: routeVia([goal, car], []), car, safes: ['rathaus', 'polizei'], recon: {} };
    const s = new Sim({ mission: m, plan, nav, seed: 100 + k * 7, gear: m.tier > 1 ? ['spray', 'vest1', 'taser'] : m.id === 'm2' ? ['vest1'] : [], skills: { fight: Math.min(3, m.tier - 1), guard: Math.min(3, m.tier - 1), sense: 1, body: 1 } });
    const I = { yaw: 0, pitch: 0, mx: 0, mz: 0, actions: [] }; const t0 = performance.now(); let hold = 0;
    while (!s.over && s.t < 900) {
      const p = s.player, v = s.vip; I.actions = []; I.fire = I.block = I.cover = I.sprint = I.grab = false; I.mx = I.mz = 0;
      const go = (x, z, r, run) => { const d = Math.hypot(x - p.x, z - p.z); if (d < r) return; let tx = x, tz = z; if (!nav.walkLine(p.x, p.z, x, z)) { if (!p.bp || (s.t - p.bt) > .5) { p.bp = nav.path(p.x, p.z, x, z); p.bt = s.t; } if (p.bp?.length) { if (p.bp.length > 1 && dist(p.bp[0], p) < .8) p.bp.shift(); tx = p.bp[0].x; tz = p.bp[0].z; } } const a = yawTo(tx - p.x, tz - p.z) - I.yaw; I.mx = -Math.sin(a); I.mz = Math.cos(a); I.sprint = run; };
      const foe = s.active().sort((a, b) => dist(a, v) - dist(b, v))[0], sus = smart && s.hostiles.find(a => !a.commit && dist(a, v) < 14 && nav.sight(p.x, p.z, a.x, a.z));
      if (smart && foe) { I.yaw = yawTo(foe.x - p.x, foe.z - p.z); const d = dist(foe, p); if (foe.stag > 0 && d < 2) I.actions.push('use'); else if (foe.kind === 'gun') { if (s.inv.gun != null) { if (p.weapon !== 'gun') I.actions.push('swap'); else if (foe.aim > .3 || foe.first) I.fire = s.cool <= 0 && s.R() < .06; I.cover = dist(p, v) < 4; } else I.cover = true; if (!I.cover) go(v.x, v.z, 1, true); } else { if (p.weapon !== 'fist') I.actions.push('swap'); if (foe.wind > 0 && foe.wind < .25 && s.R() < .5) I.block = true; else if (d < 1.9) I.fire = true; go(foe.x, foe.z, 1.2, d > 4); } }
      else if (sus && k % 2) { I.yaw = yawTo(sus.x - p.x, sus.z - p.z); go(sus.x, sus.z, 2, false); if (s.ctx?.k === 'talk' && s.ctx.a === sus && s.cueCount(sus) > 1) I.actions.push('use'); }
      else { I.yaw = v.yaw + Math.sin(s.t * .7) * .8; go(v.x + Math.cos(v.yaw) * 1.4, v.z - Math.sin(v.yaw) * 1.4, .5, dist(p, v) > 5); }
      if (s.ctx?.k === 'car' && !s.ctx.early && !s.alarm) I.actions.push('use'); s.step(dt, I); s.events.length = 0;
      if (!isFinite(v.x + p.x)) { console.log(m.id, s.t, 'p', p.x, p.vx, p.kx, p.stamina, p.pitch, 'v', v.x, v.vx, v.kx, v.mode, v.pose, s.prog, I); process.exit(1); };
    }
    o.ms += performance.now() - t0; o.t += s.t; if (!s.over) { o.why['TIMEOUT ' + [s.leg, s.prog | 0, s.legs[s.leg].len | 0, s.vip.mode, s.vip.x | 0, s.vip.z | 0, s.alarm.toFixed(1), s.hostiles.map(h => h.kind + h.x.toFixed() + ',' + h.z.toFixed())].join(' ')] = 1; continue; } const r = s.over; o.win += r.win; o.rank[r.rank] = (o.rank[r.rank] || 0) + 1; if (!r.win) o.why[r.reason] = (o.why[r.reason] || 0) + 1; o.hp += r.stats.hp; o.eng += r.stats.engaged; o.prev += r.stats.prevented;
  }
  console.log(m.id, m.tier, 'win', o.win + '/' + N, 'Ø', (o.t / N | 0) + 's', 'vipHP', o.hp / N | 0, 'kontakt', (o.eng / N).toFixed(1), 'verhindert', (o.prev / N).toFixed(1), JSON.stringify(o.rank), JSON.stringify(o.why), 'ms/step', (o.ms / (o.t * 60)).toFixed(3));
}
