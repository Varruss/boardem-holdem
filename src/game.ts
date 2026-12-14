import { JACK, KING, QUEEN, SUITS, type Card, cardLabel, cardValue, createDeck, isFaceCard, isRedSuit, rankName, shuffle } from "./cards";
import { type BossId, WALL_SHIELD_EVERY } from "./bosses";
import { HITCHHIKER_BONUS, type JokerId, PIGGY_BANK_BONUS, RED_HOT_BONUS, SHORT_STRAIGHT_BONUS, WILD_SUIT_BONUS } from "./jokers";
import { HANDS, type HandRules, type PokerHand, cardsInHand, evaluateHand, isStraightOrFlushDraw } from "./poker";

export const BOARD_SIZE = 15;
export const HAND_SIZE = 8;
export const STARTING_GOLD = 200;
export const MAX_CARDS_PER_TURN = 5;
export const DISCARDS_PER_FIGHT = 3;

export type PlayerId = "player" | "computer";

export interface Position {
  row: number;
  col: number;
}

export interface PlacedCard {
  card: Card;
  owner: PlayerId;
}

/** board[row][col] is the card in that spot, or null if it's empty. */
export type Board = (PlacedCard | null)[][];

/** One card from the hand (by its index) going to one spot on the board. */
export interface Placement {
  handIndex: number;
  position: Position;
}

/** Which face-card power-ups a turn sets off (each counts once, however many are played). */
export interface Powers {
  /** Jack: the played black cards deal damage instead of earning gold. */
  jack: boolean;
  /** Queen: heal for half the damage dealt this turn. */
  queen: boolean;
  /** King: the opponent's next turn deals no damage. */
  king: boolean;
}

export interface TurnScore {
  hand: PokerHand;
  /** The cards on the board (up to 5) that made the hand. */
  handPositions: Position[];
  /** The damage side added up before the multiplier (red cards, plus black ones with a Jack). */
  baseDamage: number;
  /** The gold side added up before the multiplier (black cards, unless a Jack turned them into damage). */
  baseGold: number;
  powers: Powers;
  /** With a Jack: how much black-card value was turned into damage. */
  convertedGold: number;
  damage: number;
  goldGained: number;
  /** With a Queen: gold healed, half the damage. Not part of goldGained. */
  lifesteal: number;
  /** The sudden-death multiplier on damage this turn (1 before sudden death starts). */
  suddenDeath: number;
  /** The damage before the sudden-death multiplier. */
  damageBeforeSuddenDeath: number;
  /** Why the face cards played can't go there, or null if they can. */
  handProblem: string | null;
  /** What Jokers changed this turn, in words, as "Name: effect". Left out when nothing changed. */
  jokerEffects?: string[];
}

export interface Move extends TurnScore {
  by: PlayerId;
  cards: Card[];
  /** Damage the opponent's King shield stopped (0 if there was no shield). */
  blockedDamage: number;
  /** The computer put a card where it spoils one of the player's straight or flush setups. */
  blockedLine?: boolean;
}

export interface GameState {
  board: Board;
  decks: Record<PlayerId, Card[]>;
  hands: Record<PlayerId, Card[]>;
  gold: Record<PlayerId, number>;
  discardsLeft: Record<PlayerId, number>;
  /** Whose King shield is up: it blocks the damage from the other player's next turn. */
  shielded: Record<PlayerId, boolean>;
  turn: PlayerId;
  winner: PlayerId | "tie" | null;
  lastMove: Move | null;
  /** Who passed most recently, if the last turn was a pass. */
  lastPass: PlayerId | null;
  /** A discard made during the current turn, so the screen can mention it. */
  lastDiscard: { by: PlayerId; count: number } | null;
  /** Passes in a row; two in a row ends the game. */
  passesInARow: number;
  /**
   * Turns played since both decks ran out, or null if they haven't yet. While
   * it's counting, damage is multiplied: ×2 for the first round (one turn each),
   * ×3 for the next, and so on, so the game ends in a knockout.
   */
  suddenDeathTurns: number | null;
  /**
   * The Jokers the player owns in a run. The computer has none, and neither do
   * two-player games. Left out when there are none, because Firebase refuses
   * empty values in online rooms.
   */
  playerJokers?: JokerId[];
  /** The boss the computer is in a run's boss fight. Left out in every other fight. */
  boss?: BossId;
  /** Whether the boss's rule has happened yet, so the screen can say what it is. */
  bossRevealed?: boolean;
  /** The Wall's turns this fight, to know when its shield comes back. */
  bossTurns?: number;
}

const CENTER: Position = { row: Math.floor(BOARD_SIZE / 2), col: Math.floor(BOARD_SIZE / 2) };

/**
 * A fresh fight. In a run, `player` brings the deck and gold the player has
 * built up and any Jokers bought. `hand` deals chosen cards first (cards not
 * in `deck`, topped up to a full hand), for tests and the practice fight.
 * Otherwise the player gets a standard deck and the usual starting
 * gold. The computer always starts fresh, with `computerGold` (more in a
 * run's later fights), and as `boss` in a boss fight.
 */
