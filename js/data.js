// Inhalte: Klienten, Missionen, Ausrüstung, Training. Neue Aufträge entstehen hier, ohne Programmierung.
export const CLIENTS = {
  kevin: {
    name: 'Kevin „The Hammer“ Brandt', short: 'Kevin', role: 'Amateurboxer vor dem ersten Profikampf', gehorsam: 40, eigensinn: 70, nerven: 80, fitness: 90, oeff: 70,
    look: { h: 1.06, b: 1.18, skin: 0xd9a27c, hair: 0x3a2718, hs: 'short', top: 'hoodie', tc: 0xb3202c, legs: 0x1c1d22, shoes: 0xf0f0f0 },
    lines: {
      start: ['Heute Waage, Samstag K. o. Bleib locker, Kleiner.', 'Wehe, du ruinierst mir den Auftritt.'], detour: ['Moment, das Schaufenster spiegelt gut.', 'Warte. Die Leute wollen den Hammer sehen.'], fan: ['Klar, ein Foto mit dem Champ!', 'Komm her, Bruder!'],
      obey: ['Ja, ja.', 'Schon gut.'], refuse: ['Entspann dich mal.', 'Du bist nicht mein Trainer.'], panic: ['Ey, was soll das?!', 'Alter!'], hurt: ['Ah! Mein Auge!', 'Der hat mich erwischt!'], thanks: ['Nicht schlecht. Du hast ja Hände.', 'Okay. Respekt.'], grab: ['Hey, nicht am Arm ziehen!'], stop: ['Fotos! Doppelbizeps, bitte schön.'], done: ['Auf Gewicht. Ab nach Hause.'],
    },
  },
  lena: {
    name: 'Lena Vogt', short: 'Lena', role: 'Mode-Influencerin, 80.000 Follower, ein Stalker', gehorsam: 60, eigensinn: 60, nerven: 30, fitness: 60, oeff: 90,
    look: { h: .97, b: .88, f: 1, skin: 0xe9bd9c, hair: 0xc99a52, hs: 'long', top: 'coat', tc: 0xd8b48a, legs: 0x2b2f3a, shoes: 0x5b3a29, bag: 0x8e1f2f },
    lines: {
      start: ['Drei Läden, dann Kaffee. Und bitte schau nicht so grimmig.', 'Er hat mir wieder geschrieben. Bleib nah bei mir, ja?'], detour: ['Oh, warte, das muss ich filmen.', 'Eine Sekunde, das Licht ist perfekt!'], fan: ['Hi! Klar, komm mit aufs Bild!', 'Du folgst mir? Wie süß!'],
      obey: ['Okay, okay.', 'Bin da.'], refuse: ['Gleich, nur noch ein Clip.', 'Mach mich nicht nervös.'], panic: ['Oh Gott, oh Gott!', 'Er ist es! Er ist hier!'], hurt: ['Au! Hilfe!', 'Ich blute!'], thanks: ['Danke. Ich zittere noch.', 'Du hast ihn gesehen, bevor ich ihn gesehen habe.'], grab: ['Okay, ich komme mit!'], stop: ['Das Kleid da! Moment.', 'Nur ganz kurz anschauen.'], done: ['Genug für heute. Bring mich zum Wagen.'],
    },
  },
  reiter: {
    name: 'Dr. Claudia Reiter', short: 'Dr. Reiter', role: 'Pharma-Managerin und Kronzeugin', gehorsam: 85, eigensinn: 20, nerven: 40, fitness: 45, oeff: 15,
    look: { h: .99, b: .93, f: 1, skin: 0xe3b594, hair: 0x4b3a30, hs: 'bun', top: 'suit', tc: 0x3d4654, front: 0xf2efe8, legs: 0x2a2f3a, shoes: 0x17181b, glasses: 1 },
    lines: {
      start: ['Wenn ich heute aussage, ist es vorbei. Bringen Sie mich hin.', 'Ich tue, was Sie sagen. Bitte bringen Sie mich an.'], detour: ['Einen Moment, mein Anwalt ruft an.', 'Ich brauche kurz Luft.'], fan: ['Bitte, nicht jetzt.'],
      obey: ['Verstanden.', 'Ja.'], refuse: ['Ich brauche einen Moment.'], panic: ['Sie haben mich gefunden!', 'Nein, nein, nein!'], hurt: ['Ich bin getroffen!', 'Mein Arm!'], thanks: ['Ohne Sie stünde ich nicht hier.', 'Danke. Gehen wir weiter.'], grab: ['Ich bin bei Ihnen.'], stop: ['Die Aussage ist unterschrieben. Zwei Minuten.'], done: ['Es ist getan. Bringen Sie mich hier weg.'],
    },
  },
  viktor: {
    name: 'Viktor Kral', short: 'Viktor', role: 'Mafiaboss. Charmant, gefährlich, misstrauisch', gehorsam: 25, eigensinn: 60, nerven: 90, fitness: 45, oeff: 25,
    look: { h: 1.02, b: 1.16, skin: 0xd4a383, hair: 0x9a9a98, hs: 'short', beard: 1, top: 'suit', tc: 0x1a1b20, front: 0x8e1f2f, legs: 0x17181c, shoes: 0x0f0f10 },
    lines: {
      start: ['Eine Übergabe. Zwei Minuten. Was soll schon passieren?', 'Halten Sie die Augen offen. Auch bei meinen eigenen Leuten.'], detour: ['Ich rauche eine. Sie warten.', 'Schöne Nacht. Finden Sie nicht?'], fan: ['Verschwinde.'],
      obey: ['Wenn es sein muss.', 'Hm.'], refuse: ['Ich renne vor niemandem weg.', 'Sie arbeiten für mich, nicht umgekehrt.'], panic: ['Hunde!', 'Das wird jemand bereuen!'], hurt: ['Verdammt. Nur ein Kratzer.', 'Schießen Sie zurück!'], thanks: ['Gut. Sehr gut. Sie gefallen mir.', 'Das merke ich mir.'], grab: ['Finger weg von meinem Mantel.'], stop: ['Das Geld stimmt. Aber wo sind seine Leute?'], done: ['Mir gefällt die Stille nicht. Zum Wagen.'],
    },
  },
  anja: {
    name: 'Bürgermeisterin Anja Sommer', short: 'Frau Sommer', role: 'Wahlkampf mit Anti-Korruptions-Kurs', gehorsam: 60, eigensinn: 55, nerven: 65, fitness: 60, oeff: 95,
    look: { h: .98, b: .96, f: 1, skin: 0xe6b795, hair: 0x7a2f1c, hs: 'bob', top: 'suit', tc: 0x2c5f8a, front: 0xf6f3ec, legs: 0x23303f, shoes: 0x17181b },
    lines: {
      start: ['Die Leute sollen mich anfassen können. Das ist der ganze Punkt.', 'Kein Panzerglas. Kein Theater. Los.'], detour: ['Guten Tag! Schön, dass Sie da sind.', 'Moment, dort drüben winkt jemand.'], fan: ['Natürlich, was liegt Ihnen auf dem Herzen?', 'Gern! Und bitte wählen gehen.'],
      obey: ['Einverstanden.', 'Gut.'], refuse: ['Ich laufe nicht vor Bürgern davon.', 'Zwei Sätze noch.'], panic: ['Was passiert hier?!', 'Runter, alle runter!'], hurt: ['Ich bin getroffen!', 'Oh nein.'], thanks: ['Sie haben heute eine Wahl gerettet.', 'Danke. Wirklich.'], grab: ['Ist es ernst? Gut, ich komme.'], stop: ['Liebe Altenburgerinnen und Altenburger! Diese Stadt ist nicht käuflich!'], done: ['Das lief gut. Fahren wir.'],
    },
  },
  kessler: {
    name: 'Landesminister Rolf Kessler', short: 'Kessler', role: 'Innenminister, harter Kurs gegen organisierte Kriminalität', gehorsam: 70, eigensinn: 40, nerven: 60, fitness: 40, oeff: 50,
    look: { h: 1.02, b: 1.1, skin: 0xe0b090, hair: 0x7c7c7a, hs: 'short', glasses: 1, top: 'suit', tc: 0x2b3140, front: 0xf2efe8, legs: 0x262b38, shoes: 0x111113 },
    lines: { start: ['Mein Flug wartet nicht.'], detour: [''], fan: [''], obey: ['Verstanden.', 'Ich bin unten.'], refuse: ['Ich telefoniere.'], panic: ['Was machen die da?!', 'Fahren Sie, fahren Sie!'], hurt: ['Ich bin getroffen!', 'Mein Arm!'], thanks: ['Saubere Arbeit.', 'Das werde ich mir merken.'], grab: [''], stop: [''], done: [''] },
  },
};

