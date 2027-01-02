// Regeln der Kampfnacht: Falks Angebot, Boxkampf über drei Runden, Falks Leute im Publikum, Überfall auf dem Parkplatz.
// Wird in Walk eingemischt, reine Simulation ohne Rendering.
import { clamp, dist, yawTo } from './world.js'; import { RING, DOOR, POSTS, FOYER, LOT } from './hallmap.js'; import { CREW, MOVES } from './walk.js';
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, SEIL = RING.x - 3.02, stufe = x => RING.h * clamp((x - RING.x + 4.62) / 1.02, 0, 1), STEWARD = 'Male_Adult_14', VEST = 0xf08a28;
// Runden in Sekunden nach Beginn der Szene, Kevins Niederschlag und das K. o.
export const BOUT = { rounds: [[8, 24], [29, 46], [51, 63]], down: 38, ko: 62, end: 75 };
const GUEST = [['Schaut gebannt zum Ring', 'Ruft Kevins Namen', 'Unauffällig'], ['Hält einen Becher', 'Zuckt bei jedem Treffer mit', 'Unauffällig'], ['Filmt den Kampf', 'Hat nur Augen für den Ring', 'Unauffällig'], ['Trägt einen Novak-Schal', 'Schimpft auf den Ringrichter', 'Laut, aber harmlos'], ['Ist zu spät gekommen', 'Sucht seinen Platz', 'Unauffällig']];
// Harmlos, aber auffällig
const HALLE = [['Schaut nicht zum Ring', 'Nickt jemandem zu', 'Sucht seinen Platz und findet ihn nicht'], ['Klatscht kein einziges Mal', 'Schaut immer wieder zum Gang', 'Wartet auf jemanden mit zwei Bechern'], ['Trägt Handschuhe in der warmen Halle', 'Beobachtet die Ausgänge', 'Hat eine Bandage am Handgelenk und friert']];
const SPY = [['Schaut nicht zum Ring', 'Nickt jemandem zu', 'Der andere ist Falk'], ['Klatscht kein einziges Mal', 'Schaut immer wieder zum Gang', 'Zählt die Schritte bis zur Kabine'], ['Trägt Handschuhe in der warmen Halle', 'Beobachtet die Ausgänge', 'Zieht sie fester, als Kevin vorbeigeht']];
const S = {
  // Drei Männer warten später auf dem Parkplatz. Zwei davon stehen vorher in der Halle, einer als Ordner
  setupNight(plan) { if (this.m.club) return this.setupClub(plan); if (this.m.gastro) return this.setupGastro(plan); if (this.m.akt) return this.setupAkt(plan); this.men = [0, 1, 2].map(i => ({ n: (this.nfoe + i) % 6, gone: 0 })); this.nfoe += 3; this.stats.folk = 35; this.nw = 0; this.inside = 0; this.late = 0; this.fear = 0; this.real = { k: 'lot', leg: this.legs.length - 1, f: 9 }; this.dark = { ...LOT.dark, rot: Math.PI, on: 0, u: 0 }; },
  get alt() { return this.m.club ? 'club' : this.m.gastro ? 'gastro' : this.m.akt ? 'akt' : ''; },
  get caught() { return this.men.filter(m => m.gone).length; },
  nightLeg() {
    if (this.alt) return this[this.alt + 'Leg'](); const i = this.leg + 1; if (i === 4) for (const e of this.ents) if (e.party) { e.party = 0; this.release(e); } this.setLeg(i); if (i === 2) { this.vip.ring = 1; this.vip.gloves = 0xb8202f; } if (this.inside) this.stops = []; this.due = this.t + 8 + this.R() * 5; if (i === 3) this.party(); if (i === 4) this.lot(); this.ev('leg');
  },
  nightResume(i, keep) {
    if (this.alt) return this[this.alt + 'Resume'](i, keep); keep?.forEach((m, k) => Object.assign(this.men[k], m)); const v = this.vip, p = this.player, L = this.legs[i - 1]; this.stats.folk = 40; this.stats.resumed = 1; if (i < 3) this.enter(); if (i > 2) this.leaveHall(1); if (i !== 1 && i !== 3) { Object.assign(v, { x: L.end.x, z: L.end.z }); p.x = L.end.x + 1.5; p.z = L.end.z + .6; } if (i === 2) this.falk = this.guest(10.4, -40, { model: 'Falk', falk: 1, yaw: Math.PI / 2 }); this.leg = i - 1; this.nightLeg();
  },
  // ---------- Halle ----------
  clear() { for (const e of this.ents) if (e !== this.vip && e !== this.player) e.gone = 1; this.ents = this.ents.filter(e => !e.gone); this.crews = []; this.hot = null; this.meet = null; if (this.lage) this.lage = null; this.things.length = 0; },
  guest(x, z, o = {}) { const yaw = o.yaw ?? yawTo(RING.x - x, RING.z - z); return this.ent('civ', x, z, { state: 'walk', pace: 1.2, hall: 1, stand: { x, z, yaw }, yaw, ...o }); },
  enter() {
    const R = this.R, v = this.vip, p = this.player; this.clear(); this.inside = 1; Object.assign(v, { x: DOOR.x, z: DOOR.z, yaw: Math.PI / 2, vx: 0, vz: 0, kx: 0, kz: 0, path: null }); Object.assign(p, { x: DOOR.x - .4, z: DOOR.z + 1.5, yaw: Math.PI / 2, vx: 0, vz: 0, kx: 0, kz: 0 });
    for (const [x, z, yaw] of FOYER) this.guest(x, z, { yaw, job: this.nw++ % 2 ? '_gestic_talk_neutral_01' : '_idle_neutral_01', cue: ['Wartet auf Freunde', 'Hält die Eintrittskarte in der Hand', 'Unauffällig'] });
    const P = [...POSTS]; for (let i = P.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; } const bad = [0, 1].filter(i => !this.men[i].gone), G = [...GUEST], c = R() * 3 | 0;
    P.forEach(([x, z], i) => {
      const yaw = yawTo(RING.x - x, RING.z - z), st = { x, z, yaw }; if (i < bad.length) { const m = bad[i], vest = m === 1; return this.ent('foe', x, z, { n: this.men[m].n, man: m, state: 'spy', stand: st, yaw, trig: 0, hall: 1, ...(vest ? { model: STEWARD, tint: VEST } : {}), cue: vest ? ['Trägt eine Ordnerweste', 'Weist niemanden ein, schaut nur zu Falk', 'Verdächtig'] : SPY[c] }); }
      if (i < 5) return this.guest(x, z, { model: STEWARD, tint: VEST, staff: 1, job: i % 2 ? 'm_idle_look_around_01' : '_idle_neutral_01', cue: [['Trägt eine Ordnerweste', 'Weist Leute auf ihre Plätze', 'Gehört zur Halle'], ['Trägt eine Ordnerweste', 'Hält den Gang frei', 'Gehört zur Halle'], ['Trägt eine Ordnerweste', 'Prüft Eintrittskarten', 'Gehört zur Halle']][i % 3] });
      if (i < 8) return this.guest(x, z, { auff: 1, job: i % 2 ? 'm_idle_look_around_01' : 'm_idle_nervous_01', cue: HALLE[(c + i) % HALLE.length] }); if (i < 10) { const g = G.splice(R() * G.length | 0, 1)[0]; this.guest(x, z, { cue: g, job: g[0].startsWith('Filmt') ? '_take_picture' : null, aud: 'fan' }); }
    });
    this.novak = this.ent('civ', RING.x + 1.9, RING.z + 1.9, { fixed: 1, y: RING.h, box: 1, gloves: 0x2f6fb4, model: 'Sports_Male_01', state: 'ring', yaw: yawTo(-1, -1) }); this.ref = this.ent('civ', RING.x, RING.z - 2.2, { fixed: 1, y: RING.h, model: 'Business_Male_02', state: 'ring', yaw: Math.PI });
    if (this.leg < 1) this.falk = this.guest(-29.3, -40.9, { model: 'Falk', falk: 1, yaw: -Math.PI / 2, job: '_idle_neutral_01', cue: ['Teurer Mantel, keine Karte', 'Kennt hier offenbar jeden', 'Wartet auf Kevin'] }); this.ev('inside');
  },
  leaveHall(quiet) { const v = this.vip, p = this.player, H = this.legs[0].end; this.clear(); this.inside = 0; this.late = 1; this.novak = this.ref = this.falk = null; Object.assign(v, { x: H.x, z: H.z, y: 0, yaw: -Math.PI / 2, gest: null, box: 0, ring: 0, gloves: null, mv: null, path: null, vx: 0, vz: 0 }); Object.assign(p, { x: H.x + .3, z: H.z + 1.7, yaw: Math.PI, vx: 0, vz: 0, kx: 0, kz: 0 }); for (let i = 0; i < 16; i++) this.addWalker(true); if (!quiet) this.ev('outside'); },
  // Schwarzblende an der Hallentür
  gateStep(dt) { const s = this.scene, v = this.vip, was = s.t; s.t += dt; v.gest = null; v.spd = 0; if (was < 1.25 && s.t >= 1.25) this.alt ? this[this.alt + 'Gate']() : s.out ? this.leaveHall() : this.enter(); if (s.t > 2.3) { this.scene = null; v.fixed = 0; this.nightLeg(); } },
  // Falk macht Kevin ein Angebot. Wer dazwischengeht, beendet es
  falkStep(dt) {
    const s = this.scene, v = this.vip, f = this.falk; s.t += dt; this.talkLines(); v.spd = 0; v.look = f; this.turn(v, yawTo(f.x - v.x, f.z - v.z), 6, dt); v.gest = s.t > 9.5 && s.t < 16 ? 'm_gestic_talk_angry_01' : null; f.job = s.t % 8 < 5.5 && s.t < s.dur - 3 ? '_gestic_talk_neutral_01' : '_idle_neutral_01';
    if (s.t > s.dur - 3 && !s.go) { s.go = 1; this.sendFalk(); } if (s.t > s.dur) { this.scene = null; v.fixed = 0; v.gest = null; this.nightLeg(); }
  },
  sendFalk() { const f = this.falk; f.job = null; f.stand = { x: 10.4, z: -40, yaw: Math.PI / 2 }; f.pace = 1.7; f.cue = ['Sitzt nicht, steht am Gang', 'Schaut mehr ins Publikum als zum Ring', 'Falk']; },
  // ---------- Der Kampf ----------
  boutStep(dt) {
    const s = this.scene, v = this.vip, n = this.novak, B = BOUT, was = s.t, R = this.R; s.t += dt; const t = s.t, hit = x => was < x && t >= x; this.talkLines(); v.look = n; n.look = v; s.next ??= B.rounds[0][0] + 1; const i = B.rounds.findIndex(([a, b]) => t >= a && t < b), on = i >= 0; if (on) s.round = i + 1;
    const last = B.rounds.findLastIndex(q => t >= q[0]); s.sub = t < B.rounds[0][0] ? 'Gleich geht es los' : t > B.ko ? 'Warte am Ring auf ihn' : on ? `Runde ${i + 1}. Wer schaut nicht zum Ring?` : `Pause nach Runde ${last + 1}`;
    for (const [a, b] of B.rounds) { if (hit(a)) this.ev('bell', { n: 1 }); if (hit(b) && b < B.ko) this.ev('bell', { n: 2 }); }
    // Beide umkreisen sich. In der Pause geht jeder in seine Ecke
    const w = t * .42 + Math.sin(t * .9) * .35, ko = t >= B.ko, far = e => ({ x: RING.x + (e.x > RING.x ? -1.9 : 1.9), z: RING.z + (e.z > RING.z ? -1.9 : 1.9) }), lie = t > B.down - .1 && t < B.down + 4.6, cx = RING.x + Math.sin(t * .5) * .8, cz = RING.z + Math.cos(t * .37) * .8, sep = lie ? 1.05 : .66, go = (e, x, z, k) => { const ox = e.x, oz = e.z, f = 1 - Math.exp(-k * dt); e.x += (x - e.x) * f; e.z += (z - e.z) * f; const q = Math.hypot(e.x - ox, e.z - oz) / dt, m = 1.5; if (q > m) { e.x = ox + (e.x - ox) * m / q; e.z = oz + (e.z - oz) * m / q; } e.spd = Math.min(q, m); };
    // Kevin nimmt die Treppe, steigt zwischen den Seilen hindurch und geht nach dem Kampf denselben Weg zurück
    const weg = (P, v0, k) => { const L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), S = L.reduce((a, b) => a + b, 0); let d = Math.min(v0, S), i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const u = L[i] ? Math.min(1, d / L[i]) : 1, x = P[i][0] + (P[i + 1][0] - P[i][0]) * u, z = P[i][1] + (P[i + 1][1] - P[i][1]) * u, f = 1 - Math.exp(-9 * dt), ox = v.x, oz = v.z; v.x += (x - v.x) * f; v.z += (z - v.z) * f; v.y = stufe(v.x); v.spd = Math.hypot(v.x - ox, v.z - oz) / dt; const am = Math.max(0, 1 - Math.abs(v.x - SEIL) / .75); s.seil = Math.min(1, am * 1.7); v.crouch = am > .3 ? .62 : 0; if (v.spd > .12) this.turn(v, yawTo(x - ox, z - oz), 7, dt); v.look = null; return v0 >= S + .3; }, T0 = [[RING.x - 4.75, RING.z], [RING.x - 2.35, RING.z]];
    if (t < B.rounds[0][0] - .6 && !s.drin) { v.box = 0; s.ab ??= [v.x, v.z]; s.gang = (s.gang || 0) + dt * (Math.abs(v.x - SEIL) < .7 ? .85 : 1.25) * Math.min(1, t / .8); s.drin = weg([s.ab, ...T0, [RING.x - 1.9, RING.z - 1.6]], s.gang); if (s.drin) { v.box = 1; v.crouch = s.seil = 0; v.y = RING.h; } }
    else if (t < 6) v.spd = 0;
    else if (t > B.end - 7.2) { v.box = 0; v.gest = t < B.end - 6.2 ? 'm_cheer_01' : null; if (t > B.end - 6.2) { s.raus ??= [[v.x, v.z], ...(Math.abs(n.z - RING.z) < 1.3 && n.x < RING.x ? [[RING.x - 2.35, n.z + (v.z > n.z ? 1.3 : -1.3)]] : []), T0[1], T0[0], [s.x, s.z]]; s.heim = (s.heim || 0) + dt * (Math.abs(v.x - SEIL) < .7 ? 1 : 1.6); weg(s.raus, s.heim); } }
    else if (ko) { v.gest = t > B.ko + 1.6 ? 'm_cheer_01' : null; v.box = t < B.ko + 1.6 ? 1 : 0; s.nc ??= far(n); if (t > B.ko + .5) go(v, s.nc.x, s.nc.z, 1.6); else v.spd = 0; n.spd = 0; }
    else if (lie) { v.spd = 0; s.nn ??= far(v); if (t > B.down + .6) go(n, s.nn.x, s.nn.z, 2); }
    else if (on) { go(v, cx + Math.sin(w) * sep, cz + Math.cos(w) * sep, 6); go(n, cx - Math.sin(w) * sep, cz - Math.cos(w) * sep, 6); }
    else { go(v, RING.x - 2, RING.z - 1.9, 3); go(n, RING.x + 2, RING.z + 1.9, 3); }
    if (!ko || t < B.ko + 1) { if (s.drin) this.turn(v, yawTo(n.x - v.x, n.z - v.z), 8, dt); if (!n.out) this.turn(n, yawTo(v.x - n.x, v.z - n.z), 8, dt); } else if (t < B.end - 6.2) this.turn(v, yawTo(this.player.x - v.x, this.player.z - v.z), 3, dt);
    const r = this.ref, ra = w + Math.PI / 2; if (ko && t < B.ko + 5) go(r, n.x + .9, n.z + .5, 3); else go(r, on ? cx + Math.sin(ra) * 1.9 : RING.x, on ? cz + Math.cos(ra) * 1.9 : RING.z - 2.2, 2); const lk = ko ? n : { x: cx, z: cz }; this.turn(r, yawTo(lk.x - r.x, lk.z - r.z), 6, dt); r.gest = lie || ko && t < B.ko + 5 ? 'm_gestic_talk_excited_01' : null;
    // Schläge treffen dann, wenn die Faust ankommt
    if (on && t > s.next && !lie && t < B.ko - 1.6 && Math.abs(t - B.down) > 1.2 && dist(v, n) < 1.5) { const me = R() < (i === 1 ? .35 : .6), a = me ? v : n, d = me ? n : v, k = R.pick(['jab', 'jab', 'cross']); s.next = t + R.range(.75, 1.5); if (!a.mv) { this.move1(a, k); s.blow = { t: t + MOVES[k].hit / MOVES[k].rate, d, hard: k === 'cross' }; } }
    if (s.blow && t >= s.blow.t) { const b = s.blow; s.blow = null; b.d.jolt = 1; this.ev('thud', { x: b.d.x, z: b.d.z, hard: b.hard }); }
    if (hit(B.down - .34)) { this.move1(n, 'upper'); v.mv = null; } if (hit(B.down)) { this.move1(v, 'fall'); this.ev('kdown', { x: v.x, z: v.z }); } if (hit(B.ko - .34)) { this.move1(v, 'upper'); n.mv = null; } if (hit(B.ko)) { n.out = 1; this.move1(n, 'fall'); s.cheer = 1; s.task = 'Kevin hat gewonnen'; this.ev('ko', { x: n.x, z: n.z }); }
    // Ein Novak-Fan will in den Ring
    s.st ??= R.range(31, 36); if (hit(s.st)) { const e = this.storm = this.guest(10.5, -36.6, { model: CREW[1], storm: 1, st: 0, stand: null, cue: ['Trägt die Farben von Novak', 'Will in den Ring', 'Stell dich ihm in den Weg'] }); this.ev('storm', { e }); }
    if (t > B.end) { v.y = v.crouch = 0; v.gest = null; v.box = 0; this.scene = { k: 'gate', t: 0, out: 1, task: 'Kevin duscht', sub: 'Eine Stunde später geht es weiter' }; }
  },
  stormStep(e, dt) {
    e.st += dt; const p = this.player, g = { x: -.2, z: -35.6 }; e.look = this.vip; if (e.done) return; if (e.st < 1.6) { e.gest = 'm_gestic_talk_angry_01'; this.steer(e, 0, 0, dt, 9); return this.turn(e, yawTo(RING.x - e.x, RING.z - e.z), 6, dt); } e.gest = null;
    const end = ok => { e.done = 1; e.storm = 0; e.gest = null; this.stats.lagen++; if (ok) this.stats.solved++; this.liked(ok ? 6 : -4); this.ev('solved', { ok, l: 'storm', t: ok ? 'Du stehst im Weg. Er dreht um' : 'Er war schon am Seil, die Ordner holen ihn herunter' }); e.stand = { x: 18, z: -37, yaw: 0 }; e.cue = ['Trägt die Farben von Novak', 'Wird hinausgebracht', 'Harmlos']; e.pace = 1.5; };
    if (dist(e, p) < 1.7) return end(true); if (this.go(e, g.x, g.z, 2.7, dt, .7, 6)) end(false);
  },
  spyStep(e, dt) { if (this.alt) return this[this.alt + 'Spy'](e, dt); const f = this.falk, s = this.t % 11; e.look = s < 4 && f ? f : s < 7.5 ? { x: this.player.x, z: this.player.z } : { x: DOOR.x, z: DOOR.z }; e.gest = s > 8 ? 'm_idle_look_around_01' : 'm_idle_neutral_01'; this.steer(e, 0, 0, dt, 9); this.turn(e, e.stand.yaw + (s < 4 ? .7 : -.5), 3, dt); },
  // Taste E in der Halle und auf dem Parkplatz
  nightTalk(e) {
    if (this.alt) return this[this.alt + 'Talk'](e);
    if (e.falk) { const s = this.scene; if (s?.k === 'falk' && !s.go && s.t > 3) { s.t = s.dur - 3; s.i = 99; s.cut = 1; this.liked(8); this.ev('falkout'); } else this.ev('talk', { e, r: 'falk' }); e.wait2 = 1; return true; }
    if (e.state === 'spy') { e.known = 1; this.men[e.man].gone = 1; this.stats.prevented++; this.stats.spotted++; e.state = 'leave'; e.gest = null; e.gx = DOOR.x; e.gz = DOOR.z; this.ev('talk', { e, r: 'spy', staff: !!e.model }); return true; }
    if (e.storm) return true; if (e.state === 'lot') { e.known = 1; this.ev('talk', { e, r: 'attack' }); this.ambush(e); return true; }
    if (e.hall) { e.wait2 = 1.6; e.obs = 9; e.gemerkt = 0; if (this.scene?.k !== 'bout' || e.asked) this.ev('talk', { e, r: 'civ' }); else { e.asked = 1; this.stats.false++; this.liked(-4); this.ev('talk', { e, r: 'false' }); } return true; }
    return false;
  },
  // ---------- Feier und Parkplatz ----------
  party() { for (const [x, z] of [[71.1, -7.6], [75.4, -8], [74.9, -12.6]]) { const yaw = yawTo(73.2 - x, -10 - z); this.guest(x, z, { party: 1, hall: 0, aud: 'fan', yaw, cue: ['Feiert Kevins Sieg', 'Hat die Eintrittskarte noch am Hut', 'Unauffällig'] }); } },
  lot() { this.squad = this.men.filter(m => !m.gone).map((m, i) => { const [x, z] = LOT.hide[i]; return this.ent('foe', x, z, { n: m.n, state: 'lot', trig: 0, yaw: yawTo(76 - x, -40 - z), crouch: 1, cue: ['Kauert hinter einem Wagen', 'Hat euch noch nicht bemerkt', 'Verdächtig'] }); }); },
  ambush(first) {
    if (this.amb) return; this.amb = 1; const L = this.squad.filter(e => !e.gone && e.state === 'lot'), known = L.some(e => e.known || e.gemerkt); this.dark.on = 1; for (const e of L) { e.crouch = 0; e.known = e.known || known; } const a = first || L.sort((a, b) => dist(a, this.vip) - dist(b, this.vip))[0]; a.known = known || this.caught > 0; this.rush(a, first ? 5 : 0); for (const e of L) if (e !== a) Object.assign(e, { state: 'rush', wind: .6, duel: 0 }); this.ev('ambush', { n: L.length, known });
  },
  nightStep(dt) {
    if (this.alt) return this[this.alt + 'Step'](dt);
    const v = this.vip, p = this.player; if (this.leg < 4) return; const Q = this.squad || [];
    if (!this.amb) { const inn = v.x > 78 && v.z < -37; this.fear = v.z < -24 && v.x > 70 || p.z < -35 && p.x > 72 ? .95 : .35; if (inn || Q.some(e => dist(e, v) < 5 || dist(e, p) < 2.2)) this.ambush(Q.find(e => dist(e, p) < 2.2)); return; }
    this.fear = 0; const L = Q.filter(e => !e.gone && e.state === 'rush'); this.roles(L);
    // Kevin wehrt sich, solange er nicht in Deckung ist
    const f = L.filter(e => dist(e, v) < 1.5).sort((a, b) => dist(a, v) - dist(b, v))[0]; this.vcd = Math.max(0, (this.vcd ?? 1.2) - dt); if (f && !this.shield && this.cmd !== 'down' && !v.mv) { this.turn(v, yawTo(f.x - v.x, f.z - v.z), 12, dt); if (!this.vcd && !v.stag) { this.vcd = 2.4; this.move1(v, this.R() < .5 ? 'jab' : 'cross', f); } }
    const D = this.dark; if (!L.length && !Q.some(e => e.state === 'lot')) { this.fin = (this.fin || 0) + dt; if (this.fin - dt < 1 && this.fin >= 1) this.ev('falkend'); if (this.fin > 2.4 && D.u < 1) { D.u = Math.min(1, D.u + dt * (.16 + D.u * .3)); const u = D.u, P = [[87.6, -48.9], [87.6, -43.4], [90, -43], [103, -43]], b = u < .3 ? [0, u / .3] : [1, (u - .3) / .7], q = b[0] ? b[1] : ease(b[1]); if (!b[0]) { D.z = P[0][1] + 5 * q * q; D.x = 87.6 + .4 * q * q; } else { D.x = 88 + 14 * q; D.z = -43.9 + .9 * Math.min(1, q * 4); } D.rot = b[0] ? Math.PI + Math.PI / 2 * Math.min(1, q * 5) : Math.PI; } if (D.u >= 1) D.on = 0; }
  },
  // Rollen: Einer will zur Schutzperson, einer hält dich auf, der dritte lauert auf eine Lücke
  roles(L) { if (!L.length) return; const v = this.vip, p = this.player, free = L.filter(e => !(e.duel > 0) && !e.stag).sort((a, b) => dist(a, v) - dist(b, v)), one = L.includes(this.lead) && free.includes(this.lead) ? this.lead : free[0]; this.lead = one; const rest = L.filter(e => e !== one).sort((a, b) => dist(a, p) - dist(b, p)); rest.forEach((e, i) => { e.hold = i > 0; if (!i && one) e.duel = Math.max(e.duel || 0, .4); }); if (one) one.hold = 0; },
  // Lauert im Abstand, bis einer der anderen am Boden liegt
  holdStep(e, dt) { const v = this.vip, a = Math.atan2(e.x - v.x, e.z - v.z) + .5, x = v.x + Math.sin(a) * 3.6, z = v.z + Math.cos(a) * 3.6; e.grab = false; e.wind = .4; if (this.nav.free(x, z)) this.go(e, x, z, 1.6, dt, .4, 6); else this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 8, dt); },
};
export const night = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
