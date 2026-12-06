// Honey Rush: pure, deterministic crowd simulation. No rendering; used by the game, the bot and the tests.
export const HALF = 5;          // lane spans x in [-5, 5]
export const L = 64;            // lane length (z from 0 to L)
export const UNIT_SPEED = 10;
export const CHAMP_SPEED = 6.5;
export const MAX_UNITS = 900;
export const LAUNCH_Z = 1.4;
export const NONE = 0, EMBER = 1, FROST = 2, BLOOM = 3;
export const ELEM_NAMES = ['Honey', 'Ember', 'Frost', 'Bloom'];

// Ember burns Bloom, Bloom drinks Frost, Frost douses Ember.
export function mult(a, b) {
  if (!a || !b || a === b) return 1;
  if ((a === EMBER && b === BLOOM) || (a === BLOOM && b === FROST) || (a === FROST && b === EMBER)) return 2;
  return 0.5;
}
export const counterOf = (e) => (e === EMBER ? FROST : e === FROST ? BLOOM : e === BLOOM ? EMBER : NONE);

export function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Apply a gate op to a count (used by tests and the bot to reason about gate math).
export function applyOp(count, op, n) {
  switch (op) {
    case 'add': return count + n * count; // every bee that passes gains n friends
    case 'mul': return count * n;
    case 'div': return Math.floor(count / n);
    case 'sub': return Math.max(0, count - n);
    default: return count;
  }
}
export function gateLabel(g) {
  if (g.op === 'add') return `+${g.n}`;
  if (g.op === 'mul') return `×${g.n}`;
  if (g.op === 'div') return `÷${g.n}`;
  if (g.op === 'sub') return `−${g.n}`;
  if (g.op === 'elem') return ELEM_NAMES[g.e];
  return '';
}
export const isTrap = (g) => g.op === 'div' || g.op === 'sub';

export function gateX(g, t) {
  if (!g.move) return g.x;
  const x = g.x + Math.sin(t * g.move.speed + (g.move.phase || 0)) * g.move.amp;
  return Math.max(-HALF + g.w / 2, Math.min(HALF - g.w / 2, x));
}
export function gateOp(g, t) {
  if (!g.flip) return g;
  const ph = Math.floor((t + (g.flip.offset || 0)) / g.flip.period) % 2;
  return ph ? g.flip.b : g.flip.a;
}
export function sawPos(sw, t) {
  return { x: sw.x + (sw.amp ? Math.sin(t * sw.speed + (sw.phase || 0)) * sw.amp : 0), z: sw.z };
}

export function createSim(level, opts = {}) {
  const up = Object.assign({ fire: 0, start: 0, champ: 0 }, opts.upgrades || {});
  const s = {
    t: 0, level, rng: mulberry32(level.seed || level.n * 7919 + 13), aimX: 0, firing: true,
    units: [], enemies: [],
    gates: level.gates.map((g, i) => ({ ...g, id: i, left: g.op === 'sub' ? g.n : 0, cnt: 0, broken: false })),
    walls: level.walls.map((w) => ({ ...w, maxhp: w.hp })),
    saws: level.saws.map((w) => ({ ...w })),
    nest: level.boss ? null : { z: L - 1.5, hp: level.nestHp, maxhp: level.nestHp },
    bosses: [], boss: null, bossSeq: 0, bossMax: 0,
    hive: { hp: level.hiveHp, max: level.hiveHp },
    fireEvery: 0.22 * Math.pow(0.92, up.fire), fireT: 0,
    champ: 0, champNeed: Math.max(40, Math.round((level.champNeed || 80) * Math.pow(0.94, up.champ))), champOn: !!level.champ, champCD: 0,
    spawnT: level.enemy.delay, spawnIdx: 0,
    result: null, stats: { fired: 0, kills: 0, peak: 0, champs: 0 },
    events: opts.events ? [] : null,
  };
  if (level.bosses) {
    level.bosses.forEach((sp, i) => s.bosses.push(mkBoss(s, sp, i, level.bosses.length)));
    s.boss = s.bosses[0]; s.bossMax = bossBar(s).max;
  }
  const startN = (level.startUnits || 0) + up.start * 4;
  for (let i = 0; i < startN; i++) spawnUnit(s, (s.rng() - 0.5) * 2.4, LAUNCH_Z + s.rng() * 2.5, NONE, (s.rng() - 0.5) * 1.5);
  return s;
}

