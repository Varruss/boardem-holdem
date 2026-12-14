import { type Brain, type GameState, type PlayerId, newGame, takeComputerTurn } from "./game";
import { seededRandom } from "./simulate";

/**
 * Head-to-head (2026-11-23): two computer brains play whole single fights
 * against each other, so a smarter idea can be measured instead of guessed.
 * Each brain moves first in half the games, since moving first is an
 * advantage. Ties count as half a win each.
 */

/** A fight can't go on forever (the decks run out, then sudden death), so this many turns means a bug. */
const TURN_LIMIT = 1000;

/** Plays one fight with `brains.player` moving first, and says who won. */
export function playFight(brains: Record<PlayerId, Brain>, random: () => number): GameState["winner"] {
  let game = newGame(random);
  for (let turns = 0; game.winner === null; turns++) {
    if (turns === TURN_LIMIT) throw new Error(`A head-to-head fight was still going after ${TURN_LIMIT} turns.`);
    game = takeComputerTurn(game, random, brains[game.turn]);
  }
  return game.winner;
}

/** How `challenger` does against `defender` over `games` fights: its share of wins, from 0 to 1. */
export function winShare(challenger: Brain, defender: Brain, games: number): number {
  let points = 0;
  for (let i = 0; i < games; i++) {
    const challengerFirst = i % 2 === 0;
    const brains = challengerFirst ? { player: challenger, computer: defender } : { player: defender, computer: challenger };
    const winner = playFight(brains, seededRandom(i + 1));
    const challengerSeat: PlayerId = challengerFirst ? "player" : "computer";
    if (winner === challengerSeat) points += 1;
    else if (winner === "tie") points += 0.5;
  }
  return points / games;
}
