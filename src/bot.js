// A simple strategy bot: aim where the product of gate values along the straight flight path is highest.
import { HALF, UNIT_SPEED, LAUNCH_Z, gateX, gateOp, sawPos, mult, counterOf, NONE, launchChampion } from './sim.js';

function dominantEnemy(s) {
  if (s.boss && s.boss.e) return s.boss.e;
  const c = [0, 0, 0, 0];
  for (const e of s.enemies) c[e.e]++;
  if (c[1] + c[2] + c[3] === 0) return s.level.enemy.elems.find((e) => e) || NONE;
  return c.indexOf(Math.max(c[1], c[2], c[3]), 1);
}

export function botAim(s) {
  const dom = dominantEnemy(s);
  const gates = s.gates.filter((g) => !g.broken).sort((a, b) => a.z - b.z);
  let best = s.aimX, bestV = -1e9;
  for (let x = -HALF + 0.5; x <= HALF - 0.5 + 1e-6; x += 0.2) {
    let v = 0, e = NONE;
    for (const g of gates) {
      const tc = s.t + (g.z - LAUNCH_Z) / UNIT_SPEED;
      const gx = gateX(g, tc);
      if (Math.abs(x - gx) > g.w / 2 - 0.35) continue;
      const op = gateOp(g, tc);
      if (op.op === 'add') v += Math.log(1 + op.n);
      else if (op.op === 'mul') v += Math.log(op.n);
      else if (op.op === 'div') v -= Math.log(op.n) + 0.2;
      else if (op.op === 'sub') v -= 0.9;
      else if (op.op === 'elem') e = op.e;
    }
    if (dom) v += Math.log(mult(e, dom)) * 1.2;
    for (const w of s.walls) if (w.hp > 0 && Math.abs(x - w.x) <= w.w / 2 && w.w < 9) v -= 0.4;
    for (const sw of s.saws) {
      const tc = s.t + (sw.z - LAUNCH_Z) / UNIT_SPEED, p = sawPos(sw, tc);
      if (Math.abs(p.x - x) < sw.r + 0.6) v -= 2.5;
    }
    if (s.bosses) {
      for (const B of s.bosses) {
        const S = B.slam; if (B.dead || !S) continue;
        if (S.kind === 'line') { if (Math.abs(x - (S.gapX || 0)) > (S.gapW || 3) / 2 - 0.4) v -= 4.2; }
        else if (Math.abs(x - S.x) < B.radius + 0.5) v -= 5;
      }
    }
    v -= Math.abs(x - s.aimX) * 0.004;
    if (v > bestV) { bestV = v; best = x; }
  }
  return best;
}

export function botTick(s) {
  s.aimX = botAim(s);
  if (s.champOn && s.champ >= s.champNeed) launchChampion(s);
  void counterOf;
}
