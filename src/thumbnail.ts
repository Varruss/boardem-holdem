import "@fontsource/press-start-2p";
import "./style.css";
import type { Card } from "./cards";
import { cardFace, el } from "./dom";
import { takeComputerTurn } from "./game";
import { newRun, startFight } from "./run";
import { saveRun } from "./runSave";
import { seededRandom } from "./simulate";

/**
 * The YouTube thumbnail (see thumbnail.html). The background is the real game:
 * a run is saved a few turns into fight 2, both sides played by the computer's
 * own brain from a fixed seed so the board is the same every time, and the game
 * loads it in the frame. In front, two of the game's hand cards, much bigger.
 */

const SEED = Number(new URLSearchParams(location.search).get("seed") ?? 7);
const MOVES = 12;

function savedMidRun(): void {
  const random = seededRandom(SEED);
  const run = { ...newRun(random), fight: 2, gold: 230, jokers: ["wildSuit" as const] };
  let game = startFight(run, random);
  for (let move = 0; move < MOVES && game.winner === null; move++) game = takeComputerTurn(game, random);
  saveRun(localStorage, { run, game, betweenFights: null });
}

function bigCard(card: Card, className: string): HTMLDivElement {
  const face = el("div", `hand-card ${className}`);
  face.append(cardFace(card));
  return face;
}

savedMidRun();
const frame = document.querySelector<HTMLIFrameElement>(".game")!;
// Jonas, 2026-12-01: leave out the dev-only button and the "blocked a setup" line, which only clutter a thumbnail.
frame.addEventListener("load", () => {
  const style = frame.contentDocument!.createElement("style");
  style.textContent = ".dev-win, .blocked-line { display: none !important; }";
  frame.contentDocument!.head.append(style);
});
frame.src = "/";
document.querySelector(".pair")!.append(bigCard({ rank: 14, suit: "♥" }, "back-card"), bigCard({ rank: 14, suit: "♠" }, "front-card"));
