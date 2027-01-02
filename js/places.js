// Hindernisse, die nur in einzelnen Aufträgen stehen
import { PARTS } from './site.js'; import { CLUB } from './clubmap.js'; import { HALL, PARK } from './hallmap.js'; import { GASTRO } from './gastromap.js';
export const SOLID = { hall: HALL, club: CLUB, gastro: GASTRO, lot: PARK, podium: { type: 'podium', x: 91.7, z: -20, hw: 1.5, hd: 3.4, h: .9 }, taxi: { type: 'taxi', x: 68.4, z: 49.2, hw: 2.45, hd: .95, h: 1.5 }, site: PARTS, pickup: { type: 'pickup', x: -58, z: 49.3, hw: 2.45, hd: .97, h: 1.8 } };
// Zuschauer am Rand, die nur in einem Auftrag stehen: [x0, z0, x1, z1], Blickpunkt. Für die Wege ein Hindernis, zu sehen als Menge
export const GEDRAENGE = { wiegen: [[[96.6, -33, 99.6, -26.6], [92, -20]], [[97.6, -13, 99.6, -5.6], [92, -20]]], kampfnacht: [[[96.6, -33, 99.6, -24], [91, -20]], [[97.6, -14, 99.6, -5.6], [91, -20]]], zeugin: [[[45.6, -31.2, 51.6, -28], [56, -29]], [[60.4, -31.2, 66.4, -28], [56, -29]]] };
export const solids = m => [...(m?.props || []).flatMap(k => SOLID[k] || []), ...(GEDRAENGE[m?.id] || []).map(([[a, b, c, d]]) => ({ type: 'menge', x: (a + c) / 2, z: (b + d) / 2, hw: (c - a) / 2, hd: (d - b) / 2, h: 1.7, tall: false, cam: false }))];
export const without = m => m?.props?.includes('site') ? ['D'] : m?.club ? ['A2', 'B2', 'E1'] : m?.gastro ? ['E2'] : m?.night ? ['B1', 'C2'] : [];
// Was wirklich aus dem Stadtbild verschwindet. Die Clubs liegen in Häusern, die stehen bleiben
export const hidden = m => m?.club || m?.gastro ? [] : without(m);
