// Wer hier arbeitet: Marktstände, Theken, Empfang und Kioske haben immer jemanden dahinter.
// Wird zuletzt in Walk eingemischt, ohne Rendering. Verdeckt keine Wege und zählt nicht als Passant
import { ORTE } from './orte.js'; import { FURN } from './hallmap.js'; import { dist, yawTo } from './world.js';
const P = Math.PI, IDLE = '_idle_neutral_01', SCHAU = 'm_idle_look_around_01', RED = '_gestic_talk_neutral_01';
export const VERKAUF = {
  markt: ['Frische Äpfel, heute ganz süß!', 'Drei Kilo Orangen, fünf Euro!', 'Probieren Sie ruhig, das kostet nichts.', 'Alles aus der Region, alles von heute früh.'],
  bar: ['Was darf es sein?', 'Einen Moment, ich bin gleich bei Ihnen.', 'Für Sie ein Wasser? Sie arbeiten ja.'],
  empfang: ['Guten Tag. Wie kann ich helfen?', 'Einen Augenblick bitte, ich sehe nach.', 'Den Gang entlang und dann links.'],
  kiosk: ['Zeitung, Kaffee, etwas Süßes?', 'Das macht zwei fünfzig.'],
  gericht: ['Ruhe im Saal, bitte.'],
};
const WER = {
  markt: [['Female_Adult_09', 'Male_Adult_16', 'Female_Adult_15', 'Male_Adult_13', 'Male_Adult_04', 'Female_Adult_02'], ['Verkauft Obst und Gemüse', 'Kennt hier jeden', 'Gehört zum Markt']],
  bar: [['Male_Adult_08', 'Female_Adult_07', 'Male_Adult_05', 'Female_Adult_17'], ['Steht hinter der Theke', 'Hat alle Hände voll zu tun', 'Gehört zum Haus']],
  empfang: [['Business_Female_03', 'Business_Male_02', 'Business_Male_04'], ['Steht am Empfang', 'Hat eine Liste vor sich', 'Gehört zum Haus']],
  kiosk: [['Male_Adult_12', 'Female_Adult_11', 'Male_Adult_17'], ['Verkauft Zeitungen und Kaffee', 'Sortiert das Wechselgeld', 'Gehört zum Kiosk']],
  gericht: [['Business_Female_03'], ['Führt den Vorsitz', 'Blättert in den Akten', 'Gehört zum Gericht']],
};
// Am Markt wird nach vorn (+z) verkauft, siehe staende in walk.js
export function posten(sim) {
  if (sim.drin) {
    const O = ORTE[sim.ort], [a, b, c, d] = O.r, mx = (a + c) / 2, mz = (b + d) / 2, L = []; for (const [k, x, z, o = {}] of O.teile) {
      if (k === 'kiosk') L.push({ x, z, yaw: P, art: 'kiosk' }); if (k !== 'tresen') continue; const [x0, z0, x1, z1] = x, l = x1 - x0 > z1 - z0, len = l ? x1 - x0 : z1 - z0, art = sim.ort === 'gericht' ? 'gericht' : (z || {}).bar ? 'bar' : 'empfang', n = art === 'gericht' ? 1 : Math.max(1, Math.round(len / 4)), px = (x0 + x1) / 2, pz = (z0 + z1) / 2, f = l ? (pz < mz ? 1 : -1) : px < mx ? 1 : -1;
      // Gäste stehen zur Raummitte hin, das Personal zur Wand. Dort ist manchmal wenig Platz
      const platz = l ? (f > 0 ? z0 - b : d - z1) : f > 0 ? x0 - a : c - x1, t = (l ? z1 - z0 : x1 - x0) / 2 + Math.max(.3, Math.min(.5, platz / 2)); for (let i = 0; i < n; i++) { const u = (i + .5) / n + (n > 1 ? 0 : .06); L.push(l ? { x: x0 + len * u, z: pz - f * t, yaw: f > 0 ? P : 0, art } : { x: px - f * t, z: z0 + len * u, yaw: f > 0 ? -P / 2 : P / 2, art }); }
    } return L;
  }
  if (sim.inside) return sim.m?.night ? [{ x: FURN[0].x, z: FURN[0].z - 1.02, yaw: P, art: 'bar' }, { x: FURN[1].x, z: FURN[1].z + 1, yaw: 0, art: 'kiosk' }] : [];
  return sim.staende || [];
}
export function personal(Walk) {
  const W = Walk.prototype, { step, rede, clear, massenpanik } = W;
  Object.assign(W, {
    clear() { this.dienst = null; return clear.call(this); },
    // Am Markt nur, wer nah genug ist, um gesehen zu werden
    dienstStep(dt) {
      const k = this.drin ? this.ort : this.inside ? 'innen' + this.inside : 'stadt'; if (this.dienst?.k !== k) { for (const q of this.dienst?.L || []) if (q.e) q.e.gone = 1; this.dienst = { k, L: posten(this).map(q => ({ ...q })), ruhe: 4 }; }
      const D = this.dienst, p = this.player, v = this.vip, fern = !this.drin && !this.inside; D.ruhe -= dt; D.L.forEach((q, i) => {
        const w = Math.min(dist(q, p), dist(q, v)); if (q.e?.gone) { q.e = null; q.weg = 1; } if (q.weg) return; if (!q.e) { if (fern && w > 50) return; if (this.ents.some(o => o !== p && o !== v && dist(o, q) < .8)) return void (q.weg = 1); const [M, cue] = WER[q.art]; q.e = this.ent('civ', q.x, q.z, { yaw: q.yaw, dy: q.yaw, fixed: 1, staff: 1, pers: q.art, state: 'walk', akt: this.drin ? 1 : 0, model: M[(i + this.nfoe) % M.length], cue, gest: IDLE }); }
        const e = q.e; if (fern && w > 64) { e.gone = 1; q.e = null; return; } if (e.panik > 0) return; if (e.tor) return void this.heraus(e, dt); const nah = [p, v].filter(o => dist(o, e) < 5).sort((a, b) => dist(a, e) - dist(b, e))[0], angst = this.alarm && w < 15;
        e.crouch = angst ? 1 : 0; e.look = nah || null; const t = (this.t + e.id * 3.7) % 14; e.gest = angst ? null : e.redet > 0 ? RED : t < 8 ? IDLE : SCHAU; e.redet = Math.max(0, (e.redet || 0) - dt);
        let y = nah ? yawTo(nah.x - e.x, nah.z - e.z) - q.yaw : 0; y = Math.atan2(Math.sin(y), Math.cos(y)); this.turn(e, q.yaw + Math.max(-.7, Math.min(.7, y)), 3, dt);
        if (nah && !e.rief && D.ruhe < 0 && !this.scene && !this.alarm && !this.wort && q.art !== 'gericht') { e.rief = 1; D.ruhe = 16; this.anbieten(e); }
      });
    },
    anbieten(e) { const L = VERKAUF[e.pers], t = L[(e.id + (e.satz = (e.satz ?? -1) + 1)) % L.length]; e.redet = 1 + t.length * .06; this.ev('haendler', { e, t, art: e.pers }); },
    step(dt, i) { if (!this.over) this.dienstStep(dt); return step.call(this, dt, i); },
    rede(e) { if (e?.pers && !this.wort && !this.alarm && dist(e, this.player) < 5) { e.obs = 9; this.anbieten(e); return true; } return rede.call(this, e); },
    // Bei Feuer läuft auch das Personal: erst hinter der Theke hervor, dann mit den anderen hinaus
    heraus(e, dt) { const t = e.tor, d = dist(e, t), s = Math.min(d, 2.6 * dt); if (d > .05) { e.x += (t.x - e.x) / d * s; e.z += (t.z - e.z) / d * s; e.spd = 2.6; this.turn(e, yawTo(t.x - e.x, t.z - e.z), 9, dt); return; } e.tor = null; e.fixed = 0; this.hinaus(e); Object.assign(e, { panik: 30, raus: 1, lauf: 3.2, akt: 1 }); },
    massenpanik(raus = 1, wer = 1) { massenpanik.call(this, raus, wer); if (raus && this.drin) for (const e of this.ents) if (e.pers && !e.tor && e.fixed) { e.crouch = 0; e.gest = e.look = null; for (let s = 0; s < 9 && !e.tor; s += .2) for (const m of [1, -1]) for (const q of [0, .3, .6]) { const l = Math.abs(Math.cos(e.dy)) > .7, x = e.x + (l ? m * s : -Math.sin(e.dy) * q), z = e.z + (l ? -Math.cos(e.dy) * q : m * s); if (!e.tor && this.nav.free(x, z) && ORTE[this.ort].raus.some(o => this.nav.path(x, z, o.x, o.z))) e.tor = { x, z }; } } },
  });
}
