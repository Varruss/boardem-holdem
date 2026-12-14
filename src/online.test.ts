import { describe, expect, it, vi } from "vitest";
import { type GameState, chooseComputerMove } from "./game";
import { memoryStore } from "./memoryRoomStore";
import { type OnlineMatch, hostGame, joinGame } from "./online";

/** A predictable stand-in for Math.random. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

/** A host and a guest connected through one store. */
async function connectedPair(seed = 1): Promise<{ host: OnlineMatch; guest: OnlineMatch; store: ReturnType<typeof memoryStore> }> {
  const store = memoryStore();
  const host = await hostGame(store, seededRandom(seed));
  const guest = await joinGame(store, host.code);
  return { host, guest, store };
}

/** The first move the computer's move-finder suggests for whoever's turn it is. */
function someMove(game: GameState) {
  return chooseComputerMove(game, seededRandom(9));
}

describe("connecting to an online game", () => {
  it("gives the host a 4-letter code to share, and waits for a second player", async () => {
    const host = await hostGame(memoryStore());
    expect(host.code).toMatch(/^[A-Z]{4}$/);
    expect(host.me).toBe("player");
    expect(host.started).toBe(false);
  });

  it("lets a friend join with the code, and both see the game start", async () => {
    const { host, guest } = await connectedPair();
    expect(guest.code).toBe(host.code);
    expect(guest.me).toBe("computer");
    expect(host.started).toBe(true);
    expect(guest.started).toBe(true);
  });

  it("tells the host when the friend joins", async () => {
    const store = memoryStore();
    const host = await hostGame(store);
    let heard = false;
    host.onUpdate(() => (heard = true));
    await joinGame(store, host.code);
    expect(heard).toBe(true);
  });

  it("accepts a code typed in lowercase or with spaces", async () => {
    const store = memoryStore();
    const host = await hostGame(store);
    const guest = await joinGame(store, ` ${host.code.toLowerCase()} `);
    expect(guest.started).toBe(true);
  });

  it("refuses a code nobody is hosting", async () => {
    await expect(joinGame(memoryStore(), "ZZZZ")).rejects.toThrow("No game with code ZZZZ");
  });

  it("refuses a third player", async () => {
    const { host, store } = await connectedPair();
    await expect(joinGame(store, host.code)).rejects.toThrow(`Game ${host.code} already has two players`);
  });
});

describe("playing each other online", () => {
  it("starts with the host's turn, and both see the same game", async () => {
    const { host, guest } = await connectedPair();
    expect(host.isMyTurn()).toBe(true);
    expect(guest.isMyTurn()).toBe(false);
    expect(guest.game.gold).toEqual(host.game.gold);
  });

  it("shows each player their own hand", async () => {
    const { host, guest } = await connectedPair();
    expect(host.myHand()).toEqual(host.game.hands.player);
    expect(guest.myHand()).toEqual(guest.game.hands.computer);
    expect(host.myHand()).not.toEqual(guest.myHand());
  });

  it("sends a move to the other player, and then it's their turn", async () => {
    const { host, guest } = await connectedPair();
    const move = someMove(host.game);
    await host.play(move);
    const placed = move.map((p) => p.position);
    for (const { row, col } of placed) expect(guest.game.board[row][col]?.owner).toBe("player");
    expect(guest.isMyTurn()).toBe(true);
    expect(host.isMyTurn()).toBe(false);
    expect(guest.game.gold).toEqual(host.game.gold);
  });

  it("won't let a player move on the other's turn", async () => {
    const { guest } = await connectedPair();
    await expect(guest.pass()).rejects.toThrow("It's not your turn");
  });

  it("sends a pass and a discard too", async () => {
    const { host, guest } = await connectedPair();
    await host.discard([0, 1]);
    expect(guest.game.discardsLeft.player).toBe(2);
    expect(host.isMyTurn()).toBe(true); // discarding doesn't end your turn
    await host.pass();
    expect(guest.game.lastPass).toBe("player");
    expect(guest.isMyTurn()).toBe(true);
  });

  it("sends only one move when a player double-clicks", async () => {
    const { host, guest } = await connectedPair();
    const first = host.pass();
    await expect(host.pass()).rejects.toThrow();
    await first;
    expect(guest.game.passesInARow).toBe(1);
  });

  it("tells the waiting player when the other one moves", async () => {
    const { host, guest } = await connectedPair();
    let heard = 0;
    guest.onUpdate(() => heard++);
    await host.play(someMove(host.game));
    expect(heard).toBeGreaterThan(0);
  });

  it("plays a full game to the end, and both players see the same winner", { timeout: 90_000 }, async () => {
    const { host, guest } = await connectedPair(3);
    for (let turn = 0; turn < 500 && host.game.winner === null; turn++) {
      const mover = host.isMyTurn() ? host : guest;
      const move = someMove(mover.game);
      if (move.length > 0) await mover.play(move);
      else await mover.pass();
    }
    expect(host.game.winner).not.toBeNull();
    expect(guest.game.winner).toBe(host.game.winner);
    expect(guest.game.gold).toEqual(host.game.gold);
  });
});

describe("when a player leaves", () => {
  it("doesn't say anyone left while the host waits alone, or once both are in", async () => {
    const host = await hostGame(memoryStore());
    expect(host.opponentLeft).toBe(false);
    const { host: playing, guest } = await connectedPair();
    expect(playing.opponentLeft).toBe(false);
    expect(guest.opponentLeft).toBe(false);
  });

  it("tells the host when the friend closes their tab", async () => {
    const { host, store } = await connectedPair();
    let heard = false;
    host.onUpdate(() => (heard = true));
    store.closeTab(host.code, "computer");
    expect(heard).toBe(true);
    expect(host.opponentLeft).toBe(true);
  });

  it("tells the friend when the host presses Leave", async () => {
    const { host, guest } = await connectedPair();
    host.leave();
    await vi.waitFor(() => expect(guest.opponentLeft).toBe(true));
  });

  it("takes the message back if their connection returns", async () => {
    const { host, store } = await connectedPair();
    store.closeTab(host.code, "computer");
    await store.markPresence(host.code, "computer", true);
    expect(host.opponentLeft).toBe(false);
  });

  it("won't take moves once the opponent has left", async () => {
    const { host, store } = await connectedPair();
    store.closeTab(host.code, "computer");
    expect(host.isMyTurn()).toBe(false);
    await expect(host.pass()).rejects.toThrow("Your opponent left the game");
  });
});
