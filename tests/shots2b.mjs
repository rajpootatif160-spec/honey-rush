import { chromium } from 'playwright';
const url='http://localhost:4194/', out='/workspace/honey-rush-shots/v2';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(url); await p.waitForFunction(()=>window.__hr&&document.querySelector('#menu.on'));
await p.evaluate(()=>{localStorage.clear(); window.__hr.setSave({unlocked:87,coins:2400,seen:['basic','trap','boss','move','champ','elem','wall','saw','flip','split','big','twins','breeder']});});
const st=()=>p.evaluate(()=>window.__hr.state());
// meadow retake
await p.evaluate(()=>window.__hr.startLevel(3)); await p.waitForTimeout(5000);
await p.evaluate(()=>{window.__hr.setBot(true);window.__hr.fastForward(14);}); await p.waitForTimeout(1200); await p.screenshot({path:`${out}/world-meadow-L3.png`}); await p.evaluate(()=>window.__hr.setBot(false));
// big boss cinematic
await p.evaluate(()=>window.__hr.startLevel(20)); await p.waitForTimeout(3300); await p.screenshot({path:`${out}/bigboss-intro-L20.png`});
await p.waitForTimeout(3500);
// level transition mid-wipe
// split boss
await p.evaluate(()=>window.__hr.startLevel(15)); await p.waitForTimeout(4500);
await p.evaluate(()=>window.__hr.setBot(true));
let ok=false;
for(let i=0;i<80;i++){ await p.evaluate(()=>window.__hr.fastForward(0.4)); const s=await st(); if(s.bosses>=2&&!s.result){ok=true;break;} if(s.result)break; }
await p.waitForTimeout(900); await p.screenshot({path:`${out}/boss-split-L15.png`}); console.log('split',ok,JSON.stringify(await st()));
await p.evaluate(()=>window.__hr.setBot(false));
// breeder
await p.evaluate(()=>window.__hr.startLevel(45)); await p.waitForTimeout(4500);
await p.evaluate(()=>{window.__hr.setBot(true);window.__hr.fastForward(9);});
await p.waitForTimeout(900); await p.screenshot({path:`${out}/boss-breeder-L45.png`}); console.log('breeder',JSON.stringify(await st()));
await p.evaluate(()=>window.__hr.setBot(false));
// big boss victory: ff until win
await p.evaluate(()=>window.__hr.startLevel(20)); await p.waitForTimeout(7500);
await p.evaluate(()=>window.__hr.setBot(true));
for(let i=0;i<60;i++){ await p.evaluate(()=>window.__hr.fastForward(1)); const s=await st(); if(s.result)break; }
await p.waitForTimeout(700); await p.screenshot({path:`${out}/bigboss-victory-L20.png`}); await p.waitForTimeout(3600); await p.screenshot({path:`${out}/bigboss-result-L20.png`}); console.log('big',JSON.stringify(await st()));
console.log(errs.length?errs:'no errors'); await b.close();
