import "@fontsource/press-start-2p";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/600.css";
import "./style.css";
import { cardLabel, cardName } from "./cards";
import { keepOnScreen } from "./keepOnScreen";
import {
  BOARD_SIZE,
  type GameState,
  MAX_CARDS_PER_TURN,
  type CardPlay,
  type Move,
  type Placement,
  type PlayerId,
  type Position,
  type TurnScore,
  cardLimit,
  cardsLeft,
  discardCards,
  jokersInPlay,
  newGame,
  nextStagingSpots,
  opponentOf,
  passTurn,
  playTurn,
  revealBossAtFightEnd,
  scoreTurn,
  suddenDeathMultiplier,
  takeComputerTurn,
  toCardPlays,
  validateTurn,
  withSuddenDeath,
} from "./game";
import { BOSSES } from "./bosses";
import { cardFace, el } from "./dom";
import { JOKERS, type JokerId, MAX_JOKERS } from "./jokers";
import { PRACTICE_JOKER, PRACTICE_STEPS, type PracticeStep, findInHand, nextPracticePlay, practiceGame, toPlacements } from "./practice";
import { startKaleidoscope } from "./kaleidoscope";
import { type OnlineMatch, type RoomStore, hostGame, joinGame } from "./online";
import { createRulesPanel } from "./rules";
import { COMPUTER_GOLD_BY_FIGHT, FIGHTS_PER_RUN, FIGHT_WIN_REWARD, type Run, isBossFight, newRun, nextFight, runOutcome, startFight } from "./run";
import { clearRun, loadRun, saveRun } from "./runSave";
import { type JokerShop, buyJoker, cantBuyJoker, jokerSlotsFull, opensShopAfter, stockJokerShop } from "./shop";
import { coinSprite, shieldSprite } from "./sprites";

/** How long the computer "thinks" before playing, so the player can follow along. */
const COMPUTER_DELAY_MS = 900;

/** The run against the computer: which fight, and the deck and gold carried between fights. Null in pass-and-play. */
let run: Run | null = newRun();
let game: GameState = startFight(run);
/**
 * Between fights, after a win: the run as it heads into the next fight (with
 * the win's reward and anything bought) and its Joker shop, which is null
 * after The Miser. Null during a fight.
 */
let betweenFights: { run: Run; shop: JokerShop | null } | null = null;
/** What the player last bought, so buying has visible feedback. */
let shopMessage: string | null = null;
/** A Joker being swapped in with every slot full: the player is picking one of theirs to give up. */
let swappingIn: JokerId | null = null;
/**
 * On phones the hand is in a drawer above the bottom bar (Jonas's friends,
 * 2026-11-30): open at the start of each of the player's turns, closed when
 * they pick a card so the board's glowing spot is in view.
 */
let handDrawerOpen = true;
/** Which turn the drawer last opened for, so it opens once per turn. */
let drawerTurn = "";
/** On phones, whether the menu (Rules, Tutorial, New game) is open. */
let phoneMenuOpen = false;
/** After picking a card on a phone: scroll the board to the glowing spot once it's drawn. */
let scrollToSpot = false;
/**
 * Who the opponent is. In "twoPlayer" (pass-and-play) mode two people share
 * the device: "player" is Player 1 and "computer" is Player 2, so the game
 * rules in game.ts work unchanged.
 */
let mode: "computer" | "twoPlayer" | "online" = "computer";
/** Pass-and-play: the turn just changed hands, so cards stay hidden until the next player is ready. */
let handoff = false;
/** New game was pressed, and the player is choosing who to play against. */
let choosingMode = false;
/** Online was picked in New game: the lobby's screen, or null when not in the lobby. */
let lobby:
  | { view: "menu"; error: string | null }
  | { view: "connecting" }
  | { view: "joining"; error: string | null }
  | { view: "hosting"; match: OnlineMatch }
  | null = null;
/** An online game this player is in, once both players have joined. */
let online: OnlineMatch | null = null;
/** Why the last online move didn't go through (say, the connection dropped). */
let onlineError: string | null = null;
/** Where online rooms are kept: Firebase, loaded the first time someone opens Online. Tests swap in a fake. */
let roomStore: RoomStore | null = null;

async function getRoomStore(): Promise<RoomStore> {
  roomStore ??= (await import("./firebaseStore")).firebaseStore();
  return roomStore;
}

/** For tests: keep online rooms in a fake store instead of Firebase. */
export function useRoomStore(store: RoomStore): void {
  roomStore = store;
}
/** The hand card picked to go on the board next. */
let selectedHandIndex: number | null = null;
/** Cards put on the board this turn but not played yet; they can still be taken back. */
let staged: Placement[] = [];
/** While discarding, the hand cards picked to swap out. */
let discardPicks: number[] | null = null;
let computerTimer: number | undefined;
/** Whether to offer the practice fight: when the page opens, until it's taken or skipped. */
let practiceOffer = true;
/**
 * The practice fight (see practice.ts), while it's being played: which step
 * of PRACTICE_STEPS the player is on, and the computer's scripted reply to
 * their last play, which it makes on its turn. Null in every other game.
 */
let practice: { step: number; reply: CardPlay[] | null } | null = null;
/**
 * Where the player dragged the floating practice box to (its top-left corner,
 * in window pixels), so it stays put across redraws. Null until first dragged.
 */
let tutorialBoxPosition: { left: number; top: number } | null = null;

const app = document.querySelector<HTMLDivElement>("#app")!;

/**
 * The Rules panel lives outside #app, which is rebuilt on every click, so it
 * keeps its place while the computer plays. While it's open the game behind it
 * is inert: clicks and Tab stay in the panel.
 */
const rules = createRulesPanel(closeRules);
document.body.append(rules.backdrop, rules.panel);
document.body.prepend(startKaleidoscope());
closeRules();
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && rules.panel.classList.contains("open")) closeRules();
});

function openRules(): void {
  rules.panel.classList.add("open");
  rules.backdrop.classList.add("open");
  rules.panel.inert = false;
  app.inert = true;
  rules.panel.querySelector<HTMLButtonElement>(".rules-close")!.focus();
}

function closeRules(): void {
  const wasOpen = rules.panel.classList.contains("open");
  rules.panel.classList.remove("open");
  rules.backdrop.classList.remove("open");
  rules.panel.inert = true;
  app.inert = false;
  if (wasOpen) app.querySelector<HTMLButtonElement>(".rules-open")?.focus();
}

