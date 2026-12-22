// Spielstand und Wirtschaft. Währungen: Kronkorken (kk) und Goldzwerge (gz), beides nur erspielbar.
import { CARDS, CARD, RARITY, FACTIONS, LEADERS, START_DECK } from '../sim/cards.js';
import { ARENAS, arenaOf } from '../render/arena.js';
import { LEVELS } from './campaign.js';
const KEY = 'kraut-rabatz-1', DAY = 864e5;
export const MAXL = 15;
const COP = { c: [2, 4, 8, 14, 22, 34, 50, 75, 110, 150, 200, 270, 360, 480], r: [2, 3, 5, 8, 12, 18, 26, 38, 52, 70, 95, 125, 165, 220], e: [1, 2, 3, 4, 6, 9, 13, 18, 24, 32, 42, 55, 70, 90], l: [1, 1, 2, 2, 3, 4, 5, 7, 9, 12, 15, 19, 24, 30] };
const GOLD = [15, 40, 90, 180, 320, 520, 800, 1200, 1700, 2400, 3300, 4500, 6000, 8000], RM = { c: 1, r: 1.15, e: 1.4, l: 1.8 };
export const needOf = (id, l) => COP[CARD[id].rar][l - 1], goldOf = (id, l) => Math.round(GOLD[l - 1] * RM[CARD[id].rar] / 5) * 5;
export const xpNeed = l => Math.round(40 * l * (1 + l * .35));
export const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export const season = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };
export const seasonEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 1) - d; };
const rnd = n => Math.random() * n | 0, pick = a => a[rnd(a.length)];

export const PACKS = {
  brief: { name: 'Umschlag', min: 2, n: 7, r: 1, e: 0, l: 0, kk: [25, 45], c: '#f3e9cf' },
  karton: { name: 'Karton', min: 12, n: 14, r: 3, e: .22, l: .01, kk: [60, 110], c: '#d9a866' },
  kiste: { name: 'Holzkiste', min: 45, n: 26, r: 7, e: 1, l: .06, kk: [150, 260], c: '#a9703a' },
  palette: { name: 'Palette', min: 150, n: 55, r: 15, e: 4, l: .3, kk: [380, 620], c: '#c98a3a' },
  container: { name: 'Seecontainer', min: 480, n: 110, r: 32, e: 11, l: 1.2, kk: [900, 1500], gz: 8, c: '#d8432f' },
};
const CYCLE = ['karton', 'brief', 'karton', 'brief', 'kiste', 'brief', 'karton', 'karton', 'brief', 'palette', 'brief', 'karton', 'kiste', 'brief', 'karton', 'brief', 'karton', 'kiste', 'brief', 'karton', 'karton', 'brief', 'container', 'brief'];

