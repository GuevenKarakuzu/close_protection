// Oberflächen: Wände mit Verwitterung, nasses Pflaster mit Parallax und Spiegelung, Glas mit Räumen dahinter, Laub im Wind.
import * as THREE from 'three';
import { raumBilder } from './laeden.js';
import { pbr, tex } from './assets.js';
export const uTime = { value: 0 }, mirror = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, on: { value: 0 } };
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}`;
const WPOS_V = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 wq=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    wq=instanceMatrix*wq;
  #endif
  vW=(modelMatrix*wq).xyz; }`);

// Gescannte Oberfläche, AO/Rauheit aus dem gepackten Bild, Schmutz abhängig von der Höhe
export function surface(name, { grime = 1, rough = 1, normal = 1, tint = 0xffffff, color = true, gain = 1 } = {}) {
  const t = pbr(name), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.pack, aoMap: t.pack, aoMapIntensity: .9, roughness: rough, color: new THREE.Color(tint).multiplyScalar(gain), vertexColors: color }); m.normalScale.set(normal, normal);
  m.onBeforeCompile = s => {
    s.vertexShader = WPOS_V(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 wuv=vec2(vW.x+vW.z,vW.y); float big=fbm(wuv*.23), streak=vn(vec2(wuv.x*2.6,wuv.y*.22)), low=(1.-smoothstep(0.,1.5,vW.y+big*1.1-.4));
      float g=${grime.toFixed(2)}; diffuseColor.rgb*=mix(1.,.80+.40*big,g); diffuseColor.rgb*=1.-g*.20*smoothstep(.55,.95,streak)*smoothstep(.4,.7,big);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.42,.37),low*.75*g); }`);
  };
  m.customProgramCacheKey = () => 'surf' + grime; return m;
}

// Nässe kommt vom Wetter: pud = Pfützen, nass = Glanz und dunkle Flecken. Bei Sonne ist beides null
export const nass = { pud: { value: 0 }, nass: { value: 0 } };
// Pflaster: Parallax aus der Höhenkarte, bei Regen Pfützen in Senken mit echter Spiegelung der Szene
export function groundMat(name, scale, { depth = .035, wet = 1, tint = 0xffffff, normal = 1, gain = 1 } = {}) {
  const t = pbr(name), m = new THREE.MeshStandardMaterial({ map: t.map, color: new THREE.Color(tint).multiplyScalar(gain), roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tN: { value: t.normalMap }, tP: { value: t.pack }, tMir: mirror.tex, mMir: mirror.mat, uMir: mirror.on, uTime, uPud: nass.pud, uNass: nass.nass });
    s.vertexShader = WPOS_V(s.vertexShader).replace('varying vec3 vW;', 'varying vec3 vW;varying vec4 vMir;uniform mat4 mMir;').replace('vW=(modelMatrix*wq).xyz;', 'vW=(modelMatrix*wq).xyz; vMir=mMir*vec4(vW,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec4 vMir; uniform sampler2D tN,tP,tMir; uniform float uMir,uTime,uPud,uNass; ${NOISE}
      float gPud, gWet; vec3 gP, gN; vec2 gUv;`)
      .replace('#include <map_fragment>', `
      vec3 Vd=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
      vec2 uv0=vec2(vW.x,-vW.z)*${scale.toFixed(4)}, dx=dFdx(uv0), dy=dFdy(uv0); gUv=uv0;
      float fade=1.-smoothstep(7.,16.,dist);
      if(fade>.01){ vec2 st=vec2(Vd.x,-Vd.z)/max(Vd.y,.16)*${(depth * scale).toFixed(5)}*fade; const float N=14.; float h=1., hp=1., tx, tp=1.; vec2 u=uv0; for(float i=0.;i<N;i++){ h=1.-(i+1.)/N; vec2 nu=uv0-st*(1.-h); tx=textureGrad(tP,nu,dx,dy).b; if(tx>h){ float a=tx-h, b=hp-tp; u=mix(nu,u,a/max(a+b,1e-4)); break; } u=nu; hp=h; tp=tx; } gUv=u; }
      gP=textureGrad(tP,gUv,dx,dy).rgb; gN=textureGrad(tN,gUv,dx,dy).xyz*2.-1.; gN.xy*=${normal.toFixed(2)};
      vec4 tc=textureGrad(map,gUv,dx,dy); tc.rgb*=.78+.44*fbm(vW.xz*.31);
      float pn=fbm(vW.xz*.17+3.7), lvl=smoothstep(.50,.66,pn)*${wet.toFixed(2)}*uPud;
      float roh=clamp(.35+.65*smoothstep(.36,.56,pn),0.,1.)*${wet > 0 ? '1.' : '0.'}; gWet=roh*uNass; gPud=smoothstep(.0,.10,lvl*1.05-gP.b*.72)*step(.001,lvl); gPud*=mix(1.,.82,gP.b);
      tc.rgb*=mix(${wet > 0 ? '.74' : '1.'},mix(1.,.56,roh),uNass)*mix(1.,.62,gPud); diffuseColor*=tc;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(max(gP.g,.62),gP.g*.52,gWet); roughnessFactor=mix(roughnessFactor,.07,gPud);`)
      .replace('#include <normal_fragment_maps>', `{ vec3 rip=vec3((vn(vW.xz*7.+uTime*.6)-.5)*.02,(vn(vW.zx*7.-uTime*.5)-.5)*.02,1.); vec3 tn=normalize(mix(gN,rip,gPud)); gN=tn; normal=normalize((viewMatrix*vec4(tn.x,tn.z,-tn.y,0.)).xyz); }`)
      .replace('#include <aomap_fragment>', `{ float ao=mix(gP.r,1.,.15+gPud*.85); reflectedLight.indirectDiffuse*=ao*.92; reflectedLight.directDiffuse*=mix(1.,ao,.4);
        float nv=saturate(dot(normalize(vec3(gN.x,gN.z*1.8,-gN.y)),Vd)), F=.025+.975*pow(1.-nv,5.); float k=max(gPud,gWet*.42*gP.r); vec2 mu=vMir.xy/vMir.w+vec2(gN.x,gN.y)*mix(.07,.03,gPud); float lod=mix(4.2,.6,gPud)+(1.-gPud)*gP.g;
        vec3 mir=vMir.w>0.?textureLod(tMir,clamp(mu,.002,.998),lod).rgb:vec3(0.); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular*(1.-gPud*.0),mir*F*k*1.25,uMir*mix(.75,1.,gPud)); }`);
  };
  m.customProgramCacheKey = () => 'ground' + name + scale + depth + wet; return m;
}

