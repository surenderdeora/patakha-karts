# Architecture

Read this before changing code. The game rules and numbers are in [DESIGN.md](DESIGN.md).

## How the code loads

`index.html` loads, in this order:

1. The Tabler icon font CSS, `css/page.css`, `css/game.css`.
2. A small inline script that turns an error during start-up into a message on the loading card.
3. `three.min.js` (r128 global build, gives `THREE`).
4. `js/01-config.js` … `js/17-main.js` as **classic scripts** (not ES modules).

All game files share **one global scope**. A top-level `const`, `let` or `function` in one file can be
used by every later file. The prototype started as a single script and was split into files in its
original order, so this works with no build step. It comes with four rules:

1. **Order matters.** At load time a file can only use names from itself and earlier files. Names
   from later files can be used inside functions that run later (event handlers, the main loop).
2. **Functions exist only after their file has loaded.** Never call a function from a later file at
   the top level of an earlier file.
3. **No duplicate top-level names across files.** A second `const X` is a SyntaxError that stops the
   whole later file.
4. **Adding a file:** pick its number, add its `<script src="js/…">` tag to `index.html` in that
   order. `tools/build.mjs` inlines every `js/*.js` tag it finds, so the build needs no change.

The last statement in `js/17-main.js` calls `boot()`. It runs once: it merges saved state, builds
the map (`rebuild()`), applies graphics settings, parks the karts for the menu (`park()`), draws the
menu (`setOv()`), builds the touch controls (`mkCtl()`) and starts `loop()`. When the page runs as a
Claude artifact, `window.claude.hot` hands the last state to `boot()` after a new version is
published, and `snapshot()` gives it settings, layouts, map and the map code field.

## Game states

`GS` is one of `menu`, `play`, `pause`, `over` (results), `set` (Settings panel), `layout`
(layout editor) or `edit` (map builder). `PREV` remembers whether Settings or the layout editor was
opened from the menu or from pause. `ui()` (`js/16-match.js`) shows and hides panels for the
current state.

## One frame

`loop(now)` in `js/17-main.js`:

1. `dt` = time since the last frame, clamped to 1–50 ms.
2. In `play`: the countdown runs while `CD > 0`, then "Time's up!" while `FIN > 0`, otherwise
   `step(dt)`. If the frame rate stays under 26, the player gets a one-time tip to lower graphics.
3. `step(dt)`: match timer, player input `pin()` → `drive()`, each bot `brain()` → `drive()`,
   `kk()` for kart-vs-kart bumps, `tick()` per kart (nitro, gatling, spinner, timers), `updP()`
   projectiles, `updB()` mines, `pick()` gems, `pads()` boost pads.
4. Particles and rings update, `pose()` updates each kart model (position, tilt, blinking, effects),
   `sunAt()` moves the shadow camera to the player, `cam(dt)` moves the camera, the HUD refreshes a
   few times per second (`hudTick()`), then `R.render()` with the play camera `C` or the top-down
   editor camera `EC`.

The tests drive the game with `batch(n)` (`tests/helpers.mjs`), which calls `loop()` n times with
fixed 16.7 ms steps and no drawing.

## Global names

The names are short because the code was first written for a small inline widget. Renaming is on
the roadmap; until then, this list is the map.

