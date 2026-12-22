// Schauplätze: eine Modelleisenbahn-Platte mit Schrebergärten. Alles statisch in wenige Netze verschmolzen.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { GATES, GW, Rng } from '../sim/sim.js';

export const ARENAS = [
  { name: 'Parzelle Eins', tr: 0, gates: 'zwei', a: '#6fae4a', b: '#64a242', path: '#d9c39a', hedge: '#3f7f3a', edge: '#b07a45', out: '#7fb554', sun: '#fff0cf', amb: 1, props: ['tree', 'flower', 'shed', 'bush'], sub: 'Gemäht, gefegt, gefährlich' },
  { name: 'Grillwiese', tr: 200, gates: 'zwei', a: '#86b04a', b: '#7aa440', path: '#c9a878', hedge: '#5c7f34', edge: '#8a5a33', out: '#93b655', sun: '#ffe0a8', amb: 1, props: ['table', 'tree', 'umbrella', 'bush'], sub: 'Rauchzeichen bis nach Dänemark' },
  { name: 'Gemüsebeet', tr: 500, gates: 'drei', a: '#8a6240', b: '#7d5737', path: '#d2b98c', hedge: '#4f8a3a', edge: '#b07a45', out: '#7a5636', sun: '#fff0cf', amb: 1, props: ['cabbage', 'greenhouse', 'carrot', 'bush'], sub: 'Betreten der Beete verboten, Kämpfen erlaubt' },
  { name: 'Vereinsparkplatz', tr: 800, gates: 'zwei', a: '#8f959b', b: '#868c92', path: '#c9cdd1', hedge: '#4a7a44', edge: '#5d676f', out: '#7fa05a', sun: '#ffffff', amb: 1, props: ['car', 'cone', 'tree', 'lamp'], sub: 'Nur für Mitglieder. Und Panzerschnecken.' },
  { name: 'Kompostplatz', tr: 1150, gates: 'vier', a: '#6b5a34', b: '#60502d', path: '#9a8452', hedge: '#5a6f2a', edge: '#4b3a2e', out: '#5a6b34', sun: '#f3f0b8', amb: .95, props: ['shroom', 'heap', 'bush', 'shroom'], sub: 'Hier riecht es nach Zukunft' },
  { name: 'Teichufer', tr: 1550, gates: 'weit', a: '#58ab7a', b: '#4f9f70', path: '#e0d0a0', hedge: '#3a8a5a', edge: '#b07a45', out: '#62b0c9', sun: '#e8f8ff', amb: 1.05, props: ['reed', 'pond', 'flamingo', 'bush'], sub: 'Die Enten schauen zu' },
  { name: 'Amtsinnenhof', tr: 2000, gates: 'vier', a: '#b9b3a4', b: '#aea898', path: '#d9d4c6', hedge: '#4f6f5a', edge: '#6b665a', out: '#9aa58a', sun: '#f6f2e6', amb: 1, props: ['lamp', 'cone', 'tree', 'flower'], sub: 'Bitte ziehen Sie eine Nummer' },
  { name: 'Nachtschicht', tr: 2500, gates: 'drei', a: '#3a6a5a', b: '#336050', path: '#7a7f8f', hedge: '#24524a', edge: '#3a3048', out: '#2f5a50', sun: '#a9c4ff', amb: .75, night: 1, props: ['lamp', 'tree', 'shed', 'lamp'], sub: 'Ruhezeit ab 22 Uhr. Eigentlich.' },
  { name: 'Winterruhe', tr: 3100, gates: 'zwei', a: '#e6eef5', b: '#d9e4ee', path: '#b9c6d3', hedge: '#6f9aa0', edge: '#8a6a4a', out: '#eef4f9', sun: '#fff6ea', amb: 1, snow: 1, props: ['snowman', 'pine', 'pine', 'lamp'], sub: 'Die Anlage ist geschlossen. Das hält niemanden auf.' },
  { name: 'Jenseits des Komposts', tr: 3800, gates: 'mitte', a: '#5a3f96', b: '#513888', path: '#ff9ad6', hedge: '#2fa89a', edge: '#2a1f4a', out: '#3f2f78', sun: '#ffd0f5', amb: 1, weird: 1, props: ['shroom', 'crystal', 'crystal', 'heap'], sub: 'Ein zweiter Schrebergarten. Falsch herum.' },
  { name: 'Preisverleihung', tr: 4600, gates: 'drei', a: '#4aa86a', b: '#3f9a5e', path: '#f3d98a', hedge: '#2f7f4a', edge: '#d9a62a', out: '#c2314a', sun: '#fff0c0', amb: 1.05, props: ['trophy', 'flower', 'lamp', 'flower'], sub: 'Kreismeisterschaft. Endlich.' },
];
export const arenaOf = t => { let i = 0; for (let k = 0; k < ARENAS.length; k++) if (t >= ARENAS[k].tr) i = k; return i; };

