// Bot-KI. Schaut nur auf das, was ein Mensch auch sieht (Feld + eigene Hand), und spielt über dieselben Befehle.
// skill 0..1 steuert Reaktionszeit, Zielgenauigkeit und wie oft Kaffee verschwendet wird.
import { CARD, CARDS, UNITS } from './cards.js';
import { Sim, costOf, W, H, SCALE, Rng, S0 } from './sim.js';

const { sqrt, abs, min, max } = Math;
const D = (a, b, c, d) => sqrt((a - c) * (a - c) + (b - d) * (b - d));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Grobe Einordnung je Karte, einmal aus den Daten berechnet.
const TAG = {};
for (const c of CARDS) {
  const u = c.unit && UNITS[c.unit], t = TAG[c.id] = {};
  if (!u) continue;
  t.air = u.tg === 'a'; t.fly = !!u.fly; t.siege = u.tg === 'b'; t.tank = u.hp * c.n > 1300; t.swarm = c.n >= 4; t.range = u.rg > 3;
  t.spl = !!(u.spl || u.cone || u.line || u.around || u.pulse || u.shotgun); t.sup = !!(u.heal || u.auraA || (u.pulse && (u.pulse.shield || u.pulse.heal)));
  t.eco = !!u.gen; t.bld = !!u.b; t.any = !!u.burrow; t.trap = !!u.mine; t.tramp = !!u.tramp; t.roam = !!u.roam;
}

// Stellschrauben, per tools/tunebot.mjs gegen sich selbst ausgespielt.
export const TUNE = { th: 1.65, dw: .17, db: .38, over: .11, atk: 8.8, aw: .4, sup: .13, z: 1.19, fw: .25, ry: 4, my: 6.2, lead: 1.3, look: 13.1, zf: .57 };

