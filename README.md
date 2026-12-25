# Patakha Karts

An original 3D kart battle game that runs in the browser. Drive around a sunset island, grab gems
for 9 weapons, boost with nitro and battle up to 7 bots in timed rounds. It works with touch
(3 control styles and a movable button layout) and keyboard, and has a map builder with shareable
map codes.

Built with plain JavaScript and [three.js](https://threejs.org) r128. There is no framework and no
bundler: the game is a set of classic scripts that `index.html` loads in order.

- **Live demo:** https://claude.ai/artifact/BsCKB76JB4pu7osUSfgZcp
- **Status:** playable prototype (v0.5). Next steps are in [docs/ROADMAP.md](docs/ROADMAP.md).

## Quick start

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

**Play it on your phone:** run `HOST=0.0.0.0 npm run dev` (Windows PowerShell:
`$env:HOST="0.0.0.0"; npm run dev`). Then open `http://<your computer's IP>:5173` on a phone that is
on the same Wi-Fi.

## Controls

| Action      | Keyboard       | Touch                                         |
| ----------- | -------------- | --------------------------------------------- |
| Steer       | A / D or ← / → | Left / Right buttons, or the joystick         |
| Gas         | W or ↑         | Automatic in Auto drive; Gas button; joystick |
| Brake, back | S or ↓         | Brake button, or pull the joystick down       |
| Fire        | Space          | Fire                                          |
| Nitro       | Shift or E     | Nitro, when its ring is full                  |
| Pause       | P or Esc       | Pause button (top middle)                     |

Touch has three control styles (Settings → Controls): **Auto drive** (default, the kart drives
itself and you steer), **Buttons** and **Joystick**. Menu → **Controls** opens the layout editor:
drag any button, change its size (40–140 px) and opacity, reset, or mirror everything with
Lefty mode. Each style keeps its own layout.

## Commands

| Command             | What it does                                                 |
| ------------------- | ------------------------------------------------------------ |
| `npm run dev`       | Local server at http://localhost:5173                        |
| `npm run build`     | Writes `dist/index.html`, one file you can upload anywhere   |
| `npm test`          | All browser tests: game, page and build                      |
| `npm run test:game` | Gameplay suite: physics, all weapons, bots, controls, editor |
| `npm run test:page` | Screen sizes, saving, broken saves, themes, error messages   |
| `npm run test:dist` | Builds `dist/index.html` and plays it                        |
| `npm run format`    | Formats the code with Prettier                               |

The tests use [Playwright](https://playwright.dev). Before the first run:

```bash
npx playwright install chromium
```

To use a Chrome you already have, set `CHROME_PATH`, for example
`CHROME_PATH="/usr/bin/google-chrome" npm test`. Add `HEADED=1` to watch the browser.
Screenshots go to `tests/shots/`.

## Project layout

```
index.html          Page shell: loads the CSS, three.js, then js/01 … js/17 in order
css/page.css        The page around the game: sizing, the map code row, light/dark theme
css/game.css        In-game UI (HUD, menus, settings, touch controls, editor), all under #g
js/01-config.js     SET (settings), the settings schema, loading saved data
js/02-scene.js      Renderer, scene, cameras, sky, lights, mesh and material helpers
js/03-audio.js      Music and sound effects (WebAudio, no audio files)
js/04-island.js     The island scenery
js/05-map.js        Map pieces, ground height, rebuild() and the default map
js/06-effects.js    Particles, rings, explosions
js/07-karts.js      The 8 karts and spawn()
js/08-weapons.js    The weapons table (WPN)
js/09-combat.js     Game state, damage, kills, weapon effects, gems and boost pads
js/10-physics.js    Kart driving physics and collisions
js/11-ai.js         Bot brains
js/12-controls.js   Touch controls, button layouts, saving
js/13-settings.js   Sliders, the layout editor, the Settings panel
js/14-menus.js      Menu, pause and results screens
js/15-editor.js     Map builder and map codes
js/16-match.js      Starting, ending and pausing a match
js/17-main.js       Keyboard, camera, the main loop and boot()
tools/serve.mjs     Dev server (no dependencies)
tools/build.mjs     Single-file build to dist/index.html
tests/              Playwright tests, written as plain Node scripts
docs/               Game design, architecture notes, roadmap
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing code, and
[docs/DESIGN.md](docs/DESIGN.md) for the game rules and numbers.

## Sharing a build

`npm run build` writes `dist/index.html`. The CSS and game code are inside that file. three.js r128
(from cdnjs) and the Tabler icon font (from jsDelivr) load from public CDNs, so players need an
internet connection.

- **itch.io:** zip the `dist` folder so `index.html` is at the top of the zip. Create a new project,
  set Kind of project to HTML, upload the zip and tick "This file will be played in the browser".
- **Netlify:** drag the `dist` folder onto https://app.netlify.com/drop.
- **Claude artifact:** ask Claude to publish `dist/index.html` as an artifact. The live demo was
  made this way.

## Saved data

The game keeps settings, button layouts and the current map in the player's own browser
(`localStorage`, key `patakha-karts-v1`). Nothing is sent anywhere. If you change what is saved,
old saves must still load: see "Saving" in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## License

No open-source license has been chosen yet, so all rights are reserved by the project owner.
Third-party code is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Patakha Karts is an original game. Do not add art, sounds, names or code copied from other games.
