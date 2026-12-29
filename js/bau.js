// Regeln der Baustelle: Kolonne, Ex-Mitarbeiter mit Eisenstange, falscher Arbeiter, Kran und Radlader. Wird in Walk eingemischt, ohne Rendering.
import { clamp, dist, yawTo } from './world.js'; import { SITE, SPOTS, WORKERS, HATS, LOADER, under } from './site.js';
const ss = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, REST = { x: -50, z: 24.5, y: 9 };
const JOBS = [['Mischt gleich nach', 'Schuhe voller Mörtel', 'Gehört zur Kolonne'], ['Holt Werkzeug aus dem Container', 'Grüßt den Polier', 'Gehört zur Kolonne'], ['Prüft den Lieferplan', 'Kennt hier jeden', 'Gehört zur Kolonne'], ['Macht kurz Pause', 'Trinkt Kaffee aus dem Deckel', 'Gehört zur Kolonne'], ['Misst eine Wand nach', 'Zollstock in der Hosentasche', 'Gehört zur Kolonne']];
const S = {
  // Zwei Modelle bleiben den Fremden vorbehalten, der Rest ist die Kolonne. So ist nie ein Unbeteiligter das Ebenbild des Angreifers
  setupSite(hat) {
    const R = this.R, L = [...WORKERS]; for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } this.fm = L.slice(0, 2); this.wm = L.slice(2); const H = Object.keys(HATS); this.hat = hat || R.pick(['gelb', 'blau', 'rot']); this.nw = 0; this.taken = new Set(); this.stats.folk = 35;
    // Kolonne am Mischer. Einer davon gehört nicht dazu
    const P = [[-83.6, 38.8], [-82.2, 40.4], [-79.6, 39.9], [-78, 38.4], [-84, 36]], w = R() * 4 | 0; this.gang = P.map(([x, z], i) => { const yaw = yawTo(-81 - x, 37 - z), st = { x, z, yaw }; return i === w ? this.ent('foe', x, z, { n: 0, model: this.fm[0], hat: this.hat, state: 'watch', stand: st, yaw, trig: 0, cue: ['Steht bei der Kolonne, packt aber nicht an', 'Trägt Turnschuhe statt Sicherheitsschuhe', 'Verdächtig'] }) : this.worker(x, z, { stand: st, yaw, job: ['_idle_neutral_01', '_gestic_talk_neutral_01', 'm_idle_look_around_01'][i % 3], cue: [['Wartet auf den Beton', 'Sicherheitsschuhe voller Mörtel', 'Gehört zur Kolonne'], ['Lehnt auf der Schaufel', 'Arbeitsschuhe, Stahlkappe blank gescheuert', 'Gehört zur Kolonne']][i % 2] }); });
    for (let i = 0; i < 8; i++) { const s = this.freeSpot(); this.worker(...SPOTS[s], { spot: s, idle: R.range(3, 14) }); } this.crane = { ...REST, u: 0 }; this.loader = { ...LOADER.a, v: 0, on: 0 }; this.nav.put(this.lrect(LOADER.a));
  },
  lrect: o => ({ x0: o.x - LOADER.hw, x1: o.x + LOADER.hw, z0: o.z - LOADER.hd, z1: o.z + LOADER.hd, h: 2.4, tall: true }),
  worker(x, z, o = {}) { const i = this.nw++, H = Object.keys(HATS); return this.ent('civ', x, z, { site: 1, state: 'walk', pace: 1.05 + (i % 4) * .08, model: this.wm[i % this.wm.length], hat: H[i % H.length], cue: JOBS[i % JOBS.length], prop: i % 4 === 1 && !o.stand ? 'box' : null, ...o }); },
  freeSpot(from) { const A = SPOTS.map((_, i) => i), F = A.filter(i => !this.taken.has(i)), L = F.length ? F : A, f = from ? L.filter(i => Math.hypot(SPOTS[i][0] - from.x, SPOTS[i][1] - from.z) < 26) : L, i = this.R.pick(f.length ? f : L); this.taken.add(i); return i; },
  // Arbeiter: zum nächsten Platz, dort eine Weile zu tun haben
  workStep(e, dt) {
    if (e.exit) { if (this.go(e, e.exit.x, e.exit.z, 1.5, dt, 1.2, 6)) { if (e.exit.n) e.exit = e.exit.n; else e.gone = 1; } return; } if (e.spot == null) { e.spot = this.freeSpot(e); e.idle = 0; } const [x, z] = SPOTS[e.spot], v = this.vip, scare = this.alarm && dist(e, v) < 7; e.look = scare || dist(e, this.player) < 4 && e.id % 2 ? v : null;
    if (scare) { this.steer(e, (e.x - v.x) * .5, (e.z - v.z) * .5, dt, 5); e.gest = null; return; } if (dist(e, { x, z }) > 1) { e.gest = null; this.go(e, x, z, e.pace, dt, .8, 6); return; } this.steer(e, 0, 0, dt, 9); e.yaw0 ??= e.id * 2.4; if (e.arr !== e.spot) { e.arr = e.spot; e.idle = this.R.range(7, 17); } this.turn(e, e.yaw0 + e.spot, 3, dt);
    e.gest = e.prop === 'box' ? null : ['_idle_neutral_01', 'm_idle_look_around_01', 'm_cell_phone_textmessage', '_idle_neutral_01'][(e.id + e.spot) % 4]; if ((e.idle -= dt) <= 0) { this.taken.delete(e.spot); e.spot = null; }
  },
  backToWork(e) { if (this.ents.filter(o => o.site && !o.exit).length > 15) { this.goHome(e); Object.assign(e, { lage: 0, gest: null, stand: null, path: null }); return; } Object.assign(e, { lage: 0, gest: null, stand: null, job: null, path: null, obs: 0, spot: null, prop: e.prop === 'board' ? null : e.prop, cue: JOBS[e.id % JOBS.length] }); },
  // ---------- Etappen ----------
  siteLeg() { this.setLeg(this.leg + 1); this.due = this.t + 3 + this.R() * 3; this.ev('leg'); if (this.leg === 2) this.enrage(); if (this.leg === 3) { const w = this.gang.find(e => e.role === 'foe' && e.state === 'watch'); if (w) { this.suspect = { n: 0, known: w.known, back: true }; this.leave(w); w.known = this.suspect.known; } for (const e of this.gang) if (e.role === 'civ' && e.stand) this.backToWork(e); } },
  siteResume(i) { const v = this.vip, p = this.player, g = this.legs[i - 1].end; Object.assign(v, { x: g.x, z: g.z }); p.x = g.x + 1.5; p.z = g.z + 1; p.yaw = v.yaw = Math.PI; this.stats.folk = 40; this.stats.resumed = 1; if (i > 0) this.park(); this.leg = i - 1; this.siteLeg(); },
  // Hallmann prüft die Wand
  lookStep(dt) { const s = this.scene, v = this.vip; s.t += dt; this.talkLines(); v.spd = 0; v.look = null; this.turn(v, Math.PI / 2, 5, dt); v.gest = s.t % 5 < 2.6 ? '_gestic_talk_neutral_01' : null; if (s.t > s.dur) { this.scene = null; v.fixed = 0; v.gest = null; this.siteLeg(); } },
  // Abnahme am Mischer
  pourStep(dt) { const s = this.scene, v = this.vip; s.t += dt; this.talkLines(); v.spd = 0; v.look = null; this.turn(v, yawTo(-1.4, 1.6), 5, dt); v.gest = s.t % 7 < 4 ? 'm_gestic_talk_excited_01' : null; if (s.t > s.dur) { this.scene = null; v.fixed = 0; v.gest = null; this.siteLeg(); } },
  talkLines() { const s = this.scene, n = s.say?.[s.i], z = n ? n[0] : s.say?.length ? s.dur : 0;
    // Der nächste Satz und das Ende der Szene warten, bis ausgeredet ist. Der Boxkampf läuft nach der Uhr
    if (z && s.t >= z && s.k !== 'bout' && this.stimme?.('szene') && this.t - (s.wartet ??= this.t) < 6) { s.t = z - .001; return; } if (z && s.t >= z) s.wartet = null; while (s.say?.[s.i] && s.t >= s.say[s.i][0]) this.ev('say', { t: s.say[s.i++] }); },
  // ---------- Der Ex-Mitarbeiter ----------
  enrage() { const e = this.ent('civ', -73.6, 24.2, { state: 'walk', pace: 1.3, site: 1, model: 'Construction_Male_01', hat: null, prop: 'iron', yaw: Math.PI / 2, cue: ['Hat eine Eisenstange in der Hand', 'Wütend, aber er redet noch', 'Lass ihn reden'], obs: 0 }), g = { rage: 1, lead: e, M: [e], st: 'hot', heat: .6, t: 0, n: 0, next: 3.4, last: -9, x: e.x, z: e.z }; e.crew = g; this.hot = g; for (const q of this.ents) if (q.fan) this.bye(q); if (this.lage) this.closeLage(); this.ev('rage', { e }); },
  // Wut steigt, wenn Hallmann redet, wenn du ihm auf die Pelle rückst oder nicht dazwischenstehst
  rageStep(g, dt) {
    const e = g.lead, v = this.vip, p = this.player, d = dist(v, e), dp = dist(p, e), mute = this.cmd === 'halt' || this.cmd === 'down' || this.shield; g.x = e.x; g.z = e.z; g.t += dt; g.heat += dt * (.012 + (d < 2.4 ? .06 : 0) + (dp < 1.2 ? .11 : 0) + (dp < d ? 0 : .03));
    if (g.t > g.next) { if (mute) g.next = g.t + 1.2; else { g.next = g.t + 6.5; g.heat += .13; this.ev('rageVip'); } } if (g.heat >= 1) return this.brawl(); if (g.heat <= .1) this.calmed();
  },
  ready(g = this.hot) { return !!g?.rage && g.t - g.last > 2.7; },
  sooth(e) { const g = this.hot; if (dist(this.player, e) > 4.6) return this.ev('late', { near: 1 }); if (!this.ready(g)) { g.heat = Math.min(.99, g.heat + .1); return this.ev('rageRush'); } g.last = g.t; g.heat -= .21; g.n++; if (g.heat > .1) this.ev('rageTalk', { i: g.n - 1 }); },
  calmed() { const g = this.hot, e = g.lead; g.st = 'done'; this.hot = null; this.stats.calmed++; this.liked(14); this.told = 1; e.crew = null; e.prop = null; e.gest = null; e.cue = ['Geht nach Hause', 'Die Stange liegt am Boden', 'Hat sich beruhigt']; this.things.push({ k: 'iron', x: e.x + .5, z: e.z + .2, rot: 1.1 }); this.goHome(e); this.due = this.t + 5; this.ev('settled', { r: 'rage', tip: this.tip() }); },
  goHome(e) { e.exit = { x: -47, z: 41, n: { x: -46, z: 46.2, n: { x: -36, z: 46.4 } } }; },
  rager(e, dt) {
    const v = this.vip, p = this.player, d = dist(e, v); e.look = dist(e, p) < d ? p : v; e.gest = d < 5.5 ? this.hot.t % 6 < 3.6 ? 'm_gestic_talk_angry_01' : 'm_idle_angry_01' : null;
    if (d > 3.1 && dist(e, p) > 1.5) this.go(e, v.x, v.z, 1.3, dt, 2.6, 6); else this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 7, dt);
  },
  // ---------- Kran und Radlader ----------
  siteStep(dt) {
    const c = this.crane, L = this.lage, l = this.loader; let T = { ...REST, x: REST.x + Math.sin(this.t * .07) * 5, z: REST.z + Math.cos(this.t * .06) * 2 }, k = .35; if (L?.k === 'load') { const u = L.t < 13 ? 1 : 0; if (u) { T = { x: L.x + Math.sin(this.t * 1.4) * .35, z: L.z + Math.cos(this.t * 1.1) * .25, y: L.t > 3.4 ? 3.1 : 7 }; k = 1.1; } else k = .8; }
    const f = 1 - Math.exp(-k * dt); c.x += (T.x - c.x) * f; c.z += (T.z - c.z) * f; c.y += (T.y - c.y) * f;
    if (l.on) { const near = [this.vip, this.player].some(o => Math.abs(o.z - l.z) < 2 && o.x - l.x > -2 && o.x - l.x < 4.4); l.v += ((near ? 0 : 2.3) - l.v) * Math.min(1, dt * 5); l.x = Math.min(LOADER.b.x, l.x + l.v * dt); l.near = near; if (near && L?.k === 'loader') L.bad = 1; for (const o of this.ents) { const cx = clamp(o.x, l.x - LOADER.hw, l.x + LOADER.hw), cz = clamp(o.z, l.z - LOADER.hd, l.z + LOADER.hd), dx = o.x - cx, dz = o.z - cz, q = Math.hypot(dx, dz); if (q > .34) continue; if (q > .01) { o.x = cx + dx / q * .34; o.z = cz + dz / q * .34; } else o.z = l.z + Math.sign(o.z - l.z || 1) * (LOADER.hd + .34); } if (l.x >= LOADER.b.x - .02) this.park(); }
  },
  park() { const l = this.loader; Object.assign(l, LOADER.b, { on: 0, v: 0, done: 1 }); this.nav.wipe(); this.nav.put(this.lrect(LOADER.b)); },
  // Wo der Weg den Radlader kreuzt
  crossing() { if (this.leg || this.loader.done) return null; if (this.cross == null) { let b = 1e9; for (let s = 0; s < this.len; s += .5) { const q = this.at(s), d = Math.abs(q.z - LOADER.a.z); if (q.x < -40 && d < b) { b = d; this.cross = s; } } } return this.cross; },
  beginLoad(L) { const s = this.prog + 13; if (s > this.len - 5) return false; const q = this.at(s); if (under(q.x, q.z, 2.6) || under(this.at(s - 4).x, this.at(s - 4).z, 2) || q.z > 42) return false; L.x = q.x; L.z = q.z; L.s = s; return true; },
  beginLoader(L) { const l = this.loader; if (l.done || l.on) return false; l.on = 1; this.nav.wipe(); L.x = l.x; L.z = l.z; return true; },
  judgeSite(L) {
    const v = this.vip; if (L.k === 'load') { L.min = Math.min(L.min ?? 99, L.t > 4 && L.t < 13 ? dist(v, L) : 99); if (L.min < 1.9) return this.solve(false); if (L.t > 14.5) this.solve(true, this.prog > L.s ? 'In weitem Bogen um die Last herum' : null); return; }
    if (L.bad) { L.w = (L.w || 0) + 1 / 60; if (L.w > 1) this.solve(false); } else if (!this.loader.on) this.solve(true);
  },
};
export const bau = W => Object.assign(W.prototype, S);