export class Bot {
  constructor(side, skill, seed, P) { this.P = { ...TUNE, ...P }; this.s = side; this.k = skill; this.rng = new Rng(seed ^ 0x5bd1e995); this.next = 40 + this.rng.i(40); this.lane = this.rng.i(2); this.pushT = 0; }
  y(v) { return this.s ? H - v : v; }
  act(sim) {
    if (sim.tick < this.next || sim.over) return null;
    const R = this.rng, k = this.k; this.next = sim.tick + Math.round((6 + (1 - k) * 62) * R.r(.7, 1.4));
    const p = sim.players[this.s], s = this.s, foeP = sim.players[1 - s];
    const mine = [], foe = [];
    for (const e of sim.ents) { if (e.dead) continue; const o = { e, x: e.x, y: this.y(e.y), v: this.val(e) }; if (e.side === s) mine.push(o); else if (!e.hid) foe.push(o); }
    // Anführer-Fähigkeit
    if (p.leader && p.charge >= p.need && R.n() < .25 + k * .5) {
      const near = foe.filter(o => o.e.kind === 'u' && o.y < 17).reduce((a, o) => a + o.v, 0), all = foe.filter(o => o.e.kind === 'u').reduce((a, o) => a + o.v, 0), own = mine.filter(o => o.e.kind === 'u').reduce((a, o) => a + o.v, 0), l = p.leader;
      if ((l === 'heinz' && near > 4) || (l === 'zora' && R.n() < .5) || (l === 'gerlinde' && own > 5 && mine.some(o => o.e.kind === 'u' && o.e.hp < o.e.maxHp * .6)) || (l === 'kalle' && own > 4) || (l === 'akribia' && foeP.coffee < 6) || (l === 'vollgas' && own > 6) || (l === 'hildegard' && all > 7) || (l === 'professor' && all > 6)) return { t: 'l', p: s };
    }
    const hand = p.hand.filter(id => p.inf || costOf(id, p) <= p.coffee + 1e-6 && CARD[id]); if (!hand.length) return null;
    // Bedrohung pro Seite
    const T = [0, 0], big = [null, null];
    for (const o of foe) if (o.e.kind === 'u' && o.y < this.P.look) { const l = o.x < 9 ? 0 : 1, w = o.v * (o.y < 16 ? 1.25 : .75); T[l] += w; if (!big[l] || w > big[l].w) big[l] = { ...o, w }; }
    for (const o of mine) if (o.e.kind !== 't' && o.y < 19) { const l = o.x < 9 ? 0 : 1; T[l] -= o.v * .85; }
    if (R.n() < (1 - k) * .22) { const id = R.pick(hand), c = CARD[id]; if (c.type === 't') { const x = R.r(2, 16), y = this.y(R.r(4, 13)); if (sim.canPlace(s, id, x, y)) return { t: 'p', p: s, c: id, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }; } }
    let best = null, bs = .35 + (1 - k) * .15;
    const cof = p.inf ? 10 : p.coffee, flow = sim.mul || 1;
    const add = (id, x, y, sc) => { sc += R.r(-.9, .9) * (1.05 - k); if (sc <= bs) return; x = clamp(x + R.r(-1, 1) * (1 - k) * 2.6, .6, W - .6); const yy = this.y(clamp(y + R.r(-1, 1) * (1 - k) * 2, .8, H - .8)); if (sim.canPlace(s, id, x, yy)) { bs = sc; best = { t: 'p', p: s, c: id, x: Math.round(x * 100) / 100, y: Math.round(yy * 100) / 100 }; } };
    for (const id of hand) {
      let c = CARD[id], cost = costOf(id, p); if (id === 'kopie') { if (!p.last) continue; c = CARD[p.last]; }
      const t = TAG[c.id];
      if (c.type === 'z') { this.spellScore(sim, id, c, cost, foe, mine, add, p, cof); continue; }
      for (let l = 0; l < 2; l++) {
        const th = T[l], b = big[l];
        if (b && th > this.P.th) { // verteidigen
          let sc = min(th, 7) * this.P.dw + this.P.db - max(0, cost - th - 2) * this.P.over;
          const eu = b.e.u, efly = b.e.fly, esw = foe.filter(o => o.e.kind === 'u' && D(o.x, o.y, b.x, b.y) < 3).length;
          if (efly && !t.air && !t.fly) sc -= 1.7; if (efly && t.air) sc += .5;
          if (esw >= 3) sc += t.spl ? .8 : t.swarm ? -.1 : -.35; if (b.e.hp > 1200 * b.e.s) sc += t.swarm ? .7 : (t.range ? .25 : 0);
          if (t.siege || t.tramp) sc -= 1.4; if (t.sup) sc -= .7; if (t.eco) sc -= 2; if (t.trap) sc += eu.tg === 'b' ? .2 : .1; if (t.bld && !t.eco) sc += eu.tg === 'b' ? .9 : .15;
          let y = clamp(b.y - (t.range ? this.P.ry : this.P.my), 3.2, S0 - .8), x = b.x;
          if (t.bld) { x = 9 + (l ? 2.2 : -2.2) * (eu.tg === 'b' ? 1 : 1.3); y = t.trap ? clamp(b.y - 3, 5, 14) : 9.5; }
          else if (t.range) x = b.x + (b.x < 9 ? 1.4 : -1.4); if (t.roam) { x = b.x; y = clamp(b.y - 3, 3, 14); } if (t.any) { x = b.x; y = max(2, b.y - 1); }
          add(id, x, y, sc);
        } else { // angreifen
          const en = foeP.noBase ? null : foeP.towers[l], sup = mine.filter(o => o.e.kind === 'u' && (o.x < 9 ? 0 : 1) === l && o.y > 6).reduce((a, o) => a + o.v, 0);
          let sc = (cof - this.P.atk) * this.P.aw + (flow - 1) * this.P.fw - cost * .015 + (l === this.lane ? .2 : 0) + min(sup, 6) * this.P.sup * (k * .6 + .4);
          if (en && !en.dead) sc += (1 - en.hp / en.maxHp) * .35; if (foeP.coffee < 4) sc += k * .3; if (T[1 - l] > 4) sc -= .5;
          if (t.trap) sc -= .5; if (t.bld && !t.eco && !t.tramp) sc -= .9; if (t.eco) sc += (sim.phase ? -1.5 : cof > 7 ? 1 : .1) - (mine.some(o => o.e.u.gen) ? .8 : 0); if (t.tramp) sc += sup > 2 ? .2 : -.8;
          if (t.sup) sc += sup > 2.5 ? .4 : -.8; if (t.range && sup > 2.5) sc += .3; if (t.tank || t.siege) sc += .25;
          const g = sim.gates.reduce((a, q) => abs(q - (l ? 14.5 : 3.5)) < abs(a - (l ? 14.5 : 3.5)) ? q : a);
          let x = l ? 14.5 : 3.5, y = 13.6;
          if (t.tank && !t.siege || t.eco || c.cost >= 6) { y = 3.4; x = l ? 12.5 : 5.5; } else if (t.range || t.sup) { const f = mine.filter(o => o.e.kind === 'u' && (o.x < 9 ? 0 : 1) === l).sort((a, b) => b.v - a.v)[0]; y = f ? clamp(f.y - 2.5, 3, 14) : 9; x = f ? f.x : x; } else { x = g; }
          if (t.any && en) { const q = en.dead ? foeP.hq : en; x = q.x + (q.x < 9 ? 1.7 : -1.7); y = this.y(q.y) - .5; sc += .2; }
          if (t.bld && !t.eco) { x = 9 + (l ? 2.5 : -2.5); y = t.tramp ? 12.5 : 9; }
          add(id, x, y, sc);
        }
      }
    }
    if (best && R.n() < .15) this.lane = R.i(2);
    return best;
  }
  val(e) { if (e.kind === 't') return 0; if (e.v0 === undefined) { const u = e.u; e.v0 = clamp((u.hp / 1000 + (u.dmg || 0) / (u.hs || 1) / 110) * 1.55 + (u.rg > 3 ? .7 : 0) + (u.spl ? .4 : 0), .25, 9); } return e.v0 * (.35 + .65 * e.hp / e.maxHp) * (e.clone ? .3 : 1); }
  spellScore(sim, id, c, cost, foe, mine, add, p, cof) {
    const z = c.spell, s = SCALE[p.lv[c.id] || 1] * p.dmgMul, k = this.k;
    if (z.k === 'summon') { for (const o of foe) if (o.e.kind === 'u' && TAG_RANGED(o.e) && o.y > 6) add(id, o.x, o.y, .4 + o.v * .2); if (cof > 9) { const t = sim.players[1 - this.s]; if (!t.noBase) { const q = t.towers.find(a => !a.dead) || t.hq; add(id, q.x, this.y(q.y) - 1.8, .5); } } return; }
    if (z.k === 'clone' || z.ally) { for (const o of mine) if (o.e.kind === 'u' && o.y > 12) { let v = 0; for (const q of mine) if (q.e.kind === 'u' && D(q.x, q.y, o.x, o.y) < z.r) v += q.v; add(id, o.x, o.y + (z.ally ? 1 : 0), (v - cost * 1.5) * .3); } return; }
    const R = z.k === 'roll' ? z.w : z.r;
    for (const o of foe) {
      if (o.e.kind === 'b' && z.k === 'clamp') continue; let v = 0, x = o.x, y = o.y; const lead = o.e.kind === 'u' && !o.e.inR ? min(1.6, o.e.sp * (z.delay || .3)) : 0; y -= lead * k * this.P.lead;
      if (z.k === 'roll') { if (z.own && y > S0 + 6) continue; y = z.own ? clamp(y - 3, 1, S0 - .5) : y - 3; }
      for (const q of foe) {
        if (q.e.fly && (z.ground || (z.k === 'roll' && !z.air))) continue;
        const inside = z.k === 'roll' ? abs(q.x - x) < R + q.e.r && q.y > y - .5 && q.y < y + z.len : D(q.x, q.y, x, y) < R + q.e.r * .6; if (!inside) continue;
        const dm = (z.d || (z.dps || 0) * z.t * .55) * s; if (q.e.kind === 't') { const f = dm * (z.tw || .35); v += f >= q.e.hp ? 9 : f / q.e.maxHp * 3.2; continue; }
        let f = min(1, dm / (q.e.hp + q.e.shield)); if (z.smoke) f = q.e.rg > 2 ? .7 : .1; if (z.pull) f = max(f, .4); if (z.stun) f += .1; v += q.v * f;
        if (z.k === 'clamp' || z.k === 'tow') { v = max(v, q.v * (z.k === 'tow' ? (q.y < 13 ? .75 : .45) : .5)); }
      }
      add(id, x, y, (v - cost * (this.P.z + .2 * k)) * this.P.zf + (cof > 9.3 ? .25 : 0));
    }
  }
}
const TAG_RANGED = e => e.rg > 3 || e.u.b;

// Deckbau: eine sinnvolle Mischung statt acht zufälliger Karten.
export function makeDeck(rng, pool, size = 8) {
  const has = [], P = rng.shuffle(pool.slice()), take = f => { const i = P.findIndex(id => !has.includes(id) && f(CARD[id], TAG[id])); if (i >= 0) has.push(P[i]); };
  take((c, t) => t.siege || t.tank); take((c, t) => t.air && t.range); take((c, t) => c.type === 'z' && c.spell.d); take((c, t) => t.swarm); take((c, t) => t.air || t.fly); take((c, t) => c.type === 't' && c.cost <= 3); take((c, t) => c.type === 'g' && !t.tramp);
  while (has.length < size && P.length) { const id = P.pop(); if (!has.includes(id) && (has.reduce((a, q) => a + CARD[q].cost, 0) + CARD[id].cost) / (has.length + 1) < 4.4) has.push(id); }
  for (const c of pool) if (has.length < size && !has.includes(c)) has.push(c);
  return has.slice(0, size);
}
