// Grundrisse der Clubnacht: drei Clubs in den Blöcken E1, B2 und A2, dazu die Müllcontainer in den Gassen. Reine Daten.
const r = (x0, z0, x1, z1, h = 5, o = {}) => ({ type: 'club', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, h, tall: h > 1.3, ...o });
// room: Innenraum, door: Vordertür innen, back: Hintertür innen, out: davor auf der Straße [x, z, Blickrichtung beim Herauskommen]
export const CLUBS = {
  1: { name: 'Souterrain', block: 'E1', room: [-30, 18, -8.5, 38], top: 2.75, door: { x: -9.7, z: 28, yaw: Math.PI / 2 }, out: { x: -6.7, z: 28, yaw: -Math.PI / 2 }, side: { x: -8, z: 28, n: [1, 0] } },
  2: { name: 'Blaue Stunde', block: 'B2', room: [-25, -22.5, -1, -1], top: 3.5, door: { x: -12, z: -2.4, yaw: 0 }, out: { x: -12, z: 2, yaw: Math.PI }, side: { x: -12, z: 0, n: [0, 1] }, back: { x: -12, z: -21, yaw: Math.PI }, rear: { x: -12, z: -26, yaw: 0 } },
  3: { name: 'Pulsar', block: 'A2', room: [-60.5, -42, -39.5, -4], top: 6.6, door: { x: -40.8, z: -14, yaw: Math.PI / 2 }, out: { x: -35.6, z: -14, yaw: -Math.PI / 2 }, side: { x: -38, z: -14, n: [1, 0] }, back: { x: -50, z: -40.6, yaw: Math.PI }, rear: { x: -50, z: -53.9, yaw: 0 } },
};
// Der Block um den Raum herum bleibt massiv, von außen kommt niemand hinein
const shell = ([X0, Z0, X1, Z1], [x0, z0, x1, z1]) => [r(X0, Z0, x0, Z1, 9), r(x1, Z0, X1, Z1, 9), r(x0, Z0, x1, z0, 9), r(x0, z1, x1, Z1, 9)];
export const OUT = [...shell([-33, 12, -8, 44], CLUBS[1].room), ...shell([-33, -24, 22, 0], CLUBS[2].room), ...shell([-62, -52, -38, 0], CLUBS[3].room)];
// Souterrain: niedrig, vier Pfeiler, Theke im Norden, Pult im Westen
export const S1 = { bar: r(-28, 20.4, -16, 21.4, 1.1), dj: r(-28.4, 28, -27.4, 33, 1.1), wall: [r(-12.5, 18, -12, 25.8, 2.75), r(-12.5, 30.2, -12, 38, 2.75)], posts: [[-16, 26.8], [-16, 33], [-23.4, 26.8], [-23.4, 33]].map(([x, z]) => r(x - .35, z - .35, x + .35, z + .35, 2.75, { tall: false })), mob: r(-20.8, 28.6, -18.6, 31.4, 1.2) };
// Blaue Stunde: Bar im Osten, drei Nischen im Westen, Flügel in der Ecke
export const S2 = { bar: r(-4.8, -17, -3.8, -6, 1.1), booths: [-5.4, -11.4, -17.4], bench: [-5.4, -11.4, -17.4].map(z => r(-25, z - 2, -24, z + 2, .95)), table: [-5.4, -11.4, -17.4].map(z => r(-23.2, z - .55, -22.1, z + .55, .76)), part: [-2.3, -8.4, -14.4, -20.4].map(z => r(-25, z - .12, -21.6, z + .12, 1.25)), tall: [[-15.6, -6.4], [-9.4, -10.4], [-15.2, -15]].map(([x, z]) => r(x - .32, z - .32, x + .32, z + .32, 1.1)), sofa: [r(-10.2, -4.4, -7.6, -3.2, .95), r(-17.2, -21.4, -14.6, -20.2, .95)], piano: r(-8.4, -21.6, -6, -19.4, 1.02) };
// Pulsar: Bühne im Westen, lange Theke im Süden, zwei dichte Trauben auf der Tanzfläche
export const S3 = { stage: r(-60.5, -30, -56.6, -19, 1), bar: r(-58, -7.8, -47, -6.8, 1.1), wall: [r(-44, -24, -43.5, -16.4, 3), r(-44, -11.6, -43.5, -4, 3)], mob: [r(-52.6, -27.6, -49.6, -24.4, 1.2), r(-52.6, -20, -49.6, -16.8, 1.2)], fuse: { x: -60.3, z: -35.2 }, table: [[-46, -36], [-54.4, -11.2], [-46.4, -10.6]].map(([x, z]) => r(x - .32, z - .32, x + .32, z + .32, 1.1)) };
export const BINS = [r(-26, -27.95, -24, -26.75, 1.35, { bin: 1, tall: false }), r(-59.6, -53.4, -57.6, -52.2, 1.35, { bin: 1, tall: false }), r(-41.6, 44.05, -39.7, 45.1, 1.35, { bin: 1, tall: false })];
export const CLUB = [...OUT, S1.bar, S1.dj, ...S1.wall, ...S1.posts, S1.mob, S2.bar, ...S2.bench, ...S2.table, ...S2.part, ...S2.tall, ...S2.sofa, S2.piano, S3.stage, S3.bar, ...S3.wall, ...S3.mob, ...S3.table, ...BINS];
// Wo Gäste stehen: [x, z, was sie tun]. d tanzt, b Theke, t Gespräch, x auffälliger Platz am Rand
export const SPOTS = {
  1: [[-17.8, 27.4, 'd'], [-21.8, 28, 'd'], [-22, 32, 'd'], [-17.6, 32.6, 'd'], [-19.6, 26.7, 'd'], [-19.8, 33.2, 'd'], [-25, 30.4, 'd'], [-18.4, 22.2, 'b'], [-20.6, 22.2, 'b'], [-14.4, 36.4, 'x'], [-25.8, 35.6, 'x'], [-13.7, 20, 'x'], [-28.6, 24.9, 'x'], [-10.6, 34, 't'], [-9.9, 34.9, 't']],
  2: [[-24.05, -4.6, 's'], [-24.05, -6.1, 's'], [-24.05, -11.8, 's'], [-17.8, -4.6, 't'], [-17, -5.6, 't'], [-11.2, -14.9, 't'], [-10.2, -15.8, 't'], [-5.6, -8.2, 'b'], [-5.6, -14.4, 'b'], [-15, -5.6, 't'], [-16.3, -7.2, 't'], [-8.8, -9.7, 't'], [-10.1, -11.1, 't'], [-13.6, -16.2, 't']],
  3: [[-48.8, -28.4, 'd'], [-53.4, -23, 'd'], [-49, -22.4, 'd'], [-53.6, -28.6, 'd'], [-51.2, -22.2, 'd'], [-53.6, -17, 'd'], [-51, -15.8, 'd'], [-48.6, -16.2, 'd'], [-51.2, -28.9, 'd'], [-55, -9, 'b'], [-51.6, -9, 'b'], [-59, -36.6, 'f'], [-44.8, -39.6, 'x'], [-58.6, -12.6, 'x'], [-45, -26, 'x'], [-47.2, -34.6, 't'], [-44.9, -37.2, 't']],
};
