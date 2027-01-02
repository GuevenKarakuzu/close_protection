// Jeder kann es sein. Woran man es merkt, ist allein das Verhalten: Die ersten beiden Beobachtungen passen auf Harmlose und Gegner, erst die dritte unterscheidet.
// Das Urteil spricht niemand aus. Das musst du selbst fällen.
import { dist, clamp, NODES } from './world.js';
// [beide, beide, Gegner, harmlos]. {n} ist die Schutzperson
export const PAARE = [
  ['Hält eine Hand in der Jacke', 'Schaut immer wieder zu {n}', 'Die Hand bleibt drin, auch beim Umdrehen', 'Zieht ein Taschentuch heraus'],
  ['Tritt von einem Fuß auf den anderen', 'Beobachtet die Ausgänge', 'Zählt leise mit, wer hindurchgeht', 'Winkt jemandem an der Tür zu'],
  ['Spricht leise vor sich hin', 'Schaut dabei zu euch', 'Verstummt, sobald du hinsiehst', 'Übt eine Rede und lacht über sich'],
  ['Hält ein Handy auf Brusthöhe', 'Die Kamera zeigt zu euch', 'Der Bildschirm ist aus', 'Filmt sich vor allem selbst'],
  ['Steht allein am Rand', 'Folgt euch mit den Augen', 'Wechselt den Platz, sobald ihr weitergeht', 'Schaut genauso allen anderen nach'],
  ['Trägt die Jacke geschlossen', 'Fasst sich immer wieder an die Seite', 'Dort ist etwas, und niemand soll es sehen', 'Sucht die Eintrittskarte und findet sie'],
  ['Schaut ständig auf die Uhr', 'Blickt dann zu {n}', 'Nickt jemandem auf der anderen Seite zu', 'Tippt: Wo bleibst du?'],
  ['Geht langsam in eure Richtung', 'Sieht dich an und gleich wieder weg', 'Der Blick springt von deinen Händen zu {n}', 'Traut sich nicht, nach einem Bild zu fragen'],
  ['Hat die Schultern hochgezogen', 'Atmet schnell', 'Ballt die Faust und lässt wieder locker', 'Schiebt den Ärmel über ein Pflaster vom Arzt'],
  ['Hält eine zusammengerollte Zeitung', 'Steht nah an eurem Weg', 'Die Zeitung ist schwerer, als sie sein dürfte', 'Liest die Sportseite fertig'],
];
// Auf der Straße gibt es keine Türsteher und keine Eintrittskarten
const DRAUSSEN = [0, 2, 3, 4, 6, 7, 8, 9], URTEIL = new Set(['Verdächtig', 'Unauffällig', 'Harmlos', 'Merk dir das Gesicht']);
export const ohneUrteil = L => L.filter(t => !URTEIL.has(t)).map(t => t.replace(/, (aber harmlos|unauffällig)$/, ''));
export const zeichen = (R, gegner, draussen, nr) => { const L = draussen ? DRAUSSEN : PAARE.map((_, i) => i), p = PAARE[nr ?? L[R() * L.length | 0]]; return [p[0], p[1], p[gegner ? 2 : 3]]; };
// Weibliche Formen für Sprecher, deren Name im Auftrag männlich steht
const FRAU = { Mann: 'Frau', Angreifer: 'Angreiferin', Kellner: 'Kellnerin', Brandstifter: 'Brandstifterin', 'Kopfgeldjäger': 'Kopfgeldjägerin', Stalker: 'Stalkerin', Taucher: 'Taucherin', 'Mann am Nebentisch': 'Frau am Nebentisch', 'Mann im Garten': 'Frau im Garten', 'Krals Mann': 'Krals Frau fürs Grobe', Vermummter: 'Vermummte', Techniker: 'Technikerin', Passant: 'Passantin', 'Falscher Ordner': 'Falsche Ordnerin', 'Falscher Techniker': 'Falsche Technikerin' };
export const wername = (n, w) => w && FRAU[n] || n;
const S = {
  // Mann oder Frau: je Gegner einmal gewürfelt. Wo die Geschichte einen Mann verlangt, steht es im Auftrag (maenner)
  frau(e) { const F = this.wf ??= {}, k = e.n ?? 0; if (e.model) return /Female/.test(e.model); if (e.man != null && (this.m?.akt?.maenner || this.m?.maenner)?.includes(e.man) || e.rocco) return F[k] = false; return F[k] ??= this.R() < .42; },
  // Wer harmlos ist und trotzdem auffällt
  auffaellig(e) { e.auff = 1; e.cue = zeichen(this.R, 0, !this.drin); return e; },
  // Jeder achte Passant fällt auf, ohne etwas zu wollen: starrt herüber, bleibt kurz stehen, geht weiter
  auffStep(e, dt) { const v = this.vip, d = dist(e, v); if (d > 13 || this.alarm) return false; e.look = v; if (d < 9 && !e.stutz && !e.fan) { e.stutz = 1; e.hz0 = this.R.range(2, 5); } if (e.hz0 > 0) { e.hz0 -= dt; e.gest = 'm_idle_nervous_01'; this.steer(e, 0, 0, dt, 7); if (e.hz0 <= 0) e.gest = null; return true; } return false; },
  // Zu zweit unterwegs: geht neben dem anderen her und bleibt mit ihm stehen
  paar(e, a) { e.mit = a; a.mit = null; e.seite = this.R() < .5 ? 1 : -1; e.pace = a.pace = clamp(a.pace, .85, 1.1); return e; },
  paarStep(e, dt) {
    const a = e.mit; if (!a) return false; if (a.gone || a.wait || a.state !== 'walk' || a.fan || a.lage || a.stand || a.panik > 0 || this.alarm || dist(e, a) > 9) { e.mit = null; if (e.akt) { e.gx = e.x; e.gz = e.z; e.ruht = 1; } else { const n = Object.keys(NODES).sort((p, q) => Math.hypot(NODES[p][0] - e.x, NODES[p][1] - e.z) - Math.hypot(NODES[q][0] - e.x, NODES[q][1] - e.z))[0]; e.from = n; e.to = a.to && a.to !== n ? a.to : a.from && a.from !== n ? a.from : n; if (e.to === n) this.walkOff(e); else this.aim(e); } return false; }
    const s = a.spd, fx = s > .25 ? a.vx / s : -Math.sin(a.yaw), fz = s > .25 ? a.vz / s : -Math.cos(a.yaw); if (s > .25) { e.fx = fx; e.fz = fz; } let x = a.x - fz * .72 * e.seite, z = a.z + fx * .72 * e.seite; if (!this.nav.free(x, z)) { x = a.x - fx * .85; z = a.z - fz * .85; } const q = Math.hypot(x - e.x, z - e.z); e.look = a.id % 2 ? a : null;
    if (s < .25 && q < .5) { this.steer(e, 0, 0, dt, 7); e.gest = a.gest; } else { e.gest = null; this.go(e, x, z, clamp(s + q * .9, .5, 2.4), dt, .15, 6); } return true;
  },
};
export const zeichenIn = W => Object.defineProperties(W.prototype, Object.getOwnPropertyDescriptors(S));
