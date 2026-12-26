// Einsatzplan der Zeugin: Eingang, Weg über das Straßennetz, Vorbereitung. Dazu die Risiko-Ebenen der Karte, Miras Kommentar und die Fahrspuren des Transporters. Reine Daten.
import { NODES, ADJ, edgeOf } from './world.js';
import { measure, along } from './plan.js';
export const DEFAULT = { tor: 'haupt', via: [], prep: 'posten' };
export const TORE = {
  haupt: { name: 'Haupteingang', text: 'Am Marktplatz. Viele Leute, viel Platz, und die Presse kennt die Treppe.' },
  hinten: { name: 'Seiteneingang', text: 'Im Gerbergang. Kürzer und still. Dort wartet niemand, dort hilft auch niemand.' },
};
export const PREPS = {
  posten: { name: 'Mira hält Ausschau', text: 'Sie sitzt in einem Fenster über der Altstadt und meldet Wagen per Funk.' },
  poller: { name: 'Poller hochfahren', text: 'Rathausgasse und Lange Gasse sind von Westen und Süden zu. Die Zufahrt im Osten braucht die Feuerwehr.' },
  mantel: { name: 'Falsche Fährte', text: 'Eine Kollegin mit gleichem Mantel verlässt das Haus zehn Minuten vor euch.' },
};
export const EBENEN = { alles: 'Gesamt', zufahrt: 'Zufahrt', zeugen: 'Zeugen', flucht: 'Auswege' };
export const LEGENDE = { alles: ['Ruhig', 'Mit Vorsicht', 'Heikel'], zufahrt: ['Kein Wagen passt durch', 'Passt gerade so', 'Freie Zufahrt'], zeugen: ['Viele Leute', 'Einzelne', 'Niemand'], flucht: ['Überall Seitenwege', 'Einzelne', 'Kein Ausweg'] };
export const FRIST = 300, TEMPO = 1.3; // Einlass in fünf Minuten
const END = { haupt: { x: 56, z: -32.3 }, hinten: { x: 56, z: -53.4 } }, START = { x: -85.5, z: -54.4 };
// Kreuzungen, die man auf der Karte antippen kann
export const TAPS = ['n1', 'n2', 'n3', 'n4', 'n5', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'h3', 'h5', 's1', 's3', 's4', 's5', 's6', 's7', 'k2'];
export const valid = p => { const o = { ...DEFAULT, ...p }; return { tor: Object.hasOwn(TORE, o.tor) ? o.tor : DEFAULT.tor, prep: Object.hasOwn(PREPS, o.prep) ? o.prep : DEFAULT.prep, via: Array.isArray(o.via) ? o.via.filter((v, i, A) => TAPS.includes(v) && A.indexOf(v) === i).slice(0, 4) : [] }; };
// Kürzester Weg, der ungern zweimal durch dieselbe Straße führt
function walk(from, to, used) {
  const D = { [from]: 0 }, P = {}, Q = new Set([from]); while (Q.size) { let u = null; for (const q of Q) if (u === null || D[q] < D[u]) u = q; Q.delete(u); if (u === to) break; for (const { to: v, e } of ADJ[u]) { const nd = D[u] + e.len * (used.has(e) ? 5 : 1); if (nd < (D[v] ?? 1e9) - 1e-9) { D[v] = nd; P[v] = u; Q.add(v); } } }
  const K = [to]; while (K[0] !== from) K.unshift(P[K[0]]); K.slice(1).forEach((k, i) => used.add(edgeOf(K[i], k))); return [K, D[to]];
}
const orders = L => L.length < 2 ? [L] : L.flatMap((v, i) => orders([...L.slice(0, i), ...L.slice(i + 1)]).map(r => [v, ...r]));
function tour(end, via) { let best = null; for (const o of orders(via)) { const used = new Set(), K = ['wohnung']; let c = 0; for (const k of [...o, end]) { if (K.at(-1) === k) continue; const [q, d] = walk(K.at(-1), k, used); K.push(...q.slice(1)); c += d; } if (!best || c < best[1]) best = [K, c]; } return best; }
// Weg als Knotenliste. Der Seiteneingang liegt zwischen zwei Kreuzungen und ist von beiden Seiten erreichbar
let memo = {}; export function keys(p) { const id = p.tor + p.via.join(); return memo[id] ??= p.tor === 'haupt' ? tour('rathaus', p.via)[0] : ['n4', 'n5'].map(e => { const [K, c] = tour(e, p.via); return [K, c + Math.abs(NODES[e][0] - END.hinten.x)]; }).sort((a, b) => a[1] - b[1])[0][0]; }
const pt = k => ({ x: NODES[k][0], z: NODES[k][1] });
export const points = p => [START, ...keys(p).slice(1).map(pt), END[p.tor]];
// Antippen: Wegpunkt setzen oder wieder lösen
export function toggle(p, k) { const via = p.via.includes(k) ? p.via.filter(v => v !== k) : keys(p).includes(k) ? p.via : [...p.via, k].slice(-4); return { via }; }
// Stufe 0 bis 2 je Straße und Ebene. Poller nehmen den Wagen die Zufahrt von Westen und Süden
export function risk(e, a, b, prep) {
  const shut = prep === 'poller', mid = (a.x + b.x) / 2, w = e.w, zufahrt = e.s === 'gerber' ? mid > 27.1 ? 1 : 0 : w < 10 ? 0 : shut && (e.s === 'rathausg' || e.s === 'main' && mid < 30) ? 0 : 2;
  const zeugen = e.crowd >= .6 ? 0 : e.crowd >= .3 ? 1 : 2, flucht = e.exits >= .7 ? 0 : e.exits >= .3 ? 1 : 2, n = zufahrt + zeugen + flucht; return { zufahrt, zeugen, flucht, alles: n >= 4 ? 2 : n >= 2 ? 1 : 0 };
}
// Abschnitte des Weges mit Straße, Länge und Risiko
export function parts(p) {
  const K = keys(p), L = []; let a = START; K.slice(1).forEach((k, i) => { const e = edgeOf(K[i], k), b = pt(k); L.push({ a, b, e, len: Math.hypot(b.x - a.x, b.z - a.z), r: risk(e, a, b, p.prep) }); a = b; });
  const b = END[p.tor]; if (p.tor === 'hinten') { const e = edgeOf('n4', 'n5'); L.push({ a, b, e, len: Math.hypot(b.x - a.x, b.z - a.z), r: risk(e, a, b, p.prep) }); } return L;
}
// Anteil des Weges je Ebene, 0 bis 1. Dazu Länge und geschätzte Minuten
export function profile(p) { const L = parts(p), len = L.reduce((s, q) => s + q.len, 0), o = { len: Math.round(len), min: len / TEMPO / 60 + .9 }; for (const k of ['zufahrt', 'zeugen', 'flucht']) o[k] = L.reduce((s, q) => s + q.len * q.r[k] / 2, 0) / len; return o; }
export const late = p => profile(p).min * 60 > FRIST;
// Mira liest den Plan gegen. Sie sagt, was ihr auffällt, nicht was passieren wird
export function review(p) {
  const L = [], P = parts(p), sum = f => P.filter(f).reduce((s, q) => s + q.len, 0), name = f => { const M = {}; for (const q of P) if (f(q)) M[q.e.name] = (M[q.e.name] || 0) + q.len; return Object.entries(M).sort((a, b) => b[1] - a[1])[0]?.[0]; }, m = x => Math.round(x / 10) * 10, blind = q => q.r.flucht === 2, open = q => q.r.zufahrt === 2, alone = q => q.r.zeugen === 2, t = profile(p);
  L.push(p.tor === 'haupt' ? 'Vor dem Haupteingang steht heute die Presse. Kameras schrecken ab, aber sie halten Dr. Reiter auch auf.' : 'Der Seiteneingang liegt im Gerbergang. Von Osten her passt dort gerade so ein Wagen hinein.');
  if (sum(alone) > t.len * .55) L.push(`Auf ${m(sum(alone))} Metern sieht euch kein Mensch, vor allem ${name(alone) === 'Gerbergang' ? 'im Gerbergang' : name(alone) === 'Durchgang' ? 'im Durchgang' : 'in der ' + name(alone)}. Dafür kommt dort kaum ein Wagen hin.`); else if (sum(open) > t.len * .5) { const n = name(open); L.push(`Auf ${m(sum(open))} Metern kommt jeder Wagen an euch heran, am meisten ${n === 'Marktplatz' ? 'auf dem Marktplatz' : 'in der ' + n}. Haltet euch an die Hauswände.`); } else L.push(`Eine gute Mischung. Aufpassen würde ich überall, wo ihr aus einer Gasse auf eine breite Straße tretet.`);
  L.push({ posten: 'Ich melde mich, sobald ein Wagen in die Altstadt einbiegt. Mehr als ein paar Sekunden schenke ich dir damit nicht.', poller: 'Mit den Pollern bleibt nur die Zufahrt im Osten. Dann wissen wir wenigstens, woher einer kommt.', mantel: 'Wer das Haus beobachtet, muss sich entscheiden. Vielleicht teilen sie sich auf.' }[p.prep]);
  if (late(p)) L.push('Zu weit. So seid ihr nicht rechtzeitig zum Einlass da.'); else if (t.min * 60 > FRIST - 45) L.push('Das wird knapp bis zum Einlass. Trödeln dürft ihr nicht.'); return L;
}
export function legs(p) { p = valid(p); return [{ name: 'Landgericht', at: 'vor dem Gericht', to: p.tor === 'haupt' ? 'rathaus' : 'n4', end: END[p.tor], p: points(p), meets: 0, goal: 'Bring Dr. Reiter zum Gericht', near: 'Bleib bei ihr bis zur Tür' }]; }
// ---------- Fahrspuren des Transporters ----------
const OST = [[125, 51.6], [99, 51.6], [95, 46], [95, 11], [91, 6.1], [88, 6], [82, 3.35]], WEST = [[-125, 51.6], [-99, 51.6], [-94, 46], [-94, 11], [-90, 6.1], [-86, 6], [-80, 3.6]], GASSE = [[30, 3.65], [42, 3.65], [68, 3.35]];
const lane = L => measure(L.map(([x, z]) => ({ x, z })));
export const SPUR = {
  wohnung: { p: lane([[-94, -53], [-94, 42], [-97, 50], [-102, 51.6], [-125, 51.6]]) },
  westen: { p: lane([...WEST, ...GASSE, ...OST.slice().reverse()]), ok: q => Math.abs(q.x) < 78, shut: 1, durch: 1 },
  osten: { p: lane([...OST, ...GASSE.slice().reverse(), ...WEST.slice().reverse()]), ok: (q, s) => Math.abs(q.x) < 78 && (!s || q.x > 34), durch: 1 },
  rathaus: { p: lane([[125, 51.6], [34, 51.6], [30, 47], [30, 41], [27, 36], [27, -52]]), ok: q => q.z > -51 && q.z < 34, shut: 1 },
  markt: { p: lane([...OST, [62, 3.4], [57, 2], [54.8, -2], [54.8, -25]]), ok: q => q.z < -3 && q.z > -24 },
  gerber: { p: lane([[125, 51.6], [99, 51.6], [95, 46], [95, -49], [92, -54.2], [86, -55.4], [33, -55.4]]), ok: q => q.z < -55 && q.x > 36 },
};
export const nearest = (p, q, a = 0, b = p.at(-1).s) => { let r = null; for (let s = a; s <= b; s += .5) { const c = along(p, s), d = Math.hypot(c.x - q.x, c.z - q.z); if (!r || d < r.d) r = { s, d, x: c.x, z: c.z }; } return r; };
