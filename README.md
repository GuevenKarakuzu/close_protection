# Close Protection

Personenschutz als 3D-Actionspiel im Browser. Du bringst eine Bürgermeisterin zu Fuß durch die Altstadt zum Wagen, wehrst Angreifer ab oder deckst sie mit dem eigenen Körper, dann folgt die Fahrt mit Verfolgern.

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
| F | Gespräch beenden, weiterführen | Ducken |
| 1 2 3 4 | Schutzperson: folgen, halt, runter, eigener Weg | |
| Rechte Taste, Leertaste | Decken (halten) | Handbremse (Leertaste) |
| V | Schulter- oder Ego-Ansicht | Cockpit oder Außenansicht |
| Q | Schulter wechseln | Nach hinten sehen |

Gamepad und Touch werden unterstützt.

## Aufbau

- `js/main.js` Ablauf, Eingabe, Anzeige
- `js/audio.js` Ton, vollständig in Echtzeit erzeugt
- `js/plan.js` Planung: Abholpunkte, Wege, Vorbereitungen
- `js/walk.js` Simulation zu Fuß, ohne Rendering
- `js/scan.js` Personenanalyse: was jemand tut und ob er verdächtig ist
- `js/walkview.js` Figuren und Kamera zu Fuß
- `js/drive.js` Fahrsimulation, `js/driveview.js`, `js/drivestage.js`, `js/drivemode.js` Ansicht dazu
- `js/stage.js` Bildpipeline: HDR-Himmel, Spiegelung, Umgebungsverdeckung, Lichtschächte, Bloom, AgX
- `js/materials.js` Pflaster mit Parallax und Pfützen, Glas mit berechneten Innenräumen, Laub
- `js/town.js` Altstadt, `js/roadcity.js` Fahrstadt, `js/cityhall.js` Bürgermeisteramt, `js/cars.js` Fahrzeuge
- `js/actors.js` Figuren, Mocap-Überblendung, Arm-IK
- `tools/` Aufbereitung der Quelldaten zu `assets/`

## Tests

```bash
npm test
```

`test/browser.cjs` spielt Szenen im echten Browser (benötigt Playwright).

## Quellen und Lizenzen

- Figuren und Bewegungen: Microsoft Rocketbox (MIT), `licenses/rocketbox.txt`
- Kampfbewegungen: CMU Graphics Lab Motion Capture Database, `licenses/cmu-mocap.txt`
- Materialien, Requisiten, Himmel: Poly Haven (CC0)
- Bäume: ez-tree (MIT), `licenses/ez-tree.txt`
- Umgebungsverdeckung: n8ao (CC0), `licenses/n8ao.txt`
- Three.js (MIT), `vendor/three-LICENSE.txt`

## Ausliefern

`python3 tools/dist.py` baut `dist/`: dieselben Dateien, Assets in fünf Pakete zusammengefasst.
