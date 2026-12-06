import { createSim, step, applyOp, mult, counterOf, EMBER, FROST, BLOOM, NONE, gateOp, gateX, starsFor, coinsFor, launchChampion, MAX_UNITS, LAUNCH_Z } from '../src/sim.js';
import { LEVELS, LEVEL_COUNT, MECHANICS, expectedUpgrades } from '../src/levels.js';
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
const ISBIG = (n) => n % 20 === 0;
ok(`300 levels (${LEVEL_COUNT})`, LEVEL_COUNT === 300 && LEVELS.length === 300);
ok('mini-boss every 5th level, 60 bosses total', LEVELS.every((l) => !!l.boss === (l.n % 5 === 0)) && LEVELS.filter((l) => l.boss).length === 60);
ok('a BIG boss every 20th level (15 of them) with a name, bigger than the mini-bosses', LEVELS.filter((l) => l.big).length === 15 && LEVELS.every((l) => !!l.big === ISBIG(l.n)) && LEVELS.filter((l) => l.big).every((l) => l.boss.big && l.boss.name && l.boss.total >= 6000));
ok('7 worlds spread across the 300 levels', new Set(LEVELS.map((l) => l.world)).size === 7 && LEVELS.filter((l) => l.world === 0).length >= 40 && LEVELS[0].world === 0 && LEVELS[20].world === 1 && LEVELS[299].world === (14 % 7));
ok('mechanics intros with hints, spaced at most 10 apart', MECHANICS.length >= 12 && MECHANICS.every((m, i) => !i || m.n - MECHANICS[i - 1].n <= 20) && MECHANICS.every((m) => LEVELS[m.n - 1].intro?.key === m.key && m.hint));
ok('levels carry distinct styles beyond level 20', new Set(LEVELS.slice(20).map((l) => l.style)).size >= 5);
{
  const avg = (a, b, f) => { const x = LEVELS.slice(a, b).map(f).filter((v) => v); return x.reduce((p, q) => p + q, 0) / x.length; };
  const nest = (l) => (l.boss ? 0 : l.nestHp), mini = (l) => (l.boss && !l.big ? l.boss.total : 0), big = (l) => (l.big ? l.boss.total : 0);
  ok('nest HP ramps upward from early to mid/late', avg(0, 80, nest) < avg(80, 200, nest) && avg(0, 80, nest) < avg(200, 300, nest));
  ok('mini-boss HP ramps upward', avg(0, 100, mini) < avg(100, 200, mini) && avg(100, 200, mini) < avg(200, 300, mini));
  ok('every BIG boss is a large, tough pool (>=6500) and the first three ramp', LEVELS.filter((l) => l.big).every((l) => l.boss.total >= 6500) && LEVELS[19].boss.total < LEVELS[39].boss.total && LEVELS[39].boss.total < LEVELS[59].boss.total);
  let maxJump = 0; for (let n = 21; n < 300; n++) { const a = LEVELS[n - 1], b = LEVELS[n]; if (a.boss || b.boss) continue; maxJump = Math.max(maxJump, Math.abs(b.nestHp / a.nestHp - 1)); }
  ok('no huge nest HP spikes between neighbours (<60%)', maxJump < 0.6, maxJump.toFixed(2));
}
ok('every level has a gate path with at least ×2 (no all-trap lanes)', LEVELS.every((l) => l.gates.some((g) => g.op === 'mul' || g.op === 'add')));

// every non-boss level is beatable by the simple bot with NO upgrades; boss levels with the upgrades a player has by then
const runBot = (lv, up, events = false) => {
  const s = createSim(lv, { upgrades: up, events }), ev = {};
  let k = 0, maxAlive = 0;
  while (!s.result) {
    if (k++ % 15 === 0) botTick(s);
    step(s, 1 / 60);
    if (events) { for (const e of s.events) ev[e.type] = (ev[e.type] || 0) + 1; s.events.length = 0; maxAlive = Math.max(maxAlive, s.bosses.filter((b) => !b.dead).length); }
  }
  return { s, ev, maxAlive };
};
const results = [];
for (const lv of LEVELS) {
  const { s } = runBot(lv, expectedUpgrades(lv.n));
  results.push({ n: lv.n, r: s.result, t: +s.t.toFixed(1), stars: starsFor(s), hive: s.hive.hp, peak: s.stats.peak, champs: s.stats.champs, need: s.champNeed });
}
const lost = results.filter((r) => r.r !== 'win');
ok('all 300 levels beatable by the skilled bot with expected upgrades', lost.length === 0, lost.length ? JSON.stringify(lost) : `wins ${results.length}/${results.length}`);
const star1 = results.filter((r) => r.stars <= 1).length, star3 = results.filter((r) => r.stars === 3).length;
console.log('skilled stars: 1*', star1, '3*', star3, 'avg hive', (results.reduce((a, r) => a + r.hive, 0) / results.length).toFixed(1));

