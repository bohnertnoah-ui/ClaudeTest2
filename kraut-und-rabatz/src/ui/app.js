// Gerüst: Kopfzeile, Reiter, Wechsel zwischen den Bereichen.
import { h, $, ic, num, bar, stack, toast } from './dom.js'; import { sfx, music } from '../audio/audio.js'; import * as M from '../meta/save.js'; import { Diorama } from './diorama.js';
export const A = { world: null, dio: null, tab: 'home', views: {}, reg(id, f) { this.views[id] = f; } };
const TABS = [['shop', 'Laden', 'shop'], ['cards', 'Karten', 'cards'], ['home', 'Zoff', 'zoff'], ['club', 'Verein', 'club'], ['garden', 'Garten', 'garden']];
const dots = { shop: () => M.S.shop.free ? 0 : 1, cards: () => M.badge(), home: () => 0, club: () => clubDue(), garden: () => M.S.beds.filter(b => b && Date.now() >= b.at).length };
let clubDue = () => 0; export const setClubDue = f => { clubDue = f; };
export function mount(world) {
  A.world = world; const S = M.S; const app = $('#app'); app.append(h('div#menu')); $('#menu').append(h('div.topb'), h('main#view'), h('nav.tabs', TABS.map(([id, n, i]) => h('button', { 'data-t': id, onclick: () => { if (A.tab !== id) { sfx('tab'); go(id); } } }, ic(i), h('span', n)))), h('i')); $('#menu').lastChild.remove(); app.append(h('div#layer'), h('div#toast', { role: 'status' })); A.dio = new Diorama(world); void S; go('home');
  setInterval(() => { if (document.body.classList.contains('fight') || document.hidden) return; A.tickers?.forEach(f => f()); drawDots(); }, 1000);
}
export function top() {
  const S = M.S, t = $('.topb'), n = M.xpNeed(S.lvl), old = A.old || { kk: S.kk, gz: S.gz }; if (!t) return; const kk = h('b', num(S.kk)), gz = h('b', num(S.gz)); t.replaceChildren(h('button.me', { onclick: () => A.profile(), 'aria-label': 'Profil' }, h('span.lvb', S.lvl), h('span.n', h('b', S.name || 'Gartenneuling'), bar(S.lvl >= M.MAXL ? n : S.xp, n, 'blu', S.lvl >= M.MAXL ? 'Höchste Stufe' : undefined))), h('span.gap'), h('span.cur', { title: 'Kronkorken' }, ic('kk'), kk), h('span.cur', { title: 'Goldzwerge' }, ic('gz'), gz), h('button.gb', { onclick: () => A.settings(), 'aria-label': 'Einstellungen' }, ic('gear')));
  import('./dom.js').then(d => { if (old.kk !== S.kk) d.countUp(kk, old.kk, S.kk); if (old.gz !== S.gz) d.countUp(gz, old.gz, S.gz); }); A.old = { kk: S.kk, gz: S.gz };
}
export function drawDots() { for (const b of document.querySelectorAll('.tabs button')) { const n = dots[b.dataset.t](); let d = b.querySelector('.dot'); if (!n) { d?.remove(); continue; } if (!d) b.append(d = h('b.dot')); d.textContent = n; } }
export function go(id) { A.tab = id; A.tickers = []; for (const b of document.querySelectorAll('.tabs button')) { b.classList.toggle('on', b.dataset.t === id); b.setAttribute('aria-current', b.dataset.t === id ? 'page' : 'false'); } draw(); $('#view').scrollTop = 0; music('menu'); }
export function draw() { const v = $('#view'), id = A.tab, y = v.scrollTop; A.tickers = []; v.className = id === 'home' ? 'home' : 'solid'; $('#menu').className = id === 'home' ? '' : 'sol'; top(); drawDots(); v.replaceChildren(A.views[id]()); v.scrollTop = y; if (id === 'home') A.dio.start(); else A.dio.stop(); }
export const back = () => { while (stack.length) stack[stack.length - 1].close(); }; export { toast };
