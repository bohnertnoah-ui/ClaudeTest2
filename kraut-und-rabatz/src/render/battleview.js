// Übersetzt Simulationszustand und Ereignisse in Figuren, Effekte, Geräusche und Lebensbalken.
import * as THREE from 'three';
import { TEAM } from './world.js';
import { CARD, UNITS } from '../sim/cards.js';
import { H, TPS, GW } from '../sim/sim.js';

const WHEEL = new Set(['schubkarre', 'katapult', 'ketchup', 'kehrmaschine', 'popcorn', 'maehrobo', 'umzugswagen', 'eroller', 'rolf']), SLIDE = new Set(['panzerschnecke', 'wurm1', 'wurm2', 'wurm3']), TURRET = new Set(['muetzenkanone', 'blitzer']), HOVER = { taube: 1.7, wespe: 1.5, storch: 1.9, hornisse: 1.7, papierflieger: 1.4, drohne: 1.9, loewenzahn: 1.7, boss_taubenkoenig: 2.2 };
const FAST = new Set(['wespe', 'hornisse']);
const C = h => new THREE.Color(h), COL = { fire: ['#ff5a1a', '#ffb02a', '#ffe14a'], dirt: ['#6b4a2e', '#8a6240', '#5a3a26'], tomato: ['#e03a26', '#c22a1a', '#ff6a4a'], pumpkin: ['#f08a1e', '#e2741a', '#ffd23f'], smoke: ['#8a8a90', '#a5a5aa', '#6f6f76'], white: ['#ffffff', '#f0f0ea', '#e6eef5'], water: ['#6fc8ff', '#a8e0ff', '#ffffff'], paper: ['#fbfaf3', '#e9e6d8', '#ffb3c8'], gold: ['#f7c52b', '#ffe14a', '#fff6c8'], note: ['#ff5ad0', '#5affd0', '#ffe14a'], green: ['#5fae4a', '#7fc46a', '#3f8a44'], hole: ['#6a3fd0', '#3fd0c0', '#c94ad0'], ice: ['#c9f1ff', '#8fd8ff', '#ffffff'], leaf: ['#c98a3a', '#e0a53a', '#a8552c'] };
for (const k in COL) COL[k] = COL[k].map(C);
const BOOM = { fire: 'fire', tomato: 'tomato', pumpkin: 'pumpkin', dust: 'dirt', paper: 'paper', wurst: 'fire', flame: 'fire', popcorn: 'white', gnome: 'dirt', bell: 'gold', poop: 'white', seed: 'white', ring: 'fire' };
const ZONE = { smoke: ['#77777d', 2], sauce: ['#ff5a2a', 2], nettle: ['#4f9b3a', 2], mold: ['#9acb3a', 2], hole: ['#8a4ae0', 4], fire: ['#ff7a1a', 3], slime: ['#b9e05a', 3] };
const DEB = {};

export class BattleView {
  constructor(world, sim, o) {
    this.w = world; this.s = sim; this.me = o.me || 0; this.sfx = o.sfx || (() => { }); this.ui = o.ui || {}; this.v = new Map(); this.t = 0; this.fx = []; this.txt = []; this.clouds = []; this.gateT = 0; this.o = o;
    this.cv = o.overlay; this.cx = this.cv.getContext('2d'); this.skins = o.skins || [0, 0]; world.flip = this.me; world.parts.length = 0; world.shake = 0; this.dance = 0;
    for (const e of sim.ents) this.see(e, 1);
  }
  see(e, quiet) { let v = this.v.get(e.id); if (!v) { v = { px: e.x, py: e.y, cx: e.x, cy: e.y, yaw: e.side ? 0 : Math.PI, ph: Math.random() * 6, a: 9, hit: 0, t: quiet ? 9 : 0, whl: 0, lift: 0 }; this.v.set(e.id, v); } return v; }
  X(x) { return x - 9; } Z(y) { return 16 - y; }
  col(side) { return this.w.team[side === this.me ? 0 : 1]; }

  step() {
    const s = this.s;
    for (const e of s.ents) { const v = this.see(e); v.px = v.cx; v.py = v.cy; v.cx = e.x; v.cy = e.y; if (Math.abs(v.cx - v.px) + Math.abs(v.cy - v.py) > 4) { v.px = v.cx; v.py = v.cy; } }
    for (const p of s.proj) { p.lx = p.vx0 ?? p.x; p.ly = p.vy0 ?? p.y; p.vx0 = p.x; p.vy0 = p.y; }
    if (s.train) { const t = s.train; t.lx = t.cx ?? t.x; t.cx = t.x; }
    for (const e of s.ev) this.event(e);
    if (s.tick % 100 === 0) { const live = new Set(s.ents.map(e => e.id)); for (const k of this.v.keys()) if (!live.has(k)) this.v.delete(k); }
  }
  ent(id) { return this.s.get(id) || this.s.ents.find(e => e.id === id); }
  text(x, y, z, str, col, size = 15, life = 1) { this.txt.push({ x, y, z, str, col, size, t: 0, life }); }

