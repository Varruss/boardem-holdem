# Board'em Hold'em

## Project

- **Vision:** Board'em Hold'em is a single-player strategy card game: poker on a Scrabble-style board. The player and a computer opponent take turns placing playing cards on a shared grid. Lines form poker hands, number cards deal damage, face cards give power-ups and Jokers are wild. Gold is both health and the currency for buying Jokers between fights. It should feel like its own game, not a Balatro knock-off. It also has same-device and online two-player modes, a 9-fight run with bosses, and a practice fight that teaches the game.
- **Platform:** A web game (TypeScript + Vite) that anyone can play from a link. It is hosted on Firebase Hosting at https://boardem-holdem.web.app, and online play uses a Firebase Realtime Database.
- **Stack:** TypeScript, Vite, Vitest (with happy-dom), and Firebase. `README.md` has the commands, hosting and database setup; the code is in `src/`, one file per part of the game, each test file next to the file it tests.

## Commands

- `npm install`, then `npm run dev` to play locally
- `npm test` to run the tests
- `npm run build` to type-check and build into `dist/`
- `npm run simulate` and `npm run versus` for balance checks (slow; see `README.md`)
- `npm run deploy` to test, build and publish to Firebase Hosting

## Keeping PLAN.md

`PLAN.md` is the project's running plan and history. Read it at the start of a session and update it when something changes:

- **The app:** what it does and why.
- **Done:** features that work, newest last, one line each.
- **Next:** what to build next, in order.
- **Decisions:** each significant choice, with the reason and the alternatives considered.
- **Problems:** bugs that took real effort, their cause, and the fix.

Keep entries short and dated. Don't invent progress or reasons.

## Preferences

- **Collaboration style:** Explained. Write the code, but explain what you are doing and why, so I understand it.
- **Standing corrections:**
  - Be specific: break each planned feature into small steps, each with a "done when" line, and keep a clear end goal for the game in `PLAN.md`. When a new feature comes up, spell out its steps and how it fits the end goal before building. Keep the Next list growing as ideas come in.
  - If I report a problem with a change, try to fix it first; revert only if it can't be resolved.
- **Learning:**
  - Stop and explain when I ask, then ask me a question to check that I understood.
  - In general: summarize topics, then quiz me with flashcards or practice problems.
