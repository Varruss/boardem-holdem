import { describe, expect, it } from "vitest";
import { ACE, JACK, KING, QUEEN, type Card, cardLabel, createDeck, shuffle } from "./cards";
import {
  BOARD_SIZE,
  cardsLeft,
  chooseComputerDiscard,
  DISCARDS_PER_FIGHT,
  type GameState,
  HAND_SIZE,
  STARTING_GOLD,
  chooseComputerMove,
  discardCards,
  legalPositions,
  newGame,
  nextStagingSpots,
  passTurn,
  playTurn,
  scoreTurn,
  suddenDeathMultiplier,
  withSuddenDeath,
  takeComputerTurn,
  toCardPlays,
  validateTurn,
} from "./game";

/** A predictable stand-in for Math.random, so each test plays out the same way every run. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

const mid = Math.floor(BOARD_SIZE / 2);
/** A spot measured from the center of the board, so tests work for any board size. */
function at(rowOffset: number, colOffset: number) {
  return { row: mid + rowOffset, col: mid + colOffset };
}
const center = at(0, 0);

/** A fresh game where the player's hand starts with `cards`. */
function gameWithPlayerCards(...cards: Card[]): GameState {
  const game = newGame(seededRandom(1));
  game.hands.player.splice(0, cards.length, ...cards);
  return game;
}

/** A game with one card already in the center, so later moves must touch it. */
function gameWithCenterCard(): GameState {
  const game = newGame(seededRandom(1));
  game.board[mid][mid] = { card: { rank: 2, suit: "♣" }, owner: "computer" };
  return game;
}

/** Plays a whole game where both sides use the computer's strategy (passing when stuck). */
function playOut(game: GameState, random: () => number): GameState {
  while (game.winner === null) {
    game = takeComputerTurn(game, random);
  }
  return game;
}

describe("cards and deck", () => {
  it("is a full 52-card deck: 2 through 10, J, Q, K, and A in four suits", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardLabel)).size).toBe(52);
    expect(Math.min(...deck.map((c) => c.rank))).toBe(2);
    expect(deck.filter((c) => c.rank === ACE)).toHaveLength(4);
  });

  it("shuffles into a new order without losing or adding cards", () => {
    const deck = createDeck();
    const shuffled = shuffle(deck, seededRandom(42));
    expect(shuffled.map(cardLabel)).not.toEqual(deck.map(cardLabel));
    expect([...shuffled.map(cardLabel)].sort()).toEqual([...deck.map(cardLabel)].sort());
  });

  it("gives each player their own deck, deals 8, and starts both at 100 gold", () => {
    const game = newGame(seededRandom(7));
    expect(game.hands.player).toHaveLength(HAND_SIZE);
    expect(game.hands.computer).toHaveLength(HAND_SIZE);
    expect(game.decks.player).toHaveLength(52 - HAND_SIZE);
    expect(game.decks.computer).toHaveLength(52 - HAND_SIZE);
    expect(game.gold).toEqual({ player: STARTING_GOLD, computer: STARTING_GOLD });
    expect(game.discardsLeft.player).toBe(DISCARDS_PER_FIGHT);
    expect(game.turn).toBe("player");
  });
});

describe("placement rules", () => {
  it("starts the game in the center", () => {
    const game = newGame(seededRandom(1));
    expect(legalPositions(game.board)).toEqual([center]);
    expect(validateTurn(game.board, [at(-4, -4)])).toMatch(/middle/);
    expect(validateTurn(game.board, [center, at(0, 1)])).toBeNull();
  });

  it("accepts up to 5 cards in one straight line that touches the board", () => {
    const { board } = gameWithCenterCard();
    const rowAbove = [-4, -3, -2, -1, 0].map((col) => at(-1, col));
    expect(validateTurn(board, rowAbove)).toBeNull();
  });

  it("lets a line hop over a card already on the board", () => {
    const { board } = gameWithCenterCard();
    // These two sit on either side of the center card: no gap.
    expect(validateTurn(board, [at(0, -1), at(0, 1)])).toBeNull();
  });

  it("refuses a bent line, a gap, a 6th card, or cards that don't touch", () => {
    const { board } = gameWithCenterCard();
    expect(validateTurn(board, [at(0, -1), at(-1, 0)])).toMatch(/straight line/);
    expect(validateTurn(board, [at(0, 1), at(0, 3)])).toMatch(/gap/);
    const six = [-4, -3, -2, -1, 1, 2].map((col) => at(-1, col));
    expect(validateTurn(board, six)).toMatch(/at most 5/);
    expect(validateTurn(board, [at(-4, -4), at(-4, -3)])).toMatch(/touch/);
    expect(validateTurn(board, [center])).toMatch(/taken/);
  });

  it("offers spots that extend the line, hopping over cards on the board", () => {
    const { board } = gameWithCenterCard();
    const spots = nextStagingSpots(board, [at(0, -1)]);
    expect(spots).toContainEqual(at(0, 1)); // past the center card
    expect(spots).toContainEqual(at(-1, -1)); // other direction still open
    const spotsAfterTwo = nextStagingSpots(board, [at(0, -1), at(0, -2)]);
    expect(spotsAfterTwo).toEqual([at(0, -3), at(0, 1)]); // now locked to the row
  });
});

