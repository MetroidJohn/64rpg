# Spellcrafting (64rpg)

A spell-mixing RPG in a low-poly, N64-era style. Wander a field, get ambushed, and fight turn-based battles by mixing up to four elements (Fire, Ice, Lightning, Wind) into 69 different spells. Everything, models included, is built in code with Three.js (r128).

## How to run

There is no build step. The game is plain static files.

- Serve the folder and open it: `python3 -m http.server` then visit http://localhost:8000
- Or open `index.html` directly in a browser (most browsers allow this for classic scripts).

Three.js loads from cdnjs, so you need an internet connection.

## Structure

All game files are classic `<script>` files that share one global scope. `index.html` loads them in order, so a file can use anything declared in an earlier file at load time, and anything in any file from inside a function.

```
index.html            page markup and the script list (load order matters)
css/style.css         HUD and menu styles
js/util.js            tiny helpers ($, V, rnd, TAU)
js/spellbook.js       elements, the 69 spell recipes, names and costs
js/renderer.js        N64 look: low internal resolution, lights, textures, material helpers
js/layout.js          the map traced from the person's drawing: mountain line, paths, cave spot, boundSigned/clampBound
js/terrain.js         rolling ground (noise heights, mountains past the line), dirt overlay, flattening under battles, world group
js/landmarks.js       dirt paths, abandoned houses along them, the well, Sledge's homestead and shed, mountain peaks, cave mouth
js/world.js           the overworld field: trees, rocks, standing stones, collision
js/wizard.js          the player wizard model and player state (P)
js/creatures.js       Dustwing Moth and Fangcat: models and idle animations
js/sledge.js          Sledge, the boss: model and animation poses
js/enemies.js         enemy type table (TYPES) and spawning
js/effects.js         particles, projectiles, areas, zaps, damage numbers, targeting
js/spell-engine.js    the CAST table and the shared engine for 3 and 4 element mixes
spells/*.js           one file per spell, all 69 (see below)
js/casting.js         mixing slots, HUD, staff swing, cast()
js/input.js           keyboard, mouse, touch, camera
js/audio.js           tiny synth for sound effects
js/battle.js          encounters, turns, dodging, Moth and Fangcat attacks
js/sledge-attacks.js  Sledge's turn and attacks
js/progression.js     levels, EXP, level-up rewards, save, victory, defeat
js/npcs.js            84 town NPC models (NPC.list)
js/cave.js            G-07 guarding the cave until Sledge is beaten, and the cave maze (built in the main scene at x+1000)
js/cave-creatures.js  Cave Bat, Burrow Mole, Goblin: models, idles, attacks (cave encounters only)
js/main.js            main loop (runs last)
docs/spell-list.md    every 3 and 4 element spell
```

## Spells

Each spell has its own file in `spells/`, named after its elements in the fixed order fire, ice, lightning, wind, joined with `-` (for example `spells/fire-ice-wind.js` is Steam Tempest).

- The 14 one and two element spells define their animation directly: `CAST['fire+ice']=function(o){...}`.
- The 55 three and four element spells start as comment-only files and use the shared engine (`bigCast` in `js/spell-engine.js`).

To give a spell its own animation, edit only its file and define `CAST['<key>']=function(o){...}`, where `o.at` is the cast point and `o.dir` is the aim direction. The game uses it in place of the shared engine. Useful helpers: `proj`, `area`, `zap`, `puff`, `burst`, `lightAt`, `hurt`, `applyFX`, `aimTarget`, `alive`, `later`, `sfx` (see `js/effects.js` and `js/spell-engine.js`). Status effects on a creature `g`: `g.burn`, `g.slow`, `g.stun` (seconds).

## Testing helpers

The pink "+40 EXP" and "Reset progress" buttons at the top right are temporary test tools. `window.__game` exposes game state for headless tests.
