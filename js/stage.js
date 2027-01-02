// Bildaufbau der Laufphase: Himmel, Sonne, Spiegelung, Umgebungsverdeckung, Lichtschächte, Bloom, Farbstimmung.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js'; import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js'; import { Pass, FullScreenQuad } from '../vendor/addons/postprocessing/Pass.js'; import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js'; import { OutputPass } from '../vendor/addons/postprocessing/OutputPass.js'; import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { N8AOPass } from '../vendor/addons/N8AO.js';
import { loadHdr, tex } from './assets.js'; import { mirror, uTime, nass } from './materials.js';
const V = THREE.Vector3;
// Tageszeiten: Sonnenrichtung, u = Sonne im HDR-Bild, Farben von Licht, Dunst und Lichtschächten
export const TIMES = {
  evening: { bloom: [.09, .25], pud: 0, nass: 0, sun: [-.80, .345, .49], u: .5957, light: 0xffc38a, power: 7.2, env: 1.05, fog: 0xd9a779, haze: .0042, shaft: [1, .66, .36], glow: [1, .62, .30], disc: [1, .85, .6], gain: 1.75, bounce: [.40, .27, .17], ground: [.17, .125, .085], lamps: 1, lo: [.93, .98, 1.06], hi: [1.05, 1.005, .93] },
  morning: { bloom: [.09, .25], pud: 0, nass: 0, sun: [.66, .62, .43], u: .6001, light: 0xfff0dc, power: 6.6, env: 1.7, fog: 0xb9cde0, haze: .0032, shaft: [.95, .9, .8], glow: [.5, .47, .4], disc: [1, .96, .88], gain: 1.5, bounce: [.36, .32, .27], ground: [.16, .15, .135], lamps: .04, lo: [.95, 1, 1.06], hi: [1, 1.005, 1.01] },
  // Regentag: Morgenhimmel, entsättigt und ohne Sonne
  rain: { bloom: [.1, .3], pud: 1, nass: 1, src: 'morning', grey: .88, cool: [.8, .9, 1.02], sun: [.42, .86, .3], u: .6001, light: 0xdfe8f2, power: 1.15, env: 1.25, fog: 0x98a3ae, haze: .0085, shaft: [.1, .11, .12], glow: [.04, .045, .05], disc: [0, 0, 0], gain: .62, bounce: [.24, .25, .27], ground: [.1, .105, .115], lamps: .55, lo: [.94, .99, 1.07], hi: [.99, 1, 1.02] },
  // Nacht: der Abendhimmel, tief abgedunkelt und blau. Halle: Licht nur von oben durch die Öffnung über dem Ring
  night: { pud: 0, nass: 0.3, src: 'evening', cool: [.34, .5, 1], sun: [-.62, .66, .42], u: .5957, light: 0x9db8ff, power: .85, env: .3, fog: 0x141b2c, haze: .006, shaft: [.12, .16, .28], glow: [.02, .03, .06], disc: [0, 0, 0], gain: .2, bounce: [.16, .15, .17], ground: [.05, .05, .06], lamps: 1.25, lo: [.94, .98, 1.08], hi: [1.04, 1, .95] },
  // Club: keine Sonne, nur Lampen im Raum und Dunst in der Luft
  club: { pud: 0, nass: 0.75, src: 'evening', cool: [.6, .5, 1], sun: [.075, 1, .05], u: .5957, light: 0xffffff, power: 0, env: .3, fog: 0x0c0a14, haze: .02, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .06, bounce: [.16, .13, .2], ground: [.08, .06, .1], lamps: .04, lo: [.97, .96, 1.07], hi: [1.03, 1, .98], box: [-62, 0, -44, 40, 7] },
  gastro: { pud: 0, nass: 0.4, src: 'evening', cool: [1, .9, .78], sun: [.075, 1, .05], u: .5957, light: 0xffffff, power: 0, env: .55, fog: 0x2a1c12, haze: .004, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .1, bounce: [.3, .24, .18], ground: [.2, .15, .1], lamps: .04, lo: [1, .99, 1.01], hi: [1.03, 1, .96], box: [-2, 18, 14.5, 39, 3.5] },
  gastro2: { pud: 0, nass: 0.4, src: 'evening', cool: [1, .84, .72], sun: [.075, 1, .05], u: .5957, light: 0xffe0b8, power: .5, env: .45, fog: 0x1c100c, haze: .006, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .1, bounce: [.26, .18, .14], ground: [.16, .11, .08], lamps: .04, lo: [1, .98, 1.02], hi: [1.04, 1, .95], box: [-24, 24, -18, 18, 4] },
  // Eigene Schauplätze: warmer Saal, helle Halle, Tiefgarage. Das Licht kommt von oben durch die Decke, die keinen Schatten wirft
  saal: { bloom: [.2, .45], pud: 0, nass: 0.4, src: 'evening', cool: [1, .93, .84], sun: [.12, 1, .09], u: .5957, light: 0xffe6c4, power: 1.7, env: .8, fog: 0x4a3c2e, haze: .003, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .2, bounce: [.42, .36, .28], ground: [.26, .2, .15], lamps: .04, lo: [.99, .99, 1.02], hi: [1.02, 1, .97], box: [-26, 26, -24, 24, 6] },
  hell: { bloom: [.14, .35], pud: 0, nass: 0.4, src: 'morning', cool: [.96, .98, 1.04], sun: [.1, 1, .16], u: .6001, light: 0xf6f8ff, power: 2.3, env: 1.0, fog: 0x8a96a2, haze: .003, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .5, bounce: [.4, .41, .43], ground: [.26, .27, .29], lamps: .04, lo: [.96, .99, 1.04], hi: [1.01, 1, .99], box: [-32, 32, -22, 22, 7] },
  garage: { pud: 0, nass: 0.35, src: 'evening', cool: [.8, .92, 1], sun: [.05, 1, .08], u: .5957, light: 0xe8f0ff, power: .6, env: .5, fog: 0x12161a, haze: .012, shaft: [0, 0, 0], glow: [0, 0, 0], disc: [0, 0, 0], gain: .08, bounce: [.2, .21, .22], ground: [.09, .1, .1], lamps: .04, lo: [.95, 1, 1.05], hi: [1.02, 1, .96], box: [-28, 28, -17, 17, 4] },
  hall: { pud: 0, nass: 0.4, src: 'evening', cool: [.55, .62, .85], sun: [.075, 1, .05], u: .5957, light: 0xf2f5ff, power: 5, env: .42, fog: 0x0b0c12, haze: .008, shaft: [.06, .07, .09], glow: [0, 0, 0], disc: [0, 0, 0], gain: .1, bounce: [.22, .2, .2], ground: [.1, .09, .09], lamps: 1, lo: [.95, .98, 1.06], hi: [1.03, 1, .97], box: [-34, 23, -53, -27, 8] },
};
export const QUALITY = {
  ultra: { px: 2, shadow: 6144, ao: 'High', vol: 40, mirror: .6, msaa: 4 }, hoch: { px: 1.5, shadow: 4096, ao: 'Medium', vol: 28, mirror: .5, msaa: 4 },
  mittel: { px: 1.15, shadow: 4096, ao: 'Low', vol: 18, mirror: .35, msaa: 2 }, niedrig: { px: .85, shadow: 2048, ao: null, vol: 0, mirror: 0, msaa: 0 },
};
const level = { base: null, q: 'hoch', scale: 1 };
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}';