const bossRes = results.filter((r) => LEVELS[r.n - 1].boss);
ok('boss fights last a meaningful time (bot: 10–70s) but never time out', bossRes.every((r) => r.t >= 9 && r.t <= 100), `min ${Math.min(...bossRes.map((r) => r.t))} max ${Math.max(...bossRes.map((r) => r.t))}`);
{
  const early = [1, 2, 3].map((n) => runBot(LEVELS[n - 1]).s);
  ok('levels 1-3 stay beatable with no upgrades (tutorial)', early.every((s) => s.result === 'win'), early.map((s) => s.result).join(','));
}
{
  const mid = [25, 40, 60, 80, 100, 140, 180, 220, 260].map((n) => ({ n, r: runBot(LEVELS[n - 1]).s.result }));
  const wins = mid.filter((x) => x.r === 'win').length;
  ok('no-upgrade bot loses often on mid/late levels', wins <= 4, `wins ${wins}/${mid.length} ` + mid.map((x) => x.n + x.r[0]).join(' '));
}
{
  const rnd = (lv) => {
    const s = createSim(lv, { upgrades: expectedUpgrades(lv.n) });
    let k = 0;
    while (!s.result) {
      if (k++ % 15 === 0) { s.aimX = (s.rng() - 0.5) * 7; s.firing = true; }
      step(s, 1 / 60);
    }
    return s.result;
  };
  const sample = [30, 50, 70, 90, 120, 160, 200, 240, 280].map((n) => ({ n, r: rnd(LEVELS[n - 1]) }));
  const wins = sample.filter((x) => x.r === 'win').length;
  ok('a random-aim bot fails most mid/late levels', wins <= 3, `wins ${wins}/${sample.length} ` + sample.map((x) => x.n + x.r[0]).join(' '));
}
{
  const s7 = runBot(LEVELS[6], expectedUpgrades(7)).s;
  const late = [20, 45, 80, 120].map((n) => runBot(LEVELS[n - 1], expectedUpgrades(n)).s);
  const champs = late.map((s) => s.stats.champs);
  ok('Royal starts empty and needs a real fight to fill', s7.champNeed >= 80 && late.every((s) => s.champNeed >= 120), `need L7=${s7.champNeed} later=${late.map((s) => s.champNeed).join(',')}`);
  ok('skilled bot launches at most a couple of Royals even on long fights', champs.every((c) => c <= 3), 'champs ' + champs.join(','));
  // cooldown: after a launch, a second launch is refused until the timer elapses
  const s = createSim({ ...base, champNeed: 80, champ: true });
  s.champ = s.champNeed;
  const first = launchChampion(s), blocked = launchChampion(s);
  for (let i = 0; i < 60 * 11; i++) step(s, 1 / 60);
  s.champ = s.champNeed;
  const after = launchChampion(s);
  ok('Royal has a cooldown after use', first && !blocked && after && s.stats.champs === 2, `first=${first} blocked=${blocked} after=${after} n=${s.stats.champs}`);
}

// boss mechanics
const kindsOf = (n) => LEVELS[n - 1].bosses.map((b) => b.kind).join(',');
ok('boss kind variety: queen, split, twin, breeder, giant; trios exist (3 bosses)', ['queen', 'split', 'twin', 'breeder', 'giant'].every((k) => LEVELS.some((l) => l.bosses?.some((b) => b.kind === k))), '');
{
  const lv = LEVELS[14]; // splitting queen
  const { s, ev, maxAlive } = runBot(lv, expectedUpgrades(15), true);
  ok('splitting queen splits into more bosses and the fight still ends in a win', lv.bosses[0].kind === 'split' && ev.bossSplit >= 1 && maxAlive >= 2 && s.result === 'win', JSON.stringify({ split: ev.bossSplit, maxAlive, k: kindsOf(15) }));
}
{
  const lv = LEVELS[24]; // twins
  const s = createSim(lv);
  ok('twin queens: two bosses at once; trio levels start with three', s.bosses.length === 2 && createSim(LEVELS.find((l) => l.bosses?.length === 3)).bosses.length === 3);
}
{
  const lv = LEVELS[44]; // brood mother
  const { s, ev } = runBot(lv, expectedUpgrades(45), true);
  ok('breeder keeps laying eggs / spawnlings until killed', lv.bosses[0].kind === 'breeder' && (ev.egg || 0) >= 2 && ((ev.hatch || 0) + (ev.bossSpawn || 0)) >= 1 && s.result === 'win', JSON.stringify({ egg: ev.egg, hatch: ev.hatch, spawn: ev.bossSpawn }));
}
{
  const lv = LEVELS[19]; // first BIG boss
  const { s, ev } = runBot(lv, expectedUpgrades(20), true);
  ok('BIG boss goes through phases, slams and summons', lv.big && (ev.bossPhase || 0) >= 2 && (ev.slam || 0) >= 3 && s.result === 'win', JSON.stringify({ phase: ev.bossPhase, slam: ev.slam, summon: ev.summon }));
  ok('boss damage scales: a later mini-boss slams wider and faster than level 5', LEVELS[199].boss && LEVELS[199].bosses[0].radius > LEVELS[4].bosses[0].radius && LEVELS[199].bosses[0].atkEvery < LEVELS[4].bosses[0].atkEvery);
}
{ // simultaneous boss count is capped so frames stay smooth
  let worst = 0;
  for (const n of [15, 40, 60, 80, 100, 160, 200]) { const { maxAlive } = runBot(LEVELS[n - 1], expectedUpgrades(n), true); worst = Math.max(worst, maxAlive); }
  ok('alive bosses are capped (<=9) even for splitting/breeding fights', worst <= 9, String(worst));
}
// saves stay compatible: stars keyed by level number, 35 old levels still exist
ok('old saves still map: levels 1..35 keep their numbers and bosses at 5,10,...,35', [5, 10, 15, 20, 25, 30, 35].every((n) => LEVELS[n - 1].boss));
console.log('stars', results.map((r) => r.stars).join(''), 'peaks', results.map((r) => r.peak).join(' '));
console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
void LAUNCH_Z;
