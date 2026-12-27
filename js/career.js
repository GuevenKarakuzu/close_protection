// Karriereleiter: Stufen, Aufträge, Bewertung, Ruf und Honorar. Reihenfolge wie im Spielplan.
import { MISSIONS } from './missions.js';
export const STAGES = [
  { n: 1, name: 'Aufpasser', rep: 0, who: 'Lokale Kleinprominenz', list: [['1.1', 'Wiegetermin', 'Kevin Brandt, Boxer', 'wiegen'], ['1.2', 'Shoppingtour', 'Lena Vogt, Influencerin', 'shopping'], ['1.3', 'Baustellenbesuch', 'Dieter Hallmann, Bauunternehmer', 'baustelle'], ['1.4', 'Kampfnacht', 'Kevin Brandt, Prüfung', 'kampfnacht']] },
  { n: 2, name: 'Personenschützer', rep: 1000, who: 'Geschäftsleute und Clubszene', list: [['2.1', 'Clubnacht', 'Sami Aydın, Clubbesitzer', 'clubnacht'], ['2.2', 'Zeugin', 'Dr. Claudia Reiter, Pharma-Managerin', 'zeugin'], ['2.3', 'Schuldeneintreiber', 'Marco Bellini, Gastronom', 'bellini'], ['2.4', 'Brandnacht', 'Sami Aydın, Clubbesitzer', 'brandnacht'], ['2.5', 'Aussage', 'Dr. Claudia Reiter, Prüfung', 'aussage']] }, { n: 3, name: 'Problemlöser', rep: 3500, who: 'Unterwelt', list: [['3.1', 'Vorstellungsgespräch', 'Viktor Kral', 'vorstellung'], ['3.2', 'Die Übergabe', 'Viktor Kral', 'uebergabe'], ['3.3', 'Die Hochzeit', 'Katja Kral', 'hochzeit'], ['3.4', 'Der Buchhalter', 'Jonas Feld', 'buchhalter'], ['3.5', 'Blutige Krone', 'Familie Kral, Prüfung', 'krone']] },
  { n: 4, name: 'Teamleiter', rep: 8000, who: 'Politik', list: [['4.1', 'Weg ins Bürgermeisteramt', 'Anja Sommer, Bürgermeisterin', 'sommer', 'Probeeinsatz'], ['4.1', 'Marktplatzrede', 'Anja Sommer, Bürgermeisterin', 'marktrede'], ['4.2', 'Bad in der Menge', 'Tim Ahrens, Kandidat', 'menge'], ['4.3', 'Konvoi', 'Minister Rolf Kessler', 'konvoi'], ['4.4', 'Bürgerdialog', 'Anja Sommer, Bürgermeisterin', 'dialog'], ['4.5', 'Wahlabend', 'Prüfung', 'wahlabend']] },
  { n: 5, name: 'Sicherheitschef', rep: 16000, who: 'Stars und Konzerne' }, { n: 6, name: 'Elite', rep: 30000, who: 'Staatsoberhäupter' },
];
export const RANKS = ['S', 'A', 'B', 'C', 'D'], FACTOR = { S: [2, 1.4], A: [1.25, 1.15], B: [1, 1], C: [.8, .8], D: [.5, .5] };
// Gewichte nach Spielplan, ohne Plan-Treue (Planung gibt es ab Stufe 2)
export function judge(o) {
  const c = v => Math.max(0, Math.min(100, Math.round(v))), hidden = Math.max(0, (o.fights || 0) - (o.ready || 0)), part = { Unversehrtheit: c(o.vip), Diskretion: c(100 - (o.brawls || 0) * 40 - Math.max(0, (o.fights || 0) - (o.ready || 0)) * 20 - (o.self || 0) * 15 - (o.shots || 0) * 25 - (o.drawn || 0) * 10), Professionalität: c(100 - o.bumped * 35 - (o.false || 0) * 12 - (o.missed ? 15 : 0) - (o.late ? 30 : 0) - (o.deal === 'platzt' ? 35 : 0) - Math.max(0, (o.lagen || 0) - (o.solved || 0)) * 6), [o.wit ? 'Nerven' : 'Laune']: c(o.wit ? 40 + o.folk * .9 : o.folk) };
  const score = Math.round(part.Unversehrtheit * .45 + part.Diskretion * .22 + part.Professionalität * .16 + (part.Laune ?? part.Nerven) * .17), rank = !o.win ? null : score >= 88 && !o.brawls && !hidden && o.vip >= 100 ? 'S' : score >= 78 ? 'A' : score >= 64 ? 'B' : score >= 48 ? 'C' : 'D'; const cap = o.resumed || o.false > 2; // Jeden verdächtigt: höchstens B. Rang S verlangt, dass der Angreifer vorher erkannt war
  return cap && (rank === 'S' || rank === 'A') ? { score: Math.min(score, 77), rank: 'B', part } : { score, rank, part };
}
export const fresh = () => ({ done: {} });
export const total = (c, k) => Object.values(c.done).reduce((s, d) => s + (d[k] || 0), 0);
export const stageOf = c => STAGES.filter(s => total(c, 'rep') >= s.rep).at(-1);
// Ein Auftrag zählt mit seinem besten Ergebnis, Wiederholen lohnt sich nur, wenn man besser wird
export function book(c, id, r) {
  if (!r.rank) return null; const m = MISSIONS[id], [p, q] = FACTOR[r.rank], d = { rank: r.rank, score: r.score, pay: Math.round(m.pay * p), rep: Math.round(m.rep * q) }, old = c.done[id]; const better = !old || d.score > old.score && RANKS.indexOf(d.rank) <= RANKS.indexOf(old.rank); if (better) c.done[id] = d; return { ...d, better, first: !old, gain: { pay: d.pay - (old?.pay || 0), rep: d.rep - (old?.rep || 0) } };
}
