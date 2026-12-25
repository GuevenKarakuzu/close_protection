// Schutzperson und Auftrag
export const CLIENTS = {
  anja: {
    name: 'Bürgermeisterin Anja Sommer', short: 'Frau Sommer', role: 'Wahlkampf mit Anti-Korruptions-Kurs', gehorsam: 60, eigensinn: 55, nerven: 65, fitness: 60, oeff: 95,
    look: { h: .98, b: .96, f: 1, skin: 0xe6b795, hair: 0x7a2f1c, hs: 'bob', top: 'suit', tc: 0x2c5f8a, front: 0xf6f3ec, legs: 0x23303f, shoes: 0x17181b },
    lines: {
      start: ['Die Leute sollen mich anfassen können. Das ist der ganze Punkt.', 'Kein Panzerglas. Kein Theater. Los.'], detour: ['Guten Tag! Schön, dass Sie da sind.', 'Moment, dort drüben winkt jemand.'], fan: ['Natürlich, was liegt Ihnen auf dem Herzen?', 'Gern! Und bitte wählen gehen.'],
      obey: ['Einverstanden.', 'Gut.'], refuse: ['Ich laufe nicht vor Bürgern davon.', 'Zwei Sätze noch.'], panic: ['Was passiert hier?!', 'Runter, alle runter!'], hurt: ['Ich bin getroffen!', 'Oh nein.'], thanks: ['Sie haben heute eine Wahl gerettet.', 'Danke. Wirklich.'], grab: ['Ist es ernst? Gut, ich komme.'], stop: ['Liebe Altenburgerinnen und Altenburger! Diese Stadt ist nicht käuflich!'], done: ['Das lief gut. Fahren wir.'],
    },
  },
};
export const DRIVE = { id: 'fahrt', dest: 'Bürgermeisteramt', client: 'anja', time: 'golden', pay: 0, rep: 0, drive: [{ f: .22, t: 'tail' }, { f: .5, t: 'van' }] };
