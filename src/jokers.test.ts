import { describe, expect, it } from "vitest";
import type { Card } from "./cards";
import { type Board, type CardPlay, MAX_CARDS_PER_TURN, cardLimit, newGame, nextStagingSpots, playTurn, scoreTurn, validateTurn } from "./game";
import { JOKER_IDS, type JokerId, MAX_JOKERS } from "./jokers";
import { newRun, nextFight, startFight } from "./run";

const MIDDLE = 7;

function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

/** A board with these cards on it, each at a column of the middle row. */
function boardWith(...placed: { col: number; card: Card; owner: "player" | "computer" }[]): Board {
  const board = newGame().board;
  for (const { col, card, owner } of placed) board[MIDDLE][col] = { card, owner };
  return board;
}

const playAt = (col: number, card: Card): CardPlay => ({ card, position: { row: MIDDLE, col } });

/** Anything Firebase would refuse to save. */
function hasUndefined(value: unknown): boolean {
  if (value === undefined) return true;
  if (value === null || typeof value !== "object") return false;
  return Object.values(value).some(hasUndefined);
}

describe("Jokers in scoring", () => {
  it("scores exactly as before with no Jokers", () => {
    const board = boardWith({ col: 6, card: { rank: 7, suit: "♠" }, owner: "computer" });
    const plays = [playAt(MIDDLE, { rank: 7, suit: "♥" })];
    expect(scoreTurn(board, plays, [])).toEqual(scoreTurn(board, plays));
    expect(scoreTurn(board, plays).jokerEffects).toBeUndefined();
  });

  it("Red Hot: each heart played deals 3 more, and the math says so", () => {
    const score = scoreTurn(boardWith(), [playAt(MIDDLE, { rank: 7, suit: "♥" })], ["redHot"]);
    expect(score.baseDamage).toBe(10);
    expect(score.damage).toBe(10);
    expect(score.jokerEffects).toEqual(["Red Hot: +3 damage"]);
  });

  it("Red Hot counts diamonds too (Jonas, 2026-11-30, since hearts alone barely helped)", () => {
    const score = scoreTurn(boardWith(), [playAt(MIDDLE, { rank: 7, suit: "♦" })], ["redHot"]);
    expect(score.baseDamage).toBe(10);
    expect(score.jokerEffects).toEqual(["Red Hot: +3 damage"]);
  });

  it("Red Hot leaves black cards alone", () => {
    const score = scoreTurn(boardWith(), [playAt(7, { rank: 7, suit: "♠" }), playAt(8, { rank: 7, suit: "♥" })], ["redHot"]);
    expect(score.baseDamage).toBe(10);
    expect(score.jokerEffects).toEqual(["Red Hot: +3 damage"]);
  });

  it("Piggy Bank: each black card played earns 2 more", () => {
    const score = scoreTurn(boardWith(), [playAt(7, { rank: 7, suit: "♠" }), playAt(8, { rank: 3, suit: "♣" })], ["piggyBank"]);
    expect(score.baseGold).toBe(14);
    expect(score.goldGained).toBe(14);
    expect(score.jokerEffects).toEqual(["Piggy Bank: +4 gold"]);
  });

  it("Hitchhiker: a hand using the computer's cards gets +0.5 on its multiplier", () => {
    const board = boardWith({ col: 6, card: { rank: 8, suit: "♠" }, owner: "computer" });
    const score = scoreTurn(board, [playAt(MIDDLE, { rank: 8, suit: "♥" })], ["hitchhiker"]);
    expect(score.hand.name).toBe("Pair");
    expect(score.hand.multiplier).toBe(1.7);
    expect(score.damage).toBe(14);
    expect(score.jokerEffects).toEqual(["Hitchhiker: +0.5 multiplier for using the computer's cards"]);
  });

  it("Hitchhiker gives nothing for a hand of only your own cards", () => {
    const board = boardWith({ col: 6, card: { rank: 8, suit: "♠" }, owner: "player" });
    const score = scoreTurn(board, [playAt(MIDDLE, { rank: 8, suit: "♥" })], ["hitchhiker"]);
    expect(score.hand.multiplier).toBe(1.2);
    expect(score.jokerEffects).toBeUndefined();
  });

  it("Hitchhiker gives nothing without a hand, even next to the computer's card", () => {
    const board = boardWith({ col: 6, card: { rank: 2, suit: "♠" }, owner: "computer" });
    const score = scoreTurn(board, [playAt(MIDDLE, { rank: 9, suit: "♥" })], ["hitchhiker"]);
    expect(score.hand.multiplier).toBe(1);
  });
});

