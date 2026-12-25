# Roadmap

What is left to turn the prototype into a finished game. Tick items off as you go.

## 1. Polish the web prototype

- [ ] Play on real phones (Android Chrome, iPhone Safari): frame rate on Smooth and Potato, touch
      layout, sound starting on first tap, turning the phone sideways. So far it was only tested in
      desktop Chrome with phone-sized screens.
- [ ] Balance weapons and bots from real matches (damage, gem respawn, bot aim per difficulty).
- [ ] Sound pass: music vs. effects levels, more variety in hit and kill sounds.
- [ ] A second built-in map, and a way to pick a map before a match.
- [ ] First-time tips for new players (what gems do, where Nitro is).

## 2. Code health

- [ ] Rename the short global names (`K`, `AK`, `GS`, `CD` …) to clear ones, one file at a time,
      keeping `npm test` green after each step. docs/ARCHITECTURE.md lists what each name means.
- [ ] After the renames, move to ES modules with a bundler such as Vite (imports instead of shared
      globals, hot reload).
- [ ] Upgrade three.js from r128. Expect changes around `outputEncoding` (now `outputColorSpace`),
      light intensity units (changed in r155) and shader chunk names.
- [ ] Keep CI green (`.github/workflows/test.yml` runs every test on each push).

## 3. Before a public web launch

Game portal rules change, so check their current developer docs. When this was researched in
December 2026:

- **CrazyGames:** free, no exclusivity. Games go through a QA review, a full launch needs their
  SDK, ads may only come through their SDK, and new players should land straight in gameplay.
- **Poki:** curated (you apply), wants web exclusivity, and needs full-screen play on mobile.
- Check that the name "Patakha Karts" is free to use, write a privacy policy (today the game
  only stores settings on the player's device; an ads SDK changes that), and credit three.js and
  Tabler Icons (see THIRD_PARTY_NOTICES.md).
- A public beta on itch.io is a cheap way to get feedback first.

## 4. Multiplayer and the full game

- **Browser multiplayer:** a Node.js + WebSocket server that owns the match state, rooms of up to 8,
  prediction for your own kart and smoothing for the others. `drive()` and the `WPN` table can be
  reused on the server.
- **Full game:** the plan is Unity 6 + Photon Fusion 2, web build first, then the Play Store. Use
  docs/DESIGN.md as the spec and this prototype as the reference for feel and numbers.