export const QUESTS = [
  { id: 'win', t: 'Gewinne {n} Kämpfe', n: 3, s: 'wins' }, { id: 'play', t: 'Spiele {n} Karten aus', n: 50, s: 'cardsPlayed' }, { id: 'tower', t: 'Reiße {n} Türme ein', n: 5, s: 'towers' }, { id: 'kill', t: 'Besiege {n} Truppen', n: 80, s: 'kills' }, { id: 'lead', t: 'Setze {n}-mal deinen Vorsitz ein', n: 5, s: 'leaderUses' }, { id: 'spell', t: 'Spiele {n} Aktionen', n: 12, s: 'spells' }, { id: 'build', t: 'Stelle {n} Bauten auf', n: 8, s: 'buildings' }, { id: 'up', t: 'Verbessere {n} Karten', n: 2, s: 'upgrades' }, { id: 'pack', t: 'Öffne {n} Pakete', n: 3, s: 'packs' }, { id: 'harv', t: 'Ernte {n} Beete ab', n: 4, s: 'harvests' }, { id: 'hats', t: 'Sammle {n} Mützen', n: 9, s: 'hats' }, { id: 'full', t: 'Gewinne einmal mit drei Mützen', n: 1, s: 'threeHats' },
  ...Object.keys(FACTIONS).map(f => ({ id: 'f_' + f, t: `Spiele {n} Karten: ${FACTIONS[f].name}`, n: 15, s: 'fac_' + f })),
];
export const WEEKLY = [{ id: 'w_win', t: 'Gewinne {n} Kämpfe', n: 15, s: 'wins' }, { id: 'w_dmg', t: 'Verursache {n} Turmschaden', n: 40000, s: 'towerDmg' }, { id: 'w_mode', t: 'Spiele {n} Sonderkämpfe (alles außer Rangliste)', n: 6, s: 'special' }];
export const ACH = [
  ['wins', 'Zaunkönig', 'Kämpfe gewonnen', [1, 10, 50, 150, 500]], ['hats', 'Mützensammler', 'Mützen gesammelt', [5, 50, 200, 750]], ['threeHats', 'Kahlschlag', 'Siege mit drei Mützen', [1, 10, 40, 120]], ['towers', 'Abrissgenehmigung', 'Türme eingerissen', [5, 50, 200, 600]], ['kills', 'Schädlingsbekämpfung', 'Truppen besiegt', [50, 500, 2500, 10000]], ['cardsPlayed', 'Kartenhai', 'Karten ausgespielt', [100, 1000, 5000, 15000]], ['spells', 'Aktionsheld', 'Aktionen gespielt', [20, 200, 800]], ['buildings', 'Baulöwe', 'Bauten aufgestellt', [20, 150, 600]], ['leaderUses', 'Machtwort', 'Vorsitz eingesetzt', [10, 100, 400]], ['upgrades', 'Grüner Daumen', 'Karten verbessert', [5, 50, 200, 600]], ['packs', 'Paketnachbar', 'Pakete geöffnet', [5, 50, 200, 500]], ['harvests', 'Erntedank', 'Beete geerntet', [5, 50, 250]], ['bestStreak', 'Nicht zu stoppen', 'Siege in Folge', [3, 5, 8, 12]], ['bestWave', 'Letzte Hecke', 'Wellen überlebt', [5, 10, 15, 25]], ['campStars', 'Zaunstreit-Veteran', 'Kampagnen-Mützen', [6, 30, 70, 108]], ['found', 'Samenbank', 'Karten entdeckt', [20, 40, 65, 97]], ['trophyMax', 'Höhenflug', 'Rekord-Ansehen', [300, 1000, 2500, 5000]], ['chaosWins', 'Ordnung ist das halbe Leben', 'Chaos-Siege', [1, 10, 40]], ['draftWins', 'Flohmarkt-Fuchs', 'Flohmarkt-Siege', [1, 10, 40]], ['duels', 'Nachbarschaftshilfe', 'Duelle gegen Menschen', [1, 5, 25]], ['deco', 'Schöner wohnen', 'Deko gekauft', [1, 6, 15]], ['donated', 'Gönner', 'Karten gespendet', [5, 50, 200]], ['train', 'Bahnverkehr', 'Truppen vom Zug erwischt', [5, 50, 200]], ['stolen', 'Kaffeekasse', 'Kaffee geklaut', [5, 50, 200]],
].map(([s, name, desc, st]) => ({ s, name, desc, st }));
export const DECO = [['flamingo', 'Plastikflamingo', 150], ['bush', 'Buchsbaum', 120], ['flower', 'Blumenbeet', 220], ['lamp', 'Laterne', 300], ['pond', 'Gartenteich', 600], ['tree', 'Apfelbaum', 450], ['umbrella', 'Sonnenschirm', 380], ['table', 'Biertisch', 500], ['snowman', 'Ganzjahres-Schneemann', 700], ['cone', 'Geklautes Hütchen', 90], ['shroom', 'Riesenpilze', 650], ['cabbage', 'Kohlparade', 400], ['reed', 'Schilfecke', 260], ['heap', 'Kompost (lebt)', 800], ['greenhouse', 'Gewächshaus', 1200], ['shed', 'Zweitlaube', 1500], ['car', 'Trabbi ohne Motor', 1800], ['crystal', 'Leuchtkristalle', 2200], ['trophy', 'Kreispokal', 4000], ['pine', 'Nordmanntanne', 340]].map(([id, name, cost]) => ({ id, name, cost }));
export const SEEDS = [{ id: 'radi', name: 'Radieschen', min: 3, kk: 25, cost: 0, col: '#e0335a' }, { id: 'salat', name: 'Salat', min: 25, kk: 90, cost: 10, col: '#7fc44a' }, { id: 'kuerb', name: 'Kürbis', min: 180, kk: 360, cost: 40, col: '#f08a1e' }, { id: 'gold', name: 'Goldrübe', min: 600, kk: 200, gz: 5, cost: 120, col: '#f7c52b' }];
export const EMOTES = [['haha', 'Lachanfall', 0], ['grr', 'Stinksauer', 0], ['heul', 'Heulsuse', 0], ['daumen', 'Jawoll', 0], ['kaffee', 'Erst mal Kaffee', 200], ['zunge', 'Ätsch', 200], ['schlaf', 'Gähn', 250], ['herz', 'Nur Liebe', 300], ['schock', 'Bitte was', 300], ['cool', 'Sonnenbrille', 400], ['kotz', 'Kompost-Blick', 450], ['krone', 'Chef hier', 600], ['wurst', 'Es geht um die Wurst', 600], ['gurr', 'Gurr', 700], ['para', '§', 800], ['disco', 'Hossa', 1000]].map(([id, name, cost]) => ({ id, name, cost }));
export const COLORS = [['#ffbf14', 'Sonnenblume', 0], ['#ff5a3c', 'Tomate', 400], ['#35c46a', 'Schnittlauch', 400], ['#2fb5e8', 'Regentonne', 400], ['#ff6fb0', 'Flamingo', 800], ['#f5f3ea', 'Kreide', 800], ['#1f2a2a', 'Kohle', 1500], ['disco', 'Regenbogen', 5000]].map(([c, name, cost]) => ({ c, name, cost }));
export const MASTER = [10, 30, 80, 180];