export function newGame(
  random: () => number = Math.random,
  player: { deck: Card[]; gold: number; hand?: Card[]; jokers?: JokerId[] } = { deck: createDeck(), gold: STARTING_GOLD },
  computerGold: number = STARTING_GOLD,
  boss?: BossId,
): GameState {
  const decks: Record<PlayerId, Card[]> = {
    player: shuffle(player.deck, random),
    computer: shuffle(createDeck(), random),
  };
  const dealt = player.hand ?? [];
  const toDraw = Math.max(0, HAND_SIZE - dealt.length);
  const hands: Record<PlayerId, Card[]> = {
    player: [...dealt, ...(toDraw > 0 ? decks.player.splice(-toDraw) : [])],
    computer: decks.computer.splice(-HAND_SIZE),
  };
  return {
    board: Array.from({ length: BOARD_SIZE }, () => Array<PlacedCard | null>(BOARD_SIZE).fill(null)),
    decks,
    hands,
    gold: { player: player.gold, computer: computerGold },
    discardsLeft: { player: DISCARDS_PER_FIGHT, computer: DISCARDS_PER_FIGHT },
    // The Wall starts the fight behind its shield.
    shielded: { player: false, computer: boss === "wall" },
    turn: "player",
    winner: null,
    lastMove: null,
    lastPass: null,
    lastDiscard: null,
    passesInARow: 0,
    suddenDeathTurns: null,
    ...(player.jokers?.length ? { playerJokers: player.jokers } : {}),
    ...(boss ? { boss } : {}),
  };
}

export function opponentOf(player: PlayerId): PlayerId {
  return player === "player" ? "computer" : "player";
}

/**
 * The game's clock: the cards a player has left (deck plus hand). How many
 * turns that is depends on the hands they make, from 1 card a turn to 5.
 */
export function cardsLeft(state: GameState, player: PlayerId): number {
  return state.decks[player].length + state.hands[player].length;
}

function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function onBoard({ row, col }: Position): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function boardIsEmpty(board: Board): boolean {
  return board.every((row) => row.every((spot) => spot === null));
}

function touchesACard(board: Board, { row, col }: Position): boolean {
  const neighbors = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  return neighbors.some(([r, c]) => board[r]?.[c] != null);
}

/**
 * Where the first card of a turn can go. Like Scrabble: the very first card of
 * the game goes in the center, and after that a card must go in an empty spot
 * directly above, below, left, or right of a card already on the board.
 */
export function legalPositions(board: Board): Position[] {
  if (boardIsEmpty(board)) {
    return [CENTER];
  }
  const positions: Position[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === null && touchesACard(board, { row, col })) {
        positions.push({ row, col });
      }
    }
  }
  return positions;
}

/**
 * Checks the Scrabble-style rules for the spots a turn uses. Returns null if
 * they're fine, or a reason the player can read if not.
 */
export function validateTurn(board: Board, positions: Position[], limit = MAX_CARDS_PER_TURN): string | null {
  if (positions.length === 0) return "Place at least one card.";
  if (positions.length > limit) return `You can play at most ${limit} cards a turn.`;
  if (!positions.every(onBoard)) return "That spot is off the board.";
  if (positions.some((p) => board[p.row][p.col] !== null)) return "That spot is already taken.";
  if (positions.some((p, i) => positions.findIndex((q) => samePosition(p, q)) !== i)) {
    return "Two cards can't go in the same spot.";
  }

  const inOneRow = positions.every((p) => p.row === positions[0].row);
  const inOneColumn = positions.every((p) => p.col === positions[0].col);
  if (!inOneRow && !inOneColumn) return "Cards played together must be in one straight line.";

  // No gaps: every spot between the first and last card must be filled,
  // either by a card played this turn or one already on the board.
  const along = (p: Position) => (inOneRow ? p.col : p.row);
  const first = Math.min(...positions.map(along));
  const last = Math.max(...positions.map(along));
  for (let i = first; i <= last; i++) {
    const spot = inOneRow ? { row: positions[0].row, col: i } : { row: i, col: positions[0].col };
    const filled = board[spot.row][spot.col] !== null || positions.some((p) => samePosition(p, spot));
    if (!filled) return "Cards played together can't have a gap between them.";
  }

  if (boardIsEmpty(board)) {
    if (!positions.some((p) => samePosition(p, CENTER))) return "The first card goes in the middle of the board.";
  } else if (!positions.some((p) => touchesACard(board, p))) {
    return "Your cards must touch a card already on the board.";
  }
  return null;
}

/**
 * Where the next card of a turn can go, given the cards already placed this
 * turn (`staged`). The first one goes anywhere legal; after that, cards extend
 * the line from either end, hopping over cards already on the board.
 */
export function nextStagingSpots(board: Board, staged: Position[], limit = MAX_CARDS_PER_TURN): Position[] {
  if (staged.length === 0) return legalPositions(board);
  if (staged.length >= limit) return [];

  const isFilled = (p: Position) => board[p.row][p.col] !== null || staged.some((s) => samePosition(s, p));
  const directions: Position[] = [];
  if (staged.length === 1 || staged.every((p) => p.row === staged[0].row)) {
    directions.push({ row: 0, col: -1 }, { row: 0, col: 1 });
  }
  if (staged.length === 1 || staged.every((p) => p.col === staged[0].col)) {
    directions.push({ row: -1, col: 0 }, { row: 1, col: 0 });
  }

  const spots: Position[] = [];
  for (const step of directions) {
    // Start from any staged card and walk until the first empty spot.
    let spot = { ...staged[0] };
    while (onBoard(spot) && isFilled(spot)) {
      spot = { row: spot.row + step.row, col: spot.col + step.col };
    }
    if (onBoard(spot)) spots.push(spot);
  }
  return spots;
}

/** A card from the hand on its way to a spot on the board. */
export interface CardPlay {
  card: Card;
  position: Position;
}

const ACROSS: Position = { row: 0, col: 1 };
const DOWN: Position = { row: 1, col: 0 };

