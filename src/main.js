import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import './style.css';
import gsap from 'gsap';
import { LEVELS, LEVEL_COUNT, zoneName, zoneOf, WORLD_NAMES } from './levels.js';
import { THEMES } from './themes.js';
import { createMap } from './map.js';
import * as S from './sim.js';
import { botTick } from './bot.js';
import { World, ELEM_CSS } from './world.js';
import { sfx, setMuted, isMuted, unlock, setBuzz, buzzPhone, isHaptics, setHaptics } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const ui = $('#ui'), gameEl = $('#game');

// ---------- save ----------
const SAVE = 'honey-rush-v1';
let save = { unlocked: 1, stars: {}, coins: 0, up: { fire: 0, start: 0, champ: 0 }, seen: [] };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { } };
const UPG = [
  { key: 'fire', name: 'Fire Rate', desc: 'Bees launch faster', max: 10, icon: 'bolt' },
  { key: 'start', name: 'Starting Swarm', desc: '+4 bees at the start', max: 10, icon: 'swarm' },
  { key: 'champ', name: 'Royal Charge', desc: 'Royal Bee fills a little faster', max: 8, icon: 'crown' },
];
const upCost = (lvl) => Math.round((90 * Math.pow(1.72, lvl)) / 10) * 10;

// ---------- icons ----------
const ICON = {
  bee: '<svg viewBox="0 0 64 64"><ellipse cx="22" cy="22" rx="10" ry="7" fill="#fff" opacity=".9" transform="rotate(-25 22 22)"/><ellipse cx="42" cy="22" rx="10" ry="7" fill="#fff" opacity=".9" transform="rotate(25 42 22)"/><ellipse cx="32" cy="38" rx="16" ry="14" fill="#ffc61a"/><path d="M19 34h26M18 42h28" stroke="#2a1a10" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="30" r="2.6" fill="#2a1a10"/><circle cx="38" cy="30" r="2.6" fill="#2a1a10"/></svg>',
  coin: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#ffc21a" stroke="#c97a00" stroke-width="2.5"/><path d="M16 8.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" fill="#fff3b0"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 3l6.2 12.9 14.2 1.9-10.4 9.8 2.6 14.1L24 34.9l-12.6 6.8 2.6-14.1L3.6 17.8l14.2-1.9z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  crown: '<svg viewBox="0 0 48 48"><path d="M6 36 4 14l11 9 9-15 9 15 11-9-2 22z" fill="#ffd23a" stroke="#a86400" stroke-width="2.5" stroke-linejoin="round"/><rect x="6" y="36" width="36" height="6" rx="2" fill="#ffb81a" stroke="#a86400" stroke-width="2.5"/><circle cx="24" cy="26" r="3.5" fill="#5ef0ff"/></svg>',
  bolt: '<svg viewBox="0 0 48 48"><path d="M27 4 9 27h13l-3 17 20-25H26z" fill="#ffd23a" stroke="#a86400" stroke-width="2.5" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
  nest: '<svg viewBox="0 0 32 32"><path d="M16 3c7 0 11 6 11 13s-4 13-11 13S5 23 5 16 9 3 16 3z" fill="#8d7db0"/><path d="M6 12h20M5.5 18h21M7 24h18" stroke="#5a4a78" stroke-width="2.5"/><circle cx="16" cy="17" r="3" fill="#1a1028"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hand: '<svg viewBox="0 0 64 64"><path d="M26 30V12a4 4 0 0 1 8 0v14l2-1a4 4 0 0 1 5 2l1 1a4 4 0 0 1 5 2l1 1a4 4 0 0 1 5 3v10c0 9-6 15-15 15h-4c-6 0-9-3-12-7l-8-11a4 4 0 0 1 6-5z" fill="#fff" stroke="#3b1f6b" stroke-width="3" stroke-linejoin="round"/></svg>',
};
ICON.swarm = `<svg viewBox="0 0 48 48"><g transform="translate(2 14) scale(.45)">${ICON.bee.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(18 2) scale(.45)">${ICON.bee.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(19 22) scale(.45)">${ICON.bee.replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;

ui.innerHTML = `
<div id="hud" class="screen">
  <div class="hud-top">
    <button class="ibtn int" id="hHome" aria-label="Menu">${ICON.home}</button>
    <div class="lvlpill"><span id="hLvl">Level 1</span></div>
    <div class="coins int-none">${ICON.coin}<span id="hCoins">0</span></div>
    <button class="ibtn int" id="hMute" aria-label="Sound"></button>
  </div>
  <div class="target"><div class="tic" id="hTic">${ICON.nest}</div><div class="tbar"><i id="hBar"></i><span id="hHp">0</span></div></div>
  <div class="hivebar"><span class="hv">${ICON.heart}</span><div class="pips" id="hPips"></div></div>
  <div class="swarmct" id="hSwarm">${ICON.bee}<span id="hCount">0</span></div>
  <button class="royal int" id="hRoyal" aria-label="Royal Bee"><i></i><b>${ICON.crown}</b><span>ROYAL</span></button>
  <div class="touchhint" id="hTouch"><div class="hand">${ICON.hand}</div><div class="tt">Hold &amp; drag to aim</div></div>
  <div id="bbars"></div>
  <div class="phasepill" id="hPhase"></div>
  <div id="banner"><small></small><b></b></div>
  <div id="pops"></div>
