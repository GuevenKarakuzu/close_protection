// Trifft die Pistole den Schützen auf Dach oder Container, wenn das Fadenkreuz auf ihm liegt? node test/schuetze.mjs
import { Nav, buildProps, yawTo } from '../js/world.js'; import { Walk } from '../js/walk.js'; import { solids, without } from '../js/places.js'; import { MISSIONS } from '../js/missions.js'; import { planOf } from '../js/auftrag.js';
let bad = 0;
for (const [id, leg, x, y, z] of [['krone', 2, 7, 5.2, 2.4], ['uebergabe', 0, -14, 5.2, 5], ['finale', 0, 29.4, 11, -34]]) for (const [wie, soll] of [['drauf', 1], ['daneben', 0], ['zu tief', 0]]) {
  const M = MISSIONS[id], s = new Walk({ nav: new Nav([...buildProps(), ...solids(M)], without(M)), seed: 5, mission: M, plan: planOf(M, {}), crowd: M.crowd }); s.resume(leg); s.scharfschuetze(x, y, z, {}); const e = s.schuetze.e, p = s.player; s.ents = s.ents.filter(q => q.role !== 'civ');
  const g = { pistol: s.gear.findIndex(g => g.k === 'pistol') }; if (g.pistol < 0) { console.log(id, 'keine Pistole'); continue; }
  p.x = x + 24; p.z = z + 10; const A = { x: p.x + .5, y: 1.7, z: p.z + 2.4 }, d = Math.hypot(x - A.x, z - A.z), yaw = yawTo(x - A.x, z - A.z) + (wie === 'daneben' ? .12 : 0); s.fire('pistol', yaw, { ...A, pitch: wie === 'zu tief' ? 0 : Math.atan2(y + .5 - A.y, d) });
  const weg = e.state === 'down' && !s.schuetze, ok = weg === !!soll; if (!ok) bad++; console.log(id, wie, weg ? 'getroffen' : 'verfehlt', ok ? 'gut' : 'FEHLER');
}
process.exitCode = bad ? 1 : 0;