function stepBy(spot: Position, step: Position, times = 1): Position {
  return { row: spot.row + step.row * times, col: spot.col + step.col * times };
}

/**
 * Scores a turn:
 * 1. Find the line the played cards sit in: every touching card in that row or
 *    column, including cards already on the board (either player's). A single
 *    card is checked both ways, and the better one counts.
 * 2. Look at every run of 5 cards in a row along that line (or the whole line if
 *    it's shorter) that includes at least one card played this turn, and take
 *    the best poker hand among them.
 *    Every card played this turn must actually be part of that hand, the way
 *    every Scrabble tile is part of a word, so only runs where they all are
 *    count. With no hand, one number card can go down alone as a High Card.
 * 3. The played cards deal damage (red) and earn gold (black) as in Stage A,
 *    multiplied by that hand's multiplier and rounded to whole gold.
 * 4. Face-card power-ups, in order: a Jack turns the black cards' value into
 *    damage before multiplying; a Queen then heals half the damage; a King
 *    raises a shield (applied in playTurn).
 * 5. Jokers (the mover's, which only the player has): Red Hot and Piggy Bank add
 *    to what the played cards are worth; Hitchhiker raises the multiplier of a
 *    hand that uses the computer's cards; Sixth Card lets one number card ride
 *    along outside the hand; Wild Suit and Short Straight change what counts as
 *    a flush or straight; Lone Wolf doubles a card played by itself.
 */