| File        | Names                                                                                                                                                                                                                                                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01-config   | `$` getElementById · `W` the game box `#g` · `D` degrees→radians · `rn(s)` random ±s/2 · `cl` clamp · `mob` touch device · `SET` settings · `SCHEMA` settings UI and validation · `SK` save key · `SAV` save read at load · `BOOT` 1 after boot · `PRW` wanted pixel ratio                                                         |
| 02-scene    | `R` renderer · `S` scene · `C` play camera · `EC` editor camera · `rs()` resize · `sun` light · `M()` cached material · `RB()` rounded box geometry · `mk()` mesh helper · `AR` arena radius 40 · `KR` kart radius                                                                                                                 |
| 03-audio    | `AU` music and sounds (`AU.init()`, `AU.sfx(name)`, `AU.tone()`) · `sfxAt(name,x,z)` sound by distance                                                                                                                                                                                                                             |
| 05-map      | `MAP` pieces `{t,x,z,r}` · `OB` colliders · `BP` boost pads · `PK` gems · `RM` ramps · `PIECES` letter → name · `gH(x,z)` ground height · `rebuild()` · `defMap()`                                                                                                                                                                 |
| 06-effects  | `emit()` particles · `ring()` · `blast()` · `shake` camera shake                                                                                                                                                                                                                                                                   |
| 07-karts    | `K` all 8 karts (`K[0]` is you) · `AK` karts in this match · `NM` names · `COL` colours · `spawn(k)`                                                                                                                                                                                                                               |
| 08-weapons  | `P` projectiles · `B` mines on the ground · `rocket()` · `WPN` weapons table · `WP` weapon names                                                                                                                                                                                                                                   |
| 09-combat   | `GS`, `PREV`, `T` time left, `CD` countdown, `FIN` end banner · `DIF` difficulty table · physics constants `TOP` `ACC` `BRK` `REV` `GRIP` `TURN` `GRAV` · `say()` toast · `fire(k)` · `nit(k)` nitro · `hurt(v,dmg,by)` · `die()` · `boom()` · `bijli()` zapper · `toofan()` shockwave · `updP()` · `updB()` · `pick()` · `pads()` |
| 10-physics  | `drive(k,dt,throttle,steer)` · `kk()` · `tick(k,dt)` · `pose(k,dt)`                                                                                                                                                                                                                                                                |
| 11-ai       | `brain(k,dt)` → `[throttle, steer]`                                                                                                                                                                                                                                                                                                |
| 12-controls | `IN` button input · `JS` joystick · `KB` keys held · `pin()` player input · `BTN` control elements · `DEFL` default layouts · `LAY` layouts per style · `save()` · `saveNow()` · `mkCtl()` · `styleBtn()` · `press()` · `uf()` fire button · `nbar()` nitro ring                                                                   |
| 13-settings | `slPut()` slider value · `layOpen()` · `mkLay()` · `mkSet()` · `apply(key)` · `gfxApply()` · `popApply()`                                                                                                                                                                                                                          |
| 14-menus    | `BT()` button HTML · `TIPS()` · `setOv()` menu/pause/results card · `act()`                                                                                                                                                                                                                                                        |
| 15-editor   | `GRD` grid · `PICO` palette icons · `editor()` · `edTap()` · `enc()` map → code · `dec(code)` code → map (throws if broken)                                                                                                                                                                                                        |
| 16-match    | `clearFx()` · `park()` · `start()` · `end()` · `pause()` · `resume()` · `quit()` · `ui()`                                                                                                                                                                                                                                          |
| 17-main     | `cam()` · `fvA()` portrait field of view · `sunAt()` · `hudTick()` · `step()` · `loop()` · `tags()` name tags · `boot()`                                                                                                                                                                                                           |

### The kart object

Each entry of `K` holds, among others: `name`, `bot`, `on` (in this match), position `x y z`,
heading `h` (radians, forward is `(sin h, cos h)`), velocity `vx vy vz`, `gr` (on the ground), `hp`,
`dead` (respawn timer), `inv` (spawn protection timer), `shield`, `wp` (weapon name or `null`),
`gun` (gatling timer), `chk` (spinner timer), `nitro` (0–100), `nit` (nitro timer), `dr`
(drifting), `pc` (boost pad cooldown), `sk` (bot speed factor), `score`, `m` (the model, a
`THREE.Group`) and `hb` (name tag and health bar). `spawn()` and `start()` set them.

## Saving

- `save()` waits 300 ms, then `saveNow()` writes `{ set, lay, map }` to `localStorage` under
  `SK = 'patakha-karts-v1'`. It is called from `apply()` (every settings change), the layout editor,
  `rebuild()` (every map change) and when the page is hidden.