// ---- bosses: single, multi, splitting, breeding, phased ----
export function mkBoss(s, sp, i, cnt, over = {}) {
  const size = over.size || sp.size || 1;
  const B = {
    id: s.bossSeq++, kind: sp.kind, spec: sp, bias: sp.bias || 0, x: Math.max(-3, Math.min(3, sp.bias || 0)), z: L - 7 - (cnt > 1 ? (i % 2) * 1.5 : 0),
    size, r: 1.9 * Math.pow(size, 0.7), hp: sp.hp, maxhp: sp.hp, e: sp.e || NONE, speed: sp.speed, atkEvery: sp.atkEvery, atkT: sp.atkEvery * (0.8 + 0.3 * i),
    slam: null, radius: sp.radius || 3, tele: sp.tele || 0.95, twin: !!sp.twin, atkN: 0, tier: sp.tier || 1, phase: 0, shield: 0,
    splitLeft: sp.split ? sp.split.depth : 0, split: sp.split || null, breed: sp.breed || null, breedT: sp.breed ? sp.breed.every * 0.7 : 0, spawnN: 0,
    bound: false, dead: false, gen: 0, ...over,
  };
  return B;
}
const potential = (B) => { if (!B.split || B.splitLeft <= 0) return 0; let p = 0, w = 1; for (let k = 1; k <= B.splitLeft; k++) { w *= B.split.n * B.split.frac; p += w * B.maxhp; } return p; };
export function bossBar(s) {
  let hp = 0, max = s.bossMax;
  for (const B of s.bosses) if (!B.dead && !B.bound) hp += B.hp + potential(B);
  if (!s.bossMax) max = hp;
  return { hp, max: max || 1 };
}
export const leadBoss = (s) => s.bosses.find((b) => !b.dead && !b.bound) || null;
function summon(s, B, n) {
  for (let k = 0; k < n; k++) {
    const big = k % 3 === 2, en = s.level.enemy, hp = (big ? en.bigHp : en.hp) * (B.e ? 1.5 : 1);
    s.enemies.push({ x: Math.max(-HALF + 0.6, Math.min(HALF - 0.6, B.x + (s.rng() - 0.5) * 6)), z: B.z - 1.5 + s.rng() * 2, e: B.e, hp, maxhp: hp, big, dead: false, ph: s.rng() * 6 });
  }
  ev(s, { type: 'summon', x: B.x, z: B.z, id: B.id });
}
function killBound(s) {
  for (const b of s.bosses) if (b.bound && !b.dead) { b.dead = true; b.hp = 0; ev(s, { type: 'bossDie', id: b.id, x: b.x, z: b.z, size: b.size, bound: true }); }
  for (const en of s.enemies) if (en.egg && !en.dead) { en.dead = true; ev(s, { type: 'kill', x: en.x, z: en.z, e: en.e, big: false, m: 1, egg: true }); }
}
function bossDie(s, B) {
  B.dead = true; B.hp = 0;
  ev(s, { type: 'bossDie', id: B.id, x: B.x, z: B.z, size: B.size, kind: B.kind, bound: B.bound });
  if (B.bound) return;
  if (B.split && B.splitLeft > 0 && s.bosses.filter((b) => !b.dead).length < 9) {
    const kids = [], sp = B.split;
    for (let k = 0; k < sp.n; k++) {
      const bias = (k - (sp.n - 1) / 2) * 2.0;
      const c = mkBoss(s, { ...B.spec, hp: Math.max(40, Math.round(B.maxhp * sp.frac)), speed: B.speed * 1.07, atkEvery: Math.max(1.4, B.atkEvery * 0.9), bias }, 0, 1, {
        size: B.size * sp.shrink, hp: Math.max(40, Math.round(B.maxhp * sp.frac)), maxhp: Math.max(40, Math.round(B.maxhp * sp.frac)), x: Math.max(-3.2, Math.min(3.2, B.x + bias * 0.6)), z: B.z, gen: B.gen + 1, splitLeft: B.splitLeft - 1, split: sp,
        radius: B.radius * 0.9, atkT: 1.6 + k * 0.5, shield: 0.8, speed: B.speed * 1.07, atkEvery: Math.max(1.4, B.atkEvery * 0.9), bias,
      });
      s.bosses.push(c); kids.push(c.id);
    }
    ev(s, { type: 'bossSplit', id: B.id, x: B.x, z: B.z, kids, size: B.size });
  }
  if (B.breed) killBound(s);
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function bossStep(s, dt) {
  const rng = s.rng, lead = s.bosses.filter((b) => !b.dead && !b.bound), many = lead.length > 1;
  const alive = s.bosses.filter((b) => !b.dead);
  for (const B of alive) {
    B.z = Math.max(B.bound ? 1.5 : 20, B.z - B.speed * dt * (B.shield > 0 ? 0.35 : 1));
    B.shield = Math.max(0, B.shield - dt);
    let sx = 0, cnt = 0;
    for (const u of s.units) if (!u.dead && u.z > B.z - 10 && u.z < B.z) { sx += u.x; cnt++; }
    const tx = cnt ? sx / cnt : s.aimX;
    const want = clampN(many ? tx * 0.8 + B.bias * 0.35 : tx + B.bias * 0.4, -HALF + 1.8, HALF - 1.8);
    B.x += clampN(want - B.x, -1.2 * dt, 1.2 * dt);
    const sp = B.spec;
    if (sp.phases && B.phase < sp.phases.length && B.hp <= B.maxhp * sp.phases[B.phase]) {
      B.phase++; B.shield = 1.5; B.atkT = 1.6; B.speed *= 1.18; B.atkEvery *= 0.84; B.slam = null;
      ev(s, { type: 'bossPhase', id: B.id, phase: B.phase, x: B.x, z: B.z });
      if (sp.summon) summon(s, B, sp.summon + B.phase * 2);
    }
    if (B.slam) {
      B.slam.t -= dt;
      if (B.slam.t <= 0) {
        const S = B.slam; let killed = 0;
        for (const u of s.units) {
          if (u.dead) continue;
          let hit;
          if (S.kind === 'line') hit = Math.abs(u.z - S.z) < 1.5 && Math.abs(u.x - S.gapX) > S.gapW / 2;
          else { const dx = u.x - S.x, dz = u.z - S.z; hit = dx * dx + dz * dz < B.radius * B.radius; }
          if (hit) { if (u.champ) { u.hp -= 12; if (u.hp <= 0) u.dead = true; } else { u.dead = true; killed++; } }
        }
        ev(s, { type: 'slam', id: B.id, x: S.x, z: S.z, killed, kind: S.kind, gapX: S.gapX, gapW: S.gapW, r: B.radius });
        B.slam = null;
      }
    } else {
      B.atkT -= dt;
      if (B.atkT <= 0) {
        B.atkN++;
        const plan = B.kind === 'giant' ? (B.phase === 0 ? ['slam'] : B.phase === 1 ? ['slam', 'line', 'summon'] : ['slam', 'line', 'slam', 'summon']) : ['slam'];
        const a = plan[B.atkN % plan.length];
        if (a === 'summon') { summon(s, B, (sp.summon || 3) + B.phase); B.atkT = 1.2; }
        else {
          const busy = s.bosses.filter((b) => !b.dead && b.slam).length;
          if (busy >= 2) { B.atkT = 0.35; B.atkN--; }
          else {
            B.atkT = B.twin && B.atkN % 2 === 1 ? 0.7 : B.atkEvery;
            if (a === 'line') { const gx = clampN(tx + (rng() - 0.5) * 3, -HALF + 2, HALF - 2); B.slam = { kind: 'line', x: 0, z: Math.max(6, B.z - 6), gapX: gx, gapW: 3.6, t: B.tele * 1.25, T: B.tele * 1.25 }; }
            else B.slam = { kind: 'circle', x: clampN(tx, -HALF + 1, HALF - 1), z: Math.max(3, B.z - 5.5), t: B.tele, T: B.tele };
            ev(s, { type: 'slamWarn', id: B.id, x: B.slam.x, z: B.slam.z, kind: B.slam.kind, gapX: B.slam.gapX, gapW: B.slam.gapW, r: B.radius, T: B.slam.T });
          }
        }
      }
    }
    if (B.breed) {
      const br = B.breed; B.breedT -= dt;
      if (B.breedT <= 0) {
        B.breedT = br.every * Math.max(0.55, B.hp / B.maxhp * 0.5 + 0.5); B.spawnN++;
        const bound = s.bosses.filter((b) => b.bound && !b.dead).length;
        if (B.spawnN % br.spawnlingEvery === 0 && bound < br.maxSpawnlings) {
          const c = mkBoss(s, { kind: 'spawnling', hp: br.spawnlingHp, size: 0.55, e: B.e, speed: Math.max(0.7, B.speed * 2.4), atkEvery: 3.2, tele: B.tele, radius: 2.2, tier: B.tier }, 0, 1, { bound: true, x: B.x, z: B.z - 1, bias: (rng() - 0.5) * 4, shield: 0.8, atkT: 2.5 });
          s.bosses.push(c); ev(s, { type: 'bossSpawn', id: c.id, x: c.x, z: c.z });
        } else {
          for (let k = 0; k < br.brood; k++) s.enemies.push({ x: clampN(B.x + (rng() - 0.5) * 5, -HALF + 0.6, HALF - 0.6), z: B.z - 1.5 - rng() * 1.5, e: B.e, hp: br.eggHp, maxhp: br.eggHp, big: false, egg: true, age: 0, hatchAfter: br.hatchAfter * (0.8 + rng() * 0.4), hatch: br.hatch, dead: false, ph: rng() * 6 });
          ev(s, { type: 'egg', x: B.x, z: B.z, id: B.id });
        }
      }
    }
    if (B.z <= 1.6) { if (B.bound) { B.dead = true; s.hive.hp -= 3; ev(s, { type: 'hiveHit', x: B.x }); ev(s, { type: 'bossDie', id: B.id, x: B.x, z: B.z, size: B.size, bound: true }); } else s.hive.hp = 0; }
  }
  // bees vs bosses
  for (const u of s.units) {
    if (u.dead) continue;
    for (const B of alive) {
      if (B.dead || B.shield > 0) continue;
      const dx = u.x - B.x, dz = u.z - B.z, rr = B.r + (u.champ ? 0.9 : 0.3);
      if (dx * dx + dz * dz > rr * rr) continue;
      const m = mult(u.e, B.e), dmg = (u.champ ? 30 : u.pow) * m, dealt = Math.min(B.hp, dmg);
      if (!B.bound) s.bossDealt = (s.bossDealt || 0) + dealt;
      chargeChamp(s, dealt * 0.03);
      B.hp -= dealt; u.dead = true;
      ev(s, { type: 'bossHit', id: B.id, x: u.x, z: u.z, m, champ: u.champ });
      if (B.hp <= 0) bossDie(s, B);
      break;
    }
  }
  s.boss = lead[0] || leadBoss(s) || s.bosses[0];
}

function ev(s, e) { if (s.events && s.events.length < 400) s.events.push(e); }

export function spawnUnit(s, x, z, e, vx = 0, mask = 0) {
  if (s.units.length >= MAX_UNITS) return null;
  const u = { x, z, e, vx, mask, pow: 1, hp: 1, champ: false, dead: false, id: s.stats.fired++ };
  s.units.push(u);
  return u;
}

function chargeChamp(s, amt) {
  if (!s.champOn || s.result || amt <= 0) return;
  s.champ = Math.min(s.champNeed, s.champ + amt);
}
export function launchChampion(s) {
  if (!s.champOn || s.champ < s.champNeed || s.result || s.champCD > 0) return false;
  s.champ = 0;
  s.champCD = 10;
  const u = spawnUnit(s, s.aimX, LAUNCH_Z, NONE);
  if (!u) { s.champ = s.champNeed; s.champCD = 0; return false; }
  u.champ = true; u.hp = 30; u.pow = 3;
  s.stats.champs++;
  ev(s, { type: 'champ', x: u.x, z: u.z });
  return true;
}

function enemySpec(s) {
  const en = s.level.enemy, i = s.spawnIdx++;
  const e = en.elems[i % en.elems.length];
  const big = en.bigEvery && i > 0 && i % en.bigEvery === 0;
  return { e, big };
}

export function step(s, dt) {
  if (s.result) return;
  s.t += dt;
  if (s.champCD > 0) s.champCD = Math.max(0, s.champCD - dt);
  const lv = s.level, rng = s.rng;

  // 1. launcher auto-fire
  if (s.firing) {
    s.fireT -= dt;
    while (s.fireT <= 0) { spawnUnit(s, s.aimX + (rng() - 0.5) * 0.3, LAUNCH_Z, NONE, 0); s.fireT += s.fireEvery; ev(s, { type: 'fire' }); }
  } else s.fireT = Math.min(s.fireT, 0.02);

  // 2. enemy waves from the nest (or from behind the boss)
  const lb = s.nest ? null : leadBoss(s);
  const src = s.nest ? s.nest.hp > 0 : !!lb;
  if (src) {
    s.spawnT -= dt;
    if (s.spawnT <= 0) {
      const en = lv.enemy;
      const ramp = Math.max(0.55, 1 - s.t / 140);
      s.spawnT = en.every * ramp;
      const z0 = lb ? lb.z - 1 : L - 3;
      for (let k = 0; k < en.burst; k++) {
        const sp = enemySpec(s);
        const hp = sp.big ? en.bigHp * (sp.e ? 1.5 : 1) : en.hp * (sp.e ? 1.5 : 1);
        s.enemies.push({ x: (rng() - 0.5) * 2 * (HALF - 0.6), z: z0 + rng() * 2, e: sp.e, hp, maxhp: hp, big: sp.big, dead: false, ph: rng() * 6 });
      }
    }
  }

  // 3. move units, gates, walls, saws
  const sawsNow = s.saws.map((w) => ({ ...sawPos(w, s.t), r: w.r }));
  const n0 = s.units.length;
  for (let i = 0; i < n0; i++) {
    const u = s.units[i];
    if (u.dead) continue;
    const pz = u.z;
    u.z += (u.champ ? CHAMP_SPEED : UNIT_SPEED) * dt;
    u.x += u.vx * dt; u.vx *= Math.exp(-dt * 3.5);
    const lim = HALF - (u.champ ? 0.7 : 0.3);
    if (u.x < -lim) { u.x = -lim; u.vx = Math.abs(u.vx) * 0.3; } else if (u.x > lim) { u.x = lim; u.vx = -Math.abs(u.vx) * 0.3; }
    for (const g of s.gates) {
      if (g.broken || pz >= g.z || u.z < g.z || (u.mask & (1 << g.id))) continue;
      const gx = gateX(g, s.t);
      if (Math.abs(u.x - gx) > g.w / 2) continue;
      u.mask |= 1 << g.id;
      const op = gateOp(g, s.t);
      if (op.op === 'elem') { u.e = op.e; ev(s, { type: 'gate', g: g.id }); continue; }
      if (u.champ) continue; // the Royal Bee ignores math gates
      if (op.op === 'add' || op.op === 'mul') {
        const extra = op.op === 'add' ? op.n : op.n - 1;
        for (let k = 0; k < extra; k++) {
          const c = spawnUnit(s, u.x + (rng() - 0.5) * 0.5, u.z - rng() * 0.6, u.e, (rng() - 0.5) * 3.2, u.mask);
          if (!c) break;
        }
        ev(s, { type: 'gate', g: g.id, good: true });
      } else if (op.op === 'div') {
        g.cnt++;
        if (g.cnt % op.n !== 0) { u.dead = true; ev(s, { type: 'trap', x: u.x, z: u.z, g: g.id }); }
      } else if (op.op === 'sub') {
        if (g.left > 0) { g.left--; u.dead = true; ev(s, { type: 'trap', x: u.x, z: u.z, g: g.id }); if (g.left === 0) { g.broken = true; ev(s, { type: 'gateBreak', g: g.id }); } }
      }
      if (u.dead) break;
    }
    if (u.dead) continue;
    for (const w of s.walls) {
      if (w.hp <= 0 || pz >= w.z || u.z < w.z || Math.abs(u.x - w.x) > w.w / 2) continue;
      if (u.champ) { w.hp = Math.max(0, w.hp - 25); u.hp -= 6; }
      else { w.hp -= u.pow; u.dead = true; u.z = w.z; }
      ev(s, { type: 'wallHit', x: u.x, z: w.z });
      if (w.hp <= 0) ev(s, { type: 'wallBreak', x: w.x, z: w.z });
      if (!u.champ || u.hp <= 0) { u.dead = true; break; }
    }
    if (u.dead) continue;
    if (!u.champ) for (const sw of sawsNow) {
      const dx = u.x - sw.x, dz = u.z - sw.z;
      if (dx * dx + dz * dz < (sw.r + 0.22) * (sw.r + 0.22)) { u.dead = true; ev(s, { type: 'saw', x: u.x, z: u.z }); break; }
    }
  }

  // 4. move enemies; they fly over gates and walls and dive toward the bees ahead of them
  const ub = new Float32Array(Math.ceil(L / 2) + 4 * 2), uc = new Float32Array(ub.length);
  for (const u of s.units) { if (u.dead) continue; const k = Math.max(0, Math.min(ub.length - 1, Math.floor(u.z / 2))); ub[k] += u.x; uc[k]++; }
  for (const en of s.enemies) {
    if (en.dead) continue;
    en.z -= (en.egg ? lv.enemy.speed * 0.3 : en.big ? lv.enemy.speed * 0.7 : lv.enemy.speed) * dt;
    en.ph += dt * 3; en.x += Math.sin(en.ph) * 0.6 * dt;
    if (en.egg) {
      en.age += dt;
      if (en.age >= en.hatchAfter) { en.dead = true; for (let k = 0; k < en.hatch; k++) s.enemies.push({ x: clampN(en.x + (rng() - 0.5) * 1.6, -HALF + 0.6, HALF - 0.6), z: en.z - rng(), e: en.e, hp: lv.enemy.hp * (en.e ? 1.5 : 1), maxhp: lv.enemy.hp * (en.e ? 1.5 : 1), big: false, dead: false, ph: rng() * 6 }); ev(s, { type: 'hatch', x: en.x, z: en.z }); }
      if (en.z <= 0.9) { en.dead = true; s.hive.hp -= 1; ev(s, { type: 'hiveHit', x: en.x }); }
      continue;
    }
    let sx = 0, c = 0;
    const k1 = Math.floor(en.z / 2);
    for (let k = Math.max(0, k1 - 5); k <= k1 && k < ub.length; k++) { sx += ub[k]; c += uc[k]; }
    if (c > 0) { const tx = sx / c, d = tx - en.x; en.x += Math.sign(d) * Math.min(Math.abs(d), 2.4 * dt); }
    if (en.z <= 0.9) { en.dead = true; s.hive.hp -= en.big ? 3 : 1; ev(s, { type: 'hiveHit', x: en.x }); }
  }

  // 5. bees vs hornets (bucketed by z)
  const buckets = new Map();
  for (const en of s.enemies) { if (en.dead) continue; const k = Math.floor(en.z); let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(en); }
  for (const u of s.units) {
    if (u.dead) continue;
    const k = Math.floor(u.z);
    const ru = u.champ ? 0.9 : 0.3;
    outer: for (let dk = -1; dk <= 1; dk++) {
      const b = buckets.get(k + dk); if (!b) continue;
      for (const en of b) {
        if (en.dead) continue;
        const re = en.big ? 0.75 : 0.38, dx = u.x - en.x, dz = u.z - en.z, rr = ru + re;
        if (dx * dx + dz * dz > rr * rr) continue;
        const m = mult(u.e, en.e);
        const dealt = Math.min(en.hp, u.pow * m);
        en.hp -= dealt;
        if (u.champ) u.hp -= en.big ? 4 : 1; else u.dead = true;
        chargeChamp(s, dealt * 0.3 + (en.hp <= 0 ? (en.big ? 2 : 0.6) : 0));
        if (en.hp <= 0) { en.dead = true; s.stats.kills++; ev(s, { type: 'kill', x: en.x, z: en.z, e: en.e, big: en.big, m }); }
        else ev(s, { type: 'hit', x: en.x, z: en.z, e: u.e, m });
        if (u.champ && u.hp <= 0) u.dead = true;
        if (u.dead) break outer;
      }
    }
  }

  // 6. bosses
  if (s.bosses.length) bossStep(s, dt);

  // 7. nest
  const N = s.nest;
  if (N && N.hp > 0) {
    for (const u of s.units) {
      if (u.dead || u.z < N.z - 1.2) continue;
      N.hp -= u.champ ? 30 : u.pow;
      u.dead = true;
      ev(s, { type: 'nestHit', x: u.x, champ: u.champ });
    }
  }
  for (const u of s.units) if (!u.dead && u.z > L + 2) u.dead = true;

  // 8. compact
  if (s.units.some((u) => u.dead)) s.units = s.units.filter((u) => !u.dead);
  if (s.enemies.some((e) => e.dead)) s.enemies = s.enemies.filter((e) => !e.dead);
  s.stats.peak = Math.max(s.stats.peak, s.units.length);

  // 9. result
  if ((N && N.hp <= 0) || (s.bosses.length && s.bosses.every((b) => b.dead || b.bound) && s.bosses.some((b) => !b.bound))) {
    if (N) N.hp = 0;
    killBound(s);
    s.result = 'win';
    for (const en of s.enemies) ev(s, { type: 'kill', x: en.x, z: en.z, e: en.e, big: en.big, m: 1 });
    s.enemies = [];
  } else if (s.hive.hp <= 0) { s.hive.hp = 0; s.result = 'lose'; }
  else if (s.t >= lv.timeLimit) s.result = 'lose';
}

export function starsFor(s) {
  if (s.result !== 'win') return 0;
  let st = 1;
  if (s.hive.hp >= s.hive.max * 0.7) st++;
  if (s.hive.hp >= s.hive.max * 0.9 && s.t <= (s.level.target || s.level.par)) st++;
  return st;
}
export function coinsFor(s) {
  const st = starsFor(s);
  if (s.result === 'win') return 12 + s.level.n * 2 + st * 8 + (s.level.boss ? (s.level.big ? 80 : 25) : 0);
  const bb = s.nest ? null : bossBar(s), prog = s.nest ? 1 - s.nest.hp / s.nest.maxhp : 1 - bb.hp / bb.max;
  return 3 + Math.round(prog * 8);
}
