// 300 procedurally generated levels with deliberate variety: 15 zones of 20 levels (7 themed worlds cycle), a mini-boss every 5th
// level and a BIG boss every 20th. Layout + HP are calibrated against a simple bot (tests/calibrate.mjs -> hptable.js).
import { mulberry32, NONE, EMBER, FROST, BLOOM, counterOf } from './sim.js';
import { HP_TABLE, VARIANTS } from './hptable.js';

export const MECHANICS = [
  { n: 1, key: 'basic', title: 'Aim & multiply', hint: 'Hold and drag to aim the hive. Fly through blue gates to multiply your bees, and smash the hornet nest!' },
  { n: 3, key: 'trap', title: 'Trap gates', hint: 'Red gates are traps: ÷ halves your swarm and − swallows bees. Steer around them!' },
  { n: 5, key: 'boss', title: 'Hornet Queen', hint: 'The Queen slams the ground where your swarm is thickest. Shift your aim before the red ring lands!' },
  { n: 6, key: 'move', title: 'Drifting gates', hint: 'Some gates drift side to side. Lead your aim to stay in them.' },
  { n: 7, key: 'champ', title: 'Royal Bee', hint: 'Damage and ko’s charge the crown — it takes a real fight to fill. When it glows, tap ROYAL to launch a giant Royal Bee. After each launch it needs a moment before you can send another.' },
  { n: 8, key: 'elem', title: 'Nectar colors', hint: 'Color gates dye your swarm. Ember burns Bloom, Bloom drinks Frost, Frost douses Ember. Match the counter for double damage!' },
  { n: 11, key: 'wall', title: 'Wax walls', hint: 'Wax walls block the lane until enough bees smash them. Multiply first, then break through!' },
  { n: 13, key: 'saw', title: 'Thorn wheels', hint: 'Spinning thorn wheels shred bees. Time your stream through the gaps.' },
  { n: 15, key: 'split', title: 'Splitting Queen', hint: 'This queen splits into two smaller queens when she falls, and each fights on. Keep your swarm big!' },
  { n: 16, key: 'flip', title: 'Flip gates', hint: 'Flip gates switch between a bonus and a trap. Watch the timer ring and shoot on the good side!' },
  { n: 20, key: 'big', title: 'BIG BOSS', hint: 'A colossal boss with three phases! It shields itself between phases, sweeps the lane and summons hornets. Dodge the red bands and finish it with Royal Bees!' },
  { n: 25, key: 'twins', title: 'Twin Queens', hint: 'Two queens at once, each with its own slam. Focus one down, or counter their colors for double damage!' },
  { n: 45, key: 'breeder', title: 'Brood Mother', hint: 'The Brood Mother keeps laying eggs that hatch into hornets, and sends out spawnlings. Kill her to stop the swarm!' },
];

const P = (spec) => {
  const c = spec[0], n = +spec.slice(1);
  if (c === 'x') return { op: 'mul', n };
  if (c === '+') return { op: 'add', n };
  if (c === '/') return { op: 'div', n };
  if (c === '-') return { op: 'sub', n };
  return { op: 'elem', e: n };
};
const gate = (spec, x, w, z, extra = {}) => ({ ...P(spec), x, w, z, ...extra });
const pick = (r, a) => a[Math.floor(r() * a.length)];

function goodSpec(n, r) {
  const pool = n < 4 ? ['x2', '+1', 'x2', '+2'] : n < 12 ? ['x2', '+1', '+2', 'x2'] : n < 40 ? ['x2', '+2', 'x3', '+2', 'x2'] : n < 90 ? ['x2', '+3', 'x3', 'x2', '+2'] : ['x2', '+3', 'x3', 'x4', '+3', 'x2'];
  return pick(r, pool);
}
function okSpec(n, r) { return pick(r, n < 10 ? ['+1', 'x2', '+1'] : n < 60 ? ['+1', 'x2', '+1'] : ['+2', 'x2', '+2']); }
function trapSpec(n, r) { return pick(r, n < 10 ? ['/2', `-${12 + n}`] : n < 40 ? ['/2', '/3', `-${20 + n * 2}`] : ['/2', '/3', '/4', `-${80 + Math.min(n, 140)}`]); }

