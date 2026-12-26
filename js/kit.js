// Ausstattung je Karrierestufe: Kleidung, Weste, Einsatzmittel, Wagen. Welche Stufe gilt, bestimmt der Auftrag.
// open = offener Kragen, body = Kleidungsmodell (der Kopf bleibt immer derselbe), vest = Anteil, den die Weste abfängt, gear = [Mittel, Vorrat]
export const GEAR = {
  spray: { name: 'Pfefferspray', range: 3.4, cone: .55, wait: .9 },
  taser: { name: 'Taser', range: 6.5, cone: .22, wait: 1.1 },
  pistol: { name: 'Pistole', range: 45, cone: .13, wait: .6 },
};
export const KITS = {
  1: { body: 'Male_Adult_09', open: true, vest: 0, gear: [], car: null, wear: 'T-Shirt, Jeans, Turnschuhe', tools: 'Nur deine Fäuste', ride: 'Zu Fuß' },
  2: { body: 'Male_Adult_03', open: true, vest: .15, gear: [['spray', 4], ['taser', 1]], car: ['sedan', 0x868c93], wear: 'Sakko, Hemd ohne Krawatte', tools: 'Leichte Weste, Pfefferspray, Taser', ride: 'Gebrauchte Limousine' },
  3: { body: 'Male_Adult_07', open: true, cloth: 0x4a4644, vest: .3, gear: [['spray', 4], ['taser', 1], ['pistol', 8]], car: ['suv', 0x1c2a22], wear: 'Dunkle Jacke, feste Schuhe', tools: 'Weste, Pfefferspray, Taser, Pistole', ride: 'Gebrauchter SUV' },
  4: { body: 'Business_Male_01', vest: .3, gear: [['taser', 2], ['pistol', 8]], car: ['sedan', 0x0b0c0f], wear: 'Schwarzer Anzug, Krawatte', tools: 'Weste unter dem Hemd, Taser, Pistole', ride: 'Dienstlimousine' },
  5: { body: 'Business_Male_03', vest: .4, gear: [['taser', 2], ['pistol', 12]], car: ['limo', 0x101318], wear: 'Maßanzug', tools: 'Schwere Weste, Taser, Pistole', ride: 'Gepanzerte Limousine' },
  6: { body: 'Business_Male_05', vest: .5, gear: [['taser', 3], ['pistol', 15]], car: ['limo', 0x050608], wear: 'Feinster Zwirn', tools: 'Beste Schutzweste, Taser, Pistole', ride: 'Limousine im Konvoi' },
};
export const kitFor = m => KITS[m?.stage] || KITS[4];
