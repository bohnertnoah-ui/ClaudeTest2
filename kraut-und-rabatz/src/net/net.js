// Duelle zwischen echten Menschen: beide Geräte rechnen denselben Kampf (Lockstep), übertragen werden nur die Züge.
import { CARD, LEADER } from '../sim/cards.js'; import { DT } from '../sim/sim.js';
const TURN = 5, DELAY = 2, rid = () => Math.random().toString(36).slice(2, 10);

// ---------- Verbindungen: jede kann send(obj), onmsg, close()
export async function roomLink(code) { const room = await Promise.race([window.claude?.use?.('room') ?? null, new Promise(r => setTimeout(() => r(null), 9000))]); if (!room) return null; const r = await room.join('kr-' + code); if (!r) return null; const L = { kind: 'room', onmsg: null, send: o => { try { Promise.resolve(r.emit('m', o)).catch(() => { L.err = 1; }); } catch { L.err = 1; } }, close: () => { try { r.leave?.(); } catch { } } }; r.on('m', (a, b) => { const o = a && a.f ? a : a?.data && a.data.f ? a.data : b && b.f ? b : null; if (o) L.onmsg?.(o); }); return L; }
export function wsLink(code) { return new Promise(res => { let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?c=' + encodeURIComponent(code)); } catch { return res(null); } const L = { kind: 'ws', onmsg: null, send: o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }, close: () => ws.close() }; ws.onmessage = e => { try { const o = JSON.parse(e.data); if (o && o.f) L.onmsg?.(o); } catch { } }; ws.onopen = () => res(L); ws.onerror = () => res(null); setTimeout(() => res(ws.readyState === 1 ? L : null), 5000); }); }
export function tabLink(code) { if (typeof BroadcastChannel === 'undefined') return null; const b = new BroadcastChannel('kr-' + code), L = { kind: 'tab', onmsg: null, send: o => b.postMessage(o), close: () => b.close() }; b.onmessage = e => { if (e.data && e.data.f) L.onmsg?.(e.data); }; return L; }
export const hasRoom = () => !!window.claude?.use; export const link = async code => window.KR_LAN ? wsLink(code) : hasRoom() ? roomLink(code) : tabLink(code);

const okDeck = d => Array.isArray(d) && d.length === 8 && new Set(d).size === 8 && d.every(id => typeof id === 'string' && Object.hasOwn(CARD, id));
// Zwei Leute zusammenbringen. Liefert {seed, me, them, side} oder null bei Abbruch.
export function pair(L, mine, st = {}) {
  return new Promise(res => {
    const id = rid(), s = Math.random() * 2 ** 31 | 0, seen = {}; let want = null, done = false, t0 = Date.now(); const hi = () => L.send({ k: 'hi', f: id, g: want, s, n: mine.name, d: mine.deck, l: mine.leader, x: mine.fert });
    const fin = r => { if (done) return; done = true; clearInterval(iv); res(r); }; st.cancel = () => fin(null);
    L.onmsg = o => { if (o.f === id || typeof o.f !== 'string' || o.k !== 'hi' || !okDeck(o.d) || !Object.hasOwn(LEADER, o.l)) return; seen[o.f] = { ...o, at: Date.now() }; if (o.g === id) want = o.f; else if (!want && !o.g) want = o.f; else if (want === o.f && o.g && o.g !== id) want = null;
      if (want === o.f && o.g === id) { hi(); const a = id < o.f; fin({ id, them: o.f, side: a ? 0 : 1, seed: ((s ^ o.s) >>> 0) || 7, name: String(o.n || 'Nachbar').slice(0, 18), deck: o.d.slice(), leader: o.l, fert: o.d.includes(o.x) ? o.x : null, hi }); } else hi(); st.on?.(Object.keys(seen).length); };
    const iv = setInterval(() => { for (const k in seen) if (Date.now() - seen[k].at > 4000) { delete seen[k]; if (want === k) want = null; } hi(); st.tick?.(Date.now() - t0); }, 800); hi();
  });
}
const clean = (c, side) => { if (!c || typeof c !== 'object') return null; if (c.t === 'p') return typeof c.c === 'string' && Object.hasOwn(CARD, c.c) && Number.isFinite(c.x) && Number.isFinite(c.y) ? { t: 'p', p: side, c: c.c, x: c.x, y: c.y } : null; if (c.t === 'l' || c.t === 'q') return { t: c.t, p: side }; if (c.t === 'e') return { t: 'e', p: side, e: String(c.e).slice(0, 10) }; return null; };

export class Lockstep {
  constructor(L, m) {
    this.L = L; this.m = m; this.my = {}; this.their = {}; this.pend = []; this.ack = DELAY - 1; this.top = DELAY - 1; this.theirAck = DELAY - 1; this.sealed = DELAY - 1; this.last = Date.now(); this.lost = false; this.hash = {}; this.desync = 0;
    for (let i = 0; i < DELAY; i++) this.my[i] = this.their[i] = []; L.onmsg = o => this.recv(o); this.iv = setInterval(() => { const q = Date.now() - this.last; this.lost = q > 2500; if (this.lost || this.wait) this.flush(); if (!this.heard) m.hi(); if (!this.wait) this.w0 = Date.now(); if (q > 25000 || Date.now() - this.w0 > 45000) this.gone = true; }, 300);
  }
  recv(o) {
    if (o.f !== this.m.them) return; this.last = Date.now(); if (o.k !== 't') return; this.heard = true; if (Number.isFinite(o.a)) this.theirAck = Math.max(this.theirAck, o.a);
    if (Array.isArray(o.q)) for (const e of o.q.slice(0, 60)) if (Array.isArray(e) && Number.isInteger(e[0]) && !(e[0] in this.their) && Array.isArray(e[1])) { this.their[e[0]] = e[1].slice(0, 12).map(c => clean(c, 1 - this.m.side)).filter(Boolean); this.top = Math.max(this.top, e[0]); } while ((this.ack + 1) in this.their) this.ack++;
    if (Array.isArray(o.h)) { const mine = this.hash[o.h[0]]; if (mine !== undefined && mine !== o.h[1]) this.desync++; }
  }
  push(c) { this.pend.push(c); }
  flush() { const q = []; for (let i = this.theirAck + 1; i <= this.sealed; i++) q.push([i, this.my[i]]); this.L.send({ k: 't', f: this.m.id, a: this.ack, q: q.slice(0, 40), h: this.lh }); }
  next(T, sim) {
    if (T % TURN) return []; const n = T / TURN; if (this.sealed < n + DELAY) { this.sealed = n + DELAY; this.my[this.sealed] = this.pend.splice(0, 8); if (T % 100 === 0) { this.lh = [T, sim.hash()]; this.hash[T] = this.lh[1]; } this.flush(); }
    if (this.gone) { this.wait = false; return [{ t: 'q', p: 1 - this.m.side }]; } if (!(n in this.their)) { this.wait = true; return null; } this.wait = false; const a = this.my[n] || [], b = this.their[n]; return this.m.side === 0 ? [...a, ...b] : [...b, ...a];
  }
  // Wer hinterherhinkt, rechnet kurz schneller.
  pace(acc, tick) { const lead = this.top - DELAY - Math.floor(tick / TURN); return lead > 8 ? Math.max(acc, 40 * DT) : lead > 1 ? acc + DT * .5 : acc; }
  close() { clearInterval(this.iv); this.flush(); setTimeout(() => { this.flush(); this.L.close(); }, 400); }
}
