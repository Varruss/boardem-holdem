import { ACE, type Card, KING, QUEEN, type Suit, cardLabel, createDeck } from "./cards";
import { type CardPlay, type GameState, type Placement, newGame } from "./game";
import type { JokerId } from "./jokers";

/**
 * The practice fight (Jonas, 2026-11-16): a scripted fight that teaches the
 * whole game one idea at a time. The board, both hands, the order of both
 * decks, and the computer's replies are all fixed, so every step can name the
 * exact card to play and where. Each step is checked against the real rules
 * in practice.test.ts, so the script can't ask for an illegal move. The
 * longer plays grow to the right, away from the practice box, which floats
 * over the board's bottom-left corner on laptops.
 */

/** The computer starts with less gold than in a real fight, so the practice ends in about 9 turns. */
export const PRACTICE_COMPUTER_GOLD = 120;
/** The Joker the practice gives the player, since it has no shop. */
export const PRACTICE_JOKER: JokerId = "shortStraight";

export type PracticeTask =
  /** Read, then press Next. */
  | { kind: "read" }
  /** Play these cards, in this order, each on its spot. */
  | { kind: "play"; plays: CardPlay[] }
  /** Take the practice Joker, which a real run's shop sells after a win. */
  | { kind: "takeJoker" }
  /** Discard exactly these cards. */
  | { kind: "discard"; cards: Card[] }
  /** The practice is won: off to a real run. */
  | { kind: "done" };

export interface PracticeStep {
  title: string;
  text: string;
  task: PracticeTask;
  /** The computer's move after the player's play, if this step ends the player's turn. */
  reply?: CardPlay[];
}

const c = (rank: number, suit: Suit): Card => ({ rank, suit });
const at = (card: Card, row: number, col: number): CardPlay => ({ card, position: { row, col } });

// The player's opening hand, then their deck. Draws come off the end of the deck, so it's listed last-drawn first.
const PLAYER_HAND: Card[] = [c(9, "♥"), c(9, "♦"), c(5, "♠"), c(KING, "♥"), c(KING, "♠"), c(8, "♣"), c(2, "♣"), c(3, "♠")];
const PLAYER_DRAWS: Card[] = [
  c(4, "♥"), // after step 1
  c(5, "♦"), // after step 2
  c(6, "♥"), // after step 3
  c(7, "♦"), // after step 4, which plays 2 cards
  c(ACE, "♥"),
  c(10, "♥"), // after the straight, which plays 4
  c(QUEEN, "♥"),
  c(4, "♠"),
  c(6, "♣"),
  c(3, "♥"), // for the discard of 2
  c(2, "♥"),
];
const COMPUTER_HAND: Card[] = [c(9, "♠"), c(5, "♣"), c(4, "♦"), c(8, "♥"), c(10, "♦"), c(2, "♠"), c(3, "♣"), c(6, "♠")];

/** The rest of a 52-card deck after `used`, so the cards-left clock looks like a real fight's. */
function restOfDeck(used: Card[]): Card[] {
  const isUsed = (card: Card) => used.some((u) => u.rank === card.rank && u.suit === card.suit);
  return createDeck().filter((card) => !isUsed(card));
}

export function practiceGame(): GameState {
  const game = newGame();
  const playerFiller = restOfDeck([...PLAYER_HAND, ...PLAYER_DRAWS]);
  const computerDeck = restOfDeck(COMPUTER_HAND);
  return {
    ...game,
    // The filler sits at the start of the deck, so it's drawn only after the script's cards.
    decks: { player: [...playerFiller, ...[...PLAYER_DRAWS].reverse()], computer: computerDeck },
    hands: { player: [...PLAYER_HAND], computer: [...COMPUTER_HAND] },
    gold: { player: game.gold.player, computer: PRACTICE_COMPUTER_GOLD },
  };
}