describe("red and black", () => {
  it("a red 7 and a black 7 in one turn: the pair takes 8 from the computer and gives the player 8", () => {
    const game = gameWithPlayerCards({ rank: 7, suit: "♥" }, { rank: 7, suit: "♠" });
    const after = playTurn(game, [
      { handIndex: 0, position: center },
      { handIndex: 1, position: at(0, 1) },
    ]);
    expect(after.gold).toEqual({ player: STARTING_GOLD + 8, computer: STARTING_GOLD - 8 }); // 7 × 1.2 = 8.4, rounded
    expect(after.lastMove).toMatchObject({ by: "player", damage: 8, goldGained: 8 });
    expect(after.board[mid][mid + 1]?.card).toEqual({ rank: 7, suit: "♠" });
    expect(after.hands.player).toHaveLength(HAND_SIZE); // drew back up
    expect(after.turn).toBe("computer");
  });

  it("ends the game when someone reaches 0 gold, without going negative", () => {
    const game = gameWithPlayerCards({ rank: 9, suit: "♦" });
    game.gold.computer = 5;
    const after = playTurn(game, [{ handIndex: 0, position: center }]);
    expect(after.gold.computer).toBe(0);
    expect(after.winner).toBe("player");
    expect(() => playTurn(after, [{ handIndex: 0, position: at(-1, 0) }])).toThrow("over");
  });
});

describe("the clock", () => {
  it("counts cards left and the fewest turns they last, playing 5 a turn", () => {
    const game = newGame(seededRandom(1));
    expect(cardsLeft(game, "player")).toBe(52);
    game.decks.player = [];
    game.hands.player = game.hands.player.slice(0, 4);
    expect(cardsLeft(game, "player")).toBe(4);
  });
});

describe("discards", () => {
  it("shuffles discarded cards back into the deck, so discarding costs no turns", () => {
    const game = newGame(seededRandom(2));
    const swapped = game.hands.player.slice(0, 4).map(cardLabel);
    const after = discardCards(game, [0, 1, 2, 3], seededRandom(3));
    expect(after.decks.player).toHaveLength(game.decks.player.length);
    expect(cardsLeft(after, "player")).toEqual(cardsLeft(game, "player"));
    // The new cards are drawn before the old ones go back, so they're all different.
    expect(after.hands.player.map(cardLabel).filter((label) => swapped.includes(label))).toEqual([]);
    expect(after.decks.player.map(cardLabel)).toEqual(expect.arrayContaining(swapped));
  });

  it("can't discard with an empty deck", () => {
    const game = newGame(seededRandom(2));
    game.decks.player = [];
    expect(() => discardCards(game, [0])).toThrow(/deck is empty/);
  });

  it("swaps cards for new ones without ending the turn, up to 3 times", () => {
    let game = newGame(seededRandom(2));
    const before = game.hands.player.map(cardLabel);
    game = discardCards(game, [0, 1, 2]);
    expect(game.hands.player).toHaveLength(HAND_SIZE);
    expect(game.hands.player.map(cardLabel)).not.toContain(before[0]);
    expect(game.decks.player).toHaveLength(52 - HAND_SIZE); // the 3 old cards went back in
    expect(game.turn).toBe("player");
    expect(game.discardsLeft.player).toBe(2);

    game = discardCards(discardCards(game, [0]), [0]);
    expect(() => discardCards(game, [0])).toThrow("No discards");
  });

  it("refuses discarding more than 5 cards at once", () => {
    expect(() => discardCards(newGame(seededRandom(2)), [0, 1, 2, 3, 4, 5])).toThrow();
  });
});

