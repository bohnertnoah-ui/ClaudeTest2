// Ein Kampf: Simulation takten, zeichnen, Eingaben, Anzeige.
import { Sim, DT, TPS, H, S0, S1, CHAOS, costOf, SCALE } from '../sim/sim.js'; import { CARD, UNITS, LEADER } from '../sim/cards.js'; import { Bot } from '../sim/ai.js';
import { BattleView } from '../render/battleview.js'; import { modelOf } from '../render/models.js'; import { ARENAS } from '../render/arena.js';
import { h, $, ic, art, open, ask, vib, btn, toast } from './dom.js'; import { emote, EMOTES_ALL } from './emotes.js'; import { I } from './icons.js'; import { sfx, music, suspend } from '../audio/audio.js'; import { S } from '../meta/save.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wide = () => innerWidth / innerHeight > 1.05;

class Hand {
  constructor(m, side, top) {
    this.m = m; this.side = side; this.top = top; this.sel = -1; this.pend = {}; const p = m.sim.players[side];
    this.cards = [0, 1, 2, 3].map(i => h('button.hc', { onpointerdown: e => m.grab(e, this, i), 'aria-label': 'Karte ' + (i + 1) }));
    this.next = h('div.nx', h('small', 'Danach'), h('i.nxc')); this.fill = h('i.fl'); this.gh = h('i.gh'); this.num = h('b.cn'); this.cof = h('div.cof', this.gh, this.fill, h('i.tk'), ic('bean'), this.num);
    this.lead = p.leader ? h('button.ld', { onclick: () => m.leader(side), 'aria-label': LEADER[p.leader].ab }, h('i.rg'), art('l_' + p.leader), h('b')) : null; this.emb = top || m.o.two ? null : h('button.emb', { 'aria-label': 'Gesten', html: I.talk, onclick: () => m.emoMenu() });
    this.el = h('div.hand', { cls: top ? 'flip' : '' }, h('div.hl', this.lead, this.next), h('div.hr', this.cof, h('div.hcs', this.cards)), this.emb); this.ids = [];
  }
  update() {
    const p = this.m.sim.players[this.side], c = p.coffee;
    for (let i = 0; i < 4; i++) {
      const id = p.hand[i], e = this.cards[i], k = id + (id === 'kopie' ? costOf(id, p) : '') + (p.fert === id ? p.fertN % 3 : ''); if (this.ids[i] !== k) { const first = this.ids[i] === undefined, ch = first || !this.ids[i].startsWith(id); this.ids[i] = k; if (ch) delete this.pend[i]; const C = CARD[id], q = costOf(id, p), f = p.fert === id && p.fertN % 3 === 2; e.className = `hc r-${C.rar}${f ? ' frt' : ''}${this.sel === i ? ' sel' : ''}`; e.style.setProperty('--f', this.m.F[C.fac].color); e.replaceChildren(art('c_' + id), h('i.cool'), h('b.cost', q > 20 ? '–' : q), h('span.nm', C.name), p.fert === id ? h('i.fdot', { html: I.fert }) : ''); if (ch) { e.classList.add('in'); setTimeout(() => e.classList.remove('in'), 300); } }
      const cost = costOf(id, p), r = Math.min(1, c / cost), ok = p.inf || c >= cost - 1e-6; if (e._ok !== ok) { e._ok = ok; e.classList.toggle('no', !ok); } const y = ok ? 0 : Math.round((1 - r) * 100); if (e._y !== y) { e._y = y; e.style.setProperty('--c', y + '%'); } const pe = !!this.pend[i]; if (e._p !== pe) { e._p = pe; e.classList.toggle('pend', pe); }
    }
    if (this.nid !== p.q[0]) { this.nid = p.q[0]; this.next.lastChild.replaceChildren(art('c_' + this.nid)); this.next.lastChild.style.setProperty('--f', this.m.F[CARD[this.nid].fac].color); }
    const v = p.inf ? 10 : c; this.fill.style.transform = `scaleX(${v / 10})`; const n = p.inf ? '∞' : Math.floor(v + 1e-6); if (this._n !== n) { this._n = n; this.num.textContent = n; this.cof.classList.toggle('full', n === 10); } this.cof.classList.toggle('blk', p.block > 0);
    const s = this.sel >= 0 ? costOf(p.hand[this.sel], p) : 0; if (this._s !== s) { this._s = s; this.gh.style.transform = `scaleX(${s / 10})`; }
    if (this.lead) { const q = Math.min(1, p.charge / p.need), r = q >= 1; if (this._q !== q) { this._q = q; this.lead.style.setProperty('--q', q * 360 + 'deg'); this.lead.classList.toggle('rdy', r); this.lead.lastChild.textContent = r ? 'Los!' : ''; if (r && !this.top) { sfx('snap'); this.m.o.tut?.('ready'); } } }
  }
  pick(i) { this.cards.forEach((e, k) => e.classList.toggle('sel', k === i)); this.sel = i; }
}