export const PRACTICE_STEPS: PracticeStep[] = [
  {
    title: "Practice fight",
    text:
      "Win by knocking the computer's gold down to 0. Your gold is your health and your money, so guard it. " +
      `Here the computer starts with ${PRACTICE_COMPUTER_GOLD} to keep this short.`,
    task: { kind: "read" },
  },
  {
    title: "Red cards hit",
    text: "Red cards (♥ ♦) take gold from the computer. Drag 9♥ to the middle of the board (or tap it, then the glowing spot), then press Play.",
    task: { kind: "play", plays: [at(c(9, "♥"), 7, 7)] },
    reply: [at(c(9, "♠"), 7, 8)],
  },
  {
    title: "Build off any card",
    text: "The computer made a Pair with your 9. Lines score as poker hands, using anyone's cards. Add 9♦ for Three of a Kind: ×2.",
    task: { kind: "play", plays: [at(c(9, "♦"), 7, 6)] },
    reply: [at(c(5, "♣"), 8, 7)],
  },
  {
    title: "Black cards pay you",
    text: "Black cards (♠ ♣) earn you gold instead, which heals you. Pair your 5♠ with the computer's 5♣.",
    task: { kind: "play", plays: [at(c(5, "♠"), 9, 7)] },
    reply: [at(c(4, "♦"), 6, 6)],
  },
  {
    title: "Face cards",
    text:
      "J, Q and K only count as part of a hand, and each has a power. A King raises a shield against the next hit. " +
      "Play K♠ and K♥ after the three 9s: yours and the computer's together make a Full House.",
    task: { kind: "play", plays: [at(c(KING, "♠"), 7, 9), at(c(KING, "♥"), 7, 10)] },
    reply: [at(c(8, "♥"), 8, 8)],
  },
  {
    title: "Jokers",
    text:
      "Your shield blocked that hit. After each fight you win, the shop offers 3 Jokers, powers that last the whole run, and you can buy one with gold. " +
      "Here's one for free: Short Straight.",
    task: { kind: "takeJoker" },
  },
  {
    title: "Several cards at once",
    text: "Play up to 5 cards in one straight line, and every one must be part of the hand. With Short Straight, 4 in a row is a Straight. Play 7♦, 6♥, 5♦, 4♥.",
    task: { kind: "play", plays: [at(c(7, "♦"), 10, 7), at(c(6, "♥"), 10, 8), at(c(5, "♦"), 10, 9), at(c(4, "♥"), 10, 10)] },
    reply: [at(c(10, "♦"), 6, 10)],
  },
  {
    title: "Discard",
    text: "Discard swaps cards you don't want for new ones, 3 times a fight, without using your turn. Press Discard, pick 2♣ and 3♠, and confirm.",
    task: { kind: "discard", cards: [c(2, "♣"), c(3, "♠")] },
  },
  {
    title: "Finish it",
    text: "Five cards of one suit make a Flush, and a Queen heals you half the damage. Play A♥, Q♥, 10♥, 3♥, 2♥ in a row.",
    task: {
      kind: "play",
      plays: [at(c(ACE, "♥"), 5, 10), at(c(QUEEN, "♥"), 5, 11), at(c(10, "♥"), 5, 12), at(c(3, "♥"), 5, 13), at(c(2, "♥"), 5, 14)],
    },
  },
  {
    title: "You won the practice!",
    text:
      "That's the game. Two more things: the clock under each gold total counts cards left, and when both decks run out, " +
      "sudden death multiplies damage until someone is knocked out. The Rules button has the rest.",
    task: { kind: "done" },
  },
];

function sameCard(a: Card, b: Card): boolean {
  return a.rank === b.rank && a.suit === b.suit;
}

/** Where `card` is in `hand`, or -1. */
export function findInHand(hand: readonly Card[], card: Card): number {
  return hand.findIndex((held) => sameCard(held, card));
}

/** The plays as placements from this hand. Throws if a card isn't there, which would mean the script is wrong. */
export function toPlacements(hand: readonly Card[], plays: readonly CardPlay[]): Placement[] {
  return plays.map(({ card, position }) => {
    const handIndex = findInHand(hand, card);
    if (handIndex < 0) throw new Error(`The practice expected ${cardLabel(card)} in the hand.`);
    return { handIndex, position };
  });
}

/**
 * The next card the player should put down on a "play" step, given how many
 * they've placed so far, or null once they're all down (time to press Play).
 */
export function nextPracticePlay(step: PracticeStep, placed: number): CardPlay | null {
  return step.task.kind === "play" ? (step.task.plays[placed] ?? null) : null;
}
