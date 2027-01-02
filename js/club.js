// Regeln der Clubnacht: drei Clubs, Lärm, Falks Besuch, Stromausfall und ein Überfall, der sich nach deinem Plan richtet.
// Wird in Walk eingemischt, reine Simulation ohne Rendering.
import { clamp, dist, yawTo } from './world.js'; import { CLUBS, SPOTS, S2, S3 } from './clubmap.js'; import { TRAPS, valid } from './clubplan.js';
const DANCE = ['c_dance1', 'c_dance2', 'c_dance3', 'c_dance4'], TALK = '_gestic_talk_neutral_01', IDLE = '_idle_neutral_01', NERV = 'm_idle_nervous_01', pose = o => ({ x: o.x, z: o.z });
// Wer tanzt: keine langen Gewänder, die fallen bei schnellen Schritten falsch
const WHO = ['Female_Adult_02', 'Male_Adult_04', 'Female_Adult_09', 'Male_Adult_17', 'Female_Adult_11', 'Business_Male_02', 'Female_Adult_04', 'Male_Adult_02', 'Female_Adult_15'];
const CUE = {
  d: [['Tanzt mit geschlossenen Augen', 'Hat die Hände in der Luft', 'Unauffällig'], ['Singt jede Zeile mit', 'Vergisst alles um sich herum', 'Unauffällig'], ['Tanzt neben dem Takt', 'Hat sichtlich Spaß dabei', 'Unauffällig']],
  b: [['Wartet auf ein Getränk', 'Hält einen Geldschein hoch', 'Unauffällig'], ['Lehnt an der Theke', 'Redet mit dem Personal', 'Unauffällig']],
  t: [['Schreit jemandem ins Ohr', 'Versteht kein Wort', 'Unauffällig'], ['Stößt mit Freunden an', 'Beachtet euch nicht', 'Unauffällig']],
};
// Leute am Rand, die nicht tanzen und trotzdem harmlos sind
const EDGE = [[NERV, ['Tanzt nicht', 'Hält zwei Jacken und eine Handtasche', 'Wartet auf jemanden']], ['m_cell_phone_textmessage', ['Schaut nur aufs Handy', 'Bestellt ein Taxi', 'Unauffällig']], [IDLE, ['Steht allein am Rand', 'Hält sich an einem Wasser fest', 'Muss noch fahren']], ['m_idle_look_around_01', ['Sucht jemanden in der Menge', 'Winkt einer Freundin', 'Unauffällig']]];
const SPY = [['Tanzt nicht, trinkt nicht', 'Schaut immer nur zu Sami', 'Verdächtig'], ['Steht mit dem Rücken zur Wand', 'Merkt sich, wann jemand die Kasse öffnet', 'Verdächtig'], ['Hat die Jacke bis oben zu', 'Schreibt Uhrzeiten auf, nicht Nachrichten', 'Verdächtig']];
const FUSE = ['Trägt einen Werkzeugkasten, aber keinen Ausweis', 'Steht am Sicherungskasten und schaut zur Bühne', 'Verdächtig'];
const S = {
  // Falks Männer: 0 beobachtet im Souterrain, 1 sitzt am Sicherungskasten, 2 wartet immer am Wagen
  setupClub(plan) {
    this.cplan = valid(plan); const F = [0, 2, 3, 4, 5], k = this.nfoe; this.men = [0, 1, 2].map(i => ({ n: F[(k + i) % 5], gone: 0 })); this.nfoe += 3; this.stats.folk = 40; this.stats.trap = null; this.nw = 0; this.inside = 0; this.late = 1; this.fear = 0; this.black = 0; this.real = { k: 'club', leg: this.legs.length - 1, f: 9 }; this.car = this.cplan.car; this.squad = [];
    const c = { clubH: [-75.4, -55.6], clubF: [-42, 6.8] }[this.car]; if (c) this.nav.put({ x0: c[0] - 2.45, x1: c[0] + 2.45, z0: c[1] - .95, z1: c[1] + .95, h: 1.5, tall: true });
  },
  get leg0() { return this.legs[this.leg]; },
  // Vorab-Besichtigung: unübersichtliche Stellen stehen auf der Karte
  mark(L) { this.marks = L; if (L.length) this.ev('marks'); },
  clubLeg() {
    const i = this.leg + 1, was = this.legs[i - 1]; this.marks = []; this.setLeg(i); const L = this.leg0; if (this.inside) this.stops = []; this.due = this.t + 8 + this.R() * 5; this.amb = 0; this.squad = []; this.fear = 0; this.fin = 0; if (L.trap) this.setTrap(L.trap);
    if (this.inside === 3 && was?.scene?.k === 'buehne') this.power(); if (i === this.legs.length - 1 && this.cplan.prep === 'bruno') { const p = this.player; this.ally = this.ent('ally', p.x - .9, p.z + .7, { model: 'Male_Adult_14', yaw: p.yaw, cool: 0 }); this.ev('bruno'); } if (this.inside === 3 && was?.scene?.k !== 'buehne' && this.cplan.prep === 'blick') this.mark([S3.fuse]); this.ev('leg');
  },
  clubResume(i, keep) {
    keep?.forEach((m, k) => { this.men[k].gone = m.gone; this.men[k].n = m.n; }); const v = this.vip, p = this.player, L = this.legs[i], q = L.p[0], n = L.in; this.stats.folk = 40; this.stats.resumed = 1; this.leg = i - 1; if (n) this.clubEnter(n); else if (i) this.clubLeave(1); const g = typeof q === 'object' ? q : { x: v.x, z: v.z }; Object.assign(v, pose(g)); p.x = g.x + .9; p.z = g.z + .9; if (!this.nav.free(p.x, p.z)) { p.x = g.x; p.z = g.z; } this.clubLeg(); p.yaw = v.yaw = yawTo(this.at(3).x - g.x, this.at(3).z - g.z);
  },
  // ---------- Türen ----------
  clubEnter(n) {
    const R = this.R, v = this.vip, p = this.player, C = CLUBS[n], D = C.door; this.clear(); this.inside = n; this.stats.clubs = Math.max(this.stats.clubs || 0, n); const f = yawTo(-Math.sin(D.yaw), -Math.cos(D.yaw)); Object.assign(v, { x: D.x, z: D.z, yaw: f, vx: 0, vz: 0, kx: 0, kz: 0, path: null }); Object.assign(p, { x: D.x + Math.cos(f) * 1, z: D.z - Math.sin(f) * 1, yaw: f, vx: 0, vz: 0, kx: 0, kz: 0 }); this.falk = null;
    const E = [...EDGE], c = R() * 3 | 0, X = SPOTS[n].filter(q => q[2] === 'x'), w = n === 1 && !this.men[0].gone ? R() * X.length | 0 : -1, mid = { 1: { x: -19.7, z: 30 }, 2: { x: -12, z: -11 }, 3: { x: -58, z: -24.5 } }[n];
    SPOTS[n].forEach(([x, z, k], i) => {
      const yaw = k === 'b' ? n === 2 ? -Math.PI / 2 : n === 3 ? Math.PI : 0 : k === 't' ? i % 2 ? .4 : -2.6 : yawTo(mid.x - x, mid.z - z), st = { x, z, yaw };
      if (k === 'x' && X[w]?.[0] === x) return this.ent('foe', x, z, { n: this.men[0].n, man: 0, state: 'spy', stand: st, yaw, trig: 0, cue: SPY[c] });
      if (k === 'f') { if (!this.men[1].gone) { const y = yawTo(S3.fuse.x - x, S3.fuse.z - z); this.fuse = this.ent('foe', x, z, { n: this.men[1].n, man: 1, state: 'spy', stand: { x, z, yaw: y }, yaw: y, trig: 0, cue: FUSE }); } return; }
      if (k === 's') { this.guest(x, z, { fixed: 1, aud: 'club', yaw: -Math.PI / 2, job: '_sit_chair_idle_neutral_01', gest: '_sit_chair_idle_neutral_01', cue: R.pick(CUE.t) }); return; } const o = k === 'x' ? E.splice(R() * E.length | 0, 1)[0] : null, job = o ? o[0] : k === 'd' ? DANCE[(i + (c * 3)) % 4] : k === 'b' ? IDLE : i % 2 ? TALK : IDLE; this.guest(x, z, { yaw, club: k, model: k === 'd' ? WHO[(i + c * 2) % WHO.length] : undefined, aud: 'club', job, job0: job, cue: o ? o[1] : R.pick(CUE[k]) });
    });
    const crew = (x, z, yaw, o) => this.guest(x, z, { yaw, aud: 'club', fixed: 1, staff: 1, state: 'walk', ...o, gest: o.job });
    if (n === 1) { this.nele = crew(-26.4, 19.6, Math.PI, { model: 'Female_Adult_07', job: IDLE, job0: IDLE, cue: ['Steht hinter der Theke', 'Hat alles im Blick', 'Gehört zum Haus'] }); crew(-29.2, 30.5, -Math.PI / 2, { model: 'Male_Adult_13', job: 'c_dance4', job0: 'c_dance4', cue: ['Steht am Pult', 'Hört nur seine Musik', 'Gehört zum Haus'] }); }
    if (n === 2) { crew(-3, -11.4, Math.PI / 2, { model: 'Male_Adult_08', job: IDLE, job0: IDLE, cue: ['Poliert ein Glas', 'Kennt jeden Gast', 'Gehört zum Haus'] }); crew(-9.6, -19.6, 2.7, { model: 'Business_Female_03', job: 'f_gestic_talk_neutral_01', job0: 'f_gestic_talk_neutral_01', cue: ['Singt leise', 'Sieht nur das Mikrofon', 'Gehört zum Haus'] }); if (this.leg < 3) this.falk = this.guest(-24.08, S2.booths[2], { model: 'Falk', falk: 1, fixed: 1, aud: 'club', yaw: -Math.PI / 2, job: '_sit_chair_idle_neutral_01', gest: '_sit_chair_idle_neutral_01', cue: ['Sitzt an Samis Stammtisch', 'Hat nichts bestellt', 'Falk'] }); }
    if (n === 3) { this.dj = crew(-58.9, -24.5, -Math.PI / 2, { model: 'Female_Adult_17', y: 1, job: 'c_dance2', job0: 'c_dance2', cue: ['Steht am Pult', 'Feiert ihren eigenen Übergang', 'Gehört zum Haus'] }); crew(-52, -5.6, 0, { model: 'Male_Adult_05', job: IDLE, job0: IDLE, cue: ['Mixt drei Getränke auf einmal', 'Schaut kaum auf', 'Gehört zum Haus'] }); }
    this.ev('inside', { n });
  },
  clubLeave(quiet) {
    const v = this.vip, p = this.player, N = this.legs[this.leg + 1] || this.leg0, q = N.p[0], C = CLUBS[this.inside] || CLUBS[1], o = [C.out, C.rear].find(o => o && dist(o, q) < 1) || q, f = o.yaw ?? 0; this.clear(); this.inside = 0; this.black = 0; this.falk = this.fuse = this.nele = this.dj = null; Object.assign(v, { ...pose(q), yaw: f, gest: null, path: null, vx: 0, vz: 0, y: 0 }); Object.assign(p, { x: q.x + Math.cos(f) * .9, z: q.z - Math.sin(f) * .9, yaw: f, vx: 0, vz: 0, kx: 0, kz: 0 }); for (let i = 0; i < 16; i++) this.addWalker(true); if (!quiet) this.ev('outside');
  },
  clubGate() { this.scene.out ? this.clubLeave() : this.clubEnter(this.leg0.club); },
  // ---------- Gespräche ----------
  chat(dt, o, end) { const s = this.scene, v = this.vip; s.t += dt; this.talkLines(); v.spd = 0; v.look = o; this.turn(v, yawTo(o.x - v.x, o.z - v.z), 6, dt); const c = s.say[s.i - 1], me = c?.[1] === this.name && s.t < c[0] + 3.6; v.gest = me ? 'm_gestic_talk_neutral_01' : null; if (s.t > s.dur) { v.gest = null; end(); } },
  out(task, sub) { this.scene = { k: 'gate', t: 0, out: 1, status: 'geht hinaus', task, sub }; },
  kasseStep(dt) { const n = this.nele; if (n) n.gest = this.scene.t % 9 < 6 ? TALK : IDLE; this.chat(dt, n || { x: -26.4, z: 19.6 }, () => this.out('Weiter in den nächsten Club', 'Sami nimmt die Hintertreppe')); },
  tischStep(dt) {
    const s = this.scene, f = this.falk; if (f && !s.go) f.look = this.vip; if (s.t > s.dur - 3.6 && !s.go) { s.go = 1; if (f) { Object.assign(f, { fixed: 0, job: null, x: -21.4, z: -15.8, stand: { x: -12.4, z: -3.2, yaw: Math.PI }, pace: 1.6 }); } } this.chat(dt, f || { x: -24, z: -17.4 }, () => this.out('Weiter ins Pulsar', this.cplan.way === 'gasse' ? 'Hinten hinaus in die Hofgasse' : 'Vorn hinaus in die Lange Gasse'));
  },
  buehneStep(dt) { this.chat(dt, this.dj || { x: -59, z: -24.5 }, () => { this.scene = null; this.vip.fixed = 0; this.clubLeg(); }); },
  // ---------- Stromausfall ----------
  power() { const f = this.fuse; if (!f || f.gone || f.state !== 'spy' || this.men[1].gone) { this.stats.kept = 1; return; } this.black = 14; this.cutter = { e: f, t: 1.8 }; this.ev('blackout'); for (const e of this.ents) if (e.aud === 'club' && !e.fixed) e.job = e.id % 3 ? 'm_idle_look_around_01' : NERV; for (const e of this.ents) if (e.aud === 'club' && e.fixed) e.gest = IDLE; },
  // ---------- Fallen ----------
  setTrap(k) {
    const T = TRAPS[k], M = [k === 'gasse' ? 0 : -1, ...(k === 'gasse' ? [] : [2, this.cplan.way === 'licht' ? 0 : -1])].filter(i => i >= 0 && !this.men[i].gone), O = this.R() < .5 && M.length < 2 && !T.some(t => t.tail) ? [...T].reverse() : T; if (this.cplan.prep === 'blick') this.mark(T.filter(t => t.x != null));
    M.forEach((i, j) => { const t = O[j]; if (!t) return; if (t.tail) { this.tail = { at: t.tail, i }; return; } const g = this.legs[this.leg].p[0]; this.squad.push(this.ent('foe', t.x, t.z, { n: this.men[i].n, state: 'lot', man: i, trig: 0, yaw: yawTo(g.x - t.x, g.z - t.z), crouch: t.up ? 0 : 1, gest: t.up ? NERV : null, cue: t.up ? ['Raucht, ohne zu ziehen', 'Schaut auf die Clubtür, nicht auf die Straße', 'Verdächtig'] : ['Kauert im Dunkeln', 'Hat euch noch nicht bemerkt', 'Verdächtig'] })); });
    if (k === 'clubF') for (const [x, z] of [[-41.8, 2.4], [-39.2, 9.4]]) { const yaw = yawTo(-40.5 - x, 5 - z); this.guest(x, z, { hall: 0, aud: 'club', yaw, job: x < -41 ? TALK : 'm_cell_phone_talk_01', cue: ['Macht eine Raucherpause', 'Redet über den letzten Song', 'Unauffällig'] }); }
  },
  spring(first) {
    if (this.alt === 'akt') return this.los(first);
    if (this.amb) return; this.amb = 1; const L = this.squad.filter(e => !e.gone && e.state === 'lot'), known = L.some(e => e.known || e.gemerkt); if (!L.length) return; for (const e of L) { e.crouch = 0; e.gest = null; e.known = e.known || known; } const a = first || [...L].sort((a, b) => dist(a, this.vip) - dist(b, this.vip))[0]; this.rush(a, first ? 5 : 0); for (const e of L) if (e !== a) Object.assign(e, { state: 'rush', wind: .6, duel: 0 }); this.ev('ambush', { n: L.length, known });
  },
  clubStep(dt) {
    const v = this.vip, p = this.player, Q = this.squad, last = this.leg === this.legs.length - 1; if (!this.alarm) this.black = this.black > 0 && !this.cutter ? Math.max(0, this.black - dt) : this.black;
    // Im Dunkeln lässt der falsche Techniker den Schalter los und stürzt zu Sami
    const c = this.cutter; if (c) { c.t -= dt; if (c.t <= 0) { this.cutter = null; c.e.gest = null; this.rush(c.e); this.ev('dark'); } } if (this.wasBlack && !this.black) { this.ev('light'); for (const e of this.ents) if (e.job0) { e.job = e.job0; if (e.fixed) e.gest = e.job0; } } this.wasBlack = this.black > 0;
    const T = this.tail; if (T && last && this.prog > T.at) { const q = this.at(this.prog - 13), o = this.nav.free(q.x, q.z) ? q : this.at(this.prog - 11); this.tail = null; const e = this.ent('foe', o.x, o.z, { n: this.men[T.i].n, man: T.i, state: 'lot', trig: 0, yaw: yawTo(v.x - o.x, v.z - o.z), cue: ['Kommt mit schnellen Schritten näher', 'Ist euch vom Pulsar gefolgt', 'Verdächtig'] }); Q.push(e); this.chase = e; this.ev('steps', { x: o.x, z: o.z }); }
    const h = this.chase; if (h && h.state === 'lot' && !h.gone) { this.go(h, v.x, v.z, 2.6, dt, .8, 6); if (dist(h, v) < 4.6) { this.chase = null; h.known = h.known || (h.obs || 0) >= 2.4; if (this.amb || Q.length < 2) { this.amb = 1; this.rush(h); this.ev('ambush', { n: 1, known: h.known }); } else { this.rush(h); this.ev('ambush', { n: 1, known: h.known }); } } } else if (h) this.chase = null;
    if (Q.length && !this.amb) { const L = Q.filter(e => e.state === 'lot' && !e.gone && e !== this.chase), d = Math.min(99, ...L.map(e => dist(e, v))); this.fear = L.length ? clamp(1.25 - d / 26, .2, .95) : .3; const s = L.find(e => dist(e, p) < 2.3 && !e.gest) || null; if (s || L.length && last && this.len - this.prog < 7 || L.some(e => dist(e, v) < (e.gest ? 4.2 : 4.8) && (e.gest || this.nav.sight(e.x, e.z, v.x, v.z)))) this.spring(s); } else this.fear = 0;
    this.roles(this.ents.filter(e => e.role === 'foe' && !e.gone && e.state === 'rush'));
  },
  // Taste E in den Clubs
  clubTalk(e) {
    if (e.falk) { const s = this.scene; if (s?.k === 'tisch' && !s.go && s.t > 3) { s.t = Math.max(s.t, s.dur - 3.6); s.i = 99; s.cut = 1; this.liked(8); this.ev('falkout'); } else this.ev('talk', { e, r: 'falk' }); return true; }
    if (e.state === 'spy') { e.known = 1; this.men[e.man].gone = 1; this.stats.prevented++; this.stats.spotted++; e.state = 'leave'; e.gest = null; const D = CLUBS[this.inside].door; e.gx = D.x; e.gz = D.z; this.ev('talk', { e, r: 'spy', fuse: e.man === 1 }); return true; }
    if (e.state === 'lot') { e.known = 1; this.ev('talk', { e, r: 'attack' }); if (e === this.chase) { this.chase = null; this.amb = 1; this.rush(e, 5); } else this.spring(e); return true; }
    if (e.role === 'civ' && e.aud === 'club') { if (!e.fixed) e.wait2 = 1.6; e.obs = 9; e.gemerkt = 0; if (e.staff || e.asked || e.club !== 'x') this.ev('talk', { e, r: 'civ' }); else { e.asked = 1; this.stats.false++; this.liked(-4); this.ev('talk', { e, r: 'false' }); } return true; } return false;
  },
  clubSpy(e, dt) { const s = this.t % 11, v = this.vip; e.look = s < 5 ? v : s < 7.5 ? { x: this.player.x, z: this.player.z } : null; e.gest = s > 8 ? 'm_idle_look_around_01' : 'm_idle_neutral_01'; this.steer(e, 0, 0, dt, 9); this.turn(e, e.man === 1 ? e.stand.yaw + (s < 5 ? -1.4 : 0) : yawTo(v.x - e.x, v.z - e.z), 3, dt); },
  // Neben den Boxen hört Sami dich nur aus der Nähe
  get noisy() { return !!this.inside && this.inside !== 2 && !this.black && this.cplan.prep !== 'funk' && dist(this.player, this.vip) > 3.2; },
};
export const club = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
