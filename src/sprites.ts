import type { Suit } from "./cards";

/**
 * Pixel-art sprites, drawn as text grids. Each character is one pixel: "."
 * is see-through, and other characters are looked up in a palette. "X" means
 * "use the text color", so the same sprite can be red or black.
 */
type Palette = Record<string, string>;

const SUIT_SPRITES: Record<Suit, string[]> = {
  "♥": [
    ".XX.XX.",
    "XXXXXXX",
    "XXXXXXX",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX..",
    "...X...",
  ],
  "♦": [
    "...X...",
    "..XXX..",
    ".XXXXX.",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX..",
    "...X...",
  ],
  "♠": [
    "...X...",
    "..XXX..",
    ".XXXXX.",
    "XXXXXXX",
    "XXXXXXX",
    ".X.X.X.",
    "..XXX..",
  ],
  "♣": [
    "..XXX..",
    "..XXX..",
    "XX.X.XX",
    "XXXXXXX",
    "XX.X.XX",
    "...X...",
    "..XXX..",
  ],
};

const COIN_SPRITE = [
  "..DDDD..",
  ".DYYYYD.",
  "DYLLYYYD",
  "DYLYDYYD",
  "DYYYDYYD",
  "DYYYYYYD",
  ".DYYYYD.",
  "..DDDD..",
];

const COIN_PALETTE: Palette = { D: "#8a5a12", Y: "#f4c542", L: "#fff1a8" };

/** Shown on a gold panel while a King's shield is up. */
const SHIELD_SPRITE = [
  "DDDDDDD",
  "DLLYYYD",
  "DLYYYYD",
  "DYYYYYD",
  ".DYYYD.",
  "..DYD..",
  "...D...",
];

const SVG_NS = "http://www.w3.org/2000/svg";

function pixelSprite(rows: string[], palette: Palette, className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${rows[0].length} ${rows.length}`);
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  // crispEdges stops the browser from blurring pixel edges when it scales up.
  svg.setAttribute("shape-rendering", "crispEdges");
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === ".") return;
      const pixel = document.createElementNS(SVG_NS, "rect");
      pixel.setAttribute("x", String(x));
      pixel.setAttribute("y", String(y));
      pixel.setAttribute("width", "1");
      pixel.setAttribute("height", "1");
      pixel.setAttribute("fill", palette[char] ?? "currentColor");
      svg.append(pixel);
    });
  });
  return svg;
}

export function suitSprite(suit: Suit): SVGSVGElement {
  return pixelSprite(SUIT_SPRITES[suit], {}, "suit-sprite");
}

export function coinSprite(): SVGSVGElement {
  return pixelSprite(COIN_SPRITE, COIN_PALETTE, "coin-sprite");
}

export function shieldSprite(): SVGSVGElement {
  return pixelSprite(SHIELD_SPRITE, COIN_PALETTE, "shield-sprite");
}
