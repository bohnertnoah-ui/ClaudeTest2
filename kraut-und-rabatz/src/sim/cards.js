// Kraut & Rabatz: alle Karten und Einheiten. Reine Daten, keine Logik.
// Einheit: hp, dmg, hs (Sekunden pro Schlag), sp (Felder/s), rg (Reichweite ab Rand), r (Radius), m (Masse)
// tg: 'g' Boden | 'a' Boden+Luft | 'b' nur Gebäude. Der Rest sind Fähigkeiten, erklärt in sim.js.

export const FACTIONS = {
  zwerg: { name: 'Zwergenverein', color: '#d8432f', bonus: 'Türme haben 8 % mehr Leben' },
  grill: { name: 'Grillfraktion', color: '#ef7d1a', bonus: 'Aktionen machen 12 % mehr Schaden' },
  vieh: { name: 'Viecherei', color: '#8a5a33', bonus: 'Truppen laufen 7 % schneller' },
  amt: { name: 'Ordnungsamt', color: '#4a6f9c', bonus: 'Bauten halten 25 % länger' },
  kompost: { name: 'Komposthölle', color: '#5c9a2e', bonus: 'Truppen haben 5 % mehr Leben' },
  nachbar: { name: 'Nachbarschaft', color: '#d6518f', bonus: 'Start mit 2 Kaffee mehr' },
};
export const RARITY = {
  c: { name: 'Unkraut', color: '#7d9a6c', order: 0 },
  r: { name: 'Staude', color: '#2f86d6', order: 1 },
  e: { name: 'Exot', color: '#c93c94', order: 2 },
  l: { name: 'Preisgekrönt', color: '#f0a500', order: 3 },
};