</div>
<div id="menu" class="screen">
  <div class="logo">
    <div class="logobee b1">${ICON.bee}</div><div class="logobee b2">${ICON.bee}</div><div class="logobee b3">${ICON.bee}</div>
    <h1><span>Honey</span><span>Rush</span></h1>
    <p>Launch the swarm. Multiply. Save the meadow.</p>
  </div>
  <div class="menu-btns">
    <button class="btn big int" id="mPlay">Play <small id="mLvl">Level 1</small></button>
    <div class="row"><button class="btn alt int" id="mMap">Levels</button><button class="btn alt int" id="mShop">Upgrades</button></div>
  </div>
  <div class="menu-foot"><div class="coins">${ICON.coin}<span id="mCoins">0</span></div><button class="ibtn int" id="mMute"></button><button class="ibtn int" id="mHap" aria-label="Haptics">📳</button></div>
</div>
<div id="map" class="screen panel">
  <div class="phead"><button class="ibtn int" id="mapBack">${ICON.back}</button><h2 id="mapTitle">World 1</h2><div class="coins">${ICON.coin}<span id="mapCoins">0</span></div></div>
  <div class="mapscroll int" id="mapScroll"><div class="mapinner" id="mapInner"></div></div>
  <button class="mapjump int" id="mapJump"><span>▲</span> Current level</button>
</div>
<div id="shop" class="screen panel">
  <div class="phead"><button class="ibtn int" id="shopBack">${ICON.back}</button><h2>Upgrades</h2><div class="coins">${ICON.coin}<span id="shopCoins">0</span></div></div>
  <div class="shoplist" id="shopList"></div>
</div>
<div id="hint" class="modal"><div class="card">
  <div class="badge" id="hintBadge">New!</div>
  <h3 id="hintTitle"></h3>
  <div class="hintart" id="hintArt"></div>
  <p id="hintText"></p>
  <button class="btn int" id="hintOk">Got it!</button>
</div></div>
<div id="result" class="modal"><div class="card">
  <div class="ribbon" id="rTitle">Meadow Saved!</div>
  <div class="stars" id="rStars"><i>${ICON.star}</i><i>${ICON.star}</i><i>${ICON.star}</i></div>
  <div class="rsub" id="rSub"></div>
  <div class="rcoins">${ICON.coin}<span id="rCoins">+0</span></div>
  <div class="rbtns"><button class="btn int" id="rNext">Next</button><button class="btn alt int" id="rRetry">Retry</button></div>
  <div class="rbtns sm"><button class="btn ghost int" id="rMap">Map</button><button class="btn ghost int" id="rShop">Upgrades</button></div>
