// Deterministische Kampf-Simulation. Nur + - * / und sqrt, damit jedes Gerät exakt dasselbe rechnet
// (wichtig für Online-Duelle und Replays). Kein DOM, kein Rendering: das liest nur den Zustand und `ev`.
import { UNITS, CARD, SURPRISE, FACTIONS } from './cards.js';
import { BAL } from './balance.js';

export const TPS = 20, DT = 1 / TPS;
export const W = 18, H = 32, MID = 16, S0 = 15, S1 = 17, GW = 1.35;
export const GATES = { zwei: [3.5, 14.5], drei: [3, 9, 15], mitte: [9], weit: [2, 16], vier: [2.2, 6.8, 11.2, 15.8] };
export const TOWER_X = [3.5, 14.5];

// Level-Skala: jedes Level +10 % auf Leben und Schaden.
export const SCALE = [1, 1]; for (let i = 2; i <= 30; i++) SCALE[i] = Math.round(SCALE[i - 1] * 1.1 * 1e6) / 1e6;

const sqrt = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (ax, ay, bx, by) => { const x = ax - bx, y = ay - by; return sqrt(x * x + y * y); };

export class Rng {
  constructor(s) { this.s = (s >>> 0) || 1; }
  n() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  i(n) { return Math.floor(this.n() * n); }
  r(a, b) { return a + (b - a) * this.n(); }
  pick(a) { return a[this.i(a.length)]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.i(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
}

export const CHAOS = {
  riesen: 'Riesenwuchs: alle Truppen werden riesig', zipfel: 'Es regnet Zipfel', kaffee: 'Kaffeeflut: +5 für alle',
  seiten: 'Seitenwechsel: alle Truppen laufen über', wurst: 'Bockwurst-Bombardement', disco: 'Zwangsdisco', eis: 'Kälteeinbruch',
  turbo: 'Koffeinschock: alles rennt', zug: 'Sonderzug', kuerbis: 'Kürbis-Lieferung für beide', schweben: 'Schwerkraft macht Pause', tausch: 'Bäumchen wechsel dich',
};

export function costOf(id, p) {
  const c = CARD[id];
  if (id === 'kopie') return p && p.last ? min(10, CARD[p.last].cost + 1) : 99;
  return c.cost;
}

export class Sim {
  constructor(o) {
    this.o = o; this.rng = new Rng(o.seed); this.tick = 0; this.nid = 1;
    this.gates = GATES[o.gates || 'zwei']; this.mods = o.mods || {};
    this.main = (o.main ?? 180) * TPS; this.ot = (o.ot ?? 90) * TPS; this.phase = 0; // 0 normal, 1 Feierabend, 2 Nachspiel
    this.trainEvery = (o.trainEvery ?? 36) * TPS; this.trainAt = this.trainEvery; this.train = null;
    this.ents = []; this.proj = []; this.zones = []; this.later = []; this.ev = []; this.over = null; this.eff = {};
    this.players = o.players.map((p, i) => this.initPlayer(p, i));
    this.players.forEach((p, i) => { if (!p.noBase) this.initBase(i); });
    if (this.mods.chaos) this.chaosAt = 14 * TPS;
    if (o.waves) this.wave = 0, this.waveAt = 4 * TPS;
    if (o.boss) this.later.push({ t: 40, f: () => { const b = this.spawn(1, o.boss, o.bossLvl || 1, 9, 24); this.ev.push({ k: 'boss', e: b.id }); } });
  }

  initPlayer(p, i) {
    const d = p.deck.slice(), fac = {};
    for (const c of d) { const f = CARD[c].fac; fac[f] = (fac[f] || 0) + 1; }
    const bonus = {}; for (const f in fac) if (fac[f] >= 4) bonus[f] = 1;
    this.rng.shuffle(d);
    // Kein unspielbarer Start: Kopie nie auf der Starthand.
    const k = d.indexOf('kopie'); if (k >= 0 && k < 5) { d[k] = d[7]; d[7] = 'kopie'; }
    return {
      i, name: p.name, bonus, hand: d.slice(0, 4), q: d.slice(4), lv: p.levels || {}, lvl: p.lvl || 1, fert: p.fert, fertN: 0,
      coffee: (this.mods.startCoffee ?? 5) + (bonus.nachbar ? 2 : 0), rate: (p.rate || 1) * (this.mods.coffee || 1), leader: p.leader, charge: 0, need: p.need || 15,
      hats: 0, last: null, block: 0, noBase: p.noBase, hpMul: p.hpMul || 1, dmgMul: p.dmgMul || 1, inf: p.inf, invuln: p.invuln, spent: 0, played: 0, dealt: 0, towerDmg: 0, kills: 0, abUsed: 0, use: {},
    };
  }
  initBase(i) {
    const p = this.players[i], y = v => i ? H - v : v, k = SCALE[p.lvl] * (p.bonus.zwerg ? 1.08 : 1) * p.hpMul, d = SCALE[p.lvl] * p.dmgMul;
    const mk = (x, yy, hp, dmg, hs, rg, r, hq) => this.add({ kind: 't', hq, side: i, uid: hq ? 'laube' : 'wachturm', x, y: y(yy), r, m: 1e9, hp: hp * k, maxHp: hp * k, dmg: dmg * d, hs, rg, tg: 'a', awake: !hq, dep: 0, u: { b: 1, pr: hq ? 'pot' : 'stone', ps: 14, tower: 1 } });
    p.hq = mk(9, 3, 3300, 62, 1, 6.8, 1.6, 1);
    p.towers = TOWER_X.map(x => mk(x, 6.5, 1950, 58, .8, 7.4, 1.2, 0));
  }
  add(e) {
    e.id = this.nid++; e.cd = 0; e.tgt = 0; e.born = this.tick; e.stun = 0; e.slowT = 0; e.slowF = 1; e.rageT = 0; e.rageF = 1; e.root = 0; e.dots = []; e.markN = 0; e.markT = 0; e.conf = 0; e.shield = 0; e.fx = 0;
    e.vx = e.vy = 0; e.fyx = 0; e.fy = e.side ? -1 : 1; e.atk = 0; e.iceN = 0; e.moved = 0; e.mDmg = e.mSp = e.mAs = 1; e.scale = 1; e.jam = 0; e.lift = 0; e.kills = 0;
    this.ents.push(e); return e;
  }
  get(id) { if (!id) return null; const E = this.ents; let a = 0, b = E.length - 1; while (a <= b) { const m = (a + b) >> 1, v = E[m].id; if (v === id) return E[m].dead ? null : E[m]; if (v < id) a = m + 1; else b = m - 1; } return null; }
  side(e) { return e.conf > 0 ? 1 - e.side : e.side; }

  spawn(side, uid, lvl, x, y, o = {}) {
    const u = UNITS[uid], p = this.players[side], b = BAL[uid] || 1, s = SCALE[clamp(lvl | 0, 1, 30)];
    let hp = u.hp * s * b * p.hpMul, dmg = (u.dmg || 0) * s * b * p.dmgMul;
    if (!u.b && p.bonus.kompost) hp *= 1.05;
    if (o.fert) { hp *= 1.4; dmg *= 1.2; }
    const e = this.add({
      kind: u.b ? 'b' : 'u', side, uid, u, lvl, s: s * b * p.dmgMul, card: o.card, x: clamp(x, .5, W - .5), y: clamp(y, .5, H - .5), r: u.r * (o.fert ? 1.18 : 1), m: u.b ? 1e9 : u.m, hp, maxHp: hp, dmg, hs: u.hs || 1, sp: u.sp || 0, rg: u.rg || .8, tg: u.tg || 'g', fly: !!u.fly, jump: !!u.jump,
      dep: o.dep ?? 1, hid: !!u.hidden, clone: o.clone, fert: !!o.fert,
    });
    if (!u.b && !e.fly && !e.jump && e.y > S0 && e.y < S1 && this.inGate(e.x, .15) === null) e.y = e.y < MID ? S0 : S1;
    if (o.fert) e.scale = 1.3; if (u.tramp) this.tramps = true;
    if (u.life) e.decay = hp / (u.life * (p.bonus.amt ? 1.25 : 1));
    if (u.spawn) e.spT = u.spawn.first ?? u.spawn.every;
    if (u.pulse) e.puT = u.pulse.first ?? u.pulse.every;
    if (u.gen) e.genT = u.gen.every; if (u.drain) e.genT = u.drain.every;
    if (u.layers) e.layers = u.layers;
    if (u.revive) e.lives = u.revive.n;
    if (u.sprout) e.spH = 1 - u.sprout.step;
    if (u.repair) e.pool = u.repair.pool * s;
    if (u.hook) e.hkT = 1; if (u.leap) e.lpT = 0; if (u.steal) e.stT = 0;
    if (u.roam) { e.roam = u.roam; const q = this.rng.r(-.7, .7); e.dx = q; e.dy = (side ? -1 : 1) * sqrt(1 - q * q); }
    if (o.clone) { e.hp = e.maxHp = 1; e.shield = 0; }
    if (u.burrow && !o.noBurrow) e.dep = max(e.dep, .9);
    this.ev.push({ k: 'spawn', e: e.id, card: o.card, src: o.src });
    return e;
  }

  // ---------- Karten spielen
  canPlace(pi, id, x, y) {
    const c = CARD[id]; if (!c || !(x >= 0 && x <= W && y >= 0 && y <= H)) return false;
    let cc = c; if (id === 'kopie') { const l = this.players[pi].last; if (!l) return false; cc = CARD[l]; }
    if (cc.type === 'z' && !(cc.spell.own)) return true;
    if (cc.unit && UNITS[cc.unit].burrow) return y > .8 && y < H - .8 && !this.blockedBy(x, y, .3);
    const yy = pi ? H - y : y;
    if (yy <= S0 - .3) return cc.type !== 't' || true;
    // Gefallener Wachturm öffnet die gegnerische Ecke.
    if (yy < S1 + .3 || yy > 22) return false;
    const en = this.players[1 - pi]; if (en.noBase) return false;
    return (x < 9 && en.towers[0].dead) || (x >= 9 && en.towers[1].dead);
  }
  blockedBy(x, y, r) { for (const e of this.ents) if (!e.dead && e.kind !== 'u' && !e.u.soft && dist(x, y, e.x, e.y) < e.r + r) return e; return null; }
  freeSpot(x, y, r, side) {
    for (let k = 0; k < 40; k++) {
      const b = this.blockedBy(x, y, r); if (!b) break;
      let dx = x - b.x, dy = y - b.y, d = sqrt(dx * dx + dy * dy); if (d < .01) { dx = .6; dy = side ? -.8 : .8; d = 1; }
      x = clamp(b.x + dx / d * (b.r + r + .05), r, W - r); y = clamp(b.y + dy / d * (b.r + r + .05), r, H - r);
      if (k % 6 === 5) x = clamp(x + (k % 12 === 5 ? .9 : -.9), r, W - r);
    }
    return [x, y];
  }
  play(pi, id, x, y) {
    const p = this.players[pi], hi = p.hand.indexOf(id); if (hi < 0) return false;
    const cost = costOf(id, p);
    if (!p.inf && p.coffee < cost - 1e-6) return false;
    if (!this.canPlace(pi, id, x, y)) return false;
    if (!p.inf) p.coffee -= cost;
    p.spent += cost; p.played++; p.charge = min(p.need, p.charge + cost); p.use[id] = (p.use[id] || 0) + 1;
    const nx = p.q.shift(); p.hand[hi] = nx; p.q.push(id);
    let real = id, lv = p.lv[id] || 1;
    if (id === 'kopie') { real = p.last; } else p.last = id;
    this.ev.push({ k: 'play', p: pi, c: real, x, y, cost });
    let fert = false; if (p.fert === id) { p.fertN++; if (p.fertN % 3 === 0) fert = true; }
    this.cast(pi, real, lv, x, y, fert);
    if (this.mods.twins && CARD[real].type === 't') this.cast(pi, real, lv, clamp(x + (x < 9 ? 1.6 : -1.6), 1, W - 1), y, false);
    return true;
  }
  cast(pi, id, lv, x, y, fert) {
    const c = CARD[id], u = c.unit && UNITS[c.unit], dir = pi ? -1 : 1;
    if (c.type === 'g') { [x, y] = this.freeSpot(x, y, u.r, pi); this.spawn(pi, c.unit, lv, x, y, { card: id, fert }); return; }
    if (c.type === 't') {
      const dep = c.queue ? .5 : 1;
      for (let i = 0; i < c.n; i++) {
        let ox = 0, oy = 0;
        if (c.n > 1 && !c.queue) { const row = Math.floor(i / 4), inRow = min(4, c.n - row * 4), k = i % 4; const g = u.r * 2 + .16; ox = (k - (inRow - 1) / 2) * g; oy = -row * g * dir + (k % 2) * .12; }
        const go = () => { const f = this.freeSpot(clamp(x + ox, u.r, W - u.r), y + oy, u.fly ? -9 : u.r * .6, pi); this.spawn(pi, c.unit, lv, f[0], f[1], { card: id, fert, dep }); };
        if (c.queue && i) this.later.push({ t: this.tick + Math.round(i * c.queue * TPS), f: go }); else go();
      }
      return;
    }
    this.spell(pi, c, lv, x, y, fert);
  }
  spell(pi, c, lv, x, y, fert) {
    const z = c.spell, p = this.players[pi], s = SCALE[lv] * (BAL[c.id] || 1) * p.dmgMul * (p.bonus.grill ? 1.12 : 1) * (fert ? 1.3 : 1), en = 1 - pi, r = (z.r || 0) * (fert ? 1.2 : 1);
    if (z.k === 'blast') {
      this.ev.push({ k: 'cast', fx: z.fx, x, y, r, t: z.delay, p: pi });
      this.later.push({ t: this.tick + Math.round(z.delay * TPS), f: () => { this.ev.push({ k: 'boom', fx: z.fx, x, y, r }); this.area(pi, x, y, r, z.d * s, { air: 1, tw: z.tw, stun: z.stun, dot: z.dot && { d: z.dot.d * s, t: z.dot.t }, spell: 1, kb: z.kb }); } });
    } else if (z.k === 'zone') this.zone(pi, x, y, r, z.t, { ...z, r, dps: (z.dps || 0) * s });
    else if (z.k === 'roll') this.proj.push({ id: this.nid++, roll: 1, side: pi, x, y, sx: x, sy: y, vy: (pi ? -1 : 1) * z.sp, w: z.w * (fert ? 1.2 : 1), left: z.len, d: z.d * s, kb: z.kb, air: z.air, m: z.m, hit: {}, tw: .35 });
    else if (z.k === 'summon') {
      this.ev.push({ k: 'dig', x, y, t: z.delay });
      this.later.push({ t: this.tick + Math.round(z.delay * TPS), f: () => { for (let i = 0; i < z.n; i++) { const q = [[0, .7], [-.7, -.4], [.7, -.4], [0, -1.2]][i % 4]; const f = this.freeSpot(clamp(x + q[0], .5, W - .5), clamp(y + q[1], .5, H - .5), .3, pi); this.spawn(pi, z.u, lv, f[0], f[1], { dep: .3, fert }); } } });
    } else if (z.k === 'clamp' || z.k === 'tow') {
      let best = null, bs = -1;
      for (const e of this.ents) if (!e.dead && e.kind === 'u' && this.side(e) === en && !e.u.boss && dist(x, y, e.x, e.y) <= r + e.r) { const v = e.hp + e.dmg / e.hs * 4; if (v > bs) { bs = v; best = e; } }
      this.ev.push({ k: z.k, x, y, r, e: best ? best.id : 0 });
      if (best) {
        this.hurt(null, best, z.d * s, { spell: 1, by: pi });
        if (!best.dead) { if (z.k === 'clamp') { best.root = max(best.root, z.t); best.clamp = best.root; } else { best.x = clamp(best.x, 2.2, W - 2.2); best.y = best.side ? H - 9 : 9; const f = this.freeSpot(best.x, best.y, best.r, best.side); best.x = f[0]; best.y = f[1]; best.tgt = 0; best.gate = null; best.moved = 0; best.stun = max(best.stun, .6); this.ev.push({ k: 'towed', e: best.id, x: best.x, y: best.y }); } }
      }
    } else if (z.k === 'clone') {
      this.ev.push({ k: 'clone', x, y, r });
      for (const e of this.ents.slice()) if (!e.dead && e.kind === 'u' && e.side === pi && !e.clone && !e.u.boss && dist(x, y, e.x, e.y) <= r + e.r) this.spawn(pi, e.uid, e.lvl || lv, e.x + (e.x < 9 ? .7 : -.7), e.y, { clone: 1, dep: .2, noBurrow: 1 });
    }
  }
  zone(side, x, y, r, t, z) { this.zones.push({ id: this.nid++, side, x, y, r, t, max: t, z, acc: 0 }); this.ev.push({ k: 'zone', fx: z.fx || z.k, x, y, r, t, side }); }

  useLeader(pi) {
    const p = this.players[pi]; if (!p.leader || p.charge < p.need) return false;
    p.charge = 0; p.abUsed++; const l = p.leader, en = 1 - pi, s = SCALE[p.lvl];
    this.ev.push({ k: 'leader', p: pi, l });
    const mine = this.ents.filter(e => !e.dead && e.side === pi), foes = this.ents.filter(e => !e.dead && this.side(e) === en && e.kind === 'u');
    if (l === 'heinz') { for (const e of foes) { const yy = pi ? H - e.y : e.y; if (yy < 17.5) { this.push(e, 0, pi ? -1 : 1, 5); e.stun = max(e.stun, 1); } } }
    else if (l === 'zora') { const gx = this.gates[this.rng.i(this.gates.length)], y = pi ? H - 13 : 13; [[-.8, 0], [.8, 0], [-.4, -.9], [.4, -.9]].forEach(q => this.spawn(pi, 'spatenzwerg', p.lvl, gx + q[0], y + q[1], { dep: .5 })); this.ev.push({ k: 'dig', x: gx, y, t: .3 }); }
    else if (l === 'gerlinde') { for (const e of mine) if (e.kind !== 'b') this.heal(e, e.maxHp * (e.kind === 't' ? .05 : .35)); }
    else if (l === 'kalle') { let b = null, v = -1; for (const e of mine) if (e.kind === 'u' && !e.giant && !e.clone && e.maxHp + e.dmg * 3 > v) { v = e.maxHp + e.dmg * 3; b = e; } if (b) { b.giant = 1; b.maxHp *= 2; b.hp = min(b.maxHp, b.hp * 2 + b.maxHp * .1); b.dmg *= 1.4; b.scale *= 1.45; b.r *= 1.2; this.ev.push({ k: 'grow', e: b.id }); } }
    else if (l === 'akribia') this.players[en].block = 6;
    else if (l === 'vollgas') { for (const e of mine) if (e.kind === 'u') { e.rageT = max(e.rageT, 6); e.rageF = max(e.rageF, 1.45); } }
    else if (l === 'hildegard') { this.ev.push({ k: 'hail' }); for (let i = 0; i < 4; i++) this.later.push({ t: this.tick + 6 + i * 7, f: () => { for (const e of this.ents) if (!e.dead && this.side(e) === en && !e.hid) this.hurt(null, e, 42 * s * (e.kind === 't' ? .4 : 1), { spell: 1, by: pi }); } }); }
    else if (l === 'professor') { for (const e of foes) { e.slowF = min(e.slowT > 0 ? e.slowF : 1, .5); e.slowT = max(e.slowT, 5); } for (const e of this.ents) if (!e.dead && e.side === en && e.kind !== 'u') { e.slowF = .5; e.slowT = 5; } }
    return true;
  }

  // ---------- Schaden, Heilung, Tod
  heal(e, v) { if (e.dead || e.hp >= e.maxHp) return; const h = min(v, e.maxHp - e.hp); e.hp += h; if (h > 3) this.ev.push({ k: 'heal', e: e.id, v: h }); }
  hurt(src, e, v, o = {}) {
    if (e.dead || v <= 0) return 0;
    const by = src ? src.side : o.by;
    if (e.kind === 't' && this.players[e.side].invuln) { if (by !== undefined) { this.players[by].towerDmg += v; this.players[by].dealt += v; } if (!o.dot) this.ev.push({ k: 'hit', e: e.id, v, dot: o.dot }); return v; }
    if (e.dep > .55 && e.u.burrow) return 0;
    if (src && src.mDmg) v *= src.mDmg;
    if (e.markT > 0 && !o.pure) v *= 1 + e.markN * e.markF;
    if (e.layers > 0 && !o.dot) { e.layers--; this.ev.push({ k: 'layer', e: e.id }); if (src && e.u.cry && src.kind === 'u') this.slow(src, e.u.cry); return 0; }
    if (e.u.armor && !o.dot) v = max(v * .25, v - e.u.armor * (e.s || 1));
    if (e.hq && !e.awake) { e.awake = true; this.ev.push({ k: 'wake', e: e.id }); }
    if (e.shield > 0) { const a = min(e.shield, v); e.shield -= a; v -= a; if (e.shield <= 0) this.ev.push({ k: 'shbreak', e: e.id }); if (v <= 0) { this.ev.push({ k: 'hit', e: e.id, v: a, sh: 1 }); return a; } }
    const d = min(v, e.hp); e.hp -= v; e.fx = 4;
    if (by !== undefined && by !== e.side) { const p = this.players[by]; p.dealt += d; if (e.kind === 't') p.towerDmg += d; if (src && src.card) { const st = p.stat || (p.stat = {}); st[src.card] = (st[src.card] || 0) + d; } }
    this.ev.push({ k: 'hit', e: e.id, v: d, dot: o.dot, src: src ? src.id : 0 });
    if (e.u.reflect && src && src.kind === 'u' && !o.refl && !o.spell && src.rg < 2) this.hurt(e, src, d * e.u.reflect, { refl: 1 });
    if (e.u.sprout && e.hp > 0) while (e.hp / e.maxHp < e.spH) { e.spH -= e.u.sprout.step; this.pop(e, e.u.sprout.u); }
    if (e.hp <= 0) this.die(e, src, by);
    return d;
  }
  pop(e, uid) { const a = this.rng.r(-1, 1), b = this.rng.r(-1, 1); this.spawn(e.side, uid, e.lvl || 1, clamp(e.x + a * (e.r + .3), .5, W - .5), clamp(e.y + b * (e.r + .3), .5, H - .5), { dep: .3, noBurrow: 1 }); }
  die(e, src, by) {
    if (e.dead) return;
    if (e.lives > 0) { e.lives--; e.maxHp = e.maxHp * e.u.revive.f; e.hp = e.maxHp; e.dep = 1.1; e.stun = 0; e.dots = []; e.tgt = 0; this.ev.push({ k: 'revive', e: e.id }); return; }
    e.dead = true; e.hp = 0; const u = e.u, s = e.s || 1;
    this.ev.push({ k: 'die', e: e.id, x: e.x, y: e.y, uid: e.uid, side: e.side, r: e.r, kind: e.kind, fly: e.fly, hq: e.hq });
    if (src && src.u.steal && src.stT <= 0) this.steal(src);
    if (by !== undefined && by !== e.side && e.kind === 'u') this.players[by].kills++;
    if (e.clone) return;
    if (u.ds) for (let i = 0; i < u.ds.n; i++) this.pop(e, u.ds.rnd ? this.rng.pick(SURPRISE) === 'taube' ? 'taube' : this.surprise() : u.ds.u);
    if (u.dd) { this.ev.push({ k: 'boom', fx: u.dd.k, x: e.x, y: e.y, r: u.dd.r }); this.area(e.side, e.x, e.y, u.dd.r, u.dd.d * s, { air: 1, slow: u.dd.slow, kb: u.dd.kb, src: null }); }
    if (u.dz) this.zone(e.side, e.x, e.y, u.dz.r, u.dz.t, { dps: u.dz.dps * s, k: u.dz.k, fx: u.dz.k, ground: 1, tw: .5 });
    if (u.deathRage) for (const o of this.ents) if (!o.dead && o.side === e.side && o.uid === e.uid && dist(o.x, o.y, e.x, e.y) < u.deathRage.r) { o.rageT = u.deathRage.t; o.rageF = max(o.rageF, 1.35); }
    if (e.kind === 't') {
      const w = 1 - e.side, p = this.players[w];
      if (e.hq) { p.hats = 3; this.finish(w, 'hq'); }
      else { p.hats++; const q = this.players[e.side].hq; if (!q.awake) { q.awake = true; this.ev.push({ k: 'wake', e: q.id }); } if (this.phase === 2) this.finish(w, 'ot'); }
      this.ev.push({ k: 'tower', side: e.side, x: e.x, y: e.y, hq: e.hq });
    }
  }
  surprise() { const id = this.rng.pick(SURPRISE); return CARD[id] ? CARD[id].unit : id; }
  steal(e) { const n = e.u.steal.n, a = this.players[e.side], b = this.players[1 - e.side]; const t = min(n, b.coffee); b.coffee -= t; a.coffee = min(10, a.coffee + n); e.stT = e.u.steal.cd; this.ev.push({ k: 'steal', e: e.id }); }
  slow(e, s) { if (e.kind === 't' && !s) return; if (e.slowT <= 0 || s.f <= e.slowF) e.slowF = s.f; e.slowT = max(e.slowT, s.t); }
  push(e, dx, dy, d) {
    if (e.kind !== 'u' || e.u.boss) return;
    const k = d * clamp(5 / (e.m + 1.5), .25, 1.5); e.kx = (e.kx || 0) + dx * k; e.ky = (e.ky || 0) + dy * k; e.moved = 0;
  }
  payload(src, t, u, dmg) {
    if (t.dead) return;
    const s = src.s || 1;
    if (u.slow) this.slow(t, u.slow);
    if (u.freezeN && t.kind !== 't') { t.iceN++; if (t.iceN >= u.freezeN.n) { t.iceN = 0; t.stun = max(t.stun, u.freezeN.t); t.ice = u.freezeN.t; this.ev.push({ k: 'freeze', e: t.id }); } }
    if (u.dot) this.dot(t, u.dot.d * s, u.dot.t, src.side);
    if (u.mark) { t.markF = u.mark.f; t.markN = min(u.mark.max, (t.markT > 0 ? t.markN : 0) + 1); t.markT = u.mark.t; }
    if (u.stun && !u.nth && !t.u.boss) t.stun = max(t.stun, u.stun * (t.kind === 't' ? .6 : 1));
    if (u.confuse && t.kind === 'u' && !t.u.boss) { t.conf = max(t.conf, u.confuse); t.tgt = 0; this.ev.push({ k: 'conf', e: t.id }); }
    if (u.jam && t.kind !== 'u') { t.jam = max(t.jam, u.jam); this.ev.push({ k: 'jam', e: t.id }); }
    if (u.kb) { const d = dist(src.x, src.y, t.x, t.y) || 1; this.push(t, (t.x - src.x) / d, (t.y - src.y) / d, u.kb); }
  }
  dot(t, d, time, by) { if (t.kind === 't') d *= .5; const o = t.dots.find(q => q.by === by && q.d === d); if (o) o.t = time; else t.dots.push({ d, t: time, by }); }
  area(side, x, y, r, dmg, o = {}) {
    const en = o.src ? 1 - this.side(o.src) : 1 - side; let n = 0;
    for (const t of this.ents) {
      if (t.dead || this.side(t) !== en || (t.fly && !o.air) || t === o.src) continue;
      if (t.hid && !o.spell) continue;
      if (dist(x, y, t.x, t.y) > r + t.r) continue; n++;
      let d = dmg; if (t.kind === 't') d *= o.tw ?? 1; if (o.src && o.src.u.bld && t.kind !== 'u') d *= o.src.u.bld;
      if (o.src && o.src.u.crush && t.kind === 'u' && t.hp + t.shield <= o.src.u.crush * o.src.s) { d = t.hp + t.shield + 1; this.ev.push({ k: 'crush', e: t.id }); }
      if (o.fast && t.kind === 'u' && t.sp >= 1.4) d *= o.fast;
      this.hurt(o.src, t, d, { spell: o.spell, by: side });
      if (t.dead) continue;
      if (o.stun && !t.u.boss) t.stun = max(t.stun, o.stun); if (o.slow) this.slow(t, o.slow); if (o.dot) this.dot(t, o.dot.d, o.dot.t, side);
      if (o.kb) { const q = dist(x, y, t.x, t.y) || 1; this.push(t, (t.x - x) / q, (t.y - y) / q, o.kb); }
      if (o.pay && o.src) this.payload(o.src, t, { ...o.src.u, kb: 0 }, d);
    }
    return n;
  }

  // ---------- Zielsuche
  valid(e, t) { return t && !t.dead && this.side(t) !== this.side(e) && t !== e && !t.hid && !(t.fly && e.tg === 'g') && !(e.tg === 'b' && t.kind === 'u' && !e.forced) && !(t.dep > .3 && t.u.burrow); }
  edge(e, t) { return dist(e.x, e.y, t.x, t.y) - e.r - t.r; }
  findTarget(e) {
    const s = this.side(e), sight = e.kind === 'u' ? max(5.5, e.rg + 1) : e.rg; let best = null, bd = 1e9;
    e.forced = 0;
    if (e.kind === 'u') for (const t of this.ents) if (!t.dead && t.u.taunt && t.dep <= 0 && this.side(t) !== s && t.stun <= 0 && dist(e.x, e.y, t.x, t.y) < t.u.taunt + e.r) { e.forced = 1; e.tauntT = .5; return t; }
    const rng = e.smoke ? 1.2 : sight;
    for (const t of this.ents) {
      if (!this.valid(e, t)) continue;
      const d = this.edge(e, t); if (d > rng) continue;
      if (e.u.min && d < e.u.min) continue;
      let q = d; if (t.u.soft) q += 3; if (e.kind === 'u' && t.kind === 't' && t.hq && !t.awake) q += 1;
      if (q < bd) { bd = q; best = t; }
    }
    if (best || e.kind !== 'u') return best;
    for (const t of this.ents) {
      if (t.dead || t.kind !== 't' || this.side(t) === s) continue;
      let d = dist(e.x, e.y, t.x, t.y); if (t.hq && this.players[t.side].towers.some(q => q.dead)) d -= 7;
      if (d < bd) { bd = d; best = t; }
    }
    if (!best) for (const t of this.ents) if (this.valid(e, t)) { const d = this.edge(e, t); if (d < bd) { bd = d; best = t; } }
    return best;
  }

  // ---------- Angriffe
  strike(e, t) {
    const u = e.u; let dmg = e.dmg; e.atk = this.tick; e.n = (e.n || 0) + 1;
    if (u.charge && e.charged) { dmg *= u.charge.mul; e.charged = 0; this.ev.push({ k: 'ram', e: e.id, x: t.x, y: t.y }); }
    e.moved = 0;
    if (u.accel) dmg *= .8 + .9 * (e.acc || 0);
    if (u.ramp) { if (e.rampT !== t.id) { e.rampT = t.id; e.rampN = 0; } let k = 1; for (let i = 0; i < min(e.rampN, u.ramp.max); i++) k *= u.ramp.step; e.rampN++; dmg *= k; e.beamK = k; }
    if (u.bld && t.kind !== 'u' && !u.spl) dmg *= u.bld;
    this.ev.push({ k: 'atk', e: e.id, t: t.id });
    if (u.eat && t.kind === 'u' && !t.u.boss && t.hp + t.shield <= u.eat.thr * e.s) { this.ev.push({ k: 'eat', e: e.id, t: t.id }); this.hurt(e, t, t.hp + t.shield + 1, { pure: 1 }); t.layers = 0; if (!t.dead) this.hurt(e, t, 1e6, { pure: 1 }); e.cd = u.eat.dig; return; }
    if (u.kamikaze) { e.dead = true; this.ev.push({ k: 'boom', fx: u.fly ? 'paper' : 'fire', x: e.x, y: e.y, r: u.spl }); this.ev.push({ k: 'die', e: e.id, x: e.x, y: e.y, uid: e.uid, side: e.side, r: e.r, kind: 'u', fly: e.fly }); e.dead = false; this.area(e.side, t.x, t.y, u.spl, dmg, { air: e.tg === 'a', src: e }); e.dead = true; return; }
    if (u.cone) { this.ev.push({ k: 'cone', e: e.id, len: u.cone, fx: u.kb ? 'wind' : 'fire' }); this.cone(e, t, u.cone, dmg); return; }
    if (u.line) { this.ev.push({ k: 'line', e: e.id, len: u.line.len, w: u.line.w, tx: t.x, ty: t.y }); this.line(e, t, u.line, dmg); return; }
    if (u.around) { this.area(e.side, e.x, e.y, u.around, dmg, { air: e.tg === 'a', src: e }); this.ev.push({ k: 'boom', fx: 'ring', x: e.x, y: e.y, r: u.around }); return; }
    if (u.beam) { this.hurt(e, t, dmg); return; }
    if (u.flash) { this.ev.push({ k: 'flash', e: e.id, x: t.x, y: t.y }); this.area(e.side, t.x, t.y, u.spl, dmg, { air: 1, src: e, stun: u.stun, fast: u.speeding }); return; }
    if (u.shotgun) { for (let i = 0; i < u.shotgun; i++) this.shoot(e, t, dmg, (i - (u.shotgun - 1) / 2) * .115); return; }
    if (u.pr) { this.shoot(e, t, dmg); return; }
    this.land(e, t, t.x, t.y, dmg);
  }
  land(e, t, x, y, dmg) {
    const u = e.u; let spl = u.spl, stun = u.stun, all = dmg;
    if (u.nth && e.n % u.nth.n === 0) { if (u.nth.spin) { spl = u.nth.spin; x = e.x; y = e.y; all *= u.nth.mul; this.ev.push({ k: 'spin', e: e.id, r: spl }); } if (u.nth.stun) { stun = u.nth.stun; this.ev.push({ k: 'dirt', e: t.id }); } }
    if (spl) { const b = this.players[e.side].dealt; this.area(e.side, x, y, spl, all, { air: e.tg === 'a' || (t && t.fly), src: e, pay: 1 }); if (u.lifesteal) this.heal(e, (this.players[e.side].dealt - b) * u.lifesteal); if (u.pr) this.ev.push({ k: 'boom', fx: u.pr, x, y, r: spl }); }
    else if (t && !t.dead) { const d = this.hurt(e, t, all); this.payload(e, t, { ...u, stun: u.nth ? 0 : u.stun }, d); if (u.nth && stun && !t.dead && !t.u.boss) t.stun = max(t.stun, stun); if (u.lifesteal) this.heal(e, d * u.lifesteal); }
    if (u.steal && e.stT <= 0 && t && t.kind !== 'u') this.steal(e);
  }
  cone(e, t, len, dmg) {
    const d = dist(e.x, e.y, t.x, t.y) || 1, nx = (t.x - e.x) / d, ny = (t.y - e.y) / d, en = 1 - this.side(e);
    for (const o of this.ents) { if (o.dead || this.side(o) !== en || o.hid || o === e) continue; const ox = o.x - e.x, oy = o.y - e.y, a = ox * nx + oy * ny, b = abs(ox * ny - oy * nx); if (a > 0 && a < len + e.r + o.r && b < .4 + a * .45 + o.r) { this.hurt(e, o, dmg); this.payload(e, o, e.u, dmg); } }
  }
  line(e, t, l, dmg) {
    const d = dist(e.x, e.y, t.x, t.y) || 1, nx = (t.x - e.x) / d, ny = (t.y - e.y) / d, en = 1 - this.side(e);
    for (const o of this.ents) { if (o.dead || this.side(o) !== en || o.hid || o === e) continue; const ox = o.x - e.x, oy = o.y - e.y, a = ox * nx + oy * ny, b = abs(ox * ny - oy * nx); if (a > 0 && a < l.len + o.r && b < l.w / 2 + o.r) { this.hurt(e, o, dmg); this.payload(e, o, e.u, dmg); } }
  }
  shoot(e, t, dmg, spread) {
    const u = e.u, p = { id: this.nid++, side: this.side(e), src: e, t: t.id, x: e.x, y: e.y, sx: e.x, sy: e.y, tx: t.x, ty: t.y, sp: u.ps, m: u.pr, d: dmg, arc: u.arc, fly: e.fly, tfly: t.fly };
    if (spread !== undefined) { const dx = t.x - e.x, dy = t.y - e.y, q = sqrt(dx * dx + dy * dy) || 1, nx = dx / q - dy / q * spread, ny = dy / q + dx / q * spread, L = max(q, e.rg + .8); p.free = 1; p.tx = e.x + nx * L; p.ty = e.y + ny * L; p.t = 0; }
    this.proj.push(p);
  }
  stepProj() {
    const P = this.proj; let j = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; let keep = true;
      if (p.roll) {
        const st = p.vy * DT; p.y += st; p.left -= abs(st);
        for (const t of this.ents) {
          if (t.dead || this.side(t) === p.side || p.hit[t.id] || (t.fly && !p.air)) continue;
          if (abs(t.x - p.x) < p.w + t.r && abs(t.y - p.y) < .6 + t.r) { p.hit[t.id] = 1; this.hurt(null, t, p.d * (t.kind === 't' ? p.tw : 1), { spell: 1, by: p.side }); if (!t.dead) this.push(t, 0, p.vy > 0 ? 1 : -1, p.kb); }
        }
        if (p.left <= 0 || p.y < 0 || p.y > H) { keep = false; this.ev.push({ k: 'rollend', x: p.x, y: p.y, m: p.m }); }
      } else {
        const t = p.t ? this.get(p.t) : null; if (t) { p.tx = t.x; p.ty = t.y; }
        const dx = p.tx - p.x, dy = p.ty - p.y, d = sqrt(dx * dx + dy * dy), st = p.sp * DT;
        if (p.free) for (const o of this.ents) if (!o.dead && this.side(o) !== p.side && !o.hid && dist(o.x, o.y, p.x, p.y) < o.r + .28) { this.hurt(p.src, o, p.d); keep = false; break; }
        if (keep && d <= st + (t && !p.arc ? t.r * .5 : 0)) {
          keep = false;
          if (!p.free) { const e = p.src; this.land(e, t, p.tx, p.ty, p.d); if (e.u.seed && !this.over) { const f = this.freeSpot(p.tx, p.ty, .3, e.side); this.spawn(e.side, e.u.seed, e.lvl, f[0], f[1], { dep: .3 }); } }
        } else if (keep) { p.x += dx / d * st; p.y += dy / d * st; }
        if (!keep) this.ev.push({ k: 'pend', x: p.x, y: p.y, m: p.m });
      }
      if (keep) P[j++] = p;
    }
    P.length = j;
  }
  stepZones() {
    const Z = this.zones; let j = 0;
    for (let i = 0; i < Z.length; i++) {
      const q = Z[i], z = q.z; q.t -= DT; q.acc++; const beat = q.acc % 5 === 0;
      for (const e of this.ents) {
        if (e.dead || dist(e.x, e.y, q.x, q.y) > q.r + e.r * .5) continue;
        const foe = this.side(e) !== q.side;
        if (z.ally) { if (!foe && e.kind !== 't') { e.rageF = max(e.rageT > 0 ? e.rageF : 1, z.rage); e.rageT = max(e.rageT, .35); if (beat && z.selfburn && e.kind === 'u' && e.hp > e.maxHp * .05) e.hp -= e.maxHp * z.selfburn * .25; } continue; }
        if (!foe || (z.ground && e.fly)) continue;
        if (z.slow && e.kind !== 't') this.slow(e, { f: z.slow, t: .3 });
        if (z.smoke) e.smoke = .3;
        if (z.pull && e.kind === 'u' && !e.u.boss) { const d = dist(e.x, e.y, q.x, q.y); if (d > .3) { const v = z.pull * DT * clamp(6 / (e.m + 2), .3, 1.2); e.x += (q.x - e.x) / d * min(v, d); e.y += (q.y - e.y) / d * min(v, d); e.moved = 0; } }
        if (beat && z.dps) this.hurt(null, e, z.dps * .25 * (e.kind === 't' ? z.tw ?? .5 : 1), { dot: 1, spell: 1, by: q.side });
      }
      if (q.t > 0) Z[j++] = q;
    }
    Z.length = j;
  }

  // ---------- Bewegung
  gateFor(e, tx) { let b = this.gates[0], bd = 1e9; for (const g of this.gates) { const d = abs(e.x - g) + abs(tx - g) * .8; if (d < bd) { bd = d; b = g; } } return b; }
  walk(e, tx, ty, sp) {
    let gx = tx, gy = ty; const ground = !e.fly && !e.jump && !e.lift;
    if (ground) {
      const a = e.y < S0 ? 0 : e.y > S1 ? 1 : 2, b = ty < S0 ? 0 : ty > S1 ? 1 : 2;
      if (a !== b && !(a === 2 && this.inGate(tx) && abs(tx - e.x) < 1)) {
        if (e.gate == null) e.gate = this.gateFor(e, tx);
        const g = e.gate, up = a === 2 ? (b === 1 || ty > e.y) : a === 0, lim = GW - min(.95, e.r);
        if (a === 2) { gx = clamp(e.x, g - lim, g + lim); gy = up ? S1 + .7 : S0 - .7; }
        else if (abs(e.x - g) > lim + .05) { const ny = up ? S0 - .5 : S1 + .5; gx = g + clamp(tx - g, -lim * .7, lim * .7); gy = ny; if (abs(e.x - gx) < 1.2 && abs(e.y - ny) < .5) gy = e.y; }
        else { gx = clamp(e.x, g - lim, g + lim); gy = up ? S1 + .7 : S0 - .7; }
      } else e.gate = null;
    }
    let dx = gx - e.x, dy = gy - e.y; const d = sqrt(dx * dx + dy * dy); if (d < .02) return;
    dx /= d; dy /= d; const st = min(d, sp * DT);
    // Um Gebäude herumgehen.
    if (!e.fly) for (const o of this.ents) if (!o.dead && o.kind !== 'u' && !o.u.soft && o.id !== e.tgt && o.dep < .9) { const ox = o.x - e.x, oy = o.y - e.y, q = sqrt(ox * ox + oy * oy), R = o.r + e.r + .25; if (q < R && q > .01) { const c = (dx * ox + dy * oy) / q; if (c > .2) { const s = (dx * oy - dy * ox) > 0 ? 1 : -1; const nx = -ox / q, ny = -oy / q; const lx = s * oy / q, ly = -s * ox / q; dx = lx + nx * .25; dy = ly + ny * .25; const l = sqrt(dx * dx + dy * dy); dx /= l; dy /= l; } } }
    e.x += dx * st; e.y += dy * st; e.vx = dx; e.vy = dy; e.moved += st; e.mv = 3;
  }
  inGate(x, m = 0) { for (const g of this.gates) if (abs(x - g) <= GW - m) return g; return null; }
  bounds(e, py) {
    e.x = clamp(e.x, e.r * .6, W - e.r * .6); e.y = clamp(e.y, e.r * .6, H - e.r * .6);
    if (e.fly || e.jump || e.lift > 0 || e.y <= S0 || e.y >= S1) return;
    const g = this.inGate(e.x, .15); if (g !== null) return;
    if (py > S0 && py < S1) { let b = this.gates[0]; for (const q of this.gates) if (abs(q - e.x) < abs(b - e.x)) b = q; e.x = clamp(e.x, b - GW + .15, b + GW - .15); if (abs(b - e.x) > GW) e.y = e.y < MID ? S0 : S1; }
    else e.y = py <= S0 ? S0 : S1;
  }
  separate() {
    const E = this.ents, n = E.length;
    for (let i = 0; i < n; i++) {
      const a = E[i]; if (a.dead) continue;
      for (let k = i + 1; k < n; k++) {
        const b = E[k]; if (b.dead || (a.kind !== 'u' && b.kind !== 'u') || a.fly !== b.fly && a.kind === 'u' && b.kind === 'u') continue;
        if ((a.kind !== 'u' && (b.fly || a.u.soft)) || (b.kind !== 'u' && (a.fly || b.u.soft))) continue;
        const R = (a.r + b.r) * (a.kind === 'u' && b.kind === 'u' ? .92 : 1); let dx = b.x - a.x; if (dx > R || dx < -R) continue; let dy = b.y - a.y; if (dy > R || dy < -R) continue;
        let d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; let d = sqrt(d2);
        if (d < .001) { dx = (a.id % 2 ? .01 : -.01); dy = .008; d = sqrt(dx * dx + dy * dy); }
        const o = (R - d), wa = a.kind === 'u' ? b.m / (a.m + b.m) : 0, wb = b.kind === 'u' ? a.m / (a.m + b.m) : 0, f = (a.kind === 'u' && b.kind === 'u') ? .45 : 1;
        a.x -= dx / d * o * wa * f; a.y -= dy / d * o * wa * f; b.x += dx / d * o * wb * f; b.y += dy / d * o * wb * f;
      }
    }
  }

  // ---------- Haupttakt
  step(cmds) {
    this.ev.length = 0; if (this.over && this.tick > this.over.at + 80) { this.tick++; return; }
    const T = ++this.tick;
    if (cmds && !this.over) for (const c of cmds) { if (c.t === 'p') this.play(c.p, c.c, c.x, c.y); else if (c.t === 'l') this.useLeader(c.p); else if (c.t === 'e') this.ev.push({ k: 'emote', p: c.p, e: c.e }); else if (c.t === 'q') this.finish(1 - c.p, 'quit'); }
    if (!this.over) this.clock(T);
    for (let i = 0; i < this.later.length; i++) if (this.later[i].t <= T) { const l = this.later[i]; this.later.splice(i--, 1); l.f(); }
    this.stepZones();
    if (T % 4 === 0) this.auras();
    const n0 = this.ents.length;
    for (let i = 0; i < n0; i++) { const e = this.ents[i]; if (!e.dead) this.think(e, T); }
    this.separate();
    for (const e of this.ents) if (!e.dead && e.kind === 'u') this.bounds(e, e.py);
    this.stepProj(); this.stepTrain(T);
    for (const e of this.ents) if (e.dead && !e.gone) { if (e.goneAt === undefined) e.goneAt = T; else e.gone = true; }
    if (T % 10 === 0) this.ents = this.ents.filter(e => !e.gone || e.kind === 't');
  }
  clock(T) {
    const left = this.main + (this.phase === 2 ? this.ot : 0) - T;
    let mul = 1;
    if (this.phase === 0 && T >= this.main - 60 * TPS) { this.phase = 1; this.ev.push({ k: 'phase', n: 1 }); }
    if (this.phase === 1) mul = 2; if (this.phase === 2) mul = left < this.ot / 2 ? 3 : 2;
    this.mul = mul;
    for (const p of this.players) { if (p.inf) { p.coffee = 10; p.charge = p.need; continue; } if (p.block > 0) { p.block -= DT; continue; } p.coffee = min(10, p.coffee + DT / 2.8 * mul * p.rate); }
    if (this.o.waves) { if (T >= this.waveAt) this.nextWave(); return; }
    if (this.mods.chaos && T >= this.chaosAt) { this.chaosAt = T + 18 * TPS; this.chaos(); }
    if (this.o.endless) return;
    if (left <= 0) {
      const [a, b] = this.players;
      if (this.phase < 2) { if (a.hats !== b.hats) this.finish(a.hats > b.hats ? 0 : 1, 'time'); else { this.phase = 2; this.ev.push({ k: 'phase', n: 2 }); } }
      else { const lo = i => { let m = 9; for (const t of [this.players[i].hq, ...this.players[i].towers]) if (!t.dead) m = min(m, t.hp / t.maxHp); return m; }; const x = lo(0), y = lo(1); if (abs(x - y) < .001) this.finish(-1, 'draw'); else { const w = x > y ? 0 : 1; this.players[w].hats++; this.finish(w, 'tie'); } }
    }
  }
  finish(w, why) { if (this.over) return; this.over = { w, why, at: this.tick, hats: this.players.map(p => p.hats) }; this.ev.push({ k: 'over', w, why }); }
  timeLeft() { return max(0, (this.main + (this.phase === 2 ? this.ot : 0) - this.tick) / TPS); }

  auras() {
    for (const e of this.ents) { e.mDmg = 1; e.mSp = 1; e.mAs = 1; e.cold = 0; }
    for (const e of this.ents) {
      if (e.dead || e.dep > 0 || e.jam > 0) continue; const s = this.side(e), a = e.u.auraE, b = e.u.auraA; if (!a && !b) continue;
      for (const t of this.ents) { if (t.dead || t === e) continue; const foe = this.side(t) !== s, q = foe ? a : b; if (!q || dist(e.x, e.y, t.x, t.y) > q.r + t.r) continue; if (foe) { if (q.as) t.mAs = min(t.mAs, q.as); if (q.sp) t.mSp = min(t.mSp, q.sp); if (q.cold) t.cold = 1; } else { if (q.dmg) t.mDmg = max(t.mDmg, q.dmg); if (q.sp) t.mSp = max(t.mSp, q.sp); t.buffed = this.tick; } }
    }
  }
  think(e, T) {
    const u = e.u; e.py = e.y; e.vx = e.vy = 0; if (e.mv > 0) e.mv--; if (e.fx > 0) e.fx--;
    if (e.smoke > 0) e.smoke -= DT; if (e.markT > 0) e.markT -= DT; if (e.conf > 0 && (e.conf -= DT) <= 0) e.tgt = 0; if (e.stT > 0) e.stT -= DT; if (e.clamp > 0) e.clamp -= DT; if (e.ice > 0) e.ice -= DT;
    if (e.slowT > 0) e.slowT -= DT; if (e.rageT > 0 && (e.rageT -= DT) <= 0) e.rageF = 1; if (e.lift > 0 && (e.lift -= DT) <= 0) { e.fly = !!u.fly; }
    if (e.dots.length && T % 5 === 0) { for (const d of e.dots) { d.t -= .25; if (!e.dead) this.hurt(null, e, d.d * .25, { dot: 1, by: d.by }); } e.dots = e.dots.filter(d => d.t > 0); if (e.dead) return; }
    if (e.decay && !e.dead) { e.hp -= e.decay * DT; if (e.hp <= 0) { this.die(e); return; } }
    if (e.kx || e.ky) { const kx = e.kx * .3, ky = e.ky * .3; e.x += kx; e.y += ky; e.kx -= kx; e.ky -= ky; if (abs(e.kx) + abs(e.ky) < .03) e.kx = e.ky = 0; this.bounds(e, e.py); e.py = e.y; }
    if (e.fling) { const f = e.fling; f.t += DT; const k = min(1, f.t / f.d); e.x = f.x + (f.tx - f.x) * k; e.y = f.y + (f.ty - f.y) * k; if (k >= 1) { e.fling = null; e.lift = 0; e.fly = !!u.fly; if (f.dmg) { this.area(e.side, e.x, e.y, 1.6, f.dmg, { stun: .3 }); this.ev.push({ k: 'boom', fx: 'dust', x: e.x, y: e.y, r: 1.6 }); } } return; }
    if (e.dep > 0) { e.dep -= DT; if (e.dep <= 0) { e.dep = 0; e.cd = min(e.hs * .35, .5); if (u.land) { this.ev.push({ k: 'boom', fx: 'dust', x: e.x, y: e.y, r: u.land.r }); this.area(e.side, e.x, e.y, u.land.r, u.land.d * e.s, { stun: u.land.stun, tw: .5 }); } } return; }
    if (e.jam > 0) { e.jam -= DT; return; }
    if (e.stun > 0) { e.stun -= DT; e.moved = 0; e.charged = 0; e.rampN = 0; return; }
    let sl = e.slowT > 0 ? e.slowF : 1, rg = e.rageT > 0 ? e.rageF : 1, as = sl * rg * e.mAs, sp = e.sp * sl * rg * e.mSp * (this.players[e.side].bonus.vieh ? 1.07 : 1) * (this.mods.speed || 1);
    if (u.enrage && e.hp < e.maxHp * u.enrage.below) { as *= u.enrage.as; sp *= u.enrage.sp; e.mad = 1; }
    if (u.accel) { e.acc = min(1, (e.acc || 0) + DT / u.accel.t); sp *= 1 + e.acc * (u.accel.to - 1); }
    if (u.grow && (e.gT = (e.gT || 0) + DT) >= u.grow.every) { e.gT = 0; e.gN = (e.gN || 0) + 1; if (e.gN <= u.grow.max) { const h = e.maxHp * (u.grow.f - 1); e.maxHp += h; e.hp += h; e.dmg *= u.grow.f; e.scale *= 1.045; e.r = min(.8, e.r * 1.035); } }
    // Regelmäßige Fähigkeiten
    if (u.spawn && (e.spT -= DT * as) <= 0) { e.spT = u.spawn.every; if (this.ents.length < 260) for (let i = 0; i < u.spawn.n; i++) this.pop(e, u.spawn.rnd ? this.surprise() : u.spawn.u); this.ev.push({ k: 'make', e: e.id }); }
    if (u.gen && (e.genT -= DT) <= 0) { e.genT = u.gen.every; const p = this.players[e.side]; p.coffee = min(10, p.coffee + u.gen.n); this.ev.push({ k: 'brew', e: e.id }); }
    if (u.drain && (e.genT -= DT) <= 0) { e.genT = u.drain.every; const a = this.players[e.side], b = this.players[1 - e.side]; b.coffee = max(0, b.coffee - u.drain.n); a.coffee = min(10, a.coffee + u.drain.n); this.ev.push({ k: 'steal', e: e.id }); }
    if (u.pulse && (e.puT -= DT * as) <= 0) { this.pulse(e, u.pulse); }
    if (u.suck) for (const t of this.ents) if (!t.dead && t.kind === 'u' && !t.fly && !t.u.boss && this.side(t) !== this.side(e)) { const d = dist(e.x, e.y, t.x, t.y); if (d < u.suck.r + t.r && d > e.r + t.r) { const v = u.suck.f * DT * clamp(8 / (t.m + 3), .3, 1.4); t.x += (e.x - t.x) / d * v; t.y += (e.y - t.y) / d * v; } }
    if (u.trail && e.mv && T % 12 === 0) this.zones.push({ id: this.nid++, side: e.side, x: e.x, y: e.y, r: u.trail.r, t: u.trail.t, max: u.trail.t, acc: e.id % 5, z: { slow: u.trail.slow, dps: (u.trail.dps || 0) * e.s, ground: 1, k: u.trail.k, fx: u.trail.k, trail: 1, tw: .3 } });
    if (u.mine) { for (const t of this.ents) if (!t.dead && t.kind === 'u' && !t.fly && this.side(t) !== e.side && t.dep <= 0 && dist(e.x, e.y, t.x, t.y) < u.mine.r + t.r) { e.dead = true; this.ev.push({ k: 'boom', fx: 'fire', x: e.x, y: e.y, r: u.mine.spl }); this.ev.push({ k: 'die', e: e.id, x: e.x, y: e.y, uid: e.uid, side: e.side, r: .4, kind: 'b' }); this.area(e.side, e.x, e.y, u.mine.spl, u.mine.d * e.s, { kb: u.mine.kb, air: 0 }); return; } return; }
    if (u.tramp) {
      for (const t of this.ents) if (!t.dead && t.kind === 'u' && !t.fly && !t.fling && !t.u.boss && t.dep <= 0 && t.tr !== e.id && dist(e.x, e.y, t.x, t.y) < e.r + t.r + .15) { t.tr = e.id; const own = this.side(t) === e.side, dy = (e.side ? -1 : 1) * (own ? u.tramp.d : u.tramp.back); this.fling(t, t.x, clamp(e.y + dy, 1, H - 1), own ? u.tramp.dmg * e.s : 0); this.ev.push({ k: 'boing', e: e.id }); }
      // Eigene Truppen in der Nähe hüpfen freiwillig drauf.
      return;
    }
    if (e.roam !== undefined) return this.roam(e, sp, T);
    if (e.kind === 't' && e.hq && !e.awake) return;
    if (!u.heal && !e.dmg && !u.repair) return;
    // Ziel wählen
    e.cd -= DT * as; if (e.hkT > 0) e.hkT -= DT; if (e.lpT > 0) e.lpT -= DT; if (e.tauntT > 0) e.tauntT -= DT;
    if (u.heal) return this.healer(e, sp, as);
    let t = this.get(e.tgt);
    const inR = t && this.edge(e, t) <= e.rg + .1;
    if (!this.valid(e, t) || (e.kind === 'u' && !inR && (T + e.id) % 5 === 0) || (e.kind !== 'u' && this.edge(e, t) > e.rg + .2) || (e.forced && e.tauntT <= 0) || (e.smoke > 0 && !(this.edge(e, t) < 1.2)) || (!e.forced && (T + e.id) % 8 === 0 && e.kind === 'u' && e.tg !== 'b')) {
      const n = this.findTarget(e); if (n !== t) { if (!(inR && n && !e.forced && this.valid(e, t) && !(e.smoke > 0))) { t = n; e.tgt = n ? n.id : 0; } }
    }
    if (u.repair) this.repair(e, T);
    if (!t || !e.dmg) { e.moved = 0; return; }
    const ed = this.edge(e, t), rng = e.smoke > 0 ? min(e.rg, 1.2) : e.rg;
    if (u.hook && e.hkT <= 0 && ed > u.hook.min && ed < u.hook.max && t.kind === 'u' && !t.u.boss && !t.fling) { e.hkT = u.hook.cd; e.cd = max(e.cd, .5); this.ev.push({ k: 'hook', e: e.id, t: t.id }); const d = dist(e.x, e.y, t.x, t.y), k = (e.r + t.r + .3) / d; this.fling(t, e.x + (t.x - e.x) * k, e.y + (t.y - e.y) * k, 0, .45); t.stun = max(t.stun, .25); return; }
    if (u.leap && e.lpT <= 0 && ed > u.leap.min && ed < u.leap.max && e.root <= 0) { e.lpT = 3; const d = dist(e.x, e.y, t.x, t.y), k = (d - e.r - t.r - .1) / d; this.fling(e, e.x + (t.x - e.x) * k, e.y + (t.y - e.y) * k, 0, .35); e.leapHit = 1; e.cd = 0; this.ev.push({ k: 'leap', e: e.id }); return; }
    if (ed <= rng) {
      e.fyx = t.x - e.x; e.fy = t.y - e.y; e.inR = 1; if (e.kind === 'u' && !e.charged && e.moved) e.moved = 0;
      if (e.cd <= 0) { e.cd = e.hs; this.strike(e, t); }
      return;
    }
    e.inR = 0; if (e.cd < e.hs * .25) e.cd = e.hs * .25;
    if (u.ramp) e.rampN = 0;
    if (e.kind !== 'u') return;
    if (e.root > 0) { e.root -= DT; return; }
    if (u.charge) { if (e.moved > u.charge.d) { if (!e.charged) this.ev.push({ k: 'charge', e: e.id }); e.charged = 1; } if (e.charged) sp *= u.charge.sp; }
    let tx = t.x, ty = t.y;
    if (this.tramps && !e.fly && !e.tr) for (const q of this.ents) if (!q.dead && q.u.tramp && q.side === e.side && q.dep <= 0 && dist(e.x, e.y, q.x, q.y) < 4 && (e.side ? q.y <= e.y + 1 : q.y >= e.y - 1)) { tx = q.x; ty = q.y; break; }
    this.walk(e, tx, ty, sp); e.fyx = e.vx; e.fy = e.vy;
    if (u.mow && e.mv) for (const o of this.ents) if (!o.dead && o.kind === 'u' && !o.fly && this.side(o) !== this.side(e) && this.edge(e, o) < .15 && (e.mowed || (e.mowed = {}), !(e.mowed[o.id] > T))) { e.mowed[o.id] = T + 24; this.hurt(e, o, u.mow.d * e.s); const d = dist(e.x, e.y, o.x, o.y) || 1; this.push(o, (o.x - e.x) / d, (o.y - e.y) / d, u.mow.kb); this.ev.push({ k: 'bump', e: o.id }); }
  }
  fling(e, tx, ty, dmg, d) { const L = dist(e.x, e.y, tx, ty); e.fling = { x: e.x, y: e.y, tx: clamp(tx, .5, W - .5), ty: clamp(ty, .5, H - .5), t: 0, d: d || .25 + L * .09, dmg }; if (!this.inGate(tx) && ty > S0 && ty < S1) e.fling.ty = ty > MID ? S1 + .2 : S0 - .2; e.lift = 9; e.gate = null; e.moved = 0; }
  pulse(e, p) {
    e.puT = p.every; const s = this.side(e);
    if (p.k) this.ev.push({ k: 'pulse', fx: p.k, e: e.id, x: e.x, y: e.y, r: p.r });
    if (p.dmg || p.stun || p.kb || p.slow) this.area(e.side, e.x, e.y, p.r, (p.dmg || 0) * (e.s || 1), { air: p.air, src: null, stun: p.stun, kb: p.kb, slow: p.slow, tw: .6 });
    if (p.stun && !p.dmg) for (const t of this.ents) if (!t.dead && t.kind === 'u' && !t.u.boss && this.side(t) !== s && (p.air || !t.fly) && dist(e.x, e.y, t.x, t.y) < p.r + t.r) { t.stun = max(t.stun, p.stun); if (p.k === 'disco') t.dance = this.tick + p.stun * TPS; if (p.kb) { const d = dist(e.x, e.y, t.x, t.y) || 1; this.push(t, (t.x - e.x) / d, (t.y - e.y) / d, p.kb); } }
    if (p.heal || p.shield) for (const t of this.ents) if (!t.dead && t.kind === 'u' && this.side(t) === s && dist(e.x, e.y, t.x, t.y) < p.r + t.r) { if (p.heal) this.heal(t, p.heal * e.s); if (p.shield) t.shield = max(t.shield, p.shield * e.s); }
  }
  roam(e, sp, T) {
    e.roam -= DT; if (e.roam <= 0) { this.die(e); return; }
    if (e.root > 0) { e.root -= DT; return; }
    const nx = e.x + e.dx * sp * DT, ny = e.y + e.dy * sp * DT; let bx = 0, by = 0;
    if (nx < e.r || nx > W - e.r) bx = 1; if (ny < e.r || ny > H - e.r) by = 1;
    if (((e.y <= S0 && ny > S0) || (e.y >= S1 && ny < S1)) && this.inGate(nx, .3) === null) by = 1;
    if (e.y > S0 && e.y < S1 && this.inGate(nx, .2) === null) bx = 1;
    if (bx) e.dx = -e.dx; if (by) e.dy = -e.dy;
    if (!bx && !by) { e.x = nx; e.y = ny; e.mv = 3; } else { const j = this.rng.r(-.25, .25); let a = e.dx + j, b = e.dy - j * .5; const l = sqrt(a * a + b * b) || 1; e.dx = a / l; e.dy = b / l; if (abs(e.dy) < .25) e.dy = e.dy < 0 ? -.35 : .35; }
    for (const o of this.ents) if (!o.dead && o.kind !== 'u' && o.id !== e.id && !o.u.soft) { const d = dist(e.x, e.y, o.x, o.y); if (d < e.r + o.r + .05) { const ax = (e.x - o.x) / (d || 1), ay = (e.y - o.y) / (d || 1), q = e.dx * ax + e.dy * ay; if (q < 0) { e.dx -= 2 * q * ax; e.dy -= 2 * q * ay; } e.x = o.x + ax * (e.r + o.r + .06); e.y = o.y + ay * (e.r + o.r + .06); } }
    e.fyx = e.dx; e.fy = e.dy; e.hits = e.hits || {};
    for (const o of this.ents) if (!o.dead && !o.fly && !o.hid && this.side(o) !== this.side(e) && this.edge(e, o) < .3 && !(e.hits[o.id] > T)) { e.hits[o.id] = T + e.hs * TPS; this.hurt(e, o, e.dmg * (o.kind === 't' ? .8 : 1)); e.atk = T; this.ev.push({ k: 'mow', e: o.id }); }
  }
  healer(e, sp, as) {
    let b = null, bv = .999; for (const t of this.ents) if (!t.dead && t !== e && t.kind === 'u' && t.side === e.side && !t.clone && !t.u.heal) { const d = this.edge(e, t); if (d < 7) { const v = t.hp / t.maxHp; if (v < bv) { bv = v; b = t; } } }
    if (b && this.edge(e, b) <= e.rg) { e.fyx = b.x - e.x; e.fy = b.y - e.y; e.inR = 1; if (e.cd <= 0) { e.cd = e.hs; e.atk = this.tick; this.heal(b, e.u.heal * e.s); this.ev.push({ k: 'healshot', e: e.id, t: b.id }); } return; }
    e.inR = 0; if (e.root > 0) { e.root -= DT; return; }
    let f = b, fd = 1e9; if (!f) for (const t of this.ents) if (!t.dead && t !== e && t.kind === 'u' && t.side === e.side && !t.u.heal) { const d = this.edge(e, t) - t.maxHp * .002; if (d < fd) { fd = d; f = t; } }
    if (f && this.edge(e, f) < 1.4 && !b) return;
    if (!f) { for (const t of this.ents) if (!t.dead && t.kind === 't' && t.side !== e.side) { const d = this.edge(e, t); if (d < fd) { fd = d; f = t; } } if (!f || this.edge(e, f) < 8) return; }
    this.walk(e, f.x, f.y, sp); e.fyx = e.vx; e.fy = e.vy;
  }
  repair(e, T) {
    if (e.pool <= 0 || T % 10) return; let b = null, v = .999; for (const t of this.ents) if (!t.dead && t.side === e.side && t.kind !== 'u' && !t.u.mine && this.edge(e, t) < e.u.repair.r) { const q = t.hp / t.maxHp; if (q < v) { v = q; b = t; } }
    if (b) { const h = min(e.pool, e.u.repair.hps * .5 * e.s); e.pool -= h; this.heal(b, h); if (T % 20 === 0) this.ev.push({ k: 'fix', e: e.id, t: b.id }); }
  }

  // ---------- Gartenbahn
  stepTrain(T) {
    if (this.train) {
      const q = this.train; q.x += q.v * DT;
      for (const e of this.ents) if (!e.dead && e.kind === 'u' && !e.fly && !e.fling && e.y > S0 - .1 && e.y < S1 + .1 && !q.hit[e.id] && (q.v > 0 ? e.x < q.x && e.x > q.x - 7 : e.x > q.x && e.x < q.x + 7)) {
        q.hit[e.id] = 1; const mid = e.side ? S1 + .8 : S0 - .8;
        if (e.u.boss) continue;
        this.hurt(null, e, 320 * SCALE[this.players[e.side].lvl] , { spell: 1, pure: 1 }); this.ev.push({ k: 'train', n: 2, e: e.id }); if (!e.dead) { this.fling(e, e.x, e.side ? mid + 1.4 : mid - 1.4, 0, .5); e.stun = .6; }
      }
      if (q.x > W + 9 || q.x < -9) this.train = null;
    } else if (this.trainEvery > 0 && !this.over) {
      if (T === this.trainAt - 60) this.ev.push({ k: 'train', n: 0 });
      if (T >= this.trainAt) { this.trainAt = T + this.trainEvery; const r = this.rng.i(2); this.train = { x: r ? W + 2 : -2, v: r ? -13 : 13, hit: {} }; this.ev.push({ k: 'train', n: 1 }); }
    }
  }

  // ---------- Chaos-Ereignisse
  chaos(id) {
    const k = id || this.rng.pick(Object.keys(CHAOS)), R = this.rng; this.ev.push({ k: 'chaos', c: k });
    const us = this.ents.filter(e => !e.dead && e.kind === 'u');
    if (k === 'riesen') for (const e of us) if (!e.giant) { e.giant = 1; e.scale *= 1.4; e.maxHp *= 1.6; e.hp *= 1.6; e.dmg *= 1.4; e.r *= 1.15; }
    if (k === 'zipfel') for (let i = 0; i < 12; i++) { const s = i % 2; this.later.push({ t: this.tick + i * 3, f: () => this.spawn(s, 'zipfel', this.players[s].lvl, R.r(1, 17), s ? H - R.r(5, 14) : R.r(5, 14), { dep: .5, src: 'sky' }) }); }
    if (k === 'kaffee') for (const p of this.players) p.coffee = min(10, p.coffee + 5);
    if (k === 'seiten') for (const e of us) if (!e.u.boss) { e.side = 1 - e.side; e.tgt = 0; e.gate = null; e.conf = 0; this.ev.push({ k: 'swap', e: e.id }); }
    if (k === 'wurst') for (let i = 0; i < 14; i++) this.later.push({ t: this.tick + 10 + i * 5, f: () => { const x = R.r(1, 17), y = R.r(4, 28); this.ev.push({ k: 'boom', fx: 'wurst', x, y, r: 1.6 }); for (const e of this.ents) if (!e.dead && dist(e.x, e.y, x, y) < 1.6 + e.r) this.hurt(null, e, 130 * SCALE[this.players[e.side].lvl] * (e.kind === 't' ? .4 : 1), { spell: 1 }); } });
    if (k === 'disco') for (const e of us) { e.stun = 2.5; e.dance = this.tick + 50; this.heal(e, e.maxHp * .3); }
    if (k === 'eis') for (const e of this.ents) this.slow(e, { f: .5, t: 6 });
    if (k === 'turbo') for (const e of us) { e.rageT = 8; e.rageF = 1.7; }
    if (k === 'zug') this.trainAt = this.tick + 61;
    if (k === 'kuerbis') for (let s = 0; s < 2; s++) this.spawn(s, 'kuerbis', this.players[s].lvl, R.r(3, 15), s ? H - 11 : 11, { dep: 1.2, src: 'sky' });
    if (k === 'schweben') for (const e of us) if (!e.fly) { e.fly = true; e.lift = 8; e.gate = null; }
    if (k === 'tausch') { const g = us.filter(e => !e.u.boss), pos = R.shuffle(g.map(e => [e.x, e.y])); g.forEach((e, i) => { e.x = pos[i][0]; e.y = pos[i][1]; e.gate = null; e.tgt = 0; this.ev.push({ k: 'swap', e: e.id }); }); }
  }
  // ---------- Überleben
  nextWave() {
    const w = ++this.wave, R = this.rng; this.waveAt = this.tick + (w % 5 === 0 ? 26 : 17) * TPS; this.ev.push({ k: 'wave', n: w });
    const lv = clamp(this.players[0].lvl + Math.floor((w - 1) / 3), 1, 30); let bud = 3 + w * 1.55; const pool = this.o.waves, L = R.i(2) ? 4 : 14;
    if (w % 5 === 0) { const B = ['boss_adalbert', 'boss_taubenkoenig', 'boss_grillosaurus', 'boss_knitter', 'boss_mutter', 'boss_karin']; const b = this.spawn(1, B[(w / 5 - 1) % B.length], max(1, lv - 3), 9, 25); this.ev.push({ k: 'boss', e: b.id }); bud *= .45; }
    for (let i = 0; bud > .9 && i < 14; i++) { const c = CARD[R.pick(pool)]; if (c.cost > bud + 1) continue; bud -= c.cost; const x = clamp((R.n() < .7 ? L : 18 - L) + R.r(-2.5, 2.5), 1, 17), y = R.r(19.5, 24); this.later.push({ t: this.tick + i * 14, f: () => this.cast(1, c.id, lv, x, y, false) }); }
  }
  // Prüfsumme für Online-Duelle
  hash() { let h = this.tick | 0; for (const e of this.ents) if (!e.dead) h = (Math.imul(h, 31) + ((e.x * 1000) | 0) + ((e.y * 1000) | 0) * 7 + ((e.hp * 10) | 0) * 13) | 0; for (const p of this.players) h = (Math.imul(h, 31) + ((p.coffee * 100) | 0)) | 0; return h; }
}
export { FACTIONS };
