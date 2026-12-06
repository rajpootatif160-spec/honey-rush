import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] || 'http://localhost:4194/';
const out = process.argv[3] || '/workspace/honey-rush-shots/v3';
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(url);
await p.waitForFunction(() => window.__hr && document.querySelector('#menu.on'));
await p.evaluate(() => {
  localStorage.clear();
  window.__hr.setSave({ unlocked: 120, coins: 800, seen: ['basic','trap','boss','move','champ','elem','wall','saw','flip','split','big','twins','breeder'] });
});
const st = () => p.evaluate(() => ({ ...window.__hr.state(), fps: window.__hr.fps() }));
const ready = () => p.waitForFunction(() => {
  const w = document.querySelector('#wipe');
  const b = document.querySelector('#banner');
  return window.__hr && !window.__hr.state().paused && (!w || w.style.display === 'none' || getComputedStyle(w).display === 'none') && (!b || Number(getComputedStyle(b).opacity) < 0.1);
}, { timeout: 15000 });

// crowded late nest with lots of bees and traps
await p.evaluate(() => window.__hr.startLevel(83));
await ready();
await p.evaluate(() => { window.__hr.setBot(true); window.__hr.fastForward(16); });
await p.waitForTimeout(900);
console.log('crowded', JSON.stringify(await st()));
await p.screenshot({ path: `${out}/crowded-L83.png` });
await p.evaluate(() => window.__hr.setBot(false));

// Royal meter partly filled
await p.evaluate(() => window.__hr.startLevel(20));
await ready();
await p.evaluate(() => window.__hr.setBot(true));
let royal = null;
for (let i = 0; i < 40; i++) {
  await p.evaluate(() => window.__hr.fastForward(0.8));
  royal = await st();
  const k = royal.champNeed ? royal.champ / royal.champNeed : 0;
  if (!royal.result && k >= 0.45 && k <= 0.8 && royal.champs === 0) break;
  if (royal.result) break;
}
await p.waitForTimeout(700);
royal = await st();
console.log('royal', JSON.stringify(royal), 'fill', royal.champNeed ? (royal.champ / royal.champNeed).toFixed(2) : 0);
await p.screenshot({ path: `${out}/royal-meter-L20.png` });
console.log(errs.length ? errs : 'no errors');
await b.close();