export const UNITS = {
  // ---------- Zwergenverein
  schaufelzwerg: { hp: 820, dmg: 92, hs: 1.2, sp: 1.1, rg: .8, r: .45, m: 4, nth: { n: 4, stun: .6 } },
  zipfel: { hp: 95, dmg: 48, hs: 1.1, sp: 1.6, rg: .6, r: .3, m: 1 },
  angelzwerg: { hp: 640, dmg: 88, hs: 1.4, sp: 1, rg: .9, r: .45, m: 4, hook: { min: 2.2, max: 6.5, cd: 5 } },
  laternenzwerg: { hp: 430, dmg: 72, hs: 1.5, sp: 1, rg: 5, r: .4, m: 3, tg: 'a', spl: 1.3, pr: 'flame', ps: 9, dot: { d: 22, t: 3 } },
  schubkarre: { hp: 900, dmg: 130, hs: 1.5, sp: 1.45, rg: .8, r: .55, m: 5, tg: 'b', charge: { d: 2.5, mul: 2, sp: 1.5 }, ds: { u: 'zipfel', n: 2 } },
  trotzzwerg: { hp: 1500, dmg: 50, hs: 1.3, sp: .9, rg: .8, r: .5, m: 7, taunt: 3.5 },
  bademantel: { hp: 740, dmg: 78, hs: 1.2, sp: 1, rg: .8, r: .45, m: 4, auraE: { r: 3, as: .65 } },
  matroschka1: { hp: 1500, dmg: 140, hs: 1.5, sp: .75, rg: .9, r: .75, m: 10, ds: { u: 'matroschka2', n: 1 } },
  matroschka2: { hp: 700, dmg: 85, hs: 1.3, sp: .95, rg: .8, r: .5, m: 6, ds: { u: 'matroschka3', n: 2 } },
  matroschka3: { hp: 260, dmg: 50, hs: 1.1, sp: 1.25, rg: .7, r: .34, m: 3 },
  zwergenwerk: { b: 1, hp: 900, life: 42, r: 1, spawn: { u: 'zipfel', n: 2, every: 6.5, first: 1.5 } },
  muetzenkanone: { b: 1, hp: 720, life: 30, dmg: 88, hs: .9, rg: 5.5, r: .85, pr: 'hat', ps: 12 },
  giesskanne: { hp: 540, dmg: 0, heal: 62, hs: 1, sp: 1.05, rg: 4, r: .42, m: 3, pr: 'water', ps: 10 },
  katapult: { hp: 520, dmg: 78, hs: 4.4, sp: .65, rg: 10, min: 3, r: .7, m: 8, spl: 1.2, pr: 'gnome', ps: 9, arc: 1, seed: 'zipfel' },
  zipfelmine: { b: 1, hp: 200, life: 60, r: .4, mine: { r: 1.25, d: 440, spl: 1.9, kb: 1.2 }, hidden: 1, soft: 1 },
  spatenzwerg: { hp: 280, dmg: 62, hs: 1.1, sp: 1.3, rg: .7, r: .36, m: 3 },
  betonzwerg: { hp: 1900, dmg: 108, hs: 1.6, sp: .75, rg: .8, r: .6, m: 14, armor: 24 },
  obergaertner: { hp: 1250, dmg: 130, hs: 1.3, sp: 1, rg: 1, r: .5, m: 6, spl: 1.2, auraA: { r: 4, dmg: 1.2, sp: 1.15 } },
  // ---------- Grillfraktion
  senfspritzer: { hp: 330, dmg: 88, hs: 1.1, sp: 1, rg: 5.5, r: .38, m: 3, tg: 'a', pr: 'mustard', ps: 14 },
  wuerstchen: { hp: 135, dmg: 42, hs: 1, sp: 1.3, rg: .6, r: .3, m: 1.5, deathRage: { r: 4, t: 3 } },
  guenther: { hp: 1300, dmg: 122, hs: 1.4, sp: 1, rg: .9, r: .55, m: 7, spl: 1.2, enrage: { below: .5, as: 1.45, sp: 1.4 } },
  kugelgrill: { b: 1, hp: 880, life: 30, r: .8, pulse: { every: .5, r: 2.6, dmg: 38, air: 1 } },
  carlos: { hp: 820, dmg: 27, hs: .25, sp: 1.1, rg: 2.2, r: .45, m: 4, tg: 'a', cone: 2.7, dot: { d: 16, t: 2 } },
  kuehlbox: { b: 1, hp: 950, life: 35, r: .9, auraE: { r: 3.6, as: .7, sp: .6, cold: 1 }, pulse: { every: 1, r: 3.6, dmg: 22, air: 1 } },
  gurkenglas: { hp: 980, dmg: 80, hs: 1.4, sp: .95, rg: .8, r: .55, m: 7, ds: { u: 'gurke', n: 5 } },
  gurke: { hp: 110, dmg: 46, hs: 1.05, sp: 1.5, rg: .6, r: .28, m: 1 },
  ketchup: { hp: 900, dmg: 44, hs: 1.6, sp: .9, rg: 4.6, r: .5, m: 6, tg: 'a', shotgun: 6, pr: 'ketchup', ps: 13 },
  knallkohle: { hp: 125, dmg: 190, hs: 1, sp: 1.9, rg: .5, r: .3, m: 1, spl: 1.35, kamikaze: 1 },
  drehspiess: { hp: 2200, dmg: 118, hs: 1.2, sp: .8, rg: .9, r: .65, m: 12, spl: 1.3, lifesteal: .5 },
  softeis: { hp: 620, dmg: 55, hs: 1.1, sp: 1, rg: 5, r: .45, m: 4, tg: 'a', pr: 'ice', ps: 12, slow: { f: .65, t: 2 }, freezeN: { n: 4, t: 1.5 } },
  grillgott: { hp: 2600, dmg: 105, hs: 1.15, sp: .7, rg: 1.4, r: .85, m: 16, tg: 'a', around: 2.3, dz: { r: 2.6, t: 6, dps: 60, k: 'fire' }, trail: { r: .8, t: 2.5, dps: 26, k: 'fire' } },
  // ---------- Viecherei
  taube: { hp: 170, dmg: 52, hs: 1.3, sp: 1.2, rg: 2.4, r: .35, m: 1, fly: 1, spl: .8, pr: 'poop', ps: 9, slow: { f: .85, t: 1 } },
  panzerschnecke: { hp: 1750, dmg: 92, hs: 1.6, sp: .5, rg: .8, r: .65, m: 12, trail: { r: .9, t: 4, slow: .6, k: 'slime' } },
  igel: { hp: 760, dmg: 74, hs: 1.2, sp: 1.1, rg: .7, r: .42, m: 4, reflect: .5, charge: { d: 3, mul: 1.8, sp: 1.6 } },
  maulwurf: { hp: 540, dmg: 82, hs: 1.1, sp: 1.1, rg: .8, r: .45, m: 4, burrow: 1, land: { r: 1.6, stun: .8, d: 60 } },
  waschbaer: { hp: 560, dmg: 80, hs: 1, sp: 1.6, rg: .7, r: .42, m: 3, steal: { n: 1, cd: 4 } },
  wespe: { hp: 75, dmg: 41, hs: 1, sp: 1.9, rg: .7, r: .26, m: .7, fly: 1, tg: 'a' },
  wespennest: { b: 1, hp: 720, life: 35, r: .8, sprout: { u: 'wespe', step: .2 }, ds: { u: 'wespe', n: 3 } },
  wildsau: { hp: 1450, dmg: 180, hs: 1.6, sp: 1.45, rg: .8, r: .6, m: 9, tg: 'b', jump: 1, mow: { d: 60, kb: .9 } },
  marder: { hp: 480, dmg: 78, hs: 1.1, sp: 1.9, rg: .7, r: .4, m: 2, tg: 'b', jam: 2 },
  storch: { hp: 860, dmg: 72, hs: 1.5, sp: 1, rg: 3, r: .55, m: 4, fly: 1, tg: 'a', pr: 'frog', ps: 10, spawn: { rnd: 1, n: 1, every: 8, first: 4 } },
  ameise: { hp: 58, dmg: 27, hs: .9, sp: 1.6, rg: .5, r: .22, m: .6 },
  katze: { hp: 480, dmg: 108, hs: .9, sp: 1.5, rg: .7, r: .42, m: 3, revive: { n: 2, f: .75 } },
  dackel: { hp: 380, dmg: 64, hs: 1, sp: 2.1, rg: .7, r: .4, m: 2, leap: { min: 2, max: 4.5 } },
  hornisse: { hp: 1150, dmg: 118, hs: 1.6, sp: .95, rg: 1.6, r: .6, m: 5, fly: 1, tg: 'a', spawn: { u: 'wespe', n: 2, every: 6.5, first: 2 } },
  sieglinde: { hp: 1500, dmg: 160, hs: 1.3, sp: 1.15, rg: .9, r: .55, m: 6, jump: 1, tg: 'a', pulse: { every: 5, first: 1.2, r: 3, stun: .7, kb: 1.8, air: 1, k: 'hiss' } },
  // ---------- Ordnungsamt
  stempel: { hp: 1000, dmg: 148, hs: 1.8, sp: .95, rg: .9, r: .5, m: 6, spl: .9, stun: .45 },
  knoelle: { hp: 360, dmg: 60, hs: 1, sp: 1.05, rg: 5.5, r: .38, m: 3, tg: 'a', pr: 'ticket', ps: 13, mark: { f: .1, max: 5, t: 6 } },
  baustelle: { b: 1, hp: 1450, life: 26, r: 1.1 },
  blitzer: { b: 1, hp: 660, life: 32, r: .6, dmg: 70, hs: 2.2, rg: 5.5, tg: 'a', spl: 1.6, stun: .7, flash: 1, speeding: 2 },
  schredder: { b: 1, hp: 1250, life: 30, r: .9, suck: { r: 4, f: 1.1 }, pulse: { every: .4, r: 1.7, dmg: 58 } },
  papierflieger: { hp: 90, dmg: 128, hs: 1, sp: 1.75, rg: .5, r: .3, m: .5, fly: 1, tg: 'a', spl: .9, kamikaze: 1 },
  drohne: { hp: 580, dmg: 10, hs: .4, sp: 1.1, rg: 3.6, r: .5, m: 3, fly: 1, tg: 'a', ramp: { step: 1.32, max: 11 }, beam: '#ff3b5c' },
  paragraphenreiter: { hp: 1280, dmg: 165, hs: 1.5, sp: 1.25, rg: 1.1, r: .6, m: 8, charge: { d: 2.5, mul: 2.1, sp: 1.75 } },
  plakette: { hp: 920, dmg: 90, hs: 1.2, sp: 1.3, rg: .8, r: .45, m: 4, bld: 2.1, mark: { f: .08, max: 3, t: 5 } },
  kehrmaschine: { hp: 2000, dmg: 62, hs: .6, sp: .9, rg: .7, r: .8, m: 15, spl: 1.3, crush: 270 },
  amtsschimmel: { hp: 2700, dmg: 100, hs: 1.6, sp: .7, rg: .9, r: .75, m: 14, auraE: { r: 3.2, as: .68 } },
  laubblaeser: { hp: 660, dmg: 21, hs: .4, sp: 1, rg: 3.4, r: .45, m: 5, tg: 'a', cone: 3.9, kb: .32 },
  finanzamt: { b: 1, hp: 1500, life: 45, r: 1.1, dmg: 95, hs: 1.3, rg: 6, tg: 'a', pr: 'paper', ps: 13, drain: { every: 7, n: 1 } },
  // ---------- Komposthölle
  matschtomate: { hp: 660, dmg: 86, hs: 1.2, sp: 1.25, rg: .7, r: .45, m: 4, dd: { r: 2, d: 165, slow: { f: .6, t: 2.5 }, k: 'tomato' } },
  zucchini: { hp: 500, dmg: 58, hs: 1.2, sp: .95, rg: .8, r: .4, m: 4, grow: { every: 2, f: 1.11, max: 11 } },
  karotte: { hp: 170, dmg: 52, hs: 1.2, sp: 1.1, rg: 5, r: .32, m: 1.5, tg: 'a', pr: 'spear', ps: 13 },
  kuerbis: { hp: 4100, dmg: 230, hs: 1.8, sp: .62, rg: .9, r: .95, m: 20, tg: 'b', dd: { r: 2.6, d: 270, kb: 1, k: 'pumpkin' } },
  zwiebel: { hp: 400, dmg: 78, hs: 1.2, sp: 1, rg: .8, r: .45, m: 4, layers: 4, cry: { f: .6, t: 2 } },
  psychopilz: { hp: 560, dmg: 66, hs: 1.9, sp: 1, rg: 4.5, r: .45, m: 3, tg: 'a', pr: 'spore', ps: 9, confuse: 1.8 },
  flora: { b: 1, hp: 950, life: 40, r: .8, dmg: 190, hs: 1.4, rg: 2.4, tg: 'a', eat: { thr: 950, dig: 4.5 } },
  wurm1: { hp: 1150, dmg: 128, hs: 1.4, sp: 1, rg: .9, r: .6, m: 8, ds: { u: 'wurm2', n: 2 } },
  wurm2: { hp: 540, dmg: 72, hs: 1.2, sp: 1.15, rg: .8, r: .44, m: 4, ds: { u: 'wurm3', n: 2 } },
  wurm3: { hp: 210, dmg: 42, hs: 1.05, sp: 1.35, rg: .7, r: .3, m: 2 },
  rosenkohl: { hp: 46, dmg: 26, hs: 1, sp: 1.5, rg: .5, r: .22, m: .6 },
  barbar: { hp: 1150, dmg: 118, hs: 1.3, sp: 1.1, rg: .9, r: .5, m: 6, nth: { n: 3, spin: 1.9, mul: 1.4 } },
  popcorn: { hp: 1100, dmg: 96, hs: 1.6, sp: .8, rg: 5.5, r: .6, m: 9, tg: 'a', spl: 1.6, pr: 'popcorn', ps: 10, arc: 1 },
  knollzilla: { hp: 2100, dmg: 122, hs: 1.6, sp: .7, rg: .9, r: .85, m: 16, spl: 1.2, sprout: { u: 'kartoffel', step: .14 } },
  kartoffel: { hp: 140, dmg: 46, hs: 1.1, sp: 1.35, rg: .6, r: .3, m: 1.5 },
  loewenzahn: { hp: 125, dmg: 74, hs: 1.6, sp: .85, rg: .6, r: .32, m: .6, fly: 1, tg: 'b', spl: 1, pr: 'seed', ps: 8 },
  // ---------- Nachbarschaft
  oma: { b: 1, hp: 1050, life: 38, r: .8, dmg: 150, hs: 1.5, rg: 7.2, tg: 'a', pr: 'slipper', ps: 13 },
  horst: { hp: 1150, dmg: 46, hs: .35, sp: 1.1, rg: 1, r: .5, m: 6, jump: 1, spl: .8 },
  doris: { hp: 620, dmg: 48, hs: 1.3, sp: 1, rg: 4.5, r: .42, m: 3, tg: 'a', pr: 'can', ps: 12, pulse: { every: 5, first: 1, r: 3.6, shield: 170, k: 'shield' } },
  kaffeemaschine: { b: 1, hp: 760, life: 68, r: .85, gen: { every: 8.5, n: 1 } },
  maehrobo: { hp: 820, dmg: 88, hs: .5, sp: 2.3, rg: .3, r: .5, m: 9, roam: 13 },
  brigitte: { hp: 540, dmg: 96, hs: 1.5, sp: 1, rg: 5.2, r: .42, m: 3, tg: 'a', line: { len: 6.2, w: 1.1 } },
  paketpaul: { hp: 520, dmg: 72, hs: 1.1, sp: 1.8, rg: .7, r: .42, m: 3, ds: { rnd: 1, n: 1 } },
  eroller: { hp: 430, dmg: 105, hs: 1.3, sp: 2.4, rg: .7, r: .42, m: 5, tg: 'b', mow: { d: 85, kb: .8 } },
  rolf: { hp: 1400, dmg: 140, hs: 1.4, sp: .6, rg: .8, r: .5, m: 7, accel: { to: 3.6, t: 11 } },
  siggi: { hp: 380, dmg: 118, hs: 2.2, sp: .95, rg: 8.5, r: .4, m: 3, tg: 'a', pr: 'jet', ps: 22, kb: .8 },
  trampolin: { b: 1, hp: 650, life: 32, r: .9, tramp: { d: 9, back: 6, dmg: 110 }, soft: 1 },
  ronny: { hp: 1000, dmg: 82, hs: 1.4, sp: 1, rg: 4, r: .45, m: 5, tg: 'a', pr: 'note', ps: 11, pulse: { every: 6, first: 1.5, r: 3.6, stun: 1.2, heal: 130, air: 1, k: 'disco' } },
  rasensprenger: { b: 1, hp: 680, life: 30, r: .6, pulse: { every: 1, r: 4, dmg: 46, slow: { f: .75, t: 1.1 }, kb: .22, air: 1, k: 'spray' } },
  umzugswagen: { hp: 2100, dmg: 125, hs: 1.7, sp: .8, rg: .8, r: .95, m: 18, tg: 'b', ds: { rnd: 1, n: 3 } },
  hausmeister: { hp: 1000, dmg: 88, hs: 1.2, sp: 1, rg: .8, r: .48, m: 5, repair: { r: 6, hps: 48, pool: 700 } },
  // ---------- Sonderlinge (Kampagne, Überleben, Chaos)
  boss_adalbert: { hp: 5200, dmg: 210, hs: 1.7, sp: .5, rg: 1.1, r: 1.2, m: 60, spl: 1.8, boss: 1, spawn: { u: 'zipfel', n: 3, every: 6, first: 3 } },
  boss_grillosaurus: { hp: 5600, dmg: 60, hs: .5, sp: .5, rg: 2.4, r: 1.2, m: 60, tg: 'a', cone: 3.4, boss: 1, dot: { d: 24, t: 3 }, dz: { r: 3.5, t: 6, dps: 60, k: 'fire' } },
  boss_taubenkoenig: { hp: 4200, dmg: 140, hs: 1.6, sp: .6, rg: 3.5, r: 1.1, m: 40, fly: 1, tg: 'a', spl: 1.6, pr: 'poop', ps: 9, boss: 1, spawn: { u: 'taube', n: 2, every: 7, first: 3 } },
  boss_knitter: { hp: 5400, dmg: 180, hs: 1.9, sp: .5, rg: 1.1, r: 1.1, m: 60, spl: 1.6, stun: .7, boss: 1, armor: 25, pulse: { every: 8, first: 4, r: 5, stun: 1.2, air: 1, k: 'hiss' } },
  boss_mutter: { hp: 6000, dmg: 190, hs: 1.8, sp: .45, rg: 1.1, r: 1.3, m: 60, spl: 1.6, boss: 1, sprout: { u: 'kartoffel', step: .06 }, trail: { r: 1.4, t: 4, slow: .6, dps: 20, k: 'slime' } },
  boss_karin: { hp: 5200, dmg: 150, hs: 1.4, sp: .55, rg: 5, r: 1.1, m: 60, tg: 'a', line: { len: 7, w: 1.6 }, boss: 1, pulse: { every: 6, first: 3, r: 4.5, kb: 2.5, stun: .5, air: 1, k: 'hiss' } },
};

