// Laufen Sätze der Reihe nach ab, obwohl die Begegnung vorbei ist? Echte Warteschlange aus ton.js und echte Simulation, nur die Tonausgabe ist nachgestellt.
// node test/reden.mjs
import { Ton } from '../js/ton.js'; import { Nav, buildProps, dist } from '../js/world.js'; import { Walk, stands } from '../js/walk.js'; import { MISSIONS } from '../js/missions.js'; import { solids, without } from '../js/places.js';
let fehler = 0; const Z = {}, pruef = (ok, t) => { if (!ok) { fehler++; console.log('FEHLER', t); } }, zahl = k => Z[k] = (Z[k] || 0) + 1, G = () => ({ gain: { v: 1, setTargetAtTime(v) { this.v = v; } } });
const neu = () => { const s = Object.create(Ton.prototype), log = []; Object.assign(s, { c: { currentTime: 0, state: 'running' }, bus: { welt: G(), musik: G() }, reihe: [], redet: null, neb: { reihe: [], redet: null }, log, puffer: k => ({ duration: +k.split(':')[1] }), spiel: (a, bus, o) => { log.push([s.c.currentTime, s.akt, bus]); return { g: G(), s: { stop() { } } }; }, kl() { } }); const w = [s.reihe, s.neb.reihe]; return s; };
const sag = (s, k, sek, o = {}) => s.sag({ k: k + ':' + sek, zeig() { }, ...o }), lauf = (s, t, f) => { for (let i = 0; i < t * 60; i++) { s.c.currentTime += 1 / 60; f?.(); s.sprich(); } };
const mit = s => { const alt = s.puffer; s.puffer = k => { s.akt = k.split(':')[0]; return alt(k); }; return s; };
{ // Kevin redet mit einem Fan, du sprichst jemanden an: Dein Satz kommt sofort
  const s = mit(neu()); sag(s, 'fan1', 4, { g: 'fan', bei: 1 }); lauf(s, .5); sag(s, 'fan2', 4, { g: 'fan', bei: 1 }); lauf(s, .5); const t = s.c.currentTime; sag(s, 'du', 2, { vor: 1, g: 'wort' }); lauf(s, .2); const d = s.log.find(q => q[1] === 'du'); pruef(d && d[0] - t < .1, 'dein Satz kommt sofort'); pruef(s.neb.redet?.g.gain.v < .5, 'der Fan spricht leiser weiter'); lauf(s, 6); pruef(!s.reihe.length && !s.neb.reihe.length, 'nichts bleibt liegen'); }
{ // Der Fan geht, seine wartenden Sätze entfallen
  const s = mit(neu()); let da = true; sag(s, 'kevin', 3, { bei: 1 }); lauf(s, .3); sag(s, 'fan', 3, { g: 'fan', bei: 1, gilt: () => da }); da = false; lauf(s, 6); pruef(!s.log.some(q => q[1] === 'fan'), 'Satz nach dem Abschied entfällt'); }
{ // Nichts Beiläufiges kommt später als zweieinhalb Sekunden
  const s = mit(neu()); sag(s, 'lang', 5); lauf(s, .2); sag(s, 'spaet', 2, { bei: 1, warte: 2.5 }); lauf(s, 9); pruef(!s.log.some(q => q[1] === 'spaet'), 'verspätetes Geplauder entfällt'); }
// Ganze Gespräche in der Altstadt: Jeder Satz dauert so lange wie eine Aufnahme. Alles wird gesagt, nichts überlappt oder hängt nach
const mission = MISSIONS.wiegen, props = [...buildProps(), ...solids(mission)], nav = new Nav(props, without(mission)); let spaet = 0, verlust = 0;
for (let n = 0; n < 40; n++) {
  const w = new Walk({ nav, windows: stands(props), seed: 700 + n, mission }), s = mit(neu()), p = w.player; w.stimme = g => s.laeuft(g); let e = null, los = 0, nr = 0; const offen = new Map();
  for (let i = 0; i < 60 * 60 && !w.over; i++) {
    p.hp = w.vip.hp = 100; if (!e && i > 90) { if (n % 2) { const g = w.crews[0]; w.vip.x = g.x + 2; w.vip.z = g.z + 1; p.x = g.x + 1.6; p.z = g.z; if (!w.hot) { w.step(1 / 60, { mx: 0, mz: 0, yaw: 0 }); continue; } } e = n % 2 ? w.hot.lead : w.ents.filter(q => q.role === 'civ' && !q.fan && !q.lage && !q.fixed && !q.crew && !q.act && dist(q, p) < 30).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (e) { p.x = e.x + .9; p.z = e.z; w.rede(e); los = w.wort ? 1 : 0; if (!los) e = null; } } if (los && w.wort && i % 40 === 0) w.antworte?.(n % 4); if (los && w.wort) { p.x = e.x + .9; p.z = e.z; }
    w.step(1 / 60, { mx: 0, mz: 0, yaw: 0 }); s.c.currentTime += 1 / 60; const W = w.wort;
    for (const q of w.events.splice(0)) if (q.k === 'du' || q.k === 'rede') { const k = q.k + nr++, sek = 1 + q.t.length * .062; offen.set(k, s.c.currentTime); zahl(q.k); sag(s, k, sek, { g: 'wort', warte: 9, vor: q.k === 'du', gilt: W ? () => w.wort === W : undefined }); if (!W) zahl('ohne Gespräch'); }
    s.sprich(); if (los && !w.wort && !s.spricht) break;
  }
  for (const [t, k] of s.log) { const d = t - offen.get(k); if (d > 1.2) { spaet++; zahl('spät ' + k.replace(/\d+/, '')); } offen.delete(k); } verlust += offen.size;
}
console.log(JSON.stringify(Z), 'verspätet', spaet, 'verloren', verlust); pruef((Z.du || 0) > 30 && (Z.rede || 0) > 40, 'genug Gespräche geführt'); pruef(spaet === 0, 'kein Satz kommt verspätet'); pruef(verlust === 0, 'kein Satz eines laufenden Gesprächs fehlt');
console.log(fehler ? fehler + ' FEHLER' : 'Gespräche laufen in der Zeit'); process.exit(fehler ? 1 : 0);
