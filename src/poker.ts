import { ACE, type Card } from "./cards";

export interface PokerHand {
  name: string;
  multiplier: number;
}

/** Multipliers, lowered on 2026-10-25 because big hands ended games in a turn or two. Straights and flushes need all 5 cards. */
export const HANDS = {
  straightFlush: { name: "Straight Flush", multiplier: 4 },
  fourOfAKind: { name: "Four of a Kind", multiplier: 3.5 },
  fullHouse: { name: "Full House", multiplier: 3 },
  flush: { name: "Flush", multiplier: 2.5 },
  straight: { name: "Straight", multiplier: 2.5 },
  threeOfAKind: { name: "Three of a Kind", multiplier: 2 },
  twoPair: { name: "Two Pair", multiplier: 1.5 },
  pair: { name: "Pair", multiplier: 1.2 },
  highCard: { name: "High Card", multiplier: 1 },
} satisfies Record<string, PokerHand>;

/**
 * Changes to the usual poker rules, which some Jokers switch on. With
 * `colorFlush` (Wild Suit), cards of one color count as one suit for flushes
 * (spades with clubs, and since 2026-11-23 hearts with diamonds); with
 * `shortStraight` (Short Straight), 4 cards in a row are a straight.
 */
export interface HandRules {
  colorFlush?: boolean;
  shortStraight?: boolean;
}

function isStraight(cards: Card[], rules: HandRules = {}): boolean {
  const size = cards.length;
  if (size !== 5 && !(size === 4 && rules.shortStraight)) return false;
  const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
  if (new Set(ranks).size !== size) return false;
  if (ranks[size - 1] - ranks[0] === size - 1) return true;
  // The ace can also be low: A-2-3-4-5 (or A-2-3-4 with Short Straight).
  return ranks[size - 1] === ACE && ranks[size - 2] === size && ranks[0] === 2;
}

/** The suit a card counts as for a flush: with Wild Suit, clubs count as spades and diamonds as hearts. */
function flushSuit(card: Card, rules: HandRules): string {
  if (!rules.colorFlush) return card.suit;
  if (card.suit === "♣") return "♠";
  if (card.suit === "♦") return "♥";
  return card.suit;
}

/**
 * Which of these cards actually make the hand: all five in a straight, flush,
 * or full house; only the matching cards in a pair, two pair, three or four of
 * a kind; none for a high card. Returns one true/false per card, in order.
 */
export function cardsInHand(cards: Card[], rules: HandRules = {}): boolean[] {
  const hand = evaluateHand(cards, rules);
  if (hand === HANDS.highCard) return cards.map(() => false);
  if (hand === HANDS.straightFlush || hand === HANDS.flush || hand === HANDS.straight || hand === HANDS.fullHouse) {
    return cards.map(() => true);
  }
  return cards.map((card) => cards.filter((c) => c.rank === card.rank).length >= 2);
}

/**
 * Whether up to 5 cards are on their way to a straight or flush: all one suit,
 * or all different ranks that fit inside a run of 5 (the ace can be low). For
 * exactly 5 cards, that means they are a straight or flush.
 */
export function isStraightOrFlushDraw(cards: Card[]): boolean {
  if (cards.every((c) => c.suit === cards[0].suit)) return true;
  const fitsInRun = (ranks: number[]) => new Set(ranks).size === ranks.length && Math.max(...ranks) - Math.min(...ranks) <= 4;
  const ranks = cards.map((c) => c.rank);
  return fitsInRun(ranks) || fitsInRun(ranks.map((r) => (r === ACE ? 1 : r)));
}

/** Names the best poker hand that 1 to 5 cards make. Card order doesn't matter. Jokers can change the rules (see HandRules). */
export function evaluateHand(cards: Card[], rules: HandRules = {}): PokerHand {
  const flush = cards.length === 5 && cards.every((c) => flushSuit(c, rules) === flushSuit(cards[0], rules));
  const straight = isStraight(cards, rules);

  // How many cards share each rank, biggest group first: a full house is [3, 2].
  const counts = new Map<number, number>();
  for (const card of cards) counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);

  if (straight && flush) return HANDS.straightFlush;
  if (groups[0] === 4) return HANDS.fourOfAKind;
  if (groups[0] === 3 && groups[1] === 2) return HANDS.fullHouse;
  if (flush) return HANDS.flush;
  if (straight) return HANDS.straight;
  if (groups[0] === 3) return HANDS.threeOfAKind;
  if (groups[0] === 2 && groups[1] === 2) return HANDS.twoPair;
  if (groups[0] === 2) return HANDS.pair;
  return HANDS.highCard;
}
