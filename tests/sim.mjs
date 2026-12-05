import { createSim, step, applyOp, mult, counterOf, EMBER, FROST, BLOOM, NONE, gateOp, gateX, starsFor, coinsFor, launchChampion, MAX_UNITS, LAUNCH_Z } from '../src/sim.js';
import { LEVELS, LEVEL_COUNT, MECHANICS } from '../src/levels.js';
import { botTick } from '../src/bot.js';
let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, x); };

// gate math
ok('×2 doubles', applyOp(10, 'mul', 2) === 20);
ok('+2 gives each bee two friends', applyOp(10, 'add', 2) === 30);
ok('÷2 halves (floor)', applyOp(11, 'div', 2) === 5);
ok('−15 swallows 15 (not below 0)', applyOp(20, 'sub', 15) === 5 && applyOp(10, 'sub', 15) === 0);
ok('elements: Ember>Bloom, Bloom>Frost, Frost>Ember', mult(EMBER, BLOOM) === 2 && mult(BLOOM, FROST) === 2 && mult(FROST, EMBER) === 2 && mult(BLOOM, EMBER) === 0.5 && mult(NONE, EMBER) === 1 && counterOf(EMBER) === FROST);
ok('flip gate alternates', (() => { const g = { op: 'mul', n: 3, flip: { a: { op: 'mul', n: 3 }, b: { op: 'div', n: 2 }, period: 2, offset: 0 } }; return gateOp(g, 0.5).op === 'mul' && gateOp(g, 2.5).op === 'div'; })());
ok('moving gate stays in lane', (() => { const g = { x: 0, w: 3, move: { amp: 9, speed: 1 } }; for (let t = 0; t < 10; t += 0.1) if (Math.abs(gateX(g, t)) > 3.5 + 1e-9) return false; return true; })());

// live sim: a ×3 gate triples a stream that flies through it
const base = { n: 99, seed: 1, gates: [], walls: [], saws: [], nestHp: 1e9, boss: null, hiveHp: 10, startUnits: 0, champ: true, champNeed: 5, enemy: { delay: 999, every: 999, burst: 0, speed: 3, hp: 1, bigHp: 6, bigEvery: 0, elems: [NONE] }, timeLimit: 999, par: 60, target: 30 };
{
  const s = createSim({ ...base, gates: [{ op: 'mul', n: 3, x: 0, w: 4, z: 10 }] });
  s.firing = false;
  for (let i = 0; i < 10; i++) s.units.push({ x: 0, z: 5 + i * 0.01, e: 0, vx: 0, mask: 0, pow: 1, hp: 1, champ: false, dead: false });
  for (let k = 0; k < 60; k++) step(s, 1 / 60);
  ok('10 bees through ×3 become 30', s.units.length === 30, String(s.units.length));
}
{
  const s = createSim({ ...base, gates: [{ op: 'sub', n: 4, x: 0, w: 4, z: 10 }] });
  s.firing = false;
  for (let i = 0; i < 10; i++) s.units.push({ x: 0, z: 5 + i * 0.01, e: 0, vx: 0, mask: 0, pow: 1, hp: 1, champ: false, dead: false });
  for (let k = 0; k < 60; k++) step(s, 1 / 60);
  ok('−4 gate swallows 4 of 10 then breaks', s.units.length === 6 && s.gates[0].broken, String(s.units.length));
}
{
  const s = createSim({ ...base, gates: [{ op: 'elem', e: FROST, x: 0, w: 4, z: 3 }] });
  s.firing = false;
  s.units.push({ x: 0, z: 2, e: 0, vx: 0, mask: 0, pow: 1, hp: 1, champ: false, dead: false });
  s.enemies.push({ x: 0, z: 9, e: EMBER, hp: 2, maxhp: 2, big: false, dead: false, ph: 0 });
  for (let k = 0; k < 120 && s.enemies.length; k++) step(s, 1 / 60);
  ok('one Frost bee pops a 2-HP Ember hornet (counter = double damage)', s.enemies.length === 0 && s.units.length === 0, `${s.enemies.length} enemies left`);
}
{
  const s = createSim(base);
  s.firing = false;
  s.units.push({ x: 0, z: 2, e: BLOOM, vx: 0, mask: 0, pow: 1, hp: 1, champ: false, dead: false });
  s.enemies.push({ x: 0, z: 9, e: EMBER, hp: 1, maxhp: 1, big: false, dead: false, ph: 0 });
  for (let k = 0; k < 120 && s.units.length; k++) step(s, 1 / 60);
  ok('a Bloom bee only half-damages an Ember hornet', s.enemies.length === 1 && Math.abs(s.enemies[0].hp - 0.5) < 1e-9, String(s.enemies[0]?.hp));
}
{
  const s = createSim({ ...base, walls: [{ x: 0, w: 10, z: 8, hp: 5 }] });
  s.firing = false;
  for (let i = 0; i < 8; i++) s.units.push({ x: 0, z: 4 + i * 0.01, e: 0, vx: 0, mask: 0, pow: 1, hp: 1, champ: false, dead: false });
  for (let k = 0; k < 90; k++) step(s, 1 / 60);
  ok('a 5-HP wax wall takes 5 bees; 3 fly on', s.walls[0].hp <= 0 && s.units.length === 3, `${s.walls[0].hp} / ${s.units.length}`);
}
{
  const s = createSim(base);
  s.champ = s.champNeed;
  ok('Royal Bee launches when charged', launchChampion(s) && s.units[0].champ && s.champ === 0);
  ok('and not again until recharged', !launchChampion(s));
}
{
  const s = createSim({ ...base, gates: [{ op: 'mul', n: 3, x: 0, w: 10, z: 3 }, { op: 'mul', n: 3, x: 0, w: 10, z: 5 }, { op: 'mul', n: 3, x: 0, w: 10, z: 7 }] });
  for (let k = 0; k < 600; k++) step(s, 1 / 60);
  ok(`swarm is capped at ${MAX_UNITS}`, s.units.length <= MAX_UNITS && s.stats.peak <= MAX_UNITS, String(s.stats.peak));
}
{
  const s = createSim({ ...base, nestHp: 5 });
  for (let k = 0; k < 600 && !s.result; k++) step(s, 1 / 60);
  ok('stream reaching the nest wins', s.result === 'win' && starsFor(s) === 3 && coinsFor(s) > 0);
}
{
  const s = createSim({ ...base, hiveHp: 3, enemy: { ...base.enemy, delay: 0.1, every: 0.2, burst: 3 } });
  s.firing = false;
  for (let k = 0; k < 4000 && !s.result; k++) step(s, 1 / 60);
  ok('hornets reaching the hive lose the level', s.result === 'lose' && starsFor(s) === 0);
}

