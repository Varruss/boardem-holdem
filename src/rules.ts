import type { Card } from "./cards";
import { el, miniCard } from "./dom";
import { DISCARDS_PER_FIGHT, MAX_CARDS_PER_TURN } from "./game";
import { JOKERS, JOKER_IDS, MAX_JOKERS } from "./jokers";
import { HANDS } from "./poker";
import { COMPUTER_GOLD_BY_FIGHT, FIGHTS_PER_RUN, FIGHT_WIN_REWARD } from "./run";
import { JOKER_CHOICES } from "./shop";

/**
 * The Rules side panel: short sections written for players who know neither
 * poker nor Scrabble. It's built once and shown or hidden, rather than redrawn
 * with the rest of the page, so it keeps its scroll position while the
 * computer plays.
 */

type HandKey = Exclude<keyof typeof HANDS, "highCard">;

/** Each poker hand in plain words, with example cards, weakest first. */
const HAND_GUIDE: { key: HandKey; meaning: string; example: Card[] }[] = [
  {
    key: "pair",
    meaning: "2 cards with the same number.",
    example: [
      { rank: 7, suit: "♥" },
      { rank: 7, suit: "♠" },
    ],
  },
  {
    key: "twoPair",
    meaning: "Two different pairs.",
    example: [
      { rank: 4, suit: "♦" },
      { rank: 4, suit: "♣" },
      { rank: 9, suit: "♥" },
      { rank: 9, suit: "♠" },
    ],
  },
  {
    key: "threeOfAKind",
    meaning: "3 cards with the same number.",
    example: [
      { rank: 12, suit: "♥" },
      { rank: 12, suit: "♣" },
      { rank: 12, suit: "♦" },
    ],
  },
  {
    key: "straight",
    meaning: "5 numbers in a row, any suits. An ace can go high (10 J Q K A) or low (A 2 3 4 5).",
    example: [
      { rank: 5, suit: "♣" },
      { rank: 6, suit: "♥" },
      { rank: 7, suit: "♠" },
      { rank: 8, suit: "♦" },
      { rank: 9, suit: "♥" },
    ],
  },
  {
    key: "flush",
    meaning: "5 cards of the same suit, any numbers.",
    example: [
      { rank: 2, suit: "♦" },
      { rank: 6, suit: "♦" },
      { rank: 9, suit: "♦" },
      { rank: 11, suit: "♦" },
      { rank: 14, suit: "♦" },
    ],
  },
  {
    key: "fullHouse",
    meaning: "Three of a kind plus a pair.",
    example: [
      { rank: 8, suit: "♠" },
      { rank: 8, suit: "♥" },
      { rank: 8, suit: "♣" },
      { rank: 3, suit: "♦" },
      { rank: 3, suit: "♠" },
    ],
  },
  {
    key: "fourOfAKind",
    meaning: "4 cards with the same number.",
    example: [
      { rank: 13, suit: "♠" },
      { rank: 13, suit: "♥" },
      { rank: 13, suit: "♦" },
      { rank: 13, suit: "♣" },
    ],
  },
  {
    key: "straightFlush",
    meaning: "A straight with every card in the same suit. The best hand.",
    example: [
      { rank: 6, suit: "♠" },
      { rank: 7, suit: "♠" },
      { rank: 8, suit: "♠" },
      { rank: 9, suit: "♠" },
      { rank: 10, suit: "♠" },
    ],
  },
];

function section(title: string, ...items: (string | HTMLElement)[]): HTMLElement {
  const box = el("section", "rules-section");
  box.append(el("h3", undefined, title));
  for (const item of items) box.append(typeof item === "string" ? el("p", undefined, item) : item);
  return box;
}

function bullets(...lines: string[]): HTMLUListElement {
  const list = el("ul");
  for (const line of lines) list.append(el("li", undefined, line));
  return list;
}

function steps(...lines: string[]): HTMLOListElement {
  const list = el("ol");
  for (const line of lines) list.append(el("li", undefined, line));
  return list;
}

function handsGuide(): HTMLUListElement {
  const list = el("ul", "hands-guide");
  for (const { key, meaning, example } of HAND_GUIDE) {
    const hand = HANDS[key];
    const item = el("li");
    const title = el("div", "hand-title");
    title.append(el("span", "hand-name", hand.name), el("span", "multiplier", `×${hand.multiplier}`));
    const cards = el("div", "mini-cards");
    cards.setAttribute("aria-hidden", "true");
    cards.append(...example.map(miniCard));
    item.append(title, el("p", undefined, meaning), cards);
    list.append(item);
  }
  return list;
}