function button(className: string, text: string, onClick: () => void, disabled = false): HTMLButtonElement {
  const b = el("button", className, text);
  b.type = "button";
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

/** Whether the person at the screen can act now: it's a human's turn and their cards are showing. */
function isHumanTurn(): boolean {
  if (game.winner !== null) return false;
  if (mode === "online") return online?.isMyTurn() ?? false;
  return mode === "twoPlayer" ? !handoff : game.turn === "player";
}

/** Whose hand is on screen: always yours against the computer, or whoever's turn it is in pass-and-play. */
function handOwner(): PlayerId {
  if (mode === "online" && online) return online.me;
  return mode === "twoPlayer" ? game.turn : "player";
}

/** "you" / "the computer", or "Player 1" / "Player 2" in pass-and-play. */
function who(id: PlayerId): string {
  if (mode === "online" && online) return id === online.me ? "you" : "your opponent";
  if (mode === "twoPlayer") return id === "player" ? "Player 1" : "Player 2";
  return id === "player" ? "you" : "the computer";
}

/** Who, in as few words as possible, for one-line summaries: "you", "computer", "opponent", "Player 1". */
function shortName(id: PlayerId): string {
  return who(id).replace(/^the |^your (?=opponent)/, "");
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Your" / "Computer's", or "Player 1's" in pass-and-play. */
function whose(id: PlayerId): string {
  if (mode === "online" && online) return id === online.me ? "Your" : "Your opponent's";
  if (mode === "twoPlayer") return `${who(id)}'s`;
  return id === "player" ? "Your" : "Computer's";
}

function stagedAt(row: number, col: number): Placement | undefined {
  return staged.find((p) => p.position.row === row && p.position.col === col);
}

function describeMove(move: Move): string {
  return `${capitalize(who(move.by))} played ${move.cards.map(cardLabel).join(" ")}.`;
}

/** A line in the math box about a power-up or the shield. */
function powerLine(text: string): HTMLDivElement {
  return el("div", "power-line", text);
}

/** One line of the math: "1.5 × 18 = 27", noting when the result was rounded. */
function mathLine(label: string, multiplier: number, base: number, result: number): HTMLDivElement {
  // Decimals like 1.2 can't be stored exactly, so allow a tiny difference.
  const wasRounded = Math.abs(multiplier * base - result) > 1e-9;
  const row = el("div", "math-row");
  row.append(
    el("span", "math-label", label),
    el("span", "math-sum", `${multiplier} × ${base} = ${result}${wasRounded ? " (rounded)" : ""}`),
  );
  return row;
}

/**
 * The scoring math for a turn: the hand, then multiplier × the played cards'
 * total = the result, for damage (red cards) and gold (black cards).
 */
function scoreBreakdown(title: string, score: TurnScore | Move, by: PlayerId): HTMLDivElement {
  const box = el("div", "breakdown");
  const mover = who(by);
  box.append(el("div", "breakdown-title", `${title}: ${score.hand.name} ×${score.hand.multiplier}`));
  for (const effect of score.jokerEffects ?? []) box.append(powerLine(effect));
  if (score.powers.jack) {
    box.append(powerLine(`Jack: ${score.convertedGold} from black cards becomes damage instead of gold`));
  }
  box.append(
    mathLine(`Damage to ${who(opponentOf(by))}`, score.hand.multiplier, score.baseDamage, score.damageBeforeSuddenDeath),
    mathLine(`Gold for ${mover}`, score.hand.multiplier, score.baseGold, score.goldGained),
  );
  if (score.suddenDeath > 1) {
    const line = powerLine(`Sudden death ×${score.suddenDeath}: ${score.damageBeforeSuddenDeath} → ${score.damage} damage`);
    line.classList.add("sudden-death-line");
    box.append(line);
  }
  const blocked = "blockedDamage" in score && score.blockedDamage > 0;
  if (blocked) {
    box.append(powerLine(`Blocked by the shield! All ${score.blockedDamage} damage stopped.`));
  }
  if (score.powers.queen) {
    const heal = blocked ? 0 : score.lifesteal;
    box.append(powerLine(`Queen heals half the damage: +${heal} gold for ${mover}`));
  }
  if (score.powers.king) {
    box.append(powerLine(`King: shield up for ${mover}. The next hit is blocked.`));
  }
  return box;
}

/** Which math boxes ("Last move", "This turn") the player opened, so redrawing keeps them open. */
const openScoreMath = new Set<string>();

/**
 * A turn's score in one line, like "Pair ×1.2: 14 damage to you · +25 gold for
 * the computer", which opens to the full math. Keeping it short leaves the hand
 * and Play in view in short windows.
 */
function scoreSummary(title: string, score: TurnScore | Move, by: PlayerId): HTMLDetailsElement {
  const details = document.createElement("details");
  details.className = "score-summary";
  details.open = openScoreMath.has(title);
  details.addEventListener("toggle", () => {
    if (details.open) openScoreMath.add(title);
    else openScoreMath.delete(title);
    // Opening the math makes the column taller, so shrink the hand to keep Play in view (Jonas had to scroll, 2026-11-23).
    const sidebar = details.closest<HTMLElement>(".sidebar");
    if (sidebar) fitHandToColumn(sidebar);
  });
  // Short words, like "you −43 · computer +43", keep the line from wrapping, which pushed Play
  // out of view on smaller laptops (Jonas, 2026-11-24). The math below says it in full.
  const target = shortName(opponentOf(by));
  const results: string[] = [];
  if ("blockedDamage" in score && score.blockedDamage > 0) results.push(`shield blocked ${score.blockedDamage} to ${target}`);
  else if (score.damage > 0) results.push(`${target} −${score.damage}`);
  if (score.goldGained > 0) results.push(`${shortName(by)} +${score.goldGained}`);
  // Just the Joker's name here ("Red Hot: +3 damage" → "Red Hot"); the full effect is in the math.
  for (const effect of score.jokerEffects ?? []) results.push(effect.split(":")[0]);
  const line = `${score.hand.name} ×${score.hand.multiplier}: ${results.join(" · ")}`;
  details.append(el("summary", undefined, line), scoreBreakdown(title, score, by));
  return details;
}

/** What the cards put down so far would score, with any Jokers. */
function scoreStaged(): TurnScore {
  return scoreTurn(game.board, toCardPlays(game, staged), jokersInPlay(game));
}

function statusText(): string {
  // A game ends when someone hits 0 gold, or with both players out of cards or
  // passing, in which case more gold wins.
  const reason = game.passesInARow >= 2 ? "Both players passed" : "Out of cards";
  if (game.winner === "tie") return `${reason}, and it's a tie.`;
  const onGold = game.gold.player > 0 && game.gold.computer > 0;
  if (mode === "online" && online && game.winner !== null) {
    if (game.winner === online.me) return onGold ? `You win! ${reason}, and you have more gold.` : "You win! Your opponent is out of gold.";
    return onGold ? `You lose. ${reason}, and your opponent has more gold.` : "You lose. You're out of gold.";
  }
  if (mode === "twoPlayer" && game.winner !== null) {
    const winner = who(game.winner);
    const loser = who(opponentOf(game.winner));
    return onGold ? `${winner} wins! ${reason}, and ${winner} has more gold.` : `${winner} wins! ${loser} is out of gold.`;
  }
  if (game.winner === "player") {
    return onGold ? `You win! ${reason}, and you have more gold.` : "You win! The computer is out of gold.";
  }
  if (game.winner === "computer") {
    return onGold ? `You lose. ${reason}, and the computer has more gold.` : "You lose. You're out of gold.";
  }
  if (online?.opponentLeft) return "Your opponent left the game.";
  if (handoff) return `Pass the device to ${who(game.turn)}.`;
  if (mode === "computer" && game.turn === "computer") return "The computer is thinking…";
  if (mode === "online" && !isHumanTurn()) return "Waiting for your opponent to play…";
  if (discardPicks !== null) return `Pick up to ${MAX_CARDS_PER_TURN} cards to swap for new ones.`;
  // Why the placed cards can't be played takes this line's place, in red, rather
  // than adding a paragraph under Play that pushed the column past short windows
  // (Jonas, 2026-11-28).
  const problem = stagedProblem();
  if (problem) return problem;
  if (staged.length === cardLimit(game)) return `That's ${cardLimit(game)} cards, the most for one turn. Press Play.`;
  if (selectedHandIndex !== null) return "Now pick a glowing spot on the board.";
  if (staged.length > 0) return "Add another card to the line, or press Play.";
  if (mode === "twoPlayer") return `${who(game.turn)}'s turn: pick a card from your hand.`;
  return "Your turn: pick a card from your hand.";
}

function goldAmount(gold: number): HTMLSpanElement {
  const amount = el("span", "gold-amount");
  amount.append(coinSprite(), String(gold));
  return amount;
}

function goldPanel(player: PlayerId): HTMLDivElement {
  const panel = el("div", `gold-panel ${player}`);
  if (game.turn === player && game.winner === null) panel.classList.add("active");
  panel.append(
    el("span", "gold-label", `${whose(player)} gold`),
    goldAmount(game.gold[player]),
  );
  panel.append(clockLine(player));
  if (game.shielded[player]) {
    const badge = el("span", "shield-badge");
    badge.append(shieldSprite(), "Shield up: next hit blocked");
    panel.append(badge);
  }
  return panel;
}

/**
 * What the clock under a gold total says, so a player can plan a final push.
 * When both players run out of cards the game ends, and more gold wins. It
 * counts cards, not turns, because a turn can use anywhere from 1 card to 5.
 * The last few cards are marked `final` so they stand out.
 */
export function clockLabel(cards: number): { text: string; final: boolean } {
  if (cards === 0) return { text: "Out of cards", final: false };
  if (cards <= FINAL_CARDS) return { text: `${cards} card${cards === 1 ? "" : "s"} left · almost out!`, final: true };
  return { text: `${cards} cards left`, final: false };
}

/** A player with this many cards left or fewer could be out after one more hand. */
const FINAL_CARDS = 5;

function clockLine(player: PlayerId): HTMLSpanElement {
  const { text, final } = clockLabel(cardsLeft(game, player));
  const line = el("span", "clock", text);
  if (final) line.classList.add("final");
  return line;
}

/** Why the cards put on the board this turn can't be played, or null if they can. */
function stagedProblem(): string | null {
  if (staged.length === 0) return null;
  return validateTurn(game.board, staged.map((p) => p.position), cardLimit(game)) ?? scoreStaged().handProblem;
}

/** The practice step on screen, or null outside the practice fight. */
function practiceStep(): PracticeStep | null {
  return practice ? PRACTICE_STEPS[practice.step] : null;
}

/** In the practice, the card the player should put down next and where, or null when it's not that moment. */
function practiceNextPlay(): CardPlay | null {
  const step = practiceStep();
  return step && isHumanTurn() && discardPicks === null ? nextPracticePlay(step, staged.length) : null;
}

/** The cards the practice's discard step asks for, as hand indices (empty on other steps). */
function practiceDiscards(): number[] {
  const task = practiceStep()?.task;
  return task?.kind === "discard" ? task.cards.map((card) => findInHand(game.hands.player, card)) : [];
}

/**
 * Whether this hand card can be picked: in the practice, only the one the
 * current step asks for, so the scripted board stays on script. Every card
 * can be picked in any other game.
 */
function practiceAllows(index: number): boolean {
  if (!practice) return true;
  if (discardPicks !== null) return practiceDiscards().includes(index);
  const next = practiceNextPlay();
  return next !== null && findInHand(game.hands.player, next.card) === index;
}

/** Whether the practice's discard step has exactly its cards picked. */
function practiceDiscardReady(): boolean {
  const wanted = practiceDiscards();
  return discardPicks !== null && discardPicks.length === wanted.length && wanted.every((i) => discardPicks!.includes(i));
}

/** Highlights a part of the screen the practice is pointing at. */
function focus(element: HTMLElement, when: boolean): void {
  if (practice && when) element.classList.add("tutorial-focus");
}

function tutorialButton(text: string, onClick: () => void): HTMLButtonElement {
  return button("tutorial-button", text, () => {
    onClick();
    render();
  });
}

/** What to do next on a practice step, in a few words. */
function practiceHint(step: PracticeStep): string | null {
  switch (step.task.kind) {
    case "play": {
      const next = practiceNextPlay();
      if (!next) return "Now press Play.";
      return selectedHandIndex === null ? `Drag ${cardLabel(next.card)} to the glowing spot, or tap it.` : "Now tap the glowing spot.";
    }
    case "discard":
      if (discardPicks === null) return "Press Discard.";
      return practiceDiscardReady() ? "Now press the Discard button again to swap them." : `Tap ${step.task.cards.map(cardLabel).join(" and ")}.`;
    default:
      return null;
  }
}

/**
 * The practice fight's prompt box (or, on a fresh page, the offer to play
 * it). On laptops it floats over the board's corner (see style.css).
 */
function renderPractice(): HTMLDivElement | null {
  if (mode !== "computer" || choosingMode) return null;
  const box = el("div", "tutorial");
  box.setAttribute("aria-live", "polite");
  box.append(renderDragHandle(box));
  if (!practice) {
    if (!practiceOffer || game.winner !== null) return null;
    box.append(
      el("p", "tutorial-title", "New to Board'em Hold'em?"),
      el("p", undefined, "A practice fight teaches the whole game one step at a time. It takes about 3 minutes."),
      tutorialButton("Practice fight", startPractice),
      tutorialButton("Skip", () => {
        practiceOffer = false;
      }),
    );
    return box;
  }

  const step = PRACTICE_STEPS[practice.step];
  box.append(el("p", "tutorial-count", `Practice ${practice.step + 1} of ${PRACTICE_STEPS.length}`));
  if (!isHumanTurn() && game.winner === null) {
    box.append(el("p", "tutorial-title", "The computer's turn"), el("p", undefined, "Watch where it plays: you can build off its cards."));
    return box;
  }
  box.append(el("p", "tutorial-title", step.title), el("p", undefined, step.text));
  const hint = practiceHint(step);
  if (hint) box.append(el("p", "tutorial-hint", hint));
  if (step.task.kind === "read") {
    box.append(
      tutorialButton("Next", () => {
        practice!.step++;
      }),
    );
  } else if (step.task.kind === "takeJoker") {
    const take = tutorialButton(`Take ${JOKERS[PRACTICE_JOKER].name}`, takePracticeJoker);
    focus(take, true);
    box.append(take);
  } else if (step.task.kind === "done") {
    box.append(tutorialButton("Start a real run", () => startNewGame("computer")));
  } else {
    box.append(tutorialButton("Leave practice", () => startNewGame("computer")));
  }
  return box;
}

/**
 * Puts the practice box where the player last dragged it, kept inside the
 * window. Runs after the box is on the page, so its real size is known, and
 * again whenever the window is resized.
 */
function placeTutorialBox(): void {
  const box = app.querySelector<HTMLDivElement>(".sidebar > .tutorial");
  if (!box || !tutorialBoxPosition) return;
  const { left, top } = keepOnScreen(
    tutorialBoxPosition,
    { width: box.offsetWidth, height: box.offsetHeight },
    { width: window.innerWidth, height: window.innerHeight },
  );
  box.style.left = `${left}px`;
  box.style.top = `${top}px`;
  box.style.bottom = "auto";
}

/**
 * A grip across the top of the practice box: drag it to move the box off the
 * part of the board the player wants to play on. Only does anything where the
 * box floats (laptop screens); on phones the box sits in the column.
 */
function renderDragHandle(box: HTMLDivElement): HTMLDivElement {
  const handle = el("div", "tutorial-drag", "⠿ drag to move");
  handle.title = "Drag to move this box";
  handle.addEventListener("pointerdown", (down) => {
    if (getComputedStyle(box).position !== "fixed") return;
    down.preventDefault();
    const start = box.getBoundingClientRect();
    const grabX = down.clientX - start.left;
    const grabY = down.clientY - start.top;
    const onMove = (move: PointerEvent) => {
      tutorialBoxPosition = { left: move.clientX - grabX, top: move.clientY - grabY };
      // A redraw mid-drag replaces the box, so this moves whichever one is showing.
      placeTutorialBox();
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
  return handle;
}

function renderBoard(): HTMLDivElement {
  const board = el("div", "board");
  board.setAttribute("aria-label", "Board");
  board.style.setProperty("--board-size", String(BOARD_SIZE));
  const legalSpots: Position[] =
    isHumanTurn() && selectedHandIndex !== null
      ? nextStagingSpots(game.board, staged.map((p) => p.position), cardLimit(game))
      : [];
  // The practice's script has one spot for each card.
  const practiceSpot = practiceNextPlay()?.position;
  const targets = practiceSpot ? legalSpots.filter((spot) => spot.row === practiceSpot.row && spot.col === practiceSpot.col) : practice ? [] : legalSpots;
  const lastCards = game.lastMove?.cards ?? [];
  // Outline the cards that made a poker hand: the one being lined up now, or
  // else the one just played.
  const preview = staged.length > 0 ? scoreStaged() : null;
  const handSource = preview ?? game.lastMove;
  const handCells = handSource && handSource.hand.multiplier > 1 ? handSource.handPositions : [];
  const inHand = (row: number, col: number) => handCells.some((p) => p.row === row && p.col === col);

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const spot = game.board[row][col];
      const pending = stagedAt(row, col);
      const cell = el("button", "cell");
      cell.type = "button";
      if (inHand(row, col)) cell.classList.add(preview ? "in-hand" : "scored");
      if (spot) {
        cell.classList.add("filled", spot.owner);
        if (spot.owner === game.lastMove?.by && lastCards.includes(spot.card)) cell.classList.add("last");
        cell.append(cardFace(spot.card));
        cell.setAttribute("aria-label", `${cardName(spot.card)}, ${mode === "computer" && spot.owner === "player" ? "yours" : whose(spot.owner).toLowerCase()}`);
        cell.disabled = true;
      } else if (pending) {
        const card = game.hands[handOwner()][pending.handIndex];
        cell.classList.add("filled", handOwner(), "staged");
        cell.append(cardFace(card));
        cell.setAttribute("aria-label", `${cardName(card)}, not played yet. Click to take it back.`);
        cell.addEventListener("click", () => unstage(pending));
      } else if (targets.some((t) => t.row === row && t.col === col)) {
        cell.classList.add("legal");
        // A dragged card finds its spot by these.
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);
        focus(cell, true);
        cell.setAttribute("aria-label", `Place here, row ${row + 1}, column ${col + 1}`);
        cell.addEventListener("click", () => stageSelectedCard({ row, col }));
      } else {
        cell.setAttribute("aria-label", "Empty");
        cell.disabled = true;
      }
      board.append(cell);
    }
  }
  return board;
}

function renderHand(): HTMLDivElement {
  const hand = el("div", "hand");
  hand.setAttribute("aria-label", `${whose(handOwner())} hand`);
  if (handoff) {
    // Face down until the next player says they're ready, so the last player can't peek.
    for (let i = 0; i < game.hands[handOwner()].length; i++) hand.append(el("div", "card-back"));
    return hand;
  }
  game.hands[handOwner()].forEach((card, index) => {
    const isStaged = staged.some((p) => p.handIndex === index);
    if (isStaged) {
      hand.append(el("div", "hand-slot", "on the board"));
      return;
    }
    const picked = discardPicks !== null ? discardPicks.includes(index) : selectedHandIndex === index;
    const b = button(`hand-card${discardPicks !== null ? " discarding" : ""}`, "", () => pickHandCard(index));
    b.append(cardFace(card));
    b.setAttribute("aria-label", cardName(card));
    b.setAttribute("aria-pressed", String(picked));
    b.disabled = !isHumanTurn() || (discardPicks === null && staged.length === cardLimit(game)) || !practiceAllows(index);
    if (discardPicks === null) b.addEventListener("pointerdown", (down) => startCardDrag(down, index, b));
    focus(b, practiceAllows(index) && !picked);
    hand.append(b);
  });
  return hand;
}

/** The hand's heading: whose hand it is. */
function renderHandHeading(): HTMLDivElement {
  const heading = el("div", "hand-heading");
  heading.append(el("h2", undefined, `${whose(handOwner())} hand`));
  return heading;
}

function renderActions(): HTMLDivElement {
  const actions = el("div", "actions");
  if (handoff && game.winner === null) {
    actions.append(
      button("primary", `I'm ${who(game.turn)}: show my cards`, () => {
        handoff = false;
        render();
      }),
    );
    return actions;
  }
  if (!isHumanTurn()) return actions;

  if (discardPicks !== null) {
    const count = discardPicks.length;
    const confirm = button("primary", count === 0 ? "Discard" : `Discard ${count} card${count === 1 ? "" : "s"}`, confirmDiscard, count === 0 || (practice !== null && !practiceDiscardReady()));
    focus(confirm, practiceDiscardReady());
    actions.append(
      confirm,
      button("secondary", "Cancel", () => {
        discardPicks = null;
        render();
      }),
    );
    return actions;
  }

  const problem = stagedProblem();
  // The math is only shown for cards that can be played as they are.
  if (staged.length > 0 && problem === null) {
    const preview = withSuddenDeath(scoreStaged(), suddenDeathMultiplier(game));
    actions.append(scoreSummary("This turn", preview, handOwner()));
  }
  const playLabel = staged.length === 0 ? "Play" : `Play ${staged.length} card${staged.length === 1 ? "" : "s"}`;
  // In the practice, Play waits until every card the step asks for is down.
  const practiceWaiting = practiceNextPlay() !== null;
  const play = button("primary", playLabel, playStagedCards, staged.length === 0 || problem !== null || practiceWaiting);
  focus(play, staged.length > 0 && !practiceWaiting);
  actions.append(play);
  // With cards on the board, the choice is play them or take them back; Discard
  // and Pass return once they're back, which keeps the buttons to one row.
  if (staged.length > 0) {
    actions.append(button("secondary", "Take back all", clearStaged));
  } else {
    const discardsLeft = game.discardsLeft[handOwner()];
    const discardStep = practiceStep()?.task.kind === "discard";
    const discard = button("secondary", `Discard (${discardsLeft} left)`, startDiscard, discardsLeft === 0 || game.decks[handOwner()].length === 0);
    focus(discard, discardStep);
    // The practice only discards on its discard step, and never passes.
    if (!practice || discardStep) actions.append(discard);
    if (!practice) actions.append(button("secondary", "Pass turn", passPlayerTurn));
  }
  if (onlineError) actions.append(el("p", "problem", onlineError));
  return actions;
}

/** After a fight in a run: what it means for the run. */
function renderRunEnd(): HTMLParagraphElement | null {
  if (!run || practice) return null;
  const outcome = runOutcome(run, game);
  if (outcome === null) return null;
  // COMPUTER_GOLD_BY_FIGHT counts from 0, so [run.fight] is the next fight's gold.
  const comingBack = isBossFight(run.fight + 1)
    ? `Next is a boss fight: the computer has ${COMPUTER_GOLD_BY_FIGHT[run.fight]}.`
    : `The computer comes back with ${COMPUTER_GOLD_BY_FIGHT[run.fight]}.`;
  // With a shop, the gold you'll start with is in the shop's line instead, so the shop fits a laptop.
  const kept = betweenFights?.shop ? "" : ` You keep your ${game.gold.player} gold, plus ${FIGHT_WIN_REWARD} for the win.`;
  const text = {
    next: `Fight ${run.fight} of ${FIGHTS_PER_RUN} won!${kept} ${comingBack}`,
    won: `You won all ${FIGHTS_PER_RUN} fights. The run is yours!`,
    lost: `Run over: you made it to fight ${run.fight} of ${FIGHTS_PER_RUN}.`,
  }[outcome];
  return el("p", `run-end ${outcome}`, text);
}

/**
 * One Joker in the shop. `problem` is why it can't be bought, or null if it
 * can; with every slot full, buying it means picking one to swap out.
 */
function renderJokerOffer(nextRun: Run, joker: JokerId, problem: string | null): HTMLLIElement {
  const owned = nextRun.jokers.includes(joker);
  const row = el("li", `shop-item${owned ? " sold" : ""}`);
  const badge = el("div", "mini-cards");
  badge.setAttribute("aria-hidden", "true");
  badge.append(el("span", "joker-badge", "★"));
  const swap = jokerSlotsFull(nextRun);
  const { name, description, price } = JOKERS[joker];
  const text = el("div", "shop-text");
  text.append(el("p", "shop-title", name), el("p", undefined, swap ? `${description} Your ${MAX_JOKERS} slots are full, so it replaces one of yours.` : description));
  const label = owned ? "Bought" : (problem ?? `${swap ? "Swap" : "Buy"} · ${price} gold`);
  const buy = button("primary shop-buy", label, swap ? () => startSwap(joker) : () => buyShopJoker(joker), owned || problem !== null);
  row.append(badge, text, buy);
  return row;
}

/**
 * The Jokers the player owns, with their full effects in the Rules panel
 * (hovering doesn't work on phones). `stolen` greys them out while The Thief
 * has them.
 */
function jokerList(owned: readonly JokerId[], stolen = false): HTMLDivElement | null {
  if (owned.length === 0) return null;
  const list = el("div", `joker-list${stolen ? " stolen" : ""}`);
  list.append(el("span", "joker-count", `Jokers ${owned.length} of ${MAX_JOKERS}`));
  for (const id of owned) {
    const chip = el("span", "joker-chip", JOKERS[id].name);
    chip.title = stolen ? `${JOKERS[id].description} (Not working this fight: The Thief has it.)` : JOKERS[id].description;
    list.append(chip);
  }
  return list;
}

/** A shop's last purchase, announced so buying has visible feedback. */
function renderShopMessage(text: string): HTMLParagraphElement {
  const message = el("p", "shop-message", text);
  message.setAttribute("aria-live", "polite");
  return message;
}

/**
 * The shop after a win (Jonas, 2026-11-30): 3 Jokers, of which the player buys
 * one or none. It takes the place of the last move and the hand. Start fight,
 * the way on bought or not, sits beside its heading rather than on a line of
 * its own, so the shop fits beside the board on a 1366×768 laptop.
 */
function renderJokerShop(nextRun: Run, shop: JokerShop): HTMLDivElement {
  const box = el("div", "shop");
  const heading = el("div", "hand-heading");
  const start = el("div", "actions");
  start.append(button("primary", `Start fight ${nextRun.fight}`, startNextFight));
  heading.append(el("h2", undefined, "Shop"), start);
  // One line, so the 3 offers fit on a laptop without scrolling.
  // One line on a 1366×768 laptop, so the 3 offers fit beside the board.
  const ask = shop.bought ? "Bought." : "Pick one Joker to keep, or skip it.";
  const wallet = `You'll start fight ${nextRun.fight} with ${nextRun.gold} gold.`;
  box.append(heading, shopMessage ? renderShopMessage(`${shopMessage} ${wallet}`) : el("p", "shop-intro", `${ask} ${wallet}`));
  if (shop.offers.length === 0) box.append(el("p", undefined, "You own every Joker, so there's nothing left to buy."));
  const list = el("ul", "shop-items");
  list.append(...shop.offers.map((joker) => renderJokerOffer(nextRun, joker, cantBuyJoker(nextRun, shop, joker))));
  box.append(list);
  return box;
}

/** Swapping in a Joker with every slot full: the Jokers you own, to pick one to give up. */
function renderJokerSwapPicker(incoming: JokerId, owned: readonly JokerId[]): HTMLDivElement {
  const box = el("div", "shop");
  const heading = el("div", "hand-heading");
  const cancel = el("div", "actions");
  cancel.append(
    button("secondary", "Cancel", () => {
      swappingIn = null;
      render();
    }),
  );
  const { name, price } = JOKERS[incoming];
  heading.append(el("h2", undefined, `Swap in ${name}`), cancel);
  const list = el("ul", "shop-items");
  for (const id of owned) {
    const row = el("li", "shop-item");
    const badge = el("div", "mini-cards");
    badge.setAttribute("aria-hidden", "true");
    badge.append(el("span", "joker-badge", "★"));
    const text = el("div", "shop-text");
    text.append(el("p", "shop-title", JOKERS[id].name), el("p", undefined, JOKERS[id].description));
    const giveUp = button("primary shop-buy", "Give up", () => buyShopJoker(incoming, id));
    giveUp.setAttribute("aria-label", `Give up ${JOKERS[id].name} for ${name}`);
    row.append(badge, text, giveUp);
    list.append(row);
  }
  box.append(heading, el("p", "shop-intro", `Pick a Joker to give up for ${name}. It's gone for the rest of the run, and the swap costs ${price} gold.`), list);
  return box;
}

/** Asked by New game and Play again: who to play against. */
function renderModeChoice(): HTMLDivElement {
  if (lobby) return renderLobby();
  const box = el("div", "mode-choice");
  box.append(
    el("p", "tutorial-title", "New game"),
    el(
      "p",
      undefined,
      `Play a run of ${FIGHTS_PER_RUN} fights against the computer, keeping your gold between fights, or play a friend on this device, passing it back and forth.`,
    ),
    tutorialButton("vs Computer", () => startNewGame("computer")),
    tutorialButton("2 players", () => startNewGame("twoPlayer")),
    tutorialButton("Online", () => {
      lobby = { view: "menu", error: null };
    }),
    tutorialButton("Cancel", () => {
      choosingMode = false;
    }),
  );
  return box;
}

/** The online lobby, in place of the New game choice: host a game, or join one with its code. */
function renderLobby(): HTMLDivElement {
  const box = el("div", "mode-choice");
  box.append(el("p", "tutorial-title", "Online"));
  if (lobby?.view === "menu") {
    box.append(
      el("p", undefined, "Play a friend on another device. Host a game and share its code, or join a friend's game with theirs."),
      tutorialButton("Host a game", startHosting),
      tutorialButton("Join a game", () => {
        lobby = { view: "joining", error: null };
      }),
      tutorialButton("Back", () => {
        lobby = null;
      }),
    );
    if (lobby.error) box.append(el("p", "lobby-error", lobby.error));
  } else if (lobby?.view === "connecting") {
    const line = el("p", "lobby-status", "Connecting…");
    line.setAttribute("aria-live", "polite");
    box.append(line);
  } else if (lobby?.view === "joining") {
    const form = el("form", "join-form");
    const input = el("input", "room-code-input");
    input.placeholder = "Room code";
    input.maxLength = 6;
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Room code");
    form.append(input, button("tutorial-button", "Join", () => form.requestSubmit()));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (input.value.trim() === "") {
        lobby = { view: "joining", error: "Type the code the host sees." };
        render();
        return;
      }
      void joinFriend(input.value);
    });
    box.append(el("p", undefined, "Type the 4-letter code from the host's screen."), form);
    if (lobby.error) box.append(el("p", "lobby-error", lobby.error));
    box.append(tutorialButton("Back", () => (lobby = { view: "menu", error: null })));
  } else if (lobby?.view === "hosting") {
    const { match } = lobby;
    const code = el("p", "room-code-line", "Room code: ");
    code.append(el("span", "room-code", match.code));
    const statusLine = el("p", "lobby-status", "Waiting for a second player to join…");
    statusLine.setAttribute("aria-live", "polite");
    box.append(code, el("p", undefined, "Tell your friend this code. The game starts when they join."), statusLine);
    box.append(
      tutorialButton("Leave", () => {
        match.leave();
        lobby = null;
        choosingMode = false;
      }),
    );
  }
  return box;
}

