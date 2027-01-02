// Einsatzplan der Restaurant-Eröffnung: Gesprächsplatz, Ausgang, Vorbereitung. Dazu Miras Kommentar, die Etappen und das Gespräch selbst. Reine Daten.
import { BELL as B, TALK } from './gastromap.js';
export const DEFAULT = { ort: 'tisch', aus: 'vorn', prep: 'schein' };
export const ORTE = {
  tisch: { name: 'An Tisch fünf', text: 'Mitten im Lokal. Vor Publikum benimmt sich jeder, aber jedes laute Wort hören die Gäste mit.' },
  buero: { name: 'Im Büro', text: 'Tür zu, unter sich. Dort redet es sich offener. Hinein und hinaus geht es nur auf einem Weg.' },
};
export const AUS = {
  vorn: { name: 'Vordertür', text: 'Durch die Gäste und über die Lange Gasse nach Westen. Hell, bis auf die Lücken zwischen den Häusern.' },
  hof: { name: 'Hintertür', text: 'Durch die Küche zur Ringstraße. Kurz und ohne Gedränge, dafür ohne Zeugen.' },
};
export const PREPS = {
  schein: { name: 'Schuldschein prüfen', text: 'Ein Anwalt liest, was Bellini damals wirklich unterschrieben hat.' },
  krug: { name: 'Krug durchleuchten', text: 'Wer ist der Mann, und wie redet man am besten mit ihm?' },
  marco: { name: 'Vorgespräch mit Bellini', text: 'Ehrliche Zahlen auf den Tisch. Und eine Abmachung, wer heute redet.' },
};
export const valid = p => { const o = { ...DEFAULT, ...p }; if (!Object.hasOwn(ORTE, o.ort)) o.ort = DEFAULT.ort; if (!Object.hasOwn(AUS, o.aus)) o.aus = DEFAULT.aus; if (!Object.hasOwn(PREPS, o.prep)) o.prep = DEFAULT.prep; return { ort: o.ort, aus: o.aus, prep: o.prep }; };
export function review(p) {
  const L = [{ tisch: 'Am Tisch bleibt Krug höflich, solange die Leute hinsehen. Verlier dort bloß nicht die Ruhe, sonst steht es morgen in der Zeitung.', buero: 'Im Büro sieht euch niemand. Das nimmt Krug den Druck, aber dir auch die Zeugen.' }[p.ort], { vorn: 'Auf der Langen Gasse ist es abends hell. Schau trotzdem in jede Lücke, bevor Bellini daran vorbeigeht.', hof: 'Hinter dem Haus brennt eine einzige Lampe. An der Ecke zur Fischergasse siehst du erst etwas, wenn du dort stehst.' }[p.aus], { schein: 'Mit dem Schein in der Hand redest du über Zahlen statt über Gefühle.', krug: 'Ich höre mich um. Sobald ich etwas über Krug weiß, sage ich es dir über Funk.', marco: 'Gut. Bellini redet sich sonst um Kopf und Kragen.' }[p.prep]];
  if (p.ort === 'buero' && p.aus === 'hof') L.push('Büro und Hof, beides ohne Publikum. Wenn es schiefgeht, seid ihr allein.'); else if (p.ort === 'tisch' && p.aus === 'vorn') L.push('Alles vor aller Augen. Das passt zu einer Eröffnung.'); return L;
}
// Wo jemand lauern kann. up: steht offen herum
export const TRAPS = { vorn: [{ x: -6.4, z: 11.4 }, { x: -17.4, z: 2.6, up: 1 }], hof: [{ x: 23.4, z: 42.4 }, { x: 28.4, z: 46.8, up: 1 }] };
const at = o => ({ x: o.x, z: o.z });
export function legs(p) {
  p = valid(p); const T = TALK[p.ort], hof = p.aus === 'hof', off = p.ort === 'buero', bar = { x: 5.6, z: 30.4 };
  return [
    { name: 'Restaurant Bellini', at: 'vor dem Restaurant', to: 'juwel', end: at(B.out), p: [{ x: 58, z: -4 }, { x: 46, z: 4 }, { x: 28, z: 7 }, { x: 16.6, z: 8.2 }, at(B.out)], meets: 1, goal: 'Bring Bellini zu seinem Restaurant', near: 'Bleib bei ihm bis zur Tür',
      scene: { k: 'band', dur: 17, status: 'eröffnet sein Lokal', task: 'Behalte die Gäste im Auge', sub: 'Bellini hält eine Rede', say: [[1.2, 'Bellini', 'Freunde! Zwölf Jahre habe ich in fremden Küchen gestanden.'], [5.6, 'Bellini', 'Ab heute steht mein Name über der Tür. Und das Risotto geht aufs Haus!'], [12.6, 'Bellini', 'Hiermit ist das Bellini eröffnet! Hinein mit euch!']] } },
    { name: 'Theke', at: 'im Restaurant', in: 1, end: bar, p: [at(B.door), { x: 9, z: 20 }, { x: 9, z: 27.6 }, bar], meets: 0, goal: 'Bring Bellini zur Theke', near: 'Seine Köchin winkt',
      scene: { k: 'gruss', dur: 24, status: 'bei der Köchin', task: 'Wer ist nicht zum Essen hier?', sub: 'Sieh dir Tisch fünf und die Leute am Rand an', say: [[1, 'Rosa', 'Chef, an Tisch fünf sitzen zwei Herren. Ohne Reservierung, ohne Bestellung.'], [6, 'Bellini', 'Krug. Ausgerechnet heute.'], [9.6, 'Rosa', 'Er sagt, du schuldest ihm vierzigtausend.'], [14, 'Bellini', 'So viel war es nie. Rede du mit ihm, bitte. Bei mir endet das mit einer Pfanne.'], [19.6, 'Rosa', off ? 'Ich schicke sie ins Büro. Da hört es wenigstens keiner.' : 'Dann aber leise. Nebenan sitzt der Mann von der Zeitung.']] } },
    { name: off ? 'Büro' : 'Tisch fünf', at: 'im Restaurant', in: 1, end: at(T.up), p: off ? [bar, { x: 9.8, z: 30.4 }, { x: 13, z: 30.8 }, { x: 13, z: 34 }, at(T.up)] : [bar, { x: 6.6, z: 29 }, at(T.up)], meets: 0, goal: off ? 'Bring Bellini ins Büro' : 'Bring Bellini an Tisch fünf', near: 'Stell dich zu ihm',
      scene: { k: 'deal', dur: 1e9, status: 'sitzt Krug gegenüber', task: 'Verhandle mit Krug', sub: 'Hör zu, was er wirklich will' } },
    { name: hof ? 'Hintertür' : 'Vordertür', at: 'im Restaurant', in: 1, end: at(hof ? B.back : B.door), p: [at(T.up), ...(off ? [{ x: 13, z: 34 }, { x: 13, z: 30.8 }] : [{ x: 8, z: 28.4 }]), ...(hof ? [{ x: 9.85, z: 30.6 }, at(B.back)] : [{ x: 9, z: 27.6 }, { x: 9, z: 20 }, at(B.door)])], meets: 0, goal: 'Bring Bellini nach draußen', near: 'Bleib bei ihm bis zur Tür', scene: { k: 'gate', out: 1, status: 'geht hinaus', task: 'Raus hier', sub: 'Frische Luft' } },
    { name: 'Wagen', to: hof ? 's5' : 'm3', end: hof ? { x: 35, z: 46.8 } : { x: -25, z: 7.4 }, p: hof ? [at(B.rear), { x: 20, z: 46 }, { x: 28, z: 46.4 }, { x: 35, z: 46.8 }] : [at(B.out), { x: 3.6, z: 8.2 }, { x: -6, z: 7 }, { x: -16, z: 5.2 }, { x: -25, z: 7.4 }], meets: 0, goal: 'Bring Bellini zum Wagen', near: 'Bleib bei ihm, bis er einsteigt', trap: p.aus },
  ];
}
// ---------- Das Gespräch ----------
// Krug will in jeder Runde etwas anderes: r Respekt, z Zahlen, g Grenzen. Man hört es seinen Worten an
export const RUNDEN = [
  { krug: { r: 'Ein schönes Lokal, Herr Bellini. Nur grüßen tut man alte Bekannte offenbar nicht mehr.', z: 'Sparen wir uns den Wein. Vierzigtausend. Heute.', g: 'Und wer bist du? Der Hund an der Leine?' }, du: { r: 'Guten Abend, Herr Krug. Schön, dass wir in Ruhe reden.', z: 'Kommen wir zur Sache. Worum genau geht es?', g: 'Ich bin der, an dem du heute nicht vorbeikommst.' } },
  { krug: { r: 'Drei Briefe habe ich ihm geschrieben. Von Hand. Nicht eine Antwort.', z: 'Achtzehn geliehen, vierzig zurück. Das ist Mathematik.', g: 'Er zahlt, weil ich es sage. Noch Fragen?' }, du: { r: 'Das war nicht anständig. Er bittet Sie um Entschuldigung.', z: 'Dann rechnen wir es durch, Posten für Posten.', g: 'Ja. Seit wann machst du hier die Regeln?' }, w: ['schein', 'Auf dem Schein stehen achtzehntausend und vier Prozent. Mehr nicht.'] },
  { krug: { r: 'Ich war selbst einmal Wirt. Das tut weh, wenn so ein Laden schließen muss.', z: 'Eine Scheibe kostet dreitausend, eine Küche vierzig. Nur zum Vergleich.', g: 'Rocco wird ungeduldig. Soll ich ihn von der Leine lassen?' }, du: { r: 'Dann wissen Sie besser als ich, was dieser Abend für ihn bedeutet.', z: 'Ein geschlossenes Lokal zahlt Ihnen keinen Cent.', g: 'Versuch es. Ich stehe genau hier.' }, w: ['krug', 'Ihr Lokal hieß Zur Linde. Die Leute reden heute noch gut darüber.'] },
  { krug: { r: 'Machen Sie mir einen Vorschlag, bei dem ich mein Gesicht nicht verliere.', z: 'Was kann er zahlen? Beträge, keine Geschichten.', g: 'Alles heute. Oder wir bleiben, bis der letzte Gast geht.' }, du: { r: 'Er kommt jeden Ersten selbst zu Ihnen. Persönlich, mit Handschlag.', z: 'Ein Teil heute, der Rest in festen Raten, schriftlich.', g: 'Ihr geht heute mit leeren Händen. Durch die Vordertür.' }, w: ['marco', 'Sechstausend heute, dann zweitausend im Monat. Ich habe seine Bücher gesehen.'] },
  { krug: { r: 'Und woher weiß ich, dass sein Wort noch etwas gilt?', z: 'Termin, Betrag, Unterschrift. Dann sind wir fertig.', g: 'Und wenn er nicht zahlt? Stehst du dann wieder so da?' }, du: { r: 'Sehen Sie ihm in die Augen. Er schämt sich, und er hält sein Wort.', z: 'Zweitausend, jeden Ersten. Hier, er unterschreibt.', g: 'Ja. Jedes einzelne Mal.' } },
];
// Woran man Krugs Art erkennt, bevor er den Mund aufmacht
export const ART = { r: { cue: ['Hat die Serviette ordentlich gefaltet', 'Wartet, dass man ihn zuerst grüßt', 'Legt Wert auf Umgangsformen'], funk: 'Krug war zwanzig Jahre lang Wirt. Wer ihn respektvoll behandelt, kommt weit.' }, z: { cue: ['Tippt mit dem Finger Zahlen auf die Tischdecke', 'Schaut zum dritten Mal auf die Uhr', 'Will es schnell und genau'], funk: 'Krug ist Buchhalter, kein Schläger. Nenn ihm Zahlen, dann hört er zu.' }, g: { cue: ['Mustert dich von oben bis unten', 'Lächelt, wenn jemand wegschaut', 'Prüft, wer zuerst nachgibt'], funk: 'Krug testet jeden. Wer einknickt, hat bei ihm verloren. Bleib gerade stehen.' } };
export const REAKT = { gut: ['Hm. Das lässt sich hören.', 'Endlich einer, mit dem man reden kann.', 'Sie hören wenigstens zu.', 'Gut. Weiter.'], lau: ['Das ist nicht, was ich gefragt habe.', 'Sie reden an mir vorbei.', 'Mag sein. Und?'], schlecht: ['Das war die falsche Antwort.', 'Rocco, hast du das gehört?', 'Vorsicht, junger Mann.', 'So redet niemand mit mir.'], stumm: ['Keine Antwort ist auch eine.', 'Hat es dir die Sprache verschlagen?'] };
