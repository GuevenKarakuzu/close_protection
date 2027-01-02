// Einsatzplan der Clubnacht: Weg, Fluchtpunkt, Vorbereitung. Dazu Miras Kommentar und die Etappen, die daraus entstehen. Reine Daten.
import { CLUBS as C } from './clubmap.js';
export const DEFAULT = { way: 'licht', car: 'clubF', prep: 'funk' };
export const WAYS = {
  gasse: { name: 'Hofgasse', text: 'Hinten raus, zwei Ecken, fertig. Hofmauern links und rechts, keine Laterne.' },
  licht: { name: 'Lange Gasse', text: 'Vorn raus und unter Leuten bleiben. Dort kennt ihn jeder, das dauert.' },
};
export const SAFE = {
  clubH: { name: 'Hintertür', text: 'Der Wagen steht im Gerbergang. Kurz, aber eng, und niemand schaut zu.' },
  clubF: { name: 'Vordertür', text: 'Der Wagen steht in der Langen Gasse. Hell und offen, jeder weiß, wessen Wagen das ist.' },
  carW: { name: 'Ringstraße', text: 'Der Wagen steht weit weg. Dort sucht ihn keiner, aber ihr seid lange zu Fuß.' },
};
export const PREPS = {
  funk: { name: 'Ohrhörer für Sami', text: 'Neben den Boxen hört dich sonst nur, wer direkt neben dir steht.' },
  bruno: { name: 'Bruno begleitet euch', text: 'Samis Türsteher hat ab dem Pulsar Feierabend und Zeit.' },
  blick: { name: 'Vorab-Besichtigung', text: 'Du gehst die Wege vorher ab. Dunkle Ecken stehen danach auf deiner Karte.' },
};
export const valid = p => { const o = { ...DEFAULT, ...p }; if (!Object.hasOwn(WAYS, o.way)) o.way = DEFAULT.way; if (!Object.hasOwn(SAFE, o.car)) o.car = DEFAULT.car; if (!Object.hasOwn(PREPS, o.prep)) o.prep = DEFAULT.prep; return { way: o.way, car: o.car, prep: o.prep }; };
// Mira liest den Plan gegen. Sie sagt, was ihr auffällt, nicht was passieren wird
export function review(p) {
  const L = []; L.push(p.way === 'gasse' ? 'In der Hofgasse gibt es zwischen den Clubs keinen Seitenweg. Wer am anderen Ende steht, hat euch.' : 'Auf der Langen Gasse seht ihr weit. Aber jeder sieht auch, wann ihr geht und wohin.');
  L.push({ clubH: 'Die Hintertür spart Zeit. Ich würde trotzdem erst um die Ecke schauen, bevor Sami hindurchgeht.', clubF: 'Vor der Tür stehen immer Raucher. Einer mehr fällt dort niemandem auf.', carW: 'Bis zur Ringstraße sind es achtzig Meter. Dreh dich unterwegs ruhig einmal um.' }[p.car]);
  L.push({ funk: 'Der Ohrhörer ist Gold wert, wenn es drinnen laut oder dunkel wird.', bruno: 'Bruno ist kräftig. Im Pulsar selbst muss er aber an der Tür bleiben.', blick: 'Gut. Achte im Pulsar auch auf die Technik an der Wand neben der Bühne.' }[p.prep]);
  if (p.way === 'gasse' && p.car === 'clubH') L.push('Zweimal eng und dunkel in einer Nacht. Mutig.'); else if (p.way === 'licht' && p.car === 'carW') L.push('Überall offen, dafür die längsten Wege. Halte Sami in Bewegung.'); return L;
}
const at = o => ({ x: o.x, z: o.z });
// Wo jemand lauern kann: je Weg die unübersichtlichen Stellen. up: steht offen herum, tail: kommt später von hinten
export const TRAPS = {
  gasse: [{ x: -27, z: -27.2 }], clubH: [{ x: -60.6, z: -52.75 }, { x: -64, z: -47.6 }], clubF: [{ x: -40.6, z: 1.4, up: 1 }, { x: -37.8, z: 10.2, up: 1 }], carW: [{ x: -42.6, z: 45 }, { tail: 34 }],
};
const END = { clubH: { x: -74, z: -53.7 }, clubF: { x: -42, z: 4.7 }, carW: { x: -58, z: 46.6 } };
const GATE = n => ({ k: 'gate', status: 'geht hinein', task: `Hinein in ${n}`, sub: 'Die Tür geht auf' });
export function legs(p) {
  p = valid(p); const lit = p.way === 'licht', hof = p.car === 'clubH', a = lit ? C[2].out : C[2].rear, b = hof ? C[3].rear : C[3].out;
  return [
    { name: 'Souterrain', at: 'vor dem Souterrain', to: 's4', end: at(C[1].out), p: [{ x: 9, z: 45.8 }, { x: -6.8, z: 46.8 }, { x: -6.2, z: 38 }, at(C[1].out)], meets: 0, goal: 'Bring Sami ins Souterrain', near: 'Bleib bei ihm bis zur Tür', scene: GATE('das Souterrain'), club: 1 },
    { name: 'Theke', at: 'im Souterrain', in: 1, end: { x: -26.4, z: 22.7 }, p: [at(C[1].door), { x: -13.6, z: 28 }, { x: -14.2, z: 24.2 }, { x: -20, z: 23.8 }, { x: -26.4, z: 22.7 }], meets: 0, goal: 'Bring Sami zur Theke', near: 'Durch das Gedränge bis zur Kasse',
      scene: { k: 'kasse', dur: 27, status: 'zählt die Kasse', task: 'Wer ist nicht zum Feiern hier?', sub: 'Sieh dir die Leute am Rand an', say: [[1, 'Nele', 'Sami! Volles Haus, volle Kasse.'], [5, 'Sami', 'Und sonst? War wieder jemand da?'], [9, 'Nele', 'Gestern. Zwei Männer, sehr höflich. Sie wollten nur wissen, wann du kommst.'], [15.5, 'Nele', 'Einer davon meinte, so ein Club brennt schneller, als man denkt.'], [21.5, 'Sami', 'Dann zahlen wir eben Eintritt für schlechte Laune. Weiter.']] } },
    { name: 'Blaue Stunde', at: 'vor der Blauen Stunde', to: 'm4', end: at(C[2].out), p: [at(C[1].out), { x: -6, z: 13 }, { x: -6.6, z: 6 }, at(C[2].out)], meets: 1, goal: 'Bring Sami in die Blaue Stunde', near: 'Bleib bei ihm bis zur Tür', scene: GATE('die Blaue Stunde'), club: 2 },
    { name: 'Hinterster Tisch', at: 'in der Blauen Stunde', in: 2, end: { x: -20.6, z: -17.4 }, p: [at(C[2].door), { x: -12.4, z: -9 }, { x: -18.6, z: -10.6 }, { x: -19.4, z: -15.4 }, { x: -20.6, z: -17.4 }], meets: 0, goal: 'Am hintersten Tisch wartet jemand', near: 'Bleib neben Sami',
      scene: { k: 'tisch', dur: 31, status: 'hat Besuch', task: 'Hör zu oder geh dazwischen', sub: 'Falk sitzt an Samis Stammtisch', say: [[1, 'Falk', 'Herr Aydın. Und der junge Mann vom Parkplatz. Wie schön.'], [5.4, 'Falk', 'Drei Clubs, viel Holz, alte Leitungen. Ich biete Ihnen Ruhe an. Fünftausend im Monat.'], [11.4, 'Sami', 'Ich zahle Miete, Steuern und Musiker. Sie stehen nicht auf der Liste.'], [16.6, 'Falk', 'Fahren Sie noch ins Pulsar? Da geht in letzter Zeit so oft das Licht aus.'], [22.4, 'Falk', 'Die Streichhölzer lasse ich Ihnen da. Mit Gruß vom Haus.'], [27.4, 'Sami', 'Hast du das gehört? Der hat mir gerade gedroht. In meinem Laden.']] } },
    { name: 'Pulsar', at: 'vor dem Pulsar', to: 'h3', end: at(C[3].out), p: lit ? [at(a), { x: -20, z: 5 }, { x: -33, z: 5.4 }, { x: -35.6, z: 1 }, at(C[3].out)] : [at(a), { x: -22, z: -25.4 }, { x: -29, z: -25.8 }, { x: -35, z: -25.6 }, at(C[3].out)], meets: lit ? 1 : 0, goal: 'Bring Sami ins Pulsar', near: 'Bleib bei ihm bis zur Tür', scene: GATE('das Pulsar'), club: 3, trap: lit ? null : 'gasse' },
    { name: 'Bühne', at: 'im Pulsar', in: 3, end: { x: -55, z: -32.4 }, p: [at(C[3].door), { x: -45.4, z: -14 }, { x: -47.6, z: -22 }, { x: -48, z: -30.6 }, { x: -55, z: -32.4 }], meets: 0, goal: 'Bring Sami zur Bühne', near: 'Durch die Tanzenden bis zur Bühne',
      scene: { k: 'buehne', dur: 24, status: 'redet mit der DJane', task: 'Behalte die Ränder im Auge', sub: 'Wer tanzt nicht?', say: [[1, 'Juno', 'Boss! Hörst du den Bass? Die Wände leben!'], [5.6, 'Sami', 'Ich höre überhaupt nichts mehr! Läuft alles?'], [10.4, 'Juno', 'Alles super! Nur der Techniker da hinten nervt. Hast du den bestellt?'], [17, 'Sami', 'Welcher Techniker?']] } },
    { name: hof ? 'Hintertür' : 'Vordertür', at: 'im Pulsar', in: 3, end: at(hof ? C[3].back : C[3].door), p: hof ? [{ x: -55, z: -32.4 }, { x: -51, z: -35 }, at(C[3].back)] : [{ x: -55, z: -32.4 }, { x: -48, z: -30.6 }, { x: -47.6, z: -22 }, { x: -45.4, z: -14 }, at(C[3].door)], meets: 0, goal: 'Bring Sami nach draußen', near: 'Bleib bei ihm bis zur Tür', scene: { k: 'gate', out: 1, status: 'geht hinaus', task: 'Raus hier', sub: 'Frische Luft' } },
    { name: SAFE[p.car].name === 'Ringstraße' ? 'Ringstraße' : 'Wagen', to: { clubH: 'n2', clubF: 'm3', carW: 'carW' }[p.car], end: END[p.car], p: hof ? [at(b), { x: -56, z: -55 }, { x: -64, z: -54.9 }, END.clubH] : p.car === 'clubF' ? [at(b), { x: -35.6, z: -1 }, { x: -37, z: 4 }, END.clubF] : [at(b), { x: -35.6, z: 6 }, { x: -35.6, z: 28 }, { x: -35.6, z: 46.6 }, END.carW], meets: 0, goal: 'Bring Sami zum Wagen', near: 'Bleib bei ihm, bis er einsteigt', trap: p.car },
  ];
}
