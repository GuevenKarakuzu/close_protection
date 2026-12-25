// Misst die Lautstärke einzelner Klänge ohne Rendering: node test/audio.cjs
const { chromium } = require('playwright'); (async () => { const s = await require('./serve.cjs')(8199), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.stack)); await p.goto('http://localhost:8199/blank');
  console.log(await p.evaluate(async () => {
    const { Sound } = await import('./js/audio.js'), S = new Sound(); S.start(); const a = S.c.createAnalyser(); a.fftSize = 32768; S.g.connect(a); const d = new Float32Array(32768), wait = t => new Promise(r => setTimeout(r, t)), L = [];
    const run = async (n, f) => { await wait(900); f(); await wait(500); a.getFloatTimeDomainData(d); let k = 0; for (const v of d) k = Math.max(k, Math.abs(v)); L.push(`${n}: ${(20 * Math.log10(k + 1e-6)).toFixed(0)} dB`); };
    await run('Schritt', () => { S.noise(340, .9, 'lowpass', .42 * .82, .08); S.noise(2100, 1.1, 'bandpass', .16 * .82, .04); });
    await run('Stoß', () => { S.noise(340, .8, 'lowpass', .6, .14, { to: 80 }); S.tone(110, 'sine', .4, .14, { to: 44 }); }); await run('Alarm', () => { S.tone(196, 'sawtooth', .13, .8, { to: 185 }); S.tone(277, 'sawtooth', .1, .8, { to: 262 }); });
    await run('Unfall im Wagen', () => S.event({ k: 'crash', v: 14, x: 0, z: 0, me: 1 }, { player: { x: 0, z: 0, yaw: 0 } })); await run('Stadt', () => S.ambience('golden')); return L.join('\n');
  })); await b.close(); s.close(); })();
