// Rettung in Zeitlupe (Tournee). node test/hecht.mjs
import { Nav, buildProps } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js';
const M = MISSIONS.tournee, stadt = new Nav([...buildProps(), ...solids(M)], without(M)); let bad = 0;
// wann: Sekunden, die der Schütze noch zielt, wenn die Taste fällt. -1: erst im Zeitfenster, null: nie. ort: wo du stehst
for (const [name, wann, ort, soll] of [['früh', 2, [0, 5], 1], ['im Fenster', -1, [0, 5], 2], ['von der Seite', -1, [3, 5], 2], ['nie', null, [0, 5], 0], ['zu weit', 1, [11.6, 6.4], 0], ['Runter', 'down', [0, 5], 0]]) {
  const s = new Walk({ nav: stadt, seed: 5, mission: M, plan: planOf(M, {}), crowd: M.crowd }), i = { mx: 0, mz: 0, yaw: 0 }, p = s.player, v = s.vip; Object.assign(v, { x: 0, z: -4.8 }); Object.assign(p, { x: 1, z: -5 }); let n = 0, echt = 0, da = 0, ev = []; for (const m of s.men) m.gone = 1; s.ents = s.ents.filter(e => e.role !== 'foe');
  while (n++ < 60 * 90 && !s.over && s.leg === 0) {
    const X = s.scene; if (X?.ph === 'da' && X.t < 24) { X.b = X.b.filter(b => b.t > 20); [p.x, p.z] = ort; } i.shield = false; const Z = s.schuetze; if (Z?.st === 'zielt') { da = 1; if (wann === 'down') { if (Z.t < 2) s.order('down'); } else if (wann > 0 && Z.t < wann || wann === -1 && s.hecht?.st === 'fenster' && s.hecht.t < .1) i.shield = true; } else if (da && s.cmd === 'down') s.order('free');
    const k = s.lupe; echt += s.hecht ? 1 / 60 / k : 0; s.step(1 / 60, i); if (![p.x, p.z, p.y ?? 0, v.x, v.z].every(Number.isFinite)) throw new Error('NaN'); for (const e of s.events) if (['fenster', 'hecht', 'schuss', 'gerettet', 'schnitt', 'hurt', 'du'].includes(e.k)) ev.push(e.k); s.events.length = 0;
  }
  const r = s.stats.rettung || 0, ok = r === soll && da && !s.over && s.leg === 1 && (name === 'nie' ? v.hp < 70 : name === 'zu weit' || v.hp > 95) && (!r || s.nav.free(p.x, p.z)) && !p.fixed && !(p.y > 0) && !s.hecht; if (!ok) bad++; console.log(ok ? 'ok ' : 'FEHLER', name, 'Rettung', r, 'NOVA', v.hp | 0, 'ich', p.hp | 0, 'Etappe', s.leg, 'Zeitlupe', echt.toFixed(1), 's', ev.join(' '));
}
console.log(bad); process.exitCode = bad ? 1 : 0;
