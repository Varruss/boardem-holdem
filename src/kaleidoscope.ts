/**
 * Screen pixels per background pixel, at least. The browser blends them smoothly
 * when scaling up, and the currents are soft enough that big pixels don't show.
 * Every pixel is worked out on every frame, so fewer of them keeps phones smooth.
 */
const SMALLEST_PIXEL_SIZE = 8;
/** Big screens get bigger background pixels, so the work per frame stays about the same. */
const MOST_PIXELS_ACROSS = 180;
const FRAMES_PER_SECOND = 12;
/** How fast the pattern moves. Raise it for faster movement. */
const SPEED = 2.5;

/** How long a pattern shows on its own before it starts fading into the next. */
export const PATTERN_HOLD_SECONDS = 25;
/** How long that fade takes. Longer is more subtle. */
export const PATTERN_FADE_SECONDS = 8;

/** Shrinks screen distances so the currents' shapes come out a good size. */
const ZOOM = 0.0038;
/** How many times each point is pushed sideways by a wave. Each push bends the last one's curves into swirls. */
const SWIRLS = 3;

type Color = readonly [number, number, number];

/**
 * Each pattern takes one color from each group, so it always has real variety
 * instead of three shades of nearly the same color.
 */
const BLUE_GROUPS: readonly (readonly Color[])[] = [
  [
    [35, 95, 235], // blue
    [30, 130, 240], // azure
  ],
  [
    [25, 175, 215], // cyan
    [20, 165, 150], // teal
  ],
  [
    [35, 85, 220], // deep blue
    [45, 110, 215], // cornflower
  ],
  [
    [40, 150, 235], // sky
    [25, 90, 210], // royal blue
  ],
];
const PURPLE_GROUPS: readonly (readonly Color[])[] = [
  [
    [205, 50, 175], // magenta
    [225, 60, 150], // pink
  ],
  [
    [125, 60, 230], // violet
    [115, 55, 225], // indigo
  ],
  [
    [160, 50, 215], // orchid
    [130, 55, 225], // purple
  ],
];

/** The darkest a color gets, as a fraction of its brightest. */
const DARKEST = 0.44;
/** Dims the whole background. Lower is darker, and 1 shows the colors above at full strength. */
const BRIGHTNESS = 0.8;

/** The settings that make one background look different from another. */
export interface Pattern {
  /** Which way the currents run across the screen, as an angle. */
  direction: number;
  /** Where in the endless field of currents the screen sits. */
  offsetAcross: number;
  offsetAlong: number;
  /** How far each swirl pushes a point, and how tightly packed the swirls are. */
  swirlStrength: number;
  swirlTightness: number;
  /** Where each swirl's wave starts, so no two patterns curl the same way. */
  swirlStart: number;
  /** How tightly packed the waves that pick the color and the glow are. */
  colorWaveAcross: number;
  colorWaveAlong: number;
  glowWaveAcross: number;
  glowWaveAlong: number;
  /** Mostly blues with two purples, so blue takes up the most space and purple adds contrast. */
  colors: readonly Color[];
  /** Where in the cycle of colors this pattern starts. */
  colorStart: number;
}

/** One color from each group, in a random order. */
function pickFromEach(groups: readonly (readonly Color[])[], random: () => number): Color[] {
  const remaining = groups.map((group) => group[Math.floor(random() * group.length)]);
  return groups.map(() => remaining.splice(Math.floor(random() * remaining.length), 1)[0]);
}

/** Makes a new look. A test can pass its own source of numbers, to get the same patterns every run. */
export function randomPattern(random: () => number = Math.random): Pattern {
  const between = (low: number, high: number) => low + (high - low) * random();
  const blues = pickFromEach(BLUE_GROUPS, random);
  const purples = pickFromEach(PURPLE_GROUPS, random);
  return {
    direction: between(0, Math.PI * 2),
    offsetAcross: between(-40, 40),
    offsetAlong: between(-40, 40),
    swirlStrength: between(0.7, 1.1),
    swirlTightness: between(0.8, 1.2),
    swirlStart: between(0, Math.PI * 2),
    colorWaveAcross: between(0.7, 1.1),
    colorWaveAlong: between(0.6, 1),
    glowWaveAcross: between(1.1, 1.7),
    glowWaveAlong: between(1.2, 1.9),
    colors: [blues[0], blues[1], blues[2], purples[0], blues[3], blues[0], blues[1], purples[1]],
    colorStart: random(),
  };
}

/** The color a fraction of the way around the cycle, blending between neighbors so there are no hard bands. */
function colorAround(colors: readonly Color[], position: number): Color {
  const place = (position - Math.floor(position)) * colors.length;
  const index = Math.floor(place);
  const blend = place - index;
  const [fromRed, fromGreen, fromBlue] = colors[index];
  const [toRed, toGreen, toBlue] = colors[(index + 1) % colors.length];
  return [
    fromRed + (toRed - fromRed) * blend,
    fromGreen + (toGreen - fromGreen) * blend,
    fromBlue + (toBlue - fromBlue) * blend,
  ];
}

/**
 * The background's color at (x, y), measured from the center of the screen in
 * screen pixels, at a time in seconds.
 *
 * This works like ink stirred into water. Each point is pushed sideways by a
 * wave, then pushed again by a tighter wave that reads where the first push
 * left it, and so on. Pushes that build on each other bend straight bands into
 * curling currents, and nothing in them is mirrored, so no two parts of the
 * screen match. Waves read at the pushed point pick the color and how brightly
 * it glows, and all the waves drift with time, so the currents slowly flow.
 */
