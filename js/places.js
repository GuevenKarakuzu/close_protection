// Hindernisse, die nur in einzelnen Aufträgen stehen
import { PARTS } from './site.js'; import { HALL, PARK } from './hallmap.js';
export const SOLID = { hall: HALL, lot: PARK, podium: { type: 'podium', x: 91.7, z: -20, hw: 1.5, hd: 3.4, h: .9 }, taxi: { type: 'taxi', x: 68.4, z: 49.2, hw: 2.45, hd: .95, h: 1.5 }, site: PARTS, pickup: { type: 'pickup', x: -58, z: 49.3, hw: 2.45, hd: .97, h: 1.8 } };
export const solids = m => (m?.props || []).flatMap(k => SOLID[k] || []);
export const without = m => m?.props?.includes('site') ? ['D'] : m?.night ? ['B1', 'C2'] : [];