describe("computer opponent", () => {
  // Each computer move tries several thousand lines, so a whole game takes over a second (10 games, cut from 20 on 2026-11-16 when they passed 20 s).
  it("plays legal lines of up to 5 cards through many whole games", { timeout: 240_000 }, () => {
    for (let seed = 1; seed <= 10; seed++) {
      const random = seededRandom(seed);
      const game = playOut(newGame(random), random); // playTurn throws if a move is illegal
      expect(game.winner).not.toBeNull();
      // No card lost or duplicated: 104 cards (two decks) between the board, hands, and decks.
      const onBoard = game.board.flat().flatMap((spot) => (spot ? [spot.card] : []));
      const everyCard = [
        ...onBoard,
        ...game.hands.player,
        ...game.hands.computer,
        ...game.decks.player,
        ...game.decks.computer,
      ];
      expect(everyCard).toHaveLength(104);
    }
  });

  it("plays a pair when it has one, instead of just its biggest cards", () => {
    const game = newGame(seededRandom(5));
    game.board[mid][mid] = { card: { rank: 3, suit: "♣" }, owner: "player" };
    game.turn = "computer";
    game.hands.computer = [
      { rank: 5, suit: "♥" },
      { rank: 5, suit: "♦" },
      { rank: 10, suit: "♠" },
      { rank: 9, suit: "♣" },
      { rank: 8, suit: "♠" },
      { rank: 7, suit: "♣" },
      { rank: 4, suit: "♥" },
      { rank: 2, suit: "♦" },
    ];
    const move = chooseComputerMove(game);
    const playedRanks = move.map((p) => game.hands.computer[p.handIndex].rank);
    expect(playedRanks.filter((rank) => rank === 5)).toHaveLength(2);
    expect(scoreTurn(game.board, toCardPlays(game, move)).hand.name).toBe("Pair");
  });
});

describe("poker hands", () => {
  const card = (rank: number, suit: Card["suit"]): Card => ({ rank, suit });
  const emptyBoard = () => newGame(seededRandom(1)).board;
  /** Plays `cards` left to right along the middle row, starting at the center. */
  const inARow = (...cards: Card[]) => cards.map((c, i) => ({ card: c, position: at(0, i) }));

  it("a pair of 5s scores more than two unmatched cards, and names the hand", () => {
    const pair = scoreTurn(emptyBoard(), inARow(card(5, "♥"), card(5, "♦")));
    const unmatched = scoreTurn(emptyBoard(), inARow(card(5, "♥"), card(6, "♦")));
    expect(pair.hand.name).toBe("Pair");
    expect(pair.damage).toBe(12); // (5 + 5) × 1.2
    expect(unmatched.hand.name).toBe("High Card");
    expect(unmatched.damage).toBe(11);
  });

  it("multiplies damage and gold separately: a red flush deals 2.5×", () => {
    const flush = scoreTurn(emptyBoard(), inARow(card(2, "♥"), card(3, "♥"), card(4, "♥"), card(5, "♥"), card(7, "♥")));
    expect(flush.hand.name).toBe("Flush");
    expect(flush).toMatchObject({ damage: 53, goldGained: 0 }); // 21 × 2.5 = 52.5, rounded
  });

  it("counts an ace as 11 and a face card as 10", () => {
    expect(scoreTurn(emptyBoard(), inARow(card(ACE, "♠"))).goldGained).toBe(11);
    expect(scoreTurn(emptyBoard(), inARow(card(13, "♥"))).damage).toBe(10);
  });

  it("makes straights with face cards, like 10-J-Q-K-A", () => {
    const royal = scoreTurn(emptyBoard(), inARow(card(10, "♠"), card(11, "♥"), card(12, "♣"), card(13, "♦"), card(ACE, "♠")));
    expect(royal.hand.name).toBe("Straight");
  });

  it("keeps each side's total before the multiplier, for showing the math", () => {
    // Red 9 and black 9: 1.2 × 9 = 10.8 on each side, rounded to 11.
    const pair = scoreTurn(emptyBoard(), inARow(card(9, "♦"), card(9, "♠")));
    expect(pair).toMatchObject({ baseDamage: 9, baseGold: 9, damage: 11, goldGained: 11 });
  });

  it("uses the opponent's cards to make the hand, but only your cards add damage", () => {
    const board = emptyBoard();
    board[mid][mid] = { card: card(5, "♣"), owner: "computer" };
    const score = scoreTurn(board, [{ card: card(5, "♥"), position: at(0, 1) }]);
    expect(score.hand.name).toBe("Pair");
    expect(score).toMatchObject({ damage: 6, goldGained: 0 }); // 5 × 1.2
  });

  it("checks a single card's row and column, and keeps the better hand", () => {
    const board = emptyBoard();
    board[mid][mid] = { card: card(2, "♠"), owner: "computer" }; // to the left: no match
    board[mid - 1][mid + 1] = { card: card(9, "♣"), owner: "computer" }; // above: a match
    const score = scoreTurn(board, [{ card: card(9, "♥"), position: at(0, 1) }]);
    expect(score.hand.name).toBe("Pair");
    expect(score.handPositions).toEqual([at(-1, 1), at(0, 1)]);
  });

  it("in a line longer than 5, only scores runs of 5 that include a card you played", () => {
    const board = emptyBoard();
    // Three 7s already on the board, at the far end from where the new card goes.
    [card(7, "♠"), card(7, "♣"), card(7, "♦"), card(2, "♥"), card(3, "♠")].forEach((c, i) => {
      board[mid][mid + i] = { card: c, owner: "computer" };
    });
    const score = scoreTurn(board, [{ card: card(3, "♥"), position: at(0, 5) }]);
    // The run with all three 7s doesn't include the new card, so the best is 7-7-2-3-3.
    expect(score.hand.name).toBe("Two Pair");
    expect(score.handPositions).toEqual([1, 2, 3, 4, 5].map((i) => at(0, i)));
  });

  it("records the hand on the move", () => {
    const game = gameWithPlayerCards(card(8, "♦"), card(8, "♠"));
    const after = playTurn(game, [
      { handIndex: 0, position: center },
      { handIndex: 1, position: at(0, 1) },
    ]);
    expect(after.lastMove?.hand.name).toBe("Pair");
    expect(after.gold).toEqual({ player: STARTING_GOLD + 10, computer: STARTING_GOLD - 10 }); // 8 × 1.2 = 9.6, rounded
  });
});

