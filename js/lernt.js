// Der Gegner lernt mit: Aus deinen letzten Einsätzen merkt er sich Seite, Position und Abstand und nutzt höchstens zwei Gewohnheiten aus.
// akte = { n, seite, vorn, abst, mal: { auftrag: Anzahl } }, liegt im Spielstand. Ohne Akte verhält sich alles wie bisher
import { dist, clamp } from './world.js';
const r2 = v => Math.round(v * 100) / 100;
// Aus den Messwerten eines Einsatzes wird die neue Akte. Der letzte Einsatz zählt so viel wie alle davor
export function merke(akte, sim) {
  const A = { n: 0, seite: 0, vorn: 0, abst: 0, ...akte, mal: { ...akte?.mal } }, H = sim.habe, id = sim.m?.id || 'wiegen'; A.mal[id] = (A.mal[id] || 0) + 1; if (!H || H.n < 60) return A;
  for (const k of ['seite', 'vorn', 'abst']) A[k] = r2(A.n ? A[k] * .5 + H[k] / H.n * .5 : H[k] / H.n); A.n++; return A;
}
// Die auffälligsten Gewohnheiten, höchstens zwei
export function gewohnheiten(A) {
  if (!A || A.n < 2) return []; const L = []; if (Math.abs(A.seite) > .5) L.push([A.seite > 0 ? 'rechts' : 'links', Math.abs(A.seite) / .5]); if (A.vorn < -.9) L.push(['hinten', -A.vorn / .9]); else if (A.vorn > .9) L.push(['vorn', A.vorn / .9]); if (A.abst > 3.4) L.push(['weit', A.abst / 3.4]);
  return L.sort((a, b) => b[1] - a[1]).slice(0, 2).map(q => q[0]);
}
const HOERT = { rechts: 'Jemand hat sich nach dir erkundigt. Er wusste sogar, auf welcher Seite du gehst.', links: 'Jemand hat sich nach dir erkundigt. Er wusste sogar, auf welcher Seite du gehst.', hinten: 'Ein Foto von deinem letzten Einsatz macht die Runde. Darauf bist du nur im Hintergrund zu sehen.', vorn: 'Ein Foto von deinem letzten Einsatz macht die Runde. Es zeigt, was du hinter dir nicht siehst.', weit: 'Jemand hat deine Einsätze gefilmt. Ihn interessiert vor allem der Platz zwischen euch.' };
export const hoert = (A, id) => { const [k] = gewohnheiten(A); return k ? HOERT[k] : A?.mal?.[id] ? 'Hier warst du schon einmal. Wer dich hier erwartet, weiß das auch.' : ''; };
const WEISS = {
  rechts: n => ['Du gehst meist rechts.', `Angreifer kommen jetzt eher von links. Wechsle öfter die Seite.`], links: n => ['Du gehst meist links.', 'Angreifer kommen jetzt eher von rechts. Wechsle öfter die Seite.'],
  hinten: n => [`Du läufst meist hinter ${n}.`, 'Angreifer warten jetzt eher vorn auf dem Weg. Geh in unklaren Ecken voraus.'], vorn: n => [`Du läufst meist vor ${n}.`, 'Angreifer kommen jetzt eher von hinten. Sieh dich öfter um.'], weit: n => [`Du lässt ${n} viel Platz.`, 'Angreifer schlagen zu, sobald du mehr als vier Meter weg bist. Bleib auf Armlänge.'],
};
// Für die Auswertung: was der Gegner beim nächsten Mal weiß
export const weiss = (A, n) => gewohnheiten(A).map(k => WEISS[k](n));
const S = {
  konterStart(akte) { const id = this.m?.id || 'wiegen'; this.habe = { n: 0, seite: 0, vorn: 0, abst: 0 }; this.konter = new Set(gewohnheiten(akte)); this.mal = akte?.mal?.[id] || 0; },
  // Fünfmal pro Sekunde, nur auf ruhigem Weg
  habeStep() { const v = this.vip, p = this.player, H = this.habe; if (!H || this.alarm || this.scene || v.fixed || !(v.spd > .4)) return; const m = Math.hypot(v.vx, v.vz) || 1, hx = v.vx / m, hz = v.vz / m, dx = p.x - v.x, dz = p.z - v.z; H.n++; H.seite += clamp(dz * hx - dx * hz, -3, 3); H.vorn += clamp(dx * hx + dz * hz, -5, 5); H.abst += Math.min(10, Math.hypot(dx, dz)); },
  // Passt der Platz zu dem, was der Gegner über dich weiß?
  offeneSeite(q, weg) { const K = this.konter; if (!K || !K.has('rechts') && !K.has('links')) return true; const m = clamp(weg, 0, this.len), c = this.at(m), a = this.at(Math.max(0, m - 1.5)), b = this.at(Math.min(this.len, m + 1.5)), s = (q.z - c.z) * (b.x - a.x) - (q.x - c.x) * (b.z - a.z); return K.has('rechts') ? s < 0 : s > 0; },
  richtung(w) { const K = this.konter; return w === 'hinten' && K?.has('hinten') ? 'vorn' : w === 'vorn' && K?.has('vorn') ? 'hinten' : w; },
  // Fester Platz: auf die offene Seite spiegeln, wenn dort jemand stehen und loslaufen kann
  spiegel(q) {
    if (this.offeneSeite(q, this.prog + 6)) return q; const c = this.at(clamp(this.prog + 6, 0, this.len)), a = this.at(clamp(this.prog + 3, 0, this.len)), b = this.at(clamp(this.prog + 9, 0, this.len)), l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 1) return q; const nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, d = (q.x - c.x) * nx + (q.z - c.z) * nz, z = { x: q.x - 2 * d * nx, z: q.z - 2 * d * nz };
    return this.nav.free(z.x, z.z) && !this.hoehe(z.x, z.z) && dist(z, this.vip) > 6 && this.nav.path(z.x, z.z, this.vip.x, this.vip.z) ? z : q;
  },
  // Wer viel Platz lässt, wird genau dann angegriffen
  luecke(e) { return !!this.konter?.has('weit') && dist(this.player, this.vip) > 4 && dist(e, this.vip) < 11 && this.nav.sight(e.x, e.z, this.vip.x, this.vip.z); },
  // Beim zweiten Mal kommt der Angriff an anderer Stelle. Nur bei Trupps, alles andere hängt am Ort
  versetzt(b) { return this.mal && b.s != null && /trupp\(/.test(b.do) && !/rammwagen|brand|verdacht|scharf|schuetze/.test(b.do) ? { ...b, s: clamp(b.s + this.R.range(-.16, .16), Math.min(b.s, .12), Math.max(b.s, .8)) } : { ...b }; },
};
export const lernt = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