export function scoreTurn(board: Board, plays: CardPlay[], jokers: readonly JokerId[] = []): TurnScore {
  const cardAt = (p: Position): Card | null =>
    plays.find((play) => samePosition(play.position, p))?.card ?? board[p.row]?.[p.col]?.card ?? null;
  const isPlayed = (p: Position) => plays.some((play) => samePosition(play.position, p));
  const isFilled = (p: Position) => onBoard(p) && cardAt(p) !== null;

  const inOneRow = plays.every((p) => p.position.row === plays[0].position.row);
  const axes = plays.length === 1 ? [ACROSS, DOWN] : [inOneRow ? ACROSS : DOWN];

  const ridersAllowed = jokers.includes("sixthCard") ? 1 : 0;
  const rules: HandRules = { colorFlush: jokers.includes("wildSuit"), shortStraight: jokers.includes("shortStraight") };
  /** Whether a hand may leave these played cards out: only as many as Sixth Card allows, and never a face card. */
  const mayLeaveOut = (extras: CardPlay[]) => extras.length <= ridersAllowed && !extras.some((p) => isFaceCard(p.card));

  // The best hand at all (shown while lining up a turn, even if some cards
  // don't fit it yet), and the best hand that every played card is part of.
  // A High Card is one card, so it leaves out every other card played.
  let hand: PokerHand = HANDS.highCard;
  let handPositions: Position[] = plays.map((p) => p.position);
  let extras: CardPlay[] = plays.slice(1);
  let legalHand: PokerHand | null = !isFaceCard(plays[0].card) && mayLeaveOut(extras) ? HANDS.highCard : null;
  let legalHandPositions: Position[] = handPositions;
  /** The card Sixth Card lets in outside the legal hand, if any. */
  let legalLeftOut: CardPlay[] = extras;
  for (const step of axes) {
    // Walk back to the start of the line, then collect it front to back.
    let spot = plays[0].position;
    while (isFilled(stepBy(spot, step, -1))) spot = stepBy(spot, step, -1);
    const line: Position[] = [];
    for (; isFilled(spot); spot = stepBy(spot, step)) line.push(spot);

    // With Short Straight, runs of 4 are checked too, since 4 cards can be a straight.
    const windowSizes = new Set([Math.min(5, line.length), ...(rules.shortStraight && line.length >= 4 ? [4] : [])]);
    const windows: Position[][] = [];
    for (const size of windowSizes) {
      for (let start = 0; start + size <= line.length; start++) windows.push(line.slice(start, start + size));
    }
    for (const window of windows) {
      if (!window.some(isPlayed)) continue;
      const windowCards = window.map((p) => cardAt(p)!);
      const candidate = evaluateHand(windowCards, rules);
      const counts = cardsInHand(windowCards, rules);
      const leftOut = plays.filter((play) => !window.some((p, i) => samePosition(p, play.position) && counts[i]));
      if (candidate.multiplier > hand.multiplier) {
        hand = candidate;
        handPositions = window;
        extras = leftOut;
      }
      if (candidate !== HANDS.highCard && mayLeaveOut(leftOut) && (legalHand === null || candidate.multiplier > legalHand.multiplier)) {
        legalHand = candidate;
        legalHandPositions = window;
        legalLeftOut = leftOut;
      }
    }
  }

  let handProblem: string | null = null;
  if (legalHand !== null) {
    hand = legalHand;
    handPositions = legalHandPositions;
  } else if (plays.length === 1) {
    const name = rankName(plays[0].card.rank);
    handProblem = `A ${name} only counts as part of a pair or better. Put it next to another ${name}, or use it in a straight, flush, or full house.`;
  } else if (hand === HANDS.highCard) {
    handProblem = "These cards don't make a poker hand. Play cards that make a pair or better, or one number card by itself.";
  } else {
    const names = extras.map((p) => cardLabel(p.card)).join(" and ");
    const [verb, them] = extras.length === 1 ? ["isn't", "it"] : ["aren't", "them"];
    handProblem = `${names} ${verb} part of your ${hand.name}. Every card you play has to be part of the hand, so take ${them} back.`;
  }

  const powers: Powers = {
    jack: plays.some((p) => p.card.rank === JACK),
    queen: plays.some((p) => p.card.rank === QUEEN),
    king: plays.some((p) => p.card.rank === KING),
  };
  let baseDamage = 0;
  let baseGold = 0;
  for (const { card } of plays) {
    if (isRedSuit(card.suit)) baseDamage += cardValue(card);
    else baseGold += cardValue(card);
  }

  const jokerEffects: string[] = [];
  // Without this line a Sixth Card play looks like the "part of the hand" rule is broken.
  if (legalHand !== null && legalLeftOut.length > 0) {
    jokerEffects.push(`Sixth Card: ${legalLeftOut.map((p) => cardLabel(p.card)).join(" and ")} is the extra card, outside the hand`);
  }
  const handCards = handPositions.map((p) => cardAt(p)!);
  // The hand before any Joker changes its multiplier, so a straight flush gets both Wild Suit's and Short Straight's bonus.
  const pokerHand = hand;
  // Wild Suit: one color makes a flush, and since 2026-11-30 every flush hits harder (it barely helped before).
  if (jokers.includes("wildSuit") && (pokerHand === HANDS.flush || pokerHand === HANDS.straightFlush)) {
    const mixed = new Set(handCards.map((c) => c.suit)).size > 1;
    hand = { ...hand, multiplier: hand.multiplier + WILD_SUIT_BONUS };
    jokerEffects.push(
      mixed ? `Wild Suit: cards of one color count as one suit, +${WILD_SUIT_BONUS} multiplier` : `Wild Suit: +${WILD_SUIT_BONUS} multiplier for a flush`,
    );
  }
  // Short Straight: 4 cards can be a straight, and since 2026-11-23 every straight hits harder (it barely helped before).
  if (jokers.includes("shortStraight") && (pokerHand === HANDS.straight || pokerHand === HANDS.straightFlush)) {
    const shortOne = handPositions.length === 4 ? "a straight of 4 cards, " : "";
    hand = { ...hand, multiplier: hand.multiplier + SHORT_STRAIGHT_BONUS };
    jokerEffects.push(`Short Straight: ${shortOne}+${SHORT_STRAIGHT_BONUS} multiplier${shortOne ? "" : " for a straight"}`);
  }
  if (jokers.includes("loneWolf") && plays.length === 1) {
    const bonus = cardValue(plays[0].card);
    if (isRedSuit(plays[0].card.suit)) baseDamage += bonus;
    else baseGold += bonus;
    jokerEffects.push(`Lone Wolf: +${bonus} for playing one card`);
  }
  // Red Hot counts every red card since 2026-11-30, mirroring Piggy Bank's black cards.
  if (jokers.includes("redHot")) {
    const bonus = plays.filter((p) => isRedSuit(p.card.suit)).length * RED_HOT_BONUS;
    baseDamage += bonus;
    if (bonus > 0) jokerEffects.push(`Red Hot: +${bonus} damage`);
  }
  if (jokers.includes("piggyBank")) {
    const bonus = plays.filter((p) => !isRedSuit(p.card.suit)).length * PIGGY_BANK_BONUS;
    baseGold += bonus;
    if (bonus > 0) jokerEffects.push(`Piggy Bank: +${bonus} gold`);
  }
  // A high card's hand is only the cards played, so this takes a real poker hand.
  if (jokers.includes("hitchhiker") && handPositions.some((p) => board[p.row]?.[p.col]?.owner === "computer")) {
    hand = { ...hand, multiplier: hand.multiplier + HITCHHIKER_BONUS };
    jokerEffects.push(`Hitchhiker: +${HITCHHIKER_BONUS} multiplier for using the computer's cards`);
  }

  const convertedGold = powers.jack ? baseGold : 0;
  baseDamage += convertedGold;
  baseGold -= convertedGold;
  const damage = Math.round(baseDamage * hand.multiplier);
  return {
    hand,
    handPositions,
    baseDamage,
    baseGold,
    powers,
    convertedGold,
    damage,
    goldGained: Math.round(baseGold * hand.multiplier),
    lifesteal: powers.queen ? Math.round(damage / 2) : 0,
    suddenDeath: 1,
    damageBeforeSuddenDeath: damage,
    handProblem,
    ...(jokerEffects.length > 0 ? { jokerEffects } : {}),
  };
}

/** The Jokers that count on this turn. Only the player ever has any, and The Thief takes them for its fight. */
export function jokersInPlay(state: GameState): JokerId[] {
  return state.turn === "player" && state.boss !== "thief" ? (state.playerJokers ?? []) : [];
}

/**
 * After a turn in a boss fight: The Wall gets its shield back after every
 * few of its own turns, and a boss's rule is revealed the first time it
 * happens. The Miser is revealed by the Shop (see revealBoss in shop.ts).
 * `blocked` is whether a shield stopped this turn's damage.
 */
function applyBossAfterTurn(state: GameState, mover: PlayerId, blocked: boolean): void {
  if (state.boss === "wall") {
    if (mover === "player" && blocked) state.bossRevealed = true;
    if (mover === "computer") {
      state.bossTurns = (state.bossTurns ?? 0) + 1;
      if (state.bossTurns % WALL_SHIELD_EVERY === 0) state.shielded.computer = true;
    }
  }
  if (state.boss === "thief" && mover === "player" && (state.playerJokers?.length ?? 0) > 0) state.bossRevealed = true;
}

/** How many cards can be played this turn. */
export function cardLimit(state: GameState): number {
  return MAX_CARDS_PER_TURN + (jokersInPlay(state).includes("sixthCard") ? 1 : 0);
}

