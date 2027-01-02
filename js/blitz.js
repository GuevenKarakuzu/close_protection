// Blitzlicht: Jeder Blitz gehört zu einem Gerät in einer Hand. Wer fotografiert, meldet sich hier mit dem Ort seiner Kamera.
// Die Kästen aus dem Glanzplan sagen nur, wo fotografiert wird und wie oft, nicht mehr, wo es aufleuchtet.
import * as THREE from 'three';
const N = 64;
export const BLITZ = { zonen: [], L: [], n: 0,
  // f: wie genau das Gerät zur Kamera zeigt, -1 bis 1
  feuer(x, y, z, f = 1, s = 1.15) { this.n++; if (this.L.length < N) this.L.push([x, y, z, s * (.55 + .45 * Math.max(0, f)), .3 + .7 * Math.max(0, f), 0]); },
  // Blitze je Sekunde in allen Kästen zusammen
  rate() { let q = 0; for (const z of this.zonen) q += z.n * z.rate * (.25 + (z.m || 0) * 3) * (z.a ?? 1); return q; },
  stark() { return Math.max(0, ...this.zonen.map(z => (z.m || 0) * (z.a ?? 1))); } };
export const pause = l => -Math.log(1 - Math.random() * .98) / l;
export class Blitzlicht {
  constructor(scene) { const g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.p = at('position', 3); this.a = at('a', 2); this.U = { uH: { value: 700 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 a;uniform float uH;varying float vA;void main(){vA=a.y;vec4 m=modelViewMatrix*vec4(position,1.);m.xyz*=1.-.05/max(.3,length(m.xyz));gl_Position=projectionMatrix*m;gl_PointSize=min(uH*.3,uH*a.x/-m.z);}', fragmentShader: 'varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);if(d>1.||vA<.01)discard;float e=exp(-d*d*40.)*5.+exp(-d*5.)*.6+(exp(-abs(q.x)*40.)*exp(-abs(q.y)*4.)+exp(-abs(q.y)*40.)*exp(-abs(q.x)*4.))*.7;gl_FragColor=vec4(vec3(.9,.95,1.1)*e*(1.-d)*vA,1.);}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o); }
  frame(dt, H) { const L = BLITZ.L; this.U.uH.value = H; for (let i = L.length; i--;) { L[i][5] += dt; if (L[i][5] > .15) L.splice(i, 1); } L.forEach((q, i) => { this.p.setXYZ(i, q[0], q[1], q[2]); this.a.setXY(i, q[3], q[4] * Math.max(0, 1 - q[5] / .15)); }); this.o.geometry.setDrawRange(0, L.length); if (L.length) this.p.needsUpdate = this.a.needsUpdate = true; }
}
