// WebAudio: Kenney CC0 samples + small synths, a swarm buzz that swells with bee count, and haptics.
let ac = null, master = null, buzz = null, buzzGain = null;
let muted = localStorage.getItem('hr-muted') === '1';
const bufs = {}, last = {};
const FILES = ['click', 'coin', 'break', 'jump', 'land', 'match', 'swap', 'tland'];
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('hr-muted', m ? '1' : '0'); if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ac.currentTime, 0.05); }
function ctx() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ac.destination);
    FILES.forEach(async (n) => { try { const r = await fetch(`./sfx/${n}.ogg`); bufs[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch { } });
    // swarm buzz: two detuned saws through a lowpass, gain follows bee count
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain();
    o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 196; o2.frequency.value = 201;
    lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 2;
    lfo.frequency.value = 7; lg.gain.value = 120; lfo.connect(lg).connect(lp.frequency);
    buzzGain = ac.createGain(); buzzGain.gain.value = 0;
    o1.connect(lp); o2.connect(lp); lp.connect(buzzGain).connect(master);
    o1.start(); o2.start(); lfo.start(); buzz = { o1, o2, lp };
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
  return ac;
}
export const unlock = () => ctx();
function gate(name, ms) { const n = performance.now(); if (last[name] && n - last[name] < ms) return false; last[name] = n; return true; }
function play(name, { vol = 1, rate = 1, at = 0 } = {}) {
  const a = ctx(); if (!a || muted || !bufs[name]) return;
  const s = a.createBufferSource(); s.buffer = bufs[name]; s.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = vol; s.connect(g).connect(master); s.start(a.currentTime + at);
}
function tone(f, t0, dur, type = 'sine', vol = 0.1, f2) {
  const a = ctx(); if (!a || muted) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
const semi = (n) => Math.pow(2, n / 12);
export function setBuzz(units, active) {
  if (!ac || !buzzGain) return;
  const v = active ? Math.min(0.045, 0.006 + units / 900 * 0.04) : 0;
  buzzGain.gain.setTargetAtTime(v, ac.currentTime, 0.15);
  buzz.o1.frequency.setTargetAtTime(190 + Math.min(60, units / 15), ac.currentTime, 0.3);
  buzz.o2.frequency.setTargetAtTime(196 + Math.min(60, units / 15), ac.currentTime, 0.3);
}
export const sfx = {
  click() { play('click', { vol: 0.6, rate: 1.2 }); },
  fire() { if (gate('fire', 70)) tone(520 + Math.random() * 120, 0, 0.06, 'sine', 0.025, 900); },
  gate(good) { if (!gate('gate', 85)) return; if (good) { tone(880 * semi(Math.floor(Math.random() * 5) * 2), 0, 0.16, 'triangle', 0.05); } else tone(330, 0, 0.12, 'triangle', 0.035); },
  trap() { if (gate('trap', 120)) tone(160, 0, 0.18, 'sawtooth', 0.04, 90); },
  kill(big) { if (big) { play('break', { vol: 0.5, rate: 1.1 }); return; } if (gate('kill', 55)) play('coin', { vol: 0.16, rate: 1.4 + Math.random() * 0.5 }); },
  thud() { if (gate('thud', 90)) { tone(110, 0, 0.12, 'sine', 0.08, 60); play('land', { vol: 0.25, rate: 0.9 + Math.random() * 0.2 }); } },
  wall() { if (gate('wall', 80)) play('tland', { vol: 0.25, rate: 1.3 }); },
  wallBreak() { play('break', { vol: 0.8 }); tone(90, 0, 0.3, 'sine', 0.15, 45); },
  saw() { if (gate('saw', 120)) tone(1200, 0, 0.05, 'square', 0.02, 600); },
  warn() { tone(440, 0, 0.12, 'square', 0.04); tone(440, 0.18, 0.12, 'square', 0.04); },
  slam() { tone(70, 0, 0.5, 'sine', 0.28, 35); play('land', { vol: 0.9, rate: 0.6 }); play('break', { vol: 0.4, rate: 0.6 }); },
  champ() { play('swap', { vol: 0.8 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.06, 0.3, 'triangle', 0.07)); },
  hive() { tone(200, 0, 0.25, 'sawtooth', 0.06, 100); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.45, 'triangle', 0.08)); play('match', { vol: 0.7, at: 0.1 }); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.15, 0.4, 'triangle', 0.08)); },
  star(i) { tone(784 * semi(i * 4), 0, 0.5, 'sine', 0.12); tone(1568 * semi(i * 4), 0, 0.3, 'sine', 0.04); play('coin', { vol: 0.5, rate: 1 + i * 0.15 }); },
  coin() { if (gate('coinui', 40)) play('coin', { vol: 0.35, rate: 1.3 + Math.random() * 0.3 }); },
  buy() { play('match', { vol: 0.6 }); tone(1047, 0.05, 0.3, 'triangle', 0.08); },
  roar() { tone(95, 0, 1.0, 'sawtooth', 0.13, 42); tone(140, 0.05, 0.85, 'square', 0.05, 60); play('land', { vol: 0.8, rate: 0.5 }); },
  split() { tone(320, 0, 0.28, 'triangle', 0.1, 120); tone(520, 0.09, 0.26, 'triangle', 0.07, 200); play('break', { vol: 0.5, rate: 0.8 }); },
  bossDie(big) { tone(220, 0, big ? 1.4 : 0.8, 'sawtooth', 0.12, 38); play('break', { vol: 0.8, rate: big ? 0.5 : 0.7 }); tone(660, 0.1, 0.5, 'triangle', 0.06, 1300); },
  whoosh() { tone(300, 0, 0.35, 'sine', 0.05, 900); },
};
let hapticsOn = localStorage.getItem('hr-haptics') !== '0';
export const isHaptics = () => hapticsOn;
export const setHaptics = (v) => { hapticsOn = v; localStorage.setItem('hr-haptics', v ? '1' : '0'); };
export function buzzPhone(p) { if (!hapticsOn || !navigator.vibrate) return; const n = performance.now(); if (typeof p === 'number' && p < 20 && last.vib && n - last.vib < 90) return; last.vib = n; try { navigator.vibrate(p); } catch { } }
