// Sucht bessere Bot-Stellschrauben: Hill-Climbing, neue Variante gegen aktuelle beste.
import { parentPort, isMainThread } from 'node:worker_threads';
import { battle } from '../test/sim.test.mjs'; import { makeDeck, TUNE } from '../src/sim/ai.js'; import { CARDS } from '../src/sim/cards.js'; import { Rng } from '../src/sim/sim.js'; import { pool } from './pool.mjs';
const ids = CARDS.map(c => c.id);
if (isMainThread) {
  const secs = +(process.argv[2] || 55), t0 = Date.now(); let best = { ...TUNE }, round = 0, seed = 1e4;
  while (Date.now() - t0 < secs * 1000) {
    round++; const V = Array.from({ length: 4 }, () => { const v = { ...best }; for (const k in v) if (Math.random() < .35) v[k] = +(v[k] * (1 + (Math.random() - .5) * .9)).toFixed(3); return v; });
    const w = V.map(() => 0), n = 60, jobs = []; for (let s = 0; s < n; s++) V.forEach((v, i) => jobs.push({ s: seed + s, i, P: v, B: best })); seed += n;
    await pool(new URL(import.meta.url), jobs, r => w[r.i] += r.w); const b = w.indexOf(Math.max(...w)); if (w[b] / n > .57) { best = V[b]; console.log(round, (w[b] / n * 100).toFixed(0) + '%', JSON.stringify(best)); }
  }
  console.log('BEST', JSON.stringify(best));
} else parentPort.on('message', j => { const r = new Rng(j.s), d = makeDeck(r, ids), f = j.s % 2; const { sim } = battle(j.s, [d, d.slice()], { k0: .95, k1: .95, P0: f ? j.B : j.P, P1: f ? j.P : j.B }); parentPort.postMessage({ i: j.i, w: sim.over.w < 0 ? .5 : sim.over.w === (f ? 1 : 0) ? 1 : 0 }); });
