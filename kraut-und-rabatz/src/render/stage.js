// Kleine Porträt-Bühne: rendert ein einzelnes Modell in eine Zeichenfläche (Kartenbilder, Detailansicht).
import * as THREE from 'three';
import { build, SIZE, setIco } from './models.js';
import { toyMaterial } from './kit.js';
setIco(THREE.IcosahedronGeometry);
const parts = {};
export const getParts = id => parts[id] || (parts[id] = build(id));

export function makeEnv(renderer) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), c = [], p = g.attributes.position, a = new THREE.Color('#fff6dc'), b = new THREE.Color('#9cc7e8'), d = new THREE.Color('#5f7d45'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; y > 0 ? t.lerpColors(b, a, Math.min(1, y * 1.3)) : t.lerpColors(b, d, Math.min(1, -y * 3)); c.push(t.r * 1.1, t.g * 1.1, t.b * 1.1); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const l = new THREE.Mesh(new THREE.BoxGeometry(5, .2, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.5, 7.5) })); l.position.set(3, 8, 3); s.add(l);
  const pm = new THREE.PMREMGenerator(renderer), e = pm.fromScene(s, .03).texture; pm.dispose(); return e;
}
export function figure(id, team, mat) {
  const G = new THREE.Group(), ps = getParts(id); G.userData.parts = {};
  for (const k in ps) { const g = ps[k].geo.clone(), n = g.attributes.position.count, T = new Float32Array(n * 3), F = new Float32Array(n * 4), c = new THREE.Color(team); for (let i = 0; i < n; i++) { T[i * 3] = c.r; T[i * 3 + 1] = c.g; T[i * 3 + 2] = c.b; F[i * 4 + 3] = 1; } g.setAttribute('aTeam', new THREE.BufferAttribute(T, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(F, 4)); const m = new THREE.Mesh(g, mat); m.position.set(...ps[k].p); m.castShadow = true; m.receiveShadow = true; G.add(m); G.userData.parts[k] = m; }
  return G;
}
export class Portraits {
  constructor(renderer, w, h) {
    this.r = renderer; this.w = w; this.h = h; this.s = new THREE.Scene(); this.s.environment = makeEnv(renderer); this.mat = toyMaterial();
    this.cam = new THREE.PerspectiveCamera(24, w / h, .1, 60); const k = new THREE.DirectionalLight('#fff3da', 2.6); k.position.set(-2.5, 5, 4); this.s.add(k); const f = new THREE.DirectionalLight('#bcd8ff', .9); f.position.set(4, 2, -2); this.s.add(f); this.s.add(new THREE.HemisphereLight('#ffffff', '#7a9a5a', .7));
  }
  draw(id, o = {}) {
    const g = figure(id, o.team || '#ffc21a', this.mat); g.rotation.y = o.yaw ?? .5; this.s.add(g); g.updateMatrixWorld(true);
    if (o.pose) for (const k in o.pose) if (g.userData.parts[k]) Object.assign(g.userData.parts[k].rotation, o.pose[k]); g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), asp = this.w / this.h;
    const need = Math.max(s.y * 1.12, Math.max(s.x, s.z * .8) * 1.08 / asp), d = need * (o.zoom || 1) / (2 * Math.tan(12 * Math.PI / 180)) + s.z * .4; this.cam.position.set(c.x, c.y + d * (o.tilt ?? .22), c.z + d); this.cam.lookAt(c.x, c.y + (o.up || 0), c.z); this.cam.updateMatrixWorld();
    this.r.render(this.s, this.cam); this.s.remove(g); g.traverse(m => m.geometry && m.geometry.dispose());
  }
}
