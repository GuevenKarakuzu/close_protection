# Close Protection

Personenschutz als 3D-Actionspiel im Browser. Du arbeitest dich vom Aufpasser nach oben: Erst begleitest du einen großspurigen Boxer zum Wiegen, dann eine Influencerin durch drei Läden, danach einen Bauunternehmer über seine Baustelle, dann wieder den Boxer durch seine Kampfnacht, dann einen Clubbesitzer durch seine drei Clubs, später Politik, Popstars und Staatsgäste. Die Kampagne hat sechs Stufen und endet je nach deinen Entscheidungen auf eine von vier Arten.

## Aufträge

| | Auftrag | Stand |
|---|---|---|
| 1.1 | Wiegetermin, Kevin Brandt | spielbar |
| 1.2 | Shoppingtour, Lena Vogt | spielbar |
| 1.3 | Baustellenbesuch, Dieter Hallmann | spielbar |
| 1.4 | Kampfnacht, Kevin Brandt (Prüfung) | spielbar |
| 2.1 | Clubnacht, Sami Aydın (erster Einsatzplan) | spielbar |
| 2.2 | Zeugin, Dr. Claudia Reiter (Risiko-Karte, Entführungsversuch) | spielbar |
| 2.3 | Schuldeneintreiber, Marco Bellini (Verhandlung statt Kampf) | spielbar |
| 2.4 | Brandnacht, Sami Aydın, Clubbesitzer | spielbar |
| 2.5 | Aussage, Dr. Claudia Reiter, Prüfung | spielbar |
| 3.1 | Vorstellungsgespräch, Viktor Kral | spielbar |
| 3.2 | Die Übergabe, Viktor Kral | spielbar |
| 3.3 | Die Hochzeit, Katja Kral | spielbar |
| 3.4 | Der Buchhalter, Jonas Feld | spielbar |
| 3.5 | Blutige Krone, Familie Kral, Prüfung | spielbar |
| 4.1 | Weg ins Bürgermeisteramt, Anja Sommer | spielbar als Probeeinsatz |
| 4.1 | Marktplatzrede, Anja Sommer, Bürgermeisterin | spielbar |
| 4.2 | Bad in der Menge, Tim Ahrens, Kandidat | spielbar |
| 4.3 | Konvoi, Minister Rolf Kessler | spielbar |
| 4.4 | Bürgerdialog, Anja Sommer, Bürgermeisterin | spielbar |
| 4.5 | Wahlabend, Prüfung | spielbar |
| 5.1 | Ankunft, NOVA, Popstar | spielbar |
| 5.2 | Keynote, Elias Carver, Konzernchef | spielbar |
| 5.3 | Derby, Sofia Marín, Fußballerin | spielbar |
| 5.4 | Leak, NOVA, Popstar | spielbar |
| 5.5 | Finale Tournee, NOVA, Prüfung | spielbar |
| 6.1 | Staatsbesuch, Präsidentin Helena Varga | spielbar |
| 6.2 | Regatta, Prinz Adrian von Lorvalen | spielbar |
| 6.3 | Nobelpreisrede, Dr. Amara Okoye | spielbar |
| 6.4 | Gipfeltreffen, Präsidentin Helena Varga | spielbar |
| 6.5 | Die letzte Fahrt, Präsidentin Helena Varga, Finale | spielbar |

Was du trägst und dabeihast, richtet sich nach der Stufe des Auftrags. Ein neuer Auftrag ist ein Eintrag in `js/missions.js` und in `STAGES` (`js/career.js`).

Three.js r180, reine ES-Module, kein Build-Schritt.

## Starten

```bash
npm start
```

Dann http://localhost:8080 öffnen. Jeder andere statische Webserver geht auch, `file://` nicht.

## Steuerung

| | Zu Fuß | Im Wagen |
|---|---|---|
| W A S D | Gehen | Gas, Bremse, Lenken |
| Maus | Umsehen | Umsehen |
| Umschalt | Rennen | |
| Linke Taste | Schlagen, dreimal für die Kombination | |
| C | Wegschubsen. Löst einen Griff, schlägt ein Messer aus der Hand, öffnet eine Deckung. Mit Anlauf fallen die meisten um | |
| E, dann 1 bis 4 | Ansprechen und den Ton wählen: freundlich, bestimmt, scharf, Drohung | |
| E | Person im Blick ansprechen oder abweisen | |
| F | Gespräch oder Streit beenden, weiterführen | Ducken |
| 1 2 3 4 | Schutzperson: folgen, halt, runter, eigener Weg | |
| Rechte Taste, Leertaste | Decken (halten) | Handbremse (Leertaste) |
| G, R | Einsatzmittel benutzen oder Waffe ziehen, wechseln (ab Stufe 2) | |
| V | Schulter- oder Ego-Ansicht | Cockpit oder Außenansicht |
| Q | Schulter wechseln | Nach hinten sehen |

