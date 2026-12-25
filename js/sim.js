// Spielsimulation. Autoritativ, ohne Rendering, fester Takt. Eingaben rein, Zustand und Ereignisse raus.
import { rng, clamp, dist, yawTo, angDiff, NODES, ADJ, STREETS, SAFES, CARS, edgeOf, BOUNDS } from './world.js';
import { CLIENTS } from './data.js';

const SKIN = [0xf0c8a8, 0xe3b594, 0xd2a07c, 0xb07a55, 0x8a5a3c, 0x5f3c28], HAIR = [0x1d1713, 0x3a2718, 0x5b3d24, 0x8a6236, 0xb98f52, 0x8f8f8c, 0x6b2a18];
const TOPS = [0x3f5f7a, 0x9c4a3c, 0x5d6b4a, 0xc9b48c, 0x7b6a8a, 0xb8bdc0, 0x2f3b4c, 0xd08c4a, 0x46707a, 0x8a3b4c, 0xe2dccf, 0x54483f];
const LEGS = [0x2b3444, 0x1e2024, 0x4a4238, 0x59616b, 0x7c6b52, 0x33291f];

export function randomLook(R) {
  const f = R.chance(.5) ? 1 : 0;
  return {
    f, h: R.range(.93, 1.05) * (f ? .95 : 1), b: R.range(.88, 1.12) * (f ? .92 : 1), skin: R.pick(SKIN), hair: R.pick(HAIR),
    hs: f ? R.pick(['long', 'bob', 'bun', 'long', 'cap']) : R.pick(['short', 'short', 'bald', 'cap', 'short']), top: R.pick(f ? ['coat', 'tee', 'jacket', 'suit', 'dress'] : ['tee', 'jacket', 'hoodie', 'suit', 'jacket']),
    tc: R.pick(TOPS), front: R.pick([0xf3efe6, 0xd9dde0, 0x2a2d33, 0xc7b8a0]), legs: R.pick(LEGS), shoes: R.pick([0x1a1a1c, 0x4b3324, 0xe8e6e0]),
    bag: R.chance(f ? .5 : .15) ? R.pick([0x7a4a2c, 0x1f2024, 0x9c2f3c, 0xc8a064]) : 0, glasses: R.chance(.15) ? 1 : 0, beard: !f && R.chance(.35) ? 1 : 0,
  };
}
const CUE = {
  hood: { t: 'Kapuze tief im Gesicht', s: 1 }, hand: { t: 'Hand steckt in der Jacke', s: 2 }, stare: { t: 'Fixiert die Zielperson', s: 2 }, gloves: { t: 'Trägt Handschuhe', s: 1 }, coat: { t: 'Langer Mantel, etwas Schweres darunter', s: 2 },
  again: { t: 'Den hast du heute schon gesehen', s: 2 }, direct: { t: 'Geht direkt auf die Zielperson zu', s: 1 }, pair: { t: 'Gibt jemandem ein Zeichen', s: 1 }, pipe: { t: 'Etwas Langes im Ärmel', s: 2 },
  phone: { t: 'Telefoniert', s: 0 }, stroll: { t: 'Schlendert, schaut in die Läden', s: 0 }, bag: { t: 'Trägt Einkäufe', s: 0 }, hurry: { t: 'Hat es eilig', s: 0 }, chat: { t: 'Unterhält sich', s: 0 }, fan: { t: 'Hält ein Handy fürs Selfie bereit', s: 0 },
  flowers: { t: 'Zieht einen Blumenstrauß hervor. Harmlos', s: -3 }, card: { t: 'Hält eine Autogrammkarte. Harmlos', s: -3 }, watch: { t: 'Tippt auf die Uhr, will nach der Zeit fragen. Harmlos', s: -3 },
};
const VIP_SPEED = 1.95;
// Feste Objektform für alle Figuren: hält die JS-Engine auf dem schnellen Pfad
const F = {}; for (const k of 'id role x z vx vz yaw hp maxHp walk spd pose poseT obs cues stag prop look seen kx kz gone out foe commit mark fan decoy dk st to from pace gx gz pathT pgx pgz path held taken lockYaw crouch fearT fx fz fg talkT fanT posing standT cleared pushed name kind w gang attack fleeing fearG life leaving g aimT aim first ammo wind rest poise tgt brave blind zap flash cuffed revealed graspT kidF task hold mode busy tol fanA lookAt panicT freeze pend pendT creep waitSaid armor stamina maxSt weapon pitch block punch hitDone'.split(' ')) F[k] = undefined;

