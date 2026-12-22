// Hilfsskript: bündelt ein Entwicklungs-Entry und macht einen Screenshot davon.
import { build } from 'esbuild'; import { createRequire } from 'node:module'; import http from 'node:http';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/usr/lib/node_modules/')('playwright'); }
export { pw };
export async function page(entry, w, h, o = {}) {
  const r = await build({ entryPoints: [entry], bundle: true, write: false, format: 'iife', loader: { '.woff2': 'dataurl', '.webp': 'dataurl' } });
  const html = `<!DOCTYPE html><body style="margin:0;background:${o.bg || '#4b7a3c'}"><script>${r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script>`;
  const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(html); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1 });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'log') console.log('[page]', m.text().slice(0, 600)); }); p.on('pageerror', e => console.log('[error]', e.message, (e.stack || '').slice(0, 400)));
  await p.goto('http://localhost:' + srv.address().port); return { p, close: async () => { await b.close(); srv.close(); } };
}
