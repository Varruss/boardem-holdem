# Board'em Hold'em

Poker on a Scrabble-style board. You and an opponent take turns placing playing cards on a shared grid; lines of cards make poker hands that deal damage and earn gold, and whoever runs out of gold loses. It's for anyone who likes strategy games, whether or not they know poker: a practice fight teaches the rules step by step.

![A fight against the computer: poker hands laid out on the board, both players' gold, and a hand of eight cards](screenshot.png)

## Play it

Open **https://boardem-holdem.web.app** in a browser, on a computer or a phone. Play a run of 9 fights against the computer, with a boss every third fight and a shop of Jokers after each win; or play a friend on the same device, or online with a room code.

## Run it from the code

You need [Node.js](https://nodejs.org) (the LTS version).

```bash
npm install
npm run dev      # play locally at the address it prints
npm test         # run the tests
npm run build    # build the site into dist/
```

`npm run simulate` plays hundreds of whole runs with simulated players to check balance, and `npm run versus` plays one version of the computer against another. Both are slow.

`npm run deploy` tests, builds and publishes to Firebase Hosting; it needs `npx firebase-tools login` with the account that owns the Firebase project (`.firebaserc`). Online games go through a Firebase Realtime Database. The settings in `src/firebaseStore.ts` only name the project and aren't secret; the database is protected by the rules in `database.rules.json`, which are published from the Firebase console.

## Built with

TypeScript and [Vite](https://vite.dev), with [Vitest](https://vitest.dev) for the tests and [Firebase](https://firebase.google.com) for hosting and online play. No game framework: the board and cards are plain HTML and CSS, and the pixel-art suits are drawn in code.

## How it was made

I built Board'em Hold'em by directing [Claude Code](https://claude.com/claude-code): I designed the game, decided what to build next, and tried each feature in the game; Claude wrote the code and the tests. The full record is in [`.claude-sessions/`](.claude-sessions/), the session logs (cleaned before publication), and [`PLAN.md`](PLAN.md) has the plan, the decisions and why they were made.

## License

[Apache License 2.0](LICENSE): anyone may use, change and share it, as long as they keep the notice in [NOTICE](NOTICE) and say what they changed. Third-party parts (Firebase and two pixel fonts) keep their own licenses, listed in NOTICE.