export let S;
export function fresh() {
  const c = {}; for (const id of START_DECK) c[id] = { n: 0, l: 1, u: 0, m: 0 };
  return { v: 1, id: Math.random().toString(36).slice(2, 10), name: '', kk: 120, gz: 15, xp: 0, lvl: 1, tr: 0, cards: c, decks: Array.from({ length: 5 }, (_, i) => ({ c: START_DECK.slice(), l: 'heinz', f: null, n: ['Standard', 'Attacke', 'Tüftelei', 'Flohmarkt', 'Ernstfall'][i] })), cur: 0, leaders: ['heinz'], packs: [null, null, null, null], cyc: 0, box: 0, q: null, pass: { s: season(), xp: 0, got: [] }, ach: {}, st: {}, beds: [null, null, null], deco: [], set: { sfx: .8, music: .5, nums: 1, vib: 1, q: 'auto' }, em: ['haha', 'grr', 'heul', 'daumen'], colr: [0], col: 0, camp: {}, hist: [], rep: [], login: { d: 0, n: 0 }, club: null, shop: null, tut: 0, los: 0, win: 0, t: Date.now() };
}
export function load(raw) { try { S = JSON.parse(raw ?? localStorage.getItem(KEY)); } catch { S = null; } if (!S || S.v !== 1 || !S.cards) S = fresh(); const f = fresh(); for (const k in f) if (S[k] === undefined) S[k] = f[k]; for (const k in f.set) if (S.set[k] === undefined) S.set[k] = f.set[k]; for (const id in S.cards) if (!CARD[id]) delete S.cards[id]; for (const d of S.decks) d.c = d.c.filter(id => CARD[id]); rollover(); return S; }
let hooks = []; export const onSave = f => hooks.push(f); let stimer;
export function save(now) { S.t = Date.now(); clearTimeout(stimer); const go = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } for (const h of hooks) h(S); }; now ? go() : stimer = setTimeout(go, 250); }
export function replace(o) { S = o; load(JSON.stringify(o)); save(1); }
export const wipe = () => { S = fresh(); save(1); };

export const has = id => !!S.cards[id], lvlOf = id => S.cards[id]?.l || 1, deck = () => S.decks[S.cur], arena = () => arenaOf(S.st.trophyMax || 0), avgCost = c => c.length ? c.reduce((a, id) => a + CARD[id].cost, 0) / c.length : 0, avgLvl = c => c.length ? c.reduce((a, id) => a + lvlOf(id), 0) / c.length : 1;
export const canUp = id => { const c = S.cards[id]; return c && c.l < MAXL && c.n >= needOf(id, c.l); };
export const badge = () => Object.keys(S.cards).filter(id => canUp(id) && S.kk >= goldOf(id, S.cards[id].l)).length;
export function stat(k, n = 1, mx) { S.st[k] = mx ? Math.max(S.st[k] || 0, n) : (S.st[k] || 0) + n; if (S.q) for (const q of [...S.q.l, ...S.q.w]) if (q.s === k && !mx && q.p < q.n) q.p = Math.min(q.n, q.p + n); }
export function addXp(n) { S.xp += n; let up = 0; while (S.lvl < MAXL && S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; up++; S.gz += 5; S.kk += 50 * S.lvl; } return up; }
export function addCard(id, n) { const w = !S.cards[id]; if (w) { S.cards[id] = { n: n - 1, l: 1, u: 0, m: 0, nw: 1 }; S.st.found = Object.keys(S.cards).length; } else if (S.cards[id].l >= MAXL) S.kk += n * { c: 2, r: 8, e: 40, l: 300 }[CARD[id].rar]; else S.cards[id].n += n; return w; }
export function upgrade(id) { const c = S.cards[id]; if (!canUp(id)) return null; const g = goldOf(id, c.l); if (S.kk < g) return null; S.kk -= g; c.n -= needOf(id, c.l); c.l++; const xp = Math.round(4 + c.l * 3 * RM[CARD[id].rar]); stat('upgrades'); const up = addXp(xp); save(); return { l: c.l, xp, up }; }
export function pay(k, n) { if (S[k] < n) return false; S[k] -= n; return true; }

