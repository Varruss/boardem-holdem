import { describe, expect, it } from "vitest";
import { STARTING_GOLD } from "./game";
import { COMPUTER_GOLD_BY_FIGHT, FIGHTS_PER_RUN, FIGHT_WIN_REWARD, isBossFight, newRun, nextFight, runOutcome, startFight } from "./run";

/** A fight that has just ended, with the player on `playerGold`. */
function finishedFight(winner: "player" | "computer" | "tie", playerGold: number) {
  const run = newRun();
  const game = startFight(run);
  game.winner = winner;
  game.gold.player = playerGold;
  return { run, game };
}

describe("a run of fights", () => {
  it("starts at fight 1 with the usual gold and a full deck", () => {
    const run = newRun();
    expect(run.fight).toBe(1);
    expect(run.gold).toBe(STARTING_GOLD);
    expect(run.deck).toHaveLength(52);
  });

  it("starts each fight with the player's run gold and deck, and a fresh computer", () => {
    const game = startFight({ ...newRun(), gold: 73 });
    expect(game.gold).toEqual({ player: 73, computer: COMPUTER_GOLD_BY_FIGHT[0] });
    expect(game.decks.player.length + game.hands.player.length).toBe(52);
    expect(game.winner).toBeNull();
  });

  it("is 9 fights, with a boss every third fight (Jonas, 2026-11-23)", () => {
    expect(FIGHTS_PER_RUN).toBe(9);
    const bosses = Array.from({ length: FIGHTS_PER_RUN }, (_, i) => i + 1).filter(isBossFight);
    expect(bosses).toEqual([3, 6, 9]);
  });

  it("gives the computer more gold as the run goes on, and a boss more than the fights around it", () => {
    const goldIn = (fight: number) => startFight({ ...newRun(), fight }).gold.computer;
    expect(COMPUTER_GOLD_BY_FIGHT).toHaveLength(FIGHTS_PER_RUN);
    const normal = [1, 2, 4, 5, 7, 8];
    for (let i = 1; i < normal.length; i++) expect(goldIn(normal[i])).toBeGreaterThan(goldIn(normal[i - 1]));
    for (const boss of [3, 6, 9]) {
      expect(goldIn(boss)).toBeGreaterThan(goldIn(boss - 1));
      if (boss < FIGHTS_PER_RUN) expect(goldIn(boss)).toBeGreaterThan(goldIn(boss + 1));
    }
  });

  it("goes on to the next fight with the gold the player ended with, plus the reward for winning", () => {
    const { run, game } = finishedFight("player", 143);
    expect(runOutcome(run, game)).toBe("next");
    const next = nextFight(run, game);
    expect(next.fight).toBe(2);
    expect(next.gold).toBe(143 + FIGHT_WIN_REWARD);
    expect(FIGHT_WIN_REWARD).toBe(50);
    expect(next.deck).toBe(run.deck);
    expect(startFight(next).gold.player).toBe(193);
  });

  it("ends the run on a loss or a tie", () => {
    const lost = finishedFight("computer", 0);
    expect(runOutcome(lost.run, lost.game)).toBe("lost");
    const tie = finishedFight("tie", 120);
    expect(runOutcome(tie.run, tie.game)).toBe("lost");
    expect(() => nextFight(tie.run, tie.game)).toThrow();
  });

  it("is won by winning the last fight", () => {
    const { run, game } = finishedFight("player", 50);
    const lastRun = { ...run, fight: FIGHTS_PER_RUN };
    expect(runOutcome(lastRun, game)).toBe("won");
    expect(() => nextFight(lastRun, game)).toThrow();
  });

  it("isn't decided while the fight is still going", () => {
    const run = newRun();
    expect(runOutcome(run, startFight(run))).toBeNull();
  });
});
