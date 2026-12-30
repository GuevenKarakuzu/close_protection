// Titellied. Lädt vor allem anderen und spielt unabhängig vom Aufbau des Spiels, sobald der Browser Ton erlaubt
(() => {
  let set = {}; try { set = JSON.parse(localStorage.getItem('close-protection-2')) || {}; } catch { }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A(), g = c.createGain(); g.gain.value = 0; g.connect(c.destination); let wunsch = set.lied !== false, an = wunsch, laut = set.vol ?? .8, da = false;
  const stell = zeit => { g.gain.setTargetAtTime(an && !document.hidden ? .8 * laut : 0, c.currentTime, zeit); }, zeig = () => { const e = document.getElementById('loadm'); if (e) e.hidden = c.state === 'running' || !an; const b = document.getElementById('liedb'); if (b) b.textContent = wunsch ? 'Titellied ausschalten' : 'Titellied einschalten'; };
  // Schalter im Ladebild. Gilt sofort, auch bevor das Spiel da ist, und bleibt gespeichert
  const schalt = () => { wunsch = an = !wunsch; try { const s = JSON.parse(localStorage.getItem('close-protection-2')) || {}; s.lied = wunsch; localStorage.setItem('close-protection-2', JSON.stringify(s)); } catch { } window.LIED.wunsch = wunsch; if (wunsch) c.resume().then(zeig, () => { }); stell(.08); zeig(); dispatchEvent(new Event('lied')); };
  // Klick oder Taste gibt den Ton frei, auch wenn das Lied noch unterwegs ist
  const frei = e => { if (e?.target?.closest?.('#liedb') && wunsch) return; if (c.state !== 'running') c.resume().then(zeig, () => { }); }; for (const k of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(k, frei, true); c.onstatechange = zeig; document.addEventListener('visibilitychange', () => stell(.1)); document.addEventListener('DOMContentLoaded', () => { zeig(); document.getElementById('liedb')?.addEventListener('click', schalt); });
  fetch('ton/o_titel.bin', { priority: 'high' }).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), [o, l] = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))).m_titel; return c.decodeAudioData(b.slice(4 + n + o, 4 + n + o + l)); }).then(a => { const s = c.createBufferSource(); s.buffer = a; s.loop = true; s.connect(g); s.start(); da = true; stell(.25); zeig(); }).catch(() => { });
  c.resume().catch(() => { });
  window.LIED = { wunsch, merk(w) { wunsch = this.wunsch = w; zeig(); }, setz(ein, v, zeit = .7) { if (ein === an && v === laut) return; an = ein; laut = v; stell(zeit); zeig(); }, get stand() { return { ton: c.state, da, an, g: g.gain.value, t: c.currentTime }; } };
})();
