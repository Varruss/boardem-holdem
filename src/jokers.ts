/**
 * Jokers: abilities bought in the shop that last for the rest of a run. This
 * file says what each one is; game.ts applies their effects when scoring.
 */

export type JokerId = "sixthCard" | "redHot" | "piggyBank" | "hitchhiker" | "wildSuit" | "shortStraight" | "loneWolf";

export interface Joker {
  name: string;
  description: string;
  price: number;
}

export const MAX_JOKERS = 5;
export const RED_HOT_BONUS = 3;
export const PIGGY_BANK_BONUS = 2;
export const HITCHHIKER_BONUS = 0.5;
export const SHORT_STRAIGHT_BONUS = 0.5;
export const WILD_SUIT_BONUS = 0.5;

/**
 * Prices tuned with `npm run simulate`: a bot that pays for one Joker should
 * win at most about 35% of runs (Jonas, 2026-11-23). Red Hot and Wild Suit went
 * up on 2026-11-30 after their boosts made them the strongest for their price.
 */
export const JOKERS: Record<JokerId, Joker> = {
  sixthCard: {
    name: "Sixth Card",
    description:
      "Play up to 6 cards a turn. One number card in your line can be an extra that isn't part of the poker hand, like a 9 next to a Two Pair.",
    price: 50,
  },
  redHot: {
    name: "Red Hot",
    description: `Each red card (heart or diamond) you play deals +${RED_HOT_BONUS} damage, before the multiplier.`,
    price: 50,
  },
  piggyBank: {
    name: "Piggy Bank",
    description: `Each black card you play earns +${PIGGY_BANK_BONUS} gold, before the multiplier.`,
    price: 60,
  },
  hitchhiker: {
    name: "Hitchhiker",
    description: `A poker hand that uses the computer's cards gets +${HITCHHIKER_BONUS} on its multiplier.`,
    price: 50,
  },
  // The three below are from 2026-11-16.
  wildSuit: {
    name: "Wild Suit",
    description: `Cards of one color count as one suit, so any 5 black cards or any 5 red cards make a flush, and every flush gets +${WILD_SUIT_BONUS} on its multiplier.`,
    price: 45,
  },
  shortStraight: {
    name: "Short Straight",
    description: `A straight only needs 4 cards in a row, like 5-6-7-8, and every straight gets +${SHORT_STRAIGHT_BONUS} on its multiplier.`,
    price: 20,
  },
  loneWolf: {
    name: "Lone Wolf",
    description: "When you play just one card, its value counts double, before the multiplier.",
    price: 35,
  },
};

export const JOKER_IDS = Object.keys(JOKERS) as JokerId[];
