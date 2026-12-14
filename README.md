# Board'em Hold'em

A strategy card game in the browser: poker on a Scrabble-style board. You take turns with the computer, with a friend on the same device, or with a friend online, placing playing cards on a shared grid. Lines of cards make poker hands that multiply damage and gold, and face cards have power-ups. Run out of gold and you lose. Against the computer, a run is 9 fights, with a boss every third fight. After each win a shop offers 3 Jokers, abilities that last the rest of the run, and you can buy one. A practice fight teaches the game step by step, and on phones the hand sits in a drawer under the board.

`PLAN.md` has the project's history, its decisions, and ideas for what to build next.

## Run it

You need [Node.js](https://nodejs.org) (the LTS version).

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

## Test

```bash
npm test
```

## Simulate

Simulated players play 200 whole runs each (9 fights and the shops after them) with different shopping habits, and a table shows how often each wins. It's for checking balance after changing prices, Jokers or the computer. Since the computer looks ahead it's slow: hours for every row. For a quicker check, run one row with fewer runs, or several rows in parallel, each in its own terminal:

```bash
npm run simulate
VITE_SIM_RUNS=100 VITE_SIM_ROWS="Buys a Joker" npm run simulate
```

(In PowerShell, set the variables first: `$env:VITE_SIM_RUNS=100; $env:VITE_SIM_ROWS="Buys a Joker"; npm run simulate`.)

## Build

```bash
npm run build
```

The finished site goes in `dist/`.

## Play it online

The game is hosted on Firebase Hosting at **https://boardem-holdem.web.app**, in the same Firebase project as online play (`firebase.json` and `.firebaserc` say where). It moved there on 2026-12-01 when Netlify's free plan ran out of publishes; the old address, https://card-clash-cs124.netlify.app, still shows the version of 2026-11-30.

To publish a new version (this runs the tests and builds first, so a broken game never goes live):

```bash
npm run deploy
```

The first time on a computer, sign in to Firebase with `npx firebase-tools login`, using the Google account that owns the project. On Windows PowerShell, if `npx` is blocked by "running scripts is disabled", use `npx.cmd` instead.

## Online play

Online games go through a Firebase Realtime Database (project `card-clash-ed59f`). Each game is a room at `rooms/<CODE>`. The settings in `src/firebaseStore.ts` only name the project; they aren't secret. What protects the database is its security rules, kept in `database.rules.json`: anyone with a 4-letter code can read and write that one room, nobody can list all rooms, and anything not shaped like a room is refused. To change them, edit `database.rules.json` and paste it into Firebase console → Realtime Database → Rules → Publish.

## Code layout

- `src/cards.ts`: cards, the deck, and shuffling.
- `src/game.ts`: the rules (where cards can go, damage, who wins) and the computer's move. No screen code, so it can be tested on its own.
- `src/main.ts`: draws the game and handles clicks.
- `src/rules.ts`: the Rules side panel.
- `src/poker.ts`: poker hands and their multipliers.
- `src/sprites.ts`: the pixel-art suits, coin, and shield.
- `src/dom.ts`: small helpers for building page elements.
- `src/jokers.ts`: what each Joker is (their effects are applied in `src/game.ts`).
- `src/kaleidoscope.ts`: the animated background.
- `src/run.ts`: a run of fights against the computer.
- `src/shop.ts`: the Joker shop after each win.
- `src/bosses.ts`: the bosses of fights 3, 6 and 9 and their rules.
- `src/practice.ts`: the scripted practice fight.
- `src/runSave.ts`: saving a run in the browser, so a reload doesn't lose it.
- `src/keepOnScreen.ts`: keeps the draggable practice box inside the window.
- `src/simulate.ts`: simulated players for balance checks (`npm run simulate`).
- `src/versus.ts`: plays one version of the computer against another (`npm run versus`).
- `src/online.ts`: online games: hosting, joining with a code, and sending moves through a room store.
- `src/firebaseStore.ts`: the room store that keeps online rooms in Firebase.
- `src/memoryRoomStore.ts`: a fake room store in memory, for tests.

## License

Board'em Hold'em is licensed under the [Apache License 2.0](LICENSE): anyone may use, change and share it, as long as they keep the copyright notice in [NOTICE](NOTICE) and say what they changed. Third-party parts (Firebase, the two pixel fonts) keep their own licenses, listed in NOTICE.
