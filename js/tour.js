// Regeln der Einkaufstour: Halte vor Läden, Wartende, aufdringliche Fans und der Stalker, den man wiedererkennen muss.
// Wird in Walk eingemischt, reine Simulation ohne Rendering.
import { clamp, dist, yawTo } from './world.js';
const PHONE = 'm_cell_phone_textmessage', LOOK = 'm_idle_look_around_01';
// Harmlose Wartende: Modell, Haltung und was man ihnen ansieht. „bags“ kommt an zwei Halten vor und ist trotzdem harmlos
export const BYS = {
  wait: { model: 'Male_Adult_02', gest: 'm_idle_nervous_01', cues: ['Schaut ständig auf die Uhr', 'Hat Blumen bestellt und wartet'] },
  phone: { model: 'Male_Adult_03', gest: PHONE, cues: ['Tippt eine Nachricht', 'Beachtet Lena nicht'] },
  look: { model: 'Male_Adult_08', gest: LOOK, cues: ['Vergleicht die Hausnummern', 'Sucht eine Adresse'] },
  photo: { model: 'Female_Adult_14', gest: 'f_take_picture', cues: ['Fotografiert die alten Häuser', 'Lena ist nicht im Bild'] },
  rest: { model: 'Female_Adult_06', gest: '_idle_neutral_01', cues: ['Macht eine kurze Pause', 'Schaut den Tauben zu'] },
  call: { model: 'Business_Male_06', gest: 'm_cell_phone_talk_01', cues: ['Telefoniert mit dem Büro', 'Beachtet euch nicht'] },
  bags: { model: 'Female_Adult_04', gest: '_idle_neutral_01', bags: 2, cues: ['Trägt zwei volle Einkaufstüten', 'Interessiert sich nur für Schaufenster'] },
};
const S = {
  // Alle Plätze werden zu Beginn verteilt, damit nie jemand vor deinen Augen erscheint
  setupTour() {
    const R = this.R; this.posts = this.legs.map(L => { const P = (L.posts || []).map(([x, z]) => ({ x, z })), f = L.face || L.scene?.door; for (let i = P.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; } for (const p of P) if (f) p.yaw = yawTo(f.x - p.x, f.z - p.z); return P; });
    this.legs.forEach((L, i) => (L.bys || []).forEach((k, j) => { if (k === 'bags' && i !== this.legs.findIndex(l => l.bys?.includes('bags'))) return; const q = this.posts[i][j + 1]; if (q) this.ent('civ', q.x, q.z, { bys: k, state: 'walk', pace: 1.2, model: BYS[k].model, bags: BYS[k].bags, stand: q, yaw: q.yaw, seen: {} }); }));
    const q = this.posts[0][0]; this.stalker = this.ent('foe', q.x, q.z, { n: this.nfoe, state: 'lurk', yaw: q.yaw, trig: 5, seen: {}, act: null, idle: 0, tail: 16 }); this.stats.folk = 35;
    // Zwei Männer kommen in Frage. Mal ist der Verfolger selbst der Angreifer, mal nur bezahlt, und der mit den Blumen meint es ernst
    this.twist = R() < .5; if (this.twist) { this.flower = this.ents.find(e => e.bys === 'wait'); this.flower.two = 1; }
  },
  // Wo steht jemand gerade? An einem der Halte oder unterwegs. Entscheidend ist sein Platz, nicht deiner
  where(e) { const i = this.posts.findIndex(P => P.some(q => dist(q, e) < 2.6)); return i < 0 ? ['w', ''] : [i + 'h', this.legs[i].at]; },
  times(e) { return Object.keys(e.seen || {}).length; },
  // Person wurde fertig gelesen. Wer an zwei Orten auftaucht, fällt auf
  observe(e) {
    if (!e.seen) return; const [k, t] = this.where(e); if (k in e.seen) return; this.recall(e); e.seen[k] = t; if (e.state !== 'lurk' && !(e.two && this.times(e) > 1)) return;
    if (this.times(e) === 1) this.ev('face', { e }); else if (!e.known) { e.known = 1; this.stats.spotted++; this.ev('again', { e }); }
  },
  // An welchem anderen Ort wurde er zuletzt gelesen? Wechselt er den Platz, beginnt das Lesen von vorn
  recall(e) { const [k] = this.where(e); if (e.pk !== k) { e.pk = k; e.obs = 0; } e.last = Object.entries(e.seen).filter(o => o[0] !== k).at(-1)?.[1] ?? null; },
  nextLeg() {
    const old = this.leg, i = old + 1; for (const e of this.ents) if (e.bys && e.stand && this.posts[old].includes(e.stand)) { if (e.two) { if (old === 1) { e.stand = this.posts[3][3]; e.pace = 1.6; e.prop = 'flowers'; } continue; } const n = e.bys === 'bags' ? this.legs.findIndex((l, j) => j > old && l.bys?.includes('bags')) : -1; if (n > 0) { const j = this.legs[n].bys.indexOf('bags') + 1; e.stand = this.posts[n][j]; e.pace = 1.45; } else this.release(e); }
    this.setLeg(i); this.will = i === this.legs.length - 1 && !this.twist && !this.struck; this.ev('leg');
  },
  tourResume(i) {
    const v = this.vip, p = this.player, a = this.legs[i - 1], g = a.end; v.x = g.x; v.z = g.z; p.x = g.x + (a.scene?.door ? 1.6 : -1.4); p.z = g.z - .6; p.yaw = v.yaw = this.m.yaw; for (let k = 0; k < i; k++) for (const e of this.ents) if (e.bys && e.stand && !e.two && this.posts[k].includes(e.stand)) this.release(e); const f = this.flower; if (f && i > 1) { const q = this.posts[3][3]; f.stand = q; f.x = q.x; f.z = q.z; f.prop = 'flowers'; f.seen = { '1h': this.legs[1].at }; }
    const s = this.stalker, q = this.posts[i - 1][0]; s.x = q.x; s.z = q.z; s.seen = { [i - 1 + 'h']: a.at }; v.bags = Math.min(3, i); this.stats.folk = 40; this.stats.resumed = 1; this.leg = i - 1; this.nextLeg();
  },
  // ---------- Halte ----------
  startStop() {
    const v = this.vip, L = this.legs[this.leg]; if (this.meet) this.cut(); for (const e of this.ents) if (e.fan) this.bye(e); this.scene = { ...L.scene, t: 0, x: v.x, z: v.z, i: 0, fans: 0 }; v.fixed = 1; v.vx = v.vz = v.kx = v.kz = 0; this.cmd = 'free'; this.ev('stop', { s: L.scene.k }); this.ev('order', { cmd: 'free', quiet: 1 });
  },
  stopStep(dt) {
    if (this[this.scene.k + 'Step']) return this[this.scene.k + 'Step'](dt);
    const s = this.scene, v = this.vip, L = this.legs[this.leg]; s.t += dt; v.look = null; v.gest = null; v.crouch = 0; while (s.say?.[s.i] && s.t >= s.say[s.i][0]) this.ev('say', { t: s.say[s.i++] });
    const seat = s.k === 'cafe', reel = s.reel || 0, T = s.door || s.seat, go = (ax, az, bx, bz, k) => { v.x = ax + (bx - ax) * k; v.z = az + (bz - az) * k; };
    // Filmt sich erst vor dem Laden. Das lockt Leute an, die keinen Abstand halten
    if (s.t < reel) { v.spd = 0; this.turn(v, yawTo(T.nx || 0, T.nz || 0), 6, dt); v.gest = s.t % 6 < 3.4 ? '_take_picture' : 'f_gestic_talk_neutral_01'; if (s.fans < 2 && s.t > 3 + s.fans * 6.5) { s.fans++; this.callFan('pushy'); } return; }
    const t = s.t - reel, inn = seat ? 2.2 : 1.7, out = inn + s.dur, tx = seat ? T.x : T.x - T.nx * .75, tz = seat ? T.z : T.z - T.nz * .75;
    if (!s.quiet) { s.quiet = 1; if (this.meet) this.bye(this.meet); for (const e of this.ents) if (e.fan) this.bye(e); }
    if (t < inn) { go(s.x, s.z, tx, tz, t / inn); v.spd = 1.1; this.turn(v, yawTo(tx - s.x, tz - s.z), 9, dt); return; }
    if (t < out) { v.spd = 0; v.inside = !seat; go(tx, tz, tx, tz, 1); if (seat) { v.yaw = T.yaw; v.gest = '_sit_chair_idle_neutral_01'; } return; }
    if (v.inside) { v.inside = false; if (this.m.tour) { v.bags = Math.min(3, (v.bags || 0) + 1); this.liked(6); this.ev('bag'); } } const k = Math.min(1, (t - out) / inn); go(tx, tz, L.end.x, L.end.z, k); v.spd = 1.1; this.turn(v, yawTo(L.end.x - tx, L.end.z - tz), 9, dt); if (k >= 1) { this.scene = null; v.fixed = 0; this.m.site ? this.siteLeg() : this.m.night ? this.nightLeg() : this.nextLeg(); }
  },
  // ---------- Stalker ----------
  // Beim Halt steht er am Rand, dazwischen folgt er mit Abstand. Allein gelassen wird sie sofort zum Ziel
  lurkStep(e, dt) {
    const v = this.vip, p = this.player, d = dist(e, v), last = this.leg === this.legs.length - 1, near = this.scene || this.len - this.prog < 13, q = !last && near ? this.posts[this.leg][0] : null; e.gest = null; e.look = null;
    if (!this.scene && this.leg) { const alone = dist(p, v) > 13 && d < 26 && this.cmd === 'free'; this.lone = alone ? (this.lone || 0) + dt : 0; if (this.lone > 5 && !this.struck && !this.coming || last && this.will && this.prog > this.len * this.m.strike) return this.strikeNow(e); }
    if (q) { if (dist(e, q) > .5) { this.go(e, q.x, q.z, 1.65, dt, .35, 6); return; } this.steer(e, 0, 0, dt, 9); this.turn(e, q.yaw, 5, dt); }
    else { const s = this.prog - e.tail, c = s > 0 ? this.at(s) : null; if (c && d > e.tail - 3 && dist(e, c) > 1.2 && this.nav.free(c.x, c.z)) { this.go(e, c.x, c.z, clamp(1 + (dist(e, c) - 1) * .25, 1, 2.1), dt, .8, 5); return; } this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 3, dt); }
    e.idle += dt; if (e.idle % 9 < 5.5) e.gest = PHONE; else { e.look = v; e.gest = 'm_idle_neutral_01'; }
  },
  strikeNow(e) { if (this.flower) { this.flower.two = 0; this.flower = null; this.twist = false; } this.stalker = null; this.coming = 1; e.state = 'stalk'; e.hurry = 1; e.gest = null; this.ev('strike'); },
  // Ansprechen: Mit zwei Sichtungen ist er überführt, vorher redet er sich heraus
  confront(e) {
    if (e.two) { this.observe(e); if (this.times(e) < 2) { e.wait2 = 1.8; return this.ev('talk', { e, r: 'shrug' }); } e.known = 1; this.ev('talk', { e, r: 'flowers' }); return this.unmask(e, 6); }
    if (e.bys) { e.wait2 = 1.8; this.stats.false++; this.liked(-8); return this.ev('talk', { e, r: 'false' }); }
    this.observe(e); if (this.times(e) > 1) { e.known = 1; this.stats.prevented++; this.stalker = null; if (this.struck) { this.leave(e); return this.ev('talk', { e, r: 'gone2' }); }
      if (!this.twist) { this.ev('talk', { e, r: 'cornered' }); return this.rush(e, 6); } this.flower.seen['1h'] ??= this.legs[1].at; this.told = 1; this.leave(e); return this.ev('talk', { e, r: 'caught' }); }
    e.tail = 22; this.ev('talk', { e, r: 'shrug' });
  },
  // Der Mann mit den Blumen lässt die Maske fallen
  unmask(e, duel) { Object.assign(e, { role: 'foe', bys: null, two: 0, prop: null, stand: null, n: 0, hits: 0, path: null, trig: 5 }); this.flower = null; this.rush(e, duel); },
  // Letzte Etappe: Er geht Lena mit dem Strauß nach
  flowers() {
    const e = this.flower; if (dist(e, this.vip) > 34) { const q = this.hide(-24, -13) || this.hide(16, 40); if (q) { e.x = q.x; e.z = q.z; } } Object.assign(e, { lage: 1, role: 'foe', state: 'lage', stand: null, bys: null, two: 0, n: 0, path: null, trig: 5, prop: 'flowers', obs: 0, cue: ['Kommt mit einem Strauß auf Lena zu', this.told || e.known || e.seen['1h'] ? 'Stand schon beim Goldschmied' : 'Lächelt nicht', 'Verdächtig'] });
    this.flower = null; this.lage = { k: 'gift', real: 1, t: 0, on: 0, F: [e], e }; this.ev('flowers', { e });
  },
};
export const tour = W => Object.assign(W.prototype, S);
