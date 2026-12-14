import { describe, expect, it } from "vitest";
import { newRun, nextFight, startFight } from "./run";
import { RUN_SAVE_KEY, clearRun, loadRun, saveRun } from "./runSave";
import { buyJoker, stockJokerShop } from "./shop";
import { seededRandom } from "./simulate";

/** A stand-in for the browser's localStorage. */
function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

/** A run in fight 4 with a Joker, mid-fight. */
function midRun() {
  const run = { ...newRun(seededRandom(1)), fight: 4, gold: 230, jokers: ["redHot" as const] };
  const game = startFight(run, seededRandom(2));
  return { run, game, betweenFights: null };
}

/** The same run just after winning fight 4, in the shop. */
function inShop() {
  const { run, game } = midRun();
  const won = { ...game, winner: "player" as const };
  return { run, game: won, betweenFights: { run: nextFight(run, won), shop: stockJokerShop(run.jokers, seededRandom(3)) } };
}

describe("saving a run (Jonas, 2026-11-23)", () => {
  it("brings back the same fight after a reload", () => {
    const storage = memoryStorage();
    const saved = midRun();
    saveRun(storage, saved);
    const loaded = loadRun(storage)!;
    expect(loaded.run).toEqual(saved.run);
    expect(loaded.game).toEqual(saved.game);
    expect(loaded.betweenFights).toBeNull();
  });

  it("brings back the same shop after a win, so refreshing isn't a free reroll (2026-11-30)", () => {
    const storage = memoryStorage();
    const saved = inShop();
    saveRun(storage, saved);
    const { betweenFights } = loadRun(storage)!;
    expect(betweenFights).toEqual(saved.betweenFights);
    const bought = buyJoker(betweenFights!.run, betweenFights!.shop!, betweenFights!.shop!.offers[0]);
    saveRun(storage, { ...saved, betweenFights: bought });
    // Having bought this visit's Joker stays bought after a reload.
    expect(loadRun(storage)!.betweenFights!.shop!.bought).toBe(true);
  });

  it("keeps a finished run, so its result still shows", () => {
    const storage = memoryStorage();
    const saved = midRun();
    saveRun(storage, { ...saved, game: { ...saved.game, winner: "computer" } });
    expect(loadRun(storage)!.game.winner).toBe("computer");
  });

  it("has nothing to load before anything is saved, or after it's cleared", () => {
    const storage = memoryStorage();
    expect(loadRun(storage)).toBeNull();
    saveRun(storage, midRun());
    clearRun(storage);
    expect(loadRun(storage)).toBeNull();
  });

  it("starts fresh instead of crashing when the save is broken or from an older version", () => {
    const storage = memoryStorage();
    const oldSave = JSON.stringify({ version: 1, ...midRun() }); // from before the shop moved after the fight
    for (const junk of ["not json", "{}", '{"version":0}', JSON.stringify({ version: 2, run: { fight: 99 } }), oldSave]) {
      storage.setItem(RUN_SAVE_KEY, junk);
      expect(loadRun(storage)).toBeNull();
    }
  });
});
