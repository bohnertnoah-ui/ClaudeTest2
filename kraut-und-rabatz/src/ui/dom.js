// Kleine Helfer: Elemente, Karten, Fenster, Hinweise.
import { CARD, RARITY, FACTIONS } from '../sim/cards.js'; import { ATLAS } from '../../assets/atlas.js'; import { I } from './icons.js'; import { S, lvlOf, needOf, canUp, MAXL } from '../meta/save.js'; import { sfx } from '../audio/audio.js';
export const $ = (q, r = document) => r.querySelector(q);
export function h(tag, p, ...kids) {
  const [t0, ...cl] = tag.split('.'), [t, id] = t0.split('#'), e = document.createElement(t || 'div'); if (id) e.id = id; if (cl.length) e.className = cl.join(' '); if (t === 'button') e.type = 'button';
  if (p && (typeof p !== 'object' || p.nodeType || Array.isArray(p))) { kids.unshift(p); p = null; }
  for (const k in p || {}) { const v = p[k]; if (v === undefined || v === null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k === 'style' && typeof v === 'object') for (const c in v) c.startsWith('--') ? e.style.setProperty(c, v[c]) : e.style[c] = v[c]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false && c !== '') e.append(c.nodeType ? c : document.createTextNode(c)); return e;
}
export const ic = (n, cls = '') => h('i', { cls: 'ic ' + cls, html: I[n] || n }), num = n => Math.round(n).toLocaleString('de-DE');
export const dur = ms => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60), st = Math.floor(m / 60); return st >= 24 ? `${Math.floor(st / 24)} T ${st % 24} Std` : st ? `${st} Std ${m % 60} Min` : m ? `${m} Min${m < 10 ? ' ' + s % 60 + ' s' : ''}` : `${s} s`; };
const IDX = Object.fromEntries(ATLAS.ids.map((k, i) => [k, i]));
export function art(id, cls = '') { const i = IDX[id] ?? 0; return h('i', { cls: 'art ' + cls, style: { backgroundPosition: `${i % ATLAS.n / (ATLAS.n - 1) * 100}% ${Math.floor(i / ATLAS.n) / (ATLAS.rows - 1) * 100}%`, backgroundSize: `${ATLAS.n * 100}% ${ATLAS.rows * 100}%` } }); }
export const arenaPic = (i, cls = '') => h('i', { cls: 'apic ' + cls, style: { backgroundPosition: `0 ${i * 10}%`, backgroundSize: '100% 1100%' } });
// Karte als Samentütchen
const SHY = { karotten: 'Karotten\u00adkommando', flora: 'Fleisch\u00adfresser-Flora', stempel: 'Sach\u00adbearbeiter Stempel', paragraphenreiter: 'Paragraphen\u00adreiter' };
export function card(id, o = {}) {
  const c = CARD[id], own = S.cards[id], l = o.lv ?? (own ? own.l : 1), up = o.up !== false && own && canUp(id), n = own ? own.n : 0;
  return h((o.tag || 'button') + '.card', { cls: `r-${c.rar}${o.locked ? ' locked' : ''}${o.cls ? ' ' + o.cls : ''}`, style: { '--f': FACTIONS[c.fac].color }, 'data-id': id, onclick: o.on, 'aria-label': `${c.name}, ${c.cost} Kaffee${own ? ', Stufe ' + l : ''}` },
    h('span.win', art('c_' + id)), h('b.cost', c.id === 'kopie' ? '?' : c.cost), h('span.nm', SHY[id] || c.name), o.plain ? null : o.locked ? h('span.lv', o.locked === true ? 'Unentdeckt' : o.locked) : h('span.lv', 'Stufe ' + l),
    o.bar && own ? h('span.pb', { cls: up ? 'up' : '' }, h('i', { style: { width: l >= MAXL ? '100%' : Math.min(100, n / needOf(id, l) * 100) + '%' } }), h('em', l >= MAXL ? 'Voll' : `${n}/${needOf(id, l)}`)) : null, own?.nw && o.nw ? h('b.new', 'Neu') : null, o.badge ? h('b.bdg', o.badge) : null, o.count ? h('b.cnt', '×' + o.count) : null);
}
export const btn = (label, on, o = {}) => h('button.btn', { cls: o.cls || '', disabled: o.off, onclick: e => { sfx(o.s || 'tap'); on(e); } }, o.ic ? ic(o.ic) : null, h('span', label), o.sub ? h('small', o.sub) : null, o.cost ? h('b.pr', ic(o.cost[0]), num(o.cost[1])) : null);
const layer = () => $('#layer'); export const stack = [];
// Fenster: sheet = von unten, box = mittig
export function open(o) {
  const w = h('div.ov', { cls: o.kind || 'sheet', onpointerdown: e => { if (e.target === w && !o.hard) close(); } }), close = r => { if (w.dead) return; w.dead = 1; stack.splice(stack.indexOf(api), 1); w.classList.add('out'); setTimeout(() => w.remove(), 180); o.onclose?.(r); };
  const p = h('div.pn', { cls: o.cls || '', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Fenster' }, o.title ? h('header', h('h2', o.title), o.hard ? null : h('button.xb', { 'aria-label': 'Schließen', html: I.x, onclick: () => { sfx('back'); close(); } })) : null); const api = { el: w, p, close, body: h('div.bd') }; p.append(api.body); w.append(p);
  if (o.body) api.body.append(...[o.body].flat(3).filter(Boolean)); if (o.foot) p.append(h('footer', o.foot)); layer().append(w); stack.push(api); if (o.title || o.focus) setTimeout(() => (p.querySelector('.btn:not([disabled])') || p.querySelector('button'))?.focus({ preventScroll: true }), 30); return api;
}
export const ask = (title, text, yes, no = 'Abbrechen', o = {}) => new Promise(r => { let v = false; const d = open({ kind: 'box', title, body: h('p.tx', text), onclose: () => r(v), foot: [no ? btn(no, () => d.close(), { cls: 'gh', s: 'back' }) : null, btn(yes, () => { v = true; d.close(); }, { cls: o.cls || '' })] }); });
let tq = 0; export function toast(t, o = {}) { const e = h('div.toast', o.ic ? ic(o.ic) : null, h('span', t)); $('#toast').append(e); tq++; setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 250); tq--; }, o.t || 2300); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); if (o.s) sfx(o.s); }
export const vib = n => { if (S?.set.vib) try { navigator.vibrate?.(n); } catch { } };
// Zahl hochzählen
export function countUp(e, a, b, ms = 700) { const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / ms); e.textContent = num(a + (b - a) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
export const bar = (v, n, cls = '', txt) => h('span.bar', { cls }, h('i', { style: { width: Math.min(100, v / n * 100) + '%' } }), txt === undefined ? h('em', `${num(Math.min(v, n))} / ${num(n)}`) : txt ? h('em', txt) : null);
export { RARITY, FACTIONS, lvlOf };