// Reihenfolge = Reihenfolge der Freischaltung innerhalb einer Arena.
const C = [];
const T = (id, name, fac, rar, cost, arena, unit, n, desc, flavor, x = {}) => C.push({ id, name, fac, rar, cost, arena, type: 't', unit, n, desc, flavor, ...x });
const G = (id, name, fac, rar, cost, arena, unit, desc, flavor, x = {}) => C.push({ id, name, fac, rar, cost, arena, type: 'g', unit, n: 1, desc, flavor, ...x });
const Z = (id, name, fac, rar, cost, arena, spell, desc, flavor, x = {}) => C.push({ id, name, fac, rar, cost, arena, type: 'z', spell, desc, flavor, ...x });

// Zwergenverein
T('schaufelzwerg', 'Schaufelzwerg', 'zwerg', 'c', 3, 0, 'schaufelzwerg', 1, 'Solider Nahkämpfer. Jeder vierte Hieb schleudert Erde ins Gesicht und betäubt.', 'Gräbt seit 1974 am selben Loch. Fragen dazu beantwortet sein Anwalt.');
T('zipfelbande', 'Zipfelbande', 'zwerg', 'c', 2, 0, 'zipfel', 4, 'Vier winzige, schnelle Zwerge mit Harken.', 'Einzeln niedlich. Zu viert ein Fall für die Versicherung.');
G('muetzenkanone', 'Mützenkanone', 'zwerg', 'c', 3, 0, 'muetzenkanone', 'Verschießt Zipfelmützen auf Bodenziele. Zieht Gebäudejäger an.', 'Die Mützen kommen nie zurück. Die Zwerge werden langsam nervös.');
G('zipfelmine', 'Zipfelmine', 'zwerg', 'c', 2, 1, 'zipfelmine', 'Unsichtbare Falle. Explodiert, wenn jemand drauftritt.', 'Schaut nur die Mütze raus, ist es schon zu spät.');
T('betonzwerg', 'Betonzwerg', 'zwerg', 'c', 5, 1, 'betonzwerg', 1, 'Langsamer Brocken. Jeder Treffer gegen ihn macht 24 weniger Schaden.', 'Wurde 1983 gegossen und hat sich seitdem nicht entschuldigt.');
T('giesskanne', 'Gießkannen-Greta', 'zwerg', 'r', 3, 2, 'giesskanne', 1, 'Heilt verletzte Verbündete aus der Ferne. Greift nie an.', 'Redet mit Pflanzen. Die Pflanzen haben um eine Pause gebeten.');
T('laternenzwerg', 'Laternenzwerg', 'zwerg', 'r', 4, 1, 'laternenzwerg', 1, 'Wirft Lampenöl: Flächenschaden plus Brand, auch gegen Flieger.', 'Er wollte nur Licht machen. Wirklich. Jedes Mal.');
T('schubkarre', 'Schubkarren-Express', 'zwerg', 'r', 4, 2, 'schubkarre', 1, 'Rast auf Gebäude zu und rammt mit doppeltem Schaden. Kippt am Ende zwei Zipfel aus.', 'Bremse? Welche Bremse?');
G('zwergenwerk', 'Zwergenwerk', 'zwerg', 'r', 5, 3, 'zwergenwerk', 'Produziert alle 6,5 Sekunden zwei Zipfel.', 'Bio, regional, leicht aggressiv.');
T('bademantel', 'Bademantel-Bernd', 'zwerg', 'r', 3, 3, 'bademantel', 1, 'Peinlich berührt: Gegner in seiner Nähe schlagen 35 % langsamer zu.', 'Holt nur kurz die Zeitung. Seit drei Stunden.');
T('angelzwerg', 'Angelzwerg', 'zwerg', 'e', 3, 1, 'angelzwerg', 1, 'Zieht einen entfernten Gegner per Haken zu sich heran.', 'Sein größter Fang war ein Postbote. Er hat ihn wieder freigelassen.');
T('trotzzwerg', 'Trotzzwerg', 'zwerg', 'e', 4, 4, 'trotzzwerg', 1, 'Streckt allen die Zunge raus. Gegner in der Nähe müssen ihn angreifen.', 'Du kannst ihn nicht ignorieren. Er hat es patentiert.');
Z('aufstand', 'Zwergenaufstand', 'zwerg', 'e', 3, 4, { k: 'summon', u: 'spatenzwerg', n: 3, delay: 1 }, 'Drei Spatenzwerge buddeln sich an einer beliebigen Stelle aus dem Boden.', 'Die Revolution frisst ihre Rabatten.');
T('matroschka', 'Matroschka-Zwerg', 'zwerg', 'e', 6, 5, 'matroschka1', 1, 'In jedem Zwerg steckt ein kleinerer Zwerg. Zerfällt in immer mehr davon.', 'Beim Zoll haben sie nach dem siebten aufgehört zu zählen.');
T('katapult', 'Zwergenkatapult', 'zwerg', 'l', 5, 4, 'katapult', 1, 'Schleudert lebende Zipfel über die halbe Anlage. Sie kämpfen nach der Landung weiter.', 'Sie melden sich freiwillig. Es gibt eine Warteliste.');
T('obergaertner', 'Obergärtner Zipfelmütz III.', 'zwerg', 'l', 5, 8, 'obergaertner', 1, 'Verbündete in seiner Nähe machen 20 % mehr Schaden und laufen schneller.', 'Regiert über 14 Quadratmeter und jeden, der sie betritt.');

