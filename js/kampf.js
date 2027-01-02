// Nahkampf mit Entscheidung: Jeder Angreifer verlangt eine andere Antwort. Nicht mehr Gegner und nicht zäher, sondern unterschiedlich.
// schlag: drei Treffer. klammer: hält die Schutzperson fest, wegstoßen löst den Griff. messer: erst aus der Hand stoßen. profi: blockt von vorn, offen ist er nach dem eigenen Schlag, nach einem Stoß und von hinten. lockt: will dich nur weglocken.
import { dist, yawTo, angDiff, clamp } from './world.js';
export const MISCHUNG = { 1: { schlag: .62, klammer: .38 }, 2: { schlag: .34, klammer: .3, messer: .36 }, 3: { schlag: .18, klammer: .24, messer: .3, profi: .28 } };
// Was über dem Angreifer steht
export const LAGE = e => e.art === 'klammer' ? e.klam ? 'Hält fest' : null : e.art === 'messer' ? e.prop === 'messer' ? 'Messer' : null : e.art === 'profi' ? e.offen > 0 ? 'Offen' : 'Blockt' : e.art === 'lockt' ? 'Will dich weglocken' : null;
const S = {
  artWahl(e) {
    const st = this.m?.stage || 1, M = MISCHUNG[Math.min(3, st)], L = this.foes().filter(f => f.state === 'rush' && f !== e); if (e.prop === 'iron' || e.greif || e.kid || e.rocco || e.hold || e.wache || this.m?.night && !this.m.akt && !this.m.club && !this.m.gastro) e.art = 'schlag'; else { const hat = new Set(L.map(f => f.art)); if (st > 1 && L.filter(f => f.art && f.art !== 'lockt').length > 1 && !hat.has('lockt') && this.R() < .7) e.art = 'lockt'; else { let r = this.R(), k = 'schlag'; for (const q in M) { if ((r -= M[q]) < 0) { k = q; break; } } if (hat.has(k) && k !== 'schlag') k = 'schlag'; e.art = k; } }
    if (e.art === 'messer') e.prop = 'messer'; if (e.art === 'lockt') { e.lt = 5.5; e.duel = 0; } if (e.art !== 'schlag') this.ev('art', { art: e.art, e, x: e.x, z: e.z });
  },
  // Liefert true, wenn der Schritt damit erledigt ist
  artStep(e, dt) {
    const p = this.player, v = this.vip; e.offen = Math.max(0, (e.offen || 0) - dt);
    if (e.art === 'lockt') { // tänzelt vor dir her und weicht aus. Bleibst du bei der Schutzperson, kommt er nach ein paar Sekunden doch. Ist er allein übrig, gibt er auf
      const a = this.foes().some(f => f !== e && f.state === 'rush' && f.art !== 'lockt'); e.lt -= dt; if (e.lt < 0 && a) { e.art = 'schlag'; e.back = 0; e.gest = null; e.wind = .4; return false; } if (e.lt < 0 || !a && e.lt < 4) { this.stats.shoved++; this.flee(e); this.ev('lockweg', { e, x: e.x, z: e.z }); return true; } const d = dist(e, p) || 1, ux = (e.x - p.x) / d, uz = (e.z - p.z) / d, s = Math.sin(this.t * .9 + e.id) > 0 ? 1 : -1; e.grab = false; e.look = p; e.gest = d > 2.6 ? 'm_gestic_talk_angry_01' : null; e.back = d < 3.4 ? 1 : 0;
      const w = d < 3.2 ? 3 : d > 5 ? -2.6 : 0, x = e.x + ux * w - uz * s, z = e.z + uz * w + ux * s; if (this.nav.free(x, z)) this.go(e, x, z, d < 3.2 ? 3.3 : d > 5 ? 2.8 : .9, dt, .2, 7); else this.steer(e, 0, 0, dt, 8); this.turn(e, yawTo(p.x - e.x, p.z - e.z), 10, dt); return true;
    }
    if (e.klam) { const d = dist(e, v), a = Math.atan2(e.x - v.x, e.z - v.z); if (d > 1.6) { e.klam = 0; return false; } e.grab = true; e.look = v; e.duel = 0; e.back = 0; v.stag = Math.max(v.stag, .12); v.hp -= dt * (this.cmd === 'down' ? 9 : 15) * (this.deckt() ? .55 : 1); if ((e.kt2 = (e.kt2 || 0) + dt) > 1.6) { e.kt2 = 0; v.jolt = 1; this.ev('hurt', { x: e.x, z: e.z }); } const tx = v.x + Math.sin(a) * .62, tz = v.z + Math.cos(a) * .62; this.steer(e, (tx - e.x) * 6, (tz - e.z) * 6, dt, 12); this.turn(e, yawTo(v.x - e.x, v.z - e.z), 14, dt); return true; }
    // Wer ein Messer hat oder kämpfen kann, lässt sich nur einmal überraschen: Holst du aus, dreht er sich zu dir. Stehst du bloß daneben, lässt er sich nicht ablenken
    if ((e.art === 'messer' && e.prop === 'messer' || e.art === 'profi') && !this.shield && !(e.offen > 0) && p.mv && dist(e, p) < 2.1 && !(e.duel > .5)) { e.acht = (e.acht || 0) + dt; if (e.acht > .1) { e.duel = 1.4; e.wind = Math.min(e.wind ?? .5, .45); } } else if (dist(e, p) > 2.4) e.acht = 0;
    if (e.art === 'klammer' && !(e.duel > 0) && !this.shield && dist(e, v) < .95) { e.klam = 1; e.kt2 = 0; this.stats.hits++; this.ev('klammer', { e, x: e.x, z: e.z }); return true; }
    return false;
  },
  // Ein Schlag des Spielers: true, wenn er nicht durchkommt
  pariert(t, by, hart) {
    // Auch das Team kommt an Messer und Deckung schlechter vorbei
    if (by.role === 'ally' && t.state === 'rush' && (t.art === 'profi' && !(t.offen > 0) || t.art === 'messer' && t.prop === 'messer') && this.R() < .7) { this.ev('pariert', { e: t, x: t.x, z: t.z, by: 1 }); return true; }
    if (by !== this.player || t.state !== 'rush' || t.stag > 0 && t.art !== 'profi') return false; const vorn = Math.abs(angDiff(yawTo(by.x - t.x, by.z - t.z), t.yaw)) < 1.25;
    if (t.art === 'profi' && vorn && !(t.offen > 0) && !t.klam) { by.stag = .24; t.wind = Math.min(t.wind, .32); t.duel = Math.max(t.duel || 0, 2.5); this.ev('pariert', { e: t, x: t.x, z: t.z }); return true; }
    if (t.art === 'messer' && t.prop === 'messer' && vorn) { by.hp -= 12 * (1 - this.kit.vest); by.jolt = 1; by.stag = .2; this.ev('phurt', { x: t.x, z: t.z, klinge: 1, hard: 1 }); if (by.hp <= 0) { this.move1(by, 'fall'); this.end(false, 'down'); return true; } t.duel = Math.max(t.duel || 0, 2.5); this.ev('geschnitten', { e: t }); return true; }
    return false;
  },
  // Weggestoßen: löst den Griff, schlägt das Messer aus der Hand, öffnet die Deckung. Liefert true, wenn er dabei stehen bleibt
  stossArt(t) {
    if (t.klam) { t.klam = 0; this.ev('befreit', { e: t }); } if (t.art === 'messer' && t.prop === 'messer') { t.prop = null; t.art = 'schlag'; (this.things ??= []).push({ k: 'messer', x: t.x + .5, z: t.z + .3, rot: this.R() * 6 }); this.ev('entwaffnet', { e: t, x: t.x, z: t.z }); return true; } if (t.art === 'profi') { t.offen = 1.9; return true; } if (t.art === 'lockt') { t.lt = 0; } return false;
  },
};
export const kampf = W => {
  Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S)); const wound = W.prototype.wound, foe = W.prototype.foeStep, stoss = W.prototype.gestossen;
  W.prototype.wound = function (t, by, n) { if (n && this.pariert(t, by)) return; const k = t.klam; wound.call(this, t, by, n); if (t.state === 'down') { t.klam = 0; if (t.prop === 'messer') t.prop = null; } else if (k) { t.kx = t.kz = 0; t.stag = 0; } };
  W.prototype.foeStep = function (e, dt) { if (e.state === 'rush') { if (!e.art) this.artWahl(e); if (!e.stag && !this.over && this.artStep(e, dt)) return; } else if (e.klam) e.klam = 0; return foe.call(this, e, dt); };
  W.prototype.gestossen = function (t, by) { if (t.role === 'foe') { const steht = this.stossArt(t); if (steht) { const R = this.R; this.R = Object.assign(() => .999, R); stoss.call(this, t, by); this.R = R; return; } } return stoss.call(this, t, by); };
};
// Abschirmen kostet Kraft: in Ruhe wenig, unter Druck mehr, jeder abgefangene Schlag ein Stück
export const KRAFT = { ruhe: .035, druck: .085, block: .19, klinge: .28, leer: 1.5 };