  event(e) {
    const w = this.w, X = e.x !== undefined ? this.X(e.x) : 0, Z = e.y !== undefined ? this.Z(e.y) : 0, en = e.e && this.ent(e.e), ex = en ? this.X(en.x) : X, ez = en ? this.Z(en.y) : Z, h = en && en.fly ? 1.8 : .5, S = this.sfx;
    switch (e.k) {
      case 'spawn': if (en) { const v = this.see(en); v.t = 0; v.sky = e.src === 'sky' || (en.kind === 'u' && !en.u.burrow && en.dep > .8 && !en.clone); if (en.card && en.kind === 'b') S('build'); if (en.u.burrow) S('dig'); } break;
      case 'play': S(CARD[e.c].type === 'z' ? 'spell' : 'place', e.p === this.me ? 1 : .6); this.ui.played?.(e); if (e.p !== this.me || this.o.watch) this.text(X, 2.4, Z, CARD[e.c].name, this.css(e.p), 14, 1.5); break;
      case 'atk': if (en) { const v = this.see(en); v.a = 0; const u = en.u; if (!u.beam) S(u.b && u.tower ? 'tower' : u.rg > 3 ? 'shoot' : 'hit', .5); if (u.beam) { const t = this.ent(e.t); if (t) this.beam(en, t, '#ff3b5c', .06 + Math.min(.16, (en.beamK || 1) * .008), .3); } if (u.pr === 'jet') w.burst(2, ex, .7, ez, 6, 2, .07, COL.water, .4); } break;
      case 'hit': if (en) { const v = this.see(en); if (!e.dot) v.hit = 1; if (e.sh) w.burst(2, ex, h + .3, ez, 3, 2, .05, COL.ice, .3); else if (!e.dot && e.v > 20) w.burst(1, ex, h + .2, ez, Math.min(5, 1 + e.v / 60 | 0), 2.4, .07, [this.col(en.side), COL.white[0]], .5); if (e.v >= 60 && !e.dot && this.o.nums) this.text(ex + (Math.random() - .5) * .6, h + 1.2, ez, String(Math.round(e.v)), en.side === this.me ? '#ffb0a8' : '#fff6c8', 12 + Math.min(8, e.v / 60), .7); if (en.kind === 't' && !e.dot && e.v > 90) { w.shake = Math.max(w.shake, .25); } } break;
      case 'die': this.death(e, X, Z); break;
      case 'tower': w.shake = 1; S('crash', 1); w.burst(0, X, .8, Z, 26, 5, .55, COL.smoke, 1.3); w.burst(1, X, 1, Z, 34, 7, .26, [...COL.dirt, this.col(e.side)], 1.5); w.burst(2, X, 1, Z, 14, 5, .14, COL.fire, .8); this.ring(X, Z, 4.5, '#ffffff', .6); this.ui.tower?.(e); break;
      case 'boom': this.boom(e, X, Z); break;
      case 'cast': if (e.fx === 'fire') { this.fx.push({ k: 'fall', x: X, z: Z, t: 0, life: e.t, r: e.r, c: '#ff6a1a' }); } this.ring(X, Z, e.r, '#ffffff', e.t, 5); break;
      case 'dig': S('dig'); w.burst(0, X, .1, Z, 10, 2, .3, COL.dirt, .8); w.burst(1, X, .1, Z, 14, 4, .14, COL.dirt, .8); break;
      case 'zone': S(e.fx === 'hole' ? 'warp' : e.fx === 'fire' ? 'fire' : 'zone', .8); this.ring(X, Z, e.r, ZONE[e.fx]?.[0] || '#ffffff', .5); break;
      case 'heal': if (en && e.v > 8) { for (let i = 0; i < 2; i++) w.emit(2, ex + (Math.random() - .5) * .8, .4 + Math.random() * .6, ez + (Math.random() - .5) * .8, 0, 1.4, 0, .07, '#8aff7a', .7, { g: -1 }); } break;
      case 'healshot': { const t = this.ent(e.t); if (en && t) { const v = this.see(en); v.a = 0; this.lob(en, t, 'water', .3); } S('water', .3); break; }
      case 'brew': w.burst(0, ex, 1.6, ez, 4, 1, .2, COL.white, 1); this.text(ex, 2.4, ez, '+1 Kaffee', '#ffe9b0', 15, 1.1); S('brew', en && en.side === this.me ? 1 : .3); break;
      case 'steal': this.text(ex, 2, ez, 'Kaffee geklaut', this.css(en ? en.side : 0), 14, 1.1); S('coin', .7); break;
      case 'freeze': w.burst(2, ex, .6, ez, 10, 2.4, .08, COL.ice, .6); S('ice', .7); break;
      case 'conf': w.burst(2, ex, 1.1, ez, 6, 1.4, .08, COL.note, .8); S('warp', .4); break;
      case 'jam': w.burst(2, ex, 1.4, ez, 8, 3, .06, COL.gold, .5); this.text(ex, 2.5, ez, 'Kabel durch', '#ffe14a', 13, .9); S('zap', .6); break;
      case 'ram': w.burst(0, X, .4, Z, 8, 3, .3, COL.dirt, .6); w.shake = Math.max(w.shake, .4); S('slam', .8); break;
      case 'charge': S('charge', .4); break;
      case 'spin': this.ring(ex, ez, e.r, '#ffb0c8', .3); S('swing', .7); if (en) this.see(en).spin = 1; break;
      case 'dirt': w.burst(1, ex, .9, ez, 8, 3, .1, COL.dirt, .6); S('dig', .4); break;
      case 'crush': w.burst(1, ex, .4, ez, 8, 4, .12, [...COL.dirt, COL.white[0]], .6); S('crunch', .5); break;
      case 'eat': { S('crunch', 1); if (en) this.see(en).eat = 1; w.burst(1, ex, 1.2, ez, 8, 3, .1, COL.green, .6); this.text(ex, 2.4, ez, 'Mampf', '#b8ff9a', 17, 1); break; }
      case 'cone': if (en) { const a = Math.atan2(en.fyx, -en.fy), n = e.fx === 'wind' ? 5 : 4; for (let i = 0; i < n; i++) { const b = a + (Math.random() - .5) * .7, v = e.len * (2.2 + Math.random()); if (e.fx === 'wind') { w.emit(1, ex + Math.sin(a) * .7, .6, ez + Math.cos(a) * .7, Math.sin(b) * v, 1, Math.cos(b) * v, .13, COL.leaf[i % 3], .5, { g: 1, dr: 2 }); w.emit(0, ex + Math.sin(a) * .7, .6, ez + Math.cos(a) * .7, Math.sin(b) * v, .3, Math.cos(b) * v, .12, COL.white[0], .35, { g: 0, dr: 2 }); } else w.emit(2, ex + Math.sin(a) * .6, h + .1, ez + Math.cos(a) * .6, Math.sin(b) * v, .4, Math.cos(b) * v, .16, COL.fire[i % 3], .42, { g: -1, dr: 2, grow: .8 }); } S(e.fx === 'wind' ? 'wind' : 'fire', .22); } break;
      case 'line': if (en) { const a = Math.atan2(e.tx - en.x, e.ty - en.y); for (let i = 1; i < 6; i++) this.fx.push({ k: 'wave', x: ex, z: ez, a, d: i * e.len / 6, t: -i * .035, life: .3, w: e.w * (.5 + i * .12) }); S('shout', .7); } break;
      case 'flash': w.burst(2, X, 1, Z, 12, 3, .1, COL.white, .3); this.ring(X, Z, 1.6, '#ffffff', .3); if (en) this.beam(en, { x: e.x, y: e.y }, '#ffffff', .35, .14); S('flash', .8); break;
      case 'pulse': if (e.fx === 'disco') { S('disco', 1); w.burst(2, X, 1.4, Z, 18, 4, .1, COL.note, .9); this.ring(X, Z, e.r, '#ff5ad0', .5); } else if (e.fx === 'hiss') { S('hiss', 1); w.burst(0, X, .7, Z, 14, 6, .25, COL.white, .5); this.ring(X, Z, e.r, '#ffffff', .4); } else if (e.fx === 'shield') { S('shield', .7); this.ring(X, Z, e.r, '#8fd8f2', .5); } else if (e.fx === 'spray') { S('water', .3); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + this.t; w.emit(2, X, .8, Z, Math.cos(a) * 6, 2.4, Math.sin(a) * 6, .07, COL.water[i % 3], .6, { g: 7, dr: .4 }); } } break;
      case 'layer': w.burst(1, ex, .7, ez, 6, 3, .16, [C('#d9a04a'), C('#f0dcae')], .7); S('crunch', .3); break;
      case 'shbreak': w.burst(1, ex, .7, ez, 8, 3, .1, COL.ice, .5); S('ice', .4); break;
      case 'revive': w.burst(2, ex, .6, ez, 12, 2, .09, COL.white, .9); this.text(ex, 2, ez, 'Noch ein Leben', '#ffffff', 14, 1.1); S('revive', .7); { const v = en && this.see(en); if (v) v.t = 0, v.sky = 0; } break;
      case 'grow': w.burst(2, ex, .8, ez, 20, 3, .12, COL.green, 1); w.shake = .4; S('grow', 1); break;
      case 'make': w.burst(0, ex, 1.2, ez, 4, 1.4, .2, COL.white, .6); S('pop', .4); break;
      case 'hook': { const t = this.ent(e.t); if (en && t) { this.fx.push({ k: 'hook', a: e.e, b: e.t, t: 0, life: .5 }); this.see(en).a = 0; } S('hook', .8); break; }
      case 'leap': S('bark', .6); break;
      case 'boing': S('boing', .9); if (en) this.see(en).boing = 1; break;
      case 'mow': w.burst(1, ex, .3, ez, 8, 4, .1, COL.green, .5); S('mow', .6); break;
      case 'bump': w.burst(0, ex, .3, ez, 3, 2, .2, COL.dirt, .4); S('hit', .5); break;
      case 'clamp': if (e.e) { S('clang', 1); w.burst(2, ex, .4, ez, 8, 3, .06, COL.gold, .4); } else S('clang', .3); this.ring(X, Z, e.r, '#f7c52b', .4); break;
      case 'tow': this.ring(X, Z, e.r, '#f0b01a', .5); S('horn', .9); w.burst(0, X, .4, Z, 10, 3, .3, COL.white, .6); break;
      case 'towed': w.burst(0, X, .4, Z, 10, 3, .3, COL.white, .6); if (en) { const v = this.see(en); v.t = 0; v.sky = 1; } break;
      case 'swap': w.burst(2, ex, .7, ez, 6, 2, .08, COL.note, .6); break;
      case 'clone': this.ring(X, Z, e.r, '#8affc0', .6); w.burst(2, X, .5, Z, 24, 4, .13, COL.white, 1); S('bubble', 1); break;
      case 'fix': { const t = this.ent(e.t); if (t) { w.burst(2, this.X(t.x), 1, this.Z(t.y), 3, 2, .05, COL.gold, .4); } S('fix', .35); if (en) this.see(en).a = 0; break; }
      case 'wake': S('wake', .8); break;
      case 'pend': if (e.m === 'poop') w.burst(1, X, .2, Z, 4, 2, .09, COL.white, .4); else if (e.m === 'water' || e.m === 'jet') w.burst(2, X, .5, Z, 6, 2.4, .07, COL.water, .4); else if (e.m === 'pot') w.burst(1, X, .4, Z, 6, 2.6, .1, [C('#c9654c'), COL.dirt[0]], .5); break;
      case 'rollend': w.burst(0, X, .4, Z, 10, 3, .35, e.m === 'braten' ? COL.dirt : COL.smoke, .6); break;
      case 'train': if (e.n === 0) { S('bell', 1); this.gateDown = 1; this.ui.train?.(); } else if (e.n === 1) { S('train', 1); } else { w.shake = Math.max(w.shake, .6); w.burst(0, ex, .5, ez, 8, 5, .3, COL.white, .6); S('slam', .7); } break;
      case 'leader': S('leader', 1); this.ui.leader?.(e); w.shake = .35; break;
      case 'hail': this.hail = 1.8; S('ice', 1); break;
      case 'phase': S(e.n === 1 ? 'phase1' : 'phase2', 1); this.ui.phase?.(e.n); break;
      case 'chaos': S('chaos', 1); this.ui.chaos?.(e.c); if (e.c === 'disco') this.dance = 2.5; break;
      case 'wave': S('phase1', .8); this.ui.wave?.(e.n); break;
      case 'boss': S('boss', 1); this.ui.boss?.(en); w.shake = .8; break;
      case 'emote': this.ui.emote?.(e); break;
      case 'over': this.ui.over?.(e); break;
    }
  }
  css(side) { return side === this.me ? '#ffd65a' : '#c9a8ff'; }
  ring(x, z, r, c, life = .4, k = 1) { this.fx.push({ k: 'ring', x, z, r, c, t: 0, life, q: k }); }
  beam(a, b, c, w, life) { this.fx.push({ k: 'beam', a, b, c: C(c), w, t: 0, life }); }
  lob(a, b, m, life) { this.fx.push({ k: 'lob', a, b, m, t: 0, life }); }
  boom(e, X, Z) {
    const w = this.w, c = COL[BOOM[e.fx] || 'dirt'] || COL.dirt, big = e.r > 1.5;
    if (e.fx === 'bell') { this.sfx('doorbell', 1); this.ring(X, Z, e.r, '#ffe14a', .4); w.burst(2, X, .5, Z, 12, 5, .08, COL.gold, .5); return; }
    this.ring(X, Z, e.r, e.fx === 'tomato' ? '#ff6a4a' : '#fff1c0', .35); w.burst(0, X, .3, Z, big ? 9 : 4, 2 + e.r * 1.3, .22 + e.r * .07, e.fx === 'fire' || e.fx === 'wurst' ? COL.smoke : c, .7); w.burst(e.fx === 'fire' || e.fx === 'wurst' || e.fx === 'ring' || e.fx === 'flame' ? 2 : 1, X, .3, Z, big ? 16 : 7, 3 + e.r * 1.6, .13, c, .7);
    if (big && e.fx !== 'ring') { w.shake = Math.max(w.shake, Math.min(.75, e.r * .25)); if (e.fx !== 'dust') this.clouds.push({ x: X, z: Z, r: e.r * .8, c: e.fx === 'tomato' ? '#c22a1a' : e.fx === 'pumpkin' ? '#e2741a' : '#2a201a', t: 0, life: 5, s: Math.random() * 6 }); }
    this.sfx(e.fx === 'popcorn' ? 'pop' : e.fx === 'tomato' ? 'splat' : big ? 'boom' : 'pop', big ? 1 : .5);
  }
  death(e, X, Z) {
    const w = this.w, y = e.fly ? 1.7 : .4, u = UNITS[e.uid] || {}, c = [this.col(e.side), ...(DEB[e.uid] || COL.white)];
    if (e.kind === 't') return; w.burst(0, X, y, Z, e.r > .6 ? 9 : 4, 2.4, .2 + e.r * .25, COL.white, .55); w.burst(1, X, y, Z, e.r > .6 ? 16 : 6, 3.4, .08 + e.r * .1, c, .9);
    if (e.r > .7) { w.shake = Math.max(w.shake, .3); this.sfx('dieBig', .8); } else this.sfx('die', .45); const v = this.v.get(e.e); if (v) v.dead = 1; if (u.boss) { w.shake = 1; w.burst(2, X, 1, Z, 40, 8, .2, COL.gold, 1.4); }
  }

  // ---------- Pose je Figur
  pose(e, v, dt, moving, spd) {
    const u = e.u, P = v.pose || (v.pose = {}), t = this.t, id = e.uid, rgd = u.rg > 3; const set = (k, a, b = 0, c = 0, s = 1, y = 0) => { const q = P[k] || (P[k] = [0, 0, 0, 1, 0]); q[0] = a; q[1] = b; q[2] = c; q[3] = s; q[4] = y; };
    if (moving) v.ph += dt * (5 + spd * 5.2); const s = Math.sin(v.ph), walk = moving ? 1 : 0, dn = e.dance > this.s.tick || this.dance > 0;
    v.a += dt; const hs = Math.max(.25, e.hs), wind = e.inR && e.cd < hs * .3 ? 1 - Math.max(0, e.cd) / (hs * .3) : 0, st = v.a < .3 ? 1 - v.a / .3 : 0;
    let arm = -.1 + s * .35 * walk - wind * (rgd ? .5 : 1.5) + st * (rgd ? -.5 : 1); if (hs < .5 && e.inR) arm = Math.sin(t * 26) * .35 - .2;
    if (id === 'katapult') { arm = -wind * .15 + (v.a < .5 ? -1.5 * (1 - v.a / .5) : 0); } if (id === 'laubblaeser' || id === 'siggi' || id === 'horst' || id === 'ketchup') arm = -.05 - st * .15 + (id === 'horst' && e.inR ? Math.sin(t * 40) * .08 : 0);
    if (id === 'wachturm') return P; if (dn) { arm = -2.6 + Math.sin(t * 14) * .5; set('armL', -2.6 - Math.sin(t * 14) * .5); set('head', 0, 0, Math.sin(t * 14) * .3); } else { set('armL', .1 - s * .4 * walk + (hs < .5 && e.inR ? -Math.sin(t * 26) * .3 : 0) - (id === 'schubkarre' ? Math.sin(t * 9) * .3 : 0)); set('head', Math.sin(t * 2 + v.ph) * .04 - wind * .12 + st * .16, Math.sin(t * .9 + e.id) * .1 * (1 - walk), 0); }
    if (id === 'zucchini' || id === 'eroller' || id === 'l_vollgas') arm *= .25; set('armR', arm); set('legR', s * .7 * walk); set('legL', -s * .7 * walk);
    set('jaw', (e.inR ? .25 + Math.sin(t * 9) * .15 : .05) + st * .5 + (v.eat ? .9 * v.eat : 0)); if (v.eat) v.eat = Math.max(0, v.eat - dt * 1.4); if (v.eat) set('head', -.9 * v.eat);
    const fl = Math.sin(t * (FAST.has(id) ? 60 : id === 'storch' ? 9 : 14) + e.id) * (FAST.has(id) ? .5 : .6); set('wingR', 0, 0, (e.fly ? fl : Math.max(0, st) * .9)); set('wingL', 0, 0, -(e.fly ? fl : Math.max(0, st) * .9)); if (id === 'sieglinde' && st === 0) { set('wingR', 0, 0, Math.sin(t * 5) * .08); set('wingL', 0, 0, -Math.sin(t * 5) * .08); }
    v.whl += (moving ? spd : 0) * dt * 4.5; for (const k of ['spinX', 'spinX2', 'spinX3', 'spinX4']) set(k, id === 'schredder' ? t * 5 * (k === 'spinX' ? 1 : -1) : v.whl); for (const k of ['rot1', 'rot2', 'rot3', 'rot4']) set(k, 0, t * (id === 'drohne' ? 34 : 12) * (k === 'rot1' || k === 'rot4' ? 1 : -1)); set('spinY', 0, t * (id === 'drehspiess' ? (e.inR ? 9 : 3) : id === 'rasensprenger' ? 7 : id === 'finanzamt' ? 2.5 : 1.6)); set('tail', 0, 0, Math.sin(t * 9) * .4); set('shell', 0, 0, s * .06 * walk); if (v.boing) { v.boing = Math.max(0, v.boing - dt * 2.4); } set('mat', 0, 0, 0, 1, v.boing ? -Math.sin(v.boing * 12) * .22 * v.boing : 0); set('stack', 0, 0, s * .1); set('rider', st * .3); return P;
  }

  frame(dt, al) {
    const w = this.w, s = this.s; this.t += dt; if (this.dance > 0) this.dance -= dt; this.boxes = [];
    for (const e of s.ents) {
      const v = this.see(e); v.t += dt; if (v.hit > 0) v.hit = Math.max(0, v.hit - dt * 7);
      if (e.kind === 't') { this.towerDraw(e, v, dt); continue; } if (e.dead) continue; if (e.hid && e.side !== this.me && !this.o.watch) continue;
      const x = v.px + (v.cx - v.px) * al, y = v.py + (v.cy - v.py) * al, X = this.X(x), Z = this.Z(y), dx = v.cx - v.px, dy = v.cy - v.py, spd = Math.sqrt(dx * dx + dy * dy) * TPS, bld = e.kind === 'b', moving = !bld && e.mv > 0 && spd > .12, id = e.uid;
      let ty = v.yaw; if (bld) ty = TURRET.has(id) && e.inR ? Math.atan2(e.fyx, -e.fy) : this.me ? Math.PI : 0; else if (e.fyx || e.fy) ty = Math.atan2(e.fyx, -e.fy); let d = ty - v.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; v.yaw += d * Math.min(1, dt * 11);
      const pose = this.pose(e, v, dt, moving, spd), fly = e.fly || e.lift > 0 && !e.fling; v.lift += ((fly ? (HOVER[id] || 1.6) : 0) - v.lift) * Math.min(1, dt * 6); let yy = v.lift, sy = 1, sx = 1, rz = 0, rx = 0, sc = e.scale;
      if (fly) { yy += Math.sin(this.t * 3 + e.id) * .1; rx = moving ? .12 : 0; } else if (moving) { if (WHEEL.has(id)) { yy += Math.abs(Math.sin(v.ph * 1.7)) * .03; rz = Math.sin(v.ph) * .025; } else if (SLIDE.has(id)) { sx = 1 + Math.sin(v.ph * .7) * .05; sy = 1 - Math.sin(v.ph * .7) * .07; } else { const k = Math.min(1, .6 / Math.max(.3, e.r)); yy += Math.abs(Math.sin(v.ph)) * .13 * k; rz = Math.sin(v.ph) * .13 * k; } } else if (!bld) sy = 1 + Math.sin(this.t * 3 + e.id) * .018;
      if (e.charged) rx += .22; const st = v.a < .22 ? 1 - v.a / .22 : 0; let fx = 0, fz = 0; if (st && !bld && e.rg < 2.5) { fx = Math.sin(v.yaw) * st * .22; fz = Math.cos(v.yaw) * st * .22; rx += st * .18; } else if (st) { sy *= 1 - st * .1; sx *= 1 + st * .06; rx -= bld ? 0 : st * .1; }
      if (v.spin) { v.spin = Math.max(0, v.spin - dt * 3); } const yaw = v.yaw + (v.spin ? v.spin * 12.6 : 0) + (e.dance > s.tick || this.dance > 0 ? Math.sin(this.t * 7) * .7 : 0);
      if (e.fling) { const k = Math.min(1, e.fling.t / e.fling.d); yy += Math.sin(k * Math.PI) * (e.leapHit ? 1.1 : 2.6); if (!e.leapHit) rx += k * 6.283; } else e.leapHit = 0;
      // Auftritt: fällt wie eine Spielfigur aufs Brett, federt nach
      if (e.dep > 0 && v.sky && !fly) { const k = Math.min(1, v.t / .28); if (k < 1) { yy += (1 - k) * (1 - k) * 7; } else { if (!v.land) { v.land = 1; w.burst(0, X, .1, Z, 4, 2.2, .16 + e.r * .14, COL.white, .4); } const q = Math.min(1, (v.t - .28) / .3); sy *= 1 - Math.sin(q * Math.PI) * .32 * (1 - q); sx *= 1 + Math.sin(q * Math.PI) * .22 * (1 - q); } } else if (bld && v.t < .35) { const k = v.t / .35; sy *= .2 + .8 * k + Math.sin(k * 3.14) * .25; } else if (e.u.burrow && e.dep > 0) { yy -= Math.min(1.2, e.dep * 1.5); if (Math.random() < dt * 30) w.emit(1, X + (Math.random() - .5), .1, Z + (Math.random() - .5), 0, 3, 0, .12, COL.dirt[0], .5); } else if (v.t < .22) sc *= .3 + .7 * v.t / .22;
      const a = e.clone ? .62 : e.hid ? .5 : e.dep > 0 && fly ? .7 : 1, tc = this.col(e.conf > 0 ? 1 - e.side : e.side), ice = e.ice > 0 ? 1 : e.slowT > 0 && e.slowF < .8 ? .35 : e.cold ? .3 : 0, rage = e.rageT > 0 || e.mad ? .8 : e.fert || e.giant ? .25 + Math.sin(this.t * 5) * .12 : 0, base = e.r * sc / (e.fert ? 1.18 : 1) / (e.scale > 1 ? Math.min(1.2, e.scale) : 1);
      const flash = Math.max(v.hit * .7, 0); w.put(id, { x: X + fx, y: yy + (bld ? 0 : .07), z: Z + fz, yaw, rx, rz, s: sc * (bld ? 1.06 : 1.24 * (this.o.big || 1)), sx, sy, team: tc, flash, ice, rage, a, pose });
      // Standfuß wie bei Tabletop-Figuren; Flieger stehen auf einem dünnen Stab.
      if (!bld) { const rr = base * 1.18 + .08; w.dec.put(X, .025, Z, rr * 1.35, '#000000', .3, 0); w.dec.put(X, .035, Z, rr, tc, fly ? .7 : .95, 6); if (yy > .8 && fly) w.beams.beam(X, .05, Z, X, yy + .1, Z, .035, this.rod || (this.rod = C('#dfe9ee'))); } else { w.dec.put(X, .02, Z, e.r * 1.5, '#000000', .28, 0); w.dec.put(X, .03, Z, e.r * 1.28, tc, .5, 1); }
      if (e.clamp > 0) w.put('clamp', { x: X, y: .1, z: Z, s: e.r * 2, team: tc }); if (e.stun > 0 && e.stun < 90) for (let i = 0; i < 3; i++) { const q = this.t * 5 + i * 2.1; w.glow.put(X + Math.cos(q) * .4, yy + 1.35 * sc, Z + Math.sin(q) * .4, .065, COL.gold[1]); }
      if (e.shield > 0) w.dec.put(X, .05, Z, e.r + .5, '#8fd8f2', .8, 1); if (e.markN > 0 && e.markT > 0) for (let i = 0; i < e.markN; i++) w.bits.put(X - .24 + i * .12, yy + 1.5 * sc, Z, .09, COL.paper[2], .3, .2); if (e.dots.length && Math.random() < dt * 9) w.emit(2, X + (Math.random() - .5) * e.r, yy + .5, Z + (Math.random() - .5) * e.r, 0, 1.2, 0, .1, COL.fire[Math.random() * 3 | 0], .5); if (e.rageT > 0 && Math.random() < dt * 6) w.emit(2, X, yy + .8, Z, (Math.random() - .5), 1.4, (Math.random() - .5), .06, COL.fire[0], .5); if (e.conf > 0 && Math.random() < dt * 8) w.emit(2, X, yy + 1.2, Z, (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, .07, COL.note[Math.random() * 3 | 0], .6);
      if (moving && spd > 1.8 && !fly && Math.random() < dt * 7) w.emit(0, X, .1, Z, 0, .5, 0, .13, COL.dirt[1], .4);
      if (e.u.auraE || e.u.auraA || e.u.taunt) w.dec.put(X, .02, Z, (e.u.auraE || e.u.auraA || { r: e.u.taunt }).r, e.u.auraA ? '#ffe14a' : e.u.taunt ? '#ff6a9a' : e.uid === 'kuehlbox' ? '#8fd8ff' : '#c9c9ff', .2, 5); if (e.uid === 'kugelgrill' && Math.random() < dt * 14) { const q = Math.random() * 6.28; w.emit(2, X + Math.cos(q) * 2 * Math.random(), .2, Z + Math.sin(q) * 2 * Math.random(), 0, 1.6, 0, .11, COL.fire[Math.random() * 3 | 0], .5); }
      if (e.dep > .15 && !e.clone && v.t > .3) this.boxes.push({ k: 'dep', X, Z, y: yy + 1.5 * sc, p: 1 - e.dep }); else if (e.hp < e.maxHp - .5 || e.shield > 0 || bld || e.u.boss) this.boxes.push({ k: 'hp', X, Z, y: yy + (bld ? 1.8 : 1.45) * sc * (e.r > .7 && !bld ? 1.25 : 1), p: e.hp / e.maxHp, side: e.side, w: e.u.boss ? 74 : 16 + e.r * 26, sh: e.shield > 0, boss: e.u.boss });
    }
    this.projDraw(al); this.zoneDraw(dt); this.fxDraw(dt); this.train(al, dt); if (this.hail > 0) { this.hail -= dt; for (let i = 0; i < 3; i++) w.emit(1, (Math.random() - .5) * 18, 9, (Math.random() - .5) * 32, 0, -14, 0, .22, COL.ice[i], .8, { g: 6 }); }
    const A = w.arena.userData.A; if (A.snow && Math.random() < dt * 16) w.emit(2, (Math.random() - .5) * 24, 8, (Math.random() - .5) * 36, .4, -1.4, 0, .06, COL.white[0], 5, { g: 0, dr: 0 }); if ((A.night || A.weird) && Math.random() < dt * 5) w.emit(2, (Math.random() - .5) * 22, .5 + Math.random(), (Math.random() - .5) * 34, (Math.random() - .5), .3, (Math.random() - .5), .05, A.weird ? COL.note[Math.random() * 3 | 0] : COL.gold[1], 3, { g: -.05, dr: .3 });
  }
  towerDraw(e, v, dt) {
    const w = this.w, X = this.X(e.x), Z = this.Z(e.y), tc = this.col(e.side), face = this.me ? Math.PI : 0, sk = this.skins[e.side] || 0; v.a += dt;
    if (e.dead) { w.put('ruine', { x: X, y: 0, z: Z, yaw: 0, s: e.hq ? 1.7 : 1.05, team: tc }); if (Math.random() < dt * 3) w.emit(0, X + (Math.random() - .5), .4, Z + (Math.random() - .5), 0, 1, 0, .22, COL.smoke[0], 1.4); return; }
    const flash = v.hit * .35, ice = e.slowT > 0 ? .5 : 0, st = v.a < .25 ? 1 - v.a / .25 : 0; w.dec.put(X, .02, Z, e.r * 1.9, '#000000', .3, 0); w.dec.put(X, .03, Z, e.r * 1.35, tc, .5, 1);
    w.put(e.hq ? 'laube' : 'wachturm', { x: X, y: 0, z: Z, yaw: face, s: e.hq ? 1.06 : 1, team: tc, flash, ice });
    const tg = e.inR && this.s.get(e.tgt), yaw = tg ? Math.atan2(tg.x - e.x, -(tg.y - e.y)) : e.side === 0 ? Math.PI : 0; let d = yaw - v.yaw; while (d > 3.1416) d -= 6.2832; while (d < -3.1416) d += 6.2832; v.yaw += d * Math.min(1, dt * 8);
    const P = v.pose || (v.pose = { armR: [0, 0, 0, 1, 0], armL: [0, 0, 0, 1, 0], head: [0, 0, 0, 1, 0] }); P.armR[0] = -.9 - st * .9; P.armL[0] = e.jam > 0 ? -2.6 : -.3; P.head[2] = Math.sin(this.t * 1.4 + e.id) * .06;
    const ld = e.hq && this.o.leaders && this.o.leaders[e.side]; w.put(ld ? 'l_' + ld : 'wachzwerg', { x: X, y: e.hq ? 2.28 : 1.6, z: Z + (e.hq ? 0 : 0), yaw: v.yaw, s: e.hq ? .92 : .95, sy: 1 - st * .12 + Math.sin(this.t * 2.6 + e.id) * .015, team: tc, flash, pose: P });
    if (!e.awake) { const k = this.t * .6 % 1; this.boxes.push({ k: 'zz', X: X + .8, Z, y: 3.8 + k, a: 1 - k }); } if (e.jam > 0 && Math.random() < dt * 12) w.emit(2, X + (Math.random() - .5) * 1.6, 1.6, Z + .6, 0, 1, 0, .06, COL.gold[1], .4); if (e.hp < e.maxHp * .4 && Math.random() < dt * 4) w.emit(0, X + .4, 1.8, Z, 0, 1.4, 0, .24, COL.smoke[2], 1.2);
    this.boxes.push({ k: 'tw', X, Z, y: e.hq ? 0 : 0, p: e.hp / e.maxHp, hp: Math.ceil(e.hp), side: e.side, hq: e.hq, awake: e.awake, inv: this.s.players[e.side].invuln });
  }
  projDraw(al) {
    const w = this.w; for (const p of this.s.proj) {
      const x = p.lx === undefined ? p.x : p.lx + (p.x - p.lx) * al, y = p.ly === undefined ? p.y : p.ly + (p.y - p.ly) * al, X = this.X(x), Z = this.Z(y), tc = this.col(p.side);
      if (p.roll) { if (p.m === 'braten') { w.put('pr_braten', { x: X, y: .55, z: Z, s: p.w / 1.3, team: tc, pose: { spinX: [this.t * 9 * (p.side ? 1 : -1), 0, 0] } }); w.dec.put(X, .02, Z, p.w * 1.1, '#000', .35, 0); if (Math.random() < .5) w.emit(0, X + (Math.random() - .5) * 2.4, .1, Z, 0, .8, 0, .2, COL.dirt[1], .4); } else for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .5 + (i % 5) * .5; w.put('pr_kraehe', { x: X + Math.cos(a + this.t) * r, y: 1 + (i % 4) * .5, z: Z + Math.sin(a * 1.3) * 1.3, yaw: p.side ? 0 : Math.PI, s: .95, team: tc, pose: { wingR: [0, 0, Math.sin(this.t * 22 + i) * .8], wingL: [0, 0, -Math.sin(this.t * 22 + i) * .8] } }); } continue; }
      const D = Math.hypot(p.tx - p.sx, p.ty - p.sy) || 1, k = Math.min(1, Math.hypot(x - p.sx, y - p.sy) / D), h0 = p.src.kind === 't' ? (p.src.hq ? 3.2 : 2.3) : p.fly ? 1.8 : p.src.kind === 'b' ? 1.1 : .75, h1 = p.tfly ? 1.8 : .5; let yy = h0 + (h1 - h0) * k + Math.sin(k * Math.PI) * (p.arc ? 3.4 : p.src.kind === 't' ? .5 : .25); const yaw = Math.atan2(p.tx - p.sx, -(p.ty - p.sy)), spin = ['slipper', 'pot', 'can', 'popcorn', 'gnome', 'paper', 'ticket', 'note'].includes(p.m);
      w.put('pr_' + p.m, { x: X, y: yy, z: Z, yaw, rx: spin ? this.t * 13 : 0, s: 1.15, team: tc }); w.dec.put(X, .02, Z, .3, '#000', .3, 0); if (p.m === 'flame' && Math.random() < .6) w.emit(2, X, yy, Z, 0, .4, 0, .1, COL.fire[Math.random() * 3 | 0], .3); if (p.m === 'jet') w.beams.beam(X, yy, Z, this.X(p.sx + (x - p.sx) * .5), h0 + (yy - h0) * .5, this.Z(p.sy + (y - p.sy) * .5), .08, COL.water[0]); if (p.m === 'spore' && Math.random() < .5) w.emit(2, X, yy, Z, 0, .2, 0, .07, COL.hole[Math.random() * 3 | 0], .4);
    }
  }
  zoneDraw(dt) {
    const w = this.w; for (const z of this.s.zones) {
      const f = z.z.fx || z.z.k, q = ZONE[f] || ['#ffffff', 2], a = Math.min(1, z.t * 1.6, (z.max - z.t) * 5 + .2), X = this.X(z.x), Z = this.Z(z.y), mine = z.side === this.me; w.dec.put(X, z.z.trail ? .015 : .028, Z, z.r, q[0], a * (z.z.trail ? .5 : .75), q[1], z.id); if (z.z.trail) { if (f === 'fire' && Math.random() < dt * 5) w.emit(2, X + (Math.random() - .5), .1, Z + (Math.random() - .5), 0, 1.3, 0, .12, COL.fire[Math.random() * 3 | 0], .5); continue; } w.dec.put(X, .03, Z, z.r, w.team[mine ? 0 : 1], a * .8, 1); const R = () => { const g = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r * .92; return [X + Math.cos(g) * r, Z + Math.sin(g) * r]; }, rate = z.r * z.r * dt;
      if (f === 'smoke' && Math.random() < rate * 2.2) { const p = R(); w.emit(0, p[0], .3, p[1], 0, .7, 0, .5, COL.smoke[Math.random() * 3 | 0], 1.6, { grow: .7, g: -.2 }); } if (f === 'mold' && Math.random() < rate * 1.6) { const p = R(); w.emit(0, p[0], .2, p[1], 0, .6, 0, .26, [COL.green[1], C0.mold][Math.random() * 2 | 0], 1.3); } if (f === 'fire' && Math.random() < rate * 2.4) { const p = R(); w.emit(2, p[0], .1, p[1], 0, 1.8, 0, .2, COL.fire[Math.random() * 3 | 0], .6); } if (f === 'sauce' && Math.random() < rate * 1.2) { const p = R(); w.emit(2, p[0], .1, p[1], 0, 1.6, 0, .09, COL.fire[Math.random() * 2 | 0], .7); } if (f === 'hole') for (let i = 0; i < 2; i++) { const g = Math.random() * 6.28; w.emit(2, X + Math.cos(g) * z.r, .3 + Math.random(), Z + Math.sin(g) * z.r, -Math.cos(g) * z.r * 2.2, 0, -Math.sin(g) * z.r * 2.2, .1, COL.hole[i], .42, { g: 0, dr: .1 }); }
      if (f === 'nettle') { const n = Math.round(z.r * z.r * 2.4), gr = Math.min(1, (z.max - z.t) * 4, z.t * 3); for (let i = 0; i < n; i++) { const g = i * 2.4, r = Math.sqrt(i / n) * z.r * .93; w.bits.put(X + Math.cos(g) * r, .24 * gr, Z + Math.sin(g) * r, .07, COL.green[i % 3], Math.sin(this.t * 3 + i) * .2, g, .55 * gr, .16); } }
    }
    let j = 0; for (const c of this.clouds) { c.t += dt; if (c.t < c.life) { this.clouds[j++] = c; w.dec.put(c.x, .018, c.z, c.r, c.c, .5 * (1 - c.t / c.life), 3, c.s); } } this.clouds.length = j;
  }
  fxDraw(dt) {
    const w = this.w; let j = 0; for (const f of this.fx) {
      f.t += dt; if (f.t >= f.life) continue; this.fx[j++] = f; const k = Math.max(0, f.t / f.life);
      if (f.k === 'ring') w.dec.put(f.x, .05, f.z, f.q === 5 ? f.r : f.r * (.35 + .65 * Math.sqrt(k)), f.c, f.q === 5 ? .9 : 1 - k, f.q);
      else if (f.k === 'beam') { const a = f.a, b = f.b, m = 1 - k; w.beams.beam(this.X(a.x), (a.fly ? 1.9 : a.kind === 'b' ? 1.2 : .8), this.Z(a.y), this.X(b.x), b.fly ? 1.8 : .5, this.Z(b.y), f.w * m + .02, f.c); }
      else if (f.k === 'hook') { const a = this.ent(f.a), b = this.ent(f.b); if (a && b) w.beams.beam(this.X(a.x), 1.4, this.Z(a.y), this.X(b.x), .8, this.Z(b.y), .035, COL.white[0]); }
      else if (f.k === 'lob') w.put('pr_' + f.m, { x: this.X(f.a.x + (f.b.x - f.a.x) * k), y: .7 + Math.sin(k * 3.14) * .8, z: this.Z(f.a.y + (f.b.y - f.a.y) * k), s: 1, yaw: 0, team: w.team[0] });
      else if (f.k === 'fall') { const y = (1 - k) * 12; w.glow.put(f.x + (1 - k) * 3, y, f.z, .45, COL.fire[1]); w.emit(2, f.x + (1 - k) * 3, y, f.z, 0, 1, 0, .28, COL.fire[Math.random() * 3 | 0], .35); }
      else if (f.k === 'wave' && f.t > 0) { const X = f.x + Math.sin(f.a) * f.d, Z = f.z - Math.cos(f.a) * f.d, c = Math.cos(f.a), s = Math.sin(f.a), L = f.w * .7; w.beams.beam(X - c * L, .7, Z - s * L, X + c * L, .7, Z + s * L, .1 * (1 - k), COL.note[0]); }
    } this.fx.length = j;
  }
  train(al, dt) {
    const w = this.w, t = this.s.train, S = this.s; const down = t || (S.trainEvery > 0 && !S.over && S.trainAt - S.tick < 60); this.gateT += ((down ? 1 : 0) - this.gateT) * Math.min(1, dt * 5); w.arena.userData.arms.forEach(a => a.rotation.z = (1 - this.gateT) * 1.35);
    if (down && Math.sin(this.t * 14) > 0) for (const g of S.gates) for (const z of [1.02, -1.02]) w.glow.put(g - 9 + GW + .02, .98, z, .14, COL.fire[0]);
    if (!t) return; const x = this.X(t.lx + (t.x - t.lx) * al), d = t.v > 0 ? 1 : -1; w.put('lok', { x, y: .05 + Math.abs(Math.sin(this.t * 24)) * .03, z: 0, yaw: d > 0 ? 0 : Math.PI, s: 1.1, team: w.team[0] }); w.put('waggon', { x: x - d * 3.1, y: .05, z: 0, yaw: 0, s: 1.1, team: w.team[0] }); w.put('waggon2', { x: x - d * 6.1, y: .05, z: 0, yaw: 0, s: 1.1, team: w.team[0] }); for (let i = 0; i < 2; i++) w.emit(0, x + d * .9, 2, (Math.random() - .5) * .2, -d * 2, 2, 0, .3, COL.white[i], 1); w.shake = Math.max(w.shake, .22);
  }
  // Lebensbalken und Texte auf einer 2D-Fläche über der Szene
  overlay(dt) {
    const c = this.cx, w = this.w, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w.vw * dpr), Hh = Math.round(w.vh * dpr); if (this.cv.width !== W || this.cv.height !== Hh) { this.cv.width = W; this.cv.height = Hh; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w.vw, w.vh); const px = Math.abs(w.project(1, 0, 0)[0] - w.project(0, 0, 0)[0]) / 20; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const b of this.boxes) {
      const [x, y] = w.project(b.X, b.y, b.Z);
      if (b.k === 'hp') { const L = b.w * px, h = (b.boss ? 7 : 4.4) * Math.max(.8, px); c.fillStyle = 'rgba(20,16,24,.78)'; rr(c, x - L / 2 - 1.5, y - 1.5, L + 3, h + 3, 3); c.fill(); c.fillStyle = b.sh ? '#9be4ff' : this.css(b.side) === '#ffd65a' ? '#ffbf14' : '#a071ff'; rr(c, x - L / 2, y, Math.max(1, L * b.p), h, 2); c.fill(); }
      else if (b.k === 'dep') { const r = 7 * px; c.lineWidth = 3 * px; c.strokeStyle = 'rgba(20,16,24,.6)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, r, -1.57, -1.57 + 6.283 * b.p); c.stroke(); }
      else if (b.k === 'zz') { c.globalAlpha = b.a; c.font = `400 ${15 * px}px "Bagel Fat One"`; c.lineWidth = 4 * px; c.strokeStyle = '#17352c'; c.strokeText('z', x, y); c.fillStyle = '#fff'; c.fillText('z', x, y); c.globalAlpha = 1; }
      else if (b.k === 'tw') { const near = b.side === this.me, [tx, ty] = w.project(b.X, near ? 0 : b.hq ? 5.0 : 4.2, near ? b.Z + (this.me ? -1 : 1) * (b.hq ? 1.5 : 1.35) : b.Z); const L = (b.hq ? 64 : 48) * px, h = 7 * px, yy = near ? ty + 3 : Math.max(8, ty - 8); c.fillStyle = '#17241f'; rr(c, tx - L / 2 - 2, yy - 2, L + 4, h + 4, 4); c.fill(); c.fillStyle = near ? '#ffbf14' : '#a071ff'; rr(c, tx - L / 2, yy, Math.max(1, L * b.p), h, 3); c.fill(); if (!b.inv && (b.p < 1 || b.awake)) { c.font = `600 ${11.5 * Math.max(.85, px)}px "Barlow Semi Condensed"`; c.lineWidth = 3; c.strokeStyle = '#17241f'; const q = yy + h / 2 + .5; c.strokeText(b.hp, tx, q); c.fillStyle = '#fff'; c.fillText(b.hp, tx, q); } }
    }
    let j = 0; for (const t of this.txt) { t.t += dt; if (t.t >= t.life) continue; this.txt[j++] = t; const k = t.t / t.life, [x, y] = w.project(t.x, t.y + k * .9, t.z), z = Math.min(1, t.t * 9) * (1 + Math.max(0, .12 - t.t) * 3); c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; c.font = `400 ${t.size * Math.max(.85, px) * z}px "Bagel Fat One"`; c.lineWidth = 4; c.strokeStyle = '#17241f'; c.strokeText(t.str, x, y); c.fillStyle = t.col; c.fillText(t.str, x, y); } this.txt.length = j; c.globalAlpha = 1;
  }
}
const C0 = { mold: C('#b9d85a') };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
export { TEAM };