// beats: leg 0 = Hinweg, 1 = Rückweg; f = Fortschritt auf dem Abschnitt
export const MISSIONS = [
  {
    id: 'm1', tier: 1, title: 'Wiegetermin', client: 'kevin', time: 'morning', start: 'hotel', stops: [{ n: 'sport', t: 12, label: 'Sporthalle' }], pay: 600, rep: 250, need: 0, vetos: 2,
    brief: 'Kevin muss vom Hotel zur Sporthalle auf die Waage und danach zum Wagen. Fans des Gegners haben angekündigt, ihm „Glück zu wünschen“. Die Wettmafia hat Geld auf den anderen gesetzt.',
    threat: 'Niedrig. Aufdringliche Fans, eventuell zwei Schläger ohne Waffen.', tutorial: true,
    beats: [{ leg: 0, f: .1, t: 'fan' }, { leg: 0, f: .34, t: 'decoy' }, { leg: 0, f: .62, t: 'thugs', n: 1 }, { leg: 1, f: .12, t: 'fan' }, { leg: 1, f: .5, t: 'thugs', n: 2 }],
    intel: { frage: 'Hotelportier: „Zwei Typen in schwarzen Kapuzenjacken haben nach Brandt gefragt.“', kamera: 'Kamera Lange Gasse: Einer der beiden wartet hinter dem Marktplatz.' },
  },
  {
    id: 'm2', dest: 'Lenas Wohnung', drive: [{ f: .4, t: 'tail' }], tier: 1, title: 'Shoppingtour', client: 'lena', time: 'golden', start: 'hotel', stops: [{ n: 'mode', t: 10, label: 'Modehaus' }, { n: 'juwel', t: 10, label: 'Juwelier' }, { n: 'cafe', t: 14, label: 'Café' }], pay: 900, rep: 350, need: 1, vetos: 2,
    brief: 'Lena will drei Stationen für ihren Kanal: Modehaus, Juwelier, Café. Seit Wochen schickt ihr derselbe Mann Fotos, die er aus nächster Nähe macht. Er wird heute in der Menge sein.',
    threat: 'Mittel. Ein Einzeltäter, vermutlich Messer. Er taucht mehrfach auf, bevor er handelt.',
    beats: [{ leg: 0, f: .08, t: 'stalker' }, { leg: 0, f: .28, t: 'fan' }, { leg: 0, f: .42, t: 'stalker' }, { leg: 0, f: .6, t: 'decoy' }, { leg: 0, f: .8, t: 'fan' }, { leg: 1, f: .1, t: 'decoy' }, { leg: 1, f: .45, t: 'stalker', attack: 1 }],
    intel: { frage: 'Verkäuferin: „Ein Mann mit {look} steht jeden Tag hier. Er kauft nie etwas.“', kamera: 'Kameraauswertung: Der Mann hält Abstand und nähert sich erst auf dem Rückweg.' },
  },
  {
    id: 'm3', dest: 'Safehouse', drive: [{ f: .2, t: 'tail' }, { f: .5, t: 'van' }, { f: .68, t: 'block' }], tier: 2, title: 'Zeugin', client: 'reiter', time: 'rain', start: 'wohnung', stops: [{ n: 'rathaus', t: 14, label: 'Gericht im Rathaus' }], pay: 2600, rep: 700, need: 2, vetos: 1,
    brief: 'Dr. Reiter sagt heute gegen ihren früheren Konzern aus. Man will sie nicht töten, man will sie verschwinden lassen. Rechnen Sie mit einem Transporter, sobald Sie an einer befahrenen Straße sind.',
    threat: 'Hoch. Professionelles Entführungsteam, Einschüchterung auf dem Weg.',
    beats: [{ leg: 0, f: .2, t: 'decoy' }, { leg: 0, f: .42, t: 'thugs', n: 2 }, { leg: 0, f: .8, t: 'decoy' }, { leg: 1, f: .15, t: 'knife' }, { leg: 1, f: .74, t: 'kidnap' }],
    intel: { frage: 'Taxifahrer: „Ein weißer Transporter dreht seit einer Stunde Runden auf der Ringstraße.“', kamera: 'Verkehrskamera: Der Transporter hält immer dort, wo ein dunkler Wagen wartet.' },
  },
  {
    id: 'm4', dest: 'Krals Villa', drive: [{ f: .16, t: 'tail', n: 2 }, { f: .45, t: 'bike' }, { f: .66, t: 'block' }], tier: 3, title: 'Die Übergabe', client: 'viktor', time: 'night', start: 'carO', stops: [{ n: 'uebergabe', t: 14, label: 'Übergabe im Gerbergang' }], pay: 7000, rep: 1400, need: 3, gun: true, vetos: 1,
    brief: 'Viktor Kral trifft einen Rivalen im Gerbergang. Eine Tasche gegen eine Unterschrift. Er sagt, es sei Routine. Er hat Ihnen trotzdem eine Pistole besorgt.',
    threat: 'Sehr hoch. Schusswaffen. Wahrscheinlich ein Verräter in den eigenen Reihen.',
    beats: [{ leg: 0, f: .25, t: 'decoy' }, { leg: 0, f: .55, t: 'thugs', n: 1 }, { leg: 1, f: .06, t: 'gun' }, { leg: 1, f: .38, t: 'thugs', n: 2, w: 'pipe' }, { leg: 1, f: .72, t: 'gun', n: 2 }],
    intel: { frage: 'Informant: „Kral wird verkauft. Der Schütze trägt Handschuhe und einen langen Mantel.“', kamera: 'Kamera Gerbergang: Bewegung kurz vor dem Termin. Mindestens zwei Personen.' },
  },
  {
    id: 'm5', dest: 'Bürgermeisteramt', drive: [{ f: .22, t: 'bike' }, { f: .5, t: 'van' }, { f: .66, t: 'tail' }], tier: 4, title: 'Marktplatzrede', client: 'anja', time: 'golden', start: 'carM', stops: [{ n: 'rathaus', t: 32, label: 'Rede vor dem Rathaus' }], pay: 18000, rep: 2500, need: 4, gun: true, partner: true, dense: 1.35, vetos: 1,
    brief: 'Wahlkampfauftritt vor dem Rathaus. Die Bürgermeisterin will das Bad in der Menge. Sie bekommen eine Kollegin: Mira Tan deckt die Seite, die Sie offen lassen. Mit T setzen Sie sie auf eine markierte Person an.',
    threat: 'Sehr hoch. Zwei voneinander unabhängige Täter, einer mit Messer, einer mit Schusswaffe.',
    beats: [{ leg: 0, f: .15, t: 'fan' }, { leg: 0, f: .4, t: 'decoy' }, { leg: 0, f: .7, t: 'knife' }, { leg: 'stop', f: .45, t: 'gun' }, { leg: 1, f: .15, t: 'fan' }, { leg: 1, f: .4, t: 'thugs', n: 2 }, { leg: 1, f: .78, t: 'gun' }],
    intel: { frage: 'Marktfrau: „Der mit dem langen Mantel kauft nichts und schaut nur zu den Stufen.“', kamera: 'Kamera Rathaus: Eine Person wurde in zwei Nächten auf dem Platz gefilmt.' },
  },
  {
    id: 'm6', tier: 4, title: 'Konvoi', client: 'kessler', time: 'morning', start: 'carM', stops: [{ n: 'rathaus', t: 1, label: '' }], pay: 26000, rep: 3200, need: 5, driveOnly: true, convoy: true, dest: 'Flughafen', drive: [{ f: .12, t: 'bike' }, { f: .32, t: 'block' }, { f: .5, t: 'tail', n: 2 }, { f: .78, t: 'van' }],
    brief: 'Innenminister Kessler muss zum Flughafen. Ein Zwei-Fahrzeug-Konvoi: Du fährst den Minister, Mira Tan fährt voraus. Mit T setzt du sie auf einen Verfolger an.',
    threat: 'Sehr hoch. Organisierte Täter mit mehreren Fahrzeugen.', beats: [], intel: { frage: 'Kioskbesitzer: „An der Hauptroute stellen zwei Männer Wagen quer und warten.“', kamera: 'Verkehrskamera: Ein Transporter steht mit laufendem Motor in einer Seitenstraße.' },
  },
];
export const TRAINING = { id: 'fahrt', training: true, tier: 1, title: 'Fahrtraining', client: 'kevin', time: 'morning', pay: 0, rep: 0, driveOnly: true, dest: 'Trainingsziel', drive: [{ f: .38, t: 'tail' }], stops: [], beats: [] };

