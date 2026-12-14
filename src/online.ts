import type { Card } from "./cards";
import { type GameState, type Placement, type PlayerId, discardCards, newGame, opponentOf, passTurn, playTurn } from "./game";

/**
 * Online play: two people on different devices share one game through a room
 * kept by a service (Firebase in the real game, a fake in memory in tests).
 * The host gets a 4-letter code to share and a friend joins with it. The host
 * is Player 1 ("player") and goes first; the guest is Player 2 ("computer"),
 * as in pass-and-play, so the rules in game.ts work unchanged.
 */

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // No I or O, which look like 1 and 0.

function randomCode(random: () => number = Math.random): string {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]).join("");
}

/** A code as the player typed it, tidied: no spaces, capital letters. */
function tidyCode(typedCode: string): string {
  return typedCode.replace(/\s/g, "").toUpperCase();
}

/** A room as the service stores it: the game, and whether the second seat is taken. */
export interface StoredRoom {
  code: string;
  game: GameState;
  guestJoined: boolean;
  /** Which players are connected right now. A player who closes the tab or loses their connection is marked gone. */
  present?: Partial<Record<PlayerId, boolean>>;
}

/** What the match logic needs from the service that carries moves between devices. */
export interface RoomStore {
  /** Saves a new room. False if a room with that code already exists. */
  createRoom(room: StoredRoom): Promise<boolean>;
  /** Takes the second seat in a room, if it exists and nobody has the seat yet. */
  joinRoom(code: string): Promise<"joined" | "missing" | "full">;
  /** Saves the game after a move. */
  saveGame(code: string, game: GameState): Promise<void>;
  /** Calls `onChange` with the room now and whenever it changes. Returns a function that stops watching. */
  watchRoom(code: string, onChange: (room: StoredRoom) => void): () => void;
  /**
   * Marks a player as here or gone. Marking them here also tells the service
   * to mark them gone by itself if their connection drops (a closed tab can't
   * send anything).
   */
  markPresence(code: string, seat: PlayerId, here: boolean): Promise<void>;
}

/** One player's side of an online game. */
export interface OnlineMatch {
  code: string;
  /** This player's seat: "player" (host, Player 1) or "computer" (guest, Player 2). */
  me: PlayerId;
  /** The game as last heard from the room. */
  readonly game: GameState;
  /** Whether the second player has joined, so the fight can start. */
  readonly started: boolean;
  /** Whether the other player has left (closed the tab, lost their connection, or pressed Leave). */
  readonly opponentLeft: boolean;
  myHand(): Card[];
  isMyTurn(): boolean;
  play(placements: Placement[]): Promise<void>;
  pass(): Promise<void>;
  discard(handIndices: number[]): Promise<void>;
  /** Calls `listener` whenever the room changes: the other player joined or moved. */
  onUpdate(listener: () => void): void;
  /** Stops listening to the room. */
  leave(): void;
}

/** Creates a room with a fresh code, as Player 1. */
export async function hostGame(store: RoomStore, random: () => number = Math.random): Promise<OnlineMatch> {
  // Codes are short, so two hosts could pick the same one; try again if so.
  for (let attempt = 0; attempt < 10; attempt++) {
    const room: StoredRoom = { code: randomCode(random), game: newGame(random), guestJoined: false, present: { player: true } };
    if (await store.createRoom(room)) return connect(store, room.code, "player");
  }
  throw new Error("Couldn't find a free game code. Try again.");
}

/** Joins a friend's room by its code, as Player 2. */
export async function joinGame(store: RoomStore, typedCode: string): Promise<OnlineMatch> {
  const code = tidyCode(typedCode);
  const result = await store.joinRoom(code);
  if (result === "missing") throw new Error(`No game with code ${code}. Check the code with the host.`);
  if (result === "full") throw new Error(`Game ${code} already has two players.`);
  return connect(store, code, "computer");
}

/**
 * This player's live view of a room. It keeps the latest copy of the room
 * from the store; a move is checked against it, worked out with the same
 * rules as every other game, and saved, which tells the other player.
 * Resolves once the room's first copy arrives.
 */
function connect(store: RoomStore, code: string, me: PlayerId): Promise<OnlineMatch> {
  return new Promise((resolve) => {
    let room: StoredRoom | null = null;
    const listeners: (() => void)[] = [];
    /** A move is on its way to the store; a second click mustn't send another (two passes would end the game). */
    let sending = false;
    const current = (): StoredRoom => {
      if (!room) throw new Error("Still connecting to the game.");
      return room;
    };
    // Only a player who joined and is now marked gone has left; rooms from before presence never say so.
    const opponentLeft = (): boolean => {
      const { guestJoined, present } = current();
      return guestJoined && present?.[opponentOf(me)] === false;
    };
    const move = async (apply: (game: GameState) => GameState): Promise<void> => {
      const { game, guestJoined } = current();
      if (!guestJoined) throw new Error("Waiting for a second player to join.");
      if (game.winner !== null) throw new Error("The game is over.");
      if (opponentLeft()) throw new Error("Your opponent left the game.");
      if (game.turn !== me) throw new Error("It's not your turn.");
      if (sending) throw new Error("Still sending your last move.");
      sending = true;
      try {
        await store.saveGame(code, apply(game));
      } finally {
        sending = false;
      }
    };
    const match: OnlineMatch = {
      code,
      me,
      get game() {
        return current().game;
      },
      get started() {
        return current().guestJoined;
      },
      get opponentLeft() {
        return opponentLeft();
      },
      myHand: () => current().game.hands[me],
      isMyTurn: () => {
        const { game, guestJoined } = current();
        return guestJoined && game.winner === null && game.turn === me && !opponentLeft();
      },
      play: (placements) => move((game) => playTurn(game, placements)),
      pass: () => move(passTurn),
      discard: (handIndices) => move((game) => discardCards(game, handIndices)),
      onUpdate: (listener) => listeners.push(listener),
      leave: () => {
        stopWatching();
        store.markPresence(code, me, false).catch(() => {}); // If this fails, the service marks them gone when the tab closes.
      },
    };
    const stopWatching = store.watchRoom(code, (latest) => {
      const first = room === null;
      room = latest;
      if (first) {
        // From now on the service marks this player gone if their connection drops.
        store.markPresence(code, me, true).catch(() => {});
        resolve(match);
      }
      else listeners.forEach((listener) => listener());
    });
  });
}
