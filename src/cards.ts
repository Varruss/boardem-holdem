export type Suit = "♠" | "♥" | "♦" | "♣";

export const SUITS: readonly Suit[] = ["♠", "♥", "♦", "♣"];

export interface Card {
  rank: number;
  suit: Suit;
}

const SUIT_NAMES: Record<Suit, string> = {
  "♠": "spades",
  "♥": "hearts",
  "♦": "diamonds",
  "♣": "clubs",
};

export const JACK = 11;
export const QUEEN = 12;
export const KING = 13;
export const ACE = 14;

/** A full 52-card deck: 2–10, then J, Q, K (ranked 11–13), then the ace. */
export const DECK_RANKS: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, JACK, QUEEN, KING, ACE];

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) => DECK_RANKS.map((rank) => ({ rank, suit })));
}

/**
 * How much damage or gold a card is worth, like in Balatro. Ranks put cards in
 * order for straights (a king is 13, an ace 14), but face cards are worth 10
 * and an ace 11.
 */
export function cardValue(card: Card): number {
  return card.rank === ACE ? 11 : Math.min(card.rank, 10);
}

/** Jacks, queens, and kings: they have power-ups, and must be part of a pair or better. */
export function isFaceCard(card: Card): boolean {
  return card.rank === JACK || card.rank === QUEEN || card.rank === KING;
}

const RANK_NAMES: Record<number, string> = { [JACK]: "Jack", [QUEEN]: "Queen", [KING]: "King", [ACE]: "Ace" };
const RANK_LABELS: Record<number, string> = { [JACK]: "J", [QUEEN]: "Q", [KING]: "K", [ACE]: "A" };

/** "Jack", "7", "Ace". */
export function rankName(rank: number): string {
  return RANK_NAMES[rank] ?? String(rank);
}

export function rankLabel(rank: number): string {
  return RANK_LABELS[rank] ?? String(rank);
}

/**
 * Fisher–Yates shuffle: walk backward through the list, swapping each item with
 * a random one at or before it. Every order is equally likely. `random` can be
 * replaced in tests so a shuffle comes out the same every time.
 */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${card.suit}`;
}

/** For screen readers: "7 of spades", "Ace of hearts". */
export function cardName(card: Card): string {
  return `${rankName(card.rank)} of ${SUIT_NAMES[card.suit]}`;
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "♥" || suit === "♦";
}
