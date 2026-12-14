import { type Card, isRedSuit, rankLabel } from "./cards";
import { suitSprite } from "./sprites";

/** Makes an element with an optional class and text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** A small card, for the rules' examples. */
export function miniCard(card: Card): HTMLSpanElement {
  const mini = el("span", "mini-card");
  mini.append(cardFace(card));
  return mini;
}

/** A card's rank and suit sprite, colored by suit. */
export function cardFace(card: Card): HTMLSpanElement {
  const face = el("span", `card-face ${isRedSuit(card.suit) ? "red" : "black"}`);
  face.append(el("span", "card-rank", rankLabel(card.rank)), suitSprite(card.suit));
  return face;
}
