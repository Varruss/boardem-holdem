import { BOSS_IDS, type BossId } from "./bosses";
import { type Card, createDeck, shuffle } from "./cards";
import { type GameState, STARTING_GOLD, newGame } from "./game";
import type { JokerId } from "./jokers";

/** A run is 9 fights, and every third one is a boss (Jonas, 2026-11-23). */
export const FIGHTS_PER_RUN = 9;
const BOSS_EVERY = 3;
/** Gold for winning a fight, on top of what the player ended it with (Jonas, 2026-11-16). */
export const FIGHT_WIN_REWARD = 50;
/**
 * The computer's starting gold in each fight. It grows so later fights keep
 * up with the gold a winning player snowballs (Jonas, 2026-11-23), and a boss
 * (fights 3, 6 and 9) has more than the fights around it. Tuned with
 * `npm run simulate`: since the shop moved after the fight (2026-11-30) the
 * target is a bot that buys a Joker after each win winning about 30% of runs
 * (Jonas). It won 23%, so the gold came down another 5%.
 */
export const COMPUTER_GOLD_BY_FIGHT = [145, 160, 225, 180, 200, 275, 220, 235, 325];

/** Whether this fight (counted from 1) is a boss fight. */
export function isBossFight(fight: number): boolean {
  return fight % BOSS_EVERY === 0;
}

/**
 * A run: several fights against the computer in a row. The player's deck and
 * gold carry over from one fight to the next (gold is health and the money
 * for the shop after each win); the computer starts every fight fresh.
 */
export interface Run {
  /** Which fight this is, from 1 to FIGHTS_PER_RUN. */
  fight: number;
  /** The player's whole deck. */
  deck: Card[];
  /** The gold the player brings into this fight. */
  gold: number;
  /** The Jokers bought so far, which last for the rest of the run. */
  jokers: JokerId[];
  /** The bosses of fights 3, 6 and 9, in order: every boss once, shuffled per run, with The Miser never last. */
  bosses: BossId[];
}

export function newRun(random: () => number = Math.random): Run {
  // The Miser closes the shop after its fight, and there's none after fight 9, so it's fight 3 or 6.
  const bosses: BossId[] = shuffle(BOSS_IDS.filter((id) => id !== "miser"), random);
  bosses.splice(Math.floor(random() * 2), 0, "miser");
  return { fight: 1, deck: createDeck(), gold: STARTING_GOLD, jokers: [], bosses };
}

/** The boss of this fight, or undefined if it isn't a boss fight. */
export function bossOf(run: Run): BossId | undefined {
  return isBossFight(run.fight) ? run.bosses[run.fight / BOSS_EVERY - 1] : undefined;
}

export function startFight(run: Run, random: () => number = Math.random): GameState {
  return newGame(random, { deck: run.deck, gold: run.gold, jokers: run.jokers }, COMPUTER_GOLD_BY_FIGHT[run.fight - 1], bossOf(run));
}

/**
 * Where a finished fight leaves the run: "next" to go on to the next fight,
 * "won" after winning the last one, or "lost" (a tie counts as a loss, since
 * the player didn't win). Null while the fight is still going.
 */
export function runOutcome(run: Run, game: GameState): "next" | "won" | "lost" | null {
  if (game.winner === null) return null;
  if (game.winner !== "player") return "lost";
  return run.fight === FIGHTS_PER_RUN ? "won" : "next";
}

/** The run after winning a fight: on to the next one, with the gold the player ended with plus the reward. */
export function nextFight(run: Run, game: GameState): Run {
  if (runOutcome(run, game) !== "next") throw new Error("The run can only go on after winning a fight.");
  return { ...run, fight: run.fight + 1, gold: game.gold.player + FIGHT_WIN_REWARD };
}