export class Sim {
  constructor({ mission, plan, gear = [], skills = {}, seed = 1, nav, realism = false }) {
    Object.assign(this, { mission, plan, nav, realism, R: rng(seed), skills: { sense: 0, fight: 0, guard: 0, body: 0, ...skills } });
    this.t = 0; this.events = []; this.agents = []; this.nextId = 1; this.over = null; this.alarm = 0; this.tension = .1; this.crowdPanic = 0;
    this.client = CLIENTS[mission.client]; this.trust = 50; this.shots = 0; this.falseAlarms = 0; this.harmed = 0; this.prevented = 0; this.engaged = 0; this.offRoute = 0; this.onRoute = 0; this.safeUsed = 0; this.vetoes = 0; this.log = [];
    this.used = { grab: 0, cover: 0, mark: 0, talk: 0 };
    const R = this.R, s = NODES[mission.start];
    const armor = gear.includes('vest2') ? .6 : gear.includes('vest1') ? .35 : 0, hp = 100 + this.skills.body * 15;
    this.player = this.agent('player', s[0] + 1.4, s[1] + .8, { hp, maxHp: hp, armor, stamina: 100, maxSt: 100 + this.skills.body * 25, weapon: 'fist', look: { h: 1.03, b: 1.05, skin: 0xe3b594, hair: 0x1d1713, hs: 'short', top: 'suit', tc: 0x1c1d22, front: 0xf4f1ea, legs: 0x1c1d22, shoes: 0x111113 } });
    this.inv = { fist: Infinity, ...(gear.includes('spray') ? { spray: 6 } : {}), ...(gear.includes('taser') ? { taser: 2 } : {}), ...(mission.gun ? { gun: 12 } : {}) }; this.reserve = 24; this.cool = 0; this.reload = 0; this.blockT = 0;
    this.vip = this.agent('vip', s[0], s[1], { hp: 100, maxHp: 100, look: this.client.look, mode: 'route', name: this.client.short });
    // Route
    this.legs = [this.poly(plan.out), this.poly(plan.back)]; this.leg = 0; this.prog = 0; this.stopIdx = 0; this.fallback = false;
    this.car = CARS[plan.car]; this.stopTimer = 0; this.atStop = null; this.stopTotal = 1;
    const n = this.legs[0]; this.vip.yaw = this.player.yaw = yawTo(n.pts[1].x - s[0], n.pts[1].z - s[1]);
    this.stops = mission.stops.map(o => ({ ...o, x: NODES[o.n][0], z: NODES[o.n][1], done: false }));
    if (mission.partner) this.partner = this.agent('partner', s[0] - 1.6, s[1] - .8, { hp: 140, name: 'Mira', look: { f: 1, h: .99, b: .98, skin: 0xb07a55, hair: 0x1d1713, hs: 'bun', top: 'suit', tc: 0x22242a, front: 0xf4f1ea, legs: 0x1c1d22, shoes: 0x111113 } });
    this.direct(); this.populate();
    this.detourAt = R.range(16, 28); this.say(this.vip, 'start'); this.focus = null; this.ctx = null; this.hint = 0; this.quiet = 0;
  }
  agent(role, x, z, o = {}) { const a = { ...F, id: this.nextId++, role, x, z, vx: 0, vz: 0, yaw: 0, hp: 60, maxHp: 60, walk: 0, spd: 0, pose: 'idle', poseT: 0, obs: 0, cues: [], stag: 0, prop: null, look: o.look || randomLook(this.R), seen: 0, kx: 0, kz: 0, ...o }; this.agents.push(a); return a; }
  ev(k, o = {}) { this.events.push({ k, ...o }); }
  say(a, key, txt) { const L = txt || (this.client.lines[key] && this.R.pick(this.client.lines[key])); if (L) this.ev('say', { who: a === this.vip ? this.client.short : a.name || 'Passant', text: L, vip: a === this.vip }); }
  radio(text) { this.ev('say', { who: 'Zentrale', text, radio: true }); }
  poly(ids) { const pts = ids.map(i => ({ x: NODES[i][0], z: NODES[i][1], id: i })); let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += dist(pts[i - 1], pts[i]); pts[i].s = s; } return { pts, len: s }; }
  at(leg, s) { const p = leg.pts; for (let i = 1; i < p.length; i++) if (s <= p[i].s) { const k = (s - p[i - 1].s) / (p[i].s - p[i - 1].s || 1); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, z: p[i - 1].z + (p[i].z - p[i - 1].z) * k, i }; } const l = p[p.length - 1]; return { x: l.x, z: l.z, i: p.length - 1 }; }

  // ---------- Threat Director: liest den Plan und legt Zeitpunkte und Härte fest ----------
  direct() {
    const R = this.R, safes = this.plan.safes.map(i => SAFES[i]);
    const weak = (leg, s, t) => {
      const q = this.at(leg, s), e = edgeOf(leg.pts[Math.max(0, q.i - 1)].id, leg.pts[q.i].id) || STREETS.main, near = Math.min(99, ...safes.map(o => dist(o, q)));
      const narrow = 1 - clamp(e.w / 12, 0, 1);
      return (t === 'gun' ? e.sight * .9 + narrow * .3 : t === 'kidnap' ? (['ring', 'west', 'ost'].includes(e.s) ? 1.5 : 0) : narrow * .8 + (1 - e.exits) * .7) + clamp(near / 60, 0, 1) * .6;
    };
    this.beats = this.mission.beats.map(b => {
      const o = { ...b, done: false }; if (b.leg === 'stop') return o; const leg = this.legs[b.leg]; o.s = b.f * leg.len;
      if (['thugs', 'knife', 'gun', 'kidnap'].includes(b.t)) {
        let best = -1; for (let k = -6; k <= 6; k++) { const s = clamp(b.f * leg.len + k * leg.len * .03, 6, leg.len - 4), w = weak(leg, s, b.t) + R() * .15; if (w > best) { best = w; o.s = s; } } o.w8 = best;
        const q = this.at(leg, o.s), e = edgeOf(leg.pts[Math.max(0, q.i - 1)].id, leg.pts[q.i].id); o.where = e?.name;
        if (b.t === 'thugs' && best > 1.55 && this.mission.tier > 1) o.n = (b.n || 1) + 1;
        o.s = Math.max(4, o.s - 13);
      } else o.s = clamp(o.s + R.range(-5, 5), 3, leg.len - 4);
      return o;
    }).sort((a, b) => (a.leg === 'stop' ? .5 : a.leg) - (b.leg === 'stop' ? .5 : b.leg) || a.s - b.s);
    this.hot = this.beats.filter(b => b.w8).sort((a, b) => b.w8 - a.w8)[0];
    // Der Verfolger sieht jedes Mal gleich aus
    this.stalkerLook = { ...randomLook(R), f: 0, hs: 'cap', top: 'jacket', tc: R.pick([0x5d6b4a, 0x8a3b4c, 0xc9b48c]), h: 1, bag: 0, glasses: 1 };
    this.gap = 0; this.stalks = 0;
  }
  populate() {
    const R = this.R, night = this.mission.time === 'night', rain = this.mission.time === 'rain', n = Math.round((night ? 30 : rain ? 46 : 74) * (this.mission.dense || 1));
    for (let i = 0; i < n; i++) this.addCiv();
    for (let i = 0; i < (night ? 2 : 7); i++) { const e = R.pick([['m3', 'mode'], ['mode', 'm4'], ['m5', 'k2'], ['k2', 'rathaus'], ['m6', 'k2'], ['hotel', 'm2']]), a = NODES[e[0]], b = NODES[e[1]], k = R.range(.2, .8), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k + R.pick([-3.4, 3.4]); if (!this.nav.free(x, z)) continue; const m = R.int(2, 3), r = .62; for (let j = 0; j < m; j++) { const an = j / m * 6.28; this.agent('civ', x + Math.cos(an) * r, z + Math.sin(an) * r, { st: 'stand', pose: 'talk', poseT: R() * 9, yaw: yawTo(-Math.cos(an), -Math.sin(an)), cues: [CUE.chat] }); } }
  }
  addCiv(far) {
    const R = this.R, crowdE = Object.keys(NODES); let a, tries = 0, n;
    do { n = R.pick(crowdE); const o = R.pick(ADJ[n]); a = { n, e: o.e, to: o.to }; tries++; } while ((R() > a.e.crowd || (far && Math.hypot(NODES[n][0] - this.vip.x, NODES[n][1] - this.vip.z) < 45)) && tries < 40);
    const A = NODES[a.n], B = NODES[a.to], k = far ? 0 : R(), off = R.range(-1, 1) * (a.e.w / 2 - 1.1), L = a.e.len, nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L;
    const p = this.agent('civ', A[0] + (B[0] - A[0]) * k + nx * off, A[1] + (B[1] - A[1]) * k + nz * off, { st: 'walk', to: a.to, from: a.n, pace: R.range(1, 1.6) });
    const c = this.nav.freeCell(p.x, p.z); if (!this.nav.free(p.x, p.z)) { p.x = BOUNDS.x0 + c % this.nav.w + .5; p.z = BOUNDS.z0 + ((c / this.nav.w) | 0) + .5; }
    p.cues = [p.look.bag ? CUE.bag : R.pick([CUE.stroll, CUE.hurry, CUE.phone, CUE.stroll])]; if (p.cues[0] === CUE.phone) p.pose = 'phone';
    if (p.look.top === 'hoodie' && R.chance(.4)) { p.look.hood = 1; p.cues.push(CUE.hood); }
    this.civGoal(p); return p;
  }
  civGoal(p) { const e = edgeOf(p.from, p.to) || STREETS.main, B = NODES[p.to]; p.gx = clamp(B[0] + this.R.range(-1, 1) * (Math.min(e.w, 14) / 2 - 1.2), -98, 98); p.gz = clamp(B[1] + this.R.range(-1, 1) * (Math.min(e.w, 14) / 2 - 1.2), -55.8, 47.3); }

  // ---------- Bewegung ----------
  moveTo(a, x, z, speed, dt, stop = .3) {
    const d = Math.hypot(x - a.x, z - a.z); if (d < stop) { this.steer(a, 0, 0, dt); return true; }
    a.pathT = (a.pathT ?? 0) - dt;
    if (a.pathT <= 0 || Math.hypot((a.pgx ?? 1e9) - x, (a.pgz ?? 1e9) - z) > 2.5) {
      a.pathT = .5 + (a.id % 7) * .06; a.pgx = x; a.pgz = z;
      a.path = this.nav.walkLine(a.x, a.z, x, z) ? null : this.nav.path(a.x, a.z, x, z);
    }
    let tx = x, tz = z;
    if (a.path && a.path.length) { const p = a.path[0]; if (a.path.length > 1 && Math.hypot(p.x - a.x, p.z - a.z) < .7) a.path.shift(); tx = a.path[0].x; tz = a.path[0].z; }
    const dd = Math.hypot(tx - a.x, tz - a.z) || 1; this.steer(a, (tx - a.x) / dd * speed, (tz - a.z) / dd * speed, dt); return false;
  }
  steer(a, vx, vz, dt, acc = 9) {
    if (vx || vz) for (const b of this.agents) {
      if (b === a || b.gone || b.pose === 'ko') continue; const dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz; if (d2 > 1.7 || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), k = (1.3 - d) * 1.7; vx += dx / d * k + -dz / d * k * .5; vz += dz / d * k + dx / d * k * .5;
    }
    const m = Math.min(1, acc * dt); a.vx += (vx - a.vx) * m; a.vz += (vz - a.vz) * m;
  }
  face(a, x, z, dt, k = 8) { a.yaw += angDiff(yawTo(x - a.x, z - a.z), a.yaw) * Math.min(1, k * dt); }
  integrate(a, dt) {
    a.x += (a.vx + a.kx) * dt; a.z += (a.vz + a.kz) * dt; const f = Math.exp(-6 * dt); a.kx *= f; a.kz *= f;
    this.nav.collide(a, a === this.player ? .36 : .3);
    a.spd = Math.hypot(a.vx, a.vz); a.walk += a.spd * dt; a.poseT += dt;
    if (a !== this.player && a.spd > .35 && !a.lockYaw) a.yaw += angDiff(yawTo(a.vx, a.vz), a.yaw) * Math.min(1, 8 * dt);
  }
  separate() {
    const A = this.agents; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j], dx = b.x - a.x, dz = b.z - a.z; if (dx > .6 || dx < -.6 || dz > .6 || dz < -.6) continue; const d = Math.hypot(dx, dz); if (d > .56 || d < 1e-5 || a.pose === 'ko' || b.pose === 'ko' || a.gone || b.gone || (a.held === b || b.held === a)) continue;
      const wa = a === this.player ? .15 : a === this.vip ? .3 : .7, wb = b === this.player ? .15 : b === this.vip ? .3 : .7, k = (.56 - d) / d / (wa + wb); a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.z += dz * k * wb;
    }
  }
  get hostiles() { return this.agents.filter(a => a.foe && !a.out); }
  active() { return this.agents.filter(a => a.foe && !a.out && a.commit); }

  // ---------- Hauptschritt ----------
  step(dt, inp) {
    if (this.over) { this.t += dt; for (const a of this.agents) a.poseT += dt; return; }
    this.t += dt; this.events.length > 300 && (this.events.length = 0);
    this.playerStep(dt, inp); this.vipStep(dt); if (this.partner) this.partnerStep(dt);
    for (const a of this.agents) { if (a === this.player || a === this.vip || a === this.partner) continue; if (a.stag > 0) a.stag -= dt; if (a.foe) this.foeStep(a, dt); else this.civStep(a, dt); }
    for (const a of this.agents) if (!a.gone) this.integrate(a, dt); this.separate();
    if (this.van) this.vanStep(dt);
    this.directorStep(dt); this.perceive(dt, inp); this.context(inp); this.cover();
    this.agents = this.agents.filter(a => !a.gone);
    const act = this.active().length; if (act) this.alarm = 3; else if (this.alarm > 0) { this.alarm -= dt; if (this.alarm <= 0) { this.alarm = 0; this.ev('clear'); if (this.vip.mode !== 'wait') this.vip.mode = this.vip.mode === 'follow' || this.vip.mode === 'car' ? this.vip.mode : 'route'; if (this.vip.hp > 0) this.say(this.vip, 'thanks'); this.gap = 7; } }
    const hot = this.hostiles.reduce((m, a) => Math.max(m, a.commit ? 1 : clamp(1 - dist(a, this.vip) / 40, 0, .7)), 0);
    this.tension += (Math.max(.12, hot) - this.tension) * dt * (hot > this.tension ? 1.4 : .25);
    if (this.vip.hp <= 0) this.end(false, 'Die Schutzperson hat nicht überlebt.'); else if (this.player.hp <= 0) this.end(false, 'Du wurdest ausgeschaltet.');
  }

  playerStep(dt, inp) {
    const p = this.player, v = this.vip; p.yaw = inp.yaw; p.pitch = inp.pitch; this.cool = Math.max(0, this.cool - dt);
    for (const a of inp.actions) this.action(a, inp);
    if (this.reload > 0) { this.reload -= dt; if (this.reload <= 0) { const n = Math.min(12 - this.inv.gun, this.reserve); this.inv.gun += n; this.reserve -= n; } }
    const fwdx = -Math.sin(p.yaw), fwdz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    let mx = rx * inp.mx + fwdx * inp.mz, mz = rz * inp.mx + fwdz * inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    p.crouch = inp.crouch; p.block = inp.block && this.cool < .25; this.blockT = p.block ? this.blockT + dt : 0;
    let sp = 2.75; if (inp.sprint && ml > .1 && p.stamina > 1 && !p.crouch && !p.block) { sp = 5.4; p.stamina -= dt * 13; } else p.stamina = Math.min(p.maxSt, p.stamina + dt * (ml > .1 ? 11 : 18));
    if (p.crouch) sp = 1.5; if (p.block) sp *= .6;
    // VIP führen
    const canHold = v.mode !== 'gone' && !v.taken && dist(p, v) < (p.held ? 2.4 : 2.1);
    if (inp.grab && canHold && !this.covering) { if (!p.held) { p.held = v; this.used.grab++; this.ev('grab'); v.panicT = 0; v.busy = 0; if (!this.alarm) { this.trustAdd(-1.5); if (this.R.chance(.5)) this.say(v, 'grab'); } } sp *= .74 + this.skills.guard * .06; } else p.held = null;
    // Body Cover
    this.covering = inp.cover && !v.taken && v.mode !== 'gone' && dist(p, v) < 4.2 && v.hp > 0;
    if (this.covering) {
      if (!this.wasCover) { this.used.cover++; this.ev('cover'); v.panicT = 0; }
      const th = this.nearestThreat(v, 40), dx = th ? th.x - v.x : -Math.sin(p.yaw), dz = th ? th.z - v.z : -Math.cos(p.yaw), d = Math.hypot(dx, dz) || 1, tx = v.x + dx / d * .75, tz = v.z + dz / d * .75, k = 7 + this.skills.guard * 2;
      p.vx = (tx - p.x) * k + mx * 1.5; p.vz = (tz - p.z) * k + mz * 1.5; const s = Math.hypot(p.vx, p.vz); if (s > 7) { p.vx *= 7 / s; p.vz *= 7 / s; }
      v.creep = [mx * 1.5, mz * 1.5];
    } else { const a = Math.min(1, 12 * dt); p.vx += (mx * sp - p.vx) * a; p.vz += (mz * sp - p.vz) * a; }
    this.wasCover = this.covering;
    if (p.punch > 0) { p.punch -= dt; if (p.punch <= .2 && !p.hitDone) { p.hitDone = true; this.strike(); } }
    if (inp.fire && this.cool <= 0 && !p.held && !p.block) this.attack();
  }
  attack() {
    const p = this.player, w = p.weapon; this.engagedNow = true;
    if (w === 'fist') { if (p.stamina < 6) return; p.stamina -= 7; p.punch = .34; p.hitDone = false; this.cool = .42; this.ev('swing'); }
    else if (w === 'spray') { if (this.inv.spray <= 0) return this.ev('empty'); this.inv.spray--; this.cool = .7; this.ev('spray'); for (const a of this.cone(4.6, .5)) { if (a.foe) { a.stag = 4.2; a.blind = 1; this.commit(a); } else this.hurtCiv(a, 0); } }
    else if (w === 'taser') { if (this.inv.taser <= 0) return this.ev('empty'); this.inv.taser--; this.cool = 1.3; const a = this.aimed(8.5, .16); this.ev('taser', { to: a && { x: a.x, z: a.z } }); if (a) { if (a.foe) { a.stag = 7; a.hp = Math.min(a.hp, 12); a.zap = 1; this.commit(a); } else this.hurtCiv(a, 10); } }
    else if (w === 'gun') {
      if (this.reload > 0) return; if (this.inv.gun <= 0) { this.action('reload'); return this.ev('empty'); }
      this.inv.gun--; this.cool = .24; this.shots++; const a = this.aimed(60, .035, true); this.ev('shot', { x: p.x, z: p.z, own: true, to: a && { x: a.x, z: a.z } }); this.scare(p.x, p.z, 30);
      if (a) { if (a.foe) { this.commit(a); this.hit(a, 34, p, true); } else if (a !== this.vip) this.hurtCiv(a, 60); }
    }
  }
  cone(r, half) { const p = this.player; return this.agents.filter(a => a !== p && a !== this.vip && a !== this.partner && a.pose !== 'ko' && !a.gone && dist(a, p) < r && Math.abs(angDiff(yawTo(a.x - p.x, a.z - p.z), p.yaw)) < half); }
  aimed(r, tol, shot) {
    const p = this.player; let best = null, bd = r; for (const a of this.agents) { if (a === p || a === this.partner || a.pose === 'ko' || a.gone || (a === this.vip && !shot)) continue; const d = dist(a, p); if (d > bd) continue; const da = Math.abs(angDiff(yawTo(a.x - p.x, a.z - p.z), p.yaw)); if (da < Math.max(tol, .34 / d) && this.nav.sight(p.x, p.z, a.x, a.z)) { best = a; bd = d; } } return best === this.vip ? null : best;
  }
  strike() {
    const p = this.player, c = this.cone(2.1, .75).sort((a, b) => (b.foe ? 1 : 0) - (a.foe ? 1 : 0) || dist(a, p) - dist(b, p))[0]; if (!c) return;
    if (!c.foe) return this.hurtCiv(c, 12);
    this.commit(c); this.ev('punch', { x: c.x, z: c.z }); this.hit(c, 17 + this.skills.fight * 4, p); c.poise = (c.poise || 0) + 1; this.knock(c, p, 2.2); if (c.poise >= 2 || this.skills.fight > 1) { c.stag = Math.max(c.stag, 1.3); c.wind = 0; c.poise = 0; }
  }
  knock(a, from, v) { const d = dist(a, from) || 1; a.kx += (a.x - from.x) / d * v; a.kz += (a.z - from.z) / d * v; }
  hit(a, dmg, from, lethal) {
    a.hp -= dmg; a.flash = this.t; if (a.held) { a.held.taken = null; a.held = null; }
    if (a.hp <= 0) { this.ko(a, lethal); }
  }
  ko(a, lethal) { if (a.out) return; a.out = true; a.pose = 'ko'; a.poseT = 0; a.vx = a.vz = 0; a.mark = 0; a.prop = null; this.ev('ko', { x: a.x, z: a.z }); this.log.push(lethal ? 'shot' : 'ko'); if (a.held) { a.held.taken = null; a.held = null; } }
  commit(a) {
    if (a.commit || !a.foe) return; a.commit = true; this.engaged++; a.revealed = 1; this.ev('alarm', { x: a.x, z: a.z }); const v = this.vip;
    if (!v.taken && !this.player.held && this.R() * 100 > this.client.nerven + this.trust * .25 && v.mode !== 'gone') { v.panicT = this.R.range(1.6, 3.4); v.freeze = this.R.chance(.45); this.say(v, 'panic'); } v.busy = 0;
    for (const b of this.agents) if (b.foe && b.gang && b.gang === a.gang && !b.out) { b.commit = true; b.revealed = 1; }
  }
  trustAdd(n) { this.trust = clamp(this.trust + n, 0, 100); }
  hurtCiv(a, dmg) {
    this.falseAlarms++; this.harmed += dmg > 20 ? 1 : 0; this.trustAdd(-12); this.ev('false', { text: dmg > 20 ? 'Unbeteiligter getroffen' : 'Unschuldigen angegriffen' }); a.hp -= dmg; this.knock(a, this.player, 3); this.scare(a.x, a.z, 10); a.st = 'flee'; a.fearT = 9; if (a.hp <= 0 || dmg > 40) this.ko(a);
    if (dmg > 40) this.end(false, 'Du hast auf einen Unbeteiligten geschossen. Deine Lizenz ist weg.');
  }
  scare(x, z, r) { for (const a of this.agents) if (a.role === 'civ' && !a.foe && a.pose !== 'ko' && Math.hypot(a.x - x, a.z - z) < r) { if (a.st !== 'flee') { this.crowdPanic++; a.st = 'flee'; } a.fearT = this.R.range(5, 10); a.fx = x; a.fz = z; a.pose = 'idle'; a.path = null; a.pathT = 0; a.fg = null; } }
  damageVip(d, from) { const v = this.vip; if (v.mode === 'gone') return; v.hp -= d; v.flash = this.t; this.trustAdd(-6); this.ev('viphit', { d }); if (v.hp > 0) this.say(v, 'hurt'); }
  damagePlayer(d, from, bullet) {
    const p = this.player; let k = 1 - p.armor; if (this.covering) k *= .75;
    if (!bullet && p.block && Math.abs(angDiff(yawTo(from.x - p.x, from.z - p.z), p.yaw)) < 1.1) { if (this.blockT < .32 + this.skills.fight * .07) { from.stag = 2.4; from.wind = 0; from.prop = null; from.w = 'fist'; this.ev('parry', { x: from.x, z: from.z }); return; } k *= .22; p.stamina = Math.max(0, p.stamina - 14); this.ev('blocked'); }
    p.hp -= d * k; this.ev('hurt', { d: d * k, x: from.x, z: from.z });
  }
  nearestThreat(o, r) { let b = null, bd = r; for (const a of this.agents) if (a.foe && !a.out && (a.commit || a.mark) && !a.fleeing) { const d = dist(a, o); if (d < bd) { bd = d; b = a; } } return b; }

  action(k, inp) {
    const p = this.player, v = this.vip;
    if (k === 'use') return this.use();
    if (k === 'mark') { const f = this.focus; if (f && f !== v && f !== this.partner) { f.mark = f.mark ? 0 : 1; this.used.mark++; this.ev('mark', { on: f.mark }); } return; }
    if (k === 'shove') { if (this.cool > 0 || p.stamina < 12) return; p.stamina -= 14; this.cool = .75; this.ev('shove'); for (const a of this.cone(2.2, .7).slice(0, 2)) { this.knock(a, p, 8.5); if (a.foe) { this.commit(a); a.stag = Math.max(a.stag, 1.15); a.wind = 0; if (a.held) { a.held.taken = null; a.held = null; } } else { if (!a.pushed) { a.pushed = 1; this.trustAdd(-3); this.pushes = (this.pushes || 0) + 1; this.ev('note', { text: 'Passant geschubst' }); } a.st = 'flee'; a.fearT = 3; a.fx = p.x; a.fz = p.z; a.fg = null; } } return; }
    if (k === 'swap') { const L = Object.keys(this.inv); p.weapon = L[(L.indexOf(p.weapon) + 1) % L.length]; this.cool = .3; this.reload = 0; this.ev('swap'); return; }
    if (k === 'reload') { if (p.weapon === 'gun' && this.reload <= 0 && this.inv.gun < 12 && this.reserve > 0) { this.reload = 1.5; this.ev('reload'); } return; }
    if (k === 'intercept' && this.partner) { const m = this.agents.filter(a => a.mark && !a.out).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (m) { this.partner.task = m; this.ev('say', { who: 'Mira', text: 'Verstanden, ich übernehme die Person.', radio: true }); } return; }
    if (k === 'fallback') { if (this.leg === 1 && this.plan.alt && !this.fallback) { this.fallback = true; const c = this.nearestOn(this.poly(this.plan.alt)); this.legs[1] = c.leg; this.prog = c.s; this.radio('Ausweichroute aktiv. Neue Wegpunkte gesetzt.'); this.ev('route'); this.beats.forEach(b => { if (b.leg === 1 && !b.done) b.s = Math.max(b.s, this.prog + 25); }); this.gap = Math.max(this.gap, 10); } return; }
    const map = { c1: 'follow', c2: 'wait', c3: 'down', c4: 'car', c5: 'route' }; if (map[k]) this.command(map[k]);
  }
  nearestOn(leg) { let b = 0, bd = 1e9; for (let s = 0; s <= leg.len; s += 1) { const q = this.at(leg, s), d = dist(q, this.vip); if (d < bd) { bd = d; b = s; } } return { leg, s: b }; }
  command(m) {
    const v = this.vip; if (v.taken || v.mode === 'gone' || dist(this.player, v) > 22) return; this.ev('cmd', { m });
    if (this.atStop && !this.alarm && m !== 'route' && m !== 'down') { this.say(v, 'refuse'); this.trustAdd(-2); return; }
    const ob = this.client.gehorsam * .6 + this.trust * .5 + (this.alarm ? 30 : 0);
    if (this.R() * 100 > ob + 12) { this.say(v, 'refuse'); return; }
    if (v.busy > 0 && !this.alarm) this.trustAdd(-3); v.busy = 0; const calm = v.panicT > 0; v.panicT = 0; v.pendT = calm ? .25 : (100 - this.client.gehorsam) * .008; v.pend = m; if (this.R.chance(.45)) this.say(v, 'obey');
  }
  use() {
    const c = this.ctx, v = this.vip; if (!c) return;
    if (c.k === 'cuff') { const a = c.a; this.ko(a); a.cuffed = 1; this.log.push('cuff'); this.ev('cuff'); }
    else if (c.k === 'car') this.finish(c.early);
    else if (c.k === 'safe') { this.safeUsed++; c.s.used = 1; this.plan.usedSafe = c.id; v.hp = Math.min(100, v.hp + 25); this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35); this.trustAdd(5); for (const a of this.hostiles) { if (a.commit) { a.fleeing = 1; a.commit = false; a.out = true; } } this.van = null; if (v.taken) { v.taken.held = null; v.taken = null; } v.panicT = 0; v.mode = 'route'; this.gap = 14; this.alarm = 0; this.ev('safe', { name: c.name }); this.prog = this.nearestOn(this.legs[this.leg]).s; }
    else if (c.k === 'talk') this.talk(c.a);
    else if (c.k === 'nudge') { v.busy = 0; this.trustAdd(-2); this.say(v, 'obey'); }
    else if (c.k === 'follow') { v.mode = 'route'; }
  }
  talk(a) {
    this.used.talk++; const p = this.player; a.talkT = 2.2; this.ev('talk'); this.ev('say', { who: 'Du', text: this.R.pick(a.foe ? ['Stehen bleiben. Hände zeigen.', 'Das reicht. Keinen Schritt weiter.'] : a.fan ? ['Bitte Abstand halten.', 'Heute keine Fotos, danke.'] : ['Entschuldigung, kann ich helfen?', 'Bitte machen Sie Platz.']), own: true });
    if (a.fan) { a.fan = 0; a.st = 'walk'; a.pose = 'idle'; this.vip.busy = this.vip.fanA === a ? 0 : this.vip.busy; this.trustAdd(this.client.oeff > 65 ? -2 : 3); this.ev('note', { text: 'Fan abgewiesen' }); return; }
    if (a.decoy) { a.cleared = 1; a.obs = 9; a.decoy = 0; a.st = 'walk'; a.pose = 'idle'; a.prop = null; this.ev('note', { text: 'Überprüft: harmlos', good: 1 }); a.name = 'Passant'; this.say(a, 0, this.R.pick(['Oh, Verzeihung! Ich wollte nur fragen, wie spät es ist.', 'Schon gut, ich gehe ja.'])); return; }
    if (a.foe) {
      const known = a.cues.slice(0, this.cueCount(a)).reduce((s, c) => s + Math.max(0, c.s), 0), ch = .28 + known * .09 + this.skills.sense * .06 + (a.kind === 'gun' ? -.05 : 0);
      if (this.R() < ch) { a.fleeing = 1; a.out = true; a.pose = 'idle'; a.prop = null; a.mark = 0; this.prevented++; this.ev('prevent', { text: 'Bedrohung im Vorfeld abgewendet' }); if (a.gang) for (const b of this.agents) if (b.gang === a.gang && b !== a && !b.out && this.R.chance(.6)) { b.fleeing = 1; b.out = true; b.prop = null; b.pose = 'idle'; } if (a.kind === 'stalker') for (const b of this.beats) if (b.t === 'stalker') b.done = true; }
      else { a.name = 'Unbekannter'; this.say(a, 0, this.R.pick(['Verpiss dich!', 'Du hättest weggehen sollen.'])); this.commit(a); a.tgt = 'player'; }
      return;
    }
    if (a.st === 'stand' || a.st === 'walk') { a.st = 'walk'; a.to ??= 'm4'; a.from ??= 'm3'; if (!a.gx) this.civGoal(a); a.pose = 'idle'; this.gripes = (this.gripes || 0) + 1; if (this.gripes > 4) this.trustAdd(-1); }
  }

  // ---------- Schutzperson ----------
  vipStep(dt) {
    const v = this.vip, p = this.player, C = this.client; if (v.mode === 'gone') return; v.crouch = false; v.lockYaw = false; v.pose = v.pose === 'grabbed' ? 'idle' : v.pose;
    if (v.pendT > 0) { v.pendT -= dt; if (v.pendT <= 0) { v.mode = v.pend; if (v.mode === 'route') this.prog = this.nearestOn(this.legs[this.leg]).s; } }
    const hurt = v.hp < 45 ? .72 : 1, run = (3.4 + C.fitness * .022) * hurt;
    // Planabweichung messen
    const q = this.nearestOnCached(); if (q > 9) this.offRoute += dt; else this.onRoute += dt;
    if (v.taken) { const k = v.taken; v.pose = 'grabbed'; v.x += (k.x + Math.sin(k.yaw) * .55 - v.x) * Math.min(1, dt * 9); v.z += (k.z + Math.cos(k.yaw) * .55 - v.z) * Math.min(1, dt * 9); v.vx = k.vx; v.vz = k.vz; v.yaw = k.yaw; v.lockYaw = true; return; }
    if (p.held === v) { const tx = p.x + Math.cos(p.yaw) * -.62 + Math.sin(p.yaw) * .28, tz = p.z - Math.sin(p.yaw) * -.62 + Math.cos(p.yaw) * .28; v.vx = (tx - v.x) * 9; v.vz = (tz - v.z) * 9; const s = Math.hypot(v.vx, v.vz); if (s > 6) { v.vx *= 6 / s; v.vz *= 6 / s; } v.pose = 'held'; v.path = null; return; }
    if (this.covering) { v.crouch = true; v.pose = 'cower'; const [a, b] = v.creep || [0, 0]; v.vx = a; v.vz = b; return; }
    if (v.pose === 'held' || v.pose === 'cower') v.pose = 'idle';
    if (v.panicT > 0) { v.panicT -= dt; const th = this.nearestThreat(v, 40); if (v.freeze || !th) { v.pose = 'cower'; v.crouch = true; this.steer(v, 0, 0, dt); } else { v.pose = 'panic'; const d = dist(v, th) || 1; this.moveTo(v, v.x + (v.x - th.x) / d * 6, v.z + (v.z - th.z) / d * 6, run, dt); } if (v.panicT <= 0) v.pose = 'idle'; return; }
    if (v.mode === 'down') { v.pose = 'cower'; v.crouch = true; this.steer(v, 0, 0, dt); return; }
    if (v.mode === 'wait') { this.steer(v, 0, 0, dt); if (!this.alarm) this.face(v, p.x, p.z, dt, 2); return; }
    if (v.mode === 'car') { if (this.moveTo(v, this.car.ex, this.car.ez, this.alarm ? run : 2.6, dt, 1)) { } return; }
    if (this.alarm && v.mode !== 'follow') { const th = this.nearestThreat(v, 40) || this.active()[0]; if (th && dist(v, p) < 14) { const d = dist(p, th) || 1; this.moveTo(v, p.x + (p.x - th.x) / d * 1.5, p.z + (p.z - th.z) / d * 1.5, run * .9, dt, .5); if (v.spd < .5) this.face(v, th.x, th.z, dt); } else this.moveTo(v, p.x, p.z, run, dt, 2); return; }
    if (v.mode === 'follow') { const d = dist(v, p); this.moveTo(v, p.x + Math.sin(p.yaw) * 1.3, p.z + Math.cos(p.yaw) * 1.3, d > 5 || this.alarm ? run : Math.max(1.9, Math.min(2.9, p.spd * 1.05)), dt, .7); this.checkStop(dt); return; }
    // Stationen
    if (this.checkStop(dt)) return;
    if (v.busy > 0) { v.busy -= dt; this.steer(v, 0, 0, dt); const f = v.fanA; if (f && !f.gone) this.face(v, f.x, f.z, dt); else if (v.lookAt) this.face(v, v.lookAt.x, v.lookAt.z, dt); v.pose = f ? 'selfie' : v.lookAt?.pose || 'idle'; if (v.busy <= 0) { v.pose = 'idle'; if (v.tol) { this.trustAdd(5); v.tol = 0; this.ev('note', { text: 'Wunsch erfüllt, Vertrauen steigt', good: 1 }); } v.fanA = null; } return; }
    v.pose = 'idle';
    // Eigensinn
    if (!this.atStop && this.t > this.detourAt && !this.alarm) { this.detourAt = this.t + this.R.range(28, 60) * (1.5 - C.eigensinn / 100); if (this.R() * 100 < C.eigensinn + 15 && this.prog < this.legs[this.leg].len - 12) { v.busy = this.R.range(5, 8); v.tol = 1; v.fanA = null; const side = this.R.chance(.5) ? 1 : -1; v.lookAt = { x: v.x + Math.cos(v.yaw) * 3 * side, z: v.z - Math.sin(v.yaw) * 3 * side, pose: this.R.pick(['phone', 'idle', 'talk']) }; this.say(v, 'detour'); return; } }
    // Route gehen, sofern der Schutz in der Nähe ist
    const leg = this.legs[this.leg], far = dist(v, p);
    if (far > 11) { this.steer(v, 0, 0, dt); this.face(v, p.x, p.z, dt, 3); if (!v.waitSaid) { v.waitSaid = 1; this.ev('note', { text: C.short + ' wartet auf dich' }); } return; } v.waitSaid = 0;
    const tgt = this.at(leg, Math.min(leg.len, this.prog + 2.2)); if (dist(v, tgt) < 2.4) this.prog = Math.min(leg.len, this.prog + VIP_SPEED * dt * 1.15);
    if (this.prog >= leg.len - .1 && dist(v, tgt) < 1.2) { this.steer(v, 0, 0, dt); return; }
    this.moveTo(v, tgt.x, tgt.z, VIP_SPEED * hurt, dt, .4);
  }
  nearestOnCached() { this.nqT = (this.nqT ?? 0) - 1; if (this.nqT <= 0) { this.nqT = 30; this.nqV = dist(this.at(this.legs[this.leg], this.nearestOn(this.legs[this.leg]).s), this.vip); } return this.nqV; }
  checkStop(dt) {
    if (this.leg !== 0) return false; const s = this.stops.find(o => !o.done), v = this.vip; if (!s) return false;
    if (!this.atStop) { if (dist(v, s) < 2.2) { this.atStop = s; this.stopTimer = this.stopTotal = s.t; this.say(v, 'stop'); this.ev('stop', { label: s.label }); } else return false; }
    if (this.alarm) return false; this.stopTimer -= dt; this.steer(v, 0, 0, dt); v.busy = 0; v.pose = this.mission.id === 'm5' ? 'speech' : 'talk';
    if (this.mission.id === 'm5') this.face(v, s.x, s.z + 8, dt, 3);
    if (this.stopTimer <= 0) { s.done = true; this.atStop = null; v.pose = 'idle'; if (this.stops.every(o => o.done)) { this.leg = 1; this.prog = 0; v.mode = 'route'; this.gap = Math.max(this.gap, 3); this.say(v, 'done'); this.ev('leg', { label: this.car.name }); } else { this.ev('leg', { label: this.stops.find(o => !o.done).label }); this.prog = Math.max(this.prog, this.nearestOn(this.legs[0]).s); } }
    return true;
  }

  partnerStep(dt) {
    const m = this.partner, p = this.player, v = this.vip; if (m.stag > 0) { m.stag -= dt; this.steer(m, 0, 0, dt); return; }
    let t = m.task && !m.task.out && !m.task.gone ? m.task : null; if (!t) { m.task = null; t = this.active().filter(a => dist(a, v) < 13 && a.kind !== 'gun').sort((a, b) => dist(a, m) - dist(b, m))[0]; if (t && dist(t, p) < 2 && this.active().length === 1) t = null; }
    if (t) { m.pose = 'idle'; if (this.moveTo(m, t.x, t.z, 4.6, dt, 1.15)) { m.hold = (m.hold || 0) + dt; m.pose = 'punch'; if (t.foe) { this.commit(t); t.stag = Math.max(t.stag, .35); if (m.hold > 1.9) { this.ko(t); t.cuffed = 1; m.hold = 0; m.task = null; this.ev('say', { who: 'Mira', text: 'Person ist fixiert.', radio: true }); } } else if (m.hold > 1) { t.decoy = 0; t.cleared = 1; t.obs = 9; t.mark = 0; t.st = 'walk'; m.hold = 0; m.task = null; this.ev('say', { who: 'Mira', text: 'Person ist sauber.', radio: true }); } } return; }
    m.hold = 0; m.pose = 'idle'; const a = Math.atan2(p.x - v.x, p.z - v.z) + Math.PI, x = v.x + Math.sin(a) * 1.7, z = v.z + Math.cos(a) * 1.7; this.moveTo(m, x, z, dist(m, v) > 5 ? 5 : 2.5, dt, .6); if (m.spd < .3) this.face(m, m.x + (m.x - v.x), m.z + (m.z - v.z), dt, 3);
  }

  // ---------- Passanten ----------
  civStep(a, dt) {
    if (a.pose === 'ko') { a.vx = a.vz = 0; return; } const v = this.vip;
    if (a.talkT > 0) { a.talkT -= dt; this.steer(a, 0, 0, dt); this.face(a, this.player.x, this.player.z, dt); return; }
    if (a.fearT > 0) { a.fearT -= dt; if (!a.fg) { const an = Math.atan2(a.x - (a.fx ?? this.player.x), a.z - (a.fz ?? this.player.z)) + this.R.range(-.7, .7); a.fg = { x: clamp(a.x + Math.sin(an) * 18, -97, 97), z: clamp(a.z + Math.cos(an) * 18, -55, 47) }; } a.pose = 'panic'; if (this.moveTo(a, a.fg.x, a.fg.z, 4.3, dt, 1)) a.fg = null; if (a.fearT <= 0) { a.pose = 'idle'; a.st = 'walk'; a.to ??= 'm4'; a.from ??= 'm3'; if (!a.gx) this.civGoal(a); } return; }
    if (a.fan) { const d = dist(a, v); a.fanT = (a.fanT || 0) + dt; if (this.alarm || a.fanT > 32) { a.fan = 0; return; } if (a.posing > 0) { a.posing -= dt; this.steer(a, 0, 0, dt); this.face(a, v.x, v.z, dt); a.pose = 'selfie'; if (a.posing <= 0) { a.fan = 0; a.pose = 'idle'; } return; } if (d < 1.5) { if (!this.atStop && v.mode === 'route' && this.R() * 100 < this.client.oeff + 10) { a.posing = 5.5; v.busy = 5.5; v.fanA = a; v.tol = 1; this.say(v, 'fan'); } else { a.fan = 0; } } else { a.pose = d < 6 ? 'wave' : 'idle'; this.moveTo(a, v.x, v.z, 2.45, dt, 1.3); } return; }
    if (a.decoy) { const d = dist(a, v); if (this.alarm) { a.decoy = 0; a.pose = 'idle'; return; } if (d < 2.6) { a.decoy = 0; a.cleared = 1; a.obs = 9; a.pose = a.dk === 'watch' ? 'phone' : 'offer'; a.prop = a.dk === 'watch' ? null : a.dk; a.talkT = 0; a.standT = 3; a.st = 'pause'; a.name = 'Passant'; this.say(a, 0, { flowers: 'Für Sie! Ich wollte nur Danke sagen.', card: 'Könnten Sie das unterschreiben?', watch: 'Entschuldigung, wie spät ist es?' }[a.dk]); this.ev('note', { text: 'Falscher Alarm. Gut, dass du ruhig geblieben bist', good: 1 }); this.trustAdd(3); } else { a.pose = 'hand'; this.moveTo(a, v.x, v.z, 2.5, dt, 1.5); if (a.obs > this.clearAt()) { a.pose = 'offer'; a.prop = a.dk === 'watch' ? null : a.dk; } } return; }
    if (a.st === 'pause') { a.standT -= dt; this.steer(a, 0, 0, dt); this.face(a, v.x, v.z, dt); if (a.standT <= 0) { a.st = 'walk'; a.pose = 'idle'; a.to ??= 'm4'; a.from ??= 'm3'; if (!a.gx) this.civGoal(a); } return; }
    if (a.st === 'stand') { this.steer(a, 0, 0, dt); return; }
    if (a.gx == null) { a.to ??= 'm4'; a.from ??= 'm3'; this.civGoal(a); }
    if (this.moveTo(a, a.gx, a.gz, a.pace || 1.4, dt, 1.2)) { if (this.R.chance(.12)) { a.st = 'pause'; a.standT = this.R.range(2, 7); return; } const o = ADJ[a.to].filter(e => e.to !== a.from), c = o.length ? o : ADJ[a.to]; let k, i = 0; do k = this.R.pick(c); while (this.R() > k.e.crowd + .1 && ++i < 6); a.from = a.to; a.to = k.to; this.civGoal(a); }
  }
  clearAt() { return this.obsNeed() * 3; }
  obsNeed() { return (.62 - this.skills.sense * .1) * (this.plan.recon?.kamera ? .75 : 1); }
  cueCount(a) { return Math.min(a.cues.length, Math.floor(a.obs / this.obsNeed())); }

  // ---------- Gegner ----------
  foeStep(a, dt) {
    const v = this.vip, p = this.player; if (a.pose === 'ko') { a.vx = a.vz = 0; return; }
    if (a.fleeing) { a.pose = 'idle'; a.fearG ??= this.spawnPoint(45, 90, true) || { x: -95, z: -54 }; if (this.moveTo(a, a.fearG.x, a.fearG.z, 4.8, dt, 2) || dist(a, p) > 60) a.gone = true; return; }
    if (a.talkT > 0 && !a.commit) { a.talkT -= dt; this.steer(a, 0, 0, dt); this.face(a, p.x, p.z, dt); return; }
    if (a.stag > 0) { a.wind = 0; a.pose = a.zap ? 'zap' : 'stagger'; this.steer(a, 0, 0, dt); if (a.held) { a.held.taken = null; a.held = null; } return; } a.blind = 0; a.zap = 0;
    if (v.mode === 'gone') { a.fleeing = 1; return; }
    const dv = dist(a, v), dp = dist(a, p);
    if (!a.commit) return this.stalk(a, dt, dv, dp);
    if (a.kind === 'gun') return this.gunman(a, dt, dv);
    if (a.kind === 'kidnap') return this.kidnapper(a, dt, dv, dp);
    if (a.hp < 18 && !a.brave && this.R.chance(dt * .6)) { a.fleeing = 1; a.out = true; return; }
    // Nahkampf: zur Zielperson, außer der Spieler steht im Weg
    const blocked = dp < 1.6 && (dv > dp - .3), toP = a.tgt === 'player' && dp < 5 && this.R.chance(.995) || blocked; if (a.tgt === 'player' && dp > 6) a.tgt = null; const T = toP ? p : v, d = toP ? dp : dv;
    if (a.wind > 0) { a.wind -= dt; this.steer(a, 0, 0, dt); this.face(a, T.x, T.z, dt, 12); a.pose = 'wind'; if (a.wind <= 0) { a.pose = 'punch'; a.poseT = 0; a.rest = .75 + this.R() * .5; const W = { fist: 11, knife: 24, pipe: 19 }[a.w]; this.ev('swing', { x: a.x, z: a.z }); if (dist(a, T) < 1.95) { if (T === p) this.damagePlayer(W, a); else if (this.covering && Math.abs(angDiff(yawTo(a.x - v.x, a.z - v.z), yawTo(p.x - v.x, p.z - v.z))) < 1.1) this.damagePlayer(W, a); else this.damageVip(W, a); } } return; }
    if (a.rest > 0) { a.rest -= dt; if (a.poseT > .35) a.pose = 'guard'; this.face(a, T.x, T.z, dt); const k = a.rest > .4 ? -1 : .4, dd = d || 1; this.steer(a, (T.x - a.x) / dd * k, (T.z - a.z) / dd * k, dt); a.lockYaw = true; return; } a.lockYaw = false;
    a.pose = 'charge'; if (d < 1.45) { a.wind = this.realism ? .42 : .58; a.poseT = 0; this.ev('wind', { x: a.x, z: a.z }); } else this.moveTo(a, T.x, T.z, a.kind === 'stalker' || a.kind === 'knife' ? 4.3 : 3.9, dt, 1.2);
  }
  stalk(a, dt, dv, dp) {
    const v = this.vip; a.life = (a.life || 0) + dt; const see = this.nav.sight(a.x, a.z, v.x, v.z);
    if (this.alarm && a.kind !== 'stalker' && dv < 26) this.commit(a);
    if (a.kind === 'stalker' && !a.attack) { a.pose = a.look.hood ? 'hand' : 'idle'; if (a.life > 24 || dv > 38 || (dv < 8 && a.life > 6)) { a.leaving = 1; } if (a.leaving) { a.g ??= this.spawnPoint(38, 80, true) || { x: a.x, z: a.z }; if (this.moveTo(a, a.g.x, a.g.z, 2.1, dt, 1.5) || (dp > 45) || a.life > 50) { a.gone = true; } } else { if (dv > 17 || !see) this.moveTo(a, v.x, v.z, 2.2, dt, 14); else this.steer(a, 0, 0, dt); this.face(a, v.x, v.z, dt); } return; }
    if (a.kind === 'gun') { a.pose = 'hand'; if (dv > 17 || !see) this.moveTo(a, v.x, v.z, 2.6, dt, 3); else { a.aimT = (a.aimT || 0) + dt; this.steer(a, 0, 0, dt); this.face(a, v.x, v.z, dt); if (a.aimT > (this.realism ? 1.6 : 2.8)) this.commit(a); } return; }
    a.pose = a.w === 'fist' ? 'idle' : 'hand'; const jog = dv > 22 ? 3.2 : 2.35; this.moveTo(a, v.x, v.z, jog, dt, 1);
    if (dv < 5.5 && see && a.life > 2.2) this.commit(a); if (a.life > 45) this.commit(a);
  }
  gunman(a, dt, dv) {
    const v = this.vip, p = this.player, see = !this.nav.shotBlocked(a.x, a.z, v.x, v.z, v.crouch); a.prop = 'gun'; a.ammo ??= 9;
    if (a.ammo <= 0) { a.fleeing = 1; a.out = true; a.prop = null; return; }
    if (!see || dv > 26) { a.pose = 'charge'; a.aim = 0; this.moveTo(a, v.x, v.z, 3.6, dt, 4); return; }
    this.steer(a, 0, 0, dt); a.lockYaw = true; this.face(a, v.x, v.z, dt, 9); a.pose = 'aim'; a.aim = (a.aim || 0) + dt; if (a.aim < (a.first ? .85 : 1.35)) { return; } a.first = 1; a.aim = 0; a.ammo--; a.poseT = 0;
    const spread = (.016 + dv * .0011) * (v.crouch ? 1.5 : 1) * (v.spd > 3 ? 1.6 : 1), an = yawTo(v.x - a.x, v.z - a.z) + (this.R() + this.R() - 1) * spread * 2.2, dx = -Math.sin(an), dz = -Math.cos(an); let hitA = null, hd = 60;
    for (const b of this.agents) { if (b === a || b.pose === 'ko' || b.gone || b.foe) continue; const rx = b.x - a.x, rz = b.z - a.z, t = rx * dx + rz * dz; if (t < .4 || t > hd) continue; const o = Math.abs(rx * dz - rz * dx), r = b === p ? (this.covering ? .62 : .36) : b === v ? .3 : .16; if (o < r) { hitA = b; hd = t; } }
    this.ev('shot', { x: a.x, z: a.z, to: { x: a.x + dx * Math.min(hd, dv + 5), z: a.z + dz * Math.min(hd, dv + 5) } }); this.scare(a.x, a.z, 32);
    if (hitA === p) this.damagePlayer(27, a, true); else if (hitA === v) this.damageVip(26, a); else if (hitA === this.partner) { hitA.stag = 2; } else if (hitA) { this.ko(hitA); }
  }
  kidnapper(a, dt, dv, dp) {
    const v = this.vip, V = this.van; if (!V) { a.fleeing = 1; a.out = true; return; }
    if (a.held) { a.pose = 'carry'; if (this.moveTo(a, V.x + V.dx, V.z + V.dz, 1.75, dt, 1.1)) this.end(false, 'Die Schutzperson wurde entführt.'); return; }
    if (v.taken) { a.tgt = 'player'; if (dp < 1.5) { a.kidF = (a.kidF || 0) - dt; if (a.kidF <= 0) { a.kidF = 1.5; a.pose = 'punch'; a.poseT = 0; this.damagePlayer(10, a); } this.face(a, this.player.x, this.player.z, dt); this.steer(a, 0, 0, dt); } else { a.pose = 'charge'; this.moveTo(a, this.player.x, this.player.z, 4, dt, 1.2); } return; }
    a.pose = 'charge'; if (dv < 1.05 && !this.covering) { a.graspT = (a.graspT || 0) + dt; if (a.graspT > .45) { v.taken = a; a.held = v; a.graspT = 0; this.player.held = null; this.ev('taken'); this.say(v, 'panic'); } } else { a.graspT = 0; if (dp < 1.5 && (this.covering || dp < dv)) { a.kidF = (a.kidF ?? .5) - dt; if (a.kidF <= 0) { a.kidF = 1.25; a.pose = 'punch'; a.poseT = 0; this.damagePlayer(11, a); } } this.moveTo(a, v.x, v.z, 4.2, dt, .9); }
  }
  vanStep(dt) {
    const V = this.van; if (V.st === 'in') { const d = Math.hypot(V.tx - V.x, V.tz - V.z), s = Math.min(13, Math.max(1.2, d * 1.4)); if (d < .3) { V.st = 'stop'; this.ev('van'); for (let i = 0; i < V.n; i++) { const a = this.foe('kidnap', { x: V.x + V.dx * 1.0 + (V.ax ? i * 1.2 : 0), z: V.z + V.dz * 1.0 + (V.ax ? 0 : i * 1.2) }, { hood: 1, w: 'fist', hp: 62, gang: 'van' }); a.look = { ...a.look, top: 'jacket', tc: 0x1b1c1f, legs: 0x1b1c1f, hs: 'mask', gloves: 1, f: 0, h: 1.03, b: 1.1 }; this.commit(a); } } else { V.x += (V.tx - V.x) / d * s * dt; V.z += (V.tz - V.z) / d * s * dt; } V.spd = s; }
    else if (!this.agents.some(a => a.kind === 'kidnap' && !a.out)) { V.leave = (V.leave || 0) + dt; if (V.leave > 2) { V.spd = 12; V.x += V.fx * 12 * dt; V.z += V.fz * 12 * dt; if (Math.abs(V.x) > 150 || Math.abs(V.z) > 120) this.van = null; } }
  }
  foe(kind, q, o = {}) {
    const R = this.R, w = o.w || 'fist', look = o.look || { ...randomLook(R), f: 0, top: o.hood ? 'hoodie' : 'jacket', hood: o.hood ? 1 : 0, h: R.range(.99, 1.07), b: R.range(1, 1.16), tc: R.pick([0x26282d, 0x33353b, 0x2c3540, 0x4a3b36]), bag: 0, gloves: o.gloves ? 1 : 0 };
    const cues = o.cues || []; return this.agent('foe', q.x, q.z, { foe: 1, kind, w, hp: o.hp || 60, maxHp: 60, look, cues, prop: w === 'pipe' ? 'pipe' : w === 'knife' ? null : null, gang: o.gang, attack: o.attack });
  }
  spawnPoint(dmin, dmax, hidden, ahead) {
    const v = this.vip, p = this.player, R = this.R; let best = null, bs = -1e9;
    for (let i = 0; i < 70; i++) { const an = R() * 6.283, d = R.range(dmin, dmax), x = v.x + Math.sin(an) * d, z = v.z + Math.cos(an) * d; if (x < -97 || x > 97 || z < -55.5 || z > 47.4 || !this.nav.free(x, z)) continue; const vis = this.nav.sight(p.x, p.z, x, z), inView = Math.abs(angDiff(yawTo(x - p.x, z - p.z), p.yaw)) < .8; let s = R() * 2; if (vis) s -= inView ? 7 : 2.5; if (ahead) { const q = this.at(this.legs[this.leg], this.prog + 25); s -= Math.hypot(q.x - x, q.z - z) * .09; } if (i < 40 && s > bs - 1) { const pa = this.nav.path(x, z, v.x, v.z); if (!pa) continue; let L = 0, l = { x, z }; for (const o of pa) { L += dist(l, o); l = o; } if (L > dmax * 1.9) s -= 6; } if (s > bs) { bs = s; best = { x, z }; } } return best;
  }

  directorStep(dt) {
    this.gap -= dt; if (this.alarm || this.gap > 0) return; const quiet = !this.hostiles.length;
    for (const b of this.beats) {
      if (b.done) continue; if (b.leg === 'stop') { if (this.leg > 0) { b.done = true; continue; } if (!this.atStop || 1 - this.stopTimer / this.stopTotal < b.f) continue; } else { if (b.leg > this.leg) break; if (b.leg === this.leg && this.prog < b.s) break; if (b.leg < this.leg) { b.done = true; continue; } }
      if (!quiet && !['fan', 'decoy'].includes(b.t)) return; if (['fan', 'decoy'].includes(b.t) && this.atStop) continue;
      b.done = true; this.spawnBeat(b); this.gap = ['fan', 'decoy'].includes(b.t) ? 5 : 9; return;
    }
    if (this.agents.length < 60 && this.mission.time !== 'night' && this.R.chance(dt * .5)) this.addCiv(true);
  }
  spawnBeat(b) {
    const R = this.R, M = this.mission; this.lastBeat = b.t;
    if (b.t === 'fan') { const q = this.spawnPoint(13, 24, false, true); if (!q) return; this.agent('civ', q.x, q.z, { fan: 1, st: 'walk', from: 'm3', to: 'm4', cues: [CUE.direct, CUE.fan], prop: 'phone', pace: 1.4 }); if (M.tutorial) this.ev('hint', { id: 'fan' }); }
    else if (b.t === 'decoy') { const q = this.spawnPoint(16, 26, false, true); if (!q) return; const dk = R.pick(['flowers', 'card', 'watch']), a = this.agent('civ', q.x, q.z, { decoy: 1, dk, st: 'walk', from: 'm3', to: 'm4', pace: 1.4, cues: [CUE.direct, CUE.hand, CUE[dk]] }); a.look.top = 'hoodie'; a.look.hood = 1; a.look.tc = R.pick([0x26282d, 0x4a5a4a, 0x5b3a3a]); a.look.f = 0; if (M.tutorial) this.ev('hint', { id: 'decoy' }); }
    else if (b.t === 'thugs') { const n = b.n || 1, q = this.spawnPoint(20, 32, true, true); if (!q) return; const g = 'g' + this.nextId, w = b.w || (M.tier > 1 && R.chance(.5) ? 'pipe' : 'fist'); for (let i = 0; i < n; i++) this.foe('thug', { x: q.x + i * .7, z: q.z + i * .4 }, { hood: 1, w: i ? 'fist' : w, gang: g, hp: M.tier > 1 ? 62 : 50, cues: [CUE.hood, CUE.stare, i ? CUE.pair : w === 'pipe' ? CUE.pipe : CUE.direct] }); if (M.tutorial) this.ev('hint', { id: 'thugs' }); }
    else if (b.t === 'knife') { const q = this.spawnPoint(18, 30, true, true); if (!q) return; const a = this.foe('knife', q, { w: 'knife', hp: 50, gloves: 1, cues: [CUE.gloves, CUE.hand, CUE.stare] }); a.prop = null; }
    else if (b.t === 'gun') { for (let i = 0; i < (b.n || 1); i++) { const q = this.spawnPoint(18, 32, true, i === 0); if (!q) continue; const a = this.foe('gun', q, { w: 'gun', hp: 55, gloves: 1, cues: [CUE.gloves, CUE.coat, CUE.stare] }); a.look.top = 'coat'; a.look.tc = 0x5a4a38; if (i) a.life = -4; } }
    else if (b.t === 'stalker') { this.stalks++; const q = this.spawnPoint(b.attack ? 16 : 15, b.attack ? 26 : 22, false, true); if (!q) return; const c = this.stalks > 1 ? [CUE.again, CUE.stare, CUE.hand] : [CUE.stare, CUE.gloves]; const a = this.foe('stalker', q, { w: 'knife', hp: 52, look: this.stalkerLook, attack: b.attack, cues: c }); a.look = { ...this.stalkerLook, gloves: 1 }; }
    else if (b.t === 'kidnap') {
      const v = this.vip; let V; const spots = [{ x: clamp(v.x, -88, 86), z: 51.2, ax: 1 }, { x: 96.4, z: clamp(v.z, -40, 40), ax: 0 }, { x: -96.4, z: clamp(v.z, -40, 40), ax: 0 }].sort((a, c) => dist(a, v) - dist(c, v))[0];
      if (dist(spots, v) > 34) { b.done = false; b.s += 5; if (b.s > this.legs[1].len - 3) { b.t = 'thugs'; b.n = 2; b.s = this.prog; } return; }
      if (spots.ax) V = { x: spots.x + 60, z: 51.2, tx: spots.x + 3, tz: 51.2, dx: 0, dz: -1.7, fx: -1, fz: 0, ax: 1, yaw: Math.PI / 2 }; else { const s = spots.x > 0 ? 1 : -1; V = { x: spots.x, z: spots.z > 0 ? 95 : 95, tx: spots.x, tz: spots.z + 2, dx: -s * 1.7, dz: 0, fx: 0, fz: -1, ax: 0, yaw: 0 }; }
      this.van = { ...V, n: 2, st: 'in', spd: 13 }; this.ev('vanin'); if (this.plan.recon?.frage) this.radio('Weißer Transporter nähert sich. Vorsicht!');
    }
  }

  // ---------- Wahrnehmung und Kontext ----------
  perceive(dt, inp) {
    const p = this.player, r = 34 + this.skills.sense * 5; let best = null, bs = .085;
    for (const a of this.agents) { if (a === p || a.gone || a.pose === 'ko') continue; const d = dist(a, p); if (d > r) continue; const s = Math.abs(angDiff(yawTo(a.x - p.x, a.z - p.z), p.yaw)) - Math.min(.32, .45 / d) + (a === this.vip || a === this.partner ? .05 : 0) + (a.foe || a.decoy || a.fan ? -.015 : 0); if (s < bs && this.nav.sight(p.x, p.z, a.x, a.z)) { bs = s; best = a; } }
    this.focus = best; if (best && best !== this.vip && best !== this.partner) best.obs += dt * (best.mark ? 1.35 : 1);
    for (const a of this.agents) if (a.mark && a !== best && this.nav.sight(p.x, p.z, a.x, a.z) && dist(a, p) < r) a.obs += dt * .25;
  }
  context() {
    const p = this.player, v = this.vip; let c = null; const fall = this.agents.filter(a => a.foe && !a.out && a.stag > 0 && dist(a, p) < 2.1).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (fall) c = { k: 'cuff', a: fall, text: 'Festsetzen' };
    if (!c && v.mode !== 'gone' && !v.taken) {
      const dc = Math.hypot(v.x - this.car.ex, v.z - this.car.ez); if (dc < 3.6 && dist(p, v) < 5 && (this.leg === 1 || this.alarm || this.t > 40)) c = { k: 'car', early: this.leg === 0, text: this.leg === 0 ? 'Einsteigen und Einsatz abbrechen' : 'Einsteigen und abfahren' };
      if (!c) for (const id of this.plan.safes) { const s = SAFES[id]; if ((this.usedSafes ??= {})[id]) continue; if (Math.hypot(v.x - s.x, v.z - s.z) < 4.5 && dist(p, v) < 5 && (this.alarm || v.hp < 70 || p.hp < p.maxHp * .6)) { c = { k: 'safe', id, s: {}, name: s.name, text: 'In Sicherheit bringen: ' + s.name }; c.s = { set used(_) { } }; break; } }
    }
    if (!c) { const f = this.focus; if (f && f !== v && f !== this.partner && dist(f, p) < 3.4 && !f.commit && !f.out && f.pose !== 'ko' && !(f.fearT > 0)) c = { k: 'talk', a: f, text: f.fan ? 'Abweisen' : f.foe || f.decoy || this.cueCount(f) > 1 ? 'Stellen' : 'Ansprechen' }; }
    if (!c && v.busy > 0 && dist(p, v) < 3) c = { k: 'nudge', text: 'Zum Weitergehen drängen' };
    this.ctx = c; if (c?.k === 'safe') { const id = c.id, self = this; c.s = { set used(_) { self.usedSafes[id] = 1; } }; }
  }
  // Schutzkegel: acht Sektoren um die VIP
  cover() {
    if ((this.covT = (this.covT ?? 0) - 1) > 0) return; this.covT = 5; const v = this.vip, S = []; const guards = [this.player, this.partner].filter(Boolean);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = Math.sin(a), z = Math.cos(a); let c = !this.nav.sight(v.x, v.z, v.x + x * 5.5, v.z + z * 5.5) ? 1 : 0; for (const g of guards) if (dist(g, v) < 3.6 && Math.abs(angDiff(Math.atan2(g.x - v.x, g.z - v.z), a)) < .8) c = 2; S.push(c); }
    this.sectors = S;
  }

  finish(early) { this.vip.mode = 'gone'; this.early = early; this.ev('car'); this.end(true, early ? 'Abbruch. Die Schutzperson ist sicher, der Termin geplatzt.' : 'Schutzperson sicher im Wagen.'); }
  end(win, reason) {
    if (this.over) return; const c = v => Math.round(clamp(v, 0, 100)), hp = this.vip.hp;
    const s = {
      vip: win ? c(hp >= 100 ? 100 : 40 + hp * .5) : 0, disk: c(100 - this.shots * 6 - Math.min(40, this.crowdPanic * 1.5) - this.engaged * 11 - (this.pushes || 0) * 5), prof: c(100 - this.falseAlarms * 34 - this.harmed * 60 - (this.pushes || 0) * 5),
      plan: c(100 * this.onRoute / (this.onRoute + this.offRoute + .01) - (this.early ? 50 : 0) + this.safeUsed * 10), trust: c(20 + this.trust * 1.2),
    };
    const ghost = win && !this.early && this.engaged === 0 && !this.falseAlarms && hp >= 100;
    this.over = { win, reason, s, ghost, early: this.early, harmed: this.harmed, stats: { time: this.t, engaged: this.engaged, prevented: this.prevented, falseAlarms: this.falseAlarms, shots: this.shots, hp: Math.max(0, Math.round(hp)) }, weak: this.hot };
    rate(this.over, this.mission);
    this.ev('over', { win });
  }
}
// Gesamtnote, Honorar und Ruf. Gilt für Fuß- und Fahrphase.
export function rate(o, M) {
  const s = o.s; let total = Math.round(s.vip * .4 + s.disk * .2 + s.prof * .15 + s.plan * .1 + s.trust * .15); if (o.early) total = Math.min(total, 58); if (o.ghost) total = Math.max(total, 95);
  const rank = !o.win ? '–' : total >= 95 && o.stats.engaged < 2 ? 'S' : total >= 80 ? 'A' : total >= 66 ? 'B' : total >= 50 ? 'C' : 'D', mult = { S: 2, A: 1.4, B: 1.1, C: 1, D: .5 }[rank] || 0;
  return Object.assign(o, { total, rank, money: Math.round((o.win ? M.pay * mult * (o.early ? .4 : 1) : 0) - (o.harmed || 0) * 200), rep: o.win ? Math.round(M.rep * (o.early ? .3 : mult * .75 + .25)) : -Math.round(M.rep * .2) });
}
export { CUE };
