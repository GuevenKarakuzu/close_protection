// Auftrag „Zeugin“: Der weiße Transporter dreht seine Runden, hält neben ihr, zwei Männer springen heraus und ziehen sie zur Schiebetür. Wird in Walk eingemischt, ohne Rendering.
import { clamp, dist, yawTo } from './world.js'; import { along } from './plan.js';
import { SPUR, FRIST, nearest, parts, valid } from './witplan.js';
const HL = 2.75, HW = 1, DOOR = -.45; // halbe Länge, halbe Breite, Schiebetür etwas hinter der Mitte
const S = {
  setupWit(plan) {
    plan = valid(plan); this.frist = FRIST; this.truck = null; this.plan = plan; this.eye = plan.prep === 'posten'; this.held = null; this.nav.wipe(); this.stats.wit = 1; this.stats.folk = 62; this.nerv = 24;
    const p = plan, C = [], G = parts(p); Object.assign(this.vip, { x: -86.4, z: -53.3, yaw: 1.2 }); Object.assign(this.player, { x: -85.2, z: -55, yaw: this.m.yaw });  let acc = 0; for (const g of G) { g.s0 = acc; acc += g.len; }
    // Wo könnte er halten? Bevorzugt dort, wo wenig Leute und wenig Auswege sind
    for (let s = this.len * .36; s < this.len * .92; s += 1.5) { const q = this.at(s), g = G.findLast(g => g.s0 <= s) || G[0]; for (const [k, L] of Object.entries(SPUR)) { if (!L.ok || L.shut && p.prep === 'poller') continue; const n = nearest(L.p, q); if (n.d < 6.5 && L.ok(n, p.prep === 'poller')) C.push({ s, k, at: n.s, w: this.R() * .7 + g.r.zeugen * .3 + g.r.flucht * .15 - n.s * .0012 }); } }
    C.sort((a, b) => b.w - a.w); this.hit = C[0] || { s: this.len * .6, k: 'osten', at: 190 }; this.hit.go = Math.max(this.len * .2, this.hit.s - (this.hit.at / 9.5 + 3) * 1.3);
    // Vor der Haustür: Er steht schon da und fährt los, sobald ihr herauskommt
    this.truck = this.drive('wohnung', 0); Object.assign(this.truck, { st: 'steht', wait: 4.5, top: 4.6 });
    if (p.tor === 'haupt') this.lenz = this.ent('civ', 60.6, -31.4, { state: 'walk', pace: 1.2, model: 'Business_Male_05', stand: { x: 60.6, z: -31.4, yaw: 2.6 }, job: '_idle_neutral_01', yaw: 2.6, cue: ['Wartet neben der Gerichtstür', 'Teurer Anzug, dicke Aktentasche', 'Anwalt des Konzerns'] });
    if (p.tor === 'haupt') this.pack = [[52.2, -28.4, 'Female_Adult_09'], [59.4, -27.6, 'Male_Adult_16'], [51, -30.2, 'Male_Adult_13']].map(([x, z, model], i) => this.ent('civ', x, z, { state: 'walk', pace: 1.15, model, lead: !i, stand: { x, z, yaw: yawTo(56 - x, -16 - z) }, job: i ? '_take_picture' : 'm_cell_phone_textmessage', yaw: yawTo(56 - x, -16 - z), cue: ['Presseausweis um den Hals', 'Will das Bild des Tages', 'Lästig, aber harmlos'] }));
  },
  // Fotografen an der Gerichtstreppe: einer kommt näher, die anderen halten drauf
  press(dt) { const v = this.vip; for (const e of this.pack || []) { if (!e.stand || e.fan || this.alarm) continue; const d = dist(e, v); e.look = d < 22 ? v : null; if (d < 13 && e.lead && !this.meet && !(this.truck?.on && this.coming2)) { Object.assign(e, { stand: null, job: null, gest: null, cue: null, obs: 0, fan: { kind: 'photo', st: 'come', t: 0, wait: 0 } }); } else if (d < 14 && (e.snap = (e.snap ?? 1 + this.R()) - dt) < 0) { e.snap = 1.6 + this.R() * 2; this.ev('snap', { x: e.x, z: e.z }); if (!e.lead) this.liked(-.8); } } },
  drive(k, s) { const T = { id: 'truck', role: 'van', k, p: SPUR[k].p, s, v: 0, top: 9.5, st: 'fährt', door: 0, side: 1, obs: 0, big: 1, cue: ['Weißer Transporter ohne Beschriftung', 'Zwei Männer vorn, keiner steigt aus', 'Kennzeichen gemerkt'], x: 0, z: 0, yaw: 0, on: 1 }; this.pose(T); return T; },
  // Lage aus der Spur, Ecken abgerundet
  pose(T) { const a = along(T.p, Math.max(0, T.s - 2)), b = along(T.p, Math.min(T.p.at(-1).s, T.s + 2)), c = along(T.p, T.s); T.x = (a.x + b.x + c.x * 2) / 4; T.z = (a.z + b.z + c.z * 2) / 4; if (Math.hypot(b.x - a.x, b.z - a.z) > .5) T.yaw = yawTo(b.x - a.x, b.z - a.z); },
  // Punkt im Maß des Wagens: f nach vorn, r nach rechts
  tp(T, f, r) { const fx = -Math.sin(T.yaw), fz = -Math.cos(T.yaw); return { x: T.x + fx * f - fz * r, z: T.z + fz * f + fx * r }; },
  local(T, e) { const x = e.x - T.x, z = e.z - T.z, fx = -Math.sin(T.yaw), fz = -Math.cos(T.yaw); return { f: x * fx + z * fz, r: -x * fz + z * fx }; },
  get doorAt() { const T = this.truck; return this.tp(T, DOOR, T.side * (HW + .75)); },
  // Kennzeichen gelesen
  plate() { const T = this.truck; if (!T?.on || T.known) return; T.known = this.known = 1; this.liked(4); if (!this.coming2) this.stats.spotted++; this.ev('plate', { late: !!this.coming2 }); },
  witStep(dt) {
    const v = this.vip, p = this.player, T = this.truck; if (this.over) return; this.held = null; this.witNerv(dt); this.press(dt); if (T?.on && T.obs >= 2.4) this.plate();
    if (this.lenz && !this.lenz.gone && this.lenz.stand && !this.alarm && this.struck && dist(this.lenz, v) < 13) { const e = this.lenz; Object.assign(e, { stand: null, job: null, gest: null, cue: null, obs: 0, fan: { kind: 'pushy', st: 'come', t: 0, wait: 0 } }); }
    if (!T?.on) { if (!this.coming2 && this.prog >= this.hit.go) this.launch(); return; } this[{ steht: 'tWait', fährt: 'tDrive', hält: 'tStop', weg: 'tLeave' }[T.st]](T, dt); if (T.on) this.shoveAside(T);
  },
  // Dünne Nerven: Sie bleibt stehen, bis du sie mitnimmst
  witNerv(dt) { this.nerv -= dt; if (this.pause > 0) { this.pause -= dt; if (this.cmd === 'follow' || this.alarm) this.pause = 0; } else if (this.nerv <= 0 && this.stats.folk < 38 && this.cmd === 'free' && !this.alarm && !this.meet && !this.lage) { this.nerv = 26; this.pause = 5; this.ev('nerv'); } if (this.alarm && this.near()) this.stats.folk = clamp(this.stats.folk - dt * 1.2, 0, 100); if (!this.warn1 && this.t > this.frist - 60) { this.warn1 = 1; this.ev('clock'); } if (this.t > this.frist) this.stats.late = 1; },
  tWait(T, dt) { T.wait -= dt; if (T.wait <= 0) { T.st = 'fährt'; this.ev('engine', { x: T.x, z: T.z }); } },
  launch() { this.coming2 = 1; const k = this.known, T = this.truck = this.drive(this.hit.k, 0); T.stop = 1; T.end = this.hit.at; if (k) T.obs = 9; T.known = k || (this.eye ? 1 : 0); this.ev('truck', { known: k, eye: this.eye }); },
  tDrive(T, dt) {
    const v = this.vip, L = T.p.at(-1).s; let top = T.top;
    if (T.stop) { // Haltepunkt läuft mit ihr mit, solange sie an der Spur bleibt
      const n = nearest(T.p, v, T.s), ok = SPUR[T.k].ok(n, this.plan.prep === 'poller'); if (ok && n.d < 8) T.end = n.s; T.end = Math.min(L - .4, Math.max(T.end, T.s + T.v * T.v / 22)); const rest = T.end - T.s; top = Math.min(T.top, Math.sqrt(Math.max(0, 2 * 6.5 * rest))); if (rest < .4 && T.v < 1.6) { T.v = 0; return this.pull2(T); }
    }
    // Steht jemand im Weg, bremst er. Passanten springen zur Seite
    for (const e of [v, this.player]) { const q = this.local(T, e); if (q.f > 0 && q.f < 9 && Math.abs(q.r) < 1.7) top = Math.min(top, Math.max(0, (q.f - HL - 1.2) * 1.4)); } if (top < .15 && T.stop && T.v < .3 && (T.jam = (T.jam || 0) + dt) > .8) return this.pull2(T);
    for (const e of this.ents) if (e.role === 'civ' && !e.fixed) { const q = this.local(T, e); if (q.f > 1 && q.f < 12 && Math.abs(q.r) < 1.8) { const s = Math.sign(q.r) || 1, a = this.tp(T, q.f, q.r + s); e.kx += (a.x - e.x) * dt * 14; e.kz += (a.z - e.z) * dt * 14; } }
    const was = T.v; T.v += clamp(top - T.v, -9 * dt, 3.6 * dt); if (T.stop && !T.skid && was > 4 && T.v < was - 4 * dt) { T.skid = 1; this.ev('skid', { x: T.x, z: T.z }); } T.s += T.v * dt; this.pose(T); if (T.s >= L - .1) { T.on = 0; }
  },
  // Er steht. Tür auf, sobald sie nah genug ist oder die Geduld endet
  pull2(T) { T.st = 'hält'; T.t = 0; T.v = 0; const q = this.local(T, this.vip); T.side = q.r >= 0 ? 1 : -1; const c = Math.abs(Math.sin(T.yaw)), hx = c * HL + (1 - c) * HW, hz = (1 - c) * HL + c * HW; this.nav.put({ x0: T.x - hx, x1: T.x + hx, z0: T.z - hz, z1: T.z + hz, h: 2.2, tall: true }); this.ev('halt', { x: T.x, z: T.z }); },
  tStop(T, dt) {
    T.t += dt; const v = this.vip, d = dist(this.doorAt, v); if (!T.men) { if (d > 9 && T.t < 11) { if (!T.lurk && T.t > 1.5) { T.lurk = 1; this.ev('lauert'); } T.side = this.local(T, v).r >= 0 ? 1 : -1; return; } T.men = []; T.door = .01; this.ev('door', { x: T.x, z: T.z }); return; }
    T.door = Math.min(1, T.door + dt * 2.6); if (!T.men.length && T.door >= 1) { const n = this.plan.prep === 'mantel' ? 1 : 2; for (let i = 0; i < n; i++) { const q = this.tp(T, DOOR + (i ? -.7 : .35), T.side * (HW + .5)), e = this.ent('foe', q.x, q.z, { n: ++this.nfoe, state: 'stalk', known: T.known, trig: 0, yaw: yawTo(v.x - q.x, v.z - q.z) }); T.men.push(e); this.rush(e); if (i) { e.wache = 1; e.duel = 9; } else e.kid = 1; } this.ev('snatch', { n }); return; }
    // Wer allein übrig ist und nicht mehr kämpft, überlässt dem anderen das Zugreifen
    const on = T.men.filter(e => !e.gone && e.state === 'rush'); if (T.men.length && !on.length) { T.st = 'weg'; T.t = 0; this.nav.wipe(); return this.ev('truckoff', { x: T.x, z: T.z }); } if (on.length === 1 && on[0].wache) { on[0].wache = 0; on[0].kid = 1; on[0].duel = Math.min(on[0].duel, 2.5); }
    for (const e of on) if (e.kid && !e.stag && !(e.duel > 0) && !e.mv && dist(e, v) < 1.3 && !this.shield) this.held = e;
    if (this.held) { if (!T.took) { T.took = 1; this.ev('taken'); } T.load = d < .95 ? (T.load || 0) + dt : 0; if (T.load > 1.1) { v.inside = 1; this.held.gone = 1; T.st = 'weg'; T.t = 0; T.got = 1; this.end(false, 'van'); } }
  },
  tLeave(T, dt) {
    T.t += dt; T.door = Math.max(0, T.door - dt * 2); if (T.t < .5) return; const f = SPUR[T.k].durch ? 1 : -1; let top = 12; for (const e of [this.vip, this.player]) { const q = this.local(T, e); if (q.f * f > 0 && Math.abs(q.f) < 9 && Math.abs(q.r) < 1.6) { top = Math.min(top, Math.max(0, (Math.abs(q.f) - HL - .8) * 1.6)); if (e === this.vip || T.t > 4) { const s = Math.sign(q.r) || 1, a = this.tp(T, q.f, q.r + s); e.kx += (a.x - e.x) * dt * 12; e.kz += (a.z - e.z) * dt * 12; } } }
    T.v += clamp(top - T.v, -14 * dt, 5.5 * dt); T.s += T.v * dt * f; T.rev = f < 0; this.pose(T); if (T.s <= .2 || T.s >= T.p.at(-1).s - .2) T.on = 0;
  },
  // Niemand steckt im Blech
  shoveAside(T) { for (const e of this.ents) { if (e.fixed || e.gone || e.wait) continue; const q = this.local(T, e); if (Math.abs(q.f) > HL + .3 || Math.abs(q.r) > HW + .3) continue; const s = Math.sign(q.r) || 1, a = this.tp(T, q.f, s * (HW + .32)); e.x = a.x; e.z = a.z; } },
  // Der Greifer: hin, zupacken, rückwärts zur Tür
  kidStep(e, dt) {
    const v = this.vip, D = this.doorAt; if (this.held !== e) { e.back = 0; e.grab = dist(e, v) < 1.8; if (dist(e, v) > .9) this.go(e, v.x, v.z, 3.9, dt, .8, 7); else { this.steer(e, v.vx, v.vz, dt, 10); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 14, dt); } return; }
    // Steht der Wagen dazwischen, geht es außen herum
    e.grab = true; e.back = 1; if ((e.look2 = (e.look2 || 0) - dt) <= 0) { e.look2 = .3; e.via = this.nav.walkLine(v.x, v.z, D.x, D.z) ? null : this.nav.path(v.x, v.z, D.x, D.z)?.find(o => Math.hypot(o.x - v.x, o.z - v.z) > .8); if (e.via && e.via.x === D.x && e.via.z === D.z || Math.hypot(v.x - (e.px ?? 1e3), v.z - (e.pz ?? 0)) < .08) e.via = this.round(v, D) || e.via; e.px = v.x; e.pz = v.z; } const G = e.via || D, q = Math.hypot(G.x - v.x, G.z - v.z) || 1, nx = (G.x - v.x) / q, nz = (G.z - v.z) / q, k = this.cmd === 'down' ? .42 : .8, tx = v.x + nx * .72, tz = v.z + nz * .72; e.vx += ((tx - e.x) * 5 + nx * k - e.vx) * (1 - Math.exp(-12 * dt)); e.vz += ((tz - e.z) * 5 + nz * k - e.vz) * (1 - Math.exp(-12 * dt)); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 12, dt); this.pullV = [nx * k, nz * k];
  },
  // Klemmt es an einer Hausecke: nächster freier Punkt mit klarer Linie zur Tür
  round(v, D) { let b = null, bd = 1e9; for (let r = .7; r < 2.6; r += .6) for (let k = 0; k < 12; k++) { const x = v.x + Math.cos(k * .5236) * r, z = v.z + Math.sin(k * .5236) * r; if (!this.nav.free(x, z)) continue; const d = r + Math.hypot(D.x - x, D.z - z) + (this.nav.walkLine(x, z, D.x, D.z) ? 0 : 20); if (d < bd) { bd = d; b = { x, z }; } } return b; },
  dragged(dt) { const v = this.vip, e = this.held, [x, z] = this.pullV || [0, 0]; v.gest = null; v.back = 0; v.look = this.player; this.steer(v, x, z, dt, 9); this.turn(v, yawTo(e.x - v.x, e.z - v.z), 8, dt); },
};
export const wit = W => { Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S)); };
