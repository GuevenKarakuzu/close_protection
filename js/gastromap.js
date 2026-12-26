// Grundriss des Restaurants „Bellini“ im Block E2: Gastraum, offene Küche, Gang zum Hof, Büro. Reine Daten.
const r = (x0, z0, x1, z1, h = 5, o = {}) => ({ type: 'gastro', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, h, tall: h > 1.3, ...o }), Q = Math.PI / 2;
export const HOUSE = [-4, 12, 22, 44];
// Gleiche Form wie ein Club: room, door, out, side, back, rear
export const BELL = { name: 'Bellini', room: [-2, 14.5, 18, 39], top: 3.5, door: { x: 9, z: 16, yaw: Math.PI }, out: { x: 9, z: 9.8, yaw: 0 }, side: { x: 9, z: 12, n: [0, -1] }, back: { x: 9.85, z: 37.5, yaw: 0 }, rear: { x: 9.85, z: 45.5, yaw: Math.PI } };
const [X0, Z0, X1, Z1] = HOUSE, [a, b, c, d] = BELL.room;
// Tische für zwei, Stühle links und rechts. Der letzte steht im Büro
export const TABLES = [[.6, 19.4], [4.2, 19.4], [.6, 23], [4.2, 23], [.6, 26.6], [4.2, 26.6], [13.4, 20.6], [16.6, 20.6], [13.4, 25], [16.6, 25], [15, 36]].map(([x, z]) => ({ x, z }));
export const COUNTER = r(-1.2, 31.6, 7.4, 32.5, 1.1), DESK = r(11.2, 17.4, 12.4, 18, 1.15);
export const WALLS = [r(8.2, 31.6, 8.5, d, 3.5), r(11.2, 32.5, 11.5, d, 3.5), r(11.5, 32.5, 12, 32.8, 3.5), r(14.4, 32.5, c, 32.8, 3.5)];
export const RACK = r(17.2, 27.6, c, 31.6, 2.6), SHELF = r(17.3, 33.4, c, 35, 2);
export const GASTRO = [r(X0, Z0, a, Z1, 9), r(c, Z0, X1, Z1, 9), r(a, Z0, c, b, 9), r(a, d, c, Z1, 9), ...WALLS, COUNTER, DESK, RACK, SHELF, ...TABLES.map(t => r(t.x - 1, t.z - .42, t.x + 1, t.z + .42, .78, { table: 1 }))];
export const SIT = .75; // Abstand der Sitzenden von der Tischmitte
// Wo Gäste sitzen: Tisch, Seite. Tisch 5 gehört den beiden Herren
export const SEATED = [[0, -1], [0, 1], [1, -1], [1, 1], [2, 1], [3, -1], [3, 1], [4, -1], [6, -1], [6, 1], [7, 1], [8, -1], [9, -1], [9, 1]];
// Wo jemand steht: [x, z, x = auffälliger Platz am Rand]
export const SPOTS = [[12.8, 28.6, 'x'], [-.8, 29.8, 'x'], [14.6, 16.2, 'x'], [2.4, 16.4, 'x'], [7.2, 21.2, 't'], [7.9, 21.8, 't'], [2.2, 30.4, 'b'], [3.3, 30.5, 'b']];
export const WAITER = [[9.6, 23.2], [6.4, 24.8], [11.4, 22.8], [7.4, 29.6], [2.4, 21.2], [15, 22.8]];
// Vor der Tür: Gäste zur Eröffnung, im Halbkreis
export const FRONT = [[4.6, 8.7], [5.5, 7.4], [10.4, 5.4], [11.7, 6], [12.9, 7.2], [13.7, 8.6]];
// Gesprächsplatz: Stühle, Ausstieg für Bellini, Roccos Platz und die Stelle hinter Bellini
export const TALK = {
  tisch: { t: TABLES[5], krug: { x: 4.2 - SIT, z: 26.6, yaw: -Q }, vip: { x: 4.2 + SIT, z: 26.6, yaw: Q }, up: { x: 6.4, z: 26.6 }, rocco: { x: 2.4, z: 27.9, yaw: -Q }, back: { x: 6.3, z: 25.4 } },
  buero: { t: TABLES[10], krug: { x: 15 + SIT, z: 36, yaw: Q }, vip: { x: 15 - SIT, z: 36, yaw: -Q }, up: { x: 12.8, z: 36 }, rocco: { x: 16.8, z: 37.4, yaw: Q }, back: { x: 13.2, z: 37.3 } },
};
