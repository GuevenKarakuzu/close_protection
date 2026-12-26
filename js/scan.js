// Personenanalyse: Wen du ansiehst, den liest du. Erste Beobachtung nach einer Sekunde, dann eine weitere, dann das Urteil.
import { clamp, yawTo, angDiff } from './world.js';
const ACT = { _sit_chair_idle_neutral_01: ['Sitzt im Café', 'Beachtet euch nicht'], _gestic_talk_neutral_01: ['Erzählt etwas', 'Ist ins Gespräch vertieft'], _idle_neutral_01: ['Hört jemandem zu', 'Hände sind sichtbar'], cell_phone_talk_01: ['Telefoniert', 'Beachtet euch nicht'], cell_phone_textmessage: ['Tippt eine Nachricht', 'Blick aufs Handy'], take_picture: ['Fotografiert den Platz', 'Richtet die Kamera nicht auf euch'] };
export const STEPS = [1, 1.7, 2.4];
const FAN = { photo: ['Hält das Handy schon bereit', 'Möchte ein Foto'], chat: ['Lächelt und winkt', 'Möchte kurz reden'], gripe: ['Schimpft vor sich hin, Hände sind offen', 'Möchte sich beschweren'] };
export function cues(e, vip) {
  if (e.crew) return ['Trägt die Farben von Novak', 'Sucht Streit, die Hände sind leer', e.crew.st === 'hot' ? 'Provoziert' : 'Laut, aber harmlos'];
  if (e.aud) return e.aud === 'boo' ? ['Pfeift und buht', 'Hände sind sichtbar', 'Laut, aber harmlos'] : ['Wartet auf das Wiegen', 'Hat nur Augen für die Bühne', 'Unauffällig'];
  if (e.state === 'watch') return ['Schaut nicht zur Waage', 'Prüft die Wege rund um die Halle', 'Verdächtig'];
  if (e.fan) return [`Geht direkt auf ${vip} zu`, ...FAN[e.fan.kind]];
  if (e.act) return [...(ACT[e.act] || ACT[e.act.slice(2)] || ACT._idle_neutral_01), 'Unauffällig'];
  if (e.role === 'foe') return [e.id % 2 ? `Geht direkt auf ${vip} zu` : `Folgt ${vip} mit Abstand`, e.id % 3 ? `Lässt ${vip} nicht aus den Augen` : 'Hält eine Hand verborgen', 'Verdächtig'];
  return [e.pace > 1.17 ? 'Hat es eilig' : e.pace < 1.03 ? 'Schlendert durch die Gasse' : 'Ist auf dem Heimweg', e.id % 3 ? 'Achtet nicht auf euch' : `Erkennt ${vip} und schaut herüber`, 'Unauffällig'];
}
// Wer steht im Blick? Kleiner Öffnungswinkel, freie Sicht, der Mitte am nächsten
export function target(sim, fixed, nav, cam, yaw, old) {
  let best = null, b = 1; const p = sim.player; for (const e of [...sim.ents, ...fixed]) {
    if (e === p || e.role === 'vip' || e.role === 'ally' || e.gone || e.fan?.st === 'with' || e.state && e.state !== 'walk' && e.state !== 'stalk' && e.state !== 'watch') continue; const d = Math.hypot(e.x - cam.x, e.z - cam.z); if (d < 1.5 || d > 27) continue; const a = Math.abs(angDiff(yawTo(e.x - cam.x, e.z - cam.z), yaw)) / clamp(.42 / d, .022, .16) * (e === old ? .7 : 1); if (a < b && nav.sight(p.x, p.z, e.x, e.z)) { b = a; best = e; }
  } return best;
}