/** Host a game: a room with a code, then wait for a friend to join it. */
async function startHosting(): Promise<void> {
  lobby = { view: "connecting" };
  render();
  try {
    const match = await hostGame(await getRoomStore());
    lobby = { view: "hosting", match };
    match.onUpdate(() => {
      if (lobby?.view === "hosting" && lobby.match === match && match.started) startOnlineFight(match);
    });
  } catch (error) {
    lobby = { view: "menu", error: `Couldn't host a game: ${(error as Error).message}` };
  }
  render();
}

async function joinFriend(typedCode: string): Promise<void> {
  lobby = { view: "connecting" };
  render();
  try {
    startOnlineFight(await joinGame(await getRoomStore(), typedCode));
  } catch (error) {
    lobby = { view: "joining", error: (error as Error).message };
    render();
  }
}

/** Both players are in: the online fight takes over the screen, and every change in the room redraws it. */
function startOnlineFight(match: OnlineMatch): void {
  leaveOnlineGame();
  resetTurnState();
  online = match;
  mode = "online";
  run = null;
  lobby = null;
  choosingMode = false;
  handoff = false;
  practice = null;
  game = match.game;
  match.onUpdate(() => {
    if (online !== match) return;
    game = match.game;
    // The other player's move can't leave this player's half-built turn in place.
    if (!match.isMyTurn()) resetTurnState();
    render();
  });
  render();
}

