// Auswertung nach dem Einsatz: zeichnet mit, wann welcher Täter zu sehen war, wann du ihn erkannt hast und wann er zuschlug.
// Wird in Walk eingemischt, reine Simulation. Anzeige in rueckbild.js
import { ohneUrteil } from './zeichen.js'; import { dist, yawTo, angDiff } from './world.js';
const VORHER = new Set(['spy', 'lot', 'lurk', 'watch', 'lage', 'stalk']), BLICK = .72, WEIT = 26, r1 = v => Math.round(v * 10) / 10;
export const zeit = t => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const S = {
  rueckStep(dt) {
    const B = this.band ??= { spur: [], fall: new Map(), treffer: [], lagen: [], falsch: [], warn: {} }; B.dt = (B.dt || 0) + dt; if (B.dt < .2) return; const s = B.dt, p = this.player, v = this.vip; B.dt = 0; if (this.scene?.k === 'gate' || this.over) return; this.habeStep();
    B.spur.push([r1(this.t), r1(p.x), r1(p.z), Math.round((this.cam ?? p.yaw) * 100) / 100, r1(v.x), r1(v.z), this.karte || '', this.leg]);
    for (const e of this.ents) {
      if (e.role !== 'foe' || e.gone && !e.known) continue; const k = e.man != null ? 'm' + e.man : e.schuetze ? 's' + e.id : 'n' + (e.n ?? 'e' + e.id), vor = VORHER.has(e.state); let F = B.fall.get(k); if (!F) { if (!vor && e.state !== 'rush') continue; B.fall.set(k, F = { k, bild: 0, weg: [] }); }
      F.m0 ??= this.moment(e, dist(e, p)); if (F.att == null) F.weg.push([r1(this.t), r1(e.x), r1(e.z)]); if (e.schuetze) F.hoch = 1; if (e.cue && vor) F.cue ??= e.cue; if ((e.known || e.gemerkt) && F.known == null && F.att == null) F.known = this.t;
      const d = dist(e, p); if (e.state === 'rush' && F.att == null) { F.att = this.t; F.attM = this.moment(e, d); } if (!vor || F.att != null) continue;
      if (d > (e.schuetze ? 62 : WEIT) || !e.hoch && !this.nav.sight(p.x, p.z, e.x, e.z)) continue; const im = Math.abs(angDiff(yawTo(e.x - p.x, e.z - p.z), this.cam ?? p.yaw)) < BLICK;
      if (im) { F.bild += s; F.erst ??= this.t; F.letzt = this.t; if (!F.best || d < F.best.d) F.best = this.moment(e, d); if (e.cue) F.cue = e.cue; } else if (d < 12 && (!F.rand || d < F.rand.d)) F.rand = this.moment(e, d);
    }
  },
  moment(e, d) { const p = this.player, v = this.vip; return { t: this.t, d, p: [p.x, p.z], yaw: this.cam ?? p.yaw, v: [v.x, v.z], e: e && [e.x, e.z], karte: this.karte || '', leg: this.leg }; },
  // Ereignisse, die später zählen: Warnzeichen, Treffer, verpasste Lagen, falscher Verdacht
  rueckEv(k, o) {
    const B = this.band; if (!B || this.over) return; if (['laser', 'motor', 'drohne', 'verdacht', 'scharf', 'blitz'].includes(k)) B.warn[k] = this.t;
    if (['schuss', 'kracht', 'bumm', 'feuer', 'sturz'].includes(k)) B.ursache = { k, t: this.t };
    if (k === 'hurt') { const L = B.treffer.at(-1), f = this.near(), u = B.ursache && this.t - B.ursache.t < 1 ? B.ursache.k : 'schlag'; if (L && this.t - L.t < 6 && L.u === u) { L.n++; return; } B.treffer.push({ t: this.t, n: 1, u, deckt: !!this.shield, warn: { ...B.warn }, m: this.moment(u === 'schlag' ? f : null, dist(this.player, this.vip)) }); }
    if (k === 'solved' && !o.ok) B.lagen.push({ t: this.t, text: o.t, m: this.moment(null, dist(this.player, this.vip)) }); if (k === 'talk' && o.r === 'false') B.falsch.push({ t: this.t, cue: o.e?.cue, m: this.moment(o.e, dist(o.e || this.vip, this.player)) });
  },
};
export const rueck = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
const WARN = {
  schuss: ['laser', 'blitz', (n, s) => `Der Laser war ${s} vorher zu sehen. „Runter“ hätte gereicht.`, 'Sobald der Laser auftaucht: „Runter“.'], kracht: ['motor', 'motor', (n, s) => `Der Motor war ${s} vorher zu hören. Halt oder Folgen bringt ${n} aus der Fahrlinie.`, 'Achte auf aufheulende Motoren.'],
  sturz: ['drohne', 'drohne', (n, s) => `Die Drohne war seit ${s} in der Luft. Halte sie im Blick, bis sie abdreht.`, 'Halte Drohnen im Blick, bis sie abdrehen.'], bumm: ['scharf', 'verdacht', (n, s) => `Die Warnung kam ${s} vorher. Abstand ist der beste Schutz.`, 'Abstand ist der beste Schutz.'], feuer: ['', '', null, 'Halte Abstand zu den Flammen.'],
};
const sek = s => s < 1.5 ? 'eine Sekunde' : `${Math.round(s)} Sekunden`, satz = c => (c || '').replace(/[.!?]$/, '').replace('{n}', 'deiner Schutzperson');
// Fertige Auswertung: L in Zeitfolge, art = fehl | gut | hinweis. m ist der Augenblick auf der Karte
export function auswertung(sim) {
  const B = sim.band, L = [], n = sim.name || sim.m?.name || 'Frau Sommer'; if (!B) return { L, fehl: 0, ende: 0 };
  for (const F of B.fall.values()) {
    const wer = F.hoch ? 'Schütze' : F.att != null ? 'Angreifer' : 'Beobachter', cue = satz(ohneUrteil(F.cue || []).at(-1)), verrat = cue ? `Verraten hätte es: „${cue}“.` : '', vor = F.att != null && F.erst != null ? F.att - F.erst : null;
    if (F.known != null) { L.push({ art: 'gut', t: F.known, titel: `${wer} erkannt`, text: F.att != null && F.att - F.known > 1 ? `Du wusstest es ${sek(F.att - F.known)} vor dem Angriff.` : F.att != null ? 'Kurz vor dem Angriff.' : F.hoch ? 'Danach war Ruhe.' : 'Zum Angriff kam es gar nicht erst.', F, m: F.best || F.attM || F.m0 }); continue; }
    if (F.bild >= 1 && (vor == null || vor > 1.5)) L.push({ art: 'fehl', t: F.best.t, titel: `${wer} übersehen`, text: `Ab ${zeit(F.erst)} im Bild, insgesamt ${sek(F.bild)}. Am nächsten wart ihr euch um ${zeit(F.best.t)}, da waren es ${Math.max(1, Math.round(F.best.d))} m. ${verrat}`.trim(), F, m: F.best });
    else if (F.rand && (F.att == null || F.att - F.rand.t > 1)) L.push({ art: 'fehl', t: F.rand.t, titel: `${wer} nicht bemerkt`, text: `Um ${zeit(F.rand.t)} waren es noch ${Math.max(1, Math.round(F.rand.d))} m bis zu dir, aber außerhalb deines Blicks. Ein Schulterblick hätte gereicht. ${verrat}`.trim(), F, m: F.rand });
    else if (F.att != null) L.push({ art: 'hinweis', t: F.att, titel: 'Angriff ohne Vorwarnung', text: 'Diesen Angreifer konntest du vorher nicht sehen. Hier zählte nur, wie dicht du dran warst.', F, m: F.attM });
  }
  for (const T of B.treffer) {
    const W = WARN[T.u], w = W && (T.warn[W[0]] ?? T.warn[W[1]]), d = Math.round(T.m.d), rat = W ? w != null && W[2] && T.t - w < 60 ? W[2](n, sek(T.t - w)) : W[3] : d > 2 ? 'Auf Armlänge kannst du Schläge abfangen.' : 'Mit gehaltener Leertaste stellst du dich dazwischen.';
    L.push({ art: 'fehl', t: T.t, titel: `${n} getroffen${T.n > 1 ? `, ${T.n} Mal` : ''}`, text: `Du warst ${d < 1 ? 'direkt daneben' : d + ' m entfernt'}. ${rat}`, m: T.m, treffer: 1 });
  }
  for (const q of B.lagen) L.push({ art: 'fehl', t: q.t, titel: 'Lage falsch gelöst', text: satz(q.text) + '.', m: q.m });
  for (const q of B.falsch) L.push({ art: 'fehl', t: q.t, titel: 'Falscher Verdacht', text: `Harmlos: „${satz(ohneUrteil(q.cue || []).at(-1)) || 'nichts Auffälliges'}“. Die dritte Beobachtung abwarten, dann ansprechen.`, m: q.m });
  L.sort((a, b) => a.t - b.t);
  // Wer gemeinsam angreift, steht in einer Zeile
  for (let i = L.length - 1; i > 0; i--) { const a = L.slice(0, i).findLast(q => q.art === 'hinweis'), b = L[i]; if (b.art !== 'hinweis' || !a || b.t - a.t > 3) continue; a.n = (a.n || 1) + (b.n || 1); a.titel = `${a.n} Angreifer ohne Vorwarnung`; a.text = 'Diese Angreifer konntest du vorher nicht sehen. Hier zählte nur, wie dicht du dran warst.'; L.splice(i, 1); }
  return { L, fehl: L.filter(q => q.art === 'fehl').length, ende: sim.t };
}
// Ausschnitt der Aufzeichnung um einen Augenblick, für die Bewegung auf der Karte
export function ausschnitt(sim, q, vor = 3.5, nach = 2) { const a = q.m.t - vor, b = q.m.t + nach, f = L => L.filter(s => s[0] >= a && s[0] <= b); return { a, b, spur: f(sim.band.spur).filter(s => s[6] === q.m.karte && s[7] === q.m.leg), weg: q.F ? f(q.F.weg) : [] }; }
