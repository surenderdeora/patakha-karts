# Patakha Karts: game design

This is the current design of the prototype. The numbers here match the code; if you change one,
update this file in the same commit.

## Concept

A short, loud kart brawl. Up to 8 karts (you plus 1–7 bots) drive around a round sunset island,
pick up gems that give a random weapon, and try to "smoke" each other. The kart with the most
smokes when time runs out wins.

- **Name:** Patakha Karts ("patakha" = firecracker).
- **Tone:** casual, friendly "bro" English in all UI text ("Nitro still charging, chill",
  "Keep it inside the fence"). Short lines, no long instructions.
- **Originality:** everything is made in code (meshes, music, sounds). Do not copy names, art,
  maps or code from other kart games.

## A match

| Rule             | Value                                                         |
| ---------------- | ------------------------------------------------------------- |
| Match length     | 1, 2 (default) or 3 minutes                                   |
| Bots             | 1–7 (default 4): Raju, Pinky, Tiger, Chotu, Bunty, Golu, Mini |
| Health           | 100 per kart                                                  |
| Score            | +1 for every kart you smoke                                   |
| Respawn          | 2.6 s after being smoked                                      |
| Spawn protection | 1.5 s, the kart blinks                                        |
| Countdown        | 3, 2, 1, Go (karts frozen until Go)                           |
| Last 10 seconds  | warning toast, timer turns red                                |
| End              | "Time's up!" banner, then the results card with your rank     |

## Driving

Arcade physics in `js/10-physics.js` (`drive()`), constants in `js/09-combat.js`.

| Constant           | Value                                        |
| ------------------ | -------------------------------------------- |
| Top speed `TOP`    | 15 (× Kart speed setting: 0.8 / 1 / 1.2)     |
| Bot top speed      | × 0.88 / 0.95 / 1.0 by difficulty            |
| Acceleration `ACC` | 18                                           |
| Braking `BRK`      | 30                                           |
| Reverse top speed  | 6                                            |
| Grip `GRIP`        | 7.5 (sideways speed decay, lets karts drift) |
| Turn rate `TURN`   | 2.3 rad/s (× Steering feel 0.5–1.5)          |
| Gravity `GRAV`     | 22                                           |
| Ramps              | 4.4 wide, 8 long, 2.2 high                   |

### Nitro

- The nitro bar fills by itself: 5 per second, 15 per second while drifting. Full is 100.
- Blue boost pads add +35 nitro, at most once every 1.5 s per kart.
- Nitro only fires when the player presses the Nitro button (or Shift/E) with a full bar.
- Nitro lasts 2.2 s at 1.45× top speed, with blue flames and the camera pulling back.

## Weapons

Gems give a random weapon. A gem comes back 6 s after it is taken. One weapon at a time; the Fire
button shows which one you hold.

| Weapon        | What it does                                                                |
| ------------- | --------------------------------------------------------------------------- |
| Rocket        | Homing rocket. 100 on a direct hit, splash up to 40 in a 4.5 radius         |
| Triple rocket | Three rockets in a fan                                                      |
| Gatling       | 2.4 s burst, 20 per bullet                                                  |
| Mine          | Dropped behind you. 90 to the kart that hits it, splash up to 45 (radius 5) |
| Laddoo bomb   | Lobbed bomb. Big blast: up to 100 in a radius of 7                          |
| Spinner       | Blades spin around you for 6 s, 30 per hit                                  |
| Zapper        | Lightning: 70 to the closest kart in range, then chains for 40 to the next  |
| Shockwave     | 35 to karts around you and pushes them away                                 |
| Shield        | Blocks all damage for 6 s                                                   |

Each weapon in `WPN` (`js/08-weapons.js`) has `use(kart)` and `ai(distance, angle, time, tolerance)`;
the bot fires when `ai()` returns true.

## Bots

`brain()` in `js/11-ai.js` steers toward the nearest target or gem, aims with an error that depends
on difficulty, gets unstuck by reversing, and uses nitro and weapons.

| Difficulty | Speed | Aim tolerance | Reaction | Aim error |
| ---------- | ----- | ------------- | -------- | --------- |
| Chill      | 0.88  | 0.20 rad      | 1.6 s    | 0.32      |
| Normal     | 0.95  | 0.32 rad      | 1.0 s    | 0.16      |
| Savage     | 1.00  | 0.45 rad      | 0.5 s    | 0.05      |

## Controls

- **Keyboard:** WASD or arrows, Space fire, Shift or E nitro, P or Esc pause.
- **Touch, 3 styles:** Auto drive (default: always accelerating, Left/Right/Brake), Buttons (Gas,
  Brake, Left, Right), Joystick (analog steering, pull down to brake). All have Fire and Nitro.
- **Layout editor** (menu → Controls): drag buttons, select one to change size (40–140 px) and
  opacity (20–100 %), Reset, Done. Each control style keeps its own layout. Lefty mode mirrors it.
  Buttons are always kept fully on screen.
- Buttons have a 10 px larger invisible touch area so near misses still count.

## Arena and map builder

- Round island, fence at radius 40.
- Pieces: Tree `T`, Rock `R`, Crate `C`, Tyres `Y`, Bumper `B`, Ramp `M`, Nitro pad `P`, Gem `G`.
- Build a map from the menu: pick a piece, tap to place, tap the same spot again to rotate 45°,
  Eraser to remove. Up to 80 pieces, inside the fence. A map needs at least one gem to play.

### Map code format

```
PK3:T12,-5;M15,-16,60;G0,0;P5,9,90
```

`PK3:` then pieces separated by `;`. Each piece is its letter, then `x,z` in metres from the
centre, then an optional rotation in degrees. Pieces outside the fence and anything past 80 pieces
are dropped when a code is loaded; a code with an unknown letter is rejected.

## Settings

| Tab      | Setting         | Values                                   |
| -------- | --------------- | ---------------------------------------- |
| Sound    | Music vibes     | 0–1 (0.45)                               |
|          | SFX boom        | 0–1 (0.8)                                |
|          | Engine roar     | 0–1 (0.4)                                |
|          | Mute all        | on/off                                   |
| Graphics | Graphics juice  | Potato, Smooth (phones), Ultra (desktop) |
|          | Color pop       | 0–1 (0.7)                                |
|          | Screen shake    | on/off                                   |
|          | Camera distance | 0.8–1.4 (1)                              |
|          | Show FPS        | on/off                                   |
| Controls | Control style   | Auto drive, Buttons, Joystick            |
|          | Steering feel   | 0.5–1.5 (1)                              |
|          | Lefty mode      | on/off                                   |
| Game     | Kart speed      | Chill, Normal, Fast                      |
|          | Bot squad       | 1–7 (4)                                  |
|          | Bot brains      | Chill, Normal, Savage                    |
|          | Match length    | 1, 2, 3 min                              |
|          | Health bars     | on/off                                   |

## Look and sound

- Warm sunset palette: peach sky, pink-orange haze, low-poly trees, palms, mushrooms, a lighthouse
  and lamps that glow.
- Camera behind and above the kart. It widens on tall phone screens so you can still see to the
  sides.
- Music and every sound are generated with WebAudio: a 112 BPM loop, engine hum, rockets, zaps,
  booms, pickups.
