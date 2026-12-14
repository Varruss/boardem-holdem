// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from "vitest";
import { newRun, startFight } from "./run";
import { loadRun, saveRun } from "./runSave";
import { seededRandom } from "./simulate";

/** A run saved in fight 4 with Red Hot, as if the page was closed mid-fight. */
const savedRun = { ...newRun(seededRandom(1)), fight: 4, gold: 230, jokers: ["redHot" as const] };
const savedGame = startFight(savedRun, seededRandom(2));

beforeAll(async () => {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  saveRun(localStorage, { run: savedRun, game: savedGame, betweenFights: null });
  await import("./main"); // loading the page
});

const clickButton = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!.click();

describe("reloading the page mid-run (Jonas, 2026-11-23)", () => {
  it("comes back to the same fight, with the same gold, hand and Jokers", () => {
    expect(document.querySelector(".fight-label")!.textContent).toBe("Fight 4 of 9");
    expect(document.querySelector(".gold-panel.player .gold-amount")!.textContent).toBe(String(savedGame.gold.player));
    expect([...document.querySelectorAll(".joker-chip")].map((chip) => chip.textContent)).toEqual(["Red Hot"]);
    const hand = [...document.querySelectorAll(".hand-card")].map((card) => card.getAttribute("aria-label"));
    expect(hand).toHaveLength(savedGame.hands.player.length);
  });

  it("doesn't offer the practice to a returning player", () => {
    expect(document.querySelector(".tutorial")).toBeNull();
  });

  it("keeps saving as the run goes on, the shop after a win included", () => {
    clickButton("Dev: win fight");
    const offers = loadRun(localStorage)!.betweenFights!.shop!.offers;
    expect(offers).toHaveLength(3);
    expect(offers).not.toContain("redHot");
  });

  it("forgets the run when the player leaves it for a 2-player game", () => {
    clickButton("New game");
    expect(loadRun(localStorage)).not.toBeNull(); // only choosing, not left yet
    clickButton("2 players");
    expect(loadRun(localStorage)).toBeNull();
  });
});
