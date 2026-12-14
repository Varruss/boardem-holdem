// @vitest-environment happy-dom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { memoryStore } from "./memoryRoomStore";
import { hostGame, joinGame } from "./online";

/** Loads the game into a simulated page, the way the browser does. */
let main: typeof import("./main");
beforeAll(async () => {
  document.body.innerHTML = '<div id="app"></div>';
  main = await import("./main");
});

const rulesPanel = () => document.querySelector<HTMLElement>(".rules-panel")!;
const tutorialBox = () => document.querySelector(".tutorial");
const clickButton = (text: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === text)!.click();

describe("the game screen", () => {
  it("shows the board, both gold totals, and an 8-card hand", () => {
    expect(document.querySelectorAll(".cell")).toHaveLength(15 * 15);
    expect(document.querySelectorAll(".gold-amount")).toHaveLength(2);
    expect(document.querySelectorAll(".hand-card")).toHaveLength(8);
  });

  it("keeps the same background when the screen redraws, so its animation doesn't restart", () => {
    const background = document.querySelector("canvas.kaleidoscope");
    expect(background).not.toBeNull();
    expect(background!.getAttribute("aria-hidden")).toBe("true");
    const handCard = () => document.querySelector<HTMLElement>(".hand-card")!;
    const cardBeforeRedraw = handCard();
    cardBeforeRedraw.click();
    expect(handCard()).not.toBe(cardBeforeRedraw);
    expect(document.querySelector("canvas.kaleidoscope")).toBe(background);
    handCard().click();
  });

  it("starts a run against the computer at fight 1 of 9", () => {
    expect(document.querySelector(".fight-label")!.textContent).toBe("Fight 1 of 9");
  });

  it("shows how many cards each player has left", () => {
    const clocks = [...document.querySelectorAll(".clock")].map((c) => c.textContent);
    expect(clocks).toEqual(["52 cards left", "52 cards left"]);
  });

  it("warns when a player is almost out of cards so they can plan a push", () => {
    expect(main.clockLabel(12)).toEqual({ text: "12 cards left", final: false });
    expect(main.clockLabel(5)).toEqual({ text: "5 cards left · almost out!", final: true });
    expect(main.clockLabel(1)).toEqual({ text: "1 card left · almost out!", final: true });
    expect(main.clockLabel(0)).toEqual({ text: "Out of cards", final: false });
  });

  it("keeps the practice box out of the messages in the side column", () => {
    // Classmates on small laptops could only read the walkthrough one line per scroll.
    expect(tutorialBox()).not.toBeNull();
    expect(tutorialBox()!.closest(".sidebar-info")).toBeNull();
  });

  it("offers the practice fight first, and the offer goes away when the player skips it", () => {
    expect(tutorialBox()?.textContent).toContain("New to Board'em Hold'em?");
    clickButton("Skip");
    expect(tutorialBox()).toBeNull();
  });

  it("opens the Rules panel with every poker hand and its multiplier", () => {
    expect(rulesPanel().classList.contains("open")).toBe(false);
    clickButton("Rules");
    expect(rulesPanel().classList.contains("open")).toBe(true);
    const hands = [...rulesPanel().querySelectorAll(".hand-title")].map((t) => t.textContent);
    expect(hands).toContain("Flush×2.5");
    expect(hands).toHaveLength(8);
  });

  it("closes the Rules panel with Escape and leaves the game as it was", () => {
    // Pick a card before opening the rules; it should still be picked after.
    clickButton("✕");
    document.querySelector<HTMLButtonElement>(".hand-card")!.click();
    clickButton("Rules");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(rulesPanel().classList.contains("open")).toBe(false);
    expect(document.querySelector(".hand-card[aria-pressed='true']")).not.toBeNull();
    document.querySelector<HTMLButtonElement>(".hand-card[aria-pressed='true']")!.click();
  });

  it("lets a card be dragged onto a glowing spot, and puts it back if let go anywhere else", async () => {
    // Friends all tried to drag cards (2026-11-15); tap-then-tap is tested by the other tests.
    const isFace = (b: HTMLButtonElement) => /^(Jack|Queen|King)/.test(b.getAttribute("aria-label")!);
    const numberCard = () => [...document.querySelectorAll<HTMLButtonElement>(".hand-card")].find((b) => !isFace(b))!;
    const pointer = (type: string, x: number, y: number) => new PointerEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true });
    const ghost = () => document.querySelector(".drag-ghost");
    const dropOver = (target: Element | null) => vi.spyOn(document, "elementFromPoint").mockReturnValue(target);

    // A drag let go off the board: the card goes back and nothing is placed.
    numberCard().dispatchEvent(pointer("pointerdown", 10, 10));
    window.dispatchEvent(pointer("pointermove", 80, 10));
    expect(ghost()).not.toBeNull();
    expect(document.querySelector(".status")!.textContent).toBe("Now pick a glowing spot on the board.");
    dropOver(document.body);
    window.dispatchEvent(pointer("pointerup", 80, 10));
    expect(ghost()).toBeNull();
    expect(document.querySelectorAll(".cell.staged")).toHaveLength(0);
    expect(document.querySelector(".hand-card[aria-pressed='true']")).toBeNull();

    // A drag let go over the glowing middle spot puts the card there.
    numberCard().dispatchEvent(pointer("pointerdown", 10, 10));
    window.dispatchEvent(pointer("pointermove", 200, 200));
    const spot = document.querySelector(".cell.legal")!;
    dropOver(spot);
    window.dispatchEvent(pointer("pointermove", 201, 200));
    expect(spot.classList.contains("drop-target")).toBe(true);
    window.dispatchEvent(pointer("pointerup", 201, 200));
    vi.restoreAllMocks();
    expect(ghost()).toBeNull();
    expect(document.querySelectorAll(".cell.staged")).toHaveLength(1);
    expect(document.querySelectorAll(".hand-slot")).toHaveLength(1);

    // A press that doesn't move isn't a drag: nothing follows the pointer.
    await new Promise((resolve) => setTimeout(resolve, 0)); // a person's next click comes later than the drag's own
    clickButton("Take back all");
    numberCard().dispatchEvent(pointer("pointerdown", 10, 10));
    window.dispatchEvent(pointer("pointermove", 12, 11));
    expect(ghost()).toBeNull();
    window.dispatchEvent(pointer("pointerup", 12, 11));
    expect(document.querySelectorAll(".cell.staged")).toHaveLength(0);
  });

  // A whole fight through the simulated page redraws the screen about 60 times, which takes several seconds.
  it("teaches the whole game in a practice fight, clicking only what it highlights", { timeout: 20_000 }, () => {
    vi.useFakeTimers();
    const lit = (selector: string) => document.querySelector<HTMLButtonElement>(`${selector}.tutorial-focus`);
    const boxTitle = () => tutorialBox()!.querySelector(".tutorial-title")!.textContent;
    clickButton("Tutorial");
    expect(document.querySelector(".fight-label")!.textContent).toBe("Practice fight");
    expect(tutorialBox()!.textContent).toContain("Practice 1 of 10");
    expect(boxTitle()).toBe("Practice fight");
    clickButton("Next");

    const titles: string[] = [];
    let blockedLine = "";
    for (let guard = 0; guard < 12 && boxTitle() !== "You won the practice!"; guard++) {
      titles.push(boxTitle()!);
      if (boxTitle() === "Jokers") {
        // The Joker step: take the Joker it gives.
        blockedLine = document.querySelector(".last-move summary")!.textContent!;
        lit(".tutorial-button")!.click();
        continue;
      }
      if (lit(".actions button")?.textContent!.startsWith("Discard (")) {
        lit(".actions button")!.click();
        while (lit(".hand-card")) lit(".hand-card")!.click();
        lit(".actions button")!.click();
        continue;
      }
      // A play step: only the card it asks for can be picked, and only its spot glows.
      expect([...document.querySelectorAll<HTMLButtonElement>(".hand-card")].filter((b) => !b.disabled)).toHaveLength(1);
      while (lit(".hand-card")) {
        lit(".hand-card")!.click();
        expect(document.querySelectorAll(".cell.legal")).toHaveLength(1);
        document.querySelector<HTMLButtonElement>(".cell.legal")!.click();
      }
      expect(lit(".actions button")!.textContent).toMatch(/^Play \d cards?$/);
      lit(".actions button")!.click();
      vi.runOnlyPendingTimers(); // the computer's scripted reply
    }
    vi.useRealTimers();

    expect(titles).toEqual([
      "Red cards hit",
      "Build off any card",
      "Black cards pay you",
      "Face cards",
      "Jokers",
      "Several cards at once",
      "Discard",
      "Finish it",
    ]);
    expect(document.querySelector(".status")!.textContent).toBe("You win! The computer is out of gold.");
    // On the way, the King's shield blocked a hit, said in plain words.
    expect(blockedLine).toBe("High Card ×1: shield blocked 8 to you");
    expect(document.querySelector(".joker-chip")!.textContent).toBe("Short Straight");
    clickButton("Start a real run");
    expect(document.querySelector(".fight-label")!.textContent).toBe("Fight 1 of 9");
    expect(document.querySelectorAll(".joker-chip")).toHaveLength(0);
    expect(tutorialBox()).toBeNull();
  });

  it("lets two people take turns on one device without seeing each other's cards", () => {
    vi.useFakeTimers();
    clickButton("New game");
    clickButton("2 players");
    const labels = [...document.querySelectorAll(".gold-label")].map((l) => l.textContent);
    expect(labels).toEqual(["Player 1's gold", "Player 2's gold"]);
    expect(document.querySelector(".tutorial-start")).toBeNull();
    expect(document.querySelector(".fight-label")).toBeNull(); // no run in pass-and-play
    expect(document.querySelector(".status")!.textContent).toBe("Player 1's turn: pick a card from your hand.");

    // Player 1 plays a number card in the middle.
    const isFace = (b: HTMLButtonElement) => /^(Jack|Queen|King)/.test(b.getAttribute("aria-label")!);
    [...document.querySelectorAll<HTMLButtonElement>(".hand-card")].find((b) => !isFace(b))!.click();
    document.querySelector<HTMLButtonElement>(".cell.legal")!.click();
    // With a card on the board, the buttons are just play it or take it back, in one row.
    const actionButtons = () => [...document.querySelectorAll(".actions button")].map((b) => b.textContent);
    expect(actionButtons()).toEqual(["Play 1 card", "Take back all"]);
    clickButton("Play 1 card");

    // Cards stay face down until Player 2 says they're ready, and the computer never moves.
    expect(document.querySelector(".status")!.textContent).toBe("Pass the device to Player 2.");
    expect(document.querySelectorAll(".hand-card")).toHaveLength(0);
    expect(document.querySelectorAll(".card-back")).toHaveLength(8);
    vi.runOnlyPendingTimers();
    expect(document.querySelectorAll(".cell.filled")).toHaveLength(1);

    clickButton("I'm Player 2: show my cards");
    expect(document.querySelectorAll(".hand-card")).toHaveLength(8);
    expect(document.querySelector(".status")!.textContent).toBe("Player 2's turn: pick a card from your hand.");
    expect(document.querySelector(".last-move")!.textContent).toContain("Player 1 played");
    // The math sits behind a one-line summary, so the hand and Play stay in view on short screens.
    const lastMoveDetails = document.querySelector<HTMLDetailsElement>(".last-move .score-summary")!;
    // Short words keep it to one line (Jonas, 2026-11-24): "Player 2 −7" is 7 damage to them, "Player 1 +7" is 7 gold for them.
    expect(lastMoveDetails.querySelector("summary")!.textContent).toMatch(/^High Card ×1: (Player 2 −\d+|Player 1 \+\d+)$/);
    expect(lastMoveDetails.open).toBe(false);
    expect(lastMoveDetails.querySelector(".breakdown")).not.toBeNull();
    vi.useRealTimers();
  });

  it("hosts an online game, and plays it against a friend who joins with the code", async () => {
    const store = memoryStore();
    main.useRoomStore(store);
    clickButton("New game");
    clickButton("Online");
    clickButton("Host a game");
    await vi.waitFor(() => expect(document.querySelector(".room-code")).not.toBeNull());
    const code = document.querySelector(".room-code")!.textContent!;
    expect(code).toMatch(/^[A-Z]{4}$/);
    expect(document.querySelector(".lobby-status")!.textContent).toBe("Waiting for a second player to join…");
    // The lobby takes the fight's place: no computer fight, run label, or hand to scroll past.
    expect(document.querySelector(".fight-label")).toBeNull();
    expect(document.querySelectorAll(".hand-card")).toHaveLength(0);

    // A friend on another device joins with the code, and the fight starts on this screen.
    const friend = await joinGame(store, code);
    expect(document.querySelector(".status")!.textContent).toBe("Your turn: pick a card from your hand.");
    const labels = [...document.querySelectorAll(".gold-label")].map((l) => l.textContent);
    expect(labels).toEqual(["Your gold", "Your opponent's gold"]);
    expect(document.querySelectorAll(".hand-card")).toHaveLength(8);
    expect(document.querySelector(".tutorial-start")).toBeNull();

    // Play a number card in the middle; it reaches the friend, and it's their turn.
    const isFace = (b: HTMLButtonElement) => /^(Jack|Queen|King)/.test(b.getAttribute("aria-label")!);
    [...document.querySelectorAll<HTMLButtonElement>(".hand-card")].find((b) => !isFace(b))!.click();
    document.querySelector<HTMLButtonElement>(".cell.legal")!.click();
    clickButton("Play 1 card");
    await vi.waitFor(() => expect(friend.isMyTurn()).toBe(true));
    expect(friend.game.board.flat().filter(Boolean)).toHaveLength(1);
    expect(document.querySelector(".status")!.textContent).toBe("Waiting for your opponent to play…");

    // The friend's move shows up here, and it's this player's turn again.
    await friend.pass();
    expect(document.querySelector(".last-move")!.textContent).toContain("Your opponent passed.");
    expect(document.querySelector(".status")!.textContent).toBe("Your turn: pick a card from your hand.");

    // The friend leaves: this screen says so, the hand can't be played, and a new game is one click away.
    friend.leave();
    await vi.waitFor(() => expect(document.querySelector(".status")!.textContent).toBe("Your opponent left the game."));
    expect([...document.querySelectorAll<HTMLButtonElement>(".hand-card")].every((b) => b.disabled)).toBe(true);
    expect([...document.querySelectorAll("button")].some((b) => b.textContent === "Start a new game")).toBe(true);
  });

  it("joins a friend's online game by typing its code", async () => {
    const store = memoryStore();
    main.useRoomStore(store);
    const friend = await hostGame(store);
    clickButton("New game");
    clickButton("Online");
    clickButton("Join a game");
    document.querySelector<HTMLInputElement>(".room-code-input")!.value = friend.code.toLowerCase();
    clickButton("Join");
    await vi.waitFor(() => expect(document.querySelectorAll(".hand-card")).toHaveLength(8));
    expect(friend.started).toBe(true);
    expect(document.querySelector(".status")!.textContent).toBe("Waiting for your opponent to play…");
    friend.leave();
  });

  const chips = () => [...document.querySelectorAll(".joker-chip")].map((chip) => chip.textContent);
  const myGold = () => Number(document.querySelector(".gold-panel.player .gold-amount")!.textContent);
  const shopRows = () => [...document.querySelectorAll(".shop-item")];
  const buyButtons = () => [...document.querySelectorAll<HTMLButtonElement>(".shop .shop-buy")];

  it("on phones, keeps the hand in a drawer that closes when a card is picked (Jonas's friends, 2026-11-30)", () => {
    // A phone-sized screen, as the browser reports it.
    const media = vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) => ({ matches: query.includes("max-width"), media: query }) as MediaQueryList,
    );
    clickButton("New game");
    clickButton("vs Computer");
    const drawer = () => document.querySelector(".phone-drawer")!;
    expect(document.querySelector("#app")!.classList.contains("phone")).toBe(true);
    expect(drawer().classList.contains("closed")).toBe(false);

    // Picking a card closes the drawer, so the board's glowing spot is in view.
    const numberCard = [...document.querySelectorAll<HTMLButtonElement>(".hand-card")].find((b) => /^([2-9]|10) /.test(b.getAttribute("aria-label")!))!;
    numberCard.click();
    expect(drawer().classList.contains("closed")).toBe(true);
    document.querySelector<HTMLButtonElement>(".cell.legal")!.click();
    // Play is in the bar under the board, not in the drawer.
    expect(document.querySelector(".phone-bottom")!.textContent).toContain("Play 1 card");

    // The toggle opens it again, for a second card.
    clickButton("Your hand ▲");
    expect(drawer().classList.contains("closed")).toBe(false);
    clickButton("Take back all");
    media.mockRestore();
    window.dispatchEvent(new Event("resize")); // back to the laptop layout
    expect(document.querySelector("#app")!.classList.contains("phone")).toBe(false);
  });

  it("has no Shop during a fight, since it moved after the fight (Jonas, 2026-11-30)", () => {
    clickButton("New game");
    clickButton("vs Computer");
    expect([...document.querySelectorAll("button")].some((b) => b.textContent === "Shop")).toBe(false);
    expect(document.querySelector(".shop")).toBeNull();
  });

  it("offers 3 Jokers after a win, sells one out of the next fight's gold, and keeps it for later fights", () => {
    clickButton("New game");
    clickButton("vs Computer");
    expect(chips()).toEqual([]);
    clickButton("Dev: win fight");
    const goldAtWin = myGold();
    expect(shopRows()).toHaveLength(3);
    expect(document.querySelector(".shop-intro")!.textContent).toContain(`You'll start fight 2 with ${goldAtWin + 50} gold.`);

    const name = shopRows()[1].querySelector(".shop-title")!.textContent!;
    const price = Number(buyButtons()[1].textContent!.match(/(\d+) gold/)![1]);
    buyButtons()[1].click();
    expect(document.querySelector(".shop-message")!.textContent).toBe(`Bought: ${name}. You'll start fight 2 with ${goldAtWin + 50 - price} gold.`);
    expect(chips()).toEqual([name]);
    // One Joker per shop: the other two can't be bought now.
    expect(buyButtons().map((b) => b.textContent)).toEqual(["One Joker per shop", "Bought", "One Joker per shop"]);
    expect(buyButtons().every((b) => b.disabled)).toBe(true);

    clickButton("Start fight 2");
    expect(document.querySelector(".fight-label")!.textContent).toBe("Fight 2 of 9");
    expect(myGold()).toBe(goldAtWin + 50 - price);
    expect(chips()).toEqual([name]);
    expect(document.querySelector(".shop")).toBeNull();
    // The next shop offers 3 others, never one you own.
    clickButton("Dev: win fight");
    expect(shopRows().map((row) => row.querySelector(".shop-title")!.textContent)).not.toContain(name);
  });

  it("lets the player skip the shop and keep their gold", () => {
    clickButton("New game");
    clickButton("vs Computer");
    clickButton("Dev: win fight");
    const goldAtWin = myGold();
    clickButton("Start fight 2");
    expect(myGold()).toBe(goldAtWin + 50);
    expect(chips()).toEqual([]);
  });

  it("with all 5 Joker slots full, swaps a new Joker for one the player picks", { timeout: 20_000 }, () => {
    // The run's first two random numbers place the bosses: these make The Miser fight 6, with The Wall or The Thief at 3.
    const random = vi.spyOn(Math, "random").mockReturnValueOnce(0.5).mockReturnValueOnce(0.9);
    clickButton("New game");
    clickButton("vs Computer");
    random.mockRestore();
    // A Joker after each of fights 1 to 5 fills every slot; The Miser's fight 6 has no shop after it.
    for (let fight = 1; fight <= 6; fight++) {
      clickButton("Dev: win fight");
      if (fight <= 5) {
        expect(buyButtons()[0].textContent).toMatch(/^Buy · /);
        buyButtons()[0].click();
      } else {
        expect(document.querySelector(".shop")).toBeNull();
      }
      clickButton(`Start fight ${fight + 1}`);
    }
    const before = chips();
    expect(before).toHaveLength(5);

    clickButton("Dev: win fight");
    const offered = shopRows()[0].querySelector(".shop-title")!.textContent!;
    expect(buyButtons()[0].textContent).toMatch(/^Swap · \d+ gold$/);
    buyButtons()[0].click();
    // One row per Joker owned, each with a Give up button.
    const giveUps = buyButtons();
    expect(giveUps.map((b) => b.getAttribute("aria-label"))).toEqual(before.map((name) => `Give up ${name} for ${offered}`));
    giveUps[1].click();
    expect(document.querySelector(".shop-message")!.textContent!.startsWith(`Swapped: ${before[1]} for ${offered}. `)).toBe(true);
    expect(chips()).toEqual(before.map((name, i) => (i === 1 ? offered : name)));
  });

  it("hides a boss's rule until it happens: beating The Miser reveals that it closed the shop", () => {
    // Just under 1, the bosses come in the order The Wall, The Miser, The Thief.
    const random = vi.spyOn(Math, "random").mockReturnValue(0.999);
    clickButton("New game");
    clickButton("vs Computer");
    random.mockRestore();
    const label = () => document.querySelector(".fight-label")!.textContent;
    for (let fight = 1; fight < 6; fight++) {
      clickButton("Dev: win fight");
      clickButton(`Start fight ${fight + 1}`);
    }
    expect(label()).toBe("Fight 6 of 9 · Boss");
    expect(document.querySelector(".boss-rule")).toBeNull();
    clickButton("Dev: win fight");
    expect(label()).toBe("Fight 6 of 9 · Boss: The Miser");
    expect(document.querySelector(".boss-rule")!.textContent).toBe("Boss revealed! It has closed your shop: no Joker after this fight.");
    expect(document.querySelector(".shop")).toBeNull();
    clickButton("Start fight 7");
  });

  it("warns that a boss is next, then names fight 3 a boss with more gold", () => {
    clickButton("New game");
    clickButton("vs Computer");
    const computerGold = () => Number(document.querySelector(".gold-panel.computer .gold-amount")!.textContent);
    clickButton("Dev: win fight");
    expect(document.querySelector(".run-end")!.textContent).not.toContain("boss");
    clickButton("Start fight 2");
    const normalGold = computerGold();
    clickButton("Dev: win fight");
    expect(document.querySelector(".run-end")!.textContent).toContain("Next is a boss fight");
    clickButton("Start fight 3");
    const label = document.querySelector(".fight-label")!;
    expect(label.textContent).toBe("Fight 3 of 9 · Boss");
    expect(label.classList.contains("boss")).toBe(true);
    expect(computerGold()).toBeGreaterThan(normalGold);
  });

  it("explains Jokers in the Rules panel", () => {
    expect(rulesPanel().textContent).toContain("Jokers");
    expect(rulesPanel().textContent).toContain("Hitchhiker");
    expect(rulesPanel().textContent).toContain("Lone Wolf");
  });

  it("explains the run, the win reward and the shop in the Rules panel", () => {
    expect(rulesPanel().textContent).toContain("A run and the shop");
    expect(rulesPanel().textContent).toContain("plus 50 for the win");
  });
});
