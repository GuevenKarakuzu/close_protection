// Planung: Abholpunkt, Weg zu Fuß, Fahrtroute und eine Vorbereitung. Reine Daten, läuft auch in Node.
import { NODES, CARS } from './world.js';
// Stil des Weges: look = Abstand, in dem Angreifer auftauchen, trig = ab wann sie losstürmen
export const STYLES = { gassen: { crowd: 20, look: 13, trig: [4.6, 6] }, markt: { crowd: 34, look: 17, trig: [6, 8.5] }, weit: { crowd: 22, look: 27, trig: [10, 13] } };
// waves: [Meter, Anzahl Angreifer]
export const PICKUPS = {
  carO: { name: 'Oststraße', text: 'Ganz nah, aber naheliegend. Am Wagen wird sie erwartet.', walks: {
    gassen: { name: 'Fischergasse', text: 'Schmal und ruhig. Angreifer stehen plötzlich vor dir.', p: ['cafe', 'm6', 's6', 's7', 'carO'], waves: [[24, 1], [76, 3]] },
    markt: { name: 'Lange Gasse', text: 'Direkt durch die Leute. Kürzer geht es nicht.', p: ['cafe', 'm6', 'm7', 'carO'], waves: [[16, 1], [42, 3]] },
    weit: { name: 'Rathausgasse und Ring', text: 'Umweg von Süden. Du siehst sie früh kommen.', p: ['cafe', 'k2', 'm5', 's5', 's6', 's7', 'carO'], waves: [[28, 1], [80, 2], [140, 2]] } } },
  carM: { name: 'Ringstraße Mitte', text: 'Mittlerer Weg, mittleres Risiko.', walks: {
    gassen: { name: 'Fischergasse', text: 'Schmal und ruhig. Angreifer stehen plötzlich vor dir.', p: ['cafe', 'm6', 's6', 's5', 'carM'], waves: [[24, 1], [56, 1], [84, 2]] },
    markt: { name: 'Markt und Rathausgasse', text: 'Viel Betrieb. In der Menge fällt keiner auf.', p: ['cafe', 'k2', 'm5', 's5', 'carM'], waves: [[24, 1], [54, 1], [82, 2]] },
    weit: { name: 'Oststraße und Ring', text: 'Länger, dafür offen. Sie kommen zu zweit, aber du siehst sie früh.', p: ['cafe', 'm6', 'm7', 'carO', 's7', 's6', 's5', 'carM'], waves: [[30, 1], [85, 2], [140, 2]] } } },
  carW: { name: 'Ringstraße West', text: 'Weiter Weg, dafür rechnet am Wagen niemand mit euch.', walks: {
    gassen: { name: 'Hofgasse', text: 'Eng und fast leer. Angreifer stehen plötzlich vor dir.', p: ['cafe', 'k2', 'h5', 'h3', 'm3', 's3', 'carW'], waves: [[35, 1], [88, 2], [150, 1]] },
    markt: { name: 'Markt und Lange Gasse', text: 'Viel Betrieb. In der Menge fällt keiner auf.', p: ['cafe', 'k2', 'm6', 'm5', 'juwel', 'm4', 'mode', 'm3', 's3', 'carW'], waves: [[30, 1], [78, 1], [122, 2], [164, 2]] },
    weit: { name: 'Oststraße und Ring', text: 'Der längste Weg, dafür offen. Du siehst sie früh kommen.', p: ['cafe', 'm6', 'm7', 'carO', 's7', 's6', 's5', 'carM', 's4', 's3', 'carW'], waves: [[32, 1], [100, 2], [175, 2]] } } },
};
export const PREPS = {
  mira: { name: 'Mira kommt mit', text: 'Deine Kollegin hält Angreifer zu Fuß auf, bis du da bist.' },
  scout: { name: 'Aufklärung', text: 'Die Karte zeigt Angreifer, bevor sie losstürmen, zu Fuß und im Wagen.' },
  armor: { name: 'Gepanzerter Wagen', text: 'Schüsse und Rempler richten im Wagen viel weniger an.' },
};
export const DEFAULT = { car: 'carW', walk: 'markt', drive: 'allee', prep: 'mira' };
export const walkOf = p => PICKUPS[p.car].walks[p.walk];
export const spot = k => CARS[k] ? { x: CARS[k].ex, z: CARS[k].ez } : { x: NODES[k][0], z: NODES[k][1] };
export function measure(pts) { let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); return pts; }
export const along = (p, s) => { for (let i = 1; i < p.length; i++) if (s <= p[i].s) { const k = (s - p[i - 1].s) / (p[i].s - p[i - 1].s || 1); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, z: p[i - 1].z + (p[i].z - p[i - 1].z) * k }; } return p.at(-1); };
export const footPath = keys => measure(keys.map(spot));
// Nur gültige Werte übernehmen (gespeicherter Plan)
export function valid(p) { const o = { ...DEFAULT, ...p }; if (!Object.hasOwn(PICKUPS, o.car)) o.car = DEFAULT.car; if (!Object.hasOwn(STYLES, o.walk)) o.walk = DEFAULT.walk; if (!['allee', 'ufer', 'tunnel', 'werk'].includes(o.drive)) o.drive = DEFAULT.drive; if (!Object.hasOwn(PREPS, o.prep)) o.prep = DEFAULT.prep; return o; }