</div></div>
<div id="bigcard"><small>WARNING</small><b>BIG BOSS</b><span></span></div>
<div id="flash"></div>
<div id="wipe"><div class="wt"><small></small><b></b></div></div>
`;

// ---------- world ----------
const world = new World(gameEl);
let mode = 'menu', sim = null, level = null, holding = false, paused = false, bot = false;
let attract = null, resultShown = false, lastT = performance.now(), acc = 0, frames = [], dragStart = null;
const popEl = $('#pops');

function fit() {
  const W = innerWidth, H = innerHeight;
  const w = Math.min(W, Math.round(H * 0.62));
  for (const el of [gameEl, ui]) { el.style.width = w + 'px'; el.style.height = H + 'px'; el.style.left = Math.round((W - w) / 2) + 'px'; }
  world.resize();
}
addEventListener('resize', fit);
fit();

// ---------- screens ----------
function show(id, on) {
  const el = $('#' + id);
  if (on) {
    el.classList.add('on');
    gsap.killTweensOf(el);
    if (el.classList.contains('modal')) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.fromTo(el.querySelector('.card'), { scale: 0.7, y: 40 }, { scale: 1, y: 0, duration: 0.55, ease: 'back.out(1.8)' });
    } else gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
  } else if (el.classList.contains('on')) {
    gsap.killTweensOf(el);
    gsap.to(el, { opacity: 0, duration: 0.22, ease: 'power2.in', onComplete: () => el.classList.remove('on') });
  }
}
function wipe(mid, o = {}) {
  const w = $('#wipe'), wt = $('.wt', w), ur = ui.getBoundingClientRect();
  const ox = o.x != null ? o.x - ur.left : ur.width / 2, oy = o.y != null ? o.y - ur.top : ur.height / 2;
  const T = THEMES[o.world ?? 0];
  w.style.background = `radial-gradient(circle at ${ox}px ${oy}px, ${T.accent2} 0%, ${T.accent} 55%, #2a1650 130%)`;
  $('small', wt).textContent = o.sub || ''; $('b', wt).textContent = o.title || '';
  sfx.whoosh();
  w.style.display = 'block';
  gsap.killTweensOf([w, wt]);
  gsap.set(wt, { opacity: 0, scale: 0.8, y: 14 });
  const tl = gsap.timeline();
  tl.fromTo(w, { clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${Math.hypot(ur.width, ur.height) * 1.05}px at ${ox}px ${oy}px)`, duration: 0.5, ease: 'power3.in' })
    .add(() => mid())
    .to(wt, { opacity: o.title ? 1 : 0, scale: 1, y: 0, duration: 0.4, ease: 'back.out(1.8)' }, '-=0.12')
    .to(wt, { opacity: 0, scale: 1.08, y: -10, duration: 0.3, ease: 'power2.in' }, '+=' + (o.title ? 0.42 : 0))
    .to(w, { clipPath: `circle(0px at ${o.toX != null ? o.toX : ur.width / 2}px ${o.toY != null ? o.toY : ur.height * 0.82}px)`, duration: 0.65, ease: 'power3.inOut' }, '-=0.2')
    .add(() => { w.style.display = 'none'; });
  return tl;
}
const muteIcon = () => (isMuted() ? ICON.mute : ICON.sound);
function refreshChrome() {
  for (const id of ['hCoins', 'mCoins', 'mapCoins', 'shopCoins']) $('#' + id).textContent = save.coins.toLocaleString('en-US');
  $('#hMute').innerHTML = $('#mMute').innerHTML = muteIcon();
  $('#mLvl').textContent = `Level ${Math.min(save.unlocked, LEVEL_COUNT)}`;
  $('#mHap').classList.toggle('off', !isHaptics());
}
const tap = () => { unlock(); sfx.click(); buzzPhone(8); };

function goMenu() {
  mode = 'menu'; sim = null;
  show('hud', false); show('map', false); show('shop', false); show('result', false); show('hint', false);
  startAttract();
  show('menu', true);
  document.body.classList.add('inmenu');
  refreshChrome();
  gsap.fromTo('.logo h1 span', { y: -60, opacity: 0, rotation: -8 }, { y: 0, opacity: 1, rotation: 0, duration: 0.8, stagger: 0.12, ease: 'back.out(2)' });
  gsap.fromTo('.menu-btns > *', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, delay: 0.2, ease: 'back.out(1.6)' });
}
function startAttract() {
  const z = zoneOf(Math.min(save.unlocked, LEVEL_COUNT)), lv = { ...LEVELS[z * 20 + 2], nestHp: 1e9 };
  attract = S.createSim(lv, { events: true }); attract.firing = true;
  world.load(lv, attract);
}

// ---------- map ----------
const worldMap = createMap({ scroller: $('#mapScroll'), inner: $('#mapInner'), title: $('#mapTitle'), jump: $('#mapJump') }, {
  stars: (n) => save.stars[n] || 0, unlocked: () => save.unlocked, icons: ICON,
  onPick: (n, b) => {
    if (n > save.unlocked) { gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.45, ease: 'elastic.out(1,0.3)' }); sfx.trap(); return; }
    tap(); gsap.fromTo(b, { scale: 1 }, { scale: 1.35, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });
    startLevel(n, b);
  },
});
function openMap() { show('menu', false); show('result', false); show('shop', false); show('map', true); refreshChrome(); requestAnimationFrame(() => worldMap.open(Math.min(save.unlocked, LEVEL_COUNT))); }

// ---------- shop ----------
function buildShop() {
  const list = $('#shopList');
  list.innerHTML = UPG.map((u) => {
    const lvl = save.up[u.key], maxed = lvl >= u.max, cost = upCost(lvl);
    const pips = Array.from({ length: u.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    return `<div class="ucard"><div class="uic">${ICON[u.icon]}</div><div class="ubody"><h4>${u.name}</h4><p>${u.desc}</p><div class="upips">${pips}</div></div>
      <button class="btn buy int ${maxed || save.coins < cost ? 'dis' : ''}" data-k="${u.key}">${maxed ? 'MAX' : `${ICON.coin}${cost}`}</button></div>`;
  }).join('') + `<p class="shopnote">Earn coins by winning levels. More stars and boss wins pay more.</p>`;
  list.querySelectorAll('.buy').forEach((b) => b.onclick = () => {
    const u = UPG.find((x) => x.key === b.dataset.k), lvl = save.up[u.key], cost = upCost(lvl);
    if (lvl >= u.max || save.coins < cost) { gsap.fromTo(b, { x: -5 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' }); sfx.trap(); return; }
    save.coins -= cost; save.up[u.key]++; persist(); sfx.buy(); buzzPhone(20);
    buildShop(); refreshChrome();
    const card = list.querySelectorAll('.ucard')[UPG.indexOf(u)];
    gsap.fromTo(card, { scale: 1.06 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
  });
}
function openShop() { show('menu', false); show('result', false); show('map', false); show('shop', true); refreshChrome(); buildShop(); gsap.fromTo('#shopList .ucard', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'back.out(1.5)' }); }

// ---------- level flow ----------
let pendingGo = null, ts = 1;
const tsObj = { get v() { return ts; }, set v(x) { ts = x; } };
function banner(small, big, cls = '') {
  const b = $('#banner'); b.className = cls;
  $('small', b).textContent = small; $('b', b).textContent = big;
  gsap.killTweensOf(b);
  gsap.timeline().fromTo(b, { opacity: 0, y: -26, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)' })
    .to(b, { opacity: 0, y: -14, duration: 0.5, ease: 'power2.in' }, '+=1.5');
}
function flash(c = '#fff', a = 0.8, d = 0.7) { gsap.fromTo('#flash', { opacity: a, background: c }, { opacity: 0, duration: d, ease: 'power2.out' }); }
function bigIntro(done) {
  const card = $('#bigcard');
  $('b', card).textContent = level.boss.name.toUpperCase(); $('span', card).textContent = `Level ${level.n} · ${WORLD_NAMES[level.world]}`;
  sfx.roar(); buzzPhone([60, 40, 100]); world.shake(1.8);
  gsap.timeline({ onComplete: done })
    .to(world, { focus: 1, duration: 1.1, ease: 'power3.inOut' })
    .fromTo(card, { opacity: 0, scale: 2.2, y: 0 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }, 0.3)
    .add(() => { flash('#ff6a3a', 0.45, 0.6); world.shake(1.4); }, 0.75)
    .to(card, { opacity: 0, scale: 0.9, y: -30, duration: 0.5, ease: 'power2.in' }, 2.3)
    .to(world, { focus: 0, duration: 1.0, ease: 'power3.inOut' }, 2.2);
}
function startLevel(n, fromEl) {
  const lv = LEVELS[n - 1], r = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
  wipe(() => {
    level = lv; ts = 1;
    sim = S.createSim(level, { upgrades: save.up, events: true });
    sim.firing = false; holding = false; resultShown = false; paused = true; pendingGo = null;
    attract = null; mode = 'play';
    world.load(level, sim);
    world.focus = 0; world.introK = 1;
    document.body.classList.remove('inmenu');
    show('menu', false); show('map', false); show('shop', false); show('result', false);
    show('hud', true);
    $('#hLvl').textContent = level.boss ? `${n} · ${level.name}` : `Level ${n}`;
    $('#hTic').innerHTML = level.boss ? ICON.crown : ICON.nest;
    $('#hud').classList.toggle('bossfight', !!level.boss);
    $('#hud').classList.toggle('bigfight', !!level.big);
    $('#hRoyal').style.display = sim.champOn ? '' : 'none';
    $('#hPips').innerHTML = Array.from({ length: sim.hive.max }, () => '<i></i>').join('');
    $('#bbars').innerHTML = ''; $('#hPhase').classList.remove('on'); bbarEls.length = 0;
    popEl.innerHTML = '';
    refreshChrome(); hudTick(true);
    gsap.fromTo(world, { introK: 1 }, { introK: 0, duration: 2.1, delay: 0.25, ease: 'power3.out' });
    const go = () => {
      const after = () => { paused = false; touchHint(n <= 2); };
      if (level.big) { banner(`Level ${n}`, 'BIG BOSS', 'bigb'); bigIntro(after); }
      else { if (level.boss) banner(`Level ${n} · ${WORLD_NAMES[level.world]}`, level.boss.name, 'bossb'); else banner(`Level ${n} · ${WORLD_NAMES[level.world]}`, level.tag && level.tag !== 'Classic' ? level.tag : zoneName(level.zone)); gsap.delayedCall(0.55, after); }
    };
    const intro = level.intro;
    if (intro && !save.seen.includes(intro.key)) { pendingGo = go; setTimeout(() => showHint(intro), 1100); }
    else setTimeout(go, 700);
  }, { x: r ? r.left + r.width / 2 : undefined, y: r ? r.top + r.height / 2 : undefined, world: lv.world, sub: `Level ${n}`, title: lv.boss ? lv.boss.name : `${zoneName(lv.zone)}${lv.tag && lv.tag !== 'Classic' ? ' · ' + lv.tag : ''}` });
}
function touchHint(on) {
  const th = $('#hTouch');
  if (!on) { th.style.display = 'none'; return; }
  th.style.display = 'flex';
  gsap.killTweensOf('#hTouch .hand');
  gsap.fromTo('#hTouch .hand', { x: -50 }, { x: 50, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });
}
function showHint(m) {
  $('#hintTitle').textContent = m.title;
  $('#hintText').textContent = m.hint;
  $('#hintBadge').textContent = ['boss', 'split', 'big', 'twins', 'breeder'].includes(m.key) ? 'Boss!' : 'New!';
  const art = { basic: ICON.bee, trap: '<div class="garts"><span class="ga bad">÷2</span><span class="ga bad">−20</span></div>', boss: ICON.crown, split: `<div class="garts"><span class="ga splitq">${ICON.crown}</span><span class="ga splitarrow">➜</span><span class="ga splitq sm">${ICON.crown}</span><span class="ga splitq sm">${ICON.crown}</span></div>`, big: `<div class="garts bigart">${ICON.crown}</div>`, twins: `<div class="garts"><span class="ga splitq">${ICON.crown}</span><span class="ga splitq">${ICON.crown}</span></div>`, breeder: `<div class="garts"><span class="ga egg">🥚</span><span class="ga egg">🥚</span><span class="ga splitq sm">${ICON.crown}</span></div>`, move: '<div class="garts"><span class="ga good drift">×3</span></div>', champ: ICON.crown, elem: `<div class="garts">${['Ember', 'Frost', 'Bloom'].map((t, i) => `<span class="ga" style="background:${ELEM_CSS[i + 1]}">${t}</span>`).join('')}</div>`, wall: '<div class="garts"><span class="ga wax">120</span></div>', saw: '<div class="garts"><span class="ga saw">✺</span></div>', flip: '<div class="garts"><span class="ga good flipa">×3</span><span class="ga bad flipb">÷2</span></div>' };
  $('#hintArt').innerHTML = art[m.key] || '';
  show('hint', true);
  if (m.key === 'move') gsap.fromTo('.drift', { x: -40 }, { x: 40, duration: 1, yoyo: true, repeat: -1, ease: 'sine.inOut' });
}
$('#hintOk').onclick = () => { tap(); if (level?.intro) { save.seen.push(level.intro.key); persist(); } show('hint', false); const g = pendingGo; pendingGo = null; if (g) g(); else { paused = false; touchHint(level && level.n <= 2); } };

const bbarEls = [];
function hudTick(force) {
  if (!sim) return;
  let hp, max;
  if (sim.nest) { hp = sim.nest.hp; max = sim.nest.maxhp; } else { const b = S.bossBar(sim); hp = b.hp; max = b.max; }
  const frac = Math.max(0, hp / max);
  $('#hBar').style.transform = `scaleX(${frac})`;
  $('#hHp').textContent = Math.ceil(hp).toLocaleString('en-US');
  if (!sim.nest) {
    const live = sim.bosses.filter((b) => !b.dead && !b.bound), multi = live.length > 1, box = $('#bbars');
    while (bbarEls.length < Math.min(9, live.length)) { const d = document.createElement('div'); d.className = 'bb'; d.innerHTML = '<i></i>'; box.appendChild(d); bbarEls.push(d); }
    bbarEls.forEach((d, i) => {
      const b = live[i]; if (!b || !multi) { d.style.display = 'none'; return; }
      const p = world.toScreen(b.x, 5.6 * b.size ** 0.6 + 1, b.z);
      if (!p.vis) { d.style.display = 'none'; return; }
      d.style.display = ''; d.style.transform = `translate(${p.x.toFixed(0)}px,${p.y.toFixed(0)}px) translate(-50%,-50%)`;
      d.firstChild.style.transform = `scaleX(${Math.max(0, b.hp / b.maxhp).toFixed(3)})`;
      d.classList.toggle('shield', b.shield > 0);
    });
    const lead = live.find((b) => b.kind === 'giant'), ph = $('#hPhase');
    if (lead) { ph.classList.add('on'); ph.textContent = lead.shield > 0 ? 'SHIELDED' : `PHASE ${lead.phase + 1}/${(lead.spec.phases?.length || 2) + 1}`; ph.classList.toggle('shield', lead.shield > 0); } else ph.classList.remove('on');
  }
  const pips = $('#hPips').children;
  for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('lost', i >= sim.hive.hp);
  $('#hCount').textContent = sim.units.length;
  const r = $('#hRoyal'), k = sim.champ / sim.champNeed, cd = sim.champCD > 0;
  r.style.setProperty('--k', (k * 100).toFixed(1) + '%');
  r.classList.toggle('ready', k >= 1 && !cd);
  r.classList.toggle('cd', cd);
  void force;
}

// floating numbers
const popPool = [];
function pop(text, x, y, z, cls = '') {
  const p = world.toScreen(x, y, z); if (!p.vis) return;
  let el = popPool.find((e) => !e._busy);
  if (!el) { if (popPool.length > 26) return; el = document.createElement('div'); el.className = 'pop'; popEl.appendChild(el); popPool.push(el); }
  el._busy = true; el.className = 'pop ' + cls; el.textContent = text;
  gsap.killTweensOf(el);
  gsap.set(el, { x: p.x, y: p.y, xPercent: -50, yPercent: -50, opacity: 1, scale: 0.4 });
  gsap.timeline({ onComplete: () => { el._busy = false; gsap.set(el, { opacity: 0 }); } })
    .to(el, { scale: 1, duration: 0.25, ease: 'back.out(3)' })
    .to(el, { y: p.y - 46, duration: 0.8, ease: 'power2.out' }, 0)
    .to(el, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.55);
}
let aggr = { nest: 0, boss: 0, t: 0, x: 0, z: 0 }, lastDbl = -9, lastSpawnPop = -9, lastHatchPop = -9;
function onEvent(e) {
  if (mode !== 'play') return;
  switch (e.type) {
    case 'gate': sfx.gate(e.good !== false); break;
    case 'trap': sfx.trap(); break;
    case 'kill': sfx.kill(e.big); if (e.m > 1 && sim.t - lastDbl > 3) { lastDbl = sim.t; pop('2× DAMAGE!', e.x, 2, e.z, 'elem'); } if (e.big) { pop('POP!', e.x, 2.2, e.z, 'big'); buzzPhone(15); } break;
    case 'nestHit': aggr.nest += e.champ ? 30 : 1; aggr.x = e.x; sfx.thud(); if (e.champ) { pop('ROYAL SMASH!', 0, 3, S.L - 4, 'royal'); buzzPhone([20, 30, 40]); } break;
    case 'bossHit': aggr.boss += e.champ ? 30 : 1; aggr.x = e.x; aggr.z = e.z; sfx.thud(); if (e.champ) { pop('ROYAL SMASH!', e.x, 4, e.z, 'royal'); buzzPhone([20, 30, 40]); } break;
    case 'wallHit': sfx.wall(); break;
    case 'wallBreak': sfx.wallBreak(); pop('SMASHED!', e.x, 2.2, e.z, 'big'); buzzPhone(30); break;
    case 'gateBreak': pop('TRAP BROKEN!', 0, 2.5, sim.gates[e.g].z, 'big'); break;
    case 'saw': sfx.saw(); break;
    case 'slamWarn': sfx.warn(); break;
    case 'bossPhase': sfx.roar(); buzzPhone([40, 30, 80]); pop(`PHASE ${e.phase + 1}!`, e.x, 6, e.z, 'big'); world.shake(1.2); flash('#ffffff', 0.35, 0.5); break;
    case 'bossSplit': sfx.split(); buzzPhone([30, 20, 50]); pop('SPLIT!', e.x, 5, e.z, 'big'); break;
    case 'bossSpawn': if (sim.t - lastSpawnPop > 1.2) { lastSpawnPop = sim.t; sfx.split(); pop('SPAWNLING!', e.x, 4.5, e.z, 'bad'); } break;
    case 'summon': pop('REINFORCEMENTS!', e.x, 5.5, e.z, 'bad'); sfx.warn(); break;
    case 'hatch': if (sim.t - lastHatchPop > 2) { lastHatchPop = sim.t; pop('HATCHED!', e.x, 2.5, e.z, 'bad'); } break;
    case 'bossDie': sfx.bossDie(e.size > 1.6); buzzPhone([30, 40, 90]); break;
    case 'slam': sfx.slam(); buzzPhone([30, 40, 70]); if (e.killed > 8) pop(`−${e.killed}`, e.x, 1.5, e.z, 'bad'); break;
    case 'champ': sfx.champ(); buzzPhone(40); pop('ROYAL BEE!', e.x, 2.5, 3, 'royal'); break;
    case 'hiveHit': sfx.hive(); buzzPhone(25); gsap.fromTo('#hPips', { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' }); break;
  }
}
function flushAggr() {
  if (!sim) return;
  if (aggr.nest >= 1) { pop(`−${Math.round(aggr.nest)}`, aggr.x * 0.4, 3.2, S.L - 3, 'dmg'); aggr.nest = 0; }
  if (aggr.boss >= 1) { pop(`−${Math.round(aggr.boss)}`, aggr.x * 0.5, 5, aggr.z || 40, 'dmg'); aggr.boss = 0; }
}

function finish() {
  resultShown = true;
  const win = sim.result === 'win', st = S.starsFor(sim), coins = S.coinsFor(sim);
  setBuzz(0, false);
  holding = false;
  if (win) {
    sfx.win(); buzzPhone([20, 40, 20, 40, 80]);
    save.stars[level.n] = Math.max(save.stars[level.n] || 0, st);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVEL_COUNT, level.n + 1));
  } else { sfx.lose(); buzzPhone(200); }
  save.coins += coins; persist();
  let delay = win ? 1100 : 900;
  if (win && level.boss) {
    const big = !!level.big, lb = sim.bosses[0];
    delay = big ? 3100 : 2100;
    world.celebrate(lb ? lb.x : 0, lb ? Math.max(lb.z, 20) : 40, big);
    flash(big ? '#ffe9a0' : '#ffffff', big ? 0.9 : 0.6, big ? 1.1 : 0.8);
    banner(big ? 'VICTORY' : 'DEFEATED', level.boss.name, 'winb');
    gsap.timeline().to({}, { duration: 0 }).add(() => { ts = 1; }).to(tsObj, { v: 0.3, duration: 0.35, ease: 'power2.out' }, 0).to(tsObj, { v: 1, duration: big ? 1.6 : 1.0, ease: 'power2.inOut' }, big ? 1.1 : 0.7);
  }
  setTimeout(() => {
    $('#rTitle').textContent = win ? (level.big ? 'BIG BOSS DOWN!' : level.boss ? `${level.boss.name} Defeated!` : ['Meadow Saved!', 'Forest Cleared!', 'Canyon Crossed!', 'Peak Conquered!', 'Cavern Cleared!', 'Garden Saved!', 'Hive Defended!'][level.world]) : sim.t >= level.timeLimit ? 'Out of Time!' : 'Hive Overrun!';
    $('#result .card').classList.toggle('lose', !win);
    $('#rSub').textContent = win ? `${sim.t.toFixed(1)}s · peak swarm ${sim.stats.peak} · hive ${sim.hive.hp}/${sim.hive.max}` : 'Multiply harder, dodge the traps, or grab an upgrade!';
    $('#rNext').style.display = win && level.n < LEVEL_COUNT ? '' : 'none';
    $('#rRetry').classList.toggle('alt', win && level.n < LEVEL_COUNT);
    const stars = $('#rStars').children;
    for (const s of stars) { s.classList.remove('on'); gsap.set(s, { scale: 1, rotation: 0 }); }
    show('result', true);
    for (let i = 0; i < 3; i++) if (i < st) gsap.delayedCall(0.45 + i * 0.28, () => { stars[i].classList.add('on'); gsap.fromTo(stars[i], { scale: 2.2, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.55, ease: 'back.out(2.4)' }); sfx.star(i); buzzPhone(12); });
    const o = { v: 0 }, el = $('#rCoins');
    gsap.to(o, { v: coins, duration: 0.9, delay: 0.5 + st * 0.28, ease: 'power2.out', onUpdate: () => { el.textContent = '+' + Math.round(o.v); sfx.coin(); }, onComplete: () => { refreshChrome(); gsap.fromTo('.rcoins', { scale: 1.25 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); } });
  }, delay);
}
$('#rNext').onclick = () => { tap(); startLevel(Math.min(LEVEL_COUNT, level.n + 1)); };
$('#rRetry').onclick = () => { tap(); startLevel(level.n); };
$('#rMap').onclick = () => { tap(); wipe(() => { goMenu(); show('menu', false); openMap(); }); };
$('#rShop').onclick = () => { tap(); wipe(() => { goMenu(); show('menu', false); openShop(); }); };
$('#hHome').onclick = () => { tap(); wipe(() => { goMenu(); show('menu', false); openMap(); }); };
$('#mPlay').onclick = () => { tap(); startLevel(Math.min(save.unlocked, LEVEL_COUNT)); };
$('#mMap').onclick = () => { tap(); openMap(); };
$('#mShop').onclick = () => { tap(); openShop(); };
$('#mapBack').onclick = () => { tap(); show('map', false); show('menu', true); };
$('#shopBack').onclick = () => { tap(); show('shop', false); if (mode === 'menu') show('menu', true); };
for (const id of ['hMute', 'mMute']) $('#' + id).onclick = () => { setMuted(!isMuted()); tap(); refreshChrome(); };
$('#mHap').onclick = () => { setHaptics(!isHaptics()); tap(); refreshChrome(); };
$('#hRoyal').onclick = (ev) => { ev.stopPropagation(); unlock(); if (sim && S.launchChampion(sim)) { gsap.fromTo('#hRoyal', { scale: 1.3 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' }); } };

// ---------- input: hold + drag to aim, auto-fire while held ----------
gameEl.addEventListener('pointerdown', (e) => {
  unlock();
  if (mode !== 'play' || paused || !sim || sim.result) return;
  holding = true; sim.firing = true;
  dragStart = { x: e.clientX, aim: sim.aimX };
  try { gameEl.setPointerCapture(e.pointerId); } catch { }
  const th = $('#hTouch'); if (th.style.display !== 'none') gsap.to(th, { opacity: 0, duration: 0.3, onComplete: () => { th.style.display = 'none'; th.style.opacity = ''; } });
});
gameEl.addEventListener('pointermove', (e) => {
  if (!holding || !sim || !dragStart) return;
  const w = gameEl.clientWidth;
  sim.aimX = Math.max(-S.HALF + 0.5, Math.min(S.HALF - 0.5, dragStart.aim + ((e.clientX - dragStart.x) / w) * 11));
});
const release = () => { holding = false; dragStart = null; if (sim) sim.firing = false; };
gameEl.addEventListener('pointerup', release);
gameEl.addEventListener('pointercancel', release);

// ---------- loop ----------
let botK = 0, aggrT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  frames.push(dt); if (frames.length > 120) frames.shift();
  if (mode === 'play' && sim) {
    if (!paused && !sim.result) {
      acc += dt;
      let n = 0;
      while (acc >= 1 / 60 && n < 4) {
        if (bot && botK++ % 15 === 0) { botTick(sim); sim.firing = true; }
        S.step(sim, 1 / 60); acc -= 1 / 60; n++;
        if (sim.result) break;
      }
      if (n === 4) acc = 0;
      setBuzz(sim.units.length, sim.firing);
    }
    if (sim.events.length) { world.fx(sim, sim.events, onEvent); sim.events.length = 0; }
    aggrT += dt; if (aggrT > 0.28) { aggrT = 0; flushAggr(); }
    hudTick();
    if (sim.result && !resultShown) finish();
    world.update(sim, dt * ts, holding);
  } else if (attract) {
    acc += dt;
    let n = 0;
    while (acc >= 1 / 60 && n < 3) { if (botK++ % 15 === 0) botTick(attract); S.step(attract, 1 / 60); acc -= 1 / 60; n++; }
    if (n === 3) acc = 0;
    if (attract.t > 40 || attract.result) { startAttract(); }
    if (attract.events.length) { world.fx(attract, attract.events, null); attract.events.length = 0; }
    world.update(attract, dt, false);
  } else world.update(null, dt, false);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
(async () => {
  try { await Promise.all([document.fonts.load('64px "Lilita One"'), document.fonts.load('900 20px Nunito')]); } catch { }
  goMenu();
  requestAnimationFrame((t) => { lastT = t; frame(t); });
})();

// ---------- test hooks ----------
window.__hr = {
  state: () => ({ mode, level: level?.n, result: sim?.result || null, units: sim?.units.length || 0, enemies: sim?.enemies.length || 0, aim: sim?.aimX ?? 0, hp: sim ? Math.ceil(sim.nest ? sim.nest.hp : S.bossBar(sim).hp) : 0, bosses: sim ? sim.bosses.filter((b) => !b.dead).length : 0, hive: sim?.hive.hp, t: sim?.t || 0, paused, stars: sim ? S.starsFor(sim) : 0, champ: sim ? +sim.champ.toFixed(1) : 0, champNeed: sim?.champNeed || 0, champs: sim?.stats.champs || 0, champCD: sim ? +sim.champCD.toFixed(2) : 0 }),
  botAim: () => { if (!sim) return 0; const a = sim.aimX; botTick(sim); const b = sim.aimX; sim.aimX = a; return b; },
  startLevel: (n) => startLevel(n), goMenu, openMap, openShop, LEVELS, bossEvents: () => 0,
  setBot: (v) => { bot = v; },
  save: () => save,
  setSave: (o) => { Object.assign(save, o); persist(); refreshChrome(); },
  champ: () => sim && S.launchChampion(sim),
  setSimTime: () => 0,
  fastForward: (sec) => { if (!sim) return; const end = sim.t + sec; let k = 0; while (sim.t < end && !sim.result) { if (k++ % 15 === 0) botTick(sim); sim.firing = true; S.step(sim, 1 / 60); } if (sim.events) sim.events.length = 0; },
  fps: () => { const a = frames.slice(-90); const avg = a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); return +(1 / avg).toFixed(1); },
  world,
};