describe("face cards", () => {
  const card = (rank: number, suit: Card["suit"]): Card => ({ rank, suit });
  const emptyBoard = () => newGame(seededRandom(1)).board;
  const inARow = (...cards: Card[]) => cards.map((c, i) => ({ card: c, position: at(0, i) }));

  it("refuses a King played alone, and says why", () => {
    const score = scoreTurn(emptyBoard(), inARow(card(KING, "♠")));
    expect(score.handProblem).toMatch(/King only counts as part of a pair or better/);
    const game = gameWithPlayerCards(card(KING, "♠"));
    expect(() => playTurn(game, [{ handIndex: 0, position: center }])).toThrow(/pair or better/);
  });

  it("accepts a King next to another King", () => {
    expect(scoreTurn(emptyBoard(), inARow(card(KING, "♠"), card(KING, "♥"))).handProblem).toBeNull();
  });

  it("accepts a face card that finishes a straight", () => {
    const straight = scoreTurn(emptyBoard(), inARow(card(9, "♠"), card(10, "♥"), card(JACK, "♣"), card(QUEEN, "♦"), card(KING, "♠")));
    expect(straight.handProblem).toBeNull();
    expect(straight.hand.name).toBe("Straight");
  });

  it("refuses a face card that's only a bystander next to someone else's pair", () => {
    const board = emptyBoard();
    board[mid][mid] = { card: card(5, "♣"), owner: "computer" };
    board[mid][mid + 1] = { card: card(5, "♥"), owner: "computer" };
    const score = scoreTurn(board, [{ card: card(QUEEN, "♠"), position: at(0, 2) }]);
    expect(score.handProblem).toMatch(/Queen/);
  });

  it("lets a face card already on the board help a hand without its power going off", () => {
    const board = emptyBoard();
    board[mid][mid] = { card: card(KING, "♣"), owner: "computer" };
    const score = scoreTurn(board, [{ card: card(KING, "♥"), position: at(0, 1) }]);
    expect(score.handProblem).toBeNull();
    expect(score.hand.name).toBe("Pair");
    // The King played this turn sets off a shield; the one on the board doesn't add anything.
    expect(score.powers).toEqual({ jack: false, queen: false, king: true });
  });

  it("Jack: black cards deal damage instead of earning gold", () => {
    // Two black Jacks, 10 + 10 = 20, as damage: 1.2 × 20 = 24.
    const score = scoreTurn(emptyBoard(), inARow(card(JACK, "♠"), card(JACK, "♣")));
    expect(score).toMatchObject({ convertedGold: 20, baseDamage: 20, baseGold: 0, damage: 24, goldGained: 0 });
  });

  it("Queen: heals half the damage dealt, and two Queens heal no more than one", () => {
    // Two red Queens: 1.2 × 20 = 24 damage, healing 12.
    const score = scoreTurn(emptyBoard(), inARow(card(QUEEN, "♥"), card(QUEEN, "♦")));
    expect(score).toMatchObject({ damage: 24, lifesteal: 12, goldGained: 0 });
    const game = gameWithPlayerCards(card(QUEEN, "♥"), card(QUEEN, "♦"));
    const after = playTurn(game, [
      { handIndex: 0, position: center },
      { handIndex: 1, position: at(0, 1) },
    ]);
    expect(after.gold).toEqual({ player: STARTING_GOLD + 12, computer: STARTING_GOLD - 24 });
  });

  it("Jack and Queen together: the gold becomes damage, then half of it heals", () => {
    // 9♠ 10♠ J♥ Q♣ K♦ is a straight (×2.5). Black 9 + 10 + Q (10) = 29 joins red J + K (20).
    const score = scoreTurn(emptyBoard(), inARow(card(9, "♠"), card(10, "♠"), card(JACK, "♥"), card(QUEEN, "♣"), card(KING, "♦")));
    expect(score).toMatchObject({ baseDamage: 49, damage: 123, goldGained: 0, lifesteal: 62 }); // 122.5 and 61.5, rounded
    expect(score.powers).toEqual({ jack: true, queen: true, king: true });
  });

  it("King: the computer's next turn deals no damage, then the shield is gone", () => {
    let game = gameWithPlayerCards(card(KING, "♠"), card(KING, "♣"));
    game = playTurn(game, [
      { handIndex: 0, position: center },
      { handIndex: 1, position: at(0, 1) },
    ]);
    expect(game.shielded.player).toBe(true);

    game.hands.computer[0] = card(9, "♥");
    const playerGold = game.gold.player;
    game = playTurn(game, [{ handIndex: 0, position: at(1, 0) }]);
    expect(game.gold.player).toBe(playerGold);
    expect(game.lastMove?.blockedDamage).toBe(9);
    expect(game.shielded.player).toBe(false);
  });

  it("passing skips a turn, and two passes in a row end the game", () => {
    let game = newGame(seededRandom(4));
    game.gold.computer = STARTING_GOLD + 20;
    game = passTurn(game);
    expect(game.turn).toBe("computer");
    expect(game.lastPass).toBe("player");
    expect(game.winner).toBeNull();
    game = passTurn(game);
    expect(game.winner).toBe("computer"); // more gold
  });

  it("the computer passes when it has only unpairable face cards and no discards left", () => {
    const game = newGame(seededRandom(6));
    game.board[mid][mid] = { card: card(2, "♣"), owner: "player" };
    game.turn = "computer";
    game.hands.computer = [card(JACK, "♠"), card(QUEEN, "♥"), card(KING, "♦")];
    game.discardsLeft.computer = 0;
    expect(chooseComputerMove(game)).toEqual([]);
    expect(takeComputerTurn(game).lastPass).toBe("computer");
  });

  it("the computer discards instead of passing when it still has discards", () => {
    const game = newGame(seededRandom(6));
    game.board[mid][mid] = { card: card(2, "♣"), owner: "player" };
    game.turn = "computer";
    game.hands.computer = [card(JACK, "♠"), card(QUEEN, "♥"), card(KING, "♦")];
    const after = takeComputerTurn(game);
    expect(after.discardsLeft.computer).toBe(2);
    expect(after.lastDiscard).toEqual({ by: "computer", count: 3 });
  });
});

