// Automatisches Balancing: tausende Bot-Kämpfe mit Zufallsdecks, Werte werden Richtung 50 % Siegquote gezogen.
// Aufruf: node tools/balance.mjs [Runden] [Kämpfe je Runde]. Schreibt src/sim/balance.js.
import { parentPort, isMainThread } from 'node:worker_threads';
import fs from 'node:fs'; import { battle } from '../test/sim.test.mjs'; import { makeDeck } from '../src/sim/ai.js'; import { CARDS, CARD, UNITS } from '../src/sim/cards.js'; import { Rng } from '../src/sim/sim.js'; import { BAL } from '../src/sim/balance.js'; import { pool } from './pool.mjs';
const ids = CARDS.map(c => c.id), skip = new Set(['kopie', 'duschgel', 'abschlepp', 'qualm', 'kaffeemaschine', 'trampolin']);
const unitsOf = c => { if (c.type === 'z') return c.spell.u ? [c.spell.u] : [c.id]; const o = [c.unit]; for (let i = 0; i < o.length; i++) { const u = UNITS[o[i]]; for (const k of [u.ds, u.sprout, u.spawn]) if (k && k.u && !o.includes(k.u)) o.push(k.u); } return o.slice(0, c.id === 'matroschka' || c.id === 'kompostwurm' ? 3 : 1); };
if (isMainThread) {
  const rounds = +(process.argv[2] || 1), N = +(process.argv[3] || 1200); let seed = Date.now() % 1e6; let last;
  for (let r = 0; r < rounds; r++) {
    const W = {}, P = {}; await pool(new URL(import.meta.url), Array.from({ length: N }, (_, i) => ({ s: seed + i, bal: BAL })), m => { if (m.w < 0) return; m.d.forEach((d, s) => d.forEach(c => { P[c] = (P[c] || 0) + 1; if (m.w === s) W[c] = (W[c] || 0) + 1; })); }); seed += N;
    const wr = c => (W[c] || 0) / (P[c] || 1); last = ids.map(c => [c, wr(c), P[c]]).sort((a, b) => a[1] - b[1]); const dev = Math.sqrt(last.reduce((a, q) => a + (q[1] - .5) ** 2, 0) / last.length);
    console.log(`Runde ${r + 1}: Streuung ${(dev * 100).toFixed(1)} %  schwach: ${last.slice(0, 6).map(q => q[0] + ' ' + (q[1] * 100 | 0)).join(', ')}  stark: ${last.slice(-6).map(q => q[0] + ' ' + (q[1] * 100 | 0)).join(', ')}`);
    for (const c of CARDS) { if (skip.has(c.id)) continue; const f = 1 - (wr(c.id) - .5) * +(process.argv[4] || .8); for (const u of unitsOf(c)) BAL[u] = +Math.min(1.45, Math.max(.7, (BAL[u] || 1) * Math.min(1.1, Math.max(.9, f)))).toFixed(3); }
    fs.writeFileSync(new URL('../src/sim/balance.js', import.meta.url), '// Vom Balancing-Lauf (npm run balance) erzeugt: Faktor auf Leben und Schaden je Einheit/Aktion.\nexport const BAL = ' + JSON.stringify(BAL).replace(/,"/g, ', "') + ';\n');
  }
} else parentPort.on('message', j => { Object.assign(BAL, j.bal); const r = new Rng(j.s), all = ids; const d = [0, 1].map(() => r.n() < .5 ? makeDeck(r, all) : makeDeck(r, r.shuffle(all.slice()).slice(0, 24))); const { sim } = battle(j.s, d, { gates: ['zwei', 'drei', 'vier', 'weit', 'mitte'][j.s % 5] }); parentPort.postMessage({ w: sim.over.w, d }); });
