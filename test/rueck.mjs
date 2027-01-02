// Auswertung: Jeder Einsatz liefert stimmige Einträge. node test/rueck.mjs [0 grob | 1 klug]
import { schlag, ziel } from './kampfbot.mjs'; import { Nav, buildProps, dist, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js'; import { auswertung, ausschnitt } from '../js/rueck.js';
let bad = 0; const err = (...a) => { bad++; console.log('FEHLER', ...a); }, Z = {};
// Jede Mission muss sich auswerten lassen, auch die ohne Baukasten und die Probefahrt ohne Auftrag
for (const M of [null, ...Object.values(MISSIONS)]) for (const win of [true, false]) { const s = new Walk({ nav: new Nav([...buildProps(), ...(M ? solids(M) : [])], M ? without(M) : undefined), seed: 3, mission: M?.legs ? M : null, plan: M?.akt ? planOf(M, {}) : undefined, crowd: 4 }); for (let n = 0; n < 60; n++) s.step(1 / 60, { mx: 0, mz: 0, yaw: 0 }); s.end(win, win ? '' : 'vip'); try { auswertung(s); if (!s.name) err(M?.id, 'kein Name'); } catch (e) { err(M?.id || 'ohne Auftrag', e.message); } }
for (const [id, M] of Object.entries(MISSIONS)) {
  if (!M.akt) continue; for (const klug of process.argv[2] ? [+process.argv[2]] : [0, 1]) {
    const s = new Walk({ nav: new Nav([...buildProps(), ...solids(M)], without(M)), seed: 11 + klug, mission: M, plan: planOf(M, {}), crowd: M.crowd }), p = s.player, v = s.vip, i = { mx: 0, mz: 0, yaw: 0 }; s.karte = 'x';
    for (let n = 0; n < 60 * 420 && !s.over; n++) {
      if (s.scene?.k === 'fahrt') { s.gefahren(90); continue; } if (s.scene?.opts) s.pick(0); if (klug && n % 20 === 0 && !s.alarm) { const e = s.ents.find(e => e.state === 'spy' && dist(e, p) < 7); if (e) { e.obs = 2.5; s.talk(e); } if (s.schuetze?.st === 'zielt') s.order('down'); else if (s.cmd === 'down') s.order('free'); }
      const R = ziel(s), g = R || v; i.strike = i.shove = false; if (R) schlag(s, i, R, n); const P = s.nav.walkLine(p.x, p.z, g.x, g.z) ? null : s.nav.path(p.x, p.z, g.x, g.z), q = P?.find(o => Math.hypot(o.x - p.x, o.z - p.z) > .7) || g; if (dist(p, g) > .3) i.yaw = yawTo(q.x - p.x, q.z - p.z); i.mz = dist(p, g) > (R ? 1 : 1.8) ? 1 : 0; i.sprint = dist(p, g) > 5; s.step(1 / 60, i); s.events.length = 0;
    }
    const A = auswertung(s); for (const q of A.L) { const T = q.titel + q.text; if (/undefined|NaN|null|\{n\}/.test(T) || !q.m || !(q.t >= 0 && q.t <= A.ende + .1)) err(id, JSON.stringify([q.t, q.titel, q.text])); if (q.F?.known != null && q.art !== 'gut') err(id, 'erkannt, aber als Fehler gezählt'); if (q.m.leg == null || !ausschnitt(s, q).spur.length) err(id, 'keine Spur', q.titel, q.t.toFixed(1)); const k = q.titel.replace(/^.*getroffen.*/, 'Treffer'); Z[k] = (Z[k] || 0) + 1; }
    if (s.over && !A.L.length) err(id, 'leer'); if (process.env.V) { console.log('\n' + id, klug ? 'klug' : 'grob', s.over?.win, 'Punkte im Band', s.band.spur.length); for (const q of A.L) console.log('  ', q.art, q.t.toFixed(0), q.titel, '|', q.text); }
  }
}
console.log(JSON.stringify(Z)); process.exitCode = bad ? 1 : 0;