// Grillfraktion
T('senfspritzer', 'Senfspritzer', 'grill', 'c', 3, 0, 'senfspritzer', 1, 'Fernkämpfer mit gutem Schaden gegen Boden und Luft.', 'Mittelscharf. Er selbst sagt: gefährlich.');
T('wuerstchenkette', 'Würstchenkette', 'grill', 'c', 3, 1, 'wuerstchen', 5, 'Fünf Würstchen. Platzt eins, werden die anderen wütend und schneller.', 'Sie hängen aneinander. Emotional und auch sonst.');
T('knallkohle', 'Knallkohle', 'grill', 'c', 2, 1, 'knallkohle', 2, 'Zwei glühende Kohlen rennen los und explodieren beim Ziel.', 'Kurze Zündschnur, kurzes Leben, lange Flecken.');
Z('rollbraten', 'Rollbraten', 'grill', 'c', 2, 0, { k: 'roll', w: 1.5, len: 9, d: 145, kb: 1.3, sp: 9, m: 'braten', own: 1 }, 'Rollt geradeaus und haut alle Bodentruppen zurück. Nur auf der eigenen Seite startbar.', 'Drei Kilo Schwung mit Kruste.');
Z('stichflamme', 'Stichflamme', 'grill', 'r', 4, 0, { k: 'blast', r: 2.4, d: 330, delay: .9, tw: .35, dot: { d: 28, t: 3 }, fx: 'fire' }, 'Großer Flächenschaden, dazu Brand. Gegen Türme schwächer.', 'Spiritus auf den Grill. Was soll schon passieren.');
T('gurkenglas', 'Gurkenglas', 'grill', 'c', 4, 2, 'gurkenglas', 1, 'Robustes Glas. Zerbricht und lässt fünf wütende Gürkchen frei.', 'Niemand bekommt den Deckel auf. Zum Glück.');
T('guenther', 'Grillmeister Günther', 'grill', 'r', 5, 2, 'guenther', 1, 'Schlägt im Umkreis zu. Unter halber Gesundheit wird er richtig sauer.', 'Fass seine Zange an und du lernst die Kleingartensatzung auswendig.');
G('kugelgrill', 'Kugelgrill', 'grill', 'r', 4, 3, 'kugelgrill', 'Verbrennt alles, was in seiner Nähe steht, auch Flieger.', 'Seit Ostern durchgehend an.');
T('carlos', 'Chili-Carlos', 'grill', 'r', 4, 3, 'carlos', 1, 'Speit einen Feuerkegel auf kurze Distanz und setzt alles in Brand.', 'Acht von zehn Zungen raten ab.');
G('kuehlbox', 'Kühlbox', 'grill', 'r', 4, 4, 'kuehlbox', 'Eiskalte Aura: Gegner in der Nähe laufen und schlagen deutlich langsamer.', 'Enthält drei Limos und die Seele des Winters.');
T('ketchup', 'Ketchup-Kanone', 'grill', 'r', 5, 4, 'ketchup', 1, 'Sechs Spritzer auf einmal. Aus der Nähe trifft alles dasselbe Ziel.', 'Erst kommt nichts. Dann kommt alles.');
Z('hoellensosse', 'Höllensoße', 'grill', 'r', 2, 5, { k: 'zone', r: 3.5, t: 6, rage: 1.6, selfburn: .01, fx: 'sauce', ally: 1 }, 'Verbündete im Bereich laufen und schlagen 60 % schneller, verlieren aber langsam Leben.', 'Schärfegrad: Anwalt einschalten.');
Z('qualm', 'Kohlensack-Qualm', 'grill', 'e', 3, 3, { k: 'zone', r: 3, t: 5.5, smoke: 1, slow: .85, fx: 'smoke' }, 'Dichter Rauch: Gegner darin sehen nichts und treffen nur noch direkt vor der Nase.', 'Die Nachbarn schließen die Fenster. Alle. In drei Landkreisen.');
T('softeis', 'Softeis-Toni', 'grill', 'e', 4, 5, 'softeis', 1, 'Verlangsamt bei jedem Treffer. Vier Treffer frieren das Ziel komplett ein.', 'Mit Streuseln tut es genauso weh, sieht aber besser aus.');
T('drehspiess', 'Der Drehspieß', 'grill', 'e', 6, 6, 'drehspiess', 1, 'Dreht sich durch Gegnergruppen und heilt sich um die Hälfte des Schadens.', 'Mit alles. Und Schmerz.');
T('grillgott', 'Der Grillgott', 'grill', 'l', 7, 5, 'grillgott', 1, 'Feuer rundum, brennende Fußspuren und zum Abschied ein Flammenmeer.', 'Er erscheint, wenn drei Männer gleichzeitig „die können gewendet werden“ sagen.');