function buildRow(n, kind, z, r, mainE, out, gs) {
  const side = kind === 'pair' && r() < 0.3 ? -gs : gs; // gs: the side of the 'golden' path for this stretch
  switch (kind) {
    case 'pair': { // a strong and a weaker gate; after the tutorial the better gate is a bit narrower
      const a = goodSpec(n, r), b = okSpec(n, r), gw = n < 4 ? 4.4 : 3.8;
      out.gates.push(gate(a, -2.6 * side, gw, z), gate(b, 2.6 * side, 4.4, z));
      break;
    }
    case 'trap': {
      const gw = n < 4 ? 4.4 : 3.6, tw = n < 4 ? 4.4 : 5.0;
      out.gates.push(gate(goodSpec(n, r), -2.7 * side, gw, z), gate(trapSpec(n, r), 2.4 * side, tw, z));
      break;
    }
    case 'trio': {
      const specs = [goodSpec(n, r), trapSpec(n, r), okSpec(n, r)].sort(() => r() - 0.5);
      specs.forEach((sp, i) => out.gates.push(gate(sp, (i - 1) * 3.35, 3.1, z)));
      break;
    }
    case 'move': {
      out.gates.push(gate(n < 12 ? 'x3' : pick(r, ['x3', '+3', 'x2']), 0, 3.0, z, { move: { amp: 3.4, speed: 1.0 + Math.min(n, 60) * 0.02, phase: r() * 6 } }));
      if (n >= 8 && r() < 0.65) out.gates.push(gate(trapSpec(n, r), 0, 2.8, z + 3.0, { move: { amp: 3.6, speed: 1.45, phase: r() * 6 } }));
      break;
    }
    case 'elem': {
      const good = counterOf(mainE) || pick(r, [EMBER, FROST, BLOOM]);
      const bad = mainE || pick(r, [EMBER, FROST, BLOOM].filter((e) => e !== good));
      if (r() < 0.5) out.gates.push(gate('E' + good, -2.5 * side, 4.4, z), gate('E' + bad, 2.5 * side, 4.4, z));
      else out.gates.push(gate('E' + good, -3.2 * side, 3.4, z), gate(goodSpec(n, r), 1.7 * side, 6.4, z));
      break;
    }
    case 'wall': {
      const hp = Math.round(24 + 4.2 * Math.min(n, 40) + 0.7 * Math.max(0, n - 40));
      if (r() < 0.5) out.walls.push({ x: 0, w: 10, z, hp });
      else { out.walls.push({ x: -2.5 * side, w: 5, z, hp: Math.round(hp * 0.7) }); out.gates.push(gate(trapSpec(n, r), 2.5 * side, 4.6, z)); }
      break;
    }
    case 'saw': {
      out.gates.push(gate(goodSpec(n, r), -2.5 * side, 4.4, z), gate(okSpec(n, r), 2.5 * side, 4.4, z));
      out.saws.push({ x: 0, z: z + 3.4, r: 1.05, amp: 3.8, speed: 1.25 + Math.min(n, 60) * 0.025, phase: r() * 6 });
      break;
    }
    case 'flip': {
      const per = Math.max(1.15, 2.2 - Math.min(n, 60) * 0.022);
      out.gates.push(gate('x3', -2.5 * side, 4.4, z, { flip: { a: P('x3'), b: P('/2'), period: per, offset: r() * per } }));
      out.gates.push(gate(okSpec(n, r), 2.5 * side, 4.4, z));
      break;
    }
  }
}

