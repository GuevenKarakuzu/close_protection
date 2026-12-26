// Baustelle Ringstraße 12: steht im Auftrag 1.3 an der Stelle von Häuserblock D. Reine Daten, die Optik baut sitescene.js.
export const SITE = { id: 'D', r: [-90, 12, -38, 44], gate: [-49, -43], roof: { x0: -88.3, z0: 13.7, x1: -63.7, z1: 31.3, y: 3.3 }, crane: { x: -56, z: 19 }, office: { x: -44, z: 15.9, nx: 0, nz: 1 } };
const W = (x0, z0, x1, z1, h, type = 'wall', o = {}) => ({ type, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, h, tall: h > 1.3, ...o });
export const COLUMNS = [[-70, 22.5], [-64.2, 22.5], [-64.2, 30.8], [-70, 30.8], [-76, 30.8], [-81, 30.8]];
export const WALLS = [[-88, 14, -64, 14.3], [-88, 14.3, -87.7, 31], [-76.15, 14.3, -75.85, 21], [-88, 30.7, -81, 31]];
// Stapel: Mauersteine in drei Paletten nebeneinander
export const STACKS = [[-73.6, 33.4, -70.4, 35], [-68.6, 33.4, -65.4, 35], [-74.6, 38.8, -71.4, 40.4]];
export const PARTS = [
  ...[[-90, 12, -38, 12.15], [-90, 12, -89.85, 44], [-38.15, 12, -38, 44], [-90, 43.85, SITE.gate[0], 44], [SITE.gate[1], 43.85, -38, 44]].map(r => W(...r, 2.1, 'fence')),
  ...WALLS.map(r => W(...r, 3.2)), ...COLUMNS.map(([x, z]) => W(x - .2, z - .2, x + .2, z + .2, 3.2, 'column')), ...STACKS.map(r => W(...r, 1.9, 'stack')),
  W(-47.05, 13.4, -40.95, 15.9, 5.2, 'office'), W(-57.2, 17.8, -54.8, 20.2, 1.2, 'crane', { tall: false }), W(-44, 23, -40.8, 28, 2.6, 'digger'), W(-42.6, 34.8, -38.6, 38.4, 1.2, 'sand'), W(-64.5, 38.7, -60.5, 40.7, 1.1, 'pipes'), W(-61, 27.9, -57.8, 29.3, .9, 'timber'),
  W(-88.2, 41.6, -87, 42.8, 2.3, 'loo'), W(-88.6, 32.7, -86, 35.3, 7, 'silo'), W(-87.2, 37, -86, 38.5, 1.4, 'mixer', { tall: false }), W(-51.6, 39.8, -50.6, 40.6, .7, 'generator'),
];
// Radlader: parkt am Rand und setzt rückwärts zum Sandhaufen
export const LOADER = { a: { x: -56, z: 32.6 }, b: { x: -43.6, z: 32.6 }, hw: 2.5, hd: 1.15 };
// Plätze, zwischen denen die Arbeiter pendeln
export const SPOTS = [[-67, 17], [-73.4, 16.4], [-85.6, 27.6], [-60.6, 24], [-51.5, 17], [-62.6, 36.4], [-56.4, 41.6], [-49.6, 28.6], [-69.4, 41.6], [-79.4, 41.4], [-66.8, 28], [-53, 22.6], [-78.6, 16.2], [-59.4, 15.6], [-39.8, 20.4], [-72.6, 28.4]];
export const WORKERS = ['Construction_Male_03', 'Construction_Male_04', 'Construction_Male_06', 'Construction_Male_07', 'Construction_Male_08'];
export const HATS = { weiß: 0xf2f0ea, gelb: 0xf0c21c, blau: 0x2f6fb4, rot: 0xc8281e };
export const under = (x, z, m = 0) => { const r = SITE.roof; return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; };
