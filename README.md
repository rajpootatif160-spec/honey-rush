# Honey Rush 🐝

An original crowd-multiplier arcade game: launch a stream of glowing bees from your straw hive, steer them through nectar gates to multiply the swarm, and overwhelm the hornet nest before the hornets reach your hive.

**Play:** https://rajpootatif160-spec.github.io/honey-rush/

## Twists
- **Math gates with traps**: `+N` / `×N` grow the swarm; `÷N` and `−N` traps shrink it (a `−N` gate swallows N bees, then breaks).
- **Drifting and flip gates**: some gates slide across the lane, and flip gates switch between ×3 and ÷2 on a timer.
- **Nectar elements**: Ember, Frost and Bloom gates recolor bees. Ember beats Bloom, Bloom beats Frost, Frost beats Ember: double damage on a counter, half on a weak match.
- **Wax walls and thorn wheels**: walls soak up N bees before they break; spinning thorn wheels patrol the lane.
- **Royal Bee champion**: kills charge a meter; release a giant Royal Bee that tanks hits and smashes for 30×.
- **Hornet Queen bosses** every 5th level: she follows your swarm and telegraphs ground slams that wipe out bees in a radius.

35 levels across 7 worlds, a star rating per level, coins and three upgrades (fire rate, starting swarm, royal charge), all saved locally.

## Tech
Vite + Three.js with instanced meshes (up to 900 bees), WebAudio + Kenney CC0 sounds, gsap UI transitions, and vibration haptics on Android.
The game sim (`src/sim.js`) is deterministic and separate from rendering, so the tests can run it headless.

```
npm i
npm run dev
npm run build
node tests/sim.mjs        # gate math, combat, every level beaten by the bot
node tests/e2e.mjs URL    # Playwright: plays level 1 to a win via pointer input, no console errors
```
