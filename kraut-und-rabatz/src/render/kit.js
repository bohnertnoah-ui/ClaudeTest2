// Baukasten: Figuren aus Grundformen, je Körperteil zu einer Geometrie verschmolzen.
// Farbe 'T' = Teamfarbe (wird pro Instanz gesetzt). Hänge '*' an eine Farbe für Leuchten.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = {}, col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const geo = (k, f) => cache[k] || (cache[k] = f());

export class Kit {
  constructor(lo) { this.parts = {}; this.lo = lo; this.g('body'); }
  // Neues Körperteil mit Drehpunkt; danach gezeichnete Formen sind relativ zum Drehpunkt.
  g(name, x = 0, y = 0, z = 0) { this.cur = this.parts[name] || (this.parts[name] = { geos: [], p: [x, y, z] }); return this; }
  add(g, color, x, y, z, rot, sx = 1, sy = 1, sz = 1) {
    let glow = 0, team = 0; if (color.endsWith('*')) { glow = 1; color = color.slice(0, -1); } if (color === 'T') { team = 1; color = '#ffffff'; }
    col.set(color); const h = g.clone(); eu.set(...(rot || [0, 0, 0])); q.setFromEuler(eu); m4.compose(v1.set(x, y, z), q, v2.set(sx, sy, sz)); h.applyMatrix4(m4); h.deleteAttribute('uv');
    const n = h.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; m[i * 2] = team; m[i * 2 + 1] = glow; }
    h.setAttribute('color', new THREE.BufferAttribute(c, 3)); h.setAttribute('aM', new THREE.BufferAttribute(m, 2)); this.cur.geos.push(h.index ? h : (() => { const ix = new Uint16Array(n); for (let i = 0; i < n; i++) ix[i] = i; h.setIndex(new THREE.BufferAttribute(ix, 1)); return h; })()); return this;
  }
  s(c, rx, ry, rz, x, y, z, rot) { const l = this.lo; return this.add(geo('s' + l, () => new THREE.SphereGeometry(1, l ? 9 : 16, l ? 7 : 12)), c, x, y, z, rot, rx, ry, rz); }
  b(c, w, h, d, x, y, z, rot, r) { const k = Math.min(w, h, d); r = r ?? .22; const key = `b${(w / k).toFixed(1)},${(h / k).toFixed(1)},${(d / k).toFixed(1)},${r}`; return this.add(geo(key, () => new RoundedBoxGeometry(w / k, h / k, d / k, this.lo ? 1 : 2, r)), c, x, y, z, rot, k, k, k); }
  c(c, rt, rb, h, x, y, z, rot) { const l = this.lo ? 9 : 16, R = Math.max(rt, rb) || 1; return this.add(geo(`c${(rt / R).toFixed(2)},${(rb / R).toFixed(2)},${l}`, () => new THREE.CylinderGeometry(rt / R, rb / R, 1, l)), c, x, y, z, rot, R, h, R); }
  k(c, r, h, x, y, z, rot) { return this.c(c, r * .06, r, h, x, y, z, rot); }
  p(c, r, len, x, y, z, rot) { const k = (len / r).toFixed(1); return this.add(geo(`p${k},${this.lo}`, () => new THREE.CapsuleGeometry(1, +k, this.lo ? 3 : 5, this.lo ? 8 : 12)), c, x, y, z, rot, r, r, r); }
  t(c, R, r, x, y, z, rot, arc = Math.PI * 2) { const k = (r / R).toFixed(2); return this.add(geo(`t${k},${arc.toFixed(2)},${this.lo}`, () => new THREE.TorusGeometry(1, +k, this.lo ? 6 : 8, this.lo ? 12 : 22, arc)), c, x, y, z, rot, R, R, R); }
  l(c, pts, x, y, z, rot) { if (pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse(); return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), this.lo ? 10 : 18), c, x, y, z, rot); }
  // Wackelaugen: das Markenzeichen des Spiels.
  eyes(x, y, z, r = .07, gap = .1, look = 0, mad = 0) {
    for (const s of [-1, 1]) { this.s('#fdfdf8', r, r, r * .55, x + s * gap, y, z); this.s('#15120f', r * .52, r * .52, r * .3, x + s * gap + look * r * .3, y - r * .18, z + r * .42); }
    if (mad) for (const s of [-1, 1]) this.b('#241a12', r * 1.9, r * .5, r * .5, x + s * gap, y + r * 1.02, z + r * .2, [0, 0, s * .42 * mad]);
    return this;
  }
  done() { const out = {}; for (const k in this.parts) { const p = this.parts[k]; if (!p.geos.length) continue; const g = mergeGeometries(p.geos); p.geos.forEach(x => x.dispose()); out[k] = { geo: g, p: p.p }; } return out; }
}

// Gemeinsames Material: lackiertes Spielzeug mit Randlicht, Teamfarbe, Treffer-Blitz, Eis und Wut pro Instanz.
export function toyMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, envMapIntensity: .55, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aM; attribute vec3 aTeam; attribute vec4 aFx; varying vec2 vM; varying vec3 vT; varying vec4 vF;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vM = aM; vT = aTeam; vF = aFx;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vM; varying vec3 vT; varying vec4 vF;
      float bay(vec2 p){ vec2 a=floor(mod(p,4.)); float x=a.x,y=a.y; return fract((x*7.+y*5.+floor(mod(x*y,3.))*3.)/16.+.03); }`).replace('#include <color_fragment>', `#include <color_fragment>
      if (vF.w < .99 && bay(gl_FragCoord.xy) > vF.w) discard;
      diffuseColor.rgb = mix(diffuseColor.rgb, vT, vM.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.78,1.), vF.y * .72);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rim = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 3.);
      totalEmissiveRadiance += diffuseColor.rgb * (rim * .55 + vM.y * 1.3) + vec3(1.) * vF.x * .75 + vec3(1.,.16,.05) * vF.z * (.12 + rim * .9);`);
  };
  return m;
}