export class Match {
  constructor(world, o) {
    this.w = world; this.o = o; this.me = o.me || 0; this.sim = new Sim(o.sim); this.log = []; this.q = []; this.acc = 0; this.speed = o.speed || 1; this.cnt = { train: 0, stolen: 0 }; this.F = o.F; this.dead = false; this.paused = false; this.slow = 1;
    this.bots = (o.bots || []).map(b => new Bot(b.side, b.k, b.seed, b.P)); this.net = o.net; this.aims = new Map();
    world.setArena(o.arena || 0); world.auto = S.set.q === 'auto'; this.ov = $('#ov');
    this.view = new BattleView(world, this.sim, { me: this.me, sfx, overlay: this.ov, leaders: this.sim.players.map(p => p.leader), nums: S.set.nums, watch: !!o.watch, ui: this.ui(), big: wide() ? 1.06 : 1.22 });
    this.build(); this.layout(); this.bind(); music(o.sim.boss ? 'boss' : 'battle'); this.t0 = performance.now(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop); if (o.intro !== false) this.intro();
  }
  build() {
    const o = this.o, A = this.me, B = 1 - A, hud = this.hud = h('div#hud'); const tag = (s, r) => { const p = this.sim.players[s]; return h('div.who', { cls: (r ? 'rt ' : '') + (s === A ? 'mine' : 'foe') }, p.leader ? art('l_' + p.leader) : art(o.sim.boss || 'wachturm'), h('div', h('b', o.names[s] || '…'), h('span.hats', [0, 1, 2].map(() => ic('hat0'))))); };
    this.tagA = tag(A); this.tagB = tag(B, 1); this.clk = h('div.clk', h('small'), h('b')); this.x2 = h('i.x2'); const tl = [this.clk.firstChild, this.clk.lastChild]; this.cl = tl[0]; this.cb = tl[1]; this.clk.append(this.x2);
    this.pb = h('button.pb', { 'aria-label': 'Pause', html: I.pause, onclick: () => this.pause() }); this.top = h('div.tp', this.tagB, this.clk, this.tagA, this.pb); hud.append(this.top); this.ban = h('div.ban'); hud.append(this.ban); this.bub = [h('div.bub.b0'), h('div.bub.b1')]; hud.append(...this.bub); this.feed = h('div.feed'); hud.append(this.feed);
    this.hands = []; if (!o.watch) this.hands.push(new Hand(this, A, false)); if (o.two) this.hands.push(new Hand(this, B, true)); for (const q of this.hands) hud.append(q.el);
    if (o.watch) { this.spd = h('div.spd', [1, 2, 4].map(v => h('button', { onclick: () => { this.speed = v; this.spd.childNodes.forEach(e => e.classList.toggle('on', e.textContent === v + '×')); }, cls: v === this.speed ? 'on' : '' }, v + '×')), h('button', { onclick: () => this.leave() }, 'Beenden')); hud.append(this.spd); }
    $('#app').append(hud); document.body.classList.add('fight'); if (o.two) document.body.classList.add('two');
  }
  layout() {
    const w = this.w, W = wide() && !this.o.two; document.body.classList.toggle('wide', W); const hh = this.hands[0]?.el.offsetHeight || 0, th = this.top.offsetHeight; w.pad = W ? { t: innerHeight <= 520 ? 12 : 16, b: innerHeight <= 520 ? 6 : 16, l: 0, r: innerHeight <= 520 ? 208 : Math.min(340, innerWidth * .3) } : this.o.two ? { t: hh + 6, b: hh + 6, l: 2, r: 2 } : { t: th + 4, b: (this.o.watch ? 64 : hh + 6), l: 2, r: 2 }; if (W) w.pad.l = w.pad.r; w.flip = this.me; w.view({ tilt: W ? .98 : this.o.two ? 1.2 : 1.04 }); w.resize();
  }
  bind() {
    const on = (t, e, f, op) => { t.addEventListener(e, f, op); (this.un || (this.un = [])).push(() => t.removeEventListener(e, f, op)); };
    on(window, 'pointermove', e => this.move(e)); on(window, 'pointerup', e => this.up(e)); on(window, 'pointercancel', e => { this.aims.delete(e.pointerId); }); on($('#gl'), 'pointerdown', e => this.down(e)); on(window, 'resize', () => { clearTimeout(this.rz); this.rz = setTimeout(() => this.layout(), 60); }); on($('#gl'), 'contextmenu', e => { e.preventDefault(); this.hands[0]?.pick(-1); this.hover = null; });
    on(window, 'keydown', e => this.key(e)); on(document, 'visibilitychange', () => { suspend(document.hidden); if (document.hidden && !this.net && !this.sim.over && !this.o.watch) this.pause(); this.t0 = performance.now(); });
  }
  key(e) {
    if (e.repeat || document.querySelector('#layer .ov')) return; const k = e.key.toLowerCase(), H0 = this.hands[0]; if (!H0) { if (k === 'escape') this.leave(); return; }
    if (k >= '1' && k <= '4') { const i = +k - 1; H0.pick(H0.sel === i ? -1 : i); this.hover = this.mouse || null; sfx('tap'); } else if (k === ' ' || k === 'l') { e.preventDefault(); this.leader(this.me); } else if (k === 'escape') { if (H0.sel >= 0) H0.pick(-1); else this.pause(); } else if (k === 'p') this.pause(); else if (k === 'e') this.emoMenu();
  }
  // ---------- Eingabe: ziehen oder antippen
  grab(e, hand, i) { e.preventDefault(); if (this.sim.over || this.paused) return; const was = hand.sel === i; hand.pick(i); sfx('tap'); this.aims.set(e.pointerId, { hand, i, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType !== 'mouse', was, drag: false }); this.o.tut?.('grab'); }
  down(e) { if (this.paused || this.sim.over) return; const [fx, fy] = this.w.pick(e.clientX, e.clientY); let hd = this.hands[0]; if (this.o.two) hd = this.hands.find(q => (q.side === 0) === (fy < 16)) || hd; if (!hd || hd.sel < 0) return; this.aims.set(e.pointerId, { hand: hd, i: hd.sel, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType !== 'mouse', drag: true, field: true }); void fx; }
  move(e) { const a = this.aims.get(e.pointerId); if (e.pointerType === 'mouse') { this.mouse = { x: e.clientX, y: e.clientY }; if (this.hands[0]?.sel >= 0) this.hover = this.mouse; } if (!a) return; a.x = e.clientX; a.y = e.clientY; if (!a.drag && Math.hypot(a.x - a.sx, a.y - a.sy) > 9) a.drag = true; }
  up(e) {
    const a = this.aims.get(e.pointerId); if (!a) return; this.aims.delete(e.pointerId); if (!a.drag) { if (a.was) a.hand.pick(-1); return; } if (this.over(a)) { if (a.field) return; if (Math.hypot(a.x - a.sx, a.y - a.sy) < 30) return; a.hand.pick(-1); return; }
    const t = this.target(a); if (t && t.ok) this.play(a.hand, a.i, t.x, t.y); else { sfx('err'); if (t) this.flash = { t: .5 }; }
  }
  over(a) { const r = a.hand.el.getBoundingClientRect(); return a.x > r.left && a.x < r.right && a.y > r.top + 6 && a.y < r.bottom - (a.hand.top ? 6 : 0); }
  target(a) {
    const hd = a.hand, id = this.sim.players[hd.side].hand[a.i]; if (!id) return null; let [x, y] = this.w.pick(a.x, a.y - (a.touch ? (hd.top ? -26 : 26) : 0)); if (x < -2.5 || x > 20.5 || y < -3 || y > 35) return null; const C = CARD[id === 'kopie' ? this.sim.players[hd.side].last || id : id], half = C.type === 'g' ? .5 : .25; x = clamp(Math.round(x / half) * half, .5, 17.5); y = clamp(Math.round(y / half) * half, .75, 31.25);
    let ok = this.sim.canPlace(hd.side, id, x, y); if (!ok) { const y2 = hd.side ? Math.max(y, H - S0 + .3) : Math.min(y, S0 - .3); if (this.sim.canPlace(hd.side, id, x, y2)) { ok = true; y = y2; } } return { x, y, ok, id, C };
  }
  play(hand, i, x, y) {
    const p = this.sim.players[hand.side], id = p.hand[i], c = costOf(id, p); if (!p.inf && p.coffee < c - 1.2) { sfx('err'); hand.cof.classList.remove('sh'); void hand.cof.offsetWidth; hand.cof.classList.add('sh'); if (!hand.top) this.say('Zu wenig Kaffee'); hand.pick(-1); return; }
    if (hand.pend[i]) return; hand.pend[i] = { id, x, y, c, t: this.sim.tick }; hand.pick(-1); this.hover = null; vib(12); this.o.tut?.('play'); if (!this.net && (p.inf || p.coffee >= c)) this.send({ t: 'p', p: hand.side, c: id, x, y }), hand.pend[i].sent = 1; else if (this.net) { this.net.push({ t: 'p', p: hand.side, c: id, x, y }); hand.pend[i].sent = 1; }
  }
  send(c) { if (this.net) this.net.push(c); else this.q.push(c); }
  leader(side) { const p = this.sim.players[side]; if (this.sim.over || this.paused || p.charge < p.need) { if (!this.sim.over && side === this.me) sfx('err'); return; } this.send({ t: 'l', p: side }); vib(30); this.o.tut?.('leader'); }
  emoMenu() { if (this.emo) { this.emo.remove(); this.emo = null; return; } this.emo = h('div.emo', S.em.map(id => h('button', { 'aria-label': EMOTES_ALL[id] || id, html: emote(id), onclick: () => { this.emo.remove(); this.emo = null; if (performance.now() - (this.le || 0) < 1500) return; this.le = performance.now(); this.send({ t: 'e', p: this.me, e: id }); if (this.bots.length && Math.random() < .45) setTimeout(() => this.botTalk(['haha', 'zunge', 'cool', 'daumen', 'grr'][Math.random() * 5 | 0]), 1300 + Math.random() * 1200); } }))); this.hud.append(this.emo); }
  botTalk(id) { if (!this.dead && !this.sim.over && !this.net && !this.o.two && !this.o.watch && this.o.names[1 - this.me]) this.q.push({ t: 'e', p: 1 - this.me, e: id }); }
  // ---------- Rückmeldungen aus dem Kampf
  say(t, s, cls = '') { const e = h('div', { cls }, h('b', t), s ? h('span', s) : null); this.ban.replaceChildren(e); clearTimeout(this.bt); this.bt = setTimeout(() => e.remove(), s ? 2400 : 1500); }
  ui() {
    const nm = s => this.o.names[s] || 'Gegner'; return {
      played: e => { const hd = this.hands.find(q => q.side === e.p); if (hd) for (const i in hd.pend) delete hd.pend[i]; if (e.p !== this.me || this.o.watch) { const f = h('div', { cls: e.p === this.me ? 'mine' : '' }, h('b.cost', e.cost), art('c_' + e.c)); this.feed.prepend(f); while (this.feed.children.length > 4) this.feed.lastChild.remove(); } this.o.tut?.('played', e); },
      tower: e => { const own = e.side === this.me, T = own ? this.tagB : this.tagA, k = this.sim.players[1 - e.side].hats; T.querySelectorAll('.hats .ic').forEach((q, i) => { if (i < k && !q.on) { q.on = 1; q.innerHTML = I.hat; q.classList.add('got'); } }); if (!e.hq) { this.say(own ? 'Turm verloren' : 'Turm gefallen', own ? 'Der Nachbar darf jetzt auf deine Ecke' : 'Du darfst jetzt in die Ecke bauen', own ? 'bad' : 'good'); if (!own) sfx('hat'); if (Math.random() < .6) setTimeout(() => this.botTalk(own ? ['haha', 'zunge', 'cool'][Math.random() * 3 | 0] : ['heul', 'grr', 'schock'][Math.random() * 3 | 0]), 900); } else this.slow = .3; vib(own ? [60, 40, 90] : 50); this.o.tut?.('tower', e); },
      train: () => { if (!this.trn) { this.trn = 1; this.say('Schranken runter', 'Die Gartenbahn kommt. Runter von den Gleisen'); } }, leader: e => { const l = LEADER[e.l]; this.say(l.ab, `${l.name} (${nm(e.p)})`, e.p === this.me ? 'good' : 'bad'); },
      phase: n => { this.say(n === 1 ? 'Feierabend' : 'Nachspielzeit', n === 1 ? 'Doppelter Kaffee, letzte Minute' : 'Der nächste Turm gewinnt', 'hot'); music('hot'); }, chaos: c => { const [a, b] = CHAOS[c].split(': '); this.say(a, b || 'Halt dich fest', 'hot'); }, wave: n => this.say('Welle ' + n, n % 5 === 0 ? 'Da kommt was Großes' : '', 'hot'), boss: e => { const nms = { boss_adalbert: 'Mega-Zwerg Adalbert', boss_grillosaurus: 'Grill-o-Saurus', boss_taubenkoenig: 'Der Taubenkönig', boss_knitter: 'Oberamtsrat Knitter', boss_mutter: 'Mutter Kompost', boss_karin: 'Karin von nebenan' }; this.say(nms[e?.uid] || 'Boss', 'betritt die Anlage', 'bad'); music('boss'); },
      emote: e => { const b = this.bub[e.p === this.me ? 0 : 1]; b.innerHTML = emote(e.e); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); sfx('talk'); }, over: e => this.finish(e),
    };
  }
  after() { for (const e of this.sim.ev) { if (e.k === 'train' && e.n === 2) this.cnt.train++; else if (e.k === 'steal') { const q = this.sim.get(e.e); if (q && q.side === this.me) this.cnt.stolen++; } } }
  next() {
    const T = this.sim.tick; let c; if (this.o.replay) { c = []; const L = this.o.replay; while (this.ri === undefined ? (this.ri = 0, L.length) : this.ri < L.length) { if (L[this.ri]?.[0] === T) c.push(L[this.ri++][1]); else break; } } else if (this.net) { c = this.net.next(T, this.sim); if (!c) return null; } else {
      c = this.q; this.q = []; for (const hd of this.hands) for (const i in hd.pend) { const p = hd.pend[i], P = this.sim.players[hd.side]; if (!p.sent && P.coffee >= p.c - 1e-6) { p.sent = 1; c.push({ t: 'p', p: hd.side, c: p.id, x: p.x, y: p.y }); } else if (T - p.t > (p.sent ? 30 : 60)) delete hd.pend[i]; } if (!this.hold) for (const b of this.bots) { const a = b.act(this.sim); if (a) c.push(a); }
    }
    if (this.net) for (const hd of this.hands) for (const i in hd.pend) if (T - hd.pend[i].t > 60) delete hd.pend[i]; for (const q of c) this.log.push([T, q]); return c;
  }
  loop(t) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); let dt = Math.min(.25, (t - this.t0) / 1000); this.t0 = t; if (dt <= 0) return; this.w.watch(dt); if (this.paused) dt = 0; const k = this.speed * this.slow; if (this.slow < 1) this.slow = Math.min(1, this.slow + dt * .45); this.acc += dt * k; if (this.net) this.acc = this.net.pace(this.acc, this.sim.tick); let n = 0;
    while (this.acc >= DT && n++ < (this.net ? 60 : 24)) { const c = this.next(); if (!c) { this.acc = Math.min(this.acc, DT); this.stall = (this.stall || 0) + dt; break; } this.stall = 0; this.sim.step(c); this.after(); this.view.step(); this.acc -= DT; }
    const vd = Math.min(.05, dt * k) || 0; this.view.frame(vd || .0001, Math.min(1, this.acc / DT)); this.ghosts(); this.w.render(vd || .0001); this.view.overlay(vd || .0001); this.zoneLines(); this.show();
  }
  ghosts() {
    this.act = null; const L = []; for (const a of this.aims.values()) if (a.drag && !this.over(a)) L.push(a); if (!L.length && this.hover && this.hands[0]?.sel >= 0 && !this.sim.over) L.push({ hand: this.hands[0], i: this.hands[0].sel, x: this.hover.x, y: this.hover.y }); const w = this.w;
    for (const a of L) if (a.hand.sel >= 0) this.act = a.hand; if (!this.act && this.hands.some(q => q.sel >= 0)) this.act = this.hands.find(q => q.sel >= 0);
    for (const a of L) { const t = this.target(a); if (!t) continue; const c = t.C, X = t.x - 9, Z = 16 - t.y, col = t.ok ? w.team[a.hand.side === this.me ? 0 : 1] : this.red || (this.red = w.team[0].clone().set('#ff3b30')), id = modelOf(c), yaw = a.hand.side === this.me ? (this.me ? 0 : Math.PI) : (this.me ? Math.PI : 0);
      if (c.type === 'z') { const r = c.spell.r || c.spell.w || 1.2; w.dec.put(X, .06, Z, r, t.ok ? '#ffffff' : '#ff3b30', .9, 2); w.dec.put(X, .07, Z, .35, '#ffffff', .9, 1); if (c.spell.k === 'roll') { const d = a.hand.side ? 1 : -1; for (let i = 1; i <= 5; i++) w.dec.put(X, .06, Z + d * i * c.spell.len / 5, .28, '#ffffff', .8 - i * .1, 6); } w.put(id, { x: X, y: 1.3 + Math.sin(w.time * 4) * .1, z: Z, yaw: w.time * 1.4, s: 1, team: col, a: .75 }); continue; }
      const u = UNITS[c.unit], n = c.n || 1, g = u.r * 2 + .2; for (let i = 0; i < n; i++) { const row = Math.floor(i / 4), inR = Math.min(4, n - row * 4), ox = n > 1 && !c.queue ? ((i % 4) - (inR - 1) / 2) * g : 0, oz = (n > 1 && !c.queue ? row : c.queue ? i * .5 : 0) * g * (a.hand.side ? -1 : 1); if (c.queue && i > 3) break; w.put(c.unit, { x: X + ox, y: (u.fly ? 1.3 : .07) + Math.abs(Math.sin(w.time * 5 + i)) * .08, z: Z + oz, yaw: c.type === 'g' ? (this.me ? Math.PI : 0) : yaw, s: c.type === 'g' ? 1.06 : 1.24, team: col, a: .72 }); w.dec.put(X + ox, .05, Z + oz, u.r * 1.3, col, .8, 6); }
      const r = Math.max(u.rg > 2 ? u.rg + u.r : 0, u.auraE?.r || 0, u.auraA?.r || 0, u.pulse?.r || 0); if (r) w.dec.put(X, .05, Z, r, '#ffffff', .8, 5); }
  }
  // Gesperrter Bereich, solange eine Karte gewählt ist
  zoneLines() {
    const hd = this.act; if (!hd || this.sim.over) return; const id = this.sim.players[hd.side].hand[hd.sel >= 0 ? hd.sel : [...this.aims.values()][0]?.i ?? 0]; if (!id) return; const C = CARD[id === 'kopie' ? this.sim.players[hd.side].last || id : id]; if ((C.type === 'z' && !C.spell.own) || (C.unit && UNITS[C.unit].burrow)) return;
    const c = this.view.cx, w = this.w, s = hd.side, en = this.sim.players[1 - s], P = (x, y) => w.project(x - 9, 0, 16 - (s ? H - y : y)), Q = []; for (const [a, b, k] of [[0, 9, 0], [9, 18, 1]]) { const open = !en.noBase && en.towers[k].dead; if (open) Q.push([a, b, S0, S1], [a, b, 22, 32]); else Q.push([a, b, S0, 32]); }
    c.save(); c.fillStyle = 'rgba(224,51,43,.2)'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; for (const [a, b, y0, y1] of Q) { const p = [P(a, y0), P(b, y0), P(b, y1), P(a, y1)]; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill(); c.setLineDash([7, 6]); c.beginPath(); c.moveTo(...p[0]); c.lineTo(...p[1]); c.stroke(); c.setLineDash([]); } c.restore();
  }
  show() {
    const s = this.sim; for (const q of this.hands) q.update(); let a, b, x = s.phase === 0 ? '' : '×' + s.mul; if (s.o.waves) { a = 'Welle'; b = s.wave || '–'; x = ''; } else if (s.o.endless) { a = 'Übung'; b = '∞'; } else { const t = Math.ceil(s.timeLeft()); a = s.phase === 2 ? 'Nachspiel' : s.phase === 1 ? 'Feierabend' : 'Noch'; b = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (t <= 5 && t > 0 && this.lt !== t && !s.over) { this.lt = t; sfx('count'); } }
    if (this._a !== a) this._a = this.cl.textContent = a; if (this._b !== b) this._b = this.cb.textContent = b; if (this._x !== x) { this._x = this.x2.textContent = x; this.clk.classList.toggle('hot', s.phase > 0); }
    const st = this.net && (this.stall > .7 || this.net.lost); if (this._st !== st) { this._st = st; this.hud.classList.toggle('stall', !!st); }
  }
  async intro() { const o = this.o; this.vs = h('div.vs', h('div.v1', art(o.sim.boss || 'l_' + this.sim.players[1 - this.me].leader), h('div', h('b', o.names[1 - this.me] || 'Gegner'), o.subs?.[1] ? h('span', o.subs[1]) : null)), h('strong', 'gegen'), h('div.v0', art('l_' + this.sim.players[this.me].leader), h('div', h('b', o.names[this.me] || 'Du'), o.subs?.[0] ? h('span', o.subs[0]) : null)), h('em', ARENAS[o.arena || 0].name)); this.hud.append(this.vs); if (!this.net) this.paused = 1; sfx('go'); setTimeout(() => { if (this.vs) { this.vs.classList.add('out'); setTimeout(() => this.vs?.remove(), 350); } if (this.paused === 1) this.paused = false; this.t0 = performance.now(); this.say(o.title || 'Zoff', o.sub || '', 'hot'); o.tut?.('start', this); }, this.net ? 1300 : 1700); }
  pause() {
    if (this.sim.over || this.pd || this.vs?.isConnected) return; const net = this.net, o = this.o; if (!net) this.paused = 2; const row = (n, k) => h('label.sl', h('span', n), h('input', { type: 'range', min: 0, max: 1, step: .05, value: S.set[k], oninput: e => { S.set[k] = +e.target.value; o.vol?.(); } }));
    this.pd = open({ kind: 'box', title: net ? 'Kurz durchatmen' : 'Pause', onclose: () => { this.pd = null; if (this.paused === 2) this.paused = false; this.t0 = performance.now(); }, body: [net ? h('p.tx', 'Der Kampf läuft weiter. Gegen echte Menschen gibt es keine Pause.') : null, row('Geräusche', 'sfx'), row('Musik', 'music')], foot: [btn(o.two || o.sim.endless || o.watch ? 'Beenden' : 'Aufgeben', async () => { this.pd.close(); if (!net) this.paused = 2; if (o.sim.endless || o.two || await ask('Aufgeben?', o.mode === 'rang' ? 'Das zählt als Niederlage und kostet Ansehen.' : 'Der Kampf zählt dann als verloren.', 'Aufgeben', 'Weiterkämpfen', { cls: 'red' })) { this.paused = false; if (o.sim.endless || o.two) this.leave(); else this.send({ t: 'q', p: this.me }); } else this.paused = false; }, { cls: 'gh' }), btn('Weiter geht’s', () => this.pd.close())] });
  }
  finish(e) {
    const s = this.sim, w = e.w === this.me ? 1 : e.w < 0 ? -1 : 0; this.hands.forEach(q => q.pick(-1)); this.aims.clear(); this.emo?.remove(); if (this.o.two || this.o.watch) { sfx('win'); this.say(e.w < 0 ? 'Unentschieden' : (this.o.names[e.w] || 'Seite ' + (e.w + 1)) + ' gewinnt', 'Kampf vorbei', 'good'); } else { sfx(w === 1 ? 'win' : 'lose'); this.say(s.o.waves ? 'Überrannt' : w === 1 ? 'Gewonnen' : w === 0 ? 'Verloren' : 'Unentschieden', s.o.waves ? `${s.wave} Wellen geschafft` : e.why === 'quit' ? 'Aufgegeben' : '', w === 1 ? 'good' : 'bad'); } music(null);
    this.pd?.close(); setTimeout(() => { if (this.dead) return; const p = s.players[this.me]; this.leave({ mode: this.o.mode, win: w, hats: Math.min(3, p.hats), foeHats: Math.min(3, s.players[1 - this.me].hats), p, wave: s.wave, level: this.o.level, name: this.o.names[1 - this.me], train: this.cnt.train, stolen: this.cnt.stolen, w: e.w, log: this.log, why: e.why, ticks: s.over.at }); }, 2600);
  }
  leave(res) { if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); this.un.forEach(f => f()); this.hud.remove(); document.body.classList.remove('fight', 'wide', 'two'); this.view.cx.setTransform(1, 0, 0, 1, 0, 0); this.view.cx.clearRect(0, 0, this.ov.width, this.ov.height); this.w.flip = 0; this.w.parts.length = 0; this.net?.close?.(); this.o.onEnd(res || null); }
}
