import { describe, expect, it } from "vitest";
import { cardLabel } from "./cards";
import { type GameState, discardCards, playTurn } from "./game";
import { PRACTICE_COMPUTER_GOLD, PRACTICE_JOKER, PRACTICE_STEPS, findInHand, practiceGame, toPlacements } from "./practice";

/** Plays the whole practice the way the script asks, through the real rules, keeping each step's state. */
function playScript(): { game: GameState; after: GameState[] } {
  let game = practiceGame();
  const after: GameState[] = [];
  for (const step of PRACTICE_STEPS) {
    const { task } = step;
    if (task.kind === "play") {
      expect(game.turn).toBe("player");
      game = playTurn(game, toPlacements(game.hands.player, task.plays)); // throws if the move is illegal
    } else if (task.kind === "takeJoker") {
      game = { ...game, playerJokers: [PRACTICE_JOKER] };
    } else if (task.kind === "discard") {
      game = discardCards(game, task.cards.map((card) => findInHand(game.hands.player, card)));
    }
    if (step.reply) {
      expect(game.turn).toBe("computer");
      game = playTurn(game, toPlacements(game.hands.computer, step.reply));
    }
    after.push(game);
  }
  return { game, after };
}

describe("the practice fight", () => {
  it("starts with the script's hands, a full deck, and the computer on less gold", () => {
    const game = practiceGame();
    expect(game.hands.player.map(cardLabel)).toEqual(["9♥", "9♦", "5♠", "K♥", "K♠", "8♣", "2♣", "3♠"]);
    expect(game.hands.player.length + game.decks.player.length).toBe(52);
    expect(game.hands.computer.length + game.decks.computer.length).toBe(52);
    expect(game.gold).toEqual({ player: 200, computer: PRACTICE_COMPUTER_GOLD });
    expect(game.turn).toBe("player");
  });

  it("can be played step by step with only legal moves, and the last play wins", () => {
    const { game } = playScript();
    expect(game.winner).toBe("player");
    expect(game.gold.computer).toBe(0);
  });

  it("teaches what each step says", () => {
    const { after } = playScript();
    const move = (title: string) => {
      const index = PRACTICE_STEPS.findIndex((step) => step.title === title);
      const state = after[index];
      // A step with a reply ends on the computer's move, so the player's move is the one before.
      return PRACTICE_STEPS[index].reply ? null : state.lastMove;
    };
    const playsOf = (title: string) => {
      const { task } = PRACTICE_STEPS.find((step) => step.title === title)!;
      if (task.kind !== "play") throw new Error(`"${title}" isn't a play step.`);
      return task.plays;
    };

    // The Three of a Kind, seen right after the player's play (before the computer's reply).
    const beforeThree = after[1];
    const three = playTurn(beforeThree, toPlacements(beforeThree.hands.player, playsOf("Build off any card")));
    expect(three.lastMove!.hand.name).toBe("Three of a Kind");

    // The Kings join the three 9s (two the player's, one the computer's) for a Full House (Jonas, 2026-11-23).
    const beforeKings = after[PRACTICE_STEPS.findIndex((step) => step.title === "Face cards") - 1];
    const fullHouse = playTurn(beforeKings, toPlacements(beforeKings.hands.player, playsOf("Face cards")));
    expect(fullHouse.lastMove!.hand.name).toBe("Full House");
    const owners = fullHouse.lastMove!.handPositions.map(({ row, col }) => fullHouse.board[row][col]!.owner);
    expect(owners).toContain("computer");

    // The Kings raise a shield, and it blocks the computer's next hit.
    const kings = after[PRACTICE_STEPS.findIndex((step) => step.title === "Face cards")];
    expect(kings.lastMove!.by).toBe("computer");
    expect(kings.lastMove!.blockedDamage).toBeGreaterThan(0);

    // The Joker is owned, and the 4-card straight counts as a Straight because of it.
    const shopped = after[PRACTICE_STEPS.findIndex((step) => step.title === "Jokers")];
    expect(shopped.playerJokers).toEqual([PRACTICE_JOKER]);
    const straight = playTurn(shopped, toPlacements(shopped.hands.player, playsOf("Several cards at once")));
    expect(straight.lastMove!.hand.name).toBe("Straight");
    expect(straight.lastMove!.jokerEffects).toContain("Short Straight: a straight of 4 cards, +0.5 multiplier");

    // The finish is a Flush with a Queen's heal.
    const finish = move("Finish it")!;
    expect(finish.hand.name).toBe("Flush");
    expect(finish.lifesteal).toBeGreaterThan(0);
  });

  it("uses a discard on the discard step and keeps the cards the finish needs", () => {
    const { after } = playScript();
    const index = PRACTICE_STEPS.findIndex((step) => step.task.kind === "discard");
    expect(after[index].discardsLeft.player).toBe(2);
    expect(after[index].hands.player.map(cardLabel)).toEqual(expect.arrayContaining(["A♥", "Q♥", "10♥", "3♥", "2♥"]));
  });
});
