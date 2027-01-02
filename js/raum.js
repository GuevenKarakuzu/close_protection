// Wandgestaltung eines Raums: Täfelung mit Leiste und Kassetten, Stuck unter der Decke, auf Wunsch Balken und Wandfelder. Türen bleiben frei, Fenster und Bilder sitzen darüber
import { ORTE } from './orte.js';
export const raum = (id, holz, leiste, o = {}) => {
  const q = ORTE[id], [x0, z0, x1, z1] = q.r, H = q.top, h = o.h ?? 1.05, stuck = o.stuck ?? 0xf0e8d8, L = [], T = q.teile.filter(t => t[0] === 'tuer'), B = q.teile.filter(t => ['bild', 'neon', 'leinwand', 'banner', 'fenster', 'vorhang'].includes(t[0]));
  for (const [laengs, w, n] of [[1, z0, 1], [1, z1, -1], [0, x0, 1], [0, x1, -1]]) {
    const von = laengs ? x0 : z0, bis = laengs ? x1 : z1, mitte = t => laengs ? t[1] : t[2], an = t => typeof t[1] === 'number' && Math.abs((laengs ? t[2] : t[1]) - w) < .5;
    const leg = (l, hh, d, m, y, c) => L.push(laengs ? [l, hh, d, m, y, w + n * (.02 + d / 2), c] : [d, hh, l, w + n * (.02 + d / 2), y, m, c]);
    const luecken = T.filter(an).map(t => { const b = t[3].tor ? 2.3 : t[3].zimmer ? .75 : 1.45; return [mitte(t) - b, mitte(t) + b]; }).sort((a, b) => a[0] - b[0]); let a = von + .1;
    for (const [u, v] of [...luecken, [bis - .1, bis]]) {
      const l = u - a; if (l > .5) { leg(l, h, .03, a + l / 2, h / 2, holz); leg(l, .06, .07, a + l / 2, h + .02, leiste); leg(l, .12, .05, a + l / 2, .06, leiste); const k = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= k; i++) leg(.07, h - .1, .045, a + .04 + (l - .08) * i / k, h / 2, leiste); }
      a = Math.max(a, v);
    }
    leg(bis - von - .1, .14, .14, (von + bis) / 2, H - .1, stuck); leg(bis - von - .1, .05, .07, (von + bis) / 2, H - .3, stuck);
    // Wandfelder nur dort, wo nichts hängt
    if (o.feld) { const k = Math.floor((bis - von) / 3.2), y0 = h + .3, y1 = Math.min(H - .55, o.hoch ?? 4.2), y = (y0 + y1) / 2; for (let i = 0; i < k; i++) { const m = von + (bis - von) * (i + .5) / k; if ([...T, ...B].filter(an).some(t => Math.abs(mitte(t) - m) < 1.15 + (t[3].w || 1.8) / 2)) continue; for (const s of [-1, 1]) { leg(.05, y1 - y0, .03, m + s, y, o.feld); leg(2.05, .05, .03, m, s < 0 ? y0 : y1, o.feld); } } }
  }
  if (o.balken) { const k = Math.round((x1 - x0) / o.balken); for (let i = 1; i < k; i++) L.push([.22, .24, z1 - z0 - .1, x0 + (x1 - x0) * i / k, H - .13, (z0 + z1) / 2, holz]); }
  return ['dinge', { rauh: o.rauh ?? .6, L }];
};
