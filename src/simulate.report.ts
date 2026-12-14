import { it } from "vitest";
import { BOSSES, BOSS_IDS, type BossId } from "./bosses";
import { JOKERS, JOKER_IDS, type JokerId } from "./jokers";
import { FIGHTS_PER_RUN, isBossFight } from "./run";
import { type RunResult, type ShoppingHabit, seededRandom, simulateRun } from "./simulate";

/**
 * The balance report: `npm run simulate` plays this many runs for each kind of
 * simulated player and prints a table. Every kind plays the same seeds, so the
 * rows differ because of what was bought, not because of luckier cards.
 */
const RUNS = Number(import.meta.env.VITE_SIM_RUNS ?? 200);
/**
 * Only the rows whose name contains this, for a quicker check after changing
 * one thing: `VITE_SIM_ROWS=Pays npm run simulate` runs just the paid-Joker rows.
 */
const ROWS = import.meta.env.VITE_SIM_ROWS ?? "";

interface Player {
  name: string;
  habit: ShoppingHabit;
  freeJokers?: JokerId[];
  paidJokers?: JokerId[];
}

const PLAYERS = ([
  { name: "Buys nothing", habit: "nothing" },
  { name: "Buys a Joker after each win", habit: "jokers" },
  ...JOKER_IDS.map((id): Player => ({ name: `Free ${JOKERS[id].name}, buys nothing`, habit: "nothing", freeJokers: [id] })),
  ...JOKER_IDS.map(
    (id): Player => ({ name: `Pays ${JOKERS[id].price} for ${JOKERS[id].name}`, habit: "nothing", paidJokers: [id] }),
  ),
] satisfies Player[]).filter((player: Player) => player.name.includes(ROWS));

function percent(count: number, total: number): string {
  return total === 0 ? "-" : `${Math.round((100 * count) / total)}%`;
}

function average(values: number[]): string {
  return values.length === 0 ? "-" : String(Math.round(values.reduce((sum, value) => sum + value, 0) / values.length));
}

/**
 * One row of the table. Win rates for a fight are out of the runs that got
 * there. A boss's win rate is over every run that met it, wherever it fell.
 */
function summarize(results: RunResult[]) {
  const fights = Array.from({ length: FIGHTS_PER_RUN }, (_, i) => i + 1);
  const reached = (fight: number) => results.filter((r) => r.goldAtFightStart.length >= fight).length;
  const won = (fight: number) => results.filter((r) => r.fightsWon >= fight).length;
  const normal = fights.filter((fight) => !isBossFight(fight));
  const boss = fights.filter(isBossFight);
  const total = (list: number[], count: (fight: number) => number) => list.reduce((sum, fight) => sum + count(fight), 0);
  /** How often this boss was beaten, out of the runs that met it. */
  const beat = (id: BossId) => {
    let met = 0;
    let beaten = 0;
    for (const r of results) {
      const fight = boss[r.bosses.indexOf(id)];
      if (r.goldAtFightStart.length < fight) continue;
      met++;
      if (r.fightsWon >= fight) beaten++;
    }
    return percent(beaten, met);
  };
  return {
    "Won the run": percent(won(FIGHTS_PER_RUN), results.length),
    "Fights won": (results.reduce((sum, r) => sum + r.fightsWon, 0) / results.length).toFixed(1),
    "Won normal fights": percent(total(normal, won), total(normal, reached)),
    "Won boss fights": percent(total(boss, won), total(boss, reached)),
    ...Object.fromEntries(BOSS_IDS.map((id) => [`Beat ${BOSSES[id].name}`, beat(id)])),
    "Gold spent": average(results.map((r) => r.spent)),
    "Turns per run": average(results.map((r) => r.playerTurns)),
    "Gold at end of won runs": average(results.filter((r) => r.wonRun).map((r) => r.goldAtEnd)),
  };
}

// A day: since the computer looks ahead (2026-11-23), 200 nine-fight runs for
// one bot took about 13 hours with eight bots running at once.
it(`plays ${RUNS} runs for each kind of simulated player`, { timeout: 24 * 60 * 60_000 }, () => {
  const table: Record<string, ReturnType<typeof summarize>> = {};
  for (const player of PLAYERS) {
    const results = Array.from({ length: RUNS }, (_, i) => simulateRun(player.habit, seededRandom(i + 1), player.freeJokers, player.paidJokers),
    );
    table[player.name] = summarize(results);
  }
  console.table(table);
});