/** Stops listening to an online game, if this player was in one. */
function leaveOnlineGame(): void {
  online?.leave();
  online = null;
  onlineError = null;
}

/** Sends this player's move to an online game; the room tells both screens to redraw. */
function sendOnlineMove(send: (match: OnlineMatch) => Promise<void>): void {
  if (!online) return;
  onlineError = null;
  send(online).catch((error: Error) => {
    onlineError = `That move didn't go through: ${error.message}`;
    render();
  });
}

function render(): void {
  openShopIfWon();
  saveOrClearRun();
  const header = el("header", "top");
  const headerButtons = el("div", "header-buttons");
  const rulesButton = button("rules-open", "Rules", openRules);
  rulesButton.setAttribute("aria-controls", "rules-panel");
  headerButtons.append(rulesButton);
  // The practice fight is against the computer.
  if (mode === "computer") {
    headerButtons.append(
      button("tutorial-start", "Tutorial", () => {
        startPractice();
        render();
      }),
    );
  }
  headerButtons.append(button("new-game", "New game", chooseMode));
  // A shortcut for testing the run and the shop: only on the local dev server, never in the published game.
  if (import.meta.env.DEV && run && !practice && game.winner === null) {
    headerButtons.append(button("dev-win", "Dev: win fight", winFightForTesting));
  }
  header.append(el("h1", undefined, "Board'em Hold'em"), headerButtons);

  const scores = el("div", "scores");
  const firstPanel = handOwner();
  scores.append(goldPanel(firstPanel), goldPanel(opponentOf(firstPanel)));

  const statusMessage = statusText();
  const status = el("p", "status", statusMessage);
  status.setAttribute("aria-live", "polite");
  if (game.winner !== null) status.classList.add(`over-${game.winner}`);
  else if (statusMessage === stagedProblem()) status.classList.add("refused");

  const lastMove = el("div", "last-move");
  // Your own swaps this turn aren't news; the other side's, before their move, are.
  const swap = game.lastDiscard && game.lastDiscard.by !== game.turn ? game.lastDiscard : null;
  const swapped = swap ? `${capitalize(who(swap.by))} swapped ${swap.count} card${swap.count === 1 ? "" : "s"} first.` : "";
  // A swap shares a line with the move that followed it, to keep the messages short.
  const swapJoinsMove = swap !== null && game.lastMove?.by === swap.by;
  if (swap && !swapJoinsMove) lastMove.append(el("p", undefined, swapped));
  if (game.lastPass) {
    const passed =
      mode === "computer" && game.lastPass === "computer"
        ? "The computer passed: it had no move it could play."
        : `${capitalize(who(game.lastPass))} passed.`;
    lastMove.append(el("p", undefined, passed));
  }
  if (game.lastMove) {
    const played = describeMove(game.lastMove);
    lastMove.append(el("p", undefined, swapJoinsMove ? `${swapped} ${played}` : played));
    if (game.lastMove.blockedLine) {
      lastMove.append(el("p", "blocked-line", "It blocked a straight or flush setup on the board!"));
    }
    lastMove.append(scoreSummary("Last move", game.lastMove, game.lastMove.by));
  }

  // Board on the left; everything else in a side column (stacked on phones).
  // The gold and whose turn it is stay at the top of the column, the hand and
  // buttons at the bottom, with the short messages between them.
  const boardArea = el("div", "board-area");
  boardArea.append(renderBoard());
  const standing = el("div", "sidebar-standing");
  standing.append(header);
  const sidebar = el("div", "sidebar");
  const phone = isPhoneLayout();
  app.classList.toggle("phone", phone);
  if (choosingMode && lobby) {
    // In the online lobby: it takes the place of the fight, which waits greyed out behind it.
    boardArea.classList.add("idle");
    standing.append(renderLobby());
    sidebar.append(standing);
    app.replaceChildren(boardArea, sidebar);
    return;
  }
  let fightRow: HTMLDivElement | null = null;
  let bossRule: HTMLParagraphElement | null = null;
  if (run) {
    // On one line with the fight number, because short windows have no height to spare.
    fightRow = el("div", "fight-row");
    const boss = !practice && isBossFight(run.fight);
    // The boss's name stays hidden with its rule, since a name like The Thief gives the rule away.
    const bossName = game.boss && game.bossRevealed ? `: ${BOSSES[game.boss].name}` : "";
    const label = practice ? "Practice fight" : `Fight ${run.fight} of ${FIGHTS_PER_RUN}${boss ? ` · Boss${bossName}` : ""}`;
    fightRow.append(el("p", `fight-label${boss ? " boss" : ""}`, label));
    // Between fights, the Jokers include any just bought for the next fight.
    const owned = jokerList((betweenFights?.run ?? run).jokers, game.boss === "thief" && game.bossRevealed === true);
    if (owned) fightRow.append(owned);
    if (game.boss && game.bossRevealed) bossRule = el("p", "boss-rule", `Boss revealed! ${BOSSES[game.boss].rule}`);
  }
  const overtime = suddenDeathMultiplier(game);
  const suddenDeath = overtime > 1 && game.winner === null ? el("p", "sudden-death", `Sudden death! Damage ×${overtime}`) : null;
  const runEnd = renderRunEnd();
  let wayOn: HTMLElement | null = null;
  if (choosingMode) wayOn = renderModeChoice();
  else if (practice) {
    // The practice box has the way on.
  } else if (online?.opponentLeft && game.winner === null) {
    wayOn = button("play-again", "Start a new game", chooseMode);
  } else if (game.winner !== null && run && runOutcome(run, game) === "next") {
    // With a shop, Start fight is in the shop's heading instead (see renderJokerShop).
    if (!betweenFights?.shop) wayOn = button("play-again", `Start fight ${run.fight + 1}`, startNextFight);
  } else if (game.winner !== null) {
    wayOn = button("play-again", run ? "New run" : "Play again", chooseMode);
  }
  const present = <T>(parts: (T | null)[]): T[] => parts.filter((part): part is T => part !== null);
  const info = el("div", "sidebar-info");
  // After a win, the shop takes the place of the messages and the hand.
  const shop = betweenFights?.shop;
  const shopBox = !shop ? null : swappingIn ? renderJokerSwapPicker(swappingIn, betweenFights!.run.jokers) : renderJokerShop(betweenFights!.run, shop);
  info.append(lastMove);
  const playArea = el("div", "play-area");
  playArea.append(renderHandHeading(), renderHand(), renderActions());
  // The practice box sits outside the messages; on laptops it floats over the
  // board (see style.css), so it never takes the column's space.
  const tutorialBox = renderPractice();

  // On small screens the board scrolls inside its box. Redrawing replaces that
  // box, so carry its scroll position over (or start centered on a new game).
  const oldArea = app.querySelector<HTMLDivElement>(".board-area");
  if (phone) {
    // Phones (Jonas's friends, 2026-11-30): a thin bar on top, the board filling
    // the screen, and the status, Play and the hand drawer at the bottom.
    openDrawerOnNewTurn();
    const top = el("div", "phone-top");
    const topRow = el("div", "phone-top-row");
    const menuButton = button("phone-menu-button", phoneMenuOpen ? "Close" : "Menu", () => {
      phoneMenuOpen = !phoneMenuOpen;
      render();
    });
    menuButton.setAttribute("aria-expanded", String(phoneMenuOpen));
    topRow.append(menuButton, ...present([fightRow]));
    top.append(topRow);
    if (phoneMenuOpen) top.append(header);
    top.append(scores, ...present([bossRule, suddenDeath]));

    const bottom = el("div", "phone-bottom");
    bottom.append(...present([tutorialBox]), status, ...present([runEnd, wayOn]));
    const drawer = el("div", `phone-drawer${handDrawerOpen || shopBox ? "" : " closed"}`);
    drawer.id = "hand-drawer";
    if (shopBox) {
      drawer.append(shopBox);
    } else if (!choosingMode) {
      drawer.append(info, renderHandHeading(), renderHand());
      const bar = el("div", "phone-hand-bar");
      const toggle = button("phone-hand-toggle", handDrawerOpen ? "Hide hand ▼" : "Your hand ▲", () => {
        handDrawerOpen = !handDrawerOpen;
        render();
      });
      toggle.setAttribute("aria-expanded", String(handDrawerOpen));
      toggle.setAttribute("aria-controls", "hand-drawer");
      bar.append(toggle, renderActions());
      bottom.append(bar);
    }
    app.replaceChildren(top, boardArea, drawer, bottom);
  } else {
    standing.append(...present([fightRow, bossRule]), scores, ...present([suddenDeath]), status, ...present([runEnd, wayOn]));
    if (shopBox) sidebar.append(standing, shopBox);
    else sidebar.append(standing, info, ...present([tutorialBox]), playArea);
    app.replaceChildren(boardArea, sidebar);
    fitHandToColumn(sidebar);
  }
  placeTutorialBox();
  if (oldArea && game.lastMove !== null) {
    boardArea.scrollTo(oldArea.scrollLeft, oldArea.scrollTop);
  } else {
    boardArea.scrollTo((boardArea.scrollWidth - boardArea.clientWidth) / 2, (boardArea.scrollHeight - boardArea.clientHeight) / 2);
  }
  // The practice's highlight is no help below the fold (the Play button
  // often is), so bring it into view, or the practice box when nothing is
  // highlighted (like a step to read). The test page has no scrolling.
  (app.querySelector(".tutorial-focus") ?? app.querySelector(".tutorial"))?.scrollIntoView?.({ block: "nearest" });
  if (scrollToSpot) {
    scrollToSpot = false;
    app.querySelector(".cell.legal")?.scrollIntoView?.({ block: "center", inline: "center" });
  }
}

