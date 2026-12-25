// Prozedurale Texturen: alles wird beim Start gezeichnet, keine externen Bilddateien.
import * as THREE from 'three';
import { rng } from './world.js';
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const noise = (g, w, h, n, R, a, lo = 0, hi = 255) => { for (let i = 0; i < n; i++) { const v = R.range(lo, hi) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const s = R.range(1, w / 14); g.beginPath(); g.ellipse(R() * w, R() * h, s, s * R.range(.4, 1), R() * 3, 0, 7); g.fill(); } };
function grain(g, w, h, amt, R) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
export function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function normalFrom(hc, k = 2) {
  const w = hc.width, h = hc.height, s = hc.getContext('2d').getImageData(0, 0, w, h).data, [c, g] = cv(w, h), o = g.createImageData(w, h), H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o.data[i] = (dx * l * .5 + .5) * 255; o.data[i + 1] = (-dy * l * .5 + .5) * 255; o.data[i + 2] = (l * .5 + .5) * 255; o.data[i + 3] = 255; }
  g.putImageData(o, 0, 0); return c;
}
export function makeTextures() {
  const R = rng(9), T = {}, S = 512;
  { // Kopfsteinpflaster
    const [c, g] = cv(S), [h, q] = cv(S), [r, k] = cv(S); g.fillStyle = '#5d574e'; g.fillRect(0, 0, S, S); q.fillStyle = '#000'; q.fillRect(0, 0, S, S); k.fillStyle = '#eee'; k.fillRect(0, 0, S, S);
    const n = 12, u = S / n; for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) * .5) * u + 2 + R.range(-1.5, 1.5), y = j * u + 2.5, w = u - 4.5, hh = u - 5, v = 128 + R.range(-20, 20), t = R.range(-7, 9); const box = (G, f) => { G.fillStyle = f; G.beginPath(); G.roundRect(x, y, w, hh, 9); G.fill(); }; box(g, `rgb(${v + 14 + t},${v + 6},${v - 5 - t})`); const gr = q.createRadialGradient(x + w / 2, y + hh / 2, 2, x + w / 2, y + hh / 2, u * .68); gr.addColorStop(0, '#fff'); gr.addColorStop(.6, '#c8c8c8'); gr.addColorStop(1, '#333'); box(q, gr); const p = 165 + R.range(-30, 30) | 0; box(k, `rgb(${p},${p},${p})`); }
    noise(g, S, S, 90, R, .05); grain(g, S, S, 22, R); noise(k, S, S, 30, R, .18, 30, 150); T.cobble = c; T.cobbleN = normalFrom(h, 2.6); T.cobbleR = r;
  }
  { // Asphalt
    const [c, g] = cv(S), [r, k] = cv(S); g.fillStyle = '#4b4c4e'; g.fillRect(0, 0, S, S); noise(g, S, S, 120, R, .05); grain(g, S, S, 46, R); g.strokeStyle = 'rgba(20,20,22,.5)'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); let x = R() * S, y = R() * S; g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo(x += R.range(-34, 34), y += R.range(-34, 34)); g.stroke(); } k.fillStyle = '#c4c4c4'; k.fillRect(0, 0, S, S); noise(k, S, S, 30, R, .25, 20, 160); T.asphalt = c; T.asphaltN = normalFrom(c, .8); T.asphaltR = r;
  }
  { // Gehwegplatten
    const [c, g] = cv(S), [h, q] = cv(S); g.fillStyle = '#8a857b'; g.fillRect(0, 0, S, S); q.fillStyle = '#fff'; q.fillRect(0, 0, S, S); const n = 4, u = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 158 + R.range(-13, 13); g.fillStyle = `rgb(${v + 5},${v},${v - 9})`; g.fillRect(i * u + 2, j * u + 2, u - 4, u - 4); } q.strokeStyle = '#222'; q.lineWidth = 5; for (let i = 0; i <= n; i++) { q.strokeRect(i * u, -9, 0, S + 18); q.strokeRect(-9, i * u, S + 18, 0); } noise(g, S, S, 70, R, .05); grain(g, S, S, 20, R); T.slab = c; T.slabN = normalFrom(h, 1.2);
  }
  { // Putz (neutral, wird pro Haus eingefärbt)
    const [c, g] = cv(S); g.fillStyle = '#eeeeee'; g.fillRect(0, 0, S, S); noise(g, S, S, 160, R, .025, 60, 255); for (let i = 0; i < 40; i++) { const x = R() * S, l = R.range(40, 200), y = R() * S, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(80,70,60,.09)'); q.addColorStop(1, 'rgba(80,70,60,0)'); g.fillStyle = q; g.fillRect(x, y, R.range(2, 12), l); } grain(g, S, S, 16, R); T.plaster = c; T.plasterN = normalFrom(c, .9);
  }
  { // Biberschwanz-Ziegel
    const [c, g] = cv(S), [h, q] = cv(S); g.fillStyle = '#6b3022'; g.fillRect(0, 0, S, S); q.fillStyle = '#000'; q.fillRect(0, 0, S, S); const n = 14, u = S / n; for (let j = 0; j <= n; j++) for (let i = -1; i <= n; i++) { const x = (i + (j % 2) * .5) * u, y = j * u, v = R.range(-24, 24); g.fillStyle = `rgb(${158 + v},${84 + v * .7},${60 + v * .5})`; g.beginPath(); g.roundRect(x + 1, y - 6, u - 2, u + 3, [0, 0, 14, 14]); g.fill(); const gr = q.createLinearGradient(0, y - 6, 0, y + u); gr.addColorStop(0, '#444'); gr.addColorStop(1, '#fff'); q.fillStyle = gr; q.beginPath(); q.roundRect(x + 1, y - 6, u - 2, u + 3, [0, 0, 14, 14]); q.fill(); } noise(g, S, S, 60, R, .06, 0, 120); grain(g, S, S, 18, R); T.roof = c; T.roofN = normalFrom(h, 2);
  }
  { // Quadersockel
    const [c, g] = cv(256), [h, q] = cv(256); g.fillStyle = '#8b857a'; g.fillRect(0, 0, 256, 256); q.fillStyle = '#111'; q.fillRect(0, 0, 256, 256); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const v = 176 + R.range(-12, 12); g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; const x = (i + (j % 2) * .5) * 128 + 2, y = j * 64 + 2; g.fillRect(x, y, 124, 60); q.fillStyle = '#fff'; q.fillRect(x + 2, y + 2, 120, 56); } grain(g, 256, 256, 22, R); T.stone = c; T.stoneN = normalFrom(h, 1.3);
  }
  { // Laub
    const [c, g] = cv(256); for (let i = 0; i < 95; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = R.range(.72, 1.18); g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.fillStyle = `rgb(${150 * v | 0},${170 * v | 0},${105 * v | 0})`; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -11, 15, 0); g.quadraticCurveTo(0, 11, -15, 0); g.fill(); g.strokeStyle = 'rgba(60,70,30,.35)'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); g.restore(); } T.leaf = c;
  }
  { const [c, g] = cv(128); const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); T.glow = c; }
  return T;
}
export const SHOPS = [['Modehaus Vogtland', '#7a2233', '#f6eee2'], ['Juwelier Arndt', '#16302e', '#e9d9ae'], ['Bäckerei Hollmann', '#a8642a', '#fff4df'], ['Café Kranich', '#24343f', '#f4e9d6'], ['Buchhandlung Lindner', '#274a3a', '#f3ecda'], ['Apotheke Löwen', '#f5f2ea', '#b3202c'], ['Blumen Rosalie', '#b24a66', '#fff3f0'], ['Schuhhaus Petri', '#3a2a22', '#f0dfc4'], ['Weinkontor', '#4c1830', '#ecd9c0'], ['Optik Brandl', '#1e4668', '#f4f6f6'], ['Feinkost Aydın', '#c0892c', '#2a1a0c'], ['Uhren Seidel', '#e9e3d4', '#25211b'], ['Papier & Feder', '#6b7a5a', '#fbf7ea'], ['Eiscafé Venezia', '#d9e6e2', '#a5303f'], ['Altenburger Hof', '#26241f', '#e4cf9e'], ['Polizei', '#1d4f8f', '#ffffff']];
export function signAtlas() { // 2 Spalten × 8 Zeilen
  const [c, g] = cv(1024, 1024); SHOPS.forEach(([t, bg, fg], i) => { const x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, 494, 110); g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 64; do g.font = `${i % 3 === 1 ? 'italic ' : ''}700 ${s--}px ${i % 3 ? 'Georgia, serif' : 'Archivo, Arial, sans-serif'}`; while (g.measureText(t).width > 450); g.fillText(t, x + 256, y + 68); }); return c;
}
export function interiorAtlas() { // 5 Schaufenster nebeneinander
  const [c, g] = cv(2560, 512), R = rng(31); for (let k = 0; k < 5; k++) {
    const x = k * 512, q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#f3d9a8'); q.addColorStop(.55, '#a87a4c'); q.addColorStop(1, '#4b3222'); g.fillStyle = q; g.fillRect(x, 0, 512, 512); g.save(); g.beginPath(); g.rect(x, 0, 512, 512); g.clip();
    for (let i = 0; i < 4; i++) { const lx = x + 70 + i * 125, l = g.createRadialGradient(lx, 40, 4, lx, 40, 130); l.addColorStop(0, 'rgba(255,248,220,1)'); l.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = l; g.fillRect(lx - 130, 0, 260, 190); }
    if (k === 0) for (let i = 0; i < 4; i++) { const m = x + 75 + i * 120; g.fillStyle = ['#8e1f2f', '#e9e2d2', '#2c4a63', '#c69a4e'][i]; g.beginPath(); g.moveTo(m - 30, 170); g.lineTo(m + 30, 170); g.lineTo(m + 22, 270); g.lineTo(m + 52, 440); g.lineTo(m - 52, 440); g.lineTo(m - 22, 270); g.fill(); g.fillStyle = '#d8b799'; g.beginPath(); g.ellipse(m, 135, 15, 21, 0, 0, 7); g.fill(); g.fillStyle = '#30241c'; g.fillRect(m - 3, 440, 6, 60); }
    if (k === 1) for (let j = 0; j < 4; j++) { g.fillStyle = '#5a3a24'; g.fillRect(x, 150 + j * 88, 512, 10); for (let i = 0; i < 26; i++) { g.fillStyle = `hsl(${R() * 360},38%,${R.range(28, 62)}%)`; const h = R.range(38, 68); g.fillRect(x + i * 20 + 2, 150 + j * 88 - h, 16, h); } }
    if (k === 2) { g.fillStyle = '#e8dfcd'; g.fillRect(x, 330, 512, 182); for (let i = 0; i < 26; i++) { g.fillStyle = `hsl(${R.range(22, 40)},${R.range(45, 70)}%,${R.range(38, 66)}%)`; g.beginPath(); g.ellipse(x + 26 + (i % 9) * 56, 318 - ((i / 9) | 0) * 62, 25, 15, 0, 0, 7); g.fill(); } }
    if (k === 3) for (let i = 0; i < 30; i++) { const m = x + R() * 512, y = R.range(210, 440); g.strokeStyle = '#4d6b3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(m, 512); g.lineTo(m, y); g.stroke(); g.fillStyle = `hsl(${R.pick([350, 20, 45, 300, 0])},70%,${R.range(55, 80)}%)`; for (let p = 0; p < 6; p++) { g.beginPath(); g.arc(m + Math.cos(p) * 11, y + Math.sin(p) * 11, 10, 0, 7); g.fill(); } }
    if (k === 4) { g.fillStyle = '#23303a'; g.fillRect(x, 0, 512, 512); for (let i = 0; i < 4; i++) { const m = x + 68 + i * 125, l = g.createRadialGradient(m, 260, 6, m, 300, 150); l.addColorStop(0, 'rgba(255,244,214,.75)'); l.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = l; g.fillRect(m - 62, 80, 124, 400); g.fillStyle = '#5b1c2b'; g.fillRect(m - 50, 400, 100, 112); g.fillStyle = '#efe6d6'; g.beginPath(); g.moveTo(m - 12, 220); g.lineTo(m + 12, 220); g.quadraticCurveTo(m + 14, 270, m + 44, 300); g.lineTo(m + 32, 400); g.lineTo(m - 32, 400); g.lineTo(m - 44, 300); g.quadraticCurveTo(m - 14, 270, m - 12, 220); g.fill(); for (let q = 0; q < 13; q++) { const a = Math.PI * q / 12; g.fillStyle = i % 2 ? '#d8a93c' : '#bfe0ee'; g.beginPath(); g.arc(m + Math.cos(a) * 27, 290 + Math.sin(a) * 46, 4.4, 0, 7); g.fill(); } } }
    const v = g.createLinearGradient(0, 300, 0, 512); v.addColorStop(0, 'rgba(20,12,8,0)'); v.addColorStop(1, 'rgba(20,12,8,.55)'); g.fillStyle = v; g.fillRect(x, 300, 512, 212); g.restore();
  } return c;
}
export { cv, normalFrom };