// Lichtschächte: entlang des Sehstrahls die Schattenkarte abtasten
class Shafts extends Pass {
  constructor(stage) {
    super(); this.s = stage; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.rt2 = this.rt.clone();
    const u = this.u = { tDepth: { value: null }, tSh: { value: null }, mSh: { value: new THREE.Matrix4() }, iPV: { value: new THREE.Matrix4() }, eye: { value: new V() }, sun: { value: stage.sv }, col: { value: stage.shaft }, k: { value: .0095 }, cap: { value: .34 }, f: { value: 0 } };
    this.march = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, defines: { N: 28 }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `#include <packing>
      varying vec2 vUv; uniform sampler2D tDepth,tSh; uniform mat4 mSh,iPV; uniform vec3 eye,sun,col; uniform float k,f,cap;
      void main(){ float z=texture2D(tDepth,vUv).r; vec4 w=iPV*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 p=w.xyz/w.w, d=p-eye; float L=length(d); d/=L; float M=min(L,85.), st=M/float(N), j=fract(52.9829189*fract(dot(gl_FragCoord.xy+f*5.588,vec2(.06711056,.00583715)))), a=0.;
        for(int i=0;i<N;i++){ float t=(float(i)+j)*st; vec3 q=eye+d*t; vec4 s=mSh*vec4(q,1.); s.xyz/=s.w; float lit=1.; if(all(greaterThan(s.xy,vec2(0.)))&&all(lessThan(s.xy,vec2(1.)))) lit=step(s.z,unpackRGBAToDepth(texture2D(tSh,s.xy))+.0006); a+=lit*exp(-t*.012)*exp(-max(q.y,0.)*.055); }
        float c=dot(d,sun), g=.72, hg=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.22+.10; vec3 s=col*a*st*k*hg; gl_FragColor=vec4(s*(cap/(cap+max(s.r,max(s.g,s.b)))),L); }` }));
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,vUv);vec3 s=c.rgb;float w=1.;for(int i=1;i<5;i++)for(int g=-1;g<2;g+=2){vec4 q=texture2D(t,vUv+d*float(i*g));float a=exp(-float(i*i)*.09)*exp(-abs(q.a-c.a)/(.4+c.a*.06));s+=q.rgb*a;w+=a;}gl_FragColor=vec4(s/w,c.a);}` }));
    this.mix = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, v: { value: null } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv;uniform sampler2D t,v;void main(){vec4 c=texture2D(t,vUv);gl_FragColor=vec4(c.rgb+texture2D(v,vUv).rgb,c.a);}` }));
  }
  setSize(w, h) { for (const r of [this.rt, this.rt2]) r.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(r, wb, rb) {
    const { cam, sun } = this.s, u = this.u; u.tDepth.value = this.s.depth(); u.tSh.value = sun.shadow.map?.texture; u.mSh.value.copy(sun.shadow.matrix); u.iPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.eye.value.setFromMatrixPosition(cam.matrixWorld);
    if (u.tSh.value) { r.setRenderTarget(this.rt); this.march.render(r); const b = this.blur.material.uniforms; for (const [src, dst, x, y] of [[this.rt, this.rt2, 1, 0], [this.rt2, this.rt, 0, 1]]) { b.t.value = src.texture; b.d.value.set(x / src.width, y / src.height); r.setRenderTarget(dst); this.blur.render(r); } }
    const m = this.mix.material.uniforms; m.t.value = rb.texture; m.v.value = this.rt.texture; r.setRenderTarget(this.renderToScreen ? null : wb); this.mix.render(r);
  }
}
const GRADE = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, danger: { value: 0 }, hurt: { value: 0 }, fade: { value: 0 }, lo: { value: new THREE.Vector3() }, hi: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector2(0, 0) } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 px,dir;uniform vec3 lo,hi;uniform float time,danger,hurt,fade;
    void main(){ vec2 c=vUv-.5; vec3 o=texture2D(tDiffuse,vUv).rgb; vec3 n=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb; o=max(o+(o-n*.25)*.38,0.);
      float r2=dot(c,c); o.r=mix(o.r,texture2D(tDiffuse,vUv-c*r2*.010).r,.7); o.b=mix(o.b,texture2D(tDiffuse,vUv+c*r2*.010).b,.7);
      float l=dot(o,vec3(.2126,.7152,.0722)); o=mix(vec3(l),o,1.18); o=mix(o,o*o*(3.-2.*o),.42); o*=mix(lo,hi,smoothstep(.08,.75,l)); o*=1.-r2*.62; { float h=max(o.r,max(o.g,o.b)); if(h>.68) o*=(.68+.27*(1.-exp((.68-h)/.27)))/h; }
      float e=smoothstep(.10,.55,dot(c,dir))*danger; o=mix(o,vec3(.75,.07,.11),e*.55); o=mix(o,vec3(.42,.02,.05),smoothstep(.12,.5,r2)*hurt);
      o+=(fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022; gl_FragColor=vec4(o*(1.-fade),1.); }`,
};

export class Stage {
  constructor(canvas, quality = 'hoch', shared) {
    const r = this.r = shared || new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); if (!location.search.includes('pruef')) this.r.debug.checkShaderErrors = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.16; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, .08, 420); this.t = 0; this.scale = 1; this.slow = 0; this.qName = quality; this.ms = 16; this.auto = true; this.danger = 0; this.hurt = 0; this.dir = new THREE.Vector2(); this.fade = 1;
  }
  get q() { return QUALITY[this.qName]; }
  async sky(kind = 'evening') { this.sv = new V(); this.shaft = new THREE.Color(); this.times = {}; this.scene.fog = new THREE.FogExp2(0xd9a779, .0042); await this.prepare(kind); this.look(kind);
    // Eine Schattenkarte für die ganze Altstadt: Bei tiefer Sonne genügt ein flaches, breites Bild
    const l = this.sun = new THREE.DirectionalLight(); l.castShadow = true; this.scene.add(l, l.target); this.shine(); this.setQuality(this.qName);
  }
  async prepare(kind) {
    if (this.times[kind]) return; const T = TIMES[kind], S = new V(...T.sun).normalize(), [hdr, img] = await Promise.all([loadHdr(`assets/sky/${T.src || kind}.hdr`), tex(`assets/sky/${T.src || kind}.webp`, true)]); hdr.wrapS = THREE.RepeatWrapping; img.wrapT = THREE.ClampToEdgeWrapping; img.generateMipmaps = true; const off = T.u - .5 - Math.atan2(S.z, S.x) / (2 * Math.PI), v3 = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`;
    const mk = (fs, u) => new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform sampler2D t;uniform float off;uniform vec3 sun;\n#define P2 6.2831853\nvec2 eq(vec3 v){return vec2(atan(v.z,v.x)/P2+.5+off,.5+asin(clamp(v.y,-1.,1.))/3.14159265);}\n${fs}` }));
    const dome = mk(`void main(){ vec3 v=normalize(d); vec2 u=eq(v); vec2 q=vec2(u.x,(max(u.y,.4705)-.47)/.53); vec3 c=textureGrad(t,q,vec2(dFdx(v.x)*.16,0.),vec2(0.,dFdy(v.y)*.3)).rgb; float s=max(dot(v,sun),0.); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),${(T.grey || 0).toFixed(2)}); c=pow(c,vec3(1.12))*${T.gain.toFixed(2)}*${v3(T.cool || [1, 1, 1])}; c+=${v3(T.glow)}*(pow(s,9.)*.75+pow(s,90.)*2.2)+${v3(T.disc)}*smoothstep(.99965,.99985,s)*46.; gl_FragColor=vec4(c,1.); }`, { t: { value: img }, off: { value: off }, sun: { value: S } }); dome.renderOrder = -10; dome.frustumCulled = false;
    // Umgebungslicht aus dem HDR, unten warmer Rückstrahler statt Himmel
    const e = new THREE.Scene(); e.add(mk(`void main(){ vec3 v=normalize(d); vec3 c=min(texture2D(t,eq(vec3(v.x,abs(v.y),v.z))).rgb,vec3(6.)); c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),${(T.grey || 0).toFixed(2)})*${v3(T.cool || [1, 1, 1])}; vec3 wall=${v3(T.bounce)}*(.75+.5*max(dot(normalize(vec3(v.x,0.,v.z)),-vec3(sun.x,0.,sun.z)),0.)); float h=(1.-smoothstep(.12,.62,v.y)); c=mix(c,wall,h*.72); c=mix(c,${v3(T.ground)},(1.-smoothstep(-.12,.02,v.y))); gl_FragColor=vec4(c,1.); }`, { t: { value: hdr }, off: { value: off }, sun: { value: S } })); const pm = new THREE.PMREMGenerator(this.r); this.times[kind] = { dome, env: pm.fromScene(e, .015, .1, 10).texture, sun: S }; hdr.dispose();
  }
  look(kind) { const T = TIMES[kind], q = this.times[kind], sc = this.scene; if (this.dome) sc.remove(this.dome); sc.add(this.dome = q.dome); this.kind = kind; sc.environment = q.env; sc.environmentIntensity = T.env; sc.fog.color.set(T.fog); sc.fog.density = T.haze; this.sv.copy(q.sun); this.shaft.setRGB(...T.shaft); this.tint(); }
  // Überstrahlen: Ein heller Himmel füllt das halbe Bild und legte sonst einen Schleier über alles. Lampen bei Nacht dürfen leuchten
  strahlen() { const b = this.bloom, T = TIMES[this.kind]; if (b) [b.strength, b.radius] = T.bloom || [.24, .5]; }
  tint() { this.strahlen(); const T = TIMES[this.kind], g = this.grade?.uniforms; if (g) { g.lo.value.set(...T.lo); g.hi.value.set(...T.hi); } }
  shine() { const T = TIMES[this.kind], l = this.sun; l.color.set(T.light); l.intensity = T.power * (this.sonne ?? 1); l.position.copy(this.sv).multiplyScalar(170); this.fitShadow(); }
  // Tageszeit wechseln: Himmel, Umgebungslicht, Sonne und Schattenkarte
  async time(kind) { if (kind === this.kind) return; await this.prepare(kind); this.look(kind); this.shine(); if (this.comp) this.setQuality(this.qName); }
  fitShadow() {
    const l = this.sun, c = l.shadow.camera; l.updateMatrixWorld(); l.target.updateMatrixWorld(); const m = new THREE.Matrix4().lookAt(l.position, l.target.position, new V(0, 1, 0)).setPosition(l.position).invert(), b = new THREE.Box3(), p = new V(); const [X0, X1, Z0, Z1, Y] = this.box || TIMES[this.kind].box || [-112, 112, -66, 64, 20]; for (const x of [X0, X1]) for (const z of [Z0, Z1]) for (const y of [0, Y]) b.expandByPoint(p.set(x, y, z).applyMatrix4(m));
    Object.assign(c, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: Math.max(1, -b.max.z - 20), far: -b.min.z + 20 }); c.updateProjectionMatrix(); this.aspect = (b.max.x - b.min.x) / (b.max.y - b.min.y); l.shadow.bias = -.00035; l.shadow.normalBias = .035;
  }
  setQuality(n) { this.qName = n; const q = this.q, s = this.sun?.shadow; if (s) { const w = Math.min(q.shadow, this.r.capabilities.maxTextureSize); s.mapSize.set(w, Math.min(w, Math.max(1024, 2 ** Math.round(Math.log2(w / this.aspect))))); s.map?.dispose(); s.map = null; } this.build(); }
  build() {
    if (!this.sun) return; const q = this.q, r = this.r; this.comp?.renderTarget1.dispose(); this.comp?.renderTarget2.dispose(); this.ao?.dispose?.(); this.mrt?.dispose();
    this.size(); const c = this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(this.W, this.H, { type: THREE.HalfFloatType })); c.setPixelRatio(1);
    if (q.ao) { const a = this.ao = new N8AOPass(this.scene, this.cam, this.W, this.H); a.beautyRenderTarget.samples = q.msaa; a.autoDetectTransparency = false; Object.assign(a.configuration, { transparencyAware: false, aoRadius: 1.6, distanceFalloff: 1.2, intensity: 3.4, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false, color: new THREE.Color(.03, .02, .015) }); a.setQualityMode(q.ao); c.addPass(a); this.depth = () => a.beautyRenderTarget.depthTexture; }
    else { this.ao = null; c.addPass(new RenderPass(this.scene, this.cam)); this.depth = () => null; }
    if (q.vol && q.ao) { this.shafts = new Shafts(this); this.shafts.march.material.defines.N = q.vol; c.addPass(this.shafts); }
    c.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(this.W, this.H), .34, .75, 1.15)); { const f = this.bloom.materialHighPassFilter; f.fragmentShader = f.fragmentShader.replace('float v = luminance( texel.xyz );', '{ vec3 q = texel.xyz; texel.xyz = vec3(q.x >= 0. && q.x < 6e4 ? q.x : 0., q.y >= 0. && q.y < 6e4 ? q.y : 0., q.z >= 0. && q.z < 6e4 ? q.z : 0.); } float v = luminance( texel.xyz ); texel.xyz *= min(1., 2.4 / max(v, 1e-3));'); } c.addPass(new OutputPass()); c.addPass(this.grade = new ShaderPass(GRADE)); this.grade.uniforms.px.value.set(1 / this.W, 1 / this.H); this.tint();
    if (q.mirror) { this.mrt = new THREE.WebGLRenderTarget(Math.ceil(this.W * q.mirror), Math.ceil(this.H * q.mirror), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.mcam = new THREE.PerspectiveCamera(); } mirror.tex.value = q.mirror ? this.mrt.texture : null; mirror.on.value = q.mirror ? 1 : 0; c.setSize(this.W, this.H);
  }
  // Zwei Szenen teilen sich einen WebGL-Kontext, nur die aktive hält Bildpuffer
  sleep() { this.comp?.renderTarget1.dispose(); this.comp?.renderTarget2.dispose(); this.ao?.dispose?.(); this.mrt?.dispose(); this.sun?.shadow.map?.dispose(); if (this.sun) this.sun.shadow.map = null; this.comp = null; }
  // Die gefundene Stufe gilt für beide Phasen und bleibt, bis jemand eine andere Grafikstufe wählt
  wake(q = level.base || this.qName) { if (level.base !== q) Object.assign(level, { base: q, q, scale: 1 }); this.ms = 16; this.cool = 5; if (this.comp) this.next = true; else this.apply(); }
  apply() { this.next = false; this.scale = level.scale; if (this.comp && this.qName === level.q) this.build(); else this.setQuality(level.q); }
  size() { const cv = this.r.domElement, w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, p = Math.min(devicePixelRatio || 1, this.q.px) * this.scale; this.cw = w; this.ch = h; this.W = Math.max(2, Math.round(w * p)); this.H = Math.max(2, Math.round(h * p)); this.r.setPixelRatio(1); this.r.setSize(this.W, this.H, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  resize() { const cv = this.r.domElement; if (this.comp && (cv.clientWidth !== this.cw || cv.clientHeight !== this.ch)) this.build(); }
  reflect(hide) {
    const { cam, mcam: m, r, scene } = this; cam.updateMatrixWorld(); const p = new V().setFromMatrixPosition(cam.matrixWorld), f = new V(0, 0, -1).transformDirection(cam.matrixWorld), u = new V(0, 1, 0).transformDirection(cam.matrixWorld); for (const v of [p, f, u]) v.y *= -1; m.position.copy(p); m.up.copy(u).negate(); m.lookAt(p.clone().add(f)); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); m.updateMatrixWorld();
    // Alles unter der Straße abschneiden (schiefe Nahebene)
    const pl = new THREE.Plane(new V(0, 1, 0), -.005).applyMatrix4(m.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = m.projectionMatrix, e = P.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(m.matrixWorldInverse); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
    const tm = r.toneMapping, au = r.shadowMap.autoUpdate; r.toneMapping = THREE.NoToneMapping; if (this.sun.shadow.map) r.shadowMap.autoUpdate = false; const vis = hide.map(o => o.visible); for (const o of hide) o.visible = false; r.setRenderTarget(this.mrt); r.clear(); r.render(scene, m); r.setRenderTarget(null); hide.forEach((o, i) => { o.visible = vis[i]; }); r.toneMapping = tm; r.shadowMap.autoUpdate = au;
  }
  render(dt, hide) {
    this.t += dt; uTime.value = this.t; if (this.next) this.apply(); this.resize(); this.r.info.reset(); const g = this.grade.uniforms; g.time.value = this.t % 10; g.danger.value = this.danger; g.hurt.value = this.hurt; g.dir.value.copy(this.dir); g.fade.value = this.fade; if (this.shafts) this.shafts.u.cap.value = this.schleier ?? .34; if (this.shafts) this.shafts.u.f.value = (this.shafts.u.f.value + 1) % 8;
    { const T = TIMES[this.kind]; nass.pud.value = T.pud; nass.nass.value = T.nass; } if (this.q.mirror) this.reflect(hide); this.comp.render(dt); this.adapt(dt);
  }
  // Hält die Bildrate: erst Auflösung, dann Stufe senken
  adapt(dt) {
    if (!this.auto || document.hidden) return; this.ms += (Math.min(dt * 1000, 120) - this.ms) * .04; this.cool = (this.cool ?? 4) - dt; if (this.cool > 0) return;
    if (this.ms <= 23) return; const k = Object.keys(QUALITY), i = k.indexOf(this.qName); level.q = this.qName;
    // Nur vormerken: Umgebaut wird zu Beginn des nächsten Bildes, sonst bliebe die Zeichenfläche ein Bild lang leer
    if (this.scale > .7) level.scale = Math.max(.68, Math.min(this.scale - .1, this.scale * Math.sqrt(18 / this.ms))); else if (i < k.length - 1) { level.q = k[i + 1]; level.scale = .9; } else return; this.ms = 16; this.cool = 4; this.next = true;
  }
}