export const WORLD_NAMES = ['Clover Meadow', 'Whispering Forest', 'Dune Canyon', 'Frostpeak Ridge', 'Ember Caverns', 'Moonlit Garden', 'Royal Hive'];
const ROMAN = ['', ' II', ' III', ' IV', ' V'];
export const zoneOf = (n) => Math.floor((n - 1) / 20);
export const worldOf = (n) => zoneOf(n) % 7;
export const zoneName = (z) => WORLD_NAMES[z % 7] + ROMAN[Math.floor(z / 7)];
export const MINI_NAMES = { queen: 'Hornet Queen', split: 'Splitting Queen', twins: 'Twin Queens', breeder: 'Brood Mother', trio: 'Queen Trio' };
export const BIG_NAMES = ['Colossal Queen', 'Brood Titan', 'Sandstorm Twins', 'Hive Breeder', 'Frost Triumvirate', 'Magma Colossus', 'Mother of Eggs', 'Moonshade Pair', 'Royal Trinity', 'Dune Leviathan', 'Shattering Queen', 'Endless Brood', 'Ember Court', 'Eclipse Giant', 'The Hornet Empress'];
export const LEVEL_COUNT = 300;
// What a player who has progressed to level n can plausibly afford (coins grow fast); boss HP is balanced against a bot using these.
export const expectedUpgrades = (n) => ({ fire: Math.min(10, Math.floor(Math.max(0, n - 4) / 12)), start: Math.min(10, Math.floor(Math.max(0, n - 4) / 14)), champ: Math.min(8, Math.floor(Math.max(0, n - 6) / 20)) });
export const bossHpCurve = (n) => (n % 20 === 0 ? 10000 + 30 * n : 4200 + 40 * n);
export const isBig = (n) => n % 20 === 0;
const ELS = [EMBER, FROST, BLOOM];

// Boss kinds. total = the whole HP pool the player must chew through (all splits included); calibrated per level.
function treeFactor(split) { if (!split) return 1; let f = 0, w = 1; for (let d = 0; d <= split.depth; d++) { f += w; w *= split.n * split.frac; } return f; }
export function bossKind(n) {
  if (isBig(n)) return ['giant', 'split', 'twins', 'breeder', 'trio'][(n / 20 - 1) % 5];
  if (n < 15) return 'queen';
  const m = n / 5, pool = ['queen', 'split', 'twins', 'breeder', 'trio'].filter((k, i) => n >= [0, 15, 25, 45, 65][i]);
  const first = { 15: 'split', 25: 'twins', 45: 'breeder', 65: 'trio' };
  if (first[n]) return first[n];
  let k = pool[(m * 2 + Math.floor(m / 3)) % pool.length];
  if (k === 'queen' && m % 3 !== 0) k = pool[(m * 3 + 1) % pool.length];
  return k;
}
export function bossSpecs(n, total) {
  const kind = bossKind(n), big = isBig(n), z = n / 20, tier = n / 5, cyc = big ? Math.floor((z - 1) / 5) : 0;
  const e0 = n >= 10 ? ELS[(n / 5) % 3] : NONE, e1 = counterOf(e0) ? [EMBER, FROST, BLOOM][(ELS.indexOf(counterOf(e0)) + 1) % 3] : NONE;
  const base = {
    tier, e: e0, size: 1, speed: Math.min(0.74, 0.34 + Math.min(tier, 22) * 0.022), atkEvery: Math.max(1.4, 4.4 - Math.min(tier, 16) * 0.24), tele: Math.max(0.48, 0.96 - Math.min(tier, 16) * 0.04),
    radius: Math.min(5.1, 3.25 + Math.min(tier, 16) * 0.12), twin: tier >= 3, kind: 'queen',
  };
  const sz = big ? 1.55 + Math.min(z, 15) * 0.04 : 1;
  const lane = (cnt, i) => (i - (cnt - 1) / 2) * 3.0;
  let specs = [];
  if (kind === 'queen') specs = [{ ...base, kind: 'queen', size: sz }];
  else if (kind === 'giant') specs = [{ ...base, kind: 'giant', size: sz * 1.25, phases: [0.66, 0.33], summon: 4 + Math.floor(z), atkEvery: base.atkEvery * 1.05, radius: base.radius + 0.6, e: e0 }];
  else if (kind === 'split') {
    const split = { n: 2, frac: 0.42, depth: big ? 2 : 1, shrink: 0.72 };
    specs = [{ ...base, kind: 'split', size: sz * 1.1, split, atkEvery: base.atkEvery * 1.15, radius: base.radius * 0.9 }];
    specs[0].splitTree = treeFactor(split);
  } else if (kind === 'twins') {
    const k2 = big ? 2 : 2;
    specs = Array.from({ length: k2 }, (_, i) => ({ ...base, kind: big ? 'giant' : 'twin', size: sz * (big ? 0.95 : 0.85), e: i ? e1 : e0, bias: lane(k2, i), atkEvery: base.atkEvery * 1.35, phases: big ? [0.5] : null, summon: big ? 3 : 0, radius: base.radius * 0.85 }));
  } else if (kind === 'trio') {
    specs = Array.from({ length: 3 }, (_, i) => ({ ...base, kind: 'twin', size: sz * (i === 1 ? 0.95 : 0.78), e: i === 1 ? e0 : ELS[(ELS.indexOf(e0 || EMBER) + i) % 3], bias: lane(3, i), atkEvery: base.atkEvery * 1.6, radius: base.radius * 0.75 }));
  } else if (kind === 'breeder') {
    specs = [{ ...base, kind: 'breeder', size: sz * 1.3, speed: base.speed * 0.8, atkEvery: base.atkEvery * 2.1, radius: base.radius * 0.8, breed: { every: Math.max(2.6, 5.0 - Math.min(n, 300) * 0.008 - cyc * 0.15), brood: 2 + Math.min(3, Math.floor(n / 50)), eggHp: Math.round(3 + n * 0.08), hatchAfter: 4.6, hatch: 2 + Math.floor(n / 120), maxSpawnlings: big ? 2 : 1, spawnlingEvery: 3, spawnlingHp: 0.14 } }];
  }
  // distribute the pool: each spec's tree sums to its share of `total`; spawnlings of a breeder are bound (excluded)
  const weights = specs.map((sp) => (sp.size || 1) * (sp.splitTree || 1));
  const wsum = weights.reduce((a, b) => a + b, 0);
  specs.forEach((sp, i) => { const share = total * weights[i] / wsum; sp.total = share; sp.hp = Math.max(60, Math.round(share / (sp.splitTree || 1) / 10) * 10); });
  if (kind === 'breeder') specs[0].breed.spawnlingHp = Math.max(40, Math.round(specs[0].hp * 0.14 / 10) * 10);
  return specs;
}