// Viecherei
T('taubenplage', 'Taubenplage', 'vieh', 'c', 3, 0, 'taube', 3, 'Drei fliegende Tauben bombardieren Bodenziele.', 'Sie wissen, wo dein Auto steht.');
T('dackel', 'Dackel Waldi', 'vieh', 'c', 2, 0, 'dackel', 1, 'Blitzschnell, springt sein Ziel aus der Distanz an.', 'Hört auf jedes Kommando, das er selbst gegeben hat.');
T('wespenschwarm', 'Wespenschwarm', 'vieh', 'c', 3, 1, 'wespe', 6, 'Sechs schnelle Flieger mit wenig Leben.', 'Wollten eigentlich nur an den Pflaumenkuchen.');
T('ameisenstrasse', 'Ameisenstraße', 'vieh', 'c', 3, 2, 'ameise', 14, 'Vierzehn Ameisen marschieren nacheinander los.', 'Haben eine Baugenehmigung. Als einzige hier.', { queue: .28 });
T('igel', 'Igel Igor', 'vieh', 'r', 3, 1, 'igel', 1, 'Rollt sich ins Ziel. Nahkämpfer bekommen die Hälfte ihres Schadens zurück.', 'Kuscheln nur auf eigene Gefahr.');
T('waschbaer', 'Klau-Bär', 'vieh', 'e', 3, 1, 'waschbaer', 1, 'Klaut bei Treffern auf Gebäude und bei Kills Kaffee vom Gegner.', 'Er wäscht seine Beute vorher. Moralisch auch.');
G('wespennest', 'Wespennest', 'vieh', 'r', 4, 3, 'wespennest', 'Lässt bei Schaden Wespen los und zum Schluss gleich drei auf einmal.', 'Schild daneben: „Bitte nicht reinstechen.“ Irgendwer sticht immer rein.');
T('panzerschnecke', 'Panzerschnecke', 'vieh', 'r', 4, 2, 'panzerschnecke', 1, 'Sehr zäh, sehr langsam. Ihre Schleimspur bremst Gegner.', 'Kommt an. Irgendwann. Und dann bereust du es.');
T('wildsau', 'Wildsau Rudi', 'vieh', 'r', 5, 4, 'wildsau', 1, 'Springt über den Zaun, rennt zu Gebäuden und schubst alle Truppen beiseite.', 'Hat den Rasen nicht zerstört. Hat ihn „neu interpretiert“.');
Z('kraehen', 'Krähensturm', 'vieh', 'r', 3, 5, { k: 'roll', w: 2.8, len: 8, d: 120, kb: 2.2, sp: 8, m: 'kraehen', air: 1 }, 'Ein Schwarm fegt vorwärts und drückt alles zurück, auch Flieger.', 'Sie haben sich dein Gesicht gemerkt.');
T('maulwurf', 'Buddel-Bernd', 'vieh', 'e', 4, 4, 'maulwurf', 1, 'Gräbt sich an jede beliebige Stelle. Beim Auftauchen betäubt er.', 'Sieht nichts, hört nichts, verwüstet alles.');
T('marder', 'Marder Kabel-Kalle', 'vieh', 'e', 3, 5, 'marder', 1, 'Rennt zu Gebäuden und beißt Kabel durch: Jeder Biss legt sie 2 Sekunden lahm.', 'Bevorzugt Bremsschläuche, nimmt aber auch Türme.');
T('storch', 'Klapper-Klaus', 'vieh', 'e', 5, 6, 'storch', 1, 'Fliegt und liefert alle 8 Sekunden eine zufällige kleine Truppe.', 'Umtausch ausgeschlossen.');
T('katze', 'Mieze Gleichgültig', 'vieh', 'e', 4, 6, 'katze', 1, 'Hat drei Leben und steht zweimal wieder auf.', 'Es ist ihr egal. Alles. Auch dieser Kampf.');
T('hornisse', 'Hornissen-Königin', 'vieh', 'e', 6, 7, 'hornisse', 1, 'Fliegender Brocken, ruft regelmäßig zwei Wespen.', 'Steht unter Naturschutz. Du nicht.');
T('sieglinde', 'Schwan Sieglinde', 'vieh', 'l', 5, 7, 'sieglinde', 1, 'Fliegt über den Zaun und faucht regelmäßig alles in der Nähe weg.', 'Kann einen Arm brechen. Hat einen Arm gebrochen. Wird einen Arm brechen.');

