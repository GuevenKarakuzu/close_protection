// Fahrphase auf derselben Bildpipeline wie die Altstadt: Himmel, Sonne, Spiegelung, Lichtschächte, echte Materialien.
import * as THREE from 'three';
import { waffe } from './waffe.js';
import { Stage } from './stage.js'; import { buildRoadCity } from './roadcity.js'; import { DriveView } from './driveview.js'; import { loadParts } from './assets.js'; import { Rig, MODELS } from './actors.js'; import { cv, tex } from './textures.js'; import { clamp } from './world.js'; import { Voegel } from './voegel.js'; import { SOLID, HX, HZ, XS, ZS, TREES, groundY } from './roads.js';
const V3 = THREE.Vector3;

// Passanten und Schützen: feste Zahl vorbereiteter Figuren, die an die nächsten Personen vergeben werden
class People {
  constructor(sc) { this.sc = sc; this.dt = .016; this.pool = { civ: [], foe: [] }; const mk = (id, k) => { const r = new Rig(id); r.root.visible = false; sc.add(r.root); r.own = null; if (k === 'foe') { r.gun = waffe('pistol'); sc.add(r.gun); } this.pool[k].push(r); }; for (let i = 0; i < 15; i++) mk(MODELS.crowd[i * 2 % MODELS.crowd.length], 'civ'); for (let i = 0; i < 4; i++) mk(MODELS.foes[i], 'foe'); }
  begin() { this.want = { civ: [], foe: [] }; }
  draw(a) { this.want[a.role === 'foe' ? 'foe' : 'civ'].push(a); }
  end(cam) {
    for (const k of ['civ', 'foe']) { const P = this.pool[k], d = a => Math.hypot(a.x - cam.position.x, a.z - cam.position.z), W = this.want[k].sort((a, b) => d(a) - d(b)).slice(0, P.length); for (const r of P) if (r.own && !W.includes(r.own)) { r.own = null; r.root.visible = false; if (r.gun) r.gun.visible = false; }
      for (const a of W) { let r = P.find(q => q.own === a); if (!r) { r = P.find(q => !q.own); r.own = a; r.root.visible = true; } r.place(a.x, a.z, a.yaw || 0); r.root.position.y = a.y || 0; const D = d(a); r.update(this.dt, { speed: a.spd || 0, near: D < 14, lod: D > 45 ? 4 : D > 25 ? 2 : 0 });
        if (r.gun) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), t = new V3(a.x - s * .5, 1.4 + (a.y || 0), a.z - c * .5); r.root.updateMatrixWorld(true); r.gun.visible = true; r.waffe(r.gun, t, a.yaw, 1, 1); } } }
  }
}
export class DriveStage extends Stage {
  constructor(renderer, quality) { super(renderer.domElement, quality, renderer); Object.assign(this, { canvas: renderer.domElement, fx: [], pl: [], shake: 0, time: 0, low: 0, schleier: .12, sonne: .8, mood: { night: false, rain: false }, fade: 1 }); this.cam.rotation.order = 'YXZ'; this.cam.near = .1; }
  async load() {
    const sc = this.scene, [ash] = await Promise.all([loadParts('assets/trees/ash.glb'), this.sky()]); const [gc, g] = cv(64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.glowT = tex(gc); this.T = { glow: gc };
    this.city = buildRoadCity(ash); sc.add(this.city); this.hemi = new THREE.HemisphereLight(0xf3cda2, 0x6b5a48, .12); sc.add(this.hemi); this.crowd = new People(sc); this.fin = [];
    const ar = new THREE.Shape(); ar.moveTo(-.34, .12); ar.lineTo(0, -.3); ar.lineTo(.34, .12); ar.lineTo(.34, .3); ar.lineTo(0, -.12); ar.lineTo(-.34, .3); ar.closePath(); this.arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(ar).rotateX(Math.PI / 2).translate(0, .03, 0), new THREE.MeshBasicMaterial({ color: 0xdff1fb, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }), 16); this.arrows.frustumCulled = false; sc.add(this.arrows);
    this.voegel = new Voegel(sc, { trupps: 4, je: 9, himmel: 15 }); this.dv = new DriveView(this); this.flash = new THREE.PointLight(0xffd090, 0, 14, 1.6); sc.add(this.flash); this.hide = [...this.city.userData.grounds, this.arrows, this.dv.cock, this.dv.goal];
  }
  // Wer mitfährt: du, die Schutzperson und das Team. Figuren früherer Fahrten gehen
  besetze(ids) { for (const r of this.fin) r.root.removeFromParent(); this.fin = ids.map(id => { const r = new Rig(id); r.root.visible = false; this.scene.add(r.root); return r; }); }
  // Tauben auf Gehwegen und im Park, Möwen über dem Fluss. Autos scheuchen sie auf
  vogelFrame(sim, dt) {
    const W = this.voegel, tag = !this.mood.night && !this.mood.rain; if (!tag) return void W.ort(null); const m = sim.me, frei = (x, z) => groundY(x, z) > .1 && x > -9 && x < 700 && z > -11 && z < 371 && !SOLID.some(r => x > r[0] - .4 && x < r[2] + .4 && z > r[1] - .4 && z < r[3] + .4) && !TREES.some(t => Math.hypot(t[0] - x, t[1] - z) < 1);
    W.ort('fahrt', { frei, hoehe: () => .14, eng: 1.1, nah: 22, fern: 34, weit: 110, moewe: 1, hz: -34 }); W.o.vorn = m.yaw; W.frame(dt, m, sim.cars.filter(c => !c.dead && Math.hypot(c.x - m.x, c.z - m.z) < 110 && (c === m || Math.abs(c.f || 0) > 9)).map(c => ({ x: c.x, z: c.z, r: c === m ? clamp(Math.abs(m.f) * .9, 3, 12) : 4.6 })), null);
  }
  // Schatten folgen dem Wagen, auf Texel gerastet, damit Kanten nicht flimmern
  fitShadow() { const c = this.sun.shadow.camera, s = 74; Object.assign(c, { left: -s, right: s, top: s * .62, bottom: -s * .62, near: 1, far: 300 }); c.updateProjectionMatrix(); this.aspect = 1 / .62; this.sd = this.sun.position.clone().normalize(); this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .04; }
  sunAt(x, z) { const l = this.sun, m = new THREE.Matrix4().lookAt(this.sd, new V3(), new V3(0, 1, 0)), i = m.clone().invert(), p = new V3(x, 0, z).applyMatrix4(i), g = 148 / l.shadow.mapSize.x; p.x = Math.round(p.x / g) * g; p.y = Math.round(p.y / g) * g; p.applyMatrix4(m); l.target.position.copy(p); l.position.copy(p).addScaledVector(this.sd, 150); }
  sprite(x, y, z, s, hex, life, o = {}) { if (this.fx.length > 90) return; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: hex, transparent: true, opacity: o.a ?? .8, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.set(x, y, z); m.scale.setScalar(s); this.scene.add(m); this.fx.push({ m, t: 0, life, v: o.v || new V3(), g: o.g || 0, grow: o.grow || 0, a: o.a ?? .8 }); }
  event(e, sim) { this.dv.event(e, sim); }
  frame(sim, dt, view) { this.crowd.dt = dt; for (const t of this.city.userData.far) t.visible = Math.hypot(t.boundingSphere.center.x - sim.me.x, t.boundingSphere.center.z - sim.me.z) < 190; this.dv.frame(sim, dt, view); }
  finish(dt, view, hp, alarm) {
    for (const f of this.fx) { f.t += dt; const k = f.t / f.life; if (k >= 1) { this.scene.remove(f.m); f.m.material.dispose(); if (f.m.isLine) f.m.geometry.dispose(); f.dead = 1; continue; } f.v.y -= f.g * dt; f.m.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 2.5); if (f.grow) f.m.scale.addScalar(f.grow * dt); f.m.material.opacity = f.a * (1 - k); } this.fx = this.fx.filter(f => !f.dead); this.flash.intensity = Math.max(0, this.flash.intensity - dt * 320);
    this.shock = Math.max(0, (this.shock || 0) - dt * .9); this.hurt = Math.max(this.shock, clamp(1 - hp / 45, 0, 1) * (.45 + .15 * Math.sin(this.time * 5))); this.fade = view.fade || 0; this.render(dt, this.hide);
  }
}