describe("smarter computer", () => {
  const card = (rank: number, suit: Card["suit"]): Card => ({ rank, suit });

  it("discards everything but its pairs and flush cards, lowest first", () => {
    const hand = [card(9, "♠"), card(9, "♦"), card(2, "♥"), card(3, "♥"), card(5, "♥"), card(8, "♥"), card(4, "♣"), card(ACE, "♠")];
    // Keeps the 9s (a pair) and the four hearts (close to a flush); swaps the 4♣ and the ace.
    expect(chooseComputerDiscard(hand)).toEqual([6, 7]);
  });

  it("discards when its best move is weak, and not when it has a strong one", () => {
    const weak = newGame(seededRandom(8));
    weak.board[mid][mid] = { card: card(2, "♣"), owner: "player" };
    weak.turn = "computer";
    // Nothing better than a pair with the 2 on the board: no straight or flush is in reach.
    weak.hands.computer = [card(2, "♠"), card(5, "♦"), card(7, "♣"), card(9, "♥"), card(JACK, "♠"), card(KING, "♦"), card(4, "♥"), card(QUEEN, "♣")];
    expect(takeComputerTurn(weak, seededRandom(1)).discardsLeft.computer).toBe(2);

    const strong = newGame(seededRandom(8));
    strong.board[mid][mid] = { card: card(2, "♣"), owner: "player" };
    strong.turn = "computer";
    strong.hands.computer = [card(8, "♠"), card(8, "♦"), card(8, "♣"), card(5, "♥"), card(5, "♠"), card(KING, "♦"), card(3, "♥"), card(6, "♣")];
    expect(takeComputerTurn(strong, seededRandom(1)).discardsLeft.computer).toBe(3);
  });

  it("blocks a 4-card flush setup by putting a card that doesn't fit at its end", () => {
    const game = newGame(seededRandom(9));
    [card(2, "♥"), card(5, "♥"), card(9, "♥"), card(KING, "♥")].forEach((c, i) => {
      game.board[mid][mid + i] = { card: c, owner: "player" };
    });
    game.turn = "computer";
    game.discardsLeft.computer = 0;
    game.hands.computer = [card(3, "♠"), card(4, "♣"), card(7, "♦"), card(8, "♠"), card(10, "♣"), card(6, "♦"), card(ACE, "♣"), card(QUEEN, "♠")];
    const ends = [at(0, -1), at(0, 4)];
    const after = takeComputerTurn(game, seededRandom(2));
    const placedAtAnEnd = ends.some((end) => after.board[end.row][end.col]?.owner === "computer");
    expect(placedAtAnEnd).toBe(true);
    expect(after.lastMove?.blockedLine).toBe(true);
  });
});

