import { describe, expect, it } from "vitest";
import { ACE, type Card } from "./cards";
import { evaluateHand, isStraightOrFlushDraw } from "./poker";

/** Builds cards from short labels: "5h" is the 5 of hearts, "As" the ace of spades. */
function cards(...labels: string[]): Card[] {
  const suits: Record<string, Card["suit"]> = { s: "♠", h: "♥", d: "♦", c: "♣" };
  const ranks: Record<string, number> = { J: 11, Q: 12, K: 13, A: ACE };
  return labels.map((label) => ({
    rank: ranks[label.slice(0, -1)] ?? Number(label.slice(0, -1)),
    suit: suits[label.slice(-1)],
  }));
}

const handName = (...labels: string[]) => evaluateHand(cards(...labels)).name;

describe("evaluateHand", () => {
  it("names every hand from best to worst", () => {
    expect(handName("5h", "6h", "7h", "8h", "9h")).toBe("Straight Flush");
    expect(handName("9s", "9h", "9d", "9c", "2h")).toBe("Four of a Kind");
    expect(handName("4s", "4h", "4d", "7c", "7h")).toBe("Full House");
    expect(handName("2d", "5d", "9d", "Jd", "Kd")).toBe("Flush");
    expect(handName("5s", "6h", "7d", "8c", "9h")).toBe("Straight");
    expect(handName("8s", "8h", "8d", "2c", "5h")).toBe("Three of a Kind");
    expect(handName("8s", "8h", "3d", "3c", "5h")).toBe("Two Pair");
    expect(handName("8s", "8h", "3d", "4c", "5h")).toBe("Pair");
    expect(handName("8s", "Jh", "3d", "4c", "5h")).toBe("High Card");
  });

  it("lets an ace be high or low in a straight, but not wrap around", () => {
    expect(handName("10s", "Jh", "Qd", "Kc", "Ah")).toBe("Straight");
    expect(handName("As", "2h", "3d", "4c", "5h")).toBe("Straight");
    expect(handName("Qs", "Kh", "Ad", "2c", "3h")).toBe("High Card");
  });

  it("scores lines shorter than 5, but they can't be straights or flushes", () => {
    expect(handName("7s", "7h")).toBe("Pair");
    expect(handName("7s", "7h", "7d")).toBe("Three of a Kind");
    expect(handName("2h", "3h", "4h", "5h")).toBe("High Card");
    expect(handName("Ks")).toBe("High Card");
  });

  it("gives the lowered multipliers (2026-10-25)", () => {
    expect(evaluateHand(cards("8s", "8h")).multiplier).toBe(1.2);
    expect(evaluateHand(cards("2d", "5d", "9d", "Jd", "Kd")).multiplier).toBe(2.5);
    expect(evaluateHand(cards("5h", "6h", "7h", "8h", "9h")).multiplier).toBe(4);
  });
});

describe("isStraightOrFlushDraw", () => {
  const draw = (...labels: string[]) => isStraightOrFlushDraw(cards(...labels));

  it("spots cards on their way to a flush or straight", () => {
    expect(draw("2h", "9h", "Kh", "5h")).toBe(true); // four hearts
    expect(draw("6s", "7h", "9d", "10c")).toBe(true); // 6 to 10 needs an 8
    expect(draw("As", "2h", "4d")).toBe(true); // ace low: A-2-3-4-5
  });

  it("knows when a card spoils it", () => {
    expect(draw("2h", "9h", "Kh", "5h", "3s")).toBe(false); // not a flush any more
    expect(draw("6s", "7h", "9d", "10c", "Kd")).toBe(false); // too spread out
    expect(draw("6s", "6h", "7d")).toBe(false); // a pair can't be in a straight
  });
});
