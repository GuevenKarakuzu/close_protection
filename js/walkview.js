// Ansicht der Laufphase: Figuren an die Simulation binden, Kamera (Schulter oder Ego), Partikel.
import * as THREE from 'three';
import { Stage } from './stage.js'; import { buildTown } from './town.js'; import { Rig, MODELS, wardrobe, loadActors } from './actors.js'; import { texturesReady } from './assets.js';
import { CARS, clamp, angDiff, yawTo, dist } from './world.js'; import { carGeo } from './cars.js';
const V = THREE.Vector3, damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt)), T = new V(), U = new V();

const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // Ego-Ansicht oder Kamera an der Wand: Figur unsichtbar, Schatten bleibt

export class WalkView {
  constructor(canvas, quality) { this.stage = new Stage(canvas, quality); this.rigs = new Map(); this.yaw = Math.PI / 2; this.pitch = -.06; this.mode = 'schulter'; this.pv = new V(); this.cd = 2.7; this.shake = 0; this.fov = 62; this.side = 1; this.off = .5; this.steps = []; }
  async load(props, nav) {
    this.nav = nav; const [, town] = await Promise.all([this.stage.sky(), buildTown(props), loadActors()]); this.town = town; this.stage.scene.add(town); this.hide = [...town.userData.grounds, ...(town.userData.tiny || [])]; this.car(); this.dust(); this.extras(props); await texturesReady();
  }
  get scene() { return this.stage.scene; } get cam() { return this.stage.cam; }
  car() { const { body, rest } = carGeo(), g = new THREE.Group(), p = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: .28, metalness: .5, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.3 }), d = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .3 }); for (const [k, m] of [[body, p], [rest, d]]) { const o = new THREE.Mesh(k, m); o.castShadow = o.receiveShadow = true; g.add(o); } this.wagon = g; this.scene.add(g);
    this.hz = [-1, 1].flatMap(s => [-1, 1].map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(.16, .06, .05), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.4, .4) })); m.position.set(s * .62, z < 0 ? .72 : .84, z * 2.45); g.add(m); return m; })); }
  dust() { const N = 700, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new V() }, h: { value: 700 } }, vertexShader: 'uniform float t,h;uniform vec3 c;varying float a;void main(){vec3 b=vec3(16.,6.,16.);vec3 p=position*b+vec3(sin(t*.3+position.y*40.)*.5+t*.12,sin(t*.4+position.x*50.)*.3-t*.03,cos(t*.25+position.x*30.)*.5);p=mod(p-c+b*.5,b)+c-b*.5;p.y=max(p.y,.1);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(4.,h*.006/max(.4,-m.z));a=smoothstep(8.,2.,-m.z)*(.5+.5*sin(t*1.5+position.z*90.));}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.72,.42)*smoothstep(.5,.1,d)*a*.55,1.);}' })); this.motes.frustumCulled = false; this.scene.add(this.motes); this.hide.push(this.motes); }
  // Feste Szenen: Café-Gäste, Gespräche, Telefonate, Fotos am Brunnen
  extras(props) {
    const E = this.fixed = [], add = (id, x, z, yaw, act) => { const [k, v] = wardrobe.take(id), r = new Rig(k, .97 + E.length * 7 % 10 / 150, v); r.place(x, z, yaw); this.scene.add(r.root); E.push({ rig: r, x, z, act, yaw }); }; const pick = () => null;
    props.filter(p => p.type === 'table').forEach((p, i) => { const yw = p.umb ? 0 : .5; for (const s of [-1, 1]) if ((i * 2 + (s > 0)) % 3) { const q = .56, x = p.x + Math.sin(yw) * s * q, z = p.z + Math.cos(yw) * s * q; add(pick(), x, z, yawTo(p.x - x, p.z - z), '_sit_chair_idle_neutral_01'); } });
    for (const [x, z, k] of [[19.6, 8.7, 2], [-10.5, 9.2, 3], [-24, 1.9, 2], [48.5, -15, 3], [40, 2.2, 2], [-34.2, 21, 2]]) for (let j = 0; j < k; j++) { const a = j / k * 6.28 + x, r = .58; add(pick(), x + Math.sin(a) * r, z + Math.cos(a) * r, yawTo(-Math.sin(a), -Math.cos(a)), j ? '_idle_neutral_01' : '_gestic_talk_neutral_01'); }
    add('Male_Adult_05', 5.4, 1.25, Math.PI, 'm_cell_phone_talk_01'); add('Female_Adult_14', 59.3, -15.4, yawTo(4.7, -3.6), 'f_take_picture'); add('Male_Adult_08', 64.8, -13.6, 0, 'm_take_picture'); add('Male_Adult_03', -17, 10.6, 0, 'm_cell_phone_textmessage'); add('Business_Male_04', 29.6, -1.4, 2.6, 'm_cell_phone_talk_01');
  }
  reset(sim) { for (const r of this.rigs.values()) { this.scene.remove(r.root); wardrobe.drop(r); } this.rigs.clear(); const c = CARS[sim.car]; this.wagon.position.set(c.x, -.06, c.z); this.wagon.rotation.y = c.rot; this.pv.set(sim.player.x, 0, sim.player.z); this.stage.fade = 1; this.nPlayer = null; }
  rig(e) { let r = this.rigs.get(e.id); if (r) return r; const [id, v] = e.role === 'player' ? [MODELS.player] : e.role === 'vip' ? [MODELS.vip] : e.role === 'ally' ? [MODELS.ally] : e.role === 'foe' ? [MODELS.foes[e.n % MODELS.foes.length]] : wardrobe.take(); r = new Rig(id, e.role === 'player' ? 1.03 : .97 + (e.id * 37 % 10) / 130, v); this.rigs.set(e.id, r); this.scene.add(r.root); r.ay = e.yaw; return r; }

  frame(sim, dt, o) {
    const st = this.stage, p = sim.player, v = sim.vip, cam = this.cam, th = sim.near(), slow = sim.free > 0 ? .15 : 1; sim.free = Math.max(0, (sim.free || 0) - dt); const seen = new Set(), title = o.title; T.setFromMatrixPosition(cam.matrixWorld); const cy = Math.cos(cam.rotation.y), sy = Math.sin(cam.rotation.y);
    for (const e of sim.ents) {
      seen.add(e.id); const r = this.rig(e), d = Math.hypot(e.x - T.x, e.z - T.z), dy = angDiff(e.yaw, r.ay); r.ay = e.yaw; r.place(e.x, e.z, e.yaw); r.root.visible = d < 95; if (!r.root.visible) continue; const behind = d > 7 && ((e.x - T.x) * -sy + (e.z - T.z) * -cy) < -3;
      if (e.stag > 0) { r.leanF = damp(r.leanF, e.role === 'foe' ? -.55 : -.25, 16, dt); } else { r.leanF = damp(r.leanF, clamp(e.spd - 2.6, 0, 3) * .045, 8, dt); } r.lean = damp(r.lean, clamp(dy / Math.max(dt, .004) * Math.min(1, e.spd / 4) * -.035, -.16, .16), 7, dt);
      const main = e.role !== 'civ', sp = e.stag > 0 ? 0 : e.spd; r.update(dt * slow, { speed: sp, back: e.back, crouch: e.crouch, near: main || d < 16, look: e === p ? (th ? { x: th.x, y: 1.5, z: th.z } : dist(p, v) < 6 && p.spd < .2 ? { x: v.x, y: 1.5, z: v.z } : null) : e.look && { x: e.look.x, y: 1.55, z: e.look.z }, lod: behind ? 4 : d > 45 ? 3 : d > 24 ? 2 : 0 });
      // Hände: Stoß, Griff, Decken
      const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), rx = -fz, rz = fx, hand = (s, f, side, h, w) => r.reach(s, U.set(e.x + fx * f + rx * side, h, e.z + fz * f + rz * side), w);
      if (e === p) { const s = p.strike > 0 ? p.strike / .46 : 0, w = s ? (s > .7 ? (1 - s) / .3 * .5 : s > .45 ? 1 : s / .45) : 0, f = s > .7 ? .22 : .68; r.arm[0] = damp(r.arm[0], w, 26, dt); if (r.arm[0] > .02) { hand('R', f, .13, 1.34, r.arm[0]); hand('L', f, -.13, 1.34, r.arm[0]); } r.arm[1] = damp(r.arm[1], sim.shield ? 1 : 0, 10, dt); if (r.arm[1] > .02) { hand('R', .42, .42, 1.32, r.arm[1]); hand('L', .42, -.42, 1.32, r.arm[1]); }
        const head = !title && (o.fp || this.cd < .95), all = !title && !o.fp && this.cd < .95; if (!r.meshes) { r.meshes = []; r.root.traverse(q => q.isMesh && r.meshes.push(q)); } for (const m of r.meshes) { m.userData.mat ??= m.material; m.material = all || head && r.headMeshes.includes(m) ? GHOST : m.userData.mat; } }
      if (e.role === 'ally') { const s = e.strike > 0 ? e.strike / .46 : 0; r.arm[0] = damp(r.arm[0], s ? 1 : 0, s ? 22 : 9, dt); if (r.arm[0] > .02) { hand('R', .66, .12, 1.32, r.arm[0]); hand('L', .66, -.12, 1.32, r.arm[0]); } }
      if (e.role === 'foe') { r.arm[0] = damp(r.arm[0], e.grab && e.state === 'rush' && !e.stag ? 1 : 0, 10, dt); if (r.arm[0] > .02) { hand('R', .6, .14, 1.36, r.arm[0]); hand('L', .6, -.14, 1.3, r.arm[0]); } }
      if (e === p || e === v) { const q = Math.floor(r.ph * 2); if (r.sp !== q && e.spd > .4) this.steps.push({ x: e.x, z: e.z, v: e === p ? e.spd : e.spd * .35, vip: e === v }); r.sp = q; }
    }
    for (const [id, r] of this.rigs) if (!seen.has(id)) { this.scene.remove(r.root); wardrobe.drop(r); this.rigs.delete(id); }
    for (const f of this.fixed) { const d = Math.hypot(f.x - T.x, f.z - T.z), r = f.rig; r.root.visible = d < 90; if (!r.root.visible) continue; r.update(dt, { speed: 0, act: f.act, near: d < 14, lod: d > 40 ? 4 : d > 20 ? 2 : 0, look: d < 9 && !/phone|picture/.test(f.act) && dist(f, v) < 5 ? { x: v.x, y: 1.55, z: v.z } : null }); }
    if (this.hz) { const on = Math.sin(st.t * 7) > 0; for (const h of this.hz) h.visible = on; }
    title ? this.titleCam(sim, dt) : this.camera(sim, dt, o); this.motes.material.uniforms.t.value = st.t; this.motes.material.uniforms.c.value.copy(cam.position); this.motes.material.uniforms.h.value = st.H;
    st.danger = damp(st.danger, th ? clamp(1.25 - dist(th, v) / 11, .2, 1) : 0, 5, dt); if (th) { const a = angDiff(yawTo(th.x - p.x, th.z - p.z), this.yaw); st.dir.set(-Math.sin(a), Math.cos(a) * .6); } st.hurt = Math.max(0, st.hurt - dt * 1.3); st.fade = damp(st.fade, o.black ? 1 : 0, 3, dt); st.render(dt, this.hide);
  }
  solid(x, z) { for (const r of this.nav.near(x, z)) if ((r.block || r.tall) && x > r.x0 - .22 && x < r.x1 + .22 && z > r.z0 - .22 && z < r.z1 + .22) return true; return false; }
  camera(sim, dt, o) {
    const p = sim.player, cam = this.cam; this.shake = Math.max(0, this.shake - dt * 2.4); const sh = this.shake * this.shake; cam.rotation.order = 'YXZ'; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    if (o.fp) { const r = this.rig(p), b = r.b('Bip01_Head'); T.setFromMatrixPosition(b.matrixWorld); this.hy = damp(this.hy ?? T.y, T.y, 14, dt); cam.position.set(p.x - s * .13, clamp(this.hy + .07, 1.2, 1.8), p.z - c * .13); this.pv.set(p.x, 0, p.z); }
    else { // Federarm über der Schulter, weicht Wänden aus
      const lag = 20; this.pv.x = damp(this.pv.x, p.x, lag, dt); this.pv.z = damp(this.pv.z, p.z, lag, dt); const lead = clamp(p.spd / 5.5, 0, 1), want = sim.shield ? 3.3 : 2.45 + lead * .75, hx = this.pv.x, hz = this.pv.z, py = 1.56 - (sim.shield ? .1 : 0);
      let so = .52 * this.side; const rx = c, rz = -s; while (Math.abs(so) > .04 && this.solid(hx + rx * so, hz + rz * so)) so *= .7; this.off = damp(this.off, so, 9, dt); const bx = hx + rx * this.off, bz = hz + rz * this.off; let d = want; const dx = s * cp, dz = c * cp, dyy = -sp; for (let t = .3; t <= want; t += .12) if (this.solid(bx + dx * t, bz + dz * t)) { d = Math.max(.35, t - .16); break; } if (dyy < 0) d = Math.min(d, Math.max(.5, (py - .3) / -dyy)); this.cd = d < this.cd ? damp(this.cd, d, 28, dt) : damp(this.cd, d, 4, dt); cam.position.set(bx + dx * this.cd, py + dyy * this.cd, bz + dz * this.cd);
    }
    cam.rotation.set(this.pitch + (Math.random() - .5) * sh * .03, this.yaw + (Math.random() - .5) * sh * .03, (Math.random() - .5) * sh * .02); const f = this.fov + (o.fp ? 8 : 0) + (p.sprint && p.spd > 4 ? 8 : 0) - (sim.shield ? 3 : 0); if (Math.abs(cam.fov - f) > .05) { cam.fov = damp(cam.fov, f, 6, dt); cam.updateProjectionMatrix(); }
  }
  titleCam(sim, dt) { const p = sim.player, t = this.stage.t * .16, wide = innerWidth > 900, a = 2.45 + Math.sin(t) * .1; this.cam.rotation.order = 'YXZ'; this.cam.position.set(p.x + 1 + Math.sin(a) * -3.1, 1.5 + Math.sin(t * .7) * .05, p.z + Math.cos(a) * -3.1); this.cam.lookAt(p.x + (wide ? .9 : .5), 1.38, p.z + (wide ? -1.5 : 0)); if (this.cam.fov !== 46) { this.cam.fov = 46; this.cam.updateProjectionMatrix(); } this.pv.set(p.x, 0, p.z); }
}