/** The sudden-death damage multiplier right now: 1 before it starts, then 2, 2, 3, 3, 4, 4… */
export function suddenDeathMultiplier(state: GameState): number {
  return state.suddenDeathTurns === null ? 1 : 2 + Math.floor(state.suddenDeathTurns / 2);
}

/** Multiplies a turn's damage (and the Queen's heal, which is half of it) for sudden death. Gold gained isn't. */
export function withSuddenDeath(score: TurnScore, multiplier: number): TurnScore {
  const damage = score.damageBeforeSuddenDeath * multiplier;
  return {
    ...score,
    suddenDeath: multiplier,
    damage,
    lifesteal: score.powers.queen ? Math.round(damage / 2) : 0,
  };
}

/** After every turn: start sudden death once both decks are empty, or count another turn of it. */
function advanceSuddenDeath(state: GameState): void {
  if (state.suddenDeathTurns !== null) state.suddenDeathTurns += 1;
  else if (state.decks.player.length === 0 && state.decks.computer.length === 0) state.suddenDeathTurns = 0;
}

/** Looks up which card each placement plays from the current player's hand. */
export function toCardPlays(state: GameState, placements: Placement[]): CardPlay[] {
  return placements.map(({ handIndex, position }) => ({ card: state.hands[state.turn][handIndex], position }));
}

function drawUpToHandSize(state: GameState, player: PlayerId): void {
  while (state.hands[player].length < HAND_SIZE && state.decks[player].length > 0) {
    state.hands[player].push(state.decks[player].pop()!);
  }
}

/** Removes the cards at these hand indices and returns them. */
function takeFromHand(hand: Card[], handIndices: number[]): Card[] {
  const taken = handIndices.map((i) => hand[i]);
  [...handIndices].sort((a, b) => b - a).forEach((i) => hand.splice(i, 1));
  return taken;
}

function checkHandIndices(state: GameState, handIndices: number[]): void {
  const hand = state.hands[state.turn];
  if (handIndices.some((i) => hand[i] === undefined)) throw new Error("That card isn't in your hand.");
  if (new Set(handIndices).size !== handIndices.length) throw new Error("The same card was picked twice.");
}

/**
 * The player whose turn it is plays these cards. Returns a new state (the old
 * one is left unchanged), and throws if the move breaks a rule, so a bug can't
 * quietly put the game in an impossible state.
 */
export function playTurn(state: GameState, placements: Placement[]): GameState {
  if (state.winner !== null) throw new Error("The game is over.");
  checkHandIndices(state, placements.map((p) => p.handIndex));
  const problem = validateTurn(state.board, placements.map((p) => p.position), cardLimit(state));
  if (problem !== null) throw new Error(problem);

  const score = withSuddenDeath(scoreTurn(state.board, toCardPlays(state, placements), jokersInPlay(state)), suddenDeathMultiplier(state));
  if (score.handProblem !== null) throw new Error(score.handProblem);
  const next = structuredClone(state);
  const mover = next.turn;
  const defender = opponentOf(mover);
  if (next.lastDiscard?.by !== mover) next.lastDiscard = null;
  const cards = takeFromHand(next.hands[mover], placements.map((p) => p.handIndex));
  placements.forEach(({ position }, i) => {
    next.board[position.row][position.col] = { card: cards[i], owner: mover };
  });

  // The defender's King shield stops this turn's damage (and so the Queen's
  // heal, which comes from damage dealt), then it's used up.
  const blocked = next.shielded[defender];
  next.shielded[defender] = false;
  if (score.powers.king) next.shielded[mover] = true;
  next.gold[mover] += score.goldGained + (blocked ? 0 : score.lifesteal);
  next.gold[defender] = Math.max(0, next.gold[defender] - (blocked ? 0 : score.damage));
  next.lastMove = { by: mover, cards, ...score, blockedDamage: blocked ? score.damage : 0 };
  next.lastPass = null;
  next.passesInARow = 0;
  applyBossAfterTurn(next, mover, blocked);

  drawUpToHandSize(next, mover);
  advanceSuddenDeath(next);
  next.winner = findWinner(next);
  revealBossAtFightEnd(next);
  // A player with no cards left sits out while the other keeps playing.
  if (next.hands[defender].length > 0) next.turn = defender;
  return next;
}

/**
 * Skip a turn, for when you can't (or don't want to) play: for example, a hand
 * of face cards with nothing to pair them with. It still uses up the other
 * player's shield. Two passes in a row end the game, and more gold wins.
 */
export function passTurn(state: GameState): GameState {
  if (state.winner !== null) throw new Error("The game is over.");
  const next = structuredClone(state);
  const mover = next.turn;
  const defender = opponentOf(mover);
  next.shielded[defender] = false;
  if (next.lastDiscard?.by !== mover) next.lastDiscard = null;
  next.lastMove = null;
  next.lastPass = mover;
  next.passesInARow += 1;
  applyBossAfterTurn(next, mover, false);
  advanceSuddenDeath(next);
  // The game ends after two passes in a row, or when the other player has no
  // cards left and so can't take a turn either.
  const ended = next.passesInARow >= 2 || next.hands[defender].length === 0;
  next.winner = ended ? richerPlayer(next) : findWinner(next);
  revealBossAtFightEnd(next);
  next.turn = defender;
  return next;
}

/** The Miser's rule happens after the fight (it closes the shop), so beating it is what reveals it. */
export function revealBossAtFightEnd(state: GameState): void {
  if (state.boss === "miser" && state.winner === "player") state.bossRevealed = true;
}

