// Szene, Kamera, instanzierte Figuren, Effekte. Kennt keine Spielregeln.
import * as THREE from 'three';
import { toyMaterial } from './kit.js';
import { SIZE } from './models.js';
import { getParts, makeEnv } from './stage.js';
import { buildArena, ARENAS } from './arena.js';

export const TEAM = ['#ffbf14', '#8b4dff'];
const M4 = THREE.Matrix4, V3 = THREE.Vector3, tmpM = new M4(), tmpP = new M4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), vp = new V3(), vs = new V3(), c0 = new THREE.Color();
const HIDE = new M4().makeScale(0, 0, 0);

class Pool {
  constructor(world, id) { this.w = world; this.id = id; this.cap = 8; this.n = 0; this.last = 0; this.make(); }
  make() {
    this.dispose(); const ps = getParts(this.id); this.parts = [];
    for (const k in ps) {
      const g = new THREE.InstancedBufferGeometry(); const s = ps[k].geo; g.index = s.index; for (const a in s.attributes) g.setAttribute(a, s.attributes[a]);
      const T = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3), F = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); T.setUsage(THREE.DynamicDrawUsage); F.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTeam', T); g.setAttribute('aFx', F);
      const m = new THREE.InstancedMesh(g, this.w.mat, this.cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = !this.id.startsWith('pr_'); m.receiveShadow = false; m.frustumCulled = false; m.count = 0; this.w.scene.add(m); this.parts.push({ k, m, T, F, p: ps[k].p });
    }
  }
  dispose() { if (this.parts) for (const p of this.parts) { this.w.scene.remove(p.m); p.m.dispose(); } }
  // o: {x,y,z,yaw,rx,rz,s,sy, team(Color), flash, ice, rage, a, pose}
  put(o) {
    if (this.n >= this.cap) { const old = this.parts.map(p => [p.m.instanceMatrix.array.slice(), p.T.array.slice(), p.F.array.slice()]); this.cap *= 2; this.make(); this.parts.forEach((p, i) => { p.m.instanceMatrix.array.set(old[i][0]); p.T.array.set(old[i][1]); p.F.array.set(old[i][2]); }); }
    const i = this.n++, s = o.s; eu.set(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ'); q.setFromEuler(eu); tmpM.compose(vp.set(o.x, o.y, o.z), q, vs.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sx || 1)));
    for (const p of this.parts) {
      const r = o.pose && o.pose[p.k]; if (r) { eu.set(r[0], r[1], r[2], 'XYZ'); q.setFromEuler(eu); } else q.identity();
      const e = r && r.length > 3 ? r[3] : 1; tmpP.compose(vp.set(p.p[0], p.p[1] + (r && r[4] || 0), p.p[2]), q, vs.set(e, e, e)); tmpP.premultiply(tmpM); tmpP.toArray(p.m.instanceMatrix.array, i * 16);
      const T = p.T.array, F = p.F.array; T[i * 3] = o.team.r; T[i * 3 + 1] = o.team.g; T[i * 3 + 2] = o.team.b; F[i * 4] = o.flash || 0; F[i * 4 + 1] = o.ice || 0; F[i * 4 + 2] = o.rage || 0; F[i * 4 + 3] = o.a ?? 1;
    }
  }
  flush() { for (const p of this.parts) { p.m.count = this.n; p.m.visible = this.n > 0; if (this.n) { p.m.instanceMatrix.needsUpdate = p.T.needsUpdate = p.F.needsUpdate = true; } } this.n = 0; }
}