- Loading is defensive: `setFrom()` checks each value against `SCHEMA` (type, range, allowed
  values), `layFrom()` checks layout numbers, and the map goes through `dec()`. Anything bad is
  ignored, so a broken save can never stop the game. `saveNow()` does nothing before `boot()`.
- **Changing what is saved:** keep reading the old shape, or move to a new key
  (`patakha-karts-v2`) and convert the old save once.

## Rendering

- three.js r128: sRGB output, ACES tone mapping, soft shadows. The sky shader is cloned into an
  environment map; the clone ends with `linearToOutputTexel()`, without which every lit mesh turns
  black.
- Pixel ratio by graphics setting: Potato 0.75, Smooth up to 1.5, Ultra up to 2. `rs()` also caps it
  so the canvas stays under about 2.4 million pixels.
- Grass and flowers are `InstancedMesh`. Name tags are sprites.
- `fvA()` widens the field of view when the game box is taller than it is wide (aspect under 0.7),
  so phones in portrait still see to the sides.

## UI

- All game UI is inside `#g` and styled by `css/game.css`. Buttons are `div role="button"`, not
  `<button>`, so a host page that styles `button` cannot break them (a test checks this).
- Touch control positions are fractions of the game box, placed with CSS `clamp()` so a button is
  never pushed off screen. `#tz` covers the lower part of the game during play so touches there do
  not scroll or zoom the page.
- No `alert`, `confirm` or `prompt`: sandboxed frames (Claude artifacts, game portals) block them.
  Clipboard writes happen only inside click handlers.
- The map code row under the game (`#crow`) is outside `#g`, styled by `css/page.css`.

## How to…

### Add a weapon

1. Add an entry to `WPN` in `js/08-weapons.js`: `use(k)` does the effect, `ai(n, a, t, tol)` tells
   bots when to fire. `n` is the distance to the target, `a` the angle off the kart's nose, `t` how
   far ahead the target is (negative means behind), `tol` the difficulty's aim tolerance.
2. Give it an icon in `ICO` (`js/12-controls.js`), using a [Tabler icon](https://tabler.io/icons)
   name.
3. Damage logic goes in `js/09-combat.js` next to `boom()` and `bijli()`; use `hurt()` so shields,
   spawn protection, hit markers and kill toasts keep working.
4. Add its test distance to the `setup()` table in `tests/game.test.mjs`.
5. Update the weapons table in `docs/DESIGN.md`.

### Add a map piece

1. Geometry and material in `js/05-map.js`, build it in `rebuild()`, give it a new letter in
   `PIECES`. Add a collider to `OB`, and handle it in `gH()` if it changes the ground height.
2. Add a palette icon in `PICO` (`js/15-editor.js`).
3. The letter is part of every map code, so never reuse or rename an old letter.

### Add a setting

1. A default in `SET` and a row in `SCHEMA` (`js/01-config.js`): `[key, label, 'r', min, max, step]`
   for a slider, `[key, label, 't']` for an on/off switch, `[key, label, 's', labels, values]` for
   segments.
2. React to it in `apply(key)` (`js/13-settings.js`).
3. It is saved, validated and shown in the Settings panel automatically.

### Change UI text

Strings sit where they are used (`say()`, `setOv()`, `TIPS()`, `mkSet()`). Keep the casual "bro"
tone and keep lines short; phones are the main screen.

## Tests

- `tests/helpers.mjs` starts `tools/serve.mjs` on a free port, launches Chromium with software
  WebGL (SwiftShader) and fails the run on any console error or failed request.
- `game.test.mjs` plays through every feature. `page.test.mjs` checks screen sizes, saving, broken
  saves, Claude artifact hot reload, themes, icons and error messages. `dist.test.mjs` builds and
  plays `dist/index.html`, serving the CDN files from `node_modules`.
- Tests read and set globals directly (`K[0].x = 0`). Renaming a global means updating the tests.
