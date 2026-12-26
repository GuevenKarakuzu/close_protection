// Planung: Abholpunkt, Weg zu Fuß, Fahrtroute und eine Vorbereitung. Reine Daten, läuft auch in Node.
import { NODES, CARS } from './world.js';
// Stil des Weges: look = Abstand, in dem Angreifer auftauchen, meets = Bürger, die etwas von ihr wollen, trig = ab wann sie losstürmen
export const STYLES = { gassen: { crowd: 14, meets: 0, look: 18, trig: [4.6, 6] }, markt: { crowd: 34, meets: 4, look: 24, trig: [6, 8.5] }, weit: { crowd: 22, meets: 1, look: 32, trig: [10, 13] } };
export const PICKUPS = {
  carO: { name: 'Oststraße', text: 'Gleich um die Ecke. Dort steigt sie fast immer ein.', walks: {
    gassen: { name: 'Fischergasse', text: 'Ein dunkler Durchgang ohne Seitenwege. Um diese Zeit keine Zeugen.', p: ['cafe', 'm6', 's6', 's7', 'carO'] },
    markt: { name: 'Lange Gasse', text: 'Feierabendbetrieb. Hier kennt sie jeder, und jeder kommt nah heran.', p: ['cafe', 'm6', 'm7', 'carO'] },
    weit: { name: 'Rathausgasse und Ring', text: 'Breit und übersichtlich. Man sieht weit und wird weit gesehen.', p: ['cafe', 'k2', 'm5', 's5', 's6', 's7', 'carO'] } } },
  carM: { name: 'Ringstraße Mitte', text: 'Vom Rathaus aus gut einzusehen. Zwei Zufahrten.', walks: {
    gassen: { name: 'Fischergasse', text: 'Ein dunkler Durchgang ohne Seitenwege. Um diese Zeit keine Zeugen.', p: ['cafe', 'm6', 's6', 's5', 'carM'] },
    markt: { name: 'Markt und Rathausgasse', text: 'Dichtes Gedränge. Viele wollen ihr die Hand geben, nicht jeder zeigt seine.', p: ['cafe', 'k2', 'm5', 's5', 'carM'] },
    weit: { name: 'Oststraße und Ring', text: 'Offene Straße, kaum Passanten. Bis zum Wagen gibt es keine Deckung.', p: ['cafe', 'm6', 'm7', 'carO', 's7', 's6', 's5', 'carM'] } } },
  carW: { name: 'Ringstraße West', text: 'Am anderen Ende der Altstadt. Dort stand noch nie ihr Wagen.', walks: {
    gassen: { name: 'Hofgasse', text: 'Zwischen Hofmauern. Um die Ecken sieht man nicht, und niemand sieht euch.', p: ['cafe', 'k2', 'h5', 'h3', 'm3', 's3', 'carW'] },
    markt: { name: 'Markt und Lange Gasse', text: 'Dichtes Gedränge. Viele wollen ihr die Hand geben, nicht jeder zeigt seine.', p: ['cafe', 'k2', 'm6', 'm5', 'juwel', 'm4', 'mode', 'm3', 's3', 'carW'] },
    weit: { name: 'Oststraße und Ring', text: 'Weit und offen, aber ihr seid lange unterwegs. Wer folgen will, hat Zeit.', p: ['cafe', 'm6', 'm7', 'carO', 's7', 's6', 's5', 'carM', 's4', 's3', 'carW'] } } },
};
export const PREPS = {
  mira: { name: 'Mira kommt mit', text: 'Deine Kollegin geht voraus und hält dir den Rücken frei.' },
  scout: { name: 'Aufklärung', text: 'Ein Späher meldet auffällige Personen und Wagen auf deine Karte.' },
  armor: { name: 'Gepanzerter Wagen', text: 'Dickes Glas und schwere Türen. Man weiß ja nie.' },
};
export const DEFAULT = { car: 'carW', walk: 'markt', drive: 'allee', prep: 'mira' };
export const walkOf = p => PICKUPS[p.car].walks[p.walk];
export const spot = k => typeof k === 'object' ? { x: k.x, z: k.z } : CARS[k] ? { x: CARS[k].ex, z: CARS[k].ez } : { x: NODES[k][0], z: NODES[k][1] };
export function measure(pts) { let s = 0; pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; }); return pts; }
export const along = (p, s) => { for (let i = 1; i < p.length; i++) if (s <= p[i].s) { const k = (s - p[i - 1].s) / (p[i].s - p[i - 1].s || 1); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, z: p[i - 1].z + (p[i].z - p[i - 1].z) * k }; } return p.at(-1); };
export const footPath = keys => measure(keys.map(spot));
// Nur gültige Werte übernehmen (gespeicherter Plan)
export function valid(p) { const o = { ...DEFAULT, ...p }; if (!Object.hasOwn(PICKUPS, o.car)) o.car = DEFAULT.car; if (!Object.hasOwn(STYLES, o.walk)) o.walk = DEFAULT.walk; if (!['allee', 'ufer', 'tunnel', 'werk'].includes(o.drive)) o.drive = DEFAULT.drive; if (!Object.hasOwn(PREPS, o.prep)) o.prep = DEFAULT.prep; return o; }
