/**
 * Bosses (Jonas, 2026-11-23): fights 3, 6 and 9 of a run. Each has more gold
 * than the fights around it (see run.ts) and breaks one rule. The rule is
 * hidden when the fight starts and revealed the first time it happens, so it's
 * a surprise without looking like a bug. game.ts and shop.ts apply the rules.
 * The Miser's happens after the fight (no shop), so beating it reveals it.
 */

export type BossId = "wall" | "miser" | "thief";

export interface Boss {
  name: string;
  /** What it does, shown once it's revealed. */
  rule: string;
}

/** The Wall gets its shield back after this many of its turns. */
export const WALL_SHIELD_EVERY = 3;

export const BOSSES: Record<BossId, Boss> = {
  wall: {
    name: "The Wall",
    rule: `It started the fight shielded, and its shield comes back every ${WALL_SHIELD_EVERY} turns.`,
  },
  miser: {
    name: "The Miser",
    rule: "It has closed your shop: no Joker after this fight.",
  },
  thief: {
    name: "The Thief",
    rule: "Your Jokers don't work this fight. They come back after it.",
  },
};

export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