const DEC_V = `attribute vec4 iPos; attribute vec4 iCol; attribute vec2 iKind; varying vec2 vU; varying vec4 vC; varying vec2 vK; void main(){ vU=position.xy*2.; vC=iCol; vK=iKind; vec3 p=vec3(position.x*iPos.w*2.+iPos.x, iPos.y, -position.y*iPos.w*2.+iPos.z); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const DEC_F = `varying vec2 vU; varying vec4 vC; varying vec2 vK; uniform float uT;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
void main(){ float r=length(vU), a=0.; int k=int(vK.x+.5); float an=atan(vU.y,vU.x);
 if(k==0) a=smoothstep(1.,.2,r);                                   // weicher Schatten/Glühen
 else if(k==1) a=smoothstep(1.,.95,r)*smoothstep(.74,.92,r);       // Ring
 else if(k==2) a=smoothstep(1.,.97,r)*(.34+.5*smoothstep(.86,.97,r)); // Fläche mit Rand
 else if(k==3){ float e=.72+.2*sin(an*7.+vK.y)+.1*sin(an*13.+vK.y*2.); a=smoothstep(e,e-.08,r); } // Klecks
 else if(k==4){ float s=sin(r*9.-uT*5.+an*2.); a=smoothstep(1.,.9,r)*(.42+.3*s); }  // Strudel
 else if(k==5) a=smoothstep(1.,.97,r)*smoothstep(.9,.93,r)*step(.35,fract(an*2.5465+uT*.6)); // gestrichelt
 else if(k==6) a=smoothstep(1.,.93,r)*smoothstep(.0,.05,1.-r)*.95;  // Standfuß
 gl_FragColor=vec4(vC.rgb,vC.a*a); if(gl_FragColor.a<.004) discard;
 #include <colorspace_fragment>
}`;
class Decals {
  constructor(scene, cap = 420) { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); this.P = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.K = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); g.setAttribute('iPos', this.P); g.setAttribute('iCol', this.C); g.setAttribute('iKind', this.K); this.g = g; this.cap = cap; this.n = 0; this.mat = new THREE.ShaderMaterial({ vertexShader: DEC_V, fragmentShader: DEC_F, transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -2 }); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); }
  put(x, y, z, r, col, a, k, s = 0) { if (this.n >= this.cap) return; const i = this.n++; this.P.setXYZW(i, x, y, z, r); c0.set(col); this.C.setXYZW(i, c0.r, c0.g, c0.b, a); this.K.setXY(i, k, s); }
  flush(t) { this.g.instanceCount = this.n; this.P.needsUpdate = this.C.needsUpdate = this.K.needsUpdate = true; this.mat.uniforms.uT.value = t; this.n = 0; }
}
class Bits {
  constructor(scene, geo, cap, mat) { this.m = new THREE.InstancedMesh(geo, mat, cap); this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); this.m.frustumCulled = false; this.cap = cap; this.n = 0; scene.add(this.m); }
  put(x, y, z, s, col, rx = 0, ry = 0, sy = s, sz = s) { if (this.n >= this.cap) return; const i = this.n++; eu.set(rx, ry, 0); q.setFromEuler(eu); tmpP.compose(vp.set(x, y, z), q, vs.set(s, sy, sz)); tmpP.toArray(this.m.instanceMatrix.array, i * 16); const a = this.m.instanceColor.array; a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  beam(ax, ay, az, bx, by, bz, w, col) { if (this.n >= this.cap) return; const i = this.n++; vs.set(bx - ax, by - ay, bz - az); const L = vs.length() || .01; q.setFromUnitVectors(UPZ, vs.divideScalar(L)); tmpP.compose(vp.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), q, vs.set(w, w, L)); tmpP.toArray(this.m.instanceMatrix.array, i * 16); const a = this.m.instanceColor.array; a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  flush() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; this.n = 0; }
}
const UPZ = new V3(0, 0, 1);

export class World {
  constructor(canvas) {
    this.cv = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.env = makeEnv(r); this.scene.environment = this.env; this.scene.environmentIntensity = .75; this.mat = toyMaterial(); this.pools = {}; this.time = 0;
    this.cam = new THREE.PerspectiveCamera(25, 1, 5, 160); this.flip = 0; this.shake = 0; this.zoomK = 1; this.pad = { t: 60, b: 180, l: 0, r: 0 };
    this.sun = new THREE.DirectionalLight('#fff0cf', 2.7); this.sun.position.set(-9, 22, 9); this.sun.castShadow = true; const sc = this.sun.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 21; sc.bottom = -21; sc.near = 5; sc.far = 60; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .04; this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#dff0ff', '#7a9a5a', 1.1); this.scene.add(this.hemi);
    this.table = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshBasicMaterial({ color: '#24493f' })); this.table.rotation.x = -Math.PI / 2; this.table.position.y = -.8; this.scene.add(this.table);
    this.dec = new Decals(this.scene); const bm = new THREE.MeshLambertMaterial(), gm = new THREE.MeshBasicMaterial();
    this.puffs = new Bits(this.scene, new THREE.IcosahedronGeometry(1, 1), 420, bm); this.bits = new Bits(this.scene, new THREE.BoxGeometry(1, 1, 1), 520, bm); this.glow = new Bits(this.scene, new THREE.IcosahedronGeometry(1, 1), 320, gm); this.beams = new Bits(this.scene, new THREE.BoxGeometry(1, 1, 1), 160, gm);
    this.puffs.m.castShadow = false; this.parts = []; this.team = TEAM.map(c => new THREE.Color(c)); this.quality = 2; this.resize();
  }
  setQuality(v) { this.quality = v; this.r.shadowMap.enabled = v > 0; this.sun.castShadow = v > 0; const s = v > 1 ? 2048 : 1024; if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.sun.shadow.mapSize.set(s, s); this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); this.resize(); }
  setArena(i) {
    if (this.arenaIdx === i) return; if (this.arena) { this.scene.remove(this.arena); this.arena.userData.dispose(); }
    this.arenaIdx = i; this.arena = buildArena(i); this.scene.add(this.arena); const A = ARENAS[i]; this.sun.color.set(A.sun); this.sun.intensity = A.night ? 1.1 : 2.05 * A.amb * (A.snow ? .82 : 1); this.hemi.intensity = A.night ? .8 : .72; this.hemi.color.set(A.night ? '#8fa8ff' : '#dff0ff'); this.scene.environmentIntensity = A.night ? .4 : .5;
    this.table.material.color.set(A.night ? '#121a2c' : A.weird ? '#1a1030' : A.snow ? '#35556a' : '#24493f'); this.r.setClearColor(this.table.material.color);
  }
  resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; this.vw = w; this.vh = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][this.quality])); this.r.setSize(w, h, false); this.fit(); }
  // Kamera so weit weg, dass die Kampffläche exakt zwischen die Bedienelemente passt.
  fit() {
    const { vw, vh, pad, cam } = this; cam.aspect = vw / vh; cam.clearViewOffset(); const aw = vw - pad.l - pad.r, ah = vh - pad.t - pad.b, tilt = this.tilt ?? .98, ex = this.ex || [9.7, 16.6]; let lo = 10, hi = 150, bb;
    const at = this.at || [0, 0]; for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2; this.place(d, tilt, at); bb = [1e9, -1e9, 1e9, -1e9]; for (const [x, y, z] of [[-ex[0], 0, -ex[1]], [ex[0], 0, -ex[1]], [-ex[0], 0, ex[1]], [ex[0], 0, ex[1]], [0, 2.6, -ex[1] + 2]]) { vp.set(x + at[0], y, (this.flip ? -z : z) + at[1]); vp.project(cam); const u = (vp.x + 1) / 2 * vw, v = (1 - vp.y) / 2 * vh; bb[0] = Math.min(bb[0], u); bb[1] = Math.max(bb[1], u); bb[2] = Math.min(bb[2], v); bb[3] = Math.max(bb[3], v); } if (bb[1] - bb[0] > aw || bb[3] - bb[2] > ah) lo = d; else hi = d; }
    this.dist = hi; this.off = [(bb[0] + bb[1]) / 2 - (pad.l + aw / 2), (bb[2] + bb[3]) / 2 - (pad.t + ah / 2)]; this.place(hi, tilt, at); cam.setViewOffset(vw, vh, this.off[0], this.off[1], vw, vh); cam.updateMatrixWorld();
  }
  place(d, tilt, at) { const s = this.flip ? -1 : 1, yw = this.yawK || 0; this.cam.position.set(at[0] + Math.sin(yw) * Math.cos(tilt) * d, Math.sin(tilt) * d, at[1] + s * Math.cos(yw) * Math.cos(tilt) * d); this.cam.up.set(0, 1, 0); this.cam.lookAt(at[0], 0, at[1]); this.cam.updateMatrixWorld(); }
  view(o) { Object.assign(this, { tilt: undefined, ex: undefined, at: undefined, yawK: 0 }, o); this.fit(); }
  project(x, y, z) { vp.set(x, y, z).project(this.cam); return [(vp.x + 1) / 2 * this.vw, (1 - vp.y) / 2 * this.vh]; }
  // Bildschirmpunkt → Feldkoordinate
  pick(px, py) { vp.set(px / this.vw * 2 - 1, 1 - py / this.vh * 2, .5).unproject(this.cam); const o = this.cam.position, dx = vp.x - o.x, dy = vp.y - o.y, dz = vp.z - o.z, t = -o.y / dy; return [o.x + dx * t + 9, 16 - (o.z + dz * t)]; }
  put(id, o) { const p = this.pools[id] || (this.pools[id] = new Pool(this, id)); o.s = (o.s || 1) * (SIZE[id] || 1); p.put(o); }

  // ---------- Partikel: kind 0 Watte, 1 Klötzchen, 2 Glut
  emit(k, x, y, z, vx, vy, vz, s, col, life, o = {}) { if (this.parts.length > 640) return; this.parts.push({ k, x, y, z, vx, vy, vz, s, c: col.isColor ? col : new THREE.Color(col), t: 0, life, g: o.g ?? (k === 1 ? 9 : k === 0 ? -.6 : -1.5), dr: o.dr ?? (k === 0 ? 2.6 : .6), grow: o.grow ?? (k === 0 ? .9 : 0), r: Math.random() * 6, rs: (Math.random() - .5) * 12 }); }
  burst(k, x, y, z, n, sp, s, cols, life, o) { if (this.quality === 0) n = Math.ceil(n * .5); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(), v = sp * (.4 + Math.random() * .6); this.emit(k, x + Math.cos(a) * .1, y, z + Math.sin(a) * .1, Math.cos(a) * v * (1 - u * .5), v * (.35 + u * .9) * (o?.up ?? 1), Math.sin(a) * v * (1 - u * .5), s * (.6 + Math.random() * .8), cols[i % cols.length], life * (.6 + Math.random() * .7), o); } }
  drawParts(dt) {
    let j = 0; for (const p of this.parts) { p.t += dt; if (p.t >= p.life) continue; this.parts[j++] = p; const d = Math.exp(-p.dr * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.s * .4) { p.y = p.s * .4; if (p.k === 1) { p.vy = Math.abs(p.vy) * .4; p.vx *= .7; p.vz *= .7; } else p.vy = Math.max(0, p.vy); }
      const f = p.t / p.life, s = p.s * (1 + p.grow * f) * (f > .6 ? 1 - (f - .6) / .4 : Math.min(1, p.t * 14)); if (p.k === 1) this.bits.put(p.x, p.y, p.z, s, p.c, p.r + p.rs * p.t, p.r, s, s * .5); else (p.k === 0 ? this.puffs : this.glow).put(p.x, p.y, p.z, s, p.c, p.r, p.r); } this.parts.length = j;
  }
  render(dt) {
    this.time += dt; this.drawParts(dt); for (const k in this.pools) this.pools[k].flush(); this.dec.flush(this.time); this.puffs.flush(); this.bits.flush(); this.glow.flush(); this.beams.flush();
    const c = this.cam; let sx = 0, sy = 0; if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const a = this.shake * this.shake * 14; sx = (Math.random() - .5) * a; sy = (Math.random() - .5) * a; } if (this.off) c.setViewOffset(this.vw, this.vh, this.off[0] + sx, this.off[1] + sy, this.vw, this.vh);
    this.r.render(this.scene, c);
  }
  // Schwache Geräte: automatisch eine Stufe herunter.
  watch(dt) { this.slowT = (this.slowT || 0) * .97 + dt * .03; this.watchN = (this.watchN || 0) + 1; if (this.auto && this.watchN > 150 && this.slowT > .027 && this.quality > 0) { this.watchN = 0; this.setQuality(this.quality - 1); } }
}
