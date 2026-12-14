import { describe, expect, it } from "vitest";
import { BOSS_IDS, type BossId } from "./bosses";
import { type Card, createDeck } from "./cards";
import { type GameState, cardLimit, newGame, playTurn, takeComputerTurn } from "./game";
import type { JokerId } from "./jokers";
import { newRun, startFight } from "./run";
import { opensShopAfter } from "./shop";
import { seededRandom } from "./simulate";

/**
 * Bosses (Jonas, 2026-11-23): fights 3, 6 and 9 of a run are bosses, each
 * with a rule-breaker that is hidden until it first happens.
 */

const MIDDLE = { row: 7, col: 7 };
const nineOfHearts: Card = { rank: 9, suit: "♥" };

/** A boss fight where the player's first card is the 9♥. */
function bossFight(boss: BossId, jokers: JokerId[] = []): GameState {
  return newGame(seededRandom(1), { deck: createDeck(), gold: 200, hand: [nineOfHearts], jokers }, 320, boss);
}

const playNine = (game: GameState) => playTurn(game, [{ handIndex: 0, position: MIDDLE }]);

describe("a run's bosses", () => {
  it("meets all three bosses, in an order that changes from run to run", () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const { bosses } = newRun(seededRandom(seed));
      expect([...bosses].sort()).toEqual([...BOSS_IDS].sort());
      orders.add(bosses.join());
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("never makes The Miser the last boss, since there's no shop after fight 9 for it to close", () => {
    for (let seed = 1; seed <= 40; seed++) expect(newRun(seededRandom(seed)).bosses[2]).not.toBe("miser");
  });

  it("puts them in fights 3, 6 and 9, and nowhere else", () => {
    const run = newRun(seededRandom(3));
    for (let fight = 1; fight <= 9; fight++) {
      const game = startFight({ ...run, fight }, seededRandom(fight));
      expect(game.boss).toBe(fight % 3 === 0 ? run.bosses[fight / 3 - 1] : undefined);
      // Left out, not undefined, because Firebase refuses undefined values.
      if (fight % 3 !== 0) expect("boss" in game).toBe(false);
    }
  });

  it("keeps the rule hidden when the fight starts", () => {
    for (const boss of BOSS_IDS) expect(bossFight(boss).bossRevealed).toBeFalsy();
  });
});

describe("The Wall", () => {
  it("starts the fight shielded, so the player's first hit is blocked, and that reveals it", () => {
    const game = bossFight("wall");
    expect(game.shielded.computer).toBe(true);
    const after = playNine(game);
    expect(after.lastMove!.blockedDamage).toBe(9);
    expect(after.gold.computer).toBe(320);
    expect(after.bossRevealed).toBe(true);
  });

  it("gets its shield back after every 3rd turn it takes", { timeout: 30_000 }, () => {
    let game = playNine(bossFight("wall"));
    let computerTurns = 0;
    while (computerTurns < 3) {
      const computersTurn = game.turn === "computer";
      game = takeComputerTurn(game, seededRandom(computerTurns + 10));
      if (computersTurn && game.turn === "player") computerTurns++;
    }
    expect(game.winner).toBeNull();
    expect(game.shielded.computer).toBe(true);
  });

  it("isn't in a normal fight", () => {
    expect(newGame(seededRandom(1)).shielded.computer).toBe(false);
  });
});

describe("The Miser (no shop after it since 2026-11-30)", () => {
  /** The run in fight 3 and its fight, ended with the player winning or losing. */
  function ended(boss: BossId | undefined, winner: "player" | "computer") {
    const run = { ...newRun(seededRandom(1)), fight: 3 };
    const game = { ...newGame(seededRandom(1), undefined, 320, boss), winner };
    return { run, game };
  }

  it("keeps you from shopping after you beat it", () => {
    const { run, game } = ended("miser", "player");
    expect(opensShopAfter(run, game)).toBe(false);
  });

  it("leaves the shop open after other bosses and normal fights", () => {
    for (const boss of ["wall", "thief", undefined] as const) {
      const { run, game } = ended(boss, "player");
      expect(opensShopAfter(run, game)).toBe(true);
    }
  });

  it("is revealed when you beat it, and stays hidden until then", () => {
    let game = bossFight("miser");
    expect(game.bossRevealed).toBeFalsy();
    game = { ...game, gold: { ...game.gold, computer: 5 } };
    const won = playNine(game);
    expect(won.winner).toBe("player");
    expect(won.bossRevealed).toBe(true);
  });
});

describe("The Thief", () => {
  it("stops the player's Jokers from working, and that reveals it", () => {
    const normal = playNine(newGame(seededRandom(1), { deck: createDeck(), gold: 200, hand: [nineOfHearts], jokers: ["loneWolf"] }));
    expect(normal.lastMove!.damage).toBe(18); // Lone Wolf doubles a lone card

    const robbed = playNine(bossFight("thief", ["loneWolf"]));
    expect(robbed.lastMove!.damage).toBe(9);
    expect(robbed.lastMove!.jokerEffects).toBeUndefined();
    expect(robbed.bossRevealed).toBe(true);
  });

  it("takes Sixth Card's extra card too", () => {
    expect(cardLimit(bossFight("thief", ["sixthCard"]))).toBe(5);
  });

  it("does nothing, and stays hidden, against a player with no Jokers", () => {
    expect(playNine(bossFight("thief")).bossRevealed).toBeFalsy();
  });
});
