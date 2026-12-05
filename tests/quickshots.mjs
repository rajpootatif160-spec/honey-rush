// fast visual check: fast-forwards sims via hooks
import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] || 'http://localhost:4194/', out = process.argv[3] || '/workspace/honey-rush-shots/dev';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(url); await p.waitForFunction(() => window.__hr && document.querySelector('#menu.on'));
await p.evaluate(() => { localStorage.clear(); window.__hr.setSave({ unlocked: 12, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 1, 6: 2, 7: 3, 8: 1, 9: 2, 10: 3, 11: 1 }, seen: ['basic','trap','boss','move','champ','elem','wall','saw','flip'] }); });
await p.click('#mMap', { force: true }); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/q-map.png` });
const lv = (process.argv[4] || '5,13').split(',').map(Number);
for (const n of lv) {
  await p.evaluate((n) => window.__hr.startLevel(n), n); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__hr.setBot(true); window.__hr.fastForward(16); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/q-l${n}.png` });
  await p.evaluate(() => window.__hr.setBot(false));
}
console.log(errs.length ? errs : 'no errors'); await b.close();