export function sideJob(seed, cleared, R) {
  const tier = Math.max(1, Math.min(4, cleared)), cl = R.pick(['kevin', 'lena', 'reiter', 'anja', ...(tier > 2 ? ['viktor'] : [])]);
  const starts = ['hotel', 'wohnung', 'carW', 'carO', 'mode'], goals = { sport: 'Sporthalle', cafe: 'Café', rathaus: 'Rathaus', juwel: 'Juwelier', uebergabe: 'Treffpunkt Gerbergang' };
  const start = R.pick(starts), gk = R.pick(Object.keys(goals)), hard = [['thugs'], ['thugs', 'knife'], ['knife', 'kidnap', 'thugs'], ['gun', 'kidnap', 'knife', 'thugs']][tier - 1];
  const beats = [{ leg: 0, f: .15, t: R.pick(['fan', 'decoy']) }, { leg: 0, f: .5, t: R.pick(['decoy', 'thugs']), n: 1 }, { leg: 1, f: .15, t: R.pick(['fan', 'decoy']) }, { leg: 1, f: .55, t: R.pick(hard), n: tier > 1 ? 2 : 1 }];
  if (tier > 2) beats.splice(2, 0, { leg: 0, f: .8, t: 'knife' });
  const drive = [{ f: .3, t: 'tail', n: tier > 2 ? 2 : 1 }, ...(tier > 1 ? [{ f: .62, t: R.pick(tier > 2 ? ['bike', 'block', 'van'] : ['van', 'block']) }] : [])];
  return {
    drive, dest: 'Safehouse', id: 'side', side: true, seed, tier, client: cl, time: R.pick(['morning', 'golden', 'rain', 'night']), start, stops: [{ n: gk, t: 12, label: goals[gk] }], pay: [450, 1100, 2800, 6500][tier - 1], rep: [100, 180, 320, 600][tier - 1], need: 1, gun: tier > 2, vetos: 1,
    title: 'Nebenauftrag: ' + goals[gk], brief: 'Ein kurzfristiger Auftrag aus der Börse. Wenig Vorlauf, wenig Informationen. Ort, Klient und Gegner werden jedes Mal neu gemischt.', threat: ['Niedrig.', 'Mittel.', 'Hoch.', 'Sehr hoch.'][tier - 1] + ' Lage unklar.', beats,
    intel: { frage: 'Anwohner: „Hier lungern heute Leute herum, die ich nicht kenne.“', kamera: 'Kamera: Die auffälligen Personen konzentrieren sich auf den Rückweg.' },
  };
}

