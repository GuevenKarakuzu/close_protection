// Laufphase als reine Simulation: gehen, begleiten, abwehren, decken. Kein Rendering, läuft auch in Node (test/walkbot.mjs).
import { rng, clamp, dist, yawTo, angDiff, NODES, ADJ, CARS, edgeOf, BOUNDS } from './world.js';
export const ROUTE = ['cafe', 'k2', 'm6', 'm5', 'juwel', 'm4', 'mode', 'm3', 's3', 'carW'];
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
export const SPEED = { stroll: 1.35, walk: 2.35, sprint: 5.5, shield: 1.5 };

export class Walk {
  constructor({ nav, seed = 1, crowd = 30 }) {
    Object.assign(this, { nav, R: rng(seed), t: 0, events: [], ents: [], over: null, id: 0, alarm: 0, stats: { shoved: 0, hits: 0, bumped: 0 }, cool: 0, free: 0 });
    let s = 0; this.path = ROUTE.map((k, i) => { const p = { x: NODES[k][0], z: NODES[k][1] }; if (k === 'carW') Object.assign(p, { x: CARS.carW.ex, z: CARS.carW.ez }); if (i) { const q = NODES[ROUTE[i - 1]]; s += Math.hypot(p.x - q[0], p.z - q[1]); } p.s = s; return p; }); this.len = s; this.prog = 0; this.goal = this.path.at(-1);
    const a = this.path[0]; this.player = this.ent('player', a.x + .2, a.z + 1.6, { hp: 100, stam: 1 }); this.vip = this.ent('vip', a.x + 1.5, a.z + 1.2, { hp: 100 }); this.player.yaw = this.vip.yaw = Math.PI * .5;
    this.nfoe = seed % 6; this.waves = [{ s: 30, n: 1 }, { s: 78, n: 1 }, { s: 122, n: 2 }, { s: 164, n: 2 }]; for (let i = 0; i < crowd; i++) this.addWalker(true);
  }
  ent(role, x, z, o = {}) { const e = { id: ++this.id, role, x, z, vx: 0, vz: 0, kx: 0, kz: 0, yaw: 0, spd: 0, r: .3, stag: 0, crouch: 0, strike: 0, act: null, look: null, state: '', ...o }; this.ents.push(e); return e; }
  ev(k, o = {}) { this.events.push({ k, ...o }); }
  at(s) { const p = this.path; for (let i = 1; i < p.length; i++) if (s <= p[i].s) { const k = (s - p[i - 1].s) / (p[i].s - p[i - 1].s); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, z: p[i - 1].z + (p[i].z - p[i - 1].z) * k }; } return p.at(-1); }
  // Passanten laufen auf dem Straßennetz und werden hinter Häusern oder in der Ferne neu eingesetzt
  addWalker(first, e) {
    const R = this.R, P = this.player; for (let k = 0; k < 40; k++) {
      const n = R.pick(Object.keys(NODES)), o = R.pick(ADJ[n]); if (R() > o.e.crowd + .12) continue; const A = NODES[n], B = NODES[o.to], u = R(), w = Math.min(o.e.w, 13) / 2 - 1.2, off = R.range(-w, w), L = o.e.len, x = A[0] + (B[0] - A[0]) * u - (B[1] - A[1]) / L * off, z = A[1] + (B[1] - A[1]) * u + (B[0] - A[0]) / L * off, d = Math.hypot(x - P.x, z - P.z);
      if (!this.nav.free(x, z) || d > 62 || d < (first ? 4 : 26) || (!first && d < 48 && this.nav.sight(P.x, P.z, x, z))) continue; e ??= this.ent('civ', x, z); Object.assign(e, { x, z, to: o.to, from: n, pace: R.range(1.05, 1.55), vx: 0, vz: 0, path: null, state: 'walk' }); this.aim(e); return e;
    } if (first) return null; e.wait = 1; return e;
  }
  aim(e) { const ed = edgeOf(e.from, e.to), B = NODES[e.to], w = Math.min(ed?.w ?? 6, 13) / 2 - 1.3; e.gx = clamp(B[0] + this.R.range(-w, w), -98, 98); e.gz = clamp(B[1] + this.R.range(-w, w), -55.5, 47); }
  go(e, x, z, speed, dt, stop = .35, acc = 7) {
    const d = Math.hypot(x - e.x, z - e.z); if (d < stop) { this.steer(e, 0, 0, dt, acc); return true; } e.pt = (e.pt ?? 0) - dt;
    if (e.pt <= 0 || Math.hypot((e.px ?? 1e9) - x, (e.pz ?? 1e9) - z) > 2) { e.pt = .5 + (e.id % 7) * .05; e.px = x; e.pz = z; e.path = this.nav.walkLine(e.x, e.z, x, z) ? null : this.nav.path(e.x, e.z, x, z); }
    let tx = x, tz = z; if (e.path?.length) { while (e.path.length > 1 && Math.hypot(e.path[0].x - e.x, e.path[0].z - e.z) < .8) e.path.shift(); tx = e.path[0].x; tz = e.path[0].z; } const q = Math.hypot(tx - e.x, tz - e.z) || 1; this.steer(e, (tx - e.x) / q * speed, (tz - e.z) / q * speed, dt, acc); return false;
  }
  steer(e, vx, vz, dt, acc) {
    const m = Math.hypot(vx, vz); if (m > .1) for (const b of this.ents) { if (b === e || b.gone || (e.role === 'foe' && b === this.vip) || (e === this.vip && b === this.player)) continue; const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz); if (d > 2.3 || d < .01) continue; const f = (dx * vx + dz * vz) / (d * m); if (f < .25) continue; const side = (dx * -vz + dz * vx) >= 0 ? 1 : -1, k = (2.3 - d) * .75 * f; vx += side * vz / m * k; vz += -side * vx / m * k; }
    const a = 1 - Math.exp(-acc * dt); e.vx += (vx - e.vx) * a; e.vz += (vz - e.vz) * a;
  }
  turn(e, yaw, k, dt) { e.yaw += angDiff(yaw, e.yaw) * (1 - Math.exp(-k * dt)); }
  foes() { return this.ents.filter(e => e.role === 'foe' && !e.gone && e.state !== 'flee'); }
  near() { let b = null, bd = 14; for (const f of this.foes()) if (f.state === 'rush') { const d = dist(f, this.vip); if (d < bd) { bd = d; b = f; } } return b; }

  step(dt, inp) {
    this.t += dt; if (this.over) { for (const e of this.ents) { this.steer(e, 0, 0, dt, 5); this.move(e, dt); } return; }
    this.playerStep(dt, inp); this.vipStep(dt); for (const e of this.ents) { if (e.role === 'civ') this.civStep(e, dt); else if (e.role === 'foe') this.foeStep(e, dt); }
    for (const e of this.ents) this.move(e, dt); this.separate(); this.ents = this.ents.filter(e => !e.gone); this.director(dt);
    if (this.vip.hp <= 0) this.end(false); else if (dist(this.vip, this.goal) < 2.6 && dist(this.player, this.goal) < 4.5 && !this.alarm) this.end(true);
  }
  end(win) { const s = this.stats; this.over = { win, vip: Math.round(this.vip.hp), time: this.t, ...s }; this.ev('over', { win }); }

  // Direkte, analoge Bewegung: schnell anlaufen, sofort bremsen, Richtungswechsel ohne Rutschen
  playerStep(dt, i) {
    const p = this.player; this.cool = Math.max(0, this.cool - dt); let l = Math.min(1, Math.hypot(i.mx, i.mz)), fx = -Math.sin(i.yaw), fz = -Math.cos(i.yaw), dx = 0, dz = 0;
    if (l > .05) { const n = Math.hypot(i.mx, i.mz); dx = (Math.cos(i.yaw) * i.mx + fx * i.mz) / n; dz = (-Math.sin(i.yaw) * i.mx + fz * i.mz) / n; } else l = 0;
    p.sprint = i.sprint && l > .5 && p.stam > (p.sprint ? 0 : .15) && !i.shield; p.stam = clamp(p.stam + (p.sprint ? -dt / 9 : dt / 5), 0, 1); const top = i.shield ? SPEED.shield : p.sprint ? SPEED.sprint : i.stroll ? SPEED.stroll : SPEED.walk, v = top * l;
    this.shield = !!i.shield && dist(p, this.vip) < 6 && this.vip.hp > 0; const th = this.near();
    if (this.shield) { // zwischen Angreifer und Schutzperson stellen
      const V = this.vip, a = th ? Math.atan2(th.x - V.x, th.z - V.z) : Math.atan2(p.x - V.x, p.z - V.z), tx = V.x + Math.sin(a) * .62, tz = V.z + Math.cos(a) * .62, k = 9; let ux = (tx - p.x) * k, uz = (tz - p.z) * k; const s = Math.hypot(ux, uz); if (s > 6.4) { ux *= 6.4 / s; uz *= 6.4 / s; } p.vx = damp(p.vx, ux, 18, dt); p.vz = damp(p.vz, uz, 18, dt); V.push = [dx * v, dz * v]; this.turn(p, th ? yawTo(th.x - p.x, th.z - p.z) : yawTo(Math.sin(a), Math.cos(a)), 14, dt);
    } else {
      this.vip.push = null; const cur = Math.hypot(p.vx, p.vz), acc = !l ? 13 : v > cur ? 9 : 11; p.vx = damp(p.vx, dx * v, acc, dt); p.vz = damp(p.vz, dz * v, acc, dt); if (!l && Math.hypot(p.vx, p.vz) < .06) p.vx = p.vz = 0;
      if (p.strike > 0 && p.tgt) this.turn(p, yawTo(p.tgt.x - p.x, p.tgt.z - p.z), 22, dt); else if (l) this.turn(p, i.fp ? this.fpYaw(i.yaw, yawTo(dx, dz)) : yawTo(dx, dz), p.sprint ? 9 : 12, dt); else if (i.fp) this.turn(p, i.yaw, 10, dt);
    }
    p.back = i.fp && l && Math.abs(angDiff(yawTo(dx, dz), i.yaw)) > 1.9; if (p.strike > 0) { const was = p.strike; p.strike -= dt; if (was > .30 && p.strike <= .30) this.hit(); }
    if (i.strike && this.cool <= 0) this.lunge(i.yaw);
  }
  fpYaw(cam, dir) { const d = angDiff(dir, cam), b = Math.abs(d) > 1.9; return cam + (b ? angDiff(dir + Math.PI, cam) : clamp(d, -1, 1)); }
  lunge(yaw) {
    const p = this.player; this.cool = .5; p.strike = .46; p.tgt = null; let best = 0; for (const e of this.ents) { if (e === p || e === this.vip || e.state === 'flee' || e.role === 'civ' && e.fixed) continue; const d = dist(e, p); if (d > (e.role === 'foe' ? 2.9 : 1.35)) continue; const a = Math.abs(angDiff(yawTo(e.x - p.x, e.z - p.z), yaw)), w = (e.role === 'foe' ? 3 : .6) + (1.2 - a) * .8 - d * .5; if (e.role === 'civ' && a > .5) continue; if (w > best) { best = w; p.tgt = e; } }
    if (p.tgt) { const d = dist(p, p.tgt), k = clamp((d - .75) * 7, 0, 9) / (d || 1); p.kx += (p.tgt.x - p.x) * k; p.kz += (p.tgt.z - p.z) * k; } this.ev('swing');
  }
  hit() {
    const p = this.player, e = p.tgt; if (!e || dist(p, e) > 1.75) return; const d = dist(p, e) || 1, nx = (e.x - p.x) / d, nz = (e.z - p.z) / d; if (e.role === 'civ') { e.kx += nx * 3; e.kz += nz * 3; e.stag = .8; this.stats.bumped++; this.ev('bump', { x: e.x, z: e.z }); return; }
    e.kx += nx * 7.5; e.kz += nz * 7.5; e.stag = 1.05; e.hits = (e.hits || 0) + 1; this.ev('shove', { x: e.x, z: e.z }); this.free = .06; if (e.hits >= 2) { this.flee(e); this.stats.shoved++; }
  }
  flee(e) { e.state = 'flee'; const n = Object.values(NODES).map(q => ({ x: q[0], z: q[1] })).filter(q => dist(q, this.player) > 40).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.gx = n.x; e.gz = clamp(n.z, -55.5, 47); this.ev('beaten', { x: e.x, z: e.z }); }
  vipStep(dt) {
    const v = this.vip, p = this.player, d = dist(v, p); v.stag = Math.max(0, v.stag - dt); v.crouch = this.shield ? 1 : 0; const th = this.near(); v.look = th && this.alarm ? th : d < 5 && p.spd < .3 ? p : null;
    if (this.shield) { const [x, z] = v.push || [0, 0]; this.steer(v, x * .8, z * .8, dt, 8); if (th) this.turn(v, yawTo(v.x - th.x, v.z - th.z), 6, dt); return; }
    // Geht neben dem Spieler auf der kamerafernen Seite, wird es eng, dahinter
    const mv = p.spd > .35; if (mv) { v.hx = damp(v.hx ?? p.vx, p.vx / p.spd, 3, dt); v.hz = damp(v.hz ?? p.vz, p.vz / p.spd, 3, dt); } const hx = v.hx ?? -1, hz = v.hz ?? 0; const sd = -(this.side ?? 1); let tx = p.x - hx * .1 - hz * .92 * sd, tz = p.z - hz * .1 + hx * .92 * sd; if (!this.nav.free(tx, tz)) { tx = p.x - hx * 1.15; tz = p.z - hz * 1.15; } if (!this.nav.free(tx, tz)) { tx = p.x; tz = p.z; }
    const q = Math.hypot(tx - v.x, tz - v.z), sp = clamp(p.spd + (q - .25) * 1.7, 0, this.alarm ? 5.4 : 5.2); if (!mv && q < .9) { this.steer(v, 0, 0, dt, 8); } else this.go(v, tx, tz, sp, dt, .22, 8);
  }
  civStep(e, dt) {
    if (e.fixed) return; if (e.wait) { e.wait -= dt; if (e.wait <= 0) { e.wait = 0; this.addWalker(false, e); } return; } const d = dist(e, this.player); e.stag = Math.max(0, e.stag - dt); if (e.stag) return this.steer(e, 0, 0, dt, 6);
    if (d > 66) return this.addWalker(false, e); const scare = this.alarm && dist(e, this.vip) < 9; e.look = scare ? this.vip : d < 4.5 && e.id % 3 === 0 ? this.vip : null; const s = scare ? 3.1 : e.pace;
    if (this.go(e, e.gx, e.gz, s, dt, .9, 5)) { const o = ADJ[e.to].filter(q => q.to !== e.from && this.R() < q.e.crowd + .15), n = o.length ? this.R.pick(o) : ADJ[e.to][0]; e.from = e.to; e.to = n.to; this.aim(e); }
  }
  foeStep(e, dt) {
    const v = this.vip, d = dist(e, v); e.stag = Math.max(0, e.stag - dt); e.look = e.state === 'flee' ? null : v; if (e.stag) { this.steer(e, 0, 0, dt, 5); return; }
    if (e.state === 'flee') { if (this.go(e, e.gx, e.gz, 5, dt, 1.5, 6) || dist(e, this.player) > 45) e.gone = 1; return; }
    if (e.state === 'stalk') { this.go(e, v.x, v.z, 1.45, dt, .5, 5); if (d < e.trig || e.hits) { e.state = 'rush'; this.ev('alarm', { x: e.x, z: e.z }); } return; }
    // Angriff
    if (this.shield && dist(e, this.player) < 1.25) { const k = dist(e, this.player) || 1; e.kx += (e.x - this.player.x) / k * 5; e.kz += (e.z - this.player.z) / k * 5; e.stag = .75; e.hits = (e.hits || 0) + .5; this.ev('blocked', { x: e.x, z: e.z }); if (e.hits >= 2) { this.flee(e); this.stats.shoved++; } return; }
    if (d > .95) { this.go(e, v.x, v.z, 3.9, dt, .8, 6); e.wind = .38; e.grab = d < 1.7; } else { this.steer(e, v.vx, v.vz, dt, 10); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 14, dt); e.grab = true; e.wind -= dt; if (e.wind <= 0) { e.wind = 1.1; v.hp -= 17; v.stag = .5; v.kx += (v.x - e.x) * 2.5; v.kz += (v.z - e.z) * 2.5; this.stats.hits++; this.ev('hurt', { x: e.x, z: e.z }); } }
  }
  director(dt) {
    // Fortschritt entlang der Route: nächster Punkt voraus
    for (let s = this.prog, b = dist(this.player, this.at(s)); s < Math.min(this.len, this.prog + 9); s += .75) { const d = dist(this.player, this.at(s)); if (d < b) { b = d; this.prog = s; } }
    const w = this.waves[0]; if (w && this.prog >= w.s && !this.foes().length) { this.waves.shift(); for (let i = 0; i < w.n; i++) this.spawn(i); }
    const on = this.foes().some(f => f.state === 'rush'); if (on) this.alarm = .8; else if (this.alarm > 0) { this.alarm = Math.max(0, this.alarm - dt); if (!this.alarm) this.ev('clear'); }
  }
  spawn(i) { for (let k = 0; k < 30; k++) { const back = i % 2 === 1, c = this.at(clamp(this.prog + (back ? -11 : 17) + this.R.range(-2, 3), 0, this.len)), x = c.x + this.R.range(-4, 4), z = c.z + this.R.range(-3.6, 3.6); if (this.nav.free(x, z) && Math.hypot(x - this.vip.x, z - this.vip.z) > 8 && this.nav.walkLine(x, z, c.x, c.z)) return this.ent('foe', x, z, { n: this.nfoe++, state: 'stalk', trig: this.R.range(6, 8.5), yaw: yawTo(this.vip.x - x, this.vip.z - z) }); } }
  move(e, dt) {
    if (e.fixed) return; e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const f = Math.exp(-5.5 * dt); e.kx *= f; e.kz *= f; this.nav.collide(e, e.r); e.spd = Math.hypot(e.vx, e.vz);
    if (e.role !== 'player' && e.spd > .3 && !e.stag && !(e === this.vip && this.shield)) this.turn(e, yawTo(e.vx, e.vz), 9, dt);
  }
  separate() { // Der Spieler wird nie blockiert, andere weichen
    const A = this.ents, w = e => e.fixed ? 0 : e.role === 'player' ? .06 : e.role === 'vip' ? .35 : 1; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j], dx = b.x - a.x, dz = b.z - a.z, m = (this.shield && a.role !== 'civ' && b.role !== 'civ' && a.role !== 'foe' && b.role !== 'foe') ? .4 : .54, d = Math.hypot(dx, dz); if (d >= m || d < 1e-5) continue; const s = w(a) + w(b); if (!s) continue; const k = (m - d) / d / s; a.x -= dx * k * w(a); a.z -= dz * k * w(a); b.x += dx * k * w(b); b.z += dz * k * w(b); }
  }
}