/** Phones and narrow windows: the board on top with the hand in a drawer, instead of a side column. */
function isPhoneLayout(): boolean {
  return window.matchMedia?.("(max-width: 899px)").matches ?? false;
}

/** On phones, opens the hand drawer at the start of each of the player's turns. */
function openDrawerOnNewTurn(): void {
  if (!isHumanTurn() || game.winner !== null) return;
  const cardsOnBoard = game.board.flat().filter(Boolean).length;
  const turn = `${run?.fight}|${game.turn}|${cardsOnBoard}|${game.passesInARow}|${handoff}`;
  if (turn === drawerTurn) return;
  drawerTurn = turn;
  handDrawerOpen = true;
}

/** The smallest a hand card gets when squeezed, so its number stays readable. */
const MIN_HAND_CARD_PX = 44;

/**
 * On laptops the side column fits the window with no page scrolling. The hand
 * is laid out as two rows of four or one row of eight, whichever gives bigger
 * cards: one row suits wide, short windows, where two rows left the cards small
 * and empty space beside the board (Jonas, 2026-11-28). Either way, the cards
 * then shrink just enough that Play stays in view without scrolling. When
 * neither shape fits (a tall math box), one row is kept, since it scrolls less
 * and doesn't make the column jump back to its narrow width (Jonas, 2026-11-30).
 */
