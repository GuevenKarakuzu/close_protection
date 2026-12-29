// Gespräche mit Taste E und Wegschubsen mit C. Wer pöbelt, diskutiert weiter: Welcher Ton hilft, verrät seine Antwort.
// Wird in Walk eingemischt, ohne Rendering. Töne: f freundlich, b bestimmt, s scharf, d Drohung
import { clamp, dist, yawTo, angDiff } from './world.js';
export const DU = {
  rivale: {
    f: ['Guter Spruch. Heb dir die Stimme für den Kampf auf.', 'Ihr seid extra hergekommen? Respekt. Dann viel Spaß morgen.', 'Komm, wir wollen doch alle nur einen guten Kampf sehen.', 'Du hast Humor. Lass es dabei, dann bleibt es ein schöner Tag.'],
    b: ['Ich mache hier nur meine Arbeit. Lasst uns bitte vorbei.', 'Du hast deine Meinung gesagt. Jetzt gehen wir weiter.', 'Morgen im Ring wird das geklärt. Nicht hier.', 'Ihr steht zu eurem Mann, er steht zu sich. Belassen wir es dabei.'],
    s: ['Es reicht. Zwei Schritte zurück.', 'Schluss jetzt. Macht den Weg frei.', 'Ich sage das nur einmal: Abstand.', 'Deine Freunde sind schon leise. Nimm dir ein Beispiel.'],
    d: ['Noch ein Wort, und du liegst auf dem Pflaster.', 'Willst du es wirklich herausfinden?', 'Fass ihn an, und du bereust es.'],
  },
  fan: {
    f: ['Das ist lieb von Ihnen. Heute passt es leider nicht.', 'Ich verstehe Sie, aber wir sind spät dran.', 'Beim nächsten Mal gern. Versprochen.'],
    b: ['Wir müssen weiter. Danke für Ihr Verständnis.', 'Bitte lassen Sie uns durch.', 'Heute keine Ausnahmen. Einen schönen Tag noch.'],
    s: ['Nein. Und jetzt bitte Platz machen.', 'Ich habe Nein gesagt.', 'Abstand, sofort.'],
    d: ['Na gut. Aber nur kurz.'],
  },
  draengler: {
    f: ['Bitte, geben Sie uns etwas Raum.', 'Ich weiß, Sie machen auch nur Ihre Arbeit.'],
    b: ['Zwei Meter Abstand. Die ganze Zeit.', 'Das Gespräch ist vorbei. Gehen Sie bitte.', 'Sie haben Ihre Antwort. Hier ist Schluss.'],
    s: ['Weg hier. Jetzt.', 'Sie gehen jetzt, und zwar in die andere Richtung.'],
    d: ['Wenn Sie nicht gehen, trage ich Sie weg.', 'Letzte Warnung.'],
  },
  frage: {
    f: ['Hallo. Suchen Sie jemanden?', 'Schönen Tag. Kann ich Ihnen weiterhelfen?', 'Entschuldigung, darf ich kurz stören?'],
    b: ['Darf ich fragen, was Sie hier machen?', 'Warten Sie auf jemanden?', 'Sie stehen hier schon eine Weile. Warum?'],
    s: ['Sie da. Was wollen Sie?', 'Hände so, dass ich sie sehe.', 'Reden Sie. Was machen Sie hier?'],
    d: ['Verschwinden Sie, bevor ich nachhelfe.', 'Ich zähle bis drei.'],
  },
  haken: {
    f: ['Dann stört es Sie sicher nicht, woanders zu warten.', 'Alles gut. Ich frage ja nur.'],
    b: ['Das glaube ich Ihnen nicht. Bitte gehen Sie.', 'Dann nennen Sie mir einen Namen.', 'Ich habe mir Ihr Gesicht gemerkt. Gehen Sie jetzt.'],
    s: ['Falsche Antwort. Weg hier.', 'Schluss mit den Märchen.'],
    d: ['Letzte Chance. Danach wird es unangenehm.'],
  },
};
export const ER = {
  // Woran man den Pöbler erkennt: Der Laute macht Witze, der Stolze will Respekt, der Feige schaut nach seinen Freunden
  laut: ['Haha! Hat der Boxer jetzt schon einen Pressesprecher?', 'Hört mal, der Anzug redet! Los, noch einen Satz!', 'Ich mach doch nur Spaß. Oder versteht ihr keinen?', 'Ich hab noch zehn Sprüche. Willst du sie alle hören?'],
  stolz: ['Ich lasse mir von dir nicht den Mund verbieten.', 'Wir sind zweihundert Kilometer gefahren. Rede gefälligst ordentlich mit uns.', 'Behandle mich nicht wie einen kleinen Jungen.', 'Erst beleidigt er uns in der Zeitung, und jetzt kommst du?'],
  feig: ['Wir sind zu dritt! Stimmt doch, Jungs? Jungs?', 'Du traust dich doch eh nicht. Oder?', 'Ich, äh, ich hab keine Angst vor dir!', 'Halt mich fest, sonst passiert was!'],
  weicher: ['Na ja. Ganz unrecht hast du nicht.', 'Hm. Trotzdem, Novak gewinnt.', 'Immerhin redest du normal mit uns.', 'Okay, okay. Aber das letzte Wort habe ich.'],
  wut: ['Was hast du gesagt?', 'Pass auf, wie du mit mir redest!', 'Jetzt reicht es mir aber!', 'Komm doch her, wenn du dich traust!'],
  gut: ['Schon gut. Wir sehen uns morgen.', 'Na schön. Für heute ist Ruhe.', 'Du bist in Ordnung. Er nicht.', 'Kommt, Jungs. Wir gehen was trinken.'],
  bitte: ['Ach bitte! Nur ganz kurz!', 'Ich warte seit einer Stunde hier!', 'Zehn Sekunden. Mehr will ich doch gar nicht.', 'Seien Sie doch nicht so!'],
  schade: ['Schade. Na dann, alles Gute!', 'Okay, verstehe ich.', 'Dann eben beim nächsten Mal.'],
  frech: ['Wie reden Sie denn mit mir?', 'Unverschämt! Das erzähle ich weiter.', 'Man wird ja wohl noch fragen dürfen.'],
  danke: ['Oh, danke! Das ist nett!', 'Wirklich? Super!'],
  druck: ['Das ist ein öffentlicher Weg. Ich bleibe.', 'Eine Antwort, dann bin ich weg.', 'Die Leute haben ein Recht darauf!'],
  weg: ['Schon gut, ich gehe ja.', 'Das wird noch ein Nachspiel haben.'],
  ausrede: ['Ich? Ich stehe hier nur.', 'Ich warte auf den Bus.', 'Wieso? Ist das verboten?', 'Ich habe mich verlaufen.'],
  bleibt: ['Gleich. Ich gehe gleich.', 'Nur noch eine Minute.'],
  wieder: ['Das war ein Fehler!', 'Du schubst mich? Mich?', 'Jetzt bist du dran!'],
  flucht: ['Schon gut! Ich bin weg!', 'Das ist es nicht wert!', 'Lass mich in Ruhe!'],
  geschubst: ['Hey! Geht es noch?', 'Fassen Sie mich nicht an!', 'Spinnen Sie?'],
};
const TON = { laut: 'f', stolz: 'b', feig: 's' }, REIHE = ['f', 'b', 's', 'd'], ZEIT = 10;
const G = {
  // Ein Satz aus einem Vorrat, ohne Wiederholung, bis alle dran waren
  satz(L) { const M = this.gesagt ??= new Set(); let F = L.filter(t => !M.has(t)); if (!F.length) { for (const t of L) M.delete(t); F = L; } const t = F[this.R() * F.length | 0]; M.add(t); return t; },
  // Taste E: Gespräch beginnen, sonst gilt das alte, sofortige Ansprechen
  rede(e) {
    const W = this.wort; if (W) { if (W.opts) this.antworte(0); return true; } if (!e || this.over || this.alarm || dist(e, this.player) > 5) return this.talk(e); let art = null;
    if (e.crew && e.crew === this.hot && !this.hot.rage) { if (dist(this.player, this.hot.lead) > 3.6) return this.ev('late', { near: 1 }); e = this.hot.lead; art = 'rivale'; } else if (e.crew || e.lage || e.falk || e.storm || e.hoch || e.sagt || e.drang > 0 || e.fixed || e.site || e === this.krug || e === this.rocco || e === this.lenz || e.role === 'ally') return this.talk(e);
    else if (e.fan) art = e.fan.kind === 'pushy' ? 'draengler' : 'fan'; else if (e.role === 'civ' || ['watch', 'stalk', 'lurk', 'spy', 'lot'].includes(e.state)) art = 'frage'; if (!art) return this.talk(e);
    this.wort = { e, art, n: 0, trotz: art === 'rivale' ? this.R() < .4 ? 3 : 2 : art === 'draengler' ? 2 : 1, typ: e.typ ??= ['laut', 'stolz', 'feig'][this.R() * 3 | 0] }; e.obs = Math.max(e.obs || 0, 1); this.fragen(); return true;
  },
  fragen(line = '') { const W = this.wort, D = DU[W.art === 'frage' && W.n ? 'haken' : W.art]; Object.assign(W, { ph: 'wahl', line, left: ZEIT, full: ZEIT, opts: REIHE.map(a => ({ a, t: this.satz(D[a]) })) }); },
  antworte(i) { const W = this.wort, o = W?.opts?.[i]; if (!o) return false; W.said = o.a; W.opts = null; W.ph = 'du'; W.w = .5 + o.t.length * .055; this.ev('du', { t: o.t }); return true; },
  // Antwort des Gegenübers. dann: was danach passiert
  erw(L, dann) { const W = this.wort, t = this.satz(ER[L] || L); W.ph = 'er'; W.w = .7 + t.length * .055; W.line = t; W.dann = dann; this.ev('rede', { e: W.e, t, art: W.art }); },
  wertung() {
    const W = this.wort, e = W.e, a = W.said, g = this.hot, R = this.R; W.n++; const weiter = () => this.fragen(W.line);
    if (W.art === 'rivale') {
      if (!g) return this.schluss(); const gut = TON[W.typ] === a, droht = a === 'd'; if (gut) { W.trotz -= 1; g.heat = Math.max(.05, g.heat - .24); } else if (droht) { if (W.typ === 'feig') W.trotz = 0; else g.heat += .42; this.liked(-6); } else if (a === 's') g.heat += .22; else { W.trotz -= .55; g.heat += .03; }
      if (g.heat >= 1) return this.erw('wut', () => { this.schluss(); if (this.hot) this.brawl(); }); if (W.trotz <= 0) return this.erw('gut', () => { this.schluss(); if (this.hot) { this.leise = 1; this.settle('calm'); this.leise = 0; } }); return this.erw(gut ? 'weicher' : droht || a === 's' ? 'wut' : W.typ, weiter);
    }
    if (W.art === 'fan') {
      if (a === 'd') return this.erw('danke', () => { this.liked(3); this.schluss(); }); const ok = a === 's' || W.n > 1 || R() < (a === 'b' ? .6 : .35); if (!ok) return this.erw('bitte', weiter);
      return this.erw(a === 's' ? 'frech' : 'schade', () => { this.liked(a === 's' ? -10 : W.n > 1 ? -3 : -5); const mit = this.meet === e; if (e.fan) this.bye(e); e.wait2 = .5; this.schluss(); this.ev('abgewiesen', { e, mit }); });
    }
    if (W.art === 'draengler') { W.trotz -= { f: .35, b: 1, s: 1, d: R() < .6 ? 2 : .2 }[a]; if (a === 's') this.liked(-3); if (a === 'd') this.liked(-8); if (W.trotz > 0) return this.erw('druck', weiter); return this.erw('weg', () => { this.liked(3); if (e.fan) this.bye(e); e.wait2 = .5; this.schluss(); this.ev('abgewiesen', { e, pushy: 1 }); }); }
    // Frage an Fremde: Harmlose antworten gerade heraus, die anderen weichen aus
    if (e.role === 'foe') { if (W.n === 1) return this.erw('ausrede', weiter); if (a === 'f') return this.erw('bleibt', weiter); return this.still(e); }
    if (a === 's' || a === 'd') { this.liked(a === 's' ? -5 : -10); e.obs = 9; e.wait2 = 1.2; return this.erw('frech', () => this.schluss()); } this.still(e);
  },
  still(e) { this.schluss(); this.leise = 1; this.talk(e); this.leise = 0; },
  schluss() { this.wort = null; },
  wortStep(dt) {
    const W = this.wort; if (!W) return; const e = W.e, p = this.player; if (e.gone || this.alarm || this.over || this.shield || dist(e, p) > 6.2 || e.state === 'rush' || W.art === 'rivale' && !this.hot || (W.art === 'fan' || W.art === 'draengler') && !e.fan) return this.schluss(); if (e.role === 'civ' && !e.crew) e.wait2 = Math.max(e.wait2 || 0, .25); e.look = p;
    if (W.ph === 'wahl') { W.left -= dt; if (W.left > 0) return; W.opts = null; if (W.art === 'rivale') { this.hot.heat += .14; return this.erw(W.typ, () => this.fragen(W.line)); } return this.schluss(); }
    W.w -= dt;
    // Mit Stimme zählt das echte Satzende, sonst die geschätzte Lesezeit
    if (this.stimme?.('wort')) { W.halt = (W.halt || 0) + dt; if (W.halt < 8) return; } else if (W.halt) W.w = Math.min(W.w, 0); if (W.w > 0) return; W.halt = 0; if (W.ph === 'du') return this.wertung(); const f = W.dann; W.dann = null; f?.();
  },
  // ---------- Schubsen ----------
  schubs(yaw) {
    const p = this.player; if (this.over || p.stag || p.mv || this.tool || this.shield || this.t < (this.schubT || 0)) return false; this.drawn = null; this.schubT = this.t + .75; let t = null, best = 0;
    for (const e of this.ents) { if (e === p || e === this.vip || e.role === 'ally' || e.fixed || e.hoch || e.inside || e.wait || e.state === 'flee' || e.state === 'down') continue; const d = dist(e, p), a = Math.abs(angDiff(yawTo(e.x - p.x, e.z - p.z), yaw)); if (d > (e.role === 'foe' ? 2.3 : 1.7) || a > 1.1) continue; const w = 3 - d - a + (e.state === 'rush' ? 1 : 0); if (w > best) { best = w; t = e; } }
    p.wucht = p.sprint ? 1 : 0; if (t) { const d = dist(p, t), k = clamp((d - .8) * 7, 0, 7) / (d || 1); p.kx += (t.x - p.x) * k; p.kz += (t.z - p.z) * k; } this.move1(p, 'schubs', t); this.ev('schubs'); return true;
  },
  gestossen(t, by) {
    const d = dist(t, by) || 1, nx = (t.x - by.x) / d, nz = (t.z - by.z) / d, R = this.R, W = this.wort; if (W?.e === t) this.schluss(); t.jolt = 1; t.gest = null; t.yaw = yawTo(-nx, -nz); const weg = k => { t.kx += nx * k; t.kz += nz * k; };
    if (t.role === 'civ') { weg(4.4); t.stag = .9; this.stats.bumped += .5; this.ev('gestossen', { e: t, x: t.x, z: t.z, civ: 1 }); this.liked(t.fan?.kind === 'pushy' ? -4 : -9); if (t.fan) this.bye(t); const g = this.hot; if (t.crew && t.crew === g && !g.rage) { if (g.lead.typ === 'feig' || R() < .25) { this.leise = 1; this.settle('pull'); this.leise = 0; } else { g.heat += .55; if (g.heat >= 1) this.brawl(); } } return; }
    if (t.state === 'watch' || t.state === 'stalk' || t.state === 'lurk' || t.state === 'lage') { if (this.stalker === t) this.stalker = null; this.rush(t, 4); } else if (t.state === 'spy') { t.state = 'rush'; t.stand = null; t.duel = 4; if (t.man != null && this.men?.[t.man]) this.men[t.man].gone = 1; } else if (t.state === 'lot') this.m?.akt ? this.los(t) : this.alt ? this.spring(t) : this.ambush(t);
    t.known = 1; t.grab = false; t.mv = null; t.wind = .7; t.duel = Math.max(t.duel || 0, 3.5); t.schub = (t.schub || 0) + 1; const faellt = R() < .45 + (t.hits || 0) * .18 + (t.schub - 1) * .2 + (by.wucht ? .35 : 0) - (t.prop === 'iron' ? .15 : 0); this.ev('gestossen', { e: t, x: t.x, z: t.z, faellt });
    if (!faellt) { weg(6); t.stag = 1; return; } weg(3.2); t.stag = 0; t.state = 'down'; t.wieder = 1; this.move1(t, 'fall');
  },
  // Wieder auf den Beinen: noch einmal ran oder lieber weg. Je öfter er lag, desto eher läuft er
  aufgestanden(e) { e.wieder = 0; const mut = .62 - (e.liegt = (e.liegt || 0) + 1) * .22 - (e.hits || 0) * .14 + (e.wache ? .3 : 0); if (this.R() < mut) { e.state = 'rush'; e.duel = 5; e.wind = .5; return this.ev('steht', { e, x: e.x, z: e.z, ran: 1 }); } this.stats.shoved++; this.flee(e); this.ev('steht', { e, x: e.x, z: e.z }); },
};
export function gespraech(W) {
  const pick = W.prototype.pick, step = W.prototype.step, foe = W.prototype.foeStep, ev = W.prototype.ev; Object.assign(W.prototype, G);
  W.prototype.pick = function (i) { return this.wort ? this.antworte(i) : pick.call(this, i); };
  W.prototype.step = function (dt, i) { if (this.wort) this.wortStep(dt); return step.call(this, dt, i); };
  W.prototype.ev = function (k, o) { return ev.call(this, k, this.leise ? { ...o, still: 1 } : o); };
  // Wer angesprochen wird, bleibt stehen und sieht einen an
  W.prototype.foeStep = function (e, dt) { if (this.wort?.e === e && e.state !== 'rush') { e.gest = null; e.look = this.player; this.steer(e, 0, 0, dt, 9); return this.turn(e, yawTo(this.player.x - e.x, this.player.z - e.z), 7, dt); } return foe.call(this, e, dt); };
}
