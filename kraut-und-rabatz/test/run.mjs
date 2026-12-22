// Startet alle Testteile gleichzeitig. Einzeln: node test/sim.test.mjs karten
import { spawn } from 'node:child_process';
const parts = ['karten', 'determ', 'kampf0', 'kampf1', 'skill', 'modi', 'netz']; let bad = 0;
await Promise.all(parts.map(p => new Promise(r => { let o = ''; const c = spawn(process.execPath, [new URL(p === 'netz' ? './net.test.mjs' : './sim.test.mjs', import.meta.url).pathname, p]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); const uhr = setTimeout(() => c.kill(), 240000); c.on('close', (k, sig) => { clearTimeout(uhr); const f = k !== 0 || !/^ok/m.test(o); if (f) bad++; process.stdout.write(`[${p}] ${f ? 'FEHLER' + (sig ? ' (abgebrochen)' : '') : 'ok'}\n${o}`); r(); }); })));
console.log(bad ? `\n${bad} Teile fehlgeschlagen` : '\nAlle Tests bestanden'); process.exit(bad ? 1 : 0);
