import { describe, expect, it } from "vitest";
import { STARTING_GOLD } from "./game";
import { JOKERS } from "./jokers";
import { FIGHTS_PER_RUN } from "./run";
import { type RunResult, type ShoppingHabit, seededRandom, simulateRun } from "./simulate";

/** The first of the seeds 1 to 40 whose run satisfies `wanted`, so a test can rely on the bot getting that far. */
function firstRun(habit: ShoppingHabit, wanted: (result: RunResult) => boolean): RunResult {
  for (let seed = 1; seed <= 40; seed++) {
    const result = simulateRun(habit, seededRandom(seed));
    if (wanted(result)) return result;
  }
  throw new Error(`No run in 40 seeds did that with the "${habit}" habit.`);
}

describe("simulated players", { timeout: 180_000 }, () => {
  it("plays a whole run to the end and reports how far it got", () => {
    const result = simulateRun("nothing", seededRandom(1));
    expect(result.fightsWon).toBeGreaterThanOrEqual(0);
    expect(result.fightsWon).toBeLessThanOrEqual(FIGHTS_PER_RUN);
    expect(result.wonRun).toBe(result.fightsWon === FIGHTS_PER_RUN);
    // One starting gold per fight reached: every fight won, plus the one lost (if any).
    expect(result.goldAtFightStart).toHaveLength(Math.min(FIGHTS_PER_RUN, result.fightsWon + 1));
    expect(result.goldAtFightStart[0]).toBe(STARTING_GOLD);
    // Every fight reached takes at least one turn. A lost run can end with gold left, if the computer was richer when the decks ran out.
    expect(result.playerTurns).toBeGreaterThanOrEqual(result.goldAtFightStart.length);
    if (result.wonRun) expect(result.goldAtEnd).toBeGreaterThan(0);
  });

  it("plays the same run again from the same seed", () => {
    expect(simulateRun("jokers", seededRandom(7))).toEqual(simulateRun("jokers", seededRandom(7)));
  });

  it("a player who buys nothing spends nothing and owns no Jokers", () => {
    const result = firstRun("nothing", (r) => r.fightsWon >= 1);
    expect(result.spent).toBe(0);
    expect(result.jokers).toEqual([]);
  });

  it("a player who buys Jokers buys one after a win, out of the next fight's gold (2026-11-30)", () => {
    const result = firstRun("jokers", (r) => r.fightsWon >= 1);
    expect(result.jokers.length).toBeGreaterThanOrEqual(1);
    expect(result.jokers.length).toBeLessThanOrEqual(result.fightsWon);
    const price = JOKERS[result.jokers[0]].price;
    expect(result.spent).toBeGreaterThanOrEqual(price);
  });

  it("a player who buys Jokers owns none in the first fight", () => {
    const result = firstRun("jokers", (r) => r.fightsWon === 0);
    expect(result.jokers).toEqual([]);
    expect(result.spent).toBe(0);
  });

  it("paid Jokers are owned from the first fight, and their price comes out of the starting gold", () => {
    const result = simulateRun("nothing", seededRandom(2), [], ["piggyBank"]);
    expect(result.jokers).toEqual(["piggyBank"]);
    expect(result.spent).toBe(JOKERS.piggyBank.price);
    expect(result.goldAtFightStart[0]).toBe(STARTING_GOLD - JOKERS.piggyBank.price);
  });

  it("free Jokers are owned from the first fight and cost nothing", () => {
    const result = simulateRun("nothing", seededRandom(2), ["redHot"]);
    expect(result.jokers).toEqual(["redHot"]);
    expect(result.spent).toBe(0);
  });
});