describe("Wild Suit, Short Straight and Lone Wolf", () => {
  const spades = (rank: number): Card => ({ rank, suit: "♠" });
  const clubs = (rank: number): Card => ({ rank, suit: "♣" });

  it("Wild Suit: spades and clubs together make a flush", () => {
    const board = boardWith(
      { col: 3, card: spades(2), owner: "player" },
      { col: 4, card: clubs(5), owner: "player" },
      { col: 5, card: spades(9), owner: "player" },
      { col: 6, card: clubs(12), owner: "player" },
    );
    const plays = [playAt(MIDDLE, spades(7))];
    expect(scoreTurn(board, plays).hand.name).toBe("High Card");
    const score = scoreTurn(board, plays, ["wildSuit"]);
    expect(score.hand.name).toBe("Flush");
    expect(score.handProblem).toBeNull();
    expect(score.hand.multiplier).toBe(3); // ×2.5, +0.5 since 2026-11-30
    expect(score.jokerEffects).toEqual(["Wild Suit: cards of one color count as one suit, +0.5 multiplier"]);
  });

  it("Wild Suit makes every flush hit harder, one suit too (Jonas, 2026-11-30, since it barely helped)", () => {
    const board = boardWith(
      { col: 3, card: spades(2), owner: "player" },
      { col: 4, card: spades(5), owner: "player" },
      { col: 5, card: spades(9), owner: "player" },
      { col: 6, card: spades(12), owner: "player" },
    );
    const plays = [playAt(MIDDLE, spades(7))];
    expect(scoreTurn(board, plays).hand.multiplier).toBe(2.5);
    const score = scoreTurn(board, plays, ["wildSuit"]);
    expect(score.hand.name).toBe("Flush");
    expect(score.hand.multiplier).toBe(3);
    expect(score.jokerEffects).toEqual(["Wild Suit: +0.5 multiplier for a flush"]);
  });

  it("a straight flush gets both Wild Suit's and Short Straight's bonus", () => {
    const plays = [5, 6, 7, 8, 9].map((rank, i) => playAt(MIDDLE + i, spades(rank)));
    expect(scoreTurn(boardWith(), plays).hand.multiplier).toBe(4);
    const score = scoreTurn(boardWith(), plays, ["wildSuit", "shortStraight"]);
    expect(score.hand.name).toBe("Straight Flush");
    expect(score.hand.multiplier).toBe(5);
  });

  it("Wild Suit doesn't touch other hands", () => {
    const pair = [playAt(MIDDLE, spades(7)), playAt(MIDDLE + 1, { rank: 7, suit: "♥" })];
    const score = scoreTurn(boardWith(), pair, ["wildSuit"]);
    expect(score.hand.multiplier).toBe(1.2);
    expect(score.jokerEffects).toBeUndefined();
  });

  it("Wild Suit: hearts and diamonds together make a flush too (2026-11-23, to make it worth buying)", () => {
    const board = boardWith(
      { col: 3, card: { rank: 2, suit: "♥" }, owner: "player" },
      { col: 4, card: { rank: 5, suit: "♦" }, owner: "player" },
      { col: 5, card: { rank: 9, suit: "♥" }, owner: "player" },
      { col: 6, card: { rank: 12, suit: "♦" }, owner: "player" },
    );
    const plays = [playAt(MIDDLE, { rank: 7, suit: "♥" })];
    expect(scoreTurn(board, plays).hand.name).toBe("High Card");
    expect(scoreTurn(board, plays, ["wildSuit"]).hand.name).toBe("Flush");
  });

  it("Wild Suit doesn't mix red and black", () => {
    const board = boardWith(
      { col: 3, card: { rank: 2, suit: "♥" }, owner: "player" },
      { col: 4, card: clubs(5), owner: "player" },
      { col: 5, card: { rank: 9, suit: "♥" }, owner: "player" },
      { col: 6, card: spades(12), owner: "player" },
    );
    expect(scoreTurn(board, [playAt(MIDDLE, { rank: 7, suit: "♦" })], ["wildSuit"]).hand.name).not.toBe("Flush");
  });

  it("Short Straight: four cards in a row are a straight", () => {
    const plays = [5, 6, 7, 8].map((rank, i) => playAt(MIDDLE + i, { rank, suit: i % 2 ? "♥" : "♠" }));
    expect(scoreTurn(boardWith(), plays).handProblem).not.toBeNull();
    const score = scoreTurn(boardWith(), plays, ["shortStraight"]);
    expect(score.hand.name).toBe("Straight");
    expect(score.handProblem).toBeNull();
    expect(score.hand.multiplier).toBe(3); // ×2.5, +0.5 since 2026-11-23
    expect(score.jokerEffects).toEqual(["Short Straight: a straight of 4 cards, +0.5 multiplier"]);
  });

  it("Short Straight works with the ace low", () => {
    const plays = [14, 2, 3, 4].map((rank, i) => playAt(MIDDLE + i, spades(rank)));
    expect(scoreTurn(boardWith(), plays, ["shortStraight"]).hand.name).toBe("Straight");
  });

  it("Short Straight makes every straight hit harder, 5 cards too (Jonas, 2026-11-23, since it barely helped)", () => {
    const plays = [5, 6, 7, 8, 9].map((rank, i) => playAt(MIDDLE + i, { rank, suit: i % 2 ? "♥" : "♠" }));
    expect(scoreTurn(boardWith(), plays).hand.multiplier).toBe(2.5);
    const score = scoreTurn(boardWith(), plays, ["shortStraight"]);
    expect(score.hand.name).toBe("Straight");
    expect(score.hand.multiplier).toBe(3);
    expect(score.jokerEffects).toEqual(["Short Straight: +0.5 multiplier for a straight"]);
  });

  it("Short Straight doesn't touch other hands", () => {
    const pair = [playAt(MIDDLE, spades(7)), playAt(MIDDLE + 1, { rank: 7, suit: "♥" })];
    const score = scoreTurn(boardWith(), pair, ["shortStraight"]);
    expect(score.hand.multiplier).toBe(1.2);
    expect(score.jokerEffects).toBeUndefined();
  });

  it("Lone Wolf: one card played by itself counts double", () => {
    const score = scoreTurn(boardWith(), [playAt(MIDDLE, { rank: 7, suit: "♥" })], ["loneWolf"]);
    expect(score.baseDamage).toBe(14);
    expect(score.damage).toBe(14);
    expect(score.jokerEffects).toEqual(["Lone Wolf: +7 for playing one card"]);
  });

  it("Lone Wolf does nothing when two cards are played", () => {
    const score = scoreTurn(boardWith(), [playAt(7, spades(7)), playAt(8, { rank: 7, suit: "♥" })], ["loneWolf"]);
    expect(score.baseDamage).toBe(7);
    expect(score.jokerEffects).toBeUndefined();
  });

  it("there are now 7 Jokers to choose from", () => {
    expect(JOKER_IDS).toHaveLength(7);
  });
});

