// Regie: macht aus einem Drehbuch (js/drehbuch.js) eine Filmszene. Stellt die Figuren auf und sucht freie Kameraplätze.
import { clamp, yawTo } from './world.js'; import { ORTE } from './orte.js'; import { BUCH } from './drehbuch.js';
const RED = '_gestic_talk_neutral_01', IDLE = '_idle_neutral_01', SCHAU = 'm_idle_look_around_01';
export const hatSzene = k => !!BUCH[k];
// Lesezeit eines Satzes. Läuft die Stimme länger, wartet der Film auf sie
const lang = t => Math.max(1.9, t.length / 14.5 + .9);
// mehr = { bekannt, vip, du, froh, angst }: Erinnerung an den letzten Einsatz, kommt gleich nach dem ersten Bild
export function szene(k, sim, mehr) {
  const B0 = BUCH[k], E = mehr?.vip && !(mehr.ruf && B0.eigen) ? [['nah', 'VIP', mehr.vip, { froh: mehr.froh, angst: mehr.angst }], ['schulter', 'Du', mehr.du]] : [], C = B0.bild.filter((b, i) => !(B0.neu?.includes(i) && (mehr?.bekannt || E.length))), B = { ...B0, bild: [C[0], ...E, ...C.slice(1)] }, N = sim.nav, O = ORTE[sim.ort], innen = !!(sim.drin && O?.innen) || !!sim.inside, top = innen ? Math.min(6, (O?.innen ? O.kam || (O.top || 4) - .35 : 2.9)) - .25 : 30, end = k.endsWith('_ende'), v = sim.vip, p = sim.player;
  // Ist der Punkt frei, ist die Sicht frei? Höhe zählt: über Tische und Bänke schaut die Kamera hinweg
  const baum = N.props.filter(q => q.type === 'tree'), zu = (x, z, y, m) => { if (Math.abs(x) > 99 || z < -56 || z > 59 || y > top) return true; if (y > .9) for (const q of baum) if (Math.hypot(q.x - x, q.z - z) < (y > 1.9 ? 3.4 : 2.7) * (q.s || 1)) return true; for (const r of N.near(x, z)) if ((r.block || (r.h ?? 12) > y - .15) && x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return true; return false; };
  const sicht = (a, b) => { if (zu(a[0], a[2], a[1], .24)) return false; const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(l / .16); for (let i = 0; i < n; i++) { const u = i / n; if (l * (1 - u) < .4) break; if (zu(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, a[1] + (b[1] - a[1]) * u, .06)) return false; } return true; };
  const platz = (x, z) => !zu(x, z, .3, .34) && N.free(x, z), boden = (x, z) => sim.hoehe?.(x, z) || 0;
  const team = sim.team?.length ? sim.team : [], T = B.bild.some(b => b[0] === 'team') || team.length ? team : [];
  // Weg der Schutzperson für die letzte Einstellung
  const W = end ? null : sim.path, weg = s => { let i = 1; while (i < W.length - 1 && W[i].s < s) i++; const a = W[i - 1], b = W[i], u = clamp((s - a.s) / Math.max(.01, b.s - a.s), 0, 1); return [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u]; };
  // Aufstellung: A steht am Ausgangspunkt oder in der Nähe, B dort, wo die meisten Kameraplätze frei sind
  const plaetze = (A, w, s) => {
    const d = [Math.sin(w), Math.cos(w)], n = [d[1] * s, -d[0] * s], Q = [A[0] + d[0] * 1.3, A[1] + d[1] * 1.3], ha = boden(A[0], A[1]), hb = boden(...Q), P = (o, a, b, h) => [o[0] + d[0] * a + n[0] * b, h, o[1] + d[1] * a + n[1] * b], ka = v => [v[0], (v === A ? ha : hb) + 1.55, v[1]], M = [(A[0] + Q[0]) / 2, (A[1] + Q[1]) / 2], h = ha;
    const L = {
      nahA: { k: P(A, 1.05, .78, h + 1.52), k2: P(A, .98, .7, h + 1.52), z: ka(A), f: 32, f2: 28 }, nahB: { k: P(Q, -1.05, .78, h + 1.55), k2: P(Q, -.98, .7, h + 1.55), z: ka(Q), f: 32, f2: 28 },
      schulterB: { k: P(A, -.62, .52, h + 1.64), k2: P(A, -.56, .5, h + 1.64), z: ka(Q), f: 36, f2: 33 }, schulterA: { k: P(Q, .62, .52, h + 1.64), k2: P(Q, .56, .5, h + 1.64), z: ka(A), f: 36, f2: 33 },
      profilA: { k: P(A, .12, 1.45, h + 1.5), k2: P(A, .3, 1.35, h + 1.5), z: P(A, .12, 0, h + 1.48), f: 33, f2: 30 }, profilB: { k: P(Q, -.12, 1.45, h + 1.52), k2: P(Q, -.3, 1.35, h + 1.52), z: P(Q, -.12, 0, h + 1.5), f: 33, f2: 30 },
      tiefA: { k: P(A, 1, 1.05, h + .62), k2: P(A, .95, .95, h + .7), z: [A[0], h + 1.4, A[1]], f: 46, f2: 42 }, tiefB: { k: P(Q, -1, 1.05, h + .62), k2: P(Q, -.95, .95, h + .7), z: [Q[0], h + 1.42, Q[1]], f: 46, f2: 42 },
      zwei: { k: [M[0] + n[0] * 2.7, h + 1.45, M[1] + n[1] * 2.7], k2: [M[0] + n[0] * 2.3, h + 1.45, M[1] + n[1] * 2.3], z: [M[0], h + 1.32, M[1]], f: 42, f2: 40 },
    }; return { A, Q, w, s, d, n, M, h, L };
  };
  const reihe = B.bild.map(b => [b, typeof b[1] === 'string' ? b[1] : null]), art = (b, w) => b[0] + ((b[3]?.wer || (w === 'Du' ? 'ich' : 'vip')) === 'ich' ? 'B' : 'A'), brauch = new Set(reihe.flatMap(([b, w]) => ['nah', 'schulter', 'profil', 'tief'].includes(b[0]) ? [art(b, w || (b[2]?.wer === 'ich' ? 'Du' : 'VIP'))] : b[0] === 'zwei' ? ['zwei'] : []));
  const mitte = end ? [p, v, sim.goal].filter(q => q && Number.isFinite(q.x)) : [v, p]; let best = null;
  suche: for (const c of mitte) for (let r = 0; r < (end ? 9 : 5); r += 1) for (let i = 0; i < (r ? 8 : 1); i++) {
    const A = [c.x + Math.sin(i * .785) * r, c.z + Math.cos(i * .785) * r]; if (!platz(...A) || r && !N.sight(c.x, c.z, A[0], A[1]) || end && boden(...A) !== boden(c.x, c.z)) continue;
    for (let j = 0; j < 16; j++) for (const s of [1, -1]) { const S = plaetze(A, j * .3927, s); if (!platz(...S.Q) || Math.abs(boden(...S.Q) - S.h) > .05) continue; let g = -r * .35; for (const q of brauch) g += sicht(S.L[q].k, S.L[q].z) && sicht(S.L[q].k2, S.L[q].z) ? 1 : 0; if (!best || g > best.g + .01) best = { ...S, g }; if (best.g >= brauch.size - .01) break suche; }
  }
  if (!best) return null; const { A, Q, d, n, M, h, L } = best, ya = yawTo(d[0], d[1]), yb = yawTo(-d[0], -d[1]);
  // Totale: möglichst weit weg und mit freier Sicht auf beide
  const rund = (y0, weit) => { const z = [M[0], h + 1.15, M[1]]; for (const D of weit) for (const hh of y0) for (let i = 0; i < 24; i++) { const a = best.w + Math.PI / 2 * best.s + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .2618, k = [M[0] + Math.sin(a) * D, Math.min(top - .1, h + hh), M[1] + Math.cos(a) * D]; if (sicht(k, z) && sicht(k, [A[0], h + 1.3, A[1]]) && sicht(k, [Q[0], h + 1.3, Q[1]])) { const k2 = [M[0] + Math.sin(a + .1) * D * .82, k[1] * .5 + (h + 1.6) * .5, M[1] + Math.cos(a + .1) * D * .82]; return { k, k2: [...Array(61).keys()].map(i => i / 60).every(u => sicht(k.map((v, i) => v + (k2[i] - v) * u), z)) ? k2 : k, z, f: 46, f2: 42 }; } } return null; };
  // Team: hinter der Schutzperson oder der Hauptfigur, nie zwischen Kamera und Gesicht
  const te = T.map((e, i) => { for (const D of [2.6, 3.2, 2.1, 3.8]) for (const a of i ? [2.5, 2.1, 2.9, 1.7, -2.5, -2.9] : [-2.5, -2.9, -2.1, 2.9, 2.5, -1.7]) { const w = best.w + a * best.s, x = A[0] + Math.sin(w) * D, z = A[1] + Math.cos(w) * D; if (!platz(x, z) || !N.sight(A[0], A[1], x, z) || Math.abs(boden(x, z) - h) > .05) continue; const y = yawTo(M[0] - x, M[1] - z), f = [-Math.sin(y), -Math.cos(y)]; for (const s of [1, -1]) { const k = [x + f[0] * 1.25 - f[1] * .5 * s, h + 1.54, z + f[1] * 1.25 + f[0] * .5 * s]; if (sicht(k, [x, h + 1.5, z])) return { x, z, y, b: { k, k2: [x + f[0] * 1.15 - f[1] * .45 * s, h + 1.54, z + f[1] * 1.15 + f[0] * .45 * s], z: [x, h + 1.51, z], f: 35, f2: 32 } }; } } return null; }); for (let i = 1; i < te.length; i++) if (te[i] && te[0] && Math.hypot(te[i].x - te[0].x, te[i].z - te[0].z) < .8) te[i] = null;
  const F = { titel: [], spur: { vip: [[0, A[0], A[1], h]], ich: [[0, Q[0], Q[1], h]] }, dreh: { vip: [[0, ya]], ich: [[0, yb]] }, pose: { vip: [[0, IDLE]], ich: [[0, IDLE]] }, blick: { vip: [[0, 'ich']], ich: [[0, 'vip']] }, mimik: { vip: [[0, {}]], ich: [[0, {}]] }, bild: [], wort: [], fern: [] };
  T.forEach((e, i) => { const w = 'team' + i, q = te[i]; if (q) { F.spur[w] = [[0, q.x, q.z, h]]; F.dreh[w] = [[0, q.y]]; F.pose[w] = [[0, i ? SCHAU : IDLE]]; F.blick[w] = [[0, null]]; F.mimik[w] = [[0, {}]]; } else F.fern.push(w); });
  let t = 0; const nacht = innen || /night|rain|evening/.test(sim.legs[Math.max(0, sim.leg)]?.zeit || sim.m?.time || '');
  reihe.forEach(([b, w], nr) => {
    const [bild] = b, text = w && (typeof b[2] === 'string' ? b[2] : b[2][sim.men?.flags?.ende] || Object.values(b[2])[0]), o = (w ? b[3] : b[2]) || {}, sek = w ? lang(text) + (bild === 'vorn' || bild === 'ruecken' ? .5 : 0) : b[1], wen = o.wer || (w === 'Du' ? 'ich' : w === 'Jannis' ? 'team1' : w === 'Mira' ? 'team0' : 'vip'), X = wen === 'ich' ? 'B' : 'A'; let S = null;
    const gehen = (bild === 'vorn' || bild === 'ruecken') && !o.steht && W;
    if (bild === 'total' || bild === 'boden') S = rund(bild === 'boden' ? [.35, .6, 1.2] : innen ? [2.6, 2.1, 1.7] : [4.6, 3.2, 2], bild === 'boden' ? [5, 4, 3.2, 2.6] : [10, 8, 6.4, 5, 4, 3.2]);
    else if (bild === 'team') S = te[wen === 'team1' ? 1 : 0]?.b;
    else if (gehen) { // Beide gehen los. Kamera vor ihnen oder in ihrem Rücken
      const s0 = Math.min(1.2, sim.len * .1), v0 = 1.25, a = weg(s0), e = weg(s0 + v0 * sek), l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, g = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], q = [-g[1], g[0]]; let sd = 0; for (const c of [1, -1]) if (!sd && [0, .125, .25, .375, .5, .625, .75, .875, 1].every(u => platz(a[0] + (e[0] - a[0]) * u + q[0] * c * .95 - g[0] * .35, a[1] + (e[1] - a[1]) * u + q[1] * c * .95 - g[1] * .35))) sd = c;
      if (sd && l > 1 && N.walkLine(a[0], a[1], e[0], e[1])) { const y = boden(...a), kopf = [(a[0] + e[0]) / 2, y + 1.3, (a[1] + e[1]) / 2], K = bild === 'vorn' ? [[5.6, .5], [4.8, -.4], [5.2, 0], [4.2, .3]] : [[-3, .5], [-2.6, -.4], [-2.2, .2], [-1.8, .4]];
        for (const [c, f] of K) { const k = [a[0] + g[0] * c + q[0] * f, y + (bild === 'vorn' ? 1.35 : 1.6), a[1] + g[1] * c + q[1] * f], m = bild === 'vorn' ? .75 : .8, k2 = [k[0] + (e[0] - a[0]) * m, k[1], k[2] + (e[1] - a[1]) * m]; if (sicht(k, kopf) && sicht(k2, kopf)) { S = { k, k2, z: [a[0] + q[0] * sd * .4, y + 1.35, a[1] + q[1] * sd * .4], z2: [e[0] + q[0] * sd * .4, y + 1.35, e[1] + q[1] * sd * .4], f: 42, f2: 38 }; break; } }
        if (S) { if (bild === 'ruecken') { S.z = [a[0] + g[0] * 5, y + 1.25, a[1] + g[1] * 5]; S.z2 = [e[0] + g[0] * 5, y + 1.25, e[1] + g[1] * 5]; } F.spur.vip.push([t - .01, A[0], A[1], h], [t, a[0], a[1], y], [t + sek, e[0], e[1], y]); F.spur.ich.push([t - .01, Q[0], Q[1], h], [t, a[0] + q[0] * sd * .95 - g[0] * .35, a[1] + q[1] * sd * .95 - g[1] * .35, y], [t + sek, e[0] + q[0] * sd * .95 - g[0] * .35, e[1] + q[1] * sd * .95 - g[1] * .35, y]); for (const f of ['vip', 'ich']) { F.pose[f].push([t, null]); F.dreh[f].push([t, yawTo(g[0], g[1])]); } F.blick.ich.push([t, null]); if (!w) F.blick.vip.push([t, null]); F.schnitt = t; } }
    } else if (bild === 'zwei' || bild === 'ruecken' || bild === 'vorn') S = L.zwei; else S = L[bild + X];
    // Passt das Bild hier nicht, kommt das nächstbeste, das frei ist
    if (!S || bild !== 'team' && !gehen && bild !== 'total' && bild !== 'boden' && !(sicht(S.k, S.z) && sicht(S.k2 || S.k, S.z))) S = [L['nah' + X], L.zwei, L['schulter' + X], L['profil' + X], L['tief' + X]].find(q => sicht(q.k, q.z) && sicht(q.k2, q.z)) || rund([1.7, 1.4], [3, 2.4, 1.9]) || S || L['nah' + X];
    const c = { t, ...S }; if (nacht) { const e = S.k2 || S.k, g = Math.hypot(e[0] - S.z[0], e[2] - S.z[2]); c.l = [e[0] + (S.z[0] - e[0]) * .15 + n[0] * .3, Math.min(top, h + 2.2), e[2] + (S.z[2] - e[2]) * .15 + n[1] * .3, clamp(g * g * 3.3, 4.5, 24)]; } F.bild.push(c);
    const ziel = F.pose[wen] ? wen : 'vip'; if (o.pose) F.pose[ziel].push([t, o.pose]); if (w) { F.wort.push([t + .35, w, text]); if (!gehen || !F.schnitt) { F.pose[ziel].push([t + .2, RED]); if (o.pose === undefined) F.pose[ziel].push([t + sek - .5, IDLE]); } if (F.blick[ziel] && ziel.startsWith('team')) F.blick[ziel].push([t, 'vip']); } F.mimik[ziel]?.push([t, { froh: o.froh, angst: o.angst }]); if (o.froh && bild === 'zwei' && !w) F.mimik.ich.push([t, { froh: o.froh * .7 }]); t += sek;
  });
  F.dur = t + .2; F.titel.push([.5, Math.max(3, F.bild[1]?.t || 3) + .4, B.titel]); if (B.schluss) F.titel.push([t - 2.8, t, B.schluss]); for (const w in F.pose) F.pose[w].sort((a, b) => a[0] - b[0]);
  F.gut = best.g + 1e-6 >= brauch.size; F.sicht = sicht; return F;
}
