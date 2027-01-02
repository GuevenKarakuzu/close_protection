// Mitfahrt: Der Klient fährt selbst, du sitzt daneben. Ein Wagen folgt euch, wer ihn meldet, bekommt einen Hinweis für später.
import { clamp, yawTo, angDiff } from './world.js';
export const WAY = { name: 'Parkstraße', goal: '22', p: ['03', '02', '12', '22'] };
// Fahrer: folgt der Route, bremst vor Kurven und hinter langsamen Wagen
export function pilot(s, M) {
  const c = s.me, q = s.at(s.s + 9 + Math.max(0, c.f) * .55, 3), T = s.turn(), a = angDiff(yawTo(q.x - c.x, q.z - c.z), c.yaw), fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); let v = 14.5, side = 0; if (T.d < 10 + c.f * 1.5 && !T.goal) v = 8.5;
  for (const u of s.cars) { if (u === c || u.kind === 'shade') continue; const x = u.x - c.x, z = u.z - c.z, d = x * fx + z * fz, l = x * -fz + z * fx; if (d > 2 && d < 8 + c.f * 1.1 && Math.abs(l) < 2.6) { side = l > 0 ? .28 : -.28; if (u.f < 3) v = Math.min(v, 8); } } v = Math.min(v, 6.5 + 30 * Math.max(0, 1 - Math.abs(a) * 1.15));
  if (M.rev > 0) { M.rev -= 1 / 60; return { thr: -1, steer: -M.rs, hb: false, actions: [] }; } if (Math.abs(c.f) < .8 && s.t > 2) { M.st += 1 / 60; if (M.st > 1.2) { M.rev = 1.3; M.st = 0; M.rs = Math.sign(a) || 1; } } else M.st = 0;
  return { thr: c.f < v ? .8 : c.f > v + 2 ? -.6 : 0, steer: a * 2.4 + side, hb: false, actions: [] };
}
export const TALK = [[1.2, 'Steig ein, schnall dich an. Und frag nicht, warum du keinen Dienstwagen hast.'], [7, 'Auf der Baustelle ist dicke Luft. Drei Wochen Verzug und vierzehn Mann, die Geld wollen.'], [14, 'Einen habe ich rausgeworfen. Pfuscher. Elf Jahre dabei, und dann so eine Wand.'], [22, 'Wenn ich rede, lass mich reden. Wenn einer laut wird, bist du dran.']];
export class Ride {
  constructor(sim, hat, on) { Object.assign(this, { sim, hat, on, M: { rev: 0, st: 0, rs: 1 }, log: [], i: 0, far: 0, got: false, wait: 0, done: false }); sim.cars = sim.cars.filter(c => c === sim.me || Math.hypot(c.x - sim.me.x, c.z - sim.me.z) > 26); this.car = null; this.from = 7 + Math.random() * 4; }
  input() { return pilot(this.sim, this.M); }
  // Der Verfolger fährt genau die Spur nach, mit wechselndem Abstand
  step(dt) {
    const s = this.sim, m = s.me, L = this.log; this.far += Math.abs(m.f) * dt; const l = L.at(-1); if (!l || this.far - l.s > .5) L.push({ x: m.x, z: m.z, yaw: m.yaw, s: this.far }); while (this.i < TALK.length && s.t >= TALK[this.i][0]) this.on('say', TALK[this.i++][1]); this.wait -= dt;
    if (!this.car && s.t > this.from && this.far > 60) this.car = s.car('shade', 0, 0, 0, { color: 0x2f6a3c, van: false }); const c = this.car; if (c) { this.gap = Math.max(17 + Math.sin(s.t * .35) * 5, 34 - (s.t - this.from) * 2.2); const at = this.far - this.gap; let i = L.length - 1; while (i > 0 && L[i].s > at) i--; const a = L[i], b = L[Math.min(L.length - 1, i + 1)], k = clamp((at - a.s) / (b.s - a.s || 1), 0, 1); c.x = a.x + (b.x - a.x) * k; c.z = a.z + (b.z - a.z) * k; c.yaw = a.yaw + angDiff(b.yaw, a.yaw) * k; c.f = m.f; c.vx = m.vx; c.vz = m.vz; c.brake = m.brake; }
    if (s.poly.len - s.s < 24 || s.t > 70) this.done = true;
  }
  tell() { if (this.got || this.wait > 0 || this.done) return; this.wait = 3; if (!this.car || this.gap > 30) return this.on('ghost'); this.got = true; this.on('told', this.hat); }
  skip() { this.done = true; }
}