/**
 * Swap up to 5 cards for new ones from your deck. Uses a discard but not your
 * turn. The new cards are drawn first, then the old ones are shuffled back
 * into the deck, so discarding never shrinks your deck (and the game's clock).
 */
export function discardCards(state: GameState, handIndices: number[], random: () => number = Math.random): GameState {
  if (state.winner !== null) throw new Error("The game is over.");
  if (state.discardsLeft[state.turn] === 0) throw new Error("No discards left.");
  if (state.decks[state.turn].length === 0) throw new Error("Your deck is empty, so there's nothing to swap with.");
  if (handIndices.length === 0 || handIndices.length > MAX_CARDS_PER_TURN) {
    throw new Error(`Discard 1 to ${MAX_CARDS_PER_TURN} cards.`);
  }
  checkHandIndices(state, handIndices);

  const next = structuredClone(state);
  const me = next.turn;
  const swappedOut = takeFromHand(next.hands[me], handIndices);
  drawUpToHandSize(next, me);
  next.decks[me] = shuffle([...next.decks[me], ...swappedOut], random);
  next.discardsLeft[me] -= 1;
  next.lastDiscard = { by: me, count: handIndices.length };
  return next;
}

function findWinner(state: GameState): PlayerId | "tie" | null {
  if (state.gold.player === 0) return "computer";
  if (state.gold.computer === 0) return "player";
  const outOfCards = state.hands.player.length === 0 && state.hands.computer.length === 0;
  return outOfCards ? richerPlayer(state) : null;
}

function richerPlayer(state: GameState): PlayerId | "tie" {
  if (state.gold.player === state.gold.computer) return "tie";
  return state.gold.player > state.gold.computer ? "player" : "computer";
}

/**
 * The sets of cards worth trying from the computer's hand, each a list of hand
 * indices in the order to lay them down. Every card played has to be part of
 * the hand, so these are the plays that can be one: each card alone (it may
 * pair with the board), matching ranks alone and together (a pair, two pair, a
 * full house), cards of one suit (toward a flush), and neighbouring ranks
 * (toward a straight). With Sixth Card, each also gets tried with one more
 * number card riding along.
 */
function candidatePlays(hand: Card[], limit: number): number[][] {
  const byValue = hand.map((_, i) => i).sort((a, b) => cardValue(hand[b]) - cardValue(hand[a]));
  const plays: number[][] = byValue.map((i) => [i]);

  const sets = [...new Set(hand.map((c) => c.rank))]
    .map((rank) => byValue.filter((i) => hand[i].rank === rank))
    .filter((set) => set.length >= 2)
    .sort((a, b) => b.length - a.length);
  for (const set of sets) {
    plays.push(set);
    if (set.length > 2) plays.push(set.slice(0, 2));
  }
  for (let a = 0; a < sets.length; a++) {
    for (let b = a + 1; b < sets.length; b++) plays.push([...sets[a], ...sets[b]].slice(0, MAX_CARDS_PER_TURN));
  }

  for (const suit of SUITS) {
    const suited = byValue.filter((i) => hand[i].suit === suit);
    for (let count = 2; count <= Math.min(MAX_CARDS_PER_TURN, suited.length); count++) plays.push(suited.slice(0, count));
  }

  // One card of each rank, lowest first, cut wherever the ranks stop being neighbours.
  const byRank = [...new Map(byValue.map((i) => [hand[i].rank, i])).values()].sort((a, b) => hand[a].rank - hand[b].rank);
  for (let start = 0; start < byRank.length; start++) {
    for (let end = start + 1; end < byRank.length && end - start < MAX_CARDS_PER_TURN; end++) {
      if (hand[byRank[end]].rank !== hand[byRank[end - 1]].rank + 1) break;
      plays.push(byRank.slice(start, end + 1));
    }
  }

  if (limit > MAX_CARDS_PER_TURN) {
    for (const play of [...plays]) {
      const rider = byValue.find((i) => !play.includes(i) && !isFaceCard(hand[i]));
      if (rider !== undefined) plays.push([...play, rider]);
    }
  }
  return [...new Map(plays.map((play) => [play.join(","), play])).values()];
}

/** Roughly what a shield is worth to the computer, in gold, when choosing a move. */
const SHIELD_VALUE = 15;

/**
 * Which of the smarter ideas from 2026-11-23 the computer uses when choosing a
 * move. Each is kept only if `npm run versus` shows it beats the brain without it.
 */
export interface Brain {
  /** How much what a move leaves in the hand counts (0 or left out: not at all), so it doesn't waste cards it could use later. */
  keepWeight?: number;
  /** The share of each straight or flush setup a move leaves open that counts against it. */
  setupRisk?: number;
  /** Values a King's shield by how big the opponent's next hit could be. */
  kingTiming?: boolean;
  /**
   * Looks ahead at this many of its best moves: for each, it guesses the
   * opponent's hand from the cards it hasn't seen, finds their best reply, and
   * takes that off the move's score, so it doesn't set the opponent up.
   */
  lookAhead?: number;
}

/** The computer before 2026-11-23, kept to measure the new ideas against. */
export const OLD_BRAIN: Brain = {};
/**
 * The brain the game's computer uses (2026-11-23): looking ahead at its best 8
 * moves and timing its Kings won 57% of 400 fights against the old one.
 * Saving cards made it worse at every weight, so it's off.
 */
export const COMPUTER_BRAIN: Brain = { lookAhead: 8, kingTiming: true };

/**
 * An empty spot at the end of a line of 3 or 4 cards that could still become
 * a straight or flush: the opponent could finish it there next turn.
 */
