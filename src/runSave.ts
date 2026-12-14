import { BOARD_SIZE, type GameState } from "./game";
import { FIGHTS_PER_RUN, type Run } from "./run";
import type { JokerShop } from "./shop";

/**
 * Saving a run in the browser (Jonas, 2026-11-23): a run is 9 fights, so a
 * refresh or a closed tab shouldn't lose it. Everything a reload needs is
 * kept, including the shop after a win, so refreshing isn't a free reroll.
 * A finished run stays saved, so its result still shows, until a new game
 * replaces it.
 */

export const RUN_SAVE_KEY = "boardem-holdem-run";
/**
 * Bumped when the saved shape changes, so an old save is ignored instead of
 * breaking the game. 2 since the shop moved after the fight (2026-11-30).
 */
const SAVE_VERSION = 2;

export interface SavedRun {
  run: Run;
  game: GameState;
  /** After a win: the run heading into the next fight and its shop. Null during a fight. */
  betweenFights: { run: Run; shop: JokerShop | null } | null;
}

export function saveRun(storage: Storage, saved: SavedRun): void {
  try {
    storage.setItem(RUN_SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, ...saved }));
  } catch {
    // Storage can be full or turned off (some private windows). The game still works; it just won't survive a reload.
  }
}

export function clearRun(storage: Storage): void {
  storage.removeItem(RUN_SAVE_KEY);
}

/** The saved run, or null if there is none or it can't be used. */
export function loadRun(storage: Storage): SavedRun | null {
  let data: unknown;
  try {
    data = JSON.parse(storage.getItem(RUN_SAVE_KEY) ?? "null");
  } catch {
    return null;
  }
  if (!isSavedRun(data)) return null;
  const { run, game, betweenFights } = data;
  return { run, game, betweenFights: betweenFights ?? null };
}

/** Enough of a check that a save from another version, or a hand-edited one, is refused rather than crashing the game. */
function isSavedRun(data: unknown): data is SavedRun & { version: number } {
  if (typeof data !== "object" || data === null) return false;
  const { version, run, game } = data as Partial<SavedRun & { version: number }>;
  if (version !== SAVE_VERSION || !run || !game) return false;
  const fightOk = Number.isInteger(run.fight) && run.fight >= 1 && run.fight <= FIGHTS_PER_RUN;
  return fightOk && Array.isArray(run.deck) && Array.isArray(run.jokers) && Array.isArray(game.board) && game.board.length === BOARD_SIZE;
}
