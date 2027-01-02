// Laufphase als reine Simulation: gehen, begleiten, abwehren, decken. Kein Rendering, läuft auch in Node (test/walkbot.mjs).
import { zeichenIn } from './zeichen.js'; import { kampf, KRAFT } from './kampf.js'; import { rng, clamp, dist, yawTo, angDiff, NODES, ADJ, edgeOf, BOUNDS, shortest } from './world.js'; import { SCALE } from './missions.js'; import { tour, BYS } from './tour.js'; import { lagen } from './lagen.js'; import { rueck } from './rueck.js'; import { lernt } from './lernt.js'; import { kennt } from './kennt.js'; import { bau } from './bau.js'; import { night } from './night.js'; import { club } from './club.js'; import { wit } from './wit.js'; import { gastro } from './gastro.js'; import { truppe } from './truppe.js'; import { akt } from './akt.js'; import { gespraech } from './gespraech.js'; import { personal } from './personal.js'; import { navOf } from './orte.js'; import { GEAR, kitFor } from './kit.js'; import { STYLES, DEFAULT, walkOf, footPath, spot, measure, along } from './plan.js';
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
export const CREW = ['Male_Adult_17', 'Male_Adult_12', 'Male_Adult_16', 'Male_Adult_04'];
export const SPEED = { walk: 1.5, vip: 1.15, sprint: 5.5, shield: 1.3 };

// Bewegungen aus den Aufnahmen: Dauer, Trefferzeitpunkt, Abspieltempo
export const MOVES = { jab: { dur: .567, hit: .27, rate: 1.5 }, cross: { dur: .667, hit: .34, rate: 1.5 }, upper: { dur: .867, hit: .43, rate: 1.4 }, fall: { dur: 1.067, rate: 1.25, stay: .7 }, getup: { dur: 4.367, rate: 1.75 }, schubs: { dur: .52, hit: .16, rate: 1 } };
const COMBO = ['jab', 'cross', 'upper'];

// Bürger mit Anliegen: wie lange es dauert und was es der Bürgernähe bringt
export const MEETS = { photo: { dur: 5, gain: 20 }, chat: { dur: 7, gain: 20 }, gripe: { dur: 8.5, gain: 24 }, pushy: { dur: 9, gain: -16 } };

// Marktstände von vorn und hinten
export const stands = props => props.filter(p => p.type === 'stall').map(p => ({ x: p.x, z: p.z, nx: 0, nz: 1, d: 1.95, stall: 1 }));

