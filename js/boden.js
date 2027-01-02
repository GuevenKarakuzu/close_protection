// Worauf man gerade läuft. Der Schrittklang richtet sich nach dem Boden, den man sieht. Reine Daten, läuft auch ohne Grafik.
import { ORTE } from './orte.js'; import { SITE, under } from './site.js'; import { LOT } from './hallmap.js';
// Klang je Boden: Gehen, Laufen, wie viel Höhen die eigenen Schritte behalten, Lautstärke
export const KLANG = {
  pflaster: ['schritt2', 'lauf', 1500, 1], asphalt: ['b_asphalt', 'b_asphalt_lauf', 2200, .9], hart: ['innenschritt', 'b_hart_lauf', 1500, 1], holz: ['b_holz', 'b_holz_lauf', 1900, 1],
  teppich: ['b_teppich', 'b_teppich', 2200, .9], matsch: ['b_matsch', 'b_matsch_lauf', 5200, .85], sand: ['b_sand', 'b_sand', 4800, .8], nass: ['b_nass', 'b_nass_lauf', 4200, .75],
};
const STOFF = [[/mud/, 'matsch'], [/planks/, 'holz'], [/asphalt/, 'asphalt'], [/concrete/, 'asphalt'], [/cobble/, 'pflaster'], [/./, 'pflaster']], drin = (r, x, z, m = 0) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m;
const CLUB = { 1: 'hart', 2: 'holz', 3: 'hart' };
export function untergrund(sim, e, regen) {
  const { x, z } = e, m = sim.m; if (e.y > .1) return 'holz';
  if (sim.drin) {
    const O = ORTE[sim.ort]; for (const [k, r, o] of O.teile) if (k === 'teppich' && drin(r, x, z)) return 'teppich'; else if (k === 'boden' && drin(r, x, z, o.t === 'sand' ? 60 * (z > r[1]) : 0)) return o.t === 'steg' ? 'holz' : 'sand';
    const b = STOFF.find(q => q[0].test(O.boden.t))[1]; if (O.innen) return b === 'holz' ? b : 'hart'; return regen && b !== 'matsch' && b !== 'holz' ? 'nass' : b;
  }
  if (sim.inside) return m?.gastro ? 'holz' : m?.club ? CLUB[sim.inside] || 'hart' : 'hart';
  if (m?.props?.includes('site') && drin(SITE.r, x, z)) return under(x, z) ? 'asphalt' : 'matsch';
  return regen ? 'nass' : m?.props?.includes('lot') && drin(LOT.r, x, z) ? 'asphalt' : 'pflaster';
}