// ---------- Pakete
const pool = (a, rar) => CARDS.filter(c => c.arena <= a && c.rar === rar);
export function rollPack(type, a) {
  const P = PACKS[type], k = 1 + a * .13, out = {}, add = (rar, n) => { let ps = pool(a, rar); if (!ps.length) { rar = 'c'; n *= 3; ps = pool(a, 'c'); } while (n > 0) { const unk = ps.filter(c => !has(c.id) && !out[c.id]), id = (unk.length && Math.random() < .4 ? pick(unk) : pick(ps)).id, m = rar === 'l' ? 1 : Math.min(n, Math.max(1, Math.ceil(n * (.3 + Math.random() * .4)))); out[id] = (out[id] || 0) + m; n -= m; } }, fl = v => Math.floor(v) + (Math.random() < v % 1 ? 1 : 0);
  const l = fl(P.l * (a > 3 ? 1 : .4)), e = fl(P.e * k), r = fl(P.r * k); add('c', Math.max(1, fl(P.n * k) - r - e - l)); add('r', r); add('e', e); add('l', l);
  const kk = Math.round((P.kk[0] + Math.random() * (P.kk[1] - P.kk[0])) * k), items = Object.entries(out).map(([id, n]) => ({ id, n })).sort((x, y) => RARITY[CARD[x.id].rar].order - RARITY[CARD[y.id].rar].order); return { type, kk, gz: P.gz ? rnd(P.gz) + 3 : Math.random() < .3 ? 1 + rnd(3) : 0, items };
}
export function takePack(type, a = arena()) { const p = rollPack(type, a); S.kk += p.kk; S.gz += p.gz; for (const i of p.items) i.nw = addCard(i.id, i.n); stat('packs'); const L = LEADERS.filter(l => !S.leaders.includes(l.id) && l.arena <= a); save(); return p; }
export function givePack() { const i = S.packs.indexOf(null); if (i < 0) return null; const t = CYCLE[S.cyc++ % CYCLE.length]; S.packs[i] = { t, a: arena(), left: PACKS[t].min * 6e4, at: 0 }; if (!S.packs.some(p => p && p.at)) startPack(i); return t; }
export function startPack(i) { if (S.packs.some(p => p && p.at && leftOf(p) > 0)) return false; S.packs[i].at = Date.now(); save(); return true; }
export const leftOf = p => p.at ? Math.max(0, p.left - (Date.now() - p.at)) : p.left; export const rush = p => Math.max(1, Math.ceil(leftOf(p) / 6e5));
export function speedPacks(min) { const p = S.packs.find(p => p && p.at && leftOf(p) > 0); if (p) p.left -= min * 6e4; const n = S.packs.findIndex(p => p && !p.at); if (n >= 0 && !S.packs.some(p => p && p.at && leftOf(p) > 0)) startPack(n); return !!p; }

