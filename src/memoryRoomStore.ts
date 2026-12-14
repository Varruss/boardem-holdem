import type { PlayerId } from "./game";
import type { RoomStore, StoredRoom } from "./online";

/**
 * A fake of the service that carries moves between devices. Everything goes
 * through JSON, like data sent over the internet, so the two players never
 * share an object by accident. Watchers hear about a change before the save
 * finishes, so a test can check the other player right after a move.
 */
export function memoryStore(): RoomStore & { closeTab(code: string, seat: PlayerId): void } {
  const rooms = new Map<string, string>();
  const watchers = new Map<string, ((room: StoredRoom) => void)[]>();
  const notify = (code: string) => {
    for (const watcher of watchers.get(code) ?? []) watcher(JSON.parse(rooms.get(code)!));
  };
  const setPresence = (code: string, seat: PlayerId, here: boolean) => {
    const room: StoredRoom = JSON.parse(rooms.get(code)!);
    rooms.set(code, JSON.stringify({ ...room, present: { ...room.present, [seat]: here } }));
    notify(code);
  };
  return {
    async createRoom(room) {
      if (rooms.has(room.code)) return false;
      rooms.set(room.code, JSON.stringify(room));
      return true;
    },
    async joinRoom(code) {
      const saved = rooms.get(code);
      if (!saved) return "missing";
      const room: StoredRoom = JSON.parse(saved);
      if (room.guestJoined) return "full";
      rooms.set(code, JSON.stringify({ ...room, guestJoined: true, present: { ...room.present, computer: true } }));
      notify(code);
      return "joined";
    },
    async saveGame(code, game) {
      const room: StoredRoom = JSON.parse(rooms.get(code)!);
      rooms.set(code, JSON.stringify({ ...room, game }));
      notify(code);
    },
    watchRoom(code, onChange) {
      const list = watchers.get(code) ?? [];
      list.push(onChange);
      watchers.set(code, list);
      if (rooms.has(code)) onChange(JSON.parse(rooms.get(code)!));
      return () => watchers.set(code, (watchers.get(code) ?? []).filter((w) => w !== onChange));
    },
    async markPresence(code, seat, here) {
      setPresence(code, seat, here);
    },
    /** For tests: what the service does by itself when a player's tab closes. */
    closeTab(code, seat) {
      setPresence(code, seat, false);
    },
  };
}
