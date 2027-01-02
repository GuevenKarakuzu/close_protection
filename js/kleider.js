// Kleiderschrank: gleiche Schnitte in vielen Farben, Haar- und Kopftuchfarben, Köpfe auf fremden Körpern.
import * as THREE from 'three';
import { tex } from './assets.js';
import { STOFFE } from './stoffe.js';
const P = L => L.map(h => { const c = new THREE.Color(h), l = c.r * .3 + c.g * .59 + c.b * .11; return c.lerp(new THREE.Color(l, l, l), .22); });
const OBEN = P([0xe9e4d8, 0xe9e4d8, 0xb9bcc0, 0x74797f, 0x74797f, 0x2f3339, 0x2f3339, 0x1c2433, 0x1c2433, 0x274468, 0x5b7fa6, 0x9db7cf, 0x6e2a33, 0x9c4038, 0xa9603c, 0xb08a45, 0x59653a, 0x2f4b3b, 0x7b9486, 0x2e6066, 0x625679, 0xa892a6, 0xc49f9b, 0x8a6a4c, 0xcdb48c, 0x4a3529]);
const UNTEN = P([0x26334a, 0x3d5674, 0x6b87a3, 0x1d1f23, 0x34373c, 0x5b5f64, 0x2a2f45, 0x9c8a68, 0x6a5c43, 0x4b5038, 0x4a372a, 0x83786a]), ROCK = P([0x6e2a33, 0x2f4b3b, 0x274468, 0x9b7b5a, 0xa66a5c]);
const ANZUG = P([0x1b1d21, 0x23293a, 0x35393f, 0x55585c, 0x3f3229, 0x2f4058, 0x76705f, 0x2c3a33]), TUCH = P([0xe9e4d8, 0x1f2126, 0x24324d, 0x6e2a33, 0x2f5d57, 0xb98f8f, 0xc7a76a, 0x5d6b45, 0x7d7f86, 0x6c5a86, 0xa9bccb, 0x8c4d35]);
const HAAR = P([0x17130f, 0x2c2019, 0x46301f, 0x5e3f26, 0x4a2a1c, 0x6f5236, 0x8b8782]), HELL = P([0x46301f, 0x7d5a37, 0xa98655, 0x8b8782, 0x5a3020]);
const ROECKE = new Set(['Female_Adult_02', 'Female_Adult_12', 'Female_Adult_15', 'Business_Female_03']);
const wahl = (L, R) => L[R() * L.length | 0], nah = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < .1, spiel = (c, R) => c.clone().multiplyScalar(.85 + R() * .35);
// Ein Aussehen auswürfeln. t = Oberteil, b = Hose, h = Haar oder Tuch, null = wie auf dem Modell
export function stil(leib, kopf = leib, R = Math.random, fest = false) {
  const S = STOFFE[leib] || [0, 0], K = STOFFE[kopf] || [0, 0, 0, 0], amt = leib.startsWith('Business'), o = {};
  if (amt) { const c = wahl(ANZUG, R); o.t = leib.endsWith('Male_06') || leib.endsWith('Male_07') ? spiel(wahl(OBEN.slice(0, 9), R), R) : spiel(c, R); o.b = leib.endsWith('Male_06') || leib.endsWith('Male_07') ? spiel(c, R) : o.t.clone().multiplyScalar(.92); }
  else { o.t = R() < .12 ? null : spiel(wahl(OBEN, R), R); do o.b = R() < .12 ? null : spiel(wahl(ROECKE.has(leib) && R() < .5 ? ROCK : UNTEN, R), R); while (o.t && o.b && nah(o.t, o.b)); }
  if (kopf === 'Female_Adult_06') o.h = spiel(wahl(TUCH, R), R); else o.h = !fest && kopf !== 'Business_Female_03' && K[3] && R() < .55 ? spiel(wahl(K[3] > .04 ? HELL : HAAR, R), R) : null; if (!S[0]) o.t = null; if (!S[1]) o.b = null; return o;
}
// Umfärben über die Helligkeit des Stoffs: Falten, Nähte und Muster bleiben
export const FARBE = 'vec3 um(vec3 c,vec3 z,float m,float k){ float l=dot(c,vec3(.3,.59,.11)); return min(z*min(pow((l+.006)/(m+.006),k),2.4),vec3(.8)); }';
export const LEIB = '{ vec3 mk=texture2D(uMaske,vMapUv).rgb,c0=diffuseColor.rgb; if(cT.r>=0.) diffuseColor.rgb=mix(diffuseColor.rgb,um(c0,cT,uM.x,.8),mk.r); if(cB.r>=0.) diffuseColor.rgb=mix(diffuseColor.rgb,um(c0,cB,uM.y,.8),mk.g); diffuseColor.rgb*=mix(vec3(1.),uH,mk.b); }';
export const KOPF = k => `{ float w=${k ? '1.' : 'texture2D(uMaske,vMapUv).r'}; if(cH.r>=0.) diffuseColor.rgb=mix(diffuseColor.rgb,um(diffuseColor.rgb,cH,uM.x,.7),w); }`;
const NEIN = new THREE.Color(-1, -1, -1), masken = {}, maske = (id, k) => masken[id + k] ??= Object.assign(tex(`assets/chars/${id}_${k}.webp`, false), { flipY: false });
export const haut = (leib, kopf) => { const a = STOFFE[leib]?.[2], b = STOFFE[kopf]?.[2]; return a && b && leib !== kopf ? new THREE.Vector3(...a.map((v, i) => Math.min(3, b[i] / v))) : new THREE.Vector3(1, 1, 1); };
// Uniforms eines Teils (body, head, opacity) für Modell und Kopf
export const kleiderMasken = () => Object.values(masken);
export function werte(teil, leib, kopf) { const K = STOFFE[kopf]; if (teil === 'body') return STOFFE[leib] ? { uMaske: { value: maske(leib, 'maske') }, uM: { value: new THREE.Vector2(STOFFE[leib][0], STOFFE[leib][1]) }, uH: { value: haut(leib, kopf) } } : null; return K?.[3] ? { uMaske: { value: maske(kopf, 'kopf') }, uM: { value: new THREE.Vector2(K[3], 0) } } : null; }
export function faerbe(m, teil, leib, kopf, st) {
  const U = werte(teil, leib, kopf); if (!U) return m; const o = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey; o.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, U, teil === 'body' ? { cT: { value: st.t || NEIN }, cB: { value: st.b || NEIN } } : { cH: { value: st.h || NEIN } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMaske; uniform vec2 uM; ${teil === 'body' ? 'uniform vec3 cT,cB,uH;' : 'uniform vec3 cH;'}\n${FARBE}`).replace('#include <map_fragment>', '#include <map_fragment>\n' + (teil === 'body' ? LEIB : KOPF(teil === 'opacity'))); }; o.customProgramCacheKey = () => key.call(m) + 'kleid' + teil; return o;
}