// ---------- Tageswechsel
export function rollover() {
  const d = today(); if (!S.q || S.q.d !== d) { const a = QUESTS.slice().sort(() => Math.random() - .5), l = [a.find(q => ['win', 'play', 'tower', 'hats'].includes(q.id))]; for (const q of a) if (l.length < 4 && !l.includes(q) && !(q.id.startsWith('f_') && l.some(x => x.id.startsWith('f_')))) l.push(q); const wk = Math.floor((Date.now() / DAY + 3) / 7), w = S.q && S.q.wk === wk ? S.q.w : WEEKLY.map(q => ({ ...q, p: 0 })); S.q = { d, wk, l: l.map(q => ({ ...q, p: 0 })), w }; }
  if (S.pass.s !== season()) S.pass = { s: season(), xp: 0, got: [] };
  if (!S.shop || S.shop.d !== d) { const a = arena(), o = [], seen = new Set(); for (const [rar, n] of [['c', 20], ['c', 20], ['r', 6], ['r', 6], ['e', 2], [a > 3 && Math.random() < .4 ? 'l' : 'e', 1]]) { let p = pool(a, rar).filter(c => !seen.has(c.id)); if (!p.length) p = pool(a, 'c').filter(c => !seen.has(c.id)); if (!p.length) continue; const c = pick(p); seen.add(c.id); const k = c.rar === rar ? n : 12; o.push({ id: c.id, n: k, cost: k * { c: 4, r: 18, e: 110, l: 1400 }[c.rar] }); } S.shop = { d, o, free: 0 }; }
}
export const DAILY = [{ kk: 60 }, { pack: 'karton' }, { gz: 5 }, { kk: 200 }, { pack: 'kiste' }, { gz: 10 }, { pack: 'palette' }];
export const loginDue = () => S.login.d !== today(); export function claimLogin() { const y = new Date(Date.now() - DAY), yd = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate(); void yd; const r = DAILY[S.login.n % 7]; S.login = { d: today(), n: S.login.n + 1 }; save(); return r; }
// Belohnung gutschreiben: {kk,gz,pack,xp,leader,emote}
export function reward(r) { if (r.kk) S.kk += r.kk; if (r.gz) S.gz += r.gz; let pk = null; if (r.pack) pk = takePack(r.pack); save(); return pk; }

// ---------- Blumenpfad (kostenlose Saison-Leiste)
export const TIERS = Array.from({ length: 40 }, (_, i) => i === 39 ? { pack: 'container' } : i % 10 === 9 ? { pack: 'palette' } : i % 5 === 4 ? { pack: 'kiste' } : i % 5 === 2 ? { gz: 4 + Math.floor(i / 8) } : i % 5 === 1 ? { pack: i > 20 ? 'karton' : 'brief' } : { kk: 60 + i * 12 }); export const TIERXP = 50; export const tier = () => Math.min(40, Math.floor(S.pass.xp / TIERXP));
export const passDue = () => { let n = 0; for (let i = 0; i < tier(); i++) if (!S.pass.got.includes(i)) n++; return n; };
export const questDue = () => S.q.l.concat(S.q.w).filter(q => q.p >= q.n && !q.c).length; export const questReward = q => WEEKLY.some(w => w.id === q.id) ? { kk: 300, gz: 10, sx: 120 } : { kk: 70, gz: 2, sx: 45 };
export const achState = a => { const v = S.st[a.s] || 0, g = S.ach[a.s] || 0; return { v, g, next: a.st[g], due: g < a.st.length && v >= a.st[g] }; }; export const achDue = () => ACH.filter(a => achState(a).due).length; export const achGz = g => [3, 8, 15, 30, 60][g];

// ---------- Gegner für die Rangliste
const FN = ['Hans-Joachim', 'Uschi', 'Detlef', 'Renate', 'Kevin', 'Mandy', 'Klaus', 'Gisela', 'Torsten', 'Bärbel', 'Horst', 'Sibylle', 'Ulf', 'Heidrun', 'Rüdiger', 'Chantal', 'Wolfgang', 'Ingeborg', 'Maik', 'Waltraud', 'Norbert', 'Jaqueline', 'Eberhard', 'Petra', 'Siegfried', 'Doreen', 'Lothar', 'Elke', 'Dieter', 'Monika'], NN = ['Rasenkante', 'Gießkanne', 'Heckenschere', 'Komposti', 'Bratwurst', 'Zipfel', 'Laubrecht', 'Dünger', 'Spaten', 'Wühlmaus', 'Regentonne', 'Schnittlauch', 'Kohlrabi', 'Grillzange', 'Radieschen', 'Maulwurf', 'Rhabarber', 'Zaunlatte', 'Gurkenwasser', 'Biotonne', 'Tomatenhaus', 'Kantenstein'];
export const botName = () => pick(FN) + ' ' + pick(NN);
export function botSetup() { const t = S.tr, a = arenaOf(t), my = avgLvl(deck().c); const lv = Math.max(1, Math.min(15, Math.round((1 + t / 330) * .45 + my * .55 + (Math.random() - .5) * .8))), k = Math.max(.02, Math.min(.97, (t < 200 ? .02 + t * .00068 : .1 + t / 3600) - Math.min(.3, S.los * .1) + Math.min(.12, S.win * .02))); return { a, lv, k, mul: Math.max(.75, Math.min(1, .8 + t / 1000) - S.los * .03), name: botName(), tr: Math.max(0, t + rnd(60) - 30), pool: CARDS.filter(c => c.arena <= a).map(c => c.id), leader: pick(LEADERS.filter(l => l.arena <= a)).id }; }
export const RANKS = ['Setzling', 'Unkrautzupfer', 'Rasenmäher', 'Heckenschneider', 'Kompostmeister', 'Beetbesitzer', 'Schriftführer', 'Kassenwart', 'Zweiter Vorsitz', 'Erster Vorsitz', 'Gartenlegende'];

