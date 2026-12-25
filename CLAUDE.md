# Notes for AI coding assistants

- Start with README.md, docs/ARCHITECTURE.md (code map, load-order rules, how-tos) and
  docs/DESIGN.md (rules and numbers).
- Run `npm test` before saying a change works. It needs Chromium (`npx playwright install chromium`)
  or `CHROME_PATH` pointing at Chrome. Add or update a check in `tests/` for every behaviour change.
- The game files in `js/` are classic scripts sharing one global scope. Follow the four load-order
  rules in docs/ARCHITECTURE.md. Do not convert to ES modules unless asked.
- Old saves must keep loading (`localStorage` key `patakha-karts-v1`).
- Mobile first: touch targets of at least 44 px; the page tests cover 390×700 portrait and
  844×390 landscape.
- No `alert`, `confirm` or `prompt`. In-game buttons are `div role="button"`, not `<button>`.
- UI text is casual "bro" English and short.
- The game is original: never copy names, art, sounds, maps or code from other games.
- When a rule or number changes, update docs/DESIGN.md in the same change. Run `npm run format`.
