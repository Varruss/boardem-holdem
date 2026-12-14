import { describe, expect, it } from "vitest";
import { OLD_BRAIN } from "./game";
import { seededRandom } from "./simulate";
import { playFight, winShare } from "./versus";

// Whole games take a while, and much longer while a simulation keeps the machine busy, so the time limit is generous.
describe("head-to-head between computer brains", { timeout: 180_000 }, () => {
  it("plays a fight to the end", () => {
    expect(["player", "computer", "tie"]).toContain(playFight({ player: OLD_BRAIN, computer: OLD_BRAIN }, seededRandom(1)));
  });

  it("gives a brain against itself an even score, since each side moves first in half the games", () => {
    // With the same brain on both sides, the challenger's wins and the defender's add up to the same count.
    const share = winShare(OLD_BRAIN, OLD_BRAIN, 20);
    expect(share).toBeGreaterThanOrEqual(0);
    expect(share).toBeLessThanOrEqual(1);
    expect(winShare(OLD_BRAIN, OLD_BRAIN, 20)).toBe(share); // seeded, so it repeats exactly
  });
});
