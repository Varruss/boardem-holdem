import { describe, expect, it } from "vitest";
import { JOKERS, JOKER_IDS, type JokerId, MAX_JOKERS } from "./jokers";
import { type Run, newRun } from "./run";
import { JOKER_CHOICES, type JokerShop, buyJoker, cantBuyJoker, stockJokerShop } from "./shop";

/** A predictable stand-in for Math.random. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

/** The run as it heads into fight 2, with gold to spend. */
const fightTwo = (jokers: JokerId[] = [], gold = 250): Run => ({ ...newRun(seededRandom(1)), fight: 2, gold, jokers });

describe("the Joker shop after a win (Jonas, 2026-11-30)", () => {
  it("offers 3 different Jokers you don't own", () => {
    const owned: JokerId[] = ["sixthCard", "redHot"];
    for (let seed = 1; seed <= 20; seed++) {
      const shop = stockJokerShop(owned, seededRandom(seed));
      expect(shop.offers).toHaveLength(JOKER_CHOICES);
      expect(new Set(shop.offers).size).toBe(JOKER_CHOICES);
      for (const joker of shop.offers) expect(owned).not.toContain(joker);
      expect(shop.bought).toBe(false);
    }
  });

  it("offers fewer when fewer are left, and none once you own them all", () => {
    const allButTwo = JOKER_IDS.slice(2);
    expect(stockJokerShop(allButTwo, seededRandom(3)).offers.sort()).toEqual(JOKER_IDS.slice(0, 2).sort());
    expect(stockJokerShop(JOKER_IDS, seededRandom(3)).offers).toEqual([]);
  });

  it("sells one for its price, out of the gold you take into the next fight", () => {
    const shop = stockJokerShop([], seededRandom(5));
    const joker = shop.offers[1];
    const after = buyJoker(fightTwo(), shop, joker);
    expect(after.run.jokers).toEqual([joker]);
    expect(after.run.gold).toBe(250 - JOKERS[joker].price);
    expect(after.shop.bought).toBe(true);
  });

  it("sells only one per visit", () => {
    const shop = stockJokerShop([], seededRandom(5));
    const after = buyJoker(fightTwo(), shop, shop.offers[0]);
    expect(cantBuyJoker(after.run, after.shop, shop.offers[1])).toBe("One Joker per shop");
    expect(() => buyJoker(after.run, after.shop, shop.offers[1])).toThrow("One Joker per shop");
  });

  it("won't sell one that isn't on offer", () => {
    const shop: JokerShop = { offers: ["redHot", "wildSuit", "loneWolf"], bought: false };
    expect(() => buyJoker(fightTwo(), shop, "piggyBank")).toThrow("not on offer");
  });

  it("won't let you spend your last gold", () => {
    const shop: JokerShop = { offers: ["hitchhiker", "wildSuit", "loneWolf"], bought: false };
    const poor = fightTwo([], JOKERS.hitchhiker.price);
    expect(cantBuyJoker(poor, shop, "hitchhiker")).toBe("Not enough gold");
    expect(() => buyJoker(poor, shop, "hitchhiker")).toThrow("Not enough gold");
  });

  describe(`with all ${MAX_JOKERS} slots full (Jonas, 2026-11-23)`, () => {
    const full: JokerId[] = ["sixthCard", "redHot", "piggyBank", "hitchhiker", "wildSuit"];
    const shop = (): JokerShop => ({ offers: ["shortStraight", "loneWolf"], bought: false });

    it("swaps the new Joker into the slot of the one you give up, for its price", () => {
      const after = buyJoker(fightTwo(full), shop(), "loneWolf", "redHot");
      expect(after.run.jokers).toEqual(["sixthCard", "loneWolf", "piggyBank", "hitchhiker", "wildSuit"]);
      expect(after.run.gold).toBe(250 - JOKERS.loneWolf.price);
    });

    it("needs a Joker you own to give up", () => {
      expect(() => buyJoker(fightTwo(full), shop(), "loneWolf")).toThrow("Pick a Joker to give up.");
      expect(() => buyJoker(fightTwo(full), shop(), "loneWolf", "shortStraight")).toThrow("Pick a Joker to give up.");
    });
  });
});