const PI = Math.PI;
const PROP = {
  tree: (b, x, z, r) => { const s = r.r(.85, 1.35), c = r.pick(['#4f9b3a', '#5fae4a', '#3f8a44']); b.c('#7a4b2a', .1 * s, .14 * s, .9 * s, x, .45 * s, z).s(c, .75 * s, .8 * s, .75 * s, x, 1.45 * s, z).s(c, .5 * s, .5 * s, .5 * s, x + .45 * s, 1.15 * s, z + .2).s(c, .5 * s, .48 * s, .5 * s, x - .4 * s, 1.2 * s, z - .1); if (r.n() < .5) for (let i = 0; i < 6; i++) b.s('#e0332b', .09, .09, .09, x + Math.sin(i * 1.7) * .7 * s, 1.3 * s + (i % 3) * .2, z + Math.cos(i * 1.7) * .7 * s); },
  pine: (b, x, z, r) => { const s = r.r(.8, 1.3); b.c('#6b4a2e', .1, .13, .4, x, .2, z); for (let i = 0; i < 3; i++) b.k(i % 2 ? '#3f7a6a' : '#357060', (.75 - i * .18) * s, .8 * s, x, (.6 + i * .48) * s, z).k('#ffffff', (.5 - i * .13) * s, .42 * s, x, (.82 + i * .48) * s, z); },
  bush: (b, x, z, r) => { const c = r.pick(['#4f9b3a', '#6fb04a', '#3f8a44']); for (let i = 0; i < 4; i++) b.s(c, .35, .3, .35, x + Math.sin(i * 1.6) * .3, .25, z + Math.cos(i * 1.6) * .3); },
  flower: (b, x, z, r) => { b.b('#7a5230', 1.3, .12, .9, x, .06, z).b('#5a3a26', 1.2, .08, .8, x, .12, z); for (let i = 0; i < 9; i++) { const fx = x - .45 + (i % 3) * .45, fz = z - .26 + Math.floor(i / 3) * .26, c = r.pick(['#ff5a8a', '#ffd23f', '#ffffff', '#c95aff', '#ff7a3a']); b.c('#4f9b3a', .015, .02, .3, fx, .3, fz).s(c, .11, .09, .11, fx, .48, fz).s('#ffb02a', .045, .06, .045, fx, .52, fz); } },
  shed: (b, x, z, r) => { const c = r.pick(['#d98a5a', '#7fb0c9', '#e0c25a', '#b06a7a']); b.b(c, 1.6, 1.1, 1.3, x, .55, z).b('#8a4a3a', 1.8, .1, .95, x, 1.35, z + .4, [.6, 0, 0]).b('#8a4a3a', 1.8, .1, .95, x, 1.35, z - .4, [-.6, 0, 0]).b('#f7f4ea', .4, .7, .06, x - .3, .4, z + .66).b('#ffe9a8*', .36, .34, .06, x + .4, .65, z + .66); },
  table: (b, x, z) => { b.b('#c98d4f', 1.5, .08, .7, x, .62, z).b('#c98d4f', 1.5, .07, .28, x, .36, z + .65).b('#c98d4f', 1.5, .07, .28, x, .36, z - .65); for (const s of [-.55, .55]) b.b('#a06c38', .1, .1, 1.5, x + s, .32, z).b('#a06c38', .1, .7, .1, x + s, .3, z + .4, [.4, 0, 0]).b('#a06c38', .1, .7, .1, x + s, .3, z - .4, [-.4, 0, 0]); b.c('#e0b13a', .08, .08, .2, x + .3, .76, z).s('#ffffff', .09, .06, .09, x + .3, .88, z).c('#ffffff', .17, .15, .03, x - .2, .68, z + .05).p('#b5522f', .045, .14, x - .2, .73, z + .05, [PI / 2, 0, .5]); },
  umbrella: (b, x, z, r) => { b.c('#ffffff', .04, .04, 1.9, x, .95, z).c('#8f9aa3', .3, .34, .14, x, .07, z); const c = r.pick(['#e0332b', '#3f8fd6', '#ffc61a']); for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.05, .5, 2, 1, false, i * PI / 4, PI / 4), i % 2 ? c : '#fff8ea', x, 1.9, z); },
  cabbage: (b, x, z) => { b.b('#5a3a26', 1.6, .1, 1.6, x, .04, z); for (let i = 0; i < 9; i++) { const u = x - .5 + (i % 3) * .5, v = z - .5 + Math.floor(i / 3) * .5; b.s('#8fc46a', .19, .16, .19, u, .18, v).s('#6fae4a', .27, .07, .27, u, .12, v); } },
  carrot: (b, x, z) => { b.b('#5a3a26', 1.6, .1, 1.4, x, .04, z); for (let i = 0; i < 8; i++) { const u = x - .55 + (i % 4) * .36, v = z - .3 + Math.floor(i / 4) * .6; b.s('#f0801a', .1, .1, .1, u, .1, v); for (let k = 0; k < 3; k++) b.k('#5fae4a', .06, .36, u + Math.sin(k * 2.1) * .06, .3, v + Math.cos(k * 2.1) * .06, [Math.cos(k * 2.1) * .3, 0, -Math.sin(k * 2.1) * .3]); } },
  greenhouse: (b, x, z) => { b.b('#e8f4f2', 1.9, .06, 1.4, x, .04, z).b('#bfe6df', 1.8, .9, 1.3, x, .5, z, null, .04).b('#d5f0ea', 1.9, .06, .85, x, 1.15, z + .32, [.55, 0, 0]).b('#d5f0ea', 1.9, .06, .85, x, 1.15, z - .32, [-.55, 0, 0]); for (let i = 0; i < 4; i++) b.b('#ffffff', .05, .95, 1.36, x - .88 + i * .587, .5, z); },
  car: (b, x, z, r) => { const c = r.pick(['#d8432f', '#3f7ad6', '#f0c23a', '#e9edf0', '#4a9a7a']); b.b(c, 1.0, .42, 2.0, x, .4, z).b(c, .9, .4, 1.05, x, .74, z - .08).b('#a9d3e8', .92, .28, .9, x, .76, z - .08).b('#fff6c8', .2, .1, .04, x + .3, .42, z + 1).b('#fff6c8', .2, .1, .04, x - .3, .42, z + 1); for (const [u, v] of [[.48, .6], [-.48, .6], [.48, -.6], [-.48, -.6]]) b.c('#26272b', .22, .22, .14, x + u, .22, z + v, [0, 0, PI / 2]).c('#c9d0d6', .1, .1, .16, x + u, .22, z + v, [0, 0, PI / 2]); },
  cone: (b, x, z) => { b.b('#f0801a', .4, .05, .4, x, .03, z).k('#f0801a', .16, .55, x, .3, z).c('#ffffff', .075, .1, .12, x, .32, z); },
  lamp: (b, x, z) => { b.c('#3b4148', .05, .08, 1.9, x, .95, z).c('#3b4148', .2, .1, .1, x, 1.88, z).s('#ffe9a0*', .17, .17, .17, x, 2.05, z).k('#3b4148', .22, .14, x, 2.26, z); },
  shroom: (b, x, z, r) => { for (let i = 0; i < 3; i++) { const s = r.r(.5, 1.2), u = x + r.r(-.6, .6), v = z + r.r(-.5, .5), c = r.pick(['#d8432f', '#9a3fd0', '#e07a3a']); b.c('#f0e6d0', .12 * s, .16 * s, .7 * s, u, .35 * s, v).add(new THREE.SphereGeometry(1, 12, 8, 0, PI * 2, 0, PI / 2), c, u, .62 * s, v, null, .5 * s, .4 * s, .5 * s); for (let k = 0; k < 5; k++) b.s('#fff8ea', .07 * s, .05 * s, .07 * s, u + Math.sin(k * 1.3) * .28 * s, .93 * s, v + Math.cos(k * 1.3) * .28 * s); } },
  heap: (b, x, z, r) => { b.b('#7a4b2a', 1.8, .5, .1, x, .25, z + .75).b('#7a4b2a', .1, .5, 1.5, x + .9, .25, z).b('#7a4b2a', .1, .5, 1.5, x - .9, .25, z).s('#4a3424', .85, .6, .7, x, .2, z); for (let i = 0; i < 8; i++) b.s(r.pick(['#7fae4a', '#e07a3a', '#c9a86a', '#d8432f']), .13, .08, .13, x + r.r(-.5, .5), .62 + r.r(-.1, .1), z + r.r(-.3, .3)); },
  reed: (b, x, z, r) => { for (let i = 0; i < 9; i++) { const u = x + r.r(-.5, .5), v = z + r.r(-.4, .4), h = r.r(.7, 1.4); b.c('#6fae5a', .02, .03, h, u, h / 2, v).p('#7a4b2a', .05, .18, u, h, v); } },
  pond: (b, x, z) => { b.c('#b9b0a0', 1.15, 1.2, .12, x, .05, z).c('#5ac0e0', 1, 1, .13, x, .06, z).c('#5fae4a', .22, .22, .03, x + .4, .14, z + .2).s('#ff8ab0', .09, .08, .09, x + .4, .19, z + .2).s('#ffffff', .14, .11, .2, x - .3, .18, z - .1).s('#ffffff', .08, .09, .08, x - .3, .32, z + .04).k('#f0801a', .03, .1, x - .3, .31, z + .14, [PI / 2, 0, 0]); },
  flamingo: (b, x, z) => { b.c('#c9d0d6', .02, .02, .8, x, .4, z).s('#ff7ab0', .2, .18, .3, x, .88, z).p('#ff7ab0', .045, .4, x, 1.15, z + .26, [-.2, 0, 0]).s('#ff7ab0', .09, .09, .12, x, 1.42, z + .3).k('#25262b', .035, .14, x, 1.38, z + .44, [2, 0, 0]); },
  snowman: (b, x, z) => { b.s('#ffffff', .5, .46, .5, x, .4, z).s('#ffffff', .36, .34, .36, x, 1.0, z).s('#ffffff', .25, .25, .25, x, 1.48, z).k('#f0801a', .05, .28, x, 1.48, z + .34, [PI / 2, 0, 0]).c('#25262b', .2, .2, .26, x, 1.8, z).c('#25262b', .32, .32, .04, x, 1.68, z).t('#e0332b', .25, .06, x, 1.26, z, [PI / 2, 0, 0]).eyes(x, 1.56, z + .2, .05, .08); },
  crystal: (b, x, z, r) => { for (let i = 0; i < 4; i++) { const h = r.r(.6, 1.7); b.add(new THREE.CylinderGeometry(.02, .2, h, 5), r.pick(['#5affe0*', '#ff7af0*', '#a98aff*']), x + r.r(-.5, .5), h / 2, z + r.r(-.4, .4), [r.r(-.25, .25), r.n() * 3, r.r(-.25, .25)]); } },
  trophy: (b, x, z) => { b.c('#7a4b2a', .5, .6, .5, x, .25, z).c('#f7c52b', .1, .22, .5, x, .75, z).l('#f7c52b', [[.1, 0], [.4, .3], [.5, .9], [.42, .9]], x, .95, z).t('#f7c52b', .22, .05, x + .5, 1.5, z).t('#f7c52b', .22, .05, x - .5, 1.5, z).s('#e0332b', .3, .06, .3, x, 1.84, z); },
};