interface Threat {
  spot: Position;
  /** The cards of the line nearest that spot (up to 4). */
  nearCards: Card[];
  /** How much the computer cares about spoiling it, in gold. */
  value: number;
}

/** What spoiling a straight or flush setup is worth to the computer, in gold. */
const SPOIL_VALUE = { threeCards: 20, fourCards: 40 };

/** The setups at the two ends of the line that starts at `start` and runs along `step`. */
function threatsOfLine(board: Board, start: Position, step: Position): Threat[] {
  const line: Position[] = [];
  for (let spot = start; onBoard(spot) && board[spot.row][spot.col]; spot = stepBy(spot, step)) line.push(spot);
  if (line.length < 3) return [];
  const cards = line.map((p) => board[p.row][p.col]!.card);
  const ends = [
    { spot: stepBy(line[0], step, -1), nearCards: cards.slice(0, 4) },
    { spot: stepBy(line[line.length - 1], step), nearCards: cards.slice(-4) },
  ];
  const threats: Threat[] = [];
  for (const end of ends) {
    if (!onBoard(end.spot) || board[end.spot.row][end.spot.col] || !isStraightOrFlushDraw(end.nearCards)) continue;
    const value = end.nearCards.length === 4 ? SPOIL_VALUE.fourCards : SPOIL_VALUE.threeCards;
    threats.push({ ...end, value });
  }
  return threats;
}

/** Finds every straight or flush setup on the board and the empty spots at its ends. */
function findThreats(board: Board): Threat[] {
  const threats: Threat[] = [];
  for (const step of [ACROSS, DOWN]) {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        // Only start at the first card of each line.
        if (!board[row][col] || board[row - step.row]?.[col - step.col]) continue;
        threats.push(...threatsOfLine(board, { row, col }, step));
      }
    }
  }
  return threats;
}

/** The setups on lines that pass through any of these spots: the lines a move just touched. */
function threatsThrough(board: Board, spots: Position[]): Threat[] {
  const seen = new Set<string>();
  const threats: Threat[] = [];
  for (const spot of spots) {
    for (const step of [ACROSS, DOWN]) {
      let start = spot;
      while (onBoard(stepBy(start, step, -1)) && board[start.row - step.row][start.col - step.col]) start = stepBy(start, step, -1);
      const key = `${start.row},${start.col},${step.row}`;
      if (seen.has(key)) continue;
      seen.add(key);
      threats.push(...threatsOfLine(board, start, step));
    }
  }
  return threats;
}

/**
 * What the cards left in a hand are worth for later turns (savesCards and
 * kingTiming): sets that could grow, suits that could become a flush, and
 * Kings held for a shield when it matters.
 */
const KEEP_VALUE = { pair: 8, three: 20, four: 35, flushCard: 5, king: 6 };

function keepValue(hand: Card[], brain: Brain): number {
  let value = 0;
  if (brain.keepWeight) {
    const ranks = new Map<number, number>();
    for (const card of hand) ranks.set(card.rank, (ranks.get(card.rank) ?? 0) + 1);
    for (const count of ranks.values()) {
      if (count === 2) value += KEEP_VALUE.pair;
      if (count === 3) value += KEEP_VALUE.three;
      if (count >= 4) value += KEEP_VALUE.four;
    }
    const bestSuit = Math.max(...SUITS.map((suit) => hand.filter((card) => card.suit === suit).length));
    value += Math.max(0, bestSuit - 2) * KEEP_VALUE.flushCard;
    value *= brain.keepWeight;
  }
  if (brain.kingTiming) value += hand.filter((card) => card.rank === KING).length * KEEP_VALUE.king;
  return value;
}

/** The shield's worth with kingTiming: the biggest hit it could stop, within these bounds. */
const SHIELD_RANGE = { min: 5, max: 40 };

/**
 * A guess at the opponent's hand, for looking ahead: cards they could still
 * hold, which is their 52 minus what they've put on the board. Their real hand
 * stays hidden, so the computer plays fair.
 */
function guessHand(state: GameState, who: PlayerId, random: () => number): Card[] {
  const onBoard = state.board.flat().filter((spot) => spot?.owner === who).map((spot) => spot!.card);
  const unseen = createDeck().filter((card) => !onBoard.some((seen) => seen.rank === card.rank && seen.suit === card.suit));
  return shuffle(unseen, random).slice(0, Math.min(state.hands[who].length, unseen.length));
}

interface Candidate {
  placements: Placement[];
  score: number;
  blocks: boolean;
}

/**
 * The computer's opponent: from every legal starting spot, in every direction,
 * try each way of lining up its hand, score it like a real turn, and pick the
 * best legal one (ties broken at random). Besides damage and gold, a move earns
 * points for raising a shield and for spoiling straight or flush setups by
 * putting a card that doesn't fit at the end of the line. The `brain`'s ideas
 * add what the move leaves in the hand, take off for setups it leaves open,
 * and value the shield by the danger.
 */
