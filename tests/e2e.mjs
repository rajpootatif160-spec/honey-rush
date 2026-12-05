// E2E: plays level 1 to a win with real pointer hold+drag, checks console errors, takes screenshots.
// usage: node tests/e2e.mjs [url] [outDir]
import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] || 'http://localhost:4194/';
const out = process.argv[3] || '/workspace/honey-rush-shots/dev';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: false });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
const wait = (ms) => page.waitForTimeout(ms);
const st = () => page.evaluate(() => window.__hr.state());

await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__hr && document.querySelector('#menu.on'));
await wait(2500);
await shot('01-menu');
await page.click('#mMap', { force: true }); await wait(2500); await shot('02-map');
const mapOk = await page.evaluate(() => document.querySelectorAll('#mapInner .node').length > 0 && document.querySelectorAll('#mapInner .node').length < 120);
console.log('map nodes mounted (virtualised, <120 of 300):', mapOk);
await page.click('#mapBack', { force: true }); await wait(600);
await page.click('#mPlay', { force: true });
await page.waitForSelector('#hint.on', { timeout: 8000 }); await wait(800);
await shot('00-hint');
await page.click('#hintOk', { force: true }); await wait(1600);

async function play(maxMs, onTick) {
  const box = await page.locator('#game').boundingBox();
  const W = box.width, X0 = box.x + W / 2, Y = box.y + box.height * 0.7;
  await page.mouse.move(X0, Y); await page.mouse.down();
  const aim0 = (await st()).aim;
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = await st();
    if (s.result) break;
    if (onTick && (await onTick(s))) break;
    const a = await page.evaluate(() => window.__hr.botAim());
    await page.mouse.move(X0 + ((a - aim0) * W) / 11, Y, { steps: 3 });
    await page.evaluate(() => window.__hr.champ());
    await wait(220);
  }
  await page.mouse.up();
}
let swarmShot = false;
await play(240000, async (s) => { if (!swarmShot && s.units > 160) { swarmShot = true; await shot('03-swarm'); } return false; });
const r1 = await st();
console.log('level1 result', JSON.stringify(r1), 'fps', await page.evaluate(() => window.__hr.fps()));
if (!swarmShot) await shot('03-swarm-late');
await page.waitForSelector('#result.on', { timeout: 6000 }); await wait(2600);
await shot('05-win');
const ok1 = r1.result === 'win';

// boss fight (level 5)
await page.evaluate(() => { window.__hr.setSave({ unlocked: 5 }); window.__hr.startLevel(5); });
await page.waitForSelector('#hint.on', { timeout: 8000 }); await wait(700); await shot('04a-boss-hint');
await page.click('#hintOk', { force: true }); await wait(1600);
let bossShot = 0;
await play(90000, async (s) => {
  if (s.t > 14 && s.units > 60 && bossShot === 0) { bossShot = 1; await shot('04-boss'); }
  if (s.t > 22 && bossShot === 1) { bossShot = 2; await shot('04b-boss'); return true; }
  return false;
});
console.log('boss state', JSON.stringify(await st()));
// big boss (level 20) + splitting boss (level 15) via the hooks: the whole flow must run without errors
await page.evaluate(() => { window.__hr.setSave({ unlocked: 20, seen: ['basic', 'trap', 'boss', 'move', 'champ', 'elem', 'wall', 'saw', 'flip', 'split', 'big', 'twins', 'breeder'] }); window.__hr.startLevel(20); });
await wait(7000);
const b20 = await st();
await page.evaluate(() => { window.__hr.setBot(true); window.__hr.fastForward(60); });
await wait(3000);
const r20 = await st();
console.log('big boss L20', JSON.stringify(b20), '->', JSON.stringify(r20));
const bigOk = b20.level === 20 && b20.bosses >= 1 && !!r20.result;
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
if (!ok1 || !mapOk || !bigOk || errors.length) { console.log('E2E FAILED'); process.exit(1); }
console.log('E2E PASSED');
