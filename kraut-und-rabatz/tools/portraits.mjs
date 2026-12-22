// Rendert alle Kartenbilder aus den 3D-Modellen: assets/karten.webp, assets/arenen.webp, assets/icon-*.png
import fs from 'node:fs'; import { page } from './shot.mjs';
const { p, close } = await page(new URL('./portraits.js', import.meta.url).pathname, 720, 440); await p.waitForFunction('window.ready');
const put = (f, u) => { fs.writeFileSync(new URL('../assets/' + f, import.meta.url), Buffer.from(u.split(',')[1], 'base64')); console.log(f, (u.length * .75 / 1024 | 0) + ' KB'); };
const W = 168, H = 184, N = 12, a = await p.evaluate(([w, h, n]) => window.cards(w, h, n), [W, H, N]); put('karten.webp', a.url);
for (const s of [512, 192]) put(`icon-${s}.png`, await p.evaluate(s => window.icon(s), s));
put('arenen.webp', await p.evaluate(() => window.arenas(480, 293)));
fs.writeFileSync(new URL('../assets/atlas.js', import.meta.url), `// erzeugt von tools/portraits.mjs\nexport const ATLAS = ${JSON.stringify({ w: W, h: H, n: N, rows: Math.ceil(a.ids.length / N), ids: a.ids })};\n`); await close();