const propMat = () => { const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aM; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aM.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vG * 1.2;'); }; return mat; };
// Gartendeko für die Startseite: [[id, x, z], …]
export function buildProps(list) { const b = new Kit(true); list.forEach(([id, x, z], i) => PROP[id]?.(b, x, z, new Rng(i * 77 + 5))); const p = b.done(), m = new THREE.Mesh(p.body.geo, propMat()); m.castShadow = true; m.receiveShadow = true; const G = new THREE.Group(); G.add(m); G.userData.dispose = () => { m.geometry.dispose(); m.material.dispose(); }; return G; }
export function buildArena(idx, seed = 7) {
  const A = ARENAS[idx], G = new THREE.Group(), r = new Rng(seed + idx * 31), gates = GATES[A.gates], night = A.night;
  // Rasenplatte als gemalte Textur
  const cv = document.createElement('canvas'), S = 32; cv.width = 30 * S; cv.height = 42 * S; const x = cv.getContext('2d'), X = v => (v + 15) * S, Z = v => (v + 21) * S;
  x.fillStyle = A.out; x.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${r.n() < .5 ? '255,255,255' : '0,0,0'},${r.r(.02, .06)})`; const s = r.r(3, 12); x.beginPath(); x.ellipse(r.n() * cv.width, r.n() * cv.height, s, s * .6, r.n() * 3, 0, 7); x.fill(); }
  const rr = (a, b, w, h, q) => { x.beginPath(); x.roundRect(X(a), Z(b), w * S, h * S, q * S); };
  x.fillStyle = A.edge; rr(-9.55, -16.55, 19.1, 33.1, .8); x.fill();
  x.save(); rr(-9.3, -16.3, 18.6, 32.6, .6); x.clip();
  for (let i = 0; i < 17; i++) { x.fillStyle = i % 2 ? A.a : A.b; x.fillRect(X(-9.5), Z(-17 + i * 2), 19 * S, 2 * S); }
  for (let i = 0; i < 9; i++) if (i % 2) { x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(X(-9 + i * 2), Z(-17), 2 * S, 34 * S); }
  // Trampelpfade von den Türmen zu den Pforten
  x.strokeStyle = A.path; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = .75; x.lineWidth = 1.5 * S; const near = v => gates.reduce((a, g) => Math.abs(g - v) < Math.abs(a - v) ? g : a);
  for (const s of [1, -1]) for (const t of [3.5, 14.5]) { const tx = s > 0 ? t : 18 - t, g = near(tx); x.beginPath(); x.moveTo(X(0), Z(s * 12)); x.quadraticCurveTo(X(tx - 9), Z(s * 13), X(tx - 9), Z(s * 9)); x.bezierCurveTo(X(tx - 9), Z(s * 5), X(g - 9), Z(s * 5), X(g - 9), Z(s * 1)); x.stroke(); } if (gates.length !== 2) for (const g of gates) for (const s of [1, -1]) { x.beginPath(); x.moveTo(X(g - 9), Z(s * 1)); x.lineTo(X(g - 9), Z(s * 4)); x.stroke(); } x.globalAlpha = 1;
  for (let i = 0; i < 900; i++) { x.fillStyle = i % 3 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.1)'; const a = X(r.r(-9, 9)), b = Z(r.r(-16, 16)); if (A.snow || idx === 3 || idx === 6) x.fillRect(a, b, 3, 3); else { x.save(); x.translate(a, b); x.rotate(r.r(-.6, .6)); x.fillRect(0, 0, 2, r.r(5, 11)); x.restore(); } }
  if (idx < 2 || idx === 5 || idx === 10) for (let i = 0; i < 90; i++) { const a = X(r.r(-9, 9)), b = Z(r.r(-16, 16)); x.fillStyle = r.pick(['#fff', '#ffe25a', '#ffb0d0']); for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a + Math.sin(k * 1.26) * 3.4, b + Math.cos(k * 1.26) * 3.4, 2.4, 0, 7); x.fill(); } x.fillStyle = '#f0a01a'; x.beginPath(); x.arc(a, b, 2, 0, 7); x.fill(); }
  if (idx === 6) { x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 2; for (let i = -16; i < 17; i++) { x.beginPath(); x.moveTo(X(-9), Z(i)); x.lineTo(X(9), Z(i)); x.stroke(); } for (let i = -9; i < 10; i++) { x.beginPath(); x.moveTo(X(i), Z(-16)); x.lineTo(X(i), Z(16)); x.stroke(); } }
  if (idx === 3) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5; for (const s of [1, -1]) for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(X(-4 + i * 1.6), Z(s * 6)); x.lineTo(X(-4 + i * 1.6), Z(s * 9)); x.stroke(); } }
  if (A.weird) for (let i = 0; i < 26; i++) { const a = X(r.r(-9, 9)), b = Z(r.r(-16, 16)); for (let k = 3; k; k--) { x.strokeStyle = r.pick(['#5affe0', '#ff7af0', '#ffe14a']) + '55'; x.lineWidth = 4; x.beginPath(); x.arc(a, b, k * 13, 0, 7); x.stroke(); } }
  // Bahndamm
  x.fillStyle = A.weird ? '#2a1f4a' : A.snow ? '#b7bfc8' : '#8f887c'; x.fillRect(X(-15), Z(-.95), 30 * S, 1.9 * S); for (let i = 0; i < 1100; i++) { x.fillStyle = `rgba(${r.n() < .5 ? '255,255,255' : '30,25,20'},.16)`; x.fillRect(X(r.r(-15, 15)), Z(r.r(-.95, .95)), 5, 4); }
  x.restore(); x.fillStyle = A.weird ? '#2a1f4a' : '#8f887c'; x.fillRect(0, Z(-.95), X(-9.3), 1.9 * S); x.fillRect(X(9.3), Z(-.95), X(-9.3), 1.9 * S);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 42), new THREE.MeshLambertMaterial({ map: tex })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; G.add(ground);

  const b = new Kit(true), HD = A.hedge;
  // Schienen und Schwellen
  for (let i = 0; i < 44; i++) b.b('#6b4a34', .2, .07, 1.25, -15 + i * .7, .03, 0); for (const z of [.4, -.4]) b.b(A.weird ? '#5affe0*' : '#9aa3aa', 30, .09, .07, 0, .1, z);
  // Hecken links und rechts der Bahn, unterbrochen von den Pforten
  const cuts = [-.3, ...gates.flatMap(g => [g - GW - .05, g + GW + .05]), 18.3];
  for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], e = cuts[i + 1], L = e - a; if (L < .3) continue; for (const z of [.98, -.98]) { const n = Math.max(1, Math.round(L / .62)); for (let k = 0; k < n; k++) { const u = a + (k + .5) * L / n - 9; b.b(HD, L / n * 1.08, .62 + (k % 2) * .05, .34, u, .3, z, null, .3); if (A.snow) b.b('#ffffff', L / n * 1.05, .1, .36, u, .64, z); else if ((k + idx) % 3 === 0) b.s(A.weird ? '#ff7af0*' : r.pick(['#ff8ab0', '#ffe25a', '#ffffff']), .06, .06, .06, u + .1, .52, z + Math.sign(z) * .17); } } }
  for (const g of gates) for (const z of [1, -1]) for (const s of [1, -1]) b.c('#f7f4ea', .1, .11, .8, g - 9 + s * (GW + .02), .4, z).s('#e0332b', .13, .13, .13, g - 9 + s * (GW + .02), .84, z); for (const g of gates) b.b('#a0764a', GW * 2 - .1, .06, 1.7, g - 9, .06, 0);
  // Zaun um die Kampffläche
  for (const s of [1, -1]) for (let i = 0; i < 33; i++) { const z = -16.2 + i * 1.01; if (Math.abs(z) < 1.4) continue; b.b('#f3ecd9', .09, .5, .22, s * 9.62, .27, z, null, .15); } for (const s of [1, -1]) for (const h of [.18, .38]) for (const q of [1, -1]) b.b('#e6dcc2', .05, .07, 14.8, s * 9.6, h, q * 8.9); for (const s of [1, -1]) for (let i = 0; i < 20; i++) b.b('#f3ecd9', .22, .5, .09, -9.6 + i * 1.01, .27, s * 16.65, null, .15);
  for (const s of [1, -1]) for (const h of [.18, .38]) b.b('#e6dcc2', 19.2, .07, .05, 0, h, s * 16.62);
  // Nachbargärten rundherum
  const spots = []; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const z = -16.5 + i * 4.1; if (Math.abs(z) > 2) spots.push([s * r.r(11, 11.6), z], [s * r.r(13, 13.8), z + 1.6]); } for (const s of [1, -1]) for (let i = 0; i < 6; i++) spots.push([-8.4 + i * 3.4, s * r.r(18.2, 19.4)]);
  for (const [u, v] of spots) { if (Math.abs(v) < 2) continue; PROP[r.pick(A.props)](b, u, v, r); }
  // Rahmen der Platte
  for (const s of [1, -1]) b.b('#8a5a33', .5, .9, 43, s * 15.2, -.3, 0).b('#8a5a33', 31, .9, .5, 0, -.3, s * 21.2);
  const parts = b.done(), mat = propMat();
  const m = new THREE.Mesh(parts.body.geo, mat); m.castShadow = true; m.receiveShadow = true; G.add(m);
  // Schranken: ein Arm je Pfostenpaar, bewegt sich beim Zug
  const armG = new Kit(true); for (let i = 0; i < 5; i++) armG.b(i % 2 ? '#ffffff' : '#e0332b', GW * .4, .1, .1, (i + .5) * GW * .4, 0, 0); const ag = armG.done().body.geo; const arms = []; for (const g of gates) for (const z of [1.02, -1.02]) { const p = new THREE.Group(); p.position.set(g - 9 - GW, .74, z); const q = new THREE.Mesh(ag, mat); q.castShadow = true; p.add(q); G.add(p); arms.push(p); }
  G.userData = { arms, A, dispose() { tex.dispose(); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } };
  return G;
}