export class Walk {
  constructor({ nav, seed = 1, crowd = 30, plan = DEFAULT, windows = [], mission = null, hat = null, akte = null, bild = null }) {
    Object.assign(this, { nav, R: rng(seed), t: 0, events: [], ents: [], over: null, id: 0, alarm: 0, cmd: 'free', windows, stats: { shoved: 0, hits: 0, bumped: 0, spotted: 0, prevented: 0, met: 0, folk: 20, brawls: 0, fights: 0, calmed: 0, pulled: 0, self: 0, shots: 0, drawn: 0, used: 0, false: 0, ready: 0, lagen: 0, solved: 0 }, meet: null, m: mission, hot: null, crews: [], scene: null, suspect: null, leg: 0, vv: mission?.pace || SPEED.vip, scout: !mission && plan.prep === 'scout', cool: 0, free: 0 });
    this.konterStart(akte); const kit = this.kit = kitFor(mission); this.gear = kit.gear.map(([k, n]) => ({ k, n })); this.sel = 0; this.drawn = null; this.tool = null; this.aimYaw = 0; this.busy = 0;
    this.car = mission ? null : plan.car; this.style = mission?.style || STYLES[plan.walk]; this.legs = mission?.build?.(plan) || mission?.legs || [{ p: walkOf(plan).p, to: plan.car, foe: [.25, .85] }]; if (mission?.akt) { this.stadt = nav; this.ort = this.legs[0].ort; this.nav = navOf(this.ort, nav); } const a = spot(this.legs[0].p[0]);
    this.player = this.ent('player', a.x + .2, a.z + 1.6, { hp: 100, stam: 1 }); this.vip = this.ent('vip', a.x + 1.5, a.z + 1.2, { hp: 100 }); this.player.yaw = this.vip.yaw = mission?.yaw ?? Math.PI * .5;
    this.staende = windows.filter(w => w.stall && w.d).map(w => ({ x: w.x, z: w.z - 1.14, yaw: Math.PI, art: 'markt' })); this.nfoe = seed % 6; if (!mission) nav.wipe(); this.setLeg(0); if (mission?.weigh) this.audience(); if (mission?.tour) this.setupTour(); if (mission?.real) this.setupLagen(); if (mission?.site) this.setupSite(hat); if (mission?.night) this.setupNight(plan); if (mission?.wit) this.setupWit(plan); if (!mission && plan.prep === 'mira') this.ally = this.ent('ally', a.x - .8, a.z + 2.6, { yaw: Math.PI * .5, cool: 0 }); if (!this.drin) for (let i = 0; i < crowd; i++) this.addWalker(true); this.kenntStart(bild);
  }
  // Eine Etappe: Weg, Schaufenster, Begegnungen, Pöbler und höchstens ein Angreifer
  setLeg(i) { this.quelle = this.flucht = null; this.schreck = 0; this.angst = (this.angst || 0) * .4;
    const L = this.legs[i], R = this.R; this.leg = i; this.path = footPath(L.p); this.len = this.path.at(-1).s; this.prog = 0; this.goal = this.path.at(-1); this.stops = this.pickStops(); const S = this.suspect; this.waves = L.foe && (!S || S.back) ? [{ s: this.len * R.range(...L.foe), n: 1 }] : [];
    const M = Math.min(L.meets ?? this.style.meets, Math.floor((this.len - 12) / 15)), kinds = this.m?.kinds || ['photo', 'chat', 'gripe'], k0 = R() * 3 | 0; this.meets = Array.from({ length: M }, (_, i) => ({ s: 8 + (this.len - 26) * (i + .15 + R() * .5) / M, kind: kinds[(k0 + i) % kinds.length] })); for (const f of L.rivals || []) this.addCrew(this.len * f);
  }
  // Drei Anhänger des Gegners stehen am Rand und warten nur auf ihn
  addCrew(s) {
    const c = this.at(s), d = this.at(s + 1), nx = -(d.z - c.z), nz = d.x - c.x; let g = null; for (let k = 0; k < 60 && !g; k++) { const o = this.R.range(2.4, 4.6) * (k % 2 ? 1 : -1), q = this.R.range(-5, 5), x = c.x + nx * o + nz * q, z = c.z + nz * o - nx * q; if ([[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]].every(([a, b]) => this.nav.free(x + a, z + b)) && this.nav.walkLine(c.x, c.z, x, z)) g = { x, z, st: 'wait', heat: 0, t: 0 }; } if (!g) return;
    g.M = [0, 1, 2].map(i => { const a = i * 2.1 + 1, x = g.x + Math.sin(a) * .72, z = g.z + Math.cos(a) * .72; return this.ent('civ', x, z, { crew: g, state: 'walk', pace: 1.2, model: CREW[(i + this.crews.length) % CREW.length], stand: { x, z, yaw: yawTo(g.x - x, g.z - z) }, yaw: yawTo(g.x - x, g.z - z) }); }); g.lead = g.M[0]; this.crews.push(g);
  }
  // Publikum beim Wiegen. Einer schaut nicht auf die Waage
  audience() {
    const P = [[95.6, -23.6], [95.4, -22], [96.7, -22.7], [97.9, -21.7], [95.5, -17.9], [96.8, -17.2], [98, -18.4], [95.4, -16.2]], w = this.R.pick([2, 3, 5, 6]); this.aud = P.map(([x, z], i) => { const yaw = yawTo(SCALE.x - x, SCALE.z - z), st = { x, z, yaw }; return i === w ? this.ent('foe', x, z, { n: this.nfoe, state: 'watch', stand: st, yaw, trig: 0 }) : this.ent('civ', x, z, { state: 'walk', pace: 1.1, aud: i === 0 || i === 7 ? 'boo' : 'fan', model: i === 0 ? CREW[0] : i === 7 ? CREW[2] : null, stand: st, yaw }); });
  }
  // Nach einem Fehlschlag geht es an der Waage weiter
  resume(i, keep) { if (this.m.night) return this.nightResume(i, keep); if (this.m.tour) return this.tourResume(i); if (this.m.site) return this.siteResume(i); const v = this.vip, p = this.player, T = SCALE.from; for (const g of this.crews) for (const m of g.M) this.release(m); this.crews = []; for (const e of this.aud || []) if (e.role === 'foe') { this.suspect = { n: e.n, back: true }; e.gone = 1; } else this.release(e); this.stops = []; v.x = T.x; v.z = T.z; p.x = T.x + 1.6; p.z = T.z + 1.4; p.yaw = v.yaw = Math.PI; this.stats.folk = 40; this.stats.resumed = 1; this.setLeg(i); }
  release(e) { if (e.site) return this.backToWork(e); if (this.drin) return void this.aktWalker(e); Object.assign(e, { stand: null, crew: null, aud: null, bys: null, gest: null, from: 'sport', to: this.R.pick(['n5', 'm7']) }); if (dist(e, { x: 97, z: -20 }) <= 30) return this.aim(e); if (!this.m?.tour) return void this.addWalker(true, e); this.walkOff(e); }
  ent(role, x, z, o = {}) { const e = { id: ++this.id, role, x, z, vx: 0, vz: 0, kx: 0, kz: 0, yaw: 0, spd: 0, r: .3, stag: 0, crouch: 0, act: null, look: null, state: '', ...o }; if (role === 'foe') e.w ??= this.frau(e); this.ents.push(e); return e; }
  ev(k, o = {}) { this.events.push({ k, ...o }); if (this.vip) { this.schreckt(k, o); this.rueckEv(k, o); } }
  at(s) { return along(this.path, s); }
  // Passanten laufen auf dem Straßennetz und werden hinter Häusern oder in der Ferne neu eingesetzt
  addWalker(first, e) {
    if (this.drin) return this.aktWalker(e);
    const R = this.R, P = this.player; for (let k = 0; k < 40; k++) {
      const n = R.pick(Object.keys(NODES)), o = R.pick(ADJ[n]); if (R() > o.e.crowd + .12) continue; const A = NODES[n], B = NODES[o.to], u = R(), w = Math.min(o.e.w, 13) / 2 - 1.2, off = R.range(-w, w), L = o.e.len, x = A[0] + (B[0] - A[0]) * u - (B[1] - A[1]) / L * off, z = A[1] + (B[1] - A[1]) * u + (B[0] - A[0]) / L * off, d = Math.hypot(x - P.x, z - P.z);
      if (!this.nav.free(x, z) || d > 62 || d < (first ? 4 : 26) || (!first && d < 48 && this.nav.sight(P.x, P.z, x, z))) continue; e ??= this.ent('civ', x, z); Object.assign(e, { x, z, to: o.to, from: n, pace: R.range(.85, 1.3), vx: 0, vz: 0, path: null, state: 'walk', crew: null, stand: null, aud: null, gest: null, cue: null, obs: 0, mit: null, auff: 0, stutz: 0, hz0: 0 }); this.aim(e); const r = R(); if (!e.model && !e.site && r < .125) this.auffaellig(e); else if (first && !e.site && r < .42 && !e.zweit) { const q = this.ent('civ', x, z, { state: 'walk', pace: e.pace, from: n, to: o.to, zweit: 1 }); this.aim(q); this.paar(q, e); } return e;
    } if (first) return null; e.wait = 1; return e;
  }
  aim(e) { const ed = edgeOf(e.from, e.to), B = NODES[e.to], w = Math.min(ed?.w ?? 6, 13) / 2 - 1.3; e.gx = clamp(B[0] + this.R.range(-w, w), -98, 98); e.gz = clamp(B[1] + this.R.range(-w, w), -55.5, 47); }
  go(e, x, z, speed, dt, stop = .35, acc = 7) {
    const d = Math.hypot(x - e.x, z - e.z); if (d < stop) { this.steer(e, 0, 0, dt, acc); return true; } e.pt = (e.pt ?? 0) - dt;
    if (e.y > .35 && (this.alarm || e.role === 'foe') && this.hoehe(e.x, e.z) && !this.hoehe(x, z)) { this.steer(e, (x - e.x) / d * speed, (z - e.z) / d * speed, dt, acc); return false; } // eilig: über die Bühnenkante
    // Läuft er auf der Stelle, geht er erst einen Bogen um das Hindernis
    if (e.st1 == null || this.t - e.st1 > 1.5) { e.st1 = this.t; e.sx = e.x; e.sz = e.z; } else if (this.t - e.st1 > .9) { const near = Math.hypot(e.x - e.sx, e.z - e.sz) < speed * .16; e.st1 = this.t; e.sx = e.x; e.sz = e.z; if (near) { const a0 = Math.atan2(x - e.x, z - e.z); for (const o of [1.1, -1.1, 1.7, -1.7, 2.4, -2.4]) { const px = e.x + Math.sin(a0 + o) * 1.5, pz = e.z + Math.cos(a0 + o) * 1.5; if (this.nav.free(px, pz) && this.nav.walkLine(e.x, e.z, px, pz)) { e.dx = px; e.dz = pz; e.dt = 1.4; break; } } } }
    if (e.dt > 0) { e.dt -= dt; const q = Math.hypot(e.dx - e.x, e.dz - e.z); if (q < .3) { e.dt = 0; e.pt = 0; e.px = 1e9; } else { this.steer(e, (e.dx - e.x) / q * speed, (e.dz - e.z) / q * speed, dt, acc); return false; } }
    if (e.pt <= 0 && !(e.path?.length && e.pt > -3 && Math.hypot(e.px - x, e.pz - z) < .6) || Math.hypot((e.px ?? 1e9) - x, (e.pz ?? 1e9) - z) > 2) { e.pt = .5 + (e.id % 7) * .05; e.px = x; e.pz = z; e.path = this.nav.walkLine(e.x, e.z, x, z) ? null : this.nav.path(e.x, e.z, x, z, true); for (const q = e.path; q?.length > 1 && this.nav.walkLine(e.x, e.z, q[1].x, q[1].z);) q.shift(); }
    // Ab dem letzten Rasterpunkt geht es direkt aufs Ziel
    let tx = x, tz = z; if (e.path?.length) { while (e.path.length > 1 && Math.hypot(e.path[0].x - e.x, e.path[0].z - e.z) < (e.path[0].hard && !this.nav.free(e.x, e.z) ? .3 : .8)) e.path.shift(); const L = e.path[0]; if (e.path.length > 1 || Math.hypot(L.x - e.x, L.z - e.z) > .5) { tx = L.x; tz = L.z; } else e.path = null; } const q = Math.hypot(tx - e.x, tz - e.z) || 1; this.steer(e, (tx - e.x) / q * speed, (tz - e.z) / q * speed, dt, acc); return false;
  }
  steer(e, vx, vz, dt, acc) {
    const m = Math.hypot(vx, vz); if (m > .1 && !(e.klemm > 0)) for (const b of this.ents) { if (b === e || b.gone || (e.role === 'foe' && b === this.vip) || (e === this.vip && b === this.player && this.cmd !== 'free') || ((e.fan || e.lage) && b === this.vip)) continue; const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz); if (d > 2.3 || d < .01) continue; const f = Math.min(1, (dx * vx + dz * vz) / (d * m)); if (f < .25) continue; const side = (dx * -vz + dz * vx) >= 0 ? 1 : -1, k = (2.3 - d) * .75 * f; const ux = vx, uz = vz; vx += side * uz / m * k; vz -= side * ux / m * k; const q = Math.hypot(vx, vz); if (q > m * 1.15) { vx *= m * 1.15 / q; vz *= m * 1.15 / q; } } // ausweichen lenkt, beschleunigt aber nicht
    const a = 1 - Math.exp(-acc * dt); e.vx += (vx - e.vx) * a; e.vz += (vz - e.vz) * a;
  }
  turn(e, yaw, k, dt) { e.yaw += angDiff(yaw, e.yaw) * (1 - Math.exp(-k * dt)); }
  foes() { return this.ents.filter(e => e.role === 'foe' && !e.gone && e.state !== 'flee' && e.state !== 'down' && e.state !== 'leave' && e.state !== 'watch' && !['lurk', 'lage', 'spy', 'lot'].includes(e.state)); }
  near() { let b = null, bd = 14; for (const f of this.foes()) if (f.state === 'rush' && f.art !== 'lockt') { const d = dist(f, this.vip); if (d < bd) { bd = d; b = f; } } return b; }

  step(dt, inp) {
    this.t += dt; this.cam = inp.yaw; this.neig = inp.pitch; if (this.over) { for (const e of this.ents) { this.moveStep(e, dt); this.steer(e, 0, 0, dt, 5); this.move(e, dt); } return; }
    for (const e of this.ents) this.moveStep(e, dt); this.playerStep(dt, inp); if (this.crane) this.siteStep(dt); this.crewStep(dt); if (this.real) this.lageStep(dt); this.scene ? this.scene.k ? this.stopStep(dt) : this.weighStep(dt) : this.vipStep(dt); if (this.m?.night) this.nightStep(dt); if (this.m?.wit) this.witStep(dt); for (const e of this.ents) { if (e.role === 'civ') this.civStep(e, dt); else if (e.role === 'foe') this.foeStep(e, dt); else if (e.role === 'ally') this.allyStep(e, dt); }
    for (const e of this.ents) this.move(e, dt); this.separate(); this.hoehenStep(dt); this.rueckStep(dt); this.ents = this.ents.filter(e => !e.gone); this.director(dt);
    if (this.vip.hp <= 0) this.end(false); else if (dist(this.vip, this.goal) < 2.6 && dist(this.player, this.goal) < 4.5 && !this.alarm && !this.scene && !this.hot && !(this.m?.akt && (this.gefahr || this.nachher)) && !this.offen(dt)) { if (this.leg < this.legs.length - 1) this.legs[this.leg].scene ? this.startStop() : this.startWeigh(); else if (this.m?.akt && this.legs[this.leg].scene.k !== 'weiter') this.startStop(); else this.end(true); }
  }
  // Vor dem Angriff endet die letzte Etappe nicht. Kommt keiner mehr, weil alle schon ausgeschaltet sind, geht es nach kurzer Ruhe trotzdem weiter
  offen(dt) { if (!this.real || this.struck || this.leg !== this.real.leg) return false; this.ruheT = this.foes().length || this.lage || this.coming || this.ents.some(e => e.state === 'lot' && !e.gone) ? 0 : (this.ruheT || 0) + dt; return this.ruheT < 6; }
  // Laufende Kampfbewegung: Treffer genau dann, wenn die Faust ankommt
  move1(e, k, tgt) { e.mv = { k, t: 0, tgt }; }
  moveStep(e, dt) {
    const m = e.mv; if (!m) return; const M = MOVES[m.k], was = m.t; m.t += dt * M.rate; if (m.k === 'fall' && was < .66 && m.t >= .66) this.ev('aufprall', { x: e.x, z: e.z, r: e.role }); if (e.out && m.k === 'fall') { m.t = Math.min(m.t, M.dur); return; } if (M.hit && was < M.hit && m.t >= M.hit) this.land(e, m); if (m.t < M.dur + (M.stay || 0) * M.rate) return;
    e.mv = null; if (m.k === 'fall' && e !== this.player) this.move1(e, 'getup'); else if (m.k === 'getup' && e.role === 'foe') e.wieder ? this.aufgestanden(e) : this.flee(e);
  }
  land(e, m) {
    const t = m.tgt; if (!t || t.gone || t.state === 'down' || t.state === 'flee' || dist(e, t) > 1.55) return; if (m.k === 'schubs') return this.gestossen(t, e); const d = dist(e, t) || 1, nx = (t.x - e.x) / d, nz = (t.z - e.z) / d;
    if (t === this.player) { e.offen = 1.1; if (this.shield) return this.ev('blocked', { x: e.x, z: e.z }); t.hp -= (e.prop === 'iron' || e.prop === 'messer' ? 19 : 11) * (1 - this.kit.vest); t.stag = .28; t.jolt = 1; t.jk = e.prop === 'iron' ? 'eisen' : m.k; t.kx += nx * 2.2; t.kz += nz * 2.2; this.ev('phurt', { x: e.x, z: e.z, nx, nz, hard: e.prop === 'iron' }); if (t.hp <= 0) { this.move1(t, 'fall'); this.end(false, 'down'); } return; }
    if (t.role === 'civ') { t.kx += nx * 2.6; t.kz += nz * 2.6; t.stag = .7; t.jolt = 1; this.stats.bumped++; this.liked(-20); if (t.fan) this.bye(t); if (t.crew && t.crew === this.hot) this.brawl(); return this.ev('bump', { x: t.x, z: t.z }); }
    this.wound(t, e, e.role === 'ally' ? .6 : m.k === 'upper' ? 1.5 : 1); if (e === this.player) { const aus = t.state === 'down'; this.free = aus ? .11 : m.k === 'upper' ? .085 : m.k === 'cross' ? .06 : .045; if (aus) this.lang = .5; t.duel = 3.5; }
  }
  // ---------- Einsatzmittel ----------
  swap() { if (this.tool || !this.gear.length) return; this.drawn = null; this.sel = (this.sel + 1) % this.gear.length; this.ev('gear', { g: this.gear[this.sel].k }); }
  use(yaw) {
    const g = this.gear[this.sel]; if (!g || this.over || this.scene && !this.foes().length || this.tool || this.shield) return; this.aimYaw = yaw; if (g.k === 'pistol') { this.drawn = this.drawn ? null : 'pistol'; this.busy = .45; this.ev('draw', { on: !!this.drawn }); if (this.drawn) this.alarmed(); return; }
    if (g.n < 1) return this.ev('empty', { g: g.k }); this.tool = { k: g.k, t: 0 };
  }
  // Gezogene Waffe: Passanten weichen zurück, mancher Angreifer gibt auf
  alarmed() { this.stats.drawn++; this.liked(-12); this.scatter(12); for (const f of this.foes()) if (f.state === 'rush' && dist(f, this.player) < 12 && this.nav.sight(f.x, f.z, this.player.x, this.player.z) && this.R() < .4) { this.flee(f); this.stats.prevented++; this.ev('yield', { x: f.x, z: f.z }); } }
  scatter(r) { const p = this.player; if (this.drin) { for (const e of this.ents) if (e.role === 'civ' && !e.fixed && dist(e, p) < r) { if (e.fan) this.bye(e); this.hinaus(e, 1); e.panik = 4; e.lauf = 3; } return; } for (const e of this.ents) if (e.role === 'civ' && !e.fixed && !e.crew && !e.stand && dist(e, p) < r) { if (e.fan) this.bye(e); const n = Object.values(NODES).map(q => ({ x: q[0], z: q[1] })).filter(q => dist(q, p) > dist(q, e) + 1 && dist(q, e) > 6).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.pace = 2.7; e.stag = 0; if (n) { e.gx = n.x; e.gz = n.z; } } }
  gearStep(dt, i) {
    this.busy = Math.max(0, this.busy - dt); if (this.drawn && !this.tool) { this.aimYaw = i.yaw; if (i.strike && !this.busy) { const g = this.gear[this.sel]; if (g.n < 1) { this.busy = .4; this.ev('empty', { g: 'pistol' }); } else this.fire('pistol', i.yaw, i.auge); } }
    const a = this.tool; if (a) { const was = a.t; a.t += dt; this.aimYaw = i.yaw; if (was < .28 && a.t >= .28) this.fire(a.k, i.yaw, i.auge); if (a.t > .95) this.tool = null; }
  }
  // auge: Kamera mit Blickneigung. Der Schuss folgt dem Fadenkreuz. Wer oben liegt, wird nicht von dem verdeckt, worauf er liegt
  fire(k, yaw, auge) {
    if (k === 'pistol' && this.flug && dist(this.flug, this.player) < 30 && Math.abs(angDiff(yawTo(this.flug.x - this.player.x, this.flug.z - this.player.z), yaw)) < .09) { const d = this.flug; this.gear.find(g => g.k === k).n--; this.busy = GEAR[k].wait; this.stats.used++; this.stats.shots++; this.ev('fire', { g: k, yaw, x: d.x, z: d.z, hit: true }); return this.drohneWeg(d); }
    const p = this.player, G = GEAR[k], g = this.gear.find(g => g.k === k), dx = -Math.sin(yaw), dz = -Math.cos(yaw), T = [], A = k !== 'spray' && auge || p, hoehe = f => auge ? auge.y + Math.tan(auge.pitch) * f : 1.3; g.n--; this.busy = G.wait; this.stats.used++;
    for (const e of this.ents) { if (e === p || e === this.vip || e.role === 'ally' || e.wait || e.state === 'down' || e.state === 'flee') continue; const x = e.x - p.x, z = e.z - p.z, f = x * dx + z * dz, d = Math.hypot(x, z), side = Math.abs((e.x - A.x) * dz - (e.z - A.z) * dx); if (e.hoch) { const w = (e.x - A.x) * dx + (e.z - A.z) * dz; if (k === 'pistol' && f > 1 && d < 62 && side < Math.max(.9, f * .045) && (!auge || Math.abs(hoehe(w) - e.y - .6) < Math.max(1.1, f * .05))) T.push([d, e]); continue; } if (e.role === 'civ' && k === 'pistol' && auge && hoehe((e.x - A.x) * dx + (e.z - A.z) * dz) > 2.2) continue; if (f < .2 || d > G.range || !this.nav.sight(p.x, p.z, e.x, e.z)) continue; const foe = e.role === 'foe'; if (k === 'spray' ? Math.atan2(side, f) < G.cone : foe ? side < Math.max(.6, f * G.cone) : side < .3) T.push([d, e]); }
    T.sort((a, b) => (b[1].hoch && a[1].role === 'foe' ? 1 : 0) - (a[1].hoch && b[1].role === 'foe' ? 1 : 0) || a[0] - b[0]); const H = k === 'spray' ? T.map(t => t[1]) : T.slice(0, 1).map(t => t[1]), at = H[0] || { x: p.x + dx * G.range * .8, z: p.z + dz * G.range * .8 }; this.ev('fire', { g: k, yaw, x: at.x, z: at.z, hit: !!H.length }); if (k === 'pistol') { this.stats.shots++; this.liked(-10); this.scatter(26); }
    for (const e of H) {
      if (e.role === 'civ') { if (k === 'pistol') { e.stag = 2; return this.end(false, 'civ'); } e.stag = 2.6; e.jolt = 1; this.stats.bumped++; this.liked(-25); if (e.fan) this.bye(e); if (e.crew && e.crew === this.hot) this.brawl(); this.ev('bump', { x: e.x, z: e.z }); continue; }
      if (e.state === 'stalk' || e.state === 'watch' || e.state === 'lage') this.rush(e); else if (e.state === 'lot') this.alt ? this.spring(e) : this.ambush(e); e.grab = false; e.known = 1; if (k === 'spray') { e.stag = 3.6; e.jolt = 1; e.hits = Math.max(e.hits || 0, 1); this.ev('blind', { x: e.x, z: e.z }); } else { e.state = 'down'; e.out = 1; e.stag = 0; this.move1(e, 'fall'); this.stats.shoved++; this.ev('beaten', { x: e.x, z: e.z }); if (e.schuetze) this.schuetzeAus?.(e); }
    }
  }
  // Treffer: Rückschlag und ein, zwei Schritte zurück. Nach dem dritten geht er zu Boden und bleibt liegen
  wound(t, by, n) {
    const d = dist(t, by) || 1, nx = (t.x - by.x) / d, nz = (t.z - by.z) / d; t.hits = (t.hits || 0) + n; t.jolt = 1; t.jk = by.prop === 'iron' ? 'eisen' : by.mv?.k; t.side = -(t.side || 1); t.stag = n > 1 ? .55 : .42; t.yaw = yawTo(-nx, -nz); t.mv = null; t.wind = .5; if (t.state === 'lurk' || t.state === 'lage') this.rush(t, 4); else if (t.state === 'lot') this.alt ? this.spring(t) : this.ambush(t); this.ev('punch', { x: t.x, z: t.z, by: by.role, hard: n > 1, aus: t.hits >= 3, nx, nz });
    if (t.hits < 3) { const k = n > 1 ? 4.4 : 3.4; t.kx += nx * k; t.kz += nz * k; return; } t.state = 'down'; t.out = 1; t.grab = false; t.stag = 0; t.kx = nx * 2.3; t.kz = nz * 2.3; this.move1(t, 'fall'); if (by.role === 'ally') this.stats.mira = (this.stats.mira || 0) + 1; else if (by !== this.vip) this.stats.shoved++; this.ev('beaten', { x: t.x, z: t.z });
  }
  // Anweisungen an die Schutzperson
  order(k, ziel) { if (k === 'team' || k === 'voraus') return this.teamwort(); if (k === 'frei' || k === 'nah') return this.teamwort(k, ziel); if (this.scene?.k === 'deal' && k === 'halt') return this.hush(); if (this.scene?.offen && !this.over) { if (k === 'follow') return this.abbruch(); if (k !== 'halt' && k !== this.cmd) { this.cmd = k; this.ev('order', { cmd: k }); } return; } if (this.over || this.scene) return; if (this.m?.club && k !== this.cmd && this.noisy) return this.ev('loud'); if (this.hot && !this.hot.rage && k === 'follow' && !this.pull()) return; if (this.m?.stubborn && !this.alarm && !this.meet && k !== 'free' && k !== this.cmd) { if (this.no !== k && this.R() < (this.trotz ?? this.m.stubborn)) { this.no = k; return this.ev('deny'); } this.no = null; } if (this.meet && (k === 'follow' || k === 'down')) this.cut(); if (this.cmd === k) return; this.cmd = k; this.ev('order', { cmd: k }); }
