# Close Protection

Personenschutz als 3D-Actionspiel im Browser. Du arbeitest dich vom Aufpasser nach oben: Erst begleitest du einen großspurigen Boxer zum Wiegen, dann eine Influencerin durch drei Läden, danach einen Bauunternehmer über seine Baustelle, dann wieder den Boxer durch seine Kampfnacht, dann einen Clubbesitzer durch seine drei Clubs, später eine Bürgermeisterin samt Fahrt mit Verfolgern.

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
| 4.1 | Weg ins Bürgermeisteramt, Anja Sommer | spielbar als Probeeinsatz |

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
- `js/town.js` Altstadt, `js/roadcity.js` Fahrstadt, `js/cityhall.js` Bürgermeisteramt, `js/cars.js` Fahrzeuge
- `js/clubmap.js`, `js/clubplan.js`, `js/club.js`, `js/clubscene.js` Clubnacht: Grundrisse, Einsatzplan mit Etappen, Verhalten (Lärm, Falk, Stromausfall, Überfall je nach Plan), Ansicht
- `js/witplan.js`, `js/wit.js` Zeugin: Wegplanung mit Risiko-Ebenen und Fahrspuren, Transporter und Entführungsversuch
- `js/gastromap.js`, `js/gastroplan.js`, `js/gastro.js`, `js/gastroscene.js` Schuldeneintreiber: Grundriss, Einsatzplan mit allen Gesprächstexten, Verhandlung und Überfall, Ansicht
- `js/actors.js` Figuren, Mocap-Überblendung, Arm-IK
- `tools/` Aufbereitung der Quelldaten zu `assets/`

## Tests

```bash
npm test
```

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
