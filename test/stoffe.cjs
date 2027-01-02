// Lassen sich alle Kleider- und Haarfarben zeichnen? Jeder Kopf auf jedem erlaubten Körper, mit und ohne Farbe. Ein Fehler im Shader macht Köpfe unsichtbar.
// node test/stoffe.cjs [Adresse]   (Server im Projektordner muss laufen)
const { chromium } = require('playwright'); (async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 64, height: 64 } }); let bad = 0; p.on('pageerror', e => { bad++; console.log('FEHLER', e.message); });
  await p.goto(process.argv[2] || 'http://127.0.0.1:8123/'); await p.waitForFunction(() => window.__cp?.mode === 'title', null, { timeout: 90000 });
  const r = await p.evaluate(async () => {
    let O = __cp.view.stage; while (!Object.hasOwn(O, 'render')) O = Object.getPrototypeOf(O); O.render = () => { }; const A = await import('/js/actors.js'), { stil } = await import('/js/kleider.js'), { LEUTE } = await import('/js/leute.js'), V = __cp.view, R = V.stage.r, out = { n: 0, L: [] }; let id = '';
    R.debug.checkShaderErrors = true; R.debug.onShaderError = (gl, pr, vs, fs) => out.L.push(id + ': ' + (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(pr)).trim().split('\n')[0]); const C = A.MODELS.crowd, einzeln = [...new Set([...C, ...Object.values(LEUTE).map(l => l.model).filter(m => /_/.test(m)), ...A.MODELS.foes, A.MODELS.ally, 'Business_Female_01', 'Business_Male_02'])]; await A.loadSet(einzeln);
    const S = V.scene.clone(false); S.add(V.stage.sun?.clone() || V.scene.children.find(o => o.isLight).clone()); const zeig = async (q, v) => { id = q; out.n++; const r = new A.Rig(q, 1, v); r.place(0, 0, 0); S.add(r.root); R.compile(S, V.cam); for (const x of R.info.programs) x.getUniforms(); S.remove(r.root); };
    for (const k of C) for (const l of C) if (A.passt(l, k)) { const q = A.kreuz(l, k); for (const f of [0, 1]) { const v = stil(l, k); if (f) v.h ??= V.stage.scene.fog?.color || v.t || v.b; await zeig(q, v); } } for (const q of einzeln) await zeig(q, null); return out; });
  console.log(r.n, 'Figuren', r.L.length, 'FEHLER'); for (const s of r.L.slice(0, 8)) console.log('  ', s); await b.close(); process.exit(bad || r.L.length ? 1 : 0);
})().catch(e => { console.log(e.message.slice(0, 500)); process.exit(1); });