describe("Sixth Card", () => {
  const sixInARow = [7, 8, 9, 10, 11, 12].map((col) => ({ row: MIDDLE, col }));
  const hand: Card[] = [2, 3, 4, 6, 8, 9, 10, 14].map((rank) => ({ rank, suit: "♠" }));
  const placements = sixInARow.map((position, handIndex) => ({ handIndex, position }));

  it("says in the move's math which card it let in outside the hand (Jonas thought it was a bug, 2026-11-23)", () => {
    const board = newGame().board;
    const line = (cards: Card[]): CardPlay[] => cards.map((card, i) => ({ card, position: { row: MIDDLE, col: 5 + i } }));
    const twoPairAndNine = line([
      { rank: 7, suit: "♥" },
      { rank: 7, suit: "♠" },
      { rank: 8, suit: "♥" },
      { rank: 8, suit: "♠" },
      { rank: 9, suit: "♦" },
    ]);
    const score = scoreTurn(board, twoPairAndNine, ["sixthCard"]);
    expect(score.hand.name).toBe("Two Pair");
    expect(score.handProblem).toBeNull();
    expect(score.jokerEffects).toEqual(["Sixth Card: 9♦ is the extra card, outside the hand"]);
    // A play where every card is in the hand needs no Sixth Card line.
    expect(scoreTurn(board, twoPairAndNine.slice(0, 4), ["sixthCard"]).jokerEffects).toBeUndefined();
  });

  it("allows a sixth card only with the Joker", () => {
    const board = newGame().board;
    expect(validateTurn(board, sixInARow)).toContain("at most 5");
    expect(validateTurn(board, sixInARow, 6)).toBeNull();
    expect(nextStagingSpots(board, sixInARow.slice(0, 5))).toEqual([]);
    expect(nextStagingSpots(board, sixInARow.slice(0, 5), 6).length).toBeGreaterThan(0);
  });

  it("lets the player play 6 cards with it, and refuses 6 without it", () => {
    const withJoker = newGame(seededRandom(1), { deck: newRun().deck, gold: 200, hand, jokers: ["sixthCard"] });
    expect(cardLimit(withJoker)).toBe(6);
    expect(playTurn(withJoker, placements).board.flat().filter(Boolean)).toHaveLength(6);

    const without = newGame(seededRandom(1), { deck: newRun().deck, gold: 200, hand });
    expect(cardLimit(without)).toBe(MAX_CARDS_PER_TURN);
    expect(() => playTurn(without, placements)).toThrow("at most 5");
  });
});

