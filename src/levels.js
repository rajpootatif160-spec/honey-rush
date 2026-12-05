// 35 data-driven levels. A new mechanic arrives every few levels (with a hint); every 5th level is a boss.
import { mulberry32, NONE, EMBER, FROST, BLOOM, counterOf } from './sim.js';
import { HP_TABLE, VARIANTS } from './hptable.js';

export const MECHANICS = [
  { n: 1, key: 'basic', title: 'Aim & multiply', hint: 'Hold and drag to aim the hive. Fly through blue gates to multiply your bees, and smash the hornet nest!' },
  { n: 3, key: 'trap', title: 'Trap gates', hint: 'Red gates are traps: ÷ halves your swarm and − swallows bees. Steer around them!' },
  { n: 5, key: 'boss', title: 'Hornet Queen', hint: 'The Queen slams the ground where your swarm is thickest. Shift your aim before the red ring lands!' },
  { n: 6, key: 'move', title: 'Drifting gates', hint: 'Some gates drift side to side. Lead your aim to stay in them.' },
  { n: 7, key: 'champ', title: 'Royal Bee', hint: 'Every hornet you pop charges the crown. When it glows, tap ROYAL to launch a giant Royal Bee!' },
  { n: 8, key: 'elem', title: 'Nectar colors', hint: 'Color gates dye your swarm. Ember burns Bloom, Bloom drinks Frost, Frost douses Ember. Match the counter for double damage!' },
  { n: 11, key: 'wall', title: 'Wax walls', hint: 'Wax walls block the lane until enough bees smash them. Multiply first, then break through!' },
  { n: 13, key: 'saw', title: 'Thorn wheels', hint: 'Spinning thorn wheels shred bees. Time your stream through the gaps.' },
  { n: 16, key: 'flip', title: 'Flip gates', hint: 'Flip gates switch between a bonus and a trap. Watch the timer ring and shoot on the good side!' },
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
  const pool = n < 4 ? ['x2', '+1', 'x2', '+2'] : n < 12 ? ['x2', '+1', '+2', 'x3', 'x2'] : ['x2', '+2', 'x3', '+3', 'x3', 'x2'];
  return pick(r, pool);
}
function okSpec(n, r) { return pick(r, n < 10 ? ['+1', 'x2', '+1'] : ['+1', 'x2', '+2']); }
function trapSpec(n, r) { return pick(r, n < 10 ? ['/2', `-${10 + n}`] : ['/2', '/3', `-${15 + n * 2}`]); }

function buildRow(n, kind, z, r, mainE, out, gs) {
  const side = kind === 'pair' && r() < 0.3 ? -gs : gs; // gs: the side of the 'golden' path for this stretch
  switch (kind) {
    case 'pair': { // a strong and a weaker gate
      const a = goodSpec(n, r), b = okSpec(n, r);
      out.gates.push(gate(a, -2.5 * side, 4.4, z), gate(b, 2.5 * side, 4.4, z));
      break;
    }
    case 'trap': {
      out.gates.push(gate(goodSpec(n, r), -2.5 * side, 4.4, z), gate(trapSpec(n, r), 2.5 * side, 4.4, z));
      break;
    }
    case 'trio': {
      const specs = [goodSpec(n, r), trapSpec(n, r), okSpec(n, r)].sort(() => r() - 0.5);
      specs.forEach((sp, i) => out.gates.push(gate(sp, (i - 1) * 3.35, 3.1, z)));
      break;
    }
    case 'move': {
      out.gates.push(gate(n < 12 ? 'x3' : pick(r, ['x3', '+3']), 0, 3.2, z, { move: { amp: 3.2, speed: 0.9 + n * 0.015, phase: r() * 6 } }));
      if (n >= 9 && r() < 0.5) out.gates.push(gate(trapSpec(n, r), 0, 2.6, z + 3.2, { move: { amp: 3.4, speed: 1.3, phase: r() * 6 } }));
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
      const hp = Math.round(18 + n * 3.5);
      if (r() < 0.5) out.walls.push({ x: 0, w: 10, z, hp });
      else { out.walls.push({ x: -2.5 * side, w: 5, z, hp: Math.round(hp * 0.7) }); out.gates.push(gate(trapSpec(n, r), 2.5 * side, 4.6, z)); }
      break;
    }
    case 'saw': {
      out.gates.push(gate(goodSpec(n, r), -2.5 * side, 4.4, z), gate(okSpec(n, r), 2.5 * side, 4.4, z));
      out.saws.push({ x: 0, z: z + 3.4, r: 0.95, amp: 3.6, speed: 1.1 + n * 0.02, phase: r() * 6 });
      break;
    }
    case 'flip': {
      const per = Math.max(1.4, 2.4 - n * 0.02);
      out.gates.push(gate('x3', -2.5 * side, 4.4, z, { flip: { a: P('x3'), b: P('/2'), period: per, offset: r() * per } }));
      out.gates.push(gate(okSpec(n, r), 2.5 * side, 4.4, z));
      break;
    }
  }
}

