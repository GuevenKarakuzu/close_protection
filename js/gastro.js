// Regeln der Restaurant-Eröffnung: Rede, zwei Herren an Tisch fünf, ein Gespräch über fünf Runden und ein Angriff, dessen Härte davon abhängt.
// Wird in Walk eingemischt, reine Simulation ohne Rendering.
import { clamp, dist, yawTo } from './world.js'; import { BELL as B, SEATED, SPOTS, TABLES, SIT, WAITER, FRONT, TALK } from './gastromap.js'; import { valid, TRAPS, RUNDEN, ART, REAKT } from './gastroplan.js';
const SITZ = '_sit_chair_idle_neutral_01', RED = '_gestic_talk_neutral_01', IDLE = '_idle_neutral_01', NERV = 'm_idle_nervous_01', pose = o => ({ x: o.x, z: o.z }), OPP = { rg: 1, gr: 1 };
const CUE = {
  s: [['Studiert die Weinkarte', 'Hat schon zweimal Brot bestellt', 'Unauffällig'], ['Probiert das Risotto', 'Schließt dabei die Augen', 'Unauffällig'], ['Erzählt vom letzten Urlaub', 'Zeigt mit der Gabel', 'Unauffällig'], ['Schreibt etwas in ein Notizbuch', 'Kostet, notiert, kostet', 'Kommt von der Zeitung']],
  t: [['Stößt auf das neue Lokal an', 'Lobt die Lampen', 'Unauffällig'], ['Wartet auf einen freien Tisch', 'Schaut auf die Teller der anderen', 'Unauffällig']], b: [['Schaut in die offene Küche', 'Will das Rezept wissen', 'Unauffällig'], ['Wartet auf ein Glas Wein', 'Kennt Bellini von früher', 'Unauffällig']],
};
const EDGE = [[NERV, ['Schaut ständig zur Tür', 'Hat einen Tisch für zwei bestellt und sitzt allein', 'Wartet auf jemanden']], ['m_cell_phone_textmessage', ['Tippt auf dem Handy', 'Sucht einen Parkplatz für seine Eltern', 'Unauffällig']], ['m_idle_look_around_01', ['Sieht sich alles genau an', 'Zählt die Stühle, er hat sie geliefert', 'Unauffällig']]];
const DRITT = [['Hat den Mantel anbehalten', 'Nickt Rocco kurz zu', 'Verdächtig'], ['Isst nicht, trinkt nicht', 'Merkt sich, wer durch welche Tür geht', 'Verdächtig'], ['Hält ein volles Glas, seit ihr hier seid', 'Schaut immer wieder zu Tisch fünf', 'Verdächtig']];
const S = {
  // Rocco gehört zu Krug, ein dritter Mann steht unauffällig am Rand
  setupGastro(plan) {
    const R = this.R; this.gplan = valid(plan); this.men = [0, 1].map(i => ({ n: (this.nfoe + i) % 6, gone: 0, known: 0 })); this.nfoe += 2; this.art = R.pick(['r', 'z', 'g']); Object.assign(this.stats, { folk: 45, trust: 0, right: 0 }); this.nw = 0; this.inside = 0; this.late = 0; this.fear = 0; this.squad = []; this.real = { k: 'gastro', leg: this.legs.length - 1, f: 9 }; this.car = this.gplan.aus === 'hof' ? 'gastroH' : 'gastroV'; this.cutBand = 0;
    const C = { gastroV: [-25, 9.8], gastroH: [35, 49.3] }[this.car]; this.nav.put({ x0: C[0] - 2.45, x1: C[0] + 2.45, z0: C[1] - .95, z1: C[1] + .95, h: 1.5, tall: true }); this.crowdFront();
  },
  crowdFront() { FRONT.forEach(([x, z], i) => this.guest(x, z, { hall: 0, aud: 'fan', yaw: yawTo(9 - x, 11 - z), job: i % 3 ? IDLE : RED, front: 1, cue: [['Will als Erster hinein', 'Hat sich für heute schick gemacht', 'Unauffällig'], ['Kennt Bellini seit der Schulzeit', 'Hält die Hände in den Taschen, ihm ist kalt', 'Unauffällig'], ['Macht Bilder für die Zeitung', 'Fotografiert vor allem das Schild', 'Unauffällig']][i % 3] })); },
  gastroLeg() {
    const i = this.leg + 1; this.setLeg(i); const L = this.legs[i]; if (this.inside) this.stops = []; this.due = this.t + 1e3; this.fear = 0; this.squad = []; this.amb = this.struck ? 1 : 0; if (i === 2 && this.gplan.ort === 'buero') this.toOffice(); if (L.trap) { this.stops = []; if (!this.struck) this.gastroTrap(L.trap); } this.ev('leg');
  },
  gastroResume(i, keep) {
    if (keep) { keep.forEach((m, k) => Object.assign(this.men[k], m)); this.men.deal = keep.deal === 'platzt' ? 'offen' : keep.deal; if (keep.art) this.art = keep.art; } if (i < 3) this.men.deal = undefined; this.stats.deal = this.men.deal; const v = this.vip, p = this.player, L = this.legs[i], q = L.p[0]; this.stats.folk = 40; this.stats.resumed = 1; this.leg = i - 1; if (L.in) this.gastroIn(); else if (i) this.gastroOut(1); Object.assign(v, pose(q)); p.x = q.x + .9; p.z = q.z + .9; if (!this.nav.free(p.x, p.z)) Object.assign(p, pose(q)); this.gastroLeg(); p.yaw = v.yaw = yawTo(this.at(3).x - q.x, this.at(3).z - q.z);
  },
  // ---------- Türen ----------
  gastroGate() { this.scene.out ? this.gastroOut() : this.gastroIn(); },
  gastroIn() {
    const R = this.R, v = this.vip, p = this.player, D = B.door, deal = this.stats.deal; this.clear(); this.inside = 1; Object.assign(v, { ...pose(D), yaw: Math.PI, vx: 0, vz: 0, kx: 0, kz: 0, path: null }); Object.assign(p, { x: D.x - 1, z: D.z, yaw: Math.PI, vx: 0, vz: 0, kx: 0, kz: 0 });
    const chair = (t, s) => ({ x: TABLES[t].x + s * SIT, z: TABLES[t].z, yaw: s < 0 ? -Math.PI / 2 : Math.PI / 2 }), sit = (q, o) => this.guest(q.x, q.z, { yaw: q.yaw, fixed: 1, aud: 'club', job: SITZ, gest: SITZ, ...o }); SEATED.forEach(([t, s], i) => sit(chair(t, s), { cue: CUE.s[(i * 3 + 1) % 4] }));
    const E = [...EDGE], X = SPOTS.filter(q => q[2] === 'x'), w = this.men[1].gone || deal ? -1 : R() * X.length | 0, c = R() * 3 | 0; SPOTS.forEach(([x, z, k], i) => {
      const yaw = k === 'b' ? Math.PI : k === 't' ? i % 2 ? 2.3 : -.8 : yawTo(5 - x, 25 - z); if (k === 'x' && X[w]?.[0] === x) return void (this.dritt = this.ent('foe', x, z, { n: this.men[1].n, man: 1, state: 'spy', stand: { x, z, yaw }, yaw, trig: 0, cue: DRITT[c] })); const o = k === 'x' ? E.splice(R() * E.length | 0, 1)[0] : null; if (k === 'x' && !o) return; const job = o ? o[0] : i % 2 ? RED : IDLE; this.guest(x, z, { yaw, club: k, aud: 'club', job, cue: o ? o[1] : R.pick(CUE[k]) });
    });
    const crew = (x, z, yaw, o) => this.guest(x, z, { yaw, aud: 'club', staff: 1, ...o }); this.rosa = crew(5.6, 33.4, 0, { fixed: 1, model: 'Female_Adult_07', job: RED, gest: RED, cue: ['Steht in der offenen Küche', 'Schmeckt ab und schimpft dabei', 'Gehört zum Haus'] }); crew(1.4, 33.5, 0, { fixed: 1, model: 'Male_Adult_08', job: IDLE, gest: IDLE, cue: ['Schneidet Zwiebeln', 'Weint, aber nur deswegen', 'Gehört zum Haus'] }); this.kell = crew(...WAITER[0], 0, { model: 'Business_Male_02', job: IDLE, pace: 1.35, cue: ['Trägt Teller zu den Tischen', 'Weiß jede Bestellung auswendig', 'Gehört zum Haus'] }); this.kell.i = 0; this.kell.w = 4;
    if (!deal) { const T = TALK.tisch; this.krug = sit(T.krug, { model: 'Krug', krug: 1, cue: ART[this.art].cue }); this.rocco = this.ent('foe', T.rocco.x, T.rocco.z, { n: this.men[0].n, man: 0, rocco: 1, state: 'spy', stand: { ...T.rocco }, yaw: T.rocco.yaw, trig: 0, cue: ['Steht hinter dem Mann an Tisch fünf', 'Knackt mit den Fingern', 'Verdächtig'] }); if (this.leg === 1 && this.gplan.ort === 'buero') this.toOffice(1); } this.ev('inside', { n: 1 });
  },
  gastroOut(quiet) {
    const v = this.vip, p = this.player, q = this.legs.at(-1).p[0], f = this.gplan.aus === 'hof' ? Math.PI : 0; this.clear(); this.inside = 0; this.krug = this.rocco = this.dritt = this.rosa = this.kell = null; Object.assign(v, { ...pose(q), yaw: f, gest: null, path: null, vx: 0, vz: 0, y: 0 }); Object.assign(p, { x: q.x + Math.cos(f) * .9, z: q.z - Math.sin(f) * .9, yaw: f, vx: 0, vz: 0, kx: 0, kz: 0 }); this.cutBand = 1; for (let i = 0; i < 16; i++) this.addWalker(true); if (!quiet) this.ev('outside');
  },
  // Krug und Rocco ziehen ins Büro um
  toOffice(now) { const T = TALK.buero, k = this.krug, r = this.rocco; if (!k) return; if (now) { Object.assign(k, T.krug, { stand: { ...T.krug } }); Object.assign(r, T.rocco, { stand: { ...T.rocco } }); return; } Object.assign(k, { fixed: 0, job: null, gest: null, x: 2.4, z: 25.2, stand: { x: 16.9, z: 34.4, yaw: Math.PI / 2 }, pace: 1.7 }); r.stand = { ...T.rocco }; },
  // ---------- Szenen ----------
  bandStep(dt) {
    const s = this.scene, v = this.vip; s.t += dt; this.talkLines(); v.spd = 0; v.look = null; this.turn(v, s.t > 10.6 && s.t < 12.6 ? Math.PI : 0, 5, dt); v.gest = s.t < 10 && s.t % 5 < 3.6 ? RED : s.t > 12.8 && s.t < 16 ? 'm_cheer_01' : null; s.cheer = s.t > 9 && s.t < 10.6 || s.t > 12.4; for (const e of this.ents) if (e.front) e.job = s.cheer ? '_claphands_01' : IDLE;
    if (!this.cutBand && s.t > 12) { this.cutBand = 1; this.ev('band'); } if (s.t > s.dur) this.scene = { k: 'gate', t: 0, status: 'geht hinein', task: 'Hinein ins Bellini', sub: 'Die Gäste drängen nach' };
  },
  grussStep(dt) { this.chat(dt, this.rosa || { x: 5.6, z: 33.4 }, () => { this.scene = null; this.vip.fixed = 0; this.gastroLeg(); }); if (this.scene && this.gplan.prep === 'krug' && !this.scene.funk && this.scene.t > 11.6) { this.scene.funk = 1; this.ev('funk', { t: ART[this.art].funk }); } },
  // Das Gespräch: Krug redet, du hörst heraus, was er will, und wählst eine Antwort
  dealStep(dt) {
    const s = this.scene, v = this.vip, p = this.player, R = this.R, T = TALK[this.gplan.ort], k = this.krug, was = s.t; s.t += dt; v.spd = 0; v.look = k;
    if (was === 0) { Object.assign(k, T.krug, { fixed: 1, job: SITZ, gest: SITZ, spd: 0, stag: 0, mv: null, vx: 0, vz: 0, kx: 0, kz: 0, stand: { ...T.krug } }); Object.assign(s, { n: 0, heat: .3, trust: this.gplan.ort === 'buero' ? .5 : 0, ph: 'platz', w: 2.6, opts: null, left: 0 }); const [a, b] = R() < .5 ? [1, 2] : [2, 3]; s.plan = R() < .5 ? { auf: a, hinten: b } : { auf: b, hinten: a }; if (this.gplan.prep === 'marco') s.plan.auf = -1; this.ev('dealstart'); }
    const u = clamp(s.t / 1.5, 0, 1); v.x = s.x + (T.vip.x - s.x) * u; v.z = s.z + (T.vip.z - s.z) * u; if (u < 1) { v.spd = .8; this.turn(v, yawTo(T.vip.x - s.x, T.vip.z - s.z), 8, dt); return; } this.turn(v, T.vip.yaw, 9, dt); v.gest = s.auf ? null : SITZ; if (s.auf) v.gest = 'm_gestic_talk_angry_01';
    // Rocco schleicht hinter Bellini. Wer sich dazwischenstellt, schickt ihn zurück
    if (s.back) { const r = this.rocco; s.back.t -= dt; if (dist(p, r) < 1.35 && dist(r, T.rocco) > 1.2) this.roccoBack(); else if (s.back.t <= 0) { s.back = null; r.stand = { ...T.rocco }; this.warm(.17); this.ev('roccoHand'); } }
    if (s.auf) { s.auf.t -= dt; if (s.auf.t <= 0) { s.auf = null; this.warm(.2); this.ev('aufschlecht'); s.w = 2.2; } if (s.heat >= 1) return this.blow(); return; }
    if (s.heat >= 1) return this.blow(); s.w -= dt; if (s.ph === 'wahl') { s.left -= dt; s.heat = Math.min(.99, s.heat + dt * .006); if (s.left <= 0) { s.opts = null; this.warm(.15); this.ev('krug', { t: R.pick(REAKT.stumm), bad: 1 }); s.ph = 'nach'; s.w = 2.4; } return; } if (s.w > 0) return;
    if (s.ph === 'platz' || s.ph === 'nach') {
      if (s.ph === 'nach' && ++s.n >= RUNDEN.length) return this.closeDeal(); const Q = RUNDEN[s.n]; s.mood = R() < .5 ? this.art : R.pick(['r', 'z', 'g']); const t = s.line = Q.krug[s.mood]; this.ev('krug', { t }); s.ph = 'rede'; s.w = 1.6 + t.length * .035; if (s.plan.hinten === s.n) { s.back = { t: 9 }; this.rocco.stand = { ...T.back, yaw: yawTo(T.vip.x - T.back.x, T.vip.z - T.back.z) }; this.rocco.pace = 1.35; this.ev('roccoGeht'); }
    } else if (s.ph === 'rede') { if (s.plan.auf === s.n) { s.plan.auf = -1; s.auf = { t: 4.2 }; return this.ev('auf'); } const Q = RUNDEN[s.n], O = ['r', 'z', 'g'].map(a => ({ a, t: Q.du[a] })); for (let i = 2; i > 0; i--) { const j = R() * (i + 1) | 0; [O[i], O[j]] = [O[j], O[i]]; } if (Q.w && Q.w[0] === this.gplan.prep) O.push({ a: 'w', t: Q.w[1] }); s.opts = O; s.ph = 'wahl'; s.left = s.full = 13; this.ev('wahl'); }
    else if (s.ph === 'du') { const a = s.said, m = s.mood, good = a === 'w' || a === m, opp = OPP[a + m]; if (good) { s.trust += a === 'w' ? 1.5 : 1; s.heat = Math.max(0, s.heat - (a === 'w' ? .18 : .13)); this.stats.right++; } else this.warm(opp ? .2 : .11); this.ev('krug', { t: R.pick(good ? REAKT.gut : opp ? REAKT.schlecht : REAKT.lau), good, bad: !good && opp }); s.ph = 'nach'; s.w = 2.6; }
  },
  // Vor Publikum beherrscht sich Krug, dafür hören die Gäste jedes laute Wort
  warm(n) { const s = this.scene, b = this.gplan.ort === 'buero'; s.heat += n * (b ? 1.12 : .85); if (!b) this.liked(-3); },
  pick(i) { const s = this.scene; if (s?.k === 'wahl' || s?.k === 'kontrolle') return this.waehle(i); if (s?.k !== 'deal' || s.ph !== 'wahl' || !s.opts?.[i]) return false; if (dist(this.player, this.vip) > 5) { this.ev('far'); return false; } const o = s.opts[i]; s.said = o.a; s.opts = null; s.ph = 'du'; s.w = 1.1 + o.t.length * .035; this.ev('du', { t: o.t }); return true; },
  hush() { const s = this.scene; if (!s.auf) return; s.auf = null; s.w = .8; this.ev('aufgut'); },
  roccoBack() { const s = this.scene; s.back = null; this.rocco.stand = { ...TALK[this.gplan.ort].rocco }; s.trust += .25; this.ev('roccoBack'); },
  // Ergebnis: Einigung oder Abgang ohne Einigung. Beide gehen durch die Vordertür
  closeDeal() {
    const s = this.scene, v = this.vip, k = this.krug, r = this.rocco, ok = s.trust >= 3 && s.heat < .75; this.stats.deal = this.men.deal = ok ? 'gut' : 'offen'; this.men.art = this.art; this.stats.trust = s.trust; this.scene = null; const T = TALK[this.gplan.ort]; Object.assign(v, { fixed: 0, gest: null, ...pose(T.up) }); if (ok) { this.stats.calmed++; this.liked(20); } else this.liked(-8);
    const free = this.gplan.ort === 'buero' ? { x: 16.9, z: 34.6 } : { x: 2.4, z: 25.2 }; Object.assign(k, { fixed: 0, job: null, gest: null, ...free, stand: { x: 9, z: 16, yaw: 0 }, geht: 1, pace: 1.7 }); Object.assign(r, { stand: { x: 9.4, z: 16.2, yaw: 0 }, geht: 1, pace: 1.5, known: 0, obs: 0, cue: ok ? ['Hat Krug beim Hinausgehen nicht angesehen', 'Ballt die Fäuste in den Taschen', 'Sieht das anders als sein Chef'] : ['Geht rückwärts zur Tür', 'Zeigt mit zwei Fingern auf seine Augen', 'Verdächtig'] }); const d = this.dritt; if (d && !d.gone && d.state === 'spy') Object.assign(d, { stand: { x: 8.6, z: 16.3, yaw: 0 }, geht: 1, pace: 1.4 }); this.ev('deal', { ok }); this.gastroLeg();
  },
  // Das Gespräch platzt: Es geht im Lokal los
  blow() {
    const v = this.vip, k = this.krug, T = TALK[this.gplan.ort], L = [this.rocco, this.dritt].filter(e => e && !e.gone && e.state === 'spy'); this.stats.deal = this.men.deal = 'platzt'; this.men.art = this.art; this.scene = null; Object.assign(v, { fixed: 0, gest: null, ...pose(T.up) }); this.stats.brawls++; this.liked(-15); for (const e of L) { e.stand = null; e.geht = 0; } this.ev('blow'); this.rush(L[0]); for (const e of L.slice(1)) Object.assign(e, { state: 'rush', wind: .6, duel: 0, gest: null }); k.cue = ['Rührt sich nicht vom Stuhl', 'Sieht zu, als wäre es Theater', 'Krug']; this.gastroLeg(); this.amb = 1;
  },
  // ---------- Draußen ----------
  gastroTrap(k) {
    const M = [0, this.stats.deal === 'gut' ? -1 : 1].filter(i => i >= 0 && !(i && this.men[1].gone)), g = this.legs[this.leg].p[0]; M.forEach((i, j) => { const t = TRAPS[k][j]; this.squad.push(this.ent('foe', t.x, t.z, { n: this.men[i].n, state: 'lot', man: i, rocco: !i, trig: 0, known: this.men[i].known, yaw: yawTo(g.x - t.x, g.z - t.z), crouch: 0, gest: t.up ? NERV : 'm_idle_angry_01', cue: t.up ? ['Raucht, ohne zu ziehen', 'Schaut nur auf die Tür des Restaurants', 'Verdächtig'] : ['Steht dicht an der Hauswand', 'Das ist Rocco', 'Verdächtig'] })); });
  },
  gastroStep(dt) {
    const v = this.vip, p = this.player, Q = this.squad, last = this.leg === this.legs.length - 1; for (const e of this.ents) if (e.man != null && e.known && (e.geht || e.state === 'lot')) this.men[e.man].known = 1;
    if (this.inside) { for (const e of this.ents) if (e.geht && dist(e, B.door) < 1.1) e.gone = 1; const w = this.kell; if (w && !w.wait2) { if (this.alarm) w.gest = null; else if (dist(w, w.stand) < .6 && (w.w -= dt) < 0) { w.w = this.R.range(2, 5); w.i = (w.i + 1 + (this.R() * 4 | 0)) % WAITER.length; const [x, z] = WAITER[w.i]; w.stand = { x, z, yaw: yawTo(9 - x, 24 - z) }; } } this.fear = this.scene?.k === 'deal' ? .25 + this.scene.heat * .6 : 0; }
    else if (last && Q.length && !this.amb) { const L = Q.filter(e => e.state === 'lot' && !e.gone), d = Math.min(99, ...L.map(e => dist(e, v))); this.fear = L.length ? clamp(1.25 - d / 26, .2, .95) : 0; const s = L.find(e => dist(e, p) < 2) || null; if (s || L.length && this.len - this.prog < 7 || L.some(e => dist(e, v) < 4.9 && this.nav.sight(e.x, e.z, v.x, v.z))) this.spring(s); } else if (!this.inside) this.fear = 0;
    const L = this.ents.filter(e => e.role === 'foe' && !e.gone && e.state === 'rush'); this.roles(L); if (this.stats.deal === 'gut' && last && this.struck && !this.fin && !L.length && !this.alarm) { this.fin = 1; this.ev('krugend'); }
  },
  gastroTalk(e) {
    if (e.krug) { this.ev('talk', { e, r: 'krug' }); return true; } if (e.state === 'lot') { e.known = 1; this.ev('talk', { e, r: 'attack' }); this.spring(e); return true; }
    if (e.rocco && e.state === 'spy') { if (this.scene?.back) this.roccoBack(); else this.ev('talk', { e, r: 'rocco' }); return true; }
    if (e.state === 'spy') { e.known = 1; this.men[1].gone = 1; this.stats.prevented++; this.stats.spotted++; e.state = 'leave'; e.gest = null; e.stand = null; e.gx = B.door.x; e.gz = B.door.z; this.ev('talk', { e, r: 'spy' }); return true; }
    if (e.role === 'civ' && e.aud) { if (!e.fixed) e.wait2 = 1.6; e.obs = 9; e.gemerkt = 0; if (e.club !== 'x' || e.asked) this.ev('talk', { e, r: 'civ' }); else { e.asked = 1; this.stats.false++; this.liked(-4); this.ev('talk', { e, r: 'false' }); } return true; } return false;
  },
  gastroSpy(e, dt) {
    const v = this.vip, S = e.stand, s = this.t % 11; e.look = s < 6 ? v : s < 8 ? { x: this.player.x, z: this.player.z } : null; if (dist(e, S) > .5) { e.gest = null; return void this.go(e, S.x, S.z, e.pace || 1.4, dt, .35, 6); } this.steer(e, 0, 0, dt, 9); e.gest = e.rocco ? s > 7 ? 'm_idle_angry_01' : 'm_idle_neutral_01' : s > 8 ? 'm_idle_look_around_01' : 'm_idle_neutral_01'; this.turn(e, e.rocco ? S.yaw : yawTo(v.x - e.x, v.z - e.z), 4, dt);
  },
};
export const gastro = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
