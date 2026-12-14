import { it } from "vitest";
import { type Brain, OLD_BRAIN } from "./game";
import { winShare } from "./versus";

/**
 * `npm run versus`: each smarter idea from 2026-11-23 plays the old computer
 * over this many fights. Above 50% means the idea helps. `VITE_VERSUS_ROWS`
 * runs only the rows whose name contains it.
 */
const GAMES = Number(import.meta.env.VITE_VERSUS_GAMES ?? 200);
const ROWS = import.meta.env.VITE_VERSUS_ROWS ?? "";

const CHALLENGERS: Record<string, Brain> = {
  "Old against old": OLD_BRAIN,
  "Saves cards x0.5": { keepWeight: 0.5 },
  "Saves cards x2": { keepWeight: 2 },
  "Setup risk 0.25": { setupRisk: 0.25 },
  "Setup risk 1": { setupRisk: 1 },
  "Smarter with Kings": { kingTiming: true },
  "Looks ahead at 3": { lookAhead: 3 },
  "Looks ahead at 8": { lookAhead: 8 },
  "Looks ahead at 16": { lookAhead: 16 },
  "Ahead 8 + saves cards x0.5": { lookAhead: 8, keepWeight: 0.5 },
  "Ahead 8 + Kings": { lookAhead: 8, kingTiming: true },
};

it(`plays each brain against the old computer, ${GAMES} fights each`, { timeout: 60 * 60_000 }, () => {
  const table: Record<string, { "Wins against the old computer": string }> = {};
  for (const [name, brain] of Object.entries(CHALLENGERS)) {
    if (!name.includes(ROWS)) continue;
    table[name] = { "Wins against the old computer": `${Math.round(100 * winShare(brain, OLD_BRAIN, GAMES))}%` };
  }
  console.table(table);
});
