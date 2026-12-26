// Aufträge als reine Daten: Klient, Etappen, Leute am Weg, Texte. Neue Aufträge kommen hier dazu.
// Etappe: p = Weg, to = Knoten für Umwege, foe = Bereich, in dem der Angreifer lauert, rivals = Anteil am Weg, an dem Pöbler stehen
const HALL = { x: 94.4, z: -20 };
export const SCALE = { x: 91.95, z: -20, y: .42, from: HALL };
export const MISSIONS = {
  wiegen: {
    id: 'wiegen', no: '1.1', stage: 1, title: 'Wiegetermin', client: 'kevin', time: 'morning', yaw: -Math.PI / 2, pay: 600, rep: 250, crowd: 30,
    pace: 1.45, gap: [58, 84], boxer: true, stubborn: .35, kinds: ['photo', 'chat'], style: { crowd: 30, meets: 2, look: 19, trig: [5, 7] }, weigh: true, props: ['podium'],
    legs: [
      { name: 'Sporthalle', to: 'sport', end: HALL, p: ['hotel', 'm2', 'm3', 'mode', 'm4', 'juwel', 'm5', 'm6', 'm7', { x: 95, z: -11 }, HALL], rivals: [.36], meets: 2, goal: 'Begleite Kevin zur Sporthalle' },
      { name: 'Altenburger Hof', to: 'hotel', p: [HALL, { x: 95, z: -11 }, 'm7', 'm6', 'k2', 'h5', 'h3', 'm3', 'm2', 'hotel'], rivals: [.33], meets: 1, foe: [.5, .64], goal: 'Bring Kevin zurück ins Hotel' },
    ],
    intro: 'Bring den Boxer Kevin „The Hammer“ Brandt zum Wiegen und heil zurück ins Hotel. Sein größter Gegner ist sein Mundwerk.',
    brief: 'Morgen steigt Kevin zu seinem ersten Profikampf in den Ring. Heute muss er auf die Waage: zu Fuß vom Hotel zur Sporthalle und wieder zurück.',
    about: [['Klient', 'Kevin „The Hammer“ Brandt, 24. Großspurig, gutmütig, hört selten beim ersten Mal.'], ['Worauf es ankommt', 'Er darf sich nicht prügeln. Eine kaputte Hand, und der Kampf ist abgesagt.'], ['Was man hört', 'Die Anhänger von Novak sind seit gestern in der Stadt. Und im Wettbüro am Ring hat jemand sehr viel Geld auf Novak gesetzt.'], ['Der Weg', 'Hin über die belebte Lange Gasse. Zurück nimmt er gern die Hofgasse, weil ihn dort keiner anspricht.']],
    hud: { meter: 'Laune', own: 'geht seinen Weg', car: false }, end: { win: 'Gewogen, gesund, zurück im Hotel.', down: 'Du bist zu Boden gegangen.', lost: 'Kevin ist verletzt. Der Kampf ist abgesagt.' },
    status: { photo: 'posiert für ein Foto', chat: 'gibt ein Autogramm' },
    hint: {
      start: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gehen, <kbd>Maus</kbd> umsehen, <kbd>Umschalt</kbd> rennen. Kevin kennt den Weg zur Sporthalle. Bleib in seiner Nähe und behalte die Leute im Auge.', tstart: 'Links bewegst du dich, rechts siehst du dich um. Kevin kennt den Weg zur Sporthalle. Bleib in seiner Nähe.',
      order: 'Mit <kbd>1</kbd> bis <kbd>4</kbd> gibst du Kevin Anweisungen. Er hört nicht immer beim ersten Mal, dann sag es noch einmal.', torder: 'Mit den Knöpfen unten gibst du Kevin Anweisungen. Er hört nicht immer beim ersten Mal, dann sag es noch einmal.',
      fan: 'Ein Fan möchte zu Kevin. Das hebt seine Laune, hält euch aber auf. <kbd>E</kbd> weist freundlich ab, <kbd>F</kbd> führt Kevin weiter.', tfan: 'Ein Fan möchte zu Kevin. Das hebt seine Laune, hält euch aber auf. „Folgen“ führt ihn weiter.',
      rival: 'Kevin lässt sich provozieren. Geh dazwischen und beruhige die Leute mit <kbd>E</kbd>, oder zieh Kevin mit <kbd>F</kbd> weg. Ist der Ring voll, fliegen Fäuste.', trival: 'Kevin lässt sich provozieren. Geh nah heran und tippe „Ansprechen“, oder zieh ihn mit „Folgen“ weg. Ist der Ring voll, fliegen Fäuste.',
      weigh: 'Kevin steht auf der Waage. Sieh dir das Publikum an: Einer ist nicht wegen des Boxens hier.', back: 'Zurück zum Hotel. Der Weg führt durch die Hofgasse, dort ist es eng und still.',
      foe: 'Ein Schläger! <kbd>Linke Taste</kbd> schlägt zu, drei Treffer schicken ihn zu Boden. <kbd>Leertaste</kbd> halten: Du deckst Kevin. Beeil dich, sonst schlägt er selbst zu und verletzt sich die Hand.', tfoe: 'Ein Schläger! „Schlag“ trifft ihn, drei Treffer schicken ihn zu Boden. „Decken“ halten: Du deckst Kevin. Beeil dich, sonst schlägt er selbst zu.',
    },
  },
  sommer: {
    id: 'sommer', no: '4.1', stage: 4, title: 'Weg ins Bürgermeisteramt', client: 'anja', time: 'evening', plan: true, intro: 'Bring Bürgermeisterin Anja Sommer durch die Altstadt zum Wagen. Nicht jeder hier meint es gut.',
    hud: { meter: 'Bürgernähe', own: 'geht ihren Weg', car: true }, end: { win: 'Am Wagen. Alle vollzählig.', down: 'Du bist zu Boden gegangen.', lost: 'Sie sind an ihr drangekommen.' }, status: { photo: 'macht ein Foto', chat: 'plaudert', gripe: 'hört zu' }, hint: {},
  },
};
// Worte der Leute und die Antworten darauf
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
  },
};
