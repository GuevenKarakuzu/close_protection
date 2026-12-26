// Aufträge als reine Daten: Klient, Etappen, Leute am Weg, Texte. Neue Aufträge kommen hier dazu.
// Etappe: p = Weg, to = Knoten für Umwege, foe = Bereich, in dem der Angreifer lauert, rivals = Anteil am Weg, an dem Pöbler stehen
const HALL = { x: 94.4, z: -20 };
export const SCALE = { x: 91.95, z: -20, y: .42, from: HALL };
// Halte der Einkaufstour: vor den Ladentüren, am freien Stuhl im Café, am Taxi
const HUT = { x: -43.67, z: 10.7 }, GOLD = { x: -17.09, z: 10.7 }, ATELIER = { x: 77.74, z: 10.7 }, CAFE = { x: 71.4, z: -11.9 }, SEAT = { x: 73.2, z: -10.06, yaw: Math.PI }, TAXI = { x: 67.6, z: 46.8 };
export const MISSIONS = {
  wiegen: {
    id: 'wiegen', name: 'Kevin', lagen: 6, real: [.3, .5], van: { leg: 1, x: 17, z: -27, rot: Math.PI / 2, man: [21.4, -27.2, Math.PI], out: [13.2, -26.9] }, no: '1.1', stage: 1, title: 'Wiegetermin', client: 'kevin', time: 'morning', yaw: -Math.PI / 2, pay: 600, rep: 250, crowd: 30,
    pace: 1.45, gap: [58, 84], boxer: true, stubborn: .35, kinds: ['photo', 'chat'], style: { crowd: 30, meets: 2, look: 19, trig: [5, 7] }, weigh: true, props: ['podium'],
    legs: [
      { name: 'Sporthalle', to: 'sport', end: HALL, p: ['mode', 'm4', 'juwel', 'm5', 'm6', 'm7', { x: 95, z: -11 }, HALL], rivals: [.42], meets: 1, goal: 'Begleite Kevin zur Sporthalle', near: 'Bleib bei ihm bis zur Waage', via: [{ x: 95, z: -11 }] },
      { name: 'Altenburger Hof', to: 'hotel', p: [HALL, { x: 95, z: -11 }, 'm7', 'm6', 'k2', 'h5', 'h3', 'm3', 'm2', 'hotel'], rivals: [.33], meets: 1, goal: 'Bring Kevin ins Hotel', near: 'Bleib bei ihm bis zur Tür' },
    ],
    intro: 'Bring den Boxer Kevin „The Hammer“ Brandt zum Wiegen und danach heil ins Hotel. Sein größter Gegner ist sein Mundwerk.',
    brief: 'Morgen steigt Kevin zu seinem ersten Profikampf in den Ring. Heute muss er auf die Waage. Du holst ihn beim Trainer in der Langen Gasse ab, bringst ihn zu Fuß zur Sporthalle und danach ins Hotel.',
    about: [['Klient', 'Kevin „The Hammer“ Brandt, 24. Großspurig, gutmütig, hört selten beim ersten Mal.'], ['Worauf es ankommt', 'Er darf sich nicht prügeln. Eine kaputte Hand, und der Kampf ist abgesagt.'], ['Was man hört', 'Die Anhänger von Novak sind seit gestern in der Stadt. Und im Wettbüro am Ring hat jemand sehr viel Geld auf Novak gesetzt.'], ['Der Weg', 'Hin über die belebte Lange Gasse. Danach nimmt er gern die Hofgasse, weil ihn dort keiner anspricht.']],
    he: 'Er', way: 'Der Weg', again: 'Ab der Waage weiter', capped: 'Neu angesetzt ab der Waage, dafür gibt es höchstens Rang B.', met: 'Kevin blüht auf',
    hud: { meter: 'Laune', own: 'geht seinen Weg', car: false }, end: { win: 'Gewogen, gesund und sicher im Hotel.', down: 'Du bist zu Boden gegangen.', lost: 'Kevin ist verletzt. Der Kampf ist abgesagt.' },
    status: { photo: 'posiert für ein Foto', chat: 'gibt ein Autogramm' },
    hint: {
      start: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gehen, <kbd>Maus</kbd> umsehen, <kbd>Umschalt</kbd> rennen. Kevin kennt den Weg zur Sporthalle. Bleib in seiner Nähe und behalte die Leute im Auge.', tstart: 'Links bewegst du dich, rechts siehst du dich um. Kevin kennt den Weg zur Sporthalle. Bleib in seiner Nähe.',
      order: 'Mit <kbd>1</kbd> bis <kbd>4</kbd> gibst du Kevin Anweisungen. Er hört nicht immer beim ersten Mal, dann sag es noch einmal.', torder: 'Mit den Knöpfen unten gibst du Kevin Anweisungen. Er hört nicht immer beim ersten Mal, dann sag es noch einmal.',
      fan: 'Ein Fan möchte zu Kevin. Das hebt seine Laune, hält euch aber auf. <kbd>E</kbd> weist freundlich ab, <kbd>F</kbd> führt Kevin weiter.', tfan: 'Ein Fan möchte zu Kevin. Das hebt seine Laune, hält euch aber auf. „Folgen“ führt ihn weiter.',
      rival: 'Kevin lässt sich provozieren. Geh dazwischen und beruhige die Leute mit <kbd>E</kbd>, oder zieh Kevin mit <kbd>F</kbd> weg. Ist der Ring voll, fliegen Fäuste.', trival: 'Kevin lässt sich provozieren. Geh nah heran und tippe „Ansprechen“, oder zieh ihn mit „Folgen“ weg. Ist der Ring voll, fliegen Fäuste.',
      weigh: 'Kevin steht auf der Waage. Sieh dir das Publikum an: Einer ist nicht wegen des Boxens hier.', back: 'Weiter zum Hotel. Der Weg führt durch die Hofgasse, dort ist es eng und still.',
      foe: 'Ein Schläger! <kbd>Linke Taste</kbd> schlägt zu, drei Treffer schicken ihn zu Boden. <kbd>Leertaste</kbd> halten: Du deckst Kevin. Beeil dich, sonst schlägt er selbst zu und verletzt sich die Hand.', tfoe: 'Ein Schläger! „Schlag“ trifft ihn, drei Treffer schicken ihn zu Boden. „Decken“ halten: Du deckst Kevin. Beeil dich, sonst schlägt er selbst zu.',
    },
  },
  shopping: {
    id: 'shopping', name: 'Lena', lagen: 6, real: [.12, .5], van: { leg: 4, x: 61.05, z: 33, rot: 0, man: [61, 29.4, 0], out: [61.1, 36.6] }, no: '1.2', stage: 1, title: 'Shoppingtour', client: 'lena', time: 'evening', yaw: -Math.PI / 2, pay: 600, rep: 250, crowd: 32,
    pace: 1.35, gap: [26, 40], stubborn: .15, kinds: ['photo', 'pushy', 'chat'], style: { crowd: 32, meets: 1, look: 19, trig: [5, 7] }, tour: true, strike: .4, props: ['shops', 'taxi'],
    legs: [
      { name: 'Hutmacher Eck', at: 'beim Hutmacher', to: 'm3', end: HUT, p: ['hotel', 'm2', { x: -52, z: 7.6 }, HUT], meets: 1, goal: 'Begleite Lena zum Hutmacher', near: 'Bleib bei ihr bis zur Ladentür', posts: [[-51.5, 3.4], [-37.2, 4], [-40, 2.6], [-54, 9.4]], bys: ['bags', 'phone'],
        scene: { k: 'shop', door: { x: -43.67, z: 12, nx: 0, nz: -1 }, dur: 13, status: 'im Laden', task: 'Behalte die Straße im Auge', sub: 'Lena probiert Hüte an', say: [[.4, 'Lena', 'Zwei Minuten. Vielleicht zehn.'], [9, 'Lena', 'Rot oder Schwarz? Ach was, beide!']] } },
      { name: 'Goldschmied Rau', at: 'beim Goldschmied', to: 'mode', end: GOLD, p: [HUT, 'm3', { x: -25, z: 7.4 }, GOLD], meets: 0, goal: 'Begleite Lena zum Goldschmied', near: 'Bleib bei ihr bis zur Ladentür', posts: [[-24.8, 3.6], [-9.4, 3.8], [-19.6, 2.8], [-27.5, 9.3]], bys: ['wait', 'look'],
        scene: { k: 'shop', reel: 14, door: { x: -17.09, z: 12, nx: 0, nz: -1 }, dur: 10, status: 'im Laden', task: 'Halte die Leute auf Abstand', sub: 'Lena filmt vor dem Laden', task2: 'Behalte die Straße im Auge', sub2: 'Lena sieht sich Ringe an', say: [[1.2, 'Lena', 'Hallo ihr Lieben! Ratet mal, wo ich gerade stehe.'], [9, 'Lena', 'Goldschmied Rau, Lange Gasse. Kommt vorbei!'], [15.5, 'Lena', 'Bin kurz drin. Lass keinen durchs Fenster filmen.']] } },
      { name: 'Atelier Nord', at: 'am Atelier', to: 'm6', end: ATELIER, p: [GOLD, 'm4', { x: 12, z: 7.6 }, 'm5', { x: 44, z: 3.6 }, 'm6', ATELIER], meets: 2, goal: 'Begleite Lena zum Atelier Nord', near: 'Bleib bei ihr bis zur Ladentür', posts: [[70.4, 3.2], [84.6, 3], [79, 3.4], [68.2, 9.3]], bys: ['photo', 'bags'],
        scene: { k: 'shop', door: { x: 77.74, z: 12, nx: 0, nz: -1 }, dur: 13, status: 'im Laden', task: 'Behalte die Straße im Auge', sub: 'Lena ist in der Umkleide', say: [[.4, 'Lena', 'Das Kleid aus dem Schaufenster. Drück mir die Daumen.'], [10, 'Lena', 'Es passt! Ich nehme es.']] } },
      { name: 'Café Kranz', at: 'am Café', to: 'cafe', end: CAFE, p: [ATELIER, { x: 77, z: 5 }, 'm6', { x: 65.5, z: -6 }, CAFE], meets: 1, goal: 'Begleite Lena ins Café', near: 'Bleib bei ihr, bis sie sitzt', face: SEAT, posts: [[63, -10.5], [68.2, -18.6], [66.2, -2.6], [74, -21.6]], bys: ['call', 'rest'],
        scene: { k: 'cafe', seat: SEAT, dur: 17, status: 'im Café', task: 'Sieh dir die Leute am Platz an', sub: 'Lena trinkt einen Kaffee', say: [[2.6, 'Lena', 'Ist hier noch frei? Danke.'], [8, 'Lena', 'Schau nicht so. Setz dich hin oder stell dich weg.'], [15, 'Lena', 'Das Taxi steht am Ring. Durch die Fischergasse sind wir gleich da.']] } },
      { name: 'Taxi', to: 's6', end: TAXI, p: [CAFE, { x: 65.5, z: -6 }, 'm6', 's6', TAXI], meets: 0, goal: 'Bring Lena zum Taxi', near: 'Bleib bei ihr, bis sie einsteigt' },
    ],
    intro: 'Begleite Influencerin Lena Vogt durch drei Läden und ins Café. Achtzigtausend Leute folgen ihr. Nicht alle nur im Netz.',
    brief: 'Lena dreht einen Einkaufsbummel durch die Altstadt: Hutmacher, Goldschmied, Atelier, danach ein Kaffee am Markt. Am Ring wartet ein Taxi.',
    about: [['Klientin', 'Lena Vogt, 26, Mode, 80.000 Follower. Schlagfertig, aber dünnhäutig, seit fremde Blumen vor ihrer Wohnung liegen.'], ['Worauf es ankommt', 'Während sie im Laden ist, gehört die Straße dir. Merk dir Gesichter. Ein Verdacht allein reicht nicht.'], ['Was man hört', 'Die Kommentare unter ihren Bildern kennen Orte, die sie nie genannt hat. Wer es ist, weiß niemand.'], ['Der Weg', 'Die Lange Gasse entlang bis zum Markt. Zum Taxi geht es durch die Fischergasse, dort gibt es keinen Seitenweg.']],
    he: 'Sie', way: 'Der Weg', again: 'Ab dem letzten Halt weiter', capped: 'Neu angesetzt ab dem letzten Halt, dafür gibt es höchstens Rang B.', met: 'Lena strahlt', spots: [[HUT, '1'], [GOLD, '2'], [ATELIER, '3'], [CAFE, 'C'], [TAXI, 'T']],
    hud: { meter: 'Laune', own: 'bummelt', car: false }, end: { win: 'Lena sitzt im Taxi. Drei Tüten, kein Kratzer.', down: 'Du bist zu Boden gegangen.', lost: 'Er ist an Lena herangekommen.' },
    status: { photo: 'macht ein Selfie', chat: 'plaudert', pushy: 'wird bedrängt' },
    hint: {
      start: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gehen, <kbd>Maus</kbd> umsehen, <kbd>Umschalt</kbd> rennen. Lena bummelt von Laden zu Laden. Bleib in ihrer Nähe und sieh dir an, wer sonst noch da ist.', tstart: 'Links bewegst du dich, rechts siehst du dich um. Lena bummelt von Laden zu Laden. Bleib in ihrer Nähe.',
      order: 'Mit <kbd>1</kbd> bis <kbd>4</kbd> gibst du Lena Anweisungen. Lässt du sie zu lange allein, nutzt das jemand aus.', torder: 'Mit den Knöpfen unten gibst du Lena Anweisungen. Lässt du sie zu lange allein, nutzt das jemand aus.',
      fan: 'Ein Fan möchte zu Lena. Das hebt ihre Laune, hält euch aber auf. <kbd>E</kbd> weist freundlich ab, <kbd>F</kbd> führt Lena weiter.', tfan: 'Ein Fan möchte zu Lena. Das hebt ihre Laune, hält euch aber auf. „Folgen“ führt sie weiter.',
      pushy: 'Der hält keinen Abstand und filmt Lena ins Gesicht. Sieh ihn an und halte ihn mit <kbd>E</kbd> fern.', tpushy: 'Der hält keinen Abstand und filmt Lena ins Gesicht. Sieh ihn an und tippe „Ansprechen“.',
      shop: 'Lena ist beschäftigt, die Straße gehört dir. Sieh dir die Wartenden an und merk dir, wer herumsteht. Wer an zwei Orten auftaucht, ist kein Zufall.',
      again: 'Den hast du heute schon gesehen. Stell ihn mit <kbd>E</kbd>, solange du bestimmst, wo es passiert.', tagain: 'Den hast du heute schon gesehen. Geh hin und tippe „Ansprechen“, solange du bestimmst, wo es passiert.',
      back: 'Weiter geht es ab dem letzten Halt. Irgendwo hier ist er noch.', taxi: 'Zum Taxi geht es durch die Fischergasse. Dort ist es eng und still.',
      foe: 'Angriff! <kbd>Linke Taste</kbd> schlägt zu, drei Treffer schicken ihn zu Boden. <kbd>Leertaste</kbd> halten: Du deckst Lena.', tfoe: 'Angriff! „Schlag“ trifft ihn, drei Treffer schicken ihn zu Boden. „Decken“ halten: Du deckst Lena.',
    },
  },
  sommer: {
    id: 'sommer', no: '4.1', stage: 4, title: 'Weg ins Bürgermeisteramt', client: 'anja', time: 'evening', plan: true, intro: 'Bring Bürgermeisterin Anja Sommer durch die Altstadt zum Wagen. Nicht jeder hier meint es gut.',
    hud: { meter: 'Bürgernähe', own: 'geht ihren Weg', car: true }, end: { win: 'Am Wagen. Alle vollzählig.', down: 'Du bist zu Boden gegangen.', lost: 'Sie sind an ihr drangekommen.' }, status: { photo: 'macht ein Foto', chat: 'plaudert', gripe: 'hört zu' }, hint: {},
  },
};
// Worte der Leute und die Antworten darauf
// Was Fremde in den Lagen sagen, für alle Klienten gleich
export const STREET = {
  runner: ['Halt! Warten! Mein Bus!', 'Vorsicht, ich muss durch!'], way: ['Entschuldigung, wo geht es zum Rathaus?', 'Verzeihung, kennen Sie sich hier aus?'], group: ['Einmal ist keinmal! Prost, Tobi!', 'Platz da, der Bräutigam kommt!'], van: ['Moment noch, ich lade gerade ab!', 'Geht gleich weiter, zwei Kisten noch!'], vanfree: ['So, jetzt passt es. Danke!', 'Fertig. Ihr könnt durch.'],
  answer: { runner: 'Mein Bus! Lassen Sie mich!', gift: 'Schade. Dann eben nicht.', way: 'Ah, am Markt links. Danke!', shadow: 'Ich? Ich wohne hier vorne.', hand: 'Ich wollte nur ein Bild machen.' }, ask: { runner: 'Langsam! Hier lang, bitte.', gift: 'Danke, wir nehmen nichts an.', way: 'Am Markt links, dann sehen Sie es.', shadow: 'Kann ich Ihnen helfen?', hand: 'Hände bitte so, dass ich sie sehe.' },
};
export const TALK = {
  anja: {
    call: { photo: ['Frau Sommer! Ein schnelles Foto?', 'Darf ich ein Bild machen? Meine Mutter glaubt mir das nie.'], chat: ['Frau Sommer, haben Sie eine Minute?', 'Schön, Sie mal ohne Bühne zu sehen!'], gripe: ['Frau Sommer, so geht das nicht weiter!', 'Moment mal, Sie sind doch die Bürgermeisterin?'] },
    talk: { photo: ['Einmal lächeln, bitte.', 'Noch eins, zur Sicherheit.'], chat: ['Der neue Spielplatz ist wirklich schön geworden.', 'Meine Tochter will jetzt auch in die Politik.'], gripe: ['Seit März ist die Straße aufgerissen. Seit März!', 'Drei Anträge, keine Antwort. Das ist doch kein Zustand.'] },
    bye: { photo: ['Danke! Das wird gerahmt.', 'Super, vielen Dank!'], chat: ['Danke für die Zeit. Alles Gute!', 'Meine Stimme haben Sie.'], gripe: ['Na gut. Aber ich nehme Sie beim Wort.', 'Immerhin hört mal jemand zu.'] },
    vip: { stall: ['Die Äpfel sehen gut aus.', 'Hier kaufe ich samstags immer ein.'], window: ['Schau an, die haben umdekoriert.', 'Das wäre etwas für meine Schwester.', 'Einen Moment, das sehe ich mir an.', 'Schön, dass es diesen Laden noch gibt.'], photo: ['Aber gern. Kommen Sie.', 'Natürlich. So viel Zeit muss sein.'], chat: ['Erzählen Sie, wie läuft es bei Ihnen?', 'Freut mich! Wohnen Sie hier?'], gripe: ['Da haben Sie recht. Ich kümmere mich darum.', 'Schreiben Sie mir direkt, dann landet es auf meinem Tisch.'], cut: ['Es tut mir leid, ich muss weiter.', 'Mein Schatten drängelt. Bis bald!'], refuse: ['Heute leider nicht. Danke für Ihr Verständnis.', 'Bitte ein andermal, wir sind in Eile.'] },
    civ: ['Alles gut, ich bin gleich weg.', 'Ist das nicht Frau Sommer? Schönen Abend!', 'Ja? Ich wohne hier.'], who: ['Bürgerin', 'Bürger'],
  },
  kevin: {
    call: { photo: ['Hammer! Hey, Hammer! Ein Foto!', 'Das ist doch Kevin Brandt! Machst du ein Bild mit mir?'], chat: ['Kevin! Unterschreibst du mir das?', 'Champ! Ich hab Karten für Samstag!'] },
    talk: { photo: ['Und jetzt mit Faust!', 'Noch eins, bitte böse gucken.'], chat: ['Schreib „Für Benni“. Der ist dein größter Fan.', 'Mein ganzer Block kommt zum Kampf.'] },
    bye: { photo: ['Danke, Hammer! Hau ihn um!', 'Das glaubt mir keiner!'], chat: ['Danke! Wir sehen uns am Ring!', 'Viel Glück, Kevin!'] },
    vip: { stall: ['Eine Banane geht noch. Kohlenhydrate.', 'Darf ich noch nicht essen. Erst die Waage.'], window: ['Moment, das Schaufenster spiegelt gut.', 'Schau dir diese Schultern an.', 'Den Mantel hole ich mir von der Siegprämie.'], photo: ['Klar, ein Foto mit dem Champ!', 'Komm her. Meine gute Seite ist links. Und rechts.'], chat: ['Für wen soll ich schreiben?', 'Samstag, dritte Runde. Merk dir das.'], cut: ['Mein Aufpasser hat es eilig. Bis Samstag!', 'Sorry, Chef sagt weiter.'], refuse: ['Heute nicht, er muss auf die Waage.', 'Nach dem Kampf gern. Danke dir.'] },
    civ: ['Alles gut, ich gehe nur zur Arbeit.', 'War das nicht der Boxer aus der Zeitung?', 'Ja? Ich wohne hier.'], who: ['Fan', 'Fan'],
    jeer: ['Hey, Hammer! Eher Gummihämmerchen!', 'Novak faltet dich zusammen, Brandt!', 'Schaut mal, da läuft die zweite Runde K. o.!'], bark: ['Sag das noch mal. Komm, sag es noch mal!', 'Willst du es jetzt gleich herausfinden?'], back: ['Trau dich doch, ohne deinen Babysitter!', 'Große Klappe, dünne Ärmchen!'],
    calm: ['Lasst gut sein, Jungs. Samstag könnt ihr pfeifen, so viel ihr wollt.', 'Er kämpft morgen, nicht heute. Schönen Tag noch.'], calmed: ['Schon gut. Wir sehen uns am Ring.', 'Pff. Glück gehabt.'], pull: ['Ja, ja. Ich komm ja schon.', 'Okay. Aber merk dir sein Gesicht.'], deny: ['Entspann dich mal.', 'Du bist nicht mein Trainer.', 'Gleich.'],
    weigh: { hello: ['Sprecher', 'Meine Damen und Herren: Kevin „The Hammer“ Brandt!'], kilo: ['Sprecher', '69 Komma 8 Kilo. Das Limit ist gehalten!'], boo: ['Novak-Fan', 'Buh! Leg noch die große Klappe dazu, dann passt es nicht mehr!'], boast: ['Kevin', 'Sagt Novak, er soll ein Kissen mitbringen!'] }, fist: ['Aua. Verdammt, meine Hand!', 'Der hat angefangen!'],
    msg: ['Schau mal, was der schreibt: „Hübsche Jacke, Hammer.“', '„Dreh dich nicht um.“ Wer hat meine Nummer?'], given: ['Ein Energydrink, schon offen. Den trinke ich lieber nicht.', 'Selbst gemixt. Willst du mal probieren?'], gift: ['Hammer! Ich hab was für dich!', 'Für den Champ! Selbst gemacht!'],
  },
  lena: {
    call: { photo: ['Lena! Machst du ein Selfie mit mir?', 'Oh mein Gott, bist du das wirklich?'], chat: ['Lena! Wo hast du die Weste her?', 'Hi! Ich schaue jedes deiner Videos!'], pushy: ['Lena! Hierher schauen! Lena!', 'Ich bin live! Sag was!'] },
    talk: { photo: ['Warte, noch eins mit Filter.', 'Meine Freundinnen drehen durch.'], chat: ['Wegen dir nähe ich jetzt selbst.', 'Dein Video über Secondhand war super.'], pushy: ['Bleib stehen, das gibt Klicks!', 'Komm schon, nur ganz nah ran!'] },
    bye: { photo: ['Danke! Ich markiere dich!', 'Beste Lena!'], chat: ['Danke dir! Bis zum nächsten Video!', 'Ich drücke dir die Daumen!'], pushy: ['Alles drauf. Danke, tschüss!', 'Das geht viral.'] },
    vip: { stall: ['Oh, frische Blumen. Nein. Bitte keine Blumen.', 'Das Tuch da ist hübsch.'], window: ['Warte, das Licht ist gerade perfekt.', 'Das wäre was für die Herbstreihe.', 'Wer dekoriert denn so? Großartig.'], photo: ['Klar! Komm, wir machen das hier im Licht.', 'Gern! Von links, bitte.'], chat: ['Das ist lieb, danke dir!', 'Flohmarkt, drei Euro. Ehrlich!'], pushy: ['Hey, nicht so nah. Bitte!', 'Kannst du bitte das Handy runternehmen?'], cut: ['Sorry, ich muss weiter!', 'Mein Aufpasser guckt schon.'], refuse: ['Heute leider nicht, sie dreht gerade.', 'Nachher gern. Danke fürs Verständnis.'] },
    ward: ['Zwei Schritte zurück, bitte.', 'Handy runter. Sie hat Nein gesagt.'], civ: ['Alles gut, ich gehe nur einkaufen.', 'Ist das die aus dem Internet?', 'Ja? Ich wohne hier.'], who: ['Fan', 'Fan'],
    deny: ['Gleich, nur noch ein Bild.', 'Eine Sekunde!', 'Entspann dich.'], false: ['Ich warte hier nur. Ist das verboten?', 'Wie bitte? Ich stehe hier jeden Tag.'], shrug: ['Ich? Ich warte nur auf den Bus.', 'Darf man hier nicht stehen?'], ask: ['Kann ich Ihnen helfen?', 'Warten Sie auf jemanden?'],
    caught: ['Zweimal derselbe Mann, zwei verschiedene Läden. Das war es für heute.', 'Ich kenne Ihr Gesicht. Und die Polizei gleich auch.'], gone: ['Ich mache nur Bilder! Bezahlt hat mich der mit den Blumen.', 'Ich fotografiere bloß. Der Mann mit dem Strauß zahlt gut dafür.'], gone2: ['Schon gut. Ich gehe ja.'], cornered: ['Sie gehört zu mir! Geh mir aus dem Weg!', 'Du verstehst das nicht. Sie wartet auf mich!'], flowers: ['Meine Blumen hat sie auch nie beantwortet. Weg da!', 'Jeden Tag Blumen. Und kein Wort von ihr!'],
    msg: ['Da schreibt mir einer: „Schöne Weste heute.“', '„Du hast dich umgezogen.“ Wer schreibt mir so etwas?'], given: ['Eine Karte. „Bis gleich.“ Von wem ist das?', 'Eine Kerze, ohne Absender. Ich mag das nicht.'], gift: ['Lena! Ich habe etwas für dich!', 'Ein Geschenk für Lena!'],
  },
};