function fitHandToColumn(sidebar: HTMLElement): void {
  const laptop = window.matchMedia?.("(min-width: 900px)").matches ?? false;
  const hasHand = sidebar.querySelector(".hand-card, .hand-slot, .card-back") !== null;
  sidebar.style.removeProperty("--hand-card-width");
  if (!laptop) {
    sidebar.classList.remove("one-row-hand");
    return;
  }
  if (!hasHand) {
    // A screen without a hand (the shop) widens the column only if it doesn't fit
    // in the narrow one, as on Jonas's laptop and at 1366×768 (2026-11-30).
    sidebar.classList.remove("one-row-hand");
    if (columnOverflow(sidebar) > 0) sidebar.classList.add("one-row-hand");
    return;
  }
  const twoRow = fitHandLayout(sidebar, false);
  const oneRow = fitHandLayout(sidebar, true);
  // A couple of pixels isn't worth changing the hand's shape for.
  if (oneRow.overflow <= 0 && twoRow.overflow <= 0 && oneRow.width < twoRow.width + 2) fitHandLayout(sidebar, false);
}

/**
 * Lays the hand out in one row or two, shrinks the cards until the column
 * fits (or they reach their smallest), and returns the card width it got and
 * how far the column still overflows.
 */
function fitHandLayout(sidebar: HTMLElement, oneRow: boolean): { width: number; overflow: number } {
  sidebar.classList.toggle("one-row-hand", oneRow);
  sidebar.style.removeProperty("--hand-card-width");
  const card = sidebar.querySelector<HTMLElement>(".hand-card, .hand-slot, .card-back")!;
  const overflow = columnOverflow(sidebar);
  let width = card.getBoundingClientRect().width;
  if (overflow <= 0) return { width, overflow };
  // Each card is 7/5 as tall as it is wide, so with two rows a pixel off the
  // width takes 14/5 pixels off the hand's height.
  const rows = oneRow ? 1 : 2;
  width = Math.max(MIN_HAND_CARD_PX, Math.floor(width - (overflow * 5) / (7 * rows)));
  sidebar.style.setProperty("--hand-card-width", `${width}px`);
  // Rounding can leave the column a fraction of a pixel too tall: a scroll bar
  // that only jiggles (Jonas, 2026-11-28). Shrink a pixel at a time until it fits.
  while (width > MIN_HAND_CARD_PX && columnOverflow(sidebar) > 0) {
    width -= 1;
    sidebar.style.setProperty("--hand-card-width", `${width}px`);
  }
  sidebar.scrollTop = sidebar.scrollHeight;
  return { width, overflow: columnOverflow(sidebar) };
}

