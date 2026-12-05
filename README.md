# Honey Rush 🐝

An original crowd-multiplier arcade game: launch a stream of glowing bees from your straw hive, steer them through nectar gates to multiply the swarm, and overwhelm the hornet nest before the hornets reach your hive.

**Play:** https://rajpootatif160-spec.github.io/honey-rush/

## Twists
- **Math gates with traps**: `+N` / `×N` grow the swarm; `÷N` and `−N` traps shrink it (a `−N` gate swallows N bees, then breaks).
- **Drifting and flip gates**: some gates slide across the lane, and flip gates switch between ×3 and ÷2 on a timer.
- **Nectar elements**: Ember, Frost and Bloom gates recolor bees. Ember beats Bloom, Bloom beats Frost, Frost beats Ember: double damage on a counter, half on a weak match.
- **Wax walls and thorn wheels**: walls soak up N bees before they break; spinning thorn wheels patrol the lane.
- **Royal Bee champion**: kills charge a meter; release a giant Royal Bee that tanks hits and smashes for 30×.
- **Bosses**: a mini-boss every 5th level and a **BIG boss every 20th**. Bosses scale with the level (more HP, faster and wider ground slams) and come in kinds: single queens, twins, **splitting queens** (each half splits again), **Brood Mothers** that keep laying eggs and spawnlings, trios, and the multi-phase BIG bosses (shield windows, lane sweeps with a safe gap, summons) with a boss cinematic and victory slow-mo.

**300 levels**, generated procedurally with a calibrated difficulty curve (`tests/calibrate.mjs`, output in `src/hptable.js`), across **7 living worlds** (meadow, forest, desert canyon, snowy peaks, lava cave, night garden, royal hive). Each has its own ground and track textures, props, lighting, fog, sky (drifting clouds, stars, sun/moon), particles (pollen, leaves, sand, snow, embers, fireflies), swaying grass and critters. The level map is an illustrated scrolling path of 15 themed zones, virtualised so only the zones near the viewport are mounted. A star rating per level, coins and three upgrades (fire rate, starting swarm, royal charge), all saved locally (old saves keep working).

## Tech
Vite + Three.js with instanced meshes (up to 900 bees), WebAudio + Kenney CC0 sounds, gsap UI transitions, and vibration haptics on Android.
The game sim (`src/sim.js`) is deterministic and separate from rendering, so the tests can run it headless.

```
npm i
npm run dev
npm run build
node tests/sim.mjs        # gate math, combat, boss mechanics, all 300 levels beaten by the bot
node tests/calibrate.mjs  # regenerates src/hptable.js (HP per level) against the bot
node tests/e2e.mjs URL    # Playwright: plays level 1 to a win via pointer input, no console errors
```
