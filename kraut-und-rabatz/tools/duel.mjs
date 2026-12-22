// Misst Bot-Stärke: node tools/duel.mjs 0.95 0.1 [Anzahl]
import { parentPort, isMainThread } from 'node:worker_threads';
import { battle } from '../test/sim.test.mjs'; import { makeDeck } from '../src/sim/ai.js'; import { CARDS } from '../src/sim/cards.js'; import { Rng } from '../src/sim/sim.js'; import { pool } from './pool.mjs';
const ids = CARDS.map(c => c.id);
if (isMainThread) {
  const [a, b, n = 150] = process.argv.slice(2).map(Number); let w = 0, d = 0, len = 0, left = [0, 0];
  await pool(new URL(import.meta.url), Array.from({ length: n }, (_, s) => ({ s: s + 1000, a, b })), r => { if (r.w === 0) w++; if (r.w < 0) d++; len += r.t; });
  console.log(`k=${a} gegen k=${b}: ${(w / n * 100).toFixed(0)} % Siege, ${d} Unentschieden, Ø ${(len / n / 20).toFixed(0)} s`);
} else parentPort.on('message', j => { const r = new Rng(j.s), d = makeDeck(r, ids); const flip = j.s % 2; const { sim } = battle(j.s, [d, d.slice()], flip ? { k0: j.b, k1: j.a } : { k0: j.a, k1: j.b }); parentPort.postMessage({ w: sim.over.w < 0 ? -1 : flip ? 1 - sim.over.w : sim.over.w, t: sim.tick }); });
