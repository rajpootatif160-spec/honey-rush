// Illustrated world map for 300 levels: 15 themed zones (20 levels each), lazily mounted around the viewport.
import gsap from 'gsap';
import { LEVELS, LEVEL_COUNT, zoneName } from './levels.js';
import { THEMES } from './themes.js';
import { mulberry32 } from './sim.js';

const STEP = 96, ZGAP = 120, TOP = 150, BOT = 170, ZN = 20, ZC = Math.ceil(LEVEL_COUNT / ZN);
const ZCOL = ['#bfeea0', '#9fd49a', '#f4d9a6', '#dcebf8', '#4a2430', '#262c6a', '#ffe08a'];
const mixHex = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

const D = [
  [(c, r) => `<rect x="19" y="18" width="2.6" height="21" rx="1.2" fill="#4f9c3c"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${20 + Math.cos(a * Math.PI / 180) * 6.5}" cy="${14 + Math.sin(a * Math.PI / 180) * 6.5}" r="5" fill="${c}"/>`).join('')}<circle cx="20" cy="14" r="4" fill="#ffc61a"/>`,
    () => '<path d="M20 38V20M20 24c-8-2-10-10-4-12s8 6 4 12zM20 24c8-2 10-10 4-12s-8 6-4 12z" fill="#5fc04a" stroke="#3f9a3f" stroke-width="1.5"/>',
    () => '<rect x="18" y="22" width="5" height="16" rx="2" fill="#8a5a33"/><circle cx="20" cy="16" r="12" fill="#5fc04a"/><circle cx="14" cy="20" r="7" fill="#4fae4a"/><circle cx="27" cy="19" r="7" fill="#6ed05a"/>'],
  [() => '<rect x="18" y="30" width="5" height="9" fill="#6a4528"/><path d="M20 2 7 20h26zM20 12 5 31h30z" fill="#2f7d3a"/><path d="M20 22 8 38h24z" fill="#3c8f45"/>',
    (c) => `<rect x="17.5" y="22" width="6" height="15" rx="2.5" fill="#f3e6c8"/><path d="M5 24a15 13 0 0 1 30 0z" fill="${c}"/><circle cx="14" cy="18" r="2.4" fill="#fff"/><circle cx="24" cy="15" r="2.8" fill="#fff"/><circle cx="29" cy="21" r="1.8" fill="#fff"/>`,
    () => '<path d="M20 38C18 26 8 20 4 8c10 2 14 10 16 18C22 16 28 8 36 6c-3 12-12 18-14 32z" fill="#3f9a3a" stroke="#2a7a2f" stroke-width="1.4"/>'],
  [() => '<rect x="16" y="10" width="9" height="28" rx="4.5" fill="#5aa05a"/><rect x="6" y="18" width="5" height="12" rx="2.5" fill="#5aa05a"/><rect x="6" y="26" width="13" height="4.5" rx="2" fill="#5aa05a"/><rect x="30" y="14" width="5" height="12" rx="2.5" fill="#5aa05a"/><rect x="22" y="22" width="13" height="4.5" rx="2" fill="#5aa05a"/><circle cx="20.5" cy="10" r="2.6" fill="#ff7aa8"/>',
    () => '<path d="M3 38 8 20l9-8 11 4 9 10-3 12z" fill="#c9753f"/><path d="M8 20l9-8 11 4-6 8z" fill="#e0a068"/>',
    () => '<path d="M0 34c8-14 14-14 20-6 6-8 14-8 20 6z" fill="#d9a85a" opacity=".9"/>'],
  [() => '<rect x="18" y="31" width="5" height="8" fill="#6a4528"/><path d="M20 2 8 18h24zM20 12 5 30h30z" fill="#3c7a62"/><path d="M20 2 14 10h12zM20 12 12 22h16z" fill="#fff"/>',
    () => '<g stroke="#bfe6ff" stroke-width="2.5" stroke-linecap="round"><path d="M20 4v32M5 12l30 16M35 12 5 28"/></g><circle cx="20" cy="20" r="3.5" fill="#fff"/>',
    () => '<ellipse cx="20" cy="30" rx="18" ry="9" fill="#fff"/><ellipse cx="14" cy="28" rx="8" ry="4" fill="#e6f2fb"/>'],
  [() => '<path d="M6 38 14 6l6 22 6-16 8 26z" fill="#4a3a40"/><path d="M14 6l-3 14h6zM26 12l-3 10h6z" fill="#ff7a2a"/>',
    () => '<path d="M20 2 28 18 20 38 12 18z" fill="#ff6a2a"/><path d="M20 2 28 18 20 22z" fill="#ffc04a"/><path d="M6 38 10 24 16 38zM30 38l4-14 4 14z" fill="#ff8a3a"/>',
    () => '<ellipse cx="20" cy="30" rx="18" ry="8" fill="#2a1a1e"/><ellipse cx="20" cy="30" rx="14" ry="5.5" fill="#ff6a1a"/><ellipse cx="17" cy="29" rx="6" ry="2.4" fill="#ffc04a"/>'],
  [(c) => `<rect x="17.5" y="22" width="6" height="15" rx="2.5" fill="#cfe9ff"/><path d="M5 24a15 13 0 0 1 30 0z" fill="${c}"/><circle cx="14" cy="18" r="2.4" fill="#fff"/><circle cx="25" cy="16" r="2.4" fill="#fff"/>`,
    () => '<path d="M20 2 23 17 38 20 23 23 20 38 17 23 2 20 17 17z" fill="#fff6c8"/>',
    (c) => `<rect x="19" y="18" width="2.6" height="21" rx="1.2" fill="#2a8a7a"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${20 + Math.cos(a * Math.PI / 180) * 6.5}" cy="${14 + Math.sin(a * Math.PI / 180) * 6.5}" r="5" fill="${c}"/>`).join('')}<circle cx="20" cy="14" r="3.6" fill="#fff"/>`],
  [() => '<g fill="#ffc61a" stroke="#c98a10" stroke-width="1.6"><path d="M11 8l8 4v9l-8 4-8-4v-9z"/><path d="M27 15l8 4v9l-8 4-8-4v-9z"/><path d="M11 25l8 4v8l-8 3-8-3v-8z"/></g>',
    () => '<rect x="12" y="8" width="16" height="30" fill="#f2c14a" stroke="#b8860b" stroke-width="1.5"/><rect x="8" y="4" width="24" height="6" rx="2" fill="#ffd66a" stroke="#b8860b" stroke-width="1.5"/><rect x="8" y="36" width="24" height="4" rx="2" fill="#ffd66a"/>',
    (c) => `<rect x="19" y="18" width="2.6" height="21" rx="1.2" fill="#7aa83a"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${20 + Math.cos(a * Math.PI / 180) * 6.5}" cy="${14 + Math.sin(a * Math.PI / 180) * 6.5}" r="5" fill="${c}"/>`).join('')}<circle cx="20" cy="14" r="4" fill="#ff8a00"/>`],
];
const PETAL = [['#ff7eb6', '#ffffff', '#b98cff', '#ffd23a'], ['#e0453a', '#f29a3a', '#d05a9a'], ['#ff7aa8'], ['#9fd8ff'], ['#ffc04a'], ['#5ef0ff', '#ff7ad9', '#a78bff'], ['#ffd23a', '#ff9f43']];
const FXN = ['pollen', 'leaf', 'sand', 'snow', 'ember', 'fly', 'mote'];
const CRIT = [
  '<svg viewBox="0 0 40 30"><g class="wing"><ellipse cx="13" cy="12" rx="11" ry="9" fill="#ff7eb6"/><ellipse cx="27" cy="12" rx="11" ry="9" fill="#ffd23a"/></g><rect x="19" y="6" width="2.4" height="18" rx="1.2" fill="#3b1f6b"/></svg>',
  '<svg viewBox="0 0 40 24"><path d="M2 12c6-8 12-8 18 0 6-8 12-8 18 0-6-3-12-2-18 4-6-6-12-7-18-4z" fill="#3a4a6a"/></svg>',
  '<svg viewBox="0 0 40 24"><path d="M2 12c6-8 12-8 18 0 6-8 12-8 18 0-6-3-12-2-18 4-6-6-12-7-18-4z" fill="#5a3a22"/></svg>',
  '<svg viewBox="0 0 40 24"><path d="M2 12c6-8 12-8 18 0 6-8 12-8 18 0-6-3-12-2-18 4-6-6-12-7-18-4z" fill="#ffffff" stroke="#b8d8f0" stroke-width="1.5"/></svg>',
  '<svg viewBox="0 0 40 24"><path d="M2 14 8 4l6 8 6-8 6 8 6-8 6 10-8 2-4-4-4 6-4-6-4 6-4-6z" fill="#1a1218"/></svg>',
  '<svg viewBox="0 0 40 30"><g class="wing"><ellipse cx="13" cy="12" rx="11" ry="9" fill="#cfe6ff"/><ellipse cx="27" cy="12" rx="11" ry="9" fill="#e8d8ff"/></g><rect x="19" y="6" width="2.4" height="18" rx="1.2" fill="#8f7bff"/></svg>',
  '<svg viewBox="0 0 40 30"><g class="wing"><ellipse cx="13" cy="12" rx="11" ry="9" fill="#ffd23a"/><ellipse cx="27" cy="12" rx="11" ry="9" fill="#ffa41a"/></g><rect x="19" y="6" width="2.4" height="18" rx="1.2" fill="#6b3a00"/></svg>',
];

export function createMap(els, api) {
  const { scroller, inner, title, jump } = els;
  const S = { W: 360, H: 0, mounted: new Set(), cur: 1, raf: 0, tween: null, zones: [], lastZ: -1 };
  const yOf = (i) => S.H - BOT - (i * STEP + Math.floor(i / ZN) * ZGAP);
  const xOf = (i) => S.W / 2 + Math.sin(i * 0.9) * S.W * 0.27;
  const zTop = (z) => (z === ZC - 1 ? 0 : yOf(z * ZN + ZN - 1) - (STEP + ZGAP) / 2);
  const zBot = (z) => (z === 0 ? S.H : yOf(z * ZN) + (STEP + ZGAP) / 2);
  const pathD = (pts) => { let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2; d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`; } return d; };

  function mountZone(z) {
    const el = S.zones[z]; if (S.mounted.has(z)) return; S.mounted.add(z);
    const w = z % 7, T = THEMES[w], r = mulberry32(z * 977 + 5), top = zTop(z), h = zBot(z) - top, i0 = z * ZN, i1 = Math.min(LEVEL_COUNT - 1, z * ZN + ZN - 1);
    const unlocked = api.unlocked(), cur = Math.min(unlocked, LEVEL_COUNT);
    // scenery along both margins
    let deco = '';
    const kinds = D[w], petals = PETAL[w];
    for (let k = 0; k < 64; k++) {
      const left = k % 2 === 0, x = left ? r() * S.W * 0.2 : S.W - r() * S.W * 0.2 - 20, y = r() * h, sz = 28 + r() * 34, kind = Math.floor(r() * 3), c = petals[Math.floor(r() * petals.length)];
      const glow = w === 4 || w === 5 || w === 6 ? ' glow' : '';
      deco += `<svg class="deco sway${glow}" style="left:${x}px;top:${y}px;width:${sz}px;animation-delay:${(-r() * 4).toFixed(2)}s;animation-duration:${(3 + r() * 3).toFixed(2)}s" viewBox="0 0 40 40">${kinds[kind](c, r)}</svg>`;
    }
    // ambient particles + a critter
    let fx = '';
    for (let k = 0; k < 18; k++) fx += `<i style="--x:${(r() * 100).toFixed(1)}%;--y:${(r() * 100).toFixed(1)}%;--d:${(-r() * 12).toFixed(2)}s;--t:${(7 + r() * 8).toFixed(2)}s;--s:${(0.6 + r() * 0.9).toFixed(2)}"></i>`;
    let crit = ''; for (let k = 0; k < 2; k++) crit += `<span class="crit" style="top:${(r() * 80 + 5).toFixed(0)}%;animation-delay:${(-r() * 20).toFixed(1)}s;animation-duration:${(22 + r() * 14).toFixed(0)}s;--w:${(30 + r() * 14).toFixed(0)}px">${CRIT[w]}</span>`;
    // path
    const a = Math.max(0, i0 - 1), b = Math.min(LEVEL_COUNT - 1, i1 + 1), pts = [];
    for (let i = a; i <= b; i++) pts.push([xOf(i), yOf(i) - top]);
    const D1 = pathD(pts);
    const doneIdx = Math.min(b, cur - 1), dpts = pts.slice(0, Math.max(0, doneIdx - a + 1));
    const doneD = dpts.length > 1 ? pathD(dpts) : '';
    let nodes = '';
    for (let i = i0; i <= i1; i++) {
      const lv = LEVELS[i], n = lv.n, st = api.stars(n), locked = n > unlocked, isCur = n === cur;
      const cls = ['node', lv.boss ? 'boss' : '', lv.big ? 'big' : '', locked ? 'locked' : '', isCur ? 'cur' : '', st ? 'done' : '', n >= 100 ? 'n3' : ''].join(' ');
      const stars = [0, 1, 2].map((q) => `<i class="${q < st ? 'on' : ''}">${api.icons.star}</i>`).join('');
      const tag = lv.intro && lv.intro.key !== 'basic' && !locked ? `<span class="newtag">${lv.intro.title}</span>` : (lv.boss && !locked ? `<span class="newtag boss">${lv.boss.kind === 'queen' ? '' : lv.boss.name}</span>` : '');
      nodes += `<button class="${cls} int" data-n="${n}" style="left:${xOf(i)}px;top:${yOf(i) - top}px;--w:${w}">${lv.boss ? `<em>${api.icons.crown}</em>` : ''}${lv.big ? '<u>BIG</u>' : ''}<b>${locked ? api.icons.lock : n}</b><span class="nst">${locked || lv.big ? (lv.big && !locked ? stars : '') : stars}</span>${isCur ? `<s class="beepin">${api.icons.bee}</s>` : ''}${tag}</button>`;
    }
    el.innerHTML = `<div class="zdeco">${deco}</div><div class="zfx fx-${FXN[w]}">${fx}</div><div class="zcrit">${crit}</div><svg class="mappath" width="${S.W}" height="${h}" viewBox="0 0 ${S.W} ${h}"><path d="${D1}" class="pbg"/><path d="${D1}" class="ptodo"/>${doneD ? `<path d="${doneD}" class="pdone"/>` : ''}</svg>${nodes}`;
    el.querySelectorAll('.node').forEach((bt) => { bt.onclick = () => api.onPick(+bt.dataset.n, bt); });
    gsap.fromTo(el.querySelectorAll('.node:not(.locked)'), { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: 0.012, ease: 'back.out(2.2)', clearProps: 'opacity' });
  }
  function unmountZone(z) { if (!S.mounted.delete(z)) return; S.zones[z].innerHTML = ''; }

  function update() {
    S.raf = 0;
    const sc = scroller.scrollTop, ch = scroller.clientHeight, lo = sc - ch * 1.1, hi = sc + ch * 2.1;
    let mid = 0;
    for (let z = 0; z < ZC; z++) {
      const top = zTop(z), bot = zBot(z);
      if (bot > lo && top < hi) mountZone(z); else unmountZone(z);
      if (top <= sc + ch * 0.5 && bot > sc + ch * 0.5) mid = z;
      if (S.mounted.has(z)) { const dz = S.zones[z].firstChild; if (dz) dz.style.transform = `translate3d(0,${((sc + ch / 2 - (top + bot) / 2) * 0.07).toFixed(1)}px,0)`; }
    }
    if (mid !== S.lastZ) { S.lastZ = mid; title.textContent = `World ${mid + 1} · ${zoneName(mid)}`; gsap.fromTo(title, { y: -6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }); inner.parentElement.dataset.world = mid % 7; }
    const target = curTarget();
    jump.classList.toggle('on', Math.abs(sc - target) > ch * 1.0);
  }
  const curTarget = () => Math.max(0, Math.min(S.H - scroller.clientHeight, yOf(Math.min(S.cur, LEVEL_COUNT) - 1) - scroller.clientHeight * 0.55));
  const schedule = () => { if (!S.raf) S.raf = requestAnimationFrame(update); };
  scroller.addEventListener('scroll', schedule, { passive: true });
  for (const ev of ['pointerdown', 'wheel', 'touchstart']) scroller.addEventListener(ev, () => { S.tween?.kill(); S.tween = null; }, { passive: true });

  function scrollTo(y, dur = 1.3) {
    S.tween?.kill();
    const o = { v: scroller.scrollTop };
    S.tween = gsap.to(o, { v: y, duration: dur, ease: 'power3.inOut', onUpdate: () => { scroller.scrollTop = o.v; } });
  }
  jump.onclick = () => scrollTo(curTarget(), Math.min(2.2, 0.7 + Math.abs(scroller.scrollTop - curTarget()) / 6000));

  return {
    open(cur) {
      S.cur = cur; S.W = scroller.clientWidth || 360; S.H = TOP + BOT + (LEVEL_COUNT - 1) * STEP + (ZC - 1) * ZGAP;
      S.mounted.clear(); S.lastZ = -1; S.tween?.kill();
      inner.style.height = S.H + 'px';
      let html = '';
      for (let z = 0; z < ZC; z++) {
        const w = z % 7, c0 = ZCOL[w], cu = ZCOL[(z + 1) % 7], cd = ZCOL[(z + 6) % 7];
        html += `<div class="zone w${w}" data-z="${z}" style="top:${zTop(z)}px;height:${zBot(z) - zTop(z)}px;background:linear-gradient(180deg,${mixHex(c0, ZCOL[(z + 1) % 7], 0.5)} 0%,${c0} 18%,${c0} 82%,${mixHex(c0, ZCOL[(z + 6) % 7], 0.5)} 100%)"></div>`;
        void cu; void cd;
      }
      for (let z = 0; z < ZC; z++) {
        const y = z === 0 ? S.H - BOT + 70 : zBot(z), T = THEMES[z % 7];
        html += `<div class="zbanner" style="top:${y}px;--c1:${T.accent};--c2:${T.accent2}"><small>World ${z + 1} · Levels ${z * ZN + 1}–${Math.min(LEVEL_COUNT, z * ZN + ZN)}</small>${zoneName(z)}</div>`;
      }
      inner.innerHTML = html;
      S.zones = [...inner.querySelectorAll('.zone')];
      const t = curTarget();
      scroller.scrollTop = Math.min(S.H - scroller.clientHeight, t + Math.min(2200, scroller.clientHeight * 2.4));
      update();
      scrollTo(t, 1.5);
    },
    refreshCur(cur) { S.cur = cur; },
  };
}