/**
 * How many pixels, fractions included, the column's contents stick out past
 * its bottom. scrollHeight rounds to whole pixels, which hides a 0.4px overflow
 * that still makes the browser show a scroll bar.
 */
function columnOverflow(sidebar: HTMLElement): number {
  const last = sidebar.lastElementChild;
  if (!last) return 0;
  const style = getComputedStyle(sidebar);
  const contentBottom =
    last.getBoundingClientRect().bottom + sidebar.scrollTop + parseFloat(getComputedStyle(last).marginBottom) + parseFloat(style.paddingBottom);
  const visibleBottom = sidebar.getBoundingClientRect().bottom - parseFloat(style.borderBottomWidth);
  // A column shorter than the window is exactly its contents' height, which
  // floating point reports as a few billionths of a pixel over; that isn't overflow.
  const overflow = contentBottom - visibleBottom;
  return overflow > 0.05 ? overflow : 0;
}

window.addEventListener("resize", () => {
  // Turning a tablet or narrowing a window can switch between the phone and laptop layouts.
  if (isPhoneLayout() !== app.classList.contains("phone")) render();
  const sidebar = app.querySelector<HTMLElement>(".sidebar");
  if (sidebar) fitHandToColumn(sidebar);
  placeTutorialBox();
});

function pickHandCard(index: number): void {
  if (discardPicks !== null) {
    if (discardPicks.includes(index)) discardPicks = discardPicks.filter((i) => i !== index);
    else if (discardPicks.length < MAX_CARDS_PER_TURN) discardPicks.push(index);
  } else {
    // Clicking the selected card again puts it back down.
    selectedHandIndex = selectedHandIndex === index ? null : index;
    // On phones the drawer closes so the board's glowing spot is in view (Jonas, 2026-11-30).
    if (selectedHandIndex !== null && isPhoneLayout()) {
      handDrawerOpen = false;
      scrollToSpot = true;
    }
  }
  render();
}

function stageSelectedCard(position: Position): void {
  if (selectedHandIndex === null) return;
  staged.push({ handIndex: selectedHandIndex, position });
  selectedHandIndex = null;
  render();
}

/** How far the pointer has to move, in pixels, before pressing a hand card becomes a drag instead of a tap. */
const DRAG_START_PX = 6;

/**
 * Dragging a card from the hand onto the board (from friends' feedback,
 * 2026-11-15: everyone tried to). Pressing a card and moving it picks it up,
 * so the glowing spots show, and a copy of the card follows the pointer.
 * Letting go over a glowing spot puts it there; anywhere else puts it back.
 * A press that doesn't move is still a tap, so tap-then-tap works as before.
 */
