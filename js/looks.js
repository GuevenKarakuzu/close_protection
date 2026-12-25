// Zufälliges Aussehen der Statisten und Bewertung der Fahrt.
const SKIN = [0xf0c8a8, 0xe3b594, 0xd2a07c, 0xb07a55, 0x8a5a3c, 0x5f3c28], HAIR = [0x1d1713, 0x3a2718, 0x5b3d24, 0x8a6236, 0xb98f52, 0x8f8f8c, 0x6b2a18];
const TOPS = [0x3f5f7a, 0x9c4a3c, 0x5d6b4a, 0xc9b48c, 0x7b6a8a, 0xb8bdc0, 0x2f3b4c, 0xd08c4a, 0x46707a, 0x8a3b4c, 0xe2dccf, 0x54483f];
const LEGS = [0x2b3444, 0x1e2024, 0x4a4238, 0x59616b, 0x7c6b52, 0x33291f];

export function randomLook(R) {
  const f = R.chance(.5) ? 1 : 0;
  return {
    f, h: R.range(.93, 1.05) * (f ? .95 : 1), b: R.range(.88, 1.12) * (f ? .92 : 1), skin: R.pick(SKIN), hair: R.pick(HAIR),
    hs: f ? R.pick(['long', 'bob', 'bun', 'long', 'cap']) : R.pick(['short', 'short', 'bald', 'cap', 'short']), top: R.pick(f ? ['coat', 'tee', 'jacket', 'suit', 'dress'] : ['tee', 'jacket', 'hoodie', 'suit', 'jacket']),
    tc: R.pick(TOPS), front: R.pick([0xf3efe6, 0xd9dde0, 0x2a2d33, 0xc7b8a0]), legs: R.pick(LEGS), shoes: R.pick([0x1a1a1c, 0x4b3324, 0xe8e6e0]),
    bag: R.chance(f ? .5 : .15) ? R.pick([0x7a4a2c, 0x1f2024, 0x9c2f3c, 0xc8a064]) : 0, glasses: R.chance(.15) ? 1 : 0, beard: !f && R.chance(.35) ? 1 : 0,
  };
}
export function rate(o, M) {
  const s = o.s; let total = Math.round(s.vip * .4 + s.disk * .2 + s.prof * .15 + s.plan * .1 + s.trust * .15); if (o.early) total = Math.min(total, 58); if (o.ghost) total = Math.max(total, 95);
  const rank = !o.win ? '–' : total >= 95 && o.stats.engaged < 2 ? 'S' : total >= 80 ? 'A' : total >= 66 ? 'B' : total >= 50 ? 'C' : 'D', mult = { S: 2, A: 1.4, B: 1.1, C: 1, D: .5 }[rank] || 0;
  return Object.assign(o, { total, rank, money: Math.round((o.win ? M.pay * mult * (o.early ? .4 : 1) : 0) - (o.harmed || 0) * 200), rep: o.win ? Math.round(M.rep * (o.early ? .3 : mult * .75 + .25)) : -Math.round(M.rep * .2) });
}
