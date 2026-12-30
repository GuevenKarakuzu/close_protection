// Angst der Schutzperson und Befehle an das eigene Team
import { clamp, dist, yawTo } from './world.js';
// Was wie stark erschreckt, und wie weit es reicht (in Metern)
const SCHRECK = { hurt: [.85, 4], bumm: [1, 60], schuss: [1, 60], feuer: [.95, 30], kracht: [.9, 16], gepackt: [1, 5], sturz: [.6, 20], reifen: [.75, 22], motor: [.4, 40], blackout: [.6, 0], laser: [.6, 0], alarm: [.6, 0], ambush: [.6, 0], strike: [.6, 0], panik: [.6, 0], fire: [.45, 14], gedraenge: [.3, 0], beaten: [.2, 7], punch: [.12, 4] };
// Wer dünnhäutig ist, erschrickt stärker und braucht länger
const NERV = { kevin: .5, viktor: .5, ilona: .7, varga: .4, okoye: .7, sofia: .8, reiter: .9, hallmann: .8, nova: 1.15, adrian: 1.2, jonas: 1.25, kessler: 1.1, lena: 1.1 };
const S = {
  get mut() { return (NERV[this.m?.client] ?? 1) * (this.ruhe ?? 1); },
  schreckt(k, o) {
    const q = SCHRECK[k]; if (!q || this.over || k === 'fire' && o.g !== 'pistol') return; const v = this.vip, d = o.x == null || !q[1] ? 0 : dist(o, v); if (q[1] && d > q[1]) return; const n = q[0] * this.mut * (q[1] > 6 ? 1 - .5 * d / q[1] : 1); if (o.x != null) this.quelle = { x: o.x, z: o.z }; else if (k !== 'gedraenge' && k !== 'panik') { const f = this.near(); if (f) this.quelle = { x: f.x, z: f.z }; }
    const was = this.angst || 0; this.angst = clamp(Math.max(was, n) + (n > .3 ? was * .15 : n * .5), 0, 1); if (n < .4 || v.inside) return; if (this.t - (this.letzt ?? -9) > 5) { this.letzt = this.t; this.schreck = .55 + n * .6; this.duckt = n > .8; this.flucht = 1; if (!this.alarm || k !== 'hurt') this.aus = 1; }
  },
  angstStep(dt) {
    const v = this.vip, p = this.player, d = dist(v, p); this.schreck = Math.max(0, (this.schreck || 0) - dt); let nah = 0; for (const f of this.feuer || []) nah = Math.max(nah, 1 - dist(f, v) / 11); if (nah > 0) { const u = this.feuer.reduce((a, b) => dist(a, v) < dist(b, v) ? a : b); this.quelle = { x: u.x, z: u.z }; this.angst = Math.max(this.angst || 0, clamp(nah * 1.3 * this.mut, 0, .9)); } if (this.eng > 1) this.angst = clamp((this.angst || 0) + dt * .05 * this.eng * this.mut, 0, .85);
    const a = this.angst || 0; if (a > .55 && !this.bang) { this.bang = 1; this.ev('angst'); } if (a && !this.alarm && nah <= 0 && !(this.eng > 1)) this.angst = Math.max(0, a - dt / 26 / this.mut * (d < 2.4 ? 2.4 : 1) * (this.shield || this.cmd === 'follow' ? 1.4 : 1) * (this.tb === 'nah' ? 1.4 : 1)); if (this.bang && a < .18) { this.bang = 0; this.ev('ruhig'); }
  },
  // Erst Schreckstarre, dann ein paar kopflose Schritte weg von der Gefahr. Danach eilt sie weiter, bis sie sich beruhigt
  furcht(dt) {
    const v = this.vip, p = this.player, Q = this.quelle; if (this.schreck > 0) { if (Q) this.turn(v, yawTo(Q.x - v.x, Q.z - v.z), 9, dt); this.steer(v, 0, 0, dt, 10); return true; }
    if (this.flucht === 1) { this.flucht = null; if (Q && this.angst > .45 && !v.fixed && !(this.cmd === 'follow' && dist(v, p) < 3)) { const w = Math.atan2(v.x - Q.x, v.z - Q.z); for (const [a, r] of [[0, 4.5], [.6, 4.5], [-.6, 4.5], [1.1, 4], [-1.1, 4], [0, 2.5], [1.5, 3], [-1.5, 3]]) { const x = v.x + Math.sin(w + a) * r, z = v.z + Math.cos(w + a) * r; if (this.nav.free(x, z) && this.nav.walkLine(v.x, v.z, x, z) && !(this.feuer || []).some(f => dist(f, { x, z }) < f.r + 2) && !this.foes().some(f => dist(f, { x, z }) < 3)) { this.flucht = { x, z, t: 1.7 }; break; } } } }
    const F = this.flucht; if (F) { F.t -= dt; v.look = Q; if (F.t < 0 || this.go(v, F.x, F.z, 3.5, dt, .5, 7)) { this.flucht = null; } return true; } return false;
  },
  eile(V) { return V + (Math.max(V, 2.7) - V) * clamp(((this.angst || 0) - .25) / .5, 0, 1); },
  // ---------- Team über Headset ----------
  truppe() { return this.team?.length ? this.team : this.ally && !this.ally.gone ? [this.ally] : []; },
  teamwort(k = 'voraus', ziel) {
    const T = this.truppe(); if (!T.length || this.over) return; let z = null; if (k === 'frei' && ziel && !ziel.fixed && !ziel.gone && !ziel.hoch && !ziel.crew && (ziel.role === 'civ' || ziel.role === 'foe')) z = ziel; this.tb = this.tb === k && !z ? null : k; this.vor = this.tb === 'voraus'; this.ziel = z; const w = z ? [...T].sort((a, b) => dist(a, z) - dist(b, z))[0] : T[0]; if (z) this.zielWer = w; this.ev('team', { b: this.tb, z, name: w.name || 'Mira', n: T.length });
  },
  deckt() { return this.tb === 'nah' && this.truppe().some(e => dist(e, this.vip) < 1.7); },
  // Hält die Stellung hinter dem Team, während du vorgehst
  bleibt() { const v = this.vip; return this.tb === 'nah' && this.alarm > 0 && this.cmd === 'free' && !this.ramm && !this.pakete?.some(d => d.scharf) && !(this.feuer || []).some(f => dist(f, v) < f.r + 5) && this.truppe().some(e => dist(e, v) < 3.6); },
  kurs() { const v = this.vip; if (this.cmd === 'follow') { const x = v.hx ?? -1, z = v.hz ?? 0, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; } const q = this.at(Math.min(this.len, this.prog + 4)), x = q.x - v.x, z = q.z - v.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; },
  // Jemanden zur Seite schicken: heraus aus der Laufrichtung, er wartet dort eine Weile
  beiseite(c, t = 7, by) {
    const v = this.vip, H = this.kurs(), s = (c.x - v.x) * -H.z + (c.z - v.z) * H.x, sg = s >= 0 ? 1 : -1; for (const [m, r] of [[1, 2.9], [1, 2.2], [-1, 3], [1, 4.2], [-1, 4.2]]) for (const f of [.8, 0, 2, -1.2]) { const a = r - Math.abs(s) * m, x = c.x + -H.z * sg * m * a + H.x * f, z = c.z + H.x * sg * m * a + H.z * f; if (a > .3 && this.nav.free(x, z) && this.nav.walkLine(c.x, c.z, x, z)) { c.platz = { x, z, t }; break; } if (c.platz) break; }
    if (!c.platz) c.platz = { x: c.x + -H.z * sg * .6, z: c.z + H.x * sg * .6, t: t * .5 }; c.ruhig = this.t + t + 8; c.jolt = 1; c.gest = null; if (c.fan) this.bye(c); if (c.drang > 0) c.drang = .01; if (by) { const d = dist(c, by) || 1; c.kx += (c.x - by.x) / d * 1.6; c.kz += (c.z - by.z) / d * 1.6; by.schieb = .7; }
  },
  platzStep(e, dt) { const q = e.platz; q.t -= dt; if (q.t <= 0) { e.platz = null; return; } e.look = this.vip; if (dist(e, q) > .45) { e.gest = null; return void this.go(e, q.x, q.z, 2, dt, .35, 7); } this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(this.vip.x - e.x, this.vip.z - e.z), 6, dt); e.gest = e.id % 3 ? '_idle_neutral_01' : 'm_gestic_listen_deny_01'; },
  // Weg frei: geht voraus und schiebt alle aus der Bahn. Mit Ziel: nimmt sich genau diese Person vor
  raeumen(e, dt) {
    const v = this.vip, z = this.ziel; e.schieb = Math.max(0, (e.schieb || 0) - dt); if (z && (z.gone || z.state === 'down' || z.state === 'flee' || z.state === 'leave' || z.state === 'rush')) { this.ziel = null; this.tb = null; this.ev('team', { still: 1, b: null }); return false; }
    if (z && e === this.zielWer) { e.look = z; e.gest = null; if (dist(e, z) > 1.15) this.go(e, z.x, z.z, 3.2, dt, .8, 7); else { this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(z.x - e.x, z.z - e.z), 12, dt); this.ziel = null; this.tb = null; e.schieb = .9; let r = 'civ'; if (z.role === 'foe') { r = 'foe'; if (!z.known) this.stats.spotted++; z.known = 1; if (z.state === 'stalk') this.rush(z); else if (!(this.m?.akt && this.aktTalk(z)) && z.state === 'lurk') this.confront?.(z); } else { this.beiseite(z, 16, e); this.liked(-2); } this.ev('team', { still: 1, b: null }); this.ev('geklaert', { r, name: e.name || 'Mira', e: z }); } return true; }
    if (z) return false; const H = this.kurs(), T = this.truppe(), i = T.indexOf(e), sg = T.length < 2 ? 0 : i ? 1 : -1; let b = null, bd = 9; for (const c of this.ents) { if (c.role !== 'civ' || c.fixed || c.fest || c.lage || c.crew || c.gast || c.wait || c.platz || c.panik > 0 || c.edge || this.t < (c.ruhig || 0) && !(c.drang > 0)) continue; const x = c.x - v.x, y = c.z - v.z, f = x * H.x + y * H.z, s = x * -H.z + y * H.x; if (f < -1 || f > 8.5 || Math.abs(s) > (c.drang > 0 || c.fan ? 3.2 : 1.7)) continue; if (dist(c, e) < 1.35) { this.beiseite(c, 7, e); this.weg = (this.weg || 0) + 1; this.liked(c.drang > 0 ? .6 : -1); this.ev('schieb', { x: c.x, z: c.z }); continue; } const d = f + dist(c, e) * .5 + (sg && s * sg < 0 ? 1.5 : 0); if (d < bd) { bd = d; b = c; } }
    e.gest = null; if (b) { e.look = b; this.go(e, b.x, b.z, 2.9, dt, .6, 7); return true; } const c = [[3.1, sg * .95], [2.4, sg * .8], [2, 0]].map(([a, s]) => ({ x: v.x + H.x * a - H.z * s, z: v.z + H.z * a + H.x * s })).find(q => this.nav.free(q.x, q.z)) || v, q = dist(c, e); e.look = null; if (q < .6 && v.spd < .3) { this.steer(e, 0, 0, dt, 8); this.turn(e, yawTo(H.x, H.z), 4, dt); } else this.go(e, c.x, c.z, clamp(v.spd + (q - .3) * 1.2, 0, 4.4), dt, .25, 7); return true;
  },
  // Beim Schützling: einer links, einer rechts. Wer herankommt, wird weggestoßen
  schirm(e, dt) {
    const v = this.vip, T = this.truppe(), i = T.indexOf(e); e.schieb = Math.max(0, (e.schieb || 0) - dt); const L = this.foes().filter(f => f.state === 'rush' && dist(f, v) < 3.4).sort((a, b) => dist(a, v) - dist(b, v)), th = L[i] || L[0]; e.look = th || null; e.gest = null; if (th) { if (dist(e, th) < 1.35) { this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(th.x - e.x, th.z - e.z), 14, dt); if (!e.cool) { e.cool = 2.1; this.move1(e, this.R() < .5 ? 'jab' : 'cross', th); } } else this.go(e, th.x, th.z, 4.2, dt, .9, 8); return; }
    for (const c of this.ents) if (c.drang > 0 && !c.platz && dist(c, e) < 1.1) { this.beiseite(c, 5, e); this.liked(.3); }
    const H = this.kurs(), f = this.near(), w = f && this.alarm ? { x: (f.x - v.x) / (dist(f, v) || 1), z: (f.z - v.z) / (dist(f, v) || 1) } : H, s = i ? 1 : -1, c = (f && this.alarm ? [[.8, s * .5], [.8, 0], [0, s * .8]] : [[.25, s * .95], [-.9, s * .4], [-1, 0]]).map(([a, b]) => ({ x: v.x + w.x * a - w.z * b, z: v.z + w.z * a + w.x * b })).find(q => this.nav.free(q.x, q.z)) || v, q = dist(c, e); if (q < .3 && v.spd < .3) { this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(w.x, w.z), 7, dt); } else this.go(e, c.x, c.z, clamp(v.spd + q * 2, 0, 4.8), dt, .15, 9);
  },
};
export const truppe = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