function startCardDrag(down: PointerEvent, index: number, source: HTMLButtonElement): void {
  if (down.button !== 0 || source.disabled || discardPicks !== null) return;
  let ghost: HTMLElement | null = null;
  const size = source.getBoundingClientRect();

  const moveGhost = (event: PointerEvent) => {
    ghost!.style.left = `${event.clientX - size.width / 2}px`;
    ghost!.style.top = `${event.clientY - size.height / 2}px`;
    for (const cell of app.querySelectorAll(".cell.drop-target")) cell.classList.remove("drop-target");
    legalCellAt(event.clientX, event.clientY)?.classList.add("drop-target");
  };
  const onMove = (move: PointerEvent) => {
    if (!ghost) {
      if (Math.hypot(move.clientX - down.clientX, move.clientY - down.clientY) < DRAG_START_PX) return;
      ghost = source.cloneNode(true) as HTMLElement;
      ghost.classList.add("drag-ghost");
      ghost.removeAttribute("aria-pressed");
      ghost.setAttribute("aria-hidden", "true");
      ghost.style.width = `${size.width}px`;
      document.body.append(ghost);
      selectedHandIndex = index;
      render();
    }
    moveGhost(move);
  };
  const stop = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    ghost?.remove();
  };
  const onUp = (up: PointerEvent) => {
    stop();
    if (!ghost) return; // It never moved: a tap, which the click handler takes.
    ignoreNextClick();
    const cell = legalCellAt(up.clientX, up.clientY);
    if (cell) stageSelectedCard({ row: Number(cell.dataset.row), col: Number(cell.dataset.col) });
    else clearSelection();
  };
  const onCancel = () => {
    stop();
    if (ghost) clearSelection();
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
}

/** The glowing board spot under the pointer, if there is one. The dragged copy lets the pointer through (CSS). */
function legalCellAt(x: number, y: number): HTMLElement | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>(".cell.legal") ?? null;
}

/** Letting go after a drag also fires a click, which would pick the card up again as a tap; this drops it. */
function ignoreNextClick(): void {
  const swallow = (click: Event) => {
    click.stopPropagation();
    click.preventDefault();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  // The click comes straight after the release, if at all, so don't eat a later real one.
  setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
}

function clearSelection(): void {
  selectedHandIndex = null;
  render();
}

function unstage(placement: Placement): void {
  staged = staged.filter((p) => p !== placement);
  // Taking back a card from the middle of a line could leave a gap or a bend,
  // so keep only staged cards that still form a valid line; return the rest.
  if (staged.length > 0 && validateTurn(game.board, staged.map((p) => p.position), cardLimit(game)) !== null) {
    staged = [];
  }
  render();
}

function clearStaged(): void {
  staged = [];
  selectedHandIndex = null;
  render();
}

/** After a play or a pass: in pass-and-play, hide the cards if the turn changed hands. */
function afterTurn(mover: PlayerId): void {
  if (mode === "twoPlayer" && game.winner === null && game.turn !== mover) handoff = true;
}

function playStagedCards(): void {
  if (mode === "online") {
    const placements = staged;
    resetTurnState();
    sendOnlineMove((match) => match.play(placements));
    render();
    return;
  }
  const mover = game.turn;
  game = playTurn(game, staged);
  afterTurn(mover);
  if (practice) {
    practice.reply = PRACTICE_STEPS[practice.step].reply ?? null;
    practice.step++;
  }
  staged = [];
  selectedHandIndex = null;
  render();
  scheduleComputerTurn();
}

function passPlayerTurn(): void {
  if (mode === "online") {
    resetTurnState();
    sendOnlineMove((match) => match.pass());
    render();
    return;
  }
  const mover = game.turn;
  game = passTurn(game);
  afterTurn(mover);
  staged = [];
  selectedHandIndex = null;
  render();
  scheduleComputerTurn();
}

function startDiscard(): void {
  staged = [];
  selectedHandIndex = null;
  discardPicks = [];
  render();
}

function confirmDiscard(): void {
  if (discardPicks === null) return;
  if (mode === "online") {
    const picks = discardPicks;
    discardPicks = null;
    sendOnlineMove((match) => match.discard(picks));
    render();
    return;
  }
  game = discardCards(game, discardPicks);
  discardPicks = null;
  if (practice) practice.step++;
  render();
}

function scheduleComputerTurn(): void {
  if (mode !== "computer" || game.winner !== null || game.turn !== "computer") return;
  computerTimer = window.setTimeout(() => {
    // In the practice the computer follows the script, so the next step can say what it did.
    const reply = practice?.reply;
    if (practice) practice.reply = null;
    game = reply ? playTurn(game, toPlacements(game.hands.computer, reply)) : takeComputerTurn(game);
    render();
    // If the player is out of cards, the computer keeps going.
    scheduleComputerTurn();
  }, COMPUTER_DELAY_MS);
}

/** Starts the practice fight in place of whatever game is on. */
function startPractice(): void {
  resetTurnState();
  leaveOnlineGame();
  mode = "computer";
  run = newRun();
  game = practiceGame();
  practice = { step: 0, reply: null };
  practiceOffer = false;
  betweenFights = null;
  choosingMode = false;
  lobby = null;
  handoff = false;
}

function chooseMode(): void {
  choosingMode = true;
  render();
}

/** Clears what the player was in the middle of, for a fresh fight. */
function resetTurnState(): void {
  window.clearTimeout(computerTimer);
  selectedHandIndex = null;
  staged = [];
  discardPicks = null;
  shopMessage = null;
  swappingIn = null;
}

/** Dev only: ends the fight as a win, keeping the player's gold as it is. */
function winFightForTesting(): void {
  resetTurnState();
  game = { ...game, gold: { ...game.gold, computer: 0 }, winner: "player" };
  revealBossAtFightEnd(game);
  render();
}

/**
 * After a win, stocks the shop for the run's next fight, once. Called as the
 * screen is drawn, since a fight can end in several places (a play, a pass,
 * the computer's turn).
 */
function openShopIfWon(): void {
  if (!run || practice || betweenFights !== null || runOutcome(run, game) !== "next") return;
  betweenFights = { run: nextFight(run, game), shop: opensShopAfter(run, game) ? stockJokerShop(run.jokers) : null };
}

/** After winning a fight: on to the next one, with the win's gold reward and anything bought. */
function startNextFight(): void {
  if (!run) return;
  resetTurnState();
  run = betweenFights?.run ?? nextFight(run, game);
  betweenFights = null;
  game = startFight(run);
  render();
}

function buyShopJoker(joker: JokerId, replacing?: JokerId): void {
  if (!betweenFights?.shop) return;
  ({ run: betweenFights.run, shop: betweenFights.shop } = buyJoker(betweenFights.run, betweenFights.shop, joker, replacing));
  swappingIn = null;
  shopMessage = replacing ? `Swapped: ${JOKERS[replacing].name} for ${JOKERS[joker].name}.` : `Bought: ${JOKERS[joker].name}.`;
  render();
}

function startSwap(joker: JokerId): void {
  swappingIn = joker;
  render();
}

/** The practice's Joker step: the Joker is given, not sold, since the practice has no shop. */
function takePracticeJoker(): void {
  if (!practice || !run) return;
  run = { ...run, jokers: [PRACTICE_JOKER] };
  game = { ...game, playerJokers: [PRACTICE_JOKER] };
  practice.step++;
}

function startNewGame(newMode: "computer" | "twoPlayer"): void {
  resetTurnState();
  leaveOnlineGame();
  run = newMode === "computer" ? newRun() : null;
  betweenFights = null;
  game = run ? startFight(run) : newGame();
  mode = newMode;
  choosingMode = false;
  handoff = false;
  practice = null;
  practiceOffer = false;
}

/**
 * Saves the run after every screen update, so a reload comes back to the same
 * fight (Jonas, 2026-11-23). Only runs against the computer are saved; other
 * games, and the practice, clear the save, so a reload starts fresh.
 */
function saveOrClearRun(): void {
  if (mode === "computer" && run && !practice) {
    saveRun(localStorage, { run, game, betweenFights });
  } else if (!choosingMode && !lobby) {
    clearRun(localStorage);
  }
}

/** Picks up a saved run on page load, in place of the fresh one, and lets the computer move if it was its turn. */
function restoreSavedRun(): void {
  const saved = loadRun(localStorage);
  if (!saved) return;
  ({ run, game, betweenFights } = saved);
  // A returning player doesn't need the practice offered again.
  practiceOffer = false;
}

restoreSavedRun();
render();
scheduleComputerTurn();