// Ordnungsamt
G('baustelle', 'Ewige Baustelle', 'amt', 'c', 2, 0, 'baustelle', 'Dicke Absperrung ohne Angriff. Hält Gebäudejäger auf.', 'Fertigstellung: ja.');
T('papierflieger', 'Formular-Flieger', 'amt', 'c', 3, 1, 'papierflieger', 4, 'Vier Papierflieger stürzen sich explosiv aufs erste Ziel.', 'In vierfacher Ausfertigung, gelocht und gezündet.');
Z('parkkralle', 'Parkkralle', 'amt', 'c', 2, 2, { k: 'clamp', r: 2.7, d: 190, t: 5 }, 'Hält den stärksten Gegner im Bereich 5 Sekunden fest und zwackt.', 'Lösen kostet 180 Euro. Bar. Passend.');
T('knoelle', 'Knöllchen-Kathi', 'amt', 'r', 3, 0, 'knoelle', 1, 'Fernkämpferin. Jeder Strafzettel lässt das Ziel 10 % mehr Schaden nehmen (bis 50 %).', 'Hat ihrem eigenen Vater einen verpasst. Zweimal.');
T('stempel', 'Sachbearbeiter Stempel', 'amt', 'r', 4, 2, 'stempel', 1, 'Wuchtiger Stempel mit Flächenschaden. Jeder Treffer betäubt kurz.', 'Dein Anliegen ist wichtig. Er stempelt es trotzdem ab.');
T('drohne', 'Amtsdrohne', 'amt', 'r', 4, 4, 'drohne', 1, 'Fliegt und brennt mit einem Laser, der immer stärker wird. Tank-Schreck.', 'Misst die Heckenhöhe auf den Millimeter und wird dabei emotional.');
T('plakette', 'Prüfer Plakette', 'amt', 'r', 4, 3, 'plakette', 1, 'Findet an jedem Gebäude Mängel: mehr als doppelter Schaden an Bauten und Türmen.', '„So können Sie hier nicht wohnen.“ Es stimmt nie. Es stimmt immer.');
T('paragraphenreiter', 'Paragraphenreiter', 'amt', 'r', 5, 5, 'paragraphenreiter', 1, 'Nimmt Anlauf und trifft im Galopp mit doppelter Wucht.', '§ 1: Er hat Vorfahrt. § 2: siehe § 1.');
T('laubblaeser', 'Laubbläser-Lars', 'amt', 'r', 4, 6, 'laubblaeser', 1, 'Pustet Gegner in einem Kegel ununterbrochen von sich weg.', 'Sonntag, 7 Uhr. Dein Schlafzimmerfenster. Er weiß Bescheid.');
G('blitzer', 'Der Blitzer', 'amt', 'e', 3, 2, 'blitzer', 'Blitzt und betäubt. Schnelle Gegner zahlen doppelt.', 'Lächeln! Das Foto kommt per Post.');
Z('kopie', 'Antrag in dreifacher Ausfertigung', 'amt', 'e', 1, 4, { k: 'copy' }, 'Spielt deine letzte Karte noch einmal. Kostet 1 Kaffee mehr als das Original.', 'Bitte in Blockschrift. Bitte in Schwarz. Bitte noch einmal.');
G('schredder', 'Aktenschredder', 'amt', 'e', 5, 5, 'schredder', 'Zieht Bodentruppen an und zerkleinert sie.', 'DSGVO-konform. Für alle Beteiligten.');
Z('abschlepp', 'Abschleppdienst', 'amt', 'e', 3, 6, { k: 'tow', r: 2.3, d: 110 }, 'Schleppt die stärkste gegnerische Truppe zurück an ihren Startpunkt.', 'Stand im Halteverbot. Stehen reicht.');
T('kehrmaschine', 'Kehrmaschine 3000', 'amt', 'e', 6, 6, 'kehrmaschine', 1, 'Saugt Truppen mit wenig Leben einfach auf. Kleinkram hat keine Chance.', 'Fährt montags, mittwochs und über Zwerge.');
T('amtsschimmel', 'Der Amtsschimmel', 'amt', 'e', 6, 7, 'amtsschimmel', 1, 'Zäher Geistergaul. In seiner Nähe arbeitet jeder Gegner nur noch nach Vorschrift.', 'Wiehert. Reicht einen Vordruck nach. Wiehert.');
G('finanzamt', 'Das Finanzamt', 'amt', 'l', 6, 8, 'finanzamt', 'Schießt Bescheide und zieht alle 7 Sekunden 1 Kaffee vom Gegner ein. Für dich.', 'Es war immer hier. Es wird immer hier sein.');