Gamepad und Touch werden unterstützt.

## Aufbau

- `js/main.js` Ablauf, Eingabe, Anzeige
- `js/kampf.js` Angreiferarten, Abwehr und Kraft beim Abschirmen
- `js/zeichen.js` Beobachtungen ohne Urteil, harmlose Auffällige, Paare
- `js/zubehoer.js` Brille, Mütze, Rucksack, Größe, Statur und Gang
- `js/gespraech.js` Gespräche in mehreren Runden und Wegschubsen
- `js/personal.js`: Personal an Ständen, Theken, Empfang und Kiosken
- `js/waffe.js`: Pistole, Taser, Pfefferspray (Haltung in `actors.js`, `waffe`)
- `js/boden.js`: Untergrund je Ort und Position, bestimmt den Schrittklang
- `js/audio.js` Ton, vollständig in Echtzeit erzeugt
- `js/missions.js` Aufträge als Daten: Etappen, Texte, Leute am Weg
- `js/career.js` Karrierestufen, Wertung, Ruf und Honorar
- `js/kit.js` Ausstattung je Stufe: Kleidung, Weste, Einsatzmittel, Wagen
- `js/arena.js`, `js/places.js` Hotel, Sporthalle, Bühne mit Waage
- `js/plan.js` Planung: Abholpunkte, Wege, Vorbereitungen
- `js/walk.js` Simulation zu Fuß, ohne Rendering
- `js/tour.js` Einkaufstour: Halte, Wartende, aufdringliche Fans, Verfolger und der Mann mit den Blumen
- `js/site.js`, `js/bau.js`, `js/sitescene.js` Baustelle: Grundriss, Verhalten (Arbeiter, Kran, Radlader, Streit mit dem Ex-Mitarbeiter), Ansicht
- `js/hallmap.js`, `js/night.js`, `js/hallscene.js` Kampfnacht: Grundriss von Halle und Parkplatz, Verhalten (Falk, Boxkampf, Publikum, Überfall), Ansicht
- `js/ride.js` Mitfahrt: Der Klient fährt selbst, ein Wagen folgt
- `js/lagen.js` Lagen: kleine Situationen mit Entscheidung, fast alle harmlos. Der eine Angriff je Auftrag tarnt sich als eine davon
- `js/things.js` Lieferwagen, Rucksack, Blumenstrauß, Eisenstange, Klemmbrett, Gasflasche
- `js/scan.js` Personenanalyse: was jemand tut und ob er verdächtig ist
- `js/walkview.js` Figuren und Kamera zu Fuß
- `js/drive.js` Fahrsimulation, `js/driveview.js`, `js/drivestage.js`, `js/drivemode.js` Ansicht dazu, `js/cabin.js` Innenraum aus derselben Form wie die Karosserie
- `js/stage.js` Bildpipeline: HDR-Himmel, Spiegelung, Umgebungsverdeckung, Lichtschächte, Bloom, AgX
- `js/materials.js` Pflaster mit Parallax und Pfützen, Glas mit berechneten Innenräumen, Laub
- `js/town.js` Altstadt, `js/roadcity.js` Fahrstadt, `js/cityhall.js` Bürgermeisteramt, `js/ziele.js` übrige Fahrziele (Hotel, Motel, Flughafen, Hafen, Staatsanwaltschaft, Lager, Parkhaus, Markt), `js/voegel.js` Tauben und Möwen, `js/cars.js` Fahrzeuge
- `js/star.js` Bühnenkleidung von NOVA und Ensemble, `js/show.js` Konzertbühne mit Lichtshow
- `js/clubmap.js`, `js/clubplan.js`, `js/club.js`, `js/clubscene.js` Clubnacht: Grundrisse, Einsatzplan mit Etappen, Verhalten (Lärm, Falk, Stromausfall, Überfall je nach Plan), Ansicht
- `js/witplan.js`, `js/wit.js` Zeugin: Wegplanung mit Risiko-Ebenen und Fahrspuren, Transporter und Entführungsversuch
- `js/gastromap.js`, `js/gastroplan.js`, `js/gastro.js`, `js/gastroscene.js` Schuldeneintreiber: Grundriss, Einsatzplan mit allen Gesprächstexten, Verhandlung und Überfall, Ansicht
- `js/akt.js`, `js/auftrag.js` Missionsbaukasten: Etappen, Szenen und Bedrohungen (Scharfschütze, Drohne, Rucksäcke, Rammwagen, Panik, Feuer, Maulwurf) für alle Aufträge ab 2.4
- `js/stufe2.js` bis `js/stufe6.js` diese Aufträge als Daten, `js/leute.js` ihre Klienten
- `js/orte.js`, `js/ortscene.js` die Schauplätze dazu: Grundriss und Ansicht
- `js/einrichtung.js` zusätzliche Möbel und Leute je Schauplatz, geprüft mit `node test/einrichtung.mjs` (Wege und Ausgänge frei)
- `test/koepfe.cjs` misst, ob jeder getauschte Kopf in allen Haltungen auf seinem Körper sitzt
- `test/buehne.mjs` prüft jede Bühne: Treppe hinauf, Sprung herunter, feste Posten des Teams
- `test/lernt.mjs` prüft den lernenden Gegner: Gewohnheit entsteht, wird ausgenutzt und verschwindet wieder
- `test/rueck.mjs` prüft die Auswertung nach dem Einsatz (0 grob, 1 klug, `V=1` zeigt alle Sätze)
- `test/hecht.mjs` prüft die Rettung in Zeitlupe (früh, im Zeitfenster, gar nicht, zu weit weg, „Runter“)
- `test/ziel.mjs` prüft, dass jede Mission endet, auch wenn die Angreifer vorher ausgeschaltet sind, und dass jeder Boden Aufnahmen hat
- `test/reden.mjs` prüft die Gespräche: Dein Satz kommt sofort, Sätze beendeter Begegnungen entfallen, nichts läuft verspätet nach
- `js/laeden.js` malt je Ladenart Rückwand und Auslage, das Schild bestimmt den Inhalt. Altstadt und Fahrstadt nutzen dieselben Bilder
- `test/stoffe.cjs` zeichnet jeden Kopf auf jedem erlaubten Körper und meldet Shaderfehler, die Köpfe unsichtbar machen
- `js/blitz.js` Kamerablitze: jeder sitzt an einem Handy in einer Hand, `test/blitz.cjs` prüft das
- `js/glanz.js` Baukasten für Stimmung: Lichtstrahlen, Laser, Lichtflecken, Nebel, Konfetti, Blitzlicht, Feuerwerk, Fahnen, Laufschrift, Hubschrauber. Ein Element ist ein Zeichenaufruf und rechnet in der Grafikkarte
- `js/glanzplan.js` legt je Auftrag und Ort fest, welche Elemente wo stehen und wann der große Moment ist. `js/raum.js` täfelt Innenräume, `GEDRAENGE` in `js/places.js` stellt Zuschauer an den Straßenrand
- `js/masse.js` Menge: Publikum, Tanzende und Sitzende mit eigenen Bewegungen, Flucht zu den Ausgängen bei Panik. Wer sitzt, redet, filmt, beugt sich vor, klatscht oder springt auf, je nachdem, wie laut es gerade ist (`STIMMUNG`)
- `js/truppe.js` Angst der Schutzperson und Teambefehle über Headset (5 voraus, 6 Weg frei oder Person im Blick wegbringen, 7 abschirmen), geprüft mit `node test/team.mjs`
- `js/gefaehrt.js` Löschfahrzeug, Yachten, Boote, Segler, Flugzeug, Bagger, Radlader, Drohne
- `js/actors.js` Figuren, Mocap-Überblendung, Arm-IK
- `tools/` Aufbereitung der Quelldaten zu `assets/`