function findComputerMove(state: GameState, random: () => number, brain: Brain): { placements: Placement[]; blocksLine: boolean; score: number } {
  const hand = state.hands[state.turn];
  const directions = [ACROSS, DOWN, { row: 0, col: -1 }, { row: -1, col: 0 }];
  const opponent = opponentOf(state.turn);
  const opponentShielded = state.shielded[opponent];
  const threats = findThreats(state.board);
  // With kingTiming, a shield is worth the biggest hit it could stop: the opponent's last one, or their best setup.
  const lastHit = state.lastMove?.by === opponent ? state.lastMove.damage : 0;
  const danger = Math.max(lastHit, ...threats.map((threat) => threat.value));
  const shieldValue = brain.kingTiming ? Math.min(SHIELD_RANGE.max, Math.max(SHIELD_RANGE.min, danger)) : SHIELD_VALUE;
  // Only a simulated player has Jokers (see simulate.ts); the computer never does.
  const jokers = jokersInPlay(state);
  const orders = candidatePlays(hand, cardLimit(state));

  let best: Placement[] = [];
  let bestScore = -Infinity;
  let bestBlocks = false;
  // With lookAhead, every legal move is kept so the best few can be looked at again.
  const candidates: Candidate[] = [];
  for (const start of legalPositions(state.board)) {
    for (const step of directions) {
      for (const order of orders) {
        const placements: Placement[] = [];
        for (let spot = start; placements.length < order.length && onBoard(spot); spot = stepBy(spot, step)) {
          if (state.board[spot.row][spot.col] === null) {
            placements.push({ handIndex: order[placements.length], position: spot });
          }
        }
        // A play that runs off the board's edge would be a different, smaller play.
        if (placements.length < order.length) continue;
        const turn = scoreTurn(state.board, toCardPlays(state, placements), jokers);
        if (turn.handProblem !== null) continue;
        let spoils = 0;
        for (const threat of threats) {
          const placed = placements.find((p) => samePosition(p.position, threat.spot));
          if (placed && !isStraightOrFlushDraw([...threat.nearCards, hand[placed.handIndex]])) spoils += threat.value;
        }
        const hits = opponentShielded ? 0 : turn.damage + turn.lifesteal;
        let score = hits + turn.goldGained + (turn.powers.king ? shieldValue : 0) + spoils;
        if (brain.keepWeight || brain.kingTiming) {
          const played = new Set(order);
          score += keepValue(hand.filter((_, i) => !played.has(i)), brain);
        }
        if (brain.setupRisk) {
          const after = state.board.map((row) => [...row]);
          for (const { handIndex, position } of placements) after[position.row][position.col] = { card: hand[handIndex], owner: state.turn };
          const opened = threatsThrough(after, placements.map((p) => p.position));
          score -= brain.setupRisk * opened.reduce((sum, threat) => sum + threat.value, 0);
        }
        if (brain.lookAhead) candidates.push({ placements, score, blocks: spoils > 0 });
        if (score > bestScore || (score === bestScore && random() < 0.3)) {
          best = placements;
          bestScore = score;
          bestBlocks = spoils > 0;
        }
      }
    }
  }
  if (brain.lookAhead && candidates.length > 1) {
    // Take off the opponent's best reply, found with the plain brain so it doesn't look ahead forever.
    const top = candidates.sort((a, b) => b.score - a.score).slice(0, brain.lookAhead);
    let bestNet = -Infinity;
    for (const candidate of top) {
      const after = playTurn(state, candidate.placements);
      if (after.winner !== null) return { placements: candidate.placements, blocksLine: candidate.blocks, score: candidate.score };
      if (after.turn !== opponent) continue;
      const guessed = { ...after, hands: { ...after.hands, [opponent]: guessHand(after, opponent, random) } };
      const reply = findComputerMove(guessed, random, OLD_BRAIN);
      const net = candidate.score - Math.max(0, reply.score);
      if (net > bestNet) {
        bestNet = net;
        best = candidate.placements;
        bestScore = candidate.score;
        bestBlocks = candidate.blocks;
      }
    }
  }
  return { placements: best, blocksLine: bestBlocks, score: bestScore };
}

/** The computer's chosen move, or no placements if it has none and should pass. */
export function chooseComputerMove(state: GameState, random: () => number = Math.random, brain: Brain = COMPUTER_BRAIN): Placement[] {
  return findComputerMove(state, random, brain).placements;
}

/**
 * Which cards the computer swaps when its hand is weak: everything except its
 * pairs (and sets) and, if it has 4 of one suit, those (a flush is close). The
 * lowest cards go first, up to 5.
 */
export function chooseComputerDiscard(hand: Card[]): number[] {
  const rankCount = (card: Card) => hand.filter((c) => c.rank === card.rank).length;
  const flushSuit = SUITS.find((suit) => hand.filter((c) => c.suit === suit).length >= 4);
  return hand
    .map((card, i) => ({ card, i }))
    .filter(({ card }) => rankCount(card) < 2 && card.suit !== flushSuit)
    .sort((a, b) => cardValue(a.card) - cardValue(b.card))
    .slice(0, MAX_CARDS_PER_TURN)
    .map(({ i }) => i);
}

/**
 * The computer takes its turn. If its best move is only a high card or a pair
 * and it has a discard left, it first swaps its weak cards, like a player
 * digging for a better hand. Then it plays its best move, or passes if it has
 * none.
 */
export function takeComputerTurn(state: GameState, random: () => number = Math.random, brain: Brain = COMPUTER_BRAIN): GameState {
  const me = state.turn;
  let move = findComputerMove(state, random, brain);
  if (state.discardsLeft[me] > 0 && state.decks[me].length > 0) {
    const best = move.placements.length > 0 ? scoreTurn(state.board, toCardPlays(state, move.placements)) : null;
    const discard = chooseComputerDiscard(state.hands[me]);
    if ((best === null || best.hand.multiplier < HANDS.twoPair.multiplier) && discard.length > 0) {
      state = discardCards(state, discard, random);
      move = findComputerMove(state, random, brain);
    }
  }
  if (move.placements.length === 0) return passTurn(state);
  const next = playTurn(state, move.placements);
  if (move.blocksLine && next.lastMove) next.lastMove.blockedLine = true;
  return next;
}