// Glas: dahinter ein berechneter Raum mit Vorhang, Möbeln oder Ladenregal. aPane = Breite, Höhe, Zufall, Art (0 dunkel, 1 Licht, ab 2 Laden: 2 + Ladenart aus laeden.js)
export function glassMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x8c9498, metalness: .22, roughness: .045, envMapIntensity: 1.15 });
  m.onBeforeCompile = s => {
    const [uHi, uVo] = raumBilder(matchMedia('(pointer:coarse)').matches ? .5 : 1); s.uniforms.uHi = { value: uHi }; s.uniforms.uVo = { value: uVo };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPane; varying vec4 vPane; varying vec3 vL,vE;').replace('#include <begin_vertex>', `vec3 transformed=vec3(position.xy*aPane.xy,position.z); vPane=aPane; vL=transformed;
      { mat4 im=modelMatrix*instanceMatrix; vE=transpose(mat3(im))*(cameraPosition-im[3].xyz); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPane; varying vec3 vL,vE; uniform sampler2D uHi,uVo;' + NOISE + `
      vec2 zelle(vec2 u,float art){ u=clamp(u,.004,.996); return vec2((mod(art,5.)+u.x)/5.,(3.-floor(art/5.)+u.y)/4.); }
      vec3 room(vec3 p,vec3 d,vec4 q,float fw){ float shop=step(1.5,q.w), lit=step(.5,q.w), r=q.z; vec3 lo=vec3(-q.x*.5-.5,-.35-(1.-shop)*.5,-mix(3.2,2.6,shop)), hi=vec3(q.x*.5+.5,q.y+.45,0.);
        vec3 inv=1./d, t=max((lo-p)*inv,(hi-p)*inv); float tm=min(min(t.x,t.y),t.z); vec3 h=p+d*tm; float dep=-h.z/-lo.z;
        vec3 wall=mix(vec3(.62,.52,.40),mix(vec3(.45,.55,.56),vec3(.68,.40,.30),fract(r*7.)),step(.4,fract(r*13.))), c;
        wall*=mix(1.,.55,shop); if(tm==t.y) c=h.y>q.y*.5?vec3(.62,.56,.47):vec3(.20,.12,.07); else if(tm==t.x&&shop<.5) c=wall*.8; else { c=wall; if(tm==t.x) h.x=h.z+4.; vec2 b=vec2(h.x*1.4+r*9.,h.y);
          if(shop>.5){ float art=floor(q.w-1.5), seit=step(tm,t.x)*step(t.x,tm); vec2 u=vec2(seit>.5?.2+.6*dep:(h.x-lo.x)/(hi.x-lo.x),(h.y-lo.y)/(hi.y-lo.y)); c=textureLod(uHi,zelle(u,art),log2(max(1.,fw*float(textureSize(uHi,0).x)/5./(hi.x-lo.x)*1.5))+seit*2.).rgb*.95; }
          else { float pic=step(abs(fract(b.x*.5)-.5),.2)*step(abs(h.y-1.25),.27); c=mix(c,mix(vec3(.12,.16,.18),vec3(.55,.35,.2),vn(h.xy*6.)),pic); float cab=step(h.y,.55)*step(.35,fract(b.x*.33)); c=mix(c,vec3(.20,.11,.06),cab); } }
        if(tm==t.x) h.x=(d.x>0.?hi.x:lo.x); vec3 L=vec3((lo.x+hi.x)*.5+(fract(r*3.)-.5),hi.y-.35,lo.z*.5); float li=1./(.35+dot(h-L,h-L)*.55); vec3 e=c*mix(vec3(.030,.034,.040)*(1.25-dep),mix(vec3(1.,.66,.34)*1.4,vec3(1.,.83,.62)*1.55,shop)*li+shop*vec3(.10,.09,.075),lit);
        float sd=length(cross(L-p,d)); e+=lit*vec3(1.,.72,.40)*4.5*(1.-smoothstep(.09,.13,sd));
        if(shop>.5){ vec3 vp=p+d*(-.4/d.z); vec2 u=vec2(vp.x/q.x+.5,vp.y/(q.x*1.04)); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 a=textureLod(uVo,zelle(u,floor(q.w-1.5)),log2(max(1.,fw*float(textureSize(uVo,0).x)/5./q.x))); e=e*(1.-a.a)+a.rgb*vec3(1.,.88,.70)*.8; } }
        if(shop>.5) e=pow(e,vec3(1.22))*.86;
        if(shop<.5){ vec3 cp=p+d*(-.12/d.z); float cw=.15+.2*fract(r*5.), ed=abs(cp.x)/(q.x*.5); float cur=smoothstep(1.-cw-.02,1.-cw,ed+.03*sin(cp.y*3.+r*9.)); float fold=.72+.28*sin(cp.x*70.+sin(cp.y*4.)); vec3 cc=mix(vec3(.80,.76,.68),vec3(.55,.35,.28),step(.7,fract(r*11.)))*fold; e=mix(e,cc*mix(vec3(.12,.125,.13),vec3(.62,.40,.20),lit),cur*.96); }
        return e; }`).replace('#include <color_fragment>', `#include <color_fragment>
      if(vPane.w>1.5) diffuseColor.rgb*=.12;`).replace('#include <emissivemap_fragment>', `{ vec3 p=vL, d=normalize(vL-vE); d.z=min(d.z,-.02); if(d.x==0.)d.x=1e-4; if(d.y==0.)d.y=1e-4; totalEmissiveRadiance+=room(p,d,vPane,.7*length(fwidth(vL.xy)))*.9; }`)
      .replace('#include <normal_fragment_maps>', `normal=normalize(normal+vec3(vn(vL.xy*2.+vPane.z*50.)-.5,vn(vL.yx*2.3+vPane.z*20.)-.5,0.)*.035);`);
  };
  return m;
}
// Laub: Wind, durchscheinendes Gegenlicht
export function leafMat(map, { wind = 1, tint = 0xffffff } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, roughness: .62, color: tint });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 w0=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef USE_INSTANCING
        w0=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #endif
      float k=${wind.toFixed(2)}*min(1.,position.y*.2+.15); transformed+=k*vec3(sin(uTime*1.3+w0.x*.7+w0.z*.4)*.05+sin(uTime*3.9+w0.y*3.+w0.x*2.)*.016,cos(uTime*4.6+w0.x*3.)*.012,cos(uTime*1.1+w0.z*.8)*.05+sin(uTime*4.3+w0.z*3.)*.016); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      #if NUM_DIR_LIGHTS > 0
      { vec3 L=directionalLights[0].direction; float bl=pow(saturate(dot(-L,normalize(vViewPosition))),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,1.05,.5)*directionalLights[0].color*(.05+.26*bl)*smoothstep(0.,.35,length(reflectedLight.directDiffuse)+.12); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'leaf' + wind; return m;
}
export const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o });
