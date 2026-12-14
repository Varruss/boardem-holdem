import type { BossId } from "./bosses";
import { COMPUTER_BRAIN, type GameState, OLD_BRAIN, takeComputerTurn } from "./game";
import { JOKERS, type JokerId } from "./jokers";
import { type Run, newRun, nextFight, runOutcome, startFight } from "./run";
import { buyJoker, cantBuyJoker, jokerSlotsFull, opensShopAfter, stockJokerShop } from "./shop";

/**
 * Simulated players: a bot plays whole runs (9 fights, shopping after each win)
 * with no screen, so balance can be measured over hundreds of runs instead of
 * felt over a few. The bot uses the computer's own brain to choose its moves,
 * so it plays about as well as the computer, not as well as a person who
 * plans ahead.
 */

/**
 * What a simulated player buys in the shop after each win: nothing, or the
 * first Joker it can afford of the 3 on offer, until its slots are full (bots
 * don't swap). Since 2026-11-30 the shop sells only Jokers.
 */
export type ShoppingHabit = "nothing" | "jokers";

/**
 * The simulated player keeps the computer's old brain (2026-11-23): it stands in
 * for a person, so when the computer gets smarter the numbers show how much
 * harder runs became.
 */
const PLAYER_BRAIN = OLD_BRAIN;

export interface RunResult {
  wonRun: boolean;
  /** Fights won, from 0 to FIGHTS_PER_RUN. */
  fightsWon: number;
  /** The run's bosses, in the order they came (fights 3, 6 and 9). */
  bosses: BossId[];
  /** The gold the player brought into each fight they reached, including the win reward. */
  goldAtFightStart: number[];
  /** Gold spent in the shops over the whole run. */
  spent: number;
  /** The Jokers owned at the end. */
  jokers: JokerId[];
  /** The turns the player took over the whole run (discards don't count, since they don't end the turn). */
  playerTurns: number;
  /** The player's gold when the run ended: what a won run finished with, or what was left when the last fight was lost. */
  goldAtEnd: number;
}

/** A predictable stand-in for Math.random, so the same seed always plays the same run. */
export function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

/** A fight can't go on forever (the decks run out, then sudden death), so this many turns means a bug. */
const TURN_LIMIT = 1000;

/** The shop after a win: a bot that buys Jokers takes the first of the offers it can afford. */
function shopAfterWin(state: { run: Run; spent: number }, random: () => number): void {
  if (jokerSlotsFull(state.run)) return;
  const shop = stockJokerShop(state.run.jokers, random);
  const joker = shop.offers.find((offer) => cantBuyJoker(state.run, shop, offer) === null);
  if (!joker) return;
  state.run = buyJoker(state.run, shop, joker).run;
  state.spent += JOKERS[joker].price;
}

/**
 * Plays one whole run. `freeJokers` are owned from the first fight at no cost,
 * which measures what a Joker is worth on its own, apart from its price.
 * `paidJokers` are bought at full price before the first fight's first turn,
 * which measures whether that price is fair (Jonas, 2026-11-23): a dearer
 * Joker leaves less gold, which is also health.
 */
export function simulateRun(
  habit: ShoppingHabit,
  random: () => number,
  freeJokers: JokerId[] = [],
  paidJokers: JokerId[] = [],
): RunResult {
  const paid = paidJokers.reduce((sum, id) => sum + JOKERS[id].price, 0);
  const start = newRun(random);
  const state = {
    run: { ...start, gold: start.gold - paid, jokers: [...freeJokers, ...paidJokers] } as Run,
    game: null as unknown as GameState,
    spent: paid,
  };
  const goldAtFightStart: number[] = [];
  let playerTurns = 0;
  for (;;) {
    goldAtFightStart.push(state.run.gold);
    state.game = startFight(state.run, random);
    for (let turns = 0; state.game.winner === null; turns++) {
      if (turns === TURN_LIMIT) throw new Error(`A simulated fight was still going after ${TURN_LIMIT} turns.`);
      const playersTurn = state.game.turn === "player";
      state.game = takeComputerTurn(state.game, random, state.game.turn === "player" ? PLAYER_BRAIN : COMPUTER_BRAIN);
      if (playersTurn && (state.game.turn !== "player" || state.game.winner !== null)) playerTurns++;
    }
    const outcome = runOutcome(state.run, state.game);
    if (outcome !== "next") {
      const fightsWon = outcome === "won" ? state.run.fight : state.run.fight - 1;
      return {
        wonRun: outcome === "won",
        fightsWon,
        bosses: state.run.bosses,
        goldAtFightStart,
        spent: state.spent,
        jokers: state.run.jokers,
        playerTurns,
        goldAtEnd: state.game.gold.player,
      };
    }
    const shopOpens = opensShopAfter(state.run, state.game);
    state.run = nextFight(state.run, state.game);
    if (shopOpens && habit === "jokers") shopAfterWin(state, random);
  }
}
