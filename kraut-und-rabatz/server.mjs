// Kleiner Spielserver ohne Abhängigkeiten: liefert dist/ aus und leitet Duelle im WLAN weiter.
// Start: node server.mjs [Port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist'), port = +(process.argv[2] || process.env.PORT || 4711), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const srv = http.createServer((q, s) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(dir, u === '/' ? 'index.html' : u); if (!f.startsWith(dir + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return s.end('Hier wächst nichts.'); }
  let b = fs.readFileSync(f); if (f.endsWith('index.html')) b = Buffer.from(b.toString().replace('<head>', '<head><script>window.KR_LAN=1</script>')); s.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); s.end(b);
});
const rooms = new Map();
const frame = b => { const n = b.length, h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null; return h && Buffer.concat([h, b]); };
srv.on('upgrade', (q, k) => {
  const key = q.headers['sec-websocket-key'], c = new URL(q.url, 'http://x').searchParams.get('c'); if (!key || !c || c.length > 40) return k.destroy();
  k.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); k.setNoDelay(true);
  const R = rooms.get(c) || rooms.set(c, new Set()).get(c); R.add(k); let buf = Buffer.alloc(0); const bye = () => { R.delete(k); if (!R.size) rooms.delete(c); k.destroy(); };
  k.on('data', d => { buf = Buffer.concat([buf, d]); if (buf.length > 1e6) return bye(); for (; ;) { if (buf.length < 6) return; const op = buf[0] & 15, m = buf[1] & 128; let n = buf[1] & 127, o = 2; if (!m || n === 127) return bye(); if (n === 126) { if (buf.length < 8) return; n = buf.readUInt16BE(2); o = 4; } if (buf.length < o + 4 + n) return; const M = buf.subarray(o, o + 4), p = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= M[i & 3]; buf = buf.subarray(o + 4 + n); if (op === 8) return bye(); if (op === 9) { k.write(Buffer.concat([Buffer.from([0x8a, p.length]), p])); continue; } if (op === 1) { const f = frame(p); if (f) for (const x of R) if (x !== k) x.write(f); } } });
  k.on('close', bye); k.on('error', bye);
});
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} ist belegt. Versuch: node server.mjs ${port + 1}` : e.message); process.exit(1); });
srv.listen(port, () => { console.log('\n  Kraut & Rabatz läuft.\n\n  Auf diesem Rechner:  http://localhost:' + port); for (const n of Object.values(os.networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log('  Handy im WLAN:       http://' + n.address + ':' + port); console.log('\n  Beenden mit Strg+C\n'); });
