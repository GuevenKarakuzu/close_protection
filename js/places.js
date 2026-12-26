// Hindernisse, die nur in einzelnen Aufträgen stehen
export const SOLID = { podium: { type: 'podium', x: 91.7, z: -20, hw: 1.5, hd: 3.4, h: .9 }, taxi: { type: 'taxi', x: 68.4, z: 49.2, hw: 2.45, hd: .95, h: 1.5 } };
export const solids = m => (m?.props || []).map(k => SOLID[k]).filter(Boolean);