## Tests

```bash
npm test
```

`node test/akt.mjs alle klug 4` spielt alle Aufträge ab 2.4 ohne Grafik (auch `grob` und `faul`, `faul` darf nie gewinnen). `FROM=2` setzt ab der dritten Etappe auf.

`MISSION=wiegen node test/walkbot.mjs wach 5` spielt den Wiegetermin ohne Grafik, `MISSION=shopping` die Einkaufstour, `MISSION=baustelle` die Baustelle, `node test/night.mjs wach 4` die Kampfnacht, `node test/club.mjs wach 6` die Clubnacht in allen Planvarianten, `node test/wit.mjs wach 18` die Zeugin auf verschiedenen Wegen, `node test/gastro.mjs klug 12` die Restaurant-Eröffnung (auch `grob`, `stumm`, `zufall`, `faul`), `test/ride.mjs` die Mitfahrt, `test/crowd.mjs` prüft das Gedränge, `test/browser.cjs` spielt Szenen im echten Browser (benötigt Playwright), Szene `cslide` prüft je Auftrag, dass niemand gleitet.

## Quellen und Lizenzen

- Figuren und Bewegungen: Microsoft Rocketbox (MIT), `licenses/rocketbox.txt`
- Kampf- und Tanzbewegungen: CMU Graphics Lab Motion Capture Database, `licenses/cmu-mocap.txt`
- Materialien, Requisiten, Himmel: Poly Haven (CC0)
- Bäume: ez-tree (MIT), `licenses/ez-tree.txt`
- Umgebungsverdeckung: n8ao (CC0), `licenses/n8ao.txt`
- Three.js (MIT), `vendor/three-LICENSE.txt`

