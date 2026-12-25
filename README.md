# Close Protection: spielbarer Prototyp

Start lokal: im Ordner `npx serve .` (oder `python3 -m http.server`) ausführen und die angezeigte Adresse öffnen. Kein Build-Schritt.

| Datei | Aufgabe (GDD-System) |
|---|---|
| `js/data.js` | Klienten, Missionen, Ausrüstung als Daten. Neue Aufträge hier anlegen |
| `js/world.js` | Karte, Straßennetz, Navigation, Kollision |
| `js/sim.js` | Autoritative Simulation ohne Grafik: VIPController, ThreatDirector, CrowdSystem, CombatSystem, TeamSystem |
| `js/roads.js` | Straßennetz, Routen und Hindernisse der Fahrphase |
| `js/drive.js` | Fahrphase ohne Grafik: Fahrphysik, Verkehr, Verfolger, Motorrad, Rammangriff, Sperre, Begleitwagen |
| `js/roadcity.js`, `driveview.js` | Fahrstadt, Cockpit mit Rückspiegel, Außenansicht |
| `js/map.js` | PlanningSystem: Lagekarte und Analyse des Plans |
| `js/city.js`, `people.js`, `textures.js`, `render.js` | Darstellung (Three.js r180), alles prozedural |
| `js/audio.js` | Synthetischer Ton |
| `js/main.js` | Ablauf, Eingabe, HUD, Speicherstand |

Tests: `node test/bot.mjs smart 5` lässt einen Bot alle Missionen spielen, `node test/bot.mjs idle 5` prüft, ob Passivität bestraft wird.

Fahrphase: `node test/drivebot.mjs go 3 [0-3]` fährt alle Aufträge auf allen vier Routen (letzte Zahl = Teilmenge für parallele Läufe), `node test/drivebot.mjs idle 1` bleibt stehen. Browser: `node test/shot.cjs <ordner> dflow` spielt Planung, Fußweg, Fahrt und Auswertung durch.
