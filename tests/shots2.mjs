// v2 screenshot pass: map + worlds + bosses. usage: node tests/shots2.mjs [url] [outdir] [mode]
import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] || 'http://localhost:4194/', out = process.argv[3] || '/workspace/honey-rush-shots/v2', only = process.argv[4] || 'all';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(url); await p.waitForFunction(() => window.__hr && document.querySelector('#menu.on'));
const stars = {}; for (let i = 1; i < 87; i++) stars[i] = 1 + (i % 3);
await p.evaluate((stars) => { localStorage.clear(); window.__hr.setSave({ unlocked: 87, stars, coins: 2400, seen: ['basic','trap','boss','move','champ','elem','wall','saw','flip','split','big','twins','breeder'] }); }, stars);
const shot = (n) => p.screenshot({ path: `${out}/${n}.png` });
if (only === 'all' || only === 'map') {
  await p.click('#mMap', { force: true }); await p.waitForTimeout(6500); await shot("map-current");
  for (const [name, y] of [['map-top', 0], ['map-mid', 14000]]) { await p.evaluate((y) => { document.querySelector('#mapScroll').scrollTop = y; }, y); await p.waitForTimeout(1200); await shot(name); }
  await p.click('#mapBack', { force: true }); await p.waitForTimeout(600);
}
const run = async (name, n, ff, opt = {}) => {
  await p.evaluate((n) => window.__hr.startLevel(n), n);
  await p.waitForTimeout(opt.wait || 3800);
  await p.evaluate((ff) => { window.__hr.setBot(true); window.__hr.fastForward(ff); }, ff);
  if (opt.until) { for (let i = 0; i < 40; i++) { const ok = await p.evaluate(opt.until); if (ok) break; await p.evaluate(() => window.__hr.fastForward(1.5)); } }
  await p.waitForTimeout(opt.after || 1100);
  await shot(name);
  console.log(name, JSON.stringify(await p.evaluate(() => ({ ...window.__hr.state(), fps: window.__hr.fps() }))));
  await p.evaluate(() => window.__hr.setBot(false));
};
const W = { meadow: 3, forest: 23, desert: 43, snow: 63, lava: 83, night: 103, royal: 123 };
if (only === 'worlds' || only === 'all') for (const [k, n] of Object.entries(W)) await run(`world-${k}-L${n}`, n, 14);
if (only === 'bosses' || only === 'all') {
  await run('boss-mini-L10', 10, 8);
  await run('boss-big-L20', 20, 12, { wait: 6500 });
  await run('boss-split-L15', 15, 6, { until: '() => window.__hr.state().bosses >= 3' });
  await run('boss-twins-L25', 25, 5);
  await run('boss-breeder-L45', 45, 6);
  await run('boss-big-trio-L80', 80, 10, { wait: 6500 });
}
console.log(errs.length ? errs : 'no errors'); await b.close();