// Komposthölle
T('karotten', 'Karottenkommando', 'kompost', 'c', 3, 0, 'karotte', 3, 'Drei Möhren werfen Speere auf Boden- und Luftziele.', 'Gut für die Augen. Schlecht für alles andere.');
T('matschtomate', 'Matschtomate', 'kompost', 'c', 3, 0, 'matschtomate', 1, 'Nahkämpferin. Platzt beim Tod, macht Flächenschaden und bremst.', 'Überreif und unterbezahlt.');
T('rosenkohl', 'Rosenkohl-Rudel', 'kompost', 'c', 3, 2, 'rosenkohl', 12, 'Zwölf winzige Röschen. Fluten alles.', 'Niemand hat sie bestellt. Trotzdem sind sie da. Wie an Weihnachten.');
Z('brennnesseln', 'Brennnessel-Beet', 'kompost', 'c', 2, 1, { k: 'zone', r: 2.6, t: 7, dps: 27, slow: .6, ground: 1, tw: .3, fx: 'nettle' }, 'Beet voller Nesseln: bremst Bodentruppen und piekst sie dauerhaft.', 'Man kann daraus Tee machen. Man kann es aber auch lassen.');
T('zucchini', 'Zombie-Zucchini', 'kompost', 'r', 3, 1, 'zucchini', 1, 'Wächst pausenlos und wird immer stärker, je länger sie lebt.', 'Drei Tage nicht hingeschaut. Jetzt zahlt sie Miete.');
T('barbar', 'Rhabarber-Barbar', 'kompost', 'r', 4, 2, 'barbar', 1, 'Kräftiger Nahkämpfer. Jeder dritte Schlag ist ein Rundumschlag.', 'Barbarisch sauer. Mit Vanillesoße verhandelt er.');
T('zwiebel', 'Heulzwiebel', 'kompost', 'r', 3, 3, 'zwiebel', 1, 'Vier Schalen blocken je einen kompletten Treffer. Wer sie schlägt, weint und wird langsam.', 'Sie weint nicht. Du weinst.');
T('popcorn', 'Popcorn-Panzer', 'kompost', 'r', 5, 4, 'popcorn', 1, 'Fahrender Maiskolben mit Flächenschaden gegen Boden und Luft.', 'Süß oder salzig? Er fragt nur einmal.');
T('loewenzahn', 'Löwenzahn-Luftwaffe', 'kompost', 'r', 3, 5, 'loewenzahn', 5, 'Fünf Schirmchen schweben zu Gebäuden und werfen Samenbomben.', 'Einmal gepustet, für immer im Rasen.');
T('kuerbis', 'Kürbis-Koloss', 'kompost', 'r', 8, 4, 'kuerbis', 1, 'Riesiger Gebäudejäger. Explodiert am Ende mit Wumms.', '412 Kilo, Kreismeister, sehr schlechte Laune.');
Z('schimmelwolke', 'Schimmelwolke', 'kompost', 'r', 4, 3, { k: 'zone', r: 3.3, t: 8, dps: 46, tw: .35, fx: 'mold' }, 'Giftige Wolke, die 8 Sekunden lang an allem nagt.', 'Der Joghurt von 2019 lässt grüßen.');
G('flora', 'Fleischfresser-Flora', 'kompost', 'e', 4, 5, 'flora', 'Verschlingt Truppen mit bis zu 950 Leben im Ganzen. Danach muss sie verdauen.', 'Sie ist Veganerin. Montags.');
T('psychopilz', 'Psycho-Pilz', 'kompost', 'e', 4, 6, 'psychopilz', 1, 'Getroffene Truppen halluzinieren und greifen kurz ihre eigenen Leute an.', 'Er flüstert. Du nickst. Warum nickst du?');
T('kompostwurm', 'Der Kompostwurm', 'kompost', 'e', 6, 6, 'wurm1', 1, 'Teilst du ihn, werden es zwei. Teilst du die, werden es vier.', 'Mathematik ist seine stärkste Waffe.');
Z('wurmloch', 'Kompost-Wurmloch', 'kompost', 'e', 5, 7, { k: 'zone', r: 5, t: 3.6, pull: 3.2, dps: 48, tw: .3, fx: 'hole' }, 'Saugt alle Gegner in die Mitte und knetet sie durch.', 'Dahinter liegt ein zweiter Schrebergarten. Dort gewinnst du immer.');
T('knollzilla', 'Knollzilla', 'kompost', 'l', 7, 8, 'knollzilla', 1, 'Kosmische Urkartoffel. Bei jedem größeren Schaden fällt eine Kampfkartoffel ab.', 'Festkochend seit dem Urknall.');