export const GEAR = [
  { id: 'spray', name: 'Pfefferspray', cost: 350, text: 'Blendet im Nahbereich. Vorsicht mit Unbeteiligten.' },
  { id: 'vest1', name: 'Weste Klasse I', cost: 900, text: 'Fängt 35 % des Schadens ab, den du für andere kassierst.' },
  { id: 'taser', name: 'Taser', cost: 1200, text: 'Zwei Kartuschen, bis 8 Meter. Setzt sofort außer Gefecht.' },
  { id: 'limo', name: 'Gepanzerte Limousine', cost: 6500, text: 'Der Wagen steckt Rammstöße und Schüsse deutlich besser weg.' },
  { id: 'vest2', name: 'Weste Klasse IV', cost: 5200, text: 'Fängt 60 % des Schadens ab, auch bei Schüssen.' },
];
export const SKILLS = [
  { id: 'sense', name: 'Wahrnehmung', cost: [400, 1500, 5000], text: 'Du liest Hinweise schneller und aus größerer Entfernung.' },
  { id: 'fight', name: 'Nahkampf', cost: [400, 1500, 5000], text: 'Mehr Wirkung, größeres Zeitfenster zum Entwaffnen.' },
  { id: 'guard', name: 'Schutz', cost: [400, 1500, 5000], text: 'Schnelleres Body Cover, weniger Tempoverlust beim Führen.' },
  { id: 'body', name: 'Kondition', cost: [300, 1200, 4000], text: 'Mehr Ausdauer und Lebenspunkte.' },
  { id: 'drive', name: 'Fahren', cost: [400, 1500, 5000], text: 'Bessere Beschleunigung, weniger Schaden bei Rammstößen.' },
];
export const RECON = [
  { id: 'begehung', name: 'Vorab-Begehung', cost: 80, text: 'Zeigt, an welcher Stelle deines Plans ein Angriff am wahrscheinlichsten ist.' },
  { id: 'frage', name: 'Anwohner befragen', cost: 60, text: 'Ein Zeuge beschreibt, worauf du achten musst.' },
  { id: 'kamera', name: 'Kamerazugriff', cost: 150, text: 'Bewegungsmuster der Gegner. Verdächtige sind im Einsatz schneller zu lesen.' },
];
export const TITLES = [[0, 'Aufpasser'], [600, 'Personenschützer'], [1300, 'Problemlöser'], [2700, 'Teamleiter'], [5200, 'Sicherheitschef'], [12000, 'Elite']];
export const titleFor = rep => TITLES.filter(t => rep >= t[0]).pop()[1];
export const NEXT = rep => TITLES.find(t => rep < t[0]);