// Ergebnis eines Kampfes verbuchen
export function settle(res) {
  // res: {mode, win:1/0/-1, hats, foeHats, p (Spielerstatistik der Sim), level, wave, name, dur}
  const o = { tr: 0, kk: 0, pack: null, up: 0, sx: 0, full: false }, w = res.win === 1, p = res.p; if (res.mode === 'training' || res.mode === 'replay' || res.mode === 'zwei') return o;
  stat('played'); stat('hats', res.hats); stat('towers', Math.min(3, res.hats)); stat('kills', p.kills); stat('cardsPlayed', p.played); stat('leaderUses', p.abUsed); stat('towerDmg', Math.round(p.towerDmg)); if (res.train) stat('train', res.train); if (res.stolen) stat('stolen', res.stolen);
  for (const id in p.use) { const c = CARD[id], n = p.use[id]; stat('fac_' + c.fac, n); if (c.type === 'z') stat('spells', n); if (c.type === 'g') stat('buildings', n); if (S.cards[id]) S.cards[id].u += n; }
  if (w) { stat('wins'); S.win++; S.los = 0; stat('bestStreak', S.win, 1); if (res.hats >= 3) stat('threeHats'); } else if (res.win === 0) { S.los++; S.win = 0; stat('losses'); } if (res.mode !== 'rang') stat('special');
  if (res.mode === 'rang') { const d = w ? 28 + rnd(5) + Math.min(8, S.win) + (res.hats === 3 ? 3 : 0) : res.win === 0 ? -Math.min(S.tr, S.tr < 200 ? 6 : 16 + Math.min(10, S.tr / 500 | 0)) : 2; const a0 = arena(); S.tr += d; o.tr = d; stat('trophyMax', S.tr, 1); if (arena() > a0) { o.arena = arena(); S.gz += 10; } }
  o.kk = Math.round((w ? 32 + res.hats * 5 : 9 + res.hats * 4) * (1 + S.tr / 2600)); if (res.mode === 'chaos' && w) stat('chaosWins'); if (res.mode === 'draft' && w) stat('draftWins'); if (res.mode === 'duell') stat('duels');
  if (res.mode === 'welle') { stat('bestWave', res.wave, 1); o.kk = res.wave * 14; if (res.wave >= 5) o.pack2 = res.wave >= 15 ? 'kiste' : res.wave >= 10 ? 'karton' : 'brief'; }
  if (res.mode === 'kampagne' && w) { const L = LEVELS[res.level], old = S.camp[res.level] || 0, st = 1 + (res.hats >= 3 ? 1 : 0) + (res.foeHats === 0 ? 1 : 0); if (!old) { o.kk += 60 + res.level * 15; o.gz = L.boss ? 15 : 3; S.gz += o.gz; if (L.boss) o.pack2 = 'kiste'; } if (st > old) { S.camp[res.level] = st; S.st.campStars = Object.values(S.camp).reduce((a, b) => a + b, 0); } o.stars = st; }
  S.kk += o.kk; if (w && res.mode !== 'welle' && res.mode !== 'kampagne') { o.pack = givePack(); if (!o.pack) o.full = true; } o.sped = speedPacks(w ? 12 : 5); S.box = Math.min(10, S.box + res.hats); o.sx = (w ? 14 : 5) + res.hats * 2; S.pass.xp += o.sx; o.up = addXp(w ? 12 : 5); if (S.club) S.club.pts += (w ? 10 : 3) + res.hats;
  for (const l of LEADERS) if (!S.leaders.includes(l.id) && arena() >= l.arena) { S.leaders.push(l.id); (o.leaders || (o.leaders = [])).push(l.id); }
  S.hist.unshift({ m: res.mode, w: res.win, h: [res.hats, res.foeHats], n: res.name, t: Date.now(), d: o.tr, r: res.rid }); S.hist.length = Math.min(S.hist.length, 25); save(); return o;
}
export { arenaOf, ARENAS };