describe("sudden death", () => {
  const card = (rank: number, suit: Card["suit"]): Card => ({ rank, suit });

  it("grows each round once both decks are empty: ×2, ×2, ×3, ×3, ×4", () => {
    const game = newGame(seededRandom(1));
    expect(suddenDeathMultiplier(game)).toBe(1);
    const multipliers = [0, 1, 2, 3, 4].map((turns) => suddenDeathMultiplier({ ...game, suddenDeathTurns: turns }));
    expect(multipliers).toEqual([2, 2, 3, 3, 4]);
  });

  it("starts after the turn that empties both decks, then multiplies damage but not gold", () => {
    let game = gameWithPlayerCards(card(7, "♥"));
    game.decks = { player: [], computer: [] };
    game = playTurn(game, [{ handIndex: 0, position: center }]);
    expect(game.gold.computer).toBe(STARTING_GOLD - 7); // this turn was still normal
    expect(game.suddenDeathTurns).toBe(0);

    game.hands.computer[0] = card(9, "♦");
    game.hands.computer[1] = card(9, "♠");
    game = playTurn(game, [
      { handIndex: 0, position: at(0, 1) },
      { handIndex: 1, position: at(0, 2) },
    ]);
    // A pair of 9s: 9 × 1.2 = 10.8, rounded to 11 each way; only the damage doubles.
    expect(game.lastMove).toMatchObject({ suddenDeath: 2, damageBeforeSuddenDeath: 11, damage: 22, goldGained: 11 });
    expect(game.gold.player).toBe(STARTING_GOLD - 22);
  });

  it("grows the Queen's heal along with the damage", () => {
    const queens = scoreTurn(newGame(seededRandom(1)).board, [
      { card: card(QUEEN, "♥"), position: center },
      { card: card(QUEEN, "♦"), position: at(0, 1) },
    ]);
    expect(withSuddenDeath(queens, 3)).toMatchObject({ damage: 72, lifesteal: 36 }); // 24 × 3
  });
});

