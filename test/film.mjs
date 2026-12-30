// Zwischensequenzen aller Aufträge: Kamera frei, Sätze in der Zeit, Gegner unsichtbar und ungenannt, danach steht alles wie vorher
import { Nav, buildProps } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js';
import { Film, FILME, gibt } from '../js/film.js'; import { BUCH, worte } from '../js/drehbuch.js';
const props = buildProps(), laut = process.argv.includes('-v'), wahl = process.argv.slice(2).filter(q => q[0] !== '-'); let fehl = 0; const F = (k, t) => { fehl++; console.log('FEHLER', k, t); };
const VERRAT = /angreif|attent|verräter|täter|schläger|krug|novak|kranich|entführ|scharfsch|kellner|caterer/i;
for (const k in BUCH) for (const [, t] of worte(k.replace('_ende', ''))) if (VERRAT.test(t)) F(k, 'verrät etwas: ' + t);
for (const id in MISSIONS) { if (wahl.length && !wahl.includes(id)) continue; const M = MISSIONS[id]; if (!gibt(id) && !FILME[M.film]) F(id, 'hat keine Eröffnung');
  for (const career of [{ moral: 1 }, { moral: -1 }]) for (const seed of [7, 21]) { M.besetze?.(career);
    const s = new Walk({ nav: new Nav([...props, ...solids(M)], without(M)), seed, mission: M, plan: M.akt ? planOf(M, career) : undefined, crowd: 24 });
    for (const k of [FILME[M.film] ? M.film : id, id + '_ende']) { if (!gibt(k)) continue;
      if (k.endsWith('_ende')) { s.resume(s.legs.length - 1); const z = s.goal; if (z) { Object.assign(s.vip, { x: z.x, z: z.z }); Object.assign(s.player, { x: z.x + .6, z: z.z + .6 }); } }
      const vor = JSON.stringify(s.ents.map(e => [e.id, e.x, e.y || 0, e.z, e.yaw])), f = new Film(k, s); if (!f.F) { F(k, 'keine Aufstellung gefunden'); continue; }
      const B = f.F.bild, gesagt = []; for (const w of f.F.wort) if (w[0] >= f.F.dur - .8) F(k, 'Satz zu spät'); let t = 0; const schlecht = new Set();
      while (!f.fertig && t < 90) { t += .05; gesagt.push(...f.step(.05)); for (const e of s.ents) if (e.role === 'foe' && (e.y || 0) > -20) F(k, 'Gegner sichtbar'); if (!f.F.sicht) continue;
        const b = B[f.bild], u0 = (f.t - b.t) / ((B[f.bild + 1]?.t ?? f.F.dur) - b.t), u = Math.min(1, u0) ** 2 * (3 - 2 * Math.min(1, u0)), m = (a, c) => a.map((v, i) => v + ((c || a)[i] - v) * u), K = m(b.k, b.k2), Z = m(b.z, b.z2); if (b.z2) { const l = Math.hypot(Z[0] - K[0], Z[2] - K[2]), q = Math.min(1, 3 / l); for (const i of [0, 1, 2]) Z[i] = K[i] + (Z[i] - K[i]) * q; } if (!f.F.sicht(K, Z)) schlecht.add(f.bild); for (const w of ['vip', 'ich']) if (!s.nav.free(f.fig[w].x, f.fig[w].z)) schlecht.add(w); }
      if (schlecht.size) F(k, 'verdeckt: ' + [...schlecht].join(' ')); if (gesagt.length !== f.F.wort.length) F(k, 'Sätze fehlen'); f.ende(); if (JSON.stringify(s.ents.map(e => [e.id, e.x, e.y || 0, e.z, e.yaw])) !== vor) F(k, 'Aufstellung nicht zurückgesetzt');
      if (laut && seed === 7 && career.moral > 0) console.log(k.padEnd(18), f.F.dur.toFixed(1), 's', B.length, 'Bilder', f.F.gut === false ? 'Ersatzbilder' : '', f.F.schnitt ? 'mit Gang' : ''); } } }
console.log(fehl ? fehl + ' Fehler' : 'Film: alles gut'); process.exit(fehl ? 1 : 0);
