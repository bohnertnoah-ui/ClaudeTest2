// Browser-Helfer: startet dist/index.html, sammelt Fehler, macht Bilder.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/usr/lib/node_modules/')('playwright'); }
export async function ui(o = {}) {
  const html = fs.readFileSync(new URL('../dist/kraut-und-rabatz.html', import.meta.url)), srv = o.url ? null : http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(html); }).listen(0); if (srv) await new Promise(r => srv.on('listening', r));
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [], url = o.url || 'http://localhost:' + srv.address().port, ctx = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1, hasTouch: !!o.touch, isMobile: !!o.touch });
  const open = async (hash = '#test', init) => { const p = await ctx.newPage(); if (init) await p.addInitScript(init); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push('[c] ' + m.text().slice(0, 300)); }); await p.goto(url + '/' + hash); await p.waitForSelector('#menu', { timeout: 20000 }).catch(e => { console.log('START FEHLT', errs.slice(0, 5)); throw e; }); return p; };
  return { b, ctx, url, open, errs, close: async () => { await b.close(); srv?.close(); } };
}
export const D = process.env.OUT || "/tmp";