describe("every card played has to be part of the hand", () => {
  const card = (rank: number, suit: Card["suit"]): Card => ({ rank, suit });
  const emptyBoard = () => newGame(seededRandom(1)).board;
  /** Lays `cards` left to right along the middle row, starting `startCol` squares from the center. */
  const inARow = (cards: Card[], startCol = 0) => cards.map((c, i) => ({ card: c, position: at(0, startCol + i) }));
  /** A board with the computer's `cards` already along the middle row from the center. */
  const boardWith = (...cards: Card[]) => {
    const board = emptyBoard();
    cards.forEach((c, i) => (board[mid][mid + i] = { card: c, owner: "computer" }));
    return board;
  };

  it("refuses a pair with an extra card on the end, and names the extra card", () => {
    const score = scoreTurn(emptyBoard(), inARow([card(5, "♥"), card(5, "♦"), card(9, "♣")]));
    expect(score.handProblem).toMatch(/9♣ isn't part of your Pair/);
  });

  it("accepts the pair by itself", () => {
    const score = scoreTurn(emptyBoard(), inARow([card(5, "♥"), card(5, "♦")]));
    expect(score.handProblem).toBeNull();
    expect(score.hand.name).toBe("Pair");
  });

  it("refuses several cards that make no hand at all", () => {
    const score = scoreTurn(emptyBoard(), inARow([card(5, "♥"), card(9, "♦"), card(2, "♣")]));
    expect(score.handProblem).toMatch(/don't make a poker hand/);
  });

  it("lets one number card go down alone as a High Card", () => {
    const score = scoreTurn(emptyBoard(), inARow([card(9, "♥")]));
    expect(score.handProblem).toBeNull();
    expect(score).toMatchObject({ hand: { name: "High Card" }, damage: 9 });
  });

  it("gives no multiplier to a card put beside a pair it isn't part of", () => {
    const score = scoreTurn(boardWith(card(5, "♠"), card(5, "♣")), inARow([card(9, "♥")], 2));
    expect(score.handProblem).toBeNull();
    expect(score).toMatchObject({ hand: { name: "High Card" }, damage: 9 });
  });

  it("still pairs a card with one already on the board", () => {
    const score = scoreTurn(boardWith(card(5, "♠")), inARow([card(5, "♥")], 1));
    expect(score.handProblem).toBeNull();
    expect(score).toMatchObject({ hand: { name: "Pair" }, damage: 6 }); // 5 × 1.2
  });

  it("accepts two pair, and refuses two pair with a fifth card that matches neither", () => {
    const twoPair = [card(5, "♥"), card(5, "♦"), card(9, "♥"), card(9, "♦")];
    expect(scoreTurn(emptyBoard(), inARow(twoPair)).handProblem).toBeNull();
    expect(scoreTurn(emptyBoard(), inARow([...twoPair, card(2, "♣")])).handProblem).toMatch(/2♣ isn't part of your Two Pair/);
  });

  it("accepts five cards that all make the hand, like a flush", () => {
    const flush = [2, 3, 4, 5, 7].map((rank) => card(rank, "♥"));
    expect(scoreTurn(emptyBoard(), inARow(flush)).handProblem).toBeNull();
  });

  it("won't play a turn with an extra card", () => {
    const game = newGame(seededRandom(1));
    game.hands.player = [card(5, "♥"), card(5, "♦"), card(9, "♣")];
    const placements = [0, 1, 2].map((handIndex) => ({ handIndex, position: at(0, handIndex) }));
    expect(() => playTurn(game, placements)).toThrow(/isn't part of your Pair/);
    expect(playTurn(game, placements.slice(0, 2)).lastMove?.hand.name).toBe("Pair");
  });

  it("Sixth Card lets one number card ride along outside the hand, but not two", () => {
    const pairAndOne = inARow([card(5, "♥"), card(5, "♦"), card(9, "♣")]);
    expect(scoreTurn(emptyBoard(), pairAndOne, ["sixthCard"]).handProblem).toBeNull();
    const pairAndTwo = inARow([card(5, "♥"), card(5, "♦"), card(9, "♣"), card(2, "♣")]);
    expect(scoreTurn(emptyBoard(), pairAndTwo, ["sixthCard"]).handProblem).not.toBeNull();
    const flushAndOne = inARow([...[2, 3, 4, 5, 7].map((rank) => card(rank, "♥")), card(9, "♣")]);
    expect(scoreTurn(emptyBoard(), flushAndOne, ["sixthCard"])).toMatchObject({ handProblem: null, hand: { name: "Flush" } });
  });
});
