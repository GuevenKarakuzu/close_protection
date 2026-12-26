// Figuren: Rocketbox-Körper, Mocap-Clips, eigener Pose-Mischer, Arm-IK und Blickführung.
import * as THREE from 'three';
import { clone } from '../vendor/addons/utils/SkeletonUtils.js';
import { tex, bytes, loadGlb } from './assets.js';
import { clamp, angDiff } from './world.js';

const V = THREE.Vector3, Q = THREE.Quaternion, ID = new Q();
export const MODELS = {
  player: 'Business_Male_01', vip: 'Business_Female_02',
  ally: 'Business_Female_01', vips: ['Business_Female_02', 'Sports_Male_04', 'Female_Adult_13'],
  // Gegner tragen Modelle, die nie als Passanten vorkommen. Je Einsatz erscheint jedes höchstens einmal.
  foes: ['Male_Adult_10', 'Male_Adult_07', 'Male_Adult_18', 'Male_Adult_06', 'Male_Adult_11', 'Male_Adult_20'],
  crowd: ['Female_Adult_01', 'Male_Adult_13', 'Male_Adult_05', 'Female_Adult_15', 'Male_Adult_16', 'Female_Adult_09', 'Business_Male_02', 'Female_Adult_17', 'Male_Adult_04', 'Female_Adult_02', 'Male_Adult_08', 'Female_Adult_06', 'Male_Adult_17', 'Female_Adult_14', 'Business_Male_07', 'Female_Adult_08', 'Male_Adult_02', 'Business_Female_03', 'Male_Adult_12', 'Female_Adult_11', 'Male_Adult_01', 'Female_Adult_04', 'Business_Male_04', 'Female_Adult_05', 'Female_Adult_07', 'Male_Adult_14', 'Business_Male_06', 'Male_Adult_03'],
};
let LIB = null; const proto = {}, dresses = {};
// Kleiderschrank: verteilt Passanten gleichmäßig. Muss ein Modell doppelt ran, bekommt es andere Kleiderfarben.
const TINTS = [0x8fa6c8, 0xc98f7a, 0x9db58a, 0xd8c08a, 0x8a8f98, 0xb08fb8, 0x7fb0ad, 0xd9a0a0];
export const wardrobe = {
  used: {}, worn: null, take(id) { const n = k => this.used[k]?.size || 0; if (!id) { const C = MODELS.crowd.filter(k => k !== this.worn), m = Math.min(...C.map(n)), L = C.filter(k => n(k) === m); id = L[Math.random() * L.length | 0]; } const S = this.used[id] ??= new Set(); let v = 0; while (S.has(v)) v++; S.add(v); return [id, v]; },
  drop(r) { if (r.civ) this.used[r.id]?.delete(r.v); },
};
function dress(id, v, base, hex) { // Farbe nur auf Stoff, Hauttöne bleiben
  const k = id + v + (hex || ''); if (dresses[k]) return dresses[k]; const m = base.clone(), tint = { value: new THREE.Color(hex ?? TINTS[(v * 3 + MODELS.crowd.indexOf(id)) % TINTS.length]).multiplyScalar(1.25) }; m.onBeforeCompile = s => { s.uniforms.uTint = tint; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 q=sqrt(diffuseColor.rgb); float sk=smoothstep(.10,.18,q.r-q.b)*smoothstep(.02,.06,q.r-q.g)*smoothstep(-.02,.03,q.g-q.b)*smoothstep(.62,.45,q.r-q.b)*smoothstep(.25,.4,q.r); diffuseColor.rgb*=mix(uTint,vec3(1.),sk); }`); }; m.customProgramCacheKey = () => 'dress'; return dresses[k] = m;
}

export async function loadActors() {
  const [meta, bin] = await Promise.all([bytes('assets/chars/anim.json').then(b => JSON.parse(new TextDecoder().decode(b))), bytes('assets/chars/anim.bin')]);
  const nb = meta.bones.length, clips = {};
  for (const c of meta.clips) clips[c.name] = { ...c, loco: c.speed > 0, pos: new Float32Array(bin, c.p, c.n * 3), rot: new Int16Array(bin, c.q, c.n * nb * 4), phase: 0 };
  LIB = { bones: meta.bones.map(b => THREE.PropertyBinding.sanitizeNodeName(b)), nb, clips }; UPPER = meta.bones.map(n => /Spine|Neck|Head|Clavicle|Arm|Hand|Finger/.test(n));
  const load = LIB.load = async id => {
    if (proto[id]) return;
    const s = await loadGlb(`assets/chars/${id}.glb`), T = (k, c) => { const t = tex(`assets/chars/${id}_${k}.webp`, c); t.flipY = false; return t; };
    const M = {
      body: () => new THREE.MeshStandardMaterial({ map: T('body_color', true), normalMap: T('body_normal'), roughness: .82, envMapIntensity: .9 }),
      head: () => new THREE.MeshPhysicalMaterial({ map: T('head_color', true), normalMap: T('head_normal'), roughness: .56, sheen: .15, sheenRoughness: .6, sheenColor: new THREE.Color(.5, .2, .14), specularIntensity: .7 }),
      opacity: () => new THREE.MeshStandardMaterial({ map: T('opacity_color', true), alphaTest: .42, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    };
    const made = {}, drop = []; s.traverse(o => { if (!o.isMesh) return; const k = Object.keys(M).find(k => o.material.name.includes(k)) || 'body'; if (k !== 'body' && BODY.has(id)) return drop.push(o); o.material = made[k] ??= M[k](); o.userData.part = k; o.castShadow = o.receiveShadow = true; }); for (const o of drop) o.removeFromParent();
    proto[id] = s;
  }; await Promise.all([...new Set([MODELS.player, ...MODELS.vips, MODELS.ally, ...MODELS.foes, ...MODELS.crowd])].map(load));
  // Schrittphase angleichen: Bei Phase 0 steht der linke Fuß am weitesten vorn
  const r = new Rig(MODELS.player), foot = r.b('Bip01_L_Foot'), p = new V();
  for (const c of Object.values(clips)) if (c.loco) { let best = -9; for (let i = 0; i < 40; i++) { r.write([[c, i / 40 * c.dur, 1]]); r.root.updateMatrixWorld(true); p.setFromMatrixPosition(foot.matrixWorld); if (-p.z > best) { best = -p.z; c.phase = i / 40; } } }
  return LIB;
}

// Der Kopf ist für einen Hemdkragen gebaut. Unter offenem Ausschnitt schließt ein Hals im Hautton die Lücke
function neck(s, heads, bone) {
  s.updateMatrixWorld(true); const h = heads.find(o => o.userData.part === 'head'), G = h.geometry, v = new V(), A = new V().setFromMatrixPosition(bone.matrixWorld), B = new V(); s.traverse(o => { if (o.name === 'Bip01_Head') B.setFromMatrixPosition(o.matrixWorld); }); let lo = 1e9, li = 0; for (let i = 0; i < G.attributes.position.count; i++) { h.getVertexPosition(i, v).applyMatrix4(h.matrixWorld); if (v.y < lo) { lo = v.y; li = i; } }
  const ax = B.clone().sub(A), L = ax.length(), g = new THREE.LatheGeometry([[.066, -.05], [.064, -.035], [.0605, -.01], [.0565, .03], [.054, L * .75]].map(q => new THREE.Vector2(...q)), 28); g.applyQuaternion(new Q().setFromUnitVectors(UP, ax.normalize())).translate(A.x, A.y, A.z); const uv = g.attributes.uv, N = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, N.getX(li), N.getY(li));
  const m = h.material.clone(); m.normalMap = null; m.side = THREE.DoubleSide; const o = new THREE.Mesh(g.applyMatrix4(bone.matrixWorld.clone().invert()), m); o.userData.part = 'neck'; o.receiveShadow = true; bone.add(o);
}
// Spielfigur einkleiden: Kleidung vom einen Modell, Kopf immer vom eigenen
const BODY = new Set(['Business_Male_03', 'Business_Male_05']);
export async function outfit(kit) {
  const id = 'Spieler_' + kit.body; if (proto[id]) return id; await LIB.load(kit.body); const s = clone(proto[kit.body]), me = clone(proto[MODELS.player]), map = {}, off = [], add = []; if (kit.body !== MODELS.player) {
    s.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) map[o.name] = o; if (o.isMesh && o.userData.part !== 'body') off.push(o); else if (o.isMesh && kit.cloth) o.material = dress(kit.body, 0, o.material, kit.cloth); }); me.updateMatrixWorld(true); me.traverse(o => { if (o.isSkinnedMesh && o.userData.part !== 'body') add.push(o); });
    for (const o of off) o.removeFromParent(); for (const o of add) { o.removeFromParent(); s.add(o); o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => map[b.name] || map.Bip01_Head), o.skeleton.boneInverses), o.bindMatrix); }
    if (kit.open) { neck(s, add, map.Bip01_Neck); s.traverse(o => { if (o.isMesh && o.userData.part === 'body') { const q = o.material; o.material = q.clone(); o.material.onBeforeCompile = q.onBeforeCompile; o.material.customProgramCacheKey = q.customProgramCacheKey; o.material.side = THREE.DoubleSide; } }); }
  } proto[id] = s; return id;
}
const T0 = .6; // Überblendung am Schleifenende langer Clips
const acc = new Float32Array(64 * 4), pos = new Float32Array(3);
let UPPER = []; // Knochen des Oberkörpers: Kampfhaltung läuft auch im Gehen
function addFrame(c, t, w, wd = w) {
  const nb = LIB.nb, f = clamp(t / c.dur, 0, 1) * (c.n - 1), i = Math.min(c.n - 2, f | 0), k = f - i, R = c.rot, a = i * nb * 4, b = a + nb * 4;
  for (let j = 0; j < nb * 4; j += 4) {
    const W0 = UPPER[j >> 2] ? w : wd; if (W0 < .002) continue; const wa = W0 * (1 - k) / 32767, wb = W0 * k / 32767; let x = R[a + j], y = R[a + j + 1], z = R[a + j + 2], q = R[a + j + 3]; const X = R[b + j], Y = R[b + j + 1], Z = R[b + j + 2], W = R[b + j + 3], s = x * X + y * Y + z * Z + q * W < 0 ? -wb : wb;
    x = x * wa + X * s; y = y * wa + Y * s; z = z * wa + Z * s; q = q * wa + W * s;
    const g = acc[j] * x + acc[j + 1] * y + acc[j + 2] * z + acc[j + 3] * q < 0 ? -1 : 1; acc[j] += x * g; acc[j + 1] += y * g; acc[j + 2] += z * g; acc[j + 3] += q * g;
  }
  for (let j = 0; j < 3; j++) pos[j] += wd * (c.pos[i * 3 + j] * (1 - k) + c.pos[i * 3 + 3 + j] * k);
}
function addClip(c, t, w, wd = w) {
  if (w < .004 && wd < .004) return; if (c.loco) return addFrame(c, ((t % c.dur) + c.dur) % c.dur, w, wd); if (c.once) return addFrame(c, t, w, wd);
  const L = c.dur - T0, u = t % L, over = u - (L - T0); if (over > 0) { const k = over / T0; addFrame(c, u + T0, w * (1 - k), wd * (1 - k)); addFrame(c, over, w * k, wd * k); } else addFrame(c, u + T0, w, wd);
}
const q1 = new Q(), q2 = new Q(), q3 = new Q(), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), UP = new V(0, 1, 0);
const damp = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
const LOCO = { m: ['m_idle_neutral_01', 'm_walk_neutral', 'm_run_neutral_01', 'm_run_fast_01'], f: ['f_idle_neutral_01', 'f_walk_neutral', 'f_run_neutral_01', 'm_run_fast_01'] };

const h1 = new V(), PHONE = new THREE.BoxGeometry(.074, .152, .009), PHONEM = [0x101114, 0x101114, 0x101114, 0x101114, 0x0b1a2a, 0x2a2d33].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: .25, metalness: .4, ...(i === 4 ? { emissive: 0x8fc0e8, emissiveIntensity: .55 } : {}) }));
export class Rig {
  constructor(id, scale = 1, v = -1) {
    this.id = id; this.v = v; this.civ = v >= 0; this.f = id.includes('Female'); this.root = new THREE.Group(); this.body = clone(proto[id]); this.body.rotation.y = Math.PI; this.root.add(this.body); this.root.scale.setScalar(scale);
    this.map = {}; this.body.traverse(o => { if (o.isBone || o.name.startsWith('Bip01')) this.map[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; if (o.userData.part !== 'body') (this.headMeshes ??= []).push(o); } else if (o.userData.part === 'neck') (this.headMeshes ??= []).push(o); });
    if (v > 0) this.body.traverse(o => { if (o.isMesh && o.userData.part === 'body') o.material = dress(id, v, o.material); });
    this.list = LIB.bones.map(n => this.map[n]); this.hip = this.list[LIB.bones.indexOf('Bip01')]; this.k = this.hip.position.y / .898;
    this.t = Math.random() * 20; this.ph = Math.random(); this.w = [1, 0, 0, 0]; this.act = null; this.aw = 0; this.look = null; this.ly = 0; this.lp = 0; this.lean = 0; this.leanF = 0; this.arm = [0, 0]; this.crouch = 0; this.skip = 0; this.sw = 0; this.gw = 0; this.sh = null; this.jolt = 0; this.js = 1;
  }
  b(n) { return this.map[n]; }
  write(list) {
    acc.fill(0); pos.fill(0); for (const [cl, t, w, wd] of list) addClip(cl, t, w, wd);
    for (let i = 0; i < LIB.nb; i++) { const o = this.list[i]; if (!o) continue; const j = i * 4, l = 1 / (Math.hypot(acc[j], acc[j + 1], acc[j + 2], acc[j + 3]) || 1); o.quaternion.set(acc[j] * l, acc[j + 1] * l, acc[j + 2] * l, acc[j + 3] * l); }
    this.hip.position.set(pos[0] * this.k, pos[1] * this.k, pos[2] * this.k);
  }
  // s: { speed, back, act (Clipname), crouch 0..1, look {x,y,z}, near }
  update(dt, s) {
    const C = LIB.clips, L = LOCO[this.f ? 'f' : 'm'].map(n => C[n]), sp = Math.max(0, s.speed), V0 = [0, 1.35, 2.85, 5.6]; this.t += dt;
    const g = [0, 0, 0, 0]; if (sp < .08) g[0] = 1; else if (sp < .7) { g[1] = clamp(sp / .7, 0, 1); g[0] = 1 - g[1]; } else if (sp <= V0[1] * 1.35) g[1] = 1; else if (sp <= V0[2]) { g[2] = (sp - V0[1] * 1.35) / (V0[2] - V0[1] * 1.35); g[1] = 1 - g[2]; } else { g[3] = clamp((sp - V0[2]) / (V0[3] - V0[2]), 0, 1); g[2] = 1 - g[3]; }
    let rate = 0, wl = 0; for (let i = 0; i < 4; i++) { this.w[i] = damp(this.w[i], g[i], 11, dt); if (i) { rate += this.w[i] * (sp / Math.max(.4, L[i].speed)) / L[i].dur; wl += this.w[i]; } }
    if (wl > .02) { this.ph += clamp(rate / wl, .35, 2.4) * dt * (s.back ? -1 : 1); this.ph -= Math.floor(this.ph); }
    const want = s.act && /take_picture/.test(s.act) ? '_idle_neutral_01' : s.act, actClip = want && C[(this.f ? 'f' : 'm') + want] || want && C[want]; if (actClip && actClip !== this.act) { if (this.aw < .05 || !this.act) this.act = actClip; else this.aw = damp(this.aw, 0, 12, dt); }
    this.aw = damp(this.aw, actClip && actClip === this.act ? 1 : 0, 7, dt); if (!actClip && this.aw < .01) this.act = null; this.crouch = damp(this.crouch, s.crouch || 0, 9, dt);
    if (s.shot) { this.sh = s.shot; this.sf = s.shot.full; } this.sw = damp(this.sw, s.shot ? 1 : 0, s.shot ? 26 : 10, dt); this.gw = damp(this.gw, s.guard ? 1 : 0, 9, dt); this.jolt *= Math.exp(-9 * dt);
    if (s.lod && (this.skip = (this.skip + 1) % s.lod)) return;
    const list = []; let base = (1 - this.crouch) * (1 - this.aw); for (let i = 0; i < 4; i++) list.push([L[i], i ? (this.ph + L[i].phase) * L[i].dur : this.t, this.w[i] * base]);
    if (this.act) list.push([this.act, this.t, this.aw * (1 - this.crouch)]); if (this.crouch > .01) list.push([C[(this.f ? 'f' : 'm') + '_crouch_idle'], this.t, this.crouch]);
    // Kampf: Schlag und Deckung oben immer, unten nur im Stand. Stürze übernehmen den ganzen Körper
    if (this.sw > .01 || this.gw > .01) {
      const still = 1 - clamp(sp / .7, 0, 1), sD = this.sf ? 1 : still, gU = this.gw * (1 - this.sw), gD = this.gw * still * (1 - this.sw * sD); for (const q of list) { q[3] = q[2] * (1 - this.gw * still) * (1 - this.sw * sD); q[2] *= (1 - this.gw) * (1 - this.sw); }
      const G = C.c_guard, u = (this.t * .55 % 2 + 2) % 2; list.push([G, G.dur * (u > 1 ? 2 - u : u), gU, gD]); if (this.sh) list.push([C['c_' + this.sh.k], this.sh.t, this.sw, this.sw * sD]);
    }
    this.write(list); this.body.position.y = 0;
    const pic = s.act && /take_picture/.test(s.act), tel = s.act && /cell_phone/.test(s.act); this.pw = damp(this.pw || 0, pic ? 1 : 0, 8, dt); const hold = this.pw > .02 || tel; if (this.phone) this.phone.visible = hold; if (!s.near && !hold) return;
    this.root.updateMatrixWorld(true);
    // Neigung des Oberkörpers (Beschleunigen, Kurven, Taumeln)
    if (Math.abs(this.lean) + Math.abs(this.leanF) > .01) { this.bend('Bip01_Spine', this.leanF, this.lean); }
    // Rennen: Brust aufrichten, Schultern senken, Blick geradeaus statt Buckel
    const run = (this.w[2] + this.w[3]) * (1 - this.aw) * (1 - this.crouch) * (1 - this.sw); if (run > .03) { this.bend('Bip01_Spine', -.02 * run, 0); this.bend('Bip01_Spine1', -.08 * run, 0); this.bend('Bip01_Spine2', -.07 * run, 0); this.bend('Bip01_L_Clavicle', 0, -.2 * run); this.bend('Bip01_R_Clavicle', 0, .2 * run); this.bend('Bip01_Neck', -.1 * run, 0); this.bend('Bip01_Head', .1 * run, 0); }
    // Treffer: Kopf und Brust schnellen kurz zurück
    if (this.jolt > .02) { const j = Math.sin(Math.min(1, (1 - this.jolt) * 5) * Math.PI / 2) * this.jolt; this.bend('Bip01_Spine1', -.34 * j, .1 * j * this.js); this.turn('Bip01_Spine2', .3 * j * this.js, 0); this.turn('Bip01_Neck', .45 * j * this.js, .4 * j); }
    // Blick
    let ty = 0, tp = 0; if (s.look) { const h = this.b('Bip01_Head'); a.setFromMatrixPosition(h.matrixWorld); const dx = s.look.x - a.x, dy = s.look.y - a.y, dz = s.look.z - a.z; ty = angDiff(Math.atan2(-dx, -dz), this.root.rotation.y); if (Math.abs(ty) > 1.75) ty = 0; else { ty = clamp(ty, -1.15, 1.15); tp = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.6, .5); } }
    this.ly = damp(this.ly, ty, 6, dt); this.lp = damp(this.lp, tp, 6, dt);
    if (Math.abs(this.ly) + Math.abs(this.lp) > .02) { this.turn('Bip01_Spine2', this.ly * .22, 0); this.turn('Bip01_Neck', this.ly * .33, this.lp * .4); this.turn('Bip01_Head', this.ly * .45, this.lp * .6); }
    if (hold) this.holdPhone(tel);
  }
  // Smartphone: beim Foto hochkant vor dem Gesicht, sonst in der Hand der Bewegung
  holdPhone(tel) {
    const y = this.root.rotation.y, fx = -Math.sin(y), fz = -Math.cos(y), P = this.root.position, k = this.k * this.root.scale.x, at = (f, side, h, o) => o.set(P.x + fx * f - fz * side, P.y + h * k, P.z + fz * f + fx * side); if (!this.phone) { this.phone = new THREE.Mesh(PHONE, PHONEM); this.phone.castShadow = true; this.root.add(this.phone); this.phone.scale.setScalar(1 / this.root.scale.x); }
    if (!tel) { this.reach('R', at(.36, .055, 1.44, h1), this.pw, .5); this.reach('L', at(.35, -.06, 1.42, h1), this.pw * .96, .5); at(.43, 0, 1.52, h1); this.phone.visible = this.pw > .55; this.phone.rotation.set(-.08, 0, 0); }
    else { const L = this.b('Bip01_L_Hand'), R = this.b('Bip01_R_Hand'), H = (a.setFromMatrixPosition(L.matrixWorld).y > b.setFromMatrixPosition(R.matrixWorld).y) ? 'L' : 'R'; h1.setFromMatrixPosition(this.b(`Bip01_${H}_Hand`).matrixWorld); a.setFromMatrixPosition(this.b(`Bip01_${H}_Finger2`).matrixWorld); h1.lerp(a, .75); /talk/.test(this.act?.name || '') ? this.phone.rotation.set(.5, Math.PI / 2 * (H === 'L' ? 1 : -1), 0) : (h1.y += .03, this.phone.rotation.set(-.85, 0, 0)); }
    this.phone.position.copy(this.root.worldToLocal(h1));
  }
  // Drehung im Weltraum auf einen Knochen: yaw um die Hochachse, pitch um die Querachse der Figur
  turn(n, yaw, pitch) { const o = this.b(n); a.set(Math.cos(this.root.rotation.y), 0, -Math.sin(this.root.rotation.y)); q1.setFromAxisAngle(UP, yaw).multiply(q2.setFromAxisAngle(a, pitch)); this.world(o, q1); }
  bend(n, fwd, side) { const o = this.b(n), y = this.root.rotation.y; a.set(Math.cos(y), 0, -Math.sin(y)); b.set(-Math.sin(y), 0, -Math.cos(y)); q1.setFromAxisAngle(a, -fwd).multiply(q2.setFromAxisAngle(b, side)); this.world(o, q1); }
  world(o, q) { o.parent.getWorldQuaternion(q3); const inv = q3.clone().invert(); o.quaternion.premultiply(q3).premultiply(q).premultiply(inv); o.updateMatrixWorld(true); }
  // Zwei-Knochen-IK: Hand zum Ziel führen
  reach(side, target, w, elbowOut = .35) {
    if (w < .01) return; const S = this.b(`Bip01_${side}_UpperArm`), E = this.b(`Bip01_${side}_Forearm`), H = this.b(`Bip01_${side}_Hand`); a.setFromMatrixPosition(S.matrixWorld); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld);
    d.copy(target).sub(c).multiplyScalar(w).add(c).sub(a); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .985); d.normalize();
    const cos = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), y = this.root.rotation.y, s = side === 'R' ? 1 : -1; e.set(Math.cos(y) * s * elbowOut, -1, -Math.sin(y) * s * elbowOut); e.addScaledVector(d, -e.dot(d)).normalize();
    const el = d.clone().multiplyScalar(cos).addScaledVector(e, Math.sqrt(1 - cos * cos)), goal = a.clone().addScaledVector(d, D);
    this.world(S, q1.setFromUnitVectors(b.clone().sub(a).normalize(), el)); b.setFromMatrixPosition(E.matrixWorld); c.setFromMatrixPosition(H.matrixWorld); this.world(E, q1.setFromUnitVectors(c.sub(b).normalize(), goal.sub(b).normalize()));
  }
  place(x, z, yaw) { this.root.position.set(x, 0, z); this.root.rotation.y = yaw; }
}
export { damp };