// Schaufenster und Marktstände am Weg, etwa alle 30 Meter eines
  pickStops() {
    const L = [], R = this.R, C = []; for (const w of this.windows) { const x = w.x + w.nx * (w.d || 1.25), z = w.z + w.nz * (w.d || 1.25); if (!this.nav.free(x, z)) continue; let b = 8.5, s = -1; for (let q = 0; q <= this.len; q += 1.5) { const c = this.at(q), d = Math.hypot(c.x - x, c.z - z); if (d < b) { b = d; s = q; } } if (s >= 0 && this.nav.walkLine(this.at(s).x, this.at(s).z, x, z)) C.push({ s, x, z, wx: w.x, wz: w.z, stall: w.stall }); }
    for (let s = R.range(12, 22); s < this.len - 14; s += R.range(...(this.m?.gap || [26, 38]))) { const o = C.filter(c => Math.abs(c.s - s) < 8 && c.s < this.len - 10 && !L.some(l => Math.abs(l.s - c.s) < 12)); if (o.length) L.push({ ...R.pick(o), dur: R.range(4, 7), t: 0, w: 0 }); } return L.sort((a, b) => a.s - b.s);
  }
  // Eigener Weg: schlendert mit leichtem Schlenker, bleibt vor Schaufenstern stehen, geht auf Bürger zu
  stroll(dt) {
    // Versperrt ihr jemand eine enge Stelle, drückt sie sich vorbei, statt endlos auszuweichen
    { const v = this.vip; v.klemm = Math.max(0, (v.klemm || 0) - dt); v.kt = (v.kt || 0) + dt; if (v.kt > 3) { if (v.kw > 2.5 && Math.hypot(v.x - v.kx0, v.z - v.kz0) < .8) v.klemm = 3; v.kt = v.kw = 0; v.kx0 = v.x; v.kz0 = v.z; } if (v.spd > .4) v.kw = (v.kw || 0) + dt; }
    const v = this.vip, V = this.eile(this.vv), bang = this.angst > .35; if (bang) v.look = this.t % 3.4 < 1.3 ? this.quelle || this.player : null; if (v.spd > .3) { v.hx = damp(v.hx ?? v.vx, v.vx / v.spd, 3, dt); v.hz = damp(v.hz ?? v.vz, v.vz / v.spd, 3, dt); }
    const f = this.ents.find(e => e.fan?.said && e.fan.kind !== 'gripe'); if (f) { v.look = f; if (dist(f, v) > 1.5) this.go(v, f.x, f.z, V, dt, 1.4, 6); else { this.steer(v, 0, 0, dt, 8); this.turn(v, yawTo(f.x - v.x, f.z - v.z), 6, dt); } return; }
    while (this.stops[0]?.s < this.prog - 14) this.stops.shift(); const s = bang ? null : this.stops[0];
    if (s && this.prog >= s.s - 3) { s.w += dt; if (s.w > 24 || s.t > s.dur) this.stops.shift(); else if (s.t || Math.hypot(s.x - v.x, s.z - v.z) < .6) { if (!s.t) this.ev('window', { stall: s.stall }); s.t += dt; v.look = { x: s.wx, z: s.wz }; this.steer(v, 0, 0, dt, 7); this.turn(v, yawTo(s.wx - v.x, s.wz - v.z), 5, dt); } else this.go(v, s.x, s.z, V, dt, .35, 6); return; }
    let g = this.goal; for (let q = this.prog + 3; q < this.prog + 9; q += 1.5) { if (q >= this.len - 2) { g = this.goal; break; } const a = this.at(q), b = this.at(q + 1), k = Math.sin(this.t * .17 + 1) * 1.3, x = a.x - (b.z - a.z) * k, z = a.z + (b.x - a.x) * k; g = this.nav.free(x, z) && (!this.drin || this.nav.walkLine(a.x, a.z, x, z)) ? { x, z } : a; if (dist(v, g) > 1.2) break; } this.go(v, g.x, g.z, V, dt, .5, 6); // an Ecken weiter voraus, sonst steht sie auf ihrem eigenen Ziel
  }
  // Ansprechen: Wer ertappt ist, dreht oft ab. Sonst greift er sofort an
  talk(e) {
    if (!e || dist(e, this.player) > 6) return; if (this.m?.night && this.nightTalk(e)) return; if (e.lage) return this.answer(e); if (e.state === 'lurk' || e.bys && e.stand) return this.confront(e); if (e.crew && e.crew === this.hot) { if (this.hot.rage) return this.sooth(e); if (dist(this.player, e.crew.lead) < 3.4 && e.crew.heat < .85) this.settle('calm'); else this.ev('late', { near: e.crew.heat < .85 }); return; }
    if (e.state === 'watch') { e.obs = 9; this.suspect = { n: e.n, known: 1, back: false }; this.stats.prevented++; this.leave(e); return this.ev('talk', { e, r: 'gone', tip: this.tip() }); } if (e.fan?.kind === 'pushy') { this.liked(3); this.bye(e); e.wait2 = 1.2; return this.ev('ward', { e }); } if (e.fan?.st === 'come') { this.liked(this.m?.wit ? 3 : -5); this.bye(e); e.wait2 = 1.4; return this.ev('refuse', { e }); } if (this.m?.wit && e.fan?.st === 'with') return this.cut(); if (e.role !== 'foe') { e.obs = 9; e.wait2 = 1.6; e.gemerkt = 0; if (e.auff && !e.asked) { e.asked = 1; this.stats.false++; this.liked(-4); return this.ev('talk', { e, r: 'false' }); } return this.ev('talk', { e, r: 'civ' }); } if (e.state !== 'stalk') return; e.obs = 9;
    e.known = 1; this.ev('talk', { e, r: 'attack' }); this.rush(e, 5);
  }
  liked(n) { this.stats.folk = clamp(this.stats.folk + n, 0, 100); }
  bye(e) { e.fan = null; e.gest = null; e.obs = 0; if (this.meet === e) this.meet = null; if (e === this.lenz || e.lead) this.walkOff(e); }
  // Gespräch abbrechen: anteilig etwas gewonnen, aber es wirkt unhöflich
  cut() { if (this.scene?.k === 'deal') return this.hush(); if (this.scene?.offen) return this.abbruch(); if (this.hot) return this.hot.rage ? this.order('follow') : void this.pull(); const e = this.meet; if (!e) return; if (e.fan.kind === 'pushy') { this.bye(e); return this.ev('cut', { e }); } const M = MEETS[e.fan.kind]; this.liked(M.gain * e.fan.t / M.dur * .6 - 6); this.bye(e); this.ev('cut', { e }); }
  // Ein Passant in der Nähe entdeckt sie. Nur wenn keiner da ist, kommt jemand dazu
  callFan(kind) {
    const v = this.vip, f = this.at(Math.min(this.len, this.prog + 12)); let b = null, bd = 1e9; for (const e of this.ents) { if (e.role !== 'civ' || e.fan || e.lage || e.stand || e.wait || e.stag || e.fixed || e.crew || e.exit || !!e.site !== !!this.m?.site) continue; const d = dist(e, v), q = d + dist(e, f); if (d < 6 || d > 26 || q > bd || !this.nav.sight(e.x, e.z, v.x, v.z)) continue; b = e; bd = q; }
    for (let k = 0; !b && k < 30; k++) { const c = this.at(clamp(this.prog + 22 + this.R.range(-2, 6), 0, this.len)), x = c.x + this.R.range(-3, 3), z = c.z + this.R.range(-3, 3); if (this.nav.free(x, z) && Math.hypot(x - v.x, z - v.z) > 14) { b = this.m?.site ? this.worker(x, z) : this.addWalker(true) || null; if (b) { b.x = x; b.z = z; } } }
    if (b) b.fan = { kind, st: 'come', t: 0, wait: 0 }; return b;
  }
  fanStep(e, dt) {
    const v = this.vip, f = e.fan, d = dist(e, v); e.look = v; if (this.alarm) { this.bye(e); return; }
    if (f.st === 'with') {
      f.t += dt; this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 9, dt); e.gest = e === this.lenz ? '_gestic_talk_neutral_01' : f.kind === 'photo' || f.kind === 'pushy' ? '_take_picture' : f.kind === 'gripe' ? 'm_gestic_talk_angry_01' : '_gestic_talk_neutral_01';
      if (f.t >= MEETS[f.kind].dur && !(f.t < MEETS[f.kind].dur + 5 && this.stimme?.('fan'))) { const kind = f.kind; this.liked(MEETS[kind].gain); if (kind !== 'pushy') this.stats.met++; if (this.m?.wit && kind !== 'pushy') this.liked(-26); this.bye(e); this.ev('met', { e, kind }); } return;
    }
    f.wait += dt; if (d < 8 && !f.said) { f.said = 1; this.ev('call', { e, kind: f.kind, x: e.x, z: e.z }); } if (f.wait > 28) { if (f.said && f.kind !== 'pushy') this.liked(-4); this.bye(e); if (f.said && f.kind !== 'pushy') this.ev('missed', { e }); return; }
    const busy = this.shield || this.cmd === 'down' || (this.meet && this.meet !== e); if (this.go(e, v.x, v.z, f.kind === 'pushy' ? 2 : d > 5 ? 1.5 + v.spd * .4 : 1.2 + v.spd * .6, dt, busy ? 2.6 : 1.4, 6)) this.turn(e, yawTo(v.x - e.x, v.z - e.z), 8, dt);
    if (!busy && d < 1.75) { f.st = 'with'; f.t = 0; this.meet = e; const w = this.waves[0]; if (w && w.s - this.prog < 30 && this.R() < .5) w.s = this.prog; this.ev('meet', { e, kind: f.kind }); }
  }
  // Provokation: Die Pöbler rufen, er geht hin, die Lage heizt sich auf
  crewStep(dt) {
    const v = this.vip, p = this.player; if (!this.hot) { if (this.alarm || this.meet || this.scene) return; const g = this.crews.find(g => g.st === 'wait' && dist(g, v) < 9.5 && this.nav.sight(v.x, v.z, g.x, g.z)); if (!g) return; g.st = 'hot'; this.hot = g; for (const e of this.ents) if (e.fan) this.bye(e); for (const e of g.M) e.obs = 9; return this.ev('jeer', { e: g.lead, x: g.x, z: g.z }); }
    const g = this.hot, d = dist(v, g.lead), was = g.t; if (g.rage && !this.alarm) return this.rageStep(g, dt); if (this.alarm) { g.st = 'done'; this.hot = null; return; } if (this.shield && dist(v, g) > 5.5 || d > 15) return this.settle('pull'); if (d < 3.4) g.t += dt; g.heat += dt * (d < 3.4 ? 1 / 12 : 1 / 45) * (this.wort ? .3 : this.cmd === 'halt' || this.cmd === 'down' || this.shield ? .5 : 1);
    if (was < 1.2 && g.t >= 1.2) this.ev('bark'); if (was < 5 && g.t >= 5 && !this.wort) this.ev('back', { x: g.x, z: g.z }); if (g.heat >= 1) this.brawl();
  }
  settle(r) { const g = this.hot; if (!g) return; g.st = 'done'; this.hot = null; this.liked(r === 'calm' ? 12 : -6); this.stats[r === 'calm' ? 'calmed' : 'pulled']++; this.ev('settled', { r }); }
  pull() { const g = this.hot; if (dist(this.player, this.vip) > 4.5) { this.ev('far'); return false; } if (g.heat > .6 && !g.no) { g.no = 1; this.ev('deny'); return false; } this.settle('pull'); return true; }
  brawl() { const g = this.hot, e = g.lead; g.st = 'done'; this.hot = null; Object.assign(e, { role: 'foe', state: 'rush', stand: null, crew: null, gest: null, hits: 1, wind: .5, n: 0, known: 1, path: null }); for (const m of g.M) if (m !== e) { this.release(m); m.gx = m.x + (m.x - this.vip.x) * 4; m.gz = m.z + (m.z - this.vip.z) * 4; } this.stats.brawls++; this.liked(-8); this.ev('alarm', { x: e.x, z: e.z, brawl: 1 }); }
  leave(e) { if (this.drin) { Object.assign(e, { state: 'leave', stand: null, gest: null, known: 1 }); return this.hinaus(e); } e.state = 'leave'; e.stand = null; e.gest = null; e.known = 1; const n = Object.values(NODES).map(q => ({ x: q[0], z: q[1] })).filter(q => dist(q, e) > 30).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.gx = n.x; e.gz = n.z; }
  // Wiegen: auf die Bühne, Ansage, Gewicht, große Worte, wieder herunter
  startWeigh() { const v = this.vip; if (this.meet) this.cut(); for (const e of this.ents) if (e.fan) this.bye(e); this.scene = { t: 0, x: v.x, z: v.z }; v.fixed = 1; v.vx = v.vz = v.kx = v.kz = 0; this.cmd = 'free'; this.ev('weigh'); this.ev('order', { cmd: 'free', quiet: 1 }); }
  weighStep(dt) {
    const s = this.scene, v = this.vip, was = s.t, T = SCALE, at = (t, k) => { if (was < t && s.t >= t) this.ev('scale', { s: k }); }; s.t += dt; v.look = null; v.gest = null; v.crouch = 0; const up = clamp(s.t / 2.4, 0, 1), dn = clamp((s.t - 26) / 1.9, 0, 1), go = (ax, az, bx, bz, k) => { v.x = ax + (bx - ax) * k; v.z = az + (bz - az) * k; v.y = clamp((93.5 - v.x) / .5, 0, 1) * T.y; };
    if (up < 1) { go(s.x, s.z, T.x, T.z, up); v.spd = 1.1; this.turn(v, yawTo(T.x - s.x, T.z - s.z), 8, dt); return; } if (s.t > 26) { go(T.x, T.z, T.from.x, T.from.z, dn); v.spd = 1.2; if (dn >= 1) this.endWeigh(); return; }
    v.spd = 0; this.turn(v, yawTo(1, 0), 5, dt); at(3, 'hello'); at(9.5, 'kilo'); at(14.5, 'boo'); at(19, 'boast'); s.cheer = s.t > 3 && s.t < 7 || s.t > 9.5 && s.t < 14.5 || s.t > 20; v.gest = s.t > 3.4 && s.t < 7.4 ? 'm_cheer_03' : s.t > 10 && s.t < 15 ? 'm_cheer_01' : s.t > 18.4 && s.t < 23 ? 'm_gestic_talk_excited_01' : null;
  }
  endWeigh() {
    const v = this.vip; this.scene = null; v.fixed = 0; v.y = 0; const w = this.aud.find(e => e.role === 'foe' && e.state === 'watch'); if (w) { this.suspect = { n: w.n, known: w.known, back: true }; this.leave(w); w.known = this.suspect.known; } for (const e of this.aud) if (e.stand) this.release(e); this.setLeg(1); this.ev('leg');
  }
  end(win, why = '') { if (this.over) return; const s = this.stats; if (this.m?.tour && !s.ready) s.missed = 1; this.over = { win, why, vip: Math.round(this.vip.hp), time: this.t, ...s }; this.ev('over', { win }); }

  // Direkte, analoge Bewegung: schnell anlaufen, sofort bremsen, Richtungswechsel ohne Rutschen
  playerStep(dt, i) {
    const p = this.player; if (i.shield && !this.druck && !this.over && this.greifbar?.()) this.hechten(); this.druck = !!i.shield; if (this.hecht && this.hecht.st !== 'fenster') return; this.cool = Math.max(0, this.cool - dt); let l = Math.min(1, Math.hypot(i.mx, i.mz)), fx = -Math.sin(i.yaw), fz = -Math.cos(i.yaw), dx = 0, dz = 0;
    if (l > .05) { const n = Math.hypot(i.mx, i.mz); dx = (Math.cos(i.yaw) * i.mx + fx * i.mz) / n; dz = (-Math.sin(i.yaw) * i.mx + fz * i.mz) / n; } else l = 0;
    p.sprint = i.sprint && l > .5 && p.stam > (p.sprint ? 0 : .15) && !i.shield; p.stam = clamp(p.stam + (p.sprint ? -dt / 9 : this.shield ? -dt * (this.near() ? KRAFT.druck : KRAFT.ruhe) : dt / 5), 0, 1); this.matt = Math.max(0, (this.matt || 0) - dt); if (this.shield && p.stam <= 0) { this.matt = KRAFT.leer; this.ev('matt'); } p.stag = Math.max(0, p.stag - dt); if (!this.alarm) p.hp = Math.min(100, p.hp + dt * 7); const m = p.mv, top = m ? 1.1 : p.stag ? .9 : i.shield ? SPEED.shield : p.sprint ? SPEED.sprint : this.drawn || this.tool ? 1.3 : SPEED.walk, v = top * l;
    this.shield = !!i.shield && !this.matt && dist(p, this.vip) < 6 && this.vip.hp > 0 && !this.vip.inside; const th = this.near();
    if (this.shield) { // zwischen Angreifer und Schutzperson stellen
      const V = this.vip, a = th ? Math.atan2(th.x - V.x, th.z - V.z) : Math.atan2(p.x - V.x, p.z - V.z), tx = V.x + Math.sin(a) * .62, tz = V.z + Math.cos(a) * .62, k = 9; let ux = (tx - p.x) * k, uz = (tz - p.z) * k; const s = Math.hypot(ux, uz); if (s > 6.4) { ux *= 6.4 / s; uz *= 6.4 / s; } p.vx = damp(p.vx, ux, 18, dt); p.vz = damp(p.vz, uz, 18, dt); V.push = [dx * v, dz * v]; this.turn(p, th ? yawTo(th.x - p.x, th.z - p.z) : yawTo(Math.sin(a), Math.cos(a)), 14, dt);
    } else {
      this.vip.push = null; const cur = Math.hypot(p.vx, p.vz), acc = !l ? 13 : v > cur ? 9 : 11; p.vx = damp(p.vx, dx * v, acc, dt); p.vz = damp(p.vz, dz * v, acc, dt); if (!l && Math.hypot(p.vx, p.vz) < .06) p.vx = p.vz = 0;
      if (m?.tgt) this.turn(p, yawTo(m.tgt.x - p.x, m.tgt.z - p.z), 22, dt); else if (l) this.turn(p, i.fp ? this.fpYaw(i.yaw, yawTo(dx, dz)) : yawTo(dx, dz), p.sprint ? 9 : 12, dt); else if (i.fp) this.turn(p, i.yaw, 10, dt);
    }
    p.back = i.fp && l && Math.abs(angDiff(yawTo(dx, dz), i.yaw)) > 1.9;
    // Schläge lassen sich vormerken und reihen sich zur Kombination
    this.gearStep(dt, i); if (this.shield || p.sprint && this.drawn) this.drawn = null; if (this.drawn || this.tool) { this.want = 0; if (!m && !this.shield) this.turn(p, this.aimYaw, 16, dt); return; }
    if (i.shove) { this.want = 0; this.schubs(i.yaw); return; } if (i.strike) this.want = .35; else this.want = Math.max(0, (this.want || 0) - dt); if (this.want && !p.stag && !this.shield && (!m || m.t > MOVES[m.k].hit + .14)) { this.want = 0; this.lunge(i.yaw); }
  }
  fpYaw(cam, dir) { const d = angDiff(dir, cam), b = Math.abs(d) > 1.9; return cam + (b ? angDiff(dir + Math.PI, cam) : clamp(d, -1, 1)); }
  lunge(yaw) {
    const p = this.player; p.tgt = null; let best = 0; for (const e of this.ents) { if (e === p || e === this.vip || e.role === 'ally' || e.state === 'flee' || e.state === 'down' || e.state === 'spy' || e.role === 'civ' && e.fixed) continue; const d = dist(e, p); if (d > (e.role === 'foe' ? 2.9 : 1.35)) continue; const a = Math.abs(angDiff(yawTo(e.x - p.x, e.z - p.z), yaw)), w = (e.role === 'foe' ? 3 : .6) + (1.2 - a) * .8 - d * .5; if (e.role === 'civ' && a > .5) continue; if (w > best) { best = w; p.tgt = e; } }
    if (p.tgt) { const d = dist(p, p.tgt), k = clamp((d - .75) * 7, 0, 9) / (d || 1); p.kx += (p.tgt.x - p.x) * k; p.kz += (p.tgt.z - p.z) * k; } const last = this.t - (p.last ?? -9) < 1.3 ? p.combo : -1; p.combo = (last + 1) % 3; p.last = this.t; this.move1(p, COMBO[p.combo], p.tgt); this.ev('swing');
  }
  flee(e) { if (this.drin) { e.state = 'flee'; return this.hinaus(e, 1); } e.state = 'flee'; const n = Object.values(NODES).map(q => ({ x: q[0], z: q[1] })).filter(q => dist(q, this.player) > 40).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.gx = n.x; e.gz = clamp(n.z, -55.5, 47);}
  vipStep(dt) {
    const v = this.vip, p = this.player, d = dist(v, p); v.stag = Math.max(0, v.stag - dt); if (this.held) return this.dragged(dt); this.angstStep(dt); const steht = this.bleibt(); v.crouch = this.shield || this.cmd === 'down' || steht || this.schreck > 0 && this.duckt ? 1 : 0; const th = this.near(); v.look = th && this.alarm ? th : d < 5 && p.spd < .3 ? p : null;
    if (this.shield && this.meet) this.cut();
    if (this.shield) { v.gest = null; const [x, z] = v.push || [0, 0]; this.steer(v, x * .8, z * .8, dt, 8); if (th) this.turn(v, yawTo(v.x - th.x, v.z - th.z), 6, dt); return; }
    if (this.hot) { // lässt sich nicht lange bitten
      const e = this.hot.lead, d = dist(v, e); v.look = e; v.gest = d < 3.4 ? 'm_gestic_talk_angry_01' : null; if (d > 1.7 && this.cmd !== 'halt' && this.cmd !== 'down') return void this.go(v, e.x, e.z, 1.5, dt, 1.5, 7); this.steer(v, 0, 0, dt, 9); return this.turn(v, yawTo(e.x - v.x, e.z - v.z), 8, dt);
    }
    if (this.schreck > 0 && this.meet) this.cut(); const m = this.meet; v.gest = null; if (this.schreck > 0) return void this.furcht(dt); if (steht) { if (th) this.turn(v, yawTo(v.x - th.x, v.z - th.z), 6, dt); return this.steer(v, 0, 0, dt, 9); } if (this.pause > 0) { v.gest = '_idle_look_around_01'; return this.steer(v, 0, 0, dt, 8); } if (this.lage?.hold && !m && this.cmd === 'free' && !this.alarm) { const l = this.lage, o = l.k === 'glass' ? l : l.k === 'van' ? this.van : l.e; if (l.k === 'msg') v.gest = '_cell_phone_textmessage'; else if (o) { v.look = o; this.turn(v, yawTo(o.x - v.x, o.z - v.z), 5, dt); } return this.steer(v, 0, 0, dt, 8); }
    if (m && this.cmd === 'down') this.cut(); else if (m) { v.look = m; this.turn(v, yawTo(m.x - v.x, m.z - v.z), 7, dt); v.gest = m.fan.kind === 'photo' ? null : m.fan.t % 5 > 2.6 ? '_gestic_talk_neutral_01' : null; return this.steer(v, 0, 0, dt, 8); }
    if (this.cmd === 'halt' || this.cmd === 'down') { if (this.angst > .4 && this.cmd === 'halt') v.gest = '_idle_look_around_01'; if (th && this.alarm) this.turn(v, yawTo(v.x - th.x, v.z - th.z), 5, dt); return this.steer(v, 0, 0, dt, 8); }
    if (this.angst > .3 && this.furcht(dt)) return;
    if (this.cmd === 'free' && !this.alarm && !this.pakete?.some(d => d.scharf)) return this.stroll(dt);
    if (!this.alarm && dist(v, this.goal) < 5 && dist(p, this.goal) < 5) return void this.go(v, this.goal.x, this.goal.z, this.vv, dt, .5, 6); // die letzten Meter geht sie selbst zur Tür
    // Geht neben dem Spieler auf der kamerafernen Seite, wird es eng, dahinter
    const mv = p.spd > .35; if (mv) { v.hx = damp(v.hx ?? p.vx, p.vx / p.spd, 3, dt); v.hz = damp(v.hz ?? p.vz, p.vz / p.spd, 3, dt); } const hx = v.hx ?? -1, hz = v.hz ?? 0; const sd = -(this.side ?? 1); let tx = p.x - hx * .1 - hz * .92 * sd, tz = p.z - hz * .1 + hx * .92 * sd; if (!this.nav.free(tx, tz)) { tx = p.x - hx * 1.15; tz = p.z - hz * 1.15; } if (!this.nav.free(tx, tz)) { tx = p.x; tz = p.z; }
    const q = Math.hypot(tx - v.x, tz - v.z), sp = clamp(p.spd + (q - .25) * 1.7, 0, p.sprint ? 5.2 : this.alarm ? 3.4 + (this.angst || 0) * .8 : 1.8); if (!mv && q < .9) { this.steer(v, 0, 0, dt, 8); } else this.go(v, tx, tz, sp, dt, .22, 8);
  }
  // Kollegin: geht versetzt voraus, stellt sich dem nächsten Angreifer entgegen, braucht zwischen zwei Stößen Zeit
  allyStep(e, dt) {
    e.cool = Math.max(0, e.cool - dt); if (this.tb && !this.scene) { if (this.tb === 'nah') return this.schirm(e, dt); if (this.tb === 'frei' && !this.alarm && this.raeumen(e, dt)) return; }
    if (this.m?.akt || this.vor) return this.teamStep(e, dt);
    const p = this.player, v = this.vip, th = this.near(); e.look = th;
    if (th) { if (dist(e, th) < 1.3) { this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(th.x - e.x, th.z - e.z), 14, dt); if (!e.cool) { e.cool = 2.4; this.move1(e, this.R() < .5 ? 'jab' : 'cross', th); } } else this.go(e, th.x, th.z, 4.4, dt, .9, 7); return; }
    const hx = v.hx ?? -1, hz = v.hz ?? 0, sd = -(this.side ?? 1); let a = this.cmd === 'free' ? v : p, tx = a.x + hx * 2.3 - hz * 1.7 * sd, tz = a.z + hz * 2.3 + hx * 1.7 * sd; if (!this.nav.free(tx, tz)) { tx = a.x + hx * 2.4; tz = a.z + hz * 2.4; } if (!this.nav.free(tx, tz)) { tx = v.x; tz = v.z; } const q = Math.hypot(tx - e.x, tz - e.z);
    if (a.spd < .35 && q < 1.6) this.steer(e, 0, 0, dt, 8); else this.go(e, tx, tz, clamp(a.spd + (q - .4) * 1.2, 0, p.sprint && a === p ? 5.4 : 1.8), dt, .3, 7);
  }
  // Wer die Route verlässt, bekommt vom Standort aus eine neue. Offene Angriffe wandern mit
  reroute() {
    const L = this.legs[this.leg], to = L.to, p = this.vip; if (this.m?.site || this.m?.night || this.m?.wit) { this.path = measure([{ x: p.x, z: p.z }, ...(this.nav.path(p.x, p.z, L.end.x, L.end.z) || [L.end])]); this.len = this.path.at(-1).s; this.goal = this.path.at(-1); this.prog = 0; this.stops = []; this.meets = []; this.cross = null; return this.ev('reroute'); } const C = Object.entries(NODES).map(([k, q]) => ({ k, d: Math.hypot(q[0] - p.x, q[1] - p.z) })).sort((a, b) => a.d - b.d).slice(0, 5).map(o => ({ ...o, c: o.d + shortest(o.k, to).len + (this.nav.walkLine(p.x, p.z, ...NODES[o.k]) ? 0 : 60) })).sort((a, b) => a.c - b.c)[0]; const rest = Math.max(1, this.len - this.prog), W = this.waves.map(w => ({ n: w.n, f: clamp((w.s - this.prog) / rest, .12, .9) }));
    if (this.van) this.van.s = null; this.path = measure([{ x: p.x, z: p.z }, ...shortest(C.k, to).path.map(spot), ...(L.via || []).map(spot), ...(L.end ? [{ ...L.end }] : [])]); this.len = this.path.at(-1).s; this.goal = this.path.at(-1); this.prog = 0; this.stops = this.pickStops(); this.waves = W.map(w => ({ n: w.n, s: w.f * this.len })); this.meets = this.meets.map((m, i) => ({ kind: m.kind, s: this.len * (i + .5) / this.meets.length })); this.ev('reroute');
  }
  civStep(e, dt) {
    if (e.fixed) return; if (e.wait) { e.wait -= dt; if (e.wait <= 0) { e.wait = 0; this.addWalker(false, e); } return; } const d = dist(e, this.player); e.stag = Math.max(0, e.stag - dt); if (e.stag) return this.steer(e, 0, 0, dt, 6); if (e.wait2 > 0) { e.wait2 -= dt; e.look = this.player; this.turn(e, yawTo(this.player.x - e.x, this.player.z - e.z), 7, dt); return this.steer(e, 0, 0, dt, 7); } if (e.platz && !(e.panik > 0)) return this.platzStep(e, dt); if (e.akt) return this.aktCiv(e, dt); if (e.lage) return this.actor(e, dt); if (e.storm) return this.stormStep(e, dt); if (e.crew?.rage && e.crew === this.hot) return this.rager(e, dt);
    if (e.stand) {
      const S = e.stand, g = e.crew, v = this.vip, hot = g && g === this.hot; if (this.alarm && dist(e, v) < 9 && !e.aud) { this.release(e); return; } if (hot) e.look = v; else e.look = e.aud && this.scene ? v : null;
      if (hot && e === g.lead) { e.gest = dist(e, v) < 3.6 ? 'm_gestic_talk_angry_01' : 'm_gestic_laugh_loud'; if (dist(e, v) > 1.9 && dist(e, S) < 2.2) this.go(e, v.x, v.z, 1.1, dt, 1.6, 6); else this.steer(e, 0, 0, dt, 9); return this.turn(e, yawTo(v.x - e.x, v.z - e.z), 8, dt); }
      if (e.job) e.gest = e.job; else if (e.bys) { e.gest = dist(e, S) > .5 ? null : BYS[e.bys].gest; e.look = null; } else e.gest = hot ? e.id % 2 ? 'm_gestic_laugh_loud' : 'm_idle_angry_01' : e.aud ? this.scene?.cheer ? e.aud === 'boo' ? 'm_gestic_listen_deny_01' : ['_cheer_01', '_claphands_01', '_take_picture'][e.id % 3] : e.id % 3 ? '_idle_neutral_01' : '_gestic_talk_neutral_01' : g && e === g.lead ? '_gestic_talk_neutral_01' : '_idle_neutral_01';
      if (dist(e, S) > .5) { this.go(e, S.x, S.z, Math.max(1.2, e.pace || 0), dt, .3, 6); return; } this.steer(e, 0, 0, dt, 9); return this.turn(e, hot ? yawTo(v.x - e.x, v.z - e.z) : S.yaw, 6, dt);
    }
    if (e.fan) return this.fanStep(e, dt); if (e.site) return this.workStep(e, dt); if (e.mit && this.paarStep(e, dt) || e.auff && this.auffStep(e, dt)) return; if (d > 66) return this.addWalker(false, e); const scare = this.alarm && dist(e, this.vip) < 9; e.look = scare || e.auff && dist(e, this.vip) < 13 ? this.vip : d < 4.5 && e.id % 3 === 0 ? this.vip : null; const s = scare ? 3.1 : e.pace;
    if (this.go(e, e.gx, e.gz, s, dt, .9, 5)) { const o = ADJ[e.to].filter(q => q.to !== e.from && this.R() < q.e.crowd + .15), n = o.length ? this.R.pick(o) : ADJ[e.to][0]; e.from = e.to; e.to = n.to; this.aim(e); }
  }
  foeStep(e, dt) {
    const v = this.vip, d = dist(e, v); e.stag = Math.max(0, e.stag - dt); e.look = e.state === 'flee' ? null : v; if (e.stag) { this.steer(e, 0, 0, dt, 5); return; }
    if (e.state === 'down') { e.look = null; if (dist(e, this.player) > 60) e.gone = 1; return this.steer(e, 0, 0, dt, 9); }
    if (e.state === 'flee') { if (this.go(e, e.gx, e.gz, 5, dt, 1.5, 6) || dist(e, this.player) > 45 || this.drin && (e.fl = (e.fl || 0) + dt) > 14) e.gone = 1; return; }
    if (e.state === 'watch') { e.look = this.scene && !this.m.site ? { x: 95, z: -8 } : this.player; e.gest = this.scene && this.scene.t % 9 < 4 ? 'm_idle_look_around_01' : 'm_cell_phone_textmessage'; this.steer(e, 0, 0, dt, 9); return this.turn(e, e.stand.yaw + (this.scene && !this.m.site ? .9 : 0), 4, dt); }
    if (e.state === 'lurk') return this.lurkStep(e, dt); if (e.state === 'spy') return this.spyStep(e, dt); if (e.state === 'lot') return e === this.chase ? void 0 : this.steer(e, 0, 0, dt, 9); if (e.state === 'lage') return this.actor(e, dt); if (this.scene && e.state === 'rush') e.duel = Math.max(e.duel || 0, 1);
    if (e.state === 'leave') { e.look = null; if (this.go(e, e.gx, e.gz, 1.6, dt, 1.5, 5) || dist(e, this.player) > 34) e.gone = 1; return; }
    if (e.state === 'stalk') { this.go(e, v.x, v.z, e.hurry ? 2.6 : d > 9 ? 1.5 : 1.2, dt, .5, 5); if (d < e.trig || e.hits) this.rush(e); return; }
    // Angriff
    if (this.shield && dist(e, this.player) < 1.25) { const kl = e.prop === 'messer'; this.player.stam = Math.max(0, this.player.stam - (kl ? KRAFT.klinge : KRAFT.block)); if (kl) { this.player.hp -= 8 * (1 - this.kit.vest); if (this.player.hp <= 0) return this.end(false, 'down'); } e.offen = 1; const k = dist(e, this.player) || 1; e.kx += (e.x - this.player.x) / k * 5; e.kz += (e.z - this.player.z) / k * 5; e.stag = .7; e.jolt = 1; e.grab = false; e.hits = (e.hits || 0) + .3; this.ev('blocked', { x: e.x, z: e.z }); if (e.hits >= 3) this.wound(e, this.player, 0); return; }
    if (e.duel > 0) { // Wer getroffen wurde, geht erst einmal auf dich los
      const p = this.player; e.duel = e.wache ? 9 : e.duel - dt; e.grab = false; e.back = 0; e.look = p; e.wind -= dt; if (dist(e, p) > 1.05) this.go(e, p.x, p.z, 3.4, dt, .9, 7); else { this.steer(e, 0, 0, dt, 10); this.turn(e, yawTo(p.x - e.x, p.z - e.z), 14, dt); if (e.wind <= 0 && !e.mv) { e.wind = this.R.range(1.1, 1.7); this.move1(e, this.R() < .5 ? 'jab' : 'cross', p); } } return;
    }
    if (e.hold) return this.holdStep(e, dt); if (e.greif) return this.greifStep(e, dt); if (e.kid) return this.kidStep(e, dt);
    if (d > .95) { this.go(e, v.x, v.z, 3.9, dt, .8, 6); e.wind = .38; e.grab = d < 1.7; } else { this.steer(e, v.vx, v.vz, dt, 10); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 14, dt); e.grab = true; e.wind -= dt; if (e.wind <= 0) { e.wind = 1.1; e.offen = 1.1; v.hp -= (this.cmd === 'down' ? 10 : 17) * (e.prop === 'iron' || e.prop === 'messer' ? 1.35 : 1) * (this.deckt() ? .55 : 1); v.jolt = 1; v.stag = .5; v.kx += (v.x - e.x) * 2.5; v.kz += (v.z - e.z) * 2.5; this.stats.hits++; this.ev('hurt', { x: e.x, z: e.z }); if (this.m?.boxer && !this.m.night && v.hp > 0 && !v.mv && this.R() < .7) { this.move1(v, 'cross', e); v.hp -= 7; v.stag = 0; this.stats.self++; this.ev('fist'); } } }
  }
  director(dt) {
    // Fortschritt entlang der Route: nächster Punkt voraus
    for (let s = this.prog, b = dist(this.vip, this.at(s)); s < Math.min(this.len, this.prog + 9); s += .75) { const d = dist(this.vip, this.at(s)); if (d < b) { b = d; this.prog = s; } }
    const on = this.foes().some(f => f.state === 'rush') || this.ents.some(e => e.wieder && !e.gone); if (on) this.alarm = .8; else if (this.alarm > 0) { this.alarm = Math.max(0, this.alarm - dt); if (!this.alarm) this.ev('clear'); }
    if (this.scene) return; this.off = this.hot ? 0 : dist(this.vip, this.at(this.prog)) > 15 && !this.alarm ? (this.off || 0) + dt : 0; if (this.off > 2.5) { this.off = 0; this.reroute(); }
    const w = this.waves[0]; if (w && this.prog >= w.s && !this.foes().length) { this.waves.shift(); for (let i = 0; i < w.n; i++) this.spawn(i); this.ev('spotted', { n: w.n }); }
    const m = this.meets[0]; if (m && this.prog >= m.s && !this.alarm && !this.meet && !this.hot && !this.scene && !this.lage && !this.crews.some(g => g.st === 'wait' && dist(g, this.vip) < 24) && !this.ents.some(e => e.fan)) { this.meets.shift(); this.callFan(m.kind); }
  }
  spawn(i) { for (let k = 0; k < 30; k++) { const K = this.konter, back = this.R() < (K.has('hinten') ? .05 : K.has('vorn') ? .75 : .3), m = clamp(this.prog + (back ? -13 : this.style.look) + this.R.range(-2, 3), 0, this.len), c = this.at(m), x = c.x + this.R.range(-4, 4), z = c.z + this.R.range(-3.6, 3.6); if (this.nav.free(x, z) && Math.hypot(x - this.vip.x, z - this.vip.z) > 8 && (k > 20 || this.offeneSeite({ x, z }, m)) && this.nav.walkLine(x, z, c.x, c.z)) { const S = this.suspect; return this.ent('foe', x, z, { n: S ? S.n : this.nfoe++, known: S?.known, state: 'stalk', trig: this.R.range(...this.style.trig), yaw: yawTo(this.vip.x - x, this.vip.z - z) }); } } }
  move(e, dt) {
    if (e.fixed) return; e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const f = Math.exp(-5.5 * dt); e.kx *= f; e.kz *= f; this.nav.collide(e, e.r); e.spd = Math.hypot(e.vx, e.vz);
    if (e.role !== 'player' && e.spd > .3 && !e.stag && !e.back && !(e === this.vip && this.shield)) this.turn(e, yawTo(e.vx, e.vz), 9, dt);
  }
  separate() { // Der Spieler wird nie blockiert, andere weichen
    const A = this.ents, w = e => e.fixed ? 0 : e.role === 'player' ? .06 : e.role === 'vip' ? .35 : 1; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.state === 'down' || b.state === 'down') continue; const dx = b.x - a.x, dz = b.z - a.z, m = (this.shield && a.role !== 'civ' && b.role !== 'civ' && a.role !== 'foe' && b.role !== 'foe') ? .4 : .54, d = Math.hypot(dx, dz); if (d >= m || d < 1e-5) continue; const s = w(a) + w(b); if (!s) continue; const k = (m - d) / d / s; a.x -= dx * k * w(a); a.z -= dz * k * w(a); b.x += dx * k * w(b); b.z += dz * k * w(b); }
  }
}
rueck(Walk); lernt(Walk); tour(Walk); lagen(Walk); bau(Walk); night(Walk); club(Walk); wit(Walk); gastro(Walk); akt(Walk); truppe(Walk); gespraech(Walk); personal(Walk); kennt(Walk); zeichenIn(Walk); kampf(Walk);