// level set
ok(`at least 30 levels (${LEVEL_COUNT})`, LEVEL_COUNT >= 30);
ok('boss every 5th level', LEVELS.every((l) => !!l.boss === (l.n % 5 === 0)) && LEVELS.filter((l) => l.boss).length === 7);
ok('a new mechanic every few levels with a hint', MECHANICS.length >= 8 && MECHANICS.every((m, i) => !i || m.n - MECHANICS[i - 1].n <= 5) && MECHANICS.every((m) => LEVELS[m.n - 1].intro?.key === m.key && m.hint.length > 20));
ok('HP ramps smoothly upward', (() => { const hp = LEVELS.map((l) => l.nestHp || l.boss.hp); const avg = (a, b) => hp.slice(a, b).reduce((x, y) => x + y, 0) / (b - a); return avg(0, 7) < avg(7, 14) && avg(7, 14) < avg(14, 21) && avg(14, 21) < avg(21, 28) && avg(21, 28) < avg(28, 35); })());
ok('every level has a gate path with at least ×2 (no all-trap lanes)', LEVELS.every((l) => l.gates.some((g) => g.op === 'mul' || g.op === 'add')));

// every level beatable by the simple bot with no upgrades
const results = [];
for (const lv of LEVELS) {
  const s = createSim(lv);
  let k = 0;
  while (!s.result) { if (k++ % 15 === 0) botTick(s); step(s, 1 / 60); }
  results.push({ n: lv.n, r: s.result, t: +s.t.toFixed(1), stars: starsFor(s), hive: s.hive.hp, peak: s.stats.peak });
}
const lost = results.filter((r) => r.r !== 'win');
ok('every level is beatable by the simple bot (no upgrades)', lost.length === 0, lost.length ? JSON.stringify(lost) : `wins ${results.length}/${results.length}, times ${results.map((r) => r.t).join(' ')}`);
console.log('stars', results.map((r) => r.stars).join(''), 'peaks', results.map((r) => r.peak).join(' '));
console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
void LAUNCH_Z;