export function kaleidoscopeColor(x: number, y: number, seconds: number, pattern: Pattern): Color {
  const time = seconds * SPEED;
  const [directionCos, directionSin] = [Math.cos(pattern.direction), Math.sin(pattern.direction)];
  let across = (x * directionCos - y * directionSin) * ZOOM + pattern.offsetAcross;
  let along = (x * directionSin + y * directionCos) * ZOOM + pattern.offsetAlong;

  let strength = pattern.swirlStrength;
  let tightness = pattern.swirlTightness;
  for (let swirl = 1; swirl <= SWIRLS; swirl++) {
    across += strength * Math.sin(along * tightness + time * 0.03 * swirl + pattern.swirlStart * swirl);
    along += strength * Math.cos(across * tightness - time * 0.025 * swirl + pattern.swirlStart * swirl);
    strength *= 0.5;
    tightness *= 1.6;
  }

  const colorWave =
    Math.sin(across * pattern.colorWaveAcross + time * 0.05) + Math.sin(along * pattern.colorWaveAlong - time * 0.04);
  // Wide enough that every moment spans the whole cycle, so the balance of colors holds steady.
  const color = colorAround(pattern.colors, pattern.colorStart + colorWave * 0.5 + time * 0.006);

  const softGlow =
    0.5 + 0.5 * Math.sin(across * pattern.glowWaveAcross - time * 0.07) * Math.sin(along * pattern.glowWaveAlong + time * 0.06);
  const glow = BRIGHTNESS * (DARKEST + (1 - DARKEST) * softGlow);
  return [color[0] * glow, color[1] * glow, color[2] * glow];
}

/**
 * How far along the fade to the next pattern is, from 0 to 1, given the seconds
 * since the current pattern began. It eases in and out so it never visibly starts or stops.
 */
export function patternFade(secondsSincePatternBegan: number): number {
  const progress = (secondsSincePatternBegan - PATTERN_HOLD_SECONDS) / PATTERN_FADE_SECONDS;
  const clamped = Math.min(1, Math.max(0, progress));
  return clamped * clamped * (3 - 2 * clamped);
}

/** A point's color partway through fading from one pattern to another. */
export function fadedColor(x: number, y: number, seconds: number, from: Pattern, to: Pattern, fade: number): Color {
  if (fade <= 0) return kaleidoscopeColor(x, y, seconds, from);
  if (fade >= 1) return kaleidoscopeColor(x, y, seconds, to);
  const [fromRed, fromGreen, fromBlue] = kaleidoscopeColor(x, y, seconds, from);
  const [toRed, toGreen, toBlue] = kaleidoscopeColor(x, y, seconds, to);
  return [fromRed + (toRed - fromRed) * fade, fromGreen + (toGreen - fromGreen) * fade, fromBlue + (toBlue - fromBlue) * fade];
}

/** What's on screen right now: which patterns, how far between them, and the time. */
interface Scene {
  time: number;
  from: Pattern;
  to: Pattern;
  fade: number;
}

function drawFrame(context: CanvasRenderingContext2D, image: ImageData, pixelSize: number, scene: Scene): void {
  const { width, height, data } = image;
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = (column - (width - 1) / 2) * pixelSize;
      const y = (row - (height - 1) / 2) * pixelSize;
      const [red, green, blue] = fadedColor(x, y, scene.time, scene.from, scene.to, scene.fade);
      const byte = (row * width + column) * 4;
      data[byte] = red;
      data[byte + 1] = green;
      data[byte + 2] = blue;
      data[byte + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

/**
 * Makes the animated background, as a canvas for the page to add. It's kept
 * outside the game's screen, which is rebuilt on every click, so the animation
 * carries on undisturbed. Each page load starts on a random pattern, which
 * every so often fades into another. Players who asked for less motion get a
 * still picture.
 */
export function startKaleidoscope(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = "kaleidoscope";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let image: ImageData;
  let pixelSize = SMALLEST_PIXEL_SIZE;
  const scene: Scene = { time: 0, from: randomPattern(), to: randomPattern(), fade: 0 };

  const fitToWindow = () => {
    pixelSize = Math.max(SMALLEST_PIXEL_SIZE, window.innerWidth / MOST_PIXELS_ACROSS);
    // A window can be 0 wide (a hidden or background tab), and a 0-pixel image throws, which stopped the whole game loading.
    canvas.width = Math.max(1, Math.ceil(window.innerWidth / pixelSize));
    canvas.height = Math.max(1, Math.ceil(window.innerHeight / pixelSize));
    image = context.createImageData(canvas.width, canvas.height);
    drawFrame(context, image, pixelSize, scene);
  };
  fitToWindow();
  window.addEventListener("resize", fitToWindow);
  if (still) return canvas;

  let lastDrawn = 0;
  let patternBegan = 0;
  const animate = (now: number) => {
    if (now - lastDrawn >= 1000 / FRAMES_PER_SECOND) {
      lastDrawn = now;
      scene.time = now / 1000;
      if (scene.time - patternBegan >= PATTERN_HOLD_SECONDS + PATTERN_FADE_SECONDS) {
        scene.from = scene.to;
        scene.to = randomPattern();
        patternBegan = scene.time;
      }
      scene.fade = patternFade(scene.time - patternBegan);
      drawFrame(context, image, pixelSize, scene);
    }
    requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
  return canvas;
}
