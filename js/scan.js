// Personenanalyse: Wen du ansiehst, den liest du. Bis zu drei Beobachtungen, mit Abstand. Ein Urteil steht nie dabei, das fällt der Spieler.
import { clamp, yawTo, angDiff } from './world.js'; import { BYS } from './tour.js'; import { PAARE, ohneUrteil } from './zeichen.js';
const ACT = { _sit_chair_idle_neutral_01: ['Sitzt im Café', 'Beachtet euch nicht'], _gestic_talk_neutral_01: ['Erzählt etwas', 'Ist ins Gespräch vertieft'], _idle_neutral_01: ['Hört jemandem zu', 'Hände sind sichtbar'], cell_phone_talk_01: ['Telefoniert', 'Beachtet euch nicht'], cell_phone_textmessage: ['Tippt eine Nachricht', 'Blick aufs Handy'], take_picture: ['Fotografiert den Platz', 'Richtet die Kamera nicht auf euch'] };
export const STEPS = [1, 1.7, 2.4];
const FAN = { photo: ['Hält das Handy schon bereit', 'Möchte ein Foto'], chat: ['Lächelt und winkt', 'Möchte kurz reden'], pushy: ['Filmt im Gehen, hält direkt drauf', 'Hält keinen Abstand'], gripe: ['Schimpft vor sich hin, Hände sind offen', 'Möchte sich beschweren'] };
const WORK = { gripe: ['Wartet seit Wochen auf Lohn, Hände sind offen', 'Möchte sich beschweren'], chat: ['Hält einen Plan in der Hand', 'Hat eine Frage zum Bau'] };
export const cues = (e, vip) => ohneUrteil(liest(e, vip)).map(t => t.replace('{n}', vip));
// Wer auffällt, ob zu Recht oder nicht. Beide Sorten werden gleich markiert
export const auffaellig = e => e.role === 'foe' ? !e.hoch : !!(e.auff || e.edge || e.club === 'x');
function liest(e, vip) {
  if (e.cue && !(e.site && e.fan)) return e.cue;
  if (e.crew) return ['Trägt die Farben von Novak', 'Sucht Streit, die Hände sind leer', e.crew.st === 'hot' ? 'Provoziert' : 'Laut, aber harmlos'];
  if (e.aud) return e.aud === 'boo' ? ['Pfeift und buht', 'Hände sind sichtbar', 'Laut, aber harmlos'] : ['Wartet auf das Wiegen', 'Hat nur Augen für die Bühne', 'Unauffällig'];
  // Wer schon an einem anderen Ort gelesen wurde, wird wiedererkannt. Erst das macht den Unterschied
  const again = e.last == null ? null : e.last ? `Stand schon ${e.last}` : 'Ist euch schon unterwegs aufgefallen';
  if (e.state === 'lurk') return ['Tut so, als läse er eine Nachricht', again || `Schaut immer wieder zu ${vip}`, again ? 'Verdächtig' : 'Merk dir das Gesicht'];
  if (e.two && again) return ['Hält einen Strauß Blumen', again, 'Verdächtig'];
  if (e.bys) return [BYS[e.bys].cues[0], again || BYS[e.bys].cues[1], again ? 'Kauft selbst ein, unauffällig' : 'Unauffällig'];
  if (e.state === 'watch') return ['Schaut nicht zur Waage', 'Prüft die Wege rund um die Halle', 'Verdächtig'];
  if (e.fan) return [`Geht direkt auf ${vip} zu`, ...(e.site ? WORK[e.fan.kind] : FAN[e.fan.kind])];
  if (e.act) return [...(ACT[e.act] || ACT[e.act.slice(2)] || ACT._idle_neutral_01), 'Unauffällig'];
  if (e.role === 'foe') { const p = PAARE[[0, 3, 4, 6, 7, 8][e.id % 6]]; return [p[0], p[1], p[2]]; }
  return [e.pace > 1.17 ? 'Hat es eilig' : e.pace < 1.03 ? 'Schlendert durch die Gasse' : 'Ist auf dem Heimweg', e.id % 3 ? 'Achtet nicht auf euch' : `Erkennt ${vip} und schaut herüber`, 'Unauffällig'];
}
// Wer steht im Blick? Kleiner Öffnungswinkel, freie Sicht, der Mitte am nächsten
export function target(sim, fixed, nav, cam, yaw, old) {
  let best = null, b = 1; const p = sim.player; for (const e of [...sim.ents, ...fixed]) {
    if (e === p || e.role === 'vip' || e.role === 'ally' || e.gone || e.fan?.st === 'with' && e.fan.kind !== 'pushy' || e.state && e.state !== 'walk' && e.state !== 'stalk' && e.state !== 'watch' && e.state !== 'lurk' && !['lage', 'spy', 'lot'].includes(e.state)) continue; const d = Math.hypot(e.x - cam.x, e.z - cam.z); if (d < 1.5 || d > (e.big ? 62 : 27)) continue; const a = Math.abs(angDiff(yawTo(e.x - cam.x, e.z - cam.z), yaw)) / clamp((e.big ? 1.9 : .42) / d, .022, .16) * (e === old ? .7 : 1); if (a < b && (e.hoch || nav.sight(p.x, p.z, e.x, e.z))) { b = a; best = e; }
  } return best;
}
