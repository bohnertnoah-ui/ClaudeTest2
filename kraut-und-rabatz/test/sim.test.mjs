// Tests: jede Karte wird gespielt, die Simulation ist deterministisch, nichts wird NaN, Kämpfe enden.
import { Sim, TPS, W, H, S0, S1 } from '../src/sim/sim.js';
import { CARDS, CARD, UNITS, LEADERS, START_DECK } from '../src/sim/cards.js';
import { Bot, makeDeck } from '../src/sim/ai.js';
import assert from 'node:assert';
const ids = CARDS.map(c => c.id); let n = 0; const ok = (m) => { n++; console.log('ok', m); };

function check(sim) {
  for (const e of sim.ents) {
    assert(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.hp), `NaN bei ${e.uid}`);
    assert(e.x >= -.1 && e.x <= W + .1 && e.y >= -.1 && e.y <= H + .1, `${e.uid} außerhalb ${e.x},${e.y}`);
    if (!e.dead && e.kind === 'u' && !e.fly && !e.jump && !e.lift && !e.fling && e.y > S0 + .05 && e.y < S1 - .05) assert(sim.inGate(e.x, -.35) !== null, `${e.uid} steckt im Zaun bei ${e.x},${e.y}`);
  }
  for (const p of sim.players) assert(p.coffee >= -1e-6 && p.coffee <= 10.001, 'Kaffee außerhalb');
}
export function battle(seed, decks, o = {}) {
  const sim = new Sim({ seed, gates: o.gates || 'zwei', mods: o.mods, waves: o.waves, boss: o.boss, players: decks.map((d, i) => ({ deck: d, lvl: o.lvl || 1, levels: Object.fromEntries(d.map(c => [c, o.lvl || 1])), leader: LEADERS[(seed + i) % 8].id, need: 14, fert: d[0], noBase: o.waves && i === 1 && false, invuln: o.waves && i === 1 })) });
  const bots = [new Bot(0, o.k0 ?? .9, seed * 7 + 1, o.P0), new Bot(1, o.k1 ?? .9, seed * 13 + 5, o.P1)]; const log = [];
  let guard = 0; while (!sim.over && guard++ < 20 * 420) { const c = []; for (const b of bots) { if (o.waves && b.s) continue; const a = b.act(sim); if (a) c.push(a); } if (c.length) log.push([sim.tick, c]); sim.step(c); if (guard % 40 === 0) check(sim); }
  return { sim, log, guard };
}
const part = process.argv[1].endsWith('sim.test.mjs') ? process.argv[2] : null;
const { Rng } = await import('../src/sim/sim.js');
if (part === 'karten') {
  assert(CARDS.length >= 80); assert.equal(new Set(ids).size, ids.length); ok(`${CARDS.length} Karten, alle eindeutig`);
  for (const c of CARDS) {
    const deck = [c.id, ...START_DECK.filter(x => x !== c.id)].slice(0, 8);
    const sim = new Sim({ seed: 5, players: [{ deck, inf: 1, lvl: 5 }, { deck: START_DECK, inf: 1, lvl: 5 }], trainEvery: 0 });
    sim.players[0].hand[0] = c.id; sim.players[0].last = 'schaufelzwerg';
    ['zipfelbande', 'taubenplage', 'betonzwerg', 'senfspritzer'].forEach((e, i) => sim.cast(1, e, 5, 4 + i, 19));
    sim.cast(0, 'schaufelzwerg', 5, 5, 13);
    for (let i = 0; i < 40; i++) sim.step();
    const y = c.type === 'z' && c.id !== 'kopie' && !c.spell.own && !c.spell.ally && c.spell.k !== 'clone' ? 16.8 : 12.5;
    assert(sim.play(0, c.id, 5, y), `nicht spielbar: ${c.id}`);
    for (let i = 0; i < TPS * 40; i++) { sim.step(); if (i % 20 === 0) check(sim); }
  }
  ok('jede Karte spielbar, kein Absturz');
}
if (part === 'determ') {
  for (let s = 1; s <= 5; s++) { const r = new Rng(s), d = [makeDeck(r, ids), makeDeck(r, ids)]; const a = battle(s, d), b = battle(s, d); assert.equal(a.sim.hash(), b.sim.hash());
    const c = new Sim({ ...a.sim.o }); const m = new Map(a.log); while (!c.over) c.step(m.get(c.tick)); assert.equal(c.hash(), a.sim.hash(), 'Replay weicht ab'); }
  ok('deterministisch, Replays stimmen');
}
if (part?.startsWith('kampf')) {
  const o = +part[5]; let len = 0, N = 60, w = [0, 0, 0];
  for (let i = 0; i < N; i++) { const s = i * 2 + o, r = new Rng(s + 99), g = ['zwei', 'drei', 'mitte', 'weit', 'vier'][s % 5]; const { sim } = battle(s + 99, [makeDeck(r, ids), makeDeck(r, ids)], { gates: g, mods: s % 4 === 3 ? { chaos: 1, coffee: 1.5 } : s % 7 === 0 ? { twins: 1 } : {}, lvl: 1 + s % 12 }); assert(sim.over, 'Kampf endet nicht'); w[sim.over.w + 1]++; len += sim.tick / TPS; }
  ok(`${N} Kämpfe: Unentschieden ${w[0]}, Siege ${w[1]}/${w[2]}, Ø ${(len / N).toFixed(0)} s Spielzeit`);
}
if (part === 'skill') {
  let win = 0; for (let s = 0; s < 40; s++) { const r = new Rng(s + 500), d = makeDeck(r, ids); const { sim } = battle(s + 500, [d, d.slice()], { k0: .95, k1: .1 }); if (sim.over.w === 0) win++; }
  ok(`starker Bot schlägt schwachen in ${Math.round(win / 40 * 100)} %`); assert(win > 26, 'Bot-Stärke wirkt nicht');
}
if (part === 'modi') {
  let waves = 0; for (let s = 0; s < 6; s++) { const r = new Rng(s + 70); const { sim } = battle(s + 70, [makeDeck(r, ids), START_DECK], { waves: ids.filter(i => CARD[i].type === 't'), lvl: 3 }); waves += sim.wave; } ok(`Überleben: Ø ${(waves / 6).toFixed(1)} Wellen`);
  for (const b of Object.keys(UNITS).filter(k => k.startsWith('boss_'))) { const r = new Rng(3); const { sim } = battle(33, [makeDeck(r, ids), makeDeck(r, ids)], { boss: b }); assert(sim.over); } ok('alle Bosse laufen');
}