export function makeLevel(n, variant = VARIANTS[n - 1] || 0) {
  const r = mulberry32(n * 1013 + 7 + variant * 99991);
  const boss = n % 5 === 0;
  const unlocked = MECHANICS.filter((m) => m.n <= n).map((m) => m.key);
  const intro = MECHANICS.find((m) => m.n === n) || null;
  const rowsN = n < 3 ? 3 : n < 12 ? 4 : 5;
  const mainE = n >= 8 ? [EMBER, FROST, BLOOM][n % 3] : NONE;
  const out = { gates: [], walls: [], saws: [] };
  const kinds = ['pair'];
  if (unlocked.includes('trap')) kinds.push('trap', 'trap');
  if (n >= 9) kinds.push('trio');
  if (unlocked.includes('move')) kinds.push('move');
  if (unlocked.includes('elem')) kinds.push('elem');
  if (unlocked.includes('wall')) kinds.push('wall');
  if (unlocked.includes('saw')) kinds.push('saw');
  if (unlocked.includes('flip')) kinds.push('flip');
  const rows = [];
  for (let i = 0; i < rowsN; i++) rows.push(pick(r, kinds));
  if (intro && ['trap', 'move', 'elem', 'wall', 'saw', 'flip'].includes(intro.key)) rows[0] = intro.key;
  if (mainE && !rows.includes('elem')) rows[1] = 'elem';
  if (rows.filter((k) => k === 'wall').length > 1) rows[rows.lastIndexOf('wall')] = 'pair';
  rows[0] = rows[0] === 'wall' ? 'pair' : rows[0]; // never open on a wall
  const spacing = rowsN === 3 ? 8.5 : rowsN === 4 ? 7.5 : 6.6;
  let gs = r() < 0.5 ? -1 : 1;
  const switchAt = n >= 10 && r() < 0.4 ? 2 + Math.floor(r() * (rowsN - 2)) : -1;
  rows.forEach((k, i) => { if (i === switchAt) gs = -gs; buildRow(n, k, 8 + i * spacing, r, mainE, out, gs); });
  // drop the element row's colour if no enemies have colours
  const elems = mainE ? (n < 18 ? [mainE, mainE, NONE] : [mainE, mainE, [EMBER, FROST, BLOOM][(n + 1) % 3]]) : [NONE];
  const hp = HP_TABLE[n - 1] || 400 + n * 120;
  const target = 32 + n * 0.7;
  return {
    n, boss, intro,
    name: boss ? (n === 35 ? 'Hornet Empress' : 'Hornet Queen') : `Meadow ${n}`,
    world: Math.floor((n - 1) / 5),
    seed: n * 7919 + 13,
    ...out,
    nestHp: boss ? 0 : hp,
    boss: boss ? { hp, speed: 0.32 + n * 0.003, atkEvery: Math.max(2.6, 5.2 - n * 0.07), radius: n >= 20 ? 3.4 : 3, e: n >= 10 ? [EMBER, FROST, BLOOM][(n / 5) % 3] : NONE } : null,
    hiveHp: 10,
    startUnits: 8,
    champ: unlocked.includes('champ'),
    champNeed: 40,
    enemy: { delay: 2.2, every: Math.max(0.9, 2.1 - n * 0.035), burst: 4 + Math.floor(n / 4), speed: 2.6 + n * 0.035, hp: 1, bigHp: Math.round(6 + n * 0.35), bigEvery: n >= 4 ? Math.max(6, 15 - Math.floor(n / 3)) : 0, elems },
    timeLimit: 150,
    par: Math.round(target * 1.15),
    target,
  };
}

export const LEVEL_COUNT = 35;
export const LEVELS = Array.from({ length: LEVEL_COUNT }, (_, i) => makeLevel(i + 1));
