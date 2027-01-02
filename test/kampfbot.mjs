// Gemeinsamer Kampf der Testläufer. klug antwortet auf die Art des Angreifers, grob schlägt nur zu
import { dist } from '../js/world.js';
// Wer zuerst? Wer festhält, dann der Nächste. Wer nur lockt, zuletzt
export const ziel = s => { const p = s.player, w = f => (f.klam || f.hold ? -9 : 0) + (f.art === 'lockt' ? 40 : 0) + dist(f, p), L = s.foes().filter(f => f.state === 'rush').sort((a, b) => w(a) - w(b)), f = L[0]; return f?.art === 'lockt' ? null : f; };
export function schlag(s, i, f, n, klug = true) {
  i.shove = false; i.strike = false; const d = dist(f, s.player); if (d > 2.4 || n % 12) return; if (klug && (f.klam || f.prop === 'messer' || f.art === 'profi' && !(f.offen > 0))) { i.shove = d < 2; return; } i.strike = true;
}
