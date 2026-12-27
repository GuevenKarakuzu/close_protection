// Schutzperson und Auftrag
import { LEUTE } from './leute.js';
export const CLIENTS = {
  ...LEUTE,
  reiter: {
    name: 'Dr. Claudia Reiter', short: 'Dr. Reiter', model: 'Business_Female_03',
    lines: {
      start: ['Wenn ich heute aussage, ist es vorbei. Bringen Sie mich hin.', 'Ich tue, was Sie sagen. Bitte bringen Sie mich an.'], obey: ['Verstanden.', 'Ja.'], panic: ['Sie haben mich gefunden!', 'Nein, nein, nein!'], hurt: ['Ich bin getroffen!', 'Mein Arm!'], thanks: ['Meine Hände zittern. Weiter. Bitte, weiter.', 'Danke. Bleiben Sie bitte dicht bei mir.'], done: ['Danke. Ab hier schaffe ich es allein. Jetzt reden wir einmal über den Konzern.'], leg: ['Weiter.'],
    },
  },
  kevin: {
    name: 'Kevin „The Hammer“ Brandt', short: 'Kevin', model: 'Sports_Male_04',
    lines: {
      start: ['Heute Waage, morgen K. o. Bleib locker, Kleiner.', 'Wehe, du ruinierst mir den Auftritt.'], obey: ['Ja, ja.', 'Schon gut.'], panic: ['Ey, was soll das?!', 'Alter!'], hurt: ['Ah! Mein Auge!', 'Der hat mich erwischt!'], thanks: ['Nicht schlecht. Du hast ja Hände.', 'Okay. Respekt.'], done: ['Home sweet home. Jetzt eine Pizza. Nur eine kleine.'], leg: ['Auf Gewicht! Ab nach Hause. Ich kenne eine Abkürzung.'],
    },
  },
  lena: {
    name: 'Lena Vogt', short: 'Lena', model: 'Female_Adult_13',
    lines: {
      start: ['Drei Läden, ein Kaffee, null Drama. Okay?', 'Du siehst gar nicht aus wie ein Bodyguard. Perfekt.'], obey: ['Okay.', 'Alles klar.'], panic: ['Was ist los?!', 'Oh Gott, ist er das?'], hurt: ['Lass mich los!', 'Hilfe!'], thanks: ['Danke. Ich zittere immer noch.', 'Du hast was gut bei mir.'], done: ['Geschafft. Das Video wird super. Und danke, wirklich.'], leg: ['Weiter! Der nächste Laden wartet.', 'So, und jetzt da lang.'],
    },
  },
  dieter: {
    name: 'Dieter Hallmann', short: 'Hallmann', model: 'Business_Male_07', hat: 0xf2f0ea,
    lines: {
      start: ['Helm auf und Augen auf. Das ist meine Baustelle.', 'Eine Stunde, dann bin ich wieder im Büro. Los.'], obey: ['Von mir aus.', 'Wenn es sein muss.'], panic: ['Was soll das?!', 'Der will mich umbringen!'], hurt: ['Ah! Verdammt!', 'Der hat mich erwischt!'], thanks: ['Donnerwetter. Das war knapp.', 'Du bist jeden Cent wert.'], done: ['Fahr los. Und das mit den Löhnen, das regle ich. Wirklich.'], leg: ['Weiter. Zeit ist Geld.', 'So. Nächster Punkt.'],
    },
  },
  sami: {
    name: 'Sami Aydın', short: 'Sami', model: 'Male_Adult_07',
    lines: {
      start: ['Drei Clubs, eine Runde. Wie jeden Freitag.'], obey: ['Alles klar.', 'Wie du meinst.'], panic: ['Hey! Was soll das?!', 'In meinem Laden?!'], hurt: ['Ah! Meine Rippen!', 'Der hat mich erwischt!'], thanks: ['Das war knapp. Gut, dass du da bist.', 'Du bekommst ab heute Freigetränke. Für immer.'], done: ['Fahr los. Und morgen kaufe ich Feuerlöscher.'], leg: ['Weiter geht es.'],
    },
  },
  marco: {
    name: 'Marco Bellini', short: 'Bellini', model: 'Bellini',
    lines: {
      start: ['Heute eröffne ich!'], obey: ['Va bene.', 'Ist gut.'], panic: ['Hilfe! Der ist verrückt!', 'Nicht ins Gesicht!'], hurt: ['Ah! Meine Hand! Ich koche damit!', 'Der hat mich erwischt!'], thanks: ['Madonna. Mein Herz.', 'Du bekommst einen Tisch auf Lebenszeit.'], done: ['Fahr los.'], leg: ['Weiter.'],
    },
  },
  anja: {
    name: 'Bürgermeisterin Anja Sommer', short: 'Frau Sommer', model: 'Business_Female_02', role: 'Wahlkampf mit Anti-Korruptions-Kurs', gehorsam: 60, eigensinn: 55, nerven: 65, fitness: 60, oeff: 95,
    look: { h: .98, b: .96, f: 1, skin: 0xe6b795, hair: 0x7a2f1c, hs: 'bob', top: 'suit', tc: 0x2c5f8a, front: 0xf6f3ec, legs: 0x23303f, shoes: 0x17181b },
    lines: {
      start: ['Die Leute sollen mich anfassen können. Das ist der ganze Punkt.', 'Kein Panzerglas. Kein Theater. Los.'], detour: ['Guten Tag! Schön, dass Sie da sind.', 'Moment, dort drüben winkt jemand.'], fan: ['Natürlich, was liegt Ihnen auf dem Herzen?', 'Gern! Und bitte wählen gehen.'],
      obey: ['Einverstanden.', 'Gut.'], refuse: ['Ich laufe nicht vor Bürgern davon.', 'Zwei Sätze noch.'], panic: ['Was passiert hier?!', 'Runter, alle runter!'], hurt: ['Ich bin getroffen!', 'Oh nein.'], thanks: ['Sie haben heute eine Wahl gerettet.', 'Danke. Wirklich.'], grab: ['Ist es ernst? Gut, ich komme.'], stop: ['Liebe Altenburgerinnen und Altenburger! Diese Stadt ist nicht käuflich!'], done: ['Das lief gut. Fahren wir.'],
    },
  },
};
export const DRIVE = { id: 'fahrt', dest: 'Bürgermeisteramt', client: 'anja', time: 'golden', pay: 0, rep: 0, drive: [{ f: .22, t: 'tail' }, { f: .5, t: 'van' }] };
