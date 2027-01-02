// Zwischensequenzen. Reine Daten in FILME, dazu der Abspieler.
// live: die Simulation läuft weiter, die Figuren gehorchen ihr. Sonst stellt die Sequenz die Figuren selbst auf und stellt sie danach zurück.
// wer: vip, ich, team0, team1. Gegner sind nie zu sehen, damit niemand verraten wird. spur: [[Zeit, x, z, y?]], pose: [[Zeit, Clip]], blick: [[Zeit, Figur | [x, y, z] | null]], dreh: feste Blickrichtung [[Zeit, yaw]]
// bild: { t, k, k2, z, z2, f, f2 } Kamera von k nach k2, Ziel von z nach z2, Brennwinkel. Ziel oder Ort als [Figur, seitlich, Höhe, davor] hängt an der Figur
// wort: [Zeit, Sprecher, Text], titel: [von, bis, Text]
import { clamp, yawTo } from './world.js'; import { szene, hatSzene } from './regie.js';
const P = Math.PI, RED = '_gestic_talk_neutral_01', IDLE = '_idle_neutral_01', SITZ = '_sit_chair_idle_neutral_01';
export const FILME = {
  // Vor dem Konzert: Halle, Gang, Sofa
  tournee: {
    dur: 27, frei: [[-21, -16, 4.2], [-23.6, -12.6, 2.4], [-8.4, -13.2, 1.8]], titel: [[.8, 4.6, 'Altenburg, letzte Nacht der Tournee']],
    spur: { vip: [[0, -21, -17.32], [21.2, -21, -17.32], [21.7, -21, -16.7], [22.9, -22.3, -16.62], [25.4, -23.4, -13.9], [27, -24, -13.2]], ich: [[0, -19.35, -15.9], [21.6, -19.35, -15.9], [27, -21.6, -13]], team0: [[0, -23.6, -12.6]], team1: [[0, -17.2, -13]] },
    dreh: { vip: [[0, P], [21.2, P]], ich: [[0, 1], [15, .85]], team0: [[0, -P / 2]], team1: [[0, -1.2]] },
    pose: { vip: [[0, SITZ], [21, null]], ich: [[0, IDLE], [21.6, null]], team0: [[0, IDLE]], team1: [[0, 'm_idle_look_around_01']] },
    blick: { vip: [[0, [-21, .9, -14]], [12.6, 'ich'], [17.4, [-21, 1.2, -14]], [19, 'ich']], ich: [[0, 'vip']] },
    mimik: { vip: [[0, { zu: 1 }], [11, { zu: 0, angst: .7 }], [18.6, { froh: .9 }]], ich: [[0, {}], [16, { froh: .5 }]] },
    bild: [
      { t: 0, k: [-7.5, 1.9, -1.6], k2: [-3.4, 2.5, -1.2], z: [2, 2.2, 14], z2: [1, 2.3, 14], f: 52 },
      { t: 5, k: ['team1', .75, 1.42, 1.5], k2: ['team1', .55, 1.46, 1.25], z: ['team1', 0, 1.5, 0], f: 38, f2: 32, l: [-18.6, 2.4, -14.4, 13] },
      { t: 8.6, k: [-21.75, 1.05, -14.6], k2: [-21.5, 1.12, -15.3], z: ['vip', 0, 1.14, 0], f: 34, f2: 27, l: [-19.9, 2.3, -14.9, 27] },
      { t: 15.2, k: [-21.5, 1.35, -16.9], k2: [-21.35, 1.38, -16.9], z: ['ich', 0, 1.6, 0], f: 34, f2: 31, l: [-20.6, 2.4, -17, 24] },
      { t: 18.2, k: [-21.5, 1.1, -15.7], k2: [-21.45, 1.12, -15.8], z: ['vip', 0, 1.16, 0], f: 30, l: [-19.9, 2.3, -14.9, 27] },
      { t: 21, k: [-25.4, 1.25, -11.4], k2: [-25.9, 1.4, -11], z: [-21.4, 1.2, -16.4], z2: [-22.4, 1.25, -14], f: 46, l: [-19, 3.2, -11.5, 42] },
    ],
    wort: [[9.4, 'NOVA', 'Hörst du das? Achtzigtausend. Und keiner davon weiß, dass mir schlecht ist.'], [15.6, 'Du', 'Mir ist auch schlecht. Das hält wach.'], [18.7, 'NOVA', 'Gut. Dann sind wir wenigstens zu zweit.'], [21.8, 'NOVA', 'Los. Bevor ich es mir anders überlege.']],
  },
  // Der Gang ins Licht, die Simulation führt NOVA die Treppe hinauf
  auftritt: { live: 1, dur: 5.4, bild: [{ t: 0, k: ['vip', .5, 1.75, -2.1], k2: ['vip', .25, 1.6, -1.7], z: ['vip', 0, 1.5, 6], f: 50, f2: 44 }, { t: 2.9, k: [4.6, 1.5, 5.6], k2: [2.6, 2.1, 6.2], z: ['vip', 0, 1.35, 0], f: 40, f2: 33 }] },
  // Fünf Uhr früh, Pommes am Kanal, NOVA noch im Bühnenkostüm
  imbiss: {
    live: 1, dur: 27.2, lied: 1, titel: [[22.6, 26.6, 'Close Protection']],
    spur: { vip: [[0, -.78, .05]], ich: [[0, .78, .1]], team0: [[0, -3.4, -.35]], team1: [[0, 5, 2.4]] }, dreh: { vip: [[0, -P / 2]], ich: [[0, P / 2]], team0: [[0, 0]], team1: [[0, 1]] },
    pose: { vip: [[0, IDLE], [5, RED], [11.2, IDLE], [17.8, 'm_gestic_laugh_loud'], [21.2, IDLE]], ich: [[0, IDLE], [11.6, RED], [14.8, IDLE]], team0: [[0, IDLE]], team1: [[0, 'm_idle_look_around_01']] },
    blick: { vip: [[0, [-2, 1.2, -9]], [4.6, 'ich'], [21.6, [-1, 1.4, -12]]], ich: [[0, 'vip'], [22, [1, 1.4, -12]]], team0: [[0, [-3.4, 1.1, -2]]], team1: [[0, null]] }, mimik: { vip: [[0, { angst: .2 }], [5, { froh: .5 }], [14.8, { froh: 1 }]], ich: [[0, {}], [11.6, { froh: .4 }], [16.7, { froh: .9 }]] },
    bild: [
      { t: 0, k: [-6.2, .9, 6.4], k2: [-4.6, 1.25, 5.4], z: [.2, 1.5, -2], f: 46, f2: 42 },
      { t: 4.8, k: [1.15, 1.6, .95], k2: [1.05, 1.58, .85], z: ['vip', 0, 1.5, 0], f: 34, f2: 29 },
      { t: 11.4, k: [-1.15, 1.6, 1], k2: [-1.05, 1.58, .92], z: ['ich', 0, 1.6, 0], f: 34, f2: 31 },
      { t: 15, k: [1, 1.6, .8], k2: [.95, 1.6, .75], z: ['vip', 0, 1.51, 0], f: 28 },
      { t: 19.6, k: [0, 1.7, 5.2], k2: [0, 3.4, 9.5], z: [0, 1.45, 0], z2: [0, 1.9, -6], f: 40, f2: 46 },
    ],
    wort: [[1.4, 'NOVA', 'Es wird hell. Ich war noch nie so müde und so wach.'], [5.2, 'NOVA', 'Weißt du, was ich da oben gedacht habe? Dass ich dich nicht sehe. Und dass das gut ist.'], [11.8, 'Du', 'Wenn du mich siehst, habe ich etwas falsch gemacht.'], [15.3, 'NOVA', 'Dann machst du jetzt eine Ausnahme. Iss. Das ist eine Dienstanweisung.']],
  },
};
const WER = { vip: s => s.vip, ich: s => s.player, team0: s => s.team?.[0], team1: s => s.team?.[1] };
const weich = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, stand = (L, t) => L?.findLast(q => t >= q[0]);
export const gibt = k => !!FILME[k] || hatSzene(k);
export class Film {
  constructor(k, sim, mehr) {
    this.k = k; this.F = FILME[k] || szene(k, sim, mehr); this.sim = sim; this.t = 0; this.n = 0; this.danach = []; this.fertig = false; this.fig = {}; for (const w of new Set(['vip', 'ich', ...Object.keys(this.F.spur || {})])) { const e = WER[w](sim); if (e) this.fig[w] = e; }
    // Wer im Bild stören würde, bleibt so lange weg
    if (this.F.frei) for (const e of sim.ents) if (e.role === 'civ' && this.F.frei.some(([x, z, r]) => Math.hypot(e.x - x, e.z - z) < r)) this.fig['weg' + e.id] = e;
    // Gegner bleiben im Film unsichtbar, ebenso Leute, die vor der Kamera stehen würden
    if (!this.live) { const vor = (e, a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = x * x + z * z || 1, u = clamp(((e.x - a[0]) * x + (e.z - a[2]) * z) / l, 0, 1); return Math.hypot(e.x - a[0] - x * u, e.z - a[2] - z * u) < .75; }; for (const e of sim.ents) if (!Object.values(this.fig).includes(e) && (e.role === 'foe' || this.F.fern && (e.role === 'ally' || (['vip', 'ich'].some(w => Math.hypot(e.x - this.F.spur[w][0][1], e.z - this.F.spur[w][0][2]) < (k.endsWith('_ende') ? 6 : 2)) || this.F.bild.some(b => b.k.every(Number.isFinite) && (vor(e, b.k, b.z) || b.k2 && vor(e, b.k2, b.z2 || b.z))))))) this.fig['weg' + e.id] = e; }
    this.war = Object.values(this.fig).map(e => [e, { x: e.x, z: e.z, y: e.y || 0, yaw: e.yaw, gest: e.gest, look: e.look, spd: e.spd, prop: e.prop, crouch: e.crouch, inside: e.inside, bags: e.bags, mv: e.mv, jolt: 0, stag: 0, kx: 0, kz: 0, box: e.box }]); if (!this.live) this.stell(0);
  }
  get live() { return !!this.F.live; }
  get bild() { let i = 0; const B = this.F.bild; while (B[i + 1] && this.t >= B[i + 1].t) i++; return i; }
  // Liefert neue Worte. Spricht noch jemand, wartet der Schnitt
  step(dt, spricht) { const F = this.F, B = F.bild, n = B[this.bild + 1]?.t ?? F.dur - .2; if (F.fern && spricht && this.t + dt >= n && (this.halt = (this.halt || 0) + dt) < 7) dt = 0; else { if (this.t + dt >= n) this.halt = 0; this.t += dt; } const W = this.F.wort || [], neu = []; while (W[this.n] && this.t >= W[this.n][0]) neu.push(W[this.n++]); if (this.t >= this.F.dur) this.fertig = true; this.stell(dt); return neu; }
  licht() { const b = this.F.bild[this.bild]; return b.l ? { p: b.l, z: this.punkt(b.z) } : null; }
  titel() { const q = this.F.titel?.find(q => this.t >= q[0] && this.t < q[1]); return q ? q[2] : ''; }
  stell(dt) {
    const F = this.F, t = this.t; if (!F.spur) return; for (const w in this.fig) if (w.startsWith('weg')) this.fig[w].y = -30; for (const w in F.spur) {
      const e = this.fig[w], S = F.spur[w]; if (!e) continue; let i = 0; while (S[i + 1] && t >= S[i + 1][0]) i++; const a = S[i], b = S[i + 1] || a, u = b === a ? 0 : (t - a[0]) / (b[0] - a[0]), dx = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dz); e.x = a[1] + dx * u; e.z = a[2] + dz * u; e.y = (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * u; e.vx = e.vz = 0; e.spd = b === a || l < .05 ? 0 : l / (b[0] - a[0]);
      const d = stand(F.dreh?.[w], t), y = e.spd ? yawTo(dx, dz) : d ? d[1] : e.yaw, r = Math.atan2(Math.sin(y - e.yaw), Math.cos(y - e.yaw)); e.yaw += this.los && !(this.F.schnitt && Math.abs(t - this.F.schnitt) < .06) ? r * (1 - Math.exp(-6 * dt)) : r; const p = stand(F.pose?.[w], t); if (p) e.gest = p[1]; const q = stand(F.blick?.[w], t)?.[1]; e.look = !q ? null : typeof q === 'string' ? this.fig[q] || null : { x: q[0], y: q[1] - 1.55, z: q[2] }; e.crouch = 0; e.prop = null; e.inside = 0; e.mv = null; e.stag = e.kx = e.kz = 0; e.box = 0;
    } this.los = 1;
  }
  mimik(e) { for (const w in this.F.mimik || {}) if (this.fig[w] === e) return stand(this.F.mimik[w], this.t)?.[1]; return null; }
  punkt(q) { if (typeof q[0] !== 'string') return q; const e = this.fig[q[0]] || this.sim.vip, fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw); return [e.x + fx * q[3] - fz * q[1], (e.y || 0) + q[2], e.z + fz * q[3] + fx * q[1]]; }
  kamera(cam, zeit) {
    const B = this.F.bild, i = this.bild, b = B[i], end = B[i + 1]?.t ?? this.F.dur, u = weich((this.t - b.t) / (end - b.t)), m = (a, c) => { const p = this.punkt(a), q = c ? this.punkt(c) : p; return p.map((v, j) => v + (q[j] - v) * u); }, k = m(b.k, b.k2), z = m(b.z, b.z2); cam.position.set(k[0] + Math.sin(zeit * .9) * .008, k[1] + Math.sin(zeit * 1.3) * .007, k[2]); cam.up.set(0, 1, 0); cam.lookAt(...z); const f = b.f + ((b.f2 ?? b.f) - b.f) * u; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  ende() { this.fertig = true; if (!this.F.spur) return; for (const [e, o] of this.war) Object.assign(e, o, this.live ? {} : { spd: 0 }); }
}