const STYLES = [
  { key: 'classic', tag: '' },
  { key: 'swift', tag: 'Drifting Gauntlet', add: ['move', 'move', 'trap'] },
  { key: 'brute', tag: 'Wax Fortress', add: ['wall', 'pair'] },
  { key: 'spectrum', tag: 'Nectar Rush', add: ['elem', 'elem', 'pair'] },
  { key: 'thorny', tag: 'Thorn Gauntlet', add: ['saw', 'saw', 'pair'] },
  { key: 'flux', tag: 'Flip Frenzy', add: ['flip', 'flip', 'trap'] },
  { key: 'rush', tag: 'Trap Alley', add: ['trap', 'trap', 'trio'] },
];

export function makeLevel(n, variant = VARIANTS[n - 1] || 0, hpOverride) {
  const r = mulberry32(n * 1013 + 7 + variant * 99991);
  const big = isBig(n), boss = n % 5 === 0;
  const unlocked = MECHANICS.filter((m) => m.n <= n).map((m) => m.key);
  const intro = MECHANICS.find((m) => m.n === n) || null;
  const rowsN = n < 3 ? 3 : n < 8 ? 4 : n < 22 ? 5 : n < 70 ? 6 : 7;
  const mainE = n >= 8 ? ELS[n % 3] : NONE;
  const style = n >= 21 && !boss ? STYLES[(n * 5 + Math.floor(n / 7)) % STYLES.length] : STYLES[0];
  const out = { gates: [], walls: [], saws: [] };
  const kinds = ['pair'];
  if (unlocked.includes('trap')) kinds.push('trap', 'trap', 'trap');
  if (n >= 8) kinds.push('trio', 'trio');
  if (unlocked.includes('move')) kinds.push('move', 'move');
  if (unlocked.includes('elem')) kinds.push('elem');
  if (unlocked.includes('wall')) kinds.push('wall');
  if (unlocked.includes('saw')) kinds.push('saw', 'saw');
  if (unlocked.includes('flip')) kinds.push('flip', 'flip');
  if (n >= 16) kinds.push('trap', 'trio');
  if (style.add) for (const k of style.add) if (k === 'pair' || kinds.includes(k)) kinds.push(k, k);
  const rows = [];
  for (let i = 0; i < rowsN; i++) rows.push(pick(r, kinds));
  if (big) { for (let i = 0; i < rows.length; i++) if (rows[i] === 'saw') rows[i] = 'pair'; }
  if (intro && ['trap', 'move', 'elem', 'wall', 'saw', 'flip'].includes(intro.key)) rows[0] = intro.key;
  if (mainE && !rows.includes('elem')) rows[1] = 'elem';
  for (let i = 1; i < rows.length; i++) if (rows[i] === 'wall' && rows.slice(0, i).filter((k) => k === 'wall').length >= (style.key === 'brute' ? 2 : 1)) rows[i] = 'pair';
  rows[0] = rows[0] === 'wall' ? 'pair' : rows[0]; // never open on a wall
  const spacing = rowsN === 3 ? 8.5 : rowsN === 4 ? 7.5 : rowsN === 5 ? 6.6 : rowsN === 6 ? 6.6 : 6.3;
  let gs = r() < 0.5 ? -1 : 1;
  const switchAt = n >= 6 && r() < 0.62 ? 1 + Math.floor(r() * (rowsN - 2)) : -1;
  rows.forEach((k, i) => { if (i === switchAt) gs = -gs; buildRow(n, k, 8 + i * spacing, r, mainE, out, gs); });
  const second = ELS[(n + 1) % 3], third = ELS[(n + 2) % 3];
  const elems = mainE ? (n < 18 ? [mainE, mainE, NONE] : n < 80 ? [mainE, mainE, second] : [mainE, second, third, NONE]) : [NONE];
  const hp = hpOverride || HP_TABLE[n - 1] || 400 + n * 120;
  const target = big ? 70 + Math.min(z0(n), 15) * 4 : boss ? 44 + Math.min(n, 150) * 0.08 : 32 + 16 * (1 - Math.exp(-n / 70));
  const nn = Math.min(n, 40), late = Math.max(0, n - 40);
  const specs = boss ? bossSpecs(n, hp) : null;
  const kind = boss ? bossKind(n) : null;
  const bossName = boss ? (big ? BIG_NAMES[n / 20 - 1] : MINI_NAMES[kind]) : '';
  const breeder = kind === 'breeder';
  return {
    n, intro, big, style: style.key, tag: style.tag,
    name: boss ? bossName : `${zoneName(zoneOf(n))} ${n}`,
    world: worldOf(n), zone: zoneOf(n),
    seed: n * 7919 + 13,
    ...out,
    nestHp: boss ? 0 : hp,
    boss: boss ? { big, kind, name: bossName, total: hp, tier: n / 5, n: specs.length } : null,
    bosses: specs,
    hiveHp: (n <= 20 || boss) ? 10 : 8,
    startUnits: 8,
    champ: unlocked.includes('champ'),
    champNeed: Math.round(100 + n * 1.2) + (big ? 80 : boss ? 40 : 0),
    enemy: {
      delay: n <= 3 ? 2.6 : Math.max(1.25, 2.0 - nn * 0.016 - late * 0.0006),
      every: n <= 3 ? 2.3 : Math.max(0.62, 1.9 - nn * 0.024 - late * 0.001),
      burst: Math.max(n <= 3 ? 2 : 3, Math.round((n <= 3 ? 2 : 3 + Math.floor(nn / 7) + Math.floor(late / 80)) * (breeder ? 0.4 : big ? 0.55 : boss ? 0.75 : 1))),
      speed: (n <= 3 ? 2.35 : 2.75) + nn * 0.03 + late * 0.0014,
      hp: 1,
      bigHp: Math.round((n < 8 ? 5 : 7) + nn * 0.4 + late * 0.045),
      bigEvery: n >= 4 ? Math.max(5, 13 - Math.floor(nn / 4)) : 0, elems,
    },
    timeLimit: big ? 240 : boss ? 170 : 130,
    par: Math.round(target * 1.02),
    target,
  };
}
function z0(n) { return Math.floor(n / 20); }

export const LEVELS = Array.from({ length: LEVEL_COUNT }, (_, i) => makeLevel(i + 1));