describe("whose Jokers count", () => {
  it("only helps the player, not the computer's turns", () => {
    const hand: Card[] = [{ rank: 7, suit: "♥" }, ...[2, 3, 4, 5, 6, 8, 9].map((rank) => ({ rank, suit: "♠" as const }))];
    const game = newGame(seededRandom(2), { deck: newRun().deck, gold: 200, hand, jokers: ["redHot"] });
    const afterPlayer = playTurn(game, [{ handIndex: 0, position: { row: MIDDLE, col: MIDDLE } }]);
    expect(afterPlayer.lastMove!.jokerEffects).toEqual(["Red Hot: +3 damage"]);
    expect(afterPlayer.gold.computer).toBe(190);

    const computerHeart = afterPlayer.hands.computer.findIndex((card) => card.suit === "♥" && card.rank <= 10);
    afterPlayer.hands.computer[Math.max(0, computerHeart)] = { rank: 7, suit: "♥" };
    const afterComputer = playTurn(afterPlayer, [{ handIndex: Math.max(0, computerHeart), position: { row: MIDDLE - 1, col: MIDDLE } }]);
    expect(afterComputer.lastMove!.jokerEffects).toBeUndefined();
  });

  it("saves nothing Firebase would refuse in games with no Jokers", () => {
    const hand: Card[] = [2, 3, 4, 5, 6, 8, 9, 10].map((rank) => ({ rank, suit: "♠" }));
    const game = newGame(seededRandom(1), { deck: newRun().deck, gold: 200, hand });
    expect("playerJokers" in game).toBe(false);
    expect(hasUndefined(playTurn(game, [{ handIndex: 0, position: { row: MIDDLE, col: MIDDLE } }]))).toBe(false);
  });
});

describe("Jokers over a run", () => {
  it("lets you hold up to 5", () => {
    expect(MAX_JOKERS).toBe(5);
  });

  it("carries owned Jokers into every later fight", () => {
    const run = { ...newRun(), jokers: ["redHot"] as JokerId[] };
    expect(startFight(run).playerJokers).toEqual(["redHot"]);

    const won = { ...startFight(run), winner: "player" as const };
    const fightTwo = nextFight(run, won);
    expect(startFight(fightTwo).playerJokers).toEqual(["redHot"]);
    const fightThree = nextFight(fightTwo, { ...startFight(fightTwo), winner: "player" });
    expect(startFight(fightThree).playerJokers).toEqual(["redHot"]);
  });
});