/**
 * Builds the panel and its dimmed backdrop. `onClose` runs when the player
 * presses ✕ or clicks outside the panel.
 */
export function createRulesPanel(onClose: () => void): { panel: HTMLElement; backdrop: HTMLDivElement } {
  const backdrop = el("div", "rules-backdrop");
  backdrop.addEventListener("click", onClose);

  const panel = el("aside", "rules-panel");
  panel.id = "rules-panel";
  panel.setAttribute("aria-label", "Rules");
  const top = el("div", "rules-top");
  const close = el("button", "rules-close", "✕");
  close.type = "button";
  close.setAttribute("aria-label", "Close rules");
  close.addEventListener("click", onClose);
  top.append(el("h2", undefined, "Rules"), close);

  panel.append(
    top,
    section(
      "Taking a turn",
      steps(
        "Tap a card in your hand to pick it up, or drag it straight onto the board.",
        "Tap a glowing square on the board to put it there, or let go of a dragged card over one. The first card of the game goes in the middle. After that, your cards must touch a card already on the board.",
        `Put down 1 to ${MAX_CARDS_PER_TURN} cards, all in one straight line (one row or one column), like a word in Scrabble.`,
        "Every card you put down has to be part of one poker hand, the way every Scrabble tile is part of a word. With no hand, play one number card by itself.",
        "Press Play. Then the computer takes its turn.",
      ),
      "Changed your mind? Tap a card you put down to take it back.",
    ),
    section(
      "Damage and gold",
      bullets(
        "Red cards (♥ ♦) take gold from your opponent.",
        "Black cards (♠ ♣) add gold to you.",
        "A card is worth its number. J, Q and K are worth 10, and an ace is worth 11.",
        "Gold is your health. Run out and you lose.",
      ),
    ),
    section(
      "Poker hands",
      "Your cards can make a poker hand with the cards next to them in their row or column, even your opponent's. " +
        "A hand multiplies what the cards you played are worth. A line longer than 5 uses the best 5 cards in a row. " +
        "Only the cards that make the hand can go down: a pair is 2 cards, and a straight, flush or full house is all 5.",
      handsGuide(),
    ),
    section(
      "Face cards",
      "J, Q and K only count when they're part of a pair or better, so they can't go down alone. Each has a power on the turn you play it:",
      bullets(
        "Jack: your black cards deal damage instead of adding gold.",
        "Queen: you heal half the damage you deal.",
        "King: blocks your opponent's next hit.",
      ),
    ),
    section(
      "A run and the shop",
      bullets(
        `A run is ${FIGHTS_PER_RUN} fights against the computer. Win one and you keep your gold, plus ${FIGHT_WIN_REWARD} for the win. Lose one and the run is over. The computer starts with ${COMPUTER_GOLD_BY_FIGHT[0]} gold in fight 1 and more in each later fight.`,
        `Every third fight is a boss, with even more gold (up to ${COMPUTER_GOLD_BY_FIGHT[FIGHTS_PER_RUN - 1]}) and a rule of its own. You find out what the rule is when it first happens.`,
        `After each fight you win, the shop offers ${JOKER_CHOICES} Jokers, and you can buy one of them or none. Gold is also your health, so every buy makes you easier to knock out in the next fight.`,
      ),
    ),
    section(
      "Jokers",
      `In a run against the computer, the shop after each win sells Jokers. Each one lasts the rest of the run, and you can hold ${MAX_JOKERS}. With all ${MAX_JOKERS}, a new one can replace one you pick. The computer has none.`,
      bullets(...JOKER_IDS.map((id) => `${JOKERS[id].name}: ${JOKERS[id].description}`)),
    ),
    section(
      "Discard, pass, and the end",
      bullets(
        `Discard swaps up to ${MAX_CARDS_PER_TURN} cards for new ones, ${DISCARDS_PER_FIGHT} times a fight. It doesn't use up your turn, and the old cards are shuffled back into your deck.`,
        "Pass skips your turn when you can't play. If both players pass in a row, the game ends and more gold wins.",
        "Once both decks are empty it's sudden death: damage is doubled, then tripled the next round, and so on.",
        "If both players run out of cards, more gold wins.",
      ),
    ),
  );
  return { panel, backdrop };
}
