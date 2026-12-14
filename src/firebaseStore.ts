import { initializeApp } from "firebase/app";
import { get, getDatabase, onDisconnect, onValue, ref, runTransaction, set, update } from "firebase/database";
import type { PlayerId } from "./game";
import type { RoomStore, StoredRoom } from "./online";

/**
 * Which Firebase project the game talks to. This isn't a secret: every site
 * using Firebase sends it to visitors. The database is protected by its
 * security rules (see README.md), not by hiding this.
 */
const firebaseConfig = {
  apiKey: "AIzaSyCWcXWOkaEh8Y4nLze_GCq9-3dYT5d7R5g",
  authDomain: "card-clash-ed59f.firebaseapp.com",
  databaseURL: "https://card-clash-ed59f-default-rtdb.firebaseio.com",
  projectId: "card-clash-ed59f",
  storageBucket: "card-clash-ed59f.firebasestorage.app",
  messagingSenderId: "146925019091",
  appId: "1:146925019091:web:a65d7bd7e07fa8c8a49926",
};

/**
 * A room as Firebase keeps it at rooms/<code>. The game is saved as JSON text
 * because Firebase drops nulls and empty lists, and the board is mostly empty
 * spots.
 */
interface SavedRoom {
  gameJson: string;
  guestJoined: boolean;
  createdAt: number;
  present?: Partial<Record<PlayerId, boolean>>;
}

function toStoredRoom(code: string, saved: SavedRoom): StoredRoom {
  return { code, game: JSON.parse(saved.gameJson), guestJoined: saved.guestJoined, present: saved.present };
}

let store: RoomStore | null = null;

/** The room store for the real game: rooms live in the Firebase Realtime Database. Firebase starts once, on first use. */
export function firebaseStore(): RoomStore {
  store ??= connectToFirebase();
  return store;
}

function connectToFirebase(): RoomStore {
  const database = getDatabase(initializeApp(firebaseConfig));
  const roomRef = (code: string) => ref(database, `rooms/${code}`);
  const presenceRef = (code: string, seat: PlayerId) => ref(database, `rooms/${code}/present/${seat}`);
  /** For each seat this browser holds, the listener that marks it here again after a dropped connection. */
  const stayPresent = new Map<string, () => void>();

  return {
    async createRoom(room) {
      const saved: SavedRoom = { gameJson: JSON.stringify(room.game), guestJoined: false, createdAt: Date.now(), present: room.present };
      // A transaction claims the code only if no room has it yet, even if two hosts try at once.
      const result = await runTransaction(roomRef(room.code), (current: SavedRoom | null) => (current === null ? saved : undefined));
      return result.committed;
    },

    async joinRoom(code) {
      if (!(await get(roomRef(code))).exists()) return "missing";
      let outcome: "joined" | "missing" | "full" = "missing";
      // Firebase may run this more than once, with newer copies of the room; the last run counts.
      await runTransaction(roomRef(code), (current: SavedRoom | null) => {
        if (current === null) {
          outcome = "missing";
          return null;
        }
        if (current.guestJoined) {
          outcome = "full";
          return undefined; // leave the room as it is
        }
        outcome = "joined";
        return { ...current, guestJoined: true, present: { ...current.present, computer: true } };
      });
      return outcome;
    },

    async saveGame(code, game) {
      await update(roomRef(code), { gameJson: JSON.stringify(game) });
    },

    async markPresence(code, seat, here) {
      const key = `${code}/${seat}`;
      stayPresent.get(key)?.();
      stayPresent.delete(key);
      const seatRef = presenceRef(code, seat);
      if (!here) {
        await onDisconnect(seatRef).cancel();
        await set(seatRef, false);
        return;
      }
      // Firebase's ".info/connected" turns true each time this browser (re)connects. Each time, ask the
      // server to mark this seat gone if the connection drops (a closed tab can't say so), then mark it here.
      const stop = onValue(ref(database, ".info/connected"), (snapshot) => {
        if (snapshot.val() !== true) return;
        onDisconnect(seatRef)
          .set(false)
          .then(() => set(seatRef, true))
          .catch(() => {});
      });
      stayPresent.set(key, stop);
    },

    watchRoom(code, onChange) {
      return onValue(roomRef(code), (snapshot) => {
        const saved = snapshot.val() as SavedRoom | null;
        if (saved) onChange(toStoredRoom(code, saved));
      });
    },
  };
}