## Ausliefern

`python3 tools/dist.py` baut `dist/`: dieselben Dateien, Assets in fünf Pakete zusammengefasst.

## Ton

- Titellied „Einen Schritt vor der Nacht“ (`ton/o_titel.bin`): Text und Musik sind neu für dieses Spiel, erzeugt mit `tools/ton.py titel`. Ladebild `assets/cover/cover.webp`: aus den Spielfiguren gestellt mit `tools/cover.cjs`.

- `js/ton.js` spielt Aufnahmen ab: Stimmen und Geräusche im Raum (HRTF), Hall je Ort, Gespräche nacheinander, Umgebung in Schichten. Fehlt eine Aufnahme, springt der künstliche Ton aus `js/audio.js` ein.
- `python3 tools/ton.py klang|effekt|orte` erzeugt Geräusche, Effekte und den Dauerklang je Ort, `python3 tools/ton.py stimmen` alle Stimmen (`-n` zeigt nur den Umfang). Der Schlüssel kommt von außen. Eine Obergrenze (`GRENZE`) bricht ab, bevor das Kontingent überschritten wird.
- `tools/zeilen.mjs` sammelt, was in welcher Mission gesprochen wird, aus Spieldaten und Quelltext (`tools/texte.mjs`, braucht `npm i --no-save acorn`). `test/akt.mjs` meldet Sätze ohne Stimme. Vorhandene Aufnahmen bleiben, nur neue Texte werden erzeugt.
- Dateien: `ton/<mission>.bin` für eine Mission, `ton/k_<person>.bin` je Schutzperson, `ton/alle.bin` für gemeinsame Sätze, `ton/o_<ort>.bin` für Orte. Geladen wird nur, was die Mission braucht. Funk läuft durch einen Sprechfunk-Filter.
- Vertont ist bisher 1.1. Neue Missionen in `VERTONT` (`js/main.js`) eintragen.

## Aussehen der Leute

- `js/kleider.js` färbt Oberteil, Hose oder Rock, Haar und Kopftuch im Shader. `js/actors.js` kombiniert Köpfe und Körper, `js/masse.js` macht dasselbe für Menschenmengen.
- `python3 tools/masken.py` erzeugt Farbmasken und `js/stoffe.js`, einschließlich der Liste, welcher Kopf auf welchen Kragen passt (`tools/passt.py`).

## Zwischensequenzen

`js/film.js` enthält die Szenen als Daten (Kamera, Wege, Posen, Blicke, Mimik, Text) und den Abspieler. Aufruf über `film` im Auftrag, in einer Rede-Szene oder als Szene `{ k: 'film', film, dur }`. Lippen folgen der Sprachaufnahme (`Ton.mund`), Lider und Brauen steuert `Rig.mimik`. Das Titellied startet `js/lied.js` vor allen anderen Modulen.

Jeder Auftrag hat eine Eröffnung, die letzten Aufträge der Stufen einen Epilog (`<id>_ende`). `js/drehbuch.js` enthält nur Bildfolge und Text, `js/regie.js` stellt die Figuren am echten Startort auf und sucht freie Kameraplätze. Regel: Eine Szene verrät nie, wer angreift. Gegner sind im Film unsichtbar und werden im Text nicht erwähnt. `node test/film.mjs [-v]` prüft das für alle Aufträge, dazu freie Sicht, Sprechzeit und Rückstellung. Nach einem Fehlversuch läuft die Eröffnung nicht noch einmal.

