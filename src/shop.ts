import { shuffle } from "./cards";
import { JOKERS, JOKER_IDS, type JokerId, MAX_JOKERS } from "./jokers";
import type { GameState } from "./game";
import { type Run, runOutcome } from "./run";

/**
 * The shop, after each fight won in a run (Jonas, 2026-11-30): a choice of
 * Jokers, of which the player buys one or none. It replaced the shop during
 * fights and its card upgrades, which Jonas forgot mid-fight and found not
 * worth their gold. Gold is also health, so buying is paid out of the gold the
 * player takes into the next fight.
 */

/** How many Jokers each shop offers. */
export const JOKER_CHOICES = 3;

export interface JokerShop {
  /** The Jokers on offer, none of them owned. */
  offers: JokerId[];
  /** Whether this visit's one Joker has been bought. */
  bought: boolean;
}

/** A shop of up to 3 different Jokers the player doesn't own (fewer if fewer are left). */
export function stockJokerShop(owned: readonly JokerId[], random: () => number = Math.random): JokerShop {
  const forSale = JOKER_IDS.filter((id) => !owned.includes(id));
  return { offers: shuffle(forSale, random).slice(0, JOKER_CHOICES), bought: false };
}

/** Whether winning this fight opens the shop: not after the last fight, and not after The Miser (Jonas, 2026-11-30). */
export function opensShopAfter(run: Run, game: GameState): boolean {
  return runOutcome(run, game) === "next" && game.boss !== "miser";
}

/** Whether every Joker slot is taken, so a new Joker has to replace one (Jonas, 2026-11-23). */
export function jokerSlotsFull(run: Run): boolean {
  return run.jokers.length >= MAX_JOKERS;
}

/** Why this Joker can't be bought, or null if it can. Spending your last gold would knock you out. */
export function cantBuyJoker(run: Run, shop: JokerShop, joker: JokerId): string | null {
  if (!shop.offers.includes(joker)) return "That Joker is not on offer";
  if (shop.bought) return "One Joker per shop";
  if (run.gold - JOKERS[joker].price < 1) return "Not enough gold";
  return null;
}

/**
 * The run after buying a Joker, which lasts the rest of the run. With every
 * slot full it takes the slot of `replacing`, which is given up for nothing.
 */
export function buyJoker(run: Run, shop: JokerShop, joker: JokerId, replacing?: JokerId): { run: Run; shop: JokerShop } {
  const problem = cantBuyJoker(run, shop, joker);
  if (problem) throw new Error(problem);
  const full = jokerSlotsFull(run);
  if (full && (replacing === undefined || !run.jokers.includes(replacing))) throw new Error("Pick a Joker to give up.");
  const jokers = full ? run.jokers.map((id) => (id === replacing ? joker : id)) : [...run.jokers, joker];
  return { run: { ...run, gold: run.gold - JOKERS[joker].price, jokers }, shop: { ...shop, bought: true } };
}