// Nachbarschaft
Z('klingel', 'Klingelstreich', 'nachbar', 'c', 1, 0, { k: 'blast', r: 2.1, d: 48, delay: .15, stun: .6, tw: .5, fx: 'bell' }, 'Billiger Schock: etwas Schaden, kurze Betäubung im Umkreis.', 'Ding-dong. Und weg.');
G('oma', 'Fenster-Oma Erna', 'nachbar', 'c', 4, 1, 'oma', 'Wirft Hausschuhe extrem weit, auf Boden und Luft.', 'Sieht alles. Vergisst nichts. Trifft immer.');
G('rasensprenger', 'Rasensprenger', 'nachbar', 'c', 3, 2, 'rasensprenger', 'Macht ringsum alle nass: Schaden, bremst und schiebt weg.', 'Läuft auch bei Regen. Aus Prinzip.');
T('eroller', 'E-Roller-Rowdy', 'nachbar', 'r', 3, 2, 'eroller', 1, 'Brettert zu Gebäuden und fährt unterwegs alle über den Haufen.', 'Parkt immer quer. Auch im Jenseits.');
T('paketpaul', 'Paket-Paul', 'nachbar', 'r', 3, 1, 'paketpaul', 1, 'Schneller Bote. Verliert beim Umfallen ein Paket mit einer Überraschungstruppe.', '„Sie waren nicht zu Hause.“ Doch, Paul. Doch.');
T('brigitte', 'Beschwerde-Brigitte', 'nachbar', 'r', 4, 3, 'brigitte', 1, 'Ihre Stimme trifft alle Gegner in einer langen Linie.', 'Möchte den Geschäftsführer sprechen. Vom Universum.');
T('doris', 'Dosen-Doris', 'nachbar', 'r', 4, 4, 'doris', 1, 'Verteilt alle 5 Sekunden Frischhalte-Schilde an Verbündete.', 'Hier, nimm noch was mit. Nimm. Noch. Was. Mit.');
G('kaffeemaschine', 'Kaffeemaschine', 'nachbar', 'r', 5, 4, 'kaffeemaschine', 'Brüht alle 8,5 Sekunden 1 Extra-Kaffee.', 'Entkalken steht seit 2011 auf der Liste.');
T('hausmeister', 'Hausmeister Harald', 'nachbar', 'r', 4, 5, 'hausmeister', 1, 'Kämpft ordentlich und repariert nebenbei Türme und Bauten.', 'Klebeband hält alles zusammen. Auch ihn.');
T('siggi', 'Schlauch-Siggi', 'nachbar', 'r', 4, 5, 'siggi', 1, 'Scharfschütze mit Gartenschlauch: enorme Reichweite, schubst Ziele weg.', 'Wasserverbrauch: ja.');
T('rolf', 'Rollator-Rolf', 'nachbar', 'r', 5, 6, 'rolf', 1, 'Startet gemütlich, wird mit der Zeit rasend schnell und haut dann härter zu.', 'Hat das Ding tieferlegen lassen.');
T('maehrobo', 'Mähroboter Robbi', 'nachbar', 'e', 3, 5, 'maehrobo', 1, 'Fährt chaotisch umher, prallt überall ab und mäht jeden, den er trifft.', 'Update 4.2 hat das mit den Füßen leider nicht behoben.');
G('trampolin', 'Trampolin', 'nachbar', 'e', 2, 6, 'trampolin', 'Katapultiert eigene Bodentruppen weit nach vorn und Gegner zurück.', 'Maximal eine Person. Maximal einmal.');
T('horst', 'Hecken-Horst', 'nachbar', 'e', 5, 7, 'horst', 1, 'Sägt sich einfach durch den Zaun statt zur Pforte zu gehen. Rasend schnelle Hiebe.', 'Auf Kante. Alles auf Kante.');
Z('duschgel', 'Doppelgänger-Duschgel', 'nachbar', 'e', 3, 7, { k: 'clone', r: 3.6 }, 'Verdoppelt deine Truppen im Bereich. Die Kopien platzen beim ersten Treffer.', 'Riecht nach Kiefer und Identitätskrise.');
T('ronny', 'Schlagerstar Ronny Rakete', 'nachbar', 'l', 5, 9, 'ronny', 1, 'Zwingt alle Gegner in der Nähe regelmäßig zum Tanzen und heilt dabei seine Fans.', 'Drei Akkorde, zwei Föhnfrisuren, ein Herz aus Glitzer.');
T('umzugswagen', 'Der Umzugswagen', 'nachbar', 'l', 8, 9, 'umzugswagen', 1, 'Rollende Festung. Lädt am Ende drei zufällige Truppen aus.', 'Umzugshelfer bekommen Pizza. Oder Prügel.');

export const CARDS = C;
export const CARD = Object.fromEntries(C.map((c, i) => [c.id, (c.i = i, c)]));
export const START_DECK = ['schaufelzwerg', 'zipfelbande', 'senfspritzer', 'taubenplage', 'muetzenkanone', 'matschtomate', 'rollbraten', 'karotten'];
// Was Storch, Paketbote und Umzugswagen ausspucken dürfen.
export const SURPRISE = ['schaufelzwerg', 'senfspritzer', 'dackel', 'matschtomate', 'igel', 'zucchini', 'barbar', 'taube', 'knoelle', 'bademantel', 'zwiebel', 'katze', 'waschbaer', 'gurkenglas', 'stempel'];

export const LEADERS = [
  { id: 'heinz', name: 'Heinz-Dieter', role: 'Erster Vorsitzender', ab: 'Ordnungsruf', need: 15, arena: 0, desc: 'Schubst alle Gegner auf deiner Seite zurück und betäubt sie kurz.', flavor: 'Seit 31 Jahren im Amt. Es gab nie einen zweiten Kandidaten. Man fragt nicht, warum.' },
  { id: 'zora', name: 'Zipfel-Zora', role: 'Zwergenbeauftragte', ab: 'Mützen hoch!', need: 13, arena: 1, desc: 'Vier Spatenzwerge springen an der Pforte aus dem Boden.', flavor: 'Hat mehr Zwerge als Freunde. Findet das völlig in Ordnung.' },
  { id: 'gerlinde', name: 'Gerlinde Glut', role: 'Grillwartin', ab: 'Frische Buletten', need: 14, arena: 2, desc: 'Heilt alle deine Truppen um 35 % und deine Türme ein kleines bisschen.', flavor: 'Wer krank ist, isst. Wer gesund ist, isst auch.' },
  { id: 'kalle', name: 'Kompost-Kalle', role: 'Experimentalgärtner', ab: 'Superdünger', need: 14, arena: 3, desc: 'Deine stärkste Truppe wird riesig: doppeltes Leben, 40 % mehr Schaden.', flavor: 'Das Zeug leuchtet nachts. Er inzwischen auch.' },
  { id: 'akribia', name: 'Frau Akribia', role: 'Amtsleitung', ab: 'Antragsstau', need: 16, arena: 4, desc: 'Der Gegner bekommt 6 Sekunden lang keinen Kaffee.', flavor: 'Hat Urlaub beantragt und ihn sich selbst abgelehnt.' },
  { id: 'vollgas', name: 'Rasen-Ralf', role: 'Aufsitzmäher-Meister', ab: 'Vollgas', need: 14, arena: 5, desc: 'Alle deine Truppen sind 6 Sekunden lang 45 % schneller.', flavor: '18 PS, null Geduld.' },
  { id: 'hildegard', name: 'Hildegard Funkel', role: 'Wetterfühlige', ab: 'Mein Knie sagt Hagel', need: 17, arena: 6, desc: 'Hagel trifft alle Gegner auf dem ganzen Feld.', flavor: 'Das Knie lag noch nie falsch.' },
  { id: 'professor', name: 'Prof. Dr. Maulwurf', role: 'Zeitgärtner', ab: 'Zeitlupe', need: 16, arena: 8, desc: 'Alle Gegner sind 5 Sekunden lang halb so schnell.', flavor: 'Hat die Sommerzeit erfunden. Entschuldigt sich nicht.' },
];
export const LEADER = Object.fromEntries(LEADERS.map(l => [l.id, l]));