## Alle Missionen im Browser prüfen

`python3 -m http.server 8123`, dann `node test/browser.cjs <auftrag> …`. Spielt jeden Auftrag im Schnelldurchlauf durch die echte Anzeige bis zur Auswertung und meldet Fehler und fehlende Stimmen. Mit `VERLIER=1` wird jeder Einsatz verloren.

`node test/varianten.cjs <auftrag> …` spielt jede Planwahl an und prüft, ob in jeder Etappe die Kulisse steht. `node test/schauplatz.mjs` prüft ohne Browser, ob alle wählbaren Orte geladen werden.

## Webfassung

`sh tools/pages.sh` baut `dist-web/` und legt es auf den Zweig `gh-pages`. GitHub Pages zeigt ihn unter https://guevenkarakuzu.github.io/close_protection/. Änderungen auf `main` gehen erst mit diesem Aufruf online. Die Schrift Archivo (OFL) liegt bei, die Seite lädt nichts von fremden Servern. Während der Testphase ist sie für Suchmaschinen gesperrt (`robots` in `tools/dist.py`), das kommt zum Launch wieder heraus.

## Gedächtnis der Schutzpersonen

`js/kennt.js` merkt sich je Klient den letzten Einsatz (`set.kennt`): Verletzung, zu großer Abstand, Grobheit, abgebrochene Gespräche, abgefangene Schläge, Ruhe oder Scheitern. In der nächsten Eröffnung kommt das zur Sprache. Bei schlechten Erinnerungen gibst du ein Versprechen, am Ende sagt die Person, ob du es gehalten hast. Vertrauen von -3 bis 3 verändert Widerspruch (`trotz`), Startlaune und Schreckhaftigkeit (`ruhe`). Wer dich nicht kennt, spricht deinen Ruf an. Test: `node test/kennt.mjs`. Aufträge mit festem Vertrauen prüfen: `BILD='{"v":-3}' node test/akt.mjs <auftrag> klug 4`.

## Trefferwirkung und Übergänge

`Rig.nachzug` in `js/actors.js` blendet bei jedem Wechsel der Bewegung den Versatz zur alten Pose aus, statt zwei Clips zu mischen. Treffer halten das Bild je nach Schlag 45 bis 110 ms an, der letzte Treffer läuft in Zeitlupe. `HIEB` steuert, wie Kopf und Rumpf auf Jab, Cross und Haken reagieren.

## Auswertung nach dem Einsatz

`js/rueck.js` zeichnet während des Einsatzes fünfmal pro Sekunde Wege und Blickrichtung auf und merkt sich je Gegner, wann er im Bild war, wann er erkannt wurde und wann er angriff. `auswertung(sim)` macht daraus Sätze, `js/rueckbild.js` zeigt sie mit Zeitleiste und Karte.

## Jeder kann es sein

Angreifer kommen aus demselben Kleiderschrank wie die Passanten, auch Frauen. Nur wo die Geschichte ein Kostüm verlangt, steht es als `kluft` im Auftrag, feste Männerrollen als `maenner`. Beobachtungen stehen in `js/zeichen.js`: Zwei passen auf Harmlose und Gegner, erst die dritte unterscheidet. Ein Urteil zeigt das Spiel nie an, beide Sorten werden gleich orange markiert. Wer Harmlose beschuldigt oder trifft, verliert Ruf (`abzug` in `js/career.js`, höchstens die Hälfte).

## Nahkampf

Fünf Arten von Angreifern, gemischt nach Karrierestufe (`MISCHUNG` in `js/kampf.js`): schlag, klammer (hält fest, Schubs löst), messer (nicht hineinschlagen, Schubs entwaffnet), profi (blockt von vorn), lockt (will nur weglocken). Abschirmen kostet Kraft (`KRAFT`). Die Testläufer antworten darauf über `test/kampfbot.mjs`.

## Lernender Gegner

`js/lernt.js` misst auf ruhigem Weg, auf welcher Seite, wie weit vorn und mit wie viel Abstand du läufst. `merke` schreibt das nach jedem Einsatz in `set.akte` im Spielstand, der letzte Einsatz zählt so viel wie alle davor. Ab zwei Einsätzen nutzen Angreifer höchstens zwei auffällige Gewohnheiten aus. Im Briefing steht nur eine Andeutung, die Auswertung legt alles offen. Beim zweiten Mal im selben Auftrag verschiebt sich der Zeitpunkt der Trupps.
