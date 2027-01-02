// Lagen: kleine Situationen unterwegs, die eine Entscheidung verlangen. Fast alle sind harmlos.
// Der Angriff eines Auftrags tarnt sich als eine davon, der Unterschied steckt im Detail. Wird in Walk eingemischt, ohne Rendering.
import { clamp, dist, yawTo, angDiff, NODES, ADJ } from './world.js';
const PHONE = '_cell_phone_textmessage', near = (a, b, d) => dist(a, b) < d;
// ask: steht oben im Bild. cue: [harmlos, echt]. T: Anspannung, bei harmlosen Lagen genauso hoch wie bei echten
export const LAGEN = {
  runner: { T: 1, ask: ['Jemand rennt auf euch zu', 'Stell dich dazwischen oder lass ihn vorbei'], cue: [['Rennt genau auf euch zu', 'Winkt dem Bus am Ring', 'Will nur vorbei'], ['Rennt genau auf euch zu', 'Hat nur Augen für {n}', 'Verdächtig']], ok: 'Er wollte nur zum Bus. Du standest richtig', bad: 'Nur ein Fahrgast. Aber du standest nicht dazwischen' },
  gift: { T: .7, ask: ['Jemand bringt {n} etwas', 'Ansehen, abweisen oder geschehen lassen'], cue: [['Trägt eine Tüte auf {n} zu', 'Hält sie offen hin', 'Aufgeregt, aber harmlos'], ['Trägt eine Tüte auf {n} zu', 'Eine Hand bleibt in der Tüte', 'Verdächtig']], ok: 'Geschenk freundlich abgelehnt', bad: 'Ungeprüft angenommen. Das hätte alles sein können' },
  way: { T: .35, ask: ['Jemand fragt dich nach dem Weg', 'Antworten kostet Zeit, {n} geht weiter'], cue: [['Hat sich verlaufen', 'Sucht das Rathaus', 'Harmlos'], ['Hat sich verlaufen', 'Schaut an dir vorbei zu {n}', 'Will dich ablenken']], ok: 'Kurz geantwortet, {n} im Blick behalten', bad: '{n} war zu lange allein' },
  shadow: { T: .8, ask: ['Jemand bleibt hinter euch', 'Lass {n} kurz halten und sieh, was er tut'], cue: [['Geht euch seit einer Weile nach', 'Hat den Hausschlüssel schon in der Hand', 'Wohnt hier']], ok: 'Er wohnt nur hier. Gut, dass du es weißt', bad: 'Er ging lange hinter euch. Du hast es nie geprüft' },
  hand: { T: .9, ask: ['Ein Fan kommt, und jemand starrt herüber', 'Du kannst nicht beide gleichzeitig ansehen'], cue: [['Lässt {n} nicht aus den Augen', 'Sucht in der Jacke sein Handy', 'Harmlos'], ['Lässt {n} nicht aus den Augen', 'Die Hand bleibt in der Jacke', 'Verdächtig']], ok: 'Er wollte nur ein Bild. Du warst da', bad: 'Er wollte nur ein Bild. Gesehen hast du ihn nicht' },
  bag: { T: .7, ask: ['Ein Rucksack steht allein', 'Prüfen oder {n} in weitem Bogen vorbeiführen'], ok: 'Schulbücher und ein Pausenbrot. Harmlos', wide: 'Weiter Bogen. Sicher ist sicher', bad: 'Direkt daran vorbei, ohne hinzusehen' },
  msg: { T: 1, ask: ['Wer beobachtet {n}?', 'Sieh dir die Leute ringsum an'], ok: 'Niemand Auffälliges. {n} beruhigt sich', bad: 'Du hast dich kaum umgesehen. {n} bleibt nervös' },
  group: { T: .4, ask: ['Eine Gruppe kommt euch entgegen', 'Bleib dicht bei {n}'], cue: [['Feiert Junggesellenabschied', 'Hat nur die eigene Runde im Kopf', 'Laut, aber harmlos']], ok: 'Durch die Gruppe, ohne {n} zu verlieren', bad: 'Die Gruppe hat euch getrennt' },
  glass: { T: 1, ask: ['Da ist etwas zersprungen', 'Bleib bei {n}, es könnte ablenken'], ok: 'Nur eine Flasche. Du bist geblieben', bad: 'Nur eine Flasche. Aber {n} stand allein' },
  van: { T: .8, ask: ['Ein Lieferwagen verengt den Weg', 'Warten, durchdrängen oder erst dahinter nachsehen'], ok: 'Hinter dem Wagen war niemand. Jetzt weißt du es', wait: 'Gewartet, bis der Weg frei war', bad: 'Blind am Wagen vorbei. Das ging gut, diesmal' },
  load: { T: .7 }, loader: { T: .7 },
};
// Was auf dem Handy des Spähers steht: verrät die Tarnung des Angriffs, nicht das Gesicht
const TIP = { runner: 'Ich komme von hinten, im Laufschritt.', gift: 'Ich bringe ihm ein Geschenk.', way: 'Du fragst den Aufpasser nach dem Weg, ich mache den Rest.', hand: 'Ich stehe am Rand. Hand in der Jacke.', van: 'Ich warte hinter dem Lieferwagen.' };
const S = {
  setupLagen() {
    const R = this.R, m = this.m, mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; } return L; }; this.lage = null; this.tense = 0; this.due = 14 + R() * 6; this.things = []; this.struck = 0;
    this.real = { k: m.tour ? 'gift' : R.pick(m.site ? ['runner', 'gift', 'way', 'hand'] : ['runner', 'gift', 'way', 'hand', 'van']), leg: this.legs.length - 1, f: R.range(...m.real) }; this.deck = mix(['runner', 'gift', 'way', 'shadow', 'hand', 'bag', 'msg', 'group', 'glass', ...(m.site ? ['load'] : [])]).slice(0, m.lagen);
    // Der Lieferwagen steht von Anfang an da und verengt die Gasse wirklich
    this.nav.wipe(); const V = m.van; if (V && (this.real.k === 'van' || R() < .5)) { const c = Math.abs(Math.sin(V.rot)) > .5, r = this.van = { k: 'van', ...V, hw: c ? 2.75 : 1, hd: c ? 1 : 2.75 }; this.things.push(r); this.nav.put({ x0: r.x - r.hw, x1: r.x + r.hw, z0: r.z - r.hd, z1: r.z + r.hd, h: 2.3, tall: true }); r.man = this.ent('civ', V.man[0], V.man[1], { state: 'walk', pace: 1.1, model: 'Male_Adult_08', job: 'm_cell_phone_talk_01', cue: ['Fährt den Lieferwagen', 'Telefoniert mit dem Laden', 'Unauffällig'], stand: { x: V.man[0], z: V.man[1], yaw: V.man[2] }, yaw: V.man[2] }); }
  },
  // Texte einer Lage: Ein Auftrag darf eigene Worte mitbringen
  info(k) { return { ...LAGEN[k], ...this.m.own?.[k] }; },
  // Verborgener Platz am Weg: außer Sicht, hinter der Kamera oder weit genug weg
  hide(a, b, loose) {
    const p = this.player, v = this.vip; for (let k = 0; k < 50; k++) { const s = this.prog + this.R.range(a, b); if (s < 0 || s > this.len) continue; const c = this.at(s), x = c.x + this.R.range(-3.2, 3.2), z = c.z + this.R.range(-3.2, 3.2), d = Math.hypot(x - p.x, z - p.z); if (d < 9 || Math.hypot(x - v.x, z - v.z) < 9 || !this.nav.free(x, z) || !this.nav.walkLine(c.x, c.z, x, z)) continue; if (loose || d > 31 || !this.nav.sight(p.x, p.z, x, z) || d > 13 && Math.abs(angDiff(yawTo(x - p.x, z - p.z), this.cam ?? p.yaw)) > 1.3) return { x, z }; } return null;
  },
  // Darsteller: harmlos bekommt möglichst einen Passanten, der ohnehin da ist
  cast(k, real, a, b, o = {}) {
    let e = null; if (!real && !o.fresh) { const c = this.at(clamp(this.prog + (a + b) / 2, 0, this.len)); e = this.ents.filter(e => e.role === 'civ' && e.state === 'walk' && !!e.site === !!this.m.site && !e.exit && !e.crew && !e.fan && !e.stand && !e.lage && !e.wait && !e.fixed && !e.stag && near(e, c, Math.abs(b - a) / 2 + 2) && dist(e, this.vip) > 9).sort((x, y) => dist(x, c) - dist(y, c))[0]; }
    if (!e) { const q = this.hide(a, b, o.loose); if (!q) return null; const W = this.suspect; e = real ? this.ent('foe', q.x, q.z, { n: W?.back ? W.n : ++this.nfoe, known: W?.back && W.known, ...this.look(W?.back) }) : this.m.site ? this.worker(q.x, q.z) : this.ent('civ', q.x, q.z, { state: 'walk' }); e.yaw = yawTo(this.vip.x - q.x, this.vip.z - q.z); }
    if (e.spot != null) { this.taken.delete(e.spot); e.spot = null; } Object.assign(e, { lage: 1, obs: 0, trig: 5, path: null, pt: 0, gest: null }); if (real) e.state = 'lage'; const c = this.info(k).cue; if (c) e.cue = (c[real ? 1 : 0] || c[0]).map(t => t.replace('{n}', this.name)); return e;
  },
  get name() { return this.m?.name || 'Frau Sommer'; },
  // Fremde auf der Baustelle tragen Arbeitskleidung, die sonst keiner trägt
  look(back) { return this.m.site ? { model: this.fm[back ? 0 : 1], hat: this.hat } : {}; },
  begin(k, real) {
    const L = { k, real, t: 0, on: 0, F: [] }, Z = this.m.site ? .72 : 1, add = (k, r, a, b, o) => { const e = this.cast(k, r, a * Z, b * Z, o); if (e) L.F.push(e); return e; }, far = real === 2; let e = 1;
    if (k === 'runner') e = add(k, real, -30, -15, { loose: far }); else if (k === 'gift') { e = add(k, real, 14, 40, { loose: far }); if (e) this.m.site ? e.prop = 'board' : e.bags = 1; } else if (k === 'shadow') e = add(k, 0, -24, -12); else if (k === 'hand') { e = add(k, real, 17, 36, { loose: far }); if (e) { const c = this.at(this.prog + 20), d = this.at(this.prog + 21); let q = null; for (const o of [2.6, -2.6, 1.9, -1.9, 1.3, -1.3]) { const x = c.x - (d.z - c.z) * o, z = c.z + (d.x - c.x) * o; if (this.nav.free(x, z)) { q = { x, z }; break; } } L.q = q || { x: e.x, z: e.z }; } }
    else if (k === 'way') { e = add(k, 0, 10, 34, { loose: far }); if (e && real) { e.cue = this.info('way').cue[1].map(t => t.replace('{n}', this.name)); if (!(L.foe = this.cast('runner', real, -30 * Z, -14 * Z, { loose: far }))) { this.walkOff(e); return false; } L.foe.cue = [`Kommt von hinten näher`, `Hat nur Augen für ${this.name}`, 'Verdächtig']; L.F.push(L.foe); } }
    else if (k === 'group') { const q = this.m.site ? this.hide(15, 30) : this.hide(28, 42) || this.hide(20, 42); if (!q) return false; for (let i = 0; i < 5; i++) { const x = q.x + (i % 2) * .8, z = q.z + (i - 2) * .75, o = this.nav.free(x, z) ? { x, z } : q, A = { lage: 1, off: (i % 3 - 1) * .8, lag: i * .5, cue: this.info('group').cue[0] }, c = this.m.site ? this.worker(o.x + i * .02, o.z, A) : this.ent('civ', o.x + i * .02, o.z, { state: 'walk', ...A }); L.F.push(c); } }
    else if (k === 'bag') { const s = this.prog + 24 * Z * Z, c = this.at(s), d = this.at(s + 1); if (s + 8 * Z > this.len) return false; let q = null; for (const o of [2.7, -2.7, 2.1, -2.1]) { const x = c.x - (d.z - c.z) * o, z = c.z + (d.x - c.x) * o; if (this.nav.free(x, z) && this.nav.walkLine(c.x, c.z, x, z)) { q = { x, z }; break; } } if (!q) return false; L.o = { k: 'bag', ...q, rot: this.R() * 6, s }; if (this.m.site) L.o.look = 'gas'; this.things.push(L.o); }
    else if (k === 'glass') { const v = this.vip, c = this.hide(-22, -12) || this.at(Math.max(0, this.prog - 14)); L.x = c.x; L.z = c.z; if (near(c, v, 5)) return false; }
    else if (k === 'load') { if (!this.beginLoad(L)) return false; } else if (k === 'loader') { if (!this.beginLoader(L)) return false; }
    else if (k === 'van') { const r = this.van; r.done = 1; L.s = r.s; if (real) { const q = { x: r.out[0], z: r.out[1] }, W = this.suspect; e = this.ent('foe', q.x, q.z, { n: W?.back ? W.n : ++this.nfoe, known: W?.back && W.known, state: 'lage', lage: 1, trig: 5, yaw: yawTo(this.vip.x - q.x, this.vip.z - q.z), cue: ['Steht dicht hinter dem Lieferwagen', 'Trägt keine Firmenkleidung', 'Verdächtig'] }); L.F.push(e); } }
    if (!e) return false; L.e = k === 'van' && !real ? null : L.F[0] || null; this.lage = L; if (L.F.length) this.show(L, k === 'way' || k === 'gift' || k === 'hand' || k === 'group' ? 0 : 1); else this.show(L, k === 'bag' ? 0 : 1); return true;
  },
  // Erst wenn die Lage spürbar wird, steht sie oben im Bild
  show(L, on) { if (!on || L.on) return; L.on = 1; L.t0 = this.t; this.ev('lage', { l: L.k, e: L.e, x: L.x ?? L.e?.x, z: L.z ?? L.e?.z }); },
  solve(ok, t) { const L = this.lage; if (!L) return; this.stats.lagen++; if (ok) this.stats.solved++; this.liked(ok ? 4 : -5); this.ev('solved', { ok, l: L.k, e: L.e, t: (t || this.info(L.k)[ok ? 'ok' : 'bad']).replace('{n}', this.name) }); this.closeLage(); },
  closeLage() { const L = this.lage; if (!L) return; this.lage = null; for (const e of L.F) { if (e.role === 'civ') this.walkOff(e); else e.lage = 0; } this.due = this.t + (this.m.site ? this.R.range(4, 8) : this.R.range(9, 17)); },
  // Zurück in den Alltag: zum nächsten Knoten und weiter
  walkOff(e) { if (e.site) return this.backToWork(e); const n = Object.keys(NODES).sort((a, b) => Math.hypot(NODES[a][0] - e.x, NODES[a][1] - e.z) - Math.hypot(NODES[b][0] - e.x, NODES[b][1] - e.z))[0]; Object.assign(e, { lage: 0, cue: null, gest: null, stand: null, path: null, obs: 0, from: n, to: this.R.pick(ADJ[n]).to, pace: e.bags ? 1.2 : clamp(e.pace || 1.1, .9, 1.3) }); this.aim(e); },
  // Der eine Angriff. Wer ihn vorher erkannt hat, ist im Vorteil
  rush(e, duel = 0) { if (e.state === 'rush') return; e.state = 'rush'; e.gest = null; e.stand = null; e.bags = e.bags ? 0 : e.bags; if (e.prop === 'board') e.prop = null; e.lage = 0; e.duel = duel; e.wind = .5; this.stats.fights++; this.struck = 1; if (e.known || e.gemerkt) this.stats.ready++; const L = this.lage; if (L) { this.stats.lagen++; if (e.known || e.gemerkt) this.stats.solved++; this.closeLage(); } this.ev('alarm', { x: e.x, z: e.z, known: !!(e.known || e.gemerkt), e }); },
  tip() { return (this.m.tips || TIP)[this.real.k]; },
  // Bei jedem Schritt: nächste Lage ansetzen, laufende beurteilen, Anspannung nachführen
  lageStep(dt) {
    const v = this.vip, p = this.player, L = this.lage, X = this.real; if (this.m.night && (this.inside || this.leg === X.leg || this.alt && this.squad.length)) { if (L) this.closeLage(); this.tense += ((this.scene || this.alarm ? 0 : this.fear) - this.tense) * (1 - Math.exp(-1.6 * dt)); return; } let T = 0; if (this.van && this.van.s == null && this.leg === this.van.leg) { let b = 1e9; for (let s = 0; s < this.len; s++) { const d = dist(this.at(s), this.van); if (d < b) { b = d; this.van.s = s; } } }
    if (L) T = L.on ? LAGEN[L.k].T : LAGEN[L.k].T * .4; else if (this.t < (this.ghost || 0)) T = .8; else if (this.stalker?.known && this.stalker.state === 'lurk' && near(this.stalker, v, 16)) T = .5; if (this.hot?.rage) T = .9; if (this.scene || this.alarm) T = 0; const min = this.m.site ? 15 : 30; this.tense += (T - this.tense) * (1 - Math.exp(-1.6 * dt));
    if (this.alarm || this.hot || this.scene) { if (L && !this.alarm && L.real) return; if (L) this.closeLage(); this.due = Math.max(this.due, this.t + (this.m.site ? 3 : 7)); return; } if (L) return this.judge(L, dt);
    if (this.m.wit && (this.truck?.on && this.coming2 || !this.struck && this.prog > this.hit.go - 14)) return; const last = this.leg === X.leg && !this.m.wit, rest = this.len - this.prog, crew = this.crews.some(g => g.st === 'wait' && near(g, v, 26)), van = this.van && !this.van.done && this.leg === this.van.leg && this.van.s > this.prog && this.van.s - this.prog < 11;
    if (this.meet) return; const X0 = this.crane && this.crossing(); if (X0 != null && this.prog > X0 - 10) { this.begin('loader', 0); return; } if (van && !crew) { this.begin('van', !this.struck && X.k === 'van'); return; }
    // Der Angriff kommt immer. Zur Not dort, wo gerade Platz ist
    if (last && !this.struck && !this.coming && !this.stalkerWill()) { const wait = X.k === 'van' && this.van && !this.van.done && rest > 26; if (!wait && (this.prog > this.len * X.f || rest < min) && !crew) { if (this.flower) return this.flowers(); const K = ['runner', 'hand', 'gift']; if (this.begin(X.k === 'van' ? 'runner' : X.k, 1)) return; if ((X.n = (X.n || 0) + dt) > 1.5 || rest < min - 6) for (const k of K) if (this.begin(k, 2)) return; } if (rest < min + 4) return; }
    if (this.t < this.due || crew || rest < min || X0 != null && this.prog > X0 - 22 || this.prog < 3 || this.ents.some(e => e.fan) || this.van && !this.van.done && this.leg === this.van.leg && Math.abs(this.van.s - this.prog) < 34) return; if (last && !this.struck && this.prog > this.len * (X.f - .12)) return;
    if (this.R() < .1) { this.ghost = this.t + 6; this.due = this.t + 12; return this.ev('ghost'); } const n = this.deck.findIndex(k => this.begin(k, 0)); if (n >= 0) this.deck.splice(n, 1); else this.due = this.t + 4; if (!this.deck.length) this.due = 1e9;
  },
  judge(L, dt) {
    const v = this.vip, p = this.player, e = L.e, d = e ? dist(e, v) : 0, k = L.k, read = q => (q?.obs || 0) >= 2.4; L.t += dt; L.hold = 0; const on = L.on ? this.t - L.t0 : 0; if (e?.gone || L.t > 60) return L.real ? this.closeLage() : this.solve(false);
    if (L.real) { const f = L.foe || e; if (f.state !== 'lage') return; if (!L.on && (k === 'way' ? dist(e, p) < 5 : d < 13)) this.show(L, 1); if (f.obs >= 2.4 && !f.gemerkt) { f.gemerkt = 1; this.stats.spotted++; } if (k === 'van' && near(p, f, 2.7)) { f.known = 1; return this.rush(f, 5); } const r = { runner: 3, gift: 1.9, way: 3, hand: 4.4, van: 4.2 }[k]; if (dist(f, v) < r) return this.rush(f); if (k === 'van') L.hold = this.vanHold(L, dt); if (L.t > 40) { this.closeLage(); f.state = 'stalk'; f.hurry = 1; this.coming = 1; } return; }
    if (k === 'load' || k === 'loader') return this.judgeSite(L); if (k === 'runner') { if (d < 2.4) { L.by = 1; if (near(p, v, 2.7) && (this.shield || dist(p, e) < d + .15)) L.ok = 1; } if (L.by && d > 7 || L.t > 16) this.solve(!!L.ok || read(e)); }
    else if (k === 'gift') { this.show(L, d < 9); if (d < 1.9) { L.hold = 1; L.g = (L.g || 0) + dt; if (L.g > 4.5) { if (read(e)) return this.solve(true, 'Angesehen und für harmlos befunden'); this.ev('given'); this.solve(false); } } else if (L.t > 34) this.solve(true, 'Er hat es sich anders überlegt'); }
    else if (k === 'way') { this.show(L, near(e, p, 4)); if (L.on && on > 11) this.solve(near(p, v, 8), near(p, v, 8) ? 'Nicht aufhalten lassen' : null); else if (L.t > 34) this.closeLage(); }
    else if (k === 'shadow') { L.st = v.spd < .25 ? (L.st || 0) + dt : 0; if (L.st > 2.2 || read(e)) L.ok = 1; if (L.ok && (L.w = (L.w || 0) + dt) > 3 || L.t > 26) this.solve(!!L.ok); }
    else if (k === 'hand') { if (!L.on && d < 15) { this.show(L, 1); this.callFan(this.m.site ? 'gripe' : 'photo'); } if (L.on && (d < 5 || on > 16)) L.cam = (L.cam || 0) + dt; if (L.cam > 2.4) this.solve(read(e) || near(p, e, dist(v, e) + .2)); }
    else if (k === 'bag') { const o = L.o, q = dist(o, v); this.show(L, q < 14); L.min = Math.min(L.min ?? 99, q); if (L.chk) { L.chk += dt; if (!near(p, o, 2.6)) L.chk = 0; else if (L.chk > 2.2) return this.solve(true); } if (L.on && (this.prog > o.s + 4 || q > 16)) this.solve(L.min > 4.6, L.min > 4.6 ? this.info('bag').wide : null); }
    else if (k === 'msg') { if (on < 5) L.hold = 1; L.seen ??= new Set(); L.o0 ??= new Map(this.ents.map(q => [q.id, q.obs || 0])); for (const q of this.ents) if (q !== v && q !== p && (q.obs || 0) - (L.o0.get(q.id) || 0) > 1.6) L.seen.add(q.id); L.n = L.seen.size; if (L.n >= 2 && on > 5) this.solve(true); else if (on > 18) this.solve(false); }
    else if (k === 'group') { const G = L.F.filter(c => near(c, v, 3.4)); this.show(L, L.F.some(c => near(c, v, 14))); if (G.length) { L.in = 1; L.max = Math.max(L.max || 0, dist(p, v)); } else if (L.in && !L.F.some(c => near(c, v, 5)) || L.t > 45) this.solve((L.max ?? 9) < 3); }
    else if (k === 'glass') { L.max = Math.max(L.max || 0, dist(p, v)); if (on < 2.4) L.hold = 1; if (on > 5) this.solve(L.max < 5); }
    else if (k === 'van') { L.hold = this.vanHold(L, dt); if (near(p, { x: this.van.out[0], z: this.van.out[1] }, 2.4)) L.peek = 1; if (L.peek && this.prog > this.van.s - 7 || this.prog > this.van.s + 1 || L.t > 45) this.solve(!!(L.peek || L.free), L.peek ? null : L.free ? LAGEN.van.wait : null); }
  },
  // Sie wartet vor der Engstelle, bis abgeladen ist. „Folgen“ führt sie gleich durch
  vanHold(L, dt) { const c = this.van.s - this.prog; if (c > 5.6 || L.free || this.cmd === 'follow') return 0; L.h = (L.h || 0) + dt; if (L.h > 9) { L.free = 1; this.ev('vanfree'); } return 1; },
  // Bewegung der Beteiligten
  actor(e, dt) {
    const L = this.lage, v = this.vip, p = this.player, to = (x, z, s, stop = .4) => this.go(e, x, z, s, dt, stop, 6), face = o => { this.steer(e, 0, 0, dt, 9); this.turn(e, yawTo(o.x - e.x, o.z - e.z), 8, dt); }; if (!L || !L.F.includes(e)) { if (e.role === 'civ') this.walkOff(e); else { e.state = 'stalk'; e.hurry = 1; this.coming = 1; } return; } e.look = L.k === 'way' && e === L.F[0] ? p : L.k === 'group' ? null : v; const k = L.k, d = dist(e, v);
    if (e === L.foe) return void to(v.x, v.z, d > 9 ? 2.6 : 2.1); if (k === 'runner') { if (L.real || !L.by) { const f = this.at(Math.min(this.len, this.prog + (d < 6 ? 6 : 2))), a = this.at(Math.max(0, this.prog)), l = Math.hypot(f.x - a.x, f.z - a.z) || 1, o = L.real ? 0 : .95; const x = (d < 6 && !L.real ? f.x : v.x) - (f.z - a.z) / l * o, z = (d < 6 && !L.real ? f.z : v.z) + (f.x - a.x) / l * o; to(this.nav.free(x, z) ? x : f.x, this.nav.free(x, z) ? z : f.z, 4.3, .5); if (d < 2) L.by = 1; } else { const f = this.at(Math.min(this.len, this.prog + 26)); to(f.x, f.z, 4.4, 1); } return; }
    if (k === 'gift') { if (d > 1.75) to(v.x, v.z, 1.7, 1.5); else face(v); e.gest = d < 1.9 ? '_gestic_talk_neutral_01' : null; return; }
    if (k === 'way') { if (dist(e, p) > 1.7) to(p.x, p.z, L.on ? Math.max(1.5, p.spd + .3) : 1.7, 1.4); else face(p); e.gest = L.on && dist(e, p) < 2.6 ? '_gestic_talk_neutral_01' : null; return; }
    if (k === 'shadow') { if (L.ok) { const f = this.at(Math.min(this.len, this.prog + 14)); return void to(f.x, f.z, 1.7, 1); } if (d > 7) to(v.x, v.z, d > 11 ? 2 : 1.45, 6); else face(v); return; }
    if (k === 'hand') { if (dist(e, L.q) > .6 && !L.cam) return void to(L.q.x, L.q.z, 1.6, .4); face(v); e.gest = L.cam && !L.real && !this.m.site ? '_take_picture' : 'm_idle_nervous_01'; if (e.gest[0] === 'm' && L.cam && !this.m.site) e.gest = '_take_picture'; return; }
    if (k === 'group') { const a = this.at(Math.max(0, this.prog - 22)), b = this.at(Math.max(0, this.prog - 21)); to(a.x - (b.z - a.z) * e.off, a.z + (b.x - a.x) * e.off, 1.25 + e.lag * .04, 1); return; }
    face(v);
  },
  // Taste E bei jemandem, der zu einer Lage gehört
  answer(e) {
    const L = this.lage; e.obs = 9; if (!L) return; if (e.role === 'foe') { e.known = 1; this.ev('talk', { e, r: 'attack' }); return this.rush(e, 5); } if (L.k === 'way' && L.real) { L.told = 1; e.wait2 = 2; this.ev('told', { e }); return; }
    this.ev('lageTalk', { e, l: L.k }); if (L.k === 'way') this.solve(near(this.player, this.vip, 8)); else if (L.k !== 'group') { if (L.k === 'gift' && !this.m.site) e.bags = 1; this.solve(true, L.k === 'runner' && !this.m.site ? 'Er wollte nur zum Bus' : null); }
  },
  // Taste E neben einem Gegenstand
  handle() { const L = this.lage; if (L?.k !== 'bag' || L.chk || !near(this.player, L.o, 2.4)) return false; L.chk = .001; this.ev('check'); return true; },
  // Einkaufstour: Ist der Stalker selbst der Angreifer?
  stalkerWill() { return !!(this.m.tour && !this.twist && this.stalker); },
};
export const lagen = W => { const d = Object.getOwnPropertyDescriptors(S); Object.defineProperties(W.prototype, d); };
